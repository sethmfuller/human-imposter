// The suit: how it moves, what it withstands, and what people make of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../dist/vendor/three/three.module.min.js';
import { Armour, ENOUGH, TITAN, Titan, glide, noticed, thrust } from '../dist/player/titan.js';
import { arms, bend, cadence, duty, foot, heading } from '../dist/player/bulwark.js';
import { OFFENCES } from '../dist/story/infiltration.js';

test('the suit takes a moment to get going and to stop, and never overshoots', () => {
  let v = 0,
    t = 0;
  while (v < TITAN.run) ((v = glide(v, TITAN.run, true, 0.02)), (t += 0.02));
  assert.ok(t > 0.6 && t < 1.5, String(t));
  assert.equal(v, TITAN.run);
  for (t = 0; v > 0; t += 0.02) v = glide(v, 0, true, 0.02);
  assert.ok(v === 0 && t > 0.4 && t < 1);
});
test('holding the jump carries it on to a low roof, a tap does not, and both come down again', () => {
  const top = (hold) => {
    let s = { vy: TITAN.leap, fuel: TITAN.fuel },
      y = 0,
      high = 0,
      t = 0;
    do {
      s = thrust(s, t < hold, 0.02);
      y += s.vy * 0.02;
      high = Math.max(high, y);
      t += 0.02;
    } while (y > 0 && t < 20);
    assert.ok(t < 6);
    assert.ok(s.fuel >= -1e-9);
    return high;
  };
  assert.ok(top(0) > 1.5 && top(0) < 2.5);
  assert.ok(top(9) > 6 && top(9) < 9, String(top(9)));
});
test('a foot that stands goes back as fast as the ground, and leaves and meets it without a jerk', () => {
  for (const v of [1, 2.5, TITAN.walk, 8, TITAN.run]) {
    const c = cadence(v),
      D = duty(v),
      h = 1e-4;
    for (let k = 0.02; k < D - 0.02; k += 0.05) {
      assert.equal(foot(k, v).up, 0);
      assert.ok(Math.abs(((foot(k + h, v).along - foot(k, v).along) / h) * c + v) < 0.02, v + ' ' + k);
    }
    for (const k of [D, 1]) {
      const a = foot(k - h, v).along,
        b = foot(k + h, v).along;
      assert.ok(Math.abs(((b - a) / (2 * h)) * c + v) < v * 0.03, 'jerk at ' + k);
    }
    for (let k = 0; k < 1; k += 0.03) assert.ok(Math.abs(foot(k, v).along) < 1.6);
  }
});
test('a knee is always as long as the leg, and bends to the front', () => {
  const q = new THREE.Vector3(),
    hip = new THREE.Vector3(0, 2, 0),
    pole = new THREE.Vector3(0, 0, 1);
  for (const z of [-1, -0.4, 0, 0.6, 1.1]) {
    const a = new THREE.Vector3(0.1, 0.5, z);
    bend(hip, a, 0.95, 0.9, pole, q);
    assert.ok(Math.abs(q.distanceTo(hip) - 0.95) < 1e-6);
    assert.ok(Math.abs(q.distanceTo(a) - 0.9) < 0.01 || hip.distanceTo(a) > 1.84);
    assert.ok(q.z >= hip.clone().lerp(a, 0.5).z - 1e-6);
  }
});
test('a blow goes out with one arm, and both arms end where they began', () => {
  const at = (blow, side = 1) => arms({ swing: 0, own: 0, pitch: 0, blow, side, slam: 0, stoop: 0, kneel: 0 }).A,
    rest = at(0);
  assert.ok(at(0.45)[0].p > 1.2 && at(0.45)[0].e < 0.4);
  assert.deepEqual(at(0.45)[1], rest[1]);
  assert.ok(at(0.45, -1)[1].p > 1.2);
  assert.ok(Math.abs(at(0.999)[0].p - rest[0].p) < 0.01);
});
test('the plates hold for a while, mend in peace, and stay broken once they are', () => {
  const a = new Armour();
  assert.equal(a.hurt(100), false);
  a.tick(1);
  assert.equal(a.value, TITAN.armour - 100);
  for (let t = 0; t < TITAN.rest + 30; t++) a.tick(1);
  assert.equal(a.value, TITAN.armour);
  assert.equal(a.share, 100);
  assert.equal(a.hurt(1e4), true);
  a.tick(100);
  assert.equal(a.value, 0);
  assert.equal(a.hurt(5), false);
});
test('nobody sees who is inside, only that it is large, and that is never enough to expose anybody', () => {
  assert.deepEqual(noticed(['run', 'known', 'wanted'], 10), ['suit']);
  assert.deepEqual(noticed(['run', 'base'], 10), ['base', 'suit']);
  assert.deepEqual(noticed(['tool'], ENOUGH), []);
  for (const o of noticed(Object.keys(OFFENCES), 0)) assert.ok(OFFENCES[o]);
  assert.ok(ENOUGH < 82);
});

