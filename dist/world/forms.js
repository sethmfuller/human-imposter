// Curved shapes for the embassy and its hill. Every builder returns one BufferGeometry in metres with coordinates for the `slabs` material.
import * as THREE from '../vendor/three/three.module.min.js';
import { merge } from '../vehicles/models.js';
import { fbm, noise } from './estate.js';

const TILE = 3; // metres per repeat of the stone
// Collects triangles with given normals, and turns each one to face the way its normals point.
class Mesh {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
  }
  tri(...v) {
    const [a, b, c] = v.map((q) => q.p),
      x = (i, j) => (b[i] - a[i]) * (c[j] - a[j]) - (b[j] - a[j]) * (c[i] - a[i]),
      f = [x(1, 2), x(2, 0), x(0, 1)],
      m = v[0].n;
    if (f[0] * m[0] + f[1] * m[1] + f[2] * m[2] < 0) v = [v[0], v[2], v[1]];
    for (const q of v) {
      this.p.push(...q.p);
      this.n.push(...q.n);
      this.u.push(...q.u);
    }
  }
  quad(a, b, c, d) {
    this.tri(a, b, c);
    this.tri(a, c, d);
  }
  done() {
    const g = new THREE.BufferGeometry();
    for (const [k, v, n] of [
      ['position', this.p, 3],
      ['normal', this.n, 3],
      ['uv', this.u, 2],
    ])
      g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
    return g;
  }
}
const unit = (x, y) => {
  const l = Math.hypot(x, y) || 1;
  return [x / l, y / l];
};
// A quarter ellipse from a foot on the ground up to a flat run: [x, y] points. side 1: the foot is in the east.
export function swoop({ foot, rx, ry, to, base, side = 1, n = 14, sag = 0 }) {
  const cx = foot - side * rx,
    L = [];
  for (let i = 0; i <= n; i++) {
    const a = ((i / n) * Math.PI) / 2;
    L.push([cx + side * rx * Math.cos(a), base + ry * Math.sin(a)]);
  }
  const run = Math.abs(to - cx),
    m = Math.max(4, Math.round(run / 1.6));
  for (let i = 1; i <= m; i++) L.push([cx - (side * run * i) / m, base + ry - sag * (i / m) ** 2]);
  return L;
}
// Which way is out at each point of such a line.
const outs = (L, side) =>
  L.map((_, i) => {
    const a = L[Math.max(0, i - 1)],
      b = L[Math.min(L.length - 1, i + 1)],
      [x, y] = unit(b[0] - a[0], b[1] - a[1]);
    return [side * y, -side * x];
  });
