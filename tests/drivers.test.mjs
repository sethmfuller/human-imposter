// People at the wheel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { TEMPERS, temper, room, mayPass, slots, QUARRELS, quarrel, SCOLDS } from '../dist/vehicles/drivers.js';
test('every temper is met, as often as it should be', () => {
  const n = {};
  for (let i = 0; i < 1000; i++) {
    const k = temper(i / 1000);
    n[k] = (n[k] || 0) + 1;
  }
  let sum = 0;
  for (const [k, T] of Object.entries(TEMPERS)) {
    assert.ok(Math.abs(n[k] / 1000 - T.share) < 0.01, k);
    sum += T.share;
  }
  assert.ok(Math.abs(sum - 1) < 1e-9);
  assert.ok(TEMPERS[temper(1)]);
});
test('nobody overtakes without room, against somebody coming, or for no gain', () => {
  const o = { gap: 4, v: 4, mine: 12, L: 4.5, l: 4.5, left: 45, oncoming: [] };
  assert.ok(mayPass(o));
  assert.ok(!mayPass({ ...o, left: 25 }));
  assert.ok(!mayPass({ ...o, oncoming: [[40, 10]] }));
  assert.ok(mayPass({ ...o, oncoming: [[90, 10]] }));
  assert.ok(!mayPass({ ...o, v: 11 }));
  // Whoever starts is back in their lane before they meet: checked by driving it.
  for (let v = 0; v < 8; v += 1)
    for (let d = 20; d < 120; d += 5)
      for (const ov of [0, 8, 12]) {
        const q = { ...o, v, oncoming: [[d, ov]], left: 60 };
        if (!mayPass(q)) continue;
        const { t, far } = room(q);
        assert.ok(d - ov * t > far + 5);
      }
});
test('places at the kerb do not overlap, and quarrels are answered', () => {
  const s = slots();
  for (let i = 1; i < s.length; i++) assert.ok(s[i] - s[i - 1] >= 4.5);
  for (const Q of QUARRELS) {
    assert.ok(Q.length >= 4);
    assert.ok(Q.some((l) => l[0] === 0) && Q.some((l) => l[0] === 1));
    for (const l of Q) assert.ok(l[1].length < 90);
  }
  for (let r = 0; r <= 1; r += 0.1) assert.ok(quarrel(r));
  assert.ok(SCOLDS.length >= 4);
});
