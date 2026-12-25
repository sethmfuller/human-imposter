// Grid navigation. A lot's grid covers pavements, gardens, whatever lies where a street was never built (up to the middle of it), and every ground floor through its doors; upper floors get their own.
import { lane, zebra } from '../world/avenue.js';
const CELLSIZE = 0.45,
  TIGHT = 2;
export function buildNav(ch, room, active) {
  const c = CELLSIZE,
    b = room?.b,
    set = b ? b.setback(room.f) : 1,
    l = ch.l,
    s = !room && l?.sides,
    reach = (k) => (s?.[k] ? 26.9 : 21.3),
    xa = -reach('w'),
    xb = reach('e'),
    za = -reach('n'),
    zb = reach('s'),
    w = room ? b.w * set + 0.4 : xb - xa,
    d = room ? b.d * set + 0.4 : zb - za,
    cx = room ? b.x : l.x + (xa + xb) / 2,
    cz = room ? b.z : l.z + (za + zb) / 2,
    W = Math.ceil(w / c),
    H = Math.ceil(d / c),
    x0 = cx - (W * c) / 2,
    z0 = cz - (H * c) / 2,
    grid = new Uint8Array(W * H).fill(1),
    y = room ? room.y : 0.18,
    pad = 0.2;
  const mark = (a, v, only) => {
    const i0 = Math.max(0, Math.ceil((a.minX - pad - x0) / c - 0.5)),
      i1 = Math.min(W - 1, Math.floor((a.maxX + pad - x0) / c - 0.5)),
      j0 = Math.max(0, Math.ceil((a.minZ - pad - z0) / c - 0.5)),
      j1 = Math.min(H - 1, Math.floor((a.maxZ + pad - z0) / c - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!only || grid[j * W + i]) grid[j * W + i] = v;
  };
  if (!room)
    for (const q of ch.buildings)
      mark({ minX: q.x - q.w / 2, maxX: q.x + q.w / 2, minZ: q.z - q.d / 2, maxZ: q.z + q.d / 2 }, 4); // walking through a shop is no shortcut
  const lift =
    !room && l?.hill ? (a) => l.level((a.minX + a.maxX) / 2 - l.x, (a.minZ + a.maxZ) / 2 - l.z) - 0.15 : () => 0;
  for (const a of ch.colliders) {
    const h = y + lift(a);
    if (
      active(a.p) &&
      (a.p?.kind !== 'vehicle' || a.p.lot) &&
      !(a.door?.vault && a.door.open) &&
      a.minY < h + 1.6 &&
      a.maxY > h + 0.28
    )
      mark(a, 0);
  }
  // The crossings at the corners are no pavement.
  if (s)
    for (const i of [0, -1])
      for (const j of [0, -1])
        if (!l.inner(i, j)) {
          const x = l.x + (i ? -24.1 : 24.1),
            z = l.z + (j ? -24.1 : 24.1);
          mark({ minX: x - 2.7, maxX: x + 2.7, minZ: z - 2.7, maxZ: z + 2.7 }, 0);
        }
  if (!room) for (const a of ch.holes || []) mark(a, 0); // stairs to the subway
  // People cross a boulevard at both ends and in the middle.
  if (!room && l?.cut)
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const u = x0 + (i + 0.5) * c - l.x,
          v = z0 + (j + 0.5) * c - l.z;
        if (lane(l.cut, u, v) && !zebra(l.cut, u, v)) grid[j * W + i] = 0;
      }
  // Close to a wall there is room for a narrow person, so a path only goes there where it has to: through a door, but not round every corner.
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      const v = grid[j * W + i];
      if (!v || v === TIGHT || v === TIGHT + 4) continue;
      let by = false;
      for (const [a, b] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const p = i + a,
          q = j + b;
        if (p >= 0 && q >= 0 && p < W && q < H && !grid[q * W + p]) {
          by = true;
          break;
        }
      }
      if (by) grid[j * W + i] = v === 4 ? TIGHT + 4 : TIGHT;
    }
  return { W, H, x0, z0, c, grid, stamp: 0 };
}
// The next point to go to on the way from a to b without crossing a box around the origin: b itself, or a corner to go round.
// hx, hz: half the size of the box. out: how far outside the box its corners are taken. near: a corner this close counts as reached.
export function roundBox(a, b, hx, hz, out, near) {
  const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([i, j]) => [i * (hx + out), j * (hz + out)]),
    len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const open = (p, q) => {
    let lo = 0,
      hi = 1;
    for (const [a, d, R] of [
      [p[0], q[0] - p[0], hx],
      [p[1], q[1] - p[1], hz],
    ]) {
      if (Math.abs(d) < 1e-6) {
        if (Math.abs(a) >= R) return true;
        continue;
      }
      const u = (-R - a) / d,
        v = (R - a) / d;
      lo = Math.max(lo, Math.min(u, v));
      hi = Math.min(hi, Math.max(u, v));
    }
    return lo >= hi;
  };
  const cost = (p, seen) => {
    if (open(p, b)) return len(p, b);
    let m = 1e9;
    for (const c of corners) if (!seen.includes(c) && open(p, c)) m = Math.min(m, len(p, c) + cost(c, [...seen, c]));
    return m;
  };
  if (open(a, b)) return b;
  let best = b,
    min = 1e9;
  for (const c of corners) {
    if (len(a, c) < near || !open(a, c)) continue;
    const v = len(a, c) + cost(c, [c]);
    if (v < min) {
      min = v;
      best = c;
    }
  }
  return best;
}
// A point relative to a car, [across, along], and back again.
export const toCar = (c, x, z) => {
  const s = Math.sin(c.yaw),
    q = Math.cos(c.yaw),
    dx = x - c.x,
    dz = z - c.z;
  return [dx * q - dz * s, dx * s + dz * q];
};
export const fromCar = (c, u, v) => {
  const s = Math.sin(c.yaw),
    q = Math.cos(c.yaw);
  return [c.x + u * q + v * s, c.z - u * s + v * q];
};
export function aroundCar(c, ax, az, bx, bz) {
  const b = toCar(c, bx, bz),
    n = roundBox(toCar(c, ax, az), b, c.W / 2 + 0.4, c.L / 2 + 0.4, 0.2, 0.25);
  return n === b ? [bx, bz] : fromCar(c, ...n);
}
let G = new Float32Array(0),
  F,
  P,
  S,
  run = 0;
