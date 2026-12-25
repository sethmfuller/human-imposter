// Races, basketball, fishing and the arcade machines.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  EVENTS,
  meet,
  circuit,
  track,
  spot,
  lane,
  pace,
  standing,
  prize,
  nth,
  clock,
  way,
} from '../dist/sports/race.js';
import { need, force, speed, meter, value, fly, goes, Word, aimOf, lob, HIGH, WORD } from '../dist/sports/hoops.js';
import { FISH, wait, catchOf, worth, reel, tug, jettyAt } from '../dist/sports/angling.js';
import { MACHINES, scores, beaten, machine, Queue, Crossing, Windows } from '../dist/sports/arcade.js';
import { book, reward } from '../dist/sports/sports.js';
const rand = (s) => () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  all = () => true;
// Some streets are missing, as in the city.
const holes = (axis, line, i) => (((line * 7 + i * 13 + (axis === 'x' ? 5 : 0)) % 6) + 6) % 6 !== 0;
test('a round comes back to its start, uses streets that exist, and none twice', () => {
  for (const open of [all, holes])
    for (const k in EVENTS)
      for (let s = 0; s < 60; s++) {
        const i = (s % 9) - 4,
          j = (s % 7) - 3,
          L = circuit(i, j, open, rand(s), EVENTS[k].size);
        if (!L) {
          assert.ok(open === holes);
          continue;
        }
        const seen = new Set();
        L.forEach((a, n) => {
          const b = L[(n + 1) % L.length],
            di = b[0] - a[0],
            dj = b[1] - a[1];
          assert.equal(Math.abs(di) + Math.abs(dj), 1);
          assert.ok(di ? open('x', a[1], Math.max(a[0], b[0])) : open('z', a[0], Math.max(a[1], b[1])));
          const e = [Math.min(a[0], b[0]), Math.min(a[1], b[1]), di ? 1 : 0].join();
          assert.ok(!seen.has(e));
          seen.add(e);
          const c = L[(n + 2) % L.length];
          assert.ok(c[0] !== a[0] || c[1] !== a[1], 'turned back');
        });
      }
});
test('races can be found in most cities: a round exists even where streets are missing', () => {
  let n = 0;
  for (let s = 0; s < 200; s++) n += !!circuit((s % 11) - 5, (s % 13) - 6, holes, rand(s), [2, 4]);
  assert.ok(n > 110, n);
});
test('the line of a race is closed, smooth and slow enough in corners', () => {
  const T = track(circuit(0, 0, all, rand(3), [2, 3]), 54, EVENTS.rush);
  assert.ok(T.long > 400 && T.gates.length >= 5);
  assert.ok(T.gates.every((g, i) => g > 0 && g < T.long && (!i || g > T.gates[i - 1])));
  for (let s = 0; s < T.long * 1.2; s++) {
    const a = spot(T, s),
      b = spot(T, s + 1),
      d = Math.hypot(a.x - b.x, a.z - b.z);
    assert.ok(d > 0.6 && d < 1.25, s + ' ' + d);
    assert.ok(Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))) < 0.45);
    assert.ok(a.v ** 2 - b.v ** 2 < 2 * 10 * 1.9 + 1e-6);
  }
  assert.ok(T.at.some((p) => p[2] < 13) && T.at.some((p) => p[2] > 22));
  const p = spot(T, 10),
    q = spot(T, 10, 2);
  assert.ok(Math.abs((q.x - p.x) * Math.cos(p.yaw) - (q.z - p.z) * Math.sin(p.yaw) - 2) < 1e-6, 'to the right');
});
test('the others go round what is in the way, and brake when there is no room', () => {
  const [o, v] = lane(0, 20, [[15, 0, 5]]);
  assert.ok(Math.abs(o) > 1 && v > 100);
  const [, w] = lane(0, 20, [
    [12, -3, 0],
    [12, 0, 0],
    [12, 3, 0],
  ]);
  assert.ok(w < 20);
  assert.deepEqual(lane(1.5, 20, []).length, 2);
});
test('places, prizes and times', () => {
  assert.equal(standing(5, [1, 9, 3]), 2);
  assert.equal(prize('rush', 1), EVENTS.rush.prize[0]);
  assert.equal(prize('rush', 5), 0);
  assert.equal(prize('constructor', 1) || 0, 0);
  assert.deepEqual([1, 2, 3, 4, 11, 21].map(nth), ['1st', '2nd', '3rd', '4th', '11th', '21st']);
  assert.equal(clock(65.25), '1:05.3');
  assert.equal(clock(9.96), '0:10.0');
  assert.ok(pace(0, 300) > 1 && pace(300, 0) < 1);
  let n = 0;
  for (let i = 0; i < 1200; i++) n += !!meet(0, 0, i * 7919);
  assert.ok(n > 60 && n < 150);
  for (const k in EVENTS) assert.ok(EVENTS[k].prize[0] > EVENTS[k].fee * 2);
});
const toss = (d, k, off = 0, y = 1.88) => ({
  x: 0,
  y,
  z: -d,
  vx: Math.sin(off) * Math.cos(lob(d, HIGH - y)) * k,
  vz: Math.cos(off) * Math.cos(lob(d, HIGH - y)) * k,
  vy: Math.sin(lob(d, HIGH - y)) * k,
});
test('the green part of the meter is where the ball goes in, from everywhere on the court', () => {
  for (let d = 1; d <= 12; d += 0.5) {
    const v = need(d, HIGH - 1.88);
    assert.ok(goes(toss(d, v)), 'in from ' + d);
    assert.ok(force(v) >= 0 && force(v) < 1, d + '');
    assert.ok(!goes(toss(d, v * 0.88)), 'short from ' + d);
    assert.ok(!goes(toss(d, v, Math.atan(0.45 / d))), 'beside from ' + d);
  }
  assert.ok(Math.abs(speed(force(9)) - 9) < 1e-9);
  assert.equal(meter(0), 0);
  assert.ok(Math.abs(meter(1.15) - 1) < 1e-9);
  assert.equal(value(3), 2);
  assert.equal(value(8), 3);
});
test('a ball bounces from the board and the ring, and always comes down', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const b = toss(5, need(5, HIGH - 1.88) * (1 + i * 0.004), i * 0.002);
    for (let n = 0; n < 900; n++) {
      const e = fly(b, 1 / 120);
      if (e) seen.add(e);
      assert.ok(Number.isFinite(b.x + b.y + b.z) && b.y > 0 && b.y < 12);
    }
  }
  for (const e of ['board', 'ring', 'floor', 'in']) assert.ok(seen.has(e), e);
});
test('HUMAN: a letter for whoever cannot copy, and the whole word loses', () => {
  const w = new Word();
  assert.equal(w.turn, 'you');
  assert.equal(w.shot(true), 'set');
  assert.equal(w.turn, 'them');
  assert.equal(w.shot(false), 'letter');
  assert.equal(w.text('them'), 'H····');
  assert.equal(w.turn, 'you');
  assert.equal(w.shot(false), 'miss');
  assert.equal(w.turn, 'them');
  w.shot(true);
  assert.equal(w.turn, 'you');
  assert.equal(w.shot(true), 'matched');
  assert.equal(w.turn, 'them');
  for (let i = 0; i < 5; i++) {
    w.shot(true);
    assert.equal(w.over, null);
    w.shot(false);
  }
  assert.equal(w.text('you'), WORD);
  assert.equal(w.over, 'them');
  assert.ok(aimOf(2) > aimOf(9));
});
test('every fish can be caught at its time, big ones rarely, and nothing is worth nothing', () => {
  for (const k in FISH) {
    const f = FISH[k],
      now =
        f.when === 'night' ? { hour: 23 } : f.when === 'dusk' ? { hour: 19 } : { hour: 12, rain: f.when === 'rain' };
    let got = false;
    for (let a = 0; a < 1; a += 0.002) got ||= catchOf(a, 0.5, now).kind === k;
    assert.ok(got, k);
  }
  for (let a = 0; a < 1; a += 0.01) {
    const c = catchOf(a, a, { hour: 12 });
    assert.ok(!FISH[c.kind].when);
    assert.ok(worth(c) > 0);
  }
  assert.ok(catchOf(0, 0.5).kilos < FISH.roach.kilos[0] + 0.3);
  assert.ok(wait(0.5, { hour: 19, rain: true }) < wait(0.5));
  assert.equal(worth({ kind: 'constructor' }) || 0, 0);
});
test('a line snaps when it is held through everything, and brings the fish in when one lets go', () => {
  const run = (c, f) => {
    const s = { line: 9, pull: 0.35, slack: 0, t: 1 };
    for (let i = 0; i < 60 * 90; i++) {
      const e = reel(s, f(s), 1 / 60, c);
      if (e) return [e, i / 60];
    }
    return ['none', 90];
  };
  for (const k in FISH) {
    const c = { kind: k, kilos: FISH[k].whole ? 0 : FISH[k].kilos[1] };
    const [e, t] = run(c, (s) => s.pull < 0.72);
    assert.equal(e, 'in', k + ' ' + t);
    assert.ok(t < 50 && t > 2.5, k + ' ' + t);
  }
  assert.equal(run({ kind: 'pike', kilos: 9 }, () => true)[0], 'snap');
  assert.equal(run({ kind: 'pike', kilos: 9 }, () => false)[0], 'lost');
  assert.ok(tug({ kind: 'pike', kilos: 11 }, 1) > tug({ kind: 'roach', kilos: 0.3 }, 1));
});
test('there are jetties in every valley, over the water and away from the road', () => {
  for (const iz of [-3, -2, 7, 8]) {
    let n = 0;
    for (let ix = -8; ix < 8; ix++) n += !!jettyAt({ ix, iz, x: ix * 54, z: iz * 54 });
    if ([-3, -2].includes(iz)) assert.ok(n >= 2, iz + ': ' + n);
  }
  assert.equal(jettyAt({ ix: 0, iz: 0, x: 0, z: 0 }), null);
});
test('Please Queue: grows with everybody met, ends at the wall and in itself', () => {
  const q = new Queue(rand(1));
  q.food = [7, 7];
  q.step(0.2);
  assert.equal(q.score, 10);
  assert.equal(q.body.length, 4);
  q.step(0.01, { y: 1 });
  assert.equal(q.next.length, 0, 'no turning back');
  for (let i = 0; i < 20 && !q.over; i++) {
    q.food = [0, 0];
    q.step(0.2);
  }
  assert.ok(q.over);
});
test('Mind The Cars: one step a press, points for getting across, three lives', () => {
  const g = new Crossing(rand(2));
  g.step(0.01, { y: -1 });
  g.step(0.01, { y: -1 });
  assert.equal(g.y, 11);
  g.road = [];
  for (let i = 0; i < 11; i++) {
    g.step(0.01);
    g.step(0.01, { y: -1 });
  }
  assert.equal(g.level, 2);
  assert.ok(g.score >= 160);
  for (let i = 0; i < 3; i++) {
    g.left = 0;
    g.step(0.01);
    g.step(1);
  }
  assert.ok(g.over);
});
test('Office Hours: a player who follows the ball clears a floor', () => {
  const g = new Windows(rand(4));
  for (let i = 0; i < 60 * 240 && g.level < 2 && !g.over; i++)
    g.step(1 / 60, { x: Math.abs(g.ball.x - g.x) > 5 ? g.ball.x - g.x : 0, go: true });
  assert.equal(g.level, 2);
  const h = new Windows(rand(4));
  for (let i = 0; i < 60 * 120 && !h.over; i++) h.step(1 / 60, { x: 1 });
  assert.ok(h.over);
});
test('tables of the machines put the player where they belong', () => {
  for (const k in MACHINES) {
    assert.equal(scores(k).length, 5);
    const top = MACHINES[k].table[0][1];
    assert.ok(!beaten(k, top) && beaten(k, top + 1));
    assert.ok(scores(k, top + 1)[0].you);
    assert.ok(!scores(k, top)[0].you);
  }
  const s = new Set();
  for (let i = 0; i < 20; i++) s.add(machine(i * 0.8, 3));
  assert.equal(s.size, 3);
});
test('records are repaired, and unknown ones are left out', () => {
  const b = book({
    races: { rush: { won: 2, best: 'x' } },
    solo: -4,
    fish: { pike: { n: 2, kilos: 7 }, cat: { n: 1 } },
    arcade: { queue: 50 },
    purse: ['queue', 'x'],
  });
  assert.deepEqual(b.races.rush, { won: 2, best: 0 });
  assert.equal(b.solo, 0);
  assert.deepEqual(Object.keys(b.fish), ['pike']);
  assert.deepEqual(b.purse, ['queue']);
  assert.deepEqual(book(null).purse, []);
  assert.equal(reward(3), 0);
  assert.ok(reward(20) > 0);
});
