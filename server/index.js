/* global process, Buffer */
import crypto from 'node:crypto';
import express from 'express';
import pg from 'pg';
import { OAuth2Client } from 'google-auth-library';

const { DATABASE_URL, GOOGLE_CLIENT_ID, ADMIN_EMAILS = '', PORT = 3000, NODE_ENV,
  OPENAI_API_KEY, OPENAI_MODEL = 'gpt-6-luna', CHAT_SYSTEM_PROMPT,
  ORIGIN_SECRET, TURNSTILE_SECRET } = process.env;
if (!DATABASE_URL) throw new Error('DATABASE_URL is required');

const db = new pg.Pool({ connectionString: DATABASE_URL });
const google = new OAuth2Client();
const COOKIE = 'moji_session';
const SESSION_DAYS = 30;
const CARD_ID = /^[a-z][a-z0-9-]{0,31}$/;
const MAX_CARDS = 5000;
const ADMINS = new Set(ADMIN_EMAILS.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));
const isAdmin = (email) => ADMINS.has(email.toLowerCase());
const approved = (u) => u.status === 'approved' || isAdmin(u.email);
const canChat = (u) => !!u.chat; // admins too: the Chat chip in Manage access is the only switch
const STATUSES = ['pending', 'approved', 'denied'];

await db.query(`
  create table if not exists users (
    id bigserial primary key,
    google_sub text unique not null,
    email text not null,
    name text,
    picture text,
    created_at timestamptz not null default now()
  );
  alter table users add column if not exists status text not null default 'pending'
    check (status in ('pending', 'approved', 'denied'));
  -- Makoto, the study companion. The admin turns her on (companion) and grants mature content (nsfw); the user must
  -- still opt in themselves (mature). Affection grows in the browser from good studying and is synced here.
  alter table users add column if not exists companion boolean not null default false;
  alter table users add column if not exists nsfw boolean not null default false;
  alter table users add column if not exists mature boolean not null default false;
  alter table users add column if not exists affection int not null default 0 check (affection between 0 and 1000);
  -- The admin decides who gets the study chatbot; everyone else just has the app.
  alter table users add column if not exists chat boolean not null default false;
  -- Mature sprites aren't in git: the admin uploads them and only permitted users can fetch them.
  create table if not exists companion_assets (
    name text primary key,
    mime text not null,
    data bytea not null,
    updated_at timestamptz not null default now()
  );
  -- App-wide settings the admin changes in the app, not in env: which chat provider answers, and each one's API key.
  -- ponytail: keys sit in plain text here, the same trust as Railway env; encrypt with a master key if DB dumps leave Railway.
  create table if not exists app_settings (
    key text primary key,
    value text not null,
    updated_at timestamptz not null default now()
  );
  create table if not exists sessions (
    token_hash text primary key,
    user_id bigint not null references users(id) on delete cascade,
    expires_at timestamptz not null
  );
  create table if not exists progress (
    user_id bigint primary key references users(id) on delete cascade,
    known text[] not null default '{}',
    updated_at timestamptz not null default now()
  );
  create table if not exists range_scores (
    user_id bigint not null references users(id) on delete cascade,
    board text not null,
    score int not null,
    mode text not null,
    updated_at timestamptz not null default now(),
    primary key (user_id, board)
  );
`);

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');

