// The museum of human culture: a dinosaur, the things humans left behind, and what the city believes they were for.
// curate() runs after the floor plan, like livedIn() in homes.js: its pieces come last on their floor and have random numbers of their own.
// RELICS, spine() and reading() are pure and tested in tests/. Labels (p.tag = [title, text]) can be read with E anywhere in the city.
import * as THREE from '../vendor/three/three.module.min.js';
import { merge } from '../vehicles/models.js';
import { tiny } from './upholstery.js';
import { PICTURES } from './art.js';

const BONE = 0xe3d6b8,
  GOLD = 0xc9a24a,
  RED = 0x8a2430,
  STONE = 0xefeae0,
  BRONZE = 0x6e4c2e,
  INK = 0x1f2326;

// ---------- The dinosaur ----------
// Where its back runs, from the tip of the tail (t 0) to the neck (t 1): [x forwards, y up, how thick].
const BACK = [
  [-3.45, 1.62, 0.03],
  [-2.7, 1.72, 0.05],
  [-1.9, 1.86, 0.08],
  [-1.0, 1.98, 0.12],
  [-0.1, 2.02, 0.16],
  [0.7, 2.02, 0.15],
  [1.3, 2.1, 0.14],
  [1.72, 2.36, 0.12],
  [1.98, 2.66, 0.1],
];
export function spine(t) {
  const n = BACK.length - 1,
    x = Math.min(0.99999, Math.max(0, t)) * n,
    i = Math.floor(x),
    f = x - i,
    P = (k) => BACK[Math.min(n, Math.max(0, k))],
    q = (k) => {
      const [a, b, c, d] = [P(i - 1)[k], P(i)[k], P(i + 1)[k], P(i + 2)[k]];
      return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);
    };
  return [q(0), q(1), q(2)];
}
const V = (x, y, z) => new THREE.Vector3(x, y, z),
  UP = V(0, 1, 0);
