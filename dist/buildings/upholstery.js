// Soft and turned shapes for furniture, one unit in size like the box they replace: cushions, pillows, lampshades, tubs, bowls, leaves of house plants.
// puff() is pure and tested in tests/. Furniture made of `fabric` uses f_cushion by itself (placeItem() in purposes.js).
import * as THREE from '../vendor/three/three.module.min.js';

// Small differences that must not use up the building's random numbers: a stream of its own, from any number at hand.
export const tiny = (s) => {
  let q = Math.imul(s | 0, 0x9e3779b1) | 1;
  return () => {
    q = (Math.imul(q ^ (q >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) | 0;
    return ((q ^ (q >>> 14)) >>> 0) / 4294967296;
  };
};
// A place on a cube of two units, moved onto a rounded one: the higher n, the squarer. Returns where it is (half a unit out at most) and which way it faces.
export function puff(x, y, z, n = 5) {
  const a = Math.abs(x) ** n + Math.abs(y) ** n + Math.abs(z) ** n,
    r = a ** (-1 / n) * 0.5,
    g = (v) => Math.sign(v) * Math.abs(v) ** (n - 1),
    N = [g(x), g(y), g(z)],
    l = Math.hypot(...N) || 1;
  return { at: [x * r, y * r, z * r], normal: N.map((v) => v / l) };
}
function cushion(n, seg = 8, pinch = 0) {
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg),
    p = g.attributes.position,
    N = g.attributes.normal,
    s = (t) => Math.sin(t * Math.PI);
  for (let i = 0; i < p.count; i++) {
    const q = puff(s(p.getX(i)), s(p.getY(i)), s(p.getZ(i)), n);
    let [x, y, z] = q.at;
    // A thrown pillow is thin at its seam and pointed at its corners.
    if (pinch) {
      const e = Math.max(Math.abs(x), Math.abs(y)) * 2;
      z *= 1 - pinch * e ** 3;
      const c = Math.abs(x * y) * 4;
      x *= 1 + c * 0.16;
      y *= 1 + c * 0.16;
    }
    p.setXYZ(i, x, y, z);
    N.setXYZ(i, ...q.normal);
  }
  if (pinch) g.computeVertexNormals();
  return g;
}
const lathe = (pts, n = 24) =>
  new THREE.LatheGeometry(
    pts.map((q) => new THREE.Vector2(...q)),
    n,
  );
// Turns a round vessel into a long one with straight sides.
function square(g, n) {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      r = Math.hypot(x, z);
    if (r < 1e-5) continue;
    const c = Math.abs(x / r),
      s = Math.abs(z / r),
      k = (c ** n + s ** n) ** (-1 / n);
    p.setX(i, x * k);
    p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}
// Leaves that rise from a pot and bend over; both sides are drawn.
function blades(n, wide, droop, steps = 5) {
  const p = [],
    uv = [];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996,
      k = (i % 5) / 5,
      L = 0.62 + (0.38 * ((i * 7) % 11)) / 11,
      out = 0.16 + 0.34 * (0.35 + (0.65 * ((i * 5) % n)) / n),
      c = Math.cos(a),
      s = Math.sin(a),
      at = (t) => {
        const o = out * t ** 1.3,
          y = L * (t - droop * t * t * t * (0.6 + k * 0.7));
        return [c * o, y - 0.5, s * o, wide * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.88)) ** 0.8];
      };
    for (let j = 0; j < steps; j++) {
      const A = at(j / steps),
        B = at((j + 1) / steps),
        v = (q, m) => [q[0] - s * q[3] * m, q[1] + Math.abs(m) * q[3] * 0.35, q[2] + c * q[3] * m];
      for (const m of [-1, 1]) {
        const a0 = v(A, 0),
          b0 = v(B, 0),
          a1 = v(A, m),
          b1 = v(B, m);
        for (const t of [
          [a0, a1, b1],
          [a0, b1, b0],
          [a0, b1, a1],
          [a0, b0, b1],
        ])
          for (const q of t) {
            p.push(...q);
            uv.push(0, 0);
          }
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
// A play tent: four sides that meet at the top, and a front that hangs open. Each cloth is drawn from both sides.
function tent() {
  const p = [],
    T = [0, 0.5, 0],
    q = (...v) => {
      for (const [a, b, c] of [
        [0, 1, 2],
        [0, 2, 1],
      ])
        p.push(...v[a], ...v[b], ...v[c]);
    },
    c = [
      [-0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5],
      [0.5, -0.5, -0.5],
      [-0.5, -0.5, -0.5],
    ];
  for (const i of [1, 2, 3]) q(c[i], c[(i + 1) % 4], T);
  for (const s of [-1, 1]) {
    const m = [s * 0.3, -0.5, 0.54],
      t = [s * 0.02, 0.22, 0.16];
    q(c[s < 0 ? 0 : 1], m, t);
    q(c[s < 0 ? 0 : 1], t, T);
    q(m, [s * 0.4, -0.5, 0.6], t);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}
export function upholstery() {
  return {
    f_tent: tent(),
    f_cushion: cushion(5),
    f_block: cushion(14, 8),
    f_pillow: cushion(3.2, 8, 0.62),
    f_shade: lathe(
      [
        [0.33, 0.5],
        [0.5, -0.5],
        [0.47, -0.5],
        [0.3, 0.5],
      ],
      24,
    ),
    f_pot: lathe([
      [0, -0.5],
      [0.33, -0.5],
      [0.36, -0.46],
      [0.46, 0.36],
      [0.5, 0.38],
      [0.5, 0.5],
      [0.43, 0.5],
      [0.4, 0.34],
      [0, 0.32],
    ]),
    f_vase: lathe([
      [0, -0.5],
      [0.24, -0.5],
      [0.42, -0.3],
      [0.5, -0.08],
      [0.4, 0.16],
      [0.2, 0.32],
      [0.19, 0.4],
      [0.27, 0.5],
      [0.2, 0.49],
      [0.12, 0.36],
      [0, 0.34],
    ]),
    f_bowl: lathe([
      [0, -0.5],
      [0.2, -0.5],
      [0.22, -0.4],
      [0.38, -0.12],
      [0.5, 0.5],
      [0.46, 0.5],
      [0.34, -0.06],
      [0, -0.22],
    ]),
    f_disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 48),
    f_leg: new THREE.CylinderGeometry(0.5, 0.28, 1, 10),
    f_tub: square(
      lathe(
        [
          [0, -0.5],
          [0.4, -0.5],
          [0.43, -0.44],
          [0.47, 0.36],
          [0.5, 0.4],
          [0.5, 0.5],
          [0.42, 0.5],
          [0.4, 0.4],
          [0.36, -0.3],
          [0.26, -0.36],
          [0, -0.36],
        ],
        36,
      ),
      4,
    ),
    f_fern: blades(26, 0.055, 0.62),
    f_fig: blades(15, 0.13, 0.42, 4),
  };
}
