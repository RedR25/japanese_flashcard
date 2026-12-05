import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECKS } from '../src/decks.js';
import { RADICALS } from '../src/data/radicals.js';
import { ABOUT, INDEX, ORG, PAGES } from './pages.js';
import { EXTRA } from './extra.js';
import { COMPARE } from './compare.js';
import { FORMS, GLOSS, KANGXI, RADICAL_PAGES } from './radicals.js';
import { TOPIC_PAGES } from './topics.js';
import n5 from '../src/data/range/n5.js';
import hsk1 from '../src/data/range/hsk1.js';
import { FAQ, answerText } from '../src/faq.js';

const page = (slug) => PAGES.find((p) => p.slug === slug);
const rows = (p) => p.sections.flatMap((s) => s.table.rows);
const LEARN = [...PAGES, ...EXTRA];
const BY_PATH = new Map([INDEX, ...LEARN].map((p) => [p.path, p]));
const homeGraph = () => JSON.parse(readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  .match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];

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

test('the hiragana vs katakana table pairs the 46 basic kana by deck index, in deck order', () => {
  const [hira, kata] = ['hiragana', 'katakana'].map((id) => DECKS.find((d) => d.id === id).cards);
  const rows = BY_PATH.get('/learn/hiragana-vs-katakana/').sections[0].table.rows;
  assert.equal(rows.length, 46);
  const at = rows.map(([romaji, h, k]) => {
    const i = hira.findIndex((c) => c.glyph === h);
    assert.ok(i >= 0 && kata[i].glyph === k && hira[i].answer === romaji, `${romaji} ${h} ${k}`);
    return i;
  });
  assert.deepEqual(at, at.toSorted((a, b) => a - b));
});

test('look-alike pages use kana from the decks, and every one has an example word unless its page lists it in noWords', () => {
  const decks = new Set(DECKS.find((d) => d.id === 'kana-mixed').cards.map((c) => c.glyph));
  const pages = COMPARE.filter((p) => p.glyphs);
  assert.ok(pages.length >= 9);
  for (const p of pages) {
    const table = (id) => p.sections.find((s) => s.id === id).table.rows;
    const examples = table('examples');
    assert.ok(examples.length >= 2, `${p.path}: ${examples.length} example words`);
    const kana = table('tell-apart').map(([g]) => g);
    for (const g of kana) assert.ok(decks.has(g), `${p.path}: ${g} is in neither kana deck`);
    // Exactly the listed kana go without a word: an unlisted gap or a stale exemption both fail.
    assert.deepEqual(kana.filter((g) => !examples.some((r) => r[3].split(', ').includes(g))), p.noWords, `${p.path}: kana without an example word`);
    const { note } = p.sections.find((s) => s.id === 'examples');
    if (p.noWords.length) assert.ok(note.includes('No word in the JLPT N5 list uses') && p.noWords.every((g) => note.includes(g)), note);
    for (const [, kana, , named] of examples) for (const g of named.split(', ')) assert.ok(kana.includes(g), `${p.path}: ${kana} has no ${g}`);
  }
});

