// The subway: entrances on the squares, stations, tunnels and trains. Where they are and what is solid is in ground.js.
// Nothing down here is a part: like the streets, it cannot be damaged. Stations and tunnels are built around the player as blocks of their own
// (`sets`), which game.js searches for floors and walls together with the city's blocks.
import * as THREE from '../vendor/three/three.module.min.js';
import {
  CELL,
  SPACING,
  PLATFORM,
  TRACK,
  GALLERY,
  TUBE,
  RAIL,
  HALL,
  STAIR,
  SHAFT,
  DWELL,
  TRAIN,
  BASE,
  lineAt,
  subwayLine,
  stationBlock,
  stationName,
  lineName,
  LINE_COLOR,
  trainAt,
  trainNear,
} from './ground.js';

const mod = (a, n) => ((a % n) + n) % n,
  WHITE = 0xe6e3d8,
  STEEL = 0x3b4448,
  DARK = 0x4a4b4a,
  CROWN = -1.1,
  VAULT = -6.4;
const css = (c) => '#' + c.toString(16).padStart(6, '0');
// Boxes from corner to corner.
const slab =
  (E, ch) =>
  (x0, x1, y0, y1, z0, z1, c, m = 'concrete') =>
    E.box(
      ch,
      (x0 + x1) / 2,
      (y0 + y1) / 2,
      (z0 + z1) / 2,
      Math.abs(x1 - x0),
      Math.abs(y1 - y0),
      Math.abs(z1 - z0),
      c,
      null,
      m,
    );
const wall = (E, ch, x0, x1, y0, y1, z0, z1) =>
  E.collider(ch, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));

// ---------- The way down ----------
// On the square north of the line. HOLE is the opening, in metres from the middle of the block; game.js leaves it out of the paving.
export const HOLE = { x0: -SHAFT, x1: SHAFT, z0: 2, z1: 12 };
export function buildEntrance(E, ch, l) {
  const X = l.x,
    Z = l.z,
    s = slab(E, ch),
    c = LINE_COLOR(l.iz),
    name = stationName(l.iz, Math.round((l.ix * CELL) / SPACING));
  for (const [a, b] of [
    [-13, -8],
    [13, -8],
    [-13, 9],
    [13, 9],
  ]) {
    E.box(ch, X + a, 0.18, Z + b, 9, 0.1, 11, 0x86a05a, null, 'grass');
    E.tree(ch, X + a - 2, Z + b - 2, 1.05, 'broad');
    E.tree(ch, X + a + 2, Z + b + 3, 0.8, a < 0 ? 'autumn' : 'broad');
    E.planter(ch, X + a, Z + b - 6.4, 6, 1.1, 0, true);
  }
  for (const k of [-1, 1]) {
    E.bench(ch, X + k * 6.6, Z - 2, k > 0 ? -Math.PI / 2 : Math.PI / 2);
    E.lamp(ch, X + k * 6.2, Z - 8, k > 0 ? Math.PI : 0);
  }
  (ch.holes ||= []).push({ minX: X - 4.2, maxX: X + 4.2, minZ: Z + 1.4, maxZ: Z + 12.4 });
  // Balustrade, canopy and the sign everybody looks for.
  for (const k of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const z = Z + 3.25 + i * 2.5,
        p = E.part(ch, 'Station balustrade', X + k * 4.15, 0.75, z, 0.3, 1.3, 2.5, WHITE, { kind: 'prop' });
      E.box(ch, X + k * 4.15, 0.35, z, 0.3, 0.6, 2.5, WHITE, p, 'ashlar');
      E.box(ch, X + k * 4.15, 0.95, z, 0.05, 0.7, 2.4, 0xffffff, p, 'glass');
      E.box(ch, X + k * 4.15, 1.34, z, 0.12, 0.08, 2.5, STEEL, p, 'metal');
    }
  {
    const p = E.part(ch, 'Station balustrade', X, 0.75, Z + 12.15, 8.6, 1.3, 0.3, WHITE, { kind: 'prop' });
    E.box(ch, X, 0.72, Z + 12.15, 8.6, 1.3, 0.3, WHITE, p, 'ashlar');
  }
  {
    const p = E.part(ch, 'Station canopy', X, 3.6, Z + 7, 10, 0.3, 12, STEEL, { solid: false, kind: 'landmark' });
    for (const a of [-4.15, 4.15])
      for (const b of [2.2, 7, 12.1]) E.box(ch, X + a, 1.8, Z + b, 0.16, 3.4, 0.16, STEEL, p, 'metal');
    E.box(ch, X, 3.5, Z + 7, 9.6, 0.1, 11.4, 0xdff2f4, p, 'glass');
    for (let i = 0; i < 6; i++) E.box(ch, X, 3.55, Z + 1.6 + i * 2.16, 9.8, 0.14, 0.1, STEEL, p, 'metal');
    E.box(ch, X, 3.55, Z + 1.4, 9.8, 0.6, 0.14, c, p, 'plain');
    E.sign(ch, 'SUBWAY  ·  ' + name.toUpperCase(), X, 3.55, Z + 1.31, 7.4, 0.5, css(c), '#ffffff', Math.PI, p);
    for (const a of [-2.5, 2.5]) E.box(ch, X + a, 3.4, Z + 7, 0.14, 0.06, 9, 0xffe6c0, p, 'neon');
  }
  {
    const p = E.part(ch, 'Subway sign', X + 6.2, 2.4, Z + 1.2, 0.4, 4.8, 0.4, STEEL, { kind: 'landmark' });
    E.box(ch, X + 6.2, 2.2, Z + 1.2, 0.2, 4.2, 0.2, STEEL, p, 'metal');
    E.box(ch, X + 6.2, 4.8, Z + 1.2, 1.6, 1.6, 0.3, c, p, 'plain');
    for (const k of [-1, 1]) {
      const z = Z + 1.2 + k * 0.17;
      for (const a of [-0.45, 0.45]) E.box(ch, X + 6.2 + a, 4.8, z, 0.18, 1.05, 0.06, 0xffffff, p, 'neon');
      for (const a of [-1, 1])
        E.shape(ch, X + 6.2 + a * 0.2, 4.98, z, 0.17, 0.78, 0.06, 0xffffff, 'box', 'neon', p, 0, 0, -a * 0.55);
    }
  }
  // Stairs and passage.
  const n = 22,
    run = 11 / n,
    drop = (0.14 - GALLERY) / n;
  for (let i = 0; i < n; i++) {
    const y = 0.14 - (i + 0.5) * drop;
    s(X - 4, X + 4, y - 0.5, y + 0.04, Z + 2 + i * run, Z + 2 + (i + 1) * run, 0xc4bfb2);
    s(X - 4, X + 4, y + 0.04, y + 0.055, Z + 2 + i * run, Z + 2 + i * run + 0.06, 0xe0a52c, 'plain');
  }
  s(X - 4, X + 4, GALLERY - 0.3, GALLERY, Z + 13, Z + 18.4, 0xbdb8ac, 'pave');
  for (const k of [-1, 1]) {
    s(X + k * 4, X + k * 4.2, GALLERY - 0.4, 0.12, Z + 2, Z + 18.4, WHITE, 'ceramic');
    s(X + k * 3.98, X + k * 4.02, GALLERY + 1.1, GALLERY + 1.4, Z + 12, Z + 18.4, c, 'plain');
  }
  // Handrails follow the slope.
  for (const x of [-3.7, 0, 3.7]) {
    E.shape(
      ch,
      X + x,
      -1.65,
      Z + 7.5,
      0.07,
      0.07,
      Math.hypot(11, 0.14 - GALLERY),
      0xb9bdc0,
      'box',
      'chrome',
      null,
      Math.atan2(0.14 - GALLERY, 11),
    );
    for (let i = 0; i < 5; i++)
      E.box(
        ch,
        X + x,
        0.14 - (i * 2.5 + 0.5) * 0.4855 + 0.45,
        Z + 2.5 + i * 2.5,
        0.05,
        0.95,
        0.05,
        0xb9bdc0,
        null,
        'chrome',
      );
  }
  s(X - 4.2, X + 4.2, CROWN, CROWN + 1.05, Z + 12, Z + 12.2, WHITE, 'ceramic');
  s(X - 4, X + 4, CROWN, CROWN + 0.1, Z + 12, Z + 18.4, WHITE, 'paint');
  s(X - 0.1, X + 0.1, CROWN - 0.06, CROWN, Z + 12.6, Z + 18, 0xffffff, 'neon');
  E.addLight(ch, X, CROWN - 0.4, Z + 15);
  ch.lights.at(-1).deep = true;
}

