// The player's own look: what can be chosen, what it costs, which pieces it is made of, and the camera behind them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import * as T from '../dist/player/look.js';
import { OUTFITS } from '../dist/player/disguise.js';
import { readPiece, CLOTH, WOVEN } from '../dist/people/human.js';
import { sleeve } from '../dist/player/arms.js';
import { facing, backwards, room, BEHIND } from '../dist/player/outside.js';
const file = (n) => new URL('../dist/assets/you/' + n + '.bin', import.meta.url);
test('everything that can be worn has its pieces, for both builds', () => {
  const used = new Set();
  for (const build of [0, 1])
    for (const top in T.TOPS)
      for (const legs in T.LEGS)
        for (const shoes in T.SHOES)
          for (const hair in T.HAIR)
            for (const beard in T.BEARDS)
              for (const [n] of T.pieces({ ...T.START, build, top, legs, shoes, hair, beard })) used.add(n);
  for (const n of used) assert.ok(existsSync(file(n)), n);
  for (const n of Object.values(WOVEN)) {
    assert.ok(CLOTH[n], n);
    used.add('cloth-' + n);
    assert.ok(existsSync(new URL('../dist/assets/you/cloth-' + n + '.webp', import.meta.url)), n);
  }
  for (const k of [...Object.keys(T.TOPS), ...Object.keys(T.LEGS)]) assert.ok(WOVEN[k], k + ' has no cloth');
  for (const f of readdirSync(new URL('../dist/assets/you/', import.meta.url)))
    assert.ok(used.has(f.replace(/\.(bin|webp)$/, '')), f + ' is not used');
});
test('a piece is a sound mesh: weights add up, triangles point at points, and it is as tall as a human', () => {
  let low = 9,
    high = 0;
  for (const n of ['head-a', 'limbs-b', 'short', 'sneakers']) {
    const b = readFileSync(file(n)),
      d = readPiece(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)),
      k = d.p.length / 3;
    for (let i = 0; i < k; i++) {
      low = Math.min(low, d.p[i * 3 + 1]);
      high = Math.max(high, d.p[i * 3 + 1]);
      assert.equal(d.weight[i * 4] + d.weight[i * 4 + 1] + d.weight[i * 4 + 2] + d.weight[i * 4 + 3], 255);
    }
    for (const i of d.index) assert.ok(i < k);
  }
  assert.ok(low > -0.01 && low < 0.02 && high > 1.76 && high < 1.84, low + ' ' + high);
});
test('a broken save becomes a proper look, and nobody wears what they do not own', () => {
  assert.deepEqual(T.tidy({ skin: 99, hair: 'mohawk', top: 7, eyes: -1, hat: 'constructor' }), T.START);
  const l = new T.Look({ now: { top: 'blazer', skin: 3 }, own: ['hat:beanie', 'top:crown', 5] });
  assert.equal(l.now.top, T.START.top);
  assert.equal(l.now.skin, 3);
  assert.ok(l.has('hat', 'beanie'));
  assert.ok(!l.has('top', 'crown'));
  assert.deepEqual(new T.Look(null).now, T.START);
});
test('clothes are bought once, hair every time, and the wardrobe only holds what is owned', () => {
  const l = new T.Look(null);
  assert.equal(l.price('top', 'blazer', 'home'), null);
  assert.equal(l.price('top', 'blazer', 'clothes'), T.TOPS.blazer[1]);
  assert.ok(l.set('top', 'blazer'));
  assert.equal(l.price('top', 'blazer', 'clothes'), 0);
  assert.equal(l.price('top', 'blazer', 'home'), 0);
  assert.equal(l.price('hair', 'bob', 'barber'), T.HAIR.bob[1]);
  assert.equal(l.price('hair', 'bob', 'clothes'), null);
  assert.equal(l.price('top', 'tee', 'barber'), null);
  assert.ok(!l.set('top', 'crown'));
  assert.ok(!l.set('skin', 99));
  const again = new T.Look(JSON.parse(JSON.stringify(l.pack())));
  assert.deepEqual(again.now, l.now);
  assert.deepEqual([...again.own].sort(), [...l.own].sort());
});
test('every disguise can be seen, and leaves the face alone', () => {
  for (const k in OUTFITS) {
    const d = T.DRESSED[k];
    assert.ok(d, k);
    const l = T.dressed({ ...T.START, skin: 5, hair: 'bun' }, k);
    assert.equal(l.skin, 5);
    assert.equal(l.hair, 'bun');
    assert.ok(T.CLOTHS[l.topC] && T.TOPS[l.top] && T.LEGS[l.legs]);
  }
  assert.equal(T.dressed(T.START, null), T.START);
});
test('the arms in front of the eyes wear what the body wears', () => {
  const man = sleeve(T.START);
  assert.ok(!man.long && man.watch && man.cuff === null);
  assert.equal(man.skin, T.SKINS[T.START.skin][1]);
  for (const top in T.TOPS)
    for (const topC of [3, 9]) {
      const s = sleeve({ ...T.START, top, topC, print: 1 });
      assert.equal(s.long, top !== 'tee', top);
      assert.equal(s.colour, T.CLOTHS[topC][1]);
      assert.ok(CLOTH[s.cloth], top);
    }
  const warden = sleeve(T.dressed(T.START, 'warden'));
  assert.ok(warden.long && !warden.watch);
  assert.equal(warden.colour, T.CLOTHS[T.DRESSED.warden.topC][1]);
  assert.notEqual(sleeve(T.dressed(T.START, 'suit')).cuff, null);
});
test('what everybody starts with is theirs', () => {
  const l = new T.Look(null);
  for (const k of ['top', 'legs', 'shoes', 'hat', 'glasses', 'extra']) assert.ok(l.has(k, T.START[k]), k);
});
test('the body turns into the direction it walks, but keeps its eyes ahead when armed or walking back', () => {
  assert.ok(Math.abs(facing(0, 0, 0) - Math.PI) < 1e-9);
  assert.ok(Math.abs(facing(0, 3, 0) - Math.PI / 2) < 1e-9);
  assert.ok(Math.abs(facing(0, 3, 0, true) - Math.PI) < 1e-9);
  const f = facing(0, 0, 3);
  assert.ok(Math.cos(f) < -0.99);
  assert.ok(backwards(f, 0, 3));
  assert.ok(!backwards(facing(0, 0, -3), 0, -3));
});
test('the camera comes closer until there is room', () => {
  assert.equal(
    room(() => true),
    BEHIND,
  );
  assert.equal(
    room(() => false),
    0,
  );
  const d = room((q) => q < 1.5);
  assert.ok(d < 1.5 && d > 1.2);
});
