// Wardens are not made of air. Whoever is taken out leaves a gap, and it stays one until a troop carrier has driven up and somebody has walked to the post.
// Pure and tested in tests/: Roster. Relief sends the carrier and lets them climb out.
import * as THREE from '../vendor/three/three.module.min.js';
import { fromCar } from './nav.js';

export const LOAD = 10,
  WAIT = 60,
  SETBACK = 100; // seats in a carrier; seconds after the last loss on a block until one sets out; and longer after one was stopped
// Who is missing where. key: the block. id: the place of the post, or how they walked (`beat`).
export class Roster {
  constructor() {
    this.gaps = new Map();
    this.t = 0;
  }
  miss(key, id, kind) {
    const L = this.gaps.get(key) || { list: [], t: 0 };
    L.list.push({ id, kind });
    L.t = this.t;
    this.gaps.set(key, L);
  }
  // Whether nobody may turn up at this post by themselves.
  empty(key, id) {
    return !!this.gaps.get(key)?.list.some((g) => g.id === id);
  }
  short(kind) {
    let n = 0;
    for (const L of this.gaps.values()) n += L.list.filter((g) => g.kind === kind).length;
    return n;
  }
  // The block that has waited longest, once it has been quiet there for a while. ok(key): whether a carrier can get there.
  due(ok = () => true) {
    let b = null,
      old = 1e9;
    for (const [key, L] of this.gaps)
      if (this.t - L.t >= WAIT && L.t < old && ok(key)) {
        b = key;
        old = L.t;
      }
    return b;
  }
  // As many as fit in a carrier; the others wait for the next.
  load(key, n = LOAD) {
    const L = this.gaps.get(key);
    if (!L) return [];
    const out = L.list.splice(0, n);
    if (!L.list.length) this.gaps.delete(key);
    return out;
  }
  // They never arrived.
  back(key, list, late = SETBACK - WAIT) {
    if (!list.length) return;
    const L = this.gaps.get(key) || { list: [], t: 0 };
    L.list.push(...list);
    L.t = this.t + late;
    this.gaps.set(key, L);
  }
  forget(key) {
    this.gaps.delete(key);
  }
}
export const postId = (s) => Math.round(s.x * 10) + ',' + Math.round(s.z * 10);

const HITS = 12,
  GAP = 0.7,
  PATIENT = 130,
  rnd = (a, b) => a + Math.random() * (b - a); // bullets that stop a carrier; seconds between two who climb out; and until one that is lost is given up
