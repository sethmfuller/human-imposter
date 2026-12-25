import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEALS,
  SNACKS,
  TRAITS,
  SET,
  DAILY,
  tidy,
  breath,
  winded,
  steady,
  mends,
  reach,
  swing,
  beat,
  gain,
  effort,
  wakeAt,
  traitOf,
} from '../dist/player/vigor.js';
import { ITEMS, USES } from '../dist/buildings/purposes.js';
test('nobody is worse off for not eating, sleeping or training', () => {
  assert.equal(steady(0, false, 1), 1);
  assert.equal(mends(false, false), 1);
  assert.equal(reach(0), 1);
  assert.ok(breath(0, false) >= 25 && winded(true) > 0.8 && winded(false) === 1);
  assert.ok(steady(1, true) < 0.6 && mends(true, true) > 1.8 && reach(1) === 1.25 && breath(1, true) > 80);
  assert.ok(steady(0, false, 0) <= 1.5);
});
test('a set is worth most to beginners, and a few a day are enough', () => {
  assert.ok(gain(0, 1, 0) > gain(0.8, 1, 0) && gain(0.8, 1, 0) > 0);
  assert.equal(gain(0, 1, DAILY), 0);
  assert.equal(gain(0, 0, 0), 0);
  let v = 0,
    days = 0;
  while (v < 0.95 && days < 200) {
    for (let i = 0; i < DAILY; i++) v += gain(v, 0.8, i);
    days++;
  }
  assert.ok(days >= 9 && days < 40, days + ' days');
  assert.equal(effort(0.5, 1000), 0);
  assert.ok(effort(0, 1000) > 0 && effort(0, 1000) < 0.03);
});
test('the bar reaches the green in every repetition, and slowly enough', () => {
  for (let n = 0; n < SET; n++) {
    let good = 0,
      at = 0;
    for (let t = 0; t < 4; t += 0.01) {
      const x = swing(t, n);
      assert.ok(x >= 0 && x <= 1);
      if (beat(x) === 1) {
        good += 0.01;
        at ||= t;
      }
    }
    assert.ok(good > 0.3, n + ': ' + good);
    assert.ok(at > 0.6 && at < 1.4);
  }
  assert.equal(beat(0.3), 0);
  assert.equal(beat(0.6), 0.5);
});
test('people sleep until seven, and nap by day', () => {
  assert.equal(wakeAt(23), 8);
  assert.equal(wakeAt(3), 4);
  assert.equal(wakeAt(19), 12);
  assert.equal(wakeAt(12), 3);
  assert.equal(wakeAt(6), 3);
});
test('what is eaten and trained on exists', () => {
  for (const u of Object.keys(MEALS)) assert.ok(USES[u], u);
  const names = Object.values(ITEMS).map((i) => i[0]);
  for (const n of Object.keys(SNACKS)) if (n !== 'Food cart') assert.ok(names.includes(n), n);
  for (const T of Object.values(TRAITS))
    for (const a of T.on)
      assert.ok(
        Object.values(ITEMS).some((i) => String(i[4]).includes("spot('" + a + "'")),
        a,
      );
  assert.equal(traitOf('curl'), 'strength');
  assert.equal(traitOf('stand'), null);
});
test('a broken save is mended', () => {
  assert.deepEqual(tidy(null), tidy({ stamina: 'x', done: 3 }));
  assert.equal(tidy({ strength: 9 }).strength, 1);
});
