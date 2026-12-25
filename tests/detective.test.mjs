// Inspectors: what witnesses remember, the sketch, and how a case goes cold.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Case,
  traits,
  recall,
  likeness,
  words,
  wrong,
  TRAITS,
  GRAVE,
  OPEN,
  PRINT,
  KNOWN,
  LIKE,
  ALL,
} from '../dist/story/detective.js';
import {
  START,
  DRESSED,
  dressed,
  HATS,
  GLASSES,
  HAIR,
  BEARDS,
  TOPS,
  LEGS,
  CLOTHS,
  DYES,
  SKINS,
} from '../dist/player/look.js';
import { DEEDS } from '../dist/player/disguise.js';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const look = { ...START, hat: 'cap', glasses: 'round' };
const full = (l, r = rng(3)) => {
  const s = {};
  for (let i = 0; i < 20; i++) {
    const m = recall(l, s, r, 0);
    if (!m) break;
    s[m.k] = m.v;
  }
  return s;
};
test('everything somebody can wear can be put into words', () => {
  const T = {
    hat: [...Object.keys(HATS), 'peak', 'helmet'],
    glasses: Object.keys(GLASSES),
    hair: Object.keys(HAIR),
    beard: Object.keys(BEARDS),
    top: Object.keys(TOPS),
    legs: Object.keys(LEGS),
    colour: CLOTHS.map((c) => c[0].toLowerCase()),
    dye: DYES.map((c) => c[0].toLowerCase()),
    skin: SKINS.map((c) => c[0].toLowerCase()),
  };
  for (const k in TRAITS)
    for (const v of T[k]) {
      const w = words(k, v);
      assert.ok(w && !/undefined/.test(w), k + ' ' + v);
    }
});
test('witnesses name striking things first, and are sometimes wrong', () => {
  const r = rng(11);
  let hat = 0,
    bad = 0;
  for (let i = 0; i < 600; i++) {
    const m = recall(look, {}, r);
    if (['hat', 'glasses', 'colour'].includes(m.k)) hat++;
    if (m.v !== traits(look)[m.k]) bad++;
  }
  assert.ok(hat > 300, hat + '');
  assert.ok(bad > 40 && bad < 120, bad + '');
});
test('the sketch fits its owner, and not somebody who has changed', () => {
  const s = full(look);
  assert.equal(likeness(s, look), 1);
  const other = { ...look, hat: 'none', glasses: 'none', hair: 'long', dye: 5, topC: 2, top: 'jacket' };
  assert.ok(likeness(s, other) < LIKE);
  assert.ok(likeness(s, dressed(look, 'vest')) < KNOWN);
  for (const k in DRESSED) assert.ok(likeness(s, dressed(look, k)) < 1);
});
test('two features are nobody', () => assert.equal(likeness({ hat: 'cap', glasses: 'round' }, look), 0));
test('a case opens only when somebody saw something grave', () => {
  const c = new Case();
  assert.equal(c.deed('shot', 0, 0, 5, look, 0), false);
  assert.equal(c.deed('jump', 0, 0, 5, look, 3), false);
  assert.equal(c.deed('strip', 0, 0, 5, look, 1), false);
  assert.ok(!c.open);
  assert.equal(c.deed('attack', 1, 2, 5, look, 2, ['7']), true);
  assert.ok(c.open && c.heat >= OPEN && c.next > 5);
  assert.deepEqual(c.eyes, ['7']);
  assert.equal(c.deed('shot', 1, 2, 5.1, look, 1), false);
  for (const k in GRAVE) assert.ok(DEEDS[k], k);
});
test('three features make a sketch, and time closes the case', () => {
  const c = new Case();
  c.deed('attack', 0, 0, 0, look, 1);
  const r = rng(5);
  let n = 0;
  for (let i = 0; i < PRINT; i++) {
    const m = recall(look, c.sketch, r, 0);
    if (c.hear(m.k, m.v)) n++;
  }
  assert.equal(n, 1);
  assert.ok(c.printed);
  let h = 0;
  while (!c.cool(1)) {
    h++;
    assert.ok(h < 100);
  }
  assert.ok(h > 8 && h < 48, h + '');
  assert.ok(!c.open && !c.printed && !Object.keys(c.sketch).length);
});
test('a false hint makes the sketch less like you', () => {
  const s = full(look),
    a = likeness(s, look);
  s.hat = wrong('hat', 'cap', rng(2));
  assert.ok(likeness(s, look) < a);
});
test('they wait where you often are; torn sketches spare a block', () => {
  const c = new Case();
  c.visit({ key: '0,0/1', name: 'A', x: 0, z: 0 }, 0.2);
  assert.equal(c.haunt(), null);
  c.visit({ key: '0,0/2', name: 'B', x: 0, z: 0 }, 0.5);
  assert.equal(c.haunt().name, 'B');
  c.printed = true;
  const n = () => [...Array(300).keys()].filter((i) => c.studied(i * 0.33, '0,0')).length;
  assert.ok(n() > 80 && n() < 160);
  c.torn.push('0,0:3');
  assert.equal(n(), 0);
});
test('a case survives saving, and nonsense does not', () => {
  const c = new Case();
  c.deed('vault', 3, 4, 9, look, 2, ['1', '2']);
  c.hear('hat', 'cap');
  c.visit({ key: '1,1/0', name: 'Café', x: 1, z: 1 }, 1);
  const d = new Case(JSON.parse(JSON.stringify(c.pack())));
  assert.deepEqual(d.pack(), c.pack());
  const e = new Case({ heat: 'x', sketch: { hat: 'boat', nose: 1 }, at: { x: 1 }, places: [1, null] });
  assert.ok(!e.open && !Object.keys(e.sketch).length);
});
test('lines have no gaps', () => {
  for (const s of ALL.flat(4)) assert.ok(s.length > 4 && !s.includes('—'));
});
