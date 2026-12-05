// Topic pages: one chapter of the JLPT N5 or HSK 1 list each, for searches such as "Japanese numbers" or "Chinese family
// words". The table is the parent page's own chapter section (its columns, rows and order), so a page can't drift from
// its list; the ledes, notes and FAQs are written by hand and claim only what the chapter's words or standard usage show.
// Each page repeats a chapter of its parent, so its copy has to earn the page: the readings and usage that trip learners up.
import { PAGES } from './pages.js';

const UPDATED = '2026-12-06';
const LISTS = {
  'jlpt-n5-vocabulary': { with: 'kana readings', cta: [['Study JLPT N5 words in Tomoling (members)', '/#/v/ja']] },
  'hsk-1-vocabulary': { with: 'pinyin', cta: [['Study HSK 1 words in Tomoling (members)', '/#/v/zh']] },
};
const N5 = (slug) => `/learn/jlpt-n5-vocabulary/${slug}/`;
const HSK = (slug) => `/learn/hsk-1-vocabulary/${slug}/`;

// A list page and its chapter section, by exact title: a renamed chapter fails the build here instead of emptying a page.
const chapterOf = (list, title) => {
  const parent = PAGES.find((p) => p.slug === list);
  const i = parent.sections.findIndex((s) => s.title === title);
  if (i < 0) throw new Error(`seo: ${parent.path} has no chapter "${title}"`);
  return { parent, i, section: parent.sections[i] };
};
const anchor = (list, title) => { const { parent, section } = chapterOf(list, title); return `${parent.path}#${section.id}`; };

const topic = (list) => ({ slug, chapter, description, lede, more, note, ...copy }) => {
  const { parent, i, section } = chapterOf(list, chapter);
  const n = section.table.rows.length;
  return {
    path: `${parent.path}${slug}/`, parent: parent.path, chapter, updated: UPDATED,
    access: parent.access, lang: parent.lang, inLanguage: parent.inLanguage, source: parent.source, type: parent.type,
    teaches: `${parent.teaches}: ${chapter.toLowerCase()}`,
    cta: LISTS[list].cta, description: description(n), ...copy,
    intro: [lede, `The ${n} words below are chapter ${i + 1}, [${chapter}](${parent.path}#${section.id}), of the list of [all ${parent.total} ${parent.nav} words](${parent.path}), with ${LISTS[list].with}, English and Vietnamese.${more ? ` ${more}` : ''}`],
    sections: [{ id: 'words', h2: `The ${n} ${parent.nav} words`, table: section.table, ...(note && { note }) }],
  };
};

