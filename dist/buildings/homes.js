// Homes that look lived in: fireplaces, shelves, family pictures, showers, kitchen islands, and what people leave lying about.
// livedIn() runs after the floor plan, so the pieces it adds come last on their floor and no saved damage moves; it has random numbers of its own.
// wallsOf() is pure and tested in tests/.
import { tiny } from './upholstery.js';

// Floor plans people live in.
export const HOMES = new Set(['house', 'bedrooms', 'flat']);
const pk = (q, a) => a[Math.floor(q() * a.length)],
  GOLD = 0xc9a24a,
  OAK = 0x8a6240,
  CREAMY = 0xf0ece2,
  TONE = [0x7f9aa0, 0xb5654a, 0xe6dcc6, 0xc9a24a, 0x6d7a5a, 0x9a6a5e];

const frame = (I, q, x, y, w, h, z = 0) => {
  I.b(x, y, z, w, h, 0.03, pk(q, [0x2a2320, 0xb08d4a, 0xefe9dc, 0x8a6240]), 'wood');
  I.b(x, y, z + 0.017, w - 0.05, h - 0.05, 0.004, 0xf6f1e6, 'plain');
  // A portrait of somebody in the family, or a view.
  const W = w * 0.62,
    H = h * 0.62;
  if (q() < 0.55) {
    I.b(x, y, z + 0.02, W, H, 0.003, pk(q, [0x9fb8c0, 0xc9b08a, 0x8a9a7a, 0xb89a92]), 'plain');
    const s = pk(q, [0xf0c8a0, 0xc98f63, 0x8a5a3c, 0xe0ac82]);
    I.g('cyl', x, y - H * 0.36, z + 0.022, W * 0.62, 0.004, H * 0.55, pk(q, TONE), 'plain', Math.PI / 2);
    I.b(x, y - H * 0.62, z + 0.0195, W * 0.9, H * 0.24, 0.003, 0xf6f1e6, 'plain');
    I.g('cyl', x, y + H * 0.06, z + 0.024, H * 0.34, 0.004, H * 0.4, s, 'plain', Math.PI / 2);
    I.g(
      'cyl',
      x,
      y + H * 0.17,
      z + 0.0235,
      H * 0.38,
      0.004,
      H * 0.28,
      pk(q, [0x2a1e16, 0x6b4a2c, 0xb98a4a, 0x8a8a88]),
      'plain',
      Math.PI / 2,
    );
  } else {
    const c = pk(q, [0x9fc6d8, 0xe8b88a, 0xb8cfc0]);
    I.b(x, y, z + 0.02, W, H, 0.003, c, 'plain');
    I.g('cyl', x + W * 0.22, y + H * 0.2, z + 0.022, H * 0.2, 0.003, H * 0.2, 0xfff2cf, 'plain', Math.PI / 2);
    I.b(x, y - H * 0.22, z + 0.0225, W, H * 0.22, 0.002, 0x7a9aa0, 'plain');
    I.b(x, y - H * 0.38, z + 0.024, W, H * 0.24, 0.002, pk(q, [0x5f7a4a, 0x4a6272, 0x9a7a4a]), 'plain');
  }
};
const things = (I, q, x0, x1, y, z) => {
  for (let x = x0 + 0.08; x < x1 - 0.06;) {
    const k = Math.floor(q() * 6),
      w = [0.13, 0.22, 0.16, 0.2, 0.12, 0.17][k];
    if (x + w > x1) break;
    const c = pk(q, TONE),
      m = x + w / 2;
    if (k === 0) I.g('f_vase', m, y + 0.11, z, 0.12, 0.22, 0.12, c, 'ceramic');
    else if (k === 1)
      for (let i = 0; i < 4; i++)
        I.b(x + 0.025 + i * 0.048, y + 0.1 + q() * 0.015, z, 0.042, 0.21, 0.15, pk(q, TONE), 'plain');
    else if (k === 2) {
      I.g('f_pot', m, y + 0.06, z, 0.13, 0.12, 0.13, CREAMY, 'ceramic');
      I.g('f_fern', m, y + 0.2, z, 0.32, 0.24, 0.32, 0x6f9550, 'fabric');
    } else if (k === 3) I.b(m, y + 0.1, z, 0.16, 0.2, 0.02, OAK, 'wood', -0.12);
    else if (k === 4) {
      I.g('cyl', m, y + 0.05, z, 0.075, 0.1, 0.075, 0xf4ead2, 'plain');
      I.g('ball', m, y + 0.12, z, 0.018, 0.035, 0.018, 0xffd9a0, 'glow');
    } else I.g('f_bowl', m, y + 0.045, z, 0.17, 0.09, 0.17, c, 'ceramic');
    x += w + 0.04 + q() * 0.09;
  }
};

