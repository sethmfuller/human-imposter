// The hospital: beds with curtains and monitors, an operating theatre, a body scanner, X-rays of people with feelers, and first aid for the player.
// equip() runs after the floor plan, like curate() in museum.js: its pieces come last on their floor and have random numbers of their own.
// treat() is pure and tested in tests/.
import * as THREE from '../vendor/three/three.module.min.js';
import { tiny } from './upholstery.js';
import { show } from './film.js';
import { placer } from './museum.js';

// ---------- Furniture ----------
const WHITE = 0xeef2f2,
  STEEL = 0xb9c1c4,
  DARK = 0x2a2f33,
  GREEN = 0x4f9088,
  BLUE = 0x9cc6cf;
export const clinicGeometry = () => ({
  x_bore: new THREE.LatheGeometry(
    [
      [0.44, -0.5],
      [0.88, -0.5],
      [0.97, -0.44],
      [1, -0.3],
      [1, 0.3],
      [0.97, 0.44],
      [0.88, 0.5],
      [0.44, 0.5],
      [0.38, 0.42],
      [0.36, 0.25],
      [0.36, -0.25],
      [0.38, -0.42],
      [0.44, -0.5],
    ].map((p) => new THREE.Vector2(...p)),
    56,
  )
    .rotateX(Math.PI / 2)
    .scale(0.5, 0.5, 1),
});
const wheel = (I, x, z, r = 0.05) => I.g('cyl', x, r, z, r * 2, 0.035, r * 2, DARK, 'plain', 0, 0, Math.PI / 2);
// A curtain, pulled together at one end, on a rail that hangs at y.
const drape = (I, x, z0, z1, y, c, open) => {
  const n = Math.round(Math.abs(z1 - z0) / (open ? 0.055 : 0.085)),
    e = open ? z0 + (z1 - z0) * 0.42 : z1;
  for (let i = 0; i <= n; i++)
    I.g('cyl', x + (i % 2 ? 0.03 : -0.03), y / 2 + 0.12, z0 + ((e - z0) * i) / n, 0.08, y - 0.26, 0.11, c, 'fabric');
};
const screenOn = (I, x, y, z, w, h, k, v, rx = 0) => {
  I.b(x, y, z - 0.022, w + 0.05, h + 0.05, 0.045, DARK, 'plain', rx);
  I.g('pane', x, y, z + 0.004, w, h, 1, show(k, v), 'film', rx);
};
export function hospitalBed(I) {
  const q = tiny(I.at ?? 1),
    c = [0x9fd0d6, 0xb2dcc4, 0xc4cdea, 0xdcecee][Math.floor(q() * 4)],
    x = -0.2;
  // Frame on wheels, a mattress with the head end raised, rails.
  I.b(x, 0.34, 0, 0.78, 0.07, 1.94, STEEL, 'metal');
  for (const a of [-0.36, 0.36])
    for (const z of [-0.86, 0.86]) {
      I.b(x + a, 0.2, z, 0.05, 0.28, 0.05, STEEL, 'metal');
      wheel(I, x + a, z, 0.055);
    }
  I.b(x, 0.47, 0.3, 0.9, 0.17, 1.36, 0xf6f8f8, 'fabric');
  I.b(x, 0.59, -0.62, 0.9, 0.16, 0.74, 0xf6f8f8, 'fabric', 0.42);
  I.g('f_pillow', x, 0.76, -0.7, 0.6, 0.36, 0.17, 0xffffff, 'fabric', -1.12);
  I.b(x, 0.565, 0.42, 0.95, 0.1, 1.12, c, 'fabric');
  I.b(x, 0.605, -0.1, 0.96, 0.07, 0.24, 0xffffff, 'fabric');
  I.g('f_block', x, 0.68, -1.05, 0.94, 0.62, 0.05, WHITE, 'plain');
  I.g('f_block', x, 0.55, 1.04, 0.94, 0.44, 0.05, WHITE, 'plain');
  I.b(x, 0.58, 1.07, 0.26, 0.3, 0.015, 0x8a6240, 'wood');
  I.b(x, 0.57, 1.08, 0.22, 0.25, 0.006, 0xf8f7f0, 'plain');
  for (const s of [-1, 1]) {
    I.g('cyl', x + s * 0.47, 0.74, -0.12, 0.024, 0.7, 0.024, STEEL, 'chrome', Math.PI / 2);
    for (const z of [-0.45, -0.12, 0.21]) I.g('cyl', x + s * 0.47, 0.6, z, 0.018, 0.28, 0.018, STEEL, 'chrome');
  }
  // Drip and monitor on one stand.
  I.g('cyl', 0.6, 0.95, -0.86, 0.026, 1.86, 0.026, STEEL, 'chrome');
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.4;
    I.b(0.6 + Math.cos(a) * 0.13, 0.05, -0.86 + Math.sin(a) * 0.13, 0.28, 0.03, 0.03, STEEL, 'metal', 0, -a);
  }
  screenOn(I, 0.6, 1.3, -0.8, 0.4, 0.29, 'heart', q());
  I.g('cyl', 0.6, 1.86, -0.86, 0.3, 0.012, 0.012, STEEL, 'chrome');
  I.g('ball', 0.72, 1.7, -0.86, 0.11, 0.21, 0.045, [0xdfeef0, 0xe8d9a0, 0xb84a44][Math.floor(q() * 3)], 'ceramic');
  I.g('cyl', 0.7, 1.32, -0.84, 0.007, 0.56, 0.007, 0xdfeef0, 'plain', 0, 0, 0.05);
  // A locker with a glass of water, and a curtain round one side.
  I.b(-0.78, 0.36, -0.86, 0.13, 0.66, 0.36, WHITE, 'plain');
  const y = 2.06;
  I.g('cyl', -0.83, y, 0, 0.024, 2.16, 0.024, STEEL, 'chrome', Math.PI / 2);
  for (const z of [-1.07, 1.07]) I.g('cyl', -0.83, y / 2, z, 0.026, y, 0.026, STEEL, 'chrome');
  drape(I, -0.83, -1.02, 1.0, y, c, q() < 0.6);
  I.spot('sleep', -0.2, 0.02, 0, { h: 0.64, front: 0, side: 1.1, role: 'Patient' });
  I.spot('nurse', 0.66, 0.1, 3, { front: 0, staff: 1, role: 'Nurse' });
}
const aid = (I, y, z) => {
  I.b(0, y, z, 0.3, 0.1, 0.02, 0x3f9a62, 'plain');
  I.b(0, y, z, 0.1, 0.3, 0.02, 0x3f9a62, 'plain');
};
export const CLINIC_ITEMS = {
  sterile: [
    'Theatre floor',
    5.4,
    0.02,
    5.0,
    (I) => {
      I.b(0, 0.006, 0, 5.4, 0.01, 5.0, 0x4f8a80, 'plain');
      I.b(0, 0.01, 0, 5.2, 0.01, 4.8, 0x7fb5aa, 'tiles');
    },
    { ghost: 1 },
  ],
  optable: [
    'Operating table',
    2.9,
    2.2,
    2.5,
    (I, r, o) => {
      const H = o.h || 3;
      I.g('f_disc', 0, 0.05, 0, 0.7, 0.1, 0.7, STEEL, 'metal');
      I.g('cyl', 0, 0.42, 0, 0.22, 0.7, 0.22, STEEL, 'chrome');
      I.b(0, 0.8, 0, 0.62, 0.08, 2.0, DARK, 'plain');
      I.b(0, 0.88, 0.12, 0.6, 0.1, 1.6, 0x2f6f68, 'fabric');
      I.b(0, 0.9, -0.8, 0.4, 0.1, 0.3, 0x2f6f68, 'fabric');
      I.b(0, 0.95, 0.3, 0.76, 0.05, 1.3, GREEN, 'carpet');
      for (const s of [-1, 1]) I.b(s * 0.38, 0.78, 0.3, 0.02, 0.32, 1.3, GREEN, 'carpet');
      // Two lamps on arms from the ceiling.
      for (const [x, z, y, R] of [
        [-0.4, -0.1, 1.98, 0.72],
        [0.5, 0.42, 2.1, 0.54],
      ]) {
        I.g('cyl', x * 0.3, (H + y + 0.32) / 2, z * 0.3, 0.07, H - y - 0.32, 0.07, WHITE, 'metal');
        const l = Math.hypot(x, z) * 0.7;
        I.b(x * 0.65, y + 0.32, z * 0.65, l + 0.08, 0.06, 0.07, WHITE, 'metal', 0, -Math.atan2(z, x));
        I.g('cyl', x, y + 0.18, z, 0.045, 0.3, 0.045, WHITE, 'metal');
        I.g('f_disc', x, y + 0.04, z, R, 0.11, R, WHITE, 'ceramic');
        for (let i = 0; i < 7; i++) {
          const a = i * 1.047,
            q = i < 6 ? R * 0.3 : 0;
          I.g(
            'f_disc',
            x + Math.cos(a) * q,
            y - 0.018,
            z + Math.sin(a) * q,
            R * 0.24,
            0.02,
            R * 0.24,
            0xf4fbff,
            'glow',
          );
        }
        I.g('cyl', x, y - 0.07, z, 0.03, 0.1, 0.03, STEEL, 'chrome');
      }
      // Instruments and the machine that keeps the patient asleep.
      I.b(1.05, 0.86, 0.3, 0.46, 0.03, 0.72, STEEL, 'chrome');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) {
          I.g('cyl', 1.05 + a * 0.2, 0.46, 0.3 + b * 0.32, 0.022, 0.78, 0.022, STEEL, 'chrome');
          wheel(I, 1.05 + a * 0.2, 0.3 + b * 0.32, 0.035);
        }
      I.b(1.05, 0.885, 0.3, 0.4, 0.012, 0.64, GREEN, 'carpet');
      for (let i = 0; i < 8; i++)
        I.b(1.05, 0.898, 0.04 + i * 0.074, 0.2 + 0.05 * (i % 3), 0.012, 0.014, 0xe6eaec, 'chrome');
      I.g('f_bowl', 1.05, 0.93, 0.6, 0.13, 0.06, 0.13, STEEL, 'chrome');
      I.b(-1.02, 0.62, -0.8, 0.56, 1.1, 0.5, WHITE, 'plain');
      I.b(-1.02, 1.19, -0.72, 0.6, 0.04, 0.62, STEEL, 'metal');
      for (const k of [-1, 1]) {
        I.g('cyl', -1.02 + k * 0.16, 0.4, -0.5, 0.12, 0.52, 0.12, k < 0 ? 0x3f9a62 : 0x3f6fa0, 'ceramic');
        wheel(I, -1.02 + k * 0.2, -0.8);
      }
      for (let i = 0; i < 3; i++)
        I.g('cyl', -1.16 + i * 0.14, 0.98, -0.545, 0.06, 0.02, 0.06, DARK, 'plain', Math.PI / 2);
      screenOn(I, -1.02, 1.5, -0.76, 0.56, 0.4, 'heart', 0.37);
      I.g('cyl', -1.02, 1.26, -0.82, 0.05, 0.16, 0.05, STEEL, 'chrome');
      I.g('cyl', -0.62, 1.06, -0.8, 0.03, 0.62, 0.03, 0x9fc6d0, 'plain', 0, 0, 1.32);
      I.tag(['Operating Table', 'For repairs. Humans did this without knowing how many hearts to expect.']);
      I.spot('nurse', 0.62, -0.15, 3, { front: 0, staff: 1, role: 'Doctor' });
      I.spot('nurse', -0.62, 0.35, 1, { front: 0, staff: 1, role: 'Nurse' });
      I.spot('sleep', 0, 0.05, 0, { h: 0.95, front: 0, side: 0.9, role: 'Patient' });
    },
    {},
  ],
  theatreglass: [
    'Theatre window',
    3.6,
    2.4,
    0.1,
    (I) => {
      I.b(0, 0.4, 0, 3.6, 0.8, 0.08, 0xdfe9e8, 'plain');
      I.b(0, 0.83, 0, 3.64, 0.05, 0.12, STEEL, 'metal');
      I.b(0, 2.38, 0, 3.64, 0.06, 0.1, STEEL, 'metal');
      for (const x of [-1.8, -0.6, 0.6, 1.8]) I.b(x, 1.6, 0, 0.05, 1.55, 0.08, STEEL, 'metal');
      for (const x of [-1.2, 0, 1.2]) I.b(x, 1.6, 0, 1.14, 1.48, 0.02, 0x5f7070, 'glass');
      for (let i = 0; i < 9; i++) I.b(-1.6 + i * 0.4, 0.62, 0.043, 0.22, 0.06, 0.004, 0x4f9088, 'plain');
    },
    {},
  ],
  scanner: [
    'Body scanner',
    2.4,
    2.3,
    3.9,
    (I) => {
      I.g('x_bore', 0, 1.17, -0.7, 2.24, 2.24, 1.4, 0xf4f7f7, 'ceramic');
      I.b(0, 0.1, -0.7, 1.7, 0.2, 1.3, STEEL, 'metal');
      I.g('x_ring', 0, 1.17, 0.02, 2.02, 2.02, 2, 0x8fe0e8, 'glow');
      I.g('x_ring', 0, 1.17, 0.018, 0.96, 0.96, 3, 0xd9f6fa, 'glow');
      I.g('x_ring', 0, 1.17, -0.7, 0.8, 0.8, 3, 0x8fe0e8, 'glow');
      I.b(0, 0.36, 1.1, 0.52, 0.6, 1.35, 0xe6ecec, 'plain');
      I.b(0, 0.7, 0.5, 0.56, 0.07, 2.5, STEEL, 'metal');
      I.b(0, 0.77, 0.5, 0.52, 0.08, 2.4, 0x2f4a52, 'fabric');
      I.g('f_pillow', 0, 0.86, -0.45, 0.42, 0.3, 0.12, 0xffffff, 'fabric', -1.5);
      screenOn(I, 0.82, 1.8, 0.03, 0.3, 0.2, 'heart', 0.6);
      for (let i = 0; i < 4; i++)
        I.b(
          -0.9 + (i % 2) * 0.1,
          1.74 - (i >> 1) * 0.09,
          0.022,
          0.06,
          0.05,
          0.02,
          [0x3f9a62, 0xc8a030, 0x3f6fa0, 0xc84a3a][i],
          'plain',
        );
      I.tag([
        'The Big Ring',
        'You lie down, it hums, and then a doctor knows what you had for breakfast. Do not let it see your ribs.',
      ]);
      I.spot('sleep', 0, 0.55, 2, { h: 0.82, front: 0, side: 0.9, role: 'Patient' });
      I.spot('nurse', 0.62, 1.0, 3, { front: 0, staff: 1, role: 'Doctor' });
    },
    { fc: 0.5 },
  ],
  scandesk: [
    'Scanner desk',
    2.0,
    1.5,
    1.0,
    (I) => {
      I.b(0, 0.74, -0.1, 2.0, 0.05, 0.74, WHITE, 'plain');
      for (const s of [-1, 1]) I.b(s * 0.95, 0.37, -0.1, 0.05, 0.72, 0.7, STEEL, 'metal');
      screenOn(I, -0.46, 1.15, -0.28, 0.8, 0.56, 'slices', 0.2);
      screenOn(I, 0.46, 1.15, -0.28, 0.8, 0.56, 'chest', 0.4);
      for (const x of [-0.46, 0.46]) I.g('cyl', x, 0.82, -0.32, 0.06, 0.14, 0.06, DARK, 'plain');
      I.b(0, 0.775, 0.06, 0.5, 0.02, 0.16, DARK, 'plain');
      I.b(0.42, 0.77, 0.08, 0.24, 0.012, 0.3, 0xf8f7f0, 'plain', 0, 0.2);
      I.g('cyl', -0.72, 0.81, 0.08, 0.08, 0.1, 0.08, 0xc86a4a, 'ceramic');
      I.spot('nurse', -0.3, 0.62, 2, { front: 0, staff: 1, role: 'Doctor' });
    },
    { fc: 0.7 },
  ],
  lightbox: [
    'X-ray board',
    2.5,
    2.1,
    0.6,
    (I) => {
      for (const s of [-1, 1]) {
        I.b(s * 1.05, 0.05, 0, 0.08, 0.08, 0.58, STEEL, 'metal');
        I.b(s * 1.05, 1.0, 0, 0.06, 1.95, 0.06, STEEL, 'metal');
        wheel(I, s * 1.05, 0.25, 0.035);
        wheel(I, s * 1.05, -0.25, 0.035);
      }
      I.b(0, 1.42, 0, 2.4, 1.16, 0.1, 0xdfe6e6, 'plain');
      ['skull', 'chest', 'hand'].forEach((n, i) => {
        I.b(-0.76 + i * 0.76, 1.42, 0.055, 0.72, 1.0, 0.02, 0x9fb4b8, 'plain');
        I.g('pane', -0.76 + i * 0.76, 1.42, 0.068, 0.68, 0.96, 1, show(n, i * 0.3), 'film');
      });
      I.b(0, 0.86, 0.09, 2.2, 0.03, 0.08, STEEL, 'metal');
      I.g('pane', -0.6, 1.42, -0.054, 0.8, 1.04, 1, show('body'), 'film', 0, Math.PI);
      I.g('pane', 0.6, 1.42, -0.054, 0.8, 1.04, 1, show('letters', 0.3), 'film', 0, Math.PI);
      I.tag([
        'Three X-Rays',
        'Head with feelers, chest with both hearts, hand with all four fingers. A healthy citizen. Compare with yourself, but quietly.',
      ]);
      I.spot('look', 0, 0.95, 2, { front: 0, staff: 1, role: 'Doctor' });
    },
    { fc: 0.8, bc: 0.4 },
  ],
  poster: [
    'Medical poster',
    0.95,
    2.2,
    0.06,
    (I, r, o) => {
      I.b(0, 1.62, 0, 0.86, 1.16, 0.03, 0xf6f4ee, 'plain');
      I.g('pane', 0, 1.62, 0.02, 0.8, 1.1, 1, show(o.film, o.no * 0.27), 'film');
      I.tag(
        o.film === 'body'
          ? [
              'Know Your Insides',
              'Two hearts, three stomachs, one spare. If you count anything else, please see a doctor. They will want to see you too.',
            ]
          : ['Eye Test', 'Read the letters aloud. Correct answer: E.'],
      );
    },
    { fc: 0.5, hang: 1 },
  ],
  aid: [
    'First aid point',
    0.9,
    1.9,
    0.5,
    (I) => {
      I.b(0, 0.95, 0, 0.9, 1.86, 0.42, WHITE, 'plain');
      I.b(0, 1.4, 0.215, 0.8, 0.86, 0.02, 0xf8fafa, 'plain');
      aid(I, 1.46, 0.23);
      aid(I, 1.3, -0.215);
      I.b(0, 0.9, 0.24, 0.84, 0.04, 0.1, STEEL, 'metal');
      I.g('cyl', -0.28, 0.98, 0.25, 0.07, 0.12, 0.07, 0x7fb8c8, 'ceramic');
      I.g('cyl', 0.0, 0.95, 0.25, 0.09, 0.07, 0.09, 0xffffff, 'fabric');
      I.g('cyl', 0.12, 0.95, 0.25, 0.09, 0.07, 0.09, 0xffffff, 'fabric');
      I.b(0, 0.46, 0.215, 0.8, 0.74, 0.015, 0xe2e8e8, 'plain');
      I.b(0.32, 0.5, 0.23, 0.02, 0.2, 0.02, STEEL, 'chrome');
      I.b(0, 1.92, 0.02, 0.86, 0.05, 0.38, 0x8fe6b0, 'glow');
      I.aid();
    },
    { fc: 0.8 },
  ],
  medcab: [
    'Medicine cabinet',
    1.3,
    2.0,
    0.45,
    (I) => {
      I.b(0, 0.4, 0, 1.3, 0.78, 0.44, WHITE, 'plain');
      I.b(0, 1.4, -0.2, 1.3, 1.2, 0.03, WHITE, 'plain');
      for (const s of [-1, 1]) I.b(s * 0.635, 1.4, 0, 0.03, 1.2, 0.42, WHITE, 'plain');
      for (const y of [0.82, 1.2, 1.58, 1.99]) I.b(0, y, 0, 1.26, 0.025, 0.4, STEEL, 'metal');
      const q = tiny(I.at ?? 3);
      for (let s = 0; s < 3; s++)
        for (let i = 0; i < 9; i++) {
          const h = 0.1 + q() * 0.12,
            c = [0xb8642a, 0xf4f4ee, 0x4f8a9a, 0x7fae6a, 0xc84a4a][Math.floor(q() * 5)],
            w = 0.07 + q() * 0.03;
          if (q() < 0.7) {
            I.g('cyl', -0.54 + i * 0.135, 0.84 + s * 0.38 + h / 2, 0.02, w, h, w, c, 'ceramic');
            I.g('cyl', -0.54 + i * 0.135, 0.85 + s * 0.38 + h, 0.02, w * 0.6, 0.03, w * 0.6, 0xf4f4ee, 'plain');
          } else I.b(-0.54 + i * 0.135, 0.84 + s * 0.38 + h / 2, 0.02, 0.1, h, 0.12, c, 'plain');
        }
      I.b(0, 1.4, 0.21, 1.24, 1.18, 0.012, 0x5f7070, 'glass');
      for (const s of [-1, 1]) {
        I.b(s * 0.32, 0.4, 0.225, 0.62, 0.72, 0.015, 0xe2e8e8, 'plain');
        I.b(s * 0.06, 0.44, 0.24, 0.02, 0.18, 0.02, STEEL, 'chrome');
      }
    },
    { fc: 0.8 },
  ],
  wheelchair: [
    'Wheelchair',
    0.72,
    0.98,
    1.05,
    (I) => {
      const c = 0x2f4a5a;
      I.b(0, 0.5, 0.02, 0.46, 0.07, 0.46, c, 'fabric');
      I.b(0, 0.78, -0.22, 0.46, 0.5, 0.06, c, 'fabric', -0.12);
      for (const s of [-1, 1]) {
        I.g('x_ring', s * 0.31, 0.31, -0.1, 0.62, 0.62, 2.4, DARK, 'plain', 0, Math.PI / 2);
        I.g('x_ring', s * 0.35, 0.31, -0.1, 0.54, 0.54, 1, STEEL, 'chrome', 0, Math.PI / 2);
        for (let i = 0; i < 4; i++) I.g('cyl', s * 0.31, 0.31, -0.1, 0.008, 0.6, 0.008, STEEL, 'chrome', i * 0.785);
        wheel(I, s * 0.24, 0.42, 0.085);
        I.b(s * 0.26, 0.72, 0.02, 0.05, 0.035, 0.4, DARK, 'plain');
        I.g('cyl', s * 0.25, 0.6, 0.22, 0.022, 0.26, 0.022, STEEL, 'chrome');
        I.g('cyl', s * 0.24, 0.34, 0.38, 0.022, 0.44, 0.022, STEEL, 'chrome', -0.35);
        I.b(s * 0.12, 0.14, 0.5, 0.17, 0.02, 0.16, DARK, 'plain', -0.2);
        I.g('cyl', s * 0.23, 1.0, -0.31, 0.03, 0.14, 0.03, DARK, 'plain', Math.PI / 2);
      }
    },
    {},
  ],
  gurney: [
    'Stretcher',
    0.8,
    1.0,
    2.1,
    (I) => {
      I.b(0, 0.72, 0, 0.62, 0.05, 1.96, STEEL, 'metal');
      I.b(0, 0.8, 0, 0.6, 0.12, 1.9, 0xf6f8f8, 'fabric');
      I.b(0, 0.87, 0.3, 0.64, 0.06, 1.2, BLUE, 'fabric');
      I.g('f_pillow', 0, 0.91, -0.74, 0.46, 0.3, 0.13, 0xffffff, 'fabric', -1.45);
      for (const s of [-1, 1]) {
        for (const t of [-1, 1]) I.g('cyl', s * 0.24, 0.42, t * 0.42, 0.03, 0.86, 0.03, STEEL, 'chrome', t * 0.8);
        I.g('cyl', s * 0.34, 0.92, -0.05, 0.022, 1.1, 0.022, STEEL, 'chrome', Math.PI / 2);
        for (const z of [-0.8, 0.8]) {
          I.g('cyl', s * 0.24, 0.2, z, 0.025, 0.22, 0.025, STEEL, 'chrome');
          wheel(I, s * 0.24, z, 0.07);
        }
      }
    },
    {},
  ],
  medcart: [
    'Medicine trolley',
    0.62,
    1.1,
    0.5,
    (I) => {
      I.b(0, 0.56, 0, 0.6, 0.78, 0.46, 0x5f8f9a, 'plain');
      for (let i = 0; i < 4; i++) {
        I.b(0, 0.28 + i * 0.18, 0.236, 0.55, 0.155, 0.015, i === 3 ? 0xc84a3a : 0xeef2f2, 'plain');
        I.b(0, 0.28 + i * 0.18, 0.25, 0.2, 0.02, 0.02, STEEL, 'chrome');
      }
      I.b(0, 0.97, 0, 0.64, 0.03, 0.5, STEEL, 'metal');
      for (let i = 0; i < 4; i++)
        I.g(
          'cyl',
          -0.2 + i * 0.1,
          1.02,
          -0.08,
          0.045,
          0.09,
          0.045,
          [0xb8642a, 0xf4f4ee, 0x4f8a9a, 0xb8642a][i],
          'ceramic',
        );
      I.g('f_bowl', 0.16, 1.01, 0.1, 0.16, 0.06, 0.12, STEEL, 'chrome');
      for (const a of [-1, 1]) for (const b of [-1, 1]) wheel(I, a * 0.24, b * 0.18);
      I.g('cyl', 0, 1.02, 0.27, 0.02, 0.5, 0.02, STEEL, 'chrome', 0, 0, Math.PI / 2);
    },
    {},
  ],
  headwall: [
    'Ward partition',
    6.6,
    2.1,
    0.16,
    (I) => {
      I.b(0, 1.04, 0, 6.6, 2.06, 0.12, 0xe6efee, 'paint');
      I.b(0, 0.5, 0, 6.62, 1.0, 0.14, BLUE, 'paint');
      I.b(0, 2.09, 0, 6.66, 0.05, 0.18, WHITE, 'plain');
      I.b(0, 1.02, 0, 6.62, 0.04, 0.17, WHITE, 'plain');
      for (const s of [-1, 1])
        for (const x of [-2.2, 0, 2.2]) {
          I.b(x, 1.4, s * 0.075, 1.3, 0.1, 0.04, WHITE, 'plain');
          I.b(x, 1.46, s * 0.09, 1.1, 0.02, 0.03, 0xeaf6ff, 'glow');
          for (let i = 0; i < 4; i++)
            I.g(
              'cyl',
              x - 0.45 + i * 0.3,
              1.4,
              s * 0.1,
              0.05,
              0.02,
              0.05,
              [0x3f9a62, 0x3f6fa0, 0xf4f4ee, 0xc8a030][i],
              'plain',
              Math.PI / 2,
            );
        }
    },
    {},
  ],
  toys: [
    'Corner for hatchlings',
    2.0,
    0.55,
    2.0,
    (I) => {
      I.b(0, 0.012, 0, 2.0, 0.02, 2.0, 0xe2a84a, 'carpet');
      I.b(0, 0.016, 0, 1.7, 0.02, 1.7, 0x5fa09a, 'carpet');
      I.g('f_disc', 0, 0.42, 0, 0.8, 0.05, 0.8, 0xf0e6d2, 'wood');
      I.g('cyl', 0, 0.22, 0, 0.1, 0.38, 0.1, 0xf0e6d2, 'wood');
      for (const [x, z, c] of [
        [-0.62, 0, 0xc84a3a],
        [0.55, 0.35, 0x3f6fa0],
        [0.3, -0.62, 0xe0b030],
      ]) {
        I.g('f_disc', x, 0.24, z, 0.32, 0.06, 0.32, c, 'ceramic');
        I.g('cyl', x, 0.12, z, 0.2, 0.22, 0.2, c, 'ceramic');
      }
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4,
          l = 0.12 + i * 0.07;
        I.b(
          Math.cos(a) * l * (i < 4 ? 1 : 1.25),
          i < 4 ? 0.49 : 0.07,
          Math.sin(a) * l * (i < 4 ? 1 : 1.25),
          0.09,
          0.09,
          0.09,
          [0xc84a3a, 0xe0b030, 0x3f6fa0, 0x4f9a5a][i % 4],
          'plain',
          0,
          a,
        );
      }
      I.g('ball', -0.7, 0.12, 0.7, 0.22, 0.22, 0.22, 0xd86a8a, 'ceramic');
    },
    {},
  ],
};

