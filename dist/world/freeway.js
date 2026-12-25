// The elevated highway: where it runs, how its ramps bend, and what of it is solid. Pure, no Three.js, and the same in every world.
// It follows a street from west to east, two lanes each way, on pillars above the traffic. Every eighth avenue has ramps, one in each of the four blocks around the crossing. ground.js asks what is solid; overpass.js builds it and drives its traffic.
const C = 54,
  mod = (a, n) => ((a % n) + n) % n,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const TOP = 6.5,
  THICK = 0.6,
  HALF = 6.2,
  WALL = 0.9,
  LANES = [1.75, 4.5],
  WIDE = 2.4; // height of the road, how thick the deck is, half its width, height of the walls along it, the middle of both lanes, half the width of a ramp
export const EVERY = 8,
  FROM = 74,
  FAR = 58,
  EDGE = 6.9,
  BESIDE = HALF + WIDE,
  REACH = 32,
  LOWEST = 2.4,
  LEAVES = 59; // avenues from one pair of ramps to the next; where a ramp begins and starts to curve (metres from the crossing), how far from the middle it runs after leaving the outer lane, how far beside the deck it then runs, how far it goes along the avenue; lower than this it is solid down to the ground; where it starts to go down

export const CRUISE = [16, 26]; // how fast people drive up there (m/s)

// Whether the highway runs above the street between rows k and k + 1 of the blocks.
export const freeLine = (k) => k === 11 || (k <= -8 && mod(-8 - k, 10) === 0) || (k >= 16 && mod(k - 16, 10) === 0);
// The line whose highway a row of blocks lies beside, or null.
export const freeRow = (iz) => (freeLine(iz) ? iz : freeLine(iz - 1) ? iz - 1 : null);
export const lineZ = (k) => (k + 0.5) * C;
// Avenues with ramps.
export const exitLine = (I) => mod(I - 2, EVERY) === 0;
export const nearestExit = (x) => Math.round((x / C - 2.5) / EVERY) * EVERY + 2;
export const exitX = (I) => (I + 0.5) * C;
// The ramp of a block: sx, sz say on which side of the crossing it lies. off: it leads down. Drivers keep to the right, so those going east use the southern ones.
export function rampOf(ix, iz) {
  const k = freeRow(iz);
  if (k === null) return null;
  const I = exitLine(ix) ? ix : exitLine(ix - 1) ? ix - 1 : null;
  return I === null ? null : ramp(k, I, ix === I ? -1 : 1, iz === k ? -1 : 1);
}
export const ramp = (k, I, sx, sz) => ({ k, I, sx, sz, x: exitX(I), z: lineZ(k), off: sx === -sz });
// The way of every ramp, as [a, b, metres from the top, height]: a metres from the avenue's middle, b from the middle of the highway.
const drop = (() => {
  const e = 0.14;
  return (t) => {
    t = clamp(t);
    const f = t < e ? (t * t) / 2 / e : t > 1 - e ? 1 - e - (1 - t) ** 2 / 2 / e : t - e / 2;
    return f / (1 - e);
  };
})();
export const PATH = (() => {
  const P = [],
    A = FAR - LANES[0],
    n = 54;
  for (let i = 0; i < 10; i++) {
    const t = i / 10;
    P.push([FROM - (FROM - FAR - 5) * t, LANES[1] + (EDGE - LANES[1]) * t * t * (3 - 2 * t)]);
  }
  for (let i = 0; i < 8; i++) {
    const t = i / 8;
    P.push([FAR + 5 * (1 - t), EDGE + (BESIDE - EDGE) * t * t * (3 - 2 * t)]);
  }
  for (let i = 0; i <= n; i++) {
    const q = ((i / n) * Math.PI) / 2;
    P.push([FAR - A * Math.sin(q), BESIDE + REACH * (1 - Math.cos(q))]);
  }
  let s = 0;
  P.forEach((p, i) => {
    if (i) s += Math.hypot(p[0] - P[i - 1][0], p[1] - P[i - 1][1]);
    p[2] = s;
  });
  const at = (a) => P.find((p) => p[0] <= a)[2],
    s0 = at(LEAVES),
    s1 = at(6.4);
  for (const p of P) p[3] = TOP - (TOP - 0.18) * drop((p[2] - s0) / (s1 - s0));
  return P;
})();
export const LONG = PATH.at(-1)[2],
  MOUTH = PATH.find((p) => p[0] <= 9.5)[2]; // metres from the top to the lane of the avenue, and to where drivers wait for a gap
