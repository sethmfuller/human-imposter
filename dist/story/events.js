// What is on: every day has one event. A street market, a parade, a run through the city, football at Sunbreak Field; which day has which follows from the seed.
// EVENTS, STALLS, FLOATS, SIGNS, programme(), week(), venue(), shopper(), line(), field(), places() and medal() are pure and tested in tests/. Fest runs the event of the day through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { circuit, track, spot, nth } from '../sports/race.js';
import { TEAMS, Football } from '../sports/football.js';
import { MIDDLE, OUT } from '../world/stadium.js';
import { turning } from '../people/bearing.js';
import { paced, tread } from '../people/onfoot.js';
import { Band, compose, bar } from '../audio/tunes.js';
import { side } from '../audio/acoustics.js';
const CELL = 54,
  TAU = Math.PI * 2,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  rnd = (a, b) => a + Math.random() * (b - a),
  pickOf = (L, r) => L[Math.floor(r * L.length) % L.length];
const stream = (s) => {
  let a = (s * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// from, to: hours, for the market and the crowd. at: when it begins for good (the whistle, the first drum). An hour is a minute.
export const EVENTS = {
  market: {
    name: 'Street market',
    icon: 'M',
    from: 9,
    at: 9,
    to: 15,
    say: 'Stalls, bread, flowers, and things that humans are said to have owned.',
  },
  parade: {
    name: 'The parade',
    icon: 'P',
    from: 12.4,
    at: 13,
    to: 16.6,
    say: 'A band, two floats and a very large balloon. Everybody walks behind it, and nobody knows why.',
  },
  marathon: {
    name: 'The Long Run',
    icon: 'R',
    from: 9.4,
    at: 10,
    to: 13.4,
    say: 'Everybody runs in a circle and comes back. Anybody may join in at the start.',
  },
  match: {
    name: 'Football',
    icon: 'F',
    from: 14.2,
    at: 14.5,
    to: 18.6,
    say: TEAMS[0].name + ' against ' + TEAMS[1].name + ' at Sunbreak Field. One ball for all of them. Free seats.',
  },
};
const KINDS = Object.keys(EVENTS);
// Every four days bring each event once, in another order.
export function programme(day, seed = 0) {
  const w = Math.floor(day / 4),
    r = stream(w * 97 + seed * 13 + 5),
    L = KINDS.slice();
  for (let i = 3; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [L[i], L[k]] = [L[k], L[i]];
  }
  return L[((day % 4) + 4) % 4];
}
export const week = (day, seed = 0, n = 5) =>
  Array.from({ length: n }, (_, i) => ({ day: day + i, kind: programme(day + i, seed) }));
// Where along a street something is: [x, z] s metres from the middle of block i, off metres to the side (south or east).
export const along = (v, s, off = 0) =>
  v.axis === 'x' ? [v.i * CELL + s, (v.line + 0.5) * CELL + off] : [(v.line + 0.5) * CELL + off, v.i * CELL + s];
// Where it takes place. open(axis,line,i): is there a street that can be closed; plain(ix,iz): an ordinary block. Null if there is no room this time.
export function venue(kind, day, seed, open, plain) {
  const r = stream(day * 31 + seed * 7 + KINDS.indexOf(kind) * 101 + 3),
    L = [];
  if (kind === 'match') return { x: MIDDLE.x, z: MIDDLE.z };
  if (kind === 'marathon') {
    for (let n = 0; n < 30; n++) {
      const i = Math.floor(r() * 6) - 3,
        j = Math.floor(r() * 3);
      const C = circuit(i, j, open, r, [2, 2]);
      if (C) {
        const T = track(C, CELL, { top: 9, grip: 30 });
        if (T.long > 520 && T.long < 1100) return { T, x: T.start[0], z: T.start[1] };
      }
    }
    return null;
  }
  const n = kind === 'market' ? 1 : 4,
    ways = (a, l, i) =>
      a === 'x'
        ? [open('x', l, i), open('x', l, i + 1), open('z', i, l), open('z', i, l + 1)]
        : [open('z', l, i), open('z', l, i + 1), open('x', i, l), open('x', i, l + 1)];
  for (const axis of ['x', 'z'])
    for (let line = axis === 'x' ? -1 : -4; line <= (axis === 'x' ? 2 : 3); line++)
      for (let i = axis === 'x' ? -4 : -1; i <= (axis === 'x' ? 5 - n : 4 - n); i++) {
        let ok = true;
        for (let k = 0; k < n && ok; k++) {
          ok = open(axis, line, i + k);
          if (ok && kind === 'market')
            for (const e of [0, 1]) ok &&= axis === 'x' ? plain(i, line + e) : plain(line + e, i);
        }
        // Whoever drives must still get away at both ends.
        if (
          ok &&
          ways(axis, line, i - 1).filter(Boolean).length >= 3 &&
          ways(axis, line, i + n - 1).filter(Boolean).length >= 3
        )
          L.push({ axis, line, i, n });
      }
  if (!L.length) return null;
  const v = pickOf(L, r()),
    [x, z] = along(v, ((v.n - 1) * CELL) / 2);
  return { ...v, x, z, long: v.n * CELL };
}

// ---------- The market ----------
export const STALLS = [
  {
    id: 'fruit',
    name: 'Fruit',
    c: 0xc8402c,
    sells: 'an apple',
    price: 2,
    feed: 2,
    say: 'It is red all the way round. We have checked each one.',
  },
  {
    id: 'bread',
    name: 'Bread',
    c: 0xe0a52c,
    sells: 'a pretzel',
    price: 3,
    feed: 3,
    say: 'It was a straight line. Then somebody panicked.',
  },
  {
    id: 'flowers',
    name: 'Flowers',
    c: 0xd98aa0,
    sells: 'a bunch of flowers',
    price: 6,
    gift: true,
    say: 'You give them to somebody. They thank you, and then the flowers die. It is a custom.',
  },
  {
    id: 'soup',
    name: 'Hot soup',
    c: 0x7a4a9a,
    sells: 'a cup of soup',
    price: 4,
    feed: 4,
    say: 'Careful, it is hot. That is on purpose.',
  },
  {
    id: 'curios',
    name: 'Human things',
    c: 0x2f6a8a,
    sells: 'a human souvenir',
    price: 12,
    calm: 20,
    say: 'Genuine human object. We do not know what it did. They all had one.',
  },
  {
    id: 'cheese',
    name: 'Cheese',
    c: 0x3a8a5a,
    sells: 'a piece of cheese',
    price: 4,
    feed: 3,
    say: 'It is old milk. No, do not leave. It is expensive old milk.',
  },
];
export const SPACING = 6.4,
  ACROSS = 3.95;
export const place = (k) => [((k % 6) - 2.5) * SPACING, k < 6 ? -ACROSS : ACROSS];
// Somebody at the market t seconds in: from stall to stall, looking for a while at each. {s, off, yaw, v, act}, along the street and across; yaw 0 looks towards +off.
export function shopper(n, t) {
  const T = 17,
    N = (x) => {
      const q = Math.sin(n * 91.7 + x * 37.3) * 43758.5453;
      return q - Math.floor(q);
    },
    at = (k) => {
      let c = Math.floor(N(-1) * 6);
      for (let i = 0; i <= k; i++) c += Math.floor(N(i) * 5) - 2;
      c = ((c % 10) + 10) % 10;
      c = c > 5 ? 10 - c : c;
      return [(c - 2.5) * SPACING + (N(k + 0.3) - 0.5) * 2, (N(k + 0.6) < 0.5 ? -1 : 1) * (1.9 + N(k + 0.9) * 0.35)];
    };
  t += N(-2) * T;
  const k = Math.floor(t / T),
    u = t - k * T,
    a = at(k - 1),
    b = at(k),
    l = Math.hypot(b[0] - a[0], b[1] - a[1]),
    g = u * 1.15;
  if (g < l)
    return {
      s: a[0] + ((b[0] - a[0]) * g) / l,
      off: a[1] + ((b[1] - a[1]) * g) / l,
      yaw: Math.atan2(b[0] - a[0], b[1] - a[1]),
      v: 1.15,
      act: 'idle',
    };
  return {
    s: b[0],
    off: b[1],
    yaw: b[1] > 0 ? 0 : Math.PI,
    v: 0,
    act: pickOf(['look', 'browse', 'idle', 'phone', 'order'], N(k + 0.2)),
  };
}

// ---------- The parade ----------
export const PACE = 1.3,
  LONG = 74,
  BEAT = 60 / 96; // metres a second; how long the whole thing is; a step
export const FLOATS = [
    { id: 'kettle', back: 26, long: 6.4, name: 'The Kettle' },
    { id: 'hand', back: 56, long: 6.4, name: 'The Hand' },
  ],
  BALLOON = 44;
export const SIGNS = [
  'THIS IS A SIGN',
  'WE ARE WALKING',
  'HOORAY (APPROVED)',
  'I LIKE WEATHER',
  'MORE TUESDAYS',
  'LEGS: TWO',
];
// Who walks where: [what they are, metres behind the first, metres to the side, what they carry].
export function line() {
  const L = [['major', 0, 0, 'baton']],
    row = (k, s, offs, what) =>
      offs.forEach((o, i) => L.push([k, s, o, Array.isArray(what) ? what[i % what.length] : what]));
  row('band', 3.2, [-1.8, 0, 1.8], ['drum', 'bass', 'drum']);
  row('band', 5.6, [-1.8, 0, 1.8], 'horn');
  row('band', 8, [-1.8, 0, 1.8], 'horn');
  row('band', 10.4, [-1.8, 0, 1.8], 'flute');
  row('kid', 14, [-1.6, 0, 1.6], 'balloon');
  row('kid', 16.2, [-1.6, 0, 1.6], 'flag');
  row('dancer', 34, [-1.6, 0, 1.6], null);
  row('dancer', 36.6, [-1.6, 0, 1.6], null);
  for (const [s, o] of [
    [41, -2.4],
    [41, 2.4],
    [47, -2.4],
    [47, 2.4],
  ])
    L.push(['rope', s, o, 'rope']);
  row('walker', 64, [-1.7, 0, 1.7], 'sign');
  row('walker', 67, [-1.7, 0, 1.7], 'sign');
  row('walker', 70, [-1.2, 1.2], null);
  return L;
}

// ---------- The run ----------
export const RUNNERS = 26;
// How fast somebody runs, and beside which line. The best need two minutes, the last nearly three.
export const field = (n, day = 0) => {
  const r = stream(n * 17 + day * 331 + 9);
  return {
    v: 4.5 + 2.1 * r() ** 1.4,
    off: ((n % 4) - 1.5) * 1.15 + (r() - 0.5) * 0.5,
    back: Math.floor(n / 4) * 1.5,
    burst: r(),
  };
};
// Metres run t seconds after the shot: nobody runs evenly, and everybody is slower at the end than they had planned.
export const ran = (f, t) =>
  t <= 0
    ? -f.back
    : f.v * (t * 1.03 - (t * t) / 6200) + Math.sin(t * 0.11 + f.burst * 20) * 3 * Math.min(1, t / 20) - f.back;
export const places = (mine, others) => 1 + others.filter((o) => o > mine).length;
export const medal = (p) =>
  p === 1
    ? { name: 'the gold one', cash: 300 }
    : p === 2
      ? { name: 'the silver one', cash: 180 }
      : p === 3
        ? { name: 'the brown one', cash: 100 }
        : p <= 10
          ? { name: 'a ribbon', cash: 40 }
          : { name: 'a banana', cash: 0 };

// ---------- In the world ----------
// People with a place in the event: they exist while the player is near, and appear only where nobody is looking.
class Cast {
  constructor(E) {
    this.E = E;
    this.list = [];
  }
  add(o) {
    this.list.push(o);
    return o;
  }
  put(p, q, dt) {
    const was = p.state;
    p.x = q.x;
    p.z = q.z;
    p.y = q.y ?? 0.16;
    p.v = q.v || 0;
    p.speed = Math.max(1.1, p.v);
    // In step with the music, with steps as long as that takes.
    if (q.ph !== undefined) {
      p.ph = q.ph;
      p.tread = paced(p, p.v * 2 * BEAT);
    } else tread(p, dt);
    p.act = q.act || 'idle';
    p.yaw = dt ? turning(p.yaw, q.yaw, dt, q.v > 2 ? 6 : 3.4, q.v > 2 ? 7 : 4) : q.yaw;
    return was;
  }
  update(t, dt, force = false) {
    const E = this.E,
      L = E.life,
      pl = E.player;
    let made = 0;
    for (const o of this.list) {
      if (o.lost) continue;
      let p = o.p;
      if (p && (p.state !== 'beam' || p.fest !== this || !L.people.includes(p))) {
        o.p = null;
        o.lost = true;
        p.fest = p.game = p.prop = null;
        continue;
      }
      const q = o.at(t);
      if (!q) {
        if (p) {
          this.free(o);
          o.lost = true;
        } else o.lost = true;
        continue;
      }
      const d = Math.hypot(q.x - pl.x, q.z - pl.z),
        far = o.r || 78;
      if (p) {
        if (d > far + 14 && !L.inView(p)) {
          L.remove(p);
          o.p = null;
        } else {
          this.put(p, q, dt);
          p.dist = d;
        }
        continue;
      }
      if (
        d > far ||
        made > 5 ||
        L.people.length > L.max - 8 ||
        Math.abs(pl.y) > 30 ||
        (!force && d < 46 && L.inView({ x: q.x, y: q.y ?? 0.16, z: q.z }))
      )
        continue;
      if (o.room && E.blocked(q.x, (q.y ?? 0.16) + 0.1, q.z, 0.24)) {
        o.lost = true;
        continue;
      }
      p = L.person({ six: 0, ...o.who });
      if (o.dress) Object.assign(p, { hat: null, over: null, coat: null, skirt: null, print: 0, extra: 0 });
      o.dress?.(p);
      Object.assign(
        p,
        {
          state: 'beam',
          fest: this,
          game: o.moves ? this : null,
          room: null,
          ch: E.chunkAt(q.x, q.z),
          bag: null,
          dog: null,
          dist: d,
          until: 1e9,
        },
        o.more || {},
      );
      this.put(p, q, 0);
      L.people.includes(p) || L.people.push(p);
      o.p = p;
      if (!force) made++;
    }
  }
  // Back to being an ordinary passer-by.
  free(o) {
    const p = o.p;
    if (!p) return;
    o.p = null;
    p.fest = p.game = p.prop = null;
    p.jog = false;
    p.number = 0;
    if (p.state === 'beam') {
      p.ch = this.E.chunkAt(p.x, p.z) || p.ch;
      p.state = 'think';
    }
  }
  end() {
    for (const o of this.list) this.free(o);
    this.list = [];
  }
  drop() {
    const L = this.E.life;
    for (const o of this.list) if (o.p && L.people.includes(o.p)) L.remove(o.p);
    this.list = [];
  }
  scare(x, z, r) {
    for (const o of this.list)
      if (o.p && Math.hypot(o.p.x - x, o.p.z - z) < r) {
        const p = o.p;
        this.free(o);
        o.lost = true;
        p.y = p.y > 0.5 ? 0.16 : p.y;
      }
  }
}
// The numbers on their backs and chests, all in one mesh.
class Numbers {
  constructor(scene) {
    const c = document.createElement('canvas');
    c.width = c.height = 1024;
    const g = c.getContext('2d');
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 84px sans-serif';
    for (let i = 0; i < 64; i++) {
      const x = (i % 8) * 128 + 64,
        y = Math.floor(i / 8) * 128 + 64;
      g.fillStyle = '#f6f2e8';
      g.fillRect(x - 64, y - 64, 128, 128);
      g.fillStyle = '#1b2226';
      g.fillText(i, x, y + 6, 112);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.9 });
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        'attribute float num;\n' +
        s.vertexShader.replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n vMapUv=(vec2(mod(num,8.),7.-floor(num/8.))+uv)/8.;',
        );
    };
    this.num = new THREE.InstancedBufferAttribute(new Float32Array(128), 1);
    const geo = new THREE.PlaneGeometry(0.24, 0.21);
    geo.setAttribute('num', this.num);
    this.mesh = new THREE.InstancedMesh(geo, m, 128);
    this.mesh.frustumCulled = false;
    this.mesh.count = 0;
    this.n = 0;
    this.a = new THREE.Matrix4();
    scene.add(this.mesh);
  }
  add(T, n) {
    for (const b of [0, 1]) {
      if (this.n >= 128) return;
      this.a.makeRotationY(b ? Math.PI : 0);
      this.a.setPosition(0, 0.27, b ? -0.172 : 0.178);
      this.a.premultiply(T);
      this.mesh.setMatrixAt(this.n, this.a);
      this.num.array[this.n++] = n % 64;
    }
  }
  flush() {
    if (!this.n && !this.mesh.count) return;
    this.mesh.count = this.n;
    this.n = 0;
    this.mesh.instanceMatrix.needsUpdate = true;
    this.num.needsUpdate = true;
  }
}
const $ = (id) => document.getElementById(id),
  el = (t, x = '', c = '') => {
    const e = document.createElement(t);
    if (x !== '') e.textContent = x;
    if (c) e.className = c;
    return e;
  },
  hhmm = (h) => Math.floor(h) + ':' + String(Math.round((h % 1) * 60) % 60).padStart(2, '0');
