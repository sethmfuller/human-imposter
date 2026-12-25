// Procedural models: lofted vehicles, jointed people, dogs and foliage. Vehicles face -z; residents face +z.
import * as THREE from '../vendor/three/three.module.min.js';

// ---------- Geometry helpers ----------
export function merge(list) {
  // [{g, m?:Matrix4, c?:hex}] -> one non-indexed geometry (vertex colours when any c is given)
  let n = 0;
  const parts = list.map(({ g, m, c }) => {
    let q = g.index ? g.toNonIndexed() : g.clone();
    if (m) {
      q.applyMatrix4(m);
      if (m.determinant() < 0) {
        const p = q.attributes.position,
          no = q.attributes.normal;
        for (let i = 0; i < p.count; i += 3)
          for (const a of [p, no])
            for (let k = 0; k < 3; k++) {
              const t = a.array[(i + 1) * 3 + k];
              a.array[(i + 1) * 3 + k] = a.array[(i + 2) * 3 + k];
              a.array[(i + 2) * 3 + k] = t;
            }
      }
    }
    n += q.attributes.position.count;
    return { q, c };
  });
  const pos = new Float32Array(n * 3),
    nor = new Float32Array(n * 3),
    uv = new Float32Array(n * 2),
    col = list.some((l) => l.c !== undefined) ? new Float32Array(n * 3) : null,
    cc = new THREE.Color();
  let o = 0;
  for (const { q, c } of parts) {
    const k = q.attributes.position.count;
    pos.set(q.attributes.position.array, o * 3);
    nor.set(q.attributes.normal.array, o * 3);
    if (q.attributes.uv) uv.set(q.attributes.uv.array, o * 2);
    if (col) {
      cc.set(c ?? 0xffffff);
      for (let i = 0; i < k; i++) {
        col[(o + i) * 3] = cc.r;
        col[(o + i) * 3 + 1] = cc.g;
        col[(o + i) * 3 + 2] = cc.b;
      }
    }
    o += k;
    q.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return g;
}
// Smooth shading across gentle bends, hard edges across sharp ones.
function crease(geom, deg) {
  const g = geom.index ? geom.toNonIndexed() : geom,
    p = g.attributes.position,
    n = p.count,
    fn = [],
    by = new Map(),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3(),
    lim = Math.cos((deg * Math.PI) / 180);
  const key = (i) =>
    Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3);
  for (let i = 0; i < n; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1);
    c.fromBufferAttribute(p, i + 2);
    const f = b.sub(a).cross(c.sub(a)).clone(),
      ar = f.length();
    fn.push({ n: f.normalize(), ar });
    for (let k = 0; k < 3; k++) {
      const q = key(i + k);
      if (!by.has(q)) by.set(q, []);
      by.get(q).push(i / 3);
    }
  }
  const out = new Float32Array(n * 3),
    s = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    const me = fn[Math.floor(i / 3)];
    s.set(0, 0, 0);
    for (const f of by.get(key(i))) if (fn[f].n.dot(me.n) > lim) s.addScaledVector(fn[f].n, fn[f].ar);
    if (s.lengthSq() < 1e-12) s.copy(me.n);
    s.normalize();
    out.set([s.x, s.y, s.z], i * 3);
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  return g;
}
// Skin a list of equal-length rings (each an array of [x,y,z]) and cap both ends.
function skin(rings, deg = 40) {
  const pos = [],
    uv = [],
    idx = [],
    m = rings[0].length;
  rings.forEach((r, j) =>
    r.forEach((p, i) => {
      pos.push(...p);
      uv.push(i / m, j / rings.length);
    }),
  );
  for (let j = 0; j < rings.length - 1; j++)
    for (let i = 0; i < m; i++) {
      const a = j * m + i,
        b = j * m + ((i + 1) % m);
      idx.push(a, b, a + m, b, b + m, a + m);
    }
  for (const [j, f] of [
    [0, 1],
    [rings.length - 1, 0],
  ]) {
    const c = pos.length / 3,
      s = [0, 0, 0];
    rings[j].forEach((p) => p.forEach((v, k) => (s[k] += v / m)));
    pos.push(...s);
    uv.push(0.5, 0.5);
    for (let i = 0; i < m; i++) {
      const a = j * m + i,
        b = j * m + ((i + 1) % m);
      f ? idx.push(c, b, a) : idx.push(c, a, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // Orient outward: a closed skin must enclose positive volume.
  let v = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const [a, b, c] = [idx[i], idx[i + 1], idx[i + 2]].map((q) => [pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]]);
    v += a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  }
  if (v < 0) {
    for (let i = 0; i < idx.length; i += 3) {
      const t = idx[i + 1];
      idx[i + 1] = idx[i + 2];
      idx[i + 2] = t;
    }
    g.setIndex(idx);
  }
  return crease(g, deg);
}
const limb = (rings, seg = 9, deg = 80) =>
  skin(
    rings.map(([y, rx, rz = rx, cz = 0, cx = 0]) =>
      Array.from({ length: seg }, (_, i) => {
        const a = (i / seg) * Math.PI * 2;
        return [cx + Math.cos(a) * rx, y, cz + Math.sin(a) * rz];
      }),
    ),
    deg,
  );
const M = (x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
    new THREE.Vector3(sx, sy, sz),
  );
const BOX = new THREE.BoxGeometry(1, 1, 1),
  CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 26),
  SPH = new THREE.SphereGeometry(0.5, 10, 8),
  LAMP = new THREE.SphereGeometry(0.5, 16, 10);

export { limb, crease, M as at, BOX, CYL, SPH };

// ---------- Vehicles ----------
// Body station: [z, half width, bottom, top]. Cabin station: [z, half width at belt, half width at top, belt, top].
const bodyRing = ([z, w, y0, y2]) => {
  const h = y2 - y0,
    s = [
      [0.8, 0],
      [0.965, 0.09],
      [1, 0.34],
      [0.995, 0.62],
      [0.955, 0.86],
      [0.84, 0.97],
      [0.45, 1.012],
    ];
  return [
    ...s.map(([a, b]) => [w * a, y0 + h * b, z]),
    ...s
      .slice()
      .reverse()
      .map(([a, b]) => [-w * a, y0 + h * b, z]),
  ];
};
const cabRing = ([z, w, t, y0, y1]) => [
  [w, y0, z],
  [(w + t) / 2 + 0.012, (y0 + y1) / 2, z],
  [t, y1, z],
  [t * 0.5, y1 + 0.015, z],
  [-t * 0.5, y1 + 0.015, z],
  [-t, y1, z],
  [-(w + t) / 2 - 0.012, (y0 + y1) / 2, z],
  [-w, y0, z],
];
// Sheet metal bends gently: more stations between those in the tables, and more points round each, on curves that never overshoot.
const slopes = (x, y) => {
  const n = x.length,
    d = x.slice(1).map((v, i) => (y[i + 1] - y[i]) / (v - x[i] || 1e-6)),
    m = [d[0]];
  for (let i = 1; i < n - 1; i++) m.push(d[i - 1] * d[i] <= 0 ? 0 : (2 * d[i - 1] * d[i]) / (d[i - 1] + d[i]));
  m.push(d[n - 2]);
  return m;
};
export function smooth(rows, k = 3) {
  // rows: [z, ...values], z rising
  const x = rows.map((r) => r[0]),
    cols = rows[0].slice(1).map((_, c) => rows.map((r) => r[c + 1])),
    M = cols.map((c) => slopes(x, c)),
    out = [];
  for (let i = 0; i < rows.length - 1; i++) {
    const h = x[i + 1] - x[i];
    for (let q = 0; q < k; q++) {
      const t = q / k,
        a = t * t,
        b = a * t;
      out.push([
        x[i] + h * t,
        ...cols.map(
          (c, j) =>
            c[i] * (2 * b - 3 * a + 1) +
            h * M[j][i] * (b - 2 * a + t) +
            c[i + 1] * (3 * a - 2 * b) +
            h * M[j][i + 1] * (b - a),
        ),
      ]);
    }
  }
  out.push(rows.at(-1).slice());
  return out;
}
const round = (ring, k = 2) => {
  const n = ring.length,
    out = [];
  for (let i = 0; i < n; i++) {
    const p = [ring[(i + n - 1) % n], ring[i], ring[(i + 1) % n], ring[(i + 2) % n]],
      flat = i === n - 1 || i === n / 2 - 1;
    for (let q = 0; q < k; q++) {
      const t = q / k;
      out.push(
        p[1].map((v, c) =>
          flat
            ? v + (p[2][c] - v) * t
            : 0.5 *
              (2 * v +
                (p[2][c] - p[0][c]) * t +
                (2 * p[0][c] - 5 * v + 4 * p[2][c] - p[3][c]) * t * t +
                (3 * v - p[0][c] - 3 * p[2][c] + p[3][c]) * t * t * t),
        ),
      );
    }
  }
  return out;
};
const bodywork = (rows) =>
  skin(
    smooth(rows, 3).map((r) => round(bodyRing(r))),
    38,
  );
