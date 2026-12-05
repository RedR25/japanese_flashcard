import { useSyncExternalStore } from 'react';
import { MOOD_REST, addAffection, react, tierOf } from './logic.js';

// Makoto's live state. It sits outside React so emit() works from anywhere (study, games, chat) without a provider;
// every change replaces the snapshot, as useSyncExternalStore needs.
const SHOW = 'moji.companion.show'; // "Show Makoto", a per-device choice
const LANG = 'moji.companion.lang'; // the language she speaks, also per device
export const LANGS = ['en', 'ja', 'zh'];
const readShow = () => { try { return JSON.parse(localStorage.getItem(SHOW)) ?? true; } catch { return true; } };
const readLang = () => { try { const l = localStorage.getItem(LANG); return LANGS.includes(l) ? l : 'ja'; } catch { return 'ja'; } };

// persona: the server speaks as Makoto (and tags replies) for every companion account, even with her hidden here.
// mood: her 18+ mood is on; popup: show the reaction as the corner cut-in; specialLine: what she says with a reward.
let state = {
  enabled: false, persona: false, pose: 'idle', line: null, popup: false, special: null, specialLine: null, mood: false,
  mature: false, affection: 0, streak: 0, missRun: 0, show: readShow(), lang: readLang(),
};
let showing = 0; // priority of the reaction on screen; back to 0 once it times out
let last = 'idle'; // the last pose shown, so react() doesn't repeat it
let timer; // settles the reaction on screen, or (once settled) starts the next ambient shift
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
export const peek = () => state; // read outside React (a request body, tests)

export const setShow = (show) => {
  try { localStorage.setItem(SHOW, JSON.stringify(show)); } catch { /* storage blocked: the choice lasts this visit */ }
  set({ show });
};
export const setLang = (lang) => {
  try { localStorage.setItem(LANG, lang); } catch { /* storage blocked: the choice lasts this visit */ }
  set({ lang });
};

// So she never stands frozen: a small pose shift 15-35 s after she settles.
const ambient = () => { timer = setTimeout(() => emit('ambient'), 15000 + Math.random() * 20000); };
const settle = () => { showing = 0; set({ pose: state.mood ? MOOD_REST : 'idle', line: null, popup: false }); ambient(); };

// On every account or setting change. The server's affection is taken for a new account, or when it's higher, so a
// stale account value can't wipe gains made here that are still waiting to sync.
export function configure({ enabled, persona, mature, affection, owner: who }) {
  const a = Number.isFinite(affection) ? affection : 0;
  const patch = { enabled, persona: !!persona, mature, affection: who !== owner || a > state.affection ? a : state.affection };
  owner = who;
  if (!enabled) {
    clearTimeout(timer); showing = 0;
    Object.assign(patch, { pose: 'idle', line: null, popup: false, special: null, specialLine: null, mood: false });
  } else {
    if (!mature) Object.assign(patch, { special: null, specialLine: null, mood: false }); // the 18+ set doesn't outlive the opt-out
    if (!state.enabled) { clearTimeout(timer); ambient(); } // shown again: she moves before her first reaction too
  }
  set(patch);
}

export function emit(event, data) {
  if (!state.enabled) return;
  const streak = event === 'correct' ? state.streak + 1 : event === 'wrong' ? 0 : state.streak;
  const missRun = event === 'correct' ? 0 : event === 'wrong' ? state.missRun + 1 : state.missRun;
  const comeback = event === 'correct' && state.missRun >= 2;
  const r = react({ tier: tierOf(state.affection), mature: state.mature, streak, missRun, comeback, mood: state.mood, last }, event, data);
  const patch = { streak, missRun, mood: r.mood, affection: addAffection(state.affection, r.gain) };
  // A deck's last card can end the session and the chapter at once: the first reward (the kept promise) stays.
  if (r.special && !state.special) Object.assign(patch, { special: r.special, specialLine: r.line });
  if (state.mood && !r.mood) showing = 0; // the mood is over: nothing from it stays on screen
  if (r.priority >= showing) { // so the next card (idle, 0) doesn't cut off the "correct" reaction still showing
    clearTimeout(timer);
    showing = r.priority;
    last = r.pose;
    Object.assign(patch, { pose: r.pose, line: r.line, popup: r.pop });
    if (r.ms > 0) timer = setTimeout(settle, r.ms);
    else ambient();
  }
  set(patch);
}

export const dismissSpecial = () => set({ special: null, specialLine: null });
export const dismissPopup = () => set({ popup: false });

// JSON PUT like account.jsx's api(); throws on a non-2xx answer.
export async function saveCompanion(body) {
  const res = await fetch('/api/companion', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}`), { status: res.status });
  return res.json().catch(() => ({}));
}
