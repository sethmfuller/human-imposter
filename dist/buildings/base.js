// Camp Cordial: the aliens' army base, three hand-made blocks north of the river, the same in every world: barracks, command and motor pool. What can be done there is in POINTS.
// Built like the prison: positions are metres from the middle of a block, x east and z south; heights start at the floor. Gates and front doors face south.
// Parts are named `base/<name>#n`: add and reorder entries freely, but do not rename or reuse names.
import { placeItem } from './purposes.js';
import { named, raised } from './embassy.js';

const BASE = 0.17,
  H = 4.8,
  T = 0.36,
  N = Math.PI,
  E90 = Math.PI / 2,
  W90 = -Math.PI / 2,
  ROW = -5;
const OLIVE = 0x6d7756,
  PALE = 0xc9c7ae,
  DARK = 0x2a2f2b,
  STEEL = 0x6f7a80,
  AMBER = 0xe0a63a,
  GLOW = 0x8f7bff,
  WOOD = 0x8a6a48,
  HIGH = 3.4;
const WALL = 17.4,
  X0 = -14,
  X1 = 14,
  Z0 = -13.5; // the fence; the sides and the back of every house
export const CAMPS = [
  { id: 'barracks', ix: -1, z1: 1, use: 'camp', name: 'CAMP CORDIAL · BARRACKS', purpose: 'Sleeping in rows' },
  {
    id: 'command',
    ix: 0,
    z1: 3,
    use: 'camp',
    name: 'CAMP CORDIAL · COMMAND',
    purpose: 'Being in charge',
    strict: true,
  },
  {
    id: 'motor',
    ix: 1,
    z1: -1,
    use: 'camp',
    name: 'CAMP CORDIAL · MOTOR POOL',
    purpose: 'Tanks, washed daily',
    hangar: true,
  },
].map((c) => ({ ...c, iz: ROW, key: c.ix + ',' + ROW }));
export const campAt = (ix, iz) => CAMPS.find((c) => c.ix === ix && c.iz === iz) || null;
// The tower that holds up the shield, on the block of the command; and how high it is.
export const TOWER = { x: 5, z: -9.6, top: 34 };
export const TANKS = [
  [-9, -6.6],
  [0, -6.6],
  [9, -6.6],
];
// The auto turrets (invasion/turret.js). at: metres from the middle of the block; place: whoever takes that place switches them off. Saves hold the id.
export const TURRETS = [
  { id: 'barracks', camp: 'barracks', place: 'command', at: [9.5, 13.4], yaw: 0 },
  { id: 'gate', camp: 'command', place: 'command', at: [-6.4, 13.4], yaw: 0 },
  { id: 'yard', camp: 'command', place: 'command', at: [6.4, 13.4], yaw: 0 },
  { id: 'core', camp: 'command', place: 'command', at: [-2.5, -12], yaw: 0.6 },
  { id: 'motor', camp: 'motor', place: 'motor', at: [6.4, 13.4], yaw: 0 },
];
// Things to do. at: where the player stands; secs: how long it takes; crime: the offence while it lasts; part: whose destruction counts as well; needs: what must have been done before.
export const POINTS = [
  {
    id: 'uniform',
    camp: 'barracks',
    at: [-12.4, -10.6],
    hint: 'Take the officer’s uniform',
    secs: 2.5,
    crime: 'search',
  },
  { id: 'plans', camp: 'barracks', at: [10.6, -10.6], hint: 'Copy the patrol plans', secs: 4, crime: 'search' },
  { id: 'codes', camp: 'command', at: [-11.6, -9.2], hint: 'Copy the radio codes', secs: 5, crime: 'search' },
  {
    id: 'key',
    camp: 'command',
    at: [10.4, -1.6],
    hint: 'Take the shield key from the desk',
    secs: 2.5,
    crime: 'search',
  },
  {
    id: 'core',
    camp: 'command',
    at: [5, -6.7],
    hint: 'Rig the shield core',
    secs: 6,
    crime: 'sabotage',
    part: 'core',
    needs: 'key',
  },
  ...TANKS.map(([x, z], i) => ({
    id: 'tanks' + i,
    camp: 'motor',
    at: [x + 2.3, z],
    hint: 'Put sugar in the tank',
    secs: 4,
    crime: 'sabotage',
    part: 'tank' + i,
  })),
  ...[-12.2, -4.5, 4.5].map((x, i) => ({
    id: 'cells' + i,
    camp: 'motor',
    at: [x, -11.6],
    hint: 'Take the power cells',
    secs: 2.5,
    crime: 'search',
  })),
];
// What a place is to somebody without the right clothes: nothing, `base` (inside the fence) or `command` (inside the command building).
export function zone(camp, u, v) {
  if (!camp || Math.abs(u) > WALL || Math.abs(v) > WALL) return null;
  return camp.strict && u > X0 && u < X1 && v > Z0 && v < camp.z1 ? 'command' : 'base';
}
const GENERAL = { x: 8.4, z: -3.6 };

