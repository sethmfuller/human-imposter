// Motorbikes: speed, curves, the front wheel, falling off, and where they stand.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MOTOS,
  COLORS,
  SHARE,
  FALL,
  throttle,
  swing,
  lean,
  rear,
  leap,
  thrown,
  stands,
  motoGeometry,
} from '../dist/vehicles/moto.js';
test('each reaches its own top speed and stops again', () => {
  for (const k in MOTOS) {
    const m = MOTOS[k];
    let v = 0;
    for (let i = 0; i < 4000; i++) v = throttle(m, v, 1, false, 0.02);
    assert.ok(v > m.top * 0.97 && v <= m.top, k);
    let t = 0;
    while (v > 0 && t < 20) {
      v = throttle(m, v, 0, true, 0.02);
      t += 0.02;
    }
    assert.ok(t < 4 && v === 0, k);
    assert.ok(throttle(m, 0, -1, false, 1) >= -2);
  }
});
test('curves get wider with speed and rain, and it leans into them', () => {
  const m = MOTOS.road,
    r = (v, w) => v / swing(m, v, w);
  assert.ok(r(35) > r(20) && r(20) > r(10));
  assert.ok(r(25, 1) > r(25, 0));
  assert.ok(lean(25, swing(m, 25)) > 0.5 && lean(25, -swing(m, 25)) < -0.5 && lean(0, 1) === 0);
  assert.ok(swing(m, -1.5) < 0);
});
test('the front wheel only rises when asked, with power left', () => {
  assert.equal(rear(MOTOS.road, 10, 1, false), 0);
  assert.ok(rear(MOTOS.road, 10, 1, true) > rear(MOTOS.scooter, 8, 1, true));
  assert.equal(rear(MOTOS.road, 43, 1, true), 0);
});
test('a slope throws a fast one into the air, a kerb does not', () => {
  assert.equal(leap(20, 1.2), 0);
  assert.equal(leap(4, 5), 0);
  assert.ok(leap(20, 5) > 4 && leap(40, 99) <= 9);
});
test('falling hurts more when fast, and never at walking speed', () => {
  assert.equal(thrown(FALL - 0.1), 0);
  assert.ok(thrown(12) < thrown(30) && thrown(99) <= 70);
});
test('parked ones follow from the block, stand apart and only where there is room', () => {
  const rng = (s) => () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
  let n = 0;
  const kinds = new Set();
  for (let i = 1; i < 400; i++) {
    const free = (a, s) => a !== 1 && s > -10,
      L = stands(rng(i * 77), free);
    assert.deepEqual(L, stands(rng(i * 77), free));
    n += L.length;
    for (const q of L) {
      kinds.add(q.kind);
      assert.ok(free(q.side, q.s) && COLORS[q.kind].includes(q.color));
    }
    if (L.length > 1) assert.ok(L[0].side !== L[1].side || Math.abs(L[0].s - L[1].s) >= 2);
  }
  assert.ok(n > 150 && n < 500);
  assert.equal(kinds.size, 3);
  assert.ok(Math.abs(SHARE.reduce((a, b) => a + b[1], 0) - 1) < 1e-9);
  assert.deepEqual(
    stands(rng(5), () => false),
    [],
  );
});
test('their shapes stand on the ground and have sound numbers', () => {
  for (const k in MOTOS) {
    const g = motoGeometry(k);
    for (const n in g) {
      const p = g[n].attributes.position.array;
      assert.ok(p.length > 0 && p.every(Number.isFinite), k + ' ' + n);
    }
    g.trim.computeBoundingBox();
    assert.ok(g.trim.boundingBox.min.y > 0.05, k);
  }
});
