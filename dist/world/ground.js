// What is solid under, over and beside the player, for the whole world: city streets, the embassy's hill, the river valleys and the subway.
// Pure: nothing here uses Three.js or the page. All of it is the same in every world, except which streets were never built and which parks are hills: the plan of the city (plan.js) is handed over by lay(). valley.js and subway.js draw what this file describes.
// Heights are metres; 0 is the city's streets. A place can have several levels (a bridge over a road, a street over a platform),
// so everything is asked with a height y as well as x and z.
import { freeRow, freeSolids } from './freeway.js';
import { heightAt, street as cityStreet, hitGround as hitHill, onGrounds, HEART, HILL } from './estate.js';

export const CELL = 54,
  BASE = 0.035;
// The plan of this world: closed(axis, line, i) says whether that stretch of street was never built; hill(ix, iz) gives a function (x, z) for the height of a hill, or null.
let plan = { closed: () => false, hill: () => null };
export const lay = (p) => {
  plan = p;
};
// Whether the crossing (I, K), whose blocks are I-1 and I, K-1 and K, is a roundabout; whether a boulevard cuts across a block (1: from the north-west to the south-east, -1: from the north-east to the south-west).
export const ringAt = (I, K) => !!plan.ring?.(I, K),
  cutAt = (ix, iz) => plan.cut?.(ix, iz) || 0;
const knoll = (x, z) => plan.hill(Math.floor(x / CELL + 0.5), Math.floor(z / CELL + 0.5))?.(x, z) ?? 0;
const mod = (a, n) => ((a % n) + n) % n,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  mix = (a, b, t) => a + (b - a) * t,
  ease = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };

// ---------- River valleys ----------
// A valley takes the place of two rows of blocks and runs east-west for ever, below street level. A river and a winding road share it.
// Across it, v is metres south of its middle; along it, u repeats every PERIOD metres.
export const PERIOD = 432,
  HALFWAY = PERIOD / 2,
  PORTAL = 65,
  WATER = -8.1,
  LOW = -6.2,
  LANE = 5,
  EDGE_V = 44,
  DECK = 8.4;
const BED = -9.3,
  MEADOW = -6.9,
  SHELL = 5.6,
  HEADROOM = 5.3;
const upper = (iz) => (iz < 0 ? mod(-2 - iz, 10) === 1 : iz >= 13 && mod(iz - 13, 10) === 0); // the northern row of the two
export const valleyRow = (iz) => upper(iz) || upper(iz - 1);
// Rows of blocks where a place can have a level above the street: valleys with their bridges, and the elevated highway (freeway.js).
export const layered = (iz) => valleyRow(iz) || freeRow(iz) !== null;
// The valley at a row of blocks: r is its northern row, z its middle, x0 where its pattern starts.
export function valleyOf(iz) {
  const r = upper(iz) ? iz : upper(iz - 1) ? iz - 1 : null;
  return r === null ? null : { r, z: (r + 0.5) * CELL, x0: -108 + CELL * mod(r + 3, 8) };
}
export const along = (V, x) => mod(x - V.x0 + HALFWAY, PERIOD) - HALFWAY; // u, from -216 to 216: 0 is the middle of the tunnel, ±216 where the road meets the street
const K = (Math.PI * 2) / PERIOD;
export const roadV = (u) => 7 - 34 * Math.cos(K * u) + 7 * Math.sin(4 * K * u) * Math.sin(K * u) ** 2;
export const roadTurn = (u) => roadV(u + 0.5) - roadV(u - 0.5); // metres south per metre east
export const riverV = (u) => 2 + 20 * Math.cos(K * u) + 2 * Math.sin(3 * K * u);
const toJunction = (u) => HALFWAY - Math.abs(mod(u + HALFWAY, PERIOD) - HALFWAY);
export const JUNCTION = 12; // half the width of the opening to the street
export const roadY = (u) => mix(0.03, LOW, ease(JUNCTION + 2, 80, toJunction(u)));
export const offRoad = (u, v) => Math.abs(v - roadV(u)) / Math.hypot(1, roadTurn(u));
export const roof = (d) =>
  d < 2 ? HEADROOM : d < 4.4 ? mix(HEADROOM, 4.7, (d - 2) / 2.4) : mix(4.7, 3.2, clamp((d - 4.4) / 1.2)); // height of the tunnel's vault above the road
