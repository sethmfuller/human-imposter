// How the player's body moves on foot: walking, jogging, running, jumping, landing, stopping and turning, from the soles up (pure).
// The feet lead: whatever stands on the ground stays there, and hips, knees and ankles follow (Human.stand() in human.js bends the legs to it).
// Metres on a figure of the player's size, z forward, x to its left, y up; all angles in radians.
import { J, N } from './poses.js';
import { manner, weight } from './bearing.js';
const sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  PI = Math.PI,
  max = Math.max,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  mix = (a, b, k) => a + (b - a) * k,
  ease = (k, dt) => 1 - Math.exp(-k * dt),
  wrap = (a) => Math.atan2(sin(a), cos(a)),
  part = (v) => v - Math.floor(v),
  step = (a, b, x) => {
    x = clamp((x - a) / (b - a), 0, 1);
    return x * x * (3 - 2 * x);
  };
// The leg of HUMAN in human.js: height and distance of the hip, thigh, shin, height of the ankle; heel, ball and tip of the foot as seen from the ankle;
// bend: how far toes bend before the foot rolls over their tips. Everybody else has legs of their own (onfoot.js), so what follows can be asked for any leg L.
export const LEG = {
  hip: 0.905,
  wide: 0.092,
  thigh: 0.4052,
  shin: 0.4163,
  ankle: 0.085,
  heel: [-0.07, -0.081],
  ball: [0.112, -0.076],
  tip: [0.188, -0.076],
  bend: 0.75,
};
// ---------- One speed ----------
// f: strides (two steps) per second; duty: how much of a stride a foot is on the ground; front: how much of that lies before the hips; drop, bob: of the hips;
// strike, off: the foot's angle when it lands and leaves (toes down is positive); heel: when the heel rises; knee, hip: the farthest each bends in the air, and when;
// yaw, list, tilt, sway: of the pelvis; lean, turn: of the chest; arm, back: how far arms swing, and round which angle; elbow, pump: the same of elbows; in, out: hands inwards, elbows outwards;
// run: 0 as in walking (highest over the standing leg), 1 as in running (lowest there); wide: how far the feet are from the middle.
const AT = [0, 1.3, 2.3, 3.6, 5.9, 8.8, 10.8],
  RANGE = {
    f: [0.62, 0.97, 1.31, 1.52, 1.7, 2.02, 2.26],
    duty: [0.67, 0.615, 0.54, 0.36, 0.265, 0.215, 0.19],
    front: [0.42, 0.38, 0.37, 0.335, 0.33, 0.35, 0.36],
    drop: [0.01, 0.024, 0.04, 0.05, 0.052, 0.052, 0.052],
    bob: [0.006, 0.016, 0.018, 0.028, 0.032, 0.026, 0.022],
    strike: [-0.12, -0.33, -0.36, -0.2, -0.1, 0.06, 0.1],
    off: [0.5, 0.96, 1.02, 1.0, 1.05, 1.1, 1.1],
    heel: [0.6, 0.52, 0.47, 0.4, 0.36, 0.3, 0.28],
    knee: [0.7, 0.96, 1.1, 1.5, 1.85, 2.15, 2.25],
    kneeAt: [0.36, 0.34, 0.35, 0.38, 0.4, 0.42, 0.42],
    hip: [0.3, 0.46, 0.56, 0.66, 0.86, 1.12, 1.2],
    hipAt: [0.8, 0.8, 0.78, 0.74, 0.72, 0.7, 0.7],
    yaw: [0.03, 0.08, 0.12, 0.11, 0.13, 0.16, 0.17],
    list: [0.03, 0.065, 0.07, 0.065, 0.075, 0.07, 0.07],
    tilt: [0.03, 0.05, 0.07, 0.12, 0.17, 0.21, 0.22],
    sway: [0.022, 0.024, 0.018, 0.012, 0.009, 0.006, 0.006],
    lean: [0.01, 0.03, 0.055, 0.1, 0.17, 0.25, 0.28],
    turn: [0.03, 0.08, 0.11, 0.13, 0.17, 0.2, 0.21],
    arm: [0.1, 0.34, 0.48, 0.5, 0.66, 0.92, 0.98],
    back: [0.02, 0.04, 0.04, -0.06, -0.04, 0.0, 0.02],
    elbow: [0.24, 0.32, 0.5, 1.3, 1.5, 1.55, 1.55],
    pump: [0.04, 0.16, 0.22, 0.18, 0.24, 0.34, 0.36],
    in: [0.14, 0.13, 0.2, 0.42, 0.36, 0.22, 0.18],
    out: [0.08, 0.08, 0.09, 0.15, 0.17, 0.16, 0.16],
    curl: [0.32, 0.34, 0.4, 0.75, 0.85, 0.7, 0.65],
    run: [0, 0, 0.1, 1, 1, 1, 1],
    wide: [0.092, 0.078, 0.07, 0.056, 0.046, 0.04, 0.04],
  };
