// What stands on each block: districts, parks, buildings, and how the city changes from day to day. The same seed and place always give the same layout.
import * as THREE from '../vendor/three/three.module.min.js';
import { cityDay, news as cityNews, evolve, signature } from './change.js';
import { print as printPosters } from './posters.js';
import { USES, assignUse } from '../buildings/purposes.js';
import { lie } from './lie.js';
import { BLOCK as EMBASSY, embassyLayout } from '../buildings/embassy.js';
import { HALL, hallLayout } from '../buildings/cityhall.js';
import { inEstate } from './estate.js';
import { lay, stationBlock, valleyRow } from './ground.js';
import { Plan, SIDES, arrange, hill, stream as numbers, rise, yards } from './plan.js';
import { BASE as LAWN, strideAt } from './quarter.js';
import { lane as boulevard } from './avenue.js';
import { CORNER, inStadium, stadiumLayout } from './stadium.js';
import { valleyLayout } from './valley.js';
import { PRISON, prisonLayout } from '../buildings/prison.js';
import { campAt, campLayout } from '../buildings/base.js';
import { estateLayout } from './scenery.js';
import { CELL, E, chunkKey, chunks, coord, hash, layouts, pick, player, rand, range } from '../core/basics.js';
import { state } from '../core/state.js';
import { rampOf } from './freeway.js';
import { carved } from '../buildings/facade.js';
import { createChunk, disposeChunk } from './stream.js';

// Which streets were built, for this world's seed (plan.js). The blocks round the plaza keep the shape they were given by hand.
export let plan;
const byHand = (x, z) =>
  Math.abs(x) + Math.abs(z) < 2 ||
  (x === HALL.ix && z === HALL.iz) ||
  (x === PRISON.ix && z === PRISON.iz) ||
  !!campAt(x, z) ||
  inStadium(x, z) ||
  !!rampOf(x, z);
