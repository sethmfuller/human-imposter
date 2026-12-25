// What lies between blocks that have no street between them, on the open corners of plots, and on parks that are hills.
// Where any of it is follows from the plan (plan.js). Everything solid is a part; the paving and the hill itself cannot be damaged, like the streets.
import * as THREE from '../vendor/three/three.module.min.js';
import { CELL } from './ground.js';
import { SIDES, stream, rise, climbAt } from './plan.js';
import { raised } from '../buildings/embassy.js';
import { station } from '../vehicles/fuel.js';
import { lie } from './lie.js';
import { walls } from './slope.js';

const IN = 21,
  OUT = 27,
  TAU = Math.PI * 2,
  pick = (r, a) => a[Math.floor(r() * a.length)],
  CLOTH = [0xc8402c, 0x2f7a6a, 0xd9952a, 0x3b6ea5, 0x8a4a7a, 0x5f8a3c],
  FRUIT = [0xd8432e, 0xe9b83a, 0x7fae3f, 0xe08a2c, 0x8a3a5a, 0xc9d25a];
// How high somebody stands between two blocks: a car park lies as low as a street.
export const strideAt = (l) => (u, v) => {
  const a = Math.abs(u) >= Math.abs(v),
    s = a ? (u > 0 ? 'e' : 'w') : v > 0 ? 's' : 'n',
    q = l.sides?.[s];
  return q ? (q.kind === 'parking' || q.kind === 'fuel' ? 0.035 : 0.155) : null;
};

export function between(E, ch, l) {
  if (!l.sides || l.stadium) return;
  const X = l.x,
    Z = l.z;
  for (const s in SIDES) {
    const q = l.sides[s];
    if (!q) continue;
    const [a, b] = SIDES[s],
      k = a + b,
      x = (u, t) => (a ? X + k * u : X + t),
      z = (u, t) => (a ? Z + t : Z + k * u);
    const at = {
      x,
      z,
      turn: a ? Math.PI / 2 : 0,
      face: Math.atan2(-a, -b), // face: looking back at the block
      box: (u, y, t, du, h, dt, c, m = 'concrete', p = null) =>
        E.box(ch, x(u, t), y, z(u, t), a ? du : dt, h, a ? dt : du, c, p, m),
      shape: (u, y, t, du, h, dt, c, g, m, p = null) =>
        E.shape(ch, x(u, t), y, z(u, t), a ? du : dt, h, a ? dt : du, c, g, m, p),
      part: (name, u, y, t, du, h, dt, c, o = { kind: 'prop' }) =>
        E.part(ch, name, x(u, t), y, z(u, t), a ? du : dt, h, a ? dt : du, c, o),
    };
    // Paving, from the kerb of one crossing to that of the next.
    if (q.kind !== 'parking' && q.kind !== 'fuel') {
      at.box(24, 0.05, 0, 6.02, 0.13, 42, 0xbeb8a7);
      ch.floors.push({
        minX: Math.min(x(IN - 0.3, -21), x(OUT, 21)),
        maxX: Math.max(x(IN - 0.3, -21), x(OUT, 21)),
        minZ: Math.min(z(IN - 0.3, -21), z(OUT, 21)),
        maxZ: Math.max(z(IN - 0.3, -21), z(OUT, 21)),
        minY: -0.01,
        maxY: 0.14,
        p: null,
      });
      for (const e of [-1, 1])
        if (!l.inner(a ? (a > 0 ? 0 : -1) : e > 0 ? 0 : -1, b ? (b > 0 ? 0 : -1) : e > 0 ? 0 : -1))
          at.box(24, 0.155, e * 20.9, 6, 0.16, 0.19, 0xe7d6bf);
    }
    const r = stream(Math.floor(q.r(1) * 1e9), k + 2),
      mine = stream(Math.floor(q.r(2) * 1e9));
    DRESS[q.kind]({ E, ch, l, at, r, mine, first: q.first, far: !ch.detail, k, a });
  }
  // Four blocks that grew together have a small square in the middle.
  for (const [i, sx] of [
    [0, 1],
    [-1, -1],
  ])
    for (const [j, sz] of [
      [0, 1],
      [-1, -1],
    ])
      if (l.inner?.(i, j)) {
        const x = X + sx * 24,
          z = Z + sz * 24;
        E.box(ch, x, 0.05, z, 6.02, 0.13, 6.02, 0xbeb8a7);
        E.shape(ch, x, 0.146, z, 6.02, 1, 6.02, 0xc9bda6, 'tile', 'pave');
        ch.floors.push({
          minX: x - 3.01,
          maxX: x + 3.01,
          minZ: z - 3.01,
          maxZ: z + 3.01,
          minY: -0.01,
          maxY: 0.14,
          p: null,
        });
        if (sx > 0 && sz > 0 && ch.detail) statue(E, ch, X + 27, Z + 27);
      }
}
function statue(E, ch, x, z) {
  const p = E.part(ch, 'Statue', x, 1.9, z, 1.5, 3.6, 1.5, 0xb9ad95, { kind: 'landmark' }),
    r = stream(Math.round(x), Math.round(z), 5),
    c = pick(r, [0x5f8a7a, 0xa7773e, 0xd8d2c4]);
  E.shape(ch, x, 0.35, z, 2.6, 0.4, 2.6, 0xcfc6b2, 'cyl', 'concrete', p);
  E.box(ch, x, 1.05, z, 1.1, 1.1, 1.1, 0xb9ad95, p, 'concrete');
  E.shape(ch, x, 2.0, z, 0.62, 1.0, 0.5, c, 'cyl', 'metal', p);
  E.shape(ch, x, 2.75, z, 0.72, 0.7, 0.5, c, 'ball', 'metal', p);
  E.shape(ch, x, 3.3, z, 0.36, 0.42, 0.38, c, 'ball', 'metal', p);
  E.shape(ch, x + 0.45, 2.95, z, 0.16, 0.9, 0.16, c, 'cyl', 'metal', p, 0, 0, -0.7);
}
const lamp = (o, u, t, yaw) => o.E.lamp(o.ch, o.at.x(u, t), o.at.z(u, t), yaw);
const bench = (o, u, t) => o.E.bench(o.ch, o.at.x(u, t), o.at.z(u, t), o.at.face + Math.PI);
const tree = (o, u, t, s, type) => o.E.tree(o.ch, o.at.x(u, t), o.at.z(u, t), s, type);
// A place in the middle that the other block builds on: nobody's way leads through it.
const keep = (o, u, t, du, dt) => {
  const x = o.at.x(u, t),
    z = o.at.z(u, t),
    w = (o.a ? du : dt) / 2,
    d = (o.a ? dt : du) / 2;
  (o.ch.holes ||= []).push({ minX: x - w, maxX: x + w, minZ: z - d, maxZ: z + d });
};
const paving = (o, c) => o.at.shape(24, 0.146, 0, 6.02, 1, 41.8, c, 'tile', 'pave');

