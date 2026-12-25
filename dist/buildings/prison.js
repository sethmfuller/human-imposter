// The prison: a hand-made block west of the city's middle, the same in every world. Captured soldiers sit here until somebody gets them out (capture.js).
// Built like City Hall: positions are metres from the middle of the block, x east and z south; heights start at the floor. The gate and the front door face south.
// Parts are named `prison/<name>#n`: add and reorder entries freely, but do not rename or reuse names.
import { placeItem } from './purposes.js';
import { named } from './embassy.js';

export const PRISON = { ix: -5, iz: 0, key: '-5,0' };
const BASE = 0.17,
  H = 5.2,
  T = 0.4,
  N = Math.PI,
  E90 = Math.PI / 2,
  W90 = -Math.PI / 2;
const GREY = 0xb4b3aa,
  PALE = 0xd8d5c8,
  DARK = 0x2a2f33,
  STEEL = 0x6f7a80,
  OCHRE = 0xe0a63a,
  TEAL = 0x2f7f7c;
const HOUSE = { x0: -14, x1: 14, z0: -13.5, z1: 5.5 },
  BARS = -8.8,
  MID = -1.5,
  WALL = 17.4,
  HIGH = 4.3,
  SIDE = 6; // the building; the fronts of the cells; the wall between them and the reception; the outer wall; where the guard room starts
export const CELLS = Array.from({ length: 7 }, (_, i) => ({ i, x: -12 + i * 4, z: (HOUSE.z0 + BARS) / 2 - 0.1 }));
// Where the transfer order is handed over, and where prisoners stand in a cell (two at most).
export const DESK = { x: -5, z: 1.1 },
  ROOM = CELLS.length * 2;
export const berth = (n) => {
  const c = CELLS[n % CELLS.length];
  return { x: c.x + (n < CELLS.length ? 0.55 : -0.7), z: c.z + (n < CELLS.length ? 0.9 : 1.45), cell: c.i };
};
// Inside the outer wall; and where only wardens may be: among the cells and in the guard room. Everybody may visit the reception. Nobody does.
export const inYard = (u, v) => Math.abs(u) < WALL && Math.abs(v) < WALL;
export const forbidden = (u, v) =>
  u > HOUSE.x0 && u < HOUSE.x1 && v > HOUSE.z0 && (v < MID || (u > SIDE && v < HOUSE.z1));

