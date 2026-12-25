// What the player's body gives away: fear, tiredness, wounds, rain, other people in the way, and what the hands do when there is nothing to do.
// Pure: dread(), lame(), slip(), glance() and HABITS. Nerves collects them each frame in `mood`; Motion in gait.js and Outside show them, the eyes a little of it.
import * as THREE from '../vendor/three/three.module.min.js';
import { J } from '../people/poses.js';
import { FISTS } from './weapons.js';

const { sin, cos, min, max, hypot, abs, PI } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  ease = (k, dt) => 1 - Math.exp(-k * dt),
  smooth = (k) => ((k = clamp(k)), k * k * (3 - 2 * k));
// How afraid somebody is, 0 to 1. value: suspicion (0 to 100), exposed: they are after the player, d: metres to the nearest warden.
export const dread = ({ exposed = false, value = 0, d = Infinity }) => {
  const close = smooth((26 - d) / 22);
  return exposed ? 0.5 + 0.5 * close : clamp(max(smooth((value - 12) / 70) * 0.85, close * 0.5));
};
// How much they limp: not at all from here up (of 100), fully at 12.
export const SORE = 45;
export const lame = (health) => clamp((SORE - health) / (SORE - 12));
// Somebody close in front, as seen from the player (x to the left, z ahead): which shoulder goes back, and how far. Positive: the left one.
export const slip = (x, z) =>
  z < -0.25 || z > 1.7 || abs(x) > 0.95
    ? 0
    : (x < 0 ? -1 : 1) * smooth((0.95 - abs(x)) / 0.45) * smooth((1.7 - z) / 0.8) * smooth((z + 0.25) / 0.3);
