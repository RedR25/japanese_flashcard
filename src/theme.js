import { useEffect, useState } from 'react';

// Appearance: a mode (system | light | dark) and a palette (classic | vibrant), saved as moji.theme and applied as
// data-mode / data-palette on <html>, where index.css swaps the colour tokens. index.html repeats the apply inline
// so the saved theme is there before first paint. No setting = classic dark, the original look.
const KEY = 'moji.theme';
export const MODES = ['system', 'light', 'dark'];
export const PALETTES = ['classic', 'vibrant'];
const light = () => window.matchMedia?.('(prefers-color-scheme: light)');

export const loadTheme = () => {
  let t = {};
  try { t = JSON.parse(localStorage.getItem(KEY)) || {}; } catch { /* storage blocked: default theme */ }
  return { mode: MODES.includes(t.mode) ? t.mode : 'dark', palette: PALETTES.includes(t.palette) ? t.palette : 'classic' };
};

function apply({ mode, palette }) {
  const root = document.documentElement;
  root.dataset.mode = mode === 'system' ? (light()?.matches ? 'light' : 'dark') : mode;
  root.dataset.palette = palette;
  // The browser chrome (mobile address bar) matches the page background.
  const paper = getComputedStyle(root).getPropertyValue('--paper').trim();
  if (paper) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${paper})`);
}

// Used once, in App: keeps <html> in step with the setting, and with the OS while the mode is System.
export function useTheme() {
  const [theme, setTheme] = useState(loadTheme);
  useEffect(() => {
    apply(theme);
    const mq = theme.mode === 'system' && light();
    if (!mq) return undefined;
    const follow = () => apply(theme);
    mq.addEventListener('change', follow);
    return () => mq.removeEventListener('change', follow);
  }, [theme]);
  const update = (patch) => setTheme((t) => {
    const next = { ...t, ...patch };
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage blocked: applies until reload */ }
    return next;
  });
  return [theme, update];
}
