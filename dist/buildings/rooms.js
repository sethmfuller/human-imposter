// What makes a room a room: ceilings with beams, coffers, tiles or ducts, mouldings, panelled walls, curtains, borders on the floor and better lamps.
// All of it is only drawn. It makes no parts and draws no random numbers, because the numbers of saved damage depend on both; it hangs on the
// walls and slabs that are there, and goes with them. lines(), theme() and panel() are pure and tested in tests/.

// ---------- Rules (pure) ----------
const OAK = 0x94694a,
  WALNUT = 0x7d5236,
  PINE = 0xa87f58,
  CREAM = 0xf3ecdd,
  GOLD = 0xc9a24a,
  STEEL = 0xaeb4b6;
// ceil: beams, coffers, tiles, ducts or plain; under: colour of the ceiling; wood: colour of what is on it; wall: paint on the outer walls (none leaves them bare);
// dado: [height, colour, material] of the panelling; crown: the moulding below the ceiling; floor: [band or checker, colour, material]; lamp: what hangs from it.
export const THEMES = {
  cafe: { ceil: 'beams', wood: OAK, under: 0xeadfca, dado: [1.0, 0x3f5a4e, 'wood'], crown: OAK, lamp: 'shade' },
  bakery: {
    ceil: 'beams',
    wood: PINE,
    under: 0xf6eedd,
    wall: 0xf1dfc0,
    dado: [1.0, 0xf4f1e8, 'tiles'],
    crown: PINE,
    floor: ['checker', 0xb9785a, 'tiles'],
    lamp: 'shade',
  },
  restaurant: {
    ceil: 'coffers',
    wood: WALNUT,
    under: 0xe2cfae,
    wall: 0x7c3a30,
    dado: [1.05, WALNUT, 'wood'],
    crown: WALNUT,
    floor: ['rug', 0x6e2a2c, 'carpet'],
    lamp: 'crystal',
  },
  books: {
    ceil: 'beams',
    wood: WALNUT,
    under: 0xe6dcc6,
    wall: 0x3d574d,
    dado: [0.9, WALNUT, 'wood'],
    crown: WALNUT,
    floor: ['rug', 0x3f5f52, 'carpet'],
    lamp: 'shade',
  },
  records: { ceil: 'ducts', wood: 0x3c3a48, under: 0x4c485c, crown: 0x3c3a48 },
  grocery: {
    ceil: 'tiles',
    wood: 0xd2d6d2,
    under: 0xf2f3ee,
    wall: 0xe6ecdd,
    dado: [1.1, 0xf2f4ee, 'tiles'],
    crown: 0x2f7a4c,
  },
  clothes: {
    ceil: 'plain',
    under: 0xf4f0e8,
    wall: 0xece5d8,
    dado: [0.22, 0xd8cdb8, 'wood'],
    crown: CREAM,
    floor: ['band', 0x9d8460, 'planks'],
  },
  weapons: { ceil: 'ducts', wood: 0x3a3634, under: 0x57504a, crown: 0x3a3634 },
  flowers: {
    ceil: 'beams',
    wood: 0xe9e6da,
    under: 0xf6f5ec,
    wall: 0xd5e2cb,
    dado: [1.0, 0xf2f1e6, 'wood'],
    crown: 0xf2f1e6,
  },
  barber: {
    ceil: 'coffers',
    wood: 0xe9e2d2,
    under: 0xf6f2e8,
    wall: 0x2f5560,
    dado: [1.1, 0xf4f2ea, 'tiles'],
    crown: 0xe9e2d2,
    floor: ['checker', 0x2b3032, 'tiles'],
  },
  laundry: {
    ceil: 'tiles',
    wood: 0xc9d8de,
    under: 0xf0f5f6,
    wall: 0xbfdde4,
    dado: [1.2, 0xf2f7f8, 'tiles'],
    crown: 0x4f9db0,
    floor: ['checker', 0x7fb4c4, 'tiles'],
  },
  arcade: { ceil: 'ducts', wood: 0x2a2440, under: 0x231e38, wall: 0x2c2450, crown: 0x4a3aa0 },
  gym: { ceil: 'ducts', wood: 0x5a6266, under: 0x99a0a2, crown: 0x34393c },
  bank: {
    ceil: 'coffers',
    wood: 0xefe6d0,
    under: 0xfaf5ea,
    wall: 0xe8dcc0,
    dado: [1.1, 0x5a3a26, 'wood'],
    crown: 0xefe6d0,
    gilt: true,
    floor: ['band', 0x3c4a46, 'marble'],
    lamp: 'crystal',
  },
  lobby: {
    ceil: 'coffers',
    wood: 0xe6e3da,
    under: 0xf7f6f2,
    wall: 0xdcd9d0,
    dado: [0.3, 0x4a4f52, 'marble'],
    crown: 0xe6e3da,
    floor: ['band', 0x5a5f62, 'marble'],
  },
  foyer: {
    ceil: 'coffers',
    wood: 0xeee4d0,
    under: 0xfaf4e6,
    wall: 0xd6c6a6,
    dado: [1.0, 0x6a4a34, 'wood'],
    crown: 0xeee4d0,
    floor: ['band', 0x6a4a3a, 'marble'],
    lamp: 'crystal',
  },
  hotel: {
    ceil: 'coffers',
    wood: 0xf1e7d2,
    under: 0xf8efdc,
    wall: 0x5a3c4c,
    dado: [1.1, WALNUT, 'wood'],
    crown: 0xf1e7d2,
    gilt: true,
    floor: ['band', 0x3a2a30, 'marble'],
    lamp: 'crystal',
  },
  library: {
    ceil: 'coffers',
    wood: WALNUT,
    under: 0xe9dcc0,
    wall: 0x3f5348,
    dado: [1.0, WALNUT, 'wood'],
    crown: WALNUT,
    gilt: true,
    lamp: 'crystal',
  },
  museum: {
    ceil: 'coffers',
    wood: 0xf4f2ec,
    under: 0xffffff,
    wall: 0xeceae4,
    dado: [0.2, 0x8a8880, 'marble'],
    crown: 0xf4f2ec,
    floor: ['band', 0x6d4e33, 'planks'],
  },
  theatre: {
    ceil: 'coffers',
    wood: 0x5a1a24,
    under: 0x34141c,
    wall: 0x5a1822,
    dado: [1.1, 0x3a1c18, 'wood'],
    crown: GOLD,
    gilt: true,
    lamp: 'crystal',
  },
  hospital: {
    ceil: 'tiles',
    wood: 0xd6dede,
    under: 0xf6f8f7,
    wall: 0xe6efee,
    dado: [1.1, 0x9cc4c6, 'paint'],
    crown: 0xd6dede,
  },
  clinic: {
    ceil: 'tiles',
    wood: 0xd6dede,
    under: 0xf6f8f7,
    wall: 0xe6efee,
    dado: [1.1, 0xa6d0b4, 'paint'],
    crown: 0xd6dede,
  },
  ward: {
    ceil: 'tiles',
    wood: 0xd6dede,
    under: 0xf6f8f7,
    wall: 0xe6efee,
    dado: [1.0, 0x9cc4c6, 'paint'],
    crown: 0xd6dede,
  },
  office: {
    ceil: 'tiles',
    wood: 0xcfd2d2,
    under: 0xf1f2f0,
    wall: 0xe4e4de,
    dado: [0.14, 0x4a5054, 'plain'],
    crown: 0xcfd2d2,
  },
  school: {
    ceil: 'tiles',
    wood: 0xd8d4c6,
    under: 0xf6f3ea,
    wall: 0xf0e4b8,
    dado: [1.0, 0x5f8f8a, 'paint'],
    crown: 0xd8d4c6,
  },
  police: {
    ceil: 'tiles',
    wood: 0xc6ccd0,
    under: 0xeef0f1,
    wall: 0xd2dae0,
    dado: [1.1, 0x2f4a70, 'paint'],
    crown: 0xc6ccd0,
  },
  aquarium: { ceil: 'plain', under: 0x142433, wall: 0x14283a, dado: [0.3, 0x0c1a26, 'plain'], crown: 0x1c3a50 },
  shell: { ceil: 'ducts', wood: 0x6a6458, under: 0xa29e94 },
  factory: { ceil: 'ducts', wood: 0x5a6264, under: 0x9a9e9c },
  warehouse: { ceil: 'ducts', wood: 0x5a6264, under: 0x9a9e9c },
  garage: { ceil: 'ducts', wood: 0x5a5452, under: 0x9a9690 },
  fire: { ceil: 'ducts', wood: 0x7a2a24, under: 0xa8a6a0 },
  house: {
    ceil: 'beams',
    wood: 0xe9e0cc,
    under: 0xf8f4ea,
    wall: [0xdfe6d8, 0xe9d9c0, 0xd3dfe6, 0xead0c4],
    dado: [0.95, 0xf6f3ea, 'wood'],
    crown: 0xf6f3ea,
    curtain: [0x7a9088, 0xb5654a, 0x54708a, 0xc9a24a],
    lamp: 'drum',
  },
  rooms: {
    ceil: 'plain',
    under: 0xf5efe2,
    wall: [0xcbb79a, 0x9fb0b0, 0xc9a898],
    dado: [0.9, 0x5a3e2c, 'wood'],
    crown: CREAM,
    curtain: [0x7a2f3a, 0x2f4a63, 0x5a5a3a],
    lamp: 'drum',
  },
};
THEMES.bedrooms = { ...THEMES.house, ceil: 'plain' };
THEMES.flat = { ...THEMES.house, ceil: 'plain' };
// Colours in a list differ from house to house; the seed of the building picks them.
export function theme(plan, seed) {
  const T = THEMES[plan] || THEMES.office,
    at = (v, k) => (Array.isArray(v) ? v[Math.abs(Math.floor(seed / k)) % v.length] : v);
  return { ...T, wall: at(T.wall, 1), curtain: at(T.curtain, 7) };
}
// Where beams go between lo and hi, about `step` apart: never across a lamp (marks), but beside it.
export function lines(lo, hi, step, marks = [], clear = 0.4) {
  const n = Math.max(1, Math.round((hi - lo) / step)),
    out = [];
  for (let i = 1; i < n; i++) {
    let x = lo + ((hi - lo) * i) / n;
    for (let k = 0; k < 3; k++) {
      const m = marks.find((m) => Math.abs(m - x) < clear - 1e-6);
      if (m === undefined) break;
      x = m + (x < m ? -clear : clear);
    }
    if (
      x > lo + 0.15 &&
      x < hi - 0.15 &&
      !marks.some((m) => Math.abs(m - x) < clear - 1e-6) &&
      !out.some((q) => Math.abs(q - x) < step * 0.3)
    )
      out.push(x);
  }
  return out;
}
// How a length of wall is divided into panels: [middle, width] of each field.
export function panel(l, about = 0.9) {
  const n = Math.max(1, Math.round(l / about)),
    w = l / n;
  return Array.from({ length: n }, (_, i) => [-l / 2 + (i + 0.5) * w, w - 0.16]);
}

