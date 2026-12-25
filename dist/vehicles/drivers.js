// People at the wheel. No two drive alike: some dawdle, some are in a hurry, some dream at the lights. They overtake, park, pull out, stop in the second row, use the horn, and argue after a bump.
// TEMPERS, temper(), room(), mayPass(), slots() and quarrel() are pure. Life.drive() moves the cars; Drivers decides what for, and looks after whoever gets out.
import { VEHICLES } from './models.js';
import { fromCar } from '../people/nav.js';
import { street } from '../world/ground.js';
import { BAY } from '../people/crew.js';
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// share: of all drivers; pace: times the usual speed; patience: seconds before the horn; near: how much of the usual gap they keep; dream: seconds they sleep on at a green light
export const TEMPERS = {
  easy: { share: 0.52, pace: 1, patience: 5, near: 1, dream: 0 },
  hasty: { share: 0.2, pace: 1.2, patience: 1.7, near: 0.72, dream: 0 },
  slow: { share: 0.16, pace: 0.68, patience: 14, near: 1.3, dream: 0.6 },
  dreamy: { share: 0.12, pace: 0.88, patience: 9, near: 1.05, dream: 3.2 },
};
export function temper(r) {
  for (const k in TEMPERS) if ((r -= TEMPERS[k].share) < 0) return k;
  return 'easy';
}
// How many metres and seconds it takes to pass a car that is `gap` ahead and does v, at speed `mine`. L, l: the length of both.
export function room({ gap, v, mine, L, l }) {
  const t = (gap + L + l + 4) / Math.max(0.1, mine - v);
  return { t, far: mine * t };
}
// Whether somebody overtakes. left: metres to the crossing; oncoming: [metres away, m/s] of whoever comes the other way.
export function mayPass(o) {
  if (o.mine - o.v < 2.2) return false;
  const { t, far } = room(o);
  return far < o.left - 7 && o.oncoming.every(([d, v]) => d > far + v * t + 9);
}
// Places at the kerb between two crossings, metres from the middle of the block.
export const slots = () => [-9, -4.5, 0, 4.5, 9];
// Who says what after a bump, line by line: [0 whoever was hit | 1 whoever drove into them, the line]
export const QUARRELS = [
  [
    [0, 'You have driven into my car.'],
    [1, 'Your car was where I was going.'],
    [0, 'It was standing still!'],
    [1, 'Exactly. I did not expect that.'],
    [0, 'We shall write down our names and be cross for one hour.'],
    [1, 'Agreed. One hour.'],
  ],
  [
    [1, 'Is this the part where we shout?'],
    [0, 'I believe so. You begin.'],
    [1, 'AH.'],
    [0, 'Very good. AH.'],
    [1, 'I feel much better. Do you?'],
    [0, 'My bumper does not.'],
  ],
  [
    [0, 'Did you not see the light?'],
    [1, 'I saw it. It was beautiful.'],
    [0, 'It was RED.'],
    [1, 'It suited it.'],
    [0, 'I shall be telling my insurance about you.'],
    [1, 'Please say something nice.'],
  ],
  [
    [0, 'Look at this dent.'],
    [1, 'It is a handsome dent.'],
    [0, 'It was not there this morning.'],
    [1, 'Then you are welcome.'],
    [0, 'I do not think that is how it works.'],
  ],
];
export const quarrel = (r) => QUARRELS[Math.min(QUARRELS.length - 1, Math.floor(r * QUARRELS.length))];
// What they say to the player who has just hit them.
export const SCOLDS = [
  'My car! It was the right shape before!',
  'Did you learn to drive from a leaflet?',
  'I had only just learned to love this bumper.',
  'Excuse me. EXCUSE me. That was my door.',
  'You must be new to wheels.',
  'I will be staying right here until somebody tows this.',
];
const WAITS = { taxi: ['A passenger', 'stand'], van: ['A parcel', 'stock'] };
export class Drivers {
  constructor(E) {
    this.E = E;
    this.next = 3;
    this.bumps = rnd(70, 130);
    this.jobs = [];
    this.calm = location.hash === '#dev';
  }
  // Everybody at the wheel gets a temper; the crew of a siren, trucks at work and the like have none.
  of(c) {
    return TEMPERS[(c.temper ||= ('works' in c && c.works) || c.unit ? 'easy' : temper(Math.random()))];
  }
  pace(c) {
    return this.of(c).pace * (c.siren ? 1 : this.E.onlookers.gape(c));
  }
  near(c) {
    return this.of(c).near;
  }
  // Whether somebody's car stands right behind a crossing, where others would turn in.
  shut(x, z) {
    return this.E.life.cars.some((o) => this.stands(o) && Math.hypot(o.x - x, o.z - z) < 6.5);
  }
  // What others drive round: cars nobody drives, and those that stand in the lane for a while.
  stands(o) {
    return !!(
      o.empty ||
      (o.stop && o.parked && (o.pull || 0) < 2) ||
      o.bail ||
      o.double ||
      o.bump ||
      (o.works && o.parked && (o.pull || 0) < 2)
    );
  }
  // The slow car in front: whether to go round it. Asked while driving; kept in c.over until past it.
  pass(c, o, gap, left) {
    if (c.over) return;
    if (
      c.type === 'bus' ||
      c.type === 'tram' ||
      c.type === 'truck' ||
      c.works ||
      o.unit ||
      o.turn ||
      o.race ||
      !(gap < 11) ||
      o.axis !== c.axis ||
      o.line !== c.line ||
      o.dir !== c.dir
    )
      return;
    const T = this.of(c),
      mine = Math.min(14.5, c.cruise * T.pace * 1.25);
    if (
      o.v > c.cruise * T.pace - (T === TEMPERS.hasty ? 1.2 : 2.4) ||
      (o.brake && o.v < 2 && !this.stands(o) && left < 40)
    )
      return;
    // One at a time on a street, and only with a gap to come back into.
    const on = [];
    for (const q of this.E.life.cars) {
      if (q === c || q === o || q.axis !== c.axis || q.line !== c.line) continue;
      const d = (q.s - c.s) * c.dir,
        e = (q.s - o.s) * c.dir;
      if (q.dir === c.dir) {
        if ((q.over && Math.abs(d) < 60) || ((q.pull || 0) < 2 && e > 0 && e < (o.L + q.L) / 2 + c.L + 5)) return;
      } else if (!q.empty && d > -5) {
        if (q.over || (q.pull || 0) < -1) return;
        on.push([d, Math.max(6, q.v)]);
      } else if (q.empty && d > -5 && d < 60 && (q.pull || 0) < 2) return;
    }
    if (mayPass({ gap, v: o.v, mine, L: c.L, l: o.L, left, oncoming: on })) {
      c.over = o;
      c.since = this.E.life.t;
    }
  }
  // Metres to the left while passing somebody, or null when it is over. Whoever cannot make it falls back behind the other car (c.back).
  beside(c) {
    const o = c.over;
    if (!o) return null;
    const f = (o.s - c.s) * c.dir;
    if (
      !this.E.life.cars.includes(o) ||
      c.turn ||
      f < -(c.L + o.L) / 2 - 1.6 ||
      f > 30 ||
      (c.back && f > (c.L + o.L) / 2 + 1.8)
    ) {
      c.over = null;
      c.back = false;
      return null;
    }
    if (!c.back && f > -1) {
      const late = this.E.life.t - c.since > 5.5;
      let meets = false;
      for (const q of this.E.life.cars)
        if (q.axis === c.axis && q.line === c.line && (q.dir === -c.dir || q.turn) && !q.empty) {
          const d = (q.s - c.s) * c.dir;
          if (d > 0 && d < 12 + (c.v + q.v) * (f / Math.max(1, c.v - o.v) + 0.6)) meets = true;
        }
      if (late || meets || o.turn) c.back = true;
    }
    return -3.35;
  }
  // Whether there is room in the own lane behind what is being passed. far: metres until past it.
  gap(c, far) {
    for (const o of this.E.life.cars) {
      if (
        o === c ||
        o.axis !== c.axis ||
        o.line !== c.line ||
        o.dir !== c.dir ||
        o.turn ||
        (o.pull || 0) > 2 ||
        this.stands(o)
      )
        continue;
      const f = (o.s - c.s) * c.dir - (o.L + c.L) / 2;
      if (f + c.L + o.L > 0 && f < far + 3 && f > -1) return false;
    }
    return true;
  }
  // Whoever is beside a car that wants back into its lane.
  boxed(c) {
    return (
      this.E.life.cars.find(
        (o) =>
          o !== c &&
          o.axis === c.axis &&
          o.line === c.line &&
          o.dir === c.dir &&
          !o.turn &&
          (o.pull || 0) > -1 &&
          (o.pull || 0) < 2 &&
          !this.stands(o) &&
          Math.abs(o.s - c.s) < (o.L + c.L) / 2 + 0.8,
      ) || null
    );
  }
  // -1 left, 1 right, 2 both, 0 none.
  signal(c) {
    if (c.bump || c.double) return 2;
    if (c.over) return -1;
    if (c.leaving) return -1;
    if (c.park && !c.works && !c.parked) return 1;
    if (c.turn) return c.move === 'L' ? -1 : 1;
    if (c.move !== 'S' && c.near < 26) return c.move === 'L' ? -1 : 1;
    return 0;
  }
  // For a car with its siren on: whether there is anybody ahead to go past, and whether a crossing with a red light is empty.
  queue(c) {
    return this.E.life.cars.some((o) => {
      if (o === c || o.axis !== c.axis || o.line !== c.line || o.dir !== c.dir || o.turn || (o.pull || 0) > 2)
        return false;
      const f = (o.s - c.s) * c.dir;
      return f > -(c.L + o.L) / 2 - 1 && f < (c.pull < -0.5 ? 24 : 17);
    });
  }
  free(c, x, z) {
    return !this.E.life.cars.some(
      (o) => o !== c && o.v > 1 && (o.turn || o.axis !== c.axis) && Math.hypot(o.x - x, o.z - z) < 9,
    );
  }
  // How long somebody still stands there although it is green.
  asleep(c, ago) {
    const d = this.of(c).dream;
    return d > 0 && c.v < 0.5 && ago < d;
  }
  honk(c, k = 1) {
    const E = this.E,
      t = E.life.t;
    if (t < c.honk) return;
    c.honk = t + rnd(3.5, 8);
    if (Math.hypot(c.x - E.player.x, c.z - E.player.z) < 70)
      E.sound('honk', E.nearness(c.x, c.z) * k * Math.max(0.25, E.openAir()), [c.x, c.z]);
  }
  // ---------- Errands of single cars ----------
  lane(c) {
    return (
      c.type !== 'tram' &&
      !c.call &&
      !c.turn &&
      Math.abs(c.pull || 0) < 0.4 &&
      !c.park &&
      !c.works &&
      !c.unit &&
      !c.way &&
      !c.race &&
      !c.empty &&
      !c.bail &&
      !c.wreck &&
      !c.off &&
      !c.held &&
      !c.over &&
      !c.bump &&
      !c.steer &&
      c !== this.E.rides.car
    );
  }
  // A free place at the kerb ahead on this side of this street, or null.
  slot(c) {
    const E = this.E,
      C = E.CELL,
      z = c.axis === 'z',
      mid = Math.round(c.s / C) * C,
      ch = z ? E.chunkAt((c.line + (c.dir > 0 ? 0 : 1)) * C, mid) : E.chunkAt(mid, (c.line + (c.dir < 0 ? 0 : 1)) * C);
    const side = z ? (c.line + 0.5) * C - c.dir * (1.75 + 3) : (c.line + 0.5) * C + c.dir * (1.75 + 3);
    if (!ch?.detail || ch.l.estate || ch.l.valley) return null;
    for (const s0 of slots().sort((a, b) => (a - b) * c.dir)) {
      const s = mid + s0,
        left = (s - c.s) * c.dir;
      if (left < 13 || left > 40) continue;
      const at = (k) => (z ? [side, s + k] : [s + k, side]);
      if ([-3.2, -1.6, 0, 1.6, 3.2].some((k) => E.blocked(at(k)[0], 0.045, at(k)[1], 1.02))) continue;
      const [x, y] = at(0);
      if (
        E.life.cars.some(
          (o) =>
            o !== c &&
            ((Math.hypot(o.x - x, o.z - y) < 5.2 && (o.pull > 1.5 || o.empty)) ||
              (o.park &&
                o.park.axis === c.axis &&
                o.park.line === c.line &&
                o.park.dir === c.dir &&
                Math.abs(o.park.s - s) < 5.2)),
        ) ||
        Math.hypot(E.player.x - x, E.player.z - y) < 3
      )
        continue;
      return { axis: c.axis, line: c.line, dir: c.dir, s, pull: 3 };
    }
    return null;
  }
  // The pavement beside a car, on its right.
  kerb(c, ahead = 0) {
    const [x, z] = fromCar(c, c.pull > 2 ? 1.95 : 4.6, ahead);
    return [x, z];
  }
  // Somebody gets out and does what `steps` say: ['go',x,z], ['wait',seconds,act,yaw], ['say',line], ['do',function]. right: through the door on the pavement side.
  out(c, steps, right = false) {
    const E = this.E,
      L = E.life,
      V = VEHICLES[c.type],
      at = [right ? 1 : -1, right ? -1 : 1]
        .map((k) => fromCar(c, k * (c.W / 2 + 0.42), V.roof ? V.roof[0] + 0.7 : -c.L / 2 + 1.4))
        .find(([x, z]) => !E.blocked(x, 0.05, z, 0.22)),
      ch = at && E.chunkAt(...at);
    if (!ch?.detail) return null;
    const p = L.person({ six: 0 });
    Object.assign(p, {
      ch,
      x: at[0],
      z: at[1],
      y: c.y || 0,
      dist: 0,
      yaw: c.yaw + (right ? -Math.PI / 2 : Math.PI / 2),
      scene: this,
      caper: true,
      script: steps,
      state: 'pause',
      act: 'idle',
      until: L.t + 0.5,
      dog: null,
    });
    c.sit = 0;
    E.sound('carOpen', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
    return p;
  }
  think(p) {
    const L = this.E.life,
      S = p.script?.shift();
    if (!S || p.fear > 0) {
      this.let(p);
      return;
    }
    const [what, a, b, d] = S;
    if (what === 'go') {
      p.path = [[a, b]];
      p.i = 0;
      p.then = null;
      p.state = 'walk';
      p.act = 'idle';
    } else if (what === 'wait') {
      p.state = 'pause';
      p.act = b || 'idle';
      if (d !== undefined) p.yaw = d;
      p.until = L.t + a;
    } else if (what === 'say') {
      this.say(p, a);
      p.state = 'pause';
      p.act = 'chat';
      p.until = L.t + (b || 3);
    } else {
      p.state = 'pause';
      p.until = 0;
      a(p);
    }
  }
  let(p) {
    p.cross = false;
    p.scene = p.caper = p.script = null;
    p.state = 'think';
    p.path = null;
    p.act = 'idle';
  }
  say(p, line) {
    p.cross = true;
    const E = this.E,
      d = Math.hypot(p.x - E.player.x, p.z - E.player.z);
    p.said = line;
    if (d < 26) E.sound('voice', E.nearness(p.x, p.z) * 0.7 * E.openAir(), [p.x, p.z]);
    if (d < 9 && E.openAir() > 0.3)
      E.caption({ name: p.name, what: 'In the street', line }, Math.min(4.5, 1.6 + line.length * 0.05));
  }
  // Back behind the wheel. Without somebody to drive it the car stays where it is, for anybody to take.
  aboard(c, p) {
    const E = this.E;
    if (p && !p.dead) {
      E.sound('carClose', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
      E.life.remove(p);
    }
    delete c.sit;
    Object.assign(c, { double: null, bump: null, parked: false, park: null, stuck: 0, brake: false });
    if (c.pull > 1.5) c.leaving = true;
  }
  abandon(c) {
    Object.assign(c, {
      double: null,
      bump: null,
      park: null,
      parked: true,
      brake: false,
      empty: { carColor: c.color.getHex() },
      age: 0,
    });
  }
  // Arrived where it wanted to stop.
  stopped(c) {
    const E = this.E,
      k = c.errand;
    c.errand = null;
    if (k === 'park') {
      Object.assign(c, { v: 0, parked: true, park: null, stuck: 0, brake: false, pitch: 0 });
      const [x, z] = this.kerb(c, -0.2),
        p = this.out(c, [
          ['do', () => E.sound('carClose', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z])],
          ['go', ...fromCar(c, -(c.W / 2 + 0.42), c.L / 2 + 0.6)],
          ['go', ...fromCar(c, 1.95, c.L / 2 + 0.6)],
        ]);
      c.empty = { carColor: c.color.getHex() };
      c.age = 0;
      if (!p) return;
      if (E.blocked(...[fromCar(c, 0, c.L / 2 + 0.6)].map((q) => [q[0], 0.05, q[1], 0.2])[0])) {
        const q = fromCar(c, c.W / 2 + 0.42, -0.2);
        p.x = q[0];
        p.z = q[1];
        p.script = [['go', x, z]];
      }
      return;
    }
    // In the second row: whoever has a parcel, or is waiting for somebody, takes their time.
    Object.assign(c, { v: 0, parked: true, park: null, double: { t: rnd(16, 30) }, stuck: 0, brake: false });
    const [x, z] = this.kerb(c, -1),
      back = fromCar(c, c.W / 2 + 0.42, -0.4),
      yaw = Math.atan2(c.x - x, c.z - z);
    const p = (c.double.p = this.out(
      c,
      [
        ['go', x, z],
        ['wait', c.double.t - 7, WAITS[c.type]?.[1] === 'stock' ? 'write' : 'phone', yaw + Math.PI],
        ['go', ...back],
        ['do', (q) => this.aboard(c, q)],
      ],
      true,
    ));
    if (p && c.type === 'van') p.load = true;
    if (!p) c.double.t = 6;
  }
  // A parked car whose owner comes back: they walk up, get in, look round and pull out.
  fetch() {
    const E = this.E,
      L = E.life,
      pl = E.player,
      C = E.CELL;
    for (const ch of E.localChunks(pl.x, pl.z, 1)) {
      if (!ch.l || ch.l.estate || ch.l.valley) continue;
      for (const q of ch.cars) {
        if (!q.alive || q.occupied || q.harm || q.carType === 'truck' || q.carType === 'fire' || Math.random() < 0.5)
          continue;
        const dx = q.x - ch.l.x,
          dz = q.z - ch.l.z,
          z = Math.abs(Math.abs(dx) - BAY) < 0.5,
          o = z ? dx : dz;
        if (!z && Math.abs(Math.abs(dz) - BAY) > 0.5) continue;
        const d = Math.hypot(q.x - pl.x, q.z - pl.z);
        if (d < 7 || d > 48) continue;
        const line = z ? (dx > 0 ? ch.ix : ch.ix - 1) : dz > 0 ? ch.iz : ch.iz - 1,
          dir = z ? (dx > 0 ? 1 : -1) : dz > 0 ? -1 : 1,
          yaw = z ? (dir < 0 ? 0 : Math.PI) : dir > 0 ? -Math.PI / 2 : Math.PI / 2;
        if (!street(z ? 'z' : 'x', line, z ? ch.iz : ch.ix) || Math.abs(angle(yaw - q.angle)) > 0.2) continue;
        const p = L.people.find(
          (p) =>
            p.ch === ch &&
            !p.room &&
            !p.scene &&
            !p.staff &&
            !p.role &&
            !p.dog &&
            !p.kid &&
            !p.six &&
            !p.fear &&
            !p.star &&
            !p.bike &&
            !p.leaving &&
            !p.warden &&
            (p.state === 'walk' || p.state === 'pause') &&
            Math.hypot(p.x - q.x, p.z - q.z) < 16,
        );
        if (!p) continue;
        const k = o > 0 ? -1 : 1,
          at = z ? [ch.l.x + Math.sign(dx) * 19.8, q.z] : [q.x, ch.l.z + Math.sign(dz) * 19.8],
          door = z ? [q.x - Math.sign(dx) * 1.25, q.z] : [q.x, q.z - Math.sign(dz) * 1.25];
        if (p.spot) {
          p.spot.used = null;
          p.spot = null;
        }
        if (p.next) {
          p.next.spot.used = null;
          p.next = null;
        }
        p.cross = null;
        Object.assign(p, {
          scene: this,
          caper: true,
          path: null,
          act: 'idle',
          script: [
            ['wait', 0.8, 'idle'],
            ['do', (m) => this.enter(m, q, { axis: z ? 'z' : 'x', line, dir, s: z ? q.z : q.x })],
          ],
        });
        p.then = null;
        L.go(p, at[0], at[1], 'drivers');
        return true;
      }
    }
    return false;
  }
  enter(p, q, w) {
    const E = this.E,
      L = E.life;
    if (!q.alive || q.occupied || Math.hypot(p.x - q.x, p.z - q.z) > 4.5) {
      this.let(p);
      return;
    }
    const c = E.physics.loosen(q);
    if (!c) {
      this.let(p);
      return;
    }
    E.sound('carOpen', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
    Object.assign(c, w, {
      empty: null,
      parked: false,
      v: 0,
      cruise: rnd(8.2, 11.5),
      turn: null,
      honk: 0,
      pull: 3,
      leaving: true,
      hold: 1.6,
    });
    L.remove(p);
    L.plan(c);
    L.lane(c);
  }
  // Whether somebody may leave the kerb now.
  clear(c) {
    for (const o of this.E.life.cars) {
      if (o === c || o.empty || o.turn || o.axis !== c.axis || o.line !== c.line || o.dir !== c.dir) continue;
      const f = (c.s - o.s) * c.dir;
      if (f > -7 && f < 8 + o.v * 2.4 && !(o.v < 0.3 && f > 7)) return false;
    }
    return true;
  }
  // ---------- A bump ----------
  bump() {
    const E = this.E,
      L = E.life,
      pl = E.player,
      C = E.CELL;
    for (const b of L.cars) {
      if (!this.lane(b) || b.v > 6.5 || b.type === 'bus') continue;
      const d = Math.hypot(b.x - pl.x, b.z - pl.z),
        mid = ((((b.s / C - 0.5) % 1) + 1) % 1) * C;
      if (
        d < 10 ||
        d > 46 ||
        mid < 15 ||
        mid > C - 15 ||
        !E.chunkAt(b.x, b.z)?.detail ||
        !L.inView({ x: b.x, y: 0, z: b.z })
      )
        continue;
      const a = L.cars.find(
        (o) =>
          o !== b &&
          this.lane(o) &&
          o.type !== 'bus' &&
          o.axis === b.axis &&
          o.line === b.line &&
          o.dir === b.dir &&
          (o.s - b.s) * b.dir > 0 &&
          (o.s - b.s) * b.dir < (o.L + b.L) / 2 + 5,
      );
      if (!a) continue;
      a.bump = b.bump = { a, b, t: 0, step: 0, say: quarrel(Math.random()), i: 0, p: [] };
      return a.bump;
    }
    return null;
  }
  quarrel(o, dt) {
    const E = this.E,
      L = E.life,
      { a, b } = o;
    o.t += dt;
    const gone =
      !L.cars.includes(a) ||
      !L.cars.includes(b) ||
      a.wreck ||
      b.wreck ||
      a.bail ||
      b.bail ||
      a.empty ||
      b.empty ||
      o.p.some((p) => p && (p.dead || p.fear > 0 || p.state === 'down')) ||
      o.t > 75;
    if (gone) {
      for (const c of [a, b])
        if (L.cars.includes(c) && !c.empty && !c.bail)
          o.step > 1 && o.p[c === a ? 0 : 1]?.state === 'down' ? this.abandon(c) : this.aboard(c);
      for (const p of o.p) if (p && !p.dead && p.scene === this) this.let(p);
      return false;
    }
    if (o.step === 0) {
      // the last metres, and the bang
      const g = (a.s - b.s) * b.dir - (a.L + b.L) / 2;
      a.v = Math.max(0, a.v - 6 * dt);
      if (g > 0.03) b.s += Math.min(g, Math.max(2.4, b.v) * dt) * b.dir;
      else {
        b.v = 0;
        a.v = 0;
        const [x, z] = fromCar(b, 0, -b.L / 2);
        E.sound('punch', 0.9 * E.nearness(x, z), [x, z]);
        E.sound('clank', E.nearness(x, z), [x, z]);
        E.bodywork.dent(a, ...fromCar(a, 0.2, a.L / 2), 5.5);
        E.bodywork.dent(b, x, z, 5.5);
        E.puff(x, 0.7, z, 0.5, 3);
        o.step = 1;
        o.at = o.t + 1.4;
      }
      L.lane(a);
      L.lane(b);
      a.brake = b.brake = true;
      if (o.t > 5 && o.step === 0) o.t = 99;
      return true;
    }
    if (o.t < o.at) return true;
    if (o.step === 1) {
      const at = [-0.5, 1.0].map((k) => fromCar(a, (a.pull > 2 ? 0 : 1.75) + 2.75, a.L / 2 + k)),
        yaw = Math.atan2(at[1][0] - at[0][0], at[1][1] - at[0][1]);
      o.p = [a, b].map((c, i) =>
        this.out(
          c,
          [
            ['go', ...fromCar(c, c.W / 2 + 0.45, 0.4)],
            ['go', ...at[i]],
            ['wait', 60, 'chat', yaw + (i ? Math.PI : 0)],
          ],
          true,
        ),
      );
      if (!o.p[0] || !o.p[1]) {
        for (const p of o.p) if (p) this.E.life.remove(p);
        o.p = [];
        o.t = 99;
        return true;
      }
      o.step = 2;
      o.at = o.t + 5.5;
      return true;
    }
    if (o.step === 2) {
      const l = o.say[o.i++];
      if (l) {
        const p = o.p[l[0]];
        this.say(p, l[1]);
        o.p.forEach((q, i) => {
          q.act = i === l[0] ? 'chat' : 'idle';
        });
        o.at = o.t + 2.2 + l[1].length * 0.045;
        return true;
      }
      o.p.forEach((p, i) => {
        const c = i ? b : a;
        p.script = [
          ['go', ...fromCar(c, c.W / 2 + 0.45, 0.4)],
          [
            'do',
            (q) => {
              this.aboard(c, q);
              o.p[i] = null;
            },
          ],
        ];
        p.state = 'think';
      });
      o.step = 3;
      return true;
    }
    if (!o.p[0] && !o.p[1]) return false;
    return true;
  }
  // The player has driven into somebody: they get out, say what they think, and wait beside what is left of their car.
  struck(c, hard) {
    if (
      c.unit ||
      c.works ||
      c.empty ||
      c.enemy ||
      c.race ||
      c.wagon ||
      c.carrier ||
      c.way ||
      c.mad ||
      c.type === 'tank'
    )
      return;
    c.mad = { t: 1.8, hard };
  }
  scold(c, dt) {
    const E = this.E,
      L = E.life,
      m = c.mad;
    if ((m.t -= dt) > 0 || (c.wreck && !m.late)) {
      if (m.t < -9) m.late = true;
      return;
    }
    if (m.hard < 7 && !c.wreck) {
      c.mad = null;
      this.honk(c);
      return;
    }
    c.mad = null;
    if (c.wreck && !(c.wreck.up > 0.8)) return;
    const pl = E.player,
      p = this.out(c, [
        [
          'do',
          (q) => {
            const d = Math.hypot(pl.x - q.x, pl.z - q.z),
              k = Math.min(1, Math.max(0, d - 2.4) / (d || 1));
            if (d < 16) q.script.unshift(['go', q.x + (pl.x - q.x) * k, q.z + (pl.z - q.z) * k]);
          },
        ],
        [
          'do',
          (q) => {
            q.yaw = Math.atan2(pl.x - q.x, pl.z - q.z);
          },
        ],
        ['say', pick(SCOLDS), 4],
        ['wait', rnd(30, 45), 'phone'],
      ]);
    if (p) {
      this.abandon(c);
      c.owner = p;
    }
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      L = E.life,
      pl = E.player;
    for (const o of this.jobs.slice())
      if (!this.quarrel(o, dt)) {
        this.jobs.splice(this.jobs.indexOf(o), 1);
        for (const c of [o.a, o.b]) if (c.bump === o) c.bump = null;
      }
    for (const c of L.cars) {
      if (c.mad) this.scold(c, dt);
      if (c.double) {
        c.double.t -= dt;
        const p = c.double.p;
        if (c.bail || c.empty) {
          c.double = null;
          continue;
        }
        if (p && ((p.dead && c.double.t < -20) || p.state === 'down')) this.abandon(c);
        else if (c.double.t < -12 || (!p && c.double.t < 0)) {
          if (p && !p.dead && p.scene === this) this.let(p);
          this.aboard(c);
        }
      }
      if (c.errand && c.park && !c.turn) {
        const P = c.park,
          left = (P.s - c.s) * c.dir;
        if (Math.abs(left) < 1.7 && c.v < 0.45) this.stopped(c);
        else if (left < -3 || c.axis !== P.axis || c.line !== P.line) {
          c.park = c.errand = null;
        }
      }
      if (c.leaving) {
        if (c.hold > 0) c.hold -= dt;
        else if (c.hold !== -1 && this.clear(c)) c.hold = -1;
        if (c.hold === -1 && c.pull < 0.4) {
          c.leaving = false;
          delete c.hold;
        } else if (c.hold === undefined) c.hold = 0.8;
      }
    }
    if (E.atWar || (this.next -= dt) > 0) return;
    this.next = rnd(2.5, 5);
    if (this.calm) return;
    const near = L.cars.filter((c) => this.lane(c) && Math.hypot(c.x - pl.x, c.z - pl.z) < 75),
      stood = L.cars.filter((c) => c.double || c.errand).length,
      r = Math.random();
    if (r < 0.34 && stood < 3) {
      for (const c of near)
        if (['sedan', 'hatch', 'suv', 'pickup', 'van'].includes(c.type)) {
          const s = this.slot(c);
          if (s) {
            c.park = s;
            c.errand = 'park';
            break;
          }
        }
    } else if (r < 0.5 && stood < 2) this.second(near.find((c) => c.type === 'taxi' || c.type === 'van'));
    else if (r < 0.9) this.fetch();
    if ((this.bumps -= 4) < 0 && !this.jobs.length && !E.chased()) {
      const o = this.bump();
      if (o) {
        this.jobs.push(o);
        E.onlookers.see('bump', o.a.x, o.a.z, o);
        this.bumps = rnd(150, 320);
      } else this.bumps = 6;
    }
  }
  // Stop in the lane, half over to the side, somewhere with room before the next crossing.
  second(c) {
    if (!c) return false;
    const C = this.E.CELL,
      mid = Math.round(c.s / C) * C,
      s = mid + rnd(-7, 7);
    if ((s - c.s) * c.dir < 14) return false;
    const ch = this.E.chunkAt(c.x, c.z);
    if (!ch?.detail || ch.l.estate || ch.l.valley) return false;
    c.park = { axis: c.axis, line: c.line, dir: c.dir, s, pull: 0.9 };
    c.errand = 'double';
    return true;
  }
}
