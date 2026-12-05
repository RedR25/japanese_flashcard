// Makoto, the study companion: pure reaction / affection / tag logic. The store tracks streak + missRun and calls react().
export const POSES = ['idle', 'talking', 'happy', 'laughing', 'cheering', 'surprised', 'thinking', 'confused', 'disappointed', 'embarrassed', 'angry'];
export const MATURE = [
  ...['teacher_stand', 'teacher_glasses', 'teacher_pointer'].map((pose) => ({ pose, tier: 1 })),
  ...['teacher_wink', 'teacher_over_shoulder', 'teacher_hands_behind_head'].map((pose) => ({ pose, tier: 2 })),
  ...['teacher_sultry', 'pinup_skirt_lift'].map((pose) => ({ pose, tier: 3 })),
];
export const SPECIALS = [{ name: 'pinup_cleavage', tier: 2 }, { name: 'pinup_bent_over', tier: 3 }]; // full-screen rewards, not poses

export const TIERS = [0, 100, 300, 600, 900];
export const TIER_NAMES = ['Stranger', 'Friendly', 'Close', 'Fond', 'Devoted'];
export const tierOf = (a) => Math.max(0, TIERS.findLastIndex((t) => a >= t)); // NaN/negative -> 0
export const tierProgress = (a) => {
  const tier = tierOf(a);
  return { tier, name: TIER_NAMES[tier], into: a - TIERS[tier], span: tier === TIERS.length - 1 ? null : TIERS[tier + 1] - TIERS[tier] };
};

export const GAIN = { correct: 1, streak: 2, 'session-done': 5, perfect: 10, 'chapter-learned': 15, 'game-end': 2, 'game-best': 8 };
export const addAffection = (a, delta) => Math.min(1000, Math.max(0, (Number.isFinite(a) ? a : 0) + delta));

