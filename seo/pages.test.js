import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECKS } from '../src/decks.js';
import { RADICALS } from '../src/data/radicals.js';
import { ABOUT, INDEX, PAGES } from './pages.js';

const page = (slug) => PAGES.find((p) => p.slug === slug);
const rows = (p) => p.sections.flatMap((s) => s.table.rows);

test('kana charts hold every card of their deck once, in 5-vowel rows', () => {
  for (const slug of ['hiragana', 'katakana']) {
    const [basic, voiced] = page(slug).sections.map((s) => s.table.rows);
    const kana = [...basic, ...voiced].flatMap((r) => r.slice(1).filter(Boolean).map(([k]) => k));
    assert.deepEqual(kana.toSorted(), DECKS.find((d) => d.id === slug).cards.map((c) => c.glyph).toSorted());
    assert.equal(kana.length - voiced.flat().filter(Array.isArray).length, 46);
    assert.ok([...basic, ...voiced].every((r) => r.length === 6));
    assert.deepEqual(voiced.map((r) => r[0]), ['g', 'z', 'd', 'b', 'p']);
  }
});

test('kana pages list the 33 yōon of their script in Hepburn', () => {
  for (const [slug, spot] of [
    ['hiragana', { きゃ: 'kya', しゃ: 'sha', ちゅ: 'chu', じょ: 'jo', ぴょ: 'pyo', りゅ: 'ryu' }],
    ['katakana', { キャ: 'kya', シャ: 'sha', チュ: 'chu', ジョ: 'jo', ピョ: 'pyo', リュ: 'ryu' }],
  ]) {
    const yoon = Object.fromEntries(page(slug).sections.find((s) => s.id === 'yoon').table.rows.flatMap((r) => r.slice(1)));
    assert.equal(Object.keys(yoon).length, 33, slug);
    for (const [kana, romaji] of Object.entries(spot)) assert.equal(yoon[kana], romaji, kana);
  }
});

test('word lists and radicals carry every entry', () => {
  assert.equal(rows(page('jlpt-n5-vocabulary')).length, 668);
  assert.equal(rows(page('hsk-1-vocabulary')).length, 300);
  assert.equal(rows(page('chinese-radicals')).length, 50);
  for (const p of PAGES) for (const s of p.sections) assert.ok(s.table.rows.every((r) => r.length === s.table.cols.length), `${p.slug} ${s.id}`);
});

test('titles fit 60 characters, descriptions 160, and every page has an FAQ', () => {
  for (const p of [...PAGES, INDEX]) {
    assert.ok(p.title.length <= 60, p.title);
    assert.ok(p.description.length <= 160, p.description);
  }
  for (const p of PAGES) assert.ok(p.faq.length >= 3 && p.faq.length <= 4, p.slug);
});

test('the landing page footer links to every learn page', () => {
  const landing = readFileSync(new URL('../src/Landing.jsx', import.meta.url), 'utf8');
  const links = [...landing.matchAll(/'(\/learn\/[^']*)'/g)].map((m) => m[1]);
  assert.deepEqual(links.toSorted(), [INDEX.path, ...PAGES.map((p) => p.path)].toSorted());
});

test('no invite-only copy or app-only features leak into the public SEO layer', () => {
  for (const f of ['seo/pages.js', 'seo/build.js', 'index.html']) {
    assert.doesNotMatch(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'), /invite-only|makoto|companion|avatar|18\+|nsfw|\bmature\b|\bchat\b/i, f);
  }
});

test('each page says whether its deck is free; only the kana and radical pages are', () => {
  assert.ok(PAGES.every((p) => ['free', 'members'].includes(p.access)));
  assert.deepEqual(PAGES.filter((p) => p.access === 'free').map((p) => p.slug).toSorted(), ['chinese-radicals', 'hiragana', 'katakana']);
});

test('ABOUT.facts states the real counts', () => {
  const facts = ABOUT.facts.join('\n');
  const n = (id) => DECKS.find((d) => d.id === id).cards.length;
  for (const want of [`Hiragana: ${n('hiragana')} cards`, `Katakana: ${n('katakana')} cards`, `Kana mix: ${n('kana-mixed')} cards`,
    `${RADICALS.length} common Chinese radicals`, `JLPT N5: 668 words`, `HSK 1: 300 words`]) assert.ok(facts.includes(want), want);
  const access = ABOUT.facts.find((f) => f.startsWith('Access:'));
  assert.ok(access.includes('kana mix') && access.includes('without an account'), access);
});

test('index.html JSON-LD marks the app free and never says invite-only', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const ld = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const app = ld['@graph'].find((n) => n['@type'] === 'WebApplication');
  assert.equal(app.offers.price, '0');
  assert.doesNotMatch(JSON.stringify(app), /invite-only/i);
});