const SEDAN = {
  L: 4.55,
  W: 1.84,
  H: 1.47,
  wb: [-1.38, 1.4],
  wr: 0.335,
  body: [
    [-2.27, 0.66, 0.36, 0.6],
    [-2.2, 0.8, 0.25, 0.7],
    [-2.0, 0.875, 0.19, 0.77],
    [-1.4, 0.91, 0.18, 0.86],
    [-0.72, 0.92, 0.18, 0.945],
    [0.4, 0.92, 0.18, 0.965],
    [1.4, 0.915, 0.18, 0.985],
    [1.95, 0.885, 0.2, 0.985],
    [2.18, 0.83, 0.27, 0.95],
    [2.27, 0.74, 0.36, 0.82],
  ],
  cab: [
    [-0.98, 0.78, 0.74, 0.92, 0.94],
    [-0.12, 0.8, 0.62, 0.94, 1.405],
    [0.35, 0.8, 0.63, 0.95, 1.445],
    [0.92, 0.8, 0.62, 0.96, 1.4],
    [1.74, 0.76, 0.7, 0.96, 0.985],
  ],
  roof: [-0.1, 0.9],
};
const HATCH = {
  L: 4.1,
  W: 1.78,
  H: 1.53,
  wb: [-1.25, 1.25],
  wr: 0.325,
  body: [
    [-2.03, 0.66, 0.36, 0.64],
    [-1.96, 0.8, 0.25, 0.76],
    [-1.7, 0.87, 0.19, 0.84],
    [-1.1, 0.89, 0.18, 0.93],
    [-0.6, 0.89, 0.18, 0.98],
    [1.3, 0.89, 0.18, 1.02],
    [1.85, 0.87, 0.2, 1.02],
    [2.03, 0.8, 0.3, 0.96],
  ],
  cab: [
    [-1.0, 0.77, 0.72, 0.92, 0.96],
    [-0.22, 0.78, 0.62, 0.97, 1.46],
    [0.4, 0.78, 0.63, 0.98, 1.51],
    [1.35, 0.78, 0.62, 1.0, 1.46],
    [1.88, 0.76, 0.68, 1.0, 1.04],
  ],
  roof: [-0.18, 1.38],
};
const SUV = {
  L: 4.75,
  W: 1.94,
  H: 1.8,
  wb: [-1.44, 1.46],
  wr: 0.385,
  body: [
    [-2.37, 0.74, 0.44, 0.84],
    [-2.3, 0.88, 0.32, 0.98],
    [-2.0, 0.95, 0.27, 1.05],
    [-1.0, 0.97, 0.26, 1.12],
    [1.6, 0.97, 0.26, 1.16],
    [2.2, 0.95, 0.28, 1.16],
    [2.37, 0.88, 0.38, 1.08],
  ],
  cab: [
    [-1.12, 0.86, 0.82, 1.08, 1.12],
    [-0.38, 0.87, 0.72, 1.12, 1.7],
    [0.4, 0.87, 0.73, 1.13, 1.76],
    [1.75, 0.87, 0.72, 1.14, 1.72],
    [2.22, 0.85, 0.78, 1.14, 1.2],
  ],
  roof: [-0.34, 1.78],
  rails: 1,
};
const PICKUP = {
  L: 5.3,
  W: 1.96,
  H: 1.8,
  wb: [-1.65, 1.62],
  wr: 0.395,
  body: [
    [-2.65, 0.74, 0.46, 0.88],
    [-2.57, 0.9, 0.34, 1.0],
    [-2.2, 0.96, 0.29, 1.06],
    [-1.2, 0.97, 0.28, 1.12],
    [0.8, 0.97, 0.28, 1.14],
    [0.88, 0.97, 0.28, 0.78],
    [2.5, 0.96, 0.3, 0.78],
    [2.64, 0.93, 0.38, 0.76],
  ],
  cab: [
    [-1.36, 0.86, 0.82, 1.08, 1.12],
    [-0.66, 0.87, 0.72, 1.12, 1.7],
    [-0.1, 0.87, 0.73, 1.13, 1.76],
    [0.55, 0.87, 0.72, 1.14, 1.72],
    [0.8, 0.86, 0.8, 1.14, 1.2],
  ],
  roof: [-0.62, 0.58],
  bed: 1,
  deck: { half: 0.62, front: 1.15, rear: 2.25, floor: 0.8, rail: 1.21 },
};
const VAN = {
  L: 5.3,
  W: 2.0,
  H: 2.35,
  wb: [-1.7, 1.6],
  wr: 0.36,
  body: [
    [-2.65, 0.78, 0.42, 0.9],
    [-2.56, 0.93, 0.3, 1.04],
    [-2.2, 0.985, 0.24, 1.14],
    [-1.75, 0.995, 0.24, 1.22],
  ],
  cab: [
    [-2.22, 0.9, 0.86, 1.1, 1.15],
    [-1.35, 0.93, 0.84, 1.18, 2.12],
    [-1.05, 0.93, 0.84, 1.18, 2.2],
  ],
  box: [
    [-1.76, 0.995, 0.24, 1.24],
    [-1.42, 0.995, 0.24, 2.12],
    [-1.1, 0.995, 0.24, 2.33],
    [2.45, 0.995, 0.24, 2.35],
    [2.62, 0.97, 0.28, 2.28],
    [2.65, 0.93, 0.32, 2.2],
  ],
};
export const VEHICLES = {
  sedan: SEDAN,
  hatch: HATCH,
  suv: SUV,
  pickup: PICKUP,
  van: VAN,
  taxi: { ...SEDAN, taxi: 1 },
  police: { ...SEDAN, police: 1 },
  truck: {
    L: 7.4,
    W: 2.3,
    H: 3.2,
    truck: 1,
    wb: [-2.5, 2.0],
    wr: 0.46,
    hold: { half: 0.78, front: 0.1, rear: 3.05, floor: 0.83, door: 3.62, wide: 2.24, high: 2.33 },
  },
  bus: { L: 10.6, W: 2.5, H: 3.05, bus: 1, wb: [-3.3, 2.9], wr: 0.48, floor: 0.5, doors: [-4.2, 0.2] },
  tram: { L: 14.2, W: 2.44, H: 3.3, tram: 1, wb: [-4.9, -3.3, 3.3, 4.9], wr: 0.34, floor: 0.62, doors: [-5.4, 0, 5.4] },
  fire: { L: 8.2, W: 2.4, H: 3.1, fire: 1, wb: [-2.7, 2.3], wr: 0.5 },
  ambulance: { ...VAN, ambulance: 1 },
  tow: { L: 8.2, W: 2.35, H: 2.5, tow: 1, wb: [-2.75, 2.35], wr: 0.46, deck: { y: 1.02, front: -1.65, long: 5.6 } },
  tank: { L: 6.2, W: 3.2, H: 2.4, tank: 1, wb: [-2.3, -1.15, 0, 1.15, 2.3], wr: 0.38, gun: [1.78, -4.3] },
};
// open: the truck as it drives in traffic, hollow and without its rear doors. Life draws those, because they move.
export function buildVehicle(type, open = false) {
  const s = VEHICLES[type],
    P = [],
    G = [],
    T = [],
    Lt = [],
    hw = s.W / 2,
    hl = s.L / 2;
  const box = (list, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) =>
      list.push({ g: BOX, m: M(x, y, z, a, b, c, rx, ry, rz), c: col }),
    cyl = (list, x, y, z, a, b, c, col, rx = 0, ry = 0, rz = 0) =>
      list.push({ g: CYL, m: M(x, y, z, a, b, c, rx, ry, rz), c: col });
  const strut = (list, a, b, w, d, col) => {
    const u = new THREE.Vector3(...a),
      v = new THREE.Vector3(...b),
      q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().sub(u).normalize());
    list.push({
      g: BOX,
      m: new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(0.5), q, new THREE.Vector3(w, u.distanceTo(v), d)),
      c: col,
    });
  };
  // A roof pillar lies on the glass: from [half width, height, front, rear] at the belt to the same at the roof.
  const pillar = (k, A, B) => {
    const r = ([w, y, p, q], o, i) => [
        [k * (w + o), y, p],
        [k * (w + o), y, q],
        [k * (w - i), y, q],
        [k * (w - i), y, p],
      ],
      mid = A.map((v, i) => (v + B[i]) / 2);
    mid[0] += 0.012;
    P.push({
      g: skin(
        [
          r([A[0], A[1] - 0.03, A[2], A[3]], 0.012, 0.05),
          r(mid, 0.012, 0.05),
          r([B[0], B[1] + 0.012, B[2], B[3]], 0.012, 0.06),
        ],
        30,
      ),
    });
  };
  const wheels = (r, half, axles, tw = 0.23) => {
    for (const z of axles)
      for (const k of [-1, 1]) {
        const x = k * (half - tw / 2 + 0.012);
        cyl(T, k * (half - 0.05), r + 0.035, z, r * 2.32, 0.13, r * 2.32, 0x0b0c0d, 0, 0, Math.PI / 2);
        cyl(T, x, r, z, r * 2, tw, r * 2, 0x17181a, 0, 0, Math.PI / 2);
        cyl(T, x + k * 0.012, r, z, r * 1.42, tw, r * 1.42, 0x2c2f31, 0, 0, Math.PI / 2);
        cyl(T, x + k * 0.02, r, z, r * 1.3, tw, r * 1.3, 0x9a9ea0, 0, 0, Math.PI / 2);
        for (let i = 0; i < 5; i++) {
          const a = (i * Math.PI * 2) / 5;
          box(
            T,
            x + k * (tw / 2 + 0.012),
            r + Math.cos(a + 0.63) * r * 0.4,
            z + Math.sin(a + 0.63) * r * 0.4,
            0.02,
            r * 0.4,
            r * 0.24,
            0x26292b,
            a + 0.63,
          );
        }
        cyl(T, x + k * 0.03, r, z, r * 0.32, tw, r * 0.32, 0xc3c7c8, 0, 0, Math.PI / 2);
      }
  };
  const front = (z, y, w, sz = 0.4) => {
    for (const k of [-1, 1]) {
      Lt.push({ g: LAMP, m: M(k * w, y, z + 0.045, sz * 1.02, 0.135, 0.3, 0, 0, k * 0.1), c: 0xfff4dc });
      T.push({ g: LAMP, m: M(k * w, y, z + 0.075, sz * 1.16, 0.19, 0.32, 0, 0, k * 0.1), c: 0x15181a });
    }
  };
  const back = (z, y, w, sz = 0.34, h = 0.14) => {
    for (const k of [-1, 1])
      h > 0.3
        ? box(Lt, k * w, y, z, sz, h, 0.08, 0xe01b14)
        : Lt.push({ g: LAMP, m: M(k * w, y, z - 0.03, sz * 1.1, h * 1.1, 0.22), c: 0xe01b14 });
  };
  // Lamps of the cars are cut out of the car's own surface, so they lie flush however the nose bends. lens() lays a patch over it: at(u,v) says which x and y, off how far above the paint.
  const tip = (g, way) => {
    const q = g.index ? g.toNonIndexed() : g,
      p = q.attributes.position,
      out = [];
    for (let i = 0; i < p.count; i += 3) {
      const z = [0, 1, 2].map((k) => p.getZ(i + k) * way),
        x = [0, 1, 2].map((k) => p.getX(i + k));
      if (Math.min(...z) < -hl + 0.75 && Math.max(...x) > hw * 0.3)
        for (let k = 0; k < 3; k++) out.push(p.getX(i + k), p.getY(i + k), p.getZ(i + k));
    }
    const t = new THREE.BufferGeometry();
    t.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
    return t;
  }; // the right half of one end of the body: all that lens() has to search
  const lens = (list, skinned, way, at, off, col, n = 12, h = 4) => {
    const ray = new THREE.Raycaster(),
      mesh = new THREE.Mesh(skinned, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })),
      O = new THREE.Vector3(),
      D = new THREE.Vector3(0, 0, way),
      pos = [],
      idx = [];
    for (let i = 0; i <= n; i++)
      for (let j = 0; j <= h; j++) {
        const [x, y] = at(i / n, j / h);
        ray.set(O.set(x, y, -way * 9), D);
        const q = ray.intersectObject(mesh)[0];
        pos.push(x, y, (q ? q.point.z : -way * (hl - 0.12)) - way * off);
      }
    for (let i = 0; i < n; i++)
      for (let j = 0; j < h; j++) {
        const a = i * (h + 1) + j,
          b = a + h + 1;
        way > 0 ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    list.push({ g, c: col }, { g, m: M(0, 0, 0, -1, 1, 1), c: col });
    mesh.material.dispose();
  };
  // An almond from x0 to x1, r high in the middle; and a disc.
  const almond =
      (x0, x1, y, r, rise, lo = 0, hi = 1) =>
      (u, v) => {
        const t = Math.pow(Math.sin(Math.PI * (0.13 + 0.8 * u)), 0.7);
        return [x0 + (x1 - x0) * u, y + rise * u + r * t * ((lo + (hi - lo) * v) * 2 - 1)];
      },
    disc = (x, y, r) => (u, v) => {
      const q = Math.sqrt(Math.max(0, 1 - (2 * u - 1) ** 2));
      return [x + r * (2 * u - 1), y + r * q * (2 * v - 1)];
    };
  const eyes = (hull, y, r = 0.066) => {
    const g = tip(hull, 1),
      a = hw * 0.44,
      b = hw * 0.88,
      rise = 0.035;
    lens(T, g, 1, almond(a, b, y, r, rise), 0.004, 0x101214, 14, 4);
    lens(Lt, g, 1, almond(a + 0.03, b - 0.05, y, r * 0.92, rise, 0.86, 0.99), 0.008, 0xffffff, 14, 1);
    for (const u of [0.27, 0.6]) {
      const x = a + (b - a) * u,
        h = y + rise * u - 0.006;
      lens(T, g, 1, disc(x, h, r * 0.7), 0.007, 0xaab0b3, 10, 3);
      lens(Lt, g, 1, disc(x, h, r * 0.5), 0.01, 0xfff4dc, 10, 3);
    }
  };
  const tails = (hull, y, r = 0.062) => {
    const g = tip(hull, -1),
      a = hw * 0.4,
      b = hw * 0.9;
    lens(T, g, -1, almond(a, b, y, r, 0.02), 0.004, 0x3a0807, 14, 4);
    lens(Lt, g, -1, almond(a + 0.02, b - 0.03, y, r * 0.9, 0.02, 0.52, 0.92), 0.008, 0xe01b14, 14, 2);
    lens(Lt, g, -1, almond(a + 0.04, a + 0.17, y - 0.004, r * 0.75, 0.006, 0.06, 0.4), 0.009, 0x8c8a84, 6, 1);
  };
  if (s.body && !s.box) {
    const hull = s.bed ? skin(s.body.map(bodyRing), 34) : bodywork(s.body);
    P.push({ g: hull });
    G.push({ g: skin(s.cab.map(cabRing), 30) });
    const [z0, z1] = s.roof,
      yAt = (z) => {
        for (let i = 0; i < s.cab.length - 1; i++) {
          const a = s.cab[i],
            b = s.cab[i + 1];
          if (z <= b[0]) {
            const t = (z - a[0]) / (b[0] - a[0]);
            return a.map((v, k) => v + (b[k] - v) * t);
          }
        }
        return s.cab.at(-1);
      };
    P.push({
      g: skin(
        smooth(
          [z0 - 0.06, z0 + 0.05, (z0 + z1) / 2, z1 - 0.05, z1 + 0.07].map((z) => {
            const c = yAt(z);
            return [z, c[2] + 0.018, c[4]];
          }),
          4,
        ).map(([z, w, y]) => [
          [w, y - 0.03, z],
          [w - 0.008, y, z],
          [w - 0.03, y + 0.018, z],
          [w * 0.8, y + 0.032, z],
          [w * 0.4, y + 0.042, z],
          [-w * 0.4, y + 0.042, z],
          [-w * 0.8, y + 0.032, z],
          [-w + 0.03, y + 0.018, z],
          [-w + 0.008, y, z],
          [-w, y - 0.03, z],
        ]),
        34,
      ),
    });
    const a = s.cab[0],
      b = yAt(z0),
      c = yAt(z1),
      d = s.cab.at(-1),
      bp = (z0 + z1) / 2 + 0.02,
      mid = yAt(bp);
    for (const k of [-1, 1]) {
      pillar(k, [a[1], a[3], a[0] - 0.03, a[0] + 0.1], [b[2], b[4], z0 - 0.05, z0 + 0.05]);
      pillar(k, [d[1], d[3], d[0] - 0.34, d[0] - 0.02], [c[2], c[4], z1 - 0.05, z1 + 0.06]);
      strut(T, [k * (mid[1] + 0.006), mid[3], bp], [k * (mid[2] + 0.014), mid[4], bp], 0.03, 0.085, 0x101214);
      box(T, k * (hw - 0.008), 0.6 * s.H - 0.1, bp, 0.012, 0.52, 0.012, 0x111315);
      box(T, k * (hw - 0.03), 0.6 * s.H - 0.1, a[0] + 0.18, 0.03, 0.5, 0.012, 0x111315);
      box(T, k * (hw - 0.008), mid[3] - 0.13, bp - 0.18, 0.035, 0.028, 0.16, 0xa9adae);
      box(T, k * (hw - 0.03), mid[3] - 0.13, bp + 0.62, 0.06, 0.028, 0.16, 0xa9adae);
      box(P, k * (hw + 0.05), a[3] + 0.1, a[0] + 0.42, 0.2, 0.13, 0.11);
      box(T, k * (hw + 0.05), a[3] + 0.1, a[0] + 0.482, 0.17, 0.1, 0.012, 0x8fa0a8);
      box(T, k * (hw - 0.055), 0.235, 0, 0.1, 0.1, s.wb[1] - s.wb[0] - 0.72, 0x17191b);
    }
    const zf = s.body[1][0],
      yb = s.body[2][3];
    eyes(hull, s.body[1][3] - 0.1);
    if (s.bed) back(2.665, 0.97, hw * 0.86, 0.2);
    else tails(hull, s.body.at(-2)[3] - 0.13);
    box(T, 0, yb - 0.17, zf - 0.055, hw * 0.8, 0.15, 0.06, 0x0d0f10);
    for (let i = 0; i < 4; i++) box(T, 0, yb - 0.225 + i * 0.036, zf - 0.088, hw * 0.78, 0.01, 0.012, 0x8b9092);
    box(T, 0, 0.32, zf - 0.02, hw * 1.5, 0.15, 0.13, 0x15171a);
    box(T, 0, 0.34, -zf > hl - 0.2 ? s.body.at(-1)[0] - 0.03 : hl - 0.05, hw * 1.45, 0.17, 0.12, 0x15171a);
    box(T, 0, s.body.at(-1)[2] + 0.26, s.body.at(-1)[0] + 0.012, 0.46, 0.12, 0.02, 0xe8e6dc);
    box(T, 0, 0.42, s.body[0][0] - 0.03, 0.44, 0.11, 0.02, 0xe8e6dc);
    for (const k of [-1, 1]) cyl(T, k * 0.52, 0.24, hl - 0.06, 0.07, 0.16, 0.07, 0x9a9d9f, Math.PI / 2);
    if (s.rails) for (const k of [-1, 1]) box(T, k * 0.62, 1.85, 0.72, 0.035, 0.03, 1.9, 0x26292b);
    if (s.bed) {
      // open at the top, so that somebody can stand or lie in it
      box(T, 0, 0.785, 1.72, 1.66, 0.03, 1.66, 0x202325);
      for (let i = -3; i <= 3; i++) box(T, i * 0.22, 0.803, 1.72, 0.05, 0.012, 1.62, 0x34383b);
      for (const k of [-1, 1]) {
        box(P, k * 0.9, 0.89, 1.74, 0.13, 0.62, 1.76);
        box(T, k * 0.9, 1.205, 1.74, 0.15, 0.025, 1.78, 0x17191b);
        box(T, k * 0.8, 0.83, 1.62, 0.16, 0.1, 0.8, 0x202325);
      }
      box(P, 0, 0.9, 2.6, 1.9, 0.6, 0.09);
      box(T, 0, 1.205, 2.6, 1.9, 0.025, 0.11, 0x17191b);
      box(P, 0, 0.98, 0.88, 1.7, 0.44, 0.07);
    }
    if (s.taxi) {
      box(Lt, 0, 1.57, 0.32, 0.62, 0.16, 0.2, 0xffe28a);
      box(T, 0, 1.49, 0.32, 0.7, 0.03, 0.26, 0x111111);
      for (const k of [-1, 1])
        for (let i = 0; i < 14; i++)
          box(T, k * (hw + 0.002), 0.8 + (i % 2) * 0.055, -0.85 + i * 0.17, 0.012, 0.055, 0.17, 0x151515);
    }
    if (s.police) {
      box(T, 0, 1.49, 0.3, 1.02, 0.04, 0.3, 0x111111);
      box(Lt, -0.28, 1.56, 0.3, 0.46, 0.11, 0.24, 0xff2018);
      box(Lt, 0.28, 1.56, 0.3, 0.46, 0.11, 0.24, 0x2a5cff);
      for (const k of [-1, 1]) box(T, k * (hw - 0.002), 0.7, 0.3, 0.014, 0.44, 2.0, 0x15233c);
    }
  } else if (s.box) {
    P.push(
      {
        g: skin(
          s.box.map((r) => round(bodyRing(r))),
          34,
        ),
      },
      { g: bodywork(s.body) },
    );
    eyes(P.at(-1).g, s.body[1][3] - 0.12, 0.075);
    G.push({ g: skin(s.cab.map(cabRing), 30) });
    for (const k of [-1, 1]) {
      box(P, k * (hw + 0.08), 1.42, -1.62, 0.2, 0.24, 0.12);
      box(T, k * (hw - 0.004), 1.2, -0.35, 0.012, 1.7, 0.012, 0x151719);
      box(T, k * (hw - 0.004), 1.2, 1.0, 0.012, 1.7, 0.012, 0x151719);
      box(G, k * (hw - 0.03), 1.66, -0.95, 0.07, 0.62, 0.72);
      box(T, k * (hw - 0.06), 0.27, 0, 0.12, 0.12, 2.5, 0x17191b);
    }
    back(2.62, 1.25, 0.86, 0.12, 0.44);
    box(T, 0, 0.66, -2.66, 1.0, 0.14, 0.06, 0x0d0f10);
    box(T, 0, 0.36, -2.57, 1.75, 0.18, 0.16, 0x17191b);
    box(T, 0, 0.36, 2.62, 1.8, 0.17, 0.12, 0x17191b);
    box(G, 0, 1.72, 2.62, 1.4, 0.62, 0.05);
    box(T, 0, 1.3, 2.665, 0.014, 1.8, 0.01, 0x111315);
    box(T, 0, 0.62, 2.67, 0.46, 0.12, 0.02, 0xe8e6dc);
    if (s.ambulance) {
      const R = 0xc8302a;
      for (const k of [-1, 1]) {
        box(T, k * (hw + 0.003), 1.02, 0.35, 0.014, 0.2, 4.3, R);
        box(T, k * (hw + 0.003), 1.21, 0.35, 0.012, 0.05, 4.3, 0x20508a);
        for (const a of [0, Math.PI / 3, -Math.PI / 3])
          box(T, k * (hw + 0.004), 1.72, 1.75, 0.014, 0.56, 0.13, 0x20508a, a);
      }
      box(T, 0, 2.36, -1.0, 1.5, 0.05, 0.4, 0x15181a);
      box(Lt, -0.42, 2.45, -1.0, 0.62, 0.15, 0.3, 0x2a5cff);
      box(Lt, 0.42, 2.45, -1.0, 0.62, 0.15, 0.3, 0x2a5cff);
      box(T, 0, 1.03, 2.668, 1.9, 0.18, 0.014, R);
    }
  } else if (s.tow) {
    // a cab, and a flat bed that can hold a car
    P.push({
      g: skin(
        [
          [-4.08, 0.98, 0.5, 1.2],
          [-4.0, 1.08, 0.45, 1.9],
          [-3.6, 1.11, 0.42, 2.34],
          [-2.3, 1.11, 0.42, 2.4],
          [-2.2, 1.07, 0.46, 2.34],
        ].map(bodyRing),
        34,
      ),
    });
    box(G, 0, 1.66, -4.02, 1.8, 0.6, 0.06, undefined, 0.114);
    for (const k of [-1, 1]) {
      box(G, k * 1.1, 1.74, -3.2, 0.05, 0.6, 0.86);
      box(T, k * 1.29, 1.74, -3.68, 0.12, 0.46, 0.2, 0x15181a);
      box(T, k * 0.5, 0.62, 1.0, 0.16, 0.24, 6.0, 0x222527);
      box(T, k * 1.13, 0.9, 1.15, 0.05, 0.16, 5.7, 0x9a9fa2);
      box(T, k * 1.14, 0.72, 0.3, 0.04, 0.3, 2.0, 0x3a3e40);
      box(T, k * 1.13, 1.06, 1.15, 0.05, 0.03, 5.7, 0xe0a020);
    }
    box(T, 0, 0.94, 1.15, 2.26, 0.08, 5.75, 0x53585b);
    for (let i = 0; i < 12; i++) box(T, 0, 0.985, -1.5 + i * 0.47, 2.1, 0.012, 0.05, 0x2f3335);
    box(T, 0, 1.32, -1.78, 2.2, 0.75, 0.08, 0x3a3e40);
    cyl(T, 0, 1.12, -1.52, 0.26, 0.62, 0.26, 0x8d8f90, 0, 0, Math.PI / 2);
    box(T, 0, 0.8, 4.06, 2.2, 0.2, 0.1, 0x2a2d2f, 0.5);
    box(T, 0, 2.42, -3.0, 1.2, 0.05, 0.26, 0x15181a);
    box(Lt, -0.36, 2.5, -3.0, 0.36, 0.12, 0.22, 0xffa01c);
    box(Lt, 0.36, 2.5, -3.0, 0.36, 0.12, 0.22, 0xffa01c);
    front(-4.07, 0.78, 0.8);
    back(4.06, 0.62, 0.95, 0.24, 0.14);
    box(T, 0, 0.52, -4.06, 2.15, 0.24, 0.16, 0x17191b);
    box(T, 0, 1.02, -4.08, 1.2, 0.24, 0.06, 0x0d0f10);
  } else if (s.bus) {
    const st = [
      [-5.28, 1.1, 0.36, 2.9],
      [-5.2, 1.22, 0.32, 2.99],
      [-4.9, 1.25, 0.3, 3.02],
      [4.9, 1.25, 0.3, 3.02],
      [5.2, 1.22, 0.32, 2.98],
      [5.28, 1.12, 0.36, 2.88],
    ];
    P.push({ g: skin(st.map(bodyRing), 34) });
    for (const k of [-1, 1]) {
      box(G, k * 1.236, 1.92, 0.1, 0.05, 1.02, 9.6);
      for (let i = 0; i < 8; i++) box(T, k * 1.25, 1.92, -4.1 + i * 1.2, 0.045, 1.04, 0.07, 0x15181a);
      box(T, k * 1.24, 0.42, 0, 0.05, 0.16, 9.8, 0x202427);
      box(T, k * 1.252, 1.16, 0, 0.02, 0.1, 10, 0xf2f0e6);
      box(T, k * 1.42, 2.1, -5.05, 0.12, 0.42, 0.2, 0x15181a);
    }
    for (const z of [-4.2, 0.2]) {
      box(G, 1.255, 1.42, z, 0.03, 2.0, 1.15);
      box(T, 1.265, 1.42, z, 0.03, 2.0, 0.05, 0x15181a);
    }
    box(G, 0, 1.82, -5.235, 2.1, 1.35, 0.12);
    box(G, 0, 2.0, 5.255, 1.9, 0.9, 0.08);
    box(Lt, 0, 2.74, -5.285, 1.5, 0.24, 0.04, 0xffa63a);
    box(P, 0, 3.08, 1, 1.9, 0.14, 3.6);
    front(-5.27, 0.72, 0.86, 0.34);
    back(5.27, 0.95, 1.0, 0.16, 0.5);
    box(T, 0, 0.42, -5.25, 2.2, 0.2, 0.14, 0x17191b);
    box(T, 0, 0.42, 5.25, 2.2, 0.2, 0.14, 0x17191b);
  } else if (s.tram) {
    // an old one: red below, cream above, the same at both ends
    const CREAM = 0xeadfc4,
      WOOD = 0x7a4a26,
      ends = (a, b) => [
        [-7.08, 0.86, a + 0.06, b - 0.05],
        [-6.95, 1.02, a, b],
        [-6.5, 1.18, a, b],
        [-5.8, 1.22, a, b],
        [5.8, 1.22, a, b],
        [6.5, 1.18, a, b],
        [6.95, 1.02, a, b],
        [7.08, 0.86, a + 0.06, b - 0.05],
      ];
    P.push({ g: skin(ends(0.42, 1.52).map(bodyRing), 34) });
    T.push({
      g: skin(
        ends(2.6, 3.12).map(([z, w, a, b]) => bodyRing([z, w + 0.05, a, b])),
        34,
      ),
      c: CREAM,
    });
    box(T, 0, 3.18, 0, 1.35, 0.24, 10.4, CREAM);
    for (let i = 0; i < 9; i++)
      for (const k of [-1, 1]) box(T, k * 0.685, 3.19, -4.6 + i * 1.15, 0.02, 0.13, 0.7, 0x2a3338);
    for (const k of [-1, 1]) {
      box(G, k * 1.17, 2.06, 0, 0.05, 1.12, 11.8);
      for (let i = 0; i <= 10; i++) box(T, k * 1.185, 2.06, -5.9 + i * 1.18, 0.07, 1.14, 0.11, CREAM);
      box(T, k * 1.21, 1.53, 0, 0.05, 0.07, 12.6, WOOD);
      box(T, k * 1.225, 1.18, 0, 0.012, 0.05, 11.4, 0xe2b04a);
      box(T, k * 1.225, 0.66, 0, 0.012, 0.05, 11.4, 0xe2b04a);
      box(T, k * 1.0, 0.4, 0, 0.06, 0.34, 8.2, 0x24282a);
      box(T, k * 1.2, 2.56, 0, 0.05, 0.12, 12.4, WOOD);
      for (const z of [-5.4, 0, 5.4]) {
        box(G, k * 1.205, 1.55, z, 0.05, 1.9, 1.02);
        for (const e of [-0.53, 0, 0.53]) box(T, k * 1.225, 1.55, z + e, 0.05, 1.96, 0.06, WOOD);
        box(T, k * 1.16, 0.52, z, 0.34, 0.05, 1.0, 0x55595c);
      }
      box(G, 0, 2.06, k * 6.93, 1.62, 1.08, 0.05);
      for (const e of [-0.86, -0.28, 0.28, 0.86]) box(T, e, 2.06, k * 6.95, 0.09, 1.12, 0.09, CREAM);
      box(T, 0, 1.53, k * 7.0, 1.9, 0.07, 0.1, WOOD);
      Lt.push({ g: LAMP, m: M(0, 1.16, k * 7.1, 0.34, 0.34, 0.12), c: 0xfff1cc });
      cyl(T, 0, 1.16, k * 7.06, 0.42, 0.1, 0.42, 0xd9b04a, Math.PI / 2);
      for (const e of [-0.62, 0.62]) Lt.push({ g: LAMP, m: M(e, 0.8, k * 7.05, 0.16, 0.16, 0.08), c: 0xe01b14 });
      box(Lt, 0, 2.86, k * 7.13, 1.05, 0.24, 0.05, 0xffc27a);
      box(T, 0, 0.46, k * 7.14, 1.6, 0.14, 0.24, 0x24282a);
      box(T, 0, 0.3, k * 6.75, 1.7, 0.08, 0.5, 0x24282a);
    }
    // The bow that takes the current from the wire.
    box(T, 0, 3.36, 0, 0.9, 0.06, 0.9, 0x33383b);
    for (const k of [-1, 1]) {
      box(T, k * 0.36, 3.92, 0.36, 0.035, 1.25, 0.035, 0x33383b, 0.62);
      box(T, k * 0.36, 4.92, 0.36, 0.03, 1.25, 0.03, 0x33383b, -0.62);
    }
    box(T, 0, 5.42, 0, 1.2, 0.05, 0.16, 0xb87a3a);
  } else if (s.truck) {
    P.push({
      g: skin(
        [
          [-3.68, 0.98, 0.5, 1.3],
          [-3.6, 1.08, 0.45, 2.0],
          [-3.2, 1.1, 0.42, 2.42],
          [-2.0, 1.1, 0.42, 2.46],
          [-1.9, 1.06, 0.46, 2.4],
        ].map(bodyRing),
        34,
      ),
    });
    box(G, 0, 1.72, -3.625, 1.8, 0.62, 0.05, undefined, 0.114);
    for (const k of [-1, 1]) {
      box(G, k * 1.09, 1.8, -2.85, 0.05, 0.62, 0.85);
      box(T, k * 1.28, 1.8, -3.3, 0.12, 0.5, 0.2, 0x15181a);
      box(T, k * 0.55, 0.62, 0.9, 0.16, 0.22, 5.4, 0x222527);
      box(T, k * 1.12, 0.72, 0.5, 0.04, 0.34, 2.2, 0x3a3e40);
    }
    if (open) {
      const W = 0xe9e7e0,
        I = 0x9b8260;
      box(T, 0, 0.775, 0.98, 2.3, 0.06, 5.3, 0x5b4a36);
      box(T, 0, 3.165, 0.98, 2.3, 0.06, 5.3, W);
      box(T, 0, 1.97, -1.64, 2.3, 2.45, 0.06, W);
      for (const k of [-1, 1]) {
        box(T, k * 1.125, 1.97, 0.98, 0.05, 2.45, 5.3, W);
        box(T, k * 1.12, 1.97, 3.6, 0.06, 2.45, 0.06, W);
        for (let i = 0; i < 5; i++) box(T, k * 1.085, 1.05 + i * 0.44, 0.98, 0.03, 0.425, 5.16, i % 2 ? I : 0x8a7150);
        for (let i = 0; i < 4; i++) box(T, k * 1.06, 1.97, -1.2 + i * 1.45, 0.03, 2.3, 0.07, 0x5d6265);
      }
      box(T, 0, 1.97, -1.6, 2.1, 2.3, 0.02, 0x8a7150);
      for (let i = 0; i < 9; i++) box(T, -0.92 + i * 0.23, 0.807, 0.98, 0.012, 0.012, 5.2, 0x33281c);
      // Cargo at the front end: boxes the driver has never asked about.
      box(T, -0.62, 1.18, -1.12, 0.84, 0.74, 0.8, 0xb58c58);
      box(T, -0.62, 1.552, -1.12, 0.12, 0.012, 0.81, 0xd8c79a);
      box(T, 0.42, 1.08, -1.1, 0.98, 0.54, 0.84, 0xa67d4a);
      box(T, 0.38, 1.62, -1.14, 0.66, 0.52, 0.62, 0xc09a66);
      box(T, 0.38, 1.62, -0.825, 0.3, 0.2, 0.012, 0xf2efe4);
      box(T, -0.6, 1.8, -1.2, 0.5, 0.48, 0.5, 0x4f6a72);
    } else box(T, 0, 1.97, 0.98, 2.3, 2.45, 5.3, 0xe9e7e0);
    box(T, 0, 0.78, 0.98, 2.32, 0.08, 5.32, 0x777b7d);
    box(T, 0, 3.2, 0.98, 2.32, 0.05, 5.32, 0x9a9d9f);
    if (!open) box(T, 0, 1.97, 3.64, 0.02, 2.3, 0.02, 0x444444);
    front(-3.67, 0.8, 0.78);
    back(3.64, 0.62, 0.9, 0.3, 0.14);
    box(T, 0, 0.55, -3.66, 2.1, 0.24, 0.14, 0x17191b);
    box(T, 0, 1.1, -3.68, 1.2, 0.24, 0.06, 0x0d0f10);
  } else if (s.tank) {
    // drawn from films: every line is a little too friendly
    const D = 0x23261f,
      C = 0x34382c;
    P.push({
      g: skin(
        [
          [-3.02, 1.02, 0.72, 1.02],
          [-2.5, 1.12, 0.45, 1.3],
          [-1.6, 1.14, 0.42, 1.42],
          [2.5, 1.14, 0.42, 1.42],
          [3.0, 1.08, 0.62, 1.3],
        ].map(bodyRing),
        34,
      ),
    });
    for (const k of [-1, 1]) {
      box(P, k * 1.3, 1.13, 0.05, 0.62, 0.09, 5.9);
      box(T, k * 1.3, 0.99, 0, 0.54, 0.1, 4.9, D);
      box(T, k * 1.3, 0.06, 0, 0.54, 0.11, 4.4, D);
      box(T, k * 1.3, 0.52, -2.58, 0.54, 1.08, 0.1, D, -0.62);
      box(T, k * 1.3, 0.52, 2.58, 0.54, 1.08, 0.1, D, 0.62);
      box(P, k * 1.585, 0.98, 0, 0.03, 0.36, 5.2);
      for (let i = 0; i < 15; i++) {
        box(T, k * 1.3, 0.015, -2.1 + i * 0.3, 0.58, 0.05, 0.12, C);
        box(T, k * 1.3, 1.05, -2.1 + i * 0.3, 0.58, 0.04, 0.12, C);
      }
      box(T, k * 1.0, 1.3, 2.2, 0.5, 0.3, 1.0, 0x4a4f3b);
      cyl(T, k * 0.75, 1.0, 3.05, 0.16, 0.4, 0.16, D, Math.PI / 2);
    }
    cyl(P, 0, 1.8, 0.15, 2.15, 0.72, 2.15);
    cyl(P, 0, 2.19, 0.35, 0.86, 0.14, 0.86);
    box(P, 0, 1.8, -0.8, 1.1, 0.56, 0.7);
    cyl(T, 0, 1.8, -2.55, 0.19, 3.1, 0.19, C, Math.PI / 2);
    cyl(T, 0, 1.8, -4.05, 0.28, 0.34, 0.28, D, Math.PI / 2);
    cyl(T, 0, 1.8, -1.28, 0.34, 0.5, 0.34, C, Math.PI / 2);
    cyl(T, 0.62, 2.75, 0.75, 0.025, 1.3, 0.025, D);
    box(G, 0.34, 2.27, -0.12, 0.26, 0.12, 0.1);
    box(G, -0.34, 2.27, -0.12, 0.26, 0.12, 0.1);
    for (const k of [-1, 1]) box(T, k * 1.1, 1.62, 0.35, 0.02, 0.34, 0.34, 0x8f7bff);
    front(-3.0, 1.05, 0.72, 0.3);
    back(3.0, 1.12, 0.8, 0.2);
  } else if (s.fire) {
    P.push({
      g: skin(
        [
          [-4.08, 1.05, 0.45, 2.4],
          [-3.98, 1.17, 0.4, 2.7],
          [-3.6, 1.2, 0.38, 2.8],
          [-1.3, 1.2, 0.38, 2.8],
          [-1.2, 1.16, 0.42, 2.75],
        ].map(bodyRing),
        34,
      ),
    });
    box(P, 0, 1.5, 1.45, 2.36, 2.2, 5.2);
    box(G, 0, 2.0, -4.02, 2.0, 0.85, 0.12);
    for (const k of [-1, 1]) {
      box(G, k * 1.19, 2.0, -3.2, 0.05, 0.7, 0.95);
      box(G, k * 1.19, 2.0, -1.95, 0.05, 0.7, 0.95);
      box(T, k * 1.19, 1.2, 0, 0.03, 0.1, 8, 0xf2efe4);
      for (let i = 0; i < 4; i++) box(T, k * 1.185, 1.75, -0.55 + i * 1.25, 0.03, 1.0, 1.1, 0xb9bdbf);
      box(T, k * 0.34, 2.86, 1.2, 0.08, 0.1, 5.6, 0xc9cccd);
    }
    for (let i = 0; i < 11; i++) box(T, 0, 2.86, -1.4 + i * 0.52, 0.62, 0.05, 0.06, 0xc9cccd);
    box(T, 0, 2.86, -3.2, 1.8, 0.05, 0.4, 0x111111);
    box(Lt, -0.5, 2.95, -3.2, 0.8, 0.15, 0.3, 0xff2018);
    box(Lt, 0.5, 2.95, -3.2, 0.8, 0.15, 0.3, 0x2a5cff);
    front(-4.07, 0.82, 0.85);
    back(4.06, 0.9, 0.95, 0.22, 0.4);
    box(T, 0, 0.52, -4.1, 2.35, 0.3, 0.2, 0xd8dadb);
  }
  wheels(s.wr, hw, s.wb, s.truck || s.bus || s.tram || s.fire || s.tow ? 0.32 : 0.23);
  return {
    paint: merge(P),
    glass: merge(G.length ? G : [{ g: BOX, m: M(0, -9, 0, 0.01, 0.01, 0.01) }]),
    trim: merge(T),
    light: merge(Lt),
  };
}

