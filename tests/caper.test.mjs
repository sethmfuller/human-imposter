// Bank robberies with a plan: what a plan needs, and who gets what.
import test from 'node:test';
import assert from 'node:assert/strict';
import { SIGHTS, WAYS, CREW, SIZE, EXTRA, ready, minutes, settle, stars } from '../dist/player/caper.js';
const names = Object.keys(CREW),
  pairs = names.flatMap((a, i) => names.slice(i + 1).map((b) => [a, b])),
  plan = (o) => ({ target: { name: 'Bank' }, seen: Object.keys(SIGHTS), way: 'quiet', crew: ['oda', 'pim'], ...o });
test('a plan is ready when bank, way in and crew are settled', () => {
  assert.equal(ready(plan()), null);
  assert.match(ready(plan({ target: null })), /bank/);
  assert.match(ready(plan({ way: null })), /way in/);
  assert.match(ready(plan({ crew: ['oda'] })), /one more/);
  for (const k in WAYS) {
    assert.ok(WAYS[k].needs.length && WAYS[k].needs.every((s) => SIGHTS[s]));
    for (const s of WAYS[k].needs)
      assert.equal(ready(plan({ way: k, seen: Object.keys(SIGHTS).filter((q) => q !== s) })), SIGHTS[s].find);
  }
});
test('a plan always pays better than none, whoever comes along', () => {
  for (const way in WAYS)
    for (const crew of pairs)
      for (const n of [0, 3]) {
        const S = settle(12000, plan({ way, crew }), n);
        assert.equal(S.shares.length, SIZE);
        assert.equal(S.mine + S.shares.reduce((a, [, v]) => a + v, 0), S.gross);
        assert.ok(S.mine > 12000, way + crew + S.mine);
      }
  assert.ok(settle(9000, plan(), 3).mine > settle(9000, plan(), 0).mine);
  assert.ok(settle(9000, plan({ crew: ['brumm', 'oda'] })).gross > settle(9000, plan()).gross);
  assert.equal(settle(0, plan()).mine, 0);
});
test('wires win time; stars are for not being seen, in time, and nothing left', () => {
  assert.equal(minutes(plan()) - minutes(plan({ crew: ['oda', 'sela'] })), EXTRA.time);
  assert.equal(stars({}), 3);
  assert.equal(stars({ seen: true, late: true, left: true }), 0);
});
