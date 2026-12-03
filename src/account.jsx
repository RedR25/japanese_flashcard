import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Cloud, LogOut, Settings, ShieldCheck, X } from 'lucide-react';

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY; // Cloudflare Turnstile; unset = no captcha

const api = async (path, body, method = 'POST') => {
  const res = await fetch(`/api${path}`, body === undefined ? {} : {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || `HTTP ${res.status}`), { status: res.status, data });
  return data;
};

let gis;
const loadGis = () => (gis ??= new Promise((resolve, reject) => {
  const s = Object.assign(document.createElement('script'), { src: 'https://accounts.google.com/gsi/client', async: true });
  s.onload = resolve;
  s.onerror = () => { gis = null; reject(new Error('Google sign-in failed to load')); };
  document.head.append(s);
}));

let ts;
const loadTurnstile = () => (ts ??= new Promise((resolve, reject) => {
  const s = Object.assign(document.createElement('script'), { src: 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit', async: true });
  s.onload = () => resolve(window.turnstile);
  s.onerror = () => { ts = null; reject(new Error('captcha')); };
  document.head.append(s);
}));

// Turnstile on sign-in and sign-up (when a site key is set): it checks in the background while the dialog is open and
// shows a checkbox only if Cloudflare isn't sure. A token is good for one sign-in call, so token() hands over the
// current one (or waits for the next) and spend() starts a fresh check.
function useTurnstile(open) {
  const box = useRef(null);
  const s = useRef({ id: null, token: null, waiting: [], broken: false }).current;
  useEffect(() => {
    if (!SITE_KEY || !open) return undefined;
    let live = true;
    const fail = () => s.waiting.splice(0).forEach((w) => w.reject(new Error('captcha')));
    loadTurnstile().then((t) => {
      if (!live) return;
      s.id = t.render(box.current, {
        sitekey: SITE_KEY, theme: document.documentElement.dataset.mode === 'light' ? 'light' : 'dark', size: 'flexible', appearance: 'interaction-only', 'refresh-expired': 'auto',
        callback: (token) => { Object.assign(s, { token, broken: false }); s.waiting.splice(0).forEach((w) => w.resolve(token)); },
        'expired-callback': () => { s.token = null; },
        'error-callback': () => { s.broken = true; fail(); return true; }, // it retries by itself; until then sign-in says so
      });
    }, () => { s.broken = true; fail(); }); // script blocked (ad blocker, offline): sign-in says so instead of waiting
    return () => { live = false; if (s.id !== null) window.turnstile.remove(s.id); Object.assign(s, { id: null, token: null, broken: false }); fail(); };
  }, [open, s]);
  const token = useCallback(() => (!SITE_KEY ? Promise.resolve(undefined) : s.token ? Promise.resolve(s.token)
    : s.broken ? Promise.reject(new Error('captcha'))
    : new Promise((resolve, reject) => s.waiting.push({ resolve, reject }))), [s]);
  const spend = useCallback(() => { // used or failed: start a fresh check (the script itself failing stays failed)
    s.token = null;
    if (s.id !== null) { s.broken = false; window.turnstile.reset(s.id); }
  }, [s]);
  return { box, token, spend };
}

// "Probably a member": set while this browser's account is approved, cleared on sign-out or a 401 (not on a network
// error). index.html hides the prerendered landing page before first paint when it's set, and App shows its spinner
// instead of the landing while /api/me loads, so members never see the landing flash first.
const MEMBER = 'moji.member';
const hint = (on) => {
  try { if (on) localStorage.setItem(MEMBER, '1'); else localStorage.removeItem(MEMBER); } catch { /* storage blocked: no hint */ }
};

// Signed out: progress lives in localStorage only. Signed in: merged with the account, then synced on every change.
export function useAccount(known, replaceKnown) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  // The hint, or else any known cards: the Gate keeps non-members out of study, so progress means a member. A browser
  // that predates the hint still skips the landing flash. Same test as index.html's boot script; keep them in step.
  const [likelyMember] = useState(() => {
    try { return localStorage.getItem(MEMBER) !== null || (JSON.parse(localStorage.getItem('moji.known')) || []).length > 0; } catch { return false; }
  });
  const [sync, setSync] = useState('idle'); // idle | saving | saved | error
  const [notice, setNotice] = useState(null);
  const synced = useRef(null);

  const approved = Boolean(user && (user.status === 'approved' || user.isAdmin));

  const adopt = useCallback((r) => {
    synced.current = [...r.known].sort().join();
    replaceKnown((local) => new Set([...local, ...r.known]));
    setUser({ ...r.user, pendingCount: r.pendingCount });
    hint(r.user.status === 'approved' || r.user.isAdmin);
  }, [replaceKnown]);
  const signedOut = useCallback(() => { hint(false); setUser(null); }, []);

  const refresh = useCallback(() => api('/me').then(adopt).catch((e) => { if (e.status === 401) signedOut(); }), [adopt, signedOut]);

  useEffect(() => {
    // 401 = signed out; no backend = local-only mode
    api('/me').then(adopt).catch((e) => { if (e.status === 401) signedOut(); }).finally(() => setReady(true));
  }, [adopt, signedOut]);

  useEffect(() => {
    if (!approved) return;
    const ids = [...known].sort();
    if (ids.join() === synced.current) return;
    setSync('saving');
    const t = setTimeout(() => {
      api('/progress', { known: ids }, 'PUT')
        .then(() => { synced.current = ids.join(); setSync('saved'); })
        .catch((e) => { setSync('error'); if (e.status === 401) signedOut(); else if (e.status === 403) refresh(); });
    }, 800);
    return () => clearTimeout(t);
  }, [known, approved, refresh, signedOut]);

  useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(t);
  }, [notice]);

  // mode 'signin' 404s (no_account) for unknown Google accounts; 'signup' creates the account, or just signs in if it exists.
  const authenticate = useCallback(async (accessToken, mode, turnstile) => {
    const r = await api('/auth/google', { accessToken, mode, turnstile });
    adopt(r);
    const first = (r.user.name || r.user.email).split(' ')[0];
    setNotice(r.user.status === 'approved' ? `Welcome back, ${first}`
      : r.user.status === 'denied' ? 'Your request wasn’t approved'
      : r.created ? 'Request sent — you’ll get in once it’s approved' : 'Your request is still pending');
  }, [adopt]);

  const signOut = async () => {
    await api('/auth/logout', {}).catch(() => {});
    signedOut();
    setSync('idle');
    replaceKnown(() => new Set()); // don't leave this account's progress on a shared device
    setNotice('Signed out');
  };

  return { ready, likelyMember, user, approved, sync, notice, authenticate, signOut, refresh, enabled: Boolean(CLIENT_ID) };
}

