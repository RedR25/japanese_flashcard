import { Check, Monitor, Moon, Sun } from 'lucide-react';

// Swatch colours for the preview cards: [paper, card, accent, accent 2] per palette and mode, copied from index.css
// (a preview has to show a look that isn't the current one, so it can't read the live tokens).
const SWATCH = {
  classic: { dark: ['#0a0a0b', '#161619', '#ff5f78', '#34d399'], light: ['#f7f7f9', '#ffffff', '#dc2d55', '#048a60'] },
  vibrant: { dark: ['#0c0a16', '#1a162c', '#ff468c', '#28e6af'], light: ['#fcf8f4', '#ffffff', '#e11e6e', '#009169'] },
};
const ic = { size: 15, 'aria-hidden': true, className: 'text-muted' };
const MODE = [['system', 'System', <Monitor {...ic} />], ['light', 'Light', <Sun {...ic} />], ['dark', 'Dark', <Moon {...ic} />]];
const PALETTE = [['classic', 'Classic', 'The original: calm neutrals, coral accent.'], ['vibrant', 'Vibrant', 'Richer pinks and greens, a hint of colour in the surfaces.']];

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

export default function Settings({ theme, setTheme }) {
  const sw = SWATCH[theme.palette];
  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">Settings</h1>
      <p className="mt-1.5 text-sm text-muted">Saved on this device.</p>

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
    </div>
  );
}
