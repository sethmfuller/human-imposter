// Working undercover: a shift behind the counter of a café, driving the bus, and delivering what the shops have run out of. The trick is to be as bad at it as everybody else.
// Pure: pour(), punctual(), WAGES, due(). Jobs runs a shift, through E, the engine helpers from game.js.
import { USES } from '../buildings/purposes.js';
import { dollars } from './heist.js';
// What a cup or a stop pays, and what it does to suspicion.
export const WAGES = {
  cafe: { good: [140, -6], perfect: [180, 9], poor: [30, 2] },
  bus: { good: [260, -7], perfect: [300, 9], poor: [90, 2] },
  van: { good: [320, -6], perfect: [380, 8], poor: [140, 2] },
};
export const CUPS = 5,
  STOPS = 4,
  LINE = 0.8,
  CLOSE = 0.022,
  ZONE = [0.64, 0.96],
  LATE = [6, 50];
// A cup filled to f (1 is the rim). Exactly on the line is what a human would do.
export const pour = (f) => (Math.abs(f - LINE) <= CLOSE ? 'perfect' : f >= ZONE[0] && f <= ZONE[1] ? 'good' : 'poor');
// A bus that opens its doors t seconds after it was due. Nobody here is ever on time.
export const punctual = (t) => (t < LATE[0] ? 'perfect' : t <= LATE[1] ? 'good' : 'poor');
// Seconds to the next stop, in streets.
export const due = (a, b) => Math.round(10 + (Math.abs(a.x - b.x) + Math.abs(a.z - b.z)) / 8);
const ORDERS = [
  'One hot bean water. I will hold it, and not drink it.',
  'The large one, please. I want to be seen with it.',
  'Bean water with the white cloud on top. Is the cloud extra?',
  'The same as yesterday. I was never here yesterday.',
  'Something for my outer child. No beans. It is awake enough.',
  'A cup, please. What goes in it I leave to you.',
  'One flat white. Why is it not flat?',
];
const SAY = {
  cafe: {
    good: '"Slightly too full. Exactly how they make it!"',
    perfect: '"This is... perfect. Who ARE you?"',
    poor: '"It is on my shoes. How lifelike."',
  },
  bus: {
    good: '"Late, as is the custom!" They got on, and the others got off.',
    perfect: '"On time? A bus?" They look at you, and at each other.',
    poor: '"We had begun to live here."',
  },
  van: {
    good: '"A little late, and nothing is upside down. You are one of us."',
    perfect: '"Already? We had not finished waiting."',
    poor: '"We have been selling the shelf."',
  },
};
export const MAKERS = ['bakery', 'warehouse', 'factory'];
export const HELP = 2; // places a delivery round starts from; how much more a shift pays when nobody else is there
const REACH = 1.7,
  REST = 150,
  $ = (id) => document.getElementById(id),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
