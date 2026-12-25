// Where residents pretend to work: lobbies with a living wall, and office floors with glass meeting rooms, phone booths and too many ideas.
// workplace() runs after the floor plan, like equip() in clinic.js: its pieces come last on their floor and have random numbers of their own.
import { tiny } from './upholstery.js';
import { placer } from './museum.js';
import { show } from './film.js';

const WHITE = 0xeef0ee,
  STEEL = 0xb4babc,
  DARK = 0x24282c,
  GOLD = 0xc9a24a,
  LEAF = [0x5e8a46, 0x7a9c50, 0x4c7446, 0x86a85c];
const SOFT = [0x3f6f78, 0xc87a4a, 0x5a6a4a, 0x8a5a6a, 0xd0a848];
// What is on somebody's screen, by a number that belongs to its place.
export const working = (n) => ['sheet', 'charts', 'code', 'mail'][Math.abs(Math.floor(n)) % 4];
// The chair everybody gets, turned towards -z, its seat at (x, z).
export const officeChair = (I, x, z, c = 0x2b3035) => {
  const make = () => {
    I.b(x, 0.475, z, 0.48, 0.085, 0.46, c, 'fabric');
    I.b(x, 0.82, z + 0.235, 0.44, 0.5, 0.07, c, 'fabric', -0.1);
    I.b(x, 0.6, z + 0.27, 0.05, 0.3, 0.03, DARK, 'plain', -0.1);
    I.g('cyl', x, 0.27, z, 0.055, 0.36, 0.055, 0x8e9395, 'chrome');
    for (let i = 0; i < 5; i++) {
      const a = i * 1.2566 + 0.3;
      I.b(x + Math.sin(a) * 0.14, 0.085, z + Math.cos(a) * 0.14, 0.045, 0.035, 0.28, DARK, 'plain', 0, a);
      I.g('ball', x + Math.sin(a) * 0.27, 0.035, z + Math.cos(a) * 0.27, 0.06, 0.07, 0.06, DARK, 'plain');
    }
    for (const s of [-1, 1]) {
      I.b(x + s * 0.27, 0.68, z + 0.02, 0.05, 0.03, 0.26, DARK, 'plain');
      I.b(x + s * 0.27, 0.57, z + 0.05, 0.03, 0.2, 0.04, DARK, 'plain');
    }
  };
  I.as ? I.as('Office chair', make) : make();
};
// Two or three things that somebody keeps on their desk.
export const clutter = (I) => {
  const q = tiny(I.at + 5),
    n = Math.floor(q() * 4);
  if (n === 0) {
    I.g('f_pot', 0.62, 0.8, -0.52, 0.1, 0.1, 0.1, 0xe8e4da, 'ceramic');
    I.g('f_fern', 0.62, 0.92, -0.52, 0.24, 0.22, 0.24, LEAF[Math.floor(q() * 4)], 'fabric');
  } else if (n === 1) {
    I.b(0.6, 0.84, -0.55, 0.15, 0.18, 0.02, GOLD, 'chrome', -0.2);
    I.b(0.6, 0.84, -0.538, 0.12, 0.15, 0.004, [0x9fc0d0, 0xd9b48a, 0x8fb06a][Math.floor(q() * 3)], 'plain', -0.2);
  } else if (n === 2) {
    I.g('f_disc', 0.6, 0.765, -0.54, 0.14, 0.02, 0.14, DARK, 'metal');
    I.g('cyl', 0.6, 0.92, -0.54, 0.016, 0.32, 0.016, DARK, 'metal');
    I.b(0.52, 1.08, -0.5, 0.24, 0.03, 0.07, DARK, 'metal', 0, 0.5);
    I.b(0.52, 1.062, -0.5, 0.21, 0.008, 0.05, 0xfff0d0, 'glow', 0, 0.5);
  } else
    for (let i = 0; i < 4; i++)
      I.b(
        0.58 + q() * 0.03,
        0.77 + i * 0.03,
        -0.5 + q() * 0.03,
        0.22,
        0.028,
        0.3,
        [0xf4f1e6, 0xc8a878, 0x7f9aa8, 0xf4f1e6][i],
        'plain',
        0,
        q() * 0.3 - 0.15,
      );
  for (let i = 0; i < 2; i++)
    I.b(
      -0.45 + i * 0.07,
      0.935 + q() * 0.05,
      -0.439,
      0.05,
      0.05,
      0.003,
      [0xf2d65a, 0xf0a0b0, 0x9ad0a0][Math.floor(q() * 3)],
      'plain',
      0,
      0,
      q() * 0.3 - 0.15,
    );
  I.b(0.18, 0.762, -0.12, 0.07, 0.022, 0.11, DARK, 'plain');
};
const panes = (I, w, h, lo, n) => {
  for (let i = 0; i <= n; i++) I.b(-w / 2 + (i * w) / n, h / 2, 0, 0.05, h, 0.08, STEEL, 'metal');
  I.b(0, h, 0, w + 0.05, 0.06, 0.1, STEEL, 'metal');
  I.b(0, 0.04, 0, w + 0.05, 0.08, 0.1, STEEL, 'metal');
  for (let i = 0; i < n; i++)
    I.b(-w / 2 + ((i + 0.5) * w) / n, (h + lo) / 2, 0, w / n - 0.05, h - lo - 0.05, 0.02, 0x5f7070, 'glass');
  for (let i = 0; i < n * 3; i++)
    I.b(-w / 2 + ((i + 0.5) * w) / n / 3, 1.25, 0.014, w / n / 3 - 0.12, 0.1, 0.004, 0xdfe6e4, 'plain');
};
export const OFFICE_ITEMS = {
  greenwall: [
    'Living wall',
    5.0,
    3.0,
    0.56,
    (I) => {
      const q = tiny(I.at);
      I.b(0, 1.5, -0.12, 5.0, 3.0, 0.2, 0x2a332c, 'plain');
      I.b(0, 0.16, 0.06, 5.0, 0.32, 0.44, WHITE, 'marble');
      for (let j = 0; j < 5; j++)
        for (let i = 0; i < 9; i++) {
          const x = -2.2 + i * 0.55 + (j % 2) * 0.14,
            y = 0.62 + j * 0.52;
          if (Math.hypot(x, (y - 1.75) * 1.1) < 0.72) continue;
          const c = LEAF[Math.floor(q() * 4)];
          if (q() < 0.45) I.g('f_fern', x, y, 0.1, 0.85, 0.62, 0.5, c, 'fabric', 0.5, q() * 6);
          else I.g('leaf', x, y, 0.08, 0.8, 0.72, 0.42, c, 'leaf', 0, 0, q() * 3);
        }
      I.g('f_disc', 0, 1.75, 0.1, 1.3, 0.1, 1.3, 0x1c2a2c, 'plain', Math.PI / 2);
      I.g('x_ring', 0, 1.75, 0.16, 1.24, 1.24, 2.4, GOLD, 'chrome');
      for (const s of [-1, 1])
        I.g('ball', s * 0.22, 1.75, 0.16, 0.24, 0.4, 0.05, s < 0 ? 0xffc98a : 0xc8ff9a, 'glow', 0, 0, s * 0.35);
      for (const s of [-1, 1]) I.b(s * 1.7, 3.03, 0.05, 1.2, 0.05, 0.24, 0xfff1d6, 'glow');
      I.tag(['Living Wall', 'Every company needs one. It knows more about us than the board does.']);
    },
    { fc: 0.6 },
  ],
  lounge: [
    'Lounge island',
    3.4,
    3.6,
    3.4,
    (I) => {
      const q = tiny(I.at),
        c = SOFT[Math.floor(q() * 5)];
      I.g('f_disc', 0, 0.15, 0, 3.0, 0.3, 3.0, DARK, 'plain');
      for (let i = 0; i < 14; i++) {
        const a = (i * Math.PI) / 7;
        I.b(Math.sin(a) * 1.26, 0.38, Math.cos(a) * 1.26, 0.6, 0.18, 0.66, c, 'fabric', 0, a);
      }
      I.g('cyl', 0, 0.48, 0, 1.62, 0.8, 1.62, WHITE, 'ceramic');
      I.g('cyl', 0, 0.885, 0, 1.5, 0.02, 1.5, 0x3a2a1e, 'fabric');
      I.g('cyl', 0, 1.62, 0, 0.13, 1.56, 0.13, 0x6a4b33, 'wood');
      for (let i = 0; i < 3; i++)
        I.g(
          'cyl',
          Math.sin(i * 2.1) * 0.24,
          2.42,
          Math.cos(i * 2.1) * 0.24,
          0.06,
          0.7,
          0.06,
          0x6a4b33,
          'wood',
          Math.cos(i * 2.1) * 0.6,
          0,
          -Math.sin(i * 2.1) * 0.6,
        );
      for (const [x, y, z, s] of [
        [0, 3.0, 0, 1.7],
        [0.55, 2.72, 0.2, 1.2],
        [-0.5, 2.76, 0.3, 1.2],
        [0.05, 2.7, -0.55, 1.25],
      ])
        I.g('leaf', x, y, z, s, s * 0.82, s, LEAF[0], 'leaf', 0, x * 3);
      for (let i = 0; i < 7; i++)
        I.g(
          'f_fern',
          Math.sin(i * 0.9) * 0.5,
          1.02,
          Math.cos(i * 0.9) * 0.5,
          0.6,
          0.42,
          0.6,
          LEAF[1 + (i % 3)],
          'fabric',
          0,
          i,
        );
      for (const [x, z, k] of [
        [0, 1.28, 0],
        [1.28, 0, 1],
        [0, -1.28, 2],
        [-1.28, 0, 3],
      ])
        I.spot('phoneSit', x, z, k, { h: 0.48, front: 0.85 });
    },
    { fc: 0.7, bc: 0.7 },
  ],
  gates: [
    'Security gates',
    4.0,
    1.05,
    1.3,
    (I) => {
      for (let i = 0; i < 4; i++) {
        const x = -1.8 + i * 1.2;
        I.b(x, 0.5, 0, 0.2, 1.0, 1.26, 0xd9dddd, 'metal');
        I.b(x, 1.01, 0, 0.24, 0.03, 1.3, DARK, 'plain');
        I.b(x, 1.03, 0.45, 0.1, 0.008, 0.22, 0x9affc0, 'glow');
        I.b(x, 0.66, 0.64, 0.1, 0.1, 0.012, 0x9affc0, 'glow');
      }
      for (let i = 0; i < 3; i++)
        for (const s of [-1, 1]) I.b(-1.2 + i * 1.2 + s * 0.25, 0.62, 0, 0.46, 0.7, 0.02, 0x5f7070, 'glass');
      I.tag([
        'Security Gates',
        'They open for everybody who looks as if they belong here. Walking around them also works.',
      ]);
    },
    { fc: 0.9, bc: 0.9 },
  ],
  mobile: [
    'Hanging sculpture',
    2.6,
    0.04,
    2.6,
    (I, r, o) => {
      const H = o.h || 4,
        q = tiny(I.at),
        y = H - 1.0;
      I.g('cyl', 0, (H + y) / 2, 0, 0.012, H - y, 0.012, STEEL, 'chrome');
      for (let i = 0; i < 5; i++)
        I.g('x_ring', 0, y, 0, 2.5 - i * 0.44, 2.5 - i * 0.44, 2, GOLD, 'chrome', 0.5 + i * 0.55, i * 0.9);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          R = 0.35 + i * 0.1;
        I.g(
          'ball',
          Math.sin(a) * R,
          y + Math.sin(i * 1.7) * 0.34,
          Math.cos(a) * R,
          0.1 + q() * 0.09,
          0.1 + q() * 0.05,
          0.1 + q() * 0.09,
          [0xf0e6d0, GOLD, 0x3f8a86][i % 3],
          i % 3 === 0 ? 'glow' : 'ceramic',
        );
      }
    },
    { ghost: 1 },
  ],
  news: [
    'Company news',
    3.2,
    2.3,
    0.55,
    (I) => {
      for (const s of [-1, 1]) I.b(s * 1.1, 0.04, 0, 0.1, 0.08, 0.55, DARK, 'metal');
      for (const s of [-1, 1]) I.b(s * 1.1, 0.4, 0, 0.08, 0.72, 0.08, DARK, 'metal');
      I.b(0, 1.5, 0, 3.14, 1.62, 0.1, DARK, 'plain');
      I.g('pane', 0, 1.5, 0.054, 3.04, 1.52, 1, show('charts', 0.2), 'film');
      I.g('pane', 0, 1.5, -0.054, 3.04, 1.52, 1, show('charts', 0.7), 'film', 0, Math.PI);
      I.tag(['Quarterly Results', 'Humans who noticed anything: none. Coffee: all of it.']);
      I.spot('look', -0.6, 1.5, 2, { front: 0 });
      I.spot('look', 0.6, 1.5, 2, { front: 0 });
    },
    { fc: 1 },
  ],
  phonebox: [
    'Phone booth',
    1.2,
    2.3,
    1.2,
    (I) => {
      const c = SOFT[Math.floor(tiny(I.at)() * 5)];
      I.b(0, 0.05, 0, 1.2, 0.1, 1.2, DARK, 'plain');
      I.b(0, 1.17, -0.56, 1.2, 2.2, 0.08, c, 'carpet');
      for (const s of [-1, 1]) {
        I.b(s * 0.56, 1.17, 0, 0.08, 2.2, 1.2, WHITE, 'plain');
        I.b(s * 0.51, 1.17, 0, 0.02, 2.1, 1.06, c, 'carpet');
      }
      I.b(0, 2.28, 0, 1.24, 0.06, 1.24, WHITE, 'plain');
      I.b(0, 2.235, 0, 0.7, 0.02, 0.3, 0xfff1d6, 'glow');
      I.g('f_block', 0, 0.4, -0.26, 0.98, 0.12, 0.5, DARK, 'plain');
      I.b(0, 0.48, -0.26, 0.96, 0.1, 0.48, c, 'fabric');
      I.b(-0.3, 1.0, 0.18, 0.36, 0.04, 0.4, 0xb98d5a, 'wood');
      I.tag(['Phone Booth', 'For calls that nobody may hear. Everybody listens.']);
      I.spot('phoneSit', 0, -0.18, 0, { h: 0.52, front: 1.0 });
    },
    { fc: 0.6 },
  ],
  roomfloor: [
    'Meeting room',
    5.0,
    0.02,
    4.6,
    (I) => {
      I.b(0, 0.012, 0, 5.0, 0.02, 4.6, 0x3f5a62, 'carpet');
    },
    { ghost: 1 },
  ],
  glasswall: ['Glass wall', 4.6, 2.5, 0.1, (I) => panes(I, 4.6, 2.5, 0.1, 3), {}],
  board: [
    'Idea board',
    2.1,
    2.0,
    0.56,
    (I) => {
      const n = tiny(I.at)();
      for (const s of [-1, 1]) {
        I.b(s * 0.95, 0.04, 0, 0.07, 0.07, 0.54, STEEL, 'metal');
        I.b(s * 0.95, 0.98, 0, 0.05, 1.9, 0.05, STEEL, 'metal');
      }
      I.b(0, 1.36, 0, 1.86, 1.16, 0.05, STEEL, 'metal');
      I.g('pane', 0, 1.36, 0.028, 1.78, 1.08, 1, show('notes', n), 'film');
      I.g('pane', 0, 1.36, -0.028, 1.78, 1.08, 1, show('notes', 1 - n), 'film', 0, Math.PI);
      I.b(0, 0.77, 0.06, 1.2, 0.025, 0.09, STEEL, 'metal');
      for (let i = 0; i < 4; i++)
        I.g(
          'cyl',
          -0.3 + i * 0.18,
          0.79,
          0.06,
          0.018,
          0.12,
          0.018,
          [0x2a5ca0, 0xb03a2e, 0x2f7a4a, DARK][i],
          'plain',
          0,
          0,
          Math.PI / 2,
        );
      I.tag([
        'Brainstorm',
        'Monday: look human. Tuesday: look human. Wednesday: find out who wrote “human” on the board.',
      ]);
      I.spot('look', 0, 1.0, 2, { front: 0, staff: 1, role: 'Designer' });
    },
    { fc: 0.8 },
  ],
  servers: [
    'Server cabinet',
    2.4,
    2.15,
    0.9,
    (I) => {
      const n = tiny(I.at)();
      for (let i = 0; i < 3; i++) {
        const x = -0.8 + i * 0.8;
        I.b(x, 1.07, 0, 0.78, 2.12, 0.88, 0x15181b, 'plain');
        I.g('pane', x, 1.08, 0.446, 0.66, 1.94, 1, show('servers', (n + i * 0.31) % 1), 'film');
        I.b(x - 0.36, 1.08, 0.45, 0.03, 2.0, 0.03, STEEL, 'metal');
        I.b(x + 0.36, 1.08, 0.45, 0.03, 2.0, 0.03, STEEL, 'metal');
        I.b(x + 0.28, 1.05, 0.47, 0.02, 0.22, 0.03, STEEL, 'chrome');
      }
      I.b(0, 2.13, 0.3, 2.36, 0.02, 0.06, 0x8fd8ff, 'glow');
      I.tag(['The Cloud', 'We expected something softer.']);
      I.spot('operate', 0.4, 0.85, 2, { front: 0, staff: 1, role: 'Engineer' });
    },
    { fc: 0.9 },
  ],
  tennis: [
    'Table tennis',
    2.74,
    0.95,
    1.53,
    (I) => {
      I.b(0, 0.74, 0, 2.74, 0.04, 1.52, 0x1f5a78, 'plain');
      I.b(0, 0.763, 0, 2.74, 0.004, 0.02, 0xf4f4f0, 'plain');
      for (const s of [-1, 1]) {
        I.b(s * 1.36, 0.763, 0, 0.02, 0.004, 1.52, 0xf4f4f0, 'plain');
        I.b(0, 0.763, s * 0.75, 2.74, 0.004, 0.02, 0xf4f4f0, 'plain');
        for (const t of [-1, 1]) I.b(s * 1.0, 0.36, t * 0.55, 0.05, 0.72, 0.05, DARK, 'metal');
      }
      I.b(0, 0.84, 0, 0.012, 0.15, 1.7, 0xdfe4e4, 'plain');
      for (const [x, z, a, c] of [
        [0.85, 0.3, 0.6, 0xc83a30],
        [-0.9, -0.25, 2.4, DARK],
      ]) {
        I.g('f_disc', x, 0.775, z, 0.16, 0.014, 0.16, c, 'plain');
        I.b(x + Math.sin(a) * 0.12, 0.775, z + Math.cos(a) * 0.12, 0.03, 0.016, 0.1, 0xb98d5a, 'wood', 0, a);
      }
      I.g('ball', 0.45, 0.785, 0.1, 0.04, 0.04, 0.04, 0xf8f8f4, 'plain');
      I.tag(['Table for Very Small Meetings', 'Two employees, one ball, no results. Morale is excellent.']);
      I.spot('chat', 1.75, 0, 3, { front: 0 });
      I.spot('chat', -1.75, 0, 1, { front: 0 });
    },
    { fc: 0.4, bc: 0.4 },
  ],
  beans: [
    'Bean bags',
    2.6,
    0.8,
    2.4,
    (I) => {
      const n = Math.floor(tiny(I.at)() * 5);
      I.b(0, 0.012, 0, 2.6, 0.02, 2.4, 0xd8cfc0, 'carpet');
      I.b(0, 0.016, 0, 2.3, 0.02, 2.1, SOFT[(n + 3) % 5], 'carpet');
      for (const [x, z, k, i] of [
        [-0.75, -0.45, 1, 0],
        [0.75, -0.55, 3, 1],
        [0, 0.72, 2, 2],
      ]) {
        const a = (k * Math.PI) / 2,
          c = SOFT[(n + i) % 5];
        I.g('ball', x, 0.24, z, 0.92, 0.5, 0.92, c, 'fabric');
        I.g('ball', x - Math.sin(a) * 0.22, 0.48, z - Math.cos(a) * 0.22, 0.66, 0.56, 0.66, c, 'fabric');
        I.spot('phoneSit', x + Math.sin(a) * 0.06, z + Math.cos(a) * 0.06, k, { h: 0.4, front: 0.55 });
      }
      I.g('f_disc', 0, 0.2, -0.2, 0.5, 0.05, 0.5, 0xb98d5a, 'wood');
      I.g('cyl', 0, 0.1, -0.2, 0.07, 0.18, 0.07, DARK, 'plain');
      I.b(0.04, 0.24, -0.18, 0.22, 0.02, 0.28, 0xf0ece0, 'plain', 0, 0.4);
    },
    {},
  ],
  hightable: [
    'High table',
    2.2,
    1.35,
    1.5,
    (I) => {
      I.b(0, 1.04, 0, 2.1, 0.06, 0.7, 0xb98d5a, 'wood');
      for (const s of [-1, 1]) I.b(s * 0.85, 0.51, 0, 0.08, 1.0, 0.55, DARK, 'metal');
      for (const x of [-0.55, 0.55])
        for (const k of [-1, 1]) {
          I.g('f_disc', x, 0.74, k * 0.55, 0.36, 0.07, 0.36, SOFT[(x > 0) * 2], 'fabric');
          I.g('cyl', x, 0.37, k * 0.55, 0.04, 0.72, 0.04, DARK, 'metal');
          I.g('f_disc', x, 0.02, k * 0.55, 0.38, 0.03, 0.38, DARK, 'metal');
          I.spot('drink', x, k * 0.55, k < 0 ? 0 : 2, { h: 0.77, front: -0.5 });
          I.g('cyl', x + 0.1, 1.115, k * 0.18, 0.08, 0.09, 0.08, 0xf5f2ea, 'ceramic');
        }
      I.g('f_bowl', 0, 1.12, 0, 0.3, 0.11, 0.3, WHITE, 'ceramic');
      for (let i = 0; i < 6; i++)
        I.g(
          'ball',
          Math.sin(i * 1.05) * 0.07 * (i ? 1 : 0),
          1.18 + (i ? 0 : 0.05),
          Math.cos(i * 1.05) * 0.07 * (i ? 1 : 0),
          0.085,
          0.085,
          0.085,
          [0xc8402a, 0xe2a62e, 0x8fa63c][i % 3],
          'ceramic',
        );
    },
    {},
  ],
  divider: [
    'Planter',
    2.0,
    1.3,
    0.4,
    (I) => {
      I.b(0, 0.3, 0, 2.0, 0.58, 0.38, WHITE, 'plain');
      I.b(0, 0.05, 0, 1.9, 0.1, 0.32, DARK, 'plain');
      I.b(0, 0.585, 0, 1.9, 0.02, 0.3, 0x3a2a1e, 'fabric');
      const q = tiny(I.at);
      for (let i = 0; i < 6; i++)
        I.g(
          q() < 0.3 ? 'f_fig' : 'f_fern',
          -0.8 + i * 0.32,
          0.92,
          0,
          0.72,
          0.8 + q() * 0.2,
          0.6,
          LEAF[Math.floor(q() * 4)],
          'fabric',
          0,
          q() * 6,
        );
    },
    {},
  ],
};

