// The permanent residents: who they are, what they think of the player, and what the shops have. And: nobody in the game says anything they should not.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { own as sources } from './sources.mjs';
import {
  Census,
  settle,
  dayOf,
  doing,
  dressed,
  shifts,
  quarter,
  stream,
  JOBS,
  FUN,
  hobby,
} from '../dist/people/census.js';
import { Bonds, mood, MOODS, HARM, travels, AGAIN } from '../dist/people/bonds.js';
import { Ledger, GOODS, KEY, bare, short, LOW } from '../dist/people/trade.js';
import { says, about, ALL } from '../dist/people/chatter.js';
import { USES, isOpen } from '../dist/buildings/purposes.js';
import { MAKERS, WAGES } from '../dist/player/jobs.js';

const uses = [
  'cafe',
  'bakery',
  'school',
  'house',
  'apartments',
  'office',
  'warehouse',
  'grocery',
  'hospital',
  'factory',
];
const layout = (ix, iz) => ({
  ix,
  iz,
  x: ix * 54,
  z: iz * 54,
  park: (ix + iz) % 5 === 0,
  bs:
    (ix + iz) % 5 === 0
      ? []
      : [0, 1, 2].map((i) => ({
          i,
          use: uses[Math.abs(ix * 7 + iz * 3 + i) % uses.length],
          n: 4,
          name: 'NAME ' + ix + iz + i,
          x: 0,
          z: 0,
          w: 16,
          d: 16,
        })),
});
const city = () => new Census(layout, 42).get(0, 0);

