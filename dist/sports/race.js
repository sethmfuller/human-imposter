// Street races. The residents have noticed that humans hurry, and have made it into an evening out: whoever is least late wins.
// Pure: EVENTS, meet() (where a race begins), circuit() (which crossings it passes), track() (the line on the road, and how fast one can be on it), spot(), pace(), lane(), standing() and prize(). Race runs one, through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from '../vehicles/models.js';
import { toCar } from '../people/nav.js';
import { street, valleyRow, ringAt } from '../world/ground.js';
import { onGrounds } from '../world/estate.js';
import { contact } from '../vehicles/physics.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// top: how fast the others are on a straight, in m/s. size: how many blocks the round is wide and long, at least and at most.
export const EVENTS = {
  commute: {
    name: 'The Commute',
    text: 'Three neighbours who are always early. They have never been overtaken, and are curious.',
    fee: 0,
    prize: [240, 90, 40],
    rivals: ['hatch', 'suv', 'van'],
    top: 19,
    grip: 10,
    size: [2, 3],
  },
  rush: {
    name: 'Rush Hour',
    text: 'Four who read that time is money, and have come to collect it.',
    fee: 80,
    prize: [650, 240, 90],
    rivals: ['sedan', 'hatch', 'taxi', 'sedan'],
    top: 23.5,
    grip: 12.5,
    size: [2, 4],
  },
  express: {
    name: 'The Express',
    text: 'Five who have removed the back seats. Nobody asked them where the back seats are now.',
    fee: 250,
    prize: [2000, 700, 260],
    rivals: ['sedan', 'hatch', 'sedan', 'pickup', 'hatch'],
    top: 27.5,
    grip: 15.5,
    size: [3, 4],
  },
};
export const DRIVERS = [
  'Dash Overly',
  'Mina Punctual',
  'Otto Bahn',
  'Wheeler Holms',
  'Carla Fender',
  'Early Birdwell',
  'Miles Aday',
  'Gale Forcewind',
  'Pace Maker',
  'Tara Mack',
];
export const GATE = 15,
  BRAKE = 10,
  PULL = 7.5,
  SLOTS = [-3, -1.5, 0, 1.5, 3]; // how near a gate one has to pass; how the others brake and speed up; where on the road they can be
// Whether a race begins on the street south of this block, and which. About one block in twelve.
export function meet(ix, iz, h) {
  h = h >>> 0;
  return h % 12 !== 0 ? null : Object.keys(EVENTS)[Math.floor(h / 12) % 6 < 3 ? 0 : Math.floor(h / 12) % 6 < 5 ? 1 : 2];
}
const DIRS = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
// Nothing that needs the middle of the road, such as a race or a parade, goes through a roundabout.
export const roadOpen = (axis, line, i) =>
  street(axis, line, i) &&
  !(axis === 'z' ? ringAt(line + 1, i) || ringAt(line + 1, i + 1) : ringAt(i, line + 1) || ringAt(i + 1, line + 1)) &&
  !(axis === 'z' && valleyRow(i)) &&
  !onGrounds(axis === 'x' ? i * 54 : (line + 0.5) * 54, axis === 'x' ? (line + 0.5) * 54 : i * 54, 54);
