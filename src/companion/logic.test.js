// Run: node --test src/companion/logic.test.js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LINES, MATURE, POSES, addAffection, allowedTags, parseTag, react, tierOf, tierProgress } from './logic.js';

const ctx = (o = {}) => ({ tier: 0, mature: false, streak: 0, missRun: 0, ...o });
const matureNames = MATURE.map((m) => m.pose);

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

test('wrong: low tiers angry only on a miss run, high tiers stay encouraging', () => {
  assert.equal(react(ctx({ missRun: 3 }), 'wrong').pose, 'angry');
  assert.equal(react(ctx({ missRun: 1 }), 'wrong').pose, 'disappointed');
  for (const r of [0, 0.3, 0.6, 0.99]) {
    const p = react(ctx({ tier: 3, missRun: 5 }), 'wrong', {}, () => r).pose;
    assert.ok(['embarrassed', 'thinking'].includes(p));
  }
});

test('mature is gated by grant and tier', () => {
  assert.ok(!matureNames.includes(react(ctx({ tier: 4 }), 'correct', {}, () => 0).pose));
  assert.ok(!matureNames.includes(react(ctx({ mature: true }), 'correct', {}, () => 0).pose));
});

test('spontaneous mature switch picks an unlocked pose', () => {
  const r = react(ctx({ tier: 2, mature: true, streak: 1 }), 'correct', {}, () => 0);
  const m = MATURE.find((x) => x.pose === r.pose);
  assert.ok(m && m.tier <= 2);
  assert.equal(r.priority, 2);
});

test('mature switch works at the tier-1 boundary', () => {
  const m = MATURE.find((x) => x.pose === react(ctx({ tier: 1, mature: true }), 'correct', {}, () => 0).pose);
  assert.equal(m?.tier, 1);
});

test('locked-out user cannot get a mature tag via chat', () => {
  assert.equal(react(ctx({ tier: 4 }), 'chat-reply', { tag: 'teacher_sultry', length: 5 }, () => 0.99).pose, 'talking');
});

test('never mature on wrong', () => {
  assert.ok(!matureNames.includes(react(ctx({ tier: 4, mature: true }), 'wrong', {}, () => 0).pose));
});

test('streak milestone cheers and gains 3', () => {
  const r = react(ctx({ streak: 5 }), 'correct');
  assert.equal(r.pose, 'cheering');
  assert.equal(r.gain, 3);
  assert.equal(react(ctx({ streak: 4 }), 'correct').gain, 1);
});

test('special needs a perfect session (or chapter), grant and tier 2', () => {
  const ok = ctx({ tier: 2, mature: true });
  assert.equal(react(ok, 'session-done', { total: 20, misses: 0 }, () => 0.99).special, 'pinup_cleavage');
  assert.equal(react(ok, 'session-done', { total: 20, misses: 0 }, () => 0.99).gain, 15);
  assert.equal(react(ok, 'session-done', { total: 19, misses: 0 }).special, null);
  assert.equal(react(ok, 'session-done', { total: 20, misses: 1 }).special, null);
  assert.equal(react({ ...ok, mature: false }, 'session-done', { total: 20, misses: 0 }).special, null);
  assert.equal(react({ ...ok, tier: 1 }, 'session-done', { total: 20, misses: 0 }).special, null);
  assert.equal(react(ok, 'chapter-learned', {}, () => 0.99).special, 'pinup_cleavage');
  assert.equal(react(ok, 'correct').special, null);
});

test('chat-reply resolves the tag, has no line, clamps ms', () => {
  const c = ctx({ tier: 2, mature: true });
  assert.equal(react(c, 'chat-reply', { tag: 'teacher_sultry', length: 10 }, () => 0.99).pose, 'talking');
  const r = react(c, 'chat-reply', { tag: 'surprised', length: 10000 }, () => 0.99);
  assert.equal(r.pose, 'surprised');
  assert.equal(r.ms, 9000);
  assert.equal(r.line, null);
  assert.equal(react(c, 'chat-reply', { tag: 'surprised', length: 100 }, () => 0.99).ms, 6600);
});

test('game-end and idle', () => {
  assert.equal(react(ctx(), 'game-end', { score: 5, newBest: true }).gain, 8);
  assert.equal(react(ctx(), 'game-end', { score: 0 }).pose, 'disappointed');
  const i = react(ctx(), 'card');
  assert.deepEqual([i.pose, i.line, i.ms, i.priority], ['idle', null, 0, 0]);
});

test('react does not mutate inputs', () => {
  const c = Object.freeze(ctx({ tier: 3, mature: true })), d = Object.freeze({ total: 20, misses: 0 });
  react(c, 'session-done', d, () => 0);
});

test('every non-idle pose has low and high lines', () => {
  for (const p of [...POSES.filter((x) => x !== 'idle'), ...matureNames]) {
    for (const k of ['low', 'high']) {
      assert.ok(LINES[p][k].length >= 2, `${p}.${k}`);
      assert.ok(LINES[p][k].every((l) => l.ja && l.en));
    }
  }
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
