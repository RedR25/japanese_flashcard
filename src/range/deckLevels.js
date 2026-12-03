import { DECKS } from '../decks.js';
import { RADICAL_WORDS } from '../data/radicals.js';

// Flashcard decks as Word Range levels. Ids + '.0' have to fit the server's board regex (/^[a-z0-9]{1,8}\.\d{1,2}$/).
const KANA = [['hiragana', 'hiragana'], ['katakana', 'katakana'], ['kanamix', 'kana-mixed']].map(([id, deck]) => {
  const d = DECKS.find((x) => x.id === deck);
  return { id, title: d.title, native: d.native, lang: 'ja', font: 'font-ja', sides: ['kana', 'romaji'], chapters: [{ title: d.title, words: d.cards.map((c) => ({ kana: c.glyph, romaji: c.answer })) }] };
});
const rad = DECKS.find((x) => x.id === 'radicals');

export const DECK_LEVELS = [
  ...KANA,
  { id: 'radicals', title: rad.title, native: rad.native, lang: 'zh', font: 'font-zh', sides: ['zh', 'hv', 'pinyin', 'en', 'vi'], chapters: [{ title: rad.title, words: RADICAL_WORDS }] },
];
