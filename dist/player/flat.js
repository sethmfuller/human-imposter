// A flat of the player's own: one floor of an apartment building, bought at the board beside the door, furnished piece by piece, and judged by guests.
// Pure: GOODS, PAINTS, FLOORS, price(), plan(), box(), fits(), snap(), start(), judge(), stars(), tidy(). The rest runs it. Nothing here draws from the random stream of a block.
import * as THREE from '../vendor/three/three.module.min.js';
import { ITEMS, placeItem } from '../buildings/purposes.js';
import { dressRoom } from '../buildings/rooms.js';
import { covers } from '../buildings/homes.js';
import { tiny } from '../buildings/upholstery.js';
import { isFree } from '../people/nav.js';
import { MOODS } from '../people/bonds.js';
const KEY = 'human-imposter-flat-v1',
  $ = (id) => document.getElementById(id),
  dollars = (n) => '$' + Math.round(n).toLocaleString('en-US'),
  between = (a, b, v) => Math.min(b, Math.max(a, v)),
  nice = (s) =>
    s.charAt(0) +
    s
      .slice(1)
      .toLowerCase()
      .replace(/(^|[ -])[a-z]/g, (q) => q.toUpperCase());
export const TABS = {
  rest: 'Rest',
  food: 'Kitchen and bath',
  keep: 'Storage and light',
  wall: 'On the wall',
  odd: 'Things humans have',
  room: 'Paint and floor',
};
// What can be bought: tab, price, what it is for (judge() counts these).
export const GOODS = {
  sofa: ['rest', 380, 'sit'],
  armchair: ['rest', 190, 'sit'],
  coffee: ['rest', 90],
  pouf: ['rest', 45],
  rug: ['rest', 70, 'soft'],
  bed: ['rest', 420, 'sleep'],
  nightstand: ['rest', 60],
  tv: ['rest', 340, 'screen'],
  kitchen: ['food', 900, 'cook'],
  fridge: ['food', 400, 'cold'],
  island: ['food', 650],
  dining: ['food', 320, 'eat'],
  cafetable: ['food', 140, 'eat'],
  toilet: ['food', 160, 'throne'],
  basin: ['food', 150, 'wash'],
  bathtub: ['food', 480, 'bath'],
  shower: ['food', 360, 'bath'],
  wardrobe: ['keep', 280, 'clothes'],
  dresser: ['keep', 190],
  sideboard: ['keep', 260],
  bookshelf: ['keep', 210, 'read'],
  desk: ['keep', 240],
  lampstand: ['keep', 55, 'light'],
  plant: ['keep', 35, 'leaf'],
  painting: ['wall', 180, 'art'],
  gallery: ['wall', 120, 'family'],
  wallshelf: ['wall', 80, 'read'],
  coats: ['wall', 60, 'clothes'],
  towels: ['wall', 30],
  fireplace: ['wall', 1100],
  piano: ['odd', 1500, 'unused'],
  treadmill: ['odd', 700, 'unused'],
  weights: ['odd', 420, 'unused'],
  easel: ['odd', 90, 'unused'],
  toybox: ['odd', 50],
  petbed: ['odd', 40],
  arcadecab: ['odd', 900],
  pool: ['odd', 1300],
  statue: ['odd', 2200],
  tank: ['odd', 1900],
};
export const PAINTS = [
  ['Sage', 0xdfe6d8],
  ['Sand', 0xe9d9c0],
  ['Sky', 0xd3dfe6],
  ['Rose', 0xead0c4],
  ['Dark blue', 0x3f5568],
  ['Forest', 0x4d6353],
  ['White', 0xf3f1ea],
];
export const FLOORS = [
  ['Oak boards', 'planks', 0xd8b48a],
  ['Dark boards', 'planks', 0x8a6242],
  ['Pale boards', 'planks', 0xe9d3b0],
  ['Tiles', 'tiles', 0xe4ddd0],
  ['Dark tiles', 'tiles', 0x6d757a],
  ['Carpet', 'carpet', 0x8d8478],
];
export const REDO = 150; // new paint or a new floor
const HUNG = (k) => !!ITEMS[k][5]?.hang,
  SOFT = (k) => !!ITEMS[k][5]?.ghost,
  WALL = (k) => HUNG(k) || k === 'fireplace';
