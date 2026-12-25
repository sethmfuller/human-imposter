// A city that changes: shops that give up and reopen as something else, and offices and factories that are pulled down and built again, storey by storey.
// Pure, no Three.js: SHOPS, BUILT, shopOn(), siteOn(), evolve(), signature(), town(), rehire(). Everything follows from the seed, the place and the day, so nothing of it is saved.
// sites.js draws the building sites, posters.js the posters.
import { USES } from '../buildings/purposes.js';
export const SHOPS = ['cafe', 'bakery', 'restaurant', 'bookshop', 'records', 'grocery', 'flowers', 'barber']; // these take over from each other
export const BUILT = ['office', 'warehouse', 'factory', 'hotel', 'gym', 'clothes', 'theatre']; // these are rebuilt
export const LEASE = 44,
  SALE = 3,
  EMPTY = 4,
  FRESH = 3; // days a shop stays; days it sells out, stands empty, and is new
export const ROUND = 48,
  CLEAR = 1,
  SKIN = 2,
  PACE = 7; // days between two rebuildings; days to clear the plot, to close the walls; a frame never takes longer than this
export const DAWN = 4; // the hour at which a new day begins on building sites and shop signs
export const cityDay = (day, hour) => Math.floor((day * 24 + hour - DAWN) / 24);
const mix = (...a) => {
  let h = 2166136261;
  for (const v of a) {
    h = Math.imul(h ^ (v | 0), 16777619);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
};
const mod = (a, n) => ((a % n) + n) % n;
// What a shop is on a day. phase: '' as always, 'sale' everything must go, 'vacant', 'new' just opened. next: what comes after it.
export function shopOn(seed, ix, iz, i, use, day) {
  if (!SHOPS.includes(use)) return { use, phase: '', gen: 0, next: null };
  const t = Math.max(0, day) + (mix(seed, ix, iz, i, 501) % LEASE),
    gen = Math.floor(t / LEASE),
    k = t % LEASE;
  let u = use,
    next = use;
  for (let g = 0; g <= gen; g++) {
    u = next;
    next = SHOPS[mod(SHOPS.indexOf(u) + 1 + (mix(seed, ix, iz, i, g, 502) % (SHOPS.length - 1)), SHOPS.length)];
  }
  return {
    use: u,
    gen,
    next,
    phase: k >= LEASE - EMPTY ? 'vacant' : k >= LEASE - EMPTY - SALE ? 'sale' : gen && k < FRESH ? 'new' : '',
    left: LEASE - k,
  };
}
// How many storeys of the frame are finished each day.
export const pace = (n) => Math.max(1, Math.ceil(n / PACE));
export const lasts = (n) => CLEAR + Math.ceil(n / pace(n)) + SKIN;
// The plot of an office, a warehouse or a factory on a day. n: storeys it has, or is going to have. phase: '' it stands, 'clear', 'frame', 'skin'. up: storeys of the frame that are there.
export function siteOn(seed, ix, iz, i, n, day, most = 15) {
  const t = Math.max(0, day) + (mix(seed, ix, iz, i, 601) % ROUND),
    gen = Math.floor(t / ROUND),
    k = t % ROUND,
    to = gen ? Math.min(Math.max(n, most), n + 1 + (mix(seed, ix, iz, i, gen, 602) % 3)) : n,
    T = lasts(to);
  if (k >= T) return { gen, n: to, phase: '', up: to, left: 0 };
  if (k < CLEAR) return { gen, n: to, phase: 'clear', up: 0, left: T - k };
  const up = Math.min(to, (k - CLEAR + 1) * pace(to));
  return k >= T - SKIN
    ? { gen, n: to, phase: 'skin', up: to, left: T - k }
    : { gen, n: to, phase: 'frame', up, left: T - k };
}
// Changes a building of a layout into what it is on that day. b.first keeps what it was, for whoever lives and works there. walls: colours for a new house. most: storeys the quarter allows.
export function evolve(b, { seed, ix, iz, day, walls = [], most = 15 }) {
  const i = b.i;
  if (SHOPS.includes(b.use)) {
    const s = shopOn(seed, ix, iz, i, b.use, day);
    if (!s.gen && !s.phase) return b;
    b.first = { use: b.use, name: b.name, n: b.n };
    b.phase = s.phase;
    b.gen = s.gen;
    b.next = s.next;
    if (s.gen) {
      const L = USES[s.use].names;
      b.use = s.use;
      b.name = L[mix(seed, ix, iz, i, s.gen, 503) % L.length];
      b.purpose = USES[s.use].label;
    }
    if (s.phase === 'vacant') {
      b.use = 'vacant';
      b.purpose = USES.vacant.label;
      b.name = USES.vacant.names[0];
    }
  } else if (BUILT.includes(b.use)) {
    const s = siteOn(seed, ix, iz, i, b.n, day, most);
    if (!s.gen && !s.phase) return b;
    b.first = { use: b.use, name: b.name, n: b.n };
    b.gen = s.gen;
    if (s.gen) {
      b.name = 'NEW ' + b.name;
      if (walls.length) b.color = walls[mix(seed, ix, iz, i, s.gen, 603) % walls.length];
    }
    b.n = s.n;
    if (s.phase) {
      b.site = { phase: s.phase, up: s.up, of: s.n, left: s.left, name: b.name, use: b.use };
      b.use = 'site';
      b.purpose = USES.site.label;
      b.name = USES.site.names[0];
      if (s.phase !== 'skin') b.n = Math.max(1, s.up);
    }
  }
  return b;
}
// Two days on which a block has the same signature look the same.
export const signature = (l) =>
  (l.bs || [])
    .map((b) => (b.first ? (b.gen || 0) + (b.phase || '') + (b.site ? b.site.phase + b.site.up : '') : ''))
    .join('|')
    .replace(/^\|+$/, '');
// What is new in a block, compared with the day before: [{kind, name, use, to, i}].
export function news(was, now) {
  const L = [];
  for (const b of now.bs || []) {
    const a = (was.bs || []).find((q) => q.i === b.i);
    if (!a) continue;
    if (b.use === 'vacant' && a.use !== 'vacant') L.push({ kind: 'closing', name: a.name, use: a.use, i: b.i });
    else if (b.phase === 'new' && a.use === 'vacant') L.push({ kind: 'opening', name: b.name, use: b.use, i: b.i });
    else if (b.site?.phase === 'clear' && !a.site)
      L.push({ kind: 'works', name: b.site.name, use: b.site.use, n: b.site.of, i: b.i });
    else if (a.site && !b.site) L.push({ kind: 'topping', name: b.name, use: b.use, n: b.n, i: b.i });
  }
  return L;
}
// The people of a building go on working in it, whatever it becomes: whoever sold bread sells books. While it is empty or being built they stay at home (p.idle).
// jobs: JOBS of census.js. shifts(use): the hours. Works on people who have been changed before.
export function rehire(people, blocks, jobs, shifts) {
  const at = new Map();
  for (const l of blocks) for (const b of l.bs || []) at.set(l.ix + ',' + l.iz + '/' + b.i, b);
  const crews = new Map(),
    touched = [];
  for (const p of people) {
    if (p.kind === 'child' || !p.work || p.work.i < 0) continue;
    const b = at.get(p.work.k + '/' + p.work.i);
    if (!b) continue;
    if (!p.hired) {
      if (!b.first) continue;
      p.hired = { role: p.role, shop: p.shop, use: p.use, shift: p.shift };
    }
    Object.assign(p, p.hired);
    p.idle = false;
    p.day = null;
    touched.push(p);
    if (!b.first) continue;
    if (b.use === 'site' || b.use === 'vacant') {
      p.idle = true;
      continue;
    }
    p.shop = b.name;
    if (b.use !== b.first.use) {
      let c = crews.get(b);
      if (!c) crews.set(b, (c = []));
      c.push(p);
    }
  }
  for (const [b, crew] of crews) {
    const S = shifts(b.use),
      J = jobs[b.use] || [],
      posts = [];
    if (!J.length) continue;
    const most = Math.max(...J.map((j) => j[1]));
    for (let c = 0; c < most; c++)
      for (const [role, count] of J) if (c < count) for (const sh of S) posts.push([role, sh]);
    // The one without whom nothing works is needed in every shift, so those posts are filled first.
    crew
      .sort((a, b) => (a.id < b.id ? -1 : 1))
      .forEach((p, i) => {
        const [role, shift] = posts[i % posts.length];
        Object.assign(p, { role, shift, use: b.use });
      });
  }
  return touched;
}
