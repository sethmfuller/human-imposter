// How everybody but the player walks and runs (pure). The strides are those of gait.js, worked out once for each kind of leg and each way of walking, and kept as rows of poses.
// Somebody who walks only looks up their row, so a whole street costs no more than one sine wave did. Six legs are in legs.js, the Iron Wraith is in wraith.js.
import { J, N } from './poses.js';
import { LEG, bent, gait, hips, leg } from './gait.js';
const { sin, cos, abs, max, min, PI, sqrt, hypot } = Math,
  TAU = PI * 2,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v));
export const SPEEDS = [0.25, 0.6, 0.95, 1.3, 1.7, 2.1, 2.6, 3.2, 4, 5.2, 7, 9],
  STEPS = 48; // rows for one stride
const HIP = 0.902; // how high the simple body of life.js has its hips; every design is brought to that

// ---------- Legs ----------
// The simple body, with shoes that do not bend.
const PLAIN = {
  hip: HIP,
  wide: 0.086,
  thigh: 0.44,
  shin: 0.42,
  ankle: 0.06,
  heel: [-0.08, -0.06],
  ball: [0.16, -0.06],
  tip: [0.16, -0.06],
  bend: 0,
  out: 0,
  size: 1,
};
// The legs of a design in resident.js, in metres. size: how much larger its legs are than those the poses are made for.
export function legsOf(T) {
  const { thigh: t, calf: c, foot: f, toes } = T.side;
  if (!t || !c || !f || !T.heel) return PLAIN;
  const S = HIP / t[1],
    far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) * S,
    y = -f[1] * S,
    tip = [(T.toe[2] - f[2]) * S, y];
  return {
    hip: HIP,
    wide: t[0] * S,
    thigh: far(t, c),
    shin: far(c, f),
    ankle: -y,
    heel: [(T.heel[2] - f[2]) * S, y],
    ball: toes ? [(toes[2] - f[2]) * S, y] : tip,
    tip,
    bend: toes ? 0.6 : 0,
    // Resident.limbs() has the legs of a design stand a little apart.
    out: T.mayor ? 0 : 0.047,
    size: T.size ? (t[1] * T.size) / HIP : 1,
  };
}
const known = [];
export const learn = (i, T) => (known[i] = legsOf(T));
export const legsFor = (p) => (p.plain && known[p.look]) || PLAIN;

// ---------- Ways of walking ----------
// What each makes of a column of the table in gait.js. f: more, and so shorter, steps.
export const WAYS = {
  easy: {},
  // Hips that swing more, feet nearer the middle.
  light: { list: 1.35, yaw: 1.25, sway: 1.15, wide: 0.8, arm: 0.9, out: 1.25 },
  // Wardens: upright, hardly a swing, every step the same.
  guard: { lean: 0.5, turn: 0.6, arm: 0.72, sway: 1.25, list: 0.8, wide: 1.15, elbow: 1.15 },
  // Armour on the shoulders and a rifle in both hands.
  soldier: { lean: 1.3, turn: 0.7, sway: 1.1, wide: 1.2, drop: 1.25, list: 0.85 },
  // A quarter of a tonne: wide, low, from one leg over to the other, and every step comes down.
  heavy: {
    f: 0.94,
    duty: 1.07,
    lean: 1.5,
    turn: 1.2,
    sway: 2.3,
    list: 1.5,
    wide: 1.7,
    drop: 1.5,
    bob: 1.35,
    strike: 0.5,
    off: 0.6,
    yaw: 1.3,
  },
  old: {
    f: 1.12,
    duty: 1.05,
    strike: 0.45,
    off: 0.62,
    knee: 0.86,
    bob: 0.7,
    arm: 0.6,
    turn: 0.6,
    sway: 1.3,
    wide: 1.25,
    yaw: 0.6,
  },
  // Children bounce.
  kid: { bob: 1.5, arm: 1.2, knee: 1.1, turn: 1.2, list: 1.2, off: 1.05 },
  // The mayor, who has never hurried.
  stately: {
    duty: 1.08,
    sway: 1.9,
    list: 1.7,
    yaw: 1.5,
    wide: 1.25,
    strike: 0.6,
    off: 0.55,
    knee: 0.8,
    bob: 1.2,
    lean: 0,
  },
};
export const wayOf = (p) =>
  p.mayor
    ? 'stately'
    : p.soldier
      ? p.heavy
        ? 'heavy'
        : 'soldier'
      : p.warden
        ? 'guard'
        : p.kid
          ? 'kid'
          : p.old
            ? 'old'
            : p.female
              ? 'light'
              : 'easy';