const readToken = (req) => {
  for (const part of (req.headers.cookie || '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === COOKIE) return v.join('=');
  }
  return null;
};

// Requests arrive through the site's own /api proxy (the Cloudflare Worker; Vercel's rewrite before it), so this cookie
// lives on the site's domain and stays first-party.
const setCookie = (res, value, maxAge) => res.append('Set-Cookie',
  `${COOKIE}=${value}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${NODE_ENV === 'production' ? '; Secure' : ''}`);

const validKnown = (known) =>
  Array.isArray(known) && known.length <= MAX_CARDS && known.every((id) => typeof id === 'string' && CARD_ID.test(id));

const app = express();
app.disable('x-powered-by');
// Behind Cloudflare every request comes through the Worker (worker/index.js), which adds this shared secret, so the
// firewall, bot and rate-limit rules can't be skipped by calling Railway directly. Unset = not enforced (local runs,
// and until the switch). The health check stays open because Railway calls it directly.
const ORIGIN = ORIGIN_SECRET ? Buffer.from(ORIGIN_SECRET) : null;
app.use((req, res, next) => {
  if (!ORIGIN || req.path === '/api/health') return next();
  const given = Buffer.from(req.get('x-origin-auth') ?? '');
  if (given.length === ORIGIN.length && crypto.timingSafeEqual(given, ORIGIN)) return next();
  res.status(403).json({ error: 'forbidden' });
});
app.use((req, res, next) => {
  res.set({ 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  // State-changing requests must be JSON: a form on another site can't send that without a CORS preflight.
  if (req.method !== 'GET' && !req.is('application/json')) return res.status(415).json({ error: 'json required' });
  next();
});
// Sprite uploads are bigger than any other body, so their route parses its own, after auth and admin have passed.
const ASSET_UPLOADS = '/api/admin/companion/assets/';
const smallJson = express.json({ limit: '100kb' });
app.use((req, res, next) => (req.path.toLowerCase().startsWith(ASSET_UPLOADS) ? next() : smallJson(req, res, next))); // routing ignores case too

const auth = async (req, res, next) => {
  const token = readToken(req);
  if (!token) return res.status(401).json({ error: 'unauthenticated' });
  const { rows } = await db.query(
    `select u.id, u.email, u.name, u.picture, u.status, u.companion, u.nsfw, u.mature, u.affection, u.chat
     from sessions s join users u on u.id = s.user_id
     where s.token_hash = $1 and s.expires_at > now()`, [sha256(token)]);
  if (!rows[0]) return res.status(401).json({ error: 'unauthenticated' });
  req.user = rows[0];
  next();
};

const knownFor = async (userId) =>
  (await db.query('select known from progress where user_id = $1', [userId])).rows[0]?.known ?? [];

// Mature content needs all three: the companion, the admin's grant, and the user's own opt-in.
const publicUser = (u) => ({ email: u.email, name: u.name, picture: u.picture, status: approved(u) ? 'approved' : u.status, isAdmin: isAdmin(u.email),
  companion: u.companion, nsfw: u.companion && u.nsfw, mature: u.companion && u.nsfw && u.mature, affection: u.affection, chat: canChat(u) });

const admin = (req, res, next) => (isAdmin(req.user.email) ? next() : res.status(403).json({ error: 'forbidden' }));

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Turnstile, Cloudflare's captcha, guards sign-in and sign-up: the dialog sends the token its widget earned and
// Cloudflare confirms it (once; tokens are single use). Unset secret = not checked (local runs, and until the switch).
// Fails closed if Cloudflare can't be reached, which also means the site itself is down.
const human = async (token) => {
  if (!TURNSTILE_SECRET) return true;
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ secret: TURNSTILE_SECRET, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    return (await r.json()).success === true;
  } catch {
    return false;
  }
};

app.post('/api/auth/google', async (req, res) => {
  if (!GOOGLE_CLIENT_ID) return res.status(503).json({ error: 'google login not configured' });
  const { accessToken, mode = 'signin', turnstile } = req.body ?? {};
  if (typeof accessToken !== 'string' || accessToken.length > 4096 || !['signin', 'signup'].includes(mode)) {
    return res.status(400).json({ error: 'bad request' });
  }
  if (!(await human(turnstile))) return res.status(403).json({ error: 'captcha' });

  // The custom button uses Google's token flow, so we get an access token, not an ID token.
  // The aud check is what stops a token minted for some other app being replayed here.
  let profile;
  try {
    const info = await google.getTokenInfo(accessToken);
    if (info.aud !== GOOGLE_CLIENT_ID) throw new Error('wrong audience');
    const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { authorization: `Bearer ${accessToken}` } });
    if (!r.ok) throw new Error('userinfo failed');
    profile = await r.json();
  } catch {
    return res.status(401).json({ error: 'invalid google token' });
  }
  if (!profile?.sub || !profile.email || profile.email_verified !== true) return res.status(401).json({ error: 'unverified google account' });

  if (mode === 'signin' && !isAdmin(profile.email)) { // admins never need to request access
    const { rowCount } = await db.query('select 1 from users where google_sub = $1', [profile.sub]);
    if (!rowCount) return res.status(404).json({ error: 'no_account', email: profile.email });
  }

  const { rows: [user] } = await db.query(
    `insert into users (google_sub, email, name, picture, status) values ($1, $2, $3, $4, case when $5 then 'approved' else 'pending' end)
     on conflict (google_sub) do update set email = excluded.email, name = excluded.name, picture = excluded.picture,
       status = case when $5 then 'approved' else users.status end
     returning id, email, name, picture, status, companion, nsfw, mature, affection, chat, (xmax = 0) as created`,
    [profile.sub, profile.email, profile.name ?? null, profile.picture ?? null, isAdmin(profile.email)]);

  const token = crypto.randomBytes(32).toString('base64url');
  await db.query('delete from sessions where expires_at < now()');
  await db.query(`insert into sessions (token_hash, user_id, expires_at) values ($1, $2, now() + make_interval(days => $3))`,
    [sha256(token), user.id, SESSION_DAYS]);
  setCookie(res, token, SESSION_DAYS * 86400);
  res.json({ user: publicUser(user), known: approved(user) ? await knownFor(user.id) : [], created: user.created });
});