// ---------- Bicycles ----------
// Faces -z like a car, with its wheels on the ground. Moving pieces are apart: front turns about the head tube (z -.40), wheel and crank about their own axles.
export function bikeGeometry() {
  const tube = (a, b, r, c) => {
      const u = new THREE.Vector3(...a),
        v = new THREE.Vector3(...b),
        q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.clone().sub(u).normalize());
      return {
        g: TUBE,
        m: new THREE.Matrix4().compose(
          u.clone().add(v).multiplyScalar(0.5),
          q,
          new THREE.Vector3(r * 2, u.distanceTo(v), r * 2),
        ),
        c,
      };
    },
    TUBE = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  const box = (x, y, z, a, b, d, c, rx = 0) => ({ g: BOX, m: M(x, y, z, a, b, d, rx), c }),
    D = 0x17191b,
    S = 0xb9bdc0,
    BB = [0, 0.28, 0.06],
    seat = [0, 0.76, 0.19],
    head = [0, 0.8, -0.385],
    low = [0, 0.62, -0.405];
  const paint = [
    tube(seat, head, 0.019),
    tube(low, BB, 0.022),
    tube(seat, BB, 0.019),
    tube([0, 0.84, -0.38], [0, 0.58, -0.41], 0.024),
  ];
  for (const k of [-0.055, 0.055])
    paint.push(tube([k * 0.4, 0.28, 0.08], [k, 0.34, 0.5], 0.011), tube([0, 0.75, 0.2], [k, 0.34, 0.5], 0.01));
  const trim = [
    tube(seat, [0, 0.88, 0.225], 0.014, S),
    box(0, 0.905, 0.25, 0.13, 0.05, 0.24, D),
    box(0, 0.905, 0.12, 0.05, 0.04, 0.12, D),
    box(0, 0.3, 0.28, 0.012, 0.04, 0.46, D),
    box(0, 0.74, 0.52, 0.13, 0.015, 0.34, S),
    tube([0.05, 0.34, 0.5], [0.05, 0.73, 0.6], 0.006, S),
    tube([-0.05, 0.34, 0.5], [-0.05, 0.73, 0.6], 0.006, S),
    box(0, 0.66, 0.7, 0.05, 0.05, 0.02, 0xd02018),
  ];
  const front = [
    tube([0, 0.9, 0.015], [0, 0.6, -0.01], 0.013, S),
    box(0, 0.6, -0.02, 0.12, 0.03, 0.05, S),
    tube([-0.29, 1.02, 0.1], [-0.13, 1.03, 0.02], 0.013, S),
    tube([0.29, 1.02, 0.1], [0.13, 1.03, 0.02], 0.013, S),
    tube([-0.14, 1.03, 0.02], [0.14, 1.03, 0.02], 0.013, S),
    tube([0, 1.03, 0.02], [0, 0.88, 0.015], 0.014, S),
    tube([-0.31, 1.02, 0.14], [-0.27, 1.02, 0.05], 0.019, D),
    tube([0.31, 1.02, 0.14], [0.27, 1.02, 0.05], 0.019, D),
    { g: SPH, m: M(-0.17, 1.055, 0.02, 0.055, 0.045, 0.055), c: 0xe0c060 },
  ];
  for (const k of [-0.05, 0.05]) front.push(tube([k, 0.6, -0.02], [k, 0.34, -0.15], 0.012, S));
  // A basket, with a loaf in it. Everybody here has one.
  for (const [x, z, a, d] of [
    [0, -0.3, 0.34, 0.012],
    [0, -0.06, 0.34, 0.012],
    [-0.17, -0.18, 0.012, 0.25],
    [0.17, -0.18, 0.012, 0.25],
  ])
    for (let i = 0; i < 4; i++) front.push(box(x, 0.84 + i * 0.055, z, a, 0.022, d, 0x9a7038));
  front.push(
    box(0, 0.82, -0.18, 0.33, 0.015, 0.24, 0x7d5a2c),
    box(0.03, 0.93, -0.18, 0.09, 0.09, 0.3, 0xc98d45, 0.25),
    box(0, 0.84, -0.315, 0.09, 0.07, 0.03, 0xfff4dc),
  );
  const wheel = [
    { g: new THREE.TorusGeometry(0.315, 0.024, 8, 28), m: M(0, 0, 0, 1, 1, 1, 0, Math.PI / 2), c: D },
    { g: new THREE.TorusGeometry(0.292, 0.009, 6, 28), m: M(0, 0, 0, 1, 1, 1, 0, Math.PI / 2), c: S },
    { g: CYL, m: M(0, 0, 0, 0.05, 0.11, 0.05, 0, 0, Math.PI / 2), c: S },
  ];
  for (let i = 0; i < 8; i++) wheel.push({ g: BOX, m: M(0, 0, 0, 0.004, 0.58, 0.004, (i * Math.PI) / 8), c: S });
  const crank = [{ g: CYL, m: M(0.05, 0, 0, 0.17, 0.012, 0.17, 0, 0, Math.PI / 2), c: S }];
  for (const k of [-1, 1])
    crank.push(
      box(k * 0.075, -k * 0.0825, 0, 0.018, 0.17, 0.026, S),
      box(k * 0.13, -k * 0.165, 0, 0.1, 0.022, 0.07, D),
    );
  return { paint: merge(paint), trim: merge(trim), front: merge(front), wheel: merge(wheel), crank: merge(crank) };
}
// The whole bike in one piece, for the racks: paint, and everything else.
export function rackBike() {
  const G = bikeGeometry(),
    at = (x, y, z) => M(x, y, z);
  const one = (list) => {
    const L = list.map(({ g, m }) => {
        const q = g.clone();
        q.applyMatrix4(m);
        return q;
      }),
      n = L.reduce((s, g) => s + g.attributes.position.count, 0),
      out = new THREE.BufferGeometry();
    for (const [k, w] of [
      ['position', 3],
      ['normal', 3],
      ['uv', 2],
      ['color', 3],
    ]) {
      const a = new Float32Array(n * w);
      let o = 0;
      for (const g of L) {
        a.set(g.attributes[k].array, o);
        o += g.attributes[k].array.length;
      }
      out.setAttribute(k, new THREE.BufferAttribute(a, w));
    }
    return out;
  };
  return {
    paint: G.paint,
    trim: one([
      { g: G.trim, m: at(0, 0, 0) },
      { g: G.front, m: at(0, 0, -0.4) },
      { g: G.wheel, m: at(0, 0.34, 0.5) },
      { g: G.wheel, m: at(0, 0.34, -0.55) },
      { g: G.crank, m: at(0, 0.28, 0.06) },
    ]),
  };
}

