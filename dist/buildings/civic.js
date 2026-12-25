// Schools, where young residents learn to be human, and police stations, where somebody notices when it fails.
// furnishSchool() and furnishPolice() run after the floor plan, like workplace() in offices.js: their pieces come last on their floor and have random numbers of their own.
// classrooms() is pure and tested in tests/. It repeats the plan `school` in purposes.js.
import { tiny } from './upholstery.js';
import { placer } from './museum.js';
import { show } from './film.js';

const WOOD = 0xb98d5a,
  DARK = 0x24282c,
  STEEL = 0x8c9499,
  BONE = 0xe9e2cf,
  GOLD = 0xc9a24a,
  BLUE = 0x24406a;
const BRIGHT = [0xd9793a, 0x3a77b5, 0x4f9a4a, 0xd8b23a, 0xb0486a];
export function classrooms(hw, hd, lv, f) {
  const v = lv + 1.48;
  return f === 0 || hw * 2 <= 15
    ? [[-hw, hw, v, hd]]
    : [
        [-hw, -0.08, v, hd],
        [0.08, hw, v, hd],
      ];
}
const legs = (I, w, d, h, c = DARK) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) I.b((a * w) / 2, h / 2, (b * d) / 2, 0.05, h, 0.05, c, 'metal');
};
const board = (w, h, y, film, tag, o = {}) => [
  w + 0.1,
  Math.min(2.4, y + h / 2),
  0.06,
  (I, r, p) => {
    const n = tiny(I.at)();
    I.b(0, y, 0, w + 0.06, h + 0.06, 0.03, o.c ?? 0xf6f4ee, o.m ?? 'plain');
    I.g('pane', 0, y, 0.02, w, h, 1, show(film, o.vary ?? n), 'film');
    I.tag(tag);
    I.spot('look', 0, 1.0, 2, { front: 0 });
  },
  { fc: 0.5, hang: 1 },
];
export const CIVIC_ITEMS = {
  // School
  planets: [
    'Planets',
    3.4,
    0.04,
    3.4,
    (I, r, o) => {
      const H = o.h || 3.2,
        y = H - 0.72,
        P = [
          [0.42, 0.09, 0xb8a088],
          [0.66, 0.13, 0xe0b070],
          [0.94, 0.14, 0x4a8ac0],
          [1.18, 0.11, 0xc8603a],
          [1.42, 0.27, 0xd8b088],
          [1.62, 0.21, 0xe0cc90],
        ];
      I.g('cyl', 0, (H + y) / 2, 0, 0.012, H - y, 0.012, DARK, 'metal');
      I.g('ball', 0, y, 0, 0.4, 0.4, 0.4, 0xffc860, 'glow');
      P.forEach(([R, s, c], i) => {
        const a = i * 2.3 + 0.6,
          x = Math.sin(a) * R,
          z = Math.cos(a) * R;
        I.b(x / 2, y + 0.26, z / 2, 0.01, 0.01, R, DARK, 'metal', 0, a);
        I.g('cyl', x, y + 0.12, z, 0.006, 0.28, 0.006, DARK, 'metal');
        I.g('ball', x, y - 0.04, z, s, s, s, c, 'ceramic');
        if (i === 5) I.g('x_ring', x, y - 0.04, z, 0.38, 0.38, 1.6, 0xc8b080, 'ceramic', Math.PI / 2 + 0.4);
        if (i === 2) I.g('ball', x + 0.12, y + 0.02, z, 0.04, 0.04, 0.04, 0xd8d8d4, 'ceramic');
      });
    },
    { ghost: 1, air: 1 },
  ],
  garland: [
    'Paper garlands',
    0.6,
    0.04,
    5.6,
    (I, r, o) => {
      const H = o.h || 3.2,
        L = o.l || 5.6,
        q = Math.floor(tiny(I.at)() * 5),
        n = Math.round(L / 0.34);
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n,
          z = (t - 0.5) * L,
          y = H - 0.16 - 0.62 * 4 * t * (1 - t);
        I.b(0, y, z, 0.012, 0.012, (L / n) * 1.12, 0xf4f1e6, 'plain', (((t - 0.5) * 4 * 0.62) / L) * 2);
        I.b(0, y - 0.1, z, 0.008, 0.13, 0.19, BRIGHT[(i + q) % 5], 'plain');
        I.b(0, y - 0.185, z, 0.008, 0.12, 0.12, BRIGHT[(i + q) % 5], 'plain', Math.PI / 4);
      }
    },
    { ghost: 1, air: 1 },
  ],
  paint: [
    'Painting table',
    1.9,
    0.95,
    1.5,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 0.56, 0, 1.88, 0.05, 0.9, 0xf0ece0, 'plain');
      legs(I, 1.7, 0.74, 0.54);
      for (let i = 0; i < 4; i++) {
        const x = ((i % 2) - 0.5) * 0.95,
          z = (i > 1 ? 1 : -1) * 0.22;
        I.b(x, 0.59, z, 0.38, 0.008, 0.28, 0xfdfcf6, 'plain', 0, q() * 0.4 - 0.2);
        for (let j = 0; j < 4; j++)
          I.b(
            x + (q() - 0.5) * 0.26,
            0.597,
            z + (q() - 0.5) * 0.18,
            0.05 + q() * 0.09,
            0.004,
            0.03 + q() * 0.05,
            BRIGHT[Math.floor(q() * 5)],
            'plain',
            0,
            q() * 3,
          );
        I.g('f_disc', x, 0.36, z * 3.0, 0.32, 0.06, 0.32, BRIGHT[i], 'plain');
        I.g('cyl', x, 0.18, z * 3.0, 0.05, 0.34, 0.05, DARK, 'metal');
        I.spot('write', x, z * 3.0, z > 0 ? 2 : 0, { h: 0.4, front: 0.0, side: 0.5, kid: 1, role: 'Student' });
      }
      for (let i = 0; i < 5; i++) I.g('cyl', -0.16 + i * 0.08, 0.62, 0, 0.065, 0.07, 0.065, BRIGHT[i], 'ceramic');
      I.tag(['Painting Table', 'Blue is for sky, green is for grass, pink is for Mr. Zorp.']);
    },
    {},
  ],
  modelhuman: [
    'Model human',
    0.8,
    1.95,
    0.6,
    (I) => {
      const b = (x, y, z, sx, sy, sz, g = 'ball') => I.g(g, x, y, z, sx, sy, sz, BONE, 'ceramic');
      I.g('f_disc', 0, 0.05, 0, 0.56, 0.1, 0.56, DARK, 'plain');
      I.g('cyl', 0, 0.6, -0.09, 0.025, 1.1, 0.025, STEEL, 'chrome');
      b(0, 1.7, 0, 0.19, 0.23, 0.22);
      b(0, 1.6, 0.05, 0.12, 0.08, 0.12);
      for (const s of [-1, 1]) I.g('ball', s * 0.043, 1.7, 0.092, 0.055, 0.06, 0.04, DARK, 'plain');
      I.b(0, 1.6, 0.112, 0.08, 0.015, 0.01, DARK, 'plain');
      for (let i = 0; i < 9; i++) b(0, 1.52 - i * 0.065, -0.03, 0.055, 0.045, 0.06);
      for (let i = 0; i < 5; i++)
        for (const s of [-1, 1])
          I.g(
            'cyl',
            s * 0.085,
            1.4 - i * 0.062,
            0.02,
            0.018,
            0.17 - 0.012 * Math.abs(i - 2),
            0.018,
            BONE,
            'ceramic',
            s * 0.0 + 0.9,
            0,
            s * 1.15,
          );
      I.b(0, 1.29, 0.085, 0.035, 0.24, 0.02, BONE, 'ceramic');
      b(0, 0.93, 0, 0.28, 0.13, 0.15);
      for (const s of [-1, 1]) {
        I.g('cyl', s * 0.12, 1.46, 0.0, 0.022, 0.2, 0.022, BONE, 'ceramic', 0, 0, s * 1.45);
        b(s * 0.21, 1.44, 0, 0.06, 0.06, 0.06);
        b(s * 0.24, 1.28, 0, 0.035, 0.3, 0.035, 'cyl');
        b(s * 0.24, 1.12, 0, 0.045, 0.045, 0.045);
        b(s * 0.25, 0.98, 0.02, 0.03, 0.27, 0.03, 'cyl');
        b(s * 0.255, 0.8, 0.03, 0.06, 0.13, 0.03);
        b(s * 0.09, 0.7, 0, 0.045, 0.42, 0.045, 'cyl');
        b(s * 0.09, 0.48, 0.0, 0.065, 0.065, 0.065);
        b(s * 0.09, 0.28, 0, 0.038, 0.38, 0.038, 'cyl');
        b(s * 0.09, 0.115, 0.05, 0.07, 0.04, 0.2);
      }
      I.tag(['Model Human', 'Shown without its outside. Pupils may ask it questions. It is more honest than most.']);
    },
    { fc: 0.4 },
  ],
  volcano: [
    'Science table',
    1.8,
    1.45,
    0.8,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 0.72, 0, 1.78, 0.05, 0.78, 0x3a4044, 'plain');
      legs(I, 1.62, 0.62, 0.7);
      for (let i = 0; i < 5; i++)
        I.g(
          'f_disc',
          -0.42,
          0.77 + i * 0.055,
          0,
          0.62 - i * 0.105,
          0.07,
          0.56 - i * 0.095,
          [0x5a4636, 0x6a5240][i % 2],
          'fabric',
        );
      I.g('ball', -0.42, 1.055, 0, 0.13, 0.05, 0.13, 0xff7a30, 'glow');
      for (let i = 0; i < 4; i++)
        I.b(
          -0.42 + Math.sin(i * 1.7) * 0.17,
          0.92,
          Math.cos(i * 1.7) * 0.15,
          0.035,
          0.03,
          0.17,
          0xe8501e,
          'glow',
          0.85,
          i * 1.7,
        );
      for (let i = 0; i < 4; i++) {
        const x = 0.2 + i * 0.18,
          c = BRIGHT[Math.floor(q() * 5)];
        I.g('cyl', x, 0.8, -0.12, 0.09, 0.1, 0.09, c, 'ceramic');
        I.g('f_vase', x, 0.86, -0.12, 0.1, 0.22, 0.1, 0xc8d8dc, 'glass');
      }
      for (let i = 0; i < 5; i++) I.g('cyl', 0.24 + i * 0.1, 0.86, 0.2, 0.028, 0.16, 0.028, BRIGHT[i], 'ceramic');
      I.b(0.44, 0.8, 0.2, 0.56, 0.03, 0.09, WOOD, 'wood');
      I.b(0.44, 0.88, 0.2, 0.56, 0.02, 0.09, WOOD, 'wood');
      I.tag(['Volcano', 'First prize. The jury has almost recovered.']);
    },
    { fc: 0.5 },
  ],
  classpet: [
    'Class pet',
    1.1,
    1.3,
    0.55,
    (I) => {
      I.b(0, 0.36, 0, 1.08, 0.7, 0.52, WOOD, 'wood');
      for (const s of [-1, 1]) I.b(s * 0.265, 0.36, 0.262, 0.5, 0.6, 0.012, 0xc8a070, 'wood');
      I.b(0, 0.735, 0, 0.92, 0.05, 0.44, DARK, 'plain');
      I.b(0, 0.785, 0, 0.88, 0.05, 0.4, 0xd8bc88, 'carpet');
      for (const z of [-0.21, 0.21]) I.b(0, 0.98, z, 0.9, 0.44, 0.012, 0x5f7070, 'glass');
      for (const x of [-0.45, 0.45]) I.b(x, 0.98, 0, 0.012, 0.44, 0.42, 0x5f7070, 'glass');
      I.b(0, 1.21, 0, 0.92, 0.03, 0.44, DARK, 'plain');
      I.g('ball', 0.1, 0.87, 0.03, 0.24, 0.17, 0.2, 0x8a8a86, 'fabric');
      for (const s of [-1, 1]) {
        I.g('ball', 0.1 + s * 0.045, 0.9, 0.12, 0.045, 0.05, 0.03, 0xf8f8f4, 'plain');
        I.g('ball', 0.1 + s * 0.045, 0.9, 0.135, 0.02, 0.025, 0.012, DARK, 'plain');
      }
      I.g('f_cushion', -0.24, 0.9, 0, 0.1, 0.24, 0.1, 0x4f8a4a, 'fabric');
      I.g('f_cushion', -0.17, 0.93, 0, 0.1, 0.06, 0.06, 0x4f8a4a, 'fabric');
      I.tag(['Kevin', 'Our class pet. He is a stone. He has never disappointed anyone.']);
      I.spot('look', 0, 0.75, 2, { front: 0, kid: 1, role: 'Student' });
    },
    { fc: 0.6 },
  ],
  readcorner: [
    'Reading corner',
    2.4,
    1.0,
    2.0,
    (I) => {
      const q = tiny(I.at);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 3; j++)
          I.b(-0.88 + i * 0.585, 0.016, -0.62 + j * 0.6, 0.565, 0.024, 0.58, BRIGHT[(i + j * 2) % 5], 'carpet');
      for (const [x, z, k, c] of [
        [-0.7, 0.35, 2, 0],
        [0.6, 0.45, 2, 2],
        [0, -0.1, 2, 1],
      ]) {
        I.g('f_tub', x, 0.24, z, 0.56, 0.48, 0.56, BRIGHT[(c + Math.floor(q() * 5)) % 5], 'fabric', 0, Math.PI);
        I.g('f_cushion', x, 0.27, z + 0.04, 0.44, 0.18, 0.44, 0xf0ece0, 'fabric');
        I.spot('read', x, z + 0.02, k, { h: 0.3, front: 0.6, kid: 1, role: 'Student' });
      }
      I.b(0, 0.4, -0.84, 2.2, 0.78, 0.28, 0xf0ece0, 'plain');
      for (let j = 0; j < 2; j++) {
        I.b(0, 0.24 + j * 0.35, -0.72, 2.08, 0.28, 0.06, 0x8a8478, 'plain');
        for (let i = 0; i < 18; i++)
          I.b(
            -0.97 + i * 0.114,
            0.215 + j * 0.35,
            -0.7,
            0.05 + q() * 0.045,
            0.19 + q() * 0.06,
            0.1,
            BRIGHT[Math.floor(q() * 5)],
            'plain',
          );
      }
      I.g('ball', -0.8, 0.9, -0.84, 0.2, 0.2, 0.2, 0x4a8ac0, 'ceramic');
      I.g('f_pillow', 0.7, 0.92, -0.84, 0.24, 0.26, 0.16, 0xb08050, 'fabric');
      I.g('ball', 0.7, 1.08, -0.84, 0.17, 0.16, 0.15, 0xb08050, 'fabric');
      for (const s of [-1, 1]) I.g('ball', 0.7 + s * 0.07, 1.16, -0.84, 0.06, 0.06, 0.05, 0xb08050, 'fabric');
    },
    {},
  ],
  hooks: [
    'Coat hooks',
    2.4,
    1.7,
    0.3,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 1.45, -0.12, 2.36, 0.16, 0.03, WOOD, 'wood');
      for (let i = 0; i < 7; i++) {
        const x = -1.02 + i * 0.34,
          c = BRIGHT[Math.floor(q() * 5)];
        I.g('cyl', x, 1.44, -0.07, 0.02, 0.08, 0.02, STEEL, 'chrome', Math.PI / 2);
        if (q() < 0.55) {
          I.g('f_block', x, 1.08, -0.03, 0.26, 0.62, 0.12, c, 'fabric');
          for (const s of [-1, 1])
            I.g('f_block', x + s * 0.15, 1.1, -0.03, 0.08, 0.5, 0.09, c, 'fabric', 0, 0, s * 0.12);
        } else {
          I.g('f_cushion', x, 1.14, -0.01, 0.27, 0.36, 0.18, c, 'fabric');
          I.g('f_cushion', x, 1.07, 0.09, 0.19, 0.17, 0.07, BRIGHT[Math.floor(q() * 5)], 'fabric');
          I.b(x, 1.38, -0.04, 0.03, 0.14, 0.02, DARK, 'plain');
        }
      }
    },
    { hang: 1, fc: 0.5 },
  ],
  worldmap: [
    'World map',
    ...board(2.2, 1.3, 1.65, 'map', ['Map of the Human World', 'Home is not on it. Please do not draw it in again.'], {
      vary: 0.3,
      c: WOOD,
      m: 'wood',
    }),
  ],
  elements: [
    'Periodic table',
    ...board(1.7, 1.05, 1.65, 'elements', ['Periodic Table', 'Humans have found 118. We told them there are 118.']),
  ],
  drawings: [
    'Pupils’ drawings',
    ...board(
      2.4,
      1.0,
      1.55,
      'drawings',
      ['My Human Family', 'Task: draw a normal family. Marks were taken off for every extra arm.'],
      { c: WOOD, m: 'wood' },
    ),
  ],
  // Police station
  caseboard: [
    'Case board',
    2.7,
    2.1,
    0.1,
    (I) => {
      I.b(0, 1.45, 0, 2.66, 1.36, 0.05, 0x5a3c26, 'wood');
      I.g('pane', 0, 1.45, 0.028, 2.56, 1.26, 1, show('case', tiny(I.at)()), 'film');
      I.tag(['The Human Case', 'All strings lead to one person. Nobody has looked behind the board yet.']);
      I.spot('look', -0.4, 1.0, 2, { front: 0, staff: 1, role: 'Detective' });
      I.spot('look', 0.6, 1.1, 2, { front: 0, staff: 1, role: 'Detective' });
    },
    { fc: 0.9, hang: 1 },
  ],
  wanted: [
    'Wanted poster',
    ...board(0.62, 0.86, 1.62, 'wanted', [
      'Wanted: One Human',
      'Two arms, two legs, sweats, blinks. Last seen looking at this poster.',
    ]),
  ],
  heightwall: [
    'Height chart',
    1.8,
    2.4,
    1.9,
    (I) => {
      I.b(0, 1.22, -0.9, 1.76, 2.3, 0.04, 0xf2f2ee, 'plain');
      I.g('pane', 0, 1.22, -0.878, 1.72, 2.26, 1, show('heights', 0.1), 'film');
      I.b(0, 0.014, -0.45, 1.2, 0.02, 0.8, DARK, 'carpet');
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.5;
        I.g(
          'cyl',
          Math.sin(a) * 0.17,
          0.58,
          0.72 + Math.cos(a) * 0.17,
          0.022,
          1.2,
          0.022,
          DARK,
          'metal',
          -Math.cos(a) * 0.28,
          0,
          Math.sin(a) * 0.28,
        );
      }
      I.b(0, 1.26, 0.72, 0.2, 0.15, 0.13, DARK, 'plain');
      I.g('cyl', 0, 1.26, 0.61, 0.1, 0.12, 0.1, DARK, 'plain', Math.PI / 2);
      I.g('f_disc', 0, 1.26, 0.548, 0.075, 0.012, 0.075, 0x3a6a8a, 'chrome', Math.PI / 2);
      I.b(0.0, 1.37, 0.7, 0.1, 0.06, 0.06, 0xe8e8e0, 'plain');
      I.tag(['Height Chart', 'It starts at two arms and goes up.']);
      I.spot('stand', 0, -0.45, 2, { front: 0 });
    },
    { fc: 0.5 },
  ],
  dispatch: [
    'Dispatch desk',
    3.4,
    1.75,
    1.5,
    (I) => {
      const q = tiny(I.at)();
      I.b(0, 0.73, -0.15, 3.3, 0.05, 0.85, 0x3a4248, 'plain');
      I.b(0, 0.36, -0.5, 3.2, 0.7, 0.06, BLUE, 'paint');
      for (const s of [-1, 0, 1]) {
        I.b(s * 1.08, 0.37, -0.15, 0.05, 0.7, 0.78, DARK, 'plain');
        I.b(s * 1.02, 1.22, -0.42, 0.98, 0.6, 0.05, DARK, 'plain', 0, s * -0.28);
        const n = Math.sin(s * -0.28) * 0.03;
        I.g(
          'pane',
          s * 1.02 + n,
          1.22,
          -0.39,
          0.92,
          0.54,
          1,
          show(s ? (s < 0 ? 'servers' : 'code') : 'citymap', (q + s * 0.3 + 1) % 1),
          'film',
          0,
          s * -0.28,
        );
        I.b(s * 1.02, 0.84, -0.44, 0.07, 0.2, 0.05, DARK, 'metal');
      }
      for (const s of [-1, 1]) {
        I.b(s * 0.75, 0.765, -0.02, 0.46, 0.02, 0.16, DARK, 'plain');
        I.b(s * 0.3, 0.79, -0.08, 0.12, 0.07, 0.12, DARK, 'plain');
        I.g('cyl', s * 0.3, 0.95, -0.1, 0.012, 0.28, 0.012, DARK, 'plain', 0.3);
        I.g('ball', s * 0.3, 1.08, -0.06, 0.04, 0.05, 0.04, DARK, 'plain');
        I.b(s * 0.75, 0.47, 0.42, 0.48, 0.08, 0.46, DARK, 'fabric');
        I.b(s * 0.75, 0.8, 0.64, 0.44, 0.5, 0.07, DARK, 'fabric');
        I.g('cyl', s * 0.75, 0.24, 0.42, 0.05, 0.44, 0.05, STEEL, 'chrome');
        I.g('f_disc', s * 0.75, 0.03, 0.42, 0.5, 0.05, 0.5, DARK, 'plain');
        I.spot('type', s * 0.75, 0.4, 2, { h: 0.5, front: -0.75, staff: 1, role: 'Police officer' });
      }
      I.tag(['Dispatch', '“A person who says please to a door? We are on our way.”']);
    },
    { bc: 0.4 },
  ],
  doughnuts: [
    'Doughnut table',
    1.3,
    1.15,
    0.6,
    (I) => {
      const q = tiny(I.at),
        C = [0xe07a9a, 0x5a3424, 0xf0e2c8, 0x8ac0d0];
      I.b(0, 0.74, 0, 1.28, 0.04, 0.58, WOOD, 'wood');
      legs(I, 1.14, 0.46, 0.72);
      for (const x of [-0.34, 0.1]) {
        I.b(x, 0.775, 0, 0.4, 0.03, 0.4, 0xf0b8c4, 'plain');
        I.b(x, 0.9, -0.21, 0.4, 0.26, 0.02, 0xf0b8c4, 'plain', -0.2);
        for (let i = 0; i < 9; i++)
          if (q() < 0.85) {
            const u = x - 0.12 + (i % 3) * 0.12,
              z = -0.12 + Math.floor(i / 3) * 0.12;
            I.g('ball', u, 0.808, z, 0.108, 0.055, 0.108, 0xc88a4a, 'fabric');
            I.g('ball', u, 0.822, z, 0.098, 0.042, 0.098, C[Math.floor(q() * 4)], 'ceramic');
            I.g('f_disc', u, 0.842, z, 0.03, 0.006, 0.03, 0x6a4020, 'plain');
          }
      }
      I.g('cyl', 0.46, 0.88, -0.05, 0.16, 0.24, 0.16, STEEL, 'chrome');
      for (let i = 0; i < 3; i++) I.g('cyl', 0.4 + i * 0.08, 0.8, 0.18, 0.065, 0.08, 0.065, 0xf5f2ea, 'ceramic');
      I.tag(['Evidence, Exhibit D', 'Half of it has been examined. The other half is planned for this afternoon.']);
      I.spot('drink', 0, 0.8, 2, { front: 0 });
    },
    { fc: 0.6 },
  ],
  exhibits: [
    'Evidence shelf',
    2.0,
    2.1,
    0.55,
    (I) => {
      const q = tiny(I.at);
      for (const a of [-1, 1]) for (const b of [-1, 1]) I.b(a * 0.96, 1.04, b * 0.24, 0.05, 2.08, 0.05, STEEL, 'metal');
      for (let j = 0; j < 4; j++) {
        I.b(0, 0.14 + j * 0.58, 0, 1.96, 0.04, 0.52, STEEL, 'metal');
        if (j < 3)
          for (let i = 0; i < 4; i++) {
            const h = 0.28 + q() * 0.18,
              x = -0.72 + i * 0.48;
            if (q() < 0.8) {
              I.b(
                x,
                0.16 + j * 0.58 + h / 2,
                0,
                0.4,
                h,
                0.44,
                [0xb8946a, 0xa88458, 0xc4a278][Math.floor(q() * 3)],
                'plain',
              );
              I.b(x, 0.18 + j * 0.58 + h * 0.5, 0.224, 0.18, 0.11, 0.006, 0xf4f2ea, 'plain');
              I.b(x, 0.18 + j * 0.58 + h * 0.52, 0.228, 0.12, 0.02, 0.004, 0xb03a2e, 'plain');
            } else {
              I.g('ball', x, 0.28 + j * 0.58, 0, 0.22, 0.2, 0.2, BRIGHT[Math.floor(q() * 5)], 'fabric');
            }
          }
      }
      I.tag(['Evidence', 'Box 12: one umbrella, used on a dry day. Box 13: a joke, not understood.']);
    },
    { fc: 0.6 },
  ],
  question: [
    'Interview table',
    2.6,
    1.0,
    2.6,
    (I, r, o) => {
      const H = o.h || 3.2;
      I.b(0, 0.012, 0, 3.6, 0.02, 3.4, 0x3a4248, 'carpet');
      I.b(0, 0.73, 0, 1.4, 0.05, 0.8, STEEL, 'metal');
      legs(I, 1.24, 0.66, 0.7);
      for (const s of [-1, 1]) {
        const z = s * 0.78;
        I.b(0, 0.45, z, 0.44, 0.05, 0.42, DARK, 'plain');
        I.b(0, 0.74, z + s * 0.2, 0.42, 0.44, 0.04, DARK, 'plain');
        for (const a of [-1, 1])
          for (const b of [-1, 1]) I.b(a * 0.18, 0.22, z + b * 0.17, 0.03, 0.44, 0.03, STEEL, 'metal');
        I.spot('chatSit', 0, z, s < 0 ? 0 : 2, {
          h: 0.48,
          front: 0.0,
          side: 0.6,
          staff: s < 0 ? 1 : undefined,
          role: s < 0 ? 'Detective' : undefined,
        });
      }
      I.g('cyl', 0, (H + 1.72) / 2, 0, 0.012, H - 1.72, 0.012, DARK, 'metal');
      I.g('f_shade', 0, 1.7, 0, 0.5, 0.24, 0.5, DARK, 'metal');
      I.g('ball', 0, 1.62, 0, 0.13, 0.1, 0.13, 0xffe6b0, 'glow');
      I.b(0.35, 0.775, 0.1, 0.18, 0.05, 0.11, DARK, 'plain');
      I.g('cyl', -0.3, 0.8, -0.12, 0.065, 0.09, 0.065, 0xf5f2ea, 'ceramic');
      I.b(-0.05, 0.762, 0.05, 0.22, 0.012, 0.3, 0xf4f2ea, 'plain', 0, 0.2);
      I.tag(['Interview Table', 'Question one: how many bones do you have? Take your time. Humans always know.']);
    },
    {},
  ],
};

