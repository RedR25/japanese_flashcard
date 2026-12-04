import { useEffect, useRef, useState } from 'react';
import { MATURE, SPECIALS, tierProgress } from './companion/logic.js';

// GET without a body, PATCH with one; every non-GET needs a JSON body (server 415s otherwise), so DELETE passes {}
const call = async (path, body, method = body === undefined ? 'GET' : 'PATCH') => {
  const res = await fetch(`/api${path}`, method === 'GET' ? {} : {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
  return data;
};

const TABS = [['pending', 'Pending'], ['approved', 'Approved'], ['denied', 'Denied']];
const EMPTY = { pending: 'No pending requests.', approved: 'Nobody approved yet.', denied: 'Nobody denied.' };
// [label, next status, style] per tab
const ACTIONS = {
  pending: [['Approve', 'approved', 'bg-fg text-on-fg hover:bg-fg/90'], ['Deny', 'denied', 'border border-fg/10 text-seal hover:bg-seal/10']],
  approved: [['Revoke', 'denied', 'border border-fg/10 text-seal hover:bg-seal/10']],
  denied: [['Approve', 'approved', 'bg-fg text-on-fg hover:bg-fg/90']],
};

const NAME_RE = /^(teacher|pinup)_[a-z_]{1,32}$/;
const MAX_BYTES = 2 * 1024 * 1024;
const SLOTS = [...[...MATURE].sort((a, b) => a.tier - b.tier).map(({ pose, tier }) => ({ name: pose, tier, kind: 'Pose' })), ...SPECIALS.map((s) => ({ ...s, kind: 'Reward' }))];
const SLOT_NAMES = new Set(SLOTS.map((s) => s.name));
const badFile = (f) => !['image/webp', 'image/png'].includes(f.type) ? 'not webp/png' : f.size > MAX_BYTES ? 'over 2 MB' : null;
const btn = 'h-9 rounded-full border border-fg/10 px-4 text-sm font-semibold transition disabled:opacity-60';
const chip = (on) => `rounded-full border px-3.5 py-1.5 text-sm transition disabled:opacity-50 ${on ? 'border-seal bg-seal/10 text-ink' : 'border-fg/10 text-muted hover:border-fg/25 hover:text-ink'}`;
const toB64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(file);
});

const pretty = (n) => n.replace(/_/g, ' ');
const adminsOnly = <div className="mx-auto max-w-2xl rounded-3xl border border-fg/10 bg-fg/[0.03] p-8 text-center text-sm text-muted">Admins only.</div>;
const accessHint = <> Admin sits behind Cloudflare Access: <a href="/api/admin/unlock" className="font-semibold underline underline-offset-2">sign in to Access</a>, then you’re sent back here.</>;

// One section per avatar; Makoto is the only one so far.
export function Avatars({ account }) {
  if (!account.user?.isAdmin) return adminsOnly;
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Avatars</h1>
      <p className="mt-1.5 text-sm text-muted">Their images. Who gets an avatar is set per person in Manage access.</p>
      <Assets />
    </div>
  );
}

