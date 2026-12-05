// The public /learn/ pages, built from the app's own decks and word lists. seo/build.js renders each one as HTML and
// as Markdown from this one model, so the two never drift. The copy lives here; every count comes from the data.
// A table cell is a string, [text, reading] (a kana chart cell) or null; a column's lang applies to its text. Prose may
// link with [text](url): build.js turns that into <a> in HTML, keeps it in Markdown and drops it in JSON-LD.
// `updated` is the date of a page's last content change, bumped by hand: it is the page's dateModified and sitemap
// <lastmod>, so a rebuild alone never moves it. `related` lists paths of pages to point readers to next.
import { DECKS } from '../src/decks.js';
import { RADICALS, RADICAL_WORDS } from '../src/data/radicals.js';
import n5 from '../src/data/range/n5.js';
import hsk1 from '../src/data/range/hsk1.js';

export const SITE = 'https://tomoling.com';
// The publisher every learn page names in its JSON-LD: index.html's Organization node (a test holds them equal).
export const ORG = { '@type': 'Organization', '@id': `${SITE}/#organization`, name: 'Tomoling', url: `${SITE}/`, logo: `${SITE}/logo.png` };

const VOWELS = ['a', 'i', 'u', 'e', 'o'];
// A kana deck lists its kana row by row (あいうえお, かきくけこ…), so a row ends where the vowel column stops rising.
// Returns [label, cell × 5] rows split into the basic gojūon and the dakuten/handakuten (g z d b p) rows.
const gojuon = (cards) => {
  const rows = [];
  let last = 5;
  for (const { glyph, answer } of cards) {
    const col = answer === 'n' ? 0 : VOWELS.indexOf(answer.at(-1));
    if (col <= last) rows.push([answer === 'n' ? 'syllabic n' : answer.slice(0, -1) || 'vowels', null, null, null, null, null]);
    rows.at(-1)[col + 1] = [glyph, answer];
    last = col;
  }
  const voiced = (r) => /^[gzdbp]$/.test(r[0]);
  return { basic: rows.filter((r) => !voiced(r)), voiced: rows.filter(voiced) };
};
const kanaCount = (rows) => rows.flat().filter(Array.isArray).length;
const kanaCols = [{ label: 'Row' }, ...VOWELS.map((v) => ({ label: v, lang: 'ja' }))];
// Combinations (yōon): the i-column kana of the k s t n h m r g z b p rows (not ぢ) plus a small ya, yu or yo, in Hepburn
// romaji (き ki → きゃ kya, し shi → しゃ sha, じ ji → じゃ ja).
const YO = ['ya', 'yu', 'yo'];
const yoon = (rows, small) => rows.filter((r) => /^[kstnhmrgzbp]$/.test(r[0])).map(([label, , [glyph, romaji]]) => {
  const stem = romaji.slice(0, -1);
  return [label, ...YO.map((y, i) => [glyph + small[i], (/^(sh|ch|j)$/.test(stem) ? stem : `${stem}y`) + y[1]])];
});

