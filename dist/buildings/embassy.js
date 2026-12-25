// The Embassy: the player's hub. One hand-made building on top of its own hill (estate.js), south of the city.
// Nothing here depends on the world seed, so it is the same in every world. To change it, edit the tables below.
// Positions are metres from the middle of the hill: x is east, z is south, and the front door faces north to the city. Heights (y) start at the floor.
// Seen from the driveway east is on the left: from left to right the east wing under its two stone shells, the glass rotunda, the mast tower,
// the canopy over the front door, the west pavilions and the landing pad.
// Every entry has a name, and saved damage is filed under that name. Add, move and reorder entries freely, but do not rename or reuse names.
import { placeItem } from './purposes.js';
import { buildSafe } from '../player/heist.js';
import { HEART, HILL, COURT } from '../world/estate.js';
import { CELL, LIFT } from '../world/ground.js';
import { globe, swoop, ribbon, turned, disc, ringFlat, outline, oculus, ship, greatTree } from '../world/forms.js';

export const BLOCK = { ...HEART, key: HEART.ix + ',' + HEART.iz };
const BASE = HILL + 0.75,
  WALL = 4.6,
  T = 0.34,
  PLAN = { x: 5.75, w: 48.5, d: 18 }; // height of the floor above the city; the rooms' outer walls
const STONE = 0xf1dfc2,
  PALE = 0xfdf0da,
  CREAM = 0xf4efe2,
  NAVY = 0x1f3354,
  GOLD = 0xc9a44e,
  BRONZE = 0x3a3027,
  LEAVES = [0x3f5f2c, 0x55752f, 0x6d8a3c, 0x35502a],
  RED = [0x8c1f3c, 0xa62a48, 0x74203a, 0xb4405a];
// Where the player starts: at the back of the entrance hall, facing the front door.
export const ENTRANCE = { x: -4.5, z: 1.6, yaw: 0 };

