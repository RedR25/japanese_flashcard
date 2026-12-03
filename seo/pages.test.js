import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECKS } from '../src/decks.js';
import { INDEX, PAGES } from './pages.js';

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