// Which north-south streets cross: line is the street at x = (line + ½)·CELL. Gives the kind of bridge, or null.
export function bridge(V, line) {
  const j = mod(Math.round(((line + 0.5) * CELL - V.x0 - 27) / CELL), 8);
  return j === 0 ? 'stone' : j === 2 ? 'arch' : j === 5 ? 'cable' : null;
}
export const deckY = (v) => BASE + 1.7 * (1 - clamp(Math.abs(v) / 48) ** 2) ** 2;
// The surface of the land. inside: whether the hill over the tunnel is included; left out, it follows from u.
export function landY(V, x, v, inside) {
  const u = along(V, x),
    e = EDGE_V - Math.abs(v),
    near = toJunction(u);
  if (e <= 0) return v > 0 && near < JUNCTION ? BASE - 0.01 : 0.14;
  const wob = Math.sin(x * 0.13 + v * 0.21) * 0.3 + Math.sin(x * 0.05 - v * 0.11) * 0.35;
  let h = mix(0, MEADOW + wob * ease(4, 12, e), clamp(e / 10));
  const river = Math.abs(v - riverV(u)),
    d = offRoad(u, v),
    y = roadY(u);
  h = mix(BED, h, ease(8, 15, river));
  {
    const land = ease(12.5, 16, river),
      t = y - 0.14;
    h = mix(h, t, land * (1 - ease(6, 9.5 + Math.abs(t - h) * 1.3, d)));
  }
  if (inside ?? Math.abs(u) < PORTAL) {
    const s = v - roadV(u),
      south = 1 - ease(8.5, 18, s),
      line = Math.abs(u - 27),
      rise =
        8.5 * mix(0.16, 1, ease(PORTAL, 42, Math.abs(u))) * (0.8 + 0.2 * Math.sin(u * 0.09 + 1)) * ease(9, 24, line);
    h = mix(h, mix(-0.25, rise, ease(3, 15, e) * ease(-1, 0.35, -Math.max(0, s) / 9)), south);
  }
  return h;
}

// ---------- Subway ----------
// Lines run east-west below the streets at z = (k + ½)·CELL, with a station under every fourth block.
export const SPACING = 216,
  PLATFORM = -10.4,
  TRACK = -11.35,
  GALLERY = -5.2,
  TUBE = 8.6,
  RAIL = 6.4,
  HALL = 24,
  STAIR = 14.6,
  SHAFT = 4;
const CROWN = -1.1,
  VAULT = -6.4,
  ENTRY = -25,
  LANDING = -14,
  COVER = -15; // ceilings; where the entrance stairs start and end, and where the street covers them (metres south of the line)
// Trams run along these streets from west to east, for ever. No block is ever joined across one of them (plan.js).
export const tramLine = (k) => mod(k, 10) === 0;
export const subwayLine = (k) => k === 2 || (k < 0 && mod(-6 - k, 10) === 0) || (k >= 18 && mod(k - 18, 10) === 0);
// The block whose square has the way down, north of the line.
export const stationBlock = (ix, iz) => subwayLine(iz) && mod(ix, 4) === 0;
export function lineAt(z) {
  const k = Math.floor(z / CELL);
  return subwayLine(k) ? { k, z: (k + 0.5) * CELL } : null;
}
const NAMES = [
  'Copperleaf',
  'Five Fingers',
  'Mercy Lane',
  'Old Mint',
  'Paper Mill',
  'Quiet Street',
  'Lantern Row',
  'Second Moon',
  'Almost Square',
  'Tidewater',
  'Borrowed Hall',
  'Ninepin',
  'Cedar & Cedar',
  'Usual Place',
];
export const stationName = (k, n) => (k === 2 && n === 0 ? 'Embassy Gate' : NAMES[mod(n * 5 + k * 3, NAMES.length)]);
export const lineName = (k) =>
  k === 2 ? 'Gate Line' : k < 0 ? 'North Line ' + ((-6 - k) / 10 + 1) : 'South Line ' + ((k - 18) / 10 + 1);