// ---------- Plan ----------
// Stone outer walls. x: runs east to west at z = at. z: runs north to south at x = at. Openings: [name, centre, width, sill, head]. The north side is glass (GLAZING).
const WALLS = [
  {
    name: 'south',
    along: 'x',
    at: 9,
    out: 1,
    from: -18.5,
    to: 30,
    openings: [
      ['bath', -15.5, 1.4, 2.1, 3.3],
      ['atrium1', 2.6, 3.4, 0.12, 4.2],
      ['atrium2', 8, 5, 0.12, 4.2],
      ['atrium3', 13.4, 3.4, 0.12, 4.2],
      ['garden', 22.4, 4.4, 0.5, 4],
    ],
  },
  {
    name: 'west',
    along: 'z',
    at: -18.5,
    out: -1,
    from: -9,
    to: 9,
    openings: [
      ['office1', -6.6, 1.8, 0.9, 3.5],
      ['office2', -2.4, 1.8, 0.9, 3.5],
      ['bed', 3, 1.8, 1.3, 3.5],
    ],
  },
  { name: 'east', along: 'z', at: 30, out: 1, from: -9, to: 9, openings: [] },
];
// Glass fronts on the north side, in bays about 2 m wide. bulge: how far the middle of the front stands out.
const DOOR = { x: -4.5, w: 2.4, h: 3 };
const GLAZING = [
  { name: 'office', from: -18.5, to: -9, n: 5 },
  { name: 'hall-west', from: -9, to: DOOR.x - 1.55, n: 1 },
  { name: 'hall-east', from: DOOR.x + 1.55, to: 0, n: 1 },
  { name: 'atrium', from: 0, to: 16, n: 8 },
  { name: 'briefing', from: 16, to: 30, n: 7, bulge: 2 },
];
// Inner walls. x: runs east to west at z = at. z: runs north to south at x = at. Doorways: [name, centre, width].
const PARTITIONS = [
  {
    name: 'hall-west',
    along: 'z',
    at: -9,
    from: -9,
    to: 9,
    doors: [
      ['office', -4.5],
      ['quarters', 1.7],
    ],
  },
  { name: 'hall-back', along: 'x', at: 3.5, from: -9, to: 0, doors: [['operations', -4.5]] },
  { name: 'office-back', along: 'x', at: 0, from: -18.5, to: -9, doors: [] },
  { name: 'bath-wall', along: 'x', at: 5.6, from: -18.5, to: -9, doors: [['bath', -10.7]] },
  { name: 'atrium-west', along: 'z', at: 0, from: -9, to: 9, doors: [['atrium', -2.6, 6.4]] },
  {
    name: 'atrium-east',
    along: 'z',
    at: 16,
    from: -9,
    to: 9,
    doors: [
      ['briefing', -4.5, 2.6],
      ['lounge', 3.6, 2.6],
    ],
  },
  { name: 'briefing-back', along: 'x', at: 0, from: 16, to: 30, doors: [] },
];
// Rooms: area [x from, x to, z from, z to], floor material and colour, ceiling lights as [x, z].
const ROOMS = [
  {
    name: 'hall',
    area: [-9, 0, -9, 3.5],
    floor: ['marble', 0xe9e4d6],
    lights: [
      [-4.5, -6],
      [-4.5, -2],
      [-4.5, 1.8],
    ],
  },
  {
    name: 'office',
    area: [-18.5, -9, -9, 0],
    floor: ['planks', 0x9d7148],
    lights: [
      [-15.5, -4.5],
      [-11.5, -4.5],
    ],
  },
  { name: 'quarters', area: [-18.5, -9, 0, 5.6], floor: ['planks', 0xc9a478], lights: [[-13.9, 2.9]] },
  { name: 'bathroom', area: [-18.5, -9, 5.6, 9], floor: ['tiles', 0xf2f4f2], lights: [[-13.9, 7.3]] },
  { name: 'operations', area: [-9, 0, 3.5, 9], floor: ['rubber', 0x4b5257], lights: [[-4.5, 6.2]] },
  { name: 'atrium', area: [0, 16, -9, 9], floor: ['marble', 0xe9e4d6], lights: [] },
  {
    name: 'briefing',
    area: [16, 30, -9, 0],
    floor: ['carpet', 0x4a5a72],
    lights: [
      [19, -4.5],
      [23, -4.5],
      [27, -4.5],
    ],
  },
  {
    name: 'lounge',
    area: [16, 30, 0, 9],
    floor: ['planks', 0xc9a478],
    lights: [
      [18.4, 5],
      [23, 4.4],
      [27.4, 4.4],
    ],
  },
];
// Furniture: [name, item, x, z, quarter turns, options], measured from its room's own origin (SHIFT). Items come from ITEMS in purposes.js, or from OWN below.
// Turns say which way the front points: 0 south, 1 east, 2 north, 3 west.
const SHIFT = {
  hall: -4.5,
  office: -4.5,
  operations: -4.5,
  quarters: -4.5,
  bath: -4.5,
  briefing: 11.5,
  lounge: 11.5,
  atrium: 8,
};
const FURNITURE = [
  ['hall.runner', 'runner', 0, -3.1, 0],
  ['hall.sofa-west', 'sofa', -3.92, -1.4, 1, { c: NAVY }],
  ['hall.sofa-east', 'sofa', 3.92, 2.3, 3, { c: NAVY }],
  ['hall.art-west', 'painting', -4.36, -1.4, 1],
  ['hall.art-east', 'painting', 4.36, 2.3, 3],
  ['hall.plant-west', 'plant', -3.9, -8.1, 0],
  ['hall.plant-east', 'plant', 3.9, -8.1, 0],
  ['hall.lamp-west', 'lampstand', -4.05, -3, 0],
  ['hall.lamp-east', 'lampstand', 4.05, 0.95, 0],
  ['office.rug', 'rug', -9.7, -4.5, 1],
  ['office.desk', 'desk', -11.5, -4.5, 3, { c: 0x6b4a32 }],
  ['office.chair1', 'armchair', -8.5, -5.6, 3, { c: NAVY }],
  ['office.chair2', 'armchair', -8.5, -3.4, 3, { c: NAVY }],
  ['office.books1', 'bookshelf', -12.2, -0.29, 2, { c: 0x6b4a32 }],
  ['office.books2', 'bookshelf', -10.5, -0.29, 2, { c: 0x6b4a32 }],
  ['office.books3', 'bookshelf', -8.8, -0.29, 2, { c: 0x6b4a32 }],
  ['office.oddbook', 'oddbook', -8.28, -0.4, 0],
  ['office.lamp', 'lampstand', -13.5, -0.5, 0],
  ['office.plant', 'plant', -13.4, -8.4, 0],
  ['office.art', 'painting', -13.77, -4.5, 1],
  ['office.flag', 'deskflag', -13.2, -6.0, 0],
  // Named for the room it used to stand in, because saved damage depends on the name.
  ['operations.city', 'citymodel', -7.2, -7.7, 0],
  ['quarters.bed', 'bed', -12.7, 3, 1, { c: NAVY }],
  ['quarters.nightstand', 'nightstand', -13.55, 1.75, 1],
  ['quarters.wardrobe', 'wardrobe', -10.2, 0.41, 0],
  ['quarters.dresser', 'dresser', -8.2, 0.34, 0],
  ['quarters.rug', 'rug', -9.4, 3, 0],
  ['quarters.chair', 'armchair', -5.2, 4.3, 3],
  ['quarters.plant', 'plant', -13.4, 5.1, 0],
  ['bath.tub', 'bathtub', -12.6, 8.42, 2],
  ['bath.toilet', 'toilet', -10.7, 8.46, 2],
  ['bath.basin', 'basin', -9.4, 8.56, 2],
  ['bath.washer', 'washer', -10.4, 6.06, 0],
  ['briefing.table', 'meeting', 10.2, -4.5, 0],
  ['briefing.board', 'whiteboard', 9.2, -0.17, 2],
  ['briefing.screen', 'tv', 18.08, -4.5, 3],
  ['briefing.earth', 'hologram', 15.6, -5.6, 0],
  ['briefing.books', 'bookshelf', 12.6, -0.29, 2],
  ['briefing.cooler', 'cooler', 5, -0.4, 2],
  ['briefing.plant', 'plant', 17.9, -8.4, 0],
  ['lounge.kitchen', 'kitchen', 11.9, 0.43, 0],
  ['lounge.fridge', 'fridge', 9.7, 0.46, 0],
  ['lounge.dining', 'dining', 11.2, 4.4, 0],
  ['lounge.rug', 'rug', 6.6, 7, 0],
  ['lounge.sofa', 'sofa', 6.6, 5.3, 0],
  ['lounge.coffee', 'coffee', 6.6, 6.8, 0],
  ['lounge.tv', 'tv', 6.6, 8.6, 2],
  ['lounge.plant', 'plant', 17.8, 8.3, 0],
  ['atrium.sofa1', 'sofa', -6.2, 6.6, 1, { c: 0x2f5a4a }],
  ['atrium.sofa2', 'sofa', 6.2, -6.6, 3, { c: 0x2f5a4a }],
  ['atrium.plant1', 'plant', -7.1, -8, 0],
  ['atrium.plant2', 'plant', 7.1, 8, 0],
  ['operations.lockers', 'lockers', -4.15, 6.3, 1],
  ['operations.bench', 'workbench', 4, 6.3, 3],
  ['operations.vault', 'safe', 0, 8.5, 0],
  // The weapons room: guns on the wall, and the crate where the player restocks charges.
  ['operations.rack', 'weaponrack', -2.95, 8.62, 0],
  ['operations.charges', 'charges', 2.95, 8.42, 0],
];
// Things only the embassy has. They do not turn: these face north, into the room. [label, width, height, depth, solid, build]. S draws a shape relative to the middle of the piece at floor level.
const OWN = {
  runner: [
    'Hall carpet',
    2.3,
    0.02,
    10,
    false,
    (S) => {
      S('box', 0, 0.022, 0, 2.3, 0.02, 10, GOLD, 'carpet');
      S('box', 0, 0.027, 0, 2.06, 0.02, 9.76, NAVY, 'carpet');
    },
  ],
  weaponrack: [
    'Weapon rack',
    2.4,
    2.3,
    0.36,
    true,
    (S) => {
      S('box', 0, 1.15, 0.15, 2.4, 2.3, 0.05, 0x8b7355, 'planks');
      S('box', 0, 0.3, 0, 2.4, 0.6, 0.34, 0x66757a, 'paint');
      S('box', 0, 0.615, 0, 2.4, 0.03, 0.36, 0x15191c, 'rubber');
      for (const x of [-0.6, 0, 0.6]) S('box', x, 0.3, -0.172, 0.02, 0.54, 0.01, 0x15191c, 'plain');
      for (let i = 0; i < 8; i++) {
        const x = -0.9 + (i % 4) * 0.6,
          y = i < 4 ? 1.75 : 1.2;
        S('box', x, y, 0.06, 0.3, 0.055, 0.04, 0x14171a, 'metal');
        S('box', x + 0.11, y - 0.075, 0.06, 0.055, 0.13, 0.036, 0x24292c, 'rubber');
        S('box', x, y - 0.13, 0.11, 0.44, 0.02, 0.05, GOLD, 'chrome');
      }
      S('box', 0, 2.12, 0.08, 2.2, 0.05, 0.06, 0xffe1ae, 'warm');
    },
  ],
  charges: [
    'Charge crate',
    1.8,
    1.0,
    0.7,
    true,
    (S) => {
      S('box', 0, 0.4, 0, 1.8, 0.8, 0.7, 0x4f5a3a, 'planks');
      for (const x of [-0.86, 0.86]) S('box', x, 0.4, 0, 0.08, 0.84, 0.74, 0x2c3338, 'metal');
      S('box', 0, 0.4, -0.356, 0.9, 0.26, 0.01, 0xe0a81e, 'plain');
      for (const x of [-0.3, 0, 0.3]) S('box', x, 0.4, -0.363, 0.1, 0.26, 0.01, 0x15171a, 'plain');
      for (let i = 0; i < 4; i++) {
        const x = -0.6 + i * 0.4;
        S('box', x, 0.83, 0, 0.3, 0.06, 0.4, 0x1b1f21, 'rubber');
        for (const k of [-1, 0, 1]) S('cyl', x + k * 0.085, 0.89, 0, 0.08, 0.32, 0.08, 0xb8402c, 'fabric', Math.PI / 2);
        S('ball', x, 0.95, 0, 0.035, 0.035, 0.035, 0xff2a18, 'neon');
      }
    },
  ],
  // The player's money. heist.js builds it, because its door moves.
  safe: ['Your safe', 2.8, 2.6, 0.6, true, () => {}],
  // One book that does not match the others. Pulling it wakes the lift.
  oddbook: [
    'A gardening book',
    0.1,
    0.3,
    0.3,
    false,
    (S) => {
      S('box', 0, 1.47, -0.06, 0.075, 0.29, 0.26, 0xc2381f, 'paint');
      S('box', 0, 1.55, -0.193, 0.078, 0.05, 0.006, 0xf0c860, 'chrome');
      S('box', 0, 1.38, -0.193, 0.078, 0.02, 0.006, 0xf0c860, 'chrome');
    },
  ],
  deskflag: [
    'Standing flag',
    0.5,
    2.3,
    0.5,
    true,
    (S) => {
      S('cyl', 0, 0.03, 0, 0.42, 0.06, 0.42, GOLD, 'chrome');
      S('cyl', 0, 1.15, 0, 0.04, 2.3, 0.04, GOLD, 'chrome');
      S('ball', 0, 2.32, 0, 0.1, 0.1, 0.1, GOLD, 'chrome');
      S('box', 0.02, 1.55, 0.1, 0.1, 1.2, 0.34, NAVY, 'fabric');
      S('box', 0.02, 0.93, 0.1, 0.11, 0.05, 0.35, GOLD, 'fabric');
    },
  ],
  // The six districts and the plaza in miniature.
  citymodel: [
    'City model',
    2.6,
    1.15,
    1.8,
    true,
    (S) => {
      S('box', 0, 0.42, 0, 2.3, 0.84, 1.5, 0x2c3338, 'metal');
      S('box', 0, 0.88, 0, 2.6, 0.08, 1.8, 0x15191c, 'metal');
      S('box', 0, 0.925, 0, 2.46, 0.01, 1.66, 0x1f5e66, 'screen');
      for (const [x, z, h] of [
        [-0.98, -0.55, 0.12],
        [-0.72, -0.55, 0.2],
        [-0.98, -0.25, 0.1],
        [-0.72, -0.25, 0.16],
        [-0.32, -0.55, 0.34],
        [-0.08, -0.55, 0.26],
        [0.3, -0.55, 0.18],
        [0.55, -0.55, 0.12],
        [0.95, -0.55, 0.1],
        [0.95, -0.25, 0.22],
        [-0.98, 0.25, 0.16],
        [-0.72, 0.25, 0.1],
        [-0.98, 0.55, 0.22],
        [-0.72, 0.55, 0.14],
        [0.3, 0.58, 0.1],
        [0.62, 0.58, 0.14],
        [0.95, 0.25, 0.12],
        [0.95, 0.55, 0.18],
      ])
        S('box', x, 0.93 + h / 2, z, 0.19, h, 0.21, 0xd8e6e6, 'plain');
      S('box', 0.05, 0.935, -0.1, 0.62, 0.02, 0.42, 0x6fa05a, 'plain');
      S('cyl', 0.05, 0.955, -0.1, 0.15, 0.03, 0.15, 0x69c2cb, 'plain');
      S('box', -0.08, 0.97, 0.42, 0.4, 0.08, 0.22, GOLD, 'chrome');
      S('ball', -0.08, 1.1, 0.42, 0.05, 0.05, 0.05, 0xff4a38, 'neon');
    },
  ],
  // The Earth, as light: what all this is for.
  hologram: [
    'Hologram of Earth',
    2.2,
    2.6,
    2.2,
    true,
    (S) => {
      S('cyl', 0, 0.36, 0, 2.1, 0.72, 2.1, 0x23282b, 'metal');
      S('cyl', 0, 0.75, 0, 1.8, 0.07, 1.8, 0x59d8ff, 'neon');
      S('emb_globe', 0, 1.85, 0, 0.82, 0.82, 0.82, 0xffffff, 'hologlobe');
      for (const a of [0, 1, 2, 3])
        S(
          'box',
          Math.cos(a * 1.571 + 0.78) * 0.98,
          0.8,
          Math.sin(a * 1.571 + 0.78) * 0.98,
          0.24,
          0.16,
          0.24,
          0x15191c,
          'metal',
        );
    },
  ],
};
// The outside. Discs and shells are single pieces each; heights are above the floor.
const DRUM = { x: 8, z: 0, r: 7.7, low: 4.84, top: 17.2, n: 32 },
  TREE = { x: 8, z: 0 };
