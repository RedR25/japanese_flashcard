import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { POSES, SPECIALS, allowedTags, tierOf } from './logic.js';
import { configure, dismissSpecial, emit, saveCompanion, useCompanion } from './store.js';

const CASUAL = new Set(POSES);
// Mature poses and rewards come from the gated asset route, so they're only asked for once the account opted in;
// a mature pose left over from before an opt-out shows a casual one instead.
const TALKING = '/companion/casual/talking.webp';
const src = (name, mature) => (CASUAL.has(name) ? `/companion/casual/${name}.webp` : mature ? `/api/companion/assets/${name}` : TALKING);
// A mature sprite the admin hasn't uploaded yet (404) or a lapsed grant (403): show a casual one, once, rather than nothing.
const fallback = (e) => { if (!e.currentTarget.src.endsWith(TALKING)) e.currentTarget.src = TALKING; };
// The face: source box x 261–421, y 18–178 of the 683×1024 sprite, the same on every aligned pose (never on a reward).
const FACE = { width: '426.875%', left: '-163.125%', top: '-11.25%', maxWidth: 'none' };
let greeted = false; // she says hello once per page load

// Rendered once by Shell: feeds the account into the store, greets, syncs affection and shows rewards. It re-renders
// on every pose so Shell doesn't.
export function CompanionHost({ account }) {
  const { user, refresh } = account;
  const { enabled, mature, affection, show } = useCompanion();
  const on = !!user?.companion && show;
  const saved = useRef(null); // the affection the server holds

  useEffect(() => {
    saved.current = user?.affection ?? 0;
    configure({ enabled: on, persona: !!user?.companion, mature: !!user?.mature, affection: user?.affection ?? 0, owner: user?.email });
    if (on && !greeted) { greeted = true; emit('greet'); }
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
    const names = [...allowedTags({ tier, mature }), ...(mature ? SPECIALS.filter((s) => s.tier <= tier).map((s) => s.name) : [])];
    for (const n of names) new Image().src = src(n, mature);
  }, [enabled, mature, tier]);

  return <RewardCard />;
}

// Full-body sprite for the Study aside (wide screens only), with her line in a bubble above her head.
export function CompanionStage() {
  const { enabled, pose, line, mature } = useCompanion();
  if (!enabled) return null;
  return (
    <div className="hidden lg:block">
      <div aria-live="polite" className="relative h-24">
        {line && (
          <div className="absolute inset-x-0 bottom-3 rounded-2xl border border-fg/10 bg-pop px-3.5 py-2.5 text-center shadow-lg">
            <p lang="ja" className="font-ja text-sm">{line.ja}</p>
            <p className="mt-0.5 text-xs text-muted">{line.en}</p>
            <span aria-hidden className="absolute -bottom-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 border-b border-r border-fg/10 bg-pop" />
          </div>
        )}
      </div>
      <div className="relative aspect-[683/1024]">
        <img key={pose} src={src(pose, mature)} alt="" aria-hidden onError={fallback}
          className="absolute inset-x-0 bottom-0 w-full origin-bottom motion-safe:animate-[companion-bounce_380ms_cubic-bezier(.2,.8,.2,1)]" />
      </div>
    </div>
  );
}

export function CompanionFace({ className = '' }) {
  const { pose, mature } = useCompanion();
  return (
    <span aria-hidden className={`relative block aspect-square overflow-hidden ${className}`}>
      <img src={src(pose, mature)} alt="" onError={fallback} className="absolute" style={FACE} />
    </span>
  );
}

export function RewardCard() {
  const { special, mature } = useCompanion();
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (special && !d.open) d.showModal();
    if (!special && d.open) d.close();
  }, [special]);
  return (
    <dialog ref={ref} onClose={dismissSpecial} onClick={(e) => e.target === ref.current && dismissSpecial()} aria-label="A reward from Makoto"
      className="m-auto overflow-hidden rounded-[28px] border border-fg/10 bg-pop p-0 text-ink shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm">
      {special && (
        <div className="relative">
          <img src={src(special, mature)} alt="Makoto reward illustration" onError={dismissSpecial} className="block max-h-[85dvh] w-auto max-w-[min(36rem,calc(100vw-2rem))]" />
          <button onClick={dismissSpecial} aria-label="Close" className="absolute right-3 top-3 rounded-full bg-black/50 p-2 text-white backdrop-blur hover:bg-black/70"><X size={18} /></button>
        </div>
      )}
    </dialog>
  );
}