const JLPT = [
  {
    slug: 'numbers', chapter: 'Numbers', name: 'Japanese numbers',
    title: 'Japanese Numbers: JLPT N5 Words with Kana | Tomoling',
    description: (n) => `The ${n} JLPT N5 number words with kana, English and Vietnamese: 1 to 10, the two readings of 4, 7 and 9, and how 300, 600 and 800 change.`,
    h1: 'Numbers in Japanese (JLPT N5)',
    lede: 'Japanese numbers from 1 to 10 are いち (ichi), に (ni), さん (san), よん (yon), ご (go), ろく (roku), なな (nana), はち (hachi), きゅう (kyū) and じゅう (jū). Three of them have a second reading: 4 is also し (shi), 7 is also しち (shichi) and 9 is also く (ku). よん, なな and きゅう are the usual choice for a number on its own and in tens such as 40 (よんじゅう, yonjū), 70 (ななじゅう, nanajū) and 90 (きゅうじゅう, kyūjū); し, しち and く live on in fixed words such as the months 四月 (shigatsu, April), 七月 (shichigatsu, July) and 九月 (kugatsu, September).',
    more: 'All the readings are written in [hiragana](/learn/hiragana/).',
    note: '百 (hyaku, hundred) and 千 (sen, thousand) change sound after some numbers: 300 is さんびゃく (sanbyaku), 600 ろっぴゃく (roppyaku), 800 はっぴゃく (happyaku), 3,000 さんぜん (sanzen) and 8,000 はっせん (hassen). Zero is れい (rei), as here, or the loanword ゼロ (zero).',
    faq: [
      ['How do you say 4 in Japanese?', 'よん (yon), the reading in this list. し (shi) is the older reading, kept in words such as 四月 (shigatsu, April), and a third, よ (yo), appears in 四時 (yoji, 4 o’clock) and 四人 (yonin, four people).'],
      ['Is 7 nana or shichi, and 9 kyū or ku?', 'Both, depending on the word. なな (nana) and きゅう (kyū) are the everyday readings and the ones in this list; しち (shichi) and く (ku) appear in the months 七月 (shichigatsu, July) and 九月 (kugatsu, September) and in 7 and 9 o’clock, 七時 (shichiji) and 九時 (kuji).'],
      ['How do you say 10,000 in Japanese?', 'いちまん (ichiman), written 一万. Japanese counts big numbers in units of 万 (man, ten thousand), not thousands: 100,000 is 十万 (jūman) and 1,000,000 is 百万 (hyakuman). 100 and 1,000, by contrast, are just ひゃく (hyaku) and せん (sen).'],
    ],
    related: [HSK('numbers'), N5('counting'), N5('days-and-dates')],
  },
  {
    slug: 'counting', chapter: 'Counting things', name: 'Counting things in Japanese',
    title: 'Counting in Japanese: JLPT N5 Words with Kana | Tomoling',
    description: (n) => `The ${n} JLPT N5 counting words with kana, English and Vietnamese: ひとつ to とお for things, ひとり and ふたり for people, and はたち.`,
    h1: 'Counting things in Japanese (JLPT N5)',
    lede: 'To count things in Japanese without a special counter, use the native numbers: ひとつ (hitotsu), ふたつ (futatsu), みっつ (mittsu), よっつ (yottsu), いつつ (itsutsu), むっつ (muttsu), ななつ (nanatsu), やっつ (yattsu), ここのつ (kokonotsu) and とお (tō). Ten drops the つ, and the series stops there: for 11 and up you use the ordinary numbers, じゅういち (jūichi) and so on, usually with a counter. People have their own counter, 人, with two irregular readings to learn: ひとり (hitori, one person) and ふたり (futari, two people).',
    note: 'ひとり and ひと月 (hitotsuki, one month) start with ひと, the native 1 of ひとつ; ふたり starts with ふた, the native 2 of ふたつ. 一日 is いちにち (ichinichi) when it means one day, as here, but ついたち (tsuitachi) when it means the 1st of the month: see [days and dates in Japanese](/learn/jlpt-n5-vocabulary/days-and-dates/).',
    faq: [
      ['How do you say three people and four people in Japanese?', 'From three on, 人 is read にん (nin): 三人 is さんにん (sannin), and four people is よにん (yonin), with よ, not よん. One and two people have native readings of their own: ひとり (hitori) and ふたり (futari).'],
      ['How do you ask for one of something in Japanese?', 'Use the native number with ください (kudasai, please give me): これをひとつください (kore o hitotsu kudasai) is “one of these, please”, and ふたつ (futatsu) asks for two.'],
      ['What does はたち mean?', 'Twenty years old. 二十歳 is usually read はたち (hatachi), a word of its own, while other ages use the counter 歳 (sai), as in 十九歳 (jūkyūsai, 19 years old).'],
    ],
    related: [N5('numbers'), N5('days-and-dates')],
  },
  {
    slug: 'days-and-dates', chapter: 'Days & dates', name: 'Days and dates in Japanese',
    title: 'Days of the Week & Dates in Japanese (JLPT N5) | Tomoling',
    description: (n) => `The days of the week and dates of the month in Japanese: ${n} JLPT N5 words with kana, English and Vietnamese, and which dates have special readings.`,
    h1: 'Days and dates in Japanese (JLPT N5)',
    lede: `The days of the week in Japanese all end in 曜日 (yōbi): 月曜日 (getsuyōbi, Monday), 火曜日 (kayōbi, Tuesday), 水曜日 (suiyōbi, Wednesday), 木曜日 (mokuyōbi, Thursday), 金曜日 (kin'yōbi, Friday), 土曜日 (doyōbi, Saturday) and 日曜日 (nichiyōbi, Sunday). Dates of the month are mostly a number plus 日 (nichi), but the 1st to the 10th, the 14th, the 20th and the 24th have special readings: ついたち (tsuitachi, the 1st), ふつか (futsuka, the 2nd), みっか (mikka, the 3rd) and so on, with じゅうよっか (jūyokka) for the 14th, はつか (hatsuka) for the 20th and にじゅうよっか (nijūyokka) for the 24th.`,
    faq: [
      ['Why are the Japanese days of the week named after fire, water and wood?', 'They are named after the sun (日), the moon (月) and the five planets known since ancient times, whose Japanese names use fire, water, wood, metal (金, also gold) and earth: 火星 (kasei, Mars), 水星 (suisei, Mercury), 木星 (mokusei, Jupiter), 金星 (kinsei, Venus) and 土星 (dosei, Saturn).'],
      ['Does ふつか mean the 2nd or two days?', 'Both: ふつか (futsuka) to とおか (tōka), and はつか (hatsuka), also count days, so 三日 (mikka) is the 3rd or three days. The 1st is the exception: one day is いちにち (ichinichi), and only the date is ついたち (tsuitachi).'],
      ['How do you say the 17th and 19th in Japanese?', 'じゅうしちにち (jūshichinichi) and じゅうくにち (jūkunichi): from the 11th on, dates use the readings しち and く for 7 and 9, so the 27th and 29th are にじゅうしちにち (nijūshichinichi) and にじゅうくにち (nijūkunichi). [Japanese numbers](/learn/jlpt-n5-vocabulary/numbers/) has both readings of each.'],
    ],
    related: [HSK('days-and-dates'), N5('weeks-months-years'), N5('numbers')],
  },
  {
    slug: 'weeks-months-years', chapter: 'Weeks, months & years', name: 'Weeks, months and years in Japanese',
    title: 'Weeks, Months & Years in Japanese (JLPT N5) | Tomoling',
    description: (n) => `This week, next month, last year: ${n} JLPT N5 time words with kana, English and Vietnamese, how 今, 先, 来 and 毎 build them, and how to say the months.`,
    h1: 'Weeks, months and years in Japanese (JLPT N5)',
    lede: 'This week, last week and next week in Japanese are 今週 (konshū), 先週 (senshū) and 来週 (raishū): 今 (kon, this), 先 (sen, last) and 来 (rai, next) plus 週 (shū, week), and 毎 (mai, every) makes 毎週 (maishū, every week). Months follow the same pattern with 月: 今月 (kongetsu), 先月 (sengetsu), 来月 (raigetsu). Years break it: this year is 今年 (kotoshi) and last year 去年 (kyonen); only next year, 来年 (rainen), fits.',
    note: '月 has three readings in these and related words: げつ (getsu) in 今月, つき (tsuki) in 毎月 (maitsuki), and がつ (gatsu) in the names of the months. 毎月 and 毎年 (maitoshi) can also be read まいげつ (maigetsu) and まいねん (mainen).',
    faq: [
      ['How do you say the months in Japanese?', 'A number plus 月 (gatsu): 一月 (ichigatsu) is January and 十二月 (jūnigatsu) December. Watch 4, 7 and 9: April is 四月 (shigatsu), July 七月 (shichigatsu) and September 九月 (kugatsu).'],
      ['What is the difference between 来年 and 再来年?', '来年 (rainen) is next year and 再来年 (sarainen) the year after next. 再来 works the same way with weeks and months: 再来週 (saraishū) and 再来月 (saraigetsu). Going back, the year before last is 一昨年 (ototoshi).'],
      ['What is the difference between 初め and 初めて?', '初め (hajime) is the beginning, as in 月の初め (tsuki no hajime, the beginning of the month). 初めて (hajimete) means for the first time.'],
    ],
    related: [N5('days-and-dates'), N5('numbers')],
  },
  {
    slug: 'family', chapter: 'Family', name: 'Japanese family words',
    title: 'Japanese Family Words: JLPT N5 Vocabulary & Kana | Tomoling',
    description: (n) => `${n} JLPT N5 family words with kana, English and Vietnamese, and when to say はは (your own mother) or おかあさん (someone else’s).`,
    h1: 'Family words in Japanese (JLPT N5)',
    lede: 'Japanese has two sets of family words: plain ones for your own family when you talk to others, and polite ones for someone else’s. Your own mother is はは (haha) and someone else’s is おかあさん (okāsan); likewise ちち (chichi) and おとうさん (otōsan) for father, あに (ani) and おにいさん (oniisan) for older brother, and あね (ane) and おねえさん (onēsan) for older sister. This chapter lists the polite forms of these four, which are also what you call your own parents and older siblings at home.',
    more: `The plain あに (兄) and あね (姉) are in the [People & work](${anchor('jlpt-n5-vocabulary', 'People & work')}) chapter.`,
    note: 'For someone else’s younger brother or sister, add さん: 弟さん (otōtosan), 妹さん (imōtosan). Mind the long vowels: おじいさん (ojiisan) is grandfather and おじさん (ojisan) uncle; おばあさん (obāsan) is grandmother and おばさん (obasan) aunt. Both pairs are also used for older and middle-aged people in general.',
    faq: [
      ['How do you say mother in Japanese?', 'おかあさん (okāsan) for someone else’s mother, and to address your own; はは (haha) when you talk about your own mother to other people. Father works the same way: おとうさん (otōsan) and ちち (chichi).'],
      ['How do you say wife and husband in Japanese?', 'Someone else’s wife is 奥さん (okusan), as in this list, and your own is 妻 (tsuma). Someone else’s husband is ご主人 (goshujin), and your own is 夫 (otto).'],
      ['Does 兄弟 mean brothers or siblings?', 'Siblings. 兄弟 (kyōdai) is written with the kanji for older and younger brother, but it covers sisters too: 兄弟はいますか (kyōdai wa imasu ka) asks whether you have any brothers or sisters.'],
    ],
    related: [HSK('family'), N5('counting')],
  },
  {
    slug: 'weather-and-seasons', chapter: 'Weather & seasons', name: 'Weather and seasons in Japanese',
    title: 'Weather & Seasons in Japanese: JLPT N5 Words | Tomoling',
    description: (n) => `${n} JLPT N5 weather and season words with kana, English and Vietnamese: the four seasons, rain and snow, and two words each for hot and cold.`,
    h1: 'Weather and seasons in Japanese (JLPT N5)',
    lede: 'The four seasons in Japanese are 春 (haru, spring), 夏 (natsu, summer), 秋 (aki, autumn) and 冬 (fuyu, winter). Weather is often a noun plus a verb: rain and snow fall, 雨が降る (ame ga furu) and 雪が降る (yuki ga furu), and wind blows, 風が吹く (kaze ga fuku). Hot and cold weather are 暑い (atsui) and 寒い (samui), which are not the words for hot and cold to the touch.',
    note: '晴れ (hare, fine weather) and 曇り (kumori, cloudy weather) are the noun forms of 晴れる and 曇る. 風 (kaze, wind) sounds the same as 風邪 (kaze, a cold), in [body and health](/learn/jlpt-n5-vocabulary/body-and-health/).',
    faq: [
      ['How do you say it’s raining in Japanese?', '雨が降っています (ame ga futte imasu), from 雨が降る, rain falls. Snow works the same way: 雪が降っています (yuki ga futte imasu), it’s snowing.'],
      ['What is the difference between 暑い and 熱い?', 'Both are read あつい (atsui). 暑い is hot weather or air, as in 今日は暑い (kyō wa atsui, it’s hot today); 熱い is hot to the touch, like tea or a bath. Cold splits the same way: 寒い (samui) for the weather, 冷たい (tsumetai) for things.'],
      ['How do you say nice weather in Japanese?', 'いい天気 (ii tenki): いい天気ですね (ii tenki desu ne) is “nice weather, isn’t it?”. For clear, sunny weather in particular, the word is 晴れ (hare).'],
    ],
    related: [N5('body-and-health'), N5('weeks-months-years')],
  },
  {
    slug: 'body-and-health', chapter: 'Body & health', name: 'Japanese body and health words',
    title: 'Japanese Body Parts & Health Words (JLPT N5) | Tomoling',
    description: (n) => `${n} JLPT N5 body and health words with kana, English and Vietnamese: head to foot, how to say something hurts, and catching a cold.`,
    h1: 'Body and health in Japanese (JLPT N5)',
    lede: 'The basic body parts in Japanese are 頭 (atama, head), 目 (me, eye), 耳 (mimi, ear), 鼻 (hana, nose), 口 (kuchi, mouth), 歯 (ha, tooth), 手 (te, hand) and 足 (ashi), which means both foot and leg. To say something hurts, add が痛い (ga itai): 頭が痛い (atama ga itai) is “I have a headache” and おなかが痛い (onaka ga itai) “I have a stomach ache”.',
    note: 'Watch out for 病院 (byōin, hospital) and 美容院 (biyōin, hair salon): in kana, only the small ょ of びょういん tells them apart.',
    faq: [
      ['How do you say “I have a cold” in Japanese?', '風邪をひきました (kaze o hikimashita), literally “I caught a cold”. 風邪 (kaze) sounds the same as 風 (kaze, wind), in [weather and seasons](/learn/jlpt-n5-vocabulary/weather-and-seasons/).'],
      ['How do you say tall in Japanese?', 'For people, 背が高い (se ga takai): 背 (se) is your height and 高い (takai) means high. Short is 背が低い (se ga hikui).'],
      ['What does お元気ですか mean?', '“How are you?”, said to someone you haven’t seen for a while rather than as an everyday greeting. 元気 (genki) means healthy or full of energy, and the usual answer is 元気です (genki desu), “I’m fine”.'],
    ],
    related: [N5('weather-and-seasons'), N5('food')],
  },
  {
    slug: 'food', chapter: 'Food', name: 'Japanese food words',
    title: 'Japanese Food Words: JLPT N5 Vocabulary & Kana | Tomoling',
    description: (n) => `${n} JLPT N5 food words with kana, English and Vietnamese: rice and meals, meat, fish, fruit and vegetables, and what to say before eating.`,
    h1: 'Food words in Japanese (JLPT N5)',
    lede: 'ご飯 (gohan) means both cooked rice and a meal, so breakfast, lunch and dinner are 朝ご飯 (asagohan), 昼ご飯 (hirugohan) and 晩ご飯 (bangohan): morning, midday and evening rice. Meat words add 肉 (niku, meat) to the animal: 牛肉 (gyūniku, beef), 豚肉 (butaniku, pork) and とり肉 (toriniku, chicken).',
    note: 'パン (pan, bread) comes from Portuguese, and バター (batā, butter) and カレー (karē, curry) from English; loanwords like these are written in [katakana](/learn/katakana/).',
    faq: [
      ['What do you say before and after eating in Japanese?', 'いただきます (itadakimasu) before you start, and ごちそうさまでした (gochisōsama deshita) when you finish.'],
      ['Is ご飯 rice or a meal?', 'Both. ご飯 (gohan) is cooked rice and also a meal in general. Uncooked rice is 米 (kome).'],
      ['How do you say chicken in Japanese?', 'As meat, とり肉 (toriniku), also written 鶏肉. The live bird is 鶏 (niwatori); 鳥 (tori) is any bird.'],
    ],
    related: [HSK('food-and-drink'), N5('counting')],
  },
  {
    slug: 'colors-and-shapes', chapter: 'Colors & shapes', name: 'Colors and shapes in Japanese',
    title: 'Colors in Japanese: JLPT N5 Colors & Shapes | Tomoling',
    description: (n) => `${n} JLPT N5 color and shape words with kana, English and Vietnamese, how colors become adjectives, and the two words each for thick and thin.`,
    h1: 'Colors and shapes in Japanese (JLPT N5)',
    lede: 'The basic colors in Japanese are 赤 (aka, red), 青 (ao, blue), 黒 (kuro, black), 白 (shiro, white), 黄色 (kiiro, yellow), 茶色 (chairo, brown) and 緑 (midori, green). Add い to make an adjective: 赤い (akai), 青い (aoi), 黒い (kuroi) and 白い (shiroi), and also 黄色い (kiiroi) and 茶色い (chairoi). 緑 has no い form: a green car is 緑の車 (midori no kuruma).',
    note: 'Japanese has two pairs for thick and thin: 太い (futoi) and 細い (hosoi) for long, round things such as a pen or a rope, and 厚い (atsui) and 薄い (usui) for flat things such as a book or paper.',
    faq: [
      ['Is 青 blue or green in Japanese?', 'Blue, but it also covers some greens: a green traffic light is 青信号 (aoshingō). The everyday word for green is 緑 (midori).'],
      ['How do you ask what color something is in Japanese?', '何色ですか (naniiro desu ka), “what color is it?”. The answer is the color word with です (desu): 赤です (aka desu), “it’s red”.'],
      ['What does 薄い mean besides thin?', 'Light or weak: 薄い色 (usui iro) is a pale color and 薄い味 (usui aji) a mild taste. The opposite in both senses is 濃い (koi), not 厚い.'],
    ],
    related: [N5('weather-and-seasons'), N5('food')],
  },
  {
    slug: 'transport-and-travel', chapter: 'Transport & travel', name: 'Transport and travel in Japanese',
    title: 'Japanese Transport & Travel Words (JLPT N5) | Tomoling',
    description: (n) => `${n} JLPT N5 transport and travel words with kana, English and Vietnamese: trains, buses and bikes, getting on and off, and asking the way.`,
    h1: 'Transport and travel in Japanese (JLPT N5)',
    lede: 'The main ways to get around in Japanese are 電車 (densha, train), 地下鉄 (chikatetsu, subway), バス (basu, bus), タクシー (takushī, taxi), 車 (kuruma, car), 自転車 (jitensha, bicycle) and 飛行機 (hikōki, airplane). You get on any of them with に and get off with を: 電車に乗る (densha ni noru) is to get on the train, and 電車を降りる (densha o oriru) to get off it.',
    note: '車 is くるま (kuruma) on its own but しゃ (sha) in compounds such as 電車, 自転車 and 自動車 (jidōsha). 降りる (oriru, to get off) shares its kanji with 降る (furu), what rain and snow do in [weather and seasons](/learn/jlpt-n5-vocabulary/weather-and-seasons/).',
    faq: [
      ['How do you ask for directions in Japanese?', '駅はどこですか (eki wa doko desu ka), “where is the station?”. The answer often uses words from this chapter: まっすぐ行って (massugu itte), “go straight”, and 右に曲がって (migi ni magatte), “turn right”.'],
      ['What is the difference between 車 and 自動車?', 'Both mean car. 車 (kuruma) is the everyday word; 自動車 (jidōsha), literally “self-moving vehicle”, is more formal and common in writing.'],
      ['How do you say far and near in Japanese?', '遠い (tōi) and 近い (chikai): 駅は近いです (eki wa chikai desu), “the station is near”. Note the spelling: 遠い is とおい, with お, not う, although it sounds like a long o.'],
    ],
    related: [N5('weather-and-seasons'), N5('numbers')],
  },
];

