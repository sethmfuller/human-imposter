// What a car needs: petrol, and now and then a wash.
// TANK, PER_LITRE, WASH, burn(), power(), dirt(), muddy(), litres(), brushes(), start() and pumpAt() are pure and tested in tests/. station() builds a petrol station between two blocks (quarter.js calls it); Upkeep connects it all to the running game through E.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';
import { dollars } from '../player/heist.js';
import { PRICE } from './tuning.js';

// Litres in a full tank. Types without one never run dry: somebody else looks after them.
export const TANK = { sedan: 50, hatch: 40, suv: 65, pickup: 70, van: 70, taxi: 55, police: 60, truck: 140 };
export const PER_LITRE = 1.6,
  WASH = 15,
  RANGE = 15000,
  LOW = 0.15,
  CAN = 40,
  CANFUL = 0.3,
  FLOW = 0.11,
  PASS = 4.5;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  $ = (id) => document.getElementById(id);

// The part of a tank that a second takes. speed in m/s, push: how hard the engine pulls, 0 to 1.
export const burn = (type, speed, push, dt) =>
  type in TANK ? dt * ((Math.abs(speed) / RANGE) * (0.7 + 0.6 * clamp(push)) + 0.00006) : 0;
// What the engine still gives. The last drops last for ever, slowly.
export const power = (f) => (f > 0 ? 1 : 0.24);
// Mud in a second: from open ground a lot, from a wet street some, from a dry one hardly any. Heavy rain takes a little off again.
export const dirt = (ground, speed, wet, dt) => {
  const v = Math.abs(speed);
  return v < 1
    ? 0
    : dt * v * (ground === 'grass' ? 0.0016 + 0.0022 * wet : ground === 'gravel' ? 0.0007 : 0.00004 + 0.00022 * wet);
};
export const muddy = (m, d) => clamp(m + d, -1, 1);
export const litres = (type, part) => Math.round((TANK[type] || 0) * part);
// How a car stands in the street: s is a number from 0 to 1 that belongs to it. mud: -1 is just washed, 0 as most cars, 1 a field on wheels.
export const start = (s) => ({ fuel: 0.3 + 0.65 * ((s * 7.31) % 1), mud: ((s * 3.77) % 1) * 0.3 });
// How high the brush across the car hangs: down over the nose, up over the cabin. v: metres to the rear, H and L: the car.
export function brushes(v, H, L) {
  const k = clamp((Math.min(v + L * 0.27, L * 0.4 - v) + 0.55) / 1.1),
    s = k * k * (3 - 2 * k);
  return 0.95 + (H - 0.92) * s + 0.27;
}
// Which side of the pumps somebody stands at, or null. q: {x, z, along}: along is true where the island runs from north to south.
export function pumpAt(P, x, z) {
  let b = null,
    D = 1e9;
  for (const q of P) {
    const a = q.along ? Math.abs(x - q.x) : Math.abs(z - q.z),
      l = q.along ? Math.abs(z - q.z) : Math.abs(x - q.x);
    if (a < 1.2 || a > 4.4 || l > 3.6) continue;
    const d = a + l;
    if (d < D) {
      D = d;
      b = q;
    }
  }
  return b;
}

const NAMES = ['HAPPY LIQUID', 'OLD DINOSAUR', 'GO JUICE', 'PLEASANT FUMES', 'WHEEL FOOD'],
  COLORS = [
    ['#c8402c', 0xc8402c],
    ['#1f6f62', 0x1f6f62],
    ['#27508c', 0x27508c],
    ['#d08a1e', 0xd08a1e],
  ];