app.post('/api/auth/logout', async (req, res) => {
  const token = readToken(req);
  if (token) await db.query('delete from sessions where token_hash = $1', [sha256(token)]);
  setCookie(res, '', 0);
  res.json({ ok: true });
});

app.get('/api/me', auth, async (req, res) => {
  const u = publicUser(req.user);
  const out = { user: u, known: u.status === 'approved' ? await knownFor(req.user.id) : [] };
  if (u.isAdmin) out.pendingCount = (await db.query("select count(*)::int n from users where status = 'pending' and lower(email) <> all($1)", [[...ADMINS]])).rows[0].n;
  res.json(out);
});

app.put('/api/progress', auth, async (req, res) => {
  if (!approved(req.user)) return res.status(403).json({ error: 'not_approved' });
  const { known } = req.body ?? {};
  if (!validKnown(known)) return res.status(400).json({ error: 'invalid progress' });
  await db.query(
    `insert into progress (user_id, known, updated_at) values ($1, $2, now())
     on conflict (user_id) do update set known = excluded.known, updated_at = now()`,
    [req.user.id, [...new Set(known)]]);
  res.json({ ok: true });
});

// Cloudflare Access (Zero Trust) guards /api/admin/* at the edge. When the admin page can't load it links here: the
// visit passes through Access's sign-in, and once that's done this just sends the browser back to the admin page.
app.get('/api/admin/unlock', (req, res) => res.redirect(req.query.to === 'settings' ? '/#/settings' : '/#/admin')); // fixed targets: no open redirect

app.get('/api/admin/users', auth, admin, async (_req, res) => {
  const { rows } = await db.query(
    `select id, email, name, picture, status, companion, nsfw, chat, mature, affection, created_at from users order by (status = 'pending') desc, created_at desc`);
  res.json({ users: rows });
});

// The columns an admin may set, each with its check. Column names in the SQL come only from here, never from the body.
const USER_FIELDS = { status: (v) => STATUSES.includes(v), companion: (v) => typeof v === 'boolean', nsfw: (v) => typeof v === 'boolean',
  chat: (v) => typeof v === 'boolean' };

