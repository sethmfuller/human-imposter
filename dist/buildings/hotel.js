// Hotels: a lobby with a fountain and a great chandelier, corridors, and rooms with a bath and a suitcase that was packed by somebody who has never travelled.
// furnishHotel() runs after the floor plan, like workplace() in offices.js: its pieces come last on their floor and have random numbers of their own.
// chambers() is pure and tested in tests/: where the guest rooms are. It repeats the plan `rooms` in purposes.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { tiny } from './upholstery.js';
import { placer, canvas } from './museum.js';
import { show } from './film.js';

const GOLD = 0xc9a24a,
  WALNUT = 0x4a2f20,
  CREAM = 0xf1e7d2,
  WINE = 0x6a2434,
  DARK = 0x24201e;
export function chambers(hw, hd, lv) {
  const v1 = lv + 1.35,
    n = Math.max(1, Math.floor((hd - v1) / 4.6)),
    L = (hd - v1) / n,
    out = [];
  for (let i = 0; i < n; i++)
    for (const k of [-1, 1]) {
      const a = v1 + i * L,
        c = a + L;
      out.push({
        side: k < 0 ? 'w' : 'e',
        i,
        room: k < 0 ? [-hw, -0.88, a + 0.08, c - 0.08] : [0.88, hw, a + 0.08, c - 0.08],
      });
    }
  return out;
}
export const hotelGeometry = () => ({
  x_basin: new THREE.LatheGeometry(
    [
      [0, 0],
      [0.46, 0],
      [0.47, 0.1],
      [0.44, 0.18],
      [0.45, 0.55],
      [0.5, 0.72],
      [0.5, 1],
      [0.455, 1],
      [0.44, 0.8],
      [0, 0.78],
    ].map((p) => new THREE.Vector2(...p)),
    48,
  ),
  x_tub: (() => {
    const g = new THREE.LatheGeometry(
      [
        [0, 0],
        [0.3, 0.0],
        [0.4, 0.12],
        [0.46, 0.5],
        [0.47, 0.9],
        [0.5, 1],
        [0.46, 1.0],
        [0.43, 0.9],
        [0.41, 0.5],
        [0.35, 0.2],
        [0, 0.14],
      ].map((p) => new THREE.Vector2(...p)),
      32,
    );
    return g;
  })(),
});