// A thick band of stone along a line in the x-y plane. front(x, i) and back are where it ends in z.
export function ribbon(L, thick, front, back, side = 1) {
  const M = new Mesh(),
    N = outs(L, side),
    edge = [
      [0, 0.3, 0.0],
      [0.05, 0.1, 0.5],
      [0.22, 0, 1],
      [thick - 0.22, 0, 1],
      [thick - 0.05, 0.1, 0.5],
      [thick, 0.3, 0],
    ];
  let s = 0;
  const S = L.map((q, i) => (s += i ? Math.hypot(q[0] - L[i - 1][0], q[1] - L[i - 1][1]) : 0)),
    F = L.map((q, i) => front(q[0], i));
  const at = (i, d, z, n, u) => ({ p: [L[i][0] - N[i][0] * d, L[i][1] - N[i][1] * d, z], n, u });
  for (let i = 0; i < L.length - 1; i++) {
    const j = i + 1;
    for (const [d, k] of [
      [0, 1],
      [thick, -1],
    ]) {
      const v = (q, z) => at(q, d, z, [N[q][0] * k, N[q][1] * k, 0], [z / TILE, S[q] / TILE]);
      M.quad(v(i, F[i] + 0.3), v(j, F[j] + 0.3), v(j, back), v(i, back));
    }
    for (let e = 0; e < edge.length - 1; e++) {
      const v = (q, [d, z, f]) => {
        const k = d < thick / 2 ? 1 : -1,
          o = Math.sqrt(1 - f * f);
        return at(
          q,
          d,
          F[q] + z,
          [N[q][0] * k * o, N[q][1] * k * o, -Math.max(0.02, f)],
          [S[q] / TILE, (d + z) / TILE],
        );
      };
      M.quad(v(i, edge[e]), v(j, edge[e]), v(j, edge[e + 1]), v(i, edge[e + 1]));
    }
    const b = (q, d) => at(q, d, back, [0, 0, 1], [S[q] / TILE, d / TILE]);
    M.quad(b(i, 0), b(j, 0), b(j, thick), b(i, thick));
  }
  for (const [i, k] of [
    [0, -1],
    [L.length - 1, 1],
  ]) {
    const a = L[Math.max(0, i - 1)],
      b = L[Math.min(L.length - 1, i + 1)],
      [x, y] = unit(b[0] - a[0], b[1] - a[1]),
      v = (d, z) => at(i, d, z, [x * k, y * k, 0], [z / TILE, d / TILE]);
    M.quad(v(0, F[i] + 0.3), v(thick, F[i] + 0.3), v(thick, back), v(0, back));
  }
  return M.done();
}
// A profile of [radius, height] points turned round the y axis. The profile runs from the middle underneath, outwards, up and back to the middle.
export function turned(P, from = 0, to = Math.PI * 2, n = 56) {
  const M = new Mesh();
  for (let k = 0; k < P.length - 1; k++) {
    const [a, b] = [P[k], P[k + 1]],
      [ny, nr] = unit(b[0] - a[0], b[1] - a[1]).map((v, i) => (i ? v : -v)),
      R = Math.max(a[0], b[0]);
    for (let i = 0; i < n; i++) {
      const v = (q, j) => {
        const t = from + ((to - from) * j) / n,
          c = Math.cos(t),
          s = Math.sin(t);
        return {
          p: [q[0] * c, q[1], q[0] * s],
          n: [nr * c, ny, nr * s],
          u: Math.abs(ny) > 0.7 ? [(q[0] * c) / TILE, (q[0] * s) / TILE] : [(t * R) / TILE, q[1] / TILE],
        };
      };
      M.quad(v(a, i), v(b, i), v(b, i + 1), v(a, i + 1));
    }
  }
  return M.done();
}
// A round slab with a soft edge; y = 0 is its top.
export const disc = (r, h, n = 64) =>
  turned(
    [
      [0, -h],
      [r - h * 0.9, -h],
      [r - h * 0.35, -h * 0.82],
      [r - 0.06, -h * 0.5],
      [r, -h * 0.34],
      [r - 0.05, -h * 0.12],
      [r - 0.22, 0],
      [0, 0],
    ],
    0,
    Math.PI * 2,
    n,
  );
// Flat ring or part of one, seen from both sides.
export const ringFlat = (a, b, from = 0, to = Math.PI * 2, h = 0.06) =>
  turned(
    [
      [a, 0],
      [b, 0],
      [b, h],
      [a, h],
      [a, 0],
    ],
    from,
    to,
    Math.max(8, Math.round((64 * (to - from)) / 6.283)),
  );
