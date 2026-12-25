// The Titan Bulwark: a suit of armour more than four metres tall, which the player calls from the sky, climbs into and wears.
// Pure and tested in tests/: glide(), thrust(), noticed(), Armour. Titan connects them to the running game through E; what the suit looks like is in bulwark.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { inShaft } from '../world/ground.js';
import { Bulwark, EYE, TALL } from './bulwark.js';

export const TITAN = {
  walk: 4.2,
  run: 11, // metres a second
  wide: 1.2, // half its width
  over: 0.95, // what is lower than this it steps over
  reach: 3.3, // metres in front of the eyes where a fist lands
  fist: 1.35, // metres around the fist that give way
  shock: 6, // metres around it that feel both fists come down
  leap: 8.5, // metres a second at the start of a jump
  fuel: 0.9, // seconds the jets push while Space is held
  armour: 300,
  rest: 6, // seconds without harm before the plates mend, and how much they mend a second
  mend: 14,
  wait: 45, // seconds until a broken one is ready again
};
export const ENOUGH = 60; // by itself the suit never makes them more suspicious than this
const NEAR = 3.4, // metres from which one can climb in
  DROP = 2.2, // seconds it falls from the sky
  HIGH = 80,
  BOARD = 0.9,
  OUT = 0.45,
  BLOW = 0.62, // seconds a blow takes, and when it lands
  LANDS = 0.42,
  FAR = 70, // metres after which an empty suit goes home
  GRAVITY = 17.5,
  // Whoever sits inside does nothing odd that anybody could see.
  INSIDE = new Set(['run', 'jump', 'climb', 'tool', 'known', 'close', 'wanted', 'alike', 'ride', 'home', 'closed']),
  SAID = [
    'Good morning, tall neighbour! We are all exactly this size here.',
    'What a sensible coat.',
    'My cousin has hands like that. It is very common among humans.',
    'Are you the new bus? I have the correct change.',
    'I shall not stare. I am only looking for a long time.',
    'You must drink a lot of milk. We all do. Milk.',
    'Is it Thursday already? The large ones come on Thursdays.',
    'Please mind the pigeons. They have only just calmed down.',
  ];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (k) => k * k * (3 - 2 * k),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// So much weight takes a moment to get going, and another to stop.
export function glide(v, want, grounded, dt) {
  const d = want - v,
    a = (grounded ? (Math.abs(want) < Math.abs(v) ? 17 : 12) : 5) * dt;
  return Math.abs(d) <= a ? want : v + Math.sign(d) * a;
}
// Rising and falling. s: {vy, fuel}; held: whether the jets are asked for. Returns the same two a moment later.
export function thrust({ vy, fuel }, held, dt) {
  const on = held && fuel > 0,
    t = on ? Math.min(dt, fuel) : 0;
  return { vy: vy - GRAVITY * (dt - t * 0.8), fuel: fuel - t };
}
// Which offences are left when the player is in the suit. Nobody sees who is inside, but it is a very large thing to see.
export const noticed = (off, value) => [...off.filter((o) => !INSIDE.has(o)), ...(value < ENOUGH ? ['suit'] : [])];
export class Armour {
  constructor() {
    this.fill();
  }
  fill() {
    this.value = TITAN.armour;
    this.quiet = 0;
  }
  // Returns true when this is what breaks it.
  hurt(n) {
    if (this.value <= 0 || !(n > 0)) return false;
    this.value = Math.max(0, this.value - n);
    this.quiet = TITAN.rest;
    return this.value === 0;
  }
  tick(dt) {
    if (this.value <= 0) return;
    if (this.quiet > 0) this.quiet -= dt;
    else this.value = Math.min(TITAN.armour, this.value + TITAN.mend * dt);
  }
  // Out of a hundred, as the display shows it.
  get share() {
    return (this.value / TITAN.armour) * 100;
  }
}