test('radical reference data: Kangxi order, stroke counts, a gloss for every example and a form for every other form', () => {
  assert.equal(Object.keys(KANGXI).length, 50);
  const k = RADICALS.map((r) => KANGXI[r.glyph]);
  // The deck is in Kangxi order, and Kangxi radicals are ordered by stroke count.
  k.forEach(([n, s], i) => i && assert.ok(n > k[i - 1][0] && s >= k[i - 1][1], `${RADICALS[i].glyph}: ${n}, ${s} strokes`));
  assert.ok(k.every(([n, s]) => n >= 1 && n <= 214 && s >= 1 && s <= 17));
  assert.deepEqual(Object.keys(GLOSS).toSorted(), [...new Set(RADICALS.flatMap((r) => r.examples))].toSorted());
  for (const [c, [pinyin, en]] of Object.entries(GLOSS)) assert.ok(/^[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/.test(pinyin) && en, c);
  assert.deepEqual(Object.keys(FORMS).toSorted(), RADICALS.filter((r) => r.glyphAlt).map((r) => r.glyph).toSorted());
  for (const r of RADICALS.filter((x) => x.glyphAlt)) assert.ok([...FORMS[r.glyph][1]].every((c) => r.examples.includes(c)), r.glyph);
});

test('radical page slugs never move', () => {
  assert.deepEqual(RADICAL_PAGES.map((p) => p.path.split('/').at(-2)), `person knife strength mouth enclosure earth big woman roof mountain
    cloth shelter step heart hand tap sun tree water fire ox dog jade field sickness eye stone grain bamboo rice silk-thread meat grass insect
    clothing speech shell foot vehicle walk city metal gate mound rain head eat horse fish bird`.split(/\s+/),
  'radical page URLs are indexed: a changed slug (say, from editing a deck meaning) needs a redirect from the old URL');
});

test('radical pages list only words with the radical, a stand-alone other form or an example character', () => {
  // Written out here rather than imported, so the check doesn't share wordsWith's logic. Bound forms (亻, 氵…) can't stand
  // alone, and 月 on its own is the moon radical, so neither is a match key.
  const alone = new Set([...'王贝车门页马鱼鸟']);
  for (const p of RADICAL_PAGES) {
    const r = RADICALS.find((x) => x.glyph === p.glyph);
    const keys = [r.glyph, ...(alone.has(r.glyphAlt) ? [r.glyphAlt] : []), ...r.examples];
    for (const w of p.words) assert.ok(keys.some((k) => w.includes(k)), `${p.path}: ${w}`);
  }
  assert.deepEqual(RADICAL_PAGES.find((p) => p.glyph === '肉').words, [], '月 alone is the moon radical, not the meat radical');
  const person = RADICAL_PAGES.find((p) => p.glyph === '人');
  for (const w of person.words) assert.ok([...'人他你休体'].some((k) => w.includes(k)), `人: ${w} is matched only via 亻`);
});

test('every radical has a page with its own slug, and a word section only when HSK 1 words contain it', () => {
  assert.equal(RADICAL_PAGES.length, RADICALS.length);
  const slugs = RADICAL_PAGES.map((p) => p.path.split('/').at(-2));
  assert.equal(new Set(slugs).size, slugs.length, 'duplicate slug');
  for (const p of RADICAL_PAGES) {
    const words = p.sections.find((s) => s.id === 'hsk-1-words');
    if (p.words.length) {
      assert.equal(words?.table.rows.length, Math.min(12, p.words.length), p.path);
      // Words are matched on whole characters, so the list is never every HSK 1 word with the radical, and never says so.
      const claims = [p.description, p.intro[1], words.h2, words.table.caption, words.note].join('\n');
      assert.doesNotMatch(claims, /\b(All|Both|The only|the one)\b|the \d+ (HSK 1 )?words?/, p.path);
    } else {
      assert.equal(words, undefined, p.path);
      // With no word section, no copy may mention HSK 1 words (the link to the HSK 1 list under Related pages aside).
      const copy = [p.description, p.teaches, ...p.intro, ...p.faq.flat(), ...p.sections.map((s) => s.note ?? '')].join('\n');
      assert.doesNotMatch(copy, /HSK/, p.path);
    }
  }
});

test('links in the copy point at learn pages', () => {
  for (const p of LEARN) {
    const copy = [...p.intro, ...p.faq.flat(), ...p.sections.flatMap((s) => [s.note ?? '', ...(s.list ?? [])])].join('\n');
    for (const [, to] of copy.matchAll(/\]\((\/learn\/[^)]*)\)/g)) {
      // A #fragment must name a section of its page, such as a word list's #chapter-3.
      const [path, id] = to.split('#');
      assert.ok(BY_PATH.has(path) && (id === undefined || BY_PATH.get(path).sections.some((s) => s.id === id)), `${p.path} → ${to}`);
    }
  }
});