// Looking over one shoulder and then the other, with pauses: -1 to 1.
export const glance = (t) => {
  const u = t / 1.9,
    i = Math.floor(u),
    n = (k) => {
      const h = sin(k * 12.9898 + 4.1) * 43758.5453,
        r = h - Math.floor(h);
      return r < 0.34 ? 0 : (k % 2 ? 1 : -1) * (0.45 + 0.55 * r);
    };
  return n(i - 1) + (n(i) - n(i - 1)) * smooth((u - i) / 0.2);
};
// Things done while standing about: how long, and the joints at a moment of it (k 0 to 1, t seconds).
export const HABITS = {
  watch: {
    long: 2.6,
    at: (k, t) => ({ LP: 0.82, LR: 0.1, LE: 1.72, LY: 0.95, nod: 0.42, look: 0.22 + 0.02 * sin(t * 2) }),
  },
  neck: {
    long: 2.8,
    at: (k, t) => ({ RP: 1.75, RR: 0.95, RE: 2.35, RY: 0.35, nod: 0.24, look: -0.12, side: 0.05 + 0.03 * sin(t * 5) }),
  },
  shoulders: {
    long: 2.4,
    at: (k) => {
      const u = sin(k * PI);
      return {
        lean: -0.1 * u,
        LP: -0.42 * u,
        RP: -0.42 * u,
        LR: 0.3 * u + 0.08,
        RR: 0.3 * u + 0.08,
        LE: 0.5,
        RE: 0.5,
        nod: -0.16 * u,
      };
    },
  },
  around: { long: 3.4, at: (k) => ({ look: 0.95 * sin(k * 2 * PI), twist: 0.2 * sin(k * 2 * PI) }) },
  hips: { long: 4.2, at: () => ({ LP: -0.12, LR: 0.62, LE: 1.62, LY: 0.75, RP: -0.12, RR: 0.62, RE: 1.62, RY: 0.75 }) },
};
const ORDER = ['watch', 'around', 'shoulders', 'hips', 'neck'];
export class Nerves {
  constructor(E) {
    this.E = E;
    // Everything from 0 to 1, slip and lurch from -1 to 1. Read by Motion.
    this.mood = { fear: 0, tired: 0, limp: 0, rain: 0, slip: 0, trip: 0, lurch: 0, plunge: 0, glance: 0, lungs: 0 };
    this.habit = null;
    this.still = 0;
    this.next = 7;
    this.turn = 0;
    this.rest = 0;
    this.t = 0;
    this.wall = null;
    this.look = 0;
    this.o = new THREE.Vector3();
    this.d = new THREE.Vector3();
  }
  // Something throws them off their feet a little. x, z: which way, in the world.
  jolt(k, x = 0, z = 0) {
    const m = this.mood,
      y = this.E.player.yaw,
      l = hypot(x, z) || 1;
    if (k < m.trip) return;
    m.trip = min(1, k);
    // to the left of the body, and ahead of it; the body looks away from the camera
    m.lurch = (-x * cos(y) + z * sin(y)) / l;
    m.plunge = x || z ? (-x * sin(y) - z * cos(y)) / l : 1;
    this.habit = null;
  }
  // Hurt by something at x, z.
  hit(n, from) {
    const pl = this.E.player;
    if (from) this.jolt(0.35 + n / 40, pl.x - from[0], pl.z - from[1]);
    else this.jolt(0.35 + n / 40);
  }
  // Running into a wall at v metres per second: both hands go up.
  brace(v, x, z) {
    if (this.braced > 0 || !this.E.onFoot()) return;
    this.braced = 0.9;
    this.jolt(min(0.5, v * 0.05), -x, -z);
    const pl = this.E.player;
    if (this.E.toolNow() === FISTS) this.E.weapons.reach({ x: pl.x + x * 0.5, y: pl.y + 1.35, z: pl.z + z * 0.5 }, 0.6);
    this.E.sound('step', 1.4);
  }
  update(dt) {
    const E = this.E,
      m = this.mood,
      pl = E.player,
      C = E.cover,
      foot = E.onFoot(),
      v = hypot(pl.mx || 0, pl.mz || 0),
      to = (k, goal, up, down = up) => (m[k] += (goal - m[k]) * ease(goal > m[k] ? up : down, dt));
    this.t += dt;
    let d = Infinity;
    if (C.story)
      for (const w of E.life.people)
        if (w.warden && w.state !== 'down' && !w.bribed)
          d = min(d, hypot(w.x - pl.x, w.z - pl.z) + abs(w.y - pl.y) * 2);
    const afraid = C.story ? dread({ exposed: C.cover.exposed, value: C.cover.value, d }) : 0;
    to('fear', afraid, 2.2, 0.45);
    to('limp', foot ? lame(E.pursuit.health.value) : 0, 3, 0.8);
    to('rain', foot && E.raining() && E.openAir() > 0.9 && pl.y > -1 ? 1 : 0, 1.2, 0.8);
    const spent = E.vigor.out ? 1 : clamp((0.55 - E.vigor.air) / 0.4);
    to('tired', foot && v < 0.4 ? spent : 0, 2.6, v < 0.4 ? 0.9 : 5);
    m.trip *= Math.pow(0.08, dt);
    if (m.trip < 0.01) m.trip = 0;
    this.braced = max(0, (this.braced || 0) - dt);
    // Breath: faster after a run and when afraid.
    const work = max(m.fear * 0.75, 1 - E.vigor.air),
      was = m.lungs;
    m.lungs += dt * (1.7 + 4.2 * work);
    this.work = work;
    m.glance = glance(this.t) * smooth((m.fear - 0.18) / 0.4);
    if (foot && work > 0.42 && Math.floor(was / (2 * PI)) !== Math.floor(m.lungs / (2 * PI))) E.sound('breath', work);
    // People in the way: a shoulder goes back, and whoever runs into somebody loses a step.
    let near = 0;
    this.rest -= dt;
    if (foot && pl.grounded && v > 0.8) {
      const s = pl.mx / v,
        c = pl.mz / v;
      for (const p of E.life.people) {
        const x = p.x - pl.x,
          z = p.z - pl.z;
        if (abs(x) > 1.8 || abs(z) > 1.8 || abs(p.y - pl.y) > 0.8 || p.state === 'down') continue;
        const k = slip(x * c - z * s, x * s + z * c);
        if (abs(k) > abs(near)) near = k;
        if (this.rest <= 0 && hypot(x, z) < 0.46 && x * s + z * c > 0) {
          this.rest = 1.6;
          this.jolt(v > 5 ? 0.75 : 0.3, -x + s, -z + c);
          E.sound('thud', 0.5);
        }
      }
    }
    to('slip', near, 11, 6);
    this.idle(dt, v, foot);
  }
  // Small habits, only for somebody who is safe, dry, rested, and has nothing in their hands.
  idle(dt, v, foot) {
    const E = this.E,
      m = this.mood,
      h = this.habit;
    const free =
      foot &&
      v < 0.2 &&
      E.player.grounded &&
      E.toolNow() === FISTS &&
      !E.weapons.swing &&
      !E.vigor.busy &&
      !E.phone?.on &&
      m.fear < 0.25 &&
      m.tired < 0.1 &&
      m.trip < 0.05;
    if (!free) {
      this.habit = null;
      this.still = 0;
      return;
    }
    if (h) {
      if ((h.t += dt) > HABITS[h.is].long) this.habit = null;
      return;
    }
    this.still += dt;
    if (this.still < this.next || this.calm) return;
    this.still = 0;
    this.next = 6 + 7 * abs(sin(this.t * 3.7));
    this.begin(ORDER[this.turn++ % ORDER.length]);
  }
  begin(is) {
    this.habit = { is, t: 0 };
  }
  // The joints a habit needs now, or nothing.
  pose(o) {
    const h = this.habit;
    if (!h) return;
    const H = HABITS[h.is];
    // The last moments belong to the arms going down again.
    if (h.t > H.long - 0.35) return;
    const v = H.at(h.t / H.long, h.t);
    for (const k in v) o[J[k]] = v[k];
  }
  // What the hands hold on to by themselves: knees, a wall close by. x, z, yaw: of the body. Fills out for the left and the right hand.
  hold(out, yaw, v, knees) {
    const E = this.E,
      m = this.mood,
      pl = E.player;
    out[0] = out[1] = null;
    if (m.tired > 0.12 && knees) {
      const k = smooth((m.tired - 0.12) / 0.5);
      for (const i of [0, 1]) out[i] = [...knees[i], k, 0.45];
      return out;
    }
    if (this.habit || !pl.grounded || E.phone?.on || (v > 3.2 && !(this.braced > 0.1))) return out;
    const s = sin(yaw),
      c = cos(yaw),
      touch = (x, z, r, i, out1) => {
        const w = E.weapons.cast(this.o.set(pl.x, pl.y + 1.18, pl.z), this.d.set(x, 0, z), r);
        if (!w?.box || w.box.maxY < pl.y + 1.1) return false;
        out[i] = [pl.x + x * (w.t - 0.14) + out1[0], pl.y + 1.16, pl.z + z * (w.t - 0.14) + out1[1], 1, 0.05];
        return true;
      };
    if (this.braced > 0.1) {
      for (const [i, k] of [
        [0, 1],
        [1, -1],
      ])
        touch(s, c, 0.75, i, [c * k * 0.22, -s * k * 0.22]);
      return out;
    }
    // Beside a wall one hand goes along it; standing before one, it leans there.
    if (!touch(c * 0.94 + s * 0.34, -s * 0.94 + c * 0.34, 0.62, 0, [0, 0]))
      touch(-c * 0.94 + s * 0.34, s * 0.94 + c * 0.34, 0.62, 1, [0, 0]);
    return out;
  }
  // For the player's own eyes: the breath, a limp and a stumble. Off for whoever asked for reduced motion.
  eyes(phase) {
    const m = this.mood,
      go = min(1, this.E.player.stride || 0);
    return {
      up:
        sin(m.lungs) * 0.011 * smooth(((this.work || 0) - 0.15) / 0.5) * (1 - go * 0.6) -
        0.03 * m.limp * go * max(0, sin(phase * 2 * PI - PI)) -
        0.09 * m.trip -
        0.16 * m.tired,
      roll: -m.trip * m.lurch * 0.05 + 0.012 * m.limp * go * max(0, sin(phase * 2 * PI - PI)),
    };
  }
}
