// Comparison guides: hiragana vs katakana, and the kana learners mix up. The ledes, shape cues and FAQs are written by
// hand; each kana's romaji and script come from the decks and its example words from the JLPT N5 list, so a kana the
// list has no word for fails the build here, unless its page names it in `noWords` (and the page then says so).
import { DECKS } from '../src/decks.js';
import n5 from '../src/data/range/n5.js';

const UPDATED = '2026-12-06';
const [HIRA, KATA] = ['hiragana', 'katakana'].map((id) => DECKS.find((d) => d.id === id).cards);
const KANA = new Map([['Hiragana', HIRA], ['Katakana', KATA]].flatMap(([script, cards]) => cards.map((c) => [c.glyph, { romaji: c.answer, script }])));
// Shortest reading first; toSorted is stable, so equal lengths keep the list's order.
const WORDS = n5.flatMap((c) => c.words).toSorted((a, b) => a.kana.length - b.kana.length);
const MIX = [['Practise hiragana and katakana together free in Tomoling', '/#/d/kana-mixed']];
const FROM_N5 = 'Example words are the shortest with each kana in the [JLPT N5 vocabulary list](/learn/jlpt-n5-vocabulary/).';

const join = (xs, word) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} ${word} ${xs.at(-1)}`);
const kana = (path, g) => {
  const k = KANA.get(g);
  if (!k) throw new Error(`seo: ${path} uses ${g}, which is in neither kana deck`);
  return k;
};

// The decks share one romaji order, so index i is the same sound in both. Voiced kana decompose under NFD (が → か + ゛),
// which is how the 46 basic pairs are picked out.
const PAIRS = HIRA.flatMap((h, i) => (h.glyph.normalize('NFD').length > 1 ? [] : [[h.answer, h.glyph, KATA[i].glyph]]));

// A look-alike page: `cues` is [kana, what to look for] per kana; parent, name, h1, teaches, cta and both tables follow.
const lookalike = ({ path, cues, note, noWords = [], ...page }) => {
  const glyphs = cues.map(([g]) => g);
  const labels = glyphs.map((g) => `${g} (${kana(path, g).romaji})`);
  const scripts = [...new Set(glyphs.map((g) => kana(path, g).script.toLowerCase()))];
  const words = [...new Set(glyphs.flatMap((g) => {
    const ws = WORDS.filter((w) => w.kana.includes(g)).slice(0, 3);
    if (!ws.length && !noWords.includes(g)) throw new Error(`seo: ${path} has no JLPT N5 example word with ${g}; use kana the list has words for`);
    return ws;
  }))];
  const name = glyphs.length === 2 ? labels.join(' vs ') : join(labels, 'and');
  return {
    path, parent: path.replace(/[^/]+\/$/, ''), glyphs, noWords, name, h1: `${name}: how to tell them apart`,
    access: 'free', lang: 'ja', inLanguage: ['en', 'ja'], type: 'Comparison guide', updated: UPDATED,
    teaches: `Telling the ${scripts.join(' and ')} ${join(labels, 'and')} apart`,
    cta: scripts.length > 1 ? MIX : [[`Study ${scripts[0]} free in Tomoling`, `/#/d/${scripts[0]}`]],
    sections: [
      {
        id: 'tell-apart', h2: 'How to tell them apart',
        table: {
          caption: `How to tell ${join(glyphs, 'and')} apart`,
          cols: [{ label: 'Kana', lang: 'ja' }, { label: 'Romaji' }, { label: 'Script' }, { label: 'What to look for' }],
          rows: cues.map(([g, cue]) => [g, kana(path, g).romaji, kana(path, g).script, cue]),
        },
      },
      {
        id: 'examples', h2: 'Example words',
        table: {
          caption: `JLPT N5 words with ${join(glyphs, 'or')}`,
          cols: [{ label: 'Word', lang: 'ja' }, { label: 'Reading', lang: 'ja' }, { label: 'English' }, { label: 'With', lang: 'ja' }],
          // A word with two of the page's kana names both, so it's never unclear which one it shows.
          rows: words.map((w) => [w.ja, w.kana, w.en, glyphs.filter((g) => w.kana.includes(g)).join(', ')]),
        },
        note: [FROM_N5, noWords.length && `No word in the JLPT N5 list uses ${join(noWords, 'or')}.`, note].filter(Boolean).join(' '),
      },
    ],
    ...page,
  };
};

