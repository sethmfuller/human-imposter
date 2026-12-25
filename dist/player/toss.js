// Picking up small things and throwing them. Cups, plants, books and chairs are pieces of furniture (purposes.js); bottles and cans stand beside bins and on tables.
// KINDS, sort(), force(), speed(), outcome() and arc() are pure and tested in tests/. Toss connects them to the running game through E.
// Nothing here is saved: whatever was taken is back when its block or room is built again.
import { reach as strong } from './vigor.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { packHandGeometry } from '../vehicles/models.js';
import { HEAVY, STREET, topples, kick } from '../world/scars.js';

// m: kilograms. frail: shatters when it lands hard. noise: metres in which wardens come to look. whole: a piece of its own that is picked up as it stands.
export const KINDS = {
  Bottle: { m: 0.5, frail: true, noise: 20 },
  Can: { m: 0.15, noise: 12 },
  Cup: { m: 0.3, frail: true, noise: 14 },
  Glass: { m: 0.3, frail: true, noise: 16 },
  Plate: { m: 0.5, frail: true, noise: 18 },
  Bowl: { m: 0.6, frail: true, noise: 16 },
  Vase: { m: 1.1, frail: true, noise: 18 },
  Jar: { m: 0.6, frail: true, noise: 16 },
  'Potted plant': { m: 1.4, frail: true, noise: 14 },
  Flowers: { m: 1.6, noise: 10 },
  Fruit: { m: 0.2, noise: 0 },
  Ball: { m: 0.2, noise: 0 },
  'Toy brick': { m: 0.1, noise: 0 },
  Book: { m: 0.6, noise: 8 },
  Snowball: { m: 0.25, frail: true, noise: 0 },
  Books: { m: 1.4, noise: 8 },
  Package: { m: 0.5, noise: 6 },
  Pot: { m: 1.6, noise: 18 },
  Lamp: { m: 1.8, frail: true, noise: 16 },
  Monitor: { m: 4, frail: true, noise: 18 },
  Chair: { m: 5, noise: 14 },
  'Office chair': { m: 9, noise: 14 },
  'House plant': { m: 7, frail: true, noise: 16, whole: true },
  'Floor lamp': { m: 4, frail: true, noise: 16, whole: true },
  'Water cooler': { m: 9, noise: 16, whole: true },
  'Litter bin': { m: 8, noise: 22, whole: true },
  'Patio chair': { m: 4, noise: 16, whole: true },
  'Sandwich board': { m: 5, noise: 16, whole: true },
  Mannequin: { m: 7, noise: 14, whole: true },
  Easel: { m: 4, noise: 14, whole: true },
};
export const REACH = 2.7,
  GRAVITY = 15.5; // metres from the eyes; the same pull as in physics.js
const between = (v, a, b) => v >= a && v <= b;
// Which kind of thing a single piece of furniture is, or null. e: {geo, mat, w, h, d, upright, low: height above the floor}.
export function kindOf(e, part = '') {
  const wide = Math.max(e.w, e.d),
    slim = Math.min(e.w, e.d);
  if (!e.upright || e.low < 0.3) return null;
  if (e.geo === 'bottle') return 'Bottle';
  if (e.geo === 'f_vase' && wide <= 0.34) return 'Vase';
  if (e.geo === 'f_bowl' && wide <= 0.34) return 'Bowl';
  if (e.geo === 'f_pot' && wide <= 0.32) return 'Potted plant';
  if (e.geo === 'cyl') {
    if (e.mat === 'ceramic') {
      if (between(e.h, 0.008, 0.03) && between(wide, 0.15, 0.34)) return 'Plate';
      if (between(e.h, 0.07, 0.2) && between(wide, 0.055, 0.12)) return 'Cup';
      if (between(e.h, 0.1, 0.3) && between(wide, 0.1, 0.18)) return 'Jar';
    }
    if (e.mat === 'chrome' && between(e.h, 0.07, 0.16) && between(wide, 0.05, 0.1) && e.h > wide) return 'Glass';
    if (
      (e.mat === 'chrome' || e.mat === 'metal') &&
      between(e.h, 0.1, 0.2) &&
      between(wide, 0.2, 0.34) &&
      /Kitchen/.test(part)
    )
      return 'Pot';
    if (e.mat === 'metal' && part === 'Flower stand' && wide < 0.3) return 'Flowers';
  }
  if (
    e.geo === 'ball' &&
    (e.mat === 'plain' || e.mat === 'ceramic') &&
    between(wide, 0.05, 0.24) &&
    Math.min(e.h, slim) > wide * 0.85
  )
    return part === 'Pool table' || part === 'Toys' ? 'Ball' : 'Fruit';
  if (e.geo === 'box' && part === 'Toys' && wide < 0.2) return 'Toy brick';
  return null;
}
// Sorts the pieces of one item of furniture into things that can be taken, each with what stands in or on it: [{name, list of indices}].
export function sort(L, part = '') {
  const used = new Set(),
    out = [];
  for (const i of L.map((e, i) => i).sort((a, b) => L[a].low - L[b].low)) {
    if (used.has(i)) continue;
    const e = L[i],
      name = kindOf(e, part);
    if (!name) continue;
    const list = [i];
    used.add(i);
    let top = e.low + e.h,
      r = Math.max(e.w, e.d) / 2;
    if (!['Fruit', 'Ball', 'Toy brick', 'Glass'].includes(name))
      for (let again = true; again;) {
        again = false;
        L.forEach((o, k) => {
          if (
            used.has(k) ||
            Math.max(o.w, o.h, o.d) > 0.75 ||
            o.low < e.low - 0.01 ||
            o.low > top + 0.04 ||
            Math.hypot(o.x - e.x, o.z - e.z) > r * 1.05
          )
            return;
          used.add(k);
          list.push(k);
          top = Math.max(top, o.low + o.h);
          again = true;
        });
      }
    out.push({ name, list });
  }
  return out;
}
// How far back the arm is after t seconds, and how fast the thing leaves it then. Heavy things do not fly far.
export const force = (t) => Math.min(1, 0.35 + Math.max(0, t - 0.12) * 1.1);
export const speed = (m, k) => Math.max(5, Math.min(20, 19 * Math.pow(0.5 / m, 0.24))) * (0.45 + 0.55 * k);
// What a thing of m kilograms does to somebody it hits at v m/s: 'out', 'stagger' or 'nothing'. Wardens wear helmets.
export function outcome(m, v, { head = false, warden = false } = {}) {
  const k = Math.min(m, 3) * v * (head ? 1.7 : 1);
  return k >= (warden ? 9 : 4.6) ? 'out' : k >= 1.2 ? 'stagger' : 'nothing';
}
// Where a throw goes: n points, dt seconds apart, from p with speed v, both [x, y, z].
export const arc = (p, v, n = 16, dt = 0.06) =>
  Array.from({ length: n }, (_, i) => {
    const t = (i + 1) * dt;
    return [p[0] + v[0] * t, p[1] + v[1] * t - (GRAVITY * t * t) / 2, p[2] + v[2] * t];
  });