const PAVILIONS = [
  // round upper storeys in the west: glass from low to top, and a stone disc above it
  { name: 'lower', x: -11.5, z: 0, r: 7.9, low: 5.2, top: 9.4, n: 24, disc: 9.5, thick: 0.85 },
  { name: 'upper', x: -11.2, z: 1.5, r: 5.2, low: 10.2, top: 14.2, n: 16, disc: 6.9, thick: 1 },
];
const PAD = { x: -33, z: -2.5, r: 8.6, y: 10.3 },
  TOWER = { x: -3.1, z: 3.4, w: 3.6, d: 5.2, h: 17.6 },
  MASTS = [
    [0, -1.2, 13],
    [-1.2, 0.9, 9],
    [1.2, 1.2, 8.4],
  ];
const SHELLS = {
  'east-lower': {
    line: swoop({ foot: 36.5, rx: 5.5, ry: 7, to: 14.8, base: -0.95 }),
    thick: 0.95,
    back: 9.6,
    front: (x) => -13.2 + 4.6 * round(17.6 - x, 3.4),
    side: 1,
  },
  'east-upper': {
    line: swoop({ foot: 41.8, rx: 9.8, ry: 13, to: 15.4, base: -0.95, sag: 0.5 }),
    thick: 1,
    back: 11,
    front: (x) => -10.4 + 3 * round(18 - x, 3) + 1.4 * round(x - 32, 9.8),
    side: 1,
  },
  canopy: {
    line: swoop({ foot: 12.4, rx: 6.4, ry: 7.4, to: -16.5, base: -0.95, n: 16 }),
    thick: 0.95,
    back: -8.6,
    front: (x) => -19.4 + 6.2 * round(-10.5 - x, 6.2) + 4.4 * round(x + 2, 14.6),
    side: 1,
  },
  'west-arch': {
    line: swoop({ foot: -25, rx: 9, ry: 6.1, to: -13, base: -0.95, side: -1 }),
    thick: 0.85,
    back: -5.5,
    front: () => -12.4,
    side: -1,
  },
};
const PILLARS = [
  ['p1', 0.2],
  ['p2', -2.0],
  ['p3', -7.0],
  ['p4', -9.2],
];
const WALLSIGN = { from: 4.7, to: 25, z: -24.35, top: 2.0, low: -6.2 }; // the terrace wall with the name on it
const CARS = [
  ['car-w', -12.2, -30, 'sedan', 0x15181b],
  ['car-m', -9.4, -31.6, 'sedan', 0x15181b],
  ['car-e', 2.6, -25.4, 'suv', 0x15181b],
];
// How far a rounded corner of this size has cut in, from 0 (not at all) to 1, at a distance past its beginning.
function round(d, size) {
  const t = Math.max(0, Math.min(1, d / size));
  return 1 - Math.sqrt(1 - t * t);
}

// ---------- Layout ----------
export function embassyLayout(cell, theme) {
  const x = BLOCK.ix * cell,
    z = BLOCK.iz * cell,
    b = {
      x: x + PLAN.x,
      z,
      w: PLAN.w,
      d: PLAN.d,
      n: 1,
      style: 'stone',
      color: STONE,
      trim: CREAM,
      reserved: 0,
      variant: 0,
      lotZ: 0,
      i: 0,
      use: 'embassy',
      purpose: 'Your headquarters',
      name: 'THE EMBASSY',
      seed: 20261,
    };
  return {
    ix: BLOCK.ix,
    iz: BLOCK.iz,
    x,
    z,
    theme,
    park: false,
    estate: true,
    embassy: true,
    bs: [b],
    landmark: 'The Embassy',
  };
}
export const embassySpawn = (cell) => ({
  x: BLOCK.ix * cell + ENTRANCE.x,
  y: BASE + 0.02,
  z: BLOCK.iz * cell + ENTRANCE.z,
  yaw: ENTRANCE.yaw,
  pitch: 0,
});

// ---------- Building ----------
const seedOf = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
// Everything made inside gets IDs under this name, so entries never shift one another's saved damage.
export function named(ch, name, make, group = 'embassy') {
  ch.ns = group + '/' + name + '#';
  ch.nsCount = 0;
  const r = make();
  ch.ns = '';
  ch.nsCount = 0;
  return r;
}
// Trees, lamps and cars are made for the city's level; this puts them on higher ground.
export function raised(ch, y, make) {
  ch.up = y;
  const r = make();
  ch.up = 0;
  return r;
}

let tips = null;
// Shapes that only the embassy uses, made once.
function shapes(geo) {
  if (geo.emb_drum) return;
  for (const k in SHELLS) {
    const q = SHELLS[k];
    geo['emb_' + k] = ribbon(q.line, q.thick, q.front, q.back, q.side);
  }
  geo.emb_drum = disc(10.4, 1.3, 80);
  for (const p of PAVILIONS) geo['emb_' + p.name] = disc(p.disc, p.thick);
  geo.emb_west = disc(9.8, 0.75);
  geo.emb_pad = turned(
    [
      [0, -2.1],
      [2.6, -2],
      [PAD.r - 0.7, -0.78],
      [PAD.r - 0.06, -0.52],
      [PAD.r, -0.3],
      [PAD.r - 0.12, -0.04],
      [PAD.r - 0.3, 0],
      [0, 0],
    ],
    0,
    Math.PI * 2,
    72,
  );
  geo.emb_gallery = turned(
    [
      [5.9, -0.45],
      [7.7, -0.45],
      [7.7, 0],
      [5.9, 0],
      [5.9, -0.45],
    ],
    -0.35,
    Math.PI + 0.35,
    40,
  );
  geo.emb_glowarc = ringFlat(5.86, 5.94, -0.35, Math.PI + 0.35, 0.14);
  geo.emb_oculus = oculus(16, 18, 7.6);
  geo.emb_lip = turned(
    [
      [7.5, -0.3],
      [7.9, -0.3],
      [7.9, 0.3],
      [7.5, 0.3],
      [7.5, -0.3],
    ],
    0,
    Math.PI * 2,
    64,
  );
  geo.emb_ring = ringFlat(0.965, 1);
  geo.emb_planter = turned(
    [
      [0, 0],
      [3.3, 0],
      [3.5, 0.5],
      [3.3, 0.62],
      [3.0, 0.62],
      [2.9, 0.46],
      [0, 0.62],
    ],
    0,
    Math.PI * 2,
    48,
  );
  geo.emb_pylon = ribbon(
    Array.from({ length: 14 }, (_, i) => {
      const t = i / 13;
      return [-27.3 - 5.2 * t * t, -1.2 + 9.6 * t];
    }),
    1.6,
    () => -1.5,
    1.5,
    -1,
  );
  const inner = (q, y0, y1, x0) =>
    q.line
      .map(([x, y]) => [x, y])
      .filter(([x, y]) => x > x0 && y > y0 && y < y1 + 1.2)
      .map(([x, y]) => [x - q.thick * 0.9, Math.min(y1, y - 0.25)]);
  for (const [k, q, y0, y1, x0] of [
    ['fill1', SHELLS['east-lower'], -0.4, 5.1, 30],
    ['fill2', SHELLS['east-upper'], 6.0, 11, 32],
  ]) {
    const L = inner(q, y0, y1, x0).filter(([x]) => x > x0),
      f = outline([[x0, y0], ...L, [x0, y1]].map(([x, y]) => [-x, y]));
    geo['emb_' + k] = f.geometry;
    fill[k] = { x: -f.x, y: f.y, w: f.w, h: f.h };
  }
  const s = ship();
  geo.emb_hull = s.hull;
  geo.emb_dark = s.dark;
  geo.emb_lit = s.lit;
  const t = greatTree();
  geo.emb_tree = t.geometry;
  tips = t.tips;
  geo.emb_globe = globe();
}
const fill = {};

