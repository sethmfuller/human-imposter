// Ambulances and tow trucks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { trail, order, deck, clearOf, hoist, REACH, BEDS, LINES } from '../dist/people/services.js';
import { VEHICLES } from '../dist/vehicles/models.js';
test('who carries behind stays at the end of the stretcher and turns with it', () => {
  let r = [0, -2.15];
  for (let i = 0; i < 200; i++) {
    const u = i * 0.05,
      h = [Math.sin(u) * 3, u * 0.4];
    r = trail(...h, ...r, 2.15);
    assert.ok(Math.abs(Math.hypot(h[0] - r[0], h[1] - r[1]) - 2.15) < 1e-9);
  }
});
test('the nearest are fetched first, and only as many as fit in', () => {
  const l = [9, 3, 60, 5, 1].map((x) => ({ x, z: 0 }));
  assert.deepEqual(
    order(l, 0, 0).map((p) => p.x),
    [1, 3, 5].slice(0, BEDS),
  );
  assert.ok(!order(l, 0, 0, REACH, 9).some((p) => p.x > REACH));
});
test('cars stand on the deck, long vehicles are pulled', () => {
  for (const k of ['sedan', 'hatch', 'suv', 'pickup', 'van', 'taxi', 'police', 'ambulance']) {
    const d = deck(VEHICLES[k].L);
    assert.ok(d, k);
    assert.ok(d[1] - VEHICLES[k].L / 2 >= VEHICLES.tow.deck.front, k + ' stands clear of the cab');
    assert.ok(d[1] + VEHICLES[k].L / 2 < VEHICLES.tow.L / 2 + 0.6, k);
  }
  for (const k of ['bus', 'truck', 'fire']) assert.equal(deck(VEHICLES[k].L), null);
});
test('the winch pulls to the ramp first and then up', () => {
  assert.deepEqual(hoist(0, 6), [0, 0]);
  assert.deepEqual(hoist(1, 6), [1, 1]);
  let a = 0,
    b = 0;
  for (let k = 0; k <= 1; k += 0.02) {
    const [x, y] = hoist(k, 6);
    assert.ok(x >= a && y >= b && (y === 0 || x === 1));
    a = x;
    b = y;
  }
  for (const l of Object.values(LINES)) for (const s of l) assert.ok(s.length < 90);
});

test('a tow truck finds room for every place a car can give up at, and never in a crossing', () => {
  const C = 54;
  for (const dir of [1, -1])
    for (let s = -80; s < 80; s += 0.5) {
      const q = clearOf(s, dir, C),
        u = q - Math.round(q / C) * C;
      assert.ok(Math.abs(u) <= 15.01, s + ' ' + q);
      assert.ok((q - s) * dir >= 0 && (q - s) * dir < 27.5, s + ' ' + q);
    }
});