test('topic page slugs never move, and each names a chapter of its list', () => {
  const chapters = { 'jlpt-n5-vocabulary': n5, 'hsk-1-vocabulary': hsk1 };
  assert.deepEqual(TOPIC_PAGES.map((p) => [p.path, p.chapter]), [
    ...[['numbers', 'Numbers'], ['counting', 'Counting things'], ['days-and-dates', 'Days & dates'], ['weeks-months-years', 'Weeks, months & years'],
      ['family', 'Family'], ['weather-and-seasons', 'Weather & seasons'], ['body-and-health', 'Body & health'], ['food', 'Food'],
      ['colors-and-shapes', 'Colors & shapes'], ['transport-and-travel', 'Transport & travel']].map(([s, t]) => [`/learn/jlpt-n5-vocabulary/${s}/`, t]),
    ...[['numbers', 'Numbers & counting'], ['family', 'Family & home'], ['days-and-dates', 'Days & dates'], ['food-and-drink', 'Food & drink']]
      .map(([s, t]) => [`/learn/hsk-1-vocabulary/${s}/`, t]),
  ], 'topic page URLs are indexed: a changed slug needs a redirect from the old URL');
  for (const p of TOPIC_PAGES) {
    const list = p.parent.split('/').at(-2);
    assert.ok(chapters[list].some((c) => c.title === p.chapter), `${p.path}: no chapter titled "${p.chapter}" in ${list}`);
  }
});

test('a topic page’s table is its chapter’s words, in data order', () => {
  // Written out here rather than read off the parent page, so the check doesn't share the page's own mapping.
  const lists = { 'jlpt-n5-vocabulary': [n5, (w) => [w.ja, w.kana, w.en, w.vi]], 'hsk-1-vocabulary': [hsk1, (w) => [w.zh, w.pinyin, w.en, w.vi]] };
  for (const p of TOPIC_PAGES) {
    const [chapters, row] = lists[p.parent.split('/').at(-2)];
    const { words } = chapters.find((c) => c.title === p.chapter);
    assert.equal(p.sections.length, 1, p.path);
    assert.deepEqual(p.sections[0].table.rows, words.map(row), p.path);
    assert.ok(p.description.includes(`${words.length} `), `${p.path}: description lacks the word count`);
  }
});

test('topic pages in both languages point at each other', () => {
  for (const [ja, zh] of [['numbers', 'numbers'], ['family', 'family'], ['days-and-dates', 'days-and-dates'], ['food', 'food-and-drink']]) {
    const [a, b] = [`/learn/jlpt-n5-vocabulary/${ja}/`, `/learn/hsk-1-vocabulary/${zh}/`];
    assert.ok(BY_PATH.get(a).related.includes(b), `${a} → ${b}`);
    assert.ok(BY_PATH.get(b).related.includes(a), `${b} → ${a}`);
  }
});

test('word lists and radicals carry every entry', () => {
  assert.equal(rows(page('jlpt-n5-vocabulary')).length, 668);
  assert.equal(rows(page('hsk-1-vocabulary')).length, 300);
  assert.equal(rows(page('chinese-radicals')).length, 50);
  for (const p of LEARN) for (const s of p.sections.filter((x) => x.table)) assert.ok(s.table.rows.every((r) => r.length === s.table.cols.length), `${p.path} ${s.id}`);
});

test('titles fit 60 characters, descriptions 160, and every page has an FAQ', () => {
  for (const p of [...LEARN, INDEX]) {
    assert.ok(p.title.length <= 60, p.title);
    assert.ok(p.description.length <= 160, p.description);
  }
  for (const p of LEARN) assert.ok(p.faq.length >= 3 && p.faq.length <= 4, p.path);
});

test('every page has its own path, and every parent and related path is a page', () => {
  const paths = [INDEX, ...LEARN].map((p) => p.path);
  assert.equal(new Set(paths).size, paths.length, 'duplicate path');
  // At most two levels under /learn/: public/_headers has a Markdown twin rule for each depth.
  for (const path of paths) assert.match(path, /^\/learn\/([a-z0-9-]+\/){0,2}$/);
  for (const p of [INDEX, ...LEARN]) {
    for (const to of [p.parent, ...(p.related ?? [])].filter(Boolean)) assert.ok(paths.includes(to), `${p.path} → ${to}`);
  }
});

