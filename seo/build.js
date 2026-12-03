// Build-time HTML for crawlers that don't run JavaScript (most LLM crawlers): once `vite build` has written dist, the
// landing page is rendered with React into dist/index.html's #root, as a logged-out visitor sees it. main.jsx's
// createRoot replaces it; index.html hides it before first paint for deep links and probable members.
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';

const ROOT = '<div id="root"></div>';

// Landing.jsx through a throwaway Vite SSR server (it transforms the JSX and resolves the app's imports as in dev).
async function landing(root) {
  const vite = await createServer({
    root, configFile: false, logLevel: 'error', appType: 'custom', plugins: [react()], cacheDir: 'node_modules/.vite-seo', // not dev's cache
    server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] },
  });
  try {
    const { default: Landing } = await vite.ssrLoadModule('/src/Landing.jsx');
    const account = { user: null, enabled: true, ready: true };
    // Wrapped like App's root div; data-prerender is what index.html's boot script hides.
    return renderToString(createElement('div', { className: 'min-h-screen', 'data-prerender': '' },
      createElement(Landing, { known: new Set(), account, openAuth: () => {} })));
  } finally {
    await vite.close();
  }
}

export default function seo() {
  let root, out;
  return {
    name: 'tomoling-seo',
    apply: 'build',
    configResolved(config) { root = config.root; out = resolve(root, config.build.outDir); },
    async closeBundle(error) {
      if (error) return; // the build failed: leave its error alone
      const file = join(out, 'index.html');
      const html = await readFile(file, 'utf8');
      if (!html.includes(ROOT)) throw new Error(`seo: ${file} has no empty ${ROOT} to prerender into`);
      const page = await landing(root);
      await writeFile(file, html.replace(ROOT, () => `<div id="root">${page}</div>`));
    },
  };
}
