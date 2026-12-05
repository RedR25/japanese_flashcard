// One page per Chinese radical, for searches such as "人 radical meaning" or "bộ nhân". A radical's forms, pinyin, Hán
// Việt name and Vietnamese come from the radicals deck, and its words from the HSK 1 list; the Kangxi numbers, stroke
// counts, glosses of the example characters and the notes are written by hand below. Every radical gets a page; a
// radical that no HSK 1 word contains simply has no word section, and its copy never mentions HSK 1 words.
import { RADICALS, RADICAL_WORDS } from '../src/data/radicals.js';
import hsk1 from '../src/data/range/hsk1.js';
import { SITE } from './pages.js';

const UPDATED = '2026-12-06';
const PARENT = '/learn/chinese-radicals/';
const HSK1 = '/learn/hsk-1-vocabulary/';
const MAX_WORDS = 12; // rows in a page's HSK 1 table
const WORDS = hsk1.flatMap((c) => c.words);
const and = (xs) => new Intl.ListFormat('en-GB').format(xs);
const or = (xs) => new Intl.ListFormat('en-GB', { type: 'disjunction' }).format(xs);

// [Kangxi radical number, strokes] of each radical as the deck lists it (the traditional form where there are two).
export const KANGXI = {
  人: [9, 2], 刀: [18, 2], 力: [19, 2], 口: [30, 3], 囗: [31, 3], 土: [32, 3], 大: [37, 3], 女: [38, 3], 宀: [40, 3], 山: [46, 3],
  巾: [50, 3], 广: [53, 3], 彳: [60, 3], 心: [61, 4], 手: [64, 4], 攴: [66, 4], 日: [72, 4], 木: [75, 4], 水: [85, 4], 火: [86, 4],
  牛: [93, 4], 犬: [94, 4], 玉: [96, 5], 田: [102, 5], 疒: [104, 5], 目: [109, 5], 石: [112, 5], 禾: [115, 5], 竹: [118, 6], 米: [119, 6],
  糸: [120, 6], 肉: [130, 6], 艸: [140, 6], 虫: [142, 6], 衣: [145, 6], 言: [149, 7], 貝: [154, 7], 足: [157, 7], 車: [159, 7], 辵: [162, 7],
  邑: [163, 7], 金: [167, 8], 門: [169, 8], 阜: [170, 8], 雨: [173, 8], 頁: [181, 9], 食: [184, 9], 馬: [187, 10], 魚: [195, 11], 鳥: [196, 11],
};

