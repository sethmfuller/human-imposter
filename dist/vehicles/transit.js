// Taxis, trams and buses: going somewhere without driving, and looking out of the window.
// fare(), route(), dropAt(), nextStop() and stopName() are pure and tested in tests/. Transit connects them to the running game through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { CELL, street, tramLine } from '../world/ground.js';
import { VEHICLES } from './models.js';
import { toCar, fromCar } from '../people/nav.js';
import { follow, kerbs } from '../people/crew.js';

export const FARE = { flag: 5, metres: 30, tram: 3, bus: 3 }; // dollars to get in, metres for one more dollar, and what a ticket costs
export const STOPS = 2; // a tram stops at every second block
const DWELL = 8,
  WAIT = 26,
  HAIL = 26,
  BLOCK = CELL,
  YELLOW = 0xe0a81e,
  ROUTE14 = 0x2f6db5,
  TRAM = 0xb8382c;
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  mod = (a, n) => ((a % n) + n) % n,
  $ = (id) => document.getElementById(id),
  dollars = (n) => '$' + n;

// ---------- Rules (pure) ----------
export const fare = (metres) => FARE.flag + Math.ceil(Math.max(0, metres) / FARE.metres);
const idOf = (s) => s.axis + s.line + ',' + s.dir + ',' + s.k;
// The shortest way from one stretch of road to another, as a table: which turn to take on which stretch. blocks: how long it is. Null when there is none.
export function route(from, to, open = street, limit = 9000) {
  const goal = idOf(to),
    came = new Map([[idOf(from), null]]),
    Q = [from];
  for (let i = 0; i < Q.length && i < limit; i++) {
    const s = Q[i],
      id = idOf(s);
    if (id === goal) {
      const turns = new Map();
      let n = 0;
      for (let c = came.get(id); c; c = came.get(c.id)) {
        turns.set(c.id, c.m);
        n++;
      }
      return { turns, blocks: n };
    }
    for (const m of ['S', 'R', 'L']) {
      const n = follow(s, m),
        j = idOf(n);
      if (came.has(j) || !open(n.axis, n.line, n.dir > 0 ? n.k : n.k + 1)) continue;
      came.set(j, { id, m });
      Q.push(n);
    }
  }
  return null;
}
// Where a taxi can stop that is nearest to a place: the kerb of the block there, or of one beside it.
export function dropAt(x, z, open = street) {
  let best = null,
    min = 1e9;
  const X = Math.round(x / CELL),
    Z = Math.round(z / CELL);
  for (let r = 0; r <= 4 && !best; r++)
    for (let i = -r; i <= r; i++)
      for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        for (const K of kerbs(X + i, Z + j)) {
          const a = K.axis === 'z',
            mid = (a ? Z + j : X + i) * CELL;
          if (!open(K.axis, K.line, a ? Z + j : X + i)) continue;
          const s = clamp(a ? z : x, mid - 9, mid + 9),
            o = (K.line + 0.5) * CELL,
            d = a ? Math.hypot(o - x, s - z) : Math.hypot(s - x, o - z);
          if (d < min) {
            min = d;
            best = { ...K, s, pull: 0.9 };
          }
        }
      }
  return best;
}
// The next place to stop at on the way, at least `room` metres ahead: the middle of every n-th block.
export function nextStop(s, dir, n = STOPS, room = 15) {
  let i = dir > 0 ? Math.ceil((s + room) / CELL) : Math.floor((s - room) / CELL);
  while (mod(i, n)) i += dir;
  return i * CELL;
}
const PLACES = [
  'Pleasant Corner',
  'Second Best Street',
  'The Other Bakery',
  'Quiet Wall',
  'Handshake Square',
  'Umbrella Row',
  'Good Morning Lane',
  'Seven Benches',
  'Lost Glove',
  'Warm Lamp',
  'The Long Queue',
  'Elbow Bend',
  'Almost There',
  'Nice Hedge',
];
export const stopName = (k, i) =>
  k === 0 && i === 0 ? 'Plaza and City Hall' : PLACES[mod((i / STOPS) * 5 + k * 3, PLACES.length)];

// What drivers and passengers say.
const CHAT = [
  'I have driven this street nine thousand times. It has not said thank you once.',
  'You sit very well. Most people sit too much.',
  'My other passenger today was a plant. It tipped.',
  'I never ask where people come from. Where do you come from?',
  'They say it will be weather tomorrow.',
  'I like red lights. They are the only ones who tell me what they want.',
  'Do you hear that? That is the engine. It is on our side.',
  'Some people talk to the driver. I find that very human of them.',
  'If you look left you will see a building. If you look right as well.',
  'I once took a shortcut. We do not speak of it.',
  'The secret of driving is to look as if you meant it.',
  'My cousin drives the tram. He says steering is for the undecided.',
  'I am required to have an opinion about football. It is round.',
  'You may adjust the window. It enjoys being asked.',
];
const FELLOWS = [
  'Is this seat also a chair?',
  'I always get off one stop early. It surprises them.',
  'I have been on here since Tuesday.',
  'Look, a dog. Do not wave.',
  'I hold on to the pole. The pole holds on to me.',
  'My stop is the one with the ground.',
  'Somebody left an umbrella. It has been very quiet.',
  'I bought two tickets. One is for later.',
  'This is my favourite window.',
  'We are all facing the same way. How comforting.',
];
const REFUSE = 'The driver has seen the wardens behind you, and looks the other way.';

