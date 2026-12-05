// Run: node --test src/companion/logic.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENT_LINES, LINES, MATURE, MOOD_LINES, MOOD_REST, POSES, SPECIALS, addAffection, allowedTags, parseTag, react, tierOf, tierProgress } from './logic.js';

const ctx = (o = {}) => ({ tier: 0, mature: false, streak: 0, missRun: 0, ...o });
const matureNames = MATURE.map((m) => m.pose);
const mulberry32 = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const draws = (n, f) => { const r = mulberry32(7); return Array.from({ length: n }, () => f(r)); };
const inLines = (pool, line) => pool.some((l) => l.en === line?.en);
const grant = (o = {}) => ctx({ mature: true, ...o });
const tierOfPose = (p) => MATURE.find((m) => m.pose === p)?.tier;

test('tierOf boundaries', () => {
  assert.deepEqual([0, 99, 100, 899, 900, 1000].map(tierOf), [0, 0, 1, 3, 4, 4]);
});

test('tierOf never goes below 0', () => {
  assert.equal(tierOf(NaN), 0);
  assert.equal(tierOf(-5), 0);
});

test('tierProgress', () => {
  assert.deepEqual(tierProgress(150), { tier: 1, name: 'Friendly', into: 50, span: 200 });
  assert.deepEqual(tierProgress(1000), { tier: 4, name: 'Devoted', into: 100, span: null });
});

test('addAffection clamps', () => {
  assert.equal(addAffection(995, 10), 1000);
  assert.equal(addAffection(3, -10), 0);
  assert.equal(addAffection(10, 5), 15);
  assert.equal(addAffection(undefined, 5), 5);
});

test('every pose has 2 low + 2 high lines in ja, zh, en; mood lines too', () => {
  for (const p of [...POSES.filter((x) => x !== 'idle'), ...matureNames]) {
    for (const k of ['low', 'high']) {
      assert.ok(LINES[p][k].length >= 2, `${p}.${k}`);
      assert.ok(LINES[p][k].every((l) => l.ja && l.zh && l.en));
    }
  }
  for (const [k, ls] of Object.entries(MOOD_LINES)) assert.ok(ls.length && ls.every((l) => l.ja && l.zh && l.en), k);
});

test('no repeat of the last pose', () => {
  for (const r of [0, 0.5, 0.99]) assert.equal(react(ctx({ streak: 1, last: 'happy' }), 'correct', {}, () => r).pose, 'talking');
});

test('her line follows the answer, not the pose: no hello after a right answer, no praise or apology after a miss', () => {
  const from = (...poses) => poses.flatMap((p) => [...LINES[p].low, ...LINES[p].high]);
  const badRight = from('talking', 'confused', 'disappointed', 'angry', 'embarrassed', 'thinking');
  const badWrong = from('talking', 'happy', 'laughing', 'cheering', 'embarrassed');
  const r = mulberry32(11);
  for (let i = 0; i < 2000; i++) {
    const c = ctx({ tier: Math.floor(r() * 5), mature: r() < 0.5, mood: r() < 0.3, streak: Math.floor(r() * 12), missRun: Math.floor(r() * 5), comeback: r() < 0.2, last: POSES[Math.floor(r() * POSES.length)] });
    const right = react(c, 'correct', {}, r), miss = react(c, 'wrong', {}, r);
    assert.ok(!inLines(badRight, right.line), `correct as ${right.pose}: ${right.line?.en}`);
    assert.ok(!inLines(badWrong, miss.line), `wrong as ${miss.pose}: ${miss.line?.en}`);
  }
  for (const l of draws(200, (g) => react(ctx(), 'session-done', { total: 1, misses: 0 }, g).line)) assert.ok(!inLines(from('talking'), l), l?.en);
});

test('variety: correct and wrong vary at tier 2', () => {
  for (const [ev, c] of [['correct', ctx({ tier: 2, streak: 1 })], ['wrong', ctx({ tier: 2, missRun: 1 })]]) {
    assert.ok(new Set(draws(200, (r) => react(c, ev, {}, r).pose)).size >= 3, ev);
  }
});

