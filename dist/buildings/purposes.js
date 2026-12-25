// What each building is for: its use, floor plans, furniture, exterior dressing, and the activity spots people occupy.
// Everything is placed through the engine's part()/shape() helpers, so furniture collides, breaks and repairs like the rest.
import { fortify } from '../player/heist.js';
import { pane } from './aquarium.js';
import { dressRoom } from './rooms.js';
import { tiny } from './upholstery.js';
import { PICTURES, hue } from './art.js';
import { MUSEUM_ITEMS, canvas, curate } from './museum.js';
import { CLINIC_ITEMS, hospitalBed, equip } from './clinic.js';
import { OFFICE_ITEMS, workplace, working, officeChair, clutter } from './offices.js';
import { show } from './film.js';
import { HOTEL_ITEMS, furnishHotel } from './hotel.js';
import { CIVIC_ITEMS, furnishSchool, furnishPolice } from './civic.js';
import { HOMES, HOME_ITEMS, livedIn, covers } from './homes.js';
const W3 = [0xf2ede2, 0xe9dfcc, 0xdfe4dc, 0xe6dcd2, 0xd9e0e4];
// use: label, opening hours, sign colours, ground plan, upper-floor plan, names
export const USES = {
  cafe: {
    label: 'Café',
    open: [7, 21],
    sign: ['#3b2a20', '#f6dfb4'],
    ground: 'cafe',
    upper: 'flat',
    names: ['EMBER CAFÉ', 'LARK COFFEE', 'MORNINGS', 'THE CORNER CUP'],
  },
  bakery: {
    label: 'Bakery',
    open: [6, 19],
    sign: ['#7a4526', '#ffeccb'],
    ground: 'bakery',
    upper: 'flat',
    names: ['FIELD & FLOUR', 'WILLOW BAKERY', 'GOLDEN CRUST'],
  },
  restaurant: {
    label: 'Restaurant',
    open: [11, 23],
    sign: ['#5a1f1c', '#ffe1b0'],
    ground: 'restaurant',
    upper: 'flat',
    names: ['MARIGOLD KITCHEN', 'THE BLUE DOOR', 'OAK & IVY', 'CASA LUMEN'],
  },
  aquarium: {
    label: 'Aquarium',
    open: [9, 22],
    sign: ['#0c2536', '#9fe8ff'],
    ground: 'aquarium',
    upper: 'flat',
    names: ['THE QUIET TIDE', 'MOON JELLY HALL', 'DEEP BLUE ROOMS'],
  },
  bookshop: {
    label: 'Bookshop',
    open: [9, 20],
    sign: ['#22433c', '#f4e6c2'],
    ground: 'books',
    upper: 'flat',
    names: ['JUNIPER BOOKS', 'PAPER PLANE', 'FABLE'],
  },
  records: {
    label: 'Record shop',
    open: [10, 21],
    sign: ['#2b2440', '#ffcf6b'],
    ground: 'records',
    upper: 'flat',
    names: ['CEDAR RECORDS', 'B-SIDE'],
  },
  grocery: {
    label: 'Grocery',
    open: [6, 23],
    sign: ['#205a36', '#ffffff'],
    ground: 'grocery',
    upper: 'flat',
    names: ['NORTHLINE MARKET', 'ORCHARD CO.', 'DAILY BASKET'],
  },
  clothes: {
    label: 'Clothing store',
    open: [10, 20],
    sign: ['#22262b', '#f5efe4'],
    ground: 'clothes',
    upper: 'office',
    names: ['TERRA', 'CLOVER & THREAD', 'HORIZON GOODS'],
  },
  weapons: {
    label: 'Weapons store',
    open: [0, 24],
    sign: ['#3a1614', '#ffc24a'],
    ground: 'weapons',
    upper: 'flat',
    names: ['LOUD TOOLS', 'BANG & DAUGHTERS', 'HUMAN HOBBY SUPPLY'],
  },
  flowers: {
    label: 'Florist',
    open: [8, 19],
    sign: ['#6c3f57', '#ffe9ee'],
    ground: 'flowers',
    upper: 'flat',
    names: ['BLOOM ATELIER', 'WILDSTEM'],
  },
  barber: {
    label: 'Barber & salon',
    open: [9, 20],
    sign: ['#7c2230', '#ffffff'],
    ground: 'barber',
    upper: 'flat',
    names: ['SHARP & CO.', 'THE PARLOUR'],
  },
  laundromat: {
    label: 'Laundromat',
    open: [6, 24],
    sign: ['#1f5c7a', '#e9fbff'],
    ground: 'laundry',
    upper: 'flat',
    names: ['SPIN CYCLE', 'FRESH FOLD'],
  },
  arcade: {
    label: 'Arcade',
    open: [11, 24],
    sign: ['#251a4d', '#66f0ff'],
    ground: 'arcade',
    upper: 'office',
    names: ['PIXEL PIER', 'HIGH SCORE'],
  },
  clinic: {
    label: 'Clinic & pharmacy',
    open: [8, 20],
    sign: ['#0f6b5c', '#ffffff'],
    ground: 'clinic',
    upper: 'flat',
    names: ['CORNER CLINIC', 'WELLSPRING PHARMACY'],
  },
  hospital: {
    label: 'Hospital',
    open: [0, 24],
    sign: ['#a01f2b', '#ffffff'],
    ground: 'hospital',
    upper: 'ward',
    names: ['SUNBREAK GENERAL', 'ST. ALDER HOSPITAL'],
  },
  gym: {
    label: 'Gym',
    open: [5, 23],
    sign: ['#16181c', '#e6ff4d'],
    ground: 'gym',
    upper: 'office',
    names: ['IRON HARBOR GYM', 'PULSE FITNESS'],
  },
  office: {
    label: 'Offices',
    open: [7, 20],
    sign: ['#22323c', '#e8f1f4'],
    ground: 'lobby',
    upper: 'office',
    names: ['MERIDIAN TOWER', 'CIVIC EXCHANGE', 'STILLWATER GROUP', 'ARC STUDIOS'],
  },
  bank: {
    label: 'Bank',
    open: [9, 17],
    sign: ['#173a2c', '#e9cf8a'],
    ground: 'bank',
    upper: 'office',
    names: ['HARBOR TRUST', 'FIRST SUNBREAK BANK'],
  },
  hotel: {
    label: 'Hotel',
    open: [0, 24],
    sign: ['#3a2338', '#f4d79b'],
    ground: 'hotel',
    upper: 'rooms',
    names: ['HOTEL SOLANA', 'THE GROVE HOTEL', 'HARBOR HOUSE HOTEL'],
  },
  apartments: {
    label: 'Apartments',
    open: [0, 24],
    sign: ['#4b4438', '#f4e8d0'],
    ground: 'foyer',
    upper: 'flat',
    names: ['WILLOW COURT', 'THE LINDENS', 'CEDAR HOUSE', 'PARKSIDE FLATS'],
  },
  house: {
    label: 'Family home',
    open: [0, 24],
    ground: 'house',
    upper: 'bedrooms',
    names: ['NO. 12', 'NO. 27', 'NO. 34', 'NO. 8', 'NO. 41', 'NO. 19'],
  },
  school: {
    label: 'School',
    open: [8, 17],
    sign: ['#7b2f22', '#fff1d2'],
    ground: 'school',
    upper: 'school',
    names: ['MAPLE PRIMARY SCHOOL', 'EASTGATE SCHOOL'],
  },
  library: {
    label: 'Public library',
    open: [8, 21],
    sign: ['#2e3f52', '#f0e4c8'],
    ground: 'library',
    upper: 'library',
    names: ['SUNBREAK LIBRARY', 'ALDER READING ROOMS'],
  },
  museum: {
    label: 'Museum',
    open: [9, 19],
    sign: ['#2c2c2c', '#f0d9a0'],
    ground: 'museum',
    upper: 'museum',
    names: ['CITY MUSEUM OF ART', 'HARBOR GALLERY'],
  },
  theatre: {
    label: 'Theatre',
    open: [14, 24],
    sign: ['#6a1420', '#ffd97a'],
    ground: 'theatre',
    upper: 'office',
    names: ['THE ORPHEUM', 'LANTERN THEATRE'],
  },
  police: {
    label: 'Police station',
    open: [0, 24],
    sign: ['#17294f', '#ffffff'],
    ground: 'police',
    upper: 'office',
    names: ['POLICE · CENTRAL', 'POLICE · 4TH PRECINCT'],
  },
  fire: {
    label: 'Fire station',
    open: [0, 24],
    sign: ['#a3201b', '#ffffff'],
    ground: 'fire',
    upper: 'rooms',
    names: ['FIRE STATION 7', 'FIRE STATION 12'],
  },
  factory: {
    label: 'Factory',
    open: [6, 22],
    sign: ['#33413f', '#ffd27a'],
    ground: 'factory',
    upper: 'office',
    names: ['FOUNDRY WORKS', 'MESA MANUFACTURING'],
  },
  warehouse: {
    label: 'Warehouse',
    open: [5, 22],
    sign: ['#3c4a55', '#ffffff'],
    ground: 'warehouse',
    upper: 'office',
    names: ['FOUNDRY SUPPLY', 'DOCKLINE LOGISTICS'],
  },
  garage: {
    label: 'Auto repair',
    open: [7, 20],
    sign: ['#1d2c3f', '#ffb02e'],
    ground: 'garage',
    upper: 'office',
    names: ['PISTON BROS. AUTO', 'WRENCH & WHEEL'],
  },
  // A shop that has given up, and a building that is not finished. Neither is in MIX; change.js decides when.
  vacant: {
    label: 'Empty shop',
    open: [0, 0],
    sign: ['#6b675e', '#efe9da'],
    ground: 'shell',
    upper: 'flat',
    names: ['TO LET'],
  },
  site: {
    label: 'Building site',
    open: [7, 18],
    sign: ['#d8a21c', '#22262b'],
    ground: 'shell',
    upper: 'shell',
    names: ['UNDER CONSTRUCTION'],
  },
  // The seat of the mayor. Not in MIX either; cityhall.js builds it.
  cityhall: { label: 'City Hall', open: [8, 18], names: ['CITY HALL'] },
  // The prison; prison.js builds it.
  camp: { label: 'Army base', open: [0, 24], names: ['CAMP CORDIAL'] },
  stadium: { label: 'Stadium', open: [0, 24], names: ['SUNBREAK FIELD'] }, // stadium.js builds it
  prison: { label: 'Prison', open: [0, 24], names: ['THE GUEST HOUSE'] },
  // The player's own building. It is never in MIX; embassy.js builds it.
  embassy: { label: 'Your headquarters', open: [0, 24], names: ['THE EMBASSY'] },
};
// To add a use, let it take the place of a repeated one: a list of another length moves every other use in its districts.
const MIX = {
  loft: [
    'cafe',
    'apartments',
    'bookshop',
    'aquarium',
    'bakery',
    'barber',
    'weapons',
    'restaurant',
    'records',
    'hotel',
    'laundromat',
    'theatre',
  ],
  glass: ['office', 'hotel', 'bank', 'apartments', 'hospital', 'office', 'gym', 'office', 'apartments', 'clothes'],
  garden: [
    'house',
    'house',
    'house',
    'house',
    'house',
    'school',
    'house',
    'house',
    'house',
    'house',
    'cafe',
    'house',
    'house',
    'house',
    'clinic',
    'house',
    'house',
  ],
  industrial: ['factory', 'garage', 'warehouse', 'fire', 'warehouse', 'factory', 'aquarium', 'garage'],
  color: [
    'grocery',
    'restaurant',
    'clothes',
    'flowers',
    'weapons',
    'arcade',
    'cafe',
    'laundromat',
    'clinic',
    'bakery',
    'gym',
    'barber',
    'hotel',
    'records',
  ],
  stone: ['museum', 'library', 'police', 'bank', 'school', 'theatre', 'apartments', 'hospital', 'hotel', 'bookshop'],
};
// Uses its own hash stream: the block layout's random sequence is never touched.
export function assignUse(b, i, ix, iz, kind, hash) {
  const list = MIX[kind];
  let k = hash(ix * 7 + i * 3 + 1, iz * 5 + i, 4711);
  let use =
    list[((((ix * 2 + iz * 3) * (kind === 'garden' ? 4 : 3) + i + (k % 2)) % list.length) + list.length) % list.length];
  if (ix === 1 && iz === 0) use = ['cafe', 'bookshop'][i];
  if (ix === 0 && iz === -1) use = ['museum', 'office'][i];
  if (ix === -1 && iz === 0) use = 'hospital';
  b.use = use;
  const u = USES[use];
  b.purpose = u.label;
  b.name = u.names[k % u.names.length];
  b.seed = hash(ix * 31 + i, iz * 17 + i, 90210);
}
export const isOpen = (use, h) => {
  const [a, b] = USES[use].open;
  return a === b ? false /* never */ : a < b ? h >= a && h < b : h >= a || h < b;
};

// ---------- Furniture ----------
// Each item: [name,width,height,depth,build(I,r,o),options]. Local +z is the front. I.b = box, I.g = any geometry, I.spot = activity.
const pk = (r, a) => a[Math.floor(r() * a.length)],
  WOOD = [0x8a6240, 0xb48a5c, 0x6b4a32, 0xc7a67a, 0x9b7550],
  SOFT = [0x8b9690, 0x6f7b87, 0x9a6a5e, 0xbca888, 0x646c66, 0x8a7f88, 0x5c6e78],
  BOOK = [0x7d4a42, 0x4a6272, 0xb39a68, 0x5f7360, 0xddd4c0, 0x6a5a68, 0x3a3d43, 0xa87858];
const legs = (I, w, h, d, c = 0x33383b, m = 'metal', t = 0.05) => {
  for (const a of [-1, 1]) for (const b of [-1, 1]) I.b(a * (w / 2 - t), h / 2, b * (d / 2 - t), t, h, t, c, m);
};
const chair = (I, x, z, k, c, h = 0.46) =>
  as(I, 'Chair', () => {
    const s = Math.sin((k * Math.PI) / 2),
      q = Math.cos((k * Math.PI) / 2),
      odd = k % 2;
    I.b(x, h - 0.035, z, 0.43, 0.03, 0.43, 0x4a3324, 'wood');
    I.b(x, h + 0.005, z, 0.45, 0.075, 0.45, c, 'fabric');
    I.b(x - s * 0.2, h + 0.36, z - q * 0.2, odd ? 0.07 : 0.44, 0.36, odd ? 0.44 : 0.07, c, 'fabric');
    for (const e of [-0.17, 0.17])
      I.b(x - s * 0.21 + (odd ? 0 : e), h + 0.13, z - q * 0.21 + (odd ? e : 0), 0.028, 0.3, 0.028, 0x4a3324, 'wood');
    for (const a of [-0.18, 0.18])
      for (const b of [-0.18, 0.18])
        I.g('f_leg', x + a, (h - 0.04) / 2, z + b, 0.045, h - 0.04, 0.045, 0x4a3324, 'wood');
  });
// `thick` is about how thick one book is; big libraries take thicker ones, because each is a box of its own.
const books = (I, r, w, y, z, h = 0.26, thick = 0.05) => {
  let x = -w / 2 + 0.03;
  while (x < w / 2 - 0.05) {
    const t = 0.09 + r() * 0.13;
    if (r() < 0.9) {
      const A = r(),
        B = r(),
        c = pk(r, BOOK),
        q = tiny(A * 1e6 + B * 999),
        n = Math.max(1, Math.round(t / thick)),
        set = B < 0.35;
      let a = x;
      as(I, 'Book', () => {
        for (let i = 0; i < n; i++) {
          const l = (t - 0.006) * (set ? 1 / n : (0.8 + 0.4 * q()) / n),
            l1 = Math.min(l, x + t - a - 0.004),
            H = h * (set ? 0.9 : 0.68 + 0.32 * q());
          if (l1 < 0.012) break;
          I.b(
            a + l1 / 2,
            y + H / 2,
            z - 0.01 * q(),
            l1 - 0.004,
            H,
            0.16 + 0.03 * q(),
            set || !i ? c : pk(q, BOOK),
            'plain',
          );
          a += l1;
        }
      });
    }
    x += t;
  }
};
// What is drawn inside as() can be picked up and thrown (toss.js). Cups, plates, vases and fruit are found by their shape.
const as = (I, name, make) => (I.as ? I.as(name, make) : make());
const stack = (I, x, y, z, n, q) =>
  as(I, 'Books', () => {
    for (let i = 0; i < n; i++)
      I.b(
        x + (q() - 0.5) * 0.03,
        y + 0.016 + i * 0.032,
        z + (q() - 0.5) * 0.03,
        0.24 - 0.02 * q(),
        0.03,
        0.17,
        pk(q, BOOK),
        'plain',
        0,
        (q() - 0.5) * 0.5,
      );
  });
const tableLamp = (I, x, y, z, c = 0xb09060) =>
  as(I, 'Lamp', () => {
    I.g('f_vase', x, y + 0.11, z, 0.15, 0.22, 0.15, c, 'ceramic');
    I.g('cyl', x, y + 0.26, z, 0.018, 0.12, 0.018, 0xc9a24a, 'chrome');
    I.g('f_shade', x, y + 0.38, z, 0.3, 0.21, 0.3, 0xffe3b0, 'glow');
  });
const goods = (I, r, w, y, z, pal, h = 0.24) => {
  const n = Math.max(2, Math.round(w / 0.27));
  for (let i = 0; i < n; i++)
    if (r() < 0.9) {
      const c = pk(r, pal);
      as(I, 'Package', () =>
        r() < 0.4
          ? I.g('cyl', -w / 2 + ((i + 0.5) * w) / n, y + h * 0.45, z, 0.16, h * 0.9, 0.16, c, 'plain')
          : I.b(-w / 2 + ((i + 0.5) * w) / n, y + h * 0.45, z, 0.2, h * 0.9, 0.22, c, 'plain'),
      );
    }
};
const monitor = (I, x, y, z, c = 0x6fb4e8, w = 0.56) =>
  as(I, 'Monitor', () => {
    I.b(x, y + 0.3, z, w, 0.34, 0.03, 0x15181b, 'plain');
    const n = Math.abs(I.at * 7 + Math.round(x * 50) + (c & 255));
    I.g('pane', x, y + 0.3, z + 0.0165, w - 0.04, 0.3, 1, show(working(n), (n % 17) / 17), 'film');
    I.b(x, y + 0.08, z - 0.01, 0.05, 0.16, 0.04, 0x22262a, 'metal');
    I.b(x, y + 0.01, z, 0.22, 0.02, 0.16, 0x22262a, 'metal');
  });
