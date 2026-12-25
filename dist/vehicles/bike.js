// Bicycles: the ones in the racks, the one the player rides, and the residents who ride theirs round the block.
// pedal(), steer(), lap() and legs() are pure and tested in tests/. Bikes connects them to the running game through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { bikeGeometry } from './models.js';
import { valleyRow } from '../world/ground.js';
import { onGrounds } from '../world/estate.js';
import { MOTOS, FALL, Fleet, park, throttle, swing, lean, rear, leap, thrown } from './moto.js';

export const TOP = 9.5,
  SPRINT = 13; // m/s; wardens run at 7 and police cars do 26, but only on roads
export const WHEEL = 0.34,
  CRANK = 0.165,
  GEAR = 2.6; // metres; wheel turns for one turn of the pedals
const SADDLE = 0.86,
  BACK = 0.24; // height the rider sits at, and how far behind the middle of the bike
const LANE = 23.75,
  BEND = 3,
  SIDE = 2 * (LANE - BEND),
  ARC = (BEND * Math.PI) / 2; // cyclists keep between the parked cars and the traffic
const REACH = 1.9,
  MAX = 6,
  PAUSE = 2.6,
  LOOSE = 10;
const angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  rnd = (a, b) => a + Math.random() * (b - a),
  $ = (id) => document.getElementById(id);

// Speed after dt seconds. forward: 1 pedals, -1 brakes and then rolls slowly back.
export function pedal(v, forward, sprint, dt) {
  const top = sprint ? SPRINT : TOP;
  if (forward > 0)
    return v < top
      ? Math.min(top, v + (v < 0 ? 9 : 5.2 * (1 - v / (top * 1.25))) * forward * dt)
      : Math.max(top, v - 3 * dt);
  if (forward < 0) return v > 0 ? Math.max(0, v + 11 * forward * dt) : Math.max(-1.6, v + 3 * forward * dt);
  return v > 0 ? Math.max(0, v - (0.5 + v * 0.12) * dt) : Math.min(0, v + 4 * dt);
}
// How fast the bike turns, in radians a second: sharply when slow, in wide curves when fast. Standing still, the rider puts a foot down and turns it on the spot.
export const steer = (v) =>
  Math.abs(v) < 0.8
    ? 1.3
    : (Math.sign(v) * Math.min(2.3, Math.abs(v) * 1.1)) / (1 + Math.max(0, Math.abs(v) - 3) * 0.09);
export const LAP = 4 * (SIDE + ARC);
// A place s metres along the way round a block, from its middle, and the direction there (as a car's yaw).
// Clockwise on the map, on the side of the road next to the block, so nobody ever has to cross traffic.
export function lap(s) {
  s = ((s % LAP) + LAP) % LAP;
  const k = Math.floor(s / (SIDE + ARC)),
    t = s - k * (SIDE + ARC),
    h = LANE - BEND;
  let x, z, a;
  if (t < SIDE) {
    x = LANE;
    z = -h + t;
    a = 0;
  } else {
    a = (t - SIDE) / BEND;
    x = h + Math.cos(a) * BEND;
    z = h + Math.sin(a) * BEND;
  }
  for (let i = 0; i < k; i++) [x, z] = [-z, x];
  return { x, z, yaw: Math.PI - a - (k * Math.PI) / 2 };
}
// Hip and knee angles that put a foot on its pedal. a: angle of the crank. The hip is .68 above the axle of the pedals and .18 behind it.
export function legs(a) {
  const f = 0.18 + Math.sin(a) * CRANK,
    h = 0.6 - Math.cos(a) * CRANK,
    A = 0.44,
    B = 0.42,
    d = Math.min(A + B - 0.005, Math.hypot(f, h)),
    c = (v) => Math.acos(Math.max(-1, Math.min(1, v)));
  return {
    hip: Math.atan2(f, h) + c((A * A + d * d - B * B) / (2 * A * d)),
    knee: Math.PI - c((A * A + B * B - d * d) / (2 * A * B)),
  };
}