test('wrong: low tiers angry on a miss run', () => {
  assert.equal(react(ctx({ missRun: 3 }), 'wrong', {}, () => 0).pose, 'angry');
  assert.equal(react(ctx({ tier: 1, missRun: 4 }), 'wrong', {}, () => 0).pose, 'angry');
});

test('mature is gated by grant and tier', () => {
  const evs = [['greet', {}], ['correct', {}], ['session-done', { total: 30, misses: 0 }]];
  for (const [ev, d] of evs) for (const p of draws(200, (r) => react(ctx({ tier: 4, streak: 1 }), ev, d, r).pose)) assert.ok(!matureNames.includes(p));
  for (const [ev, d] of evs) for (const p of draws(200, (r) => react(grant({ streak: 1 }), ev, d, r).pose)) assert.ok(!matureNames.includes(p));
});

test('tier 1 + grant: the mood starts too, promising nothing, and ends without a reward', () => {
  const r = react(grant({ tier: 1, streak: 1 }), 'correct', { cleared: 20 }, () => 0);
  assert.deepEqual([tierOfPose(r.pose), r.mood, r.priority], [1, true, 5]);
  assert.ok(inLines(MOOD_LINES.open, r.line));
  const end = react(grant({ tier: 1, mood: true }), 'session-done', { total: 20, misses: 2 }, () => 0);
  assert.deepEqual([end.mood, end.special, matureNames.includes(end.pose)], [false, null, false]);
});

test('mature poses never come as a one-off: outside the mood only a starting right answer shows one', () => {
  const evs = [['greet', { hour: 9 }], ['card', {}], ['ambient', {}], ['idle-long', {}], ['wrong', {}], ['session-done', { total: 30, misses: 0 }],
    ['chapter-learned', {}], ['game-end', { score: 50, newBest: true }], ['chat-sending', {}], ['chat-reply', { tag: 'teacher_stand', length: 9 }], ['chat-error', {}], ['lesson-left', {}]];
  for (const tier of [1, 2, 3, 4]) {
    for (const [ev, d] of evs) for (const r of draws(100, (g) => react(grant({ tier }), ev, d, g))) assert.ok(!matureNames.includes(r.pose) && !r.mood, `${tier} ${ev} ${r.pose}`);
    for (const r of draws(200, (g) => react(grant({ tier }), 'correct', { cleared: 30 }, g))) assert.equal(matureNames.includes(r.pose), r.mood, `${tier} correct ${r.pose}`);
  }
});

test('lower tiers start the mood later into the lesson, and less often', () => {
  for (const [tier, warmup] of [[1, 10], [2, 6], [3, 3], [4, 1]]) {
    assert.equal(react(grant({ tier }), 'correct', { cleared: warmup - 1 }, () => 0).mood, false, `tier ${tier} too early`);
    assert.equal(react(grant({ tier }), 'correct', { cleared: warmup }, () => 0).mood, true, `tier ${tier} warmed up`);
  }
  const starts = [1, 2, 3, 4].map((tier) => draws(2000, (g) => react(grant({ tier }), 'correct', { cleared: 30 }, g).mood).filter(Boolean).length);
  assert.ok(starts.every((n, i) => i === 0 || n > starts[i - 1]), String(starts));
});

test('once on, the mood holds every pose mature until the lesson ends or is left', () => {
  const during = [['card', {}], ['correct', {}], ['wrong', {}], ['idle-long', {}], ['ambient', {}], ['greet', { hour: 9 }], ['chat-sending', {}],
    ['chat-reply', { tag: 'happy', length: 9 }], ['chat-error', {}]];
  for (const tier of [1, 2, 3, 4]) {
    const c = grant({ tier, mood: true, streak: 2 });
    for (const [ev, d] of during) for (const r of draws(50, (g) => react(c, ev, d, g))) assert.ok(r.mood && matureNames.includes(r.pose), `${tier} ${ev} ${r.pose}`);
    const left = react(c, 'lesson-left', {}, () => 0);
    assert.deepEqual([left.mood, left.special, left.line, matureNames.includes(left.pose)], [false, null, null, false], `tier ${tier} left`);
  }
});

