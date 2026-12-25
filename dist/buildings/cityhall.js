// City Hall: a hand-made building south of Sunbreak Plaza, the same in every world. The mayor works here (life.js, mayorCheck()).
// Like the embassy it is described by tables. Positions are metres from the middle of the block: x is east, z is south, and the
// front door faces north to the plaza. Heights (y) start at the floor, which is BASE metres above the street.
// Every entry has a name, and saved damage is filed under that name. Add, move and reorder entries freely, but do not rename or reuse names.
import { placeItem } from './purposes.js';
import { named } from './embassy.js';
import { turned, ringFlat } from '../world/forms.js';

export const HALL = { ix: 0, iz: 1, key: '0,1' };
const BASE = 0.75,
  H = 5.2,
  TOP = 9.4,
  T = 0.4,
  PLAN = { x: 0, z: 3, w: 34, d: 24 },
  STEP = 0.15,
  TREAD = 0.45; // H: ceiling of the side rooms; TOP: the roof
const STONE = 0xe9dcc3,
  PALE = 0xf6eedd,
  CREAM = 0xf4ecdc,
  RED = 0x7c2430,
  GREEN = 0x2f5a4a,
  GOLD = 0xc9a44e,
  WOOD = 0x5a3a26,
  COPPER = 0x74a897,
  DARK = 0x2b2622,
  PLUM = 0x6b2a58,
  TEAL = 0x2b8a8f;
// The landing in front of the door, and how far the stairs reach to each side.
const PORCH = { x: 9.4, z0: -13.4, z1: -9.4, stairs: 7 };
// The clock tower on the roof: its middle, and the height of the middle of the clocks.
export const TOWER = { x: 0, z: -4.6, w: 5, clock: 15.9, r: 1.75 };

// ---------- Plan ----------
// Outer walls. Openings: [name, centre, width, sill, head].
const WALLS = [
  {
    name: 'north',
    along: 'x',
    at: -9,
    face: Math.PI,
    out: -1,
    from: -17,
    to: 17,
    openings: [
      ['council1', -14.2, 1.8, 0.9, 4],
      ['council2', -9.8, 1.8, 0.9, 4],
      ['hall1', -4.4, 2, 0.3, 4.2],
      ['door', 0, 3.6, 0, 0],
      ['hall2', 4.4, 2, 0.3, 4.2],
      ['permits1', 9.8, 1.8, 0.9, 4],
      ['permits2', 14.2, 1.8, 0.9, 4],
    ],
    upper: [-14.2, -9.8, -4.4, 0, 4.4, 9.8, 14.2],
  },
  {
    name: 'south',
    along: 'x',
    at: 15,
    face: 0,
    out: 1,
    from: -17,
    to: 17,
    openings: [
      ['staff1', -14.5, 1.8, 0.9, 4],
      ['staff2', -9.5, 1.8, 0.9, 4],
      ['mayor1', -4, 2, 0.5, 4.2],
      ['mayor2', 0, 2, 0.5, 4.2],
      ['mayor3', 4, 2, 0.5, 4.2],
      ['records1', 9.5, 1.6, 2.9, 4.2],
      ['records2', 14.5, 1.6, 2.9, 4.2],
    ],
    upper: [-14.5, -9.5, -4, 0, 4, 9.5, 14.5],
  },
  {
    name: 'west',
    along: 'z',
    at: -17,
    face: -Math.PI / 2,
    out: -1,
    from: -9,
    to: 15,
    openings: [
      ['council3', -6.4, 1.8, 2.9, 4.2],
      ['council4', 2.4, 1.8, 2.9, 4.2],
      ['staff3', 10, 1.8, 0.9, 4],
    ],
    upper: [-6.4, -2, 2.4, 7, 11.5],
  },
  {
    name: 'east',
    along: 'z',
    at: 17,
    face: Math.PI / 2,
    out: 1,
    from: -9,
    to: 15,
    openings: [
      ['permits3', -6.4, 1.8, 0.9, 4],
      ['permits4', 2.4, 1.8, 0.9, 4],
      ['records3', 10, 1.6, 2.9, 4.2],
    ],
    upper: [-6.4, -2, 2.4, 7, 11.5],
  },
];
// Inner walls, up to `high`. Doorways: [name, centre, width, height, colour of the doors that hang there, or nothing].
const PARTITIONS = [
  { name: 'hall-west', along: 'z', at: -7, from: -9, to: 5, high: TOP - 0.4, doors: [['council', -2, 2.4, 3.2]] },
  { name: 'hall-east', along: 'z', at: 7, from: -9, to: 5, high: TOP - 0.4, doors: [['permits', -2, 2.4, 3.2]] },
  { name: 'hall-back', along: 'x', at: 5, from: -7, to: 7, high: TOP - 0.4, doors: [['mayor', 0, 2, 2.9, 0x4a2a1c]] },
  { name: 'council-back', along: 'x', at: 5, from: -17, to: -7, high: H, doors: [['staff', -12, 1.4, 2.5]] },
  { name: 'permits-back', along: 'x', at: 5, from: 7, to: 17, high: H, doors: [['records', 11, 1.5, 2.5, 0x3a4a44]] },
  { name: 'mayor-west', along: 'z', at: -7, from: 5, to: 15, high: H, doors: [['office', 11.6, 1.4, 2.5]] },
  { name: 'mayor-east', along: 'z', at: 7, from: 5, to: 15, high: H, doors: [] },
];
// Rooms: area [x from, x to, z from, z to], floor material and colour, colour of the walls, ceiling lights as [x, z].
export const ROOMS = {
  hall: { area: [-7, 7, -9, 5], floor: ['marble', 0xece6d8], high: TOP - 0.4, lights: [[0, -2]] },
  council: {
    area: [-17, -7, -9, 5],
    floor: ['carpet', 0x35564a],
    lights: [
      [-14, -5.5],
      [-14, 1.5],
      [-9.8, -5.5],
      [-9.8, 1.5],
    ],
  },
  permits: {
    area: [7, 17, -9, 5],
    floor: ['tiles', 0xe3dccb],
    lights: [
      [9.6, -5.5],
      [9.6, 1.5],
      [14, -5.5],
      [14, 1.5],
    ],
  },
  mayor: {
    area: [-7, 7, 5, 15],
    floor: ['planks', 0x8a5c3a],
    lights: [
      [-3.4, 10],
      [3.4, 10],
    ],
  },
  staff: {
    area: [-17, -7, 5, 15],
    floor: ['planks', 0xb89268],
    lights: [
      [-14.4, 10],
      [-9.6, 10],
    ],
  },
  records: {
    area: [7, 17, 5, 15],
    floor: ['concrete', 0xa39c8c],
    lights: [
      [9.6, 10],
      [14.4, 10],
    ],
  },
};
// Nobody but the staff may be here.
export const isPrivate = (x, z) => {
  const [a, b, c, d] = ROOMS.records.area;
  return x > a && x < b && z > c && z < d;
};
// When the council meets, and what it is discussing.
export const SESSIONS = [
  [10, 12],
  [14, 16],
];
export const inSession = (h) => SESSIONS.some(([a, b]) => h >= a && h < b);

