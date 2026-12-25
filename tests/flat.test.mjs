// The player's own flat: what fits where, and what guests make of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GOODS,
  TABS,
  area,
  NEEDS,
  ASKS,
  VERDICTS,
  PAINTS,
  FLOORS,
  LIMIT,
  plan,
  box,
  fits,
  snap,
  start,
  judge,
  stars,
  tidy,
  price,
  floorOf,
  calm,
  back,
} from '../dist/player/flat.js';
import { ITEMS } from '../dist/buildings/purposes.js';
import { THEMES } from '../dist/buildings/rooms.js';
const SIZES = [
    [10.7, 25],
    [12, 31],
    [16, 22],
    [18.5, 18],
    [26, 23],
    [32, 30],
    [20.5, 19.2],
  ],
  P = (w, d) => plan(w, d, w * 0.19, -d * 0.23);
test('everything for sale exists, has a tab and a price, and every need can be met', () => {
  for (const [k, [t, n, w]] of Object.entries(GOODS)) {
    assert.ok(ITEMS[k], k);
    assert.ok(TABS[t], k);
    assert.ok(n > 0);
    if (w) assert.ok(NEEDS[w], w);
  }
  for (const w in NEEDS)
    assert.ok(
      Object.values(GOODS).some((g) => g[2] === w),
      w,
    );
  for (const k in ASKS) {
    assert.ok(GOODS[k], k);
    assert.equal(ASKS[k][1].filter((a) => a[1] > 0).length, 1, k);
  }
  assert.ok(THEMES.flat && PAINTS.length && FLOORS.length);
});
test('the rooms have doors, and the way to the lift stays free', () => {
  for (const [w, d] of SIZES) {
    const p = P(w, d);
    assert.equal(p.walls.filter((q) => q[4] !== undefined).length, 2);
    for (const R of [p.rooms.bath, p.rooms.bedroom]) assert.ok(R[1] - R[0] >= 2.2 && R[3] - R[2] >= 2.3);
    assert.ok(area(p) > 90 && area(p) < 195, w + 'x' + d + ': ' + area(p));
    const l = p.lift;
    for (const R of [p.rooms.bath, p.rooms.bedroom])
      assert.ok(l[1] <= R[0] || l[0] >= R[1] || l[3] <= R[2] || l[2] >= R[3], w + 'x' + d + ': a room round the lift');
  }
});
test('what comes with a flat fits, in every size of flat', () => {
  for (const [w, d] of SIZES) {
    const p = P(w, d),
      L = start(p);
    assert.deepEqual(
      L.map((o) => o.kind),
      ['toilet', 'basin', 'kitchen'],
      w + 'x' + d,
    );
    for (const o of L) {
      assert.equal(fits(o, L, p), null);
      assert.equal(back(o), 0);
    }
  }
});
test('things stand against walls, not in them, and not in each other or in doors', () => {
  const p = P(16, 22),
    o = snap({ n: 1, kind: 'sofa', u: p.R[0] + 0.6, v: p.R[3] - 2.5, k: 0 }, p);
  assert.equal(o.k, 1);
  assert.equal(fits(o, [], p), null);
  assert.ok(box(o)[0] >= p.R[0]);
  assert.match(fits({ ...o, n: 2 }, [o], p), /sofa/);
  const [, c, a, b] = p.walls[2];
  assert.match(fits({ n: 3, kind: 'sofa', u: (a + b) / 2, v: c, k: 0 }, [], p), /wall/);
  assert.match(fits({ n: 4, kind: 'armchair', u: p.lift[0] + 1, v: p.lift[2] + 1, k: 0 }, [], p), /past/);
  assert.match(fits({ n: 5, kind: 'sofa', u: 20, v: 0, k: 0 }, [], p), /neighbours/);
});
test('pictures need a wall, may hang above a sofa but not on a wardrobe, and rugs lie under things', () => {
  const p = P(16, 22),
    pic = snap({ n: 1, kind: 'painting', u: p.R[0] + 0.7, v: p.R[3] - 2.5, k: 0 }, p),
    at = (k) => snap({ n: 2, kind: k, u: p.R[0] + 0.7, v: p.R[3] - 2.5, k: 0 }, p);
  assert.equal(fits(pic, [at('sofa')], p), null);
  assert.equal(fits(at('sofa'), [pic], p), null);
  assert.ok(fits(pic, [at('wardrobe')], p));
  assert.match(fits({ n: 3, kind: 'painting', u: p.R[0] + 3, v: p.R[3] - 2.5, k: 0 }, [], p), /against a wall/);
  assert.equal(fits({ n: 4, kind: 'rug', u: p.R[0] + 2, v: p.R[3] - 2.5, k: 0 }, [at('sofa')], p), null);
});
const all = () => {
  const p = P(20, 24),
    L = start(p);
  let n = 10;
  const put = (kind, u, v, k = 0) => {
    const o = snap({ n: n++, kind, u, v, k }, p, 0.01);
    L.push(o);
    return o;
  };
  const R = p.rooms.bath,
    B = p.rooms.bedroom;
  put('shower', R[1] - 0.6, R[3] - 0.6);
  put('bed', B[1] - 1.1, B[2] + 2, 3);
  put('nightstand', B[1] - 0.4, B[2] + 0.5, 3);
  put('tv', p.R[0] + 0.3, 3, 1);
  put('sofa', p.R[0] + 4, 3, 3);
  put('dining', 0, 0);
  for (const k of ['fridge', 'lampstand', 'plant', 'rug', 'bookshelf', 'wardrobe', 'painting', 'gallery', 'treadmill'])
    put(k, 3, 4);
  return [L, p];
};
test('an empty flat impresses nobody, a complete one does, and lines are never missing', () => {
  const [L, p] = all(),
    bare = judge(start(p), p),
    full = judge(L, p);
  assert.equal(stars(bare.score), 1);
  assert.equal(stars(full.score), 5, JSON.stringify(full.say.filter((s) => s.n < 0)));
  for (const s of [...bare.say, ...full.say]) assert.ok(s.line && s.n);
  for (let i = 1; i <= 5; i++) assert.ok(VERDICTS[i - 1]);
  assert.equal(stars(0), 1);
  assert.equal(stars(1), 5);
});
test('they notice a sofa with its back to the television, a bath in the living room, and three pianos', () => {
  const [L, p] = all(),
    ids = (l) =>
      judge(l, p)
        .say.filter((s) => s.n < 0)
        .map((s) => s.id);
  assert.deepEqual(ids(L), []);
  assert.ok(ids(L.map((o) => (o.kind === 'sofa' ? { ...o, k: 1 } : o))).includes('faces'));
  assert.ok(ids([...L, { n: 99, kind: 'bathtub', u: 3, v: 0, k: 0 }]).includes('open'));
  assert.ok(ids([...L, ...[1, 2, 3].map((i) => ({ n: 99 + i, kind: 'piano', u: 0, v: i, k: 0 }))]).includes('many'));
});
test('a home that people like calms them, and prices follow the size', () => {
  assert.equal(calm(null), 1);
  assert.ok(calm({ fame: 5 }) < calm({ fame: 2 }) && calm({ fame: 5 }) > 0.7);
  assert.ok(price(120, 'glass') > price(120, 'loft') && price(140, 'loft') > price(100, 'loft'));
  for (let n = 2; n < 16; n++)
    for (let h = 0; h < 99; h++) {
      const f = floorOf(n, h * 977);
      assert.ok(f > 0 && f < n && f < 4);
    }
});
test('a saved flat is checked', () => {
  assert.equal(tidy(null), null);
  assert.equal(tidy({ key: '1,1', ix: 1, iz: 1, i: 0, f: 0 }), null);
  const o = tidy({
    key: '1,1',
    ix: 1,
    iz: 1,
    i: 0,
    f: 1,
    paint: 99,
    items: [
      { n: 1, kind: 'sofa', u: 0, v: 0, k: -1 },
      { n: 1, kind: 'sofa', u: 1, v: 0 },
      { n: 2, kind: 'spaceship', u: 0, v: 0 },
      ...Array.from({ length: 99 }, (_, i) => ({ n: i + 5, kind: 'pouf', u: 0, v: 0 })),
    ],
  });
  assert.equal(o.paint, 0);
  assert.equal(o.items[0].k, 3);
  assert.ok(o.items.length <= LIMIT);
  assert.ok(!o.items.some((q) => q.kind === 'spaceship'));
  assert.equal(o.items.filter((q) => q.n === 1).length, 1);
});
