// Fires, the newspaper and favours: their rules.
import test from 'node:test';
import assert from 'node:assert/strict';
import { burn, Blaze, lob, risky, FUEL, JET, HAND, GRAVITY } from '../dist/story/fire.js';
import { STORIES, SMALL, ADS, SKY, merge, edition, issue, lines, EXTRA } from '../dist/ui/paper.js';
import { FAVOURS, SAYINGS, able, offer, words, options } from '../dist/people/favours.js';
import { WEATHER } from '../dist/world/storm.js';
import { JOBS, settle } from '../dist/people/census.js';
const stream = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

test('a fire grows by itself, and two hoses beat it', () => {
  let b = new Blaze(0.12);
  for (let t = 0; t < 60; t++) assert.equal(b.step(1), null);
  assert.ok(b.heat > 0.6 && b.heat <= 1);
  let t = 0;
  while (!b.step(1, JET * 2) && t < 200) t++;
  assert.ok(t > 8 && t < 60, 'brigade: ' + t);
  b = new Blaze(0.7);
  t = 0;
  while (!b.step(1, HAND) && t < 200) t++;
  assert.ok(t < 60, 'player: ' + t);
  assert.ok(burn(0.5, 1, { rain: 1 }) < burn(0.5, 1));
  assert.ok(burn(0.5, 1, { water: JET }) < 0.52);
  b = new Blaze(0.5);
  t = 0;
  while (!b.step(1) && t < 2000) t++;
  assert.ok(t > FUEL * 0.8 && t < FUEL * 3, 'burns out: ' + t);
  assert.ok(risky('bakery') > risky('house') && !risky('hospital'));
});
test('water lands where it is aimed', () => {
  const a = [1, 1.2, 3],
    b = [9, 6, -4],
    [x, y, z, T] = lob(a, b);
  assert.ok(Math.hypot(a[0] + x * T - b[0], a[1] + y * T - (GRAVITY / 2) * T * T - b[1], a[2] + z * T - b[2]) < 1e-9);
});

const people = [
    { name: 'Ana Bo', role: 'Baker', shop: 'The Loaf', foe: { name: 'Cy Do', why: 'copies my hat' } },
    { name: 'Cy Do', role: 'Chef', shop: 'Fork' },
    { name: 'Eve Fi', role: 'Nurse', shop: 'St. Mild' },
  ],
  c = { now: 3 * 24 + 9, seed: 5, people, lack: null, sky: 'fog' };
test('the paper tells what happened the day before, the biggest thing first', () => {
  const E = [
      { kind: 'mended', t: 60, n: 40 },
      { kind: 'fire', t: 62, place: 'The Loaf', how: 'out', saved: 'Ana Bo', say: 'Cy Do' },
      { kind: 'fire', t: 5, place: 'Old news' },
      { kind: 'blast', t: 61, place: 'Fork' },
      { kind: 'blast', t: 61.2, place: 'Fork' },
    ],
    P = edition(E, c);
  assert.equal(P.stories[0].kind, 'fire');
  assert.match(P.stories[0].text, /Ana Bo/);
  assert.equal(P.stories[0].said.who, 'Cy Do');
  assert.ok(!P.stories.some((s) => /Old news/.test(s.title + s.text)));
  assert.equal(P.extra, false);
  assert.ok(P.true);
  assert.deepEqual(P, edition(E, c));
  assert.equal(merge(E).find((e) => e.kind === 'blast').n, 2);
  assert.equal(issue(30), 1);
  assert.equal(issue(29.9), 0);
});
test('a big story brings an extra the same day, a small one waits', () => {
  const t = c.now - EXTRA - 0.1;
  assert.ok(edition([{ kind: 'fire', t, place: 'Fork' }], c).extra);
  assert.ok(!edition([{ kind: 'fire', t: c.now - 0.1, place: 'Fork' }], c).extra);
  assert.ok(!edition([{ kind: 'hurt', t }], c).extra);
  assert.notEqual(edition([{ kind: 'fire', t, place: 'Fork' }], c).key, edition([], c).key);
});
test('there is always a whole paper, and no gap in it', () => {
  for (let d = 0; d < 60; d++) {
    const kinds = Object.keys(STORIES),
      e = [0, 1, 2].map((i) => ({
        kind: kinds[(d + i * 5) % kinds.length],
        t: d * 24 + 1,
        how: ['burnt', 'out', 'lost', 'caught'][d % 4],
        hurt: d % 3 ? null : 'Ana Bo',
        saved: d % 2 ? 'Cy Do' : null,
        helped: !(d % 5),
        n: 1 + (d % 12),
      })),
      P = edition(e, {
        now: d * 24 + 7,
        seed: d * 7,
        people: d === 7 ? [] : people,
        lack: d % 2 ? { shop: 'Fork', what: 'bread' } : null,
        sky: Object.keys(WEATHER)[d % 5],
      });
    assert.ok(P.stories.length >= 6, 'day ' + d);
    assert.equal(P.ads.length, 4);
    for (const s of P.stories) {
      assert.ok(s.title && s.text);
      assert.doesNotMatch(s.title + s.text, /[{}]|undefined|null|NaN|—/);
    }
    assert.equal(new Set(P.stories.map((s) => s.title)).size, P.stories.length);
  }
  for (const k of Object.keys(WEATHER)) assert.ok(SKY[k], k);
  assert.ok(edition([], { now: 3, seed: 1, people: [] }).stories.length);
  assert.ok(new Set(ADS).size === ADS.length && SMALL.length > 8);
  assert.deepEqual(lines('one two three', 7), ['one two', 'three']);
});

const P = {
    id: 'a',
    name: 'Ana Bo',
    kind: 'worker',
    use: 'bakery',
    friends: ['b'],
    kin: ['k'],
    foe: { id: 'f', why: 'copies my hat' },
  },
  all = {
    a: P,
    b: { id: 'b', name: 'Be', kind: 'worker' },
    k: { id: 'k', name: 'Kid', kind: 'child' },
    f: { id: 'f', name: 'Foe', kind: 'retired' },
  },
  ctx = (out = {}) => ({
    find: (i) => all[i] || null,
    out: (i) => out[i] || null,
    shops: [{ use: 'flowers' }, { use: 'factory' }, { use: 'bakery' }],
  });
test('residents only ask for what can be done', () => {
  assert.deepEqual(able(P, ctx()), ['parcel', 'goods', 'peace', 'picture']);
  assert.deepEqual(able(P, ctx({ b: 'dead', f: 'dead' })), ['goods']);
  assert.ok(!able(P, ctx({ b: 'hurt' })).includes('picture'));
  assert.deepEqual(able(all.k, ctx()), []);
  for (let i = 0; i < 200; i++) {
    const o = offer(P, ctx(), 10, stream(i));
    assert.ok(o.until > 10 && o.pay > 0 && o.pay % 5 === 0);
    if (o.kind === 'goods') assert.equal(o.what, 'flowers');
    else assert.ok(o.to && o.to !== 'k');
    const F = FAVOURS[o.kind];
    for (const s of [F.ad, ...F.ask, ...F.done])
      assert.doesNotMatch(words(s, o, ctx()), /[{}]|undefined|somebody\b.*\{/);
  }
  assert.equal(offer(P, ctx({ f: 'dead' }), 0, stream(1), 'peace'), null);
});
test('the message is always among the three answers', () => {
  for (let i = 0; i < 50; i++) {
    const s = SAYINGS[i % SAYINGS.length],
      L = options(s, stream(i));
    assert.equal(L.length, 3);
    assert.equal(new Set(L).size, 3);
    assert.ok(L.includes(s));
  }
});