const HV = '/learn/hiragana-vs-katakana/';
const LOOK = `${HV}look-alikes/`;
const H = (slug) => `/learn/hiragana/${slug}/`;
const K = (slug) => `/learn/katakana/${slug}/`;

export const COMPARE = [
  {
    path: HV, parent: '/learn/', access: 'free', lang: 'ja', inLanguage: ['en', 'ja'], type: 'Comparison guide', updated: UPDATED,
    name: 'Hiragana vs katakana',
    title: 'Hiragana vs Katakana: What’s the Difference? | Tomoling',
    description: `Hiragana vs katakana: the same sounds in two scripts. What each one is used for, all ${PAIRS.length} basic kana side by side with romaji, and the look-alikes.`,
    h1: 'Hiragana vs katakana: what’s the difference?',
    intro: [
      'Hiragana and katakana write exactly the same sounds: あ and ア are both a, か and カ are both ka. The difference is use. Hiragana writes native Japanese words, grammar endings and particles, such as これ (kore, this); katakana writes words borrowed from other languages, such as テレビ (terebi, television), plus foreign names and emphasis.',
      `The table pairs all ${PAIRS.length} basic kana by sound, in the order of the [hiragana chart](/learn/hiragana/) and the [katakana chart](/learn/katakana/). Hiragana is rounded and flowing; katakana is angular, with straighter strokes. A few pairs still look nearly the same: see the [hiragana and katakana look-alikes](${LOOK}).`,
    ],
    cta: MIX,
    sections: [{
      id: 'pairs', h2: `The ${PAIRS.length} basic kana side by side`,
      table: {
        caption: `The ${PAIRS.length} basic kana in gojūon order: romaji, hiragana and katakana`,
        cols: [{ label: 'Romaji' }, { label: 'Hiragana', lang: 'ja' }, { label: 'Katakana', lang: 'ja' }],
        rows: PAIRS,
      },
      note: 'The voiced kana pair up the same way: が and ガ are both ga, and ぱ and パ are both pa. The [hiragana](/learn/hiragana/) and [katakana](/learn/katakana/) charts list them all.',
    }],
    faq: [
      ['Do hiragana and katakana sound different?', 'No. Every basic hiragana has a katakana partner with exactly the same sound, as the table shows. Katakana also has a few extra combinations for sounds from other languages, such as フォ (fo) in フォーク (fōku, fork).'],
      ['When is katakana used instead of hiragana?', 'For words borrowed from other languages, such as テレビ (terebi, television), for foreign names and places, for many sound effects, and to make a word stand out. Native words, grammar endings and particles are written in hiragana or kanji.'],
      ['Should I learn hiragana or katakana first?', 'Hiragana: it appears in every Japanese sentence. Katakana comes next and goes quickly, because the sounds are the same and only the shapes are new.'],
      ['Which hiragana and katakana look alike?', `A few pairs come from the same kanji and look nearly the same, such as へ and ヘ, り and リ, and か and カ. The [look-alikes guide](${LOOK}) shows how to tell each pair apart.`],
    ],
    teaches: `The difference between hiragana and katakana, and how their ${PAIRS.length} basic kana pair up by sound`,
    related: ['/learn/hiragana/', '/learn/katakana/'],
  },
  lookalike({
    path: LOOK,
    name: 'Hiragana and katakana look-alikes',
    h1: 'Hiragana and katakana look-alikes: how to tell them apart',
    title: 'Hiragana and Katakana That Look Alike | Tomoling',
    description: 'Hiragana and katakana that look alike: how to tell り/リ, か/カ, き/キ and せ/セ apart, with real example words, plus へ/ヘ, も/モ and や/ヤ.',
    intro: [
      'A few hiragana and their katakana partners look nearly the same because both come from the same kanji. In the four pairs in the table, each with JLPT N5 example words, the katakana is the plainer form: カ lacks the small stroke at the top right of か, キ lacks the curve at the bottom of き, セ has one stroke fewer than せ, and the left stroke of リ is straight where that of り ends in a hook. へ and ヘ are practically identical, so only context tells them apart; the FAQ covers them, along with も/モ and や/ヤ.',
      `The [hiragana vs katakana](${HV}) page pairs all ${PAIRS.length} basic kana by sound. The pairs here share their kanji: か and カ both come from the kanji 加, き and キ from 幾, り and リ from 利, and せ and セ from 世.`,
    ],
    cues: [
      ['り', 'Two strokes. The short left stroke ends in a small hook toward the right one; in some fonts the two strokes are joined.'],
      ['リ', 'Two separate strokes with no hook: a short straight line, then a long stroke that curves down to the left.'],
      ['か', 'Three strokes, with a small separate stroke at the top right.'],
      ['カ', 'Two strokes, with nothing at the top right.'],
      ['き', 'Two horizontal lines crossed by a slanting line, with a curve at the bottom that opens to the right.'],
      ['キ', 'Three straight strokes: two horizontal lines and one line crossing them. No curve at the bottom.'],
      ['せ', 'Three strokes: a horizontal line crossed by two vertical lines, a short one on the right and one on the left that turns to the right along the bottom.'],
      ['セ', 'Two strokes: the horizontal line bends down at its right end, and a single vertical line crosses it and turns to the right along the bottom.'],
    ],
    faq: [
      ['Are へ and ヘ the same character?', 'No: へ is hiragana and ヘ is katakana, both read he. They look practically identical, so context decides: ヘ sits among other katakana in a loanword or name, へ among hiragana. On its own, へ is usually the particle that marks direction, read e.'],
      ['Why do some hiragana and katakana look the same?', 'Both scripts grew out of kanji. Hiragana came from cursive forms of whole kanji and katakana mostly from parts of kanji, so a pair from the same kanji can end up alike: か and カ both come from the kanji 加. も and モ both come from the kanji 毛: the long stroke of も sticks up above the top line and curves up at the bottom, while that of モ starts at the top line and turns flat to the right. や and ヤ both come from the kanji 也, and や has a small separate stroke that ヤ lacks.'],
      ['How can I tell which script a word is in?', 'Look at its neighbours. Katakana words are mostly loanwords and often have the long-vowel mark ー, as in セーター (sētā, sweater); hiragana sits next to kanji or spells whole native words, such as より (yori, than).'],
    ],
    related: ['/learn/hiragana/', '/learn/katakana/', K('shi-tsu-so-n'), H('sa-ki-chi')],
  }),
  lookalike({
    path: H('nu-vs-me'),
    title: 'Nu vs Me (ぬ vs め): How to Tell Them Apart | Tomoling',
    description: 'Nu vs me (ぬ vs め) in hiragana: the small loop that makes ぬ, where each one comes from, real example words and an FAQ.',
    intro: [
      'ぬ (nu) ends in a small closed loop at the bottom right; め (me) ends in an open tail, with no loop. Otherwise the two are drawn the same way, with two crossing strokes.',
      'Both are in the [hiragana chart](/learn/hiragana/). ぬ comes from the kanji 奴 and め comes from the kanji 女.',
    ],
    cues: [
      ['ぬ', 'Two strokes. The second stroke crosses the first, curls around to the right and finishes in a small closed loop at the bottom right.'],
      ['め', 'Two strokes. The second stroke curls around the same way but finishes in an open tail, with no loop.'],
    ],
    faq: [
      ['What is the difference between ぬ and め?', 'The loop. ぬ finishes with a small closed loop at the bottom right; め has no loop and ends in an open tail.'],
      ['How many strokes do ぬ and め have?', 'Two each: a short slanted stroke, then a long one that crosses it and curls around.'],
      ['Which other hiragana differ only in how the last stroke ends?', `る (ru) ends in a loop and ろ (ro) does not. ね (ne) ends in a loop, れ (re) in a tail that kicks out to the right, and わ (wa) in a curve that curls back in. See [る vs ろ](${H('ru-vs-ro')}) and [わ, れ and ね](${H('wa-re-ne')}).`],
    ],
    related: ['/learn/hiragana/', H('ru-vs-ro'), H('wa-re-ne'), H('a-vs-o')],
  }),
  lookalike({
    path: H('wa-re-ne'),
    title: 'Wa, Re and Ne (わ れ ね): How to Tell Them Apart | Tomoling',
    description: 'Hiragana wa, re and ne (わ, れ, ね): the same start with three different endings. How to tell them apart, with real example words.',
    intro: [
      'わ (wa), れ (re) and ね (ne) start the same way, with a vertical line and a zigzag across it; the difference is how the second stroke ends. わ ends in a curve that curls back in, れ in a tail that kicks out to the right, and ね in a small loop.',
      'All three are in the [hiragana chart](/learn/hiragana/). Cover the left half and look only at the ending: curl, kick or loop.',
    ],
    cues: [
      ['わ', 'Two strokes: a vertical line, then a zigzag across it that swings out into a round curve and curls back in at the bottom.'],
      ['れ', 'Two strokes with the same start, but the last part comes down and kicks out to the right in a tail.'],
      ['ね', 'Two strokes with the same start, but the last part curls around into a small closed loop at the bottom.'],
    ],
    faq: [
      ['How do I tell わ, れ and ね apart?', 'Look at the end of the right-hand part: わ curls back in, れ kicks out to the right, and ね finishes in a small loop.'],
      ['What is the difference between れ and わ?', 'Only the ending. The last stroke of れ ends in a tail that kicks out to the right; that of わ curls back in at the bottom.'],
      ['Do わ, れ and ね have the same number of strokes?', 'Yes, two each: a vertical line first, then one long stroke that zigzags across it.'],
    ],
    related: ['/learn/hiragana/', H('nu-vs-me'), H('ru-vs-ro')],
  }),
  lookalike({
    path: H('ru-vs-ro'),
    title: 'Ru vs Ro (る vs ろ): How to Tell Them Apart | Tomoling',
    description: 'Ru vs ro (る vs ろ) in hiragana: one ends in a loop and one does not. How to tell them apart, with real example words and an FAQ.',
    intro: [
      'る (ru) ends in a small loop at the bottom; ろ (ro) ends open, with no loop. Otherwise they are the same single stroke.',
      'Both are in the [hiragana chart](/learn/hiragana/). る comes from the kanji 留 and ろ comes from the kanji 呂.',
    ],
    cues: [
      ['る', 'One stroke: a short line along the top, a zigzag down to the left, then a big curve that finishes in a small closed loop at the bottom.'],
      ['ろ', 'One stroke: the same start and curve, but it finishes open at the bottom, with no loop.'],
    ],
    faq: [
      ['What is the difference between る and ろ?', 'The loop. る finishes with a small loop at the bottom; ろ has none.'],
      ['How many strokes do る and ろ have?', 'One each. Both are written without lifting the pen.'],
      ['Which other hiragana pair differs by a loop?', `ぬ (nu) and め (me): ぬ ends in a small loop and め does not. See [ぬ vs め](${H('nu-vs-me')}).`],
    ],
    related: ['/learn/hiragana/', H('nu-vs-me'), H('wa-re-ne')],
  }),
  lookalike({
    path: H('a-vs-o'),
    title: 'A vs O (あ vs お): How to Tell Them Apart | Tomoling',
    description: 'Hiragana a vs o (あ vs お): the extra stroke at the top right of お and how each curve is drawn, with real example words and an FAQ.',
    intro: [
      'お (o) has a short separate stroke at the top right; あ (a) does not. In あ a separate curved stroke crosses the vertical line, while in お the vertical line itself runs on into the curve.',
      'Both are in the [hiragana chart](/learn/hiragana/). あ comes from the kanji 安 and お comes from the kanji 於.',
    ],
    cues: [
      ['あ', 'Three strokes: a horizontal line, a vertical line crossing it, and a separate curved stroke that crosses the vertical line and loops round to the right. Nothing at the top right.'],
      ['お', 'Three strokes: a short horizontal line, a vertical line that runs on into a small loop and a wide curve to the right, and a short separate stroke at the top right.'],
    ],
    faq: [
      ['What is the quickest way to tell あ from お?', 'Check the top right corner. お has a short separate stroke there; あ has nothing.'],
      ['How many strokes do あ and お have?', 'Three each. Their third strokes differ: in あ it is the curve that loops across the vertical line; in お it is the short stroke at the top right.'],
      ['Do あ and お look alike in katakana too?', 'No. Their katakana forms, ア (a) and オ (o), look quite different, so this is a hiragana mix-up.'],
    ],
    related: ['/learn/hiragana/', H('nu-vs-me'), H('ha-vs-ho')],
  }),
  lookalike({
    path: H('sa-ki-chi'),
    title: 'Sa, Ki and Chi (さ き ち): How to Tell Them Apart | Tomoling',
    description: 'Hiragana sa, ki and chi (さ, き, ち): count the lines and check which way the bottom curve opens. With real example words and an FAQ.',
    intro: [
      'さ (sa) and き (ki) end in the same curve at the bottom, opening to the right, but き has two horizontal lines and さ only one. ち (chi) has one horizontal line, and its curve opens the other way, to the left.',
      'All three are in the [hiragana chart](/learn/hiragana/). Count the horizontal lines first, then check which way the bottom curve faces.',
    ],
    cues: [
      ['さ', 'One horizontal line, a stroke slanting down across it, and a curve at the bottom that opens to the right.'],
      ['き', 'The same as さ, but with two horizontal lines.'],
      ['ち', 'One horizontal line, and a stroke that comes down across it and bends into a curve that opens to the left, the opposite way to さ.'],
    ],
    faq: [
      ['How do I tell さ from き?', 'Count the horizontal lines: き has two and さ has one. The rest of the shape is the same.'],
      ['How do I tell さ from ち?', 'Look at which way the bottom curve opens. In さ it opens to the right; in ち it opens to the left, so ち looks like さ flipped left to right.'],
      ['Why do さ and き look different in some fonts?', 'In handwriting and many fonts the bottom curve is a separate stroke from the slanting line; in other fonts the two are joined. Either way the curve opens to the right.'],
    ],
    related: ['/learn/hiragana/', H('ha-vs-ho'), H('a-vs-o'), LOOK],
  }),
  lookalike({
    path: H('ha-vs-ho'),
    title: 'Ha vs Ho (は vs ほ): How to Tell Them Apart | Tomoling',
    description: 'Ha vs ho (は vs ほ) in hiragana: one horizontal line or two, and where the vertical line starts. With real example words and an FAQ.',
    intro: [
      'ほ (ho) has two horizontal lines on the right, and its vertical line starts at the top one, like a lid; は (ha) has one horizontal line, and its vertical line pokes up through it. Both have the same line on the left and a loop at the bottom right.',
      'Both are in the [hiragana chart](/learn/hiragana/). If the right-hand part has a flat top, it is ほ.',
    ],
    cues: [
      ['は', 'Three strokes: a vertical line on the left; on the right, one horizontal line with a vertical line crossing it from above and ending in a loop.'],
      ['ほ', 'Four strokes: a vertical line on the left; on the right, two horizontal lines, with the vertical line starting at the top one, not above it, and ending in a loop.'],
    ],
    faq: [
      ['What is the difference between は and ほ?', 'ほ has two horizontal lines on the right, and its vertical line stops at the top one; は has one, and its vertical line pokes up through it.'],
      ['How many strokes do は and ほ have?', 'は has three and ほ has four.'],
      ['Why is は sometimes read wa?', 'When it is the topic particle, は is read wa, as in これは (kore wa, as for this), and greetings built on it keep that wa, as in こんにちは (konnichiwa). Otherwise it is read ha, as in はい (hai, yes).'],
    ],
    related: ['/learn/hiragana/', H('sa-ki-chi'), H('a-vs-o')],
  }),
  lookalike({
    path: K('shi-tsu-so-n'),
    title: 'Shi, Tsu, So and N (シ ツ ソ ン): Tell Them Apart | Tomoling',
    description: 'Katakana shi, tsu, so and n (シ, ツ, ソ, ン): where the short strokes sit, which way the long stroke goes, and real example words.',
    intro: [
      'シ (shi) and ン (n) have short strokes lying almost flat on the left, and a long stroke that sweeps up from the bottom left. ツ (tsu) and ソ (so) have short strokes standing almost upright at the top, and a long stroke that sweeps down from the top right. シ and ツ have two short strokes; ン and ソ have one.',
      'All four are in the [katakana chart](/learn/katakana/). Sort a kana into its pair by which way its strokes point, then count the short strokes.',
    ],
    cues: [
      ['シ', 'Three strokes. Two short strokes stacked on the left, almost flat; the long stroke starts at the bottom left and sweeps up to the right.'],
      ['ツ', 'Three strokes. Two short strokes side by side along the top, almost upright; the long stroke starts at the top right and sweeps down to the bottom left.'],
      ['ソ', 'Two strokes. One short stroke at the top left, almost upright; the long stroke starts at the top right and sweeps down to the bottom left.'],
      ['ン', 'Two strokes. One short stroke on the left, almost flat; the long stroke starts at the bottom left and sweeps up to the right.'],
    ],
    noWords: ['ソ'],
    note: 'シ followed by a small ャ, ュ or ョ is read sha, shu or sho, as in シャツ (shatsu, shirt).',
    faq: [
      ['Which way does the long stroke of ツ go?', 'Down: it starts at the top right and sweeps down to the bottom left, as in ソ. The long strokes of シ and ン go the other way, up from the bottom left.'],
      ['How do I tell ソ from ン in print?', 'Look at the short stroke. In ソ it stands almost upright at the top; in ン it lies almost flat on the left, and the long stroke rises from below it.'],
      ['Is a small ッ the same as ツ?', 'No. A small ッ is not read tsu: it doubles the consonant that follows it, as in マッチ (matchi, match).'],
    ],
    related: ['/learn/katakana/', K('ku-ta-ke'), K('chi-vs-te')],
  }),
  lookalike({
    path: K('ku-ta-ke'),
    title: 'Ku, Ta and Ke (ク タ ケ): How to Tell Them Apart | Tomoling',
    description: 'Katakana ku, ta and ke (ク, タ, ケ): the one stroke that sets each apart, with real example words and an FAQ.',
    intro: [
      'ク (ku) is two strokes, with a corner at the top right and nothing inside. タ (ta) is ク with a short extra stroke across the middle. ケ (ke) has a flat top line that stops instead of turning down, and its long stroke is a separate stroke dropping from that line.',
      'All three are in the [katakana chart](/learn/katakana/). Check the inside first (empty or not), then the top right corner (turning down or stopping).',
    ],
    cues: [
      ['ク', 'Two strokes. The second runs along the top, turns down at the top right corner and sweeps to the bottom left. Nothing inside.'],
      ['タ', 'Three strokes: the shape of ク plus a short stroke across the middle, slanting down to the right.'],
      ['ケ', 'Three strokes. The top line is flat and stops without turning down; the long stroke is separate, dropping from the top line to the bottom left.'],
    ],
    faq: [
      ['What is the difference between ク and タ?', 'One stroke. タ is ク with a short extra stroke across the middle, slanting down to the right; ク is empty inside.'],
      ['How do I tell ク from ケ?', 'Look at the top right. In ク the top stroke turns down at a corner and carries on as the long stroke. In ケ the top line is flat and stops, and the long stroke starts separately from it.'],
      ['How many strokes do ク, タ and ケ have?', 'ク has two; タ and ケ have three each.'],
    ],
    related: ['/learn/katakana/', K('shi-tsu-so-n'), K('chi-vs-te')],
  }),
  lookalike({
    path: K('chi-vs-te'),
    title: 'Chi vs Te (チ vs テ): How to Tell Them Apart | Tomoling',
    description: 'Katakana chi vs te (チ vs テ): the slanted top stroke and the line that joins it, with real example words and an FAQ.',
    intro: [
      'チ (chi) starts with a short stroke slanting down to the left, and its long stroke joins that top stroke to the line below. テ (te) starts with a flat top stroke that floats free, and its long stroke hangs from the lower line only.',
      'Both are in the [katakana chart](/learn/katakana/). Look at the gap between the two top strokes: crossed means チ, empty means テ.',
    ],
    cues: [
      ['チ', 'Three strokes. The short top stroke slants down to the left; the long stroke starts at it, crosses the horizontal line and sweeps down to the left.'],
      ['テ', 'Three strokes. The short top stroke is flat and floats free; the long stroke starts at the middle of the lower horizontal line and sweeps down to the left.'],
    ],
    faq: [
      ['How do I tell チ from テ quickly?', 'Look between the two top strokes. In チ the long stroke runs through that gap and joins them; in テ the gap is empty, and the long stroke only starts at the lower line.'],
      ['Is the top stroke of チ flat?', 'No, it slants down to the left. The top stroke of テ is flat, parallel to the line below it.'],
      ['Is チ read chi or ti?', 'Chi, in the Hepburn romaji Tomoling uses. The Kunrei-shiki system writes it ti; the sound is the same.'],
    ],
    related: ['/learn/katakana/', K('shi-tsu-so-n'), K('ku-ta-ke')],
  }),
];
