// The plan of the city: streets that were never built, houses on their plots, and hills in parks.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Plan, grow, arrange, yards, stream, hill, rise, climbAt, KINDS, FOOT } from '../dist/world/plan.js';
import { street, lay, groundAt, hitGround, seeThrough, valleyRow, stationBlock } from '../dist/world/ground.js';
import { route } from '../dist/people/pursuit.js';
import { directions, kerbs } from '../dist/people/crew.js';

const flat = () => lay({ closed: () => false, hill: () => null }),
  SEEDS = [79091, 1, 4242, 99999999];
const arms = (open, i, j) =>
  [
    [open('z', i, j), i, j - 1],
    [open('z', i, j + 1), i, j + 1],
    [open('x', j, i), i - 1, j],
    [open('x', j, i + 1), i + 1, j],
  ].filter((a) => a[0]);
test('streets that were never built leave no dead end and cut nobody off', () => {
  for (const seed of SEEDS) {
    const P = new Plan(seed),
      open = (a, l, i) => street(a, l, i) && !P.closed(a, l, i),
      R = 22,
      seen = new Set(['0,0']),
      Q = [[0, 0]];
    let shut = 0;
    while (Q.length) {
      const [i, j] = Q.pop();
      for (const [, a, b] of arms(open, i, j)) {
        const k = a + ',' + b;
        if (Math.abs(a) > R || Math.abs(b) > R || seen.has(k)) continue;
        seen.add(k);
        Q.push([a, b]);
      }
    }
    for (let i = -R + 3; i < R - 3; i++)
      for (let j = -R + 3; j < R - 3; j++) {
        const n = arms(open, i, j).length;
        assert.ok(valleyRow(j) || [...'ewns'].some((s) => !P.side(i, j, s)), `no street at block ${i},${j}`);
        if (P.closed('x', j, i)) shut++;
        assert.ok(n !== 1, `dead end at ${i},${j} with seed ${seed}`);
        if (n) assert.ok(seen.has(i + ',' + j), `${i},${j} is cut off with seed ${seed}`);
      }
    for (let i = 0; i < 300; i++) assert.ok(grow(6, stream(seed, i)).length === 6);
    assert.ok(shut > 350 && shut < 900, 'closed: ' + shut);
  }
});
test('the plan is the same every time, whatever is asked first, and differs between worlds', () => {
  const list = [];
  for (let i = -15; i < 15; i++) for (let j = -15; j < 15; j++) list.push([i, j]);
  const a = new Plan(5),
    b = new Plan(5),
    c = new Plan(6),
    A = list.map(([i, j]) => a.closed('z', i, j));
  const B = list
    .slice()
    .reverse()
    .map(([i, j]) => b.closed('z', i, j))
    .reverse();
  assert.deepEqual(A, B);
  assert.notDeepEqual(
    A,
    list.map(([i, j]) => c.closed('z', i, j)),
  );
});
test('blocks made by hand, valleys and subway squares keep all their streets', () => {
  const P = new Plan(3, { special: (x, z) => x === 0 && z === 1 });
  for (let i = -20; i < 20; i++)
    for (let j = -20; j < 20; j++)
      if (valleyRow(j) || stationBlock(i, j) || (i === 0 && j === 1) || (!i && !j))
        for (const s of 'ewns') assert.equal(P.between(i, j, s), null);
});
test('both blocks agree about what lies between them', () => {
  const P = new Plan(8, { park: (x, z) => (x * 3 + z) % 7 === 0 });
  let n = 0;
  for (let i = -12; i < 12; i++)
    for (let j = -12; j < 12; j++)
      for (const [s, o, a, b] of [
        ['e', 'w', 1, 0],
        ['s', 'n', 0, 1],
      ]) {
        const p = P.between(i, j, s),
          q = P.between(i + a, j + b, o);
        assert.equal(!p, !q);
        if (p) {
          n++;
          assert.ok(KINDS.includes(p.kind));
          assert.equal(p.kind, q.kind);
          assert.ok(p.first && !q.first);
          assert.equal(p.r(1), q.r(1));
        }
      }
  assert.ok(n > 100);
});
test('buildings never overlap, stay on their plot and leave room for their doors', () => {
  const kinds = [4, 3, 2, 1].map(
      (n) => (i) =>
        Array.from({ length: n }, (_, k) =>
          n === 4 ? { style: 'garden', use: 'house' } : { style: 'loft', use: (i + k) % 3 ? 'cafe' : 'office' },
        ),
    ),
    room = { e: 18.9, w: 24.4, n: 17.4, s: 17.4 };
  for (let i = 0; i < 600; i++) {
    const bs = kinds[i % 4](i);
    assert.ok(arrange(bs, 54, 108, room, stream(i, 1)));
    for (const b of bs) {
      const x = b.x - 54,
        z = b.z - 108;
      assert.ok(b.w >= 10.7 && b.d >= 11.9 && b.w <= 33 && b.d <= 31);
      assert.ok(x - b.w / 2 >= -24.41 && x + b.w / 2 <= 18.91 && Math.abs(z) + b.d / 2 <= 17.41);
      for (const q of bs)
        if (q !== b) {
          const gx = Math.abs(q.x - b.x) - (q.w + b.w) / 2,
            gz = Math.abs(q.z - b.z) - (q.d + b.d) / 2;
          assert.ok(gx >= 1.19 || gz >= 4.19, `${gx} ${gz}`);
        }
    }
    for (const y of yards(bs, 54, 108))
      for (const b of bs) assert.ok(Math.abs(y.x - b.x) >= (y.w + b.w) / 2 || Math.abs(y.z - b.z) >= (y.d + b.d) / 2);
  }
});
test('hills can be climbed, are flat at their edge and stop bullets', () => {
  for (let i = 0; i < 30; i++) {
    const H = hill(stream(i, 2));
    for (let a = -27; a <= 27; a += 1.5)
      for (const e of [FOOT, -FOOT, 25]) {
        assert.equal(rise(H, e, a), 0);
        assert.equal(rise(H, a, e), 0);
      }
    assert.ok(Math.abs(rise(H, H.x, H.z) - H.h) < 0.25);
    let was = 0;
    for (let t = 0; t <= 1; t += 0.01) {
      const [u, v] = climbAt(H, t),
        y = rise(H, u, v);
      assert.ok(Math.abs(y - was) < 0.35, 'step of ' + (y - was));
      was = y;
    }
  }
  const H = hill(stream(1, 2));
  lay({ closed: () => false, hill: (x, z) => (x === 2 && z === 0 ? (a, b) => rise(H, a - 108, b) || 0 : null) });
  assert.ok(groundAt(108 + H.x, H.z, 20) > 2.5);
  assert.ok(groundAt(108 + 21, 0) < 0.1);
  const t = hitGround({ x: 60, y: 1.5, z: H.z }, { x: 1, y: 0, z: 0 }, 200);
  assert.ok(t > 28 && t < 60, 'hit at ' + t);
  assert.ok(!seeThrough(80, 1.5, H.z, 140, 1.5, H.z));
  assert.ok(seeThrough(80, 12, H.z, 140, 12, H.z) && seeThrough(80, 1.5, 60, 140, 1.5, 60));
  assert.equal(hitGround({ x: 60, y: 12, z: 0 }, { x: 1, y: 0, z: 0 }, 200), null);
  flat();
});
test('police and repair trucks find their way round streets that do not exist', () => {
  const P = new Plan(79091);
  lay({ closed: (a, l, i) => P.closed(a, l, i), hill: () => null });
  const C = 54,
    mid = (v) => (Math.round(v / C - 0.5) + 0.5) * C,
    r = stream(12);
  let many = 0;
  for (let i = 0; i < 360; i++) {
    let x = mid(r() * 500 - 250),
      z = -400 - r() * 300;
    const bx = r() * 500 - 250,
      bz = mid(-400 - r() * 300);
    if (
      !street('z', Math.round(x / C - 0.5), Math.round(z / C)) ||
      !street('x', Math.round(bz / C - 0.5), Math.round(bx / C))
    )
      continue;
    many++;
    let n = 0;
    for (;;) {
      const R = route(x, z, bx, bz, C, street),
        line = (R.line + 0.5) * C,
        z_ = R.axis === 'z',
        d = R.to - (z_ ? z : x);
      if (R.last && Math.abs(d) < 1) break;
      const m = Math.min(1, Math.abs(d)) * Math.sign(d);
      if (z_) {
        z += m;
        x += Math.max(-1, Math.min(1, line - x));
      } else {
        x += m;
        z += Math.max(-1, Math.min(1, line - z));
      }
      const i = Math.floor((z_ ? z : x) / C + 0.5),
        f = (((((z_ ? z : x) / C - 0.5) % 1) + 1) % 1) * C;
      if (f > 8 && f < C - 8) assert.ok(street(z_ ? 'z' : 'x', R.line, i), `drives where no street is, ${x},${z}`);
      assert.ok(n++ < 3000, 'lost');
    }
  }
  assert.ok(many > 50);
  const open = (k) => street(k.axis, k.line, k.dir > 0 ? k.k : k.k + 1),
    from = kerbs(2, -8).find(open),
    to = kerbs(-2, -7).find(open);
  assert.ok(directions(from, to, street, 16));
  flat();
});
