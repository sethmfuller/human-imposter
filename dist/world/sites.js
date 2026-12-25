// Building sites: a fence, a digger, a frame that grows by a storey a day, a stair to climb, a tower crane, and scaffolding once the walls close.
// When and where is decided by change.js. Pure: well(), flight(). frame(), scaffold() and farSite() build; Sites moves cranes and diggers and sends the builders.
import * as THREE from '../vendor/three/three.module.min.js';
import { named } from '../buildings/embassy.js';
import { USES } from '../buildings/purposes.js';
import { merge, at as M, BOX, CYL } from '../vehicles/models.js';
const ORANGE = 0xe2762a,
  YELLOW = 0xe8b32a,
  STEEL = 0x5d6468,
  RAW = 0xb3b0a8,
  WOOD = 0xb98f5c,
  BLUE = 0x2f5f8f,
  IN = 2.1,
  TAU = Math.PI * 2;
export const WELL = [2.5, 5.2],
  RISE = 0.284; // width and length of the opening for the stairs; metres per step
// The opening for the stairs in every slab, in the corner at the back on the right. x0..z1 is the slab.
export const well = (x0, x1, z0, z1) => ({
  x0: x1 - WELL[0] - 0.35,
  x1: x1 - 0.35,
  z0: Math.max(z0 + 1.3, (z0 + z1) / 2 - WELL[1] / 2),
  z1: Math.max(z0 + 1.3, (z0 + z1) / 2 - WELL[1] / 2) + WELL[1],
});
// The steps from one storey to the next: [x, height of the top, z, depth]. Every other flight goes back beside the one before.
export function flight(w, f, y, h) {
  const n = Math.ceil(h / RISE),
    d = (w.z1 - w.z0) / (n - 1),
    L = [],
    x = (w.x0 + w.x1) / 2 + ((f % 2 ? 1 : -1) * WELL[0]) / 4;
  for (let i = 1; i < n; i++) {
    const z = w.z0 + (i - 0.5) * d;
    L.push([x, y + (h * i) / n, f % 2 ? w.z0 + w.z1 - z : z, d]);
  }
  return L;
}
let paint = null;
export const sitePaint = () =>
  (paint ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.15 }));
