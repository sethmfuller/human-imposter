// What the player carries: fists, a revolver that never runs dry, a few explosive charges, and what store.js sells: a rifle, a bazooka and a sniper rifle.
// Fists only affect people. Bullets also break window glass. Explosions (charges and rockets) are the only thing that damages anything else.
// Supply and Arsenal are pure and tested in tests/. Weapons connects it to the running game through E, the engine helpers from game.js.
import { below } from '../world/ground.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { clasp } from '../people/reach.js';
import {
  openHandGeometry,
  VEHICLES,
  TUBE_MUZZLE,
  gripGeometry,
  fistGeometry,
  packHandGeometry,
  foreGeometry,
  bazookaGeometry,
} from '../vehicles/models.js';
import { BARREL, FORE, guns } from './guns.js';
import { GLASS, paneHit, Shards } from '../buildings/glass.js';
import { lie } from '../world/lie.js';

export const MAX_CHARGES = 5,
  FUSE = 5; // charges carried when full, and seconds from setting one to the bang
export const BLAST = 4; // metres; pieces and people inside this are hit. Any building falls to three well-placed charges or fewer
const PUNCH_REACH = 2.3,
  GUN_RANGE = 70,
  SNIPER_RANGE = 160,
  SET_REACH = 4.5,
  SUPPLY_REACH = 2.4;
const HEAD = 1.46,
  WARDEN_SHOTS = 2; // height of the chin on a body of scale 1; body shots a warden can take
const PUNCH_WAIT = 0.36,
  SHOT_WAIT = 0.24,
  SET_WAIT = 0.5;
export const FISTS = 1,
  REVOLVER = 2,
  CHARGE = 3,
  REPAIR = 4,
  RIFLE = 5,
  BAZOOKA = 6,
  SNIPER = 7; // hotbar slots
export const GUNNED = [REVOLVER, RIFLE, BAZOOKA, SNIPER]; // slots with something that shoots
export const MAX_ROUNDS = 600,
  MAX_ROCKETS = 8,
  MAX_SHELLS = 40;
export const SCOPE = 6; // how much nearer the scope brings things
const SNIPER_WAIT = 1.35,
  SNIPER_SPREAD = 0.035; // seconds to work the bolt; how far a shot strays without the scope
const MG_WAIT = 0.085,
  MG_SPREAD = [0.004, 0.026],
  NOISE = 0.4; // seconds between rounds; how far they stray, cold and hot; seconds between reactions to a burst
const ROCKET_WAIT = 1.7,
  ROCKET_BLAST = 5,
  ROCKET_RANGE = 95,
  ROCKET_SPEED = [16, 58]; // seconds to load the next one; metres; metres; speed at launch and at most
const ARMS = 'human-imposter-arms-v1';

export class Supply {
  constructor(n = MAX_CHARGES) {
    this.set(n);
  }
  // Old or damaged saves have no usable number: start those with a full set.
  set(n) {
    this.left = Number.isInteger(n) ? Math.min(MAX_CHARGES, Math.max(0, n)) : MAX_CHARGES;
  }
  get full() {
    return this.left >= MAX_CHARGES;
  }
  take() {
    if (this.left < 1) return false;
    this.left--;
    return true;
  }
  refill() {
    const n = MAX_CHARGES - this.left;
    this.left = MAX_CHARGES;
    return n;
  }
}