// Like ITEMS in purposes.js. What is drawn differs by I.q, a stream for looks only.
export const HOME_ITEMS = {
  fireplace: [
    'Fireplace',
    1.9,
    2.9,
    0.46,
    (I, r, o) => {
      const q = tiny(r() * 1e6),
        H = o.h || 2.95,
        brick = o.c;
      // The breast up to the ceiling, the surround, and the fire in it.
      for (const k of [-1, 1])
        I.b(k * 0.7, 0.62, -0.04, 0.44, 1.24, 0.36, brick ? 0x9a5f4c : 0xe9e2d4, brick ? 'brick' : 'paint');
      I.b(0, 1.1, -0.04, 0.98, 0.28, 0.36, brick ? 0x9a5f4c : 0xe9e2d4, brick ? 'brick' : 'paint');
      I.b(0, (H + 1.24) / 2, -0.06, 1.84, H - 1.24, 0.32, brick ? 0x9a5f4c : 0xe9e2d4, brick ? 'brick' : 'paint');
      I.g('pane', 0, 0.52, -0.02, 0.98, 0.9, 1, 0xffffff, 'hearth');
      I.b(0, 0.035, 0.1, 1.86, 0.07, 0.46, 0x3a3e40, 'marble');
      I.b(0, 0.99, 0.142, 1.0, 0.05, 0.012, GOLD, 'chrome');
      for (const k of [-1, 1]) I.b(k * 0.485, 0.53, 0.142, 0.03, 0.9, 0.012, GOLD, 'chrome');
      for (const k of [-1, 1]) {
        I.b(k * 0.72, 0.62, 0.17, 0.26, 1.12, 0.07, CREAMY, 'paint');
        I.b(k * 0.72, 0.62, 0.21, 0.16, 0.86, 0.015, 0xfaf7ee, 'paint');
        I.b(k * 0.72, 0.13, 0.18, 0.3, 0.14, 0.1, CREAMY, 'paint');
      }
      I.b(0, 1.16, 0.17, 1.72, 0.16, 0.08, CREAMY, 'paint');
      I.b(0, 1.27, 0.13, 1.88, 0.06, 0.26, brick ? OAK : CREAMY, brick ? 'wood' : 'paint');
      things(I, q, -0.88, -0.42, 1.3, 0.14);
      things(I, q, 0.42, 0.88, 1.3, 0.14);
      I.g('f_disc', 0, 1.98, 0.112, 0.92, 0.03, 0.92, GOLD, 'wood', Math.PI / 2);
      I.g('f_disc', 0, 1.98, 0.13, 0.84, 0.012, 0.84, 0xcfdde0, 'chrome', Math.PI / 2);
      // Logs in a basket and the irons beside it.
      for (let i = 0; i < 5; i++)
        I.g(
          'cyl',
          -1.02 + (i % 3) * 0.1 + (i > 2 ? 0.05 : 0),
          0.13 + (i > 2 ? 0.09 : 0),
          0.14,
          0.1,
          0.34,
          0.1,
          0x7a5a3c,
          'wood',
          Math.PI / 2,
        );
      for (const k of [0, 1])
        I.g('cyl', 0.98 + k * 0.05, 0.42, 0.16, 0.014, 0.72, 0.014, 0x1c1e20, 'metal', 0, 0, k * 0.05);
      I.spot('look', 0, 1.35, 2, { front: 0 });
    },
    { fc: 1.0 },
  ],
  sideboard: [
    'Sideboard',
    1.7,
    1.0,
    0.44,
    (I, r) => {
      const q = tiny(r() * 1e6),
        c = pk(q, [OAK, 0x6b4a32, 0x5f7a78, 0xe6ddcb]),
        m = c === OAK || c === 0x6b4a32 ? 'wood' : 'paint';
      I.b(0, 0.52, 0, 1.64, 0.66, 0.4, c, m);
      I.b(0, 0.87, 0, 1.7, 0.035, 0.44, m === 'wood' ? c : OAK, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.74, 0.1, b * 0.15, 0.05, 0.2, 0.05, OAK, 'wood');
      for (const k of [-1.5, -0.5, 0.5, 1.5]) {
        I.b(k * 0.405, 0.52, 0.205, 0.385, 0.6, 0.016, c, m);
        I.b(k * 0.405, 0.52, 0.214, 0.27, 0.48, 0.01, c, m);
        I.g('ball', k * 0.405 + (k % 1.5 ? 0.15 : -0.15) * Math.sign(k), 0.56, 0.225, 0.03, 0.03, 0.03, GOLD, 'chrome');
      }
      I.g('f_vase', -0.66, 1.0, 0, 0.16, 0.23, 0.16, 0x7f9aa0, 'ceramic');
      I.g('cyl', -0.66, 1.12, 0, 0.018, 0.12, 0.018, GOLD, 'chrome');
      I.g('f_shade', -0.66, 1.26, 0, 0.32, 0.22, 0.32, 0xffe3b0, 'glow');
      things(I, q, -0.4, 0.78, 0.89, 0);
      I.spot('browse', 0, 0.7, 2, { front: 0 });
    },
    { fc: 0.7 },
  ],
  gallery: [
    'Family pictures',
    1.9,
    2.3,
    0.06,
    (I, r) => {
      const q = tiny(r() * 1e6);
      for (const [x, y, w, h] of [
        [-0.55, 1.72, 0.56, 0.72],
        [0.02, 1.92, 0.42, 0.34],
        [0.02, 1.52, 0.42, 0.34],
        [0.52, 1.72, 0.46, 0.6],
        [-0.62, 1.18, 0.4, 0.26],
        [-0.1, 1.16, 0.52, 0.28],
        [0.5, 1.2, 0.34, 0.34],
      ])
        frame(I, q, x, y, w, h);
    },
    { fc: 0.5, hang: 1 },
  ],
  wallshelf: [
    'Wall shelves',
    1.5,
    2.2,
    0.26,
    (I, r) => {
      const q = tiny(r() * 1e6);
      for (const y of [1.35, 1.8]) {
        I.b(0, y, 0, 1.45, 0.035, 0.25, OAK, 'wood');
        for (const k of [-1, 1]) {
          I.b(k * 0.55, y - 0.028, -0.01, 0.018, 0.02, 0.22, 0x1c1e20, 'metal');
          I.b(k * 0.55, y - 0.07, -0.12, 0.018, 0.1, 0.018, 0x1c1e20, 'metal');
        }
        things(I, q, -0.72, 0.72, y + 0.0175, 0);
      }
    },
    { fc: 0.5, hang: 1 },
  ],
  island: [
    'Kitchen island',
    1.8,
    1.0,
    1.35,
    (I, r) => {
      const q = tiny(r() * 1e6),
        c = pk(q, [0x3f5a5e, 0x5f6f58, 0x51637a]);
      I.b(0, 0.48, -0.28, 1.66, 0.78, 0.62, c, 'paint');
      I.b(0, 0.05, -0.28, 1.58, 0.1, 0.54, 0x24282a, 'plain');
      I.b(0, 0.9, -0.16, 1.8, 0.06, 0.96, 0xb48a5c, 'wood');
      for (const k of [-1, 0, 1]) {
        I.b(k * 0.54, 0.5, -0.595, 0.5, 0.66, 0.016, c, 'paint');
        I.g('cyl', k * 0.54, 0.74, -0.615, 0.2, 0.014, 0.014, GOLD, 'chrome');
        I.b(k * 0.54, 0.5, 0.035, 0.5, 0.66, 0.014, c, 'paint');
      }
      for (const k of [-0.46, 0.46]) {
        I.g('cyl', k, 0.62, 0.48, 0.36, 0.05, 0.36, OAK, 'wood');
        I.b(k, 0.67, 0.48, 0.36, 0.07, 0.36, 0xc9b08a, 'fabric');
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + 0.785;
          I.g(
            'cyl',
            k + Math.cos(a) * 0.13,
            0.31,
            0.48 + Math.sin(a) * 0.13,
            0.03,
            0.62,
            0.03,
            0x1c1e20,
            'metal',
            Math.sin(a) * 0.09,
            0,
            -Math.cos(a) * 0.09,
          );
        }
        I.spot('eat', k, 0.46, 2, { h: 0.7, front: 0.55 });
      }
      I.b(-0.38, 0.945, -0.26, 0.46, 0.025, 0.3, 0x7a5236, 'wood');
      I.b(-0.46, 0.985, -0.26, 0.24, 0.1, 0.13, 0xc98a45, 'fabric');
      for (let i = 0; i < 3; i++)
        I.b(-0.3 + i * 0.035, 0.975, -0.26, 0.022, 0.075, 0.12, 0xe0b06a, 'fabric', 0, 0, -0.25);
      I.b(-0.38, 0.965, -0.1, 0.26, 0.01, 0.028, 0xd9dcde, 'chrome');
      I.g('f_bowl', 0.36, 0.985, -0.24, 0.32, 0.12, 0.32, CREAMY, 'ceramic');
      for (let i = 0; i < 7; i++)
        I.g(
          'ball',
          0.36 + Math.cos(i * 2.4) * 0.075 * (i ? 1 : 0),
          1.03 + (i < 2 ? 0.04 : 0),
          -0.24 + Math.sin(i * 2.4) * 0.075 * (i ? 1 : 0),
          0.085,
          0.082,
          0.085,
          i % 3 ? 0xb8402e : 0x8fae4a,
          'plain',
        );
    },
    { fc: 0.5, bc: 0.8 },
  ],
  shower: [
    'Shower',
    0.95,
    2.2,
    0.95,
    (I) => {
      I.b(0, 0.04, 0, 0.95, 0.08, 0.95, 0xf6f5f1, 'ceramic');
      I.b(0, 1.14, -0.455, 0.95, 2.12, 0.03, 0xdfeaec, 'tiles');
      I.b(-0.455, 1.14, 0, 0.03, 2.12, 0.95, 0xdfeaec, 'tiles');
      I.g('cyl', 0, 1.3, -0.41, 0.024, 1.5, 0.024, GOLD, 'chrome');
      I.g('cyl', 0, 2.05, -0.26, 0.024, 0.32, 0.024, GOLD, 'chrome', Math.PI / 2);
      I.g('cyl', 0, 2.03, -0.1, 0.26, 0.025, 0.26, GOLD, 'chrome');
      I.g('cyl', 0, 0.085, 0.0, 0.1, 0.01, 0.1, 0x8c9394, 'chrome');
      I.b(0.3, 1.15, -0.4, 0.26, 0.02, 0.1, 0xc9cdcf, 'chrome');
      for (let i = 0; i < 3; i++)
        I.g('cyl', 0.22 + i * 0.08, 1.24, -0.4, 0.055, 0.16, 0.055, [0x7f9aa0, 0xb5654a, 0xe6dcc6][i], 'plain');
      // A curtain, drawn halfway.
      I.g('cyl', 0, 2.06, 0.45, 0.022, 0.95, 0.022, GOLD, 'chrome', 0, 0, Math.PI / 2);
      for (let i = 0; i < 7; i++)
        I.g(
          'cyl',
          -0.42 + i * 0.072,
          1.1,
          0.45 + (i % 2) * 0.025,
          0.09,
          1.88,
          0.07,
          i % 2 ? 0xf4f1e8 : 0xe3ebe8,
          'plain',
        );
    },
    { fc: 0.5 },
  ],
  towels: [
    'Towel rail',
    0.8,
    1.5,
    0.14,
    (I) => {
      for (const y of [1.05, 1.42]) I.g('cyl', 0, y, 0.03, 0.022, 0.74, 0.022, GOLD, 'chrome', 0, 0, Math.PI / 2);
      for (const [x, y, w, l, c] of [
        [-0.16, 1.42, 0.32, 0.44, 0xb5654a],
        [0.19, 1.42, 0.26, 0.34, 0xf4f1e8],
        [0.05, 1.05, 0.44, 0.34, 0x7f9aa0],
      ]) {
        I.g('f_block', x, y - l / 2 + 0.012, 0.05, w, l, 0.018, c, 'carpet');
        I.g('f_block', x, y - l * 0.36, 0.014, w, l * 0.72, 0.016, c, 'carpet');
        I.g('f_block', x, y + 0.012, 0.032, w, 0.022, 0.05, c, 'carpet');
        I.g('f_block', x, y - l + 0.06, 0.06, w * 0.98, 0.022, 0.004, 0xe6dcc6, 'carpet');
      }
    },
    { fc: 0.3, hang: 1 },
  ],
  coats: [
    'Coat hooks',
    1.2,
    1.95,
    0.32,
    (I, r) => {
      const q = tiny(r() * 1e6);
      I.b(0, 1.72, -0.13, 1.16, 0.14, 0.03, OAK, 'wood');
      for (let i = 0; i < 4; i++) {
        const x = -0.42 + i * 0.28;
        I.g('cyl', x, 1.7, -0.09, 0.02, 0.08, 0.02, GOLD, 'chrome', Math.PI / 2);
        if (i === 2 && q() < 0.6) {
          I.g('cyl', x, 1.62, -0.04, 0.34, 0.02, 0.34, 0xc9b08a, 'fabric', 1.2);
          I.g('ball', x, 1.62, -0.06, 0.18, 0.18, 0.12, 0xc9b08a, 'plain');
        } else {
          const c = pk(q, [0x2f4a63, 0x7a4a3a, 0x5a6a4e, 0xb08a4a, 0x3a3d43]);
          I.b(x, 1.24, -0.05, 0.25, 0.86, 0.15, c, 'fabric');
          for (const k of [-1, 1]) I.b(x + k * 0.12, 1.3, -0.04, 0.09, 0.66, 0.11, c, 'fabric');
        }
      }
      I.b(0, 0.24, -0.02, 1.1, 0.03, 0.26, OAK, 'wood');
      for (const k of [-1, 1]) I.b(k * 0.52, 0.12, -0.02, 0.03, 0.24, 0.26, OAK, 'wood');
      for (let i = 0; i < 4; i++) {
        const c = pk(q, [0x2a2320, 0x8a5a34, 0xb8402e, 0xe6ddcb]),
          y = i < 2 ? 0.255 : 0.0,
          x = -0.36 + (i % 2) * 0.44 + (i < 2 ? 0.08 : 0);
        for (const k of [-1, 1]) {
          I.b(x + k * 0.055, y + 0.045, 0.0, 0.085, 0.075, 0.26, c, 'fabric');
          I.b(x + k * 0.055, y + 0.095, -0.08, 0.08, 0.07, 0.1, c, 'fabric');
        }
      }
    },
    { fc: 0.5, hang: 1 },
  ],
  pouf: [
    'Pouf',
    0.6,
    0.42,
    0.6,
    (I, r) => {
      const q = tiny(r() * 1e6);
      I.b(0, 0.2, 0, 0.6, 0.42, 0.6, pk(q, [0xb5654a, 0xc9a24a, 0x5c6e78, 0xe6dcc6]), 'fabric');
      I.b(0.04, 0.425, 0, 0.36, 0.02, 0.26, OAK, 'wood', 0, 0.3);
      I.g('cyl', 0.1, 0.47, 0.02, 0.07, 0.08, 0.07, CREAMY, 'ceramic');
    },
  ],
  petbed: [
    'Dog bed',
    0.8,
    0.3,
    0.62,
    (I) => {
      I.b(0, 0.11, 0, 0.8, 0.22, 0.62, 0x8a7a68, 'fabric');
      I.b(0, 0.17, 0.02, 0.58, 0.14, 0.42, 0xe6dcc6, 'fabric');
      I.g('ball', 0.3, 0.26, 0.14, 0.08, 0.08, 0.08, 0xb8402e, 'plain');
    },
    {},
  ],
  tent: [
    'Play tent',
    1.3,
    1.6,
    1.2,
    (I) => {
      I.g('f_tent', 0, 0.76, 0, 1.22, 1.48, 1.1, 0xefe4cc, 'carpet');
      for (const x of [-1, 1])
        for (const z of [-1, 1])
          I.g('cyl', x * 0.05, 1.52, z * 0.05, 0.022, 0.26, 0.022, 0xc7a67a, 'wood', z * 0.36, 0, x * -0.38);
      I.b(0, 0.06, 0, 0.95, 0.12, 0.85, 0x8fb0b8, 'fabric');
      I.g('f_pillow', 0.1, 0.22, -0.2, 0.42, 0.4, 0.18, 0xe9c95a, 'fabric', -0.7);
      I.g('ball', 0.22, 0.2, 0.12, 0.2, 0.2, 0.2, 0x9a6a4a, 'fabric');
      I.g('ball', 0.22, 0.35, 0.12, 0.15, 0.15, 0.15, 0x9a6a4a, 'fabric');
      for (const k of [-1, 1]) I.g('ball', 0.22 + k * 0.06, 0.42, 0.12, 0.06, 0.06, 0.04, 0x9a6a4a, 'fabric');
    },
    { fc: 0.3 },
  ],
};

