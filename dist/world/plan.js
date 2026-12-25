// The plan of the city: which streets were never built, what lies there instead, how houses stand on their plots, and which parks are hills.
// Pure, and worked out from the world's seed alone. ground.js asks it which streets exist (lay()); quarter.js draws what is between the blocks.
import { freeLine, freeRow } from './freeway.js';
import { CELL, valleyRow, stationBlock, tramLine, street } from './ground.js';
import { inEstate } from './estate.js';

export const SIDES = { e: [1, 0], w: [-1, 0], s: [0, 1], n: [0, -1] };
const SIZES = [
    [6, 9],
    [4, 7],
    [3, 4],
    [2, 5],
  ],
  ROUNDS = SIZES.reduce((n, s) => n + s[1], 0),
  SPAN = 4,
  ALONE = 0.03,
  BROAD = 0.7,
  ROUND = 0.92,
  /* how many blocks join in how many rounds, the large groups first; how many blocks long a group may be */ clamp = (
    v,
    a = 0,
    b = 1,
  ) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (t) => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  };
export const noise = (...v) => {
  let h = 0x811c9dc5;
  for (const k of v) {
    h = Math.imul(h ^ (k | 0), 0x01000193);
    h ^= h >>> 13;
    h = Math.imul(h, 0x5bd1e995);
  }
  h ^= h >>> 15;
  h = Math.imul(h, 0x85ebca6b);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
export const stream = (...v) => {
  let i = 0;
  return () => noise(...v, ++i * 7919);
};

const sizeOf = (k) => {
  for (const [n, r] of SIZES) {
    if (k < r) return n;
    k -= r;
  }
  return 2;
};
// A group of n blocks grown at random from one, as [i, j] from its north-western corner. With six or fewer there can be no hole in it, so no street is ever cut off. Every block keeps at least one street, or no fire engine, van or truck could ever come.
export function grow(n, r) {
  const L = [[0, 0]],
    has = (i, j) => L.some((c) => c[0] === i && c[1] === j);
  for (let t = 0; L.length < n && t < 40; t++) {
    const [i, j] = L[Math.floor(r() * L.length)],
      [a, b] = Object.values(SIDES)[Math.floor(r() * 4)],
      x = i + a,
      y = j + b;
    if (has(x, y)) continue;
    const I = [...L.map((c) => c[0]), x],
      J = [...L.map((c) => c[1]), y];
    if (Math.max(...I) - Math.min(...I) >= SPAN || Math.max(...J) - Math.min(...J) >= SPAN) continue;
    L.push([x, y]);
    if (L.some(([u, v]) => Object.values(SIDES).every(([p, q]) => has(u + p, v + q)))) L.pop();
  }
  const i = Math.min(...L.map((c) => c[0])),
    j = Math.min(...L.map((c) => c[1]));
  return L.map((c) => [c[0] - i, c[1] - j]);
}
// What lies between two blocks where there is no street.
export const KINDS = ['green', 'promenade', 'market', 'alley', 'court', 'parking', 'basin', 'fuel'];
const MIXED = {
  garden: ['green', 'green', 'green', 'court', 'promenade'],
  glass: ['promenade', 'promenade', 'basin', 'green', 'market'],
  industrial: ['parking', 'alley', 'alley', 'parking', 'court'],
  stone: ['promenade', 'basin', 'green', 'alley', 'market'],
  loft: ['alley', 'alley', 'market', 'court', 'green'],
  color: ['market', 'market', 'alley', 'promenade', 'court'],
};

const MANY = 20000,
  at = (x, z) => (x + 32768) * 65536 + z + 32768;
export class Plan {
  // special(ix, iz): blocks made by hand, which keep all their streets. kind(ix, iz): the sort of district. park(ix, iz).
  constructor(seed, { special = () => false, kind = () => 'color', park = () => false, whole = () => null } = {}) {
    this.seed = seed;
    this.whole = whole;
    this.own = special;
    this.kind = kind;
    this.park = park;
    this.kept = new Map();
    this.cuts = new Map();
    [this.offers, this.tops, this.rounds] = [0, 1, 2].map(() => Array.from({ length: ROUNDS }, () => new Map()));
  }
  fixed(ix, iz) {
    const k = at(ix, iz);
    let v = this.kept.get(k);
    if (v === undefined) {
      v = (ix === 0 && iz === 0) || inEstate(ix, iz) || valleyRow(iz) || stationBlock(ix, iz) || this.own(ix, iz);
      this.kept.set(k, v);
    }
    return v;
  }
  // In every round each block proposes to join with some neighbours. A proposal wins if nobody it overlaps with has a higher number; what stays single tries again.
  proposal(k, x, z) {
    const M = this.offers[k],
      key = at(x, z);
    let p = M.get(key);
    if (p !== undefined) return p;
    if (M.size > MANY) M.clear();
    p = null;
    // A street with a tram stays open. The block itself need not be part of the group, so nearly every place has something to propose.
    const s = this.seed,
      L = grow(sizeOf(k), stream(s, x, z, 31, k));
    let ok = !L.some(([i, j]) => (tramLine(z + j) || freeLine(z + j)) && L.some((d) => d[0] === i && d[1] === j + 1));
    if (ok)
      for (const c of L) {
        c[0] += x;
        c[1] += z;
        if (
          this.fixed(c[0], c[1]) ||
          noise(s, c[0], c[1], 71) < ALONE ||
          this.broad(c[0], c[1]) ||
          this.joined(k - 1, c[0], c[1])
        ) {
          ok = false;
          break;
        }
      }
    if (ok) p = { id: k + ':' + x + ',' + z, at: L, n: noise(s, x, z, 57, k) };
    M.set(key, p);
    return p;
  }
  // The strongest proposal of a round for a block.
  best(k, x, z) {
    const M = this.tops[k],
      key = at(x, z);
    let b = M.get(key);
    if (b !== undefined) return b;
    if (M.size > MANY) M.clear();
    b = null;
    for (let i = 1 - SPAN; i <= 0; i++)
      for (let j = 1 - SPAN; j <= 0; j++) {
        const p = this.proposal(k, x + i, z + j);
        if (p && (!b || p.n > b.n) && p.at.some((c) => c[0] === x && c[1] === z)) b = p;
      }
    M.set(key, b);
    return b;
  }
  joined(k, x, z) {
    if (k < 0) return null;
    const M = this.rounds[k],
      key = at(x, z),
      had = M.get(key);
    if (had !== undefined) return had;
    if (M.size > MANY) M.clear();
    let g = this.joined(k - 1, x, z);
    if (!g && !this.fixed(x, z)) {
      const p = this.best(k, x, z);
      if (p && p.at.every((c) => this.best(k, c[0], c[1]) === p)) g = p.id;
    }
    M.set(key, g);
    return g;
  }
  // Blocks with the same group have no street between them. Null: a block of its own.
  group(ix, iz) {
    const w = this.whole(ix, iz);
    return w ? w : this.fixed(ix, iz) ? null : this.joined(ROUNDS - 1, ix, iz);
  }
  // Whether the street on this stretch was never built. axis, line and i are those of street() in ground.js.
  closed(axis, line, i) {
    const g = axis === 'z' ? this.group(line, i) : this.group(i, line);
    return !!g && g === (axis === 'z' ? this.group(line + 1, i) : this.group(i, line + 1));
  }
  side(ix, iz, s) {
    return s === 'e'
      ? this.closed('z', ix, iz)
      : s === 'w'
        ? this.closed('z', ix - 1, iz)
        : s === 's'
          ? this.closed('x', iz, ix)
          : this.closed('x', iz - 1, ix);
  }
  // What is there instead: {kind, r: numbers of its own, first: whether this block is the northern or western of the two}. Null where there is a street.
  between(ix, iz, s) {
    if (!this.side(ix, iz, s)) return null;
    if (this.whole(ix, iz)) return { kind: 'stadium', first: s === 'e' || s === 's', r: () => 0.5 };
    const [a, b] = SIDES[s],
      first = a + b > 0,
      x = first ? ix : ix + a,
      z = first ? iz : iz + b,
      along = a ? 1 : 2,
      x2 = x + (a ? 1 : 0),
      z2 = z + (a ? 0 : 1);
    const list = MIXED[this.kind(x, z)] || MIXED.color;
    let kind = list[Math.floor(noise(this.seed, x, z, along, 77) * list.length)];
    if (this.park(x, z) || this.park(x2, z2)) kind = kind === 'basin' ? kind : 'green';
    // Some became petrol stations: cars must be able to drive in at both ends.
    else if (
      noise(this.seed, x, z, along, 83) <
        (kind === 'parking' ? 0.6 : kind === 'basin' || kind === 'green' ? 0.12 : 0.26) &&
      !this.inner(x, z) &&
      !(a ? this.inner(x, z - 1) : this.inner(x - 1, z))
    )
      kind = 'fuel';
    return { kind, first, r: (...k) => noise(this.seed, x, z, along, ...k) };
  }
  // Some parks keep all their streets, so that a boulevard can cut across them.
  broad(ix, iz) {
    return freeRow(iz) === null && this.park(ix, iz) && !this.fixed(ix, iz) && noise(this.seed, ix, iz, 73) < BROAD;
  }
  // Which way the boulevard of a block runs: 1 from the north-west to the south-east, -1 from the north-east to the south-west, 0: there is none. At both ends a street has to go on beyond the crossing.
  cut(ix, iz) {
    const k = at(ix, iz);
    let v = this.cuts.get(k);
    if (v !== undefined) return v;
    if (this.cuts.size > MANY) this.cuts.clear();
    v = 0;
    if (this.broad(ix, iz) && !this.group(ix, iz)) {
      const on = (a, b) => +street('z', a > 0 ? ix : ix - 1, iz + b) + +street('x', b > 0 ? iz : iz - 1, ix + a),
        n = (q) => {
          const A = on(1, q),
            B = on(-1, -q);
          return A && B ? A + B : 0;
        },
        p = n(1),
        m = n(-1);
      if (p || m) v = p > m || (p === m && noise(this.seed, ix, iz, 74) < 0.5) ? 1 : -1;
    }
    this.cuts.set(k, v);
    return v;
  }
  // Whether four streets meet in a roundabout at the crossing (I, K). Never where a tram or a boulevard goes, nor beside blocks made by hand.
  ring(I, K) {
    if (noise(this.seed, I, K, 75) >= ROUND || tramLine(K - 1) || freeLine(K - 1)) return false;
    for (const i of [I - 1, I])
      for (const j of [K - 1, K])
        if (this.fixed(i, j) || this.cut(i, j) * (i < I ? -1 : 1) * (j < K ? -1 : 1) > 0) return false;
    return street('z', I - 1, K - 1) && street('z', I - 1, K) && street('x', K - 1, I - 1) && street('x', K - 1, I);
  }
  // Four blocks round a place where no street runs at all.
  inner(ix, iz) {
    return (
      this.closed('z', ix, iz) &&
      this.closed('z', ix, iz + 1) &&
      this.closed('x', iz, ix) &&
      this.closed('x', iz, ix + 1)
    );
  }
}

// ---------- Plots ----------
const HOUSE = [12.5, 16.5, 12, 16],
  BIG = new Set([
    'school',
    'hospital',
    'hotel',
    'museum',
    'police',
    'aquarium',
    'theatre',
    'bank',
    'fire',
    'library',
    'cityhall',
    'factory',
    'warehouse',
    'garage',
    'weapons',
  ]);
// Puts the buildings of a block in new places: bs as makeLayout() made them, room: how far they may go from the middle to each side, r: a stream of numbers.
// Only x, z, w and d change. What a building is, how many there are and in which order stays the same, and with it everybody who lives there.
export function arrange(bs, X, Z, room, r) {
  const range = (a, b) => a + (b - a) * r(),
    n = bs.length;
  if (!n) return;
  const full = { x0: -room.w, x1: room.e, z0: -room.n, z1: room.s };
  const least = (b) =>
    b.style === 'garden'
      ? [12.5, 12]
      : b.style === 'industrial' && b.w < 12
        ? [9, 11]
        : BIG.has(b.use)
          ? [10.8, 19]
          : b.use === 'gym'
            ? [12.6, 16]
            : [10.8, 13];
  let loose = 1;
  const cut = (c, list) => {
    if (list.length === 1) return [[list[0], c]];
    const w = c.x1 - c.x0,
      d = c.z1 - c.z0,
      k = list.length === 2 ? 1 : list.length === 3 ? (r() < 0.5 ? 1 : 2) : 2,
      A = list.slice(0, k),
      B = list.slice(k),
      want = r() < (w > d ? 0.72 : 0.42),
      order = want ? [0, 1] : [1, 0];
    const need = (L, i) => (L.length < 2 ? least(L[0])[i] : null);
    for (const dir of order) {
      const size = dir ? d : w,
        gap = dir ? range(4.2, 4.4 + 2.4 * loose) : range(1.2, 1.5 + 3 * loose),
        t = A.length === B.length ? range(0.4, 0.6) : A.length / list.length + range(-0.07, 0.07),
        room_ = size - gap,
        a = room_ * t,
        b = room_ - a,
        m = [
          [A, a],
          [B, b],
        ];
      // Every part must still be large enough for what stands on it, however it is divided further.
      const fits = m.every(([L, q]) => {
        const other = dir ? w : d,
          s = (o, i) => least(o)[i];
        if (L.length < 2) {
          return q >= s(L[0], dir ? 1 : 0) && other >= s(L[0], dir ? 0 : 1);
        }
        const long = Math.max(...L.map((o) => s(o, dir ? 1 : 0))),
          sum = L.reduce((h, o) => h + s(o, dir ? 1 : 0), 0),
          cross = Math.max(...L.map((o) => s(o, dir ? 0 : 1))),
          crossSum = L.reduce((h, o) => h + s(o, dir ? 0 : 1), 0),
          g = (L.length - 1) * (dir ? 1.2 : 4.2),
          g2 = (L.length - 1) * (dir ? 4.2 : 1.2);
        return (q >= sum + g2 && other >= cross) || (q >= long && other >= crossSum + g);
      });
      if (!fits) continue;
      const one = dir
        ? [
            { ...c, z1: c.z0 + a },
            { ...c, z0: c.z0 + a + gap },
          ]
        : [
            { ...c, x1: c.x0 + a },
            { ...c, x0: c.x0 + a + gap },
          ];
      const p = cut(one[0], A),
        q = p && cut(one[1], B);
      if (p && q) return [...p, ...q];
    }
    return null;
  };
  let plan = null;
  for (let i = 0; i < 14 && !plan; i++) {
    loose = 1 - i / 13;
    plan = cut(full, bs);
  }
  if (!plan) return false;
  for (const [b, c] of plan) {
    const w = c.x1 - c.x0,
      d = c.z1 - c.z0,
      [lw, ld] = least(b),
      house = b.style === 'garden';
    const W = house ? clamp(range(HOUSE[0], HOUSE[1]), lw, w) : clamp(w * range(0.74, 1), lw, Math.min(w, 33)),
      D = house ? clamp(range(HOUSE[2], HOUSE[3]), ld, d) : clamp(d * range(0.62, 1), ld, Math.min(d, 31)),
      at = (a, free) => {
        const q = r();
        return a + free * (q < 0.36 ? 0 : q > 0.64 ? 1 : 0.5);
      };
    b.w = W;
    b.d = D;
    b.x = X + at(c.x0, w - W) + W / 2;
    b.z = Z + at(c.z0, d - D) + D / 2;
  }
  return true;
}
// Open ground left over on a plot: up to `most` rectangles {x, z, w, d} at least `least` metres wide, none closer than `gap` to a building.
export function yards(bs, X, Z, half = 16.6, least = 6.5, gap = 2.4, most = 2) {
  const out = [],
    S = 1,
    n = Math.floor((half * 2) / S),
    grid = new Uint8Array(n * n).fill(1),
    block = (x0, x1, z0, z1) => {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const x = -half + i * S,
            z = -half + j * S;
          if (x < x1 && x + S > x0 && z < z1 && z + S > z0) grid[j * n + i] = 0;
        }
    };
  // The way to the door on the south side stays free.
  for (const b of bs) {
    const x = b.x - X,
      z = b.z - Z;
    block(x - b.w / 2 - gap, x + b.w / 2 + gap, z - b.d / 2 - gap, z + b.d / 2 + gap);
    block(x - 2.6, x + 2.6, z + b.d / 2, z + b.d / 2 + 7);
  }
  for (let k = 0; k < most; k++) {
    let best = null;
    const up = new Int32Array(n);
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) up[i] = grid[j * n + i] ? up[i] + 1 : 0;
      for (let i = 0; i < n; i++) {
        let h = up[i];
        for (let e = i; e < n && up[e]; e++) {
          h = Math.min(h, up[e]);
          const w = e - i + 1,
            s = Math.min(w, h);
          if (s >= least && w * h > (best?.a || 0)) best = { a: w * h, i, j: j - h + 1, w, h };
        }
      }
    }
    if (!best) break;
    const x0 = -half + best.i,
      z0 = -half + best.j;
    out.push({ x: X + x0 + best.w / 2, z: Z + z0 + best.h / 2, w: best.w, d: best.h });
    block(x0 - 1, x0 + best.w + 1, z0 - 1, z0 + best.h + 1);
  }
  return out;
}

