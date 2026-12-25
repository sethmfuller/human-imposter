import test from 'node:test';
import assert from 'node:assert/strict';
import { HABITS, dread, glance, lame, slip } from '../dist/player/nerves.js';
import { J, N } from '../dist/people/poses.js';
import { Motion } from '../dist/people/gait.js';

test('fear rises with suspicion, and with every step a warden comes closer', () => {
  assert.equal(dread({}), 0);
  assert.equal(dread({ value: 8 }), 0);
  assert.ok(dread({ value: 40 }) < dread({ value: 80 }));
  assert.ok(dread({ value: 10, d: 20 }) < dread({ value: 10, d: 6 }));
  assert.ok(dread({ value: 99 }) < 1);
  assert.ok(dread({ exposed: true, d: 60 }) >= 0.5);
  assert.equal(dread({ exposed: true, d: 2 }), 1);
});
test('only the badly hurt limp', () => {
  assert.equal(lame(100), 0);
  assert.equal(lame(50), 0);
  assert.ok(lame(30) > 0.3);
  assert.equal(lame(5), 1);
});
test('the shoulder on the side of the other one goes back', () => {
  assert.equal(slip(0.4, 5), 0);
  assert.equal(slip(2, 0.5), 0);
  assert.equal(slip(0.4, -1), 0);
  assert.ok(slip(0.4, 0.6) > 0.5);
  assert.ok(slip(-0.4, 0.6) < -0.5);
});
test('glances go both ways and never jerk', () => {
  let lo = 0,
    hi = 0;
  for (let t = 0; t < 60; t += 1 / 60) {
    const v = glance(t);
    lo = Math.min(lo, v);
    hi = Math.max(hi, v);
    assert.ok(Math.abs(glance(t + 1 / 60) - v) < 0.2);
  }
  assert.ok(lo < -0.5 && hi > 0.5);
});
test('habits only move joints that exist', () => {
  for (const [n, h] of Object.entries(HABITS))
    for (let k = 0; k <= 1; k += 0.1)
      for (const [j, v] of Object.entries(h.at(k, k * h.long))) assert.ok(j in J && Number.isFinite(v), n + ': ' + j);
});
test('the mood shows in the body and leaves everybody else alone', () => {
  const at = (mood, v = 0) => {
    const m = new Motion(3);
    let z = 0;
    for (let i = 0; i < 150; i++) {
      z += v / 60;
      m.tick({ x: 0, y: 0, z, yaw: 0, vx: 0, vz: v, vy: 0, grounded: true, phase: i / 60, t: i / 60, mood }, 1 / 60);
    }
    return m;
  };
  const calm = at(null),
    none = { fear: 0, tired: 0, limp: 0, rain: 0, slip: 0, trip: 0, lurch: 0, plunge: 0, glance: 0 };
  assert.deepEqual([...at(none).c], [...calm.c]);
  const tired = at({ ...none, tired: 1 }),
    fear = at({ ...none, fear: 1 }),
    all = at({ fear: 1, tired: 1, limp: 1, rain: 1, slip: 1, trip: 1, lurch: 1, plunge: 1, glance: 1, lungs: 2 }, 4);
  assert.ok(tired.c[J.lean] > calm.c[J.lean] + 0.5, 'bent over');
  assert.ok(tired.pelvis.y < calm.pelvis.y - 0.08);
  assert.ok(fear.shrug > calm.shrug + 0.05, 'shoulders up');
  assert.equal(all.c.length, N);
  assert.ok([...all.c, ...all.feet.flatMap((f) => [f.x, f.y, f.z, f.a])].every(Number.isFinite));
});
