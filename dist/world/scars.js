// What bullets and blasts leave behind: holes in walls, splinters, soot, and furniture and street signs that go over.
// Pure and tested in tests/: matter(), MATTER, room(), topples(), kick(), paint(), HEAVY and STREET. Scars connects them to the running game through E.
// Nothing here is saved, and nothing here damages a part: only explosions do that. A mark is gone with the piece of wall it is on, and after the repair crew has been.
import * as THREE from '../vendor/three/three.module.min.js';
import { keep } from './storm.js';

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  rnd = (a, b) => a + Math.random() * (b - a),
  TAU = Math.PI * 2;
// row: which drawings of holes; size: metres; long: how much longer along the grain; chips: how many fly off, how long and how thin; inner: colour of what is under the surface (null: a paler shade of its own); puff: dust; sound.
export const MATTER = {
  stone: { row: 0, size: 0.17, long: 1, chips: 7, chip: [0.035, 0.7], inner: null, puff: 0.34, sound: 'chip' },
  plaster: { row: 0, size: 0.21, long: 1, chips: 8, chip: [0.03, 0.5], inner: 0xe6dfd0, puff: 0.42, sound: 'chip' },
  tile: { row: 0, size: 0.15, long: 1, chips: 8, chip: [0.034, 0.35], inner: 0xcfc6b4, puff: 0.22, sound: 'chip' },
  wood: {
    row: 1,
    size: 0.13,
    long: 2.1,
    chips: 9,
    chip: [0.085, 0.13],
    inner: 0xd2ab74,
    puff: 0.14,
    sound: 'splinter',
  },
  metal: { row: 2, size: 0.085, long: 1, chips: 0, chip: [0.02, 0.5], inner: 0xc6cbcf, puff: 0, sound: 'clank' },
  cloth: { row: 3, size: 0.075, long: 1, chips: 5, chip: [0.028, 0.8], inner: null, puff: 0.16, sound: 'thud' },
  street: { row: 0, size: 0.15, long: 1, chips: 6, chip: [0.03, 0.7], inner: 0x77777a, puff: 0.3, sound: 'chip' },
  earth: { row: -1, size: 0, long: 1, chips: 6, chip: [0.03, 0.8], inner: 0x5a452c, puff: 0.34, sound: 'thud' },
  leaf: { row: -1, size: 0, long: 1, chips: 5, chip: [0.05, 0.2], inner: null, puff: 0, sound: null },
};
const OF = {
  wood: 'wood planks parquet bark',
  metal: 'metal chrome steel grate corrugated cladding roof carPaint',
  cloth: 'fabric carpet cosy rubber',
  plaster: 'paint plaster stucco ceiling',
  tile: 'ceramic tile tiles checker terrazzo marble slabs',
  street: 'road marking asphalt',
  earth: 'grass gravel ground',
  leaf: 'leaf leaflit',
  none: 'glass window salon glow warm film aqua hearth neon screen lightpool water river creek lagoon falls hologlobe lettering emblem',
};
const TABLE = new Map(Object.entries(OF).flatMap(([k, s]) => s.split(' ').map((m) => [m, k])));
// What a surface is made of, by the name of its material: a key of MATTER, or null where nothing is left behind.
export const matter = (mat) => {
  const k = TABLE.get(mat) || 'stone';
  return k === 'none' ? null : k;
};
// How big a mark can be in one direction, so that it does not stick out over the edge: at, -.5 to .5 across a piece that is long metres wide.
export const room = (size, at, long) => Math.max(0, Math.min(size, 2 * (0.5 - Math.abs(at)) * long));
// ---------- Going over ----------
// Whether a push of j (kilograms times metres per second) at the height `at` tips something h high, b deep and m heavy: it has to lift the middle over the edge.
const GRAV = 9.8,
  inertia = (h, b, m) => (m * (h * h + b * b)) / 3;