const KEY = 'human-imposter-events-v1',
  BAR = 12;
export class Fest {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.calm = location.hash === '#dev';
    this.cast = new Cast(E);
    this.ball = new Football(E);
    this.day = null;
    this.set = null;
    this.g = null;
    this.band = null;
    this.flowers = false;
    this.run = null;
    this.hidden = [];
    this.done = new Set();
    let s = null;
    try {
      s = JSON.parse(localStorage.getItem(KEY));
    } catch {}
    this.best = Number.isInteger(s?.best) && s.best > 0 ? s.best : 0;
    this.medals = Number.isInteger(s?.medals) ? s.medals : 0;
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ best: this.best, medals: this.medals }));
    } catch {}
  }
  get kind() {
    return this.on?.kind || null;
  }
  // What is on today, and where.
  today(day = this.E.town.day) {
    const E = this.E;
    if (this.plan?.day === day && this.plan.seed === E.seed()) return this.plan;
    const kind = programme(day, E.seed()),
      v = venue(kind, day, E.seed() % 9973, ...this.ask);
    return (this.plan = { day, seed: E.seed(), kind, v });
  }
  get ask() {
    const E = this.E;
    return [
      (a, l, i) => E.festRoad(a, l, i),
      (x, z) => {
        const l = E.layoutAt(x * CELL, z * CELL);
        return !l.estate && !l.valley && !l.civic && !l.station && !l.camp;
      },
    ];
  }
  begin(kind = null, skip = 0) {
    const E = this.E,
      T = this.today();
    let v = T.v;
    if ((kind && kind !== T.kind) || !v) {
      kind ||= T.kind;
      for (let d = 0; d < 9 && !(v = venue(kind, d, E.seed() % 9973, ...this.ask)); d++);
    }
    kind ||= T.kind;
    if (!v) return false;
    this.end();
    const D = EVENTS[kind],
      o = (this.on = {
        kind,
        v,
        D,
        t: skip - (D.at - D.from) * 60,
        long: (D.to - D.from) * 60,
        shut: new Set(),
        told: false,
      });
    o.t0 = o.t;
    const near = this.dist() < 110;
    if (kind === 'market' || kind === 'parade')
      for (let k = 0; k < v.n; k++) o.shut.add(v.axis + ',' + v.line + ',' + (v.i + k));
    if (kind === 'marathon')
      for (let s = 0; s < v.T.long; s += 9) {
        const q = spot(v.T, s),
          a = Math.abs(Math.sin(q.yaw)) > 0.7 ? 'x' : 'z',
          l = Math.round((a === 'x' ? q.z : q.x) / CELL - 0.5),
          i = Math.round((a === 'x' ? q.x : q.z) / CELL);
        if (Math.abs((a === 'x' ? q.z : q.x) - (l + 0.5) * CELL) < 1) o.shut.add(a + ',' + l + ',' + i);
      }
    // Traffic that nobody sees is gone by now; the rest drives on.
    const L = E.life;
    for (const c of L.cars.slice())
      if (
        !c.turn &&
        this.shut(c.axis, c.line, Math.round(c.s / CELL)) &&
        !c.unit &&
        !c.works &&
        !c.own &&
        c.type !== 'tram' &&
        !c.wreck &&
        !c.empty &&
        c !== E.rides.car &&
        (!near || !L.inView({ x: c.x, y: 0, z: c.z }))
      )
        L.cars.splice(L.cars.indexOf(c), 1);
    this[kind + '_begin']?.(o, v);
    return true;
  }
  dist() {
    const p = this.E.player,
      v = this.on?.v;
    if (!v) return 1e9;
    if (v.axis) {
      const s = clamp((v.axis === 'x' ? p.x : p.z) - v.i * CELL, -CELL / 2, (v.n - 0.5) * CELL),
        [x, z] = along(v, s);
      return Math.hypot(p.x - x, p.z - z);
    }
    return Math.hypot(p.x - v.x, p.z - v.z);
  }
  shut(axis, line, i) {
    return !!this.on && this.on.shut.has(axis + ',' + line + ',' + i);
  }
  // Whether nobody may cross here now, because something long goes past.
  holds(I, K) {
    const o = this.on;
    if (!o || !o.shut.size || o.kind === 'market') return false;
    const x = (I - 0.5) * CELL,
      z = (K - 0.5) * CELL,
      v = o.v;
    if (o.kind === 'parade') {
      const s = (v.axis === 'x' ? x : z) - v.i * CELL,
        l = v.axis === 'x' ? z : x;
      if (Math.abs(l - (v.line + 0.5) * CELL) > 1 || s < -CELL / 2 - 1 || s > (v.n - 0.5) * CELL + 1) return false;
      const h = this.head(o.t);
      return h > s - 16 && h - LONG < s + 9;
    }
    return o.leads?.some((q) => Math.hypot(q.x - x, q.z - z) < 30) || false;
  }
  // Sets near a place, for walls and floors (localChunks() in collision.js).
  near(x, z) {
    return this.set && Math.hypot(x - this.set.l.x, z - this.set.l.z) < 150 ? [this.set] : [];
  }
  end() {
    const E = this.E,
      o = this.on;
    if (!o) return;
    this.cast.end();
    if (o.kind === 'match') this.ball.stop();
    this.clear();
    this.on = null;
    this.run = null;
    this.panel();
  }
  clear() {
    const E = this.E;
    if (this.set) {
      E.scene.remove(this.set.group);
      E.dropSet(this.set);
      this.set = null;
    }
    if (this.g) {
      E.scene.remove(this.g);
      this.g.traverse((m) => {
        m.geometry?.dispose();
        if (m.material?.map && m.material.own) {
          m.material.map.dispose();
          m.material.dispose();
        }
      });
      this.g = null;
    }
    for (const p of this.hidden) if (p.ch && E.chunks.get(p.ch.key) === p.ch) E.claim(p, false);
    this.hidden = [];
    if (this.bus) {
      const b = this.bus;
      b.gain.setTargetAtTime(0, this.c.currentTime, 0.1);
      setTimeout(() => b.disconnect(), 800);
      this.bus = this.band = null;
    }
  }
  reset() {
    this.end();
    this.cast.drop();
    this.day = null;
    this.plan = null;
    this.flowers = false;
  }
  // Something bad happened there: whoever is near runs, and the rest goes on.
  fright(x, z, r) {
    if (!this.on) return;
    this.cast.scare(x, z, r);
    this.ball.scare?.(x, z, r);
  }
  // The player stands among people who came for the same thing: nobody looks twice.
  get among() {
    return (
      (!!this.on && this.dist() < (this.on.kind === 'match' ? OUT.x : this.on.kind === 'marathon' ? 0 : 14)) ||
      !!this.run
    );
  }
  get easy() {
    return this.among ? 0.5 : 1;
  }
  get runs() {
    return !!this.run;
  }
  // Every frame.
  update(dt) {
    const E = this.E,
      L = E.life,
      h = L.hour,
      day = E.town.day,
      T = this.on;
    if (!T) {
      if (this.ball.g || this.ball.near(90))
        this.ball.update(dt) === 'goal' && E.notify('It is in. Nobody saw it, so it does not count.');
      if (this.calm || E.atWar || E.fold?.on || this.day === day) return;
      const p = this.today(day),
        D = EVENTS[p.kind];
      if (!p.v || h < D.from) {
        return;
      }
      this.day = day;
      if (h >= D.to - 0.3) return;
      if (this.begin(p.kind)) this.on.t += (h - D.from) * 60;
      return;
    }
    T.t += dt;
    if (!this.calm && (E.atWar || E.fold?.on)) {
      this.end();
      return;
    }
    // Somebody slept or the clock was changed.
    if (!this.calm) {
      const w = (h - T.D.at) * 60;
      if (Math.abs(w - T.t) > 12 && T.kind !== 'match') {
        if (h < T.D.from || h > T.D.to) {
          this.end();
          return;
        }
        T.t = w;
      }
    }
    const d = this.dist();
    if (!T.told && d < 70 && E.player.y > -1 && E.player.y < 12) {
      T.told = true;
      E.notify(T.D.name + ' · ' + T.D.say);
    }
    // What stands in the street, while somebody is near to see it.
    if (d < 135 && !this.set && !this.g && T.kind !== 'match') {
      this[T.kind + '_build'](T, T.v);
    } else if (d > 170 && (this.set || this.g)) this.clear();
    if (this.set || this.g) this.cars(T);
    this[T.kind + '_step'](T, dt, d);
    if (this.on) this.cast.update(T.t, dt, T.force);
    if (this.on && T.t > T.t0 + T.long + 60) this.end();
  }
  // Parked cars were moved away in the night.
  cars(T) {
    if (T.kind === 'marathon' || (this.tidy = (this.tidy || 0) - 1) > 0) return;
    this.tidy = 20;
    const E = this.E,
      v = T.v;
    if (!v.axis) return;
    for (const ch of E.chunks.values()) {
      if (!ch.detail) continue;
      for (const p of ch.cars) {
        if (p.occupied || !p.alive) continue;
        const s = (v.axis === 'x' ? p.x : p.z) - v.i * CELL,
          o = (v.axis === 'x' ? p.z : p.x) - (v.line + 0.5) * CELL;
        if (Math.abs(o) < 6 && s > -24 && s < (v.n - 1) * CELL + 24) {
          E.claim(p, true);
          this.hidden.push(p);
        }
      }
    }
  }
  group() {
    const g = (this.g = new THREE.Group());
    g.name = 'Event';
    this.E.scene.add(g);
    return g;
  }
  // Boards across the street: closed for today.
  barrier(v, s, dir) {
    const E = this.E,
      ch = this.set,
      a = v.axis === 'x';
    for (const o of [-3.6, 0, 3.6]) {
      const [x, z] = along(v, s, o),
        w = a ? 0.1 : 2.6,
        d = a ? 2.6 : 0.1,
        p = E.part(ch, 'Barrier', x, 0.55, z, w, 1.1, d, 0xf0ece0, { kind: 'prop' });
      for (const y of [0.45, 0.95])
        for (let k = 0; k < 5; k++) {
          const q = (k - 2) * 0.52;
          E.box(
            ch,
            a ? x : x + q,
            y,
            a ? z + q : z,
            a ? 0.06 : 0.52,
            0.18,
            a ? 0.52 : 0.06,
            k % 2 ? 0xc8402c : 0xf4f1e6,
            p,
            'plain',
          );
        }
      for (const k of [-1.1, 1.1])
        E.box(ch, a ? x : x + k, 0.5, a ? z + k : z, a ? 0.5 : 0.06, 1.0, a ? 0.06 : 0.5, 0x6b6f72, p, 'metal');
    }
    const [x, z] = along(v, s, 0);
    E.sign(
      ch,
      'CLOSED FOR FUN',
      x - (a ? dir * 0.07 : 0),
      1.32,
      z - (a ? 0 : dir * 0.07),
      2.3,
      0.42,
      '#8f2a20',
      '#fff3dc',
      a ? (-dir * Math.PI) / 2 : dir > 0 ? Math.PI : 0,
    );
  }

  // ----- Market -----
  market_begin(o, v) {
    const f = (s) => (v.axis === 'x' ? s.yaw : Math.PI / 2 - s.yaw);
    STALLS.concat(STALLS).forEach((S, k) => {
      const [s, off] = place(k),
        [x, z] = along(v, s, off * 1.33);
      this.cast.add({
        who: { role: 'Trader' },
        more: { stall: S },
        at: () => ({
          x,
          z,
          y: 0.03,
          yaw: v.axis === 'x' ? (off < 0 ? 0 : Math.PI) : off < 0 ? Math.PI / 2 : -Math.PI / 2,
          act: ['serve', 'idle', 'stock', 'gesture'][Math.floor(o.t / 11 + k * 1.7) % 4],
        }),
        dress: (p) => {
          p.over?.set?.(S.c);
        },
      });
    });
    for (let n = 0; n < 30; n++)
      this.cast.add({
        who: n % 7 === 3 ? { kid: true } : {},
        moves: true,
        at: (t) => {
          const q = shopper(n + this.E.town.day * 50, t + 600),
            [x, z] = along(v, q.s, q.off);
          return { x, z, y: 0.03, yaw: f(q), v: q.v, act: q.act };
        },
      });
  }
  market_build(o, v) {
    const E = this.E,
      ch = (this.set = E.newSet('event')),
      a = v.axis === 'x';
    ch.l = { x: v.x, z: v.z, park: false, under: true, bs: [], theme: { name: 'Market', kind: 'color' } };
    this.barrier(v, -22.5, -1);
    this.barrier(v, 22.5, 1);
    o.at = [];
    STALLS.concat(STALLS).forEach((S, k) => {
      const [s, off] = place(k),
        e = Math.sign(off),
        [x, z] = along(v, s, off),
        W = 2.7,
        D = 1.15,
        p = E.part(ch, 'Market stall', x, 0.5, z, a ? W : D, 1, a ? D : W, S.c, { kind: 'prop' }),
        at = (u, y, q, w, h, d, c, g = 'box', m = 'plain', tilt = 0) => {
          const [X, Z] = along(v, s + u, off + q * e);
          return E.shape(ch, X, y, Z, a ? w : d, h, a ? d : w, c, g, m, p, a ? tilt * e : 0, 0, a ? 0 : -tilt * e);
        };
      at(0, 0.86, 0, W, 0.07, D, 0x9b7550, 'box', 'wood');
      at(0, 0.45, -0.5, W, 0.8, 0.05, S.c, 'box', 'fabric');
      for (const u of [-1.28, 1.28])
        for (const q of [-0.52, 0.55])
          at(u, q < 0 ? 1.15 : 1.3, q, 0.06, q < 0 ? 2.3 : 2.6, 0.06, 0x6b4a34, 'box', 'wood');
      for (let i = 0; i < 9; i++)
        at((i - 4) * 0.33, 2.42, -0.12, 0.33, 0.05, 1.75, i % 2 ? 0xf4efe2 : S.c, 'box', 'fabric', 0.17);
      for (let i = 0; i < 9; i++)
        at((i - 4) * 0.33, 2.18, -0.98, 0.33, 0.24, 0.04, i % 2 ? 0xf4efe2 : S.c, 'box', 'fabric');
      this.goods(S, at, k);
      const yaw = a ? (off < 0 ? 0 : Math.PI) : off < 0 ? Math.PI / 2 : -Math.PI / 2,
        [X, Z] = along(v, s, off - e * 1.01);
      E.sign(ch, S.name.toUpperCase(), X, 2.18, Z, 1.5, 0.2, '#fff6e2', '#3a2a20', yaw, p);
      E.addLight(ch, x, 2.1, z);
      const [bx, bz] = along(v, s, off - e * 0.75);
      o.at.push({ S, x: bx, z: bz, k });
    });
    // Coloured pennants from side to side.
    for (let i = 0; i < 7; i++)
      for (let k = 0; k < 17; k++) {
        const u = (k / 16) * 2 - 1,
          y = 5.1 - 0.75 * (1 - u * u),
          s = (i - 3) * 6.4 + 3.2,
          [X, Z] = along(v, s, u * 6.6);
        if (k % 16)
          E.shape(
            ch,
            X,
            y - 0.16,
            Z,
            a ? 0.02 : 0.24,
            0.3,
            a ? 0.24 : 0.02,
            pickOf([0xc8402c, 0xe0a52c, 0x3a8a5a, 0x2f6fae, 0xf4efe2], ((k * 7 + i * 3) % 5) / 5),
            'cone',
            'fabric',
            null,
            Math.PI,
          );
        if (k < 16) {
          const [a1, b1] = along(v, s, (u + 1 / 16) * 6.6);
          E.shape(
            ch,
            a1,
            5.1 - 0.75 * (1 - (u + 1 / 16) ** 2),
            b1,
            a ? 0.015 : 0.84,
            0.015,
            a ? 0.84 : 0.015,
            0x2b2f32,
            'box',
            'plain',
          );
        } else
          for (const e of [-1, 1]) {
            const [a1, b1] = along(v, s, e * 6.6);
            E.shape(ch, a1, 2.6, b1, 0.07, 5.2, 0.07, 0x6b6f72, 'cyl', 'metal');
          }
      }
    E.finishSet(ch);
    E.scene.add(ch.group);
  }
  // What lies on the counter.
  goods(S, at, k) {
    const n = stream(k * 37 + (S.c % 997));
    if (S.id === 'fruit' || S.id === 'cheese')
      for (let b = 0; b < 4; b++) {
        const u = -1 + b * 0.67,
          c = S.id === 'fruit' ? [0xc23a2c, 0x7fa83c, 0xe59a2c, 0xd9c23a][b] : 0;
        at(u, 0.93, -0.05, 0.58, 0.1, 0.8, 0xb58a58, 'box', 'wood');
        if (c)
          for (let i = 0; i < 14; i++)
            at(
              u - 0.2 + (i % 4) * 0.135,
              1.01 + Math.floor(i / 12) * 0.08,
              -0.32 + ((Math.floor(i / 4) * 0.17) % 0.68),
              0.13,
              0.13,
              0.13,
              c,
              'ball',
            );
        else
          for (let i = 0; i < 3; i++)
            at(
              u + (n() - 0.5) * 0.1,
              1.06,
              -0.28 + i * 0.26,
              0.34 - n() * 0.1,
              0.15,
              0.22,
              [0xe8c65a, 0xf0dfa8, 0xd99a3a][i],
              i === 1 ? 'cyl' : 'box',
            );
      }
    else if (S.id === 'bread') {
      for (let i = 0; i < 22; i++)
        at(
          -1.1 + (i % 11) * 0.22,
          0.97 + n() * 0.05,
          -0.25 + Math.floor(i / 11) * 0.42,
          0.19,
          0.12,
          0.34 + n() * 0.1,
          [0xb9793a, 0xa5652c, 0xcf9550][i % 3],
          'ball',
        );
      for (let i = 0; i < 6; i++) at(-0.75 + i * 0.3, 1.55, 0.45, 0.24, 0.24, 0.06, 0x9a5a2a, 'ring');
    } else if (S.id === 'flowers')
      for (let i = 0; i < 9; i++) {
        const u = -1.1 + i * 0.275,
          q = i % 2 ? -0.28 : 0.2;
        at(u, 1.0, q, 0.2, 0.24, 0.2, 0x8a9aa0, 'cyl', 'metal');
        for (let j = 0; j < 7; j++)
          at(
            u + (n() - 0.5) * 0.22,
            1.28 + n() * 0.14,
            q + (n() - 0.5) * 0.22,
            0.1,
            0.09,
            0.1,
            [0xe05a6a, 0xf0c23a, 0xf4efe6, 0xb06ac8, 0xe88a3a][(i + (j % 2)) % 5],
            'ball',
          );
        at(u, 1.18, q, 0.2, 0.16, 0.2, 0x4e7a3a, 'ball');
      }
    else if (S.id === 'soup') {
      for (const u of [-0.75, 0.05]) {
        at(u, 1.12, 0, 0.5, 0.46, 0.5, 0xb9bec0, 'cyl', 'chrome');
        at(u, 1.36, 0, 0.44, 0.02, 0.44, u < 0 ? 0xc85a2a : 0x8a9a3a, 'cyl');
      }
      for (let i = 0; i < 10; i++)
        at(0.6 + (i % 5) * 0.12, 0.97 + Math.floor(i / 5) * 0.13, 0.1, 0.09, 0.12, 0.09, 0xf4efe2, 'cyl');
    } else
      for (let i = 0; i < 15; i++) {
        const u = -1.15 + (i % 8) * 0.33,
          q = i < 8 ? -0.25 : 0.22,
          g = ['box', 'cyl', 'ball', 'cone', 'ring'][Math.floor(n() * 5)],
          s = 0.14 + n() * 0.14;
        at(
          u,
          0.9 + s * 0.6,
          q,
          s,
          s * 1.3,
          s * (g === 'ring' ? 0.6 : 1),
          [0xb0823a, 0x6a7f8a, 0xc8402c, 0xe9e4d6, 0x3a5a7a, 0x20262a][Math.floor(n() * 6)],
          g,
          n() < 0.4 ? 'metal' : 'plain',
        );
      }
  }
  market_step(o, dt) {
    if (o.t > (o.D.to - o.D.at) * 60 && this.gone(1)) {
      this.news('market');
      this.end();
    }
  }
  // Nobody takes a street apart while somebody looks at it, but nobody waits for ever either.
  gone(k = 1) {
    const E = this.E,
      d = this.dist();
    return (
      d > 70 ||
      (!E.life.inView({ x: this.on.v.x, y: 1, z: this.on.v.z }) && d > 24) ||
      this.on.t > (this.on.D.to - this.on.D.at) * 60 + 50 * k
    );
  }
  news(kind, o = {}) {
    const v = this.on.v;
    this.E.paper.log(kind, o, v.x, v.z);
  }

  // ----- Parade -----
  head(t) {
    return -CELL / 2 + 14 + Math.max(0, t) * PACE + LONG * 0.0;
  }
  parade_begin(o, v) {
    const E = this.E,
      ends = (v.n - 0.5) * CELL - 4,
      yaw = v.axis === 'x' ? Math.PI / 2 : 0,
      col = [0xb3261e, 0xf0ede4];
    o.ends = ends;
    // The first stands LONG metres into the street, the last at its beginning.
    const s0 = -CELL / 2 + 4 + LONG;
    this.head = (t) => s0 + Math.max(0, t) * PACE;
    line().forEach(([k, back, off, prop], i) => {
      const kid = k === 'kid';
      this.cast.add({
        who: kid ? { kid: true } : {},
        moves: true,
        more: { prop, sign: SIGNS[i % SIGNS.length], march: k },
        at: (t) => {
          const s = this.head(t) - back;
          if (s > ends) return null;
          const [x, z] = along(v, s, off),
            go = t > 0;
          return {
            x,
            z,
            y: 0.03,
            yaw,
            v: go ? PACE : 0,
            ph: go && k !== 'dancer' ? (t / (2 * BEAT)) * TAU : undefined,
            act: go ? 'idle' : k === 'dancer' ? 'dance' : ['idle', 'chat', 'look'][i % 3],
          };
        },
        dress: (p) => {
          if (k === 'band' || k === 'major') {
            p.top.set(k === 'major' ? 0xf0ede4 : col[0]);
            p.sleeve.copy(p.top);
            p.bottom.set(col[1]);
            p.shin.copy(p.bottom);
            p.shoe?.set?.(0x17191b);
            p.hat = new THREE.Color(k === 'major' ? 0xf0ede4 : 0x8a1a14);
            p.plume = true;
            p.style = null;
          } else if (k === 'rope') {
            p.top.set(0x2f6fae);
            p.sleeve.copy(p.top);
          } else if (k === 'dancer') {
            p.top.set(pickOf([0xe0a52c, 0xe05a8a, 0x3aa88a], off / 3.3 + 0.5));
            p.sleeve.copy(p.top);
            p.bottom.copy(p.top);
          }
        },
      });
    });
    // Those who came to watch.
    for (let s = -CELL / 2 + 8; s < (v.n - 0.5) * CELL - 8; s += 2.1)
      for (const e of [-1, 1]) {
        const m = (((s + CELL / 2) % CELL) + CELL) % CELL;
        if (m < 9 || m > CELL - 9 || Math.abs((Math.sin(s * 12.9 + e * 4) * 43758) % 1) > 0.62) continue;
        const n = Math.abs((Math.sin(s * 7.7 + e) * 4375) % 1),
          [x, z] = along(v, s, e * (6.65 + n * 0.9));
        this.cast.add({
          who: n < 0.16 ? { kid: true } : {},
          room: true,
          r: 46,
          at: (t) => {
            const d = this.head(t) - s,
              by = d > -14 && d < LONG + 8;
            return {
              x,
              z,
              y: 0.16,
              yaw: v.axis === 'x' ? (e < 0 ? 0 : Math.PI) : e < 0 ? Math.PI / 2 : -Math.PI / 2,
              act:
                t < 0
                  ? ['idle', 'chat', 'phone', 'look'][Math.floor(n * 37) % 4]
                  : by
                    ? ['clap', 'wave', 'cheer', 'clap', 'photo', 'watchStand'][Math.floor(n * 97) % 6]
                    : d > LONG
                      ? 'chat'
                      : ['watchStand', 'look', 'idle'][Math.floor(n * 37) % 3],
            };
          },
        });
      }
    o.song = compose('march', 5);
    o.next = null;
  }
  parade_build(o, v) {
    const E = this.E,
      ch = (this.set = E.newSet('event'));
    ch.l = { x: v.x, z: v.z, park: false, under: true, bs: [], theme: { name: 'Parade', kind: 'color' } };
    this.barrier(v, -CELL / 2 + 2 - 1.5 + 6, -1);
    this.barrier(v, (v.n - 0.5) * CELL - 6.5 + 4, 1);
    E.finishSet(ch);
    E.scene.add(ch.group);
    const g = this.group(),
      M = (c, r = 0.7, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }),
      mesh = (to, geo, m, x, y, z, sx = 1, sy = sx, sz = sx) => {
        const q = new THREE.Mesh(geo, m);
        q.position.set(x, y, z);
        q.scale.set(sx, sy, sz);
        q.castShadow = q.receiveShadow = true;
        to.add(q);
        return q;
      },
      box = new THREE.BoxGeometry(1, 1, 1),
      cyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 28),
      ball = new THREE.SphereGeometry(0.5, 32, 20);
    o.floats = FLOATS.map((F, i) => {
      const f = new THREE.Group();
      g.add(f);
      const base = M(i ? 0x2f6fae : 0xc23a2c),
        frill = M(0xf4efe2),
        gold = M(0xe0a83a, 0.35, 0.5);
      mesh(f, box, base, 0, 0.72, 0, 3.1, 0.75, F.long);
      mesh(f, box, frill, 0, 1.13, 0, 3.25, 0.08, F.long + 0.15);
      mesh(f, box, M(0x1b1e20), 0, 0.28, 0, 2.6, 0.3, F.long - 0.6);
      for (let k = 0; k < 13; k++)
        for (const e of [-1, 1]) mesh(f, ball, k % 2 ? gold : frill, e * 1.57, 0.95, ((k - 6) * F.long) / 13, 0.22);
      for (const e of [-1, 1])
        for (const z of [-1.9, 1.9]) {
          const w = mesh(f, cyl, M(0x17191b), e * 1.35, 0.36, z, 0.72, 0.3, 0.72);
          w.rotation.z = Math.PI / 2;
        }
      if (!i) {
        const c = M(0xb9c4c8, 0.18, 0.9);
        mesh(f, ball, c, 0, 2.35, -0.5, 2.5, 2.2, 2.5);
        mesh(f, cyl, c, 0, 3.42, -0.5, 1.1, 0.14, 1.1);
        mesh(f, ball, M(0x17191b), 0, 3.62, -0.5, 0.34);
        const s = mesh(f, new THREE.CylinderGeometry(0.16, 0.3, 1.5, 18), c, 0, 2.75, 1.0);
        s.rotation.x = 0.85;
        const h = mesh(f, new THREE.TorusGeometry(1.15, 0.09, 10, 30, Math.PI), M(0x17191b), 0, 2.9, -0.5);
        h.rotation.y = Math.PI / 2;
        o.spout = f;
      } else {
        const c = M(0xe9b48c, 0.75);
        mesh(f, box, c, 0, 2.3, -0.4, 1.7, 1.7, 0.75);
        mesh(f, cyl, frill, 0, 1.4, -0.4, 1.35, 0.5, 1.0);
        for (let k = 0; k < 5; k++) {
          const q = mesh(
            f,
            new THREE.CapsuleGeometry(0.19, 1.0 - Math.abs(k - 1.6) * 0.13, 6, 14),
            c,
            -0.66 + k * 0.33,
            3.55 - Math.abs(k - 1.6) * 0.12,
            -0.4,
          );
          q.rotation.z = (2 - k) * 0.07;
        }
        const t = mesh(f, new THREE.CapsuleGeometry(0.22, 0.7, 6, 14), c, 1.15, 2.55, -0.4);
        t.rotation.z = -0.75;
        o.wave = f;
      }
      return Object.assign(f, { F });
    });
    // A human, as they remember one, eight metres tall and full of air.
    const B = (o.balloon = new THREE.Group());
    g.add(B);
    const skin = M(0xf0b890, 0.35),
      blue = M(0x3f7ac0, 0.35),
      eye = M(0x17191b, 0.3),
      white = M(0xf6f4ee, 0.35);
    mesh(B, ball, blue, 0, 0, 0, 3.5, 3.9, 2.9);
    mesh(B, ball, skin, 0, 3.0, 0, 3.1, 3.0, 2.9);
    for (const e of [-1, 1]) {
      mesh(B, ball, white, e * 0.62, 3.35, 1.18, 0.72, 0.86, 0.5);
      mesh(B, ball, eye, e * 0.62, 3.35, 1.4, 0.34, 0.42, 0.25);
      const a = mesh(B, new THREE.CapsuleGeometry(0.48, 1.7, 8, 16), blue, e * 2.1, 0.55, 0);
      a.rotation.z = e * (e > 0 ? 2.4 : 0.9);
      mesh(B, ball, skin, e * (e > 0 ? 2.95 : 3.0), e > 0 ? 1.55 : -0.35, 0, 1.05);
      const l = mesh(B, new THREE.CapsuleGeometry(0.6, 1.3, 8, 16), M(0x7a5a3a, 0.4), e * 0.9, -2.4, 0);
      l.rotation.z = e * 0.18;
      mesh(B, ball, skin, e * 1.58, 3.0, 0, 0.5, 0.8, 0.5);
    }
    const smile = mesh(B, new THREE.TorusGeometry(0.72, 0.09, 10, 26, Math.PI), eye, 0, 2.72, 1.22);
    smile.rotation.z = Math.PI;
    smile.rotation.x = 0.1;
    mesh(B, ball, M(0x5a3a22, 0.6), 0, 4.05, -0.15, 2.9, 1.5, 2.8);
    const hat = mesh(B, cyl, M(0x20262a, 0.5), 0, 4.95, 0, 1.7, 1.0, 1.7);
    mesh(B, cyl, hat.material, 0, 4.5, 0, 2.7, 0.12, 2.7);
    const rope = M(0xd8d2c0);
    o.ropes = [0, 1, 2, 3].map(() => {
      const r = mesh(g, cyl, rope, 0, 0, 0, 0.03, 1, 0.03);
      r.castShadow = false;
      return r;
    });
    o.riders = [];
    for (const [i, F] of FLOATS.entries())
      for (const [u, w] of [
        [-1.05, 2.2],
        [1.05, 2.2],
        [-1.0, -2.6],
        [1.0, -2.6],
      ]) {
        const s = F.back;
        o.riders.push(1);
        this.cast.add({
          who: u > 0 && w < 0 ? { kid: true } : {},
          r: 70,
          at: (t) => {
            const h = this.head(t) - s + w;
            if (this.head(t) - s > o.ends + 60 || !o.floats) return null;
            const [x, z] = along(v, h, u);
            return {
              x,
              z,
              y: 1.19,
              yaw: (v.axis === 'x' ? Math.PI / 2 : 0) + (u > 0 ? -1 : 1) * (v.axis === 'x' ? -1 : 1) * -1.0,
              act: t > 0 ? ['wave', 'cheer', 'wave', 'clap'][(i + Math.floor(t / 7 + u * 2 + 4)) % 4] : 'idle',
            };
          },
        });
      }
  }
  parade_step(o, dt, d) {
    const E = this.E,
      v = o.v,
      yaw = v.axis === 'x' ? Math.PI / 2 : 0,
      t = o.t,
      pl = E.player;
    if (t > 0 && !o.began) {
      o.began = true;
      if (d < 80) E.sound('whistle', 0.7 * E.nearness(...along(v, this.head(0))), along(v, this.head(0)));
    }
    if (o.floats && this.g) {
      for (const f of o.floats) {
        let s = this.head(t) - f.F.back;
        const over = s - o.ends;
        if (over > 0) s = o.ends + over * (1 + Math.min(2, over * 0.1));
        const [x, z] = along(v, s);
        f.position.set(x, 0.02 + Math.sin(t * 2.1 + f.F.back) * 0.012, z);
        f.rotation.y = yaw;
        f.visible = over < 70;
        // They are solid enough to be pushed aside by.
        const u = (pl.x - x) * Math.cos(yaw) - (pl.z - z) * Math.sin(yaw),
          w = (pl.x - x) * Math.sin(yaw) + (pl.z - z) * Math.cos(yaw);
        if (
          f.visible &&
          pl.y < 1.2 &&
          pl.y > -1 &&
          !E.getVehicle() &&
          Math.abs(u) < 1.9 &&
          Math.abs(w) < f.F.long / 2 + 0.35
        ) {
          const a = 1.9 - Math.abs(u),
            b = f.F.long / 2 + 0.35 - Math.abs(w),
            e = a < b ? [Math.sign(u) || 1, 0, a] : [0, Math.sign(w) || 1, b],
            X = (e[0] * Math.cos(yaw) + e[1] * Math.sin(yaw)) * e[2],
            Z = (-e[0] * Math.sin(yaw) + e[1] * Math.cos(yaw)) * e[2];
          if (!E.blocked(pl.x + X, pl.y + 0.1, pl.z + Z, 0.3)) {
            pl.x += X;
            pl.z += Z;
          }
        }
      }
      const s = this.head(t) - BALLOON,
        [x, z] = along(v, s),
        up = o.t > 0 && s > o.ends ? (s - o.ends) * 1.6 : 0,
        B = o.balloon;
      B.position.set(x + Math.sin(t * 0.5) * 0.25, 10.4 + Math.sin(t * 0.8) * 0.25 + up, z);
      B.rotation.set(Math.sin(t * 0.6) * 0.05, yaw + Math.sin(t * 0.23) * 0.12, Math.sin(t * 0.47) * 0.06);
      B.visible = up < 90;
      const R = [
          [41, -2.4],
          [41, 2.4],
          [47, -2.4],
          [47, 2.4],
        ],
        A = new THREE.Vector3(),
        C = new THREE.Vector3(),
        Y = new THREE.Vector3(0, 1, 0);
      R.forEach(([b, q], i) => {
        const [a, c] = along(v, this.head(t) - b, q);
        A.set(a, 1.25, c);
        C.set(x + (a - x) * 0.35, 8.2, z + (c - z) * 0.35);
        const m = o.ropes[i],
          l = A.distanceTo(C);
        m.visible = up === 0;
        m.position.copy(A).add(C).multiplyScalar(0.5);
        m.scale.set(0.03, l, 0.03);
        m.quaternion.setFromUnitVectors(Y, C.sub(A).normalize());
      });
    }
    this.play(o, t, d, dt);
    if (this.head(t) - LONG > o.ends + 8 && this.gone()) {
      this.news('parade');
      this.end();
    }
  }
  // The band is heard from where it walks.
  play(o, t, d, dt) {
    const E = this.E,
      A = E.speakers?.(),
      pl = E.player,
      over = this.head(t) - 10 > o.ends;
    if (!A || t <= 0 || d > 150 || over) {
      if (this.bus) {
        this.bus.gain.setTargetAtTime(0, this.c.currentTime, 0.4);
        if (over) {
          this.bus = this.band = null;
        }
      }
      return;
    }
    const [c, out] = A;
    if (!this.bus) {
      this.c = c;
      this.bus = c.createGain();
      this.bus.gain.value = 0;
      this.cut = c.createBiquadFilter();
      this.cut.type = 'lowpass';
      this.pan = c.createStereoPanner();
      this.bus.connect(this.cut).connect(this.pan).connect(out);
      this.band = new Band(c, this.bus);
      o.next = null;
    }
    const [x, z] = along(o.v, this.head(t) - 6),
      m = Math.hypot(x - pl.x, z - pl.z),
      in_ = E.indoors() || pl.y < -1;
    this.bus.gain.setTargetAtTime((0.85 / (1 + (m / 16) ** 1.5)) * (in_ ? 0.25 : 1), c.currentTime, 0.15);
    this.cut.frequency.setTargetAtTime(in_ ? 500 : Math.max(900, 15000 / (1 + m / 22)), c.currentTime, 0.15);
    this.pan.pan.setTargetAtTime(side(x - pl.x, z - pl.z, pl.yaw), c.currentTime, 0.1);
    const S = o.song,
      one = S.beat * S.beats;
    if (o.next === null || Math.abs(o.zero - (c.currentTime - t)) > 0.3) {
      o.next = Math.max(0, Math.ceil(t / one));
      o.zero = c.currentTime - t;
    }
    while (o.next * one < t + 1.2) {
      const at = o.zero + o.next * one;
      if (at > c.currentTime - 0.05)
        for (const n of bar(S, o.next % S.bars))
          this.band.play(n, Math.max(c.currentTime + 0.01, at + n.t * S.beat), S.beat);
      o.next++;
    }
  }

  // ----- The run -----
  marathon_begin(o, v) {
    const E = this.E,
      T = v.T,
      day = E.town.day;
    o.field = Array.from({ length: RUNNERS }, (_, n) => ({ n, ...field(n, day) }));
    o.done = [];
    for (const f of o.field)
      this.cast.add({
        who: {},
        moves: true,
        r: 85,
        more: { jog: true, number: f.n + 2, sport: true },
        at: (t) => {
          const s = ran(f, t);
          if (s > T.long + 6 + (f.n % 7) * 1.2) return null;
          const q = spot(T, s, f.off),
            L = T.long;
          return {
            x: q.x,
            z: q.z,
            y: 0.03,
            yaw: q.yaw + Math.PI,
            v: t > 0 ? (s > L ? 1.6 : f.v) : 0,
            act: t < -6 ? ['idle', 'look', 'yoga', 'chat'][f.n % 4] : 'idle',
          };
        },
        dress: (p) => {
          p.top.set(pickOf([0xc8402c, 0x2f6fae, 0xe0a52c, 0x3a8a5a, 0xf0ede4, 0x7a4a9a], f.burst));
          p.bottom.set(pickOf([0x17191b, 0x27405c, 0x4a4d50], (f.burst * 7) % 1));
          p.shin.copy(p.skin);
          p.sleeve.copy(p.skin);
          p.coat = p.skirt = null;
        },
      });
    for (let s = 0; s < T.long; s += 3.1)
      for (const e of [-1, 1]) {
        const n = Math.abs((Math.sin(s * 5.1 + e * 2) * 4375) % 1),
          near = Math.min(s, T.long - s) < 26;
        if (n > (near ? 0.72 : 0.16)) continue;
        const q = spot(T, s, e * (6.8 + n * 0.8)),
          a = spot(T, s, 0);
        this.cast.add({
          who: n < 0.03 ? { kid: true } : {},
          room: true,
          r: 46,
          at: (t) => {
            const c = o.leads?.some((l) => Math.hypot(l.x - q.x, l.z - q.z) < 14);
            return {
              x: q.x,
              z: q.z,
              y: 0.16,
              yaw: Math.atan2(a.x - q.x, a.z - q.z),
              act: c
                ? ['clap', 'cheer', 'wave'][Math.floor(n * 997) % 3]
                : ['watchStand', 'look', 'phone', 'idle'][Math.floor(n * 997) % 4],
            };
          },
        });
      }
  }
  marathon_build(o, v) {
    const E = this.E,
      ch = (this.set = E.newSet('event')),
      T = v.T,
      q = spot(T, 0),
      a = Math.abs(Math.sin(q.yaw)) > 0.7,
      yaw = q.yaw;
    ch.l = { x: v.x, z: v.z, park: false, under: true, bs: [], theme: { name: 'Run', kind: 'color' } };
    const p = E.part(ch, 'Start and finish', q.x, 4.7, q.z, a ? 0.5 : 12, 1.1, a ? 12 : 0.5, 0xc23a2c, {
      kind: 'prop',
      solid: false,
    });
    E.box(ch, q.x, 4.7, q.z, a ? 0.4 : 12.4, 1.0, a ? 12.4 : 0.4, 0xc23a2c, p, 'fabric');
    for (const f of [0, Math.PI])
      E.sign(
        ch,
        f ? 'START' : 'FINISH · WELL DONE, LEGS',
        q.x + Math.sin(yaw + f) * 0.23,
        4.7,
        q.z + Math.cos(yaw + f) * 0.23,
        9,
        0.8,
        '#c23a2c',
        '#fff3dc',
        yaw + f,
        p,
      );
    for (const e of [-1, 1]) {
      const s = spot(T, 0, e * 6.3),
        c = E.part(ch, 'Arch', s.x, 2.3, s.z, 0.5, 4.6, 0.5, 0xc23a2c, { kind: 'prop' });
      E.shape(ch, s.x, 2.35, s.z, 0.55, 4.7, 0.55, 0xf4efe2, 'cyl', 'fabric', c);
    }
    for (let k = 0; k < 24; k++) {
      const s = spot(T, 0, (k - 11.5) * 0.5);
      E.box(
        ch,
        s.x,
        0.03,
        s.z,
        a ? (k % 2 ? 0.3 : 0.3) : 0.5,
        0.012,
        a ? 0.5 : 0.3,
        k % 2 ? 0x17191b : 0xf4f1e6,
        null,
        'marking',
      );
    }
    for (const g of T.gates)
      for (const e of [-1, 1]) {
        const s = spot(T, g - 12, e * 5.4);
        E.shape(ch, s.x, 0.35, s.z, 0.36, 0.66, 0.36, 0xe07a2c, 'cone', 'plain');
      }
    E.finishSet(ch);
    E.scene.add(ch.group);
  }
  marathon_step(o, dt, d) {
    const E = this.E,
      T = o.v.T,
      t = o.t,
      pl = E.player;
    o.leads = t > -8 ? o.field.filter((f) => ran(f, t) < T.long).map((f) => spot(T, ran(f, t), f.off)) : [];
    if (t > 0 && !o.began) {
      o.began = true;
      if (d < 80) {
        E.sound('whistle', 0.8, [o.v.x, o.v.z, 2]);
        if (!this.run) E.notify('They are off. Nobody knows what from.');
      }
    }
    if (this.run) this.pace(o, dt);
    if (t > Math.max(...o.field.map((f) => T.long / f.v)) * 1.12 && !this.run && this.gone()) {
      if (!this.told) this.news('marathon', { n: RUNNERS });
      this.told = false;
      this.end();
    }
  }
  join() {
    const E = this.E,
      o = this.on;
    this.run = { s: 0, last: 0, t: 0, off: 0, early: 0 };
    E.notify('You have number 1. Run with the others when the whistle blows, all the way round.');
    E.you && (E.you.number = 1);
    this.panel();
  }
  // How far round the player is: the nearest place on the line, a little ahead of the last one.
  pace(o, dt) {
    const E = this.E,
      R = this.run,
      T = o.v.T,
      p = E.player;
    if (E.getVehicle() || E.rides.on || E.bikes?.on || p.y > 4 || p.y < -1) {
      this.quit('That is not running.');
      return;
    }
    if (o.t < 0) {
      const q = spot(T, 0),
        b = (p.x - q.x) * -Math.sin(q.yaw) + (p.z - q.z) * -Math.cos(q.yaw);
      R.s = Math.min(0, b);
      if (Math.hypot(p.x - q.x, p.z - q.z) > 22) this.quit('They will start without you.');
      this.panel();
      return;
    }
    let best = 1e9,
      at = R.s;
    for (let s = R.s - 4; s < R.s + 9; s += 0.5) {
      const q = spot(T, s),
        m = Math.hypot(q.x - p.x, q.z - p.z);
      if (m < best) {
        best = m;
        at = s;
      }
    }
    if (at > R.s) R.s = at;
    R.off = best > 13 ? R.off + dt : 0;
    if (R.off > 12) {
      this.quit('You have lost the way. The others have not.');
      return;
    }
    R.t = o.t;
    if (R.s >= T.long - 0.6) {
      const place = places(
          1e9 - o.t,
          o.field.map((f) => {
            for (let t = o.t; t > 0; t -= 1) if (ran(f, t) < T.long) return t === o.t ? -1 : 1e9 - t;
            return 1e9;
          }),
        ),
        n = o.field.filter((f) => ran(f, o.t) >= T.long).length + 1,
        m = medal(n),
        W = E.heist.wallet;
      if (m.cash) {
        W.earn(m.cash);
        E.heist.saveMoney();
      }
      this.medals += n <= 3 ? 1 : 0;
      if (!this.best || n < this.best) this.best = n;
      this.save();
      E.sound('applause', 0.9);
      E.notify(
        'You came ' +
          nth(n) +
          ' of ' +
          (RUNNERS + 1) +
          ' in ' +
          Math.floor(o.t / 60) +
          ':' +
          String(Math.floor(o.t % 60)).padStart(2, '0') +
          '. You get ' +
          m.name +
          (m.cash ? ' and $' + m.cash : '') +
          '.',
      );
      E.cover.cover.value = Math.max(0, E.cover.cover.value - 30);
      this.news('marathon', { n: RUNNERS + 1 });
      this.told = true;
      this.run = null;
      this.panel();
      return;
    }
    this.panel();
  }
  quit(why) {
    if (why) this.E.notify(why);
    this.run = null;
    this.panel();
  }
  panel() {
    const b = $('festBox');
    if (!b) return;
    const R = this.run,
      o = this.on;
    b.classList.toggle('hidden', !R);
    if (!R || !o) return;
    const T = o.v.T,
      n =
        o.t > 0
          ? places(
              R.s,
              o.field.map((f) => ran(f, o.t)),
            )
          : 0,
      k = n + '|' + Math.round(R.s / 5) + '|' + Math.ceil(-o.t);
    if (k === this.shown) return;
    this.shown = k;
    $('festPlace').textContent = o.t < 0 ? Math.ceil(-o.t) + ' s' : nth(n);
    $('festLine').textContent =
      o.t < 0
        ? 'until the whistle'
        : 'of ' + (RUNNERS + 1) + ' · ' + Math.max(0, Math.round((T.long - R.s) / 10) * 10) + ' m to go';
    $('festBar').style.width = clamp(R.s / T.long) * 100 + '%';
  }

  // ----- Football -----
  match_begin(o) {
    o.wait = true;
  }
  match_step(o, dt, d) {
    const E = this.E;
    if (o.wait) {
      if (o.t < 0) {
        if (d < 95) {
          this.ball.make();
          if (!o.board) {
            o.board = true;
            this.ball.write('TODAY · ' + hhmm(o.D.at));
          }
          this.ball.g.visible = true;
          this.ball.fans.visible = true;
          this.ball.update(dt);
        }
        return;
      }
      o.wait = false;
      this.ball.begin();
      const late = Math.min(230, o.t);
      for (let t = 0; t < late && !this.ball.m.over; t += 0.05) this.ball.m.step(0.05);
      this.ball.write();
    }
    const m = this.ball.m;
    if (!m) {
      this.end();
      return;
    }
    const s = this.ball.update(dt);
    if (s === 'over') {
      const [a, b] = m.score,
        w = a === b ? null : TEAMS[a > b ? 0 : 1].name;
      this.news('match', { a, b, result: a + ' to ' + b, who: w || 'Nobody' });
      if (d < 80)
        E.notify(
          'The end. ' +
            (w ? w + ' have more goals, and seem pleased.' : 'Both have the same. Everybody claps, relieved.'),
        );
      o.over = 8;
      E.sound('applause', 1.1 * E.nearness(E.player.x, E.player.z) * (this.ball.inside ? 1 : 0.3), [
        MIDDLE.x,
        MIDDLE.z,
        4,
      ]);
    }
    if (o.over !== undefined && (o.over -= dt) < 0 && (this.ball.near(70) ? o.over < -14 : true)) {
      for (const p of this.ball.people)
        if (p.state === 'beam' && !p.off) {
          p.off = true;
        }
      this.end();
    }
  }
  get crime() {
    return this.on?.kind === 'match' && !!this.ball.m && !this.ball.m.over && this.ball.onPitch ? 'pitch' : null;
  }

  // ----- What the player can do -----
  stall() {
    const o = this.on;
    if (o?.kind !== 'market' || !o.at || this.E.getVehicle()) return null;
    const p = this.E.player;
    let b = null,
      m = 1.5;
    for (const s of o.at) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      if (d < m && -Math.sin(p.yaw) * (s.x - p.x) - Math.cos(p.yaw) * (s.z - p.z) > -0.3) {
        m = d;
        b = s;
      }
    }
    return b;
  }
  atStart() {
    const o = this.on;
    return (
      o?.kind === 'marathon' &&
      !this.run &&
      o.t < 6 &&
      !this.E.getVehicle() &&
      this.E.onFoot() &&
      Math.hypot(this.E.player.x - o.v.x, this.E.player.z - o.v.z) < 13
    );
  }
  hint() {
    const s = this.stall();
    if (s) return 'E · Buy ' + s.S.sells + ' · $' + s.S.price;
    if (this.atStart()) return 'E · Run with the others';
    return null;
  }
  interact() {
    const E = this.E,
      s = this.stall(),
      W = E.heist.wallet;
    if (s) {
      const S = s.S;
      if (E.chased()) {
        E.notify('Nobody sells anything to somebody who is being chased.');
        return true;
      }
      if (W.cash < S.price) {
        E.notify('That costs $' + S.price + ' in cash.');
        return true;
      }
      if (S.gift && this.flowers) {
        E.notify('You already have flowers. Give them to somebody with E.');
        return true;
      }
      W.spend(S.price);
      E.heist.saveMoney();
      E.reachFor?.({ x: s.x, y: 1.1, z: s.z, d: 0 }, 0.7);
      E.sound('till', 0.6);
      E.caption({ name: 'Trader', what: S.name, line: S.say }, 4.2);
      if (S.feed) {
        E.vigor.feed(S.feed);
        E.notify('You eat ' + S.sells + ' in the street, as one does.');
      } else if (S.gift) {
        this.flowers = true;
        E.notify('You have flowers. Press E near somebody to give them away.');
      } else {
        const c = E.cover.cover;
        if (!c.exposed) c.value = Math.max(0, c.value - S.calm);
        E.notify('A human souvenir. You put it in your pocket and look like everybody else.');
      }
      return true;
    }
    if (this.atStart()) {
      if (E.chased()) {
        E.notify('You are already running from somebody.');
        return true;
      }
      this.join();
      return true;
    }
    return false;
  }
  // Flowers for whoever the player talks to next.
  give(p) {
    if (!this.flowers || p.soldier || p.warden || p.kid || p.state === 'down') return false;
    const E = this.E;
    this.flowers = false;
    p.talk = 4;
    p.mien = 'joy';
    E.reachFor?.({ x: p.x, y: 1.2, z: p.z, d: 0 }, 0.8);
    if (p.who) E.town.bonds?.change?.(p.who.id, 18, E.town.now, 'flowers');
    const c = E.cover.cover;
    if (!c.exposed) c.value = Math.max(0, c.value - 12);
    E.speak({
      name: p.name,
      what: E.life.describe(p),
      line: pickOf(
        [
          'For me? They are already dying. How thoughtful.',
          'Flowers! What do I do with them? No, do not tell me. I shall hold them.',
          'Nobody has ever given me a plant before. I will call it Kevin.',
          'Thank you. I have nothing for you. I could clap?',
        ],
        Math.random(),
      ),
    });
    return true;
  }
  // What people carry in the parade. L: life, R and Q: the right and left hand.
  prop(L, p, R, Q, T) {
    const k = p.prop,
      at = (name, m, ...a) => L.prim(name, m, ...a);
    if (p.plume && T) {
      at('cyl', T, 0, 0.8, 0, 0.21, 0.2, 0.21, p.hat || 0x8a1a14);
      at('ball', T, 0, 0.98, 0.03, 0.07, 0.22, 0.07, 0xf4efe2);
    }
    if (p.number && T) {
      this.numbers ||= new Numbers(this.E.scene);
      this.numbers.add(T, p.number, p.ball ? 0x1 : 0);
    }
    if (!k) return;
    const S = Math.abs(Math.sin(this.on ? (this.on.t * TAU) / (BEAT * 2) : 0));
    if (k === 'baton') {
      at('cyl', R, 0, -0.05, 0.05, 0.025, 1.1, 0.025, 0xe9e4d6, 1.2);
      at('ball', R, 0, 0.13, 0.55, 0.09, 0.09, 0.09, 0xe0a83a);
    } else if (k === 'drum') {
      at('cyl', T, 0, 0.12, 0.33, 0.42, 0.26, 0.42, 0xf0ede4, 0.15);
      for (const y of [0, 0.25]) at('cyl', T, 0, y, 0.33, 0.44, 0.03, 0.44, 0xc23a2c, 0.15);
      for (const H of [R, Q]) at('cyl', H, 0, -0.05, 0.13, 0.016, 0.3, 0.016, 0xb58a58, 1.35 + S * 0.3);
    } else if (k === 'bass') {
      at('cyl', T, 0, 0.18, 0.4, 0.78, 0.36, 0.78, 0xf0ede4, 0, 0, Math.PI / 2);
      for (const x of [-0.18, 0.18]) at('cyl', T, x, 0.18, 0.4, 0.81, 0.04, 0.81, 0xc23a2c, 0, 0, Math.PI / 2);
      for (const H of [R, Q]) at('ball', H, 0, -0.1, 0.06, 0.11, 0.11, 0.11, 0xe9e4d6);
    } else if (k === 'horn') {
      at('cyl', T, 0, 0.52, 0.42, 0.035, 0.52, 0.035, 0xe0a83a, 1.45);
      for (const [z, d] of [
        [0.66, 0.1],
        [0.72, 0.16],
        [0.77, 0.24],
      ])
        at('cyl', T, 0, 0.55, z, d, 0.06, d, 0xe0a83a, 1.55);
      at('cyl', T, 0, 0.42, 0.38, 0.16, 0.1, 0.3, 0xc9922a, 0, 0, Math.PI / 2);
    } else if (k === 'flute') at('cyl', T, -0.18, 0.52, 0.16, 0.022, 0.6, 0.022, 0xc9cdd0, 0, 0.25, Math.PI / 2);
    else if (k === 'balloon') {
      const c = [0xc8402c, 0xe0a52c, 0x2f6fae, 0x3a8a5a][Math.floor(p.seed * 4) % 4],
        w = Math.sin(L.t * 1.3 + p.seed * 9) * 0.12;
      at('cyl', R, w * 0.3, 0.45, 0, 0.006, 0.95, 0.006, 0xf4efe2);
      at('ball', R, w, 1.05, 0, 0.32, 0.38, 0.32, c);
    } else if (k === 'flag') {
      at('cyl', R, 0, 0.22, 0, 0.018, 0.75, 0.018, 0xb58a58);
      at('box', R, 0.16, 0.48, 0, 0.32, 0.2, 0.012, 0xc8402c, 0, Math.sin(L.t * 5 + p.seed * 9) * 0.3);
      at('box', R, 0.16, 0.48, 0, 0.1, 0.2, 0.016, 0xf4efe2, 0, Math.sin(L.t * 5 + p.seed * 9) * 0.3);
    } else if (k === 'sign') {
      at('cyl', R, 0, 0.42, 0, 0.03, 1.25, 0.03, 0xb58a58);
      this.board(L, p, R);
    }
  }
  board(L, p, R) {
    let m = this.boards?.get(p.sign);
    if (!m) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 160;
      const g = c.getContext('2d');
      g.fillStyle = '#f6f2e4';
      g.fillRect(0, 0, 256, 160);
      g.fillStyle = '#26302f';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const w = p.sign.split(' '),
        r = [];
      let l = '';
      for (const q of w) {
        if ((l + ' ' + q).trim().length > 9 && l) {
          r.push(l);
          l = q;
        } else l = (l + ' ' + q).trim();
      }
      r.push(l);
      g.font = '800 42px sans-serif';
      r.forEach((s, i) => g.fillText(s, 128, 80 + (i - (r.length - 1) / 2) * 46, 240));
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      m = new THREE.Mesh(
        new THREE.BoxGeometry(0.72, 0.45, 0.03),
        new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }),
      );
      m.matrixAutoUpdate = false;
      m.castShadow = true;
      (this.boards ||= new Map()).set(p.sign, m);
    }
    if (!m.parent) this.E.scene.add(m);
    m.visible = true;
    m.seen = L.t;
    const x = R.elements;
    m.matrix.makeRotationY(p.yaw);
    m.matrix.setPosition(x[12] + x[4] * 1.02, x[13] + x[5] * 1.02, x[14] + x[6] * 1.02);
  }
  drawn() {
    this.tidyBoards();
    this.numbers?.flush();
  }
  tidyBoards() {
    for (const m of this.boards?.values() || []) if (m.visible && m.seen !== this.E.life.t) m.visible = false;
  }
  // ----- On the phone and the map -----
  screen(B) {
    const E = this.E,
      day = E.town.day,
      h = E.life.hour,
      names = ['Today', 'Tomorrow'],
      T = this.today(day);
    B.append(
      el(
        'p',
        'Something is on every day. Going there is what residents do, and nobody looks twice at somebody in a crowd.',
      ),
    );
    for (const w of week(day, E.seed())) {
      const D = EVENTS[w.kind],
        i = w.day - day;
      B.append(
        el('h4', (names[i] || 'In ' + i + ' days') + ' · ' + D.name),
        el('p', D.say + ' ' + hhmm(D.from) + ' to ' + hhmm(D.to) + '.'),
      );
      if (i) continue;
      if (!T.v) {
        B.lastChild.textContent = 'Called off: there is no street for it today.';
        continue;
      }
      const over = h > D.to - 0.3 || (this.day === day && !this.on);
      if (over) {
        B.append(el('p', 'It is over for today.'));
        continue;
      }
      const m = el('button', 'Show the way', 'subbutton');
      m.onclick = () => {
        E.phone.set(T.v.x, T.v.z, D.name);
        E.phone.go('map');
      };
      B.append(m);
    }
    if (this.best)
      B.append(el('p', 'The Long Run: your best place is ' + nth(this.best) + '. Medals: ' + this.medals + '.'));
  }
  // For the map: where it is today, while it is on or still to come.
  mark() {
    if (this.on) return { x: this.on.v.x, z: this.on.v.z, icon: this.on.D.icon, shut: this.on.shut };
    if (this.calm) return null;
    const T = this.today(),
      h = this.E.life.hour;
    return T.v && this.day !== this.E.town.day && h < EVENTS[T.kind].to - 0.3
      ? { x: T.v.x, z: T.v.z, icon: EVENTS[T.kind].icon }
      : null;
  }
}