const isPark = (x, z) => (x === 0 && z === 0) || (!byHand(x, z) && rand(hash(x, z))() < 0.11);
// Hand-made places of several blocks: straight from end to end. The embassy's hill, the stadium and Camp Cordial.
const PIECES = [
  [EMBASSY.ix - 3, EMBASSY.iz - 3, EMBASSY.ix + 3, EMBASSY.iz + 3],
  [CORNER.x, CORNER.z, CORNER.x + 1, CORNER.z + 1],
  [-1, -5, 1, -5],
];
export function survey() {
  plan = new Plan(state.worldSeed, {
    special: byHand,
    whole: (x, z) => (inStadium(x, z) ? 'stadium' : null),
    kind: (x, z) => district(x, z).kind,
    park: isPark,
  });
  lay({
    closed: (a, l, i) => plan.closed(a, l, i),
    hill: (x, z) => layout(x, z).height || null,
    ring: (I, K) => plan.ring(I, K),
    cut: (x, z) => plan.cut(x, z),
  });
  lie.lay(
    state.worldSeed,
    PIECES,
    [...PIECES, [HALL.ix, HALL.iz, HALL.ix, HALL.iz], [PRISON.ix, PRISON.iz, PRISON.ix, PRISON.iz]],
    (x, z) => layout(x, z).bs,
  );
}
// ---------- A city that changes ----------
// Every dawn the layouts are worked out again. A block that is loaded is only built anew while the player does not see it.
const cityBall = new THREE.Sphere(new THREE.Vector3(), 46);
export function turnCity(d) {
  const before = state.cityNow;
  state.cityNow = d;
  layouts.clear();
  state.town.census.refresh();
  const soon = [];
  for (const ch of chunks.values()) {
    if (ch.l.estate || ch.l.valley) continue;
    const l = layout(ch.ix, ch.iz);
    for (const b of l.bs) if (b.use === 'vacant' && b.next) soon.push(b.next);
    if (before !== null && d !== null)
      for (const n of cityNews(ch.l, l)) {
        const b = l.bs[n.i];
        state.paper.log(n.kind, { place: n.name, what: USES[n.use].label.toLowerCase(), n: n.n }, b.x, b.z);
      }
  }
  printPosters(d || 0, state.worldSeed, soon);
  if (state.skyline) state.skyline.key = '';
}
export function cityUpdate(dt) {
  if ((state.cityWait -= dt) > 0) return;
  state.cityWait = 0.8;
  if (location.hash !== '#dev' && !E.atWar) {
    const d = cityDay(state.town.day, state.hour);
    if (d !== state.cityNow) turnCity(d);
  }
  for (const ch of chunks.values()) {
    const look = signature(ch.l);
    if (ch.l.estate || ch.l.valley || signature(layout(ch.ix, ch.iz)) === look) continue;
    cityBall.center.set(ch.l.x, 10, ch.l.z);
    if (
      (ch.ix === coord(player.x) && ch.iz === coord(player.z)) ||
      (!state.cityHurry && state.life.fr.intersectsSphere(cityBall)) ||
      state.fire.list.some((f) => f.ch === ch) ||
      state.crew.job?.ch === ch
    )
      continue;
    disposeChunk(ch);
    chunks.set(ch.key, createChunk(ch.ix, ch.iz, ch.detail));
    if (!state.cityHurry) return;
  }
  state.cityHurry = false;
}
const themes = [
  {
    name: 'Old Town',
    kind: 'loft',
    road: 0x666a69,
    wall: [0xc47f64, 0xa8644d, 0xd8b286, 0xa88f78, 0x9a7767],
    trim: [0x5b5850, 0xbbad91, 0xeee1c5],
    floors: [2, 3, 4, 5],
  },
  {
    name: 'Skyline District',
    kind: 'glass',
    road: 0x626c70,
    wall: [0x6f8c9b, 0x96adae, 0xc2bdb1, 0x78999f],
    trim: [0x344d59, 0xc2c9c2, 0x526e75],
    floors: [5, 7, 9, 12, 15],
  },
  {
    name: 'Garden Quarter',
    kind: 'garden',
    road: 0x656a67,
    wall: [0xc8b396, 0xe5c6a1, 0x8baba0, 0xa6b99a, 0xd1957c],
    trim: [0x736556, 0xf1e7ce, 0x668578],
    floors: [1, 2, 3],
  },
  {
    name: 'Foundry District',
    kind: 'industrial',
    road: 0x5b6262,
    wall: [0x9b826a, 0x818e8a, 0xb69278, 0x8c9d9d],
    trim: [0x495758, 0xc6ba9c, 0x766b5b],
    floors: [1, 2, 3],
  },
  {
    name: 'Market Quarter',
    kind: 'color',
    road: 0x626b6b,
    wall: [0xb6ad8c, 0x73a4a2, 0xd3a06f, 0xb97d6b, 0x9aa6b4],
    trim: [0x384d54, 0xe6d8b8, 0x735b50],
    floors: [2, 3, 4, 5, 6],
  },
  {
    name: 'Museum Quarter',
    kind: 'stone',
    road: 0x6b6d68,
    wall: [0xd5c5a6, 0xb7b3a5, 0xc0a988, 0xc4c9ba],
    trim: [0x716f64, 0xeadebf, 0x667775],
    floors: [3, 4, 6, 7, 9],
  },
];
const landmarks = [
  'Sculpture Garden',
  'Clocktower Square',
  'Sunken Plaza',
  'Community Park',
  'Terrace Garden',
  'Civic Courtyard',
];
function district(ix, iz) {
  if (ix === 0 && iz === 0) return themes[4];
  if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) {
    if (ix === 1 && iz <= 0) return themes[0];
    if (ix === -1 || iz === -1) return themes[1];
    return themes[4];
  }
  let a = Math.floor((ix + 1) / 3),
    b = Math.floor((iz + 1) / 3);
  return themes[hash(a, b, state.worldSeed + 791) % themes.length];
}
export const stood = new Map();
export function layout(ix, iz) {
  const k = chunkKey(ix, iz);
  let l = layouts.get(k);
  if (!l) {
    if (layouts.size > 4000) layouts.clear();
    l = makeLayout(ix, iz);
    layouts.set(k, l);
  }
  return l;
}
function makeLayout(ix, iz) {
  if (ix === EMBASSY.ix && iz === EMBASSY.iz) return embassyLayout(CELL, estateLayout(ix, iz).theme);
  if (inEstate(ix, iz)) return estateLayout(ix, iz);
  if (valleyRow(iz)) return valleyLayout(ix, iz);
  if (stationBlock(ix, iz))
    return {
      ix,
      iz,
      x: ix * CELL,
      z: iz * CELL,
      theme: district(ix, iz),
      park: false,
      station: true,
      bs: [],
      landmark: 'Subway Square',
    };
  if (ix === HALL.ix && iz === HALL.iz) return hallLayout(CELL, district(ix, iz));
  if (inStadium(ix, iz)) return stadiumLayout(ix, iz, district(ix, iz));
  if (ix === PRISON.ix && iz === PRISON.iz) return prisonLayout(CELL, district(ix, iz));
  if (campAt(ix, iz)) return campLayout(campAt(ix, iz), CELL, district(ix, iz));
  {
    const ramp = rampOf(ix, iz);
    if (ramp)
      return {
        ix,
        iz,
        x: ix * CELL,
        z: iz * CELL,
        theme: district(ix, iz),
        park: false,
        ramp,
        bs: [],
        landmark: 'Under the Skyway',
      };
  }
  const r = rand(hash(ix, iz)),
    t = district(ix, iz),
    x = ix * CELL,
    z = iz * CELL;
  let park = (ix === 0 && iz === 0) || r() < 0.11,
    bs = [];
  const mk = (px, pz, w, d, n, style = t.kind) => ({
    x: x + px,
    z: z + pz,
    w,
    d,
    n,
    style,
    color: pick(r, t.wall),
    trim: pick(r, t.trim),
    reserved: (r(), r(), 0),
    variant: Math.floor(r() * 5),
  });
  if (!park) {
    if (ix === 1 && iz === 0) {
      bs.push(mk(-10, 1, 17.5, 26, 3, 'loft'));
      bs.push(mk(10, -2, 16.8, 29, 5, 'loft'));
      bs[0].color = 0xc98868;
      bs[0].trim = 0xf0dfba;
      bs[1].color = 0xae6957;
      bs[1].trim = 0xbab394;
    } else if (ix === 0 && iz === -1) {
      bs.push(mk(-10, 1, 17, 27, 4, 'stone'));
      bs.push(mk(10, -3, 17, 27, 10, 'glass'));
      bs[0].color = 0xdac8a1;
      bs[1].color = 0x84adb9;
      bs[1].trim = 0x4e6a77;
    } else if (ix === -1 && iz === 0) {
      bs.push(mk(0, 0, 30, 25, 9, 'glass'));
      bs[0].color = 0x8ca8ad;
      bs[0].trim = 0x3d5965;
    } else if (t.kind === 'garden') {
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          bs.push(mk(a * 10.1, b * 9.9, range(r, 13, 16), range(r, 12, 16), pick(r, t.floors), 'garden'));
    } else if (t.kind === 'industrial') {
      bs.push(mk(-5, -4, 25, 27, pick(r, t.floors), 'industrial'));
      if (r() < 0.7) bs.push(mk(13, 11, 9, 13, 1, 'industrial'));
    } else if (t.kind === 'glass' && r() < 0.43) {
      bs.push(mk(0, -1, range(r, 26, 32), range(r, 23, 30), pick(r, t.floors), 'glass'));
    } else if (r() < 0.48) {
      for (let i = 0; i < 3; i++)
        bs.push(mk((i - 1) * 13, range(r, -2, 1), range(r, 10.7, 12), range(r, 25, 31), pick(r, t.floors)));
    } else {
      bs.push(mk(-10, -1, range(r, 16, 18.5), range(r, 22, 30), pick(r, t.floors)));
      bs.push(mk(10, range(r, 0, 3), range(r, 16, 18.5), range(r, 18, 28), pick(r, t.floors)));
    }
  }
  bs.forEach((b, i) => {
    b.i = i;
    assignUse(b, i, ix, iz, b.style, hash);
    if (b.style === 'stone') b.trim = carved(b.color, b.trim);
  });
  // The plan of the city: sides without a street, buildings moved about on their plot, open corners, and parks that are hills. It has numbers of its own, so who lives where stays the same.
  const l = {
    ix,
    iz,
    x,
    z,
    theme: t,
    park,
    bs,
    landmark: ix === 0 && iz === 0 ? 'Sunbreak Plaza' : pick(r, landmarks),
  };
  if (!plan.fixed(ix, iz)) {
    for (const s in SIDES) {
      const q = plan.between(ix, iz, s);
      if (q) (l.sides ||= {})[s] = q;
    }
    if (l.sides) {
      l.inner = (i, j) => plan.inner(ix + i, iz + j);
      l.stride = strideAt(l);
    }
    if (bs.length) {
      const reach = (s) => (l.sides?.[s]?.kind === 'alley' ? 24.4 : 'ns'.includes(s) ? 17.4 : 18.9);
      arrange(
        bs,
        x,
        z,
        { e: reach('e'), w: reach('w'), n: reach('n'), s: reach('s') },
        numbers(state.worldSeed, ix, iz, 91),
      );
      l.yards = yards(bs, x, z);
    }
    if (park && (l.cut = plan.cut(ix, iz))) {
      l.landmark = 'The Boulevard';
      l.level = (u, v) => (boulevard(l.cut, u, v) ? 0.035 : 0.155);
    } else if (park) {
      const q = numbers(state.worldSeed, ix, iz, 92);
      if (q() < 0.5) {
        const H = (l.hill = hill(q));
        l.level = (u, v) => {
          const h = rise(H, u, v);
          return h > 0.01 ? LAWN + h : 0.155;
        };
        l.height = (a, b) => {
          const h = rise(H, a - x, b - z);
          return h > 0.01 ? LAWN + h : 0;
        };
      }
    }
  }
  for (const b of bs) b.lotZ = b.z - z;
  // What has become of its buildings since (change.js). Last of all, and with numbers of its own.
  if (state.cityNow !== null && !park && !plan.fixed(ix, iz) && !byHand(ix, iz))
    for (const b of bs) {
      const f = E?.business?.firms.find((f) => f.ix === ix && f.iz === iz && f.i === b.i);
      if (f) {
        if (f.use !== b.use) {
          b.first = { use: b.use, name: b.name, n: b.n };
          b.use = f.use;
          b.purpose = USES[f.use].label;
          b.name = f.name;
          b.phase = 'own';
        }
      } else
        evolve(b, {
          seed: state.worldSeed,
          ix,
          iz,
          day: state.cityNow,
          walls: t.wall,
          most: Math.max(...t.floors) + 2,
        });
    }
  return l;
}
