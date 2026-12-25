// What residents say to each other, and what can be overheard.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dialogue, CHATS, TIPS, ALL, seconds } from '../dist/people/talk.js';
import { SIGHTS } from '../dist/player/caper.js';
const rng = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const A = {
    name: 'Ula Brandt',
    first: 'Ula',
    shift: 1,
    kind: 'worker',
    role: 'Baker',
    shop: 'Crumb & Co',
    child: 'Pim',
    friend: 'Odo Hall',
    foe: 'Vera Lind',
    why: 'copies my hat',
    hurt: 'Odo Hall',
    likes: 'park',
  },
  B = { name: 'Tom Reed', first: 'Tom' };
const C = {
  doing: 'way',
  lack: { shop: 'Fold', what: 'shirts' },
  news: 'A door has been opened',
  rain: true,
  seen: 'hits people',
};
test('conversations have two sides, no gaps, and end politely', () => {
  const met = new Set();
  for (let i = 1; i < 1500; i++) {
    const c = i % 3 ? C : {},
      d = dialogue(i % 2 ? A : B, i % 2 ? B : A, c, rng(i * 7919));
    assert.ok(d.lines.length >= 6 && d.lines.length <= 16);
    assert.equal(d.tip, -1);
    assert.ok(d.topics.length >= 1 && new Set(d.topics).size === d.topics.length);
    d.topics.forEach((t) => met.add(t));
    for (const [w, l] of d.lines) {
      assert.ok(w === 0 || w === 1);
      assert.ok(l.length > 1 && l.length < 150, l);
      assert.ok(!/[{}]|undefined|null|NaN/.test(l), l);
    }
    assert.ok(d.lines.some((l) => l[0] === 0) && d.lines.some((l) => l[0] === 1));
  }
  for (const k of Object.keys(CHATS)) if (!['back', 'lunch', 'gone'].includes(k)) assert.ok(met.has(k), k);
});
test('strangers without an entry find something to say', () => {
  const d = dialogue({ name: 'X Y' }, { name: 'Z W' }, {}, rng(5));
  assert.deepEqual(
    d.topics.filter((t) => t !== 'small'),
    [],
  );
});
test('a tip is given away by one line, filled in', () => {
  for (const [kind, T] of Object.entries(TIPS))
    for (const key of Array.isArray(T.says) ? [null] : Object.keys(T.says)) {
      const d = dialogue(
        A,
        B,
        {
          ...C,
          tip: {
            kind,
            key,
            fill: {
              bank: 'First Bank',
              shop: 'Fold',
              price: '$9,000',
              thing: 'bench',
              block: 'block 1,0',
              where: 'here',
              hint: 'Hum.',
            },
          },
        },
        rng(9),
      );
      assert.ok(d.tip > 2 && d.tip < d.lines.length - 2);
      assert.ok(!/[{}]/.test(d.lines[d.tip][1]));
    }
});
test('everything worth seeing in a bank can be overheard', () =>
  assert.deepEqual(Object.keys(TIPS.bank.says).sort(), Object.keys(SIGHTS).sort()));
test('lines stay long enough to be read', () => {
  const all = ALL.flat(6).filter((s) => typeof s === 'string');
  assert.ok(all.length > 60);
  for (const s of all) {
    assert.ok(!s.includes('—'));
    assert.ok(seconds(s) > 1.3 && seconds(s) <= 6);
  }
});