// ---------- Below ----------
function tunnel(E, ch, x0, x1, Z) {
  const s = slab(E, ch);
  s(x0, x1, TRACK - 0.4, TRACK, Z - TUBE, Z + TUBE, DARK);
  s(x0, x1, VAULT, VAULT + 0.4, Z - TUBE, Z + TUBE, 0x77756e);
  for (const k of [-1, 1]) {
    s(x0, x1, TRACK, VAULT, Z + k * TUBE, Z + k * (TUBE + 0.4), 0x86837a);
    s(x0, x1, -8.0, -7.85, Z + k * (TUBE - 0.12), Z + k * TUBE, 0x1d2022, 'rubber');
    s(x0, x1, -8.4, -8.3, Z + k * (TUBE - 0.12), Z + k * TUBE, 0x5a2f22, 'rubber');
  }
  for (let x = Math.ceil(x0 / 9) * 9; x < x1; x += 9) {
    for (const k of [-1, 1]) s(x - 0.3, x + 0.3, TRACK, VAULT, Z + k * (TUBE - 0.3), Z + k * TUBE, 0x6d6a62);
    s(x - 0.3, x + 0.3, VAULT - 0.35, VAULT, Z - TUBE, Z + TUBE, 0x6d6a62);
    s(x - 0.22, x + 0.22, TRACK, VAULT, Z - 0.22, Z + 0.22, 0x6d6a62);
    wall(E, ch, x - 0.22, x + 0.22, TRACK, VAULT, Z - 0.22, Z + 0.22);
    if (mod(x, 18) === 0) {
      for (const k of [-1, 1]) s(x + 3.9, x + 5.1, -8.9, -8.75, Z + k * (TUBE - 0.1), Z + k * TUBE, 0xffc27a, 'neon');
      E.addLight(ch, x + 4.5, -8.4, Z);
      ch.lights.at(-1).deep = true;
    }
  }
}
function track(E, ch, x0, x1, Z) {
  const s = slab(E, ch);
  for (const k of [-1, 1]) {
    const z = Z + k * RAIL;
    for (const r of [-0.72, 0.72]) s(x0, x1, TRACK + 0.08, TRACK + 0.2, z + r - 0.04, z + r + 0.04, 0xb9bdc0, 'chrome');
    for (let x = Math.ceil(x0 / 1.5) * 1.5; x < x1; x += 1.5)
      s(x - 0.13, x + 0.13, TRACK, TRACK + 0.08, z - 1.15, z + 1.15, 0x3a332c, 'wood');
  }
}
function station(E, ch, k, n, Z) {
  const X = n * SPACING,
    s = slab(E, ch),
    c = LINE_COLOR(k),
    name = stationName(k, n).toUpperCase(),
    light = (x, y, z) => {
      E.addLight(ch, x, y, z);
      ch.lights.at(-1).deep = true;
    },
    sign = (...a) => {
      E.sign(ch, ...a);
      ch.signs.at(-1).material.emissiveIntensity = 0.55;
    };
  s(X - HALL, X + HALL, TRACK - 0.4, TRACK, Z - TUBE, Z + TUBE, DARK);
  s(X - HALL, X + HALL, CROWN, CROWN + 0.3, Z - TUBE, Z + TUBE, WHITE, 'paint');
  // Walls in white tile with a band in the line's colour. The north wall opens to the passage from the street.
  s(X - HALL, X + HALL, TRACK, CROWN, Z + TUBE, Z + TUBE + 0.3, WHITE, 'ceramic');
  s(X - HALL, X - SHAFT, TRACK, CROWN, Z - TUBE - 0.3, Z - TUBE, WHITE, 'ceramic');
  s(X + SHAFT, X + HALL, TRACK, CROWN, Z - TUBE - 0.3, Z - TUBE, WHITE, 'ceramic');
  s(X - SHAFT, X + SHAFT, TRACK, GALLERY - 0.01, Z - TUBE - 0.3, Z - TUBE, WHITE, 'ceramic');
  for (const q of [-1, 1]) {
    s(X - HALL, X + HALL, -8.1, -7.6, Z + q * (TUBE - 0.04), Z + q * TUBE, c, 'plain');
    s(X - HALL, X + HALL, TRACK, PLATFORM, Z + q * (TUBE - 0.03), Z + q * TUBE, 0x55534d);
    s(X + q * HALL, X + q * (HALL + 0.4), VAULT, CROWN, Z - TUBE, Z + TUBE, WHITE, 'ceramic');
    for (const x of [-14, 0, 14]) {
      sign(name, X + x, -8.75, Z + q * (TUBE - 0.06), 5.2, 0.8, '#f3efe4', css(c), q > 0 ? Math.PI : 0);
    }
  }
  // Ribs across the ceiling, with lights between them.
  for (let x = -20; x <= 20; x += 8) {
    s(X + x - 0.35, X + x + 0.35, CROWN - 0.5, CROWN, Z - TUBE, Z + TUBE, 0xcfcabb, 'paint');
    for (const q of [-1, 1])
      s(X + x + 2.6, X + x + 5.4, CROWN - 0.1, CROWN, Z + q * 5 - 0.15, Z + q * 5 + 0.15, 0xfff2dc, 'neon');
  }
  for (const x of [-17, -6, 6, 17]) light(X + x, -6.8, Z + (x % 2 ? 2.5 : -2.5));
  light(X, -3, Z - 3);
  // Island platform.
  s(X - 22, X + 22, TRACK, PLATFORM - 0.12, Z - 4.6, Z + 4.6, 0x8d897e);
  s(X - 22, X + 22, PLATFORM - 0.12, PLATFORM, Z - 4.85, Z + 4.85, 0xc9c4b6, 'pave');
  for (const q of [-1, 1]) s(X - 22, X + 22, PLATFORM, PLATFORM + 0.012, Z + q * 4.0, Z + q * 4.35, 0xe8b93a, 'plain');
  for (const q of [-1, 1])
    for (const x of [17.5, 20.5]) {
      E.shape(ch, X + q * x, (PLATFORM + CROWN) / 2, Z, 0.7, CROWN - PLATFORM, 0.7, c, 'cyl', 'ceramic');
      wall(E, ch, X + q * x - 0.32, X + q * x + 0.32, PLATFORM, CROWN, Z - 0.32, Z + 0.32);
    }
  for (const q of [-1, 1])
    for (const z of [-2.7, 2.7]) {
      const x = X + q * 9;
      s(x - 1.3, x + 1.3, PLATFORM + 0.42, PLATFORM + 0.5, Z + z - 0.25, Z + z + 0.25, 0xa9825a, 'wood');
      for (const a of [-1, 1])
        s(x + a, x + a * 1.1, PLATFORM, PLATFORM + 0.42, Z + z - 0.2, Z + z + 0.2, STEEL, 'metal');
      wall(E, ch, x - 1.3, x + 1.3, PLATFORM, PLATFORM + 0.5, Z + z - 0.25, Z + z + 0.25);
    }
  for (const q of [-1, 1])
    sign(
      (q < 0 ? '◀ ' : '') + lineName(k).toUpperCase() + ' · ' + (q < 0 ? 'WEST' : 'EAST') + (q > 0 ? ' ▶' : ''),
      X + q * 17.5,
      -7.2,
      Z + q * 3.4,
      4.6,
      0.6,
      css(c),
      '#ffffff',
      q < 0 ? 0 : Math.PI,
    );
  // Gallery over the northern track, and two flights down to the platform.
  s(X - SHAFT, X + SHAFT, GALLERY - 0.4, GALLERY, Z - TUBE, Z + 3, 0xc9c4b6, 'pave');
  s(X - SHAFT, X + SHAFT, GALLERY - 0.5, GALLERY - 0.4, Z - TUBE, Z + 3, c, 'plain');
  const rail = (x0, x1, z0, z1) => {
    s(x0 - 0.03, x1 + 0.03, GALLERY + 0.1, GALLERY + 1.0, z0 - 0.02, z1 + 0.02, 0xffffff, 'glass');
    s(x0 - 0.05, x1 + 0.05, GALLERY + 1.0, GALLERY + 1.08, z0 - 0.05, z1 + 0.05, 0xb9bdc0, 'chrome');
    wall(E, ch, x0 - 0.05, x1 + 0.05, GALLERY, GALLERY + 1.1, z0 - 0.05, z1 + 0.05);
  };
  for (const q of [-1, 1]) {
    rail(X + q * 3.95, X + q * 3.95, Z - TUBE, Z - 1.5);
    rail(X + q * 3.95, X + q * 3.95, Z + 1.5, Z + 2.95);
  }
  rail(X - 3.95, X + 3.95, Z + 2.95, Z + 2.95);
  for (const q of [-1, 1]) {
    const m = 22,
      w = (STAIR - SHAFT) / m,
      h = (GALLERY - PLATFORM) / m,
      t = Math.atan2(GALLERY - PLATFORM, STAIR - SHAFT),
      L = Math.hypot(GALLERY - PLATFORM, STAIR - SHAFT);
    for (let i = 0; i < m; i++) {
      const x = X + q * (SHAFT + i * w),
        y = GALLERY - (i + 0.5) * h;
      s(x, x + q * w, Math.max(PLATFORM, y - 0.4), y + 0.04, Z - 1.5, Z + 1.5, 0xb4afa2);
    }
    for (const z of [-1.5, 1.5]) {
      E.shape(
        ch,
        X + (q * (SHAFT + STAIR)) / 2,
        (GALLERY + PLATFORM) / 2 + 0.5,
        Z + z,
        L,
        0.9,
        0.03,
        0xffffff,
        'box',
        'glass',
        null,
        0,
        0,
        -q * t,
      );
      E.shape(
        ch,
        X + (q * (SHAFT + STAIR)) / 2,
        (GALLERY + PLATFORM) / 2 + 1,
        Z + z,
        L,
        0.07,
        0.09,
        0xb9bdc0,
        'box',
        'chrome',
        null,
        0,
        0,
        -q * t,
      );
    }
  }
}

