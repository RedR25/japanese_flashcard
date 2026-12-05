// Build-time files for search engines and LLM crawlers, most of which don't run JavaScript. Once `vite build` has
// written dist:
// - the landing page is rendered with React into dist/index.html's #root, as a logged-out visitor sees it (main.jsx's
//   createRoot replaces it; index.html hides it before first paint for deep links and probable members);
// - each /learn/ page (seo/pages.js) is written as HTML and as a Markdown twin (index.md) from the same model, plus
//   /learn/, 404.html, sitemap.xml, llms.txt and llms-full.txt (every learn page in one Markdown file).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { ABOUT, INDEX, PAGES, SITE } from './pages.js';

const ROOT = '<div id="root"></div>';

// Landing.jsx through a throwaway Vite SSR server (it transforms the JSX and resolves the app's imports as in dev).
async function landing(root) {
  const vite = await createServer({
    root, configFile: false, logLevel: 'error', appType: 'custom', plugins: [react()], cacheDir: 'node_modules/.vite-seo', // not dev's cache
    server: { middlewareMode: true, hmr: false }, optimizeDeps: { noDiscovery: true, include: [] },
    // Vite's native realpath upper-cases a Windows drive letter that Node's loader keeps as the cwd spelled it (c:), so
    // the app's React and this file's react-dom/server would be two copies and every hook would throw.
    resolve: { preserveSymlinks: true },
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

// ---- HTML ----

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// CJK runs in English prose get the page's language (ja or zh-Hans), so they're read out and set right.
const CJK = /[\u2e80-\u2fff\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uff00-\uffef]+/g;
// [text](url) in the copy: a link in HTML and Markdown (site paths made absolute there), plain text in JSON-LD.
const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const plain = (text) => text.replace(LINK, '$1');
const prose = (text, lang) => {
  const html = esc(text).replace(LINK, (m, t, href) => `<a href="${href}">${t}</a>`);
  return lang ? html.replace(CJK, (m) => `<span lang="${lang}">${m}</span>`) : html;
};
// CC BY wants the source, the licence and what changed, so a word list's credit names all three.
const credit = ({ name, url, license, changes }) => `Word list based on ${url ? `[${name}](${url})` : name}${license ? `, licensed [${license[0]}](${license[1]})` : ''}. Changes: ${changes}.`;
const json = (data) => JSON.stringify(data).replace(/</g, '\\u003c'); // so no string can close its <script>

const WEBSITE = { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Tomoling', url: `${SITE}/` };
const OG_ALT = 'Tomoling: flashcards for hiragana, katakana, Chinese radicals, JLPT N5 and HSK 1';
const trailOf = (p) => [['Tomoling', '/'], ['Learn', INDEX.path], ...(p === INDEX ? [] : [[p.name, p.path]])];
const breadcrumbs = (p) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trailOf(p).map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })),
});