export function gait(v, out = {}) {
  v = clamp(v, 0, AT.at(-1));
  let i = 0;
  while (i < AT.length - 2 && v > AT[i + 1]) i++;
  const k = (v - AT[i]) / (AT[i + 1] - AT[i]);
  for (const n in RANGE) out[n] = mix(RANGE[n][i], RANGE[n][i + 1], k);
  // How far the ground passes under a foot while it stands: exactly as far as the body goes.
  out.reach = (v * out.duty) / out.f;
  return out;
}
// Strides per second at a speed. Backwards people take shorter steps. Faster than anybody runs, the legs only go so fast.
export const cadence = (v, backwards = false) => gait(v).f * (backwards ? 1.25 : 1);
// ---------- One leg ----------
// Hip and knee that bring the ankle forward by z and down by y from the hip, and the other way round.
export function bent(z, y, L = LEG) {
  const { thigh: a, shin: b } = L,
    d = clamp(Math.hypot(z, y), abs(a - b) + 0.05, a + b - 0.0006),
    h = Math.acos(clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1));
  return [Math.atan2(z, y) + h, PI - Math.acos(clamp((a * a + b * b - d * d) / (2 * a * b), -1, 1))];
}
export const reached = (P, K, L = LEG) => [
  L.thigh * sin(P) + L.shin * sin(P - K),
  L.thigh * cos(P) + L.shin * cos(P - K),
];
// Where the ankle is when a foot that stood flat rolls by a: over the heel, over the ball, and at last over the tips of the toes. Returns [forward, up, how far the toes bend].
export function roll(a, L = LEG) {
  const round = ([z, y], a) => {
      const s = sin(a),
        c = cos(a);
      // from the point it turns on to the ankle
      return [z - z * c - y * s, y - y * c + z * s];
    },
    b = clamp(a, 0, L.bend),
    TIP = L.tip;
  if (a < 0) return [...round(L.heel, a), 0];
  const [z, y] = round(L.ball, b),
    e = a - b;
  if (e <= 0) return [z, y, b];
  const s = sin(e),
    c = cos(e),
    pz = z - TIP[0],
    py = y - TIP[1];
  return [TIP[0] + pz * c + py * s, TIP[1] + py * c - pz * s, b];
}
const hermite = (x, x0, y0, m0, x1, y1, m1) => {
  const h = x1 - x0,
    t = clamp((x - x0) / h, 0, 1),
    u = t * t,
    w = u * t;
  return y0 * (2 * w - 3 * u + 1) + m0 * h * (w - 2 * u + t) + y1 * (3 * u - 2 * w) + m1 * h * (w - u);
};
const over = (x, at, a, m, peak, b, n) =>
  x < at ? hermite(x, 0, a, m, at, peak, 0) : hermite(x, at, peak, 0, 1, b, n);