const outline = (b) => [b.x - b.w / 2, b.x + b.w / 2, b.z - b.d / 2, b.z + b.d / 2];
// ---------- The crane ----------
function crane(ch, b, top, seed, detail) {
  const x = b.x - b.w / 2 + 1.05,
    z = b.z - b.d / 2 + 1.05,
    H = top + 9,
    L = [],
    y = YELLOW,
    W = 0.62;
  const bar = (ax, ay, az, bx, by, bz, t, c = y) => {
    const l = Math.hypot(bx - ax, by - ay, bz - az),
      q = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        new THREE.Vector3((bx - ax) / l, (by - ay) / l, (bz - az) / l),
      );
    return {
      g: BOX,
      m: new THREE.Matrix4().compose(
        new THREE.Vector3((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2),
        q,
        new THREE.Vector3(t, l, t),
      ),
      c,
    };
  };
  for (const i of [-1, 1]) for (const k of [-1, 1]) L.push({ g: BOX, m: M(i * W, H / 2, k * W, 0.16, H, 0.16), c: y });
  for (let h = 0, n = 0; h < H - 1.4; h += 1.5, n++) {
    const s = n % 2 ? 1 : -1;
    for (const k of [-1, 1]) {
      L.push(bar(-W * s, h, k * W, W * s, h + 1.5, k * W, 0.07), bar(k * W, h, -W * s, k * W, h + 1.5, W * s, 0.07));
      L.push(
        { g: BOX, m: M(0, h, k * W, W * 2, 0.07, 0.07), c: y },
        { g: BOX, m: M(k * W, h, 0, 0.07, 0.07, W * 2), c: y },
      );
    }
  }
  L.push({ g: BOX, m: M(0, 0.3, 0, 2.0, 0.7, 2.0), c: RAW });
  const T = [
      { g: CYL, m: M(0, 0.2, 0, 1.7, 0.4, 1.7), c: STEEL },
      { g: BOX, m: M(0.95, 0.95, 0.55, 0.95, 1.4, 1.2), c: 0xf0eee6 },
      { g: BOX, m: M(0.95, 1.15, 1.17, 0.86, 0.8, 0.04), c: 0x24323a },
    ],
    A = 22,
    B = 7.5,
    U = 1.25;
  // The arm points along +z; behind it hang the weights.
  for (const i of [-1, 1]) T.push({ g: BOX, m: M(i * 0.45, U, (A - B) / 2, 0.12, 0.12, A + B), c: y });
  T.push({ g: BOX, m: M(0, U + 0.95, A / 2, 0.13, 0.13, A), c: y });
  for (let s = 0, n = 0; s < A - 0.5; s += 1.5, n++)
    for (const i of [-1, 1]) {
      T.push(bar(i * 0.45, U, s, 0, U + 0.95, s + 0.75, 0.05), bar(0, U + 0.95, s + 0.75, i * 0.45, U, s + 1.5, 0.05));
      if (i > 0) T.push({ g: BOX, m: M(0, U, s, 0.9, 0.06, 0.06), c: y });
    }
  T.push(
    bar(-0.4, U, 0, 0, U + 4.2, 0, 0.11),
    bar(0.4, U, 0, 0, U + 4.2, 0, 0.11),
    bar(0, U + 4.2, 0, 0, U + 0.95, A * 0.62, 0.045, STEEL),
    bar(0, U + 4.2, 0, 0, U, -B + 0.6, 0.045, STEEL),
  );
  for (let i = 0; i < 3; i++) T.push({ g: BOX, m: M(0, U - 0.75, -B + 0.6 + i * 0.75, 1.5, 1.7, 0.62), c: RAW });
  const g = new THREE.Group(),
    mast = merge(L),
    arm = merge(T);
  g.position.set(x, 0.2, z);
  const add = (p, q, m = sitePaint()) => {
    const o = new THREE.Mesh(q, m);
    o.castShadow = detail;
    o.receiveShadow = true;
    p.add(o);
    (ch.own ||= []).push(q);
    return o;
  };
  add(g, mast);
  const turn = new THREE.Group();
  turn.position.y = H;
  g.add(turn);
  add(turn, arm);
  const hook = new THREE.Group();
  turn.add(hook);
  const rope = add(hook, merge([{ g: CYL, m: M(0, -0.5, 0, 0.035, 1, 0.035), c: 0x24282b }])),
    load = add(
      hook,
      merge([
        { g: BOX, m: M(0, -0.15, 0, 0.34, 0.42, 0.34), c: YELLOW },
        { g: BOX, m: M(0, -1.55, 0, 2.2, 0.1, 1.2), c: WOOD },
        { g: BOX, m: M(0, -1.2, 0, 1.9, 0.62, 1.0), c: 0xa5563e },
        bar(-1, -1.5, 0.5, 0, -0.3, 0, 0.03, 0x24282b),
        bar(1, -1.5, -0.5, 0, -0.3, 0, 0.03, 0x24282b),
        bar(-1, -1.5, -0.5, 0, -0.3, 0, 0.03, 0x24282b),
        bar(1, -1.5, 0.5, 0, -0.3, 0, 0.03, 0x24282b),
      ]),
    );
  hook.position.set(0, U - 0.1, A * 0.6);
  ch.group.add(g);
  return { x, z, H, turn, hook, rope, load, seed, low: H - top - 2.5 };
}
// A digger that works through a heap.
function digger(ch, p, x, z, yaw) {
  const g = new THREE.Group(),
    y = YELLOW,
    k = 0x24282b,
    mk = (L, parent) => {
      const q = merge(L),
        o = new THREE.Mesh(q, sitePaint());
      o.castShadow = o.receiveShadow = true;
      parent.add(o);
      (ch.own ||= []).push(q);
      return o;
    };
  g.position.set(x, 0.2, z);
  g.rotation.y = yaw;
  mk(
    [-1, 1]
      .flatMap((s) => [
        { g: BOX, m: M(s * 1.0, 0.42, 0, 0.52, 0.62, 3.0), c: k },
        ...[-1, 1].map((e) => ({ g: CYL, m: M(s * 1.0, 0.42, e * 1.5, 0.62, 0.52, 0.62, 0, 0, Math.PI / 2), c: k })),
        ...Array.from({ length: 9 }, (_, i) => ({
          g: BOX,
          m: M(s * 1.0, 0.75, -1.4 + i * 0.35, 0.54, 0.05, 0.12),
          c: 0x3d4245,
        })),
      ])
      .concat({ g: BOX, m: M(0, 0.55, 0, 1.6, 0.35, 1.6), c: STEEL }),
    g,
  );
  const top = new THREE.Group();
  top.position.y = 0.82;
  g.add(top);
  mk(
    [
      { g: BOX, m: M(0.1, 0.55, -0.75, 2.1, 0.95, 1.7), c: y },
      { g: BOX, m: M(0.1, 1.05, -1.1, 1.9, 0.1, 0.9), c: k },
      { g: BOX, m: M(-0.58, 0.85, 0.65, 0.95, 1.6, 1.35), c: y },
      { g: BOX, m: M(-0.58, 1.12, 1.33, 0.82, 0.85, 0.03), c: 0x1d2c34 },
      { g: BOX, m: M(-1.06, 1.12, 0.65, 0.03, 0.75, 1.0), c: 0x1d2c34 },
      { g: BOX, m: M(-0.1, 1.12, 0.65, 0.03, 0.75, 1.0), c: 0x1d2c34 },
      { g: CYL, m: M(0.75, 1.35, -1.2, 0.13, 0.7, 0.13), c: k },
    ],
    top,
  );
  const boom = new THREE.Group();
  boom.position.set(0.35, 0.55, 0.75);
  top.add(boom);
  mk(
    [
      { g: BOX, m: M(0, 0, 1.35, 0.36, 0.46, 2.8, -0.0), c: y },
      { g: CYL, m: M(0, -0.32, 1.0, 0.13, 1.7, 0.13, Math.PI / 2), c: 0xc4c8ca },
    ],
    boom,
  );
  const stick = new THREE.Group();
  stick.position.set(0, 0, 2.7);
  boom.add(stick);
  mk(
    [
      { g: BOX, m: M(0, -0.95, 0, 0.28, 2.1, 0.34), c: y },
      { g: CYL, m: M(0, -0.55, -0.28, 0.11, 1.2, 0.11), c: 0xc4c8ca },
      { g: BOX, m: M(0, -2.15, -0.25, 0.95, 0.55, 0.55), c: STEEL },
      { g: BOX, m: M(0, -2.42, -0.02, 0.95, 0.12, 0.35, 0.5), c: STEEL },
    ],
    stick,
  );
  ch.group.add(g);
  p?.extra.push(g);
  return { top, boom, stick, g };
}
// ---------- The plot ----------
function fence(E, ch, b, r) {
  const [x0, x1, z0, z1] = outline(b),
    gate = b.x,
    H = 2.3,
    colour = [0x2f6d62, 0x355a80, 0x8a3f34, 0xd9d3c4][b.variant % 4],
    posters = [];
  for (const [side, a0, a1, c] of [
    ['s', x0, x1, z1],
    ['n', x0, x1, z0],
    ['w', z0, z1, x0],
    ['e', z0, z1, x1],
  ]) {
    const n = Math.round((a1 - a0) / 2.44),
      w = (a1 - a0) / n,
      h = side === 's' || side === 'n',
      out = side === 's' || side === 'e' ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const m = a0 + (i + 0.5) * w;
      if (side === 's' && Math.abs(m - gate) < 2.5) continue;
      named(
        ch,
        `${b.i}.fence.${side}${i}`,
        () => {
          const x = h ? m : c,
            z = h ? c : m,
            p = E.part(ch, 'Site fence', x, 0.15 + H / 2, z, h ? w : 0.12, H, h ? 0.12 : w, colour, { kind: 'prop' }),
            box = (u, y, v, ww, hh, dd, q, mat) =>
              E.box(ch, h ? x + u : x + v, y, h ? z + v : z + u, h ? ww : dd, hh, h ? dd : ww, q, p, mat);
          box(0, 0.15 + H / 2, 0, w - 0.02, H, 0.05, colour, 'planks');
          box(0, H + 0.02, 0, w, 0.1, 0.1, 0xe9e4d8, 'plain');
          for (const y of [0.6, 1.8]) box(0, y, -out * 0.06, w, 0.09, 0.07, WOOD, 'wood');
          box(w / 2 - 0.05, 0.15 + H / 2, -out * 0.09, 0.09, H, 0.09, WOOD, 'wood');
          box(0, 0.62, out * 0.028, w - 0.02, 0.16, 0.006, i % 2 ? 0xf2efe6 : ORANGE, 'plain');
          if (w > 1.9)
            posters.push({
              x: x + (h ? 0 : out * 0.036),
              z: z + (h ? out * 0.036 : 0),
              y: 1.42,
              rot: h ? (out > 0 ? 0 : Math.PI) : (out * Math.PI) / 2,
              w: 1.0,
              h: 1.5,
              p,
            });
        },
        'site',
      );
    }
  }
  for (const s of [-1, 1])
    named(
      ch,
      `${b.i}.gate${s}`,
      () => {
        const p = E.part(ch, 'Site gate', gate + s * 2.5, 1.4, z1 + 0.9, 0.12, 2.4, 1.9, STEEL, { kind: 'prop' });
        for (let i = 0; i < 9; i++)
          E.shape(ch, p.x, 1.4, z1 + 0.05 + i * 0.21, 0.035, 2.3, 0.035, 0xb9bec0, 'cyl', 'metal', p);
        for (const y of [0.3, 2.5]) E.box(ch, p.x, y, z1 + 0.9, 0.06, 0.07, 1.85, 0xb9bec0, p, 'metal');
      },
      'site',
    );
  return posters;
}
const heap = (E, ch, b, name, x, z, w, h, d, c) =>
  named(
    ch,
    b.i + '.' + name,
    () => {
      const p = E.part(ch, 'Heap of earth', x, 0.15 + h / 2, z, w * 0.8, h, d * 0.8, c, { kind: 'prop' });
      for (const [u, v, k] of [
        [0, 0, 1],
        [0.24, 0.12, 0.66],
        [-0.25, -0.1, 0.7],
        [0.05, -0.28, 0.55],
      ])
        E.shape(ch, x + u * w, 0.12, z + v * d, w * k, h * k * 1.9, d * k, c, 'sphere', 'gravel', p);
    },
    'site',
  );