const edge = (open, i, j, di, dj) => (di ? open('x', j, Math.max(i, i + di)) : open('z', i, Math.max(j, j + dj)));
// The shortest way from crossing a to b that never turns back on itself and uses no street of `used` again. dir: the direction somebody arrives with.
export function way(a, b, dir, open, used = new Set(), most = 9) {
  const Q = [{ i: a[0], j: a[1], d: dir, from: null }],
    seen = new Set();
  for (let n = 0; n < Q.length && n < 1600; n++) {
    const q = Q[n];
    if (q.from && q.i === b[0] && q.j === b[1]) {
      const L = [];
      for (let p = q; p.from; p = p.from) L.unshift([p.i, p.j, p.d]);
      return L;
    }
    DIRS.forEach(([di, dj], d) => {
      if (q.d !== null && d === (q.d + 2) % 4) return;
      const i = q.i + di,
        j = q.j + dj,
        k = i + ',' + j + ',' + d,
        e = [Math.min(q.i, i), Math.min(q.j, j), di ? 1 : 0].join();
      if (
        seen.has(k) ||
        used.has(e) ||
        Math.abs(i - a[0]) > most ||
        Math.abs(j - a[1]) > most ||
        !edge(open, q.i, q.j, di, dj)
      )
        return;
      seen.add(k);
      Q.push({ i, j, d, from: q });
    });
  }
  return null;
}
// A round that begins on the street from crossing (i,j) eastwards or westwards and comes back to it. Gives the crossings in order; the first two are the ends of that street.
export function circuit(i, j, open, r, [least, most] = [2, 3]) {
  let best = null;
  for (let n = 0; n < 16; n++) {
    const e = r() < 0.5 ? 1 : -1,
      s = r() < 0.5 ? 1 : -1,
      w = least + Math.floor(r() * (most - least + 1)),
      h = least + Math.floor(r() * (most - least + 1)),
      A = e > 0 ? [i - 1, j] : [i, j],
      B = e > 0 ? [i, j] : [i - 1, j];
    if (!edge(open, A[0], A[1], e, 0)) return null;
    const L = [A, B],
      used = new Set([[Math.min(A[0], B[0]), j, 1].join()]);
    let at = B,
      d = e > 0 ? 0 : 2,
      ok = true;
    for (const t of [[B[0] + e * w, j], [B[0] + e * w, j + s * h], [A[0] - e * Math.floor(r() * 2), j + s * h], A]) {
      if (t[0] === at[0] && t[1] === at[1]) continue;
      const p = way(at, t, d, open, used);
      if (!p) {
        if (t === A) ok = false;
        continue;
      }
      for (const [x, z, k] of p) {
        used.add([Math.min(at[0], x), Math.min(at[1], z), k % 2 ? 0 : 1].join());
        at = [x, z];
        d = k;
        L.push(at);
      }
    }
    if (!ok || at[0] !== A[0] || at[1] !== A[1] || d === (e > 0 ? 2 : 0)) continue;
    L.pop();
    if (L.length < 6 || L.length > 26) continue;
    if (!best || Math.abs(L.length - 3 * (least + most)) < Math.abs(best.length - 3 * (least + most))) best = L;
    if (n > 5 && best) break;
  }
  return best;
}
// The line through those crossings, with round corners, closed, beginning in the middle of the first street. at: [x, z, how fast one can be there] every STEP metres; gates: how far along each crossing is.
const STEP = 2,
  ROUND = 8;
