// The elevated highway as it is built, and who drives on it. Where it runs and what is solid is in freeway.js.
// The road, walls and pillars are plain meshes and cannot be damaged; what stands below the ramps is made of ordinary parts, named so that nothing else on the block changes its number.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from '../vehicles/models.js';
import { street } from './ground.js';
import {
  CRUISE,
  TOP,
  THICK,
  HALF,
  WALL,
  LANES,
  WIDE,
  FROM,
  FAR,
  LOWEST,
  LEAVES,
  LONG,
  MOUTH,
  PATH,
  along,
  ramp,
  onRamp,
  exitX,
  exitLine,
  nextExit,
  lineZ,
  freeRow,
  upOn,
  gap,
  follow,
  exitName,
  exitNumber,
  freeName,
} from './freeway.js';

const CELL = 54,
  H = CELL / 2,
  FEW = 0.6,
  PAINT = [0x2f7a86, 0xc8643c, 0x5a7a3c, 0x8a4a7a, 0xd19a2f, 0x3f5f9c],
  rnd = (a, b) => a + Math.random() * (b - a),
  pick = (L) => L[Math.floor(Math.random() * L.length)],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const COLORS = [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a, 0x3f6f8c, 0x6b2230];
let M = null;
const materials = (E) =>
  (M ||= (() => {
    const r = E.mats.road,
      c = E.mats.concrete;
    return {
      road: new THREE.MeshStandardMaterial({
        map: r.map,
        normalMap: r.normalMap,
        color: 0x86837e,
        roughness: 0.9,
        side: THREE.DoubleSide,
      }),
      wall: new THREE.MeshStandardMaterial({
        map: c.map,
        normalMap: c.normalMap,
        color: 0xbcb6aa,
        roughness: 0.92,
        side: THREE.DoubleSide,
      }),
      line: new THREE.MeshStandardMaterial({ color: 0xe6e1d2, roughness: 0.8 }),
      art: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
    };
  })());
// Named parts: their IDs depend on the name alone.
const named = (ch, name, make) => {
  const n = ch.ns,
    c = ch.nsCount;
  ch.ns = 'highway/' + name + '#';
  ch.nsCount = 0;
  try {
    return make();
  } finally {
    ch.ns = n;
    ch.nsCount = c;
  }
};

