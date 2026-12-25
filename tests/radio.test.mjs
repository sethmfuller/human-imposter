// The car radio: songs from a number, stations that never stop, and the news.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STYLES, LENGTH, compose, chord, bar } from '../dist/audio/tunes.js';
import { STATIONS, playlist, onAir, tuneTo, news, shade, SAY } from '../dist/audio/radio.js';
const VOICES = new Set([
  'kick',
  'snare',
  'clap',
  'hat',
  'shake',
  'brush',
  'rim',
  'tom',
  'bass',
  'pad',
  'arp',
  'keys',
  'vibes',
  'nylon',
  'pluck',
  'strum',
  'saw',
  'flute',
  'fiddle',
]);
test('the same number gives the same song, another one another', () => {
  for (const s in STYLES) {
    const a = compose(s, 5);
    assert.deepEqual(a, compose(s, 5));
    assert.deepEqual(bar(a, 9), bar(a, 9));
    assert.notDeepEqual(bar(a, 9), bar(compose(s, 6), 9));
  }
});
test('songs last about as long as they should, begin and end', () => {
  for (const s in STYLES)
    for (let i = 0; i < 40; i++) {
      const c = compose(s, i);
      assert.ok(Math.abs(c.length - LENGTH) < LENGTH * 0.25, s + i + ' ' + c.length);
      assert.equal(c.form[0], 'i');
      assert.equal(c.form.at(-1), 'o');
      assert.ok(c.form.includes('A') && c.form.includes('B'));
      assert.notDeepEqual(c.ways.A, c.ways.B);
    }
});
test('every note lies in the bar, can be played, and is in the key', () => {
  for (const s in STYLES)
    for (let k = 0; k < 12; k++) {
      const c = compose(s, k);
      for (let i = 0; i < c.bars; i++) {
        const N = bar(c, i);
        assert.ok(N.length);
        for (const n of N) {
          assert.ok(VOICES.has(n.v), n.v);
          assert.ok(n.t >= 0 && n.t < c.beats + 0.1 && n.d > 0 && n.g > 0 && n.g <= 1.25);
          if (['keys', 'pad', 'nylon', 'pluck', 'strum', 'arp', c.lead].includes(n.v)) {
            assert.ok(c.scale.includes((((n.n - c.root) % 12) + 12) % 12), s + ' ' + n.v + ' ' + n.n);
            assert.ok(n.n >= 45 && n.n <= 96, s + ' ' + n.v + ' ' + n.n);
          }
        }
      }
    }
});
test('on strong beats the tune is part of the chord', () => {
  for (const s in STYLES) {
    const c = compose(s, 3),
      i = 4 * c.form.indexOf('A'),
      C = chord(c, c.ways.A[0], 3).map((n) => n % 12);
    for (const n of bar(c, i)) if (n.v === c.lead && n.t % 2 === 0) assert.ok(C.includes(n.n % 12));
  }
});
test('stations have different names, frequencies and lists without overlap', () => {
  assert.equal(new Set(STATIONS.map((s) => s.id)).size, STATIONS.length);
  assert.equal(new Set(STATIONS.map((s) => s.fm)).size, STATIONS.length);
  for (const S of STATIONS.filter((s) => !s.talkOnly)) {
    const P = playlist(S, { bounce: 60, levelup: 80 });
    let at = 0;
    for (const q of P.list) {
      assert.ok(q.from >= at && q.to > q.from);
      at = q.to;
      if (q.kind === 'talk') assert.equal(q.to - q.from, q.lines.length * SAY);
    }
    assert.ok(P.total >= at);
    const w = onAir(P, P.list[0].from + 5 + P.total * 7);
    assert.equal(w.q, P.list[0]);
    assert.ok(Math.abs(w.at - 5) < 1e-6);
    assert.equal(onAir(P, P.list[0].to + 0.1), null);
  }
});
test('switching goes round once, with silence at the end', () => {
  let n = -1;
  const L = [];
  for (let i = 0; i <= STATIONS.length; i++) {
    n = tuneTo(n);
    L.push(n);
  }
  assert.deepEqual(L, [...STATIONS.keys(), -1]);
  assert.equal(tuneTo(-1, -1), STATIONS.length - 1);
  assert.equal(tuneTo(0, -1), -1);
});
test('the news say the time, what happened, and whom the wardens want', () => {
  const c = {
      hour: 13.5,
      sky: { text: 'Rain.' },
      stories: [{ title: 'Bank Opened, From Behind', text: 'Money has left. It did not say goodbye.' }],
      ads: ['LADDER for sale.'],
    },
    L = news(c);
  assert.match(L[0], /1:30 in the afternoon/);
  assert.ok(L.includes('Bank Opened, From Behind.') && L.includes('Money has left.'));
  assert.ok(!L.some((l) => /Wardens are/.test(l)));
  assert.ok(news({ ...c, chase: 'a ' + shade(0x8c2a24) + ' van' }).some((l) => l.includes('a red van')));
  assert.match(news({ hour: 0 })[0], /12 in the morning/);
});
test('colours have names people use', () => {
  for (const [h, n] of [
    [0x8c2a24, 'red'],
    [0x27405c, 'blue'],
    [0xf0f0ec, 'white'],
    [0x1c1f22, 'black'],
    [0x5a6266, 'grey'],
    [0x2f4a3c, 'green'],
    [0xe0a81e, 'yellow'],
  ])
    assert.equal(shade(h), n, h.toString(16));
});