app.patch('/api/admin/users/:id', auth, admin, async (req, res) => {
  const body = req.body ?? {};
  const keys = Object.keys(body);
  if (!/^[1-9]\d{0,17}$/.test(req.params.id) || !keys.length
    || !keys.every((k) => Object.hasOwn(USER_FIELDS, k) && USER_FIELDS[k](body[k]))) return res.status(400).json({ error: 'bad request' });
  const cols = Object.keys(USER_FIELDS).filter((c) => Object.hasOwn(body, c));
  const sets = cols.map((c, i) => `${c} = $${i + 2}`);
  // Revoking the companion or the grant also withdraws the user's opt-in, so a later re-grant needs a fresh one.
  if (body.companion === false || body.nsfw === false) sets.push('mature = false');
  const { rows } = await db.query(
    `update users set ${sets.join(', ')} where id = $1
     returning id, email, name, picture, status, companion, nsfw, chat, mature, affection, created_at`, [req.params.id, ...cols.map((c) => body[c])]);
  if (!rows[0]) return res.status(404).json({ error: 'not found' });
  res.json({ user: rows[0] });
});

// Makoto's sprites the admin uploads (the mature ones; the casual ones ship as static files).
const ASSET = /^(teacher|pinup)_[a-z_]{1,32}$/;
const ASSET_MIMES = ['image/webp', 'image/png'];
const ASSET_MAX = 2 * 1024 * 1024;

app.get('/api/admin/companion/assets', auth, admin, async (_req, res) => {
  const { rows } = await db.query('select name, mime, octet_length(data) as bytes, updated_at from companion_assets order by name');
  res.json({ assets: rows });
});

app.put('/api/admin/companion/assets/:name', auth, admin, express.json({ limit: '4mb' }), async (req, res) => {
  const { mime, data } = req.body ?? {};
  const bytes = typeof data === 'string' ? Buffer.from(data, 'base64') : null;
  // Node's decoder skips junk characters, so only accept base64 that encodes back to exactly what was sent.
  if (!ASSET.test(req.params.name) || !ASSET_MIMES.includes(mime) || !bytes || bytes.toString('base64') !== data
    || bytes.length < 1 || bytes.length > ASSET_MAX) return res.status(400).json({ error: 'bad request' });
  const { rows: [asset] } = await db.query(
    `insert into companion_assets (name, mime, data) values ($1, $2, $3)
     on conflict (name) do update set mime = excluded.mime, data = excluded.data, updated_at = now()
     returning name, mime, octet_length(data) as bytes, updated_at`, [req.params.name, mime, bytes]);
  res.json({ asset });
});

app.delete('/api/admin/companion/assets/:name', auth, admin, async (req, res) => {
  if (!ASSET.test(req.params.name)) return res.status(400).json({ error: 'bad request' });
  const { rowCount } = await db.query('delete from companion_assets where name = $1', [req.params.name]);
  if (!rowCount) return res.status(404).json({ error: 'not found' });
  res.json({ ok: true });
});

// Admin preview of an upload: the user route below needs the requester's own 18+ opt-in, which the admin may not have.
app.get('/api/admin/companion/assets/:name', auth, admin, async (req, res) => {
  if (!ASSET.test(req.params.name)) return res.status(400).json({ error: 'bad request' });
  const { rows: [a] } = await db.query('select mime, data from companion_assets where name = $1', [req.params.name]);
  if (!a) return res.status(404).json({ error: 'not found' });
  res.set({ 'Content-Type': a.mime, 'Cache-Control': 'private, no-store' }).send(a.data);
});

app.get('/api/companion/assets/:name', auth, async (req, res) => {
  const u = req.user;
  if (!(approved(u) && u.companion && u.nsfw && u.mature)) return res.status(403).json({ error: 'forbidden' });
  if (!ASSET.test(req.params.name)) return res.status(400).json({ error: 'bad request' });
  const { rows: [a] } = await db.query('select mime, data from companion_assets where name = $1', [req.params.name]);
  if (!a) return res.status(404).json({ error: 'not found' });
  // Vary: Cookie so a shared browser can't hand one account's cached image to another. nosniff stays from the global headers.
  res.set({ 'Content-Type': a.mime, 'Cache-Control': 'private, max-age=3600', Vary: 'Cookie' }).send(a.data);
});

