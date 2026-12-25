// Petrol, mud and petrol stations.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TANK,
  RANGE,
  PER_LITRE,
  WASH,
  burn,
  power,
  dirt,
  muddy,
  litres,
  start,
  brushes,
  pumpAt,
} from '../dist/vehicles/fuel.js';
import { VEHICLES } from '../dist/vehicles/models.js';
import { HANDLING } from '../dist/vehicles/drive.js';
import { Plan } from '../dist/world/plan.js';

test('a tank lasts long, and hard driving empties it sooner', () => {
  let f = 1,
    t = 0;
  while (f > 0 && t < 1e5) {
    f -= burn('sedan', 18, 0.4, 1);
    t++;
  }
  assert.ok(t > 600 && t < 1500, t);
  assert.ok(burn('sedan', 18, 1, 1) > burn('sedan', 18, 0, 1));
  assert.equal(burn('bus', 18, 1, 1), 0);
  assert.equal(burn('tank', 9, 1, 1), 0);
});
test('an empty tank slows a car down and never stops it', () => {
  assert.equal(power(0.01), 1);
  assert.ok(power(0) * HANDLING.sedan.top > 5);
});
test('everything with a tank can be driven, and filling up is affordable', () => {
  for (const k in TANK) {
    assert.ok(HANDLING[k] && VEHICLES[k], k);
    assert.ok(TANK[k] * PER_LITRE < 250);
  }
  assert.equal(litres('sedan', 0.5), 25);
  assert.ok(WASH < 30);
});
test('mud: lawns more than wet streets, wet streets more than dry ones, and never past the ends', () => {
  const g = dirt('grass', 12, 0, 1),
    w = dirt('stone', 12, 1, 1),
    d = dirt('stone', 12, 0, 1);
  assert.ok(g > w && w > d && d > 0);
  assert.equal(dirt('grass', 0.3, 1, 1), 0);
  assert.equal(muddy(0.9, 0.5), 1);
  assert.equal(muddy(-1, -0.2), -1);
  const dry = 2 / dirt('stone', 15, 0, 1);
  assert.ok(dry > 1800, 'a washed car stays clean for a while');
});
test('cars in the street have something in the tank', () => {
  for (let i = 0; i < 50; i++) {
    const c = start(i / 50);
    assert.ok(c.fuel >= 0.3 && c.fuel <= 0.95 && c.mud >= 0 && c.mud <= 0.3);
  }
});
test('the brush goes over the cabin and down to the bonnet without touching either', () => {
  for (const k of ['sedan', 'hatch', 'suv', 'van', 'pickup'])
    for (let v = -3; v <= 3; v += 0.1) {
      const V = VEHICLES[k],
        y = brushes(v, V.H, V.L);
      assert.ok(y >= 0.95 && y <= V.H + 0.4);
    }
  assert.ok(brushes(0, 1.45, 4.5) > 1.45);
  assert.ok(brushes(-2.6, 1.45, 4.5) < 1.35);
});
test('a car stands at the pump it is beside, on either side of the island', () => {
  const P = [
    { x: 0, z: -2, along: true },
    { x: 0, z: 2, along: true },
  ];
  assert.equal(pumpAt(P, 2.8, -2.5), P[0]);
  assert.equal(pumpAt(P, -2.8, 2.5), P[1]);
  assert.equal(pumpAt(P, 0, 0), null);
  assert.equal(pumpAt(P, 2.8, 9), null);
  assert.equal(pumpAt([{ x: 0, z: 0, along: false }], 0.4, 3)?.x, 0);
});
test('stations stand in every part of town, and cars can drive in at both ends', () => {
  for (const seed of [7, 79091, 4242]) {
    const P = new Plan(seed, {});
    let n = 0,
      all = 0;
    for (let i = -20; i < 20; i++)
      for (let j = -20; j < 20; j++)
        for (const s of ['e', 's']) {
          const q = P.between(i, j, s);
          if (!q) continue;
          all++;
          if (q.kind !== 'fuel') continue;
          n++;
          assert.ok(!P.inner(i, j) && !(s === 'e' ? P.inner(i, j - 1) : P.inner(i - 1, j)));
          const o = s === 'e' ? P.between(i + 1, j, 'w') : P.between(i, j + 1, 'n');
          assert.equal(o.kind, 'fuel');
        }
    assert.ok(n / all > 0.1 && n / all < 0.35, n + ' of ' + all);
  }
});