// Where the grips are, from the steering head: half width, height, and how far back; and where the head is.
export const GRIPS = {
  bike: [0.29, 1.02, 0.1, -0.4],
  scooter: [0.265, 0.97, 0.085, -0.46],
  road: [0.285, 0.95, 0.14, -0.52],
  trail: [0.31, 1.14, 0.145, -0.46],
};
// The two places to hold in the world, for the left and the right hand, of a bike that leans and has its bars turned.
export function grips(kind, x, y, z, yaw, lean = 0, turn = 0) {
  const [w, h, b, head] = GRIPS[kind || 'bike'],
    c = Math.cos(turn),
    s = Math.sin(turn),
    C = Math.cos(yaw),
    S = Math.sin(yaw),
    cl = Math.cos(lean),
    sl = Math.sin(lean);
  return [-1, 1].map((k) => {
    const u = k * w * c + b * s,
      v = -k * w * s + b * c + head,
      X = u * cl - h * sl,
      Y = u * sl + h * cl;
    return [x + X * C + v * S, y + Y, z - X * S + v * C];
  });
}
export class Bikes {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.loose = [];
    this.taken = new Set();
    this.riders = [];
    this.slow = 0;
    this.stop = rnd(20, 40);
    this.halt = 0;
    this.count = 0;
    this.crash = 0;
    const G = bikeGeometry(),
      mk = (g, m, n = 48) => {
        const q = new THREE.InstancedMesh(g, m, n);
        q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        q.setColorAt(0, new THREE.Color(1, 1, 1));
        q.count = 0;
        q.frustumCulled = false;
        q.castShadow = false;
        q.receiveShadow = true;
        E.scene.add(q);
        return q;
      };
    const trim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.35 });
    this.paint = mk(G.paint, new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0.25 }));
    this.trim = mk(G.trim, trim);
    this.front = mk(G.front, trim);
    this.wheel = mk(G.wheel, trim, 96);
    this.crank = mk(G.crank, trim);
    this.fleet = new Fleet(E, trim);
    this.rest = 0;
    this.a = new THREE.Matrix4();
    this.b = new THREE.Matrix4();
    this.l = new THREE.Matrix4();
    this.e = new THREE.Euler();
    this.o = new THREE.Object3D();
  }
  // What the hands of a rider hold: residents, and the player's own figure.
  gripsOf(p) {
    const pl = this.E.player,
      b = p === this.rider ? this.on : null;
    if (b) return b.up > 0.06 ? null : grips(b.kind, pl.x, pl.y, pl.z, b.yaw, b.lean, b.turn);
    const B = p.bike;
    if (!B) return null;
    const k = B.kind ? MOTOS[B.kind].back : BACK;
    return grips(B.kind, p.x - Math.sin(B.yaw) * k, p.y, p.z - Math.cos(B.yaw) * k, B.yaw, B.lean, B.turn);
  }
  // ---------- The player ----------
  near() {
    const E = this.E,
      pl = E.player;
    if (this.on || E.getVehicle() || E.rides.on) return null;
    let best = null,
      min = REACH;
    const offer = (x, y, z, o) => {
      const d = Math.hypot(x - pl.x, z - pl.z);
      if (d < min && Math.abs(y - pl.y) < 1) {
        min = d;
        best = o;
      }
    };
    for (const b of this.loose) offer(b.x, b.y, b.z, { loose: b });
    for (const ch of E.localChunks())
      for (const b of ch.bikes || []) if (!b.gone && E.activePart(b.p)) offer(b.x, 0.16, b.z, { rack: b });
    for (const ch of E.localChunks()) for (const b of ch.motos || []) if (!b.gone) offer(b.x, 0, b.z, { parked: b });
    return best;
  }
  hint() {
    const n = this.near();
    const k = n && (n.loose || n.parked)?.kind;
    return n
      ? k
        ? 'E · Ride this ' + MOTOS[k].name.toLowerCase()
        : n.rack
          ? 'E · Take this bike'
          : 'E · Ride this bike'
      : null;
  }
  interact() {
    if (this.on) {
      this.leave();
      return true;
    }
    const n = this.near();
    if (!n) return false;
    const E = this.E,
      pl = E.player;
    let b;
    if (n.parked) {
      const m = n.parked;
      m.gone = true;
      this.taken.add(m.id);
      b = { ...m, yaw: pl.yaw };
      E.cover.event('bike', pl.x, pl.z);
    } else if (n.rack) {
      const r = n.rack;
      this.take(r);
      b = { x: pl.x, z: pl.z, yaw: pl.yaw, color: r.color };
      E.cover.event('bike', pl.x, pl.z);
    } else {
      b = n.loose;
      this.loose.splice(this.loose.indexOf(b), 1);
    }
    // Never start facing a wall or the rack.
    const room = (a) => [0.7, 1.4].every((d) => !E.blocked(b.x - Math.sin(a) * d, pl.y, b.z - Math.cos(a) * d, 0.28));
    b.yaw = [0, Math.PI, Math.PI / 2, -Math.PI / 2].map((a) => b.yaw + a).find(room) ?? b.yaw;
    const kind = b.kind,
      M = kind && MOTOS[kind];
    this.on = {
      yaw: b.yaw,
      v: 0,
      turn: 0,
      lean: 0,
      spin: 0,
      crank: 0,
      color: b.color,
      kind,
      up: 0,
      rise: 0,
      y: pl.y,
      bar: 0,
      gear: 1,
    };
    Object.assign(pl, { x: b.x, z: b.z, yaw: b.yaw, pitch: 0, kx: 0, kz: 0 });
    this.rider ||= this.figure();
    this.rider.act = M ? M.act : 'cycle';
    this.rider.spot.h = M ? M.seat : SADDLE;
    E.sound(M ? 'carOpen' : 'step');
    $('vehicleHelp').textContent = M
      ? 'E · GET OFF   SPACE · BRAKE   SHIFT · WHEELIE   F · HORN'
      : 'E · GET OFF   F · RING THE BELL';
    $('vehicleHud').classList.remove('hidden');
    $('hotbar').classList.add('hidden');
    document.body.classList.add('driving', 'cycling');
    E.notify(
      M
        ? 'W to go · S or Space to brake · Shift lifts the front wheel'
        : 'W to pedal · S to brake · Shift to go faster',
    );
    return true;
  }
  take(r) {
    r.gone = true;
    this.taken.add(r.id);
    for (const e of r.e) {
      e.off = true;
      this.E.place(e);
    }
  }
  // The player, seen from outside for once: a long coat, a hat, and the mask.
  figure() {
    const L = this.E.life,
      p = L.person({ role: 'Concierge', staff: true }),
      C = (h) => new THREE.Color(h);
    L.people.splice(L.people.indexOf(p), 1);
    return Object.assign(p, {
      plain: false,
      six: false,
      kid: false,
      kind: 0,
      scale: 1,
      wide: 1,
      female: false,
      skirt: null,
      tail: false,
      bag: null,
      style: null,
      hat: C(0x2b2622),
      coat: C(0x4a4438),
      top: C(0x4a4438),
      sleeve: C(0x4a4438),
      bottom: C(0x23282f),
      shin: C(0x23282f),
      shoe: C(0x1d1a18),
      over: null,
      state: 'act',
      act: 'cycle',
      spot: { h: SADDLE },
      talk: 0,
      crank: 0,
      name: 'You',
      you: true,
    });
  }
  leave() {
    const b = this.on;
    if (!b) return;
    const E = this.E,
      pl = E.player;
    this.drop();
    const s = Math.sin(b.yaw),
      c = Math.cos(b.yaw);
    for (const k of [-0.75, 0.75]) {
      const x = pl.x + c * k,
        z = pl.z - s * k;
      if (!E.blocked(x, pl.y, z, 0.3)) {
        pl.x = x;
        pl.z = z;
        break;
      }
    }
    pl.yaw = b.yaw;
    pl.pitch = 0;
  }
  // Leaves the bike where the player is, without moving them.
  drop() {
    const b = this.on;
    if (!b) return;
    const pl = this.E.player;
    this.on = null;
    this.lay(pl.x, this.E.floorAt(pl.x, pl.z, pl.y, pl.y), pl.z, b.yaw, b.color, !!b.fell, b.kind);
    $('vehicleHud').classList.add('hidden');
    $('hotbar').classList.remove('hidden');
    document.body.classList.remove('driving', 'cycling');
  }
  lay(x, y, z, yaw, color, fallen = false, kind) {
    this.loose.push({ x, y, z, yaw, color, fallen, kind });
    if (this.loose.length > LOOSE) this.loose.shift();
  }
  bell(p = null) {
    const E = this.E,
      k = p ? E.nearness(p.x, p.z) : 1;
    if (!p && this.rung > 0) return;
    if (!p) this.rung = 0.35;
    E.sound((p ? p.bike : this.on)?.kind ? 'honk' : 'bell', k);
    if (!p)
      for (const q of E.life.people)
        if (q.dist < 7 && q.state === 'act' && q.talk <= 0 && !q.warden)
          q.yaw = Math.atan2(E.player.x - q.x, E.player.z - q.z);
  }
  // What a street that climbs takes away, and one that falls adds.
  hill(b) {
    return Math.abs(b.v) > 0.8
      ? this.E.climbs(this.E.player.x, this.E.player.z, -Math.sin(b.yaw), -Math.cos(b.yaw)) * 6.5
      : 0;
  }
  // How far the bike wants to move in this step. game.js then moves it like somebody on foot, so walls, kerbs and stairs work.
  push(dt, forward, strafe, sprint) {
    const b = this.on,
      pl = this.E.player,
      was = b.yaw;
    if (b.kind) return this.drive(b, dt, forward, strafe, sprint);
    b.v = pedal(b.v, Math.max(-1, Math.min(1, forward)), sprint, dt) - this.hill(b) * dt;
    const w = -strafe * steer(b.v);
    b.yaw += w * dt;
    b.turn += ((-strafe * 0.5) / (1 + Math.abs(b.v) * 0.18) - b.turn) * Math.min(1, dt * 8);
    b.lean += (Math.max(-0.32, Math.min(0.32, w * b.v * 0.036)) - b.lean) * Math.min(1, dt * 6);
    pl.yaw += b.yaw - was;
    if (Math.abs(b.v) > 1.2) pl.yaw += angle(b.yaw - pl.yaw) * Math.min(1, dt * 1.6);
    return [-Math.sin(b.yaw) * b.v * dt, -Math.cos(b.yaw) * b.v * dt];
  }
  // The same with an engine. In the air there is nothing to hold on to: speed and direction stay.
  drive(b, dt, forward, strafe, sprint) {
    const E = this.E,
      pl = E.player,
      m = MOTOS[b.kind],
      f = Math.max(-1, Math.min(1, forward)),
      hand = E.held('Space'),
      was = b.yaw,
      k = (n) => Math.min(1, dt * n);
    b.push = f > 0 && !hand ? f : 0;
    b.braking = hand || (f < 0 && b.v > 0.5);
    if (pl.grounded) b.v = throttle(m, b.v, f, hand, dt) - this.hill(b) * dt;
    b.bar += (Math.max(-1, Math.min(1, strafe)) - b.bar) * k(7);
    const w = -b.bar * swing(m, b.v, E.wetness()) * (pl.grounded ? 1 : 0.12) * (b.up > 0.1 ? 0.5 : 1);
    b.yaw += w * dt;
    b.turn += ((-b.bar * 0.45) / (1 + Math.abs(b.v) * 0.22) - b.turn) * k(8);
    b.lean += (lean(b.v, w) * (pl.grounded ? 1 : 0.4) - b.lean) * k(6);
    const nose = Math.max(
      -0.5,
      Math.min(0.7, Math.atan2(pl.grounded ? b.rise : pl.vy * 0.6, Math.max(4, Math.abs(b.v)))),
    );
    b.up +=
      (nose + rear(m, b.v, b.push, sprint && pl.grounded) - (hand && b.v > 4 ? 0.05 : 0) - b.up) *
      k(pl.grounded ? 5 : 2.5);
    pl.yaw += b.yaw - was;
    if (Math.abs(b.v) > 1.2) pl.yaw += angle(b.yaw - pl.yaw) * k(3);
    if (hand && b.v > 6 && pl.grounded && (b.dust = (b.dust || 0) - dt) < 0) {
      b.dust = 0.08;
      E.puff(pl.x + Math.sin(b.yaw) * 0.7, pl.y + 0.15, pl.z + Math.cos(b.yaw) * 0.7, 0.5, 1);
    }
    return [-Math.sin(b.yaw) * b.v * dt, -Math.cos(b.yaw) * b.v * dt];
  }
  rolled(b, x, z, dt) {
    const E = this.E,
      pl = E.player,
      m = MOTOS[b.kind],
      sx = -Math.sin(b.yaw),
      sz = -Math.cos(b.yaw),
      l = ((pl.x - x) * sx + (pl.z - z) * sz) / Math.max(dt, 1e-4);
    if (Math.abs(l) < Math.abs(b.v) * 0.6 - 0.2) {
      const s = Math.sign(b.v) * 0.75,
        hit = E.life.hit(pl.x + sx * s, pl.z + sz * s, 0.35, pl.y),
        solid = hit || E.blocked(pl.x + sx * s, pl.y + 0.02, pl.z + sz * s, 0.3),
        v = Math.abs(b.v);
      if (solid && v >= FALL) {
        if (hit) E.bodywork.dent(hit, pl.x + sx, pl.z + sz, v * 0.5);
        this.fall(v);
        return;
      }
      if (solid && v > 4) {
        E.sound('punch', 0.8);
        b.v *= -0.15;
      } else b.v = l;
    }
    b.spin -= (b.v * dt) / m.r;
    const up = (pl.y - b.y) / Math.max(dt, 1e-4);
    b.y = pl.y;
    if (pl.grounded) {
      b.rise += (up - b.rise) * Math.min(1, dt / 0.13);
      b.flown = 0;
    } else {
      if (!b.flown && pl.vy <= 0) {
        const j = leap(b.v, b.rise);
        if (j) pl.vy = j;
      }
      b.flown = (b.flown || 0) + dt;
      b.rise *= Math.pow(0.2, dt);
    }
    if (Math.abs(b.v) > 4 && this.crash <= 0)
      for (const p of E.life.people)
        if (
          p.dist < 1.8 &&
          p.state !== 'down' &&
          !p.soldier &&
          !p.kid &&
          Math.abs(p.y - pl.y) < 1 &&
          Math.hypot(p.x - pl.x - sx * 0.7, p.z - pl.z - sz * 0.7) < 0.85
        ) {
          this.crash = 0.6;
          E.sound('punch', 1.2);
          E.cover.event('crash', p.x, p.z);
          E.notify('You rode into ' + p.name);
          const v = Math.abs(b.v);
          b.v *= 0.55;
          if (v > 6) E.life.down(p, pl.x, pl.z, Math.min(4, 1 + v * 0.12));
          if (v > 17) this.fall(v * 0.7);
          break;
        }
  }
  // The bike stops here, and the rider does not.
  fall(v) {
    const E = this.E,
      b = this.on;
    if (!b) return;
    const s = Math.min(10, v * 0.4),
      x = -Math.sin(b.yaw) * s,
      z = -Math.cos(b.yaw) * s,
      n = thrown(v);
    b.fell = true;
    E.player.yaw = b.yaw;
    E.player.pitch = -0.3;
    this.drop();
    E.sound('punch', 1.6);
    E.puff(E.player.x, E.player.y + 0.4, E.player.z, 0.6, 3);
    E.knock(-x * 0.35, -z * 0.35);
    if (n) E.pursuit.hurt(n, 'bike');
  }
  // After the step: x and z are where it started. Running into something takes the speed away.
  moved(x, z, dt) {
    const b = this.on,
      E = this.E,
      pl = E.player;
    if (b.kind) {
      this.rolled(b, x, z, dt);
      return;
    }
    const l = ((pl.x - x) * -Math.sin(b.yaw) + (pl.z - z) * -Math.cos(b.yaw)) / Math.max(dt, 1e-4);
    if (Math.abs(l) < Math.abs(b.v) * 0.6 - 0.2) {
      if (b.v > 5) {
        E.sound('punch', 0.7);
        b.v = -1.2;
      } else b.v = l;
    }
    const d = b.v * dt;
    b.spin -= d / WHEEL;
    if (b.v > 0.3) b.crank += d / WHEEL / GEAR;
    if (b.v > 3.5 && this.crash <= 0)
      for (const p of E.life.people)
        if (
          p.dist < 1.3 &&
          p.state !== 'down' &&
          Math.abs(p.y - pl.y) < 1 &&
          Math.hypot(p.x - pl.x + Math.sin(b.yaw) * 0.6, p.z - pl.z + Math.cos(b.yaw) * 0.6) < 0.75
        ) {
          this.crash = 1.5;
          b.v *= 0.25;
          E.sound('punch');
          E.cover.event('crash', p.x, p.z);
          E.notify('You rode into ' + p.name);
          break;
        }
  }
  // ---------- Residents ----------
  // They ride round and round one block. Every so often all of them stop at once and look up, because they have seen it done.
  cycle(p, dt) {
    const B = p.bike,
      l = p.ch.l,
      E = this.E,
      pl = E.player;
    let v = B.cruise;
    if (B.hurry > 0) {
      B.hurry -= dt;
      v = B.kind ? 11 : 9;
    }
    if (p.talk > 0 || (this.halt > 0 && !(B.hurry > 0))) v = 0;
    const f = lap(B.s + 3.4),
      fx = l.x + f.x,
      fz = l.z + f.z,
      near = (x, z, r) => Math.hypot(x - fx, z - fz) < r;
    B.held = 0;
    if (
      (near(pl.x, pl.z, 2) && pl.y < 1) ||
      E.life.cars.some((c) => !c.y && near(c.x, c.z, c.L * 0.5 + 0.3) && Math.abs(angle(c.yaw - f.yaw)) > 0.3) ||
      E.life.people.some((q) => q !== p && q.y < 0.5 && q.state !== 'down' && near(q.x, q.z, 1.3))
    ) {
      v = 0;
      B.held = 1;
      if ((B.ring -= dt) <= 0) {
        B.ring = rnd(1.5, 3);
        this.bell(p);
      }
    }
    B.v += Math.max(-6 * dt, Math.min(2.4 * dt, v - B.v));
    B.s += B.v * dt;
    B.spin -= (B.v * dt) / WHEEL;
    p.crank += (B.v * dt) / WHEEL / GEAR;
    const q = lap(B.s),
      was = B.yaw;
    B.yaw = q.yaw;
    B.lean += ((dt > 0 ? angle(q.yaw - was) / dt : 0) * B.v * 0.04 - B.lean) * Math.min(1, dt * 6);
    const k = B.kind ? MOTOS[B.kind].back : BACK;
    p.x = l.x + q.x + Math.sin(q.yaw) * k;
    p.z = l.z + q.z + Math.cos(q.yaw) * k;
    p.y = 0.035;
    p.yaw = q.yaw + Math.PI;
    p.roll = -B.lean;
    if ((B.bird -= dt) <= 0) {
      B.bird = rnd(6, 14);
      this.bell(p);
    }
  }
  spawn() {
    const E = this.E,
      pl = E.player,
      L = [...E.chunks.values()].filter(
        (c) =>
          c.detail &&
          !c.l.sides &&
          !c.l.estate &&
          !c.l.valley &&
          !valleyRow(c.iz - 1) &&
          !valleyRow(c.iz + 1) &&
          !onGrounds(c.l.x, c.l.z, E.CELL, 30) &&
          !this.riders.some((p) => p.ch === c && !p.dead),
      );
    if (!L.length) return;
    const ch = L[Math.floor(Math.random() * L.length)],
      s = Math.random() * LAP,
      q = lap(s),
      x = ch.l.x + q.x,
      z = ch.l.z + q.z;
    if (Math.hypot(x - pl.x, z - pl.z) < 24 || E.life.inView({ x, y: 0, z }) || E.life.hit(x, z, 1.5)) return;
    const p = E.life.person({ six: 0 });
    Object.assign(p, {
      ch,
      x,
      y: 0.035,
      z,
      yaw: q.yaw + Math.PI,
      state: 'act',
      act: 'cycle',
      until: 1e9,
      spot: { h: SADDLE, used: p },
      scale: 1,
      bag: null,
      crank: rnd(0, 6),
      dist: 99,
      bike: {
        s,
        v: 4,
        cruise: rnd(4.2, 5.8),
        yaw: q.yaw,
        lean: 0,
        spin: 0,
        ring: 0,
        bird: rnd(2, 9),
        color: new THREE.Color([0xb0302a, 0x2a6aa0, 0xe0a81e, 0x5a8a4a, 0xe8e4da][Math.floor(Math.random() * 5)]),
      },
    });
    if (Math.random() < 0.35) {
      const m = MOTOS.scooter;
      p.act = m.act;
      p.spot.h = m.seat;
      p.bike.kind = 'scooter';
      p.bike.cruise = rnd(6, 8);
    }
    this.riders.push(p);
  }
  update(dt) {
    const E = this.E,
      pl = E.player;
    this.rung = Math.max(0, (this.rung || 0) - dt);
    this.crash = Math.max(0, this.crash - dt);
    if (this.halt > 0) this.halt -= dt;
    else if ((this.stop -= dt) <= 0) {
      this.stop = rnd(25, 45);
      this.halt = PAUSE;
    }
    for (const p of this.riders)
      if (p.state === 'down' && p.bike) {
        const B = p.bike,
          q = lap(B.s);
        p.roll = 0;
        this.lay(p.ch.l.x + q.x, 0.035, p.ch.l.z + q.z, B.yaw, B.color, true, B.kind);
        p.bike = null;
      }
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.6;
      this.riders = this.riders.filter((p) => !p.dead && p.bike);
      const h = E.life.hour,
        n = h > 7 && h < 20 && !E.life.rain ? MAX : h > 6 && h < 23 ? 2 : 0;
      if (this.riders.length < n) this.spawn();
      for (const ch of E.chunks.values())
        if (ch.detail && !ch.motos && Math.hypot(ch.l.x - pl.x, ch.l.z - pl.z) < 100) {
          park(E, ch, this.taken);
          break;
        }
      this.loose = this.loose.filter((b) => Math.hypot(b.x - pl.x, b.z - pl.z) < 130);
    }
    const b = this.on,
      r = this.rider;
    if (b) {
      const m = MOTOS[b.kind],
        u = m ? b.up : 0,
        s = m ? m.back : BACK,
        k = s * Math.cos(u) + (m ? (m.axles[1] - s) * (1 - Math.cos(u)) + m.seat * Math.sin(u) : 0);
      $('speed').textContent = Math.round(Math.abs(b.v) * 3.6);
      Object.assign(r, {
        x: pl.x + Math.sin(b.yaw) * k,
        y: pl.y + (m ? Math.sin(u) * (m.axles[1] - s) + m.seat * (Math.cos(u) - 1) : 0),
        z: pl.z + Math.cos(b.yaw) * k,
        tip: u,
        yaw: b.yaw + Math.PI,
        crank: b.crank,
        roll: -b.lean,
      });
    }
  }
  reset() {
    this.on && this.drop();
    this.loose = [];
    this.riders = [];
    this.taken.clear();
  }
  // ---------- Drawing ----------
  one(x, y, z, yaw, o) {
    if (o.kind) {
      this.fleet.one(x, y, z, yaw, o);
      return;
    }
    const { lean = 0, turn = 0, spin = 0, crank = 0, color } = o;
    this.cycleAt(x, y, z, yaw, lean, turn, spin, crank, color);
  }
  cycleAt(x, y, z, yaw, lean, turn, spin, crank, color) {
    const i = this.count;
    if (i >= 48) return;
    this.count++;
    const put = (q, n, m) => m.toArray(q.instanceMatrix.array, n * 16),
      A = this.a.makeRotationFromEuler(this.e.set(0, yaw, lean, 'YXZ')).setPosition(x, y, z),
      B = this.b,
      l = this.l,
      o = this.o;
    put(this.paint, i, A);
    this.paint.setColorAt(i, color);
    put(this.trim, i, A);
    o.position.set(0, 0.28, 0.06);
    o.rotation.set(-crank, 0, 0);
    o.updateMatrix();
    put(this.crank, i, B.multiplyMatrices(A, o.matrix));
    o.position.set(0, WHEEL, 0.5);
    o.rotation.set(spin, 0, 0);
    o.updateMatrix();
    put(this.wheel, i * 2, B.multiplyMatrices(A, o.matrix));
    o.position.set(0, 0, -0.4);
    o.rotation.set(0, turn, 0);
    o.updateMatrix();
    A.multiply(o.matrix);
    put(this.front, i, A);
    o.position.set(0, WHEEL, -0.15);
    o.rotation.set(spin, 0, 0);
    o.updateMatrix();
    put(this.wheel, i * 2 + 1, B.multiplyMatrices(A, o.matrix));
  }
  draw() {
    this.count = 0;
    this.fleet.begin();
    const E = this.E,
      b = this.on,
      pl = E.player,
      cam = E.camera.position,
      far = (x, z) => Math.hypot(x - cam.x, z - cam.z) > 92;
    if (b) this.one(pl.x, pl.y, pl.z, b.yaw, b);
    for (const p of this.riders)
      if (p.bike && !p.dead && !far(p.x, p.z)) {
        const k = p.bike.kind ? MOTOS[p.bike.kind].back : BACK;
        this.one(p.x - Math.sin(p.bike.yaw) * k, p.y, p.z - Math.cos(p.bike.yaw) * k, p.bike.yaw, {
          ...p.bike,
          crank: p.crank,
        });
      }
    for (const ch of E.chunks.values())
      if (ch.motos)
        for (const q of ch.motos)
          if (!q.gone && !far(q.x, q.z))
            this.one(q.x, 0.035, q.z, q.yaw, { kind: q.kind, color: q.color, lean: 0.16, turn: 0.35 });
    for (const q of this.loose)
      if (!far(q.x, q.z))
        this.one(q.x, q.y + (q.fallen ? 0.09 : 0), q.z, q.yaw, {
          kind: q.kind,
          color: q.color,
          lean: q.fallen ? (q.kind ? 1.22 : 1.36) : q.kind ? 0.16 : 0.12,
          turn: q.fallen ? 0.5 : 0.25,
        });
    for (const q of [this.paint, this.trim, this.front, this.wheel, this.crank]) {
      q.count = q === this.wheel ? this.count * 2 : this.count;
      q.visible = q.count > 0;
      q.instanceMatrix.needsUpdate = true;
    }
    this.paint.instanceColor.needsUpdate = true;
    this.fleet.end();
  }
}