export const forSale = (n) => (n >>> 0) % 100 < 55;
export const floorOf = (n, h) => (n < 2 ? 0 : 1 + ((h >>> 4) % Math.min(3, n - 1))); // not too many stops with the lift
export const area = (P) => (P.R[1] - P.R[0]) * (P.R[3] - P.R[2]);
export const price = (m2, kind) => Math.round((m2 * ({ glass: 75, stone: 62 }[kind] || 48) + 1200) / 100) * 100;
// A flat, seen from the middle of the floor: the part of it round the lift (R), as wide as the house where that is narrow; behind its walls live the neighbours.
// A bathroom at the back on the left, a bedroom in front on the right, everything else is one room.
export function plan(w, d, lu, lv) {
  const hw = (w - 0.55) / 2,
    hd = (d - 0.55) / 2,
    X0 = Math.max(-hw, lu - 13.2),
    X1 = Math.min(hw, Math.max(lu + 1.7, X0 + 10.5)),
    Z0 = Math.max(-hd, lv - 6.6),
    Z1 = hd - lv < 8 ? hd : lv + 6.2,
    W = X1 - X0,
    D = Z1 - Z0,
    bw = between(2.3, 3, W * 0.26),
    bd = between(2.4, 3, D * 0.25),
    sw = between(3.2, 4.6, W * 0.42),
    sd = between(3.2, 4.2, Z1 - lv - 2.3),
    x1 = X0 + bw,
    z1 = Z0 + bd,
    x2 = X1 - sw,
    z2 = Z1 - sd;
  const walls = [
    [1, z1, X0, x1, (X0 + x1) / 2],
    [0, x1, Z0, z1],
    [1, z2, x2, X1],
    [0, x2, z2, Z1, z2 + 1],
  ];
  if (X0 > -hw) walls.push([0, X0 - 0.07, Z0 - 0.13, Z1 + 0.13]);
  if (X1 < hw) walls.push([0, X1 + 0.07, Z0 - 0.13, Z1 + 0.13]);
  if (Z0 > -hd) walls.push([1, Z0 - 0.07, X0, X1]);
  if (Z1 < hd) walls.push([1, Z1 + 0.07, X0, X1]);
  return {
    R: [X0, X1, Z0, Z1],
    hw,
    hd,
    walls,
    lift: [lu - 1.15, lu + 1.15, lv - 1.15, lv + 2.2],
    rooms: { bath: [X0, x1, Z0, z1], bedroom: [x2, X1, z2, Z1], living: [X0, x2, Math.max(z1, Z1 - 5.4), Z1] },
    // Nothing may stand in a doorway or in front of the lift.
    keep: [
      [lu - 1.15, lu + 1.15, lv - 1.15, lv + 2.1],
      ...walls
        .filter((q) => q[4] !== undefined)
        .map(([a, c, , , t]) => (a ? [t - 0.6, t + 0.6, c - 0.75, c + 0.75] : [c - 0.75, c + 0.75, t - 0.6, t + 0.6])),
    ],
    // Faces to stand something against: which way it then looks, where, from where to where.
    faces: [
      { k: 0, at: Z0, lo: X0, hi: X1 },
      { k: 2, at: Z1, lo: X0, hi: X1 },
      { k: 1, at: X0, lo: Z0, hi: Z1 },
      { k: 3, at: X1, lo: Z0, hi: Z1 },
      ...walls.slice(0, 4).flatMap(([a, c, p, q]) =>
        a
          ? [
              { k: 0, at: c + 0.075, lo: p, hi: q },
              { k: 2, at: c - 0.075, lo: p, hi: q },
            ]
          : [
              { k: 1, at: c + 0.075, lo: p, hi: q },
              { k: 3, at: c - 0.075, lo: p, hi: q },
            ],
      ),
    ],
  };
}
export function box(o) {
  const [, w, , d] = ITEMS[o.kind],
    t = o.k % 2,
    a = (t ? d : w) / 2 - 0.01,
    b = (t ? w : d) / 2 - 0.01;
  return [o.u - a, o.u + a, o.v - b, o.v + b];
}
const cut = (a, b) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
// Why something cannot stand there, or null. Rugs lie under things, pictures hang above low ones.
export function fits(o, list, P) {
  const a = box(o),
    low = ITEMS[o.kind][2] <= 1.15;
  if (a[0] < P.R[0] - 0.03 || a[1] > P.R[1] + 0.03 || a[2] < P.R[2] - 0.03 || a[3] > P.R[3] + 0.03)
    return 'That is the neighbours’ side of the wall';
  for (const [along, c, p, q, t] of P.walls)
    if (
      cut(a, along ? [p, q, c - 0.066, c + 0.066] : [c - 0.066, c + 0.066, p, q]) &&
      !(t !== undefined && SOFT(o.kind))
    )
      return 'There is a wall';
  if (!SOFT(o.kind)) for (const k of P.keep) if (cut(a, k)) return 'Somebody has to get past';
  if (WALL(o.kind) && !P.faces.some((f) => f.k === o.k && Math.abs(gap(o, f)) < 0.05))
    return 'That belongs against a wall';
  for (const q of list) {
    if (q === o || SOFT(o.kind) !== SOFT(q.kind)) continue;
    if ((HUNG(o.kind) && !HUNG(q.kind) && ITEMS[q.kind][2] <= 1.15) || (HUNG(q.kind) && !HUNG(o.kind) && low)) continue;
    if (cut(a, box(q))) return 'The ' + ITEMS[q.kind][0].toLowerCase() + ' is there already';
  }
  return null;
}
const gap = (o, f) => {
  const d = ITEMS[o.kind][3] / 2,
    s = f.k === 0 || f.k === 1 ? 1 : -1;
  return ((f.k % 2 ? o.u : o.v) - f.at) * s - d;
};
// Against the nearest wall, if one is close; a thing that hangs always looks for one.
export function snap(o, P, reach = 0.6) {
  if (SOFT(o.kind)) return o;
  let best = null,
    m = WALL(o.kind) ? 2.5 : reach;
  const w = ITEMS[o.kind][1] / 2;
  for (const f of P.faces) {
    const t = f.k % 2 ? o.v : o.u,
      g = gap(o, f);
    if (f.hi - f.lo < w * 2 || t < f.lo - 0.3 || t > f.hi + 0.3 || g < -ITEMS[o.kind][3] / 2 - 0.5 || Math.abs(g) >= m)
      continue;
    m = Math.abs(g);
    best = f;
  }
  if (!best) return o;
  const s = best.k < 2 ? 1 : -1,
    n = best.at + s * (ITEMS[o.kind][3] / 2 + 0.005),
    t = between(best.lo + w, best.hi - w, best.k % 2 ? o.v : o.u);
  return { ...o, k: best.k, u: best.k % 2 ? n : t, v: best.k % 2 ? t : n };
}
// What the people before you could not carry.
export function start(P, blocked = () => false) {
  const L = [],
    R = P.rooms.bath,
    at = (kind, ok) => {
      for (const f of P.faces)
        for (let t = f.lo + ITEMS[kind][1] / 2; t <= f.hi - ITEMS[kind][1] / 2 + 0.001; t += 0.2) {
          const o = snap(
            {
              n: L.length + 1,
              kind,
              u: f.k % 2 ? f.at + (f.k === 1 ? 0.3 : -0.3) : t,
              v: f.k % 2 ? t : f.at + (f.k === 0 ? 0.3 : -0.3),
              k: f.k,
              seed: 1,
              free: true,
            },
            P,
          );
          if (ok(o) && o.k === f.k && !fits(o, L, P) && !blocked(o)) {
            L.push(o);
            return;
          }
        }
    };
  const inside = (o) => o.u < R[1] && o.v < R[3];
  at('toilet', inside);
  at('basin', inside);
  at('kitchen', (o) => !inside(o) && o.v < P.rooms.bedroom[2]);
  return L;
}
// ---------- What a guest thinks ----------
// They have read about homes. n: how much it counts, yes and no: what they say about it.
export const NEEDS = {
  sleep: [
    3,
    'A bed. With a pillow for the head and one for no reason. Correct.',
    'Where do you fold yourself up at night? There is no bed.',
  ],
  sit: [
    2,
    'A soft bench. I have sat on it. It gave way, as described.',
    'There is nothing soft to sit on. We stood. It was like a bus.',
  ],
  screen: [
    2,
    'The glowing rectangle! Every human home prays to one of these after work.',
    'No glowing rectangle. What do you look at when somebody talks to you?',
  ],
  cook: [
    2,
    'A kitchen. I opened every drawer. One was full of string and batteries. Very good.',
    'Where does the food become hot?',
  ],
  cold: [
    1,
    'The cold cupboard hums. Mine does not. I shall hum myself.',
    'No cold cupboard. Do your vegetables simply give up?',
  ],
  eat: [
    2,
    'A table to eat at. And you eat on the soft bench anyway? Perfect.',
    'No table. Humans need one to put letters on.',
  ],
  throne: [
    1,
    'A small white chair in its own room. We do not ask.',
    'I looked for the small white chair. Everybody has one. Nobody could tell me why.',
  ],
  wash: [
    1,
    'Water, a mirror. You must check in the morning whether you are still you.',
    'Nowhere to wash the hands. All ten.',
  ],
  bath: [
    1,
    'A place to stand in the rain indoors. They thought of everything.',
    'Humans go under water once a day. Where?',
  ],
  light: [1, 'A lamp with a hat. Charming.', 'You have no lamp of your own. Only the ones that came with the ceiling.'],
  leaf: [
    1,
    'A plant, and it is alive! Mostly. That is the right amount.',
    'No plant. Humans keep one, to feel guilty about.',
  ],
  art: [1, 'A picture that nobody can explain. As it should be.', 'The walls are bare. What do you pretend to like?'],
  family: [
    2,
    'Small pictures of relatives! They all look worried. Are they real?',
    'No pictures of relatives. I should not mention that to anybody.',
  ],
  read: [
    1,
    'Books. The bookmark is on page nine in all of them. Authentic.',
    'No books. You must own some, so that people think you read them.',
  ],
  soft: [1, 'A small carpet on top of the floor, in case the floor gets cold.', 'The floor is wearing nothing.'],
  clothes: [1, 'So this is where the other clothes live.', 'Your clothes have nowhere to go.'],
  unused: [
    2,
    'And here is the thing you bought in January and never use. Now I believe everything.',
    'Where is the thing you bought and never use? Every home has one.',
  ],
};
const MAX = Object.values(NEEDS).reduce((s, q) => s + q[0], 0),
  near = (a, b) => Math.hypot(a.u - b.u, a.v - b.v);
