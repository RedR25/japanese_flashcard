import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { MOOD_REST, POSES, SPECIALS, allowedTags, tierOf } from './logic.js';
import { configure, dismissPopup, dismissSpecial, emit, saveCompanion, useCompanion } from './store.js';

const CASUAL = new Set(POSES);
// Mature poses and rewards come from the gated asset route, so they're only asked for once the account opted in;
// a mature pose left over from before an opt-out shows a casual one instead.
const TALKING = '/companion/casual/talking.webp';
const src = (name, mature) => (CASUAL.has(name) ? `/companion/casual/${name}.webp` : mature ? `/api/companion/assets/${name}` : TALKING);
// A mature sprite the admin hasn't uploaded yet (404) or a lapsed grant (403): show a casual one, once, rather than nothing.
const fallback = (e) => { if (!e.currentTarget.src.endsWith(TALKING)) e.currentTarget.src = TALKING; };
let greeted = false; // she says hello once per page load

// Crop boxes [x, y, w, h] of the 683×1024 sprite; she stands in the same place on every pose (never on a reward).
const STAGE = [120, 10, 443, 640]; // head to mid-thigh: the study stage
const CLOSE = [140, 10, 403, 500]; // head to waist: the corner cut-in
const BUST = [196, 10, 290, 340]; // head and shoulders: the chat header
const BADGE = [206, 15, 270, 270]; // her head: the chat button
// The frame takes the box's shape and the sprite is shifted under it; a bounce springs from the box's bottom edge.
const place = ([x, y, w, h]) => ({
  width: `${(683 / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%`, maxWidth: 'none', transformOrigin: `50% ${((y + h) / 1024) * 100}%`,
});

// The current pose inside one crop box. A span, so it's valid inside a button; position and display come from className.
function Crop({ box, bounce, className = '', style, onClick, children }) {
  const pose = useCompanion((s) => s.pose);
  const mature = useCompanion((s) => s.mature);
  return (
    <span aria-hidden onClick={onClick} className={`overflow-hidden ${className}`} style={{ aspectRatio: `${box[2]} / ${box[3]}`, ...style }}>
      <img key={pose} src={src(pose, mature)} alt="" onError={fallback} style={place(box)}
        className={`absolute ${bounce ? 'motion-safe:animate-[companion-bounce_380ms_cubic-bezier(.2,.8,.2,1)]' : ''}`} />
      {children}
    </span>
  );
}

// A line in the language picked in Settings; Japanese and Chinese come with the English under them.
export function Say({ line, sub = 'text-muted' }) {
  const lang = useCompanion((s) => s.lang);
  if (lang === 'en') return <span className="block">{line.en}</span>;
  return (
    <>
      <span lang={lang === 'ja' ? 'ja' : 'zh-Hans'} className={`block ${lang === 'ja' ? 'font-ja' : 'font-zh'}`}>{line[lang]}</span>
      <span className={`mt-0.5 block text-xs ${sub}`}>{line.en}</span>
    </>
  );
}

// Her line as a visual-novel text box over her lower half.
const Dialogue = ({ line }) => (
  <span className="absolute inset-x-3 bottom-3 block rounded-2xl border border-fg/10 bg-pop/90 px-4 py-3 text-sm shadow-lg backdrop-blur-md">
    <span className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.16em] text-seal">Makoto</span>
    <Say line={line} />
  </span>
);

