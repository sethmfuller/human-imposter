// Everybody who lives in the city: name, home, job, day, family, friends and whom they cannot stand. All of it follows from the seed, so nothing of it is saved.
// Pure, no Three.js: Census, dayOf(), doing(), shifts() and JOBS. town.js puts these people on the streets.
import { USES, isOpen } from '../buildings/purposes.js';
import { firstName, lastName } from './culture.js';
import { rehire } from '../world/change.js';
// People live and work in the same quarter: SIZE x SIZE blocks. The one in the middle of the city holds the blocks from -3 to 2.
export const SIZE = 6,
  NEAR = 3; // NEAR: how many blocks somebody walks to work or to a shop
export const quarter = (i) => Math.floor((i + 3) / SIZE);
// Small, repeatable random numbers. They are not those of the blocks, so nothing here can move a wall.
export function mix(...a) {
  let h = 2166136261;
  for (const v of a) {
    h = Math.imul(h ^ (v | 0), 16777619);
    h ^= h >>> 13;
  }
  h = Math.imul(h ^ (h >>> 16), 2246822507);
  return (h ^ (h >>> 13)) >>> 0;
}
export function stream(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const text = (s) => {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = Math.imul(h, 33) ^ s.charCodeAt(i);
  return h >>> 0;
};
const pick = (a, r) => a[Math.floor(r() * a.length)];
// Who works where: [role, how many in each shift, floor (0 the ground floor, 1 every floor above)]. The first is the one without whom nothing works.
const DESKS = [
  ['Analyst', 5, 1],
  ['Designer', 3, 1],
  ['Engineer', 2, 1],
  ['Presenter', 1, 1],
];
export const JOBS = {
  cafe: [['Barista', 1, 0]],
  bakery: [['Baker', 2, 0]],
  restaurant: [
    ['Chef', 2, 0],
    ['Host', 1, 0],
  ],
  aquarium: [['Aquarium guide', 1, 0]],
  bookshop: [
    ['Bookseller', 1, 0],
    ['Editor', 1, 0],
  ],
  records: [
    ['Record seller', 1, 0],
    ['Singer', 1, 0],
    ['Guitarist', 1, 0],
    ['Drummer', 1, 0],
  ],
  grocery: [
    ['Cashier', 2, 0],
    ['Warehouse worker', 1, 0],
  ],
  clothes: [['Shop assistant', 1, 0]],
  weapons: [['Gunsmith', 1, 0]],
  flowers: [['Florist', 1, 0]],
  barber: [['Barber', 3, 0]],
  laundromat: [],
  arcade: [['Attendant', 1, 0]],
  clinic: [
    ['Pharmacist', 1, 0],
    ['Doctor', 1, 0],
  ],
  hospital: [
    ['Nurse', 4, 0],
    ['Receptionist', 1, 0],
    ['Doctor', 2, 0],
    ['Ward nurse', 1, 1],
    ['Nurse', 2, 1],
    ['Doctor', 1, 1],
  ],
  gym: [['Trainer', 1, 0]],
  office: [
    ['Receptionist', 1, 0],
    ['Security', 1, 0],
  ],
  bank: [
    ['Bank teller', 3, 0],
    ['Loan officer', 2, 0],
  ],
  hotel: [
    ['Hotel concierge', 1, 0],
    ['Chef', 1, 0],
  ],
  apartments: [['Concierge', 1, 0]],
  house: [],
  school: [
    ['Teacher', 1, 0],
    ['Principal', 1, 0],
    ['Teacher', 2, 1],
  ],
  library: [['Librarian', 1, 0]],
  museum: [
    ['Museum guide', 1, 0],
    ['Museum guard', 1, 0],
    ['Museum guard', 1, 1],
  ],
  theatre: [
    ['Actor', 2, 0],
    ['Dancer', 1, 0],
    ['Usher', 1, 0],
  ],
  police: [
    ['Desk sergeant', 1, 0],
    ['Police officer', 4, 0],
    ['Detective', 2, 0],
  ],
  fire: [
    ['Fire captain', 1, 0],
    ['Mechanic', 1, 0],
  ],
  factory: [
    ['Machinist', 5, 0],
    ['Assembler', 5, 0],
    ['Mechanic', 1, 0],
  ],
  warehouse: [
    ['Warehouse worker', 3, 0],
    ['Shift manager', 1, 0],
  ],
  garage: [
    ['Mechanic', 2, 0],
    ['Service manager', 1, 0],
  ],
};
// The shifts of a place, as [start, hours]. Long days are shared.
export function shifts(use) {
  const [a, b] = USES[use].open,
    l = b > a ? b - a : 24 - a + b;
  if (l >= 24)
    return [
      [6, 8],
      [14, 8],
      [22, 8],
    ];
  const n = l > 10 ? 2 : 1;
  return Array.from({ length: n }, (_, i) => [a + (i * l) / n, l / n]);
}
// What people do with a free hour, and what they call it.
export const FUN = [
  'park',
  'cafe',
  'library',
  'records',
  'aquarium',
  'bookshop',
  'gym',
  'arcade',
  'museum',
  'clothes',
  'flowers',
  'restaurant',
  'grocery',
  'friend',
  'barber',
  'theatre',
];
const HOBBY = {
  park: 'looking at trees',
  cafe: 'holding cups',
  library: 'reading the ends of books first',
  records: 'records, which are flat',
  aquarium: 'watching the fish, who watch back',
  bookshop: 'smelling new books',
  gym: 'running without arriving',
  arcade: 'being beaten by machines',
  museum: 'standing in front of paintings',
  clothes: 'trying on hats',
  flowers: 'arranging dying plants',
  restaurant: 'ordering for others',
  grocery: 'comparing tins',
  friend: 'visiting people unannounced',
  barber: 'having hair moved',
  theatre: 'clapping at the right moment',
};
export const hobby = (p) => HOBBY[p.likes];
export const WHY = [
  'returned a ladder with one step fewer',
  'waved with the wrong hand, twice',
  'practises the trumpet at four in the morning',
  'said my smile has too many teeth',
  'takes the last biscuit and tells nobody',
  'borrowed a lawnmower and gave back a goat',
  'copies my hat',
  'keeps winning the raffle',
  'stood on my shadow',
  'says "good morning" in the evening',
];
const flatFloors = (b) => {
  const u = USES[b.use].upper;
  return b.use === 'house' ? [-1] : u === 'flat' ? Array.from({ length: Math.max(0, b.n - 1) }, (_, i) => i + 1) : [];
};
const apart = (a, b) => Math.abs(a.ix - b.ix) + Math.abs(a.iz - b.iz);
export const place = (ix, iz, b, f) => ({ k: ix + ',' + iz, ix, iz, i: b.i, f });
export const same = (a, b) => !!a && !!b && a.k === b.k && a.i === b.i && (a.f === b.f || a.f < 0 || b.f < 0);
// One quarter of the city. blocks: [{ix, iz, x, z, bs, park}] in any order.
export function settle(blocks, seed) {
  blocks = blocks.slice().sort((a, b) => a.ix - b.ix || a.iz - b.iz);
  const people = [],
    homes = [],
    spots = [],
    at = new Map();
  for (const l of blocks) {
    const k = l.ix + ',' + l.iz;
    if (l.park || l.station)
      spots.push({ use: 'park', at: { k, ix: l.ix, iz: l.iz, i: -1, f: 0 }, name: l.landmark || 'the park' });
    // What a building has become since (change.js) must not change who lives and works there, so everybody is settled in what it was at first.
    for (const b of l.bs || []) {
      const o = b.first || b;
      if (!JOBS[o.use]) continue;
      spots.push({ use: b.use, at: place(l.ix, l.iz, b, 0), name: b.name });
      for (const f of flatFloors(o)) homes.push({ at: place(l.ix, l.iz, b, f), b, list: [], house: o.use === 'house' });
    }
  }
  const make = (id, home, o) => {
    const s = mix(seed, text(id)),
      r = stream(s),
      p = {
        id,
        seed: s,
        first: firstName(r),
        last: lastName(r),
        kind: 'worker',
        role: null,
        work: null,
        shift: null,
        home: home?.at || null,
        where: home ? home.b : null,
        kin: [],
        friends: [],
        foe: null,
        likes: pick(FUN, r),
        six: r() < 0.07,
        early: r(),
        ...o,
      };
    home?.list.push(p);
    people.push(p);
    at.set(id, p);
    return p;
  };
  // Everybody with a job lives as near to it as there is room.
  for (const l of blocks)
    for (const b of l.bs || []) {
      const o = b.first || b,
        J = JOBS[o.use];
      if (!J) continue;
      const list = [...J, ...(USES[o.use].upper === 'office' ? DESKS : [])],
        n = {};
      for (const [role, count, up] of list)
        for (let f = up ? 1 : 0; f < (up ? o.n : 1); f++)
          shifts(o.use)
            .slice(0, role === 'Analyst' || role === 'Designer' || role === 'Engineer' || role === 'Presenter' ? 1 : 3)
            .forEach((sh, si) => {
              for (let c = 0; c < count; c++) {
                const spot = place(l.ix, l.iz, b, f),
                  q = l.ix + ',' + l.iz + '/' + b.i + '/' + role + '/' + (n[role] = (n[role] ?? -1) + 1);
                let best = null,
                  min = 1e9;
                for (const h of homes) {
                  const v =
                    apart(spot, h.at) * 1.1 +
                    h.list.length * (h.house ? 0.75 : 0.5) +
                    (mix(seed, text(q), h.at.ix * 31 + h.at.iz, h.at.i * 7 + h.at.f) % 100) / 90;
                  if (v < min) {
                    min = v;
                    best = h;
                  }
                }
                const desk = up && USES[o.use].upper === 'office',
                  p = make(q, best, {
                    role,
                    work: spot,
                    shop: o.name,
                    use: o.use,
                    shift: desk ? [8 + (c % 3) * 0.5, 9] : sh,
                  });
                p.six = desk && ((role === 'Analyst' && c === 0) || p.six);
              }
            });
    }
  // Who shares a home: up to three with jobs, and those without one. Families share a name.
  const school = spots.filter((s) => s.use === 'school');
  let door = 0;
  for (const h of homes) {
    const r = stream(mix(seed, h.at.ix, h.at.iz, h.at.i * 100 + h.at.f)),
      grown = h.list.slice(),
      name = h.at.k + '/' + h.at.i + '.' + h.at.f + '/home/';
    let n = 0;
    for (let i = 0; i === 0 || i < grown.length;) {
      let set = grown.slice(i, i + (r() < 0.3 ? 1 : 2 + (r() < 0.2)));
      i += Math.max(1, set.length);
      const flat = set.length > 1 && r() < 0.22,
        last = lastName(r),
        add = (kind) => {
          const p = make(name + n++, h, { kind, six: false });
          set.push(p);
          return p;
        };
      if (!set.length) {
        add('retired');
        if (r() < 0.7) add('retired');
      } else if (!flat && r() < 0.12) add('retired');
      const kids =
        flat || set.some((p) => p.kind === 'retired') ? 0 : h.house ? Math.floor(r() * 3) : r() < 0.3 ? 1 : 0;
      if (kids && set.length === 1 && r() < 0.6) add('parent');
      for (let q = 0; q < kids; q++) add('child');
      for (const p of set) {
        p.door = door;
        if (!flat) p.last = last;
        p.flat = flat;
        for (const q of set) if (q !== p) p.kin.push(q.id);
        if (p.kind === 'child') {
          const s = school
            .filter((s) => apart(s.at, h.at) <= NEAR)
            .sort((a, b) => apart(a.at, h.at) - apart(b.at, h.at))[0];
          if (s) {
            p.role = 'Student';
            p.work = s.at;
            p.shop = s.name;
            p.use = 'school';
            p.shift = [8.3, 6.5];
          }
        }
      }
      door++;
    }
  }
  // Friends among those they work with and live near, and one person in five with a grudge. Both sides know about it.
  const by = new Map(),
    put = (k, p) => {
      if (!by.has(k)) by.set(k, []);
      by.get(k).push(p);
    };
  for (const p of people) {
    p.name = p.first + ' ' + p.last;
    if (p.work) put('w' + p.work.k + p.work.i, p);
    if (p.home) put('h' + p.home.k, p);
  }
  for (const p of people) {
    const r = stream(p.seed ^ 0x51f15),
      L = [...(p.work ? by.get('w' + p.work.k + p.work.i) : []), ...(p.home ? by.get('h' + p.home.k) : [])].filter(
        (q) => q !== p && q.door !== p.door && (q.kind === 'child') === (p.kind === 'child'),
      );
    if (!L.length) continue;
    for (let i = 0; i < 2; i++) {
      const q = pick(L, r);
      if (
        p.friends.length < 4 &&
        q.friends.length < 4 &&
        !p.friends.includes(q.id) &&
        q.foe?.id !== p.id &&
        p.foe?.id !== q.id
      ) {
        p.friends.push(q.id);
        q.friends.push(p.id);
      }
    }
    if (!p.foe && p.kind !== 'child' && r() < 0.2) {
      const q = pick(L, r);
      if (!q.foe && !p.friends.includes(q.id)) {
        const why = pick(WHY, r);
        p.foe = { id: q.id, why };
        q.foe = { id: p.id, why: null };
      }
    }
  }
  return { people, at, spots, homes, by };
}
// Hours on foot from door to door, with lifts and red lights.
const commute = (a, b) => (a && b ? Math.min(2.8, 0.45 + 0.85 * apart(a, b)) : 0.4);
const span = (a, b) => (((b - a) % 24) + 24) % 24;
// Somebody's day: [{t: hours after getting up, what, at}], in order. `at` null: about the streets.
export function dayOf(p, Q) {
  if (p.day) return p.day;
  const r = stream(p.seed ^ 0xda1),
    D = [],
    walk = commute,
    home = p.home,
    go = (t, what, at) => D.push({ t, what, at });
  // Somewhere of the wanted sort that is open then, not too far away.
  const find = (use, h, from) => {
    if (use === 'friend') {
      const f = Q.at.get(p.friends[0]);
      return f?.home ? { at: f.home, what: 'visit', who: f.id } : null;
    }
    const L = Q.spots.filter(
      (s) =>
        s.use === use &&
        apart(s.at, from) <= NEAR &&
        (use === 'park' || (isOpen(use, h % 24) && isOpen(use, (h + 1.2) % 24))),
    );
    return L.length ? { at: pick(L, r).at, what: 'out' } : null;
  };
  let up;
  if (p.shift && !p.idle) {
    const [s, l] = p.shift,
      way = walk(home, p.work);
    up = (((s - way - 1.1 - p.early * 0.5) % 24) + 24) % 24;
    const t0 = span(up, s - way),
      t1 = t0 + way,
      t2 = t1 + l;
    go(0, 'home', home);
    go(t0, 'way', p.work);
    go(t1, 'work', p.work);
    // Those with a desk go out for lunch; whoever stands alone at a counter stays.
    if (['Analyst', 'Designer', 'Engineer', 'Presenter'].includes(p.role) && r() < 0.6) {
      const e = find(r() < 0.6 ? 'cafe' : 'restaurant', 12.5, p.work);
      if (e && apart(e.at, p.work) <= 1) {
        const n = span(up, 12 + r() * 0.8);
        go(n, 'lunch', e.at);
        go(n + 1, 'work', p.work);
      }
    }
    let t = t2;
    const h = (up + t2) % 24;
    if (h > 6 && h < 21.5) {
      const e = find(p.likes, h + 0.6, p.work) || find('park', h + 0.6, p.work);
      if (e && r() < 0.75) {
        go(t, e.what, e.at);
        D.at(-1).who = e.who;
        t += 1.2 + r() * 1.2;
      }
    }
    go(t, 'back', home);
    go(t + walk(p.work, home), 'home', home);
    go(Math.max(15.6, t + walk(p.work, home) + 0.3), 'sleep', home);
  } else {
    up = p.kind === 'retired' ? 6 + p.early : 7 + p.early;
    go(0, 'home', home);
    let t = 2 + r();
    const from = home || Q.spots[0]?.at;
    for (const use of p.kind === 'child' ? ['park', 'park'] : ['park', 'grocery', p.likes]) {
      const e = from && find(use, up + t, from);
      if (!e) continue;
      go(t, e.what, e.at);
      D.at(-1).who = e.who;
      t += 1 + r() * 1.3;
      go(t, 'home', home);
      t += 1 + r() * 1.5;
    }
    go(15.2, 'sleep', home);
  }
  D.sort((a, b) => a.t - b.t);
  p.up = up;
  return (p.day = D);
}
// What they are doing at that hour, by their day.
export function doing(p, h, Q) {
  const D = dayOf(p, Q),
    t = span(p.up, h);
  let e = D[0];
  for (const d of D) if (d.t <= t) e = d;
  return e;
}
// Whether they wear what they work in: from an hour before they leave until they are home again.
export function dressed(p, h, Q) {
  if (!p.shift || p.idle || p.kind === 'child') return false;
  const D = dayOf(p, Q),
    t = span(p.up, h),
    a = D.find((d) => d.what === 'way').t - 0.8,
    b = D.find((d) => d.what === 'back')?.t ?? a + 9;
  return t >= a && t < b + walkHome(p);
}
const walkHome = (p) => commute(p.home, p.work);
export class Census {
  // layout(ix, iz): what stands on a block; seed: of the world.
  constructor(layout, seed) {
    this.layout = layout;
    this.seed = seed;
    this.quarters = new Map();
    this.changed = new Map();
    this.peace = new Set();
  }
  of(ix, iz) {
    return this.get(quarter(ix), quarter(iz));
  }
  get(a, b) {
    const k = a + ',' + b;
    let Q = this.quarters.get(k);
    if (Q) return Q;
    const L = [];
    for (let i = 0; i < SIZE; i++)
      for (let j = 0; j < SIZE; j++) {
        const l = this.layout(a * SIZE - 3 + i, b * SIZE - 3 + j);
        if (!l.estate && !l.valley && !l.civic) L.push(l);
      }
    if (this.quarters.size >= 6) this.quarters.delete(this.quarters.keys().next().value);
    Q = settle(L, this.seed);
    rehire(Q.people, L, JOBS, shifts);
    this.quarters.set(k, Q);
    for (const p of Q.people) if (this.changed.get(p.id)) this.renew(p, this.changed.get(p.id));
    for (const p of Q.people) if (this.peace.has(p.id)) p.foe = null;
    return Q;
  }
  // A new day: shops have closed, opened or changed hands. People stay who they are, and those who work there learn something new.
  refresh() {
    for (const [k, Q] of this.quarters) {
      const [a, b] = k.split(',').map(Number),
        L = [],
        by = new Map();
      for (let i = 0; i < SIZE; i++)
        for (let j = 0; j < SIZE; j++) {
          const l = this.layout(a * SIZE - 3 + i, b * SIZE - 3 + j);
          if (!l.estate && !l.valley && !l.civic) {
            L.push(l);
            for (const q of l.bs || []) by.set(l.ix + ',' + l.iz + '/' + q.i, q);
          }
        }
      for (const s of Q.spots) {
        const q = by.get(s.at.k + '/' + s.at.i);
        if (q) {
          s.use = q.use;
          s.name = q.name;
        }
      }
      rehire(Q.people, L, JOBS, shifts);
      for (const p of Q.people) p.day = null;
      Q.shops = null;
      Q.slot = null;
    }
  }
  // An id says which block somebody belongs to.
  find(id) {
    const m = /^(-?\d+),(-?\d+)\//.exec(id || '');
    return m ? this.of(+m[1], +m[2]).at.get(id) || null : null;
  }
  // Somebody new has taken the place of a person who died: another name and face, the same job and home.
  renew(p, n) {
    const s = mix(this.seed, text(p.id), n),
      r = stream(s);
    Object.assign(p, { seed: s, first: firstName(r), last: lastName(r), likes: pick(FUN, r), fresh: true, day: null });
    p.name = p.first + ' ' + p.last;
  }
  replace(id) {
    const n = (this.changed.get(id) || 0) + 1;
    this.changed.set(id, n);
    const p = this.find(id);
    if (p) this.renew(p, n);
    return p;
  }
}