export function topples(h, b, m, j, at = h) {
  const w = (j * clamp(at, 0, h)) / inertia(h, b, m);
  return (inertia(h, b, m) * w * w) / 2 > (m * GRAV * (Math.hypot(h, b) - h)) / 2;
}
// How it leaves: metres per second, and turns in radians per second.
export function kick(h, b, m, j, at = h, most = 7) {
  const w = Math.min(9, (j * clamp(at, 0, h)) / inertia(h, b, m));
  return { v: Math.min(most, Math.max(j / m, (w * h) / 2)), w };
}
export const PUSH = { shot: 6, mg: 5, run: 62, blast: 300 }; // a bullet (more than a real one has), somebody running, and a blast right beside it
export const RUN = 6.5,
  BARGE = 14; // metres a second from which a runner knocks things over, and how heavy they may be
// Furniture too heavy to pick up, in kilograms.
export const HEAVY = {
  Bookshelf: 62,
  'Café table': 17,
  'Coffee table': 20,
  Nightstand: 16,
  Dresser: 46,
  Armchair: 32,
  'Clothes rail': 14,
  Whiteboard: 15,
  'Arcade cabinet': 105,
  'Vending machine': 190,
  Refrigerator: 82,
  'Tool chest': 58,
  Wardrobe: 78,
  'School desk': 17,
  Printer: 34,
  'Wash basin': 0,
};
delete HEAVY['Wash basin'];
// What stands in the street and gives way to a car. from: metres a second that it takes; jet: water comes out of the ground.
export const STREET = {
  'Traffic cone': { m: 3, from: 1 },
  'Litter bin': { m: 8, from: 2 },
  'Patio chair': { m: 4, from: 1 },
  'Patio table': { m: 15, from: 2.5 },
  'Sandwich board': { m: 5, from: 1 },
  'News stand': { m: 34, from: 4 },
  'Parking meter': { m: 26, from: 4.5 },
  'Post box': { m: 70, from: 6 },
  Hydrant: { m: 55, from: 6, jet: true },
  Bench: { m: 52, from: 6 },
  'Street light': { m: 95, from: 9 },
};
// How much of its speed a car keeps when it hits something m heavy.
export const slowed = (m) => 1 - Math.min(0.45, m / 300);

