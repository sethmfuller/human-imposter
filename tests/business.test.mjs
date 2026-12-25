// Shops of the player: what they cost and bring, stock, reputation, and saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TRADES,
  PRICES,
  EXTRAS,
  ASKS,
  forSale,
  pull,
  profit,
  load,
  worth,
  tidy,
  hour,
  stars,
  cap,
  has,
} from '../dist/player/business.js';
import { GOODS, KEY } from '../dist/people/trade.js';
import { USES } from '../dist/buildings/purposes.js';
const make = (use, o = {}) => tidy({ key: '1,1/0', use, ix: 1, iz: 1, i: 0, name: 'X', ...o });
const day = (f, stock = 1e6) => {
  let sold = 0;
  const till = f.till;
  for (let h = 0; h < 24; h++) {
    const o = USES[f.use].open,
      r = hour(f, { open: h >= o[0] && h < o[1], staffed: true, stock });
    stock -= r.n;
    sold += r.n;
  }
  return { sold, earned: f.till - till };
};
test('every trade has goods, somebody who runs it, and pays for itself in one to two weeks', () => {
  for (const u in TRADES) {
    assert.ok(GOODS[u] && KEY[u] && USES[u], u);
    const n = TRADES[u].price / profit(make(u));
    assert.ok(n > 6 && n < 14, u + ' ' + n);
  }
});
test('a day sells what it should, and never more than there is', () => {
  for (const u in TRADES) {
    const f = make(u, { till: 1000 }),
      o = USES[u].open,
      r = day(f),
      n = GOODS[u].sells * (o[1] - o[0]);
    assert.ok(Math.abs(r.sold - n) < n * 0.12 + 2, u + ' ' + r.sold + ' ' + n);
    assert.equal(day(make(u), 3).sold, 3);
  }
});
test('empty shelves, missing staff and high prices cost reputation, low prices win some', () => {
  const run = (o, c) => {
    const f = make('cafe', o);
    for (let i = 0; i < 60; i++) hour(f, { open: true, staffed: true, stock: 99, ...c });
    return f.rep;
  };
  const fair = run();
  assert.ok(run({ price: 0 }) > fair);
  assert.ok(run({ price: 2 }) < fair);
  assert.ok(run({}, { stock: 0 }) < fair);
  assert.ok(run({}, { staffed: false }) < fair);
  const f = make('cafe');
  hour(f, { open: false });
  assert.equal(f.today.out, 0);
});
test('everything that can be bought for a shop is worth it, and prices are a choice', () => {
  const n = profit(make('cafe'));
  for (const k of ['advert', 'gear']) assert.ok(profit(make('cafe', { extras: [k] })) > n, k);
  assert.ok(cap(make('cafe', { extras: ['store'] })) > GOODS.cafe.cap);
  for (const u in TRADES) for (let p = 0; p < PRICES.length; p++) assert.ok(profit(make(u, { price: p })) > 0, u + p);
  assert.ok(pull(make('cafe', { price: 0 })) > pull(make('cafe', { price: 2 })));
});
test('what is sold in front of the player is not sold twice', () => {
  const a = make('grocery'),
    b = make('grocery');
  assert.equal(
    hour(a, { open: true, staffed: true, stock: 99 }).n - hour(b, { open: true, staffed: true, stock: 99, seen: 2 }).n,
    2,
  );
});
test('a load fits, and costs half from your own bakery', () => {
  const f = make('cafe');
  const a = load(f, 0),
    b = load(f, 0, [make('bakery')]);
  assert.equal(a.n, GOODS.cafe.load);
  assert.equal(b.cost, Math.round(a.cost / 2));
  assert.deepEqual(load(f, GOODS.cafe.cap), { n: 0, cost: 0 });
  assert.equal(load(f, GOODS.cafe.cap - 3).n, 3);
});
test('nobody gets rich by buying and selling the same shop', () => {
  for (const u in TRADES) for (const rep of [0, 0.55, 1]) assert.ok(worth(make(u, { rep })) < TRADES[u].price);
});
test('a broken save is repaired or left out', () => {
  assert.equal(tidy(null), null);
  assert.equal(tidy({ key: 'a', use: 'constructor', ix: 0, iz: 0, i: 0 }), null);
  assert.equal(tidy({ key: 'a', use: 'cafe', ix: 0, iz: 0.5, i: 0 }), null);
  const f = make('cafe', {
    rep: 9,
    till: NaN,
    price: 7,
    extras: ['manager', 'moon'],
    order: { n: 'x' },
    ask: { q: 99, day: 1 },
  });
  assert.deepEqual([f.rep, f.till, f.price, f.extras, f.order, f.ask], [1, 0, 1, ['manager'], null, null]);
  assert.deepEqual(tidy(JSON.parse(JSON.stringify(f))), f);
  assert.ok(has(f, 'manager'));
  assert.equal(stars(f), 5);
});
test('some shops are for sale, others not, and only the right kind', () => {
  let n = 0;
  for (let i = 0; i < 1000; i++) n += forSale('cafe', i * 7919);
  assert.ok(n > 300 && n < 550);
  assert.ok(!forSale('bank', 0) && !forSale('constructor', 0));
});
test('every question has answers with something to them', () => {
  for (const q of ASKS) {
    assert.ok(q.a.length > 1 && q.q.length < 150);
    for (const a of q.a) assert.ok(a.length === 4 && a[0].length < 28 && Math.abs(a[2]) < 0.1 && a[3].length > 10);
  }
});