// ---------- Foliage ----------
export function foliage(cards, size, seed, flat = 1) {
  // leaf cards on a sphere, shaded like a volume
  let a = seed;
  const r = () => {
      a = (a * 16807) % 2147483647;
      return a / 2147483647;
    },
    L = [];
  for (let i = 0; i < cards; i++) {
    const y = 1 - (2 * (i + 0.5)) / cards,
      q = Math.sqrt(1 - y * y),
      t = i * 2.39996,
      d = new THREE.Vector3(Math.cos(t) * q, y, Math.sin(t) * q),
      k =
        cards > 20
          ? (0.14 + 0.3 * Math.sqrt(r())) *
            (1 + 0.42 * Math.sin(d.x * 4.1 + seed) * Math.sin(d.y * 3.7 + 1) + 0.3 * Math.sin(d.z * 6.3 + d.x * 2))
          : 0.27 + r() * 0.16;
    const g = new THREE.PlaneGeometry(size * (0.8 + r() * 0.45), size * (0.8 + r() * 0.45));
    g.lookAt(d.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.1)));
    g.translate(d.x * k, d.y * k * flat, d.z * k);
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let j = 0; j < p.count; j++) {
      const v = new THREE.Vector3(p.getX(j), p.getY(j) + 0.12, p.getZ(j)).normalize();
      n.setXYZ(j, v.x, v.y, v.z);
    }
    L.push({ g });
  }
  // Mixed, so that the first few cards alone already make a whole crown.
  return merge(L.map((_, i) => L[(i * 37) % cards]));
}
export function pineLayer(seed) {
  let a = seed;
  const r = () => {
      a = (a * 16807) % 2147483647;
      return a / 2147483647;
    },
    L = [];
  for (let i = 0; i < 17; i++) {
    const t = i * 2.39996,
      lvl = i / 17,
      g = new THREE.PlaneGeometry(0.42, 0.62);
    g.rotateX(-1.0 - r() * 0.3);
    g.translate(0, 0.38 - lvl * 0.72, 0.1 + lvl * 0.25);
    g.rotateY(t);
    const p = g.attributes.position,
      n = g.attributes.normal;
    for (let j = 0; j < p.count; j++) {
      const v = new THREE.Vector3(p.getX(j), 0.32, p.getZ(j)).normalize();
      n.setXYZ(j, v.x, v.y, v.z);
    }
    L.push({ g });
  }
  return merge(L);
}
export const pane = () => new THREE.PlaneGeometry(1, 1);
export function prism() {
  // gable roof, ridge along x, unit size, centred
  const p = [
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, 0.5, 0],
      [-0.5, 0.5, 0],
      [0.5, -0.5, -0.5],
      [-0.5, -0.5, -0.5],
    ],
    t = [0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2, 5, 0, 3, 1, 4, 2, 0, 5, 4, 0, 4, 1],
    g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      t.flatMap((i) => p[i]),
      3,
    ),
  );
  g.setAttribute(
    'uv',
    new THREE.Float32BufferAttribute(
      t.flatMap((i) => [p[i][0] + 0.5, p[i][2] + 0.5]),
      2,
    ),
  );
  g.computeVertexNormals();
  return g;
}