export function campLayout(camp, cell, theme) {
  const x = camp.ix * cell,
    z = camp.iz * cell,
    w = X1 - X0,
    d = camp.z1 - Z0,
    cz = (Z0 + camp.z1) / 2;
  return {
    ix: camp.ix,
    iz: camp.iz,
    x,
    z,
    theme,
    park: false,
    civic: true,
    camp: camp.id,
    bs: [
      {
        x,
        z: z + cz,
        w,
        d,
        n: 1,
        style: 'stone',
        color: OLIVE,
        trim: PALE,
        reserved: 0,
        variant: 0,
        lotZ: cz,
        i: 0,
        use: camp.use,
        purpose: camp.purpose,
        name: camp.name,
        seed: 61331 + camp.ix,
      },
    ],
    landmark: 'Camp Cordial',
  };
}
export function buildCamp(E, ch, l) {
  const camp = campAt(l.ix, l.iz),
    b = {
      ...l.bs[0],
      base: BASE,
      roof: BASE + H + 0.3,
      parts: [],
      support: [],
      floors: [BASE],
      rooms: [],
      doors: [],
      collapsing: false,
      ch,
      setback: () => 1,
      liftX: l.x + 40,
      liftZ: l.z + 40,
    };
  ch.buildings.push(b);
  const o = { x: l.x, z: l.z },
    full = !!ch.detail,
    put = (p, g, x, y, z, w, h, d, c, m = 'concrete', rx = 0, ry = 0, rz = 0) =>
      E.shape(ch, o.x + x, BASE + y, o.z + z, w, h, d, c, g, m, p, rx, ry, rz);
  const piece = (name, label, [x, y, z, w, h, d], build, opt = {}) =>
    named(
      ch,
      name,
      () => {
        const p = E.part(ch, label, o.x + x, BASE + y, o.z + z, w, h, d, OLIVE, {
          b,
          level: 1,
          kind: 'roof',
          solid: false,
          ...opt,
        });
        build(p);
        return p;
      },
      'base',
    );
  const sign = (t, x, y, z, w, h, rot = 0, p = null, bg = '#2c3626', fg = '#f0e2b0') =>
    E.sign(ch, t, o.x + x, BASE + y, o.z + z, w, h, bg, fg, rot, p);
  const K = { E, ch, b, o, put, piece, full, sign, camp };
  fence(K);
  house(K);
  if (camp.strict) tower(K);
  if (camp.hangar) for (let i = 0; i < 3; i++) tank(K, i);
  if (full) {
    ch.camp = camp;
    ROOMS[camp.id](K);
    turrets(K);
    b.fit = () => furnish(K);
  }
  return b;
}
// ---------- Outside ----------
function fence({ E, ch, b, o, put, piece, full, sign, camp }) {
  put(null, 'plane', 0, 0.004, 0, WALL * 2, 1, WALL * 2, 0x8d8a72, 'concrete');
  put(null, 'plane', 0, 0.01, (camp.z1 + WALL) / 2, 6, 1, WALL - camp.z1, 0xb3ad92, 'slabs');
  const length = (id, along, at, face, a, c) => {
    const X = along === 'x',
      m = (a + c) / 2,
      L = c - a;
    piece(
      'fence.' + id,
      'Camp fence',
      X ? [m, HIGH / 2, at, L, HIGH, 0.3] : [at, HIGH / 2, m, 0.3, HIGH, L],
      (p) => {
        const bx = (du, y, w, h, d, col, mat) =>
          put(p, 'box', X ? m + du : at, y, X ? at : m + du, w, h, d, col, mat, 0, face);
        bx(0, 0.45, L + 0.004, 0.9, 0.34, PALE, 'limestone');
        bx(0, 1.95, L + 0.004, 2.1, 0.12, OLIVE, 'cladding');
        bx(0, 3.04, L + 0.004, 0.1, 0.2, DARK, 'metal');
        for (let i = 0; i <= 3; i++) bx(-L / 2 + (i * L) / 3, 1.7, 0.16, 3.4, 0.22, DARK, 'metal');
        for (const y of [3.2, 3.36]) bx(0, y, L, 0.025, 0.025, STEEL, 'metal');
      },
      { solid: true, level: 0, kind: 'piece' },
    );
  };
  for (const [id, at, face] of [
    ['north', -WALL, N],
    ['west', -WALL, W90],
    ['east', WALL, E90],
  ])
    for (let i = 0; i < 6; i++)
      length(id + i, id === 'north' ? 'x' : 'z', at, face, -WALL + (i * WALL) / 3, -WALL + ((i + 1) * WALL) / 3);
  for (const [i, [a, c]] of [
    [-WALL, -10],
    [-10, -2.9],
    [2.9, 10],
    [10, WALL],
  ].entries())
    length('south' + i, 'x', WALL, 0, a, c);
  // The gate always stands open: they are proud of how polite the guards are.
  for (const k of [-1, 1])
    piece(
      'gate.post' + (k > 0 ? 'e' : 'w'),
      'Gate post',
      [k * 2.9, 2, WALL, 0.7, 4, 0.7],
      (p) => {
        put(p, 'box', k * 2.9, 2, WALL, 0.7, 4, 0.7, PALE, 'limestone');
        put(p, 'ball', k * 2.9, 4.25, WALL, 0.5, 0.5, 0.5, 0xffe6b8, 'warm');
      },
      { solid: true, level: 0, kind: 'piece' },
    );
  piece('gate.arch', 'Camp gate', [0, 4.1, WALL, 6.4, 0.8, 0.5], (p) => {
    put(p, 'box', 0, 4.1, WALL, 5.2, 0.8, 0.4, OLIVE, 'cladding');
    sign('CAMP CORDIAL', 0, 4.12, WALL + 0.24, 4.2, 0.6, 0, p);
  });
  E.addLight(ch, o.x, BASE + 3.6, o.z + WALL + 1.4);
  put(null, 'plane', 0, 0.02, WALL + 1.2, 6, 1, 4, 0xffc070, 'lightpool');
  for (const k of [-1, 1]) E.addLight(ch, o.x + k * 12, BASE + 4, o.z + 9);
  if (!full) return;
  sign('ALL VISITORS WILL BE GREETED · THEN ARRESTED', 7.6, 1.9, WALL + 0.2, 4.4, 0.5);
  sign('THIS IS NOT A FILM SET', -7.6, 1.9, WALL + 0.2, 3.2, 0.5);
  // They learned armies from films, so there is a flagpole and a general on every wall.
  piece('yard.flag', 'Flagpole', [-3.9, 4.5, 12.6, 0.3, 9, 0.3], (p) => {
    put(p, 'cyl', -3.9, 4.5, 12.6, 0.12, 9, 0.12, 0xd9dcdd, 'metal');
    put(p, 'box', -2.9, 8.1, 12.6, 2, 1.2, 0.04, GLOW, 'fabric');
    put(p, 'ball', -2.9, 8.1, 12.6, 0.62, 0.62, 0.08, 0xf6e7a8, 'fabric');
  });
}
function house({ E, ch, b, o, put, piece, full, sign, camp }) {
  const z1 = camp.z1,
    runs = [
      ['north', 'x', Z0, N, -1],
      ['south', 'x', z1, 0, 1],
      ['west', 'z', X0, W90, -1],
      ['east', 'z', X1, E90, 1],
    ];
  for (const [id, along, at, face, out] of runs) {
    const X = along === 'x',
      from = X ? X0 : Z0,
      to = X ? X1 : z1,
      n = X ? 7 : 4,
      L = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const m = from + (i + 0.5) * L;
      if (id === 'south' && (i === 3 || (camp.hangar && i % 2 === 1) || camp.hangar)) {
        if (!camp.hangar || i === 3) camp.hangar ? bay() : door();
        continue;
      }
      piece(
        'house.' + id + i,
        'Camp wall',
        X ? [m, H / 2, at, L, H, T] : [at, H / 2, m, T, H, L],
        (p) => {
          const bx = (du, y, off, w, h, d, c, m2 = 'cladding') =>
              put(p, 'box', X ? m + du : at + out * off, y, X ? at + out * off : m + du, w, h, d, c, m2, 0, face),
            w = 1.8,
            lo = 2.1,
            hi = 3.3;
          bx(0, lo / 2, 0, L + 0.004, lo, T, OLIVE);
          bx(0, (hi + H) / 2, 0, L + 0.004, H - hi, T, OLIVE);
          for (const k of [-1, 1]) bx((k * (L + w)) / 4, (lo + hi) / 2, 0, (L - w) / 2 + 0.004, hi - lo, T, OLIVE);
          bx(0, 0.3, 0.03, L + 0.004, 0.6, T + 0.06, PALE, 'ledge');
          bx(0, H - 0.1, 0.06, L + 0.004, 0.3, T + 0.14, PALE, 'ledge');
          if (full) bx(0, (lo + hi) / 2, -0.04, w, hi - lo, 0.03, 0xeaf6f6, 'glass');
          else put(p, 'pane', X ? m : at, (lo + hi) / 2, X ? at : m, w, hi - lo, 1, 0xffffff, 'salon', 0, face);
          bx(0, lo - 0.05, 0.08, w + 0.24, 0.1, 0.3, PALE, 'ledge');
        },
        { level: 0, kind: 'piece', solid: true, support: true },
      );
    }
  }
  function door() {
    const dw = 2.2,
      dh = 2.9,
      L = 4;
    named(
      ch,
      'house.door',
      () => {
        const p = E.part(ch, 'Camp door', o.x, BASE + H / 2, o.z + z1, L, H, T, OLIVE, { b, level: 0, solid: false });
        E.collider(ch, o.x, BASE + (dh + H) / 2, o.z + z1, L, H - dh, T, p);
        for (const k of [-1, 1]) {
          E.collider(ch, o.x + k * (dw / 2 + 0.45), BASE + dh / 2, o.z + z1, 0.9, dh, T, p);
          put(p, 'box', k * (dw / 2 + 0.45), H / 2, z1, 0.9, H, T + 0.06, PALE, 'limestone');
        }
        put(p, 'box', 0, (dh + H) / 2, z1, dw, H - dh, T, OLIVE, 'cladding');
        put(p, 'box', 0, dh + 0.16, z1 + 0.6, 3, 0.14, 1.3, DARK, 'metal');
        b.doors.push({ side: 's', x: o.x, z: o.z + z1 });
        E.hangDoor(ch, p, b, false, 1, [o.x, BASE, o.z + z1], dw, dh, 0x47543a, true);
        E.sign(
          ch,
          camp.strict ? 'COMMAND · OFFICERS ONLY · SMILE FIRST' : 'BARRACKS · LIGHTS OUT MEANS OUT',
          o.x,
          BASE + 3.6,
          o.z + z1 + 0.22,
          3.7,
          0.42,
          '#2c3626',
          '#f0e2b0',
          0,
          p,
        );
      },
      'base',
    );
  }
  // The front of the hangar is open, so that everybody can admire the tanks.
  function bay() {
    for (const x of [-14, -4.7, 4.7, 14])
      piece(
        'bay.post' + x,
        'Hangar post',
        [x * 0.99, H / 2, z1, 0.5, H, 0.5],
        (p) => put(p, 'box', x * 0.99, H / 2, z1, 0.5, H, 0.5, PALE, 'limestone'),
        { level: 0, kind: 'piece', solid: true },
      );
    piece('bay.beam', 'Hangar beam', [0, H - 0.35, z1, 28, 0.7, 0.4], (p) => {
      put(p, 'box', 0, H - 0.35, z1, 28, 0.7, 0.4, OLIVE, 'cladding');
      sign('MOTOR POOL · PLEASE DO NOT PET THE TANKS', 0, H - 0.33, z1 + 0.22, 7, 0.5, 0, p);
    });
    b.doors.push({ side: 's', x: o.x - 4.6, z: o.z + z1 });
  }
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * 7,
      z = (Z0 + z1) / 2,
      d = z1 - Z0;
    piece(
      'roof.' + i,
      'Camp roof',
      [x, H + 0.1, z, 14, 0.24, d],
      (p) => {
        put(p, 'box', x, H + 0.02, z, 14, 0.24, d, 0xa9a68c);
        put(p, 'plane', x, H + 0.15, z, 14, 1, d, 0x8f8c74, 'gravel');
        if (full) {
          put(p, 'box', x, H - 0.12, z, 14, 0.03, d, 0xe2dfcc, 'cosy');
          for (const u of [-3.5, 3.5])
            for (const v of [Z0 + 3, z - 0.2, z1 - 2.4])
              put(p, 'box', x + u, H - 0.18, v, 1.7, 0.08, 0.3, 0xf4faff, 'warm');
        }
      },
      { support: true },
    );
  }
}
function tower({ E, ch, o, put, piece, full }) {
  const { x, z, top } = TOWER;
  piece('tower', 'Shield tower', [x, (H + top) / 2, z, 3.4, top - H, 3.4], (p) => {
    for (let i = 0; i < 5; i++) {
      const y = H + 0.3 + (i * (top - H - 3)) / 5,
        h = (top - H - 3) / 5,
        w = 2.8 - i * 0.36;
      for (const a of [-1, 1])
        for (const c of [-1, 1])
          put(
            p,
            'box',
            x + (a * w) / 2,
            y + h / 2,
            z + (c * w) / 2,
            0.18,
            h + 0.1,
            0.18,
            DARK,
            'metal',
            c * 0.03,
            0,
            -a * 0.03,
          );
      put(p, 'box', x, y + h, z, w + 0.2, 0.12, w + 0.2, STEEL, 'metal');
      put(p, 'cyl', x, y + h / 2, z, 0.34, h, 0.34, GLOW, 'neon');
    }
    for (const [y, r] of [
      [top - 2.4, 3.6],
      [top - 1.5, 2.7],
      [top - 0.7, 1.8],
    ])
      put(p, 'cyl', x, y, z, r, 0.16, r, STEEL, 'metal');
    put(p, 'ball', x, top + 0.2, z, 1.5, 1.5, 1.5, GLOW, 'neon');
  });
  if (full)
    piece(
      'core',
      'Shield core',
      [x, 1.6, z, 2.6, 3.2, 2.6],
      (p) => {
        put(p, 'cyl', x, 0.2, z, 2.6, 0.4, 2.6, DARK, 'metal');
        put(p, 'cyl', x, 1.9, z, 1.1, 3, 1.1, GLOW, 'neon');
        for (let i = 0; i < 6; i++) {
          const a = (i * N) / 3;
          put(p, 'box', x + Math.cos(a) * 1, 2.1, z + Math.sin(a) * 1, 0.16, 4.2, 0.16, STEEL, 'metal');
        }
        for (const y of [0.9, 2.2, 3.5]) put(p, 'cyl', x, y, z, 1.9, 0.1, 1.9, DARK, 'metal');
        put(p, 'box', x, 1, z + 1.45, 0.9, 1.1, 0.4, OLIVE, 'metal');
        put(p, 'box', x, 1.4, z + 1.67, 0.5, 0.3, 0.02, GLOW, 'screen');
      },
      { solid: true, level: 0, kind: 'furniture' },
    );
}
// Parked like any car, so whoever gets that far can also drive off with one.
function tank({ E, ch, o }, i) {
  const [x, z] = TANKS[i];
  raised(ch, BASE - 0.02, () => named(ch, 'tank' + i, () => E.car(ch, o.x + x, o.z + z, 0x6f7b55, N, 'tank'), 'base'));
}
// Only the plinth belongs to the block. What stands on it turns, so turret.js draws it, as long as this part is whole.
function turrets({ put, piece, camp }) {
  for (const t of TURRETS)
    if (t.camp === camp.id) {
      const [x, z] = t.at;
      piece(
        'turret.' + t.id,
        'Auto turret',
        [x, 0.75, z, 1.1, 1.5, 1.1],
        (p) => {
          p.turret = t.id;
          put(p, 'cyl', x, 0.1, z, 1.5, 0.2, 1.5, PALE, 'limestone');
          put(p, 'cyl', x, 0.19, z, 1.3, 0.03, 1.3, AMBER, 'plain');
        },
        { solid: true, level: 0, kind: 'piece' },
      );
    }
}
// ---------- Inside ----------
const wall = ({ E, ch, b, o, piece, put }, id, along, at, a, c, lo = 0) => {
  const X = along === 'x',
    m = (a + c) / 2,
    L = c - a;
  return piece(
    'partition.' + id,
    lo ? 'Doorway' : 'Interior wall',
    X ? [m, (lo + H) / 2, at, L, H - lo, 0.2] : [at, (lo + H) / 2, m, 0.2, H - lo, L],
    (p) => {
      put(p, 'box', X ? m : at, (lo + H) / 2, X ? at : m, X ? L : 0.2, H - lo, X ? 0.2 : L, 0xd6d6c0, 'cosy');
      if (lo) {
        put(p, 'box', X ? m : at, lo + 0.08, X ? at : m, X ? L + 0.1 : 0.3, 0.16, X ? 0.3 : L + 0.1, DARK, 'metal');
        E.hangDoor(
          ch,
          p,
          b,
          !X,
          1,
          [o.x + (X ? m : at), BASE, o.z + (X ? at : m)],
          L - 0.2,
          lo - 0.05,
          0x47543a,
          false,
        );
      }
    },
    { solid: true, level: 0, kind: 'piece' },
  );
};
const poster = (K, id, x, z, rot) =>
  K.piece('poster.' + id, 'Poster of the general', [x, 2.2, z, rot % N ? 0.1 : 1.1, 1.6, rot % N ? 1.1 : 0.1], (p) => {
    const s = Math.sin(rot),
      c = Math.cos(rot),
      q = (u, y, w, h, d, col, g = 'box') =>
        K.put(p, g, x + c * u + s * d, y, z - s * u + c * d, w, h, 0.03, col, 'plain', 0, rot);
    q(0, 2.2, 1.1, 1.6, 0, 0x6a3a8a);
    q(0, 2.35, 0.62, 0.72, 0.02, 0x6fae7a, 'ball');
    q(0, 1.82, 0.9, 0.42, 0.02, OLIVE);
    for (const k of [-1, 1]) q(k * 0.15, 2.42, 0.13, 0.16, 0.04, 0xffc23a, 'ball');
    q(0, 2.74, 0.72, 0.14, 0.04, DARK);
    K.sign('THE GENERAL HEARS YOU', x + s * 0.06, 1.54, z + c * 0.06, 1, 0.16, rot, p);
  });