const DRESS = {
  // A strip of park with a winding path.
  green(o) {
    const { E, ch, at, r, mine, far, first } = o,
      bow = (t) => Math.sin(t * 0.11 + r1) * 2.4 + Math.sin(t * 0.29 + r1 * 2) * 0.7,
      r1 = mine() * 6;
    o.at.shape(24, 0.157, 0, 6.02, 1, 41.6, 0x8fa562, 'tile', 'grass');
    // Both halves know the same path; the first one draws it.
    if (first) {
      for (let t = -20; t < 20; t += 1.25) {
        const u = 27 + bow(t + 0.6),
          d = bow(t + 1.25) - bow(t),
          len = Math.hypot(1.25, d) + 0.16,
          w = at.x(u, t + 0.6),
          v = at.z(u, t + 0.6);
        E.shape(
          ch,
          w,
          0.163,
          v,
          2.1,
          0.05,
          len,
          0xdbceb0,
          'box',
          'pave',
          null,
          0,
          o.a ? Math.atan2(d, 1.25) : Math.atan2(1.25, d),
        );
      }
      if (!far)
        for (const t of [-9, 9]) {
          const s = bow(t) > 0 ? -1.7 : 1.7;
          lamp(o, 27 + bow(t) + s, t, s < 0 ? (o.a ? 0 : Math.PI / 2) : o.a ? Math.PI : -Math.PI / 2);
        }
    }
    for (let t = -20; t < 20; t += 4) {
      const L = [0, 1, 2, 3, 4].map((k) => 27 + (first ? 1 : -1) * bow(t + k)),
        u = (Math.min(...L) + Math.max(...L)) / 2,
        h = (Math.max(...L) - Math.min(...L)) / 2 + 0.95,
        x = at.x(u, t + 2),
        z = at.z(u, t + 2),
        w = o.a ? h : 2,
        d = o.a ? 2 : h;
      (ch.paths ||= []).push({ x0: x - w, x1: x + w, z0: z - d, z1: z + d });
    }
    const free = (u, t, m) => Math.abs((first ? u - 27 : 27 - u) - bow(t)) > m;
    let n = 0;
    for (let t = -16.5; t <= 17 && n < (far ? 3 : 6); t += far ? 11 : 5.6) {
      const u = 22.6 + r() * 3,
        q = t + r() * 1.6;
      const S = 0.75 + r() * 0.55,
        k = r();
      if (free(u, q, 2.1)) {
        n++;
        tree(o, u, q, S, k < 0.18 ? 'autumn' : k < 0.3 ? 'pine' : 'broad');
      }
    }
    if (far) return;
    let b = 0;
    for (const t of [-12.4, -1.2, 1.8, 12.6]) {
      const u = (first ? 1 : -1) * bow(t),
        d = 27 + u - 1.75;
      if (b < 2 && d > 22 && d < 25.4) {
        bench(o, d, t);
        b++;
      }
    }
    for (let i = 0; i < 7; i++) {
      const u = 21.8 + r() * 4,
        t = -17 + r() * 34;
      if (free(u, t, 1.7))
        E.shape(
          ch,
          at.x(u, t),
          0.45,
          at.z(u, t),
          1 + r(),
          0.7 + r() * 0.5,
          1 + r(),
          pick(r, [0x5f843f, 0x78994c, 0x4f7539]),
          'sphere',
          'leaf',
        );
    }
    for (let i = 0; i < 26; i++) {
      const u = 21.6 + r() * 5,
        t = -18 + r() * 36,
        c = pick(r, [0xe6a050, 0xdc826f, 0xefe5bc, 0xb58ac8]);
      if (free(u, t, 1.3)) E.shape(ch, at.x(u, t), 0.27, at.z(u, t), 0.14, 0.12, 0.14, c, 'ball', 'plain');
    }
  },
  // A street for walking: patterned stone, two rows of trees, places to sit and something to buy.
  promenade(o) {
    const { E, ch, at, r, far, first } = o;
    paving(o, 0xd2c2a4);
    for (let t = -18; t <= 18; t += 6) at.box(24, 0.15, t, 6, 0.02, 0.7, 0x9a6a52, 'brick');
    at.box(26.9, 0.151, 0, 0.5, 0.02, 41, 0x9a6a52, 'brick');
    for (let t = -15; t <= 15; t += far ? 15 : 7.5) {
      tree(o, 23.3, t, 0.7 + r() * 0.15, 'broad');
      at.box(23.3, 0.155, t, 1.5, 0.04, 1.5, 0x5d4a38);
    }
    if (far) return;
    for (const t of [-11, -3.6, 3.6, 11]) if (r() < 0.8) bench(o, 24.5, t);
    const t = o.mine() < 0.5 ? -7.4 : 7.4,
      k = o.mine();
    for (const v of [-t, t]) keep(o, 27, v, 3, 3.4);
    if (first) {
      for (const t of [-14, 0, 14]) lamp(o, 27, t, at.turn);
      if (k < 0.5) kiosk(o, 27, t);
      else flowers(o, 27, t);
      flowers(o, 27, -t);
    }
  },
  // Stalls on both sides of a lane, under striped cloth.
  market(o) {
    const { E, ch, at, r, far } = o;
    paving(o, 0xc8b795);
    for (const t of [-14.4, -7.2, 0, 7.2, 14.4]) {
      if (r() < 0.18) continue;
      const c = pick(r, CLOTH),
        wares = pick(r, ['fruit', 'cloth', 'pots']);
      if (far) {
        at.box(23, 2.45, t, 2.6, 0.12, 4, c, 'fabric');
        at.box(23, 0.7, t, 1.2, 0.9, 3.4, 0x9b7550, 'wood');
        continue;
      }
      const p = at.part('Market stall', 23, 0.62, t, 1.1, 1.0, 3.4, 0x9b7550);
      at.box(23, 1.02, t, 1.2, 0.08, 3.5, 0xa9825a, 'wood', p);
      at.box(23.5, 0.6, t, 0.05, 0.84, 3.4, c, 'fabric', p);
      for (const u of [-0.5, 0.5])
        for (const v of [-1.6, 1.6]) at.box(23 + u * 1.9, 1.3, t + v, 0.07, 2.5, 0.07, 0x6b4a32, 'wood', p);
      for (let i = 0; i < 8; i++) {
        const v = t - 1.75 + i * 0.5;
        at.box(23.1, 2.62, v, 1.9, 0.05, 0.5, i % 2 ? 0xf3ecdc : c, 'fabric', p);
        at.box(24.05, 2.46, v, 0.05, 0.3, 0.5, i % 2 ? 0xf3ecdc : c, 'fabric', p);
      }
      for (let i = 0; i < 4; i++) {
        const v = t - 1.25 + i * 0.83,
          h = pick(r, FRUIT),
          n = r();
        if (wares === 'fruit') {
          at.box(23.15, 1.12, v, 0.62, 0.14, 0.7, 0xb48a5c, 'wood', p);
          for (let j = 0; j < 6; j++)
            at.shape(
              23.0 + (j % 2) * 0.28,
              1.23,
              v - 0.22 + Math.floor(j / 2) * 0.22,
              0.17,
              0.16,
              0.17,
              h,
              'ball',
              'plain',
              p,
            );
        } else if (wares === 'cloth')
          for (let j = 0; j < 3; j++)
            at.box(23.1, 1.1 + j * 0.07, v, 0.6, 0.065, 0.55 - 0.05 * j * n, pick(r, CLOTH), 'fabric', p);
        else {
          at.shape(23.05, 1.24, v, 0.3, 0.36, 0.3, pick(r, [0x3f6f8c, 0xb56a3a, 0xd8d2c4]), 'cyl', 'ceramic', p);
          at.shape(23.35, 1.17, v + 0.3, 0.18, 0.2, 0.18, h, 'ball', 'ceramic', p);
        }
      }
      const f = at.face + Math.PI;
      ch.spots.push(
        spot(at, 22.0, t, f, 'serve', p, { staff: true, role: 'Market trader' }),
        spot(at, 24.6, t - 0.7, at.face, 'order', p),
        spot(at, 24.7, t + 0.8, at.face, 'browse', p),
      );
      if (r() < 0.6) {
        const v = t + 2.3,
          q = at.part('Crate', 23, 0.42, v, 0.8, 0.55, 0.7, 0xa58a62);
        at.box(23, 0.42, v, 0.8, 0.55, 0.7, 0xa58a62, 'planks', q);
      }
    }
    if (!far && o.first) garlands(o, 3.6);
  },
  // Houses reach further here and leave a lane.
  alley(o) {
    const { E, ch, at, r, far, first, l } = o;
    at.shape(24, 0.146, 0, 6.02, 1, 41.8, 0x9b948a, 'tile', 'pave');
    at.box(26.8, 0.15, 0, 0.42, 0.02, 41.6, 0x6f6a64, 'brick');
    if (far) return;
    const free = (u, t, m = 0.8) => {
      const x = at.x(u, t),
        z = at.z(u, t);
      return !l.bs.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m);
    };
    for (let i = 0, n = 0; i < 14 && n < 4; i++) {
      const t = -16 + r() * 32,
        k = r();
      let u = null;
      for (let v = 22; v <= 25.4; v += 0.3)
        if (free(v, t, 0.75)) {
          u = v;
          break;
        }
      if (u === null) continue;
      n++;
      if (k < 0.35) {
        const p = at.part('Pallets', u, 0.55, t, 1.1, 0.8, 1.2, 0xa58a62);
        for (let j = 0; j < 5; j++)
          at.box(u, 0.21 + j * 0.15, t, 1.1, 0.1, 1.2, j % 2 ? 0x9b7a50 : 0xb08a5c, 'planks', p);
      } else if (k < 0.7) {
        const p = at.part('Dustbins', u, 0.62, t, 0.6, 0.95, 1.3, 0x4b5558);
        for (const v of [-0.34, 0.34]) {
          at.shape(u, 0.6, t + v, 0.52, 0.85, 0.52, 0x55605f, 'cyl', 'metal', p);
          at.shape(u, 1.05, t + v, 0.58, 0.07, 0.58, 0x3d4749, 'cyl', 'metal', p);
        }
      } else {
        const p = at.part('Planter', u, 0.4, t, 0.8, 0.6, 2, 0x8a5a3c);
        at.box(u, 0.4, t, 0.8, 0.55, 2, 0x8a5a3c, 'wood', p);
        for (const v of [-0.6, 0, 0.6])
          at.shape(u, 0.95, t + v, 0.8, 0.9, 0.8, pick(r, [0x64883f, 0x4a7038]), 'sphere', 'leaf', p);
      }
    }
    if (first) garlands(o, 2.9);
  },
  // Somewhere to play. The ring of the hoops is 3.05 m up.
  court(o) {
    const { E, ch, at, r, far, first } = o;
    at.shape(24, 0.146, 0, 6.02, 1, 41.8, 0xb9a184, 'tile', 'pave');
    at.box(24.4, 0.15, 0, 5.24, 0.02, 27, [0x3f6f8c, 0x9a4f3a, 0x4a7a5a][Math.floor(o.mine() * 3)], 'rubber');
    const line = (u, t, du, dt) => at.box(u, 0.163, t, du, 0.012, dt, 0xf1ede2, 'marking');
    line(21.9, 0, 0.09, 26.4);
    for (const e of [-1, 1]) {
      line(24.45, e * 13.2, 5.1, 0.09);
      line(26, e * 7.6, 2, 0.09);
      line(25, e * 10.4, 0.09, 5.6);
    }
    line(24.45, 0, 5.1, 0.09);
    if (first) {
      for (const e of [-1, 1]) {
        const t = e * 13.7,
          p = at.part('Basketball hoop', 27, 1.9, t, 0.3, 3.6, 0.3, 0x33383b);
        at.shape(27, 1.75, t, 0.16, 3.3, 0.16, 0x33383b, 'cyl', 'metal', p);
        at.box(27, 3.35, t - e * 0.35, 0.12, 0.1, 0.8, 0x33383b, 'metal', p);
        at.box(27, 3.5, t - e * 0.72, 1.8, 1.05, 0.05, 0xf4f1ea, 'plain', p);
        at.box(27, 3.3, t - e * 0.76, 0.6, 0.45, 0.02, 0xc8402c, 'plain', p);
        for (let i = 0; i < 12; i++) {
          const a = (i * TAU) / 12;
          at.shape(
            27 + Math.cos(a) * 0.23,
            3.05,
            t - e * 1.0 + Math.sin(a) * 0.23,
            0.03,
            0.03,
            0.13,
            0xe0641c,
            'box',
            'metal',
            p,
          );
        }
        for (let i = 0; i < 8; i++) {
          const a = (i * TAU) / 8;
          at.box(
            27 + Math.cos(a) * 0.17,
            2.82,
            t - e * 1.0 + Math.sin(a) * 0.17,
            0.012,
            0.42,
            0.012,
            0xf4f1ea,
            'plain',
            p,
          );
        }
        (ch.hoops ||= []).push({
          ch,
          p,
          x: at.x(27, t - e),
          y: 3.05,
          z: at.z(27, t - e),
          bx: Math.round(at.x(27, t) - at.x(27, t - e)),
          bz: Math.round(at.z(27, t) - at.z(27, t - e)),
        });
      }
    }
    if (far) return;
    if (first) for (const t of [-17.4, 17.4]) lamp(o, 25, t, at.turn);
    for (const t of [-5, 5]) bench(o, 21.5, t);
    for (const t of [-17.8, 17.8]) tree(o, 22.6, t, 0.8, 'broad');
    ch.spots.push(
      spot(at, 24, -3 + r() * 6, at.face + Math.PI, 'watchStand', null),
      spot(at, 23.2, 8, at.face + Math.PI / 2, 'play2', null, { kid: true }),
      spot(at, 24.6, 9, at.face - Math.PI / 2, 'play2', null, { kid: true }),
    );
  },
  // Bays along the first block, and the way in and out along the other.
  parking(o) {
    const { E, ch, at, r, far, first } = o;
    at.shape(24, 0.004, 0, 6.02, 1, 42, 0x70737a, 'tile', 'road');
    at.box(21.05, 0.1, 0, 0.2, 0.2, 42, 0xe7d6bf);
    if (!first) {
      for (const t of [-9, 9]) {
        at.box(24.3, 0.018, t, 0.12, 0.013, 3.4, 0xe9e3d2, 'marking');
        at.shape(24.3, 0.02, t + (t < 0 ? -1.9 : 1.9), 0.7, 0.013, 0.12, 0xe9e3d2, 'box', 'marking');
      }
      if (far) return;
      for (let t = -18; t <= 18; t += 6) {
        const p = at.part('Bollard', 21.7, 0.5, t, 0.2, 1, 0.2, 0xd9b03a);
        at.shape(21.7, 0.5, t, 0.16, 1, 0.16, 0xd9b03a, 'cyl', 'metal', p);
        at.shape(21.7, 0.82, t, 0.17, 0.12, 0.17, 0x22262a, 'cyl', 'metal', p);
      }
      lamp(o, 21.9, 3, at.face + Math.PI);
      return;
    }
    for (let t = -16.8; t <= 16.9; t += 2.8) at.box(23.8, 0.018, t, 5, 0.013, 0.1, 0xe9e3d2, 'marking');
    for (let i = 0; i < 12; i++) {
      const t = -15.4 + i * 2.8,
        k = r(),
        c = r(),
        back = r() < 0.5;
      if (k > 0.55) continue;
      const type = pick(() => c, ['sedan', 'hatch', 'suv', 'van', 'pickup', 'sedan']);
      E.car(
        ch,
        at.x(23.95, t),
        at.z(23.95, t),
        pick(r, [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a]),
        (o.a ? Math.PI / 2 : 0) + (back ? Math.PI : 0),
        type,
      );
      ch.cars.at(-1).lot = true;
    }
    if (!far) {
      const p = at.part('Ticket machine', 21.6, 0.85, 19, 0.4, 1.4, 0.4, 0x2f6a9c);
      at.box(21.6, 0.8, 19, 0.4, 1.3, 0.4, 0x2f6a9c, 'plain', p);
      at.box(21.82, 1.15, 19, 0.02, 0.3, 0.28, 0xdfe9ee, 'screen', p);
    }
  },
  // Pumps under a roof, a shop, and a car wash.
  fuel(o) {
    station(o, keep, lamp);
  },
  // A long basin with low jets.
  basin(o) {
    const { E, ch, at, r, far, first } = o;
    paving(o, 0xd9d2c2);
    if (first) {
      const p = at.part('Long basin', 27, 0.36, 0, 4, 0.5, 26, 0xcfc6b2);
      for (const u of [25.15, 28.85]) at.box(u, 0.38, 0, 0.34, 0.46, 26, 0xd6ccb7, 'concrete', p);
      for (const t of [-12.85, 12.85]) at.box(27, 0.38, t, 4, 0.46, 0.34, 0xd6ccb7, 'concrete', p);
      at.box(27, 0.47, 0, 3.5, 0.05, 25.4, 0x69c2cb, 'water', p);
      if (!far)
        for (let t = -10; t <= 10; t += 4)
          for (const u of [-0.9, 0.9]) {
            at.shape(27 + u, 0.85, t, 0.05, 0.8, 0.05, 0x9de7e8, 'cyl', 'water', p);
            at.shape(27 + u, 0.5, t, 0.6, 0.03, 0.6, 0xbfeef0, 'cyl', 'water', p);
          }
    }
    keep(o, 27, 0, 4.1, 26.2);
    for (const t of far ? [-14, 14] : [-15.6, -9.5, 9.5, 15.6]) tree(o, 22.8, t, 0.72, 'broad');
    if (far) return;
    for (const t of [-6, 0, 6]) bench(o, 23.4, t);
    for (const t of [-3, 3]) lamp(o, 22.6, t, at.face + Math.PI);
    ch.spots.push(
      spot(at, 24.4, (r() - 0.5) * 18, at.face + Math.PI, 'photo', null),
      spot(at, 24.4, (r() - 0.5) * 18, at.face + Math.PI, 'watchStand', null),
    );
  },
};
function spot(at, u, t, yaw, act, p, o = {}) {
  const x = at.x(u, t),
    z = at.z(u, t);
  return { x, y: 0.16, z, ax: x, az: z, yaw, act, h: 0, p, staff: false, f: 0, b: null, used: null, ...o };
}
// Lamps on wires across the lane, between posts.
function garlands(o, half) {
  const { E, ch, at, r } = o;
  for (const t of [-12, -4, 4, 12]) {
    const p = at.part('String of lamps', 27, 3.9, t, half * 2, 0.2, 0.1, 0x33383b, { kind: 'prop', solid: false });
    for (const e of [-1, 1]) at.box(27 + e * half, 2.1, t, 0.09, 4.1, 0.09, 0x33383b, 'metal', p);
    for (let i = 0; i <= 8; i++) {
      const k = (i / 8) * 2 - 1,
        y = 4.05 - 0.42 * (1 - k * k);
      at.shape(27 + k * half, y - 0.1, t, 0.11, 0.13, 0.11, i % 2 ? 0xffe1ae : 0xffc98a, 'ball', 'glow', p);
      if (i < 8) {
        const k2 = ((i + 1) / 8) * 2 - 1,
          y2 = 4.05 - 0.42 * (1 - k2 * k2);
        at.box(27 + ((k + k2) / 2) * half, (y + y2) / 2, t, half / 4, 0.02, 0.02, 0x22262a, 'plain', p);
      }
    }
    E.addLight(ch, at.x(27, t), 3.4, at.z(27, t));
    Object.assign(ch.lights.at(-1), { p, dim: true });
  }
}
function flowers(o, u, t) {
  const { at, r } = o,
    p = at.part('Flower bed', u, 0.45, t, 2.4, 0.6, 3.2, 0xb9ad95);
  at.box(u, 0.38, t, 2.4, 0.5, 3.2, 0xb9ad95, 'concrete', p);
  at.box(u, 0.62, t, 2.2, 0.06, 3, 0x675640, 'wood', p);
  for (let i = 0; i < 9; i++)
    at.shape(
      u - 0.7 + (i % 3) * 0.7,
      0.85,
      t - 1 + Math.floor(i / 3),
      0.75,
      0.6,
      0.8,
      pick(r, [0x64883f, 0x4a7038, 0x809a4c]),
      'sphere',
      'leaf',
      p,
    );
  for (let i = 0; i < 22; i++)
    at.shape(
      u - 1 + r() * 2,
      1.08,
      t - 1.4 + r() * 2.8,
      0.17,
      0.15,
      0.17,
      pick(r, [0xe6a050, 0xdc826f, 0xefe5bc, 0xb58ac8]),
      'ball',
      'plain',
      p,
    );
}
function kiosk(o, u, t) {
  const { at, r, ch } = o,
    c = pick(r, CLOTH),
    p = at.part('Kiosk', u, 1.4, t, 2.2, 2.5, 2.2, c);
  at.box(u, 0.65, t, 2.1, 1.0, 2.1, c, 'plain', p);
  for (const a of [-1, 1]) for (const b of [-1, 1]) at.box(u + a, 1.8, t + b, 0.1, 1.4, 0.1, 0x33383b, 'metal', p);
  at.box(u, 1.18, t, 2.4, 0.07, 2.4, 0xf3ecdc, 'wood', p);
  at.shape(u, 2.85, t, 3, 0.8, 3, c, 'roof', 'fabric', p);
  at.box(u, 2.44, t, 2.5, 0.12, 2.5, 0xf3ecdc, 'plain', p);
  for (let i = 0; i < 7; i++) at.box(u - 0.9 + i * 0.3, 1.34, t - 0.8, 0.2, 0.26, 0.2, pick(r, FRUIT), 'plain', p);
  ch.spots.push(
    spot(at, u - 1.8, t, at.face + Math.PI, 'order', p),
    spot(at, u - 1.8, t + 0.9, at.face + Math.PI, 'browse', p),
  );
}