// ---------- Fitting it out ----------
export function equip(E, ch, b, { f, h, hw, hd, lv, put, hug }) {
  const q = tiny(b.seed + f * 733 + 11),
    keep = [],
    place = placer({
      hw,
      hd,
      put,
      q,
      free: (u, v) => keep.every(([a, b]) => Math.abs(u - a) > 3.4 || v < b - 3.4 || v > b + 4.2),
    }),
    bed = (u, v, k) => put('hospbed', u, v, k, { room: [-hw, hw, -hd, hd], r: q }),
    glass = b.style === 'glass' && f > 0;
  // An operating theatre: its floor finds the room, then come the table and glass on three sides; the front stays open.
  const theatre = (near) => {
    const p = place('sterile', {}, [0], near);
    if (!p) return null;
    const u = p.x - b.x,
      v = p.z - b.z;
    put('optable', u, v, 0, { h: h - 0.05, r: q });
    for (const [a, c, k] of [
      [0, -2.45, 0],
      [-2.65, -0.6, 1],
      [2.65, -0.6, 1],
    ])
      put('theatreglass', u + a, v + c, k, { r: q });
    E.addLight(ch, p.x, p.y + h - 1.1, p.z, b, 0xf0faff);
    keep.push([u, v]);
    return p;
  };
  const scan = (near) => {
    const p = place('scanner', {}, [0, 2, 1, 3], near);
    if (p) {
      place('scandesk', {}, [0, 1, 2, 3], [p.x - b.x + 3.2, p.z - b.z + 1]);
      E.addLight(ch, p.x, p.y + h - 0.9, p.z, b, 0xdff4ff);
    }
    return p;
  };
  // Beds in two rows, head to head, along a wall in the middle of the ward.
  const row = (near) => {
    const p = place('headwall', {}, [0, 1], near);
    if (!p) return;
    const u = p.x - b.x,
      v = p.z - b.z,
      side = p.w < p.d;
    for (const s of [-1, 1])
      for (const i of [-2.2, 0, 2.2])
        side ? bed(u + s * 1.22, v + i, s > 0 ? 1 : 3) : bed(u + i, v + s * 1.22, s > 0 ? 0 : 2);
  };
  if (f === 0) {
    scan([hw * 0.6, lv - hd * 0.1]);
    place('toys', {}, [0], [-hw * 0.8, hd * 0.8]);
  } else if (f % 2) {
    theatre([hw * 0.1, hd * 0.45]);
    row([0, -hd * 0.45]);
    scan([-hw * 0.2, -hd * 0.6]);
  } else {
    row([0, hd * 0.45]);
    row([0, -hd * 0.3]);
    scan([hw * 0.3, -hd * 0.6]);
  }
  for (const o of [
    [-hw * 0.35 + 3, lv + 1],
    [hw * 0.4, -hd * 0.5],
  ])
    place('aid', {}, [0, 1, 2, 3], o);
  place('lightbox', {}, [0, 1, 3], [hw * 0.3, hd * 0.2]);
  for (const [n, c] of [
    ['medcart', 3],
    ['wheelchair', 2],
    ['gurney', 2],
    ['medcab', 1],
  ])
    for (let i = 0; i < c; i++)
      place(n, {}, [Math.floor(q() * 4), 0, 1], [(q() - 0.5) * hw * 1.6, (q() - 0.5) * hd * 1.6]);
  if (!glass) {
    const F = [-hw, hw, f === 0 ? lv - 1.32 : -hd, hd];
    ['n', 'n', 'w', 'e'].forEach((s, i) =>
      hug(s, 'poster', F, [0.75, 0.92, 0.5, 0.5][i], { film: i % 2 ? 'letters' : 'body', no: i, r: q }),
    );
  }
}