const suitcase = (I, x, y, z, w, h, d, c, ry = 0) => {
  I.g('f_block', x, y + h / 2, z, w, h, d, c, 'fabric', 0, ry);
  for (const s of [-1, 1])
    I.g(
      'f_block',
      x + Math.cos(ry) * s * w * 0.3,
      y + h / 2,
      z - Math.sin(ry) * s * w * 0.3,
      w * 0.07,
      h * 1.02,
      d * 1.02,
      0x3a2418,
      'fabric',
      0,
      ry,
    );
  I.b(x, y + h + 0.02, z, w * 0.24, 0.025, 0.03, 0x3a2418, 'plain', 0, ry);
};
const tub = (I, x, z, k, c) => {
  const a = (k * Math.PI) / 2;
  I.g('f_tub', x, 0.4, z, 0.82, 0.8, 0.8, c, 'fabric', 0, a);
  I.g('f_cushion', x, 0.4, z, 0.56, 0.16, 0.56, c, 'fabric', 0, a);
  I.g('f_pillow', x - Math.sin(a) * 0.2, 0.6, z - Math.cos(a) * 0.2, 0.38, 0.32, 0.14, GOLD, 'fabric', 0, a);
  I.spot(k % 2 ? 'chatSit' : 'read', x + Math.sin(a) * 0.03, z + Math.cos(a) * 0.03, k, { h: 0.48, front: 0.7 });
};
const petals = (I, x, y, z, s, c, n = 7) => {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4,
      r = s * (i ? 0.42 : 0);
    I.g(
      'ball',
      x + Math.sin(a) * r,
      y + (i ? 0 : s * 0.16),
      z + Math.cos(a) * r,
      s * 0.42,
      s * 0.36,
      s * 0.42,
      c,
      'fabric',
    );
  }
};
const vase = (I, x, y, z, s, c, f) => {
  I.g('f_vase', x, y + s * 0.5, z, s * 0.62, s, s * 0.62, c, 'ceramic');
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26;
    I.g(
      'cyl',
      x + Math.sin(a) * s * 0.14,
      y + s * 1.15,
      z + Math.cos(a) * s * 0.14,
      0.01,
      s * 0.55,
      0.01,
      0x4c7446,
      'plain',
      Math.cos(a) * 0.3,
      0,
      -Math.sin(a) * 0.3,
    );
    petals(I, x + Math.sin(a) * s * 0.28, y + s * 1.42, z + Math.cos(a) * s * 0.28, s * 0.28, f, 5);
  }
};
export const HOTEL_ITEMS = {
  fountain: [
    'Lobby fountain',
    3.4,
    2.6,
    3.4,
    (I) => {
      I.g('x_basin', 0, 0, 0, 3.4, 0.62, 3.4, 0xefe8da, 'marble');
      I.g('f_disc', 0, 0.5, 0, 3.06, 0.02, 3.06, 0x5f9aa4, 'water');
      I.g('cyl', 0, 0.8, 0, 0.34, 0.7, 0.34, 0xefe8da, 'marble');
      I.g('x_basin', 0, 1.1, 0, 1.7, 0.28, 1.7, 0xefe8da, 'marble');
      I.g('f_disc', 0, 1.33, 0, 1.5, 0.02, 1.5, 0x5f9aa4, 'water');
      I.g('cyl', 0, 1.55, 0, 0.18, 0.5, 0.18, 0xefe8da, 'marble');
      I.g('x_basin', 0, 1.75, 0, 0.86, 0.18, 0.86, 0xefe8da, 'marble');
      I.g('f_disc', 0, 1.9, 0, 0.76, 0.02, 0.76, 0x5f9aa4, 'water');
      // Somebody with feelers holds up a globe.
      I.g('ball', 0, 2.1, 0, 0.22, 0.34, 0.18, GOLD, 'chrome');
      I.g('ball', 0, 2.34, 0, 0.17, 0.19, 0.17, GOLD, 'chrome');
      for (const s of [-1, 1]) {
        I.g('cyl', s * 0.05, 2.47, 0, 0.012, 0.13, 0.012, GOLD, 'chrome', 0, 0, s * -0.4);
        I.g('ball', s * 0.08, 2.54, 0, 0.035, 0.035, 0.035, GOLD, 'chrome');
      }
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        I.g('cyl', Math.sin(a) * 0.8, 0.9, Math.cos(a) * 0.8, 0.022, 0.8, 0.022, 0xdff2f4, 'ceramic');
        if (i % 2) I.g('cyl', Math.sin(a) * 0.41, 1.6, Math.cos(a) * 0.41, 0.016, 0.54, 0.016, 0xdff2f4, 'ceramic');
        I.g('f_disc', Math.sin(a) * 0.8, 0.515, Math.cos(a) * 0.8, 0.16, 0.01, 0.16, 0xeaf6f6, 'ceramic');
      }
      for (let i = 0; i < 16; i++)
        I.g(
          'f_disc',
          Math.sin(i * 2.4) * 1.2,
          0.495,
          Math.cos(i * 2.4) * 1.2,
          0.07,
          0.012,
          0.07,
          i % 3 ? GOLD : 0xb8743a,
          'chrome',
        );
      for (let i = 0; i < 4; i++)
        I.g(
          'ball',
          Math.sin(i * 1.57 + 0.8) * 1.35,
          0.47,
          Math.cos(i * 1.57 + 0.8) * 1.35,
          0.12,
          0.05,
          0.12,
          0xfff0cc,
          'glow',
        );
      I.tag(['Fountain', 'Residents throw money in and walk away. We have reported this to the bank.']);
      for (let k = 0; k < 4; k++)
        I.spot('look', [0, 1, 0, -1][k] * 2.1, [1, 0, -1, 0][k] * 2.1, [2, 3, 0, 1][k], { front: 0 });
    },
    { fc: 0.8, bc: 0.8 },
  ],
  chandelier: [
    'Great chandelier',
    2.8,
    0.04,
    2.8,
    (I, r, o) => {
      const H = o.h || 4,
        y = H - 0.62;
      I.g('cyl', 0, H - 0.28, 0, 0.03, 0.56, 0.03, GOLD, 'chrome');
      I.g('f_vase', 0, y - 0.1, 0, 0.26, 0.62, 0.26, GOLD, 'chrome');
      for (const [R, yy, n] of [
        [1.25, -0.24, 16],
        [0.86, 0.04, 12],
        [0.46, 0.26, 8],
      ]) {
        I.g('x_ring', 0, y + yy, 0, R * 2, R * 2, 3, GOLD, 'chrome', Math.PI / 2);
        for (let i = 0; i < n; i++) {
          const a = (i * 2 * Math.PI) / n,
            x = Math.sin(a) * R,
            z = Math.cos(a) * R;
          I.g('cyl', x, y + yy + 0.07, z, 0.028, 0.12, 0.028, CREAM, 'plain');
          I.g('ball', x, y + yy + 0.17, z, 0.05, 0.1, 0.05, 0xffe2a8, 'glow');
          I.g('ball', x, y + yy - 0.09, z, 0.045, 0.12, 0.045, 0xf4fbff, 'ceramic');
          if (i % 2) I.g('ball', x * 0.94, y + yy - 0.2, z * 0.94, 0.035, 0.09, 0.035, 0xe4f0f8, 'chrome');
        }
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.3;
          I.b((Math.sin(a) * R) / 2, y + yy, (Math.cos(a) * R) / 2, 0.025, 0.025, R, GOLD, 'chrome', 0, a);
        }
      }
      I.g('ball', 0, y - 0.5, 0, 0.2, 0.26, 0.2, 0xf4fbff, 'chrome');
    },
    { ghost: 1 },
  ],
  keywall: [
    'Key rack',
    4.0,
    2.9,
    0.44,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 1.45, -0.12, 4.0, 2.9, 0.18, WALNUT, 'wood');
      I.b(0, 0.4, 0, 4.0, 0.8, 0.42, WALNUT, 'wood');
      I.b(0, 0.81, 0, 4.06, 0.04, 0.46, CREAM, 'marble');
      for (let i = 0; i <= 12; i++) I.b(-1.8 + i * 0.3, 1.36, 0.03, 0.02, 1.02, 0.18, 0x6a4630, 'wood');
      for (let j = 0; j <= 5; j++) I.b(0, 0.85 + j * 0.204, 0.03, 3.62, 0.02, 0.18, 0x6a4630, 'wood');
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 12; i++) {
          const x = -1.65 + i * 0.3,
            y = 0.86 + j * 0.204;
          if (q() < 0.62) {
            I.g('cyl', x - 0.06, y + 0.1, 0.11, 0.012, 0.09, 0.012, GOLD, 'chrome');
            I.g('ball', x - 0.06, y + 0.05, 0.11, 0.035, 0.05, 0.02, GOLD, 'chrome');
          }
          if (q() < 0.34) I.b(x + 0.05, y + 0.075, 0.04, 0.012, 0.12, 0.13, 0xf4f1e6, 'plain', 0, 0, 0.2);
        }
      for (let i = 0; i < 3; i++) {
        const x = -1.25 + i * 1.25;
        I.b(x, 2.36, 0.0, 0.7, 0.7, 0.08, GOLD, 'chrome');
        I.g('pane', x, 2.36, 0.046, 0.62, 0.62, 1, show('clock', [0, 0.37, 0.71][i]), 'film');
        I.b(x, 1.95, -0.01, 0.44, 0.08, 0.03, GOLD, 'chrome');
      }
      I.tag(['Three Clocks', 'Here, Home, and Elsewhere. Elsewhere is always late.']);
    },
    { fc: 0.5 },
  ],
  cart: [
    'Luggage cart',
    1.2,
    1.95,
    0.7,
    (I) => {
      const q = tiny(I.at),
        C = [0x7a3a2a, 0x2f4a5a, 0x8a7a4a, 0x5a3a5a];
      I.b(0, 0.2, 0, 1.16, 0.06, 0.66, WINE, 'carpet');
      I.b(0, 0.165, 0, 1.2, 0.03, 0.7, GOLD, 'chrome');
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) {
          I.g('cyl', s * 0.55, 0.9, t * 0.3, 0.03, 1.42, 0.03, GOLD, 'chrome');
          I.g('cyl', s * 0.46, 0.07, t * 0.26, 0.13, 0.04, 0.13, DARK, 'plain', Math.PI / 2);
        }
        I.g('cyl', s * 0.55, 1.62, 0, 0.03, 0.62, 0.03, GOLD, 'chrome', Math.PI / 2);
        I.g('cyl', 0, 1.75, s * 0.0, 0.03, 1.0, 0.03, GOLD, 'chrome', 0, 0, Math.PI / 2);
      }
      for (const s of [-1, 1]) I.g('cyl', s * 0.52, 1.69, 0, 0.03, 0.2, 0.03, GOLD, 'chrome', 0, 0, s * 0.6);
      suitcase(I, -0.1, 0.23, 0, 0.8, 0.3, 0.52, C[Math.floor(q() * 4)], 0.05);
      suitcase(I, -0.18, 0.53, 0.02, 0.6, 0.24, 0.42, C[Math.floor(q() * 4)], -0.12);
      suitcase(I, 0.36, 0.23, 0.0, 0.18, 0.52, 0.42, C[Math.floor(q() * 4)]);
      I.g('f_disc', -0.15, 0.88, 0, 0.3, 0.18, 0.3, 0xd8b070, 'fabric');
      I.b(0.1, 1.4, 0.0, 0.02, 0.44, 0.4, 0x34505a, 'fabric');
    },
    {},
  ],
  salon: [
    'Lounge group',
    3.6,
    1.1,
    3.4,
    (I) => {
      const n = Math.floor(tiny(I.at)() * 3),
        c = [WINE, 0x2f5a5e, 0x8a6a34][n];
      I.b(0, 0.014, 0, 3.5, 0.02, 3.3, [0x3a2a40, 0x4a2a2c, 0x24403e][n], 'carpet');
      I.b(0, 0.018, 0, 3.2, 0.02, 3.0, CREAM, 'carpet');
      I.b(0, 0.022, 0, 3.08, 0.02, 2.88, [0x54405c, 0x6a3438, 0x34585a][n], 'carpet');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        I.b(Math.sin(a) * 0.95, 0.026, Math.cos(a) * 0.95, 0.3, 0.02, 0.3, CREAM, 'carpet', 0, a + Math.PI / 4);
      }
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 2;
        tub(I, -Math.sin(a) * 1.22, -Math.cos(a) * 1.18, k, c);
      }
      I.g('f_disc', 0, 0.46, 0, 0.92, 0.04, 0.92, CREAM, 'marble');
      I.g('f_vase', 0, 0.24, 0, 0.26, 0.44, 0.26, GOLD, 'chrome');
      I.g('f_pot', 0.12, 0.55, 0.1, 0.17, 0.14, 0.17, CREAM, 'ceramic');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.1 + 0.9;
        I.g('f_disc', Math.sin(a) * 0.32, 0.485, Math.cos(a) * 0.32, 0.15, 0.012, 0.15, CREAM, 'ceramic');
        I.g('cyl', Math.sin(a) * 0.32, 0.515, Math.cos(a) * 0.32, 0.07, 0.05, 0.07, CREAM, 'ceramic');
      }
      petals(I, -0.12, 0.54, -0.06, 0.14, 0xd8687a, 6);
    },
    {},
  ],
  palm: [
    'Palm',
    0.9,
    3.0,
    0.9,
    (I) => {
      const q = tiny(I.at);
      I.g('f_pot', 0, 0.32, 0, 0.72, 0.64, 0.72, [0x2f4a5a, CREAM, GOLD][Math.floor(q() * 3)], 'ceramic');
      I.g('cyl', 0, 0.6, 0, 0.6, 0.02, 0.6, 0x3a2a1e, 'fabric');
      for (let i = 0; i < 8; i++)
        I.g(
          'cyl',
          Math.sin(i * 0.4) * 0.03,
          0.72 + i * 0.17,
          0,
          0.12 - i * 0.006,
          0.18,
          0.12 - i * 0.006,
          i % 2 ? 0x7a5a3c : 0x6a4b33,
          'wood',
        );
      I.g('f_fern', 0.05, 2.18, 0, 2.0, 1.3, 2.0, 0x4c7446, 'fabric', 0, q() * 6);
      I.g('f_fern', 0.05, 2.36, 0, 1.4, 1.1, 1.4, 0x5e8a46, 'fabric', 0, q() * 6);
      for (let i = 0; i < 5; i++)
        I.g(
          'f_fern',
          Math.sin(i * 1.26) * 0.18,
          0.76,
          Math.cos(i * 1.26) * 0.18,
          0.42,
          0.34,
          0.42,
          0x5f8a50,
          'fabric',
          0,
          i,
        );
    },
    {},
  ],
  tallclock: [
    'Grandfather clock',
    0.62,
    2.35,
    0.42,
    (I) => {
      I.b(0, 0.28, 0, 0.6, 0.56, 0.4, WALNUT, 'wood');
      I.b(0, 1.05, -0.02, 0.42, 1.0, 0.32, WALNUT, 'wood');
      I.b(0, 1.05, 0.145, 0.28, 0.84, 0.012, 0x1a1310, 'plain');
      I.g('cyl', 0, 1.18, 0.155, 0.01, 0.56, 0.006, GOLD, 'chrome');
      I.g('f_disc', 0, 0.86, 0.157, 0.15, 0.012, 0.15, GOLD, 'chrome', Math.PI / 2);
      I.b(0, 1.85, 0, 0.58, 0.62, 0.4, WALNUT, 'wood');
      I.b(0, 1.85, 0.2, 0.49, 0.49, 0.015, GOLD, 'chrome');
      I.g('pane', 0, 1.85, 0.212, 0.44, 0.44, 1, show('clock', 0), 'film');
      I.b(0, 2.19, 0, 0.64, 0.06, 0.44, WALNUT, 'wood');
      I.g('ball', 0, 2.28, 0.05, 0.1, 0.12, 0.1, GOLD, 'chrome');
      I.tag(['Grandfather Clock', 'It is not a clock for grandfathers. We asked one.']);
    },
    { fc: 0.4 },
  ],
  runner: [
    'Corridor runner',
    1.3,
    0.02,
    3.6,
    (I, r, o) => {
      const L = o.l || 3.6;
      I.b(0, 0.01, 0, 1.14, 0.016, L, WINE, 'carpet');
      for (const s of [-1, 1]) I.b(s * 0.49, 0.013, 0, 0.07, 0.016, L, GOLD, 'carpet');
      for (let i = 0, n = Math.floor(L / 0.62); i < n; i++) {
        const z = -L / 2 + ((i + 0.5) * L) / n;
        I.b(0, 0.013, z, 0.34, 0.016, 0.34, CREAM, 'carpet', 0, Math.PI / 4);
        I.b(0, 0.016, z, 0.22, 0.016, 0.22, 0x2f4a5a, 'carpet', 0, Math.PI / 4);
      }
    },
    { ghost: 1 },
  ],
  sconce: [
    'Wall lamp',
    0.3,
    2.1,
    0.14,
    (I) => {
      I.b(0, 1.74, 0, 0.1, 0.3, 0.03, GOLD, 'chrome');
      for (const s of [-1, 1]) {
        I.g('cyl', s * 0.08, 1.72, 0.05, 0.014, 0.18, 0.014, GOLD, 'chrome', 0.5, 0, s * -0.9);
        I.g('f_shade', s * 0.12, 1.84, 0.07, 0.12, 0.12, 0.12, 0xffdfa8, 'glow');
      }
    },
    { hang: 1 },
  ],
  roomplate: [
    'Room number',
    0.3,
    2.0,
    0.05,
    (I) => {
      I.b(0, 1.55, 0, 0.2, 0.13, 0.02, GOLD, 'chrome');
      for (let i = 0; i < 3; i++) I.b(-0.055 + i * 0.055, 1.55, 0.012, 0.028, 0.06, 0.004, DARK, 'plain');
    },
    { hang: 1 },
  ],
  console: [
    'Console table',
    1.1,
    1.5,
    0.3,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 0.78, 0, 1.1, 0.04, 0.3, CREAM, 'marble');
      I.b(0, 0.71, 0, 1.02, 0.1, 0.25, WALNUT, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.46, 0.34, b * 0.09, 0.055, 0.68, 0.055, WALNUT, 'wood');
      vase(
        I,
        -0.22,
        0.8,
        0,
        0.26,
        [0x3a6a7a, CREAM, 0x8a3a34][Math.floor(q() * 3)],
        [0xd8687a, 0xf0d060, 0xe8e2f4][Math.floor(q() * 3)],
      );
      I.g('f_vase', 0.3, 0.9, 0, 0.1, 0.18, 0.1, GOLD, 'chrome');
      I.g('f_shade', 0.3, 1.09, 0, 0.24, 0.2, 0.24, 0xffdfa8, 'glow');
    },
    {},
  ],
  service: [
    'Room service',
    0.95,
    1.05,
    0.56,
    (I) => {
      I.b(0, 0.76, 0, 0.92, 0.03, 0.54, 0xf8f6f0, 'fabric');
      I.g('f_block', 0, 0.5, 0, 0.94, 0.5, 0.55, 0xf8f6f0, 'carpet');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('cyl', a * 0.38, 0.08, b * 0.2, 0.12, 0.035, 0.12, DARK, 'plain', Math.PI / 2);
      I.g('f_disc', -0.18, 0.785, 0, 0.36, 0.02, 0.36, 0xd8dcdd, 'chrome');
      I.g('ball', -0.18, 0.8, 0, 0.32, 0.3, 0.32, 0xd8dcdd, 'chrome');
      I.g('ball', -0.18, 0.965, 0, 0.04, 0.04, 0.04, 0xd8dcdd, 'chrome');
      I.g('f_pot', 0.18, 0.84, -0.1, 0.14, 0.13, 0.14, CREAM, 'ceramic');
      I.g('cyl', 0.22, 0.815, 0.12, 0.08, 0.07, 0.08, CREAM, 'ceramic');
      I.g('f_vase', 0.37, 0.87, 0, 0.06, 0.18, 0.06, 0xbfd8dc, 'ceramic');
      petals(I, 0.37, 1.0, 0, 0.09, 0xc83a40, 5);
      I.tag(['Room Service', 'Under the lid is another lid. Guests have not complained.']);
    },
    {},
  ],
  case: [
    'Luggage rack',
    0.85,
    0.9,
    0.52,
    (I) => {
      const q = tiny(I.at),
        c = [0x7a3a2a, 0x2f4a5a, 0x8a7a4a][Math.floor(q() * 3)];
      for (const s of [-1, 1]) {
        I.b(s * 0.32, 0.24, 0, 0.035, 0.62, 0.035, WALNUT, 'wood', 0.65);
        I.b(s * 0.32, 0.24, 0, 0.035, 0.62, 0.035, WALNUT, 'wood', -0.65);
      }
      I.b(0, 0.46, 0, 0.78, 0.03, 0.46, WALNUT, 'wood');
      I.g('f_block', 0, 0.55, 0.02, 0.76, 0.16, 0.46, c, 'fabric');
      I.g('f_block', 0, 0.8, -0.21, 0.76, 0.46, 0.09, c, 'fabric', -0.18);
      for (let i = 0; i < 4; i++)
        I.g(
          'f_block',
          -0.27 + i * 0.18,
          0.645,
          0.03,
          0.16,
          0.07,
          0.38,
          [0xf4f1e6, 0xf4f1e6, 0xf4f1e6, 0xc83a40][i],
          'carpet',
        );
      I.g('ball', 0.24, 0.71, 0.1, 0.13, 0.1, 0.13, 0xf2c02e, 'ceramic');
      I.g('ball', 0.24, 0.78, 0.13, 0.08, 0.08, 0.08, 0xf2c02e, 'ceramic');
      I.tag(['Open Suitcase', 'Three identical shirts, one tie, one bath idol. Everything a human needs for a year.']);
    },
    {},
  ],
  bath: [
    'Bathtub',
    1.75,
    1.25,
    0.9,
    (I) => {
      I.g('x_tub', 0, 0.14, 0, 1.72, 0.52, 0.86, 0xf8f8f5, 'ceramic');
      I.g('f_disc', 0, 0.6, 0, 1.44, 0.05, 0.68, 0xeaf6f6, 'ceramic');
      const q = tiny(I.at);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4,
          r = Math.sqrt(i / 22);
        I.g(
          'ball',
          Math.sin(a) * r * 0.6,
          0.64 + q() * 0.05,
          Math.cos(a) * r * 0.25,
          0.14 + q() * 0.1,
          0.1 + q() * 0.07,
          0.14 + q() * 0.08,
          0xdde6e8,
          'fabric',
        );
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('ball', a * 0.48, 0.08, b * 0.22, 0.1, 0.16, 0.1, GOLD, 'chrome');
      I.g('cyl', 0.92, 0.55, 0, 0.03, 1.1, 0.03, GOLD, 'chrome');
      I.g('cyl', 0.84, 1.1, 0, 0.03, 0.18, 0.03, GOLD, 'chrome', 0, 0, Math.PI / 2);
      I.g('ball', -0.34, 0.76, 0.06, 0.13, 0.1, 0.15, 0xf2c02e, 'ceramic');
      I.g('ball', -0.34, 0.83, 0.1, 0.085, 0.08, 0.085, 0xf2c02e, 'ceramic');
      I.g('f_block', -0.4, 0.655, 0.4, 0.4, 0.05, 0.12, 0x9fc0c4, 'carpet');
      I.tag(['Bathtub', 'Guests lie down in soup and come out cleaner. We do not ask.']);
    },
    {},
  ],
  folding: [
    'Folding screen',
    1.7,
    1.85,
    0.46,
    (I) => {
      const c = [0x2f5a5e, 0x6a2434, 0x34406a][Math.floor(tiny(I.at)() * 3)];
      for (let i = 0; i < 3; i++) {
        const x = -0.54 + i * 0.54,
          a = i % 2 ? 0.55 : -0.55;
        I.b(x, 0.94, 0, 0.6, 1.78, 0.035, c, 'plain', 0, a);
        for (const y of [0.08, 1.82]) I.b(x, y, 0, 0.62, 0.05, 0.05, GOLD, 'chrome', 0, a);
        for (let j = 0; j < 4; j++)
          for (const s of [-1, 1]) {
            const u = (((i * 7 + j * 3) % 5) - 2) * 0.07;
            I.g(
              'f_disc',
              x + Math.cos(a) * u + Math.sin(a) * s * 0.022,
              0.42 + j * 0.36,
              -Math.sin(a) * u + Math.cos(a) * s * 0.022,
              0.16 - 0.02 * (j % 2),
              0.008,
              0.16 - 0.02 * (j % 2),
              j % 2 ? GOLD : CREAM,
              'chrome',
              Math.PI / 2,
              s > 0 ? 0 : 0,
              -a,
            );
          }
      }
    },
    {},
  ],
  snacks: [
    'Snack cabinet',
    0.62,
    1.25,
    0.48,
    (I) => {
      I.b(0, 0.42, 0, 0.6, 0.84, 0.46, WALNUT, 'wood');
      I.b(0, 0.44, 0.235, 0.5, 0.66, 0.012, 0x14202a, 'plain');
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++)
          I.g(
            'cyl',
            -0.17 + i * 0.115,
            0.24 + j * 0.21,
            0.243,
            0.05,
            0.13,
            0.012,
            [0xe2882a, 0x4f9a5a, 0xd8c8a0, 0x7ab0c8][(i + j) % 4],
            'ceramic',
          );
      I.b(0, 0.86, 0, 0.64, 0.03, 0.5, CREAM, 'marble');
      I.g('f_pot', -0.14, 0.98, 0, 0.2, 0.2, 0.2, 0xc9cdcf, 'chrome');
      for (let i = 0; i < 2; i++) I.g('cyl', 0.1 + i * 0.1, 0.91, 0.06, 0.07, 0.08, 0.07, CREAM, 'ceramic');
      I.g('f_bowl', 0.14, 0.91, -0.12, 0.16, 0.07, 0.16, 0x7f9aa0, 'ceramic');
    },
    { fc: 0.4 },
  ],
  roomart: [
    'Hotel picture',
    1.2,
    2.2,
    0.09,
    (I, r, o) => {
      const q = tiny(I.at);
      canvas(I, -0.05, 1.62, -0.01, 0.86, 0.66 + q() * 0.2, Math.floor(q() * 16), 1, q() < 0.5 ? null : WALNUT);
      I.spot('look', 0, 1.0, 2, { front: 0 });
    },
    { hang: 1 },
  ],
};