// ---------- Furniture ----------
// [name, item, x, z, quarter turns, options]. Items come from ITEMS in purposes.js, or from OWN below. Turns say which way the front points: 0 south, 1 east, 2 north, 3 west.
// With `role` in the last place, everybody who uses the item is staff with that job; with `council`, it is only used while the council meets.
const FURNITURE = [
  ['hall.desk', 'reception', 0, 1.6, 2, { w: 3.6, role: 'Information clerk', c: WOOD }],
  ['hall.seats1', 'waiting', -6.5, -6.2, 1],
  ['hall.seats2', 'waiting', 6.5, -6.2, 3],
  ['hall.seats3', 'waiting', -6.5, 2.2, 1],
  ['hall.seats4', 'waiting', 6.5, 2.2, 3],
  ['hall.plant1', 'plant', -6.3, 4.3, 0],
  ['hall.plant2', 'plant', 6.3, 4.3, 0],
  ['hall.statue', 'human', 0, -3.6, 2],
  ['hall.tickets', 'tickets', 2.7, -8.3, 0],
  ['permits.counter1', 'counter', 14.2, -7.1, 3, { w: 2.4, role: 'Permit clerk', c: WOOD }],
  ['permits.counter2', 'counter', 14.2, -4, 3, { w: 2.4, role: 'Permit clerk', c: WOOD }],
  ['permits.counter3', 'counter', 14.2, -0.9, 3, { w: 2.4, role: 'Permit clerk', c: WOOD }],
  ['permits.counter4', 'counter', 14.2, 2.2, 3, { w: 2.4, role: 'Permit clerk', c: WOOD }],
  ['permits.seats1', 'waiting', 8.9, -6.2, 1],
  ['permits.seats2', 'waiting', 8.9, 2.2, 1],
  ['permits.cooler', 'cooler', 7.5, -8.3, 0],
  ['permits.plant', 'plant', 16.4, 4.4, 0],
  ['council.bench', 'bench', -15.2, -2, 1],
  ['council.lectern', 'lectern', -12.1, -2, 3],
  ['council.seats1', 'seats', -8.6, -6.1, 3, {}, { council: true }],
  ['council.seats2', 'seats', -8.6, 2.3, 3, {}, { council: true }],
  ['council.seats3', 'seats', -10.1, -6.1, 3, {}, { council: true }],
  ['council.seats4', 'seats', -10.1, 2.3, 3, {}, { council: true }],
  ['council.flag1', 'flag', -16.4, -8.3, 0],
  ['council.flag2', 'flag', -16.4, 4.3, 0],
  ['staff.desk1', 'desk', -14.6, 7.6, 1, { staff: 1, role: 'Civil servant' }],
  ['staff.desk2', 'desk', -14.6, 11.4, 1, { staff: 1, role: 'Civil servant' }],
  ['staff.desk3', 'desk', -10.6, 8, 3, { staff: 1, role: 'Civil servant' }],
  ['staff.desk4', 'desk', -10.6, 13.4, 3, { staff: 1, role: 'Civil servant' }],
  ['staff.printer', 'printer', -7.6, 6, 3],
  ['staff.cooler', 'cooler', -7.5, 14.3, 3],
  ['staff.books1', 'bookshelf', -16.55, 13.8, 1, { c: 0x9b7550 }, { role: 'Civil servant' }],
  ['staff.plant', 'plant', -16.3, 5.8, 0],
  ['records.stack1', 'stacks', 9.2, 9.4, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.stack2', 'stacks', 11.4, 9.4, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.stack3', 'stacks', 13.6, 9.4, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.stack4', 'stacks', 9.2, 12.8, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.stack5', 'stacks', 11.4, 12.8, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.stack6', 'stacks', 13.6, 12.8, 1, { c: 0x59636c }, { role: 'Archivist' }],
  ['records.desk', 'desk', 15.6, 6.4, 3, { staff: 1, role: 'Archivist' }],
  ['mayor.rug', 'rug', 0, 9.4, 1],
  ['mayor.desk', 'bigdesk', 0, 12.3, 2],
  ['mayor.chair1', 'armchair', -1.6, 8.7, 0, { c: RED, act: 'wait' }],
  ['mayor.chair2', 'armchair', 1.6, 8.7, 0, { c: RED, act: 'wait' }],
  ['mayor.books1', 'bookshelf', 6.65, 7, 3, { c: WOOD }, { role: 'Civil servant' }],
  ['mayor.books2', 'bookshelf', 6.65, 8.7, 3, { c: WOOD }, { role: 'Civil servant' }],
  ['mayor.lamp', 'lampstand', 6.4, 14.3, 0],
  ['mayor.plant', 'plant', -6.3, 14.3, 0],
  ['mayor.flag1', 'flag', -2.6, 14.2, 0],
  ['mayor.flag2', 'flag', 2.6, 14.2, 0],
  ['mayor.mirror', 'mirror', -6.5, 7.3, 1],
  ['mayor.model', 'model', 4.6, 11.2, 3],
];
// Things only City Hall has. [label, width, height, depth, build]. S draws a shape relative to the middle of the piece at floor level, turned with it.
const OWN = {
  // The Unknown Human, made from hearsay: three arms, and one finger too many on each hand.
  human: [
    'The Unknown Human',
    1.5,
    4.1,
    1.5,
    (S) => {
      S('box', 0, 0.16, 0, 1.5, 0.32, 1.5, 0xcfc4ae, 'marble');
      S('box', 0, 0.72, 0, 1.14, 0.84, 1.14, 0xe6e1d6, 'marble');
      S('box', 0, 1.19, 0, 1.26, 0.12, 1.26, 0xcfc4ae, 'marble');
      S('box', 0, 0.74, 0.575, 0.84, 0.34, 0.02, GOLD, 'chrome');
      const c = 0xb08d4a,
        m = 'chrome';
      for (const k of [-1, 1]) {
        S('cyl', k * 0.13, 1.66, 0, 0.19, 0.86, 0.19, c, m);
        S('box', k * 0.13, 1.29, 0.07, 0.17, 0.1, 0.34, c, m);
      }
      S('cyl', 0, 2.4, 0, 0.52, 0.74, 0.32, c, m);
      S('ball', 0, 2.74, 0, 0.6, 0.34, 0.34, c, m);
      S('cyl', 0, 2.95, 0, 0.14, 0.2, 0.14, c, m);
      S('ball', 0, 3.18, 0, 0.33, 0.42, 0.35, c, m);
      S('ball', 0, 3.17, 0.17, 0.07, 0.09, 0.09, c, m);
      for (const k of [-1, 1]) {
        S('ball', k * 0.075, 3.23, 0.145, 0.07, 0.05, 0.05, 0xf6efe0, m);
        S('ball', k * 0.18, 3.17, 0, 0.05, 0.12, 0.08, c, m);
      }
      const arm = (x, y, z, l, rx, rz) => {
        const u = [-Math.sin(rz) * Math.cos(rx), Math.cos(rz) * Math.cos(rx), Math.sin(rx)];
        S('cyl', x + (u[0] * l) / 2, y + (u[1] * l) / 2, z + (u[2] * l) / 2, 0.13, l, 0.13, c, m, rx, 0, rz);
        const p = [x + u[0] * l, y + u[1] * l, z + u[2] * l];
        S('ball', ...p, 0.17, 0.19, 0.11, c, m);
        for (let i = 0; i < 6; i++)
          S('cyl', p[0] + (i - 2.5) * 0.032, p[1] + 0.1 * Math.sign(u[1] || 1), p[2], 0.022, 0.15, 0.022, c, m);
      };
      arm(0.28, 2.74, 0, 0.92, 0, -0.42);
      arm(-0.28, 2.74, 0, 0.72, 0, 2.75);
      arm(-0.05, 2.55, 0.12, 0.62, 1.25, 0);
    },
  ],
  tickets: [
    'Ticket machine',
    0.62,
    1.5,
    0.5,
    (S) => {
      S('box', 0, 0.72, 0, 0.58, 1.44, 0.46, RED, 'metal');
      S('box', 0, 1.12, 0.235, 0.4, 0.26, 0.01, 0x9fe0ff, 'screen');
      S('box', 0, 0.8, 0.235, 0.24, 0.05, 0.02, 0x15171a, 'plain');
      S('box', 0.02, 0.74, 0.26, 0.14, 0.12, 0.005, 0xfaf6ea, 'plain');
      S('box', 0, 1.47, 0, 0.62, 0.06, 0.5, GOLD, 'chrome');
    },
  ],
  bench: [
    'Council bench',
    9,
    1.25,
    1.5,
    (S) => {
      S('box', 0, 0.52, 0.42, 9, 1.04, 0.22, WOOD, 'wood');
      S('box', 0, 1.07, 0.3, 9.1, 0.07, 0.62, 0x7a5236, 'wood');
      S('box', 0, 0.1, 0.55, 9.04, 0.2, 0.06, DARK, 'wood');
      for (let i = 0; i < 9; i++) S('box', -4 + i, 0.56, 0.535, 0.78, 0.66, 0.02, 0x6d4630, 'wood');
      for (let i = 0; i < 7; i++) {
        const x = -3.6 + i * 1.2;
        S('box', x, 0.47, -0.36, 0.52, 0.08, 0.48, RED, 'fabric');
        S('box', x, 0.23, -0.36, 0.1, 0.42, 0.1, 0x33383b, 'metal');
        S('box', x, 0.95, -0.62, 0.52, i === 3 ? 1.15 : 0.86, 0.07, RED, 'fabric');
        S('box', x, 1.13, 0.36, 0.36, 0.06, 0.02, GOLD, 'chrome');
        S('cyl', x + 0.3, 1.17, 0.2, 0.07, 0.13, 0.07, 0xdfeef0, 'ceramic');
      }
    },
  ],
  lectern: [
    'Lectern',
    0.8,
    1.25,
    0.6,
    (S) => {
      S('box', 0, 0.55, 0, 0.6, 1.1, 0.44, WOOD, 'wood');
      S('box', 0, 1.14, -0.02, 0.76, 0.05, 0.56, 0x7a5236, 'wood', 0.22);
      S('cyl', 0, 0.6, 0.23, 0.34, 0.02, 0.34, GOLD, 'chrome', Math.PI / 2);
      S('box', 0, 1.2, -0.02, 0.34, 0.01, 0.26, 0xfaf6ea, 'plain', 0.22);
    },
  ],
  flag: [
    'Standing flag',
    0.5,
    2.5,
    0.5,
    (S) => {
      S('cyl', 0, 0.03, 0, 0.42, 0.06, 0.42, GOLD, 'chrome');
      S('cyl', 0, 1.25, 0, 0.04, 2.5, 0.04, GOLD, 'chrome');
      S('ball', 0, 2.52, 0, 0.1, 0.1, 0.1, GOLD, 'chrome');
      for (const [y, h, c] of [
        [2.05, 0.42, PLUM],
        [1.63, 0.42, 0xe6b84c],
        [1.21, 0.42, TEAL],
      ])
        S('box', 0.1, y, 0, 0.26, h, 0.12, c, 'fabric', 0, 0.25);
    },
  ],
  bigdesk: [
    'The mayor’s desk',
    2.8,
    1.05,
    1.3,
    (S) => {
      S('box', 0, 0.76, 0, 2.8, 0.08, 1.2, 0x5e3722, 'wood');
      S('box', 0, 0.38, 0.5, 2.6, 0.72, 0.06, 0x4a2a1a, 'wood');
      for (const k of [-1, 1]) S('box', k * 1.08, 0.38, -0.05, 0.52, 0.72, 1.0, 0x4a2a1a, 'wood');
      S('box', 0, 0.805, 0.02, 1.5, 0.01, 0.8, GREEN, 'fabric');
      S('box', -0.9, 0.86, 0.1, 0.32, 0.1, 0.42, 0xfaf6ea, 'plain');
      S('box', -0.9, 0.95, 0.1, 0.3, 0.08, 0.4, 0xf0e8d2, 'plain');
      S('cyl', 0.95, 0.83, 0.2, 0.18, 0.05, 0.18, GOLD, 'chrome');
      S('cyl', 0.95, 0.98, 0.2, 0.03, 0.28, 0.03, GOLD, 'chrome');
      S('box', 0.95, 1.12, 0.2, 0.34, 0.08, 0.16, GREEN, 'glow');
      S('box', 0.05, 0.84, 0.38, 0.62, 0.09, 0.05, GOLD, 'chrome');
      S('box', 0.35, 0.83, -0.1, 0.16, 0.04, 0.1, 0x8a2a30, 'plain');
      S('cyl', 0.35, 0.9, -0.1, 0.05, 0.12, 0.05, WOOD, 'wood');
    },
  ],
  // For practising a human smile.
  mirror: [
    'Standing mirror',
    1.1,
    2.3,
    0.4,
    (S) => {
      S('box', 0, 1.2, 0, 1.06, 2.1, 0.06, GOLD, 'chrome');
      S('box', 0, 1.2, 0.035, 0.9, 1.94, 0.01, 0xdcebef, 'chrome');
      for (const k of [-1, 1]) S('box', k * 0.46, 0.06, 0, 0.08, 0.12, 0.4, GOLD, 'chrome');
    },
  ],
  // The city in miniature. The hill in the south is left blank.
  model: [
    'Model of the city',
    2.2,
    1.1,
    1.4,
    (S) => {
      S('box', 0, 0.4, 0, 2.0, 0.8, 1.2, WOOD, 'wood');
      S('box', 0, 0.83, 0, 2.2, 0.07, 1.4, 0x7a5236, 'wood');
      S('box', 0, 0.87, 0, 2.06, 0.01, 1.26, 0xc9c2ac, 'plain');
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 4; j++) {
          if ((i === 3 && j === 1) || (i === 3 && j === 2)) continue;
          const h = 0.05 + ((i * 7 + j * 5) % 9) * 0.022;
          S(
            'box',
            -0.9 + i * 0.3,
            0.875 + h / 2,
            -0.46 + j * 0.3,
            0.17,
            h,
            0.17,
            [0xe9dcc3, 0xc47f64, 0x8ca8ad][(i + j) % 3],
            'plain',
          );
        }
      S('box', 0, 0.88, -0.16, 0.22, 0.02, 0.22, 0x7ca76e, 'plain');
      S('box', 0, 0.91, 0.14, 0.2, 0.08, 0.15, STONE, 'plain');
      S('box', 0, 1.0, 0.1, 0.05, 0.14, 0.05, COPPER, 'plain');
    },
  ],
};
// Places to be that are not part of an item: [x, z, yaw, activity, options]. Facing: 0 south, π/2 east, π north.
const N = Math.PI,
  E90 = Math.PI / 2,
  W90 = -Math.PI / 2;
