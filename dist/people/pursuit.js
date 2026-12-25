// What can hurt the player: wardens who shoot, their police cars, and being hit by traffic.
// Health and route() are pure and tested in tests/. Pursuit connects them to the running game through E, the engine helpers from game.js.
import { VEHICLES } from '../vehicles/models.js';
import { toCar, fromCar } from './nav.js';
import { onGrounds, gatePost, around } from '../world/estate.js';
import { street, layered, ringAt } from '../world/ground.js';
import { upOn } from '../world/freeway.js';
import { swerve } from '../world/avenue.js';
import { CRASH } from '../vehicles/physics.js';
import { limp } from '../vehicles/bodywork.js';
import * as THREE from '../vendor/three/three.module.min.js';

export const MAX_HEALTH = 100,
  REST = 5,
  HEAL = 8; // seconds without harm before health returns, and how much returns per second
export class Health {
  constructor() {
    this.fill();
  }
  fill() {
    this.value = MAX_HEALTH;
    this.rest = 0;
    this.flash = 0;
  }
  // Returns true when this is what finishes the player.
  hurt(n) {
    if (this.value <= 0 || !(n > 0)) return false;
    this.value = Math.max(0, this.value - n);
    this.rest = REST;
    this.flash = 1;
    return this.value === 0;
  }
  tick(dt) {
    this.flash = Math.max(0, this.flash - dt * 1.8);
    if (this.value <= 0) return;
    if (this.rest > 0) this.rest -= dt;
    else this.value = Math.min(MAX_HEALTH, this.value + HEAL * (this.boost ?? 1) * dt);
  }
}
// How much a vehicle at this speed (m/s) takes off somebody on foot. A crawling car only pushes.
export const impact = (v) => (v < 2.5 ? 0 : Math.min(80, (v - 1.5) * 6.5));
// The chance that a warden's bullet hits: worse with distance, and against a target that moves (speed in m/s).
export const aimChance = (d, speed) =>
  Math.max(0.12, Math.min(0.85, 1.02 - d / 36) * (speed > 6 ? 0.5 : speed > 1 ? 0.75 : 1));