// [pinyin, meaning] of every example character: the standard reading and sense of the simplified character, or its most
// common one where it has several (种 zhǒng, 还 hái, 都 dōu).
export const GLOSS = {
  他: ['tā', 'he, him'], 你: ['nǐ', 'you'], 休: ['xiū', 'to rest'], 体: ['tǐ', 'body'],
  分: ['fēn', 'to divide; minute'], 切: ['qiē', 'to cut'], 别: ['bié', 'other; don’t'], 到: ['dào', 'to arrive, to reach'],
  办: ['bàn', 'to do, to handle'], 加: ['jiā', 'to add'], 动: ['dòng', 'to move'], 男: ['nán', 'male'],
  吃: ['chī', 'to eat'], 叫: ['jiào', 'to call; to be called'], 喝: ['hē', 'to drink'], 吗: ['ma', 'question particle'],
  四: ['sì', 'four'], 回: ['huí', 'to return'], 国: ['guó', 'country'], 图: ['tú', 'picture, map'],
  地: ['dì', 'ground, earth'], 在: ['zài', 'at, in'], 场: ['chǎng', 'field, place'], 坐: ['zuò', 'to sit'],
  天: ['tiān', 'sky; day'], 太: ['tài', 'too, very'], 夫: ['fū', 'husband; man'], 奇: ['qí', 'strange'],
  妈: ['mā', 'mother'], 好: ['hǎo', 'good'], 姐: ['jiě', 'older sister'], 妹: ['mèi', 'younger sister'],
  家: ['jiā', 'home, family'], 安: ['ān', 'peaceful, safe'], 字: ['zì', 'character, word'], 室: ['shì', 'room'],
  岛: ['dǎo', 'island'], 岁: ['suì', 'years old'], 峰: ['fēng', 'peak'], 岩: ['yán', 'rock'],
  布: ['bù', 'cloth'], 帽: ['mào', 'hat'], 帮: ['bāng', 'to help'], 带: ['dài', 'belt; to bring'],
  店: ['diàn', 'shop'], 床: ['chuáng', 'bed'], 府: ['fǔ', 'government office; mansion'], 座: ['zuò', 'seat'],
  行: ['xíng', 'to go; OK'], 往: ['wǎng', 'toward'], 很: ['hěn', 'very'], 得: ['dé', 'to get, to obtain'],
  想: ['xiǎng', 'to think; to want'], 忘: ['wàng', 'to forget'], 快: ['kuài', 'fast'], 情: ['qíng', 'feeling'],
  打: ['dǎ', 'to hit'], 找: ['zhǎo', 'to look for'], 拿: ['ná', 'to take, to hold'], 指: ['zhǐ', 'finger; to point'],
  教: ['jiāo', 'to teach'], 收: ['shōu', 'to receive'], 放: ['fàng', 'to put; to let go'], 数: ['shù', 'number'],
  明: ['míng', 'bright'], 早: ['zǎo', 'early; morning'], 时: ['shí', 'time'], 春: ['chūn', 'spring'],
  林: ['lín', 'woods, forest'], 树: ['shù', 'tree'], 本: ['běn', 'root; measure word for books'], 桌: ['zhuō', 'table'],
  河: ['hé', 'river'], 海: ['hǎi', 'sea'], 洗: ['xǐ', 'to wash'], 汤: ['tāng', 'soup'],
  灯: ['dēng', 'lamp, light'], 炒: ['chǎo', 'to stir-fry'], 热: ['rè', 'hot'], 点: ['diǎn', 'dot; o’clock'],
  牧: ['mù', 'to herd'], 物: ['wù', 'thing'], 特: ['tè', 'special'], 牵: ['qiān', 'to lead, to pull'],
  狗: ['gǒu', 'dog'], 猫: ['māo', 'cat'], 狼: ['láng', 'wolf'], 哭: ['kū', 'to cry'],
  玩: ['wán', 'to play'], 球: ['qiú', 'ball'], 现: ['xiàn', 'present; to appear'], 理: ['lǐ', 'reason; to manage'],
  画: ['huà', 'to draw; picture'], 界: ['jiè', 'boundary'], 留: ['liú', 'to stay; to keep'],
  病: ['bìng', 'illness; ill'], 疼: ['téng', 'to hurt, to ache'], 痛: ['tòng', 'pain'], 瘦: ['shòu', 'thin'],
  看: ['kàn', 'to look, to see'], 眼: ['yǎn', 'eye'], 睡: ['shuì', 'to sleep'], 眉: ['méi', 'eyebrow'],
  破: ['pò', 'broken; to break'], 碗: ['wǎn', 'bowl'], 码: ['mǎ', 'number, code'], 研: ['yán', 'to grind; to research'],
  种: ['zhǒng', 'kind, type'], 秋: ['qiū', 'autumn'], 租: ['zū', 'to rent'], 香: ['xiāng', 'fragrant'],
  笔: ['bǐ', 'pen'], 笑: ['xiào', 'to laugh, to smile'], 等: ['děng', 'to wait; and so on'], 答: ['dá', 'to answer'],
  粉: ['fěn', 'powder'], 糖: ['táng', 'sugar, sweets'], 精: ['jīng', 'refined; essence'], 粮: ['liáng', 'grain, food'],
  红: ['hóng', 'red'], 给: ['gěi', 'to give'], 级: ['jí', 'level, grade'], 线: ['xiàn', 'thread, line'],
  肚: ['dù', 'belly'], 胖: ['pàng', 'fat'], 脸: ['liǎn', 'face'], 腿: ['tuǐ', 'leg'],
  草: ['cǎo', 'grass'], 茶: ['chá', 'tea'], 花: ['huā', 'flower; to spend'], 苦: ['kǔ', 'bitter'],
  蛇: ['shé', 'snake'], 蚊: ['wén', 'mosquito'], 虾: ['xiā', 'shrimp'], 蛋: ['dàn', 'egg'],
  裤: ['kù', 'trousers'], 袜: ['wà', 'sock'], 被: ['bèi', 'quilt; passive marker'], 装: ['zhuāng', 'to load, to pack; clothing'],
  说: ['shuō', 'to speak, to say'], 话: ['huà', 'speech, words'], 语: ['yǔ', 'language'], 请: ['qǐng', 'please; to invite'],
  贵: ['guì', 'expensive'], 货: ['huò', 'goods'], 费: ['fèi', 'fee; to spend'], 账: ['zhàng', 'account, bill'],
  跑: ['pǎo', 'to run'], 跳: ['tiào', 'to jump'], 踢: ['tī', 'to kick'], 路: ['lù', 'road'],
  轮: ['lún', 'wheel'], 转: ['zhuǎn', 'to turn'], 辆: ['liàng', 'measure word for vehicles'], 软: ['ruǎn', 'soft'],
  这: ['zhè', 'this'], 过: ['guò', 'to pass, to cross'], 还: ['hái', 'still, also'], 远: ['yuǎn', 'far'],
  都: ['dōu', 'all'], 那: ['nà', 'that'], 部: ['bù', 'part, section'], 邮: ['yóu', 'post, mail'],
  钱: ['qián', 'money'], 银: ['yín', 'silver'], 铁: ['tiě', 'iron'], 错: ['cuò', 'wrong; mistake'],
  问: ['wèn', 'to ask'], 间: ['jiān', 'between; measure word for rooms'], 闭: ['bì', 'to close'], 闲: ['xián', 'idle, free'],
  院: ['yuàn', 'courtyard; institution'], 阳: ['yáng', 'sun; yang'], 阴: ['yīn', 'cloudy; yin'], 队: ['duì', 'team; queue'],
  雪: ['xuě', 'snow'], 雷: ['léi', 'thunder'], 零: ['líng', 'zero'], 需: ['xū', 'to need'],
  题: ['tí', 'topic, question'], 顺: ['shùn', 'smooth; along'], 顶: ['dǐng', 'top'], 颜: ['yán', 'face; colour'],
  饭: ['fàn', 'cooked rice, meal'], 饿: ['è', 'hungry'], 饱: ['bǎo', 'full from eating'], 馆: ['guǎn', 'hall, building'],
  骑: ['qí', 'to ride'], 驾: ['jià', 'to drive'], 验: ['yàn', 'to test, to examine'], 骂: ['mà', 'to scold'],
  鲜: ['xiān', 'fresh'], 鲸: ['jīng', 'whale'], 鲁: ['lǔ', 'rash, crude; short for Shandong'], 鲤: ['lǐ', 'carp'],
  鸡: ['jī', 'chicken'], 鸭: ['yā', 'duck'], 鸣: ['míng', 'to chirp, to sound'], 鹅: ['é', 'goose'],
};