function layout({ path, title, description, ld, body }) {
  const url = path && SITE + path; // no path: the 404 page, kept out of the index
  const meta = url ? [
    `<meta name="robots" content="index,follow,max-image-preview:large">`,
    `<link rel="canonical" href="${url}">`,
    ...(path === INDEX.path ? [] : [`<link rel="alternate" type="text/markdown" href="${url}index.md">`]),
    `<meta property="og:type" content="article">`,
    `<meta property="og:site_name" content="Tomoling">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(description)}">`,
    `<meta property="og:url" content="${url}">`,
    `<meta property="og:image" content="${SITE}/og.png">`,
    `<meta property="og:image:width" content="1200">`,
    `<meta property="og:image:height" content="630">`,
    `<meta property="og:image:alt" content="${OG_ALT}">`,
    `<meta property="og:locale" content="en_US">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(title)}">`,
    `<meta name="twitter:description" content="${esc(description)}">`,
    `<meta name="twitter:image" content="${SITE}/og.png">`,
  ] : [`<meta name="robots" content="noindex,follow">`];
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${meta.join('\n')}
<meta name="theme-color" content="#0a0a0b">
<meta name="color-scheme" content="dark light">
<link rel="icon" type="image/png" href="/logo.png">
<link rel="icon" type="image/svg+xml" href="/icon.svg">
<link rel="apple-touch-icon" href="/logo.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="stylesheet" href="/learn/learn.css">
${ld ? `<script type="application/ld+json">${json({ '@context': 'https://schema.org', '@graph': ld })}</script>\n` : ''}</head>
<body>
<header class="top">
<a class="brand" href="/"><span class="badge" lang="ja" aria-hidden="true">友</span>Tomoling</a>
<nav aria-label="Learn">${PAGES.map((p) => `<a href="${p.path}"${p.path === path ? ' aria-current="page"' : ''}>${esc(p.nav)}</a>`).join('')}</nav>
</header>
<main>
${body.filter(Boolean).join('\n')}
</main>
<footer class="foot">
<nav aria-label="Site"><a href="/">Tomoling app</a><a href="${INDEX.path}">Learn</a>${PAGES.map((p) => `<a href="${p.path}">${esc(p.name)}</a>`).join('')}</nav>
<p>Tomoling · <span lang="ja">友</span> · Japanese &amp; Chinese flashcards</p>
</footer>
</body>
</html>
`;
}

const crumbs = (p) => {
  const trail = trailOf(p);
  return `<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, path], i) => (i < trail.length - 1
    ? `<li><a href="${path}">${esc(name)}</a></li>` : `<li aria-current="page">${esc(name)}</li>`)).join('')}</ol></nav>`;
};
const FINE = {
  free: 'Free to study in Tomoling without an account. Sign in with Google and request access to unlock the vocabulary decks, the games and synced progress.',
  members: 'This list is free to read here. Studying it in Tomoling, and the games, need a free Google account approved by an admin.',
  index: 'The kana and radical decks are free to study without an account; the vocabulary decks and games need a free account approved by an admin.',
};
const cta = (links, fine) => `<p class="cta">${links.map(([label, href]) => `<a href="${href}">${esc(label)}</a>`).join('')}</p>${fine
  ? `\n<p class="fine">${esc(fine)}</p>` : ''}`;
const cards = () => `<ul class="cards">${PAGES.map((p) => `<li><a href="${p.path}"><strong>${esc(p.name)}</strong><span>${esc(p.description)}</span></a></li>`).join('')}</ul>`;

// A cell's text takes its column's lang; a [text, reading] cell is a chart cell (kana over romaji).
const cell = (c, { lang }, head) => {
  if (c == null) return '<td></td>';
  const [open, close] = head ? ['<th scope="row"', '</th>'] : ['<td', '</td>'];
  const l = lang ? ` lang="${lang}"` : '';
  return Array.isArray(c) ? `${open} class="k"><span${l}>${esc(c[0])}</span><small>${esc(c[1])}</small>${close}` : `${open}${l}>${esc(c)}${close}`;
};
// The wrapper scrolls wide tables sideways, so it's a focusable, named region for keyboard and screen reader users.
const table = (t) => `<div class="scroll" tabindex="0" role="region" aria-label="${esc(t.caption)}"><table>
<caption>${esc(t.caption)}</caption>
<thead><tr>${t.cols.map((c) => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead>
<tbody>
${t.rows.map((r) => `<tr>${r.map((c, i) => cell(c, t.cols[i], i === 0)).join('')}</tr>`).join('\n')}
</tbody>
</table></div>`;

const pageHtml = (p) => layout({
  ...p,
  ld: [
    breadcrumbs(p),
    {
      '@type': 'LearningResource', '@id': `${SITE}${p.path}#resource`, name: p.name, headline: p.h1, description: p.description, url: SITE + p.path,
      image: `${SITE}/og.png`, isAccessibleForFree: true, inLanguage: p.inLanguage, teaches: p.teaches, educationalLevel: 'Beginner', learningResourceType: p.type,
      audience: { '@type': 'EducationalAudience', educationalRole: 'student' }, isPartOf: WEBSITE,
      ...(p.source && { isBasedOn: { '@type': 'CreativeWork', name: p.source.name, url: p.source.url, license: p.source.license?.[1] } }), // the source's licence, not a licence for this page
    },
    { '@type': 'FAQPage', '@id': `${SITE}${p.path}#faq`, mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: plain(q), acceptedAnswer: { '@type': 'Answer', text: plain(a) } })) },
  ],
  body: [
    crumbs(p),
    `<h1>${esc(p.h1)}</h1>`,
    ...p.intro.map((t, i) => `<p${i ? '' : ' class="lead"'}>${prose(t, p.lang)}</p>`),
    cta(p.cta, FINE[p.access]),
    p.toc && `<nav class="toc" aria-labelledby="chapters"><h2 id="chapters">Chapters</h2><ol>${p.sections.map((s) => `<li><a href="#${s.id}">${esc(s.title)}</a></li>`).join('')}</ol></nav>`,
    ...p.sections.map((s) => `<section id="${s.id}">\n<h2>${esc(s.h2)}</h2>\n${table(s.table)}${s.note ? `\n<p class="note">${prose(s.note, p.lang)}</p>` : ''}\n</section>`),
    `<section id="faq">\n<h2>Frequently asked questions</h2>\n${p.faq.map(([q, a]) => `<h3>${prose(q, p.lang)}</h3>\n<p>${prose(a, p.lang)}</p>`).join('\n')}\n</section>`,
    p.source && `<p class="source">${prose(credit(p.source))}</p>`,
    cta(p.cta),
  ],
});

