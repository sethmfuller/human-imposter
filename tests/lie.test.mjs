import test from 'node:test';
import assert from 'node:assert/strict';
import { Lie, strain, CELL } from '../dist/world/lie.js';

const land = (seed = 79091, whole = []) => {
  const L = new Lie();
  L.lay(seed, whole);
  return L;
};

test('bends: the same seed gives the same streets, another seed gives others', () => {
  assert.deepEqual(land(5).node(3, -4), land(5).node(3, -4));
  assert.notDeepEqual(land(5).node(3, -4), land(6).node(3, -4));
});
test('bends: every place has its drawing, and every drawing its place', () => {
  for (const seed of [1, 7, 79091]) {
    const L = land(seed);
    for (let i = 0; i < 300; i++) {
      const x = ((i * 73.7) % 1500) - 750,
        z = ((i * 41.3) % 1500) - 750,
        [u, v] = L.at(x, z),
        [a, b] = L.back(u, v);
      assert.ok(Math.hypot(a - x, b - z) < 0.05);
    }
  }
});
test('bends: no block is squeezed or leant too much, and most streets do bend', () => {
  for (const seed of [1, 7, 99, 12345, 79091]) {
    const L = land(seed, [
      [-3, 4, 3, 10],
      [3, -1, 4, 0],
    ]);
    assert.ok(strain(L, 14) < 0.55, 'seed ' + seed);
    let bent = 0,
      n = 0;
    for (let i = -9; i < 9; i++)
      for (let k = -9; k < 9; k++) {
        const a = L.node(i, k),
          b = L.node(i, k + 1);
        n++;
        if (Math.abs(b[0] - a[0]) / CELL > 0.03) bent++;
      }
    assert.ok(bent / n > 0.45, 'bent ' + bent / n);
  }
});
test('bends: neighbours meet at their streets, whichever block is asked', () => {
  const L = land();
  for (let k = -5; k < 5; k++)
    for (const t of [-20, 3, 26]) {
      const e = 1e-6,
        x = (k + 0.5) * CELL,
        a = L.at(x - e, t),
        b = L.at(x + e, t);
      assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-4);
    }
});
test('bends: what is one piece stays straight from end to end', () => {
  const L = land(7, [[3, -1, 4, 0]]),
    at = (t) => L.at(2.5 * CELL + t * 2 * CELL, -20),
    a = at(0),
    b = at(1),
    m = at(0.37);
  assert.ok(Math.hypot(a[0] + (b[0] - a[0]) * 0.37 - m[0], a[1] + (b[1] - a[1]) * 0.37 - m[1]) < 1e-6);
});
test('bends: a line of sight ends where the picture says', () => {
  const L = land(),
    o = { x: -81, y: 1.7, z: 20 },
    d = { x: 0.1, y: 0, z: -Math.sqrt(0.99) },
    P = L.ray(o, d, 120),
    [u, v] = L.look(o.x, o.z, d.x, d.z),
    S = L.at(o.x, o.z);
  for (const [x, , z, t] of P) {
    const q = L.at(x, z);
    assert.ok(Math.hypot(S[0] + u * t - q[0], S[1] + v * t - q[1]) < 0.05);
  }
  L.k = 0;
  assert.deepEqual(L.shift(40, 50), [0, 0]);
});
test('bends: turning keeps to the street', () => {
  const L = land(),
    a = L.turn(-81, -20),
    q = L.look(-81, -20, 0, -1);
  assert.ok(Math.abs(Math.sin(a) + q[0]) < 1e-9 && Math.abs(Math.cos(a) + q[1]) < 1e-9);
});
