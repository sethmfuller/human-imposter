import test from 'node:test';
import assert from 'node:assert/strict';
import { Plan, noise } from '../dist/world/plan.js';
import { lay, street, ringAt, cutAt, tramLine } from '../dist/world/ground.js';
import {
  swerve,
  ringWay,
  cutWay,
  along,
  span,
  clear,
  lane,
  zebra,
  ISLAND,
  HALF,
  MEDIAN,
} from '../dist/world/avenue.js';
const C = 54,
  plan = (s) => {
    const p = new Plan(s, { park: (x, z) => noise(s, x, z, 1) < 0.11 });
    lay({
      closed: (a, l, i) => p.closed(a, l, i),
      hill: () => null,
      ring: (I, K) => p.ring(I, K),
      cut: (x, z) => p.cut(x, z),
    });
    return p;
  };
test('every world has boulevards and roundabouts, and both have streets to lead on', () => {
  for (const s of [79091, 5, 6]) {
    const P = plan(s);
    let cuts = 0,
      rings = 0;
    for (let x = -20; x < 20; x++)
      for (let z = -20; z < 20; z++) {
        const k = cutAt(x, z);
        if (k) {
          cuts++;
          assert.ok(P.park(x, z));
          assert.equal(P.group(x, z), null);
          for (const e of [1, -1]) {
            const a = e,
              b = e * k;
            assert.ok(
              street('z', a > 0 ? x : x - 1, z + b) || street('x', b > 0 ? z : z - 1, x + a),
              'a street goes on',
            );
          }
        }
        if (ringAt(x, z)) {
          rings++;
          assert.ok(!tramLine(z - 1));
          for (const o of [
            street('z', x - 1, z - 1),
            street('z', x - 1, z),
            street('x', z - 1, x - 1),
            street('x', z - 1, x),
          ])
            assert.ok(o);
          assert.notEqual(cutAt(x, z), 1);
          assert.notEqual(cutAt(x - 1, z - 1), 1);
          assert.notEqual(cutAt(x, z - 1), -1);
          assert.notEqual(cutAt(x - 1, z), -1);
        }
      }
    assert.ok(cuts > 30 && cuts < 130, console.log(cuts, rings) || cuts + ' boulevards');
    assert.ok(rings > 25 && rings < 200, rings + ' roundabouts');
  }
});
test('cars go round the island and never over it, nor onto the pavement', () => {
  for (let d = -14; d <= 14; d += 0.1)
    assert.ok(Math.hypot(d, 1.75 + swerve(d)) - 0.95 > ISLAND + 0.4, 'straight on at ' + d);
  assert.equal(swerve(12), 0);
  for (const [fx, fz] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ]) {
    const rx = -fz,
      rz = fx,
      W = ringWay([rx * (1.75 + swerve(6.2)) - fx * 6.2, rz * (1.75 + swerve(6.2)) - fz * 6.2], 0, 0, fx, fz),
      n = span(W);
    for (let s = 0; s <= n; s += 0.2) {
      const [x, z] = along(W, s),
        d = Math.hypot(x, z);
      assert.ok(d - 0.95 > ISLAND + 0.3, 'island');
      assert.ok(Math.min(Math.abs(x), Math.abs(z)) < 5.6 && d < 8.6, 'kerb');
    }
    const e = along(W, n);
    assert.ok(Math.abs(e[0] + rx * 6.2) < 4 && e[2] * -rx + e[3] * -rz > 0.8, 'it leaves to the left');
  }
});
test('a boulevard leads from one crossing to the other in its own lane', () => {
  for (const [qx, qz] of [
    [1, 1],
    [1, -1],
    [-1, 1],
    [-1, -1],
  ])
    for (const [fx, fz] of [
      [qx, 0],
      [0, qz],
    ])
      for (const [ex, ez] of [
        [qx, 0],
        [0, qz],
      ]) {
        const k = qx * qz,
          rx = -fz,
          rz = fx,
          T = cutWay([rx * 1.75 - fx * 6.2, rz * 1.75 - fz * 6.2], 0, 0, fx, fz, qx, qz, ex, ez),
          n = span(T.way);
        let on = 0;
        assert.ok(T.stop > 40 && T.stop < n - 12);
        for (let s = 0; s <= n; s += 0.5) {
          const [x, z] = along(T.way, s),
            u = x - (qx * C) / 2,
            v = z - (qz * C) / 2;
          if (Math.max(Math.abs(u), Math.abs(v)) > 21) continue;
          on++;
          const d = Math.abs(k > 0 ? u - v : u + v) * Math.SQRT1_2;
          assert.ok(d + 0.95 < HALF + 0.35 && d - 0.95 > MEDIAN - 0.1, `lane at ${s}: ${d}`);
          assert.equal(lane(k, u, v), 1);
        }
        assert.ok(on > 80);
        const e = along(T.way, n);
        assert.ok(
          Math.abs(e[0] - qx * C - ex * 6.2 + ez * 1.75) < 0.01 &&
            Math.abs(e[1] - qz * C - ez * 6.2 - ex * 1.75) < 0.01,
        );
      }
});
test('whoever comes out of a boulevard gives way', () => {
  const me = {},
    car = (o) => ({ x: 20, z: 1.75, yaw: Math.PI / 2, axis: 'x', v: 9, ...o });
  assert.equal(
    clear(me, [car({})], 0, 0, () => true),
    false,
  );
  assert.equal(
    clear(me, [car({})], 0, 0, () => false),
    true,
  );
  assert.equal(
    clear(me, [car({ x: -20 })], 0, 0, () => true),
    true,
  );
  assert.equal(
    clear(me, [car({ x: 4, v: 3 })], 0, 0, () => false),
    false,
  );
  assert.equal(
    clear(me, [car({ v: 0 })], 0, 0, () => true),
    true,
  );
  assert.equal(
    clear(me, [me], 0, 0, () => true),
    true,
  );
});
test('people cross it at both ends and in the middle', () => {
  assert.equal(lane(1, 0, 0), 2);
  assert.equal(lane(1, 10, -10), 0);
  assert.equal(lane(-1, 10, -10), 2);
  assert.ok(zebra(1, 0, 1));
  assert.ok(!zebra(1, 8, 8));
  assert.ok(zebra(1, 16, 16));
});