// The faces of inner walls that look into a room R=[x0,x1,z0,z1]: k is the way furniture against it faces, at the plane of the wall, lo and hi how far it runs.
export function wallsOf(R, walls, thick = 0.075) {
  const out = [];
  for (const q of walls) {
    if (q.head) continue;
    const [a, b, c, d] = q.alongX ? [R[0], R[1], R[2], R[3]] : [R[2], R[3], R[0], R[1]],
      at = q.alongX ? q.v : q.u,
      mid = q.alongX ? q.u : q.v,
      s = (c + d) / 2 > at ? 1 : -1,
      edge = s > 0 ? c : d,
      lo = Math.max(a, mid - q.l / 2),
      hi = Math.min(b, mid + q.l / 2);
    if (Math.abs(edge - at) < 0.25 && hi - lo > 0.6)
      out.push({ k: q.alongX ? (s > 0 ? 0 : 2) : s > 0 ? 1 : 3, at: at + s * thick, s, lo, hi, alongX: q.alongX });
  }
  return out.sort((a, b) => b.hi - b.lo - (a.hi - a.lo));
}

// Does something that hangs on an outer wall cover a window there? The measures are those of facade(): how wide a piece is glazed, and where it stands.
export const covers = (p, windows, gap = 0.1) =>
  windows.some((P) => {
    const q = P.inside,
      al = q.isX ? Math.abs(P.z - p.z) : Math.abs(P.x - p.x),
      off = q.isX ? Math.abs(P.x - p.x) : Math.abs(P.z - p.z),
      w = q.isX ? p.d : p.w;
    return off < 0.6 && al < (q.ww + w) / 2 - gap;
  });

