// What the embassy's hill looks like. Estate is the land itself: ground, driveway, water, rocks and pinnacles. Like the city's streets it cannot be damaged.
// buildGrounds() fills one block of it with things that can: walls, the gate, trees and lamps. The shape of the ground is in estate.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { lieOwn } from './lie.js';
import {
  HEART,
  EDGE,
  GATE,
  HILL,
  ROAD,
  DRIVE,
  COURT,
  POOLS,
  RIVER,
  GRID,
  N,
  STEP,
  riverX,
  inEstate,
  onGrounds,
  heightAt,
  onDrive,
  noise,
} from './estate.js';
import { LIFT } from './ground.js';
import { boulder, pinnacle, strip, disc } from './forms.js';
import { named, raised } from '../buildings/embassy.js';
import { U } from '../render/gfx.js';
import { sheetGeometry } from './water.js';

const CELL = 54,
  CX = HEART.ix * CELL,
  CZ = HEART.iz * CELL,
  STONE = 0xe6d2b0,
  PALE = 0xf6e6c8,
  IRON = 0x23282b;
const at = (X, Z) => heightAt(CX + X, CZ + Z);
// Steepness: metres up per metre along.
const slope = (X, Z) => Math.hypot(at(X + 1.5, Z) - at(X - 1.5, Z), at(X, Z + 1.5) - at(X, Z - 1.5)) / 3;
const nearHouse = (X, Z, m = 0) => X > -28 - m && X < 43 + m && Z > -24 - m && Z < 14 + m,
  inPool = (X, Z, k = 1.25) => POOLS.some((p) => Math.hypot((X - p.x) / p.rx, (Z - p.z) / p.rz) < k);

// ---------- Layout ----------
export const THEME = { name: 'Embassy Hill', kind: 'estate', road: 0x666a69, wall: [STONE], trim: [PALE], floors: [1] };
export const estateLayout = (ix, iz) => ({
  ix,
  iz,
  x: ix * CELL,
  z: iz * CELL,
  theme: THEME,
  park: false,
  estate: true,
  bs: [],
  landmark: 'Embassy Hill',
});
// Blocks along the wall still have half a street in front of them.
export const bordersCity = (ix, iz) =>
  [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ].some(([a, b]) => !inEstate(ix + a, iz + b));