const ROOMS = {
  barracks(K) {
    const { E, ch, b, o, put, sign } = K;
    put(null, 'plane', -6, 0.014, (Z0 + 1) / 2, 16, 1, 14.5, 0x9c8a68, 'planks');
    put(null, 'plane', 8, 0.014, (Z0 + 1) / 2, 12, 1, 14.5, 0x7f8a72, 'carpet');
    for (const [x, z] of [
      [-10, -9],
      [-3, -9],
      [-10, -3],
      [-3, -2],
      [8, -9],
      [8, -2.5],
    ])
      E.addLight(ch, o.x + x, BASE + 3.6, o.z + z, b);
    wall(K, 'a', 'z', 2, Z0, -5.4);
    wall(K, 'door', 'z', 2, -5.4, -3.8, 2.5);
    wall(K, 'b', 'z', 2, -3.8, 1);
    sign('SLEEP IS MANDATORY · DREAM OF PARADES', -6, 3.4, Z0 + 0.2, 4.6, 0.46);
    sign('TODAY: SURPRISE ATTACK (SEE TIMETABLE)', 8, 3.6, Z0 + 0.2, 5, 0.46);
    poster(K, 'a', -6, 0.78, N);
    poster(K, 'b', 13.78, -6, W90);
  },
  command(K) {
    const { E, ch, b, o, put, sign } = K;
    put(null, 'plane', 0, 0.014, -1.5, 28, 1, 9, 0x6a7060, 'carpet');
    put(null, 'plane', -9, 0.014, -9.8, 10, 1, 7.6, 0x565d58, 'tiles');
    put(null, 'plane', 5, 0.014, -9.8, 18, 1, 7.6, 0x44484a, 'concrete');
    for (const [x, z] of [
      [-10, -10],
      [-9, -1.5],
      [0, -1.5],
      [10, -1.5],
      [1, -10],
      [10, -10],
    ])
      E.addLight(ch, o.x + x, BASE + 3.7, o.z + z, b);
    wall(K, 'radio', 'x', -6, X0, -10.4);
    wall(K, 'radio-door', 'x', -6, -10.4, -8.8, 2.5);
    wall(K, 'mid', 'x', -6, -8.8, -0.8);
    wall(K, 'core-door', 'x', -6, -0.8, 0.8, 2.5);
    wall(K, 'core', 'x', -6, 0.8, X1);
    wall(K, 'side', 'z', -4, Z0, -6);
    wall(K, 'office-a', 'z', 5, -6, -2.4);
    wall(K, 'office-door', 'z', 5, -2.4, -0.8, 2.5);
    wall(K, 'office-b', 'z', 5, -0.8, 3);
    sign('RADIO ROOM · WHISPER', -9.6, 3.3, -5.87, 2.6, 0.36);
    sign('SHIELD CORE · PLEASE DO NOT RIG', 0, 3.3, -5.87, 3.4, 0.36);
    sign('THE GENERAL', 4.87, 3.3, -1.6, 1.8, 0.34, W90);
    poster(K, 'a', -4.6, 2.78, N);
    poster(K, 'b', 13.78, 0, W90);
    poster(K, 'c', -13.78, -2, E90);
  },
  motor(K) {
    const { E, ch, b, o, put, sign } = K;
    put(null, 'plane', 0, 0.014, (Z0 - 1) / 2, 28, 1, 12.5, 0x7b7d76, 'concrete');
    for (const x of [-13, -4.5, 4.5, 13]) put(null, 'plane', x, 0.02, -6.4, 0.14, 1, 9, AMBER, 'plain');
    for (const x of [-9, 0, 9]) for (const z of [-10, -4]) E.addLight(ch, o.x + x, BASE + 4, o.z + z, b);
    sign('BERTHA', -9, 3.5, Z0 + 0.2, 1.8, 0.42);
    sign('GERTRUDE', 0, 3.5, Z0 + 0.2, 2.2, 0.42);
    sign('SMALL KEVIN', 9, 3.5, Z0 + 0.2, 2.4, 0.42);
    poster(K, 'a', -13.78, -8, E90);
  },
};
// [name, item, x, z, quarter turns, options, role]
const FURNITURE = {
  barracks: [
    ...[-11.6, -8.4, -5.2, -2].flatMap((x, i) => [
      ['bed.n' + i, 'bed', x + (i ? 0.3 : 1.5), -7.8, 0],
      ['bed.s' + i, 'bed', x, -1.6, 2],
    ]),
    ['lockers', 'lockers', -10.6, -12.9, 0],
    ['lockers2', 'lockers', -4, -12.9, 0],
    ['meeting', 'meeting', 8, -6, 0],
    ['board', 'whiteboard', 8, -12.9, 0],
    ['cooler', 'cooler', 13.4, 0, 0],
    ['plan.table', 'desk', 11.6, -11.7, 0],
  ],
  command: [
    ['radio1', 'desk', -11.8, -11.9, 0, { staff: 1 }],
    ['radio2', 'desk', -7, -11.9, 0, { staff: 1 }],
    ['hall.desk', 'reception', 0, 1.2, 0, { w: 2.4, c: 0x47543a }],
    ['hall.seats', 'waiting', -12.9, 1.4, 1],
    ['map.table', 'meeting', -9, -1.6, 0],
    ['office.desk', 'desk', 10.4, -0.2, 2],
    ['office.plant', 'plant', 13.2, 2.2, 0],
    ['office.books', 'bookshelf', 13.6, -3.6, 3],
  ],
  motor: [
    ['bench', 'workbench', -13.2, -3.6, 1],
    ['chest', 'toolchest', 13.3, -3.4, 3],
    ...[-12.2, -4.5, 4.5].map((x, i) => ['cells' + i, 'crates', x, -12.6, 0]),
  ],
};
const G = (x, z, yaw, act = 'guard') => [x, z, yaw, act];
const SPOTS = {
  barracks: [
    G(-2.2, 18.3, 0),
    G(2.2, 18.3, 0),
    G(-8.4, 5, 0, 'gesture'),
    ...Array.from({ length: 8 }, (_, i) => G(-12 + (i % 4) * 2.2, 8.6 + (i >> 2) * 2.4, N, 'march')),
    G(6, -3.6, 0),
    G(-6, -4.8, 0),
    G(12.4, -3, W90),
    G(6, 9, W90),
  ],
  command: [
    G(-2.2, 18.3, 0),
    G(2.2, 18.3, 0),
    G(-2.4, 4.2, 0),
    G(2.4, 4.2, 0),
    G(0, -1.6, 0),
    G(-12.6, -3.6, E90),
    G(-6.6, -8.4, N),
    G(-1.8, -8.2, E90),
    G(11.6, -9.4, W90),
    G(-9, 10, E90),
    G(9, 10, W90),
  ],
  motor: [
    G(-2.2, 18.3, 0),
    G(2.2, 18.3, 0),
    G(-6.2, -3, W90, 'wash'),
    G(5.8, -6, E90, 'gesture'),
    G(-12, 6, E90),
    G(12, 6, W90),
    G(0, 1.6, 0),
    G(12.6, -10, W90),
  ],
};
function furnish({ E, ch, b, o, camp }) {
  const cz = (Z0 + camp.z1) / 2,
    spots = [];
  for (const [name, kind, x, z, k, opt = {}] of FURNITURE[camp.id])
    named(
      ch,
      name,
      () => {
        let h = 7;
        for (const c of camp.id + name) h = (h * 31 + c.charCodeAt(0)) | 0;
        placeItem(E, ch, b, kind, x, z - cz, k, { y: BASE, level: 0, r: E.rand(h >>> 0), spots: [], o: opt });
      },
      'base',
    );
  for (const [x, z, yaw, act] of SPOTS[camp.id])
    spots.push({
      x: o.x + x,
      y: BASE,
      z: o.z + z,
      ax: o.x + x,
      az: o.z + z,
      yaw,
      act,
      h: 0,
      staff: true,
      role: 'Warden',
      guard: true,
      kid: false,
      b,
      f: 0,
      p: null,
      used: null,
    });
  return spots;
}