test('tier 3 and up: the reward is either picture', () => {
  for (const tier of [3, 4]) {
    const got = new Set(draws(200, (g) => react(grant({ tier, mood: true }), 'session-done', { total: 20, misses: 1 }, g).special));
    assert.deepEqual([...got].sort(), ['pinup_bent_over', 'pinup_cleavage'], `tier ${tier}`);
  }
  assert.deepEqual(new Set(draws(100, (g) => react(grant({ tier: 2, mood: true }), 'session-done', { total: 20, misses: 1 }, g).special)), new Set(['pinup_cleavage']));
});

test('answers and lesson ends outrank any reaction still showing; only the mood-start promise holds', () => {
  for (const [ev, d] of [['correct', {}], ['wrong', {}], ['session-done', { total: 5, misses: 1 }], ['chapter-learned', {}], ['game-end', { score: 3 }]]) {
    for (const p of draws(50, (r) => react(ctx({ missRun: 3 }), ev, d, r).priority)) assert.equal(p, 4, ev); // angry is 4
  }
  assert.equal(react(grant({ tier: 2, streak: 1 }), 'correct', { cleared: 20 }, () => 0).priority, 5);
  assert.equal(react(ctx(), 'card', {}, () => 0).priority, 0);
});

test('a chat reply never opens the mood, and in the mood gets no tease line', () => {
  for (const r of draws(200, (rand) => react(grant({ tier: 4 }), 'chat-reply', { tag: 'happy', length: 9 }, rand))) assert.equal(r.mood, false);
  for (const r of draws(200, (rand) => react(grant({ tier: 4, mood: true }), 'chat-reply', { tag: 'happy', length: 9 }, rand))) assert.equal(r.line, null);
});

test('tier 2 + grant: mood starts on correct', () => {
  const r = react(grant({ tier: 2, streak: 1 }), 'correct', { cleared: 20 }, () => 0);
  assert.equal(r.mood, true);
  assert.ok(inLines(MOOD_LINES.start, r.line));
  assert.deepEqual([r.priority, r.ms, r.pop], [5, 6500, true]);
  assert.ok(tierOfPose(r.pose) <= 2);
});

test('the mood never starts on a greet or a lesson end', () => {
  assert.equal(react(grant({ tier: 2 }), 'session-done', { total: 5, misses: 0 }, () => 0).mood, false);
  const g = react(grant({ tier: 3 }), 'greet', { hour: 9 }, () => 0);
  assert.equal(g.mood, false);
  assert.ok(!inLines(MOOD_LINES.start, g.line));
});

test('a one-card session gets no "{total} cards" line', () => {
  for (const l of draws(100, (r) => react(ctx(), 'session-done', { total: 1, misses: 0 }, r).line)) assert.ok(!/\b1 cards/.test(l?.en ?? ''), l?.en);
});

test('in the mood', () => {
  const c = grant({ tier: 3, mood: true, streak: 1 });
  const k = react(c, 'card', {}, () => 0);
  assert.deepEqual([k.pose, k.ms, k.priority, k.line, k.mood], [MOOD_REST, 0, 0, null, true]);
  assert.ok(['teacher_stand', 'teacher_glasses', 'teacher_pointer'].includes(react(c, 'wrong', {}, () => 0).pose));
  for (const r of draws(100, (g) => react(c, 'correct', {}, g))) {
    assert.ok(tierOfPose(r.pose) <= 3);
    assert.equal(r.mood, true);
  }
  const tease = react(c, 'correct', {}, () => 0);
  assert.ok(inLines(MOOD_LINES.tease, tease.line));
  const quiet = react(c, 'correct', {}, () => 0.99);
  assert.ok(quiet.line && !inLines(MOOD_LINES.tease, quiet.line)); // no tease, so her pose line
});