const L = (ja, zh, en) => ({ ja, zh, en });
export const LINES = {
  talking: { low: [L('こんにちは。始めましょう。', '你好，我们开始吧。', 'Hello. Shall we begin?'), L('準備はいいですか？', '准备好了吗？', 'Ready?')], high: [L('おかえり。今日もやろうね。', '欢迎回来，今天也一起加油吧。', 'Welcome back. Let us go again.'), L('待ってたよ。', '我一直在等你哦。', 'I was waiting for you.')] },
  happy: { low: [L('正解です。', '答对了。', 'Correct.'), L('いいですね。', '不错。', 'Nice.')], high: [L('やったね！', '太好了！', 'You got it!'), L('さすが、いい調子。', '不愧是你，状态很好。', 'As expected. Good pace.')] },
  laughing: { low: [L('ふふ、完璧ですね。', '呵呵，完美。', 'Heh, perfect.'), L('すばらしいです。', '太棒了。', 'Wonderful.')], high: [L('あはは、すごいじゃない！', '哈哈，很厉害嘛！', 'Haha, impressive!'), L('もう、強いなあ。', '真是的，你好强啊。', 'Wow, you are strong.')] },
  cheering: { low: [L('よくできました！', '做得很好！', 'Well done!'), L('その調子です！', '保持这个势头！', 'Keep it up!')], high: [L('最高！誇らしいよ！', '太棒了！我为你骄傲！', 'Amazing! I am proud!'), L('やるじゃない、すごい！', '有两下子嘛，真厉害！', 'Look at you, fantastic!')] },
  surprised: { low: [L('えっ、そうですか。', '咦，是吗。', 'Oh, is that so.'), L('おや。', '哎呀。', 'Oh my.')], high: [L('えっ、本当に？', '诶，真的吗？', 'Eh, really?'), L('びっくりした！', '吓我一跳！', 'You surprised me!')] },
  thinking: { low: [L('ええと、少し待って。', '嗯，稍等一下。', 'Let me think a moment.'), L('もう一度考えましょう。', '再想一想吧。', 'Think it through again.')], high: [L('うーん、一緒に考えよう。', '嗯……我们一起想想。', 'Hmm, let us think together.'), L('ゆっくりでいいよ。', '慢慢来就好。', 'Take your time.')] },
  confused: { low: [L('あれ、違いますね。', '咦，不对呢。', 'Hm, that is not it.'), L('惜しいです。', '可惜。', 'Close.')], high: [L('あれ？ちょっと違うかな。', '嗯？好像有点不对。', 'Huh? Maybe not quite.'), L('惜しい、もう少し。', '可惜，就差一点。', 'Close, a little more.')] },
  disappointed: { low: [L('残念です。', '很遗憾。', 'Too bad.'), L('もう一度やりましょう。', '再来一次吧。', 'Try once more.')], high: [L('ドンマイ、次いこう。', '没关系，下一个。', 'No worries, next one.'), L('大丈夫、もう一回。', '没事，再来一次。', 'It is fine, once more.')] },
  embarrassed: { low: [L('すみません、失礼しました。', '抱歉，失礼了。', 'Sorry, my mistake.'), L('えっと、すみません。', '那个……对不起。', 'Um, sorry.')], high: [L('ごめんね、私のミスかも。', '对不起，可能是我的错。', 'Sorry, maybe my bad.'), L('もう、照れるなあ。', '真是的，好害羞。', 'Oh, you are embarrassing me.')] },
  angry: { low: [L('ちゃんと見てください！', '请好好看！', 'Look properly!'), L('集中して。', '集中注意力。', 'Focus.')], high: [L('もう、集中してよ！', '真是的，专心点！', 'Come on, focus!'), L('しっかりして！', '振作一点！', 'Pull yourself together!')] },
  teacher_stand: { low: [L('姿勢を正して。', '坐直。', 'Sit up straight.'), L('授業を始めます。', '开始上课。', 'Class begins.')], high: [L('今日も教えてあげる。', '今天也让我来教你吧。', 'I will teach you again today.'), L('隣に座ってもいいよ。', '可以坐我旁边哦。', 'You can sit next to me.')] },
  teacher_glasses: { low: [L('眼鏡、似合いますか？', '眼镜适合我吗？', 'Do the glasses suit me?'), L('よく見てくださいね。', '请仔细看哦。', 'Look closely.')], high: [L('眼鏡の私、好き？', '喜欢戴眼镜的我吗？', 'Do you like me in glasses?'), L('ちゃんと私を見てね。', '要好好看着我哦。', 'Keep your eyes on me.')] },
  teacher_pointer: { low: [L('ここがポイントです。', '这里是重点。', 'This is the key point.'), L('指し棒、使いますよ。', '我要用教鞭了哦。', 'I will use the pointer.')], high: [L('ここ、よく聞いてね。', '这里要认真听哦。', 'Listen closely here.'), L('間違えたらお仕置きだよ？', '答错了可是要受罚的哦？', 'A mistake means a penalty, hm?')] },
  teacher_wink: { low: [L('ふふ、内緒ですよ。', '呵呵，这是秘密哦。', 'Hehe, our secret.'), L('よくできました。', '做得很好。', 'Well done.')], high: [L('ご褒美が欲しい？', '想要奖励吗？', 'Want a reward?'), L('ふふ、いい子ね。', '呵呵，乖孩子。', 'Hehe, good boy/girl.')] },
  teacher_over_shoulder: { low: [L('どうしました？', '怎么了？', 'What is it?'), L('見ていますよ。', '我在看着哦。', 'I am watching.')], high: [L('ずっと見てるよ。', '我一直在看着你哦。', 'I am watching you.'), L('私に見とれてた？', '看我看入迷了？', 'Were you staring at me?')] },
  teacher_hands_behind_head: { low: [L('ちょっと休憩です。', '稍微休息一下。', 'A short break.'), L('伸びをしますね。', '我伸个懒腰。', 'Stretching a bit.')], high: [L('疲れた？一緒に休もう。', '累了吗？一起休息吧。', 'Tired? Rest with me.'), L('ふふ、見すぎだよ。', '呵呵，你看太久了哦。', 'Hehe, you are staring.')] },
  teacher_sultry: { low: [L('特別ですよ。', '这是特别的哦。', 'This is special.'), L('頑張りましたね。', '你很努力了呢。', 'You worked hard.')], high: [L('頑張ったご褒美、どう？', '给努力的你一点奖励，怎么样？', 'How about a reward?'), L('もっと頑張れる？', '还能更努力吗？', 'Can you try harder?')] },
  pinup_skirt_lift: { low: [L('今日だけ特別です。', '只有今天特别哦。', 'Only for today.'), L('内緒ですよ。', '要保密哦。', 'Keep it secret.')], high: [L('ふふ、特別サービスよ。', '呵呵，特别服务哦。', 'Hehe, special service.'), L('他の人には内緒ね。', '别告诉别人哦。', 'Not a word to anyone.')] },
};