const anywhere = (hug, q, sides, n, room, o) => {
  const j = Math.floor(q() * sides.length);
  for (let i = 0; i < sides.length; i++) {
    const p = hug(sides[(i + j) % sides.length], n, room, q(), o);
    if (p) return p;
  }
  return null;
};
// Boards hang on walls inside the house if there is room, and only then in front of windows.
const onWall = (hug, q, inner, outer, n, room, o) => {
  for (const s of inner)
    for (let i = 0, k = q(); i < 5; i++) {
      const p = hug(s, n, room, (k + i * 0.21) % 1, o);
      if (p) return p;
    }
  return anywhere(hug, q, outer, n, room, o);
};
export function furnishSchool(E, ch, b, { f, h, hw, hd, lv, put, hug }) {
  const q = tiny(b.seed + f * 457 + 41),
    o = { r: q, h },
    R = classrooms(hw, hd, lv, f),
    P = ['worldmap', 'elements', 'drawings'];
  R.forEach((A, i) => {
    const w = A[1] - A[0];
    const d = A[3] - A[2],
      mid = (A[0] + A[1]) / 2;
    put('planets', mid, A[2] + d * 0.5, 0, o);
    for (const t of [0.28, 0.72]) if (d > 6) put('garland', A[0] + w * (w > 6 ? t : 0.5), A[3] - 3.2, 0, o);
    const n = (f + i) % 2;
    for (const k of n ? ['volcano', 'classpet', 'modelhuman'] : ['modelhuman', 'readcorner', 'classpet'])
      anywhere(hug, q, ['s', 'n', 'e', 'w'], k, A, o);
    // Large rooms have space left behind the desks.
    const place = placer({ hw, hd, put, q, free: (u, v) => u > A[0] + 1 && u < A[1] - 1 && v > A[2] + 3 });
    for (const k of ['paint', 'readcorner', 'paint', 'volcano', 'classpet'].slice(0, Math.floor((w * d) / 70) + 1))
      place(k, o, [0, 1], [mid, A[3] - 2]);
    for (let j = 0; j < 3; j++)
      onWall(hug, q, R.length > 1 ? ['n', i ? 'w' : 'e'] : ['n'], ['s', 'e', 'w'], P[(i + f + j) % 3], A, o);
  });
  const C = [-hw, hw, -hd, lv + 1.32];
  for (const k of ['hooks', 'hooks', 'drawings']) hug('s', k, C, q(), o);
}
export function furnishPolice(E, ch, b, { h, hw, hd, lv, put, hug }) {
  const q = tiny(b.seed + 77),
    o = { r: q, h },
    F = [-hw, hw, lv + 0.08, hd],
    place = placer({ hw, hd, put, q }),
    all = ['n', 'e', 'w', 's'];
  onWall(hug, q, ['n'], ['e', 'w', 's'], 'caseboard', F, o);
  place('dispatch', {}, [0, 2], [hw * 0.1, hd * 0.75]);
  const p = place('question', { h }, [0], [-hw * 0.25, hd * 0.45]);
  if (p) {
    const u = p.x - b.x,
      v = p.z - b.z;
    put('glasswall', u, v - 1.85, 0, { r: q });
  }
  for (const k of ['heightwall', 'exhibits', 'doughnuts', 'exhibits']) anywhere(hug, q, all, k, F, o);
  for (let i = 0; i < 5; i++) onWall(hug, q, i < 3 ? ['n'] : [], ['e', 'w', 's'], 'wanted', F, o);
  if (q() < 0.5) onWall(hug, q, ['n'], ['e', 'w'], 'worldmap', F, o);
}
