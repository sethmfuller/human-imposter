// Bodies that fall by their own weight.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Ragdoll, COUNT, THICK, blow } from '../dist/people/ragdoll.js';
const rand = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
// Somebody standing at 0,0 who looks along +z: their left is +x.
const STAND = [
  [0, 0.92, 0],
  [0, 1.385, 0],
  [0, 1.59, 0],
  [0.186, 1.385, 0],
  [0.2, 1.11, 0],
  [0.21, 0.87, 0.02],
  [-0.186, 1.385, 0],
  [-0.2, 1.11, 0],
  [-0.21, 0.87, 0.02],
  [0.086, 0.9, 0],
  [0.09, 0.46, 0.01],
  [0.09, 0.05, 0],
  [-0.086, 0.9, 0],
  [-0.09, 0.46, 0.01],
  [-0.09, 0.05, 0],
];
const FLAT = { ground: () => 0, solid: () => false };
const fall = (o, W = FLAT, s = 1, T = 8) => {
    const R = new Ragdoll(o, W);
    STAND.forEach((p, i) => R.p.set(p, i * 3));
    R.begin(0, 0, rand(s));
    for (let i = 0; i < T * 60; i++) R.update(1 / 60);
    return R;
  },
  at = (R, i) => [...R.p.slice(i * 3, i * 3 + 3)];
const KINDS = [
  ['punch', 1],
  ['shot', 1.6],
  ['head', 1.6],
  ['car', 2],
  ['car', 4.5],
  ['blast', 4],
  ['drop', 0],
];
test('everybody ends up on the ground, in one piece, and lies still', () => {
  for (const [how, force] of KINDS)
    for (let s = 0; s < 12; s++) {
      const R = fall({ dx: Math.sin(s), dz: Math.cos(s), how, force }, FLAT, s);
      assert.ok(R.asleep, how);
      for (const [a, b, l] of R.rods)
        assert.ok(Math.abs(R.dist(a, b) - l) < l * 0.12 + 0.01, `${how} ${s}: ${a}-${b} ${R.dist(a, b)} ${l}`);
      for (let i = 0; i < COUNT; i++) {
        const y = at(R, i)[1];
        assert.ok(y >= THICK[i] - 0.01 && y < 0.62, `${how} ${s}: point ${i} at ${y}`);
      }
      assert.ok(at(R, 2)[1] < 0.35, how + ' head ' + at(R, 2)[1]);
      assert.ok(at(R, 0)[1] < 0.36, how + ' hips ' + at(R, 0)[1]);
    }
});
test('they fall away from the blow, a car throws them farther than a fist, and no two falls are alike', () => {
  const far = (o) => {
    let n = 0;
    for (let s = 0; s < 10; s++) n += at(fall({ dx: 0, dz: -1, ...o }, FLAT, s), 2)[2];
    return n / 10;
  };
  const p = far({ how: 'punch', force: 1 }),
    c = far({ how: 'car', force: 3.5 }),
    b = far({ how: 'blast', force: 4 });
  assert.ok(p < -0.5 && p > -2.6, p);
  assert.ok(c < p - 1 && c > -12, c);
  assert.ok(b < p - 1 && b > -12, b);
  const a = fall({ dx: 0, dz: -1, how: 'shot', force: 1.6 }, FLAT, 1),
    d = fall({ dx: 0, dz: -1, how: 'shot', force: 1.6 }, FLAT, 2);
  assert.ok([...a.p].some((v, i) => Math.abs(v - d.p[i]) > 0.1));
});
test('knees and elbows never bend the wrong way far', () => {
  for (const [how, force] of KINDS)
    for (let s = 0; s < 8; s++) {
      const R = fall({ dx: Math.sin(s * 2), dz: Math.cos(s * 2), how, force }, FLAT, s),
        Z = R.frame().Z;
      for (const [a, w] of [
        [3, -1],
        [6, -1],
        [9, 1],
        [12, 1],
      ]) {
        const A = at(R, a),
          K = at(R, a + 1),
          B = at(R, a + 2);
        const f = K.reduce((n, v, i) => n + (v - (A[i] + B[i]) / 2) * Z[i] * w, 0);
        assert.ok(f > -0.07, how + s + ' ' + a + ' ' + f);
      }
    }
});
test('nobody falls through a wall or a step', () => {
  const wall = { ground: () => 0, solid: (x, y, z, r) => z < -0.5 + r };
  for (let s = 0; s < 10; s++) {
    const R = fall({ dx: 0, dz: -1, how: 'blast', force: 4 }, wall, s);
    for (let i = 0; i < COUNT; i++) assert.ok(at(R, i)[2] > -0.62, i + ' ' + at(R, i)[2]);
  }
  const step = { ground: (x, z, y) => (z < -0.6 && y > 0.1 ? 0.4 : 0), solid: (x, y, z) => z < -0.6 && y < 0.36 };
  for (let s = 0; s < 6; s++) {
    const R = fall({ dx: 0, dz: -1, how: 'punch', force: 1 }, step, s);
    for (let i = 0; i < COUNT; i++) {
      const [, y, z] = at(R, i);
      assert.ok(y > 0, 'under it');
    }
  }
});
test('an explosion moves somebody who lies there, and they come to rest again', () => {
  const R = fall({ dx: 0, dz: -1, how: 'punch', force: 1 }),
    z = at(R, 0)[2];
  R.push(...at(R, 0), 0, 4.5, -4);
  assert.ok(!R.asleep);
  for (let i = 0; i < 600; i++) R.update(1 / 60);
  assert.ok(R.asleep && at(R, 0)[2] < z - 0.4);
  const l = R.lying();
  assert.ok([1, -1].includes(l.fall) && Number.isFinite(l.x + l.z + l.y));
});
test('the matrices are upright frames with the length they were given', () => {
  const R = fall({ dx: 1, dz: 0, how: 'shot', force: 1.6 });
  const M = () => ({ elements: new Array(16).fill(0) });
  for (const f of [
    (m) => R.root(m, 1, 1),
    (m) => R.trunk(m, 1, 1),
    (m) => R.head(m, 1, 1),
    ...[3, 6].flatMap((a) => [0, 1].map((n) => (m) => R.limb(m, a, n, -1, 1, 1))),
    ...[9, 12].flatMap((a) => [0, 1].map((n) => (m) => R.limb(m, a, n, 1, 1, 1))),
  ]) {
    const m = M();
    f(m);
    const e = m.elements,
      c = (i) => e.slice(i * 4, i * 4 + 3),
      dot = (a, b) => a.reduce((n, v, i) => n + v * b[i], 0);
    for (const i of [0, 1, 2]) assert.ok(Math.abs(dot(c(i), c(i)) - 1) < 1e-6);
    assert.ok(Math.abs(dot(c(0), c(1))) < 1e-6 && Math.abs(dot(c(1), c(2))) < 1e-6);
    const x = c(0),
      y = c(1),
      z = c(2);
    assert.ok(Math.abs(x[1] * y[2] - x[2] * y[1] - z[0]) < 1e-6);
  }
  for (let i = 0; i < COUNT; i++) assert.equal(blow('punch', i).length, 2);
});