// The hips at one moment of a stride. ph: 0 when the left foot lands, 0.5 for the right one.
export function hips(g, ph, out = {}) {
  const mid = ph - g.duty / 2;
  out.y = -g.drop + g.bob * mix(cos(4 * PI * mid), -cos(4 * PI * mid), g.run);
  out.x = g.sway * cos(2 * PI * mid);
  out.yaw = -g.yaw * cos(2 * PI * ph);
  out.list = g.list * cos(2 * PI * (mid + 0.04));
  out.tilt = g.tilt + 0.02 * cos(4 * PI * mid);
  return out;
}
// Where a hip joint is, from the middle of the ground below the body: forward and up. k: 1 left, -1 right.
const socket = (g, ph, k, L) => {
  const h = hips(g, ph, H0);
  return [-k * L.wide * sin(h.yaw), L.hip + h.y + k * L.wide * sin(h.list)];
};
const H0 = {};
// A foot at one moment of its own stride (0: it lands). ph: of the whole body. Returns { z, y: the ankle, a: the foot's angle, toe: how far the toes bend, down }.
function standing(g, own, out, L) {
  const s = own / g.duty,
    land = 0.16,
    a = s < land ? g.strike * (1 - step(0, land, s)) : s > g.heel ? g.off * ((s - g.heel) / (1 - g.heel)) ** 1.7 : 0,
    [z, y, toe] = roll(a, L);
  out.z = g.reach * (g.front - s) + z;
  out.y = L.ankle + y;
  out.a = a;
  out.toe = toe;
  out.down = true;
  return out;
}
const S0 = {};
const angles = (g, own, k, L) => {
  const f = standing(g, own, S0, L),
    [z, y] = socket(g, k > 0 ? own : own + 0.5, k, L),
    [P, K] = bent(f.z - z, y - f.y, L);
  return [P, K, f.a, f.toe];
};
export function leg(g, ph, k, out = {}, L = LEG) {
  const own = part(k > 0 ? ph : ph + 0.5);
  if (own <= g.duty) return standing(g, own, out, L);
  // In the air hip and knee swing like a pendulum, from how the leg left the ground to how it will land.
  const u = (own - g.duty) / (1 - g.duty),
    e = 0.012,
    w = (1 - g.duty) / e,
    [P1, K1, a1, t1] = angles(g, g.duty, k, L),
    [p1, k1] = angles(g, g.duty - e, k, L),
    [P0, K0, a0] = angles(g, 0, k, L),
    [p0, k0] = angles(g, e, k, L),
    soft = 0.7,
    P = over(
      u,
      g.hipAt,
      P1,
      clamp((P1 - p1) * w * soft, -3, 2),
      Math.max(g.hip, P0 + 0.02),
      P0,
      clamp((p0 - P0) * w * soft, -1.6, 0),
    ),
    K = over(
      u,
      g.kneeAt,
      K1,
      clamp((K1 - k1) * w * soft, 0, 7),
      Math.max(g.knee, K1 + 0.1),
      K0,
      clamp((k0 - K0) * w * soft, -1.5, 0.6),
    ),
    [z, y] = socket(g, ph, k, L),
    [fz, fy] = reached(P, K, L),
    ankle = over(u, 0.5, a1 - (K1 - P1), 0, -0.06, a0 - (K0 - P0), 0);
  out.z = z + fz;
  out.y = y - fy;
  out.a = K - P + ankle;
  out.toe = t1 * (1 - step(0, 0.3, u)) - 0.12 * step(0.55, 0.95, u) * (1 - step(0.95, 1, u));
  out.down = false;
  return out;
}
// Which leg is in front, or about to be: it goes first in a jump, and lands first. 1 left, -1 right.
export const ahead = (ph, duty = 0.35) => {
  const l = part(ph);
  return l < duty * 0.45 || l > 0.5 + duty * 0.45 ? 1 : -1;
};
export const landing = (lead) => (lead > 0 ? 0.03 : 0.53);
// ---------- In the air ----------
// rise: 1 taking off, 0 at the top, -1 on the way down as fast as up. go: 0 on the spot, 1 with a run-up. first: the leg that goes ahead. Returns hip, knee and the foot's angle to the shin.
export function flying(rise, go, first, out = {}) {
  const up = step(0, 1, rise),
    down = step(0, 1, -rise),
    top = 1 - up - down,
    of = (a, b, c) => a * up + b * top + c * down;
  if (first) {
    out.P = mix(of(0.05, 0.62, 0.3), of(0.95, 1.05, 0.5), go);
    out.K = mix(of(0.1, 1.05, 0.4), of(1.3, 1.25, 0.42), go);
    out.a = mix(of(0.75, 0.35, 0.12), of(0.1, 0.12, -0.06), go);
  } else {
    out.P = mix(of(-0.04, 0.4, 0.22), of(-0.42, -0.2, 0.06), go);
    out.K = mix(of(0.08, 0.98, 0.46), of(0.3, 0.95, 0.75), go);
    out.a = mix(of(0.75, 0.4, 0.15), of(0.7, 0.5, 0.25), go);
  }
  return out;
}
// ---------- The body ----------
const REST = [0.1, -0.028]; // where a foot stands: beside the middle, and the ankle from below the hips
// Nothing on their mind. What the player's body shows besides moving comes in as w.mood (nerves.js); whoever has none may leave it out.
const EASY = { fear: 0, tired: 0, limp: 0, rain: 0, slip: 0, trip: 0, lurch: 0, plunge: 0, glance: 0 };
export class Motion {
  constructor(seed = 0) {
    this.m = manner(seed);
    this.c = new Float32Array(N); // the pose, as in poses.js; the legs are in feet
    this.g = {};
    this.h = {};
    this.pelvis = { x: 0, y: 0, z: 0, yaw: 0, list: 0, tilt: 0 };
    this.feet = [1, -1].map((k) => ({
      k,
      x: k * REST[0],
      y: LEG.ankle,
      z: REST[1],
      a: 0,
      toe: 0,
      yaw: k * 0.13,
      tip: 0, // the slope under it
      h: 0, // the height of the ground under it
      off: [0, 0, 0], // how far it stands from where the stride wants it: across, along, turned
      at: 9, // seconds into a step on the spot
    }));
    this.shoulder = [0, 0]; // forward
    this.shrug = 0;
    this.wrist = [0, 0];
    this.roll = this.lift = 0;
    this.on = false;
    this.lungs = this.puff = 0; // breathing, and how much out of breath: 0 to 1
    this.reset();
  }
  reset() {
    Object.assign(this, {
      v: 0,
      go: 0,
      way: 0,
      spin: 0,
      gain: 0,
      air: 0,
      fall: 0,
      sink: 0,
      dip: 0,
      lag: 0,
      lagV: 0,
      low: 0,
      back: false,
    });
    this.lift = this.roll = 0;
    this.ax = this.az = 0;
    for (const f of this.feet) {
      f.off.fill(0);
      f.at = 9;
      f.h = f.tip = 0;
    }
  }
  // w: { x, y, z, yaw, vx, vz: metres per second, vy, grounded, phase: strides so far, t, ground(x, z), calm, mood (optional) }
  tick(w, dt) {
    const c = this.c,
      m = this.m,
      P = this.pelvis,
      M = w.mood || EASY;
    if (!this.on || Math.hypot(w.x - this.x, w.z - this.z) > 1.5 || abs(w.y - this.y) > 1.5) {
      this.reset();
      this.on = true;
      Object.assign(this, { x: w.x, y: w.y, z: w.z, yaw: w.yaw });
    }
    const dx = w.x - this.x,
      dz = w.z - this.z,
      dy = w.y - this.y,
      turn = wrap(w.yaw - this.yaw),
      still = !(dt > 0);
    Object.assign(this, { x: w.x, y: w.y, z: w.z, yaw: w.yaw });
    const sn = sin(w.yaw),
      cs = cos(w.yaw),
      v = Math.hypot(w.vx, w.vz),
      // which way they go, as seen from the body: 0 forward, positive to the left
      off = v > 0.25 ? wrap(Math.atan2(w.vx, w.vz) - w.yaw) : 0;
    if (!still) {
      const was = this.v;
      this.v += (v - this.v) * ease(9, dt);
      this.gain += (clamp((this.v - was) / dt, -14, 14) - this.gain) * ease(8, dt);
      this.puff += ((v > 5 ? 1 : 0) - this.puff) * ease(v > 5 ? 0.12 : 0.07, dt);
      this.spin += (clamp(turn / dt, -8, 8) - this.spin) * ease(9, dt);
      if (v > 0.25) this.back = abs(off) > (this.back ? 1.5 : 1.8);
      const way = this.back ? wrap(off + PI) : off;
      this.way += clamp(wrap(way - this.way), -1.6, 1.6) * ease(11, dt);
      // Kerbs and stairs lift the feet, and the body follows.
      if (w.grounded && abs(dy) > 0.02 && abs(dy) < 0.6) this.lift = clamp(this.lift - dy, -0.45, 0.45);
      this.lift *= 1 - ease(11, dt);
      // In the air, but not for the moment it takes to get down a step.
      if (w.grounded) {
        if (this.fall > 0.12 || this.air > 0.3) this.land(this.vy);
        this.fall = 0;
      } else {
        this.fall += dt;
        this.vy = w.vy;
      }
      const up = !w.grounded && (w.vy > 2 || this.fall > 0.12 || this.air > 0.3);
      if (up && this.air < 0.05) this.lead = ahead(w.phase, gait(this.v, this.g).duty);
      this.air += ((up ? 1 : 0) - this.air) * ease(up ? 20 : 26, dt);
      for (let t = Math.min(dt, 0.1); t > 0; t -= 0.01) {
        const h = Math.min(t, 0.01);
        this.sink += (-this.dip * 150 - this.sink * 19) * h;
        this.dip += this.sink * h;
        // Loose arms go on swinging when the body stops, and stay behind when it sets off.
        this.lagV += (-this.lag * 60 - this.lagV * 8 - this.gain * 1.6) * h;
        this.lag += this.lagV * h;
      }
    }
    const go = (this.go += (step(0.12, 0.9, v) - this.go) * (still ? 0 : ease(11, dt))),
      air = this.air,
      g = gait(Math.max(this.v, 0.5), this.g),
      // The hurt leg, the right one, is stood on for a shorter time.
      ph = w.phase - M.limp * 0.055 * sin(2 * PI * (w.phase - 0.25)),
      H = hips(g, ph, this.h),
      s = 1 - go,
      ground = 1 - air,
      dip = clamp(this.dip, -0.34, 0.03),
      way = this.way,
      hip = clamp(way * 0.62, -0.75, 0.75),
      idle = weight(w.t, m) * s * ground * (w.calm ? 0.4 : 1),
      breath =
        sin((this.lungs = M.lungs ?? this.lungs + dt * (1.7 + this.puff * 3.4))) *
        (0.4 + 0.6 * s) *
        (1 + max(this.puff * 2.2, M.tired * 3.4, M.fear * 1.5));
    if (this.back) H.tilt = 0.02;
    // The feet.
    const cw = cos(way),
      sw = sin(way),
      ch = cos(hip),
      sh = sin(hip);
    let low = 9;
    for (const [i, f] of this.feet.entries()) {
      const k = f.k,
        q = leg(g, ph, k, (f.q ||= {})),
        out = k * (g.wide + 0.004),
        // along the way they go, and beside it
        gx = q.z * sw + out * ch,
        gz = q.z * cw - out * sh,
        ix = k * (REST[0] + 0.008 * (1 - k * idle)),
        iz = REST[1] + 0.05 * Math.max(0, -k * idle);
      let x = mix(ix, gx, go),
        z = mix(iz, gz, go),
        y = mix(LEG.ankle, q.y, go),
        a = q.a * go * (this.back ? 0.6 : 1),
        toe = q.toe * go,
        yaw = k * mix(0.13, 0.07, go) + hip * go,
        down = go > 0.15 ? q.down : f.at > 8;
      if (air > 0.01) {
        const e = flying(clamp((this.vy || 0) / 6.3, -1, 1), step(0.8, 3.5, this.v), k === this.lead, S0),
          far = step(-9, -14, this.vy || 0) * sin(w.t * 9 + k) * 0.3,
          K = e.K + abs(far) * 0.6,
          p = e.P + far,
          [fz, fy] = reached(p, K);
        x = mix(x, k * 0.105 + fz * sw * 0.8, air);
        z = mix(z, fz * cw, air);
        y = mix(y, LEG.hip + H.y - fy, air);
        a = mix(a, K - p + e.a, air);
        toe = mix(toe, -0.1, air);
        down = false;
      }
      const o = f.off;
      if (!still) {
        // What stands stays where it is, whatever the body does.
        const wx = dx + cs * x + sn * z - (cos(w.yaw - turn) * (f.px ?? x) + sin(w.yaw - turn) * (f.pz ?? z)),
          wz = dz - sn * x + cs * z - (-sin(w.yaw - turn) * (f.px ?? x) + cos(w.yaw - turn) * (f.pz ?? z));
        // off turns with the body
        const ox = o[0] * cos(turn) - o[1] * sin(turn),
          oz = o[0] * sin(turn) + o[1] * cos(turn);
        o[0] = ox;
        o[1] = oz;
        if (down && f.was) {
          // rolling over the heel or the toes moves the ankle, not the sole
          const r = roll(a)[0] - roll(f.pa)[0],
            rx = r * sin(yaw + o[2]),
            rz = r * cos(yaw + o[2]);
          o[0] -= cs * wx - sn * wz - rx;
          o[1] -= sn * wx + cs * wz - rz;
          o[2] -= turn + (yaw - f.pyaw);
          const most = go > 0.5 ? 0.2 : 0.3,
            far = Math.hypot(o[0], o[1]);
          if (far > most) {
            o[0] *= most / far;
            o[1] *= most / far;
          }
          o[2] = clamp(o[2], -0.8, 0.8);
        } else {
          const e = 1 - ease(go > 0.5 ? 9 : 13, dt);
          for (let j = 0; j < 3; j++) o[j] *= e;
        }
        f.px = x;
        f.pz = z;
        f.pa = a;
        f.pyaw = yaw;
        f.was = down;
        // On the spot: one foot after the other goes where it belongs.
        const other = this.feet[1 - i];
        f.at += dt;
        if (f.at > 0.27) f.at = 9;
        if (go < 0.4 && f.at > 8 && other.at > 8 && air < 0.1) {
          const e = Math.hypot(o[0], o[1]) + abs(o[2]) * 0.14,
            n = Math.hypot(other.off[0], other.off[1]) + abs(other.off[2]) * 0.14;
          if (e > 0.05 && e >= n) f.at = 0;
        }
        const G = w.ground,
          X = x + o[0],
          Z = z + o[1],
          at = G && air < 0.5 ? G(w.x + cs * X + sn * Z, w.z - sn * X + cs * Z) : w.y,
          // A foot on its way is lifted before the kerb, not by it.
          next =
            G && !down && go > 0.3 && air < 0.5 && !this.back
              ? G(w.x + cs * (X + sw * 0.24) + sn * (Z + cw * 0.24), w.z - sn * (X + sw * 0.24) + cs * (Z + cw * 0.24))
              : at,
          d = clamp(max(at ?? w.y, next ?? w.y) - w.y, -0.36, 0.36) - this.lift;
        f.h += (d - f.h) * ease(down ? 24 : 15, dt);
        const b = G && air < 0.5 ? G(w.x + cs * X + sn * (Z + 0.13), w.z - sn * X + cs * (Z + 0.13)) - at : 0;
        f.tip += ((abs(b) < 0.09 ? Math.atan2(b, 0.13) : 0) - f.tip) * ease(14, dt);
      }
      const u = f.at < 0.27 ? sin((f.at / 0.27) * PI) : 0;
      f.x = x + o[0];
      f.z = z + o[1];
      f.y = y + f.h * ground + u * 0.055;
      f.a = a + u * 0.22 - f.tip * ground * (q.down || s > 0.5 ? 1 : 0.4);
      f.toe = toe + u * 0.12;
      f.yaw = yaw + o[2];
      f.down = down;
      low = Math.min(low, f.h + this.lift);
    }
    if (!still) this.low += (low - this.low) * ease(13, dt);
    // The hips. They go over the leg that carries, and down and back after a landing.
    const lean = clamp(this.gain * 0.016, -0.14, 0.15) * ground;
    P.x = H.x * go * ch + idle * 0.034;
    P.y = mix(-0.003 - 0.004 * abs(idle), H.y, go) + dip + this.low * ground;
    P.z = -0.35 * -dip * s - 0.12 * -dip * go - sin(H.tilt) * 0.02 * go;
    P.yaw = H.yaw * go * ground + hip * go;
    P.list = H.list * go * ground + idle * 0.075;
    P.tilt = mix(0.02, H.tilt, go) + lean * 0.5 - dip * 1.2;
    // Weight on the hurt leg: the knee gives, and the chest goes over it. Tired: bent over the knees. Stumbling: down, and after it.
    const sore = M.limp * go * ground * max(0, sin(2 * PI * (ph - 0.5))),
      bow = M.tired * s * ground,
      trip = M.trip * ground;
    P.y -= sore * 0.045 + bow * 0.12 + trip * 0.07 + M.fear * s * 0.012 + M.rain * s * 0.008;
    P.z -= bow * 0.17;
    P.tilt += bow * 0.42 + trip * M.plunge * 0.12;
    P.list -= sore * 0.07;
    // The chest turns against the hips, the head stays where it looks.
    const beat = 2 * PI * ph,
      swing = cos(beat + 0.12) * go * ground,
      r = clamp(-this.v * this.spin * 0.036, -0.24, 0.24) * go * ground,
      lead = clamp(this.spin * 0.1, -0.45, 0.45);
    if (!still) this.roll += (r - this.roll) * ease(8, dt);
    const rise = clamp((this.vy || 0) / 6.3, -1, 1);
    c.fill(0);
    c[J.drop] = P.y;
    c[J.lean] =
      mix(0.012, this.back ? 0.02 : g.lean, go) +
      lean -
      dip * 2.1 +
      breath * 0.009 +
      0.018 * go * cos(2 * beat - 1.2) +
      air * (rise > 0 ? -0.06 * rise : -0.16 * rise);
    c[J.twist] = g.turn * swing + hip * go * 0.3 + lead * 0.35 + idle * 0.03;
    c[J.side] = -P.list * 0.55 + this.roll * -0.35;
    c[J.look] = -c[J.twist] * 0.85 + lead + s * sin(w.t * 0.31) * 0.16 * (w.calm ? 0.2 : 1);
    c[J.nod] = -c[J.lean] * 0.72 + s * sin(w.t * 0.43 + 1) * 0.03 + air * 0.12 * Math.max(0, -rise);
    for (const [i, k] of [
      [0, 1],
      [1, -1],
    ]) {
      const p = k > 0 ? J.LP : J.RP,
        a = -k * cos(beat - 0.1), // against the leg of its own side
        late = -k * cos(beat - 0.75),
        A = go * ground,
        up = air * Math.max(0, rise),
        fallen = air * Math.max(0, -rise),
        jump = step(0.8, 3.5, this.v),
        front = this.lead === -k ? 1 : -1; // the arm opposite the leading leg
      c[p] =
        mix(0.03 + breath * 0.008, g.back + a * g.arm * (a > 0 ? 0.92 : 1.08), A) * (1 - air * 0.8) +
        this.lag * (0.6 - 0.35 * go) * ground +
        dip * 1.6 * (s - 0.3) +
        up * mix(1.35, front * 0.75 + 0.15, jump) +
        air * (1 - abs(rise)) * mix(0.75, front * 0.45 + 0.2, jump) +
        fallen * 0.35;
      c[p + 1] = mix(0.085 + breath * 0.006, g.out, A) + air * (0.22 + 0.42 * (1 - Math.max(0, rise))) - dip * 0.9;
      c[p + 2] = mix(0.24, Math.max(0.12, g.elbow + late * g.pump), A) + air * mix(0.55, 0.35, go) - dip * 1.6;
      c[p + 3] = mix(0.3, g.in + a * 0.16, A) * (1 - air * 0.6);
      this.shoulder[i] = (a * g.turn * 0.55 * A + air * 0.08) * k;
      this.wrist[i] = -late * 0.14 * A * (1 - g.run * 0.5) - this.lag * 0.25;
    }
    // What is on their mind.
    const drawn = max(M.fear * 0.7, M.rain * 0.55);
    c[J.lean] +=
      sore * 0.09 + M.limp * go * 0.05 + bow * (0.74 + breath * 0.012) + M.rain * (0.13 - 0.06 * go) + M.fear * 0.045;
    c[J.lean] += trip * M.plunge * 0.5;
    c[J.side] += sore * 0.13 + trip * M.lurch * 0.3;
    c[J.nod] += M.rain * 0.17 - bow * 0.3 - M.fear * 0.05 - trip * M.plunge * 0.25;
    c[J.look] += M.glance * 0.85 * (w.calm ? 0.3 : 1) - M.slip * 0.4;
    c[J.twist] += M.glance * 0.14 * (w.calm ? 0.3 : 1) + M.slip * 0.62 * ground;
    for (const p of [J.LP, J.RP]) {
      const k = p === J.LP ? 1 : -1;
      // Afraid or wet, the arms swing less and stay close.
      c[p] += (g.back * go - c[p]) * drawn * 0.4 * ground + (M.rain * 0.12 + M.fear * 0.06) * s;
      c[p + 1] += -c[p + 1] * max(drawn * 0.45, abs(M.slip) * 0.8) + trip * (0.55 + 0.3 * k * M.lurch);
      c[p + 2] += M.fear * 0.24 * (1 - g.run * go) + M.rain * 0.4 * s + trip * 0.35;
      c[p + 3] += M.rain * 0.35 * s;
    }
    // One hand stays near the leg that hurts.
    c[J.RP] += (0.12 - c[J.RP]) * M.limp * 0.7 * ground;
    c[J.RE] += (0.5 - c[J.RE]) * M.limp * 0.6 * ground;
    this.shrug = breath * 0.012 + g.run * go * 0.05 + air * 0.08 + M.fear * 0.11 + M.rain * 0.09;
    this.curl = mix(0.34, g.curl, go) * (1 - air * 0.35);
    return c;
  }
  // The ground is reached at vy metres per second.
  land(vy = 0) {
    const n = Math.min(9, Math.max(0, -vy));
    if (n > 1.5) this.sink = -n * mix(0.72, 0.42, step(1, 4, this.v));
    for (const f of this.feet) {
      f.off.fill(0);
      f.was = false;
      f.at = 9;
    }
  }
}