// ---------- People ----------
// Residents share a humanoid skeleton (see poses.js) with alien heads, hands and tails.
export function peopleGeometry() {
  const g = {};
  g.torso = limb(
    [
      [-0.01, 0.148, 0.1],
      [0.07, 0.14, 0.098, 0.004],
      [0.17, 0.132, 0.095, 0.006],
      [0.28, 0.15, 0.108, 0.01],
      [0.37, 0.172, 0.112, 0.008],
      [0.43, 0.184, 0.1],
      [0.475, 0.17, 0.084, -0.004],
      [0.505, 0.11, 0.066, -0.006],
      [0.53, 0.058, 0.056, -0.004],
    ],
    14,
  );
  g.torsoF = limb(
    [
      [-0.01, 0.156, 0.105],
      [0.06, 0.14, 0.098, 0.004],
      [0.16, 0.112, 0.086, 0.004],
      [0.26, 0.128, 0.104, 0.016],
      [0.33, 0.146, 0.124, 0.026],
      [0.4, 0.16, 0.104, 0.01],
      [0.455, 0.152, 0.08, -0.004],
      [0.495, 0.1, 0.062, -0.006],
      [0.525, 0.05, 0.05, -0.004],
    ],
    14,
  );
  g.pelvis = limb(
    [
      [-0.13, 0.05, 0.06],
      [-0.1, 0.135, 0.102],
      [-0.04, 0.158, 0.112, -0.004],
      [0.03, 0.154, 0.108],
      [0.06, 0.149, 0.102],
    ],
    14,
  );
  // Three head shapes. Vertex colours carry the shading and markings; the instance colour carries the skin tone.
  const PALE = 0xffffff,
    DARK = 0x8f9a98,
    lim = (r, seg = 18) => limb(r, seg),
    mark = (x, y, z, a, b, c) => ({ g: SPH, m: M(x, y, z, a, b, c), c: DARK });
  const tone = (q, f) => {
      const p = q.attributes.position,
        c = q.attributes.color;
      for (let k = 0; k < p.count; k++) {
        const v = f(p.getX(k), p.getY(k), p.getZ(k));
        c.setXYZ(k, c.getX(k) * v, c.getY(k) * v, c.getZ(k) * v);
      }
      return q;
    },
    shade = (x, y, z) => 0.62 + 0.38 * Math.min(1, Math.max(0, (z + 0.09) / 0.15));
  g.head0 = tone(
    merge([
      {
        g: lim([
          [-0.05, 0.042, 0.044, -0.004],
          [0.05, 0.036, 0.04, -0.002],
          [0.072, 0.03, 0.04, 0.014],
          [0.088, 0.034, 0.05, 0.024],
          [0.115, 0.055, 0.07, 0.018],
          [0.15, 0.08, 0.092, 0.01],
          [0.2, 0.104, 0.11],
          [0.25, 0.117, 0.122, -0.012],
          [0.3, 0.111, 0.118, -0.02],
          [0.34, 0.083, 0.092, -0.024],
          [0.365, 0.045, 0.05, -0.026],
          [0.372, 0.01, 0.01, -0.026],
        ]),
        c: PALE,
      },
      mark(0, 0.345, -0.05, 0.09, 0.05, 0.12),
      mark(0.095, 0.27, -0.06, 0.05, 0.07, 0.08),
      mark(-0.095, 0.27, -0.06, 0.05, 0.07, 0.08),
      mark(0.05, 0.335, 0.02, 0.03, 0.03, 0.04),
      mark(-0.04, 0.345, 0.03, 0.025, 0.02, 0.03),
    ]),
    shade,
  );
  g.head1 = tone(
    merge([
      {
        g: lim([
          [-0.05, 0.05, 0.05, -0.004],
          [0.045, 0.046, 0.048],
          [0.072, 0.072, 0.07, 0.01],
          [0.11, 0.112, 0.096, 0.012],
          [0.155, 0.13, 0.108, 0.006],
          [0.2, 0.128, 0.108],
          [0.245, 0.108, 0.096, -0.004],
          [0.28, 0.068, 0.066, -0.008],
          [0.295, 0.01, 0.01, -0.008],
        ]),
        c: PALE,
      },
      mark(0, 0.262, -0.05, 0.12, 0.05, 0.1),
      mark(0.11, 0.17, -0.05, 0.05, 0.09, 0.06),
      mark(-0.11, 0.17, -0.05, 0.05, 0.09, 0.06),
      mark(0, 0.09, 0.085, 0.07, 0.03, 0.03),
    ]),
    shade,
  );
  g.head2 = tone(
    merge([
      {
        g: lim([
          [-0.05, 0.04, 0.044, -0.004],
          [0.05, 0.034, 0.04, -0.002],
          [0.075, 0.036, 0.05, 0.018],
          [0.1, 0.052, 0.074, 0.018],
          [0.15, 0.07, 0.096, 0.006],
          [0.2, 0.08, 0.118, -0.016],
          [0.25, 0.08, 0.138, -0.05],
          [0.3, 0.068, 0.13, -0.088],
          [0.335, 0.044, 0.092, -0.122],
          [0.35, 0.012, 0.03, -0.14],
        ]),
        c: PALE,
      },
      mark(0, 0.325, -0.09, 0.06, 0.05, 0.16),
      mark(0.066, 0.25, -0.1, 0.04, 0.05, 0.12),
      mark(-0.066, 0.25, -0.1, 0.04, 0.05, 0.12),
    ]),
    shade,
  );
  // Eyes: white is tinted by the instance colour, dark stays dark.
  const INK = 0x07090d,
    eye = (x, y, z, w, h, d, rz, slit) => [
      { g: SPH, m: M(x, y, z, w, h, d, 0, x * 2.2, rz), c: 0xffffff },
      {
        g: SPH,
        m: M(x * 1.02, y, z + d * 0.24, w * (slit ? 0.3 : 0.8), h * (slit ? 0.86 : 0.8), d * 0.72, 0, x * 2.2, rz),
        c: INK,
      },
      { g: SPH, m: M(x * 1.02 + w * 0.14, y + h * 0.2, z + d * 0.56, w * 0.13, h * 0.15, d * 0.16), c: 0xffffff },
    ],
    lip = (y, z, w, h) => [{ g: SPH, m: M(0, y, z, w, h, 0.012), c: 0x3a2030 }];
  g.face0 = merge([
    ...eye(0.05, 0.205, 0.082, 0.074, 0.05, 0.048, 0.42),
    ...eye(-0.05, 0.205, 0.082, 0.074, 0.05, 0.048, -0.42),
    ...lip(0.112, 0.086, 0.03, 0.006),
    { g: SPH, m: M(0.008, 0.142, 0.099, 0.005, 0.01, 0.006), c: INK },
    { g: SPH, m: M(-0.008, 0.142, 0.099, 0.005, 0.01, 0.006), c: INK },
  ]);
  g.face1 = merge([
    ...eye(0.062, 0.262, 0.052, 0.072, 0.072, 0.068, 0, true),
    ...eye(-0.062, 0.262, 0.052, 0.072, 0.072, 0.068, 0, true),
    ...lip(0.12, 0.108, 0.12, 0.008),
    { g: SPH, m: M(0.012, 0.168, 0.112, 0.007, 0.006, 0.006), c: INK },
    { g: SPH, m: M(-0.012, 0.168, 0.112, 0.007, 0.006, 0.006), c: INK },
  ]);
  g.face2 = merge([
    ...eye(0, 0.2, 0.086, 0.082, 0.076, 0.05, 0, true),
    ...eye(0.052, 0.158, 0.07, 0.03, 0.028, 0.024, 0),
    ...eye(-0.052, 0.158, 0.07, 0.03, 0.028, 0.024, 0),
    ...lip(0.108, 0.09, 0.024, 0.01),
  ]);
  // Head growths, in the accent colour.
  const pair = (f) => merge([1, -1].flatMap(f));
  g.antennae = pair((k) => [
    {
      g: limb(
        [
          [0.27, 0.012, 0.012, 0, k * 0.045],
          [0.36, 0.008, 0.008, 0.008, k * 0.07],
          [0.43, 0.007, 0.007, 0.03, k * 0.092],
          [0.475, 0.006, 0.006, 0.058, k * 0.1],
        ],
        6,
      ),
    },
    { g: SPH, m: M(k * 0.101, 0.485, 0.068, 0.036, 0.036, 0.036) },
  ]);
  g.crest = merge(
    [0.0, 0.07, 0.14].map((o, i) => ({
      g: limb(
        [
          [0.2, 0.013, 0.04, -0.03 - o],
          [0.31 - i * 0.03, 0.012, 0.05, -0.05 - o],
          [0.42 - i * 0.06, 0.006, 0.026, -0.08 - o],
          [0.46 - i * 0.07, 0.002, 0.006, -0.1 - o],
        ],
        8,
      ),
    })),
  );
  g.tendrils = merge(
    [-2, -1, 0, 1, 2].map((i) => ({
      g: limb(
        [
          [0.29, 0.02, 0.02, -0.07, i * 0.022],
          [0.22, 0.024, 0.024, -0.125, i * 0.036],
          [0.08, 0.021, 0.021, -0.128, i * 0.044],
          [-0.04 - (i & 1) * 0.05, 0.015, 0.015, -0.118, i * 0.047],
          [-0.13 - (i & 1) * 0.05, 0.006, 0.006, -0.108, i * 0.05],
        ],
        7,
      ),
    })),
  );
  g.frill = pair((k) => [
    {
      g: limb(
        [
          [0.1, 0.008, 0.018, -0.01, k * 0.075],
          [0.17, 0.012, 0.05, -0.03, k * 0.125],
          [0.25, 0.01, 0.054, -0.05, k * 0.165],
          [0.32, 0.006, 0.028, -0.06, k * 0.185],
          [0.35, 0.002, 0.006, -0.065, k * 0.19],
        ],
        8,
      ),
    },
  ]);
  g.hat = merge([
    {
      g: limb(
        [
          [0.245, 0.122, 0.13, -0.01],
          [0.29, 0.12, 0.128, -0.014],
          [0.335, 0.1, 0.108, -0.02],
          [0.372, 0.058, 0.066, -0.022],
          [0.384, 0.01, 0.01, -0.022],
        ],
        14,
      ),
    },
    { g: CYL, m: M(0, 0.256, 0.1, 0.2, 0.01, 0.22) },
  ]);
  g.tail = limb(
    [
      [0.0, 0.046, 0.046, -0.07],
      [-0.1, 0.044, 0.044, -0.125],
      [-0.24, 0.036, 0.036, -0.185],
      [-0.38, 0.027, 0.027, -0.25],
      [-0.49, 0.019, 0.019, -0.345],
      [-0.55, 0.011, 0.011, -0.45],
      [-0.555, 0.004, 0.004, -0.5],
    ],
    8,
  );
  g.uarm = limb(
    [
      [0.032, 0.018],
      [0.018, 0.046],
      [-0.02, 0.056],
      [-0.1, 0.05],
      [-0.2, 0.042],
      [-0.27, 0.039],
      [-0.29, 0.034],
      [-0.3, 0.01],
    ],
    9,
  );
  g.farm = limb(
    [
      [0.02, 0.02],
      [0.0, 0.038],
      [-0.05, 0.042],
      [-0.14, 0.036],
      [-0.23, 0.026],
      [-0.245, 0.024],
    ],
    9,
  );
  // Three long fingers and a thumb, with rounded tips.
  g.hand = merge([
    {
      g: limb(
        [
          [0.01, 0.018, 0.02],
          [-0.02, 0.017, 0.032],
          [-0.055, 0.016, 0.038],
          [-0.085, 0.012, 0.034],
        ],
        8,
      ),
      c: PALE,
    },
    ...[-1, 0, 1].flatMap((k) => [
      {
        g: limb(
          [
            [-0.075, 0.01, 0.01, k * 0.022],
            [-0.13, 0.008, 0.008, k * 0.029],
            [-0.175, 0.007, 0.007, k * 0.031],
          ],
          6,
        ),
        c: PALE,
      },
      { g: SPH, m: M(0, -0.18, k * 0.031, 0.021, 0.024, 0.021), c: DARK },
    ]),
    {
      g: limb(
        [
          [0, 0.01],
          [-0.035, 0.009],
          [-0.065, 0.007],
        ],
        6,
      ),
      m: M(0, -0.022, 0.032, 1, 1, 1, -0.7),
      c: PALE,
    },
  ]);
  g.thigh = limb(
    [
      [0.05, 0.04],
      [0.02, 0.078, 0.082],
      [-0.06, 0.086, 0.09],
      [-0.2, 0.075, 0.08],
      [-0.36, 0.057, 0.062],
      [-0.44, 0.052, 0.057],
      [-0.46, 0.03],
    ],
    10,
  );
  g.shin = limb(
    [
      [0.02, 0.035],
      [0, 0.052, 0.056],
      [-0.09, 0.055, 0.062, -0.01],
      [-0.2, 0.047, 0.052, -0.01],
      [-0.34, 0.036, 0.038],
      [-0.42, 0.037, 0.04],
    ],
    10,
  );
  g.shoe = merge([
    {
      g: skin(
        [
          [-0.075, 0.03],
          [-0.055, 0.04],
          [0.02, 0.043],
          [0.1, 0.05],
          [0.155, 0.044],
          [0.19, 0.024],
        ].map(([z, w], i) => {
          const t = [0.045, 0.055, 0.052, 0.022, 0.004, -0.018][i];
          return [
            [w, -0.062, z],
            [w * 1.05, -0.035, z],
            [w * 0.72, t, z],
            [-w * 0.72, t, z],
            [-w * 1.05, -0.035, z],
            [-w, -0.062, z],
          ];
        }),
        50,
      ),
    },
  ]);
  g.skirt = limb(
    [
      [0.06, 0.15, 0.104],
      [-0.05, 0.168, 0.128],
      [-0.22, 0.186, 0.156],
      [-0.42, 0.2, 0.178],
      [-0.43, 0.17, 0.15],
    ],
    14,
  );
  // The household pet: six legs, two eye stalks, a curled tail.
  g.dog = merge([
    {
      g: limb(
        [
          [-0.32, 0.03, 0.04],
          [-0.27, 0.095, 0.1],
          [-0.08, 0.125, 0.12],
          [0.1, 0.12, 0.125],
          [0.24, 0.085, 0.09],
          [0.29, 0.03, 0.04],
        ],
        10,
      ),
      m: M(0, 0.43, 0, 1, 1, 1, Math.PI / 2),
    },
    { g: SPH, m: M(0, 0.52, 0.33, 0.21, 0.18, 0.2) },
    { g: SPH, m: M(0, 0.485, 0.42, 0.13, 0.07, 0.09) },
    ...[1, -1].flatMap((k) => [
      {
        g: limb(
          [
            [0, 0.014],
            [0.1, 0.011],
            [0.17, 0.01],
          ],
          6,
        ),
        m: M(k * 0.05, 0.58, 0.33, 1, 1, 1, 0.15, 0, -k * 0.25),
      },
      { g: SPH, m: M(k * 0.094, 0.755, 0.358, 0.07, 0.07, 0.07) },
    ]),
    {
      g: limb(
        [
          [0, 0.03],
          [0.12, 0.024, 0.024, -0.03],
          [0.22, 0.018, 0.018, 0.0],
          [0.27, 0.013, 0.013, 0.06],
          [0.25, 0.006, 0.006, 0.1],
        ],
        7,
      ),
      m: M(0, 0.46, -0.27, 1, 1, 1, -0.45),
    },
  ]);
  g.dogleg = limb(
    [
      [0.04, 0.045],
      [-0.1, 0.034],
      [-0.24, 0.022],
      [-0.36, 0.022],
      [-0.38, 0.03, 0.036, 0.01],
    ],
    7,
  );
  g.box = BOX;
  g.cyl = CYL;
  g.ball = SPH;
  return g;
}