// A flat outline scaled to the unit square and facing +z, so that window materials work on it. Returns {geometry, x, y, w, h}.
export function outline(L) {
  const X = L.map((p) => p[0]),
    Y = L.map((p) => p[1]),
    a = Math.min(...X),
    b = Math.max(...X),
    c = Math.min(...Y),
    d = Math.max(...Y);
  return {
    geometry: new THREE.ShapeGeometry(
      new THREE.Shape(L.map(([x, y]) => new THREE.Vector2((x - a) / (b - a) - 0.5, (y - c) / (d - c) - 0.5))),
    ),
    x: (a + b) / 2,
    y: (c + d) / 2,
    w: b - a,
    h: d - c,
  };
}
// A rectangular ceiling with a round hole in it, lying flat and seen from below.
export function oculus(w, d, r) {
  const s = new THREE.Shape(
      [
        [-w / 2, -d / 2],
        [w / 2, -d / 2],
        [w / 2, d / 2],
        [-w / 2, d / 2],
      ].map((p) => new THREE.Vector2(...p)),
    ),
    h = new THREE.Path();
  h.absarc(0, 0, r, 0, Math.PI * 2);
  s.holes.push(h);
  return new THREE.ShapeGeometry(s, 40).rotateX(Math.PI / 2);
}
// A body through oval sections [z, half width, half height, y], pointing along -z.
export function loft(S, n = 18, power = 0.8) {
  const P = [],
    I = [],
    U = [],
    k = (v) => Math.sign(v) * Math.abs(v) ** power;
  for (const [z, w, h, y] of S)
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2;
      P.push(k(Math.cos(a)) * w, y + k(Math.sin(a)) * h, z);
      U.push((i / n) * 4, z / TILE);
    }
  for (let j = 0; j < S.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      I.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
const tapered = (P, h) => {
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(P.map((p) => new THREE.Vector2(...p))), {
    depth: h,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.08,
    bevelSegments: 1,
  });
  return g.rotateX(Math.PI / 2);
};
// The embassy's ship, 15 m long, nose towards -z. hull, dark (glass and vents) and lit (engines).
export function ship() {
  const wing = (k) => {
      const g = tapered(
        [
          [k * 1.1, -1.6],
          [k * 2.2, 0.4],
          [k * 6.4, 4.6],
          [k * 6.5, 6.2],
          [k * 3.4, 5.4],
          [k * 1.1, 5.8],
        ],
        0.16,
      );
      if (k < 0) return g;
      return g;
    },
    T = (x, y, z, rz = 0) => new THREE.Matrix4().makeRotationZ(rz).setPosition(x, y, z);
  const pod = () =>
      loft(
        [
          [-1.6, 0.05, 0.05, 0],
          [-1.2, 0.42, 0.38, 0],
          [0.4, 0.62, 0.56, 0],
          [2.9, 0.6, 0.54, 0],
          [3.5, 0.44, 0.4, 0],
        ],
        14,
        0.9,
      ),
    fin = (k) =>
      tapered(
        [
          [0, 2.9],
          [1.9, 5.6],
          [1.9, 6.7],
          [0, 6.1],
        ],
        0.12,
      )
        .rotateZ(Math.PI / 2)
        .applyMatrix4(T(k * 1.35, 0.55, 0, -k * 0.32));
  const hull = merge(
    [
      {
        g: loft(
          [
            [-8.4, 0.03, 0.02, -0.18],
            [-7.4, 0.34, 0.16, -0.14],
            [-5.4, 0.86, 0.38, -0.04],
            [-3, 1.32, 0.66, 0.05],
            [0, 1.72, 0.84, 0.1],
            [3, 1.8, 0.82, 0.1],
            [5.4, 1.5, 0.66, 0.1],
            [6.4, 1.1, 0.42, 0.1],
          ],
          22,
        ),
      },
      { g: wing(1) },
      { g: wing(-1) },
      { g: pod(), m: T(2.35, 0.12, 3) },
      { g: pod(), m: T(-2.35, 0.12, 3) },
      { g: fin(1) },
      { g: fin(-1) },
    ].map((q) => ({ g: q.g.index ? q.g.toNonIndexed() : q.g, m: q.m })),
  );
  const dark = merge([
    {
      g: loft(
        [
          [-5.0, 0.05, 0.03, 0.34],
          [-4.2, 0.5, 0.24, 0.4],
          [-2.8, 0.78, 0.42, 0.56],
          [-1.2, 0.74, 0.42, 0.66],
          [0.2, 0.4, 0.18, 0.78],
        ],
        14,
      ).toNonIndexed(),
    },
    ...[-1, 1].map((k) => ({ g: new THREE.BoxGeometry(0.5, 0.05, 1.4).toNonIndexed(), m: T(k * 2.35, 0.68, 3) })),
  ]);
  const lit = merge([
    ...[-1, 1].map((k) => ({
      g: new THREE.CylinderGeometry(0.38, 0.38, 0.08, 16).rotateX(Math.PI / 2).toNonIndexed(),
      m: T(k * 2.35, 0.12, 6.5),
    })),
    { g: new THREE.BoxGeometry(1.5, 0.16, 0.08).toNonIndexed(), m: T(0, 0.1, 6.42) },
  ]);
  return { hull, dark, lit };
}
// Trunk and boughs of the great tree under the rotunda. Its foot is at y = 0, and tips lists where the leaves go.
export function greatTree() {
  const L = [],
    tips = [],
    up = new THREE.Vector3(0, 1, 0),
    limb = (a, b, r, q) => {
      const d = b.clone().sub(a),
        l = d.length(),
        g = new THREE.CylinderGeometry(q, r, l, 10, 3);
      L.push({
        g: g.toNonIndexed(),
        m: new THREE.Matrix4().compose(
          a.clone().add(b).multiplyScalar(0.5),
          new THREE.Quaternion().setFromUnitVectors(up, d.normalize()),
          new THREE.Vector3(1, 1, 1),
        ),
      });
    },
    V = (x, y, z) => new THREE.Vector3(x, y, z);
  limb(V(0, -0.2, 0), V(0.1, 2.6, 0.05), 1.05, 0.82);
  limb(V(0.1, 2.5, 0.05), V(0, 6.0, 0), 0.84, 0.7);
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + 0.2;
    limb(V(Math.cos(a) * 1.9, -0.1, Math.sin(a) * 1.9), V(Math.cos(a) * 0.35, 1.7, Math.sin(a) * 0.35), 0.16, 0.46);
  }
  for (let i = 0; i < 8; i++) {
    const a = i * 0.785 + (i % 2) * 0.2,
      lift = i % 2,
      c = V(0, 5.0 + lift * 1.0, 0),
      m = V(Math.cos(a) * 2.2, 7.0 + lift * 1.2, Math.sin(a) * 2.2),
      e = V(Math.cos(a) * (4.4 - lift * 1.2), 8.4 + lift * 2.4, Math.sin(a) * (4.4 - lift * 1.2));
    limb(c, m, 0.42, 0.28);
    limb(m, e, 0.28, 0.12);
    tips.push(e);
    const f = V(Math.cos(a + 0.45) * 3.6, 8.9 + lift * 1.2, Math.sin(a + 0.45) * 3.6);
    limb(m, f, 0.2, 0.08);
    tips.push(f);
  }
  return { geometry: merge(L), tips };
}
// Boulders, and the pinnacles that stand in the valley (foot at y = 0, one metre high).
export function boulder(seed = 0, n = 14) {
  const g = new THREE.SphereGeometry(0.5, n, Math.round(n * 0.7)),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      k = 0.72 + 0.75 * fbm(x * 3.1 + seed * 9 + z * 1.7, y * 3.1 - z * 2.3 + seed);
    p.setXYZ(i, x * k, y * k, z * k);
  }
  g.computeVertexNormals();
  return g;
}
export function pinnacle(seed = 0) {
  const n = 28,
    m = 30,
    g = new THREE.CylinderGeometry(1, 1, 1, n, m).translate(0, 0.5, 0),
    p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      a = Math.atan2(p.getZ(i), p.getX(i)),
      c = Math.cos(a),
      s = Math.sin(a),
      r0 = Math.hypot(p.getX(i), p.getZ(i));
    if (r0 < 0.01) {
      p.setX(i, 0);
      p.setZ(i, 0);
      continue;
    }
    // Columns of different heights around a core, so that the outline steps up to the top like weathered rock.
    const k = Math.floor(((a + Math.PI) / 6.284) * 7 + y * 0.6),
      top = 0.38 + 0.62 * noise(k * 3.7 + seed * 11, seed * 5 + 2),
      step = Math.floor(y * 7 + noise(k * 1.9, seed) * 2) / 7,
      body = 0.62 * Math.max(0, 1 - step) ** 0.9 + 0.1 * (1 - y),
      out = y < top ? 1 : 0.52,
      rib = 0.7 + 0.62 * fbm(c * 2.6 + seed * 5 + 7, s * 2.6 + y * 3.4);
    p.setXYZ(
      i,
      c * (body * out * rib + 0.03),
      y + (fbm(c * 3 + seed, s * 3 + y * 5) - 0.5) * 0.05 * y,
      s * (body * out * rib + 0.03),
    );
  }
  g.computeVertexNormals();
  return g;
}
export const globe = () => new THREE.SphereGeometry(1, 40, 24);
// A strip that follows a line of {x, y, z, tx, tz} points: from a to b metres to its right (negative: left), raised by lift.
export function strip(L, a, b, lift) {
  const P = [],
    I = [],
    U = [];
  L.forEach((q, i) => {
    for (const d of [a, b]) {
      P.push(q.x - q.tz * d, q.y + lift, q.z + q.tx * d);
      U.push(d / 6, q.s / 6);
    }
    if (i) {
      const k = i * 2;
      I.push(k - 2, k - 1, k, k - 1, k + 1, k);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
    g.setIndex(I);
    g.computeVertexNormals();
  }
  return g;
}