// Affection is earned in the browser and synced here; it only grows, so a stale tab or device sending a lower value can't
// undo gains. Mature is the user's own opt-in, allowed only once the admin granted it.
app.put('/api/companion', auth, async (req, res) => {
  if (!approved(req.user)) return res.status(403).json({ error: 'not_approved' });
  if (!req.user.companion) return res.status(403).json({ error: 'forbidden' });
  const body = req.body ?? {};
  const keys = Object.keys(body);
  const { affection, mature } = body;
  if (!keys.length || !keys.every((k) => k === 'affection' || k === 'mature')
    || (affection !== undefined && !(Number.isInteger(affection) && affection >= 0 && affection <= 1000))
    || (mature !== undefined && typeof mature !== 'boolean')) return res.status(400).json({ error: 'bad request' });
  if (mature === true && !req.user.nsfw) return res.status(403).json({ error: 'forbidden' });
  // The grant is checked again inside the update, so an opt-in racing an admin's revoke can't land after it.
  const { rows: [u] } = await db.query(
    `update users set affection = greatest(affection, coalesce($2::int, affection)),
       mature = case $3::boolean when true then companion and nsfw when false then false else mature end where id = $1
     returning email, name, picture, status, companion, nsfw, mature, affection, chat`, [req.user.id, affection ?? null, mature ?? null]);
  res.json({ user: publicUser(u) });
});

// Chat providers. Both speak OpenAI's chat completions (Meta's Muse: dev.meta.ai/docs/protocols/chat-completions). The admin
// picks the active one and sets the keys in Settings (app_settings); OPENAI_API_KEY in env still works as OpenAI's fallback.
const LLMS = {
  openai: { name: 'OpenAI', url: 'https://api.openai.com/v1/chat/completions', model: OPENAI_MODEL, env: OPENAI_API_KEY },
  muse: { name: 'Meta Muse', url: 'https://api.meta.ai/v1/chat/completions', model: 'muse-spark-1.3' },
};
const readSettings = async () => Object.fromEntries((await db.query('select key, value from app_settings')).rows.map((r) => [r.key, r.value]));
const llmOf = (s) => { const id = Object.hasOwn(LLMS, s.llm) ? s.llm : 'openai'; return { id, ...LLMS[id], key: s[`${id}_key`] ?? LLMS[id].env }; };
// What the admin sees: the active provider, and per provider its model and only the last 4 characters of its key.
const llmView = (s) => ({
  provider: llmOf(s).id,
  providers: Object.entries(LLMS).map(([id, p]) => {
    const key = s[`${id}_key`] ?? p.env;
    return { id, name: p.name, model: p.model, key: key ? `…${key.slice(-4)}` : null, fromEnv: !s[`${id}_key`] && !!p.env };
  }),
});
const validKey = (v) => v === null || (typeof v === 'string' && /^[\x21-\x7e]{8,500}$/.test(v)); // printable, no spaces; null removes it

app.get('/api/admin/llm', auth, admin, async (_req, res) => res.json(llmView(await readSettings())));

// { provider?: 'openai' | 'muse', keys?: { [provider]: string | null } }
app.put('/api/admin/llm', auth, admin, async (req, res) => {
  const { provider, keys = {}, ...rest } = req.body ?? {};
  const entries = keys && typeof keys === 'object' && !Array.isArray(keys) ? Object.entries(keys) : null;
  if (Object.keys(rest).length || !entries || (provider === undefined && !entries.length) || (provider !== undefined && !Object.hasOwn(LLMS, provider))
    || !entries.every(([id, v]) => Object.hasOwn(LLMS, id) && validKey(v))) return res.status(400).json({ error: 'bad request' });
  await saveSettings(Object.fromEntries([...(provider ? [['llm', provider]] : []), ...entries.map(([id, v]) => [`${id}_key`, v])]));
  res.json(llmView(await readSettings()));
});