function rex() {
  const L = [],
    ball = new THREE.SphereGeometry(0.5, 9, 7),
    rod = new THREE.CylinderGeometry(0.5, 0.5, 1, 7, 1),
    tooth = new THREE.ConeGeometry(0.5, 1, 6);
  const knob = (p, sx, sy = sx, sz = sx, rz = 0) =>
    L.push({
      g: ball,
      m: new THREE.Matrix4().compose(p, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz)), V(sx, sy, sz)),
    });
  // A bone from a to b: a shaft that is thicker at both ends.
  const bone = (a, b, r, ends = 1.5) => {
    const d = b.clone().sub(a),
      l = d.length();
    L.push({
      g: rod,
      m: new THREE.Matrix4().compose(
        a.clone().add(b).multiplyScalar(0.5),
        new THREE.Quaternion().setFromUnitVectors(UP, d.divideScalar(l)),
        V(r * 2, l, r * 2),
      ),
    });
    if (ends) {
      knob(a, r * 2 * ends);
      knob(b, r * 2 * ends);
    }
  };
  const spike = (p, dir, r, l) =>
    L.push({
      g: tooth,
      m: new THREE.Matrix4().compose(
        p.clone().addScaledVector(dir, l / 2),
        new THREE.Quaternion().setFromUnitVectors(UP, dir),
        V(r * 2, l, r * 2),
      ),
    });
  // Vertebrae, with a crest above and, on the tail, one below.
  for (let i = 0; i <= 52; i++) {
    const t = i / 52,
      [x, y, r] = spine(t),
      [u, v] = spine(Math.min(1, t + 0.01)),
      [o, w] = spine(Math.max(0, t - 0.01)),
      a = Math.atan2(v - w, u - o),
      p = V(x, y, 0);
    knob(p, 0.115, r * 1.5, r * 1.5, a);
    if (i % 1 === 0) {
      bone(p, V(x - Math.sin(a) * 0.0 - 0.05, y + r * 1.55, 0), 0.018 + r * 0.1, 0);
      if (t < 0.46 && i > 3) bone(p, V(x - 0.07, y - r * 1.5, 0), 0.016, 0);
      if (t > 0.35) for (const s of [-1, 1]) bone(p, V(x - 0.03, y + r * 0.25, s * r * 1.25), 0.018, 0);
    }
  }
  // Ribs, longest behind the shoulder.
  for (let i = 0; i < 11; i++) {
    const t = 0.545 + i * 0.0265,
      [x, y] = spine(t),
      k = Math.sin(((i + 2.2) / 13) * Math.PI),
      W = 0.2 + 0.27 * k,
      H = 0.45 + 0.62 * k;
    for (const s of [-1, 1]) {
      let a = V(x, y, s * 0.05);
      for (let j = 1; j <= 7; j++) {
        const q = (j / 7) * 2.45,
          b = V(
            x - (0.1 * j) / 7 - 0.12 * Math.sin(q),
            y + 0.04 - H * (1 - Math.cos(q)) * 0.52,
            s * (0.05 + W * Math.sin(q)),
          );
        bone(a, b, 0.021 - 0.0012 * j, 0);
        a = b;
      }
    }
  }
  for (let i = 0; i < 6; i++)
    bone(V(0.35 + i * 0.16, 1.05 + i * 0.025, -0.16), V(0.4 + i * 0.16, 1.02 + i * 0.025, 0.16), 0.014, 0);
  // Hips.
  for (const s of [-1, 1]) {
    knob(V(-0.05, 1.95, s * 0.17), 0.92, 0.42, 0.05, 0.08);
    bone(V(0.05, 1.75, s * 0.16), V(0.42, 1.12, s * 0.05), 0.04);
    bone(V(-0.1, 1.75, s * 0.16), V(-0.62, 1.3, s * 0.06), 0.032);
    knob(V(0.45, 1.08, 0), 0.34, 0.09, 0.12, 0.15);
  }
  // Legs in mid-stride.
  for (const [s, A] of [
    [
      1,
      [
        [0, 1.78],
        [0.52, 1.22],
        [0.1, 0.66],
        [0.34, 0.13],
      ],
    ],
    [
      -1,
      [
        [0, 1.78],
        [0.18, 1.1],
        [-0.42, 0.62],
        [-0.3, 0.12],
      ],
    ],
  ]) {
    const z = [0.24, 0.34, 0.33, 0.33].map((v) => v * s),
      P = A.map((q, i) => V(q[0], q[1], z[i]));
    bone(P[0], P[1], 0.07);
    bone(P[1], P[2], 0.052);
    bone(P[1].clone().add(V(-0.04, 0, s * 0.05)), P[2].clone().add(V(0, 0.05, s * 0.04)), 0.022, 0);
    bone(P[2], P[3], 0.046);
    for (const k of [-1, 0, 1]) {
      const a = P[3],
        b = V(a.x + 0.22 - Math.abs(k) * 0.04, 0.055, a.z + k * 0.11),
        c = V(b.x + 0.12, 0.045, b.z + k * 0.05);
      bone(a, b, 0.03, 1.3);
      bone(b, c, 0.022, 1.3);
      spike(c, V(0.94, -0.1, k * 0.3).normalize(), 0.02, 0.1);
    }
  }
  // Tiny arms.
  for (const s of [-1, 1]) {
    knob(V(1.2, 1.72, s * 0.3), 0.4, 0.09, 0.05, 1.0);
    const a = V(1.36, 1.55, s * 0.27),
      b = V(1.3, 1.3, s * 0.31),
      c = V(1.5, 1.24, s * 0.29);
    bone(a, b, 0.024);
    bone(b, c, 0.018);
    for (const k of [-1, 1]) spike(c, V(0.8, -0.5, k * 0.3).normalize(), 0.013, 0.1);
  }
  // The skull: struts round its openings, and a jaw that hangs open.
  const Q = (x, y, z) => V(1.96 + x, 2.72 + y, z);
  for (const s of [-1, 1]) {
    const p = {
      back: Q(-0.02, 0.16, s * 0.17),
      brow: Q(0.3, 0.25, s * 0.15),
      nose: Q(0.8, 0.17, s * 0.07),
      tip: Q(1.02, 0.02, s * 0.045),
      lip: Q(0.72, -0.08, s * 0.1),
      cheek: Q(0.34, -0.13, s * 0.16),
      joint: Q(0.02, -0.16, s * 0.18),
    };
    for (const [a, b, r] of [
      ['back', 'brow', 0.04],
      ['brow', 'nose', 0.044],
      ['nose', 'tip', 0.046],
      ['tip', 'lip', 0.04],
      ['lip', 'cheek', 0.04],
      ['cheek', 'joint', 0.032],
      ['joint', 'back', 0.036],
      ['brow', 'cheek', 0.03],
      ['nose', 'lip', 0.028],
    ])
      bone(p[a], p[b], r, 1.15);
    bone(Q(0.14, 0.22, s * 0.165), Q(0.12, -0.14, s * 0.175), 0.024, 0);
    const j = [Q(0.0, -0.2, s * 0.17), Q(0.38, -0.46, s * 0.14), Q(0.86, -0.47, s * 0.06)];
    bone(j[0], j[1], 0.044, 1.1);
    bone(j[1], j[2], 0.036, 1.1);
    for (let i = 0; i < 9; i++) {
      const t = i / 8,
        a = t < 0.5 ? p.cheek.clone().lerp(p.lip, t * 2) : p.lip.clone().lerp(p.tip, t * 2 - 1);
      spike(a, V(-0.15, -1, 0).normalize(), 0.017, 0.085 + 0.05 * Math.sin(t * 9 + 1));
      spike(j[1].clone().lerp(j[2], t), V(-0.12, 1, 0).normalize(), 0.014, 0.075 + 0.03 * Math.sin(t * 7));
    }
  }
  for (const [x, y, w] of [
    [0.3, 0.25, 0.3],
    [0.55, 0.21, 0.22],
    [0.8, 0.17, 0.14],
    [1.02, 0.02, 0.09],
    [-0.02, 0.16, 0.34],
    [0.86, -0.47, 0.12],
  ])
    bone(Q(x, y, -w / 2), Q(x, y, w / 2), 0.034, 0);
  knob(Q(0.06, 0.02, 0), 0.26, 0.24, 0.26);
  return merge(L);
}
export const museumGeometry = () => ({
  x_rex: rex(),
  x_ring: new THREE.TorusGeometry(0.5, 0.012, 8, 72),
  x_rope: new THREE.TubeGeometry(
    new THREE.QuadraticBezierCurve3(V(-0.5, 0, 0), V(0, -0.48, 0), V(0.5, 0, 0)),
    12,
    0.021,
    6,
  ),
});

