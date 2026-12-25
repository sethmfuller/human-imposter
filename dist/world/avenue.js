// Boulevards that cut across a block from corner to corner, so that five or six streets meet, and roundabouts. Which blocks and crossings follows from the plan (plan.js); how traffic gets through is in life.js.
// Pure: swerve(), ringWay(), cutWay(), smooth(), along(), span(), clear(). buildCut() and buildRing() draw them. What cannot be damaged (paving, kerbs, median) lies like the streets; trees, lamps, benches and what stands in a roundabout are parts.
import * as THREE from '../vendor/three/three.module.min.js';
// As in embassy.js. nav.js asks this module, so it must not lead back to one that asks nav.js.
const named = (ch, name, make) => {
  ch.ns = 'avenue/' + name + '#';
  ch.nsCount = 0;
  make();
  ch.ns = '';
  ch.nsCount = 0;
};

export const HALF = 5.4,
  MEDIAN = 0.8,
  LANE = 3.0,
  ISLAND = 2.6; // metres: half a boulevard from its middle to the kerb, half its planted strip, the middle of a lane, the radius of a roundabout's island
const CELL = 54,
  LOT = 42,
  R = LOT / 2,
  LEG = LOT - HALF * Math.SQRT2,
  S2 = Math.SQRT1_2,
  NEAR = 9,
  OUT = 3.4,
  ease = (t) => {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  };
// How far to the right of their lane somebody drives who is `d` metres before or behind the middle of a roundabout.
export const swerve = (d) => OUT * ease(1 - Math.abs(d) / NEAR);
// A smooth line through points.
export function smooth(P, n = 6) {
  const out = [],
    at = (i) => P[Math.max(0, Math.min(P.length - 1, i))];
  for (let i = 0; i < P.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n,
        u = t * t,
        v = u * t;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * b[j] +
              (c[j] - a[j]) * t +
              (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u +
              (3 * b[j] - a[j] - 3 * c[j] + d[j]) * v),
        ),
      );
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
export const span = (W) => W.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - W[i - 1][0], p[1] - W[i - 1][1]) : 0), 0);
// Where somebody is who has gone s metres along a line, and which way they face: [x, z, dx, dz].
export function along(W, s) {
  for (let i = 1; i < W.length; i++) {
    const [a, b] = W[i - 1],
      [c, d] = W[i],
      l = Math.hypot(c - a, d - b);
    if (s <= l || i === W.length - 1) {
      const t = l ? Math.min(1, s / l) : 0;
      return [a + (c - a) * t, b + (d - b) * t, (c - a) / (l || 1), (d - b) / (l || 1)];
    }
    s -= l;
  }
  return [...W[0], 0, -1];
}
// Left at a roundabout: three quarters of the way round. from: where the car is, (x, z): the middle, (fx, fz): the way it faces.
export function ringWay(from, x, z, fx, fz) {
  const rx = -fz,
    rz = fx,
    at = (r, f) => [x + rx * r + fx * f, z + rz * r + fz * f];
  return smooth([
    from,
    at(4.4, -2.7),
    at(5.1, 0.2),
    at(3.6, 3.7),
    at(0.1, 5.1),
    at(-3.5, 4.2),
    at(-6.2, 1.75 + swerve(6.2)),
  ]);
}
// Along a boulevard: from the car to the crossing (x, z), across the block by (qx, qz) (each 1 or -1), and out at the other end along (ex, ez).
export function cutWay(from, x, z, fx, fz, qx, qz, ex, ez) {
  const X = x + qx * CELL,
    Z = z + qz * CELL,
    q = [qx * S2, qz * S2],
    rq = [-q[1], q[0]],
    on = (a, b, s, l) => [a + q[0] * s + rq[0] * l, b + q[1] * s + rq[1] * l],
    a = on(x, z, 9.5, LANE),
    b = on(X, Z, -9.5, LANE),
    n = 4,
    mid = Array.from({ length: n - 1 }, (_, i) => {
      const t = (i + 1) / n;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    });
  const right = (dx, dz) => [-dz, dx],
    [r0, r1] = right(fx, fz),
    [s0, s1] = right(ex, ez),
    W = smooth([
      from,
      [x - fx * 2.4 + r0 * 1.9, z - fz * 2.4 + r1 * 1.9],
      a,
      ...mid,
      b,
      [X + ex * 2.4 + s0 * 1.9, Z + ez * 2.4 + s1 * 1.9],
      [X + ex * 6.2 + s0 * 1.75, Z + ez * 6.2 + s1 * 1.75],
    ]);
  // stop: metres to the line where they wait for the crossing at the other end.
  let stop = 0,
    best = 1e9,
    s = 0;
  const h = on(X, Z, -17.2, LANE);
  W.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] - W[i - 1][0], p[1] - W[i - 1][1]);
    const d = Math.hypot(p[0] - h[0], p[1] - h[1]);
    if (d < best) {
      best = d;
      stop = s;
    }
  });
  return { way: W, stop, cx: X, cz: Z, nx: ex, nz: ez };
}
// Whether the crossing at (x, z) is free for somebody who comes out of a boulevard. cars: the traffic; green(axis): who may drive there; bold: they have waited long enough.
export function clear(me, cars, x, z, green, bold = false) {
  for (const o of cars) {
    if (o === me || o.empty || o.parked) continue;
    const dx = x - o.x,
      dz = z - o.z,
      d = Math.hypot(dx, dz);
    if (d > 26 || me.behindOf === o) continue;
    if (d < 8 && (o.v > 0.4 || o.turn)) return false;
    if (bold || o.turn) continue;
    const f = -Math.sin(o.yaw) * dx - Math.cos(o.yaw) * dz;
    if (f > 0 && f > d * 0.8 && o.v > 1.5 && green(o.axis) && d < 8 + o.v * 1.6) return false;
  }
  return true;
}
// Whether a place, in metres from the middle of the block, is on the boulevard itself. k: 1 from the north-west to the south-east, -1 from the north-east to the south-west. 0: no, 1: a lane, 2: the median.
export function lane(k, u, v) {
  if (Math.max(Math.abs(u), Math.abs(v)) > R) return 0;
  const d = Math.abs(k > 0 ? u - v : u + v) * S2;
  return d >= HALF ? 0 : d < MEDIAN && Math.abs(k > 0 ? u + v : u - v) * S2 < R * Math.SQRT2 - 1 ? 2 : 1;
}
// Pedestrians cross at both ends, over the median, and in the middle.
export const zebra = (k, u, v) => {
  const s = Math.abs(k > 0 ? u + v : u - v) * S2;
  return s < 1.5 || (s > 21.2 && s < 25);
};