export function bottleGeometry() {
  const P = [
    [0, -0.5],
    [0.46, -0.5],
    [0.5, -0.46],
    [0.5, 0.06],
    [0.44, 0.16],
    [0.22, 0.27],
    [0.19, 0.42],
    [0.24, 0.43],
    [0.24, 0.49],
    [0, 0.5],
  ].map((p) => new THREE.Vector2(...p));
  return new THREE.LatheGeometry(P, 14);
}
const GLASSY = [0x2f6b45, 0x6b4424, 0x3a6f86],
  TINS = [0xb8402c, 0x3a77b5, 0xe0a82c, 0xc4c8ca];
// Empties around the street: neatly beside the bin, because the residents have seen that humans do that. Where they stand depends on the place alone.
export function litter(E, ch) {
  ch.small = [];
  const put = (name, x, y, z, k) => {
    const e =
      name === 'Bottle'
        ? E.shape(ch, x, y + 0.13, z, 0.078, 0.26, 0.078, GLASSY[k % 3], 'bottle', 'ceramic')
        : E.shape(ch, x, y + 0.062, z, 0.068, 0.124, 0.068, TINS[k % 4], 'cyl', 'chrome');
    ch.small.push({ name, list: [e] });
  };
  for (const p of ch.parts.slice()) {
    const k = E.hash(Math.round(p.x * 10), Math.round(p.z * 10), 77) >>> 0,
      y = p.y - p.h / 2 + (p.name === 'Litter bin' ? -0.01 : 0),
      side = k % 2 ? 1 : -1;
    if (p.name === 'Litter bin') {
      put('Bottle', p.x + side * 0.46, y, p.z + 0.1, k >> 3);
      if (k % 3) put(k % 5 ? 'Can' : 'Bottle', p.x + side * 0.52, y, p.z - 0.1, k >> 5);
    } else if (p.name === 'Bench' && k % 3 === 0)
      put(k % 2 ? 'Can' : 'Bottle', p.x + side * 0.75, y, p.z + 0.62, k >> 4);
    else if (p.name === 'Picnic table') {
      put('Bottle', p.x + side * 0.4, p.y + 0.395, p.z + 0.1, k >> 3);
      put('Can', p.x - side * 0.5, p.y + 0.395, p.z - 0.12, k >> 4);
    }
  }
}

const V = () => new THREE.Vector3(),
  FLAT = new Set(['plane', 'tile', 'lightpool']),
  A = V(),
  B = V(),
  M = new THREE.Matrix4(),
  DOTS = 16;
