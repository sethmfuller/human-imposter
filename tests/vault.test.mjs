import test from 'node:test';
import assert from 'node:assert/strict';
import { judge, course, over, grips, long, HIP, LEDGE } from '../dist/player/vault.js';
import { N } from '../dist/people/poses.js';

// A street of boxes: [minZ, maxZ, top, underside, stands]. The player comes along z.
const street = (...B) => ({
  solid: (x, y, z, r, h) =>
    B.some(([a, b, top, low = 0]) => z + r > a && z - r < b && y + h > low + 0.02 && y + 0.09 < top),
  floor: (x, z, y) =>
    Math.max(0, ...B.filter(([a, b, top, , on]) => on && z >= a && z <= b && top <= y + 0.11).map((b) => b[2])),
});
const see = (w, near = 0.6, most) => judge(w, 0, 0, 0, 0, 1, near, most);

test('nothing in front, nothing to get over', () => {
  assert.equal(see(street()), null);
  assert.equal(see(street([2, 2.3, 1])), null);
});
test('a low wall is vaulted, and they land behind it', () => {
  const n = see(street([0.6, 0.85, 1]));
  assert.equal(n.kind, 'vault');
  assert.ok(Math.abs(n.top - 1) < 0.08, 'the edge is found: ' + n.top);
  assert.ok(n.to > 0.85 + 0.32 && n.to < 1.5);
  assert.equal(n.ty, 0);
});
test('a kerb needs no hands, a crate is a step, a ledge is climbed', () => {
  assert.equal(see(street([0.6, 9, 0.15, 0, true])), null);
  assert.equal(see(street([0.6, 9, 0.5, 0, true])).kind, 'step');
  const n = see(street([0.6, 9, 2, 0, true]));
  assert.equal(n.kind, 'climb');
  assert.equal(n.ty, 2);
});
test('a high fence is scaled, a higher one is not', () => {
  assert.equal(see(street([0.6, 0.7, 2])).kind, 'scale');
  assert.equal(see(street([0.6, 0.7, LEDGE + 0.4])), null);
  assert.equal(see(street([0.6, 9, 3.45, 0, true])), null, 'a whole storey');
});
test('a post is no wall', () => {
  const w = street([0.6, 0.7, 1.2]),
    post = { ...w, solid: (x, y, z, r, h) => Math.abs(x) - r < 0.05 && w.solid(x, y, z, r, h) };
  assert.equal(see(post), null);
});
test('only where there is room', () => {
  assert.equal(see(street([0.6, 0.85, 1], [1.1, 2, 3])), null, 'a house right behind the wall');
  assert.equal(see(street([0.6, 9, 2, 0, true], [-9, 9, 3, 2.3])), null, 'a ceiling over the ledge');
  assert.equal(see(street([0.6, 3, 1])), null, 'too deep to jump, and nothing to stand on');
  assert.equal(see(street([0.6, 0.8, 3, 0.9])), null, 'an open window is not looked under');
});
test('the way begins where they are, ends where they land, and never leaps', () => {
  for (const w of [
    [0.6, 0.85, 1],
    [0.6, 9, 0.5, 0, true],
    [0.6, 9, 2, 0, true],
    [0.6, 0.7, 2],
  ]) {
    const n = see(street(w));
    let was = course(n, 0, 0);
    assert.deepEqual(
      was.map((v) => Math.round(v * 1e6)),
      [0, 0],
    );
    for (let k = 0.01; k <= 1.0001; k += 0.01) {
      const p = course(n, Math.min(k, 1), 0),
        v = Math.hypot(p[0] - was[0], p[1] - was[1]) / (0.01 * long(n));
      assert.ok(p[0] >= was[0] - 1e-9, 'never back');
      assert.ok(v < 7, n.kind + ' at ' + k.toFixed(2) + ': ' + v.toFixed(1) + ' m/s');
      was = p;
    }
    assert.ok(Math.abs(was[0] - n.to) < 1e-6);
    if (n.kind !== 'scale') assert.ok(Math.abs(was[1] - n.ty) < 1e-6);
  }
});
test('poses stay finite and hands let go at the end', () => {
  for (const kind of ['step', 'vault', 'climb', 'scale'])
    for (let k = 0; k <= 1; k += 0.05) {
      assert.ok(over(new Float32Array(N), kind, k).every(Number.isFinite));
      for (const g of grips(kind, k)) assert.ok(g >= 0 && g <= 1);
      assert.deepEqual(
        grips(kind, 1).map((v) => +v.toFixed(3)),
        [0, 0],
      );
    }
  assert.ok(HIP < LEDGE);
});