// ---------- One block of the grounds ----------
export function bollard(E, ch, x, y, z) {
  const p = E.part(ch, 'Garden light', x, y + 0.6, z, 0.34, 1.3, 0.34, 0x3a3530, { kind: 'prop' });
  E.box(ch, x, y + 0.4, z, 0.3, 0.9, 0.3, 0x3a3530, p, 'metal');
  E.box(ch, x, y + 1.0, z, 0.26, 0.36, 0.26, 0xffd9a0, p, 'warm');
  E.box(ch, x, y + 1.22, z, 0.36, 0.08, 0.36, 0x3a3530, p, 'metal');
  E.shape(ch, x, y + 0.03, z, 6, 1, 6, 0xffb45c, 'plane', 'lightpool', p);
  E.addLight(ch, x, y + 1.4, z);
}
function cypress(E, ch, x, y, z, s) {
  const r = ch.r,
    p = E.part(ch, 'Cypress', x, y + 2.6 * s, z, 0.5, 5.2 * s, 0.5, 0x4a3a2c, { kind: 'tree' }),
    c = [0x26402a, 0x2f4a2c, 0x223a28];
  E.shape(ch, x, y + 0.7 * s, z, 0.3 * s, 1.6 * s, 0.3 * s, 0x5a4636, 'trunk', 'concrete', p);
  for (let i = 0; i < 6; i++) {
    const k = i / 5,
      w = (1.75 - 1.35 * k * k) * s * (i ? 1 : 0.8);
    E.shape(ch, x, y + (1.1 + k * 5.4) * s, z, w, 2.6 * s, w, c[Math.floor(r() * 3)], 'sphere', 'leaf', p, 0, r() * 6);
  }
}
export function buildGrounds(E, ch, l) {
  const put = (name, make) => named(ch, name, make, 'estate'),
    r = E.rand((l.ix + 50) * 977 + (l.iz + 50) * 31),
    mine = (X, Z) => Math.abs(CX + X - l.x) <= CELL / 2 && Math.abs(CZ + Z - l.z) <= CELL / 2;
  // The outer wall: panels of 6 m with a post between them. The gate is in the middle of the north side.
  const panels = (EDGE * 2) / 6;
  for (const [side, X, k] of [
    ['n', true, -1],
    ['s', true, 1],
    ['w', false, -1],
    ['e', false, 1],
  ])
    for (let i = 0; i < panels; i++) {
      let a = -EDGE + i * 6,
        b = a + 6;
      const gate = side === 'n';
      if (gate && a < GATE && b > -GATE) {
        if (a < -GATE) b = -GATE - 0.5;
        else if (b > GATE) a = GATE + 0.5;
        else continue;
      }
      const m = (a + b) / 2,
        w = b - a,
        x = X ? m : k * EDGE,
        z = X ? k * EDGE : m;
      if (w < 0.6 || !mine(x * 0.999, z * 0.999)) continue;
      put('wall.' + side + i, () => {
        const p = E.part(ch, 'Estate wall', CX + x, 1.7, CZ + z, X ? w : 0.7, 3.4, X ? 0.7 : w, STONE, {
            kind: 'prop',
          }),
          bx = (t, y, W, h, d, c) =>
            E.box(ch, CX + x + (X ? t : 0), y, CZ + z + (X ? 0 : t), X ? W : d, h, X ? d : W, c, p, 'ashlar');
        bx(0, 1.6, w, 3.2, 0.6, STONE);
        bx(0, 3.28, w, 0.22, 0.9, PALE);
        bx(-w / 2, 1.75, 0.8, 3.5, 0.9, STONE);
        bx(-w / 2, 3.6, 1.0, 0.2, 1.1, PALE);
      });
    }
  if (mine(0, -EDGE + 1)) {
    for (const [k, id] of [
      [-1, 'west'],
      [1, 'east'],
    ]) {
      const x = CX + k * (GATE + 0.75),
        z = CZ - EDGE;
      put('gate.pier.' + id, () => {
        const p = E.part(ch, 'Gate pier', x, 2.5, z, 1.5, 5, 1.5, STONE, { kind: 'prop' });
        E.box(ch, x, 2.4, z, 1.5, 4.8, 1.5, STONE, p, 'ashlar');
        E.box(ch, x, 4.9, z, 1.9, 0.24, 1.9, PALE, p, 'ashlar');
        E.shape(ch, x, 5.5, z, 0.95, 0.95, 0.95, 0xffe1ae, 'ball', 'warm', p);
        E.sign(ch, 'THE EMBASSY', x, 2.7, z - 0.77, 1.3, 0.36, '#2b2723', '#ffdca0', Math.PI, p);
        E.addLight(ch, x, 3.6, z - 1.4);
      });
      // The iron gates stand open.
      put('gate.leaf.' + id, () => {
        const gx = CX + k * (GATE - 0.05),
          p = E.part(ch, 'Iron gate', gx, 1.9, z + 2.2, 0.16, 3.4, 4.2, IRON, { kind: 'prop' });
        for (const y of [0.55, 2.0, 3.3]) E.box(ch, gx, y, z + 2.2, 0.08, 0.09, 4.2, IRON, p, 'metal');
        for (let i = 0; i < 14; i++) E.box(ch, gx, 1.95, z + 0.25 + i * 0.3, 0.045, 3.1, 0.045, IRON, p, 'metal');
      });
    }
  }
  // Along the driveway: low walls and garden lights.
  for (let i = 1; i < DRIVE.length - 1; i++) {
    const q = DRIVE[i],
      n = DRIVE[i + 1];
    if (q.z > -37) break;
    for (const k of [-1, 1]) {
      const f = k * (ROAD + 1.2),
        x0 = q.x - q.tz * f,
        z0 = q.z + q.tx * f,
        dx = n.x - n.tz * f - x0,
        dz = n.z + n.tx * f - z0,
        len = Math.hypot(dx, dz) + 0.3,
        X = x0 + dx / 2,
        Z = z0 + dz / 2;
      if (!mine(X, Z) || Z < -EDGE + 5) continue;
      const h = (q.h + n.h) / 2,
        bend = onDrive(X, Z).d;
      if (bend < ROAD + 0.8) continue;
      put('drive.wall.' + (k < 0 ? 'l' : 'r') + i, () => {
        const ry = -Math.atan2(dz, dx),
          rz = Math.atan2(n.h - q.h, len),
          w = Math.abs(Math.cos(ry)) * len + Math.abs(Math.sin(ry)) * 0.5,
          d = Math.abs(Math.sin(ry)) * len + Math.abs(Math.cos(ry)) * 0.5,
          p = E.part(ch, 'Driveway wall', CX + X, h + 0.1, CZ + Z, Math.min(w, 1.9), 1.5, Math.min(d, 1.9), STONE, {
            kind: 'prop',
          });
        E.shape(ch, CX + X, h + 0.05, CZ + Z, len, 1.5, 0.5, STONE, 'box', 'ashlar', p, 0, ry, rz);
        E.shape(ch, CX + X, h + 0.84, CZ + Z, len, 0.14, 0.66, PALE, 'box', 'ashlar', p, 0, ry, rz);
      });
      if (i % 7 === (k < 0 ? 2 : 5)) {
        const x = q.x - q.tz * k * (ROAD + 2.3),
          z = q.z + q.tx * k * (ROAD + 2.3);
        put('drive.light.' + (k < 0 ? 'l' : 'r') + i, () => bollard(E, ch, CX + x, q.h - 0.1, CZ + z));
      }
    }
  }
  // Trees: tall cypresses and red maples near the driveway and the house, others farther out.
  for (let i = 0; i < 34; i++) {
    const X = l.x - CX + (r() - 0.5) * CELL,
      Z = l.z - CZ + (r() - 0.5) * CELL,
      s = r(),
      kind = r(),
      d = onDrive(X, Z).d;
    if (
      Math.max(Math.abs(X), Math.abs(Z)) > EDGE - 5 ||
      d < ROAD + 3.6 ||
      nearHouse(X, Z, 1) ||
      inPool(X, Z) ||
      Math.hypot(X - COURT.x, Z - COURT.z) < COURT.r + 2
    )
      continue;
    const y = at(X, Z);
    if (y < RIVER + 2 || slope(X, Z) > 0.85 || (y < 0 && s < 0.35) || (i > 17 && d > 26)) continue;
    put('tree.' + i, () => {
      const x = CX + X,
        z = CZ + Z;
      if (d < 30 && kind < 0.52) cypress(E, ch, x, y - 0.2, z, 0.75 + s * 0.75);
      else
        raised(ch, y - 0.35, () =>
          kind < 0.68
            ? E.tree(ch, x, z, 0.7 + s * 0.5, 'maple')
            : E.tree(ch, x, z, 0.75 + s * 0.6, kind > 0.9 ? 'pine' : 'broad'),
        );
    });
  }
  // By hand: what frames the view of the house from the driveway.
  [
    [23.5, -27, 1.35],
    [36, -24, 1.5],
    [40, -20, 1.7],
    [-13.5, -43, 1.1],
    [-15.5, -39, 0.9],
    [-17, -21.5, 1.1],
    [-20.5, -18.5, 1.35],
    [-24, -20, 1],
    [26, -60, 1.4],
    [-11.5, -66, 1.3],
    [-13, -69.5, 1.0],
  ].forEach(([X, Z, s], i) => {
    if (mine(X, Z)) put('cypress.' + i, () => cypress(E, ch, CX + X, at(X, Z) - 0.25, CZ + Z, s));
  });
  [
    [36.5, -31, 1.05],
    [20, -49, 0.95],
    [33, -52, 1.15],
    [-13, -50, 0.75],
    [24, -70, 1.1],
  ].forEach(([X, Z, s], i) => {
    if (mine(X, Z)) put('maple.' + i, () => raised(ch, at(X, Z) - 0.35, () => E.tree(ch, CX + X, CZ + Z, s, 'maple')));
  });
  // The street outside the wall is like any other: lamps, signals and trees on the pavement.
  for (const [sx, sz, id] of [
    [-1, -1, 'nw'],
    [1, -1, 'ne'],
    [-1, 1, 'sw'],
    [1, 1, 'se'],
  ]) {
    const out = (x, z) => Math.max(Math.abs(l.x + x - CX), Math.abs(l.z + z - CZ)) > EDGE + 0.8;
    if (out(sx * 19.6, sz * 14.6)) put('street.tree.' + id, () => E.tree(ch, l.x + sx * 19.7, l.z + sz * 14.6, 0.8));
    if (out(sx * 20, sz * 7.8))
      put('street.lamp.' + id, () => E.lamp(ch, l.x + sx * 20, l.z + sz * 7.8, sx > 0 ? 0 : Math.PI));
    if (!inEstate(l.ix + sx, l.iz) || !inEstate(l.ix, l.iz + sz))
      put('street.signal.' + id, () => {
        const x = l.x + sx * 20.6,
          z = l.z + sz * 20.6;
        if (out(sx * 20.6, sz * 20.6)) E.traffic(ch, x, z, sx, sz);
      });
  }
}

