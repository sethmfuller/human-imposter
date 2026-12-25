// Streets and what stands along them: lamps, signals, benches, shelters, parked cars.
import * as THREE from '../vendor/three/three.module.min.js';
import { poster } from './posters.js';
import { steaming } from './air.js';
import { VEHICLES } from '../vehicles/models.js';
import { inEstate } from './estate.js';
import { ringAt, street } from './ground.js';
import { HALF as BROAD } from './avenue.js';
import { HOLE } from './subway.js';
import { CELL, HALF, LOT, coord, hash, pick, rand, range } from '../core/basics.js';
import { WIDE as RAMP_WIDE, onRamp } from './freeway.js';
import { CARMATS } from '../core/materials.js';
import { aabb, addLight, box, floor, part, shape, sign } from './parts.js';
import { tree } from './parks.js';
import { state } from '../core/state.js';

// The half of the street outside the embassy's wall. Nothing may reach inside it: the ground there lies lower than the city.
export function wallRoad(ch, l) {
  const D = HALF - LOT / 2,
    W = HALF - 9;
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    if (inEstate(l.ix + a, l.iz + b)) continue; // Pavements and kerbs stop at the corner, where the other street crosses.
    const end = (s) => (inEstate(l.ix + (a ? 0 : s), l.iz + (a ? s : 0)) ? HALF : HALF - D),
      t0 = -end(-1),
      t1 = end(1),
      strip = (from, to, y, h, c, m, u = -HALF, v = HALF) => {
        const mid = (from + to) / 2,
          k = (u + v) / 2;
        box(
          ch,
          l.x + (a ? a * mid : k),
          y,
          l.z + (b ? b * mid : k),
          a ? to - from : v - u,
          h,
          b ? to - from : v - u,
          c,
          null,
          m,
        );
      };
    strip(W - 0.6, HALF, -0.012, 0.02, 0x74767a, 'road');
    strip(W - 0.6, HALF - D, 0.075, 0.15, 0xbdb8ae, 'pave', t0, t1);
    strip(HALF - D - 0.19, HALF - D, 0.155, 0.16, 0xe7d6bf, 'concrete', t0, t1);
    ch.floors.push({
      ...aabb(
        l.x + (a ? (a * (W + HALF - D)) / 2 : (t0 + t1) / 2),
        0.075,
        l.z + (b ? (b * (W + HALF - D)) / 2 : (t0 + t1) / 2),
        a ? HALF - D - W + 0.6 : t1 - t0,
        0.15,
        b ? HALF - D - W + 0.6 : t1 - t0,
      ),
      p: null,
    });
    for (let t = -17; t <= 17; t += 7)
      box(
        ch,
        l.x + (a ? a * HALF : t),
        0.012,
        l.z + (b ? b * HALF : t),
        a ? 0.13 : 3.8,
        0.014,
        a ? 3.8 : 0.13,
        0xe9bb71,
        null,
        'marking',
      );
    for (let t = -22.5; t <= 22.5; t += 4.5)
      box(
        ch,
        l.x + (a ? a * (HALF - 4.65) : t),
        0.019,
        l.z + (b ? b * (HALF - 4.65) : t),
        a ? 0.1 : 3.8,
        0.013,
        a ? 3.8 : 0.1,
        0xcdd3c5,
        null,
        'marking',
      );
  }
}
export function road(ch, l) {
  let x = l.x,
    z = l.z,
    r = ch.r,
    dc = ch.detail;
  const S = l.sides || {};
  // A subway square has an opening for the stairs: everything flat is laid around it. pieces(size) gives [x, z, width, depth].
  const H = l.station && dc ? HOLE : null,
    pieces = (s) => {
      const h = s / 2;
      return H
        ? [
            [x, z + (H.z0 - h) / 2, s, H.z0 + h],
            [x, z + (H.z1 + h) / 2, s, h - H.z1],
            [x + (H.x0 - h) / 2, z + (H.z0 + H.z1) / 2, H.x0 + h, H.z1 - H.z0],
            [x + (H.x1 + h) / 2, z + (H.z0 + H.z1) / 2, h - H.x1, H.z1 - H.z0],
          ]
        : [[x, z, s, s]];
    };
  for (const [a, b, w, d] of pieces(CELL)) shape(ch, a, -0.008, b, w, 0.01, d, 0x74767a, 'tile', 'road');
  // Each block shares the outer strips of continuous streets with its neighbors.
  // Where a boulevard cuts across, avenue.js lays the pavement.
  if (!l.cut && !H) {
    for (const s of [-1, 1]) {
      box(ch, x + s * (LOT / 2 - 0.15), 0.0625, z, 0.3, 0.155, LOT, 0xbeb8a7, null, 'concrete');
      box(ch, x, 0.0625, z + s * (LOT / 2 - 0.15), LOT, 0.155, 0.3, 0xbeb8a7, null, 'concrete');
    }
    ch.floors.push({ ...aabb(x, 0.065, z, LOT, 0.15, LOT), p: null });
  } else if (!l.cut)
    for (const [a, b, w, d] of pieces(LOT)) {
      box(ch, a, 0.05, b, w, 0.13, d, 0xbeb8a7, null, 'concrete');
      floor(ch, a, 0.065, b, w, 0.15, d, 0xd5c9b0, 'concrete');
    }
  if (!l.cut) for (const [a, b, w, d] of pieces(LOT - 0.3)) shape(ch, a, 0.146, b, w, 1, d, 0xbdb8ae, 'tile', 'pave');
  for (const s of [-1, 1]) {
    const u = !S[s > 0 ? 'e' : 'w'],
      v = !S[s > 0 ? 's' : 'n'];
    if (u && !l.cut) box(ch, x + s * (LOT / 2 - 0.1), 0.155, z, 0.19, 0.16, LOT, 0xe7d6bf, null, 'concrete');
    if (v && !l.cut) box(ch, x, 0.156, z + s * (LOT / 2 - 0.1), LOT, 0.16, 0.19, 0xe7d6bf, null, 'concrete');
    // road lanes and faded dashed yellow centerline
    for (let t = -17; t <= 17; t += 7) {
      if (u) box(ch, x + s * HALF, 0.012, z + t, 0.13, 0.014, 3.8, 0xe9bb71, null, 'marking');
      if (v) box(ch, x + t, 0.014, z + s * HALF, 3.8, 0.015, 0.13, 0xe9bb71, null, 'marking');
    }
    for (let t = -18; t <= 18; t += 4.5) {
      if (u) box(ch, x + s * (HALF - 4.65), 0.019, z + t, 0.1, 0.013, 3.8, 0xcdd3c5, null, 'marking');
      if (v) box(ch, x + t, 0.02, z + s * (HALF - 4.65), 3.8, 0.013, 0.1, 0xcdd3c5, null, 'marking');
    }
  }
  // zebra crossings span each block's half of the intersection, with ramps at curb.
  for (let sx of [-1, 1])
    for (let sz of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        if (!S[sx > 0 ? 'e' : 'w'])
          box(
            ch,
            x + sx * (HALF - 1.1 - k * 1.25),
            0.022,
            z + sz * (HALF - 7.6),
            0.66,
            0.014,
            3.0,
            0xe8dfca,
            null,
            'marking',
          );
        if (!S[sz > 0 ? 's' : 'n'])
          box(
            ch,
            x + sx * (HALF - 7.6),
            0.023,
            z + sz * (HALF - 1.1 - k * 1.25),
            3.0,
            0.014,
            0.66,
            0xe8dfca,
            null,
            'marking',
          );
      }
      if (dc && sx * sz !== l.cut) {
        box(ch, x + sx * 19.8, 0.15, z + sz * 18.5, 1.4, 0.05, 1.7, 0xc7a85a, null, 'concrete');
      }
    }
  if (dc) {
    for (let i = 0; i < 4; i++) {
      let px = x + pick(r, [-23, 23]),
        pz = z + range(r, -16, 16);
      if (S[px > x ? 'e' : 'w']) continue;
      if (steaming(px, pz)) (ch.vents ||= []).push({ x: px, y: 0.05, z: pz });
      shape(ch, px, 0.024, pz, 0.88, 0.045, 0.88, 0x525c5d, 'cyl', 'metal');
      shape(ch, px, 0.049, pz, 0.7, 0.013, 0.7, 0x747c76, 'cyl', 'metal');
      for (let j = 0; j < 3; j++) box(ch, px + (j - 1) * 0.19, 0.059, pz, 0.06, 0.013, 0.47, 0x465251, null, 'metal');
    }
  }
}
export function planter(ch, x, z, w = 3, d = 1.1, angle = 0, flower = false) {
  let p = part(ch, 'Planter', x, 0.38, z, w, 0.6, d, 0xb9ad95, { kind: 'prop' });
  box(ch, x, 0.3, z, w, 0.35, d, 0xb9ad95, p, 'concrete');
  box(ch, x, 0.52, z, w + 0.12, 0.12, d + 0.12, 0xd3c3a3, p, 'concrete');
  box(ch, x, 0.58, z, w - 0.14, 0.05, d - 0.14, 0x675640, p, 'wood');
  for (let i = 0; i < Math.floor(w / 0.7); i++) {
    let a = x - w / 2 + 0.42 + i * 0.74;
    shape(ch, a, 0.83, z, 1.1, 0.95, 1.1, pick(ch.r, [0x64883f, 0x4a7038, 0x809a4c]), 'sphere', 'leaf', p);
    if (flower)
      for (let j = 0; j < 3; j++)
        shape(
          ch,
          a + range(ch.r, -0.27, 0.27),
          1.11,
          z + range(ch.r, -0.28, 0.28),
          0.19,
          0.17,
          0.19,
          pick(ch.r, [0xe6a050, 0xdc826f, 0xefe5bc]),
          'ball',
          'plain',
          p,
        );
  }
}
export function lamp(ch, x, z, angle = 0) {
  let p = part(ch, 'Street light', x, 2.4, z, 0.24, 4.8, 0.24, 0x3e5356, { kind: 'prop' });
  let dx = Math.cos(angle),
    dz = Math.sin(angle);
  shape(ch, x, 0.38, z, 0.43, 0.56, 0.43, 0x657271, 'cyl', 'metal', p);
  shape(ch, x, 2.51, z, 0.13, 4.45, 0.13, 0x3d4b50, 'cyl', 'metal', p);
  shape(ch, x + dx * 0.48, 4.6, z + dz * 0.48, 1.2, 0.14, 0.11, 0x46595c, 'box', 'metal', p, 0, -angle);
  box(ch, x + dx * 1.03, 4.55, z + dz * 1.03, 0.59, 0.2, 0.38, 0x536267, p, 'metal');
  box(ch, x + dx * 1.03, 4.43, z + dz * 1.03, 0.44, 0.06, 0.29, 0xffe1ae, p, 'glow');
  shape(ch, x + dx * 1.6, 0.242, z + dz * 1.6, 9, 1, 9, 0xffc98a, 'plane', 'lightpool', p);
  addLight(ch, x + dx * 1.03, 4.2, z + dz * 1.03);
  ch.lights.at(-1).p = p;
}
const r2 = (x, z) => rand(hash(Math.round(x * 8), Math.round(z * 8), 555));
export function outdoorSpot(x, z, yaw, act, h = 0, front = 0, p = null, o = {}) {
  return {
    x,
    y: 0.16,
    z,
    ax: x + Math.sin(yaw) * front,
    az: z + Math.cos(yaw) * front,
    yaw,
    act,
    h,
    p,
    staff: false,
    f: 0,
    b: null,
    used: null,
    ...o,
  };
}
export function bench(ch, x, z, rotation = 0) {
  let p = part(ch, 'Bench', x, 0.67, z, 2.3, 1.0, 0.85, 0xa17c58, { kind: 'prop' });
  const at = (u, v, w, sx, sy, sz, c, m = 'wood') => {
    const co = Math.cos(rotation),
      si = Math.sin(rotation);
    shape(ch, x + u * co + w * si, v, z - u * si + w * co, sx, sy, sz, c, 'box', m, p, 0, rotation);
  };
  for (let i = 0; i < 4; i++) at(0, 0.57, -0.25 + i * 0.17, 2.25, 0.085, 0.14, 0xb58a61);
  for (let i = 0; i < 3; i++) at(0, 0.75 + i * 0.14, -0.36, 2.25, 0.1, 0.08, 0xb68b62);
  for (const u of [-0.5, 0.5])
    ch.spots.push(
      outdoorSpot(
        x + u * Math.cos(rotation),
        z - u * Math.sin(rotation),
        rotation,
        pick(r2(x, z), ['read', 'phoneSit', 'chatSit', 'eat']),
        0.6,
        0.8,
        p,
      ),
    );
  for (let u of [-0.8, 0.8]) {
    at(u, 0.33, 0, 0.12, 0.6, 0.64, 0x4a5859, 'metal');
    at(u, 0.79, -0.32, 0.1, 0.74, 0.1, 0x4a5859, 'metal');
    at(u, 0.81, 0.05, 0.1, 0.075, 0.6, 0x4a5859, 'metal');
  }
}
export function bin(ch, x, z) {
  let p = part(ch, 'Litter bin', x, 0.64, z, 0.58, 0.94, 0.58, 0x385d54, { kind: 'prop' });
  shape(ch, x, 0.66, z, 0.55, 0.92, 0.55, 0x50766b, 'cyl', 'metal', p);
  shape(ch, x, 1.14, z, 0.62, 0.08, 0.62, 0x384f4e, 'cyl', 'metal', p);
  shape(ch, x, 1.19, z, 0.35, 0.022, 0.35, 0x233433, 'cyl', 'plain', p);
  for (let i = 0; i < 8; i++) {
    let a = (i * Math.PI) / 4;
    shape(
      ch,
      x + Math.cos(a) * 0.276,
      0.65,
      z + Math.sin(a) * 0.276,
      0.047,
      0.76,
      0.045,
      0x345e53,
      'box',
      'metal',
      p,
      0,
      -a,
    );
  }
}
function hydrant(ch, x, z) {
  let p = part(ch, 'Hydrant', x, 0.58, z, 0.47, 0.85, 0.47, 0xba5a48, { kind: 'prop' });
  shape(ch, x, 0.6, z, 0.29, 0.75, 0.29, 0xb65a4b, 'cyl', 'metal', p);
  shape(ch, x, 1.0, z, 0.4, 0.18, 0.4, 0xc87554, 'ball', 'metal', p);
  for (let s of [-1, 1])
    shape(ch, x + s * 0.2, 0.67, z, 0.24, 0.26, 0.26, 0xa74b3e, 'cyl', 'metal', p, 0, 0, Math.PI / 2);
}
// Where the lamp hangs that lights the crossing, out on the arm of the signal.
const mast = (x, z, sx, sz) => (sx * sz > 0 ? [x, 5.35, z + sz * 2.9] : [x + sx * 2.9, 5.35, z]);
// One mast-arm signal per corner; life.js lights the lenses. `face` is the direction the lenses point.
export function traffic(ch, x, z, sx, sz) {
  const face = sx < 0 ? (sz > 0 ? 0 : -Math.PI / 2) : sz < 0 ? Math.PI : Math.PI / 2,
    axis = Math.abs(Math.sin(face)) < 0.5 ? 'z' : 'x',
    p = part(ch, 'Traffic signal', x, 2.9, z, 0.3, 5.8, 0.3, 0x3e5053, { kind: 'prop' });
  const ax = axis === 'z' ? sx : 0,
    az = axis === 'z' ? 0 : sz,
    hx = x + ax * 4.5,
    hz = z + az * 4.5;
  shape(ch, x, 2.95, z, 0.17, 5.8, 0.17, 0x3b4144, 'cyl', 'metal', p);
  shape(ch, x, 0.28, z, 0.34, 0.4, 0.34, 0x3b4144, 'cyl', 'metal', p);
  {
    const [a, y, b] = mast(x, z, sx, sz);
    box(ch, a, y + 0.19, b, ax ? 0.62 : 0.34, 0.13, az ? 0.62 : 0.34, 0x3b4144, p, 'metal');
    box(ch, a, y + 0.11, b, ax ? 0.5 : 0.24, 0.05, az ? 0.5 : 0.24, 0xffe1ae, p, 'glow');
    addLight(ch, a, y, b);
    Object.assign(ch.lights.at(-1), { p, dim: true });
  }
  box(ch, x + ax * 2.3, 5.65, z + az * 2.3, ax ? 4.7 : 0.11, 0.11, az ? 4.7 : 0.11, 0x3b4144, p, 'metal');
  for (const [a, b, y] of [
    [hx, hz, 5.2],
    [x + Math.sin(face) * 0.18, z + Math.cos(face) * 0.18, 3.0],
  ]) {
    box(ch, a, y, b, axis === 'z' ? 0.36 : 0.22, 1.0, axis === 'z' ? 0.22 : 0.36, 0x16191a, p, 'plain');
    ch.signals.push({ x: a + Math.sin(face) * 0.125, y, z: b + Math.cos(face) * 0.125, face, axis, p });
  }
}
export function car(ch, x, z, color, angle = 0, type = 'sedan') {
  const V = VEHICLES[type],
    side = Math.abs(Math.sin(angle)) > 0.5,
    w = side ? V.L : V.W,
    d = side ? V.W : V.L,
    p = part(ch, 'Parked ' + (type === 'suv' ? 'SUV' : type), x, V.H / 2, z, w, V.H, d, color, { kind: 'vehicle' });
  p.angle = angle;
  p.carColor = color;
  p.carType = type;
  ch.cars.push(p);
  for (const [k, m] of CARMATS)
    shape(ch, x, 0.02, z, 1, 1, 1, k === 'paint' ? color : 0xffffff, 'v_' + type + '_' + k, m, p, 0, angle);
}
const CARCOLORS = [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a, 0x3f6f8c, 0x6b2230];
// Whether a building or a yard stands within m metres of a place.
const onLane = (l, x, z, m) => {
  if (!l.ramp) return false;
  const r = onRamp((x - l.ramp.x) * l.ramp.sx, (z - l.ramp.z) * l.ramp.sz);
  return !!r && r.d < RAMP_WIDE + m;
};
export const built = (l, x, z, m = 0.6) =>
  onLane(l, x, z, m) ||
  l.bs.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m) ||
  !!l.yards?.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) ||
  (!!l.cut && Math.abs(l.cut > 0 ? x - l.x - z + l.z : x - l.x + z - l.z) * Math.SQRT1_2 < BROAD + m);
