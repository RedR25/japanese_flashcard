import { useSyncExternalStore } from 'react';
import { addAffection, react, tierOf } from './logic.js';

// Makoto's live state. It sits outside React so emit() works from anywhere (study, games, chat) without a provider;
// every change replaces the snapshot, as useSyncExternalStore needs.
const SHOW = 'moji.companion.show'; // "Show Makoto", a per-device choice
const readShow = () => { try { return JSON.parse(localStorage.getItem(SHOW)) ?? true; } catch { return true; } };

// persona: the server speaks as Makoto (and tags replies) for every companion account, even with her hidden here.
let state = { enabled: false, persona: false, pose: 'idle', line: null, special: null, mature: false, affection: 0, streak: 0, missRun: 0, show: readShow() };
let showing = 0; // priority of the reaction on screen; back to 0 once it times out
let timer;
let owner; // the account whose affection is held here
const subs = new Set();

const set = (patch) => {
  if (Object.keys(patch).every((k) => patch[k] === state[k])) return;
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

// Pass a selector returning a primitive to re-render only when that value changes.
export const useCompanion = (pick = (s) => s) => useSyncExternalStore(subscribe, () => pick(state), () => pick(state));

export const setShow = (show) => {
  try { localStorage.setItem(SHOW, JSON.stringify(show)); } catch { /* storage blocked: the choice lasts this visit */ }
  set({ show });
};

// On every account or setting change. The server's affection is taken for a new account, or when it's higher, so a
// stale account value can't wipe gains made here that are still waiting to sync.
export function configure({ enabled, persona, mature, affection, owner: who }) {
  const a = Number.isFinite(affection) ? affection : 0;
  const patch = { enabled, persona: !!persona, mature, affection: who !== owner || a > state.affection ? a : state.affection };
  owner = who;
  if (!enabled) { clearTimeout(timer); showing = 0; Object.assign(patch, { pose: 'idle', line: null, special: null }); }
  else if (!mature) patch.special = null; // a mature reward doesn't outlive the opt-out
  set(patch);
}

export function emit(event, data) {
  if (!state.enabled) return;
  const streak = event === 'correct' ? state.streak + 1 : event === 'wrong' ? 0 : state.streak;
  const missRun = event === 'correct' ? 0 : event === 'wrong' ? state.missRun + 1 : state.missRun;
  const r = react({ tier: tierOf(state.affection), mature: state.mature, streak, missRun }, event, data);
  const patch = { streak, missRun, affection: addAffection(state.affection, r.gain) };
  if (r.special) patch.special = r.special;
  if (r.priority >= showing) { // so the next card (idle, 0) doesn't cut off the "correct" reaction still showing
    clearTimeout(timer);
    showing = r.priority;
    Object.assign(patch, { pose: r.pose, line: r.line });
    if (r.ms > 0) timer = setTimeout(() => { showing = 0; set({ pose: 'idle', line: null }); }, r.ms);
  }
  set(patch);
}

export const dismissSpecial = () => set({ special: null });

// JSON PUT like account.jsx's api(); throws on a non-2xx answer.
export async function saveCompanion(body) {
  const res = await fetch('/api/companion', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json().catch(() => ({}));
}
