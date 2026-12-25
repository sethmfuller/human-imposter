// Shops the player owns: buying one, keeping it stocked, its prices and people, and what is in the till in the evening.
// TRADES, PRICES, EXTRAS, ASKS, forSale(), pull(), profit(), load(), worth(), tidy(), hour() and stars() are pure and tested in tests/. Business connects them to the running game through E.
import * as THREE from '../vendor/three/three.module.min.js';
import { GOODS, KEY as NEEDS } from '../people/trade.js';
import { USES, isOpen } from '../buildings/purposes.js';
import { dollars } from './heist.js';

// price: of the shop. take: what one sale brings. ware: what one thing costs to buy in. wage: for an hour. How much is sold in an hour stands in GOODS.
export const TRADES = {
  cafe: { price: 16000, take: 110, ware: 25, wage: 45, perk: 'Your own cup. It has your name on it, almost.' },
  bakery: {
    price: 15000,
    take: 75,
    ware: 15,
    wage: 55,
    perk: 'It bakes for itself, and your cafés pay half for what they order.',
  },
  restaurant: { price: 24000, take: 160, ware: 45, wage: 70, perk: 'A table by the window that is always free.' },
  grocery: { price: 19000, take: 52, ware: 22, wage: 45, perk: 'Your restaurants pay half for what they order.' },
  bookshop: { price: 8000, take: 120, ware: 40, wage: 40, perk: 'You may read the last page.' },
  records: { price: 9000, take: 130, ware: 42, wage: 40, perk: 'Nobody asks you to turn it down.' },
  flowers: { price: 7500, take: 95, ware: 28, wage: 40, perk: 'They remember birthdays for you.' },
  clothes: {
    price: 20000,
    take: 230,
    ware: 80,
    wage: 50,
    perk: 'You get half of what you pay for your own clothes back, in any clothing store.',
  },
  garage: {
    price: 22000,
    take: 300,
    ware: 90,
    wage: 70,
    perk: 'You get half of what repairs and tuning cost back, in any garage.',
  },
};
// name, what a sale brings, how many come.
export const PRICES = [
  ['Cheap', 0.8, 1.3],
  ['Fair', 1, 1],
  ['Dear', 1.3, 0.66],
];
export const EXTRAS = {
  manager: {
    name: 'A manager',
    text: 'Orders before it runs out, and carries the takings to your safe every evening.',
    price: 6000,
  },
  advert: {
    name: 'A message on Fact Radio',
    text: 'A third more people come. Some of them know what for.',
    price: 3000,
  },
  store: { name: 'A bigger storeroom', text: 'Room for almost twice as much.', price: 4500 },
  gear: { name: 'Better equipment', text: 'Everything looks more expensive, and is.', price: 7000 },
};
// What the staff ask in the morning. Every answer: label, what it costs or brings, what it does to the reputation, and what comes of it.
export const ASKS = [
  {
    q: 'A customer has been sitting here since yesterday. We think that is what customers do. Do we say something?',
    a: [
      ['Let them stay', 0, 0.05, 'They have told everybody how patient you are.'],
      ['Charge them rent', 180, -0.05, 'They paid. They looked hurt, in the correct way.'],
    ],
  },
  {
    q: 'Somebody asked for the owner. We said there is one. Was that right?',
    a: [
      ['Quite right', 0, 0.03, 'They were reassured. So was the customer.'],
      ['Say it is you', 0, 0.06, 'They want a photograph of you above the door.'],
    ],
  },
  {
    q: 'The sign says “back in five minutes”. It has said so for three years. Shall we go back?',
    a: [
      ['Take it down', 0, 0.05, 'Eleven people had been waiting for that.'],
      ['Write “ten”', 0, -0.02, 'Everybody agreed that this is more honest.'],
    ],
  },
  {
    q: 'We have read about a thing called a discount. You take less money, and people are pleased. Is that allowed?',
    a: [
      ['For one day', -250, 0.09, 'They queued round the corner and bought things they did not know.'],
      ['Certainly not', 0, -0.01, 'We have crossed out the word in the book.'],
    ],
  },
  {
    q: 'An inspector is coming. They will check whether we behave like humans in here. What do we do?',
    a: [
      ['Sigh now and then', 0, 0.07, 'Passed. The sighing was called outstanding.'],
      ['Give them a gift', -300, 0.04, 'They took it, wrote “very human”, and left.'],
      ['Work faster', 0, -0.07, 'It was noted that nobody looked at their phone.'],
    ],
  },
  {
    q: 'One of us has asked for a holiday. We have looked it up. You go away and come back tired. Is that all right?',
    a: [
      ['Paid, of course', -200, 0.06, 'They have sent a postcard of a car park.'],
      ['One hour', 0, -0.04, 'They stood outside for an hour and watched us.'],
    ],
  },
  {
    q: 'A child has cried in here. Two adults joined in, to be polite. Shall we do something?',
    a: [
      ['Give the child something', -60, 0.05, 'Now several adults would like to be the child.'],
      ['Join in', 0, 0.01, 'It went on until closing time. Many felt better.'],
    ],
  },
  {
    q: 'A shop across the city sells the same as we do. They have a balloon. We have no balloon.',
    a: [
      ['Buy two balloons', -120, 0.06, 'They have three now. We must stay calm.'],
      ['We are above balloons', 0, 0.0, 'So is the balloon, now that somebody let go of it.'],
    ],
  },
  {
    q: 'We found a wallet. We have put it in the window, open, so that the owner sees it. It is getting lighter.',
    a: [
      ['Return what is left', -150, 0.07, 'You added the rest yourself. They cried on the counter.'],
      ['Leave it there', 90, -0.06, 'In the end there was only the wallet, and then not even that.'],
    ],
  },
  {
    q: 'Somebody complained that we smile too long. How long is right?',
    a: [
      ['Two seconds', 0, 0.05, 'We count under our breath. It works.'],
      ['Do not smile', 0, -0.03, 'Several people asked who has died.'],
    ],
  },
];
export const RUN = 0.5,
  WAITS = 2,
  BACK = 0.7,
  START = 0.55; // a load you fetch yourself, hours until an order comes, what you get when selling, reputation at the start
