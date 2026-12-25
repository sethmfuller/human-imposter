import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENTS,
  STALLS,
  programme,
  week,
  venue,
  along,
  shopper,
  place,
  ACROSS,
  line,
  LONG,
  field,
  ran,
  RUNNERS,
  places,
  medal,
  SPACING,
} from '../dist/story/events.js';
import { Match, HALF, roll, BALL, clockOf, POSTS } from '../dist/sports/football.js';
import { seats, standAt, letters, inStadium, stadiumLayout, PITCH, GOAL, WORDS, OUT } from '../dist/world/stadium.js';
import { Plan } from '../dist/world/plan.js';
import { compose, bar } from '../dist/audio/tunes.js';
const dice = (s) => () => {
  s = (s * 16807) % 2147483647;
  return s / 2147483647;
};
test('every four days bring each event once, the same in the same world', () => {
  for (let s = 0; s < 30; s++)
    for (let d = 0; d < 40; d += 4) {
      const L = [0, 1, 2, 3].map((i) => programme(d + i, s));
      assert.equal(new Set(L).size, 4);
      assert.deepEqual(
        L,
        [0, 1, 2, 3].map((i) => programme(d + i, s)),
      );
    }
  assert.ok(new Set(Array.from({ length: 12 }, (_, i) => programme(i * 4, 3))).size > 1);
  assert.equal(week(7, 1).length, 5);
  for (const D of Object.values(EVENTS)) assert.ok(D.from <= D.at && D.at < D.to && D.to < 22);
});
test('an event closes only streets that exist, and leaves a way out', () => {
  const all = () => true;
  for (const kind of Object.keys(EVENTS))
    for (let d = 0; d < 40; d++) {
      const v = venue(kind, d, 5, all, all);
      assert.ok(v, kind);
      if (!v.axis) continue;
      assert.equal(v.n, kind === 'market' ? 1 : 4);
      assert.deepEqual(v, venue(kind, d, 5, all, all));
    }
  const some = (a, l, i) => !(a === 'x' && l === -1 && i === 0);
  for (let d = 0; d < 60; d++) {
    const v = venue('parade', d, 2, some, all);
    for (let k = 0; k < v.n; k++) assert.ok(some(v.axis, v.line, v.i + k));
  }
  assert.equal(
    venue('market', 1, 1, () => false, all),
    null,
  );
  const T = venue('marathon', 3, 9, all, all).T;
  assert.ok(T.long > 520 && T.long < 1100);
});
test('shoppers walk between the stalls and never through one', () => {
  for (let n = 0; n < 40; n++) {
    let was = null;
    for (let t = 0; t < 200; t += 0.25) {
      const q = shopper(n, t);
      assert.ok(Math.abs(q.off) < ACROSS - 1.4, 'at ' + q.off);
      assert.ok(Math.abs(q.s) < 2.5 * SPACING + 1.2);
      if (was) assert.ok(Math.hypot(q.s - was.s, q.off - was.off) < 0.4, 'jump at ' + t);
      was = q;
    }
  }
  assert.equal(new Set(STALLS.map((s) => s.id)).size, 6);
  assert.equal(place(0)[1], -place(6)[1]);
});
test('nobody in the parade walks in somebody else', () => {
  const L = line();
  for (let i = 0; i < L.length; i++)
    for (let j = i + 1; j < L.length; j++) assert.ok(Math.hypot(L[i][1] - L[j][1], L[i][2] - L[j][2]) > 1);
  assert.ok(L.every((q) => q[1] <= LONG && Math.abs(q[2]) < 3.4));
});
test('runners finish, one after the other', () => {
  for (let d = 0; d < 10; d++) {
    const F = Array.from({ length: RUNNERS }, (_, n) => field(n, d));
    for (const f of F) {
      let was = -9;
      for (let t = 0; t < 260; t++) {
        const s = ran(f, t);
        assert.ok(s > was - 0.01, 'backwards');
        was = s;
      }
      assert.ok(ran(f, 240) > 700);
    }
  }
  assert.equal(places(10, [5, 20, 30]), 3);
  assert.ok(medal(1).cash > medal(3).cash && medal(27).cash === 0);
});
test('a match ends, with goals now and then, and everybody stays on the grass', () => {
  let goals = 0;
  for (let k = 1; k < 9; k++) {
    const m = new Match(dice(k * 911));
    let t = 0;
    while (!m.over && t < 500) {
      m.step(1 / 20);
      t += 0.05;
      for (const p of m.players) assert.ok(Math.abs(p.x) < PITCH.x + 4 && Math.abs(p.z) < PITCH.z + 4);
    }
    assert.ok(m.over);
    assert.ok(t > HALF * 2);
    goals += m.score[0] + m.score[1];
    assert.equal(clockOf(m), 90);
  }
  assert.ok(goals > 5 && goals < 60, goals);
  assert.equal(POSTS.length, 7);
});
test('the ball comes to rest', () => {
  const b = { x: 0, y: 2, z: 0, vx: 9, vy: 3, vz: 0 };
  for (let i = 0; i < 900; i++) roll(b, 1 / 60);
  assert.ok(Math.abs(b.vx) < 0.01 && b.y === BALL && b.x > 5 && b.x < 40);
});
test('every seat stands on its row, and the seats say something', () => {
  const S = seats();
  assert.ok(S.length > 500);
  for (const [u, v, y] of S) {
    assert.equal(standAt(u, v), y);
    assert.ok(u < OUT.x && v < OUT.z);
  }
  for (let u = 31; u < 43; u += 0.1)
    assert.ok((standAt(u, 0) || 0) - (standAt(u - 0.1, 0) || 0) < 0.29, 'too high a step');
  let n = 0;
  for (let i = 0; i < WORDS.length * 6; i++) for (let j = 0; j < 7; j++) n += letters(i, j);
  assert.ok(n > 60);
  assert.equal(standAt(0, GOAL.half), null);
});
test('no street crosses the stadium, whatever the world', () => {
  for (let s = 1; s < 20; s++) {
    const P = new Plan(s * 37, { special: inStadium, whole: (x, z) => (inStadium(x, z) ? 'stadium' : null) });
    assert.ok(P.inner(3, -1));
    for (const [x, z] of [
      [3, -1],
      [4, -1],
      [3, 0],
      [4, 0],
    ]) {
      const l = stadiumLayout(x, z, {}),
        S = ['e', 'w', 'n', 's'].filter((k) => P.side(x, z, k));
      assert.deepEqual(S.sort(), Object.keys(l.sides).sort());
      for (const k of S) assert.equal(P.between(x, z, k).kind, 'stadium');
    }
    assert.ok(!P.closed('z', 2, -1) && !P.closed('x', 0, 3));
  }
});
test('the march keeps its step', () => {
  const s = compose('march', 5);
  assert.equal(s.bpm, 96);
  for (let i = 4; i < 20; i++) assert.ok(bar(s, i).some((n) => n.v === 'kick' && n.t === 0));
});
