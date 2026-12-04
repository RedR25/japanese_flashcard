import { useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { ArrowLeft, Heart, Pause, Rocket } from 'lucide-react';
import { DECKS, READINGS, fontOf, getDeck, langAttr, withReading } from './decks';
import { acceptFor, norm, pickTarget, promptSize, vocabCards } from './asteroids-logic.js';
import { VOCAB } from './vocab.js';
import { FONT, LANG_ATTR, SIDES, WORD_SIDES, fixFrom, fixTo, gamePairAllowed } from './range/logic.js';
import { emit } from './companion/store.js';

// Typing game: asteroids carry a prompt; type its match to shoot it before it reaches the ground.
// forward: prompt = character, type the reading.  reverse: prompt = reading, type the character (needs an IME).

const GROUND = 0.9; // fraction of field height where asteroids hit
const LIVES = 3;
const KILLS_PER_LEVEL = 8;
const SHAPES = ['46% 54% 52% 48% / 55% 45% 55% 45%', '58% 42% 38% 62% / 47% 60% 40% 53%', '40% 60% 60% 40% / 60% 40% 60% 40%', '52% 48% 44% 56% / 40% 58% 42% 60%'];

const shuffle = (a) => {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; }
  return b;
};

const store = {
  get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ } },
};
const bestKey = (deckId, dir) => `moji.astro.best.${deckId}.${dir}`;

// The N5 / HSK 1 word lists are decks too, picked by level id and played one chapter in one pair (the pair is the direction).
const LEVELS = VOCAB.flatMap((v) => v.levels.map((l) => ({ ...l, native: v.native, pair: v.pair })));
const levelOf = (id) => LEVELS.find((l) => l.id === id);
const chip = (on) => `rounded-full border px-3.5 py-1.5 text-sm transition disabled:pointer-events-none disabled:opacity-30 ${on ? 'border-seal bg-seal/10 text-ink' : 'border-fg/10 text-muted hover:border-fg/25 hover:text-ink'}`;
const cjk = (side) => (side === 'zh' || side === 'ja' ? side : null); // only the 中文 and 日本語 labels are CJK text
const SIZE = ['text-3xl sm:text-4xl', 'text-2xl sm:text-3xl', 'text-lg sm:text-xl', 'text-sm sm:text-base']; // prompt font by promptSize tier
const PAD = [null, 'px-5', 'px-6', 'px-7'];
const IME = ['zh', 'ja', 'kana']; // type sides that need a Japanese / Chinese keyboard
const DEFAULT_PAIR = { n5: ['ja', 'en'], hsk1: ['zh', 'pinyin'] };
// A level's saved chapter and pair, checked: another level's saved pair, an unknown side or a pair without the level's language fall back to its defaults.
const vocabPick = (id, saved) => {
  const level = levelOf(id) ?? LEVELS[0];
  const mine = saved?.level === level.id ? saved : null;
  const [df, dt] = DEFAULT_PAIR[level.id];
  const side = (s, fallback) => (WORD_SIDES.includes(s) ? s : fallback);
  const from = fixFrom(level.lang, side(mine?.from, df), df);
  return { level: level.id, chapter: Number.isInteger(mine?.chapter) && mine.chapter >= 0 ? mine.chapter : 0, from, to: fixTo(level.lang, from, side(mine?.to, dt), WORD_SIDES, gamePairAllowed) };
};
// Each level's chapters load once, when it's first picked.
const loads = new Map();
const loadLevel = (level) => {
  if (!loads.has(level.id)) loads.set(level.id, level.load().then((m) => m.default).catch(() => { loads.delete(level.id); return null; }));
  return loads.get(level.id);
};