const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="h-5 w-5" aria-hidden>
    <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
    <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
    <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
    <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
  </svg>
);

const ERRORS = {
  'invalid google token': 'Google couldn’t verify that sign-in. Try again.',
  'unverified google account': 'Google didn’t share a verified email. Allow email access and try again.',
  'google login not configured': 'Sign-in is not available right now.',
  captcha: 'Couldn’t confirm you’re human. Wait a moment and try again.',
};

export function AuthDialog({ mode, setMode, onClose, account }) {
  const ref = useRef(null);
  const client = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(null); // { token, email } after a sign-in hit no_account
  const open = mode !== null;
  const { box: captchaBox, token: captcha, spend } = useTurnstile(open);

  useEffect(() => {
    const d = ref.current;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) { setBusy(false); setError(null); setPending(null); }
  }, [open]);

  const submit = useCallback(async (token, m) => {
    setBusy(true); setError(null);
    try {
      await account.authenticate(token, m, await captcha());
      onClose();
    } catch (e) {
      if (e.data?.error === 'no_account') { setPending({ token, email: e.data.email }); setMode('signup'); }
      else setError(ERRORS[e.message] || 'Something went wrong. Check your connection and try again.');
    } finally {
      spend();
      setBusy(false);
    }
  }, [account, onClose, setMode, captcha, spend]);

  // Preload GIS on open: requestAccessToken must run synchronously inside the click or the popup gets blocked.
  const latest = useRef();
  latest.current = { mode, submit };
  useEffect(() => {
    if (!open || client.current) return;
    loadGis().then(() => {
      client.current = window.google.accounts.oauth2.initTokenClient({
        client_id: CLIENT_ID,
        scope: 'openid email profile',
        callback: (r) => {
          if (r.error) { setBusy(false); setError('Google sign-in was cancelled.'); }
          else latest.current.submit(r.access_token, latest.current.mode);
        },
        error_callback: () => setBusy(false), // popup closed or blocked
      });
    }).catch(() => setError('Couldn’t reach Google. Check your connection or ad blocker.'));
  }, [open]);

  const google = () => {
    if (!client.current) return setError('Still loading Google, try again in a second.');
    setError(null); setPending(null); setBusy(true);
    client.current.requestAccessToken();
  };

  const signup = mode === 'signup';
  const switchTo = (m) => { setMode(m); setError(null); };
  const tab = (m, label) => (
    <button type="button" onClick={() => switchTo(m)} aria-pressed={mode === m}
      className={`flex-1 rounded-full py-2 text-sm font-medium transition ${mode === m ? 'bg-fg text-on-fg' : 'text-muted hover:text-ink'}`}>{label}</button>
  );

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()} aria-labelledby="auth-title"
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-[28px] border border-fg/10 bg-pop p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      {open && (
        <div className="relative p-7">
          <button onClick={onClose} className="absolute right-4 top-4 rounded-full p-2 text-muted hover:bg-fg/5 hover:text-ink" aria-label="Close"><X size={18} /></button>
          <div className="mb-5 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-seal to-flame font-ja text-xl font-bold text-white" aria-hidden>友</div>
          <h2 id="auth-title" className="text-2xl font-semibold tracking-tight">{signup ? 'Request access' : 'Welcome back'}</h2>
          <p className="mt-1.5 text-sm text-muted">{signup ? 'New accounts are approved by the admin.' : 'Sign in to sync your learned cards.'}</p>

          <div className="mt-6 flex rounded-full border border-fg/10 bg-fg/[0.03] p-1">{tab('signin', 'Sign in')}{tab('signup', 'Request access')}</div>

          {pending && signup ? (
            <div className="mt-5 rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
              <p className="text-sm">No Tomoling account for <span className="font-medium">{pending.email}</span> yet.</p>
              <button onClick={() => submit(pending.token, 'signup')} disabled={busy}
                className="mt-3 flex h-11 w-full items-center justify-center rounded-full bg-fg text-sm font-semibold text-on-fg transition hover:bg-fg/90 disabled:opacity-60">
                {busy ? <Spinner /> : 'Request access'}
              </button>
              <button onClick={google} disabled={busy} className="mt-2 w-full text-xs text-muted hover:text-ink">Use a different Google account</button>
            </div>
          ) : (
            <button onClick={google} disabled={busy}
              className="mt-5 flex h-12 w-full items-center justify-center gap-3 rounded-full bg-fg text-sm font-semibold text-on-fg transition hover:bg-fg/90 active:scale-[.98] disabled:opacity-60">
              {busy ? <Spinner /> : <><GoogleG />{signup ? 'Request access with Google' : 'Sign in with Google'}</>}
            </button>
          )}

          {SITE_KEY && <div ref={captchaBox} className="mt-3" />}
          {error && <p role="alert" className="mt-3 rounded-xl bg-seal/10 px-3 py-2 text-xs text-seal">{error}</p>}

          {signup && (
            <ul className="mt-5 space-y-2 text-sm text-muted">
              {['You’ll get in once the admin approves you', 'Progress synced across phone and desktop', 'No password to remember'].map((t) => (
                <li key={t} className="flex items-center gap-2"><Check size={15} className="shrink-0 text-jade" />{t}</li>
              ))}
            </ul>
          )}

          <p className="mt-6 text-center text-xs text-muted/80">
            {signup ? 'Already approved? ' : 'New to Tomoling? '}
            <button onClick={() => switchTo(signup ? 'signin' : 'signup')} className="font-medium text-ink underline-offset-2 hover:underline">{signup ? 'Sign in' : 'Request access'}</button>
          </p>
          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted/60">We store only your email, name, photo, which cards you’ve learned and your Word Range best scores.</p>
        </div>
      )}
    </dialog>
  );
}