// ---------- Open corners of plots ----------
export function yard(E, ch, l, y, i) {
  const r = stream(Math.round(y.x * 4), Math.round(y.z * 4), i),
    { x, z, w, d } = y,
    kind = l.theme.kind,
    q = r(),
    far = !ch.detail;
  if (kind !== 'garden' && w * d > 70 && Math.max(w, d) > 10 && q < (kind === 'industrial' ? 0.75 : 0.4)) {
    // a yard with parked cars
    E.box(ch, x, 0.15, z, w - 0.6, 0.02, d - 0.6, 0x6f7276, null, 'gravel');
    const along = w >= d,
      L = (along ? w : d) - 1.2,
      n = Math.floor(L / 2.8),
      depth = along ? d : w;
    if (depth < 5.6) return;
    for (let k = 0; k <= n; k++) {
      const t = -n * 1.4 + k * 2.8;
      along
        ? E.box(ch, x + t, 0.163, z, 0.1, 0.012, 4.8, 0xe9e3d2, null, 'marking')
        : E.box(ch, x, 0.163, z + t, 4.8, 0.012, 0.1, 0xe9e3d2, null, 'marking');
    }
    raised(ch, 0.13, () => {
      for (let k = 0; k < n; k++) {
        const t = -n * 1.4 + (k + 0.5) * 2.8,
          on = r(),
          c = r(),
          b = r() < 0.5;
        if (on < 0.5)
          E.car(
            ch,
            along ? x + t : x,
            along ? z : z + t,
            [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266][Math.floor(c * 6)],
            (along ? 0 : Math.PI / 2) + (b ? Math.PI : 0),
            pick(r, kind === 'industrial' ? ['van', 'pickup', 'van'] : ['sedan', 'hatch', 'suv']),
          );
        if (on < 0.5) ch.cars.at(-1).lot = true;
      }
    });
    return;
  }
  if (q < 0.86 || kind === 'garden') {
    // a small garden behind a low hedge
    E.box(ch, x, 0.18, z, w - 0.8, 0.08, d - 0.8, 0x86a05a, null, 'grass');
    const n = far ? 1 : 1 + Math.floor((w * d) / 45);
    for (let k = 0; k < n; k++)
      E.tree(
        ch,
        x + (r() - 0.5) * (w - 3.4),
        z + (r() - 0.5) * (d - 3.4),
        0.62 + r() * 0.45,
        pick(r, ['broad', 'broad', 'autumn', 'pine', 'maple']),
      );
    if (far) return;
    for (const e of [-1, 1])
      for (const [lx, lz, sx, sz] of [
        [0, e * (d / 2 - 0.55), w - 3, 0.55],
        [e * (w / 2 - 0.55), 0, 0.55, d - 3],
      ]) {
        if (r() < 0.45) continue;
        const p = E.part(ch, 'Hedge', x + lx, 0.55, z + lz, sx, 0.8, sz, 0x5f843f, { kind: 'prop' }),
          m = Math.max(1, Math.round(Math.max(sx, sz) / 0.9));
        for (let k = 0; k < m; k++) {
          const t = ((k + 0.5) / m - 0.5) * Math.max(sx, sz);
          E.shape(
            ch,
            x + lx + (sx > sz ? t : 0),
            0.6,
            z + lz + (sx > sz ? 0 : t),
            1.15,
            1.0,
            0.95,
            pick(r, [0x5f843f, 0x6d9148, 0x547a3c]),
            'sphere',
            'leaf',
            p,
          );
        }
      }
    if (Math.min(w, d) > 7) E.bench(ch, x, z + (d / 2 - 1.7), Math.PI);
    return;
  }
  // A paved court with tables to sit at.
  E.box(ch, x, 0.15, z, w - 0.6, 0.02, d - 0.6, 0xb98a68, null, 'brick');
  if (far) return;
  E.tree(ch, x, z, 0.9, 'broad');
  E.planter(ch, x, z - d / 2 + 1.2, Math.min(4, w - 2), 0.9, 0, true);
  for (const e of [-1, 1]) E.bench(ch, x + e * (w / 2 - 1.4), z, e < 0 ? Math.PI / 2 : -Math.PI / 2);
}