// The guns bought in a weapons store, and what is left to fire from them. mg: the rifle, under the name old saves know it by.
export class Arsenal {
  constructor(o) {
    const n = (v, max) => (Number.isInteger(v) ? Math.min(max, Math.max(0, v)) : 0);
    this.mg = o?.mg === true;
    this.bazooka = o?.bazooka === true;
    this.rounds = this.mg ? n(o.rounds, MAX_ROUNDS) : 0;
    this.rockets = this.bazooka ? n(o.rockets, MAX_ROCKETS) : 0;
    this.sniper = o?.sniper === true;
    this.shells = this.sniper ? n(o.shells, MAX_SHELLS) : 0;
  }
  owns(slot) {
    return slot === RIFLE ? this.mg : slot === BAZOOKA ? this.bazooka : slot === SNIPER ? this.sniper : true;
  }
  take(kind) {
    if (this[kind] < 1) return false;
    this[kind]--;
    return true;
  }
  pack() {
    return {
      mg: this.mg,
      rounds: this.rounds,
      bazooka: this.bazooka,
      rockets: this.rockets,
      sniper: this.sniper,
      shells: this.shells,
    };
  }
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  holds = (b, p) =>
    p.x > b.minX - 0.05 && p.x < b.maxX + 0.05 && p.z > b.minZ - 0.05 && p.z < b.maxZ + 0.05 && p.y + 0.1 < b.maxY;
// The box a person fills right now, depending on whether they stand, sit or lie.
export function bodyBox(p, seated) {
  const s = p.scale;
  if (p.act === 'sleep') {
    const y = p.y + (p.spot?.h || 0.5);
    return { minX: p.x - 0.75, maxX: p.x + 0.75, minY: y - 0.1, maxY: y + 0.5, minZ: p.z - 0.75, maxZ: p.z + 0.75 };
  }
  const r = (p.six ? 0.5 : 0.33) * s,
    h = (p.six ? 1.5 : seated ? 1.5 : 1.95) * s; // six legs: wider and lower
  return { minX: p.x - r, maxX: p.x + r, minY: p.y, maxY: p.y + h, minZ: p.z - r, maxZ: p.z + r };
}

// How far hands and gun move with the player's steps. phase: a full turn for each step, as the camera counts them; stride: 0 standing, 1 walking, 2 running; t: seconds, for breathing.
export function sway(phase, stride, t = 0) {
  const a = Math.min(1, stride),
    run = Math.max(0, stride - 1),
    side = Math.sin(phase / 2),
    step = Math.sin(phase + 0.5),
    k = a * (1 + run * 0.9),
    rest = 1 - a;
  return {
    x: side * 0.011 * k,
    y: -Math.abs(side) * 0.009 * k + step * 0.003 * k - run * 0.035 + Math.sin(t * 1.7) * 0.0022 * rest,
    z: step * 0.006 * k + run * 0.03,
    pitch: step * 0.012 * k - run * 0.13 + Math.sin(t * 1.7 + 0.6) * 0.003 * rest,
    yaw: side * 0.016 * k + run * 0.1,
    roll: -side * 0.022 * k,
  };
}
export class Weapons {
  constructor(E, charges) {
    this.E = E;
    this.supply = new Supply(charges);
    {
      let o = null;
      try {
        o = JSON.parse(localStorage.getItem(ARMS) || 'null');
      } catch {}
      this.arms = new Arsenal(o);
    }
    this.rockets = [];
    this.heat = 0;
    this.noise = 0;
    this.unsaved = 0;
    this.live = [];
    this.late = [];
    this.flashes = [];
    this.wait = 0;
    this.swing = 0;
    this.kick = 0;
    this.side = 1;
    this.shake = 0;
    this.calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    this.o = V();
    this.d = V();
    this.shards = new Shards(E.scene, E.floorAt);
    this.models();
  }
  // ---------- What is drawn in the hands ----------
  models() {
    const E = this.E,
      held = (this.held = new THREE.Group());
    E.camera.add(held);
    const put = (g, geo, mat, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => {
      const m = new THREE.Mesh(E.geo[geo], E.mats[mat].clone());
      m.material.color.set(c);
      m.position.set(x, y, z);
      m.rotation.set(rx, ry, rz);
      m.scale.set(w, h, d);
      g.add(m);
      return m;
    };
    // Hands and guns are modelled in models.js. Pieces that move are meshes of their own.
    const group = (parent = held) => {
        const g = new THREE.Group();
        parent.add(g);
        return g;
      },
      solid = (g, geo, roughness, metalness = 0, color) => {
        const m = new THREE.Mesh(
          geo,
          new THREE.MeshStandardMaterial(
            color === undefined ? { vertexColors: true, roughness, metalness } : { color, roughness, metalness },
          ),
        );
        g.add(m);
        return m;
      };
    const hand = (g, H, left) => g.add(E.arms.hand(H, left)),
      flame = (g, [x, y, z], s) => {
        const m = (g.flame = new THREE.Mesh(
          E.geo.ball,
          new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, depthWrite: false }),
        ));
        m.position.set(x, y, z - 0.05 * s);
        m.scale.set(0.07 * s, 0.07 * s, 0.13 * s);
        m.visible = false;
        g.add(m);
      };
    const fist = fistGeometry(),
      grip = gripGeometry(),
      fore = foreGeometry();
    this.fists = [1, -1].map((k) => {
      const g = group(),
        h = group(g);
      hand(h, fist, k < 0);
      h.scale.x = k;
      return g;
    });
    const open = openHandGeometry();
    this.open = [1, -1].map((k) => {
      const g = group(),
        h = group(g);
      hand(h, open, k < 0);
      h.scale.x = k;
      g.visible = false;
      return g;
    });
    // The revolver, the rifle and the sniper rifle: one piece each (guns.js).
    const model = (name, s) => {
        const g = group();
        g.add(new THREE.Mesh(guns.near[name], guns.skin));
        hand(g, grip);
        if (FORE[name]) {
          const h = group(g);
          hand(h, fore, true);
          h.position.set(...FORE[name]);
        }
        flame(g, BARREL[name], s);
        return g;
      },
      gun = (this.gun = model('revolver', 1.1));
    this.mg = model('rifle', 1.5);
    this.sniper = model('sniper', 2);
    const tube = (this.tube = group()),
      B = bazookaGeometry();
    this.round = solid(tube, B.round, 0.5, 0.15);
    solid(tube, B.body, 0.62, 0.1);
    hand(tube, grip);
    hand(tube, fore, true);
    flame(tube, TUBE_MUZZLE, 3);
    this.rocketGeo = B.rocket;
    this.muzzle = gun.flame;
    const pack = (this.pack = group());
    {
      const c = this.chargeModel();
      c.scale.setScalar(0.7);
      pack.add(c);
    }
    hand(pack, packHandGeometry());
    // The repair tool is not a weapon, but it is held in the same hand.
    const fix = (this.fix = new THREE.Group());
    held.add(fix);
    put(fix, 'box', 'rubber', 0, -0.04, 0, 0.12, 0.35, 0.14, 0x354e4f);
    put(fix, 'box', 'metal', 0, 0.22, 0, 0.28, 0.32, 0.2, 0x6c9d82);
    put(fix, 'box', 'glow', 0, 0.23, -0.12, 0.22, 0.22, 0.06, 0xaff2b1);
    fix.scale.setScalar(0.72);
    held.visible = false;
  }
  // A charge lying on its back: x and z across, y away from the surface it sits on.
  chargeModel() {
    const E = this.E,
      g = new THREE.Group(),
      put = (geo, mat, x, y, z, w, h, d, c, rx = 0, ry = 0, rz = 0) => {
        const m = new THREE.Mesh(E.geo[geo], E.mats[mat].clone());
        m.material.color.set(c);
        m.position.set(x, y, z);
        m.rotation.set(rx, ry, rz);
        m.scale.set(w, h, d);
        g.add(m);
        return m;
      };
    put('box', 'rubber', 0, 0.03, 0, 0.3, 0.06, 0.22, 0x1b1f21);
    for (const x of [-0.085, 0, 0.085]) put('cyl', 'fabric', x, 0.075, 0, 0.08, 0.2, 0.08, 0xb8402c, Math.PI / 2);
    for (const z of [-0.055, 0.055]) put('box', 'plain', 0, 0.085, z, 0.28, 0.075, 0.018, 0x17191b);
    put('box', 'metal', 0, 0.125, 0, 0.11, 0.03, 0.085, 0x3a4246);
    g.lamp = put('ball', 'neon', 0.028, 0.147, 0, 0.03, 0.022, 0.03, 0xff2a18);
    g.lamp.material.emissive?.set(0xff2a18);
    put('box', 'screen', -0.02, 0.142, 0, 0.045, 0.004, 0.045, 0x7de0c0);
    return g;
  }
  // ---------- Aiming ----------
  // Whether the player looks through the scope of the sniper rifle.
  get scoped() {
    return this.zoomed && this.slot === SNIPER && this.held.on;
  }
  scope(on = !this.zoomed) {
    if (this.slot !== SNIPER) on = false;
    if (on === !!this.zoomed) return;
    this.zoomed = on;
    this.E.sound('set', 0.35);
  }
  get range() {
    return this.slot === SNIPER ? SNIPER_RANGE : GUN_RANGE;
  }
  eye() {
    this.E.camera.getWorldDirection(this.d);
    this.o.copy(this.E.camera.position);
    this.follow(this.o, this.d, Math.max(90, this.range));
  }
  // Streets bend, so a straight line in the picture is a crooked one in the city. Finds the first thing on it, and turns d straight towards that.
  follow(o, d, far = 90) {
    if (lie.k <= 0 || this.E.fold?.on) return d;
    const E = this.E,
      L = lie.ray(o, d, far, 5),
      a = V(0, 0, 0),
      q = V(0, 0, 0);
    let to = L[L.length - 1];
    for (let i = 1; i < L.length; i++) {
      const [x, y, z] = L[i - 1],
        [u, v, w] = L[i],
        l = Math.hypot(u - x, v - y, w - z) || 1;
      a.set(x, y, z);
      q.set((u - x) / l, (v - y) / l, (w - z) / l);
      let t = this.traffic(a, q, l);
      for (const p of E.life.people)
        if (p.state !== 'down' && Math.abs(p.x - x) < 15 && Math.abs(p.z - z) < 15) {
          const r = E.rayAABB(bodyBox(p, E.life.seated(p)), a, q, t);
          if (r !== null && r < t) t = r;
        }
      t = this.cast(a, q, t)?.t ?? t;
      if (t < l) {
        to = [x + q.x * t, y + q.y * t, z + q.z * t];
        break;
      }
    }
    return d.set(to[0] - o.x, to[1] - o.y, to[2] - o.z).normalize();
  }
  // The first solid thing on a line, ignoring boxes for which skip() is true (such as the chair a person sits in).
  cast(o, d, limit, skip = null) {
    const E = this.E;
    let t = limit,
      box = null;
    const test = (b, p) => {
      if (!E.activePart(p) || skip?.(b)) return;
      const r = E.rayAABB(b, o, d, t);
      if (r !== null && r > 0.02 && r < t) {
        t = r;
        box = b;
      }
    };
    for (const ch of E.localChunks(E.player.x, E.player.z, limit > 110 ? 3 : 2)) {
      for (const c of ch.colliders) if (!c.door || E.doorShut(c.door)) test(c, c.p);
      for (const f of ch.floors) test(f, f.p);
      for (const q of ch.doors) if (!q.shutter && E.doorShut(q)) test(q.c, q.p);
    }
    let ground = false;
    const r = E.hitGround(o, d, t);
    if (r !== null) {
      t = r;
      box = null;
      ground = true;
    }
    return t < limit ? { t, box, ground, point: o.clone().addScaledVector(d, t) } : null;
  }
  // What a bullet meets: the first thing that stops it (at), and the unbroken panes it goes through on the way (panes).
  // It flies on through glass in a wall (p.window), broken or not. Glass on furniture breaks, but what is behind it stops the bullet.
  trace(o, d, limit, skip = null) {
    const E = this.E,
      open = new Set(),
      panes = new Map(),
      near = (p, b, t) =>
        ['x', 'y', 'z'].every((a) => {
          const q = o[a] + d[a] * t,
            A = a.toUpperCase();
          return q > b['min' + A] - 0.15 && q < b['max' + A] + 0.15;
        });
    let at;
    while ((at = this.cast(o, d, limit, (b) => open.has(b) || skip?.(b)))?.box?.p) {
      const { box: b } = at,
        p = b.p;
      if (E.scars?.misses(p, o, d, at.t)) {
        open.add(b);
        continue;
      }
      let hit = null;
      for (const e of p.entries)
        if (GLASS.has(e.batch.mat)) {
          const t = paneHit(e, E.rayAABB, o, d, limit);
          if (t !== null && near(p, b, t) && (p.window || t < at.t + 0.15) && (!hit || t < hit.t)) hit = { e, t };
        }
      if (hit && !hit.e.broken) panes.set(hit.e, hit.t);
      if (!hit || !p.window) break;
      open.add(b);
    }
    // Glass doors that stand open or slide have no box of their own.
    const end = at ? at.t : limit;
    for (const ch of E.localChunks(E.player.x, E.player.z, 2))
      for (const q of ch.doors)
        if (!q.shutter && !q.house && E.activePart(q.p))
          for (const { e } of q.leaves)
            if (!e.broken && GLASS.has(e.batch.mat)) {
              const t = paneHit(e, E.rayAABB, o, d, end);
              if (t !== null) panes.set(e, t);
            }
    return { at, panes: [...panes].map(([e, t]) => ({ e, t })) };
  }
  // Distance to the first moving car on a line, or the car the player left standing.
  traffic(o, d, limit) {
    let t = limit;
    const own = this.E.getParked(),
      cars = own
        ? [...this.E.life.cars, { ...own, L: VEHICLES[own.type].L, W: VEHICLES[own.type].W }]
        : this.E.life.cars;
    for (const c of cars) {
      if (c === this.E.rides.car) continue;
      const s = Math.sin(c.yaw),
        q = Math.cos(c.yaw),
        x = o.x - c.x,
        z = o.z - c.z,
        L = c.L / 2,
        W = c.W / 2,
        r = this.E.rayAABB(
          { minX: -W, maxX: W, minY: 0.2, maxY: VEHICLES[c.type].H || 1.45, minZ: -L, maxZ: L },
          { x: x * q - z * s, y: o.y - (c.y || 0), z: x * s + z * q },
          { x: d.x * q - d.z * s, y: d.y, z: d.x * s + d.z * q },
          t,
        );
      if (r !== null && r < t) t = r;
    }
    return t;
  }
  // The car a bullet meets first, and where on it. Unlike traffic(), which is for rockets, this goes by its real shape.
  vehicle(limit) {
    return this.E.bodywork.first(this.o, this.d, limit, this.E.rides.car);
  }
  clearTo(p, x, y, z) {
    const o = this.o,
      d = V(x - o.x, y - o.y, z - o.z),
      l = d.length();
    if (l < 0.05) return true;
    d.divideScalar(l);
    return !this.cast(o, d, l - 0.1, (b) => holds(b, p));
  }
  // Whether the line of fire passes a standing person above the shoulders.
  atHead(p) {
    const o = this.o,
      d = this.d,
      k = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / (d.x * d.x + d.z * d.z || 1);
    return o.y + d.y * k > p.y + HEAD * p.scale;
  }
  // The person a shot would hit, or null. spread: how far the bullet may stray.
  inSights(spread = 0) {
    this.eye();
    if (spread)
      this.d
        .add(V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(spread * 2))
        .normalize();
    const E = this.E,
      car = this.vehicle(this.range)?.t ?? this.range,
      hits = [];
    for (const p of E.life.people) {
      if (p.state === 'down' || p.soldier || p.kid || p.kid) continue;
      const t = E.rayAABB(bodyBox(p, E.life.seated(p)), this.o, this.d, car);
      if (t !== null) hits.push([t, p]);
    }
    hits.sort((a, b) => a[0] - b[0]);
    for (const [t, p] of hits) {
      const w = this.trace(this.o, this.d, t, (b) => holds(b, p));
      if (!w.at) return { p, t, head: this.atHead(p), panes: w.panes };
    }
    return null;
  }
  // The person a punch would hit: the one nearest the middle of the view within reach.
  inReach() {
    this.eye();
    const E = this.E,
      pl = E.player,
      fx = -Math.sin(pl.yaw),
      fz = -Math.cos(pl.yaw);
    let best = null,
      score = 0;
    for (const p of E.life.people) {
      if (p.state === 'down' || p.soldier || p.kid || Math.abs(p.y - pl.y) > 1.3) continue;
      const dx = p.x - pl.x,
        dz = p.z - pl.z,
        l = Math.hypot(dx, dz) || 0.01;
      if (l > PUNCH_REACH) continue;
      const c = l < 0.5 ? 1 : (dx * fx + dz * fz) / l,
        v = c + (PUNCH_REACH - l) * 0.2;
      if (
        c < 0.7 ||
        v <= score ||
        !this.clearTo(p, p.x, p.y + (E.life.seated(p) || p.act === 'sleep' ? 0.9 : 1.2) * p.scale, p.z)
      )
        continue;
      best = p;
      score = v;
    }
    return best;
  }
  // Where a charge would go: on the surface in front, or on the ground at the player's feet.
  place() {
    this.eye();
    const E = this.E,
      h = this.cast(this.o, this.d, SET_REACH),
      pl = E.player,
      n = V(0, 1, 0);
    if (!h) {
      const fx = -Math.sin(pl.yaw),
        fz = -Math.cos(pl.yaw),
        far = this.cast(this.o, V(fx, 0, fz), 1.1),
        k = far ? Math.max(0, far.t - 0.25) : 0.9,
        x = pl.x + fx * k,
        z = pl.z + fz * k;
      return { point: V(x, E.floorAt(x, z, pl.y, pl.y), z), n, part: null };
    }
    if (h.box) {
      const b = h.box,
        q = h.point;
      let best = 1e9;
      for (const [a, lo, hi] of [
        ['x', 'minX', 'maxX'],
        ['y', 'minY', 'maxY'],
        ['z', 'minZ', 'maxZ'],
      ])
        for (const [v, s] of [
          [b[lo], -1],
          [b[hi], 1],
        ]) {
          const e = Math.abs(q[a] - v);
          if (e < best) {
            best = e;
            n.set(0, 0, 0);
            n[a] = s;
          }
        }
    }
    return { point: h.point, n, part: h.box?.p || null };
  }
  // ---------- Using them ----------
  use(slot) {
    if (this.wait > 0) return;
    if (slot === FISTS) this.punch();
    else if (slot === REVOLVER) this.shoot();
    else if (slot === CHARGE) this.setCharge();
    else if (slot === RIFLE) this.burst();
    else if (slot === BAZOOKA) this.launch();
    else if (slot === SNIPER) this.snipe();
  }
  punch() {
    const E = this.E,
      p = this.inReach(),
      pl = E.player;
    this.wait = PUNCH_WAIT;
    this.swing = 1;
    this.side = -this.side;
    if (!p) {
      E.sound('whoosh');
      return;
    }
    E.sound('punch');
    E.life.down(p, pl.x, pl.z, 1);
    this.felled(p);
    E.cover.event('attack', p.x, p.z);
    if (E.life.scare(p.x, p.z, 9) && p.warden) E.pursuit.provoke();
  }
  shoot() {
    this.muzzle = this.gun.flame;
    this.bullet('shot', SHOT_WAIT);
  }
  // Nothing left to fire. what: 'rounds', 'rockets' or 'sniper rounds'.
  dry(what) {
    this.wait = 0.6;
    this.E.sound('set', 0.6);
    this.E.notify('No ' + what + ' left. Buy more at a weapons store (W on the map).');
  }
  // One round of the sniper rifle: exact through the scope, anywhere near it without. Then the bolt has to be worked.
  snipe() {
    if (!this.arms.take('shells')) {
      this.dry('sniper rounds');
      return;
    }
    const E = this.E,
      pl = E.player;
    this.muzzle = this.sniper.flame;
    this.bullet('sniper', SNIPER_WAIT, this.scoped ? 0 : SNIPER_SPREAD, WARDEN_SHOTS);
    setTimeout(() => E.sound('load', 0.7), 480);
    if (!this.calm) {
      pl.pitch = Math.min(1.3, pl.pitch + (this.scoped ? 0.012 : 0.03));
      this.shake = Math.max(this.shake, this.scoped ? 0 : 0.2);
    }
    this.unsaved = 0.5;
    this.render();
  }
  // One round of the rifle. game.js keeps calling this while the button is held.
  burst() {
    if (!this.arms.take('rounds')) {
      this.dry('rounds');
      return;
    }
    this.muzzle = this.mg.flame;
    this.heat = Math.min(1, this.heat + 0.08);
    this.bullet('mg', MG_WAIT, (MG_SPREAD[0] + (MG_SPREAD[1] - MG_SPREAD[0]) * this.heat) * (this.steady ?? 1));
    if (!this.calm) {
      const pl = this.E.player;
      pl.pitch = Math.min(1.3, pl.pitch + 0.0035);
      pl.yaw += (Math.random() - 0.5) * 0.006;
    }
    this.unsaved = 0.5;
    this.render();
  }
  // The rocket flies along the line of sight, so that it goes where the player aims. It is drawn coming out of the tube.
  launch() {
    if (!this.arms.take('rockets')) {
      this.dry('rockets');
      return;
    }
    const E = this.E,
      pl = E.player;
    this.muzzle = this.tube.flame;
    this.wait = ROCKET_WAIT;
    this.kick = 1;
    E.sound('rocket');
    this.eye();
    E.camera.updateMatrixWorld(true);
    const m = new THREE.Group(),
      body = new THREE.Mesh(this.rocketGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })),
      fire = new THREE.Mesh(
        E.geo.ball,
        new THREE.MeshBasicMaterial({
          color: 0xffa53a,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
    fire.position.z = 0.42;
    fire.scale.set(0.13, 0.13, 0.5);
    m.add(body, fire);
    const at = this.muzzle.getWorldPosition(V()),
      off = at.clone().sub(this.o).addScaledVector(this.d, -at.distanceTo(this.o));
    m.lookAt(this.d.clone().negate());
    m.position.copy(this.o);
    E.scene.add(m);
    this.rockets.push({ m, fire, p: this.o.clone(), d: this.d.clone(), off, gone: 0, v: ROCKET_SPEED[0], puff: 0 });
    E.puff(at.x, at.y, at.z, 0.8, 4);
    if (!this.calm) this.shake = Math.max(this.shake, 0.35);
    E.cover.event('shot', pl.x, pl.z);
    if (E.life.scare(pl.x, pl.z, 24)) E.pursuit.provoke();
    this.unsaved = 0.5;
    this.render();
  }
  // The gun of a tank the player drives: straight ahead, at whatever stands there.
  shell(v) {
    if (this.reload > 0) return;
    this.reload = 2.2;
    const E = this.E,
      [h, z] = VEHICLES[v.type].gun,
      s = Math.sin(v.yaw),
      c = Math.cos(v.yaw),
      y = (v.y || 0) + h,
      a = [v.x + s * z, y, v.z + c * z];
    if (!this.calm) this.shake = Math.max(this.shake, 0.6);
    this.flash(V(...a), 0xffd08a, 1.6, 0.14);
    E.puff(a[0], a[1], a[2], 1.4, 7);
    v.speed -= 1.6;
    this.rocketFrom(a, [a[0] - s * 40, y - 1.2, a[2] - c * 40], 1);
    E.cover.event('shot', v.x, v.z);
    E.life.scare(v.x, v.z, 40);
  }
  // A soldier's rocket: from one place to another, both [x, y, z].
  rocketFrom(a, b, loud, hostile = false) {
    const E = this.E,
      p = V(...a),
      d = V(...b)
        .sub(p)
        .normalize(),
      m = new THREE.Group(),
      body = new THREE.Mesh(this.rocketGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 })),
      fire = new THREE.Mesh(
        E.geo.ball,
        new THREE.MeshBasicMaterial({
          color: 0xffa53a,
          transparent: true,
          opacity: 0.9,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
    fire.position.z = 0.42;
    m.add(body, fire);
    m.position.copy(p);
    m.lookAt(p.clone().sub(d));
    E.scene.add(m);
    E.sound('rocket', loud);
    E.puff(p.x, p.y, p.z, 0.8, 4);
    this.rockets.push({ m, fire, p, d, off: V(0, 0, 0), gone: 0, v: ROCKET_SPEED[0], puff: 0, hostile });
  }
  fly(r, dt) {
    const E = this.E;
    r.v = Math.min(ROCKET_SPEED[1], r.v + 90 * dt);
    const step = r.v * dt;
    let t = Math.min(this.cast(r.p, r.d, step)?.t ?? step, this.traffic(r.p, r.d, step));
    for (const p of E.life.people)
      if (p.state !== 'down' && !p.soldier && !p.kid) {
        const q = E.rayAABB(bodyBox(p, E.life.seated(p)), r.p, r.d, t);
        if (q !== null && q < t) t = q;
      }
    r.p.addScaledVector(r.d, t);
    r.gone += t;
    r.m.position.copy(r.p).addScaledVector(r.off, Math.max(0, 1 - r.gone / 14));
    if (r.gone < 1.1) r.m.position.addScaledVector(r.d, 1.1 - r.gone);
    r.m.rotateZ(dt * 9);
    r.fire.scale.z = 0.4 + Math.random() * 0.3;
    if ((r.puff -= dt) <= 0) {
      r.puff = 0.035;
      E.puff(r.m.position.x, r.m.position.y, r.m.position.z, 0.35, 1);
    }
    if (t >= step && r.gone < ROCKET_RANGE) return;
    this.rockets.splice(this.rockets.indexOf(r), 1);
    this.discard(r.m);
    this.detonate(r.p.addScaledVector(r.d, -0.08), ROCKET_BLAST, r.hostile ? '' : 'The rocket went off', r.hostile);
  }
  // force: how many shots it counts as for somebody who can take more than one.
  bullet(sound, wait, spread = 0, force = 1) {
    const E = this.E,
      hit = this.inSights(spread),
      pl = E.player,
      heard = !spread || this.noise <= 0;
    this.wait = wait;
    this.kick = 1;
    E.sound(sound);
    if (heard) this.noise = NOISE;
    let auto = null,
      w = null;
    const look = () => {
      auto = this.vehicle(this.range);
      w = this.trace(this.o, this.d, auto?.t ?? this.range);
    };
    // A parked car is part of its block until it is hit. Then it becomes a car that can be damaged.
    if (!hit) {
      look();
      const p = w.at?.box?.p;
      if (p?.carType && E.physics.loosen(p)) look();
      if (w.at) auto = null;
    }
    const t = hit ? hit.t : (w.at?.t ?? auto?.t ?? this.range),
      end = this.o.clone().addScaledVector(this.d, t);
    this.tracer(end);
    if (hit) {
      const p = hit.p;
      p.shots = (p.shots || 0) + force;
      if (p.tough > 0) p.tough -= force - 1; /* the first one is counted by Life.down() */
      if (p.warden && !p.tough && !hit.head && p.shots < WARDEN_SHOTS) {
        p.stun = 0.4;
        E.hud?.hit();
        E.sound('punch', 0.7);
        E.puff(end.x, end.y, end.z, 0.25, 2);
        E.notify('Warden hit! One more, or aim for the head');
      } else if (E.life.down(p, pl.x, pl.z, 1.6, hit.head ? 'head' : 'shot')) {
        E.hud?.hit(true);
        E.notify(hit.head ? 'Headshot! ' + p.name + ' is out cold' : p.name + ' is out cold');
      } else if (p.tough > 0) E.hud?.hit();
    } else if (t < this.range) {
      const did = auto && E.bodywork.mark(auto, this.d),
        metal = did ? did === 'metal' : w.at?.box?.p?.entries.some((e) => e.batch.mat === 'carPaint');
      if (did && E.life.bail(auto.c)) E.notify('The driver is making a run for it');
      this.flash(end, metal ? 0xfff2c8 : 0xffd9a0, metal ? 0.22 : 0.1, 0.12);
      if (!did && w.at) this.scar(w.at);
      if (!did) E.turrets?.struck(w.at?.box?.p, force);
    }
    this.shatter((hit || w).panes);
    if (heard) {
      E.cover.event('shot', pl.x, pl.z);
      E.life.scare(pl.x, pl.z, 24);
    }
    if (hit) E.cover.event('attack', hit.p.x, hit.p.z);
    if (hit) {
      const n = E.life.scare(hit.p.x, hit.p.z, 12);
      if (n || hit.p.warden) E.pursuit.provoke();
    }
  }
  // A warden's or a soldier's bullet, from a to b. hit: whether it was well aimed; a miss goes wide and may break a window.
  // Returns true if it reaches the other end: a car in between stops it.
  incoming(ax, ay, az, bx, by, bz, hit, color) {
    const E = this.E,
      from = V(ax, ay, az),
      to = V(bx, by, bz),
      side = Math.random() < 0.5 ? -1 : 1;
    if (!hit) {
      const l = Math.hypot(bx - ax, bz - az) || 1,
        k = side * (0.7 + Math.random() * 1.1);
      to.x += ((bz - az) / l) * k;
      to.z -= ((bx - ax) / l) * k;
      to.y += Math.random() * 0.8 - 0.3;
    }
    this.o.copy(from);
    this.d.copy(to).sub(from);
    const l = this.d.length() || 1;
    this.d.divideScalar(l);
    const own = E.getVehicle(),
      auto = own ? null : this.E.bodywork.first(this.o, this.d, GUN_RANGE, E.rides.car),
      car = auto?.t ?? GUN_RANGE;
    // Behind the wheel, the car takes the marks as well, but keeps its tires.
    if (own) {
      const h = E.bodywork.cast(own, this.o, this.d, GUN_RANGE);
      if (h) E.bodywork.mark(h, this.d, false);
    }
    if (hit && car > l) {
      this.tracer(from.clone().addScaledVector(this.d, Math.max(1, l - 0.7)), from, color);
      this.flash(from, color || 0xffd27a, 0.22, 0.07);
      return true;
    }
    const w = this.trace(this.o, this.d, car),
      t = w.at?.t ?? car,
      end = from.clone().addScaledVector(this.d, t);
    this.tracer(end, from, color);
    this.flash(from, color || 0xffd27a, 0.22, 0.07);
    if (t < GUN_RANGE) {
      this.flash(end, 0xffd9a0, 0.12, 0.12);
      if (!w.at && auto) E.bodywork.mark(auto, this.d);
      if (w.at) this.scar(w.at);
    }
    this.shatter(w.panes);
    return false;
  }
  // What a bullet leaves where it stops.
  scar(at) {
    const E = this.E,
      p = at.box?.p,
      m = p && E.scars.meet(p, this.o, this.d, at.t + 1.6);
    E.upkeep?.shot(p);
    if (m || at.ground)
      E.scars.bullet(m ? this.o.clone().addScaledVector(this.d, m.t) : at.point.clone(), this.d.clone(), m, p);
    else E.puff(at.point.x, at.point.y, at.point.z, 0.22, 2);
  }
  shatter(panes) {
    let first = null;
    for (const { e, t } of panes)
      if (this.E.breakPane(e)) {
        const at = this.o.clone().addScaledVector(this.d, t);
        this.shards.burst(e, at, this.d);
        if (!first || t < first.t) first = { t, at };
      }
    // Heard just after the shot, which would drown it out.
    if (first)
      setTimeout(() => this.E.sound('glass', this.E.nearness(first.at.x, first.at.z), [first.at.x, first.at.z]), 60);
  }
  felled(p) {
    this.E.notify(p.name + ' is out cold');
  }
  setCharge() {
    const E = this.E;
    this.wait = SET_WAIT;
    if (!this.supply.take()) {
      E.sound('bad');
      E.notify('No charges left. Restock in the weapons room at the embassy.');
      return;
    }
    const { point, n, part } = this.place(),
      m = this.chargeModel();
    m.position.copy(point);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), n);
    E.scene.add(m);
    this.live.push({ m, part, left: FUSE, beep: 0 });
    this.swing = 1;
    E.sound('set');
    E.notify('Charge set. ' + FUSE + ' seconds. Get clear!');
    this.changed();
  }
  changed() {
    this.E.save();
    this.render();
  }
  // ---------- Restocking ----------
  // The charge crate in the embassy, when it is within reach.
  station() {
    const pl = this.E.player,
      p = this.E.chunkAt(pl.x, pl.z)?.supply;
    return p &&
      Math.abs(pl.y - (p.y - p.h / 2)) < 1.2 &&
      Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)) <
        SUPPLY_REACH - 1
      ? p
      : null;
  }
  hint() {
    const p = this.station();
    return !p
      ? null
      : !p.alive
        ? 'The charge crate is destroyed. Repair it to restock'
        : this.supply.full
          ? 'Charges full · ' + MAX_CHARGES + ' / ' + MAX_CHARGES
          : 'E · Restock charges · ' + this.supply.left + ' / ' + MAX_CHARGES;
  }
  interact() {
    const p = this.station(),
      E = this.E;
    if (!p) return false;
    if (!p.alive) {
      E.notify('The charge crate is destroyed. Repair it first (4).');
      return true;
    }
    if (this.supply.full) {
      E.notify('You already carry all ' + MAX_CHARGES + ' charges.');
      return true;
    }
    this.supply.refill();
    E.sound('good');
    E.notify('Restocked: ' + MAX_CHARGES + ' charges');
    this.changed();
    return true;
  }
  // ---------- Explosions ----------
  discard(m) {
    this.E.scene.remove(m);
    this.dispose(m);
  }
  explode(c) {
    this.discard(c.m);
    this.detonate(c.m.position.clone(), BLAST, 'The charge went off');
  }
  // r: metres within which pieces and people are hit. what: said when nothing was. hostile: fired by one of their tanks, which wounds soldiers instead of killing them, and hurts the player.
  detonate(q, r, what, hostile = false) {
    const E = this.E;
    const far = E.camera.position.distanceTo(q);
    E.sound('boom', Math.max(0.2, 1 / (1 + (far / 40) ** 2)));
    if (!this.calm) this.shake = Math.max(this.shake, Math.min(1, 9 / Math.max(6, far)));
    this.flash(q, 0xfff0c0, 2.6, 0.16);
    this.flash(q, 0xff8a2a, 4.6, 0.42);
    for (let i = 0; i < 5; i++)
      this.flash(
        q.clone().add(V((Math.random() - 0.5) * 4, Math.random() * 2.6, (Math.random() - 0.5) * 4)),
        i % 2 ? 0xffb44a : 0xe8501c,
        1.4 + Math.random() * 1.5,
        0.3 + Math.random() * 0.3,
      );
    E.ring(q);
    E.puff(q.x, q.y + 0.6, q.z, 6, 14);
    for (const p of E.life.people)
      if (p.rag?.on && Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < r) {
        const x = p.x - q.x,
          z = p.z - q.z,
          l = Math.hypot(x, z) || 1;
        p.rag.push(p.x, p.y, p.z, (x / l) * 4, 4.5, (z / l) * 4);
      }
    let n = 0;
    for (const p of E.life.people.slice())
      if (p.state !== 'down' && Math.hypot(p.x - q.x, p.y + 0.9 - q.y, p.z - q.z) < r) {
        if (p.soldier) {
          E.squad.hurt(p, hostile ? 45 : 60, q.x, q.z, !hostile);
          continue;
        }
        E.life.down(p, q.x, q.z, 4);
        n++;
      }
    for (const v of E.life.cars.slice())
      if (Math.hypot(v.x - q.x, v.z - q.z) < r * 0.75 && q.y - (v.y || 0) < 4 && q.y - (v.y || 0) > -2) {
        if (v.armor > 1) {
          v.armor--;
          E.notify('The tank is hit. Once more!');
          continue;
        }
        if (v.enemy) E.notify('Tank destroyed');
        E.life.cars.splice(E.life.cars.indexOf(v), 1);
        E.fragment({ x: v.x, y: (v.y || 0) + 0.8, z: v.z, w: v.W, h: 1.3, d: v.L, color: v.color.getHex() }, 12);
        E.puff(v.x, (v.y || 0) + 1, v.z, 3, 5);
      }
    // The player may have driven far enough for the block to unload. Its damage waits until it is loaded again.
    const cut = E.chunkAt(q.x, q.z)?.detail ? this.wreck(q, r) : (this.late.push({ q, r }), 0);
    E.scars.blast(q, r);
    E.physics.blast(q, r);
    E.fire.blast(q, r + 1);
    if (below(q.x, q.y, q.z) < 3) E.onlookers.see('blast', q.x, q.z);
    if (!hostile && below(q.x, q.y, q.z) < 0.5) {
      const e = E.paper.log('blast', {}, q.x, q.z);
      E.paper.snap(
        q.x,
        q.y + 1,
        q.z,
        (s) => {
          e.pic = s;
          E.paper.save();
        },
        0.15,
      );
    }
    E.cover.event('destroy', q.x, q.z);
    E.life.scare(q.x, q.z, 34);
    if (hostile) {
      const pl = E.player,
        d = Math.hypot(pl.x - q.x, pl.y + 0.9 - q.y, pl.z - q.z);
      if (d < r + 1.5) E.pursuit.hurt((E.getVehicle() ? 14 : 34) * (1 - d / (r + 1.5)) + 4, 'shell', [q.x, q.z]);
      return;
    }
    E.notify(
      cut || n
        ? [cut && cut + ' pieces destroyed', n && n + (n === 1 ? ' resident' : ' residents') + ' out cold']
            .filter(Boolean)
            .join(' · ')
        : what,
    );
  }
  // Money survives a blast, so a vault can be blown open. In the subway the ground keeps a blast from the city above.
  wreck(q, r, show = true) {
    const hit = [];
    if (below(q.x, q.y, q.z) > 0.5) return 0;
    for (const ch of this.E.localChunks(q.x, q.z, 1))
      for (const p of ch.parts) {
        if (!p.alive || p.occupied || p.loot) continue;
        const d = Math.hypot(
          Math.max(0, Math.abs(p.x - q.x) - p.w / 2),
          Math.max(0, Math.abs(p.y - q.y) - p.h / 2),
          Math.max(0, Math.abs(p.z - q.z) - p.d / 2),
        );
        if (d < r) hit.push([d, p]);
      }
    hit.sort((a, b) => a[0] - b[0]);
    const every = Math.max(1, Math.floor(hit.length / 16));
    let n = 0;
    for (const [, p] of hit) if (this.E.setAlive(p, false, show && n % every === 0)) n++;
    return n;
  }
  // ---------- Effects ----------
  flash(at, color, size, life) {
    const m = new THREE.Mesh(
      this.E.geo.ball,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    m.position.copy(at);
    m.scale.setScalar(size * 0.3);
    this.E.scene.add(m);
    this.flashes.push({ m, size, age: 0, life });
  }
  tracer(end, from, color = 0xffe2a8) {
    if (!from) this.E.camera.updateMatrixWorld(true);
    const a = from || this.E.outside?.muzzle() || this.muzzle.getWorldPosition(V()),
      l = a.distanceTo(end);
    if (l < 1) return;
    const m = new THREE.Mesh(
      this.E.geo.box,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, depthWrite: false }),
    );
    m.position.copy(a).add(end).multiplyScalar(0.5);
    m.lookAt(end);
    m.scale.set(0.014, 0.014, l);
    this.E.scene.add(m);
    this.flashes.push({ m, age: 0, life: 0.06 });
  }
  dispose(o) {
    o.traverse((m) => {
      if (m.isMesh) m.material.dispose();
    });
  }
  saveArms() {
    this.unsaved = 0;
    try {
      localStorage.setItem(ARMS, JSON.stringify(this.arms.pack()));
    } catch {}
  }
  clear() {
    for (const c of [...this.live, ...this.rockets]) this.discard(c.m);
    this.rockets.length = this.live.length = this.late.length = 0;
    this.shards.clear();
    this.render();
  }
  reset() {
    this.clear();
    this.supply.refill();
    this.render();
  }
  // ---------- Frame ----------
  update(dt, slot, shown) {
    const E = this.E;
    this.wait = Math.max(0, this.wait - dt);
    this.swing = Math.max(0, this.swing - dt * 3.6);
    this.kick = Math.max(0, this.kick - dt * 6);
    for (const c of this.live.slice()) {
      c.left -= dt;
      if (c.left <= 0) {
        this.live.splice(this.live.indexOf(c), 1);
        this.explode(c);
        continue;
      }
      if (c.part && !c.part.alive) {
        c.part = null;
        const q = c.m.position;
        q.y = E.floorAt(q.x, q.z, q.y, q.y);
        c.m.quaternion.identity();
      }
      c.beep -= dt;
      if (c.beep <= 0) {
        c.beep = c.left > 2 ? 1 : c.left > 1 ? 0.5 : 0.2;
        c.on = 0.1;
        if (E.camera.position.distanceTo(c.m.position) < 40) E.sound('beep');
      }
      c.on -= dt;
      c.m.lamp.scale.setScalar(c.on > 0 ? 0.075 : 0.026);
    }
    for (const l of this.late.slice())
      if (E.chunkAt(l.q.x, l.q.z)?.detail) {
        this.late.splice(this.late.indexOf(l), 1);
        this.wreck(l.q, l.r, false);
      }
    for (const r of this.rockets.slice()) if (dt) this.fly(r, dt);
    this.heat = Math.max(0, this.heat - dt * 0.9);
    this.noise = Math.max(0, this.noise - dt);
    if (this.unsaved > 0 && (this.unsaved -= dt) <= 0) this.saveArms();
    this.shards.update(dt);
    for (const f of this.flashes.slice()) {
      f.age += dt;
      const k = f.age / f.life;
      if (k >= 1) {
        E.scene.remove(f.m);
        f.m.material.dispose();
        this.flashes.splice(this.flashes.indexOf(f), 1);
        continue;
      }
      if (f.size) f.m.scale.setScalar(f.size * (0.3 + 0.7 * Math.sqrt(k)));
      f.m.material.opacity = 0.9 * (1 - k);
    }
    if (this.shake > 0.01) {
      const s = this.shake * 0.035,
        c = E.camera;
      c.rotation.x += (Math.random() - 0.5) * s;
      c.rotation.y += (Math.random() - 0.5) * s;
      c.rotation.z += (Math.random() - 0.5) * s;
      this.shake *= Math.pow(0.03, dt);
    }
    this.slot = slot;
    this.held.on = this.held.visible = shown;
    if (shown) {
      this.hands(slot);
      this.carry(dt);
      this.reaching(slot, dt);
    }
    if (!shown || slot !== SNIPER) this.zoomed = false;
    if (this.scoped !== this.through) {
      this.through = this.scoped;
      document.getElementById('scope').classList.toggle('hidden', !this.through);
      document.body.classList.toggle('scoped', this.through);
    }
    if (this.through) this.held.visible = false;
    const next = this.live[0],
      text = next
        ? (this.live.length > 1 ? this.live.length + ' charges · ' : 'Charge · ') + Math.ceil(next.left) + ' s'
        : '';
    if (text !== this.fuse) {
      this.fuse = text;
      const el = document.getElementById('fuse');
      el.textContent = text;
      el.classList.toggle('hidden', !text);
    }
  }
  // The player's own hand goes to something: a door handle, a button, a thing on a shelf. at: a place in the world.
  reach(at, long = 0.62) {
    this.far = { at: V(at.x, at.y, at.z), t: 0, long };
  }
  reaching(slot, dt) {
    const f = this.far;
    for (const g of this.open) g.visible = false;
    if (!f) return;
    if ((f.t += dt) > f.long) {
      this.far = null;
      return;
    }
    const i = slot === FISTS || slot === CHARGE ? 0 : 1,
      k = i ? -1 : 1,
      g = this.open[i],
      c = this.E.camera;
    c.updateMatrixWorld(true);
    const q = (this.goal ||= V()).copy(f.at);
    c.worldToLocal(q);
    if (q.z > -0.12) return;
    const l = q.length(),
      far = Math.min(l - 0.05, 0.66),
      u = clasp(f.t, f.long);
    q.multiplyScalar(far / l);
    const x = k * 0.3 + (q.x - k * 0.3) * u,
      y = -0.46 + (q.y + 0.02 + 0.46) * u,
      z = -0.22 + (q.z + 0.06 + 0.22) * u;
    g.visible = true;
    g.position.set(x, y, z);
    // The forearm points back to the shoulder, which is below and beside the eyes.
    const dx = k * 0.27 - x,
      dy = -0.4 - y,
      dz = 0.12 - z;
    g.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)) * 0.85, Math.atan2(dx, dz), k * -0.35 * u, 'YXZ');
  }
  hands(slot) {
    const s = Math.sin(this.swing * Math.PI),
      k = this.kick * this.kick;
    // Empty hands stay out of sight until they are used, so the player looks harmless.
    this.fists.forEach((g, i) => {
      const side = i ? -1 : 1,
        on = slot === FISTS && this.swing > 0 && side === this.side;
      g.visible = on;
      if (on) {
        g.position.set(side * (0.3 - s * 0.24), -0.34 + s * 0.22, -0.34 - s * 0.42);
        g.rotation.set(-0.05 + s * 0.1, side * (0.12 + s * 0.16), side * s * 0.5);
      }
    });
    for (const g of [this.gun, this.mg, this.tube, this.sniper])
      g.flame.visible = this.kick > 0.72 && g.flame === this.muzzle;
    this.gun.visible = slot === REVOLVER;
    this.gun.position.set(0.2, -0.17 + k * 0.02, -0.5 + k * 0.07);
    this.gun.rotation.set(k * 0.36, 0.03, 0);
    const j = this.calm ? 0 : k * 0.004;
    this.mg.visible = slot === RIFLE;
    this.mg.position.set(0.17 + (Math.random() - 0.5) * j, -0.2 + (Math.random() - 0.5) * j, -0.4 + k * 0.022);
    this.mg.rotation.set(0.02 + k * 0.012, 0.035, 0);
    // While its bolt is worked, the sniper rifle leans over.
    const bolt =
      slot === SNIPER ? Math.sin(Math.min(1, Math.max(0, (this.wait / SNIPER_WAIT) * 1.35 - 0.1)) * Math.PI) : 0;
    this.sniper.visible = slot === SNIPER;
    this.sniper.position.set(0.17, -0.22 - bolt * 0.02, -0.4 + k * 0.08 + bolt * 0.02);
    this.sniper.rotation.set(0.02 + k * 0.09 - bolt * 0.03, 0.035, bolt * -0.16);
    // The bazooka dips while the next rocket goes in.
    const load = slot === BAZOOKA ? this.wait / ROCKET_WAIT : 0,
      dip = this.arms.rockets ? Math.sin(Math.min(1, load * 1.15) * Math.PI) : 0;
    this.tube.visible = slot === BAZOOKA;
    this.tube.position.set(0.25, -0.25 - dip * 0.1, -0.42 + k * 0.09);
    this.tube.rotation.set(k * 0.1 - dip * 0.22, 0.03, dip * 0.12);
    this.round.visible = this.arms.rockets > 0 && load < 0.45;
    this.pack.visible = slot === CHARGE && this.supply.left > 0;
    this.pack.position.set(0.2, -0.25 + s * 0.08, -0.52 - s * 0.22);
    this.pack.rotation.set(0.75 - s * 0.4, -0.25, 0.05);
    this.fix.visible = slot === REPAIR;
    this.fix.position.set(0.62, -0.53 + s * 0.15, -1.03 - s * 0.15);
    this.fix.rotation.set(0.16 - s * 0.66, 0.22 + s * 0.12, -0.28 + s * 0.31);
  }
  // The hands move with the body: from side to side with each step, down when running, a little behind when turning, and breathing when standing still.
  carry(dt) {
    const pl = this.E.player,
      turn = Math.atan2(Math.sin(pl.yaw - (this.yaw ?? pl.yaw)), Math.cos(pl.yaw - (this.yaw ?? pl.yaw)));
    this.yaw = pl.yaw;
    this.clock = (this.clock || 0) + dt;
    if (dt) {
      this.drag =
        (this.drag || 0) +
        (Math.max(-0.07, Math.min(0.07, (turn / dt) * 0.012)) - (this.drag || 0)) * Math.min(1, dt * 9);
      const busy = this.kick > 0 || this.swing > 0 || this.wait > 0;
      this.steady = (this.steady ?? 1) + ((busy ? 0.3 : 1) - (this.steady ?? 1)) * Math.min(1, dt * (busy ? 16 : 5));
    }
    const s = sway(pl.phase || 0, (pl.stride || 0) * (this.steady ?? 1), this.clock),
      k = this.calm ? 0 : 1;
    this.held.position.set(s.x * k, s.y * k, s.z * k);
    this.held.rotation.set(s.pitch * k, (s.yaw + (this.drag || 0)) * k, s.roll * k);
  }
  render() {
    const count = (id, n, one) => {
      const el = document.getElementById(id);
      el.textContent = n;
      el.classList.toggle('empty', !n);
      el.setAttribute('aria-label', n + ' ' + one + (n === 1 ? '' : 's') + ' left');
    };
    count('chargeCount', this.supply.left, 'charge');
    count('roundCount', this.arms.rounds, 'round');
    count('rocketCount', this.arms.rockets, 'rocket');
    count('shellCount', this.arms.shells, 'round');
    for (const slot of [RIFLE, BAZOOKA, SNIPER])
      document.querySelector('.tool[data-tool="' + slot + '"]').classList.toggle('hidden', !this.arms.owns(slot));
  }
}
