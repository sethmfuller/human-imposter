// Rolling ground: how high the city lies, block by block. Streets climb and dip between crossings and are level across them, and every house stands on a level terrace of its own.
// Pure, no Three.js. As with the bends (lie.js, which asks this module), only the picture is lifted: everything in the game goes on standing on flat ground.
import { CELL, valleyRow, stationBlock } from './ground.js';
import { rampOf } from './freeway.js';

export const GRADE = 2.3,
  SIDE = 108,
  STEP = CELL / SIDE; // the most a street may climb from one crossing to the next near level places (metres), and how finely terraces are stored (numbers along a block, and metres between them)
const LEVEL = 6 / CELL,
  EDGE = 0.3,
  FADE = 0.6,
  MANY = 260,
  WALL = FADE + 0.3,
  HILLS = [
    [7, 8.5],
    [1.4, 2.7],
  ]; // half a crossing; how far a terrace reaches beyond the walls and how soon it is gone; how many blocks are remembered; [metres up and down, how many crossings a hill is long]
const ease = (t) => t * t * (3 - 2 * t),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t;
const noise = (...v) => {
  let h = 0x811c9dc5;
  for (const k of v) {
    h = Math.imul(h ^ (k | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 2147483648 - 1;
};
const wave = (s, x, z, wide, k) => {
  x /= wide;
  z /= wide;
  const i = Math.floor(x),
    j = Math.floor(z),
    u = ease(x - i),
    v = ease(z - j),
    n = (a, b) => noise(s, i + a, j + b, k);
  return mix(mix(n(0, 0), n(1, 0), u), mix(n(0, 1), n(1, 1), u), v);
};
// From one crossing (0) to the next (1): level across the crossings, even in between.
export const climb = (t) => clamp((t - LEVEL) / (1 - 2 * LEVEL), 0, 1);
// Below the streets nothing is lifted: the subway runs level.
export const deep = (y) => clamp((y + 0.7) / 0.6, 0, 1);

export class Slope {
  constructor() {
    this.nodes = new Map();
    this.done = new Map();
    this.lay(0);
  }
  // flat: [[i0, k0, i1, k1], ...], blocks that stay level. houses(ix, iz): the buildings of a block, {x, z, w, d}.
  lay(seed, flat = [], houses = () => []) {
    this.seed = seed;
    this.flat = flat;
    this.houses = houses;
    this.nodes.clear();
    this.done.clear();
    this.name = (this.name || 0) + 1;
  }
  // How far crossing (I, K) is from the nearest level place, in blocks.
  near(I, K) {
    let d = 9;
    const to = (i0, k0, i1, k1) => {
      d = Math.min(d, Math.hypot(Math.max(i0 - I, 0, I - i1 - 1), Math.max(k0 - K, 0, K - k1 - 1)));
    };
    for (const f of this.flat) to(...f);
    for (let k = K - 4; k <= K + 3; k++) {
      if (valleyRow(k)) to(-1e6, k, 1e6, k);
      for (let i = I - 4; i <= I + 3; i++) if (stationBlock(i, k) || rampOf(i, k)) to(i, k, i, k);
    }
    return d;
  }
  // The height of crossing (I, K), the north-western corner of block I, K.
  node(I, K) {
    const key = I + ',' + K;
    let h = this.nodes.get(key);
    if (h !== undefined) return h;
    if (this.nodes.size > 40000) this.nodes.clear();
    const d = this.near(I, K),
      most = d * GRADE;
    h = 0;
    if (d > 0) {
      HILLS.forEach(([m, w], i) => {
        h += wave(this.seed, I, K, w, 131 + i) * m * 1.5;
      });
      h = most * Math.tanh(h / most);
    }
    this.nodes.set(key, h);
    return h;
  }
  // The land without the terraces.
  land(x, z) {
    const u = x / CELL + 0.5,
      v = z / CELL + 0.5,
      i = Math.floor(u),
      j = Math.floor(v),
      a = climb(u - i),
      b = climb(v - j);
    return mix(mix(this.node(i, j), this.node(i + 1, j), a), mix(this.node(i, j + 1), this.node(i + 1, j + 1), a), b);
  }
  // The terraces of a block: {x0, x1, z0, z1: the walls, h: how high, m: how far it reaches to the west, east, north and south}. The way in is level with the pavement before it.
  terraces(ix, iz) {
    if (!this.node(ix, iz) && !this.node(ix + 1, iz) && !this.node(ix, iz + 1) && !this.node(ix + 1, iz + 1)) return [];
    const L = this.houses(ix, iz).map((b) => ({
      x0: b.x - b.w / 2,
      x1: b.x + b.w / 2,
      z0: b.z - b.d / 2,
      z1: b.z + b.d / 2,
      h: this.land(b.x, b.z + b.d / 2 + 1.5),
      m: [EDGE, EDGE, EDGE, EDGE],
    }));
    // Two that stand close share what is between them.
    for (const a of L)
      for (const b of L)
        if (a !== b) {
          const gx = [a.x0 - b.x1, b.x0 - a.x1],
            gz = [a.z0 - b.z1, b.z0 - a.z1];
          for (const [g, o, n] of [
            [gx, gz, 0],
            [gz, gx, 2],
          ])
            if (Math.max(...o) < 1)
              for (const s of [0, 1]) if (g[s] >= 0) a.m[n + s] = Math.min(a.m[n + s], Math.max(0.1, (g[s] - 0.5) / 2));
        }
    return L;
  }
  // What the terraces of a block add to the land, as numbers in rows from north-west to south-east. Null where there are none.
  field(ix, iz) {
    const key = ix + ',' + iz;
    let f = this.done.get(key);
    if (f !== undefined) return f;
    if (this.done.size > MANY) this.done.clear();
    const T = this.terraces(ix, iz);
    f = null;
    if (T.length) {
      f = new Float32Array(SIDE * SIDE);
      const X = (ix - 0.5) * CELL,
        Z = (iz - 0.5) * CELL;
      for (const t of T) {
        const i0 = Math.max(1, Math.floor((t.x0 - t.m[0] - FADE - X) / STEP)),
          i1 = Math.min(SIDE - 2, Math.ceil((t.x1 + t.m[1] + FADE - X) / STEP)),
          j0 = Math.max(1, Math.floor((t.z0 - t.m[2] - FADE - Z) / STEP)),
          j1 = Math.min(SIDE - 2, Math.ceil((t.z1 + t.m[3] + FADE - Z) / STEP));
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const x = X + (i + 0.5) * STEP,
              z = Z + (j + 0.5) * STEP,
              k = this.reach(t, x, z);
            if (k <= 0) continue;
            const n = j * SIDE + i,
              d = t.h - this.land(x, z);
            // Where two meet, the nearer one counts.
            const own = k >= 1 ? 1 : 0;
            if (own || !f[n] || (Math.abs(d * k) > Math.abs(f[n]) && !this.inside(T, t, x, z))) f[n] = d * k;
          }
      }
    }
    this.done.set(key, f);
    return f;
  }
  reach(t, x, z) {
    const u = Math.max(t.x0 - x - t.m[0], x - t.x1 - t.m[1], 0),
      v = Math.max(t.z0 - z - t.m[2], z - t.z1 - t.m[3], 0),
      d = Math.hypot(u, v);
    return d <= 0 ? 1 : d >= FADE ? 0 : 1 - d / FADE;
  }
  inside(T, t, x, z) {
    return T.some((o) => o !== t && this.reach(o, x, z) >= 1);
  }
  // How far what stands at (x, z), y metres above the streets, is lifted.
  up(x, z, y = 1) {
    const q = deep(y);
    if (q <= 0) return 0;
    const ix = Math.floor(x / CELL + 0.5),
      iz = Math.floor(z / CELL + 0.5),
      f = this.field(ix, iz);
    let h = this.land(x, z);
    if (f) {
      const a = (x / CELL + 0.5 - ix) * SIDE - 0.5,
        b = (z / CELL + 0.5 - iz) * SIDE - 0.5,
        i = Math.floor(a),
        j = Math.floor(b);
      if (i >= 0 && j >= 0 && i < SIDE - 1 && j < SIDE - 1) {
        const n = j * SIDE + i,
          s = a - i,
          t = b - j;
        h += mix(mix(f[n], f[n + 1], s), mix(f[n + SIDE], f[n + SIDE + 1], s), t);
      }
    }
    return h * q;
  }
  // How steeply the street climbs for somebody at (x, z) who faces (dx, dz): metres per metre.
  grade(x, z, dx, dz) {
    return (this.land(x + dx * 1.5, z + dz * 1.5) - this.land(x - dx * 1.5, z - dz * 1.5)) / 3;
  }
}
// Pieces of wall around a terrace, as wide as the bank they hide, where the land beside it is higher or lower: [x, z, length along x, length along z, bottom, top] (heights as they are drawn).
export function walls(S, t, least = 0.3) {
  const out = [],
    go = (x0, z0, x1, z1, nx, nz) => {
      const l = Math.hypot(x1 - x0, z1 - z0),
        n = Math.max(1, Math.round(l / 1.5));
      for (let i = 0; i < n; i++) {
        const k = (i + 0.5) / n,
          x = mix(x0, x1, k),
          z = mix(z0, z1, k),
          o = S.up(x + nx * (FADE + 0.25), z + nz * (FADE + 0.25)),
          lo = Math.min(o, t.h),
          hi = Math.max(o, t.h);
        if (hi - lo < least) continue;
        out.push([
          x + (nx * WALL) / 2,
          z + (nz * WALL) / 2,
          nx ? WALL : l / n + 0.02,
          nz ? WALL : l / n + 0.02,
          lo - 0.25,
          hi + 0.16,
        ]);
      }
    };
  const [x0, x1, z0, z1] = [t.x0 - t.m[0], t.x1 + t.m[1], t.z0 - t.m[2], t.z1 + 0.4];
  go(x0, z0, x0, z1, -1, 0);
  go(x1, z0, x1, z1, 1, 0);
  go(x0, z0, x1, z0, 0, -1);
  go(x0, z1, x1, z1, 0, 1);
  return out;
}