// ---------- Trains ----------
// Built once around the origin: x along the track, y = 0 at platform height. Doors open on the side (+1 or -1 in z) where the platform is.
const CAR = 13.4,
  DOORS = [-3.4, 3.4],
  GAP = 1.0,
  SIDE = 1.4,
  HIGH = 2.5;
function buildTrain(E, face, color) {
  const ch = E.newSet('train'),
    leaves = [E.newSet('leaf'), E.newSet('leaf')],
    s = slab(E, ch),
    hard = [];
  for (let i = -1; i <= 1; i++) {
    const c = i * CAR,
      a = c - 6.55,
      b = c + 6.55;
    s(a, b, -0.12, 0, -SIDE, SIDE, 0x4b4f52, 'rubber');
    s(a + 0.3, b - 0.3, -0.75, -0.12, -1.1, 1.1, 0x26292b, 'metal');
    s(a, b, HIGH, HIGH + 0.14, -SIDE, SIDE, 0xc9ccce, 'metal');
    s(a + 0.4, b - 0.4, HIGH - 0.05, HIGH, -0.12, 0.12, 0xfff4e0, 'neon');
    s(b, b + 0.3, -0.05, HIGH, -1.1, -0.75, 0x26292b, 'rubber');
    s(b, b + 0.3, -0.05, HIGH, 0.75, 1.1, 0x26292b, 'rubber');
    s(b, b + 0.3, -0.05, 0, -1.1, 1.1, 0x26292b, 'rubber');
    s(b, b + 0.3, 2.2, HIGH, -1.1, 1.1, 0x26292b, 'rubber');
    for (const w of [-4.6, 4.6])
      for (const r of [-0.72, 0.72])
        E.shape(ch, c + w, -0.72, r, 0.75, 0.12, 0.75, 0x33373a, 'cyl', 'metal', null, Math.PI / 2);
    for (const k of [-1, 1]) {
      const z0 = k * (SIDE - 0.07),
        z1 = k * SIDE,
        cuts = [a, c + DOORS[0] - GAP, c + DOORS[0] + GAP, c + DOORS[1] - GAP, c + DOORS[1] + GAP, b];
      for (let j = 0; j < 6; j += 2) {
        const [p, q] = [cuts[j], cuts[j + 1]];
        s(p, q, -0.05, 0.95, z0, z1, 0xd9dcdd, 'metal');
        s(p, q, 0.55, 0.75, z1, z1 + k * 0.015, color, 'plain');
        s(p, q, 2.0, HIGH, z0, z1, 0xd9dcdd, 'metal');
        s(p, q, 0.95, 2.0, z0 + k * 0.02, z1 - k * 0.02, 0xffffff, 'glass');
        s(p, p + 0.12, 0.95, 2, z0, z1, 0xd9dcdd, 'metal');
        s(q - 0.12, q, 0.95, 2, z0, z1, 0xd9dcdd, 'metal');
        hard.push({ x0: p, x1: q, z0, z1 });
        if (j === 2) {
          s(p + 0.2, q - 0.2, 0.4, 0.48, k * 0.85, k * 1.3, color, 'fabric');
          s(p + 0.2, q - 0.2, 0.5, 0.95, k * 1.24, k * 1.32, color, 'fabric');
        } else s(p + 0.2, q - 0.2, 0.4, 0.48, k * 0.85, k * 1.3, color, 'fabric');
      }
      DOORS.forEach((d) => {
        s(c + d - GAP, c + d + GAP, 2.05, HIGH, z0, z1, 0xd9dcdd, 'metal');
        [-1, 1].forEach((h, g) => {
          const t = slab(E, k === face ? leaves[g] : ch),
            p = c + d + (h * GAP) / 2;
          t(p - GAP / 2, p + GAP / 2, -0.04, 0.95, z0, z1, color, 'metal');
          t(p - GAP / 2, p + GAP / 2, 1.85, 2.05, z0, z1, color, 'metal');
          t(p - GAP / 2, p - GAP / 2 + 0.12, 0.95, 1.85, z0, z1, color, 'metal');
          t(p + GAP / 2 - 0.12, p + GAP / 2, 0.95, 1.85, z0, z1, color, 'metal');
          t(p - 0.4, p + 0.4, 0.95, 1.85, z0 + k * 0.025, z1 - k * 0.025, 0xffffff, 'glass');
        });
        hard.push({ x0: c + d - GAP, x1: c + d + GAP, z0, z1, door: k === face });
      });
    }
    for (const x of [-3.4, 0, 3.4]) E.shape(ch, c + x, HIGH / 2, 0, 0.05, HIGH, 0.05, 0xd9dcdd, 'cyl', 'chrome');
    for (const k of [-1, 1]) s(a + 0.5, b - 0.5, 2.02, 2.05, k * 0.75, k * 0.78, 0xd9dcdd, 'chrome');
  }
  // Both ends look alike, since trains never turn round.
  for (const k of [-1, 1]) {
    const x = k * (CAR + 6.55);
    s(x, x + k * 0.25, -0.6, 1.0, -SIDE, SIDE, color, 'metal');
    s(x, x + k * 0.25, 1.0, 2.1, -SIDE, SIDE, 0x0c1114, 'cglass');
    s(x, x + k * 0.25, 2.1, HIGH + 0.14, -SIDE, SIDE, color, 'metal');
    for (const z of [-0.95, 0.95])
      E.shape(ch, x + k * 0.27, 0.45, z, 0.08, 0.26, 0.26, k > 0 ? 0xfff6e0 : 0xfff6e0, 'ball', 'neon');
    hard.push({ x0: x, x1: x + k * 0.25, z0: -SIDE, z1: SIDE });
  }
  for (const q of [ch, ...leaves]) E.finishSet(q);
  const g = new THREE.Group();
  g.add(ch.group, leaves[0].group, leaves[1].group);
  g.visible = false;
  E.scene.add(g);
  const set = E.newSet('train');
  set.solid = hard.map((h) => {
    const c = { minX: 0, maxX: 0, minY: TRACK, maxY: PLATFORM + HIGH, minZ: 0, maxZ: 0, p: null };
    set.colliders.push(c);
    return { ...h, c };
  });
  set.deck = { minY: PLATFORM - 0.12, maxY: PLATFORM, p: null };
  set.top = { minY: PLATFORM + HIGH, maxY: PLATFORM + HIGH + 0.14, p: null };
  set.floors.push(set.deck, set.top);
  return { g, leaves: leaves.map((q) => q.group), set, face, open: 0, n: null, k: null, x: 0, v: 0, riders: [] };
}