// ---------- What humans left behind ----------
// [title, what the label says, how it is built around the middle of the cushion, y = 0 being its top]
export const RELICS = [
  [
    'The Bread Launcher',
    'Every morning humans loaded two slices and waited in fear. Range: 30 centimetres.',
    (I) => {
      I.g('f_block', 0, 0.13, 0, 0.34, 0.22, 0.19, 0xc9cdcf, 'chrome');
      for (const k of [-0.035, 0.035]) I.b(0, 0.245, k, 0.25, 0.01, 0.025, INK, 'plain');
      I.b(0, 0.275, -0.035, 0.2, 0.1, 0.02, 0xc98a45, 'fabric');
      I.b(0.18, 0.17, 0, 0.03, 0.02, 0.05, INK, 'plain');
      I.g('cyl', 0.176, 0.09, 0, 0.05, 0.012, 0.05, 0x3a3e41, 'metal', 0, 0, Math.PI / 2);
    },
  ],
  [
    'Idol of the Bath',
    'Worshipped in warm water, once a day. It squeaks when it is pleased.',
    (I) => {
      I.g('ball', 0, 0.11, -0.02, 0.24, 0.2, 0.3, 0xf2c02e, 'ceramic');
      I.g('ball', 0, 0.26, 0.07, 0.17, 0.16, 0.17, 0xf2c02e, 'ceramic');
      I.g('ball', 0, 0.245, 0.165, 0.09, 0.035, 0.08, 0xe2702a, 'ceramic');
      for (const k of [-1, 1]) {
        I.g('ball', k * 0.055, 0.285, 0.135, 0.028, 0.034, 0.02, INK, 'plain');
        I.g('ball', k * 0.115, 0.13, -0.03, 0.05, 0.11, 0.18, 0xe2ae22, 'ceramic');
      }
      I.g('ball', 0, 0.18, -0.17, 0.1, 0.08, 0.09, 0xf2c02e, 'ceramic');
    },
  ],
  [
    'Portable Roof',
    'For one human. Turns inside out to show that the wind has won.',
    (I) => {
      I.g('cone', 0, 0.46, 0, 0.62, 0.2, 0.62, 0xa8322c, 'fabric');
      for (let i = 0; i < 8; i++)
        I.g(
          'cyl',
          Math.cos(i * 0.785) * 0.15,
          0.462,
          Math.sin(i * 0.785) * 0.15,
          0.008,
          0.36,
          0.008,
          0x5a1614,
          'plain',
          Math.sin(i * 0.785) * 1.0,
          0,
          -Math.cos(i * 0.785) * 1.0,
        );
      I.g('cyl', 0, 0.28, 0, 0.016, 0.54, 0.016, 0x8a6240, 'wood');
      I.g('cyl', 0, 0.57, 0, 0.012, 0.05, 0.012, GOLD, 'chrome');
      I.g('ball', 0.02, 0.02, 0, 0.05, 0.04, 0.03, 0x8a6240, 'wood');
    },
  ],
  [
    'Morning Alarm',
    'It screamed until it was hit. Then the human got up. We do not know who won.',
    (I) => {
      I.g('f_disc', 0, 0.17, 0, 0.28, 0.1, 0.28, 0x3f8a86, 'ceramic', Math.PI / 2);
      I.g('f_disc', 0, 0.17, 0.052, 0.235, 0.006, 0.235, 0xf6f1e2, 'plain', Math.PI / 2);
      for (let i = 0; i < 12; i++)
        I.b(
          Math.sin(i * 0.5236) * 0.1,
          0.17 + Math.cos(i * 0.5236) * 0.1,
          0.057,
          0.01,
          0.016,
          0.003,
          INK,
          'plain',
          0,
          0,
          -i * 0.5236,
        );
      I.b(-0.022, 0.195, 0.061, 0.012, 0.075, 0.003, INK, 'plain', 0, 0, 0.42);
      I.b(0.034, 0.18, 0.062, 0.01, 0.085, 0.003, INK, 'plain', 0, 0, -1.25);
      for (const k of [-1, 1]) {
        I.g('ball', k * 0.09, 0.325, 0, 0.11, 0.09, 0.09, GOLD, 'chrome');
        I.g('cyl', k * 0.08, 0.03, 0, 0.02, 0.07, 0.02, GOLD, 'chrome', 0, 0, k * 0.4);
      }
      I.g('cyl', 0, 0.35, 0, 0.012, 0.05, 0.012, GOLD, 'chrome');
      I.g('ball', 0, 0.37, 0, 0.034, 0.034, 0.034, GOLD, 'chrome');
    },
  ],
  [
    'Ceremonial Hat',
    'Worn by roads. Placed wherever nothing is happening.',
    (I) => {
      I.g('f_block', 0, 0.02, 0, 0.34, 0.035, 0.34, 0xe2602a, 'plain');
      I.g('cone', 0, 0.28, 0, 0.25, 0.5, 0.25, 0xe2602a, 'plain');
      for (const [y, w] of [
        [0.17, 0.192],
        [0.31, 0.122],
      ])
        I.g('cyl', 0, y, 0, w, 0.055, w - 0.0, 0xf4f2ea, 'plain');
    },
  ],
  [
    'Garden Guardian',
    'Humans were afraid of their lawns and left somebody outside to watch them.',
    (I) => {
      I.b(0, 0.12, 0, 0.22, 0.22, 0.18, 0x3a6aa0, 'fabric');
      for (const k of [-1, 1]) {
        I.b(k * 0.06, 0.03, 0.03, 0.09, 0.07, 0.15, 0x5a3a24, 'fabric');
        I.b(k * 0.13, 0.15, 0.02, 0.07, 0.17, 0.08, 0x3a6aa0, 'fabric');
      }
      I.g('ball', 0, 0.27, 0.0, 0.17, 0.16, 0.16, 0xe6b08a, 'plain');
      I.b(0, 0.215, 0.065, 0.15, 0.15, 0.08, 0xf4f2ea, 'fabric');
      I.g('ball', 0, 0.28, 0.085, 0.045, 0.04, 0.04, 0xd88a6a, 'plain');
      I.g('cone', 0, 0.42, 0, 0.18, 0.26, 0.18, 0xc8322a, 'plain');
      for (const k of [-1, 1]) I.g('ball', k * 0.04, 0.3, 0.072, 0.018, 0.02, 0.01, INK, 'plain');
    },
  ],
  [
    'Hand Computer (Extinct)',
    'Humans stroked it all day. It rarely stroked back.',
    (I) => {
      I.b(0, 0.2, 0, 0.16, 0.32, 0.018, INK, 'plain', -0.22);
      I.b(0, 0.2, 0.012, 0.145, 0.29, 0.004, 0x3f7ab0, 'screen', -0.22);
      for (let i = 0; i < 12; i++)
        I.b(
          -0.045 + (i % 3) * 0.045,
          0.285 - (i >> 2) * 0.0 - Math.floor(i / 3) * 0.05,
          0.015 - Math.floor(i / 3) * -0.011 + 0.018,
          0.03,
          0.03,
          0.003,
          [0xe2602a, 0xf2c02e, 0x4fa05a, 0xf4f2ea][i % 4],
          'screen',
          -0.22,
        );
      I.b(0, 0.03, -0.03, 0.18, 0.05, 0.12, 0x8a6240, 'wood');
    },
  ],
  [
    'Wooden Belly With Strings',
    'Hold it and look sad: other humans will come closer.',
    (I) => {
      I.g('f_disc', 0, 0.14, 0, 0.27, 0.07, 0.27, 0xb8743a, 'wood', Math.PI / 2);
      I.g('f_disc', 0, 0.31, 0, 0.21, 0.07, 0.21, 0xb8743a, 'wood', Math.PI / 2);
      I.g('cyl', 0, 0.255, 0.037, 0.075, 0.004, 0.075, INK, 'plain', Math.PI / 2);
      I.b(0, 0.56, 0.02, 0.036, 0.42, 0.025, 0x4a2f1e, 'wood');
      I.b(0, 0.79, 0.015, 0.055, 0.09, 0.02, 0x4a2f1e, 'wood');
      for (let i = 0; i < 4; i++) I.b(-0.012 + i * 0.008, 0.46, 0.042, 0.002, 0.62, 0.002, 0xe6e8e9, 'chrome');
      I.b(0, 0.11, 0.042, 0.09, 0.016, 0.014, 0x2a1c14, 'wood');
    },
  ],
  [
    'Left Shoe',
    'The right one is in another museum. We are not on speaking terms.',
    (I) => {
      I.b(0, 0.07, 0, 0.13, 0.09, 0.36, 0xe9e6dc, 'fabric');
      I.b(0, 0.14, -0.08, 0.13, 0.15, 0.19, 0xc8322a, 'fabric');
      I.b(0, 0.022, 0, 0.14, 0.035, 0.38, 0xf6f4ee, 'plain');
      for (let i = 0; i < 4; i++) I.b(0, 0.125 - i * 0.011, 0.015 + i * 0.035, 0.075, 0.01, 0.012, 0xf6f4ee, 'plain');
      I.b(0, 0.2, -0.075, 0.09, 0.05, 0.11, INK, 'fabric');
    },
  ],
  [
    'Cup, Holding Nothing',
    'Awarded to the human who was least bad at something.',
    (I) => {
      I.b(0, 0.05, 0, 0.18, 0.1, 0.18, 0x2a1c14, 'wood');
      I.g('cyl', 0, 0.14, 0, 0.035, 0.1, 0.035, GOLD, 'chrome');
      I.g('f_bowl', 0, 0.27, 0, 0.24, 0.2, 0.24, GOLD, 'chrome');
      for (const k of [-1, 1]) I.g('x_ring', k * 0.125, 0.29, 0, 0.13, 0.14, 0.9, GOLD, 'chrome');
      I.b(0, 0.05, 0.092, 0.1, 0.045, 0.004, GOLD, 'chrome');
    },
  ],
];
const label = (I, x, y, z, w = 0.34) => {
  I.b(x, y, z, w, 0.16, 0.02, 0xf4f1e6, 'plain', -0.5);
  I.b(x - w * 0.05, y + 0.035, z + 0.001, w * 0.66, 0.014, 0.022, INK, 'plain', -0.5);
  for (let i = 0; i < 3; i++)
    I.b(
      x - w * 0.02 * i,
      y + 0.003 - i * 0.026,
      z + 0.012 - i * 0.013 + 0.004,
      w * (0.76 - i * 0.08),
      0.006,
      0.012,
      0x8a8a84,
      'plain',
      -0.5,
    );
};
// A red rope on brass posts through the points [x, z].
const ropes = (I, P) => {
  for (const [x, z] of P) {
    I.g('f_disc', x, 0.02, z, 0.3, 0.04, 0.3, GOLD, 'chrome');
    I.g('cyl', x, 0.48, z, 0.045, 0.92, 0.045, GOLD, 'chrome');
    I.g('ball', x, 0.97, z, 0.09, 0.09, 0.09, GOLD, 'chrome');
  }
  for (let i = 1; i < P.length; i++) {
    const [a, b] = P[i - 1],
      [c, d] = P[i];
    I.g(
      'x_rope',
      (a + c) / 2,
      0.86,
      (b + d) / 2,
      Math.hypot(c - a, d - b),
      1,
      1,
      RED,
      'carpet',
      0,
      Math.atan2(b - d, c - a),
    );
  }
};

