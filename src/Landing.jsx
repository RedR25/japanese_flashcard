import { ArrowRight, Cloud, Crosshair, Layers, Lock, MousePointer2, Repeat } from 'lucide-react';
import Ad from './Ad';
import { DECKS, LANGS, fontOf, gradient, langAttr } from './decks';
import { VOCAB, learnedIn as wordsLearned, wordsIn } from './vocab';
import { UserMenu } from './account';
import { FAQ } from './faq';

// Fan layout, left → right; `lift` drops the outer cards (% of card height). Colors and glyphs live on the decks.
const LOOK = {
  'kana-mixed': { rot: -13, lift: 20 },
  hiragana: { rot: -4, lift: 0, hero: true },
  radicals: { rot: 4, lift: 0 },
  katakana: { rot: 13, lift: 20 },
};
const FAN = Object.keys(LOOK).map((id) => DECKS.find((d) => d.id === id));
const learnedIn = (deck, known) => deck.cards.filter((c) => known.has(c.id)).length;
const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
// The static reference pages written at build (seo/pages.js): real links, so crawlers find them from the home page.
const LEARN = [['/learn/hiragana/', 'Hiragana chart'], ['/learn/katakana/', 'Katakana chart'], ['/learn/chinese-radicals/', 'Chinese radicals'],
  ['/learn/jlpt-n5-vocabulary/', 'JLPT N5 vocabulary'], ['/learn/hsk-1-vocabulary/', 'HSK 1 vocabulary'], ['/learn/', 'All charts and word lists']];