function yard(E, ch, b, r, S) {
  const [x0, x1, z0, z1] = outline(b),
    put = (name, label, x, y, z, w, h, d, make) =>
      named(
        ch,
        b.i + '.' + name,
        () => {
          const p = E.part(ch, label, x, y, z, w, h, d, STEEL, { kind: 'prop' });
          make(p);
          return p;
        },
        'site',
      ),
    bx = (p, x, y, z, w, h, d, c, m = 'metal') => E.box(ch, x, y, z, w, h, d, c, p, m);
  // The office: a steel cabin at the back, with a window behind which nobody has seen anybody.
  const cx = x0 + 4.0;
  put('cabin', 'Site office', cx, 1.4, z1 - 1.35, 3.4, 2.5, 2.0, (p) => {
    bx(p, cx, 1.42, z1 - 1.35, 3.4, 2.4, 2.0, 0xe4e0d4, 'corrugated' in E.mats ? 'corrugated' : 'metal');
    bx(p, cx, 2.66, z1 - 1.35, 3.5, 0.1, 2.1, BLUE);
    bx(p, cx, 0.24, z1 - 1.35, 3.5, 0.12, 2.1, BLUE);
    bx(p, cx - 0.7, 1.6, z1 - 0.34, 1.1, 0.8, 0.03, 0x24323a, 'cglass');
    bx(p, cx + 0.95, 1.22, z1 - 0.34, 0.8, 1.95, 0.03, 0x4a5a66);
    for (const k of [-1.72, 1.72]) bx(p, cx + k, 1.42, z1 - 1.35, 0.08, 2.45, 2.05, BLUE);
  });
  E.sign(ch, 'SITE OFFICE', cx + 0.95, 2.38, z1 - 0.31, 0.8, 0.18, '#22262b', '#f5e8c8');
  const tx = x1 - 1.15;
  put('loo', 'Portable toilet', tx, 1.3, z1 - 1.15, 1.15, 2.3, 1.15, (p) => {
    bx(p, tx, 1.28, z1 - 1.15, 1.12, 2.2, 1.12, 0x2f7aa5, 'paint');
    bx(p, tx, 2.44, z1 - 1.15, 1.2, 0.14, 1.2, 0xeef0ee, 'paint');
    bx(p, tx, 1.25, z1 - 0.57, 0.86, 1.95, 0.03, 0x3a8ab8, 'paint');
    bx(p, tx + 0.3, 1.3, z1 - 0.545, 0.05, 0.16, 0.03, 0xd8dbdc);
  });
  const mx = x1 - 3.4;
  put('mixer', 'Cement mixer', mx, 0.85, z1 - 1.3, 1.0, 1.4, 1.1, (p) => {
    E.shape(ch, mx, 1.05, z1 - 1.3, 0.86, 1.0, 0.86, ORANGE, 'cyl', 'metal', p, 0.55);
    E.shape(ch, mx, 1.42, z1 - 1.07, 0.55, 0.42, 0.55, ORANGE, 'cone', 'metal', p, 0.55);
    for (const k of [-1, 1]) bx(p, mx + k * 0.42, 0.5, z1 - 1.3, 0.07, 0.8, 0.07, STEEL);
    bx(p, mx, 0.24, z1 - 1.3, 1.0, 0.07, 0.9, STEEL);
  });
  S.posts.push({ x: mx - 0.95, y: 0.16, z: z1 - 1.3, yaw: Math.PI / 2, act: 'operate' });
}
// Everything up to the day on which the walls close.
export function frame(E, ch, b, GF, FH) {
  const r = E.rand(b.seed + 77),
    [x0, x1, z0, z1] = outline(b),
    q = b.site,
    S = { b, x: b.x, z: b.z, posts: [], stage: q.phase },
    fx0 = x0 + IN,
    fx1 = x1 - IN,
    fz0 = z0 + IN,
    fz1 = z1 - 3.1,
    top = 0.2 + (q.up ? GF + (q.up - 1) * FH : 0);
  E.box(ch, b.x, 0.155, b.z, b.w - 0.05, 0.03, b.d - 0.05, 0x9c8a6c, null, 'gravel');
  S.posters = fence(E, ch, b, r);
  yard(E, ch, b, r, S);
  E.sign(
    ch,
    q.use === 'office'
      ? 'HERE WE BUILD ' + q.of + ' FLOORS OF DESKS'
      : q.use === 'factory'
        ? 'HERE WE BUILD A PLACE THAT BUILDS'
        : 'HERE WE BUILD ROOM FOR CRATES',
    b.x + Math.min(5.1, b.w / 2 - 2.2),
    2.95,
    z1 + 0.08,
    4.2,
    0.8,
    '#d8a21c',
    '#22262b',
  );
  S.crane = crane(ch, b, Math.max(12, GF + (q.of - 1) * FH), b.seed % 97, true);
  named(
    ch,
    b.i + '.crane',
    () => {
      const p = E.part(ch, 'Crane foot', S.crane.x, 1.6, S.crane.z, 1.5, 2.9, 1.5, YELLOW, { kind: 'prop' });
      void p;
    },
    'site',
  );
  if (!q.up) {
    heap(E, ch, b, 'earth', b.x + b.w * 0.18, b.z - b.d * 0.12, 5.4, 2.0, 4.4, 0x7d6547);
    heap(E, ch, b, 'rubble', b.x - b.w * 0.2, b.z + b.d * 0.1, 3.6, 1.1, 3.0, 0x9a9184);
    named(
      ch,
      b.i + '.digger',
      () => {
        const x = b.x - 1.2,
          z = b.z - b.d * 0.14,
          p = E.part(ch, 'Digger', x, 1.4, z, 2.6, 2.6, 3.2, YELLOW, { kind: 'prop' });
        E.box(ch, x, 0.24, z, 0.05, 0.05, 0.05, STEEL, p, 'metal');
        S.digger = digger(ch, p, x, z, Math.PI / 2);
      },
      'site',
    );
    S.posts.push(
      { x: b.x + 0.4, y: 0.16, z: b.z + b.d * 0.2, yaw: Math.PI, act: 'point' },
      { x: b.x - b.w * 0.2, y: 0.16, z: b.z + b.d * 0.1 + 2.2, yaw: Math.PI, act: 'sweep' },
      { x: b.x + 1.8, y: 0.16, z: b.z + b.d * 0.22, yaw: -2.6, act: 'look' },
    );
    return S;
  }
  const W = well(fx0, fx1, fz0, fz1),
    nx = Math.max(1, Math.round((fx1 - fx0) / 5.2)),
    nz = Math.max(1, Math.round((fz1 - fz0) / 5.2)),
    level = (f) => 0.2 + (f ? GF + (f - 1) * FH : 0);
  for (let f = 0; f < q.up; f++) {
    const y = level(f),
      Y = level(f + 1),
      h = Y - y - 0.24,
      last = f === q.up - 1;
    for (let i = 0; i <= nx; i++)
      for (let j = 0; j <= nz; j++) {
        const x = fx0 + 0.3 + ((fx1 - fx0 - 0.6) * i) / nx,
          z = fz0 + 0.3 + ((fz1 - fz0 - 0.6) * j) / nz;
        if (x > W.x0 - 0.3 && x < W.x1 + 0.1 && z > W.z0 - 0.3 && z < W.z1 + 0.3) continue;
        named(
          ch,
          `${b.i}.${f}.column${i}.${j}`,
          () => {
            const p = E.part(ch, 'Concrete column', x, y + h / 2, z, 0.42, h, 0.42, RAW, { kind: 'prop', level: f });
            E.box(ch, x, y + h / 2, z, 0.42, h, 0.42, RAW, p, 'concrete');
            if (last)
              for (const u of [-0.13, 0.13])
                for (const v of [-0.13, 0.13])
                  E.shape(ch, x + u, Y + 0.42, z + v, 0.025, 0.85, 0.025, 0x7a4a34, 'cyl', 'metal', p);
          },
          'site',
        );
      }
    // The slab, with the opening for the stairs left out.
    [
      [fx0, W.x0, fz0, fz1],
      [W.x0, W.x1, fz0, W.z0],
      [W.x0, W.x1, W.z1, fz1],
      [W.x1, fx1, fz0, fz1],
    ].forEach(([a, c, d, e], i) => {
      const w = c - a,
        t = e - d;
      if (w < 0.05 || t < 0.05) return;
      named(
        ch,
        `${b.i}.${f}.slab${i}`,
        () => {
          const x = (a + c) / 2,
            z = (d + e) / 2,
            p = E.part(ch, 'Raw slab', x, Y - 0.12, z, w, 0.24, t, RAW, { solid: false, kind: 'slab', level: f + 1 });
          E.floor(ch, x, Y - 0.12, z, w, 0.24, t, RAW, 'concrete', p);
        },
        'site',
      );
    });
    // Rails with a net along the edges, and round the stairs.
    const rail = (name, x, z, w, d) =>
      named(
        ch,
        `${b.i}.${f}.rail.${name}`,
        () => {
          const p = E.part(ch, 'Safety rail', x, Y + 0.55, z, w, 1.1, d, ORANGE, { kind: 'prop', level: f + 1 }),
            l = Math.max(w, d),
            alongX = w > d;
          for (const yy of [0.55, 1.05])
            E.box(ch, x, Y + yy, z, alongX ? l : 0.05, 0.05, alongX ? 0.05 : l, YELLOW, p, 'metal');
          E.box(ch, x, Y + 0.1, z, alongX ? l : 0.03, 0.18, alongX ? 0.03 : l, WOOD, p, 'wood');
          E.box(ch, x, Y + 0.36, z, alongX ? l : 0.012, 0.34, alongX ? 0.012 : l, ORANGE, p, 'plain');
          for (let u = -l / 2 + 0.1; u <= l / 2; u += Math.max(1.2, (l - 0.2) / Math.ceil((l - 0.2) / 2.2)))
            E.shape(ch, alongX ? x + u : x, Y + 0.55, alongX ? z : z + u, 0.05, 1.1, 0.05, STEEL, 'cyl', 'metal', p);
        },
        'site',
      );
    rail('n', (fx0 + fx1) / 2, fz0 + 0.06, fx1 - fx0, 0.08);
    rail('s', (fx0 + fx1) / 2, fz1 - 0.06, fx1 - fx0, 0.08);
    rail('w', fx0 + 0.06, (fz0 + fz1) / 2, 0.08, fz1 - fz0 - 0.3);
    rail('e', fx1 - 0.06, (fz0 + fz1) / 2, 0.08, fz1 - fz0 - 0.3);
    rail('well', W.x0 - 0.05, (W.z0 + W.z1) / 2, 0.08, W.z1 - W.z0);
    // Stairs of planks, two flights beside each other.
    named(
      ch,
      `${b.i}.${f}.stairs`,
      () => {
        const L = flight(W, f, y, Y - y),
          p = E.part(
            ch,
            'Site stairs',
            L[0][0],
            y + (Y - y) / 2,
            (W.z0 + W.z1) / 2,
            WELL[0] / 2,
            Y - y,
            WELL[1],
            WOOD,
            { solid: false, kind: 'prop', level: f },
          );
        for (const [x, t, z, d] of L)
          E.floor(ch, x, t - 0.03, z, WELL[0] / 2 - 0.06, 0.06, d + 0.02, WOOD, 'planks', p);
        const a = Math.atan2(Y - y, WELL[1]) * (f % 2 ? 1 : -1);
        for (const k of [-1, 1])
          E.shape(
            ch,
            L[0][0] + k * (WELL[0] / 4 - 0.04),
            y + (Y - y) / 2 - 0.16,
            (W.z0 + W.z1) / 2,
            0.06,
            0.2,
            Math.hypot(Y - y, WELL[1]) - 0.3,
            STEEL,
            'box',
            'metal',
            p,
            a,
          );
      },
      'site',
    );
    if (last)
      for (let i = 0; i < nx; i++)
        for (let j = 0; j < nz; j++)
          for (const k of [0.33, 0.67]) {
            const x = fx0 + 0.3 + ((fx1 - fx0 - 0.6) * (i + k)) / nx,
              z = fz0 + 0.3 + ((fz1 - fz0 - 0.6) * (j + 0.5)) / nz;
            if (x > W.x0 - 0.3 && z > W.z0 - 0.3 && z < W.z1 + 0.3) continue;
            E.shape(ch, x, y + h / 2, z, 0.06, h, 0.06, ORANGE, 'cyl', 'metal', null);
            E.box(ch, x, Y - 0.27, z, 0.12, 0.06, 1.6, WOOD, null, 'wood');
          }
    else
      named(
        ch,
        `${b.i}.${f}.stuff`,
        () => {
          const x = fx0 + 1.6 + r() * 2,
            z = fz0 + 1.4 + r() * 2,
            p = E.part(ch, 'Bricks on a pallet', x, y + 0.55, z, 1.2, 1.0, 1.0, 0xa5563e, { kind: 'prop', level: f });
          E.box(ch, x, y + 0.07, z, 1.2, 0.12, 1.0, WOOD, p, 'planks');
          for (let k = 0; k < 4; k++)
            E.box(ch, x, y + 0.24 + k * 0.22, z, 1.08, 0.2, 0.88, k % 2 ? 0xa5563e : 0xb0634a, p, 'brick');
        },
        'site',
      );
  }
  {
    const x = (fx0 + W.x0) / 2,
      z = (fz0 + fz1) / 2,
      y = top;
    named(
      ch,
      b.i + '.bars',
      () => {
        const p = E.part(ch, 'Steel bars', x, y + 0.18, z + 1.8, 3.4, 0.3, 0.7, 0x7a4a34, {
          kind: 'prop',
          level: q.up,
        });
        for (let i = 0; i < 14; i++)
          E.shape(
            ch,
            x,
            y + 0.07 + Math.floor(i / 7) * 0.07,
            z + 1.55 + (i % 7) * 0.08,
            0.035,
            3.4,
            0.035,
            0x7a4a34,
            'cyl',
            'metal',
            p,
            0,
            0,
            Math.PI / 2,
          );
      },
      'site',
    );
    S.posts.push(
      { x: x - 0.6, y, z: z + 1.1, yaw: 0, act: 'hammer' },
      { x: x + 1.2, y, z: z + 2.6, yaw: Math.PI, act: 'mend' },
      { x: x - 1.8, y, z: z - 1.4, yaw: 2.4, act: 'point' },
      { x: x - 2.2, y, z: z - 0.6, yaw: 2.2, act: 'look' },
      { x: b.x + 0.9, y: 0.2, z: fz1 - 1, yaw: 0.4, act: 'sweep' },
    );
    if (q.up > 1) S.posts.push({ x: fx0 + 1.8, y: level(q.up - 1), z, yaw: -Math.PI / 2, act: 'overhead' });
  }
  return S;
}
// Scaffolding round a house whose walls are being closed. b is a building that stands (building() in facade.js has made it).
export function scaffold(E, ch, b, GF, FH) {
  const [x0, x1, z0, z1] = outline(b),
    S = { b, x: b.x, z: b.z, posts: [], stage: 'skin', posters: [] },
    D = 1.15,
    G = 0.35;
  for (const [side, a0, a1, c, out] of [
    ['s', x0 - 1, x1 + 1, z1, 1],
    ['n', x0 - 1, x1 + 1, z0, -1],
    ['w', z0, z1, x0, -1],
    ['e', z0, z1, x1, 1],
  ]) {
    const h = side === 's' || side === 'n',
      n = Math.max(2, Math.round((a1 - a0) / 2.6)),
      w = (a1 - a0) / n,
      near = c + out * G,
      far = c + out * (G + D),
      P = (u, v) => (h ? [u, v] : [v, u]),
      H = b.roof + 1.0;
    named(
      ch,
      b.i + '.poles.' + side,
      () => {
        const [mx, mz] = P((a0 + a1) / 2, (near + far) / 2),
          p = E.part(ch, 'Scaffolding', mx, H / 2, mz, h ? a1 - a0 : D, H, h ? D : a1 - a0, STEEL, {
            solid: false,
            kind: 'prop',
          });
        for (let i = 0; i <= n; i++)
          for (const v of [near, far]) {
            const [x, z] = P(a0 + i * w, v);
            E.shape(ch, x, H / 2, z, 0.055, H, 0.055, 0xaab0b2, 'cyl', 'metal', p);
          }
      },
      'site',
    );
    for (let f = 1; f < b.n + 1; f++) {
      const y = b.base + GF + (f - 1) * FH - 0.55;
      named(
        ch,
        `${b.i}.deck.${side}${f}`,
        () => {
          const [mx, mz] = P((a0 + a1) / 2, (near + far) / 2),
            p = E.part(ch, 'Scaffolding deck', mx, y, mz, h ? a1 - a0 : D, 0.08, h ? D : a1 - a0, WOOD, {
              solid: false,
              kind: 'prop',
              level: f,
            });
          E.floor(ch, mx, y, mz, h ? a1 - a0 : D - 0.05, 0.07, h ? D - 0.05 : a1 - a0, WOOD, 'planks', p);
          for (const t of [0.5, 1.0]) {
            const [x, z] = P((a0 + a1) / 2, far);
            E.box(ch, x, y + t, z, h ? a1 - a0 : 0.045, 0.045, h ? 0.045 : a1 - a0, 0xaab0b2, p, 'metal');
          }
          // Green net over some of the bays; the wind has had the rest.
          for (let i = 0; i < n; i++) {
            const k = E.hash(b.seed + i * 7 + f * 31, 'nswe'.indexOf(side), 771) % 5;
            const [x, z] = P(a0 + (i + 0.5) * w, far + out * 0.05);
            if (k < 2 && f < b.n)
              E.box(
                ch,
                x,
                y + 1.45,
                z,
                h ? w - 0.1 : 0.02,
                FH - 0.35,
                h ? 0.02 : w - 0.1,
                k ? 0x56796a : 0x638675,
                p,
                'fabric',
              );
            else if (k === 2) {
              const s = (i % 2 ? 1 : -1) * Math.atan2(FH, w);
              E.shape(
                ch,
                x,
                y + FH / 2,
                z,
                0.045,
                Math.hypot(FH, w),
                0.045,
                0xaab0b2,
                'cyl',
                'metal',
                p,
                h ? 0 : s,
                0,
                h ? s : 0,
              );
            }
          }
        },
        'site',
      );
    }
  }
  for (const k of [-1, 1])
    S.posts.push({ x: b.x + k * 4.2, y: 0.16, z: z1 + 2.6, yaw: Math.PI + k * 0.3, act: k > 0 ? 'look' : 'point' });
  S.posts.push({ x: x0 + 3, y: b.base + GF - 0.51, z: z1 + G + 0.55, yaw: Math.PI, act: 'paint' });
  return S;
}
// The same plot from far away: slabs, columns and the crane.
export function farSite(E, ch, b, GF, FH) {
  const q = b.site,
    w = b.w - IN * 2,
    d = b.d - IN - 3.1,
    z = b.z + (IN - 3.1) / 2;
  const S = { b, x: b.x, z: b.z, posts: [], stage: q.phase };
  if (q.phase !== 'skin') {
    for (let f = 0; f < q.up; f++) {
      const y = 0.2 + (f ? GF + (f - 1) * FH : 0),
        Y = 0.2 + GF + f * FH;
      E.box(ch, b.x, Y - 0.12, z, w, 0.24, d, RAW, null, 'concrete');
      for (const i of [-1, 0, 1])
        for (const j of [-1, 0, 1])
          E.box(
            ch,
            b.x + i * (w / 2 - 0.3),
            (y + Y) / 2 - 0.12,
            z + j * (d / 2 - 0.3),
            0.42,
            Y - y - 0.24,
            0.42,
            RAW,
            null,
            'concrete',
          );
    }
    for (const k of [-1, 1]) {
      E.box(ch, b.x, 1.3, b.z + (k * b.d) / 2, b.w, 2.3, 0.06, 0x2f6d62, null, 'paint');
      E.box(ch, b.x + (k * b.w) / 2, 1.3, b.z, 0.06, 2.3, b.d, 0x2f6d62, null, 'paint');
    }
    S.crane = crane(ch, b, Math.max(12, GF + (q.of - 1) * FH), b.seed % 97, false);
  }
  return S;
}
// ---------- What moves ----------
const NEAR = 62,
  GONE = 95;