const size = (e) => {
  const m = e.matrix.elements,
    l = (i) => Math.hypot(m[i], m[i + 1], m[i + 2]);
  return [l(0), l(4), l(8)];
};
export class Toss {
  constructor(E) {
    this.E = E;
    this.held = null;
    this.power = 0;
    this.pressing = false;
    this.out = [];
    this.down = [];
    this.lift = null;
    this.t = 0;
    this.aimed = null;
    this.hold = new THREE.Group();
    E.weapons.held.add(this.hold);
    const H = packHandGeometry(),
      std = (g, c) =>
        new THREE.Mesh(
          g,
          new THREE.MeshStandardMaterial(c ? { color: c, roughness: 0.87 } : { vertexColors: true, roughness: 0.58 }),
        );
    this.hands = [1, -1].map((k) => {
      const g = new THREE.Group();
      g.add(std(H.skin), std(H.cuff, 0xdfe3e1), std(H.sleeve, 0x27343c));
      g.scale.x = k;
      for (const m of g.children) m.material.side = THREE.DoubleSide;
      this.hold.add(g);
      return g;
    });
    this.hold.visible = false;
    this.dots = new THREE.InstancedMesh(
      E.geo.ball,
      new THREE.MeshBasicMaterial({ color: 0xfff3d0, transparent: true, opacity: 0.75, depthWrite: false }),
      DOTS,
    );
    this.dots.frustumCulled = false;
    this.dots.visible = false;
    E.scene.add(this.dots);
  }
  // ---------- What is in reach ----------
  // The things of a part, worked out once.
  things(p) {
    if (p.small) return p.small;
    const K = KINDS[p.name];
    if (K?.whole) return (p.small = [{ name: p.name, part: p, list: p.entries }]);
    if (p.kind !== 'furniture' && p.name !== 'Patio table') return (p.small = []);
    const taken = new Set((p.loose || []).flatMap((l) => l.list)),
      L = p.entries.filter((e) => !taken.has(e)),
      floor = p.y - p.h / 2,
      S = L.map((e) => {
        const m = e.matrix.elements,
          [w, h, d] = size(e);
        return {
          geo: e.batch.geometry,
          mat: e.batch.mat,
          w,
          h,
          d,
          x: m[12],
          z: m[14],
          low: m[13] - h / 2 - floor,
          upright: Math.abs(m[5]) > h * 0.97,
        };
      });
    return (p.small = [
      ...(p.loose || []).map((l) => ({ ...l, part: p })),
      ...sort(S, p.name).map((s) => ({ name: s.name, part: p, list: s.list.map((i) => L[i]) })),
    ]);
  }
  middle(s) {
    if (s.at) return s;
    const b = this.bounds(s.list);
    s.at = b.getCenter(V());
    s.size = b.getSize(V());
    s.r = s.size.length() / 2;
    return s;
  }
  bounds(list) {
    const b = new THREE.Box3();
    for (const e of list) {
      if (FLAT.has(e.batch.geometry) || e.batch.mat === 'lightpool') continue;
      const t = e.batch.geometry === 'pane' ? 0 : 0.5;
      for (let i = 0; i < 8; i++)
        b.expandByPoint(A.set(i & 1 ? 0.5 : -0.5, i & 2 ? 0.5 : -0.5, i & 4 ? t : -t).applyMatrix4(e.matrix));
    }
    return b;
  }
  // The thing in the middle of the view, or null: {s: from the furniture} or {d: lying about}.
  look() {
    const E = this.E,
      o = E.camera.position,
      dir = E.camera.getWorldDirection(V());
    let best = null,
      score = 1;
    const offer = (at, r, q) => {
      A.copy(at).sub(o);
      const l = A.length();
      if (l > REACH + Math.min(0.5, r * 0.5) || l < 0.2) return;
      const k = A.dot(dir);
      if (k <= 0) return;
      const off = Math.sqrt(Math.max(0, l * l - k * k)) - Math.min(r * 0.6, 0.45),
        limit = 0.07 + l * 0.045;
      if (off > limit) return;
      const v = (Math.max(0, off) / limit) * 0.7 + l * 0.08 + (q.d ? -0.05 : 0);
      if (v >= score) return;
      const c = E.weapons.cast(
        o,
        A.clone().divideScalar(l),
        l - 0.05,
        (b) => !b.p || ['furniture', 'prop'].includes(b.p.kind),
      );
      if (c && !c.ground) return;
      score = v;
      best = { ...q, at: at.clone(), r };
    };
    for (const ch of E.localChunks(E.player.x, E.player.z, 1)) {
      for (const s of ch.small || [])
        if (!s.gone) {
          this.middle(s);
          offer(s.at, s.r, { s });
        }
      for (const c of [ch, ...(ch.sub || [])])
        for (const p of c.parts || [])
          if (
            (p.kind === 'furniture' || p.kind === 'prop') &&
            E.activePart(p) &&
            Math.abs(p.x - o.x) < p.w / 2 + REACH &&
            Math.abs(p.z - o.z) < p.d / 2 + REACH &&
            Math.abs(p.y - o.y) < p.h / 2 + REACH
          )
            for (const s of this.things(p))
              if (!s.gone && !this.taken(s)) {
                this.middle(s);
                offer(s.at, s.r, { s });
              }
    }
    for (const d of E.physics.pieces)
      if (d.thing && !d.gone && !d.thing.K.heavy && this.slow(d)) offer(d.p, d.thing.r, { d });
    return best;
  }
  slow(d) {
    if (!d.body) return d.v.length() < 1.5;
    const v = d.body.linvel();
    return Math.hypot(v.x, v.y, v.z) < 1.5;
  }
  // Nobody pulls a chair from under somebody.
  seat(s) {
    return s.part && /hair/.test(s.name)
      ? this.spots(s).filter((q) => Math.hypot(q.x - s.at.x, q.z - s.at.z) < 0.55)
      : [];
  }
  spots(s) {
    const p = s.part,
      out = [];
    for (const c of [p.ch, ...(p.ch.sub || [])])
      for (const q of c.spots || []) if (q.p === p || (q.p === undefined && Math.abs(q.x - p.x) < 2)) out.push(q);
    return out;
  }
  taken(s) {
    this.middle(s);
    return this.seat(s).some((q) => q.used);
  }
  free() {
    const E = this.E;
    return (
      !E.getVehicle() &&
      !E.rides.on &&
      !E.bikes.on &&
      !E.hide.on &&
      !E.climb.on &&
      !E.flight?.on &&
      !E.giant?.on &&
      !E.command?.on
    );
  }
  near() {
    return (this.seen = this.held || !this.free() ? null : this.look());
  }
  hint(q) {
    return 'E · Pick up ' + (q.s ? q.s.name : q.d.thing.name).toLowerCase();
  }
  // ---------- Taking ----------
  // Makes one solid thing of the entries. It uses the city's own materials, so no shader has to be compiled for it.
  build(s) {
    const E = this.E,
      g = new THREE.Group(),
      c = this.middle(s).at,
      b = this.bounds(s.list).getSize(V()),
      K =
        KINDS[s.name] ||
        (HEAVY[s.name] && { m: HEAVY[s.name], noise: 24, heavy: true }) ||
        (STREET[s.name] && { m: STREET[s.name].m, noise: 26, heavy: true }) ||
        KINDS.Package;
    for (const e of s.list) {
      if (FLAT.has(e.batch.geometry) || e.batch.mat === 'lightpool' || e.broken || e.off) continue;
      const m = new THREE.InstancedMesh(E.geo[e.batch.geometry], E.mats[e.batch.mat], 1);
      m.setMatrixAt(0, M.makeTranslation(-c.x, -c.y, -c.z).multiply(e.matrix));
      m.setColorAt(0, e.color);
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      g.add(m);
    }
    const main = s.list.find((e) => ['ceramic', 'glass', 'film'].includes(e.batch.mat)) || s.list[0];
    return {
      name: s.name,
      K,
      g,
      size: b,
      r: b.length() / 2,
      color: main.color.getHex(),
      drop() {
        g.parent?.remove(g);
        for (const m of g.children) m.dispose();
      },
    };
  }
  pick(q) {
    const E = this.E;
    let T;
    if (q.d) {
      T = q.d.thing;
      this.down = this.down.filter((o) => o.d !== q.d);
      E.physics.remove(q.d, true);
      T.g.parent?.remove(T.g);
    } else T = this.take(q.s);
    E.selectTool(1);
    this.held = T;
    this.power = 0;
    this.pressing = false;
    this.t = 0;
    this.at = { x: E.player.x, z: E.player.z };
    this.carry(T);
    E.sound('step');
    this.label('Throw');
    E.notify(
      T.name +
        ' · ' +
        (matchMedia('(pointer:coarse)').matches
          ? 'hold Throw to throw further'
          : 'hold the button to throw further, E puts it down'),
    );
    return true;
  }
  // Something that was made by hand, such as a snowball.
  give(T) {
    const E = this.E;
    T.K = KINDS[T.name];
    E.selectTool(1);
    this.held = T;
    this.power = 0;
    this.pressing = false;
    this.t = 0;
    this.at = { x: E.player.x, z: E.player.z };
    this.carry(T);
    E.sound('step');
    this.label('Throw');
  }
  // It is no longer part of the furniture or the street.
  take(s) {
    const E = this.E,
      T = this.build(s);
    s.gone = true;
    if (s.part && (s.whole || KINDS[s.name]?.whole)) {
      for (const q of this.spots(s)) q.used ||= this;
      E.claim(s.part, true);
      this.out.push(s);
    } else {
      for (const e of s.list) {
        e.off = true;
        e.taken = true;
        E.place(e);
      }
      for (const p of this.seat(s)) p.used = this;
      E.renderer.shadowMap.needsUpdate = true;
    }
    return T;
  }
  // ---------- Going over ----------
  // A whole piece as one thing, and the same only if it is light enough to go over by itself and nobody is using it.
  whole(p) {
    return (p.lump ||= { name: p.name, part: p, list: p.entries, whole: true });
  }
  heavy(p) {
    if (KINDS[p.name]?.whole || (!HEAVY[p.name] && !STREET[p.name]) || p.name === 'Street light' || p.alive === false)
      return null;
    const s = this.whole(p);
    return s.gone ? null : s;
  }
  mass(s) {
    return KINDS[s.name]?.m ?? HEAVY[s.name] ?? STREET[s.name]?.m ?? 1;
  }
  // Pushes s with j in the direction fx, fz at the height y (in the world). most: metres per second it leaves with at most. Returns true if it went.
  topple(s, fx, fz, j, y, lift = 0, most = 7) {
    const E = this.E;
    if (s.gone || (s.part && !E.activePart(s.part))) return false;
    this.middle(s);
    if (s.part && (this.taken(s) || (s.whole && this.spots(s).some((q) => q.used && q.used !== this)))) return false;
    const m = this.mass(s),
      h = s.size.y,
      b = Math.abs(fx) * s.size.x + Math.abs(fz) * s.size.z,
      at = y - (s.at.y - h / 2);
    if (!(j > 0) || !topples(h, b, m, j, at)) return false;
    // What stands on it falls by itself.
    if (s.whole)
      for (const q of this.things(s.part).slice(0, 6))
        if (!q.gone) {
          this.middle(q);
          this.topple(q, fx, fz, j * 0.1 + 2, q.at.y + q.r, 0.6);
        }
    const k = kick(h, b, m, j, at, most),
      T = this.take(s),
      r = () => Math.random() - 0.5;
    E.scene.add(T.g);
    for (const c of E.physics.solids?.keys() || [])
      if (c.p === s.part) {
        for (const q of E.physics.solids.get(c).cols) E.physics.world.removeCollider(q, true);
        E.physics.solids.delete(c);
        break;
      }
    const v = V().set(fx * k.v, lift, fz * k.v),
      d = E.physics.toss({
        thing: T,
        p: s.at.clone().add(A.set(0, 0.02, 0)),
        v,
        w: V().set(fz * k.w + r() * 0.6, r() * 1.2, -fx * k.w + r() * 0.6),
        q: new THREE.Quaternion(),
        thrown: false,
        hot: 0,
        last: v.clone(),
        hush: 0.1,
      });
    this.down.push({ s, d, t: 0 });
    if (this.down.length > 40) this.down.shift();
    E.sound('step', 0.6 * E.nearness(s.at.x, s.at.z), [s.at.x, s.at.z]);
    return true;
  }
  // Residents like things to stand where they stood: whoever is near puts it back up, one thing at a time.
  upright(dt) {
    const E = this.E,
      L = E.life,
      pl = E.player;
    for (const o of this.down) o.t += dt;
    this.down = this.down.filter((o) => !o.d.gone && o.s.gone);
    const j = this.lift;
    if (j) {
      const p = j.p;
      if (
        p.scene !== this ||
        p.dead ||
        p.state === 'down' ||
        p.fear > 0 ||
        !this.down.includes(j.o) ||
        (j.t += dt) > 25
      ) {
        this.letGo();
        return;
      }
      if (j.step === 'lift' && (j.left -= dt) < 0) {
        this.restore(j.o);
        this.letGo();
      }
      return;
    }
    if ((this.look2 = (this.look2 || 0) - dt) > 0 || E.cover.cover.exposed || E.atWar) return;
    this.look2 = 2;
    for (const o of this.down) {
      if (o.t < 18 || !o.d.rest || o.d.thing.K.m > 70 || Math.hypot(o.d.p.x - pl.x, o.d.p.z - pl.z) < 2.2) continue;
      const S = o.s,
        p = L.people
          .filter(
            (p) =>
              E.scenes.free(p) &&
              !p.kid &&
              !p.chat &&
              !p.guide &&
              Math.abs(p.y - (S.at.y - S.size.y / 2)) < 1.2 &&
              (p.room ? p.ch === S.part?.ch : !S.part || S.part.kind === 'prop') &&
              Math.hypot(p.x - S.at.x, p.z - S.at.z) < 16,
          )
          .sort((a, b) => Math.hypot(a.x - S.at.x, a.z - S.at.z) - Math.hypot(b.x - S.at.x, b.z - S.at.z))[0];
      if (!p) continue;
      E.scenes.take(p);
      Object.assign(p, { scene: this, caper: true });
      this.lift = { o, p, t: 0, step: 'go' };
      const l = Math.hypot(p.x - S.at.x, p.z - S.at.z) || 1,
        k = S.size.x / 2 + S.size.z / 2 + 0.35;
      L.go(p, S.at.x + ((p.x - S.at.x) / l) * k, S.at.z + ((p.z - S.at.z) / l) * k, 'think');
      return;
    }
  }
  // Life.think() asks.
  think(p) {
    const j = this.lift;
    if (!j || j.p !== p) {
      Object.assign(p, { scene: null, caper: false, state: 'think' });
      return;
    }
    const at = j.o.s.at;
    p.state = 'act';
    p.until = 1e9;
    p.act = j.o.s.at.y - p.y < 0.6 ? 'kneel' : 'stock';
    p.yaw = Math.atan2(at.x - p.x, at.z - p.z);
    if (j.step === 'go') {
      j.step = 'lift';
      j.left = 1.8;
      if (Math.hypot(at.x - p.x, at.z - p.z) > 3.5) this.letGo();
    }
  }
  letGo() {
    const j = this.lift;
    this.lift = null;
    if (j?.p.scene === this) {
      Object.assign(j.p, { scene: null, caper: false, act: 'idle' });
      if (j.p.state !== 'down') j.p.state = 'think';
    }
    if (j) j.o.t = 0;
  }
  // Where it was, as if nothing had happened.
  restore(o) {
    const E = this.E,
      s = o.s;
    this.down = this.down.filter((q) => q !== o);
    E.physics.remove(o.d);
    if (this.out.includes(s)) {
      this.out = this.out.filter((q) => q !== s);
      this.back(s);
    } else {
      s.gone = false;
      for (const e of s.list) {
        e.off = e.taken = false;
        E.place(e);
      }
      if (s.part) for (const p of this.seat(s)) if (p.used === this) p.used = null;
      E.renderer.shadowMap.needsUpdate = true;
    }
    E.sound('step', 0.7 * E.nearness(s.at.x, s.at.z), [s.at.x, s.at.z]);
  }
  interact() {
    if (this.held || !this.free()) return false;
    const q = this.look();
    return q ? this.pick(q) : false;
  }
  label(s) {
    const b = document.getElementById('touchAct');
    if (b) b.textContent = s;
  }
  // Small things sit in the right hand, big ones between both.
  carry(T) {
    const S = T.size,
      big = Math.max(S.x, S.y, S.z) > 0.42 || Math.max(S.x, S.z) > 0.3,
      k = big ? Math.min(1, 0.62 / Math.max(S.x, S.y * 0.7, S.z)) : 1,
      half = (Math.min(S.x, S.z) / 2) * k;
    T.g.scale.setScalar(k);
    T.g.quaternion.identity();
    T.g.rotation.y = big ? 0 : 0.4;
    T.g.position.set(0, 0, 0);
    this.hold.add(T.g);
    this.hold.visible = true;
    this.big = big;
    this.high = (S.y * k) / 2;
    this.hands.forEach((h, i) => {
      h.visible = big || !i;
      const s = i ? -1 : 1;
      if (big) {
        h.position.set(s * ((S.x * k) / 2 - 0.1), (S.y * k) / 2 - 0.12, 0.02);
        h.rotation.set(0, 0, s * 0.25);
      } else {
        h.position.set(half - 0.112, -Math.min(0.04, S.y * 0.2) - 0.02, 0);
        h.rotation.set(0, 0, 0.12);
      }
    });
    this.pose();
  }
  pose() {
    const k = this.pressing ? Math.max(0, force(this.power) - 0.35) / 0.65 : 0,
      calm = this.E.weapons.calm ? 0.4 : 1;
    if (this.big) this.hold.position.set(0, -0.24 - this.high + k * 0.12 * calm, -0.88 + k * 0.12 * calm);
    else this.hold.position.set(0.24 + k * 0.05 * calm, -0.23 + k * 0.11 * calm, -0.6 + k * 0.18 * calm);
    this.hold.rotation.set(k * 0.45 * calm, 0, -k * 0.12 * calm);
  }
  press() {
    if (this.held && !this.pressing && this.t > 0.15) {
      this.pressing = true;
      this.power = 0;
    }
  }
  // ---------- Letting go ----------
  // Where it starts and how fast, for a throw of strength k.
  launch(k) {
    const E = this.E,
      T = this.held,
      o = E.camera.position,
      d = E.camera.getWorldDirection(V()),
      side = V().set(-d.z, 0, d.x).normalize(),
      far = 0.45 + T.r * 0.6,
      c = E.weapons.cast(o, d, far + T.r),
      reach = c ? Math.max(0, c.t - T.r - 0.05) : far,
      p = o
        .clone()
        .addScaledVector(d, reach)
        .addScaledVector(side, this.big ? 0 : (0.14 * reach) / far);
    p.y -= 0.05;
    const v = d.clone().multiplyScalar(speed(T.K.m, k) * strong(E.vigor?.me.strength || 0));
    v.y += 1.1 + k * 0.7;
    const m = this.moving || { x: 0, z: 0 };
    v.x += m.x * 0.7;
    v.z += m.z * 0.7;
    return { p, v };
  }
  empty() {
    this.hold.visible = false;
    this.dots.visible = false;
    this.pressing = false;
    this.held = null;
    this.label('Punch');
  }
  loose(p, v, spin, thrown) {
    const E = this.E,
      T = this.held;
    this.empty();
    T.g.scale.setScalar(1);
    T.g.rotation.set(0, 0, 0);
    E.scene.add(T.g);
    const yaw = thrown ? E.player.yaw : 0;
    return E.physics.toss({
      thing: T,
      p,
      v,
      w: spin,
      q: new THREE.Quaternion().setFromAxisAngle(A.set(0, 1, 0), yaw),
      thrown,
      hot: thrown ? 4 : 0,
      last: v.clone(),
      hush: 0,
    });
  }
  throw() {
    const E = this.E,
      k = force(this.power),
      { p, v } = this.launch(k),
      light = Math.min(1, 0.8 / this.held.K.m),
      r = () => Math.random() - 0.5;
    const right = V().set(Math.cos(E.player.yaw), 0, -Math.sin(E.player.yaw)),
      spin = right.multiplyScalar(-(3 + 7 * light) * (0.4 + k)).add(A.set(r(), r(), r()).multiplyScalar(4 * light));
    this.loose(p, v, spin, true);
    this.thrown = true;
    E.weapons.swing = 1;
    E.weapons.side = 1;
    E.sound('whoosh');
    E.cover.event('throw', E.player.x, E.player.z);
  }
  // Sets it down where the player looks, or at their feet.
  putDown() {
    const T = this.held;
    if (!T) return false;
    const E = this.E,
      o = E.camera.position,
      d = E.camera.getWorldDirection(V()),
      c = E.weapons.cast(o, d, 2.2),
      f = Math.min(1, T.size.y / 2 + 0.02),
      pl = E.player;
    let p;
    if (c && d.y < -0.1 && (c.ground || (c.box && c.point.y > c.box.maxY - 0.06))) p = c.point.clone();
    else {
      const l = c ? Math.max(0.1, Math.min(0.8, c.t - T.r)) : 0.8;
      p = V().set(pl.x - Math.sin(pl.yaw) * l, 0, pl.z - Math.cos(pl.yaw) * l);
      p.y = E.floorAt(p.x, p.z, pl.y + 0.3, pl.y + 0.3);
    }
    p.y += f;
    this.loose(p, V(), V(), false);
    E.sound('step');
    return true;
  }
  // It is simply gone: the player was taken somewhere else.
  lose() {
    if (this.held) {
      this.held.drop();
      this.empty();
    }
  }
  // ---------- In the air ----------
  flight(d, dt) {
    const E = this.E,
      T = d.thing,
      v = d.body ? A.copy(d.body.linvel()) : A.copy(d.v),
      l = v.length();
    d.hush = Math.max(0, (d.hush || 0) - dt);
    if (d.ghost > 0 && (d.ghost -= dt) <= 0 && d.body) d.body.collider(0).setSensor(false);
    // A sudden change of speed is a knock.
    const jolt = B.copy(v).sub(d.last).length();
    d.last.copy(v);
    if (!(d.ghost > 0) && jolt > 1.6 + GRAVITY * dt && this.knock(d, jolt)) return;
    if (!d.thrown || (d.hot -= dt) <= 0 || l < 3) return;
    const dir = v.clone().divideScalar(l),
      reach = l * Math.max(dt, 0.017) * 1.4 + Math.min(0.3, T.r),
      W = E.weapons,
      o = W.o.copy(d.p);
    W.d.copy(dir);
    let hit = null;
    for (const p of E.life.people) {
      if (p.state === 'down' || p.soldier || p.kid || p.dead || d.struck === p) continue;
      const t = E.rayAABB(E.bodyBox(p), o, dir, reach);
      if (t !== null && (!hit || t < hit.t)) hit = { t, p };
    }
    if (hit) {
      this.strike(d, hit.p, l, o.y + dir.y * hit.t, dir);
      return;
    }
    if (T.K.m * l >= 3.5) {
      const car = E.bodywork.first(o, dir, reach, E.rides.car);
      if (car && d.car !== car.c) {
        d.car = car.c;
        if (car.kind === 'glass') E.bodywork.mark(car, dir);
        else E.sound('clank', E.nearness(d.p.x, d.p.z), [d.p.x, d.p.z]);
        if (E.life.bail(car.c)) E.notify('The driver is making a run for it');
        E.cover.event('throw', d.p.x, d.p.z);
      }
      const { panes } = W.trace(o, dir, reach);
      if (panes.length) {
        W.o.copy(d.p);
        W.d.copy(dir);
        W.shatter(panes);
        E.life.rouse(d.p.x, d.p.z, 24);
        if (panes.some((q) => q.e.p.window) && d.body) {
          d.ghost = Math.min(0.3, 1.1 / l);
          d.body.collider(0).setSensor(true);
          d.body.setLinvel({ x: v.x * 0.75, y: v.y * 0.75, z: v.z * 0.75 }, true);
          d.last.multiplyScalar(0.75);
        }
      }
    }
    // Without the engine nothing else stops it at a wall.
    if (!d.body) {
      const c = W.cast(o, dir, reach);
      if (c && !c.ground) {
        d.v.multiplyScalar(-0.25);
        d.last.copy(d.v);
        this.knock(d, l);
      }
    }
  }
  // Returns true if it broke.
  knock(d, j) {
    const E = this.E,
      T = d.thing,
      K = T.K,
      near = E.nearness(d.p.x, d.p.z);
    if (K.frail && j > (d.thrown ? 3 : 5.5)) {
      this.smash(d);
      return true;
    }
    if (d.hush > 0) return false;
    d.hush = 0.14;
    const loud = Math.min(1, j / 9);
    E.sound(['Can', 'Pot', 'Litter bin', 'Patio chair'].includes(T.name) ? 'clank' : 'punch', loud * 0.55 * near);
    if (d.thrown && K.noise && !d.heard && j > 3) {
      d.heard = true;
      E.life.rouse(d.p.x, d.p.z, K.noise);
    }
    return false;
  }
  smash(d) {
    const E = this.E,
      T = d.thing,
      S = T.size,
      at = d.p.clone(),
      v = d.last.clone(),
      dir = v.lengthSq() > 0.1 ? v.normalize() : V().set(0, -1, 0),
      q = d.q,
      turn = V().set(0, Math.PI / 2, 0);
    if (T.name === 'Snowball') {
      for (let i = 0; i < 4; i++) E.puff(at.x, at.y, at.z, 0.16 + i * 0.05, 2);
      E.sound('step', E.nearness(at.x, at.z), [at.x, at.z]);
      E.physics.remove(d);
      return;
    }
    for (const a of [0, 1]) {
      const m = new THREE.Matrix4().compose(
        at,
        q.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, a * turn.y, 0))),
        new THREE.Vector3(Math.max(0.12, Math.min(0.6, S.x)), Math.max(0.12, Math.min(0.8, S.y)), 0.02),
      );
      E.weapons.shards.burst({ matrix: m, batch: { geometry: 'box' } }, at, dir, T.color);
    }
    E.sound('glass', E.nearness(at.x, at.z), [at.x, at.z]);
    E.puff(at.x, at.y, at.z, 0.2 + T.r * 0.5, 2);
    if (T.K.noise) E.life.rouse(at.x, at.z, T.K.noise);
    E.physics.remove(d);
  }
  strike(d, p, l, y, dir) {
    const E = this.E,
      T = d.thing,
      pl = E.player,
      how = outcome(T.K.m, l, { head: y > p.y + 1.45 * p.scale, warden: !!p.warden });
    d.struck = p;
    E.sound('punch', E.nearness(p.x, p.z), [p.x, p.z]);
    if (how === 'out' && E.life.down(p, p.x - dir.x, p.z - dir.z, 1 + Math.min(1.5, T.K.m * 0.2))) {
      E.notify(p.name + ' is out cold');
      E.cover.event('attack', p.x, p.z);
    } else if (how !== 'nothing') {
      if (p.warden) p.stun = 1.1;
      else if (!p.mayor && !p.still) E.life.flee(p, pl.x, pl.z);
      E.cover.event('throw', p.x, p.z);
    }
    if (how !== 'nothing' && p.who && how !== 'out') E.town.annoyed(p, 'throw');
    if (how !== 'nothing') {
      const n = E.life.scare(p.x, p.z, 8);
      if (n || p.warden) E.pursuit.provoke();
    }
    const v = dir.clone().multiplyScalar(-l * 0.18);
    v.y += 0.8;
    if (T.K.frail && l > 5) {
      d.last.copy(dir);
      this.smash(d);
      return;
    }
    if (d.body) d.body.setLinvel(v, true);
    else d.v.copy(v);
    d.last.copy(v);
  }
  // ---------- Frame ----------
  // firing: whether the button is held down.
  update(dt, firing, moving) {
    const E = this.E,
      pl = E.player;
    this.moving = moving;
    for (const d of E.physics.pieces.slice()) if (d.thing && !d.gone && !d.rest) this.flight(d, dt);
    this.upright(dt);
    E.scars.barge(dt, this.free() && !this.held ? moving.x : 0, this.free() && !this.held ? moving.z : 0);
    // Bins and chairs are back once nobody has been near for a while.
    if ((this.tidy = (this.tidy || 0) - dt) < 0) {
      this.tidy = 3;
      this.out = this.out.filter((s) => {
        const p = s.part;
        if (Math.hypot(p.x - pl.x, p.z - pl.z) < 75) return true;
        this.back(s);
        return false;
      });
    }
    const T = this.held;
    if (!T) return;
    this.t += dt;
    if (Math.hypot(pl.x - this.at.x, pl.z - this.at.z) > 6) {
      this.lose();
      return;
    }
    this.at.x = pl.x;
    this.at.z = pl.z;
    if (!this.free()) {
      if (E.flight?.on || E.giant?.on) this.lose();
      else this.putDown();
      return;
    }
    if (this.pressing) {
      this.power += dt;
      if (!firing) {
        this.throw();
        return;
      }
    }
    this.pose();
    const show = this.pressing && this.power > 0.16;
    this.dots.visible = show;
    if (show) {
      const { p, v } = this.launch(force(this.power)),
        L = arc(p.toArray(), v.toArray(), DOTS);
      let end = false;
      L.forEach((q, i) => {
        if (!end && i) {
          const a = L[i - 1];
          B.set(q[0] - a[0], q[1] - a[1], q[2] - a[2]);
          const l = B.length();
          end = !!E.weapons.cast(A.set(...a).clone(), B.clone().divideScalar(l), l);
        }
        const s = end ? 0 : 0.035 + 0.0022 * i;
        this.dots.setMatrixAt(i, M.makeScale(s, s, s).setPosition(...q));
      });
      this.dots.instanceMatrix.needsUpdate = true;
    }
  }
  // The block may have been built anew since: then another part has its name.
  back(s) {
    const E = this.E,
      p = s.part,
      now = E.chunkAt(p.x, p.z)?.parts.find((q) => q.id === p.id);
    s.gone = false;
    for (const q of this.spots(s)) if (q.used === this) q.used = null;
    E.claim(p, false);
    if (now && now !== p) {
      E.claim(now, false);
      for (const q of now.small || []) q.gone = false;
      if (now.lump) now.lump.gone = false;
    }
  }
  clear() {
    this.letGo();
    this.down = [];
    this.lose();
    for (const s of this.out) this.back(s);
    this.out = [];
  }
}
