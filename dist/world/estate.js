// The estate: the walled hill south of the city that the embassy stands on. It takes the place of 7 x 7 city blocks and is the same in every world.
// The first half is pure (shape of the ground, where the streets stop) and tested in tests/. Ground heights are metres above the city's streets.
// X and Z are metres from the middle of the estate: X is east, Z is south, so the city and the gate are at negative Z.
import { roundBox } from '../people/nav.js';

const CELL = 54;
export const AREA = { x0: -3, x1: 3, z0: 4, z1: 10 },
  HEART = { ix: 0, iz: 7 }; // blocks
export const HILL = 24,
  EDGE = 180,
  GATE = 4.6; // height of the hilltop, wall to middle, half the gateway
const CX = HEART.ix * CELL,
  CZ = HEART.iz * CELL;
export const inEstate = (ix, iz) => ix >= AREA.x0 && ix <= AREA.x1 && iz >= AREA.z0 && iz <= AREA.z1;

// ---------- Protected ground ----------
// Wardens may not pass the wall. Positions here are world metres.
export const onGrounds = (x, z, cell = CELL, margin = 0) =>
  Math.abs(x - CX) < EDGE + margin && Math.abs(z - CZ) < EDGE + margin;
// Where wardens wait while the player is inside: on the pavement in front of the gate, side by side.
export const gatePost = (cell, k) => [CX + k * GATE, CZ - EDGE - 1.5];
// The next point to run to on the way from a to b without crossing the grounds: b itself, or a corner to go round.
export function around(ax, az, bx, bz) {
  const b = [bx - CX, bz - CZ],
    n = roundBox([ax - CX, az - CZ], b, EDGE + 0.6, EDGE + 0.6, 1, 0.7);
  return n === b ? [bx, bz] : [n[0] + CX, n[1] + CZ];
}
// Whether a street exists. axis 'z' runs north-south along x = (line + ½)·cell, and i is the row of blocks it passes; 'x' the other way round.
export const street = (axis, line, i) =>
  axis === 'z'
    ? !(line >= AREA.x0 && line < AREA.x1 && i >= AREA.z0 && i <= AREA.z1)
    : !(line >= AREA.z0 && line < AREA.z1 && i >= AREA.x0 && i <= AREA.x1);