export class Sites {
  constructor(E) {
    this.E = E;
    this.t = 0;
    this.wait = 0;
    this.crew = new Map();
    this.knock = 0;
    this.calm = false;
  }
  get list() {
    const L = [];
    for (const ch of this.E.chunks.values()) if (ch.sites) L.push(...ch.sites.map((s) => ((s.ch = ch), s)));
    return L;
  }
  open(h = this.E.life.hour) {
    return h >= 7 && h < 18;
  }
  update(dt) {
    this.t += dt;
    const h = this.E.life.hour,
      on = this.open(h);
    for (const s of this.list) {
      const c = s.crane;
      if (c) {
        c.k = (c.k ?? this.t) + (on ? dt : 0);
        const k = c.k * 0.045 + c.seed,
          a = c.seed + Math.sin(k) * 1.5 + Math.sin(k * 0.37) * 1.1,
          q = 0.5 + 0.5 * Math.sin(k * 2.3 + 1),
          len = on ? 3 + c.low * 0.8 * q * q + Math.max(0, c.H - 12) * 0.5 * Math.max(0, Math.sin(k * 1.1)) : 2.5;
        c.turn.rotation.y = a;
        c.hook.position.z = 8 + 9 * (0.5 + 0.5 * Math.sin(k * 1.7));
        c.rope.scale.y = len;
        c.load.position.y = -len;
        c.load.visible = on;
        c.hook.rotation.y = -a * 0.6;
      }
      const d = s.digger;
      if (d) {
        d.k = (d.k || 0) + (on ? dt : 0);
        const k = d.k * 0.55;
        d.top.rotation.y = 0.9 * Math.max(-1, Math.min(1, 1.6 * Math.sin(k * 0.5)));
        d.boom.rotation.x = -0.45 + 0.42 * Math.sin(k);
        d.stick.rotation.x = 0.35 + 0.55 * Math.sin(k + 1.1);
      }
    }
    if ((this.wait -= dt) <= 0) {
      this.wait = 0.8;
      this.people(on);
    }
    if (on && (this.knock -= dt) <= 0) {
      this.knock = 1.6 + Math.random() * 4;
      const p = [...this.crew.keys()].filter((p) => p.act === 'hammer' || p.act === 'mend');
      const q = p[Math.floor(Math.random() * p.length)];
      if (q) {
        const n = this.E.nearness(q.x, q.z, 60);
        if (n > 0.02) this.E.sound('clank', n * 0.7, [q.x, q.z, q.y]);
      }
    }
  }
  // Builders are there while work goes on and the player is near. They come and go when nobody looks.
  people(on) {
    const E = this.E,
      L = E.life,
      p = E.player;
    for (const [q, s] of this.crew) {
      if (!L.people.includes(q) || q.scene !== this) {
        this.crew.delete(q);
        s.used = null;
        continue;
      }
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > GONE || (!on && (d > 40 || !L.inView(q))) || !E.chunks.has(s.key) || s.gone?.()) {
        L.remove(q);
        this.crew.delete(q);
        s.used = null;
      }
    }
    if (!on || this.calm || L.people.length > L.max - 12) return;
    for (const s of this.list) {
      if (!s.ch.detail || Math.hypot(s.x - p.x, s.z - p.z) > NEAR) continue;
      for (const o of s.posts) {
        if (o.used || o.rest > this.t) continue;
        const at = { x: o.x, y: o.y, z: o.z };
        if (Math.hypot(o.x - p.x, o.z - p.z) < 34 && L.inView(at)) continue;
        const q = L.person({ role: 'Builder', six: 0 });
        Object.assign(q, {
          x: o.x,
          y: o.y,
          z: o.z,
          yaw: o.yaw,
          state: 'beam',
          act: o.act,
          until: 1e9,
          ch: s.ch,
          room: null,
          path: null,
          spot: null,
          scene: this,
          caper: true,
          shot: false,
          staff: true,
        });
        o.key = s.ch.key;
        o.used = q;
        this.crew.set(q, o);
        if (!L.people.includes(q)) L.people.push(q);
        return;
      }
    }
  }
  // Whoever is frightened or hit is an ordinary person again, and somebody else comes later.
  think(p) {
    const s = this.crew.get(p);
    if (s) {
      s.used = null;
      s.rest = this.t + 60;
      this.crew.delete(p);
    }
    p.scene = null;
    p.caper = false;
    p.staff = false;
    p.state = 'think';
  }
  // The site the player is on, at least `high` metres up.
  at(high = -1) {
    const p = this.E.player;
    return (
      this.list.find(
        (s) =>
          s.stage !== 'skin' &&
          s.posts.length &&
          p.y > high &&
          Math.abs(p.x - s.b.x) < s.b.w / 2 &&
          Math.abs(p.z - s.b.z) < s.b.d / 2,
      ) || null
    );
  }
  trespass() {
    return this.open() && this.at() ? 'site' : null;
  }
  reset() {
    for (const p of this.crew.keys()) this.E.life.remove(p);
    this.crew.clear();
  }
}
// ---------- Shops that change hands ----------
// Only pieces on parts that are there already: paper in the windows of an empty shop, red banners while everything must go, flags when it is new.
export function shopfront(E, ch, b) {
  const F = ch.parts.filter((p) => p.b === b && p.level === 0 && p.inside && p.window),
    front = F.find((p) => p.inside.door && !p.inside.isX) || F[0];
  if (!front) return;
  const fz = b.z + b.d / 2;
  F.forEach((p, i) => {
    const q = p.inside,
      x = q.isX ? p.x - q.s * 0.12 : p.x,
      z = q.isX ? p.z : p.z - q.s * 0.12,
      h = q.hi - q.lo,
      y = b.base + (q.hi + q.lo) / 2,
      rot = q.isX ? (q.s * Math.PI) / 2 : q.s > 0 ? 0 : Math.PI,
      out = 0.27 * q.s;
    if (b.phase === 'vacant') {
      const w = q.ww / 2 - 0.02;
      for (const k of [-1, 1]) {
        const d = ((E.hash(b.seed + i, k, 331) % 9) - 4) * 0.01;
        E.shape(
          ch,
          q.isX ? x : x + (k * w) / 2,
          y - 0.03,
          q.isX ? z + (k * w) / 2 : z,
          w,
          h - 0.1,
          0.012,
          k > 0 ? 0xd0a05c : 0xdcb272,
          'box',
          'plain',
          p,
          0,
          rot,
          d * 0.3,
        );
      }
      if (q.door) return;
    } else if (b.phase === 'sale' && !q.door && q.ww > 1.4) {
      const X = q.isX ? p.x + out * 0.35 : p.x,
        Z = q.isX ? p.z : p.z + out * 0.35;
      E.shape(
        ch,
        X,
        y + 0.28,
        Z,
        q.ww * 0.94,
        0.52,
        0.014,
        0xc02a24,
        'box',
        'plain',
        p,
        0,
        rot,
        (i % 2 ? 1 : -1) * 0.045,
      );
      if (!q.isX && q.s > 0)
        E.sign(
          ch,
          i % 2 ? 'EVERYTHING MUST GO' : 'LAST DAYS',
          X,
          y + 0.28,
          Z + 0.012,
          q.ww * 0.9,
          0.4,
          '#c02a24',
          '#fff3da',
          0,
          p,
        );
    }
  });
  const x = front.x,
    y = b.base;
  if (b.phase === 'vacant')
    E.sign(
      ch,
      'OPENING SOON: ' + (USES[b.next]?.label || 'something').toUpperCase(),
      x,
      y + 1.75,
      fz + 0.3,
      1.7,
      0.42,
      '#f1e7cf',
      '#8a3024',
      0,
      front,
    );
  if (b.phase === 'new') {
    E.sign(ch, 'NOW OPEN', x, y + 2.62, fz + 0.36, 1.9, 0.46, '#e2a63a', '#2a2622', 0, front);
    const n = Math.floor(b.w / 0.42),
      C = [0xe2762a, 0x2f7a6a, 0xf0c04a, 0xc23a4c, 0x3b6ea5];
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n,
        sag = 0.42 * Math.abs(Math.sin(u * Math.PI * 3)),
        X = b.x - b.w / 2 + u * b.w;
      E.shape(ch, X, y + 3.42 - sag, fz + 0.92, 0.26, 0.3, 0.012, C[i % 5], 'cone', 'plain', front, Math.PI);
      E.box(ch, X, y + 3.58 - sag, fz + 0.92, b.w / n + 0.02, 0.016, 0.016, 0xf4efe2, front, 'plain');
    }
    for (const k of [-1, 0, 1])
      E.shape(ch, b.x + (k * b.w) / 3, y + 3.62, fz + 0.62, 0.03, 0.03, 0.7, 0x3b4144, 'box', 'metal', front);
  }
}