const kana = ({ slug, title, native, lede, why, small, ya, faq, related, updated }) => {
  const cards = DECKS.find((d) => d.id === slug).cards;
  const { basic, voiced } = gojuon(cards);
  const combos = yoon([...basic, ...voiced], ya);
  const [b, v, c] = [kanaCount(basic), kanaCount(voiced), kanaCount(combos)];
  const lower = title.toLowerCase();
  return {
    slug, access: 'free', lang: 'ja', name: `${title} chart`, nav: title,
    title: `${title} Chart with Romaji (${cards.length} Kana) | Tomoling`,
    description: `All ${cards.length} ${lower} with romaji: the ${b} basic kana (gojūon), ${v} with dakuten and handakuten, and ${c} yōon combinations, plus tips and an FAQ.`,
    h1: `${title} chart`,
    intro: [
      `${title} (${native}) ${lede}`,
      `This chart has the ${b} basic ${lower} of the gojūon table and the ${v} voiced forms written with dakuten (゛) and handakuten (゜), ${cards.length} in all, plus the ${c} combinations (yōon) built from them. ${why}`,
    ],
    cta: [[`Study ${lower} free in Tomoling`, `/#/d/${slug}`], ['Play Asteroid Shooter (members)', `/#/play/${slug}`]],
    sections: [
      { id: 'basic', h2: `Basic ${lower} (gojūon)`, table: { caption: `The ${b} basic ${lower} with romaji, by row and vowel`, cols: kanaCols, rows: basic } },
      {
        id: 'voiced', h2: 'Dakuten and handakuten', table: { caption: `The ${v} ${lower} with dakuten (゛) and handakuten (゜)`, cols: kanaCols, rows: voiced },
        note: `${small[0]} and ${small[1]} are romanized di and du here to tell them apart from ${small[2]} and ${small[3]}; in standard Japanese they sound the same as ${small[2]} (ji) and ${small[3]} (zu).`,
      },
      {
        id: 'yoon', h2: 'Combinations (yōon)',
        table: { caption: `The ${c} ${lower} combinations (yōon): an i-row kana followed by a small ${ya[0]}, ${ya[1]} or ${ya[2]}`, cols: [{ label: 'Row' }, ...YO.map((y) => ({ label: y, lang: 'ja' }))], rows: combos },
        note: `Tomoling’s ${lower} deck drills the ${b} basic and ${v} dakuten and handakuten kana; these combinations are read from them.`,
      },
    ],
    faq: [
      [`How many ${lower} are there?`, `There are ${b} basic ${lower}, plus ${v} written with dakuten (゛) or handakuten (゜), ${cards.length} in this chart. Small versions used in combinations, such as ${small[4]}, are not counted separately.`],
      ...faq,
    ],
    teaches: `Reading ${lower}, the Japanese ${slug === 'hiragana' ? 'phonetic script for native words and grammar' : 'phonetic script for loanwords and names'}`,
    type: 'Reference chart', inLanguage: ['en', 'ja'], related, updated,
  };
};

const study = 'In Tomoling’s study mode you press Space to flip a card and 1 or 2 to rate it; a card you miss comes back a few cards later, so the hard ones get extra practice.';

const vocab = ({ slug, level, chapters, cols, word, copy }) => {
  const total = chapters.reduce((n, c) => n + c.words.length, 0);
  return {
    slug, toc: true,
    sections: chapters.map((c, i) => ({
      id: `chapter-${i + 1}`, h2: `${i + 1}. ${c.title}`, title: c.title,
      table: { caption: `${level} words, chapter ${i + 1}: ${c.title} (${c.words.length})`, cols, rows: c.words.map(word) },
    })),
    type: 'Vocabulary list', total, ...copy(total, chapters.length),
  };
};

