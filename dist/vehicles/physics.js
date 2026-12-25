// Things that tumble: rubble, and cars after a hard crash or a blast. The engine is Rapier (dist/rapier/), loaded once the game runs.
// Everything else keeps its own simple movement. A car is only handed to the engine while it is out of control, and rubble falls asleep where it lies.
// contact(), closing(), ease() and lanePose() are pure and tested in tests/. Physics connects them to the running game through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';
import { toCar, fromCar } from '../people/nav.js';

export const CRASH = 5.5; // m/s at which two cars meet: slower ones only stop each other
const WALL = 10,
  CHAIN = 3.2,
  G = 15.5,
  STEP = 1 / 60; // m/s: into a wall; one car set off by another
const PIECES = [150, 340]; // rubble at most, on Performance and otherwise
const GONE = 14,
  LONG = 95,
  LAST = 400; // seconds until a wreck is taken away, until rubble is, and until something the player threw is
const TILE = 4,
  CELL = 4; // metres: ground and solids near moving things are added in squares of this size
const HEAVY = { tram: 16000, bus: 6500, truck: 5200, van: 2100, ambulance: 2600, tow: 4800, suv: 1900, pickup: 1900 };
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Two cars seen from above, {x,z,yaw,L,W}: null while they are more than `margin` apart, or the way out of the overlap, from a to b, and how deep it is.
export function contact(a, b, margin = 0) {
  const axes = [a, b].flatMap((c) => [
      [Math.cos(c.yaw), -Math.sin(c.yaw)],
      [Math.sin(c.yaw), Math.cos(c.yaw)],
    ]),
    dx = b.x - a.x,
    dz = b.z - a.z,
    reach = (c, [x, z]) =>
      (c.W / 2) * Math.abs(Math.cos(c.yaw) * x - Math.sin(c.yaw) * z) +
      (c.L / 2) * Math.abs(Math.sin(c.yaw) * x + Math.cos(c.yaw) * z);
  let best = null;
  for (const n of axes) {
    const d = dx * n[0] + dz * n[1],
      deep = reach(a, n) + reach(b, n) + margin - Math.abs(d);
    if (deep <= 0) return null;
    if (!best || deep < best.deep) best = { deep, nx: n[0] * (d < 0 ? -1 : 1), nz: n[1] * (d < 0 ? -1 : 1) };
  }
  return best;
}
// How fast a and b come together along that line. A velocity is [x, z].
export const closing = (va, vb, n) => (va[0] - vb[0]) * n.nx + (va[1] - vb[1]) * n.nz;
// How much of the way back into its lane a car still has to go, after d of l metres: 1 to 0, without a jerk at either end.
export const ease = (d, l) => {
  const k = clamp(1 - d / l, 0, 1);
  return k * k * (3 - 2 * k);
};
// Whether a car that came to rest can simply drive on: on its wheels, near its lane, and not facing the wrong way.
export const lanePose = (up, off, turned) => up > 0.85 && off < 7 && Math.abs(angle(turned)) < 1.9;

const V = new THREE.Vector3(),
  Q = new THREE.Quaternion(),
  M = new THREE.Matrix4(),
  X = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1),
  EU = new THREE.Euler();
const upright = (yaw) => Q.setFromEuler(EU.set(0, yaw, 0, 'YXZ'));

