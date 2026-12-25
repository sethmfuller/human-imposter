import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../dist/world/freeway.js';
import { groundAt, walled, seeThrough, valleyRow, stationBlock, tramLine, street, lay } from '../dist/world/ground.js';
import { inEstate } from '../dist/world/estate.js';
import { Plan } from '../dist/world/plan.js';
const K = [];
for (let k = -60; k < 70; k++) if (F.freeLine(k)) K.push(k);

test('the highway keeps clear of valleys, stations, trams and the embassy', () => {
  assert.ok(K.length >= 8);
  for (const k of K) {
    assert.ok(!tramLine(k), 'tram ' + k);
    for (const r of [k, k + 1]) {
      assert.ok(!valleyRow(r), 'valley ' + r);
      for (let i = -9; i < 9; i++) {
        assert.ok(!stationBlock(i, r));
        assert.ok(!inEstate(i, r));
      }
    }
  }
  assert.equal(F.freeRow(11), 11);
  assert.equal(F.freeRow(12), 11);
  assert.equal(F.freeRow(10), null);
});
test('ramps lead down to the avenue, evenly and not too steeply', () => {
  let up = 0,
    last = F.along(0);
  assert.equal(last.h, F.TOP);
  for (let s = 0; s <= F.LONG; s += 0.5) {
    const p = F.along(s);
    up = Math.min(up, p.up);
    assert.ok(p.h <= last.h + 1e-9 && Math.abs(p.h - last.h) < 0.09);
    last = p;
    const m = F.onRamp(p.a, p.b);
    assert.ok(m.d < 0.02 && Math.abs(m.h - p.h) < 0.03);
  }
  assert.ok(up > -0.15);
  assert.ok(last.h < 0.2 && Math.abs(last.a - F.LANES[0]) < 0.05);
});
test('one ramp in each of the four blocks around an exit; drivers keep to the right', () => {
  const k = 11,
    I = 2,
    R = [
      [I, k],
      [I + 1, k],
      [I, k + 1],
      [I + 1, k + 1],
    ].map((b) => F.rampOf(...b));
  assert.ok(R.every((r) => r && r.I === I && r.k === k));
  assert.equal(R.filter((r) => r.off).length, 2);
  assert.equal(F.rampOf(4, 11), null);
  assert.equal(F.rampOf(2, 10), null);
  // Off the highway going east: south of it, before the avenue.
  const e = F.ramp(k, I, -1, 1);
  assert.ok(e.off);
  const n = F.nextExit(F.exitX(I) - 200, 1);
  assert.equal(n.I, I);
  assert.ok(n.left > 100 && n.left < 200);
  assert.equal(F.nextExit(F.exitX(I), 1).I, I + F.EVERY);
  assert.equal(F.nextExit(F.exitX(I), -1).I, I - F.EVERY);
});
test('one can stand on it and under it, drive up without a step, and not see through it', () => {
  lay({ closed: () => false, hill: () => null });
  const k = 11,
    z = F.lineZ(k),
    x = F.exitX(2) + 200;
  assert.equal(groundAt(x, z + 3, 8), F.TOP);
  assert.ok(groundAt(x, z + 3, 1) < 0.1);
  assert.ok(!seeThrough(x, 1.6, z + 3, x, 9, z + 3));
  assert.ok(seeThrough(x, 1.6, z - 9, x, 1.6, z + 9));
  for (const [sx, sz] of [
    [-1, 1],
    [1, 1],
    [1, -1],
    [-1, -1],
  ]) {
    const R = F.ramp(k, 2, sx, sz);
    let y = 0.1;
    for (let s = F.LONG; s > 0; s -= 0.3) {
      const p = F.along(s),
        X = R.x + sx * p.a,
        Z = R.z + sz * p.b,
        g = groundAt(X, Z, y);
      assert.ok(Math.abs(g - y) < 0.15, [s, g, y].join());
      y = g;
      assert.ok(!walled(X, y, Z, 0.3), 'wall at ' + s);
    }
    assert.ok(Math.abs(y - F.TOP) < 0.01);
    // And across onto the deck.
    const p = F.along(1);
    for (let b = p.b; b > 1; b -= 0.3)
      assert.ok(Math.abs(groundAt(R.x + sx * (F.FROM - 2), R.z + sz * b, y) - F.TOP) < 0.01);
  }
  assert.equal(F.upOn(x, F.TOP, z), k);
  assert.equal(F.upOn(x, 0, z), null);
});
test('the streets below it are all there, whatever the seed', () => {
  for (const seed of [1, 79091, 5]) {
    const P = new Plan(seed, {
      special: (x, z) => !!F.rampOf(x, z),
      whole: () => null,
      kind: () => 'garden',
      park: (x, z) => (x * 7 + z * 3) % 9 === 0,
    });
    lay({ closed: (a, l, i) => P.closed(a, l, i), hill: () => null });
    for (const k of [11, -8])
      for (let i = -30; i < 30; i++) {
        assert.ok(street('x', k, i), [seed, k, i].join());
        assert.ok(!P.ring(i, k + 1));
        assert.ok(!P.cut(i, k) && !P.cut(i, k + 1));
      }
    for (const I of [2, 10, -6]) for (const i of [11, 12]) assert.ok(street('z', I, i));
  }
});
test('drivers keep their distance and get up to speed', () => {
  let v = 0;
  for (let t = 0; t < 40; t += 0.05) v += F.follow(v, 20, 1e3, 20) * 0.05;
  assert.ok(v > 19 && v < 20.01);
  let g = 60;
  v = 20;
  for (let t = 0; t < 30; t += 0.05) {
    v = Math.max(0, v + F.follow(v, 20, g, 0) * 0.05);
    g -= v * 0.05;
  }
  assert.ok(g > 1 && v < 0.5, [g, v].join());
});
test('every exit has a name and a number', () => {
  const s = new Set();
  for (let n = -3; n < 4; n++) {
    const I = 2 + n * F.EVERY;
    assert.ok(F.exitLine(I));
    assert.ok(F.exitName(I));
    s.add(F.exitNumber(I));
  }
  assert.equal(s.size, 7);
  assert.equal(new Set(K.map(F.freeName)).size, K.length);
});
