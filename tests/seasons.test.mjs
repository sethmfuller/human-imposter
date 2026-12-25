import test from 'node:test';
import assert from 'node:assert/strict';
import {
  YEAR,
  SEASONS,
  yearDay,
  seasonOf,
  trees,
  degrees,
  freezing,
  shortness,
  sunHour,
  Ground,
  plough,
  cleared,
  SQUARES,
  SPAN,
} from '../dist/world/seasons.js';
import { Forecast, WEATHER, wet, snowing, frozen, sight } from '../dist/world/storm.js';
import { KITS } from '../dist/people/wardrobe.js';
import { drive, HANDLING } from '../dist/vehicles/drive.js';
test('a year has all four seasons, and a new world begins in summer', () => {
  const seen = [];
  for (let d = 0; d < YEAR; d++) {
    const s = seasonOf(yearDay(d));
    if (seen.at(-1) !== s) seen.push(s);
  }
  assert.deepEqual(seen, Object.keys(SEASONS));
  assert.equal(seasonOf(yearDay(0, 10)), 'summer');
  assert.equal(yearDay(YEAR * 3 + 2, 12), 2.5);
});
test('leaves turn before they fall, and come back; nothing jumps', () => {
  let was = trees(0);
  for (let t = 0; t <= YEAR; t += 0.02) {
    const k = trees(t % YEAR);
    for (const n of ['fall', 'bare', 'bloom', 'fresh']) {
      assert.ok(k[n] >= 0 && k[n] <= 1);
      if (n !== 'fall' || k.bare < 1) assert.ok(Math.abs(k[n] - was[n]) < 0.05 || was.bare === 1, n + ' at ' + t);
    }
    if (k.bare > 0.02 && t < 8) assert.ok(k.fall > 0.5);
    was = k;
  }
  const s = trees(1),
    w = trees(10),
    p = trees(14);
  assert.deepEqual(s, { fall: 0, bare: 0, bloom: 0, fresh: 0 });
  assert.equal(w.bare, 1);
  assert.ok(p.bare < 0.1 && p.bloom > 0.9);
});
test('it is cold in winter and only then', () => {
  for (let t = 0; t < YEAR; t += 0.1) {
    if (freezing(t)) assert.ok(t > 7.5 && t < 12.5, 'at ' + t);
    if (seasonOf(t) === 'summer') assert.ok(degrees(t, 14) > 18);
  }
  assert.ok(freezing(8.3) && freezing(11.7));
  assert.ok(degrees(10, 3) < -5);
});
test('winter days are shorter, and the clock never runs backwards', () => {
  for (const k of [0, 0.5, 1]) {
    let was = -1;
    for (let h = 0; h < 24; h += 0.05) {
      const v = sunHour(h, k);
      assert.ok(v > was && v >= 0 && v <= 24);
      was = v;
    }
  }
  for (let h = 0; h < 24; h += 0.5) assert.ok(Math.abs(sunHour(h, 0) - h) < 1e-9);
  assert.ok(sunHour(6.5, 1) < 5.6);
  assert.ok(sunHour(18, 1) > 19.7);
  assert.ok(shortness(2) < 1e-9 && shortness(10) > 0.999);
});
test('snow settles, is worn down by wheels, turns to slush and melts', () => {
  const g = new Ground();
  g.step(120, { falling: 1, temp: -4 });
  assert.ok(g.snow > 0.6 && g.road > 0.6);
  const road = g.road;
  let most = 0;
  for (let i = 0; i < 60; i++) {
    g.step(5, { temp: -4 });
    most = Math.max(most, g.slush);
  }
  assert.ok(g.snow > 0.6, 'it stays while it is cold');
  assert.ok(g.road < road);
  assert.ok(g.ruts === 1 && most > 0.6);
  for (let i = 0; i < 400; i++) g.step(5, { temp: 9 });
  assert.deepEqual(g.pack(), { snow: 0, road: 0, ruts: 0, slush: 0 });
  assert.equal(g.wet, 0);
  const b = new Ground({ snow: 7, road: 'x', slush: 0.5 });
  assert.deepEqual([b.snow, b.road, b.slush], [1, 0, 0.5]);
});
test('a snowy street is slippery, and still lets everybody drive', () => {
  const g = new Ground({ snow: 1, road: 1 });
  assert.ok(g.slick > 1);
  const h = HANDLING.sedan,
    c = { speed: 0, side: 0, steer: 0, spin: 0, yaw: 0 };
  for (let i = 0; i < 600; i++) Object.assign(c, drive(c, h, { throttle: 1, wet: g.slick }, 1 / 60) || {});
  assert.ok(c.speed > 8, 'only ' + c.speed);
  assert.ok(new Ground({ road: 1, ruts: 1 }).slick < g.slick);
});
test('a plough clears where it has been, and the map repeats without a seam', () => {
  const m = new Uint8Array(SQUARES * SQUARES);
  assert.ok(plough(m, -28.75, 100));
  assert.ok(cleared(m, -28.75, 100) > 0.9);
  assert.equal(cleared(m, -28.75, 130), 0);
  assert.ok(cleared(m, -28.75 + SPAN, 100 - SPAN) > 0.9);
  assert.equal(plough(m, -28.75, 100), false);
});
test('in the cold, rain falls as snow', () => {
  let n = 11;
  const r = () => (n = (n * 16807) % 2147483647) / 2147483647,
    f = new Forecast(r),
    seen = new Set();
  f.cold = () => true;
  for (let i = 0; i < 60000; i++) {
    const k = f.step(1);
    if (k) {
      seen.add(k);
      assert.ok(!wet(k), k);
    }
  }
  assert.ok(seen.has('snow') && seen.has('blizzard'));
  f.cold = () => false;
  for (let i = 0; i < 60000; i++) {
    const k = f.step(1);
    if (k) assert.equal(snowing(k), 0);
  }
  for (const k in WEATHER) assert.ok(WEATHER[frozen(k, true)] && WEATHER[frozen(k, false)]);
  assert.ok(sight(0, 0, 0, 1.8) < sight(0, 0, 0, 1) && sight(0, 0, 0, 1) < 1);
  assert.equal(KITS.at(-1), 'parka');
});