export class Jobs {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.rest = new Map();
    this.t = 0;
    $('jobAct').onclick = () => {
      if (this.on && this.on.kind !== 'cafe') this.doors();
      else this.press();
    };
    $('jobQuit').onclick = () =>
      this.end(
        this.on?.kind === 'van'
          ? 'You give back the van'
          : this.on?.kind === 'bus'
            ? 'The 14 is out of service'
            : 'You hang up the apron',
      );
  }
  near() {
    const E = this.E,
      pl = E.player;
    if (this.on || E.caper.on || E.getVehicle() || (E.cover.story && E.cover.cover.exposed)) return null;
    for (const ch of E.localChunks()) {
      for (const b of ch.buildings) {
        const p = b.bar;
        if (
          p?.alive &&
          b.use === 'cafe' &&
          E.town.shop(b) &&
          E.isOpen(b.use) &&
          !(this.rest.get(p.id) > this.t) &&
          Math.abs(pl.y - (p.y - p.h / 2)) < 1.2 &&
          Math.hypot(Math.max(0, Math.abs(pl.x - p.x) - p.w / 2), Math.max(0, Math.abs(pl.z - p.z) - p.d / 2)) < REACH
        )
          return { kind: 'cafe', p, b };
      }
      for (const b of ch.buildings) {
        const s = b.board;
        if (
          s &&
          !(this.rest.get('van' + s.id) > this.t) &&
          pl.y < 1.2 &&
          Math.hypot(s.x - pl.x, s.z - pl.z) < 1.7 &&
          !E.life.talkTarget()
        )
          return { kind: 'van', p: s, b, ch };
      }
      // Whoever waits there can still be talked to.
      if (!E.life.talkTarget())
        for (const p of ch.parts)
          if (
            p.name === 'Bus shelter' &&
            p.alive &&
            !(this.rest.get(p.id) > this.t) &&
            Math.abs(pl.y - p.y) < 2 &&
            Math.hypot(p.x + 2.35 - pl.x, p.z + 1.1 - pl.z) < 1.6
          )
            return { kind: 'bus', p };
    }
    return null;
  }
  hint() {
    const n = this.near(),
      E = this.E;
    return n
      ? n.kind === 'van'
        ? 'E · Deliver to shops that have run low'
        : n.kind === 'cafe'
          ? 'E · Work a shift at the counter' +
            (E.town.missing(E.town.shop(n.b)) ? ' · nobody else came · double pay' : '')
          : 'E · Drive the 14 for a while'
      : null;
  }
  interact() {
    const n = this.near();
    if (!n) return false;
    const E = this.E;
    if (n.kind === 'bus') {
      const stops = this.stops(n.p),
        at =
          stops.length &&
          [0, -7, 7, -14, 14]
            .map((k) => [n.p.x + k, n.p.z + 5.2])
            .find(([x, z]) =>
              [-5, -2.5, 0, 2.5, 5].every((k) => !E.blocked(x + k, 0.045, z, 1.05) && !E.life.hit(x + k, z, 1.4, 0)),
            );
      if (!at) {
        E.notify(
          stops.length
            ? 'There is a car where the bus should stand. Try again in a moment.'
            : 'The 14 goes nowhere from here.',
        );
        return true;
      }
      this.on = { kind: 'bus', n: 0, earned: 0, car: E.takeBus(at[0], at[1], Math.PI / 2), from: n.p, p: n.p };
      this.leg(stops[0]);
      E.notify('You drive the 14. Stop at each shelter and open the doors with F. Never be on time.');
    } else if (n.kind === 'van') {
      if (!E.isOpen(n.b.use)) {
        E.notify('Nobody loads vans at this hour. Come back when they are open.');
        return true;
      }
      const list = E.town.round(n.ch, n.b.use);
      if (!list.length) {
        E.notify('Every shop has enough at the moment. They are very proud of it.');
        return true;
      }
      const at = this.kerb(n.ch, n.p);
      if (!at) {
        E.notify('There is no room for the van at the kerb. Try again in a moment.');
        return true;
      }
      this.on = {
        kind: 'van',
        n: 0,
        earned: 0,
        list,
        total: list.length,
        car: E.takeBus(at.x, at.z, at.yaw, 'van', 0xe9e4d6),
        from: n.p,
        p: { id: 'van' + n.p.id, alive: true },
      };
      this.leg(list[0]);
      E.notify('The van is loaded. Stop beside the shop and unload with F. Early is suspicious.');
    } else {
      const S = E.town.shop(n.b);
      if (E.town.ledger.stock(S) < 1) {
        E.notify('There is nothing left to serve. They wait for a delivery from the bakery.');
        return true;
      }
      this.on = { kind: 'cafe', p: n.p, b: n.b, key: S?.key, extra: E.town.missing(S) ? HELP : 1, n: 0, earned: 0 };
      this.order();
      E.notify('Stop pouring with E. The line is where a human would stop.');
    }
    $('job').classList.remove('hidden');
    this.render();
    return true;
  }
  // A free piece of kerb near a place on a block, for the van.
  kerb(ch, p) {
    const E = this.E,
      l = ch.l,
      L = [];
    for (const k of [1, -1])
      for (let s = -14; s <= 14; s += 3.5)
        L.push(
          { x: l.x + k * 22.6, z: l.z + s, yaw: k > 0 ? 0 : Math.PI },
          { x: l.x + s, z: l.z + k * 22.6, yaw: k > 0 ? -Math.PI / 2 : Math.PI / 2 },
        );
    L.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z));
    const S = l.sides || {};
    return (
      L.find(
        (q) =>
          !S[Math.abs(q.x - l.x) > 21 ? (q.x > l.x ? 'e' : 'w') : q.z > l.z ? 's' : 'n'] &&
          E.groundAt(q.x, q.z, 0) < 0.1 &&
          !E.wedged({ type: 'van', ...q, y: 0 }) &&
          [-2, 0, 2].every((k) => !E.life.hit(q.x - Math.sin(q.yaw) * k, q.z - Math.cos(q.yaw) * k, 1.3, 0)),
      ) || null
    );
  }
  // The other shelters around, the nearest that are worth a drive first.
  stops(from, not) {
    return [...this.E.chunks.values()]
      .flatMap((c) => c.parts.filter((p) => p.name === 'Bus shelter' && p.alive))
      .filter((p) => p !== from && p !== not)
      .map((p) => ({ p, d: Math.hypot(p.x - from.x, p.z - from.z) }))
      .sort((a, b) => (a.d < 45) - (b.d < 45) || a.d - b.d)
      .map((o) => o.p);
  }
  leg(p) {
    const o = this.on;
    o.last = o.from;
    o.from = o.to || o.from;
    o.to = p;
    o.t = -due(o.from, p);
  }
  order() {
    Object.assign(this.on, { phase: 'order', t: 0, f: 0, say: pick(ORDERS) });
  }
  // E pressed during a shift. Returns whether it was used.
  press() {
    const o = this.on;
    if (o?.kind !== 'cafe') return false;
    if (o.phase === 'pour') this.pay(pour(o.f));
    return true;
  }
  // F pressed in the bus. Returns whether the doors opened.
  doors() {
    const o = this.on,
      E = this.E;
    if (!o || o.kind === 'cafe') return false;
    const c = E.getVehicle();
    if (!c || !this.there(c)) return false;
    if (Math.abs(c.speed) > 0.8) {
      E.notify(
        o.kind === 'van'
          ? 'Stop first. The boxes have not practised jumping.'
          : 'Stop first. They have not practised jumping.',
      );
      return true;
    }
    if (o.kind === 'van') {
      E.sound('carOpen');
      E.town.brought(o.to.shop);
      const late = o.t;
      o.list.shift();
      this.pay(punctual(late));
      if (this.on) this.leg(o.list[0]);
      return true;
    }
    E.sound('carOpen');
    for (const p of E.life.people.slice())
      if (
        !p.warden &&
        !p.mayor &&
        !p.star &&
        ['wait', 'phone'].includes(p.act) &&
        Math.hypot(p.x - o.to.x, p.z - o.to.z) < 4
      )
        E.life.remove(p);
    this.pay(punctual(o.t));
    if (this.on) {
      const n = this.stops(o.to, o.from)[0] || this.stops(o.to)[0];
      if (n) this.leg(n);
      else this.end('The 14 has run out of stops');
    }
    return true;
  }
  there(c) {
    const t = this.on.to;
    if (this.on.kind === 'van') return Math.abs(c.x - t.x) < t.w / 2 + 13 && Math.abs(c.z - t.z) < t.d / 2 + 13;
    return Math.abs(c.x - t.x) < 9 && Math.abs(c.z - t.z - 4) < 5.5;
  }
  pay(how) {
    const o = this.on,
      E = this.E,
      [wage, s] = WAGES[o.kind][how],
      money = wage * (o.extra || 1);
    if (o.kind === 'cafe') E.town.served(o.b);
    E.heist.wallet.earn(money);
    E.heist.saveMoney();
    o.earned += money;
    o.n++;
    E.sound(how === 'poor' ? 'bad' : 'good');
    if (E.cover.story && !E.cover.cover.exposed) {
      E.cover.perceive();
      if (s < 0) E.cover.cover.value = Math.max(0, E.cover.cover.value + s);
      else if (E.cover.watch || o.kind !== 'cafe')
        E.cover.cover.add(s, how === 'perfect' ? 'Too good at your job' : 'Clumsy at work');
    }
    o.say = SAY[o.kind][how] + ' + ' + dollars(money);
    if (o.kind === 'cafe') {
      o.phase = 'done';
      o.t = 0;
    } else if (o.n >= (o.total || STOPS))
      this.end(o.kind === 'van' ? 'The van is empty and the shelves are not' : 'End of the line');
    else E.notify(o.say);
  }
  end(why) {
    const o = this.on;
    if (!o) return;
    this.on = null;
    this.rest.set(o.p.id, this.t + REST);
    $('job').classList.add('hidden');
    this.E.notify(why + '. ' + (o.earned ? 'You earned ' + dollars(o.earned) + '.' : 'You earned nothing.'));
  }
  // Where the marker points during a bus route.
  point() {
    const o = this.on;
    return o && o.kind !== 'cafe'
      ? { x: o.to.x, y: 3.4, z: o.to.z, name: o.kind === 'van' ? o.to.name : 'Next stop' }
      : null;
  }
  update(dt) {
    this.t += dt;
    const o = this.on,
      E = this.E,
      pl = E.player;
    if (!o) return;
    o.t += dt;
    if (E.cover.story && E.cover.cover.exposed) {
      this.end('You have been recognised at work');
      return;
    }
    if (o.kind === 'van') {
      if (E.getVehicle() !== o.car) {
        this.end('You left the van. The boxes are waiting for somebody else');
        return;
      }
    } else if (o.kind === 'bus') {
      if (E.getVehicle() !== o.car) {
        this.end('You left the bus. Somebody else will pretend to drive it');
        return;
      }
      if (!o.to.alive) {
        const n = this.stops(o.to, o.from)[0];
        if (!n) {
          this.end('The stop is gone');
          return;
        }
        this.leg(n);
      }
    } else {
      if (
        !o.p.alive ||
        Math.hypot(Math.max(0, Math.abs(pl.x - o.p.x) - o.p.w / 2), Math.max(0, Math.abs(pl.z - o.p.z) - o.p.d / 2)) >
          REACH + 0.8 ||
        Math.abs(pl.y - (o.p.y - o.p.h / 2)) > 1.5
      ) {
        this.end('You walked away from the counter');
        return;
      }
      if (o.phase === 'order' && o.t > 1.8) {
        o.phase = 'pour';
        o.t = 0;
        E.sound('note');
      } else if (o.phase === 'pour') {
        o.f = o.t * (0.34 + o.n * 0.07);
        if (o.f > 1.12) this.pay('poor');
      } else if (o.phase === 'done' && o.t > 2.1) {
        if (o.n >= CUPS) {
          this.end('The shift is over');
          return;
        }
        if (E.town.ledger.stock(E.town.shop(o.b)) < 1) {
          this.end('The last one is sold');
          return;
        }
        this.order();
      }
    }
    this.render();
  }
  render() {
    const o = this.on;
    if (!o) return;
    const bus = o.kind !== 'cafe',
      van = o.kind === 'van',
      all = van ? o.total : bus ? STOPS : CUPS,
      c = this.E.getVehicle(),
      here = bus && c && this.there(c);
    $('jobTitle').textContent =
      (van ? o.to.name + ' · delivery ' : bus ? 'Bus 14 · stop ' : 'Café · cup ') +
      Math.min(o.n + 1, all) +
      ' of ' +
      all +
      ' · ' +
      dollars(o.earned);
    $('jobSay').textContent = bus
      ? (o.t < 0 ? 'Due in ' + Math.ceil(-o.t) + ' s' : 'Due ' + Math.floor(o.t) + ' s ago') +
        (here
          ? o.t < LATE[0]
            ? ' · You are here. Wait until you are late.'
            : van
              ? ' · Unload!'
              : ' · Open the doors!'
          : ' · ' + Math.round(c ? Math.hypot(c.x - o.to.x, c.z - o.to.z) : 0) + ' m to go')
      : o.say;
    $('jobCup').classList.toggle('hidden', bus);
    $('jobFill').style.width = Math.min(100, ((o.f || 0) / 1.12) * 100) + '%';
    $('jobAct').textContent = van ? 'Unload · F' : bus ? 'Doors · F' : 'Stop pouring · E';
    $('jobAct').disabled = bus ? !here : o.phase !== 'pour';
  }
}
