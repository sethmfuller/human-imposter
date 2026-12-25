// How the player's body walks, runs and jumps.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEG,
  Motion,
  ahead,
  bent,
  cadence,
  flying,
  gait,
  hips,
  landing,
  leg,
  reached,
  roll,
} from '../dist/people/gait.js';
import { J } from '../dist/people/poses.js';
import { beyond, divide } from '../dist/people/human.js';
const near = (a, b, e = 1e-3) => assert.ok(Math.abs(a - b) < e, a + ' ≠ ' + b),
  SPEEDS = [0.6, 1.3, 1.7, 2.3, 3, 4.2, 5.9, 8.8, 10.8],
  FLAT = () => 0;
// Knee and hip of the left leg at one moment, in degrees.
const bend = (g, ph) => {
  const f = leg(g, ph, 1),
    h = hips(g, ph);
  return bent(f.z + LEG.wide * Math.sin(h.yaw), LEG.hip + h.y + LEG.wide * Math.sin(h.list) - f.y).map(
    (a) => (a * 180) / Math.PI,
  );
};
// Seconds of movement, sixty frames each. way(t): speed to the side and ahead, height, and so on.
const play = (M, seconds, way, each = () => {}) => {
  let x = 0,
    z = 0,
    phase = 0;
  for (let i = 0; i < seconds * 60; i++) {
    const t = i / 60,
      w = { x, y: 0, z, yaw: 0, vx: 0, vz: 0, vy: 0, grounded: true, t, ground: FLAT, ...way(t) };
    x += w.vx / 60;
    z += w.vz / 60;
    phase += cadence(Math.hypot(w.vx, w.vz)) / 60;
    M.tick({ ...w, x, z, phase }, 1 / 60);
    each(t, x, z, M);
  }
};
test('hip and knee bring the foot where it belongs', () => {
  for (const [P, K] of [
    [0, 0.2],
    [0.8, 1.6],
    [-0.4, 0.5],
  ]) {
    const [p, k] = bent(...reached(P, K));
    near(p, P);
    near(k, K);
  }
});
test('the sole stays on the ground while a foot rolls from heel to toe', () => {
  assert.deepEqual(roll(0).slice(0, 2).map(Math.abs), [0, 0]);
  assert.ok(roll(-0.3)[1] > 0 && roll(-0.3)[2] === 0, 'over the heel');
  assert.ok(roll(0.5)[1] > 0.03 && roll(0.5)[2] === 0.5, 'over the ball, toes flat');
  assert.ok(roll(1)[1] > roll(0.75)[1]);
});
test('walking and running bend the knees as people do', () => {
  const most = (v, a, b) => Math.max(...Array.from({ length: 50 }, (_, i) => bend(gait(v), a + ((b - a) * i) / 50)[1]));
  const walk = most(1.3, 0.62, 1),
    jog = most(4.2, 0.35, 1),
    sprint = most(8.8, 0.25, 1);
  assert.ok(walk > 50 && walk < 72, 'walking ' + walk);
  assert.ok(jog > 80 && jog < 110, 'jogging ' + jog);
  assert.ok(sprint > 110 && sprint < 140, 'sprinting ' + sprint);
  assert.ok(bend(gait(1.3), 0.6)[0] < -5, 'the hip opens behind the body');
});
test('a stride has no jumps, at any speed', () => {
  for (const v of SPEEDS) {
    const g = gait(v);
    let was = leg(g, 0, 1, {});
    for (let i = 1; i <= 400; i++) {
      const f = leg(g, i / 400, 1, {});
      assert.ok(Math.hypot(f.z - was.z, f.y - was.y) < 0.035, v + ' m/s at ' + i / 400);
      assert.ok(f.y > 0.07, 'above the ground');
      was = f;
    }
  }
});
test('one foot is always down when walking, and none now and then when running', () => {
  const down = (v) =>
    Array.from({ length: 100 }, (_, i) => [1, -1].filter((k) => leg(gait(v), i / 100, k).down).length);
  assert.ok(Math.min(...down(1.5)) === 1 && Math.max(...down(1.5)) === 2);
  assert.ok(Math.min(...down(6)) === 0 && Math.max(...down(6)) === 1);
});
test('a foot that stands does not slide', () => {
  for (const v of [1.7, 4.2, 5.9]) {
    const M = new Motion(3);
    let was = null;
    play(
      M,
      3,
      () => ({ vz: v }),
      (t, x, z) => {
        const f = M.feet[0],
          at = z + f.z - roll(f.a)[0];
        if (t > 1.5 && f.down && was !== null) near(at, was, 0.008);
        was = f.down ? at : null;
      },
    );
  }
});
test('arms swing against the legs', () => {
  const M = new Motion(3);
  let sum = 0;
  play(
    M,
    3,
    () => ({ vz: 1.7 }),
    (t) => (sum += t > 1 ? (M.feet[0].z - M.feet[1].z) * (M.c[J.LP] - M.c[J.RP]) : 0),
  );
  assert.ok(sum < -5);
});
test('whoever stops puts both feet down and stands still', () => {
  const M = new Motion(3);
  play(M, 5, (t) => ({ vz: t < 2 ? 4.2 : 0 }));
  for (const f of M.feet) near(f.y, LEG.ankle, 0.004);
  near(M.feet[0].x + M.feet[1].x, 0, 0.12);
});
test('turning on the spot takes steps', () => {
  const M = new Motion(3);
  let high = 0;
  play(
    M,
    3,
    (t) => ({ yaw: Math.min(1.6, Math.max(0, t - 1) * 3) }),
    () => (high = Math.max(high, M.feet[0].y, M.feet[1].y)),
  );
  assert.ok(high > LEG.ankle + 0.03, 'a foot was lifted');
  for (const f of M.feet) assert.ok(Math.abs(f.yaw) < 0.6, 'and both came along');
});
test('a jump stretches, tucks and lands on the leg in front, with soft knees', () => {
  const up = flying(1, 0, true, {}),
    top = flying(0, 0, true, {});
  assert.ok(top.K > up.K + 0.5);
  for (const ph of [0.02, 0.2, 0.52, 0.8]) assert.equal(landing(ahead(ph)) < 0.5, ahead(ph) > 0);
  const M = new Motion(3);
  let deep = 0;
  play(
    M,
    3,
    (t) => {
      const u = t - 1,
        air = u > 0 && u < 0.72;
      return air ? { y: 6.3 * u - 8.75 * u * u, vy: 6.3 - 17.5 * u, grounded: false } : {};
    },
    (t) => (deep = t > 1.7 ? Math.min(deep, M.pelvis.y) : deep),
  );
  assert.ok(deep < -0.08 && deep > -0.35, 'hips give way by ' + deep);
  near(M.pelvis.y, 0, 0.02);
});
test('toes and fingertips take over from the bone before them', () => {
  const d = {
    p: new Float32Array([0.12, 0.02, 0, 0.12, 0.02, 0.15]),
    bone: new Uint8Array([5, 4, 0, 0, 5, 4, 0, 0]),
    weight: new Uint8Array([200, 55, 0, 0, 200, 55, 0, 0]),
  };
  divide(d, 5, 9, beyond([0.12, 0.02, 0.08], [0, 0, 1], 0.014));
  assert.deepEqual([...d.weight], [200, 55, 0, 0, 0, 55, 200, 0]);
  assert.equal(d.bone[6], 9);
});