test('hreflang alternates are reciprocal, include the page itself and name each page in its own language', () => {
  const pages = [INDEX, ...LEARN].filter((p) => p.alternates);
  assert.ok(pages.length >= 2);
  for (const p of pages) {
    assert.ok(p.alternates.en, `${p.path}: no en version for x-default`);
    assert.ok(Object.values(p.alternates).includes(p.path), `${p.path} is not among its own alternates`);
    for (const [lang, to] of Object.entries(p.alternates)) {
      const q = BY_PATH.get(to);
      assert.ok(q, `${p.path} → ${to}: not a page`);
      assert.deepEqual(q.alternates, p.alternates, `${to} does not point back at ${p.path} the same way`);
      assert.equal(q.htmlLang ?? 'en', lang, `${to} is not in ${lang}`);
    }
  }
});

test('no page is its own ancestor', () => {
  for (const p of LEARN) {
    let hops = 0;
    // A chain longer than the page count must loop.
    for (let q = p; q?.parent; q = BY_PATH.get(q.parent)) assert.ok(++hops <= LEARN.length, `${p.path}: parent cycle`);
  }
});

test('a page is dated no earlier than the children it lists, and /learn/ no earlier than any extra page', () => {
  for (const p of EXTRA) {
    const parent = BY_PATH.get(p.parent);
    if (parent) assert.ok(parent.updated >= p.updated, `${parent.path} (${parent.updated}) is older than its child ${p.path} (${p.updated})`);
    assert.ok(INDEX.updated >= p.updated, `${INDEX.path} (${INDEX.updated}) is older than ${p.path} (${p.updated})`);
  }
});

test('every page has a real hand-set updated date', () => {
  for (const p of [INDEX, ...LEARN]) {
    const t = Date.parse(`${p.updated}T00:00:00Z`);
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(p.updated) && Number.isFinite(t) && new Date(t).toISOString().startsWith(p.updated), `${p.path}: ${p.updated}`);
  }
});

test('every extra page says whether its deck is free and sits under a parent', () => {
  for (const p of EXTRA) {
    assert.ok(['free', 'members'].includes(p.access), `${p.path} access`);
    assert.ok(p.parent, `${p.path} parent`);
  }
});

test('the landing page footer links to every learn page', () => {
  const landing = readFileSync(new URL('../src/Landing.jsx', import.meta.url), 'utf8');
  const links = [...landing.matchAll(/'(\/learn\/[^']*)'/g)].map((m) => m[1]);
  assert.deepEqual(links.toSorted(), [INDEX.path, ...PAGES.map((p) => p.path)].toSorted());
});

test('the landing FAQ has 5 answers whose links are learn pages and whose JSON-LD text has no link markup', () => {
  assert.equal(FAQ.length, 5);
  for (const { q, a } of FAQ) {
    for (const [, href] of a.filter(Array.isArray)) assert.ok(BY_PATH.has(href), `${q} → ${href}`);
    assert.doesNotMatch(q + answerText(a), /\]\(/, q);
  }
});

test('the landing FAQ’s levels answer states the word lists’ real counts', () => {
  // Counted from the lists here, not read off VOCAB, so a stale copied count fails.
  const levels = answerText(FAQ.find((f) => f.q.includes('levels')).a);
  for (const [name, list] of [['JLPT N5', n5], ['HSK 1', hsk1]]) {
    const words = list.reduce((n, c) => n + c.words.length, 0);
    assert.ok(levels.includes(`${name} (${words} words in ${list.length} chapters`), `${name}: ${levels}`);
  }
});

test('no invite-only copy or app-only features leak into the public SEO layer', () => {
  // Every seo module, so the topic modules extra.js gathers are covered too, and the landing FAQ build.js turns into JSON-LD.
  const seo = readdirSync(new URL('.', import.meta.url)).filter((f) => f.endsWith('.js') && !f.endsWith('.test.js')).map((f) => `seo/${f}`);
  for (const f of [...seo, 'index.html', 'src/faq.js']) {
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

test('the learn pages name the same publisher as index.html', () => {
  assert.deepEqual(ORG, homeGraph().find((n) => n['@type'] === 'Organization'));
});

test('index.html JSON-LD marks the app free and never says invite-only', () => {
  const app = homeGraph().find((n) => n['@type'] === 'WebApplication');
  assert.equal(app.offers.price, '0');
  assert.doesNotMatch(JSON.stringify(app), /invite-only/i);
});
