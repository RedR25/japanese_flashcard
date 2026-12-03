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

const L = (ja, en) => ({ ja, en });
export const LINES = {
  talking: { low: [L('こんにちは。始めましょう。', 'Hello. Shall we begin?'), L('準備はいいですか？', 'Ready?')], high: [L('おかえり。今日もやろうね。', 'Welcome back. Let us go again.'), L('待ってたよ。', 'I was waiting for you.')] },
  happy: { low: [L('正解です。', 'Correct.'), L('いいですね。', 'Nice.')], high: [L('やったね！', 'You got it!'), L('さすが、いい調子。', 'As expected. Good pace.')] },
  laughing: { low: [L('ふふ、完璧ですね。', 'Heh, perfect.'), L('すばらしいです。', 'Wonderful.')], high: [L('あはは、すごいじゃない！', 'Haha, impressive!'), L('もう、強いなあ。', 'Wow, you are strong.')] },
  cheering: { low: [L('よくできました！', 'Well done!'), L('その調子です！', 'Keep it up!')], high: [L('最高！誇らしいよ！', 'Amazing! I am proud!'), L('やるじゃない、すごい！', 'Look at you, fantastic!')] },
  surprised: { low: [L('えっ、そうですか。', 'Oh, is that so.'), L('おや。', 'Oh my.')], high: [L('えっ、本当に？', 'Eh, really?'), L('びっくりした！', 'You surprised me!')] },
  thinking: { low: [L('ええと、少し待って。', 'Let me think a moment.'), L('もう一度考えましょう。', 'Think it through again.')], high: [L('うーん、一緒に考えよう。', 'Hmm, let us think together.'), L('ゆっくりでいいよ。', 'Take your time.')] },
  confused: { low: [L('あれ、違いますね。', 'Hm, that is not it.'), L('惜しいです。', 'Close.')], high: [L('あれ？ちょっと違うかな。', 'Huh? Maybe not quite.'), L('惜しい、もう少し。', 'Close, a little more.')] },
  disappointed: { low: [L('残念です。', 'Too bad.'), L('もう一度やりましょう。', 'Try once more.')], high: [L('ドンマイ、次いこう。', 'No worries, next one.'), L('大丈夫、もう一回。', 'It is fine, once more.')] },
  embarrassed: { low: [L('すみません、失礼しました。', 'Sorry, my mistake.'), L('えっと、すみません。', 'Um, sorry.')], high: [L('ごめんね、私のミスかも。', 'Sorry, maybe my bad.'), L('もう、照れるなあ。', 'Oh, you are embarrassing me.')] },
  angry: { low: [L('ちゃんと見てください！', 'Look properly!'), L('集中して。', 'Focus.')], high: [L('もう、集中してよ！', 'Come on, focus!'), L('しっかりして！', 'Pull yourself together!')] },
  teacher_stand: { low: [L('姿勢を正して。', 'Sit up straight.'), L('授業を始めます。', 'Class begins.')], high: [L('今日も教えてあげる。', 'I will teach you again today.'), L('隣に座ってもいいよ。', 'You can sit next to me.')] },
  teacher_glasses: { low: [L('眼鏡、似合いますか？', 'Do the glasses suit me?'), L('よく見てくださいね。', 'Look closely.')], high: [L('眼鏡の私、好き？', 'Do you like me in glasses?'), L('ちゃんと私を見てね。', 'Keep your eyes on me.')] },
  teacher_pointer: { low: [L('ここがポイントです。', 'This is the key point.'), L('指し棒、使いますよ。', 'I will use the pointer.')], high: [L('ここ、よく聞いてね。', 'Listen closely here.'), L('間違えたらお仕置きだよ？', 'A mistake means a penalty, hm?')] },
  teacher_wink: { low: [L('ふふ、内緒ですよ。', 'Hehe, our secret.'), L('よくできました。', 'Well done.')], high: [L('ご褒美が欲しい？', 'Want a reward?'), L('ふふ、いい子ね。', 'Hehe, good boy/girl.')] },
  teacher_over_shoulder: { low: [L('どうしました？', 'What is it?'), L('見ていますよ。', 'I am watching.')], high: [L('ずっと見てるよ。', 'I am watching you.'), L('私に見とれてた？', 'Were you staring at me?')] },
  teacher_hands_behind_head: { low: [L('ちょっと休憩です。', 'A short break.'), L('伸びをしますね。', 'Stretching a bit.')], high: [L('疲れた？一緒に休もう。', 'Tired? Rest with me.'), L('ふふ、見すぎだよ。', 'Hehe, you are staring.')] },
  teacher_sultry: { low: [L('特別ですよ。', 'This is special.'), L('頑張りましたね。', 'You worked hard.')], high: [L('頑張ったご褒美、どう？', 'How about a reward?'), L('もっと頑張れる？', 'Can you try harder?')] },
  pinup_skirt_lift: { low: [L('今日だけ特別です。', 'Only for today.'), L('内緒ですよ。', 'Keep it secret.')], high: [L('ふふ、特別サービスよ。', 'Hehe, special service.'), L('他の人には内緒ね。', 'Not a word to anyone.')] },
};