export class Physics {
  constructor(E) {
    this.E = E;
    this.world = null;
    this.R = null;
    this.asked = false;
    this.pieces = [];
    this.wrecks = new Map();
    this.solids = new Map();
    this.tiles = new Map();
    this.movers = new Map();
    this.grids = new WeakMap();
    this.acc = 0;
    this.scan = 0;
    this.away = 5;
    // A lump of masonry: a box with its corners knocked about.
    const g = new THREE.BoxGeometry(1, 1, 1),
      p = g.attributes.position,
      k = (v) => Math.sin(v * 127.1) * 0.5;
    for (let i = 0; i < p.count; i++) {
      const x = Math.sign(p.getX(i)),
        y = Math.sign(p.getY(i)),
        z = Math.sign(p.getZ(i)),
        h = x * 1.3 + y * 2.7 + z * 4.1;
      p.setXYZ(i, x * (0.42 + 0.14 * k(h)), y * (0.42 + 0.14 * k(h + 1)), z * (0.42 + 0.14 * k(h + 2)));
    }
    g.computeVertexNormals();
    this.mesh = new THREE.InstancedMesh(
      g,
      new THREE.MeshStandardMaterial({ roughness: 0.94, flatShading: true }),
      PIECES[1],
    );
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    E.scene.add(this.mesh);
  }
  get ready() {
    return !!this.world;
  }
  // 4 MB, so the game does not wait for it. Without it rubble still falls, and cars still stop each other.
  async load() {
    if (this.asked) return;
    this.asked = true;
    try {
      const m = await import('../vendor/rapier/rapier.js'),
        R = m.default?.World ? m.default : m;
      await R.init();
      this.R = R;
      await this.warm();
      this.world = new R.World({ x: 0, y: -G, z: 0 });
      this.world.timestep = STEP;
      for (const d of this.pieces) this.embody(d);
    } catch (e) {
      console.warn('Physics engine not available, using simple motion', e);
    }
  }
  // The engine's first steps are slow, because the browser is still compiling it. A little pile in a world of its own takes them, spread over some frames, so that the first blast does not stutter.
  async warm() {
    const R = this.R,
      W = new R.World({ x: 0, y: -G, z: 0 }),
      add = (d, b) => W.createCollider(d, b);
    add(R.ColliderDesc.cuboid(9, 1, 9));
    add(
      R.ColliderDesc.convexHull(
        new Float32Array([0, 1, 0, 4, 1, 0, 0, 2, 4, 4, 2, 4, 0, 0, 0, 4, 0, 0, 0, 0, 4, 4, 0, 4]),
      ),
    );
    for (let i = 0; i < 60; i++)
      add(
        R.ColliderDesc.cuboid(0.2, 0.15, 0.2),
        W.createRigidBody(
          R.RigidBodyDesc.dynamic()
            .setTranslation((i % 5) * 0.35 - 0.7, 1.3 + Math.floor(i / 5) * 0.35, (i % 3) * 0.35)
            .setCcdEnabled(i < 4),
        ),
      );
    for (let i = 0; i < 40; i++) {
      W.step();
      if (i % 4 === 3) await new Promise((r) => setTimeout(r, 16));
    }
    W.free();
  }
  // ---------- Rubble ----------
  // Breaks part p into count lumps of its own colour, somewhere inside the space it took up.
  fragment(p, count = 6) {
    const max = PIECES[this.E.lowQuality() ? 0 : 1];
    for (let i = 0; i < count; i++) {
      while (this.pieces.length >= max) this.discard(this.pieces.shift());
      const s = rnd(0.2, 0.72),
        d = {
          s: new THREE.Vector3(s * rnd(0.8, 1.7), s * rnd(0.55, 1.05), s * rnd(0.5, 1)),
          p: new THREE.Vector3(
            p.x + rnd(-0.42, 0.42) * Math.min(5, p.w),
            p.y + rnd(-0.4, 0.4) * p.h,
            p.z + rnd(-0.42, 0.42) * Math.min(5, p.d),
          ),
          q: new THREE.Quaternion().setFromEuler(EU.set(rnd(0, 6), rnd(0, 6), rnd(0, 6))),
          v: new THREE.Vector3(rnd(-1.4, 1.4), rnd(-0.5, 1.5), rnd(-1.4, 1.4)),
          w: new THREE.Vector3(rnd(-3, 3), rnd(-3, 3), rnd(-3, 3)),
          color: new THREE.Color(p.color).multiplyScalar(rnd(0.72, 1.08)),
          age: 0,
          rest: false,
          body: null,
        };
      this.pieces.push(d);
      if (this.world) this.embody(d);
    }
    this.scan = 0;
  }
  // One flat piece, such as the bonnet of a car.
  sheet(p, q, s, v, w, color) {
    const max = PIECES[this.E.lowQuality() ? 0 : 1];
    while (this.pieces.length >= max) this.discard(this.pieces.shift());
    const d = {
      s: s.clone().divideScalar(0.84),
      p,
      q,
      v,
      w,
      color: new THREE.Color(color),
      age: 0,
      rest: false,
      body: null,
    };
    this.pieces.push(d);
    if (this.world) this.embody(d);
    this.scan = 0;
    return d;
  }
  embody(d) {
    const R = this.R,
      T = d.thing,
      b = this.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(d.p.x, d.p.y, d.p.z)
          .setRotation(d.q)
          .setLinvel(d.v.x, d.v.y, d.v.z)
          .setAngvel(d.w)
          .setAngularDamping(T ? 0.9 : 0.6)
          .setLinearDamping(0.05)
          .setCcdEnabled(!!T),
      ),
      D = R.ColliderDesc.cuboid(d.s.x * 0.42, d.s.y * 0.42, d.s.z * 0.42)
        .setFriction(T ? 0.7 : 0.85)
        .setRestitution(T ? 0.26 : 0.08);
    this.world.createCollider(T ? D.setMass(T.K.m) : D.setDensity(1.8), b);
    d.body = b;
    d.rest = false;
  }
  discard(d) {
    if (d.body) {
      this.world.removeRigidBody(d.body);
      d.body = null;
    }
    d.gone = true;
    d.thing?.drop();
  }
  // Something the player threw or put down (toss.js): it tumbles like rubble, but is drawn as what it is (d.thing.g).
  toss(d) {
    const S = d.thing.size,
      m = (v) => Math.max(0.03, v) / 0.84;
    Object.assign(d, {
      s: new THREE.Vector3(m(S.x), m(S.y), m(S.z)),
      color: new THREE.Color(1, 1, 1),
      age: 0,
      rest: false,
      body: null,
    });
    while (this.pieces.length >= PIECES[this.E.lowQuality() ? 0 : 1]) this.discard(this.pieces.shift());
    this.pieces.push(d);
    if (this.world) this.embody(d);
    d.thing.g.position.copy(d.p);
    d.thing.g.quaternion.copy(d.q);
    this.scan = 0;
    return d;
  }
  // Takes it out of the engine again. keep: it goes on existing, in the player's hands.
  remove(d, keep) {
    const T = d.thing;
    if (keep) d.thing = null;
    this.discard(d);
    if (keep) d.thing = T;
    this.pieces = this.pieces.filter((q) => q !== d);
    this.changed = true;
  }
  // Repairs take the rubble away with them, from the box b.
  sweep(b, m = 0.3) {
    const old = this.pieces.length;
    this.pieces = this.pieces.filter((d) => {
      const p = d.p;
      if (
        p.x < b.minX - m ||
        p.x > b.maxX + m ||
        p.y < b.minY - m ||
        p.y > b.maxY + m ||
        p.z < b.minZ - m ||
        p.z > b.maxZ + m
      )
        return true;
      this.discard(d);
      return false;
    });
    if (old !== this.pieces.length) this.changed = true;
  }
  // Throws everything loose near q, and the cars that a blast of radius r did not destroy.
  blast(q, r) {
    const E = this.E,
      far = r * 2.4;
    for (const d of this.pieces) {
      V.copy(d.p).sub(q);
      const l = V.length();
      if (l > far) continue;
      const f = (1 - l / far) * rnd(9, 17);
      V.divideScalar(Math.max(0.4, l)).multiplyScalar(f);
      V.y += f * 0.45;
      const w = { x: rnd(-9, 9), y: rnd(-9, 9), z: rnd(-9, 9) };
      if (d.body) {
        const v = d.body.linvel();
        d.body.setLinvel({ x: v.x + V.x, y: v.y + V.y, z: v.z + V.z }, true);
        d.body.setAngvel(w, true);
      } else {
        d.v.add(V);
        d.w.set(w.x, w.y, w.z);
      }
      d.rest = false;
    }
    if (!this.world) return;
    for (const p of this.parked(q.x, q.z, q.y)) if (Math.hypot(p.x - q.x, p.z - q.z) < r * 1.7) this.loosen(p.p);
    for (const c of [...E.life.cars, E.getVehicle()]) {
      if (!c) continue;
      const dx = c.x - q.x,
        dy = (c.y || 0) - q.y,
        dz = c.z - q.z,
        l = Math.hypot(dx, dz);
      if (l > far || Math.abs(dy) > 5) continue;
      const w = this.release(c),
        m = w.body.mass(),
        f = (1 - l / far) * 13 * Math.min(1, 1500 / m);
      const v = w.body.linvel();
      w.body.setLinvel(
        { x: v.x + (dx / Math.max(1, l)) * f, y: v.y + f * 0.62, z: v.z + (dz / Math.max(1, l)) * f },
        true,
      );
      w.body.setAngvel({ x: rnd(-1, 1) * f * 0.4, y: rnd(-1, 1) * f * 0.3, z: rnd(-1, 1) * f * 0.4 }, true);
    }
  }
  // ---------- Cars ----------
  size(c) {
    const V = VEHICLES[c.type];
    return { x: c.x, z: c.z, yaw: c.yaw, L: V.L, W: V.W };
  }
  velocity(c) {
    const w = this.wrecks.get(c);
    if (w) {
      const v = w.body.linvel();
      return [v.x, v.z];
    }
    const s = c.speed ?? c.v,
      l = c.side || 0;
    return [-Math.sin(c.yaw) * s + Math.cos(c.yaw) * l, -Math.cos(c.yaw) * s - Math.sin(c.yaw) * l];
  }
  // Lets go of a car: from now on the engine moves it, with the speed it had.
  release(c) {
    let w = this.wrecks.get(c);
    if (w) {
      w.t = 0;
      w.still = 0;
      w.body.wakeUp();
      return w;
    }
    const R = this.R,
      D = VEHICLES[c.type],
      m = HEAVY[c.type] || 1350,
      [vx, vz] = this.velocity(c),
      y = Math.max(c.y || 0, this.E.floorAt(c.x, c.z, (c.y || 0) + 0.05, (c.y || 0) + 0.05)),
      r = D.wr || 0.36,
      hw = D.W / 2,
      hl = D.L / 2,
      b = this.world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation(c.x, y + 0.03, c.z)
          .setRotation(upright(c.yaw))
          .setLinvel(vx, 0, vz)
          .setAngularDamping(0.5)
          .setLinearDamping(0.12)
          .setCcdEnabled(true),
      ),
      add = (d) => this.world.createCollider(d.setRestitution(0.12), b);
    // Heavy below and light above, on four round wheels that slide rather than roll.
    add(
      R.ColliderDesc.cuboid(hw - 0.03, 0.3, hl - 0.04)
        .setTranslation(0, 0.58, 0)
        .setMass(m * 0.82)
        .setFriction(0.35),
    );
    add(
      R.ColliderDesc.cuboid(hw - 0.16, Math.max(0.2, (D.H - 0.86) / 2), D.H > 2 ? hl - 0.2 : hl * 0.5)
        .setTranslation(0, 0.86 + Math.max(0.2, (D.H - 0.86) / 2), D.H > 2 ? 0 : 0.2)
        .setMass(m * 0.1)
        .setFriction(0.4),
    );
    for (const z of D.wb || [-hl * 0.6, hl * 0.6])
      for (const x of [-1, 1])
        add(
          R.ColliderDesc.ball(r)
            .setTranslation(x * (hw - 0.16), r, z)
            .setMass(m * 0.02)
            .setFriction(0.62),
        );
    const mover = this.movers.get(c);
    if (mover) {
      this.world.removeRigidBody(mover.body);
      this.movers.delete(c);
    }
    w = { c, body: b, t: 0, still: 0, mine: c.speed !== undefined, m: new THREE.Matrix4(), up: 1 };
    c.wreck = w;
    delete c.off;
    this.wrecks.set(c, w);
    this.scan = 0;
    this.pose(w);
    return w;
  }
  // Parked cars belong to their block until something knocks them away. From then on they are empty cars among the traffic, which nobody drives.
  parked(x, z, y) {
    const l = [];
    for (const ch of this.E.localChunks(x, z, 1))
      for (const p of ch.cars)
        if (
          p.alive &&
          !p.occupied &&
          Math.abs(p.x - x) < 9 &&
          Math.abs(p.z - z) < 9 &&
          Math.abs(p.y - p.h / 2 - y) < 1.7
        ) {
          const D = VEHICLES[p.carType];
          l.push({ p, x: p.x, z: p.z, yaw: p.angle, L: D.L, W: D.W });
        }
    return l;
  }
  idle(type, color, { x, y, z, yaw }, empty) {
    const D = VEHICLES[type];
    return {
      type,
      color: new THREE.Color(color),
      x,
      y,
      z,
      yaw,
      L: D.L,
      W: D.W,
      v: 0,
      pitch: 0,
      slope: 0,
      stuck: 0,
      brake: false,
      parked: true,
      empty,
      age: 0,
    };
  }
  loosen(p) {
    const E = this.E;
    if (E.life.cars.filter((c) => c.type === p.carType).length >= 15) return null;
    const c = this.idle(p.carType, p.carColor, { x: p.x, z: p.z, y: E.groundAt(p.x, p.z, p.y), yaw: p.angle }, p);
    E.claim(p, true);
    E.life.cars.push(c);
    return c;
  }
  // Once nobody looks, a car that was knocked away is back where it was parked. One that was shot at stays longer. One whose driver ran away is gone.
  tidy(dt) {
    const E = this.E,
      pl = E.player;
    for (const c of E.life.cars.slice())
      if (
        c.empty &&
        !c.wreck &&
        c !== E.rides.car &&
        (c.age += dt) > 12 &&
        (c.harm || ((c.pull || 0) < 2 && !c.empty.ch)) &&
        Math.hypot(c.x - pl.x, c.z - pl.z) < 90 &&
        E.services.keeps(c)
      )
        continue;
      else if (c.empty && !c.wreck && c !== E.rides.car && c.age > (c.harm ? 180 : 45)) {
        const p = c.empty.ch ? c.empty : null,
          far = (q) => Math.hypot(q.x - pl.x, q.z - pl.z) > 30 && !E.life.inView({ x: q.x, y: c.y, z: q.z });
        if (!far(c) || (p && (!far(p) || E.life.cars.some((o) => o !== c && Math.hypot(o.x - p.x, o.z - p.z) < 5))))
          continue;
        E.life.cars.splice(E.life.cars.indexOf(c), 1);
        if (p) E.claim(p, false);
      }
  }
  // Two cars have met: n points from a to b.
  crash(a, b, n, hard) {
    const E = this.E,
      x = b ? (a.x + b.x) / 2 : a.x - Math.sin(a.yaw) * 2,
      z = b ? (a.z + b.z) / 2 : a.z - Math.cos(a.yaw) * 2,
      y = (a.y || 0) + 0.7;
    this.release(a);
    if (b) this.release(b);
    if (n && b) {
      this.tip(a, -n.nx, -n.nz, hard * 0.5);
      this.tip(b, n.nx, n.nz, hard);
    }
    const own = E.getVehicle(),
      k = E.nearness(x, z),
      back = !b && a.speed < 0 ? -1 : 1;
    E.bodywork.dent(a, b ? x : a.x + (x - a.x) * back, b ? z : a.z + (z - a.z) * back, hard);
    if (b) E.bodywork.dent(b, x, z, hard);
    if (hard > 7) E.onlookers?.see('crash', x, z, a === own ? b || a : a);
    E.sound('punch', Math.min(1.8, 0.5 + hard * 0.09) * k);
    E.puff(x, y, z, 0.7 + hard * 0.05, 4);
    if (own && (a === own || b === own)) {
      if (b) E.drivers?.struck(a === own ? b : a, hard);
      E.jolt(Math.min(0.8, hard * 0.035));
      own.crash = 1.5;
      if (b) E.cover.event('crash', x, z);
    }
  }
  // A hard blow in direction x, z also lifts a car a little and tips it that way; heavy ones hardly notice.
  tip(c, x, z, hard) {
    if (hard < 9) return;
    const b = this.wrecks.get(c).body,
      k = Math.min(1, (hard - 9) / 14) * Math.min(1, 1400 / b.mass()),
      v = b.linvel(),
      w = b.angvel();
    b.setLinvel({ x: v.x, y: v.y + k * 3.2, z: v.z }, true);
    b.setAngvel({ x: w.x + z * k * 2.4, y: w.y, z: w.z - x * k * 2.4 }, true);
  }
  // The car the player's would touch at that place, and whether a move leads out of it again.
  touching(v, x, z) {
    const a = { ...this.size(v), x, z };
    return (
      this.E.life.cars.find(
        (c) =>
          Math.abs((c.y || 0) - v.y) <= 1.7 &&
          Math.abs(c.x - x) < 9 &&
          Math.abs(c.z - z) < 9 &&
          contact(a, this.size(c), -0.06),
      ) || null
    );
  }
  parting(v, x, z, c) {
    const a = this.size(v),
      b = this.size(c),
      was = contact(a, b, -0.06),
      now = contact({ ...a, x, z }, b, -0.06);
    return !now || (!!was && now.deep <= was.deep + 1e-4);
  }
  // The player's car is about to be at x, z. Returns true if it hit something hard enough for the engine to take over.
  impact(v, x, z) {
    if (!this.world || Math.abs(v.speed) < 1) return false;
    const a = { ...this.size(v), x, z };
    for (const c of this.E.life.cars) {
      if (Math.abs((c.y || 0) - v.y) > 1.7 || Math.abs(c.x - x) > 9 || Math.abs(c.z - z) > 9) continue;
      const n = contact(a, this.size(c));
      if (!n) continue;
      const hard = closing(this.velocity(v), this.velocity(c), n);
      if (hard < CRASH) continue;
      this.crash(v, c, n, hard);
      return true;
    }
    for (const q of this.parked(x, z, v.y)) {
      const n = contact(a, q);
      if (!n) continue;
      const hard = closing(this.velocity(v), [0, 0], n);
      if (hard < CRASH) continue;
      const c = this.loosen(q.p);
      if (!c) continue;
      this.crash(v, c, n, hard);
      return true;
    }
    // Slow cars are checked all around (wedged() in collision.js). A fast one must stop at its nose, or the engine would find it halfway through the wall.
    if (Math.abs(v.speed) >= WALL)
      for (const u of [-0.6, 0, 0.6]) {
        const [nx, nz] = fromCar(a, u, -Math.sign(v.speed) * (a.L / 2 - 0.3));
        if (this.E.blocked(nx, Math.max(v.y, this.E.groundAt(nx, nz, v.y)), nz, 0.3)) {
          // Only what goes into the wall counts. Somebody who grazes it slides along: the blocked direction is returned.
          const [a, b] = this.velocity(v),
            y = Math.max(v.y, this.E.groundAt(nx, nz, v.y)),
            open = (p, q) => !this.E.blocked(p, y, q, 0.3),
            ix = Math.sign(a) * Math.min(0.6, Math.abs(a) * 0.08),
            iz = Math.sign(b) * Math.min(0.6, Math.abs(b) * 0.08),
            byX = open(nx - ix, nz),
            byZ = open(nx, nz - iz);
          if (byX && !byZ && Math.abs(a) < WALL * 0.65) return 'x';
          if (byZ && !byX && Math.abs(b) < WALL * 0.65) return 'z';
          return this.wall(v);
        }
      }
    return false;
  }
  wall(v) {
    if (!this.world || Math.abs(v.speed) < WALL) return false;
    this.crash(v, null, null, Math.abs(v.speed));
    return true;
  }
  // Reads a car's place from the engine. up: 1 on its wheels, -1 on its roof.
  pose(w) {
    const c = w.c,
      p = w.body.translation(),
      q = w.body.rotation();
    Q.set(q.x, q.y, q.z, q.w);
    w.m.compose(V.set(p.x, p.y, p.z), Q, ONE);
    const e = w.m.elements;
    w.up = e[5];
    c.x = p.x;
    c.y = p.y - 0.03;
    c.z = p.z;
    if (Math.hypot(e[8], e[10]) > 0.2) c.yaw = Math.atan2(e[8], e[10]);
    c.pitch = Math.asin(clamp(-e[9], -1, 1));
    const v = w.body.linvel(),
      f = -(v.x * Math.sin(c.yaw) + v.z * Math.cos(c.yaw));
    if (w.mine) c.speed = f;
    else {
      c.v = 0;
      c.brake = !c.empty;
      c.slope = 0;
    }
  }
  // Ends the engine's hold on a car, wherever it is.
  free(c) {
    const w = this.wrecks.get(c);
    if (!w) return;
    this.wrecks.delete(c);
    this.world.removeRigidBody(w.body);
    c.wreck = null;
    this.E.unstick(c);
    if (c.empty) return;
    c.y = this.E.groundAt(c.x, c.z, (c.y || 0) + 1) + (w.mine ? 0.01 : 0);
    c.pitch = 0;
  }
  // The player's car while out of control: a little push from the engine helps it out of a spin. game.js draws it from c.wreck.m.
  push(v, throttle) {
    const w = v.wreck;
    if (!w || w.up < 0.8 || !throttle) return;
    const m = w.body.mass(),
      f = m * 7 * throttle * STEP * 2;
    w.body.applyImpulse({ x: -Math.sin(v.yaw) * f, y: 0, z: -Math.cos(v.yaw) * f }, true);
  }
  // Called around the usual driving of a car that is on its way back to its lane: it drives as if it were there already, and is drawn part of the way.
  before(c) {
    const o = c.off;
    if (!o || o.fresh) return;
    c.x = o.x;
    c.z = o.z;
    c.yaw = o.yaw;
  }
  after(c, dt) {
    const o = c.off;
    if (!o) return;
    if (o.fresh) {
      o.dx = o.ax - c.x;
      o.dz = o.az - c.z;
      o.dyaw = angle(o.ayaw - c.yaw);
      o.d = 0;
      o.l = 5 + Math.hypot(o.dx, o.dz) * 2.2 + Math.abs(o.dyaw) * 4;
      o.fresh = false;
      if (!lanePose(1, Math.hypot(o.dx, o.dz), o.dyaw)) {
        Object.assign(c, { x: o.ax, z: o.az, yaw: o.ayaw });
        delete c.off;
        const w = this.release(c);
        w.lost = true;
        return;
      }
    }
    o.x = c.x;
    o.z = c.z;
    o.yaw = c.yaw;
    o.d += c.v * dt;
    const k = ease(o.d, o.l);
    if (k <= 0) {
      delete c.off;
      return;
    }
    c.x += o.dx * k;
    c.z += o.dz * k;
    c.yaw += o.dyaw * k;
  }
  cars(dt) {
    const E = this.E,
      L = E.life.cars;
    for (const w of [...this.wrecks.values()]) {
      const c = w.c;
      if (w.mine ? c !== E.getVehicle() : !L.includes(c)) {
        this.free(c);
        continue;
      }
      this.pose(w);
      w.t += dt;
      const v = w.body.linvel(),
        a = w.body.angvel(),
        speed = Math.hypot(v.x, v.y, v.z),
        spin = Math.hypot(a.x, a.y, a.z);
      w.still = speed < 0.7 && spin < 0.6 ? w.still + dt : 0;
      if (speed > CHAIN) {
        const me = this.size(c);
        for (const o of [...L, E.getVehicle()])
          if (
            o &&
            o !== c &&
            !this.wrecks.has(o) &&
            Math.abs(o.x - c.x) < 9 &&
            Math.abs(o.z - c.z) < 9 &&
            Math.abs((o.y || 0) - c.y) < 1.7
          ) {
            const n = contact(me, this.size(o), 0.25);
            if (!n) continue;
            const hard = closing([v.x, v.z], this.velocity(o), n);
            if (hard > CHAIN) this.crash(c, o, n, hard);
          }
        for (const q of this.parked(c.x, c.z, c.y)) {
          const n = contact(me, q, 0.25);
          if (!n) continue;
          const hard = closing([v.x, v.z], [0, 0], n);
          if (hard > CHAIN) {
            const o = this.loosen(q.p);
            if (o) this.crash(c, o, n, hard);
          }
        }
        for (const p of E.life.people)
          if (
            p.state !== 'down' &&
            !p.room &&
            Math.abs(p.x - c.x) < 5 &&
            Math.abs(p.z - c.z) < 5 &&
            Math.abs(p.y - c.y) < 1.5
          ) {
            const [u, k] = toCar(c, p.x, p.z);
            if (Math.abs(u) < me.W / 2 + 0.3 && Math.abs(k) < me.L / 2 + 0.3) E.life.down(p, c.x, c.z, 3);
          }
      }
      if (w.mine) {
        // The driver has it under control again once it runs straight. A car on its side or roof is put back on its wheels.
        const side = Math.abs(v.x * Math.cos(c.yaw) - v.z * Math.sin(c.yaw));
        if (w.up > 0.86 && w.t > 0.45 && ((Math.abs(a.y) < 1.1 && side < 2 && Math.abs(v.y) < 1) || w.still > 0.3)) {
          const s = c.speed;
          this.free(c);
          c.speed = clamp(s, -10, 35);
          c.side = v.x * Math.cos(c.yaw) - v.z * Math.sin(c.yaw);
          c.spin = 0;
        } else if (w.up < 0.7 && w.still > 1) {
          w.body.setTranslation({ x: c.x, y: c.y + 1.1, z: c.z }, true);
          w.body.setRotation(upright(c.yaw), true);
          w.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
          w.body.setAngvel({ x: 0, y: 0, z: 0 }, true);
          w.t = w.still = 0;
          E.puff(c.x, c.y + 0.6, c.z, 1.4, 4);
        }
        continue;
      }
      if (E.rides.car === c && w.up < 0.6) E.rides.leave();
      if (w.still > 0.7 && w.up > 0.85 && !w.lost) {
        this.free(c);
        c.stuck = 0;
        c.v = 0;
        if (c.unit || c.empty || c.race) continue;
        if (!c.turn && !c.way) c.s = c.axis === 'z' ? c.z : c.x;
        c.off = { fresh: true, ax: c.x, az: c.z, ayaw: c.yaw };
        continue;
      }
      // It cannot drive on. The crew of a police car climbs out; the car is taken away the way everything here is, in a puff.
      if (w.still > 0.7 && c.unit && c.crew.length) E.pursuit.alight(c);
      if (w.t > GONE && w.still > 1 && !E.services.keeps(c)) {
        E.puff(c.x, c.y + 0.8, c.z, 2.4, 8);
        if (E.rides.car === c) E.rides.leave();
        this.free(c);
        if (c.unit) E.pursuit.remove(c);
        else L.splice(L.indexOf(c), 1);
      }
    }
  }
  // ---------- What they fall on ----------
  // The colliders and floors of a block, sorted into squares, so that only those near something moving are looked at.
  grid(ch) {
    const n = ch.colliders.length + ch.floors.length;
    let g = this.grids.get(ch);
    if (g?.n === n) return g.map;
    const map = new Map();
    for (const c of [...ch.colliders, ...ch.floors])
      for (let i = Math.floor(c.minX / CELL); i <= Math.floor(c.maxX / CELL); i++)
        for (let j = Math.floor(c.minZ / CELL); j <= Math.floor(c.maxZ / CELL); j++) {
          const k = i + ',' + j;
          let l = map.get(k);
          if (!l) map.set(k, (l = []));
          l.push(c);
        }
    this.grids.set(ch, { n, map });
    return map;
  }
  surroundings() {
    const E = this.E,
      R = this.R,
      W = this.world,
      seen = new Set(),
      B = [];
    for (const d of this.pieces) if (d.body && !d.body.isSleeping()) B.push([d.body, 1]);
    for (const w of this.wrecks.values()) if (!w.body.isSleeping()) B.push([w.body, 3.4]);
    const near = new Map(),
      chunks = (x, z) => {
        const k = Math.floor(x / 27) + ',' + Math.floor(z / 27);
        let l = near.get(k);
        if (!l) near.set(k, (l = E.localChunks(x, z, 1)));
        return l;
      };
    for (const [b, r] of B) {
      const p = b.translation(),
        v = b.linvel(),
        m = r + Math.hypot(v.x, v.z) * 0.3,
        lo = p.y - 2 - Math.max(0, -v.y) * 0.3,
        hi = p.y + 2 + r;
      for (let i = Math.floor((p.x - m) / CELL); i <= Math.floor((p.x + m) / CELL); i++)
        for (let j = Math.floor((p.z - m) / CELL); j <= Math.floor((p.z + m) / CELL); j++) {
          this.ground(i, j, p.y);
          const h = Math.floor(p.y / 4),
            k = i + ',' + j,
            key = k + ',' + h;
          if (seen.has(key) && r < 3) continue;
          seen.add(key);
          for (const ch of chunks(p.x, p.z))
            for (const c of this.grid(ch).get(k) || []) {
              if (c.maxY < lo - 3 || c.minY > hi + 3) continue;
              if (this.solids.has(c) || !this.stands(c)) continue;
              const hx = (c.maxX - c.minX) / 2,
                hy = (c.maxY - c.minY) / 2,
                hz = (c.maxZ - c.minZ) / 2;
              if (hx <= 0 || hy <= 0 || hz <= 0) continue;
              this.solids.set(c, {
                cols: this.shapes(c) || [
                  W.createCollider(
                    R.ColliderDesc.cuboid(hx, hy, hz)
                      .setTranslation(c.minX + hx, c.minY + hy, c.minZ + hz)
                      .setFriction(0.8),
                  ),
                ],
              });
            }
        }
    }
    // What was destroyed no longer holds anything up.
    for (const [c, s] of this.solids)
      if (!this.stands(c)) {
        for (const q of s.cols) W.removeCollider(q, true);
        this.solids.delete(c);
      }
  }
  // Furniture stops the player as one box. What is thrown at it meets its largest pieces instead: a cup lands on the table, not in the air above it.
  shapes(c) {
    const p = c.p;
    if (!p || p.collider !== c || (p.kind !== 'furniture' && p.kind !== 'prop') || p.carType || p.entries.length < 2)
      return null;
    const L = [];
    for (const e of p.entries) {
      if (e.off || e.broken || ['plane', 'tile'].includes(e.batch.geometry) || e.batch.mat === 'lightpool') continue;
      const s = new THREE.Vector3(),
        t = new THREE.Vector3(),
        q = new THREE.Quaternion();
      e.matrix.decompose(t, q, s);
      if (e.batch.geometry === 'pane') s.z = 0.02;
      s.set(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
      if (Math.max(s.x, s.y, s.z) > 0.12) L.push({ s, t, q, v: Math.max(s.x * s.y, s.y * s.z, s.x * s.z) });
    }
    return L.sort((a, b) => b.v - a.v)
      .slice(0, 24)
      .map(({ s, t, q }) =>
        this.world.createCollider(
          this.R.ColliderDesc.cuboid(Math.max(0.01, s.x / 2), Math.max(0.01, s.y / 2), Math.max(0.01, s.z / 2))
            .setTranslation(t.x, t.y, t.z)
            .setRotation(q)
            .setFriction(0.8),
        ),
      );
  }
  // Forgets the ground and the walls of places the player has left.
  leave() {
    const pl = this.E.player,
      W = this.world,
      far = (x, z) => Math.abs(x - pl.x) > 170 || Math.abs(z - pl.z) > 170;
    for (const [c, s] of this.solids)
      if (far(c.minX, c.minZ)) {
        for (const q of s.cols) W.removeCollider(q, false);
        this.solids.delete(c);
      }
    for (const [k, s] of this.tiles) {
      const [i, j] = k.split(',');
      if (far(i * TILE, j * TILE)) {
        for (const c of s.cols) W.removeCollider(c, false);
        this.tiles.delete(k);
      }
    }
  }

  stands(c) {
    return this.E.activePart(c.p) && !(c.door && c.door.t > 0.3);
  }
  // One square of the ground: flat, sloping, or in steps where the land is cut off, such as beside a stairway.
  ground(i, j, y) {
    const g = (a, b) => this.E.groundAt(a, b, y + 0.6),
      x = i * TILE,
      z = j * TILE,
      k = i + ',' + j + ',' + Math.round(g(x + TILE / 2, z + TILE / 2) / 2),
      had = this.tiles.has(k);
    if (had) return;
    const R = this.R,
      H = [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
      ].map(([a, b]) => g(x + a * (TILE - 0.02) + 0.01, z + b * (TILE - 0.02) + 0.01)),
      lo = Math.min(...H),
      hi = Math.max(...H),
      cols = [],
      add = (d) => {
        if (d) cols.push(this.world.createCollider(d.setFriction(0.8)));
      };
    if (hi - lo < 0.02)
      add(R.ColliderDesc.cuboid(TILE / 2, 1, TILE / 2).setTranslation(x + TILE / 2, hi - 1, z + TILE / 2));
    else if (hi - lo < 3) {
      const P = [];
      H.forEach((h, n) => {
        const a = x + (n & 1) * TILE,
          b = z + (n >> 1) * TILE;
        P.push(a, h, b, a, lo - 1.5, b);
      });
      add(R.ColliderDesc.convexHull(new Float32Array(P)));
    } else
      for (let n = 0; n < 4; n++) {
        const a = x + (n & 1) * 2,
          b = z + (n >> 1) * 2,
          h = g(a + 1, b + 1);
        add(R.ColliderDesc.cuboid(1, 1, 1).setTranslation(a + 1, h - 1, b + 1));
      }
    this.tiles.set(k, { cols });
  }
  // Cars that drive, and the player on foot, push what is loose but are not moved by it.
  pushers(dt) {
    const E = this.E,
      R = this.R,
      near = [];
    for (const w of this.wrecks.values()) near.push(w.c);
    for (const d of this.pieces) if (d.body && (near.length < 60 || !d.rest)) near.push(d.p);
    const want = new Map(),
      close = (x, z, r) => near.some((q) => Math.abs(q.x - x) < r && Math.abs(q.z - z) < r);
    if (near.length) {
      for (const c of [...E.life.cars, E.getVehicle(), E.getParked()])
        if (c && !this.wrecks.has(c) && close(c.x, c.z, 9)) want.set(c, 1);
      const pl = E.player;
      if (!E.getVehicle() && !E.rides.on && close(pl.x, pl.z, 3)) want.set(pl, 0);
    }
    for (const [c, m] of this.movers)
      if (!want.has(c)) {
        this.world.removeRigidBody(m.body);
        this.movers.delete(c);
      }
    for (const [c, car] of want) {
      let m = this.movers.get(c);
      const y = (c.y || 0) + (car ? 0.85 : 0.9);
      if (m && Math.hypot(m.x - c.x, m.z - c.z) > 3) {
        this.world.removeRigidBody(m.body);
        m = null;
      }
      if (!m) {
        const D = car && VEHICLES[c.type],
          b = this.world.createRigidBody(
            R.RigidBodyDesc.kinematicPositionBased().setTranslation(c.x, y, c.z).setRotation(upright(c.yaw)),
          );
        this.world.createCollider(
          car
            ? R.ColliderDesc.cuboid(D.W / 2 - 0.02, 0.62, D.L / 2 - 0.02).setFriction(0.4)
            : R.ColliderDesc.capsule(0.5, 0.34).setFriction(0.2),
          b,
        );
        m = { body: b };
        this.movers.set(c, m);
      }
      m.x = c.x;
      m.z = c.z;
      m.body.setNextKinematicTranslation({ x: c.x, y, z: c.z });
      if (car) m.body.setNextKinematicRotation(upright(c.yaw));
    }
  }
  // ---------- Frame ----------
  update(dt) {
    this.load();
    this.tidy(dt);
    if ((this.away -= dt) <= 0) {
      this.away = 5;
      if (this.world) this.leave();
    }
    const E = this.E,
      pl = E.player,
      W = this.world;
    let moving = this.wrecks.size > 0 || this.pieces.some((d) => !d.rest);
    if (W && !moving && this.pieces.length)
      moving = [...E.life.cars, E.getVehicle(), pl].some(
        (c) =>
          c &&
          Math.abs(c.v ?? c.speed ?? 1) > 0.2 &&
          this.pieces.some((d) => Math.abs(d.p.x - c.x) < 3.5 && Math.abs(d.p.z - c.z) < 3.5),
      );
    if (W && moving) {
      if ((this.scan -= dt) <= 0) {
        this.scan = 0.12;
        this.surroundings();
      }
      this.pushers(dt);
      this.acc = Math.min(this.acc + dt, STEP * 4);
      while (this.acc >= STEP) {
        W.step();
        this.acc -= STEP;
      }
      this.cars(dt);
    }
    for (const d of this.pieces) {
      d.age += dt;
      if (
        d.age > (d.thing ? LAST : LONG) ||
        Math.abs(d.p.x - pl.x) > 110 ||
        Math.abs(d.p.z - pl.z) > 110 ||
        d.p.y < -70
      ) {
        this.discard(d);
        continue;
      }
      if (d.body) {
        d.rest = d.body.isSleeping();
        if (!d.rest || moving) {
          const p = d.body.translation(),
            q = d.body.rotation();
          d.p.set(p.x, p.y, p.z);
          d.q.set(q.x, q.y, q.z, q.w);
        }
      } else if (!d.rest) this.simple(d, dt);
    }
    const n = this.pieces.length;
    this.pieces = this.pieces.filter((d) => !d.gone);
    if (
      moving ||
      this.changed ||
      n !== this.pieces.length ||
      this.mesh.count !== this.pieces.length ||
      this.pieces.some((d) => d.age > (d.thing ? LAST : LONG) - 2)
    )
      this.draw();
    this.changed = false;
  }
  // Without the engine: each lump falls and bounces on its own.
  simple(d, dt) {
    const E = this.E,
      old = d.p.y,
      r = d.s.y * 0.42;
    d.v.y -= G * dt;
    d.p.addScaledVector(d.v, dt);
    X.copy(d.w).multiplyScalar(dt);
    d.q.multiply(Q.setFromEuler(EU.set(X.x, X.y, X.z)));
    const f = E.floorAt(d.p.x, d.p.z, d.p.y, old) + r;
    if (d.p.y < f && d.v.y < 0) {
      d.p.y = f;
      d.v.y *= -0.23;
      d.v.x *= 0.6;
      d.v.z *= 0.6;
      d.w.multiplyScalar(0.57);
      if (Math.abs(d.v.y) < 0.4 && Math.hypot(d.v.x, d.v.z) < 0.38) d.rest = true;
    }
  }
  draw() {
    const m = this.mesh;
    this.pieces.forEach((d, i) => {
      const k = clamp(((d.thing ? LAST : LONG) - d.age) / 2, 0, 1);
      if (d.thing) {
        const g = d.thing.g;
        g.position.copy(d.p);
        g.quaternion.copy(d.q);
        g.scale.setScalar(k);
      }
      M.compose(d.p, d.q, V.copy(d.s).multiplyScalar(d.thing ? 0 : k));
      M.toArray(m.instanceMatrix.array, i * 16);
      d.color.toArray(m.instanceColor.array, i * 3);
    });
    m.count = this.pieces.length;
    m.visible = m.count > 0;
    m.instanceMatrix.needsUpdate = true;
    m.instanceColor.needsUpdate = true;
  }
  // Everything back to nothing: a new or restored world.
  clear() {
    for (const d of this.pieces) this.discard(d);
    this.pieces = [];
    for (const c of [...this.wrecks.keys()]) this.free(c);
    if (this.world) {
      for (const s of this.solids.values()) for (const c of s.cols) this.world.removeCollider(c, false);
      for (const s of this.tiles.values()) for (const c of s.cols) this.world.removeCollider(c, false);
      for (const m of this.movers.values()) this.world.removeRigidBody(m.body);
    }
    this.solids.clear();
    this.tiles.clear();
    this.movers.clear();
    this.draw();
  }
}