// ---------- First aid ----------
export const REST_AID = 90; // seconds until the same cabinet helps again
export const treat = (value, max, since) => (since < REST_AID ? 'empty' : value >= max ? 'well' : 'help');
export class FirstAid {
  constructor(E) {
    this.E = E;
    this.used = new Map();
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
      for (const ch of E.localChunks(p.x, p.z, 0))
        for (const a of ch.parts)
          if (a.aid && a.alive && Math.abs(a.y - a.h / 2 - p.y) < 1.2 && Math.hypot(a.x - p.x, a.z - p.z) < 1.7)
            this.at = a;
    }
    return this.at;
  }
  state(max) {
    const s = this.used.get(this.at.id);
    return treat(this.E.pursuit.health.value, max, s === undefined ? 1e9 : (performance.now() - s) / 1000);
  }
  hint() {
    return 'E · First aid';
  }
  interact(max = 100) {
    this.t = 0;
    const p = this.near();
    if (!p) return false;
    const E = this.E,
      k = this.state(max);
    E.reachFor?.({ x: p.x, y: p.y, z: p.z, d: 0 });
    if (k === 'help') {
      E.pursuit.health.fill();
      E.pursuit.render();
      this.used.set(p.id, performance.now());
      E.notify('Patched up. Hide the bandage: it is the wrong colour.');
    } else E.notify(k === 'well' ? 'You are in good health, for a human' : 'The cabinet is being refilled');
    return true;
  }
}