export function track(L, C, { top = 30, grip = 13 } = {}) {
  const P = L.map(([i, j]) => [(i + 0.5) * C, (j + 0.5) * C]),
    n = P.length,
    raw = [],
    gate = [];
  const unit = (a, b) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  };
  const M = [(P[0][0] + P[1][0]) / 2, (P[0][1] + P[1][1]) / 2];
  raw.push([...M, 0]);
  for (let k = 1; k <= n; k++) {
    const p = P[k % n],
      u = unit(P[k - 1], p),
      v = unit(p, P[(k + 1) % n]),
      turn = Math.abs(u[0] * v[1] - u[1] * v[0]) > 0.5;
    if (!turn) raw.push([...p, 0, 1]);
    else
      for (let q = 0; q <= 6; q++) {
        const t = q / 6,
          a = [p[0] - u[0] * ROUND, p[1] - u[1] * ROUND],
          b = [p[0] + v[0] * ROUND, p[1] + v[1] * ROUND],
          s = 1 - t;
        raw.push([
          s * s * a[0] + 2 * s * t * p[0] + t * t * b[0],
          s * s * a[1] + 2 * s * t * p[1] + t * t * b[1],
          1,
          q === 3 ? 1 : 0,
        ]);
      }
  }
  raw.push([...M, 0]);
  const long = raw.reduce((n, p, k) => (k ? n + Math.hypot(p[0] - raw[k - 1][0], p[1] - raw[k - 1][1]) : 0), 0),
    count = Math.round(long / STEP),
    step = long / count,
    at = [];
  let s = 0,
    next = 0;
  for (let k = 1; k < raw.length; k++) {
    const a = raw[k - 1],
      b = raw[k],
      l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (b[3]) gate.push(s + l);
    while (next <= s + l + 1e-6 && at.length < count) {
      const t = l ? (next - s) / l : 0;
      at.push([
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] && b[2] ? Math.min(top, Math.sqrt(grip * ROUND * 1.15)) : top,
      ]);
      next += step;
    }
    s += l;
  }
  // Brake before a corner, not in it. Twice round, because the end leads to the beginning.
  for (let k = at.length * 2 - 1; k >= 0; k--) {
    const a = at[k % at.length],
      b = at[(k + 1) % at.length];
    a[2] = Math.min(a[2], Math.sqrt(b[2] ** 2 + 2 * BRAKE * STEP));
  }
  return { at, gates: gate, long, step, start: [...M] };
}
// A place s metres along the line and `off` metres to its right: {x, z, yaw, v}.
const heading = (T, i) => {
  const n = T.at.length,
    a = T.at[(i + n - 1) % n],
    b = T.at[(i + 1) % n];
  return Math.atan2(a[0] - b[0], a[1] - b[1]);
};
export function spot(T, s, off = 0) {
  const n = T.at.length,
    q = (((s % T.long) + T.long) % T.long) / T.step,
    i = Math.floor(q) % n,
    t = q - Math.floor(q),
    a = T.at[i],
    b = T.at[(i + 1) % n],
    h = heading(T, i),
    yaw = h + angle(heading(T, i + 1) - h) * t;
  return {
    x: a[0] + (b[0] - a[0]) * t + Math.cos(yaw) * off,
    z: a[1] + (b[1] - a[1]) * t - Math.sin(yaw) * off,
    yaw,
    v: a[2] + (b[2] - a[2]) * t,
  };
}
// Who is far ahead of the player takes it a little easier, who is behind hurries.
export const pace = (mine, yours) => 1 + clamp((yours - mine) / 520, -0.09, 0.1);
// Which part of the road to take. busy: [metres ahead, metres to the right, speed] of whatever is in the way. Gives [where, how fast].
export function lane(off, v, busy, half = 1.15) {
  let best = off,
    cost = 1e9,
    lead = 1e3;
  for (const o of SLOTS) {
    let c = Math.abs(o - off) * 0.8 + Math.abs(o) * 0.12,
      slow = 1e3;
    for (const [f, l, w] of busy) {
      if (f < -3 || f > 10 + v * 1.5 || Math.abs(l - o) > half * 2) continue;
      const g = Math.max(0, f - 5);
      if (w < v + 1) {
        c += 30 / (1 + g * 0.12);
        slow = Math.min(slow, Math.sqrt(Math.max(0, Math.max(0, w) ** 2 + 2 * BRAKE * 0.8 * g)));
      }
    }
    if (c < cost) {
      cost = c;
      best = o;
      lead = slow;
    }
  }
  return [best, lead];
}
// The place of the first in a list of metres driven: 1 is the best.
export const standing = (mine, others) => 1 + others.filter((o) => o > mine).length;
export const prize = (kind, place) => (Object.hasOwn(EVENTS, kind) && EVENTS[kind].prize[place - 1]) || 0;
export const nth = (n) =>
  n + (n % 10 === 1 && n !== 11 ? 'st' : n % 10 === 2 && n !== 12 ? 'nd' : n % 10 === 3 && n !== 13 ? 'rd' : 'th');
export const clock = (t) => Math.floor(t / 60) + ':' + (t % 60 < 9.95 ? '0' : '') + (t % 60).toFixed(1);