// [where a radical's other form goes, two of its examples that show it]. 'simplified': the simplified form, on its own
// and inside characters; 'simplified-left': the simplified form on the left of a character.
export const FORMS = {
  人: ['on the left', '他你'], 刀: ['on the right', '别到'], 心: ['on the left', '快情'], 手: ['on the left', '打找'], 攴: ['on the right', '教放'],
  水: ['on the left', '河海'], 火: ['at the bottom', '热点'], 牛: ['on the left', '物特'], 犬: ['on the left', '狗猫'], 玉: ['on the left', '玩球'],
  竹: ['at the top', '笔笑'], 糸: ['simplified-left', '红给'], 肉: ['on the left', '脸腿'], 艸: ['at the top', '草茶'], 衣: ['on the left', '裤袜'],
  言: ['simplified-left', '说话'], 貝: ['simplified', '贵货'], 足: ['on the left', '跑跳'], 車: ['simplified', '轮转'], 辵: ['along the left and bottom', '这过'],
  邑: ['on the right', '都那'], 金: ['simplified-left', '钱银'], 門: ['simplified', '问间'], 阜: ['on the left', '院阳'], 頁: ['simplified', '题顺'],
  食: ['simplified-left', '饭饿'], 馬: ['simplified', '骑驾'], 魚: ['simplified', '鲜鲸'], 鳥: ['simplified', '鸡鸭'],
};