const FOOD = [0xd84a32, 0xe9b83a, 0x4f9a4a, 0xf0ece0, 0x3a77b5, 0xd9793a, 0x8c4aa0];
export const ITEMS = {
  sofa: [
    'Sofa',
    2.1,
    0.84,
    0.92,
    (I, r, o) => {
      const c = o.c ?? pk(r, SOFT),
        q = tiny(c);
      I.b(0, 0.21, 0, 1.98, 0.2, 0.86, c, 'fabric');
      for (const k of [-1, 1]) {
        I.b(k * 0.42, 0.4, 0.07, 0.85, 0.22, 0.74, c, 'fabric');
        I.b(k * 0.42, 0.66, -0.25, 0.83, 0.5, 0.26, c, 'fabric', -0.14);
        I.b(k * 0.95, 0.4, 0.01, 0.24, 0.5, 0.9, c, 'fabric');
        for (const z of [-0.34, 0.34]) I.g('f_leg', k * 0.88, 0.06, z, 0.07, 0.12, 0.07, 0x4a3324, 'wood');
        I.g('f_pillow', k * 0.68, 0.67, -0.06, 0.44, 0.42, 0.2, pk(r, BOOK), 'fabric', -0.32, k * -0.3);
      }
      const t = pk(q, [0xe6dcc6, 0xb5654a, 0xc9a24a, 0x8fa3a8]);
      I.b(-0.95, 0.655, 0.1, 0.27, 0.03, 0.46, t, 'fabric');
      I.b(-1.075, 0.45, 0.1, 0.02, 0.4, 0.46, t, 'fabric');
      for (let i = 0; i < 8; i++) I.b(-1.075, 0.24, -0.1 + i * 0.057, 0.012, 0.07, 0.012, t, 'plain');
      for (const k of [-1, 1]) I.spot(o.act || 'tv', k * 0.44, 0.06, 0, { h: 0.48, front: 0.75 });
    },
    { fc: 0.7 },
  ],
  armchair: [
    'Armchair',
    0.92,
    0.92,
    0.9,
    (I, r, o) => {
      const c = o.c ?? pk(r, SOFT);
      I.b(0, 0.24, 0.01, 0.84, 0.22, 0.8, c, 'fabric');
      I.b(0, 0.42, 0.08, 0.6, 0.2, 0.68, c, 'fabric');
      I.b(0, 0.7, -0.3, 0.84, 0.66, 0.22, c, 'fabric', -0.1);
      for (const k of [-1, 1]) {
        I.b(k * 0.37, 0.44, 0.03, 0.19, 0.42, 0.8, c, 'fabric');
        I.b(k * 0.36, 0.78, -0.2, 0.14, 0.38, 0.24, c, 'fabric');
        for (const z of [-0.32, 0.34]) I.g('f_leg', k * 0.36, 0.07, z, 0.06, 0.14, 0.06, 0x4a3324, 'wood');
      }
      I.g('f_pillow', 0.02, 0.62, -0.1, 0.42, 0.34, 0.17, 0xe6dcc6, 'fabric', -0.28);
      I.spot(o.act || 'read', 0, 0.06, 0, { h: 0.48, front: 0.7 });
    },
    { fc: 0.6 },
  ],
  coffee: [
    'Coffee table',
    1.1,
    0.42,
    0.6,
    (I, r) => {
      const c = pk(r, WOOD),
        k = pk(r, BOOK),
        q = tiny(c + k);
      I.b(0, 0.4, 0, 1.1, 0.04, 0.6, c, 'wood');
      I.b(0, 0.36, 0, 1.02, 0.05, 0.52, c, 'wood');
      I.b(0, 0.14, 0, 0.98, 0.025, 0.48, c, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.47, 0.19, b * 0.23, 0.06, 0.38, 0.06, c, 'wood');
      I.b(-0.27, 0.436, 0.05, 0.28, 0.03, 0.21, k, 'plain', 0, 0.2);
      stack(I, -0.26, 0.451, 0.05, 2, q);
      stack(I, 0.2, 0.152, 0, 4, q);
      I.g('f_bowl', 0.22, 0.455, -0.08, 0.26, 0.08, 0.26, 0xe6ddcb, 'ceramic');
      for (let i = 0; i < 4; i++)
        I.g(
          'ball',
          0.19 + (i % 2) * 0.075,
          0.485,
          -0.11 + (i >> 1) * 0.07,
          0.075,
          0.07,
          0.075,
          i % 3 ? 0xd9793a : 0xb8402e,
          'plain',
        );
      I.g('cyl', 0.42, 0.465, 0.13, 0.07, 0.09, 0.07, 0xf1eee6, 'ceramic');
      I.g('cyl', 0.02, 0.45, 0.17, 0.07, 0.06, 0.07, 0xd8c9a8, 'plain');
    },
  ],
  tv: [
    'Television',
    1.7,
    1.35,
    0.42,
    (I, r) => {
      const c = pk(r, WOOD);
      I.b(0, 0.28, 0, 1.7, 0.32, 0.4, c, 'wood');
      for (const k of [-1, 0, 1]) {
        I.b(k * 0.56, 0.28, 0.205, 0.53, 0.26, 0.012, c, 'wood');
        I.b(k * 0.56, 0.36, 0.216, 0.14, 0.014, 0.014, 0xc9a24a, 'chrome');
      }
      for (const a of [-1, 1])
        for (const b of [-0.14, 0.14]) I.g('f_leg', a * 0.76, 0.06, b, 0.05, 0.12, 0.05, 0x3a2a1e, 'wood');
      I.b(0, 0.98, -0.04, 1.42, 0.8, 0.035, 0x0c0d0f, 'plain');
      I.b(0, 0.5, -0.04, 0.42, 0.02, 0.2, 0x15181b, 'metal');
      I.b(0, 0.53, -0.05, 0.06, 0.1, 0.03, 0x15181b, 'metal');
      I.b(0, 0.475, 0.12, 0.8, 0.07, 0.08, 0x1b1e21, 'plain');
      const sky = pk(r, [0x5aa0d8, 0xe0a060, 0x6fc08a]),
        z = -0.018;
      I.b(0, 0.98, z, 1.36, 0.74, 0.008, sky, 'screen');
      I.g('cyl', 0.32, 1.12, z + 0.005, 0.17, 0.004, 0.17, 0xfff2cf, 'screen', Math.PI / 2);
      for (const [x, w, h, d] of [
        [-0.4, 0.52, 0.26, 0.5],
        [0.28, 0.7, 0.2, 0.42],
        [0, 1.36, 0.12, 0.28],
      ])
        I.b(
          x,
          0.612 + h / 2,
          z + 0.006 + (0.5 - d) * 0.012,
          w,
          h,
          0.004,
          [16, 8, 0].reduce((n, k) => n | (Math.round(((sky >> k) & 255) * d) << k), 0),
          'screen',
        );
      I.g('f_vase', -0.74, 0.56, 0.05, 0.13, 0.24, 0.13, 0x7f9aa0, 'ceramic');
      I.g('f_fern', -0.74, 0.8, 0.05, 0.42, 0.3, 0.42, 0x7b8f58, 'fabric');
      stack(I, 0.7, 0.44, 0.04, 3, tiny(sky));
    },
  ],
  bed: [
    'Bed',
    1.62,
    1.05,
    2.12,
    (I, r, o) => {
      const c = o.c ?? pk(r, [0x6f8aa0, 0xb98f7d, 0x8fa088, 0xd8cfbd, 0x59627a]),
        a = pk(r, WOOD),
        e = pk(r, WOOD),
        t = [0xe6dcc6, 0xc98a5a, 0x7a8a94][c % 3];
      I.b(0, 0.22, 0.02, 1.6, 0.16, 2.04, a, 'wood');
      for (const k of [-1, 1])
        for (const z of [-0.92, 0.94]) I.g('f_leg', k * 0.72, 0.07, z, 0.08, 0.14, 0.08, a, 'wood');
      I.b(0, 0.38, 0.03, 1.56, 0.26, 2.02, 0xf3efe6, 'fabric');
      I.b(0, 0.47, 0.36, 1.7, 0.26, 1.42, c, 'fabric');
      I.b(0, 0.575, -0.24, 1.66, 0.07, 0.34, 0xfaf6ec, 'fabric');
      I.b(0, 0.545, 0.74, 1.73, 0.17, 0.46, t, 'fabric');
      I.b(0, 0.62, -1.03, 1.64, 0.9, 0.05, e, 'wood');
      for (let i = 0; i < 4; i++) I.b(-0.6 + i * 0.4, 0.76, -0.98, 0.41, 0.56, 0.12, c, 'fabric');
      for (const k of [-1, 1]) {
        I.b(k * 0.38, 0.62, -0.8, 0.66, 0.2, 0.42, 0xfaf8f2, 'fabric', -0.45);
        I.g('f_pillow', k * 0.33, 0.68, -0.58, 0.44, 0.4, 0.18, t, 'fabric', -0.7, k * 0.12);
      }
      I.spot('sleep', 0.37, 0.02, 0, { h: 0.52, front: 0, side: 1.15 });
    },
    { fc: 0.2 },
  ],
  nightstand: [
    'Nightstand',
    0.48,
    0.95,
    0.42,
    (I, r) => {
      const c = pk(r, WOOD);
      I.b(0, 0.34, 0, 0.46, 0.36, 0.4, c, 'wood');
      I.b(0, 0.53, 0, 0.49, 0.03, 0.43, c, 'wood');
      for (const y of [0.26, 0.43]) {
        I.b(0, y, 0.203, 0.41, 0.145, 0.012, c, 'wood');
        I.g('ball', 0, y, 0.22, 0.035, 0.035, 0.035, 0xc9a24a, 'chrome');
      }
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.19, 0.08, b * 0.16, 0.045, 0.16, 0.045, c, 'wood');
      tableLamp(I, -0.08, 0.545, -0.06, [0x7f9aa0, 0xd8cdb8, 0xa8664a][c % 3]);
      stack(I, 0.12, 0.545, 0.08, 2, tiny(c));
    },
  ],
  wardrobe: [
    'Wardrobe',
    1.5,
    2.1,
    0.62,
    (I, r) => {
      const c = pk(r, WOOD);
      I.b(0, 1.08, -0.01, 1.46, 1.92, 0.56, c, 'wood');
      I.b(0, 0.07, 0, 1.4, 0.14, 0.5, 0x2f241b, 'plain');
      I.b(0, 2.07, 0, 1.52, 0.08, 0.62, c, 'wood');
      I.b(0, 2.01, 0, 1.48, 0.05, 0.59, c, 'wood');
      for (const k of [-1, 1]) {
        I.b(k * 0.365, 1.08, 0.28, 0.715, 1.82, 0.03, c, 'wood');
        for (const [y, h] of [
          [1.52, 0.78],
          [0.62, 0.76],
        ]) {
          for (const e of [-1, 1]) {
            I.b(k * 0.365 + e * 0.27, y, 0.3, 0.05, h, 0.022, c, 'wood');
            I.b(k * 0.365, y + (e * h) / 2, 0.3, 0.59, 0.05, 0.022, c, 'wood');
          }
        }
        I.g('cyl', k * 0.06, 1.1, 0.325, 0.018, 0.26, 0.018, 0xc9a24a, 'chrome');
      }
      I.b(-0.35, 2.21, -0.02, 0.52, 0.2, 0.38, 0xc9b590, 'fabric');
      I.spot('browse', 0, 0.72, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
  dresser: [
    'Dresser',
    1.2,
    0.95,
    0.5,
    (I, r) => {
      const c = pk(r, WOOD);
      I.b(0, 0.5, 0, 1.16, 0.76, 0.46, c, 'wood');
      I.b(0, 0.89, 0, 1.22, 0.035, 0.5, c, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.52, 0.07, b * 0.18, 0.055, 0.14, 0.055, c, 'wood');
      for (let i = 0; i < 3; i++)
        for (const k of [-1, 1]) {
          I.b(k * 0.285, 0.26 + i * 0.245, 0.235, 0.545, 0.225, 0.018, c, 'wood');
          I.g('ball', k * 0.285, 0.26 + i * 0.245, 0.255, 0.034, 0.034, 0.034, 0xc9a24a, 'chrome');
        }
      I.g('f_disc', 0, 1.42, -0.215, 0.86, 0.03, 0.86, 0xc9a24a, 'wood', Math.PI / 2);
      I.g('f_disc', 0, 1.42, -0.196, 0.79, 0.012, 0.79, 0xcfdde0, 'chrome', Math.PI / 2);
      tableLamp(I, -0.44, 0.905, -0.05, 0xd8cdb8);
      I.g('f_vase', 0.42, 1.0, -0.04, 0.13, 0.19, 0.13, 0x9a6a5e, 'ceramic');
      I.g('f_fern', 0.42, 1.19, -0.04, 0.34, 0.26, 0.34, 0xb0935e, 'fabric');
      I.b(0.14, 0.935, 0.08, 0.22, 0.05, 0.15, 0xe6dcc6, 'fabric');
      for (let i = 0; i < 3; i++)
        I.g(
          'cyl',
          -0.16 + i * 0.08,
          0.945,
          0.1,
          0.04,
          0.05 + i * 0.02,
          0.04,
          [0xd9a25a, 0x8fb0b8, 0xc98a9a][i],
          'ceramic',
        );
    },
  ],
  desk: [
    'Desk',
    1.5,
    1.18,
    1.45,
    (I, r, o) => {
      const c = o.c ?? pk(r, WOOD);
      I.b(0, 0.73, -0.3, 1.5, 0.045, 0.74, c, 'wood');
      for (const k of [-1, 1]) I.b(k * 0.7, 0.36, -0.3, 0.05, 0.7, 0.68, 0xd8d9d6, 'metal');
      monitor(I, -0.1, 0.75, -0.46, pk(r, [0x7fc0ee, 0xf0f3f5, 0x9ce0b0, 0x2f5d8c]));
      I.b(-0.08, 0.765, -0.16, 0.44, 0.02, 0.15, 0x2a2d30, 'plain');
      I.g('cyl', 0.52, 0.8, -0.25, 0.08, 0.1, 0.08, pk(r, BOOK), 'ceramic');
      I.b(0.5, 0.765, -0.45, 0.24, 0.02, 0.3, 0xf5f3ec, 'plain');
      officeChair(I, 0, 0.38);
      clutter(I);
      I.spot('type', 0, 0.36, 2, { h: 0.5, front: -0.75, staff: o.staff, role: o.role });
    },
  ],
  bookshelf: [
    'Bookshelf',
    1.6,
    2.15,
    0.38,
    (I, r, o) => {
      const c = o.c ?? pk(r, WOOD);
      I.b(0, 1.07, -0.17, 1.6, 2.14, 0.03, c, 'wood');
      for (const k of [-1, 1]) I.b(k * 0.785, 1.07, 0, 0.04, 2.14, 0.36, c, 'wood');
      for (let i = 0; i < 6; i++) {
        I.b(0, 0.06 + i * 0.41, 0, 1.55, 0.035, 0.36, c, 'wood');
        if (i < 5) books(I, r, 1.5, 0.08 + i * 0.41, 0.02);
      }
      I.spot('shelf', 0, 0.72, 2, { front: 0 });
    },
    { fc: 0.85 },
  ],
  stacks: [
    'Library stack',
    2.4,
    2.15,
    0.62,
    (I, r, o) => {
      const c = o.c ?? 0x6b4a32;
      I.b(0, 1.07, 0, 2.4, 2.14, 0.04, c, 'wood');
      for (const k of [-1, 1]) I.b(k * 1.18, 1.07, 0, 0.05, 2.14, 0.6, c, 'wood');
      for (let i = 0; i < 5; i++) {
        I.b(0, 0.08 + i * 0.42, 0, 2.32, 0.035, 0.58, c, 'wood');
        for (const k of [-0.16, 0.16]) if (i < 5) books(I, r, 2.26, 0.1 + i * 0.42, k, 0.26, 0.08);
      }
      I.spot('shelf', -0.5, 0.8, 2, { front: 0 });
      I.spot('shelf', 0.5, -0.8, 0, { front: 0 });
    },
    { fc: 0.8, bc: 0.8 },
  ],
  kitchen: [
    'Kitchen',
    3.2,
    2.3,
    0.66,
    (I, r) => {
      const c = pk(r, [0xe9e6dc, 0x4f6a62, 0x51637a, 0xc9b08a]),
        top = pk(r, [0xe8e5de, 0x3a3c3e, 0xb99b72]),
        q = tiny(c + top),
        G = 0xc9a24a,
        front = (x, y, w, h, z) => {
          I.b(x, y, z, w, h, 0.018, c, 'paint');
          for (const e of [-1, 1]) {
            I.b(x + e * (w / 2 - 0.03), y, z + 0.012, 0.055, h, 0.014, c, 'paint');
            I.b(x, y + e * (h / 2 - 0.03), z + 0.012, w - 0.11, 0.055, 0.014, c, 'paint');
          }
        };
      I.b(0, 0.48, -0.01, 3.2, 0.76, 0.6, c, 'paint');
      I.b(0, 0.05, -0.03, 3.16, 0.1, 0.52, 0x24282a, 'plain');
      I.b(0, 0.89, 0.01, 3.24, 0.05, 0.66, top, 'marble');
      for (let i = 0; i < 5; i++) {
        const x = -1.28 + i * 0.64;
        if (i === 1) continue;
        front(x, 0.74, 0.6, 0.2, 0.298);
        front(x, 0.37, 0.6, 0.5, 0.298);
        I.g('cyl', x, 0.74, 0.33, 0.014, 0.2, 0.014, G, 'chrome', 0, 0, Math.PI / 2);
        I.g('cyl', x + 0.22, 0.46, 0.33, 0.014, 0.2, 0.014, G, 'chrome');
      }
      I.b(-0.64, 0.46, 0.3, 0.6, 0.72, 0.02, 0x2a2d30, 'metal');
      I.b(-0.64, 0.42, 0.313, 0.48, 0.4, 0.008, 0x0d0f10, 'ceramic');
      I.g('cyl', -0.64, 0.68, 0.345, 0.018, 0.5, 0.018, 0xd9dcde, 'chrome', 0, 0, Math.PI / 2);
      for (let i = 0; i < 4; i++)
        I.g('cyl', -0.85 + i * 0.14, 0.77, 0.32, 0.045, 0.03, 0.045, 0xd9dcde, 'chrome', Math.PI / 2);
      I.b(-0.64, 0.922, 0.02, 0.6, 0.016, 0.52, 0x0f1112, 'ceramic');
      for (const a of [-0.15, 0.15])
        for (const b of [-0.13, 0.13]) {
          I.g('cyl', -0.64 + a, 0.934, b, 0.19, 0.008, 0.19, 0x3a3d40, 'metal');
          for (const w of [0, 1]) I.b(-0.64 + a, 0.944, b, w ? 0.2 : 0.018, 0.012, w ? 0.018 : 0.2, 0x1c1e20, 'metal');
        }
      I.g('cyl', -0.79, 1.02, -0.13, 0.25, 0.15, 0.25, 0xb85a34, 'metal');
      I.g('cyl', -0.79, 1.1, -0.13, 0.26, 0.015, 0.26, 0xb8bcbe, 'chrome');
      I.g('ball', -0.79, 1.12, -0.13, 0.04, 0.04, 0.04, 0x1c1e20, 'plain');
      I.g('f_bowl', -0.49, 0.975, 0.13, 0.28, 0.06, 0.28, 0x24282a, 'metal');
      I.b(-0.49, 0.99, 0.38, 0.028, 0.018, 0.24, 0x24282a, 'plain');
      I.b(0.75, 0.905, 0.02, 0.6, 0.03, 0.46, 0xb8bcbe, 'chrome');
      I.b(0.75, 0.918, 0.02, 0.52, 0.008, 0.38, 0x6b7276, 'metal');
      I.g('cyl', 0.75, 1.06, -0.22, 0.028, 0.3, 0.028, G, 'chrome');
      I.g('cyl', 0.75, 1.21, -0.13, 0.026, 0.2, 0.026, G, 'chrome', Math.PI / 2);
      I.g('cyl', 0.75, 1.18, -0.03, 0.022, 0.06, 0.022, G, 'chrome');
      for (const k of [-1.24, 0.1, 0.88]) {
        const w = k < 0 ? 0.7 : 0.76;
        I.b(k, 1.87, -0.16, w, 0.72, 0.32, c, 'paint');
        front(k - w / 4, 1.87, w / 2 - 0.01, 0.7, 0.008);
        front(k + w / 4, 1.87, w / 2 - 0.01, 0.7, 0.008);
        for (const e of [-1, 1]) I.g('cyl', k + e * 0.045, 1.64, 0.04, 0.012, 0.14, 0.012, G, 'chrome');
        I.b(k, 1.5, -0.1, w - 0.1, 0.012, 0.05, 0xffe6bd, 'glow');
      }
      I.b(-0.62, 1.66, -0.1, 0.62, 0.1, 0.44, 0xb8bcbe, 'metal');
      I.b(-0.62, 1.96, -0.18, 0.28, 0.56, 0.26, 0xb8bcbe, 'metal');
      I.b(0, 1.2, -0.305, 3.2, 0.6, 0.02, 0xf4f2ea, 'tiles');
      I.b(1.4, 1.62, -0.18, 0.34, 0.025, 0.24, 0x9b7550, 'wood');
      I.b(1.4, 1.95, -0.18, 0.34, 0.025, 0.24, 0x9b7550, 'wood');
      for (let i = 0; i < 3; i++) {
        I.g('cyl', 1.3 + i * 0.1, 1.68, -0.17, 0.075, 0.1, 0.075, pk(q, [0xe6ddcb, 0x7f9aa0, 0xb5654a]), 'ceramic');
        I.g('cyl', 1.3 + i * 0.1, 2.02, -0.17, 0.08, 0.12, 0.08, pk(q, [0xd9b56a, 0x8a5a34, 0xc9d0b0]), 'ceramic');
      }
      I.b(-1.38, 1.03, -0.1, 0.13, 0.22, 0.12, 0x8a6240, 'wood');
      for (let i = 0; i < 4; i++) I.b(-1.42 + i * 0.028, 1.16, -0.1, 0.016, 0.09, 0.022, 0x1c1e20, 'plain');
      I.b(-1.14, 1.1, -0.24, 0.26, 0.36, 0.022, 0xb48a5c, 'wood', -0.12);
      I.g('f_vase', -0.08, 1.0, -0.18, 0.13, 0.19, 0.13, 0xe6ddcb, 'ceramic');
      for (let i = 0; i < 5; i++)
        I.g(
          'cyl',
          -0.1 + i * 0.012,
          1.14,
          -0.19 + (i % 2) * 0.03,
          0.014,
          0.24,
          0.014,
          pk(q, WOOD),
          'wood',
          (i - 2) * 0.05,
          0,
          (2 - i) * 0.12,
        );
      I.g('f_bowl', 0.26, 0.965, 0.02, 0.3, 0.11, 0.3, 0x7f9aa0, 'ceramic');
      for (let i = 0; i < 5; i++)
        I.g(
          'ball',
          0.2 + (i % 3) * 0.065,
          1.01 + (i > 2 ? 0.03 : 0),
          -0.03 + (i >> 1) * 0.05,
          0.075,
          0.075,
          0.075,
          [0xe9b83a, 0x7fa04a, 0xd9793a][i % 3],
          'plain',
        );
      I.g('f_pot', 1.28, 0.98, -0.06, 0.15, 0.14, 0.15, 0xb5714c, 'ceramic');
      I.g('f_fern', 1.28, 1.14, -0.06, 0.36, 0.26, 0.36, 0x5e8a46, 'fabric');
      I.g('f_block', 0.75, 0.62, 0.345, 0.26, 0.34, 0.012, 0xd8705a, 'carpet');
      I.spot('cook', -0.75, 0.72, 2, { front: 0 });
      I.spot('wash', 0.75, 0.72, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  fridge: [
    'Refrigerator',
    0.78,
    1.85,
    0.72,
    (I) => {
      I.b(0, 0.94, -0.03, 0.76, 1.8, 0.62, 0x9fa5a8, 'metal');
      I.b(0, 0.37, 0.3, 0.75, 0.62, 0.06, 0xc9cdcf, 'metal');
      for (const k of [-1, 1]) {
        I.b(k * 0.19, 1.27, 0.3, 0.37, 1.14, 0.06, 0xc9cdcf, 'metal');
        I.g('cyl', k * 0.045, 1.2, 0.355, 0.018, 0.62, 0.018, 0xe6e8e9, 'chrome');
      }
      I.g('cyl', 0, 0.62, 0.355, 0.018, 0.52, 0.018, 0xe6e8e9, 'chrome', 0, 0, Math.PI / 2);
      for (const [x, y, w, h, c] of [
        [-0.22, 1.52, 0.15, 0.2, 0xf5f1e4],
        [-0.26, 1.27, 0.11, 0.11, 0xe9c95a],
        [0.24, 1.45, 0.18, 0.13, 0x9fc6d8],
        [0.2, 1.24, 0.12, 0.15, 0xe0a89a],
      ]) {
        I.b(x, y, 0.333, w, h, 0.003, c, 'plain', 0, 0, (x * y) % 0.12);
        I.g('ball', x, y + h * 0.38, 0.337, 0.022, 0.022, 0.014, 0xb8402e, 'plain');
      }
      I.b(0.24, 1.42, 0.336, 0.1, 0.03, 0.002, 0xd9793a, 'plain');
      I.b(-0.22, 1.5, 0.336, 0.09, 0.09, 0.002, 0x6d9a5a, 'plain');
      I.b(0, 0.03, 0, 0.7, 0.06, 0.56, 0x24282a, 'plain');
    },
    { fc: 0.6 },
  ],
  dining: [
    'Dining table',
    1.9,
    0.8,
    2.3,
    (I, r) => {
      const c = pk(r, WOOD),
        s = pk(r, SOFT);
      I.b(0, 0.745, 0, 1.76, 0.04, 0.98, c, 'wood');
      I.b(0, 0.69, 0, 1.56, 0.08, 0.78, c, 'wood');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('f_leg', a * 0.76, 0.36, b * 0.38, 0.09, 0.72, 0.09, c, 'wood');
      I.b(0, 0.768, 0, 1.7, 0.008, 0.3, 0xe6dcc6, 'fabric');
      I.g('f_vase', 0, 0.88, 0, 0.17, 0.23, 0.17, 0x7a9a8a, 'ceramic');
      I.g('f_fern', 0, 1.1, 0, 0.46, 0.34, 0.46, 0x7f9b55, 'fabric');
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05;
        I.g(
          'ball',
          Math.cos(a) * 0.11,
          1.12 + (i % 3) * 0.04,
          Math.sin(a) * 0.11,
          0.065,
          0.06,
          0.065,
          [0xe0a89a, 0xf4ead2, 0xd8705a][i % 3],
          'plain',
        );
      }
      for (const x of [-0.28, 0.28]) {
        I.g('cyl', x, 0.8, 0, 0.07, 0.05, 0.07, 0xc9a24a, 'chrome');
        I.g('cyl', x, 0.9, 0, 0.022, 0.17, 0.022, 0xf4ead2, 'plain');
      }
      for (const x of [-0.45, 0.45])
        for (const k of [-1, 1]) {
          chair(I, x, k * 0.8, k < 0 ? 0 : 2, s);
          I.b(x, 0.77, k * 0.31, 0.4, 0.006, 0.29, s, 'fabric');
          I.g('cyl', x, 0.778, k * 0.31, 0.25, 0.012, 0.25, 0xf6f4ee, 'ceramic');
          I.g('f_bowl', x, 0.8, k * 0.31, 0.16, 0.05, 0.16, 0xdfe6e2, 'ceramic');
          for (const e of [-1, 1]) I.b(x + e * 0.155, 0.777, k * 0.31, 0.016, 0.005, 0.17, 0xd9dcde, 'chrome');
          I.g('cyl', x + k * 0.17, 0.82, k * 0.17, 0.06, 0.1, 0.06, 0xcfe0e2, 'chrome');
          I.spot('eat', x, k * 0.78, k < 0 ? 0 : 2, { h: 0.49, front: -0.6 });
        }
    },
  ],
  bathtub: [
    'Bathtub',
    1.7,
    0.6,
    0.78,
    (I) => {
      I.g('f_tub', 0, 0.35, 0, 1.66, 0.54, 0.76, 0xf6f5f1, 'ceramic');
      I.g('cyl', 0, 0.46, 0, 1.32, 0.02, 0.58, 0xa9d0d8, 'water');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.g('ball', a * 0.58, 0.06, b * 0.24, 0.1, 0.13, 0.1, 0xc9a24a, 'chrome');
      for (let i = 0; i < 14; i++)
        I.g(
          'ball',
          0.38 + Math.cos(i * 2.4) * 0.05 * Math.sqrt(i) * 0.9,
          0.475,
          Math.sin(i * 2.4) * 0.05 * Math.sqrt(i),
          0.12,
          0.07,
          0.12,
          0xffffff,
          'plain',
        );
      I.g('cyl', -0.79, 0.55, 0, 0.03, 0.74, 0.03, 0xc9a24a, 'chrome');
      I.g('cyl', -0.7, 0.9, 0, 0.028, 0.2, 0.028, 0xc9a24a, 'chrome', 0, 0, Math.PI / 2);
      I.b(0.12, 0.63, 0, 0.2, 0.022, 0.8, 0x9b7550, 'wood');
      I.g('cyl', 0.12, 0.68, -0.18, 0.06, 0.08, 0.06, 0xf4ead2, 'plain');
      I.b(0.12, 0.655, 0.1, 0.13, 0.03, 0.18, 0x7f9aa0, 'fabric');
    },
  ],
  toilet: [
    'Toilet',
    0.46,
    0.8,
    0.68,
    (I) => {
      I.g('f_pot', 0, 0.21, 0.06, 0.36, 0.42, 0.5, 0xf6f5f1, 'ceramic');
      I.g('cyl', 0, 0.425, 0.08, 0.41, 0.035, 0.52, 0xffffff, 'ceramic');
      I.b(0, 0.62, -0.25, 0.42, 0.36, 0.17, 0xf6f5f1, 'ceramic');
      I.b(0, 0.81, -0.25, 0.45, 0.03, 0.2, 0xffffff, 'ceramic');
      I.g('cyl', 0, 0.83, -0.25, 0.06, 0.02, 0.06, 0xc9cdcf, 'chrome');
    },
    { fc: 0.5 },
  ],
  basin: [
    'Wash basin',
    0.8,
    1.9,
    0.5,
    (I) => {
      I.b(0, 0.44, -0.01, 0.78, 0.72, 0.44, 0x5f7a78, 'paint');
      I.b(0, 0.04, -0.03, 0.72, 0.08, 0.36, 0x24282a, 'plain');
      for (const k of [-1, 1]) {
        I.b(k * 0.195, 0.44, 0.215, 0.37, 0.66, 0.018, 0x5f7a78, 'paint');
        I.g('ball', k * 0.04, 0.52, 0.235, 0.03, 0.03, 0.03, 0xc9a24a, 'chrome');
      }
      I.b(0, 0.82, 0, 0.82, 0.035, 0.5, 0xf0ece2, 'marble');
      I.g('f_bowl', 0.02, 0.9, 0.02, 0.46, 0.13, 0.36, 0xffffff, 'ceramic');
      I.g('cyl', 0.02, 0.96, -0.19, 0.026, 0.26, 0.026, 0xc9a24a, 'chrome');
      I.g('cyl', 0.02, 1.08, -0.13, 0.024, 0.14, 0.024, 0xc9a24a, 'chrome', Math.PI / 2);
      I.g('cyl', -0.31, 0.9, 0.02, 0.06, 0.13, 0.06, 0xb5654a, 'ceramic');
      I.g('cyl', 0.33, 0.88, 0.02, 0.07, 0.09, 0.07, 0xdfe6e2, 'ceramic');
      for (const e of [-1, 1])
        I.g(
          'cyl',
          0.33 + e * 0.012,
          0.95,
          0.02,
          0.01,
          0.15,
          0.01,
          e < 0 ? 0x4a90b8 : 0xd8705a,
          'plain',
          0,
          0,
          e * -0.14,
        );
      I.g('f_disc', 0, 1.55, -0.225, 0.72, 0.03, 0.84, 0xc9a24a, 'wood', Math.PI / 2);
      I.g('f_disc', 0, 1.55, -0.206, 0.66, 0.012, 0.78, 0xcfdde0, 'chrome', Math.PI / 2);
      for (const k of [-1, 1]) I.g('ball', k * 0.47, 1.62, -0.17, 0.12, 0.15, 0.12, 0xffe9c8, 'glow');
      I.spot('wash', 0, 0.6, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
  rug: [
    'Rug',
    2.6,
    0.02,
    1.8,
    (I, r) => {
      const c = pk(r, [0x8a4a42, 0x47606e, 0xb99a6c, 0x6d7a5a, 0xcfc4ae]),
        L = 0xe0d5be,
        dk = [16, 8, 0].reduce((n, k) => n | (Math.round(((c >> k) & 255) * 0.62) << k), 0);
      I.b(0, 0.022, 0, 2.5, 0.018, 1.8, c, 'carpet');
      I.b(0, 0.0245, 0, 2.36, 0.018, 1.66, L, 'carpet');
      I.b(0, 0.027, 0, 2.26, 0.018, 1.56, dk, 'carpet');
      I.b(0, 0.0295, 0, 1.96, 0.018, 1.26, L, 'carpet');
      I.b(0, 0.032, 0, 1.88, 0.018, 1.18, c, 'carpet');
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * 0.58;
        for (const [w, q, y] of [
          [0.5, L, 0.0345],
          [0.38, dk, 0.037],
          [0.2, L, 0.0395],
        ])
          I.b(x, y, 0, w, 0.018, w, q, 'carpet', 0, Math.PI / 4);
      }
      for (let i = 0; i < 10; i++)
        for (const k of [-1, 1])
          I.b(-0.945 + i * 0.21, 0.0305, k * 0.71, 0.09, 0.018, 0.09, i % 2 ? c : L, 'carpet', 0, Math.PI / 4);
      for (let i = 0; i < 30; i++)
        for (const k of [-1, 1]) I.b(k * 1.285, 0.018, -0.87 + i * 0.06, 0.075, 0.008, 0.02, L, 'carpet');
    },
    { ghost: 1 },
  ],
  plant: [
    'House plant',
    0.6,
    1.5,
    0.6,
    (I, r) => {
      const p = pk(r, [0xe8e4da, 0xb5714c, 0x3d4346]),
        c = pk(r, [0x5e8a46, 0x7a9c50, 0x4c7446]);
      I.g('f_pot', 0, 0.19, 0, 0.44, 0.38, 0.44, p, 'ceramic');
      I.g('cyl', 0, 0.35, 0, 0.37, 0.02, 0.37, 0x3a2a1e, 'fabric');
      if (c === 0x7a9c50) {
        for (const [x, z, a] of [
          [0, 0, 0.05],
          [0.06, 0.04, -0.12],
          [-0.05, 0.05, 0.16],
        ])
          I.g('cyl', x, 0.62, z, 0.025, 0.6, 0.025, 0x6a4b33, 'wood', a, 0, a);
        I.g('leaf', 0, 1.08, 0, 0.85, 0.9, 0.85, c, 'leaf');
      } else if (c === 0x5e8a46) {
        I.g('f_fig', 0, 0.84, 0, 1.15, 1.1, 1.15, c, 'fabric');
        I.g('f_fig', 0, 0.68, 0, 0.85, 0.72, 0.85, 0x739c55, 'fabric', 0, 1.1);
      } else {
        I.g('f_fern', 0, 0.86, 0, 1.1, 1.05, 1.1, c, 'fabric');
        I.g('f_fern', 0, 0.72, 0, 0.8, 0.8, 0.8, 0x5f8a50, 'fabric', 0, 0.7);
      }
    },
  ],
  lampstand: [
    'Floor lamp',
    0.4,
    1.65,
    0.4,
    (I) => {
      for (let i = 0; i < 3; i++) {
        const a = i * 2.094 + 0.4;
        I.g(
          'cyl',
          Math.sin(a) * 0.1,
          0.66,
          Math.cos(a) * 0.1,
          0.026,
          1.34,
          0.026,
          0x8a6240,
          'wood',
          -Math.cos(a) * 0.13,
          0,
          Math.sin(a) * 0.13,
        );
      }
      I.g('cyl', 0, 1.3, 0, 0.07, 0.06, 0.07, 0xc9a24a, 'chrome');
      I.g('f_shade', 0, 1.5, 0, 0.46, 0.32, 0.46, 0xffdfa8, 'glow');
    },
  ],
  cafetable: [
    'Café table',
    0.75,
    0.78,
    1.9,
    (I, r, o) => {
      const c = pk(r, WOOD),
        s = pk(r, SOFT);
      I.g('cyl', 0, 0.74, 0, 0.72, 0.04, 0.72, o.top ?? c, o.top ? 'marble' : 'wood');
      I.g('cyl', 0, 0.37, 0, 0.06, 0.72, 0.06, 0x2b2e30, 'metal');
      I.g('cyl', 0, 0.02, 0, 0.42, 0.03, 0.42, 0x2b2e30, 'metal');
      for (const k of [-1, 1]) {
        chair(I, 0, k * 0.66, k < 0 ? 0 : 2, s);
        I.g('cyl', 0.12 * k, 0.8, k * 0.14, 0.08, 0.09, 0.08, 0xf5f2ea, 'ceramic');
        I.spot(o.act || 'drink', 0, k * 0.64, k < 0 ? 0 : 2, { h: 0.49, front: -0.55 });
      }
    },
  ],
  booth: [
    'Dining booth',
    1.35,
    1.1,
    2.1,
    (I, r, o) => {
      const c = o.c ?? 0x8c2f2a;
      for (const k of [-1, 1]) {
        I.b(0, 0.24, k * 0.75, 1.3, 0.44, 0.5, c, 'fabric');
        I.b(0, 0.72, k * 0.99, 1.3, 0.7, 0.12, c, 'fabric');
      }
      I.b(0, 0.74, 0, 1.2, 0.05, 0.7, 0xb48a5c, 'wood');
      I.g('cyl', 0, 0.37, 0, 0.09, 0.72, 0.09, 0x55595c, 'chrome');
      for (const x of [-0.32, 0.32])
        for (const k of [-1, 1]) {
          I.g('cyl', x, 0.77, k * 0.2, 0.24, 0.015, 0.24, 0xf6f4ee, 'ceramic');
          I.g('ball', x, 0.8, k * 0.2, 0.15, 0.06, 0.13, pk(r, FOOD), 'plain');
          I.spot('eat', x, k * 0.68, k < 0 ? 0 : 2, { h: 0.49, front: 0, side: 0.95 });
        }
    },
  ],
  counter: [
    'Service counter',
    3,
    1.1,
    0.7,
    (I, r, o) => {
      const w = I.w;
      I.b(0, 0.5, 0, w, 1.0, 0.62, o.c ?? pk(r, WOOD), o.m || 'wood');
      I.b(0, 1.03, 0, w + 0.06, 0.06, 0.72, o.top ?? 0xe9e4da, 'marble');
      I.b(0, 0.06, 0.32, w, 0.12, 0.02, 0x1f2224, 'plain');
      I.b(-w * 0.3, 1.18, -0.05, 0.3, 0.24, 0.26, 0x2a2e31, 'plain');
      I.b(-w * 0.3, 1.3, -0.1, 0.28, 0.2, 0.02, 0x8fd0f0, 'screen');
      I.spot('serve', -w * 0.3, -0.68, 0, { front: 0, staff: 1, role: o.role || 'Cashier' });
      I.spot('order', -w * 0.3, 0.8, 2, { front: 0 });
    },
    { fc: 1.0, bc: 0.9 },
  ],
  espresso: [
    'Espresso machine',
    2.6,
    1.6,
    0.66,
    (I, r) => {
      I.b(0, 0.46, 0, 2.6, 0.92, 0.62, 0x4a3527, 'wood');
      I.b(0, 0.95, 0, 2.64, 0.05, 0.68, 0xe9e4da, 'marble');
      I.b(-0.6, 1.2, 0, 0.86, 0.44, 0.5, 0xc9cdcf, 'chrome');
      I.b(-0.6, 1.05, 0.26, 0.7, 0.06, 0.1, 0x1f2224, 'metal');
      for (const x of [-0.8, -0.4]) I.g('cyl', x, 1.06, 0.32, 0.06, 0.05, 0.14, 0x3a2a20, 'wood');
      I.g('cyl', 0.15, 1.2, 0, 0.2, 0.46, 0.2, 0x2a2d30, 'metal');
      for (let i = 0; i < 8; i++)
        I.g('cyl', 0.55 + (i % 4) * 0.13, 1.02 + Math.floor(i / 4) * 0.09, 0.0, 0.09, 0.085, 0.09, 0xf6f3ea, 'ceramic');
      I.spot('barista', -0.6, 0.7, 2, { front: 0, staff: 1, role: 'Barista' });
    },
    { fc: 0.8 },
  ],
  pastry: [
    'Pastry case',
    2.0,
    1.35,
    0.76,
    (I, r, o) => {
      I.b(0, 0.3, 0, 2.0, 0.6, 0.74, 0xe9e0cf, 'wood');
      for (const y of [0.63, 0.92]) {
        I.b(0, y, 0, 1.94, 0.02, 0.66, 0xd8d9d6, 'metal');
        for (let i = 0; i < 9; i++)
          for (const z of [-0.16, 0.14])
            I.g(
              'ball',
              -0.82 + i * 0.205,
              y + 0.06,
              z,
              0.16,
              0.1,
              0.15,
              pk(r, o.pal || [0xc98a45, 0xe0b06a, 0x7a4a2c, 0xf0dcc0, 0xd8705a]),
              'plain',
            );
      }
      I.b(0, 0.98, 0, 1.98, 0.74, 0.72, 0xf4fbfb, 'glass');
      I.b(0, 1.35, 0, 2.0, 0.03, 0.74, 0xc9cdcf, 'chrome');
      I.b(0, 1.3, 0.3, 1.9, 0.03, 0.04, 0xfff0cf, 'glow');
      I.spot('order', 0.3, 0.85, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  oven: [
    'Bakery oven',
    1.5,
    2.1,
    0.95,
    (I) => {
      I.b(0, 1.05, 0, 1.5, 2.1, 0.92, 0xb9bec0, 'metal');
      for (const y of [0.55, 1.1, 1.65]) {
        I.b(0, y, 0.47, 1.2, 0.38, 0.02, 0x1b1d1f, 'ceramic');
        I.b(0, y, 0.482, 1.08, 0.26, 0.005, 0xff9a45, 'neon');
        I.b(0, y + 0.23, 0.5, 1.1, 0.03, 0.04, 0xd9dcde, 'chrome');
      }
      I.spot('cook', 0, 0.95, 2, { front: 0, staff: 1, role: 'Baker' });
    },
    { fc: 1.0 },
  ],
  range: [
    'Kitchen range',
    2.4,
    2.2,
    0.85,
    (I, r) => {
      I.b(0, 0.44, 0, 2.4, 0.88, 0.8, 0xb9bec0, 'metal');
      I.b(0, 0.9, 0, 2.4, 0.03, 0.8, 0x26292b, 'metal');
      for (let i = 0; i < 4; i++) {
        I.g('cyl', -0.85 + i * 0.55, 0.98, 0.05 * (i % 2 ? 1 : -1), 0.32, 0.12, 0.32, 0x5b6063, 'chrome');
        if (i % 2) I.b(-0.85 + i * 0.55, 0.99, 0.32, 0.04, 0.02, 0.3, 0x1b1d1f, 'plain');
      }
      I.b(0, 2.0, -0.05, 2.5, 0.4, 0.9, 0xc4c9cb, 'metal');
      for (const x of [-0.6, 0.6]) I.spot('cook', x, 0.8, 2, { front: 0, staff: 1, role: 'Chef' });
    },
    { fc: 1 },
  ],
  // The sea behind the glass is drawn by aquarium.js; k tells one tank from the next.
  tank: [
    'Fish tank',
    4.4,
    3.1,
    0.9,
    (I, r) => {
      const w = I.w,
        c = () => pane('reef', r() * 0.8, r());
      I.b(0, 0.26, 0, w, 0.52, 0.9, 0x15222c, 'plain');
      I.b(0, 0.535, 0, w + 0.04, 0.05, 0.94, 0x8fa4ac, 'chrome');
      I.b(0, 2.92, 0, w, 0.36, 0.9, 0x15222c, 'plain');
      I.b(0, 2.735, 0, w + 0.04, 0.04, 0.94, 0x8fa4ac, 'chrome');
      for (const k of [-1, 1]) {
        I.g('pane', 0, 1.64, k * 0.42, w - 0.1, 2.18, 1, c(), 'aqua', 0, k < 0 ? Math.PI : 0);
        I.g('pane', k * (w / 2 - 0.03), 1.64, 0, 0.84, 2.18, 1, c(), 'aqua', 0, (k * Math.PI) / 2);
        for (const z of [-0.42, 0.42]) I.b(k * (w / 2 - 0.03), 1.64, z, 0.07, 2.2, 0.07, 0x8fa4ac, 'chrome');
      }
      I.b(0, 0.36, 0.455, 0.9, 0.16, 0.01, 0x9fe8ff, 'screen');
      for (const x of [-1.1, 0.9]) I.spot('look', x, 1.15, 2, { front: 0 });
    },
    { fc: 1.1 },
  ],
  tunnel: [
    'Ocean tunnel',
    3.7,
    3.3,
    6.4,
    (I, r) => {
      const D = 6.4;
      for (const k of [-1, 1]) {
        I.b(k * 1.69, 0.15, 0, 0.32, 0.3, D, 0x15222c, 'plain');
        I.b(k * 1.69, 2.8, 0, 0.32, 0.3, D, 0x15222c, 'plain');
        I.g('pane', k * 1.54, 1.48, 0, D, 2.36, 1, pane('reef', 0.12, r()), 'aqua', 0, (-k * Math.PI) / 2);
        I.g('pane', k * 1.84, 1.48, 0, D, 2.36, 1, pane('reef', 0.3, r()), 'aqua', 0, (k * Math.PI) / 2);
        I.b(k * 1.515, 0.32, 0, 0.03, 0.03, D - 0.1, 0x66e0ff, 'neon');
      }
      I.g('pane', 0, 2.655, 0, 3.1, D, 1, pane('above', 0.1, r()), 'aqua', Math.PI / 2);
      I.b(0, 2.97, 0, 3.7, 0.6, D, 0x15222c, 'plain');
      for (let i = 0; i < 5; i++) {
        const z = -D / 2 + 0.05 + (i * (D - 0.1)) / 4;
        for (const k of [-1, 1]) I.b(k * 1.52, 1.4, z, 0.12, 2.8, 0.12, 0xb8c6cc, 'chrome');
        I.b(0, 2.62, z, 3.1, 0.1, 0.12, 0xb8c6cc, 'chrome');
      }
      for (const [x, z, f] of [
        [-0.8, -1.4, 3],
        [0.8, 0.9, 1],
        [-0.8, 2.1, 3],
      ])
        I.spot('look', x, z, f, { front: 0 });
    },
    { thin: 1, fc: 1.2, bc: 1 },
  ],
  jellies: [
    'Jellyfish column',
    1.7,
    3.3,
    1.7,
    (I, r) => {
      I.g('cyl', 0, 0.24, 0, 1.6, 0.48, 1.6, 0x15222c, 'metal');
      I.g('cyl', 0, 0.49, 0, 1.66, 0.05, 1.66, 0x8fa4ac, 'chrome');
      I.g('cyl', 0, 1.68, 0, 1.44, 2.34, 1.44, pane('jelly', 0, r()), 'aqua');
      I.g('cyl', 0, 2.87, 0, 1.66, 0.05, 1.66, 0x8fa4ac, 'chrome');
      I.g('cyl', 0, 3.09, 0, 1.6, 0.42, 1.6, 0x15222c, 'metal');
      I.spot('look', 0, 1.5, 2, { front: 0 });
      I.spot('look', -1.5, 0, 1, { front: 0 });
    },
    { fc: 0.9 },
  ],
  touchpool: [
    'Touch pool',
    2.8,
    0.72,
    1.7,
    (I, r) => {
      I.b(0, 0.3, 0, 2.8, 0.6, 1.7, 0x5f6d70, 'rock');
      for (const k of [-1, 1]) {
        I.b(0, 0.64, k * 0.79, 2.8, 0.12, 0.14, 0xc4b69a, 'marble');
        I.b(k * 1.33, 0.64, 0, 0.14, 0.12, 1.7, 0xc4b69a, 'marble');
      }
      I.b(0, 0.6, 0, 2.6, 0.02, 1.5, 0xd6c294, 'gravel');
      for (let i = 0; i < 7; i++)
        I.g(
          'ball',
          -1.1 + r() * 2.2,
          0.62,
          -0.55 + r() * 1.1,
          0.18 + r() * 0.2,
          0.14,
          0.16 + r() * 0.16,
          pk(r, [0x6d6a62, 0x8a8374, 0x55605a]),
          'rock',
        );
      for (let i = 0; i < 5; i++) {
        const x = -1 + i * 0.5 + r() * 0.2,
          z = -0.4 + r() * 0.8,
          c = pk(r, [0xe8622a, 0xc0305a, 0x7a4ad0, 0xf0b030]);
        for (let k = 0; k < 5; k++)
          I.b(
            x + Math.cos(k * 1.257) * 0.055,
            0.655,
            z + Math.sin(k * 1.257) * 0.055,
            0.12,
            0.025,
            0.04,
            c,
            'plain',
            0,
            -k * 1.257,
          );
      }
      I.g('plane', 0, 0.69, 0, 2.55, 1, 1.45, 0x9fe4ea, 'glass');
      for (const x of [-0.7, 0.6]) I.spot('kneel', x, 1.25, 2, { front: 0, kid: 1 });
      I.spot('look', 0, -1.25, 0, { front: 0 });
    },
    { fc: 0.9 },
  ],
  spices: [
    'Spice shelf',
    2.6,
    2.3,
    0.36,
    (I, r) => {
      I.b(0, 1.15, -0.15, 2.6, 2.3, 0.04, 0x2d1d14, 'wood');
      for (const y of [0.9, 1.3, 1.7]) {
        I.b(0, y, 0, 2.5, 0.04, 0.32, 0x6b4a30, 'wood');
        for (let i = 0; i < 11; i++) {
          const x = -1.12 + i * 0.224,
            t = 0.14 + r() * 0.08;
          I.g(
            'cyl',
            x,
            y + 0.02 + t / 2,
            0.02,
            0.13,
            t,
            0.13,
            pk(r, [0xc8641e, 0xd9a52a, 0x8c2f1e, 0x5d7a3a, 0xe8d8b0, 0x6b4226]),
            'ceramic',
          );
          I.g('cyl', x, y + 0.04 + t, 0.02, 0.135, 0.035, 0.135, 0xb48a5c, 'wood');
        }
      }
      I.b(0, 0.4, 0, 2.5, 0.74, 0.32, 0x4a2f20, 'wood');
      for (const x of [-0.62, 0.62]) I.b(x, 0.4, 0.165, 1.1, 0.6, 0.01, 0x6b4a30, 'wood');
    },
  ],
  stage: [
    'Stage',
    3.6,
    0.3,
    2.4,
    (I, r) => {
      I.b(0, 0.14, 0, 3.6, 0.28, 2.4, 0x3a2a22, 'planks');
      I.g('cyl', 0.95, 0.55, -0.5, 0.6, 0.4, 0.6, 0x8c2f2a, 'chrome');
      for (const [x, z] of [
        [0.55, -0.25],
        [1.4, -0.4],
      ])
        I.g('cyl', x, 0.62, z, 0.36, 0.24, 0.36, 0x8c2f2a, 'chrome');
      for (const x of [0.5, 1.5]) I.g('cyl', x, 1.15, -0.7, 0.46, 0.015, 0.46, 0xe0b84a, 'chrome');
      for (const k of [-1.6, 1.68]) I.b(k, 0.85, -0.9, 0.42, 1.1, 0.4, 0x15171a, 'plain');
      I.g('cyl', -0.35, 0.95, 0.7, 0.025, 1.35, 0.025, 0x2a2d30, 'metal');
      I.g('ball', -0.35, 1.66, 0.7, 0.07, 0.09, 0.07, 0x2a2d30, 'metal');
      I.spot('sing', -0.35, 0.4, 0, { y: 0.28, front: 1.3, staff: 1, role: 'Singer' });
      I.spot('guitar', -1.05, 0.1, 0, { y: 0.28, front: 1.6, staff: 1, role: 'Guitarist' });
      I.spot('drum', 0.95, -0.95, 0, { y: 0.28, h: 0.5, front: 2.6, staff: 1, role: 'Drummer' });
    },
    { fc: 1.4 },
  ],
  shelf: [
    'Store shelf',
    2.4,
    1.75,
    0.82,
    (I, r, o) => {
      const pal = o.pal || FOOD;
      I.b(0, 0.88, 0, 2.4, 1.72, 0.04, 0xe4e4de, 'metal');
      I.b(0, 0.08, 0, 2.4, 0.16, 0.8, 0x6b7276, 'metal');
      for (let i = 0; i < 4; i++)
        for (const k of [-1, 1]) {
          I.b(0, 0.18 + i * 0.42, k * 0.21, 2.36, 0.025, 0.38, 0xe4e4de, 'metal');
          goods(I, r, 2.3, 0.2 + i * 0.42, k * 0.24, pal, 0.3);
        }
      for (const k of [-1, 1]) I.spot('shelf', k * 0.5, k * 0.88, k > 0 ? 2 : 0, { front: 0 });
    },
    { fc: 0.85, bc: 0.85 },
  ],
  rack: [
    'Pallet rack',
    2.8,
    3.0,
    1.1,
    (I, r) => {
      for (const x of [-1.36, 1.36]) for (const z of [-0.5, 0.5]) I.b(x, 1.5, z, 0.08, 3.0, 0.08, 0x2c5c8c, 'metal');
      for (const y of [0.15, 1.15, 2.15]) {
        for (const z of [-0.48, 0.48]) I.b(0, y, z, 2.8, 0.1, 0.05, 0xe07a28, 'metal');
        for (let i = 0; i < 3; i++)
          if (r() < 0.88)
            I.b(
              -0.9 + i * 0.9,
              y + 0.42,
              0,
              0.78,
              0.68,
              0.86,
              pk(r, [0xb98a58, 0xc79a68, 0xa67c4c, 0x5b7c94]),
              'plain',
            );
      }
      I.spot('stock', 0.4, 0.98, 2, { front: 0, staff: 1, role: 'Warehouse worker' });
    },
    { fc: 1 },
  ],
  freezer: [
    'Drinks fridge',
    2.0,
    2.05,
    0.76,
    (I, r) => {
      I.b(0, 1.02, -0.05, 2.0, 2.05, 0.66, 0x2a2e31, 'metal');
      for (let i = 0; i < 4; i++) {
        I.b(0, 0.34 + i * 0.42, 0.2, 1.86, 0.02, 0.24, 0xd8d9d6, 'metal');
        goods(I, r, 1.8, 0.35 + i * 0.42, 0.22, FOOD, 0.3);
      }
      I.b(0, 1.92, 0.285, 1.9, 0.14, 0.02, 0xc8f0ff, 'screen');
      I.b(0, 1.0, 0.36, 1.92, 1.7, 0.03, 0xeafaff, 'glass');
      I.spot('shelf', 0, 0.9, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  produce: [
    'Produce stand',
    2.2,
    1.1,
    1.1,
    (I, r) => {
      I.b(0, 0.35, 0, 2.2, 0.7, 1.1, 0x7a5a3c, 'wood');
      for (let i = 0; i < 4; i++) {
        const c = pk(r, [0xd8432e, 0x6a9f3a, 0xe89a2c, 0xe8d04a, 0x7a3a6a, 0x9ec24a]);
        for (let k = 0; k < 16; k++)
          I.g(
            'ball',
            -0.82 + i * 0.55 + ((k % 4) - 1.5) * 0.115,
            0.76 + (k % 3) * 0.05,
            (Math.floor(k / 4) - 1.5) * 0.23,
            0.13,
            0.12,
            0.13,
            c,
            'plain',
          );
        I.b(-0.55 + i * 0.55, 0.8, 0, 0.03, 0.16, 1.06, 0x5e432c, 'wood');
      }
      I.spot('shelf', -0.4, 0.98, 2, { front: 0 });
      I.spot('shelf', 0.4, -0.98, 0, { front: 0 });
    },
    { fc: 0.9, bc: 0.9 },
  ],
  clothesrack: [
    'Clothes rail',
    1.7,
    1.55,
    0.6,
    (I, r) => {
      for (const k of [-1, 1]) {
        I.b(k * 0.8, 0.76, 0, 0.035, 1.5, 0.035, 0x2b2e30, 'metal');
        I.b(k * 0.8, 0.03, 0, 0.05, 0.05, 0.58, 0x2b2e30, 'metal');
      }
      I.b(0, 1.5, 0, 1.64, 0.035, 0.035, 0x2b2e30, 'metal');
      const pal = pk(r, [
        [0x2f3d52, 0x6f8aa0, 0xe8e4da],
        [0x8c3b32, 0xd9b08a, 0x3a3230],
        [0x4f6a52, 0xc9c0a4, 0x222629],
      ]);
      for (let i = 0; i < 13; i++)
        I.b(-0.72 + i * 0.12, 1.06, 0, 0.07, 0.78 + (i % 3) * 0.08, 0.44, pk(r, pal), 'fabric');
      I.spot('shelf', 0, 0.78, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
  mannequin: [
    'Mannequin',
    0.6,
    1.85,
    0.5,
    (I, r) => {
      const c = pk(r, SOFT);
      I.g('cyl', 0, 0.03, 0, 0.44, 0.04, 0.44, 0xd8d9d6, 'chrome');
      for (const k of [-1, 1]) I.g('cyl', k * 0.09, 0.48, 0, 0.13, 0.9, 0.13, 0x2e3440, 'fabric');
      I.g('cyl', 0, 1.18, 0, 0.38, 0.62, 0.24, c, 'fabric');
      for (const k of [-1, 1]) I.g('cyl', k * 0.25, 1.15, 0, 0.09, 0.62, 0.09, c, 'fabric', 0, 0, k * 0.12);
      I.g('ball', 0, 1.68, 0, 0.17, 0.24, 0.2, 0xeee9e0, 'ceramic');
    },
  ],
  flowerstand: [
    'Flower stand',
    1.8,
    1.2,
    0.9,
    (I, r) => {
      for (let l = 0; l < 2; l++) I.b(0, 0.2 + l * 0.18, 0.22 - l * 0.44, 1.8, 0.4 + l * 0.36, 0.44, 0x8a6a4a, 'wood');
      for (let l = 0; l < 2; l++)
        for (let i = 0; i < 5; i++) {
          const x = -0.72 + i * 0.36,
            y = 0.4 + l * 0.36,
            z = 0.22 - l * 0.44;
          I.g('cyl', x, y + 0.12, z, 0.22, 0.24, 0.22, 0x9aa7a4, 'metal');
          I.g('leaf', x, y + 0.34, z, 0.36, 0.34, 0.36, 0x5f8a46, 'leaf');
          const c = pk(r, [0xe85a7a, 0xf5c542, 0xffffff, 0xb35ad0, 0xff7a3a, 0xd8303a]);
          for (let k = 0; k < 6; k++)
            I.g(
              'ball',
              x + Math.cos(k * 1.05) * 0.11,
              y + 0.46 + (k % 2) * 0.05,
              z + Math.sin(k * 1.05) * 0.11,
              0.08,
              0.07,
              0.08,
              c,
              'plain',
            );
        }
      I.spot('shelf', 0.3, 0.9, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
  salonchair: [
    'Salon chair',
    1.2,
    2.0,
    1.7,
    (I) => {
      I.b(0, 1.35, -0.82, 1.0, 1.2, 0.03, 0xd8e6ea, 'chrome');
      I.b(0, 0.75, -0.72, 1.1, 0.05, 0.26, 0xe9e4da, 'marble');
      I.g('cyl', 0, 0.22, 0.25, 0.1, 0.42, 0.1, 0xb8bcbe, 'chrome');
      I.g('cyl', 0, 0.03, 0.25, 0.58, 0.05, 0.58, 0xb8bcbe, 'chrome');
      I.b(0, 0.5, 0.25, 0.58, 0.12, 0.56, 0x7a2430, 'fabric');
      I.b(0, 0.88, 0.5, 0.54, 0.68, 0.1, 0x7a2430, 'fabric');
      I.spot('sit', 0, 0.2, 2, { h: 0.57, front: 0, side: 0.8 });
      I.spot('haircut', 0, 0.98, 2, { front: 0, staff: 1, role: 'Barber' });
    },
    { bc: 0 },
  ],
  washer: [
    'Washing machines',
    2.1,
    1.75,
    0.72,
    (I) => {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 2; j++) {
          const x = -0.7 + i * 0.7,
            y = 0.44 + j * 0.88;
          I.b(x, y, 0, 0.68, 0.86, 0.68, 0xe9ebea, 'metal');
          I.g('cyl', x, y - 0.04, 0.345, 0.46, 0.05, 0.46, 0xb8bcbe, 'chrome', Math.PI / 2);
          I.g('cyl', x, y - 0.04, 0.36, 0.36, 0.05, 0.36, 0x2c4452, 'ceramic', Math.PI / 2);
          I.b(x, y + 0.34, 0.345, 0.6, 0.1, 0.01, 0x9fd8ff, 'screen');
        }
      I.spot('stock', 0, 0.8, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  waiting: [
    'Waiting chairs',
    2.0,
    0.85,
    0.62,
    (I, r) => {
      const c = pk(r, SOFT);
      for (let i = 0; i < 3; i++) {
        I.b(-0.64 + i * 0.64, 0.44, 0.02, 0.54, 0.06, 0.5, c, 'fabric');
        I.b(-0.64 + i * 0.64, 0.7, -0.24, 0.54, 0.42, 0.05, c, 'fabric');
        I.spot('wait', -0.64 + i * 0.64, 0.04, 0, { h: 0.48, front: 0.65 });
      }
      I.b(0, 0.36, 0, 1.9, 0.05, 0.06, 0x8c9194, 'metal');
      for (const x of [-0.85, 0.85]) I.b(x, 0.18, 0, 0.05, 0.36, 0.46, 0x8c9194, 'metal');
    },
    { fc: 0.7 },
  ],
  arcadecab: [
    'Arcade cabinet',
    0.74,
    1.85,
    0.9,
    (I, r) => {
      const c = pk(r, [0x2a2f8c, 0x8c2a5a, 0x1f6b5a, 0x7a3a1a]),
        n = pk(r, [0x66f0ff, 0xff5ad0, 0xffd23a, 0x8cff5a]);
      I.b(0, 0.5, 0, 0.72, 1.0, 0.78, c, 'plain');
      I.b(0, 1.38, -0.15, 0.72, 0.92, 0.48, c, 'plain');
      I.b(0, 1.34, 0.098, 0.56, 0.46, 0.01, n, 'screen');
      I.b(0, 1.72, 0.1, 0.66, 0.18, 0.03, n, 'neon');
      I.b(0, 1.02, 0.26, 0.7, 0.05, 0.34, 0x15171a, 'plain');
      I.g('ball', -0.15, 1.1, 0.28, 0.05, 0.05, 0.05, 0xd8303a, 'plain');
      I.spot('play', 0, 0.82, 2, { front: 0 });
    },
    { fc: 0.7 },
  ],
  pool: [
    'Pool table',
    2.5,
    0.9,
    1.4,
    (I, r) => {
      I.b(0, 0.72, 0, 2.5, 0.18, 1.4, 0x5a3a26, 'wood');
      I.b(0, 0.815, 0, 2.24, 0.02, 1.14, 0x1f7a4c, 'fabric');
      for (const a of [-1, 1])
        for (const b of [-1, 1]) I.b(a * 1.05, 0.32, b * 0.5, 0.16, 0.64, 0.16, 0x4a2f20, 'wood');
      for (let i = 0; i < 9; i++)
        I.g('ball', -0.8 + r() * 1.6, 0.85, -0.4 + r() * 0.8, 0.06, 0.06, 0.06, pk(r, FOOD), 'ceramic');
      I.spot('pool', -0.6, 1.05, 2, { front: 0 });
      I.spot('idle', 1.0, -1.1, 0, { front: 0 });
    },
    { fc: 0.9, bc: 0.9 },
  ],
  hospbed: ['Hospital bed', 1.7, 1.5, 2.2, hospitalBed, {}],
  treadmill: [
    'Treadmill',
    0.85,
    1.4,
    1.8,
    (I) => {
      I.b(0, 0.1, 0.05, 0.8, 0.18, 1.7, 0x1d2022, 'plain');
      I.b(0, 0.195, 0.1, 0.56, 0.01, 1.5, 0x35393c, 'rubber');
      for (const k of [-1, 1]) I.b(k * 0.36, 0.72, -0.68, 0.05, 1.1, 0.06, 0x9aa0a2, 'metal');
      I.b(0, 1.28, -0.7, 0.76, 0.26, 0.06, 0x15171a, 'plain');
      I.b(0, 1.3, -0.665, 0.42, 0.18, 0.005, 0x66d0ff, 'screen');
      I.spot('run', 0, 0.12, 2, { y: 0.2, front: 1.1 });
    },
    { bc: 0 },
  ],
  weights: [
    'Weight bench',
    1.7,
    1.2,
    1.9,
    (I) => {
      I.b(0, 0.44, 0.1, 0.34, 0.09, 1.4, 0x1d2022, 'fabric');
      for (const z of [-0.4, 0.6]) I.b(0, 0.2, z, 0.3, 0.4, 0.06, 0x55595c, 'metal');
      for (const k of [-1, 1]) I.b(k * 0.5, 0.55, -0.62, 0.06, 1.1, 0.06, 0x55595c, 'metal');
      I.g('cyl', 0, 1.06, -0.58, 0.035, 1.66, 0.035, 0xc4c8ca, 'chrome', 0, 0, Math.PI / 2);
      for (const k of [-1, 1])
        I.g('cyl', k * 0.7, 1.06, -0.58, 0.42, 0.09, 0.42, 0x1a1c1e, 'rubber', 0, 0, Math.PI / 2);
      I.spot('lift', 0, 1.25, 2, { front: 0 });
    },
    {},
  ],
  dumbbells: [
    'Dumbbell rack',
    2.0,
    0.95,
    0.55,
    (I) => {
      for (const y of [0.35, 0.75]) {
        I.b(0, y, 0, 2.0, 0.05, 0.42, 0x33373a, 'metal');
        for (let i = 0; i < 7; i++) {
          for (const k of [-1, 1])
            I.g('cyl', -0.84 + i * 0.28, y + 0.1, k * 0.11, 0.15, 0.08, 0.15, 0x17191b, 'rubber', Math.PI / 2);
          I.g('cyl', -0.84 + i * 0.28, y + 0.1, 0, 0.035, 0.2, 0.035, 0xc4c8ca, 'chrome', Math.PI / 2);
        }
      }
      for (const k of [-1, 1]) I.b(k * 0.96, 0.45, 0, 0.05, 0.9, 0.5, 0x33373a, 'metal');
      I.spot('curl', -0.5, 1.0, 2, { front: 0 });
      I.spot('curl', 0.5, 1.0, 2, { front: 0 });
    },
    { fc: 1 },
  ],
  mats: [
    'Yoga mats',
    2.6,
    0.02,
    2.0,
    (I, r) => {
      for (const k of [-1, 1]) {
        I.b(k * 0.7, 0.018, 0, 0.66, 0.018, 1.8, pk(r, [0x7a5aa0, 0x3a8a8a, 0xc0607a]), 'rubber');
        I.spot('yoga', k * 0.7, 0.2, 2, { front: 0 });
      }
    },
    { ghost: 1 },
  ],
  deposit: [
    'Safe-deposit boxes',
    2.8,
    2.6,
    0.6,
    (I) => {
      I.b(0, 1.3, -0.05, 2.8, 2.6, 0.5, 0x6d767b, 'metal');
      for (let i = 0; i < 7; i++)
        for (let j = 0; j < 6; j++) {
          const x = -1.17 + i * 0.39,
            y = 0.28 + j * 0.41;
          I.b(x, y, 0.205, 0.35, 0.37, 0.02, 0xb9a064, 'metal');
          I.b(x + 0.11, y, 0.225, 0.04, 0.07, 0.02, 0x2c3338, 'chrome');
        }
      I.spot('guard', 1.1, 0.75, 0, { front: 0, staff: 1, role: 'Warden' });
    },
    { fc: 1 },
  ],
  atm: [
    'ATM',
    0.7,
    1.6,
    0.55,
    (I) => {
      I.b(0, 0.8, 0, 0.68, 1.6, 0.5, 0x274b6b, 'metal');
      I.b(0, 1.16, 0.255, 0.42, 0.3, 0.01, 0x9fe0ff, 'screen');
      I.b(0, 0.86, 0.27, 0.36, 0.03, 0.12, 0xc4c8ca, 'metal');
      I.spot('phone', 0, 0.75, 2, { front: 0 });
    },
    { fc: 0.7 },
  ],
  meeting: [
    'Meeting table',
    2.6,
    0.8,
    2.4,
    (I, r) => {
      I.b(0, 0.74, 0, 2.4, 0.05, 1.05, pk(r, WOOD), 'wood');
      for (const k of [-1, 1]) I.b(k * 0.8, 0.36, 0, 0.1, 0.72, 0.7, 0x33383b, 'metal');
      for (const x of [-0.75, 0, 0.75])
        for (const k of [-1, 1]) {
          chair(I, x, k * 0.86, k < 0 ? 0 : 2, 0x33404a);
          I.spot(x ? 'meet' : 'type2', x, k * 0.84, k < 0 ? 0 : 2, { h: 0.49, front: -0.6 });
        }
      I.b(0.3, 0.775, 0.1, 0.32, 0.02, 0.22, 0x9a9ea0, 'metal');
    },
  ],
  whiteboard: [
    'Whiteboard',
    2.4,
    2.0,
    0.12,
    (I, r) => {
      I.b(0, 1.45, 0, 2.4, 1.2, 0.05, 0xf8f8f5, 'ceramic');
      for (let i = 0; i < 5; i++)
        I.b(
          -0.6 + r() * 0.4,
          1.85 - i * 0.18,
          0.03,
          0.6 + r() * 0.7,
          0.025,
          0.004,
          pk(r, [0x2a5ca0, 0xb03a2e, 0x2a2d30]),
          'plain',
        );
      I.spot('teach', 0.5, 0.7, 0, { front: 0, staff: 1, role: 'Presenter' });
    },
    { fc: 0.9 },
  ],
  blackboard: [
    'Blackboard',
    3.0,
    2.2,
    0.14,
    (I, r) => {
      I.b(0, 1.5, 0, 3.0, 1.3, 0.05, 0x24493a, 'plain');
      I.b(0, 0.83, 0.05, 3.0, 0.04, 0.1, 0x8a6240, 'wood');
      for (let i = 0; i < 5; i++)
        I.b(-0.9 + r() * 0.5, 1.95 - i * 0.2, 0.03, 0.5 + r() * 1.1, 0.022, 0.004, 0xe8ece4, 'plain');
      I.spot('teach', 0.7, 0.75, 0, { front: 0, staff: 1, role: 'Teacher' });
    },
    { fc: 1.2 },
  ],
  schooldesk: [
    'School desk',
    0.72,
    0.78,
    1.05,
    (I, r) => {
      I.b(0, 0.66, -0.24, 0.68, 0.04, 0.48, 0xc7a67a, 'wood');
      legs(I, 0.64, 0.64, 0.4, 0x55595c);
      chair(I, 0, 0.26, 2, pk(r, [0x3a77b5, 0xd9793a, 0x4f9a4a]), 0.38);
      I.b(0.05, 0.69, -0.22, 0.22, 0.015, 0.28, 0xf8f6ee, 'plain');
      I.spot('write', 0, 0.24, 2, { h: 0.41, front: 0, side: 0.6, kid: 1, role: 'Student' });
    },
  ],
  workbench: [
    'Workbench',
    2.2,
    1.7,
    0.8,
    (I, r) => {
      I.b(0, 0.86, 0, 2.2, 0.08, 0.78, 0x9b7550, 'wood');
      legs(I, 2.1, 0.82, 0.7, 0x3a4a55, 'metal', 0.08);
      I.b(0, 1.4, -0.37, 2.2, 0.8, 0.03, 0x5b6b72, 'metal');
      for (let i = 0; i < 7; i++)
        I.b(
          -0.9 + i * 0.3,
          1.38 + (i % 2) * 0.1,
          -0.34,
          0.05,
          0.32,
          0.03,
          pk(r, [0xc4c8ca, 0xb03a2e, 0x2a2d30]),
          'metal',
        );
      I.b(0.7, 0.97, 0.1, 0.24, 0.14, 0.18, 0x2c5c8c, 'metal');
      I.spot('hammer', -0.3, 0.8, 2, { front: 0, staff: 1, role: 'Mechanic' });
    },
    { fc: 0.9 },
  ],
  machine: [
    'Press machine',
    2.2,
    2.2,
    1.6,
    (I, r) => {
      const c = pk(r, [0x3f7a68, 0x3a627e, 0xb98a2e]);
      I.b(0, 0.45, 0, 2.2, 0.9, 1.6, c, 'metal');
      I.b(-0.35, 1.55, -0.2, 1.3, 1.3, 1.0, c, 'metal');
      I.b(-0.35, 1.05, 0.45, 0.8, 0.1, 0.5, 0xc4c8ca, 'chrome');
      I.b(0.78, 1.35, 0.35, 0.44, 0.6, 0.3, 0xd8d9d6, 'metal');
      I.b(0.78, 1.42, 0.505, 0.34, 0.28, 0.01, 0x9ce0b0, 'screen');
      I.g('cyl', 0.65, 1.05, -0.4, 0.3, 0.5, 0.3, 0xe0b030, 'metal');
      I.b(0, 0.93, 0.79, 2.2, 0.07, 0.02, 0xe8c33a, 'plain');
      I.spot('operate', 0.7, 1.12, 2, { front: 0, staff: 1, role: 'Machinist' });
    },
    { fc: 1 },
  ],
  conveyor: [
    'Conveyor',
    4.6,
    1.1,
    0.95,
    (I, r) => {
      I.b(0, 0.78, 0, 4.6, 0.1, 0.7, 0x25282a, 'rubber');
      for (const k of [-1, 1]) I.b(0, 0.8, k * 0.38, 4.6, 0.16, 0.05, 0xe0a030, 'metal');
      for (const x of [-2, -0.7, 0.7, 2])
        for (const k of [-1, 1]) I.b(x, 0.38, k * 0.34, 0.07, 0.76, 0.07, 0x55595c, 'metal');
      for (let i = 0; i < 5; i++) I.b(-1.9 + i * 0.92, 1.0, 0, 0.46, 0.34, 0.42, 0xb98a58, 'plain');
      for (const x of [-1.2, 0.9]) I.spot('pack', x, 0.85, 2, { front: 0, staff: 1, role: 'Assembler' });
    },
    { fc: 1 },
  ],
  crates: [
    'Crates',
    1.5,
    1.5,
    1.2,
    (I, r) => {
      for (const [x, y, z] of [
        [-0.38, 0.36, 0],
        [0.38, 0.36, 0.05],
        [-0.05, 1.08, 0],
      ]) {
        I.b(x, y, z, 0.72, 0.7, 0.9, pk(r, WOOD), 'planks');
        for (const k of [-1, 1]) I.b(x, y + k * 0.32, z, 0.75, 0.06, 0.93, 0x5e432c, 'wood');
      }
    },
  ],
  forklift: [
    'Forklift',
    1.3,
    2.1,
    2.6,
    (I) => {
      I.b(0, 0.62, 0.5, 1.15, 0.7, 1.3, 0xe8a21e, 'plain');
      I.b(0, 1.0, 0.95, 1.1, 0.35, 0.4, 0x2a2d30, 'plain');
      I.b(0, 0.85, 0.2, 0.5, 0.12, 0.5, 0x1d2022, 'fabric');
      for (const a of [-0.5, 0.5]) for (const z of [-0.15, 1.0]) I.b(a, 1.5, z, 0.06, 1.15, 0.06, 0x2a2d30, 'metal');
      I.b(0, 2.08, 0.42, 1.1, 0.05, 1.3, 0x2a2d30, 'metal');
      for (const a of [-0.3, 0.3]) {
        I.b(a, 1.1, -0.42, 0.09, 2.1, 0.09, 0x3a3e41, 'metal');
        I.b(a, 0.12, -0.92, 0.12, 0.05, 1.0, 0x55595c, 'metal');
      }
      for (const a of [-0.52, 0.52])
        for (const z of [0, 0.95]) I.g('cyl', a, 0.25, z, 0.5, 0.2, 0.5, 0x17191b, 'rubber', 0, 0, Math.PI / 2);
    },
  ],
  painting: [
    'Painting',
    1.6,
    2.4,
    0.1,
    (I, r, o) => {
      const w = 1.1 + r() * 0.4,
        h = 0.8 + r() * 0.5,
        wood = pk(r, [0xb08d4a, 0x2a2320, 0xd8d2c4]);
      pk(r, [0, 1, 2, 3, 4]);
      for (let i = 0; i < 7; i++) {
        r();
        r();
        r();
        r();
        pk(r, BOOK);
      }
      const k = o.no ?? Math.floor(tiny(w * 1e6)() * PICTURES.length);
      canvas(I, 0, 1.65, 0, w, h, k, 1, wood === 0xb08d4a ? null : wood);
      I.b(0, 1.65 + h / 2 + 0.18, 0.1, 0.5, 0.035, 0.05, 0xc9a24a, 'chrome');
      I.b(0, 1.65 + h / 2 + 0.16, 0.1, 0.46, 0.012, 0.035, 0xffe9c2, 'glow');
      I.tag(PICTURES[k % PICTURES.length]);
      I.spot('look', 0, 1.5, 2, { front: 0 });
    },
    { fc: 1.2, hang: 1 },
  ],
  statue: [
    'Statue',
    1.0,
    2.5,
    1.0,
    (I, r) => {
      I.b(0, 0.04, 0, 0.98, 0.08, 0.98, 0xd8d2c4, 'marble');
      I.b(0, 0.4, 0, 0.84, 0.66, 0.84, 0xe6e1d6, 'marble');
      I.b(0, 0.75, 0, 0.94, 0.07, 0.94, 0xe6e1d6, 'marble');
      if (r() < 0.5) {
        // A thinker, in bronze, on a rock.
        const c = 0x7a5430,
          m = 'metal';
        I.g('ball', 0, 0.93, -0.06, 0.62, 0.42, 0.56, 0x5a4028, m);
        const F = 'f_cushion';
        I.g(F, 0, 1.36, -0.06, 0.4, 0.62, 0.3, c, m, 0.32);
        I.g('ball', 0, 1.6, 0.06, 0.46, 0.24, 0.28, c, m);
        for (const k of [-1, 1]) {
          I.g(F, k * 0.12, 1.13, 0.16, 0.17, 0.18, 0.5, c, m, -0.08);
          I.g(F, k * 0.12, 0.92, 0.36, 0.14, 0.46, 0.15, c, m, -0.1);
          I.g(F, k * 0.13, 0.79, 0.42, 0.12, 0.08, 0.24, c, m);
        }
        I.g(F, -0.2, 1.4, 0.18, 0.12, 0.4, 0.13, c, m, -0.75);
        I.g(F, -0.08, 1.42, 0.34, 0.11, 0.4, 0.12, c, m, 0.25, 0, -0.35);
        I.g(F, 0.24, 1.36, 0.12, 0.12, 0.44, 0.13, c, m, -0.45);
        I.g(F, 0.16, 1.17, 0.28, 0.11, 0.12, 0.34, c, m, 0.1, -0.4);
        I.g('ball', 0, 1.86, 0.2, 0.3, 0.3, 0.32, c, m);
        I.g('ball', 0, 1.76, 0.24, 0.19, 0.2, 0.22, c, m);
        for (const k of [-1, 1]) {
          I.g('ball', k * 0.075, 1.86, 0.335, 0.09, 0.11, 0.06, 0x2a1c12, m);
          I.g('cyl', k * 0.07, 2.08, 0.17, 0.02, 0.24, 0.02, c, m, -0.1, 0, k * -0.3);
          I.g('ball', k * 0.11, 2.2, 0.16, 0.055, 0.055, 0.055, c, m);
        }
        I.tag(['The Thinker, Thinking', 'Bronze. It has been wondering for a hundred years where it left the ship.']);
      } else {
        // A bust, in marble.
        const c = 0xefeae0,
          m = 'marble';
        I.g('f_vase', 0, 0.94, 0, 0.34, 0.32, 0.34, c, m);
        I.g('f_cushion', 0, 1.28, 0, 0.8, 0.46, 0.42, c, m);
        I.g('ball', 0, 1.42, 0, 0.5, 0.28, 0.32, c, m);
        for (let i = 0; i < 5; i++)
          I.g('f_cushion', -0.18 + i * 0.1, 1.22 - i * 0.02, 0.17, 0.1, 0.42, 0.12, c, m, -0.1, 0, 0.42);
        I.g('cyl', 0, 1.6, 0, 0.18, 0.28, 0.18, c, m);
        I.g('ball', 0, 1.93, 0, 0.42, 0.46, 0.44, c, m);
        I.g('cone', 0, 1.72, 0.05, 0.3, 0.36, 0.28, c, m, Math.PI);
        for (const k of [-1, 1]) {
          I.g('ball', k * 0.1, 1.9, 0.175, 0.13, 0.17, 0.08, 0xd8d2c4, m);
          I.g('cyl', k * 0.11, 2.23, 0, 0.028, 0.28, 0.028, c, m, 0, 0, k * -0.35);
          I.g('ball', k * 0.165, 2.37, 0, 0.075, 0.075, 0.075, c, m);
        }
        I.g('x_ring', 0, 2.05, 0, 0.46, 0.46, 2.2, 0xc9a24a, 'chrome', Math.PI / 2 - 0.12);
        I.tag(['Bust of an Unknown Tourist', 'Marble. Everybody says it looks like somebody else.']);
      }
      I.spot('look', 0, 1.35, 2, { front: 0 });
      I.spot('look', 1.35, 0, 3, { front: 0 });
    },
    { fc: 1.0 },
  ],
  // Guns are the models the player holds (geo.w_rifle, geo.w_sniper, geo.w_tube, geo.w_revolver in materials.js), lying along x.
  gunwall: [
    'Gun rack',
    2.4,
    2.3,
    0.36,
    (I, r, o) => {
      I.b(0, 1.15, -0.15, 2.4, 2.3, 0.05, 0x6b4a32, 'planks');
      I.b(0, 0.3, 0, 2.4, 0.6, 0.34, 0x2c3338, 'paint');
      I.b(0, 0.615, 0, 2.4, 0.03, 0.36, 0x15191c, 'rubber');
      for (const x of [-0.6, 0, 0.6]) I.b(x, 0.3, 0.172, 0.02, 0.54, 0.01, 0x15191c, 'plain');
      if (o.tubes)
        for (const y of [1.02, 1.5])
          for (const x of [-0.56, 0.56]) {
            I.g('w_tube', x, y - 0.13, -0.02, 1, 1, 1, 0xffffff, 'vtrim');
            for (const k of [-0.26, 0.2]) I.b(x + k, y - 0.075, -0.05, 0.03, 0.03, 0.16, 0xc9a24a, 'chrome');
          }
      else
        for (const y of [1.02, 1.42, 1.82])
          for (const x of [-0.56, 0.6]) {
            I.g(y > 1.7 ? 'w_sniper' : 'w_rifle', x, y - 0.05, -0.02, 1, 1, 1, 0xffffff, 'vtrim');
            for (const k of [-0.2, 0.22]) I.b(x + k, y - 0.032, -0.05, 0.02, 0.02, 0.14, 0xc9a24a, 'chrome');
          }
      I.b(0, 2.18, -0.05, 2.2, 0.05, 0.06, 0xffe1ae, 'glow');
      I.spot('look', -0.5, 0.8, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
  guncase: [
    'Revolver case',
    1.8,
    1.08,
    0.66,
    (I, r) => {
      I.b(0, 0.4, 0, 1.8, 0.8, 0.64, 0x3a2c22, 'wood');
      I.b(0, 0.815, 0, 1.72, 0.03, 0.58, 0x7a2430, 'fabric');
      for (let i = 0; i < 4; i++)
        for (const z of [-0.14, 0.12])
          I.g('w_revolver', -0.63 + i * 0.42, 0.85, z, 1, 1, 1, 0xffffff, 'vtrim', Math.PI / 2);
      I.b(0, 0.95, 0, 1.76, 0.24, 0.62, 0xf4fbfb, 'glass');
      for (const k of [-1, 1]) I.b(k * 0.885, 0.95, 0, 0.03, 0.26, 0.64, 0xc9cdcf, 'chrome');
      I.b(0, 1.075, 0.31, 1.8, 0.02, 0.03, 0xc9cdcf, 'chrome');
      I.spot('look', 0, 0.8, 2, { front: 0 });
    },
    { fc: 0.85 },
  ],
  ammo: [
    'Ammunition crates',
    1.5,
    1.15,
    0.7,
    (I, r) => {
      for (const [x, y] of [
        [-0.38, 0.2],
        [0.38, 0.2],
        [-0.36, 0.6],
        [0.4, 0.6],
        [0.02, 0.98],
      ]) {
        I.b(x, y, 0, 0.7, 0.36, 0.62, pk(r, [0x4f5a3a, 0x59643f]), 'planks');
        for (const k of [-0.27, 0.27]) I.b(x + k, y, 0, 0.05, 0.38, 0.65, 0x2c3338, 'metal');
        I.b(x, y, 0.316, 0.26, 0.16, 0.01, 0xe0a81e, 'plain');
        I.b(x, y, 0.323, 0.16, 0.05, 0.01, 0x15171a, 'plain');
      }
    },
  ],
  vitrine: [
    'Display case',
    1.4,
    1.4,
    0.8,
    (I, r) => {
      I.b(0, 0.04, 0, 1.36, 0.08, 0.76, 0x1f2326, 'plain');
      I.b(0, 0.44, 0, 1.4, 0.74, 0.8, 0x2f4a4c, 'paint');
      I.b(0, 0.825, 0, 1.42, 0.03, 0.82, 0xc9a24a, 'chrome');
      I.b(0, 0.85, 0, 1.32, 0.03, 0.72, 0x8a2430, 'fabric');
      I.g('f_vase', -0.42, 1.05, 0, 0.24, 0.36, 0.24, 0xc07a44, 'ceramic');
      I.g('x_ring', -0.42, 1.09, 0, 0.235, 0.235, 3, 0x2a1c14, 'plain', Math.PI / 2);
      for (let i = 0; i < 7; i++)
        I.g(
          'ball',
          Math.cos(i * 0.9) * 0.11,
          0.885,
          Math.sin(i * 0.9) * 0.09,
          0.05,
          0.045,
          0.05,
          i % 2 ? 0xc9a24a : 0x3a8a86,
          'chrome',
        );
      I.g('f_bowl', 0.02, 0.93, -0.2, 0.2, 0.1, 0.2, 0xc9a24a, 'chrome');
      I.g('f_pot', 0.44, 0.98, 0, 0.24, 0.24, 0.24, 0x3a6a7a, 'ceramic');
      for (const k of [-1, 1]) I.g('x_ring', 0.44 + k * 0.13, 1.0, 0, 0.12, 0.14, 1.4, 0x3a6a7a, 'ceramic');
      I.b(0, 1.12, 0, 1.36, 0.54, 0.76, 0xffffff, 'glass');
      I.tag([
        'Three Pots and Some Beads',
        'Found under a house. The humans above did not know about them. They do not know about us either.',
      ]);
      I.spot('look', 0, 0.9, 2, { front: 0 });
    },
    { fc: 0.9 },
  ],
  seats: [
    'Theatre seats',
    3.4,
    0.95,
    0.75,
    (I) => {
      for (let i = 0; i < 6; i++) {
        const x = -1.42 + i * 0.57;
        I.b(x, 0.42, 0.02, 0.48, 0.12, 0.46, 0x8c1f2a, 'fabric');
        I.b(x, 0.72, -0.24, 0.48, 0.56, 0.09, 0x8c1f2a, 'fabric');
        I.b(x + 0.285, 0.52, 0, 0.05, 0.14, 0.44, 0x2a1a14, 'wood');
        I.spot('watch', x, 0.04, 0, { h: 0.49, front: 0.62 });
      }
      I.b(0, 0.18, 0, 3.3, 0.36, 0.12, 0x2a1a14, 'metal');
    },
    { fc: 0.45 },
  ],
  bigstage: [
    'Theatre stage',
    7,
    4,
    3.4,
    (I, r) => {
      const w = I.w;
      I.b(0, 0.4, 0, w, 0.8, 3.4, 0x4a3020, 'planks');
      for (const k of [-1, 1]) I.b(k * (w / 2 - 0.5), 2.3, 1.1, 1.0, 3.0, 0.3, 0x8c1420, 'fabric');
      I.b(0, 3.6, 1.15, w, 0.6, 0.34, 0x8c1420, 'fabric');
      I.b(0, 2.2, -1.6, w, 2.9, 0.05, 0x2b4a63, 'plain');
      I.g('ball', w * 0.22, 2.9, -1.55, 0.9, 0.9, 0.04, 0xffe9a8, 'neon');
      for (const [x, a, role] of [
        [-1.2, 'sing', 'Actor'],
        [0, 'dance', 'Dancer'],
        [1.3, 'gesture', 'Actor'],
      ])
        I.spot(a, x, 0.4, 0, { y: 0.8, front: 2.0, staff: 1, role });
    },
    { fc: 1 },
  ],
  cell: [
    'Holding cell',
    2.6,
    2.5,
    2.4,
    (I) => {
      for (let i = 0; i < 14; i++) I.g('cyl', -1.25 + i * 0.192, 1.25, 1.15, 0.035, 2.5, 0.035, 0x6b7276, 'metal');
      for (const y of [0.1, 1.3, 2.45]) I.b(0, y, 1.15, 2.6, 0.06, 0.06, 0x6b7276, 'metal');
      I.b(0, 0.45, -0.85, 2.2, 0.12, 0.6, 0x8c9194, 'metal');
      I.b(0, 1.25, -1.16, 2.6, 2.5, 0.06, 0xb9b7ae, 'concrete');
      for (const s of [-1, 1]) {
        I.b(s * 1.27, 1.25, 0, 0.06, 2.5, 2.32, 0xb9b7ae, 'concrete');
        I.b(s * 0.95, 0.22, -0.85, 0.08, 0.42, 0.5, 0x6b7276, 'metal');
      }
      I.b(0, 2.47, 0, 2.6, 0.06, 2.34, 0x6b7276, 'metal');
      I.b(-0.62, 0.55, -0.85, 0.9, 0.09, 0.56, 0x5a6a72, 'fabric');
      I.b(-0.98, 0.63, -0.85, 0.26, 0.08, 0.4, 0xd8d8d0, 'fabric');
      I.b(0.1, 1.15, 1.19, 0.1, 0.18, 0.05, 0x2a2e31, 'metal');
      I.b(0, 2.38, -0.6, 0.5, 0.04, 0.12, 0xeaf2ff, 'glow');
    },
    { fc: 0.8 },
  ],
  pole: [
    'Fire pole',
    0.6,
    4,
    0.6,
    (I) => {
      I.g('cyl', 0, 2.05, 0, 0.08, 4.1, 0.08, 0xe0b84a, 'chrome');
      I.g('cyl', 0, 0.04, 0, 1.1, 0.06, 1.1, 0x26292b, 'rubber');
    },
  ],
  lockers: [
    'Lockers',
    2.0,
    1.95,
    0.5,
    (I, r) => {
      const c = pk(r, [0x3a627e, 0x8c2f2a, 0x4f6a62]);
      for (let i = 0; i < 5; i++) {
        I.b(-0.8 + i * 0.4, 0.97, 0, 0.385, 1.9, 0.48, c, 'metal');
        for (let k = 0; k < 3; k++) I.b(-0.8 + i * 0.4, 1.6 + k * 0.06, 0.243, 0.22, 0.014, 0.008, 0x15171a, 'plain');
      }
      I.spot('stock', 0, 0.75, 2, { front: 0 });
    },
    { fc: 0.7 },
  ],
  carlift: [
    'Car on lift',
    2.6,
    3.0,
    5.0,
    (I, r) => {
      for (const k of [-1, 1]) {
        I.b(k * 1.2, 1.4, 0, 0.22, 2.8, 0.4, 0x2c5c8c, 'metal');
        I.b(k * 0.7, 1.18, 0, 1.0, 0.1, 0.3, 0xe0a030, 'metal');
      }
      const t = pk(r, ['sedan', 'suv', 'hatch']),
        c = pk(r, [0x8c2f2a, 0x2f4a63, 0xd8d9d6]);
      for (const [k, m] of [
        ['paint', 'carPaint'],
        ['glass', 'cglass'],
        ['trim', 'vtrim'],
        ['light', 'vlight'],
      ])
        I.g('v_' + t + '_' + k, 0, 1.24, 0, 1, 1, 1, k === 'paint' ? c : 0xffffff, m);
      I.spot('overhead', 0, 1.0, 2, { front: 0, staff: 1, role: 'Mechanic' });
    },
    { thin: 1 },
  ],
  engine: [
    'Fire engine',
    2.5,
    3.1,
    8.3,
    (I) => {
      for (const [k, m] of [
        ['paint', 'carPaint'],
        ['glass', 'cglass'],
        ['trim', 'vtrim'],
        ['light', 'vlight'],
      ])
        I.g('v_fire_' + k, 0, 0.02, 0, 1, 1, 1, k === 'paint' ? 0xb3201a : 0xffffff, m, 0, Math.PI);
    },
  ],
  toolchest: [
    'Tool chest',
    1.1,
    1.1,
    0.5,
    (I) => {
      I.b(0, 0.55, 0, 1.1, 1.0, 0.48, 0xb03020, 'metal');
      for (let i = 0; i < 5; i++) I.b(0, 0.18 + i * 0.18, 0.245, 1.0, 0.02, 0.015, 0xd9dcde, 'chrome');
    },
    {},
  ],
  vending: [
    'Vending machine',
    0.95,
    1.85,
    0.78,
    (I, r) => {
      I.b(0, 0.92, 0, 0.95, 1.84, 0.76, pk(r, [0xb02a26, 0x24508c]), 'metal');
      for (let i = 0; i < 5; i++) goods(I, r, 0.6, 0.42 + i * 0.26, 0.36, FOOD, 0.18);
      I.b(-0.08, 1.05, 0.395, 0.68, 1.4, 0.01, 0xeafaff, 'glass');
      I.b(0.37, 1.2, 0.39, 0.14, 0.3, 0.01, 0x9fe0ff, 'screen');
      I.spot('phone', 0, 0.85, 2, { front: 0 });
    },
    { fc: 0.7 },
  ],
  cooler: [
    'Water cooler',
    0.36,
    1.4,
    0.36,
    (I) => {
      I.b(0, 0.48, 0, 0.34, 0.96, 0.34, 0xeceeee, 'plain');
      I.g('cyl', 0, 1.18, 0, 0.28, 0.42, 0.28, 0x9fd0e6, 'ceramic');
      I.spot('drinkup', 0, 0.6, 2, { front: 0 });
      I.spot('chat', 0.75, 0.55, 2, { front: 0 });
    },
    { fc: 0.6 },
  ],
  printer: [
    'Printer',
    0.8,
    1.1,
    0.6,
    (I) => {
      I.b(0, 0.4, 0, 0.76, 0.8, 0.56, 0xd8d9d6, 'plain');
      I.b(0, 0.94, 0, 0.72, 0.26, 0.52, 0x3a3e41, 'plain');
      I.b(0.2, 1.09, 0.18, 0.22, 0.02, 0.12, 0x9fe0ff, 'screen');
      I.spot('operate', 0, 0.7, 2, { front: 0 });
    },
    { fc: 0.6 },
  ],
  reception: [
    'Reception desk',
    3.0,
    1.15,
    1.0,
    (I, r, o) => {
      const w = I.w;
      I.b(0, 0.55, 0.15, w, 1.1, 0.3, o.c ?? 0xc7a67a, 'wood');
      I.b(0, 1.12, 0.12, w + 0.05, 0.05, 0.42, 0xe9e4da, 'marble');
      I.b(0, 0.74, -0.25, w - 0.1, 0.04, 0.6, 0xe9e4da, 'wood');
      I.b(0, 0.3, 0.31, w - 0.3, 0.03, 0.012, 0xffe0a8, 'glow');
      monitor(I, -w * 0.2, 0.76, -0.12, 0x9fd8ff);
      monitor(I, w * 0.25, 0.76, -0.12, 0x9fd8ff);
      I.g('leaf', w * 0.42, 1.35, 0.12, 0.36, 0.4, 0.36, 0x6f9550, 'leaf');
      I.spot('serve', -w * 0.2, -0.72, 0, { front: 0, staff: 1, role: o.role || 'Receptionist' });
      I.spot('order', 0, 1.0, 2, { front: 0 });
    },
    { fc: 1.1, bc: 0.8 },
  ],
  piano: [
    'Piano',
    1.5,
    1.25,
    1.3,
    (I) => {
      I.b(0, 0.62, -0.35, 1.5, 1.24, 0.58, 0x17181a, 'ceramic');
      I.b(0, 0.72, 0.02, 1.4, 0.05, 0.26, 0xf4f2ea, 'ceramic');
      I.b(0, 0.75, -0.05, 1.36, 0.02, 0.1, 0x17181a, 'plain');
      I.b(0, 0.46, 0.45, 0.8, 0.08, 0.34, 0x2a1a14, 'fabric');
      I.b(0, 0.22, 0.45, 0.6, 0.42, 0.2, 0x17181a, 'wood');
      I.spot('piano', 0, 0.46, 2, { h: 0.5, front: -0.7 });
    },
  ],
  toybox: [
    'Toys',
    1.3,
    0.6,
    0.9,
    (I, r) => {
      for (let i = 0; i < 9; i++)
        I.b((r() - 0.5) * 1.1, 0.1 + r() * 0.25, (r() - 0.5) * 0.7, 0.16, 0.16, 0.16, pk(r, FOOD), 'plain');
      I.b(-0.3, 0.2, -0.2, 0.6, 0.4, 0.4, 0x3a77b5, 'plain');
      I.spot('kneel', 0.1, 0.75, 2, { front: 0, kid: 1 });
    },
    { fc: 0.7 },
  ],
  easel: [
    'Easel',
    0.9,
    1.8,
    0.8,
    (I, r) => {
      for (const k of [-1, 1]) I.b(k * 0.28, 0.85, 0, 0.05, 1.75, 0.05, 0x9b7550, 'wood', -0.12, 0, k * -0.1);
      I.b(0, 1.22, 0.1, 0.8, 0.62, 0.04, 0xf6f3ea, 'plain', -0.1);
      for (let i = 0; i < 5; i++)
        I.b((r() - 0.5) * 0.5, 1.22 + (r() - 0.5) * 0.36, 0.135, 0.2, 0.14, 0.006, pk(r, BOOK), 'plain', -0.1);
      I.spot('paint', 0, 0.85, 2, { front: 0 });
    },
    { fc: 0.8 },
  ],
};

// Two modules must not use the same name for a piece of furniture.
for (const L of [HOME_ITEMS, MUSEUM_ITEMS, CLINIC_ITEMS, OFFICE_ITEMS, HOTEL_ITEMS, CIVIC_ITEMS])
  for (const [n, D] of Object.entries(L)) {
    if (ITEMS[n]) throw new Error('Furniture named twice: ' + n);
    ITEMS[n] = D;
  }

// Builds one piece of furniture at (u,v) from the middle of the building, turned k quarter turns. Activity spots are added to `spots`.
// A piece tilted by rx, ry, rz (applied as x, then y, then z, like three.js does), on furniture that is itself turned by a.
export function turned(rx, ry, rz, a) {
  if (!rx || !a) return [rx, ry + a, rz];
  const [c, s, d, t, e, u] = [Math.cos(rx), Math.sin(rx), Math.cos(ry), Math.sin(ry), Math.cos(rz), Math.sin(rz)],
    [A, B] = [Math.cos(a), Math.sin(a)];
  const m = [
      [d * e, -d * u, t],
      [c * u + s * t * e, c * e - s * t * u, -s * d],
      [s * u - c * t * e, s * e + c * t * u, c * d],
    ],
    x = m[0].map((v, i) => A * v + B * m[2][i]),
    z = m[2].map((v, i) => A * v - B * m[0][i]),
    y = Math.asin(Math.max(-1, Math.min(1, x[2])));
  return Math.abs(x[2]) < 0.9999999
    ? [Math.atan2(-m[1][2], z[2]), y, Math.atan2(-x[1], x[0])]
    : [Math.atan2(z[1], m[1][1]), y, 0];
}
export function placeItem(E, ch, b, kind, u, v, k, { y, level: f, r, spots, o = {} }) {
  const D = ITEMS[kind],
    opt = D[5] || {},
    w = o.w ?? D[1],
    hgt = D[2],
    d = D[3],
    odd = k % 2,
    ww = odd ? d : w,
    dd = odd ? w : d,
    a = (k * Math.PI) / 2,
    co = Math.round(Math.cos(a)),
    si = Math.round(Math.sin(a));
  const P = E.part(ch, D[0], b.x + u, y + hgt / 2, b.z + v, ww, hgt, dd, 0xb5a084, {
    b,
    level: f,
    kind: 'furniture',
    solid: !opt.ghost && !opt.hang && !opt.thin,
  });
  if (opt.thin)
    for (const s of [-1, 1])
      E.collider(
        ch,
        b.x + u + (odd ? 0 : s * (w / 2 - 0.1)),
        y + hgt / 2,
        b.z + v + (odd ? s * (w / 2 - 0.1) : 0),
        0.3,
        hgt,
        0.4,
        P,
      );
  const I = {
    w,
    hue,
    at: Math.abs(Math.round((b.x + u) * 131 + (b.z + v) * 37 + y * 17)),
    aid: () => {
      P.aid = true;
    },
    as: (name, make) => {
      const n = P.entries.length;
      make();
      const list = P.entries.slice(n);
      if (list.length) (P.loose ??= []).push({ name, list });
    },
    tag: (t) => {
      P.tag = t;
      P.face = a;
    },
    mark: (x, z, t) => (P.tags ??= []).push({ x: b.x + u + x * co + z * si, z: b.z + v - x * si + z * co, tag: t }),
    b: (x, yy, z, sx, sy, sz, c, m = 'paint', rx = 0, ry = 0, rz = 0) => {
      const px = b.x + u + x * co + z * si,
        pz = b.z + v - x * si + z * co;
      const g = m === 'fabric' ? 'f_cushion' : 'box';
      if (rx || ry || rz) E.shape(ch, px, y + yy, pz, sx, sy, sz, c, g, m, P, ...turned(rx, ry, rz, a));
      else E.shape(ch, px, y + yy, pz, odd ? sz : sx, sy, odd ? sx : sz, c, g, m, P);
    },
    g: (g, x, yy, z, sx, sy, sz, c, m = 'paint', rx = 0, ry = 0, rz = 0) =>
      E.shape(
        ch,
        b.x + u + x * co + z * si,
        y + yy,
        b.z + v - x * si + z * co,
        sx,
        sy,
        sz,
        c,
        g,
        m,
        P,
        ...turned(rx, ry, rz, a),
      ),
    spot: (act, x, z, face, q = {}) => {
      const fa = a + (face * Math.PI) / 2,
        px = b.x + u + x * co + z * si,
        pz = b.z + v - x * si + z * co,
        fr = q.front || 0,
        sd = q.side || 0;
      const ax = px + Math.sin(fa) * fr + (sd ? co * sd * Math.sign(x || 1) : 0),
        az = pz + Math.cos(fa) * fr - (sd ? si * sd * Math.sign(x || 1) : 0);
      spots.push({
        x: px,
        y: y + (q.y || 0),
        z: pz,
        ax,
        az,
        yaw: fa,
        act,
        h: q.h || 0,
        staff: !!q.staff,
        role: q.role,
        kid: !!q.kid,
        b,
        f,
        p: P,
        used: null,
      });
    },
  };
  D[4](I, r, o);
  return P;
}

// ---------- Floor plans ----------
export function furnish(E, ch, b, f, y, h, slab) {
  const r = E.rand(b.seed + f * 7919),
    iw = b.w - 0.55,
    id = b.d - 0.55,
    rects = [],
    spots = [],
    lu = b.liftX - b.x,
    lv = b.liftZ - b.z,
    hw = iw / 2,
    hd = id / 2,
    U = USES[b.use];
  const rect = (u, v, w, d, soft) => ({ x0: u - w / 2, x1: u + w / 2, z0: v - d / 2, z1: v + d / 2, soft }),
    hits = (a) =>
      rects.some(
        (q) =>
          !(a.soft && q.soft) && a.x0 < q.x1 - 0.02 && a.x1 > q.x0 + 0.02 && a.z0 < q.z1 - 0.02 && a.z1 > q.z0 + 0.02,
      );
  rects.push(rect(lu, lv, 2.3, 2.3, 1));
  if (f === 0)
    for (const d of b.doors || []) {
      const u = d.x - b.x,
        v = d.z - b.z;
      rects.push(
        d.side === 's'
          ? rect(u, v - 1.5, 2.5, 3.2, 1)
          : d.side === 'n'
            ? rect(u, v + 1.5, 2.5, 3.2, 1)
            : rect(u + (d.side === 'w' ? 1.4 : -1.4), v, 3, 2.4, 1),
      );
    }
  const plane = (u, v, w, d, m, c, lift = 0.012) =>
    E.shape(ch, b.x + u, y + lift, b.z + v, w, 1, d, c, 'plane', m, slab || null);
  const lamps = [],
    walls = [],
    rooms = [];
  const light = (u, v, w = 0.9, d = 0.9) => {
    lamps.push([u, v, 'flat']);
    E.box(ch, b.x + u, y + h - 0.29, b.z + v, w, 0.05, d, 0xfff0d4, slab || null, 'glow');
    E.addLight(ch, b.x + u, y + h - 0.7, b.z + v, b);
  };
  const grid = (x0, x1, z0, z1, step = 4.4, w = 1.2, d = 0.3) => {
    const nx = Math.max(1, Math.round((x1 - x0) / step)),
      nz = Math.max(1, Math.round((z1 - z0) / step));
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) light(x0 + ((i + 0.5) * (x1 - x0)) / nx, z0 + ((j + 0.5) * (z1 - z0)) / nz, w, d);
  };
  const pendant = (u, v) => {
    lamps.push([u, v, 'pendant']);
    E.box(ch, b.x + u, y + h - 0.75, b.z + v, 0.02, 1.3, 0.02, 0x1d2022, null, 'metal');
    E.shape(ch, b.x + u, y + h - 1.5, b.z + v, 0.38, 0.26, 0.38, 0xffd9a0, 'cyl', 'glow');
    E.addLight(ch, b.x + u, y + h - 1.7, b.z + v, b);
  };
  // Interior wall along x (from u0..u1 at v) or along z, with optional door gap centred at t.
  const wall = (alongX, c, a0, a1, door, col = 0xe9e2d4) => {
    const segs =
      door === undefined
        ? [[a0, a1, 0]]
        : [
            [a0, door - 0.58, 0],
            [door + 0.58, a1, 0],
            [door - 0.58, door + 0.58, 1],
          ];
    for (const [p, q, head] of segs) {
      if (q - p < 0.08) continue;
      const m = (p + q) / 2,
        l = q - p,
        hh = head ? h - 0.24 - 2.2 : h - 0.24,
        cy = y + (head ? 2.2 + hh / 2 : hh / 2),
        u = alongX ? m : c,
        v = alongX ? c : m,
        ww = alongX ? l : 0.13,
        dd = alongX ? 0.13 : l;
      const P = E.part(ch, 'Interior wall', b.x + u, cy, b.z + v, ww, hh, dd, col, {
        b,
        level: f,
        kind: 'furniture',
        solid: !head,
      });
      walls.push({ P, alongX, u, v, l, head, cy, hh, bare: col === 0xe9e2d4 });
      E.box(ch, b.x + u, cy, b.z + v, ww, hh, dd, col, P, 'paint');
      if (!head) {
        E.box(
          ch,
          b.x + u,
          y + 0.06,
          b.z + v,
          ww + (alongX ? 0 : 0.03),
          0.12,
          dd + (alongX ? 0.03 : 0),
          0xf6f3ec,
          P,
          'plain',
        );
        rects.push(rect(u, v, ww, dd));
      } else
        for (const k of [-1, 1])
          E.box(
            ch,
            b.x + u + (alongX ? k * 0.6 : 0),
            y + 1.1,
            b.z + v + (alongX ? 0 : k * 0.6),
            alongX ? 0.07 : 0.19,
            2.2,
            alongX ? 0.19 : 0.07,
            0xf6f3ec,
            P,
            'plain',
          );
    }
    if (door !== undefined) rects.push(alongX ? rect(door, c, 1.2, 2.0, 1) : rect(c, door, 2.0, 1.2, 1));
  };
  const put = (kind, u, v, k = 0, o = {}) => {
    const D = ITEMS[kind],
      opt = D[5] || {},
      w = o.w ?? D[1],
      hgt = D[2],
      d = D[3],
      odd = k % 2,
      ww = odd ? d : w,
      dd = odd ? w : d,
      a = (k * Math.PI) / 2,
      co = Math.round(Math.cos(a)),
      si = Math.round(Math.sin(a)),
      X = o.room || [-hw, hw, -hd, hd];
    if (u - ww / 2 < X[0] - 0.03 || u + ww / 2 > X[1] + 0.03 || v - dd / 2 < X[2] - 0.03 || v + dd / 2 > X[3] + 0.03)
      return null;
    const me = rect(u, v, ww - 0.02, dd - 0.02, opt.ghost ? 1 : 0);
    if (!opt.air && hits(me)) return null;
    const extra = [];
    for (const [q, s] of [
      [opt.fc, 1],
      [opt.bc, -1],
    ])
      if (q) {
        const e = (d / 2 + q / 2) * s,
          R = rect(u + e * si, v + e * co, odd ? q : w * 0.7, odd ? w * 0.7 : q, 1);
        if (hits(R)) return null;
        extra.push(R);
      }
    if (!opt.ghost || opt.fc) rects.push(me);
    rects.push(...extra);
    return placeItem(E, ch, b, kind, u, v, k, { y, level: f, r: o.r || r, spots, o });
  };
  // Slide along a wall until the item fits. Sides: n(back) s(front) w e, relative to the room.
  const hug = (side, kind, room, t = 0.5, o = {}) => {
    const D = ITEMS[kind],
      w = o.w ?? D[1],
      d = D[3],
      [x0, x1, z0, z1] = room,
      hz = side === 'n' || side === 's',
      lo = (hz ? x0 : z0) + w / 2,
      hi = (hz ? x1 : z1) - w / 2,
      k = { n: 0, w: 1, s: 2, e: 3 }[side],
      off = o.off || 0;
    if (hi < lo) return null;
    const c0 = lo + (hi - lo) * t;
    for (let q = 0; q < 26; q++) {
      const c = c0 + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * 0.4;
      if (c < lo - 0.01 || c > hi + 0.01) continue;
      const u = hz ? c : side === 'w' ? x0 + d / 2 + off : x1 - d / 2 - off,
        v = hz ? (side === 'n' ? z0 + d / 2 + off : z1 - d / 2 - off) : c,
        p = put(kind, u, v, k, { ...o, room });
      if (p) return p;
    }
    return null;
  };
  // Rows spread out to fill the room when the item limit would otherwise leave one end bare.
  const rows = (kind, room, k, gx, gz, o = {}, limit = 99) => {
    const D = ITEMS[kind],
      w = k % 2 ? D[3] : (o.w ?? D[1]),
      d = k % 2 ? (o.w ?? D[1]) : D[3],
      [x0, x1, z0, z1] = room,
      nx = Math.max(1, Math.floor((x1 - x0 + gx) / (w + gx))),
      n0 = Math.max(1, Math.floor((z1 - z0 + gz) / (d + gz))),
      nz = Math.min(n0, Math.max(1, Math.ceil((limit * 1.25) / nx)));
    if (nz > 1) gz = Math.min(gz + 1.9, (z1 - z0 - nz * d) / (nz - 1));
    let n = 0;
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        if (n >= limit) return n;
        if (
          put(kind, (x0 + x1) / 2 + (i - (nx - 1) / 2) * (w + gx), (z0 + z1) / 2 + (j - (nz - 1) / 2) * (d + gz), k, o)
        )
          n++;
      }
    return n;
  };
  const art = (room, n = 2) => {
    for (let i = 0; i < n; i++) hug(pk(r, ['n', 'w', 'e']), 'painting', room, r());
  };
  const all = [-hw, hw, -hd, hd];
  // Shops keep a staff room behind the lift; returns [front room, back room or null].
  const split = (col) => {
    const v = lv - 1.35;
    if (v + hd < 2.3) return [all, null];
    wall(true, v, -hw, hw, -hw * 0.45, col);
    return [
      [-hw, hw, v + 0.08, hd],
      [-hw, hw, -hd, v - 0.08],
    ];
  };
  const floorM = (m, c) => plane(0, 0, iw, id, m, c);
  const living = (R) => {
    rooms.push(['living', R]);
    const [x0, x1, z0, z1] = R,
      w = x1 - x0,
      tvSide = w > 4 ? 'w' : 'n';
    put('rug', (x0 + x1) / 2 - (tvSide === 'w' ? 0.2 : 0), (z0 + z1) / 2, tvSide === 'w' ? 1 : 0, { room: R });
    hug(tvSide, 'tv', R, 0.5);
    const cx = (x0 + x1) / 2,
      cz = (z0 + z1) / 2;
    if (tvSide === 'w') {
      put('sofa', Math.min(x0 + 4, x1 - 0.6), cz, 3, { room: R });
      put('coffee', Math.min(x0 + 2.6, x1 - 1.8), cz, 1, { room: R });
    } else {
      put('sofa', cx, Math.min(z0 + 3.6, z1 - 0.6), 2, { room: R });
      put('coffee', cx, z0 + 2.2, 0, { room: R });
    }
    hug('s', 'armchair', R, 0.15, { c: pk(r, SOFT) });
    hug('n', 'bookshelf', R, 0.85);
    hug('e', 'plant', R, 0.95);
    hug('w', 'lampstand', R, 0.05);
    art(R, 2);
    if (r() < 0.35) hug('n', 'piano', R, 0.1);
    if (r() < 0.4) hug('s', 'toybox', R, 0.8);
  };
  const kitchen = (R) => {
    rooms.push(['kitchen', R]);
    hug('n', 'kitchen', R, 0.3) || hug('w', 'kitchen', R, 0.5);
    hug('n', 'fridge', R, 1) || hug('w', 'fridge', R, 0.9) || hug('e', 'fridge', R, 0);
  };
  const bedroom = (R, kid) => {
    rooms.push([kid ? 'kids' : 'bedroom', R]);
    hug('w', 'bed', R, 0.5) || hug('n', 'bed', R, 0.5) || hug('e', 'bed', R, 0.5);
    hug('w', 'nightstand', R, 0.15);
    hug('e', 'wardrobe', R, 0.4) || hug('n', 'wardrobe', R, 0.8);
    hug('s', 'dresser', R, 0.5);
    if (r() < 0.6) hug('e', 'desk', R, 0.9);
    hug('n', 'plant', R, 1);
    if (kid) hug('s', 'toybox', R, 0.1);
    art(R, 1);
  };
  const bath = (R) => {
    rooms.push(['bath', R]);
    plane((R[0] + R[1]) / 2, (R[2] + R[3]) / 2, R[1] - R[0], R[3] - R[2], 'tiles', 0xf2f4f2, 0.018);
    hug('n', 'bathtub', R, 0.1) || hug('w', 'bathtub', R, 0.1);
    hug('w', 'basin', R, 0.7) || hug('s', 'basin', R, 0.3);
    hug('w', 'toilet', R, 1) || hug('n', 'toilet', R, 1);
  };
  const mid = (R) => [(R[0] + R[1]) / 2, (R[2] + R[3]) / 2];
  const plans = {
    house() {
      floorM('planks', pk(r, [0xd8b48a, 0xb98d64, 0xe6cda6]));
      const u = lu - 1.5,
        v = 0.2;
      wall(true, v, -hw, u, -hw * 0.35);
      wall(false, u, -hd, v, -hd * 0.35);
      const K = [-hw, u - 0.08, -hd, v - 0.08],
        L = [-hw, u + 1.2, v + 0.08, hd],
        D = [u + 1.2, hw, v, hd],
        H = [u + 0.08, hw, -hd, v];
      plane(...mid(K), K[1] - K[0], K[3] - K[2], 'tiles', 0xe8e2d6, 0.018);
      kitchen(K);
      put('dining', (K[0] + K[1]) / 2 + 0.2, (K[2] + K[3]) / 2 + 0.6, 0, { room: K }) ||
        put('cafetable', K[1] - 1.2, K[3] - 1.3, 0, { room: K });
      living(L);
      hug('e', 'desk', D, 0.6);
      hug('e', 'bookshelf', D, 0.2);
      hug('s', 'plant', D, 1);
      hug('e', 'washer', H, 0.5, {});
      hug('n', 'lockers', H, 0.9);
      art(H, 1);
      for (const q of [K, L, D, H]) light(...mid(q), 0.6, 0.6);
    },
    bedrooms() {
      floorM('planks', pk(r, [0xd8b48a, 0xc9a478]));
      const u = lu - 1.5,
        v = 0.2;
      wall(true, v, -hw, u, -hw * 0.25);
      wall(true, v, u, hw, (u + hw) / 2);
      wall(false, u, v, hd);
      const bw = -hw + Math.min(3.1, iw * 0.24);
      wall(false, bw, -hd, v, -hd * 0.4);
      const A = [-hw, u - 0.08, v + 0.08, hd],
        B = [u + 0.08, hw, v + 0.08, hd],
        T = [-hw, bw - 0.08, -hd, v - 0.08],
        S = [bw + 0.08, hw, -hd, v - 0.08];
      bedroom(A, false);
      bedroom(B, true);
      bath(T);
      hug('n', 'desk', S, 0.15);
      hug('n', 'bookshelf', S, 0.6);
      hug('e', 'armchair', S, 0.9);
      if (r() < 0.5) hug('n', 'easel', S, 1);
      for (const q of [A, B, T, S]) light(...mid(q), 0.6, 0.6);
    },
    flat() {
      floorM('planks', pk(r, [0xd8b48a, 0xb98d64, 0xa87d56]));
      const v1 = lv + 1.35,
        v0 = lv - 1.35,
        back = v0 + hd > 2.6;
      wall(true, v1, -hw, hw, hw * 0.1);
      if (back) wall(true, v0, -hw, hw, -hw * 0.5);
      plane(0, lv, iw, 2.6, 'carpet', 0x7a5a52, 0.016);
      const md = v1 + Math.min(4.6, (hd - v1) * 0.42);
      wall(false, -hw * 0.1, v1, md, (v1 + md) / 2 + 0.3);
      wall(true, md, -hw, -hw * 0.1);
      wall(false, hw * 0.38, v1, md, (v1 + md) / 2 + 0.3);
      const A = [-hw, -hw * 0.1 - 0.08, v1 + 0.08, md - 0.08],
        T = [hw * 0.38 + 0.08, hw, v1 + 0.08, md - 0.08],
        mx = (hd + md) / 2 + 0.3,
        K = [-hw, hw, md + 0.08, mx],
        L = [-hw, hw, mx, hd];
      rooms.push(['kitchen', K]);
      wall(true, md, hw * 0.38, hw);
      bedroom(A, false);
      bath(T);
      plane((K[0] + K[1]) / 2, (K[2] + K[3]) / 2, iw, K[3] - K[2], 'tiles', 0xe4ddd0, 0.016);
      hug('e', 'kitchen', K, 0.5);
      hug('e', 'fridge', K, 1);
      put('dining', -hw * 0.35, (K[2] + K[3]) / 2, 0, { room: K });
      living(L);
      if (back) {
        const B = [-hw, hw, -hd, v0 - 0.08];
        const c = 0.0;
        wall(false, c, -hd, v0, -hd + (v0 + hd) * 0.55);
        const B1 = [-hw, c - 0.08, -hd, v0 - 0.08],
          B2 = [c + 0.08, hw, -hd, v0 - 0.08];
        living(B1);
        bedroom(B2, true);
        light(...mid(B1), 0.6, 0.6);
        light(...mid(B2), 0.6, 0.6);
      }
      light(-hw * 0.4, lv, 0.6, 0.6);
      for (const q of [A, T, K, L]) light(...mid(q), 0.7, 0.7);
    },
    office() {
      floorM('carpet', pk(r, [0x77808a, 0x8a8478, 0x5f6f74]));
      const mz = hd - 4.2,
        mx = -hw + Math.min(5, iw * 0.42),
        M = [-hw, mx - 0.08, mz + 0.08, hd];
      wall(true, mz, -hw, mx, undefined);
      wall(false, mx, mz, hd, mz + 1.2);
      put('meeting', ...mid(M), 0, { room: M });
      hug('w', 'whiteboard', M, 0.5);
      rows('desk', [-hw + 0.4, hw - 0.4, lv + 1.8, mz - 0.6], 0, 0.7, 1.0, { staff: 1, role: 'Analyst' }, 18);
      rows('desk', [-hw + 0.4, lu - 1.5, -hd + 0.8, lv + 1.2], 0, 0.7, 1.0, { staff: 1, role: 'Designer' }, 6);
      rows('desk', [mx + 1.0, hw - 0.4, mz, hd - 0.4], 0, 0.7, 1.0, { staff: 1, role: 'Engineer' }, 6);
      hug('e', 'printer', all, 0.2);
      hug('n', 'cooler', all, 0.95);
      hug('n', 'kitchen', all, 0.05);
      hug('e', 'plant', all, 0.98);
      hug('s', 'sofa', all, 0.8, { act: 'phoneSit' });
      art(all, 2);
      grid(-hw, hw, -hd, hd, 3.8, 1.4, 0.3);
    },
    rooms() {
      floorM('carpet', pk(r, [0x7a4a48, 0x4a5a72, 0x6a6a4e]));
      const v1 = lv + 1.35,
        v0 = lv - 1.35,
        n = Math.max(1, Math.floor((hd - v1) / 4.6));
      const L = (hd - v1) / n;
      for (let i = 0; i < n; i++) {
        const a = v1 + i * L,
          c = a + L,
          m = (a + c) / 2;
        for (const k of [-1, 1]) {
          wall(false, k * 0.8, a, c, a + 1.0);
          const R = k < 0 ? [-hw, -0.88, a + 0.08, c - 0.08] : [0.88, hw, a + 0.08, c - 0.08];
          wall(true, c - 0.02, R[0], R[1], undefined);
          hug(k < 0 ? 'w' : 'e', 'bed', R, 0.6);
          hug(k < 0 ? 'w' : 'e', 'nightstand', R, 0.1);
          hug('s', 'desk', R, 0.3) || hug('n', 'desk', R, 0.9);
          hug('s', 'armchair', R, 0.9);
          light(...mid(R), 0.6, 0.6);
        }
        light(0, m, 0.4, 0.4);
      }
      wall(true, v1, -hw, -0.8, undefined);
      wall(true, v1, 0.8, hw, undefined);
      if (v0 + hd > 2.6) {
        wall(true, v0, -hw, hw, -hw * 0.4);
        bedroom([-hw, hw, -hd, v0 - 0.08]);
        light(0, (-hd + v0) / 2);
      }
      hug('w', 'plant', [-hw, hw, v0, v1], 0.5);
      light(-hw * 0.5, lv);
    },
    ward() {
      floorM('tiles', 0xdfe8e6);
      const R = [-hw, hw, lv + 1.6, hd];
      const n = Math.floor((R[3] - R[2]) / 2.5);
      for (let i = 0; i < n; i++) for (const s of ['w', 'e']) hug(s, 'hospbed', R, n > 1 ? i / (n - 1) : 0.5);
      put('reception', 0, lv + 3.0, 0, { role: 'Ward nurse', c: 0xe9eef0 });
      hug('n', 'lockers', all, 0.1);
      hug('n', 'waiting', all, 0.4);
      hug('n', 'desk', all, 0.7, { staff: 1, role: 'Doctor' });
      grid(-hw, hw, -hd, hd, 4, 1.4, 0.5);
    },
    hospital() {
      floorM('tiles', 0xe4ecea);
      const v = lv - 1.4,
        big = hd + v > 2.5;
      if (big) {
        wall(true, v, -hw, hw, -hw * 0.4, 0xe6efee);
        const X = [-hw, hw, -hd, v - 0.08];
        rows('hospbed', X, 0, 1.0, 0.4, {}, 4);
      }
      put('reception', -hw * 0.35, lv + 1.2, 0, { w: 3.6, role: 'Receptionist', c: 0xdfe9ea });
      const F = [-hw, hw, lv + 1.6, hd];
      rows('waiting', [-hw * 0.95, hw * 0.2, lv + 4, hd - 1.4], 0, 0.8, 1.3, {}, 12);
      put('coffee', -hw * 0.2, hd - 2.6, 0);
      wall(false, hw * 0.35, lv + 3.2, hd - 0.2, (lv + hd) / 2 + 1);
      const X2 = [hw * 0.35 + 0.08, hw, lv + 3.2, hd];
      hug('e', 'hospbed', X2, 0.15);
      hug('e', 'hospbed', X2, 0.6);
      hug('e', 'desk', X2, 0.95, { staff: 1, role: 'Doctor' });
      hug('w', 'vending', F, 0.4);
      hug('w', 'plant', F, 0.98);
      grid(-hw, hw, -hd, hd, 4, 1.5, 0.5);
    },
    clinic() {
      floorM('tiles', 0xe4ecea);
      const [F, B] = split(0xe6efee);
      put('counter', -hw * 0.35, lv + 1.6, 0, {
        w: Math.min(4, iw * 0.36),
        c: 0xe8efee,
        m: 'paint',
        role: 'Pharmacist',
      });
      rows(
        'shelf',
        [-hw + 0.9, hw * 0.15, lv + 4.2, hd - 3],
        1,
        1.5,
        0.4,
        { pal: [0xffffff, 0x4fa3c7, 0xe8554a, 0x6fc08a, 0xf0d050] },
        4,
      );
      hug('e', 'waiting', F, 0.6);
      hug('e', 'waiting', F, 0.95);
      hug('w', 'plant', F, 0.98);
      if (B) {
        hug('n', 'hospbed', B, 0.2);
        hug('n', 'hospbed', B, 0.6);
        hug('n', 'desk', B, 1, { staff: 1, role: 'Doctor' });
      }
      grid(-hw, hw, -hd, hd, 4, 1.4, 0.4);
    },
    cafe() {
      floorM('planks', 0x9d7148);
      const [F, B] = split(0x6d4c3a);
      hug('n', 'espresso', F, 0.12, { off: 0.02 });
      b.bar = put('counter', -hw * 0.42, F[2] + 2.35, 0, { w: Math.min(3.4, iw * 0.38), role: 'Barista' });
      put('pastry', -hw * 0.42 + Math.min(3.4, iw * 0.38) / 2 + 1.1, F[2] + 2.35, 0, {});
      rows('cafetable', [-hw + 0.4, hw - 0.4, F[2] + 4.2, hd - 0.8], 0, 1.15, 0.75, {}, 15);
      hug('e', 'sofa', F, 0.4, { act: 'drink' });
      hug('e', 'bookshelf', F, 0.12);
      hug('s', 'plant', F, 1);
      hug('s', 'plant', F, 0);
      art(F, 3);
      if (B) {
        hug('n', 'kitchen', B, 0.3);
        hug('n', 'fridge', B, 0.9);
        light(...mid(B));
      }
      for (let i = 0; i < 6; i++)
        pendant(-hw * 0.6 + (i % 3) * hw * 0.6, F[2] + 3.2 + Math.floor(i / 3) * Math.min(6, (hd - F[2]) * 0.4));
    },
    bakery() {
      floorM('tiles', 0xeadfcb);
      const [F, B] = split(0xe8d3b4);
      put('counter', -hw * 0.35, F[2] + 2.1, 0, { w: Math.min(3, iw * 0.34), role: 'Baker' });
      put('pastry', -hw * 0.35 + 2.6, F[2] + 2.1, 0);
      put('pastry', -hw * 0.35 - 2.6, F[2] + 2.1, 0);
      hug('n', 'oven', F, 0.05);
      rows('cafetable', [-hw + 0.4, hw * 0.3, F[2] + 4.6, hd - 1], 0, 1.3, 0.9, {}, 5);
      hug('e', 'shelf', F, 0.6, { pal: [0xc98a45, 0xe0b06a, 0xa86a34] });
      art(F, 2);
      hug('s', 'plant', F, 1);
      if (B) {
        hug('n', 'oven', B, 0.1);
        hug('n', 'oven', B, 0.5);
        hug('n', 'workbench', B, 1);
        light(...mid(B));
      }
      for (let i = 0; i < 4; i++) pendant(-hw * 0.5 + (i % 2) * hw, F[2] + 3 + Math.floor(i / 2) * 4);
    },
    restaurant() {
      floorM('planks', 0x7d5538);
      const [F, B] = split(0x7a2f2a);
      if (B) {
        plane(...mid(B), iw, B[3] - B[2], 'tiles', 0xe8e8e2, 0.018);
        hug('n', 'range', B, 0.1);
        hug('n', 'range', B, 0.5);
        hug('n', 'fridge', B, 1);
        light(...mid(B));
      } else hug('n', 'range', F, 0.1);
      put('counter', -hw * 0.5, F[2] + 1.6, 0, { w: 2.4, role: 'Host' });
      hug('w', 'booth', F, 0.5);
      hug('w', 'booth', F, 0.75);
      hug('w', 'booth', F, 1);
      rows('dining', [-hw + 2.4, hw - 0.4, F[2] + 3.6, hd - 2.4], 0, 1.1, 0.8, {}, 6);
      hug('e', 'spices', F, 0.3);
      art(F, 3);
      hug('s', 'plant', F, 0.95);
      for (let i = 0; i < 6; i++) pendant(-hw * 0.5 + (i % 3) * hw * 0.55, F[2] + 4 + Math.floor(i / 3) * 4);
    },
    aquarium() {
      floorM('marble', 0x2b3c48);
      const [F, B] = split(0x2b5068),
        lamp = (u, v, c = 0x6fd0ff) => {
          E.shape(ch, b.x + u, y + h - 0.34, b.z + v, 0.18, 0.12, 0.18, 0x10181e, 'cyl', 'metal');
          E.shape(ch, b.x + u, y + h - 0.41, b.z + v, 0.13, 0.02, 0.13, 0xbfeaff, 'cyl', 'neon');
          E.addLight(ch, b.x + u, y + h - 1.0, b.z + v, b, c);
        },
        m = (F[2] + F[3]) / 2;
      const near = (kind, u, v, k = 0, o = {}) => {
        for (let q = 0; q < 4; q += 0.45)
          for (let i = 0; i < (q ? 12 : 1); i++) {
            const t = (i * Math.PI) / 6,
              p = put(kind, u + Math.cos(t) * q, v + Math.sin(t) * q, k, o);
            if (p) return p;
          }
        return null;
      };
      put('tunnel', 0, m + 0.4, 0);
      for (const t of [0.02, 0.5, 0.98]) for (const s of ['w', 'e']) hug(s, 'tank', F, t);
      for (const t of [0.42, 0, 1]) hug('n', 'tank', F, t, { w: 3.0 });
      near('counter', hw * 0.45, F[2] + 4.6, 3, { w: 2.0, role: 'Aquarium guide', c: 0x16303f, m: 'plain' });
      for (const k of [-1, 1]) {
        near('jellies', k * 2.9, hd - 2.3);
        near('jellies', k * 2.9, F[2] + 4);
      }
      near('touchpool', 0, hd - 3);
      hug('s', 'waiting', F, 0.1);
      hug('s', 'waiting', F, 0.9);
      if (B) {
        rows('crates', B, 0, 0.8, 0.5, {}, 3);
        light(...mid(B));
      }
      for (const u of [-hw * 0.55, hw * 0.55])
        for (let i = 0; i < 4; i++) lamp(u, F[2] + 1.8 + (i * (F[3] - F[2] - 3)) / 3, i % 2 ? 0x5a8cff : 0x6fe0ff);
      lamp(0, F[3] - 1.6);
      lamp(0, F[2] + 1.6);
    },
    books() {
      floorM('planks', 0xa87d56);
      const [F, B] = split(0x2f4a42);
      put('counter', -hw * 0.4, F[2] + 1.7, 0, { w: 2.6, role: 'Bookseller' });
      for (const s of ['w', 'e']) for (let i = 0; i < 5; i++) hug(s, 'bookshelf', F, i / 4);
      rows('stacks', [-hw + 1.6, hw - 1.6, F[2] + 3.6, hd - 3.4], 0, 0.9, 1.3, {}, 6);
      hug('s', 'armchair', F, 0.12);
      hug('s', 'armchair', F, 0.28);
      hug('s', 'plant', F, 1);
      if (B) {
        hug('n', 'desk', B, 0.2, { staff: 1, role: 'Editor' });
        rows('crates', B, 0, 0.8, 0.5, {}, 2);
        light(...mid(B));
      }
      for (let i = 0; i < 6; i++) pendant(-hw * 0.55 + (i % 3) * hw * 0.55, F[2] + 3 + Math.floor(i / 3) * 5);
    },
    records() {
      floorM('planks', 0x8a6240);
      const [F, B] = split(0x3a2f52);
      put('counter', -hw * 0.4, F[2] + 1.7, 0, { w: 2.6, role: 'Record seller' });
      rows('shelf', [-hw + 1.4, hw - 1.4, F[2] + 3.6, hd - 3.4], 0, 0.9, 1.4, { pal: BOOK }, 8);
      hug('e', 'stage', F, 0.1);
      for (let i = 0; i < 4; i++) hug('w', 'painting', F, i / 3);
      hug('s', 'armchair', F, 0.1);
      if (B) light(...mid(B));
      grid(-hw, hw, F[2], hd, 4, 0.9, 0.2);
    },
    grocery() {
      floorM('tiles', 0xece9e0);
      const [F, B] = split(0xdfe8dc);
      for (let i = 0; i < 6; i++) hug('w', 'freezer', F, i / 5);
      for (let i = 0; i < 3; i++) hug('n', 'freezer', F, 0.1 + i * 0.2);
      rows('shelf', [-hw + 2.0, hw - 3.0, F[2] + 2.6, hd - 4.6], 1, 1.7, 0.1, {}, 12);
      hug('e', 'produce', F, 0.35);
      hug('e', 'produce', F, 0.55);
      for (let i = 0; i < 3; i++) put('counter', -hw * 0.55 + i * 2.7, hd - 2.6, 1, { w: 2.0, role: 'Cashier' });
      hug('s', 'vending', F, 1);
      if (B) {
        rows('rack', B, 0, 0.6, 0.6, {}, 4);
        light(...mid(B));
      }
      grid(-hw, hw, -hd, hd, 3.6, 1.8, 0.25);
    },
    clothes() {
      floorM('planks', 0xd8c3a2);
      const [F, B] = split(0xeae5da);
      b.till = put('counter', -hw * 0.4, F[2] + 1.8, 0, { w: 3, role: 'Shop assistant', c: 0xe9e4da, m: 'marble' });
      rows('clothesrack', [-hw + 1, hw - 1, F[2] + 4.2, hd - 3.2], 0, 1.2, 1.5, {}, 10);
      for (let i = 0; i < 4; i++) hug('s', 'mannequin', F, 0.08 + i * 0.28);
      hug('w', 'sofa', F, 0.35, { act: 'wait' });
      for (let i = 0; i < 3; i++) hug('e', 'bookshelf', F, i / 2, { c: 0xe9e4da });
      if (B) {
        rows('clothesrack', B, 0, 0.8, 0.8, {}, 4);
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 3.4, 0.5, 0.5);
    },
    weapons() {
      floorM('concrete', 0x8d8a84);
      const [F, B] = split(0x4a3430),
        w = Math.min(3, iw * 0.34);
      b.till =
        put('counter', -hw * 0.35, F[2] + 1.9, 0, { w, role: 'Gunsmith', c: 0x3a2c22 }) ||
        hug('w', 'counter', F, 0.4, { w: 2, role: 'Gunsmith', c: 0x3a2c22, off: 0.95 }) ||
        hug('e', 'counter', F, 0.4, { w: 2, role: 'Gunsmith', c: 0x3a2c22, off: 0.95 });
      for (let i = 0; i < 3; i++) hug('w', 'gunwall', F, 0.35 + i * 0.3);
      for (let i = 0; i < 3; i++) hug('e', 'gunwall', F, 0.3 + i * 0.32, { tubes: i % 2 === 0 });
      rows('guncase', [-hw + 1.8, hw - 1.8, F[2] + 4.6, hd - 3], 0, 1.3, 1.6, {}, 6);
      hug('n', 'ammo', F, 0.95);
      hug('s', 'ammo', F, 0.02);
      hug('s', 'ammo', F, 0.98);
      if (B) {
        rows('ammo', B, 0, 0.7, 0.5, {}, 3);
        hug('n', 'workbench', B, 1);
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 3.8, 1.4, 0.25);
    },
    flowers() {
      floorM('concrete', 0xd9d4c8);
      const [F, B] = split(0xe2ead9);
      put('counter', -hw * 0.4, F[2] + 1.8, 0, { w: 2.8, role: 'Florist' });
      for (const s of ['w', 'e']) for (let i = 0; i < 4; i++) hug(s, 'flowerstand', F, i / 3);
      rows('flowerstand', [-hw + 2, hw - 2, F[2] + 3.8, hd - 3], 0, 1.2, 1.3, {}, 6);
      for (let i = 0; i < 3; i++) hug('n', 'plant', F, 0.8 + i * 0.1);
      hug('s', 'flowerstand', F, 0);
      if (B) {
        hug('n', 'workbench', B, 0.3);
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 4, 0.5, 0.5);
    },
    barber() {
      floorM('tiles', 0xdedbd2);
      const [F, B] = split(0xd9c8b8);
      for (let i = 0; i < 5; i++) hug('w', 'salonchair', F, i / 4);
      for (let i = 0; i < 4; i++) hug('e', 'salonchair', F, 0.35 + i * 0.2);
      put('counter', 0, F[2] + 1.8, 0, { w: 2.4, role: 'Stylist' });
      hug('s', 'waiting', F, 0.1);
      hug('s', 'waiting', F, 0.9);
      art(F, 2);
      if (B) light(...mid(B));
      grid(-hw, hw, F[2], hd, 3.6, 1.2, 0.2);
    },
    laundry() {
      floorM('tiles', 0xdbe6ea);
      const [F, B] = split(0xd2e4ea);
      for (const s of ['w', 'e']) for (let i = 0; i < 6; i++) hug(s, 'washer', F, i / 5);
      rows('waiting', [-2, 2, F[2] + 2, hd - 3.4], 0, 0.8, 1.6, {}, 4);
      hug('n', 'vending', F, 0.1);
      if (B) light(...mid(B));
      grid(-hw, hw, F[2], hd, 3.6, 1.8, 0.25);
    },
    arcade() {
      floorM('carpet', 0x3a2f6a);
      const [F, B] = split(0x2a2050);
      for (const s of ['w', 'e']) for (let i = 0; i < 9; i++) hug(s, 'arcadecab', F, i / 8);
      rows('arcadecab', [-hw + 2.6, hw - 2.6, F[2] + 3.6, hd - 3.6], 0, 0.25, 1.5, {}, 14);
      put('counter', -hw * 0.35, F[2] + 1.7, 0, { w: 2.6, role: 'Attendant' });
      put('pool', 0, hd - 3.2, 0);
      hug('s', 'vending', F, 1);
      for (let i = 0; i < 5; i++)
        E.box(
          ch,
          b.x,
          y + h - 0.35,
          b.z + F[2] + 1.5 + (i * (hd - F[2] - 2)) / 5,
          iw - 0.6,
          0.07,
          0.07,
          [0xff4ad0, 0x4ad0ff, 0xffd23a, 0x8a5aff, 0x4aff9a][i],
          null,
          'neon',
        );
      grid(-hw, hw, F[2], hd, 6, 0.5, 0.5);
      if (B) light(...mid(B));
    },
    gym() {
      floorM('rubber', 0x3f4446);
      const [F, B] = split(0x3a3f42);
      for (let i = 0; i < 5; i++) hug('s', 'treadmill', F, i / 4, { off: 0.1 });
      for (let i = 0; i < 4; i++) hug('w', 'treadmill', F, 0.1 + i * 0.25, { off: 0.1 });
      rows('weights', [-hw * 0.35, hw - 1, F[2] + 3, hd - 3], 0, 0.9, 1.0, {}, 9);
      put('mats', 0, hd - 4, 0);
      hug('e', 'dumbbells', F, 0.3);
      hug('e', 'dumbbells', F, 0.6);
      put('mats', -hw * 0.45, F[2] + 3.2, 0);
      put('counter', -hw * 0.5, F[2] + 1.2, 0, { w: 2.4, role: 'Trainer', c: 0x222629, m: 'paint' });
      if (B) {
        for (let i = 0; i < 3; i++) hug('n', 'lockers', B, i / 2);
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 3.6, 2, 0.2);
    },
    bank() {
      floorM('marble', 0xe9e6dc);
      const [F, B] = split(0xd9d2c0);
      hug('n', 'deposit', F, 0.05);
      for (let i = 0; i < 3; i++)
        put('counter', -hw * 0.55 + i * 2.9, F[2] + 3.2, 0, { w: 2.4, role: 'Bank teller', c: 0x4a3527 });
      hug('e', 'atm', F, 0.85);
      hug('e', 'atm', F, 0.95);
      rows('desk', [hw * 0.35, hw - 0.5, F[2] + 5, hd - 4], 0, 0.6, 1.2, { staff: 1, role: 'Loan officer' }, 3);
      hug('w', 'waiting', F, 0.7);
      hug('w', 'waiting', F, 0.95);
      hug('s', 'plant', F, 1);
      hug('s', 'plant', F, 0);
      if (B) {
        light(...mid(B));
        fortify(E, ch, b, { y, h, hw, hd, v: lv - 1.35, u0: -hw * 0.45, spots });
      }
      grid(-hw, hw, F[2], hd, 4.2, 0.7, 0.7);
    },
    lobby() {
      floorM('marble', 0xd9d8d2);
      put('reception', 0, lv + 3.2, 0, { w: 4, role: 'Receptionist' });
      for (const s of ['w', 'e']) {
        hug(s, 'sofa', all, 0.72, { act: 'phoneSit' });
        hug(s, 'sofa', all, 0.9, { act: 'phoneSit' });
        hug(s, 'plant', all, 0.99);
      }
      put('coffee', -hw + 2.3, hd * 0.55, 1);
      hug('n', 'atm', all, 0.05);
      hug('n', 'vending', all, 0.25);
      hug('w', 'desk', all, 0.2, { staff: 1, role: 'Security' });
      art(all, 4);
      put('statue', hw * 0.5, hd * 0.35, 0);
      rows('cafetable', [-hw + 3, -1, hd * 0.0, hd - 3.4], 0, 1.4, 1, {}, 4);
      grid(-hw, hw, -hd, hd, 4.2, 1.6, 0.2);
    },
    foyer() {
      floorM('marble', 0xd6cbb8);
      const [F, B] = split(0xd9ccb6);
      put('reception', -hw * 0.3, F[2] + 2.4, 0, { w: 2.6, role: 'Concierge' });
      for (let i = 0; i < 2; i++) hug('w', 'lockers', F, 0.4 + i * 0.25);
      hug('e', 'sofa', F, 0.7, { act: 'read' });
      hug('e', 'armchair', F, 0.95);
      hug('s', 'plant', F, 0);
      hug('s', 'plant', F, 1);
      put('rug', 0, hd * 0.4, 0);
      art(F, 3);
      hug('w', 'washer', F, 1);
      if (B) {
        for (let i = 0; i < 3; i++) hug('n', 'washer', B, i / 2);
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 4.4, 0.6, 0.6);
    },
    hotel() {
      floorM('marble', 0xdccfb8);
      const [F, B] = split(0x6a4a5a);
      put('reception', -hw * 0.3, F[2] + 2.2, 0, { w: 4, role: 'Hotel concierge', c: 0x4a2f20 });
      put('rug', 0, hd * 0.45, 1);
      hug('w', 'sofa', F, 0.6, { act: 'read' });
      hug('w', 'sofa', F, 0.85, { act: 'phoneSit' });
      hug('e', 'piano', F, 0.3);
      hug('e', 'sofa', F, 0.65, { act: 'drink' });
      hug('e', 'sofa', F, 0.9, { act: 'chatSit' });
      rows('cafetable', [-hw + 2.8, hw - 2.8, F[2] + 5.5, hd - 3], 0, 1.3, 1, {}, 5);
      for (let i = 0; i < 3; i++) hug('s', 'plant', F, i / 2);
      art(F, 3);
      if (B) {
        hug('n', 'range', B, 0.2);
        light(...mid(B));
      }
      for (let i = 0; i < 4; i++) pendant(-hw * 0.5 + (i % 2) * hw, F[2] + 4 + Math.floor(i / 2) * 5);
    },
    school() {
      floorM('planks', 0xd6b88c);
      const v = lv + 1.4;
      wall(true, v, -hw, hw, -hw * 0.2, 0xe8dcae);
      const F = [-hw, hw, v + 0.08, hd],
        two = iw > 15;
      if (f === 0 || !two) {
        hug('w', 'blackboard', F, 0.45);
        rows('schooldesk', [-hw + 3, hw - 0.8, v + 1, hd - 1.4], 1, 0.6, 0.7, {}, 36);
      } else {
        wall(false, 0, v, hd, v + 1.2);
        const A = [-hw, -0.08, v + 0.08, hd],
          C = [0.08, hw, v + 0.08, hd];
        hug('w', 'blackboard', A, 0.5);
        rows('schooldesk', [-hw + 2.8, -0.8, v + 1, hd - 1], 1, 0.5, 0.5, {}, 14);
        hug('e', 'blackboard', C, 0.5);
        rows('schooldesk', [1.2, hw - 2.8, v + 1, hd - 1], 3, 0.5, 0.5, {}, 14);
      }
      hug('s', 'bookshelf', F, 1);
      hug('s', 'easel', F, 0.05);
      const Hh = [-hw, hw, -hd, v - 0.08];
      for (let i = 0; i < 4; i++) hug('n', 'lockers', Hh, i / 3);
      hug('w', 'desk', Hh, 0.5, { staff: 1, role: 'Principal' });
      hug('e', 'waiting', Hh, 0.5);
      grid(-hw, hw, -hd, hd, 4, 1.6, 0.3);
    },
    library() {
      floorM('carpet', 0x6a4a3f);
      if (f === 0) put('reception', -hw * 0.35, lv + 1.6, 0, { w: 3.4, role: 'Librarian', c: 0x5a3a26 });
      for (const s of ['w', 'e', 'n']) for (let i = 0; i < 8; i++) hug(s, 'bookshelf', all, i / 7, { c: 0x5a3a26 });
      rows('stacks', [-hw + 1.6, hw - 1.6, lv + 3.2, hd * 0.45], 0, 0.8, 1.3, {}, 8);
      rows('dining', [-hw + 1.4, hw - 1.4, hd * 0.45, hd - 2], 0, 1.2, 0.7, {}, 4);
      hug('s', 'armchair', all, 0.1);
      hug('s', 'armchair', all, 0.9);
      grid(-hw, hw, -hd, hd, 4, 0.8, 0.8);
    },
    museum() {
      floorM('planks', 0xc2a071);
      if (f === 0) put('reception', hw * 0.45, hd - 3, 2, { w: 2.8, role: 'Museum guide' });
      wall(false, -hw * 0.28, lv + 2.4, hd - 3.4, undefined, 0xf2efe8);
      for (let i = 0; i < 4; i++) {
        hug('w', 'painting', all, i / 3, { no: i + f * 3 });
        hug('e', 'painting', all, i / 3, { no: i + 4 + f * 3 });
      }
      hug('n', 'painting', all, 0.1, { no: 14 + f * 3 });
      hug('n', 'painting', all, 0.4, { no: 15 + f * 3 });
      const G = [-hw * 0.28 + 0.1, hw, lv + 2.4, hd - 3.4],
        G2 = [-hw, -hw * 0.28 - 0.1, lv + 2.4, hd - 3.4];
      for (let i = 0; i < 3; i++) {
        hug('w', 'painting', G, i / 2, { no: i + 8 + f * 3 });
        hug('e', 'painting', G2, i / 2, { no: i + 11 + f * 3 });
      }
      put('statue', hw * 0.3, (lv + hd) / 2, 0);
      put('statue', hw * 0.3, (lv + hd) / 2 + 4, 0);
      put('statue', -hw * 0.62, (lv + hd) / 2 + 1, 0);
      put('vitrine', hw * 0.3, (lv + hd) / 2 - 3, 0);
      put('vitrine', -hw * 0.62, (lv + hd) / 2 - 3, 0);
      put('vitrine', -hw * 0.5, -hd + 2.4, 0);
      spots.push({
        x: b.x + hw * 0.75,
        y,
        z: b.z + hd * 0.2,
        ax: b.x + hw * 0.75,
        az: b.z + hd * 0.2,
        yaw: -1.2,
        act: 'guard',
        h: 0,
        staff: true,
        role: 'Museum guard',
        b,
        f,
        used: null,
      });
      grid(-hw, hw, -hd, hd, 3.6, 0.4, 0.4);
    },
    theatre() {
      floorM('carpet', 0x6a1f2a);
      const w = Math.min(9, iw - 4);
      hug('w', 'bigstage', [-hw, hw, lv + 1.4, hd], 0.5, { w: Math.min(10, hd - lv - 1.8) }) ||
        hug('n', 'bigstage', all, 0, { w: Math.min(6, iw * 0.5) });
      rows('seats', [-hw + 5, hw - 1.2, lv + 1.8, hd - 0.6], 3, 0.55, 0.8, {}, 10);
      put('counter', -hw * 0.4, -hd + 1.8, 0, { w: 2.6, role: 'Usher', c: 0x5a1420 });
      hug('e', 'vending', all, 0.05);
      art(all, 2);
      grid(-hw, hw, -hd, hd, 5, 0.5, 0.5);
    },
    police() {
      floorM('tiles', 0xd3d8da);
      const [F, B] = split(0xc4ced6);
      put('reception', -hw * 0.3, F[2] + 2.6, 0, { w: 3.6, role: 'Desk sergeant', c: 0x24406a });
      rows('desk', [0, hw - 0.6, F[2] + 4.5, hd - 3], 0, 0.6, 1, { staff: 1, role: 'Police officer' }, 6);
      hug('w', 'cell', F, 0.5);
      hug('w', 'cell', F, 0.9);
      hug('s', 'waiting', F, 0);
      hug('s', 'plant', F, 1);
      hug('e', 'lockers', F, 0.2);
      if (B) {
        hug('n', 'lockers', B, 0.1);
        hug('n', 'lockers', B, 0.4);
        hug('n', 'desk', B, 0.9, { staff: 1, role: 'Detective' });
        light(...mid(B));
      }
      grid(-hw, hw, F[2], hd, 3.8, 1.4, 0.3);
    },
    fire() {
      floorM('concrete', 0xc4c4be);
      put('engine', -hw + 2.2, hd - 4.9, 0);
      put('engine', -hw + 5.4, hd - 4.9, 0);
      put('pole', lu + 2, lv, 0);
      for (let i = 0; i < 4; i++) hug('n', 'lockers', all, i / 3);
      hug('e', 'dining', all, 0.7) || hug('e', 'cafetable', all, 0.8);
      hug('e', 'sofa', all, 0.45, { act: 'chatSit' });
      hug('e', 'desk', all, 0.95, { staff: 1, role: 'Fire captain' });
      hug('e', 'dumbbells', all, 0.25);
      hug('w', 'workbench', all, 0.05);
      grid(-hw, hw, -hd, hd, 4.6, 2, 0.25);
    },
    factory() {
      floorM('concrete', 0xb9b8b0);
      for (let i = 0; i < 4; i++) hug('w', 'machine', all, i / 3);
      rows('conveyor', [-hw + 3.4, hw - 1, lv + 2.4, hd - 3.4], 0, 0.8, 1.9, {}, 4);
      for (let i = 0; i < 3; i++) hug('e', 'machine', all, 0.4 + i * 0.3);
      hug('n', 'workbench', all, 0.1);
      hug('n', 'rack', all, 0.45);
      put('forklift', hw * 0.55, hd - 2.4, 1);
      hug('n', 'lockers', all, 1);
      grid(-hw, hw, -hd, hd, 4.8, 2.2, 0.3);
    },
    // An empty room: a shop that has gone, or a storey nobody has moved into yet.
    shell() {
      floorM('concrete', 0xaaa79e);
      for (let i = 0; i < 3; i++) hug(pk(r, ['n', 'w', 'e']), 'crates', all, r());
      hug('w', 'workbench', all, 0.3);
      grid(-hw, hw, -hd, hd, 6, 0.5, 0.5);
    },
    warehouse() {
      floorM('concrete', 0xb4b3ab);
      rows('rack', [-hw + 1, hw - 1, lv + 2.2, hd - 3.6], 0, 0.5, 2.3, {}, 12);
      for (let i = 0; i < 3; i++) hug('n', 'rack', all, i / 3);
      put('forklift', -hw * 0.5, hd - 2.2, 1);
      hug('e', 'desk', all, 0.98, { staff: 1, role: 'Shift manager' });
      hug('w', 'crates', all, 0.96);
      hug('w', 'crates', all, 0.82);
      grid(-hw, hw, -hd, hd, 5, 2.2, 0.3);
    },
    garage() {
      floorM('concrete', 0xa9a9a4);
      rows('carlift', [-hw + 1, hw - 2, lv + 2.2, hd - 1.6], 0, 1.6, 1, {}, 3);
      hug('n', 'workbench', all, 0.05);
      hug('n', 'workbench', all, 0.35);
      hug('e', 'toolchest', all, 0.4);
      hug('e', 'toolchest', all, 0.6);
      hug('e', 'counter', all, 0.95, { w: 1.8, role: 'Service manager', off: 1 });
      hug('w', 'workbench', all, 0.6);
      hug('w', 'crates', all, 0.98);
      grid(-hw, hw, -hd, hd, 4.6, 2, 0.25);
    },
  };
  (plans[f === 0 ? U.ground : U.upper] || plans.office)();
  // Nobody hangs a picture in a window: such a painting stays a part, so that no number moves, but is put away.
  const windows = b.parts.filter((p) => p.inside && p.level === f);
  for (const p of b.parts)
    if (p.level === f && p.name === 'Painting' && covers(p, windows)) {
      p.occupied = true;
      for (let i = spots.length; i--;) if (spots[i].p === p) spots.splice(i, 1);
    }
  const plan = f === 0 ? U.ground : U.upper;
  if (plan === 'school') furnishSchool(E, ch, b, { f, h, hw, hd, lv, put, hug });
  if (plan === 'police') furnishPolice(E, ch, b, { h, hw, hd, lv, put, hug });
  if (b.use === 'hotel') furnishHotel(E, ch, b, { plan, f, h, hw, hd, lv, put, hug });
  if (plan === 'lobby' || plan === 'office') workplace(E, ch, b, { plan, f, h, hw, hd, lv, put });
  if (plan === 'hospital' || plan === 'ward') equip(E, ch, b, { f, h, hw, hd, lv, put, hug });
  if (plan === 'museum') curate(E, ch, b, { f, y, h, hw, hd, lv, put });
  if (HOMES.has(plan)) livedIn(E, ch, b, { f, y, h, rooms, walls, lamps, put, hug, slab, above: E.slabAbove(b, f) });
  dressRoom(E, ch, b, { plan: f === 0 ? U.ground : U.upper, f, y, h, lamps, walls, above: E.slabAbove(b, f), slab });
  return spots;
}

// ---------- Exteriors ----------
export function dressExterior(E, ch, b) {
  const { x, z, w, d, use } = b,
    fz = z + d / 2,
    r = E.rand(b.seed + 5),
    door = (b.doors || []).find((q) => q.side === 's'),
    dx = door ? door.x : x;
  const P = (n, px, py, pz, a, h, c, solid = true) =>
    E.part(ch, n, px, py, pz, a, h, c, b.color, { b, level: 0, kind: 'prop', solid });
  if (use === 'hospital') {
    const p = P('Hospital cross', x + w * 0.3, b.roof - 2, fz + 0.4, 2.4, 2.4, 0.2, false);
    E.box(ch, p.x, p.y, p.z, 2.2, 0.7, 0.16, 0xff3a3a, p, 'neon');
    E.box(ch, p.x, p.y, p.z + 0.01, 0.7, 2.2, 0.16, 0xff3a3a, p, 'neon');
  }
  if (use === 'theatre') {
    const p = P('Marquee', dx, 4.0, fz + 1.1, 6, 1.3, 2.0, false);
    E.box(ch, dx, 4.0, fz + 1.1, 6, 1.1, 2, 0x5a1420, p, 'plain');
    E.box(ch, dx, 4.0, fz + 2.11, 5.6, 0.8, 0.02, 0xfff0cf, p, 'glow');
    for (let i = 0; i < 22; i++)
      for (const k of [-0.52, 0.52])
        E.shape(ch, dx - 2.8 + i * 0.267, 4 + k, fz + 2.13, 0.1, 0.1, 0.1, 0xffc45a, 'ball', 'neon', p);
  }
  if (use === 'barber') {
    const p = P('Barber pole', dx + 1.9, 1.7, fz + 0.35, 0.3, 1.3, 0.3);
    E.shape(ch, p.x, 1.7, p.z, 0.22, 1.0, 0.22, 0xf4f4f4, 'cyl', 'ceramic', p);
    for (let i = 0; i < 4; i++)
      E.shape(
        ch,
        p.x,
        1.35 + i * 0.24,
        p.z,
        0.226,
        0.09,
        0.226,
        i % 2 ? 0x2a4a9c : 0xc02a30,
        'cyl',
        'ceramic',
        p,
        0.35,
      );
    for (const k of [-0.55, 0.55]) E.shape(ch, p.x, 1.7 + k, p.z, 0.28, 0.12, 0.28, 0xc4c8ca, 'cyl', 'chrome', p);
  }
  if (use === 'police')
    for (const k of [-1, 1]) {
      const p = P('Blue lamp', dx + k * 1.8, 2.9, fz + 0.45, 0.35, 0.6, 0.35, false);
      E.shape(ch, p.x, 2.9, p.z, 0.3, 0.42, 0.3, 0x3a6aff, 'cyl', 'neon', p);
    }
  if (use === 'factory') {
    for (let i = 0; i < 2; i++) {
      const p = E.part(ch, 'Chimney', x - w * 0.3 + i * 2.4, b.roof + 4, z - d * 0.3, 1.2, 8, 1.2, 0x9a6a54, {
        b,
        level: b.n,
        kind: 'roof',
      });
      E.shape(ch, p.x, p.y, p.z, 1.2, 8, 1.2, 0xa8705a, 'cyl', 'brick', p);
      E.shape(ch, p.x, p.y + 3.9, p.z, 1.35, 0.4, 1.35, 0x5a5450, 'cyl', 'concrete', p);
      ch.smoke.push({ x: p.x, y: p.y + 4.2, z: p.z, p });
    }
  }
  if (['school', 'police', 'library', 'museum'].includes(use)) {
    const px = x + w * 0.42,
      pz = fz + 1.4;
    const p = P('Flagpole', px, 3.6, pz, 0.2, 7.2, 0.2);
    E.shape(ch, px, 3.6, pz, 0.09, 7, 0.09, 0xd8dadb, 'cyl', 'chrome', p);
    E.box(ch, px + 0.75, 6.5, pz, 1.4, 0.85, 0.02, 0xe8873a, p, 'fabric');
    E.box(ch, px + 0.75, 6.5, pz, 1.4, 0.25, 0.03, 0xf6efe0, p, 'fabric');
  }
  if (use === 'grocery' || use === 'flowers') {
    for (const k of [-1, 1]) {
      const px = dx + k * 3.1,
        pz = fz + 0.75;
      if (Math.abs(px - x) > w / 2 - 1) continue;
      const p = P(use === 'grocery' ? 'Fruit crates' : 'Flower display', px, 0.6, pz, 1.8, 0.9, 0.9);
      E.box(ch, px, 0.42, pz, 1.8, 0.56, 0.8, 0x8a6240, p, 'planks');
      for (let i = 0; i < 3; i++) {
        const c = use === 'grocery' ? [0xd8432e, 0xe89a2c, 0x7aa83a][i] : [0xe85a7a, 0xf5c542, 0xb35ad0][i];
        for (let q = 0; q < 12; q++)
          E.shape(
            ch,
            px - 0.58 + i * 0.58 + ((q % 3) - 1) * 0.15,
            0.76 + (q % 2) * 0.05,
            pz + (Math.floor(q / 3) - 1.5) * 0.17,
            0.14,
            0.13,
            0.14,
            c,
            'ball',
            'plain',
            p,
          );
      }
    }
  }
  if (['cafe', 'bakery', 'restaurant', 'bookshop'].includes(use)) {
    const px = dx + 1.9,
      pz = fz + 1.3,
      p = P('Sandwich board', px, 0.65, pz, 0.6, 1, 0.5);
    for (const k of [-1, 1]) {
      E.shape(ch, px, 0.65, pz + k * 0.14, 0.58, 0.98, 0.04, 0x4a3527, 'box', 'wood', p, k * 0.24);
      E.shape(ch, px, 0.68, pz + k * 0.17, 0.48, 0.78, 0.03, 0x22302b, 'box', 'plain', p, k * 0.24);
    }
    for (let i = 0; i < 3; i++)
      E.shape(ch, px, 0.85 - i * 0.16, pz + 0.19 + i * 0.04, 0.32, 0.03, 0.012, 0xf2ead8, 'box', 'plain', p, 0.24);
  }
  if (use === 'garage') {
    for (let i = 0; i < 5; i++)
      E.shape(ch, x - w * 0.36, 0.26 + i * 0.2, fz + 0.75, 0.66, 0.19, 0.66, 0x1a1c1e, 'cyl', 'rubber', null);
  }
  if (use === 'house') {
    // Porch, path, picket fence, mailbox: a home rather than a small office.
    const p = P('Front porch', dx, 1.4, fz + 0.95, 3.2, 2.8, 1.8, false);
    E.box(ch, dx, 0.17, fz + 0.95, 3.2, 0.12, 1.8, 0xb99a74, p, 'planks');
    E.shape(ch, dx, 2.95, fz + 0.95, 3.5, 0.5, 2.1, b.roofC, 'prism', 'roof', p);
    for (const k of [-1, 1]) E.box(ch, dx + k * 1.45, 1.42, fz + 1.7, 0.13, 2.5, 0.13, 0xf4f0e6, p, 'wood');
    E.shape(ch, dx, 2.5, fz + 0.3, 0.2, 0.24, 0.2, 0xffdca0, 'cyl', 'glow', p);
    E.addLight(ch, dx, 2.3, fz + 0.9, b);
    const out = b.lotZ > 0 ? 1 : -1,
      zf = fz + 2.6;
    if (out > 0) {
      for (let i = 0; i < Math.floor(w / 0.32); i++) {
        const fx = x - w / 2 + i * 0.32;
        if (Math.abs(fx - dx) < 1.2) continue;
        E.box(ch, fx, 0.52, zf, 0.09, 0.76, 0.03, 0xf6f3ea, null, 'wood');
      }
      for (const k of [-1, 1]) {
        const a = k < 0 ? x - w / 2 : dx + 1.2,
          c = k < 0 ? dx - 1.2 : x + w / 2;
        if (c - a < 0.4) continue;
        const q = P('Picket fence', (a + c) / 2, 0.5, zf, c - a, 0.8, 0.12);
        for (const yy of [0.35, 0.7]) E.box(ch, q.x, yy, zf - 0.03, c - a, 0.07, 0.03, 0xf6f3ea, q, 'wood');
      }
    }
    const m = P('Mailbox', dx + 1.6, 0.75, fz + 2.3, 0.3, 1.2, 0.45);
    E.box(ch, m.x, 0.5, m.z, 0.08, 0.8, 0.08, 0x8a6240, m, 'wood');
    E.box(ch, m.x, 1.0, m.z, 0.24, 0.24, 0.42, pk(r, [0x3a5a7a, 0x8c2f2a, 0x2f3436]), m, 'metal');
  }
}