export class Titan {
  constructor(E) {
    this.E = E;
    this.body = new Bulwark(E);
    this.plates = new Armour();
    this.state = 'away'; // away, fall, empty, worn, rise, broken
    this.on = null; // board, in, out
    this.s = { x: 0, y: 0, z: 0, yaw: 0 };
    this.v = { x: 0, z: 0 };
    this.t = 0;
    this.cool = 0;
    this.fuel = TITAN.fuel;
    this.side = 1;
    this.blow = 0;
    this.outside = false;
    this.speech = 14;
    this.used = false;
    this.from = V();
    this.to = V();
    this.spared = 0;
  }
  get here() {
    return this.state !== 'away';
  }
  // ---------- Calling it ----------
  // Whether it can stand there with nothing over its head.
  room(x, y, z, sky = true) {
    const E = this.E;
    return (
      !E.solid(x, y + TITAN.over, z, TITAN.wide, TALL - TITAN.over) &&
      !inShaft(x, z) &&
      !(sky && (E.roofed(x, z) || E.solid(x, y + TALL, z, TITAN.wide, 45)))
    );
  }
  place() {
    const E = this.E,
      p = E.player;
    let second = null;
    for (const d of [5, 6.5, 4, 8.5])
      for (const a of [0, 0.4, -0.4, 0.9, -0.9, 1.5, -1.5, 2.3, -2.3, Math.PI]) {
        const x = p.x - Math.sin(p.yaw + a) * d,
          z = p.z - Math.cos(p.yaw + a) * d,
          y = E.floorAt(x, z, p.y + 1, p.y + 1);
        if (Math.abs(y - p.y) >= 1.6 || !this.room(x, y, z) || E.life.hit(x, z, 1.4, y)) continue;
        // Best where nothing is in between, not even a low wall.
        if (E.clear(p.x, p.y + 0.4, p.z, x, y + 0.4, z)) return { x, y, z };
        second ||= { x, y, z };
      }
    return second;
  }
  refuse() {
    const E = this.E;
    if (this.rest > 0) return 'Your suit is being beaten back into shape · ' + Math.ceil(this.rest) + ' s';
    if (E.fold.on) return 'There is no open sky at the moment';
    if (!E.onFoot() || E.vigor.busy || E.vault.on) return 'Your suit comes to people who stand on their own feet';
    if (E.player.y < -1 || E.basement.inside() || E.insideBuilding()) return 'Your suit needs open sky';
    return null;
  }
  call() {
    const E = this.E,
      p = E.player;
    if (this.on || this.state === 'fall') return;
    if (this.state === 'empty' && Math.hypot(this.s.x - p.x, this.s.z - p.z) < 14) {
      E.notify('Your suit is right here');
      return;
    }
    const no = this.refuse();
    if (no) {
      E.notify(no);
      return;
    }
    const at = this.place();
    if (!at) {
      E.notify('There is no room for your suit here');
      return;
    }
    Object.assign(this.s, at, { yaw: Math.atan2(p.x - at.x, p.z - at.z) });
    this.plates.fill();
    this.body.load();
    this.body.rest(1);
    this.state = 'fall';
    this.t = 0;
    E.flight.zap(420, 90, DROP, 0.05, 'sawtooth');
    // Which way to look, if it is not in front.
    const a = angle(Math.atan2(p.x - at.x, p.z - at.z) - p.yaw),
      where =
        Math.abs(a) < 0.7
          ? ''
          : Math.abs(a) > 2.2
            ? ' It lands behind you.'
            : ' It lands on your ' + (a > 0 ? 'left.' : 'right.');
    E.notify('Your suit is on its way. Look up.' + where);
  }
  // ---------- In and out ----------
  near() {
    const p = this.E.player;
    return (
      this.state === 'empty' &&
      !this.on &&
      this.E.onFoot() &&
      Math.abs(p.y - this.s.y) < 1.6 &&
      Math.hypot(p.x - this.s.x, p.z - this.s.z) < NEAR
    );
  }
  hint() {
    return this.near() ? 'E · Climb into your suit' : null;
  }
  interact() {
    if (!this.near()) return false;
    const E = this.E,
      p = E.player;
    E.phone.open(false);
    E.fire.drop();
    E.cover.closeQuestion();
    E.selectTool(1);
    E.vigor.drop();
    // Seen climbing in, the suit is no secret any more.
    E.cover.event('board', p.x, p.z);
    this.from.copy(E.camera.position);
    Object.assign(p, { x: this.s.x, y: this.s.y, z: this.s.z, vy: 0, mx: 0, mz: 0, kx: 0, kz: 0, grounded: true });
    this.v.x = this.v.z = 0;
    this.fuel = TITAN.fuel;
    this.blow = this.cool = 0;
    this.slam = false;
    this.state = 'worn';
    this.on = 'board';
    this.t = 0;
    this.used = true;
    document.body.classList.add('titan');
    E.sound('climb');
    E.flight.zap(60, 170, 0.9, 0.06, 'sawtooth');
    E.notify(
      E.thumbs()
        ? 'Act strikes · Jump leaps, hold it to rise · Act in the air brings both fists down'
        : 'Click strikes · Space leaps, hold it to rise · Click in the air brings both fists down · E gets out',
    );
    return true;
  }
  // Somewhere beside it where a person fits.
  beside() {
    const E = this.E,
      s = this.s;
    for (const d of [1.9, 2.4, 3, 4])
      for (let i = 0; i < 12; i++) {
        const a = s.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * 0.52,
          x = s.x + Math.sin(a) * d,
          z = s.z + Math.cos(a) * d,
          y = E.floorAt(x, z, s.y + 0.6, s.y + 0.6);
        if (Math.abs(y - s.y) < 1.3 && !E.solid(x, y + 0.03, z) && !E.life.hit(x, z, 0.4, y))
          return { x, y: y + 0.03, z };
      }
    return null;
  }
  leave() {
    if (this.on !== 'in') return;
    const E = this.E,
      at = E.player.grounded && this.beside();
    if (!at) {
      E.notify(E.player.grounded ? 'There is no room to climb out here' : 'Not in the air');
      return;
    }
    E.cover.event('board', this.s.x, this.s.z);
    this.exit = at;
    this.from.copy(E.camera.position);
    this.to.set(at.x, at.y + E.EYE, at.z);
    this.on = 'out';
    this.t = 0;
    E.keys.clear();
    E.flight.zap(150, 60, 0.7, 0.05, 'sawtooth');
  }
  // At once, and the player stays where they are: whoever calls this takes care of them.
  drop(state = 'away') {
    if (this.on) {
      this.on = null;
      document.body.classList.remove('titan');
      this.E.keys.clear();
      Object.assign(this.E.player, { mx: 0, mz: 0, kx: 0, kz: 0, vy: 0 });
      this.E.pursuit.render();
    }
    this.state = state;
    this.t = 0;
    this.slam = false;
  }
  // ---------- Harm ----------
  // From Pursuit.hurt(), instead of the player's health.
  take(n, why, from) {
    const E = this.E;
    if (why === 'fall') return;
    if (from) E.hud?.struck(...from);
    E.sound('clank', 0.8);
    if (!this.plates.hurt(n)) return;
    // It gives way, and lets go of whoever is inside.
    const at = this.beside();
    E.weapons.flash(V(this.s.x, this.s.y + 2.6, this.s.z), 0xffb25a, 2.6, 0.4);
    E.puff(this.s.x, this.s.y + 2, this.s.z, 3, 10);
    E.flight.zap(200, 30, 1.6, 0.14, 'sawtooth');
    E.jolt(0.7);
    this.rest = TITAN.wait;
    this.drop('broken');
    if (at) Object.assign(E.player, at);
    E.notify('Your suit is broken. Another one takes ' + TITAN.wait + ' seconds');
  }
  // ---------- Blows ----------
  strike() {
    const E = this.E;
    if (this.on !== 'in' || this.cool > 0 || this.slam) return;
    if (!E.player.grounded) {
      this.slam = true;
      E.player.vy = Math.min(E.player.vy, -6);
      E.sound('whoosh', 1.6);
      return;
    }
    this.side = -this.side;
    this.blow = BLOW;
    this.cool = BLOW * 0.92;
    this.landed = false;
    E.sound('whoosh', 1.4);
    E.flight.zap(95, 190, 0.22, 0.035, 'sawtooth');
  }
  // Where the fist ends up: from the player's own eyes, whatever the camera shows.
  mark() {
    const p = this.E.player,
      a = clamp(p.pitch, -0.95, 0.6),
      d = TITAN.reach * Math.cos(a);
    return V(
      p.x - Math.sin(p.yaw) * d,
      Math.max(p.y + 1.45, p.y + EYE - 0.7 + Math.sin(a) * TITAN.reach),
      p.z - Math.cos(p.yaw) * d,
    );
  }
  hit() {
    const E = this.E,
      p = E.player,
      q = this.mark(),
      ux = -Math.sin(p.yaw),
      uz = -Math.cos(p.yaw),
      n = this.fell(q.x, q.z, 1.7, p),
      car = this.cars(q.x, q.z, 1.1, (c) => this.shove(c, ux, uz, 13)),
      cut = E.weapons.wreck(q, TITAN.fist);
    if (cut) {
      E.puff(q.x, q.y, q.z, 1.6, 7);
      E.sound('collapse', 0.6);
      E.cover.event('destroy', q.x, q.z);
      E.life.scare(q.x, q.z, 22);
    }
    if (n || car || cut) {
      E.sound('punch', 1.8);
      E.jolt(0.35);
      E.hud?.hit(false);
    }
  }
  // Knocks out everybody around a place. Soldiers know when to duck, and nobody can harm a child: Life.down() sees to that.
  fell(x, z, r, by) {
    const E = this.E;
    let n = 0;
    for (const o of E.life.people.slice()) {
      if (o.soldier || o.state === 'down' || o.dead || Math.hypot(o.x - x, o.z - z) > r) continue;
      if (o.y < E.player.y - 1.6 || o.y > E.player.y + 4) continue;
      const warden = o.warden;
      if (!E.life.down(o, by.x, by.z, 3)) continue;
      n++;
      E.weapons.felled(o);
      E.cover.event('attack', o.x, o.z);
      if (warden) E.pursuit.provoke();
    }
    if (n) E.life.scare(x, z, 16);
    return n;
  }
  // Every car whose body comes within r of a place, driving or parked.
  cars(x, z, r, f) {
    const E = this.E,
      y = E.player.y,
      inside = (c) => {
        const s = Math.sin(c.yaw),
          q = Math.cos(c.yaw),
          dx = x - c.x,
          dz = z - c.z;
        return Math.abs(dx * q - dz * s) < c.W / 2 + r && Math.abs(dx * s + dz * q) < c.L / 2 + r;
      };
    let n = 0;
    for (const c of E.life.cars.slice())
      if (Math.abs((c.y || 0) - y) < 3 && inside(c)) {
        f(c);
        n++;
      }
    if (E.physics.ready)
      for (const q of E.physics.parked(x, z, y))
        if (inside(q)) {
          const c = E.physics.loosen(q.p);
          if (c) {
            f(c);
            n++;
          }
        }
    return n;
  }
  shove(c, ux, uz, v) {
    const E = this.E;
    if (c.type === 'tank') {
      if (this.spared > 0) return;
      this.spared = 0.4;
      if (c.armor > 1) {
        c.armor--;
        E.sound('clank', 1.4);
        E.notify('The tank is hit. Once more!');
      } else E.weapons.detonate(V(c.x, (c.y || 0) + 1, c.z), 2.4, 'Tank crushed');
      return;
    }
    E.bodywork.dent(c, c.x - ux * 0.9, c.z - uz * 0.9, v + 3);
    E.cover.event('crash', c.x, c.z);
    if (!E.physics.ready) return;
    const b = E.physics.release(c).body,
      k = Math.min(1, 1500 / b.mass()) ** 0.6;
    b.setLinvel({ x: ux * v * k, y: 3.6 * k, z: uz * v * k }, true);
    b.setAngvel({ x: uz * 1.4 * k, y: this.side * 1.1 * k, z: -ux * 1.4 * k }, true);
  }
  // Both fists on the ground.
  quake() {
    const E = this.E,
      p = E.player,
      q = V(p.x, p.y + 0.4, p.z),
      a = V(p.x - Math.sin(p.yaw) * 2, p.y + 1.7, p.z - Math.cos(p.yaw) * 2);
    this.slam = false;
    this.cool = 0.7;
    this.stoop = 1;
    E.jolt(0.95);
    E.flight.zap(70, 24, 1, 0.3, 'sine');
    E.sound('collapse', 0.8);
    E.ring(V(p.x, p.y + 0.05, p.z));
    for (let i = 0; i < 9; i++) E.puff(p.x + Math.cos(i * 0.7) * 2.6, p.y + 0.3, p.z + Math.sin(i * 0.7) * 2.6, 1.8, 2);
    this.fell(p.x, p.z, TITAN.shock, p);
    this.cars(p.x, p.z, TITAN.shock - 2, (c) => {
      const l = Math.hypot(c.x - p.x, c.z - p.z) || 1;
      this.shove(c, (c.x - p.x) / l, (c.z - p.z) / l, 9);
    });
    E.physics.blast(q, 2.2);
    E.scars.blast(a, 1.6);
    if (E.weapons.wreck(a, 1.6)) E.cover.event('destroy', p.x, p.z);
    E.life.scare(p.x, p.z, 26);
  }
  // ---------- Walking: from move(), instead of the player's own legs ----------
  move(dt, ahead, side) {
    if (this.on !== 'in') return;
    const E = this.E,
      p = E.player,
      v = this.v,
      l = Math.max(1, Math.hypot(ahead, side)),
      fast = E.keys.has('ShiftLeft') || E.keys.has('ShiftRight') || (E.thumbs() && l >= 0.97 && ahead > 0.9),
      top = (this.blow > 0 || this.stoop > 0.3 ? 0.35 : 1) * (fast ? TITAN.run : TITAN.walk),
      s = Math.sin(p.yaw),
      c = Math.cos(p.yaw);
    v.x = glide(v.x, ((side * c - ahead * s) * top) / l, p.grounded, dt);
    v.z = glide(v.z, ((-side * s - ahead * c) * top) / l, p.grounded, dt);
    const pace = Math.hypot(v.x, v.z),
      step = (dx, dz) => {
        const x = p.x + dx,
          z = p.z + dz;
        // What is quick enough sends cars out of its way; otherwise they stop it, but never hold it.
        if (this.touches(x, z) && !(this.touches(p.x, p.z) && !this.closer(x, z))) {
          if (pace < 6) return false;
          this.cars(x, z, TITAN.wide - 0.15, (o) => this.shove(o, v.x / pace, v.z / pace, pace * 0.9));
        }
        if (!this.room(x, p.y, z, false) && this.room(p.x, p.y, p.z, false)) return false;
        p.x = x;
        p.z = z;
        return true;
      };
    if (!step(v.x * dt, 0)) v.x = 0;
    if (!step(0, v.z * dt)) v.z = 0;
    const old = p.y,
      n = p.grounded ? { vy: -GRAVITY * dt, fuel: TITAN.fuel } : thrust({ vy: p.vy, fuel: this.fuel }, this.jets(), dt);
    p.vy = this.slam ? n.vy - 26 * dt : n.vy;
    this.fuel = n.fuel;
    let y = old + p.vy * dt;
    if (p.vy > 0 && E.solid(p.x, y + 1.2, p.z, TITAN.wide - 0.1, TALL - 1.2)) {
      y = old;
      p.vy = 0;
    }
    const up = p.grounded ? TITAN.over - 0.3 : 0,
      f = E.floorAt(p.x, p.z, y + up, old + up);
    if (p.vy <= 0 && y <= f + (p.grounded ? 0.3 : 0)) {
      if (!p.grounded) this.land(-p.vy);
      // It takes kerbs and stairs in its stride instead of jumping up them.
      y = f > old ? Math.min(f, old + Math.max(1.2, pace * 1.3) * dt) : Math.max(f, old - 6 * dt);
      p.grounded = true;
      p.vy = 0;
    } else p.grounded = false;
    p.y = y;
    p.pace = Math.hypot(v.x, v.z);
  }
  jets() {
    return !this.slam && this.E.keys.has('Space') && this.fuel > 0;
  }
  touches(x, z) {
    return this.E.life.hit(x, z, TITAN.wide - 0.15, this.E.player.y);
  }
  closer(x, z) {
    const c = this.touches(x, z),
      p = this.E.player;
    return !!c && Math.hypot(x - c.x, z - c.z) < Math.hypot(p.x - c.x, p.z - c.z);
  }
  leap() {
    const p = this.E.player;
    if (this.on !== 'in' || !p.grounded || this.stoop > 0.4) return;
    p.vy = TITAN.leap;
    p.grounded = false;
    this.E.flight.zap(80, 320, 0.7, 0.07, 'sawtooth');
    this.E.puff(p.x, p.y + 0.2, p.z, 1.6, 5);
  }
  land(v) {
    const E = this.E,
      p = E.player;
    if (this.slam) {
      this.quake();
      return;
    }
    const k = clamp(v / 14);
    this.stoop = Math.max(this.stoop || 0, k * 0.8);
    E.flight.zap(72, 30, 0.5, 0.1 + 0.14 * k, 'sine');
    E.jolt(0.2 + 0.35 * k);
    E.puff(p.x, p.y + 0.2, p.z, 1.2 + k, 4);
  }
  // A foot comes down.
  tread(k) {
    const E = this.E;
    E.flight.zap(66, 30, 0.28, 0.05 + 0.07 * k, 'sine');
    E.sound('step', 1.1 + 0.6 * k);
    E.jolt(0.05 + 0.1 * k);
  }
  // Nobody is trodden on: people make way for it, as for a siren.
  clear(dt) {
    const E = this.E,
      s = this.s,
      r = TITAN.wide + 0.65,
      v = (this.on ? this.E.player.pace : 0) + 4;
    for (const o of E.life.people) {
      const x = o.x - s.x,
        z = o.z - s.z;
      if (Math.abs(x) > r || Math.abs(z) > r || Math.abs(o.y - s.y) > 1.3) continue;
      if (o.state === 'down' || o.spot || o.still) continue;
      const d = Math.hypot(x, z) || 0.01;
      if (d > r) continue;
      const m = Math.min(r - d, v * dt),
        a = o.x + (x / d) * m,
        b = o.z + (z / d) * m;
      if (E.blocked(a, o.y + 0.02, b, 0.24)) continue;
      o.x = a;
      o.z = b;
    }
  }
  // Whether an empty one is in the way of the player's own feet. Whoever is in it already can always get out.
  bars(x, z) {
    const s = this.s,
      p = this.E.player,
      d = Math.hypot(x - s.x, z - s.z);
    return (
      (this.state === 'empty' || this.state === 'broken') &&
      Math.abs(p.y - s.y) < 3 &&
      d < 1.15 &&
      d < Math.hypot(p.x - s.x, p.z - s.z)
    );
  }
  // A car that drives into it comes off worse. From Pursuit.struck().
  rammed(c) {
    if (Math.abs(c.v) < 5 || this.spared > 0) return;
    const s = Math.sin(c.yaw) * -Math.sign(c.v),
      q = Math.cos(c.yaw) * -Math.sign(c.v),
      n = Math.abs(c.v);
    this.spared = 1;
    this.shove(c, -s, -q, Math.min(6, n * 0.4));
    this.E.sound('punch', 1.6);
    this.E.jolt(0.4);
    this.take(n, 'car', [c.x, c.z]);
  }
  // ---------- Every frame, before the camera ----------
  update(dt) {
    const E = this.E,
      p = E.player,
      s = this.s;
    if (this.rest > 0) this.rest -= dt;
    this.spared -= dt;
    if (!this.here) return;
    this.t += dt;
    const far = Math.hypot(s.x - p.x, s.z - p.z);
    let lift = 0;
    if (this.state === 'fall') {
      const k = clamp(this.t / DROP);
      lift = HIGH * (1 - k) ** 2;
      if (k >= 1 && this.body.ready) {
        this.state = 'empty';
        this.t = 0;
        E.flight.zap(64, 24, 0.9, 0.3, 'sine');
        E.sound('collapse', 0.4);
        E.jolt(0.55);
        E.ring(V(s.x, s.y + 0.05, s.z));
        for (let i = 0; i < 6; i++) E.puff(s.x + Math.cos(i) * 1.6, s.y + 0.3, s.z + Math.sin(i) * 1.6, 1.8, 2);
      }
    } else if (this.state === 'rise') {
      lift = HIGH * clamp(this.t / DROP) ** 2;
      if (this.t > DROP) this.state = 'away';
    } else if (this.state === 'empty' && far > FAR) {
      this.state = 'rise';
      this.t = 0;
    } else if (this.state === 'broken' && (far > FAR || (this.t > TITAN.wait && far > 12))) {
      this.state = 'rise';
      this.t = 0;
    }
    if (this.on) this.inside(dt);
    else {
      this.v.x = this.v.z = 0;
      this.stoop = 0;
    }
    this.clear(dt);
    this.body.update(dt, {
      x: s.x,
      y: s.y + lift,
      z: s.z,
      yaw: s.yaw,
      vx: this.v.x,
      vz: this.v.z,
      grounded: this.on ? p.grounded : lift < 0.1,
      kneel: this.on === 'in' || this.on === 'board' ? 0 : this.state === 'broken' ? 1.25 : 1,
      look: this.on ? angle(p.yaw + Math.PI - s.yaw) : 0,
      pitch: this.on ? p.pitch : this.state === 'broken' ? -0.5 : -0.12,
      stoop: this.stoop || 0,
      blow: this.blow > 0 ? 1 - this.blow / BLOW : 0,
      side: this.side,
      slam: this.slam,
      jets: lift > 0.1 || (this.on && !p.grounded && this.jets()),
      own: !!this.on && !this.outside && this.on === 'in' && !E.photosOn(),
      hidden: !!this.on && this.on !== 'in' && !this.outside,
      calm: !!E.weapons.calm,
      tread: this.on ? (k) => this.tread(k) : null,
    });
  }
  inside(dt) {
    const E = this.E,
      p = E.player,
      s = this.s;
    if (this.on === 'board' && this.t > BOARD) {
      this.on = 'in';
      this.t = 0;
    } else if (this.on === 'out' && this.t > OUT) {
      const at = this.exit;
      this.drop('empty');
      Object.assign(p, at, { grounded: true });
      return;
    }
    this.plates.tick(dt);
    this.cool = Math.max(0, this.cool - dt);
    this.stoop = Math.max(0, (this.stoop || 0) - dt * 2.4);
    if (this.blow > 0) {
      this.blow = Math.max(0, this.blow - dt);
      if (!this.landed && 1 - this.blow / BLOW >= LANDS) {
        this.landed = true;
        this.hit();
      }
    }
    s.x = p.x;
    s.y = p.y;
    s.z = p.z;
    // The hull follows the eyes a little later: that is where one feels the weight.
    s.yaw += angle(p.yaw + Math.PI - s.yaw) * (1 - Math.exp(-dt * (this.blow > 0 ? 14 : 7.5)));
    if ((this.speech -= dt) <= 0) this.chat();
    // Out of its depth, or taken along by something that is not made for it.
    if (p.y < -30) this.drop('away');
  }
  // What the neighbours make of it.
  chat() {
    const E = this.E,
      p = E.player;
    this.speech = 5;
    if (E.atWar || E.chased() || E.pursuit.feud > 0 || E.talking()) return;
    const o = E.life.people.find(
      (o) =>
        !o.warden &&
        !o.soldier &&
        !o.kid &&
        !(o.fear > 0) &&
        (o.state === 'walk' || o.state === 'act') &&
        o.act !== 'sleep' &&
        Math.hypot(o.x - p.x, o.z - p.z) < 11 &&
        E.life.inView(o),
    );
    if (!o) return;
    this.speech = 26 + Math.random() * 20;
    this.line = ((this.line ?? Math.floor(Math.random() * SAID.length)) + 1) % SAID.length;
    E.caption({ name: o.name, what: 'Looking up', line: SAID[this.line] }, 5);
  }
  // ---------- The eyes ----------
  view() {
    if (this.on === 'in') this.outside = !this.outside;
  }
  camera(dt) {
    const E = this.E,
      p = E.player,
      C = E.camera,
      B = this.body,
      calm = E.weapons.calm,
      eye = V(p.x - Math.sin(p.yaw) * 0.15, p.y + EYE + (calm ? 0 : B.bob), p.z - Math.cos(p.yaw) * 0.15);
    C.rotation.set(p.pitch, p.yaw, calm ? 0 : B.sway * 0.35, 'YXZ');
    if (this.on === 'board') C.position.lerpVectors(this.from, eye, smooth(clamp(this.t / BOARD)));
    else if (this.on === 'out') C.position.lerpVectors(this.from, this.to, smooth(clamp(this.t / OUT)));
    else if (this.outside) {
      // Over the shoulder, but never on the far side of a wall.
      const d = V(0, 0, -1).applyEuler(C.rotation),
        at = V();
      let r = 7.5;
      for (; r > 1.5; r -= 0.5) {
        at.copy(eye).addScaledVector(d, -r);
        at.x += Math.cos(p.yaw) * 0.22 * r;
        at.z -= Math.sin(p.yaw) * 0.22 * r;
        at.y = Math.max(p.y + 0.5, at.y + 0.3);
        if (E.clear(eye.x, eye.y, eye.z, at.x, at.y, at.z) && !E.blocked(at.x, at.y - 1.5, at.z, 0.15)) break;
      }
      this.back = Math.min(r, (this.back ?? r) + (r - (this.back ?? r)) * Math.min(1, dt * 5));
      C.position.lerpVectors(eye, at, this.back / r);
    } else C.position.copy(eye);
    C.updateMatrixWorld();
  }
  reset() {
    this.drop();
    this.rest = 0;
    this.used = false;
  }
}