// ---------- Hills ----------
export const BASE = 0.14;
let path = null;
const gravel = (E) =>
  (path ||= new THREE.MeshStandardMaterial({
    map: E.mats.gravel.map,
    normalMap: E.mats.gravel.normalMap,
    color: 0xd8c49a,
    roughness: 0.95,
    side: THREE.DoubleSide,
  }));
export function buildHill(E, ch, l) {
  const H = l.hill,
    X = l.x,
    Z = l.z,
    S = 20,
    n = ch.detail ? 81 : 21,
    step = (S * 2) / (n - 1),
    h = (u, v) => BASE + rise(H, u, v),
    P = [],
    N = [],
    I = [],
    v3 = new THREE.Vector3(),
    r = stream(l.ix, l.iz, 404),
    r2 = stream(l.ix, l.iz, 405);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const u = -S + i * step,
        v = -S + j * step,
        y = rise(H, u, v);
      P.push(X + u, y > 0.01 ? BASE + y : 0.1, Z + v);
      v3.set(h(u - 0.5, v) - h(u + 0.5, v), 1, h(u, v - 0.5) - h(u, v + 0.5)).normalize();
      N.push(v3.x, v3.y, v3.z);
      if (i && j) {
        const a = (i - 1) * n + j - 1,
          b = a + n;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
  const add = (g, m) => {
    const q = new THREE.Mesh(g, m);
    q.receiveShadow = true;
    q.castShadow = ch.detail;
    ch.group.add(q);
    (ch.own ||= []).push(g);
    return q;
  };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setIndex(I);
  add(g, E.mats.ground);
  // The path winds round the hill to its top.
  const way = Array.from({ length: 91 }, (_, i) => climbAt(H, i / 90));
  {
    const P = [],
      N = [],
      T = [],
      I = [];
    way.forEach(([a, b], i) => {
      const [c, d] = way[Math.min(90, i + 1)],
        [e, f] = way[Math.max(0, i - 1)],
        l = Math.hypot(c - e, d - f) || 1,
        nx = -(d - f) / l,
        nz = (c - e) / l;
      for (const s of [-1, 1]) {
        const u = a + nx * s * 1.05,
          v = b + nz * s * 1.05;
        P.push(X + u, Math.max(BASE + 0.02, h(u, v) + 0.045), Z + v);
        N.push(0, 1, 0);
        T.push((X + u) / 2.2, (Z + v) / 2.2);
      }
      if (i) {
        const k = i * 2;
        I.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2));
    g.setIndex(I);
    const m = add(g, gravel(E));
    m.castShadow = false;
  }
  const near = (u, v) => Math.min(...way.map(([a, b]) => Math.hypot(a - u, b - v))),
    put = (u, v, make, sink = 0.12) => raised(ch, rise(H, u, v) - sink * Math.min(1, rise(H, u, v)), make),
    top = Math.hypot;
  let trees = 0;
  for (let i = 0; i < 70 && trees < (ch.detail ? 15 : 6); i++) {
    const u = (r() - 0.5) * 36,
      v = (r() - 0.5) * 36,
      s = 0.7 + r() * 0.75,
      k = r();
    if (near(u, v) < 2.0 || top(u - H.x, v - H.z) < 4.2) continue;
    trees++;
    put(
      u,
      v,
      () => E.tree(ch, X + u, Z + v, s, k < 0.3 ? 'pine' : k < 0.45 ? 'autumn' : k < 0.55 ? 'maple' : 'broad'),
      0.3,
    );
  }
  const [tx, tz] = [H.x, H.z];
  lookout(E, ch, X + tx, Z + tz, h(tx, tz) - BASE, Math.floor(r2() * 4), r2);
  if (!ch.detail) return;
  for (let i = 0; i < 9; i++) {
    const u = (r2() - 0.5) * 35,
      v = (r2() - 0.5) * 35,
      s = r2();
    if (near(u, v) < 1.9 || top(u - tx, v - tz) < 4) continue;
    put(u, v, () =>
      E.shape(ch, X + u, 0.2, Z + v, 1 + s * 1.9, 0.7 + s, 1.2 + s * 1.4, 0x8d8272, 'sphere', 'rock', null, s, s * 5),
    );
  }
  // Benches beside the path, facing away from the hill, and lamps to find the way at night.
  for (const t of [0.16, 0.42, 0.68]) {
    const i = Math.round(t * 90),
      [a, b] = way[i],
      d = Math.max(0.1, top(a - tx, b - tz)),
      nx = (a - tx) / d,
      nz = (b - tz) / d,
      u = a - nx * 1.75,
      v = b - nz * 1.75;
    if (near(u, v) > 1.3 && Math.max(Math.abs(u), Math.abs(v)) < 18.5) {
      const y = h(a, b) - BASE;
      raised(ch, y - 0.02, () => E.bench(ch, X + u, Z + v, Math.atan2(nx, nz)));
      for (const s of ch.spots.slice(-2)) s.y = 0.16 + y;
    }
  }
  for (const t of [0.05, 0.3, 0.55, 0.8]) {
    const i = Math.round(t * 90),
      [a, b] = way[i],
      d = Math.max(0.1, top(a - tx, b - tz)),
      u = a + ((a - tx) / d) * 1.5,
      v = b + ((b - tz) / d) * 1.5;
    if (near(u, v) > 1.2 && Math.max(Math.abs(u), Math.abs(v)) < 19.6)
      raised(ch, rise(H, u, v) - 0.05, () => E.lamp(ch, X + u, Z + v, Math.atan2(-(b - tz), -(a - tx))));
  }
  for (const [a, b, yaw, act] of [
    [1.7, 0, Math.PI / 2, 'photo'],
    [-1.7, 0.4, -Math.PI / 2, 'watchStand'],
    [0.3, 1.8, 0, 'yoga'],
  ])
    ch.spots.push({
      x: X + tx + a,
      y: h(tx + a, tz + b) + 0.02,
      z: Z + tz + b,
      ax: X + tx + a,
      az: Z + tz + b,
      yaw,
      act,
      h: 0,
      p: null,
      staff: false,
      f: 0,
      b: null,
      used: null,
    });
  E.sign(ch, l.landmark.toUpperCase(), X - 5, 0.98, Z + 19.7, 6.3, 0.71, '#345a56', '#f4e6cf');
  for (const u of [-7.9, -2.1]) E.box(ch, X + u, 0.55, Z + 19.8, 0.19, 1.1, 0.19, 0x4f6c62, null, 'metal');
}
function lookout(E, ch, x, z, y, kind, r) {
  raised(ch, y, () => {
    if (kind === 0) {
      const p = E.part(ch, 'Pavilion', x, 1.9, z, 4.2, 3.6, 4.2, 0xe9e2d0, { kind: 'landmark', solid: false });
      E.shape(ch, x, 0.18, z, 4.4, 0.16, 4.4, 0xcfc6b2, 'cyl', 'concrete', p);
      for (let i = 0; i < 6; i++) {
        const a = (i * TAU) / 6 + 0.3;
        E.shape(ch, x + Math.cos(a) * 1.85, 1.45, z + Math.sin(a) * 1.85, 0.2, 2.5, 0.2, 0xf1ede2, 'cyl', 'plain', p);
      }
      E.shape(ch, x, 2.78, z, 4.5, 0.18, 4.5, 0xe9e2d0, 'cyl', 'plain', p);
      E.shape(ch, x, 3.5, z, 4.9, 1.3, 4.9, 0x5d7f78, 'cone', 'roof', p);
      E.shape(ch, x, 4.25, z, 0.24, 0.3, 0.24, 0xd9b26a, 'ball', 'metal', p);
    } else if (kind === 1) {
      for (let i = 0; i < 8; i++) {
        const a = (i * TAU) / 8,
          s = 0.8 + r() * 0.5,
          p = E.part(
            ch,
            'Standing stone',
            x + Math.cos(a) * 2.9,
            0.95 * s,
            z + Math.sin(a) * 2.9,
            0.7,
            2 * s,
            0.5,
            0x8d8272,
            { kind: 'landmark' },
          );
        E.shape(
          ch,
          p.x,
          0.9 * s,
          p.z,
          0.75,
          2.1 * s,
          0.5,
          0x9a8f80,
          'box',
          'rock',
          p,
          0,
          -a + Math.PI / 2,
          (r() - 0.5) * 0.12,
        );
      }
    } else if (kind === 2) {
      const p = E.part(ch, 'Telescope', x, 0.9, z, 0.6, 1.5, 0.6, 0x2f6a9c, { kind: 'prop' });
      E.shape(ch, x, 0.65, z, 0.14, 1.1, 0.14, 0x33383b, 'cyl', 'metal', p);
      E.shape(ch, x, 1.35, z, 0.26, 0.9, 0.26, 0x2f6a9c, 'cyl', 'metal', p, 1.25, 0.6);
      for (const k of [-1, 1]) E.bench(ch, x + k * 2, z + 0.6, k < 0 ? Math.PI / 2 : -Math.PI / 2);
      for (const s of ch.spots.slice(-4)) s.y = 0.16 + y;
    } else {
      const p = E.part(ch, 'Flagpole', x, 4.2, z, 0.3, 8.2, 0.3, 0xe9e2d0, { kind: 'landmark' });
      E.shape(ch, x, 0.3, z, 1.4, 0.35, 1.4, 0xcfc6b2, 'cyl', 'concrete', p);
      E.shape(ch, x, 4.3, z, 0.12, 8, 0.12, 0xf1ede2, 'cyl', 'plain', p);
      E.box(ch, x + 1.1, 7.5, z, 2.1, 1.3, 0.04, 0x2f8f86, p, 'fabric');
      E.shape(ch, x + 1.1, 7.5, z, 0.7, 0.7, 0.06, 0xf4d35e, 'ball', 'plain', p);
      E.bench(ch, x - 1.9, z, Math.PI / 2);
      for (const s of ch.spots.slice(-2)) s.y = 0.16 + y;
    }
  });
}

// ---------- Terraces ----------
// Low walls where the land beside a house is higher or lower than the house (slope.js), and steps where that is so before a door. They lie like the streets: solid, but nothing breaks them.
export function terraces(E, ch, l) {
  const S = lie.slope,
    T = S.terraces(l.ix, l.iz);
  if (!T.length || !ch.detail) return;
  const V = [],
    N = [],
    UV = [],
    put = (x0, x1, z0, z1, lo, hi) => {
      // What the picture will lift is taken away here, corner by corner, so that these stay level.
      const P = [];
      for (const [a, b, c] of [
        [x0, lo, z0],
        [x1, lo, z0],
        [x1, lo, z1],
        [x0, lo, z1],
        [x0, hi, z0],
        [x1, hi, z0],
        [x1, hi, z1],
        [x0, hi, z1],
      ])
        P.push([a, lie.under(a, c, b), c]);
      for (const [a, b, c, d, n] of [
        [4, 7, 6, 5, [0, 1, 0]],
        [3, 2, 6, 7, [0, 0, 1]],
        [1, 0, 4, 5, [0, 0, -1]],
        [2, 1, 5, 6, [1, 0, 0]],
        [0, 3, 7, 4, [-1, 0, 0]],
      ])
        for (const i of [a, b, c, a, c, d]) {
          V.push(...P[i]);
          N.push(...n);
          UV.push((P[i][0] + P[i][2]) * 0.5, P[i][1] * 0.5);
        }
    };
  const there = [...ch.colliders],
    hits = (a, m) =>
      there.some(
        (c) => c.minY < 1.2 && a.minX - m < c.maxX && a.maxX + m > c.minX && a.minZ - m < c.maxZ && a.maxZ + m > c.minZ,
      ),
    escape = (x, z) =>
      ch.parts.some((p) => p.id.includes(':escape') && Math.abs(p.x - x) < 1.5 && Math.abs(p.z - z) < 4);
  // Doors get steps instead, and the shutters of garages a ramp.
  const ways = [
      ...ch.buildings.flatMap((b) => b.doors.map((o) => ({ x: o.x, z: o.z, r: 1.6 }))),
      ...ch.doors.map((o) => ({ x: o.x, z: o.z, r: o.shutter ? o.dw / 2 + 0.5 : 1.6 })),
    ],
    door = (x, z) => ways.some((o) => Math.hypot(o.x - x, o.z - z) < o.r + 0.75);
  T.forEach((t) => {
    const b = ch.buildings.find(
      (q) => Math.abs(q.x - (t.x0 + t.x1) / 2) < 0.1 && Math.abs(q.z - (t.z0 + t.z1) / 2) < 0.1,
    );
    for (const [x, z, w, d, lo, hi] of walls(S, t)) {
      const c = {
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2,
        minY: 0,
        maxY: 0.15 + Math.min(0.9, hi - lo - 0.4),
        p: null,
      };
      if (Math.max(Math.abs(x - l.x), Math.abs(z - l.z)) > 20.4 || hits(c, 0.04) || escape(x, z) || door(x, z))
        continue;
      put(c.minX, c.maxX, c.minZ, c.maxZ, lo, hi);
      ch.colliders.push(c);
    }
    for (const o of b?.doors || []) {
      const w = o.side === 'w',
        X = t.x0 - t.m[0],
        Z = t.z1 + t.m[3],
        k = (w ? S.up(X - 1.1, o.z) : S.up(o.x, Z + 1.1)) - t.h,
        n = Math.round(Math.abs(k) / 0.15),
        D = 1 / n;
      for (let j = 0; j < n; j++) {
        const lo = t.h + (k * (j + 0.5)) / n - 0.3,
          hi = t.h + 0.16 + (k * (j + (k < 0 ? 0.3 : 0.8))) / n;
        if (w) put(X - (j + 1) * D - 0.02, X - j * D, o.z - 1.5, o.z + 1.5, lo, hi);
        else put(o.x - 1.5, o.x + 1.5, Z + j * D, Z + (j + 1) * D + 0.02, lo, hi);
      }
    }
  });
  if (!V.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
  const m = new THREE.Mesh(g, E.mats.concrete);
  m.castShadow = m.receiveShadow = true;
  ch.group.add(m);
  (ch.own ||= []).push(g);
}
