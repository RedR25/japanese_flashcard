import { useEffect, useState } from 'react';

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
const NAMES = 'teacher_stand teacher_glasses teacher_pointer teacher_wink teacher_over_shoulder teacher_hands_behind_head teacher_sultry pinup_skirt_lift pinup_cleavage pinup_bent_over';
const chip = (on) => `rounded-full border px-3.5 py-1.5 text-sm transition disabled:opacity-50 ${on ? 'border-seal bg-seal/10 text-ink' : 'border-fg/10 text-muted hover:border-fg/25 hover:text-ink'}`;
const toB64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(file);
});

function Assets() {
  const [assets, setAssets] = useState(null);
  const [status, setStatus] = useState([]);
  const [working, setWorking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);
  const load = () => call('/admin/companion/assets').then((r) => setAssets(r.assets)).catch(() => setError('Couldn’t load images.'));
  useEffect(() => { load(); }, []);

  const remove = async (name) => {
    setError(null); setDeleting(true);
    try { await call(`/admin/companion/assets/${encodeURIComponent(name)}`, {}, 'DELETE'); } catch (e) { setError(`Couldn’t delete ${name}: ${e.message}`); }
    await load();
    setDeleting(false);
  };

  const upload = async (e) => {
    const files = [...e.target.files];
    e.target.value = '';
    if (!files.length) return;
    setWorking(true); setStatus([]);
    const log = (line) => setStatus((l) => [...l, line]);
    for (const f of files) {
      const name = f.name.replace(/\.[^.]+$/, '');
      const bad = !NAME_RE.test(name) ? 'bad name' : !['image/webp', 'image/png'].includes(f.type) ? 'not webp/png' : f.size > MAX_BYTES ? 'over 2 MB' : null;
      if (bad) { log(`Skipped ${f.name}: ${bad}`); continue; }
      try {
        await call(`/admin/companion/assets/${name}`, { mime: f.type, data: await toB64(f) }, 'PUT');
        log(`Uploaded ${name}`);
      } catch (err) { log(`Failed ${name}: ${err.message}`); }
    }
    setWorking(false);
    load();
  };

  return (
    <section className="mt-10">
      <h2 className="text-xl font-semibold tracking-tight">Companion images</h2>
      <p className="mt-1.5 text-xs text-muted">Names: {NAMES}. Served only to users with Avatar + 18+ who opted in themselves.</p>
      {error && <p role="alert" className="mt-3 rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{error}</p>}
      <ul className="mt-4 space-y-2">
        {assets && !assets.length && <li className="rounded-3xl border border-fg/10 bg-fg/[0.03] p-8 text-center text-sm text-muted">No images uploaded.</li>}
        {assets?.map((a) => (
          <li key={a.name} className="flex items-center gap-3 rounded-3xl border border-fg/10 bg-fg/[0.03] p-4">
            <div className="min-w-0 flex-1 truncate text-sm font-medium">{a.name}</div>
            <div className="text-xs text-muted">{Math.round(a.bytes / 1024)} KB</div>
            <button onClick={() => remove(a.name)} disabled={working || deleting} className="h-9 rounded-full border border-fg/10 px-4 text-sm font-semibold text-seal transition hover:bg-seal/10 disabled:opacity-60">Delete</button>
          </li>
        ))}
      </ul>
      <input type="file" aria-label="Upload companion images" multiple accept="image/webp,image/png" onChange={upload} disabled={working} className="mt-4 block text-sm text-muted disabled:opacity-60" />
      {status.length > 0 && <ul className="mt-3 space-y-1 text-xs text-muted" aria-live="polite">{status.map((l, i) => <li key={i}>{l}</li>)}</ul>}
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

  if (!isAdmin) {
    return <div className="mx-auto max-w-2xl rounded-3xl border border-fg/10 bg-fg/[0.03] p-8 text-center text-sm text-muted">Admins only.</div>;
  }

  const count = (s) => users?.filter((u) => u.status === s).length ?? 0;
  const rows = users?.filter((u) => u.status === tab) ?? [];

  return (
    <div className="mx-auto max-w-2xl">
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
          {users === null && <> Admin sits behind Cloudflare Access: <a href="/api/admin/unlock" className="font-semibold underline underline-offset-2">sign in to Access</a>, then you’re sent back here.</>}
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
            </div>
            <div className="flex gap-2">
              {ACTIONS[tab].map(([label, next, cls]) => (
                <button key={label} onClick={() => setStatus(u, next)} disabled={busy.has(u.id)}
                  className={`h-9 rounded-full px-4 text-sm font-semibold transition disabled:opacity-60 ${cls}`}>{label}</button>
              ))}
              {tab === 'approved' && <>
                <button type="button" onClick={() => setFlag(u, 'companion', !u.companion)} disabled={busy.has(u.id)} aria-pressed={!!u.companion} className={chip(u.companion)}>Avatar</button>
                <button type="button" onClick={() => setFlag(u, 'nsfw', !u.nsfw)} disabled={busy.has(u.id) || !u.companion} aria-pressed={!!u.nsfw} className={chip(u.nsfw)}>18+</button>
              </>}
            </div>
          </li>
        ))}
      </ul>

      <Assets />
    </div>
  );
}
