// How somebody carries themselves: what happens to a body between two poses. Nothing here needs Three.js or the page.
import { J } from './poses.js';
const sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  ease = (k, dt) => 1 - Math.exp(-k * dt),
  wrap = (a) => Math.atan2(sin(a), cos(a)),
  step = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
const LEG = { thigh: 0.44, shin: 0.42 };
// Everybody walks a little differently, and always the same way.
export const manner = (seed) => {
  const r = (k) => {
    const v = sin(seed * 12.9898 + k * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return {
    arms: 0.65 + r(1) * 0.8,
    sway: 0.4 + r(2) * 1.3,
    stoop: -0.03 + r(3) * 0.09,
    out: r(4) * 0.1,
    rest: 6 + r(5) * 9,
    side: r(6) < 0.5 ? 1 : -1,
  };
};
// How fast somebody on the spot may turn: quickly for a big turn, but never like a door in the wind.
export const turning = (from, to, dt, rate = 5, most = 3.6) => from + clamp(wrap(to - from) * rate, -most, most) * dt;
// Whoever sets off in another direction turns first and gets going while turning.
export const heading = (off) => (off > 1.05 ? Math.max(0.18, 1 - (off - 1.05) * 1.3) : 1);
// Where a foot is below the hip (forward, down) for a hip and a knee, and the hip and knee that lift it by h.
// L: legs of their own (onfoot.js).
export const foot = (P, K, { thigh, shin } = LEG) => [
  thigh * sin(P) + shin * sin(P - K),
  thigh * cos(P) + shin * cos(P - K),
];
export function lifted(P, K, h, L = LEG) {
  const { thigh: THIGH, shin: SHIN } = L,
    [z, y0] = foot(P, K, L),
    y = Math.max(0.25, y0 - h),
    d = clamp(Math.hypot(z, y), 0.24, THIGH + SHIN - 0.0004),
    a = Math.acos(clamp((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d), -1, 1)),
    k = Math.PI - Math.acos(clamp((THIGH * THIGH + SHIN * SHIN - d * d) / (2 * THIGH * SHIN), -1, 1));
  return [Math.atan2(z, y) + a, k];
}
// The weight rests on one leg and changes over now and then. -1 to 1: 1 is the left leg.
export function weight(t, m) {
  const T = m.rest,
    n = Math.floor(t / T),
    u = t / T - n,
    side = (k) => (k % 2 ? 1 : -1) * m.side * (0.55 + 0.45 * abs(sin(k * 2.4)));
  return side(n) + (side(n + 1) - side(n)) * step(0.86, 1, u);
}
export class Bearing {
  constructor(seed = 0) {
    this.m = manner(seed);
    this.on = false;
    this.v = this.gain = this.spin = this.roll = this.pace = this.puff = this.shift = this.climb = 0;
    this.turn = 0;
    this.h = [0, 0];
    this.tilt = [0, 0];
  }
  // Changes the pose o for this moment. w: where somebody is, how they move, and ground(x,z), the height under a foot (or nothing).
  // Returns how far the hips move to the left; this.roll is the lean of the whole body, this.h the ground under both feet.
  tick(o, w, dt) {
    const m = this.m,
      far = Math.hypot(w.x - this.x, w.z - this.z);
    const lost = !this.on || !(far < 1.2) || (dt > 0 && far / dt > 12);
    if (lost || !(dt > 0)) {
      if (lost) {
        this.on = true;
        this.v = w.moving ? 1.4 : 0;
        this.gain = this.spin = this.roll = 0;
        this.h[0] = this.h[1] = 0;
      }
      Object.assign(this, { x: w.x, z: w.z, y: w.y, yaw: w.yaw });
      dt = 0;
    }
    if (dt) {
      const v = far / dt,
        spin = clamp(wrap(w.yaw - this.yaw) / dt, -7, 7),
        was = this.v;
      this.v += (v - this.v) * ease(8, dt);
      this.gain += (clamp((this.v - was) / dt, -6, 6) - this.gain) * ease(7, dt);
      this.spin += (spin - this.spin) * ease(9, dt);
      this.climb += ((this.v > 0.4 ? clamp((w.y - this.y) / dt / this.v, -0.8, 0.8) : 0) - this.climb) * ease(5, dt);
      this.puff += ((w.running ? 1 : 0) - this.puff) * ease(w.running ? 0.12 : 0.07, dt);
      Object.assign(this, { x: w.x, z: w.z, y: w.y, yaw: w.yaw });
    }
    const go = step(0.2, 1, this.v) * (w.moving ? 1 : 0),
      stand = w.stand ? 1 - go : 0,
      s = sin(w.phase || 0);
    // Round a corner they lean inwards, getting off they lean forward, and stopping they lean back.
    this.roll += (clamp(-this.v * this.spin * 0.045, -0.17, 0.17) * go - this.roll) * ease(8, dt);
    o[J.lean] +=
      clamp(this.gain * 0.03, -0.1, 0.13) * (w.moving || this.v > 0.2 ? 1 : 0) +
      clamp(this.climb * 0.32, -0.09, 0.2) * go;
    if (w.free) {
      if (go) {
        for (const k of [J.LP, J.RP]) o[k] *= 1 + (m.arms - 1) * go;
        o[J.side] += s * 0.028 * m.sway * go;
        o[J.look] += s * 0.05 * go;
        o[J.lean] += m.stoop * go;
        o[J.nod] -= m.stoop * 0.8 * go;
      }
      // Out of breath.
      if (this.puff > 0.03) {
        const b = sin(w.t * (3 + this.puff * 3));
        o[J.lean] += b * 0.03 * this.puff + 0.05 * this.puff * stand;
        o[J.nod] += b * -0.02 * this.puff;
      }
    }
    // The head turns first, then the shoulders, then the feet.
    const lead = clamp(this.spin * 0.13, -0.55, 0.55) * (w.six ? 0.5 : 1);
    o[J.look] += lead;
    o[J.twist] += lead * 0.4;
    if (stand > 0.01) {
      // On the spot the feet follow step by step.
      const turns = step(0.35, 1.1, abs(this.spin)) * stand;
      this.pace += (turns - this.pace) * ease(10, dt);
      this.turn += dt * (5 + abs(this.spin) * 1.6) * (this.pace > 0.02 ? 1 : 0);
      if (this.pace > 0.02) {
        const a = sin(this.turn);
        for (const [k, p, n] of [
          [1, J.lP, J.lK],
          [-1, J.rP, J.rK],
        ]) {
          const u = Math.max(0, a * k) * this.pace;
          o[p] += u * 0.34;
          o[n] += u * 0.62;
        }
      }
      const want = w.rest ? weight(w.t, m) * (1 - this.pace) * stand : 0;
      this.shift += (want - this.shift) * ease(3, dt);
    } else ((this.shift += (0 - this.shift) * ease(9, dt)), (this.pace = 0));
    const q = this.shift;
    if (abs(q) > 0.005) {
      const u = abs(q),
        r = q * 0.052;
      o[J.lR] += -r;
      o[J.rR] += r;
      const [p, k, out] = q > 0 ? [J.rP, J.rK, J.rR] : [J.lP, J.lK, J.lR];
      o[p] += 0.15 * u;
      o[k] += 0.27 * u;
      o[out] += 0.05 * u;
      o[J.side] += q * 0.045;
      o[J.drop] -= 0.006 * u;
    }
    // The ground under each foot.
    if (w.ground) {
      const S = w.scale || 1,
        c = cos(w.yaw),
        n = sin(w.yaw);
      for (let i = 0; i < 2; i++) {
        const k = i ? -1 : 1,
          f = foot(o[i ? J.rP : J.lP], o[i ? J.rK : J.lK], w.legs)[0] * S,
          sd = k * 0.1 * S,
          x = w.x + c * sd + n * f,
          z = w.z - n * sd + c * f,
          g = w.ground(x, z),
          d = clamp(g - w.y, -0.34, 0.34);
        this.h[i] += (d - this.h[i]) * (dt ? ease(16, dt) : 1);
        const a = w.ground(x + n * 0.13, z + c * 0.13) - g;
        this.tilt[i] += ((abs(a) < 0.09 ? Math.atan2(a, 0.13) : 0) - this.tilt[i]) * ease(12, dt);
      }
      const low = Math.min(this.h[0], this.h[1]);
      if (Math.max(abs(this.h[0]), abs(this.h[1])) > 0.004) {
        for (let i = 0; i < 2; i++) {
          const p = i ? J.rP : J.lP,
            k = i ? J.rK : J.lK,
            u = (this.h[i] - low) / S;
          if (u > 0.004) [o[p], o[k]] = lifted(o[p], o[k], u, w.legs);
        }
        o[J.drop] += low / S;
      }
    } else {
      this.h[0] = this.h[1] = this.tilt[0] = this.tilt[1] = 0;
    }
    return q * 0.045;
  }
}
