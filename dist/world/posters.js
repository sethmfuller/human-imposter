// Posters, billboards and advertising pillars. What hangs where changes every few days.
// Pure: bill() (what is on a sheet of the wall on a day), KINDS of pictures. print() paints all of them into one picture, posterMaterial() shows one of them, hangPosters() finds places.
import * as THREE from '../vendor/three/three.module.min.js';
import { named } from '../buildings/embassy.js';
import { EVENTS, programme } from '../story/events.js';
import { USES } from '../buildings/purposes.js';
import { seasonOf } from './seasons.js';
export const TALL = 12,
  WIDE = 4,
  ALL = TALL + WIDE; // sheets: upright ones first, then those for billboards
const mix = (...a) => {
  let h = 2166136261;
  for (const v of a) {
    h = Math.imul(h ^ (v | 0), 16777619);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};
// [big line, small line, what is drawn, paper, ink, colour of the picture]
const FILMS = [
  ['THE KETTLE KNOWS', 'It boils. So does she.', 'kettle', '#17323a', '#f4e3c0', '#e2762a'],
  ['TWO HANDS, TEN FINGERS', 'Based on a true rumour', 'hand', '#6e2430', '#f6e7cf', '#e9b45a'],
  ['WEDNESDAY', 'The film about the day', 'moon', '#1d2748', '#efe6d0', '#d9c36a'],
  ['A DOG CALLED CHAIR', 'Bring one handkerchief per eye', 'dog', '#d9b26a', '#2c2620', '#7a4a2c'],
  ['THE LAST ELEVATOR', 'It only goes up. Then it stops', 'tower', '#2b2f36', '#f2ead8', '#c8402c'],
  ['LOVE, POSSIBLY', 'They met at a bus stop. They still do', 'heart', '#f0d9d2', '#5a1f2c', '#c23a4c'],
];
const SHOWS = [
  ['OPEN PIANO NIGHT', 'At the theatre. Black and white keys welcome', 'note', '#efe3c8', '#23303a', '#23303a'],
  ['THE HUMMING CHOIR', 'Forty residents, one note', 'note', '#274a44', '#f3e8cd', '#e6b84a'],
  ['CLAPPING FOR BEGINNERS', 'City Hall, room 4. Please bring both hands', 'hand', '#e9c65a', '#2a2a2e', '#b6532c'],
  ['LECTURE: THE SPOON', 'With slides', 'spoon', '#dfe6e4', '#22363c', '#8a99a0'],
];
const NOTICES = [
  ['SMILE', 'Up to four seconds is considered friendly. The Mayor', 'smile', '#f3ecd9', '#2a4d5c', '#e2a63a'],
  ['HAVE YOU SEEN A HUMAN?', 'Do not wave. They may wave back', 'eye', '#e8e2d0', '#5a1d1d', '#5a1d1d'],
  ['BLINK', 'Both eyes. Together. Often. The Housekeepers', 'eye', '#d5e4e0', '#1f3f45', '#1f3f45'],
  ['KEEP LEFT, OR RIGHT', 'But please agree beforehand', 'arrow', '#f0e6c6', '#28425e', '#c8502c'],
  [
    'LOST: ONE UMBRELLA',
    'It was raining. It is no longer raining. Please return both',
    'umbrella',
    '#f4efe2',
    '#3a3a40',
    '#35608a',
  ],
];
const GOODS = [
  ['MORNING BROTH', 'Hot. Brown. Correct', 'cup', '#7a3f24', '#f8ead0', '#f1dcb6'],
  ['REAL SHOES', 'For the ends of your legs', 'shoe', '#e7dcc4', '#33261e', '#8a3f2a'],
  ['TOOTH POWDER', 'Show them all', 'smile', '#2b7a86', '#f6f3e6', '#ffffff'],
  ['FACT RADIO', 'It is on now. It was on before', 'radio', '#c9462e', '#fbeed3', '#23303a'],
  ['SOFT CHAIR CO.', 'You have been standing for years', 'chair', '#30475e', '#f3e6c8', '#dd9a3a'],
  ['CITY TRAMS', 'They go there. Then they come back', 'tram', '#e3bd54', '#26323a', '#a8352a'],
  ['HATS', 'Because of the top of the head', 'hat', '#e8e0d2', '#2c2c34', '#2f5d50'],
  ['TINNED PEACHES', 'Open one. Tell no one', 'fruit', '#f2cfa0', '#5a2f1c', '#dd7a3a'],
];
const SEASON = {
  spring: [['SPRING IS PERMITTED', 'Buds from Monday', 'flower', '#dfeccf', '#33502e', '#e07a98']],
  summer: [['SUN, DAILY', 'Look near it, not at it', 'sun', '#9ad0dc', '#20404c', '#f0b43a']],
  autumn: [['THE LEAVES ARE MEANT TO', 'Please do not put them back', 'leaf', '#ecd2a0', '#5a3216', '#c65a24']],
  winter: [['IT IS CALLED SNOW', 'Do not salt it to taste', 'flake', '#cfe0ea', '#234058', '#ffffff']],
};
export const KINDS = [
  ...new Set([...FILMS, ...SHOWS, ...NOTICES, ...GOODS, ...Object.values(SEASON).flat()].map((p) => p[2])),
  'market',
  'drum',
  'run',
  'ball',
  'door',
];
const EVENT = {
  market: ['market', '#f0dfb8', '#4a2a1c', '#c8502c'],
  parade: ['drum', '#c23a3a', '#fff1d2', '#f0c04a'],
  marathon: ['run', '#2f7a6a', '#f6f0dc', '#f3b63c'],
  match: ['ball', '#2d5fa0', '#f7f1df', '#ffffff'],
};
// What hangs on a sheet on a day. opening: uses of shops that are about to open.
export function bill(k, day, seed = 0, opening = []) {
  const from = (L, len, o = 0) => L[mix(seed, Math.floor((day + (mix(k, seed, 7) % len)) / len), o) % L.length],
    o = (a) => ({ head: a[0], text: a[1], pic: a[2], paper: a[3], ink: a[4], tint: a[5] });
  if (k >= TALL) {
    const n = k - TALL,
      at = Math.floor((day + (mix(seed, 3) % 6)) / 6);
    return o(GOODS[(at * 3 + n * 2 + (mix(seed, at) % GOODS.length)) % GOODS.length]);
  }
  if (k < 3) return o(FILMS[(Math.floor((day + (mix(seed, 1) % 5)) / 5) + k * 2) % FILMS.length]);
  if (k < 5) {
    const d = day + 1 + (k - 3),
      e = programme(d, seed),
      E = EVENT[e];
    return {
      head: EVENTS[e].name.toUpperCase(),
      text:
        (k === 3 ? 'Tomorrow' : 'The day after tomorrow') +
        ' from ' +
        Math.floor(EVENTS[e].at) +
        ':' +
        (EVENTS[e].at % 1 ? '30' : '00'),
      pic: E[0],
      paper: E[1],
      ink: E[2],
      tint: E[3],
    };
  }
  if (k < 7) return o(NOTICES[(Math.floor((day + (mix(seed, 2) % 7)) / 7) + (k - 5) * 2) % NOTICES.length]);
  if (k === 7) return o(SEASON[seasonOf(day)][0]);
  if (k === 8 && opening.length) {
    const u = opening[mix(seed, day) % opening.length];
    return {
      head: 'OPENING SOON',
      text: USES[u].label + '. We do not know yet what for',
      pic: 'door',
      paper: '#f4d9a0',
      ink: '#29353a',
      tint: '#2f7a6a',
    };
  }
  if (k < 10) return o(from(SHOWS, 6));
  return o(GOODS[(Math.floor((day + k) / 4) + k * 3) % GOODS.length]);
}
// ---------- Printing ----------
const T = Math.PI * 2,
  W = 1024,
  H = 1664,
  PW = 256,
  PH = 384,
  LW = 512,
  LH = 256;
const cell = (k) =>
  k < TALL
    ? [(k % 4) * PW, Math.floor(k / 4) * PH, PW, PH]
    : [((k - TALL) % 2) * LW, 3 * PH + Math.floor((k - TALL) / 2) * LH, LW, LH];
// A small picture around 0,0, about 200 wide, in a few flat shapes.
function draw(g, pic, ink, tint) {
  const c = (x, y, r, f = tint) => {
      g.fillStyle = f;
      g.beginPath();
      g.arc(x, y, r, 0, T);
      g.fill();
    },
    b = (x, y, w, h, f = tint) => {
      g.fillStyle = f;
      g.fillRect(x - w / 2, y - h / 2, w, h);
    },
    p = (L, f = tint) => {
      g.fillStyle = f;
      g.beginPath();
      L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
      g.fill();
    },
    l = (L, w = 8, f = ink) => {
      g.strokeStyle = f;
      g.lineWidth = w;
      g.lineCap = g.lineJoin = 'round';
      g.beginPath();
      L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.stroke();
    },
    a = (x, y, r, s, e, w = 8, f = ink) => {
      g.strokeStyle = f;
      g.lineWidth = w;
      g.lineCap = 'round';
      g.beginPath();
      g.arc(x, y, r, s, e);
      g.stroke();
    };
  const D = {
    kettle() {
      c(0, 20, 58);
      p([
        [-52, 10],
        [-96, -30],
        [-82, -36],
        [-40, -14],
      ]);
      a(0, -20, 44, Math.PI * 1.05, Math.PI * 1.95, 11);
      c(0, -40, 9, ink);
      b(0, 74, 124, 8, ink);
      for (const i of [0, 1, 2]) a(-96 - i * 4, -58 - i * 20, 9, 1, 4, 5);
    },
    hand() {
      b(0, 34, 78, 74);
      [-30, -10, 10, 30].forEach((x, i) => {
        b(x, -28 - [0, 12, 8, -6][i], 16, 84);
        c(x, -70 - [0, 12, 8, -6][i], 8);
      });
      p([
        [36, 30],
        [76, -6],
        [86, 6],
        [40, 62],
      ]);
      b(0, 80, 90, 12, ink);
    },
    moon() {
      c(0, 0, 66);
      c(26, -14, 56, g.paper);
      for (const [x, y] of [
        [-84, -60],
        [80, 40],
        [60, -74],
        [-70, 66],
      ])
        c(x, y, 4, ink);
    },
    dog() {
      b(0, 10, 104, 46);
      for (const x of [-42, -26, 28, 42]) b(x, 52, 12, 50);
      c(62, -18, 28);
      b(86, -10, 26, 16);
      p(
        [
          [52, -44],
          [40, -12],
          [60, -20],
        ],
        ink,
      );
      c(70, -22, 4, ink);
      l(
        [
          [-52, -4],
          [-80, -36],
        ],
        9,
        tint,
      );
    },
    tower() {
      b(0, 0, 74, 170);
      for (let i = 0; i < 6; i++)
        for (const x of [-20, 0, 20]) b(x, -66 + i * 24, 12, 14, i === 2 && x === 0 ? '#ffe9a8' : ink);
      b(0, -92, 46, 16);
    },
    heart() {
      c(-28, -14, 34);
      c(28, -14, 34);
      p([
        [-60, 0],
        [60, 0],
        [0, 70],
      ]);
      l(
        [
          [-90, 60],
          [90, -60],
        ],
        5,
      );
    },
    note() {
      for (const [x, y] of [
        [-46, 40],
        [34, 24],
      ]) {
        g.fillStyle = tint;
        g.beginPath();
        g.ellipse(x, y, 24, 17, -0.4, 0, T);
        g.fill();
        b(x + 21, y - 54, 7, 108);
      }
      p([
        [-28, -68],
        [58, -86],
        [58, -62],
        [-28, -44],
      ]);
    },
    spoon() {
      g.fillStyle = tint;
      g.beginPath();
      g.ellipse(0, -46, 32, 44, 0, 0, T);
      g.fill();
      b(0, 40, 13, 110);
      c(-8, -56, 9, '#ffffff55');
    },
    smile() {
      a(0, -24, 70, 0.35, Math.PI - 0.35, 34, tint);
      l(
        [
          [-62, 2],
          [62, 2],
        ],
        7,
        tint,
      );
      for (const x of [-34, -12, 12, 34])
        l(
          [
            [x, 4],
            [x, 46 - Math.abs(x) * 0.3],
          ],
          3,
        );
      for (const x of [-40, 40]) c(x, -54, 10, ink);
    },
    eye() {
      g.fillStyle = '#fffdf4';
      g.beginPath();
      g.ellipse(0, 0, 88, 46, 0, 0, T);
      g.fill();
      a(0, 46, 100, Math.PI * 1.16, Math.PI * 1.84, 8);
      a(0, -46, 100, Math.PI * 0.16, Math.PI * 0.84, 8);
      c(0, 0, 34);
      c(0, 0, 16, '#121416');
      c(12, -12, 6, '#fff');
    },
    arrow() {
      p([
        [-90, 0],
        [-30, -50],
        [-30, -20],
        [30, -20],
        [30, -50],
        [90, 0],
        [30, 50],
        [30, 20],
        [-30, 20],
        [-30, 50],
      ]);
    },
    umbrella() {
      g.fillStyle = tint;
      g.beginPath();
      g.arc(0, 0, 82, Math.PI, T);
      g.fill();
      for (const x of [-54, 0, 54]) c(x, 2, 27, g.paper);
      l(
        [
          [0, -86],
          [0, 66],
        ],
        7,
      );
      a(-14, 66, 14, 0, Math.PI, 7);
    },
    cup() {
      p([
        [-54, -24],
        [54, -24],
        [38, 58],
        [-38, 58],
      ]);
      a(56, 10, 24, -1.4, 1.4, 11, tint);
      b(0, 68, 132, 9);
      for (const x of [-24, 0, 24]) {
        l(
          [
            [x, -40],
            [x + 8, -54],
            [x, -68],
            [x + 8, -84],
          ],
          5,
          tint,
        );
      }
    },
    shoe() {
      p([
        [-84, 30],
        [-84, -40],
        [-34, -40],
        [-10, -6],
        [66, 12],
        [86, 38],
        [86, 46],
        [-84, 46],
      ]);
      b(0, 54, 176, 14, ink);
      for (const i of [0, 1, 2])
        l(
          [
            [-26 + i * 17, -18 + i * 9],
            [-8 + i * 17, -26 + i * 9],
          ],
          5,
        );
    },
    radio() {
      b(0, 10, 164, 104);
      c(-40, 12, 34, g.paper);
      c(-40, 12, 11, ink);
      for (const y of [-18, 2, 22]) b(38, y, 58, 7, g.paper);
      l(
        [
          [50, -42],
          [80, -92],
        ],
        6,
      );
    },
    chair() {
      b(0, 20, 124, 46);
      b(0, -36, 108, 84);
      for (const s of [-1, 1]) {
        b(s * 66, 14, 26, 70);
        b(s * 50, 66, 10, 34, ink);
      }
    },
    tram() {
      b(0, 0, 186, 84);
      b(0, -18, 170, 30, g.paper);
      for (const x of [-56, 0, 56]) b(x + 28, -18, 7, 30);
      for (const x of [-56, 56]) c(x, 48, 15, ink);
      b(0, 62, 210, 5, ink);
      l(
        [
          [0, -42],
          [24, -72],
          [-24, -72],
        ],
        5,
      );
    },
    hat() {
      b(0, 26, 176, 16);
      p([
        [-54, 22],
        [-46, -58],
        [46, -58],
        [54, 22],
      ]);
      b(0, 6, 106, 18, ink);
    },
    fruit() {
      b(0, 16, 112, 110, '#c9ced2');
      b(0, 18, 112, 64);
      c(0, 18, 24, g.paper);
      c(-6, 18, 16, '#f0a050');
      for (const y of [-38, 70]) b(0, y, 120, 8, ink);
    },
    flower() {
      l(
        [
          [0, 8],
          [0, 88],
        ],
        8,
        '#4a7a3c',
      );
      for (let i = 0; i < 7; i++) c(Math.cos((i / 7) * T) * 36, -18 + Math.sin((i / 7) * T) * 36, 22);
      c(0, -18, 20, '#f3c64a');
    },
    sun() {
      c(0, 0, 48);
      for (let i = 0; i < 12; i++) {
        const q = (i / 12) * T;
        l(
          [
            [Math.cos(q) * 62, Math.sin(q) * 62],
            [Math.cos(q) * 88, Math.sin(q) * 88],
          ],
          10,
          tint,
        );
      }
    },
    leaf() {
      g.save();
      g.rotate(0.5);
      g.fillStyle = tint;
      g.beginPath();
      g.moveTo(0, -88);
      g.quadraticCurveTo(76, -10, 0, 76);
      g.quadraticCurveTo(-76, -10, 0, -88);
      g.fill();
      l(
        [
          [0, -60],
          [0, 96],
        ],
        5,
      );
      for (const y of [-30, 0, 30])
        l(
          [
            [-26, y - 18],
            [0, y],
            [26, y - 18],
          ],
          4,
        );
      g.restore();
    },
    flake() {
      for (let i = 0; i < 3; i++) {
        const q = (i / 3) * Math.PI,
          x = Math.cos(q),
          y = Math.sin(q);
        l(
          [
            [-x * 84, -y * 84],
            [x * 84, y * 84],
          ],
          8,
          tint,
        );
        for (const s of [-1, 1])
          for (const d of [-0.5, 0.5])
            l(
              [
                [x * s * 52, y * s * 52],
                [
                  x * s * 52 + Math.cos(q + d + (s < 0 ? Math.PI : 0)) * 28,
                  y * s * 52 + Math.sin(q + d + (s < 0 ? Math.PI : 0)) * 28,
                ],
              ],
              6,
              tint,
            );
      }
    },
    market() {
      for (let i = 0; i < 6; i++)
        p(
          [
            [-90 + i * 30, -50],
            [-60 + i * 30, -50],
            [-60 + i * 30, -14],
            [-90 + i * 30, -14],
          ],
          i % 2 ? g.paper : tint,
        );
      for (let i = 0; i < 6; i++) c(-75 + i * 30, -14, 15, i % 2 ? g.paper : tint);
      for (const x of [-84, 84]) b(x, 30, 7, 90, ink);
      b(0, 46, 176, 34);
      for (let i = 0; i < 7; i++) c(-66 + i * 22, 24, 11, ['#d8432e', '#e9b83a', '#7fae3f'][i % 3]);
    },
    drum() {
      b(0, 16, 128, 76);
      g.fillStyle = '#fff6e2';
      g.beginPath();
      g.ellipse(0, -22, 64, 20, 0, 0, T);
      g.fill();
      for (let i = 0; i < 4; i++)
        l(
          [
            [-60 + i * 30, 0],
            [-45 + i * 30, 50],
            [-30 + i * 30, 0],
          ],
          4,
        );
      l(
        [
          [-20, -30],
          [-76, -88],
        ],
        8,
      );
      l(
        [
          [24, -32],
          [70, -92],
        ],
        8,
      );
    },
    run() {
      c(16, -74, 18);
      l(
        [
          [6, -46],
          [-10, 8],
        ],
        26,
        tint,
      );
      l(
        [
          [2, -40],
          [42, -18],
          [62, -42],
        ],
        12,
        tint,
      );
      l(
        [
          [2, -40],
          [-38, -30],
          [-48, 2],
        ],
        12,
        tint,
      );
      l(
        [
          [-10, 8],
          [34, 24],
          [26, 78],
        ],
        15,
        tint,
      );
      l(
        [
          [-10, 8],
          [-40, 44],
          [-86, 38],
        ],
        15,
        tint,
      );
    },
    ball() {
      c(0, 0, 72);
      g.fillStyle = ink === '#ffffff' ? '#222' : '#20262c';
      const P = (x, y, r, t) =>
        p(
          Array.from({ length: 5 }, (_, i) => [x + Math.cos(t + (i / 5) * T) * r, y + Math.sin(t + (i / 5) * T) * r]),
          '#20262c',
        );
      P(0, 0, 25, -T / 4);
      for (let i = 0; i < 5; i++) {
        const q = -T / 4 + (i / 5) * T;
        P(Math.cos(q) * 62, Math.sin(q) * 62, 15, q);
        l(
          [
            [Math.cos(q) * 24, Math.sin(q) * 24],
            [Math.cos(q) * 50, Math.sin(q) * 50],
          ],
          4,
          '#20262c',
        );
      }
      a(0, 0, 72, 0, T, 4, '#20262c');
    },
    door() {
      b(0, 0, 92, 170);
      b(0, -24, 62, 86, '#bfe0e2');
      c(30, 30, 7, ink);
      p(
        [
          [-90, -88],
          [90, -88],
          [72, -60],
          [-72, -60],
        ],
        ink,
      );
    },
  };
  (D[pic] || D.sun)();
}
export const DRAWN = () => KINDS;
function lines(g, text, w) {
  const L = [];
  let s = '';
  for (const q of text.split(' ')) {
    const t = s ? s + ' ' + q : q;
    if (s && g.measureText(t).width > w) {
      L.push(s);
      s = q;
    } else s = t;
  }
  L.push(s);
  return L;
}
let sheet = null;
// All sheets of a day in one picture; painted again when the day changes.
export function print(day, seed, opening = []) {
  if (!sheet) {
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    sheet = new THREE.CanvasTexture(c);
    sheet.colorSpace = THREE.SRGBColorSpace;
    sheet.anisotropy = 8;
  }
  const g = sheet.image.getContext('2d');
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (let k = 0; k < ALL; k++) {
    const [x, y, w, h] = cell(k),
      b = bill(k, day, seed, opening),
      tall = k < TALL;
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    g.translate(x, y);
    g.fillStyle = g.paper = b.paper;
    g.fillRect(0, 0, w, h);
    g.fillStyle = b.tint + '33';
    if (tall) {
      g.beginPath();
      g.arc(w / 2, h * 0.4, w * 0.44, 0, T);
      g.fill();
    } else g.fillRect(0, 0, h * 1.05, h);
    g.save();
    if (tall) g.translate(w / 2, h * 0.4);
    else g.translate(h * 0.52, h * 0.5);
    draw(g, b.pic, b.ink, b.tint);
    g.restore();
    g.fillStyle = b.ink;
    const cx = tall ? w / 2 : h * 1.05 + (w - h * 1.05) / 2,
      room = tall ? w - 30 : w - h * 1.05 - 28;
    let size = tall ? 33 : 46,
      L;
    do {
      g.font = '800 ' + size + 'px Futura,Avenir Next,Trebuchet MS,sans-serif';
      L = lines(g, b.head, room);
      size -= 2;
    } while (size > 18 && (L.length > (tall ? 2 : 3) || L.some((s) => g.measureText(s).width > room)));
    size += 2;
    const top = tall ? h * 0.71 : h * 0.5 - L.length * size * 0.5 - 6;
    L.forEach((s, i) => g.fillText(s, cx, top + i * size * 1.04 + (tall ? 0 : size * 0.2)));
    g.font = '500 ' + (tall ? 15 : 19) + 'px Avenir Next,Trebuchet MS,sans-serif';
    const y1 = top + L.length * size * 1.04 + (tall ? 2 : 14);
    lines(g, b.text, room)
      .slice(0, 3)
      .forEach((s, i) => g.fillText(s, cx, y1 + i * (tall ? 18 : 23)));
    g.strokeStyle = b.ink + '66';
    g.lineWidth = 3;
    g.strokeRect(8, 8, w - 16, h - 16);
    g.restore();
  }
  sheet.needsUpdate = true;
  return sheet;
}
// The colour of a pane says which sheet it shows, as with the paintings.
export const poster = (k) => Math.round((0.25 + (0.75 * ((((k % ALL) + ALL) % ALL) + 0.5)) / ALL) * 255) << 16;
export function posterMaterial(lit = false) {
  const map = print(0, 0),
    m = new THREE.MeshStandardMaterial({
      map,
      roughness: lit ? 0.35 : 0.8,
      envMapIntensity: lit ? 0.5 : 0.25,
      ...(lit ? { emissive: 0xffffff, emissiveMap: map, emissiveIntensity: 0.05 } : {}),
    });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace(
      '#include <color_vertex>',
      `#include <color_vertex>
 #if defined(USE_INSTANCING)&&defined(USE_INSTANCING_COLOR)
 {float k=floor((pow(clamp(instanceColor.r,0.,1.),1./2.2)-.25)/.75*${ALL}.);vColor.rgb=vec3(1.);vec2 o,z;
  if(k<${TALL}.){z=vec2(${PW / W},${(PH / H).toFixed(6)});o=vec2(mod(k,4.),floor(k/4.))*z;}else{k-=${TALL}.;z=vec2(${LW / W},${(LH / H).toFixed(6)});o=vec2(mod(k,2.)*z.x,${((3 * PH) / H).toFixed(6)}+floor(k/2.)*z.y);}
  vec2 q=vec2(o.x+(position.x*.985+.5)*z.x,1.-o.y-(.5-position.y*.985)*z.y);vMapUv=q;
  #ifdef USE_EMISSIVEMAP
  vEmissiveMapUv=q;
  #endif
 }
 #endif`,
    );
  };
  m.customProgramCacheKey = () => 'poster' + lit;
  return m;
}
// ---------- Where they hang ----------
const board = (b) =>
  ['loft', 'color', 'stone', 'industrial'].includes(b.style) && b.n >= 2 && b.n <= 6 && !b.site && b.w > 9;
