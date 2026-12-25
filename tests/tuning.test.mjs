// Garages: prices, what tuning does, and what is kept of a car.
import test from 'node:test';
import assert from 'node:assert/strict';
import { HANDLING } from '../dist/vehicles/drive.js';
import { fresh, bash } from '../dist/vehicles/dents.js';
import { VEHICLES } from '../dist/vehicles/models.js';
import { STAGES, PAINT, able, plain, bill, tuned, tough, worth, packCar } from '../dist/vehicles/tuning.js';
const all = () => ({ ...plain(), engine: 3, tires: 2, brakes: 2, frame: 2 });
test('tuning makes a car better in every way, and leaves the table alone', () => {
  const was = JSON.stringify(HANDLING);
  for (const t in VEHICLES) {
    if (!able(t)) continue;
    const h = HANDLING[t],
      g = tuned(h, all());
    assert.ok(g.top > h.top && g.pull > h.pull && g.grip > h.grip && g.brake > 1);
    assert.ok(g.top < 48, t);
  }
  assert.equal(JSON.stringify(HANDLING), was);
  assert.deepEqual(tuned(HANDLING.sedan, null), HANDLING.sedan);
  assert.ok(tough(20, all()) < 20 && tough(20, null) === 20);
  for (const t of ['truck', 'bus', 'tank', 'fire']) assert.ok(!able(t));
});
test('a repair costs what is broken', () => {
  assert.equal(bill(null), 0);
  assert.equal(bill(fresh()), 0);
  const a = fresh();
  bash(a, 'sedan', 0, -2.2, 12);
  const n = bill(a);
  assert.ok(n > 0);
  bash(a, 'sedan', 0, -2.2, 20);
  assert.ok(bill(a) > n);
  assert.ok(bill({ flat: 5, gone: 3, off: 1 }) >= 60 * 2 + 80 * 2 + 130);
});
test('nobody gets rich by tuning a car and selling it', () => {
  let cost = 0;
  for (const k in STAGES) cost += STAGES[k].price.reduce((a, b) => a + b, 0);
  assert.ok(worth('suv', null, all()) - worth('suv', null, null) < cost);
  const h = fresh();
  for (let i = 0; i < 9; i++) bash(h, 'suv', 0, -2.3, 20);
  assert.ok(worth('suv', h) < worth('suv', null) && worth('suv', h) > 0);
  assert.equal(worth('tank'), 0);
});
test('a kept car comes back as it was, and damaged saves do no harm', () => {
  const h = fresh();
  bash(h, 'hatch', 0.5, -2, 14);
  const c = packCar({
    id: 2,
    type: 'hatch',
    color: PAINT[3][1],
    tune: { ...all(), rims: 2 },
    harm: h,
    model: {},
    x: 3,
  });
  assert.deepEqual(packCar(JSON.parse(JSON.stringify(c))), c);
  assert.equal(c.tune.engine, 3);
  assert.equal(c.model, undefined);
  assert.equal(packCar({ type: 'tank' }), null);
  assert.equal(packCar(null), null);
  const bad = packCar({ type: 'suv', color: 'x', tune: { engine: 99, rims: -1 }, harm: { dent: [9] } });
  assert.deepEqual(bad.tune, plain());
  assert.deepEqual(bad.harm.dent, [0, 0, 0, 0, 0, 0]);
});
