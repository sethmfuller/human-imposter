// Crowds.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ring, parts, aside, EVENTFUL, SAYS, CROWD, LANE } from '../dist/people/onlookers.js';
test('they stand round it without touching', () => {
  const R = ring(CROWD, 2.7, 1);
  for (let i = 0; i < R.length; i++) {
    assert.ok(Math.hypot(...R[i]) >= 2.7 - 1e-9);
    for (let j = 0; j < i; j++) assert.ok(Math.hypot(R[i][0] - R[j][0], R[i][1] - R[j][1]) > 0.6);
  }
});
test('somebody always calls, and helps only if somebody is hurt', () => {
  for (const k in EVENTFUL) {
    assert.equal(parts(k, 0), 'call');
    const all = Array.from({ length: CROWD }, (_, i) => parts(k, i));
    assert.equal(all.includes('help'), !!EVENTFUL[k].help);
    assert.ok(all.includes('film') && all.includes('look'));
    assert.ok(SAYS[k].length && SAYS.call[k].length);
  }
});
test('the way for the stretcher is free once they have stepped aside', () => {
  const a = [0, 0],
    b = [10, 4];
  for (let x = -4; x < 14; x += 0.7)
    for (let z = -5; z < 9; z += 0.7) {
      const q = aside([x, z], a, b);
      if (!q) continue;
      assert.equal(aside(q, a, b), null);
      assert.ok(Math.hypot(q[0] - x, q[1] - z) <= LANE + 0.36);
    }
});