// One sentence each, only where the fact is certain.
const NOTES = {
  人: 'In Chinese, 亻 is called 单人旁 (dān rén páng), “single person side”.',
  刀: 'In Chinese, 刂 is called 立刀旁 (lì dāo páng), “standing knife side”.',
  口: '口 is smaller than 囗, the enclosure radical, which goes around the rest of a character, as in 国.',
  囗: '囗 is larger than 口 (mouth) and goes around the rest of the character; in Chinese it is called 国字框 (guó zì kuàng).',
  大: 'With a dot added, 大 becomes 太 (tài, too) or 犬 (quǎn, dog): the dot of 太 sits at the bottom, and that of 犬 at the top right.',
  土: 'Do not confuse 土 with 士 (shì, scholar): in 土 the bottom stroke is the longer one.',
  宀: 'In Chinese, 宀 is called 宝盖头 (bǎo gài tóu).',
  广: 'As the shelter radical, 广 is traditionally read yǎn (hence Hán Việt Nghiễm); on its own it is the simplified form of 廣 (guǎng, wide; Hán Việt Quảng).',
  彳: 'In Chinese, 彳 is called 双人旁 (shuāng rén páng), “double person side”.',
  心: 'In Chinese, 忄 is called 竖心旁 (shù xīn páng), “upright heart side”; at the bottom of 想 and 忘 the radical keeps its full form, 心.',
  手: 'In Chinese, 扌 is called 提手旁 (tí shǒu páng); at the bottom of 拿 the radical keeps its full form, 手.',
  攴: 'In Chinese, 攵 is called 反文旁 (fǎn wén páng).',
  日: 'Do not confuse 日 with 曰 (yuē, to say), which is wider and flatter.',
  木: 'Two 木 make 林 (lín, woods), and three make 森 (sēn, forest).',
  水: '氵 is called “three dots of water” (三点水, sān diǎn shuǐ).',
  火: 'In Chinese, 灬 is called 四点底 (sì diǎn dǐ), “four dots at the bottom”.',
  犬: 'In Chinese, 犭 is called 反犬旁 (fǎn quǎn páng).',
  玉: 'On the left it is called 王字旁 (wáng zì páng) or 斜玉旁 (xié yù páng): it looks like 王 (wáng, king), but its last stroke rises.',
  目: 'Do not confuse 目 with 日 (rì, sun): 目 is taller, with two short strokes inside instead of one.',
  疒: 'In Chinese, 疒 is called 病字旁 (bìng zì páng).',
  禾: '禾 looks like 木 (mù, tree) with a short extra slanting stroke on top.',
  竹: 'In Chinese, ⺮ is called 竹字头 (zhú zì tóu).',
  糸: 'In Chinese, 纟 is called 绞丝旁 (jiǎo sī páng).',
  肉: 'Written 月, it looks the same as 月 (yuè, moon), a different radical; in characters for parts of the body, such as 肚 (belly) and 脸 (face), the 月 is the meat radical.',
  艸: 'In Chinese, 艹 is called 草字头 (cǎo zì tóu).',
  衣: 'Do not confuse 衤 with 礻, the form 示 takes in characters such as 礼 (lǐ): 衤 has one stroke more.',
  言: 'In Chinese, 讠 is called 言字旁 (yán zì páng).',
  足: 'In Chinese, ⻊ is called 足字旁 (zú zì páng).',
  辵: 'In Chinese, 辶 is called 走之 (zǒu zhī).',
  邑: 'On the right of a character, 阝 is the city radical; on the left, it is the mound radical, 阜.',
  金: 'In Chinese, 钅 is called 金字旁 (jīn zì páng).',
  門: 'In Chinese, 门 framing a character is called 门字框 (mén zì kuàng).',
  阜: 'On the left of a character, 阝 is the mound radical; on the right, it is the city radical, 邑.',
  雨: 'In Chinese, 雨 at the top of a character is called 雨字头 (yǔ zì tóu).',
  食: 'In Chinese, 饣 is called 食字旁 (shí zì páng).',
};