// ---------- The drawings ----------
const N = 128,
  ROWS = 4,
  sm = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  frac = (v) => v - Math.floor(v),
  h1 = (a, b) => frac(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
// One point of drawing k in a row, u and v from -1 to 1: how dark, how much it covers, how deep. Row 0 stone, 1 wood, 2 metal, 3 cloth (first two) and soot.
export function paint(row, k, u, v) {
  const r = Math.hypot(u, v),
    a = Math.atan2(v, u),
    s = k * 2.4 + row,
    rough = (n, b) => {
      const q = ((a / TAU + 1) % 1) * n,
        i = Math.floor(q),
        t = q - i;
      return h1(i % n, b) * (1 - t) + h1((i + 1) % n, b) * t - 0.5;
    },
    wave = 0.3 * rough(9, k * 7 + row) + 0.1 * rough(23, k * 5 + 3) + 0.05 * Math.sin(2 * a + s);
  if (row === 0) {
    const R = 0.6 + wave,
      q = r / R,
      hole = 1 - sm(0.1, 0.2, r),
      facet = 0.16 * rough(7, k + 20) + 0.08 * (h1(Math.floor(u * 22 + k * 31), Math.floor(v * 22)) - 0.5);
    let A = 1 - sm(0.94, 1.04, q),
      C = (0.92 + facet) * (1 - 0.8 * hole) * (q > 0.86 ? 0.72 : 1);
    const spoke = Math.abs(frac((a / TAU + 0.13 * k + 0.02 * Math.sin(r * 14 + s)) * 3) - 0.5),
      crack = (1 - sm(0.004, 0.012, spoke * r)) * (1 - sm(0.72, 0.96, r)) * (r > R * 0.9 ? 1 : 0);
    if (crack > A) {
      A = crack * 0.75;
      C = 0.22;
    }
    return [C, A, -(1 - Math.min(1, q) ** 2) * 0.8 - hole * 0.5];
  }
  if (row === 1) {
    const col = Math.floor((u + 1) * 9),
      end = 0.42 + 0.46 * h1(col, k + 3) * (1 - Math.abs(u) / 0.62),
      w = 0.4 + 0.1 * Math.sin(v * 9 + s),
      A = (1 - sm(w - 0.03, w + 0.03, Math.abs(u))) * (1 - sm(end - 0.03, end + 0.02, Math.abs(v))),
      hole = 1 - sm(0.12, 0.24, Math.hypot(u * 1.1, v * 0.55));
    return [
      (0.72 + 0.3 * h1(col, k + 9) + 0.1 * Math.sin(v * 31 + col * 3)) * (1 - 0.82 * hole),
      A,
      -0.45 * A * (0.6 + 0.4 * h1(col, k)) - hole * 0.5,
    ];
  }
  if (row === 2) {
    const hole = 1 - sm(0.16, 0.22, r),
      rim = sm(0.2, 0.27, r) * (1 - sm(0.4, 0.52 + wave * 0.4, r));
    return [
      Math.max(0.1, (1 - hole) * (0.55 + 0.55 * rim)),
      Math.max(1 - sm(0.4, 0.56 + wave * 0.5, r), (1 - sm(0.5, 0.9, r)) * 0.16),
      -(1 - sm(0, 0.5, r)) * 0.9,
    ];
  }
  if (k < 2) {
    const hair = 0.24 + 0.13 * h1(Math.floor(a * 9), k),
      A = 1 - sm(hair - 0.05, hair + 0.06, r);
    return [0.1 + 0.55 * sm(0.12, 0.34, r), A, -(1 - sm(0, 0.4, r)) * 0.7];
  }
  const ray = 0.72 + 0.28 * Math.sin(a * 5 + s + Math.sin(a * 3) * 2),
    n = 0.75 + 0.25 * h1(Math.floor(a * 20), k);
  return [0.05, (1 - sm(0.1, 0.98 * ray * n + 0.02, r)) ** 1.3 * 0.86, 0];
}
function atlas() {
  const W = N * 4,
    H = N * ROWS,
    col = new Uint8Array(W * H * 4),
    nor = new Uint8Array(W * H * 4),
    D = new Float32Array(W * H);
  for (let row = 0; row < ROWS; row++)
    for (let k = 0; k < 4; k++)
      for (let j = 0; j < N; j++)
        for (let i = 0; i < N; i++) {
          const [c, a, d] = paint(row, k, ((i + 0.5) / N) * 2 - 1, ((j + 0.5) / N) * 2 - 1),
            o = (row * N + j) * W + k * N + i;
          D[o] = d;
          col[o * 4] = col[o * 4 + 1] = col[o * 4 + 2] = clamp(c) * 255;
          col[o * 4 + 3] = clamp(a) * 255;
        }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const o = y * W + x,
        dx = (D[y * W + Math.min(W - 1, x + 1)] - D[y * W + Math.max(0, x - 1)]) * 3.4,
        dy = (D[Math.min(H - 1, y + 1) * W + x] - D[Math.max(0, y - 1) * W + x]) * 3.4,
        l = Math.hypot(dx, dy, 1);
      nor[o * 4] = ((-dx / l) * 0.5 + 0.5) * 255;
      nor[o * 4 + 1] = ((-dy / l) * 0.5 + 0.5) * 255;
      nor[o * 4 + 2] = ((1 / l) * 0.5 + 0.5) * 255;
      nor[o * 4 + 3] = 255;
    }
  const T = (d, srgb) => {
    const t = new THREE.DataTexture(d, W, H);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = 4;
    t.needsUpdate = true;
    return t;
  };
  return [T(col, true), T(nor)];
}
const MARKS = 260,
  CHIPS = 170,
  LIE = 9,
  V = () => new THREE.Vector3(),
  M4 = () => new THREE.Matrix4(),
  Z = new THREE.Vector3(0, 0, 1),
  ZERO = M4().makeScale(0, 0, 0),
  A = V(),
  B = V(),
  C = V(),
  M = M4(),
  Q = new THREE.Quaternion(),
  FLAT = new Set(['plane', 'lightpool']);