// Her 18+ mood: opens with a promise, teases while it lasts, keeps the promise at the lesson's end. Suggestive, never explicit.
export const MOOD_LINES = {
  start: [L('このレッスンを最後までやったら…特別なもの、見せてあげる。', '把这课学完的话……我就给你看点特别的。', 'Finish this lesson… and I will show you something special.'), L('今日は特別な先生でいてあげる。最後までついてきてね。', '今天我就当你的特别老师。要跟到最后哦。', 'Today I am your special teacher. Stay with me to the end.'), L('ねえ、最後まで頑張れたら…ご褒美、あげようか？', '呐，如果你能坚持到最后……要不要给你奖励？', 'Hey, if you make it to the end… shall I give you a reward?'), L('よく頑張ってるね。…ご褒美、あげちゃおうかな。', '你一直很努力呢。……要不要给你点奖励。', 'You have been doing so well. …Let me reward you.'), L('頑張ったから…ちょっとだけ、特別な私を見せてあげる。', '你这么努力……我就给你看看特别的我吧。', 'You worked hard… so let me show you a special side of me.')],
  open: [L('今日は特別授業よ。最後までついてきてね。', '今天是特别课哦。要跟到最后。', 'Today is a special class. Stay with me to the end.'), L('ふふ、今日はいつもと違う先生でいてあげる。', '呵呵，今天我就当个和平时不一样的老师。', 'Hehe, today I will be a different kind of teacher.')], // tier 1: nothing to promise yet
  tease: [L('その調子。ご褒美が近づいてるよ。', '就这样。奖励越来越近了哦。', 'That is it. Your reward is getting closer.'), L('もう少しで…見せてあげる。', '再一点点……我就给你看。', 'Just a little more… and I will show you.'), L('いい子。最後まで目を離さないでね。', '乖。到最后都别移开视线哦。', 'Good. Do not take your eyes off me until the end.')],
  end: [L('約束どおり…これはあなただけのものよ。', '说好的……这只属于你哦。', 'As promised… this is just for you.'), L('ちゃんとついてきたね。約束のご褒美よ。', '你一直跟到了最后。这是说好的奖励。', 'You stayed with me to the end. Here is the reward I promised.'), L('最後まで来たね。…また次も、見たい？', '你坚持到最后了。……下次还想看吗？', 'You made it to the end. …Want to see more next time?')],
  reward: [L('よく頑張ったね。ご褒美、じっくり見て。', '你很努力了。好好看看你的奖励吧。', 'You worked so hard. Take a good look at your reward.'), L('完璧だったね。…これは特別よ。', '太完美了。……这是特别的哦。', 'That was perfect. …This one is special.')],
};
// Situation lines: {n} streak, {total}, {misses}, {score} are filled in by react().
export const EVENT_LINES = {
  morning: { low: [L('おはようございます。朝の勉強、いいですね。', '早上好。早上学习，很好。', 'Good morning. Studying in the morning, nice.'), L('おはようございます。今日も始めましょう。', '早上好。今天也开始吧。', 'Good morning. Let us start today too.')], high: [L('おはよう！朝から会えて嬉しい。', '早上好！一大早就见到你，好开心。', 'Morning! Happy to see you this early.'), L('おはよう。眠くない？一緒に頑張ろう。', '早上好。不困吗？一起加油吧。', 'Morning. Not sleepy? Let us do this together.')] },
  day: { low: [L('こんにちは。少しずつ進めましょう。', '你好。我们一点一点来吧。', 'Hello. Let us take it step by step.'), L('こんにちは。今日の分、やりましょう。', '你好。把今天的份做完吧。', "Hello. Let us do today's share.")], high: [L('こんにちは！来てくれたんだ。', '你好！你来啦。', 'Hi! You came.'), L('お昼の勉強？えらいね。', '中午也在学习？真棒。', 'Studying at midday? Good for you.')] },
  evening: { low: [L('こんばんは。今日もお疲れさまです。', '晚上好。今天也辛苦了。', 'Good evening. Thank you for your work today.'), L('こんばんは。少しだけやりましょう。', '晚上好。稍微学一点吧。', 'Good evening. Let us do a little.')], high: [L('こんばんは。待ってたよ。', '晚上好。我在等你呢。', 'Evening. I was waiting for you.'), L('お疲れさま。今夜は私と一緒ね。', '辛苦了。今晚和我一起吧。', 'Good work today. Tonight you are with me.')] },
  night: { low: [L('こんな時間まで勉強ですか。', '这么晚还在学习啊。', 'Studying this late?'), L('夜遅いですね。無理しないで。', '夜深了。别太勉强。', 'It is late. Do not push too hard.')], high: [L('夜更かし？…少しだけ付き合ってあげる。', '熬夜？……我就陪你一会儿。', 'Up late? …I will keep you company a little.'), L('眠れないの？じゃあ一緒に勉強しよ。', '睡不着吗？那就一起学习吧。', 'Cannot sleep? Then let us study together.')] },
  streak: { low: [L('{n}問連続正解です。', '连续答对{n}题。', '{n} correct in a row.'), L('{n}連続。いい集中力です。', '连对{n}题。专注力很好。', '{n} straight. Good focus.')], high: [L('{n}問連続！止まらないね！', '连续{n}题！停不下来呢！', '{n} in a row! You are unstoppable!'), L('{n}連続…ちょっと惚れちゃうかも。', '连对{n}题……我可能要心动了。', '{n} straight… I might fall for you a little.')] },
  comeback: { low: [L('戻ってきましたね。その調子です。', '找回状态了。就这样。', 'You are back on track. Keep going.'), L('ほら、できました。', '你看，做到了。', 'See, you did it.')], high: [L('ほらね、やればできる！', '你看，只要努力就能做到！', 'See? You can do it!'), L('おかえり、いつものあなた。', '欢迎回来，这才是你。', 'Welcome back, that is the you I know.')] },
  idle: { low: [L('まだそこにいますか？', '你还在吗？', 'Are you still there?'), L('わからなければ、答えを見てもいいですよ。', '不知道的话，可以看答案哦。', 'If you are stuck, you can look at the answer.')], high: [L('ねえ、寝ちゃった？', '喂，睡着了吗？', 'Hey, did you fall asleep?'), L('私のこと、忘れてない？', '你没把我忘了吧？', 'You have not forgotten me, have you?')] },
  perfect: { low: [L('{total}枚、ミスなし。完璧です。', '{total}张，零失误。完美。', '{total} cards, no misses. Perfect.'), L('ミスなしで{total}枚。さすがです。', '{total}张一次都没错。不愧是你。', '{total} cards without a miss. Impressive.')], high: [L('{total}枚全部正解！最高だよ！', '{total}张全对！太棒了！', 'All {total} right! You are the best!'), L('{total}枚ノーミス…惚れ直しちゃう。', '{total}张零失误……我又更喜欢你了。', '{total} with no misses… I like you even more now.')] },
  done: { low: [L('{total}枚終わりました。ミスは{misses}回です。', '{total}张完成了。失误{misses}次。', '{total} cards done, {misses} misses.'), L('お疲れさまでした。次はミスを減らしましょう。', '辛苦了。下次减少失误吧。', 'Good work. Fewer misses next time.')], high: [L('{total}枚クリア！よく頑張ったね。', '{total}张完成！你真努力。', '{total} cards cleared! You worked hard.'), L('お疲れさま。ちゃんと見てたよ。', '辛苦了。我一直看着呢。', 'Good work. I was watching the whole time.')] },
  chapter: { low: [L('この章、全部覚えましたね。', '这一章全部记住了。', 'You learned this whole chapter.'), L('章クリアです。よくできました。', '本章完成。做得很好。', 'Chapter cleared. Well done.')], high: [L('章ぜんぶ覚えたの？すごすぎる！', '整章都记住了？太厉害了！', 'The whole chapter? That is amazing!'), L('この章はもうあなたのものね。', '这一章已经是你的了。', 'This chapter is yours now.')] },
  best: { low: [L('新記録、{score}点です。', '新纪录，{score}分。', 'New record: {score} points.'), L('{score}点。自己ベスト更新です。', '{score}分。刷新了个人最好成绩。', '{score} points. A new personal best.')], high: [L('{score}点！新記録だよ、すごい！', '{score}分！新纪录，太厉害了！', '{score} points! A new record, amazing!'), L('{score}点…かっこよかったよ。', '{score}分……刚才好帅。', '{score} points… that was cool.')] },
  score: { low: [L('{score}点でした。もう一回どうですか。', '{score}分。再来一局吗？', '{score} points. One more round?'), L('{score}点。悪くないです。', '{score}分。还不错。', '{score} points. Not bad.')], high: [L('{score}点！次は記録いけるよ。', '{score}分！下次能破纪录。', '{score} points! You will beat your record next time.'), L('{score}点。もう一回、見せて？', '{score}分。再来一次给我看？', '{score} points. Show me again?')] },
  zero: { low: [L('0点…次は大丈夫です。', '0分……下次没问题的。', 'Zero… you will be fine next time.'), L('今回は残念。もう一度やりましょう。', '这次可惜了。再来一次吧。', 'Unlucky this time. Let us try again.')], high: [L('あれ、0点？もう一回やろう。', '咦，0分？再来一次吧。', 'Huh, zero? Let us go again.'), L('大丈夫、次は私が応援してるから。', '没关系，下次我会为你加油。', 'It is okay, I will be cheering for you next time.')] },
};