// Everything there is to say about a flat: [{id, n: points, line, o: the piece it is about}], and what it comes to (0 to 1).
export function judge(list, P) {
  const say = [],
    by = (w) => list.filter((o) => GOODS[o.kind][2] === w),
    all = (k) => list.filter((o) => o.kind === k);
  let sum = 0;
  for (const w in NEEDS) {
    const [n, yes, no] = NEEDS[w],
      o = by(w)[0];
    say.push(o ? { id: w, n, line: yes, o } : { id: w, n: -n, line: no });
    if (o) sum += n;
  }
  const add = (id, n, line, o) => {
      say.push({ id, n, line, o });
      sum += n;
    },
    tv = all('tv')[0],
    bed = all('bed')[0],
    toward = (a, b) => {
      const s = Math.sin((a.k * Math.PI) / 2),
        c = Math.cos((a.k * Math.PI) / 2),
        d = near(a, b);
      return d > 0.6 && ((b.u - a.u) * s + (b.v - a.v) * c) / d > 0.8 && d < 7;
    };
  if (tv && by('sit').length) {
    if (by('sit').some((o) => toward(o, tv)))
      add('faces', 2, 'The bench looks at the rectangle and not at the door. That is love.', tv);
    else add('faces', -2, 'The bench does not look at the rectangle. Who sits like that? Who are you?', tv);
  }
  if (bed && all('nightstand').some((o) => near(o, bed) < 1.7))
    add('beside', 1, 'A little table beside the bed, for the glass of water nobody drinks.', bed);
  const R = P.rooms.bath,
    wet = list.filter((o) => ['toilet', 'bathtub', 'shower'].includes(o.kind)),
    out = wet.find((o) => !(o.u < R[1] && o.v < R[3]));
  if (out) add('open', -3, 'You bathe here? In front of the furniture?', out);
  if (bed && bed.u < R[1] && bed.v < R[3])
    add('damp', -2, 'The bed is in the bathroom. Is that for fast mornings?', bed);
  const n = {};
  for (const o of list) n[o.kind] = (n[o.kind] || 0) + 1;
  const twice = Object.keys(n).find(
    (k) =>
      n[k] >
      (['plant', 'lampstand', 'painting', 'armchair', 'bookshelf', 'wallshelf', 'rug'].includes(k)
        ? 4
        : ['nightstand', 'gallery', 'cafetable', 'bed', 'pouf', 'coats', 'towels'].includes(k)
          ? 2
          : 1),
  );
  if (twice) add('many', -2, n[twice] + ' of these. You buy like one of us.', all(twice)[0]);
  const used =
    list.reduce((s, o) => s + (SOFT(o.kind) || HUNG(o.kind) ? 0 : ITEMS[o.kind][1] * ITEMS[o.kind][3]), 0) / area(P);
  if (used > 0.42) add('full', -2, 'I had to go round your home sideways.');
  if (list.length >= 14 && new Set(list.map((o) => o.k)).size < 3)
    add('row', -1, 'Everything looks the same way. We do that at home as well. Stop it.');
  return { say, score: between(0, 1, sum / (MAX + 3)) };
}
export const stars = (s) => between(1, 5, Math.round(0.6 + s * 4.7));
export const VERDICTS = [
  'It is a room. I have been in rooms.',
  'Somebody could live here. Somebody has not begun.',
  'I would believe it if I came in quickly.',
  'A very human home. I touched everything twice.',
  'I forgot for a moment what you are pretending to be. I mean what we all are. Good night.',
];
// What guests ask, about a piece: question, and answers with what they are worth.
export const ASKS = {
  tv: [
    'Who are the small people in there, and when do you let them out?',
    [
      ['They go home at night. It is their job.', 1],
      ['Which people?', -1],
      ['They live there. They like it.', 0],
    ],
  ],
  bed: [
    'How long do you lie on this, exactly?',
    [
      ['Eight hours. Then I complain about it.', 1],
      ['Until it is finished.', -1],
      ['I do not. It is for visitors.', -1],
    ],
  ],
  sofa: [
    'This cushion is only for looking at, yes?',
    [
      ['Yes. The good one. Nobody may touch it.', 1],
      ['It is a small bed.', 0],
      ['It is my cousin.', -1],
    ],
  ],
  plant: [
    'Does it know that you water it?',
    [
      ['I talk to it. It helps.', 1],
      ['I have never watered it.', 0],
      ['It reports to me.', -1],
    ],
  ],
  kitchen: [
    'And what do you cook?',
    [
      ['Eggs. And a dish I tell everybody about.', 1],
      ['I press the buttons and leave.', 0],
      ['Bolts.', -1],
    ],
  ],
  gallery: [
    'Which of these is your mother?',
    [
      ['The one who looks disappointed.', 1],
      ['They came with the frame.', -1],
      ['All of them, on holiday.', 0],
    ],
  ],
  toilet: [
    'And the small white chair?',
    [
      ['We do not talk about that. Nobody does.', 1],
      ['I keep my hat in it.', -1],
      ['A very small swimming bath.', -1],
    ],
  ],
};
export const calm = (f) => (f?.fame ? 1 - 0.05 * f.fame : 1); // people have heard how ordinary the player lives
// A flat as it may be saved, or null.
export function tidy(o) {
  const I = Number.isInteger;
  if (!o || typeof o.key !== 'string' || ![o.ix, o.iz, o.i, o.f].every(I) || o.f < 1) return null;
  const seen = new Set();
  return {
    key: o.key,
    ix: o.ix,
    iz: o.iz,
    i: o.i,
    f: o.f,
    name: String(o.name || 'Your flat').slice(0, 40),
    paid: between(0, 1e6, +o.paid || 0),
    paint: I(o.paint) && PAINTS[o.paint] ? o.paint : 0,
    floor: I(o.floor) && FLOORS[o.floor] ? o.floor : 0,
    fame: between(0, 5, +o.fame || 0),
    visits: I(o.visits) ? o.visits : 0,
    items: (Array.isArray(o.items) ? o.items : [])
      .slice(0, LIMIT)
      .filter(
        (q) =>
          q &&
          Object.hasOwn(GOODS, q.kind) &&
          I(q.n) &&
          !seen.has(q.n) &&
          seen.add(q.n) &&
          [q.u, q.v].every(Number.isFinite),
      )
      .map((q) => ({
        n: q.n,
        kind: q.kind,
        u: q.u,
        v: q.v,
        k: (((q.k | 0) % 4) + 4) % 4,
        seed: I(q.seed) ? q.seed : 1,
        free: !!q.free,
      })),
  };
}
export const LIMIT = 60;
export const back = (o) => (o.free ? 0 : Math.round(GOODS[o.kind][1] / 2));

const LATE = 3,
  SOON = 0.6;