// ---------- Hills ----------
export const FOOT = 19.4,
  TOP = 2.6; // where a hill begins, and half of the flat place on its top (metres from the middle)
const WAY = 90,
  WIDE = 1.05,
  STEP = 0.5,
  SIZE = 81; // points of the path, half its width, and the grid of heights
// A park that is a hill: how high and where the top is. r: a stream of numbers.
export const hill = (r) => ({
  h: mix(2.9, 5.2, r()),
  x: mix(-3, 3, r()),
  z: mix(-3, 3, r()),
  a: r() * 6.283,
  turn: r() < 0.5 ? -1 : 1,
  wave: r() * 6.283,
});
const dome = (H, u, v) => {
  const e = Math.max(Math.abs(u), Math.abs(v));
  if (e >= FOOT) return 0;
  const dx = u - H.x,
    dz = v - H.z,
    d = Math.hypot(dx, dz),
    a = Math.atan2(dz, dx),
    R = 17 + 1.6 * Math.sin(a * 3 + H.wave) + 1.1 * Math.sin(a * 2 - H.wave * 2);
  return H.h * ease(1 - (d - TOP) / (R - TOP)) * ease((FOOT - e) / 4.5);
};
// The way up: once round the hill and to the top, from t = 0 (the pavement) to 1. Gives [u, v].
export function climbAt(H, t) {
  const a = H.a + H.turn * t * 6.0,
    d = mix(18, TOP - 0.4, t ** 0.9),
    x = H.x * t + Math.cos(a) * d,
    z = H.z * t + Math.sin(a) * d;
  return [clamp(x, -18.6, 18.6), clamp(z, -18.6, 18.6)];
}
// Heights every half metre. The path is cut into the slope, level from side to side.
function heights(H) {
  const g = new Float32Array(SIZE * SIZE),
    near = new Float32Array(SIZE * SIZE).fill(9),
    to = new Float32Array(SIZE * SIZE),
    at = (i) => (i - (SIZE - 1) / 2) * STEP;
  for (let k = 0; k <= WAY * 2; k++) {
    const [u, v] = climbAt(H, k / WAY / 2),
      y = dome(H, u, v),
      i0 = Math.round(u / STEP) + 40,
      j0 = Math.round(v / STEP) + 40;
    for (let j = Math.max(0, j0 - 6); j <= Math.min(SIZE - 1, j0 + 6); j++)
      for (let i = Math.max(0, i0 - 6); i <= Math.min(SIZE - 1, i0 + 6); i++) {
        const d = Math.hypot(at(i) - u, at(j) - v),
          n = j * SIZE + i;
        if (d < near[n]) {
          near[n] = d;
          to[n] = y;
        }
      }
  }
  for (let j = 0; j < SIZE; j++)
    for (let i = 0; i < SIZE; i++) {
      const n = j * SIZE + i;
      g[n] = mix(to[n], dome(H, at(i), at(j)), ease((near[n] - WIDE) / 1.5));
    }
  return g;
}
// Height of the ground at (u, v) metres from the middle of the block.
export function rise(H, u, v) {
  if (Math.max(Math.abs(u), Math.abs(v)) >= FOOT) return 0;
  const g = (H.grid ||= heights(H)),
    a = u / STEP + 40,
    b = v / STEP + 40,
    i = Math.floor(a),
    j = Math.floor(b),
    s = a - i,
    t = b - j,
    n = j * SIZE + i;
  return mix(mix(g[n], g[n + 1], s), mix(g[n + SIZE], g[n + SIZE + 1], s), t);
}