// at: what furnish() knows: rooms [kind,[x0,x1,z0,z1]], walls, lamps, and its put() and hug().
export function livedIn(E, ch, b, { f, y, h, rooms, walls, lamps, put, hug, slab, above }) {
  const q = tiny(b.seed + f * 131 + 7),
    X = b.x,
    Z = b.z,
    top = h - 0.29;
  const against = (kind, R, o = {}, tries = [0.5, 0.25, 0.75, 0.1, 0.9]) => {
    const w = HOME_ITEMS[kind][1],
      d = HOME_ITEMS[kind][3];
    for (const g of wallsOf(R, walls)) {
      if (g.hi - g.lo < w) continue;
      for (const t of tries) {
        const m = g.lo + w / 2 + (g.hi - g.lo - w) * t,
          n = g.at + g.s * (d / 2 + 0.005),
          p = put(kind, g.alongX ? m : n, g.alongX ? n : m, g.k, { ...o, r: q });
        if (p) return p;
      }
    }
    return null;
  };
  const spare = (kind, R, t = 0.5) =>
    against(kind, R) ||
    hug('s', kind, R, t, { r: q }) ||
    hug('e', kind, R, t, { r: q }) ||
    hug('w', kind, R, t, { r: q });
  let fire = 0;
  for (const [kind, R] of rooms) {
    const w = R[1] - R[0],
      d = R[3] - R[2],
      mu = (R[0] + R[1]) / 2,
      mv = (R[2] + R[3]) / 2;
    if (w < 1.6 || d < 1.6) continue;
    if (kind === 'living') {
      if (!fire) {
        const o = { h: top, c: q() < 0.45 };
        let p = against('fireplace', R, o);
        // In open flats the chimney stands free between kitchen and living room, with chairs in front of it.
        if (!p && w > 6)
          for (const u of [mu + w * 0.2, mu + w * 0.08, mu - w * 0.1, mu + w * 0.3]) {
            p = put('fireplace', u, R[2] + 0.4, 0, { ...o, room: R, r: q });
            if (p) {
              const c = pk(q, [0xb5654a, 0x5c6e78, 0x6d7a5a]);
              put('rug', u, R[2] + 2.3, 0, { room: R, r: q });
              for (const k of [-1, 1]) put('armchair', u + k * 1.0, R[2] + 2.75, 2, { room: R, r: q, c });
              put('pouf', u, R[2] + 2.0, 0, { room: R, r: q });
              break;
            }
          }
        if (p) {
          fire = 1;
          E.addLight(
            ch,
            p.x + (Math.abs(p.w) < 1 ? Math.sign(X + mu - p.x) * 1.0 : 0),
            y + 0.6,
            p.z + (Math.abs(p.w) < 1 ? 0 : Math.sign(Z + mv - p.z) * 1.0),
            b,
            0xff9a4a,
          );
        }
      }
      against('gallery', R) || against('wallshelf', R);
      spare('sideboard', R, 0.4);
      against('wallshelf', R);
      for (const [u, v] of [
        [mu + 0.6, mv + 1.2],
        [mu - 1, mv + 1.2],
        [mu + 1.2, mv - 1],
        [mu, mv + 0.9],
      ])
        if (put('pouf', u, v, 0, { room: R, r: q })) break;
      if (q() < 0.5) hug('s', 'petbed', R, 0.95, { r: q });
      against('coats', R, {}, [0.9, 0.1, 0.5]);
    } else if (kind === 'kitchen') {
      for (const [u, v, k] of [
        [mu + w * 0.18, mv, 0],
        [mu, mv, 0],
        [mu + w * 0.25, mv, 2],
        [mu - w * 0.2, mv, 1],
        [mu + w * 0.2, mv, 1],
      ])
        if (put('island', u, v, k, { room: R, r: q })) {
          lamp(u, v, k);
          break;
        }
      against('wallshelf', R);
      against('sideboard', R);
    } else if (kind === 'bath') {
      for (const s of ['e', 'n', 's', 'w'])
        if (hug(s, 'shower', R, 1, { r: q }) || hug(s, 'shower', R, 0, { r: q })) break;
      against('towels', R);
      for (const [c, s] of [
        [0x7f9aa0, 1],
        [0xf4f1e8, 0.86],
      ])
        E.shape(
          ch,
          X + mu,
          y + 0.03 + (s < 1 ? 0.004 : 0),
          Z + mv,
          0.95 * s,
          0.022,
          0.62 * s,
          c,
          'f_block',
          'carpet',
          slab || null,
        );
    } else {
      against('gallery', R);
      if (kind === 'kids') {
        put('tent', mu, mv + 0.4, 0, { room: R, r: q }) ||
          ['s', 'e', 'w'].some((k) => hug(k, 'tent', R, 0.1, { r: q }) || hug(k, 'tent', R, 0.9, { r: q }));
        against('wallshelf', R);
      } else {
        against('sideboard', R);
        against('wallshelf', R);
      }
      put('rug', mu + 0.3, mv + 0.3, 1, { room: R, r: q }) || put('rug', mu, mv, 0, { room: R, r: q });
      hug('e', 'armchair', R, 0.1, { r: q }) || hug('s', 'armchair', R, 0.9, { r: q });
    }
  }
  // Long bare walls get pictures and shelves, a few steps apart.
  for (const [kind, R] of rooms)
    if (kind !== 'bath')
      for (const g of wallsOf(R, walls)) {
        let n = 0;
        for (let m = g.lo + 1.1; m < g.hi - 1 && n < 3; m += 1.15) {
          const what = (n + (b.seed & 1)) % 2 ? 'gallery' : 'wallshelf',
            e = g.at + g.s * (HOME_ITEMS[what][3] / 2 + 0.005);
          if (put(what, g.alongX ? m : e, g.alongX ? e : m, g.k, { room: R, r: q })) {
            n++;
            m += 1.6;
          }
        }
      }
  // A carpet under every dining table.
  for (const p of b.parts)
    if (p.level === f && p.name === 'Dining table' && p.entries.length) {
      const c = pk(q, [0x8a4a42, 0x47606e, 0xb99a6c, 0x6d7a5a]);
      for (const [i, k] of [c, 0xe0d5be, c].entries())
        E.shape(
          ch,
          p.x,
          y + 0.024 + i * 0.003,
          p.z,
          3.0 - i * 0.12,
          0.018,
          2.9 - i * 0.12,
          k,
          'box',
          'carpet',
          slab || null,
        );
    }
  // Lamps low over the island.
  function lamp(u, v, k) {
    for (const e of [-0.45, 0.45]) {
      const a = u + (k % 2 ? 0 : e),
        c = v + (k % 2 ? e : 0);
      E.box(ch, X + a, y + (top + 1.98) / 2, Z + c, 0.014, top - 1.98, 0.014, 0x1c1e20, above, 'metal');
      E.shape(ch, X + a, y + 1.9, Z + c, 0.24, 0.18, 0.24, 0x2f4a4c, 'f_shade', 'metal', above);
      E.shape(ch, X + a, y + 1.83, Z + c, 0.1, 0.1, 0.1, 0xffe3b0, 'ball', 'glow', above);
    }
  }
}