export function buildEmbassy(E, ch, l) {
  const roof = BASE + WALL + 0.24,
    b = {
      ...l.bs[0],
      base: BASE,
      roof,
      parts: [],
      support: [],
      floors: [BASE],
      rooms: [{ authored: true }],
      doors: [],
      collapsing: false,
      ch,
      setback: () => 1,
      liftX: l.x,
      liftZ: l.z,
    };
  ch.buildings.push(b);
  shapes(E.geo);
  // What the rest builds with. o: the middle of the hill at floor level.
  const o = { x: l.x, z: l.z },
    K = {
      E,
      ch,
      b,
      o,
      // A piece of the building, with its box around (x, y, z). Extra colliders and floors are boxes too: [x from, x to, y from, y to, z from, z to].
      piece(name, label, [x, y, z, w, h, d], build, { walls = [], tops = [], ...opts } = {}) {
        return named(ch, name, () => {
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
        });
      },
      put: (p, g, x, y, z, w, h, d, c, m = 'ashlar', rx = 0, ry = 0, rz = 0) =>
        E.shape(ch, o.x + x, BASE + y, o.z + z, w, h, d, c, g, m, p, rx, ry, rz),
      light: (x, y, z, own = null) => E.addLight(ch, o.x + x, BASE + y, o.z + z, own),
    };
  podium(K);
  walls(K);
  glazing(K);
  inside(K);
  roofs(K);
  rotunda(K);
  tower(K);
  pavilions(K);
  shells(K);
  canopy(K);
  pad(K);
  terrace(K);
  forecourt(K);
}
// The piece of the office floor that is a lift, in metres from the middle of the building.
export const HATCH = { x: LIFT.x - BLOCK.ix * CELL, z: LIFT.z - BLOCK.iz * CELL, h: LIFT.half };
function podium({ E, ch, o, put }) {
  const slab = (x0, x1, z0, z1, y = 0, h = 0.95, c = STONE) =>
    E.floor(ch, o.x + (x0 + x1) / 2, BASE + y - h / 2, o.z + (z0 + z1) / 2, x1 - x0, h, z1 - z0, c, 'ashlar');
  // Around the lift in the office floor (basement.js), which goes down through the hill.
  {
    const { x, z, h } = HATCH;
    slab(-19.5, 31, -9.4, z - h);
    slab(-19.5, 31, z + h, 9.6);
    slab(-19.5, x - h, z - h, z + h);
    slab(x + h, 31, z - h, z + h);
  }
  slab(-17, 16, -17.6, -9.4);
  slab(16, 31, -12.2, -9.4);
  slab(-11.5, 2.5, -19.4, -17.6);
  for (let i = 1; i < 5; i++)
    slab(-11.5 - i * 0.12, 2.5 + i * 0.12, -19.4 - i * 0.46, -19.4, -i * 0.15, 0.95 - i * 0.15, PALE);
  for (let i = 0; i < 5; i++)
    put(null, 'box', -4.5, -i * 0.15 - 0.05, -19.42 - i * 0.46, 13.8, 0.025, 0.03, 0xffd9a0, 'warm');
  put(null, 'plane', -4.5, 0.012, -13.4, 13, 1, 8, 0xe9e4d6, 'marble');
}
function walls({ E, ch, b, o, piece, put }) {
  for (const { name, along, at, out, from, to, openings } of WALLS) {
    const X = along === 'x',
      bx = (p, u, v, off, w, h, t, c, m = 'ashlar', g = 'box') =>
        put(p, g, X ? u : at + out * off, v, X ? at + out * off : u, X ? w : t, h, X ? t : w, c, m);
    const panel = (id, label, u, w, build, extra = {}) =>
      piece(
        'wall.' + name + '.' + id,
        label,
        X ? [u, WALL / 2, at, w, WALL, T] : [at, WALL / 2, u, T, WALL, w],
        build,
        { level: 0, kind: 'piece', solid: true, ...extra },
      );
    let a = from,
      last = 'start';
    for (const [id, u, w, lo, hi] of [...openings, ['end', to, 0, 0, 0]]) {
      const c = u - w / 2;
      if (c - a > 0.02)
        panel(
          'pier-' + last,
          'Embassy wall',
          (a + c) / 2,
          c - a,
          (p) => bx(p, (a + c) / 2, WALL / 2, 0, c - a + 0.004, WALL + 0.24, T, STONE),
          { support: true },
        );
      a = u + w / 2;
      last = id;
      if (id === 'end') break;
      panel(id, 'Embassy window', u, w, (p) => {
        p.window = true;
        const mid = (lo + hi) / 2,
          h = hi - lo;
        bx(p, u, lo / 2, 0, w, lo, T, STONE);
        bx(p, u, (hi + WALL) / 2, 0, w, WALL + 0.24 - hi, T, STONE);
        bx(p, u, mid, 0.02, w, h, 0.03, 0xeaf6f6, 'glass');
        for (const k of [-1, 1]) {
          bx(p, u + k * (w / 2 - 0.045), mid, 0.03, 0.09, h, 0.12, BRONZE, 'metal');
          bx(p, u, mid + k * (h / 2 - 0.045), 0.03, w, 0.09, 0.12, BRONZE, 'metal');
        }
        const n = p.entries.length;
        for (let i = 1; i < Math.round(w / 1.4); i++)
          bx(p, u - w / 2 + (i * w) / Math.round(w / 1.4), mid, 0.03, 0.05, h, 0.08, BRONZE, 'metal');
        for (const e of p.entries.slice(n)) e.bar = true;
      });
    }
  }
  // The front door, in a bronze frame with glass over it.
  named(ch, 'wall.north.door', () => {
    const { x, w, h } = DOOR,
      z = -9,
      p = E.part(ch, 'Embassy front door', o.x + x, BASE + WALL / 2, o.z + z, w + 0.7, WALL, T, STONE, {
        b,
        level: 0,
        solid: false,
      });
    E.collider(ch, o.x + x, BASE + (h + WALL) / 2, o.z + z, w + 0.7, WALL - h, T, p);
    for (const k of [-1, 1]) {
      E.collider(ch, o.x + x + k * (w / 2 + 0.175), BASE + h / 2, o.z + z, 0.35, h, T, p);
      put(p, 'box', x + k * (w / 2 + 0.175), WALL / 2, z, 0.35, WALL + 0.24, 0.44, BRONZE, 'metal');
    }
    put(p, 'box', x, h + 0.12, z, w + 0.7, 0.24, 0.5, BRONZE, 'metal');
    put(p, 'box', x, (h + 0.24 + WALL) / 2, z, w, WALL - h - 0.24, 0.03, 0xeaf6f6, 'glass');
    put(p, 'box', x, WALL + 0.02, z, w + 0.7, 0.44, 0.4, BRONZE, 'metal');
    put(p, 'box', x, 0.012, z - 0.6, w + 0.6, 0.02, 1.1, 0x23282b, 'rubber');
    b.doors.push({ side: 'n', x: o.x + x, z: o.z + z });
    E.hangDoor(ch, p, b, false, -1, [o.x + x, BASE, o.z + z], w, h, 0x5a3a22, true);
  });
}
function glazing({ E, ch, o, piece, put }) {
  for (const { name, from, to, n, bulge = 0 } of GLAZING) {
    const at = (i) => [from + ((to - from) * i) / n, -9 - bulge * Math.sin((Math.PI * i) / n)];
    for (let i = 0; i < n; i++) {
      const [ax, az] = at(i),
        [bx, bz] = at(i + 1),
        x = (ax + bx) / 2,
        z = (az + bz) / 2,
        w = Math.hypot(bx - ax, bz - az),
        ry = -Math.atan2(bz - az, bx - ax),
        h = WALL - 0.34,
        mid = 0.12 + h / 2;
      piece(
        'glazing.' + name + '.' + i,
        'Embassy window',
        [x, WALL / 2, z, bx - ax, WALL, Math.max(0.16, Math.abs(bz - az) + 0.1)],
        (p) => {
          p.window = true;
          const q = (u, y, W, H, D, c, m) =>
            put(p, 'box', x + Math.cos(ry) * u, y, z - Math.sin(ry) * u, W, H, D, c, m, 0, ry);
          q(0, mid, w - 0.05, h, 0.03, 0xeaf6f6, 'glass');
          q(-w / 2, WALL / 2, 0.09, WALL + 0.2, 0.2, BRONZE, 'metal');
          if (i === n - 1) q(w / 2, WALL / 2, 0.09, WALL + 0.2, 0.2, BRONZE, 'metal');
          q(0, 0.07, w, 0.14, 0.2, BRONZE, 'metal');
          q(0, WALL - 0.02, w, 0.44, 0.24, BRONZE, 'metal');
          const k = p.entries.length;
          q(0, 3.05, w, 0.06, 0.1, BRONZE, 'metal');
          p.entries[k].bar = true;
          if (bulge) {
            const d = -9 - z + 0.1;
            put(p, 'box', x, 0.006, -9 - d / 2, bx - ax, 0.012, d, 0x4a5a72, 'carpet');
            put(p, 'box', x, WALL + 0.1, -9 - d / 2, bx - ax, 0.24, d, 0xf6f2e8, 'plain');
          }
        },
        { level: 0, kind: 'piece', solid: true },
      );
    }
  }
}
function inside({ E, ch, b, o, put, light }) {
  const own = [];
  for (const {
    name,
    area: [x0, x1, z0, z1],
    floor: [mat, c],
    lights,
  } of ROOMS) {
    const lay = (a, b, p, q) => put(null, 'plane', (a + b) / 2, 0.012, (p + q) / 2, b - a, 1, q - p, c, mat),
      { x: hx, z: hz, h: hh } = HATCH,
      lift = name === 'office';
    if (lift) {
      lay(x0, x1, z0, hz - hh);
      lay(x0, x1, hz + hh, z1);
      lay(x0, hx - hh, hz - hh, hz + hh);
      lay(hx + hh, x1, hz - hh, hz + hh);
    } else lay(x0, x1, z0, z1);
    lights.forEach(([x, z]) => light(x, 3.9, z, b));
    // Warm light on the floor and the back wall, so that the rooms glow when seen from outside at night.
    const n = Math.max(1, Math.round((x1 - x0) / 7));
    for (let i = 0; i < n; i++) {
      const x = x0 + ((i + 0.5) * (x1 - x0)) / n,
        w = ((x1 - x0) / n) * 1.5;
      if (lift)
        put(
          null,
          'plane',
          (x0 + hx - hh) / 2,
          0.05,
          (z0 + z1) / 2,
          hx - hh - x0,
          1,
          (z1 - z0) * 1.4,
          0xffb868,
          'lightpool',
        );
      else put(null, 'plane', x, 0.05, (z0 + z1) / 2, w, 1, (z1 - z0) * 1.4, 0xffb868, 'lightpool');
      put(null, 'plane', x, 2.6, z1 - 0.16, w, 1, 6, 0xffb060, 'lightpool', -Math.PI / 2);
    }
  }
  for (const { name, along, at, from, to, doors } of PARTITIONS) {
    const X = along === 'x',
      DH = 2.5;
    const wall = (id, label, a, c, lo, hi, frame) =>
      named(ch, 'partition.' + name + '.' + id, () => {
        const m = (a + c) / 2,
          l = c - a,
          x = o.x + (X ? m : at),
          z = o.z + (X ? at : m),
          y = BASE + (lo + hi) / 2,
          p = E.part(ch, label, x, y, z, X ? l : 0.16, hi - lo, X ? 0.16 : l, CREAM, {
            b,
            level: 0,
            kind: 'furniture',
          });
        const bx = (du, v, w, h, t, c, mat) =>
          E.box(ch, x + (X ? du : 0), BASE + v, z + (X ? 0 : du), X ? w : t, h, X ? t : w, c, p, mat);
        bx(0, (lo + hi) / 2, l, hi - lo, 0.16, 0xeee6d6, 'cosy');
        bx(0, WALL - 0.08, l, 0.16, 0.24, 0xfaf7ef, 'plain');
        if (frame) {
          for (const k of [-1, 1]) bx(k * (l / 2 - 0.04), lo / 2, 0.1, lo, 0.24, 0x6b4a32, 'wood');
          bx(0, lo + 0.03, l + 0.12, 0.1, 0.24, 0x6b4a32, 'wood');
        } else {
          bx(0, 0.08, l, 0.16, 0.2, 0xfaf7ef, 'plain');
          bx(0, 1.02, l, 0.06, 0.2, 0xfaf7ef, 'plain');
        }
      });
    let a = from,
      last = 'start';
    for (const [id, c, w = 1.4] of doors) {
      const h = w > 2 ? 3.6 : DH;
      wall('after-' + last, 'Interior wall', a, c - w / 2, 0, WALL);
      wall('over-' + id, 'Doorway', c - w / 2, c + w / 2, h, WALL, true);
      a = c + w / 2;
      last = id;
    }
    wall('after-' + last, 'Interior wall', a, to, 0, WALL);
  }
  for (const [name, kind, u, z, k, opt] of FURNITURE)
    named(ch, name, () => {
      const x = u + SHIFT[name.split('.')[0]];
      if (!OWN[kind])
        return placeItem(E, ch, b, kind, x - PLAN.x, z, k, {
          y: BASE,
          level: 0,
          r: E.rand(seedOf(name)),
          spots: own,
          o: opt,
        });
      const [label, w, h, d, solid, build] = OWN[kind],
        p = E.part(ch, label, o.x + x, BASE + h / 2, o.z + z, w, h, d, NAVY, { b, level: 0, kind: 'furniture', solid });
      build((g, dx, y, dz, sx, sy, sz, c, m, rx = 0) =>
        E.shape(ch, o.x + x + dx, BASE + y, o.z + z + dz, sx, sy, sz, c, g, m, p, rx),
      );
      if (kind === 'safe') {
        buildSafe(E, ch, p, BASE);
        E.sign(ch, 'YOUR SAFE · E', o.x + x, BASE + 2.42, o.z + z - 0.32, 1.4, 0.26, '#1f3354', '#f0dca4', Math.PI, p);
      }
      if (kind === 'oddbook') ch.secret = p;
      if (kind === 'charges') {
        ch.supply = p;
        E.sign(ch, 'CHARGES · E', o.x + x, BASE + 1.75, o.z + 8.8, 1.5, 0.36, '#3a1512', '#ffd9a0', Math.PI, p);
      }
    });
  E.sign(ch, 'WEAPONS ROOM', o.x - 4.5, BASE + 2.86, o.z + 3.4, 1.9, 0.36, '#1f3354', '#f0dca4', Math.PI);
  // The activity spots collected in `own` are dropped on purpose: residents have no business in here.
}
// One roof panel per room, each carrying its ceiling and lights. The atrium's has a round hole for the great tree.
function roofs({ piece, put }) {
  for (const {
    name,
    area: [x0, x1, z0, z1],
    lights,
  } of ROOMS) {
    const x = (x0 + x1) / 2,
      z = (z0 + z1) / 2,
      w = x1 - x0,
      d = z1 - z0,
      y = WALL + 0.12,
      hole = name === 'atrium',
      q = 5.5,
      flat = hole
        ? [
            [x0, x1, WALL, WALL + 0.24, z0, -q],
            [x0, x1, WALL, WALL + 0.24, q, z1],
            [x0, x - q, WALL, WALL + 0.24, -q, q],
            [x + q, x1, WALL, WALL + 0.24, -q, q],
          ]
        : [[x0, x1, WALL, WALL + 0.24, z0, z1]];
    piece(
      'roof.' + name,
      'Embassy roof',
      [x, y, z, w, 0.24, d],
      (p) => {
        if (hole) {
          put(p, 'emb_oculus', x, WALL, z, 1, 1, 1, 0xf6f2e8, 'cosy');
          put(p, 'emb_lip', x, WALL + 0.1, z, 1, 1, 1, PALE, 'slabs');
          put(p, 'emb_ring', x, WALL - 0.22, z, 7.75, 1, 7.75, 0xffe1ae, 'warm');
          for (const s of [-1, 1])
            for (const k of [-1, 1]) put(p, 'box', x + s * 6.9, y + 0.02, z + k * 7.4, 2.2, 0.2, 3.2, STONE, 'ashlar');
        } else {
          put(p, 'box', x, y, z, w, 0.24, d, STONE);
          put(p, 'box', x, WALL - 0.02, z, w, 0.03, d, 0xf6f2e8, 'cosy');
        }
        for (const [u, v] of lights) {
          put(p, 'cyl', u, WALL - 0.07, v, 2.1, 0.07, 2.1, GOLD, 'metal');
          put(p, 'cyl', u, WALL - 0.11, v, 1.9, 0.05, 1.9, 0xfff0d4, 'warm');
        }
      },
      { tops: flat },
    );
  }
}
// A round glass storey in panels. count: panels per piece.
function drum({ piece, put }, name, { x, z, r, low, top, n }, glass, count, rings = []) {
  const w = 2 * r * Math.sin(Math.PI / n) + 0.02,
    R = r * Math.cos(Math.PI / n),
    mid = (low + top) / 2,
    h = top - low;
  for (let g = 0; g < n; g += count) {
    const L = Array.from({ length: count }, (_, i) => ((g + i + 0.5) / n) * Math.PI * 2),
      X = L.map((a) => x + Math.cos(a) * R),
      Z = L.map((a) => z + Math.sin(a) * R),
      lo = (v) => Math.min(...v) - (w / 2) * 0.8,
      hi = (v) => Math.max(...v) + (w / 2) * 0.8;
    piece(
      name + '.' + g,
      'Curved glass',
      [(lo(X) + hi(X)) / 2, mid, (lo(Z) + hi(Z)) / 2, hi(X) - lo(X), h, hi(Z) - lo(Z)],
      (p) => {
        p.window = true;
        L.forEach((a, i) => {
          const ry = Math.PI / 2 - a,
            e = a - Math.PI / n;
          if (glass === 'glass')
            for (let k = 0; k < rings.length + 1; k++) {
              const y0 = [low, ...rings][k],
                y1 = [...rings, top][k];
              put(p, 'box', X[i], (y0 + y1) / 2, Z[i], w, y1 - y0, 0.03, 0xe6f4f4, 'glass', 0, ry);
            }
          else put(p, 'pane', X[i], mid, Z[i], w, h, 1, 0xffffff, glass, 0, ry);
          put(
            p,
            'box',
            x + Math.cos(e) * r,
            mid,
            z + Math.sin(e) * r,
            0.09,
            h,
            0.24,
            BRONZE,
            'metal',
            0,
            Math.PI / 2 - e,
          );
          for (const y of [low + 0.08, ...rings, top - 0.08])
            put(p, 'box', X[i], y, Z[i], w, 0.12, 0.2, BRONZE, 'metal', 0, ry);
        });
      },
      { walls: L.map((_, i) => [X[i] - w * 0.4, X[i] + w * 0.4, low, top, Z[i] - w * 0.4, Z[i] + w * 0.4]) },
    );
  }
}
// Glass railing along a line of [x, z] points at height y.
function railing({ put }, p, L, y) {
  for (let i = 0; i < L.length; i++) {
    const [x, z] = L[i];
    put(p, 'box', x, y + 0.52, z, 0.05, 1.04, 0.05, 0xc4b8a4, 'chrome');
    const n = L[i + 1];
    if (!n) break;
    const w = Math.hypot(n[0] - x, n[1] - z),
      ry = -Math.atan2(n[1] - z, n[0] - x),
      X = (x + n[0]) / 2,
      Z = (z + n[1]) / 2;
    put(p, 'box', X, y + 0.5, Z, w, 0.86, 0.02, 0xdff2f2, 'glass', 0, ry);
    put(p, 'box', X, y + 1.0, Z, w, 0.05, 0.07, 0xc4b8a4, 'chrome', 0, ry);
  }
}
const circle = (x, z, r, a = 0, b = Math.PI * 2, n = 28) =>
  Array.from({ length: n + 1 }, (_, i) => [
    x + Math.cos(a + ((b - a) * i) / n) * r,
    z + Math.sin(a + ((b - a) * i) / n) * r,
  ]);