test('the mood ends on session-done and game-end', () => {
  const c = grant({ tier: 3, mood: true });
  const rewards = SPECIALS.filter((s) => s.tier <= 3).map((s) => s.name);
  for (const [ev, d] of [['session-done', { total: 5, misses: 1 }], ['game-end', { score: 3 }]]) {
    const r = react(c, ev, d, () => 0.5);
    assert.ok(rewards.includes(r.special), ev);
    assert.ok(inLines(MOOD_LINES.end, r.line), ev);
    assert.ok(tierOfPose(r.pose) <= 3, ev);
    assert.deepEqual([r.mood, r.pop], [false, false]);
  }
});

test('grant withdrawn mid-mood ends it', () => {
  const r = react(ctx({ tier: 3, mature: false, mood: true, streak: 1 }), 'correct', {}, () => 0.99);
  assert.equal(r.mood, false);
  assert.ok(!matureNames.includes(r.pose));
});

test('rewards without a promise: perfect session, chapter', () => {
  const ok = grant({ tier: 2 });
  const r = react(ok, 'session-done', { total: 20, misses: 0 }, () => 0.99);
  assert.equal(r.special, 'pinup_cleavage');
  assert.ok(inLines(MOOD_LINES.reward, r.line));
  assert.equal(r.gain, 15);
  assert.equal(react(ok, 'session-done', { total: 19, misses: 0 }, () => 0.99).special, null);
  assert.equal(react(ok, 'session-done', { total: 20, misses: 1 }, () => 0.99).special, null);
  assert.equal(react({ ...ok, mature: false }, 'session-done', { total: 20, misses: 0 }, () => 0.99).special, null);
  assert.equal(react({ ...ok, tier: 1 }, 'session-done', { total: 20, misses: 0 }, () => 0.99).special, null);
  assert.ok(react(ok, 'chapter-learned', {}, () => 0.99).special);
  assert.equal(react(ok, 'correct', {}, () => 0.99).special, null);
});

test('chat-reply resolves the tag, has no line, clamps ms', () => {
  const c = ctx({ tier: 2 });
  assert.equal(react(grant({ tier: 1 }), 'chat-reply', { tag: 'teacher_wink', length: 5 }, () => 0.99).pose, 'talking');
  const r = react(c, 'chat-reply', { tag: 'surprised', length: 10000 }, () => 0.99);
  assert.deepEqual([r.pose, r.ms, r.line], ['surprised', 9000, null]);
  assert.equal(react(c, 'chat-reply', { tag: 'surprised', length: 100 }, () => 0.99).ms, 6600);
});

test('ambient and card are quiet', () => {
  const a = react(ctx(), 'ambient', {}, () => 0.99);
  assert.deepEqual([a.priority, a.line, a.ms], [0, null, 4000]);
  const k = react(ctx(), 'card');
  assert.deepEqual([k.pose, k.line, k.ms, k.priority], ['idle', null, 0, 0]);
});

test('streak milestone', () => {
  const r = react(ctx({ streak: 5 }), 'correct', {}, () => 0.5);
  assert.ok(['cheering', 'laughing', 'surprised'].includes(r.pose));
  assert.deepEqual([r.gain, r.pop], [3, true]);
  assert.equal(react(ctx({ streak: 4 }), 'correct').gain, 1);
});

test('game-end', () => {
  assert.equal(react(ctx(), 'game-end', { score: 5, newBest: true }).gain, 8);
  assert.equal(react(ctx(), 'game-end', { score: 5 }).gain, 2);
  for (const p of draws(50, (r) => react(ctx(), 'game-end', { score: 0 }, r).pose)) assert.ok(['disappointed', 'confused', 'embarrassed'].includes(p));
});

test('situation lines are complete and placeholders match across languages', () => {
  const ph = (t) => (t.match(/\{\w+\}/g) ?? []).sort().join();
  for (const [k, d] of Object.entries(EVENT_LINES)) for (const l of [...d.low, ...d.high]) {
    assert.ok(l.ja && l.zh && l.en, k);
    assert.ok(ph(l.ja) === ph(l.zh) && ph(l.zh) === ph(l.en), `${k}: ${l.en}`);
  }
  assert.equal(MOOD_LINES.start.length, 5);
  assert.ok(MOOD_LINES.start.some((l) => l.en === 'You have been doing so well. …Let me reward you.'));
});