export const LIMIT = 6;
const SAVE = 'human-imposter-firms-v1',
  FAR = 1.75,
  HAUL = ['van', 'truck', 'pickup'],
  $ = (id) => document.getElementById(id);
const nice = (n) =>
    n
      .split(' ')
      .map((w) => w[0] + w.slice(1).toLowerCase())
      .join(' '),
  between = (a, b, x) => Math.max(a, Math.min(b, x));

// Whether a shop is for sale. n: a number that belongs to its place.
export const forSale = (use, n) => Object.hasOwn(TRADES, use) && (n >>> 0) % 100 < 42;
export const has = (f, k) => f.extras.includes(k);
export const cap = (f) => Math.round(GOODS[f.use].cap * (has(f, 'store') ? 1.8 : 1));
// How many come, compared with an ordinary shop.
export const pull = (f) => PRICES[f.price][2] * (has(f, 'advert') ? 1.33 : 1) * (0.56 + 0.8 * f.rep);
// What a good day leaves after wages and wares, as long as nothing runs out.
export function profit(f) {
  const T = TRADES[f.use],
    [a, b] = USES[f.use].open,
    h = b - a,
    n = GOODS[f.use].sells * h * pull(f);
  return Math.round(n * (T.take * PRICES[f.price][1] * (has(f, 'gear') ? 1.2 : 1) - T.ware) - h * T.wage);
}
// What a delivery is, and what it costs. firms: all the player has: a bakery makes it cheaper for a café.
export function load(f, stock, firms = []) {
  const G = GOODS[f.use],
    n = Math.min(cap(f) - Math.ceil(stock), Math.round(G.load ?? G.cap * 0.6));
  return {
    n: Math.max(0, n),
    cost: Math.max(0, Math.round(n * TRADES[f.use].ware * (firms.some((q) => q.use === G.from) ? 0.5 : 1))),
  };
}
export const worth = (f) =>
  Math.round(
    ((TRADES[f.use].price + f.extras.reduce((s, k) => s + EXTRAS[k].price, 0)) * BACK * (0.8 + 0.4 * f.rep)) / 50,
  ) * 50;
export const stars = (f) => between(1, 5, Math.round(1 + f.rep * 4.4));
const book = () => ({ sold: 0, in: 0, out: 0 });
const page = (o) => ({
  sold: Math.max(0, +o?.sold || 0),
  in: Math.max(0, +o?.in || 0),
  out: Math.max(0, +o?.out || 0),
});
// A firm as it may be saved, or null.
export function tidy(o) {
  if (
    !o ||
    typeof o.key !== 'string' ||
    !Object.hasOwn(TRADES, o.use) ||
    !Number.isInteger(o.ix) ||
    !Number.isInteger(o.iz) ||
    !Number.isInteger(o.i)
  )
    return null;
  const num = (x, d, a, b) => (Number.isFinite(x) ? between(a, b, x) : d);
  return {
    key: o.key,
    use: o.use,
    ix: o.ix,
    iz: o.iz,
    i: o.i,
    name: String(o.name || USES[o.use].label).slice(0, 40),
    price: Number.isInteger(o.price) && PRICES[o.price] ? o.price : 1,
    rep: num(o.rep, START, 0, 1),
    till: Math.round(num(o.till, 0, 0, 1e7)),
    part: num(o.part, 0, 0, 1),
    extras: Object.keys(EXTRAS).filter((k) => Array.isArray(o.extras) && o.extras.includes(k)),
    order:
      o.order && Number.isFinite(o.order.n) && Number.isFinite(o.order.at)
        ? { n: between(0, 999, o.order.n), at: o.order.at }
        : null,
    ask: o.ask && ASKS[o.ask.q] && Number.isFinite(o.ask.day) ? { q: o.ask.q, day: o.ask.day } : null,
    asked: num(o.asked, -1, -1, 1e9),
    today: page(o.today),
    last: o.last ? page(o.last) : null,
  };
}
// One hour in a shop. c: {open, staffed, stock, seen: sold in front of the player already}. Changes the firm and returns how many were sold, and how many would have been.
export function hour(f, c) {
  if (!c.open) return { n: 0, want: 0 };
  const T = TRADES[f.use],
    d = f.today,
    wage = Math.min(f.till, T.wage);
  f.till -= wage;
  d.out += wage;
  if (!c.staffed) {
    f.rep = between(0, 1, f.rep - 0.012);
    return { n: 0, want: 0 };
  }
  const w = GOODS[f.use].sells * pull(f) + f.part,
    want = Math.floor(w);
  f.part = w - want;
  const n = Math.min(Math.max(0, want - (c.seen || 0)), Math.floor(c.stock));
  take(f, n);
  // People remember dear shops, empty shelves and good prices.
  const goal = [0.82, 0.62, 0.42][f.price] + (has(f, 'gear') ? 0.12 : 0),
    lack = want > 0 && n + (c.seen || 0) < want;
  f.rep = between(0, 1, f.rep + (goal - f.rep) * 0.012 - (lack ? 0.02 : 0));
  return { n, want };
}
export function take(f, n) {
  const k = Math.round(n * TRADES[f.use].take * PRICES[f.price][1] * (has(f, 'gear') ? 1.2 : 1));
  f.till += k;
  f.today.sold += n;
  f.today.in += k;
  return k;
}