// ---------- The pistol, and the hand that holds it ----------
// In metres. The barrel points to -z, up is +y, and the origin is where the slide, the frame and the grip meet.
// A side profile, [z, y] points, given a width and rounded edges.
function plate(points, width, bevel, hole) {
  const s = new THREE.Shape(points.map((p) => new THREE.Vector2(...p)));
  if (hole) s.holes.push(new THREE.Path(hole.map((p) => new THREE.Vector2(...p))));
  const d = width - bevel * 2;
  return crease(
    new THREE.ExtrudeGeometry(s, {
      depth: d,
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelOffset: -bevel,
      bevelSegments: 2,
      curveSegments: 8,
    })
      .translate(0, 0, -d / 2)
      .rotateY(-Math.PI / 2),
    35,
  );
}
// A soft tube through [x, y, z, radius across, radius up] points, with rounded ends.
function tube(path, seg = 14, sub = 4) {
  const V = (p) => new THREE.Vector3(p[0], p[1], p[2]),
    curve = new THREE.CatmullRomCurve3(path.map(V)),
    n = (path.length - 1) * sub,
    rad = (t) => {
      const k = Math.min(path.length - 2, Math.floor(t * (path.length - 1))),
        f = t * (path.length - 1) - k,
        e = f * f * (3 - 2 * f),
        a = path[k],
        b = path[k + 1];
      return [a[3] + (b[3] - a[3]) * e, (a[4] ?? a[3]) + ((b[4] ?? b[3]) - (a[4] ?? a[3])) * e];
    },
    rings = [];
  // The sides of a ring follow the ring before it, or a tube that turns past straight up or down would be twisted there.
  let last = null;
  const ring = (c, d, rx, ry) => {
    const side = new THREE.Vector3(0, 1, 0).cross(d);
    if (side.lengthSq() < 0.01) side.copy(last || { x: 1, y: 0, z: 0 }).addScaledVector(d, -side.dot(d));
    side.normalize();
    if (last && side.dot(last) < 0) side.negate();
    last = side.clone();
    const up = d.clone().cross(side);
    rings.push(
      Array.from({ length: seg }, (_, i) => {
        const a = (i / seg) * Math.PI * 2;
        return c
          .clone()
          .addScaledVector(side, Math.cos(a) * rx)
          .addScaledVector(up, Math.sin(a) * ry)
          .toArray();
      }),
    );
  };
  const cap = (t, s) => {
    const c = curve.getPoint(t),
      d = curve.getTangent(t),
      [rx, ry] = rad(t),
      r = Math.min(rx, ry);
    for (const a of s < 0 ? [1.45, 1.05, 0.55] : [0.55, 1.05, 1.45])
      ring(c.clone().addScaledVector(d, s * Math.sin(a) * r), d, rx * Math.cos(a), ry * Math.cos(a));
  };
  cap(0, -1);
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    ring(curve.getPoint(t), curve.getTangent(t), ...rad(t));
  }
  cap(1, 1);
  return skin(rings, 80);
}
export const MUZZLE = [0, 0.036, -0.196];
export function pistolGeometry() {
  const STEEL = 0x3a4046,
    DARK = 0x15181b,
    BRIGHT = 0xa3abb1,
    POLYMER = 0x1d2023,
    PANEL = 0x121416,
    b = (x, y, z, w, h, d, c, rx = 0) => ({ g: BOX, m: M(x, y, z, w, h, d, rx), c }),
    both = (f) => [-1, 1].flatMap(f);
  const slide = [
    {
      g: plate(
        [
          [-0.19, 0.024],
          [-0.184, 0.017],
          [0.04, 0.017],
          [0.04, 0.052],
          [0.036, 0.056],
          [-0.182, 0.056],
          [-0.19, 0.05],
        ],
        0.03,
        0.0035,
      ),
      c: STEEL,
    },
    ...both((k) => [
      ...Array.from({ length: 7 }, (_, i) =>
        b(k * 0.0149, 0.036, 0.034 - i * 0.0052, 0.0008, 0.03, 0.0022, DARK, 0.16),
      ),
      ...Array.from({ length: 4 }, (_, i) =>
        b(k * 0.0149, 0.036, -0.15 - i * 0.0052, 0.0008, 0.03, 0.0022, DARK, 0.16),
      ),
    ]),
    b(0.0085, 0.0525, -0.066, 0.014, 0.008, 0.04, BRIGHT),
    b(0.015, 0.046, -0.066, 0.001, 0.012, 0.04, BRIGHT),
    b(0.0152, 0.044, -0.042, 0.0014, 0.005, 0.012, DARK),
    { g: CYL, m: M(0, 0.038, -0.189, 0.017, 0.008, 0.017, Math.PI / 2), c: BRIGHT },
    { g: CYL, m: M(0, 0.038, -0.1932, 0.011, 0.0006, 0.011, Math.PI / 2), c: 0x030404 },
    { g: CYL, m: M(0, 0.0235, -0.1895, 0.007, 0.004, 0.007, Math.PI / 2), c: DARK },
    // Sights: a notch with two dots at the back, a post with one in front.
    ...both((k) => [
      b(k * 0.007, 0.061, 0.03, 0.0066, 0.009, 0.01, DARK),
      { g: SPH, m: M(k * 0.007, 0.0618, 0.0352, 0.0034, 0.0034, 0.0014), c: 0xe9f2e6 },
    ]),
    b(0, 0.0575, 0.03, 0.02, 0.003, 0.012, DARK),
    b(0, 0.0605, -0.176, 0.0042, 0.01, 0.011, DARK),
    { g: SPH, m: M(0, 0.0628, -0.1703, 0.0032, 0.0032, 0.0014), c: 0xffb13d },
  ];
  const frame = [
    {
      g: plate(
        [
          [-0.178, 0.004],
          [-0.172, 0.0],
          [-0.08, -0.002],
          [-0.012, -0.004],
          [0.004, -0.05],
          [0.018, -0.108],
          [0.066, -0.108],
          [0.052, -0.04],
          [0.05, -0.01],
          [0.06, 0.008],
          [0.056, 0.016],
          [0.04, 0.018],
          [-0.178, 0.018],
        ],
        0.03,
        0.0045,
      ),
      c: POLYMER,
    },
    {
      g: plate(
        [
          [-0.01, 0.0],
          [-0.08, 0.0],
          [-0.08, -0.03],
          [-0.072, -0.04],
          [-0.016, -0.04],
          [-0.004, -0.034],
        ],
        0.012,
        0.0022,
        [
          [-0.016, -0.004],
          [-0.01, -0.028],
          [-0.018, -0.0345],
          [-0.068, -0.0345],
          [-0.074, -0.027],
          [-0.074, -0.004],
        ],
      ),
      c: POLYMER,
    },
    {
      g: plate(
        [
          [-0.036, -0.002],
          [-0.044, -0.002],
          [-0.043, -0.014],
          [-0.047, -0.027],
          [-0.041, -0.028],
          [-0.036, -0.015],
        ],
        0.0075,
        0.0012,
      ),
      c: DARK,
    },
    {
      g: plate(
        [
          [0.012, -0.107],
          [0.07, -0.107],
          [0.072, -0.117],
          [0.012, -0.119],
        ],
        0.032,
        0.003,
      ),
      c: DARK,
    },
    ...both((k) => [
      ...Array.from({ length: 9 }, (_, i) =>
        b(k * 0.0151, -0.03 - i * 0.0078, 0.027 + i * 0.0021, 0.0012, 0.0038, 0.03, PANEL, -0.2),
      ),
      ...[0, 1, 2].map((i) => b(k * 0.0125, -0.001, -0.112 - i * 0.016, 0.006, 0.006, 0.006, DARK)),
      { g: CYL, m: M(k * 0.015, 0.008, -0.02, 0.006, 0.0016, 0.006, 0, 0, Math.PI / 2), c: BRIGHT },
      { g: CYL, m: M(k * 0.015, 0.006, 0.034, 0.0045, 0.0016, 0.0045, 0, 0, Math.PI / 2), c: BRIGHT },
    ]),
    b(-0.0158, 0.0125, 0.006, 0.0022, 0.0045, 0.034, DARK),
    { g: CYL, m: M(-0.016, -0.02, 0.004, 0.0085, 0.003, 0.0085, 0, 0, Math.PI / 2), c: DARK },
  ];
  return { slide: merge(slide), frame: merge(frame), whole: merge([...slide, ...frame]) };
}
// The player's right hand around the grip, and the arm behind it.
export function gripGeometry() {
  const SKIN = 0xd9a07c,
    NAIL = 0xf0b493,
    parts = [],
    add = (g, c = SKIN) => parts.push({ g, c });
  // The palm behind the grip, then the back of the hand along its right side to the knuckles, and the ball and web of the thumb.
  add(
    tube(
      [
        [0.03, -0.078, 0.158, 0.026, 0.022],
        [0.024, -0.071, 0.13, 0.03, 0.026],
        [0.014, -0.06, 0.102, 0.034, 0.036],
        [0.008, -0.052, 0.08, 0.03, 0.04],
        [0.01, -0.048, 0.066, 0.024, 0.036],
      ],
      20,
    ),
  );
  add(
    tube(
      [
        [0.02, -0.056, 0.1, 0.02, 0.034],
        [0.026, -0.052, 0.07, 0.0175, 0.039],
        [0.0295, -0.05, 0.044, 0.0135, 0.037],
        [0.0315, -0.049, 0.026, 0.0095, 0.033],
      ],
      18,
    ),
  );
  add(
    tube(
      [
        [0.008, -0.062, 0.1, 0.024, 0.028],
        [-0.004, -0.04, 0.084, 0.021, 0.025],
        [-0.01, -0.022, 0.07, 0.0165, 0.019],
        [-0.014, -0.016, 0.06, 0.014, 0.015],
      ],
      16,
    ),
  );
  add(
    tube(
      [
        [0.022, -0.026, 0.074, 0.016, 0.02],
        [0.008, -0.012, 0.071, 0.015, 0.014],
        [-0.008, -0.012, 0.066, 0.014, 0.014],
      ],
      14,
    ),
  );
  // Three fingers close around the front of the grip, under the trigger guard.
  [
    [-0.052, 0.0108],
    [-0.0725, 0.0104],
    [-0.0915, 0.0092],
  ].forEach(([y, r], i) => {
    const z = -(y + 0.052) * 0.24;
    add(
      tube(
        [
          [0.03, y + 0.006, 0.05 + z, r],
          [0.034, y + 0.003, 0.026 + z, r * 1.08],
          [0.031, y, 0.0 + z, r],
          [0.017, y - 0.001, -0.0165 + z, r * 1.02],
          [-0.004, y - 0.001, -0.0175 + z, r * 0.96],
          [-0.021, y, -0.004 + z, r * 0.94],
          [-0.0245, y, 0.013 + z, r * 0.8],
        ],
        12,
      ),
    );
  });
  for (const [y, z] of [
    [-0.05, 0.026],
    [-0.07, 0.031],
    [-0.089, 0.035],
  ])
    add(new THREE.SphereGeometry(0.0088, 10, 8).translate(0.0365, y, z));
  // The first finger on the trigger.
  add(
    tube(
      [
        [0.03, -0.026, 0.046, 0.0125],
        [0.032, -0.019, 0.02, 0.0112],
        [0.03, -0.015, -0.008, 0.01],
        [0.023, -0.016, -0.032, 0.0094],
        [0.009, -0.017, -0.0445, 0.0084],
      ],
      12,
    ),
  );
  // The thumb along the left side of the frame, with its nail.
  add(
    tube(
      [
        [-0.012, -0.018, 0.066, 0.0145],
        [-0.024, -0.011, 0.046, 0.0125],
        [-0.0275, -0.005, 0.022, 0.0112],
        [-0.027, -0.001, -0.002, 0.0104],
        [-0.0255, 0.001, -0.018, 0.0082],
      ],
      12,
    ),
  );
  parts.push({ g: SPH, m: M(-0.0335, 0.004, -0.013, 0.007, 0.013, 0.0175, 0, -0.15, 0.35), c: NAIL });
  return { skin: merge(parts), ...forearm([0.03, -0.074, 0.15], [0.06, -0.13, 0.4], 0.425, 0.019) };
}
// The rest of what the player can hold is drawn in the same space. Everything below shares the pistol's grip, so gripGeometry() fits it all.
const SKIN = 0xd9a07c,
  NAIL = 0xf0b493,
  both = (f) => [-1, 1].flatMap(f),
  bar = (x, y, z, w, h, d, c, rx = 0) => ({ g: BOX, m: M(x, y, z, w, h, d, rx), c }),
  rod = (x, y, z, r, l, c) => ({ g: CYL, m: M(x, y, z, r * 2, l, r * 2, Math.PI / 2), c });