export const MOOD_REST = 'teacher_stand'; // resting pose while the mood lasts (tier 1, always unlocked)

const PRIORITY = { angry: 4, cheering: 3, surprised: 3, happy: 2, laughing: 2, disappointed: 2, confused: 2, embarrassed: 2, talking: 1, thinking: 1, idle: 0 };
const prio = (pose) => PRIORITY[pose] ?? 2; // mature poses count as 2
const MILESTONES = [5, 10, 20];
const SWITCH_P = [0, 0.04, 0.08, 0.14, 0.22]; // per right answer, once warmed up
const WARMUP = [0, 10, 6, 3, 1]; // right answers into the lesson before the mood may start (chapters are ~20 cards)
const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
// [[pose, weight], ...]: skip the pose just shown (unless it's the only one), then draw by weight
const wpick = (list, last, rand) => {
  const l = list.filter(([p]) => p !== last), pool = l.length ? l : list;
  let r = rand() * pool.reduce((n, [, w]) => n + w, 0);
  return (pool.find(([, w]) => (r -= w) < 0) ?? pool[pool.length - 1])[0];
};
const w = (on, ...e) => (on ? e : []);

export const allowedTags = (ctx) => [...POSES, ...(ctx.mature ? MATURE.filter((m) => m.tier <= ctx.tier).map((m) => m.pose) : [])];

