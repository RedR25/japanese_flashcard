import { useEffect, useState } from 'react';

// An ad banner, shown only to visitors who aren't members. The admin pastes each Adsterra banner's code in Settings; it
// runs in a sandboxed frame of its own, so its document.write can't wipe the app, it can't reach the page or its
// storage (no allow-same-origin), and a bad ad can't redirect the page (no allow-top-navigation). Clicks open a new tab.
let codes; // one /api/ads fetch per page load
const SIZES = { wide: [728, 90], narrow: [320, 50] };

export default function Ad({ className = '' }) {
  const [ad, setAd] = useState(null);
  useEffect(() => {
    const size = matchMedia('(min-width: 768px)').matches ? 'wide' : 'narrow'; // picked once: a hidden banner would still count
    codes ??= fetch('/api/ads').then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
    let live = true;
    codes.then((c) => live && c[size] && setAd({ code: c[size], size: SIZES[size] }));
    return () => { live = false; };
  }, []);
  if (!ad) return null;
  return (
    <aside aria-label="Advertisement" className={`flex flex-col items-center gap-1 ${className}`}>
      <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted/60">Ad</span>
      <iframe title="Advertisement" width={ad.size[0]} height={ad.size[1]} loading="lazy" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
        srcDoc={`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;overflow:hidden}</style>${ad.code}`} className="max-w-full border-0" />
    </aside>
  );
}
