// Neon signs. Shops hang one over the pavement and a small one in a window, with "OPEN" beside it while they are.
// strokes(), design(), burning() and hang() are pure and tested in tests/. Neon bends all of it into one mesh of glass tubes and one of boards.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';
import { light } from '../render/nightlights.js';

// ---------- Rules (pure) ----------
const RED = 0xff3b30,
  PINK = 0xff4fa0,
  BLUE = 0x3f8cff,
  CYAN = 0x46e6ff,
  GREEN = 0x3dff8a,
  AMBER = 0xffa030,
  GOLD = 0xffd04a,
  WHITE = 0xfff0dc,
  VIOLET = 0xa060ff;
// Letters of one stroke each where possible, on a grid of 4 by 6.
const L = {
  A: ['0 0 0 4 2 6 4 4 4 0', '0 2.4 4 2.4'],
  B: ['0 0 0 6 3 6 4 5.2 4 4 3 3.2 0 3.2', '3 3.2 4 2.3 4 .8 3 0 0 0'],
  C: ['4 5 3 6 1 6 0 5 0 1 1 0 3 0 4 1'],
  D: ['0 0 0 6 2.6 6 4 4.6 4 1.4 2.6 0 0 0'],
  E: ['4 6 0 6 0 0 4 0', '0 3.1 3 3.1'],
  F: ['4 6 0 6 0 0', '0 3.1 3 3.1'],
  G: ['4 5 3 6 1 6 0 5 0 1 1 0 3 0 4 1 4 2.8 2.3 2.8'],
  H: ['0 0 0 6', '4 0 4 6', '0 3.1 4 3.1'],
  I: ['2 0 2 6'],
  K: ['0 0 0 6', '4 6 0 2.6', '1.4 3.7 4 0'],
  L: ['0 6 0 0 4 0'],
  M: ['0 0 0 6 2 3 4 6 4 0'],
  N: ['0 0 0 6 4 0 4 6'],
  O: ['1 0 0 1 0 5 1 6 3 6 4 5 4 1 3 0 1 0'],
  P: ['0 0 0 6 3 6 4 5 4 3.8 3 2.8 0 2.8'],
  R: ['0 0 0 6 3 6 4 5 4 3.8 3 2.8 0 2.8', '2 2.8 4 0'],
  S: ['4 5 3 6 1 6 0 5 0 4 1 3.2 3 2.8 4 2 4 1 3 0 1 0 0 1'],
  T: ['0 6 4 6', '2 6 2 0'],
  U: ['0 6 0 1 1 0 3 0 4 1 4 6'],
  V: ['0 6 2 0 4 6'],
  W: ['0 6 .8 0 2 4 3.2 0 4 6'],
  X: ['0 0 4 6', '0 6 4 0'],
  Y: ['0 6 2 3 4 6', '2 3 2 0'],
};
const path = (s) => {
  const n = s.split(' ').map(Number),
    o = [];
  for (let i = 0; i < n.length; i += 2) o.push([n[i], n[i + 1]]);
  return o;
};
const arc = (x, y, r, a = 0, b = 360, ry = r) => {
  const n = Math.max(4, Math.ceil(Math.abs(b - a) / 24)),
    o = [];
  for (let i = 0; i <= n; i++) {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    o.push([x + Math.cos(t) * r, y + Math.sin(t) * ry]);
  }
  return o;
};
const wave = (x, y) => [0, 1, 2, 3, 4, 5, 6].map((i) => [x + Math.sin(i * 1.05) * 0.045, y + i * 0.045]);
// Pictures, about one unit in size around 0,0: [colour, points, group]. Groups 1 and 2 take turns; 0 is always on.
const petals = [0, 1, 2, 3, 4].map((i) => {
  const a = i * 72 + 90,
    t = (a * Math.PI) / 180;
  return [PINK, arc(Math.cos(t) * 0.24, Math.sin(t) * 0.24 + 0.12, 0.15)];
});
const ICONS = {
  cup: [
    [AMBER, path('-.34 .12 -.28 -.32 -.16 -.42 .12 -.42 .24 -.32 .30 .12 -.34 .12')],
    [AMBER, arc(0.29, -0.1, 0.14, 80, -90)],
    [WHITE, wave(-0.14, 0.2), 1],
    [WHITE, wave(0.1, 0.2), 2],
  ],
  loaf: [
    [GOLD, path('-.42 -.26 .42 -.26 .46 .04 .30 .24 -.30 .24 -.46 .04 -.42 -.26')],
    [AMBER, path('-.24 .16 -.14 -.10')],
    [AMBER, path('0 .16 .10 -.10')],
    [AMBER, path('.24 .16 .32 -.02')],
  ],
  fork: [
    [RED, arc(0, 0, 0.48)],
    [WHITE, path('-.16 -.30 -.16 .30')],
    [WHITE, path('-.27 .30 -.27 .10 -.16 .02 -.05 .10 -.05 .30')],
    [WHITE, path('.16 -.30 .16 .30 .27 .16 .27 -.02 .16 -.04')],
  ],
  fish: [
    [AMBER, path('.44 .02 .30 .20 .06 .27 -.18 .14 -.32 0 -.18 -.14 .06 -.25 .30 -.16 .44 .02')],
    [AMBER, path('-.32 0 -.48 .20 -.48 -.20 -.32 0')],
    [WHITE, arc(0.24, 0.06, 0.035)],
    [CYAN, path('.02 .16 -.04 0 .02 -.14')],
    [CYAN, arc(0.4, 0.36, 0.04), 1],
    [CYAN, arc(0.3, 0.46, 0.05), 2],
  ],
  book: [
    [GREEN, path('0 -.26 -.18 -.18 -.46 -.24 -.46 .22 -.18 .28 0 .20 0 -.26')],
    [GREEN, path('0 .20 .18 .28 .46 .22 .46 -.24 .18 -.18 0 -.26')],
    [WHITE, path('-.36 .10 -.12 .12')],
    [WHITE, path('.12 .12 .36 .10')],
  ],
  disc: [
    [VIOLET, arc(0, 0, 0.46)],
    [PINK, arc(0, 0, 0.33, 20, 160), 1],
    [PINK, arc(0, 0, 0.33, 200, 340), 1],
    [PINK, arc(0, 0, 0.33, 110, 250), 2],
    [PINK, arc(0, 0, 0.33, -70, 70), 2],
    [GOLD, arc(0, 0, 0.14)],
  ],
  apple: [
    [RED, path('0 .20 -.20 .28 -.38 .12 -.36 -.18 -.16 -.42 0 -.36 .16 -.42 .36 -.18 .38 .12 .20 .28 0 .20')],
    [GREEN, path('0 .22 .06 .42')],
    [GREEN, path('.06 .36 .22 .48 .30 .36 .06 .36')],
  ],
  hanger: [
    [PINK, path('0 .16 .46 -.20 -.46 -.20 0 .16 0 .26')],
    [PINK, arc(0, 0.35, 0.09, -90, 170)],
  ],
  bang: [
    [
      GOLD,
      Array.from({ length: 19 }, (_, i) => {
        const a = (i * Math.PI) / 9,
          r = i % 2 ? 0.27 : 0.5;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
    ],
    [RED, arc(0, 0, 0.12)],
  ],
  flower: [
    ...petals,
    [GOLD, arc(0, 0.12, 0.08)],
    [GREEN, path('0 -.18 0 -.50')],
    [GREEN, path('0 -.44 .18 -.30 .22 -.42 0 -.44')],
  ],
  scissors: [
    [CYAN, arc(-0.18, -0.32, 0.13)],
    [CYAN, arc(0.18, -0.32, 0.13)],
    [WHITE, path('-.10 -.20 .20 .46')],
    [WHITE, path('.10 -.20 -.20 .46')],
  ],
  washer: [
    [BLUE, path('-.40 -.46 -.40 .46 .40 .46 .40 -.46 -.40 -.46')],
    [CYAN, arc(0, -0.08, 0.27)],
    [WHITE, arc(-0.08, -0.12, 0.06), 1],
    [WHITE, arc(0.09, -0.02, 0.05), 2],
    [CYAN, path('-.28 .33 -.10 .33')],
  ],
  pad: [
    [CYAN, path('-.44 -.22 -.30 .18 .30 .18 .44 -.22 .30 -.28 .16 -.10 -.16 -.10 -.30 -.28 -.44 -.22')],
    [PINK, path('-.28 .04 -.12 .04')],
    [PINK, path('-.20 .12 -.20 -.04')],
    [GOLD, arc(0.18, 0.0, 0.035), 1],
    [GOLD, arc(0.27, 0.09, 0.035), 2],
  ],
  cross: [
    [
      GREEN,
      path(
        '-.14 .44 .14 .44 .14 .14 .44 .14 .44 -.14 .14 -.14 .14 -.44 -.14 -.44 -.14 -.14 -.44 -.14 -.44 .14 -.14 .14 -.14 .44',
      ),
    ],
  ],
  weights: [
    [GOLD, path('-.24 0 .24 0')],
    [GOLD, path('-.36 -.26 -.24 -.26 -.24 .26 -.36 .26 -.36 -.26')],
    [GOLD, path('.36 -.26 .24 -.26 .24 .26 .36 .26 .36 -.26')],
    [RED, path('-.47 -.14 -.47 .14')],
    [RED, path('.47 -.14 .47 .14')],
  ],
  moon: [
    [GOLD, [...arc(-0.06, 0, 0.4, 60, 300), ...arc(0.1, 0, 0.355, 262, 98)]],
    [WHITE, path('.30 .10 .30 .34'), 1],
    [WHITE, path('.18 .22 .42 .22'), 1],
    [WHITE, path('.34 -.28 .34 -.12'), 2],
    [WHITE, path('.26 -.20 .42 -.20'), 2],
  ],
  star: [
    [
      GOLD,
      Array.from({ length: 11 }, (_, i) => {
        const a = Math.PI / 2 + (i * Math.PI) / 5,
          r = i % 2 ? 0.2 : 0.48;
        return [Math.cos(a) * r, Math.sin(a) * r];
      }),
    ],
  ],
  tire: [
    [AMBER, arc(0, 0, 0.46)],
    [WHITE, arc(0, 0, 0.26)],
    ...[0, 1, 2, 3, 4].map((i) => {
      const a = (i * 72 * Math.PI) / 180;
      return [
        WHITE,
        [
          [Math.cos(a) * 0.08, Math.sin(a) * 0.08],
          [Math.cos(a) * 0.26, Math.sin(a) * 0.26],
        ],
      ];
    }),
  ],
};
// What each kind of shop shows: picture, word, colour of the word.
export const NEON = {
  cafe: ['cup', 'CAFE', RED],
  bakery: ['loaf', 'BREAD', AMBER],
  restaurant: ['fork', 'DINER', GOLD],
  aquarium: ['fish', 'OCEAN', CYAN],
  bookshop: ['book', 'BOOKS', CYAN],
  records: ['disc', 'VINYL', CYAN],
  grocery: ['apple', 'FRESH', GREEN],
  clothes: ['hanger', 'STYLE', WHITE],
  weapons: ['bang', 'BANG', RED],
  flowers: ['flower', 'BLOOM', PINK],
  barber: ['scissors', 'CUTS', RED],
  laundromat: ['washer', 'WASH', CYAN],
  arcade: ['pad', 'PLAY', PINK],
  clinic: ['cross', 'PHARMA', GREEN],
  gym: ['weights', 'GYM', CYAN],
  hotel: ['moon', 'HOTEL', RED],
  theatre: ['star', 'SHOW', PINK],
  garage: ['tire', 'REPAIR', BLUE],
};
// The tubes of a word, h metres high: [colour, points, group]. Upright signs have one letter under the other.
export function strokes(word, h, color, down = false) {
  const k = h / 6,
    out = [],
    step = 5.7 * k,
    w = (word.length - 1) * step + 4 * k;
  [...word].forEach((c, i) => {
    for (const s of L[c] || [])
      out.push([
        color,
        path(s).map(([x, y]) =>
          down
            ? [(x - 2) * k, (y - 3) * k + ((word.length - 1) / 2 - i) * 7.7 * k]
            : [x * k + i * step - w / 2, (y - 3) * k],
        ),
        0,
      ]);
  });
  return out;
}
const moved = (list, x, y, s = 1) => list.map(([c, p, g = 0]) => [c, p.map((q) => [q[0] * s + x, q[1] * s + y]), g]);
// All tubes of one sign, with the size of its board. kind: 'blade' (over the pavement), 'window' or 'open'.
const drawn = new Map();
export function design(use, kind) {
  const key = kind === 'open' ? kind : use + kind;
  let d = drawn.get(key);
  if (d) return d;
  const [icon, word, color] = NEON[use];
  if (kind === 'open')
    d = { w: 1.5, h: 0.66, tubes: [...strokes('OPEN', 0.3, RED), [BLUE, arc(0, 0, 0.74, 0, 360, 0.32), 0]] };
  else if (kind === 'window')
    d = {
      w: 1.4,
      h: 1.4,
      tubes: [
        ...moved(ICONS[icon], 0, 0.24, 0.82),
        ...strokes(word, 0.24, color).map(([c, p, g]) => [c, p.map(([x, y]) => [x, y - 0.44]), g]),
      ],
    };
  else {
    const H = word.length * 0.65,
      h = H + 1.35,
      w = 1.16,
      a = w / 2 - 0.07,
      b = h / 2 - 0.07,
      c = 0.16;
    d = {
      w,
      h,
      tubes: [
        ...moved(ICONS[icon], 0, h / 2 - 0.66, 0.86),
        ...moved(strokes(word, 0.5, color, true), 0, -h / 2 + H / 2 + 0.17),
        [
          color,
          [
            [-a + c, b],
            [a - c, b],
            [a, b - c],
            [a, -b + c],
            [a - c, -b],
            [-a + c, -b],
            [-a, -b + c],
            [-a, b - c],
            [-a + c, b],
          ],
          0,
        ],
      ],
    };
  }
  drawn.set(key, d);
  return d;
}
// How strongly a sign burns, 0 to 1. Signs over the pavement stay on until one, hotels all night; those in the window go out when the shop shuts.
export function burning(use, kind, hour, open) {
  if (kind === 'open') return open ? 1 : 0;
  if (kind === 'window') return open ? 1 : 0;
  const late = use === 'hotel';
  return hour >= 17 || hour < (late ? 6 : 1) ? 1 : open ? 0.55 : 0;
}
// Where the signs of a building go: [{kind, x, y, z, nx, nz (which way it faces), k (size), level, both}]. segments: how many windows wide a wall is; free: whether something stands at a place.
export function hang(b, segments, free = () => true) {
  if (!NEON[b.use]) return [];
  const out = [],
    south = b.z + b.d / 2,
    west = b.x - b.w / 2,
    n = segments(b.w, b.style),
    seg = b.w / n,
    door = Math.floor(n / 2),
    at = (i) => b.x - b.w / 2 + (i + 0.5) * seg,
    y = b.style === 'industrial' ? 2.5 : 2.02,
    fit = Math.min(1, (seg - 0.62) / 1.5);
  if (b.use !== 'theatre') {
    if (b.use !== 'garage')
      out.push({ kind: 'open', x: at(door - 1), y, z: south + 0.09, nx: 0, nz: 1, k: fit, level: 0 });
    if (b.use !== 'garage' || n > 4)
      out.push({
        kind: 'window',
        x: at(b.use === 'garage' ? door + 2 : door + 1),
        y,
        z: south + 0.09,
        nx: 0,
        nz: 1,
        k: fit * (b.style === 'industrial' ? 0.9 : 1),
        level: 0,
      });
  }
  const D = design(b.use, 'blade'),
    room = (b.n - 1) * 3.4 - 0.5,
    k = Math.min(1.1, room / D.h);
  if (b.n < 2 || k < 0.55 || b.style === 'garden') return out;
  const Y = 4.85 + (D.h * k) / 2;
  out.push({
    kind: 'blade',
    x: west + (b.variant % 2 ? 0.45 : b.w - 0.45),
    y: Y,
    z: south + 0.42 + (D.w * k) / 2,
    nx: 1,
    nz: 0,
    k,
    level: 1,
  });
  if (free(west - 2.5, b.z)) {
    const m = segments(b.d, b.style);
    out.push({
      kind: 'blade',
      x: west - 0.42 - (D.w * k) / 2,
      y: Y,
      z: b.z - b.d / 2 + (Math.max(1, Math.round(m * 0.35)) * b.d) / m,
      nx: 0,
      nz: 1,
      k,
      level: 1,
    });
  }
  return out;
}

// ---------- Drawing ----------
// A tube along points, as triangles: [positions, normals]. Corners share one ring, so the glass bends instead of breaking.
function bend(pts, r, sides) {
  const n = pts.length,
    closed = n > 3 && Math.hypot(pts[0][0] - pts[n - 1][0], pts[0][1] - pts[n - 1][1]) < 1e-4,
    P = [],
    N = [],
    rings = pts.map((p, i) => {
      const a = pts[i ? i - 1 : closed ? n - 2 : 0],
        b = pts[i < n - 1 ? i + 1 : closed ? 1 : n - 1],
        d = (q, s) => {
          const x = s[0] - q[0],
            y = s[1] - q[1],
            l = Math.hypot(x, y) || 1;
          return [x / l, y / l];
        },
        u = i || closed ? d(a, p) : d(p, b),
        v = i < n - 1 || closed ? d(p, b) : u;
      let tx = u[0] + v[0],
        ty = u[1] + v[1];
      const l = Math.hypot(tx, ty) || 1;
      tx /= l;
      ty /= l;
      const wide = Math.min(1.8, 1 / Math.max(0.4, tx * u[0] + ty * u[1]));
      return Array.from({ length: sides }, (_, j) => {
        const t = (j / sides) * Math.PI * 2,
          c = Math.cos(t),
          s = Math.sin(t);
        return [p[0] - ty * c * r * wide, p[1] + tx * c * r * wide, s * r, -ty * c, tx * c, s];
      });
    });
  const put = (q) => {
    P.push(q[0], q[1], q[2]);
    N.push(q[3], q[4], q[5]);
  };
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < sides; j++) {
      const a = rings[i][j],
        b = rings[i][(j + 1) % sides],
        c = rings[i + 1][j],
        d = rings[i + 1][(j + 1) % sides];
      for (const q of [a, b, c, b, d, c]) put(q);
    }
  return [P, N];
}
const LOOK = 0.5,
  NEAR = 70; // seconds between two looks at the streets; metres within which tubes are round
export class Neon {
  constructor(scene, E) {
    this.E = E;
    this.key = '';
    this.wait = 0;
    this.t = 0;
    this.signs = [];
    this.todo = null;
    this.lights = [];
    this.shapes = new Map();
    this.time = { value: 0 };
    this.group = new THREE.Group();
    scene.add(this.group);
    const mesh = (m) => {
      const g = new THREE.BufferGeometry();
      for (const [a, n] of [
        ['position', 3],
        ['normal', 3],
        ['color', 3],
        ['glow', 2],
      ])
        g.setAttribute(a, new THREE.BufferAttribute(new Float32Array(n * 3), n));
      const q = new THREE.Mesh(g, m);
      q.frustumCulled = false;
      this.group.add(q);
      return q;
    };
    const tube = new THREE.MeshBasicMaterial({ vertexColors: true });
    // glow: how strongly it burns, and its group. The gas is white-hot in the middle of the glass and coloured at its edge; unlit glass is milky.
    tube.onBeforeCompile = (s) => {
      s.uniforms.uN = U.night;
      s.uniforms.uB = this.time;
      s.vertexShader =
        'attribute vec2 glow;varying float vOn;varying vec3 vNo,vEy;uniform float uB;\n' +
        s.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvNo=normalize(mat3(modelViewMatrix)*normal);vEy=-mvPosition.xyz;float beat=smoothstep(-.35,.35,sin(uB*2.2));vOn=glow.x*(glow.y<.5?1.:mix(.12,1.,glow.y<1.5?beat:1.-beat));',
        );
      s.fragmentShader =
        'varying float vOn;varying vec3 vNo,vEy;uniform float uN;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          '#include <color_fragment>\nfloat face=clamp(dot(normalize(vNo),normalize(vEy)),0.,1.);vec3 off=mix(vec3(.42),vColor,.18)*mix(.9,.05,uN)*(.55+.45*face);diffuseColor.rgb=mix(off,(vColor*1.25+vec3(1.,.95,.9)*.55*pow(face,3.))*mix(1.5,2.3,uN),vOn);',
        );
    };
    tube.customProgramCacheKey = () => 'neon-tube';
    this.tubes = mesh(tube);
    this.boards = mesh(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.3 }));
    this.boards.receiveShadow = true;
  }
  // The tubes of a design as triangles, made once: positions, normals, colours, groups.
  shape(use, kind, sides) {
    const key = use + kind + sides;
    let s = this.shapes.get(key);
    if (s) return s;
    const p = [],
      n = [],
      c = [],
      g = [],
      C = new THREE.Color(),
      r = kind === 'blade' ? 0.026 : 0.015;
    for (const [color, pts, group] of design(use, kind).tubes) {
      const [a, b] = bend(pts, r, sides);
      C.set(color);
      for (let i = 0; i < a.length; i += 3) {
        p.push(a[i], a[i + 1], a[i + 2]);
        n.push(b[i], b[i + 1], b[i + 2]);
        c.push(C.r, C.g, C.b);
        g.push(group || 0);
      }
    }
    this.shapes.set(key, (s = { p, n, c, g }));
    return s;
  }
  // Every sign of the loaded blocks. In detailed ones each hangs on a piece of the wall, and a small one behind a pane goes with it.
  look(chunks) {
    const out = [];
    for (const ch of chunks.values()) {
      if (!ch.l?.bs || !ch.group) continue;
      const all = ch.l.bs;
      ch.neon ||= all.flatMap((b) =>
        hang(
          b,
          this.E.segmentsOf,
          (x, z) => !all.some((o) => o !== b && Math.abs(x - o.x) < o.w / 2 + 0.6 && Math.abs(z - o.z) < o.d / 2),
        ).map((s) => {
          let p = null,
            pane = null;
          if (ch.detail) {
            let best = 9;
            for (const q of ch.parts)
              if (
                q.b &&
                q.level === s.level &&
                (q.name === 'Storefront facade' || q.name === 'Facade panel') &&
                q.b.x === b.x &&
                q.b.z === b.z
              ) {
                const d = Math.hypot(q.x - s.x, q.z - s.z);
                if (d < best) {
                  best = d;
                  p = q;
                }
              }
            if (s.level === 0)
              pane = p?.entries.find((e) => e.batch.mat === 'glass' || e.batch.mat === 'window') || null;
          }
          return { ...s, use: b.use, p, pane, ch, made: [] };
        }),
      );
      if (ch.group.visible || this.E.fold?.on)
        for (const s of ch.neon)
          if ((s.level || ch.detail) && (!ch.detail || (s.p?.alive && !s.pane?.broken))) out.push(s);
    }
    return out;
  }
  // One sign where it hangs, made once: its tubes and its board, ready to be joined with the others.
  make(s, near) {
    const D = design(s.use, s.kind),
      g = this.shape(s.use, s.kind, near ? 6 : 3),
      blade = s.kind === 'blade',
      T = { position: [], normal: [], color: [], glow: [] },
      B = { position: [], normal: [], color: [] };
    const box = (u0, u1, v0, v1, w0, w1, c) => {
      const o = [(u0 + u1) / 2, (v0 + v1) / 2, (w0 + w1) / 2],
        h = [(u1 - u0) / 2, (v1 - v0) / 2, (w1 - w0) / 2];
      for (let a = 0; a < 3; a++)
        for (const k of [-1, 1]) {
          const i = (a + 1) % 3,
            j = (a + 2) % 3,
            n = [0, 0, 0];
          n[a] = k;
          for (const [x, y] of [
            [-1, -1],
            [1, -1],
            [1, 1],
            [-1, -1],
            [1, 1],
            [-1, 1],
          ]) {
            const q = [...o];
            q[a] += k * h[a];
            q[i] += x * h[i] * k;
            q[j] += y * h[j];
            this.place(s, ...q, B.position);
            this.place(s, ...n, B.normal, true);
            B.color.push(...c);
          }
        }
    };
    for (const side of blade ? [1, -1] : [1]) {
      const f = { ...s, nx: s.nx * side, nz: s.nz * side },
        off = blade ? 0.13 : 0;
      for (let i = 0; i < g.p.length; i += 3) {
        this.place(f, g.p[i] * s.k, g.p[i + 1] * s.k, g.p[i + 2] * s.k + off, T.position);
        this.place(f, g.n[i], g.n[i + 1], g.n[i + 2], T.normal, true);
        T.color.push(g.c[i], g.c[i + 1], g.c[i + 2]);
        T.glow.push(1, g.g[i / 3]);
      }
    }
    if (blade) {
      const w = (D.w * s.k) / 2,
        h = (D.h * s.k) / 2;
      box(-w, w, -h, h, -0.075, 0.075, [0.012, 0.013, 0.018]);
      for (const v of [-1, 1]) box(-w - 0.02, w + 0.02, v * h - 0.03, v * h + 0.03, -0.1, 0.1, [0.2, 0.21, 0.23]);
      for (const v of [-0.62, 0.62]) box(0, w + 0.26, v * h - 0.03, v * h + 0.03, -0.03, 0.03, [0.05, 0.05, 0.06]);
    }
    const solid = (o) => {
      for (const k in o) o[k] = new Float32Array(o[k]);
      return o;
    };
    return { T: solid(T), B: solid(B) };
  }
  // All signs in one mesh, each as bright as it burns at this hour.
  join(list) {
    this.lights = [];
    for (const s of list) {
      if (s.on < 0.1) continue;
      const c = NEON[s.use][2];
      if (s.kind === 'blade')
        for (const k of [1, -1])
          this.lights.push(light(s.x + s.nx * k * 0.7, s.y, s.z + s.nz * k * 0.7, 11, c, 4.6 * s.on, 0.1));
      else if (s.near)
        this.lights.push(light(s.x, s.y, s.z + s.nz * 0.4, 4.5, s.kind === 'open' ? RED : c, 3.2 * s.on, 0.06));
    }
    for (const [m, k] of [
      [this.tubes, 'T'],
      [this.boards, 'B'],
    ]) {
      const parts = list.map((s) => s.made[s.near][k]),
        n = parts.reduce((t, p) => t + p.position.length / 3, 0),
        g = new THREE.BufferGeometry();
      m.geometry.dispose();
      m.geometry = g;
      m.visible = n > 0;
      for (const [a, z] of [['position', 3], ['normal', 3], ['color', 3], ...(k === 'T' ? [['glow', 2]] : [])]) {
        const q = new Float32Array(n * z);
        let i = 0;
        parts.forEach((p, j) => {
          q.set(p[a], i);
          if (a === 'glow') for (let e = i; e < i + p[a].length; e += 2) q[e] = list[j].on;
          i += p[a].length;
        });
        g.setAttribute(a, new THREE.BufferAttribute(q, z));
      }
    }
  }
  // From a sign's own directions (right, up, towards the reader) to the city's.
  place(s, u, v, w, out, turn = false) {
    const x = u * s.nz + w * s.nx,
      z = -u * s.nx + w * s.nz;
    out.push(turn ? x : s.x + x, turn ? v : s.y + v, turn ? z : s.z + z);
  }
  // show: whether there is a street to see. calm: nothing takes turns, for players who asked for less motion.
  update(dt, { chunks, eye, hour, isOpen, show, calm }) {
    this.group.visible = show;
    if (!show) return;
    this.t += dt;
    this.time.value = calm ? 0 : this.t % 2856;
    // New signs are made nearest first, a few milliseconds per frame, and what is ready is shown twice a second.
    const due = (this.wait -= dt) <= 0;
    if (this.todo) {
      const end = performance.now() + 3;
      let s;
      while ((s = this.todo.find((q) => !q.made[q.near]))) {
        s.made[s.near] = this.make(s, s.near);
        if (performance.now() > end) break;
      }
      if (s && !due) return;
      this.wait = LOOK;
      this.join((this.signs = this.todo.filter((q) => q.made[q.near])));
      if (this.signs.length === this.todo.length) this.todo = null;
      return;
    }
    if (!due) return;
    this.wait = LOOK;
    const list = this.look(chunks);
    let key = '';
    for (const s of list) {
      s.near = +(Math.hypot(s.x - eye.x, s.z - eye.z) < NEAR);
      s.on = burning(s.use, s.kind, hour, isOpen(s.use, hour));
      key += s.ch.key + s.kind + Math.round(s.x) + s.near + s.on + ',';
    }
    if (key !== this.key) {
      this.key = key;
      const d = (s) => Math.hypot(s.x - eye.x, s.z - eye.z);
      this.todo = list.sort((a, b) => d(a) - d(b));
    }
  }
}