export function parseTag(text, allowed) {
  const m = /^\s*\[([A-Za-z_]+)\]\s*/.exec(text);
  if (!m) return { tag: null, text };
  const w = m[1].toLowerCase();
  return { tag: allowed.includes(w) ? w : null, text: text.slice(m[0].length) };
}

const CALM = new Set(['happy', 'laughing', 'cheering', 'talking']);
const LESSON_END = new Set(['session-done', 'chapter-learned', 'game-end']);
const STRICT = new Set(['wrong', 'idle-long', 'chat-sending', 'chat-error']); // she turns stern in the mood
const QUIET = new Set(['card', 'ambient', 'chat-sending', 'chat-reply', 'chat-error', 'lesson-left']); // no line from the pose tables
const TEASE_P = 0.35;
// What she says follows what happened, not the pose she strikes: pose lines were each written for one moment
// ("talking" says hello, "embarrassed" owns her own slip), so these events speak only from the tables that fit them.
const SAYS = { correct: ['happy', 'laughing', 'cheering'], wrong: ['confused', 'disappointed', 'angry'], 'session-done': ['cheering'] };

// which EVENT_LINES key fits what just happened (null: nothing special, use the pose line)
function situation(event, ctx, data, milestone) {
  switch (event) {
    case 'greet': { const h = data.hour; return !Number.isInteger(h) || h < 0 || h > 23 ? null : h >= 5 && h <= 10 ? 'morning' : h <= 17 && h >= 11 ? 'day' : h >= 18 && h <= 22 ? 'evening' : 'night'; }
    case 'correct': return milestone ? 'streak' : ctx.comeback ? 'comeback' : null;
    case 'idle-long': return 'idle';
    case 'session-done': return !(data.total > 1) ? null : data.misses === 0 ? 'perfect' : 'done'; // no "1 cards"
    case 'chapter-learned': return 'chapter';
    case 'game-end': return data.newBest ? 'best' : data.score > 0 ? 'score' : 'zero';
    default: return null;
  }
}
// fresh object with {n}/{total}/... filled in every language; null if a number is missing
function fill(l, vals) {
  let ok = true;
  const f = (t) => t.replace(/\{(\w+)\}/g, (_, k) => { if (vals[k] == null) ok = false; return vals[k]; });
  const out = { ja: f(l.ja), zh: f(l.zh), en: f(l.en) };
  return ok ? out : null;
}