const HSK1 = [
  {
    slug: 'numbers', chapter: 'Numbers & counting', name: 'Chinese numbers',
    title: 'Chinese Numbers: HSK 1 Words with Pinyin | Tomoling',
    description: (n) => `${n} HSK 1 number words with pinyin, English and Vietnamese: 1 to 10, building bigger numbers, 二 vs 两, and asking how many.`,
    h1: 'Numbers in Chinese (HSK 1)',
    lede: 'Chinese numbers from 1 to 10 are 一 (yī), 二 (èr), 三 (sān), 四 (sì), 五 (wǔ), 六 (liù), 七 (qī), 八 (bā), 九 (jiǔ) and 十 (shí), and bigger numbers are built from them: 十一 (shíyī) is 11, 二十 (èrshí) is 20 and 九十九 (jiǔshíjiǔ) is 99. Two has two words: 二 (èr) when you count or give a number, and 两 (liǎng) for two of something, before a measure word: 两个人 (liǎng ge rén), two people.',
    note: '零 (líng) fills a gap inside a number: 105 is 一百零五 (yìbǎi líng wǔ). 个 (gè) is the general measure word, usually unstressed in the neutral tone, as in 三个 (sān ge), three of them.',
    faq: [
      ['What is the difference between 二 and 两?', `二 (èr) is the number two: in counting, in numbers such as 十二 (shí'èr, 12) and in order, as in 第二 (dì-èr, second). 两 (liǎng) is two of something and comes before a measure word: 两个 (liǎng ge), 两杯茶 (liǎng bēi chá, two cups of tea). For 200 both 二百 and 两百 are heard; for 2,000, 两千 (liǎngqiān) is usual.`],
      ['How do you ask how many in Chinese?', '几 (jǐ) asks about a number you expect to be small, usually under ten, or one from a fixed range, as in 几号 (jǐ hào) and 星期几 (xīngqī jǐ), and takes a measure word: 几个人？ (jǐ ge rén?), how many people? 多少 (duōshao) asks about any number, and the measure word is optional: 多少钱？ (duōshao qián?), how much money?'],
      ['Why is 一 sometimes yí or yì?', 'Its tone changes with the next syllable. 一 is yī on its own, in counting, at the end of a number and as an ordinal, as in 第一 (dì-yī) and 一月 (yīyuè, January); before a fourth tone it becomes yí, as in 一半 (yíbàn) and 一个 (yí ge), and before the other tones yì, as in 一天 (yì tiān, one day). In phone and room numbers, 1 is often read yāo.'],
    ],
    related: [N5('numbers'), HSK('days-and-dates')],
  },
  {
    slug: 'family', chapter: 'Family & home', name: 'Chinese family words',
    title: 'Chinese Family Words: HSK 1 Vocabulary & Pinyin | Tomoling',
    description: (n) => `${n} HSK 1 family and home words with pinyin, English and Vietnamese: parents, older and younger siblings, and how many people are in your family.`,
    h1: 'Family words in Chinese (HSK 1)',
    lede: `Chinese family words name older and younger siblings separately: 哥哥 (gēge) is an older brother and 弟弟 (dìdi) a younger one, 姐姐 (jiějie) an older sister and 妹妹 (mèimei) a younger one. Parents are 爸爸 (bàba, dad) and 妈妈 (māma, mom), and children 儿子 (érzi, son) and 女儿 (nǚ'ér, daughter). In the doubled words, the second syllable is said in the neutral tone.`,
    more: '妈, 姐, 妹 and 她 all carry 女, the [woman radical](/learn/chinese-radicals/woman/).',
    note: '家 (jiā) is both home and family, so 我家 (wǒ jiā) is my home or my family. 她 (tā, she) sounds exactly like 他 (tā, he); only the character shows the difference.',
    faq: [
      ['How do you ask how many people are in someone’s family in Chinese?', '你家有几口人？ (nǐ jiā yǒu jǐ kǒu rén?) 口 (kǒu), mouth, is the measure word for family members, so an answer is 我家有四口人 (wǒ jiā yǒu sì kǒu rén), there are four of us.'],
      ['How do you say “I don’t have” in Chinese?', '没有 (méiyǒu): 有 (yǒu, to have) is negated with 没, never 不. 我没有哥哥 (wǒ méiyǒu gēge) is “I don’t have an older brother”.'],
      ['How do you say grandparents in Chinese?', 'Your father’s parents are 爷爷 (yéye) and 奶奶 (nǎinai); your mother’s are 外公 (wàigōng) and 外婆 (wàipó), or 姥爷 (lǎoye) and 姥姥 (lǎolao) in the north. They are not in the HSK 1 list.'],
    ],
    related: [N5('family'), HSK('numbers')],
  },
  {
    slug: 'days-and-dates', chapter: 'Days & dates', name: 'Days and dates in Chinese',
    title: 'Days of the Week & Dates in Chinese (HSK 1) | Tomoling',
    description: (n) => `Days of the week and dates in Chinese: 星期 plus a number for 星期一 to 星期六, 星期日, 号 vs 日, and ${n} HSK 1 words with pinyin, English and Vietnamese.`,
    h1: 'Days and dates in Chinese (HSK 1)',
    lede: `The days of the week in Chinese are 星期 (xīngqī, week) plus a number: 星期一 (xīngqīyī) is Monday, 星期二 (xīngqī'èr) Tuesday, and so on to 星期六 (xīngqīliù), Saturday. Sunday is 星期日 (xīngqīrì) or, less formally, 星期天 (xīngqītiān). Dates run from big to small, year, month, day: 2026年12月6号 (èr líng èr liù nián shí'èr yuè liù hào) is 6 December 2026, with the year read digit by digit.`,
    more: `星期一 to 星期六 are 星期 plus 一 to 六 from [Chinese numbers](/learn/hsk-1-vocabulary/numbers/), and 星期天 is in [Clock & daily routine](${anchor('hsk-1-vocabulary', 'Clock & daily routine')}). 星, 明, 昨, 早, 晚 and 时 all contain 日, the [sun radical](/learn/chinese-radicals/sun/).`,
    note: `月 (yuè) is both month and moon, and the months are numbers plus 月: 一月 (yīyuè) is January and 十二月 (shí'èryuè) December.`,
    faq: [
      ['What is the difference between 号 and 日 in dates?', 'Both mark the day of the month. 号 (hào) is the everyday spoken form, and 日 (rì) the written, more formal one, as on calendars and forms.'],
      ['How do you ask the date in Chinese?', '今天几月几号？ (jīntiān jǐ yuè jǐ hào?), what’s the date today? For the day of the week, ask 今天星期几？ (jīntiān xīngqī jǐ?).'],
      ['How do you ask someone’s age in Chinese?', '你多大？ (nǐ duō dà?) to an adult your age, or 你几岁？ (nǐ jǐ suì?) to a child. The answer uses 岁 (suì): 我二十岁 (wǒ èrshí suì), I’m 20.'],
    ],
    related: [N5('days-and-dates'), HSK('numbers')],
  },
  {
    slug: 'food-and-drink', chapter: 'Food & drink', name: 'Chinese food and drink words',
    title: 'Chinese Food & Drink Words: HSK 1 with Pinyin | Tomoling',
    description: (n) => `${n} HSK 1 food and drink words with pinyin, English and Vietnamese: rice and meals, 吃 and 喝, dumplings and buns, and how to order.`,
    h1: 'Food and drink in Chinese (HSK 1)',
    lede: '饭 (fàn) is cooked rice and also a meal, so breakfast, lunch and dinner are 早饭 (zǎofàn), 午饭 (wǔfàn) and 晚饭 (wǎnfàn), and 做饭 (zuò fàn), to cook, is literally to make a meal. Chinese has separate verbs for eating, 吃 (chī), and drinking, 喝 (hē); soup is drunk: 喝汤 (hē tāng).',
    more: '饭 and 饺 carry 饣, the simplified form of the [food radical](/learn/chinese-radicals/eat/).',
    note: '面条儿 (miàntiáor) ends in the 儿 (r) suffix of northern Mandarin; 面条 (miàntiáo) means the same.',
    faq: [
      ['How do you say delicious in Chinese?', '好吃 (hǎochī) for food and 好喝 (hǎohē) for drinks: 饺子很好吃 (jiǎozi hěn hǎochī), the dumplings are delicious.'],
      ['How do you order food in Chinese?', 'Use 要 (yào, to want) with a number and a measure word: 我要一杯茶 (wǒ yào yì bēi chá), I’d like a cup of tea; 我要一碗米饭 (wǒ yào yì wǎn mǐfàn), I’d like a bowl of rice.'],
      ['What is the difference between 包子 and 饺子?', '包子 (bāozi) are steamed buns: soft, bready and filled. 饺子 (jiǎozi) are dumplings in a thin wrapper, often boiled.'],
    ],
    related: [N5('food'), HSK('numbers')],
  },
];

export const TOPIC_PAGES = [...JLPT.map(topic('jlpt-n5-vocabulary')), ...HSK1.map(topic('hsk-1-vocabulary'))];
