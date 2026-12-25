// The Housekeepers' repair crew. Some time after the player damages a block, a truck drives there by road, three aliens get out,
// and the pieces float back into place from the ground up. Blocks the player has left behind are repaired out of sight.
// Schedule, order() and directions() are pure and tested in tests/. Crew connects them to the running game through E.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from '../vehicles/models.js';
import { buildNav, isFree } from './nav.js';
import { inEstate } from '../world/estate.js';
import { street, valleyRow } from '../world/ground.js';

export const QUIET = 20,
  AWAY = 150; // seconds without new damage before a crew sets out; and before a block nobody is near is simply repaired
// How long it has been since each block was last damaged.
export class Schedule {
  constructor() {
    this.age = new Map();
  }
  touch(key) {
    this.age.set(key, 0);
  }
  // keys: the blocks that have damage now.
  tick(dt, keys) {
    const has = new Set(keys);
    for (const k of this.age.keys()) if (!has.has(k)) this.age.delete(k);
    for (const k of has) this.age.set(k, (this.age.get(k) ?? 0) + dt);
  }
  due(after) {
    return [...this.age].filter(([, t]) => t >= after).map(([k]) => k);
  }
}
// What to put back first: the building being worked on, then the worst damaged one, then everything that belongs to no building
// (furniture, trees, lamps). Within each, from the ground up.
export function order(parts, current = null) {
  const n = new Map();
  for (const p of parts) n.set(p.b, (n.get(p.b) || 0) + 1);
  const rank = (b) => (!b ? 1e9 : b === current ? -1e9 : -n.get(b));
  const at = new Map([...n.keys()].sort((a, b) => rank(a) - rank(b)).map((b, i) => [b, i]));
  return parts.slice().sort((a, b) => at.get(a.b) - at.get(b.b) || a.bounds.minY - b.bounds.minY);
}
// The stretch of road on each side of a block, in the direction that drives along its kerb. k: the crossing it leads to.
// Roads and crossings are numbered as in Life.plan(): line i runs at (i + ½) blocks.
export const kerbs = (ix, iz) => [
  { axis: 'z', line: ix, dir: 1, k: iz },
  { axis: 'z', line: ix - 1, dir: -1, k: iz - 1 },
  { axis: 'x', line: iz, dir: -1, k: ix - 1 },
  { axis: 'x', line: iz - 1, dir: 1, k: ix },
];
const TURNS = ['S', 'R', 'L'];
export function follow(s, m) {
  if (m === 'S') return { ...s, k: s.k + s.dir };
  const d = (m === 'R' ? 1 : -1) * (s.axis === 'z' ? -s.dir : s.dir);
  return { axis: s.axis === 'z' ? 'x' : 'z', line: s.k, dir: d, k: s.line + d };
}
// The turns that lead from one stretch of road to another, or null. open(axis, line, i): whether that road exists beside block i.
export function directions(from, to, open = () => true, limit = 9) {
  const id = (s) => s.axis + s.line + ',' + s.dir + ',' + s.k,
    goal = id(to),
    seen = new Set();
  let edge = [[from, []]];
  while (edge.length) {
    const next = [];
    for (const [s, way] of edge)
      for (const m of TURNS) {
        const n = follow(s, m),
          i = id(n);
        if (seen.has(i) || !open(n.axis, n.line, n.dir > 0 ? n.k : n.k + 1)) continue;
        const w = [...way, m];
        if (i === goal) return w;
        seen.add(i);
        if (w.length < limit) next.push([n, w]);
      }
    edge = next;
  }
  return null;
}

const SITE = 15; // pieces of damage that wardens guard
const HANDS = 3,
  FLYING = 14,
  FLIGHT = 1.15; // workers; pieces in the air at once; seconds each is in the air
export const BAY = 22.25,
  PAVEMENT = 20.3; // metres from the middle of a block to a parked truck, and to the people beside it
const PATIENCE = 20,
  REST = 12,
  SETBACK = 60; // seconds they wait for the player to get out of the way; between jobs; after a job went wrong