export const LINE_COLOR = (k) => (k === 2 ? 0xe0a52c : k < 0 ? 0x2f8f86 : 0xb8483a);
function subwaySolids(x, z) {
  const L = lineAt(z);
  if (!L) return null;
  const dz = z - L.z,
    dx = x - Math.round(x / SPACING) * SPACING,
    a = Math.abs(dx),
    b = Math.abs(dz);
  if (b < TUBE) {
    if (a >= HALL)
      return [
        [-1e3, TRACK],
        [VAULT, BASE],
      ];
    const out = [[-1e3, b < 4.85 && a < 22 ? PLATFORM : TRACK]];
    if (a <= SHAFT && dz < 3) out.push([GALLERY - 0.4, GALLERY]);
    else if (b < 1.5 && a < STAIR) {
      const y = mix(GALLERY, PLATFORM, (a - SHAFT) / (STAIR - SHAFT));
      out.push([Math.max(PLATFORM - 0.1, y - 0.5), y]);
    }
    out.push([CROWN, BASE]);
    return out;
  }
  if (a < SHAFT && dz < 0 && dz > ENTRY) {
    const y = dz < LANDING ? mix(0.14, GALLERY, (dz - ENTRY) / (LANDING - ENTRY)) : GALLERY;
    return dz < COVER
      ? [[-1e3, y]]
      : [
          [-1e3, y],
          [CROWN, BASE],
        ];
  }
  return null;
}
export const inShaft = (x, z) => {
  const L = lineAt(z);
  return !!L && z - L.z > ENTRY && z - L.z < COVER && Math.abs(x - Math.round(x / SPACING) * SPACING) < SHAFT;
};
// Timetable: every station has a train at the same moment, one every CYCLE seconds each way. Gives the middle of train n and its speed.
export const CYCLE = 24,
  DWELL = 9,
  TRAIN = 40;
export function trainAt(t, dir, n) {
  const s = t + (dir > 0 ? 0 : CYCLE / 2),
    i = Math.floor(s / CYCLE),
    c = s - i * CYCLE,
    r = clamp((c - DWELL) / (CYCLE - DWELL)),
    e = r * r * (3 - 2 * r);
  return {
    x: SPACING * (n + dir * (i + e)),
    v: (dir * SPACING * 6 * r * (1 - r)) / (CYCLE - DWELL),
    dwell: c < DWELL ? c : -1,
    next: n + dir * (i + (c < DWELL ? 0 : 1)),
  };
}
// The number of the train nearest to x.
export const trainNear = (t, dir, x) => Math.round((x - trainAt(t, dir, 0).x) / SPACING);

// ---------- The basement ----------
// Under the embassy: a square shaft from the office floor to a chamber inside the hill. The lift in it is a floor of its own (basement.js).
const HOUSE = HILL + 0.75; // the embassy's floor
export const CHAMBER = {
  x0: HEART.ix * CELL - 14.5,
  x1: HEART.ix * CELL + 11.5,
  z0: HEART.iz * CELL - 13,
  z1: HEART.iz * CELL + 9,
  floor: HOUSE - 9.75,
  top: HOUSE - 4.15,
};
export const LIFT = { x: HEART.ix * CELL - 10.8, z: HEART.iz * CELL - 2.1, half: 1.5, top: HOUSE };
export const overLift = (x, z, m = 0) => Math.abs(x - LIFT.x) < LIFT.half - m && Math.abs(z - LIFT.z) < LIFT.half - m;
const overChamber = (x, z) => x > CHAMBER.x0 && x < CHAMBER.x1 && z > CHAMBER.z0 && z < CHAMBER.z1;
export const inBasement = (x, y, z) => y < HOUSE - 1 && y > CHAMBER.floor - 3 && (overLift(x, z) || overChamber(x, z));