// ---------- The land ----------
export class Estate {
  constructor(E) {
    this.E = E;
    const g = (this.group = new THREE.Group());
    g.position.set(CX, 0, CZ);
    g.visible = false;
    E.scene.add(g);
    this.falls = [];
    const M = E.mats,
      add = (geo, mat, o = {}) => {
        const m = new THREE.Mesh(geo, mat);
        m.castShadow = !!o.cast;
        m.receiveShadow = o.receive !== false;
        if (o.order) m.renderOrder = o.order;
        g.add(m);
        return m;
      };
    this.land(add, M);
    this.drive(add, M);
    this.water(add, M);
    this.rocks(M);
    this.brush(M);
    this.mist();
  }
  land(add, M) {
    const n = N + 1,
      p = new Float32Array(n * n * 3),
      q = new Float32Array(n * n * 3),
      I = [];
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = j * n + i,
          x = i * STEP - EDGE,
          z = j * STEP - EDGE,
          H = (a, b) => GRID[Math.max(0, Math.min(N, b)) * n + Math.max(0, Math.min(N, a))],
          v = new THREE.Vector3(H(i - 1, j) - H(i + 1, j), STEP * 2, H(i, j - 1) - H(i, j + 1)).normalize();
        p.set([x, GRID[k], z], k * 3);
        q.set([v.x, v.y, v.z], k * 3); // The lift to the basement goes through here, under the house.
        const open =
          x + STEP > LIFT.x - CX - LIFT.half &&
          x < LIFT.x - CX + LIFT.half &&
          z + STEP > LIFT.z - CZ - LIFT.half &&
          z < LIFT.z - CZ + LIFT.half;
        if (i < N && j < N && !open) I.push(k, k + n, k + 1, k + 1, k + n, k + n + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(q, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * n * 2), 2));
    g.setIndex(I);
    add(g, M.ground, { cast: true });
  }
  drive(add, M) {
    const road = new THREE.MeshStandardMaterial({
        map: M.road.map,
        normalMap: M.road.normalMap,
        color: 0x9a8f84,
        roughness: 0.85,
      }),
      L = DRIVE.map((q) => ({ x: q.x, y: q.h, z: q.z, tx: q.tx, tz: q.tz, s: q.s })),
      E = this.E;
    add(strip(L, -ROAD - 0.35, ROAD + 0.35, 0), road);
    // Lines of light along both edges, and a round forecourt.
    const line = L.filter((q) => q.z < -38);
    for (const k of [-1, 1])
      add(
        strip(line, k * (ROAD - 0.3) - 0.09, k * (ROAD - 0.3) + 0.09, 0.02),
        (this.glow = new THREE.MeshStandardMaterial({ color: 0xffb45c, emissive: 0xff9c38, emissiveIntensity: 1 })),
      );
    this.halo = [];
    for (const k of [-1, 1]) {
      const h = add(
        strip(line, k * (ROAD - 0.3) - 1.5, k * (ROAD - 0.3) + 1.5, 0.035),
        lieOwn(
          new THREE.ShaderMaterial({
            transparent: true,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            uniforms: { night: U.night },
            vertexShader:
              'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
            fragmentShader: `uniform float night;varying vec2 v;void main(){float d=max(0.,1.-abs(v.x*6.-(${(k * (ROAD - 0.3)).toFixed(2)}))/1.5);gl_FragColor=vec4(vec3(1.,.55,.2)*d*d*(.05+night*.42),1.);}`,
          }),
        ),
        { order: 2, receive: false },
      );
      h.userData.k = k;
    }
    const court = add(disc(COURT.r, 0.6), M.slabs, { cast: false });
    court.position.set(COURT.x, HILL + 0.04, COURT.z);
    const ring = add(new THREE.RingGeometry(COURT.r - 0.42, COURT.r - 0.24, 72).rotateX(-Math.PI / 2), this.glow);
    ring.position.set(COURT.x, HILL + 0.055, COURT.z);
  }
  water(add, M) {
    // The water foams where a fall lands.
    const splash = [
        [29, -26.6, 2.6],
        [27.4, -38, 3.3],
      ],
      froth = (x, z) =>
        Math.max(...splash.map(([a, b, w]) => Math.min(1, Math.max(0, 1.5 - Math.hypot((x - a) / w, (z - b) / 1.5))))),
      range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
    for (const p of POOLS)
      add(
        sheetGeometry(
          range(0, Math.PI * 2, 48),
          range(0, 1.2, 20),
          p.y,
          (a, r) => [p.x + Math.cos(a) * p.rx * r, p.z + Math.sin(a) * p.rz * r],
          (x, z) => p.y - at(x, z),
          froth,
        ),
        M.lagoon,
      );
    // The river through the western valley.
    add(
      sheetGeometry(
        range(-150, 168, 106),
        range(-16, 16, 20),
        RIVER,
        (z, d) => [riverX(z) + d, z],
        (x, z) => RIVER - at(x, z),
      ),
      M.creek,
    );
    // A fall is a sheet that leans out a little on its way down.
    const fall = (x, z, w, top, low, yaw = 0, lean = 0.7) => {
      const g = new THREE.PlaneGeometry(w, top - low, 8, 10),
        p = g.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const t = 0.5 - p.getY(i) / (top - low);
        p.setZ(i, lean * Math.sqrt(Math.max(0, t)) + Math.sin(p.getX(i) * 2.3) * 0.12);
      }
      g.computeVertexNormals();
      const m = add(g, M.falls, { order: 3 });
      m.position.set(x, (top + low) / 2, z);
      m.rotation.y = yaw;
      this.falls.push([x + Math.sin(yaw) * lean * 1.6, low, z + Math.cos(yaw) * lean * 1.6, w]);
    };
    fall(29, -25.6, 4.6, HILL - 0.2, POOLS[0].y - 0.1, Math.PI, 1);
    fall(27.4, -37.2, 6, POOLS[0].y + 0.05, POOLS[1].y - 0.1, Math.PI, 0.8);
    for (const [x, z, w, top, yaw] of [
      [-134, -60, 7, 26, 1.57],
      [-136, 22, 9, 30, 1.57],
      [-133, 78, 6, 24, 1.45],
      [-70, 140, 8, 22, 3.14],
      [-20, 139, 6, 17, 3.14],
    ])
      fall(x, z, w, top, yaw > 2 ? -8 : -9, yaw, 5);
  }
  rocks(M) {
    const E = this.E,
      r = E.rand(4117),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      e = new THREE.Euler(),
      c = new THREE.Color(),
      V = (x, y, z) => new THREE.Vector3(x, y, z),
      mesh = (g, L) => {
        const k = new THREE.InstancedMesh(g, M.rock, L.length);
        L.forEach((o, i) => {
          q.setFromEuler(e.set(o.rx || 0, o.ry, o.rz || 0));
          k.setMatrixAt(i, m.compose(V(o.x, o.y, o.z), q, V(o.w, o.h, o.d)));
          k.setColorAt(i, c.set(o.c));
        });
        k.castShadow = k.receiveShadow = true;
        k.computeBoundingSphere();
        this.group.add(k);
      };
    const tone = () => [0x85776c, 0x978675, 0x746a66, 0xa08e7c][Math.floor(r() * 4)],
      sets = [[], [], []];
    for (let i = 0; i < 9000 && sets.flat().length < 620; i++) {
      const x = (r() - 0.5) * 2 * (EDGE - 7),
        z = (r() - 0.5) * 2 * (EDGE - 7),
        s = slope(x, z),
        d = onDrive(x, z).d;
      if (
        (s < 0.8 && r() > 0.02) ||
        d < ROAD + 5 ||
        nearHouse(x, z, -1) ||
        inPool(x, z, 1.1) ||
        (Math.abs(x) > 132 && r() < 0.55)
      )
        continue;
      const k = (1.4 + r() * r() * 5) * (d < 22 || nearHouse(x, z, 14) ? 0.6 : 1);
      sets[i % 3].push({
        x,
        y: at(x, z) - k * 0.12,
        z,
        w: k * (0.8 + r() * 0.6),
        h: k * (0.7 + r() * 0.9),
        d: k * (0.8 + r() * 0.6),
        rx: r() * 0.6,
        ry: r() * 6,
        rz: r() * 0.6,
        c: tone(),
      });
    }
    // Stones round the pools and beside the fall.
    for (const p of POOLS)
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * 6.283 + r() * 0.2,
          x = p.x + Math.cos(a) * p.rx * 1.16,
          z = p.z + Math.sin(a) * p.rz * 1.18,
          k = 0.8 + r() * 1.3;
        if ((p === POOLS[1] && Math.sin(a) > 0.55) || (p === POOLS[0] && Math.sin(a) < -0.8)) continue;
        sets[i % 3].push({ x, y: p.y + 0.1, z, w: k * 1.3, h: k, d: k * 1.2, ry: r() * 6, c: tone() });
      }
    for (const k of [-1, 1])
      for (let i = 0; i < 9; i++) {
        const s = 1.6 + r() * 1.5;
        sets[i % 3].push({
          x: 29 + k * (3.2 + r() * 1.6),
          y: HILL - 0.4 - i * 0.62,
          z: -25.2 - r() * 1.2,
          w: s * 1.3,
          h: s,
          d: s * 1.2,
          ry: r() * 6,
          c: tone(),
        });
      }
    sets.forEach((L, i) => mesh(boulder(i), L));
    // Pinnacles in the valley, thinning out towards the hill, and a few on the rim.
    const tall = [[], [], []],
      spot = (x, z, h, w) => {
        const y = at(x, z);
        tall[tall.flat().length % 3].push({ x, y: y - 2, z, w, h, d: w * (0.8 + r() * 0.4), ry: r() * 6, c: tone() });
      };
    for (const [x, z, h, w] of [
      [-118, -40, 44, 9],
      [-111, -34, 27, 6],
      [-126, -22, 34, 8],
      [-70, -78, 22, 5],
      [-64, -72, 14, 4],
      [-116, 40, 52, 11],
      [-107, 50, 33, 7],
      [-124, 54, 38, 9],
      [-62, 48, 26, 6],
      [-54, 56, 17, 4.5],
      [-60, 100, 40, 9],
      [-50, 108, 25, 6],
      [-96, 108, 46, 10],
      [-104, -92, 36, 8],
      [-120, -100, 30, 7],
      [10, 96, 36, 8],
      [22, 104, 22, 5.5],
      [70, 70, 32, 8],
      [82, 80, 20, 5],
      [100, 30, 24, 6],
      [-66, 14, 15, 4],
    ])
      spot(x, z, h, w);
    for (let i = 0; i < 34; i++) {
      const a = r() * 3,
        x = a < 1 ? -150 - r() * 18 : a < 2 ? 150 + r() * 18 : (r() - 0.5) * 300,
        z = a < 2 ? -110 + r() * 270 : 150 + r() * 18;
      spot(x, z, 16 + r() * 20, 4 + r() * 4);
    }
    tall.forEach((L, i) => mesh(pinnacle(i), L));
  }
  // Low bushes over the slopes. They are only looked at, so they are drawn together.
  brush(M) {
    const E = this.E,
      r = E.rand(9091),
      L = [],
      green = [0x3f5a2c, 0x54702f, 0x6a7f38, 0x33492a],
      red = [0x7f2340, 0x9a2f56, 0x6a1f34];
    for (let i = 0; i < 16000 && L.length < 2300; i++) {
      const x = (r() - 0.5) * 2 * (EDGE - 5),
        z = (r() - 0.5) * 2 * (EDGE - 5),
        d = onDrive(x, z).d;
      if (
        d < ROAD + 2 ||
        nearHouse(x, z, 0) ||
        inPool(x, z, 1.12) ||
        Math.hypot(x - COURT.x, z - COURT.z) < COURT.r + 0.8
      )
        continue;
      const near = d < 20 || nearHouse(x, z, 22);
      if (!near && r() > 0.22) continue;
      const y = at(x, z);
      if (y < RIVER + 0.6 || (slope(x, z) > 1.5 && r() > 0.3)) continue;
      const s = near ? 0.7 + r() * 1.1 : 1.3 + r() * 2.2;
      L.push([
        x,
        y + s * 0.22,
        z,
        s,
        (noise(x * 0.09 + 20, z * 0.09) > 0.62 && near ? red : green)[Math.floor(r() * 3)],
        r() * 6,
      ]);
    }
    const k = new THREE.InstancedMesh(E.geo.leaflo, M.leaf, L.length),
      m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      c = new THREE.Color(),
      y = new THREE.Vector3(0, 1, 0);
    L.forEach(([x, h, z, s, col, a], i) => {
      k.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(x, h, z), q.setFromAxisAngle(y, a), new THREE.Vector3(s * 1.3, s, s * 1.3)),
      );
      k.setColorAt(i, c.set(col));
    });
    k.receiveShadow = true;
    k.computeBoundingSphere();
    this.group.add(k);
  }
  // Mist over the valley floor and at the foot of the falls.
  mist() {
    const r = this.E.rand(311),
      mk = (x, y, z, w, h, o) => {
        const s = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: this.E.dustTexture,
            transparent: true,
            depthWrite: false,
            opacity: o,
            color: 0xffffff,
          }),
        );
        s.position.set(x, y, z);
        s.scale.set(w, h, 1);
        s.userData = { x, o, k: r() * 6 };
        this.group.add(s);
        return s;
      };
    this.fog = [];
    for (let i = 0; i < 30; i++) {
      const z = -130 + r() * 270,
        x = riverX(z) + (r() - 0.5) * 60;
      this.fog.push(mk(x, -5 + r() * 4, z, 50 + r() * 40, 11 + r() * 8, 0.26));
    }
    for (let i = 0; i < 14; i++) this.fog.push(mk(-40 + r() * 150, -4 + r() * 3, 45 + r() * 80, 55, 12, 0.22));
    for (const [x, y, z, w] of this.falls)
      for (let i = 0; i < 2; i++)
        this.fog.push(mk(x + (r() - 0.5) * w * 0.5, y + w * 0.12, z, w * 1.2, w * 0.6, w > 6.5 ? 0.45 : 0.28));
  }
  update(t, x, z) {
    // From the city, its rocks and slopes are far outside the shadow map; drawing them into it anyway would cost more than the street does.
    const cast = onGrounds(x, z, undefined, 110);
    if (cast !== this.cast) {
      this.cast = cast;
      for (const o of this.group.children)
        if (o.castShadow || o.userData.cast) {
          o.userData.cast = true;
          o.castShadow = cast;
        }
    }
    const d = Math.max(Math.abs(x - CX), Math.abs(z - CZ)) - EDGE,
      on = d < 215;
    this.group.visible = on;
    if (!on) return;
    const n = U.night.value;
    this.glow.emissiveIntensity = 0.35 + n * 1.9;
    const c = this.E.scene.fog.color;
    for (const s of this.fog) {
      s.position.x = s.userData.x + Math.sin(t * 0.05 + s.userData.k) * 5;
      s.material.opacity = s.userData.o * (0.35 + 0.65 * U.day.value);
      s.material.color.copy(c).lerp(WHITE, 0.35);
    }
  }
}
const WHITE = new THREE.Color(0xffffff);