// An arm from a wrist, running back along a direction. at: how far behind the wrist a long sleeve ends.
// cuff and sleeve cover it; bare is the skin without them, short the end of a short sleeve. Whoever draws it shows what is worn (arms.js).
// Their uv are metres around and along the arm. wrist: where a watch goes.
function forearm(from, dir, length = 1, at = 0.065) {
  const d = new THREE.Vector3(...dir).normalize(),
    o = new THREE.Vector3(...from),
    A = (t, r, q = r) => [...o.clone().addScaledVector(d, t).toArray(), r, q],
    along = (rings, seg) => cloth(tube(rings, seg), o, d);
  return {
    wrist: { at: A(Math.max(0.022, at - 0.03), 0).slice(0, 3), dir: d.toArray() },
    cuff: along([A(Math.max(at - 0.075, -0.012), 0.0315), A(at - 0.025, 0.0335), A(at + 0.025, 0.034)], 22),
    sleeve: along(
      [
        [0, 0.0385],
        [0.015, 0.0425],
        [0.075, 0.0415],
        [0.125, 0.0455],
        [0.185, 0.0435],
        [0.275, 0.049],
        [0.355, 0.0465],
        [0.475, 0.053],
        [0.655, 0.054],
        [length - at, 0.06],
      ]
        .filter(([t], i, L) => i === L.length - 1 || t < length - at - 0.04)
        .map(([t, r]) => A(at + t, r)),
      22,
    ),
    bare: merge([
      {
        g: tube(
          [
            A(-0.03, 0.0245, 0.0205),
            A(0.01, 0.0255, 0.0215),
            A(0.05, 0.0285, 0.0255),
            A(0.11, 0.0365, 0.0345),
            A(0.17, 0.0415, 0.0395),
            A(0.235, 0.041, 0.0385),
            A(0.29, 0.0385, 0.0385),
            A(0.36, 0.044, 0.043),
            A(Math.max(length, 0.42), 0.05, 0.048),
          ],
          24,
        ),
        c: SKIN,
      },
    ]),
    short: length > 0.6 ? along([A(0.41, 0.0565), A(0.425, 0.059), A(0.52, 0.061), A(length, 0.066)], 22) : null,
  };
}
// Lays uv in metres on a tube: around it, and along it from o in direction d. Triangles across the seam are kept whole.
function cloth(g, o, d) {
  const p = g.attributes.position,
    uv = new Float32Array(p.count * 2),
    x = new THREE.Vector3(0, 1, 0).cross(d).normalize(),
    y = d.clone().cross(x),
    v = new THREE.Vector3(),
    R = 0.045;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(o);
    let a = Math.atan2(v.dot(y), v.dot(x));
    if (i % 3) {
      const b = uv[(i - (i % 3)) * 2] / R;
      if (a - b > Math.PI) a -= Math.PI * 2;
      if (b - a > Math.PI) a += Math.PI * 2;
    }
    uv[i * 2] = a * R;
    uv[i * 2 + 1] = v.dot(d);
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}
// A clenched right fist at the origin, knuckles towards -z, back of the hand up. Mirror it for the left.
export function fistGeometry() {
  const parts = [],
    add = (g, c = SKIN) => parts.push({ g, c });
  add(
    tube(
      [
        [0, -0.003, 0.14, 0.024, 0.02],
        [0, -0.001, 0.098, 0.029, 0.024],
        [0, 0.001, 0.06, 0.04, 0.028],
        [0, 0.001, 0.02, 0.045, 0.03],
        [0.001, 0.001, -0.018, 0.044, 0.027],
      ],
      22,
    ),
  );
  // The palm the fingers close on.
  parts.push({ g: SPH, m: M(-0.001, -0.012, -0.026, 0.092, 0.054, 0.084), c: SKIN });
  // Each finger runs forward from its knuckle, folds down, and tucks its tip into the palm.
  [
    [-0.0335, 0, 0.0125],
    [-0.011, 0.0025, 0.013],
    [0.0115, 0.001, 0.0125],
    [0.033, -0.0035, 0.0112],
  ].forEach(([x, y, r], i) => {
    const z = Math.abs(i - 1) * 0.0045;
    add(
      tube(
        [
          [x * 0.94, 0.01 + y, -0.004 + z, r * 1.02],
          [x, 0.013 + y, -0.034 + z, r * 1.1],
          [x, 0.007 + y, -0.06 + z, r],
          [x, -0.012 + y, -0.069 + z, r * 1.04],
          [x, -0.03 + y, -0.056 + z, r * 0.96],
          [x, -0.032 + y, -0.03 + z, r * 0.92],
          [x, -0.026 + y, -0.012 + z, r * 0.8],
        ],
        14,
      ),
    );
    add(new THREE.SphereGeometry(r * 0.92, 12, 9).translate(x, 0.017 + y, -0.037 + z));
  });
  // The thumb folds across the fingers from below.
  add(
    tube(
      [
        [-0.01, -0.003, 0.088, 0.016],
        [-0.034, -0.011, 0.046, 0.019],
        [-0.047, -0.023, 0.008, 0.016],
        [-0.045, -0.035, -0.026, 0.013],
        [-0.028, -0.043, -0.046, 0.0122],
        [-0.01, -0.045, -0.05, 0.01],
      ],
      14,
    ),
  );
  parts.push({ g: SPH, m: M(-0.014, -0.045, -0.0595, 0.015, 0.012, 0.006, 0, 0.1, 0), c: NAIL });
  const a = forearm([0, -0.004, 0.13], [0.02, -0.1, 1], 1.1);
  return { skin: merge(parts), ...a };
}
// An open right hand reaching forward, palm down, the fingers a little bent as if around a handle. Knuckles at the origin; mirror it for the left.
export function openHandGeometry() {
  const parts = [],
    add = (g, c = SKIN) => parts.push({ g, c });
  add(
    tube(
      [
        [0, -0.003, 0.14, 0.024, 0.02],
        [0, -0.001, 0.098, 0.029, 0.022],
        [0, 0.002, 0.06, 0.04, 0.022],
        [0, 0.003, 0.02, 0.044, 0.02],
        [0.001, 0.001, -0.006, 0.043, 0.016],
      ],
      22,
    ),
  );
  [
    [-0.0335, 0, 0.0108, 0.86],
    [-0.0112, 0.003, 0.0114, 1],
    [0.0112, 0.002, 0.0112, 0.95],
    [0.0325, -0.003, 0.0098, 0.76],
  ].forEach(([x, y, r, l], i) => {
    const s = 1 + (i - 1.5) * 0.05;
    add(
      tube(
        [
          [x * 0.95, 0.004 + y, 0.004, r * 1.08],
          [x * s, 0.007 + y, -0.026 * l, r * 1.04],
          [x * s * 1.03, 0.002 + y, -0.054 * l, r],
          [x * s * 1.04, -0.014 + y, -0.077 * l, r * 0.94],
          [x * s * 1.03, -0.034 + y, -0.088 * l, r * 0.8],
        ],
        14,
      ),
    );
    parts.push({ g: SPH, m: M(x * s * 1.04, -0.021 + y, -0.0885 * l, 0.01, 0.015, 0.006, -0.35, 0, 0), c: NAIL });
  });
  add(
    tube(
      [
        [-0.014, -0.004, 0.09, 0.017],
        [-0.04, -0.012, 0.052, 0.0165],
        [-0.058, -0.02, 0.018, 0.0138],
        [-0.064, -0.028, -0.012, 0.0118],
        [-0.062, -0.034, -0.032, 0.0092],
      ],
      14,
    ),
  );
  const a = forearm([0, -0.004, 0.13], [0.04, -0.16, 1], 1.1);
  return { skin: merge(parts), ...a };
}
// A right hand holding a flat pack by its right edge: fingers below, thumb on top. The pack is .21 wide, .042 thick, and lies in x and z.
export function packHandGeometry() {
  const parts = [],
    add = (g, c = SKIN) => parts.push({ g, c });
  add(
    tube(
      [
        [0.158, 0.018, 0.14, 0.026, 0.024],
        [0.146, 0.008, 0.105, 0.03, 0.027],
        [0.134, -0.004, 0.06, 0.034, 0.028],
        [0.126, -0.01, 0.015, 0.034, 0.023],
        [0.12, -0.013, -0.018, 0.03, 0.019],
      ],
      20,
    ),
  );
  [0.034, 0.011, -0.012, -0.034].forEach((z, i) =>
    add(
      tube(
        [
          [0.134, -0.006, z + 0.006, 0.0125],
          [0.122, -0.015, z, 0.0122],
          [0.09, -0.0155, z - 0.004, 0.0112],
          [0.05, -0.0125, z - 0.007, 0.0102],
          [0.022, -0.0115, z - 0.008, 0.0086],
        ].map((p) => [p[0] + (i === 3 ? 0.004 : 0), p[1], p[2], p[3] * (i === 3 ? 0.9 : 1)]),
        12,
      ),
    ),
  );
  add(
    tube(
      [
        [0.146, 0.01, 0.086, 0.0195],
        [0.14, 0.03, 0.056, 0.017],
        [0.126, 0.046, 0.03, 0.0142],
        [0.112, 0.053, 0.006, 0.0126],
        [0.101, 0.0535, -0.014, 0.0104],
      ],
      14,
    ),
  );
  parts.push({ g: SPH, m: M(0.104, 0.0635, -0.01, 0.0125, 0.006, 0.017, -0.1, 0.5, 0), c: NAIL });
  const a = forearm([0.16, 0.02, 0.145], [0.3, 0.3, 0.92], 0.95);
  return { skin: merge(parts), ...a };
}
// The left hand under the front of a long gun: palm below, fingers up the right side, thumb up the left. Fits a grip .044 wide, from y .028 to .078, around z -.34.
export function foreGeometry() {
  const parts = [],
    add = (g, c = SKIN) => parts.push({ g, c });
  add(
    tube(
      [
        [-0.078, -0.052, -0.205, 0.025, 0.022],
        [-0.06, -0.034, -0.235, 0.03, 0.026],
        [-0.03, -0.004, -0.28, 0.036, 0.026],
        [-0.008, 0.006, -0.325, 0.04, 0.021],
        [0.004, 0.009, -0.362, 0.034, 0.017],
      ],
      20,
    ),
  );
  [
    [-0.3, 0.0118],
    [-0.3235, 0.0124],
    [-0.347, 0.012],
    [-0.3695, 0.0106],
  ].forEach(([z, r]) =>
    add(
      tube(
        [
          [-0.01, 0.008, z + 0.004, r * 1.1],
          [0.016, 0.01, z, r * 1.08],
          [0.0325, 0.024, z - 0.002, r],
          [0.0355, 0.046, z - 0.002, r * 0.96],
          [0.033, 0.064, z, r * 0.9],
          [0.0305, 0.074, z + 0.001, r * 0.78],
        ],
        12,
      ),
    ),
  );
  add(
    tube(
      [
        [-0.046, -0.018, -0.262, 0.0185],
        [-0.043, 0.006, -0.29, 0.0165],
        [-0.0385, 0.03, -0.312, 0.0138],
        [-0.0355, 0.05, -0.33, 0.0124],
        [-0.033, 0.066, -0.342, 0.0098],
      ],
      14,
    ),
  );
  parts.push({ g: SPH, m: M(-0.0425, 0.061, -0.339, 0.006, 0.0165, 0.013, -0.5, 0, -0.15), c: NAIL });
  const a = forearm([-0.082, -0.056, -0.2], [-0.42, -0.5, 0.78], 0.95);
  return { skin: merge(parts), ...a };
}
export const MG_MUZZLE = [0, 0.062, -0.7],
  TUBE_MUZZLE = [0, 0.138, -0.64];
