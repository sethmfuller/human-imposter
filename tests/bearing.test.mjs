// How people carry themselves between two poses.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Bearing, manner, turning, heading, foot, lifted, weight } from '../dist/people/bearing.js';
import { J, N, walk } from '../dist/people/poses.js';
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b),
  W = { x: 0, z: 0, y: 0, yaw: 0, moving: false, stand: true, rest: true, free: true, phase: 0, t: 0, scale: 1 };
test('a foot is lifted by exactly as much as the step is high', () => {
  for (const [P, K] of [
    [0, 0.02],
    [0.4, 0.1],
    [-0.35, 0.5],
  ])
    for (const h of [0, 0.1, 0.19, 0.3]) {
      const a = foot(P, K),
        [p, k] = lifted(P, K, h),
        b = foot(p, k);
      near(a[0], b[0]);
      near(a[1] - h, b[1]);
      assert.ok(k >= 0);
    }
});
test('nobody spins like a door, and whoever turns round gets going slowly', () => {
  near(turning(0, 3, 0.1), 0.36);
  near(turning(3, -3, 0.1, 5), 3 + 0.283 * 0.5, 0.01);
  assert.equal(heading(0.3), 1);
  assert.ok(heading(3) < 0.3);
});
test('the weight changes from one leg to the other', () => {
  const m = manner(7),
    seen = new Set();
  for (let t = 0; t < 60; t += 0.1) {
    const w = weight(t, m);
    assert.ok(Math.abs(w) <= 1);
    seen.add(Math.sign(w));
  }
  assert.ok(seen.has(1) && seen.has(-1));
  assert.deepEqual(manner(7), m);
  assert.notDeepEqual(manner(8), m);
});
test('they lean into a corner, and stand up straight after it', () => {
  const b = new Bearing(3);
  let x = 0,
    z = 0,
    yaw = 0;
  const go = (spin, n) => {
    for (let i = 0; i < n; i++) {
      yaw += spin / 60;
      x += (Math.sin(yaw) * 3) / 60;
      z += (Math.cos(yaw) * 3) / 60;
      b.tick(new Array(N).fill(0), { ...W, x, z, yaw, moving: true, stand: false }, 1 / 60);
    }
  };
  go(0, 30);
  near(b.roll, 0, 0.02);
  go(1.5, 40);
  assert.ok(b.roll < -0.08);
  go(0, 90);
  near(b.roll, 0, 0.02);
});
test('on the spot the feet step while turning, and rest otherwise', () => {
  const b = new Bearing(3);
  let most = 0;
  b.tick(new Array(N).fill(0), W, 1 / 60);
  for (let i = 1; i < 60; i++) {
    const o = new Array(N).fill(0);
    b.tick(o, { ...W, yaw: i * 0.04, t: i / 60 }, 1 / 60);
    most = Math.max(most, o[J.lK], o[J.rK]);
  }
  assert.ok(most > 0.3);
});
test('feet stand on the steps under them, and the hips come down', () => {
  const b = new Bearing(3),
    ground = (x) => (x > 0 ? 0.19 : 0);
  let o;
  for (let i = 0; i < 90; i++) {
    o = new Array(N).fill(0);
    b.tick(o, { ...W, y: 0.19, rest: false, ground }, 1 / 60);
  }
  near(b.h[0], 0);
  near(b.h[1], -0.19);
  near(o[J.drop], -0.19);
  assert.ok(o[J.lK] > 0.8 && o[J.rK] < 0.05);
});
test('somebody who appears elsewhere does not lurch there', () => {
  const b = new Bearing(3);
  b.tick(new Array(N).fill(0), W, 1 / 60);
  const o = new Array(N).fill(0);
  b.tick(o, { ...W, x: 50 }, 1 / 60);
  assert.equal(b.v, 0);
  assert.equal(o[J.lean], 0);
  walk(o, 1, 0.4);
});