// Planting: loose clumps of leaves along a line, some hanging over the edge.
function planting({ E, put }, name, p, L, y, { every = 0.8, size = 1.2, hang = 0, red = 0.16 } = {}) {
  const r = E.rand(seedOf(name));
  for (let i = 0; i < L.length - 1; i++) {
    const [ax, az] = L[i],
      [bx, bz] = L[i + 1],
      n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / every));
    for (let k = 0; k < n; k++) {
      const t = (k + r()) / n,
        s = size * (0.6 + r() * 0.75),
        pal = r() < red ? RED : LEAVES;
      put(
        p,
        'leaf',
        ax + (bx - ax) * t + (r() - 0.5) * 0.6,
        y + s * 0.3,
        az + (bz - az) * t + (r() - 0.5) * 0.6,
        s * 1.25,
        s,
        s * 1.25,
        pal[Math.floor(r() * 4)],
        'leaf',
        0,
        r() * 6,
      );
      if (r() < hang)
        put(
          p,
          'leaf',
          ax + (bx - ax) * t,
          y - 0.35 - r() * 0.5,
          az + (bz - az) * t - 0.25,
          s * 0.75,
          s * 1.3,
          s * 0.6,
          LEAVES[Math.floor(r() * 4)],
          'leaf',
          0,
          r() * 6,
        );
    }
  }
}
const span = (r, k = 0.7) => r * k;
function rotunda(K) {
  const { E, piece, put, light, b } = K,
    { x, z, r, low, top } = DRUM,
    rings = [9.3, 13.3];
  drum(K, 'drum', DRUM, 'glass', 2, rings);
  for (const y of rings)
    piece('gallery.' + y, 'Gallery', [x, y - 0.22, z + 4, 2 * r, 0.45, 8], (p) => {
      put(p, 'emb_gallery', x, y, z, 1, 1, 1, PALE, 'slabs');
      put(p, 'emb_glowarc', x, y - 0.32, z, 1, 1, 1, 0xffd9a0, 'warm');
    });
  piece(
    'drum.roof',
    'Rotunda roof',
    [x + 0.6, top + 0.65, z, 20.8, 1.3, 20.8],
    (p) => {
      put(p, 'emb_drum', x + 0.6, top + 1.3, z, 1, 1, 1, PALE, 'slabs');
      for (const q of [2.2, 3.9, 5.6, 7.2]) put(p, 'emb_ring', x, top - 0.12, z, q, 1.4, q, 0xffe2b4, 'warm');
      put(p, 'cyl', x, top - 0.03, z, 2 * r, 0.06, 2 * r, 0x6a5a48, 'plain');
      railing(K, p, circle(x + 0.6, z, 8.7, 0, Math.PI * 2, 36), top + 1.3);
      put(p, 'cyl', x + 0.6, top + 1.5, z, 9, 0.5, 9, 0x2b333a, 'metal');
    },
    { tops: [[x + 0.6 - span(10.4), x + 0.6 + span(10.4), top, top + 1.3, z - span(10.4), z + span(10.4)]] },
  );
  // The tree stands in a round bed that is also a bench.
  piece(
    'atrium.bed',
    'Tree bed',
    [TREE.x, 0.31, TREE.z, 6.4, 0.62, 6.4],
    (p) => {
      put(p, 'emb_planter', TREE.x, 0, TREE.z, 1, 1, 1, PALE, 'slabs');
      put(p, 'emb_ring', TREE.x, 0.08, TREE.z, 3.62, 1, 3.62, 0xffd9a0, 'warm');
      planting(K, 'atrium.bed', p, circle(TREE.x, TREE.z, 2.2, 0, Math.PI * 2, 10), 0.45, { size: 0.8, every: 0.9 });
    },
    { level: 0, kind: 'furniture', solid: true },
  );
  piece(
    'atrium.tree',
    'The great tree',
    [TREE.x, 3.2, TREE.z, 1.9, 6.4, 1.9],
    (p) => {
      const q = E.rand(77);
      put(p, 'emb_tree', TREE.x, 0.5, TREE.z, 1, 1, 1, 0x7a6048, 'rock');
      for (const t of tips || [])
        for (let i = 0; i < 3; i++) {
          const s = 2.7 + q() * 1.5;
          put(
            p,
            'leaf',
            TREE.x + t.x * 1.02 + (q() - 0.5) * 2,
            t.y + 0.9 + (q() - 0.3) * 1.8,
            TREE.z + t.z * 1.02 + (q() - 0.5) * 2,
            s,
            s * 0.8,
            s,
            [0x86a63a, 0x9ab544, 0x6f9234, 0xb0c052][Math.floor(q() * 4)],
            'leaflit',
            0,
            q() * 6,
          );
        }
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4,
          d = 2.6 * Math.sqrt(q());
        put(
          p,
          'leaf',
          TREE.x + Math.cos(a) * d,
          12.2 + q() * 1.5,
          TREE.z + Math.sin(a) * d,
          3.6,
          2.8,
          3.6,
          [0x9ab544, 0xb0c052, 0x86a63a][i % 3],
          'leaflit',
          0,
          a,
        );
      }
    },
    { level: 0, kind: 'tree', solid: true },
  );
  for (const [u, v] of [
    [-4.4, -4.4],
    [4.4, 4.4],
    [4.4, -4.4],
    [-4.4, 4.4],
  ])
    light(x + u, 3.6, z + v, b);
  put(null, 'plane', x, WALL + 0.6, z, 20, 1, 20, 0xffc070, 'lightpool');
}
function tower({ piece, put }) {
  const { x, z, w, d, h } = TOWER;
  piece(
    'tower',
    'Mast tower',
    [x, (h + 4.84) / 2, z, w, h - 4.84, d],
    (p) => {
      put(p, 'box', x, (h + 4.84) / 2, z, w, h - 4.84, d, STONE);
      for (const k of [-0.9, 0, 0.9])
        put(p, 'box', x + k, (h + 6) / 2, z - d / 2 - 0.02, 0.1, h - 7.4, 0.06, 0x2f86ff, 'neon');
      put(p, 'box', x, h + 0.15, z, w + 0.4, 0.3, d + 0.4, PALE);
    },
    { solid: true, tops: [[x - w / 2, x + w / 2, h - 0.2, h + 0.3, z - d / 2, z + d / 2]] },
  );
  MASTS.forEach(([dx, dz, l], i) =>
    piece('mast.' + i, 'Mast', [x + dx, h + l / 2, z + dz, 0.7, l, 0.7], (p) => {
      let y = h + 0.3;
      for (const [k, q] of [
        [0.34, 0.62],
        [0.3, 0.4],
        [0.24, 0.22],
        [0.12, 0.1],
      ]) {
        put(p, 'box', x + dx, y + (l * k) / 2, z + dz, q, l * k, q, 0x59636c, 'metal', 0, 0.78);
        put(p, 'box', x + dx, y + l * k - 0.1, z + dz, q * 0.9 + 0.05, 0.12, q * 0.9 + 0.05, 0x2f86ff, 'neon', 0, 0.78);
        y += l * k;
      }
      put(p, 'ball', x + dx, y + 0.1, z + dz, 0.16, 0.3, 0.16, 0x8fd0ff, 'neon');
    }),
  );
}
function pavilions(K) {
  const { piece, put } = K;
  PAVILIONS.forEach((q, i) => {
    const { name, x, z, r, low, top, disc: R, thick } = q;
    drum(K, 'pavilion.' + name, q, 'salon', 2);
    if (!i)
      piece(
        'pavilion.floor',
        'Terrace',
        [x, low - 0.38, z, 19.6, 0.75, 19.6],
        (p) => put(p, 'emb_west', x, low, z, 1, 1, 1, PALE, 'slabs'),
        { tops: [[x - span(9.8), x + span(9.8), low - 0.7, low, z - span(9.8), z + span(9.8)]] },
      );
    piece(
      'pavilion.' + name + '.roof',
      'Pavilion roof',
      [x, top + thick / 2, z, 2 * R, thick, 2 * R],
      (p) => {
        put(p, 'emb_' + name, x, top + thick, z, 1, 1, 1, PALE, 'slabs');
        put(p, 'emb_ring', x, top - 0.07, z, r + 0.7, 1, r + 0.7, 0xffd9a0, 'warm');
        railing(K, p, circle(x, z, R - 0.45, i ? 0 : 2.4, i ? Math.PI * 2 : 5.9), top + thick);
        planting(K, 'pavilion.' + name, p, circle(x, z, R - 1.2, 3.3, 5.9, 9), top + thick, {
          size: i ? 0.8 : 1.2,
          hang: 0.1,
        });
      },
      { tops: [[x - span(R), x + span(R), top, top + thick, z - span(R), z + span(R)]] },
    );
  });
}
function shells(K) {
  const { E, ch, o, piece, put } = K;
  for (const k in SHELLS) {
    const q = SHELLS[k],
      L = q.line,
      X = L.map((p) => p[0]),
      Y = L.map((p) => p[1]),
      x0 = Math.min(...X),
      x1 = Math.max(...X),
      top = Math.max(...Y),
      front = Math.min(...X.map(q.front)),
      walls = [];
    for (let i = 0; i < L.length - 1; i += 2) {
      const a = L[i],
        b = L[Math.min(L.length - 1, i + 2)];
      if (a[1] < top - 0.8)
        walls.push([
          Math.min(a[0], b[0]) - q.thick * 0.6,
          Math.max(a[0], b[0]),
          Math.max(-1, a[1] - 0.5),
          b[1],
          q.front(a[0]) + 0.1,
          q.back,
        ]);
    }
    const flat = L.filter((p) => p[1] > top - 0.8).map((p) => p[0]);
    piece(
      'shell.' + k,
      'Stone shell',
      [(x0 + x1) / 2, top / 2, (front + q.back) / 2, x1 - x0, top + 1, q.back - front],
      (p) => {
        put(p, 'emb_' + k, 0, 0, 0, 1, 1, 1, PALE, 'slabs');
        if (k === 'east-lower') {
          const e = [];
          for (let x = 30.5; x >= 15.6; x -= 1.65) e.push([x, q.front(x) + 0.45]);
          railing(K, p, e, top);
          planting(
            K,
            'shell.' + k,
            p,
            e.map(([x, z]) => [x, z + 0.9]),
            top,
            { size: 1.35, hang: 0.35, red: 0.1 },
          );
        }
        if (k === 'east-upper') {
          const e = [];
          for (let x = 31.5; x >= 16.2; x -= 1.65) e.push([x, q.front(x) + 0.5]);
          railing(K, p, e, top - 0.35);
          planting(
            K,
            'shell.' + k,
            p,
            e.map(([x, z]) => [x, z + 1.1]),
            top - 0.35,
            { size: 1.5, hang: 0.15 },
          );
        }
        if (k === 'canopy') {
          const e = [];
          for (let x = 5; x >= -15.8; x -= 1.6) e.push([x, q.front(x) + 0.5]);
          railing(K, p, e, top);
          planting(
            K,
            'shell.' + k,
            p,
            [
              [5.5, -10.6],
              [-15, -10.6],
            ],
            top,
            { size: 1.7, every: 0.7, red: 0.2 },
          );
          planting(
            K,
            'shell.edge',
            p,
            e.map(([x, z]) => [x, z + 0.9]),
            top,
            { size: 0.8, every: 1.3, hang: 0.12 },
          );
        }
      },
      { walls, tops: [[Math.min(...flat), Math.max(...flat), top - q.thick, top - 0.05, front + 2, q.back]] },
    );
  }
  // Upper storey of the east wing: glass under the upper shell, and what closes the curve at its end.
  const n = 8,
    at = (i) => [16.4 + (15.8 * i) / n, -7.2 - 1.5 * Math.sin((Math.PI * i) / n)];
  for (let i = 0; i < n; i++) {
    const [ax, az] = at(i),
      [bx, bz] = at(i + 1),
      x = (ax + bx) / 2,
      z = (az + bz) / 2,
      w = Math.hypot(bx - ax, bz - az),
      ry = -Math.atan2(bz - az, bx - ax);
    piece(
      'upper.' + i,
      'Upper window',
      [x, 8.45, z, bx - ax, 4.9, 0.5],
      (p) => {
        put(p, 'pane', x, 8.45, z, w, 4.9, 1, 0xffffff, 'salon', 0, ry + Math.PI);
        for (const y of [6.1, 9.6, 10.95]) put(p, 'box', x, y, z - 0.04, w, 0.1, 0.16, BRONZE, 'metal', 0, ry);
        put(p, 'box', ax, 8.5, az - 0.04, 0.1, 5, 0.22, BRONZE, 'metal', 0, ry);
      },
      { solid: true },
    );
  }
  for (const [k, z] of [
    ['fill1', -9.1],
    ['fill2', -7.25],
  ]) {
    const f = fill[k];
    piece(
      'shell.' + k,
      'Curved window',
      [f.x, f.y, z, f.w, f.h, 0.3],
      (p) => {
        put(p, 'emb_' + k, f.x, f.y, z, f.w, f.h, 1, 0xffffff, 'salon', 0, Math.PI);
        for (let i = 0; i < Math.floor(f.w / 1.7); i++)
          put(p, 'box', f.x - f.w / 2 + i * 1.7, f.y - 0.35, z - 0.05, 0.1, f.h - 0.7, 0.2, BRONZE, 'metal');
      },
      { solid: true },
    );
  }
  piece(
    'shell.back',
    'Stone wall',
    [35.2, 2.6, -5.6, 10.6, 7.1, 0.5],
    (p) => put(p, 'box', 35.0, 2.4, -5.6, 10.4, 6.7, 0.5, 0xcdb793),
    { solid: true },
  );
  piece(
    'shell.end-lower',
    'Stone wall',
    [33.3, 2.1, 9.2, 6.4, 6, 0.4],
    (p) => put(p, 'box', 32.8, 2.1, 9.2, 5.4, 6, 0.4, STONE),
    { solid: true },
  );
  piece(
    'shell.end-upper',
    'Stone wall',
    [27.5, 6.6, 10.4, 24, 10, 0.4],
    (p) => {
      put(p, 'box', 25.4, 8.3, 10.4, 19.6, 5.6, 0.4, STONE);
      for (let i = 0; i < 6; i++) put(p, 'pane', 18 + i * 2.7, 8.4, 10.62, 2.1, 3.2, 1, 0xffffff, 'salon');
    },
    { solid: true },
  );
  // Trees on the roof garden.
  for (const [id, x, z, s] of [
    ['a', 30.5, -5, 0.62],
    ['b', 27, -1, 0.75],
    ['c', 23, -5.5, 0.55],
    ['d', 31, 3, 0.7],
    ['e', 20.5, 2, 0.6],
  ])
    named(ch, 'roof.tree.' + id, () => raised(ch, BASE + 11.5, () => E.tree(ch, o.x + x, o.z + z, s)));
}
function canopy(K) {
  const { E, piece, put, light } = K,
    z = -15.4;
  for (const [id, x] of PILLARS)
    piece(
      'pillar.' + id,
      'Pillar',
      [x, 2.6, z, 1.3, 5.6, 1.7],
      (p) => {
        put(p, 'box', x, 2.65, z, 1.2, 5.5, 1.6, STONE);
        put(p, 'box', x, 0.12, z, 1.4, 0.26, 1.8, PALE);
        put(p, 'plane', x, 1.9, z - 0.83, 2.4, 1, 4.6, 0xffb050, 'lightpool', -Math.PI / 2);
      },
      { solid: true, support: true, level: 0, kind: 'piece' },
    );
  piece('canopy.lights', 'Canopy lights', [-4.5, 5.45, -13.6, 12, 0.12, 8], (p) => {
    for (const [r, c] of [
      [1.7, 0xffe6bc],
      [3.1, 0xffdca4],
      [4.5, 0xffe6bc],
    ])
      put(p, 'emb_ring', -4.5, 5.36, -13.6, r, 1.6, r, c, 'warm');
  });
  for (const x of [-10, -4.5, 1]) light(x, 4.6, -14);
  for (const x of [-12, -4.5, 3]) put(null, 'plane', x, 0.03, -13.6, 12, 1, 12, 0xffbc70, 'lightpool');
}
function pad(K) {
  const { piece, put, light } = K,
    { x, z, r, y } = PAD;
  piece(
    'pad',
    'Landing pad',
    [x, y - 0.6, z, 2 * r, 1.6, 2 * r],
    (p) => {
      put(p, 'emb_pad', x, y, z, 1, 1, 1, PALE, 'slabs');
      put(p, 'emb_ring', x, y + 0.0, z, r - 0.9, 0.8, r - 0.9, 0x2f86ff, 'neon');
      put(p, 'emb_ring', x, y - 1.12, z, 6.4, 1.2, 6.4, 0x2f86ff, 'neon');
      put(p, 'emb_ring', x, y - 1.62, z, 4.3, 1.2, 4.3, 0x2f86ff, 'neon');
      for (const k of [-1, 1]) put(p, 'box', x + k * 1.3, y + 0.01, z, 0.3, 0.03, 3.6, 0xf3ead6, 'plain');
      put(p, 'box', x, y + 0.01, z, 2.4, 0.03, 0.3, 0xf3ead6, 'plain');
      railing(K, p, circle(x, z, r - 0.35, 0.55, 5.75, 30), y);
    },
    { tops: [[x - span(r), x + span(r), y - 0.8, y, z - span(r), z + span(r)]] },
  );
  piece(
    'pad.bridge',
    'Bridge',
    [-22.5, y - 0.35, z, 7, 0.7, 3.6],
    (p) => {
      put(p, 'box', -22.6, y - 0.36, z, 7.4, 0.68, 3.4, STONE);
      for (const k of [-1, 1])
        railing(
          K,
          p,
          [-19.6, -21.4, -23.2, -25].map((u) => [u, z + k * 1.6]),
          y,
        );
    },
    { tops: [[-26.4, -19, y - 0.7, y, z - 1.7, z + 1.7]] },
  );
  piece('pad.pylon', 'Pylon', [-29.4, 3.5, z, 6, 9.4, 3], (p) => put(p, 'emb_pylon', 0, 0, z, 1, 1, 1, PALE, 'slabs'), {
    walls: [[-29.6, -26.8, -1.2, 5, z - 1.5, z + 1.5]],
  });
  piece(
    'pad.ship',
    'Ship',
    [x, y + 1.6, z, 12, 2.6, 14],
    (p) => {
      const ry = 0.95,
        Y = y + 1.5;
      put(p, 'emb_hull', x, Y, z, 1, 1, 1, 0xc9b89f, 'carPaint', 0, ry);
      put(p, 'emb_dark', x, Y, z, 1, 1, 1, 0xffffff, 'cglass', 0, ry);
      put(p, 'emb_lit', x, Y, z, 1, 1, 1, 0x2f86ff, 'neon', 0, ry);
      for (const [u, v] of [
        [0, -4.4],
        [-2.3, 3],
        [2.3, 3],
      ]) {
        const c = Math.cos(ry),
          s = Math.sin(ry);
        put(p, 'cyl', x + u * c + v * s, y + 0.5, z - u * s + v * c, 0.16, 1.1, 0.16, 0x59636c, 'metal');
        put(p, 'cyl', x + u * c + v * s, y + 0.06, z - u * s + v * c, 0.6, 0.1, 0.6, 0x2c3338, 'metal');
      }
    },
    { walls: [[x - 4.5, x + 4.5, y + 0.5, y + 2.4, z - 3.6, z + 3.6]], kind: 'landmark' },
  );
  light(x + 4, y + 3, z - 4);
}
// The terrace in front of the east wing, and the wall below it that carries the name.
function terrace(K) {
  const { E, ch, o, piece, put, light } = K,
    { from, to, z, top, low } = WALLSIGN,
    n = 5,
    w = (to - from) / n,
    h = top - low;
  for (let i = 0; i < n; i++) {
    const x = from + (i + 0.5) * w;
    piece(
      'sign.wall.' + i,
      'Terrace wall',
      [x, (top + low) / 2, z, w, h, 1.1],
      (p) => {
        put(p, 'box', x, (top + low) / 2, z, w + 0.004, h, 1.1, STONE);
        put(p, 'box', x, top + 0.08, z, w + 0.004, 0.2, 1.4, PALE);
        planting(
          K,
          'sign.wall.' + i,
          p,
          [
            [x - w / 2, z + 0.3],
            [x + w / 2, z + 0.3],
          ],
          top + 0.1,
          { size: 1.1, every: 0.75, hang: i === 2 ? 0.05 : 0.55, red: 0.3 },
        );
      },
      { solid: true, level: 0, kind: 'piece' },
    );
  }
  piece(
    'sign.end',
    'Terrace wall',
    [from + 0.5, (top + low) / 2, z + 2.6, 1.1, h, 5.6],
    (p) => {
      put(p, 'box', from + 0.5, (top + low) / 2, z + 2.6, 1.1, h, 5.6, STONE);
      put(p, 'box', from + 0.5, top + 0.08, z + 2.6, 1.4, 0.2, 5.9, PALE);
    },
    { solid: true, level: 0, kind: 'piece' },
  );
  // Seen from the driveway the globe is on the left and the letters are beside it. Several thin layers make them stand out from the stone.
  const face = z - 0.56;
  piece('sign.globe', 'Emblem of Earth', [21, -0.75, face, 4.2, 4.2, 0.3], (p) => {
    put(p, 'plane', 21, -0.75, face - 0.02, 7.6, 1, 7.6, 0xffb050, 'lightpool', -Math.PI / 2);
    put(p, 'cyl', 21, -0.75, face - 0.1, 4.0, 0.2, 4.0, 0x2a2520, 'metal', Math.PI / 2);
    put(p, 'cyl', 21, -0.75, face - 0.04, 4.16, 0.1, 4.16, 0xffcf8a, 'warm', Math.PI / 2);
    put(p, 'pane', 21, -0.75, face - 0.215, 3.8, 3.8, 1, 0xffffff, 'emblem', 0, Math.PI);
  });
  piece('sign.name', 'The Embassy', [13.2, -0.75, face, 10, 4, 0.3], (p) => {
    put(p, 'plane', 13.2, -0.85, face - 0.02, 15, 1, 7, 0xffa848, 'lightpool', -Math.PI / 2);
    for (let i = 0; i < 5; i++)
      put(
        p,
        'pane',
        13.2,
        -0.75,
        face - 0.05 - i * 0.035,
        9.4,
        3.98,
        1,
        i < 4 ? 0x9a7038 : 0xffffff,
        'lettering',
        0,
        Math.PI,
      );
  });
  for (const x of [21, 15, 10]) light(x, -3.2, z - 2.4);
  planting(
    K,
    'terrace',
    null,
    [
      [5, -20.6],
      [26, -20.6],
      [26, -15],
      [12, -14.6],
    ],
    -0.85,
    { size: 1.5, every: 1.1, red: 0.3 },
  );
  planting(
    K,
    'terrace.foot',
    null,
    [
      [9.5, z - 1.5],
      [24, z - 1.5],
    ],
    low + 0.75,
    { size: 1.3, every: 1.0, red: 0.3 },
  );
  for (const [id, x, z, s] of [
    ['a', 28.6, -18.8, 0.85],
    ['b', 33.5, -16.5, 1.1],
    ['c', 38, -12.5, 0.9],
  ])
    named(ch, 'maple.' + id, () => raised(ch, HILL - 0.3, () => E.tree(ch, o.x + x, o.z + z, s, 'maple')));
}
function forecourt({ E, ch, o }) {
  for (const [id, x, z, type, c] of CARS)
    named(ch, 'street.' + id, () => raised(ch, HILL, () => E.car(ch, o.x + x, o.z + z, c, 0, type)));
  for (const [id, a] of [
    ['a', 2.5],
    ['b', 3.3],
    ['c', 4.1],
    ['d', -1.2],
    ['e', -0.45],
  ])
    named(ch, 'court.lamp.' + id, () =>
      E.bollard(ch, o.x + COURT.x + Math.cos(a) * (COURT.r - 0.4), HILL, o.z + COURT.z + Math.sin(a) * (COURT.r - 0.4)),
    );
}