const rnd = (a, b) => a + Math.random() * (b - a),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  UP = new THREE.Vector3(0, 1, 0);

export class Crew {
  constructor(E) {
    this.E = E;
    this.schedule = new Schedule();
    this.job = null;
    this.rest = 0;
    this.slow = 0;
    this.truck = null;
    this.mended = new Map(); // block: when repairs were finished

    const glow = new THREE.MeshBasicMaterial({
      color: 0x4dffd0,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.pool = Array.from({ length: FLYING }, () => {
      const m = new THREE.Mesh(
          E.geo.box,
          new THREE.MeshStandardMaterial({ roughness: 0.7, emissive: 0x2ce0b4, transparent: true, opacity: 0.85 }),
        ),
        beam = new THREE.Mesh(E.geo.cyl, glow);
      m.visible = beam.visible = false;
      E.scene.add(m, beam);
      return {
        m,
        beam,
        p: null,
        from: new THREE.Vector3(),
        to: new THREE.Vector3(),
        size: new THREE.Vector3(),
        turn: new THREE.Quaternion(),
      };
    });
  }
  // Called for every piece and pane that is lost.
  damaged(key) {
    this.schedule.touch(key);
  }
  reset() {
    const j = this.job;
    if (j) {
      for (const p of j.hands) if (!p.dead) this.E.life.remove(p);
      const i = this.E.life.cars.indexOf(j.truck);
      if (i >= 0) this.E.life.cars.splice(i, 1);
    }
    this.ground();
    this.job = null;
    this.rest = 0;
    this.schedule = new Schedule();
  }
  ground() {
    for (const f of this.pool) {
      f.p = null;
      f.m.visible = f.beam.visible = false;
    }
  }
  // ---------- Sending a truck ----------
  dispatch() {
    const E = this.E,
      pl = E.player;
    let best = null,
      d = Infinity;
    for (const key of this.schedule.due(QUIET)) {
      const ch = E.chunks.get(key);
      if (!ch?.detail || ch.l.estate || ch.l.valley || !ch.parts.some((p) => this.broken(p) && !this.held(p))) continue;
      const q = Math.hypot(ch.l.x - pl.x, ch.l.z - pl.z);
      if (q < d) {
        d = q;
        best = ch;
      }
    }
    if (!best) return;
    const work = best.parts.filter((p) => this.broken(p)),
      park = this.bay(best, work),
      truck = park && this.arrive(park);
    if (truck) this.truck = truck;
    if (truck)
      this.job = {
        key: best.key,
        ch: best,
        truck,
        park,
        state: 'drive',
        t: 0,
        hands: [],
        list: [],
        focus: null,
        total: work.length,
        guards: [],
        done: 0,
        owed: 0,
        scan: 0,
        wait: 0,
        told: false,
        chime: 0,
      };
  }
  // A free place at the kerb, as near to the damage as possible. Without one the truck stops in the lane and traffic goes round it.
  bay(ch, work) {
    const E = this.E,
      { x: X, z: Z } = ch.l,
      mx = work.reduce((a, p) => a + p.x, 0) / work.length - X,
      mz = work.reduce((a, p) => a + p.z, 0) / work.length - Z;
    let best = null,
      min = Infinity;
    for (const K of kerbs(ch.ix, ch.iz)) {
      if (!street(K.axis, K.line, K.dir > 0 ? K.k : K.k + 1)) continue;
      const z = K.axis === 'z',
        side = (z ? K.dir : -K.dir) * BAY;
      for (const s of [-9, -4.5, 0, 4.5, 9]) {
        const at = (v) => (z ? [X + side, Z + v] : [X + v, Z + side]),
          free = [-8, -6, -3.4, -1.7, 0, 1.7, 3.4].every(
            (k) => !E.blocked(at(s + k * K.dir)[0], 0.045, at(s + k * K.dir)[1], 1.05),
          ),
          [x, y] = at(s),
          q = Math.hypot(x - X - mx, y - Z - mz) + (free ? 0 : 200);
        if (q < min) {
          min = q;
          best = {
            ...K,
            s: (z ? Z : X) + s,
            pull: free ? 3 : 0.9,
            in: z ? [-Math.sign(side), 0] : [0, -Math.sign(side)],
          };
        }
      }
    }
    return best;
  }
  // type and paint: also the vans that supply the shops, and troop carriers.
  arrive(park, type = 'truck', paint = 0xf08a1c) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      C = E.CELL;
    let best = null,
      n = 0; // the shortest way of a few
    for (let i = 0; i < 60; i++) {
      const axis = Math.random() < 0.5 ? 'x' : 'z',
        a = axis === 'z' ? pl.z : pl.x,
        b = axis === 'z' ? pl.x : pl.z,
        line = Math.floor(b / C) + Math.floor(rnd(-2, 2)),
        dir = Math.random() < 0.5 ? 1 : -1,
        s = a + (Math.random() < 0.5 ? -1 : 1) * rnd(50, 115),
        f = ((((s / C - 0.5) % 1) + 1) % 1) * C;
      if (f < 14 || f > C - 14 || !street(axis, line, Math.floor(s / C + 0.5))) continue;
      const from = { axis, line, dir, k: dir > 0 ? Math.ceil(s / C - 0.5) : Math.floor(s / C - 0.5) },
        way = directions(from, park, street, 10);
      if (!way) continue;
      const V = VEHICLES[type],
        c = {
          type,
          works: true,
          park,
          axis,
          line,
          dir,
          s,
          v: 8,
          cruise: 11,
          L: V.L,
          W: V.W,
          color: new THREE.Color(paint),
          stuck: 0,
          pitch: 0,
          brake: false,
          turn: null,
          honk: 0,
        };
      c.steer = (k) => directions({ axis: c.axis, line: c.line, dir: c.dir, k }, park, street)?.[0];
      L.plan(c);
      L.lane(c);
      const d = Math.hypot(c.x - pl.x, c.z - pl.z);
      if (
        d < 45 ||
        d > 125 ||
        L.inView({ x: c.x, y: c.y || 0, z: c.z }) ||
        L.cars.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 14)
      )
        continue;
      if (!best || way.length < best.way) best = { c, way: way.length };
      if (++n >= 6) break;
    }
    if (best) L.cars.push(best.c);
    return best?.c || null;
  }
  // The truck becomes ordinary traffic again, and disappears like it.
  leave(c) {
    Object.assign(c, { works: false, parked: false, park: null, steer: null, stuck: 0 });
    if (!c.turn && this.E.life.cars.includes(c)) this.E.life.plan(c);
  }
  // ---------- The pieces ----------
  broken(p) {
    return (!p.alive || p.broken) && !p.occupied;
  }
  // What has to wait: a building that is still coming down or that the player is in, and pieces the player or their car stands in.
  held(p) {
    const E = this.E,
      pl = E.player,
      inside = E.insideBuilding(),
      c = p.collider || p.bounds;
    if (p.b?.collapsing || p.b?.burning) return true;
    if (
      inside &&
      (p.b === inside ||
        (!p.b && Math.abs(p.x - inside.x) < inside.w / 2 + 0.3 && Math.abs(p.z - inside.z) < inside.d / 2 + 0.3))
    )
      return true;
    const v = E.getVehicle(),
      o = E.getParked();
    return (
      !p.alive &&
      ((!v && E.overlap(c, pl.x, pl.y, pl.z, 0.45)) || [v, o].some((q) => q && E.overlap(c, q.x, q.y, q.z, 1.7)))
    );
  }
  restore(p) {
    if (p.alive) return this.E.mend(p);
    return this.E.setAlive(p, true, false, false);
  }
  launch(p) {
    const f = this.pool.find((f) => !f.p),
      j = this.job;
    if (!f) {
      if (this.restore(p)) j.done++;
      return;
    }
    f.p = p;
    f.t = 0;
    const t = j.truck;
    f.from.set(t.x, 3.3, t.z);
    f.turn.identity();
    // For broken glass only the pane itself flies.
    const e = p.alive && p.entries.find((e) => e.broken);
    if (e) e.matrix.decompose(f.to, f.turn, f.size);
    else {
      f.to.set(p.x, p.y, p.z);
      f.size.set(p.w, p.h, p.d);
    }
    f.m.material.color.set(p.color);
    const L = j.hands.filter((q) => q.state === 'act' && q.act === 'mend');
    f.by = L.length ? L[Math.floor(Math.random() * L.length)] : null;
    f.m.visible = true;
  }
  fly(dt) {
    const E = this.E,
      j = this.job;
    for (const f of this.pool) {
      if (!f.p) continue;
      f.t += dt / FLIGHT;
      const u = Math.min(1, f.t),
        e = u * u * (3 - 2 * u),
        by = f.by;
      f.m.position.lerpVectors(f.from, f.to, e);
      f.m.position.y += Math.sin(u * Math.PI) * 2.2;
      f.m.quaternion.setFromAxisAngle(UP, (1 - e) * 2.4).multiply(f.turn);
      f.m.scale.copy(f.size).multiplyScalar(0.12 + 0.88 * e * e);
      f.m.material.emissiveIntensity = 0.15 + 0.55 * (1 - e);
      if ((f.beam.visible = !!by && by.state === 'act' && by.talk <= 0)) {
        const a =
            by.tipped === E.life.t
              ? by.tip.clone()
              : new THREE.Vector3(
                  by.x + Math.sin(by.yaw) * 1.05,
                  by.y + 1.72 * by.scale,
                  by.z + Math.cos(by.yaw) * 1.05,
                ),
          d = f.m.position.clone().sub(a),
          l = d.length() || 0.01;
        f.beam.position.copy(a).addScaledVector(d, 0.5);
        f.beam.quaternion.setFromUnitVectors(UP, d.divideScalar(l));
        f.beam.scale.set(0.045, l, 0.045);
      }
      if (u < 1) continue;
      const p = f.p;
      f.p = null;
      f.m.visible = f.beam.visible = false;
      if (!this.broken(p) || this.held(p)) continue;
      if (this.restore(p)) j.done++;
      if ((j.chime -= 1) <= 0) {
        j.chime = 4;
        E.puff(f.to.x, f.to.y, f.to.z, 0.9, 2);
        E.sound('set', 0.55 * E.nearness(f.to.x, f.to.z) * E.openAir(), [f.to.x, f.to.z]);
      }
    }
  }
  // ---------- The workers ----------
  // Two of them do the work. The third hammers, because humans did.
  alight() {
    const E = this.E,
      j = this.job,
      L = E.life,
      { park: P, truck: c, ch } = j,
      z = P.axis === 'z';
    for (let i = 0; i < HANDS; i++) {
      const s = P.s + (i - 1) * 1.3,
        x = z ? ch.l.x - P.in[0] * PAVEMENT : s,
        w = z ? s : ch.l.z - P.in[1] * PAVEMENT,
        p = L.person({ role: i === 2 ? 'Foreman' : 'Repair crew', staff: true });
      Object.assign(p, {
        x,
        z: w,
        y: 0.16,
        ch,
        works: j,
        tool: i === 2 ? 'hammer' : 'mend',
        bag: null,
        speed: rnd(1.7, 2),
        state: 'pause',
        until: L.t + 0.4 + i * 0.5,
        yaw: Math.atan2(P.in[0], P.in[1]),
        dist: Math.hypot(x - E.player.x, w - E.player.z),
      });
      j.hands.push(p);
    }
    E.sound('carOpen', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
    // Wardens keep an eye on whatever keeps a crew busy for longer.
    if (j.total >= SITE && E.cover.story)
      for (const k of [-4.6, 4.6]) {
        const s = P.s + k,
          x = z ? ch.l.x - P.in[0] * PAVEMENT : s,
          w = z ? s : ch.l.z - P.in[1] * PAVEMENT;
        if (!E.blocked(x, 0.2, w, 0.3))
          j.guards.push(
            E.pursuit.warden({
              x,
              z: w,
              y: 0.16,
              ch,
              patrol: true,
              guard: true,
              site: true,
              state: 'act',
              act: 'guard',
              until: 1e9,
              yaw: Math.atan2(-P.in[0], -P.in[1]),
            }),
          );
      }
  }
  // Life asks what to do next.
  think(p) {
    const E = this.E,
      L = E.life,
      j = this.job;
    p.act = 'idle';
    if (!j || p.works !== j) {
      p.works = null;
      p.staff = false;
      p.state = 'pause';
      p.until = L.t + 1;
      return;
    }
    if (j.state === 'pack') {
      const P = j.park,
        z = P.axis === 'z';
      return L.go(p, z ? j.ch.l.x - P.in[0] * PAVEMENT : P.s, z ? P.s : j.ch.l.z - P.in[1] * PAVEMENT, 'work');
    }
    const at = this.place(p, j);
    if (at) L.go(p, at[0], at[1], 'work');
    else {
      p.state = 'pause';
      p.until = L.t + 1;
    }
  }
  // Somewhere outdoors to stand and work: beside what is being repaired, on whichever side is nearer the truck.
  place(p, j) {
    const E = this.E,
      { ch, focus: F, truck: c } = j,
      n = (ch.nav ||= buildNav(ch, null, E.activePart));
    if (!F) return null;
    let best = null,
      min = Infinity;
    for (let i = 0; i < 40; i++) {
      const out = rnd(1.2, 3.2),
        k = Math.random() < 0.5 ? -1 : 1,
        across = Math.random() < 0.5,
        x = F.x + (across ? k * (F.w / 2 + out) : rnd(-0.5, 0.5) * F.w),
        z = F.z + (across ? rnd(-0.5, 0.5) * F.d : k * (F.d / 2 + out));
      if (
        Math.max(Math.abs(x - ch.l.x), Math.abs(z - ch.l.z)) > 20.6 ||
        !isFree(n, x, z) ||
        ch.buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4) ||
        j.hands.some((q) => q !== p && Math.hypot(q.x - x, q.z - z) < 1.6)
      )
        continue;
      const d = Math.hypot(x - c.x, z - c.z) + rnd(0, 12);
      if (d < min) {
        min = d;
        best = [x, z];
      }
    }
    return best;
  }
  arrived(p) {
    const L = this.E.life,
      j = this.job;
    if (j && p.works === j && j.state === 'pack') {
      L.remove(p);
      return;
    }
    p.state = 'act';
    p.act = p.tool;
    p.until = L.t + rnd(9, 18);
  }
  // ---------- Frame ----------
  end(rest) {
    for (const p of this.job.guards) Object.assign(p, { site: false, until: 0 });
    this.leave(this.job.truck);
    this.ground();
    this.job = null;
    this.rest = rest;
  }
  update(dt) {
    const E = this.E;
    this.rest -= dt;
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.5;
      this.tick(0.5);
    }
    const j = this.job;
    if (!j) return;
    j.t += dt;
    const c = j.truck,
      here = E.life.cars.includes(c);
    j.hands = j.hands.filter((p) => !p.dead && p.state !== 'down');
    if (E.chunks.get(j.key) !== j.ch) return this.end(REST); // the player went too far away
    if (!here) {
      if (j.state !== 'drive') E.notify('The repair crew lost its truck. They will be back.');
      return this.end(SETBACK);
    }
    if (j.state === 'drive') {
      const left = (j.park.s - c.s) * c.dir;
      if (
        !c.turn &&
        c.axis === j.park.axis &&
        c.line === j.park.line &&
        c.dir === j.park.dir &&
        Math.abs(left) < 1.6 &&
        c.v < 0.7
      ) {
        Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
        j.state = 'work';
        j.t = 0;
        this.scan(j);
        this.alight();
        if (Math.hypot(c.x - E.player.x, c.z - E.player.z) < 70) E.notify('A Housekeeper repair crew has arrived');
      } else if (j.t > 180) this.end(REST);
      return;
    }
    if (!j.hands.length) {
      if (j.state === 'work') E.notify('The repair crew is out cold. Another will come.');
      return this.end(j.state === 'work' ? SETBACK : REST);
    }
    const F = j.focus;
    for (const p of j.hands)
      if (F && p.state === 'act' && p.talk <= 0)
        p.yaw += angle(Math.atan2(F.x - p.x, F.z - p.z) - p.yaw) * Math.min(1, dt * 4);
    if (j.state === 'pack') {
      if (j.t > 40) for (const p of j.hands.slice()) if (j.t > 75 || !E.life.inView(p)) E.life.remove(p);
      return;
    }
    this.fly(dt);
    if ((j.scan -= dt) <= 0) this.scan(j);
    const busy = j.hands.filter((p) => p.state === 'act' && p.talk <= 0).length,
      flying = this.pool.some((f) => f.p);
    if (j.list.length) {
      j.wait = 0;
      j.owed = Math.min(8, j.owed + (dt * Math.max(1.5, Math.min(18, j.total / 45)) * busy) / HANDS);
      while (j.owed >= 1 && j.list.length) {
        j.owed--;
        const p = j.list.shift();
        if (this.broken(p) && !this.held(p)) this.launch(p);
      }
      return;
    }
    if (flying) return;
    this.scan(j);
    if (j.list.length) return;
    // Only things in the player's way are left. Give the player a while to move.
    if (j.left) {
      if (!j.told && Math.hypot(j.ch.l.x - E.player.x, j.ch.l.z - E.player.z) < 45) {
        j.told = true;
        E.notify('The repair crew is politely waiting for you to get out of the way');
      }
      if ((j.wait += dt) < PATIENCE) return;
      this.schedule.touch(j.key);
    } else {
      E.forget(j.key);
      this.mended.set(j.key, E.life.t);
      E.paper.log('mended', { n: j.done }, j.ch.l.x, j.ch.l.z);
      E.sound('good', E.nearness(c.x, c.z), [c.x, c.z]);
      E.notify(
        'Repairs finished · ' + j.done + (j.done === 1 ? ' piece' : ' pieces') + ' put back. It never happened.',
      );
    }
    j.state = 'pack';
    j.t = 0;
    this.rest = REST;
    for (const p of j.hands) if (p.state === 'act') p.until = E.life.t + rnd(0.2, 1.4);
  }
  // What is still broken here. Rooms that are furnished while the crew is at work bring their own damage.
  scan(j) {
    j.scan = 1;
    const air = new Set(this.pool.map((f) => f.p)),
      all = j.ch.parts.filter((p) => this.broken(p) && !air.has(p)),
      free = all.filter((p) => !this.held(p));
    j.left = all.length - free.length;
    j.total = Math.max(j.total, j.done + all.length);
    j.list = order(free, j.focus?.floors ? j.focus : null);
    const p = j.list[0];
    if (p) j.focus = p.b || p;
    else j.focus ||= all[0]?.b || all[0] || { x: j.ch.l.x, z: j.ch.l.z, w: 4, d: 4 };
  }
  tick(dt) {
    const E = this.E;
    this.schedule.tick(dt, E.removed.keys());
    // Far blocks are drawn whole anyway, so nobody sees these repairs happen. Aliens never enter the embassy's estate.
    for (const k of this.schedule.due(AWAY))
      if (!E.chunks.get(k)?.detail && !inEstate(...k.split(',').map(Number)) && this.job?.key !== k) E.forget(k);
    if (!this.job && this.rest <= 0 && !E.cover.cover.exposed && !valleyRow(Math.floor(E.player.z / E.CELL + 0.5)))
      this.dispatch();
  }
}
