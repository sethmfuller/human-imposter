// Holes in walls, and what goes over.
import test from 'node:test';
import assert from 'node:assert/strict';
import { matter, MATTER, room, topples, kick, paint, HEAVY, STREET, PUSH, slowed } from '../dist/world/scars.js';
import { KINDS } from '../dist/player/toss.js';
import { source } from './sources.mjs';
test('every surface is known, and glass keeps no holes', () => {
  for (const [m, k] of [
    ['wood', 'wood'],
    ['stucco', 'plaster'],
    ['brickwall', 'stone'],
    ['chrome', 'metal'],
    ['fabric', 'cloth'],
    ['road', 'street'],
    ['grass', 'earth'],
    ['glass', null],
    ['art', 'stone'],
  ])
    assert.equal(matter(m), k, m);
  for (const k in MATTER) assert.ok(MATTER[k].chip.length === 2 && 'row' in MATTER[k]);
});
test('marks end at the edge of what they are on', () => {
  assert.equal(room(0.2, 0, 3), 0.2);
  assert.ok(Math.abs(room(0.2, 0.49, 3) - 0.06) < 1e-9);
  assert.equal(room(0.2, 0.6, 3), 0);
});
test('a bullet tips a lamp and not a bookshelf; a blast tips both', () => {
  assert.ok(topples(1.65, 0.4, 4, PUSH.shot, 1.4));
  assert.ok(!topples(2.15, 0.38, 62, PUSH.shot, 2));
  assert.ok(topples(2.15, 0.38, 62, PUSH.blast * 0.5));
  assert.ok(!topples(0.9, 0.9, 32, PUSH.shot, 0.8));
  assert.ok(!topples(1.65, 0.4, 4, PUSH.shot, 0.05), 'low down it only wobbles');
});
test('a runner knocks over a chair, not a wardrobe', () => {
  assert.ok(topples(0.85, 0.45, KINDS.Chair.m, PUSH.run, 0.9));
  assert.ok(!topples(2.1, 0.62, HEAVY.Wardrobe, PUSH.run, 0.9));
});
test('nothing leaves faster than allowed', () => {
  for (const j of [1, 60, 900, 5000]) {
    const k = kick(1, 0.4, 5, j, 1, 7);
    assert.ok(k.v <= 7 && k.w <= 9 && k.v > 0);
  }
});
test('cars knock over what stands in the street and lose little speed to a cone', () => {
  for (const k in STREET) {
    const s = STREET[k];
    assert.ok(topples(1.2, 0.5, s.m, s.m * s.from * 1.15 + 40, 0.6), k);
    assert.ok(slowed(s.m) >= 0.55);
  }
  assert.ok(slowed(3) > 0.98);
  const src = ['game', 'street', 'parks', 'facade', 'purposes'].map((f) => source(f + '.js')).join('');
  for (const k in STREET) assert.ok(src.includes("'" + k + "'"), k);
});
test('drawings stay inside their square', () => {
  for (let row = 0; row < 4; row++)
    for (let k = 0; k < 4; k++)
      for (let i = 0; i < 200; i++) {
        const a = (i / 200) * Math.PI * 2,
          [c, A] = paint(row, k, Math.cos(a) * 1.0, Math.sin(a) * 1.0);
        assert.ok(A < 0.12, [row, k, A] + '');
        const [c0, A0, d] = paint(row, k, 0.02, 0.01);
        assert.ok(A0 > 0.5 && d <= 0 && c0 >= 0);
      }
});
