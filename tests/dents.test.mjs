// What a crash does to a car.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VEHICLES } from '../dist/vehicles/models.js';
import { ZONES, LOOSE, fresh, span, where, bash, crush, engine, lamps } from '../dist/vehicles/dents.js';
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, a + ' ' + b);
test('a blow lands where it was struck', () => {
  const top = (u, v) => ZONES[where('sedan', u, v).sort((a, b) => b[1] - a[1])[0][0]];
  assert.equal(top(-0.8, -2.2), 'front left');
  assert.equal(top(0.8, 2.2), 'rear right');
  assert.equal(top(-0.92, 0.1), 'left');
  assert.equal(top(0.92, 0.1), 'right');
  assert.deepEqual(where('tank', 0, -3), []);
  const a = fresh();
  bash(a, 'sedan', 0, -2.27, 12);
  near(a.dent[0], a.dent[1]);
  assert.ok(a.dent[0] > 0.1 && !a.dent[2]);
});
test('slow bumps do nothing, and damage only grows', () => {
  const a = fresh();
  assert.deepEqual(bash(a, 'hatch', 0, -2, 3), []);
  assert.deepEqual(a.dent, [0, 0, 0, 0, 0, 0]);
  let was = 0;
  const lost = [];
  for (let i = 0; i < 12; i++) {
    lost.push(...bash(a, 'hatch', 0, -2, 11));
    const n = a.dent[0] + a.dent[1];
    assert.ok(n >= was && a.dent.every((v) => v <= 1));
    was = n;
  }
  assert.deepEqual([...lost].sort(), ['bonnet', 'bumper', 'left', 'right']);
  assert.equal(a.off, LOOSE.bumper | LOOSE.bonnet | LOOSE.left | LOOSE.right);
  const p = fresh();
  for (let i = 0; i < 9; i++) bash(p, 'pickup', 0, 2.6, 20);
  assert.equal(p.off & LOOSE.boot, 0);
  const b = fresh();
  for (let i = 0; i < 9; i++) bash(b, 'bus', 0, -5, 20);
  assert.equal(b.off, 0);
});
test('metal gives inwards, and never into the windscreen', () => {
  for (const t in VEHICLES) {
    const [l, w, n] = span(t),
      s = VEHICLES[t];
    if (!l) continue;
    const D = [1, 1, 1, 1, 1, 1];
    if (n) {
      const [, , z] = crush(t, D, [0, 0.6, -l]);
      assert.ok(z > -l + 0.05, t);
      assert.ok(-l + n < s.cab[0][0], t);
      const g = [0.3, 1, s.cab[0][0] + 0.05];
      near(crush(t, D, g)[2], g[2]);
    }
    for (const k of [-1, 1]) {
      const [x] = crush(t, D, [k * w, 0.5, 0]);
      assert.ok(Math.abs(x) < w, t);
    }
  }
  assert.deepEqual(
    crush('sedan', [0, 0, 0, 0, 0, 0], [0.4, 0.7, -2]).map((v) => +v.toFixed(9)),
    [0.4, 0.7, -2],
  );
});
test('a folded nose costs speed and lamps', () => {
  assert.deepEqual(engine(null), { speed: 1, smoke: 0 });
  assert.deepEqual(engine(fresh()), { speed: 1, smoke: 0 });
  const e = engine({ dent: [1, 1, 0, 0, 0, 0] });
  near(e.speed, 0.55);
  near(e.smoke, 1);
  assert.deepEqual(engine({ dent: [0, 0, 1, 1, 1, 1] }), { speed: 1, smoke: 0 });
  assert.deepEqual(lamps(null), { front: 2, rear: 2 });
  assert.deepEqual(lamps({ dent: [0.5, 0, 1, 1, 0, 0] }), { front: 1, rear: 0 });
});