export const PAGES = [
  kana({
    slug: 'hiragana', title: 'Hiragana', native: 'ひらがな',
    lede: 'is the basic phonetic script of Japanese. Each character stands for one syllable, and it writes native words, grammar endings and particles, so it is the first script every learner needs to read.',
    why: 'Learn one row at a time, say each sound out loud, then review with flashcards until you can read every character without hesitating.',
    small: ['ぢ', 'づ', 'じ', 'ず', 'ゃ, ゅ, ょ and っ'],
    ya: [...'ゃゅょ'],
    faq: [
      ['What is the difference between hiragana and katakana?', 'They write exactly the same sounds. Hiragana is used for native Japanese words, grammar endings and particles; [katakana](/learn/katakana/) is used mainly for words borrowed from other languages, foreign names and emphasis. The [hiragana vs katakana guide](/learn/hiragana-vs-katakana/) puts the two scripts side by side.'],
      ['What do dakuten and handakuten do?', 'Dakuten (゛, two small strokes) voice a consonant: か ka becomes が ga, さ sa becomes ざ za, た ta becomes だ da and は ha becomes ば ba. Handakuten (゜, a small circle) turns the h row into p: は ha becomes ぱ pa.'],
      ['How do I learn hiragana?', `Learn one row of the chart at a time, say each sound out loud and test yourself straight away. ${study}`],
    ],
    related: ['/learn/katakana/', '/learn/hiragana-vs-katakana/', '/learn/jlpt-n5-vocabulary/'],
    updated: '2026-12-06',
  }),
  kana({
    slug: 'katakana', title: 'Katakana', native: 'カタカナ',
    lede: 'writes the same sounds as [hiragana](/learn/hiragana/) in a more angular style. It is used mostly for words borrowed from other languages, such as コーヒー (kōhī, coffee), for foreign names and for emphasis.',
    why: 'Most learners study it right after hiragana: the sounds are the same, so only the shapes are new.',
    small: ['ヂ', 'ヅ', 'ジ', 'ズ', 'ャ, ュ, ョ and ッ'],
    ya: [...'ャュョ'],
    faq: [
      ['When is katakana used?', 'For words borrowed from other languages (テレビ terebi, television), foreign names and places, sound effects, and to make a word stand out, much like italics in English.'],
      ['Should I learn hiragana or katakana first?', 'Hiragana first: it appears in every Japanese sentence, in grammar endings and particles. Katakana comes right after and goes quickly, because it writes the same sounds.'],
      ['What does the long dash ー mean in katakana?', 'It lengthens the vowel before it: コーヒー is kōhī, with a long o and a long i. Hiragana usually writes a long vowel with an extra vowel instead, as in おかあさん (okāsan).'],
    ],
    related: ['/learn/hiragana/', '/learn/hiragana-vs-katakana/', '/learn/jlpt-n5-vocabulary/'],
    updated: '2026-12-06',
  }),
  {
    slug: 'chinese-radicals', access: 'free', lang: 'zh-Hans', name: `${RADICALS.length} common Chinese radicals`, nav: 'Radicals',
    title: `${RADICALS.length} Chinese Radicals with Pinyin & Hán Việt | Tomoling`,
    description: `${RADICALS.length} common Chinese radicals (bộ thủ) with their meaning, pinyin, Hán Việt name, Vietnamese and example characters, plus tips for learning them.`,
    h1: `${RADICALS.length} common Chinese radicals`,
    intro: [
      'Radicals (部首, bùshǒu; bộ thủ in Vietnamese) are the building blocks of Chinese characters. Most characters contain one that hints at their meaning: 河 (river) and 海 (sea) both carry 氵, the water radical.',
      `This table lists ${RADICALS.length} common radicals with their meaning, pinyin, Hán Việt name, Vietnamese and example characters. Learn a few at a time and look for them in characters you already know, or in the [HSK 1 vocabulary](/learn/hsk-1-vocabulary/); spotting them makes new characters easier to remember.`,
    ],
    cta: [['Study the radicals free in Tomoling', '/#/d/radicals'], ['Play Asteroid Shooter (members)', '/#/play/radicals']],
    sections: [{
      id: 'radicals', h2: `The ${RADICALS.length} radicals`,
      table: {
        caption: `${RADICALS.length} common Chinese radicals with other forms, Hán Việt, pinyin, meaning, Vietnamese and examples`,
        cols: [{ label: 'Radical', lang: 'zh-Hans' }, { label: 'Other form', lang: 'zh-Hans' }, { label: 'Hán Việt', lang: 'vi' }, { label: 'Pinyin' },
          { label: 'Meaning' }, { label: 'Vietnamese', lang: 'vi' }, { label: 'Examples', lang: 'zh-Hans' }],
        rows: RADICALS.map((r, i) => { const w = RADICAL_WORDS[i]; return [r.glyph, r.glyphAlt || null, w.hv, w.pinyin, w.en, w.vi, r.examples.join(' ')]; }),
      },
      note: 'The other form is the shape a radical takes inside a character, or its simplified form (言 → 讠, 金 → 钅). Example characters are simplified Chinese.',
    }],
    faq: [
      ['What is a Chinese radical?', 'A radical is the component a character is filed under in a dictionary, and it often hints at the meaning: characters with 氵 (water) such as 河 (river), 海 (sea) and 洗 (to wash) mostly have to do with water.'],
      ['How many radicals are there?', `The traditional Kangxi dictionary system has 214 radicals. The ${RADICALS.length} here are among the most common in everyday characters, so they are a good place to start.`],
      ['What is Hán Việt?', 'Hán Việt (Sino-Vietnamese) is the Vietnamese reading of Chinese characters. Each radical here has its Hán Việt name, such as 人 Nhân (person) and 水 Thủy (water), which helps Vietnamese speakers link radicals to words they already know.'],
      ['Why do some radicals have two forms?', 'Many radicals change shape inside a character: 人 becomes 亻 on the left (他, 你), 水 becomes 氵 (河, 海) and 手 becomes 扌 (打, 找). Others have a simplified form, such as 言 → 讠 and 金 → 钅.'],
    ],
    teaches: 'Common Chinese radicals (bùshǒu / bộ thủ): their meanings, pinyin and Hán Việt names',
    type: 'Reference chart', inLanguage: ['en', 'zh-Hans', 'vi'],
    related: ['/learn/hsk-1-vocabulary/', '/learn/bo-thu/'],
    alternates: { en: '/learn/chinese-radicals/', vi: '/learn/bo-thu/' }, // seo/vi.js's Vietnamese version
    updated: '2026-12-06',
  },
  vocab({
    slug: 'jlpt-n5-vocabulary', level: 'JLPT N5', chapters: n5,
    cols: [{ label: 'Word', lang: 'ja' }, { label: 'Reading', lang: 'ja' }, { label: 'English' }, { label: 'Vietnamese', lang: 'vi' }],
    word: (w) => [w.ja, w.kana, w.en, w.vi],
    copy: (n, ch) => ({
      access: 'members', lang: 'ja', name: 'JLPT N5 vocabulary', nav: 'JLPT N5',
      title: `JLPT N5 Vocabulary List: ${n} Words by Topic | Tomoling`,
      description: `All ${n} JLPT N5 words in ${ch} topic chapters, with kana readings, English meanings and Vietnamese translations, plus an FAQ on studying them.`,
      h1: 'JLPT N5 vocabulary list',
      intro: [
        `JLPT N5 is the first level of the Japanese-Language Proficiency Test. This list has ${n} words in ${ch} topic chapters, from greetings and numbers to food, travel and daily routine, each with its kana reading, English meaning and Vietnamese translation.`,
        'Learn [hiragana](/learn/hiragana/) and [katakana](/learn/katakana/) first, then take one chapter at a time: read the word, say the reading, check the meaning. In Tomoling each chapter is a flashcard deck you can study in any direction (日本語 → English, English → 日本語…), and you can practise the words in Asteroid Shooter and Word Range.',
      ],
      cta: [['Study JLPT N5 words in Tomoling (members)', '/#/v/ja'], ['Play Word Range (members)', '/#/range']],
      faq: [
        ['What is JLPT N5?', 'The Japanese-Language Proficiency Test (JLPT) has five levels, from N5, the easiest, to N1, the hardest. N5 checks that you can read and understand basic Japanese written in hiragana, katakana and simple kanji.'],
        ['How many words do you need for JLPT N5?', `The JLPT has not published an official vocabulary list since its 2010 revision, so learners use unofficial lists. This one has ${n} words, based on Jonathan Waller’s widely used N5 list.`],
        ['Do I need to learn hiragana first?', 'Yes. Every word here comes with its kana reading, and many N5 words are written in kana alone, so learn hiragana and katakana before the vocabulary.'],
        ['How should I study this list?', `One chapter at a time. Read each word aloud, cover the meaning, test yourself and come back to the ones you miss. ${study}`],
      ],
      // The data file's credit: Jonathan Waller's list (tanos.co.uk, CC BY). It gives no licence version, so the unversioned CC BY link.
      source: { name: 'Jonathan Waller’s JLPT N5 vocabulary list', url: 'http://www.tanos.co.uk/jlpt/', license: ['CC BY', 'https://creativecommons.org/licenses/by/'],
        changes: 'grouped into topic chapters; Vietnamese translations added' },
      teaches: 'Japanese vocabulary for the JLPT N5 exam', inLanguage: ['en', 'ja', 'vi'],
      related: ['/learn/hiragana/', '/learn/katakana/', '/learn/hsk-1-vocabulary/'],
      updated: '2026-12-06',
    }),
  }),
  vocab({
    slug: 'hsk-1-vocabulary', level: 'HSK 1', chapters: hsk1,
    cols: [{ label: 'Hanzi', lang: 'zh-Hans' }, { label: 'Pinyin' }, { label: 'English' }, { label: 'Vietnamese', lang: 'vi' }],
    word: (w) => [w.zh, w.pinyin, w.en, w.vi],
    copy: (n, ch) => ({
      access: 'members', lang: 'zh-Hans', name: 'HSK 1 vocabulary', nav: 'HSK 1',
      title: `HSK 1 Vocabulary List: ${n} Words with Pinyin | Tomoling`,
      description: `All ${n} HSK 1 words of the HSK 3.0 syllabus in ${ch} topic chapters, with pinyin, English meanings and Vietnamese translations, plus an FAQ on studying them.`,
      h1: 'HSK 1 vocabulary list',
      intro: [
        `HSK 1 is the first level of the HSK (汉语水平考试), the standard test of Mandarin Chinese. This list has the ${n} HSK 1 words of the HSK 3.0 syllabus (November 2025 revision) in ${ch} topic chapters, each with pinyin, English meaning and Vietnamese translation.`,
        'Learn pinyin and the four tones first, then take one chapter at a time. In Tomoling each chapter is a flashcard deck you can study in any direction (中文 → English, English → 中文…), and you can practise the words in Asteroid Shooter and Word Range.',
      ],
      cta: [['Study HSK 1 words in Tomoling (members)', '/#/v/zh'], ['Play Word Range (members)', '/#/range']],
      faq: [
        ['What is HSK 1?', 'The HSK (汉语水平考试, Hànyǔ Shuǐpíng Kǎoshì) is the standard Chinese proficiency test for non-native speakers. HSK 1 is its first level and covers basic words and phrases for everyday situations.'],
        ['How many words are in HSK 1?', `This list follows the HSK 3.0 syllabus (November 2025 revision), which has ${n} words at HSK 1.`],
        ['Do I need to learn pinyin?', 'Yes. Pinyin is the standard romanization of Mandarin and marks each syllable’s tone: mā, má, mǎ, mà. Every word here comes with pinyin so you can read it aloud.'],
        ['Are these simplified or traditional characters?', 'Simplified, as used in mainland China and in the HSK.'],
      ],
      source: { name: 'level 1 of the HSK 3.0 syllabus (November 2025 revision)', changes: 'grouped into topic chapters' },
      teaches: 'Mandarin Chinese vocabulary for the HSK 1 exam', inLanguage: ['en', 'zh-Hans', 'vi'],
      related: ['/learn/chinese-radicals/', '/learn/jlpt-n5-vocabulary/'],
      updated: '2026-12-06',
    }),
  }),
].map((p) => ({ ...p, path: `/learn/${p.slug}/` }));