// The station fills the whole strip. Only the northern or western block builds it; the other one keeps the middle free.
export function station(o, keep, lamp) {
  const { E, ch, at, far, first } = o;
  at.shape(24, 0.004, 0, 6.02, 1, 42, 0x8a8d90, 'tile', 'road');
  at.box(21.05, 0.1, 0, 0.2, 0.2, 42, 0xe7d6bf);
  if (!first) {
    keep(o, 27, 0, 2.6, 11);
    keep(o, 27, -13.5, 4, 4);
    keep(o, 23.6, 12.5, 5.2, 10);
    if (!far) for (const t of [-17, 17]) lamp(o, 21.9, t, at.face + Math.PI);
    return;
  }
  const [css, color] = COLORS[Math.floor(o.mine() * COLORS.length)],
    name = NAMES[Math.floor(o.mine() * NAMES.length)],
    face = o.a ? [0, Math.PI] : [Math.PI / 2, -Math.PI / 2];
  // The roof over the pumps.
  const roof = at.part('Station roof', 27, 5.05, 0, 11, 0.7, 12, 0xf1ede2, { kind: 'landmark' });
  at.box(27, 5.05, 0, 11, 0.55, 12, 0xf1ede2, 'plain', roof);
  for (const e of [-1, 1]) {
    at.box(27 + e * 5.52, 5.05, 0, 0.06, 0.62, 12.1, color, 'plain', roof);
    at.box(27, 5.05, e * 6.02, 11.1, 0.62, 0.06, color, 'plain', roof);
    const p = at.part('Station post', 27, 2.4, e * 4.3, 0.4, 4.7, 0.4, 0xd8d9d6);
    at.box(27, 2.4, e * 4.3, 0.34, 4.7, 0.34, 0xd8d9d6, 'metal', p);
    at.box(27, 1.0, e * 4.3, 0.42, 1.3, 0.42, color, 'plain', p);
  }
  if (far) {
    at.box(27, 1.0, 0, 0.8, 1.7, 4, color, 'plain');
    return;
  }
  for (const e of [-1, 1])
    E.sign(
      ch,
      name,
      at.x(27, e * 6.07),
      5.05,
      at.z(27, e * 6.07),
      6.4,
      0.5,
      css,
      '#fff6e2',
      e > 0 ? face[0] : face[1],
      roof,
    );
  for (const u of [-3.3, 3.3])
    for (const t of [-3.4, 3.4]) at.box(27 + u, 4.755, t, 1.3, 0.05, 1.3, 0xfff1d6, 'glow', roof);
  E.addLight(ch, at.x(27, 0), 4.4, at.z(27, 0));
  ch.lights.at(-1).p = roof;
  // The island and its two pumps, with a hose on either side.
  at.box(27, 0.08, 0, 1.5, 0.16, 10.4, 0xd9d3c4);
  at.box(27, 0.165, 0, 1.3, 0.02, 10.2, 0xc3bdae);
  ch.floors.push({
    minX: Math.min(at.x(26.25, -5.2), at.x(27.75, 5.2)),
    maxX: Math.max(at.x(26.25, -5.2), at.x(27.75, 5.2)),
    minZ: Math.min(at.z(26.25, -5.2), at.z(27.75, 5.2)),
    maxZ: Math.max(at.z(26.25, -5.2), at.z(27.75, 5.2)),
    minY: -0.01,
    maxY: 0.16,
    p: null,
  });
  const S = (ch.station = { ch, pumps: [], along: !!o.a });
  for (const t of [-2.1, 2.1]) {
    const p = at.part('Petrol pump', 27, 1.06, t, 0.66, 1.8, 1.1, 0xe9e7df);
    at.box(27, 0.98, t, 0.56, 1.62, 1.0, 0xeceae4, 'metal', p);
    at.box(27, 1.88, t, 0.62, 0.28, 1.06, color, 'plain', p);
    at.box(27, 0.3, t, 0.6, 0.26, 1.04, 0x2b2f33, 'plain', p);
    for (const e of [-1, 1]) {
      at.box(27 + e * 0.285, 1.42, t + 0.05, 0.02, 0.34, 0.62, 0x15262a, 'plain', p);
      at.box(27 + e * 0.297, 1.47, t + 0.05, 0.01, 0.1, 0.46, 0xbfe6d8, 'glow', p);
      at.box(27 + e * 0.297, 1.33, t - 0.1, 0.01, 0.07, 0.16, 0xffd9a0, 'glow', p);
      at.box(27 + e * 0.29, 1.05, t + 0.22, 0.05, 0.1, 0.1, 0x33383b, 'plain', p);
      // A nozzle in its holder, and the hose hanging from it.
      at.box(27 + e * 0.36, 1.1, t - 0.36, 0.09, 0.24, 0.07, 0x1c1f22, 'rubber', p);
      at.shape(27 + e * 0.4, 0.98, t - 0.36, 0.05, 0.24, 0.05, 0x9aa0a2, 'cyl', 'metal', p);
      let a = [1.02, -0.36],
        n = 7;
      for (let i = 1; i <= n; i++) {
        const k = i / n,
          b = [1.02 + k * 0.55 - Math.sin(k * Math.PI) * 0.85, -0.36 - 0.16 * Math.sin(k * Math.PI) + k * 0.02],
          m = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03;
        at.shape(
          27 + e * (0.36 + 0.05 * Math.sin(k * 3)),
          (a[0] + b[0]) / 2,
          t + (a[1] + b[1]) / 2,
          0.045,
          m,
          0.045,
          0x15181a,
          'cyl',
          'rubber',
          p,
        );
        a = b;
      }
    }
    S.pumps.push({ ch, p, x: at.x(27, t), z: at.z(27, t), along: !!o.a });
  }
  {
    const p = at.part('Litter bin', 27, 0.62, 0, 0.5, 0.9, 0.5, 0x33524c);
    at.shape(27, 0.6, 0, 0.46, 0.86, 0.46, 0x33524c, 'cyl', 'metal', p);
    at.shape(27, 1.05, 0, 0.5, 0.06, 0.5, 0x22312e, 'cyl', 'metal', p);
    const q = at.part('Water bucket', 27, 0.36, 0.9, 0.34, 0.4, 0.34, 0x3f7fc4);
    at.shape(27, 0.34, 0.9, 0.32, 0.36, 0.32, 0x3f7fc4, 'cyl', 'plain', q);
  }
  // Where to pay, and things for the journey.
  {
    const p = at.part('Station shop', 27, 1.45, -13.5, 3.2, 2.8, 3.2, 0xeceae4);
    at.box(27, 0.45, -13.5, 3.1, 0.8, 3.1, 0xeceae4, 'plain', p);
    at.box(27, 1.55, -13.5, 3.0, 1.4, 3.0, 0x9fc0c4, 'window', p);
    for (const a of [-1, 1])
      for (const b of [-1, 1]) at.box(27 + a * 1.5, 1.45, -13.5 + b * 1.5, 0.12, 2.8, 0.12, 0x33383b, 'metal', p);
    at.box(27, 2.62, -13.5, 3.4, 0.62, 3.4, color, 'plain', p);
    at.box(27, 2.98, -13.5, 3.7, 0.12, 3.7, 0xf1ede2, 'plain', p);
    E.sign(ch, 'PAY · SNACKS', at.x(27, -11.78), 2.62, at.z(27, -11.78), 2.8, 0.42, css, '#fff6e2', face[0], p);
    E.sign(ch, 'PAY · SNACKS', at.x(27, -15.22), 2.62, at.z(27, -15.22), 2.8, 0.42, css, '#fff6e2', face[1], p);
    for (let i = 0; i < 3; i++) {
      const q = at.part('Gas bottles', 28.95, 0.5, -14.3 + i * 0.5, 0.36, 0.9, 0.36, 0xd9952a);
      at.shape(28.95, 0.46, -14.3 + i * 0.5, 0.34, 0.8, 0.34, [0xd9952a, 0x4a7a5a, 0xd9952a][i], 'cyl', 'metal', q);
      at.shape(28.95, 0.92, -14.3 + i * 0.5, 0.14, 0.12, 0.14, 0x9aa0a2, 'cyl', 'metal', q);
    }
    for (const [t, act] of [
      [-12.9, 'order'],
      [-14.1, 'browse'],
    ])
      ch.spots.push({
        x: at.x(24.7, t),
        y: 0.03,
        z: at.z(24.7, t),
        ax: at.x(24.7, t),
        az: at.z(24.7, t),
        yaw: at.face + Math.PI,
        act,
        h: 0,
        p,
        staff: false,
        f: 0,
        b: null,
        used: null,
      });
  }
  // The price, high up.
  {
    const p = at.part('Price sign', 22.4, 2.6, -18.6, 1.7, 5.2, 0.3, color);
    for (const e of [-1, 1]) at.box(22.4 + e * 0.7, 2.3, -18.6, 0.12, 4.6, 0.12, 0x33383b, 'metal', p);
    at.box(22.4, 4.1, -18.6, 1.8, 2.2, 0.24, color, 'plain', p);
    for (const e of [-1, 1]) {
      const z = -18.6 + e * 0.13,
        f = e > 0 ? face[0] : face[1];
      E.sign(ch, 'FUEL', at.x(22.4, z), 4.75, at.z(22.4, z), 1.5, 0.5, css, '#fff6e2', f, p);
      E.sign(ch, '$' + PER_LITRE.toFixed(2), at.x(22.4, z), 4.1, at.z(22.4, z), 1.6, 0.6, '#12181a', '#bfe6d8', f, p);
      E.sign(ch, 'WASH $' + WASH, at.x(22.4, z), 3.45, at.z(22.4, z), 1.6, 0.42, css, '#fff6e2', f, p);
    }
  }
  // The wash: two walls, a roof, and a frame with three brushes that goes over the car.
  {
    const t = 12.5,
      L = 9.4,
      mid = 30.4;
    for (const e of [-1, 1]) {
      const p = at.part('Car wash wall', mid + e * 2.35, 1.65, t, 0.16, 3.3, L, 0xdfe6e6);
      at.box(mid + e * 2.35, 0.5, t, 0.14, 1.0, L, color, 'plain', p);
      for (let i = 0; i < 4; i++)
        at.box(mid + e * 2.35, 1.95, t - L / 2 + ((i + 0.5) * L) / 4, 0.06, 1.75, L / 4 - 0.14, 0xa9cfd2, 'window', p);
      for (let i = 0; i <= 4; i++)
        at.box(mid + e * 2.35, 1.95, t - L / 2 + (i * L) / 4, 0.13, 1.9, 0.12, 0xf1ede2, 'metal', p);
    }
    const p = at.part('Car wash roof', mid, 3.45, t, 5.1, 0.34, L + 0.3, 0xf1ede2);
    at.box(mid, 3.45, t, 5.1, 0.3, L + 0.3, 0xf1ede2, 'plain', p);
    for (const e of [-1, 1]) {
      at.box(mid, 3.48, t + e * (L / 2 + 0.18), 5.1, 0.62, 0.06, color, 'plain', p);
      const z = t + e * (L / 2 + 0.23);
      E.sign(ch, 'CAR WASH', at.x(mid, z), 3.48, at.z(mid, z), 3.4, 0.46, css, '#fff6e2', e > 0 ? face[0] : face[1], p);
      at.box(mid, 3.27, t + e * 2.4, 3.4, 0.04, 0.16, 0xeaf6ff, 'glow', p);
    }
    at.box(mid, 0.02, t, 3.9, 0.02, L, 0x5c6468);
    at.box(mid, 0.032, t, 0.3, 0.02, L - 0.6, 0x2b3033, 'metal');
    E.addLight(ch, at.x(mid, t), 3.0, at.z(mid, t));
    Object.assign(ch.lights.at(-1), { p, dim: true });
    S.wash = { ch, p, x: at.x(mid, t), z: at.z(mid, t), yaw: o.a ? 0 : Math.PI / 2, L };
  }
  // Somebody is filling up already.
  if (o.r() < 0.6) {
    const e = o.r() < 0.5 ? -1 : 1,
      t = o.r() < 0.5 ? -2.1 : 2.1,
      type = ['sedan', 'hatch', 'suv', 'pickup'][Math.floor(o.r() * 4)],
      c = [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x2f4a3c][Math.floor(o.r() * 5)];
    E.car(
      ch,
      at.x(27 + e * 2.75, t),
      at.z(27 + e * 2.75, t),
      c,
      (o.a ? 0 : Math.PI / 2) + (o.r() < 0.5 ? Math.PI : 0),
      type,
    );
    ch.cars.at(-1).lot = true;
  }
}

