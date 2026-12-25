import test from 'node:test';
import assert from 'node:assert/strict';
import { Slope, GRADE, climb, deep, walls } from '../dist/world/slope.js';
import { CELL, valleyRow, stationBlock } from '../dist/world/ground.js';
import { Lie } from '../dist/world/lie.js';
const FLAT = [
    [-3, 4, 3, 10],
    [3, -1, 4, 0],
  ],
  house = (i, k) => [
    { x: i * CELL - 9, z: k * CELL - 2, w: 15, d: 26 },
    { x: i * CELL + 9, z: k * CELL + 1, w: 17, d: 22 },
  ],
  land = (seed = 7) => {
    const S = new Slope();
    S.lay(seed, FLAT, house);
    return S;
  };
test('hills: the same seed gives the same hills, and some are worth climbing', () => {
  assert.equal(land(5).node(-8, 7), land(5).node(-8, 7));
  for (const s of [1, 5, 6, 79091]) {
    const S = land(s);
    let lo = 0,
      hi = 0,
      n = 0,
      up = 0;
    for (let i = -20; i < 20; i++)
      for (let k = -20; k < 20; k++) {
        const h = S.node(i, k);
        lo = Math.min(lo, h);
        hi = Math.max(hi, h);
        n++;
        if (Math.abs(h - S.node(i + 1, k)) > 0.8) up++;
      }
    assert.ok(hi - lo > 6, 'from ' + lo + ' to ' + hi);
    assert.ok(up / n > 0.15, 'streets that climb: ' + up / n);
  }
});
test('hills: no street is too steep', () => {
  for (const s of [1, 2, 5, 6, 79091]) {
    const S = land(s);
    for (let i = -20; i < 20; i++)
      for (let k = -20; k < 20; k++)
        for (const o of [S.node(i + 1, k), S.node(i, k + 1)]) assert.ok(Math.abs(S.node(i, k) - o) / 42 < 0.095);
  }
});
test('hills: river valleys, subway squares and what was built by hand stay level', () => {
  const S = land();
  for (let i = -20; i < 20; i++)
    for (let k = -20; k < 20; k++)
      if (valleyRow(k) || stationBlock(i, k) || FLAT.some(([a, b, c, d]) => i >= a && i <= c && k >= b && k <= d))
        for (const [x, z] of [
          [0, 0],
          [20, -25],
          [-26, 26],
        ])
          assert.equal(S.up(i * CELL + x, k * CELL + z), 0);
});
test('hills: streets are level across a crossing and climb evenly in between', () => {
  assert.equal(climb(0.1), 0);
  assert.equal(climb(0.5), 0.5);
  assert.equal(climb(0.95), 1);
  const S = land(),
    x = (-8 + 0.5) * CELL,
    z = (7 + 0.5) * CELL;
  assert.ok(Math.abs(S.land(x - 5, z) - S.land(x + 5, z + 3)) < 1e-9);
  assert.ok(Math.abs(S.grade(x, z + 20, 0, 1) - (S.node(-7, 9) - S.node(-7, 8)) / 42) < 1e-6);
});
test('hills: a house stands level, inside and out, and level with the street at its door', () => {
  const S = land();
  let steps = 0;
  for (let i = -9; i < -4; i++)
    for (let k = 5; k < 11; k++)
      for (const b of house(i, k)) {
        const h = S.up(b.x, b.z);
        for (const [u, v] of [
          [-1, -1],
          [1, -1],
          [0, 0],
          [1, 1],
          [-1, 1],
        ])
          assert.ok(Math.abs(S.up(b.x + (u * b.w) / 2, b.z + (v * b.d) / 2) - h) < 0.004);
        assert.ok(Math.abs(S.up(b.x, b.z + b.d / 2 + 3.4) - h) < 0.12);
        if (
          walls(
            S,
            S.terraces(i, k).find((t) => Math.abs((t.x0 + t.x1) / 2 - b.x) < 1),
          ).length
        )
          steps++;
      }
  assert.ok(steps > 20);
});
test('hills: neighbours meet at their streets', () => {
  const S = land();
  for (let k = 4; k < 9; k++)
    for (const t of [-20, 3, 26])
      assert.ok(Math.abs(S.up(-6.5 * CELL - 1e-6, k * CELL + t) - S.up(-6.5 * CELL + 1e-6, k * CELL + t)) < 1e-4);
});
test('hills: under the streets everything is level', () => {
  assert.equal(deep(-1), 0);
  assert.equal(deep(0), 1);
  const S = land();
  assert.equal(S.up(-400, 400, -6), 0);
});
test('hills: heights can be worked out both ways, and a line of sight meets the slope', () => {
  const L = new Lie();
  L.lay(7, FLAT, FLAT, house);
  for (const y of [0, 0.2, 3, 20])
    for (const [x, z] of [
      [-400, 400],
      [-430, 372],
      [300, 400],
    ])
      assert.ok(Math.abs(L.under(x, z, y + L.up(x, z, y)) - y) < 1e-6, y + '');
  const o = { x: -405, y: 14, z: 430 },
    q = L.meet(o, { x: 0.3, y: -0.4, z: -Math.sqrt(0.75) }, 200, () => 0);
  assert.ok(q);
  assert.ok(
    Math.abs(
      (Math.hypot(...['x', 'z'].map((k, i) => L.at(q.x, q.z)[i] - L.at(o.x, o.z)[i])) * 0.4) / Math.sqrt(0.84) -
        (14 + L.up(o.x, o.z) - L.up(q.x, q.z)),
    ) < 0.2,
  );
});