function Assets() {
  const [assets, setAssets] = useState(null);
  const [status, setStatus] = useState([]);
  const [working, setWorking] = useState(false);
  const [busy, setBusy] = useState(() => new Set());
  const [errs, setErrs] = useState({});
  const [error, setError] = useState(null);
  const seq = useRef(0);
  const load = () => {
    const id = ++seq.current; // only the latest response may land
    setError(null);
    return call('/admin/companion/assets').then((r) => id === seq.current && setAssets(r.assets)).catch(() => id === seq.current && setError('Couldn’t load images.'));
  };
  useEffect(() => { load(); }, []);

  // per-slot busy + inline error around one server call, then reload
  const run = async (name, fn) => {
    setErrs((x) => ({ ...x, [name]: null })); setBusy((b) => new Set(b).add(name));
    try { await fn(); } catch (e) { setErrs((x) => ({ ...x, [name]: e.message })); }
    await load();
    setBusy((b) => { const n = new Set(b); n.delete(name); return n; });
  };

  const remove = (name) => confirm(`Delete ${pretty(name)}?`) && run(name, () => call(`/admin/companion/assets/${encodeURIComponent(name)}`, {}, 'DELETE'));

  const uploadOne = (name) => (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const bad = badFile(f);
    if (bad) return setErrs((x) => ({ ...x, [name]: `${f.name}: ${bad}` }));
    run(name, async () => call(`/admin/companion/assets/${name}`, { mime: f.type, data: await toB64(f) }, 'PUT'));
  };

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setWorking(true); setStatus([]);
    const log = (line) => setStatus((l) => [...l, line]);
    for (const f of files) {
      const name = f.name.replace(/\.[^.]+$/, '');
      const bad = !NAME_RE.test(name) ? 'bad name' : badFile(f);
      if (bad) { log(`Skipped ${f.name}: ${bad}`); continue; }
      try {
        await call(`/admin/companion/assets/${name}`, { mime: f.type, data: await toB64(f) }, 'PUT');
        log(`Uploaded ${name}`);
      } catch (err) { log(`Failed ${name}: ${err.message}`); }
    }
    setWorking(false);
    load();
  };

  const byName = new Map(assets?.map((a) => [a.name, a]));
  const extra = assets?.filter((a) => !SLOT_NAMES.has(a.name)) ?? [];

  return (
    <section className="mt-8">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">Makoto</h2>
        {assets && <span className="text-xs text-muted">{SLOTS.filter((s) => byName.has(s.name)).length} of {SLOTS.length} uploaded</span>}
      </div>
      <p className="mt-1.5 text-xs text-muted">Served only to users with Avatar + 18+ who opted in themselves.</p>
      {error && <p role="alert" className="mt-3 flex items-center gap-3 rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal"><span>{error}{assets === null && accessHint}</span> <button type="button" onClick={load} className="font-semibold underline underline-offset-2">Retry</button></p>}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {SLOTS.map((s) => {
          const a = byName.get(s.name);
          const off = busy.has(s.name) || working;
          return (
            <li key={s.name} className="flex flex-col gap-2 rounded-3xl border border-fg/10 bg-fg/[0.03] p-3">
              <div className="grid aspect-[683/1024] place-items-center overflow-hidden rounded-2xl bg-fg/[0.05]">
                {a ? <img src={`/api/admin/companion/assets/${s.name}?v=${encodeURIComponent(a.updated_at)}`} alt={pretty(s.name)} loading="lazy" className="h-full w-full object-cover" />
                  : assets ? <span className="grid h-full w-full place-items-center rounded-2xl border border-dashed border-fg/20 text-xs text-muted">Missing</span>
                    : <span className={`h-full w-full ${error ? '' : 'animate-pulse'}`} />}
              </div>
              <div className="min-w-0">
                <div className="truncate text-sm font-medium">{pretty(s.name)}</div>
                <div className="text-xs text-muted">{s.kind} · tier {s.tier}</div>
                <div className="text-xs text-muted">{a ? `${Math.round(a.bytes / 1024)} KB · ${new Date(a.updated_at).toLocaleDateString()}` : ' '}</div>
              </div>
              {errs[s.name] && <p role="alert" className="text-xs text-seal">{errs[s.name]}</p>}
              <div className="mt-auto flex gap-2">
                <label className={`${btn} inline-flex cursor-pointer items-center text-ink focus-within:ring-2 focus-within:ring-seal hover:bg-fg/[0.05] ${off || !assets ? 'pointer-events-none opacity-60' : ''}`}>
                  <input type="file" aria-label={`${a ? 'Replace' : 'Upload'} ${pretty(s.name)}`} accept="image/webp,image/png" onChange={uploadOne(s.name)} disabled={off || !assets} className="sr-only" />
                  {a ? 'Replace' : 'Upload'}
                </label>
                {a && <button type="button" onClick={() => remove(s.name)} disabled={off} aria-label={`Delete ${pretty(s.name)}`} className={`${btn} text-seal hover:bg-seal/10`}>Delete</button>}
              </div>
            </li>
          );
        })}
      </ul>
      {extra.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-medium">Other uploads</h3>
          <ul className="mt-2 space-y-2">
            {extra.map((a) => (
              <li key={a.name} className="rounded-3xl border border-fg/10 bg-fg/[0.03] p-3">
                <div className="flex items-center gap-3">
                  <div className="min-w-0 flex-1 truncate text-sm font-medium">{a.name}</div>
                  <div className="text-xs text-muted">{Math.round(a.bytes / 1024)} KB</div>
                  <button type="button" onClick={() => remove(a.name)} disabled={busy.has(a.name) || working} aria-label={`Delete ${pretty(a.name)}`} className={`${btn} text-seal hover:bg-seal/10`}>Delete</button>
                </div>
                {errs[a.name] && <p role="alert" className="mt-1 text-xs text-seal">{errs[a.name]}</p>}
              </li>
            ))}
          </ul>
        </div>
      )}
      <label className="mt-4 block text-xs text-muted">Upload several (files named after the slots)
        <input type="file" aria-label="Upload several companion images" multiple accept="image/webp,image/png" onChange={upload} disabled={working || busy.size > 0} className="mt-1 block text-sm disabled:opacity-60" />
      </label>
      <ul className="mt-3 space-y-1 text-xs text-muted" aria-live="polite">{status.map((l, i) => <li key={i}>{l}</li>)}</ul>
    </section>
  );
}

const Avatar = ({ u }) => u.picture
  ? <img src={u.picture} alt="" referrerPolicy="no-referrer" className="h-10 w-10 shrink-0 rounded-full" />
  : <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-seal text-sm font-bold text-white">{(u.name || u.email)[0].toUpperCase()}</span>;

