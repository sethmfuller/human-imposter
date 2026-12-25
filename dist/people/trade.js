// What the shops have, who brings it, and what happens when somebody does not come to work: no baker, no bread; no bread, nothing to eat at the café.
// Pure: GOODS, KEY, Ledger, short(), bare(). town.js drives the vans and empties the shelves.
import { isOpen } from '../buildings/purposes.js';
// from: the sort of place that supplies it. cap: how much there is room for. sells: per hour while it is open. makes: per hour while somebody works there. load: how much one van brings.
export const GOODS = {
  cafe: { what: 'pastries', from: 'bakery', cap: 24, sells: 2, load: 18 },
  restaurant: { what: 'ingredients', from: 'grocery', cap: 30, sells: 2.4, load: 22 },
  grocery: { what: 'groceries', from: 'warehouse', cap: 90, sells: 5, load: 60 },
  bookshop: { what: 'books', from: 'warehouse', cap: 40, sells: 1.5, load: 28 },
  records: { what: 'records', from: 'warehouse', cap: 40, sells: 1.5, load: 28 },
  flowers: { what: 'flowers', from: 'warehouse', cap: 26, sells: 1.8, load: 20 },
  clothes: { what: 'clothes', from: 'factory', cap: 36, sells: 1.6, load: 26 },
  weapons: { what: 'ammunition', from: 'factory', cap: 30, sells: 0.8, load: 20 },
  clinic: { what: 'medicine', from: 'warehouse', cap: 30, sells: 1.5, load: 22 },
  garage: { what: 'parts', from: 'factory', cap: 24, sells: 1.1, load: 18 },
  bakery: { what: 'bread', cap: 110, sells: 3, makes: 16 },
  warehouse: { what: 'crates', from: 'factory', cap: 220, sells: 0, load: 120 },
  factory: { what: 'crates', cap: 260, sells: 0, makes: 22 },
};
// Whom each place cannot do without.
export const KEY = {
  cafe: 'Barista',
  bakery: 'Baker',
  restaurant: 'Chef',
  grocery: 'Cashier',
  bookshop: 'Bookseller',
  records: 'Record seller',
  flowers: 'Florist',
  clothes: 'Shop assistant',
  weapons: 'Gunsmith',
  clinic: 'Pharmacist',
  garage: 'Mechanic',
  warehouse: 'Warehouse worker',
  factory: 'Machinist',
  barber: 'Barber',
};
export const LOW = 0.3,
  CALLS = [6, 19]; // when a shop orders more, and between which hours vans come
export const short = (use, n) => GOODS[use]?.from && n < GOODS[use].cap * LOW;
// How much of what is on the shelves has been sold, 0 to 1. A well stocked shop looks full.
export const bare = (use, n) => {
  const G = GOODS[use];
  return G ? Math.max(0, Math.min(1, 1 - n / (G.cap * 0.62))) : 0;
};
const apart = (a, b) => Math.abs(a.ix - b.ix) + Math.abs(a.iz - b.iz);
export class Ledger {
  constructor(o) {
    this.n = new Map();
    for (const e of Array.isArray(o) ? o : [])
      if (Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1]) && e[1] >= 0) this.n.set(e[0], e[1]);
  }
  pack() {
    return [...this.n].map(([k, n]) => [k, Math.round(n * 10) / 10]);
  }
  // shop: {key, use, ix, iz, seed}. A shop nobody has visited yet is somewhere between half full and full.
  stock(s) {
    const G = GOODS[s.use];
    if (!G) return Infinity;
    let n = this.n.get(s.key);
    if (n === undefined) this.n.set(s.key, (n = G.cap * (0.5 + (0.45 * ((s.seed >>> 4) % 100)) / 100)));
    return n;
  }
  // Somebody buys something. Returns whether there was any.
  sale(s, k = 1) {
    const n = this.stock(s);
    if (n < k) return false;
    if (n < Infinity) this.n.set(s.key, n - k);
    return true;
  }
  add(s, k) {
    const G = GOODS[s.use];
    if (G) this.n.set(s.key, Math.min(G.cap, this.stock(s) + k));
  }
  // The nearest place that has a load to give, or null. A quarter without any such place is supplied from outside the city.
  supplier(s, shops) {
    const G = GOODS[s.use];
    let b = null;
    if (!shops.some((q) => q.use === G.from))
      return { key: 'out', use: G.from, name: 'out of town', ix: s.ix, iz: s.iz };
    for (const q of shops)
      if (q.use === G.from && this.stock(q) >= G.load * 0.5 && (!b || apart(q, s) < apart(b, s))) b = q;
    return b;
  }
  // The van has left: the goods are on it, and nobody else can have them.
  load(from, to) {
    if (from.key === 'out') return GOODS[to.use].load;
    const k = Math.min(GOODS[to.use].load, Math.floor(this.stock(from)));
    this.n.set(from.key, this.stock(from) - k);
    return k;
  }
  // One hour in a quarter of the city. staffed(shop, hour): whether the one it depends on is at work. skip: a shop whose customers and vans the player can see.
  hour(shops, h, staffed, skip = () => false) {
    for (const s of shops) {
      const G = GOODS[s.use],
        on = isOpen(s.use, h) && staffed(s, h);
      if (on && G.makes) this.add(s, G.makes);
      if (on && !skip(s)) this.sale(s, Math.min(this.stock(s), G.sells));
    }
    if (h >= CALLS[0] && h < CALLS[1])
      for (const s of shops)
        if (!skip(s) && short(s.use, this.stock(s))) {
          const q = this.supplier(s, shops);
          if (q) this.add(s, this.load(q, s));
        }
  }
}