function free(n, x, z, R = 6) {
  const i = Math.floor((x - n.x0) / n.c),
    j = Math.floor((z - n.z0) / n.c);
  for (let r = 0; r <= R; r++) {
    let best = -1,
      bd = 1e9;
    for (let a = -r; a <= r; a++)
      for (let b = -r; b <= r; b++) {
        if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
        const p = i + a,
          q = j + b;
        if (p < 0 || q < 0 || p >= n.W || q >= n.H || !n.grid[q * n.W + p]) continue;
        const e = (n.x0 + (p + 0.5) * n.c - x) ** 2 + (n.z0 + (q + 0.5) * n.c - z) ** 2;
        if (e < bd) {
          bd = e;
          best = q * n.W + p;
        }
      }
    if (best >= 0) return best;
  }
  return -1;
}
export const isFree = (n, x, z) => {
  const i = Math.floor((x - n.x0) / n.c),
    j = Math.floor((z - n.z0) / n.c);
  return i >= 0 && j >= 0 && i < n.W && j < n.H && n.grid[j * n.W + i] > 0;
};
function clear(n, x0, z0, x1, z1, weight) {
  const l = Math.hypot(x1 - x0, z1 - z0),
    k = Math.ceil(l / (n.c * 0.5));
  for (let i = 0; i <= k; i++) {
    const x = x0 + ((x1 - x0) * i) / k,
      z = z0 + ((z1 - z0) * i) / k,
      a = Math.floor((x - n.x0) / n.c),
      b = Math.floor((z - n.z0) / n.c),
      v = n.grid[b * n.W + a];
    if (!v || v > weight) return false;
  }
  return true;
}
export function findPath(n, ax, az, bx, bz) {
  // -> [[x,z],...] or null
  const s = free(n, ax, az),
    e = free(n, bx, bz, 4);
  if (s < 0 || e < 0) return null;
  const size = n.W * n.H,
    W = n.W;
  if (G.length < size) {
    G = new Float32Array(size);
    F = new Float32Array(size);
    P = new Int32Array(size);
    S = new Int32Array(size);
  }
  run += 2;
  const ex = e % W,
    ez = (e / W) | 0,
    h = (i) => {
      const a = Math.abs((i % W) - ex),
        b = Math.abs(((i / W) | 0) - ez);
      return Math.max(a, b) + 0.414 * Math.min(a, b);
    },
    heap = [s];
  G[s] = 0;
  F[s] = h(s);
  S[s] = run;
  P[s] = -1;
  const up = (k) => {
      while (k) {
        const q = (k - 1) >> 1;
        if (F[heap[q]] <= F[heap[k]]) break;
        [heap[q], heap[k]] = [heap[k], heap[q]];
        k = q;
      }
    },
    down = () => {
      let k = 0;
      for (;;) {
        let a = 2 * k + 1;
        if (a >= heap.length) break;
        if (a + 1 < heap.length && F[heap[a + 1]] < F[heap[a]]) a++;
        if (F[heap[k]] <= F[heap[a]]) break;
        [heap[a], heap[k]] = [heap[k], heap[a]];
        k = a;
      }
    };
  let ok = false;
  while (heap.length) {
    const u = heap[0],
      l = heap.pop();
    if (heap.length) {
      heap[0] = l;
      down();
    }
    if (S[u] === run + 1) continue;
    if (u === e) {
      ok = true;
      break;
    }
    S[u] = run + 1;
    const x = u % W,
      z = (u / W) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        if (!a && !b) continue;
        const p = x + a,
          q = z + b;
        if (p < 0 || q < 0 || p >= W || q >= n.H) continue;
        const v = q * W + p,
          g = n.grid[v];
        if (!g || S[v] === run + 1) continue;
        if (a && b && (!n.grid[z * W + p] || !n.grid[q * W + x])) continue;
        const c = G[u] + (a && b ? 1.414 : 1) * g;
        if (S[v] !== run || c < G[v]) {
          S[v] = run;
          G[v] = c;
          F[v] = c + h(v);
          P[v] = u;
          heap.push(v);
          up(heap.length - 1);
        }
      }
  }
  if (!ok) return null;
  const cells = [];
  for (let u = e; u >= 0; u = P[u]) cells.push(u);
  cells.reverse();
  const pt = (u) => [n.x0 + ((u % W) + 0.5) * n.c, n.z0 + (((u / W) | 0) + 0.5) * n.c],
    out = [];
  let i = 0;
  while (i < cells.length - 1) {
    const a = pt(cells[i]);
    let j = Math.min(cells.length - 1, i + 40);
    const w = Math.max(n.grid[cells[i]], n.grid[cells[Math.min(i + 1, cells.length - 1)]]);
    while (j > i + 1) {
      const b = pt(cells[j]);
      if (clear(n, a[0], a[1], b[0], b[1], w)) break;
      j--;
    }
    out.push(pt(cells[j]));
    i = j;
  }
  if (!out.length) out.push(pt(e));
  return out;
}