export class Relief {
  constructor(E) {
    this.E = E;
    this.roster = new Roster();
    this.job = null;
    this.slow = 0;
    this.rest = 0;
  }
  // Life.down() tells when a warden with a post is taken out.
  lost(p) {
    const s = p.stand;
    if (!s) return;
    p.stand = null;
    this.roster.miss(s.key, s.id, s.kind);
  }
  // Nobody takes a post whose warden was shot, or has only run off to a fight.
  empty(ch, s) {
    const id = postId(s);
    return (
      this.roster.empty(ch.key, id) ||
      (this.job?.ch.key === ch.key && this.job.list.some((g) => g.id === id)) ||
      this.E.life.people.some((p) => p.stand?.id === id && p.stand.key === ch.key && p.state !== 'down')
    );
  }
  // Whether anybody still sends them.
  get open() {
    return !this.E.reign.on && this.E.war.phase !== 'won';
  }
  // A carrier to a block. make(warden, i) is told of everybody who climbs out. Returns whether one is on its way.
  bring(ch, n, make, list = []) {
    const E = this.E;
    if (this.job || !ch?.detail || ch.l.estate || ch.l.valley) return false;
    const park = E.crew.bay(ch, [{ x: E.player.x, z: E.player.z }]),
      c = park && E.crew.arrive(park);
    if (!c) return false;
    Object.assign(c, { carrier: true, armour: true, cruise: 12.5, color: new THREE.Color(0x3d4a38), hits: 0 });
    this.job = { c, ch, park, n, make, list, out: 0, t: 0, state: 'come', next: 0 };
    return true;
  }
  send(key) {
    const E = this.E,
      ch = E.chunks.get(key),
      list = this.roster.load(key);
    if (!list.length) return;
    if (!this.bring(ch, list.length, (p, i) => this.post(p, ch, list[i]), list)) {
      this.roster.back(key, list, -WAIT + 6);
      return;
    }
    if (Math.hypot(ch.l.x - E.player.x, ch.l.z - E.player.z) < 80) E.notify('A troop carrier is bringing new wardens');
  }
  // One of them takes over a post, or walks the pavements of the block.
  post(p, ch, g) {
    const L = this.E.life,
      s = g.kind === 'spot' ? ch.sub.flatMap((r) => r.spots || []).find((s) => s.guard && postId(s) === g.id) : null;
    p.stand = { kind: s ? 'spot' : 'beat', key: ch.key, id: s ? g.id : 'beat', spot: s };
    L.toPost(p);
  }
  arrived() {
    const c = this.job.c,
      P = c.park;
    return (
      P &&
      !c.turn &&
      c.axis === P.axis &&
      c.line === P.line &&
      c.dir === P.dir &&
      Math.abs((P.s - c.s) * c.dir) < 1.8 &&
      c.v < 0.7
    );
  }
  // Shot at on the way: after a few hits, or on a flat tire, they get out where they are.
  struck(c) {
    const j = this.job;
    if (j?.c !== c || j.state !== 'come') return;
    c.hits++;
    if (c.harm?.flat || c.hits >= HITS) {
      c.held = true;
      j.ambush = true;
    }
  }
  unload() {
    const c = this.job.c;
    Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
    this.job.state = 'unload';
    this.job.t = 0;
    this.job.next = 0.9;
    this.E.rides.swing(c, 1);
    this.E.sound('carOpen', this.E.nearness(c.x, c.z), [c.x, c.z]);
  }
  climb() {
    const E = this.E,
      j = this.job,
      c = j.c,
      i = j.out,
      at =
        [
          [-0.5, 0.9],
          [0.5, 0.9],
          [0, 1.7],
          [-1.6, 1.2],
          [1.6, 1.2],
        ]
          .map(([u, v]) => fromCar(c, u * (i % 2 ? -1 : 1), c.L / 2 + v))
          .find(([x, z]) => !E.blocked(x, 0.2, z, 0.26)) || fromCar(c, 0, c.L / 2 + 1),
      ch = E.chunkAt(...at) || j.ch;
    const p = E.pursuit.warden({
      x: at[0],
      z: at[1],
      y: E.groundAt(at[0], at[1], (c.y || 0) + 0.6) + 0.015,
      yaw: c.yaw + Math.PI,
      ch,
      state: 'think',
      act: 'idle',
      dist: Math.hypot(at[0] - E.player.x, at[1] - E.player.z),
      reload: rnd(0.6, 1.6),
    });
    j.out++;
    j.make(p, i);
    // Into the middle of a fight: they do not ask where their post is.
    if (j.ambush || E.pursuit.chasing || (E.squad.quiet < 4 && E.squad.fought)) E.life.alert(p, E.player.x, E.player.z);
    E.sound('step', E.nearness(c.x, c.z), [c.x, c.z]);
  }
  fail() {
    const j = this.job;
    this.job = null;
    if (j.list.length) this.roster.back(j.ch.key, j.list.slice(j.out));
  }
  reset() {
    if (this.job) {
      const i = this.E.life.cars.indexOf(this.job.c);
      if (i >= 0) this.E.life.cars.splice(i, 1);
    }
    this.job = null;
    this.roster = new Roster();
    this.rest = 0;
  }
  update(dt) {
    const E = this.E,
      j = this.job;
    this.roster.t += dt;
    if (j) {
      const c = j.c;
      j.t += dt;
      if (!E.life.cars.includes(c) || c.wreck) {
        if (j.state === 'come' && Math.hypot(c.x - E.player.x, c.z - E.player.z) < 60)
          E.notify('The troop carrier is out of action. It will take them a while to send another');
        this.fail();
        return;
      }
      if (j.state === 'come') {
        if (this.arrived() || (c.held && c.v < 0.5)) {
          c.held = false;
          this.unload();
        } else if (j.t > PATIENT) {
          this.fail();
          c.carrier = false;
          E.crew.leave(c);
        }
        return;
      }
      if (j.state === 'unload') {
        if ((j.next -= dt) <= 0) {
          if (j.out < j.n) {
            j.next = GAP;
            this.climb();
          } else {
            j.state = 'off';
            j.next = 2.2;
          }
        }
        return;
      }
      if ((j.next -= dt) <= 0) {
        E.rides.swing(c, 0);
        E.sound('carClose', E.nearness(c.x, c.z), [c.x, c.z]);
        c.carrier = false;
        this.job = null;
        this.rest = 8;
        if (c.harm?.flat)
          Object.assign(c, { works: false, park: null, steer: null, empty: { carColor: c.color.getHex() }, age: 0 });
        else E.crew.leave(c);
      }
      return;
    }
    if ((this.slow -= dt) > 0) return;
    this.slow = 1;
    // Where the player is far away nobody has to watch them arrive.
    for (const [key, L] of [...this.roster.gaps]) {
      if (!E.chunks.get(key)?.detail) {
        if (this.roster.t - L.t > WAIT * 1.5) this.roster.forget(key);
      }
    }
    if ((this.rest -= 1) > 0 || E.atWar || !this.open) return;
    const key = this.roster.due((k) => E.chunks.get(k)?.detail);
    if (key) this.send(key);
  }
}