export class Business {
  constructor(E) {
    this.E = E;
    this.t = 0;
    this.open = false;
    this.at = null;
    this.sure = null;
    this.run = null;
    this.signs = [];
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(SAVE) || 'null');
    } catch {}
    this.begin(o?.seed === E.seed() ? o : null);
    $('leaveFirm').onclick = () => this.show(false);
  }
  begin(o) {
    this.firms = (Array.isArray(o?.firms) ? o.firms : [])
      .slice(0, LIMIT)
      .map(tidy)
      .filter((f, i, L) => f && L.findIndex((q) => q?.key === f.key) === i);
    this.last = null;
    this.seen = new Map();
    this.run = null;
  }
  save() {
    try {
      localStorage.setItem(SAVE, JSON.stringify({ seed: this.E.seed(), firms: this.firms }));
    } catch {}
  }
  reset() {
    this.show(false);
    try {
      localStorage.removeItem(SAVE);
    } catch {}
    this.begin(null);
  }
  of(key) {
    return this.firms.find((f) => f.key === key) || null;
  }
  mine(b) {
    return b?.ch ? this.of(b.ch.key + '/' + b.i) : null;
  }
  owns(use) {
    return this.firms.some((f) => f.use === use);
  }
  // Half of what was paid comes back where the player owns one of the kind. Returns what to say.
  refund(use, n) {
    const k = Math.round(n / 2);
    if (!k || !this.owns(use)) return '';
    this.E.heist.wallet.earn(k);
    this.E.heist.saveMoney();
    return ' You own one of these: ' + dollars(k) + ' came back.';
  }
  // What the town knows about a shop: {key, use, name, crew…}.
  shop(f) {
    return this.E.town.shopsOf(this.E.town.census.of(f.ix, f.iz)).find((s) => s.key === f.key) || null;
  }
  stock(f) {
    const s = this.shop(f);
    return s ? Math.min(cap(f), this.E.town.ledger.stock(s)) : 0;
  }
  put(f, n) {
    const L = this.E.town.ledger;
    L.n.set(f.key, between(0, cap(f), this.stock(f) + n));
    this.E.town.touched();
  }
  place(s) {
    const C = this.E.CELL,
      b = this.E.layoutAt(s.ix * C, s.iz * C).bs?.find((b) => b.i === s.i);
    return b ? { x: b.x, z: b.z, w: b.w, d: b.d } : { x: s.ix * C, z: s.iz * C, w: 10, d: 10 };
  }
  sale(s) {
    return !this.of(s.key) && forSale(s.use, this.E.hash(s.ix * 53 + s.i, s.iz * 29, 977)) && s.crew.length > 0;
  }
  // Shops for sale in this quarter of the city, the nearest first.
  offers() {
    const E = this.E,
      C = E.CELL,
      p = E.player,
      T = E.town;
    return T.shopsOf(T.census.of(Math.round(p.x / C), Math.round(p.z / C)))
      .filter((s) => this.sale(s))
      .map((s) => {
        const q = this.place(s);
        return { s, ...q, far: Math.hypot(q.x - p.x, q.z - p.z) };
      })
      .sort((a, b) => a.far - b.far);
  }
  // ---------- Buying, ordering, selling ----------
  buy(s) {
    const E = this.E,
      T = TRADES[s.use],
      W = E.heist.wallet;
    if (this.of(s.key)) return 'It is yours already';
    if (this.firms.length >= LIMIT) return 'Six shops are enough. People would begin to notice';
    if (!W.settle(T.price))
      return 'That is ' + dollars(T.price) + '. You have ' + dollars(W.cash + W.safe) + ', with the safe';
    const f = tidy({ ...s, name: nice(s.name) });
    this.firms.push(f);
    E.heist.saveMoney();
    this.save();
    E.sound('good');
    const q = this.place(s);
    E.paper.log('owner', { place: f.name }, q.x, q.z);
    return null;
  }
  order(f) {
    const E = this.E,
      L = load(f, this.stock(f), this.firms);
    if (f.order) return 'One is on its way already';
    if (L.n < 1) return 'There is no room for more';
    const W = E.heist.wallet,
      till = Math.min(f.till, L.cost);
    if (L.cost - till > W.cash + W.safe)
      return 'That is ' + dollars(L.cost) + '. There is not enough in the till, on you or in the safe';
    f.till -= till;
    f.today.out += L.cost;
    if (L.cost > till) W.settle(L.cost - till);
    E.heist.saveMoney();
    f.order = { n: L.n, at: E.town.now + WAITS };
    this.save();
    return null;
  }
  // A load you fetch yourself, for half: from a place that has it, in anything with room for boxes.
  fetch(f) {
    const E = this.E,
      T = E.town,
      s = this.shop(f),
      L = load(f, this.stock(f), this.firms),
      W = E.heist.wallet,
      n = Math.round(L.cost * RUN);
    if (this.run) return 'One thing at a time';
    if (L.n < 1) return 'There is no room for more';
    if (!GOODS[f.use].from) return 'They make it here';
    const from = s && T.ledger.supplier(s, T.shopsOf(T.census.of(f.ix, f.iz)));
    if (!from || from.key === 'out') return 'Nobody in this part of the city has any. Order it';
    if (!W.settle(n)) return 'That is ' + dollars(n);
    f.today.out += n;
    E.heist.saveMoney();
    const at = this.place(from);
    this.run = { key: f.key, n: L.n, paid: n, step: 'load', at, name: nice(from.name) };
    E.phone.set(at.x, at.z, this.run.name);
    E.notify('Take a van, a truck or a pickup to ' + this.run.name + ' and stop beside it');
    this.save();
    return null;
  }
  drop() {
    const r = this.run,
      f = r && this.of(r.key);
    if (!r) return;
    this.run = null;
    if (r.step === 'load' && f) {
      this.E.heist.wallet.earn(r.paid);
      this.E.heist.saveMoney();
    }
    if (this.E.phone.mark) this.E.phone.mark = this.E.phone.path = null;
  }
  // The player's car stands beside the place the load is at, or goes to.
  there() {
    const r = this.run,
      v = this.E.getVehicle();
    return (
      !!r &&
      !!v &&
      !v.wreck &&
      v.y < 1.2 &&
      Math.abs(v.x - r.at.x) < r.at.w / 2 + 13 &&
      Math.abs(v.z - r.at.z) < r.at.d / 2 + 13
    );
  }
  hintCar() {
    if (!this.there() || this.E.jobs.on) return null;
    const r = this.run;
    return r.step === 'load' ? 'F · Load the boxes' : 'F · Unload the boxes';
  }
  press() {
    const E = this.E,
      r = this.run,
      v = E.getVehicle();
    if (!this.there() || E.jobs.on) return false;
    if (Math.abs(v.speed) > 0.8) {
      E.notify('Stop first. The boxes would have to run.');
      return true;
    }
    if (r.step === 'load') {
      if (!HAUL.includes(v.type)) {
        E.notify(
          'They look at your car, and at the boxes, and at your car. Come back with a van, a truck or a pickup.',
        );
        return true;
      }
      const f = this.of(r.key);
      Object.assign(r, { step: 'bring', car: v.color + v.type, at: this.place(f) });
      E.sound('carOpen');
      E.phone.set(r.at.x, r.at.z, f.name);
      E.notify('Loaded: ' + r.n + ' × ' + GOODS[f.use].what + '. Take it to ' + f.name);
      return true;
    }
    if (r.car !== v.color + v.type) {
      E.notify('The boxes are in the other one.');
      return true;
    }
    const f = this.of(r.key);
    this.run = null;
    E.phone.mark = E.phone.path = null;
    if (f) {
      this.put(f, r.n);
      f.rep = between(0, 1, f.rep + 0.03);
      const s = this.shop(f);
      if (s) for (const w of s.crew) E.town.bonds.change(w.id, 4, E.town.now);
    }
    E.sound('carOpen');
    E.sound('good');
    E.notify('Unloaded. They are lining up the ' + (f ? GOODS[f.use].what : 'boxes') + ' by height.');
    this.save();
    return true;
  }
  collect(f) {
    const E = this.E,
      n = f.till;
    if (!n) return;
    f.till = 0;
    E.heist.wallet.earn(n);
    E.heist.saveMoney();
    E.sound('good');
    this.save();
    return n;
  }
  sell(f) {
    const E = this.E,
      n = worth(f) + f.till;
    this.firms = this.firms.filter((q) => q !== f);
    if (this.run?.key === f.key) this.drop();
    E.heist.wallet.earn(n);
    E.heist.saveMoney();
    E.sound('good');
    this.save();
    E.notify(f.name + ' is sold for ' + dollars(n) + '. They took the photograph of you down, carefully.');
  }
  upgrade(f, k) {
    const E = this.E;
    if (has(f, k)) return 'Owned';
    if (!E.heist.wallet.settle(EXTRAS[k].price)) return 'That is ' + dollars(EXTRAS[k].price);
    f.extras.push(k);
    E.heist.saveMoney();
    E.sound('good');
    this.save();
    return null;
  }
  answer(f, i) {
    const E = this.E,
      a = ASKS[f.ask?.q]?.a[i];
    if (!a) return '';
    if (a[1] < 0) {
      const k = Math.min(f.till, -a[1]);
      if (!E.heist.wallet.settle(-a[1] - k)) return 'There is no money for that';
      f.till -= k;
      f.today.out -= a[1];
      E.heist.saveMoney();
    } else f.till += a[1];
    f.rep = between(0, 1, f.rep + a[2]);
    f.ask = null;
    this.save();
    E.sound(a[2] < 0 ? 'click' : 'good');
    return a[3];
  }
  // Somebody has bought something in front of the player.
  sold(b, k) {
    const f = this.mine(b);
    if (!f) return;
    take(f, k);
    this.seen.set(f.key, (this.seen.get(f.key) || 0) + k);
  }
  // What Fact Radio is paid to say.
  adverts() {
    return this.firms
      .filter((f) => has(f, 'advert'))
      .map((f) => f.name + ' has ' + GOODS[f.use].what + '. You have money. Think about it.');
  }
  // ---------- Time ----------
  pass(n) {
    const E = this.E,
      T = E.town,
      now = Math.floor(T.now);
    for (const f of this.firms) {
      const s = this.shop(f);
      if (!s) continue;
      const here =
        T.census.of(Math.round(E.player.x / E.CELL), Math.round(E.player.z / E.CELL)) === T.census.of(f.ix, f.iz);
      for (let i = n - 1; i >= 0; i--) {
        const t = now - i,
          h = ((t % 24) + 24) % 24,
          on = isOpen(f.use, h),
          staffed = T.staffed(s, h);
        if (f.order && f.order.at <= t) {
          this.put(f, f.order.n);
          f.order = null;
          if (i === 0) E.notify('Delivered to ' + f.name + ': ' + GOODS[f.use].what);
        }
        if (on && staffed && GOODS[f.use].makes && !here) {
          this.put(f, GOODS[f.use].makes);
        }
        const r = hour(f, {
          open: on,
          staffed,
          stock: this.stock(f),
          seen: i === n - 1 ? this.seen.get(f.key) || 0 : 0,
        });
        if (r.n) this.put(f, -r.n);
        if (GOODS[f.use].makes && r.n) {
          const c = Math.min(f.till, r.n * TRADES[f.use].ware);
          f.till -= c;
          f.today.out += c;
        }
        if (has(f, 'manager') && GOODS[f.use].from && !f.order && this.stock(f) < cap(f) * 0.5) {
          const c = load(f, this.stock(f), this.firms).cost;
          if (f.till >= c) this.order(f);
        }
        if (h === 0) {
          f.last = f.today;
          f.today = book();
          if (has(f, 'manager') && f.till > 0) {
            E.heist.wallet.safe += f.till;
            f.till = 0;
            E.heist.saveMoney();
          }
        }
        if (f.ask && f.ask.day < Math.floor(t / 24) && h === 9) {
          f.ask = null;
          f.rep = between(0, 1, f.rep - 0.03);
        }
        if (
          h === 10 &&
          f.asked !== Math.floor(t / 24) &&
          (E.hash(f.ix * 7 + f.i, f.iz * 13, Math.floor(t / 24)) >>> 0) % 3 === 0
        ) {
          f.asked = Math.floor(t / 24);
          f.ask = { q: (E.hash(f.i, f.ix + f.iz * 5, Math.floor(t / 24) + 31) >>> 0) % ASKS.length, day: f.asked };
          if (i === 0) E.notify(f.name + ' has a question for the owner · N, then Shops');
        }
      }
      if (
        !has(f, 'manager') &&
        GOODS[f.use].from &&
        !f.order &&
        this.stock(f) < 1 &&
        isOpen(f.use, T.hour) &&
        f.told !== Math.floor(now / 24)
      ) {
        f.told = Math.floor(now / 24);
        E.notify(f.name + ' has nothing left to sell · N, then Shops');
      }
    }
    this.seen.clear();
    this.save();
    if (this.open) this.render();
    else if (E.phone.on && E.phone.app === 'firms') E.phone.render();
  }
  update(dt) {
    const E = this.E,
      T = E.town;
    if ((this.t -= dt) <= 0) {
      this.t = 0.5;
      const now = Math.floor(T.now);
      if (this.last === null || now < this.last) this.last = now;
      else if (now > this.last) {
        const n = Math.min(48, now - this.last);
        this.last = now;
        if (this.firms.length) this.pass(n);
      }
      this.boards();
    }
  }
  // ---------- The board beside the door ----------
  // Room for a board beside the front door of b, or null.
  stand(b) {
    const E = this.E;
    if (b.offer === undefined) {
      b.offer = null;
      const d = b.doors[0];
      if (d) {
        const u = Math.abs(d.x - b.x) / b.w,
          v = Math.abs(d.z - b.z) / b.d,
          ox = u > v ? Math.sign(d.x - b.x) : 0,
          oz = u > v ? 0 : Math.sign(d.z - b.z);
        for (const k of [-2.1, 2.1, -3.1, 3.1, -4.1, 4.1]) {
          const x = d.x + ox * 1.15 + oz * k,
            z = d.z + oz * 1.15 + ox * k;
          if (!E.blocked(x, 0.18, z, 0.45) && (!b.board || Math.hypot(b.board.x - x, b.board.z - z) > 1.2)) {
            b.offer = { x, z, yaw: Math.atan2(ox, oz) };
            break;
          }
        }
      }
    }
    return b.offer;
  }
  boards() {
    const E = this.E,
      pl = E.player,
      near = [];
    for (const ch of E.chunks.values())
      if (ch.detail && !ch.l.estate && !ch.l.valley && !ch.l.civic)
        for (const b of ch.buildings) {
          b.mine = !!this.mine(b);
          if (!TRADES[b.use] || b.collapsing || !E.town.runs(b)) continue;
          const s = E.town.shop(b);
          if (!s || (!b.mine && !this.sale(s))) continue;
          this.stand(b);
          if (b.offer) near.push({ ...b.offer, b, s });
        }
    near.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    this.near = near;
    if (!this.signs.length && near.length) this.signs = Array.from({ length: 8 }, () => this.sign());
    this.signs.forEach((o, i) => {
      const n = near[i];
      o.g.visible = !!n;
      if (!n) return;
      o.g.position.set(n.x, 0.16, n.z);
      o.g.rotation.y = n.yaw;
      const f = this.of(n.s.key),
        k = f ? 'mine/' + f.name + stars(f) : 'sale/' + n.s.name + n.s.use;
      if (k !== o.k) {
        o.k = k;
        this.paint(o, n.s, f);
      }
    });
  }
  sign() {
    const E = this.E,
      c = document.createElement('canvas');
    c.width = 192;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    this.wood ||= new THREE.MeshStandardMaterial({ color: 0x4d3a2a, roughness: 0.8 });
    this.geo ||= new THREE.BoxGeometry(0.62, 0.86, 0.03);
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }),
      w = this.wood,
      g = new THREE.Group();
    for (const k of [1, -1]) {
      const m = new THREE.Mesh(this.geo, [w, w, w, w, k > 0 ? face : w, k > 0 ? w : face]);
      m.position.set(0, 0.43, k * 0.13);
      m.rotation.x = -k * 0.28;
      m.castShadow = m.receiveShadow = true;
      g.add(m);
    }
    E.scene.add(g);
    return { g, c, t, k: '' };
  }
  paint(o, s, f) {
    const g = o.c.getContext('2d'),
      line = (x, y, font, color) => {
        g.fillStyle = color;
        g.font = font;
        g.fillText(x, 96, y, 166);
      };
    g.textAlign = 'center';
    g.fillStyle = f ? '#1f3b35' : '#f4ecd8';
    g.fillRect(0, 0, 192, 256);
    g.lineWidth = 8;
    g.strokeStyle = f ? '#e0b765' : '#b23a2a';
    g.strokeRect(8, 8, 176, 240);
    if (f) {
      line(f.name, 58, '700 25px sans-serif', '#f3ead2');
      line('★'.repeat(stars(f)), 100, '28px sans-serif', '#e0b765');
      line('under new', 150, '24px sans-serif', '#f3ead2');
      line('management', 180, '24px sans-serif', '#f3ead2');
      line('(human)', 216, 'italic 20px sans-serif', '#a9c2b8');
    } else {
      line('FOR SALE', 62, '800 34px sans-serif', '#b23a2a');
      line(nice(s.name), 104, '700 22px sans-serif', '#26302e');
      line(dollars(TRADES[s.use].price), 150, '700 30px sans-serif', '#26302e');
      line('staff included,', 192, '20px sans-serif', '#4b5653');
      line('they live here', 216, '20px sans-serif', '#4b5653');
    }
    o.t.needsUpdate = true;
  }
  here() {
    const p = this.E.player,
      n = this.near?.[0];
    return n && p.y < 1.2 && Math.hypot(n.x - p.x, n.z - p.z) < FAR && this.E.chunks.get(n.b.ch.key) === n.b.ch
      ? n
      : null;
  }
  hint() {
    const n = this.here();
    if (!n || this.E.life.talkTarget()) return null;
    const f = this.of(n.s.key);
    return f
      ? 'E · Your books at ' + f.name + (f.till ? ' · ' + dollars(f.till) + ' in the till' : '')
      : 'E · ' + nice(n.s.name) + ' is for sale · ' + dollars(TRADES[n.s.use].price);
  }
  interact() {
    const n = this.here();
    if (!n || this.E.life.talkTarget()) return false;
    if (this.E.chased()) {
      this.E.notify('Not while you are being chased. It makes a poor impression on the staff.');
      return true;
    }
    this.at = n.s;
    this.show(true);
    return true;
  }
  // ---------- The panel and the page on the phone ----------
  show(on) {
    if (on === this.open) return;
    this.open = on;
    this.sure = null;
    $('firm').classList.toggle('hidden', !on);
    this.E.pauseFor(on, 'leaveFirm');
    if (on) {
      $('firmNote').textContent = '';
      this.render();
    }
  }
  staff(f) {
    const s = this.shop(f),
      T = this.E.town,
      m = s && T.missing(s),
      w = s?.crew[0];
    return !w
      ? 'Nobody works here'
      : m
        ? m.first + ' did not come to work, so nothing is sold'
        : NEEDS[f.use] +
          ': ' +
          w.name +
          (isOpen(f.use, T.hour) && T.staffed(s, T.hour) ? ', at work' : ', not in at the moment');
  }
  // What can be done with a firm: [name, text, button, action, off]. near: the player stands in front of it.
  rows(f, near) {
    const E = this.E,
      L = [],
      say = (no, yes) => {
        E.sound(no ? 'bad' : 'click');
        return no || yes;
      },
      st = Math.floor(this.stock(f)),
      G = GOODS[f.use],
      q = f.ask && ASKS[f.ask.q];
    if (q) q.a.forEach((a, i) => L.push([i ? 'Or' : 'They ask', i ? '' : q.q, a[0], () => this.answer(f, i)]));
    L.push([
      'In the till: ' + dollars(f.till),
      has(f, 'manager')
        ? 'Goes to your safe at midnight.'
        : near
          ? 'Yours. They have ironed it.'
          : 'Fetch it at the board beside the door, or hire a manager.',
      near ? 'Take it' : null,
      () => {
        const n = this.collect(f);
        return n ? 'You take ' + dollars(n) + '.' : '';
      },
      !f.till,
    ]);
    const o = load(f, st, this.firms);
    if (G.from) {
      L.push([
        st + ' of ' + cap(f) + ' ' + G.what,
        f.order
          ? 'More is on its way: about ' + Math.max(1, Math.ceil(f.order.at - E.town.now)) + ' h.'
          : 'An order comes in ' + WAITS + ' hours.',
        o.n > 0 && !f.order ? 'Order ' + o.n + ' · ' + dollars(o.cost) : 'Order',
        () => say(this.order(f), 'Ordered.'),
        !!f.order || o.n < 1,
      ]);
      if (this.run?.key === f.key)
        L.push([
          'Boxes',
          this.run.step === 'load' ? 'Waiting for you at ' + this.run.name + '.' : 'In your car. Bring them here.',
          'Leave it',
          () => {
            this.drop();
            return 'Somebody else will eat it.';
          },
        ]);
      else
        L.push([
          'Fetch it yourself',
          'Half the price, in a van, a truck or a pickup. The staff like to see that.',
          dollars(Math.round(o.cost * RUN)),
          () => {
            const no = this.fetch(f);
            if (!no && near) setTimeout(() => this.show(false), 0);
            return say(no, '');
          },
          !!this.run || !!f.order || o.n < 1,
        ]);
    } else L.push([st + ' of ' + cap(f) + ' ' + G.what, 'They make it here, as long as somebody comes to work.', null]);
    L.push([
      'Prices: ' + PRICES[f.price][0].toLowerCase(),
      ['Many come, and they speak well of you.', 'What people expect.', 'Fewer come, and they tell everybody why.'][
        f.price
      ],
      'Change',
      () => {
        f.price = (f.price + 1) % PRICES.length;
        this.save();
        E.sound('click');
        return '';
      },
    ]);
    for (const k in EXTRAS)
      L.push([
        EXTRAS[k].name,
        EXTRAS[k].text,
        has(f, k) ? 'Yours' : dollars(EXTRAS[k].price),
        () => say(this.upgrade(f, k), EXTRAS[k].name + '. They have already begun.'),
        has(f, k),
      ]);
    if (near)
      L.push([
        'Sell ' + f.name,
        'With everything in it, and everybody.',
        this.sure === f.key ? 'Really sell' : dollars(worth(f)),
        () => {
          if (this.sure !== f.key) {
            this.sure = f.key;
            return 'Are you sure?';
          }
          this.sell(f);
          this.show(false);
          return '';
        },
      ]);
    return L;
  }
  about(f) {
    const l = f.last;
    return (
      '★'.repeat(stars(f)) +
      '☆'.repeat(5 - stars(f)) +
      ' · ' +
      this.staff(f) +
      '. ' +
      (l
        ? 'Yesterday ' +
          l.sold +
          ' sold, ' +
          (l.in >= l.out ? dollars(l.in - l.out) + ' earned.' : dollars(l.out - l.in) + ' lost.')
        : 'The first day is still going on.')
    );
  }
  render() {
    const E = this.E,
      L = $('firmList'),
      s = this.at,
      f = this.of(s.key),
      el = (q, x) => {
        const e = document.createElement(q);
        if (x) e.textContent = x;
        return e;
      },
      had = document.activeElement?.dataset?.id;
    L.replaceChildren();
    $('firmName').textContent = nice(s.name);
    for (const e of document.querySelectorAll('.cash-now')) e.textContent = dollars(E.heist.wallet.cash);
    $('firmSafe').textContent = dollars(E.heist.wallet.safe);
    const row = ([name, text, label, go, off], i) => {
      const li = el('li'),
        a = el('div');
      if (name) a.append(el('b', name));
      if (text) a.append(el('p', text));
      li.append(a);
      if (label) {
        const b = el('button', label);
        b.className = 'primary';
        b.disabled = !!off;
        b.dataset.id = 'r' + i;
        b.setAttribute('aria-label', name + ', ' + label);
        b.onclick = () => {
          const t = go();
          $('firmNote').textContent = t || '';
          if (this.open) this.render();
        };
        li.append(b);
      }
      L.append(li);
    };
    if (f) {
      $('firmAbout').textContent = this.about(f);
      this.rows(f, true).forEach(row);
    } else {
      const T = TRADES[s.use],
        n = tidy(s);
      $('firmAbout').textContent =
        USES[s.use].label +
        '. ' +
        NEEDS[s.use] +
        ': ' +
        (s.crew[0]?.name || 'nobody') +
        '. A good day leaves about ' +
        dollars(profit(n)) +
        ' after wages and wares.';
      row(
        [
          'Buy it',
          'You keep the shelves full, they do the rest. What you earn waits in the till. The safe pays too.',
          dollars(T.price),
          () => this.buy(s) || 'It is yours. They have asked what you are called, and wrote down something else.',
          E.heist.wallet.cash + E.heist.wallet.safe < T.price,
        ],
        0,
      );
      row(['What comes with it', T.perk, null], 1);
    }
    const b = L.querySelector('[data-id="' + had + '"]:not(:disabled)');
    (b || (!document.activeElement || document.activeElement === document.body ? $('leaveFirm') : null))?.focus();
  }
  screen(B, el, phone) {
    if (!this.firms.length)
      B.append(el('p', 'You own nothing yet. Shops with a red board beside the door are for sale.', 'phone-note'));
    for (const f of this.firms) {
      const c = el('div', '', 'phone-card' + (f.ask ? ' on' : '')),
        row = el('div', '', 'phone-row');
      c.append(el('b', f.name), el('p', this.about(f)));
      this.rows(f, false).forEach(([name, text, label, go, off]) => {
        if (EXTRAS[Object.keys(EXTRAS).find((k) => EXTRAS[k].name === name)] && off) return;
        if (name === 'They ask') {
          c.append(el('p', '“' + text + '”'));
        }
        if (!label) {
          if (name.startsWith('In the till') || / of /.test(name)) c.append(el('p', name));
          return;
        }
        if (/ of /.test(name)) c.append(el('p', name + '. ' + text));
        const b = el(
          'button',
          name === 'Or' || name === 'They ask' || label.startsWith('Order')
            ? label
            : name + (label === 'Change' ? '' : ' · ' + label),
        );
        b.disabled = !!off;
        b.onclick = () => {
          const t = go();
          if (t) this.E.notify(t);
          phone.render();
        };
        row.append(b);
      });
      const w = el('button', 'Show the way');
      w.onclick = () => {
        const q = this.place(f);
        phone.set(q.x, q.z, f.name);
        phone.go('map');
      };
      row.append(w);
      c.append(row);
      B.append(c);
    }
    const O = this.offers().slice(0, 8);
    if (O.length) B.append(el('p', 'For sale near you:', 'phone-note'));
    for (const o of O) {
      const c = el('button', '', 'phone-card');
      c.append(
        el('b', nice(o.s.name) + ' · ' + dollars(TRADES[o.s.use].price)),
        el(
          'p',
          USES[o.s.use].label +
            ' · ' +
            Math.round(o.far) +
            ' m · about ' +
            dollars(profit(tidy(o.s))) +
            ' on a good day',
        ),
      );
      c.onclick = () => {
        phone.set(o.x, o.z, nice(o.s.name));
        phone.go('map');
      };
      B.append(c);
    }
  }
}
