import { DECKS } from './decks.js';
import { VOCAB } from './vocab.js';

// The landing page's FAQ. Landing.jsx renders it and seo/build.js writes it as the home page's FAQPage JSON-LD, so the
// two never drift. An answer is a list of parts, each a string or a [text, href] link; every count comes from the data.
const level = (id) => VOCAB.flatMap((v) => v.levels).find((l) => l.id === id);
const [n5, hsk1] = [level('n5'), level('hsk1')];
const radicals = DECKS.find((d) => d.id === 'radicals').cards.length;

export const FAQ = [
  {
    q: 'What is Tomoling?',
    a: [`Tomoling is a web app for learning to read Japanese and Chinese: flashcards for hiragana, katakana and ${radicals} common Chinese radicals, JLPT N5 and HSK 1 vocabulary, and two word games, Asteroid Shooter and Word Range.`],
  },
  {
    q: 'Is Tomoling free?',
    a: ['Yes. The hiragana, katakana, kana mix and radical decks are free without an account. The vocabulary decks, the games and synced progress need a free Google account approved by an admin. There are no paid plans.'],
  },
  {
    q: 'How does studying work?',
    a: ['A card shows a character or word. Press Space to flip it, then 1 if you missed it or 2 if you got it. A missed card comes back a few cards later; one you get is marked learned. The ',
      ['hiragana chart', '/learn/hiragana/'], ' lists every kana with its romaji, as a reference while you study.'],
  },
  {
    q: 'Which JLPT and HSK levels does it cover?',
    a: [`JLPT N5 (${n5.words} words in ${n5.chapters} chapters) and HSK 1 (${hsk1.words} words in ${hsk1.chapters} chapters, from the HSK 3.0 syllabus). Both word lists are free to read: `,
      ['JLPT N5 vocabulary', '/learn/jlpt-n5-vocabulary/'], ' and ', ['HSK 1 vocabulary', '/learn/hsk-1-vocabulary/'], '.'],
  },
  {
    q: 'Can Vietnamese speakers learn the radicals by their Hán Việt names?',
    a: ['Yes. Each radical has its Hán Việt name and Vietnamese meaning, and the radicals deck can be answered by Hán Việt name or by pinyin. The ',
      [`${radicals} bộ thủ`, '/learn/bo-thu/'], ' page lists them all in Vietnamese.'],
  },
];

// An answer as plain text, for JSON-LD.
export const answerText = (a) => a.map((part) => (typeof part === 'string' ? part : part[0])).join('');
