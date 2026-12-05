import { useEffect, useState } from 'react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import { tierProgress } from './companion/logic.js';
import { saveCompanion, setLang, setShow, useCompanion } from './companion/store.js';

// Swatch colours for the preview cards: [paper, card, accent, accent 2] per palette and mode, copied from index.css
// (a preview has to show a look that isn't the current one, so it can't read the live tokens).
const SWATCH = {
  classic: { dark: ['#0a0a0b', '#161619', '#ff5f78', '#34d399'], light: ['#f7f7f9', '#ffffff', '#dc2d55', '#048a60'] },
  vibrant: { dark: ['#0c0a16', '#1a162c', '#ff468c', '#28e6af'], light: ['#fcf8f4', '#ffffff', '#e11e6e', '#009169'] },
};
const ic = { size: 15, 'aria-hidden': true, className: 'text-muted' };
const MODE = [['system', 'System', <Monitor {...ic} />], ['light', 'Light', <Sun {...ic} />], ['dark', 'Dark', <Moon {...ic} />]];
const PALETTE = [['classic', 'Classic', 'The original: calm neutrals, coral accent.'], ['vibrant', 'Vibrant', 'Richer pinks and greens, a hint of colour in the surfaces.']];
const SPEAKS = [['en', 'English'], ['ja', '日本語', 'ja'], ['zh', '中文', 'zh-Hans']]; // [store id, label, lang attribute]

const card = (on) => `relative flex flex-col gap-3 rounded-2xl border p-3 text-left transition ${on ? 'border-seal bg-seal/10' : 'border-fg/10 bg-fg/[0.03] hover:border-fg/25'}`;
const tick = <Check size={14} aria-hidden className="absolute right-3 top-3 text-seal" />;

// A tiny page mock-up: background, a card with two lines of "text", and the two accents.
function Preview({ colors: [paper, surface, a, b], className = '' }) {
  return (
    <span aria-hidden className={`flex h-16 items-end gap-1.5 rounded-xl p-2 ring-1 ring-inset ring-fg/10 ${className}`} style={{ background: paper }}>
      <span className="flex h-full flex-1 flex-col justify-center gap-1 rounded-lg px-2" style={{ background: surface }}>
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: a }} />
        <span className="h-1.5 w-1/2 rounded-full opacity-70" style={{ background: b }} />
      </span>
      <span className="h-5 w-5 shrink-0 rounded-full" style={{ background: `linear-gradient(135deg, ${a}, ${b})` }} />
    </span>
  );
}

function Toggle({ on, onChange, disabled, title, hint }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} disabled={disabled}
      className="flex items-center gap-3 rounded-2xl border border-fg/10 bg-fg/[0.03] p-3 text-left transition hover:border-fg/25 disabled:opacity-60">
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block text-xs text-muted">{hint}</span>
      </span>
      <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition ${on ? 'bg-seal' : 'bg-fg/15'}`}>
        <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? 'left-5' : 'left-1'}`} />
      </span>
    </button>
  );
}

