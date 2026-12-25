// The city's permanent residents in the running game: it finds out who should be where (census.js), brings them there, remembers what they think of the player (bonds.js), and keeps the shops supplied (trade.js).
// Only people near the player have a body. Everybody else is where their day says, and gets one when the player comes by.
import { Census, JOBS, doing, dressed, quarter } from './census.js';
import { Bonds, MOODS, KIND, HARM, travels } from './bonds.js';
import { Ledger, GOODS, KEY, bare, short, CALLS } from './trade.js';
import { says, about } from './chatter.js';
import { isOpen } from '../buildings/purposes.js';
import { DRESS } from './life.js';
import { MAKERS } from '../player/jobs.js';
import * as THREE from '../vendor/three/three.module.min.js';
const SAVE = 'human-imposter-town-v1',
  HEAL = 9,
  MOURN = 30; // hours in hospital; until somebody new has the job of a person who died
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  PAVEMENT = 20.3,
  VAN = 0xe9e4d6;
// The pieces of furniture that hold what is sold, and how many entries make one thing.
const WARES = {
    'Store shelf': (e) => e.loose,
    'Drinks fridge': (e) => e.loose,
    'Pastry case': (e) => e.geo === 'ball',
    'Flower stand': (e) => e.geo === 'leaf' || e.geo === 'ball',
    Bookshelf: (e) => e.loose,
    'Library stack': (e) => e.loose,
    'Clothes rail': (e) => e.mat === 'fabric',
    'Pallet rack': (e) => e.mat === 'plain',
  },
  BUNCH = { 'Flower stand': 7 };