const indexHtml = () => layout({
  ...INDEX,
  ld: [breadcrumbs(INDEX), {
    '@type': 'CollectionPage', '@id': `${SITE}${INDEX.path}#page`, name: INDEX.h1, description: INDEX.description, url: SITE + INDEX.path, inLanguage: 'en',
    isPartOf: WEBSITE, hasPart: PAGES.map((p) => ({ '@type': 'LearningResource', '@id': `${SITE}${p.path}#resource`, name: p.name, url: SITE + p.path })),
  }],
  body: [crumbs(INDEX), `<h1>${esc(INDEX.h1)}</h1>`, `<p class="lead">${esc(INDEX.intro)}</p>`, cards(), cta([['Open Tomoling', '/']], FINE.index)],
});

const notFoundHtml = () => layout({
  title: 'Page not found | Tomoling',
  description: 'There’s nothing at this address on Tomoling.',
  body: [
    '<h1>Page not found</h1>',
    '<p class="lead">There’s nothing at this address. The Tomoling app is on the home page, and the charts and word lists are below.</p>',
    cta([['Go to Tomoling', '/'], ['All learn pages', INDEX.path]]),
    cards(),
  ],
});

// ---- Markdown ----

const md = (text) => text.replace(LINK, (m, t, href) => `[${t}](${href.startsWith('/') ? SITE + href : href})`);
const mdCell = (c) => (c == null ? '' : [].concat(c).join(' ').replace(/\|/g, '\\|'));
const mdTable = (t) => [`**${t.caption}**`, '', `| ${t.cols.map((c) => c.label).join(' | ')} |`, `|${' --- |'.repeat(t.cols.length)}`,
  ...t.rows.map((r) => `| ${r.map(mdCell).join(' | ')} |`)].join('\n');
const pageMd = (p) => [
  `# ${p.h1}`, '',
  `Web page: ${SITE}${p.path}`, '',
  ...p.intro.flatMap((t) => [md(t), '']),
  p.cta.map(([label, href]) => `[${label}](${SITE}${href})`).join(' · '), '',
  ...p.sections.flatMap((s) => [`## ${s.h2}`, '', mdTable(s.table), '', ...(s.note ? [md(s.note), ''] : [])]),
  '## Frequently asked questions', '',
  ...p.faq.flatMap(([q, a]) => [`### ${md(q)}`, '', md(a), '']),
  ...(p.source ? [md(credit(p.source)), ''] : []),
].join('\n');

const about = () => [`> ${ABOUT.summary}`, '', 'How the app works:', '', ...ABOUT.how.map((t) => `- ${t}`), '', 'Key facts:', '', ...ABOUT.facts.map((t) => `- ${t}`), '',
  `The app runs in the browser with JavaScript, behind hash routes such as ${SITE}/#/d/hiragana. The learn pages are static HTML generated from the app’s own decks and word lists, each with a Markdown version.`, ''];

const llms = () => [
  '# Tomoling', '', ...about(),
  '## Learn pages', '',
  ...PAGES.map((p) => `- [${p.name}](${SITE}${p.path}index.md): ${p.description} Web page: ${SITE}${p.path}`), '',
  '## Optional', '',
  `- [Everything in one file](${SITE}/llms-full.txt): every learn page above in full, as Markdown`,
  `- [Learn index](${SITE}${INDEX.path}): links to every learn page`,
  `- [Home](${SITE}/): the app’s landing page; the kana and radical decks can be studied there without an account`, '',
].join('\n');

const llmsFull = () => [['# Tomoling: every learn page in full', '', ...about()].join('\n'), ...PAGES.map(pageMd)].join('\n---\n\n');

// No <lastmod>: every build would re-stamp every URL, which teaches search engines to ignore it.
const sitemap = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', INDEX.path, ...PAGES.map((p) => p.path)].map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`;

export default function seo() {
  let root, out;
  const write = async (file, text) => {
    const f = join(out, file);
    await mkdir(dirname(f), { recursive: true });
    await writeFile(f, text);
  };
  return {
    name: 'tomoling-seo',
    apply: 'build',
    configResolved(config) { root = config.root; out = resolve(root, config.build.outDir); },
    async closeBundle(error) {
      if (error) return; // the build failed: leave its error alone
      const html = await readFile(join(out, 'index.html'), 'utf8');
      if (!html.includes(ROOT)) throw new Error(`seo: dist/index.html has no empty ${ROOT} to prerender into`);
      const page = await landing(root);
      await Promise.all([
        write('index.html', html.replace(ROOT, () => `<div id="root">${page}</div>`)),
        ...PAGES.flatMap((p) => [write(`${p.path}index.html`, pageHtml(p)), write(`${p.path}index.md`, pageMd(p))]),
        write(`${INDEX.path}index.html`, indexHtml()),
        write('404.html', notFoundHtml()),
        write('llms.txt', llms()),
        write('llms-full.txt', llmsFull()),
        write('sitemap.xml', sitemap()),
      ]);
    },
  };
}
