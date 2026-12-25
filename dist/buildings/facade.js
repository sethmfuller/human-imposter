// Houses: façades, floors, stairs, roofs, near and far.
import * as THREE from '../vendor/three/three.module.min.js';
import { USES, dressExterior } from './purposes.js';
import { E } from '../core/basics.js';
import { box, collider, floor, object, part, shape, sign, slab } from '../world/parts.js';
import { shrub } from '../world/parks.js';
import { outdoorSpot, planter } from '../world/street.js';
import { hangDoor, hangShutter } from './doors.js';

// Stone houses have their mouldings cut from the wall's own stone, a little paler; dark paint would hide the carving.
export function carved(wall, trim) {
  const a = new THREE.Color(wall),
    b = new THREE.Color(trim),
    y = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return y(b) > y(a) * 0.8 ? trim : a.lerp(new THREE.Color(0xf2ecdc), 0.45).getHex();
}
export const GF = 4.35;
export const FH = 3.4;
export const segmentsOf = (len, style) => Math.max(3, Math.round(len / (style === 'glass' ? 3.1 : 3.5)));
// Floors you can see into (and that get real furnished rooms visible from the street).
export const clearFloor = (b, f) => f === 0 || b.n <= 3;
const OPENING = {
  glass: [0, 0],
  loft: [1.75, 2.05],
  stone: [1.35, 2.15],
  color: [1.45, 1.85],
  garden: [1.55, 1.5],
  industrial: [2.7, 1.45],
};
function facade(ch, b, f, side, coord, len, py, h) {
  const isX = side === 'e' || side === 'w',
    s = side === 'e' || side === 's' ? 1 : -1,
    r = ch.r,
    segments = segmentsOf(len, b.style),
    seg = len / segments,
    doorIndex = Math.floor(segments / 2),
    house = b.use === 'house',
    style = b.style;
  const mat =
      style === 'loft' || (style === 'garden' && b.variant % 3 === 1)
        ? 'brickwall'
        : style === 'industrial'
          ? 'cladding'
          : style === 'stone'
            ? 'limestone'
            : 'stucco',
    wall = b.color,
    trim = b.trim,
    faceY = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side],
    clear = clearFloor(b, f);
  const position = (along, high, depth) =>
    isX ? [coord + s * depth, high, b.z + along] : [b.x + along, high, coord + s * depth];
  // Turned so that the piece's own +z looks outwards: only that side is weathered (outer() in gfx.js).
  const piece = (u, v, depth, w, y, d, c, p, m = mat, g = 'box') => {
    let [x, yy, z] = position(u, v, depth);
    shape(ch, x, yy, z, w, y, d, c, g, m === 'concrete' ? 'ledge' : m, p, 0, faceY);
  };
  for (let i = 0; i < segments; i++) {
    const u = (i + 0.5) * seg - len / 2,
      [px, , pz] = position(u, 0, 0),
      w = isX ? 0.34 : seg + 0.016,
      d = isX ? seg + 0.016 : 0.34;
    const door = f === 0 && i === doorIndex && (side === 's' || (side === 'w' && style !== 'garden')),
      bay =
        f === 0 && side === 's' && !door && (b.use === 'fire' || b.use === 'garage') && Math.abs(i - doorIndex) <= 1;
    const p = part(
      ch,
      door ? 'Doorway' : f === 0 ? 'Storefront facade' : 'Facade panel',
      px,
      py + h / 2,
      pz,
      w,
      h,
      d,
      wall,
      { b, level: f, support: f === 0, solid: !door },
    );
    p.window = !house || !door;
    p.inside = { isX, s, seg, ww: Math.min(2.0, seg * 0.7) + 0.14, lo: 0, hi: 2.75, door: true }; // the opening as seen from the room, for rooms.js
    if (door) {
      const dw = Math.min(2.0, seg * 0.7),
        hh = 2.75,
        sw = (seg - dw) / 2,
        leaf = house ? [0x7a2f2a, 0x2f4a63, 0x3f5a46, 0x6b4a32][b.variant % 4] : 0x23282b;
      for (const k of [-1, 1]) {
        piece(u + k * (dw / 2 + sw / 2), py + hh / 2, 0, sw, hh, 0.36, wall, p, mat);
        const [xx, yy, zz] = position(u + k * (dw / 2 + sw / 2), py + hh / 2, 0);
        collider(ch, xx, yy, zz, isX ? 0.36 : sw, hh, isX ? sw : 0.36, p);
        piece(u + k * (dw / 2 + 0.02), py + hh / 2, 0.15, 0.11, hh, 0.2, trim, p, 'metal');
      }
      hangDoor(ch, p, b, isX, s, position(u, py, 0), dw, hh, leaf, house);
      if (!house)
        for (const k of [-1, 1]) {
          piece(u + k * (dw / 2 + 0.3), py + 2.22, 0.27, 0.13, 0.32, 0.14, 0xfff0d0, p, 'glow');
          piece(u + k * (dw / 2 + 0.3), py + 2.41, 0.27, 0.17, 0.05, 0.18, 0x24292b, p, 'metal');
        }
      piece(u, py + hh + (h - hh) / 2, 0, seg, h - hh, 0.36, wall, p, mat);
      if (house || style === 'glass' || style === 'industrial')
        piece(u, py + hh, 0.2, dw + 0.22, 0.13, 0.25, trim, p, 'concrete');
      else {
        piece(u, py + hh + 0.06, 0.27, dw + 0.62, 0.26, 0.36, trim, p, 'concrete', 'm_crown');
        for (const k of [-1, 1])
          piece(u + k * (dw / 2 + 0.14), py + hh - 0.21, 0.25, 0.15, 0.36, 0.24, trim, p, 'concrete', 'm_bracket');
      }
      if (!house) {
        piece(u + dw / 2 + 0.3, py + 1.34, 0.19, 0.13, 0.24, 0.05, 0xb9bec0, p, 'metal');
        for (let k = 0; k < 3; k++)
          piece(u + dw / 2 + 0.3, py + 1.29 + k * 0.055, 0.22, 0.06, 0.022, 0.02, 0x22282b, p, 'plain');
      }
      piece(u, py + 0.02, 0.35, dw + 0.3, 0.05, 0.9, 0x3a3d3f, p, 'rubber');
      const S = USES[b.use].sign;
      if (S) {
        const sw2 = Math.min(6.2, seg * 1.75),
          out = b.n === 1 ? 0.68 : 0.46;
        /* in front of the cornice or the band */ if (side === 'w' || (side === 's' && b.use !== 'theatre'))
          piece(u, py + h - 0.42, out / 2 + 0.04, sw2 + 0.1, 0.76, out - 0.1, 0x24292b, p, 'metal');
        if (side === 's' && b.use !== 'theatre')
          sign(ch, b.name, px, py + h - 0.42, pz + out, sw2, 0.66, S[0], S[1], 0, p);
        else if (side === 'w') sign(ch, b.name, px - out, py + h - 0.42, pz, sw2, 0.66, S[0], S[1], -Math.PI / 2, p);
        if (side === 's' && b.use === 'theatre')
          sign(ch, b.name, px, 4.0, pz + 2.16, 5.2, 0.72, '#fff3d6', '#6a1420', 0, p);
      }
      piece(u, py + h - 0.06, 0.2, seg + 0.018, 0.14, 0.22, trim, p, 'concrete');
      continue;
    }
    if (bay) {
      p.inside = null;
      piece(u, py + h - 0.45, 0, seg, 0.9, 0.34, wall, p, mat);
      hangShutter(ch, p, b, s, position(u, py, 0), seg, h, b.use === 'fire' ? 0xa3201b : 0xb9bec0);
      for (const k of [-1, 1]) piece(u + k * (seg / 2 - 0.06), py + 1.72, 0.05, 0.14, 3.5, 0.36, trim, p, 'metal');
      continue;
    }
    // The opening: [width, height, centre height]
    let [ww, wh] = OPENING[style],
      cy;
    if (f === 0 && !house) {
      ww = seg - 0.44;
      wh = style === 'industrial' ? 1.5 : 2.75;
      cy = style === 'industrial' ? 2.55 : 1.92;
    } else if (style === 'glass') {
      ww = seg - 0.12;
      wh = h - 0.62;
      cy = h / 2 + 0.18;
    } else {
      ww = Math.min(ww, seg - 0.7);
      cy = (f === 0 ? 0.95 : 0.85) + wh / 2;
    }
    if (f === 0 && house) [ww, wh, cy] = [Math.min(1.9, seg - 0.8), 1.65, 1.75];
    p.inside = { isX, s, seg, ww, lo: cy - wh / 2, hi: cy + wh / 2, door: false };
    const lo = cy - wh / 2,
      hi = h - (cy + wh / 2),
      Y = py + cy,
      frame =
        style === 'loft' || style === 'industrial'
          ? 0x24292b
          : style === 'garden' || style === 'color'
            ? 0xf1ede2
            : 0x3c474b;
    if (lo > 0.02)
      piece(
        u,
        py + lo / 2,
        0,
        seg + 0.01,
        lo,
        0.34,
        style === 'glass' && f > 0 ? trim : wall,
        p,
        style === 'glass' && f > 0 ? 'metal' : mat,
      );
    piece(
      u,
      py + h - hi / 2,
      0,
      seg + 0.01,
      hi,
      0.34,
      style === 'glass' && f > 0 ? trim : wall,
      p,
      style === 'glass' && f > 0 ? 'metal' : mat,
    );
    if (style !== 'glass' || f === 0)
      for (const k of [-1, 1])
        piece(u + k * (ww / 2 + (seg - ww) / 4), Y, 0, (seg - ww) / 2 + 0.005, wh, 0.34, wall, p, mat);
    if (clear) {
      piece(u, Y, 0.02, ww, wh, 0.03, 0xeaf6f6, p, 'glass');
    } else {
      const [x, yy, z] = position(u, Y, 0.03);
      shape(ch, x, yy, z, ww, wh, 1, 0xffffff, 'pane', 'window', p, 0, faceY);
    }
    const fw = style === 'glass' ? 0.07 : 0.085;
    if (style === 'glass' && f > 0) {
      piece(u - seg / 2, py + h / 2, 0.16, 0.09, h, 0.14, trim, p, 'metal');
    } else {
      for (const k of [-1, 1]) {
        piece(u + k * (ww / 2 - fw / 2), Y, 0.05, fw, wh, 0.1, frame, p, 'metal');
        piece(u, Y + k * (wh / 2 - fw / 2), 0.05, ww, fw, 0.1, frame, p, 'metal');
      }
      if (f > 0 || house) {
        const n = p.entries.length;
        piece(u, Y + (house ? 0 : 0.12), 0.05, ww, 0.05, 0.07, frame, p, 'metal');
        if (ww > 1.5) piece(u, Y, 0.05, 0.05, wh, 0.07, frame, p, 'metal');
        for (const e of p.entries.slice(n)) e.bar = true;
      } else {
        piece(u, Y + wh * 0.27, 0.05, ww, 0.05, 0.08, frame, p, 'metal');
        if (style === 'industrial')
          for (const k of [-0.25, 0.25]) piece(u + k * ww, Y, 0.05, 0.05, wh, 0.07, frame, p, 'metal');
      }
      piece(u, py + lo - 0.05, 0.22, ww + 0.24, 0.13, 0.27, trim, p, 'concrete', 'm_sill');
    }
    if (f > 0 && (style === 'stone' || style === 'loft' || (style === 'color' && b.variant % 2 === 0))) {
      if (style === 'stone') piece(u, Y + wh / 2 + 0.14, 0.25, ww + 0.5, 0.24, 0.26, trim, p, 'concrete', 'm_crown');
      else piece(u, Y + wh / 2 + 0.12, 0.19, ww + 0.3, 0.22, 0.12, trim, p, 'concrete', 'm_stone');
    }
    if (style === 'garden' && !isX)
      for (const k of [-1, 1])
        piece(
          u + k * (ww / 2 + 0.22),
          Y,
          0.2,
          0.4,
          wh + 0.05,
          0.06,
          [0x3f5a46, 0x2f4a63, 0x7a3a30, 0x4a4038, 0x5d6f6a][b.variant],
          p,
          'wood',
          'm_louver',
        );
    if ((style === 'stone' || style === 'loft') && (f === 0 || i % 2 === 0))
      piece(u - seg / 2, py + h / 2, 0.2, 0.34, h, 0.18, f === 0 ? trim : wall, p, f === 0 ? 'concrete' : mat);
    if ((style === 'stone' || style === 'loft') && f === 0) {
      piece(u - seg / 2, py + 0.21, 0.23, 0.44, 0.42, 0.22, trim, p, 'concrete', 'm_stone');
      piece(u - seg / 2, py + h - 0.27, 0.26, 0.5, 0.24, 0.3, trim, p, 'concrete', 'm_crown');
    }
    // Lived-in details: flower boxes, balconies, window air conditioners, fire escapes.
    const flat = f > 0 && USES[b.use].upper === 'flat',
      x = r();
    if (flat && side === 's' && x < 0.34) {
      const [ax, ay, az] = position(u, py + lo + 0.06, 0.42);
      box(ch, ax, ay, az, isX ? 0.24 : ww, 0.2, isX ? ww : 0.24, 0x7a4a34, p, 'wood');
      for (let k = 0; k < 3; k++)
        shape(
          ch,
          ax + (isX ? 0 : (k - 1) * ww * 0.3),
          ay + 0.2,
          az + (isX ? (k - 1) * ww * 0.3 : 0),
          0.55,
          0.42,
          0.45,
          0x5f8a42,
          'sphere',
          'leaf',
          p,
        );
      for (let k = 0; k < 5; k++)
        shape(
          ch,
          ax + (isX ? 0 : (k - 2) * ww * 0.2),
          ay + 0.34,
          az + 0.08,
          0.09,
          0.09,
          0.09,
          [0xe04a5a, 0xf0c040, 0xffffff][b.variant % 3],
          'ball',
          'plain',
          p,
        );
    } else if (flat && style !== 'glass' && (side === 'e' || side === 'w' || side === 'n') && x < 0.3) {
      piece(u, py + lo + 0.24, 0.3, 0.62, 0.42, 0.5, 0xd6d8d4, p, 'metal');
      piece(u, py + lo + 0.24, 0.555, 0.5, 0.3, 0.01, 0x5a6063, p, 'plain');
    }
    if (
      f > 0 &&
      (flat || b.use === 'hotel') &&
      style !== 'loft' &&
      side === 's' &&
      (i + b.variant) % 2 === 1 &&
      x > 0.34
    ) {
      piece(u, py + 0.06, 0.8, seg - 0.3, 0.14, 1.25, 0xc4bfb2, p, 'concrete');
      for (const k of [-1, 1])
        piece(u + k * (seg * 0.5 - 0.55), py - 0.22, 0.52, 0.18, 0.44, 0.74, 0xc4bfb2, p, 'concrete', 'm_bracket');
      piece(u, py + 1.06, 1.38, seg - 0.3, 0.06, 0.06, 0x2b2f32, p, 'metal');
      for (let k = 0; k < 7; k++)
        piece(u - (seg - 0.4) / 2 + (k * (seg - 0.4)) / 6, py + 0.58, 1.38, 0.03, 0.95, 0.03, 0x2b2f32, p, 'metal');
      for (const k of [-1, 1]) piece(u + (k * (seg - 0.34)) / 2, py + 1.06, 0.8, 0.05, 0.06, 1.2, 0x2b2f32, p, 'metal');
    }
    if (style === 'loft' && f > 0 && side === 'e' && (i === 1 || i === 2)) {
      piece(u, py + 0.02, 0.85, seg, 0.06, 1.2, 0x23282a, p, 'metal');
      for (const q of [0.5, 1.0]) piece(u, py + q, 1.43, seg, 0.035, 0.035, 0x23282a, p, 'metal');
      for (let k = 0; k < 4; k++)
        piece(u - seg / 2 + (k * seg) / 3, py + 0.5, 1.43, 0.03, 1, 0.03, 0x23282a, p, 'metal');
      if (i === 1 && f < b.n) {
        const [ax, ay, az] = position(u + seg * 0.45, py - h / 2 + 0.05, 0.95);
        shape(ch, ax, ay, az, 0.55, 0.05, h * 1.22, 0x23282a, 'box', 'metal', p, -0.96);
      }
    }
    piece(
      u,
      py + h - 0.08,
      0.2,
      seg + 0.018,
      style === 'glass' ? 0.1 : 0.16,
      style === 'glass' ? 0.08 : 0.16,
      trim,
      p,
      style === 'glass' ? 'metal' : 'concrete',
      style === 'glass' ? 'box' : 'm_band',
    );
    if (f === 0 && !house) piece(u, py + 0.14, 0.21, seg, 0.28, 0.13, trim, p, 'concrete', 'm_sill');
    if (!house || f > 0)
      trimFacade(b, f, i, { style, seg, segments, len, py, h, u, Y, ww, wh, trim, wall, mat, p, piece, side });
  }
}
// Relief on the outside of one segment. It only adds pieces to a part that exists already, and draws no random numbers, so layouts and saved damage stay as they are.
function trimFacade(b, f, i, { style, seg, segments, len, py, h, u, Y, ww, wh, trim, wall, mat, p, piece, side }) {
  const top = f === b.n - 1,
    last = i === segments - 1,
    v = b.variant;
  if (top && style !== 'glass' && style !== 'garden') {
    piece(u, py + h - 0.24, 0.38, seg + 0.018, 0.34, 0.48, trim, p, 'concrete', 'm_crown');
    const n = style === 'stone' ? 3 : style === 'loft' ? 5 : style === 'color' && v % 2 ? 3 : 0;
    for (let k = 0; k < n; k++)
      piece(
        u - seg / 2 + ((k + 0.5) * seg) / n,
        py + h - 0.56,
        0.29,
        style === 'loft' ? 0.22 : 0.17,
        style === 'loft' ? 0.3 : 0.38,
        0.28,
        style === 'loft' ? wall : trim,
        p,
        style === 'loft' ? mat : 'concrete',
        style === 'loft' ? 'box' : 'm_bracket',
      );
  }
  if (f > 0 && style === 'stone') {
    for (const k of [-1, 1])
      piece(u + k * (ww / 2 + 0.1), Y, 0.2, 0.2, wh + 0.04, 0.11, trim, p, 'concrete', 'm_casing');
    piece(u, Y + wh / 2 + 0.15, 0.3, 0.28, 0.4, 0.26, trim, p, 'concrete', 'm_key');
    for (const k of [-1, 1])
      piece(
        u + k * (ww / 2 - 0.02),
        py + (Y - py) - wh / 2 - 0.18,
        0.22,
        0.13,
        0.18,
        0.16,
        trim,
        p,
        'concrete',
        'm_bracket',
      );
  }
  if (f > 0 && style === 'loft' && v % 2)
    piece(u, Y + wh / 2 + 0.14, 0.24, 0.26, 0.34, 0.16, trim, p, 'concrete', 'm_key');
  if (f > 0 && style === 'color' && v % 2)
    piece(u, Y + wh / 2 + 0.1, 0.25, ww + 0.38, 0.16, 0.26, trim, p, 'concrete', 'm_crown');
  if (style === 'garden') piece(u, Y + wh / 2 + 0.09, 0.2, ww + 0.26, 0.14, 0.08, 0xf1ede2, p, 'wood');
  // Corner stones, long and short in turn.
  if (f > 0 && (style === 'stone' || (style === 'color' && v % 2 === 0)))
    for (const k of [i === 0 ? -1 : 0, last ? 1 : 0])
      if (k)
        for (let j = 0; j < 4; j++) {
          const w = j % 2 ? 0.62 : 0.4;
          piece(
            k * (len / 2 - w / 2 + 0.17),
            py + ((j + 0.5) * h) / 4,
            0.21,
            w,
            h / 4 - 0.04,
            0.1,
            style === 'stone' ? trim : wall,
            p,
            'concrete',
            'm_stone',
          );
        }
  if (style === 'glass' && f > 0) {
    const n = p.entries.length;
    piece(u, Y, 0.06, 0.05, wh, 0.07, trim, p, 'metal');
    piece(u, Y + wh * 0.3, 0.06, ww, 0.05, 0.07, trim, p, 'metal');
    for (const e of p.entries.slice(n)) e.bar = true;
    if (v % 2 === 0) piece(u - seg / 2, py + h / 2, 0.3, 0.06, h, 0.26, trim, p, 'metal');
  }
  if (style === 'industrial') piece(u - seg / 2, py + h / 2, 0.22, 0.24, h, 0.16, trim, p, 'metal');
  // A rain pipe near the back corner of the long sides.
  if ((side === 'e' || side === 'w') && i === 0 && style !== 'glass') {
    piece(u - seg / 2 + 0.62, py + h / 2, 0.27, 0.11, h, 0.11, 0x3d4344, p, 'metal');
    piece(u - seg / 2 + 0.62, py + h * 0.62, 0.25, 0.19, 0.07, 0.16, 0x3d4344, p, 'metal');
  }
}
function simpleBuilding(ch, b) {
  const h = GF + (b.n - 1) * FH,
    mat = 'far' + b.style;
  if (b.style === 'glass' && b.n >= 7) {
    const base = GF + (Math.floor(b.n * 0.54) - 1) * FH,
      top = FH * 2,
      mid = h - base - top;
    box(ch, b.x, 0.13 + base / 2, b.z, b.w, base, b.d, b.trim, null, mat);
    box(ch, b.x, 0.13 + base + mid / 2, b.z, b.w * 0.83, mid, b.d * 0.83, b.trim, null, mat);
    box(ch, b.x, 0.13 + h - top / 2, b.z, b.w * 0.64, top, b.d * 0.64, b.trim, null, mat);
    box(ch, b.x, h + 0.18, b.z, b.w * 0.64 + 0.4, 0.34, b.d * 0.64 + 0.4, b.trim, null, 'metal');
  } else {
    box(ch, b.x, 0.13 + h / 2, b.z, b.w, h, b.d, b.style === 'glass' ? b.trim : b.color, null, mat);
    for (let f = 1; f < b.n; f++)
      box(ch, b.x, 0.15 + GF + (f - 1) * FH, b.z, b.w + 0.56, 0.16, b.d + 0.56, b.trim, null, 'ledge');
    if (b.style !== 'garden') {
      box(ch, b.x, h + 0.3, b.z, b.w + 0.6, 0.8, b.d + 0.6, b.trim, null, 'ledge');
      box(ch, b.x, h - 0.13, b.z, b.w + 0.96, 0.2, b.d + 0.96, b.trim, null, 'ledge');
    }
  }
  if (b.style === 'garden') shape(ch, b.x, h + 1.6, b.z, b.w + 1.1, 3, b.d + 1.2, roofColor(b), 'prism', 'roof');
  else if (b.n >= 4)
    box(ch, b.x - b.w * 0.12, h + 1.0, b.z - b.d * 0.16, b.w * 0.42, 1.8, b.d * 0.35, b.trim, null, 'paint');
  if (b.style !== 'garden') {
    const k = b.style === 'glass' && b.n >= 7 ? 0.64 : 1;
    box(
      ch,
      b.x,
      h + (k < 1 ? 0.36 : 0.71),
      b.z,
      b.w * k - 0.2,
      0.03,
      b.d * k - 0.2,
      [0xb9b3a6, 0x9a9a98, 0xc4b8a2, 0x8d9194, 0xb0a89c][b.variant],
      null,
      'gravel',
    );
  }
}
export const roofColor = (b) => [0x6a4a40, 0x4d5357, 0x7a5242, 0x5b5148, 0x55605a][b.variant];
export function building(ch, layoutB) {
  const b = {
    ...layoutB,
    base: 0.23,
    parts: [],
    support: [],
    floors: [],
    rooms: [],
    collapsing: false,
    ch,
    roofC: roofColor(layoutB),
  };
  ch.buildings.push(b);
  b.setback = (f) =>
    b.style === 'glass' && b.n >= 7 ? (f >= b.n - 2 ? 0.64 : f >= Math.floor(b.n * 0.54) ? 0.83 : 1) : 1;
  if (!ch.detail) {
    simpleBuilding(ch, b);
    return;
  }
  const height = GF + (b.n - 1) * FH,
    roof = b.base + height + 0.13;
  b.roof = roof;
  b.liftX = b.x + b.w * 0.19;
  b.liftZ = b.z - b.d * 0.23;
  b.doors = ['s', ...(b.style === 'garden' ? [] : ['w'])].map((side) => {
    const len = side === 's' ? b.w : b.d,
      n = segmentsOf(len, b.style),
      u = ((Math.floor(n / 2) + 0.5) * len) / n - len / 2;
    return side === 's' ? { side, x: b.x + u, z: b.z + b.d / 2 } : { side, x: b.x - b.w / 2, z: b.z + u };
  });
  floor(ch, b.x, b.base - 0.1, b.z, b.w + 0.23, 0.2, b.d + 0.23, 0x9b978c, 'concrete');
  let prevW = b.w,
    prevD = b.d;
  for (let f = 0; f < b.n; f++) {
    const y = f === 0 ? b.base : b.base + GF + (f - 1) * FH,
      h = f === 0 ? GF : FH,
      set = b.setback(f),
      fw = b.w * set,
      fd = b.d * set;
    b.floors.push(y);
    const floorPanel = f > 0 ? slab(ch, b, y - 0.12, Math.max(prevW, fw), Math.max(prevD, fd)) : null;
    if (floorPanel) floorPanel.level = f;
    if (floorPanel && fw < prevW) {
      for (let s of [-1, 1]) {
        box(ch, b.x, y + 0.2, b.z + (s * prevD) / 2, prevW + 0.1, 0.46, 0.22, b.trim, floorPanel, 'metal');
        box(ch, b.x + (s * prevW) / 2, y + 0.2, b.z, 0.22, 0.46, prevD, b.trim, floorPanel, 'metal');
      }
    }
    for (let [side, co, len] of [
      ['s', b.z + fd / 2, fw],
      ['n', b.z - fd / 2, fw],
      ['e', b.x + fw / 2, fd],
      ['w', b.x - fw / 2, fd],
    ])
      facade(ch, b, f, side, co, len, y, h);
    prevW = fw;
    prevD = fd;
    const lx = b.liftX,
      lz = b.liftZ;
    ch.lifts.push({ x: lx, z: lz, y, b, f });
    box(ch, lx, y + 0.035, lz, 1.72, 0.06, 1.72, 0x3a4346, null, 'metal');
    box(ch, lx, y + 0.068, lz, 1.5, 0.012, 1.5, 0xd8dbdc, null, 'chrome');
    for (const k of [-1, 1]) box(ch, lx + k * 0.8, y + 0.07, lz, 0.05, 0.03, 1.6, 0x6affc0, null, 'neon');
    if (f === 0) sign(ch, 'LIFT · E', lx, y + 2.5, lz - 0.9, 1.5, 0.34, '#1d3a36', '#d8fff0');
  }
  const rw = prevW,
    rd = prevD,
    roofSlab = slab(ch, b, roof - 0.12, rw + 0.48, rd + 0.48);
  roofSlab.level = b.n;
  ch.lifts.push({ x: b.liftX, z: b.liftZ, y: roof, b, f: b.n });
  if (b.style === 'garden') {
    const p = part(ch, 'Pitched roof', b.x, roof + 1.5, b.z, b.w + 1.1, 3.0, b.d + 1.2, b.roofC, {
      b,
      level: b.n,
      solid: false,
      kind: 'roof',
    });
    shape(ch, b.x, roof + 1.5, b.z, b.w + 1.1, 3.0, b.d + 1.2, b.roofC, 'prism', 'roof', p);
    box(ch, b.x - b.w * 0.28, roof + 2.5, b.z - b.d * 0.2, 0.8, 2.6, 0.8, 0x96705a, p, 'brick');
    box(ch, b.x - b.w * 0.28, roof + 3.85, b.z - b.d * 0.2, 1.0, 0.16, 1.0, 0x5a5450, p, 'concrete');
    ch.smoke.push({ x: b.x - b.w * 0.28, y: roof + 4.1, z: b.z - b.d * 0.2, p, small: true });
    for (const k of [-1, 1])
      box(ch, b.x, roof + 0.02, b.z + k * (b.d / 2 + 0.62), b.w + 1.1, 0.14, 0.12, 0xf1ede2, p, 'plain');
    ch.lifts.pop();
  } else {
    for (let s of [-1, 1]) {
      box(ch, b.x, roof + 0.35, b.z + (s * rd) / 2, rw + 0.32, 0.72, 0.26, b.trim, roofSlab, 'concrete');
      box(ch, b.x + (s * rw) / 2, roof + 0.35, b.z, 0.26, 0.72, rd, b.trim, roofSlab, 'concrete');
    }
    box(ch, b.liftX, roof + 0.04, b.liftZ, 1.76, 0.06, 1.76, 0xc9b875, roofSlab, 'metal');
    // Gravel, a coping on the parapet, and vents.
    box(
      ch,
      b.x,
      roof + 0.012,
      b.z,
      rw - 0.2,
      0.022,
      rd - 0.2,
      [0xb9b3a6, 0x9a9a98, 0xc4b8a2, 0x8d9194, 0xb0a89c][b.variant],
      roofSlab,
      'gravel',
    );
    for (let s of [-1, 1]) {
      box(ch, b.x, roof + 0.74, b.z + (s * rd) / 2, rw + 0.44, 0.07, 0.38, 0xb9bcb6, roofSlab, 'metal');
      box(ch, b.x + (s * rw) / 2, roof + 0.74, b.z, 0.38, 0.07, rd, 0xb9bcb6, roofSlab, 'metal');
    }
    for (let k = 0; k < 3; k++) {
      const vx = b.x - rw * 0.36 + k * 0.9,
        vz = b.z + rd * 0.4;
      shape(ch, vx, roof + 0.22, vz, 0.16, 0.42, 0.16, 0x7e8688, 'cyl', 'metal', roofSlab);
      shape(ch, vx, roof + 0.46, vz, 0.28, 0.1, 0.28, 0x7e8688, 'cone', 'metal', roofSlab);
    }
    const h = b.n > 7 ? 3.3 : 2.6,
      p = object(
        ch,
        'Rooftop service room',
        b.x - rw * 0.17,
        roof + h / 2,
        b.z - rd * 0.14,
        rw * 0.34,
        h,
        rd * 0.28,
        b.trim,
        b.style === 'loft' ? 'brickwall' : 'stucco',
        { b, level: b.n, kind: 'roof' },
      );
    box(ch, p.x, roof + h + 0.1, p.z, p.w + 0.35, 0.21, p.d + 0.35, 0xbcc1b1, p, 'metal');
    if (b.n > 4) {
      shape(ch, p.x, roof + h + 1.75, p.z, 0.13, 3.3, 0.13, 0xbac7c4, 'cyl', 'metal', p);
      box(ch, p.x, roof + h + 2.8, p.z, 1.85, 0.08, 0.11, 0xe0d7bc, p, 'metal');
      shape(ch, p.x, roof + h + 3.45, p.z, 0.2, 0.2, 0.2, 0xff2a20, 'ball', 'neon', p);
    }
    for (let j = 0; j < 3; j++) {
      const v = object(
        ch,
        'HVAC unit',
        b.x + rw * 0.25,
        roof + 0.55,
        b.z + rd * 0.05 + j * 1.9,
        1.55,
        0.94,
        1.3,
        0xb4babb,
        'metal',
        { b, level: b.n, kind: 'roof' },
      );
      shape(ch, v.x, roof + 1.03, v.z, 1.0, 0.03, 1.0, 0x1c2022, 'cyl', 'metal', v);
      shape(ch, v.x, roof + 1.04, v.z, 1.08, 0.2, 1.08, 0xa4abad, 'm_fan', 'metal', v);
      for (const k of [-1, 1]) box(ch, v.x + k * 0.62, roof + 0.05, v.z, 0.12, 0.1, 1.36, 0x4a4f52, v, 'metal');
      for (let k = 0; k < 4; k++)
        box(ch, v.x, roof + 0.3 + k * 0.16, v.z + 0.66, 1.35, 0.04, 0.01, 0x5a6063, v, 'plain');
    }
    // Ducts and pipes from the machines to the service room, a skylight, and dishes. All of them belong to pieces that were there before.
    {
      const ax = p.x + p.w / 2,
        bx = b.x + rw * 0.25 - 0.78,
        L = bx - ax,
        dz = b.z + rd * 0.05;
      if (L > 0.6) {
        const zz = Math.min(dz, p.z + p.d / 2 - 0.4);
        box(ch, ax + L / 2, roof + 0.62, zz, L, 0.42, 0.5, 0xa9b0b2, p, 'metal');
        for (let q = 0.5; q < L; q += 1.1) {
          box(ch, ax + q, roof + 0.62, zz, 0.05, 0.48, 0.56, 0x8f9698, p, 'metal');
          box(ch, ax + q, roof + 0.21, zz, 0.06, 0.42, 0.4, 0x4a4f52, p, 'metal');
        }
        if (dz - zz > 0.3)
          box(ch, bx - 0.2, roof + 0.62, (zz + dz) / 2 + 0.1, 0.42, 0.42, dz - zz + 0.4, 0xa9b0b2, p, 'metal');
      }
      for (const k of [0, 0.16]) {
        box(
          ch,
          b.x + rw * 0.25 + 0.95 + k,
          roof + 0.13,
          b.z + rd * 0.05 + 1.6,
          0.07,
          0.07,
          5.2,
          k ? 0x8a5a3c : 0x7e8688,
          roofSlab,
          'metal',
        );
      }
      for (let k = 0; k < 3; k++)
        box(
          ch,
          b.x + rw * 0.25 + 1.03,
          roof + 0.06,
          b.z + rd * 0.05 - 0.6 + k * 2.1,
          0.36,
          0.08,
          0.1,
          0x4a4440,
          roofSlab,
          'wood',
        );
      if (b.variant !== 3 || b.n >= 8) {
        const sx = b.x + rw * 0.04,
          sz = b.z + rd * 0.3;
        box(ch, sx, roof + 0.12, sz, 2.1, 0.22, 1.3, 0xb9bcb6, roofSlab, 'metal');
        box(ch, sx, roof + 0.25, sz, 1.94, 0.05, 1.14, 0x2a3a42, roofSlab, 'cglass');
        for (const k of [-1, 0, 1])
          box(ch, sx + k * 0.98, roof + 0.27, sz, 0.07, 0.07, 1.24, 0xdfe2df, roofSlab, 'metal');
        for (const k of [-1, 1]) box(ch, sx, roof + 0.27, sz + k * 0.58, 2.03, 0.07, 0.07, 0xdfe2df, roofSlab, 'metal');
      }
      for (let k = 0; k < 1 + (b.variant % 3); k++)
        shape(
          ch,
          p.x + p.w / 2 - 0.5 - k * 0.95,
          roof + h + 0.66,
          p.z + p.d / 2 - 0.4,
          0.95,
          0.95,
          0.95,
          0xd8dbd8,
          'm_dish',
          'metal',
          p,
          0,
          k * 0.25 - 0.2,
        );
      box(ch, p.x + p.w * 0.22, roof + 1.03, p.z + p.d / 2 + 0.02, 0.9, 2.05, 0.05, 0x55605f, p, 'metal');
      box(ch, p.x + p.w * 0.22 + 0.32, roof + 1.02, p.z + p.d / 2 + 0.07, 0.05, 0.18, 0.07, 0xc4c8ca, p, 'metal');
      box(ch, p.x - p.w * 0.22, roof + 1.7, p.z + p.d / 2 + 0.02, 0.9, 0.6, 0.05, 0x7e8688, p, 'metal');
      for (let k = 0; k < 5; k++)
        box(ch, p.x - p.w * 0.22, roof + 1.48 + k * 0.11, p.z + p.d / 2 + 0.05, 0.84, 0.03, 0.05, 0x5a6063, p, 'metal');
    }
    if (b.style === 'loft') {
      const t = part(ch, 'Water tower', b.x - rw * 0.26, roof + 2.6, b.z + rd * 0.24, 2.4, 5.2, 2.4, 0x7a5a42, {
        b,
        level: b.n,
        kind: 'roof',
      });
      for (const a of [-0.8, 0.8])
        for (const c of [-0.8, 0.8]) box(ch, t.x + a, roof + 1, t.z + c, 0.14, 2, 0.14, 0x4a4440, t, 'metal');
      shape(ch, t.x, roof + 3.2, t.z, 2.4, 2.5, 2.4, 0x8a6648, 'cyl', 'planks', t);
      shape(ch, t.x, roof + 4.95, t.z, 2.7, 1.1, 2.7, 0x4d5357, 'cone', 'roof', t);
      for (let k = 0; k < 5; k++)
        shape(ch, t.x, roof + 2.15 + k * 0.5, t.z, 2.45, 0.045, 2.45, 0x3a3431, 'cyl', 'metal', t);
      shape(ch, t.x + 0.4, roof + 1.1, t.z + 0.2, 0.14, 2.2, 0.14, 0x4a4440, 'cyl', 'metal', t);
    }
    if (b.variant === 3 && b.n < 8) {
      box(
        ch,
        b.x - b.w * 0.21,
        roof + 0.14,
        b.z + b.d * 0.25,
        b.w * 0.35,
        0.23,
        b.d * 0.27,
        0x77945e,
        roofSlab,
        'grass',
      );
      for (let i = 0; i < 3; i++)
        shape(
          ch,
          b.x - b.w * 0.2 + i * 0.65,
          roof + 0.49,
          b.z + b.d * 0.24,
          0.9,
          0.95,
          0.9,
          0x688948,
          'sphere',
          'leaf',
          roofSlab,
        );
    }
  }
  const shop = ![
    'house',
    'office',
    'hospital',
    'police',
    'school',
    'library',
    'museum',
    'fire',
    'factory',
    'warehouse',
    'garage',
    'theatre',
  ].includes(b.use);
  if (shop && b.n < 9) {
    const door = b.doors[0].x,
      aw = part(ch, 'Shop canopy', b.x, 3.25, b.z + b.d / 2 + 0.86, b.w - 0.45, 0.45, 1.6, b.trim, {
        solid: false,
        b,
        level: 0,
      }),
      A = parseInt(USES[b.use].sign[0].slice(1), 16),
      n = Math.round(aw.w / 0.8);
    for (let i = 0; i < n; i++) {
      const w = aw.w / n,
        ax = aw.x - aw.w / 2 + w * (i + 0.5);
      if (Math.abs(ax - door) < 1.5) continue;
      const c = i % 2 ? 0xf1ead9 : A;
      shape(ch, ax, 3.42, aw.z, w, 0.05, 1.7, c, 'box', 'fabric', aw, 0.24);
      box(ch, ax, 3.1, aw.z + 0.82, w, 0.24, 0.04, c, aw, 'fabric');
    }
  }
  dressExterior(E, ch, b);
  if (b.style === 'garden') {
    for (let i = 0; i < 4; i++) shrub(ch, b.x - b.w * 0.42 + i * 1.3, b.z + b.d / 2 + 0.9, 0.8);
    for (let i = 0; i < 3; i++) shrub(ch, b.x + b.w / 2 + 0.8, b.z - b.d * 0.3 + i * 2.4, 0.8);
  } else if (b.variant % 3 === 1) planter(ch, b.x + b.w * 0.36, b.z + b.d / 2 + 1.2, 2.0, 0.85, 0, true);
  if (['cafe', 'bakery', 'restaurant'].includes(b.use) && b.z + b.d / 2 < ch.l.z + 16.6)
    for (const cx of [b.x - b.w * 0.36, b.x - b.w * 0.36 + 2.9]) {
      if (Math.abs(cx - b.doors[0].x) < 1.9) continue;
      const cz = b.z + b.d / 2 + 2.3,
        p = part(ch, 'Patio table', cx, 0.58, cz, 0.9, 1.12, 0.9, 0xa48663, { kind: 'prop' });
      shape(ch, cx, 0.88, cz, 0.9, 0.05, 0.9, 0xbf9c6e, 'cyl', 'wood', p);
      shape(ch, cx, 0.5, cz, 0.07, 0.75, 0.07, 0x2b2f32, 'cyl', 'metal', p);
      shape(ch, cx, 0.17, cz, 0.5, 0.05, 0.5, 0x2b2f32, 'cyl', 'metal', p);
      shape(ch, cx, 1.6, cz, 0.045, 2.3, 0.045, 0xd8dadb, 'cyl', 'chrome', p);
      shape(ch, cx, 2.72, cz, 2.7, 0.55, 2.7, parseInt(USES[b.use].sign[0].slice(1), 16), 'cone', 'fabric', p);
      for (let a of [-1, 1]) {
        const q = part(ch, 'Patio chair', cx + a * 0.8, 0.6, cz, 0.48, 0.95, 0.48, 0x3f5e58, { kind: 'prop' });
        box(ch, q.x, 0.6, q.z, 0.44, 0.05, 0.44, 0x3f5e58, q, 'plain');
        box(ch, q.x + a * 0.2, 0.86, q.z, 0.04, 0.46, 0.42, 0x3f5e58, q, 'plain');
        for (const k of [-0.18, 0.18])
          for (const m of [-0.18, 0.18]) box(ch, q.x + k, 0.37, q.z + m, 0.03, 0.46, 0.03, 0x2b2f32, q, 'metal');
        ch.spots.push(
          outdoorSpot(q.x, cz, (-a * Math.PI) / 2, a > 0 ? 'drink' : 'eat', 0.47, -0.0, p, { az: cz + 0.75, ax: q.x }),
        );
        shape(ch, cx + a * 0.2, 0.95, cz, 0.08, 0.09, 0.08, 0xf5f2ea, 'cyl', 'ceramic', p);
      }
    }
}