let prism = null;
// Half a square, one unit in size: the corner with the right angle at (-.5, -.5).
function half(E) {
  if (prism) return;
  prism = 1;
  const s = new THREE.Shape(
      [
        [-0.5, -0.5],
        [0.5, -0.5],
        [-0.5, 0.5],
      ].map(([a, b]) => new THREE.Vector2(a, -b)),
    ),
    g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, -0.5, 0);
  E.geo.a_half = g;
}
export function buildCut(E, ch, l) {
  half(E);
  const { x, z } = l,
    k = l.cut,
    D = ch.detail,
    r = E.rand(E.hash(l.ix, l.iz, 611)),
    box = (a, y, b, w, h, d, c, m, turn = 0, p = null) =>
      E.shape(ch, x + a, y, z + b, w, h, d, c, 'box', m, p, 0, turn),
    T = k > 0 ? Math.PI / 4 : -Math.PI / 4;
  // (s, o): metres along the boulevard from the middle, and to its side.
  const at = (s, o) => (k > 0 ? [(s - o) * S2, (s + o) * S2] : [(-s - o) * S2, (s - o) * S2]),
    put = (s, o, w, h, d, y, c, m) => {
      const [a, b] = at(s, o);
      box(a, y, b, w, h, d, c, m, T);
    };
  for (const e of [0, 1]) {
    // The right angle of each half lies in the corner that the boulevard does not touch.
    const sx = k > 0 ? (e ? 1 : -1) : e ? 1 : -1,
      sz = k > 0 ? -sx : sx,
      yaw = sx < 0 && sz < 0 ? 0 : sx < 0 ? Math.PI / 2 : sz < 0 ? -Math.PI / 2 : Math.PI,
      tri = (leg, y, h, c, m, inset = 0) =>
        E.shape(
          ch,
          x + sx * (R - inset - leg / 2),
          y,
          z + sz * (R - inset - leg / 2),
          leg,
          h,
          leg,
          c,
          'a_half',
          m,
          null,
          0,
          yaw,
        );
    tri(LEG, 0.05, 0.18, 0xbeb8a7, 'concrete');
    tri(LEG - 0.5, 0.052, 0.182, 0xbdb8ae, 'pave', 0.12);
    tri(LEG - 10.5, 0.075, 0.18, 0x86a05a, 'grass', 3.1);
    const n = 24,
      w = LEG / n;
    for (let i = 0; i < n; i++) {
      const a = R - (i + 0.5) * w,
        d = LEG - (i + 0.5) * w;
      ch.floors.push({
        minX: x + sx * a - w / 2,
        maxX: x + sx * a + w / 2,
        minZ: z + Math.min(sz * R, sz * (R - d)),
        maxZ: z + Math.max(sz * R, sz * (R - d)),
        minY: -0.01,
        maxY: 0.14,
        p: null,
      });
    }
    // Kerbs along both streets and the boulevard.
    box(sx * (R - LEG / 2), 0.156, sz * (R - 0.1), LEG, 0.16, 0.19, 0xe7d6bf, 'concrete');
    box(sx * (R - 0.1), 0.155, sz * (R - LEG / 2), 0.19, 0.16, LEG, 0xe7d6bf, 'concrete');
    const side = Math.sign(at(0, 1)[0] * sx);
    put(0, side * (HALF + 0.1), 0.19, 0.16, LEG * Math.SQRT2 - 0.2, 0.154, 0xe7d6bf, 'concrete');
    const lawn = (a, b, w, d) => box(sx * a, 0.171, sz * b, w, 0.02, d, 0x86a05a, 'grass');
    lawn(12.4, 12.4, 10.8, 10.8);
    lawn(15.6, 3.4, 4.4, 7);
    lawn(3.4, 15.6, 7, 4.4);
    named(ch, 'row' + e, () => {
      for (const s of [-15.5, -9.3, 9.3, 15.5]) {
        const [a, b] = at(s, side * (HALF + 1.5));
        E.tree(ch, x + a, z + b, 0.95 + r() * 0.3, 'maple');
      }
      if (!D) return;
      for (const s of [-12.4, 0, 12.4]) {
        const [a, b] = at(s, side * (HALF + 0.75));
        E.lamp(ch, x + a, z + b, Math.atan2(-sx, -sz) - Math.PI / 2);
      }
      for (const s of [-6.2, 6.2]) {
        const [a, b] = at(s, side * (HALF + 1.9));
        E.bench(ch, x + a, z + b, Math.atan2(-sx, -sz));
      }
      E.tree(ch, x + sx * 13.6, z + sz * 13.6, 1.5, 'broad');
      E.planter(ch, x + sx * 8.6, z + sz * 16.6, 3.4, 1.1, 0, true);
      E.planter(ch, x + sx * 16.6, z + sz * 8.6, 1.1, 3.4, 0, true);
    });
  }
  // The planted strip in the middle, open where people cross, and the marks on the road.
  for (const [a, b] of [
    [-20.4, -2.2],
    [2.2, 20.4],
  ]) {
    put((a + b) / 2, 0, MEDIAN * 2, 0.18, b - a, 0.06, 0xd8cbb4, 'concrete');
    put((a + b) / 2, 0, MEDIAN * 2 - 0.3, 0.03, b - a - 0.3, 0.16, 0x86a05a, 'grass');
  }
  for (const e of [-1, 1]) put(e * 26.6, 0, 1.7, 0.18, 2.6, 0.06, 0xd8cbb4, 'concrete');
  for (const m of [-23.1, 0, 23.1])
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) put(m, s * (1.35 + i * 1.08), 0.55, 0.014, 2.8, 0.022, 0xe8dfca, 'marking');
  for (const e of [-1, 1]) put(e * 21, e * LANE, LANE * 1.45, 0.014, 0.32, 0.022, 0xf0ead8, 'marking');
  named(ch, 'median', () => {
    for (const s of [-17, -11.3, -5.6, 5.6, 11.3, 17]) {
      const [a, b] = at(s, 0);
      D && Math.abs(s) === 11.3
        ? E.planter(ch, x + a, z + b, 1.1, 1.1, 0, true)
        : E.tree(ch, x + a, z + b, 0.8 + r() * 0.15, 'broad');
    }
  });
}
// What stands in the middle of a roundabout whose crossing is (x, z).
export function buildRing(E, ch, x, z) {
  const r = E.rand(E.hash(Math.round(x), Math.round(z), 613)),
    kind = Math.floor(r() * 4),
    c = (y, w, h, col, m, p = null) => E.shape(ch, x, y, z, w, h, w, col, 'cyl', m, p),
    D = ch.detail;
  c(0.05, ISLAND * 2 + 1.1, 0.1, 0xa79a86, 'concrete');
  c(0.11, ISLAND * 2, 0.2, 0xe2d6bf, 'concrete');
  c(0.215, ISLAND * 2 - 0.45, 0.03, 0x86a05a, 'grass');
  if (D)
    for (let i = 0; i < 20; i++) {
      const a = (i / 20) * Math.PI * 2;
      E.shape(
        ch,
        x + Math.cos(a) * (ISLAND - 0.55),
        0.32,
        z + Math.sin(a) * (ISLAND - 0.55),
        0.42,
        0.3,
        0.42,
        [0xd8432e, 0xe9b83a, 0xf4efe4, 0xc0508a][(kind + (i % 2)) % 4],
        'ball',
        'leaf',
      );
    }
  named(ch, 'ring', () => {
    if (kind === 0) E.tree(ch, x, z, 1.25, 'autumn');
    else {
      const p = E.part(
        ch,
        kind === 1 ? 'Clock column' : kind === 2 ? 'Fountain' : 'Obelisk',
        x,
        1.4,
        z,
        2.0,
        2.8,
        2.0,
        0xcfc6b2,
        { kind: 'landmark' },
      );
      c(0.42, 2.2, 0.5, 0xcfc6b2, 'concrete', p);
      if (kind === 1) {
        c(2.2, 0.34, 3.4, 0x2f4a44, 'metal', p);
        E.box(ch, x, 4.2, z, 0.95, 0.95, 0.95, 0x2f4a44, p, 'metal');
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2;
          E.shape(
            ch,
            x + Math.sin(a) * 0.485,
            4.2,
            z + Math.cos(a) * 0.485,
            0.74,
            0.02,
            0.74,
            0xfaf3df,
            'cyl',
            'glow',
            p,
            Math.PI / 2,
            0,
            i % 2 ? Math.PI / 2 : 0,
          );
        }
        E.shape(ch, x, 4.95, z, 0.8, 0.6, 0.8, 0x2f4a44, 'cone', 'metal', p);
      } else if (kind === 2) {
        c(0.7, 1.9, 0.05, 0x8fc4cc, 'water', p);
        c(1.2, 0.3, 1.4, 0xcfc6b2, 'concrete', p);
        c(1.85, 1.3, 0.16, 0xd9d1bd, 'concrete', p);
        c(1.95, 1.1, 0.04, 0x8fc4cc, 'water', p);
        c(2.25, 0.2, 0.6, 0xcfc6b2, 'concrete', p);
      } else {
        E.shape(ch, x, 2.6, z, 0.9, 3.9, 0.9, 0xd6cbb2, 'box', 'concrete', p);
        E.shape(
          ch,
          x,
          4.85,
          z,
          0.9,
          0.7,
          0.9,
          0xc9a24a,
          'cone',
          'gold' in E.mats ? 'gold' : 'metal',
          p,
          0,
          Math.PI / 4,
        );
      }
    }
  });
}
