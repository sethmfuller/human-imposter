import test from 'node:test';
import assert from 'node:assert/strict';
import { FARE, STOPS, fare, route, dropAt, nextStop, stopName } from '../dist/vehicles/transit.js';
import { CELL, tramLine } from '../dist/world/ground.js';
import { Plan } from '../dist/world/plan.js';
import { follow } from '../dist/people/crew.js';

test('a taxi costs more the farther it goes', () => {
  assert.equal(fare(0), FARE.flag);
  assert.equal(fare(1), FARE.flag + 1);
  for (let m = 0; m < 2000; m += 70) assert.ok(fare(m + 70) >= fare(m) + 2);
});
test('a taxi finds the way, and round what is closed', () => {
  const from = { axis: 'x', line: 0, dir: 1, k: 0 },
    drive = (R, s, to) => {
      let n = 0;
      while (!(s.axis === to.axis && s.line === to.line && s.dir === to.dir && s.k === to.k)) {
        const m = R.turns.get(s.axis + s.line + ',' + s.dir + ',' + s.k);
        assert.ok(m, 'lost');
        s = follow(s, m);
        assert.ok(++n < 99);
      }
      return n;
    };
  for (const to of [dropAt(300, -240, () => true), dropAt(-500, 900, () => true), { ...from, dir: -1 }]) {
    const R = route(from, to, () => true);
    assert.equal(drive(R, from, to), R.blocks);
  }
  const open = (a, l, i) => !(a === 'x' && l === 0 && i === 3),
    to = { axis: 'x', line: 0, dir: 1, k: 5 },
    R = route(from, to, open);
  assert.ok(R.blocks > 5);
  let s = from;
  while (s.k !== 5 || s.axis !== 'x' || s.line) {
    s = follow(s, R.turns.get(s.axis + s.line + ',' + s.dir + ',' + s.k));
    assert.ok(open(s.axis, s.line, s.dir > 0 ? s.k : s.k + 1));
  }
  assert.equal(
    route(from, to, () => false),
    null,
  );
});
test('it stops at a kerb near the place, never in a crossing', () => {
  for (let i = 0; i < 200; i++) {
    const x = ((i * 137) % 900) - 450,
      z = ((i * 211) % 900) - 450,
      p = dropAt(x, z, () => true),
      o = (p.line + 0.5) * CELL,
      a = p.axis === 'z' ? [o, p.s] : [p.s, o];
    assert.ok(Math.hypot(a[0] - x, a[1] - z) < CELL * 0.75);
    const f = ((((p.s / CELL - 0.5) % 1) + 1) % 1) * CELL;
    assert.ok(f > 17 && f < CELL - 17);
  }
  const p = dropAt(0, 0, (a, l, i) => Math.abs(l) > 1 || Math.abs(i) > 1);
  assert.ok(p && (Math.abs(p.line) > 1 || Math.abs(p.s) > CELL));
});
test('trams stop at every second block, in both directions', () => {
  for (const dir of [1, -1]) {
    let s = 7;
    for (let i = 0; i < 8; i++) {
      const n = nextStop(s, dir);
      assert.ok((n - s) * dir >= 15);
      assert.equal(Math.abs(n / CELL) % STOPS, 0);
      if (i) assert.equal(Math.abs(n - s), CELL * STOPS);
      s = n;
    }
  }
  assert.equal(stopName(0, 0), 'Plaza and City Hall');
  for (let i = -9; i < 9; i++) assert.notEqual(stopName(0, i * STOPS), stopName(0, (i + 1) * STOPS));
});
test('no block is ever joined across the street of a tram', () => {
  for (const seed of [1, 77, 4021]) {
    const P = new Plan(seed);
    let n = 0;
    for (let x = -40; x < 40; x++)
      for (let k = -30; k <= 60; k++) {
        if (tramLine(k)) assert.equal(P.closed('x', k, x), false);
        else if (P.closed('x', k, x)) n++;
      }
    assert.ok(n > 300);
  }
});