// The same colour, a little lighter: raised pieces catch the light.
export const lift = (c, k = 1.35) =>
  [16, 8, 0].reduce((o, s) => o | (Math.min(255, Math.round(((c >> s) & 255) * k)) << s), 0);
const sum = (c) => ((c >> 16) & 255) + ((c >> 8) & 255) + (c & 255),
  dark = (c) => sum(c) < 330,
  pale = (c) => sum(c ?? 0xffffff) > 560; // pale mouldings are plaster or painted, not bare wood

// ---------- Drawing ----------
// at: what furnish() knows by then: lamps [u,v,kind], walls [{P,alongX,u,v,l,head,cy,hh,bare}], the floor plan's name and the slab above.
export function dressRoom(E, ch, b, { plan, f, y, h, lamps, walls, above, slab, over }) {
  const T = { ...theme(plan, b.seed), ...over },
    hw = b.w / 2 - 0.17,
    hd = b.d / 2 - 0.17,
    top = y + h - 0.275,
    X = b.x,
    Z = b.z,
    bx = (u, v, yy, w, t, d, c, m = 'wood', p = above) => E.box(ch, X + u, yy, Z + v, w, t, d, c, p, m),
    W = pale(T.wood) ? 'paint' : 'wood',
    C = pale(T.crown) ? 'paint' : 'wood';
  const curtainWall = b.style === 'glass' && f > 0,
    deep = f === 0 ? 1 : 0.72,
    us = [...new Set(lamps.map((l) => Math.round(l[0] * 50) / 50))],
    vs = [...new Set(lamps.map((l) => Math.round(l[1] * 50) / 50))];
  bx(0, 0, top + 0.015, hw * 2 + 0.1, 0.03, hd * 2 + 0.1, T.under, dark(T.under) ? 'plain' : 'ceiling');
  // The ceiling.
  if (T.ceil === 'beams') {
    for (const u of lines(-hw, hw, 5.2, us, 0.42)) bx(u, 0, top - 0.15 * deep, 0.26, 0.3 * deep, hd * 2, T.wood);
    for (const v of lines(-hd, hd, 1.7, vs, 0.4)) bx(0, v, top - 0.085 * deep, hw * 2, 0.17 * deep, 0.15, T.wood);
  } else if (T.ceil === 'coffers') {
    const U = lines(-hw, hw, 2.7, us, 0.62),
      V = lines(-hd, hd, 2.7, vs, 0.62);
    for (const [list, x] of [
      [U, 1],
      [V, 0],
    ])
      for (const a of list) {
        const run = (o, w, t, c, m, k) =>
          x ? bx(a + k, 0, top - o, w, t, hd * 2, c, m) : bx(0, a + k, top - o, hw * 2, t, w, c, m);
        run(0.11 * deep, 0.26, 0.22 * deep, T.wood, W, 0);
        run(0.235 * deep, 0.14, 0.05 * deep, T.wood, W, 0);
        for (const k of [-1, 1]) run(0.035, 0.07, 0.07, T.gilt ? GOLD : T.wood, T.gilt ? 'chrome' : W, k * 0.16);
      }
    if (T.gilt)
      for (const u of U)
        for (const v of V) E.shape(ch, X + u, top - 0.27 * deep, Z + v, 0.16, 0.1, 0.16, GOLD, 'ball', 'chrome', above);
  } else if (T.ceil === 'tiles') {
    for (let u = -hw + 1.2; u < hw - 0.2; u += 1.2) bx(u, 0, top - 0.004, 0.035, 0.012, hd * 2, T.wood, 'plain');
    for (let v = -hd + 0.6; v < hd - 0.2; v += 1.2) bx(0, v, top - 0.005, hw * 2, 0.012, 0.035, T.wood, 'plain');
    // Air vents and sprinklers, away from the lamps.
    for (const u of lines(-hw, hw, 5, us, 0.9))
      for (const v of lines(-hd, hd, 6, vs, 0.5)) {
        bx(u, v, top - 0.012, 0.56, 0.02, 0.56, 0xdadedd, 'metal');
        for (let k = 0; k < 5; k++) bx(u, v - 0.2 + k * 0.1, top - 0.026, 0.48, 0.012, 0.03, 0x6b7276, 'plain');
      }
  } else if (T.ceil === 'ducts') {
    for (const v of lines(-hd, hd, 1.9, vs, 0.34)) bx(0, v, top - 0.1, hw * 2, 0.2, 0.09, T.wood, 'metal');
    const U = lines(-hw, hw, hw > 7 ? 6 : 5, us, 1.0),
      R = 0.46;
    for (const u of U) {
      E.shape(ch, X + u, top - 0.46, Z, R, hd * 2 - 1.4, R, STEEL, 'cyl', 'metal', above, Math.PI / 2);
      for (let v = -hd + 1.6; v < hd - 1; v += 2.4) {
        E.shape(ch, X + u, top - 0.46, Z + v, R + 0.05, 0.06, R + 0.05, 0x8c9396, 'cyl', 'metal', above, Math.PI / 2);
        bx(u, v, top - 0.11, 0.04, 0.24, 0.04, 0x3a3e41, 'metal');
        bx(u, v + 1.2, top - 0.7, 0.34, 0.05, 0.24, 0x6b7276, 'metal');
      }
    }
    for (const k of [-1, 1])
      E.shape(
        ch,
        X + k * (hw - 0.5),
        top - 0.26,
        Z,
        0.07,
        hd * 2,
        0.07,
        k < 0 ? 0xa3301f : 0x7d8588,
        'cyl',
        'metal',
        above,
        Math.PI / 2,
      );
  }
  // Below it, a moulding all round.
  if (T.crown !== undefined && !curtainWall)
    for (const s of [-1, 1])
      for (const [o, t, d, yy] of [
        [0, 0.13 * deep, 0.17, 0.065 * deep],
        [0, 0.12 * deep, 0.09, 0.19 * deep],
      ]) {
        bx(0, s * (hd - d / 2), top - yy, hw * 2, t, d, T.crown, C);
        bx(s * (hw - d / 2), 0, top - yy, d, t, hd * 2, T.crown, C);
      }
  // Lamps.
  for (const [u, v, kind] of lamps) {
    if (kind === 'pendant') {
      const l = y + h - 1.5;
      if (T.lamp === 'crystal') {
        E.shape(ch, X + u, l + 0.24, Z + v, 0.12, 0.34, 0.12, GOLD, 'cyl', 'chrome');
        E.shape(ch, X + u, l - 0.17, Z + v, 0.13, 0.13, 0.13, GOLD, 'ball', 'chrome');
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4,
            c = Math.cos(a),
            s = Math.sin(a);
          E.shape(
            ch,
            X + u + c * 0.29,
            l - 0.02,
            Z + v + s * 0.29,
            0.42,
            0.022,
            0.022,
            GOLD,
            'box',
            'chrome',
            null,
            0,
            -a,
            0.16,
          );
          E.shape(ch, X + u + c * 0.5, l + 0.07, Z + v + s * 0.5, 0.055, 0.1, 0.055, 0xf4ead2, 'cyl', 'ceramic');
          E.shape(ch, X + u + c * 0.5, l + 0.16, Z + v + s * 0.5, 0.07, 0.11, 0.07, 0xffe2b0, 'ball', 'glow');
          E.shape(ch, X + u + c * 0.4, l - 0.12, Z + v + s * 0.4, 0.035, 0.1, 0.035, 0xe8f4f6, 'ball', 'chrome');
        }
      } else {
        E.shape(
          ch,
          X + u,
          l + 0.2,
          Z + v,
          0.56,
          0.2,
          0.56,
          plan === 'cafe' ? 0x23382f : plan === 'books' ? 0x24443a : 0x2b2e30,
          'cone',
          'metal',
        );
        E.shape(ch, X + u, l + 0.1, Z + v, 0.57, 0.03, 0.57, GOLD, 'cyl', 'chrome');
      }
    } else if (T.lamp === 'drum') {
      const l = y + h - 0.62;
      bx(u, v, l + 0.2, 0.02, 0.3, 0.02, 0x2b2e30, 'metal', null);
      E.shape(ch, X + u, l, Z + v, 0.5, 0.22, 0.5, 0xffe6bd, 'cyl', 'glow');
      for (const k of [-1, 1]) E.shape(ch, X + u, l + k * 0.11, Z + v, 0.53, 0.025, 0.53, GOLD, 'cyl', 'chrome');
    } else if (T.lamp === 'crystal') {
      const l = y + h - 1.05;
      E.shape(ch, X + u, l + 0.36, Z + v, 0.03, 0.75, 0.03, GOLD, 'cyl', 'chrome');
      E.shape(ch, X + u, l, Z + v, 0.74, 0.05, 0.74, GOLD, 'cyl', 'chrome');
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        E.shape(
          ch,
          X + u + Math.cos(a) * 0.33,
          l + 0.1,
          Z + v + Math.sin(a) * 0.33,
          0.075,
          0.14,
          0.075,
          0xffe2b0,
          'ball',
          'glow',
        );
      }
      for (let k = 0; k < 3; k++)
        E.shape(
          ch,
          X + u,
          l - 0.07 - k * 0.08,
          Z + v,
          0.56 - k * 0.17,
          0.07,
          0.56 - k * 0.17,
          0xe8f0f2,
          'cyl',
          'chrome',
        );
    }
  }
  // Walls inside: panelling on both sides, and the moulding.
  for (const q of walls) {
    const at = (o, yy, w, t, d, c, m) =>
      q.alongX
        ? bx(q.u + o[0], q.v + o[1], yy, w, t, d, c, m, q.P)
        : bx(q.u + o[1], q.v + o[0], yy, d, t, w, c, m, q.P);
    for (const s of [-1, 1]) {
      if (q.bare && T.wall !== undefined) at([0, s * 0.067], q.cy, q.l, q.hh, 0.008, T.wall, 'paint');
      if (T.crown !== undefined) at([0, s * 0.1], top - 0.07 * deep, q.l, 0.14 * deep, 0.08, T.crown, C);
      if (q.head || !T.dado || T.dado[0] < 0.5 || q.l < 0.3) continue;
      const [H, c, k0] = T.dado,
        m = k0 === 'wood' && pale(c) ? 'paint' : k0,
        rich = k0 === 'wood';
      at([0, s * 0.07], y + H / 2, q.l, H, 0.014, c, m);
      at([0, s * 0.08], y + H + 0.02, q.l, 0.05, 0.045, rich ? c : 0xf4f2ea, 'wood');
      if (rich)
        for (const [o, w] of panel(q.l)) {
          if (w < 0.2) continue;
          for (const k of [-1, 1]) {
            at([o + (k * w) / 2, s * 0.079], y + H * 0.52, 0.035, H * 0.62, 0.016, lift(c), pale(c) ? 'paint' : 'wood');
            at([o, s * 0.079], y + H * (0.52 + k * 0.31), w, 0.035, 0.016, lift(c), pale(c) ? 'paint' : 'wood');
          }
        }
    }
  }
  // Outer walls: the same between the windows. game.js leaves the measures of the opening on each piece (p.inside).
  if (!curtainWall)
    for (const P of b.parts) {
      const q = P.inside;
      if (!q || P.level !== f) continue;
      // o along the wall, i metres into the room.
      const at = (o, yy, w, t, d, c, m, i = 0) => {
          if (w < 0.03 || t < 0.03) return;
          const n = 0.17 + i + d / 2;
          if (q.isX) E.box(ch, P.x - q.s * n, yy, P.z + o, d, t, w, c, P, m);
          else E.box(ch, P.x + o, yy, P.z - q.s * n, w, t, d, c, P, m);
        },
        side = (q.seg - q.ww) / 2,
        ends = (k) => k * (q.ww / 2 + side / 2),
        lim = top - y;
      if (T.wall !== undefined) {
        for (const k of [-1, 1]) at(ends(k), y + (q.lo + q.hi) / 2, side, q.hi - q.lo, 0.025, T.wall, 'paint');
        at(0, y + (q.hi + lim) / 2, q.seg, lim - q.hi, 0.025, T.wall, 'paint');
        if (q.lo > 0.1) at(0, y + q.lo / 2, q.seg, q.lo, 0.025, T.wall, 'paint');
      }
      const frame = T.crown ?? 0xe8e2d4;
      // A casing round the opening and a sill to lean on.
      if (q.lo < 3 && b.style !== 'industrial') {
        for (const k of [-1, 1])
          if (side > 0.12) at(k * (q.ww / 2 + 0.05), y + (q.lo + q.hi) / 2, 0.09, q.hi - q.lo + 0.1, 0.05, frame, C);
        at(0, y + q.hi + 0.05, q.ww + 0.2, 0.11, 0.06, frame, C);
      }
      if (!q.door && q.lo > 0.2) at(0, y + q.lo + 0.0, q.ww + 0.12, 0.04, 0.1, frame, C);
      if (T.dado) {
        const [H, c, k0] = T.dado,
          m = k0 === 'wood' && pale(c) ? 'paint' : k0,
          rich = k0 === 'wood',
          low = Math.min(H, q.lo > 0.1 ? q.lo - 0.03 : 0);
        if (low > 0.05) {
          at(0, y + low / 2, q.seg, low, 0.02, c, m, 0.025);
          if (rich && low > 0.35)
            for (const [o, w] of panel(q.seg, 1.1))
              for (const k of [-1, 1]) {
                at(o + (k * w) / 2, y + low * 0.52, 0.03, low * 0.6, 0.016, lift(c), pale(c) ? 'paint' : 'wood', 0.044);
                at(o, y + low * (0.52 + k * 0.3), w, 0.03, 0.016, lift(c), pale(c) ? 'paint' : 'wood', 0.044);
              }
        }
        if (H > q.lo)
          for (const k of [-1, 1]) {
            at(ends(k) + k * 0.05, y + (low + H) / 2, side - 0.1, H - low, 0.02, c, m, 0.025);
            at(ends(k) + k * 0.05, y + H + 0.02, side - 0.1, 0.05, 0.05, rich ? c : 0xf4f2ea, 'wood');
          }
        else at(0, y + H + 0.02, q.seg, 0.05, 0.05, rich ? c : 0xf4f2ea, 'wood');
      }
      // Curtains hang in folds beside the windows of homes and hotel rooms.
      if (T.curtain && !q.door && q.lo > 0.3) {
        const u0 = q.ww / 2,
          bot = Math.max(0.06, q.lo - 0.55),
          H = q.hi + 0.12 - bot;
        for (const k of [-1, 1])
          for (let i = 0; i < 5; i++) {
            const o = k * (u0 + 0.1 - i * 0.075),
              n = 0.17 + 0.085,
              w = 0.095,
              yy = y + bot + H / 2;
            E.shape(
              ch,
              P.x + (q.isX ? -q.s * n : o),
              yy,
              P.z + (q.isX ? o : -q.s * n),
              w,
              H,
              w,
              T.curtain,
              'cyl',
              'fabric',
              P,
            );
          }
        E.shape(
          ch,
          P.x - (q.isX ? q.s * 0.255 : 0),
          y + q.hi + 0.14,
          P.z - (q.isX ? 0 : q.s * 0.255),
          0.03,
          q.ww + 0.5,
          0.03,
          GOLD,
          'cyl',
          'chrome',
          P,
          q.isX ? Math.PI / 2 : 0,
          0,
          q.isX ? 0 : Math.PI / 2,
        );
      }
    }
  // The floor.
  if (T.floor) {
    const [k, c, m] = T.floor,
      flat = (u, v, w, d, q = c, o = 0) =>
        E.shape(ch, X + u, y + 0.0145 + o, Z + v, w, 1, d, q, 'plane', m, slab || null);
    if (k === 'band') {
      for (const [o, w] of [
        [0.55, 0.34],
        [1.02, 0.08],
      ])
        for (const s of [-1, 1]) {
          flat(0, s * (hd - o), hw * 2 - o * 2 + w, w);
          flat(s * (hw - o), 0, w, hd * 2 - o * 2 - w);
        }
    } else if (k === 'rug') {
      const z0 = b.liftZ - b.z + 1.7,
        z1 = hd - 1.3,
        w = hw * 2 - 2.6,
        d = z1 - z0;
      if (d > 3)
        for (const [i, q] of [c, GOLD, c].entries())
          flat(0, (z0 + z1) / 2, w - [0, 0.5, 0.7][i], d - [0, 0.5, 0.7][i], i === 2 ? lift(c, 0.86) : q, i * 0.0025);
    } else {
      const n = Math.round((hw * 2) / 0.9),
        q = Math.round((hd * 2) / 0.9),
        w = (hw * 2) / n,
        d = (hd * 2) / q;
      for (let i = 0; i < n; i++)
        for (let j = i % 2; j < q; j += 2) flat(-hw + (i + 0.5) * w, -hd + (j + 0.5) * d, w, d);
    }
  }
}