export default function Admin({ account }) {
  const isAdmin = account.user?.isAdmin;
  const [users, setUsers] = useState(null);
  const [tab, setTab] = useState('pending');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(() => new Set());

  useEffect(() => {
    if (!isAdmin) return;
    call('/admin/users').then((r) => setUsers(r.users)).catch(() => setError('Couldn’t load requests.'));
  }, [isAdmin]);

  const setStatus = async (u, status) => {
    const prev = u.status;
    const patch = (s) => setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, status: s } : x)));
    setError(null); patch(status); setBusy((b) => new Set(b).add(u.id));
    try {
      await call(`/admin/users/${u.id}`, { status });
      account.refresh();
    } catch {
      patch(prev); setError(`Couldn’t update ${u.email}. Reverted.`);
    } finally {
      setBusy((b) => { const n = new Set(b); n.delete(u.id); return n; });
    }
  };

  const setFlag = async (u, key, val) => {
    const prev = u[key];
    const patch = (v) => setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, [key]: v } : x)));
    setError(null); patch(val); setBusy((b) => new Set(b).add(u.id));
    try {
      const r = await call(`/admin/users/${u.id}`, { [key]: val });
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, ...r.user } : x))); // server row is the truth
      account.refresh();
    } catch (e) {
      patch(prev); setError(`Couldn’t update ${u.email}: ${e.message}. Reverted.`);
    } finally {
      setBusy((b) => { const n = new Set(b); n.delete(u.id); return n; });
    }
  };

  if (!isAdmin) return adminsOnly;

  const count = (s) => users?.filter((u) => u.status === s).length ?? 0;
  const rows = users?.filter((u) => u.status === tab) ?? [];

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight">Manage access</h1>
      <p className="mt-1.5 text-sm text-muted">Only approved people get into Tomoling.</p>

      <div className="mt-6 flex rounded-full border border-fg/10 bg-fg/[0.03] p-1">
        {TABS.map(([s, label]) => (
          <button key={s} type="button" onClick={() => setTab(s)} aria-pressed={tab === s}
            className={`flex-1 rounded-full py-2 text-sm font-medium transition ${tab === s ? 'bg-fg text-on-fg' : 'text-muted hover:text-ink'}`}>
            {label} <span className={tab === s ? 'text-on-fg/60' : s === 'pending' && count(s) ? 'text-seal' : ''}>{count(s)}</span>
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">
          {error}
          {users === null && accessHint}
        </p>
      )}

      <ul className="mt-4 space-y-2">
        {users === null && !error && <li className="p-6 text-center text-sm text-muted">Loading…</li>}
        {users && !rows.length && <li className="rounded-3xl border border-fg/10 bg-fg/[0.03] p-8 text-center text-sm text-muted">{EMPTY[tab]}</li>}
        {rows.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 rounded-3xl border border-fg/10 bg-fg/[0.03] p-4">
            <Avatar u={u} />
            <div className="min-w-0 flex-1 basis-40">
              <div className="truncate text-sm font-medium">{u.name || u.email}</div>
              <div className="truncate text-xs text-muted">{u.name && `${u.email} · `}{new Date(u.created_at).toLocaleDateString()}</div>
              {tab === 'approved' && u.companion && (
                <div className="truncate text-xs text-muted">
                  {tierProgress(u.affection ?? 0).name} · {u.affection ?? 0}
                  {u.nsfw && <> · {u.mature ? <span className="text-seal">18+ on</span> : '18+ not opted in'}</>}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {ACTIONS[tab].map(([label, next, cls]) => (
                <button key={label} onClick={() => setStatus(u, next)} aria-label={`${label} ${u.email}`} disabled={busy.has(u.id)}
                  className={`h-9 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60 ${cls}`}>{label}</button>
              ))}
              {tab === 'approved' && <>
                <button type="button" onClick={() => setFlag(u, 'chat', !u.chat)} disabled={busy.has(u.id)} aria-pressed={!!u.chat} aria-label={`Chat for ${u.email}`} title="Chatbot. Without it they have just the app." className={chip(u.chat)}>Chat</button>
                <button type="button" onClick={() => setFlag(u, 'companion', !u.companion)} disabled={busy.has(u.id)} aria-pressed={!!u.companion} aria-label={`Avatar for ${u.email}`} title="Makoto, the study companion." className={chip(u.companion)}>Avatar</button>
                <button type="button" onClick={() => setFlag(u, 'nsfw', !u.nsfw)} disabled={busy.has(u.id) || !u.companion} aria-pressed={!!u.nsfw} aria-label={`18+ for ${u.email}${u.companion ? '' : ' (needs Avatar)'}`} title="Mature poses and rewards. They must also opt in themselves." className={chip(u.nsfw)}>18+</button>
              </>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