// Rendered once by Shell: feeds the account into the store, greets, syncs affection and shows rewards, the corner
// cut-in and the one screen-reader announcement of her line. It re-renders on every pose so Shell doesn't.
export function CompanionHost({ account }) {
  const { user, refresh } = account;
  const { enabled, mature, affection, show, line } = useCompanion();
  const on = !!user?.companion && show;
  const saved = useRef(null); // the affection the server holds

  useEffect(() => {
    saved.current = user?.affection ?? 0;
    configure({ enabled: on, persona: !!user?.companion, mature: !!user?.mature, affection: user?.affection ?? 0, owner: user?.email });
    if (on && !greeted) { greeted = true; emit('greet', { hour: new Date().getHours() }); }
  }, [on, user?.companion, user?.mature, user?.affection, user?.email]);

  useEffect(() => {
    if (!enabled || affection === saved.current) return undefined;
    // An admin revoke mid-session shows up here first (403, or mature now false): refresh so she hides / drops the 18+ set.
    const t = setTimeout(() => saveCompanion({ affection })
      .then((r) => { saved.current = affection; if (r.user && r.user.mature !== mature) refresh(); },
        (e) => { console.warn('Makoto: affection sync failed', e); if (e.status === 403) refresh(); }), 1500); // the next gain tries again
    return () => clearTimeout(t);
  }, [enabled, affection, mature, refresh]);

  const tier = tierOf(affection);
  useEffect(() => { // warm the cache so a new pose doesn't blink in
    if (!enabled) return;
    const names = [...allowedTags({ tier, mature }), ...(mature ? [MOOD_REST, ...SPECIALS.filter((s) => s.tier <= tier).map((s) => s.name)] : [])];
    for (const n of names) new Image().src = src(n, mature);
  }, [enabled, mature, tier]);

  return (
    <>
      <RewardCard />
      <CompanionPopup />
      <div aria-live="polite" className="sr-only">{line && <Say line={line} />}</div>
    </>
  );
}

// Study page, wide screens: big beside the card, head to mid-thigh, cut off by the panel's bottom edge.
export function CompanionStage() {
  const enabled = useCompanion((s) => s.enabled);
  const line = useCompanion((s) => s.line);
  if (!enabled) return null;
  return (
    <Crop box={STAGE} bounce className="companion-stage relative hidden shrink-0 self-end lg:block lg:w-[17rem] xl:w-[24rem] 2xl:w-[27rem]">
      {line && <Dialogue line={line} />}
    </Crop>
  );
}

// The corner cut-in for the big moments, on every page but a Study page that shows her stage (index.css). Below the
// chat button (z-40). On phones it covers the card's buttons, so it takes taps there (a tap dismisses it) instead of
// letting them through to a button you can't see; from sm up it never takes a click. Her line is announced by the host.
export function CompanionPopup() {
  const on = useCompanion((s) => s.enabled && s.popup);
  const line = useCompanion((s) => s.line);
  if (!on) return null;
  return (
    <Crop box={CLOSE} style={{ width: `min(70vw, 30rem, calc(64vh * ${CLOSE[2]} / ${CLOSE[3]}))` }}
      onClick={dismissPopup} className="companion-popup pointer-events-auto fixed bottom-0 left-0 z-30 origin-bottom-left lg:left-64 motion-safe:animate-[companion-pop_420ms_cubic-bezier(.2,.8,.2,1)] sm:pointer-events-none">
      {line && <Dialogue line={line} />}
    </Crop>
  );
}

export const CompanionFace = ({ className = '' }) => <Crop box={BADGE} className={`relative ${className}`} />;
export const CompanionBust = ({ className = '' }) => <Crop box={BUST} className={`relative ${className}`} />;

export function RewardCard() {
  const { special, specialLine, mature } = useCompanion();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (special && !d.open) d.showModal();
    if (!special && d.open) d.close();
  }, [special]);
  return (
    <dialog ref={ref} onClose={dismissSpecial} onClick={(e) => e.target === ref.current && dismissSpecial()} aria-label="A reward from Makoto"
      aria-describedby={specialLine ? 'reward-line' : undefined} // the modal makes the host's live region inert
      className="m-auto overflow-hidden rounded-[28px] border border-fg/10 bg-pop p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      {special && (
        <div className="relative">
          <img src={src(special, mature)} alt="Makoto reward illustration" onError={dismissSpecial} className="block max-h-[85dvh] w-auto max-w-[min(36rem,calc(100vw-2rem))]" />
          {specialLine && (
            <div id="reward-line" className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/50 to-transparent px-5 pb-4 pt-14 text-sm text-white">
              <Say line={specialLine} sub="text-white/75" />
            </div>
          )}
          <button onClick={dismissSpecial} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:bg-black/70"><X size={18} /></button>
        </div>
      )}
    </dialog>
  );
}