export class Transit {
  constructor(E) {
    this.E = E;
    this.cabs = new Map();
    this.riders = [];
    this.look = false;
    this.next = new Map();
    this.slow = 0;
    this.wait = 0;
    this.said = 0;
    this.shown = '';
    this.calm = location.hash === '#dev';
    this.job = null;
    $('rideNap').onclick = () => this.nap();
  }
  get on() {
    const r = this.E.rides.on;
    return r?.paid ? r : null;
  }
  // The car that is seen from inside, and is therefore not drawn.
  get inside() {
    return this.on && !this.look ? this.on.c : null;
  }
  get money() {
    return this.E.heist.wallet.cash;
  }
  reset() {
    for (const c of this.E.life.cars.slice())
      if (c.type === 'tram') this.E.life.cars.splice(this.E.life.cars.indexOf(c), 1);
    this.next.clear();
    this.gone();
  }
  // ---------- Stopping ----------
  free(c) {
    return !(
      c.empty ||
      c.wreck ||
      c.bail ||
      c.works ||
      c.park ||
      c.steer ||
      c.unit ||
      c.race ||
      c.turn ||
      c.way ||
      c.errand ||
      c.double ||
      c.bump ||
      c.parked
    );
  }
  // Sends a car to a place on its street. how: what it does there.
  halt(c, s, how, pull = 0.9) {
    Object.assign(c, {
      park: { axis: c.axis, line: c.line, dir: c.dir, s, pull: c.type === 'tram' ? 0 : pull },
      errand: null,
      call: { how, t: 0 },
    });
  }
  // It goes on.
  go(c) {
    this.E.crew.leave(c);
    c.call = null;
    c.errand = null;
    c.cruise = c.type === 'tram' ? 10.5 : c.type === 'bus' ? 10 : rnd(9, 11.5);
  }
  taxi() {
    const E = this.E,
      pl = E.player;
    let b = null,
      d = HAIL;
    if (pl.y > 1 || pl.y < -0.5) return null;
    for (const c of E.life.cars) {
      if (c.type !== 'taxi' || !this.free(c)) continue;
      const x = c.x - pl.x,
        z = c.z - pl.z,
        l = Math.hypot(x, z);
      if (l > d || l < 3 || (-Math.sin(pl.yaw) * x - Math.cos(pl.yaw) * z) / l < 0.72) continue;
      d = l;
      b = c;
    }
    return b;
  }
  // Whatever has stopped here and lets people in.
  open() {
    const E = this.E,
      pl = E.player;
    if (pl.y > 1 || pl.y < -0.5) return null;
    let b = null,
      min = 1e9;
    for (const c of E.life.cars) {
      if (!c.call || !c.parked || c.wreck || c.empty) continue;
      const [u, v] = toCar(c, pl.x, pl.z),
        d = Math.max(0, Math.abs(u) - c.W / 2, Math.abs(v) - c.L / 2);
      if (d > (c.type === 'taxi' ? 2.6 : 4) || d >= min) continue;
      min = d;
      b = c;
    }
    return b;
  }
  hint() {
    if (this.on || this.E.getVehicle()) return null;
    const c = this.open();
    if (c)
      return c.type === 'taxi'
        ? 'E · Get into the taxi'
        : 'E · Get on the ' + (c.type === 'tram' ? 'tram' : 'bus') + ' · ' + dollars(FARE[c.type]);
    const t = !this.E.indoors() && this.taxi();
    if (t) return 'E · Hail the taxi';
    return this.job === 'bus' ? 'The 14 is on its way' : null;
  }
  interact() {
    if (this.on || this.E.getVehicle()) return false;
    const c = this.open();
    if (c) {
      this.board(c);
      return true;
    }
    const t = !this.E.indoors() && this.taxi();
    if (!t) return false;
    this.hail(t);
    return true;
  }
  // A raised hand. The taxi stops at the nearest kerb it can still reach.
  hail(c) {
    const E = this.E,
      pl = E.player;
    E.reachFor?.({ x: c.x, y: 1.9, z: c.z, d: 0 }, 0.9);
    if (E.chased()) {
      E.notify(REFUSE);
      return;
    }
    const s = c.axis === 'z' ? pl.z : pl.x,
      q = E.drivers.slot(c),
      lane = clamp((s - c.s) * c.dir, 11, 60),
      at = c.s + lane * c.dir,
      m = Math.round(at / CELL) * CELL,
      safe = clamp(at, m - 15, m + 15);
    if (q && Math.abs(q.s - s) < 16) this.halt(c, q.s, 'taxi', 3);
    else this.halt(c, (safe - c.s) * c.dir > 8 ? safe : m + (c.dir > 0 ? CELL - 14 : 14 - CELL), 'taxi');
    E.sound('honk', E.nearness(c.x, c.z) * 0.5, [c.x, c.z]);
    E.notify('The taxi has seen you. It is stopping.');
  }
  // Sent for with the phone.
  order() {
    const E = this.E,
      pl = E.player,
      ch = E.chunkAt(pl.x, pl.z);
    if (E.chased()) return REFUSE;
    if (this.job) return 'One is already on its way.';
    if (!ch || pl.y < -1 || ch.l.estate || ch.l.valley || !ch.detail)
      return 'No taxi comes here. Go to a street in the city.';
    const park = E.crew.bay(ch, [{ x: pl.x, z: pl.z }]),
      c = park && E.crew.arrive(park, 'taxi', YELLOW);
    if (!c) return 'No taxi is free at the moment. Try again in a minute.';
    c.call = { how: 'taxi', t: 0 };
    c.phone = true;
    this.job = 'taxi';
    this.sent = c;
    return 'A taxi is on its way to you.';
  }
  bus(p) {
    const E = this.E,
      ch = p.ch,
      park = { axis: 'x', line: ch.iz, dir: -1, k: ch.ix - 1, s: p.x, pull: 0.9 },
      c = street('x', ch.iz, ch.ix) && E.crew.arrive(park, 'bus', ROUTE14);
    if (!c) return false;
    c.call = { how: 'stop', t: 0 };
    this.job = 'bus';
    this.sent = c;
    return true;
  }
  // ---------- Getting on ----------
  board(c) {
    const E = this.E,
      kind = c.type,
      V = VEHICLES[kind];
    if (E.chased()) {
      E.notify(REFUSE);
      return;
    }
    if (kind === 'taxi') {
      if (this.money < FARE.flag) {
        E.notify('A taxi costs at least ' + dollars(FARE.flag) + ', and it must be cash.');
        return;
      }
    } else {
      if (!E.heist.wallet.spend(FARE[kind])) {
        E.notify('A ticket costs ' + dollars(FARE[kind]) + ', and it must be cash.');
        return;
      }
      E.heist.saveMoney();
    }
    if (this.sent === c) {
      this.job = null;
      this.sent = null;
    }
    const pl = E.player,
      [u, v] = toCar(c, pl.x, pl.z),
      taxi = kind === 'taxi';
    E.sound(taxi ? 'carOpen' : 'beep', 0.8);
    const D = taxi
      ? { half: 0, front: 0.92, rear: 0.92, seat: 0.04, floor: 0.3 }
      : { half: 0.34, front: -V.L / 2 + 2.4, rear: V.L / 2 - 1.1, seat: 0, floor: V.floor };
    E.rides.on = {
      c,
      D,
      u: D.seat,
      v: clamp(v, D.front, D.rear),
      low: false,
      t: 0,
      from: [u, v, pl.y - (c.y || 0)],
      yaw: c.yaw,
      paid: kind,
      eye: taxi ? 0.88 : 1.6,
    };
    pl.yaw = c.yaw;
    pl.pitch = 0;
    Object.assign(pl, { vy: 0, kx: 0, kz: 0, grounded: true });
    this.metres = 0;
    this.paid = taxi ? 0 : FARE[kind];
    this.goal = null;
    this.ask = false;
    this.want = false;
    this.said = E.life.t + rnd(9, 16);
    this.look = false;
    this.nap1 = 0;
    this.fill(c);
    $('rideHud').classList.remove('hidden');
    document.body.classList.add('riding');
    if (taxi) this.where();
    else
      E.notify(
        (kind === 'tram' ? 'Tram' : 'Route 14') + ' · walk about, look out of the windows. E asks the driver to stop.',
      );
    this.shown = '';
    E.rides.render();
  }
  // The driver asks where to go.
  where() {
    const E = this.E,
      r = this.on,
      c = r.c,
      t = E.aim(),
      O = [],
      far = (o) => Math.hypot(o.x - c.x, o.z - c.z) > 45;
    if (t && far(t))
      O.push({ text: 'To ' + (t.name || 'the marker') + '.', x: t.x, z: t.z, name: t.name || 'the marker' });
    const own = E.flat.own ? E.flat.place?.() : null;
    if (own && far(own) && !(t && Math.hypot(t.x - own.x, t.z - own.z) < 30))
      O.push({ text: 'Home, please.', ...own, name: 'your flat' });
    for (const q of [
      { text: 'The embassy. The gate will do.', x: 0, z: 3 * CELL + 12, name: 'the embassy gate' },
      { text: 'The plaza, please.', x: 0, z: 20, name: 'the plaza' },
    ])
      if (O.length < 3 && far(q)) O.push(q);
    O.push({ text: 'Just drive. I want to look out of the window.', tour: true });
    this.driver.talk = 30;
    E.cover.question = { p: this.driver, left: 40, options: O.map((o) => o.text), run: (i) => this.tell(O[i]) };
    E.speak(
      {
        name: this.driver.name,
        what: 'Taxi driver',
        line: pick([
          'Where to? I know all of it.',
          'Where would you like to be?',
          'Good day. Point at something and I will drive to it.',
        ]),
        choices: O.map((o) => o.text),
      },
      40,
    );
    this.ask = true;
    c.call.t = -60;
  }
  tell(o) {
    const E = this.E,
      r = this.on;
    if (!r) return;
    const c = r.c;
    this.ask = false;
    if (o.tour) {
      this.goal = null;
      this.go(c);
      c.cruise = 9.5;
      this.reply('Round and round. My favourite direction.');
      return;
    }
    if (!this.head(c, o)) {
      this.reply('I do not think a road goes there. Shall we just drive?');
      this.go(c);
      return;
    }
    const price = fare(this.way * BLOCK);
    if (price > this.money) {
      this.reply(
        'That would be about ' + dollars(price) + '. I will take you as far as ' + dollars(this.money) + ' goes.',
      );
    } else this.reply('That will be about ' + dollars(price) + '. Hold on to your hat.');
    this.goal = o;
  }
  reply(line) {
    this.E.speak({ name: this.driver?.name || 'The driver', what: 'Taxi driver', line }, 4);
  }
  // Works out the way. The turns are looked up at each crossing; whoever has missed one is sent there anew.
  head(c, o) {
    const to = o.at || dropAt(o.x, o.z);
    if (!to) return false;
    const here = () => ({
      axis: c.axis,
      line: c.line,
      dir: c.dir,
      k: c.dir > 0 ? Math.ceil((c.s + 6) / CELL - 0.5) : Math.floor((c.s - 6) / CELL - 0.5),
    });
    let R = route(here(), to);
    if (!R) return false;
    this.E.crew.leave(c);
    c.call = null;
    c.errand = null;
    c.park = { ...to };
    c.cruise = 13;
    c.call = { how: 'there', t: 0 };
    this.way = R.blocks;
    c.steer = (k) => {
      const id = idOf({ axis: c.axis, line: c.line, dir: c.dir, k });
      if (!R.turns.has(id)) R = route({ axis: c.axis, line: c.line, dir: c.dir, k }, c.park) || R;
      return R.turns.get(id);
    };
    this.E.life.plan(c);
    return true;
  }
  // E while riding. Returns whether there is nothing more to do: standing still, the player simply gets out.
  press() {
    const r = this.on,
      E = this.E;
    if (!r) return false;
    const c = r.c;
    if (c.parked && c.v < 0.3) return false;
    if (c.wreck) return false;
    if (this.want) return true;
    this.want = true;
    if (r.paid === 'taxi') {
      E.cover.closeQuestion();
      this.goal = null;
      c.steer = null;
      const q = E.drivers.slot(c),
        at = c.s + c.dir * 13,
        m = Math.round(at / CELL) * CELL,
        s = q ? q.s : Math.abs(at - m) < 15 ? at : m + c.dir * (CELL - 14);
      if (c.turn) {
        this.want = false;
        return true;
      }
      this.halt(c, s, 'there', q ? 3 : 0.9);
      E.notify('The driver is looking for a place to stop.');
    } else {
      E.sound('beep', 0.7);
      if (!c.park && !c.turn) this.halt(c, r.paid === 'tram' ? nextStop(c.s, c.dir) : nextStop(c.s, c.dir, 1), 'stop');
      E.notify('Stopping at the next stop');
    }
    return true;
  }
  // The player has got out, or was taken out.
  gone() {
    const E = this.E;
    for (const p of this.riders) if (!p.dead) E.life.remove(p);
    this.riders = [];
    this.driver = null;
    for (const s of this.cabs.values()) s.group.visible = false;
    const c = this.car;
    this.car = null;
    this.look = false;
    if (!c) return;
    if (this.ask) E.cover.closeQuestion();
    this.ask = false;
    if (this.goal !== undefined && this.kind === 'taxi') this.pay();
    if (c.type === 'taxi') {
      c.steer = null;
      if (c.parked) c.call = { how: 'taxi', t: WAIT - 3 };
      else this.go(c);
    }
    $('rideNap').classList.add('hidden');
  }
  pay() {
    const E = this.E,
      n = Math.min(this.money, fare(this.metres));
    if (this.metres < 4 || !n) return;
    E.heist.wallet.spend(n);
    E.heist.saveMoney();
    E.notify('The ride cost ' + dollars(n) + '.');
    this.metres = 0;
  }
  // Eyes shut until it is there.
  nap() {
    if (this.on?.paid !== 'taxi' || !this.goal || this.nap1 || this.E.chased()) return;
    this.nap1 = 0.01;
    $('dreamClock').textContent = '';
    $('dream').textContent = 'You close your eyes for a moment.';
    $('sleep').classList.add('on');
  }
  arrive() {
    const E = this.E,
      r = this.on,
      c = r.c,
      o = this.goal,
      to = c.park,
      left = this.way * BLOCK;
    const mid = Math.round(to.s / CELL) * CELL,
      s = mid - to.dir * 14;
    Object.assign(c, { turn: null, axis: to.axis, line: to.line, dir: to.dir, s, v: 5, pull: 0, stuck: 0 });
    delete c.off;
    E.life.lane(c);
    for (const q of E.life.cars.slice())
      if (q !== c && Math.hypot(q.x - c.x, q.z - c.z) < 14) E.life.cars.splice(E.life.cars.indexOf(q), 1);
    const yaw = c.yaw;
    this.metres = Math.max(this.metres, left);
    E.goTo(c.x, c.z, yaw);
    r.yaw = yaw;
    E.passTime(Math.min(1, (left / 11 / 3600) * 60));
    this.head(c, { at: to }) || this.go(c);
    this.goal = o;
    $('sleep').classList.remove('on');
  }
  // ---------- Inside ----------
  // Everything is measured in the car's own metres: x to its right, y up, z to its rear.
  cab(type) {
    let s = this.cabs.get(type);
    if (s) return s;
    const E = this.E,
      V = VEHICLES[type];
    s = E.newSet('cab:' + type);
    const b = (x, y, z, w, h, d, c, m = 'plain') => E.box(s, x, y, z, w, h, d, c, null, m),
      g = (x, y, z, w, h, d, c, geo, m = 'plain', rx = 0, rz = 0) =>
        E.shape(s, x, y, z, w, h, d, c, geo, m, null, rx, 0, rz);
    if (type === 'taxi') {
      const DARK = 0x3b3e42,
        TRIM = 0x8a7f6c,
        hw = 0.8;
      b(0, 0.2, 0.35, 1.6, 0.05, 2.7, 0x1c1e20, 'carpet');
      b(0, 1.425, 0.42, 1.24, 0.03, 1.05, 0xcfcabd, 'fabric');
      for (const k of [-1, 1]) {
        b(k * hw, 0.56, 0.35, 0.06, 0.74, 2.7, DARK);
        b(k * (hw - 0.035), 0.78, 0.75, 0.05, 0.1, 0.9, TRIM);
        b(k * (hw - 0.05), 0.7, 0.05, 0.03, 0.03, 0.16, 0xb9bdc0, 'chrome');
        b(k * (hw - 0.05), 0.7, 1.0, 0.03, 0.03, 0.16, 0xb9bdc0, 'chrome');
        g(k * 0.735, 1.17, 0.33, 0.07, 0.56, 0.09, DARK, 'box', 'plain', 0, k * 0.33);
        g(k * 0.72, 1.18, -0.52, 0.06, 0.72, 0.06, DARK, 'box', 'plain', 0.92, k * 0.2);
        g(k * 0.7, 1.16, 1.33, 0.09, 0.7, 0.16, DARK, 'box', 'plain', -0.86, k * 0.2);
        b(k * 0.66, 1.4, 0.4, 0.08, 0.05, 1.15, DARK);
      }
      b(0, 1.425, -0.12, 1.26, 0.05, 0.08, DARK);
      b(0, 0.8, -0.86, 1.5, 0.26, 0.34, DARK);
      b(0, 0.48, -1.0, 1.56, 0.6, 0.04, 0x1c1e20);
      b(0, 0.93, -1.0, 1.5, 0.03, 0.3, TRIM);
      b(0.02, 0.8, -0.68, 0.34, 0.16, 0.03, 0x101214);
      b(0.02, 0.81, -0.66, 0.28, 0.1, 0.01, 0x8fe0c8, 'neon');
      b(0, 0.905, -1.55, 1.64, 0.03, 1.2, YELLOW, 'carPaint');
      for (const k of [-1, 1]) {
        g(k * 0.37, 0.52, 0.1, 0.5, 0.2, 0.52, TRIM, 'f_cushion', 'fabric');
        g(k * 0.4, 0.82, 0.36, 0.46, 0.56, 0.13, TRIM, 'f_cushion', 'fabric', -0.16);
        g(k * 0.4, 1.17, 0.42, 0.22, 0.13, 0.08, TRIM, 'f_cushion', 'fabric', -0.1);
        for (const e of [-0.05, 0.05]) b(k * 0.4 + e, 1.1, 0.4, 0.012, 0.08, 0.012, 0xb9bdc0, 'chrome');
        g(k * 0.37, 0.5, 1.02, 0.66, 0.22, 0.56, 0x9a8d78, 'f_cushion', 'fabric');
        g(k * 0.37, 0.84, 1.36, 0.66, 0.62, 0.16, 0x9a8d78, 'f_cushion', 'fabric', -0.24);
      }
      g(-0.37, 0.87, -0.52, 0.36, 0.36, 0.36, 0x15181a, 'ring', 'plain', 0.42);
      b(0.3, 1.3, -0.18, 0.24, 0.07, 0.03, 0x15181a);
      b(0.3, 1.3, -0.163, 0.21, 0.05, 0.01, 0x9fb4bd, 'metal');
      b(0.05, 1.02, -0.62, 0.16, 0.09, 0.04, 0x101214);
      b(0.05, 1.02, -0.597, 0.13, 0.06, 0.01, 0xff7a3a, 'neon');
    } else {
      const tram = type === 'tram',
        hw = V.W / 2 - 0.05,
        L = V.L,
        f = V.floor,
        top = V.H - 0.18,
        sill = f + 0.88,
        head = V.H - 0.62,
        WOOD = 0xa9754a,
        WALL = tram ? 0xe9dfc6 : 0xd9dcdc,
        SEAT = tram ? 0x9c6238 : 0x27508c,
        doors = V.doors;
      b(0, f - 0.03, 0, hw * 2, 0.06, L - 0.2, tram ? 0x7a5836 : 0x55595c, tram ? 'wood' : 'rubber');
      b(0, top, 0, hw * 2, 0.05, L - 0.2, WALL);
      b(0, top - 0.03, 0.6, 0.16, 0.03, L - 3.2, 0xfff0d0, 'neon');
      const n = Math.round((L - 1.6) / 1.25),
        step = (L - 1.6) / n;
      for (const k of [-1, 1]) {
        for (let i = 0; i < n; i++) {
          const z = -L / 2 + 0.8 + (i + 0.5) * step,
            door = k > 0 && doors.some((d) => Math.abs(d - z) < step * 0.55);
          if (door) {
            for (const q of [-0.5, 0, 0.5])
              b(k * hw, (f + head) / 2, z + q * step * 0.94, 0.04, head - f, 0.05, 0x33383b);
            b(k * hw, f + 0.4, z, 0.03, 0.75, step * 0.9, tram ? TRAM : ROUTE14);
            b(k * (hw - 0.12), f + 1.1, z - step * 0.42, 0.03, 1.2, 0.03, 0xd9b04a, 'chrome');
          } else {
            b(k * hw, (f + sill) / 2, z, 0.05, sill - f, step, tram ? WOOD : WALL, tram ? 'wood' : 'plain');
            b(k * (hw - 0.03), sill, z, 0.09, 0.05, step, tram ? 0x7c5230 : 0xb9bdc0, tram ? 'wood' : 'metal');
            if (!i) continue;
            g(
              k * (hw - 0.33),
              f + 0.42,
              z,
              0.5,
              tram ? 0.07 : 0.14,
              0.46,
              SEAT,
              tram ? 'box' : 'f_cushion',
              tram ? 'wood' : 'fabric',
            );
            g(
              k * (hw - 0.33),
              f + 0.76,
              z + 0.26,
              0.5,
              0.62,
              tram ? 0.05 : 0.11,
              SEAT,
              tram ? 'box' : 'f_cushion',
              tram ? 'wood' : 'fabric',
              -0.1,
            );
            b(k * (hw - 0.33), f + 0.2, z, 0.06, 0.4, 0.3, 0x33383b, 'metal');
            b(k * (hw - 0.33), f + 1.1, z + 0.3, 0.44, 0.03, 0.03, 0xd9b04a, 'chrome');
          }
          b(
            k * hw,
            (sill + head) / 2,
            z - step / 2,
            0.05,
            head - sill,
            0.08,
            tram ? WOOD : 0x33383b,
            tram ? 'wood' : 'plain',
          );
        }
        b(k * hw, (head + top) / 2, 0, 0.05, top - head, L - 0.2, WALL);
        b(k * 0.52, top - 0.16, 0.4, 0.03, 0.03, L - 3.6, 0xd9b04a, 'chrome');
        for (let z = -L / 2 + 3; z < L / 2 - 1; z += 1.1) b(k * 0.52, top - 0.28, z, 0.03, 0.18, 0.05, 0x5a3c22);
      }
      for (const z of [-L / 2 + 2.1, 0.4, L / 2 - 1.4])
        for (const k of [-1, 1]) E.shape(s, k * 0.56, (f + top) / 2, z, 0.04, top - f, 0.04, 0xd9b04a, 'cyl', 'chrome');
      for (const e of [-1, 1]) {
        const z = e * (L / 2 - 0.1);
        b(0, (f + sill) / 2, z, hw * 2, sill - f, 0.05, tram ? WOOD : WALL, tram ? 'wood' : 'plain');
        b(0, (head + top) / 2, z, hw * 2, top - head, 0.05, WALL);
        for (const k of [-1, 0, 1])
          if (k || tram) b(k * (k ? hw - 0.04 : 0.36), (sill + head) / 2, z, 0.08, head - sill, 0.05, 0x33383b);
      }
      b(-0.55, f + 0.5, -L / 2 + 0.45, 1.1, 1.0, 0.5, 0x33383b);
      b(-0.55, f + 1.02, -L / 2 + 0.5, 0.9, 0.04, 0.3, 0x101214);
      b(-0.35, f + 1.05, -L / 2 + 0.52, 0.3, 0.02, 0.12, 0x8fe0c8, 'neon');
      g(-0.62, f + 0.52, -L / 2 + 1.42, 0.46, 0.12, 0.44, 0x26282b, 'f_cushion', 'fabric');
      g(-0.62, f + 0.86, -L / 2 + 1.66, 0.46, 0.6, 0.1, 0x26282b, 'f_cushion', 'fabric');
      b(-0.62, f + 0.24, -L / 2 + 1.42, 0.08, 0.46, 0.08, 0x33383b, 'metal');
      b(-0.1, f + 0.55, -L / 2 + 1.8, 1.6, 1.1, 0.04, tram ? WOOD : 0xb9bdc0, tram ? 'wood' : 'metal');
      s.seats = [];
      for (let i = 1; i < n; i++)
        for (const k of [-1, 1]) {
          const z = -L / 2 + 0.8 + (i + 0.5) * step;
          if (z < -L / 2 + 2.4 || (k > 0 && doors.some((d) => Math.abs(d - z) < step * 0.55))) continue;
          s.seats.push([k * (hw - 0.33), z + 0.02, 0.46]);
        }
    }
    E.finishSet(s);
    s.group.visible = false;
    s.group.matrixAutoUpdate = false;
    E.scene.add(s.group);
    E.prepare(s.group);
    this.cabs.set(type, s);
    return s;
  }
  rider(u, v, h, floor, act, yaw = Math.PI, o = {}) {
    const E = this.E,
      p = Object.assign(E.life.person({ six: 0, ...o }), {
        ch: E.chunkAt(E.player.x, E.player.z),
        x: E.player.x,
        z: E.player.z,
        y: 0,
        state: 'beam',
        act,
        until: 1e9,
        dog: null,
        caper: true,
        scene: this,
        seat: [u, v, floor, yaw],
        spot: { h },
        dist: 2,
      });
    this.riders.push(p);
    return p;
  }
  think(p) {
    if (!this.riders.includes(p)) this.E.life.remove(p);
  }
  fill(c) {
    const V = VEHICLES[c.type],
      s = this.cab(c.type);
    this.car = c;
    this.kind = c.type;
    this.goal = null;
    if (c.type === 'taxi') {
      this.driver = this.rider(-0.37, 0.06, 0.36, -0.02, 'type');
      return;
    }
    this.driver = this.rider(-0.62, -V.L / 2 + 1.42, 0.56, V.floor, 'type');
    const list = s.seats.slice().sort(() => Math.random() - 0.5),
      n = Math.min(list.length - 3, Math.round(rnd(3, this.E.life.hour > 22 || this.E.life.hour < 6 ? 4 : 9)));
    for (let i = 0; i < n; i++) this.rider(list[i][0], list[i][1], list[i][2], V.floor, i % 3 ? 'sit' : 'phoneSit');
  }
  // After the traffic has moved, and before people are drawn: the cabin and everybody in it go along.
  place() {
    const r = this.on;
    if (!r) return;
    const E = this.E,
      c = r.c,
      M = E.bodywork.matrix(c, (this.at ||= new THREE.Matrix4())),
      s = this.cabs.get(c.type);
    if (s) {
      s.group.visible = !this.look;
      s.group.matrix.copy(M);
      s.group.matrixWorldNeedsUpdate = true;
    }
    const e = M.elements;
    for (const p of this.riders) {
      if (p.dead) continue;
      const [u, v, f, yaw] = p.seat;
      p.x = e[0] * u + e[4] * f + e[8] * v + e[12];
      p.y = e[1] * u + e[5] * f + e[9] * v + e[13];
      p.z = e[2] * u + e[6] * f + e[10] * v + e[14];
      p.yaw = c.yaw + yaw;
      p.dist = Math.hypot(p.x - E.player.x, p.z - E.player.z);
      p.hide = this.look;
    }
  }
  // C: from outside, or back in.
  view() {
    if (!this.on) return;
    this.look = !this.look;
    this.shown = '';
    this.E.rides.render();
  }
  camera(cam) {
    const r = this.on;
    if (!r || !this.look) return false;
    const E = this.E,
      pl = E.player,
      c = r.c,
      far = c.type === 'taxi' ? 6.2 : c.type === 'bus' ? 10.5 : 12.5,
      h = (c.y || 0) + (c.type === 'taxi' ? 1.3 : 2.4),
      p = clamp(-pl.pitch + 0.18, -0.12, 1.1),
      x = Math.sin(pl.yaw) * Math.cos(p),
      z = Math.cos(pl.yaw) * Math.cos(p),
      y = Math.sin(p);
    let d = 2;
    while (d < far && !E.blocked(c.x + x * (d + 0.3), h + y * d - 1.1, c.z + z * (d + 0.3), 0.25)) d += 0.3;
    cam.position.set(c.x + x * d, Math.max((c.y || 0) + 0.5, h + y * d), c.z + z * d);
    cam.lookAt(c.x, h, c.z);
    cam.updateMatrixWorld();
    return true;
  }
  // The lamps inside, for the city after dark.
  lights(all, light) {
    const c = this.inside;
    if (!c) return;
    const n = c.type === 'taxi' ? 0 : 3;
    for (let i = 0; i < n; i++) {
      const [x, z] = fromCar(c, 0, (i - 1) * VEHICLES[c.type].L * 0.3);
      all.push(light(x, (c.y || 0) + VEHICLES[c.type].H - 0.4, z, 5, 0xffe0b0, 3.6, 0.02, [0, -1, 0], 0.3));
    }
  }
  // The line under the speed.
  show() {
    const r = this.on,
      c = r.c,
      taxi = r.paid === 'taxi',
      still = c.v < 0.6;
    const left =
      this.goal && c.park
        ? Math.round(
            (Math.abs(c.x - (c.park.axis === 'x' ? c.park.s : (c.park.line + 0.5) * CELL)) +
              Math.abs(c.z - (c.park.axis === 'z' ? c.park.s : (c.park.line + 0.5) * CELL))) /
              10,
          ) * 10
        : 0;
    const what = taxi
      ? (this.goal ? '· To ' + this.goal.name + ' · ' + left + ' m' : this.ask ? '· Where to?' : '· Wherever it goes') +
        ' · ' +
        dollars(fare(this.metres))
      : r.paid === 'tram'
        ? c.parked
          ? '· ' + stopName(c.line, Math.round(c.s / CELL))
          : '· Next stop: ' + stopName(c.line, nextStop(c.park ? c.park.s - c.dir * 16 : c.s, c.dir) / CELL)
        : '· Route 14 · ' + (this.want ? 'stopping' : 'E · Ask for a stop');
    const v = Math.round(c.v * 3.6),
      key = [v, what, this.look, still].join('|');
    if (key === this.shown) return;
    this.shown = key;
    $('rideSpeed').textContent = v;
    $('rideWhat').textContent = what + (c.parked ? ' · E · Get out' : '');
    $('rideDuck').textContent = this.look ? 'C · Look from inside' : 'C · Look from outside';
    $('rideNap').classList.toggle('hidden', !(taxi && this.goal));
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      r = this.on;
    for (const c of L.cars) {
      const k = c.call;
      if (!k || c.wreck) continue;
      if (!c.parked) {
        if (
          c.park &&
          !c.turn &&
          c.v < 0.16 &&
          c.axis === c.park.axis &&
          c.line === c.park.line &&
          c.dir === c.park.dir &&
          Math.abs(c.s - c.park.s) < 3.4
        ) {
          Object.assign(c, { parked: true, v: 0, brake: false, pitch: 0, stop: true });
          k.t = k.t < 0 ? k.t : 0;
          c.last = c.s;
          E.sound(c.type === 'taxi' ? 'carOpen' : 'beep', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
          this.stopped(c);
        } else if (k.how === 'there' && c === r?.c && c.park && !k.near && Math.hypot(c.x - pl.x, c.z - pl.z) < 9)
          this.kerb(c, k);
      } else {
        k.t += dt;
        const mine = c === r?.c;
        if (
          k.t > (k.how === 'taxi' ? WAIT : k.how === 'there' ? 1e9 : DWELL) &&
          !(mine && this.want && k.t < DWELL * 2.4)
        ) {
          c.stop = false;
          const ph = this.sent === c;
          if (ph) {
            this.job = null;
            this.sent = null;
            E.notify(c.type === 'bus' ? 'The 14 has left.' : 'The taxi has given up waiting.');
          }
          if (mine) this.want = false;
          E.sound('carClose', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
          this.go(c);
        }
      }
    }
    if (this.sent && !L.cars.includes(this.sent)) {
      this.sent = null;
      this.job = null;
    }
    if ((this.slow -= dt) <= 0) {
      this.slow = 1;
      this.run();
      if (!this.on) this.waiting();
    }
    if (!r) return;
    const c = r.c;
    this.metres += c.v * dt;
    if (this.nap1) {
      this.nap1 += dt;
      if (this.nap1 > 1.3) {
        this.nap1 = 0;
        this.arrive();
      }
    }
    if (E.chased() && !this.want && !c.parked) {
      this.reply('Wardens! This is where you get out.');
      this.press();
    }
    if (c.parked && (E.chased() || this.over)) {
      this.over = false;
      E.rides.leave();
      return;
    }
    if (
      r.paid === 'taxi' &&
      !this.want &&
      !c.parked &&
      this.metres > 0 &&
      fare(this.metres + FARE.metres) > this.money
    ) {
      this.reply('That is all the money there was. It was a pleasure.');
      this.press();
    }
    if (c.parked && !E.cover.question && this.ask) {
      this.ask = false;
      this.tell({ tour: true });
    }
    if (L.t > this.said && !E.talking()) {
      this.said = L.t + rnd(16, 30);
      const near = this.riders.filter((p) => p !== this.driver && !p.dead).sort((a, b) => a.dist - b.dist)[0],
        p = r.paid === 'taxi' ? this.driver : near;
      if (p && !p.dead) {
        p.talk = 4;
        E.caption(
          {
            name: p.name,
            what: p === this.driver ? 'Taxi driver' : r.paid === 'tram' ? 'On the tram' : 'On the bus',
            line: pick(r.paid === 'taxi' ? CHAT : FELLOWS),
          },
          4.5,
        );
      }
    }
  }
  // Close to the end, now that the block is there: a free place at the kerb.
  kerb(c, k) {
    const P = c.park,
      d =
        Math.abs(c.x - (P.axis === 'x' ? P.s : (P.line + 0.5) * CELL)) +
        Math.abs(c.z - (P.axis === 'z' ? P.s : (P.line + 0.5) * CELL));
    if (d > 70 || this.want) return;
    k.near = true;
    const a = P.axis === 'z',
      mid = Math.round(P.s / CELL),
      ch = a
        ? this.E.chunkAt((P.line + (P.dir > 0 ? 0 : 1)) * CELL, mid * CELL)
        : this.E.chunkAt(mid * CELL, (P.line + (P.dir < 0 ? 0 : 1)) * CELL);
    if (!ch?.detail || ch.l.estate) return;
    const side = (P.line + 0.5) * CELL + (a ? -1 : 1) * P.dir * 4.75;
    for (const s of [0, -4.5, 4.5, -9, 9]
      .map((q) => mid * CELL + q)
      .sort((p, q) => Math.abs(p - P.s) - Math.abs(q - P.s)))
      if ([-3.2, -1.6, 0, 1.6, 3.2].every((q) => !this.E.blocked(a ? side : s + q, 0.045, a ? s + q : side, 1.02))) {
        P.s = s;
        P.pull = 3;
        return;
      }
  }
  stopped(c) {
    const r = this.on,
      E = this.E;
    if (c === r?.c) {
      if (r.paid === 'taxi') {
        if (this.goal) this.reply('Here we are. It was here all along.');
        this.pay();
        this.metres = 0;
        this.goal = null;
      } else this.change(c);
      this.want = r.paid === 'taxi' ? false : this.want;
      return;
    }
    if (c.type === 'taxi') {
      if (Math.hypot(c.x - E.player.x, c.z - E.player.z) < 30) E.notify('The taxi is waiting for you.');
      return;
    }
    this.change(c);
  }
  // People get on and off: those who wait nearby walk to the door, and some come out of it.
  change(c) {
    const E = this.E,
      L = E.life,
      V = VEHICLES[c.type],
      door = (i) => fromCar(c, c.W / 2 + 0.5, V.doors[i % V.doors.length]),
      ch = E.chunkAt(...fromCar(c, 7, 0));
    if (!ch?.detail) return;
    let n = 0;
    for (const p of L.people) {
      if (n >= 4) break;
      if (
        p.dead ||
        p.warden ||
        p.mayor ||
        p.star ||
        p.soldier ||
        p.scene ||
        p.caper ||
        p.guide ||
        p.kid ||
        p.game ||
        !['wait', 'phone'].includes(p.act) ||
        p.state !== 'act' ||
        !p.spot?.stop ||
        Math.hypot(p.x - c.x, p.z - c.z) > 13
      )
        continue;
      const [x, z] = door(n++);
      p.spot.used = null;
      p.spot = null;
      p.scene = this.boarding;
      p.caper = true;
      p.path = [[x, z]];
      p.i = 0;
      p.then = null;
      p.state = 'walk';
      p.act = 'idle';
    }
    const out = Math.floor(rnd(1, 3.4));
    for (let i = 0; i < out; i++) {
      const [x, z] = door(i),
        [a, b] = fromCar(c, c.W / 2 + (c.type === 'tram' ? 4.6 : 3.6), V.doors[i % V.doors.length] + rnd(-2, 2));
      if (E.blocked(x, 0.05, z, 0.2) || E.blocked(a, 0.16, b, 0.25)) continue;
      Object.assign(L.person({ six: 0 }), {
        ch,
        x,
        z,
        y: 0,
        yaw: c.yaw - Math.PI / 2,
        dist: 9,
        scene: this.leaving,
        caper: true,
        state: 'walk',
        path: [[a, b]],
        i: 0,
        then: null,
        act: 'idle',
        until: 0,
        dog: null,
      });
    }
  }
  // Those who walk to the door are gone once they are in; those who came out walk on as ever.
  boarding = { think: (p) => this.E.life.remove(p) };
  leaving = {
    think: (p) => {
      p.scene = null;
      p.caper = false;
      p.state = 'think';
    },
  };
  // Trams come along their street in both directions, a while apart.
  run() {
    const E = this.E,
      L = E.life,
      pl = E.player;
    for (const c of L.cars)
      if (c.type === 'tram' && !c.park && !c.turn && !c.wreck && !c.empty) {
        const s = nextStop(c.s, c.dir),
          d = (s - c.s) * c.dir;
        if (d < 46 && Math.abs(s - (c.last ?? 1e9)) > 20) this.halt(c, s, 'stop');
      }
    for (const c of L.cars)
      if (c.type === 'tram' && !c.wreck) {
        if (c.stuck > 5 && !(c.rang > L.t)) {
          c.rang = L.t + 6;
          E.sound('bell2', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
        }
        if (c.stuck > 14) this.shove(c);
      }
    if (this.calm || pl.y < -3 || E.flight?.on || E.fold?.on || E.atWar) return;
    const k = Math.round((pl.z / CELL - 0.5) / 10) * 10;
    if (!tramLine(k) || Math.abs((k + 0.5) * CELL - pl.z) > 80) return;
    for (const dir of [1, -1]) {
      if (L.cars.some((c) => c.type === 'tram' && c.line === k && c.dir === dir)) continue;
      const id = k + ',' + dir,
        t = this.next.get(id);
      if (t === undefined) {
        this.next.set(id, L.t + rnd(2, 9));
        continue;
      }
      if (L.t < t) continue;
      this.next.delete(id);
      this.tram(k, dir, pl.x - dir * rnd(98, 128));
    }
  }
  // A tram at place s on line k.
  tram(k, dir, s, look = false) {
    const E = this.E,
      L = E.life,
      V = VEHICLES.tram,
      f = mod(s / CELL - 0.5, 1) * CELL;
    if (f < 17 || f > CELL - 17) s += dir * (CELL / 2 - f);
    const c = {
      type: 'tram',
      axis: 'x',
      line: k,
      dir,
      s,
      v: 8,
      cruise: 10.5,
      L: V.L,
      W: V.W,
      color: new THREE.Color(TRAM),
      stuck: 0,
      pitch: 0,
      brake: false,
      turn: null,
      honk: 0,
      temper: 'easy',
    };
    L.plan(c);
    L.lane(c);
    if (!look && L.inView({ x: c.x, y: 0, z: c.z })) return null;
    if (L.cars.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 18)) return null;
    L.cars.push(c);
    return c;
  }
  // A car that nobody drives, left standing on the rails, is pushed aside.
  shove(c) {
    const E = this.E,
      o = E.life.cars.find(
        (o) =>
          o !== c &&
          (o.empty || o.wreck) &&
          Math.abs(toCar(c, o.x, o.z)[0]) < 2.4 &&
          toCar(c, o.x, o.z)[1] < 0 &&
          toCar(c, o.x, o.z)[1] > -c.L / 2 - 6,
      );
    if (!o || !E.physics.ready) return;
    const w = E.physics.release(o),
      m = w.body.mass(),
      k = c.dir;
    w.body.applyImpulse({ x: k * m * 1.5, y: m * 0.5, z: k * m * 4.2 }, true);
    E.sound('punch', E.nearness(c.x, c.z), [c.x, c.z]);
  }
  // Somebody who stands at a bus shelter for a moment gets a bus.
  waiting() {
    const E = this.E,
      pl = E.player;
    if (
      (this.calm && !this.force) ||
      this.job ||
      E.getVehicle() ||
      !E.onFoot() ||
      pl.y > 1 ||
      pl.y < -0.5 ||
      E.chased()
    ) {
      this.wait = 0;
      return;
    }
    const ch = E.chunkAt(pl.x, pl.z),
      p =
        ch?.detail &&
        ch.parts.find((p) => p.name === 'Bus shelter' && p.alive && Math.hypot(p.x - pl.x, p.z + 0.6 - pl.z) < 2.6);
    if (!p) {
      this.wait = 0;
      return;
    }
    if (++this.wait >= 5) {
      this.wait = -20;
      if (this.bus(p)) E.notify('The 14 is on its way. A ticket costs ' + dollars(FARE.bus) + '.');
    }
  }
  // The page on the phone.
  screen(B) {
    const E = this.E,
      el = (t, x, c) => {
        const e = document.createElement(t);
        if (x) e.textContent = x;
        if (c) e.className = c;
        return e;
      },
      b = el('button', 'Send a taxi to me', 'subbutton'),
      say = el(
        'p',
        this.job === 'taxi'
          ? 'A taxi is on its way to you.'
          : 'Taxis take cash: ' +
              dollars(FARE.flag) +
              ' to get in, and ' +
              dollars(1) +
              ' for every ' +
              FARE.metres +
              ' metres.',
      );
    b.onclick = () => {
      say.textContent = this.order();
    };
    B.append(el('h4', 'Taxi'), say, b);
    const k = Math.round((E.player.z / CELL - 0.5) / 10) * 10,
      x = Math.round(E.player.x / CELL / STOPS) * STOPS,
      d = Math.hypot(x * CELL - E.player.x, (k + 0.5) * CELL - E.player.z);
    B.append(
      el('h4', 'Tram'),
      el(
        'p',
        'The nearest stop is ' +
          stopName(k, x) +
          ', ' +
          Math.round(d / 10) * 10 +
          ' metres from here. A ticket costs ' +
          dollars(FARE.tram) +
          '.',
      ),
    );
    const m = el('button', 'Show the way to the stop', 'subbutton');
    m.onclick = () => {
      E.phone.set(x * CELL, (k + 0.5) * CELL - 8, stopName(k, x));
      E.phone.go('map');
    };
    B.append(m, el('h4', 'Bus'), el('p', 'Wait in any bus shelter and the 14 will come. It stops wherever you ask.'));
  }
}

// ---------- In the street ----------
// Rails, wires, poles and stops along the street of a tram. Every block draws the half of the street on its own side. Named by themselves, so no other part changes its number.
export function buildTram(E, ch, l) {
  const far = !ch.detail;
  for (const e of [1, -1]) {
    const k = e > 0 ? l.iz : l.iz - 1;
    if (!tramLine(k) || !street('x', k, l.ix)) continue;
    const Z = (k + 0.5) * CELL,
      z = Z - e * 1.75,
      X = l.x;
    for (const r of [-0.72, 0.72]) {
      E.box(ch, X, 0.026, z + r, CELL, 0.012, 0.15, 0x4a4d50, null, 'metal');
      E.box(ch, X, 0.034, z + r, CELL, 0.01, 0.06, 0xb4b8ba, null, 'metal');
    }
    E.box(ch, X, 0.02, z, CELL, 0.01, 1.26, 0x8b8a84, null, 'pave');
    if (far) continue;
    const ns = ch.ns,
      n = ch.nsCount;
    ch.ns = 'tram' + (e > 0 ? 's' : 'n') + '.';
    ch.nsCount = 0;
    const edge = Z - e * 6.55,
      free = (x, z, w, d) =>
        !ch.colliders.some(
          (c) =>
            c.minX < x + w / 2 &&
            c.maxX > x - w / 2 &&
            c.minZ < z + d / 2 &&
            c.maxZ > z - d / 2 &&
            c.minY < 2 &&
            c.maxY > 0.3,
        );
    E.box(ch, X, 5.7, z, CELL, 0.022, 0.022, 0x1c1f21, null, 'metal');
    for (const q of [-13.5, 13.5]) {
      const x = [q, q - 1.2, q + 1.2].map((v) => X + v).find((x) => free(x, edge, 0.5, 0.5));
      if (x === undefined) continue;
      const p = E.part(ch, 'Tram pole', x, 3.1, edge, 0.22, 6.2, 0.22, 0x2f4a44, { kind: 'prop' });
      E.shape(ch, x, 3.1, edge, 0.16, 6.1, 0.16, 0x2f4a44, 'cyl', 'metal', p);
      E.shape(ch, x, 0.5, edge, 0.3, 0.7, 0.3, 0x2f4a44, 'cyl', 'metal', p);
      E.box(ch, x, 6.0, (edge + z) / 2, 0.06, 0.06, Math.abs(edge - z) + 0.3, 0x2f4a44, p, 'metal');
      E.box(ch, x, 5.85, z, 0.03, 0.3, 0.03, 0x1c1f21, p, 'metal');
    }
    if (mod(l.ix, STOPS) === 0 && !l.estate) {
      const name = stopName(k, l.ix).toUpperCase(),
        back = Z - e * 7.6,
        x = [0, 4, -4, 7.5, -7.5].map((v) => X + v).find((x) => free(x, Z - e * 7.15, 4.4, 1.8));
      ch.tram = { line: k, x: x ?? X, z: Z - e * 7.2 };
      const sx = (x ?? X) + (x === undefined ? 0 : 2.6),
        sign = E.part(ch, 'Tram stop sign', sx, 1.6, edge, 0.12, 3.2, 0.12, 0x2f4a44, { kind: 'prop', solid: false });
      E.shape(ch, sx, 1.6, edge, 0.08, 3.1, 0.08, 0x2f4a44, 'cyl', 'metal', sign);
      for (const f of [0, Math.PI])
        E.sign(ch, 'TRAM · ' + name, sx, 3.0, edge + (f ? -0.04 : 0.04), 1.7, 0.36, '#8f2a20', '#fff3dc', f, sign);
      if (x === undefined) continue;
      const p = E.part(ch, 'Tram stop', x, 1.3, back + e * 0.05, 4, 2.6, 0.2, 0x2f4a44, { kind: 'prop' });
      p.window = true;
      for (const a of [-1.9, 1.9])
        for (const b of [0, 1.15]) E.box(ch, x + a, 1.35, back + e * b, 0.09, 2.4, 0.09, 0x2f4a44, p, 'metal');
      E.box(ch, x, 2.6, back + e * 0.6, 4.3, 0.1, 1.7, 0x8f2a20, p, 'metal');
      E.box(ch, x, 2.53, back + e * 0.6, 3.9, 0.03, 1.3, 0xfff0d0, p, 'glow');
      E.box(ch, x, 1.42, back, 3.7, 1.9, 0.03, 0xdff2f4, p, 'glass');
      E.box(ch, x - 0.2, 0.62, back + e * 0.34, 2.6, 0.06, 0.42, 0x9b7550, p, 'wood');
      for (const a of [-1.3, 0.9]) E.box(ch, x + a, 0.38, back + e * 0.34, 0.06, 0.46, 0.36, 0x2f4a44, p, 'metal');
      const yaw = e > 0 ? 0 : Math.PI,
        spot = (a, b, act, h) =>
          ch.spots.push({
            x: x + a,
            y: 0.16,
            z: back + e * b,
            ax: x + a,
            az: back + e * (b + 0.5),
            yaw,
            act,
            h,
            p,
            staff: false,
            f: 0,
            b: null,
            used: null,
            stop: true,
          });
      for (const a of [-1.1, -0.2, 0.7]) spot(a, 0.36, 'wait', 0.62);
      for (const a of [-1.5, 1.4]) spot(a, 0.95, 'phone', 0);
      E.addLight(ch, x, 2.4, back + e * 0.6);
      ch.lights.at(-1).p = p;
    }
    ch.ns = ns;
    ch.nsCount = n;
  }
}
