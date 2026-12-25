// Small things that happen in the street.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SCENES, NAMES, NEWS, PAY, CALM, fitting, next, deal, directions } from '../dist/people/scenes.js';
test('every case can go well, oddly and badly', () => {
  for (const k of NAMES)
    for (const c of SCENES[k].cases || []) {
      assert.deepEqual(c.ways.map((w) => w[1]).sort(), ['bad', 'good', 'odd'], k);
      assert.ok(c.ask);
      assert.ok(k !== 'breakdown' || c.clue);
      for (const w of c.ways) assert.ok(w[0].length < 72 && w[2], w[0]);
    }
});
test('everybody has room to stand, and looks at somebody', () => {
  for (const k of NAMES) {
    const L = SCENES[k].cast;
    assert.ok(PAY[k], k);
    L.forEach((a, i) => {
      assert.ok(Math.hypot(a[2] - a[0], a[3] - a[1]) > 0.5);
      L.forEach((b, j) => {
        if (j > i) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.75, k + ' ' + i + j);
      });
    });
    assert.ok((SCENES[k].speaker || 0) < Math.max(1, L.length));
  }
});
test('something fits at every hour of the day, never twice in a row', () => {
  for (let h = 8; h < 20; h++)
    for (const wet of [true, false]) {
      let last = null;
      for (let i = 0; i < 60; i++) {
        const k = next(last, h, wet);
        assert.ok(k && k !== last && fitting(k, h, wet));
        last = k;
      }
    }
  assert.equal(next(null, 3, false), null);
  assert.equal(fitting('musician', 12, true), false);
  assert.ok(CALM.odd > CALM.good && CALM.bad < 0);
  for (const k in NEWS) assert.ok(SCENES[k]);
});
test('one way is right, and the wrong one is not nearly right', () => {
  for (let a = 0; a < 6.28; a += 0.1) {
    const L = directions(Math.sin(a) * 100, -Math.cos(a) * 100);
    assert.deepEqual(L.map((w) => w[1]).sort(), ['bad', 'good', 'odd']);
    const g = L.find((w) => w[1] === 'good')[0],
      b = L.find((w) => w[1] === 'bad')[0].match(/: (\S+)\./)[1];
    assert.ok(!g.includes(b), g + ' ' + b);
  }
  assert.match(directions(0, -9).find((w) => w[1] === 'good')[0], /north\./);
  assert.equal(deal([1, 2, 3]).length, 3);
});
