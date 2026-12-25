// The phone: what residents post, the player's own pictures, and the way along the streets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SAID, DAILY, CAPTIONS, GIFTS, feed, liked, won, reach, captions, handle } from '../dist/ui/feed.js';
import { STORIES } from '../dist/ui/paper.js';
import { Diary, trace, bearing, DAILY_POSTS } from '../dist/ui/phone.js';
const people = Array.from({ length: 30 }, (_, i) => ({
  id: 'a' + i,
  name: 'Person' + i + ' Lune',
  shop: 'The Bakery',
}));
test('whatever is news is also posted about', () => {
  for (const k in STORIES) assert.ok(SAID[k]?.text.length && SAID[k].talk.length, k);
  for (const k in SAID) assert.ok(STORIES[k], k);
});
test('the feed is the same every time, in order, and never from the future', () => {
  for (let d = 1; d < 12; d++) {
    const now = d * 24 + d,
      ev = Object.keys(STORIES).map((kind, i) => ({
        kind,
        t: now - i * 1.5,
        place: 'the bank',
        who: 'Ana Lune',
        line: 'Friends.',
        n: 4,
      })),
      c = { now, seed: d, people },
      a = feed(ev, [], c);
    assert.deepEqual(a, feed(ev, [], c));
    assert.ok(a.length > 12);
    for (let i = 0; i < a.length; i++) {
      const p = a[i];
      assert.ok(p.t <= now);
      if (i) assert.ok(a[i - 1].t >= p.t);
      assert.doesNotMatch(p.text + p.talk.map((t) => t.text).join(), /[{}]|undefined|NaN/);
      assert.ok(p.talk.every((t) => t.name !== p.name));
    }
    assert.equal(new Set(a.map((p) => p.key)).size, a.length);
  }
});
test('a post collects looks, and stops collecting them', () => {
  assert.equal(liked(5, 0), 0);
  let was = 0;
  for (let h = 1; h < 30; h++) {
    const n = liked(5, h);
    assert.ok(n >= was);
    was = n;
  }
  assert.ok(liked(5, 30) - liked(5, 20) < 2);
  assert.match(handle('Ana Lune'), /^@ana_/);
});
test('three captions, one of each kind; the real one is seen by most and followed by fewest', () => {
  for (let n = 0; n < 60; n++)
    assert.deepEqual(
      captions(n)
        .map((c) => c.ok)
        .sort(),
      [-1, 0, 1],
    );
  assert.ok(CAPTIONS.length > 10);
  const p = (ok) => ({ stars: 3, ok, fans: 100 });
  assert.ok(reach(p(-1)) > reach(p(1)) && reach(p(1)) > reach(p(0)));
  assert.ok(won(p(1)) > won(p(0)) && won(p(0)) > won(p(-1)));
});
test('three pictures a day, and presents are sent once', () => {
  const d = new Diary();
  for (let i = 0; i < DAILY_POSTS; i++)
    assert.ok(d.post('data:image/jpeg;base64,aa', 5, { ok: 1, text: 'x' }, 10 + i * 0.1));
  assert.equal(d.post('data:image/jpeg;base64,aa', 5, { ok: 1, text: 'x' }, 11), null);
  assert.ok(d.post('data:image/jpeg;base64,aa', 5, { ok: 1, text: 'x' }, 40));
  d.base = GIFTS[0][0];
  assert.deepEqual(d.gift(41), GIFTS[0]);
  d.base = GIFTS[0][0];
  assert.ok(d.gifts === 1);
  const e = new Diary(JSON.parse(JSON.stringify(d.pack())));
  assert.equal(e.fans(60), d.fans(60));
  assert.equal(e.gifts, 1);
  new Diary({ mine: [null, { t: 'x' }] });
});
test('the way keeps to the streets and arrives', () => {
  const C = 54,
    W = trace(5, 20, 205, -90, C, () => true);
  assert.ok(W.length >= 3);
  const [x, z] = W.at(-1);
  assert.ok(Math.hypot(x - 205, z + 90) < C);
  for (let i = 2; i < W.length - 1; i++)
    assert.ok(Math.abs(W[i][0] - W[i - 1][0]) < 1 || Math.abs(W[i][1] - W[i - 1][1]) < 1);
  assert.equal(bearing(0, -5), 'north');
  assert.equal(bearing(5, 0), 'east');
});