// Writes app_settings in one transaction: { key: value }, where null deletes the key.
async function saveSettings(changes) {
  const client = await db.connect();
  try {
    await client.query('begin');
    for (const [k, v] of Object.entries(changes)) {
      if (v === null) await client.query('delete from app_settings where key = $1', [k]);
      else await client.query('insert into app_settings (key, value) values ($1, $2) on conflict (key) do update set value = excluded.value, updated_at = now()', [k, v]);
    }
    await client.query('commit');
  } catch (e) {
    await client.query('rollback');
    throw e;
  } finally {
    client.release();
  }
}

// Ad banners for visitors who aren't members: each slot holds the ad network's snippet (Adsterra), pasted by the admin.
// Public on purpose: the browser runs it in a sandboxed frame (src/Ad.jsx). wide = 728×90, narrow = 320×50.
const AD_SLOTS = ['wide', 'narrow'];
const readAds = async () => {
  const { rows } = await db.query('select key, value from app_settings where key = any($1)', [AD_SLOTS.map((s) => `ad_${s}`)]);
  return Object.fromEntries(AD_SLOTS.map((s) => [s, rows.find((r) => r.key === `ad_${s}`)?.value ?? null]));
};
app.get('/api/ads', async (_req, res) => res.set('Cache-Control', 'public, max-age=300').json(await readAds()));
app.put('/api/admin/ads', auth, admin, async (req, res) => {
  const entries = Object.entries(req.body ?? {});
  if (!entries.length || !entries.every(([k, v]) => AD_SLOTS.includes(k) && (v === null || (typeof v === 'string' && v.trim() && v.length <= 10000)))) {
    return res.status(400).json({ error: 'bad request' });
  }
  await saveSettings(Object.fromEntries(entries.map(([k, v]) => [`ad_${k}`, v])));
  res.json(await readAds());
});

// Study helper chat. The keys and the system prompt (CHAT_SYSTEM_PROMPT) stay on the server; clients can't send a system message.
const CHAT_PER_MINUTE = 10;
const chatTimes = new Map(); // user id → recent request times. ponytail: per-process; move to Postgres if Railway runs >1 instance
const validChat = (m) => Array.isArray(m) && m.length >= 1 && m.length <= 20
  && m.every((x) => ['user', 'assistant'].includes(x?.role) && typeof x.content === 'string' && x.content.trim())
  && m.at(-1).role === 'user' && m.at(-1).content.length <= 2000;
const validScreen = (s) => s === undefined || (typeof s === 'string' && s.length <= 4000); // the open lesson as text (src/lesson.js)

// Makoto's persona, added after CHAT_SYSTEM_PROMPT for companion users. Her warmth follows the affection tier; mature
// poses are only offered once the user is allowed to see them (the client shows whatever tag she picks).
const TIERS = [0, 100, 300, 600, 900];
const TIER_NAMES = ['Stranger', 'Friendly', 'Close', 'Fond', 'Devoted'];
const WARMTH = [
  'You have only just met: be friendly and welcoming from the first message, with a light dry humor, and skip pet names for now.',
  'You are getting comfortable: easygoing and friendly, with the occasional dry joke, and you cheer their progress.',
  'You are close: relaxed and playfully teasing, and you let it show that you enjoy these sessions.',
  'You are fond of them: openly warm, teasing affectionately, and you notice and praise their hard work.',
  'You are devoted: openly affectionate and teasing, clearly delighted by them and proud of how far they have come.',
];
const EMOTIONS = ['idle', 'talking', 'happy', 'laughing', 'cheering', 'surprised', 'thinking', 'confused', 'disappointed', 'embarrassed', 'angry'];
const POSES = [[], ['teacher_stand', 'teacher_glasses', 'teacher_pointer'], ['teacher_wink', 'teacher_over_shoulder', 'teacher_hands_behind_head'],
  ['teacher_sultry', 'pinup_skirt_lift']]; // unlocked at tier 1, 2, 3