const SPOTS = [
  ...Array.from({ length: 7 }, (_, i) => [
    -15.56,
    -5.6 + i * 1.2,
    E90,
    'meet',
    { h: 0.51, staff: true, role: 'Council member', council: true, from: [-16.45, -5.6 + i * 1.2] },
  ]),
  [-11.35, -2, W90, 'gesture', { staff: true, role: 'Council member', council: true }],
  [0, -5.4, 0, 'look', {}],
  [1.7, -3.6, W90, 'look', {}],
  [-1.7, -3.6, E90, 'photo', {}],
  [2.7, -7.35, N, 'operate', {}],
  [12.4, -6.4, E90, 'phone', {}],
  [12.2, -3.2, E90, 'watchStand', {}],
  // Guards: one at the records room, one who watches the front door.
  [12.9, 4.3, N, 'guard', { guard: true }],
  [-2.9, -7.9, 0, 'guard', { guard: true }],
];
// Where the mayor spends the day: behind the desk, at the window, at the mirror, at the model, before the desk, and at the door of the office.
export const MAYOR_SPOTS = [
  [0, 13.5, N],
  [4, 13.9, 0],
  [-5.2, 7.3, W90],
  [3.4, 11.2, E90],
  [-3.6, 10, E90],
  [0, 7.1, N],
];

// The daily address (address.js): where the mayor stands, and where the listeners do, in rows on the pavement before the stairs.
export const PODIUM = [0, -12.35, N];
export const AUDIENCE = [
  [-16.0, 7],
  [-17.35, 8],
  [-18.7, 7],
  [-19.95, 6],
].flatMap(([z, n], r) =>
  Array.from({ length: n }, (_, i) => [
    (i - (n - 1) / 2) * 1.75 + Math.sin(i * 5 + r * 3) * 0.16,
    z + Math.sin(i * 3 + r * 7) * 0.12,
  ]),
);

// ---------- Layout ----------
export function hallLayout(cell, theme) {
  const x = HALL.ix * cell,
    z = HALL.iz * cell,
    b = {
      x: x + PLAN.x,
      z: z + PLAN.z,
      w: PLAN.w,
      d: PLAN.d,
      n: 1,
      style: 'stone',
      color: STONE,
      trim: PALE,
      reserved: 0,
      variant: 0,
      lotZ: PLAN.z,
      i: 0,
      use: 'cityhall',
      purpose: 'Seat of the mayor',
      name: 'CITY HALL',
      seed: 41201,
    };
  return {
    ix: HALL.ix,
    iz: HALL.iz,
    x,
    z,
    theme,
    park: false,
    civic: true,
    bs: [b],
    landmark: 'City Hall',
    level: (u, v) => levelAt(u, v),
  };
}
// The height of the ground people walk on, at a place measured from the middle of the block; undefined on the pavement around the building.
export function levelAt(u, v) {
  if (
    (Math.abs(u - PLAN.x) < PLAN.w / 2 + 0.3 && Math.abs(v - PLAN.z) < PLAN.d / 2 + 0.3) ||
    (Math.abs(u) < PORCH.x && v > PORCH.z0 && v < 0)
  )
    return BASE + 0.015;
  if (Math.abs(u) < PORCH.stairs + 0.2)
    for (let i = 1; i < 4; i++) if (v > PORCH.z0 - i * TREAD && v < 0) return BASE - i * STEP + 0.015;
}
const seedOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
function shapes(geo) {
  if (geo.ch_column) return;
  geo.ch_column = turned(
    [
      [0, 0],
      [0.62, 0],
      [0.62, 0.22],
      [0.56, 0.3],
      [0.58, 0.42],
      [0.5, 0.54],
      [0.485, 2.6],
      [0.46, 5],
      [0.42, 7.0],
      [0.47, 7.08],
      [0.47, 7.18],
      [0.6, 7.38],
      [0.66, 7.42],
      [0.66, 7.62],
      [0, 7.62],
    ],
    0,
    Math.PI * 2,
    26,
  );
  geo.ch_dome = turned(
    [
      [2.75, 0],
      [2.75, 0.28],
      [2.45, 0.36],
      [2.36, 1.0],
      [2.05, 1.75],
      [1.5, 2.4],
      [0.8, 2.86],
      [0.42, 3.0],
      [0.42, 3.7],
      [0.55, 3.8],
      [0.36, 4.0],
      [0, 4.5],
    ],
    0,
    Math.PI * 2,
    40,
  );
  geo.ch_bell = turned(
    [
      [0, 1.0],
      [0.22, 0.98],
      [0.4, 0.8],
      [0.48, 0.4],
      [0.66, 0.08],
      [0.7, 0],
      [0.6, 0],
      [0, 0.5],
    ],
    0,
    Math.PI * 2,
    28,
  );
  geo.ch_ring = ringFlat(0.93, 1);
}