const GRIP = {
    g: plate(
      [
        [0.0, 0.01],
        [0.004, -0.05],
        [0.018, -0.108],
        [0.066, -0.108],
        [0.052, -0.04],
        [0.05, 0.01],
      ],
      0.03,
      0.0045,
    ),
    c: 0x1d2023,
  },
  GUARD = [
    {
      g: plate(
        [
          [-0.006, 0.006],
          [-0.082, 0.006],
          [-0.082, -0.03],
          [-0.074, -0.04],
          [-0.016, -0.04],
          [-0.004, -0.034],
        ],
        0.012,
        0.0022,
        [
          [-0.014, -0.002],
          [-0.01, -0.028],
          [-0.018, -0.0345],
          [-0.068, -0.0345],
          [-0.075, -0.027],
          [-0.075, -0.002],
        ],
      ),
      c: 0x1d2023,
    },
    {
      g: plate(
        [
          [-0.036, -0.002],
          [-0.044, -0.002],
          [-0.043, -0.014],
          [-0.047, -0.027],
          [-0.041, -0.028],
          [-0.036, -0.015],
        ],
        0.0075,
        0.0012,
      ),
      c: 0x15181b,
    },
  ];
// A machine gun: receiver, perforated barrel jacket, curved magazine and a short stock. bolt: the piece that slides back with every shot.
export function machineGunGeometry() {
  const STEEL = 0x3a4046,
    DARK = 0x15181b,
    BRIGHT = 0xa3abb1,
    POLYMER = 0x1d2023,
    WOOD = 0x7a4a2a,
    BRASS = 0xc9a24a;
  const bolt = [
    bar(0.0265, 0.066, -0.01, 0.01, 0.01, 0.09, BRIGHT),
    { g: CYL, m: M(0.04, 0.066, -0.04, 0.012, 0.028, 0.012, 0, 0, Math.PI / 2), c: BRIGHT },
    { g: SPH, m: M(0.056, 0.066, -0.04, 0.017, 0.017, 0.017), c: DARK },
  ];
  const body = [
    GRIP,
    ...GUARD,
    {
      g: plate(
        [
          [-0.215, 0.012],
          [-0.2, 0.004],
          [0.08, 0.004],
          [0.105, 0.022],
          [0.105, 0.086],
          [0.092, 0.094],
          [-0.2, 0.094],
          [-0.215, 0.084],
        ],
        0.046,
        0.005,
      ),
      c: STEEL,
    },
    {
      g: plate(
        [
          [-0.19, 0.09],
          [0.07, 0.09],
          [0.052, 0.108],
          [-0.17, 0.108],
        ],
        0.03,
        0.004,
      ),
      c: POLYMER,
    },
    bar(0.0235, 0.066, -0.03, 0.0014, 0.02, 0.12, DARK),
    bar(0.0238, 0.04, 0.045, 0.0014, 0.012, 0.04, BRIGHT),
    ...both((k) =>
      [-0.18, -0.07, 0.08].map((z) => ({
        g: CYL,
        m: M(k * 0.0235, 0.02, z, 0.008, 0.0024, 0.008, 0, 0, Math.PI / 2),
        c: BRIGHT,
      })),
    ),
    // Wooden fore-end below, slotted steel jacket and barrel above.
    {
      g: plate(
        [
          [-0.455, 0.034],
          [-0.445, 0.028],
          [-0.225, 0.028],
          [-0.212, 0.034],
          [-0.212, 0.076],
          [-0.455, 0.076],
        ],
        0.044,
        0.007,
      ),
      c: WOOD,
    },
    ...Array.from({ length: 4 }, (_, i) => bar(0, 0.0275, -0.405 + i * 0.048, 0.03, 0.003, 0.01, 0x55321c)),
    rod(0, 0.078, -0.375, 0.0225, 0.335, STEEL),
    ...Array.from({ length: 7 }, (_, i) => i * 0.04 - 0.5).flatMap((z) => [
      ...both((k) => bar(k * 0.02, 0.088, z, 0.006, 0.009, 0.024, DARK)),
      bar(0, 0.1, z, 0.009, 0.003, 0.024, DARK),
    ]),
    rod(0, 0.062, -0.555, 0.0125, 0.25, DARK),
    rod(0, 0.062, -0.655, 0.0185, 0.075, STEEL),
    ...both((k) => [-0.64, -0.662].map((z) => bar(k * 0.017, 0.062, z, 0.006, 0.012, 0.01, 0x050606))),
    rod(0, 0.062, -0.6935, 0.011, 0.0012, 0x030404),
    rod(0, 0.03, -0.505, 0.0085, 0.1, DARK),
    // Magazine: a curve of plates, with brass showing at the top.
    {
      g: plate(
        [
          [-0.112, 0.01],
          [-0.172, 0.01],
          [-0.182, -0.06],
          [-0.206, -0.128],
          [-0.24, -0.186],
          [-0.188, -0.212],
          [-0.152, -0.15],
          [-0.124, -0.078],
        ],
        0.03,
        0.004,
      ),
      c: 0x2a2f33,
    },
    ...both((k) =>
      [
        [-0.147, -0.03, -0.05],
        [-0.156, -0.075, -0.22],
        [-0.172, -0.118, -0.36],
        [-0.194, -0.158, -0.5],
      ].map(([z, y, a]) => bar(k * 0.0152, y, z, 0.0012, 0.005, 0.05, DARK, a)),
    ),
    bar(0, 0.012, -0.142, 0.022, 0.008, 0.048, BRASS),
    // Sights, carrying handle and stock.
    bar(0, 0.118, 0.02, 0.022, 0.02, 0.012, DARK),
    ...both((k) => bar(k * 0.0085, 0.131, 0.02, 0.005, 0.012, 0.012, DARK)),
    bar(0, 0.112, -0.52, 0.006, 0.046, 0.012, DARK),
    { g: SPH, m: M(0, 0.133, -0.513, 0.005, 0.005, 0.002), c: 0xffb13d },
    ...both((k) => bar(k * 0.013, 0.12, -0.52, 0.003, 0.03, 0.012, DARK)),
    {
      g: plate(
        [
          [0.1, 0.03],
          [0.1, 0.078],
          [0.23, 0.072],
          [0.3, 0.078],
          [0.3, -0.05],
          [0.28, -0.05],
          [0.2, 0.014],
        ],
        0.034,
        0.007,
      ),
      c: WOOD,
    },
    {
      g: plate(
        [
          [0.298, -0.054],
          [0.298, 0.082],
          [0.314, 0.08],
          [0.314, -0.052],
        ],
        0.036,
        0.004,
      ),
      c: POLYMER,
    },
  ];
  return { bolt: merge(bolt), body: merge(body), whole: merge([...bolt, ...body]) };
}
// A bazooka: a long tube on the shoulder. round: the rocket's nose in its mouth, gone after the shot. rocket: the whole rocket in flight, nose towards -z.
export function bazookaGeometry() {
  const GREEN = 0x4d5b38,
    DEEP = 0x35402a,
    DARK = 0x15181b,
    BRIGHT = 0xa3abb1,
    YELLOW = 0xe0a81e,
    RED = 0xb8402c,
    Y = TUBE_MUZZLE[1];
  // Open rings around the tube's axis: [z, radius] points, front to back, outside then inside.
  const lathe = (pts) =>
    new THREE.LatheGeometry(
      pts.map(([z, r]) => new THREE.Vector2(r, z)),
      30,
    )
      .rotateX(Math.PI / 2)
      .translate(0, Y, 0);
  const tubeWall = crease(
    lathe([
      [-0.56, 0.049],
      [-0.64, 0.049],
      [-0.64, 0.066],
      [-0.618, 0.068],
      [-0.596, 0.06],
      [-0.59, 0.0565],
      [0.27, 0.0565],
      [0.276, 0.06],
      [0.35, 0.082],
      [0.362, 0.082],
      [0.362, 0.075],
      [0.276, 0.05],
      [0.2, 0.049],
    ]),
    35,
  );
  const nose = (z) => [
    {
      g: crease(
        lathe([
          [z - 0.15, 0.0005],
          [z - 0.14, 0.01],
          [z - 0.105, 0.03],
          [z - 0.06, 0.043],
          [z - 0.03, 0.046],
          [z, 0.046],
        ]),
        35,
      ),
      c: DEEP,
    },
    {
      g: lathe([
        [z - 0.034, 0.0468],
        [z - 0.02, 0.0468],
      ]),
      c: YELLOW,
    },
    {
      g: lathe([
        [z - 0.156, 0.0005],
        [z - 0.154, 0.007],
        [z - 0.136, 0.011],
      ]),
      c: BRIGHT,
    },
  ];
  const body = [
    GRIP,
    ...GUARD,
    { g: tubeWall, c: GREEN },
    {
      g: lathe([
        [-0.3, 0.0465],
        [-0.301, 0.0005],
      ]),
      c: 0x030404,
    },
    {
      g: lathe([
        [0.2, 0.0005],
        [0.201, 0.0485],
      ]),
      c: 0x030404,
    },
    ...[-0.47, -0.12, 0.12].flatMap((z) => [
      {
        g: lathe([
          [z - 0.012, 0.0566],
          [z - 0.01, 0.06],
          [z + 0.01, 0.06],
          [z + 0.012, 0.0566],
        ]),
        c: DARK,
      },
    ]),
    {
      g: lathe([
        [-0.545, 0.0572],
        [-0.52, 0.0572],
      ]),
      c: YELLOW,
    },
    // Grip housing, fore-end, shoulder rest and sight.
    {
      g: plate(
        [
          [-0.15, 0.004],
          [0.075, 0.004],
          [0.09, 0.02],
          [0.09, 0.086],
          [-0.165, 0.086],
          [-0.165, 0.018],
        ],
        0.036,
        0.005,
      ),
      c: DARK,
    },
    {
      g: plate(
        [
          [-0.455, 0.034],
          [-0.445, 0.028],
          [-0.235, 0.028],
          [-0.222, 0.034],
          [-0.222, 0.09],
          [-0.455, 0.09],
        ],
        0.044,
        0.007,
      ),
      c: 0x24292c,
    },
    {
      g: plate(
        [
          [0.12, 0.086],
          [0.12, 0.05],
          [0.15, 0.03],
          [0.235, 0.03],
          [0.255, 0.05],
          [0.255, 0.086],
        ],
        0.052,
        0.01,
      ),
      c: 0x24292c,
    },
    bar(-0.05, 0.2, -0.13, 0.03, 0.04, 0.09, DARK),
    bar(-0.04, 0.178, -0.13, 0.018, 0.02, 0.05, DARK),
    { g: CYL, m: M(-0.05, 0.202, -0.082, 0.026, 0.008, 0.026, Math.PI / 2), c: 0x2f5d6c },
    { g: CYL, m: M(-0.05, 0.202, -0.177, 0.026, 0.006, 0.026, Math.PI / 2), c: 0x7fc0d8 },
    bar(0, 0.206, -0.59, 0.006, 0.026, 0.01, DARK),
    bar(0.057, 0.15, -0.3, 0.002, 0.026, 0.11, YELLOW),
    ...[0, 1, 2].map((i) => bar(0.0582, 0.15, -0.335 + i * 0.035, 0.0012, 0.026, 0.012, DARK)),
  ];
  const flying = [
    ...nose(-0.01),
    {
      g: lathe([
        [-0.01, 0.046],
        [0.06, 0.03],
        [0.25, 0.026],
        [0.262, 0.018],
        [0.262, 0.0005],
      ]),
      c: GREEN,
    },
    {
      g: lathe([
        [0.08, 0.0305],
        [0.1, 0.03],
      ]),
      c: RED,
    },
    ...[0, 1, 2, 3].map((i) => ({
      g: new THREE.BoxGeometry(0.004, 0.06, 0.08)
        .translate(0, 0.05, 0.215)
        .rotateZ((i * Math.PI) / 2 + Math.PI / 4)
        .translate(0, Y, 0),
      c: DARK,
    })),
  ];
  return {
    body: merge(body),
    round: merge(nose(-0.59)),
    rocket: merge(flying).translate(0, -Y, 0),
    whole: merge([...body, ...nose(-0.59)]),
  };
}