// Makoto: "Show" is per device; the 18+ opt-in is saved on the account, and only offered once the admin granted it.
function Companion({ account }) {
  const { show, affection, lang } = useCompanion();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const { name, into, span } = tierProgress(affection);
  const setMature = async (mature) => {
    setSaving(true); setError(null);
    try { await saveCompanion({ mature }); } catch { setError('Couldn’t save that. Try again.'); }
    await account.refresh(); // also picks up a grant the admin just withdrew
    setSaving(false);
  };
  return (
    <section className="mt-5 grid gap-5 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
      <h2 className="text-sm font-semibold">Companion</h2>
      <Toggle on={show} onChange={setShow} title="Show Makoto" hint="Your study companion, beside the cards and in the chat." />
      <div role="group" aria-label="Makoto speaks" className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Makoto speaks</span>
        <div className="grid grid-cols-3 gap-2">
          {SPEAKS.map(([id, label, attr]) => (
            <button key={id} aria-pressed={lang === id} onClick={() => setLang(id)} className={card(lang === id)}>
              <span lang={attr} className="text-sm font-medium">{label}</span>
              {lang === id && tick}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted">Her lines and chat replies. Japanese and Chinese come with English underneath. Saved on this device.</p>
      </div>
      <div className="grid gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted">Affection</span>
        <div className="flex items-baseline justify-between text-sm">
          <span className="font-medium">{name}</span>
          <span className="text-xs tabular-nums text-muted">{span ? `${into} / ${span}` : 'Max'}</span>
        </div>
        <div role="progressbar" aria-label={`Affection: ${name}`} aria-valuemin={0} aria-valuemax={span ?? 1} aria-valuenow={span ? into : 1}
          className="h-1.5 overflow-hidden rounded-full bg-line">
          <div className="h-full rounded-full bg-seal transition-[width] duration-500" style={{ width: `${span ? (into / span) * 100 : 100}%` }} />
        </div>
      </div>
      {account.user.nsfw && (
        <div className="grid gap-2">
          <Toggle on={account.user.mature} onChange={setMature} disabled={saving} title="Mature content (18+)"
            hint="Lets Makoto use suggestive outfits and poses. Only you can turn this on." />
          {error && <p role="alert" className="rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{error}</p>}
        </div>
      )}
    </section>
  );
}

// GET with no body, PUT with one. Behind Cloudflare Access, so a locked session fails the fetch itself.
const llmApi = async (body) => {
  const res = await fetch('/api/admin/llm', body ? { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// Admins: which provider answers every chat, and its API key. Keys are write-only: only their last 4 characters come back.
function ChatModel() {
  const [llm, setLlm] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState({});
  useEffect(() => { llmApi().then(setLlm, () => setError('locked')); }, []);
  const save = async (body) => {
    setBusy(true); setError(null);
    try { setLlm(await llmApi(body)); setDrafts({}); } catch { setError('Couldn’t save that. A key is 8–500 characters, no spaces.'); }
    setBusy(false);
  };
  const active = llm?.providers.find((p) => p.id === llm.provider);
  return (
    <section className="mt-5 grid gap-5 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
      <div>
        <h2 className="text-sm font-semibold">Chat model</h2>
        <p className="mt-0.5 text-xs text-muted">Admins only. Answers every chat on the site. Keys are saved on the server and never shown again.</p>
      </div>
      {error === 'locked'
        ? <p className="text-sm text-muted">Couldn’t load it. Admin sits behind Cloudflare Access: <a href="/api/admin/unlock?to=settings" className="font-semibold underline underline-offset-2">sign in to Access</a>, then you’re sent back here.</p>
        : error && <p role="alert" className="rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{error}</p>}
      {llm && <>
        <div role="group" aria-label="Chat provider" className="grid gap-2 sm:grid-cols-2">
          {llm.providers.map((p) => (
            <button key={p.id} aria-pressed={llm.provider === p.id} disabled={busy} onClick={() => llm.provider !== p.id && save({ provider: p.id })} className={card(llm.provider === p.id)}>
              <span>
                <span className="block text-sm font-medium">{p.name}</span>
                <span className="block font-mono text-xs text-muted">{p.model}</span>
              </span>
              <span className={`text-xs ${p.key ? 'text-muted' : 'text-seal'}`}>{p.key ? `Key ${p.key}${p.fromEnv ? ' (from server env)' : ''}` : 'No key'}</span>
              {llm.provider === p.id && tick}
            </button>
          ))}
        </div>
        {!active?.key && <p role="alert" className="rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{active?.name} has no key, so chat is off for everyone until you add one.</p>}
        {llm.providers.map((p) => (
          <form key={p.id} onSubmit={(e) => { e.preventDefault(); save({ keys: { [p.id]: drafts[p.id].trim() } }); }} className="flex flex-wrap items-center gap-2">
            <input type="password" autoComplete="off" spellCheck={false} value={drafts[p.id] ?? ''} onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
              placeholder={`${p.key ? 'Replace' : 'Add'} ${p.name} API key`} aria-label={`${p.name} API key`}
              className="h-10 min-w-0 flex-1 basis-56 rounded-full border border-fg/10 bg-fg/[0.04] px-4 text-sm outline-none transition placeholder:text-muted/70 focus:border-fg/25" />
            <button type="submit" disabled={busy || !drafts[p.id]?.trim()} className="h-10 rounded-full bg-fg px-4 text-sm font-semibold text-on-fg transition hover:bg-fg/90 disabled:opacity-40">Save</button>
            {p.key && !p.fromEnv && (
              <button type="button" disabled={busy} onClick={() => confirm(`Remove the ${p.name} key?`) && save({ keys: { [p.id]: null } })}
                className="h-10 rounded-full border border-fg/10 px-4 text-sm font-semibold text-seal transition hover:bg-seal/10 disabled:opacity-60">Remove</button>
            )}
          </form>
        ))}
      </>}
    </section>
  );
}

// Admins: the ad network's banner code per slot. Visitors who aren't members see it (src/Ad.jsx); empty removes the slot.
const AD_FIELDS = [['wide', 'Wide banner, 728 × 90', 'Shown on tablets and computers.'], ['narrow', 'Phone banner, 320 × 50', 'Shown on phones.']];
function Ads() {
  const [saved, setSaved] = useState(null);
  const [drafts, setDrafts] = useState({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  useEffect(() => { fetch('/api/ads', { cache: 'no-store' }).then((r) => r.json()).then((a) => { setSaved(a); setDrafts(a); }, () => setNote('Couldn’t load the ad slots.')); }, []);
  const save = async (slot) => {
    setBusy(true); setNote(null);
    try {
      const res = await fetch('/api/admin/ads', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ [slot]: drafts[slot]?.trim() || null }) });
      if (!res.ok) throw new Error();
      const a = await res.json();
      setSaved(a); setDrafts((d) => ({ ...d, [slot]: a[slot] })); setNote('Saved. Visitors see it within 5 minutes.');
    } catch { setNote('Couldn’t save. If you just opened Settings, sign in to Cloudflare Access from the Chat model section first.'); }
    setBusy(false);
  };
  return (
    <section className="mt-5 grid gap-5 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
      <div>
        <h2 className="text-sm font-semibold">Ads</h2>
        <p className="mt-0.5 text-xs text-muted">Admins only. Shown to visitors who aren’t members. Paste the code of an Adsterra Banner unit of the matching size. Leave a box empty to remove that ad.</p>
      </div>
      {note && <p role="status" className="rounded-xl bg-fg/[0.05] px-3 py-2 text-xs text-muted">{note}</p>}
      {saved && AD_FIELDS.map(([slot, label, hint]) => (
        <div key={slot} className="grid gap-2">
          <label htmlFor={`ad-${slot}`} className="text-xs font-semibold uppercase tracking-wider text-muted">{label}</label>
          <textarea id={`ad-${slot}`} rows={4} spellCheck={false} value={drafts[slot] ?? ''} onChange={(e) => setDrafts((d) => ({ ...d, [slot]: e.target.value }))}
            placeholder="<script>atOptions = { 'key' : '…', 'format' : 'iframe', … }</script><script src=…></script>"
            className="resize-y rounded-2xl border border-fg/10 bg-fg/[0.04] px-4 py-3 font-mono text-xs outline-none transition placeholder:text-muted/60 focus:border-fg/25" />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-muted">{hint} {saved[slot] ? 'Live.' : 'Empty.'}</span>
            <button onClick={() => save(slot)} disabled={busy || (drafts[slot] ?? '') === (saved[slot] ?? '')}
              className="h-9 rounded-full bg-fg px-4 text-sm font-semibold text-on-fg transition hover:bg-fg/90 disabled:opacity-40">Save</button>
          </div>
        </div>
      ))}
    </section>
  );
}

export default function Settings({ theme, setTheme, account }) {
  const sw = SWATCH[theme.palette];
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1.5 text-sm text-muted">Appearance is saved on this device.</p>

      <section className="mt-6 grid gap-5 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
        <h2 className="text-sm font-semibold">Appearance</h2>
        <div role="group" aria-label="Mode" className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Mode</span>
          <div className="grid grid-cols-3 gap-2">
            {MODE.map(([id, label, icon]) => (
              <button key={id} aria-pressed={theme.mode === id} onClick={() => setTheme({ mode: id })} className={card(theme.mode === id)}>
                {id === 'system'
                  ? <span className="flex h-16 overflow-hidden rounded-xl"><Preview colors={sw.light} className="flex-1 rounded-r-none" /><Preview colors={sw.dark} className="flex-1 rounded-l-none" /></span>
                  : <Preview colors={sw[id]} />}
                <span className="flex items-center gap-2 text-sm font-medium">{icon}{label}</span>
                {theme.mode === id && tick}
              </button>
            ))}
          </div>
        </div>
        <div role="group" aria-label="Colours" className="grid gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-muted">Colours</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {PALETTE.map(([id, label, blurb]) => (
              <button key={id} aria-pressed={theme.palette === id} onClick={() => setTheme({ palette: id })} className={card(theme.palette === id)}>
                <span className="grid grid-cols-2 gap-1.5"><Preview colors={SWATCH[id].dark} /><Preview colors={SWATCH[id].light} /></span>
                <span>
                  <span className="block text-sm font-medium">{label}</span>
                  <span className="block text-xs text-muted">{blurb}</span>
                </span>
                {theme.palette === id && tick}
              </button>
            ))}
          </div>
        </div>
      </section>
      {account?.user?.companion && <Companion account={account} />}
      {account?.user?.isAdmin && <><ChatModel /><Ads /></>}
    </div>
  );
}