// the casual pose pool for an event (not chat-reply, which follows the LLM's tag)
function pool(event, { tier, streak, missRun }, data, milestone, comeback) {
  switch (event) {
    case 'greet': return [['talking', 3], ['happy', 2], ...w(tier >= 2, ['laughing', 1], ['embarrassed', 1])];
    case 'card': return [['idle', 1]];
    case 'ambient': return [['thinking', 2], ['talking', 1], ['happy', 1], ...w(tier >= 2, ['laughing', 1], ['embarrassed', 1])];
    case 'idle-long': return [['thinking', 2], ['confused', 1], tier >= 2 ? ['talking', 1] : ['angry', 1]];
    case 'chat-sending': return [['thinking', 1]];
    case 'chat-error': return [['embarrassed', 2], ['confused', 1]];
    case 'correct':
      return milestone ? [['cheering', 3], ['laughing', 1], ['surprised', 1]]
        : comeback ? [['surprised', 2], ['cheering', 1], ['happy', 1]]
        : [['happy', 3], ['talking', 1], ...w(tier >= 1, ['laughing', 2]), ...w(streak >= 3, ['cheering', 1])];
    case 'wrong':
      return missRun >= 3 ? (tier >= 2 ? [['thinking', 2], ['angry', 1], ['embarrassed', 1]] : [['angry', 3], ['disappointed', 1]])
        : [['confused', 2], ['disappointed', 2], ['thinking', 1], ...w(tier >= 1, ['surprised', 1]), ...w(tier >= 2, ['embarrassed', 1])];
    case 'session-done': return data.misses === 0 ? [['laughing', 2], ['cheering', 2], ['surprised', 1]] : [['happy', 2], ['cheering', 1], ['talking', 1]];
    case 'chapter-learned': return [['cheering', 3], ['laughing', 1], ['surprised', 1]];
    case 'game-end':
      return data.newBest ? [['cheering', 2], ['surprised', 1], ['laughing', 1]]
        : data.score > 0 ? [['happy', 2], ['laughing', 1], ['talking', 1]]
        : [['disappointed', 1], ['confused', 1], ['embarrassed', 1]];
    default: return [['idle', 1]];
  }
}

