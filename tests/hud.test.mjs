import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { own, source as read } from './sources.mjs';
import {
  tidy,
  START,
  MODES,
  HOLD,
  visible,
  bearing,
  rim,
  pick,
  sector,
  arc,
  Feed,
  roll,
  reach,
  hint,
} from '../dist/ui/hud.js';
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, a + ' is not ' + b);

test('HUD: settings that make no sense become sensible ones', () => {
  assert.deepEqual(tidy(null), START);
  assert.deepEqual(tidy({ show: 'toString', size: 'big', turn: 1 }), START);
  assert.deepEqual(tidy({ show: 'min', size: 112, turn: false }), { show: 'min', size: 110, turn: false });
  assert.equal(tidy({ size: 999 }).size, 130);
  assert.equal(tidy({ size: 1 }).size, 80);
  assert.ok(MODES.auto && MODES.full && MODES.min);
});

test('HUD: parts fade when nothing changes, and come back when they matter or Tab is held', () => {
  for (const id of Object.keys(HOLD)) {
    assert.ok(visible('auto', id, HOLD[id] - 0.1));
    assert.ok(!visible('auto', id, HOLD[id] + 0.1));
    assert.ok(visible('auto', id, 999, true));
    assert.ok(visible('min', id, 999, false, true));
    assert.ok(!visible('min', id, 0));
    assert.ok(visible('full', id, 999));
  }
});

test('HUD: threats are shown on the side they are on', () => {
  for (const yaw of [0, 1, -2.4, 5]) {
    const f = [-Math.sin(yaw), -Math.cos(yaw)],
      r = [Math.cos(yaw), -Math.sin(yaw)];
    near(bearing(...f, yaw), 0);
    near(bearing(...r, yaw), Math.PI / 2);
    near(bearing(-r[0], -r[1], yaw), -Math.PI / 2);
    near(Math.abs(bearing(-f[0], -f[1], yaw)), Math.PI);
  }
});

test('HUD: marks far away wait on the rim of the radar, in the right direction', () => {
  assert.deepEqual(rim(3, 4, 10), [3, 4, false]);
  const [x, y, off] = rim(30, -40, 10);
  near(x, 6);
  near(y, -8);
  assert.ok(off);
  assert.deepEqual(rim(0, 0, 10), [0, 0, false]);
  assert.ok(reach(0) < reach(20) && reach(20) < reach(30) && reach(99) === reach(30) && reach(-20) === reach(20));
});

test('HUD: the wheel gives back the field that is pointed at', () => {
  assert.equal(pick(3, 3, 6), -1);
  assert.equal(pick(0, -90, 0), -1);
  for (const n of [2, 4, 5, 6])
    for (let i = 0; i < n; i++)
      for (const off of [-0.45, 0, 0.45]) {
        const a = ((i + off) / n) * Math.PI * 2;
        assert.equal(pick(Math.sin(a) * 90, -Math.cos(a) * 90, n), i);
      }
  for (const n of [4, 6]) for (let i = 0; i < n; i++) assert.ok(!/NaN/.test(sector(i, n, 92, 205)));
  assert.match(arc(96, -2.75, -0.4), / 0 1 /);
  assert.match(arc(96, 2.75, 0.4), / 0 0 /);
});

test('HUD: messages wait in line, and the same one is not repeated', () => {
  const f = new Feed(3);
  f.add('a');
  f.add('b');
  f.add('a');
  assert.deepEqual(
    f.items.map((i) => [i.text, i.times]),
    [
      ['a', 2],
      ['b', 1],
    ],
  );
  f.add('c');
  f.add('d');
  assert.deepEqual(
    f.items.map((i) => i.text),
    ['b', 'c', 'd'],
  );
  assert.equal(f.tick(0.1), false);
  assert.equal(f.tick(9), true);
  assert.equal(f.items.length, 0);
  assert.ok(
    Feed.lasts('Ok') < Feed.lasts('A sentence that takes a little longer to read') && Feed.lasts('x'.repeat(500)) < 7,
  );
});

test('HUD: money runs to its new amount and gets there', () => {
  for (const [a, b] of [
    [0, 12500],
    [900, 0],
    [5, 6],
  ]) {
    let v = a,
      n = 0;
    while (v !== b && n < 400) {
      const w = roll(v, b, 1 / 60);
      assert.ok(Math.abs(b - w) < Math.abs(b - v));
      v = w;
      n++;
    }
    assert.equal(v, b);
    assert.ok(n < 150, n);
  }
});

test('HUD: a hint is split into key, action and the rest', () => {
  assert.deepEqual(hint('E · Talk to Ada · reading · baker'), {
    key: 'E',
    what: 'Talk to Ada',
    more: 'reading · baker',
  });
  assert.deepEqual(hint('Exposed'), { key: '', what: 'Exposed', more: '' });
  assert.deepEqual(hint(''), { key: '', what: '', more: '' });
});

test('HUD: every element the game asks for exists once', () => {
  const html = read('index.html'),
    ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, ids.filter((x, i) => ids.indexOf(x) !== i).join());
  for (const m of read('hud.js').matchAll(/\$\('([\w-]+)'\)/g)) assert.ok(ids.includes(m[1]), m[1]);
  for (const u of own())
    for (const m of readFileSync(u, 'utf8').matchAll(
      /(?<![\w$])\$\('([\w-]+)'\)\.(?:textContent|onclick|classList|style)/g,
    ))
      assert.ok(ids.includes(m[1]), m[1] + ' in ' + u.pathname);
});