// ---------- Everything together ----------
// Solid layers at a place, as [bottom, top], lowest first.
export function solids(x, z) {
  const iz = Math.floor(z / CELL + 0.5),
    V = valleyOf(iz);
  if (V) {
    const v = z - V.z;
    if (Math.abs(v) >= 48) return [[-1e3, BASE]];
    const u = along(V, x),
      d = offRoad(u, v),
      y = roadY(u),
      h = landY(V, x, v),
      out = [];
    if (d < SHELL && Math.abs(u) < PORTAL) out.push([-1e3, y], [y + roof(d), h]);
    else if (d < SHELL - 0.2 && y > h)
      out.push(y - h < 0.6 ? [-1e3, y] : [-1e3, h], ...(y - h < 0.6 ? [] : [[y - 0.8, y]]));
    else out.push([-1e3, h]);
    const line = Math.floor(x / CELL),
      dx = Math.abs(x - (line + 0.5) * CELL);
    if (dx < DECK && bridge(V, line)) {
      const top = deckY(v) + (dx < 6 ? 0 : 0.13);
      out.push([top - 0.9, top]);
    }
    return out;
  }
  if (overLift(x, z)) return [[-1e3, CHAMBER.floor]];
  if (overChamber(x, z))
    return [
      [-1e3, CHAMBER.floor],
      [CHAMBER.top, Math.max(BASE, heightAt(x, z))],
    ];
  const up = freeSolids(x, z);
  if (up.length) return up[0][0] === -1e3 ? up : [[-1e3, BASE], ...up];
  return subwaySolids(x, z) || [[-1e3, Math.max(BASE, heightAt(x, z), knoll(x, z))]];
}
// The level somebody at height y stands on or falls to.
export function groundAt(x, z, y = 1) {
  let best = null,
    low = Infinity;
  for (const [, top] of solids(x, z)) {
    if (top <= y + 0.6 && (best === null || top > best)) best = top;
    if (top < low) low = top;
  }
  return best ?? low;
}
export const solidAt = (x, y, z) => solids(x, z).some(([a, b]) => y > a && y < b);
// Whether a body of radius r standing at y would be inside a wall of earth or concrete. The city's streets have none.
export function walled(x, y, z, r) {
  if (y >= -0.5 && !layered(Math.floor(z / CELL + 0.5)) && !inBasement(x, y, z)) return false;
  return (
    solidAt(x + r, y + 0.9, z) || solidAt(x - r, y + 0.9, z) || solidAt(x, y + 0.9, z + r) || solidAt(x, y + 0.9, z - r)
  );
}
export const inTunnel = (x, y, z) => {
  const V = valleyOf(Math.floor(z / CELL + 0.5));
  if (!V) return 0;
  const u = along(V, x);
  return offRoad(u, z - V.z) < SHELL && y < -1 ? ease(PORTAL + 2, PORTAL - 14, Math.abs(u)) : 0;
};
// How far underground, 0 to 1: the subway from its stairs down, and the basement from below the office floor.
export const below = (x, y, z) =>
  inBasement(x, y, z)
    ? clamp((HOUSE - 1 - y) / 3)
    : y < -0.8 && lineAt(z) && !valleyRow(Math.floor(z / CELL + 0.5)) && !onGrounds(x, z)
      ? clamp((-0.8 - y) / 3.6)
      : 0;
