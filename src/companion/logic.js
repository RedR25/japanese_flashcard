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
  start: [L('このレッスンを最後までやったら…特別なもの、見せてあげる。', '把这课学完的话……我就给你看点特别的。', 'Finish this lesson… and I will show you something special.'), L('今日は特別な先生でいてあげる。最後までついてきてね。', '今天我就当你的特别老师。要跟到最后哦。', 'Today I am your special teacher. Stay with me to the end.'), L('ねえ、最後まで頑張れたら…ご褒美、あげようか？', '呐，如果你能坚持到最后……要不要给你奖励？', 'Hey, if you make it to the end… shall I give you a reward?')],
  tease: [L('その調子。ご褒美が近づいてるよ。', '就这样。奖励越来越近了哦。', 'That is it. Your reward is getting closer.'), L('もう少しで…見せてあげる。', '再一点点……我就给你看。', 'Just a little more… and I will show you.'), L('いい子。最後まで目を離さないでね。', '乖。到最后都别移开视线哦。', 'Good. Do not take your eyes off me until the end.')],
  end: [L('約束どおり…これはあなただけのものよ。', '说好的……这只属于你哦。', 'As promised… this is just for you.'), L('ちゃんとついてきたね。約束のご褒美よ。', '你一直跟到了最后。这是说好的奖励。', 'You stayed with me to the end. Here is the reward I promised.'), L('最後まで来たね。…また次も、見たい？', '你坚持到最后了。……下次还想看吗？', 'You made it to the end. …Want to see more next time?')],
  reward: [L('よく頑張ったね。ご褒美、じっくり見て。', '你很努力了。好好看看你的奖励吧。', 'You worked so hard. Take a good look at your reward.'), L('完璧だったね。…これは特別よ。', '太完美了。……这是特别的哦。', 'That was perfect. …This one is special.')],
};
export const MOOD_REST = 'teacher_stand'; // resting pose while the mood lasts (tier 1, always unlocked)

const PRIORITY = { angry: 4, cheering: 3, surprised: 3, happy: 2, laughing: 2, disappointed: 2, confused: 2, embarrassed: 2, talking: 1, thinking: 1, idle: 0 };
const prio = (pose) => PRIORITY[pose] ?? 2; // mature poses count as 2
const MILESTONES = [5, 10, 20];
const SWITCH_P = [0, 0.04, 0.08, 0.14, 0.22];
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
const QUIET = new Set(['card', 'ambient', 'chat-sending', 'chat-reply', 'chat-error']); // no line from the pose tables
const TEASE_P = 0.35;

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

  let pose = event === 'chat-reply' ? (allowedTags(ctx).includes(data.tag) ? data.tag : 'talking') : wpick(pool(event, ctx, data, milestone, ctx.comeback), last, rand);
  const positive = event === 'chat-reply' ? CALM.has(pose) : event === 'game-end' ? !!data.newBest : ['greet', 'correct', 'session-done', 'chapter-learned'].includes(event);
  let line = null, special = null, mood = false, started = false;

  if (ctx.mood && rewards.length) {
    if (end) { // the promise kept
      special = pick(rewards, rand).name;
      line = pick(MOOD_LINES.end, rand);
      pose = wpick(flirty, last, rand);
    } else {
      mood = true;
      if (event === 'card') pose = MOOD_REST;
      else if (event === 'chat-reply' && unlocked.some((m) => m.pose === data.tag)) pose = data.tag;
      else pose = wpick(STRICT.has(event) ? strict : flirty, last, rand);
      if (positive && rand() < TEASE_P) line = pick(MOOD_LINES.tease, rand);
    }
  } else if (positive && unlocked.length && rand() < SWITCH_P[tier]) {
    // intended: she may switch into a mature pose by herself, even over the pose the chat LLM tagged
    pose = wpick(flirty, last, rand);
    if (rewards.length && !end) { mood = started = true; line = pick(MOOD_LINES.start, rand); } // tier 1 has no reward yet: one-off pose
  }
  if ((perfect || event === 'chapter-learned') && !special && rewards.length) {
    special = pick(rewards, rand).name;
    line = pick(MOOD_LINES.reward, rand);
  }
  if (!line && !QUIET.has(event)) { const p = LINES[pose]?.[tier <= 1 ? 'low' : 'high']; line = p ? pick(p, rand) : null; }

  const ms = event === 'card' ? 0 : started ? 6500
    : event === 'chat-reply' ? Math.min(9000, 2600 + 40 * (data.length ?? 0))
    : event === 'ambient' ? 4000
    : line ? Math.min(7000, 2400 + 50 * line.en.length) : 2600;
  const priority = started ? 5 : event === 'card' || event === 'ambient' ? 0 : prio(pose);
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
