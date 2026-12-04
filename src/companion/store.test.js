// Run: node --test src/companion/store.test.js
import { mock, test } from 'node:test';
import assert from 'node:assert/strict';
import { MATURE, MOOD_REST } from './logic.js';
import { LANGS, configure, dismissPopup, emit, peek, setLang } from './store.js';

mock.timers.enable({ apis: ['setTimeout'] });
let n = 0; // a new owner per call, so configure takes the affection given
const on = (o = {}) => configure({ enabled: true, persona: true, mature: false, affection: 0, owner: `u${++n}`, ...o });
const off = () => configure({ enabled: false, persona: false, mature: false, affection: 0, owner: `u${++n}` });

test('language: Japanese by default (no localStorage in Node), setLang switches it', () => {
  assert.deepEqual(LANGS, ['en', 'ja', 'zh']);
  assert.equal(peek().lang, 'ja');
  setLang('zh');
  assert.equal(peek().lang, 'zh');
  setLang('ja');
});

test('a reaction shows, settles to idle, then an ambient shift follows', () => {
  off(); on();
  emit('correct');
  assert.notEqual(peek().pose, 'idle');
  mock.timers.tick(7000); // the longest a "correct" reaction lasts
  assert.deepEqual([peek().pose, peek().line, peek().popup], ['idle', null, false]);
  let t = 0;
  while (peek().pose === 'idle' && t < 35000) { mock.timers.tick(500); t += 500; }
  assert.ok(t >= 15000 && peek().pose !== 'idle', `ambient shift after ${t} ms`);
  off();
});

// react() draws with Math.random: pinned to 0 she switches into a mature pose and starts her mood on the first
// correct answer at tier 2 (SWITCH_P > 0, a tier-2 reward exists).
test('mood: she rests in MOOD_REST between reactions; disabling clears it all', (t) => {
  t.mock.method(Math, 'random', () => 0);
  off(); on({ mature: true, affection: 300 });
  emit('correct');
  assert.equal(peek().mood, true);
  assert.equal(peek().popup, true);
  assert.ok(MATURE.some((m) => m.pose === peek().pose), peek().pose);
  const { line, pose } = peek(); dismissPopup(); assert.deepEqual([peek().popup, peek().line, peek().pose], [false, line, pose]); // a tap hides only the cut-in
  mock.timers.tick(6500); // a mood start lasts 6.5 s
  assert.deepEqual([peek().pose, peek().line, peek().popup, peek().mood], [MOOD_REST, null, false, true]);

  emit('chapter-learned'); // the lesson's end keeps the promise: a reward with its line, mood over
  assert.ok(peek().special && peek().specialLine?.en, 'reward and its line');
  assert.equal(peek().mood, false);

  off();
  const s = peek();
  assert.deepEqual([s.pose, s.line, s.popup, s.mood, s.special, s.specialLine], ['idle', null, false, false, null, null]);
});

test('opting out of 18+ drops the mood and a pending reward', (t) => {
  t.mock.method(Math, 'random', () => 0);
  off(); on({ mature: true, affection: 300 });
  emit('correct');
  assert.equal(peek().mood, true);
  on({ mature: false, affection: 300 });
  assert.equal(peek().mood, false);
  on({ mature: true, affection: 300 });
  emit('chapter-learned');
  assert.ok(peek().special);
  on({ mature: false, affection: 300 });
  assert.deepEqual([peek().special, peek().specialLine], [null, null]);
  off();
});