// Runs last in createChunk() and names its own parts, so that no other piece gets another number. free(x, z, room): is there nothing in the way.
export function hangPosters(E, ch, free, GF, FH) {
  const l = ch.l,
    H = (n, k = 0) => E.hash(l.ix * 41 + n, l.iz * 23 + k, 811) >>> 0;
  if (l.park || l.civic || l.estate || l.valley || l.station) return;
  const home = l.theme.kind === 'garden',
    pane = (x, y, z, w, h, k, rot, p, mat = 'poster') =>
      E.shape(ch, x, y, z, w, h, 1, poster(k), 'pane', mat, p, 0, rot);
  for (const s of ch.sites || [])
    for (const [i, q] of (s.posters || []).entries()) {
      const n = H(i, s.b.i);
      if (n % 5 > 2) continue;
      pane(q.x, q.y, q.z, q.w, q.h, (n >> 3) % TALL, q.rot, q.p);
    }
  // Boards on roofs, lit after dark, towards the street in front.
  for (const b of l.bs) {
    const n = H(b.i, 5);
    if (!board(b) || n % 100 >= (home ? 0 : 24)) continue;
    const w = Math.min(b.w - 1.5, 8.4),
      h = w / 2,
      y = 0.23 + GF + (b.n - 1) * FH + 0.13,
      z = b.z + b.d / 2 - 1.3,
      make = (p) => {
        for (const k of [-1, -0.33, 0.33, 1]) {
          E.box(ch, b.x + k * w * 0.42, y + (h + 1.6) / 2, z - 0.22, 0.12, h + 1.6, 0.12, 0x3b4144, p, 'metal');
          E.shape(
            ch,
            b.x + k * w * 0.42,
            y + h * 0.45,
            z - 1.0,
            0.09,
            Math.hypot(h * 0.9, 1.6),
            0.09,
            0x3b4144,
            'box',
            'metal',
            p,
            Math.atan2(1.6, h * 0.9),
          );
        }
        E.box(ch, b.x, y + 1.5 + h / 2, z - 0.08, w + 0.24, h + 0.24, 0.12, 0x2b2f32, p, 'metal');
        E.box(ch, b.x, y + 1.32, z + 0.3, w, 0.05, 0.62, 0x4d5357, p, 'metal');
        pane(b.x, y + 1.5 + h / 2, z - 0.01, w, h, TALL + ((n >> 4) % WIDE), 0, p, 'posterlit');
        for (const k of [-0.33, 0, 0.33])
          E.box(ch, b.x + k * w, y + 1.4, z + 0.62, 0.34, 0.12, 0.16, 0xffe1ae, p, 'glow');
      };
    if (ch.detail)
      named(
        ch,
        'board' + b.i,
        () =>
          make(
            E.part(ch, 'Billboard', b.x, y + 1.5 + h / 2, z, w, h + 0.3, 0.4, 0x3b4144, {
              kind: 'prop',
              b: ch.buildings.find((q) => q.i === b.i) || null,
              level: b.n,
            }),
          ),
        'poster',
      );
    else make(null);
  }
  if (!ch.detail) return;
  // A pillar for posters on the pavement at the back of the block.
  if (!home && !l.sides?.n && H(3) % 100 < 46) {
    const x = l.x + 0.4 + ((H(4) % 5) - 2) * 0.3,
      z = l.z - 19.35;
    if (free(x, z, 0.75))
      named(
        ch,
        'pillar',
        () => {
          const p = E.part(ch, 'Poster pillar', x, 1.75, z, 1.24, 3.2, 1.24, 0x47615a, { kind: 'prop' }),
            g = 0x35524b;
          E.shape(ch, x, 0.34, z, 1.34, 0.4, 1.34, g, 'cyl', 'metal', p);
          E.shape(ch, x, 1.75, z, 1.1, 2.6, 1.1, 0xd9d0ba, 'cyl', 'plain', p);
          E.shape(ch, x, 3.12, z, 1.42, 0.2, 1.42, g, 'cyl', 'metal', p);
          E.shape(ch, x, 3.45, z, 1.3, 0.5, 1.3, g, 'cone', 'metal', p);
          E.shape(ch, x, 3.78, z, 0.16, 0.22, 0.16, 0xc9a24a, 'ball', 'metal', p);
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * Math.PI * 2 + 0.3;
            pane(
              x + Math.sin(a) * 0.575,
              1.72 + (i % 2) * 0.06,
              z + Math.cos(a) * 0.575,
              0.7,
              1.05 * 1.5 * 0.7,
              (H(i, 9) >> 2) % TALL,
              a,
              p,
            );
          }
        },
        'poster',
      );
  }
}
