// Bodies of every shape and age, and children at play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build, aged, skips, carry } from '../dist/people/builds.js';
import { Children, flight, pursue, caught, beside, FIELD, RUN } from '../dist/people/children.js';
import { J, N } from '../dist/people/poses.js';
const all = Array.from({ length: 400 }, (_, i) => i * 0.2517 + 0.01);
test('bodies differ, stay within bounds and never change', () => {
  const L = all.map((s) => build(s));
  for (const b of L) {
    assert.ok(
      b.belly >= 0 && b.belly <= 1.15 && Math.abs(b.chest) <= 1 && Math.abs(b.hips) <= 1 && Math.abs(b.limbs) <= 1,
    );
    assert.equal(b.age, 0);
    assert.equal(b.cane, false);
  }
  assert.ok(L.filter((b) => b.belly > 0.5).length > 30);
  assert.ok(L.filter((b) => b.belly < 0.05).length > 100);
  assert.deepEqual(build(3.7), build(3.7));
});
test('uniforms fit more closely', () => {
  const a = all.reduce((n, s) => n + build(s).belly, 0),
    b = all.reduce((n, s) => n + build(s, { kit: true }).belly, 0);
  assert.ok(b < a * 0.5);
});
test('children are small, the old are slow and some have a stick', () => {
  for (const s of all) {
    const k = build(s, { kid: true }),
      o = build(s, { old: true });
    assert.ok(k.size >= 0.56 && k.size <= 0.83);
    assert.ok(o.pace <= 0.8 && o.age >= 0.65 && o.age <= 1 && o.size < 1);
  }
  const n = all.filter((s) => build(s, { old: true }).cane).length;
  assert.ok(n > 100 && n < 260);
  const m = all.filter(aged).length;
  assert.ok(m > 25 && m < 90, String(m));
});
test('the old stoop, and children skip now and then', () => {
  const b = build(1, { old: true }),
    o = carry(new Array(N).fill(0), b, {});
  assert.ok(o[J.lean] > 0.08 && o[J.nod] < 0);
  const s = all.find((s) => skips(s, 3)),
    k = carry(new Array(N).fill(0), build(s, { kid: true }), { moving: true, kid: true, seed: s, t: 3, ph: 1.5 });
  assert.ok(k[J.drop] > 0.05);
  assert.deepEqual(carry(new Array(N).fill(0), build(2), { moving: true, ph: 1 }), new Array(N).fill(0));
});
test('tag: they run away, stay on the lawn, and somebody is caught', () => {
  const mid = { x: 0, z: 0 },
    it = { x: 0, z: 1 };
  const f = flight({ x: 0, z: 0 }, it, mid);
  assert.ok(f[1] < 0);
  assert.equal(flight({ x: 0, z: -7 }, { x: 0, z: 1 }, mid), null);
  assert.ok(flight({ x: 0, z: -FIELD - 3 }, { x: 0, z: 3 }, mid)[1] > 0);
  const K = [0, 1, 2, 3].map((i) => ({ x: Math.cos(i * 1.57) * 2.5, z: Math.sin(i * 1.57) * 2.5 }));
  let me = K[0],
    last = null,
    n = 0,
    far = 0,
    wait = 1;
  for (let t = 0; t < 120; t += 1 / 30) {
    wait -= 1 / 30;
    const to = pursue(me, K, last);
    for (const p of K) {
      let d;
      if (p === me) {
        if (wait > 0) continue;
        const x = to.x - p.x,
          z = to.z - p.z,
          l = Math.hypot(x, z) || 1;
        d = [(x / l) * RUN.it, (z / l) * RUN.it];
      } else {
        const q = flight(p, me, mid, t * 1.7);
        if (!q) continue;
        d = [q[0] * RUN.others, q[1] * RUN.others];
      }
      p.x += d[0] / 30;
      p.z += d[1] / 30;
      far = Math.max(far, Math.hypot(p.x, p.z));
    }
    if (wait <= 0 && caught(me, to)) {
      last = me;
      me = to;
      wait = 1.6;
      n++;
    }
  }
  assert.ok(n >= 4, n + ' caught');
  assert.ok(far < FIELD + 3, 'strayed ' + far);
});
test('whoever was just it is left alone, unless there are only two', () => {
  const a = { x: 0, z: 0 },
    b = { x: 1, z: 0 },
    c = { x: 3, z: 0 };
  assert.equal(pursue(a, [a, b, c], b), c);
  assert.equal(pursue(a, [a, b], b), b);
});
test('hand in hand is side by side', () => {
  const [x, z] = beside({ x: 2, z: 3, yaw: 0 }, 1);
  assert.ok(x > 2.4 && Math.abs(z - 3) < 1e-9);
});

test('a child who would begin inside a bench is put beside it, and the game goes on', () => {
  const n = { x0: -20, z0: -20, c: 0.5, W: 80, H: 80, grid: new Uint8Array(6400).fill(1) };
  for (let i = 43; i < 47; i++) for (let j = 38; j < 42; j++) n.grid[j * 80 + i] = 0; // where the first one starts
  const L = { person: () => ({ scale: 0.7, seed: 1, ph: 0, v: 0 }), groundAt: () => 0, hour: 12, rain: false },
    C = new Children({ life: L, player: { x: 0, z: 20 }, town: null, nearness: () => 0, sound() {}, caption() {} }),
    G = C.start({ ch: {}, n, x: 0, z: 0 }, 4),
    first = G.it;
  for (let i = 0; i < 30 * 45 && G.it === first; i++) C.update(1 / 30);
  assert.notEqual(G.it, first);
});