// Whether a street exists. The estate and the valleys interrupt some of them, and some were never built.
export function street(axis, line, i) {
  if (axis === 'x') return !upper(line) && cityStreet(axis, line, i) && !plan.closed(axis, line, i);
  const V = valleyOf(i);
  return V ? !!bridge(V, line) : cityStreet(axis, line, i) && !plan.closed(axis, line, i);
}
// Crossings in the middle of a valley have no cross street, and so no lights. K is the row of blocks south of the crossing.
export const freeCrossing = (K) => upper(K - 1);
// Distance along a line to the ground, or to anything else described here; null when it is farther than limit.
const special = (z0, z1) => {
  for (let i = Math.floor(Math.min(z0, z1) / CELL + 0.5); i <= Math.floor(Math.max(z0, z1) / CELL + 0.5); i++)
    if (layered(i)) return true;
  return false;
};
// Where a line first enters one of the hills in the parks: distance, or null.
function hitKnoll(o, d, limit) {
  let last = null;
  for (let t = 0; t < limit;) {
    const x = o.x + d.x * t,
      z = o.z + d.z * t,
      ix = Math.floor(x / CELL + 0.5),
      iz = Math.floor(z / CELL + 0.5),
      h = plan.hill(ix, iz);
    // On to the next block, if this one is flat.
    if (!h) {
      const u = Math.abs(d.x) < 1e-6 ? 1e9 : ((ix + Math.sign(d.x) * 0.5) * CELL - x) / d.x,
        v = Math.abs(d.z) < 1e-6 ? 1e9 : ((iz + Math.sign(d.z) * 0.5) * CELL - z) / d.z;
      t += Math.max(0.05, Math.min(u, v) + 0.01);
      last = null;
      continue;
    }
    const y = o.y + d.y * t;
    if (y < h(x, z)) {
      let a = last ?? t,
        b = t;
      for (let i = 0; i < 7 && last !== null; i++) {
        const m = (a + b) / 2;
        if (o.y + d.y * m < h(o.x + d.x * m, o.z + d.z * m)) b = m;
        else a = m;
      }
      return b;
    }
    last = t;
    t += y > 8 ? Math.max(0.5, ((y - 8) / Math.max(0.05, Math.abs(d.y))) * 0.9) : 0.5;
  }
  return null;
}
export function hitGround(o, d, limit) {
  const k = o.y > -0.2 ? hitKnoll(o, d, Math.min(limit, 300)) : null,
    t = hitLand(o, d, limit);
  return k === null ? t : t === null ? k : Math.min(k, t);
}
function hitLand(o, d, limit) {
  const end = Math.min(limit, 300),
    deep = o.y < -0.2 || inBasement(o.x, o.y, o.z);
  if (!deep && !special(o.z, o.z + d.z * end)) {
    const t = hitHill(o, d, limit);
    if (t === null || !inShaft(o.x + d.x * t, o.z + d.z * t)) return t;
  }
  if (solidAt(o.x, o.y, o.z)) return 0;
  for (let a = 0, t = 0.4; a < end; a = t, t = Math.min(end, t + 0.4)) {
    if (!solidAt(o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) {
      if (t >= end) break;
      continue;
    }
    let b = t;
    for (let i = 0; i < 8; i++) {
      const m = (a + b) / 2;
      if (solidAt(o.x + d.x * m, o.y + d.y * m, o.z + d.z * m)) b = m;
      else a = m;
    }
    return b;
  }
  return null;
}
// Whether the ground hides b from a. Only valleys, hills in parks and the subway can; the hill is out of bounds for anybody who looks.
export function seeThrough(ax, ay, az, bx, by, bz) {
  if (inBasement(ax, ay, az) !== inBasement(bx, by, bz)) return false;
  if (ay > -0.2 && by > -0.2 && !special(az, bz)) {
    const l = Math.hypot(bx - ax, by - ay, bz - az);
    return (
      l < 0.01 ||
      hitKnoll({ x: ax, y: ay, z: az }, { x: (bx - ax) / l, y: (by - ay) / l, z: (bz - az) / l }, l) === null
    );
  }
  const n = Math.ceil(Math.hypot(bx - ax, by - ay, bz - az) / 0.7);
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (solidAt(ax + (bx - ax) * t, ay + (by - ay) * t, az + (bz - az) * t)) return false;
  }
  return true;
}
