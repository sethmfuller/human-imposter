// Faces.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MIENS, mien, blend, gaze, saccade, lips } from '../dist/people/faces.js';
import { prosody } from '../dist/audio/voices.js';
test('a face says what its owner thinks and goes through', () => {
  assert.equal(mien({}), 'calm');
  assert.equal(mien({ state: 'down', fear: 3 }), 'hurt');
  assert.equal(mien({ fear: 2 }), 'afraid');
  assert.equal(mien({ warden: true, state: 'hunt' }), 'angry');
  assert.equal(mien({}, 'friend', true), 'glad');
  assert.equal(mien({}, 'friend', false), 'calm');
  assert.equal(mien({}, 'enemy', true), 'angry');
  assert.equal(mien({}, 'none', true, 0.8), 'wary');
  assert.equal(mien({ act: 'clap' }), 'glad');
  assert.equal(mien({ mien: 'sad', fear: 2 }), 'sad');
});
test('every expression is whole, within bounds and different from calm', () => {
  const keys = Object.keys(MIENS.calm);
  for (const [n, m] of Object.entries(MIENS)) {
    assert.deepEqual(Object.keys(m), keys, n);
    for (const k of ['smile', 'brow', 'worry']) assert.ok(Math.abs(m[k]) <= 1, n);
    assert.ok(m.lid >= 0 && m.lid <= 0.6 && m.low >= 0 && m.low <= 0.5 && m.pupil >= 0.4 && m.pupil <= 1.4, n);
    if (n !== 'calm') assert.notDeepEqual(m, MIENS.calm);
  }
});
test('a face needs a moment to change', () => {
  const f = { ...MIENS.calm };
  blend(f, MIENS.glad, 1 / 60);
  assert.ok(f.smile > 0 && f.smile < 0.3);
  for (let i = 0; i < 90; i++) blend(f, MIENS.glad, 1 / 60);
  assert.ok(Math.abs(f.smile - 1) < 0.01);
});
test('eyes find where somebody stands', () => {
  const [a, b] = gaze(0, 0, 3, 0);
  assert.equal(a, 0);
  assert.equal(b, 0);
  assert.ok(gaze(2, 0, 2, 0)[0] > 0.7);
  assert.ok(gaze(0, 1, 2, 0)[1] > 0.4);
  assert.ok(Math.abs(gaze(0, 0, -2, Math.PI)[0]) < 1e-9);
});
test('eyes jump now and then, and stay in their sockets', () => {
  let jumps = 0,
    was = saccade(0, 0.3);
  for (let t = 0; t < 30; t += 0.05) {
    const s = saccade(t, 0.3);
    assert.ok(Math.abs(s[0]) <= 0.45 && Math.abs(s[1]) <= 0.2);
    if (s[0] !== was[0]) jumps++;
    was = s;
  }
  assert.ok(jumps > 10 && jumps < 70, String(jumps));
});
test('lips round for o and u, and widen for i', () => {
  const u = prosody('Mo.'),
    n = u.notes[0],
    at = n.t + n.len / 2;
  assert.ok(lips(u, at) > 0.4);
  const v = prosody('Mi.'),
    m = v.notes[0];
  assert.ok(lips(v, m.t + m.len / 2) < -0.4);
  assert.equal(lips(u, 99), 0);
});
