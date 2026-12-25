// Carved and cast pieces for the outside of buildings, all one unit in size so that they replace a plain box of the same measure:
// x runs along the wall, y upwards, and +z looks at the street. facade() in facade.js scales and places them.
import * as THREE from '../vendor/three/three.module.min.js';
import { merge, crease, at as M, BOX, CYL } from '../vehicles/models.js';

// A quarter of a curve from a to b; `c` is the corner it bends towards.
const bend = (a, c, b, n = 4) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n,
      s = 1 - t;
    return [s * s * a[0] + 2 * s * t * c[0] + t * t * b[0], s * s * a[1] + 2 * s * t * c[1] + t * t * b[1]];
  });
// An outline seen from the side, [out, up], drawn anticlockwise and pulled along the wall.
function run(outline) {
  const pts = outline
    .filter((p, i) => !i || Math.hypot(p[0] - outline[i - 1][0], p[1] - outline[i - 1][1]) > 1e-4)
    .map((p) => new THREE.Vector2(...p));
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: 1, bevelEnabled: false, steps: 1 });
  g.applyMatrix4(new THREE.Matrix4().set(0, 0, -1, 0.5, 0, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  return crease(g, 32);
}
export const OUTLINES = {
  // Cornice: a small step, a hollow, the drip, and a rounded lip on top.
  crown: [
    [-0.5, -0.5],
    [-0.22, -0.5],
    [-0.22, -0.36],
    [-0.14, -0.36],
    ...bend([-0.14, -0.36], [-0.12, -0.06], [0.24, -0.02]),
    [0.24, 0.06],
    [0.34, 0.06],
    ...bend([0.34, 0.06], [0.36, 0.3], [0.5, 0.34], 4),
    [0.5, 0.5],
    [-0.5, 0.5],
  ],
  // Windowsill: slopes outwards, with a groove below from which the rain drips.
  sill: [
    [-0.5, -0.5],
    [0.22, -0.5],
    [0.22, -0.3],
    [0.32, -0.3],
    [0.32, -0.5],
    ...bend([0.44, -0.5], [0.5, -0.5], [0.5, -0.3], 2),
    ...bend([0.5, 0.02], [0.5, 0.2], [0.4, 0.24], 2),
    [-0.1, 0.5],
    [-0.5, 0.5],
  ],
  // Band between storeys: a fillet, a half round, a fillet.
  band: [
    [-0.5, -0.5],
    [0.06, -0.5],
    [0.06, -0.3],
    [0.2, -0.3],
    ...bend([0.2, -0.3], [0.5, -0.3], [0.5, 0], 3),
    ...bend([0.5, 0], [0.5, 0.26], [0.26, 0.26], 3),
    [0.26, 0.36],
    [0.1, 0.5],
    [-0.5, 0.5],
  ],
  // Console under a cornice or a balcony.
  bracket: [
    [-0.5, -0.5],
    ...bend([-0.34, -0.5], [-0.14, -0.5], [-0.12, -0.3], 4),
    ...bend([-0.12, -0.3], [-0.1, 0.04], [0.2, 0.08], 5),
    ...bend([0.2, 0.08], [0.5, 0.08], [0.5, 0.3], 4),
    [0.5, 0.5],
    [-0.5, 0.5],
  ],
};
const quads = (list) => {
  const p = [];
  for (const [a, b, c, d] of list) p.push(...a, ...b, ...c, ...a, ...c, ...d);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
  g.computeVertexNormals();
  return g;
};
// A closed block between a rectangle at the back and one in front; its edges are bevelled. x0, x1: how much narrower it is below and above.
function block(bx, by, taper = 0) {
  const at = (x, y, z, s = 1) => [x * (1 - taper * (0.5 - y)) * s, y, z],
    r = (k, z, ix = 0, iy = 0) => {
      const x = 0.5 - ix,
        y = 0.5 - iy;
      return [at(-x, -y, z), at(x, -y, z), at(x, y, z), at(-x, y, z)][k];
    };
  const q = [[0, 1, 2, 3].map((k) => r(k, 0.5, bx, by))];
  for (let k = 0; k < 4; k++) {
    const n = (k + 1) % 4;
    q.push(
      [r(k, 0.2), r(n, 0.2), r(n, 0.5, bx, by), r(k, 0.5, bx, by)],
      [r(k, -0.5), r(n, -0.5), r(n, 0.2), r(k, 0.2)],
    );
  }
  return quads(q);
}
// Window surround, upright: stepped towards the opening on both edges.
function casing() {
  const s = run([
    [-0.5, -0.5],
    [0.1, -0.5],
    [0.1, -0.36],
    [0.34, -0.3],
    [0.5, -0.22],
    [0.5, 0.22],
    [0.34, 0.3],
    [0.1, 0.36],
    [0.1, 0.5],
    [-0.5, 0.5],
  ]);
  s.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.PI / 2));
  return s;
}
// Louvred shutter leaves, two of them side by side in one frame.
function louver() {
  const L = [];
  for (const x of [-0.46, 0.46]) L.push({ g: BOX, m: M(x, 0, 0, 0.08, 1, 1) });
  L.push({ g: BOX, m: M(0, 0, -0.35, 0.9, 0.98, 0.3) });
  for (const y of [-0.47, -0.02, 0.47]) L.push({ g: BOX, m: M(0, y, 0, 0.86, 0.06, 1) });
  for (let i = 0; i < 16; i++)
    if (i !== 7 && i !== 8) L.push({ g: BOX, m: M(0, -0.43 + i * 0.0573, 0.05, 0.86, 0.052, 0.34, 0.5) });
  return merge(L);
}
// A ventilator seen from above, under its guard; y is up.
function fan() {
  const L = [
    { g: new THREE.TorusGeometry(0.47, 0.03, 8, 28), m: M(0, 0.3, 0, 1, 1, 5, Math.PI / 2) },
    { g: CYL, m: M(0, 0.1, 0, 0.24, 0.7, 0.24) },
  ];
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    L.push({ g: BOX, m: new THREE.Matrix4().makeRotationY(a).multiply(M(0.26, 0.05, 0, 0.36, 0.07, 0.17, 0.5)) });
  }
  for (const r of [0.16, 0.27, 0.38])
    L.push({ g: new THREE.TorusGeometry(r, 0.007, 5, 24), m: M(0, 0.62, 0, 1, 1, 8, Math.PI / 2) });
  for (let i = 0; i < 4; i++) L.push({ g: BOX, m: M(0, 0.62, 0, 0.94, 0.08, 0.014, 0, (i * Math.PI) / 4) });
  return merge(L);
}
// Satellite dish, looking to +z and up.
function dish() {
  const p = [];
  for (let i = 0; i <= 7; i++) {
    const r = (0.46 * i) / 7;
    p.push(new THREE.Vector2(Math.max(r, 0.001), r * r * 0.62));
  }
  for (let i = 7; i >= 0; i--) {
    const r = (0.46 * i) / 7;
    p.push(new THREE.Vector2(Math.max(r, 0.001), r * r * 0.62 - 0.02));
  }
  const bowl = new THREE.LatheGeometry(p, 26),
    t = new THREE.Matrix4().makeRotationX(0.95);
  return merge([
    { g: bowl, m: M(0, 0.12, 0).multiply(t) },
    {
      g: CYL,
      m: M(0, 0.12, 0)
        .multiply(t)
        .multiply(M(0, 0.18, -0.1, 0.022, 0.42, 0.022, -0.5)),
    },
    {
      g: CYL,
      m: M(0, 0.12, 0)
        .multiply(t)
        .multiply(M(0, 0.38, 0, 0.07, 0.1, 0.07)),
    },
    { g: CYL, m: M(0, -0.2, -0.03, 0.05, 0.62, 0.05) },
    { g: BOX, m: M(0, -0.48, -0.03, 0.3, 0.04, 0.3) },
  ]);
}
export function masonry() {
  const g = {};
  for (const k in OUTLINES) g['m_' + k] = run(OUTLINES[k]);
  return {
    ...g,
    m_key: block(0.1, 0.06, 0.34),
    m_stone: block(0.05, 0.09),
    m_casing: casing(),
    m_louver: louver(),
    m_fan: fan(),
    m_dish: dish(),
  };
}