const PAINT = [0xc8402c, 0x2c6fa8, 0xe0a52c, 0x3a8a5a, 0x7a4a9a, 0xe9e4d6, 0x20262a];
export class Race {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.g = null;
  }
  // The race that begins near a place, if there is one: {kind, ix, iz, x, z}.
  near(ix, iz) {
    const E = this.E,
      l = E.layoutAt(ix * E.CELL, iz * E.CELL);
    if (l.estate || l.valley || l.camp || l.civic || l.prison) return null;
    const k = meet(ix, iz, E.hash(ix * 31 + 7, iz * 17 + 3, E.seed() + 611));
    return k && roadOpen('x', iz, ix) ? { kind: k, ix, iz, x: ix * E.CELL, z: (iz + 0.5) * E.CELL } : null;
  }
  plan(m) {
    const E = this.E,
      L = circuit(m.ix, m.iz, roadOpen, E.rand(E.hash(m.ix, m.iz, E.seed() + 612)), EVENTS[m.kind].size);
    return L && track(L, E.CELL, EVENTS[m.kind]);
  }
  begin(m) {
    const E = this.E,
      V = E.getVehicle(),
      D = EVENTS[m.kind],
      T = this.plan(m);
    if (!V || !T) return false;
    // Everybody on the grid, the player at the back. Traffic makes room for it.
    const n = D.rivals.length,
      back = (i) => -5 - Math.floor(i / 2) * 7.5,
      side = (i) => (i % 2 ? 1.7 : -1.7);
    for (const c of E.life.cars.slice()) {
      const q = Math.hypot(c.x - T.start[0], c.z - T.start[1]);
      if (q < 44 && !c.unit && !c.works && !c.own && !c.armour && !c.empty)
        E.life.cars.splice(E.life.cars.indexOf(c), 1);
    }
    const names = DRIVERS.slice().sort(() => Math.random() - 0.5),
      rivals = D.rivals.map((type, i) => {
        const s = back(i),
          q = spot(T, s, side(i)),
          W = VEHICLES[type],
          c = {
            type,
            race: {
              s: T.long + s,
              lap: -1,
              off: side(i),
              name: names[i],
              skill: 0.955 + 0.09 * (1 - i / Math.max(1, n - 1)),
            },
            x: q.x,
            z: q.z,
            y: 0,
            yaw: q.yaw,
            v: 0,
            L: W.L,
            W: W.W,
            color: new THREE.Color(PAINT[((i * 3 + m.ix * 5) & 1023) % PAINT.length]),
            stuck: 0,
            pitch: 0,
            slope: 0,
            brake: true,
            turn: null,
            crew: [],
            cruise: 0,
          };
        E.life.cars.push(c);
        return c;
      });
    const p = spot(T, back(n), side(n));
    Object.assign(V, { x: p.x, z: p.z, y: E.rideHeight(p.x, p.z, V.y), yaw: p.yaw, speed: 0, side: 0, spin: 0 });
    E.player.yaw = p.yaw;
    E.bodywork.seat(V);
    this.on = {
      kind: m.kind,
      D,
      T,
      rivals,
      car: V,
      t: -3.6,
      gate: 0,
      mine: back(n),
      place: n + 1,
      done: 0,
      said: 9,
      late: 0,
    };
    this.draw();
    return true;
  }
  // How far a car of the race has come, in metres from the start.
  far(c) {
    return c.race.lap * this.on.T.long + c.race.s;
  }
  point() {
    const o = this.on;
    if (!o) return null;
    const s = o.gate < o.T.gates.length ? o.T.gates[o.gate] : o.T.long,
      p = spot(o.T, s);
    return {
      x: p.x,
      y: 1.4,
      z: p.z,
      name: o.gate < o.T.gates.length ? 'Gate ' + (o.gate + 1) + ' of ' + (o.T.gates.length + 1) : 'Finish',
    };
  }
  // One of the others.
  drive(c, dt) {
    const E = this.E,
      o = this.on,
      R = c.race,
      T = o.T,
      L = E.life,
      v = E.getVehicle();
    if (c.wreck || R.home || R.out) return;
    if (!L.cars.includes(c)) {
      R.out = true;
      return;
    }
    if (R.lost) {
      let b = 0,
        m = 1e9;
      for (let s = -30; s <= 60; s += 2) {
        const q = spot(T, R.s + s),
          d = Math.hypot(q.x - c.x, q.z - c.z);
        if (d < m) {
          m = d;
          b = s;
        }
      }
      this.move(R, b);
      const q = spot(T, R.s),
        l = (c.x - q.x) * Math.cos(q.yaw) - (c.z - q.z) * Math.sin(q.yaw);
      R.off = clamp(l, -3.4, 3.4);
      const w = spot(T, R.s, R.off);
      R.dx = c.x - w.x;
      R.dz = c.z - w.z;
      R.dy = angle(c.yaw - w.yaw);
      R.lost = false;
    }
    if (o.t < 0) {
      c.v = 0;
      c.brake = true;
      return;
    }
    const here = spot(T, R.s, R.off),
      fx = -Math.sin(here.yaw),
      fz = -Math.cos(here.yaw),
      busy = [],
      see = (q, w, h) => {
        if (Math.abs((q.y || 0) - c.y) > 2) return;
        const dx = q.x - c.x,
          dz = q.z - c.z,
          f = dx * fx + dz * fz;
        if (f > -6 && f < 60) busy.push([f - h, -dx * fz + dz * fx + R.off, w]);
      };
    for (const q of L.cars)
      if (q !== c) {
        const a = Math.cos(q.yaw - here.yaw);
        see(q, (q.wreck ? 0 : q.v) * a, Math.abs(a) > 0.7 ? 0 : -1);
      }
    if (v) see(v, v.speed * Math.cos(v.yaw - here.yaw), 0);
    const [to, lead] = lane(R.off, c.v, busy),
      want = Math.min(here.v * pace(this.far(c), o.mine) * R.skill, lead + (c.stuck > 3 ? 3 : 0)),
      was = c.v,
      old = R.off;
    c.v += clamp(want - c.v, -BRAKE * 1.6 * dt, PULL * (1 - (0.55 * c.v) / 34) * dt);
    c.brake = c.v < was - 0.03;
    c.stuck = c.v < 1.2 ? c.stuck + dt : 0;
    c.pitch += (((c.v - was) / Math.max(dt, 0.001)) * 0.0016 - c.pitch) * Math.min(1, dt * 5);
    R.off += clamp(to - R.off, -1, 1) * Math.min(3.4, c.v * 0.22) * dt;
    this.move(R, c.v * dt);
    const q = spot(T, R.s, R.off),
      k = R.dx !== undefined ? Math.exp(-dt * 1.6) : 0;
    let x = q.x,
      z = q.z,
      yaw = q.yaw - Math.atan2((R.off - old) / Math.max(dt, 0.001), Math.max(4, c.v));
    if (k) {
      R.dx *= k;
      R.dz *= k;
      R.dy *= k;
      x += R.dx;
      z += R.dz;
      yaw += R.dy;
      if (Math.hypot(R.dx, R.dz) < 0.02) delete R.dx;
    }
    // It never drives through the player: it stays behind until there is room.
    if (
      v &&
      contact({ x, z, yaw, L: c.L, W: c.W }, E.physics.size(v), -0.04) &&
      !contact({ x: c.x, z: c.z, yaw: c.yaw, L: c.L, W: c.W }, E.physics.size(v), -0.04)
    ) {
      this.move(R, -c.v * dt);
      R.off = old;
      c.v = Math.max(0, Math.min(c.v, v.speed * Math.cos(v.yaw - yaw)));
      return;
    }
    c.x = x;
    c.z = z;
    c.yaw += angle(yaw - c.yaw) * Math.min(1, dt * 9);
    if (c.v > 2)
      for (const p of L.people)
        if (p.state !== 'down' && p.y < 0.5 && Math.abs(p.x - x) < 7 && Math.abs(p.z - z) < 7) {
          const [a, b] = toCar(c, p.x, p.z);
          if (Math.abs(a) < 1.5 && b < 2.6 && b > -6) {
            const k = (a < 0 ? -1 : 1) * dt * 8,
              X = p.x + Math.cos(c.yaw) * k,
              Z = p.z - Math.sin(c.yaw) * k;
            if (!E.blocked(X, p.y + 0.02, Z, 0.22)) {
              p.x = X;
              p.z = Z;
            }
          }
        }
    if (this.far(c) >= T.long) {
      R.home = o.t;
      o.done++;
      c.race.after = c.v;
    }
  }
  move(R, d) {
    const l = this.on.T.long;
    R.s += d;
    while (R.s >= l) {
      R.s -= l;
      R.lap++;
    }
    while (R.s < 0) {
      R.s += l;
      R.lap--;
    }
  }
  // Those who are home drive on as ordinary traffic would: slowly, round the corner and away.
  roll(c, dt) {
    const T = this.on.T,
      R = c.race;
    if (c.wreck || R.out) return;
    c.v += clamp(8 - c.v, -9 * dt, 4 * dt);
    this.move(R, c.v * dt);
    const q = spot(T, R.s, R.off);
    c.x = q.x;
    c.z = q.z;
    c.yaw += angle(q.yaw - c.yaw) * Math.min(1, dt * 8);
  }
  // Returns the end of the race when it is over: {place, time} or {why}.
  update(dt) {
    const o = this.on,
      E = this.E;
    if (!o) return null;
    const v = E.getVehicle(),
      was = o.t;
    o.t += dt;
    if (v !== o.car) return { why: 'You got out. On foot it is called jogging.' };
    if (o.t < 0) {
      v.speed = v.side = v.spin = 0;
      const n = Math.ceil(-o.t);
      if (n !== o.said && n <= 3) {
        o.said = n;
        E.sound('click');
      }
    } else if (was < 0) E.sound('good');
    const h = Math.min(dt, 0.06);
    for (const c of o.rivals) {
      if (c.wreck) c.race.lost = true;
      c.race.home ? this.roll(c, h) : this.drive(c, h);
    }
    const T = o.T,
      n = T.gates.length,
      aim = o.gate < n ? T.gates[o.gate] : T.long,
      p = spot(T, aim),
      d = Math.hypot(p.x - v.x, p.z - v.z),
      from = o.gate ? T.gates[o.gate - 1] : -30;
    o.mine = Math.max(from, aim - d);
    if (o.t > 0 && d < (o.gate < n ? GATE : 9)) {
      o.gate++;
      E.sound('click');
      if (o.gate > n) return this.over(o);
    }
    o.place = standing(
      o.mine,
      o.rivals.filter((c) => !c.race.out).map((c) => (c.race.home ? 1e6 : this.far(c))),
    );
    o.late = o.done === o.rivals.filter((c) => !c.race.out).length && o.done ? o.late + dt : 0;
    if (o.late > 45) return { why: 'They have all gone home. You were very late indeed.' };
    this.draw();
    return null;
  }
  over(o) {
    return {
      kind: o.kind,
      time: o.t,
      place: standing(
        -o.t,
        o.rivals.filter((c) => c.race.home).map((c) => -c.race.home),
      ),
      name: o.rivals.filter((c) => c.race.home).sort((a, b) => a.race.home - b.race.home)[0]?.race.name,
    };
  }
  stop() {
    const o = this.on;
    if (!o) return;
    this.on = null;
    if (this.g) this.g.visible = false;
    const E = this.E,
      pl = E.player;
    // The others become ordinary cars that somebody left, and are taken away when nobody looks.
    for (const c of o.rivals) {
      delete c.race;
      const i = E.life.cars.indexOf(c);
      if (i < 0) continue;
      if (!c.wreck && (Math.hypot(c.x - pl.x, c.z - pl.z) > 60 || !E.life.inView({ x: c.x, y: 0, z: c.z })))
        E.life.cars.splice(i, 1);
      else {
        c.empty = {};
        c.age = 30;
        c.parked = true;
        c.v = 0;
      }
    }
  }
  draw() {
    const o = this.on;
    if (!this.g) {
      this.g = new THREE.Group();
      const mat = (c, a) =>
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          opacity: a,
          depthWrite: false,
          side: THREE.DoubleSide,
          fog: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        });
      const post = new THREE.CylinderGeometry(0.16, 0.16, 6, 10).translate(0, 3, 0),
        beam = new THREE.BoxGeometry(12.4, 0.5, 0.16).translate(0, 6, 0),
        sheet = new THREE.PlaneGeometry(12, 5.8).translate(0, 2.95, 0);
      this.mats = [mat(0xffc861, 0.95), mat(0xffc861, 0.13)];
      this.gate = new THREE.Group();
      for (const k of [-1, 1]) {
        const m = new THREE.Mesh(post, this.mats[0]);
        m.position.x = k * 6.1;
        this.gate.add(m);
      }
      this.gate.add(new THREE.Mesh(beam, this.mats[0]), new THREE.Mesh(sheet, this.mats[1]));
      this.g.add(this.gate);
      const s = new THREE.Shape(
          [
            [-1, -0.7],
            [0, 0.35],
            [1, -0.7],
            [1, -0.05],
            [0, 1],
            [-1, -0.05],
          ].map((p) => new THREE.Vector2(...p)),
        ),
        geo = new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2);
      this.arrows = Array.from({ length: 9 }, () => {
        const m = new THREE.Mesh(geo, mat(0xffc861, 0.55));
        m.scale.setScalar(1.15);
        this.g.add(m);
        return m;
      });
      this.E.scene.add(this.g);
    }
    this.g.visible = !!o;
    if (!o) return;
    const T = o.T,
      n = T.gates.length,
      s = o.gate < n ? T.gates[o.gate] : T.long,
      p = spot(T, s - (o.gate < n ? 7 : 0)),
      end = o.gate >= n;
    this.gate.position.set(p.x, 0.04, p.z);
    this.gate.rotation.y = p.yaw;
    for (const m of this.mats) m.color.set(end ? 0x8cffb0 : 0xffc861);
    this.arrows.forEach((m, i) => {
      const q = spot(T, s - 14 + i * 4.5);
      m.position.set(q.x, 0.07, q.z);
      m.rotation.y = q.yaw;
    });
  }
}