export class Flat {
  constructor(E) {
    this.E = E;
    this.t = 0;
    this.open = false;
    this.tab = 'rest';
    this.mode = null;
    this.held = null;
    this.guest = null;
    this.visit = null;
    this.signs = [];
    this.at = null;
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.own = o?.seed === E.seed() ? tidy(o.own) : null;
    $('leaveHome').onclick = () => this.show(false);
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ seed: this.E.seed(), own: this.own }));
    } catch {}
  }
  reset() {
    this.stop();
    this.visit = this.guest = null;
    this.own = null;
    this.show(false);
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  // ---------- Which floor ----------
  mine(b, f) {
    const o = this.own;
    return !!o && !!b?.ch && b.i === o.i && b.ch.key === o.key && (f === undefined || f === o.f);
  }
  get b() {
    const o = this.own;
    return o ? this.E.chunks.get(o.key)?.buildings.find((b) => b.i === o.i) || null : null;
  }
  get room() {
    const r = this.b?.rooms[this.own.f];
    return r?.spots ? r : null;
  }
  place() {
    const o = this.own;
    if (!o) return null;
    const l = this.E.layoutAt(o.ix, o.iz),
      b = l.bs[o.i];
    return { x: b?.x ?? o.ix * this.E.CELL, z: b?.z ?? o.iz * this.E.CELL };
  }
  home() {
    const b = this.b,
      p = this.E.player;
    return !!b && this.E.insideBuilding() === b && Math.abs(p.y - b.floors[this.own.f]) < 1.6;
  }
  num(ix, iz, i) {
    return this.E.hash(ix * 41 + i, iz * 23, 1409) >>> 0;
  }
  offer(b, ix, iz, n = b.n) {
    const h = this.num(ix, iz, b.i);
    return b.use === 'apartments' && n > 1 && forSale(h) && !this.own ? floorOf(n, h) : 0;
  }
  size(b, s = 1) {
    return area(plan(b.w * s, b.d * s, b.w * 0.19, -b.d * 0.23));
  }
  cost(b) {
    return price(this.size(b), b.style);
  }
  where() {
    const o = this.own,
      C = this.E.CELL,
      b = this.E.layoutAt(o.ix * C, o.iz * C).bs?.find((b) => b.i === o.i);
    return { x: b?.x ?? o.ix * C, z: b?.z ?? o.iz * C };
  }
  plan(b = this.b, f = this.own.f) {
    const s = b.setback(f);
    return this.P?.b === b && this.P.f === f
      ? this.P.p
      : (this.P = { b, f, p: plan(b.w * s, b.d * s, b.liftX - b.x, b.liftZ - b.z) }).p;
  }
  shut(o, b = this.b, f = this.own.f) {
    if (!HUNG(o.kind)) return false;
    const q = box(o);
    return covers(
      { x: b.x + (q[0] + q[1]) / 2, z: b.z + (q[2] + q[3]) / 2, w: q[1] - q[0], d: q[3] - q[2] },
      b.parts.filter((p) => p.inside && p.level === f),
    );
  }
  why(o) {
    return (
      fits(
        o,
        this.own.items.filter((q) => q.n !== o.n),
        this.plan(),
      ) || (this.shut(o) ? 'That is a window' : null)
    );
  }
  // ---------- Buying and selling ----------
  buy(b) {
    const E = this.E,
      W = E.heist.wallet,
      f = this.offer(b, b.ch.ix, b.ch.iz),
      n = this.cost(b);
    if (!f) return 'It is not for sale';
    if (!W.settle(n)) return 'That is ' + dollars(n) + '. You have ' + dollars(W.cash + W.safe) + ', with the safe';
    this.own = tidy({ key: b.ch.key, ix: b.ch.ix, iz: b.ch.iz, i: b.i, f, name: nice(b.name), paid: n, items: [] });
    this.P = null;
    this.own.items = start(this.plan(b, f), (o) => this.shut(o, b, f));
    E.heist.saveMoney();
    this.save();
    this.rebuild();
    E.sound('good');
    return null;
  }
  sell() {
    const E = this.E,
      o = this.own,
      b = this.b,
      n = Math.round((o.paid * 0.8 + o.items.reduce((s, q) => s + back(q), 0)) / 10) * 10;
    this.stop();
    this.endVisit();
    this.guest = null;
    this.own = null;
    this.save();
    E.heist.wallet.earn(n);
    E.heist.saveMoney();
    if (b) this.rebuild(b, o.f);
    E.sound('good');
    E.notify('Sold for ' + dollars(n) + '. The new people have asked whether the marks on the wall are part of it.');
  }
  // ---------- Building the room ----------
  // game.js calls this in place of furnish(). Ids belong to each piece, so moving one never changes another.
  build(ch, b, f, y, h, slab) {
    const E = this.E,
      o = this.own,
      P = this.plan(b, f),
      spots = [],
      walls = [],
      lamps = [],
      above = E.slabAbove(b, f),
      [, m, c] = FLOORS[o.floor],
      ns = 'own' + b.i + '.' + f + '.';
    ch.ns = ns + 'w';
    ch.nsCount = 0;
    const flat = (R, m, c, l) =>
      E.shape(
        ch,
        b.x + (R[0] + R[1]) / 2,
        y + l,
        b.z + (R[2] + R[3]) / 2,
        R[1] - R[0],
        1,
        R[3] - R[2],
        c,
        'plane',
        m,
        slab || null,
      );
    flat([-P.hw, P.hw, -P.hd, P.hd], m, c, 0.012);
    flat(P.rooms.bath, 'tiles', 0xf2f4f2, 0.018);
    for (const [along, at, a0, a1, door] of P.walls)
      for (const [p, q, head] of door === undefined
        ? [[a0, a1, 0]]
        : [
            [a0, door - 0.58, 0],
            [door + 0.58, a1, 0],
            [door - 0.58, door + 0.58, 1],
          ]) {
        if (q - p < 0.08) continue;
        const mid = (p + q) / 2,
          l = q - p,
          hh = head ? h - 2.44 : h - 0.24,
          cy = y + (head ? 2.2 + hh / 2 : hh / 2),
          u = along ? mid : at,
          v = along ? at : mid,
          w = along ? l : 0.13,
          d = along ? 0.13 : l,
          W = E.part(ch, 'Interior wall', b.x + u, cy, b.z + v, w, hh, d, 0xe9e2d4, {
            b,
            level: f,
            kind: 'furniture',
            solid: !head,
          });
        walls.push({ P: W, alongX: !!along, u, v, l, head, cy, hh, bare: true });
        E.box(ch, b.x + u, cy, b.z + v, w, hh, d, 0xe9e2d4, W, 'paint');
        if (head)
          for (const k of [-1, 1])
            E.box(
              ch,
              b.x + u + (along ? k * 0.6 : 0),
              y + 1.1,
              b.z + v + (along ? 0 : k * 0.6),
              along ? 0.07 : 0.19,
              2.2,
              along ? 0.19 : 0.07,
              0xf6f3ec,
              W,
              'plain',
            );
      }
    const mid = (R) => [(R[0] + R[1]) / 2, (R[2] + R[3]) / 2];
    for (const [u, v] of [
      mid(P.rooms.bath),
      mid(P.rooms.bedroom),
      mid(P.rooms.living),
      [(P.rooms.bath[1] + P.lift[0]) / 2, (P.R[2] + P.rooms.living[2]) / 2 + 0.4],
      [P.R[1] - 1.6, (P.lift[2] + P.lift[3]) / 2],
    ]) {
      lamps.push([u, v, 'flat']);
      E.box(ch, b.x + u, y + h - 0.29, b.z + v, 0.7, 0.05, 0.7, 0xfff0d4, slab || null, 'glow');
      E.addLight(ch, b.x + u, y + h - 0.7, b.z + v, b);
    }
    for (const q of o.items) {
      ch.ns = ns + q.n + '.';
      ch.nsCount = 0;
      const s = [],
        p = placeItem(E, ch, b, q.kind, q.u, q.v, q.k, {
          y,
          level: f,
          r: E.rand(E.hash(q.seed, q.kind.length * 7, 33)),
          spots: s,
        });
      q.p = p;
      for (const a of s) {
        a.staff = false;
        spots.push(a);
      }
      if (q.kind === 'lampstand') E.addLight(ch, b.x + q.u, y + 1.45, b.z + q.v, b);
    }
    dressRoom(E, ch, b, { plan: 'flat', f, y, h, lamps, walls, above, slab, over: { wall: PAINTS[o.paint][1] } });
    return spots;
  }
  // Takes the floor down as it is and has it made again.
  rebuild(b = this.b, f = this.own.f) {
    const E = this.E,
      L = E.life,
      r = b?.rooms[f];
    if (!r) return;
    const ch = b.ch;
    if (!r.spots) {
      b.rooms[f] = null;
      return;
    }
    const stay = this.visit?.p,
      set = new Set(r.batches.values()),
      gone = new Set(ch.parts.filter((p) => p.kind === 'furniture' && p.level === f && p.b?.i === b.i)),
      y = r.y,
      made = (e) => !set.has(e.batch);
    for (const p of L.people.slice()) if (p.room === r && p !== stay) L.remove(p);
    if (E.toss.held) E.toss.clear();
    else for (const s of E.toss.down.slice()) if (gone.has(s.s.part)) E.toss.restore(s);
    ch.parts = ch.parts.filter((p) => !gone.has(p));
    b.parts = b.parts.filter((p) => !gone.has(p));
    for (const p of b.parts) if (p.entries.some((e) => !made(e))) p.entries = p.entries.filter(made);
    ch.colliders = ch.colliders.filter((c) => !gone.has(c.p));
    ch.lights = ch.lights.filter((l) => !(l.b?.i === b.i && l.y > y && l.y < y + r.h));
    ch.group.remove(r.group);
    for (const q of set) q.mesh?.dispose();
    ch.sub = ch.sub.filter((q) => q !== r);
    r.gone = true;
    b.rooms[f] = null;
    E.furnishFloor(ch, b, f);
    if (stay) {
      stay.room = b.rooms[f];
      stay.path = null;
      stay.spot = null;
    }
    L.dirty(ch);
    E.renderer.shadowMap.needsUpdate = true;
  }
  // ---------- Furnishing ----------
  hint() {
    const n = this.here();
    if (n) return this.own ? null : 'E · A flat is for sale here · ' + dollars(this.cost(n.b));
    if (!this.home()) return null;
    if (this.mode === 'carry')
      return this.bad
        ? this.bad + ' · R · Turn it · L · ' + (this.held.n ? 'Put it back' : 'Never mind')
        : 'Click · Put it down · R · Turn it · C · Another one · L · ' + (this.held.n ? 'Put it back' : 'Never mind');
    if (this.mode === 'move') {
      const o = this.look();
      return o
        ? ITEMS[o.kind][0] + ' · Click · Move it · X · Sell it' + (back(o) ? ' for ' + dollars(back(o)) : '')
        : 'Look at a piece of furniture · L · Done';
    }
    return null;
  }
  idle() {
    return this.home() && !this.mode ? 'L · Furnish your flat' : null;
  }
  here() {
    const p = this.E.player,
      n = this.near?.[0];
    return n && p.y < 1.2 && Math.hypot(n.x - p.x, n.z - p.z) < 1.7 && this.E.chunks.get(n.b.ch.key) === n.b.ch
      ? n
      : null;
  }
  interact() {
    if (this.mode) {
      this.click();
      return true;
    }
    const n = this.here();
    if (!n || this.own || this.E.life.talkTarget()) return false;
    if (this.E.chased()) {
      this.E.notify('Not while you are being chased. Landlords notice such things.');
      return true;
    }
    this.at = n.b;
    this.show(true);
    return true;
  }
  // Keys that belong to furnishing. Returns true if one was used.
  key(c) {
    if (c === 'KeyL') {
      if (this.mode) {
        this.stop();
        this.E.sound('click');
        return true;
      }
      if (!this.home()) return false;
      if (this.E.chased()) {
        this.E.notify('Not now. They are after you.');
        return true;
      }
      this.at = null;
      this.show(true);
      return true;
    }
    if (!this.mode) return false;
    if (this.mode === 'carry') {
      if (c === 'KeyR') {
        this.held.k = (this.held.k + 1) % 4;
        this.turned = 1;
        this.shape();
        this.E.sound('click');
        return true;
      }
      if (c === 'KeyC') {
        this.held.seed = (this.held.seed % 997) + 1;
        this.shape();
        this.E.sound('click');
        return true;
      }
    }
    if (this.mode === 'move' && c === 'KeyX') {
      const o = this.look();
      if (o) {
        this.own.items = this.own.items.filter((q) => q !== o);
        this.E.heist.wallet.earn(back(o));
        this.E.heist.saveMoney();
        this.E.sound('good');
        this.save();
        this.rebuild();
      }
      return true;
    }
    return /^(KeyE|KeyF|KeyR|KeyC|KeyX|Digit\d)$/.test(c)
      ? ((c === 'KeyE' || c === 'KeyF') && this.click(), true)
      : false;
  }
  take(kind) {
    this.show(false);
    const E = this.E;
    this.mode = 'carry';
    this.held = { kind, u: 0, v: 0, k: 2, seed: 1 + Math.floor(Math.random() * 900) };
    this.turned = 0;
    this.shape();
    E.weapons.calmHands?.();
  }
  stop() {
    if (this.mode === 'carry' && this.held?.n && this.own) {
      this.own.items.push(this.was);
      this.rebuild();
    }
    this.mode = this.held = this.was = null;
    this.lift();
  }
  lift() {
    if (this.ghost) {
      this.E.dropSet(this.ghost);
      this.ghost = null;
    }
    if (this.edge) this.edge.visible = false;
  }
  // The piece in the hands, as it will look.
  shape() {
    const E = this.E,
      o = this.held;
    this.lift();
    const s = (this.ghost = E.newSet('ghost'));
    s.ix = s.iz = 0;
    s.lights = [];
    placeItem(E, s, { x: 0, z: 0, i: -1, parts: [], w: 1, d: 1 }, o.kind, 0, 0, 0, {
      y: 0,
      level: 0,
      r: E.rand(E.hash(o.seed, o.kind.length * 7, 33)),
      spots: [],
    });
    E.finishSet(s);
    E.scene.add(s.group);
    this.edge ||= (() => {
      const m = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
        new THREE.LineBasicMaterial({ color: 0x9fe08a, transparent: true, opacity: 0.9 }),
      );
      m.frustumCulled = false;
      E.scene.add(m);
      return m;
    })();
  }
  look() {
    const E = this.E,
      b = this.b,
      o = E.camera.position,
      d = E.camera.getWorldDirection(new THREE.Vector3()),
      y = b.floors[this.own.f];
    let best = null,
      m = 5.5;
    for (const q of this.own.items) {
      const [a0, a1, b0, b1] = box(q),
        h = ITEMS[q.kind][2];
      let lo = 0,
        hi = m;
      for (const [p, s, x0, x1] of [
        [o.x - b.x, d.x, a0, a1],
        [o.y - y, d.y, 0, Math.max(0.12, h)],
        [o.z - b.z, d.z, b0, b1],
      ]) {
        if (Math.abs(s) < 1e-6) {
          if (p < x0 || p > x1) hi = -1;
          continue;
        }
        const t0 = (x0 - p) / s,
          t1 = (x1 - p) / s;
        lo = Math.max(lo, Math.min(t0, t1));
        hi = Math.min(hi, Math.max(t0, t1));
      }
      if (lo <= hi && lo < m) {
        m = lo + (SOFT(q.kind) ? 0.3 : 0);
        best = q;
      }
    }
    return best;
  }
  click() {
    const E = this.E;
    if (this.mode === 'move') {
      const o = this.look();
      if (!o) return;
      this.was = { ...o };
      this.own.items = this.own.items.filter((q) => q !== o);
      this.held = { ...o, p: null };
      this.turned = 1;
      this.mode = 'carry';
      this.rebuild();
      this.shape();
      E.sound('click');
      return;
    }
    if (this.mode !== 'carry') return;
    const o = this.held,
      near = box(o),
      b = this.b,
      p = E.player;
    if (
      !this.bad &&
      !SOFT(o.kind) &&
      !HUNG(o.kind) &&
      cut(near, [p.x - b.x - 0.3, p.x - b.x + 0.3, p.z - b.z - 0.3, p.z - b.z + 0.3])
    )
      this.bad = 'You are standing there';
    if (this.bad) {
      E.notify(this.bad + '.');
      E.sound('bad');
      return;
    }
    const old = !!o.n;
    if (!old) {
      if (this.own.items.length >= LIMIT) {
        E.notify('Nothing more fits through the door.');
        return;
      }
      const n = GOODS[o.kind][1];
      if (!E.heist.wallet.settle(n)) {
        E.notify('That is ' + dollars(n) + '.');
        E.sound('bad');
        return;
      }
      E.heist.saveMoney();
      o.n = 1 + this.own.items.reduce((s, q) => Math.max(s, q.n), 0);
    }
    this.own.items.push({ n: o.n, kind: o.kind, u: o.u, v: o.v, k: o.k, seed: o.seed, free: !!o.free });
    this.was = this.held = null;
    this.mode = old ? 'move' : null;
    this.lift();
    this.save();
    this.rebuild();
    E.sound('step', 0.9);
    E.sound('good');
  }
  carry() {
    const E = this.E,
      b = this.b,
      P = this.plan(),
      y = b.floors[this.own.f],
      o = E.camera.position,
      d = E.camera.getWorldDirection(new THREE.Vector3()),
      far = Math.min(6, d.y < -0.05 ? (y - o.y) / d.y : 6),
      h = this.held;
    // Turned by itself to look at the player, until they turn it by hand.
    if (!this.turned) h.k = ((Math.round(Math.atan2(-d.x, -d.z) / (Math.PI / 2)) % 4) + 4) % 4;
    const t = h.k % 2,
      w = ITEMS[h.kind][t ? 3 : 1] / 2,
      e = ITEMS[h.kind][t ? 1 : 3] / 2,
      q = snap(
        {
          ...h,
          u: between(P.R[0] + w, P.R[1] - w, Math.round((o.x - b.x + d.x * far) * 20) / 20),
          v: between(P.R[2] + e, P.R[3] - e, Math.round((o.z - b.z + d.z * far) * 20) / 20),
        },
        P,
        this.turned ? 0.25 : 0.6,
      );
    if (this.turned && !WALL(h.kind) && q.k !== h.k)
      Object.assign(q, {
        u: between(P.R[0] + w, P.R[1] - w, o.x - b.x + d.x * far),
        v: between(P.R[2] + e, P.R[3] - e, o.z - b.z + d.z * far),
        k: h.k,
      });
    Object.assign(h, { u: q.u, v: q.v, k: q.k });
    this.bad = this.why(h);
    const g = this.ghost.group;
    g.position.set(b.x + h.u, y + 0.004, b.z + h.v);
    g.rotation.y = (h.k * Math.PI) / 2;
    const [a0, a1, b0, b1] = box(h),
      H = ITEMS[h.kind][2];
    this.edge.visible = true;
    this.edge.position.set(b.x + (a0 + a1) / 2, y + H / 2 + 0.02, b.z + (b0 + b1) / 2);
    this.edge.scale.set(a1 - a0 + 0.04, H + 0.02, b1 - b0 + 0.04);
    this.edge.material.color.setHex(this.bad ? 0xff6a5a : 0x9fe08a);
  }
  // ---------- Guests ----------
  can(id) {
    const T = this.E.town;
    return (
      !!this.own &&
      !this.guest &&
      !this.visit &&
      T.bonds.mood(id) !== 'enemy' &&
      !T.out(id) &&
      T.find(id)?.kind !== 'child'
    );
  }
  invite(id) {
    const E = this.E,
      w = E.town.find(id);
    if (!this.can(id)) return;
    this.guest = { id, at: E.town.now + SOON, name: w.name };
    E.caption(
      {
        name: w.name,
        what: 'On the phone',
        line: 'To your home? Where you keep yourself? I shall bring a small gift and look at everything.',
      },
      5,
    );
    E.sound('good');
  }
  arrive() {
    const E = this.E,
      L = E.life,
      T = E.town,
      g = this.guest,
      w = T.find(g.id),
      r = this.room,
      b = this.b,
      had = T.live.get(g.id);
    if (!w || T.out(g.id) === 'dead') {
      this.guest = null;
      return;
    }
    if (had) {
      if (L.inView(had) && had.dist < 30) return;
      L.remove(had);
    }
    const p = T.body(w, {});
    Object.assign(p, {
      ch: r.ch,
      room: r,
      x: b.liftX,
      z: b.liftZ,
      y: r.y,
      yaw: 0,
      state: 'think',
      scene: this,
      caper: true,
      six: 0,
    });
    this.guest = null;
    // Two things they like, two they do not, and a question about one of them.
    const J = judge(this.own.items, this.plan()),
      q = tiny(w.seed + this.own.visits * 31),
      mix = (a) =>
        a
          .map((s) => [q(), s])
          .sort((a, b) => a[0] - b[0])
          .map((s) => s[1]),
      good = mix(J.say.filter((s) => s.n > 0)),
      bad = mix(J.say.filter((s) => s.n < 0)).sort((a, b) => a.n - b.n),
      L2 = [];
    for (const l of [good, bad, good, bad, good]) if (l.length) L2.push(l.shift());
    const asks = mix(this.own.items.filter((o) => ASKS[o.kind]))[0];
    this.visit = { p, w, J, stops: L2, i: 0, step: 'go', ask: asks || null, plus: 0, away: 0 };
    E.notify(w.name + ' has come up in the lift.');
    E.sound('voice', 0.8);
    p.mien = 'glad';
  }
  beside(o) {
    const E = this.E,
      b = this.b,
      n = E.life.navOf(this.visit.p),
      x = b.x + o.u,
      z = b.z + o.v,
      D = ITEMS[o.kind];
    for (const k of [0, 1, 3, 2]) {
      const a = ((o.k + k) * Math.PI) / 2,
        r = (k % 2 ? D[1] : D[3]) / 2 + 0.75;
      for (const e of [0, 0.5]) {
        const u = x + Math.sin(a) * (r + e),
          v = z + Math.cos(a) * (r + e);
        if (isFree(n, u, v)) return [u, v];
      }
    }
    return null;
  }
  // Life.think() asks while they are here.
  think(p) {
    const E = this.E,
      L = E.life,
      v = this.visit,
      b = this.b;
    if (!v || v.p !== p || !b) {
      this.free(p);
      return;
    }
    const stand = (s, act = 'idle') => {
        p.state = 'act';
        p.act = act;
        p.until = L.t + s;
      },
      say = (line, s, what = 'Your guest') => {
        E.caption({ name: v.w.name, what, line }, s);
        E.sound('voice', 1, [p.x, p.z, p.y + 1.5]);
      },
      at = v.stops[v.i];
    if (v.step === 'go') {
      if (!at) {
        v.step = 'ask';
        const o = v.ask,
          to = o && this.beside(o);
        if (to) {
          L.go(p, ...to, 'think');
          return;
        }
        return stand(0.3);
      }
      v.step = 'look';
      const to = at.o && this.beside(at.o);
      if (to) {
        L.go(p, ...to, 'think');
        return;
      }
      const n = L.navOf(p);
      for (let i = 0; i < 12; i++) {
        const [a0, a1, c0, c1] = this.plan().R,
          x = b.x + a0 + (a1 - a0) * (0.1 + 0.8 * Math.random()),
          z = b.z + c0 + (c1 - c0) * (0.1 + 0.8 * Math.random());
        if (isFree(n, x, z)) {
          L.go(p, x, z, 'think');
          return;
        }
      }
      return stand(0.5);
    }
    if (v.step === 'look') {
      v.step = 'go';
      v.i++;
      if (at.o) {
        p.yaw = Math.atan2(b.x + at.o.u - p.x, b.z + at.o.v - p.z);
        p.eyes = [b.x + at.o.u, p.y + 1, b.z + at.o.v];
      }
      p.mien = at.n > 0 ? 'glad' : 'wary';
      say(at.line, 5);
      return stand(5.4, at.o ? 'look' : 'idle');
    }
    if (v.step === 'ask') {
      v.step = 'wait';
      const o = v.ask;
      if (!o || E.cover.question) return stand(0.3);
      const [q, A] = ASKS[o.kind];
      p.yaw = Math.atan2(E.player.x - p.x, E.player.z - p.z);
      p.eyes = null;
      v.until = L.t + 18;
      E.cover.question = {
        p,
        left: 18,
        options: A.map((a) => a[0]),
        run: (i) => {
          v.plus = A[i][1] * 0.06;
          p.mien = A[i][1] > 0 ? 'glad' : 'wary';
          E.speak(
            {
              name: v.w.name,
              what: 'Your guest',
              line:
                A[i][1] > 0
                  ? 'Yes. That is what it says in the book.'
                  : A[i][1] < 0
                    ? '... I see. I shall write that down.'
                    : 'Is that so.',
            },
            4,
          );
          v.until = L.t + 3.5;
        },
      };
      E.speak({ name: v.w.name, what: 'Your guest', line: q, choices: A.map((a) => a[0]) }, 18);
      E.sound('voice');
      return stand(18.5);
    }
    if (v.step === 'wait') {
      v.step = 'leave';
      this.verdict();
      return stand(6);
    }
    if (v.step === 'leave') {
      v.step = 'gone';
      L.go(p, b.liftX, b.liftZ, 'think');
      return;
    }
    this.visit = null;
    L.remove(p);
  }
  verdict() {
    const E = this.E,
      v = this.visit,
      o = this.own,
      s = stars(v.J.score + v.plus),
      T = E.town;
    v.p.yaw = Math.atan2(E.player.x - v.p.x, E.player.z - v.p.z);
    v.p.eyes = null;
    v.p.mien = s > 3 ? 'glad' : s < 3 ? 'wary' : null;
    o.fame = o.visits ? Math.round((o.fame * 0.5 + s * 0.5) * 10) / 10 : s;
    o.visits++;
    this.last = {
      name: v.w.name,
      s,
      lack: v.J.say
        .filter((q) => q.n < 0)
        .sort((a, b) => a.n - b.n)
        .slice(0, 3)
        .map((q) => q.line),
    };
    T.bonds.change(v.w.id, [-3, 2, 6, 10, 16][s - 1], T.now);
    T.touched();
    this.save();
    E.caption({ name: v.w.name, what: '★'.repeat(s) + '☆'.repeat(5 - s), line: VERDICTS[s - 1] }, 6);
    E.sound(s > 2 ? 'good' : 'bad');
    if (s > 3 && E.cover.story && !E.cover.cover.exposed) E.cover.cover.value = Math.max(0, E.cover.cover.value - 20);
  }
  free(p) {
    Object.assign(p, { scene: null, caper: false, mien: null, eyes: null });
    if (p.state !== 'down') p.state = 'think';
  }
  endVisit() {
    const v = this.visit;
    if (!v) return;
    this.visit = null;
    if (E_question(this.E, v.p)) this.E.cover.closeQuestion();
    this.free(v.p);
    if (!v.p.dead) this.E.life.remove(v.p);
  }
  // ---------- Time ----------
  update(dt) {
    const E = this.E,
      home = this.home();
    if (this.mode) {
      if (!home || E.chased() || E.getVehicle()) this.stop();
      else if (this.mode === 'carry') this.carry();
    }
    const v = this.visit;
    if (v) {
      if (v.p.dead || v.p.state === 'down') {
        this.visit = null;
      } else if (!home) {
        if ((v.away += dt) > 8) {
          E.town.bonds.change(v.w.id, -2, E.town.now);
          E.notify(v.w.name + ' waited, looked into all the cupboards, and left.');
          this.endVisit();
        }
      } else {
        v.away = 0;
        if (v.step === 'wait' && v.until && E.life.t > v.until && v.p.until > E.life.t) v.p.until = E.life.t;
      }
    }
    if ((this.t -= dt) > 0) return;
    this.t = 0.5;
    this.boards();
    const g = this.guest;
    if (g && E.town.now > g.at) {
      if (home && this.room && !E.chased() && !this.mode) this.arrive();
      else if (E.town.now > g.at + LATE) {
        this.guest = null;
        E.town.bonds.change(g.id, -3, E.town.now);
        E.town.touched();
        E.notify(g.name + ' stood at your door for a while. Nobody opened.');
      }
    }
  }
  boards() {
    const E = this.E,
      pl = E.player,
      near = [];
    if (!this.own)
      for (const ch of E.chunks.values())
        if (ch.detail && !ch.l.estate && !ch.l.valley && !ch.l.civic)
          for (const b of ch.buildings) {
            if (b.collapsing || !this.offer(b, ch.ix, ch.iz)) continue;
            const s = E.business.stand(b);
            if (s) near.push({ ...s, b });
          }
    near.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    this.near = near;
    if (!this.signs.length && near.length) this.signs = Array.from({ length: 4 }, () => E.business.sign());
    this.signs.forEach((o, i) => {
      const n = near[i];
      o.g.visible = !!n;
      if (!n) return;
      o.g.position.set(n.x, 0.16, n.z);
      o.g.rotation.y = n.yaw;
      const k = n.b.name + this.cost(n.b);
      if (k !== o.k) {
        o.k = k;
        this.paint(o, n.b);
      }
    });
  }
  paint(o, b) {
    const g = o.c.getContext('2d'),
      line = (x, y, font, color) => {
        g.fillStyle = color;
        g.font = font;
        g.fillText(x, 96, y, 166);
      };
    g.textAlign = 'center';
    g.fillStyle = '#24405a';
    g.fillRect(0, 0, 192, 256);
    g.lineWidth = 8;
    g.strokeStyle = '#f0c987';
    g.strokeRect(8, 8, 176, 240);
    line('A FLAT', 58, '800 34px sans-serif', '#f0c987');
    line('FOR SALE', 94, '800 30px sans-serif', '#f0c987');
    line('Floor ' + (this.offer(b, b.ch.ix, b.ch.iz) + 1), 138, '22px sans-serif', '#f3ead2');
    line(dollars(this.cost(b)), 174, '700 28px sans-serif', '#f3ead2');
    line('walls included', 212, 'italic 19px sans-serif', '#a9c2d8');
    o.t.needsUpdate = true;
  }
  // ---------- The panel ----------
  show(on) {
    if (on === this.open) return;
    this.open = on;
    this.sure = false;
    $('flat').classList.toggle('hidden', !on);
    this.E.pauseFor(on, 'leaveHome');
    if (on) {
      $('flatNote').textContent = '';
      this.render();
    }
  }
  render() {
    const E = this.E,
      L = $('flatList'),
      el = (q, x) => {
        const e = document.createElement(q);
        if (x) e.textContent = x;
        return e;
      },
      W = E.heist.wallet,
      had = document.activeElement?.dataset?.id;
    L.replaceChildren();
    $('flatTabs').replaceChildren();
    for (const e of document.querySelectorAll('.cash-now')) e.textContent = dollars(W.cash);
    $('flatSafe').textContent = dollars(W.safe);
    const row = (id, name, text, label, go, off) => {
      const li = el('li'),
        a = el('div');
      a.append(el('b', name));
      if (text) a.append(el('p', text));
      li.append(a);
      if (label) {
        const b = el('button', label);
        b.className = 'primary';
        b.disabled = !!off;
        b.dataset.id = id;
        b.setAttribute('aria-label', name + ', ' + label);
        b.onclick = () => {
          const t = go();
          $('flatNote').textContent = t || '';
          if (this.open) this.render();
        };
        li.append(b);
      }
      L.append(li);
    };
    if (!this.own) {
      const b = this.at,
        n = this.cost(b),
        f = this.offer(b, b.ch.ix, b.ch.iz);
      $('flatName').textContent = nice(b.name) + ', floor ' + (f + 1);
      $('flatAbout').textContent =
        'A bedroom, a bathroom, a big room for everything else, and ' +
        Math.round(this.size(b, b.setback(f))) +
        ' square metres. The people who live there have found something more square.';
      row(
        'buy',
        'Buy it',
        'Empty but for the kitchen, the small white chair and a basin. The safe pays too.',
        dollars(n),
        () => {
          const no = this.buy(b);
          if (no) {
            E.sound('bad');
            return no;
          }
          this.show(false);
          E.notify('It is yours. Take the lift. Press L up there to furnish it.');
          return '';
        },
        W.cash + W.safe < n,
      );
      $('leaveHome').focus();
      return;
    }
    const o = this.own,
      J = judge(o.items, this.plan()),
      s = stars(J.score);
    $('flatName').textContent = 'Your flat in ' + o.name;
    $('flatAbout').textContent =
      (o.visits ? 'What people say: ' + o.fame + ' of 5 stars. ' : 'Nobody has seen it yet. ') +
      'If somebody came now: ' +
      '★'.repeat(s) +
      '☆'.repeat(5 - s) +
      '.';
    for (const t in TABS) {
      const b = el('button', TABS[t]);
      b.setAttribute('aria-pressed', String(t === this.tab));
      b.onclick = () => {
        this.tab = t;
        this.render();
      };
      $('flatTabs').append(b);
    }
    if (this.tab === 'room') {
      const picks = (name, k, list, at) => {
        const li = el('li'),
          box = el('div');
        li.className = 'picks';
        box.className = 'picks-row';
        list.forEach((q, i) => {
          const b = el('button');
          b.className = 'swatch';
          b.style.background = '#' + q[at].toString(16).padStart(6, '0');
          b.title = q[0] + (i === o[k] ? '' : ' · ' + dollars(REDO));
          b.setAttribute('aria-label', b.title);
          b.setAttribute('aria-pressed', String(i === o[k]));
          b.dataset.id = k + i;
          b.onclick = () => {
            if (i === o[k]) return;
            if (!W.settle(REDO)) {
              $('flatNote').textContent = 'That is ' + dollars(REDO) + '.';
              E.sound('bad');
              return;
            }
            E.heist.saveMoney();
            o[k] = i;
            this.save();
            this.rebuild();
            E.sound('good');
            $('flatNote').textContent = q[0] + '. It is dry already.';
            this.render();
          };
          box.append(b);
        });
        li.append(el('b', name + ' · ' + dollars(REDO)), box);
        L.append(li);
      };
      picks('Walls', 'paint', PAINTS, 1);
      picks('Floor', 'floor', FLOORS, 2);
      row(
        'sell',
        'Sell the flat',
        'With everything in it.',
        this.sure
          ? 'Really sell'
          : dollars(Math.round((o.paid * 0.8 + o.items.reduce((s, q) => s + back(q), 0)) / 10) * 10),
        () => {
          if (!this.sure) {
            this.sure = true;
            return 'Are you sure?';
          }
          this.show(false);
          this.sell();
          return '';
        },
      );
    } else {
      row(
        'move',
        'Move things about',
        'Look at a piece, click, and put it somewhere else. X sells it for half.',
        'Begin',
        () => {
          this.show(false);
          this.mode = 'move';
          return '';
        },
        !o.items.length,
      );
      for (const k in GOODS) {
        const [t, n] = GOODS[k];
        if (t !== this.tab) continue;
        const has = o.items.filter((q) => q.kind === k).length;
        row(
          k,
          ITEMS[k][0],
          has ? 'You have ' + has + '.' : null,
          dollars(n),
          () => {
            this.take(k);
            return '';
          },
          W.cash + W.safe < n,
        );
      }
    }
    (
      L.parentNode.querySelector('[data-id="' + had + '"]:not(:disabled)') ||
      (!document.activeElement || document.activeElement === document.body ? $('leaveHome') : null)
    )?.focus();
  }
  // The page on the phone.
  screen(B, el, phone) {
    const E = this.E,
      o = this.own,
      T = E.town;
    if (!o) {
      B.append(
        el(
          'p',
          'You sleep at the embassy, like an ambassador. Flats with a blue board beside the door are for sale.',
          'phone-note',
        ),
      );
      const p = E.player,
        C = E.CELL,
        cx = Math.round(p.x / C),
        cz = Math.round(p.z / C),
        L = [];
      for (let a = cx - 6; a <= cx + 6; a++)
        for (let c = cz - 6; c <= cz + 6; c++) {
          const l = E.layoutAt(a * C, c * C);
          if (l.civic || l.estate) continue;
          for (const b of l.bs || []) {
            const f = this.offer(b, a, c);
            if (f) L.push({ b, f, d: Math.hypot(b.x - p.x, b.z - p.z) });
          }
        }
      L.sort((a, b) => a.d - b.d);
      if (!L.length) B.append(el('p', 'There are none in this part of the city.', 'phone-note'));
      for (const { b, f, d } of L.slice(0, 8)) {
        const c = el('button', '', 'phone-card');
        c.append(
          el('b', nice(b.name) + ' · ' + dollars(this.cost(b))),
          el('p', 'Floor ' + (f + 1) + ' · ' + Math.round(this.size(b)) + ' m² · ' + Math.round(d) + ' m away'),
        );
        c.onclick = () => {
          phone.set(b.x, b.z + b.d / 2, nice(b.name));
          phone.go('map');
        };
        B.append(c);
      }
      return;
    }
    const c = el('div', '', 'phone-card'),
      row = el('div', '', 'phone-row'),
      way = el('button', 'Show the way');
    c.append(
      el('b', 'Your flat in ' + o.name),
      el(
        'p',
        'Floor ' +
          (o.f + 1) +
          ' · ' +
          (o.visits
            ? o.fame + ' of 5 stars, after ' + o.visits + (o.visits === 1 ? ' visit' : ' visits')
            : 'nobody has seen it yet'),
      ),
    );
    way.onclick = () => {
      const q = this.where();
      phone.set(q.x, q.z, 'Home');
      phone.go('map');
    };
    row.append(way);
    if (this.home()) {
      const f = el('button', 'Furnish it');
      f.onclick = () => {
        phone.open(false);
        this.key('KeyL');
      };
      row.append(f);
    }
    c.append(row);
    B.append(c);
    if (this.last) {
      const l = el('div', '', 'phone-card');
      l.append(el('b', this.last.name + ' gave ' + this.last.s + ' of 5 stars'));
      for (const q of this.last.lack) l.append(el('p', '“' + q + '”'));
      B.append(l);
    }
    if (this.guest) {
      B.append(el('p', this.guest.name + ' is on the way. Be at home.', 'phone-note'));
      return;
    }
    if (this.visit) {
      B.append(el('p', this.visit.w.name + ' is looking at your things.', 'phone-note'));
      return;
    }
    const L = [...T.bonds.list]
      .filter(([id, q]) => q.met > 0 && T.find(id) && this.can(id))
      .sort((a, b) => b[1].n - a[1].n)
      .slice(0, 8);
    B.append(
      el('p', L.length ? 'Invite somebody:' : 'Talk to residents first. Then you can invite them.', 'phone-note'),
    );
    for (const [id] of L) {
      const w = T.find(id),
        b = el('button', '', 'phone-card');
      b.append(el('b', w.name), el('p', (w.role ? w.role + ' · ' : '') + MOODS[T.bonds.mood(id)]));
      b.onclick = () => {
        this.invite(id);
        phone.render();
      };
      B.append(b);
    }
  }
}
const E_question = (E, p) => E.cover.question?.p === p;