// /learn/: links to every page above, and to seo/extra.js's pages under their parents.
export const INDEX = {
  path: '/learn/', name: 'Learn', updated: '2026-12-06',
  title: 'Learn Japanese & Chinese: Charts and Word Lists | Tomoling',
  description: `Hiragana and katakana charts with romaji, ${RADICALS.length} common Chinese radicals, and the full JLPT N5 and HSK 1 word lists, built from Tomoling’s flashcard decks.`,
  h1: 'Learn Japanese and Chinese',
  intro: 'Reference pages built from the same decks and word lists as the Tomoling app. New to Japanese? Start with the hiragana chart. New to Chinese characters? Start with the radicals.',
};

// What the app is and how it works, for llms.txt and llms-full.txt.
export const ABOUT = {
  summary: `Tomoling (${SITE}) is a web app for learning to read Japanese and Chinese: flashcard decks for hiragana, katakana, a kana mix and ${RADICALS.length} common Chinese radicals, JLPT N5 and HSK 1 vocabulary by chapter, and two games, Asteroid Shooter and Word Range. The kana and radical decks are free without an account; vocabulary, the games and synced progress need a free Google account approved by an admin.`,
  how: [
    'Study mode: a card shows a character or word. Press Space to flip it, then 1 (again) or 2 (got it). A missed card comes back a few cards later in the same session; a card you get is marked learned.',
    'Browse: every card in a deck at a glance; tap one to mark it learned.',
    'Radicals can be answered by their Hán Việt name or by pinyin. Vocabulary chapters can be studied in any pair of sides: Chinese characters, pinyin, Japanese, kana, English or Vietnamese.',
    'Asteroid Shooter: characters or words fall as asteroids; type the reading, or the character itself, to blast each one before it lands.',
    'Word Range: a 3D aim-training game with words. In one-minute rounds, shoot the disc with the matching word before it shrinks away.',
    'Accounts: the hiragana, katakana, kana mix and radical decks can be studied without an account. Sign in with Google and request access for the vocabulary decks, both games and progress synced across devices; an admin approves new accounts. There are no paid plans.',
  ],
  // Short, quotable facts for LLMs; every number comes from the data.
  facts: [
    ...['hiragana', 'katakana', 'kana-mixed'].map((id) => { const d = DECKS.find((x) => x.id === id); return `${d.title}: ${d.cards.length} cards.`; }),
    `Radicals: ${RADICALS.length} common Chinese radicals.`,
    ...['jlpt-n5-vocabulary', 'hsk-1-vocabulary'].map((slug) => { const p = PAGES.find((x) => x.slug === slug); return `${p.nav}: ${p.total} words in ${p.sections.length} chapters.`; }),
    `Word lists: ${PAGES.filter((p) => p.source).map(({ source: s }) => `${s.name}${s.license ? ` (${s.license[0]})` : ''}`).join('; ')}.`,
    `Access: the hiragana, katakana, kana mix and ${RADICALS.length}-radical decks can be studied free without an account; the JLPT N5 and HSK 1 vocabulary decks, both games and synced progress need a free Google account approved by an admin. There are no paid plans.`,
  ],
};