test('greet follows the hour', () => {
  assert.ok(inLines(EVENT_LINES.morning.low, react(ctx(), 'greet', { hour: 7 }, () => 0).line));
  assert.ok(inLines(EVENT_LINES.night.high, react(ctx({ tier: 3 }), 'greet', { hour: 23 }, () => 0).line));
  for (const h of [undefined, 24, -1, 7.5, '7']) assert.ok(inLines(LINES.talking.low, react(ctx(), 'greet', { hour: h }, () => 0).line), String(h));
});

test('situation lines carry the live numbers', () => {
  const s = react(ctx({ streak: 5 }), 'correct', {}, () => 0).line;
  assert.ok([s.ja, s.zh, s.en].every((t) => t.includes('5') && !t.includes('{')));
  const b = react(ctx(), 'game-end', { score: 120, newBest: true }, () => 0).line;
  assert.ok([b.ja, b.zh, b.en].every((t) => t.includes('120')));
  for (const l of draws(100, (r) => react(ctx(), 'session-done', { total: 12, misses: 3 }, r).line)) {
    assert.ok(!l.en.includes('{') && (!/cards/.test(l.en) || [l.ja, l.zh, l.en].every((t) => t.includes('12'))));
  }
  assert.ok(EVENT_LINES.streak.low[0].en.includes('{n}')); // tables stay untouched
});

test('no placeholder ever leaks', () => {
  const evs = ['greet', 'card', 'ambient', 'idle-long', 'correct', 'wrong', 'session-done', 'chapter-learned', 'chat-sending', 'chat-reply', 'chat-error', 'game-end'];
  const r = mulberry32(3);
  for (let i = 0; i < 300; i++) {
    const c = ctx({ tier: Math.floor(r() * 5), mature: r() < 0.5, mood: r() < 0.4, streak: [0, 1, 5, 10][Math.floor(r() * 4)], missRun: Math.floor(r() * 5), comeback: r() < 0.3 });
    const d = { hour: Math.floor(r() * 24), total: Math.floor(r() * 40), misses: Math.floor(r() * 3), score: Math.floor(r() * 3) * 50, newBest: r() < 0.5, length: 50, tag: 'happy' };
    const ev = evs[Math.floor(r() * evs.length)];
    const l = react(c, ev, d, r).line;
    if (l) assert.ok(![l.ja, l.zh, l.en].some((t) => t.includes('{')), `${ev}: ${l.en}`);
  }
});

test('react does not mutate inputs', () => {
  const c = Object.freeze(grant({ tier: 3, mood: true })), d = Object.freeze({ total: 20, misses: 0 });
  react(c, 'session-done', d, () => 0);
  react(Object.freeze(grant({ tier: 3 })), 'correct', Object.freeze({}), () => 0);
});

test('allowedTags', () => {
  assert.deepEqual(allowedTags(ctx({ tier: 4 })), POSES);
  assert.ok(allowedTags(ctx({ tier: 1, mature: true })).includes('teacher_stand'));
  assert.ok(!allowedTags(ctx({ tier: 1, mature: true })).includes('teacher_wink'));
});

test('parseTag', () => {
  const a = allowedTags(ctx());
  assert.deepEqual(parseTag('[happy] よくできました！', a), { tag: 'happy', text: 'よくできました！' });
  assert.deepEqual(parseTag('[HAPPY] hi', a), { tag: 'happy', text: 'hi' });
  assert.deepEqual(parseTag('[smile] hi', a), { tag: null, text: 'hi' });
  assert.deepEqual(parseTag('hello', a), { tag: null, text: 'hello' });
  assert.deepEqual(parseTag('[1] text', a), { tag: null, text: '[1] text' });
  assert.deepEqual(parseTag('[two words] text', a), { tag: null, text: '[two words] text' });
  assert.deepEqual(parseTag('  \n [thinking]   hm', a), { tag: 'thinking', text: 'hm' });
});
