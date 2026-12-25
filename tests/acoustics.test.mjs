// Where a sound is: echo, walls, footsteps.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOMS, STEPS, UNDER, space, through, side, impulse, top } from '../dist/audio/acoustics.js';
const rand = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
test('every place has its own answer', () => {
  assert.equal(space({ deep: 1 }), 'station');
  assert.equal(space({ tunnel: 1 }), 'tunnel');
  assert.equal(space({ vault: true, deep: 1 }), 'hall');
  assert.equal(space({ vehicle: true }), 'cabin');
  assert.equal(space({ area: 120 }), 'room');
  assert.equal(space({ area: 120, big: true }), 'hall');
  assert.equal(space({ area: 900 }), 'hall');
  assert.equal(space({ high: 0 }), 'street');
  assert.equal(space({ high: 0, green: true }), 'open');
  assert.equal(space({ high: 30 }), 'open');
  assert.ok(ROOMS.tunnel[1] > ROOMS.hall[1] && ROOMS.hall[1] > ROOMS.room[1]);
});
test('the echo dies away, sooner in a room than in a tunnel, and never gets louder than the sound', () => {
  const e = (d, a, b) => {
    let n = 0;
    for (let i = a; i < b; i++) n += d[i] * d[i];
    return n / (b - a);
  };
  for (const k of ['street', 'room', 'hall', 'station', 'tunnel']) {
    const d = impulse(k, 8000, rand(3)),
      n = d.length;
    assert.ok(e(d, (n * 0.75) | 0, n) < e(d, (n * 0.1) | 0, (n * 0.35) | 0) * 0.1, k);
    assert.ok(
      d.every((v) => Math.abs(v) <= 1.2),
      k,
    );
    assert.equal(d[0], 0);
  }
});
test('walls take the high notes first', () => {
  const open = through({ clear: true, same: true, d: 5 }),
    corner = through({ clear: false, same: true, d: 5 }),
    glass = through({ clear: true, same: false, d: 5 }),
    wall = through({ clear: false, same: false, d: 5 });
  assert.ok(open.cut > glass.cut && glass.cut >= corner.cut && corner.cut > wall.cut);
  assert.ok(open.gain > wall.gain);
  assert.ok(through({ clear: true, same: true, d: 200 }).cut < open.cut);
  assert.ok(wall.cut < 900);
});
test('left is left, whichever way somebody looks', () => {
  assert.ok(side(10, 0, 0) > 0.7);
  assert.ok(side(-10, 0, 0) < -0.7);
  assert.ok(Math.abs(side(0, -10, 0)) < 1e-9);
  assert.ok(side(0, -10, -Math.PI / 2) < -0.7, 'looking along +x, north is left');
  assert.ok(Math.abs(side(0.3, 0, 0)) < 0.1);
});
test('a foot finds the highest floor below it, and not the ceiling, the table or a missing slab', () => {
  const e = (x, y, z, w, h, d, mat, o = {}) => ({
    e: { matrix: { elements: [w, 0, 0, 0, 0, h, 0, 0, 0, 0, d, 0, x, y, z, 1] }, ...o },
    mat,
    flat: h === 1,
  });
  const list = [
    e(0, 0.1, 0, 50, 1, 50, 'pave'),
    e(0, 0.16, 0, 4, 0.06, 4, 'carpet'),
    e(0, 0.9, 0, 2, 0.05, 2, 'wood'),
    e(3, 0.165, 0, 1, 1, 1, 'grass'),
  ];
  assert.equal(top(list, 0, 0, 0.19), 'carpet');
  assert.equal(top(list, 3, 0, 0.17), 'grass');
  assert.equal(top(list, 20, 20, 0.15), 'stone');
  assert.equal(top(list, 40, 0, 0.15), null);
  list[1].e.off = true;
  assert.equal(top(list, 0, 0, 0.19), 'stone');
  for (const k of Object.values(UNDER)) assert.ok(STEPS[k], k);
});
