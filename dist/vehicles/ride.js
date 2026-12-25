// Riding along with the city's traffic: standing or lying in the back of a pickup, or hidden behind the doors of a truck.
// reach(), inBed(), overSide(), atDoors() and intoHold() are pure and tested in tests/. Rides connects them to the running game through E, the engine helpers from game.js.
import { VEHICLES } from './models.js';
import { toCar, fromCar } from '../people/nav.js';

export const REACH = 1.5,
  SLOW = 4.5; // metres from the edge of the bed, and the fastest a car may go (m/s), to climb on
export const FORCE = 1.8; // seconds to force the doors of a truck
const PEEK = 0.16,
  REPORT = 8,
  SEARCH = 2.6,
  GIVEUP = 40; // how far doors stand ajar; seconds until a reported truck is stopped; metres from which a warden opens it; seconds until they let it go
const EYE = 1.73,
  LYING = 0.52; // height of the eyes above the floor of the bed
const CLIMB = 0.55,
  STEP = 1.7,
  JUMP = 9; // seconds to climb on; m/s walking about in the bed; most speed kept when jumping off
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  $ = (id) => document.getElementById(id);

// Decks are in the car's own metres: u to its right, v to its rear. floor and rail are heights above the road.
export const inBed = (D, u, v) => [clamp(u, -D.half, D.half), clamp(v, D.front, D.rear)];
// How far somebody at u, v is from the bed, or null when they cannot climb on from there: too far off, or it goes too fast.
export function reach(D, u, v, speed) {
  if (Math.abs(speed) > SLOW) return null;
  const [a, b] = inBed(D, u, v),
    d = Math.hypot(u - a, v - b);
  return d <= REACH ? d : null;
}
// A parked pickup is boarded from beside or behind its bed. Further forward is the driver's door.
export const beside = (D, v) => v > D.front;
// Whether eyes at height h above the road, d metres away, look over the side of the bed at somebody lying in it.
export const overSide = (D, h, d) =>
  h > D.rail && (h - D.rail) * 0.5 >= (D.rail - D.floor - 0.2) * Math.max(0, d - 0.5);

// Whether somebody at u, v stands behind the doors of a truck. Once they have a grip (busy) they can keep up with it for a moment.
export const atDoors = (H, u, v, speed, busy = false) =>
  Math.abs(u) < 1.35 && v > H.door - 0.1 && v < H.door + (busy ? 2.9 : 2) && Math.abs(speed) < (busy ? 2.2 : 1);
// Whether somebody at u, v can look into the hold. open: 0 shut, 1 wide open.
export const intoHold = (H, u, v, open) =>
  open > 0.05 &&
  v > H.door &&
  v < H.door + (open > 0.5 ? 26 : 12) &&
  Math.abs(u) < (open > 0.5 ? 1.1 : 0.25) + (v - H.door) * (open > 0.5 ? 0.6 : 0.18);
const HEADING = ['north', 'north-west', 'west', 'south-west', 'south', 'south-east', 'east', 'north-east'];