// Where the deck's English doesn't read as "the radical for …".
const SENSE = { 辵: 'walking', 食: 'food and eating' };

// The other forms that are characters in their own right (车, 门, 马…). The rest (亻, 氵, 讠…) never stand alone, so no
// word could match them anyway; and 月 on its own is the moon radical, which only looks like the meat radical's 月.
const ALONE = new Set([...'王贝车门页马鱼鸟']);
// HSK 1 words with the radical, its stand-alone other form or one of its example characters (each of which contains it).
const wordsWith = (r) => {
  const keys = [r.glyph, ...(ALONE.has(r.glyphAlt) ? [r.glyphAlt] : []), ...r.examples];
  return WORDS.filter((w) => keys.some((k) => w.zh.includes(k)));
};

const gloss = (c) => `${c} (${GLOSS[c].join(', ')})`;
const formText = (g, alt, [where, ex], show = (c) => c) => {
  const as = and([...ex].map(show));
  if (where === 'simplified') return `In simplified Chinese, ${g} is written ${alt}, on its own and inside characters such as ${as}.`;
  if (where === 'simplified-left') return `In simplified Chinese, ${g} is written ${alt} on the left of a character, as in ${as}.`;
  return `Inside a character, ${g} is often written ${alt} ${where}, as in ${as}.`;
};