test('the same seed gives the same people, wherever the player comes from', () => {
  const a = city(),
    b = city(),
    plain = (Q) => JSON.stringify(Q.people);
  assert.equal(plain(a), plain(b));
  assert.notEqual(plain(a), JSON.stringify(new Census(layout, 43).get(0, 0).people));
  assert.equal(quarter(-3), 0);
  assert.equal(quarter(2), 0);
  assert.equal(quarter(3), 1);
  assert.equal(new Set(a.people.map((p) => p.id)).size, a.people.length);
  const c = new Census(layout, 42),
    p = a.people[50];
  assert.equal(c.find(p.id).name, p.name);
  assert.equal(c.find('nobody'), null);
});
test('every job is filled in every shift, and everybody lives somewhere', () => {
  const Q = city();
  for (const k in JOBS) assert.ok(USES[k], k);
  for (const k in KEY)
    assert.ok(
      JOBS[k].some((j) => j[0] === KEY[k]),
      k,
    );
  for (const s of Q.spots) {
    if (!KEY[s.use]) continue;
    const L = Q.people.filter((p) => p.role === KEY[s.use] && p.work.k === s.at.k && p.work.i === s.at.i);
    for (let h = 0; h < 24; h += 0.5)
      if (isOpen(s.use, h) && isOpen(s.use, (h + 0.5) % 24))
        assert.ok(
          L.some((p) => {
            const [a, l] = p.shift;
            return (h - a + 24) % 24 < l;
          }),
          s.use + ' at ' + h,
        );
  }
  assert.ok(Q.people.every((p) => p.home && p.name));
  for (const u in JOBS) for (const [a, l] of shifts(u)) assert.ok(l <= 13 && a >= 0, u);
  for (const f of FUN) assert.ok(hobby({ likes: f }), f);
});
test('families and friends know about each other', () => {
  const Q = city(),
    at = (id) => Q.at.get(id);
  for (const p of Q.people) {
    for (const k of p.kin) {
      assert.ok(at(k).kin.includes(p.id));
      assert.equal(at(k).home.k, p.home.k);
    }
    for (const f of p.friends) {
      assert.ok(at(f).friends.includes(p.id));
      assert.notEqual(p.foe?.id, f);
    }
    if (p.foe) assert.equal(at(p.foe.id).foe.id, p.id);
  }
  assert.ok(Q.people.some((p) => p.kin.length));
  assert.ok(Q.people.some((p) => p.foe));
  assert.ok(Q.people.filter((p) => p.kind === 'child').every((p) => p.kin.length));
});
test('a day begins and ends at home, with work in between', () => {
  const Q = city();
  for (const p of Q.people) {
    const D = dayOf(p, Q);
    assert.equal(D[0].what, 'home');
    assert.equal(D.at(-1).what, 'sleep');
    for (let i = 1; i < D.length; i++) assert.ok(D[i].t >= D[i - 1].t);
    assert.ok(D.at(-1).t < 24, p.id);
    if (p.shift) {
      const [s, l] = p.shift,
        h = (s + l * 0.1) % 24;
      assert.equal(doing(p, h, Q).what, 'work', p.id);
      if (p.kind === 'worker') assert.ok(dressed(p, h, Q));
      assert.ok(!dressed(p, (p.up + 22.5) % 24, Q) || l > 9, p.id);
    }
  }
});
test('somebody new takes the place of a person who died', () => {
  const c = new Census(layout, 42),
    p = c.get(0, 0).people[10],
    was = { ...p };
  const n = c.replace(p.id);
  assert.equal(n.id, was.id);
  assert.equal(n.role, was.role);
  assert.notEqual(n.seed, was.seed);
  assert.ok(n.fresh);
  const again = new Census(layout, 42);
  again.changed.set(p.id, 1);
  assert.equal(again.find(p.id).name, n.name);
});
test('a chat counts once in a while, and hurting somebody hurts the family too', () => {
  const B = new Bonds(),
    p = { id: 'a', kin: ['k'], friends: ['f'], foe: { id: 'x' } };
  assert.ok(B.chat('a', 10));
  assert.ok(!B.chat('a', 10.5));
  assert.ok(B.chat('a', 10 + AGAIN));
  assert.equal(B.met('a'), 2);
  const C = new Bonds();
  C.harm(p, 'attack', 5, true, ['m']);
  assert.equal(C.mood('a'), 'enemy');
  assert.equal(C.mood('k'), 'enemy');
  assert.equal(C.mood('f'), 'cold');
  assert.equal(C.mood('m'), 'none');
  assert.ok(C.of('x') > 0);
  assert.equal(C.list.get('k').why, 'attack:a');
  const D = new Bonds();
  D.harm(p, 'attack', 5, false);
  assert.equal(D.of('k'), 0);
  assert.ok(Object.keys(MOODS).includes(mood(0)));
  for (const k in HARM) assert.ok(HARM[k] < 0);
});
test('news needs time, and does not reach whoever is not spoken to', () => {
  const P = {
      a: { id: 'a', kin: ['k'], friends: ['f'], foe: { id: 'x' } },
      k: { id: 'k', kin: ['a'], friends: ['g', 'x'], foe: null },
      f: { id: 'f', kin: [], friends: ['a'], foe: null },
    },
    find = (i) => P[i] || null,
    go = (id) => travels(P[id], find, () => ['m']);
  const t = go('a');
  assert.equal(t.get('a'), 0);
  assert.ok(t.get('k') < t.get('f'));
  assert.ok(t.get('g') > t.get('k'));
  assert.ok(!t.has('x'));
  const B = new Bonds();
  B.saw('a', 'attack', null, 10);
  assert.equal(B.heard('k', 10.5, go), null);
  assert.equal(B.heard('k', 14, go).what, 'attack');
  assert.equal(B.heard('k', 90, go), null);
  const again = new Bonds(JSON.parse(JSON.stringify(B.pack())));
  assert.equal(again.heard('k', 14, go).what, 'attack');
  assert.doesNotThrow(() => new Bonds({ list: 'x', news: [1, null] }));
});
test('no baker, no bread; no bread, nothing at the café', () => {
  const S = [
      { key: 'c', use: 'cafe', ix: 0, iz: 0, seed: 9 },
      { key: 'b', use: 'bakery', ix: 1, iz: 0, seed: 5 },
    ],
    run = (L, on, n) => {
      for (let h = 0; h < n; h++) L.hour(S, h % 24, (s) => on(s));
    };
  const L = new Ledger();
  run(L, () => true, 96);
  assert.ok(L.stock(S[0]) > 1);
  const M = new Ledger();
  run(M, (s) => s.use !== 'bakery', 120);
  assert.ok(M.stock(S[0]) < 3, String(M.stock(S[0])));
  // Without a bakery in the quarter the bread comes from outside.
  const O = new Ledger();
  for (let h = 0; h < 96; h++) O.hour([S[0]], h % 24, () => true);
  assert.ok(O.stock(S[0]) > 1);
  assert.ok(!O.sale({ ...S[0], key: 'z' }, 1e6));
  assert.equal(bare('cafe', 0), 1);
  assert.equal(bare('cafe', GOODS.cafe.cap), 0);
  assert.ok(short('cafe', GOODS.cafe.cap * LOW - 1));
  assert.ok(!short('factory', 0));
  for (const k in GOODS) if (GOODS[k].from) assert.ok(MAKERS.includes(GOODS[k].from) || GOODS[k].from === 'grocery', k);
  assert.ok(WAGES.van.poor[0] < WAGES.van.good[0]);
  assert.equal(new Ledger([['q', 5], ['r', -1], 3]).n.size, 1);
});
test('residents talk in whole sentences', () => {
  const Q = city(),
    r = stream(7),
    find = (id) => Q.at.get(id) || null;
  let n = 0;
  for (const p of Q.people.slice(0, 150))
    for (const mood of Object.keys(MOODS))
      for (const what of ['home', 'way', 'back', 'visit', 'lunch', 'ward']) {
        const l = says(
          p,
          {
            mood,
            why: 'attack:' + (p.kin[0] || ''),
            find,
            out: (id) => (id === p.friends[0] ? 'hurt' : id === p.kin[0] ? 'dead' : null),
            doing: { what, who: p.friends[0] },
            lack: { shop: 'LARK', what: 'bread' },
          },
          r,
        );
        if (l) {
          n++;
          assert.doesNotMatch(l, /[{}]|undefined|null/, l);
        }
      }
  assert.ok(n > 500);
  assert.doesNotMatch(about(Q.people[0]), /undefined|null/);
  assert.ok(ALL.length > 10);
});
// The rule of the house: no profanity, no foul language, nothing sexual, and no holy names taken in vain. It holds for every word in the game, comments included.
test('nobody in the game uses foul language', () => {
  const BAD =
      /\b(hell|damn\w*|dammit|crap\w*|shit\w*|fuck\w*|bitch\w*|bastard\w*|ass|asses|asshole\w*|arse|arses|bugger\w*|bollocks|bloody|piss\w*|dick\w*|cock|cocks|slut\w*|whore\w*|sex|sexy|sexual\w*|porn\w*|nude|naked|erotic\w*|boob\w*|god|gods|goddamn\w*|omg|jesus|christ|lord|jeez|heck)\b/i,
    root = new URL('../', import.meta.url);
  const own = sources(/\.(js|html|css)$/).concat(new URL('README.md', root));
  assert.ok(own.length > 130);
  for (const f of own)
    for (const [i, l] of readFileSync(f, 'utf8').split('\n').entries()) {
      const m = BAD.exec(l);
      assert.ok(!m, `${f.pathname.split('/').at(-1)}:${i + 1} says "${m?.[0]}"`);
    }
});
