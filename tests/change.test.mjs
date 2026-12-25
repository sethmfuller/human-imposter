import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHOPS,
  BUILT,
  LEASE,
  EMPTY,
  ROUND,
  shopOn,
  siteOn,
  lasts,
  pace,
  evolve,
  signature,
  news,
  rehire,
  cityDay,
  DAWN,
} from '../dist/world/change.js';
import { settle, JOBS, shifts } from '../dist/people/census.js';
import { KEY } from '../dist/people/trade.js';
import { USES, isOpen } from '../dist/buildings/purposes.js';
import { well, flight } from '../dist/world/sites.js';
import { bill, ALL, KINDS } from '../dist/world/posters.js';
test('a shop sells out, stands empty and comes back as something else', () => {
  for (let i = 0; i < 40; i++) {
    let last = null,
      n = 0,
      empty = 0;
    for (let d = 0; d < LEASE * 3; d++) {
      const s = shopOn(9, i, 2, 1, 'cafe', d);
      assert.ok(SHOPS.includes(s.use));
      if (s.phase === 'vacant') {
        empty++;
        assert.notEqual(s.next, s.use);
      }
      if (last && last.use !== s.use) {
        n++;
        assert.equal(last.phase, 'vacant');
        assert.equal(last.next, s.use);
        assert.equal(s.phase, 'new');
      }
      last = s;
    }
    assert.ok(n >= 2 && n <= 3);
    assert.ok(empty >= EMPTY * 2);
  }
});
test('a house is cleared, framed storey by storey, closed and finished', () => {
  for (let i = 0; i < 60; i++) {
    const n = 1 + (i % 12);
    let was = siteOn(4, i, 0, 0, n, 0),
      done = 0;
    for (let d = 1; d < ROUND * 3; d++) {
      const s = siteOn(4, i, 0, 0, n, d);
      if (s.phase === 'frame') {
        assert.ok(s.up > 0 && s.up <= s.n);
        if (was.phase === 'frame') assert.ok(s.up > was.up && s.up - was.up <= pace(s.n));
      }
      if (was.phase === 'skin' && !s.phase) {
        done++;
        assert.equal(was.up, s.n);
        assert.ok(s.n >= n);
      }
      if (s.phase === 'skin') assert.ok(['frame', 'skin'].includes(was.phase));
      was = s;
    }
    assert.ok(done >= 2);
    assert.ok(lasts(n) < ROUND / 3);
  }
});
test('the stairs on a site can be climbed', () => {
  for (const h of [4.35, 3.4]) {
    const L = flight(well(0, 9, 0, 14), 0, 0, h);
    let y = 0;
    for (const [, t] of L) {
      assert.ok(t - y < 0.29, t - y);
      y = t;
    }
    assert.ok(h - y < 0.29);
  }
});
const town = (day) => {
  const L = [];
  let i = 0;
  for (let ix = 0; ix < 6; ix++)
    for (let iz = 0; iz < 6; iz++)
      L.push({
        ix,
        iz,
        bs: [0, 1].map((k) => {
          const u = [...SHOPS, ...BUILT, 'apartments', 'house'][i++ % (SHOPS.length + BUILT.length + 2)],
            b = { i: k, x: ix * 54 + k * 20, z: iz * 54, n: 3, use: u, name: u + i, style: 'loft', seed: i };
          return day === null ? b : evolve(b, { seed: 5, ix, iz, day });
        }),
      });
  return L;
};
test('everybody stays who they are when the city changes', () => {
  const key = (p) => [p.id, p.name, p.seed, p.home?.k, p.home?.f, ...p.friends].join();
  const A = settle(town(null), 5).people.map(key);
  for (const d of [0, 20, 60, 200]) assert.deepEqual(settle(town(d), 5).people.map(key), A);
});
test('whoever worked in a shop works in the next one, and its key post is filled at every open hour', () => {
  for (const d of [15, 60, 130]) {
    const T = town(d),
      Q = settle(T, 5);
    rehire(Q.people, T, JOBS, shifts);
    rehire(Q.people, T, JOBS, shifts);
    let seen = 0;
    for (const l of T)
      for (const b of l.bs) {
        const crew = Q.people.filter((p) => p.work?.k === l.ix + ',' + l.iz && p.work.i === b.i && p.kind !== 'child');
        if (!b.first) continue;
        if (b.use === 'vacant' || b.use === 'site') {
          assert.ok(crew.every((p) => p.idle));
          continue;
        }
        if (b.use === b.first.use || !KEY[b.use]) continue;
        const C = crew.filter((p) => p.role === KEY[b.use]);
        if (crew.length >= shifts(b.use).length) {
          seen++;
          for (let h = 0; h < 24; h++)
            if (isOpen(b.use, h) && isOpen(b.use, h + 0.9))
              assert.ok(
                C.some((p) => (((h - p.shift[0]) % 24) + 24) % 24 <= p.shift[1]),
                b.use + ' at ' + h,
              );
        }
        for (const p of crew) assert.ok(p.shop === b.name && !p.idle);
      }
    assert.ok(seen > 2);
  }
});
test('a changed block has another signature, and tells what is new', () => {
  let kinds = new Set();
  for (let d = 0; d < 120; d++) {
    const a = town(d),
      b = town(d + 1);
    a.forEach((l, i) => {
      const n = news(l, b[i]);
      if (n.length) assert.notEqual(signature(l), signature(b[i]));
      for (const q of n) {
        kinds.add(q.kind);
        assert.ok(q.name && USES[q.use]);
      }
    });
  }
  assert.deepEqual([...kinds].sort(), ['closing', 'opening', 'topping', 'works']);
  assert.equal(signature(town(null)[0]), '');
});
test('a day begins before dawn is over', () => {
  assert.equal(cityDay(3, DAWN + 1), 3);
  assert.equal(cityDay(3, DAWN - 1), 2);
});
test('every sheet shows something on every day, and all change', () => {
  for (let k = 0; k < ALL; k++) {
    const S = new Set();
    for (let d = 0; d < 48; d++) {
      const b = bill(k, d, 7, ['cafe']);
      assert.ok(b.head && b.text && KINDS.includes(b.pic), k + ' ' + d);
      S.add(b.head);
    }
    if (k !== 8) assert.ok(S.size > 1, 'sheet ' + k);
  }
});
