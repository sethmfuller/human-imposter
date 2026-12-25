// Hands that touch things.
import test from 'node:test';
import assert from 'node:assert/strict';
import { clasp, along, sip, tableOf, Hands } from '../dist/people/reach.js';
import { source } from './sources.mjs';
import { grips } from '../dist/vehicles/bike.js';
import { J, N, pose } from '../dist/people/poses.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b);
test('a hand reaches out, holds, and lets go', () => {
  assert.equal(clasp(0, 1), 0);
  assert.equal(clasp(0.5, 1), 1);
  assert.equal(clasp(1, 1), 0);
  let was = 0;
  for (let t = 0; t < 1; t += 0.01) {
    const k = clasp(t, 1);
    assert.ok(Math.abs(k - was) < 0.12);
    was = k;
  }
});
test('a hand on a railing is on top of it, beside the body', () => {
  const b = { minX: 0, maxX: 10, minZ: 4, maxZ: 4.1, maxY: 1.2 },
    q = along(b, 3, 3.7);
  near(q.x, 3);
  near(q.z, 4.05);
  near(q.d, 0.35);
  assert.equal(q.y, 1.2);
  assert.equal(along(b, -2, 4).x, 0);
});
test('the cup is at the mouth when the pose lifts it', () => {
  for (const act of ['drink', 'drinkup', 'eat', 'eatStand']) {
    let top = 0,
      at = 0,
      low = 1;
    for (let t = 0; t < 9; t += 0.02) {
      const o = new Array(N).fill(0);
      pose(o, act, t, 0);
      if (o[J.RE] > top) {
        top = o[J.RE];
        at = t;
      }
      low = Math.min(low, sip(act, t));
    }
    assert.ok(sip(act, at) > 0.95, act);
    assert.equal(low, 0);
  }
  assert.equal(sip('read', 1), 0);
});
test('tables are as high as people expect', () => {
  near(tableOf('eat', 0.46), 0.76);
  assert.equal(tableOf('tv', 0.46), 0);
});
test('the grips turn and lean with the bike', () => {
  const [l, r] = grips(null, 0, 0, 0, 0);
  near(l[0], -0.29);
  near(r[0], 0.29);
  near(l[1], 1.02);
  near(l[2], -0.3);
  const [a, b] = grips(null, 5, 0, 5, Math.PI / 2);
  near(a[0], 4.7);
  near(a[2], 5.29);
  near(b[2], 4.71);
  const [c, d] = grips('road', 0, 0, 0, 0, 0, 0.4);
  assert.ok(c[2] > d[2] || c[2] < d[2]);
  assert.ok(grips(null, 0, 0, 0, 0, 0.3)[0][0] < -0.5);
});

test('a warden who takes hold of the player still has hands', () => {
  const w = { x: 0, y: 0, z: 0, yaw: 0, seed: 0, state: 'hunt', act: 'idle', clutch: 0.2 },
    hands = new Hands();
  hands.E = { bikes: {} };
  assert.equal(hands.of(w, 0, 0.016, 1, false), null);
  // Chasing counts seconds in `clutch`; `grab` belongs to the hands, and is a place to touch or nothing.
  assert.doesNotMatch(source('infiltration.js'), /\.grab\b/);
  assert.doesNotMatch(source('life.js') + source('pursuit.js'), /\bgrab: 0/);
});