export function prisonLayout(cell, theme) {
  const x = PRISON.ix * cell,
    z = PRISON.iz * cell,
    w = HOUSE.x1 - HOUSE.x0,
    d = HOUSE.z1 - HOUSE.z0,
    cz = (HOUSE.z0 + HOUSE.z1) / 2;
  return {
    ix: PRISON.ix,
    iz: PRISON.iz,
    x,
    z,
    theme,
    park: false,
    civic: true,
    prison: true,
    bs: [
      {
        x,
        z: z + cz,
        w,
        d,
        n: 1,
        style: 'stone',
        color: GREY,
        trim: PALE,
        reserved: 0,
        variant: 0,
        lotZ: cz,
        i: 0,
        use: 'prison',
        purpose: 'Long stays',
        name: 'THE GUEST HOUSE',
        seed: 51977,
      },
    ],
    landmark: 'The Guest House',
  };
}
export function buildPrison(E, ch, l) {
  const b = {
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
        const p = E.part(ch, label, o.x + x, BASE + y, o.z + z, w, h, d, GREY, {
          b,
          level: 1,
          kind: 'roof',
          solid: false,
          ...opt,
        });
        build(p);
        return p;
      },
      'prison',
    );
  const K = { E, ch, b, o, put, piece, full };
  yard(K);
  outside(K);
  if (full) {
    inside(K);
    b.isPrivate = (x, z) => forbidden(x - o.x, z - o.z);
    b.fit = () => furnish(K);
  }
  return b;
}
// ---------- Outside ----------
function yard({ E, ch, b, o, put, piece, full }) {
  put(null, 'plane', 0, 0.004, 0, WALL * 2, 1, WALL * 2, 0x8f8d84, 'concrete');
  put(null, 'plane', 0, 0.01, 11.4, 4.4, 1, 11.6, 0xb9b4a4, 'slabs');
  for (const k of [-1, 1]) put(null, 'plane', k * 2.35, 0.013, 11.4, 0.14, 1, 11.6, OCHRE, 'plain');
  // The outer wall, in lengths of about six metres. Its outside is weathered, so every length is turned to look outwards.
  const length = (id, along, at, face, a, c) => {
    const X = along === 'x',
      m = (a + c) / 2,
      L = c - a;
    piece(
      'wall.' + id,
      'Prison wall',
      X ? [m, HIGH / 2, at, L, HIGH, T] : [at, HIGH / 2, m, T, HIGH, L],
      (p) => {
        const bx = (du, y, off, w, h, d, col, mat = 'limestone') =>
          put(
            p,
            'box',
            X ? m + du : at + Math.sign(at) * off,
            y,
            X ? at + Math.sign(at) * off : m + du,
            w,
            h,
            d,
            col,
            mat,
            0,
            face,
          );
        bx(0, HIGH / 2, 0, L + 0.004, HIGH, T, GREY);
        bx(0, 0.3, 0.03, L + 0.004, 0.6, T + 0.08, 0x8c8b83, 'ledge');
        bx(0, HIGH + 0.06, 0, L + 0.004, 0.14, T + 0.22, PALE, 'ledge');
        for (let i = 0; i <= Math.round(L / 2); i++)
          bx(-L / 2 + (i * L) / Math.round(L / 2), HIGH + 0.42, 0, 0.05, 0.62, 0.05, DARK, 'metal');
        for (const y of [0.34, 0.52, 0.7]) bx(0, HIGH + y, 0, L, 0.025, 0.025, STEEL, 'metal');
        bx(0, 2.3, 0.205, L * 0.5, 0.05, 0.02, OCHRE, 'plain');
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
    [-10, -2.6],
    [2.6, 10],
    [10, WALL],
  ].entries())
    length('south' + i, 'x', WALL, 0, a, c);
  // The gate.
  named(
    ch,
    'gate',
    () => {
      const p = E.part(ch, 'Prison gate', o.x, BASE + 2.4, o.z + WALL, 5.2, 4.8, 0.7, GREY, {
          b,
          level: 0,
          solid: false,
        }),
        dw = 3.6,
        dh = 3.4;
      E.collider(ch, o.x, BASE + (dh + 4.8) / 2, o.z + WALL, 5.2, 4.8 - dh, 0.6, p);
      for (const k of [-1, 1]) {
        E.collider(ch, o.x + k * 2.2, BASE + dh / 2, o.z + WALL, 0.8, dh, 0.6, p);
        put(p, 'box', k * 2.2, 2.4, WALL, 0.8, 4.8, 0.8, PALE, 'limestone');
        put(p, 'ball', k * 2.2, 5.05, WALL, 0.5, 0.5, 0.5, 0xffe6b8, 'warm');
      }
      put(p, 'box', 0, 4.1, WALL, 5.2, 1.4, 0.7, GREY, 'limestone');
      put(p, 'box', 0, 4.88, WALL, 5.5, 0.18, 1, PALE, 'ledge');
      E.hangDoor(ch, p, b, false, 1, [o.x, BASE, o.z + WALL], dw, dh, 0x3a474d, true);
      E.sign(ch, 'THE GUEST HOUSE', o.x, BASE + 4.22, o.z + WALL + 0.37, 4.3, 0.56, '#23393d', '#f3dca4', 0, p);
      E.sign(ch, 'LONG STAYS WELCOME', o.x, BASE + 3.68, o.z + WALL + 0.37, 2.9, 0.28, '#23393d', '#e9e4d4', 0, p);
    },
    'prison',
  );
  E.addLight(ch, o.x, BASE + 3.6, o.z + WALL + 1.6);
  put(null, 'plane', 0, 0.02, WALL + 1.2, 7, 1, 5, 0xffc070, 'lightpool');
  // Towers in the corners, from which nobody can see anything, because the lamps point at the windows.
  for (const a of [-1, 1])
    for (const c of [-1, 1]) {
      const x = a * 15.9,
        z = c * 15.9;
      piece(
        'tower.' + (c < 0 ? 'n' : 's') + (a < 0 ? 'w' : 'e'),
        'Watch tower',
        [x, 3.9, z, 2.3, 7.8, 2.3],
        (p) => {
          put(p, 'box', x, 2.7, z, 1.7, 5.4, 1.7, GREY, 'limestone', 0, a > 0 ? E90 : W90);
          put(p, 'box', x, 5.45, z, 2.5, 0.22, 2.5, PALE);
          put(p, 'box', x, 5.95, z, 2.2, 0.8, 2.2, DARK, 'metal');
          for (const s of [-1, 1])
            for (const t of [-1, 1]) put(p, 'cyl', x + s * 1, 6.8, z + t * 1, 0.09, 1.3, 0.09, DARK, 'metal');
          put(p, 'box', x, 7.5, z, 2.8, 0.14, 2.8, TEAL, 'metal');
          put(p, 'cyl', x - a * 0.9, 6.75, z - c * 0.9, 0.42, 0.34, 0.42, DARK, 'metal', c * 0.9, 0, -a * 0.9);
          put(p, 'ball', x - a * 1.02, 6.66, z - c * 1.02, 0.34, 0.34, 0.34, 0xfff3d0, 'warm');
        },
        { solid: true, level: 0, kind: 'piece' },
      );
      E.addLight(ch, o.x + a * 13.6, BASE + 4.4, o.z + c * 13.6);
    }
  if (!full) return;
  // Things to do in the yard. They have read that prisoners walk in circles.
  for (let i = 0; i < 28; i++) {
    const t = (i / 28) * N * 2;
    put(
      null,
      'box',
      -10.2 + Math.cos(t) * 2.6,
      0.012,
      11.5 + Math.sin(t) * 2.6,
      0.34,
      0.012,
      0.1,
      0xf0ead8,
      'plain',
      0,
      -t - E90,
    );
  }
  E.sign(ch, 'WALK HERE, IN DESPAIR', o.x - 10.2, BASE + 1.9, o.z + WALL - 0.23, 3.4, 0.42, '#e9e4d4', '#2a2f33', N);
  piece(
    'yard.table',
    'Picnic table',
    [10.4, 0.4, 11.4, 2, 0.8, 1.5],
    (p) => {
      put(p, 'box', 10.4, 0.74, 11.4, 2, 0.07, 0.75, 0x9b7550, 'wood');
      for (const k of [-1, 1]) {
        put(p, 'box', 10.4, 0.44, 11.4 + k * 0.68, 2, 0.06, 0.3, 0x9b7550, 'wood');
        put(p, 'box', 10.4 + k * 0.7, 0.37, 11.4, 0.08, 0.72, 1.3, DARK, 'metal');
      }
    },
    { solid: true, level: 0, kind: 'furniture' },
  );
}
function outside({ E, ch, b, o, put, piece, full }) {
  const { x0, x1, z0, z1 } = HOUSE,
    runs = [
      ['north', 'x', z0, N, -1],
      ['south', 'x', z1, 0, 1],
      ['west', 'z', x0, W90, -1],
      ['east', 'z', x1, E90, 1],
    ];
  for (const [id, along, at, face, out] of runs) {
    const X = along === 'x',
      from = X ? x0 : z0,
      to = X ? x1 : z1,
      n = X ? 7 : 5,
      L = (to - from) / n;
    for (let i = 0; i < n; i++) {
      const m = from + (i + 0.5) * L;
      if (id === 'south' && i === 3) {
        door();
        continue;
      }
      piece(
        'house.' + id + i,
        'Prison wall',
        X ? [m, H / 2, at, L, H, T] : [at, H / 2, m, T, H, L],
        (p) => {
          const bx = (du, y, off, w, h, d, c, m2 = 'limestone') =>
              put(p, 'box', X ? m + du : at + out * off, y, X ? at + out * off : m + du, w, h, d, c, m2, 0, face),
            w = 1.5,
            lo = 3.3,
            hi = 4.1;
          bx(0, lo / 2, 0, L + 0.004, lo, T, GREY);
          bx(0, (hi + H) / 2, 0, L + 0.004, H - hi, T, GREY);
          for (const k of [-1, 1]) bx((k * (L + w)) / 4, (lo + hi) / 2, 0, (L - w) / 2 + 0.004, hi - lo, T, GREY);
          bx(0, 0.4, 0.03, L + 0.004, 0.8, T + 0.06, 0x8c8b83, 'ledge');
          bx(0, H - 0.1, 0.06, L + 0.004, 0.4, T + 0.14, PALE, 'ledge');
          if (full) bx(0, (lo + hi) / 2, -0.04, w, hi - lo, 0.03, 0xeaf6f6, 'glass');
          else put(p, 'pane', X ? m : at, (lo + hi) / 2, X ? at : m, w, hi - lo, 1, 0xffffff, 'salon', 0, face);
          bx(0, lo - 0.05, 0.08, w + 0.24, 0.12, 0.34, PALE, 'ledge');
          for (let k = 0; k < 6; k++)
            bx(-w / 2 + 0.12 + (k * (w - 0.24)) / 5, (lo + hi) / 2, 0.1, 0.045, hi - lo, 0.045, DARK, 'metal');
        },
        { level: 0, kind: 'piece', solid: true, support: true },
      );
    }
  }
  function door() {
    const dw = 2.2,
      dh = 3,
      L = 4;
    named(
      ch,
      'house.door',
      () => {
        const p = E.part(ch, 'Prison door', o.x, BASE + H / 2, o.z + z1, L, H, T, GREY, { b, level: 0, solid: false });
        E.collider(ch, o.x, BASE + (dh + H) / 2, o.z + z1, L, H - dh, T, p);
        for (const k of [-1, 1]) {
          E.collider(ch, o.x + k * (dw / 2 + 0.45), BASE + dh / 2, o.z + z1, 0.9, dh, T, p);
          put(p, 'box', k * (dw / 2 + 0.45), H / 2, z1, 0.9, H, T + 0.06, PALE, 'limestone');
        }
        put(p, 'box', 0, (dh + H) / 2, z1, dw, H - dh, T, GREY, 'limestone');
        put(p, 'box', 0, dh + 0.16, z1 + 0.7, 3.2, 0.14, 1.5, TEAL, 'metal');
        b.doors.push({ side: 's', x: o.x, z: o.z + z1 });
        E.hangDoor(ch, p, b, false, 1, [o.x, BASE, o.z + z1], dw, dh, 0x2f5a5c, true);
        E.sign(
          ch,
          'RECEPTION · PLEASE LEAVE YOUR FREEDOM AT THE DESK',
          o.x,
          BASE + 3.75,
          o.z + z1 + 0.24,
          3.7,
          0.42,
          '#23393d',
          '#f3dca4',
          0,
          p,
        );
      },
      'prison',
    );
  }
  for (let i = 0; i < 2; i++) {
    const x = (i ? 1 : -1) * 7,
      z = (z0 + z1) / 2,
      d = z1 - z0;
    piece('roof.' + i, 'Prison roof', [x, H + 0.1, z, 14, 0.24, d], (p) => {
      put(p, 'box', x, H + 0.02, z, 14, 0.24, d, 0xb9b0a0);
      put(p, 'plane', x, H + 0.15, z, 14, 1, d, 0xa9a498, 'gravel');
      if (full) {
        put(p, 'box', x, H - 0.12, z, 14, 0.03, d, 0xe9e6dc, 'cosy');
        for (const u of [-3.5, 3.5])
          for (const v of [-11, -5, 2]) {
            put(p, 'box', x + u, H - 0.18, v, 1.7, 0.08, 0.3, 0xf4faff, 'warm');
          }
      }
      put(p, 'box', x + (i ? 3 : -3), H + 0.7, z - 3, 2.2, 1.1, 1.6, STEEL, 'metal');
    });
    ch.floors.push({
      minX: o.x + x - 7,
      maxX: o.x + x + 7,
      minY: BASE + H - 0.1,
      maxY: BASE + H + 0.15,
      minZ: o.z + z0,
      maxZ: o.z + z1,
      p: b.parts?.at?.(-1) || null,
    });
  }
}
// ---------- Inside ----------
function inside({ E, ch, b, o, put, piece }) {
  const { x0, x1, z0, z1 } = HOUSE,
    sign = (t, x, y, z, w, h, rot, p = null, bg = '#23393d', fg = '#f3dca4') =>
      E.sign(ch, t, o.x + x, BASE + y, o.z + z, w, h, bg, fg, rot, p);
  put(null, 'plane', 0, 0.014, (z0 + MID) / 2, 28, 1, MID - z0, 0x9da19c, 'concrete');
  put(null, 'plane', (x0 + SIDE) / 2, 0.014, (MID + z1) / 2, SIDE - x0, 1, z1 - MID, 0xe3dccb, 'tiles');
  put(null, 'plane', (SIDE + x1) / 2, 0.014, (MID + z1) / 2, x1 - SIDE, 1, z1 - MID, 0x8f7a5c, 'planks');
  for (const k of [-1, 1]) put(null, 'plane', 0, 0.02, -5.1 + k * 2.6, 27, 1, 0.12, OCHRE, 'plain');
  for (const [x, z] of [
    [-9, -5],
    [0, -5],
    [9, -5],
    [-9, 2],
    [0, 2.4],
    [10, 2],
  ])
    E.addLight(ch, o.x + x, BASE + 4, o.z + z, b);
  const wall = (id, along, at, a, c, lo = 0, hang) => {
    const X = along === 'x',
      m = (a + c) / 2,
      L = c - a;
    return piece(
      'partition.' + id,
      lo ? 'Doorway' : 'Interior wall',
      X ? [m, (lo + H) / 2, at, L, H - lo, 0.2] : [at, (lo + H) / 2, m, 0.2, H - lo, L],
      (p) => {
        const bx = (y, w, h, t, col, mat) =>
          put(p, 'box', X ? m : at, y, X ? at : m, X ? w : t, h, X ? t : w, col, mat);
        bx((lo + H) / 2, L, H - lo, 0.2, 0xd9dccf, 'cosy');
        if (lo) {
          bx(lo + 0.08, L + 0.1, 0.16, 0.3, DARK, 'metal');
          E.hangDoor(ch, p, b, !X, 1, [o.x + (X ? m : at), BASE, o.z + (X ? at : m)], L - 0.2, lo - 0.04, hang, true);
        } else {
          bx(0.7, L, 1.4, 0.23, TEAL, 'plain');
          bx(1.42, L, 0.05, 0.25, DARK, 'metal');
        }
      },
      { level: 0, kind: 'furniture', solid: true },
    );
  };
  wall('mid-west', 'x', MID, x0, -1);
  const over = wall('mid-door', 'x', MID, -1, 1, 2.7, 0x3a474d);
  wall('mid-east', 'x', MID, 1, x1);
  wall('guard-a', 'z', SIDE, MID, 1);
  wall('guard-door', 'z', SIDE, 1, 2.6, 2.5, 0x3a474d);
  wall('guard-b', 'z', SIDE, 2.6, z1);
  sign('GUESTS · DO NOT FEED, FREE OR FLATTER', 0, 3.35, MID + 0.13, 3.6, 0.42, 0, over);
  sign('CHECK-OUT: NEVER, BEFORE 11', 0, 3.35, MID - 0.13, 3, 0.4, N, over);
  ch.cells = CELLS.map(({ i, x, z }) => {
    if (i)
      piece(
        'cell.side' + i,
        'Cell wall',
        [x - 2, H / 2, z, 0.2, H, BARS - z0],
        (p) => {
          put(p, 'box', x - 2, H / 2, (z0 + BARS) / 2, 0.2, H, BARS - z0, 0xc9ccc0, 'cosy');
          put(p, 'box', x - 2, 0.5, (z0 + BARS) / 2, 0.22, 1, BARS - z0 - 0.02, 0x8fa39a, 'plain');
        },
        { level: 0, kind: 'furniture', solid: true },
      );
    piece(
      'cell.bunk' + i,
      'Bunk',
      [x - 1.2, 0.5, z0 + 1.5, 0.95, 1, 2.1],
      (p) => {
        put(p, 'box', x - 1.2, 0.42, z0 + 1.5, 0.95, 0.08, 2.1, STEEL, 'metal');
        put(p, 'box', x - 1.2, 0.52, z0 + 1.5, 0.88, 0.14, 2.0, 0x9a8f78, 'fabric');
        put(p, 'box', x - 1.2, 0.64, z0 + 0.75, 0.6, 0.12, 0.36, 0xf1ede0, 'fabric');
        for (const s of [-1, 1])
          for (const t of [-1, 1])
            put(p, 'box', x - 1.2 + s * 0.42, 0.2, z0 + 1.5 + t * 0.98, 0.05, 0.4, 0.05, DARK, 'metal');
        put(p, 'cyl', x + 1.35, 0.24, z0 + 0.75, 0.42, 0.46, 0.42, 0xe9ebe6, 'ceramic');
      },
      { level: 0, kind: 'furniture', solid: true },
    );
    // The front of a cell. Unlocked, it is gone (E.claim).
    const bars = piece(
      'cell.bars' + i,
      'Cell bars',
      [x, 1.6, BARS, 3.8, 3.2, 0.16],
      (p) => {
        for (let k = 0; k <= 18; k++)
          put(p, 'cyl', x - 1.86 + (k * 3.72) / 18, 1.6, BARS, 0.05, 3.2, 0.05, DARK, 'metal');
        for (const y of [0.06, 1.1, 2.35, 3.17]) put(p, 'box', x, y, BARS, 3.8, 0.07, 0.1, DARK, 'metal');
        put(p, 'box', x + 0.55, 1.2, BARS + 0.05, 0.26, 0.34, 0.12, OCHRE, 'metal');
        for (const k of [-0.35, 0.55]) put(p, 'box', x + k, 1.18, BARS, 0.08, 2.3, 0.12, STEEL, 'metal');
      },
      { level: 0, kind: 'furniture', solid: true },
    );
    piece(
      'cell.over' + i,
      'Cell wall',
      [x, 4.2, BARS, 4, 2, 0.2],
      (p) => {
        put(p, 'box', x, 4.2, BARS, 4, 2, 0.2, 0xc9ccc0, 'cosy');
        sign('SUITE ' + (i + 1), x, 3.55, BARS + 0.12, 1.1, 0.34, 0, p);
      },
      { level: 0, kind: 'furniture', solid: true },
    );
    return { i, x: o.x + x, z: o.z + z, bars, front: o.z + BARS };
  });
  sign('THIS WEEK’S ACTIVITY: REGRET', -8.4, 3.4, MID - 0.13, 3.6, 0.46, N);
  sign('SMILE! YOU ARE BEING KEPT', 8.4, 3.4, MID - 0.13, 3.4, 0.46, N);
  sign('VISITORS SO FAR: 0', -10, 3.2, MID + 0.13, 2.8, 0.44, 0);
  // The guards' room: a rack with what the guests had on them.
  piece(
    'guard.rack',
    'Lost property',
    [13.5, 1.1, 2, 0.6, 2.2, 3],
    (p) => {
      put(p, 'box', 13.7, 1.1, 2, 0.12, 2.2, 3, 0x2b3338, 'metal');
      for (let i = 0; i < 4; i++) {
        put(p, 'box', 13.55, 0.5 + i * 0.5, 2, 0.3, 0.04, 2.8, STEEL, 'metal');
        put(
          p,
          'box',
          13.5,
          0.66 + i * 0.5,
          1.2 + i * 0.5,
          0.24,
          0.26,
          0.5,
          [0x9a6a5e, 0x5f7360, 0xb39a68, 0x4a6272][i],
          'fabric',
        );
      }
    },
    { level: 0, kind: 'furniture', solid: true },
  );
  sign('LOST PROPERTY (OURS NOW)', 13.76, 2.9, 2, 2.6, 0.36, W90);
}
const SPOTS = [
  [-9, -5.2, 0, 'guard', { guard: true }],
  [8.4, -4.4, N, 'guard', { guard: true }],
  [-1.9, 4.2, E90, 'guard', { guard: true }],
  [3.4, 15.6, 0, 'guard', { guard: true }],
  [-3.4, 15.6, 0, 'guard', { guard: true }],
];
const FURNITURE = [
  ['desk', 'reception', DESK.x, DESK.z - 0.9, 0, { w: 3, c: 0x4a5a58, role: 'Registrar' }, 'Registrar'],
  ['seats1', 'waiting', -13.4, 2.2, 1],
  ['plant', 'plant', 5.2, 4.7, 0],
  ['cooler', 'cooler', 5.4, -0.8, 0],
  ['guard.table', 'coffee', 9.6, 3.6, 0],
];
function furnish({ E, ch, b, o }) {
  const cz = (HOUSE.z0 + HOUSE.z1) / 2,
    spots = [];
  for (const [name, kind, x, z, k, opt = {}, role] of FURNITURE)
    named(
      ch,
      name,
      () => {
        const own = [];
        let h = 7;
        for (const c of name) h = (h * 31 + c.charCodeAt(0)) | 0;
        placeItem(E, ch, b, kind, x, z - cz, k, { y: BASE, level: 0, r: E.rand(h >>> 0), spots: own, o: opt });
        if (role)
          for (const s of own.filter((s) => s.staff)) {
            s.role = role;
            spots.push(s);
          }
      },
      'prison',
    );
  for (const [x, z, yaw, act, q] of SPOTS)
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
      kid: false,
      b,
      f: 0,
      p: null,
      used: null,
      ...q,
    });
  return spots;
}