// A flat, empty place. on: what differs.
function field(on = {}) {
  globalThis.document ??= { body: { classList: { add() {}, remove() {} } } };
  const log = { events: [], notes: [], down: [], felled: 0 },
    none = () => {},
    E = {
      EYE: 1.6,
      player: { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, vy: 0, grounded: true, pace: 0 },
      keys: new Set(),
      camera: { position: new THREE.Vector3() },
      solid: () => false,
      blocked: () => false,
      roofed: () => false,
      floorAt: () => 0,
      clear: () => true,
      insideBuilding: () => undefined,
      basement: { inside: () => false },
      fold: { on: null },
      vault: { on: null },
      vigor: { busy: false, drop: none },
      onFoot: () => !T.on,
      chased: () => false,
      talking: () => false,
      photosOn: () => false,
      thumbs: () => false,
      phone: { open: none },
      fire: { drop: none },
      cover: { event: (k) => log.events.push(k), closeQuestion: none },
      pursuit: { render: none, feud: 0, provoke: none },
      flight: { zap: none },
      life: {
        people: [],
        hit: () => null,
        cars: [],
        inView: () => true,
        scare: none,
        down: (p) => !p.kid && (log.down.push(p), (p.state = 'down'), true),
      },
      physics: { ready: false, blast: none },
      scars: { blast: none },
      weapons: { wreck: () => 0, felled: () => log.felled++, flash: none, calm: false },
      caption: none,
      notify: (t) => log.notes.push(t),
      selectTool: none,
      sound: none,
      jolt: none,
      ring: none,
      puff: none,
      ...on,
    },
    T = new Titan(E);
  T.body.asked = true;
  T.body.ready = false;
  T.body.pose = none;
  T.body.ready = true;
  const run = (s, ahead = 0, side = 0) => {
    for (let i = 0; i < s * 50; i++) (T.move(0.02, ahead, side), T.update(0.02));
  };
  const wear = () => {
    T.call();
    run(3);
    Object.assign(E.player, { x: T.s.x, z: T.s.z + 2 });
    assert.ok(T.interact());
    run(1.2);
    assert.equal(T.on, 'in');
  };
  return { E, T, log, run, wear };
}
test('it comes when it is called, lets the player in and out, and flies home when they walk away', () => {
  const { E, T, log, run, wear } = field();
  wear();
  const z = E.player.z;
  run(3, 1);
  assert.ok(z - E.player.z > 10);
  assert.ok(Math.abs(T.s.z - E.player.z) < 1e-9);
  T.leave();
  run(1);
  assert.equal(T.on, null);
  assert.equal(T.state, 'empty');
  assert.ok(Math.hypot(E.player.x - T.s.x, E.player.z - T.s.z) > 1.8);
  assert.deepEqual(log.events, ['board', 'board']);
  E.player.x += 90;
  run(3);
  assert.equal(T.state, 'away');
});
test('it does not come indoors, or where there is no room', () => {
  const a = field({ insideBuilding: () => ({}) });
  a.T.call();
  assert.equal(a.T.state, 'away');
  const b = field({ roofed: () => true });
  b.T.call();
  assert.equal(b.T.state, 'away');
  assert.equal(b.log.notes.length, 1);
});
test('a fist reaches who stands in front, but never a child or a friend', () => {
  const { E, T, log, run, wear } = field();
  wear();
  E.player.yaw = 0;
  const at = (o) => ({ x: E.player.x, z: E.player.z - 3.2, y: 0, state: 'walk', spot: {}, ...o });
  E.life.people = [at({ n: 1 }), at({ kid: true }), at({ soldier: true }), at({ z: E.player.z + 5 })];
  T.strike();
  run(0.6);
  assert.deepEqual(
    log.down.map((p) => p.n),
    [1],
  );
  assert.ok(log.events.includes('attack'));
});
test('a leap and a blow bring both fists down on everybody around', () => {
  const { E, T, log, run, wear } = field();
  wear();
  T.leap();
  run(0.2);
  assert.ok(E.player.y > 0.5);
  E.life.people = [3, -5, 12].map((d) => ({ x: E.player.x + d, z: E.player.z, y: 0, state: 'walk' }));
  T.strike();
  run(1);
  assert.ok(E.player.grounded);
  assert.equal(log.down.length, 2);
});
test('whoever is in the way is moved aside, and once the plates are gone the player is free again', () => {
  const { E, T, run, wear } = field();
  wear();
  const p = { x: E.player.x + 0.3, z: E.player.z, y: 0, state: 'walk' };
  E.life.people = [p];
  run(1);
  assert.ok(Math.hypot(p.x - E.player.x, p.z - E.player.z) > TITAN.wide);
  T.take(TITAN.armour + 1, 'shot');
  assert.equal(T.on, null);
  assert.equal(T.state, 'broken');
  T.call();
  assert.notEqual(T.state, 'fall');
  run(TITAN.wait + 1);
  T.call();
  assert.equal(T.state, 'fall');
});

test('walking sideways it turns its hips that way, and does not dither between forwards and backwards', () => {
  assert.equal(heading(0, 1, false).turn, 0);
  assert.ok(Math.abs(heading(0, -1, false).turn) < 1e-9 && heading(0, -1, false).back);
  assert.ok(heading(1, 0, false).turn > 1 && heading(-1, 0, false).turn < -1);
  for (const back of [false, true])
    for (const a of [1.5, 1.57, 1.64]) assert.equal(heading(Math.sin(a), Math.cos(a), back).back, back);
  assert.ok(heading(1, -1, true).turn < 0, 'backwards to the left of its back');
});