export class Rides {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.eyes = EYE;
    this.shown = '';
    this.trail = null;
    this.force = null;
    this.searched = false;
    this.moving = new Set();
  }
  get car() {
    return this.on?.c || null;
  }
  get speed() {
    return this.on ? Math.abs(this.on.c.v) : 0;
  }
  // Where wardens look for the player: the place they last saw them, once the player has got out of sight in a car.
  get target() {
    const r = this.on,
      h = this.E.hide?.target();
    if (h) return h;
    if (this.searched && !r.found) {
      const [x, z] = fromCar(r.c, 0, r.D.door + 1);
      return { x, y: r.c.y || 0, z };
    }
    return this.trail || this.E.player;
  }
  // How dark it is around the player: 1 behind shut doors.
  get shade() {
    const r = this.on;
    return r?.D.door ? Math.max(0, 0.95 - (r.c.door || 0) * 1.3) : 0;
  }
  // Parked trucks and pickups, and the one the player drove here, as far as they are not traffic. take() turns one into a car that can be ridden in.
  standing() {
    const E = this.E,
      pl = E.player,
      own = E.getParked(),
      L = E.physics
        .parked(pl.x, pl.z, pl.y)
        .map((q) => ({
          type: q.p.carType,
          x: q.x,
          z: q.z,
          y: pl.y,
          yaw: q.yaw,
          v: 0,
          empty: q.p,
          take: () => E.physics.loosen(q.p),
        }));
    if (own)
      L.push({
        type: own.type,
        x: own.x,
        z: own.z,
        y: own.y,
        yaw: own.yaw,
        v: 0,
        empty: own,
        take: () => E.releaseParked(),
      });
    return L;
  }
  // The nearest vehicle with a back that the player can climb into.
  near() {
    const E = this.E,
      pl = E.player;
    if (this.on || E.getVehicle()) return null;
    let best = null,
      min = 1e9;
    for (const c of [...E.life.cars, ...this.standing()]) {
      if (c.wreck || c.carrier || (c.wagon && !E.capture.aboard.length)) continue;
      const V = VEHICLES[c.type],
        D = V.deck,
        H = V.hold;
      if ((!D && !H) || Math.abs(pl.y - (c.y || 0)) > 1.3 || Math.abs(c.x - pl.x) + Math.abs(c.z - pl.z) > 9) continue;
      const [u, v] = toCar(c, pl.x, pl.z),
        d = H ? (atDoors(H, u, v, c.v) ? v - H.door : null) : c.empty && !beside(D, v) ? null : reach(D, u, v, c.v);
      if (d !== null && d < min) {
        min = d;
        best = c;
      }
    }
    return best;
  }
  hint() {
    if (this.force) return 'Forcing the doors · ' + Math.floor((this.force.t / FORCE) * 100) + '% · Stay close';
    const c = this.near();
    return c ? (VEHICLES[c.type].hold ? 'E · Force the back doors' : 'E · Climb into the back') : null;
  }
  // E pressed. Returns whether it was used.
  interact() {
    if (this.on) {
      this.leave();
      return true;
    }
    if (this.force) return true;
    let c = this.near();
    if (c?.take) c = c.take();
    if (!c) return false;
    if (VEHICLES[c.type].hold) {
      this.force = { c, t: 0, tick: 0 };
      this.E.notify('Forcing the doors. Stay behind the truck.');
    } else this.board(c);
    return true;
  }
  board(c) {
    const E = this.E,
      pl = E.player,
      D = VEHICLES[c.type].deck || VEHICLES[c.type].hold,
      [u, v] = toCar(c, pl.x, pl.z),
      [a, b] = inBed(D, u, v);
    this.on = { c, D, u: a, v: b, low: false, t: 0, from: [u, v, pl.y - (c.y || 0)], yaw: c.yaw };
    Object.assign(pl, { vy: 0, kx: 0, kz: 0, grounded: true });
    E.sound('step');
    $('rideHud').classList.remove('hidden');
    document.body.classList.add('riding');
    E.notify(
      c.empty
        ? D.door
          ? 'You are hidden. This truck is parked, so it is not going anywhere.'
          : 'Nobody is at the wheel of this one. E to hop off'
        : D.door
          ? c.works
            ? 'You are hidden among the tools. The crew has not noticed.'
            : 'You are hidden. Nobody knows where this truck is going, including the driver.'
          : 'The driver has not noticed. E to hop off',
    );
    this.render();
  }
  // C pressed: lie down in a pickup, or push the doors of a truck ajar to look out.
  duck() {
    const r = this.on;
    if (!r) return;
    if (r.paid) {
      this.E.transit.view();
      return;
    }
    if (r.D.door) {
      if (r.found) return;
      r.peek = !r.peek;
      this.swing(r.c, r.peek ? PEEK : 0);
    } else r.low = !r.low;
    this.render();
  }
  // ---------- Doors ----------
  swing(c, to) {
    c.want = to;
    this.moving.add(c);
  }
  doors(dt) {
    for (const c of this.moving) {
      if (c.wait > 0 && (c.wait -= dt) <= 0) c.want = 0;
      const to = c.want || 0,
        d = c.door || 0;
      c.door = d < to ? Math.min(to, d + dt * 2.4) : Math.max(to, d - dt * 2.4);
      if (c.door !== to || c.wait > 0) continue;
      this.moving.delete(c);
      if (!to && d) this.E.sound('carClose', this.E.nearness(c.x, c.z), [c.x, c.z]);
    }
  }
  pry(dt) {
    const f = this.force,
      E = this.E,
      pl = E.player;
    if (!f) return;
    const [u, v] = toCar(f.c, pl.x, pl.z);
    if (!E.life.cars.includes(f.c) || E.getVehicle() || !atDoors(VEHICLES[f.c.type].hold, u, v, f.c.v, true)) {
      this.force = null;
      E.notify('The truck got away.');
      return;
    }
    f.t += dt;
    if ((f.tick -= dt) <= 0) {
      f.tick = 0.55;
      E.sound('set', 0.8);
    }
    if (f.t < FORCE) return;
    this.force = null;
    if (E.capture.unlock(f.c)) return;
    E.sound('carOpen');
    f.c.wait = 1.1;
    this.swing(f.c, 1); // In a hi-vis vest, whoever opens the repair truck belongs to it.
    const mate = f.c === E.crew.truck && E.cover.me.as === 'vest';
    if (!mate) E.cover.event('breakin', pl.x, pl.z);
    const seen = !mate && E.cover.story && E.cover.watch > 0;
    this.board(f.c);
    if (seen) {
      this.on.report = REPORT;
      E.notify('Somebody saw you get in. They are telling the wardens.');
    }
  }
  // A truck that was reported is stopped, and the first warden to reach it opens the doors.
  search(dt) {
    const r = this.on,
      E = this.E;
    if (r.report === undefined || r.found) return;
    const C = E.cover;
    if (!this.searched) {
      if ((r.report -= dt) > 0) return;
      this.searched = true;
      this.since = 0;
      r.c.held = true;
      E.notify('The truck is stopping. Get out before they search it!');
      C.expose('Hiding in a truck');
      return;
    }
    if (!C.story || !C.cover.exposed || (this.since += dt) > GIVEUP) {
      this.searched = false;
      r.report = undefined;
      r.c.held = false;
      E.notify('They have let the truck go.');
      return;
    }
    const [x, z] = fromCar(r.c, 0, r.D.door + 0.6);
    if (C.wardens.some((w) => w.state === 'hunt' && !w.dead && Math.hypot(w.x - x, w.z - z) < SEARCH)) {
      r.found = true;
      r.c.wait = 0;
      this.swing(r.c, 1);
      E.sound('carOpen');
      E.notify('They have opened the doors!');
    }
  }
  // The player walks about in the bed. forward and strafe are what the keys ask for.
  walk(forward, strafe, dt) {
    const r = this.on,
      pl = this.E.player;
    if (r.t < CLIMB || r.low || r.paid === 'taxi') {
      pl.pace = 0;
      return;
    }
    const a = pl.yaw - r.c.yaw,
      co = Math.cos(a),
      si = Math.sin(a),
      l = Math.max(1, Math.hypot(forward, strafe)),
      k = (STEP * dt) / l;
    [r.u, r.v] = inBed(r.D, r.u + (strafe * co - forward * si) * k, r.v + (-strafe * si - forward * co) * k);
  }
  // After the traffic has moved: takes the player along. Returns whether the camera has to follow.
  carry(dt) {
    const r = this.on,
      E = this.E,
      pl = E.player,
      eyes = r?.eye ?? (r?.low ? LYING : EYE);
    this.eyes += (eyes - this.eyes) * Math.min(1, dt * 7);
    this.pry(dt);
    this.doors(dt);
    if (!r) {
      this.eyes = EYE;
      return false;
    }
    if (!E.life.cars.includes(r.c)) {
      this.drop();
      return true;
    } // blown up, or gone
    const c = r.c,
      tilt = (c.slope || 0) + c.pitch;
    r.t += dt;
    const k = Math.min(1, r.t / CLIMB),
      s = k * k * (3 - 2 * k),
      u = r.from[0] + (r.u - r.from[0]) * s,
      v = r.from[1] + (r.v - r.from[1]) * s,
      [x, z] = fromCar(c, u, v);
    const y = r.from[2] + (r.D.floor - r.from[2]) * s + Math.sin(Math.PI * k) * 0.35 - Math.sin(tilt) * v * s;
    Object.assign(pl, { x, z, y: (c.y || 0) + y, vy: 0, grounded: true, yaw: pl.yaw + angle(c.yaw - r.yaw) });
    r.yaw = c.yaw;
    if (!(r.low || r.D.door) || E.cover.watch || r.found) this.trail = null;
    else this.trail ||= { x, y: c.y || 0, z };
    this.search(dt);
    this.render();
    return true;
  }
  // Off the side, towards the pavement if there is room, with some of the car's speed.
  leave() {
    const r = this.on;
    if (!r || (r.paid && this.E.transit.press())) return;
    const E = this.E,
      pl = E.player,
      c = r.c,
      y = c.y || 0,
      h = pl.y,
      free = ([x, z]) => !E.blocked(x, y + 0.1, z, 0.3) && !E.life.hit(x, z, 0.35, y);
    const side = c.W / 2 + 0.65,
      spots = (
        r.D.door
          ? [
              [0, c.L / 2 + 0.75],
              [0.9, c.L / 2 + 1.1],
              [side, r.v],
              [-side, r.v],
            ]
          : [
              [side, r.v],
              [-side, r.v],
              [0, c.L / 2 + 0.7],
            ]
      ).map(([u, v]) => fromCar(c, u, v)),
      at = spots.find(free) || spots[0],
      k = Math.min(JUMP, c.v) * 0.7;
    if (r.D.door) {
      c.wait = 0.9;
      this.swing(c, 1);
      E.sound('carOpen');
    }
    this.drop();
    Object.assign(pl, {
      x: at[0],
      z: at[1],
      y: Math.max(h, E.groundAt(at[0], at[1], y + 1) + 0.01),
      vy: r.paid ? 0 : 2.2,
      grounded: false,
      kx: -Math.sin(c.yaw) * k,
      kz: -Math.cos(c.yaw) * k,
    });
    E.pursuit.spared = 0.8;
    E.sound('step');
  }
  // Ends the ride where the player is, without moving them.
  drop() {
    this.force = null;
    if (!this.on) return;
    Object.assign(this.on.c, { held: false, stuck: 0 });
    if (this.on.c.want && !(this.on.c.wait > 0)) this.swing(this.on.c, 0);
    this.searched = false;
    this.on = this.trail = null;
    this.eyes = EYE;
    this.shown = '';
    $('rideHud').classList.add('hidden');
    document.body.classList.remove('riding');
    this.E.transit?.gone();
  }
  // Whether the side of the bed hides the player from eyes at this place.
  hidden(x, y, z) {
    if (this.E.flight?.on || this.E.giant?.on) return true;
    if (this.E.hide?.on) return !this.E.hide.seen;
    const r = this.on;
    if (r?.paid) return !this.E.chased();
    if (r?.D.door) return !intoHold(r.D, ...toCar(r.c, x, z), r.c.door || 0);
    if (!r?.low) return false;
    const pl = this.E.player;
    return !overSide(r.D, y - (r.c.y || 0), Math.hypot(x - pl.x, z - pl.z));
  }
  render() {
    const r = this.on;
    if (!r) return;
    if (r.paid) {
      this.E.transit.show();
      return;
    }
    const v = Math.round(this.speed * 3.6),
      H = r.D.door,
      way = H ? HEADING[((Math.round(r.c.yaw / (Math.PI / 4)) % 8) + 8) % 8] : '',
      area = H && this.E.chunkAt(r.c.x, r.c.z)?.l.theme?.name,
      key = [v, r.low, r.peek, way, area, this.searched].join('|');
    if (key === this.shown) return;
    this.shown = key;
    $('rideSpeed').textContent = v;
    $('rideWhat').textContent = H
      ? this.searched
        ? '· Stopped by wardens'
        : v < 2
          ? '· Waiting' + (area ? ' in ' + area : '')
          : '· Heading ' + way + (area ? ' through ' + area : '')
      : r.low
        ? '· Out of sight'
        : '· In plain view';
    $('rideDuck').textContent = H
      ? r.peek
        ? 'C · Shut the doors'
        : 'C · Peek out'
      : r.low
        ? 'C · Stand up'
        : 'C · Lie down';
  }
}