export const MUSEUM_ITEMS = {
  rex: [
    'Dinosaur skeleton',
    7.7,
    3.5,
    2.9,
    (I) => {
      I.b(0, 0.09, 0, 7.3, 0.18, 2.3, 0x3a3632, 'wood');
      I.b(0, 0.19, 0, 7.1, 0.03, 2.1, 0xb9a27c, 'concrete');
      for (let i = 0; i < 16; i++)
        I.g(
          'ball',
          -3.2 + i * 0.42,
          0.2,
          (((i * 0.37) % 1) - 0.5) * 1.8,
          0.16 + 0.1 * (i % 3),
          0.08,
          0.14,
          0x9a8a6c,
          'concrete',
        );
      I.g('x_rex', 0.45, 0.22, 0, 1, 1, 1, BONE, 'plain');
      for (const x of [-1.6, 0.5, 1.7])
        I.g('cyl', x + 0.45, 1.05 + (x > 1 ? 0.45 : 0), 0, 0.035, 1.75 + (x > 1 ? 0.95 : 0), 0.035, INK, 'metal');
      ropes(I, [
        [-3.75, 1.35],
        [-1.9, 1.35],
        [0, 1.35],
        [1.9, 1.35],
        [3.75, 1.35],
      ]);
      ropes(I, [
        [-3.75, -1.35],
        [-1.9, -1.35],
        [0, -1.35],
        [1.9, -1.35],
        [3.75, -1.35],
      ]);
      I.b(2.4, 0.5, 1.3, 0.06, 0.95, 0.06, INK, 'metal');
      label(I, 2.4, 1.02, 1.32, 0.5);
      for (const x of [-2.6, 0, 2.6])
        for (const k of [-1, 1]) I.b(x, 0.21, k * 0.98, 0.16, 0.06, 0.06, 0xffe9c4, 'glow');
      I.tag([
        'The Previous Landlord',
        'It owned the whole city and ate its tenants. Its arms were too short to sign the contract.',
      ]);
      for (const x of [-2.2, 0.2, 2.9])
        for (const k of [-1, 1]) I.spot('look', x, k * 1.75, k > 0 ? 2 : 0, { front: 0 });
    },
    { fc: 0.9, bc: 0.9 },
  ],
  orrery: [
    'Model of the heavens',
    3.2,
    3.0,
    3.2,
    (I) => {
      I.g('f_disc', 0, 0.1, 0, 2.9, 0.2, 2.9, 0x2a2622, 'wood');
      I.g('f_disc', 0, 0.21, 0, 2.75, 0.02, 2.75, 0x1c2c44, 'plain');
      I.g('cyl', 0, 0.85, 0, 0.1, 1.3, 0.1, GOLD, 'chrome');
      I.g('f_vase', 0, 0.42, 0, 0.4, 0.45, 0.4, GOLD, 'chrome');
      I.g('ball', 0, 1.62, 0, 0.46, 0.46, 0.46, 0xffd98a, 'glow');
      for (const [r, a, tilt, s, c] of [
        [0.45, 0.6, 0.1, 0.1, 0xb8866a],
        [0.68, 2.3, -0.12, 0.15, 0xe2c890],
        [0.92, 4.1, 0.08, 0.16, 0x3f7fc0],
        [1.16, 5.4, -0.06, 0.13, 0xc85a34],
        [1.42, 1.4, 0.14, 0.3, 0xd8a86a],
      ]) {
        I.g('x_ring', 0, 1.62, 0, r * 2, r * 2, 1.2, GOLD, 'chrome', Math.PI / 2 + tilt);
        const x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          y = 1.62 - z * Math.sin(tilt);
        I.g('ball', x, y, z * Math.cos(tilt), s, s, s, c, 'ceramic');
        if (r > 1.3) {
          I.g('x_ring', x, y, z, s * 2, s * 2, 3, 0xe9d8b0, 'chrome', Math.PI / 2 - 0.3);
        }
        if (c === 0x3f7fc0) {
          I.g('ball', x + 0.14, y + 0.06, z, 0.045, 0.045, 0.045, 0xd8d8d2, 'ceramic');
          I.g('ball', x - 0.02, y + 0.045, z + 0.03, 0.1, 0.08, 0.1, 0x5a9a5a, 'ceramic');
        }
      }
      I.b(0, 0.5, 1.42, 0.05, 0.6, 0.05, INK, 'metal');
      label(I, 0, 0.84, 1.44, 0.4);
      I.tag(['Where We Parked', 'The blue one, third from the lamp. Please remember it this time.']);
      for (let k = 0; k < 4; k++)
        I.spot('look', [0, 1, 0, -1][k] * 2.0, [1, 0, -1, 0][k] * 2.0, [2, 3, 0, 1][k], { front: 0 });
    },
    { fc: 0.9, bc: 0.9 },
  ],
  diorama: [
    'Human habitat',
    4.6,
    2.7,
    3.0,
    (I) => {
      I.b(0, 0.08, -0.1, 4.4, 0.16, 2.6, 0x3a3632, 'wood');
      I.b(0, 0.17, -0.1, 4.3, 0.02, 2.5, 0xb98d64, 'planks');
      I.b(0, 1.4, -1.36, 4.4, 2.5, 0.08, 0xd9b8a0, 'paint');
      I.b(-2.16, 1.4, -0.5, 0.08, 2.5, 1.7, 0xd9b8a0, 'paint');
      I.b(0, 0.3, -1.3, 4.3, 0.22, 0.03, 0xf4f1e8, 'paint');
      I.b(0.55, 1.55, -1.31, 1.2, 1.0, 0.03, 0xf4f1e8, 'paint');
      I.b(0.55, 1.55, -1.292, 1.08, 0.88, 0.01, 0x9fc6d8, 'screen');
      I.b(0.55, 1.3, -1.285, 1.08, 0.36, 0.01, 0x6f9a5a, 'screen');
      for (const k of [-1, 0, 1]) I.b(0.55 + k * 0.55, 1.55, -1.28, 0.035, 0.95, 0.02, 0xf4f1e8, 'paint');
      for (const k of [-1, 1])
        for (let i = 0; i < 4; i++)
          I.g('cyl', 0.55 + k * (0.68 + i * 0.06), 1.45, -1.26, 0.08, 1.45, 0.08, 0xb8402e, 'fabric');
      I.b(0.35, 0.19, 0.15, 2.5, 0.02, 1.5, 0x6a4a5a, 'carpet');
      I.b(0.35, 0.205, 0.15, 2.2, 0.02, 1.2, 0xd8c8a8, 'carpet');
      for (const k of [-1, 1]) {
        I.b(0.55 + k * 0.4, 0.46, -0.62, 0.8, 0.22, 0.7, 0x6f7a5a, 'fabric');
        I.b(0.55 + k * 0.4, 0.74, -0.92, 0.8, 0.5, 0.24, 0x6f7a5a, 'fabric', -0.12);
        I.b(0.55 + k * 0.9, 0.52, -0.66, 0.22, 0.46, 0.78, 0x6f7a5a, 'fabric');
      }
      I.g('f_pillow', 0.25, 0.74, -0.7, 0.4, 0.38, 0.18, 0xe2a03a, 'fabric', -0.3);
      I.b(0.45, 0.5, 0.42, 0.95, 0.04, 0.5, 0x8a6240, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', 0.45 + a * 0.4, 0.34, 0.42 + b * 0.18, 0.05, 0.3, 0.05, 0x8a6240, 'wood');
      I.g('cyl', 0.62, 0.565, 0.4, 0.08, 0.09, 0.08, 0xf4f1e8, 'ceramic');
      I.b(0.2, 0.54, 0.44, 0.24, 0.03, 0.17, 0xc8322a, 'plain', 0, 0.3);
      I.g('f_bowl', 0.38, 0.55, 0.3, 0.18, 0.07, 0.18, 0x7f9aa0, 'ceramic');
      I.b(-1.55, 0.42, -0.55, 0.62, 0.46, 0.5, 0x7a5236, 'wood');
      I.b(-1.55, 0.88, -0.55, 0.56, 0.44, 0.44, 0x4a3424, 'wood', 0, 0.5);
      I.b(-1.44, 0.89, -0.335, 0.38, 0.32, 0.02, 0x7a8a80, 'screen', 0, 0.5);
      for (const k of [-1, 1])
        I.g('cyl', -1.55 + k * 0.09, 1.25, -0.55, 0.01, 0.4, 0.01, 0xc9cdcf, 'chrome', 0, 0, k * -0.45);
      I.g('cyl', 1.85, 0.95, -0.85, 0.03, 1.5, 0.03, GOLD, 'chrome');
      I.g('f_shade', 1.85, 1.75, -0.85, 0.46, 0.32, 0.46, 0xffdfa8, 'glow');
      I.g('f_disc', 1.85, 0.2, -0.85, 0.3, 0.03, 0.3, GOLD, 'chrome');
      ropes(I, [
        [-2.2, 1.32],
        [-0.75, 1.32],
        [0.75, 1.32],
        [2.2, 1.32],
      ]);
      I.b(-1.45, 0.5, 1.28, 0.05, 0.95, 0.05, INK, 'metal');
      label(I, -1.45, 1.0, 1.3, 0.42);
      I.tag([
        'Humans in the Wild',
        'A complete nest with sofa. The humans themselves were out on the day we collected it.',
      ]);
      for (const x of [-1.4, 0, 1.4]) I.spot('look', x, 1.75, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  relic: [
    'Museum piece',
    0.72,
    1.95,
    0.72,
    (I, r, o) => {
      const [title, text, build] = RELICS[(o.no || 0) % RELICS.length];
      I.b(0, 0.03, 0, 0.7, 0.06, 0.7, INK, 'plain');
      I.b(0, 0.53, 0, 0.62, 0.96, 0.62, o.no % 2 ? 0xf0ede4 : 0x2f4a4c, 'paint');
      I.b(0, 1.02, 0, 0.68, 0.03, 0.68, 0xf0ede4, 'marble');
      I.g('f_disc', 0, 1.05, 0, 0.5, 0.035, 0.5, RED, 'fabric');
      // Relics are small things: a little larger than life here, so that they can be seen from the door.
      const k = title.startsWith('Wooden') ? 0.86 : 1.12,
        J = {
          b: (x, y, z, a, b, c, ...q) => I.b(x * k, 1.066 + y * k, z * k, a * k, b * k, c * k, ...q),
          g: (g, x, y, z, a, b, c, ...q) => I.g(g, x * k, 1.066 + y * k, z * k, a * k, b * k, c * k, ...q),
        };
      build(J);
      I.b(0, 1.45, 0, 0.64, 0.8, 0.64, 0x5f7070, 'glass');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.b(a * 0.32, 1.45, b * 0.32, 0.012, 0.82, 0.012, GOLD, 'chrome');
      label(I, 0, 0.9, 0.33, 0.3);
      I.tag([title, text]);
      I.spot('look', 0, 0.95, 2, { front: 0 });
    },
    { fc: 0.9, bc: 0.4 },
  ],
  bench: [
    'Gallery bench',
    1.8,
    0.48,
    0.6,
    (I) => {
      I.b(0, 0.4, 0, 1.78, 0.16, 0.58, RED, 'fabric');
      for (const k of [-1, 1]) {
        I.b(k * 0.7, 0.17, 0, 0.05, 0.34, 0.5, GOLD, 'chrome');
      }
      for (const k of [-1, 1]) I.spot('wait', k * 0.45, 0.05, 0, { h: 0.48, front: 0.7 });
    },
    { fc: 0.4, bc: 0.4 },
  ],
  screenwall: [
    'Gallery wall',
    3.6,
    2.8,
    0.34,
    (I, r, o) => {
      I.b(0, 1.45, 0, 3.6, 2.7, 0.26, o.c ?? 0x3f5a5e, 'paint');
      I.b(0, 0.06, 0, 3.64, 0.12, 0.32, INK, 'plain');
      I.b(0, 2.82, 0, 3.64, 0.05, 0.32, 0xf0ede4, 'paint');
      for (const s of [1, -1])
        for (const u of [-0.88, 0.88])
          canvas(
            I,
            u,
            1.62,
            s * 0.135,
            u * o.flip < 0 ? 1.05 : 1.3,
            u * o.flip < 0 ? 1.3 : 0.95,
            (o.no || 0) + (s > 0 ? 0 : 2) + (u > 0 ? 1 : 0),
            s,
          );
      for (const s of [1, -1])
        for (const u of [-0.88, 0.88])
          I.mark(u, s * 0.15, PICTURES[((o.no || 0) + (s > 0 ? 0 : 2) + (u > 0 ? 1 : 0)) % PICTURES.length]);
      for (const u of [-0.88, 0.88]) {
        I.spot('look', u, 1.5, 2, { front: 0 });
        I.spot('look', u, -1.5, 0, { front: 0 });
      }
    },
    { fc: 1.1, bc: 1.1 },
  ],
};
// A framed picture, w by h, on the side s (1 or -1) of a wall.
export function canvas(I, x, y, z, w, h, k, s = 1, wood = null) {
  const g = wood ?? 0xb8893a,
    m = wood === null ? 'chrome' : 'wood',
    ry = s > 0 ? 0 : Math.PI;
  I.b(x, y, z, w + 0.15, h + 0.15, 0.03, wood ?? 0x6a4a24, 'wood');
  for (const e of [-1, 1]) {
    I.b(x + e * (w / 2 + 0.045), y, z + s * 0.022, 0.085, h + 0.17, 0.045, g, m);
    I.b(x, y + e * (h / 2 + 0.045), z + s * 0.022, w + 0.17, 0.085, 0.045, g, m);
    I.b(x + e * (w / 2 + 0.01), y, z + s * 0.03, 0.022, h + 0.02, 0.02, wood === null ? 0xe2c078 : 0xe9dfc8, m);
    I.b(x, y + e * (h / 2 + 0.01), z + s * 0.03, w + 0.02, 0.022, 0.02, wood === null ? 0xe2c078 : 0xe9dfc8, m);
    if (wood === null)
      for (const f of [-1, 1])
        I.g('ball', x + e * (w / 2 + 0.045), y + f * (h / 2 + 0.045), z + s * 0.035, 0.1, 0.1, 0.05, g, m);
  }
  I.g('pane', x, y, z + s * 0.026, w, h, 1, I.hue(k), 'art', 0, ry);
  I.b(x + s * (w / 2 + 0.2), y - h / 2 + 0.08, z + s * 0.002, 0.13, 0.085, 0.012, 0xf6f3ea, 'plain');
}

// ---------- Hanging the exhibition ----------
// Looks for room for one piece, from the places that suit it best (nearest to `near`), turned as in ks. free(u, v) can rule out places.
export const placer =
  ({ hw, hd, put, q, free = () => true }) =>
  (kind, o, ks = [0, 1], near = [0, 0]) => {
    const c = [],
      room = [-hw, hw, -hd, hd];
    for (let u = -hw + 1; u <= hw - 1; u += 0.7)
      for (let v = -hd + 1; v <= hd - 1; v += 0.7) c.push([Math.hypot(u - near[0], v - near[1]) + q() * 0.6, u, v]);
    c.sort((a, b) => a[0] - b[0]);
    for (const k of ks)
      for (const [, u, v] of c) {
        if (!free(u, v)) continue;
        const p = put(kind, u, v, k, { ...o, room, r: q });
        if (p) return p;
      }
    return null;
  };
export function curate(E, ch, b, { f, y, h, hw, hd, lv, put }) {
  const q = tiny(b.seed + f * 577 + 3),
    place = placer({ hw, hd, put, q });
  const big =
      f === 0
        ? ['rex', 'orrery']
        : [
            ['orrery', 'diorama'],
            ['diorama', 'orrery'],
          ][f % 2],
    hall = [hw * 0.2, -hd * 0.45];
  let has = null;
  for (const kind of big)
    if (!has && (has = place(kind, {}, [0, 1], hall))) {
      E.addLight(ch, has.x, y + h - 0.9, has.z, b, 0xfff0d8);
    }
  let no = ((b.seed + f * 5) % RELICS.length) | 0,
    art = (b.seed + f * 7) % PICTURES.length;
  for (const at of [
    [hw * 0.35, hd * 0.25],
    [-hw * 0.6, hd * 0.2],
    [hw * 0.3, hd * 0.6],
  ]) {
    const p = place(
      'screenwall',
      { no: art, flip: q() < 0.5 ? 1 : -1, c: [0x3f5a5e, 0x7a3a38, 0x4a4f66][Math.floor(q() * 3)] },
      [1, 0],
      at,
    );
    if (p) art += 4;
  }
  for (let i = 0; i < 6; i++) {
    const p = place('relic', { no }, [Math.floor(q() * 4)], [(q() - 0.5) * hw * 1.7, (q() - 0.5) * hd * 1.7]);
    if (p) no++;
  }
  for (let i = 0; i < 3; i++)
    place('bench', {}, [i % 2, 1 - (i % 2)], [(q() - 0.5) * hw * 1.4, (q() - 0.5) * hd * 1.4]);
}

// ---------- Reading ----------
// The label the player stands before: of all pieces with one (p.tag) or several (p.tags, each with its place), the nearest that lies in front of them. d: how far they can read.
export function reading(list, x, y, z, yaw, d = 1.7) {
  let best = null,
    at = d;
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    look = (q, cx, cz) => {
      const dx = cx - x,
        dz = cz - z,
        l = Math.hypot(dx, dz);
      if (l < at && (l < 0.05 || (dx * fx + dz * fz) / l > 0.72)) {
        at = l;
        best = q;
      }
    };
  for (const p of list) {
    if ((!p.tag && !p.tags) || !p.alive || p.occupied || y < p.y - p.h / 2 - 1.2 || y > p.y + p.h / 2) continue;
    if (p.tag)
      look(p, Math.min(p.x + p.w / 2, Math.max(p.x - p.w / 2, x)), Math.min(p.z + p.d / 2, Math.max(p.z - p.d / 2, z)));
    else for (const q of p.tags) look(q, q.x, q.z);
  }
  return best;
}
export class Labels {
  constructor(E) {
    this.E = E;
    this.at = null;
    this.t = 0;
  }
  near() {
    const E = this.E,
      p = E.player,
      now = performance.now();
    if (now - this.t > 150) {
      this.t = now;
      this.at = null;
      for (const ch of E.localChunks(p.x, p.z, 0)) {
        const q = reading(ch.parts, p.x, p.y, p.z, p.yaw);
        if (q) {
          this.at = q;
          break;
        }
      }
    }
    return this.at;
  }
  hint() {
    return 'E · Read “' + this.at.tag[0] + '”';
  }
  interact() {
    this.t = 0;
    const p = this.near();
    if (!p) return false;
    this.E.speak({ name: p.tag[0], what: 'Label', line: p.tag[1] }, 7);
    return true;
  }
}