// Quads collected into one mesh per material.
class Sheet {
  constructor() {
    this.P = [];
    this.N = [];
    this.U = [];
    this.C = null;
  }
  // Corners in order around the piece; n: which way it faces, roughly.
  quad(a, b, c, d, n, paint) {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
    let x = u[1] * v[2] - u[2] * v[1],
      y = u[2] * v[0] - u[0] * v[2],
      z = u[0] * v[1] - u[1] * v[0];
    const l = Math.hypot(x, y, z);
    if (l < 1e-6) return;
    x /= l;
    y /= l;
    z /= l;
    if (x * n[0] + y * n[1] + z * n[2] < 0) {
      [b, d] = [d, b];
      x = -x;
      y = -y;
      z = -z;
    }
    const flat = Math.abs(y) > 0.5,
      side = Math.abs(x) > Math.abs(z);
    for (const p of [a, b, c, a, c, d]) {
      this.P.push(...p);
      this.N.push(x, y, z);
      if (paint) {
        const c = new THREE.Color(paint);
        (this.C ||= []).push(c.r, c.g, c.b);
      }
      this.U.push(flat ? p[0] * 0.25 : (side ? p[2] : p[0]) * 0.25, flat ? p[2] * 0.25 : p[1] * 0.25);
    }
  }
  mesh(ch, mat, cast = false) {
    if (!this.P.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    if (this.C) g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = cast;
    ch.group.add(m);
    (ch.own ||= []).push(g);
  }
}

// What a block beside the highway adds to it: its half of the deck, with pillars and lamps, and its ramp.
export function buildHighway(E, ch, l) {
  const k = freeRow(l.iz);
  if (k === null) return;
  const mat = materials(E),
    z0 = lineZ(k),
    sz = l.iz === k ? -1 : 1,
    X = l.x,
    road = new Sheet(),
    wall = new Sheet(),
    line = new Sheet(),
    solid = (a, b, c, d, lo, hi) =>
      ch.colliders.push({
        minX: Math.min(a, b),
        maxX: Math.max(a, b),
        minZ: Math.min(c, d),
        maxZ: Math.max(c, d),
        minY: lo,
        maxY: hi,
        p: null,
      });
  const at = (x, b, y) => [x, y, z0 + sz * b],
    cuts = new Set();
  for (let x = X - H; x <= X + H + 0.01; x += 3) cuts.add(+x.toFixed(3));
  for (let x = X - H; x < X + H; x += 0.5) if (gap(x) !== gap(x + 0.5)) cuts.add(+(x + (gap(x) ? 0 : 0.5)).toFixed(3));
  const xs = [...cuts].sort((a, b) => a - b),
    UP = [0, 1, 0],
    DOWN = [0, -1, 0],
    IN = [0, 0, -sz],
    OUT = [0, 0, sz],
    B = TOP - THICK;
  let run = null;
  for (let i = 1; i < xs.length; i++) {
    const a = xs[i - 1],
      b = xs[i],
      open = gap((a + b) / 2),
      strip = (s, b0, y0, b1, y1, n) => s.quad(at(a, b0, y0), at(b, b0, y0), at(b, b1, y1), at(a, b1, y1), n);
    strip(road, 0.18, TOP, open ? HALF : HALF - 0.24, TOP, UP);
    strip(wall, 0.18, TOP, 0.18, TOP + 0.8, OUT);
    strip(wall, 0, TOP + 0.8, 0.18, TOP + 0.8, UP);
    strip(wall, 0, B, HALF, B, DOWN);
    strip(wall, HALF, B, HALF, open ? TOP : TOP + WALL, OUT);
    if (!open) {
      strip(wall, HALF - 0.24, TOP, HALF - 0.24, TOP + WALL, IN);
      strip(wall, HALF - 0.24, TOP + WALL, HALF, TOP + WALL, UP);
      run ??= a;
    }
    if (run !== null && (open || i === xs.length - 1)) {
      solid(run, open ? a : b, z0 + sz * (HALF - 0.24), z0 + sz * HALF, TOP - 0.02, TOP + WALL);
      run = null;
    }
    strip(line, 0.42, TOP + 0.012, 0.54, TOP + 0.012, UP);
    if (!open) strip(line, HALF - 0.5, TOP + 0.012, HALF - 0.38, TOP + 0.012, UP);
  }
  solid(X - H, X + H, z0, z0 + sz * 0.18, TOP - 0.02, TOP + 0.8);
  const mid = (LANES[0] + LANES[1]) / 2;
  for (let x = X - 25; x < X + H - 3; x += 9)
    line.quad(
      at(x, mid - 0.07, TOP + 0.012),
      at(x + 3.4, mid - 0.07, TOP + 0.012),
      at(x + 3.4, mid + 0.07, TOP + 0.012),
      at(x, mid + 0.07, TOP + 0.012),
      UP,
    );
  // Pillars at the kerbs, with a beam across.
  const box = (x, y, z, w, h, d, c, m = 'concrete') => E.box(ch, x, y, z, w, h, d, c, null, m);
  [-18, 0, 18].forEach((o, i) => {
    const x = X + o,
      b = 6.62,
      c = PAINT[(((l.ix * 3 + i) % PAINT.length) + PAINT.length) % PAINT.length];
    box(x, B / 2, z0 + sz * b, 0.8, B, 0.66, 0xb9b3a6);
    box(x, B - 0.3, z0 + sz * 3.5, 0.95, 0.6, 7.0, 0xb0aa9d);
    solid(x - 0.4, x + 0.4, z0 + sz * (b - 0.33), z0 + sz * (b + 0.33), 0, B);
    if (ch.detail) {
      box(x, 1.3, z0 + sz * b, 0.84, 2.1, 0.7, c, 'plain');
      for (const y of [0.5, 1.0, 1.5, 2.0])
        box(x, y, z0 + sz * b, 0.86, 0.09, 0.72, PAINT[(PAINT.indexOf(c) + 2) % PAINT.length], 'plain');
    }
  });
  // Light below, and lamps on the wall in the middle.
  for (const o of [-9, 9]) {
    if (ch.detail) box(X + o, B - 0.06, z0 + sz * 4.4, 1.1, 0.1, 0.26, 0xfff0d0, 'glow');
    E.addLight(ch, X + o, B - 0.5, z0 + sz * 4.4);
  }
  if (sz < 0)
    for (const o of [-13.5, 13.5]) {
      const x = X + o;
      E.shape(ch, x, TOP + 3.6, z0, 0.16, 5.6, 0.16, 0x4a565a, 'cyl', 'metal');
      box(x, TOP + 6.35, z0, 0.12, 0.12, 3.6, 0x4a565a, 'metal');
      for (const q of [-1, 1]) {
        box(x, TOP + 6.28, z0 + q * 1.7, 0.34, 0.14, 0.8, 0x536267, 'metal');
        box(x, TOP + 6.19, z0 + q * 1.7, 0.24, 0.05, 0.6, 0xffe1ae, 'glow');
        E.addLight(ch, x, TOP + 6, z0 + q * 1.7);
      }
    }
  // Signs before the exits. Drivers going east keep to the southern half.
  if (ch.detail)
    for (const I of [-1, 0, 1].map((n) => nextExit(X + n * 200, sz).I)) {
      const x = exitX(I) - sz * (FROM + 16);
      if (Math.abs(x - X) > H || ch.exit === I) continue;
      ch.exit = I;
      const Y = TOP + 5.3,
        W = 5.4;
      box(x, TOP + 2.6, z0 + sz * (HALF - 0.12), 0.22, 5.6, 0.22, 0x6b767a, 'metal');
      box(x, Y + 0.75, z0 + sz * 3.1, 0.16, 0.16, 6.2, 0x6b767a, 'metal');
      box(x, Y, z0 + sz * 3.2, 0.1, 1.7, W, 0x2b4a63, 'metal');
      E.sign(
        ch,
        exitNumber(I) + ' · ' + exitName(I) + ' ▶',
        x - sz * 0.07,
        Y,
        z0 + sz * 3.2,
        W - 0.2,
        1.35,
        '#1f4f7a',
        '#ffffff',
        (-sz * Math.PI) / 2,
      );
    }
  if (l.ramp) buildRamp(E, ch, l, { road, wall, line, solid, box });
  road.mesh(ch, mat.road);
  wall.mesh(ch, mat.wall, true);
  if (ch.detail) line.mesh(ch, mat.line);
}

function buildRamp(E, ch, l, { road, wall, line, solid, box }) {
  const art = new Sheet(),
    R = l.ramp,
    at = (a, b, y) => [R.x + R.sx * a, y, R.z + R.sz * b],
    S = [],
    n = Math.round(LONG / 1.05);
  for (let i = 0; i <= n; i++) {
    const p = along((i / n) * LONG);
    if (p.a < 6.1) break;
    S.push({ ...p, y: p.h });
  }
  // o: metres from the middle, towards the yard inside the bend.
  const w = (p, o, y) => {
      if (p.a > LEAVES) o = Math.max(o, HALF - 0.8 - p.b);
      /* the deck's own road goes on beside it */ return at(p.a + p.db * o, p.b - p.da * o, y);
    },
    dir = (v) => [R.sx * v[0], v[1], R.sz * v[2]];
  S.forEach((q, i) => {
    if (!i) return;
    const p = S[i - 1],
      m = { a: (p.a + q.a) / 2, h: (p.h + q.h) / 2 },
      strip = (s, o0, y0, o1, y1, nx) =>
        s.quad(w(p, o0, p.y + y0), w(q, o0, q.y + y0), w(q, o1, q.y + y1), w(p, o1, p.y + y1), nx),
      low = m.h < LOWEST,
      out = dir([m0(p, q).db, 0, -m0(p, q).da]),
      inn = out.map((v) => -v);
    strip(road, -WIDE + 0.2, 0, WIDE - 0.2, 0, [0, 1, 0]);
    const deep = (e) => (low ? -e.y - 0.02 : -0.55);
    for (const e of [-1, 1]) {
      const open = m.h < 0.32 || (e < 0 && m.a > LEAVES + 0.5),
        N = e > 0 ? out : inn;
      const foot = (p2, q2) =>
        wall.quad(
          w(p2, e * WIDE, p2.y),
          w(q2, e * WIDE, q2.y),
          w(q2, e * WIDE, q2.y + deep(q2)),
          w(p2, e * WIDE, p2.y + deep(p2)),
          N,
        );
      if (!(e < 0 && m.a > LEAVES + 0.5)) foot(p, q);
      if (open) {
        strip(road, e * (WIDE - 0.2), 0, e * WIDE, 0, [0, 1, 0]);
        continue;
      }
      strip(
        wall,
        e * (WIDE - 0.2),
        0,
        e * (WIDE - 0.2),
        WALL,
        N.map((v) => -v),
      );
      strip(wall, e * (WIDE - 0.2), WALL, e * WIDE, WALL, [0, 1, 0]);
      strip(wall, e * WIDE, 0, e * WIDE, WALL, N);
      strip(line, e * (WIDE - 0.42), 0.012, e * (WIDE - 0.32), 0.012, [0, 1, 0]);
      for (const t of [0.25, 0.75]) {
        const c = w(
          { a: p.a + (q.a - p.a) * t, b: p.b + (q.b - p.b) * t, da: p.da, db: p.db },
          e * (WIDE - 0.1),
          p.y + (q.y - p.y) * t,
        );
        solid(c[0] - 0.2, c[0] + 0.2, c[2] - 0.2, c[2] + 0.2, c[1] - 0.02, c[1] + WALL);
      }
    }
    // The wall towards the yard has been painted: bands that rise and fall, a colour for each.
    if (low && m.h > 0.7 && ch.detail)
      for (let j = 0; j < 5; j++) {
        const T = (t, y) =>
            Math.min(y - 0.12, 0.12 + ((y - 0.2) * j) / 5 + Math.sin((i + t) * 0.55 + j * 1.7 + R.I) * 0.16 * (j > 0)),
          a0 = T(-1, p.y),
          b0 = T(0, q.y),
          up =
            j < 4
              ? [
                  Math.min(
                    p.y - 0.12,
                    0.12 + ((p.y - 0.2) * (j + 1)) / 5 + Math.sin((i - 1) * 0.55 + (j + 1) * 1.7 + R.I) * 0.16,
                  ),
                  Math.min(
                    q.y - 0.12,
                    0.12 + ((q.y - 0.2) * (j + 1)) / 5 + Math.sin(i * 0.55 + (j + 1) * 1.7 + R.I) * 0.16,
                  ),
                ]
              : [p.y - 0.12, q.y - 0.12];
        art.quad(
          w(p, WIDE + 0.015, a0),
          w(q, WIDE + 0.015, b0),
          w(q, WIDE + 0.015, up[1]),
          w(p, WIDE + 0.015, up[0]),
          out,
          PAINT[(j * 2 + Math.floor(i / 7) + (R.sx > 0 ? 1 : 0) + (R.sz > 0 ? 3 : 0)) % PAINT.length],
        );
      }
    if (!low)
      wall.quad(
        w(p, -WIDE, p.y - 0.55),
        w(q, -WIDE, q.y - 0.55),
        w(q, WIDE, q.y - 0.55),
        w(p, WIDE, p.y - 0.55),
        [0, -1, 0],
      );
    // For those who look for a way on foot: nobody walks through the foot of the ramp.
    else if (m.h > 1.3 && i % 2) {
      const c = at((p.a + q.a) / 2, (p.b + q.b) / 2, 0);
      solid(c[0] - 1.9, c[0] + 1.9, c[2] - 1.9, c[2] + 1.9, 0, m.h - 0.8);
    }
  });
  // The end where the ramp begins, and where it becomes solid.
  const a = S[0],
    f = S.find((p) => p.h < LOWEST),
    end = (p, y0, y1, nx) => wall.quad(w(p, -WIDE, y0), w(p, WIDE, y0), w(p, WIDE, y1), w(p, -WIDE, y1), nx);
  end(a, a.y - 0.55, a.y, dir([1, 0, 0]));
  {
    const p = w(a, WIDE, 0),
      q = at(a.a, HALF - 0.24, 0);
    wall.quad([p[0], a.y, p[2]], [p[0], a.y + WALL, p[2]], [q[0], a.y + WALL, q[2]], [q[0], a.y, q[2]], dir([1, 0, 0]));
    solid(p[0] - 0.12, p[0] + 0.12, p[2], q[2], a.y - 0.02, a.y + WALL);
  }
  end(f, -0.02, f.y, dir([f.da * -1, 0, f.db * -1]));
  for (let s = 3; s < LONG; s += 8.5) {
    const p = along(s);
    if (p.h < LOWEST + 0.6) break;
    if (Math.abs(p.a - CELL) < 8.6) continue;
    const c = at(p.a, p.b, 0);
    E.shape(ch, c[0], (p.h - 0.5) / 2, c[2], 0.95, p.h - 0.5, 0.95, 0xb9b3a6, 'cyl', 'concrete');
    solid(c[0] - 0.4, c[0] + 0.4, c[2] - 0.4, c[2] + 0.4, 0, p.h - 0.55);
  }
  if (!ch.detail) return;
  art.mesh(ch, materials(E).art);
  // Signs at its foot: up here, or not this way.
  {
    const up = !R.off,
      [x, , z] = at(9.4, up ? 37 : 16.5, 0);
    E.shape(ch, x, 1.5, z, 0.1, 3, 0.1, 0x6b767a, 'cyl', 'metal');
    box(x, 3.0, z, up ? 3.4 : 1.5, 1.0, 0.06, up ? 0x1f4f7a : 0xa8302a, 'metal');
    E.sign(
      ch,
      up ? (R.sx > 0 ? 'SKYWAY EAST ▲' : 'SKYWAY WEST ▲') : 'NO ENTRY',
      x,
      3.0,
      z + R.sz * 0.045,
      up ? 3.2 : 1.4,
      0.85,
      up ? '#1f4f7a' : '#a8302a',
      '#ffffff',
      R.sz > 0 ? 0 : Math.PI,
    );
  }
  below(E, ch, l, at);
}
const m0 = (p, q) => ({ da: (p.da + q.da) / 2, db: (p.db + q.db) / 2 });

// ---------- Life underneath ----------
const spot = (x, z, yaw, act, h = 0, front = 0, p = null, o = {}) => ({
  x,
  y: 0.16,
  z,
  ax: x + Math.sin(yaw) * front,
  az: z + Math.cos(yaw) * front,
  yaw,
  act,
  h,
  p,
  staff: false,
  f: 0,
  b: null,
  used: null,
  ...o,
});
function table(E, ch, name, x, z) {
  named(ch, name, () => {
    const p = E.part(ch, 'Picnic table', x, 0.55, z, 1.9, 0.8, 1.7, 0x9b7550, { kind: 'prop' }),
      b = (u, y, v, w, h, d, c) => E.box(ch, x + u, y, z + v, w, h, d, c, p, 'wood');
    b(0, 0.92, 0, 1.9, 0.07, 0.8, 0xa9825a);
    for (const k of [-1, 1]) {
      b(0, 0.62, k * 0.68, 1.9, 0.06, 0.3, 0xa9825a);
      b(k * 0.7, 0.54, 0, 0.08, 0.7, 1.4, 0x6b4a32);
      for (const s of [-0.45, 0.45])
        ch.spots.push(spot(x + s, z + k * 0.68, k < 0 ? 0 : Math.PI, 'eat', 0.46, -0.7, p));
    }
  });
}
function below(E, ch, l, at) {
  const R = l.ramp,
    kind = (R.sx > 0 ? 1 : 0) + (R.sz > 0 ? 2 : 0),
    q = E.rand(E.hash(l.ix, l.iz, 4021)),
    put = (name, a, b, make) => {
      const [x, , z] = at(a, b, 0);
      named(ch, name, () => make(x, z));
    },
    flat = (a, b, w, d, c, m, y = 0.166) => {
      const [x, , z] = at(a, b, 0);
      E.box(ch, x, y, z, w, 0.02, d, c, null, m);
    };
  // Green along the pavement, and somewhere to stand about.
  for (const [i, a] of [
    [0, 17],
    [1, 24.5],
    [2, 32],
    [3, 39.5],
  ])
    if (kind !== 2)
      put('edge' + i, a, 45.2, (x, z) =>
        i % 2
          ? E.planter(ch, x, z, 4.2, 1.1, 0, true)
          : E.tree(ch, x, z, 0.8 + q() * 0.2, kind === 3 ? 'pine' : 'broad'),
      );
  for (const [i, b] of [
    [0, 18],
    [1, 24],
  ])
    put('side' + i, 45.4, b, (x, z) => E.planter(ch, x, z, 4, 1.1, Math.PI / 2, true));
  const stand = (a, b, face, act, o) => {
    const [x, , z] = at(a, b, 0);
    ch.spots.push(spot(x, z, Math.atan2(R.sx * face[0], R.sz * face[1]), act, 0, 0, null, o));
  };
  stand(20, 41, [1, 0.2], 'chat');
  stand(21.4, 41.3, [-1, -0.2], 'chat');
  if (kind === 0) {
    // somewhere to eat
    flat(34, 34, 20, 18, 0x9a6a50, 'brick');
    for (const [i, a, b] of [
      [0, 27, 39],
      [1, 33, 41],
      [2, 40, 39],
    ])
      put('cart' + i, a, b, (x, z) => E.cart(ch, x, z, q));
    for (const [i, a, b] of [
      [0, 30, 32],
      [1, 36, 33],
      [2, 42, 31],
      [3, 37, 27],
      [4, 41, 14.5],
      [5, 36, 16],
    ]) {
      const [x, , z] = at(a, b, 0);
      table(E, ch, 'table' + i, x, z);
    }
    put('lights', 35, 33, (x, z) => {
      const p = E.part(ch, 'String lights', x, 2.2, z, 0.2, 4.2, 0.2, 0x4a3a2c, { kind: 'prop' });
      for (const [u, v] of [
        [-9, -7],
        [9, -7],
        [-9, 7],
        [9, 7],
        [0, 0],
      ])
        E.shape(ch, x + u, 2, z + v, 0.1, 3.9, 0.1, 0x4a3a2c, 'cyl', 'wood', p);
      for (const [u, v] of [
        [-9, -7],
        [9, -7],
        [-9, 7],
        [9, 7],
      ])
        for (let i = 1; i < 9; i++) {
          const t = i / 9;
          E.shape(
            ch,
            x + u * t,
            3.85 - Math.sin(t * Math.PI) * 0.55,
            z + v * t,
            0.13,
            0.16,
            0.13,
            [0xffd9a0, 0xffb27a, 0xfff0d0][i % 3],
            'ball',
            'glow',
            p,
          );
        }
      E.addLight(ch, x - 4, 3.2, z, null, 0xffc98a);
      E.addLight(ch, x + 4, 3.2, z, null, 0xffc98a);
    });
  } else if (kind === 1) {
    // a hoop
    flat(35, 34, 13, 15, 0x3f6f8c, 'rubber');
    put('hoop', 35, 41, (x, z) => {
      const e = R.sz,
        p = E.part(ch, 'Basketball hoop', x, 1.9, z, 0.3, 3.6, 0.3, 0x33383b, { kind: 'prop' }),
        b = (u, y, v, w, h, d, c, m) => E.box(ch, x + u, y, z - e * v, w, h, d, c, p, m);
      E.shape(ch, x, 1.75, z, 0.16, 3.3, 0.16, 0x33383b, 'cyl', 'metal', p);
      b(0, 3.35, 0.35, 0.12, 0.1, 0.8, 0x33383b, 'metal');
      b(0, 3.5, 0.72, 1.8, 1.05, 0.05, 0xf4f1ea, 'plain');
      b(0, 3.3, 0.76, 0.6, 0.45, 0.02, 0xc8402c, 'plain');
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        E.shape(
          ch,
          x + Math.cos(a) * 0.23,
          3.05,
          z - e + Math.sin(a) * 0.23,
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
        const a = (i * Math.PI) / 4;
        b(Math.cos(a) * 0.17, 2.82, 1 + Math.sin(a) * 0.17, 0.012, 0.42, 0.012, 0xf4f1ea, 'plain');
      }
      (ch.hoops ||= []).push({ ch, p, x, y: 3.05, z: z - e, bx: 0, bz: e });
    });
    for (const [i, b] of [
      [0, 30],
      [1, 35],
    ])
      put('bench' + i, 44, b, (x, z) => E.bench(ch, x, z, R.sx > 0 ? -Math.PI / 2 : Math.PI / 2));
    stand(41.5, 37, [-1, 0], 'watchStand');
    stand(41.6, 32, [-1, 0.2], 'watchStand');
    {
      const [x, , z] = at(40, 15, 0);
      table(E, ch, 'table0', x, z);
    }
    put('bench2', 26, 34, (x, z) => E.bench(ch, x, z, R.sx > 0 ? Math.PI / 2 : -Math.PI / 2));
  } else if (kind === 2) {
    // a garden that somebody looks after
    flat(34, 35, 20, 16, 0x86a05a, 'grass', 0.17);
    for (const [i, a, b, s] of [
      [0, 27, 40, 0.8],
      [1, 41, 41, 0.95],
      [2, 43, 31, 0.75],
    ])
      put('tree' + i, a, b, (x, z) => E.tree(ch, x, z, s, 'maple'));
    for (const [i, a, b] of [
      [0, 31, 36],
      [1, 37, 36],
      [2, 34, 31],
      [3, 28, 32],
      [4, 40, 35],
    ])
      put('planter' + i, a, b, (x, z) => E.planter(ch, x, z, 3.4, 1.1, 0, true));
    put('bench0', 34, 40.5, (x, z) => E.bench(ch, x, z, R.sz > 0 ? Math.PI : 0));
    const [x, , z] = at(33, 33.8, 0);
    ch.spots.push(spot(x, z, R.sz > 0 ? 0 : Math.PI, 'water', 0, 0, null, { staff: true, role: 'Gardener' }));
  } else {
    // cars nobody has asked about, and crates
    for (const [i, a, b] of [
      [0, 27, 38],
      [1, 31, 38],
      [2, 35, 38],
      [3, 43, 38],
    ])
      put('car' + i, a, b, (x, z) =>
        E.car(
          ch,
          x,
          z,
          [0x8c7a5a, 0x5a6266, 0x6b2230, 0x3f6f8c][i],
          R.sz > 0 ? 0 : Math.PI,
          ['sedan', 'hatch', 'pickup', 'suv'][i],
        ),
      );
    for (const [i, a, b] of [
      [0, 41, 29],
      [1, 43.4, 29],
    ])
      put('crate' + i, a, b, (x, z) => {
        const p = E.part(ch, 'Shipping crate', x, 0.8, z, 2, 1.4, 1.8, 0xa58a62, { kind: 'prop' });
        E.box(ch, x, 0.85, z, 2, 1.4, 1.8, 0xa58a62, p, 'planks');
      });
    for (const [i, a, b] of [
      [0, 37, 14],
      [1, 37.9, 14.5],
      [2, 37.3, 15],
    ])
      put('tyres' + i, a, b, (x, z) => {
        const p = E.part(ch, 'Pile of tyres', x, 0.5, z, 0.7, 0.9, 0.7, 0x1c1e20, { kind: 'prop' });
        for (let j = 0; j < 4 - i; j++)
          E.shape(ch, x + (j % 2) * 0.05, 0.27 + j * 0.22, z, 0.68, 0.2, 0.68, 0x1c1e20, 'cyl', 'rubber', p);
      });
    stand(32.6, 34.4, [-0.3, 1], 'watchStand');
    stand(35, 34, [0, 1], 'watchStand');
    put('bin', 38.5, 30, (x, z) => E.bin(ch, x, z));
  }
}

// ---------- Who drives up there ----------
export class Freeway {
  constructor(E) {
    this.E = E;
    this.wait = 0;
    this.ready = null;
  }
  // The line the player is near, and the one they are on (or null).
  near() {
    const p = this.E.player,
      i = Math.floor(p.z / CELL + 0.5);
    for (const d of [0, 1, -1, 2, -2]) {
      const k = freeRow(i + d);
      if (k !== null && Math.abs(p.z - lineZ(k)) < 125) return k;
    }
    return null;
  }
  up() {
    const E = this.E,
      p = E.player;
    return E.flight?.on ? null : upOn(p.x, p.y, p.z);
  }
  place() {
    const k = this.up();
    return k === null ? null : { name: freeName(k), line: nextLine(this.E.player) };
  }
  update(dt) {
    const E = this.E,
      pl = E.player,
      L = E.life,
      k = this.near();
    if (k === null || E.fold?.on) {
      this.ready = null;
      return;
    }
    // Some of those on the avenue turn up the ramp.
    for (const c of L.cars)
      if (!c.way && c.axis === 'z' && exitLine(c.line) && !c.turn) {
        const b = (c.z - lineZ(k)) * -c.dir;
        if (b > 39 && b < 44 && c.asked !== k + ',' + c.dir) {
          c.asked = k + ',' + c.dir;
          if (E.drivers.lane(c) && c.type !== 'bus' && !E.rides.on && Math.random() < 0.35) {
            const R = ramp(k, c.line, -c.dir, -c.dir),
              o = { x: c.x, z: c.z };
            Object.assign(c, {
              way: { hw: k },
              dir: -c.dir,
              ramp: R,
              s: LONG,
              lane: 1,
              lat: LANES[1],
              cruise: rnd(15, 19),
              axis: null,
            });
            this.put(c);
            if (Math.hypot(c.x - o.x, c.z - o.z) > 1.5) c.off = null;
          }
        }
      }
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.35;
    const here = L.cars.filter((c) => c.way?.hw !== undefined).length,
      h = L.hour,
      want = (h > 6 && h < 21 ? 17 : h >= 5 && h < 24 ? 10 : 5) * (E.lowQuality() ? FEW : 1) * (E.atWar ? 0.3 : 1);
    for (let i = 0; i < 4 && here < want; i++) this.spawn(k);
  }
  spawn(k) {
    const E = this.E,
      pl = E.player,
      L = E.life,
      dir = Math.random() < 0.5 ? 1 : -1,
      q = Math.random(),
      type =
        q < 0.34
          ? 'sedan'
          : q < 0.52
            ? 'hatch'
            : q < 0.72
              ? 'suv'
              : q < 0.8
                ? 'pickup'
                : q < 0.88
                  ? 'van'
                  : q < 0.94
                    ? 'taxi'
                    : 'truck',
      u = pl.x + (Math.random() < 0.5 ? -1 : 1) * rnd(this.ready === k ? 100 : 15, 178),
      lane = type === 'truck' ? 1 : Math.random() < 0.5 ? 0 : 1;
    if (
      L.cars.filter((c) => c.type === type).length >= 15 ||
      L.cars.some((c) => c.way?.hw === k && c.dir === dir && Math.abs(c.x - u) < 18)
    )
      return;
    const c = {
      type,
      way: { hw: k },
      dir,
      u,
      lane,
      lat: LANES[lane],
      v: 16,
      cruise: type === 'truck' ? rnd(13, 15) : rnd(CRUISE[0], CRUISE[1] - 3) + (lane ? 0 : 3),
      L: VEHICLES[type].L,
      W: VEHICLES[type].W,
      color: new THREE.Color(
        type === 'taxi'
          ? 0xe0a81e
          : type === 'truck' || type === 'van'
            ? pick([0xf0f0ec, 0xc9ccce, 0x27405c])
            : pick(COLORS),
      ),
      stuck: 0,
      pitch: 0,
      slope: 0,
      brake: false,
      turn: null,
      honk: 0,
    };
    this.put(c);
    const d = Math.hypot(c.x - pl.x, c.z - pl.z);
    if (d < 16 || (this.ready === k && d < 125 && L.inView(c))) return;
    L.cars.push(c);
    if (L.cars.filter((c) => c.way?.hw === k).length >= 7) this.ready = k;
  }
  // Where a car is. On a ramp c.s is the way from its top.
  put(c) {
    const z0 = lineZ(c.way.hw),
      R = c.ramp;
    if (R) {
      const p = along(c.s),
        g = R.off ? 1 : -1;
      c.x = R.x + R.sx * p.a;
      c.z = R.z + R.sz * p.b;
      c.y = p.a > 7 ? p.h - 0.02 : 0.02 + (p.h - 0.04) * Math.max(0, (p.a - 4.5) / 2.5);
      c.yaw = Math.atan2(-R.sx * p.da * g, -R.sz * p.db * g);
      c.slope = Math.atan(p.up * g);
      c.u = c.x;
      return;
    }
    c.x = c.u;
    c.z = z0 + c.dir * c.lat;
    c.y = TOP - 0.02;
    c.slope = 0;
    c.yaw = (-c.dir * Math.PI) / 2 - (c.shift || 0) * 0.04 * c.dir * -1;
  }
  drive(c, dt, obst) {
    const E = this.E,
      cars = E.life.cars,
      k = c.way.hw,
      R = c.ramp;
    let gap = 1e3,
      lead = c.cruise,
      cruise = c.cruise;
    if (R) {
      cruise = Math.min(cruise, clamp(8 + Math.abs(c.s - LONG) * 0.16, 8, 16));
      for (const o of cars)
        if (o !== c && o.ramp && o.ramp.I === R.I && o.ramp.k === R.k && o.ramp.sx === R.sx && o.ramp.sz === R.sz) {
          const g = (R.off ? o.s - c.s : c.s - o.s) - (o.L + c.L) / 2;
          if (g > -c.L && g < gap) {
            gap = g;
            lead = o.v;
          }
        }
      // Down at the avenue whoever is there goes first.
      if (R.off && c.s < MOUTH && c.s > MOUTH - 26) {
        const x = R.x + R.sx * LANES[0],
          busy = cars.some(
            (o) => !o.way && Math.abs(o.x - x) < 1.6 && (o.z - R.z) * R.sz > 8 && (o.z - R.z) * R.sz < 46 && !o.wreck,
          );
        if (busy) {
          const g = MOUTH - c.s;
          if (g < gap) {
            gap = Math.max(0.4, g);
            lead = 0;
          }
        }
      }
    } else {
      for (const o of cars)
        if (
          o !== c &&
          o.way?.hw === k &&
          o.dir === c.dir &&
          (!o.ramp || o.s < 16) &&
          Math.abs((o.ramp ? LANES[1] : o.lat) - c.lat) < 1.9
        ) {
          const g = (o.x - c.x) * c.dir - (o.L + c.L) / 2;
          if (g > -c.L * 0.6 && g < gap) {
            gap = g;
            lead = o.v;
          }
        }
      // Whether to leave at the next ramp is decided well before it.
      const n = nextExit(c.u, c.dir);
      if (c.seen !== n.I && n.left < 170) {
        c.seen = n.I;
        c.leave = n.left > 45 && Math.random() < 0.32;
      }
      const free = (l) =>
        !cars.some(
          (o) =>
            o !== c &&
            o.way?.hw === k &&
            o.dir === c.dir &&
            Math.abs((o.ramp ? LANES[1] : o.lat) - LANES[l]) < 1.4 &&
            (o.x - c.x) * c.dir > -13 - Math.max(0, o.v - c.v) * 2 &&
            (o.x - c.x) * c.dir < 11,
        );
      c.calm = (c.calm || 0) - dt;
      if (c.leave) {
        if (c.lane === 0 && free(1)) {
          c.lane = 1;
          c.calm = 4;
        }
        if (n.left < 2 && n.I === c.seen) {
          if (c.lat > LANES[1] - 0.5) {
            c.ramp = ramp(k, n.I, -c.dir, c.dir);
            c.s = 1;
            c.leave = false;
          } else c.leave = false;
        }
      } else if (c.calm <= 0 && gap < 26 && lead < c.cruise - 1.5 && c.type !== 'truck' && free(1 - c.lane)) {
        c.lane = 1 - c.lane;
        c.calm = 6;
      } else if (c.calm <= 0 && c.lane === 0 && gap > 60 && free(1) && Math.random() < dt * 0.15) {
        c.lane = 1;
        c.calm = 8;
      }
      const m = LANES[c.lane] - c.lat;
      c.shift = clamp(m, -1.3, 1.3);
      c.lat += c.shift * dt * Math.min(1, c.v * 0.08);
    }
    const fx = -Math.sin(c.yaw),
      fz = -Math.cos(c.yaw);
    for (const o of obst) {
      if (Math.abs((o.y || 0) - c.y) > 2) continue;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * fx + dz * fz;
      if (f <= 0 || f > 55 || Math.abs(dx * -fz + dz * fx) > c.W / 2 + o.r + 0.3) continue;
      const g = f - c.L / 2 - o.r;
      if (g < gap) {
        gap = g;
        lead = 0;
      }
    }
    for (const o of cars) {
      if (o === c || o.way || Math.abs((o.y || 0) - c.y) > 2 || Math.abs(o.x - c.x) > 45 || Math.abs(o.z - c.z) > 45)
        continue;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * fx + dz * fz;
      if (f <= 0 || Math.abs(dx * -fz + dz * fx) > (c.W + o.W) / 2 + 0.2) continue;
      const g = f - (c.L + o.L) / 2;
      if (g < gap) {
        gap = g;
        lead = o.v || 0;
      }
    }
    const a = follow(c.v, cruise, gap, lead);
    c.v = Math.max(0, c.v + a * dt);
    c.brake = a < -0.8 || c.v < 0.3;
    c.stuck = c.v < 0.25 ? c.stuck + dt : 0;
    if (R) {
      c.s += (R.off ? 1 : -1) * c.v * dt;
      if (R.off && c.s >= LONG) return this.down(c);
      if (!R.off && c.s <= 0) {
        c.ramp = null;
        c.u = R.x + R.sx * FROM;
        c.lane = 1;
        c.lat = LANES[1];
        c.calm = 2;
      }
    } else c.u += c.dir * c.v * dt;
    this.put(c);
  }
  // At the foot of the ramp it becomes ordinary traffic.
  down(c) {
    const R = c.ramp;
    Object.assign(c, {
      axis: 'z',
      line: R.I,
      dir: R.sz,
      way: null,
      ramp: null,
      s: R.z + R.sz * along(LONG).b,
      cruise: rnd(8.2, 11.5),
      y: 0,
      slope: 0,
      turn: null,
      pull: 0,
      asked: R.k + ',' + R.sz,
    });
    for (const k of ['u', 'lat', 'lane', 'shift', 'seen', 'leave', 'calm']) delete c[k];
    this.E.life.plan(c);
    this.E.life.lane(c);
  }
  // Where a police car comes up behind or ahead of the player, while they are up here.
  post() {
    const E = this.E,
      pl = E.player,
      k = this.up();
    if (k === null) return null;
    for (let i = 0; i < 24; i++) {
      const s = Math.random() < 0.5 ? -1 : 1,
        x = pl.x + s * rnd(i < 16 ? 80 : 60, 125),
        d = -s,
        z = lineZ(k) + d * LANES[1];
      if (
        (i < 20 && E.life.inView({ x, y: TOP, z })) ||
        E.life.cars.some((o) => Math.abs((o.y || 0) - TOP) < 2 && Math.hypot(o.x - x, o.z - z) < 11)
      )
        continue;
      return { x, z, y: TOP - 0.02, yaw: (-d * Math.PI) / 2 };
    }
    return null;
  }
}
const nextLine = (p) => {
  const d = -Math.sin(p.yaw) < 0 ? -1 : 1,
    n = nextExit(p.x, d);
  return 'Next exit: ' + exitName(n.I);
};
export { onRamp, WIDE };