// ---------- The brushes ----------
let bristle = null,
  wool = null;
function brush(len) {
  // a star with many arms, in two colours
  const n = 22,
    s = new THREE.Shape();
  for (let i = 0; i < n * 2; i++) {
    const a = (i * Math.PI) / n,
      r = i % 2 ? 0.17 : 0.36;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(r ? Math.cos(a) * r : 0, Math.sin(a) * r);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: len, bevelEnabled: false, steps: 6, curveSegments: 1 }),
    p = g.attributes.position,
    c = [];
  for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i),
      a = Math.atan2(p.getY(i), p.getX(i)) + z * 0.9,
      r = Math.hypot(p.getX(i), p.getY(i));
    p.setXY(i, Math.cos(a) * r, Math.sin(a) * r);
    const q = ((Math.floor((Math.atan2(p.getY(i), p.getX(i)) / Math.PI + 1) * 3 + z * 1.4) % 2) + 2) % 2,
      k = 0.35 + r * 1.6;
    c.push(...(q ? [0.05, 0.22, 0.55] : [0.62, 0.07, 0.06]).map((v) => v * k));
  }
  g.translate(0, 0, -len / 2);
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  g.computeVertexNormals();
  return g;
}
export class Upkeep {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.fill = null;
    this.said = 0;
    this.due = 0;
    this.filled = this.washed = false;
    this.last = -1;
    this.boom = [];
    this.tick = 0;
  }
  make() {
    const E = this.E,
      g = new THREE.Group();
    wool ||= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
    bristle ||= [brush(2.1), brush(3.1)];
    const box = (w, h, d, x, y) => {
      const m = new THREE.Mesh(E.geo.box, E.mats.metal);
      m.scale.set(w, h, d);
      m.position.set(x, y, 0);
      g.add(m);
    };
    for (const e of [-1, 1]) box(0.2, 3.1, 0.36, e * 2.1, 1.56);
    box(4.4, 0.22, 0.36, 0, 3.08);
    const B = [-1, 1].map(() => {
      const m = new THREE.Mesh(bristle[0], wool);
      m.rotation.x = -Math.PI / 2;
      m.position.y = 1.25;
      g.add(m);
      return m;
    });
    const t = new THREE.Mesh(bristle[1], wool);
    t.rotation.y = Math.PI / 2;
    g.add(t);
    g.userData = { side: B, top: t };
    g.traverse((m) => {
      m.castShadow = m.receiveShadow = true;
    });
    return g;
  }
  // What the car is like, for a car that had no numbers yet.
  of(v) {
    if (!v.care) v.care = start(Math.abs(Math.sin(v.x * 12.9898 + v.z * 78.233) * 43758.5453) % 1);
    return v.care;
  }
  stations() {
    return this.E.localChunks()
      .filter((c) => c.station)
      .map((c) => c.station);
  }
  pump() {
    const v = this.E.getVehicle();
    if (!v || Math.abs(v.speed) > 0.8 || v.wreck || !(v.type in TANK)) return null;
    for (const s of this.stations()) {
      const q = pumpAt(
        s.pumps.filter((q) => this.E.activePart(q.p)),
        v.x,
        v.z,
      );
      if (q) return q;
    }
    return null;
  }
  bay() {
    const v = this.E.getVehicle();
    if (!v || Math.abs(v.speed) > 1.2 || v.wreck || VEHICLES[v.type].H > 2.5 || VEHICLES[v.type].L > 6) return null;
    for (const s of this.stations()) {
      const w = s.wash;
      if (
        w &&
        this.E.activePart(w.p) &&
        Math.hypot(v.x - w.x, v.z - w.z) < 2.6 &&
        Math.abs(Math.sin(v.yaw - w.yaw)) < 0.35
      )
        return w;
    }
    return null;
  }
  get busy() {
    return !!this.on;
  }
  // What the engine still gives, for move() in movement.js.
  power(v) {
    return v.type in TANK ? power(this.of(v).fuel) : 1;
  }
  hint() {
    if (this.on) return this.on.t < PASS ? 'Soap. Keep the windows shut' : 'Rinsing';
    const v = this.E.getVehicle();
    if (!v) return null;
    if (this.fill) return litres(v.type, this.fill.part) + ' litres · ' + dollars(this.fill.paid) + ' · F stop';
    if (this.pump()) {
      const n = litres(v.type, 1 - this.of(v).fuel);
      return n < 2 ? 'The tank is full' : 'F · Fill up · ' + n + ' litres for ' + dollars(Math.ceil(n * PER_LITRE));
    }
    if (this.bay()) return 'F · Car wash · ' + dollars(WASH);
    return null;
  }
  press() {
    const E = this.E,
      v = E.getVehicle();
    if (!v || E.jobs.on) return false;
    if (this.on) return true;
    if (this.fill) {
      this.stop();
      return true;
    }
    if (this.pump()) {
      if (litres(v.type, 1 - this.of(v).fuel) < 2) return false;
      if (E.heist.wallet.cash < 1) {
        E.notify('They take cash. You have none.');
        E.sound('bad');
        return true;
      }
      this.fill = { part: 0, paid: 0, owe: 0, x: v.x, z: v.z };
      E.sound('clank', 0.8);
      return true;
    }
    const w = this.bay();
    if (w) {
      if (!E.heist.wallet.spend(WASH)) {
        E.notify('The wash costs ' + dollars(WASH) + ', in cash.');
        E.sound('bad');
        return true;
      }
      E.heist.saveMoney();
      E.sound('good');
      this.on = { w, t: 0, v, z: 0 };
      v.speed = v.side = 0;
      return true;
    }
    return false;
  }
  stop() {
    const f = this.fill;
    this.fill = null;
    if (!f) return;
    this.E.heist.saveMoney();
    this.E.sound('clank', 0.7);
    if (f.part > 0.02) {
      this.filled = true;
      this.E.notify(
        this.of(this.E.getVehicle() || { x: 0, z: 0 }).fuel > 0.99
          ? 'Full. The pump says thank you, in a voice nobody recorded.'
          : 'That will do for a while.',
      );
    }
  }
  // A can of petrol, brought to where the player stands. Returns why not, or null.
  can() {
    const E = this.E,
      v = E.getVehicle() || E.getParked();
    if (!v || !(v.type in TANK)) return 'You need a car for that';
    if (this.of(v).fuel > LOW) return 'There is enough in the tank';
    if (E.chased()) return 'Not while they are after you';
    if (!E.heist.wallet.settle(CAN)) return 'That costs ' + dollars(CAN);
    E.heist.saveMoney();
    v.care.fuel += CANFUL;
    E.sound('good');
    return null;
  }
  ground(x, z) {
    const E = this.E,
      s = E.surface(x, z, E.player.y);
    if (s !== 'stone') return s;
    const l = E.layoutAt(x, z);
    if (!l) return s;
    const u = x - l.x,
      v = z - l.z;
    if (l.park && Math.max(Math.abs(u), Math.abs(v)) < 20) return 'grass';
    const k = Math.abs(u) >= Math.abs(v) ? (u > 0 ? 'e' : 'w') : v > 0 ? 's' : 'n';
    return l.sides?.[k]?.kind === 'green' && Math.max(Math.abs(u), Math.abs(v)) > 20.5 ? 'grass' : s;
  }
  // Somebody shot at a pump: first it leaks, then it is no longer there.
  shot(p) {
    if (p?.name !== 'Petrol pump' || !this.E.activePart(p)) return;
    p.shots = (p.shots || 0) + 1;
    if (p.shots === 1) {
      this.E.scars.jets.push({ x: p.x, y: 0.9, z: p.z, t: 14, p });
      this.E.notify('It is leaking. This would be a good moment to walk away.');
    } else this.boom.push({ p, t: 0.12 });
  }
  update(dt) {
    const E = this.E,
      v = E.getVehicle();
    // Pumps that were blown up take the other ones with them.
    for (const s of this.stations())
      for (const q of s.pumps) {
        const alive = E.activePart(q.p);
        if (q.was && !alive && q.p.name === 'Petrol pump') this.boom.push({ q, t: 0.25 + Math.random() * 0.5 });
        if (alive && !q.was) q.p.shots = 0;
        q.was = alive;
      }
    for (const b of this.boom.slice())
      if ((b.t -= dt) <= 0) {
        this.boom.splice(this.boom.indexOf(b), 1);
        const x = b.p?.x ?? b.q.x,
          z = b.p?.z ?? b.q.z;
        E.weapons.detonate(new THREE.Vector3(x, 1.1, z), b.p ? 6.5 : 7.5, 'The petrol went up');
      }
    this.wash(dt);
    if (!v) {
      this.fill = null;
      this.draw(null);
      return;
    }
    const c = this.of(v),
      pull = E.holdsGas?.() ?? 0;
    if (v.type in TANK && !this.on && !this.fill) {
      const was = c.fuel;
      c.fuel = Math.max(0, c.fuel - burn(v.type, v.speed, pull, dt));
      if (was > LOW && c.fuel <= LOW) E.notify('Low on petrol. Stations are marked F on the map');
      if (was > 0 && c.fuel === 0)
        E.notify('The tank is empty. It still rolls, slowly. Your phone knows somebody with a can');
    }
    if ((this.due -= dt) < 0) {
      const n = 0.25 - this.due;
      this.due = 0.25;
      c.mud = muddy(c.mud, dirt(this.ground(v.x, v.z), v.speed, E.wetness(), n));
      if (!v.wreck && this.ground(v.x, v.z) === 'grass' && Math.abs(v.speed) > 7)
        E.puff(v.x + Math.sin(v.yaw) * 1.8, v.y + 0.2, v.z + Math.cos(v.yaw) * 1.8, 0.45, 1, 0x5a4630);
    }
    const f = this.fill;
    if (f) {
      const m = Math.hypot(v.x - f.x, v.z - f.z) > 0.5 || Math.abs(v.speed) > 0.6;
      let k = Math.min(FLOW * dt, 1 - c.fuel);
      f.owe += k * TANK[v.type] * PER_LITRE;
      let dry = false;
      while (f.owe >= 1) {
        if (!E.heist.wallet.spend(1)) {
          dry = true;
          break;
        }
        f.owe--;
        f.paid++;
      }
      if (!dry && !m) {
        c.fuel += k;
        f.part += k;
      }
      if ((this.tick -= dt) < 0) {
        this.tick = 0.28;
        E.sound('click', 0.18);
      }
      if (m || dry || c.fuel >= 0.999) {
        if (c.fuel >= 0.999) c.fuel = 1;
        this.stop();
        if (dry) E.notify('That was all your cash.');
      }
    }
    this.look(v);
    this.draw(v);
  }
  // Puts mud and foam on the car's paint.
  look(v) {
    const u = v.model?.userData.muck?.value;
    if (u) {
      u.x = this.of(v).mud;
      if (!this.on) u.y = -99;
    }
  }
  wash(dt) {
    const E = this.E,
      o = this.on;
    for (const s of this.stations()) {
      const w = s.wash;
      if (!w) continue;
      if (!w.g) {
        w.g = this.make();
        w.g.rotation.y = w.yaw;
        w.ch.group.add(w.g);
        w.at = -w.L / 2 + 0.5;
        E.prepare?.(w.g);
      }
      w.g.visible = E.activePart(w.p);
      if (o?.w === w) continue;
      w.at += (-w.L / 2 + 0.5 - w.at) * Math.min(1, dt * 1.5);
      this.pose(w, 0, null);
    }
    if (!o) return;
    const v = o.v,
      w = o.w;
    if (E.getVehicle() !== v || !E.activePart(w.p)) {
      this.on = null;
      return;
    }
    o.t += dt;
    v.speed = v.side = v.spin = 0;
    const c = this.of(v),
      L = VEHICLES[v.type].L,
      k = o.t / PASS,
      q = k < 1 ? k : 2 - k,
      z = (-1 + 2 * q) * (L / 2 + 0.6),
      turned = Math.cos(v.yaw - w.yaw) > 0 ? 1 : -1;
    // z runs from the nose to the tail. The frame's own way depends on which end the car came in by.
    const cz = o.w.yaw ? v.x - w.x : v.z - w.z,
      mid = cz;
    w.at = mid + z * turned;
    this.pose(w, dt, VEHICLES[v.type], z);
    const u = v.model.userData.muck.value;
    u.y = z;
    if (k >= 1) c.mud = -1;
    u.x = c.mud;
    if ((this.tick -= dt) < 0) {
      this.tick = 0.3;
      E.sound('spray', 0.5);
    }
    const X = w.yaw ? w.x + w.at : w.x,
      Z = w.yaw ? w.z : w.z + w.at;
    if ((o.p = (o.p || 0) - dt) < 0) {
      o.p = 0.09;
      const e = (Math.random() - 0.5) * 3.6;
      E.puff(X + (w.yaw ? 0 : e), 0.5 + Math.random() * 1.6, Z + (w.yaw ? e : 0), 0.32, 1, 0xe6f1f4);
    }
    if (k >= 2) {
      this.on = null;
      u.y = -99;
      this.washed = true;
      E.sound('good');
      E.cover.story && E.cover.cover.add(-12);
      E.notify('Clean. The residents nod at the car, and then at you.');
    }
  }
  pose(w, dt, V, z = 0) {
    const g = w.g,
      U = g.userData;
    w.yaw ? g.position.set(w.x + w.at, 0, w.z) : g.position.set(w.x, 0, w.z + w.at);
    const half = V ? V.W / 2 + 0.24 : 1.72;
    U.side.forEach((m, i) => {
      const e = i ? 1 : -1,
        x = e * half;
      m.position.x += (x - m.position.x) * Math.min(1, dt * 6 || 1);
      m.rotation.z += dt * 7 * e;
    });
    const y = V ? brushes(z, V.H, V.L) : 2.72;
    U.top.position.y += (y - U.top.position.y) * Math.min(1, dt * 8 || 1);
    U.top.rotation.z += dt * 7;
  }
  // The gauge.
  draw(v) {
    const g = $('fuel');
    if (!g) return;
    const has = !!v && v.type in TANK,
      n = has ? Math.round(this.of(v).fuel * 100) : -1;
    if (n === this.last) return;
    this.last = n;
    g.classList.toggle('hidden', !has);
    if (!has) return;
    $('fuelFill').style.width = n + '%';
    g.classList.toggle('low', n <= LOW * 100);
    g.setAttribute('aria-label', 'Petrol: ' + n + ' percent');
  }
}