// A place on the way down: {a, b, h, da, db: the direction, up: how steep}.
export function along(s) {
  s = clamp(s, 0, LONG - 1e-6);
  let i = 1;
  while (PATH[i][2] <= s) i++;
  const p = PATH[i - 1],
    q = PATH[i],
    l = q[2] - p[2],
    t = (s - p[2]) / l,
    m = (k) => p[k] + (q[k] - p[k]) * t;
  return { a: m(0), b: m(1), h: m(3), da: (q[0] - p[0]) / l, db: (q[1] - p[1]) / l, up: (q[3] - p[3]) / l };
}
// How far (a, b) is from the middle of the ramp, and how high the road is there.
export function onRamp(a, b) {
  if (a < 0 || a > FROM || b < LANES[1] - WIDE || b > BESIDE + REACH + WIDE) return null;
  let best = 1e9,
    h = 0,
    s = 0;
  for (let i = 1; i < PATH.length; i++) {
    const p = PATH[i - 1],
      q = PATH[i],
      u = q[0] - p[0],
      v = q[1] - p[1],
      t = clamp(((a - p[0]) * u + (b - p[1]) * v) / (u * u + v * v)),
      d = Math.hypot(a - p[0] - u * t, b - p[1] - v * t);
    if (d < best) {
      best = d;
      h = p[3] + (q[3] - p[3]) * t;
      s = p[2] + (q[2] - p[2]) * t;
    }
  }
  return { d: best, h, s };
}
// The solid layers of the highway at a place, as [bottom, top].
export function freeSolids(x, z) {
  const k = freeRow(Math.floor(z / C + 0.5));
  if (k === null) return [];
  const v = z - lineZ(k),
    b = Math.abs(v),
    out = [];
  if (b <= HALF) out.push([TOP - THICK, TOP]);
  const I = nearestExit(x),
    u = x - exitX(I),
    r = onRamp(Math.abs(u), b);
  if (r && r.d <= WIDE && Math.abs(u) > 5.9) out.push(r.h < LOWEST ? [-1e3, r.h] : [r.h - 0.55, r.h]);
  return out;
}
// Whether somebody at height y is up there, and on which line.
export const upOn = (x, y, z) => {
  if (y < 1) return null;
  const k = freeRow(Math.floor(z / C + 0.5));
  return k !== null && freeSolids(x, z).some(([, t]) => Math.abs(y - t) < 1.2) ? k : null;
};
// Whether a place under it is dry.
export const under = (x, z, y = 0) => freeSolids(x, z).some(([b]) => b > y + 1.5);
// Whether the wall along the deck is open at u metres from the crossing on side sz of the deck: where the ramps begin.
export const gap = (x) => {
  const a = Math.abs(x - exitX(nearestExit(x)));
  return a > LEAVES + 0.5 && a < FROM - 0.5;
};
// Metres left until the place where one leaves for the next ramp down, for somebody at x who drives in direction dir; and which avenue that is.
export function nextExit(x, dir) {
  let I = nearestExit(x);
  const at = (I) => exitX(I) - dir * (FROM - 1);
  if ((at(I) - x) * dir < 0) I += dir * EVERY;
  return { I, left: (at(I) - x) * dir };
}
// Drivers keep their distance: what to add to the speed (m/s²). gap: metres to the one ahead, who goes at speed lead.
export function follow(v, cruise, gap, lead) {
  const want = 2.5 + v * 1.05 + Math.max(0, (v * (v - lead)) / 6);
  return Math.max(
    -9,
    Math.min(2.8, 2.8 * (1 - (v / cruise) ** 4 - (gap < 900 ? (want / Math.max(0.3, gap)) ** 2 : 0))),
  );
}
// Names of the exits, by the avenue they lead to.
const NAMES = [
  'Courtesy Avenue',
  'Lampshade Row',
  'Two Eyes Street',
  'Handshake Avenue',
  'Weather Avenue',
  'Small Talk Street',
  'Umbrella Row',
];
export const exitName = (I) => NAMES[mod(Math.round((I - 2) / EVERY), NAMES.length)];
export const exitNumber = (I) => Math.abs(Math.round((I - 2) / EVERY)) * 2 + (I < 2 ? 1 : 2);
export const freeName = (k) =>
  k === 11 ? 'Sunbreak Skyway' : k < 0 ? 'North Skyway ' + ((-8 - k) / 10 + 1) : 'South Skyway ' + ((k - 16) / 10 + 1);