const LANG_RULES = {
  en: 'Speak English. Use Japanese or Chinese only for the words and examples you are teaching.',
  ja: 'Speak natural, simple Japanese a learner can follow. After your Japanese, give the English translation on a new line in parentheses.',
  zh: 'Speak natural, simple Mandarin Chinese in simplified characters. After your Chinese, give the English translation on a new line in parentheses.',
};
const personaFor = (user, lang) => {
  const tier = TIERS.findLastIndex((t) => user.affection >= t);
  const adult = user.nsfw && user.mature; // flirting and mature poses wait for the user's own opt-in
  const poses = adult ? POSES.slice(0, tier + 1).flat() : [];
  return [
    // No length rule here: it would override the base prompt's, which lets a "why" question run longer.
    "You are Makoto, the user's Japanese/Chinese study companion: a calm, kind older woman with a dry, gently teasing sense of humor who enjoys helping people learn. "
      + 'You are still a good teacher, and every teaching and safety rule above still applies.',
    `Your relationship with the user is ${TIER_NAMES[tier]} (${tier} of 4). ${WARMTH[tier]} `
      + (adult && tier >= 3 ? 'You may be flirty-teasing. ' : 'Do not flirt. ')
      + 'At every level your replies stay non-explicit: no sexual content.',
    `Start every reply with exactly one emotion tag in square brackets from this list, then your reply: ${[...EMOTIONS, ...poses].join(' ')}. `
      + 'For example: [thinking] Hm. Try that again.'
      + (poses.length ? ` The tags after ${EMOTIONS.at(-1)} are playful teacher poses.` : ''),
    'When the user is upset or raises something serious, drop the teasing and flirting and start with [idle].',
    ...(lang ? [`${LANG_RULES[lang]} This overrides any earlier instruction about the language of your replies.`] : []),
  ].join('\n');
};

