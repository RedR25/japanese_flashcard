// Run: node --test src/range/deckLevels.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK_LEVELS } from './deckLevels.js';
import { DECKS } from '../decks.js';

const count = (l) => l.chapters.reduce((n, c) => n + c.words.length, 0);
const DECK_OF = { hiragana: 'hiragana', katakana: 'katakana', kanamix: 'kana-mixed', radicals: 'radicals' };

test('level ids make valid board ids', () => {
  assert.equal(DECK_LEVELS.length, 4);
  for (const l of DECK_LEVELS) assert.match(`${l.id}.0`, /^[a-z0-9]{1,8}\.\d{1,2}$/);
});

test('word counts match the decks', () => {
  for (const l of DECK_LEVELS) assert.equal(count(l), DECKS.find((d) => d.id === DECK_OF[l.id]).cards.length, l.id);
});

test('kana words have kana and romaji; radicals carry zh/hv/pinyin/en', () => {
  for (const l of DECK_LEVELS) for (const w of l.chapters[0].words) {
    for (const side of l.id === 'radicals' ? ['zh', 'hv', 'pinyin', 'en'] : ['kana', 'romaji']) assert.ok(w[side], `${l.id} ${side}`);
  }
});