const Spinner = () => <span className="h-4 w-4 animate-spin rounded-full border-2 border-on-fg/20 border-t-on-fg" aria-label="Loading" />;

const SYNC_LABEL = { idle: 'Synced', saving: 'Saving…', saved: 'Synced', error: 'Sync failed, retrying on next change' };

export function UserMenu({ account }) {
  const { name, email, picture, status, isAdmin, pendingCount } = account.user;
  return (
    <details className="relative">
      <summary className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-fg/10 bg-fg/5 py-1 pl-1 pr-3 text-sm hover:bg-fg/10 [&::-webkit-details-marker]:hidden">
        {picture
          ? <img src={picture} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" />
          : <span className="grid h-7 w-7 place-items-center rounded-full bg-seal text-xs font-bold text-white">{(name || email)[0].toUpperCase()}</span>}
        <span className="hidden max-w-[8rem] truncate sm:block">{name?.split(' ')[0] || email}</span>
      </summary>
      <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-fg/10 bg-pop p-2 shadow-2xl">
        <div className="px-3 py-2">
          <div className="truncate text-sm font-medium">{name || email}</div>
          <div className="truncate text-xs text-muted">{email}</div>
        </div>
        {account.approved ? (
          <div className={`flex items-center gap-2 px-3 pb-2 text-xs ${account.sync === 'error' ? 'text-seal' : 'text-muted'}`}>
            <Cloud size={13} />{SYNC_LABEL[account.sync]}
          </div>
        ) : (
          <div className={`px-3 pb-2 text-xs ${status === 'denied' ? 'text-seal' : 'text-muted'}`}>{status === 'denied' ? 'Not approved' : 'Pending approval'}</div>
        )}
        {isAdmin && (
          <a href="#/admin" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-fg/5 hover:text-ink">
            <ShieldCheck size={15} />Manage access
            {pendingCount > 0 && <span className="ml-auto rounded-full bg-seal px-1.5 text-[11px] font-semibold text-white">{pendingCount}</span>}
          </a>
        )}
        <a href="#/settings" className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-fg/5 hover:text-ink">
          <Settings size={15} />Settings
        </a>
        <button onClick={account.signOut} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-muted hover:bg-fg/5 hover:text-ink">
          <LogOut size={15} />Sign out
        </button>
      </div>
    </details>
  );
}