// ---------- Finding the way by road ----------
// Roads are the lines at (k + ½)·cell in both directions. Gives the leg to drive now, from a to b:
// axis ('z' runs north-south), line (which road), to (how far along it), last (whether b is at the end of this leg).
const ROAD = 6.5;
// open(axis, line, i): whether that road exists next to block i. A way over missing road is only taken when there is no other.
export function route(ax, az, bx, bz, cell, open = () => true) {
  const at = (k) => (k + 0.5) * cell,
    near = (v) => Math.round(v / cell - 0.5);
  const roads = (x, z) => {
    const i = near(x),
      j = near(z),
      dx = Math.abs(x - at(i)),
      dz = Math.abs(z - at(j)),
      L = [];
    if (dx <= ROAD || dx <= dz) L.push({ axis: 'z', line: i, s: z, off: dx });
    if (dz <= ROAD || dz < dx) L.push({ axis: 'x', line: j, s: x, off: dz });
    return L;
  };
  const gap = (axis, line, a, b) => {
    for (let i = Math.floor(Math.min(a, b) / cell + 0.5); i <= Math.floor((Math.max(a, b) - 0.01) / cell + 0.5); i++)
      if (!open(axis, line, i)) return 1e6;
    return 0;
  };
  let best = null,
    min = Infinity;
  const offer = (cost, leg) => {
    if (cost < min - 1e-6) {
      min = cost;
      best = leg;
    }
  };
  for (const A of roads(ax, az))
    for (const B of roads(bx, bz)) {
      const leg = (to, last) => ({ axis: A.axis, line: A.line, to, last });
      if (A.axis !== B.axis)
        offer(
          Math.abs(at(B.line) - A.s) +
            Math.abs(at(A.line) - B.s) +
            1 +
            gap(A.axis, A.line, A.s, at(B.line)) +
            gap(B.axis, B.line, at(A.line), B.s),
          leg(at(B.line), false),
        );
      else if (A.line === B.line) offer(Math.abs(A.s - B.s) + gap(A.axis, A.line, A.s, B.s), leg(B.s, true));
      else
        for (const k of [Math.floor(A.s / cell - 0.5), Math.ceil(A.s / cell - 0.5)])
          offer(
            Math.abs(at(k) - A.s) +
              Math.abs(A.line - B.line) * cell +
              Math.abs(at(k) - B.s) +
              2 +
              gap(A.axis, A.line, A.s, at(k)) +
              gap(A.axis === 'z' ? 'x' : 'z', k, at(A.line), at(B.line)) +
              gap(A.axis, B.line, at(k), B.s),
            leg(at(k), false),
          );
    }
  // Where streets were never built, the way may have more turns than that.
  if (min < 1e6 || !best) return best;
  const goals = roads(bx, bz),
    G = new Map(),
    Q = [],
    end = (i, j) => {
      let m = Infinity;
      for (const B of goals) {
        const z = B.axis === 'z',
          on = z ? i === B.line : j === B.line;
        if (on) m = Math.min(m, Math.abs((z ? at(j) : at(i)) - B.s) + gap(B.axis, B.line, z ? at(j) : at(i), B.s));
      }
      return m;
    },
    final = (i, j) => {
      let m = Infinity,
        leg = null;
      for (const B of goals) {
        const z = B.axis === 'z',
          a = z ? at(j) : at(i);
        if (z ? i === B.line : j === B.line) {
          const c = Math.abs(a - B.s) + gap(B.axis, B.line, a, B.s);
          if (c < m) {
            m = c;
            leg = { axis: B.axis, line: B.line, to: B.s, last: true };
          }
        }
      }
      return leg;
    };
  // Close to a crossing the way starts there, along whichever road leaves it.
  const push = (i, j, cost, leg) => {
    const k = i + ',' + j;
    if (G.has(k) && G.get(k) <= cost) return;
    G.set(k, cost);
    Q.push({ i, j, cost, leg });
  };
  for (const start of roads(ax, az))
    for (const k of [Math.floor(start.s / cell - 0.5), Math.ceil(start.s / cell - 0.5)]) {
      const z = start.axis === 'z',
        c = Math.abs(at(k) - start.s) + start.off + gap(start.axis, start.line, start.s, at(k));
      if (c < 1e6)
        push(
          z ? start.line : k,
          z ? k : start.line,
          c,
          c < 1.5 ? null : { axis: start.axis, line: start.line, to: at(k), last: false },
        );
    }
  let far = null,
    close = Infinity;
  for (let n = 0; Q.length && n < 400; n++) {
    let b = 0;
    for (let i = 1; i < Q.length; i++) if (Q[i].cost < Q[b].cost) b = i;
    const q = Q.splice(b, 1)[0];
    if (q.cost > G.get(q.i + ',' + q.j)) continue;
    if (far && q.cost >= close) break;
    const e = q.cost + end(q.i, q.j);
    if (e < close) {
      close = e;
      far = q.leg || final(q.i, q.j);
    }
    for (const [di, dj] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ])
      if (open(di ? 'x' : 'z', di ? q.j : q.i, di ? Math.max(q.i, q.i + di) : Math.max(q.j, q.j + dj)))
        push(
          q.i + di,
          q.j + dj,
          q.cost + cell + 1,
          q.leg || { axis: di ? 'x' : 'z', line: di ? q.j : q.i, to: at(di ? q.i + di : q.j + dj), last: false },
        );
  }
  return far && close < 1e6 ? far : best;
}

const SEATS = 2,
  UNITS = 3,
  BEATS = 5,
  MAX_CARS = 3,
  MAX_SIRENS = 5; // wardens per car; cars and walking wardens on patrol nearby; crewed cars in one chase, and cars in all
const TOP = 26,
  SIGHT = 48; // m/s, a little slower than the player's car; metres from which a crew sees the player
const FEUD = 25,
  EARSHOT = 42; // seconds wardens in free roam shoot back; metres their own shots are heard by other wardens
const RANGE = 26,
  AIM = 0.7,
  MAX_AIMING = 3; // metres; seconds a warden stands still before firing; how many do so at once
const BULLET = 10,
  BULLET_CAR = 5; // harm on foot, and through the body of a car
const rnd = (a, b) => a + Math.random() * (b - a),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  $ = (id) => document.getElementById(id);