export default function Asteroids({ initialDeck, reading, setReading }) {
  const [setup, setSetup] = useState(() => {
    const saved = store.get('moji.astro.setup', {});
    return { deck: initialDeck || (getDeck(saved.deck) || levelOf(saved.deck) ? saved.deck : 'hiragana'), dir: saved.dir === 'reverse' ? 'reverse' : 'forward', vocab: vocabPick(levelOf(saved.deck)?.id ?? saved.vocab?.level, saved.vocab) };
  });
  const level = levelOf(setup.deck); // initialDeck only seeds setup.deck; a vocab level picked from a deck's Play tab still needs its chapters
  const [loaded, setLoaded] = useState({}); // level id -> chapters, or null when it failed to load
  useEffect(() => {
    if (level && loaded[level.id] === undefined) loadLevel(level).then((chapters) => setLoaded((l) => ({ ...l, [level.id]: chapters })));
  }, [level, loaded]);
  const chapters = level ? loaded[level.id] : undefined;
  const v = setup.vocab;
  const ci = chapters ? Math.min(v.chapter, chapters.length - 1) : 0;
  const vocabDeck = useMemo(() => {
    if (!chapters) return null;
    const cards = vocabCards(level, chapters[ci].words, v.from, v.to);
    return { id: `${level.id}.${ci}.${v.from}>${v.to}`, lang: level.lang, title: `${level.title} · ${chapters[ci].title}`, href: `#/v/${level.lang}`, cards,
      vocab: true, glyphFont: FONT[v.from] ?? '', glyphAttr: LANG_ATTR[v.from] ?? 'en', answerAttr: LANG_ATTR[v.to] ?? 'en' };
  }, [level, chapters, ci, v.from, v.to]);
  const [phase, setPhase] = useState('setup'); // setup | play | over
  const [round, setRound] = useState(0);
  const [result, setResult] = useState(null);
  const deck = level ? vocabDeck : withReading(getDeck(setup.deck), reading);
  const dir = level ? 'forward' : setup.dir;
  const key = level ? `moji.astro.best.${level.id}.${ci}.${v.from}>${v.to}` : bestKey(setup.deck, dir);

  const start =() => { store.set('moji.astro.setup', setup); setRound((r) => r + 1); setPhase('play'); };
  const end = (r) => {
    const best = store.get(key, 0);
    if (r.score > best) store.set(key, r.score);
    const newBest = r.score > best && r.score > 0;
    setResult({ ...r, best: Math.max(best, r.score), newBest });
    emit('game-end', { score: r.score, newBest });
    setPhase('over');
  };

  if (phase === 'play') return <Game key={round} deck={deck} dir={dir} onEnd={end} onQuit={() => setPhase('setup')} />;
  if (phase === 'over') return <Over result={result} deck={deck} dir={dir} onAgain={start} onSetup={() => setPhase('setup')} />;
  return <Setup setup={setup} setSetup={setSetup} reading={reading} setReading={setReading} onStart={start} level={level} chapters={chapters} ci={ci} cards={deck?.cards.length ?? 0} best={store.get(key, 0)} />;
}