export default function Landing({ known, account, openAuth: setAuth }) {
  const total = new Set(DECKS.flatMap((d) => d.cards.map((c) => c.id))).size;
  const words = VOCAB.reduce((n, v) => n + wordsIn(v), 0);

  return (
    <>
      {/* Clip sideways only (the glow is wider than phones) so the fan's lower corners and shadows aren't cut. */}
      <div className="relative overflow-x-clip">
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-[-20rem] h-[40rem] w-[60rem] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgb(255_95_143/0.18),transparent)]" />
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(var(--fg)/0.06)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_75%)]" />

        {/* lg+: a 1fr | auto | 1fr grid centers the nav on the page, not in the gap between logo and buttons. */}
        <header className="relative z-20 mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <a href="#/" className="flex items-center gap-2.5 justify-self-start font-semibold" aria-label="Tomoling home">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-seal to-flame font-ja text-base font-bold text-white">友</span>
            <span className="hidden text-lg tracking-tight sm:block">Tomoling</span>
          </a>
          <nav className="hidden items-center rounded-full border border-fg/10 bg-fg/[0.04] p-1 text-sm backdrop-blur lg:flex">
            <span className="rounded-full bg-fg/10 px-4 py-1.5 font-medium">Home</span>
            {[['decks', 'Decks'], ['how', 'How it works']].map(([id, label]) => (
              <button key={id} onClick={() => scrollTo(id)} className="rounded-full px-4 py-1.5 text-muted transition hover:text-ink">{label}</button>
            ))}
            <a href="#/play" className="rounded-full px-4 py-1.5 text-muted transition hover:text-ink">Asteroids</a>
            <a href="#/range" className="rounded-full px-4 py-1.5 text-muted transition hover:text-ink">Word Range</a>
          </nav>
          <div className="flex items-center gap-2 justify-self-end">
            {account.user ? <UserMenu account={account} /> : account.enabled && (
              <>
                <button onClick={() => setAuth('signin')} className="rounded-full px-4 py-2 text-sm font-medium text-ink/90 transition hover:bg-fg/5">Sign in</button>
                <button onClick={() => setAuth('signup')} className="rounded-full bg-fg px-4 py-2 text-sm font-semibold text-on-fg transition hover:bg-fg/90">Request access</button>
              </>
            )}
          </div>
        </header>

        <section className="relative z-10 mx-auto max-w-6xl px-4 pt-10 text-center sm:px-6 sm:pt-16">
          <button onClick={() => scrollTo('decks')}
            className="inline-flex items-center gap-2 rounded-full border border-fg/10 bg-fg/[0.04] py-1 pl-1 pr-3 text-xs text-muted transition hover:text-ink">
            <span className="rounded-full bg-jade/15 px-2 py-0.5 font-medium text-jade">New</span>
            50 Chinese radicals · Bộ thủ
          </button>
          <h1 className="mx-auto mt-6 max-w-3xl text-balance text-[2.6rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl md:text-7xl">
            <span className="font-display font-normal italic tracking-normal text-seal">Actually</span> learn your kana and radicals
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-balance text-base text-muted sm:text-lg">
            Hiragana, katakana, 50 common Chinese radicals, and JLPT N5 and HSK 1 vocabulary. Get one wrong and it comes back a few cards later,
            then practise it in Asteroid Shooter and Word Range.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a href="#/d/hiragana" className="inline-flex items-center gap-2 rounded-full bg-fg px-6 py-3 text-sm font-semibold text-on-fg transition hover:bg-fg/90">
              Start with hiragana<ArrowRight size={16} />
            </a>
            <button onClick={() => scrollTo('decks')} className="rounded-full border border-fg/15 px-6 py-3 text-sm font-semibold transition hover:bg-fg/5">Browse decks</button>
          </div>

          <Cursor className="left-[4%] top-[42%] animate-float" color="#ff5f8f" label="あ = a" />
          <Cursor className="right-[5%] top-[30%] animate-float [animation-delay:-3s]" color="#ffb547" label="人 = rén" flip />

          {/* Height fits the lowest rotated corner: lift (20% of card) + card height + half-width × sin 13°. */}
          <div className="relative mt-14 flex h-[13.5rem] items-start justify-center sm:mt-16 sm:h-[18.5rem] lg:mt-20 lg:h-[24rem]">
            {FAN.map((d) => <FanCard key={d.id} deck={d} learned={learnedIn(d, known)} />)}
          </div>
        </section>
      </div>

      <section id="decks" className="mx-auto max-w-6xl scroll-mt-6 px-4 pb-8 pt-20 sm:px-6">
        <SectionTitle kicker="Decks" title="Pick a deck" sub={`${total} unique cards and ${words} words. Progress is shared, so kana you learn in Kana mix count everywhere.`} />
        {LANGS.map((lang) => (
          <div key={lang.id} className="mt-10">
            <h3 className="mb-4 flex items-baseline gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              {lang.label}<span className={`${lang.font} text-sm normal-case tracking-normal`} lang={lang.id}>{lang.native}</span>
            </h3>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {DECKS.filter((d) => d.lang === lang.id).map((d) => <DeckRow key={d.id} deck={d} learned={learnedIn(d, known)} />)}
              {VOCAB.filter((v) => v.lang === lang.id).map((v) => (
                <DeckRow key={v.id} deck={v} href={`#/v/${v.id}`} title={`${v.levels.map((l) => l.title).join(' & ')} vocabulary`} glyph={v.emblem}
                  blurb={`${wordsIn(v)} words, a chapter at a time`} learned={wordsLearned(v, known)} total={wordsIn(v)} locked />
              ))}
            </div>
          </div>
        ))}
      </section>

      <Ad className="mx-auto max-w-6xl px-4 pt-8 sm:px-6" />

      <section className="mx-auto grid max-w-6xl gap-4 px-4 pt-12 sm:px-6">
        <Game href="#/play" kicker="Typing game" title="Asteroid Shooter" tint="from-[#5b7cff]/20 to-[#a77bff]/10" accent="text-[#8ea2ff] [[data-mode=light]_&]:text-[#4a5fd6]"
          art={[['か', 'left-[8%] top-[10%] h-16 w-16', 'animate-float'], ['人', 'left-[52%] top-0 h-20 w-20', 'animate-float [animation-delay:-2s]'], ['ア', 'left-[30%] top-[58%] h-14 w-14', 'animate-float [animation-delay:-4s]']].map(([c, pos, anim]) => (
            <span key={c} className={`absolute grid place-items-center ${pos} ${anim}`}>
              <span className="rock absolute inset-0 rounded-[46%_54%_52%_48%/55%_45%_55%_45%]" />
              <span className="relative font-ja text-2xl font-bold">{c}</span>
            </span>
          ))}>
          Characters and words rain down as asteroids. Type the reading, or the character itself, to blast them before they land.
        </Game>
        <Game href="#/range" kicker="Aim game" title="Word Range" tint="from-[#2bd4a4]/20 to-[#22d3ee]/10" accent="text-[#5ee0bd] [[data-mode=light]_&]:text-[#0f8f6e]"
          art={<>
            {/* the range's gridded wall, word discs and crosshair (Range.jsx) */}
            <span className="absolute inset-0 rounded-2xl bg-[#0d0f16] bg-[linear-gradient(rgb(255_255_255/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.05)_1px,transparent_1px)] bg-[length:16px_16px]" />
            {[['ねこ', 'font-ja', 'left-[10%] top-[16%] h-16 w-16', 'animate-float'], ['水', 'font-zh', 'left-[56%] top-[8%] h-20 w-20', 'animate-float [animation-delay:-2s]'], ['cat', '', 'left-[36%] top-[56%] h-14 w-14', 'animate-float [animation-delay:-4s]']].map(([w, font, pos, anim]) => (
              <span key={w} className={`absolute grid place-items-center rounded-full bg-[radial-gradient(circle_at_36%_30%,#ff9aa9,#c7334d_72%)] text-white shadow-lg ${font} ${pos} ${anim}`}>
                <span className="text-lg font-bold">{w}</span>
              </span>
            ))}
            <Crosshair size={28} strokeWidth={1.5} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[#34d399]" />
          </>}>
          A 3D aim trainer with words. In one-minute rounds, shoot the disc with the matching word before it shrinks away.
        </Game>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-6 px-4 py-20 sm:px-6">
        <SectionTitle kicker="How it works" title="Space to flip, 1 or 2 to rate" />
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          <Step icon={<Layers size={18} />} title="Flip" keys={['Space']}>See the character, recall the reading, flip to check.</Step>
          <Step icon={<Repeat size={18} />} title="Rate" keys={['1', '2']}>Missed it? It comes back a few cards later. Got it? It’s marked learned.</Step>
          <Step icon={<Cloud size={18} />} title="Sync">Sign in with Google and your progress follows you to every device.</Step>
        </div>
        {!account.user && account.enabled && (
          <div className="mt-12 flex flex-col items-center gap-4 rounded-[28px] border border-fg/10 bg-gradient-to-b from-fg/[0.06] to-transparent px-6 py-12 text-center">
            <h3 className="text-2xl font-semibold tracking-tight sm:text-3xl">The kana and radical decks are free</h3>
            <p className="max-w-md text-muted">Request access with your Google account for JLPT N5 and HSK 1 vocabulary, both games, and progress that syncs to every device, with no ads. The admin approves each account.</p>
            <button onClick={() => setAuth('signup')} className="mt-2 rounded-full bg-fg px-6 py-3 text-sm font-semibold text-on-fg transition hover:bg-fg/90">Request access</button>
          </div>
        )}
      </section>

      {/* Plain text and plain hrefs, no accordion: it's prerendered, so crawlers read the answers and follow the links. */}
      <section id="faq" className="mx-auto max-w-6xl scroll-mt-6 px-4 pb-20 sm:px-6">
        <SectionTitle kicker="FAQ" title="Questions, answered" />
        <div className="mt-10 divide-y divide-fg/10 rounded-[28px] border border-fg/10 bg-fg/[0.03]">
          {FAQ.map(({ q, a }) => (
            <div key={q} className="p-6 sm:p-8">
              <h3 className="text-lg font-semibold">{q}</h3>
              <p className="mt-2 max-w-3xl text-muted">
                {a.map((part) => (typeof part === 'string' ? part
                  : <a key={part[1]} href={part[1]} className="font-medium text-ink underline underline-offset-2 transition hover:text-seal">{part[0]}</a>))}
              </p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-fg/5 px-4 py-8 text-center text-xs text-muted">
        <nav aria-label="Charts and word lists" className="mx-auto flex max-w-3xl flex-wrap justify-center gap-x-5 gap-y-2">
          {LEARN.map(([href, label]) => <a key={href} href={href} className="transition hover:text-ink">{label}</a>)}
        </nav>
        <p className="mt-4">Tomoling · 友 · Japanese & Chinese flashcards</p>
      </footer>

    </>
  );
}

function Cursor({ className, color, label, flip }) {
  return (
    <div aria-hidden className={`pointer-events-none absolute hidden lg:block ${className}`}>
      <MousePointer2 size={20} fill={color} stroke={color} className={flip ? 'ml-auto -scale-x-100' : ''} />
      <span className="mt-1 block rounded-full px-3 py-1 text-xs font-semibold text-black shadow-lg" style={{ background: color }}>{label}</span>
    </div>
  );
}

function FanCard({ deck, learned }) {
  const { rot, lift, hero } = LOOK[deck.id];
  const glyph = deck.emblem;
  return (
    <a href={`#/d/${deck.id}`} aria-label={`Study ${deck.title}`}
      style={{ '--r': `${rot}deg`, '--y': `${lift}%`, background: gradient(deck) }}
      className={`group relative -mx-6 flex h-40 w-28 shrink-0 origin-bottom flex-col rounded-[20px] p-3 text-left text-white shadow-[0_30px_60px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/20 transition-transform duration-300 ease-out [transform:translateY(var(--y))_rotate(var(--r))] hover:z-10 hover:[transform:translateY(calc(var(--y)-18px))_rotate(0deg)] sm:-mx-5 sm:h-56 sm:w-40 sm:rounded-[26px] sm:p-4 lg:-mx-3 lg:h-72 lg:w-56 lg:p-5 ${hero ? 'z-[5]' : ''}`}>
      <span className="text-sm font-bold leading-tight sm:text-base lg:text-xl">{deck.title}</span>
      <span className="text-xs text-white/75">{deck.cards.length} cards</span>
      {hero && <span className="absolute -right-3 -top-3 hidden items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-black shadow-lg sm:flex">Start here<ArrowRight size={12} /></span>}
      <span className={`${fontOf(deck)} m-auto whitespace-nowrap font-bold drop-shadow-[0_6px_0_rgb(0_0_0/0.15)] ${glyph.length > 1 ? 'text-3xl sm:text-5xl lg:text-7xl' : 'text-5xl sm:text-6xl lg:text-8xl'}`} lang={langAttr(deck)}>{glyph}</span>
      <span className="flex items-center gap-2 text-[11px] font-medium tabular-nums text-white/85">
        <span className="h-1 flex-1 overflow-hidden rounded-full bg-black/20"><span className="block h-full rounded-full bg-white" style={{ width: `${(learned / deck.cards.length) * 100}%` }} /></span>
        {learned}/{deck.cards.length}
      </span>
    </a>
  );
}

// A deck, or (with the overrides) a language's vocabulary. locked: members only (the landing is only shown to non-members).
function DeckRow({ deck, learned, href = `#/d/${deck.id}`, title = deck.title, glyph = deck.native.slice(0, 2), blurb = deck.blurb, total = deck.cards.length, locked }) {
  const pct = Math.round((learned / total) * 100);
  return (
    <a href={href} className="group flex items-center gap-4 rounded-3xl border border-fg/10 bg-fg/[0.03] p-4 transition hover:border-fg/20 hover:bg-fg/[0.06]">
      <span className={`${fontOf(deck)} grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-2xl font-bold text-white`} style={{ background: gradient(deck) }} lang={langAttr(deck)}>
        {glyph}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="font-semibold">{title}</span>
          {locked
            ? <span className="flex shrink-0 items-center gap-1 text-xs text-muted"><Lock size={12} aria-hidden />Members</span>
            : <ArrowRight size={16} className="text-muted transition group-hover:translate-x-0.5 group-hover:text-ink" />}
        </span>
        <span className="block truncate text-sm text-muted">{blurb}</span>
        <span className="mt-2 flex items-center gap-2 text-xs tabular-nums text-muted">
          <span className="h-1 flex-1 overflow-hidden rounded-full bg-fg/10"><span className="block h-full rounded-full bg-jade transition-[width] duration-500" style={{ width: `${pct}%` }} /></span>
          {learned}/{total}
        </span>
      </span>
    </a>
  );
}

function Game({ href, kicker, title, tint, accent, art, children }) {
  return (
    <a href={href} className={`group flex flex-col gap-8 overflow-hidden rounded-[28px] border border-fg/10 bg-gradient-to-br via-transparent p-8 transition hover:border-fg/20 sm:flex-row sm:items-center sm:p-10 ${tint}`}>
      <div className="flex-1">
        <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${accent}`}>{kicker}</p>
        <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
        <p className="mt-2 max-w-md text-muted">{children}</p>
        <span className="mt-6 inline-flex items-center gap-2 rounded-full bg-fg px-5 py-2.5 text-sm font-semibold text-on-fg"><Lock size={14} aria-hidden />Members: play now<ArrowRight size={16} className="transition group-hover:translate-x-0.5" /></span>
      </div>
      <div aria-hidden className="relative h-40 sm:w-72">{art}</div>
    </a>
  );
}

const SectionTitle = ({ kicker, title, sub }) => (
  <div>
    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-seal">{kicker}</p>
    <h2 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h2>
    {sub && <p className="mt-2 max-w-xl text-muted">{sub}</p>}
  </div>
);

function Step({ icon, title, keys, children }) {
  return (
    <div className="rounded-3xl border border-fg/10 bg-fg/[0.03] p-6">
      <div className="flex items-center justify-between">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-fg/[0.06]">{icon}</span>
        {keys && <span className="flex gap-1">{keys.map((k) => <kbd key={k} className="rounded-md border border-fg/15 bg-fg/5 px-2 py-0.5 font-sans text-xs text-muted">{k}</kbd>)}</span>}
      </div>
      <h3 className="mt-5 text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted">{children}</p>
    </div>
  );
}