// ctx: { tier, mature, streak, missRun, comeback, mood, last }. Returns { pose, line, ms, priority, special, gain, mood, pop }.
export function react(ctx, event, data = {}, rand = Math.random) {
  const { tier, streak, last } = ctx;
  const milestone = event === 'correct' && MILESTONES.includes(streak);
  const perfect = event === 'session-done' && data.total >= 20 && data.misses === 0;
  const unlocked = ctx.mature ? MATURE.filter((m) => m.tier <= tier) : [];
  const rewards = ctx.mature ? SPECIALS.filter((s) => s.tier <= tier) : [];
  const flirty = unlocked.map((m) => [m.pose, m.tier]); // bolder poses come up more as affection grows
  const strict = MATURE.filter((m) => m.tier === 1).map((m) => [m.pose, 1]);
  const end = LESSON_END.has(event);

  // Mature poses live only inside the mood: outside it a mature chat tag shows as a casual pose.
  let pose = event === 'chat-reply' ? (POSES.includes(data.tag) ? data.tag : 'talking') : wpick(pool(event, ctx, data, milestone, ctx.comeback), last, rand);
  const positive = event === 'chat-reply' ? CALM.has(pose) : event === 'game-end' ? !!data.newBest : ['greet', 'correct', 'session-done', 'chapter-learned'].includes(event);
  let line = null, special = null, mood = false, started = false;

  if (ctx.mood && unlocked.length) {
    if (end) {
      if (rewards.length) { // the promise kept
        special = pick(rewards, rand).name;
        line = pick(MOOD_LINES.end, rand);
        pose = wpick(flirty, last, rand);
      } // tier 1 promised nothing: the lesson just ends as usual
    } else if (event !== 'lesson-left') { // left before the end: no reward, back to normal
      mood = true;
      if (event === 'card') pose = MOOD_REST;
      else if (event === 'chat-reply' && unlocked.some((m) => m.pose === data.tag)) pose = data.tag;
      else pose = wpick(STRICT.has(event) ? strict : flirty, last, rand);
      if (rewards.length && positive && !QUIET.has(event) && rand() < TEASE_P) line = pick(MOOD_LINES.tease, rand); // a chat reply already speaks
    }
  } else if (event === 'correct' && unlocked.length && (data.cleared ?? 0) >= WARMUP[tier] && rand() < SWITCH_P[tier]) {
    // 18+ never comes as a one-off: it starts on a right answer ("you've been doing so well" needs one) and holds
    // until the lesson ends. Lower tiers wait longer into the lesson and start it less often.
    pose = wpick(flirty, last, rand);
    mood = started = true;
    line = pick(rewards.length ? MOOD_LINES.start : MOOD_LINES.open, rand); // tier 1 has no reward to promise
  }
  if ((perfect || event === 'chapter-learned') && !special && rewards.length) {
    special = pick(rewards, rand).name;
    line = pick(MOOD_LINES.reward, rand);
  }
  const key = !line && !mood && situation(event, ctx, data, milestone);
  if (key) line = fill(pick(EVENT_LINES[key][tier <= 1 ? 'low' : 'high'], rand), { n: streak, total: data.total, misses: data.misses, score: data.score });
  if (!line && !QUIET.has(event)) {
    const fits = SAYS[event], flirt = mood && event === 'correct'; // in the mood a right answer earns her flirty pose line
    const p = LINES[!fits || flirt || fits.includes(pose) ? pose : fits[0]]?.[tier <= 1 ? 'low' : 'high'];
    line = p ? pick(p, rand) : null;
  }

  const ms = event === 'card' ? 0 : started ? 6500
    : event === 'chat-reply' ? Math.min(9000, 2600 + 40 * (data.length ?? 0))
    : event === 'ambient' ? 4000
    : line ? Math.min(7000, 2400 + 50 * line.en.length) : 2600;
  // A new answer or a lesson's end always replaces the last reaction (else she'd keep praising after a miss);
  // only her mood-start promise holds its ground.
  const priority = started ? 5 : event === 'card' || event === 'ambient' ? 0 : event === 'correct' || event === 'wrong' || end ? 4 : prio(pose);
  const pop = !special && (started || milestone || ['greet', 'session-done', 'chapter-learned'].includes(event) || (event === 'game-end' && !!data.newBest)
    || (positive && !!line && rand() < 0.1));
  const gain = milestone ? GAIN.correct + GAIN.streak
    : event === 'correct' ? GAIN.correct
    : event === 'session-done' ? GAIN['session-done'] + (perfect ? GAIN.perfect : 0)
    : event === 'chapter-learned' ? GAIN['chapter-learned']
    : event === 'game-end' ? (data.newBest ? GAIN['game-best'] : GAIN['game-end'])
    : 0;
  return { pose, line, ms, priority, special, gain, mood, pop };
}