export class Pursuit {
  constructor(E) {
    this.E = E;
    this.health = new Health();
    this.units = [];
    this.slow = 0;
    this.spared = 0;
    this.shown = '';
    this.feud = 0;
  }
  get chasing() {
    return this.E.atWar || this.feud > 0 || (this.E.cover.story && this.E.cover.cover.exposed && !this.E.reign.on);
  }
  // In free roam nobody minds the player, until the player starts it. Then those who are there shoot back, for a while.
  provoke() {
    const E = this.E;
    if (E.cover.story || E.atWar || E.reign.on) return;
    if (this.feud <= 0) E.notify('The wardens shoot back! Get away from them');
    this.feud = FEUD;
  }
  get sheltered() {
    const p = this.E.player;
    return onGrounds(p.x, p.z, this.E.CELL);
  }
  // Cars with their siren on. Traffic pulls over for them.
  get sirens() {
    return this.units.filter((c) => c.siren);
  }
  // ---------- Harm ----------
  // from: [x, z], where it came from; the display points there.
  hurt(n, why, from) {
    if (this.E.titan?.on) {
      this.E.titan.take(n, why, from);
      this.render();
      return;
    }
    if (from && n > 0) this.E.hud?.struck(...from);
    if (n > 0) this.E.nerves?.hit(n, from);
    if (this.health.hurt(n)) this.E.die(why);
    this.render();
  }
  // Somebody on foot in front of a moving car is thrown aside.
  struck() {
    const E = this.E,
      pl = E.player;
    if (this.spared > 0 || E.getVehicle() || E.rides.on) return;
    if (E.titan?.on) {
      const c = E.life.hit(pl.x, pl.z, 0.9, pl.y);
      if (c && !c.wreck) E.titan.rammed(c);
      return;
    }
    const c = E.life.hit(pl.x, pl.z, 0.4, pl.y),
      n = c ? impact(c.v) : 0;
    if (!n) return;
    const [u, v] = toCar(c, pl.x, pl.z);
    if (v > -c.L / 2 + 1.2) return;
    const side = u < 0 ? -1 : 1,
      s = Math.sin(c.yaw),
      q = Math.cos(c.yaw),
      k = Math.min(9, c.v * 0.75);
    this.spared = 1;
    E.knock(-s * k + q * side * 3, -q * k - s * side * 3);
    c.v *= 0.3;
    E.sound('punch', 1.6);
    this.hurt(n, 'car', [c.x, c.z]);
    E.bikes.on?.kind && E.bikes.fall(0);
  }
  // ---------- Police cars ----------
  add(x, z, yaw, o = {}) {
    const V = VEHICLES.police,
      c = {
        type: 'police',
        unit: true,
        x,
        z,
        yaw,
        v: 0,
        L: V.L,
        W: V.W,
        color: new THREE.Color(0xf0f0ee),
        stuck: 0,
        pitch: 0,
        brake: false,
        turn: null,
        crew: [],
        hold: 0,
        back: 0,
        bump: 0,
        siren: false,
        leaving: false,
        gun: rnd(1, 3),
        ...o,
      };
    this.units.push(c);
    this.E.life.cars.push(c);
    return c;
  }
  warden(o) {
    const L = this.E.life,
      p = L.uniform(L.person({ role: 'Warden', staff: true }));
    p.speed = p.huntSpeed = rnd(6.3, 7);
    return Object.assign(p, o);
  }
  // Whoever rides is not one of the people on the street: board() takes them off it and alight() puts them back.
  board(p, c) {
    const P = this.E.life.people,
      i = P.indexOf(p);
    if (i >= 0) P.splice(i, 1);
    Object.assign(p, { state: 'ride', ride: null, path: null, aim: 0, grab: null, clutch: 0, waiting: false, v: 0 });
    c.crew.push(p);
  }
  door(c, i) {
    return fromCar(c, (i % 2 ? 1 : -1) * (c.W / 2 + 0.5), -0.2);
  }
  alight(c) {
    const E = this.E;
    c.crew.forEach((p, i) => {
      let [x, z] = this.door(c, i);
      if (E.blocked(x, 0.2, z, 0.24)) [x, z] = fromCar(c, 0, c.L / 2 + 0.6 + i * 0.7);
      Object.assign(p, {
        x,
        z,
        y: E.groundAt(x, z, (c.y || 0) + 0.5) + 0.015,
        yaw: c.yaw + Math.PI,
        up: false,
        room: null,
        ch: E.chunkAt(x, z),
        state: 'hunt',
        act: 'idle',
        dist: Math.hypot(x - E.player.x, z - E.player.z),
        reload: rnd(0.6, 1.6),
      });
      E.life.people.push(p);
    });
    c.crew = [];
    c.v = 0;
    c.hold = 0;
    E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
  }
  // Sends up to n cars with a full crew, and returns the crews. Cars still driving away from the last chase turn round first.
  send(n) {
    const out = [];
    for (const c of this.units)
      if (c.leaving && c.crew.length) {
        c.leaving = false;
        c.siren = true;
        out.push(...c.crew);
        n--;
      }
    for (
      let k = this.units.filter((c) => c.crew.length).length;
      n > 0 && k < MAX_CARS && this.sirens.length < MAX_SIRENS;
      n--, k++
    ) {
      const c = this.arrive();
      if (!c) break;
      for (let i = 0; i < SEATS; i++) {
        const p = this.warden();
        this.board(p, c);
        out.push(p);
      }
    }
    return out;
  }
  arrive() {
    const E = this.E,
      pl = E.player,
      C = E.CELL,
      up = E.freeway?.post();
    if (up) return this.add(up.x, up.z, up.yaw, { siren: true, v: 16, y: up.y });
    for (let i = 0; i < 40; i++) {
      const z = Math.random() < 0.5,
        line = (Math.floor((z ? pl.x : pl.z) / C) + Math.floor(rnd(-1, 2)) + 0.5) * C,
        s = (z ? pl.z : pl.x) + (Math.random() < 0.5 ? -1 : 1) * rnd(55, 100),
        x = z ? line : s,
        w = z ? s : line,
        d = Math.hypot(x - pl.x, w - pl.z);
      if (
        d < 50 ||
        d > 125 ||
        !street(z ? 'z' : 'x', Math.round(line / C - 0.5), Math.floor(s / C + 0.5)) ||
        (i < 30 && E.life.inView({ x, y: 0, z: w })) ||
        E.life.cars.some((o) => Math.hypot(o.x - x, o.z - w) < 9)
      )
        continue;
      return this.add(x, w, z ? (pl.z < w ? 0 : Math.PI) : pl.x < x ? Math.PI / 2 : -Math.PI / 2, {
        siren: true,
        v: 12,
      });
    }
    return null;
  }
  remove(c) {
    const i = this.E.life.cars.indexOf(c);
    if (i >= 0) this.E.life.cars.splice(i, 1);
    for (const p of c.crew) p.dead = true;
    c.crew = [];
    this.units = this.units.filter((q) => q !== c);
  }
  // How many crews can see the player.
  watching() {
    if (!this.chasing) return 0;
    const E = this.E,
      pl = E.player;
    return this.units.filter(
      (c) =>
        c.crew.length &&
        !c.leaving &&
        Math.hypot(c.x - pl.x, c.z - pl.z) < SIGHT &&
        !E.rides.hidden(c.x, (c.y || 0) + 1.3, c.z) &&
        E.clear(c.x, (c.y || 0) + 1.3, c.z, pl.x, pl.y + 1.45, pl.z),
    ).length;
  }
  // Where the cars are going: the player, or the embassy gate while the player is inside.
  // Whether a car stands at the edge of the road.
  kerb(c) {
    const C = this.E.CELL,
      off = (v) => Math.abs(v - (Math.round(v / C - 0.5) + 0.5) * C);
    return Math.min(off(c.x), off(c.z)) > 3.2;
  }
  goal() {
    const pl = this.E.rides.target;
    if (!this.sheltered) return pl;
    const [x, z] = gatePost(this.E.CELL, 0);
    return { x, z };
  }
  drive(c, dt) {
    const E = this.E,
      pl = E.player,
      veh = E.getVehicle(),
      own = E.life.ownCar(),
      C = E.CELL,
      safe = this.sheltered;
    const goal = c.leaving ? { x: c.x + (c.x - pl.x) * 9, z: c.z + (c.z - pl.z) * 9 } : this.goal(),
      d = Math.hypot(goal.x - c.x, goal.z - c.z),
      k0 = upOn(c.x, c.y || 0, c.z),
      high = k0 !== null && (c.y || 0) > 5 && { k: k0 },
      way = around(c.x, c.z, goal.x, goal.z),
      R = high ? { axis: 'x', line: high.k, to: goal.x, last: true } : route(c.x, c.z, way[0], way[1], C, street),
      along = R.axis === 'z',
      s = along ? c.z : c.x,
      left = R.to - s,
      line = (R.line + 0.5) * C;
    // Out of a parking space first: sideways, since there may be cars parked close in front and behind.
    const off = (along ? c.x : c.z) - line;
    if (c.parked && Math.abs(off) > 2.4) {
      c.v = 0;
      const m = -Math.sign(off) * 2.4 * dt;
      if (along) c.x += m;
      else c.z += m;
      return;
    }
    c.parked = false;
    const still = Math.abs(veh ? veh.speed : E.rides.speed) < 2.5,
      ram = veh && !c.leaving && !safe && d < 18 && Math.abs(veh.y - (c.y || 0)) < 2.5;
    let v0 = c.leaving ? 11 : TOP,
      ax,
      az;
    if (ram) {
      ax = goal.x;
      az = goal.z;
      v0 = Math.min(TOP, Math.max(8, Math.abs(veh.speed) + 6));
    } else {
      const step = s + Math.sign(left || 1) * Math.max(4, Math.min(11, Math.abs(left)));
      const k = Math.round(s / C - 0.5),
        q = ringAt(along ? R.line + 1 : k + 1, along ? k + 1 : R.line + 1)
          ? swerve(s + Math.sign(left || 1) * 5 - (k + 0.5) * C) * 1.5 * Math.sign(left || 1)
          : 0;
      ax = along ? line - q : step;
      az = along ? step : line + q;
      if (high) {
        ax = c.x + Math.sign(goal.x - c.x || 1) * 11;
        az = line + (c.z > line ? 1 : -1) * 3.1;
      }
      if (!R.last) v0 = Math.min(v0, Math.sqrt(70 + 18 * Math.max(0, Math.abs(left) - 7)));
    }
    if (!c.leaving && still && (R.last || ram))
      v0 = Math.min(v0, Math.sqrt(14 * Math.max(0, (ram ? d : Math.abs(left)) - 7.5)));
    if (c.harm?.flat) v0 *= limp(c.harm.flat).speed ** 1.6;
    // Steering. They back out when they are stuck against something.
    const e = angle(Math.atan2(c.x - ax, c.z - az) - c.yaw);
    if (v0 > 4.5 && Math.abs(e) > 0.35) v0 = Math.max(4.5, v0 * (Math.abs(e) > 0.9 ? 0.2 : 0.5));
    if (c.back > 0) {
      c.back -= dt;
      v0 = -5;
    }
    const was = c.v,
      yaw = c.yaw;
    c.v += Math.max(-15 * dt, Math.min(10 * dt, v0 - c.v));
    c.yaw += Math.max(-1, Math.min(1, e * 4)) * Math.min(2.4, Math.abs(c.v) * 0.5) * dt * (c.v < 0 ? -0.6 : 1);
    c.brake = c.v < was - 0.05 || Math.abs(c.v) < 0.3;
    c.pitch += (((c.v - was) / Math.max(dt, 0.001)) * 0.0015 - c.pitch) * Math.min(1, dt * 5);
    if (!E.fits({ ...c, yaw }, c.x, c.z, c.yaw)) c.yaw = yaw;
    const fx = -Math.sin(c.yaw),
      fz = -Math.cos(c.yaw),
      x = c.x + fx * c.v * dt,
      z = c.z + fz * c.v * dt,
      nose = [-0.8, 0, 0.8].map((u) => fromCar({ x, z, yaw: c.yaw }, u, ((c.v < 0 ? 1 : -1) * c.L) / 2)),
      into = (o) =>
        nose.some(([a, b]) => {
          const [u, v] = toCar(o, a, b);
          return Math.abs(u) < o.W / 2 + 0.05 && Math.abs(v) < o.L / 2 + 0.05;
        });
    c.bump = Math.max(0, c.bump - dt);
    let wall = false;
    if (own && into(own)) {
      // the player's car, with or without the player in it
      const along = veh ? -(Math.sin(veh.yaw) * fx + Math.cos(veh.yaw) * fz) * veh.speed : 0,
        hit = c.v - along;
      if (veh && hit > 2 && c.bump <= 0) {
        c.bump = 1;
        veh.speed += hit * 0.35 * Math.sign(-(Math.sin(veh.yaw) * fx + Math.cos(veh.yaw) * fz));
        E.sound('punch', 1.4);
        this.hurt(Math.min(14, 2 + hit * 0.8), 'ram', [c.x, c.z]);
        if (hit > CRASH && E.physics.ready) {
          E.physics.crash(c, veh, null, hit);
          return;
        }
      }
      c.v = Math.min(c.v, Math.max(0, along - 1));
      if (!veh) c.stuck += dt;
    } else if ((wall = !E.fits(c, x, z))) {
      c.v = 0;
      c.stuck += dt;
    }
    // Other cars stop them for a moment; after that they squeeze past.
    else if (c.stuck < 1.2 && E.life.cars.some((o) => o !== c && Math.hypot(o.x - x, o.z - z) < 9 && into(o))) {
      c.v *= 0.4;
      c.stuck += dt;
    } else {
      c.x = x;
      c.z = z;
      if (layered(Math.floor(z / C + 0.5)) || c.y) {
        const g = (a, b) => E.groundAt(a, b, (c.y || 0) + 1);
        c.y = g(x, z) - 0.035;
        c.slope = Math.atan2(g(x + fx, z + fz) - g(x - fx, z - fz), 2);
      }
      c.stuck = Math.abs(c.v) > 2 ? Math.max(0, c.stuck - dt * 0.5) : c.stuck;
    }
    if (wall && c.back <= 0) c.back = 0.9;
    // Everybody but the player jumps clear of a siren.
    if (c.v > 2)
      for (const p of E.life.people)
        if (p.state !== 'down' && p.y < 0.5 && Math.abs(p.x - c.x) < 6 && Math.abs(p.z - c.z) < 6) {
          const [u, v] = toCar(c, p.x, p.z);
          if (Math.abs(u) < 1.5 && v < 2.6 && v > -5) {
            const [a, b] = fromCar(c, u + (u < 0 ? -1 : 1) * dt * 7, v);
            if (!E.blocked(a, p.y + 0.02, b, 0.22)) {
              p.x = a;
              p.z = b;
            }
          }
        }
    if (!c.leaving && still && Math.abs(c.v) < 1.2 && d < 34 && Math.abs(pl.y - (c.y || 0)) < 4) this.alight(c);
    else if (c.stuck > 6) {
      if (d < 60 && !c.leaving && Math.abs(pl.y - (c.y || 0)) < 4) {
        c.stuck = 0;
        this.alight(c);
      } else if (!E.life.inView({ x: c.x, y: 0, z: c.z })) this.remove(c);
    }
  }
  // The player's car pushes a police car that stands in its way, unless something is behind it. Returns whether it gave way.
  shove(c, dx, dz) {
    if (!c.unit || !this.E.fits(c, c.x + dx, c.z + dz)) return false;
    c.x += dx;
    c.z += dz;
    c.v *= 0.8;
    return true;
  }
  // Wardens on foot run back to a car when the player drives off or gets far away.
  mount() {
    const E = this.E,
      veh = E.getVehicle(),
      gone = Math.abs(veh ? veh.speed : E.rides.speed) > 4 && !this.sheltered,
      on = E.cover.wardens.filter((p) => p.state === 'hunt' && !p.dead),
      claims = (c) => on.filter((p) => p.ride === c).length;
    for (const p of on) {
      if (p.seize) {
        p.ride = null;
        continue;
      }
      if (p.ride && (!this.units.includes(p.ride) || Math.abs(p.ride.v) > 1 || (!gone && p.dist < 25))) p.ride = null;
      if (!p.ride && !p.wraith && !p.up && ((gone && p.dist > 8) || p.dist > 45)) {
        let d = 32;
        for (const c of this.units) {
          const q = Math.hypot(c.x - p.x, c.z - p.z);
          if (q < d && Math.abs(c.v) < 1 && !c.leaving && c.crew.length + claims(c) < SEATS) {
            d = q;
            p.ride = c;
          }
        }
        if (p.ride) p.seat = claims(p.ride) + p.ride.crew.length - 1;
      }
      if (p.ride) {
        const [x, z] = this.door(p.ride, p.seat);
        if (Math.hypot(x - p.x, z - p.z) < 1.3) {
          const c = p.ride;
          this.board(p, c);
          c.siren = true;
          c.parked = this.kerb(c);
          c.hold = 0;
          E.sound('carClose', E.nearness(c.x, c.z), [c.x, c.z]);
        }
      }
    }
    return claims;
  }
  // ---------- Patrols ----------
  // On a quiet day wardens walk the pavements and stand beside parked police cars. callGuards() in life.js turns them into hunters.
  patrol() {
    if (this.E.reign.on) return;
    const E = this.E,
      L = E.life,
      pl = E.player,
      det = [...E.chunks.values()].filter((c) => c.detail && !c.l.estate && !c.l.valley);
    if (!det.length) return;
    const ch = det[Math.floor(Math.random() * det.length)],
      { x: X, z: Z } = ch.l;
    const hidden = (x, z) => Math.hypot(x - pl.x, z - pl.z) > 22 && !L.inView({ x, y: 0, z }),
      walk = L.people.filter((p) => p.patrol && p.guard && !p.unit).length;
    const short = E.relief.roster;
    if (this.units.length < UNITS - Math.ceil(short.short('unit') / 2)) {
      const side = Math.random() < 0.5 ? -1 : 1,
        t = [-10.5, -3.6, 3.3, 10.2][Math.floor(Math.random() * 4)],
        x = X + side * 22.25,
        z = Z + t,
        on = X + side * 20.4;
      if (hidden(x, z) && [-1.9, 0, 1.9].every((k) => !E.blocked(x, 0.045, z + k, 0.9)) && !L.hit(x, z, 2)) {
        const c = this.add(x, z, side < 0 ? 0 : Math.PI);
        for (const k of [-0.9, 0.9])
          if (!E.blocked(on, 0.2, z + k, 0.25))
            this.warden({
              x: on,
              z: z + k,
              y: 0.16,
              ch,
              stand: { kind: 'unit', key: ch.key, id: 'unit' },
              unit: c,
              patrol: true,
              guard: true,
              state: 'act',
              act: 'guard',
              until: 1e9,
              yaw: side < 0 ? Math.PI / 2 + k * 0.5 : -Math.PI / 2 - k * 0.5,
            });
      }
    }
    if (walk < BEATS - short.short('beat')) {
      const s = rnd(-18, 18),
        k = Math.random() < 0.5 ? 19.6 : -19.6,
        [x, z] = Math.random() < 0.5 ? [X + s, Z + k] : [X + k, Z + s];
      if (hidden(x, z) && !E.blocked(x, 0.2, z, 0.3))
        this.warden({
          x,
          z,
          y: 0.16,
          ch,
          stand: { kind: 'beat', key: ch.key, id: 'beat' },
          patrol: true,
          guard: true,
          speed: rnd(1.2, 1.5),
          state: 'think',
        });
    }
  }
  // ---------- Gunfire ----------
  speed() {
    const E = this.E,
      v = E.getVehicle();
    return v ? Math.abs(v.speed) : E.rides.on ? E.rides.speed : E.pace();
  }
  sees(x, y, z) {
    const E = this.E,
      pl = E.player;
    return !E.rides.hidden(x, y, z) && E.clear(x, y, z, pl.x, pl.y + (E.titan?.on ? 2.6 : 1.2), pl.z);
  }
  // A warden stops, takes aim long enough for the player to notice, fires, and runs on. Life.hunt() holds still while p.aim is set.
  guns(dt) {
    const E = this.E,
      on = (
        E.atWar
          ? E.life.people.filter((p) => p.warden && (!p.post || p.alert))
          : this.feud > 0
            ? E.life.people.filter((p) => p.warden && p.alarm)
            : E.cover.wardens
      ).filter((p) => p.state === 'hunt' && !p.dead);
    let aiming = on.filter((p) => p.aim > 0).length;
    for (const p of on) {
      if (!this.chasing) return; // the last shot ended it
      const pl = E.player,
        d = Math.hypot(p.x - pl.x, p.z - pl.z),
        y = p.y + 1.42 * p.scale;
      p.reload = (p.reload ?? rnd(0.8, 2.2)) - dt;
      if (p.foe || p.seize || p.wraith) continue;
      if (p.stun > 0 || p.ride || this.sheltered) {
        p.aim = 0;
        continue;
      } // whoever has a soldier in front of them is squad.js's
      if (p.aim > 0) {
        p.aim -= dt;
        if (p.aim > 0) continue;
        p.reload = rnd(1.4, 2.6);
        aiming--;
        if (this.sees(p.x, y, p.z)) this.fire(p.x + Math.sin(p.yaw) * 0.75, y, p.z + Math.cos(p.yaw) * 0.75, d);
      } else if (
        p.reload <= 0 &&
        aiming < MAX_AIMING &&
        (d > 2.6 || E.titan?.on) &&
        d < RANGE &&
        Math.abs(p.y - pl.y) < 7 &&
        this.sees(p.x, y, p.z)
      ) {
        p.aim = AIM;
        aiming++;
      }
    }
    for (const c of this.units)
      if (this.chasing && c.crew.length && !c.leaving && !this.sheltered && (c.gun -= dt) <= 0) {
        const d = Math.hypot(c.x - E.player.x, c.z - E.player.z);
        c.gun = rnd(1.6, 3);
        if (d > 5 && d < RANGE && this.sees(c.x, (c.y || 0) + 1.3, c.z)) {
          const [x, z] = fromCar(c, c.W / 2 + 0.15, -0.6);
          this.fire(x, (c.y || 0) + 1.2, z, d, true);
        }
      }
  }
  fire(x, y, z, d, driving = false) {
    const E = this.E,
      pl = E.player,
      veh = E.getVehicle(),
      hit = Math.random() < aimChance(d, this.speed()) * (driving ? 0.6 : 1);
    E.sound('shot', 0.6 * E.nearness(x, z), [x, z]);
    E.life.rouse(x, z, EARSHOT);
    if (E.weapons.incoming(x, y, z, pl.x, pl.y + (veh ? 0.95 : E.titan?.on ? 2.6 : 1.25), pl.z, hit))
      this.hurt(veh ? BULLET_CAR : BULLET, 'shot', [x, z]);
  }
  // ---------- Frame ----------
  reset() {
    for (const c of this.units.slice()) this.remove(c);
    this.health.fill();
    this.feud = 0;
    this.spared = 0;
    this.render();
  }
  update(dt) {
    const E = this.E,
      pl = E.player;
    this.spared = Math.max(0, this.spared - dt);
    this.health.tick(dt);
    // Cars that were blown up, or left too far behind, take their crew with them.
    for (const c of this.units.slice())
      if (!E.life.cars.includes(c)) {
        for (const p of c.crew) p.state = 'down';
        this.remove(c);
      } else if (c.crew.length && c.crew.every((p) => p.dead)) this.remove(c);
    const chasing = this.chasing,
      claims = chasing ? this.mount() : () => 0;
    for (const c of this.units.slice()) {
      const d = Math.hypot(c.x - pl.x, c.z - pl.z);
      if (!chasing) {
        c.siren = false;
        if (c.crew.length) c.leaving = true;
      }
      if (c.wreck) continue;
      if (c.crew.length) {
        c.hold += dt;
        if (c.hold < 4 && claims(c)) continue;
        this.drive(c, Math.min(dt, 0.05));
      } else c.v = 0;
      if (
        (c.leaving || (c.siren && !c.crew.length && !claims(c))) &&
        d > 45 &&
        !E.life.inView({ x: c.x, y: 0, z: c.z })
      )
        this.remove(c);
    }
    this.feud = this.sheltered ? 0 : Math.max(0, this.feud - dt);
    // Early on they carry no guns, but nobody goes up to a suit of armour without one.
    if (chasing && (E.atWar || this.feud > 0 || E.cover.ease.armed || E.titan?.on)) this.guns(dt);
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.7;
      if (!chasing) {
        for (const c of this.units.slice())
          if (
            !c.crew.length &&
            !E.life.people.some((p) => p.unit === c && p.guard) &&
            Math.hypot(c.x - pl.x, c.z - pl.z) > 25 &&
            !E.life.inView({ x: c.x, y: 0, z: c.z })
          )
            this.remove(c);
        this.patrol();
      }
    }
    this.struck();
    this.render();
  }
  render() {
    // In the suit the display shows its plates.
    const h = this.health,
      suit = !!this.E.titan?.on,
      v = suit ? this.E.titan.plates.share : h.value,
      n = Math.ceil(v),
      low = suit ? 0 : Math.max(0, 1 - v / 45),
      glow = Math.min(1, Math.max(h.flash * 0.8, low * 0.75)).toFixed(2),
      key = n + '|' + glow + suit;
    if (key === this.shown) return;
    this.shown = key;
    $('health').style.setProperty('--v', n);
    $('healthValue').textContent = n;
    $('health').setAttribute('aria-label', (suit ? 'Armour ' : 'Health ') + n);
    $('health').classList.toggle('suit', suit);
    $('health').classList.toggle('low', n <= 35);
    $('hurt').style.opacity = glow;
  }
}