export function workplace(E, ch, b, { plan, f, h, hw, hd, lv, put }) {
  const q = tiny(b.seed + f * 911 + 17),
    keep = [],
    place = placer({
      hw,
      hd,
      put,
      q,
      free: (u, v) => keep.every(([a, c]) => Math.abs(u - a) > 3.1 || v < c - 3 || v > c + 3.6),
    }),
    any = () => [(q() - 0.5) * hw * 1.7, (q() - 0.5) * hd * 1.7];
  if (plan === 'lobby') {
    place('greenwall', {}, [0], [0, lv + 1]);
    place('gates', {}, [0], [0, hd * 0.35]);
    for (const n of [
      [hw * 0.45, hd * 0.1],
      [-hw * 0.5, -hd * 0.3],
      [hw * 0.3, -hd * 0.7],
    ])
      place('lounge', {}, [0], n);
    place('mobile', { h }, [0], [0, hd * 0.6]);
    place('news', {}, [0, 1], [hw * 0.4, hd * 0.6]);
    for (let i = 0; i < 4; i++) place('divider', {}, [i % 2, 1 - (i % 2)], any());
    return;
  }
  // A meeting room behind glass, open at the front.
  const p = place('roomfloor', {}, [0], [hw * 0.5, hd * 0.2]);
  if (p) {
    const u = p.x - b.x,
      v = p.z - b.z;
    put('meeting', u, v, 0, { r: q });
    for (const [a, c, k] of [
      [0, -2.25, 0],
      [-2.45, 0, 1],
      [2.45, 0, 1],
    ])
      put('glasswall', u + a, v + c, k, { r: q });
    keep.push([u, v]);
  }
  for (const n of f % 2
    ? [
        'servers',
        'tennis',
        'board',
        'phonebox',
        'phonebox',
        'hightable',
        'divider',
        'beans',
        'board',
        'divider',
        'news',
      ]
    : [
        'beans',
        'phonebox',
        'hightable',
        'board',
        'news',
        'phonebox',
        'tennis',
        'divider',
        'servers',
        'board',
        'divider',
      ])
    place(n, {}, [Math.floor(q() * 4), 0, 1], any());
}