const radical = ({ r: { glyph: g, glyphAlt: alt, examples }, w: { hv, pinyin, en, vi }, words, path }, related) => {
  const [kangxi, strokes] = KANGXI[g];
  const meanings = en.replace(/ \(.*?\)/g, '').split(', ');
  const sense = SENSE[g] ?? meanings.join(' or ');
  const both = alt ? `${g} or ${alt}` : g;
  const lede = `${g} is the Chinese radical for ${sense}, read ${pinyin}; its Hán Việt name is ${hv} (Vietnamese: ${vi}).`;
  const n = words.length;
  // Words are matched on whole characters (the radical, a stand-alone other form, the examples), so the copy never
  // claims they are every HSK 1 word with the radical: 她 has 女 but isn't listed.
  const self = ALONE.has(alt) ? [g, alt] : [g];
  const counted = `${n > MAX_WORDS ? `${MAX_WORDS} of ${n}` : n} ${n === 1 ? 'word' : 'words'}`;
  return {
    path, parent: PARENT, glyph: g, words: words.map((x) => x.zh),
    access: 'free', lang: 'zh-Hans', inLanguage: ['en', 'zh-Hans', 'vi'], type: 'Reference page', updated: UPDATED,
    name: `${g} (${pinyin}), the ${meanings[0]} radical`,
    title: `${alt ? `${g}/${alt}` : g} Radical (${pinyin}): Meaning, Hán Việt & Examples | Tomoling`,
    description: `${g} radical meaning ${sense}: pinyin ${pinyin}, Hán Việt ${hv} (${vi}), ${alt ? `its other form ${alt}, ` : ''}example characters${n ? ` and ${n} HSK 1 ${n === 1 ? 'word that uses' : 'words that use'} it or them` : ' with pinyin and meaning'}.`,
    h1: `${g} (${pinyin}): the ${meanings[0]} radical`,
    intro: [
      [lede, alt && formText(g, alt, FORMS[g]), NOTES[g]].filter(Boolean).join(' '),
      `It is one of the [${RADICALS.length} common Chinese radicals](${PARENT}) in Tomoling’s free radicals deck. Below are its facts${n ? `, ${examples.length} characters that contain it, and ${counted} from the [HSK 1 vocabulary](${HSK1}) that ${n === 1 ? 'uses' : 'use'} ${or([...self, 'those characters'])}` : ` and ${examples.length} characters that contain it`}.`,
    ],
    cta: [['Study the radicals free in Tomoling', '/#/d/radicals']],
    sections: [
      {
        id: 'facts', h2: 'Facts',
        table: {
          caption: `The ${g} radical at a glance`, cols: [{ label: 'Fact' }, { label: 'Value' }],
          rows: [['Radical', g], ...(alt ? [['Other form', alt]] : []), ['Pinyin', pinyin], ['Hán Việt', hv], ['Meaning', en], ['Vietnamese', vi],
            ['Kangxi number', `${kangxi} of 214`], ['Strokes', alt ? `${strokes} (${g})` : `${strokes}`]],
        },
      },
      {
        id: 'characters', h2: `Characters with ${both}`,
        table: {
          caption: `Characters that contain ${both}, with pinyin and meaning`,
          cols: [{ label: 'Character', lang: 'zh-Hans' }, { label: 'Pinyin' }, { label: 'Meaning' }],
          rows: examples.map((c) => [c, ...GLOSS[c]]),
        },
      },
      n && {
        id: 'hsk-1-words', h2: `HSK 1 words using ${or([...self, 'these characters'])}`,
        table: {
          caption: `HSK 1 words that use ${or([...self, 'one of the characters above'])}`,
          cols: [{ label: 'Word', lang: 'zh-Hans' }, { label: 'Pinyin' }, { label: 'English' }, { label: 'Vietnamese', lang: 'vi' }],
          rows: words.slice(0, MAX_WORDS).map((x) => [x.zh, x.pinyin, x.en, x.vi]),
        },
        note: `${n > MAX_WORDS ? `The first ${MAX_WORDS} of ${n} words` : n === 1 ? 'A word' : 'Words'} in the [HSK 1 vocabulary](${HSK1}) that ${n === 1 ? 'contains' : 'contain'} ${or([self.length > 1 ? self.join(', ') : `${g} itself`, 'one of the characters above'])}${n > 1 ? ', in list order' : ''}.`,
      },
    ].filter(Boolean),
    faq: [
      [`What does the ${g} radical mean?`, `${g} means ${sense}. Characters that contain it include ${and(examples.map(gloss))}.`],
      [`What is ${g} called in Vietnamese?`, `Its Hán Việt name is ${hv}, so in Vietnamese it is called bộ ${hv}. Its meaning in Vietnamese is ${vi}.`],
      alt
        ? [`How is ${g} written inside a character?`, formText(g, alt, FORMS[g], gloss)]
        : [`How many strokes does ${g} have?`, `${g} has ${strokes} strokes. It is number ${kangxi} of the 214 Kangxi radicals, which are ordered by stroke count.`],
    ],
    teaches: `The Chinese radical ${g} (${pinyin}, ${sense}): its meaning, Hán Việt name, and its example characters${n ? ' and some HSK 1 words' : ''} that contain it`,
    related: [...related, HSK1],
    ld: [{
      '@type': 'DefinedTerm', '@id': `${SITE}${path}#term`, name: g, alternateName: [alt, pinyin, hv].filter(Boolean), description: lede,
      termCode: `Kangxi ${kangxi}`,
      inDefinedTermSet: { '@type': 'DefinedTermSet', name: `${RADICALS.length} common Chinese radicals`, url: `${SITE}${PARENT}` },
    }],
  };
};

// Slug: the first English meaning without its parenthetical ("city (right side)" → city, "silk thread" → silk-thread).
const ALL = RADICALS.map((r, i) => {
  const w = RADICAL_WORDS[i];
  return { r, w, words: wordsWith(r), path: `${PARENT}${w.en.replace(/ \(.*?\)/g, '').split(', ')[0].toLowerCase().replaceAll(' ', '-')}/` };
});

// Each page links to its neighbours in Kangxi order, so the chain can be walked end to end.
export const RADICAL_PAGES = ALL.map((x, i) => radical(x, [ALL[i - 1], ALL[i + 1]].filter(Boolean).map((y) => y.path)));