// ---------- One stride, as rows of poses ----------
const G = {},
  F = {},
  H = {};
// How far the sole is below the ankle for a foot turned by a, with toes bent back by t.
export function sole(L, a, t = 0) {
  const at = ([z, y], b) => y * cos(b) - z * sin(b),
    tip = [L.tip[0] - L.ball[0], L.tip[1] - L.ball[1]];
  return min(at(L.heel, a), at(L.ball, a) + min(0, at(tip, a - t)));
}
const wayed = (v, W) => {
  const g = gait(v, G);
  for (const k in W) g[k] *= W[k];
  g.duty = min(g.duty, 0.76);
  return g;
};
// How much too far away the ground is for a leg, at the worst moment while it stands.
const short = (g, L) => {
  const most = (L.thigh + L.shin) * 0.9985;
  let far = 0;
  for (let i = 0; i <= 24; i++) {
    const own = (g.duty * i) / 24,
      f = leg(g, own, 1, F, L),
      h = hips(g, own, H),
      z = f.z + L.wide * sin(h.yaw),
      y = L.hip + h.y + L.wide * sin(h.list) - f.y;
    far = max(far, y - sqrt(max(0, most * most - z * z)));
  }
  return far;
};
function rowsFor(L, way) {
  const W = WAYS[way],
    rows = new Float32Array(SPEEDS.length * (STEPS + 1) * N),
    length = new Float32Array(SPEEDS.length);
  SPEEDS.forEach((v, i) => {
    const g = wayed(v, W);
    // These legs are shorter than the player's: they go down a little in the hips, and then take shorter steps.
    let deep = 0;
    for (let n = 0; n < 40; n++) {
      g.reach = (v * g.duty) / g.f;
      deep = short(g, L);
      if (deep <= 0.035) break;
      g.f *= 1.02;
    }
    g.drop += max(0, deep);
    length[i] = v / g.f;
    for (let n = 0; n <= STEPS; n++)
      row(g, L, n / STEPS, rows.subarray((i * (STEPS + 1) + n) * N, (i * (STEPS + 1) + n + 1) * N));
  });
  return { rows, length };
}
function row(g, L, ph, o) {
  const h = hips(g, ph, H),
    beat = TAU * ph,
    long = L.hip - L.ankle;
  o[J.drop] = h.y;
  o[J.shift] = h.x;
  o[J.tilt] = h.tilt;
  o[J.yaw] = h.yaw;
  o[J.list] = h.list;
  o[J.lean] = g.lean + 0.018 * cos(2 * beat - 1.2);
  o[J.twist] = g.turn * cos(beat + 0.12);
  o[J.side] = -h.list * 0.55;
  o[J.look] = -o[J.twist] * 0.85;
  o[J.nod] = -o[J.lean] * 0.72;
  for (const k of [1, -1]) {
    const a = -k * cos(beat - 0.1),
      late = -k * cos(beat - 0.75),
      A = k > 0 ? J.LP : J.RP;
    o[A] = g.back + a * g.arm * (a > 0 ? 0.92 : 1.08);
    o[A + 1] = g.out;
    o[A + 2] = max(0.12, g.elbow + late * g.pump);
    o[A + 3] = g.in + a * 0.16;
    const q = leg(g, ph, k, F, L),
      own = ph + (k > 0 ? 0 : 0.5),
      u = (own - Math.floor(own) - g.duty) / (1 - g.duty);
    // A foot in the air stays clear of the ground, however long it is.
    if (!q.down) q.y = max(q.y, 0.02 * sin(PI * clamp(u)) - sole(L, q.a, q.toe));
    const [P, K] = bent(q.z + k * L.wide * sin(h.yaw), L.hip + h.y + k * L.wide * sin(h.list) - q.y, L),
      B = k > 0 ? J.lP : J.rP;
    o[B] = P;
    o[B + 1] = Math.asin(clamp((k * (k * L.wide * (g.wide / LEG.wide) - h.x) - L.wide) / long, -0.4, 0.4)) - L.out;
    o[B + 2] = K;
    o[k > 0 ? J.lF : J.rF] = q.a;
    o[k > 0 ? J.lT : J.rT] = q.toe;
  }
}
const made = new Map();
export function strides(L, way) {
  let m = made.get(L);
  if (!m) made.set(L, (m = {}));
  return (m[way] ||= rowsFor(L, way));
}
// Which two speeds v lies between, and where.
const between = (v, out) => {
  v = clamp(v, SPEEDS[0], SPEEDS.at(-1));
  let i = 0;
  while (i < SPEEDS.length - 2 && v > SPEEDS[i + 1]) i++;
  out.i = i;
  out.k = (v - SPEEDS[i]) / (SPEEDS[i + 1] - SPEEDS[i]);
  return out;
};
const AT = {};
// The pose o at speed v, ph as people have it in p.ph: the left leg is in front where its sine is 1. Fills all of it.
export function stride(o, T, v, ph) {
  const { i, k } = between(v, AT),
    u = ph / TAU - 0.25,
    s = (u - Math.floor(u)) * STEPS,
    n = min(STEPS - 1, Math.floor(s)),
    f = s - n,
    a = (i * (STEPS + 1) + n) * N,
    b = a + (STEPS + 1) * N,
    w0 = (1 - k) * (1 - f),
    w1 = (1 - k) * f,
    w2 = k * (1 - f),
    w3 = k * f,
    R = T.rows;
  for (let j = 0; j < N; j++) o[j] = R[a + j] * w0 + R[a + N + j] * w1 + R[b + j] * w2 + R[b + N + j] * w3;
  return o;
}
// Metres from one step of a foot to its next, on a body of size 1.
export const lengthAt = (T, v) => {
  const { i, k } = between(v, AT);
  return T.length[i] + (T.length[i + 1] - T.length[i]) * k;
};
// ---------- Somebody on their way ----------
// Small people take quicker steps for the same speed, large ones slower ones.
const sizeOf = (p, L) => p.scale * L.size;
// Moves the legs on by as much as the body has moved: p.v metres per second for dt seconds. Whoever moves people calls it, and never changes p.ph by themselves, or feet slide.
export function tread(p, dt) {
  if (!(dt > 0)) return;
  const L = legsFor(p),
    S = sizeOf(p, L),
    v = p.v / sqrt(S);
  p.tread = p.tread > 0.3 && v > 0.1 ? p.tread + (v - p.tread) * min(1, dt * 7) : v;
  if (p.v) p.ph += (p.v * dt * TAU) / (S * lengthAt(strides(L, wayOf(p)), p.tread));
}
// The pose of somebody who is walking or running. v: only for those whose legs move without tread().
export const going = (o, p, v = p.tread ?? p.v, ph = p.ph) => stride(o, strides(legsFor(p), wayOf(p)), v || 0, ph);
// The speed at which steps are that many metres long: for whoever walks to a drum.
export function paced(p, metres) {
  const L = legsFor(p),
    { length } = strides(L, wayOf(p)),
    l = metres / sizeOf(p, L);
  let i = 0;
  while (i < SPEEDS.length - 2 && l > length[i + 1]) i++;
  return SPEEDS[i] + (SPEEDS[i + 1] - SPEEDS[i]) * clamp((l - length[i]) / (length[i + 1] - length[i]));
}
// Radians of p.ph a second at v metres per second.
export const rate = (p, v) => {
  const L = legsFor(p),
    S = sizeOf(p, L);
  return (v * TAU) / (S * lengthAt(strides(L, wayOf(p)), v / sqrt(S)));
};