export class Town {
  constructor(E) {
    this.E = E;
    this.live = new Map();
    this.slow = 0;
    this.last = null;
    this.van = null;
    this.rest = 20;
    this.said = 0;
    this.t = 0;
    this.saveT = 0;
    this.shut = new Set();
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(SAVE) || 'null');
    } catch {}
    if (o?.seed !== E.seed()) o = null;
    this.begin(o);
  }
  begin(o) {
    this.day = Number.isInteger(o?.day) && o.day > 0 ? o.day : 0;
    this.census = new Census(this.E.layout, this.E.seed());
    this.bonds = new Bonds(o?.bonds);
    this.ledger = new Ledger(o?.stock);
    this.gone = new Map();
    for (const e of Array.isArray(o?.gone) ? o.gone : [])
      if (Array.isArray(e) && typeof e[0] === 'string' && Number.isFinite(e[1]) && ['hurt', 'dead'].includes(e[2]))
        this.gone.set(e[0], { until: e[1], why: e[2] });
    for (const e of Array.isArray(o?.new) ? o.new : [])
      if (Array.isArray(e) && typeof e[0] === 'string' && Number.isInteger(e[1])) this.census.changed.set(e[0], e[1]);
  }
  save() {
    try {
      localStorage.setItem(
        SAVE,
        JSON.stringify({
          seed: this.E.seed(),
          day: this.day,
          bonds: this.bonds.pack(),
          stock: this.ledger.pack(),
          gone: [...this.gone].map(([k, g]) => [k, g.until, g.why]),
          new: [...this.census.changed],
        }),
      );
    } catch {}
  }
  reset() {
    this.live.clear();
    this.van = null;
    this.last = null;
    this.shops = null;
    try {
      localStorage.removeItem(SAVE);
    } catch {}
    this.begin(null);
  }
  get hour() {
    return this.E.life.hour;
  }
  get now() {
    return this.day * 24 + this.hour;
  }
  of(ch) {
    return this.census.of(ch.ix, ch.iz);
  }
  find(id) {
    return this.census.find(id);
  }
  // Whether the census says who is in this building. City Hall, the bases and the embassy have people of their own.
  // Above a shop that stands empty people still live as before.
  runs(b) {
    return !!JOBS[b.use === 'vacant' ? b.first.use : b.use] && !b.ch?.l?.civic && !b.ch?.l?.estate;
  }
  out(id) {
    const g = this.gone.get(id);
    return g && g.until > this.now ? g.why : null;
  }
  // ---------- Who should be where ----------
  want(p) {
    const w = p.who,
      g = this.out(w.id);
    if (g === 'hurt') {
      const at = this.ward(w);
      return at ? { what: 'ward', at } : null;
    }
    if (p.errand) {
      if (p.errand.until > this.now) return p.errand;
      p.errand = null;
      p.served = false;
    }
    return this.plan(w);
  }
  plan(w) {
    return doing(w, this.hour, this.census.of(w.home?.ix ?? w.work.ix, w.home?.iz ?? w.work.iz));
  }
  ward(w) {
    const Q = this.census.of(w.home?.ix ?? w.work.ix, w.home?.iz ?? w.work.iz);
    return Q.spots.find((s) => s.use === 'hospital')?.at || null;
  }
  // Which floor: people sleep upstairs in a house, and children sit in the classes of their school.
  floor(w, e, b) {
    if (e.at.f >= 0) return w.role === 'Student' && e.what === 'work' ? w.seed % Math.max(1, b.n || 1) : e.at.f;
    return e.what === 'sleep' && b.n > 1 ? 1 : 0;
  }
  // Everybody of a quarter by the building they are in, worked out four times an hour.
  index(Q) {
    const slot = Math.floor(this.now * 4);
    if (Q.slot !== slot) {
      Q.slot = slot;
      Q.where = new Map();
      for (const w of Q.people) {
        const g = this.out(w.id);
        if (g === 'dead') continue;
        const e = g ? { what: 'ward', at: this.ward(w) } : this.plan(w);
        if (!e.at) continue;
        if (e.what === 'way' || e.what === 'back') continue;
        const k = e.at.k + '/' + e.at.i;
        let l = Q.where.get(k);
        if (!l) Q.where.set(k, (l = []));
        l.push({ w, e });
      }
    }
    return Q.where;
  }
  free(w) {
    return !this.live.get(w.id) && !this.out(w.id);
  }
  dressed(w) {
    return dressed(w, this.hour, this.census.of(w.work.ix, w.work.iz));
  }
  // ---------- Bodies ----------
  body(w, o = {}) {
    const L = this.E.life,
      on = !!w.shift && w.kind !== 'child' && this.dressed(w),
      p = L.person({
        who: w,
        role: on ? w.role : null,
        kid: w.kind === 'child',
        six: w.six && !DRESS[w.role] ? 1 : 0,
        formal: !w.six && /Analyst|Presenter|Engineer/.test(w.role || '') && w.seed % 3 > 0,
        ...o,
      });
    p.formal = !w.six && /Analyst|Presenter|Engineer/.test(w.role || '') && w.seed % 3 > 0;
    p.wore = on ? w.role : null;
    this.live.set(w.id, p);
    return p;
  }
  // Called by Life.remove().
  lost(p) {
    if (this.live.get(p.who.id) === p) this.live.delete(p.who.id);
  }
  put(w, r, s, e) {
    const L = this.E.life,
      p = this.body(w);
    p.ch = r.ch;
    p.room = r;
    p.staff = e.what === 'work' && w.kind === 'worker';
    if (e.errand) p.errand = e;
    L.occupy(p, s);
    p.until = L.t + rnd(5, 40);
    return p;
  }
  suits(w, s, b) {
    return (
      s.role === w.role || (!JOBS[b.use]?.some((j) => j[0] === s.role) && !(s.role === 'Doctor' || s.role === 'Nurse'))
    );
  }
  // Fills a room when it is built and now and then while nobody looks. Life.populate() does the same for the places that are not in the census.
  fill(r, seen) {
    const L = this.E.life,
      b = r.b,
      key = r.ch.key + '/' + b.i,
      Q = this.of(r.ch),
      all = (this.index(Q).get(key) || []).filter((o) => this.free(o.w) && this.floor(o.w, o.e, b) === r.f),
      h = this.hour,
      taken = (s) => s.used || (s.p && !s.p.alive) || s.rest > L.t || (s.when && !s.when(h)),
      S = r.spots.filter((s) => !taken(s));
    // Whoever starts work while the player watches comes in through the door.
    for (const { w, e } of all.filter((o) => o.e.what === 'work' && o.w.kind === 'worker')) {
      const s = S.find((s) => s.staff && !s.guard && !s.used && this.suits(w, s, b));
      if (!s) continue;
      if (seen) this.summon(w, r.ch);
      else if (L.crowded(r)) return;
      else this.put(w, r, s, e);
    }
    if (seen) return;
    const quota = L.quota(r),
      home = L.residential(r),
      here = L.people.filter((p) => p.room === r && !p.staff).length,
      max = home ? 6 : quota.pub;
    let n = here;
    const spot = (o) => {
      const L2 = S.filter((s) => !s.used && !s.staff);
      return o.what === 'sleep'
        ? L2.find((s) => s.act === 'sleep' && s.role !== 'Patient')
        : o.what === 'ward'
          ? L2.find((s) => s.role === 'Patient')
          : L.choose(
              L2.filter((s) => s.act !== 'sleep' && (o.kid || s.role !== 'Student')),
              false,
              o.kid,
            );
    };
    for (const { w, e } of all) {
      if (n >= Math.max(max, 3)) break;
      if (e.what === 'work' && w.kind === 'worker') continue;
      const s = spot({ what: e.what, kid: w.kind === 'child' });
      if (!s) continue;
      if (L.crowded(r)) return;
      this.put(w, r, s, e);
      n++;
    }
    if (home || r.f > 0 || !isOpen(b.use, h) || ['hospital', 'hotel', 'school', 'fire'].includes(b.use))
      return n < quota.pub && !home && !(b.use === 'school') ? quota.pub - n : 0;
    for (; n < quota.pub; n++) {
      const w = this.idle(Q);
      if (!w) break;
      const s = spot({ kid: w.kind === 'child' });
      if (!s || L.crowded(r)) break;
      this.put(w, r, s, this.errand(r.ch, b));
    }
    return 0;
  }
  errand(ch, b) {
    return {
      what: 'errand',
      errand: true,
      at: b ? { k: ch.key, ix: ch.ix, iz: ch.iz, i: b.i, f: 0 } : null,
      until: this.now + rnd(0.4, 1.4),
    };
  }
  // Somebody with nothing to do: at home and awake, or in a park. In the small hours, somebody who cannot sleep.
  idle(Q) {
    let late = null;
    for (let i = 0; i < 40; i++) {
      const w = pick(Q.people);
      if (!w || !this.free(w)) continue;
      const e = this.plan(w);
      if (e.what === 'home' || (e.what === 'out' && e.at?.i < 0)) return w;
      if (e.what === 'sleep' && w.kind !== 'child') late = w;
    }
    return late;
  }
  // Out of sight on the pavement of this block, on the way in.
  summon(w, ch) {
    const L = this.E.life,
      pl = this.E.player;
    if (L.people.length > L.max - 8) return null;
    for (let i = 0; i < 14; i++) {
      const s = rnd(-18, 18),
        k = Math.random() < 0.5 ? 19.6 : -19.6,
        sw = Math.random() < 0.5,
        q = { x: ch.l.x + (sw ? s : k), y: 0.16, z: ch.l.z + (sw ? k : s) };
      if (
        (L.inView(q) && this.E.clear(q.x, 1.4, q.z, pl.x, pl.y + 1.6, pl.z)) ||
        Math.hypot(q.x - pl.x, q.z - pl.z) < 9 ||
        this.E.blocked(q.x, 0.18, q.z, 0.3)
      )
        continue;
      return Object.assign(this.body(w), q, { ch, state: 'think', dist: Math.hypot(q.x - pl.x, q.z - pl.z) });
    }
    return null;
  }
  // For the streets: those on their way to or from work around here, then whoever fancies a walk. Returns what Life.person() needs, or null.
  passer(ch) {
    const Q = this.of(ch),
      near = this.E.life.hour < 5 ? [] : Q.people,
      n = near.length;
    for (let i = 0; i < 26 && n; i++) {
      const w = pick(near);
      if (!this.free(w)) continue;
      const e = this.plan(w);
      if ((e.what === 'way' || e.what === 'back') && e.at) {
        const o = e.what === 'way' ? w.home : w.work;
        if (
          o &&
          Math.abs(ch.ix - o.ix) + Math.abs(ch.iz - o.iz) + Math.abs(ch.ix - e.at.ix) + Math.abs(ch.iz - e.at.iz) <=
            Math.abs(o.ix - e.at.ix) + Math.abs(o.iz - e.at.iz) + 1
        )
          return { w };
      }
    }
    const w = this.idle(Q);
    return w ? { w, errand: this.errand(ch, null) } : null;
  }
  walker(ch) {
    const o = this.passer(ch);
    if (!o) return null;
    const w = o.w,
      p = this.body(w, { dog: !!o.errand && w.likes === 'park' && w.seed % 2 === 0 });
    if (o.errand) p.errand = o.errand;
    return p;
  }
  // ---------- What to do next ----------
  // Life.think() asks. Returns whether it is settled here; otherwise they stroll about like anybody.
  think(p) {
    const E = this.E,
      L = E.life,
      d = this.want(p);
    p.act = 'idle';
    if (!d) return false;
    const e = d.what === 'way' ? { ...d, what: 'work' } : d;
    const w = p.who,
      role = w.shift && w.kind !== 'child' && this.dressed(w) && e.what !== 'ward' ? w.role : null;
    if ((p.wore || null) !== role && (p.room || !L.inView(p))) {
      L.redress(p, role);
      p.wore = role;
    }
    p.staff = false;
    const at = e.at;
    if (!at) {
      if (p.room?.f > 0) {
        this.down(p);
        return true;
      }
      return false;
    }
    const r = p.room && !p.room.gone ? p.room : null;
    if (at.i < 0) return this.park(p, at, r);
    if (at.k === p.ch.key) {
      const b = p.ch.buildings.find((b) => b.i === at.i);
      if (!b || b.collapsing) return this.away(p, r);
      const f = this.floor(w, e, b),
        room = b.rooms[f]?.spots && !this.E.flat?.mine(b, f) ? b.rooms[f] : null;
      if (r && r === room) return this.inside(p, r, e);
      if (r?.f > 0) {
        this.down(p, r.b === b && f > 0 ? room : null, r.b === b && f > 0 && !room);
        return true;
      }
      if (f > 0) {
        this.leave(p);
        p.next = { room, spot: {}, vanish: !room };
        L.go(p, b.liftX, b.liftZ, 'lift');
        return true;
      }
      if (room) {
        p.room = null;
        return this.inside(p, room, e);
      }
      this.leave(p);
      p.room = null;
      const q = b.doors[0];
      L.go(p, q?.x ?? b.x, (q?.z ?? b.z) + 1.3, 'door');
      p.door = b;
      return true;
    }
    if (r?.f > 0) {
      this.down(p);
      return true;
    }
    this.leave(p);
    p.room = null;
    return this.cross(p, at);
  }
  leave(p) {
    if (p.spot) {
      p.spot.used = null;
      p.spot = null;
    }
  }
  // Down in the lift, or to another floor (room), or out of sight on one that nobody has built.
  down(p, room = null, vanish = false) {
    const b = p.room.b;
    this.leave(p);
    p.next = { room: room || (vanish ? null : b.rooms[0]?.spots ? b.rooms[0] : null), spot: {}, vanish };
    this.E.life.go(p, b.liftX, b.liftZ, 'lift');
  }
  lifted(p, n) {
    const L = this.E.life;
    if (n.vanish) return L.remove(p);
    const b = n.room?.b;
    p.room = n.room && !n.room.gone ? n.room : null;
    if (b) {
      p.x = b.liftX;
      p.z = b.liftZ;
    }
    p.y = p.room ? p.room.y : L.groundAt(p);
    p.state = 'think';
  }
  atDoor(p) {
    const L = this.E.life,
      b = p.door;
    if (b?.rooms[0]?.spots) {
      p.state = 'think';
      return;
    }
    if (p.dist > 27 || !L.inView(p)) return L.remove(p);
    p.state = 'pause';
    p.until = L.t + rnd(2, 5);
  }
  cross(p, at) {
    const L = this.E.life,
      a = Math.sign(at.ix - p.ch.ix),
      b = Math.sign(at.iz - p.ch.iz),
      far = Math.abs(at.ix - p.ch.ix) >= Math.abs(at.iz - p.ch.iz),
      way = (
        far
          ? [
              [a, 0],
              [0, b],
            ]
          : [
              [0, b],
              [a, 0],
            ]
      )
        .filter(([a, b]) => a || b)
        .map(([a, b]) => ({ a, b, n: this.E.chunks.get(p.ch.ix + a + ',' + (p.ch.iz + b)) }))
        .find((o) => o.n?.detail && !o.n.l.estate && !o.n.l.valley);
    if (way) {
      L.crossTo(p, way);
      return true;
    }
    return this.away(p, null);
  }
  // Where they go is not built. They walk on, and are gone once nobody looks.
  away(p, r) {
    const L = this.E.life;
    if (r?.f > 0) {
      this.down(p);
      return true;
    }
    if (!L.inView(p) || p.dist > 42) {
      L.remove(p);
      return true;
    }
    p.room = null;
    return false;
  }
  park(p, at, r) {
    const L = this.E.life;
    if (r?.f > 0) {
      this.down(p);
      return true;
    }
    this.leave(p);
    p.room = null;
    if (at.k !== p.ch.key) return this.cross(p, at);
    const l = p.ch.l,
      s =
        !L.rain &&
        Math.random() < 0.7 &&
        L.choose(
          p.ch.spots.filter((s) => !s.staff),
          false,
          p.kid,
        );
    if (s) {
      L.toSpot(p, s);
      return true;
    }
    L.go(p, l.x + rnd(-17, 17), l.z + rnd(-17, 17), 'think');
    return true;
  }
  inside(p, r, e) {
    const L = this.E.life,
      w = p.who,
      work = e.what === 'work' && w.kind === 'worker',
      b = r.b;
    p.staff = work;
    let l = r.spots.filter((s) => !!s.staff === work && !s.guard && s !== p.spot);
    if (work) {
      if (p.spot && p.room === r && p.spot.staff && Math.random() < 0.45) {
        L.occupy(p, p.spot);
        return true;
      }
      l = l.filter((s) => this.suits(w, s, b));
    } else if (e.what === 'sleep' || e.what === 'ward') {
      const bed = (s) => s.act === 'sleep' && (s.role === 'Patient') === (e.what === 'ward');
      if (p.spot && bed(p.spot)) {
        L.occupy(p, p.spot);
        return true;
      }
      const beds = l.filter((s) => bed(s) && !s.used);
      l = beds.length ? beds : l.filter((s) => s.act !== 'sleep');
    } else if (w.role === 'Student' && e.what === 'work') {
      if (p.spot?.role === 'Student' && Math.random() < 0.7) {
        L.occupy(p, p.spot);
        return true;
      }
      const c = l.filter((s) => s.role === 'Student' && !s.used);
      if (c.length) l = c;
    } else {
      l = l.filter((s) => s.act !== 'sleep' && s.role !== 'Student' && s.role !== 'Patient');
      if (!p.served) {
        const q = l.filter((s) => s.act === 'order' && !s.used);
        if (q.length && !L.residential(r)) {
          L.toSpot(p, pick(q));
          return true;
        }
      } else l = l.filter((s) => s.act !== 'order');
    }
    const s =
      (e.what === 'sleep' && l[0]?.act === 'sleep') || (e.what === 'ward' && l[0]?.act === 'sleep')
        ? pick(l)
        : L.choose(l, L.residential(r) && e.what !== 'sleep', p.kid);
    if (s) {
      L.toSpot(p, s);
      return true;
    }
    if (p.spot?.b === b && p.room === r) {
      L.occupy(p, p.spot);
      return true;
    }
    if (p.room === r) {
      p.state = 'act';
      p.act = 'idle';
      p.until = L.t + rnd(8, 20);
      return true;
    }
    return false;
  }
  // They have reached a place. Whoever stands at a counter wants something.
  settled(p, s) {
    if (p.staff || s.act !== 'order' || !s.b || !this.runs(s.b)) return;
    const b = s.b,
      L = this.E.life,
      r = b.rooms[0];
    p.served = true;
    if (!GOODS[b.use] || b.use === 'warehouse' || b.use === 'factory') return;
    const by = L.people.find((q) => q.staff && q.room === r && q.state !== 'down') || this.E.jobs.on?.b === b,
      sad = !by
        ? '"Is anybody there? I shall stand here as if somebody were."'
        : !this.ledger.sale(this.shop(b))
          ? `"No ${GOODS[b.use].what} today? Then I shall have a bag."`
          : null;
    if (!sad) return;
    if (p.errand) p.errand.until = Math.min(p.errand.until, this.now + 0.12);
    if (this.said <= 0 && p.dist < 10 && this.E.insideBuilding() === b) {
      this.said = 26;
      this.E.caption({ name: p.name, what: by ? 'Sold out' : 'Nobody at the counter', line: sad.slice(1, -1) }, 4.5);
    }
  }
  // ---------- The player ----------
  friend(p) {
    return !!p.who && this.bonds.mood(p.who.id) === 'friend';
  }
  enemy(p) {
    return !!p.who && this.bonds.mood(p.who.id) === 'enemy';
  }
  mates(w) {
    return w.work
      ? (this.census.of(w.work.ix, w.work.iz).by.get('w' + w.work.k + w.work.i) || [])
          .filter((q) => q !== w && q.work.f === w.work.f)
          .slice(0, 12)
          .map((q) => q.id)
      : [];
  }
  heard(p) {
    const w = p.who;
    return w
      ? this.bonds.heard(w.id, this.now, (id) => {
          const q = this.find(id);
          return q
            ? travels(
                q,
                (i) => this.find(i),
                (q) => this.mates(q),
              )
            : new Map();
        })
      : null;
  }
  met(p) {
    if (p.who && !this.enemy(p) && p.act !== 'sleep' && p.state !== 'down' && this.bonds.chat(p.who.id, this.now))
      this.touched();
  }
  liked(p, k) {
    if (p?.who) {
      this.bonds.change(p.who.id, KIND[k] ?? HARM[k], this.now);
      this.touched();
    }
  }
  annoyed(p, k) {
    if (p.who) {
      this.bonds.harm(p.who, k, this.now, false);
      this.touched();
    }
  }
  // Life.down() tells. They wake up in hospital; whoever was run over does not wake up.
  fell(p) {
    const w = p.who,
      dead = !!p.killed;
    this.gone.set(w.id, { until: this.now + (dead ? MOURN : HEAL + Math.random() * 3), why: dead ? 'dead' : 'hurt' });
    this.fallen = { p, t: this.t };
    this.E.paper?.log(dead ? 'death' : 'hurt', dead ? { who: w.name, role: w.role || w.kind } : {}, p.x, p.z);
    this.shut.clear();
    this.touched();
  }
  // What the player did, and who saw it. The person it was done to knows as well, if they live.
  deed(kind, x, z, eyes, worn) {
    const f = this.fallen,
      hit =
        ['attack', 'runover', 'destroy', 'shot'].includes(kind) &&
        f &&
        this.t - f.t < 0.5 &&
        Math.hypot(f.p.x - x, f.p.z - z) < (kind === 'destroy' ? 14 : 4)
          ? f.p.who
          : null,
      E = this.E,
      strip =
        kind === 'strip' &&
        E.life.people.find((p) => p.who && p.state === 'down' && Math.hypot(p.x - x, p.z - z) < 1.5);
    const seen = eyes.filter((p) => p.who && !(hit && p.who.foe?.id === hit.id)).slice(0, 3);
    if (hit) {
      this.bonds.harm(
        hit,
        kind === 'runover' ? 'runover' : 'attack',
        this.now,
        !!seen.length || !f.p.killed,
        this.mates(hit),
      );
      this.fallen = null;
    }
    if (strip) this.bonds.harm(strip.who, 'strip', this.now, false);
    for (const p of seen) this.bonds.saw(p.who.id, kind, worn, this.now);
    if (hit || strip || seen.length) this.touched();
  }
  touched() {
    this.saveT = Math.min(this.saveT || 9, 3);
  }
  // What is wrong with the shops near somebody, for small talk.
  lack(w) {
    const Q = this.census.of((w.home || w.work).ix, (w.home || w.work).iz),
      near = this.shopsOf(Q).filter(
        (s) =>
          Math.abs(s.ix - (w.home || w.work).ix) + Math.abs(s.iz - (w.home || w.work).iz) <= 2 &&
          s.use !== 'warehouse' &&
          s.use !== 'factory',
      );
    for (const s of near) {
      if (isOpen(s.use, this.hour)) {
        const m = this.missing(s);
        if (m) return { shop: s.name, name: m.name };
      }
      if (this.ledger.stock(s) < 1) return { shop: s.name, what: GOODS[s.use].what };
    }
    return null;
  }
  says(p) {
    const w = p.who;
    if (!w) return null;
    const m = this.bonds.mood(w.id);
    if (p.fear > 0 || p.act === 'sleep') return null;
    {
      const s = m !== 'enemy' && this.E.paper?.gossip(p);
      if (s) return { name: w.name, what: this.what(p) || this.E.life.describe(p), line: s };
    }
    if (m !== 'enemy' && Math.random() < 0.34) return null;
    const e = this.want(p),
      line = says(w, {
        mood: m,
        why: this.bonds.list.get(w.id)?.why,
        find: (i) => this.find(i),
        out: (i) => this.out(i),
        doing: e,
        lack: this.lack(w),
      });
    return line && { name: w.name, what: this.what(p) || this.E.life.describe(p), line };
  }
  // The words under their name.
  what(p) {
    const m = this.bonds.mood(p.who.id);
    return m === 'none'
      ? this.bonds.met(p.who.id)
        ? this.E.life.describe(p) + ' · you have met'
        : null
      : this.E.life.describe(p) + ' · ' + MOODS[m].toLowerCase();
  }
  describe(p) {
    const w = p.who,
      e = p.state === 'walk' || p.state === 'crossing' || p.state === 'wait' ? this.want(p) : null;
    return e?.what === 'way'
      ? 'On the way to work'
      : e?.what === 'back'
        ? 'On the way home'
        : e?.what === 'visit'
          ? 'Going to see a friend'
          : this.out(w.id) === 'hurt'
            ? 'Getting better'
            : null;
  }
  // For the notebook: whom the player knows, the strongest feelings first.
  known(n = 12) {
    const now = {
      sleep: 'asleep at home',
      home: 'at home',
      work: 'at work',
      way: 'on the way to work',
      back: 'on the way home',
      lunch: 'at lunch',
      out: 'out',
      visit: 'visiting a friend',
      ward: 'in hospital',
    };
    return [...this.bonds.list]
      .filter(([, b]) => b.met || Math.abs(b.n) >= 12)
      .sort((a, b) => Math.abs(b[1].n) - Math.abs(a[1].n))
      .slice(0, n)
      .map(([id, b]) => {
        const w = this.find(id);
        if (!w) return null;
        const g = this.out(id);
        return {
          name: w.name,
          mood: MOODS[this.bonds.mood(id)],
          about: about(w),
          now: g === 'dead' ? 'dead' : g ? 'in hospital' : now[this.plan(w).what] || 'out',
        };
      })
      .filter(Boolean);
  }
  // ---------- Shops ----------
  shopsOf(Q) {
    return (Q.shops ||= Q.spots
      .filter((s) => GOODS[s.use])
      .map((s) => ({
        key: s.at.k + '/' + s.at.i,
        use: s.use,
        ix: s.at.ix,
        iz: s.at.iz,
        i: s.at.i,
        name: s.name,
        seed: this.E.hash(s.at.ix * 31 + s.at.i, s.at.iz * 17, 611) >>> 0,
        crew: (Q.by.get('w' + s.at.k + s.at.i) || []).filter((w) => w.role === KEY[s.use]),
      })));
  }
  shop(b) {
    return this.shopsOf(this.of(b.ch)).find((s) => s.key === b.ch.key + '/' + b.i);
  }
  staffed(s, h) {
    const Q = this.census.of(s.ix, s.iz);
    return s.crew.some((w) => doing(w, h, Q).what === 'work' && !this.out(w.id)) || this.E.jobs.on?.key === s.key;
  }
  // Who should be at the counter now and is not, or null.
  missing(s) {
    if (!s) return null;
    const Q = this.census.of(s.ix, s.iz),
      L = s.crew.filter((w) => doing(w, this.hour, Q).what === 'work');
    return L.length && L.every((w) => this.out(w.id)) ? L[0] : null;
  }
  // For the counters the player uses: null, or why nothing is to be had.
  closed(b) {
    if (!GOODS[b.use] || !this.runs(b)) return null;
    const s = this.shop(b);
    if (!s) return null;
    const m = this.missing(s);
    return m
      ? m.first + ' did not come to work. Nobody serves here today'
      : this.ledger.stock(s) < 1
        ? 'Sold out. The next van brings more ' + GOODS[b.use].what
        : null;
  }
  sold(b, k = 1) {
    const s = this.shop(b);
    if (s && this.ledger.sale(s, k)) this.E.business?.sold(b, k);
    this.touched();
  }
  // The player has served somebody: whoever stands at the counter likes it.
  served(b) {
    this.sold(b);
    const p =
      this.E.life.people.find((p) => p.who && p.room?.b === b && !p.staff && p.spot?.act === 'order') ||
      this.E.life.people.find((p) => p.who && p.room?.b === b && !p.staff && p.state === 'act');
    this.liked(p, 'served');
    return p?.name || null;
  }
  view(s) {
    const c = this.E.chunks.get(s.ix + ',' + s.iz),
      pl = this.E.player;
    return !!c?.detail && Math.hypot(c.l.x - pl.x, c.l.z - pl.z) < 62;
  }
  // Shelves show what is left.
  shelves(ch, b) {
    const s = this.shop(b),
      k = s ? bare(b.use, this.ledger.stock(s)) : 0;
    let W = b.wares;
    if (!W) {
      W = b.wares = [];
      for (const p of ch.parts) {
        const f = p.b === b && p.level === 0 && WARES[p.name];
        if (!f) continue;
        if (f({ loose: true })) {
          for (const l of p.loose || []) W.push(l.list);
          continue;
        }
        const n = BUNCH[p.name] || 1,
          L = p.entries.filter((e) => f({ geo: e.batch.geometry, mat: e.batch.mat }));
        for (let i = 0; i < L.length; i += n) W.push(L.slice(i, i + n));
      }
      W.sort(
        (a, b) =>
          this.E.hash(
            Math.round(a[0].matrix.elements[12] * 50),
            Math.round(a[0].matrix.elements[14] * 50 + a[0].matrix.elements[13] * 777),
            5,
          ) -
          this.E.hash(
            Math.round(b[0].matrix.elements[12] * 50),
            Math.round(b[0].matrix.elements[14] * 50 + b[0].matrix.elements[13] * 777),
            5,
          ),
      );
      b.sold = 0;
    }
    const n = Math.floor(W.length * k);
    if (n === b.sold) return;
    for (let i = Math.min(n, b.sold); i < Math.max(n, b.sold); i++)
      for (const e of W[i]) {
        if (e.taken) continue;
        e.off = i < n;
        this.E.place(e);
      }
    b.sold = n;
  }
  // ---------- Vans ----------
  // A shop the player can see gets its goods from a van that drives up; for all others it happens out of sight.
  call() {
    const E = this.E,
      h = this.hour;
    if (this.van || h < CALLS[0] || h >= CALLS[1] || E.atWar || (E.cover.cover.exposed && E.cover.story)) return;
    const pl = E.player;
    let best = null,
      d = 95;
    for (const ch of E.chunks.values())
      if (ch.detail && !ch.l.estate && !ch.l.valley)
        for (const b of ch.buildings) {
          if (!this.runs(b) || !GOODS[b.use]?.from || b.collapsing) continue;
          const s = this.shop(b);
          if (!s || E.business.of(s.key) || !short(b.use, this.ledger.stock(s))) continue;
          const q = Math.hypot(b.x - pl.x, b.z - pl.z);
          if (q < d && this.ledger.supplier(s, this.shopsOf(this.of(ch)))) {
            d = q;
            best = { ch, b, s };
          }
        }
    if (!best) return;
    const { ch, b, s } = best,
      park = E.crew.bay(ch, [{ x: b.x, z: b.z }]),
      c = park && E.crew.arrive(park, 'van', VAN);
    if (!c) return;
    const from = this.ledger.supplier(s, this.shopsOf(this.of(ch)));
    this.van = { c, park, ch, b, s, from, n: this.ledger.load(from, s), state: 'drive', t: 0, trips: 0, p: null };
  }
  drive(dt) {
    const v = this.van,
      E = this.E,
      L = E.life;
    if (!v) return;
    const c = v.c;
    v.t += dt;
    const end = () => {
      E.crew.leave(c);
      this.van = null;
      this.rest = 25;
    };
    if (E.chunks.get(v.ch.key) !== v.ch) {
      this.ledger.add(v.s, v.n);
      if (v.p && !v.p.dead) L.remove(v.p);
      return end();
    }
    if (!L.cars.includes(c) || c.wreck || c.empty || c.bail) {
      if (Math.hypot(c.x - E.player.x, c.z - E.player.z) < 90)
        E.notify('The delivery for ' + v.s.name + ' is lost. They will notice.');
      if (v.p && !v.p.dead) v.p.haul = null;
      c.works = false;
      this.van = null;
      this.rest = 60;
      return;
    }
    if (v.state === 'drive') {
      const P = v.park;
      if (
        !c.turn &&
        c.axis === P.axis &&
        c.line === P.line &&
        c.dir === P.dir &&
        Math.abs((P.s - c.s) * c.dir) < 1.6 &&
        c.v < 0.7
      ) {
        Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
        v.state = 'work';
        v.t = 0;
        this.step(v);
      } else if (v.t > 170) {
        this.ledger.add(v.s, v.n);
        end();
      }
      return;
    }
    const p = v.p;
    if (!p || p.dead || p.state === 'down') {
      if (p?.state === 'down' || (p?.dead && !v.done)) {
        E.notify('The delivery for ' + v.s.name + ' will not arrive');
        Object.assign(c, { works: false, parked: false, park: null, steer: null, empty: { carColor: VAN }, age: 0 });
        if (v.p) v.p.haul = null;
        this.van = null;
        this.rest = 60;
        return;
      }
      end();
      return;
    }
    if (v.t > 210) {
      this.ledger.add(v.s, v.n);
      v.n = 0;
      v.done = true;
      if (!L.inView(p) || v.t > 260) {
        L.remove(p);
        end();
      }
    }
  }
  kerb(v) {
    const P = v.park,
      z = P.axis === 'z',
      l = v.ch.l;
    return [z ? l.x - P.in[0] * PAVEMENT : P.s, z ? P.s : l.z - P.in[1] * PAVEMENT];
  }
  step(v) {
    const E = this.E,
      L = E.life,
      [x, z] = this.kerb(v),
      p = L.person({ role: 'Delivery driver', staff: true, six: 0 });
    Object.assign(p, {
      x,
      z,
      y: 0.16,
      ch: v.ch,
      haul: v,
      load: true,
      bag: null,
      speed: 1.75,
      state: 'pause',
      until: L.t + 0.8,
      yaw: Math.atan2(v.park.in[0], v.park.in[1]),
      dist: Math.hypot(x - E.player.x, z - E.player.z),
    });
    v.p = p;
    E.sound('carOpen', E.nearness(v.c.x, v.c.z) * E.openAir(), [v.c.x, v.c.z]);
    if (p.dist < 45) E.notify('A delivery for ' + v.s.name + ' from ' + v.from.name);
  }
  haul(p) {
    const v = p.haul,
      L = this.E.life;
    p.act = 'idle';
    if (v.done || !p.load) {
      const [x, z] = this.kerb(v);
      p.room = null;
      return L.go(p, x, z, 'haul');
    }
    const r = v.b.rooms[0],
      s = r?.spots?.find((s) => s.staff && s.ax !== undefined) || r?.spots?.find((s) => s.act === 'order'),
      d = v.b.doors[0];
    if (s && !v.shy) {
      const k = r.spots.find((q) => q.act === 'order') || s;
      return L.go(p, k.ax + 0.5, k.az + 0.3, 'haul');
    }
    L.go(p, d?.x ?? v.b.x, (d?.z ?? v.b.z) + 1.2, 'haul');
  }
  hauled(p) {
    const v = p.haul,
      L = this.E.life;
    if (p.load) {
      p.load = false;
      v.trips++;
      const k = v.trips === 1 ? Math.ceil(v.n / 2) : v.n;
      v.n -= k;
      this.ledger.add(v.s, k);
      p.state = 'act';
      p.act = 'stock';
      p.until = L.t + rnd(3, 5);
      return;
    }
    if (v.trips < 2 && !v.done) {
      p.load = true;
      p.state = 'pause';
      p.until = L.t + 1.5;
      return;
    }
    v.done = true;
    L.remove(p);
  }
  // What the player can take on a round: up to three shops that need something from here. use: 'bakery', 'warehouse' or 'factory'.
  round(ch, use) {
    const Q = this.of(ch),
      me = this.shopsOf(Q)
        .filter((s) => s.use === use)
        .sort(
          (a, b) => Math.abs(a.ix - ch.ix) + Math.abs(a.iz - ch.iz) - Math.abs(b.ix - ch.ix) - Math.abs(b.iz - ch.iz),
        )[0];
    if (!me) return [];
    return this.shopsOf(Q)
      .filter((s) => GOODS[s.use].from === use && this.ledger.stock(s) < GOODS[s.use].cap * 0.62)
      .sort((a, b) => this.ledger.stock(a) / GOODS[a.use].cap - this.ledger.stock(b) / GOODS[b.use].cap)
      .slice(0, 3)
      .sort((a, b) => Math.abs(a.ix - ch.ix) + Math.abs(a.iz - ch.iz) - Math.abs(b.ix - ch.ix) - Math.abs(b.iz - ch.iz))
      .map((s) => {
        const l = Q.spots.find((q) => q.at.k + '/' + q.at.i === s.key),
          w = this.E.layoutAt(s.ix * this.E.CELL, s.iz * this.E.CELL).bs.find((b) => b.i === s.i);
        return { shop: s, name: l.name, x: w.x, z: w.z, w: w.w, d: w.d };
      });
  }
  brought(s) {
    this.ledger.add(s, GOODS[s.use].load);
    for (const w of s.crew) if (!this.out(w.id)) this.bonds.change(w.id, KIND.brought, this.now);
    this.touched();
  }
  // ---------- Frame ----------
  // A board beside the door of every place that sends out vans: the player can take a round there (jobs.js).
  boards() {
    const E = this.E,
      near = [];
    for (const ch of E.chunks.values())
      if (ch.detail && !ch.l.estate)
        for (const b of ch.buildings) {
          if (!MAKERS.includes(b.use) || !this.runs(b) || b.collapsing) {
            if (b.board) b.board = null;
            continue;
          }
          if (b.board === undefined) {
            b.board = null;
            const d = b.doors[0];
            if (d) {
              const u = Math.abs(d.x - b.x) / b.w,
                v = Math.abs(d.z - b.z) / b.d,
                ox = u > v ? Math.sign(d.x - b.x) : 0,
                oz = u > v ? 0 : Math.sign(d.z - b.z);
              for (const k of [2.6, -2.6, 3.6, -3.6]) {
                const x = d.x + ox * 1.1 + oz * k,
                  z = d.z + oz * 1.1 + ox * k;
                if (!E.blocked(x, 0.18, z, 0.45)) {
                  b.board = { id: ch.key + '/' + b.i, x, z, yaw: Math.atan2(ox, oz) };
                  break;
                }
              }
            }
          }
          if (b.board) near.push(b.board);
        }
    if (!this.sign) {
      const c = document.createElement('canvas');
      c.width = 192;
      c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#23312f';
      g.fillRect(0, 0, 192, 256);
      g.strokeStyle = '#d9b26a';
      g.lineWidth = 8;
      g.strokeRect(8, 8, 176, 240);
      g.fillStyle = '#f3ead2';
      g.textAlign = 'center';
      g.font = '700 30px sans-serif';
      g.fillText('DRIVERS', 96, 62);
      g.fillText('WANTED', 96, 96);
      g.font = '24px sans-serif';
      g.fillText('one van', 96, 146);
      g.fillText('some boxes', 96, 176);
      g.fillText('no questions', 96, 206);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = 4;
      const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }),
        wood = new THREE.MeshStandardMaterial({ color: 0x6b4a30, roughness: 0.8 }),
        geo = new THREE.BoxGeometry(0.62, 0.86, 0.03);
      this.sign = Array.from({ length: 8 }, () => {
        const o = new THREE.Group();
        for (const k of [1, -1]) {
          const m = new THREE.Mesh(geo, [wood, wood, wood, wood, k > 0 ? face : wood, k > 0 ? wood : face]);
          m.position.set(0, 0.43, k * 0.13);
          m.rotation.x = -k * 0.28;
          m.castShadow = m.receiveShadow = true;
          o.add(m);
        }
        E.scene.add(o);
        return o;
      });
    }
    const pl = E.player;
    near.sort((a, b) => Math.hypot(a.x - pl.x, a.z - pl.z) - Math.hypot(b.x - pl.x, b.z - pl.z));
    this.sign.forEach((o, i) => {
      const s = near[i];
      o.visible = !!s;
      if (s) {
        o.position.set(s.x, 0.16, s.z);
        o.rotation.y = s.yaw;
      }
    });
    this.board = near[0] && Math.hypot(near[0].x - pl.x, near[0].z - pl.z) < 9;
  }
  update(dt) {
    const E = this.E,
      L = E.life,
      h = this.hour;
    this.t += dt;
    this.said -= dt;
    if (this.last !== null && h < this.last - 0.01) this.day++;
    const now = this.now,
      was = this.was ?? now;
    this.last = h;
    this.was = now;
    if (this.saveT > 0 && (this.saveT -= dt) <= 0) this.save();
    this.drive(dt);
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.5;
    const whole = Math.min(24, Math.floor(now) - Math.floor(this.hourly ?? now));
    if (this.hourly === undefined) this.hourly = now;
    if (whole > 0) {
      const pl = E.player,
        Q = this.census.get(quarter(Math.round(pl.x / E.CELL)), quarter(Math.round(pl.z / E.CELL))),
        shops = this.shopsOf(Q);
      for (let i = whole - 1; i >= 0; i--) {
        const t = (((Math.floor(now) - i) % 24) + 24) % 24;
        this.ledger.hour(
          shops,
          t,
          (s, h) => this.staffed(s, h),
          (s) => !!E.business?.of(s.key) || (whole < 2 && this.view(s)),
        );
      }
      this.hourly = now;
      this.bonds.pass(whole, now);
      this.mend();
      this.touched();
    }
    // Whose day has moved on gets up, a few seconds after one another.
    for (const p of L.people)
      if (p.who && p.state === 'act' && p.until > L.t + 7) {
        const e = this.want(p),
          k = e ? e.what + (e.at?.k || '') + (e.at?.i ?? '') : '';
        if (p.did !== undefined && p.did !== k) p.until = L.t + (p.seed % 6);
        p.did = k;
      }
    for (const ch of E.chunks.values())
      if (ch.detail)
        for (const b of ch.buildings) if (b.rooms[0]?.spots && GOODS[b.use] && this.runs(b)) this.shelves(ch, b);
    this.boards();
    if ((this.rest -= 0.5) <= 0 && !this.van) {
      this.rest = 6;
      this.call();
    }
  }
  // Back from hospital; and somebody new where one has died.
  mend() {
    for (const [id, g] of [...this.gone])
      if (g.until <= this.now) {
        this.gone.delete(id);
        if (g.why === 'dead') {
          this.census.replace(id);
          this.bonds.list.delete(id);
        }
      }
  }
}