export function streetProps(ch, l) {
  const { x, z, theme } = l,
    r = ch.r,
    S = l.sides || {},
    lit = (sx, sz) => sx * sz !== l.cut && !l.inner?.(sx > 0 ? 0 : -1, sz > 0 ? 0 : -1);
  // Blocks further away have no lamp posts, but their streets are lit all the same.
  if (!ch.detail) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        addLight(ch, x + sx * 18.97, 4.2, z + sz * 7.8);
        if (!lit(sx, sz)) continue;
        addLight(ch, ...mast(x + sx * 20.6, z + sz * 20.6, sx, sz));
        ch.lights.at(-1).dim = true;
      }
    return;
  }
  const q = rand(hash(l.ix, l.iz, 1234)),
    home = theme.kind === 'garden',
    ind = theme.kind === 'industrial';
  const types = ind
    ? ['van', 'pickup', 'truck', 'sedan']
    : home
      ? ['suv', 'hatch', 'sedan', 'pickup']
      : ['sedan', 'hatch', 'suv', 'sedan', 'taxi', 'van'];
  const parked = (px, pz, a) => {
    if (onLane(l, px, pz, 2.6)) return;
    const t = pick(q, types);
    car(
      ch,
      px,
      pz,
      t === 'taxi'
        ? 0xe0a81e
        : t === 'van' || t === 'truck'
          ? pick(q, [0xf0f0ec, 0xc9ccce, 0x27405c])
          : pick(q, CARCOLORS),
      a + (q() < 0.5 ? 0 : Math.PI),
      t,
    );
  };
  for (let sx of [-1, 1])
    for (let sz of [-1, 1]) {
      let tx = x + sx * 19.2,
        tz = z + sz * 14.6;
      if (!l.park && !built(l, tx, tz, 0.2) && !onLane(l, tx, tz, 1.6)) {
        tree(ch, tx, tz, range(r, 0.72, 1.13), home ? (r() < 0.5 ? 'autumn' : 'broad') : r() < 0.13 ? 'pine' : 'broad');
        box(ch, tx, 0.15, tz, 1.7, 0.04, 1.7, 0x5d4a38, null, 'concrete');
      }
      if (!built(l, x + sx * 20, z + sz * 7.8, 0.3))
        lamp(
          ch,
          x + sx * 20.0,
          z + sz * 7.8,
          (sx > 0 ? 0 : Math.PI) + (S[sx > 0 ? 'e' : 'w'] && S[sx > 0 ? 'e' : 'w'].kind === 'alley' ? Math.PI : 0),
        );
      // A signal stands at the corner for whoever comes towards it, if there is a street to come from.
      if (
        sx < 0
          ? sz > 0
            ? street('z', l.ix - 1, l.iz + 1)
            : street('x', l.iz - 1, l.ix - 1)
          : sz < 0
            ? street('z', l.ix, l.iz - 1)
            : street('x', l.iz, l.ix + 1)
      )
        if (!ringAt(l.ix + (sx > 0 ? 1 : 0), l.iz + (sz > 0 ? 1 : 0))) {
          const off = sx * sz === l.cut ? 8.6 : 0,
            a = x + sx * (20.6 - (sx * sz > 0 ? off : 0)),
            b = z + sz * (20.6 - (sx * sz < 0 ? off : 0));
          if (!built(l, a, b, 0.3)) traffic(ch, a, b, sx, sz);
        }
    }
  // Kerbside parking on all four sides, clear of the crossings.
  for (const s of [-1, 1]) {
    if (!S[s > 0 ? 'e' : 'w'])
      for (const t of [-10.5, -3.6, 3.3, 10.2]) if (q() < 0.52) parked(x + s * 22.25, z + t, 0);
    if (!S[s > 0 ? 's' : 'n'])
      for (const t of [-9.8, -2.6, 4.6, 11]) if (q() < 0.45) parked(x + t, z + s * 22.25, Math.PI / 2);
  }
  if (!l.park) {
    const on = (a, b, make, m) => {
      if (!built(l, a, b, m)) make(ch, a, b);
    };
    on(x + 19.6, z + 11.4, bin);
    on(x - 20.2, z + 11.3, hydrant);
    if (!l.civic) on(x - 13, z - 19.9, bin);
    on(x - 19.9, z + 3.5, (c, a, b) => bench(c, a, b, Math.PI / 2), 1);
    if (!home) on(x + 19.9, z - 3.2, (c, a, b) => bench(c, a, b, -Math.PI / 2), 1);
    const f = [
      () => {
        if (!S.s) shelter(ch, x + q() * 4 - 2, z + 20.0);
      },
      () => on(x + 9, z + 19.4, (c, a, b) => cart(c, a, b, q), 1),
      () => on(x - 9, z + 19.6, (c, a, b) => bikeRack(c, a, b, q), 1.2),
      () => on(x + 13.5, z + 19.9, postbox),
      () => on(x - 15.5, z + 19.9, news, 0.8),
      () => on(x + 20, z + 1, phone),
    ];
    f.forEach((h, i) => {
      if (q() < (home ? [0.2, 0.1, 0.5, 0.7, 0.2, 0] : [0.55, 0.5, 0.6, 0.6, 0.6, 0.3])[i]) h();
    });
    for (const s of [-1, 1])
      if (!S[s > 0 ? 'e' : 'w'])
        for (let i = 0; i < 4; i++)
          if (!onLane(l, x + s * 20.75, z - 12 + i * 7.2, 0.6)) meter(ch, x + s * 20.75, z - 12 + i * 7.2);
    if (!home && !l.civic && !l.ramp)
      for (let i = 0; i < 2; i++) {
        const a = x + (q() - 0.5) * 4;
        if (!built(l, a + (i ? 6.5 : -6.5), z - 18.6, 1)) dumpster(ch, a, z - 18.6, i, q);
      }
    if (ind && !built(l, x + 16, z - 19.6, 1.2)) for (let i = 0; i < 3; i++) cone(ch, x + 15 + i * 1.1, z - 19.6);
  }
}
const cyl = (ch, p, x, y, z, a, h, c, m = 'metal') => shape(ch, x, y, z, a, h, a, c, 'cyl', m, p);
function shelter(ch, x, z) {
  const p = part(ch, 'Bus shelter', x, 1.3, z - 0.6, 3.8, 2.6, 0.2, 0x33383b, { kind: 'prop' });
  p.window = true;
  for (const k of [-1.85, 1.85])
    for (const a of [-0.6, 0.5]) box(ch, x + k, 1.3, z + a, 0.08, 2.3, 0.08, 0x2b2f32, p, 'metal');
  box(ch, x, 2.5, z - 0.05, 4.1, 0.1, 1.6, 0x2b2f32, p, 'metal');
  box(ch, x, 1.35, z - 0.62, 3.6, 1.9, 0.03, 0xdff2f4, p, 'glass');
  shape(
    ch,
    x - 1.85,
    1.35,
    z - 0.1,
    1.12,
    1.68,
    1,
    poster(hash(coord(x) * 7, coord(z) * 5, 813) % 12),
    'pane',
    'posterlit',
    p,
    0,
    -Math.PI / 2,
  );
  box(ch, x + 0.3, 0.62, z - 0.35, 2.4, 0.06, 0.4, 0x9b7550, p, 'wood');
  for (const k of [-0.6, 0.3, 1.2]) ch.spots.push(outdoorSpot(x + k, z - 0.3, 0, 'wait', 0.62, 0.8, p));
  for (const k of [-0.9, 1.4]) ch.spots.push(outdoorSpot(x + k, z + 0.55, 0, 'phone', 0, 0, p));
  sign(ch, 'BUS · 14', x + 2.35, 2.5, z + 0.5, 0.8, 0.34, '#1d4f8c', '#ffffff');
  box(ch, x + 2.35, 1.35, z + 0.48, 0.06, 2.4, 0.06, 0x8c9194, p, 'metal');
}
export function cart(ch, x, z, q) {
  const c = pick(q, [0xc8402c, 0x2f7a6a, 0xd9952a]),
    p = part(ch, 'Food cart', x, 1, z, 2.0, 2.0, 1.0, c, { kind: 'prop' });
  box(ch, x, 0.75, z, 2.0, 0.85, 0.95, c, p, 'plain');
  box(ch, x, 1.2, z, 2.1, 0.05, 1.05, 0xc9cdcf, p, 'chrome');
  for (const k of [-0.7, 0.7]) {
    shape(ch, x + k, 0.32, z + 0.42, 0.5, 0.08, 0.5, 0x17191b, 'cyl', 'rubber', p, Math.PI / 2);
    cyl(ch, p, x + k, 1.75, z, 0.04, 1.1, 0xc9cdcf, 'chrome');
  }
  for (let i = 0; i < 8; i++)
    box(ch, x - 1.14 + i * 0.325, 2.35, z, 0.325, 0.07, 1.7, i % 2 ? 0xf6f1e4 : c, p, 'fabric');
  for (let i = 0; i < 6; i++)
    shape(
      ch,
      x - 0.6 + i * 0.22,
      1.28,
      z + 0.1,
      0.09,
      0.09,
      0.24,
      pick(q, [0xc98a45, 0xb0502c, 0xe0c070]),
      'ball',
      'plain',
      p,
    );
  ch.spots.push(
    outdoorSpot(x, z - 0.85, 0, 'serve', 0, 0, p, { staff: true, role: 'Street food vendor' }),
    outdoorSpot(x - 0.3, z + 0.95, Math.PI, 'order', 0, 0, p),
    outdoorSpot(x + 1.6, z + 0.5, -1.2, 'eatStand', 0, 0, p),
  );
}
function bikeRack(ch, x, z, q) {
  const p = part(ch, 'Bike rack', x, 0.55, z, 3, 1.1, 1.7, 0x8c9194, { kind: 'prop' });
  for (let i = 0; i < 4; i++) {
    const a = x - 1.1 + i * 0.75;
    box(ch, a + 0.3, 0.55, z, 0.05, 0.8, 0.05, 0x8c9194, p, 'chrome');
    if (q() < 0.75) {
      const c = pick(q, [0xb0302a, 0x2a6aa0, 0x2f3336, 0x5a8a4a]),
        id = ch.key + ':' + i,
        gone = state.bikes.taken.has(id),
        e = [
          shape(ch, a, 0.155, z, 1, 1, 1, c, 'bike_paint', 'plain', p),
          shape(ch, a, 0.155, z, 1, 1, 1, 0xffffff, 'bike_trim', 'vtrim', p),
        ];
      for (const k of e) k.off = gone;
      (ch.bikes ||= []).push({ id, p, x: a, z, yaw: 0, color: new THREE.Color(c), e, gone });
    }
  }
}
function postbox(ch, x, z) {
  const p = part(ch, 'Post box', x, 0.8, z, 0.55, 1.3, 0.5, 0x2a4f8c, { kind: 'prop' });
  box(ch, x, 0.72, z, 0.54, 0.95, 0.48, 0x24508c, p, 'plain');
  shape(ch, x, 1.19, z, 0.48, 0.54, 0.48, 0x24508c, 'cyl', 'plain', p, 0, 0, Math.PI / 2);
  box(ch, x, 1.12, z + 0.245, 0.36, 0.05, 0.02, 0x101418, p, 'plain');
}
function news(ch, x, z) {
  const p = part(ch, 'News stand', x, 0.7, z, 1.6, 1.1, 0.5, 0xb03a2a, { kind: 'prop' });
  [0xb8402c, 0xe0a82c, 0x2f6a9c].forEach((c, i) => {
    box(ch, x - 0.52 + i * 0.52, 0.62, z, 0.46, 0.92, 0.42, c, p, 'plain');
    box(ch, x - 0.52 + i * 0.52, 0.8, z + 0.215, 0.36, 0.36, 0.01, 0xe9e6da, p, 'plain');
  });
  ch.spots.push(outdoorSpot(x, z + 0.9, Math.PI, 'browse', 0, 0, p));
}
function phone(ch, x, z) {
  const p = part(ch, 'Phone booth', x, 1.25, z, 0.95, 2.3, 0.95, 0xa8261f, { kind: 'prop' });
  for (const a of [-0.44, 0.44])
    for (const b of [-0.44, 0.44]) box(ch, x + a, 1.25, z + b, 0.09, 2.2, 0.09, 0xa8261f, p, 'plain');
  box(ch, x, 2.42, z, 1.02, 0.22, 1.02, 0xa8261f, p, 'plain');
  for (const a of [-0.45, 0.45]) box(ch, x + a, 1.3, z, 0.02, 1.8, 0.8, 0xffffff, p, 'glass');
}
function meter(ch, x, z) {
  const p = part(ch, 'Parking meter', x, 0.75, z, 0.16, 1.3, 0.16, 0x55595c, { kind: 'prop' });
  cyl(ch, p, x, 0.6, z, 0.05, 1.0, 0x55595c);
  box(ch, x, 1.22, z, 0.15, 0.28, 0.11, 0x3a3f42, p, 'metal');
}
function dumpster(ch, x, z, i, q) {
  x += i ? 6.5 : -6.5;
  const p = part(ch, 'Dumpster', x, 0.75, z, 1.9, 1.2, 1.1, 0x2f5b46, { kind: 'prop' });
  box(ch, x, 0.72, z, 1.9, 1.0, 1.1, 0x2f5b46, p, 'metal');
  box(ch, x, 1.27, z, 1.95, 0.07, 1.15, 0x1d2022, p, 'plain');
  for (let k = 0; k < 3; k++)
    shape(ch, x + 1.3 + k * 0.3, 0.4, z + (q() - 0.5) * 0.6, 0.5, 0.5, 0.5, 0x1b1d20, 'ball', 'plain', p);
}
function cone(ch, x, z) {
  const p = part(ch, 'Traffic cone', x, 0.45, z, 0.35, 0.6, 0.35, 0xe86a1c, { kind: 'prop' });
  shape(ch, x, 0.44, z, 0.3, 0.6, 0.3, 0xe86a1c, 'cone', 'plain', p);
  shape(ch, x, 0.46, z, 0.2, 0.1, 0.2, 0xf6f3ea, 'cyl', 'plain', p);
  box(ch, x, 0.17, z, 0.36, 0.04, 0.36, 0x1d2022, p, 'rubber');
}