function Setup({ setup, setSetup, reading, setReading, onStart, level, chapters, ci, cards, best }) {
  const base = level ? null : getDeck(setup.deck);
  const deck = base && withReading(base, reading);
  const sample = deck?.cards[0];
  const v = setup.vocab;
  const patch = (p) => setSetup((s) => ({ ...s, vocab: { ...s.vocab, ...p } }));
  const reason = level && chapters && cards < 4 ? 'Needs at least 4 words that work for this pair.' : null;
  const opt = (active) => `rounded-2xl border p-4 text-left transition ${active ? 'border-seal bg-seal/10' : 'border-fg/10 bg-fg/[0.03] hover:border-fg/25'}`;
  const glyph = deck && <span className={fontOf(deck)} lang={langAttr(deck)}>{sample.glyph}</span>;

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-[#5b7cff] to-[#a77bff]"><Rocket size={22} /></span>
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Asteroid Shooter</h1>
          <p className="text-sm text-muted">Type the match to blast each asteroid before it lands.</p>
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Deck</h2>
      <div className="grid grid-cols-2 gap-3">
        {DECKS.map((d) => (
          <button key={d.id} onClick={() => setSetup((s) => ({ ...s, deck: d.id }))} aria-pressed={setup.deck === d.id} className={opt(setup.deck === d.id)}>
            <span className={`${fontOf(d)} block text-2xl font-bold`} lang={langAttr(d)}>{d.native}</span>
            <span className="mt-1 block font-medium">{d.title}</span>
            <span className="text-xs text-muted">{d.cards.length} cards</span>
          </button>
        ))}
        {LEVELS.map((l) => (
          <button key={l.id} onClick={() => setSetup((s) => (s.deck === l.id ? s : { ...s, deck: l.id, vocab: vocabPick(l.id) }))} aria-pressed={setup.deck === l.id} className={opt(setup.deck === l.id)}>
            <span className={`${FONT[l.lang]} block text-2xl font-bold`} lang={LANG_ATTR[l.lang]}>{l.native}</span>
            <span className="mt-1 block font-medium">{l.title}</span>
            <span className="text-xs text-muted">{l.words} words</span>
          </button>
        ))}
      </div>

      {level && (
        <>
          <h2 className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Chapter</h2>
          {chapters === undefined && <p className="text-sm text-muted">Loading words…</p>}
          {chapters === null && <p className="text-sm text-seal">Couldn’t load the {level.title} words. Reload to try again.</p>}
          {chapters && (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {chapters.map((c, i) => (
                <button key={c.title} onClick={() => patch({ chapter: i })} aria-pressed={i === ci} className={`rounded-xl border px-3 py-2 text-left transition ${i === ci ? 'border-seal bg-seal/10' : 'border-fg/10 bg-fg/[0.02] hover:border-fg/25'}`}>
                  <span className="block text-[11px] tabular-nums text-muted">Chapter {i + 1}</span>
                  <span className="block truncate text-sm font-medium">{c.title}</span>
                </button>
              ))}
            </div>
          )}

          <h2 className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Show → Type</h2>
          <div className="rounded-2xl border border-fg/10 bg-fg/[0.03] p-4">
            {[['Show', v.from, (id) => patch({ from: id, to: fixTo(level.lang, id, v.to, WORD_SIDES, gamePairAllowed) }), (id) => WORD_SIDES.some((o) => gamePairAllowed(level.lang, id, o))],
              ['Type', v.to, (id) => patch({ to: id }), (id) => gamePairAllowed(level.lang, v.from, id)]].map(([name, value, pick, ok]) => (
              <div key={name} role="group" aria-label={name} className="flex flex-col gap-2 py-1.5 sm:flex-row sm:items-center">
                <span className="w-14 shrink-0 text-xs font-semibold uppercase tracking-wider text-muted">{name}</span>
                <div className="flex flex-wrap gap-2">
                  {SIDES.filter((x) => WORD_SIDES.includes(x.id)).map((x) => (
                    <button key={x.id} onClick={() => pick(x.id)} disabled={!ok(x.id)} aria-pressed={value === x.id} className={chip(value === x.id)}>
                      <span lang={LANG_ATTR[cjk(x.id)]} className={FONT[cjk(x.id)]}>{x.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {IME.includes(v.to) && <p className="mt-2 text-xs text-muted/70">Typing {SIDES.find((x) => x.id === v.to).label} needs a {level.lang === 'ja' ? 'Japanese' : 'Chinese'} keyboard (IME).</p>}
          </div>
        </>
      )}

      {base?.pinyinCards && (
        <>
          <h2 className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Reading</h2>
          <div className="grid grid-cols-2 gap-3">
            {READINGS.map(([id, name]) => (
              <button key={id} onClick={() => setReading(id)} aria-pressed={reading === id} className={opt(reading === id)}>
                <span className="block font-medium">{name}</span>
                <span className="text-sm text-muted">{glyph} {withReading(base, id).cards[0].answer}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {base && <h2 className="mb-3 mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Direction</h2>}
      {base && <div className="grid gap-3 sm:grid-cols-2">
        <button onClick={() => setSetup((s) => ({ ...s, dir: 'forward' }))} aria-pressed={setup.dir === 'forward'} className={opt(setup.dir === 'forward')}>
          <span className="block text-xl font-semibold">{glyph} → {sample.answer}</span>
          <span className="mt-1 block text-sm text-muted">See the character, type the {deck.lang === 'ja' ? 'romaji' : `${reading === 'pinyin' ? 'pinyin' : 'Hán Việt name'} or meaning`}.</span>
        </button>
        <button onClick={() => setSetup((s) => ({ ...s, dir: 'reverse' }))} aria-pressed={setup.dir === 'reverse'} className={opt(setup.dir === 'reverse')}>
          <span className="block text-xl font-semibold">{sample.answer} → {glyph}</span>
          <span className="mt-1 block text-sm text-muted">See the reading, type the character. Needs a {deck.lang === 'ja' ? 'Japanese' : 'Chinese'} keyboard (IME).</span>
        </button>
      </div>}

      <button onClick={onStart} disabled={level && (!chapters || cards < 4)} className="mt-10 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-fg text-base font-semibold text-on-fg transition hover:bg-fg/90 active:scale-[.99] disabled:pointer-events-none disabled:opacity-40">
        <Rocket size={18} />Launch
      </button>
      {reason && <p className="mt-3 text-center text-xs text-muted">{reason}</p>}
      <p className="mt-4 text-center text-xs leading-relaxed text-muted">
        {best > 0 && <>Best here: <span className="font-semibold text-ink">{best}</span> · </>}
        Answers fire as you type · <Kbd>Enter</Kbd> when one answer starts another (n / na) · <Kbd>Esc</Kbd> pause
      </p>
    </div>
  );
}

const Kbd = ({ children }) => <kbd className="rounded border border-fg/15 bg-fg/5 px-1.5 py-0.5 font-sans text-[11px]">{children}</kbd>;

function Game({ deck, dir, onEnd, onQuit }) {
  const g = useRef(null);
  if (!g.current) g.current = { rocks: [], fx: [], bag: [], id: 0, time: 0, spawnIn: 0.4, score: 0, combo: 0, bestCombo: 0, kills: 0, lives: LIVES, missed: new Map(), paused: false };
  const [, frame] = useReducer((x) => x + 1, 0);
  const [text, setText] = useState('');
  const [miss, setMiss] = useState(0);
  const input = useRef(null);
  const onEndRef = useRef(onEnd);
  onEndRef.current = onEnd;
  const font = deck.glyphFont ?? fontOf(deck);
  const glyphAttr = deck.glyphAttr ?? langAttr(deck);

  useEffect(() => {
    const spawn = (s, level) => {
      if (s.rocks.length >= 2 + level) return;
      if (!s.bag.length) s.bag = shuffle(deck.cards);
      const card = s.bag.pop();
      const prompt = dir === 'forward' ? card.glyph : card.answer;
      if (s.rocks.some((r) => r.prompt === prompt)) return;
      const fall = Math.max(3.2, 10 - level * 0.7) * (0.85 + Math.random() * 0.3); // seconds to reach the ground
      const size = deck.vocab ? promptSize(prompt) : 0; // vocab prompts can be long; the rock grows to hold them
      s.rocks.push({ id: ++s.id, card, prompt, size, accept: acceptFor(card, deck, dir), x: 8 + Math.random() * 84, y: -0.06, v: GROUND / fall, spin: (Math.random() - 0.5) * 50, shape: SHAPES[s.id % SHAPES.length] });
    };

    let raf;
    let last = performance.now();
    const step = (now) => {
      const s = g.current;
      const dt = Math.min(now - last, 50) / 1000; // clamp so a stalled frame doesn't teleport rocks
      last = now;
      if (!s.paused) {
        s.time += dt;
        const level = 1 + Math.floor(s.kills / KILLS_PER_LEVEL);
        if ((s.spawnIn -= dt) <= 0) { spawn(s, level); s.spawnIn = Math.max(0.7, 2.3 - level * 0.16) * (0.8 + Math.random() * 0.4); }
        for (const r of s.rocks) r.y += r.v * dt;
        for (const r of s.rocks) {
          if (r.y < GROUND) continue;
          s.lives--; s.combo = 0; s.missed.set(r.card.id, r.card);
          s.fx.push({ id: ++s.id, kind: 'crash', x: r.x, y: GROUND, t: s.time, card: r.card });
        }
        s.rocks = s.rocks.filter((r) => r.y < GROUND);
        s.fx = s.fx.filter((f) => s.time - f.t < 1);
        if (s.lives <= 0) {
          onEndRef.current({ score: s.score, kills: s.kills, level, bestCombo: s.bestCombo, missed: [...s.missed.values()] });
          return;
        }
      }
      frame();
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    const hide = () => { if (document.hidden) { g.current.paused = true; frame(); } };
    document.addEventListener('visibilitychange', hide);
    return () => { cancelAnimationFrame(raf); document.removeEventListener('visibilitychange', hide); };
  }, [deck, dir]);

  const fire = (value, force) => {
    const s = g.current;
    if (s.paused) return;
    const r = pickTarget(s.rocks, value, force);
    if (r) {
      s.rocks = s.rocks.filter((x) => x !== r);
      s.combo++; s.kills++;
      s.bestCombo = Math.max(s.bestCombo, s.combo);
      const pts = 10 * (1 + Math.floor((s.combo - 1) / 5));
      s.score += pts;
      s.fx.push({ id: ++s.id, kind: 'hit', x: r.x, y: r.y, t: s.time, card: r.card, pts });
      setText('');
    } else if (force && norm(value)) {
      s.combo = 0;
      setMiss((m) => m + 1);
      setText('');
    }
  };

  const togglePause = () => { g.current.paused = !g.current.paused; frame(); input.current?.focus(); };

  const s = g.current;
  const typed = norm(text);
  const level = 1 + Math.floor(s.kills / KILLS_PER_LEVEL);
  const mult = 1 + Math.floor(Math.max(s.combo - 1, 0) / 5);
  const dead = typed && !s.rocks.some((r) => r.accept.some((a) => a.startsWith(typed)));
  const flash = s.fx.some((f) => f.kind === 'crash' && s.time - f.t < 0.3);

  return ( // fixed: the game covers the app shell (sidebar, chat button) while it runs
    <div data-mode="dark" className="fixed inset-x-0 top-0 z-50 flex h-[100dvh] select-none flex-col bg-[#05050a] text-ink">
      <header className="flex items-center gap-2 border-b border-fg/5 px-3 py-2 sm:gap-3 sm:px-5">
        <button onClick={onQuit} className="rounded-lg p-2 text-muted hover:text-ink" aria-label="Quit to setup"><ArrowLeft size={20} /></button>
        <div className="flex gap-1" role="img" aria-label={`${s.lives} lives left`}>
          {Array.from({ length: LIVES }, (_, i) => <Heart key={i} size={18} className={i < s.lives ? 'fill-seal text-seal' : 'text-fg/15'} />)}
        </div>
        <div className="mx-auto text-center">
          <div className="text-2xl font-semibold tabular-nums leading-none">{s.score}</div>
          <div className="text-[11px] text-muted">Level {level}</div>
        </div>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${mult > 1 ? 'bg-seal/15 text-seal' : 'text-muted'}`}>{s.combo} combo · ×{mult}</span>
        <button onClick={togglePause} className="rounded-lg p-2 text-muted hover:text-ink" aria-label="Pause"><Pause size={18} /></button>
      </header>

      <div className="starfield relative flex-1 overflow-hidden" onPointerDown={(e) => { e.preventDefault(); input.current?.focus(); }}>
        <div className={`pointer-events-none absolute inset-0 bg-seal/15 transition-opacity duration-300 ${flash ? 'opacity-100' : 'opacity-0'}`} />
        <div className="absolute inset-x-0 border-t border-dashed border-seal/25" style={{ top: `${GROUND * 100}%` }} />

        <svg className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {s.fx.filter((f) => f.kind === 'hit' && s.time - f.t < 0.2).map((f) => (
            <line key={f.id} x1="50" y1="97" x2={f.x} y2={f.y * 100} stroke="rgb(255 95 120)" strokeWidth="3" vectorEffect="non-scaling-stroke" opacity={1 - (s.time - f.t) / 0.2} />
          ))}
        </svg>

        {s.rocks.map((r) => {
          const targeted = typed && r.accept.some((a) => a.startsWith(typed));
          return (
            <div key={r.id} className="absolute -translate-x-1/2 -translate-y-1/2" style={{ left: r.size ? `clamp(5.5rem, ${r.x}%, calc(100% - 5.5rem))` : `${r.x}%`, top: `${r.y * 100}%` }}>
              <div className={`relative grid min-h-16 min-w-16 place-items-center sm:min-h-20 sm:min-w-20 ${r.size ? `max-w-[11rem] py-3 ${PAD[r.size]}` : 'h-16 w-16 sm:h-20 sm:w-20'}`}>
                <div className={`rock absolute inset-0 ${targeted ? 'rock-target' : ''}`} style={{ borderRadius: r.shape, transform: r.size ? undefined : `rotate(${r.spin * s.time}deg)` }} />
                <span className={`relative text-center font-bold leading-tight text-white drop-shadow ${r.size ? '[overflow-wrap:anywhere]' : ''} ${dir === 'forward' ? `${font} ${SIZE[r.size ?? 0]}` : 'text-base sm:text-lg'}`}
                  lang={dir === 'forward' ? glyphAttr : undefined}>{r.prompt}</span>
              </div>
            </div>
          );
        })}

        {s.fx.map((f) => (
          <div key={f.id} className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${f.x}%`, top: `${f.y * 100}%` }}>
            {f.kind === 'hit' && <span className="boom absolute left-1/2 top-1/2 h-20 w-20 rounded-full border-2 border-[#ffb547]" />}
            <span className={`rise block whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-semibold ${f.kind === 'hit' ? 'text-[#ffb547]' : 'bg-seal text-white'}`}>
              {f.kind === 'hit' ? `+${f.pts}` : <><span className={font} lang={glyphAttr}>{f.card.glyph}</span> = {f.card.answer}</>}
            </span>
          </div>
        ))}

        <svg className="absolute bottom-[1.5%] left-1/2 h-8 w-8 -translate-x-1/2 drop-shadow-[0_0_12px_rgb(255_95_120/0.7)]" viewBox="0 0 24 24" aria-hidden>
          <path d="M12 2 20 21 12 17 4 21z" fill="rgb(255 95 120)" />
        </svg>

        {s.paused && (
          <button onClick={togglePause} className="absolute inset-0 grid place-items-center bg-black/60 backdrop-blur-sm">
            <span className="text-center"><span className="block text-2xl font-semibold">Paused</span><span className="text-sm text-muted">Click or press Esc to resume</span></span>
          </button>
        )}
      </div>

      <div className="border-t border-fg/5 p-3 sm:p-4">
        <input key={miss} ref={input} autoFocus value={text} placeholder={deck.vocab ? 'Type the answer…' : dir === 'forward' ? 'Type the reading…' : 'Type the character…'}
          onChange={(e) => { setText(e.target.value); if (!e.nativeEvent.isComposing) fire(e.target.value, false); }}
          onCompositionEnd={(e) => fire(e.currentTarget.value, false)}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return; // Enter/Space here belong to the IME
            if (e.key === 'Enter') { e.preventDefault(); fire(text, true); }
            if (e.key === 'Escape') togglePause();
          }}
          lang={deck.vocab ? deck.answerAttr : dir === 'reverse' ? langAttr(deck) : 'en'} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} enterKeyHint="send"
          aria-label="Answer"
          className={`mx-auto block h-12 w-full max-w-md rounded-full border bg-fg/[0.04] px-5 text-center text-lg outline-none transition placeholder:text-muted/60 focus:bg-fg/[0.07] ${miss ? 'animate-shake' : ''} ${dead ? 'border-seal/60 text-seal' : 'border-fg/10 focus:border-fg/25'}`} />
      </div>
    </div>
  );
}

function Over({ result, deck, dir, onAgain, onSetup }) {
  const font = deck.glyphFont ?? fontOf(deck);
  const glyphAttr = deck.glyphAttr ?? langAttr(deck);
  return (
    <div className="mx-auto max-w-xl py-6 text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-seal">Game over</p>
      <div className="mt-3 text-7xl font-semibold tabular-nums tracking-tight">{result.score}</div>
      <p className="mt-2 text-sm text-muted">{result.newBest ? 'New best!' : `Best: ${result.best}`} · {deck.title}{!deck.vocab && ` · ${dir === 'forward' ? 'character → reading' : 'reading → character'}`}</p>

      <div className="mt-8 grid grid-cols-3 gap-3">
        {[['Destroyed', result.kills], ['Level', result.level], ['Best combo', result.bestCombo]].map(([k, v]) => (
          <div key={k} className="rounded-2xl border border-fg/10 bg-fg/[0.03] py-4">
            <div className="text-2xl font-semibold tabular-nums">{v}</div>
            <div className="text-xs text-muted">{k}</div>
          </div>
        ))}
      </div>

      {result.missed.length > 0 && (
        <div className="mt-8 text-left">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">These got through</h2>
          <div className="flex flex-wrap gap-2">
            {result.missed.map((c) => (
              <span key={c.id} className="rounded-xl border border-fg/10 bg-fg/[0.03] px-3 py-2">
                <span className={`${font} mr-2 text-xl font-bold`} lang={glyphAttr}>{c.glyph}</span><span className="text-sm text-muted">{c.answer}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button onClick={onAgain} className="rounded-full bg-fg px-6 py-3 text-sm font-semibold text-on-fg hover:bg-fg/90">Play again</button>
        <button onClick={onSetup} className="rounded-full border border-fg/15 px-6 py-3 text-sm font-semibold hover:bg-fg/5">Change setup</button>
        <a href={deck.href ?? `#/d/${deck.id}`} className="rounded-full border border-fg/15 px-6 py-3 text-sm font-semibold hover:bg-fg/5">Study {deck.title}</a>
      </div>
    </div>
  );
}
