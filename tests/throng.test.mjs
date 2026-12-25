// People far away and in the stands: which mesh they get, what they do, and that the shader knows everything about them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { source as text } from './sources.mjs';
import '../dist/people/resident.js';
import { level, rest, seatPose, NAMES } from '../dist/people/throng.js';
import { J } from '../dist/people/poses.js';
test('the farther away, the lighter the mesh and the rarer the steps', () => {
  let l = 0,
    r = 1;
  for (let d = 0; d < 95; d++) {
    assert.ok(level(d) >= l && rest(d) >= r);
    l = level(d);
    r = rest(d);
  }
  assert.equal(l, 2);
  assert.ok(r > 1);
  for (const n of ['tourist', 'sara', 'warden'])
    for (const e of ['-crowd', '-stand'])
      assert.ok(existsSync(new URL('../dist/assets/' + n + e + '.glb', import.meta.url)), n + e);
});
test('spectators sit until there is something to cheer about', () => {
  for (const i of [0, 1, 2]) assert.ok(seatPose(i)[J.lP] > 1.4, 'sits ' + i);
  for (const i of [3, 4]) {
    const o = seatPose(i);
    assert.ok(o[J.lP] < 0.3 && o[J.LP] > 2 && o[J.RP] > 2, 'cheers ' + i);
  }
  assert.ok(Math.abs(seatPose(1)[J.LY] - seatPose(2)[J.LY]) > 0.2, 'hands meet');
});
test('whatever a resident can be given, the throng can be given too', () => {
  const known = new Set(['uDay', 'uPhoto', ...Object.values(NAMES).flat()]),
    src = text('resident.js').match(/export function surface[\s\S]*?customProgramCacheKey/)[0] + text('wardrobe.js');
  let n = 0;
  for (const [, l] of src.matchAll(/uniform (?:highp )?\w+ (u[\w,]+);/g))
    for (const k of l.split(',')) {
      n++;
      assert.ok(known.has(k), k + ' is missing in throng.js');
    }
  assert.ok(n > 15);
});