// ---------- What the player does there ----------
const REACH = 1.7;
export class Base {
  constructor(E) {
    this.E = E;
    this.work = null;
    this.general = null;
    this.slow = 0;
  }
  // The camp the player is in, and where in it.
  here(p = this.E.player) {
    const C = this.E.CELL,
      c = campAt(Math.floor(p.x / C + 0.5), Math.floor(p.z / C + 0.5));
    return c && p.y < 30 ? { camp: c, u: p.x - c.ix * C, v: p.z - c.iz * C } : null;
  }
  trespass() {
    const a = this.here();
    return a && this.E.war.phase === 'quiet' ? zone(a.camp, a.u, a.v) : null;
  }
  crime() {
    return this.work?.pt.crime || null;
  }
  done(pt) {
    return pt.id === 'uniform' ? this.E.cover.me.has('officer') : this.E.war.has(pt.id);
  }
  point() {
    const a = this.here();
    if (!a || this.E.player.y > 2 || this.E.war.phase !== 'quiet') return null;
    return (
      POINTS.find((q) => q.camp === a.camp.id && !this.done(q) && Math.hypot(a.u - q.at[0], a.v - q.at[1]) < REACH) ||
      null
    );
  }
  hint() {
    if (this.work)
      return this.work.pt.hint + ' · ' + Math.floor((this.work.t / this.work.pt.secs) * 100) + '% · Stay close';
    const q = this.point();
    if (!q) return null;
    return q.needs && !this.E.war.has(q.needs) ? 'The core needs a key. The general has it' : 'E · ' + q.hint;
  }
  interact() {
    if (this.work) return true;
    const q = this.point();
    if (!q) return false;
    if (q.needs && !this.E.war.has(q.needs)) {
      this.E.sound('bad');
      this.E.notify('The core needs a key. The general has it, or a charge will do.');
      return true;
    }
    this.work = { pt: q, t: 0 };
    this.E.sound('set');
    return true;
  }
  finish(pt, loud = false) {
    const E = this.E;
    if (pt.id === 'uniform') {
      E.cover.me.gain('officer');
      E.cover.saveMe();
      E.notify('Officer’s uniform. Change where nobody sees you');
      E.sound('good');
      return;
    }
    if (!E.war.mark(pt.id)) return;
    E.saveWar();
    E.sound('good');
    if (pt.id === 'key') {
      E.notify('You have the key to the shield core');
      return;
    }
    E.war.told(pt.id, loud);
  }
  // The general walks up and down between the desk and the map, so there are moments when nobody looks at the key.
  command(dt) {
    const E = this.E,
      L = E.life,
      c = CAMPS[1],
      ch = E.chunks.get(c.key),
      on = ch?.detail && ch.camp && E.war.phase === 'quiet';
    let p = this.general;
    if (p && (p.dead || !on)) {
      if (!p.dead) L.remove(p);
      this.general = p = null;
    }
    if (on && !p && this.wait <= 0 && Math.hypot(ch.l.x - E.player.x, ch.l.z - E.player.z) > 48) {
      p = L.person({ role: 'Warden', staff: true });
      L.uniform(p);
      Object.assign(p, {
        role: 'General',
        name: 'General Vorn',
        general: true,
        guard: true,
        x: c.ix * E.CELL + GENERAL.x,
        z: c.iz * E.CELL + GENERAL.z,
        y: BASE,
        yaw: N,
        ch,
        state: 'act',
        act: 'guard',
        until: 1e9,
        scale: 1.24,
        wide: 1.12,
        spot: null,
        room: ch.buildings[0]?.rooms?.[0] || null,
      });
      this.general = p;
      this.wait = 240;
      this.turn = 0;
    }
    this.wait = (this.wait ?? 0) - dt;
    if (p && p.state === 'act') {
      this.turn = (this.turn + dt) % 22;
      const y = this.turn < 12 ? N : this.turn < 14 ? W90 : 0;
      p.act = p.talk > 0 ? 'chat' : this.turn > 14 ? 'gesture' : 'guard';
      if (p.talk <= 0) p.yaw += Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)) * Math.min(1, dt * 3);
    }
  }
  update(dt) {
    const E = this.E;
    this.command(dt);
    const w = this.work;
    if (w) {
      if (this.point() !== w.pt) this.work = null;
      else if ((w.t += dt) >= w.pt.secs) {
        this.work = null;
        this.finish(w.pt);
      }
    }
    // Whatever is blown up counts too.
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.6;
    for (const c of CAMPS) {
      const ch = E.chunks.get(c.key);
      if (!ch?.camp) continue;
      for (const q of POINTS)
        if (q.part && q.camp === c.id && !this.done(q)) {
          const p = ch.parts.find((p) => p.id.startsWith(`${c.key}:base/${q.part}#`));
          if (p && (!p.alive || p.occupied)) this.finish(q, !p.alive);
        }
    }
  }
  reset() {
    this.work = null;
    if (this.general && !this.general.dead) this.E.life.remove(this.general);
    this.general = null;
    this.wait = 0;
  }
}