// ---------- Building ----------
// Far away (ch.detail is false) the outside is the same, but there is nothing inside.
export function buildHall(E, ch, l) {
  const b = {
    ...l.bs[0],
    base: BASE,
    roof: BASE + TOP + 0.3,
    parts: [],
    support: [],
    floors: [BASE],
    rooms: [],
    doors: [],
    collapsing: false,
    ch,
    setback: () => 1,
    liftX: l.x + 30,
    liftZ: l.z + 30,
  };
  ch.buildings.push(b);
  shapes(E.geo);
  const o = { x: l.x, z: l.z },
    K = {
      E,
      ch,
      b,
      o,
      full: !!ch.detail,
      // A piece of the building with its box around (x, y, z). walls and tops are extra colliders and floors: [x from, x to, y from, y to, z from, z to].
      piece(name, label, [x, y, z, w, h, d], build, { walls = [], tops = [], ...opts } = {}) {
        return named(
          ch,
          name,
          () => {
            const p = E.part(ch, label, o.x + x, BASE + y, o.z + z, w, h, d, STONE, {
              b,
              level: 1,
              kind: 'roof',
              solid: false,
              ...opts,
            });
            for (const [x0, x1, y0, y1, z0, z1] of walls)
              E.collider(
                ch,
                o.x + (x0 + x1) / 2,
                BASE + (y0 + y1) / 2,
                o.z + (z0 + z1) / 2,
                x1 - x0,
                y1 - y0,
                z1 - z0,
                p,
              );
            for (const [x0, x1, y0, y1, z0, z1] of tops)
              ch.floors.push({
                minX: o.x + x0,
                maxX: o.x + x1,
                minY: BASE + y0,
                maxY: BASE + y1,
                minZ: o.z + z0,
                maxZ: o.z + z1,
                p,
              });
            build(p);
            return p;
          },
          'hall',
        );
      },
      put: (p, g, x, y, z, w, h, d, c, m = 'ashlar', rx = 0, ry = 0, rz = 0) =>
        E.shape(ch, o.x + x, BASE + y, o.z + z, w, h, d, c, g, m, p, rx, ry, rz),
    };
  base(K);
  walls(K);
  roofs(K);
  portico(K);
  lectern(K);
  tower(K);
  flags(K);
  if (!K.full) return b;
  inside(K);
  ch.podium.at = [o.x + PODIUM[0], o.z + PODIUM[1], PODIUM[2]];
  ch.crowd = AUDIENCE.map(([x, z]) => ({
    x: o.x + x,
    y: 0.16,
    z: o.z + z,
    ax: o.x + x,
    az: o.z + z,
    yaw: Math.atan2(PODIUM[0] - x, PODIUM[1] - z),
    act: 'listen',
    h: 0,
    staff: false,
    crowd: true,
    b: null,
    f: 0,
    p: null,
    used: null,
  }));
  b.isPrivate = (x, z) => isPrivate(x - o.x, z - o.z);
  b.fit = () => furnishHall(K);
  b.mayor = MAYOR_SPOTS.map(([x, z, yaw]) => [o.x + x, o.z + z, yaw]);
  return b;
}
function base({ E, ch, o, put }) {
  const slab = (x0, x1, z0, z1, y = 0, c = STONE) => {
      const h = y + BASE - 0.1;
      E.floor(ch, o.x + (x0 + x1) / 2, BASE + y - h / 2, o.z + (z0 + z1) / 2, x1 - x0, h, z1 - z0, c, 'ashlar');
    },
    { x, z0, z1, stairs } = PORCH;
  slab(-17.3, 17.3, -9.4, 15.3);
  slab(-x, x, z0, z1, 0, PALE);
  for (let i = 1; i < 4; i++) slab(-stairs - 0.2, stairs + 0.2, z0 - i * TREAD, z0 - (i - 1) * TREAD, -i * STEP, PALE);
  put(null, 'plane', 0, 0.012, (z0 + z1) / 2, 2 * x - 0.8, 1, 3.4, 0xe0d8c6, 'marble');
}
// One stretch of outside wall. u runs along the wall; local +z looks outwards, as the weathered materials expect.
function side({ E, ch, o, put }, W) {
  const X = W.along === 'x';
  return (p, u, v, off, w, h, t, c, m = 'limestone', g = 'box') =>
    put(p, g, X ? u : W.at + W.out * off, v, X ? W.at + W.out * off : u, w, h, t, c, m, 0, W.face);
}
function walls(K) {
  const { E, ch, b, o, piece, put, full } = K;
  for (const W of WALLS) {
    const X = W.along === 'x',
      bx = side(K, W),
      lay = (u, y, w, h) => (X ? [u, y, W.at, w, h, T] : [W.at, y, u, T, h, w]);
    const trim = (p, u, w) => {
      bx(p, u, 0.35, 0.03, w, 0.7, T + 0.06, PALE, 'ledge');
      bx(p, u, H - 0.02, 0.05, w, 0.36, T + 0.14, PALE, 'ledge');
    };
    let a = W.from,
      last = 'start';
    for (const [id, u, w, lo, hi] of [...W.openings, ['end', W.to, 0, 0, 0]]) {
      const c = u - w / 2;
      if (c - a > 0.02) {
        const m = (a + c) / 2,
          L = c - a;
        piece(
          'wall.' + W.name + '.pier-' + last,
          'City Hall wall',
          lay(m, H / 2, L, H),
          (p) => {
            bx(p, m, H / 2, 0, L + 0.004, H + 0.004, T, STONE);
            trim(p, m, L + 0.004);
            if (L > 1.5)
              for (const y of [1.6, 2.7, 3.8]) bx(p, m, y, 0.02, L + 0.01, 0.05, T + 0.01, 0xbfb299, 'ledge');
          },
          { level: 0, kind: 'piece', solid: true, support: true },
        );
      }
      a = u + w / 2;
      last = id;
      if (id === 'end') break;
      if (id === 'door') {
        door(K, W, bx, u, w);
        continue;
      }
      piece(
        'wall.' + W.name + '.' + id,
        'City Hall window',
        lay(u, H / 2, w, H),
        (p) => {
          p.window = true;
          const mid = (lo + hi) / 2,
            h = hi - lo;
          bx(p, u, lo / 2, 0, w, lo, T, STONE);
          bx(p, u, (hi + H) / 2, 0, w, H - hi, T, STONE);
          if (lo > 0.7) bx(p, u, 0.35, 0.03, w, 0.7, T + 0.06, PALE, 'ledge');
          bx(p, u, H - 0.02, 0.05, w, 0.36, T + 0.14, PALE, 'ledge');
          if (full) bx(p, u, mid, -0.02, w, h, 0.03, 0xeaf6f6, 'glass');
          else bx(p, u, mid, 0, w, h, 1, 0xffffff, 'salon', 'pane');
          bx(p, u, lo - 0.06, 0.12, w + 0.3, 0.14, 0.36, PALE, 'ledge');
          bx(p, u, hi + 0.14, 0.1, w + 0.3, 0.28, 0.34, PALE, 'ledge');
          bx(p, u, hi + 0.16, 0.16, 0.34, 0.42, 0.34, PALE, 'ledge');
          for (const k of [-1, 1]) bx(p, u + k * (w / 2 + 0.08), mid, 0.08, 0.18, h, 0.3, PALE, 'ledge');
          const n = p.entries.length;
          bx(p, u, mid, 0, 0.06, h, 0.08, DARK, 'metal');
          for (let i = 1; i < Math.round(h / 1.1); i++)
            bx(p, u, lo + (i * h) / Math.round(h / 1.1), 0, w, 0.05, 0.08, DARK, 'metal');
          for (const e of p.entries.slice(n)) e.bar = true;
        },
        { level: 0, kind: 'piece', solid: true },
      );
    }
    // The upper storey. Over the hall its windows are real, everywhere else there is only a ceiling behind them.
    const cuts = [W.from, ...W.upper.slice(1).map((u, i) => (u + W.upper[i]) / 2), W.to],
      h = TOP - H;
    W.upper.forEach((u, i) => {
      const x0 = cuts[i],
        x1 = cuts[i + 1],
        m = (x0 + x1) / 2,
        L = x1 - x0,
        w = 1.8,
        lo = H + 0.75,
        hi = TOP - 1,
        mid = (lo + hi) / 2,
        open = full && W.name === 'north' && Math.abs(u) < 6;
      piece(
        'upper.' + W.name + '.' + i,
        'City Hall wall',
        lay(m, H + h / 2, L, h),
        (p) => {
          p.window = open;
          for (const [q, r] of [
            [x0, u - w / 2],
            [u + w / 2, x1],
          ])
            bx(p, (q + r) / 2, H + h / 2, 0, r - q + 0.004, h, T, STONE);
          bx(p, u, (H + lo) / 2, 0, w, lo - H, T, STONE);
          bx(p, u, (hi + TOP) / 2, 0, w, TOP - hi, T, STONE);
          if (open) bx(p, u, mid, -0.02, w, hi - lo, 0.03, 0xeaf6f6, 'glass');
          else {
            bx(p, u, mid, -0.1, w, hi - lo, 0.04, DARK, 'plain');
            bx(p, u, mid, -0.06, w, hi - lo, 1, 0xffffff, 'salon', 'pane');
          }
          const n = p.entries.length;
          bx(p, u, mid, 0, 0.06, hi - lo, 0.08, DARK, 'metal');
          bx(p, u, mid + 0.3, 0, w, 0.05, 0.08, DARK, 'metal');
          if (open) for (const e of p.entries.slice(n)) e.bar = true;
          bx(p, u, lo - 0.05, 0.1, w + 0.24, 0.12, 0.32, PALE, 'ledge');
          bx(p, u, hi + 0.12, 0.09, w + 0.28, 0.24, 0.32, PALE, 'ledge');
          for (const k of [-1, 1]) bx(p, u + k * (w / 2 + 0.08), mid, 0.07, 0.17, hi - lo, 0.28, PALE, 'ledge');
          bx(p, m, TOP - 0.3, 0.14, L + 0.004, 0.22, T + 0.3, PALE, 'ledge');
          bx(p, m, TOP + 0.02, 0.3, L + (i && i < W.upper.length - 1 ? 0.004 : 0.6), 0.24, T + 0.6, PALE, 'ledge');
          for (let k = 0; k < Math.floor(L / 0.7); k++)
            bx(p, x0 + ((k + 0.5) * L) / Math.floor(L / 0.7), TOP - 0.14, 0.38, 0.2, 0.16, 0.26, PALE, 'ledge');
        },
        { solid: true },
      );
    });
  }
}
function door({ E, ch, b, o, put }, W, bx, u, w) {
  const dw = 2.6,
    dh = 3.5,
    z = W.at,
    s = (w - dw) / 2;
  named(
    ch,
    'wall.north.door',
    () => {
      const p = E.part(ch, 'City Hall front door', o.x + u, BASE + H / 2, o.z + z, w, H, T, STONE, {
        b,
        level: 0,
        solid: false,
      });
      E.collider(ch, o.x + u, BASE + (dh + H) / 2, o.z + z, w, H - dh, T, p);
      for (const k of [-1, 1]) {
        E.collider(ch, o.x + u + k * (dw / 2 + s / 2), BASE + dh / 2, o.z + z, s, dh, T, p);
        bx(p, u + k * (dw / 2 + s / 2), H / 2, 0.04, s, H, T + 0.08, PALE, 'ledge');
      }
      bx(p, u, (dh + H) / 2, 0, dw, H - dh, T, STONE);
      bx(p, u, dh + 0.12, 0.12, w + 0.2, 0.24, 0.44, PALE, 'ledge');
      bx(p, u, dh + 0.3, 0.18, w + 0.5, 0.12, 0.6, PALE, 'ledge');
      bx(p, u, H - 0.02, 0.05, w, 0.36, T + 0.14, PALE, 'ledge');
      put(p, 'box', u, 0.012, z - 0.8, 2.4, 0.02, 1.2, 0x3a2420, 'rubber');
      b.doors.push({ side: 'n', x: o.x + u, z: o.z + z });
      E.hangDoor(ch, p, b, false, -1, [o.x + u, BASE, o.z + z], dw, dh, 0x4a2a1c, true);
    },
    'hall',
  );
}
function roofs({ E, ch, piece, put, full }) {
  for (const name in ROOMS) {
    const {
        area: [x0, x1, z0, z1],
        lights,
        high,
      } = ROOMS[name],
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0;
    piece(
      'roof.' + name,
      'City Hall roof',
      [x, TOP + 0.02, z, w, 0.24, d],
      (p) => {
        put(p, 'box', x, TOP - 0.1, z, w, 0.24, d, 0xb9b0a0, 'concrete');
        put(p, 'plane', x, TOP + 0.03, z, w, 1, d, 0xb0a89c, 'gravel');
        if (high) {
          put(p, 'box', x, high - 0.02, z, w, 0.03, d, 0xf6f0e2, 'cosy');
          for (const k of [-1, 1]) {
            put(p, 'box', x + k * (w / 2 - 0.3), high - 0.16, z, 0.6, 0.28, d, PALE, 'plain');
            put(p, 'box', x, high - 0.16, z + k * (d / 2 - 0.3), w, 0.28, 0.6, PALE, 'plain');
          }
        }
      },
      { tops: [[x0, x1, TOP - 0.22, TOP + 0.03, z0, z1]] },
    );
    if (!high)
      piece(
        'ceiling.' + name,
        'Ceiling',
        [x, H + 0.1, z, w, 0.2, d],
        (p) => {
          put(p, 'box', x, H + 0.1, z, w, 0.2, d, 0xd8d0c0, 'concrete');
          if (full) {
            put(p, 'box', x, H - 0.01, z, w, 0.02, d, 0xf6f0e2, 'cosy');
            for (const [u, v] of lights) {
              put(p, 'cyl', u, H - 0.1, v, 1.5, 0.1, 1.5, GOLD, 'metal');
              put(p, 'cyl', u, H - 0.17, v, 1.34, 0.06, 1.34, 0xfff0d4, 'warm');
            }
          }
        },
        { tops: [[x0, x1, H, H + 0.2, z0, z1]] },
      );
  }
  // A low wall round the edge of the roof.
  for (const [id, x, z, w, d] of [
    ['n1', -13.2, -9.05, 7.8, 0.3],
    ['n2', 13.2, -9.05, 7.8, 0.3],
    ['s', 0, 15.05, 34.4, 0.3],
    ['w', -17.05, 3, 0.3, 24],
    ['e', 17.05, 3, 0.3, 24],
  ])
    piece(
      'parapet.' + id,
      'Parapet',
      [x, TOP + 0.5, z, w, 0.8, d],
      (p) => {
        put(p, 'box', x, TOP + 0.48, z, w, 0.72, d, STONE);
        put(p, 'box', x, TOP + 0.88, z, w + 0.12, 0.12, d + 0.12, PALE);
      },
      { solid: true },
    );
}
function portico({ E, ch, o, piece, put }) {
  const { x: X, z0, z1, stairs } = PORCH,
    z = (z0 + z1) / 2,
    h = 7.62;
  [-8, -4.9, -1.95, 1.95, 4.9, 8].forEach((x, i) =>
    piece(
      'column.' + i,
      'Column',
      [x, h / 2, z0 + 0.95, 1.2, h, 1.2],
      (p) => {
        put(p, 'ch_column', x, 0, z0 + 0.95, 1, 1, 1, PALE, 'slabs');
        put(p, 'box', x, 0.09, z0 + 0.95, 1.3, 0.18, 1.3, PALE);
      },
      { solid: true, support: true, level: 0, kind: 'piece' },
    ),
  );
  piece(
    'portico',
    'Portico',
    [0, h + 1.7, z - 0.1, 19.2, 3.6, 4.6],
    (p) => {
      put(p, 'box', 0, h + 0.45, z, 18.6, 0.9, 4.0, STONE);
      put(p, 'box', 0, h + 0.95, z, 19.0, 0.14, 4.4, PALE);
      put(p, 'box', 0, h + 1.12, z - 0.05, 19.6, 0.24, 4.7, PALE);
      for (let i = 0; i < 27; i++) put(p, 'box', -9.1 + i * 0.7, h + 0.93, z0 - 0.12, 0.22, 0.16, 0.2, PALE);
      put(p, 'prism', 0, h + 2.24, z - 0.05, 4.7, 2.0, 19.4, STONE, 'plain', 0, Math.PI / 2);
      put(p, 'prism', 0, h + 2.36, z + 0.1, 4.7, 2.1, 20.0, COPPER, 'plain', 0, Math.PI / 2);
      put(p, 'box', 0, h - 0.03, z, 17.6, 0.05, 3.4, 0xf6f0e2, 'cosy');
      // The seal in the gable: a sun over a street, seen from outside.
      put(p, 'cyl', 0, h + 1.95, z0 - 0.44, 1.35, 0.1, 1.35, GOLD, 'chrome', Math.PI / 2);
      put(p, 'cyl', 0, h + 1.95, z0 - 0.48, 1.12, 0.1, 1.12, 0x24506a, 'plain', Math.PI / 2);
      put(p, 'cyl', 0, h + 2.05, z0 - 0.52, 0.5, 0.08, 0.5, 0xffd27a, 'warm', Math.PI / 2);
      put(p, 'box', 0, h + 1.7, z0 - 0.52, 0.8, 0.07, 0.06, PALE, 'plain');
      E.sign(
        ch,
        'CITY  HALL',
        o.x,
        BASE + h + 0.45,
        o.z + z0 + 0.05 - 0.08,
        9.6,
        0.8,
        '#e9dcc3',
        '#2a1a10',
        Math.PI,
        p,
      );
    },
    { tops: [[-9.4, 9.4, h, h + 1.1, z0, z1]], walls: [[-9.4, 9.4, h + 1.1, h + 2, z0, z1]] },
  );
  for (const k of [-1, 1]) {
    piece(
      'steps.' + (k < 0 ? 'west' : 'east'),
      'Stair wall',
      [k * 8.3, -0.1, z0 - 0.7, 2.2, 1.1, 1.5],
      (p) => {
        put(p, 'box', k * 8.3, -0.18, z0 - 0.7, 2.2, 0.94, 1.5, STONE);
        put(p, 'box', k * 8.3, 0.33, z0 - 0.7, 2.36, 0.12, 1.66, PALE);
        put(p, 'cyl', k * 8.3, 0.48, z0 - 0.7, 0.5, 0.2, 0.5, DARK, 'metal');
        put(p, 'cyl', k * 8.3, 1.2, z0 - 0.7, 0.12, 1.4, 0.12, DARK, 'metal');
        put(p, 'ball', k * 8.3, 2.1, z0 - 0.7, 0.62, 0.62, 0.62, 0xffe6b8, 'warm');
        put(p, 'plane', k * 8.3, -0.56, z0 - 1.6, 7, 1, 7, 0xffc070, 'lightpool');
      },
      { solid: true, level: 0, kind: 'piece' },
    );
    E.addLight(ch, o.x + k * 8.3, BASE + 2, o.z + z0 - 1.1);
    piece(
      'rail.' + (k < 0 ? 'west' : 'east'),
      'Balustrade',
      [k * (X - 0.15), 0.5, z + 0.2, 0.3, 1, 3.4],
      (p) => {
        put(p, 'box', k * (X - 0.15), 0.95, z + 0.2, 0.34, 0.14, 3.4, PALE);
        put(p, 'box', k * (X - 0.15), 0.07, z + 0.2, 0.34, 0.14, 3.4, PALE);
        for (let i = 0; i < 8; i++)
          put(p, 'cyl', k * (X - 0.15), 0.5, z - 1.25 + i * 0.42, 0.17, 0.76, 0.17, PALE, 'slabs');
      },
      { solid: true, level: 0, kind: 'piece' },
    );
  }
  E.addLight(ch, o.x, BASE + 3.9, o.z + z);
  put(null, 'plane', 0, 0.03, z, 18, 1, 6, 0xffbc70, 'lightpool');
}
// Only there while the mayor speaks (address.js).
function lectern({ ch, piece, put }) {
  const z = -13.05,
    p = piece(
      'address.lectern',
      'Lectern',
      [0, 0.65, z, 0.8, 1.3, 0.6],
      (p) => {
        put(p, 'box', 0, 0.55, z, 0.62, 1.1, 0.42, WOOD, 'wood');
        put(p, 'box', 0, 0.04, z, 0.78, 0.08, 0.56, DARK, 'wood');
        put(p, 'box', 0, 1.13, z + 0.02, 0.8, 0.05, 0.56, 0x7a5236, 'wood', -0.22);
        put(p, 'box', 0, 1.17, z + 0.02, 0.34, 0.01, 0.26, 0xfaf6ea, 'plain', -0.22);
        put(p, 'cyl', 0, 0.62, z - 0.215, 0.4, 0.02, 0.4, GOLD, 'chrome', Math.PI / 2);
        for (const k of [-1, 1]) {
          put(p, 'cyl', k * 0.27, 1.27, z - 0.12, 0.018, 0.3, 0.018, DARK, 'metal', 0.25);
          put(p, 'ball', k * 0.27, 1.42, z - 0.08, 0.06, 0.08, 0.06, DARK, 'rubber');
        }
      },
      { level: 0, kind: 'furniture' },
    );
  p.occupied = true;
  ch.podium = { p }; // neither drawn nor solid; put out by Address.lectern()
}
function tower({ E, ch, piece, put }) {
  const { x, z, w, clock, r } = TOWER,
    b = 6.4,
    y0 = TOP + 0.03,
    y1 = 13.2,
    y2 = 18.6,
    y3 = 22;
  piece(
    'tower.base',
    'Clock tower',
    [x, (y0 + y1) / 2, z, b, y1 - y0, b],
    (p) => {
      put(p, 'box', x, (y0 + y1) / 2, z, b, y1 - y0, b, STONE);
      put(p, 'box', x, y1 - 0.1, z, b + 0.5, 0.3, b + 0.5, PALE);
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          put(p, 'box', x + s * (b / 2 - 0.3), (y0 + y1) / 2, z + k * (b / 2 - 0.3), 0.8, y1 - y0, 0.8, PALE);
    },
    { solid: true, tops: [[x - b / 2, x + b / 2, y1 - 0.3, y1 + 0.05, z - b / 2, z + b / 2]] },
  );
  piece(
    'tower.shaft',
    'Clock tower',
    [x, (y1 + y2) / 2, z, w, y2 - y1, w],
    (p) => {
      put(p, 'box', x, (y1 + y2) / 2, z, w, y2 - y1, w, STONE);
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          put(p, 'box', x + s * (w / 2 - 0.25), (y1 + y2) / 2, z + k * (w / 2 - 0.25), 0.7, y2 - y1, 0.7, PALE);
      put(p, 'box', x, y2 - 0.12, z, w + 0.7, 0.34, w + 0.7, PALE);
      put(p, 'box', x, y2 + 0.1, z, w + 1, 0.14, w + 1, PALE);
      ch.clock = [];
      for (let q = 0; q < 4; q++) {
        const a = (q * Math.PI) / 2,
          sx = Math.sin(a),
          cz = Math.cos(a),
          at = (u, v, off) => [x + sx * (w / 2 + off) + cz * u, clock + v, z + cz * (w / 2 + off) - sx * u];
        put(
          p,
          'cyl',
          ...at(0, 0, 0.04),
          2 * r + 0.36,
          0.14,
          2 * r + 0.36,
          GOLD,
          'chrome',
          (Math.PI / 2) * cz,
          0,
          (-Math.PI / 2) * sx,
        );
        put(
          p,
          'cyl',
          ...at(0, 0, 0.09),
          2 * r,
          0.14,
          2 * r,
          0xfff3d6,
          'warm',
          (Math.PI / 2) * cz,
          0,
          (-Math.PI / 2) * sx,
        );
        for (let i = 0; i < 12; i++) {
          const t = (i * Math.PI) / 6,
            l = i % 3 ? 0.22 : 0.4;
          put(
            p,
            'box',
            ...at(Math.sin(t) * (r - 0.28), Math.cos(t) * (r - 0.28), 0.17),
            0.09,
            l,
            0.03,
            DARK,
            'plain',
            0,
            a,
            -t,
          );
        }
        // The hands turn (Clock). They are doors only in name, so that they get a small batch of their own.
        for (const [len, wide, hour] of [
          [r * 0.58, 0.17, true],
          [r * 0.86, 0.11, false],
        ])
          ch.clock.push({
            e: put(p, 'door', ...at(0, 0, 0.2), wide, len, 0.04, DARK, 'metal', 0, a),
            c: at(0, 0, hour ? 0.2 : 0.24),
            a,
            len,
            wide,
            hour,
          });
        put(p, 'ball', ...at(0, 0, 0.22), 0.22, 0.22, 0.22, GOLD, 'chrome');
      }
    },
    { solid: true },
  );
  piece(
    'tower.belfry',
    'Belfry',
    [x, (y2 + y3) / 2, z, w, y3 - y2, w],
    (p) => {
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          put(p, 'box', x + s * (w / 2 - 0.45), (y2 + y3) / 2, z + k * (w / 2 - 0.45), 0.8, y3 - y2, 0.8, PALE);
      for (const k of [-1, 1]) {
        put(p, 'box', x + k * (w / 2 - 0.45), y2 + 0.55, z, 0.2, 0.7, w - 1.6, PALE);
        put(p, 'box', x, y2 + 0.55, z + k * (w / 2 - 0.45), w - 1.6, 0.7, 0.2, PALE);
      }
      put(p, 'box', x, y3 - 0.15, z, w + 0.2, 0.5, w + 0.2, STONE);
      put(p, 'box', x, y3 + 0.12, z, w + 0.8, 0.2, w + 0.8, PALE);
      put(p, 'ch_bell', x, y2 + 1.0, z, 1.25, 1.25, 1.25, GOLD, 'chrome');
      put(p, 'box', x, y2 + 2.4, z, 0.2, 0.3, w - 1, WOOD, 'wood');
    },
    { solid: true },
  );
  piece(
    'tower.dome',
    'Dome',
    [x, y3 + 2.6, z, 5.6, 5, 5.6],
    (p) => {
      put(p, 'ch_dome', x, y3 + 0.2, z, 1, 1, 1, COPPER, 'plain');
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        put(
          p,
          'box',
          x + Math.cos(a) * 2.22,
          y3 + 1.25,
          z + Math.sin(a) * 2.22,
          0.1,
          1.5,
          0.1,
          0x5c8f7e,
          'plain',
          Math.sin(a) * -0.24,
          0,
          Math.cos(a) * 0.24,
        );
      }
      put(p, 'cyl', x, y3 + 5.2, z, 0.1, 1.4, 0.1, GOLD, 'chrome');
      put(p, 'ball', x, y3 + 5.9, z, 0.4, 0.4, 0.4, GOLD, 'chrome');
    },
    { solid: true, kind: 'landmark' },
  );
}
function flags({ piece, put }) {
  for (const k of [-1, 1]) {
    const x = k * 12.6,
      z = -14.6;
    piece(
      'flagpole.' + (k < 0 ? 'west' : 'east'),
      'Flagpole',
      [x, 3.9, z, 0.3, 9, 0.3],
      (p) => {
        put(p, 'box', x, -0.45, z, 1.1, 0.3, 1.1, PALE);
        put(p, 'cyl', x, 3.9, z, 0.12, 8.9, 0.12, 0xd8dadb, 'chrome');
        put(p, 'ball', x, 8.42, z, 0.26, 0.26, 0.26, GOLD, 'chrome');
        // Three stripes in five folds.
        for (let i = 0; i < 5; i++)
          for (const [j, c] of [PLUM, 0xe6b84c, TEAL].entries())
            put(
              p,
              'box',
              x + 0.27 + i * 0.44,
              7.75 - j * 0.46 - i * 0.03,
              z + Math.sin(i * 1.5) * 0.09,
              0.47,
              0.46,
              0.025,
              c,
              'fabric',
              0,
              Math.cos(i * 1.5) * -0.3,
            );
        put(p, 'cyl', x + 1.15, 7.25, z, 0.42, 0.09, 0.42, 0xf6efe0, 'plain', Math.PI / 2);
      },
      { solid: true, level: 0, kind: 'prop' },
    );
  }
}
function inside(K) {
  const { E, ch, b, o, put, piece } = K,
    WALL = {
      hall: 0xf3ead8,
      council: 0xdfe3d2,
      permits: 0xefe6d2,
      mayor: 0xe9d6bd,
      staff: 0xeee6d6,
      records: 0xd8d2c4,
    };
  for (const name in ROOMS) {
    const {
        area: [x0, x1, z0, z1],
        floor: [mat, c],
        lights,
      } = ROOMS[name],
      x = (x0 + x1) / 2,
      z = (z0 + z1) / 2;
    put(null, 'plane', x, 0.014, z, x1 - x0, 1, z1 - z0, c, mat);
    for (const [u, v] of lights) E.addLight(ch, o.x + u, BASE + 4, o.z + v, b);
    for (const k of [-1, 1])
      put(null, 'plane', x + (k * (x1 - x0)) / 4, 0.05, z, (x1 - x0) * 0.75, 1, (z1 - z0) * 1.3, 0xffb868, 'lightpool');
  }
  // Hall floor: a dark border, and the carpet to the mayor's door, which goes round the desk.
  for (const k of [-1, 1]) {
    put(null, 'plane', k * 6.2, 0.018, -2, 0.3, 1, 12.7, 0x6d5a48, 'marble');
    put(null, 'plane', 0, 0.018, -2 + k * 6.2, 12.7, 1, 0.3, 0x6d5a48, 'marble');
    put(null, 'plane', k * 3.1, 0.022, 1, 1.5, 1, 6.2, RED, 'carpet');
  }
  for (const [u, v, w, d] of [
    [0, -7.4, 2.6, 2.6],
    [0, -1.8, 7.7, 1.2],
    [0, 4.1, 7.7, 1.4],
  ])
    put(null, 'plane', u, 0.022, v, w, 1, d, RED, 'carpet');
  for (const P of PARTITIONS) {
    const { name, along, at, from, to, high, doors } = P,
      X = along === 'x';
    const wall = (id, label, a, c, lo, hi, hang) =>
      named(
        ch,
        'partition.' + name + '.' + id,
        () => {
          const m = (a + c) / 2,
            L = c - a,
            x = o.x + (X ? m : at),
            z = o.z + (X ? at : m),
            p = E.part(ch, label, x, BASE + (lo + hi) / 2, z, X ? L : 0.2, hi - lo, X ? 0.2 : L, CREAM, {
              b,
              level: 0,
              kind: 'furniture',
            });
          const bx = (du, v, w, h, t, c, mat) =>
            E.box(ch, x + (X ? du : 0), BASE + v, z + (X ? 0 : du), X ? w : t, h, X ? t : w, c, p, mat);
          bx(0, (lo + hi) / 2, L, hi - lo, 0.2, WALL.hall, 'cosy');
          if (lo) {
            for (const k of [-1, 1]) bx(k * (L / 2 - 0.06), lo / 2, 0.14, lo, 0.34, WOOD, 'wood');
            bx(0, lo + 0.06, L + 0.2, 0.18, 0.36, WOOD, 'wood');
            bx(0, lo + 0.2, L + 0.36, 0.08, 0.44, 0x7a5236, 'wood');
            if (hang !== undefined) E.hangDoor(ch, p, b, !X, 1, [x, BASE, z], L - 0.28, lo - 0.04, hang, true);
          } else {
            bx(0, 0.55, L, 1.1, 0.24, 0x7a5236, 'wood');
            bx(0, 1.13, L, 0.07, 0.29, WOOD, 'wood');
            bx(0, 0.09, L, 0.18, 0.28, DARK, 'wood');
          }
          if (high > H) {
            bx(0, H - 0.1, L, 0.22, 0.34, PALE, 'plain');
            bx(0, high - 0.3, L, 0.3, 0.4, PALE, 'plain');
          } else bx(0, high - 0.12, L, 0.2, 0.3, PALE, 'plain');
        },
        'hall',
      );
    let a = from,
      last = 'start';
    for (const [id, c, w, h, hang] of doors) {
      wall('after-' + last, 'Interior wall', a, c - w / 2, 0, high);
      wall('over-' + id, 'Doorway', c - w / 2, c + w / 2, h, high, hang);
      a = c + w / 2;
      last = id;
    }
    wall('after-' + last, 'Interior wall', a, to, 0, high);
  }
  // Panelling on the inside of the outer walls, below the windows.
  for (const W of WALLS) {
    const X = W.along === 'x';
    let a = W.from + 0.2;
    for (const [id, u, w, lo] of [...W.openings, ['end', W.to - 0.2, 0, 0]]) {
      const stop = id === 'end' ? u : lo > 1.1 ? null : u - w / 2;
      if (stop === null) continue;
      const m = (a + stop) / 2,
        L = stop - a;
      if (L > 0.05) {
        const at = W.at - W.out * (T / 2 + 0.03);
        put(null, 'box', X ? m : at, 0.55, X ? at : m, X ? L : 0.06, 1.1, X ? 0.06 : L, 0x7a5236, 'wood');
        put(null, 'box', X ? m : at, 1.13, X ? at : m, X ? L : 0.12, 0.07, X ? 0.12 : L, WOOD, 'wood');
      }
      a = u + w / 2;
    }
  }
  // Columns and the chandelier in the hall.
  for (const k of [-1, 1])
    for (const [i, z] of [-6, -1.6, 2.8].entries())
      if (i !== 1 || k)
        piece(
          'hall.column.' + (k < 0 ? 'w' : 'e') + i,
          'Column',
          [k * 5, 4.5, z, 0.8, 9, 0.8],
          (p) => {
            put(p, 'cyl', k * 5, 4.4, z, 0.62, 8.2, 0.62, 0xd8c4a4, 'marble');
            put(p, 'box', k * 5, 0.2, z, 0.86, 0.4, 0.86, PALE);
            put(p, 'cyl', k * 5, 0.46, z, 0.76, 0.12, 0.76, GOLD, 'chrome');
            put(p, 'box', k * 5, 8.62, z, 0.9, 0.3, 0.9, PALE);
            put(p, 'cyl', k * 5, 8.38, z, 0.76, 0.12, 0.76, GOLD, 'chrome');
          },
          { solid: true, level: 0, kind: 'furniture' },
        );
  piece(
    'hall.chandelier',
    'Chandelier',
    [0, 6.4, -2, 3.2, 1, 3.2],
    (p) => {
      put(p, 'cyl', 0, 7.9, -2, 0.05, 2.2, 0.05, GOLD, 'chrome');
      for (const [r, y] of [
        [1.55, 6.2],
        [1.0, 6.7],
      ]) {
        put(p, 'ch_ring', 0, y, -2, r, 1.6, r, GOLD, 'chrome');
        const n = Math.round(r * 9);
        for (let i = 0; i < n; i++) {
          const a = (i * 2 * Math.PI) / n;
          put(
            p,
            'cyl',
            Math.cos(a) * r * 0.965,
            y + 0.24,
            -2 + Math.sin(a) * r * 0.965,
            0.07,
            0.26,
            0.07,
            0xffe6b8,
            'warm',
          );
        }
      }
      for (let i = 0; i < 3; i++) put(p, 'box', 0, 6.75, -2, 3, 0.03, 0.03, GOLD, 'chrome', 0, (i * Math.PI) / 3);
    },
    { level: 0, kind: 'furniture' },
  );
  // Signs belong to the piece they hang on, and go when it goes.
  const rail = piece(
    'permits.rail',
    'Hanging signs',
    [14.2, 4, -2.5, 0.2, 2.4, 9.4],
    (p) => {
      for (const z of [-7.1, -4, -0.9, 2.2])
        for (const k of [-1, 1]) put(p, 'cyl', 14.06, 4.25, z + k * 1.1, 0.03, 1.9, 0.03, DARK, 'metal');
      for (const k of [-1, 1]) put(p, 'cyl', 14.26, 4.9, -2.5 + k * 1.5, 0.03, 0.65, 0.03, DARK, 'metal');
    },
    { level: 0, kind: 'furniture' },
  );
  const S = (on, t, x, y, z, w, h, rot, bg = '#4a2a1c', fg = '#f3dca4') =>
    E.sign(
      ch,
      t,
      o.x + x,
      BASE + y,
      o.z + z,
      w,
      h,
      bg,
      fg,
      rot,
      typeof on === 'string' ? ch.parts.find((p) => p.id === ch.key + ':hall/' + on + '#0') : on,
    );
  S(
    'partition.hall-back.over-mayor',
    'THE MAYOR · PLEASE KNOCK, IF THAT IS WHAT ONE DOES',
    0,
    3.55,
    4.84,
    3.8,
    0.44,
    N,
  );
  S('partition.hall-west.over-council', 'COUNCIL CHAMBER', -6.84, 3.85, -2, 2.9, 0.44, E90);
  S('partition.hall-east.over-permits', 'PERMITS', 6.84, 3.85, -2, 2.2, 0.44, W90);
  S('partition.permits-back.over-records', 'RECORDS · STAFF ONLY', 11, 3.1, 4.86, 2.2, 0.36, N, '#6a1f1c', '#fff0d6');
  S(rail, 'NOW SERVING: 7¾', 14.0, 4.3, -2.5, 3.6, 0.6, W90, '#101614', '#ff9a4a');
  [
    ['FORMS', -7.1],
    ['FORMS ABOUT FORMS', -4],
    ['LOST LIMBS', -0.9],
    ['COMPLAINTS (PRAISE ONLY)', 2.2],
  ].forEach(([t, z]) => S(rail, t, 14, 3.1, z, 2.5, 0.42, W90, '#2f5a4a', '#f6efe0'));
  S(
    'wall.west.pier-council3',
    'TODAY’S MOTION: ARE TUESDAYS NECESSARY?',
    -16.72,
    3.6,
    -2,
    6.4,
    0.8,
    E90,
    '#23403a',
    '#f3dca4',
  );
  S('partition.council-back.over-staff', 'OFFICE OF NORMAL BEHAVIOUR', -12, 3.1, 5.14, 3, 0.4, 0);
  S('wall.west.pier-council4', 'ANYTHING UNUSUAL IS NORMAL', -16.76, 3.2, 7.4, 3, 0.4, E90, '#f3ead8', '#5a3a26');
}
// Built when the player comes near, like the rooms of any other building. Returns the places where people can be.
function furnishHall({ E, ch, b, o }) {
  const spots = [],
    spot = (x, z, yaw, act, { h = 0, from = [x, z], staff = false, role, council, guard } = {}) => ({
      x: o.x + x,
      y: BASE,
      z: o.z + z,
      ax: o.x + from[0],
      az: o.z + from[1],
      yaw,
      act,
      h,
      staff: staff || !!guard,
      role: guard ? 'Warden' : role,
      kid: false,
      b,
      f: 0,
      p: null,
      used: null,
      ...(council && { when: inSession }),
      ...(guard && { guard: true }),
    });
  for (const [name, kind, x, z, k, opt = {}, who = {}] of FURNITURE)
    named(
      ch,
      name,
      () => {
        if (!OWN[kind]) {
          const own = [];
          placeItem(E, ch, b, kind, x - PLAN.x, z - PLAN.z, k, {
            y: BASE,
            level: 0,
            r: E.rand(seedOf(name)),
            spots: own,
            o: opt,
          });
          for (const s of own) {
            if (who.role) {
              s.staff = true;
              s.role = who.role;
            }
            if (who.council) s.when = inSession;
            if (!inside2(s, o)) continue;
            spots.push(s);
          }
          return;
        }
        const [label, w, h, d, build] = OWN[kind],
          odd = k % 2,
          a = (k * Math.PI) / 2,
          co = Math.round(Math.cos(a)),
          si = Math.round(Math.sin(a)),
          p = E.part(ch, label, o.x + x, BASE + h / 2, o.z + z, odd ? d : w, h, odd ? w : d, STONE, {
            b,
            level: 0,
            kind: 'furniture',
          });
        build((g, dx, y, dz, sx, sy, sz, c, m, rx = 0, ry = 0, rz = 0) =>
          E.shape(
            ch,
            o.x + x + dx * co + dz * si,
            BASE + y,
            o.z + z - dx * si + dz * co,
            sx,
            sy,
            sz,
            c,
            g,
            m,
            p,
            rx,
            ry + a,
            rz,
          ),
        );
      },
      'hall',
    );
  for (const [x, z, yaw, act, q] of SPOTS) spots.push(spot(x, z, yaw, act, q));
  return spots;
}
// Some items can be used from behind, which here may be inside a wall.
const inside2 = (s, o) =>
  Object.values(ROOMS).some(
    ({ area: [a, b, c, d] }) =>
      s.ax - o.x > a + 0.3 && s.ax - o.x < b - 0.3 && s.az - o.z > c + 0.3 && s.az - o.z < d - 0.3,
  );

// ---------- The clock ----------
// How far the hands have turned at an hour of the day, clockwise from the top: [hour hand, minute hand].
export const handsAt = (h) => [((h % 12) / 12) * Math.PI * 2, (h % 1) * Math.PI * 2];
export class Clock {
  constructor(E) {
    this.E = E;
    this.wait = 0;
  }
  update(dt, hour) {
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.2;
    const ch = this.E.chunks.get(HALL.key);
    if (!ch?.clock) return;
    const t = handsAt(hour);
    for (const { e, c, a, len, wide, hour: h } of ch.clock) {
      const q = -t[h ? 0 : 1],
        s = Math.sin(q),
        k = Math.cos(q),
        A = Math.cos(a),
        B = Math.sin(a),
        up = len * 0.4; // turned in the plane of the face, about a point near one end
      e.matrix.set(
        A * k * wide,
        -A * s * len,
        B * 0.04,
        ch.l.x + c[0] - A * s * up,
        s * wide,
        k * len,
        0,
        BASE + c[1] + k * up,
        -B * k * wide,
        B * s * len,
        A * 0.04,
        ch.l.z + c[2] + B * s * up,
        0,
        0,
        0,
        1,
      );
      this.E.place(e);
    }
  }
}
