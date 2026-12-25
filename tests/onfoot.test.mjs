// How everybody but the player walks: feet that stay where they stand, legs of every length, and nobody through the ground.
import test from 'node:test';
import assert from 'node:assert/strict';
import { DESIGNS } from '../dist/people/resident.js';
import {
  STEPS,
  WAYS,
  going,
  legsFor,
  legsOf,
  lengthAt,
  paced,
  sole,
  stride,
  strides,
  tread,
  wayOf,
} from '../dist/people/onfoot.js';
import { reached, roll } from '../dist/people/gait.js';
import { J, N } from '../dist/people/poses.js';
const TAU = Math.PI * 2,
  o = new Float32Array(N),
  BODIES = [0, 1, 2, 5, 6, 7].map((i) => [DESIGNS[i].file, legsOf(DESIGNS[i])]),
  // The left foot for a pose: ankle forward of the middle and above the ground.
  foot = (L) => {
    const [z, y] = reached(o[J.lP], o[J.lK], L);
    return [z - L.wide * Math.sin(o[J.yaw]), L.hip + o[J.drop] + L.wide * Math.sin(o[J.list]) - y];
  },
  person = (q = {}) => ({ scale: 1, look: 0, plain: true, ph: 0, v: 1.3, ...q });

test('whoever walks or runs, a foot that stands stays where it is, and none goes into the ground', () => {
  for (const [name, L] of BODIES)
    for (const way in WAYS)
      for (const v of [0.6, 1.3, 2.1, 3.2, 5.2]) {
        const T = strides(L, way),
          far = lengthAt(T, v);
        let was = null,
          stood = 0;
        for (let n = 0; n < STEPS; n++) {
          stride(o, T, v, (n / STEPS + 0.25) * TAU);
          const [z, y] = foot(L),
            low = y + sole(L, o[J.lF], o[J.lT]),
            say = `${name}, ${way}, ${v} m/s, ${n}: `;
          assert.ok(low > -0.012, say + low + ' m below');
          assert.ok(Number.isFinite(o[J.lP]) && o[J.lK] > -1e-6, say + 'knee');
          const at = (n / STEPS) * far + z - roll(o[J.lF], L)[0],
            down = n / STEPS < 0.2;
          if (down && was !== null) {
            assert.ok(Math.abs(at - was) < 0.013, say + 'slides ' + (at - was));
            stood++;
          }
          was = down ? at : null;
        }
        assert.ok(stood > 5);
      }
});

test('the legs go exactly as far as the body, whatever its size', () => {
  for (const scale of [0.6, 1, 1.13]) {
    const p = person({ scale });
    for (let i = 0; i < 120; i++) tread(p, 1 / 60);
    const strideLong = (p.v * 2) / (p.ph / TAU);
    assert.ok(Math.abs(strideLong - scale * lengthAt(strides(legsFor(p), wayOf(p)), p.v / Math.sqrt(scale))) < 1e-6);
  }
  const p = person({ v: 0 });
  tread(p, 1 / 60);
  assert.equal(p.ph, 0, 'nobody steps on the spot');
});

test('a walk becomes a run by itself', () => {
  const both = (v) => {
    let air = 0;
    const L = BODIES[0][1];
    for (let n = 0; n < STEPS; n++) {
      stride(o, strides(L, 'easy'), v, (n / STEPS) * TAU);
      const low = foot(L)[1] + sole(L, o[J.lF], o[J.lT]);
      air += low > 0.004;
    }
    return air / STEPS;
  };
  assert.ok(both(1.3) < 0.5, 'one foot is always on the ground');
  assert.ok(both(5.2) > 0.6, 'both are in the air for a moment');
});

test('everybody has a way of walking, and heavy armour sways more than light', () => {
  const P = [
    {},
    { warden: true },
    { soldier: true },
    { soldier: true, heavy: true },
    { kid: true },
    { old: true },
    { mayor: true },
    { female: true },
  ];
  assert.equal(new Set(P.map(wayOf)).size, P.length);
  for (const q of P) assert.ok(WAYS[wayOf(q)]);
  const sway = (q) => {
    let m = 0;
    for (let n = 0; n < STEPS; n++)
      m = Math.max(m, going(o, person({ look: 7, ...q }), 1.6, (n / STEPS) * TAU)[J.shift]);
    return m;
  };
  assert.ok(sway(P[3]) > sway(P[2]) * 1.5);
});

test('in step with a drum, steps are as long as the way between two beats', () => {
  const p = person(),
    T = strides(legsFor(p), wayOf(p));
  for (const m of [0.9, 1.3, 1.8]) assert.ok(Math.abs(lengthAt(T, paced(p, m)) - m) < 1e-6);
});