export function furnishHotel(E, ch, b, { plan, f, h, hw, hd, lv, put, hug }) {
  const q = tiny(b.seed + f * 613 + 29),
    place = placer({ hw, hd, put, q }),
    any = () => [(q() - 0.5) * hw * 1.7, (q() - 0.5) * hd * 1.7];
  if (plan === 'hotel') {
    const F = [-hw, hw, lv - 1.3, hd];
    hug('n', 'keywall', F, 0.3, { r: q }) || hug('n', 'keywall', F, 0.6, { r: q });
    const p = place('fountain', {}, [0], [hw * 0.12, Math.min(hd * 0.2, hd - 6.5)]);
    if (p) E.addLight(ch, p.x, p.y + h - 1.2, p.z, b, 0xffe2b0);
    place('chandelier', { h }, [0], [hw * 0.05, hd * 0.75]);
    for (const n of [
      [-hw * 0.5, lv + 4],
      [hw * 0.5, hd * 0.2],
      [hw * 0.4, hd * 0.8],
    ])
      place('salon', {}, [0], n);
    hug('n', 'tallclock', F, 0.95, { r: q });
    for (let i = 0; i < 3; i++) place('cart', {}, [i % 2, 1 - (i % 2)], any());
    for (let i = 0; i < 6; i++) place('palm', {}, [0], any());
    return;
  }
  const v1 = lv + 1.35;
  for (let v = v1 + 1.9; v < hd - 1.7; v += 3.62) put('runner', 0, v, 0, { r: q });
  for (const { side, i, room } of chambers(hw, hd, lv)) {
    // In the corridor, on the other side of each room's wall.
    const C = [-0.72, 0.72, room[2], room[3]],
      s = side;
    hug(s, 'roomplate', C, 0.02, { r: q });
    hug(s, 'sconce', C, 0.55, { r: q });
    if (i % 2 === (side === 'w' ? 0 : 1))
      hug(s, i ? 'console' : 'service', C, 0.85, { r: q }) || hug(s, 'service', C, 0.85, { r: q });
    const wash = hug('n', q() < 0.5 ? 'bath' : 'snacks', room, q(), { r: q })?.name;
    hug(side === 'w' ? 'e' : 'w', 'tv', room, 0.95, { r: q });
    for (const n of ['bath', 'case', 'folding', 'snacks', 'roomart', 'roomart', 'rug']) {
      if (wash === HOTEL_ITEMS[n]?.[0]) continue;
      const S = ['n', 's', side === 'w' ? 'e' : 'w', side];
      for (let j = 0, k = Math.floor(q() * 4); j < 4; j++) if (hug(S[(j + k) % 4], n, room, q(), { r: q })) break;
    }
    hug('s', 'sconce', room, 0.5, { r: q });
  }
}