export class Scars {
  constructor(E) {
    this.E = E;
    this.marks = [];
    this.chips = [];
    this.next = 0;
    this.slow = 0;
    this.jets = [];
    this.ray = new THREE.Raycaster();
    this.probe = new THREE.Mesh();
    this.fallen = [];
    this.run = 0;
    const [map, normalMap] = atlas(),
      geo = new THREE.PlaneGeometry(1, 1);
    this.tile = new THREE.InstancedBufferAttribute(new Float32Array(MARKS * 2), 2);
    geo.setAttribute('aTile', this.tile);
    const mat = new THREE.MeshStandardMaterial({
      ...keep,
      map,
      normalMap,
      normalScale: new THREE.Vector2(1.5, 1.5),
      roughness: 0.94,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    });
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec2 aTile;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=(vMapUv+aTile)/4.;vNormalMapUv=vMapUv;');
    };
    mat.customProgramCacheKey = () => 'scars';
    const make = (g, m, n) => {
      const o = new THREE.InstancedMesh(g, m, n);
      o.frustumCulled = false;
      o.receiveShadow = true;
      for (let i = 0; i < n; i++) {
        o.setMatrixAt(i, ZERO);
        o.setColorAt(i, new THREE.Color(1, 1, 1));
      }
      E.scene.add(o);
      return o;
    };
    this.mesh = make(geo, mat, MARKS);
    this.mesh.renderOrder = 1;
    this.bits = make(
      new THREE.TetrahedronGeometry(0.62),
      new THREE.MeshStandardMaterial({ roughness: 0.9, flatShading: true }),
      CHIPS,
    );
    this.bits.visible = false;
  }
  // ---------- What a line meets ----------
  // The piece of part p that a line meets first: {e, t, n}. By its real shape, so that a bullet passes between the legs of a table.
  meet(p, o, d, limit) {
    let best = null;
    const R = this.ray,
      P = this.probe;
    R.ray.origin.copy(o);
    R.ray.direction.copy(d);
    R.far = limit;
    R.near = 0;
    for (const e of p.entries) {
      if (e.broken || e.off || (e.bar && p.broken) || FLAT.has(e.batch.geometry) || e.batch.mat === 'lightpool')
        continue;
      const m = e.matrix.elements,
        r = (Math.hypot(m[0], m[1], m[2]) + Math.hypot(m[4], m[5], m[6]) + Math.hypot(m[8], m[9], m[10])) * 0.62;
      A.set(m[12], m[13], m[14]).sub(o);
      const k = A.dot(d);
      if (k < -r || k > limit + r || A.lengthSq() - k * k > r * r) continue;
      const g = this.E.geo[e.batch.geometry];
      if (!g) continue;
      P.geometry = g;
      P.material = SIDES;
      P.matrixWorld.copy(e.matrix);
      const L = [];
      P.raycast(R, L);
      for (const h of L)
        if (!best || h.distance < best.t) {
          const n = h.face.normal.clone().transformDirection(e.matrix);
          if (n.dot(d) > 0) n.negate();
          best = { e, t: h.distance, n };
        }
    }
    return best;
  }
  // Whether a bullet flies on through the box of a part because nothing in it is in the way.
  misses(p, o, d, t) {
    return (
      (p.kind === 'furniture' || p.kind === 'prop') &&
      !p.carType &&
      p.entries.length > 1 &&
      !this.meet(p, o, d, t + Math.max(p.w, p.h, p.d) * 1.8)
    );
  }
  // ---------- Marks ----------
  // at: the point; n: which way the surface looks; e: the entry it is on, or null for the ground; row and k: which drawing.
  mark(at, n, e, row, k, size, long, color, even = false) {
    const u = V(),
      v = V();
    let a = size,
      b = size * long;
    if (e) {
      const m = e.matrix,
        L = [0, 1, 2].map((i) => V().setFromMatrixColumn(m, i)),
        s = L.map((q) => q.length());
      L.forEach((q, i) => q.divideScalar(s[i] || 1));
      const f = [0, 1, 2].sort((i, j) => Math.abs(L[j].dot(n)) - Math.abs(L[i].dot(n))),
        [, i, j] = s[f[1]] <= s[f[2]] ? f : [f[0], f[2], f[1]],
        q = B.copy(at).applyMatrix4(M.copy(m).invert()),
        c = [q.x, q.y, q.z];
      a = room(a, c[i], s[i]);
      b = room(b, c[j], s[j]);
      if (even) a = b = Math.min(a, b);
      if (Math.min(a, b) < (even ? 0.3 : 0.022)) return null;
      v.copy(L[j]).addScaledVector(n, -L[j].dot(n)).normalize();
    } else
      v.set(Math.abs(n.y) > 0.7 ? 1 : 0, Math.abs(n.y) > 0.7 ? 0 : 1, 0)
        .applyAxisAngle(n, rnd(0, TAU))
        .addScaledVector(n, 0)
        .normalize();
    if (Math.random() < 0.5) v.negate();
    u.crossVectors(v, n);
    const i = this.next;
    this.next = (i + 1) % MARKS;
    const G = M4()
        .makeBasis(u, v, n)
        .scale(A.set(a, b, 1))
        .setPosition(B.copy(at).addScaledVector(n, 0.004)),
      o = {
        i,
        e,
        on: e ? M4().copy(e.matrix).invert().multiply(G) : null,
        p: e?.p,
        t: this.E.life.t,
        x: at.x,
        y: at.y,
        z: at.z,
        ch: e?.p?.ch || null,
        last: e ? e.matrix.elements[12] + e.matrix.elements[14] : 0,
      };
    this.marks = this.marks.filter((q) => q.i !== i);
    this.marks.push(o);
    this.mesh.setMatrixAt(i, G);
    this.mesh.setColorAt(i, C2.set(color));
    this.tile.setXY(i, k, row);
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = this.tile.needsUpdate = true;
    return o;
  }
  drop(o) {
    this.mesh.setMatrixAt(o.i, ZERO);
    this.mesh.instanceMatrix.needsUpdate = true;
  }
  // Small pieces that jump off, or drops of water.
  spray(at, n, count, [size, thin], color, force = 1, wet = false) {
    const E = this.E,
      floor = E.floorAt(at.x + n.x * 0.2, at.z + n.z * 0.2, at.y, at.y);
    if (E.lowQuality()) count = Math.ceil(count / 2);
    for (let i = 0; i < count; i++) {
      while (this.chips.length >= CHIPS) this.chips.shift();
      const s = size * rnd(0.45, 1.25),
        v = V()
          .set(rnd(-1, 1), rnd(-0.5, 1.3), rnd(-1, 1))
          .multiplyScalar(1.5 * force)
          .addScaledVector(n, rnd(1.2, 3.6) * force);
      this.chips.push({
        p: at.clone().addScaledVector(n, 0.02),
        v,
        q: new THREE.Quaternion().random(),
        w: V().set(rnd(-14, 14), rnd(-14, 14), rnd(-14, 14)),
        s: V().set(s, s * thin, s * Math.max(thin, 0.4)),
        c: new THREE.Color(color).multiplyScalar(rnd(0.8, 1.12)),
        floor,
        age: 0,
        rest: false,
        wet,
      });
    }
  }
  // A bullet arrives. d: its way; hit: from meet(), or null for the ground. Returns what it struck.
  bullet(at, d, hit, p) {
    const E = this.E,
      mat = hit ? hit.e.batch.mat : this.ground(at),
      k = matter(mat);
    if (!k) return null;
    const m = MATTER[k],
      n = hit ? hit.n : V().set(0, 1, 0),
      own = hit?.e.color?.getHex() ?? 0x8d8a84,
      inner =
        m.inner ??
        C2.set(own)
          .lerp(WHITE, k === 'cloth' ? 0 : 0.28)
          .getHex(),
      big = rnd(0.8, 1.25);
    if (m.row >= 0)
      this.mark(
        at,
        n,
        hit?.e || null,
        m.row,
        Math.floor(Math.random() * (m.row === 3 ? 2 : 4)),
        m.size * big,
        m.long,
        inner,
      );
    if (m.chips)
      this.spray(at, n.clone().addScaledVector(d, -0.25), m.chips, m.chip, Math.random() < 0.5 ? inner : own);
    if (m.puff) E.puff(at.x + n.x * 0.08, at.y + n.y * 0.08, at.z + n.z * 0.08, m.puff, 3, inner);
    if (m.sound) E.sound(m.sound, E.nearness(at.x, at.z) * 0.8, [at.x, at.z, at.y]);
    if (p && hit) this.shove(p, hit.e, at, d, PUSH.shot);
    return k;
  }
  ground(at) {
    const E = this.E,
      s = E.surface(at.x, at.z, at.y);
    return s === 'stone'
      ? E.street(at.x, at.z)
        ? 'road'
        : 'pave'
      : s === 'gravel'
        ? 'gravel'
        : s === 'grass'
          ? 'grass'
          : s === 'metal'
            ? 'metal'
            : 'tile';
  }
  // Soot and craters round a blast at q, on whatever it can see, and what stands near goes over.
  blast(q, r) {
    const E = this.E,
      W = E.weapons,
      n = E.lowQuality() ? 14 : 30,
      from = q.clone();
    from.y += 0.35;
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n,
        s = Math.sqrt(1 - y * y),
        a = i * 2.39996,
        d = V().set(Math.cos(a) * s, y, Math.sin(a) * s),
        far = r * 2.1,
        h = W.cast(from, d, far);
      if (!h) continue;
      const p = h.box?.p,
        m = p ? this.meet(p, from, d, far + 0.5) : null;
      if (p && !m) continue;
      const mat = m ? m.e.batch.mat : this.ground(h.point),
        k = matter(mat);
      if (!k || k === 'leaf') continue;
      const at = m ? from.clone().addScaledVector(d, m.t) : h.point.clone(),
        N = m ? m.n : V().set(0, 1, 0),
        t = (m ? m.t : h.t) / far;
      this.mark(at, N, m?.e || null, 3, 2 + (i % 2), r * (m ? 0.62 : 0.8) * (1 - t * 0.6), 1, 0x15120f, true);
      if (i % 2 && MATTER[k].row >= 0)
        this.mark(
          at,
          N,
          m?.e || null,
          MATTER[k].row,
          i % 4,
          MATTER[k].size * rnd(1.4, 2.6),
          MATTER[k].long,
          C2.set(MATTER[k].inner ?? 0xb9b2a6)
            .multiplyScalar(0.6)
            .getHex(),
        );
      if (i % 3 === 0)
        this.spray(
          at,
          N,
          5,
          MATTER[k].chip.map((v, j) => (j ? v : v * 1.8)),
          MATTER[k].inner ?? 0xa8a196,
          1.8,
        );
    }
    const f = V().copy(q);
    f.y = E.floorAt(q.x, q.z, q.y + 0.4, q.y + 0.4) + 0.012;
    if (q.y - f.y < 2.2) this.mark(f, V().set(0, 1, 0), null, 3, 2, r * 1.15, 1, 0x120f0d);
    const T = E.toss,
      far = r * 2.3;
    for (const s of this.near(q.x, q.y, q.z, far)) {
      const dx = s.at.x - q.x,
        dz = s.at.z - q.z,
        l = Math.hypot(dx, s.at.y - q.y, dz);
      T.topple(s, dx / (l || 1), dz / (l || 1), PUSH.blast * (1 - l / far) ** 2, s.at.y + s.r, rnd(0.6, 1.6));
    }
  }
  // Everything that can go over within r metres.
  near(x, y, z, r) {
    const E = this.E,
      T = E.toss,
      out = [];
    for (const ch of E.localChunks(x, z, 1)) {
      for (const s of ch.small || [])
        if (!s.gone) {
          T.middle(s);
          out.push(s);
        }
      for (const c of [ch, ...(ch.sub || [])])
        for (const p of c.parts || [])
          if (
            (p.kind === 'furniture' || p.kind === 'prop') &&
            E.activePart(p) &&
            Math.hypot(p.x - x, p.z - z) < r + Math.max(p.w, p.d) / 2 &&
            Math.abs(p.y - y) < r + p.h / 2
          ) {
            for (const s of T.things(p))
              if (!s.gone) {
                T.middle(s);
                out.push(s);
              }
            const h = T.heavy(p);
            if (h) {
              T.middle(h);
              out.push(h);
            }
          }
    }
    return out.filter((s) => Math.hypot(s.at.x - x, s.at.y - y, s.at.z - z) < r + Math.min(1, s.r * 0.5));
  }
  // A bullet hits a loose thing, or a piece of furniture that is easily pushed over.
  shove(p, e, at, d, j) {
    const T = this.E.toss,
      s = T.things(p).find((s) => !s.gone && s.list.includes(e)) || T.heavy(p);
    if (!s || !s.list.includes(e)) return false;
    T.middle(s);
    const l = Math.hypot(d.x, d.z) || 1;
    return T.topple(s, d.x / l, d.z / l, j, at.y);
  }
  // ---------- Cars and runners ----------
  // Before the player's car moves to x, z: whatever is light enough goes flying.
  ram(v, x, z, dt) {
    const E = this.E,
      sp = Math.abs(v.speed);
    if (sp < 1) return;
    const L = v.L / 2 + 0.12,
      W = v.W / 2 + 0.1,
      s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      dir = Math.sign(v.speed),
      ahead = sp * dt * 2.5 + 0.15;
    for (const ch of E.localChunks(x, z, 1)) {
      if (!ch.detail) continue;
      ch.light ||= ch.parts.filter((p) => STREET[p.name] && p.y - p.h / 2 < 1);
      for (const p of ch.light) {
        if (
          !E.activePart(p) ||
          Math.abs(p.x - x) > 8 ||
          Math.abs(p.z - z) > 8 ||
          Math.abs(p.y - p.h / 2 - (v.y || 0)) > 1.2
        )
          continue;
        const dx = p.x - x,
          dz = p.z - z,
          u = dx * c - dz * s,
          w = (-dx * s - dz * c) * dir,
          half = Math.min(p.w, p.d) / 2;
        if (Math.abs(u) > W + half || w > L + half + ahead || w < -L) continue;
        const k = STREET[p.name];
        if (sp < k.from) continue;
        const T = E.toss,
          q = T.whole(p);
        T.middle(q);
        const side = clamp(u / W, -1, 1) * 0.45,
          fx = -s * dir + c * side,
          fz = -c * dir - s * side,
          l = Math.hypot(fx, fz),
          low = q.at.y - q.size.y / 2;
        if (!T.topple(q, fx / l, fz / l, k.m * sp * 1.15 + 40, low + 0.55, 1 + sp * 0.03, Math.min(17, sp * 1.1)))
          continue;
        v.speed *= slowed(k.m);
        if (k.m > 20) E.bodywork.dent(v, p.x - (fx / l) * half, p.z - (fz / l) * half, Math.min(11, sp * 0.55));
        E.sound(k.m > 20 || p.name === 'Litter bin' ? 'clank' : 'thud', Math.min(1, 0.35 + sp / 25), [p.x, p.z]);
        this.spray(
          V().set(p.x, (v.y || 0) + 0.3, p.z),
          V().set(fx / l, 0.4, fz / l),
          6,
          [0.05, 0.5],
          p.color ?? 0x888888,
        );
        if (k.m > 7) {
          E.life.rouse(p.x, p.z, 22);
          if (!(v.crash > 0)) E.cover.event('crash', p.x, p.z);
          v.crash = 1.2;
        }
        if (k.jet) this.jets.push({ x: p.x, y: low, z: p.z, t: 26, p });
      }
    }
  }
  // The player runs into furniture. vx, vz: how fast.
  barge(dt, vx, vz) {
    if ((this.run -= dt) > 0) return;
    const sp = Math.hypot(vx, vz),
      E = this.E,
      pl = E.player;
    if (sp < RUN || sp > 14 || !pl.grounded) return;
    this.run = 0.1;
    const fx = vx / sp,
      fz = vz / sp;
    for (const s of this.near(pl.x + fx * 0.55, pl.y + 0.6, pl.z + fz * 0.55, 0.62)) {
      const m = s.K?.m ?? E.toss.mass(s);
      if (m > BARGE || s.at.y - s.size.y / 2 > pl.y + 0.75) continue;
      E.toss.topple(s, fx, fz, PUSH.run, pl.y + 0.9, 1, 4);
    }
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      B2 = this.bits;
    if (this.chips.length) {
      let i = 0;
      for (const c of this.chips) {
        c.age += dt;
        if (!c.rest) {
          c.v.y -= 9.8 * dt;
          c.p.addScaledVector(c.v, dt);
          c.q.multiply(Q.setFromEuler(EU.set(c.w.x * dt, c.w.y * dt, c.w.z * dt)));
          if (c.p.y < c.floor + 0.012) {
            c.p.y = c.floor + 0.012;
            if (c.wet) c.age = 99;
            c.v.y *= -0.3;
            c.v.x *= 0.45;
            c.v.z *= 0.45;
            c.w.multiplyScalar(0.4);
            if (Math.abs(c.v.y) < 0.4) c.rest = true;
          }
        }
        const k = c.wet ? 1 : clamp((LIE - c.age) / 2);
        B2.setMatrixAt(i, M.compose(c.p, c.q, A.copy(c.s).multiplyScalar(k)));
        B2.setColorAt(i++, c.c);
      }
      B2.count = Math.max(1, i);
      B2.visible = true;
      B2.instanceMatrix.needsUpdate = B2.instanceColor.needsUpdate = true;
      this.chips = this.chips.filter((c) => c.age < LIE);
    } else B2.visible = false;
    for (const j of this.jets) {
      j.t -= dt;
      if (Math.hypot(j.x - E.player.x, j.z - E.player.z) < 70) {
        const f = Math.min(1, j.t / 5);
        j.due = (j.due || 0) + dt * 70 * f;
        const n = Math.floor(j.due);
        j.due -= n;
        if (n) this.spray(A2.set(j.x, j.y + 0.1, j.z), UP, Math.min(6, n), [0.1, 0.7], 0xcfe6ee, 2.5 * f + 0.3, true);
        if ((j.puff = (j.puff || 0) - dt) < 0) {
          j.puff = 0.13;
          E.puff(j.x, j.y + 1.2 + 1.6 * f, j.z, 0.9, 1, 0xe4f0f4);
        }
        if ((j.hiss = (j.hiss || 0) - dt) < 0) {
          j.hiss = 0.55;
          E.sound('spray', E.nearness(j.x, j.z) * f, [j.x, j.z]);
        }
      }
    }
    this.jets = this.jets.filter((j) => j.t > 0);
    // Doors and drawers take their marks along; what is gone takes them away.
    let moved = false;
    for (const o of this.marks)
      if (o.on) {
        const e = o.e.matrix.elements,
          l = e[12] + e[14];
        if (l !== o.last) {
          o.last = l;
          this.mesh.setMatrixAt(o.i, M.multiplyMatrices(o.e.matrix, o.on));
          moved = true;
        }
      }
    if (moved) this.mesh.instanceMatrix.needsUpdate = true;
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.4;
    this.marks = this.marks.filter((o) => {
      const ok = o.e
        ? E.activePart(o.p) &&
          !o.e.broken &&
          !o.e.off &&
          this.drawn(o.e) &&
          !((E.crew.mended.get(o.p.ch?.key) ?? -1) > o.t)
        : Math.hypot(o.x - E.player.x, o.z - E.player.z) < 90 &&
          !((E.crew.mended.get(E.chunkAt(o.x, o.z)?.key) ?? -1) > o.t);
      if (!ok) this.drop(o);
      return ok;
    });
  }
  drawn(e) {
    let o = e.batch.mesh;
    while (o?.parent) o = o.parent;
    return o === this.E.scene;
  }
  clear() {
    for (const o of this.marks) this.drop(o);
    this.marks = [];
    this.chips = [];
    this.jets = [];
  }
}
const SIDES = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
  C2 = new THREE.Color(),
  WHITE = new THREE.Color(1, 1, 1),
  EU = new THREE.Euler(),
  UP = new THREE.Vector3(0, 1, 0),
  A2 = V();