app.post('/api/chat', auth, async (req, res) => {
  if (!approved(req.user)) return res.status(403).json({ error: 'not_approved' });
  if (!canChat(req.user)) return res.status(403).json({ error: 'no_chat' });
  const { messages, screen, lang } = req.body ?? {};
  if (!validChat(messages) || !validScreen(screen) || (lang !== undefined && !(typeof lang === 'string' && Object.hasOwn(LANG_RULES, lang)))) return res.status(400).json({ error: 'bad request' });
  const llm = llmOf(await readSettings());
  if (!llm.key || !CHAT_SYSTEM_PROMPT) return res.status(503).json({ error: 'chat not configured' }); // no prompt = no guardrails, so don't answer
  const now = Date.now();
  const recent = (chatTimes.get(req.user.id) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= CHAT_PER_MINUTE) return res.status(429).json({ error: 'slow down' });
  chatTimes.set(req.user.id, [...recent, now]);

  const turns = messages.map(({ role, content }) => ({ role, content: content.slice(0, 4000) }));
  // The open lesson rides on the latest question inside the user's turn, so it can never act as a system instruction.
  if (screen) turns.at(-1).content = `[Lesson screen]\n${screen}\n[/Lesson screen]\n\n${turns.at(-1).content}`;
  let r;
  try {
    r = await fetch(llm.url, {
      method: 'POST',
      headers: { authorization: `Bearer ${llm.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: llm.model,
        messages: [{ role: 'system', content: req.user.companion ? `${CHAT_SYSTEM_PROMPT}\n\n${personaFor(req.user, lang)}` : CHAT_SYSTEM_PROMPT }, ...turns],
        max_completion_tokens: 1500, // includes the model's thinking
        reasoning_effort: 'low', // both are reasoning models: no temperature, thinking kept short (Muse Spark defaults to high)
      }),
      signal: AbortSignal.timeout(45_000),
    });
  } catch {
    return res.status(504).json({ error: 'chat timed out' });
  }
  const data = await r.json().catch(() => ({}));
  const reply = data.choices?.[0]?.message?.content?.trim();
  if (!r.ok || !reply) {
    console.error(llm.id, r.status, data.error?.message ?? `empty reply (finish_reason ${data.choices?.[0]?.finish_reason})`); // never log the user's messages
    // A used-up balance (OpenAI: 429 insufficient_quota; Meta: 402 billing_error) isn't "wait a minute": report it as switched off.
    if (r.status === 402 || data.error?.code === 'insufficient_quota' || data.error?.type === 'insufficient_quota') return res.status(503).json({ error: 'chat unavailable' });
    return res.status(r.status === 429 ? 429 : 502).json({ error: 'chat failed' });
  }
  res.json({ reply });
});

// Word Range leaderboards. The game and its scoring run in the browser; the server only keeps each member's best per
// chapter and ranks them. Names and photos are shown to other members; emails and ids never leave the server.
const BOARD = /^[a-z0-9]{1,8}\.\d{1,2}$/; // level.chapter, e.g. hsk1.0
const MODE = /^(mix|[a-z]{2,6}>[a-z]{2,6})$/; // the pair the best was set with, e.g. zh>en
const MAX_SCORE = 20000; // far above a real minute (≤100 a word, a word every ~0.3 s at the very best)
const members = (p) => `(u.status = 'approved' or lower(u.email) = any($${p}))`; // revoked players drop off the boards

const leaderboards = async (userId, board) => {
  const admins = [...ADMINS];
  const [chapter, total, mine] = await Promise.all([
    db.query(`select name, picture, score, mode, rank::int, (id = $1) as me from (
        select u.id, u.name, u.picture, r.score, r.mode, rank() over (order by r.score desc) as rank
        from range_scores r join users u on u.id = r.user_id where r.board = $2 and ${members(3)}) x
      where rank <= 10 or id = $1 order by rank, name`, [userId, board, admins]),
    db.query(`select name, picture, score::int, rank::int, (id = $1) as me from (
        select u.id, u.name, u.picture, sum(r.score) as score, rank() over (order by sum(r.score) desc) as rank
        from range_scores r join users u on u.id = r.user_id where ${members(2)} group by u.id) x
      where rank <= 10 or id = $1 order by rank, name`, [userId, admins]),
    db.query('select board, score from range_scores where user_id = $1', [userId]),
  ]);
  return { chapter: chapter.rows, total: total.rows, mine: Object.fromEntries(mine.rows.map((r) => [r.board, r.score])) };
};

app.get('/api/range', auth, async (req, res) => {
  if (!approved(req.user)) return res.status(403).json({ error: 'not_approved' });
  const { board } = req.query;
  if (typeof board !== 'string' || !BOARD.test(board)) return res.status(400).json({ error: 'bad request' });
  res.json(await leaderboards(req.user.id, board));
});

app.post('/api/range', auth, async (req, res) => {
  if (!approved(req.user)) return res.status(403).json({ error: 'not_approved' });
  const { board, score, mode } = req.body ?? {};
  if (typeof board !== 'string' || !BOARD.test(board) || typeof mode !== 'string' || !MODE.test(mode)
    || !Number.isInteger(score) || score < 0 || score > MAX_SCORE) return res.status(400).json({ error: 'bad request' });
  const prev = (await db.query('select score from range_scores where user_id = $1 and board = $2', [req.user.id, board])).rows[0]?.score ?? null;
  if (prev === null || score > prev) {
    await db.query(`insert into range_scores (user_id, board, score, mode) values ($1, $2, $3, $4)
      on conflict (user_id, board) do update set score = excluded.score, mode = excluded.mode, updated_at = now()`,
    [req.user.id, board, score, mode]);
  }
  res.json({ prev, ...(await leaderboards(req.user.id, board)) });
});

// Express 5 forwards async errors here. Never leak internals. (4-arg signature is how Express recognises it.)
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const client = err.status >= 400 && err.status < 500;
  if (!client) console.error(err);
  res.status(client ? err.status : 500).json({ error: client ? 'bad request' : 'server error' });
});

app.listen(PORT, () => console.log(`moji-api listening on ${PORT}`));