const PRIORITY = { angry: 4, cheering: 3, surprised: 3, happy: 2, laughing: 2, disappointed: 2, confused: 2, embarrassed: 2, talking: 1, thinking: 1, idle: 0 };
const prio = (pose) => PRIORITY[pose] ?? 2; // mature poses count as 2
const MILESTONES = [5, 10, 20];
const SWITCH_P = [0, 0.04, 0.08, 0.14, 0.22];
const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];

export const allowedTags = (ctx) => [...POSES, ...(ctx.mature ? MATURE.filter((m) => m.tier <= ctx.tier).map((m) => m.pose) : [])];

export function parseTag(text, allowed) {
  const m = /^\s*\[([A-Za-z_]+)\]\s*/.exec(text);
  if (!m) return { tag: null, text };
  const w = m[1].toLowerCase();
  return { tag: allowed.includes(w) ? w : null, text: text.slice(m[0].length) };
}

const CHAT = new Set(['chat-sending', 'chat-reply', 'chat-error']);
const CALM = new Set(['happy', 'laughing', 'cheering', 'talking']);

export function react(ctx, event, data = {}, rand = Math.random) {
  const { tier, streak, missRun } = ctx;
  const milestone = event === 'correct' && MILESTONES.includes(streak);
  const perfect = event === 'session-done' && data.total >= 20 && data.misses === 0;
  let pose, positive = false;
  switch (event) {
    case 'greet': pose = 'talking'; positive = true; break;
    case 'card': pose = 'idle'; break;
    case 'idle-long': case 'chat-sending': pose = 'thinking'; break;
    case 'correct': pose = milestone ? 'cheering' : tier >= 2 ? pick(['happy', 'laughing'], rand) : 'happy'; positive = true; break;
    case 'wrong': pose = tier <= 1 ? (missRun >= 3 ? 'angry' : 'disappointed') : tier === 2 ? pick(['confused', 'disappointed'], rand) : pick(['embarrassed', 'thinking'], rand); break;
    case 'session-done': pose = data.misses === 0 ? 'laughing' : 'happy'; positive = true; break;
    case 'chapter-learned': pose = 'cheering'; positive = true; break;
    case 'chat-reply': pose = allowedTags(ctx).includes(data.tag) ? data.tag : 'talking'; positive = CALM.has(pose); break;
    case 'chat-error': pose = 'embarrassed'; break;
    case 'game-end': pose = data.newBest ? 'cheering' : data.score > 0 ? 'happy' : 'disappointed'; positive = !!data.newBest; break;
    default: pose = 'idle';
  }
  // intended: she may switch into a mature pose by herself, even over the pose the chat LLM tagged
  if (positive && ctx.mature && tier >= 1 && rand() < SWITCH_P[tier]) pose = pick(MATURE.filter((m) => m.tier <= tier), rand).pose;
  const pool = LINES[pose]?.[tier <= 1 ? 'low' : 'high'];
  const line = CHAT.has(event) || !pool ? null : pick(pool, rand);
  const unlocked = SPECIALS.filter((s) => s.tier <= tier);
  const special = (perfect || event === 'chapter-learned') && ctx.mature && unlocked.length ? pick(unlocked, rand).name : null;
  const gain = milestone ? GAIN.correct + GAIN.streak
    : event === 'correct' ? GAIN.correct
    : event === 'session-done' ? GAIN['session-done'] + (perfect ? GAIN.perfect : 0)
    : event === 'chapter-learned' ? GAIN['chapter-learned']
    : event === 'game-end' ? (data.newBest ? GAIN['game-best'] : GAIN['game-end'])
    : 0;
  const ms = pose === 'idle' ? 0 : event === 'chat-reply' ? Math.min(9000, 2600 + 40 * (data.length ?? 0)) : 2600;
  return { pose, line, ms, priority: prio(pose), special, gain };
}