// ---------- Shape of the ground ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
const cell2 = (x, y) => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ 20261;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export function noise(x, y) {
  const i = Math.floor(x),
    j = Math.floor(y),
    u = x - i,
    v = y - j,
    a = u * u * (3 - 2 * u),
    b = v * v * (3 - 2 * v);
  return mix(mix(cell2(i, j), cell2(i + 1, j), a), mix(cell2(i, j + 1), cell2(i + 1, j + 1), a), b);
}
export const fbm = (x, y) =>
  noise(x, y) * 0.53 + noise(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + noise(x * 4.3 + 1, y * 4.3 + 9) * 0.18;
const table = (T, v) => {
  if (v <= T[0][0]) return T[0][1];
  for (let i = 1; i < T.length; i++) if (v < T[i][0]) return mix(T[i - 1][1], T[i][1], ease(T[i - 1][0], T[i][0], v));
  return T[T.length - 1][1];
};
// The driveway: from the gate in the north, up to the forecourt.
const WAY = [
  [0, -190],
  [0, -183],
  [0, -168],
  [-11, -148],
  [-14, -128],
  [3, -109],
  [18, -92],
  [12, -74],
  [-5, -60],
  [4, -47],
  [12, -40],
  [3, -30],
  [-4.5, -27],
  [-9, -25],
];
export const ROAD = 4; // half its width
export const DRIVE = (() => {
  const P = [];
  for (let i = 1; i < WAY.length - 2; i++) {
    const [a, b, c, d] = WAY.slice(i - 1, i + 3),
      n = 14;
    for (let k = 0; k < n; k++) {
      const t = k / n,
        q = (j) =>
          0.5 *
          (2 * b[j] +
            (c[j] - a[j]) * t +
            (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t +
            (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      P.push({ x: q(0), z: q(1) });
    }
  }
  P.push({ x: -4.5, z: -27 });
  let s = 0;
  P.forEach((p, i) => {
    if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z);
    p.s = s;
  });
  const L = s;
  for (const [i, p] of P.entries()) {
    const t = clamp((p.s - 6) / (L - 6 - 20));
    p.h = mix(0.22, HILL, t * 0.45 + t * t * (3 - 2 * t) * 0.55);
    const a = P[Math.max(0, i - 1)],
      b = P[Math.min(P.length - 1, i + 1)],
      l = Math.hypot(b.x - a.x, b.z - a.z);
    p.tx = (b.x - a.x) / l;
    p.tz = (b.z - a.z) / l;
  }
  return P;
})();
// The nearest point of the driveway: distance, height, and side (positive to the right going up).
export function onDrive(X, Z) {
  let best = 1e9,
    h = 0,
    s = 0;
  for (let i = 1; i < DRIVE.length; i++) {
    const a = DRIVE[i - 1],
      b = DRIVE[i],
      dx = b.x - a.x,
      dz = b.z - a.z,
      t = clamp(((X - a.x) * dx + (Z - a.z) * dz) / (dx * dx + dz * dz)),
      d = (X - a.x - dx * t) ** 2 + (Z - a.z - dz * t) ** 2;
    if (d < best) {
      best = d;
      h = mix(a.h, b.h, t);
      s = mix(a.s, b.s, t);
    }
  }
  return { d: Math.sqrt(best), h, s };
}
export const COURT = { x: -4.5, z: -29, r: 10 }; // the forecourt, level with the hilltop
export const POOLS = [
  { x: 29, z: -31, rx: 7.5, rz: 5.5, y: HILL - 5.4 },
  { x: 26, z: -42, rx: 6, rz: 4.6, y: HILL - 7.2 },
];
export const RIVER = -11,
  riverX = (Z) => -92 + 20 * Math.sin(Z * 0.026 + 0.6);
const TOP = (() => {
  const T = [];
  for (let z = -184; z <= -27; z += 3) {
    let m = null;
    for (const p of DRIVE) if (!m || Math.abs(p.z - z) < Math.abs(m.z - z)) m = p;
    T.push([z, m.h]);
  }
  T.push([-26, HILL]);
  return T;
})();
const WEST = [
    [-181, -70],
    [-150, -50],
    [-125, -33],
    [-92, -15],
    [-62, -19],
    [-34, -23],
    [-14, -29],
    [18, -29],
  ],
  EAST = [
    [-181, 74],
    [-120, 40],
    [-90, 36],
    [-60, 40],
    [-34, 50],
    [-14, 46],
    [18, 44],
  ];
function raw(X, Z) {
  const n = fbm(X * 0.045 + 11, Z * 0.045 + 5),
    lawn = Math.max(Math.abs(X - 7) - 37, Math.abs(Z + 3) - 21, 0);
  let core = table(TOP, Z) + (n - 0.5) * 4.5 * ease(0, 22, lawn);
  // In front of the terrace wall, left of the entrance, the ground is a storey lower.
  core -= 4.8 * ease(1.5, 4.5, X) * ease(-22, -24, Z) * (1 - ease(-30, -58, Z));
  const ridge = (fbm(X * 0.09 + 40, Z * 0.09) - 0.5) * 17,
    west = Math.max(table(WEST, Z) - X, Z - 20) + ridge * ease(0, 10, Math.max(table(WEST, Z) - X, Z - 20) + 6),
    cw = ease(0, 13, west),
    ce = ease(0, 58, X - table(EAST, Z));
  let floor = -8 + 8 * (fbm(X * 0.02 + 3, Z * 0.02 + 8) - 0.4);
  const r = Math.abs(X - riverX(Z));
  floor = mix(-14, floor, ease(5, 17, r));
  let h = mix(core, 2 + 7 * fbm(X * 0.03, Z * 0.03 + 60), ce);
  h = mix(h, floor, cw) + (fbm(X * 0.21, Z * 0.21) - 0.5) * 11 * cw * (1 - cw) * 2 + (n - 0.5) * 3 * ease(20, 60, west);
  for (const p of POOLS) {
    const d = Math.hypot((X - p.x) / p.rx, (Z - p.z) / p.rz);
    h = mix(p.y - 1.1, h, ease(0.8, 1.35, d));
  }
  // The rim: cliffs behind the wall that hide the city, and only a low bank on its side.
  const e = EDGE - Math.max(Math.abs(X), Math.abs(Z)),
    north = ease(-128, -150, Z) * (1 - ease(62, 104, Math.abs(X))),
    peak = 8 + 44 * Math.pow(fbm(X * 0.035 + 70, Z * 0.035 + 20), 1.5),
    rim =
      (3 + ease(0, 13, e) * peak + (fbm(X * 0.2, Z * 0.2) - 0.5) * 7 * ease(2, 9, e)) * (1 - ease(20, 54, e)) -
      14 * ease(26, 56, e);
  h = mix(Math.max(h, rim), Math.max(h, 1.7 + 1.6 * n), north);
  // The hilltop, the forecourt and the driveway are cut into it.
  const flat = Math.max(Math.abs(X - 7.5) - 35, Math.abs(Z + 3) - 18.6);
  h = mix(HILL - 0.12, h, ease(0, X > 3 ? 1.9 : 5, flat - (X > 3 ? 0.4 : 0)));
  h = mix(HILL - 0.12, h, ease(0, 4, Math.hypot(X - COURT.x, Z - COURT.z) - COURT.r - 1));
  const q = onDrive(X, Z);
  return mix(q.h - 0.28, h, ease(ROAD + 1.8, ROAD + 9 - 4.5 * ease(4, 9, X) * ease(-44, -36, Z), q.d));
}
export const STEP = 2,
  N = EDGE; // metres between points of the ground, and how many squares there are each way
export const GRID = (() => {
  const g = new Float32Array((N + 1) * (N + 1));
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) g[j * (N + 1) + i] = raw(i * STEP - EDGE, j * STEP - EDGE);
  return g;
})();
// Height of the ground at a world position: 0 in the city. The same two triangles per square as the mesh.
export function heightAt(x, z) {
  const X = x - CX,
    Z = z - CZ;
  if (Math.abs(X) >= EDGE || Z >= EDGE || Z <= -EDGE - 3.5 || (Z <= -EDGE && Math.abs(X) > ROAD)) return 0;
  let h = 0;
  if (Z > -EDGE) {
    const a = (X + EDGE) / STEP,
      b = (Z + EDGE) / STEP,
      i = Math.floor(a),
      j = Math.floor(b),
      u = a - i,
      v = b - j,
      k = j * (N + 1) + i,
      p = GRID[k],
      q = GRID[k + 1],
      r = GRID[k + N + 1],
      s = GRID[k + N + 2];
    h = u + v < 1 ? p + (q - p) * u + (r - p) * v : s + (r - s) * (1 - u) + (q - s) * (1 - v);
  }
  if (Math.hypot(X - COURT.x, Z - COURT.z) < COURT.r) return Math.max(h, HILL + 0.04);
  if (Z < -20 && Math.abs(X) < 26) {
    const q = onDrive(X, Z);
    if (q.d < ROAD + 0.3) h = Math.max(h, q.h);
  }
  return h;
}
// Distance along a line to the ground, or null when it is farther than limit.
export function hitGround(o, d, limit) {
  const flat = d.y < 0 ? (0.035 - o.y) / d.y : Infinity,
    end = Math.min(limit, 300);
  if (!onGrounds(o.x, o.z, CELL, 4) && !onGrounds(o.x + d.x * end, o.z + d.z * end, CELL, 4))
    return flat < limit ? Math.max(0, flat) : null;
  const over = (t) => o.y + d.y * t - Math.max(0.035, heightAt(o.x + d.x * t, o.z + d.z * t));
  for (let a = 0, t = 0.5; a < end; a = t, t = Math.min(end, t + 1)) {
    if (over(t) > 0) {
      if (t >= end) break;
      continue;
    }
    let b = t;
    for (let i = 0; i < 9; i++) {
      const m = (a + b) / 2;
      if (over(m) > 0) a = m;
      else b = m;
    }
    return b;
  }
  return null;
}