// ---------- Getting on (pure) ----------
// Places to stand for a squad, in metres from the player along the train and from its middle across it. Nearest first, a step away from each other and from the player.
export const berth = (i) => [
  (i % 2 ? -1 : 1) * (1.25 + Math.floor(i / 2) * 1.05),
  (Math.floor(i / 2) % 2 ? -1 : 1) * 0.5 * (i % 4 < 2 ? 1 : -1),
];
// Keeps a place inside a train whose middle is x: it is 40 metres long, with a cab at both ends.
export const aboardX = (x, at) => Math.max(x - TRAIN / 2 + 1.4, Math.min(x + TRAIN / 2 - 1.4, at));
// The middle of the door nearest to a place.
export function doorway(x, at) {
  let best = 0,
    d = 1e9;
  for (let c = -1; c <= 1; c++)
    for (const o of DOORS) {
      const q = x + c * CAR + o,
        e = Math.abs(q - at);
      if (e < d) {
        d = e;
        best = q;
      }
    }
  return best;
}
const HOLD = 11; // seconds the doors wait for soldiers who are still coming

export class Subway {
  constructor(E) {
    this.E = E;
    this.held = 0;
    this.t = 0;
    this.sets = new Map();
    this.trains = [];
    this.slow = 0;
    this.speed = 0;
    this.inside = null;
    this.said = '';
  }
  // The line below or beside the player.
  line() {
    const z = this.E.player.z;
    for (const d of [0, -CELL, CELL]) {
      const L = lineAt(z + d);
      if (L && Math.abs(z - L.z) < 80) return L;
    }
    return null;
  }
  // Everything with floors and walls near a place, for game.js.
  near(x, z) {
    const L = [];
    if (!this.L || Math.abs(z - this.L.z) > 40) return L;
    for (const s of this.sets.values()) if (Math.abs(s.l.x - x) < CELL * 1.6) L.push(s);
    for (const t of this.trains) if (t.n !== null && Math.abs(t.x - x) < 60) L.push(t.set);
    return L;
  }
  build(k, ix, z) {
    const E = this.E,
      ch = E.newSet('sub:' + k + ',' + ix),
      x = ix * CELL;
    ch.l = { x, z, park: false, under: true, bs: [], theme: { name: 'Subway', kind: 'subway' } };
    ch.k = k;
    ch.ix = ix;
    if (mod(ix, 4) === 0) {
      const X = x;
      ch.n = (ix * CELL) / SPACING;
      station(E, ch, k, ch.n, z);
      tunnel(E, ch, X - 27, X - HALL, z);
      tunnel(E, ch, X + HALL, X + 27, z);
    } else tunnel(E, ch, x - 27, x + 27, z);
    track(E, ch, x - 27, x + 27, z);
    E.finishSet(ch);
    E.scene.add(ch.group);
    return ch;
  }
  drop(key) {
    const s = this.sets.get(key);
    for (const p of s.people || []) if (!p.dead) this.E.life.remove(p);
    this.E.dropSet(s);
    this.sets.delete(key);
  }
  sync() {
    const E = this.E,
      L = (this.L = this.line()),
      cx = Math.floor(E.player.x / CELL + 0.5),
      want = new Set();
    if (L) for (let i = cx - 2; i <= cx + 2; i++) want.add('sub:' + L.k + ',' + i);
    for (const key of [...this.sets.keys()]) if (!want.has(key)) this.drop(key);
    let made = 0;
    if (L)
      for (const i of [cx, cx + 1, cx - 1, cx + 2, cx - 2]) {
        const key = 'sub:' + L.k + ',' + i;
        if (!this.sets.has(key) && made++ < 2) this.sets.set(key, this.build(L.k, i, L.z));
      }
    if (L && !this.trains.length)
      for (const dir of [-1, 1])
        for (const m of [0, 1]) this.trains.push(Object.assign(buildTrain(E, dir < 0 ? 1 : -1, 0xd0702c), { dir, m }));
  }
  // Somebody who waits or rides. They keep their place and never walk.
  person(ch, x, y, z, yaw, act, h = 0) {
    const p = this.E.life.person({ kid: Math.random() < 0.06, formal: Math.random() < 0.3, six: 0.04 });
    Object.assign(p, { x, y, z, yaw, ch, still: true, state: 'act', act, until: 1e9, spot: h ? { h, used: p } : null });
    return p;
  }
  // The train somebody stands in, or null.
  trainOf(p) {
    if (!this.L || p.y < PLATFORM - 0.6 || p.y > PLATFORM + HIGH) return null;
    return (
      this.trains.find(
        (t) => t.n !== null && Math.abs(p.x - t.x) < TRAIN / 2 + 0.3 && Math.abs(p.z - this.L.z - t.dir * RAIL) < SIDE,
      ) || null
    );
  }
  // The soldiers who follow the player and are on the wrong side of the doors of train t.
  straggling(t) {
    const S = this.E.squad,
      pl = this.E.player,
      on = this.inside === t;
    return S.up.filter(
      (p) =>
        S.of(p).kind === 'follow' &&
        !p.tend &&
        (p.train === t) !== on &&
        Math.hypot(p.x - pl.x, p.z - pl.z) < 34 &&
        Math.abs(p.y - pl.y) < 7,
    );
  }
  // While somebody of ours is still in the doorway, the train waits: a soldier has a boot in the door.
  waits(dt) {
    const pl = this.E.player,
      S = this.E.squad;
    if (!this.L || !S?.up.length || pl.y > -3) return false;
    const t = this.trains.find(
      (t) =>
        t.n !== null &&
        t.open > 0.6 &&
        Math.abs(t.x - pl.x) < TRAIN / 2 + 8 &&
        (this.inside === t || (!this.inside && S.up.some((p) => p.train === t))),
    );
    if (!t) {
      this.held = 0;
      return false;
    }
    const at = trainAt(this.t, t.dir, t.n);
    if (at.dwell < DWELL - 1.6 || this.held > HOLD || !this.straggling(t).length) return false;
    if (!this.held) this.E.notify('Your soldiers are holding the doors');
    this.held += dt;
    return true;
  }
  // Where a soldier who follows the player has to go because of a train, or undefined when trains do not matter. null: stay.
  lead(p, i) {
    const pl = this.E.player,
      t = this.inside,
      mine = p.train;
    if ((!t && !mine) || !this.L) return undefined;
    const T = t || mine,
      z = this.L.z + T.dir * RAIL,
      edge = this.L.z + T.dir * 4.15,
      open = T.open > 0.75;
    if (t && mine === t) {
      const [a, b] = berth(i);
      return { x: aboardX(t.x, pl.x + a), z: z + b, y: p.y, board: true, loose: p.going ? 0.35 : 1.5 };
    }
    // In or out through a door: first in front of it, then straight on.
    if (!open)
      return mine
        ? null
        : t && Math.abs(t.v) < 0.1
          ? { x: doorway(t.x, p.x), z: edge, y: PLATFORM, trail: true }
          : null;
    const d = doorway(T.x, mine ? p.x : p.x * 0.5 + pl.x * 0.5),
      to = mine ? edge - T.dir * 0.8 : z,
      near = mine ? z : edge;
    if (Math.abs(p.x - d) < 0.55 && Math.abs(p.y - PLATFORM) < 0.5)
      return { x: d, z: to, y: PLATFORM, board: true, loose: 0.2 };
    return { x: d, z: near, y: PLATFORM, trail: !mine, board: !!mine, loose: 0.2 };
  }
  // The train has left without somebody: they made it into another car after all.
  board(p, i) {
    const t = this.inside,
      [a, b] = berth(i + 6),
      k = Math.sin(this.E.player.yaw) > 0 ? 1 : -1;
    Object.assign(p, {
      x: aboardX(t.x, this.E.player.x + k * Math.abs(a)),
      z: this.L.z + t.dir * RAIL + b,
      y: PLATFORM,
      vy: 0,
      train: t,
      path: null,
      crumb: -1,
      lost: 0,
      stuck: 0,
      re: 0,
    });
  }
  // Before the player moves, so that a train carries its passengers along.
  update(dt) {
    const E = this.E,
      pl = E.player;
    if (!this.waits(dt)) this.t += dt;
    this.sync();
    const L = this.L;
    this.inside = null;
    this.speed = 0;
    const S = E.squad;
    this.troops = S ? [...S.members, ...E.capture.captives] : [];
    for (const p of this.troops) p.train = this.trainOf(p);
    if (!L) {
      for (const t of this.trains) {
        t.g.visible = false;
        this.empty(t);
      }
      return;
    }
    for (const t of this.trains) {
      const near = trainNear(this.t, t.dir, pl.x),
        n = mod(near, 2) === t.m ? near : near + (trainAt(this.t, t.dir, near).x < pl.x ? 1 : -1),
        at = trainAt(this.t, t.dir, n),
        z = L.z + t.dir * RAIL,
        same = t.n === n && t.k === L.k,
        dx = same ? at.x - t.x : 0;
      if (!same) this.empty(t);
      const off = Math.abs(pl.z - z),
        along = Math.abs(pl.x - t.x) < TRAIN / 2 + 0.3,
        level = pl.y > PLATFORM - 0.4 && pl.y < PLATFORM + HIGH,
        ride = same && along && off < SIDE && level;
      Object.assign(t, { n, k: L.k, x: at.x, v: at.v, next: at.next });
      if (ride) {
        pl.x += dx;
        this.inside = t;
      }
      for (const p of t.riders) {
        p.x += dx;
        if (p.fx !== undefined) p.fx += dx;
      }
      // Soldiers, the wounded and prisoners ride along like everybody else, and so does a place they were told to hold.
      for (const p of this.troops)
        if (p.train === t) {
          if (!same) {
            p.train = null;
            continue;
          }
          p.x += dx;
          if (p.fx !== undefined) p.fx += dx;
          p.path = null;
        }
      if (dx)
        for (const o of E.squad?.orders || [])
          if (
            o.kind !== 'follow' &&
            !o.who &&
            o.y > PLATFORM - 0.6 &&
            o.y < PLATFORM + HIGH &&
            Math.abs(o.x - t.x) < TRAIN / 2 &&
            Math.abs(o.z - z) < SIDE
          )
            o.x += dx;
      const open = at.dwell > 0.6 && at.dwell < DWELL - 1.4 ? 1 : 0,
        was = t.open;
      t.open += Math.max(-dt * 1.6, Math.min(dt * 1.6, open - t.open));
      if (same && Math.abs(at.x - pl.x) < 45 && pl.y < -3) {
        if (!was && t.open) E.sound('note', 0.8);
        if (was === 1 && t.open < 1) E.sound('beep', 1.2);
      }
      t.g.position.set(at.x, PLATFORM, z);
      t.g.visible = pl.y < -1 || Math.abs(at.x - pl.x) < 60;
      t.leaves[0].position.x = -t.open * 0.92;
      t.leaves[1].position.x = t.open * 0.92;
      const shut = t.open < 0.7;
      for (const s of t.set.solid) {
        const c = s.c;
        c.minX = at.x + s.x0;
        c.maxX = at.x + s.x1;
        if (c.minX > c.maxX) [c.minX, c.maxX] = [c.maxX, c.minX];
        c.minZ = z + Math.min(s.z0, s.z1);
        c.maxZ = z + Math.max(s.z0, s.z1);
        c.minY = s.door && !shut ? 1e6 : TRACK;
      }
      for (const f of [t.set.deck, t.set.top]) {
        f.minX = at.x - TRAIN / 2;
        f.maxX = at.x + TRAIN / 2;
        f.minZ = z - SIDE;
        f.maxZ = z + SIDE;
      }
      // Nobody is left standing in a closing door, or in the way of a wall that slides past.
      if (along && level && shut && off > SIDE - 0.42 && off < SIDE + 0.36)
        pl.z = z + Math.sign(pl.z - z) * (off < SIDE ? SIDE - 0.42 : SIDE + 0.36);
      for (const p of this.troops) {
        const o = Math.abs(p.z - z);
        if (
          shut &&
          o > SIDE - 0.36 &&
          o < SIDE + 0.32 &&
          Math.abs(p.x - at.x) < TRAIN / 2 + 0.3 &&
          p.y > PLATFORM - 0.4 &&
          p.y < PLATFORM + HIGH
        )
          p.z = z + Math.sign(p.z - z) * (o < SIDE ? SIDE - 0.36 : SIDE + 0.32);
      }
      if (
        Math.abs(at.v) > 2 &&
        pl.y < PLATFORM - 0.4 &&
        pl.y > TRACK - 1 &&
        off < SIDE + 0.3 &&
        Math.abs(pl.x - at.x) < TRAIN / 2 + 0.6
      )
        E.pursuit.hurt(1000, 'train');
      if (Math.abs(at.x - pl.x) < 50)
        this.speed = Math.max(this.speed, Math.abs(at.v) / (1 + Math.abs(at.x - pl.x) / 60));
    }
    // Passengers arrive while nobody is looking.
    if ((this.slow -= dt) <= 0) {
      this.slow = 1;
      const deep = pl.y < -3;
      for (const t of this.trains) {
        t.riders = t.riders.filter((p) => !p.dead);
        if (t.riders.length < 5 && Math.abs(t.x - pl.x) < 90 && (!deep || Math.abs(t.x - pl.x) > 32))
          for (let i = t.riders.length; i < 7; i++) {
            const seat = i % 2,
              k = Math.random() < 0.5 ? 1 : -1,
              c = Math.floor(Math.random() * 3) - 1;
            t.riders.push(
              this.person(
                t.set,
                t.x +
                  c * CAR +
                  (seat ? (Math.random() - 0.5) * 4 : DOORS[i % 4 > 1 ? 1 : 0] + (Math.random() - 0.5) * 1.2),
                PLATFORM,
                L.z + t.dir * RAIL + (seat ? k * 1.0 : k * 0.35),
                seat ? (k > 0 ? Math.PI : 0) : Math.random() * 6,
                seat ? 'phoneSit' : 'phone',
                seat ? 0.48 : 0,
              ),
            );
          }
      }
      for (const s of this.sets.values())
        if (s.n !== undefined) {
          s.people = (s.people || []).filter((p) => !p.dead);
          if (!s.people.length && Math.abs(s.l.x - pl.x) < 90)
            for (let i = 0; i < 8; i++) {
              const q = Math.random() < 0.5 ? 1 : -1;
              s.people.push(
                this.person(
                  s,
                  s.l.x + (i % 2 ? 1 : -1) * (10.8 + Math.random() * 5.5),
                  PLATFORM,
                  s.l.z + q * (2.2 + Math.random() * 1.2),
                  q > 0 ? 0 : Math.PI,
                  i % 3 ? 'phone' : 'idle',
                ),
              );
            }
        }
    }
    this.announce();
  }
  empty(t) {
    for (const p of t.riders) if (!p.dead) this.E.life.remove(p);
    t.riders = [];
    t.n = null;
  }
  announce() {
    const t = this.inside;
    if (!t) {
      this.said = '';
      return;
    }
    const moving = Math.abs(t.v) > 1,
      key = (moving ? 'next ' : 'at ') + t.next;
    if (key === this.said) return;
    this.said = key;
    this.E.notify((moving ? 'Next stop: ' : 'This is ') + stationName(t.k, t.next));
  }
  // What the map panel says while the player is down here.
  place() {
    const L = this.L,
      pl = this.E.player;
    if (!L || pl.y > -2) return null;
    const n = Math.round(pl.x / SPACING),
      at = Math.abs(pl.x - n * SPACING) < HALL;
    return { name: this.inside ? 'Subway train' : at ? stationName(L.k, n) : 'Subway tunnel', line: lineName(L.k) };
  }
  reset() {
    for (const key of [...this.sets.keys()]) this.drop(key);
    for (const t of this.trains) {
      this.empty(t);
      t.g.visible = false;
    }
    this.L = null;
  }
}
export { stationBlock, subwayLine };
