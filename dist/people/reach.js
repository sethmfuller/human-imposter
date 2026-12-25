// Hands that touch things: door handles, railings, tables, cups, handlebars. What the arm does with it is in resident.js (bendTo).
// clasp(), along(), sip() and tableOf() are pure and tested in tests/. Hands finds what is there to be touched, through E, the engine helpers from game.js.
import { SEATED } from './poses.js';
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)),
  ease = (k, dt) => 1 - Math.exp(-k * dt);
// How firmly a hand is where it wants to be: reaching out, holding, letting go. t: seconds since it began, long: how long altogether.
export const clasp = (t, long) => {
  const u = clamp(t / 0.22, 0, 1) * clamp((long - t) / 0.28, 0, 1);
  return u * u * (3 - 2 * u);
};
// The place on top of a railing nearest to a point; b is its box. d: how far away it is on the ground.
export const along = (b, x, z) => {
  const flat = b.maxX - b.minX > b.maxZ - b.minZ,
    q = flat
      ? { x: clamp(x, b.minX, b.maxX), z: (b.minZ + b.maxZ) / 2 }
      : { x: (b.minX + b.maxX) / 2, z: clamp(z, b.minZ, b.maxZ) };
  q.y = b.maxY;
  q.d = Math.hypot(q.x - x, q.z - z);
  return q;
};
// How near the hand is to the mouth while eating and drinking, 0 to 1: the same rhythm as in poses.js.
export const sip = (act, t) => {
  const k =
      act === 'drink'
        ? Math.max(0, Math.sin(t * 0.75) - 0.35) * 1.5
        : act === 'drinkup'
          ? Math.max(0, Math.sin(t * 0.7))
          : act === 'eat'
            ? Math.max(0, Math.sin(t * 1.15))
            : act === 'eatStand'
              ? Math.max(0, Math.sin(t * 1.1))
              : 0,
    u = clamp((k - 0.35) / 0.5, 0, 1);
  return u * u * (3 - 2 * u);
};
// A table is as much higher than its chairs as people are used to.
const AT = new Set(['eat', 'drink', 'type', 'type2', 'write', 'meet']);
export const tableOf = (act, seat) => (AT.has(act) && seat > 0.3 ? seat + 0.3 : 0);
const RAIL = /railing|guard rail|handrail|balustrade/i,
  CLOSE = 20;
export class Hands {
  constructor(E) {
    this.E = E;
    this.rails = new WeakMap();
    this.sides = ['_l', '_r'];
    this.up = {};
  }
  // Somebody opens a door, presses a button, takes something: one hand goes there and comes back.
  touch(p, x, y, z, long = 0.9, follow = null) {
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      left = (x - p.x) * c - (z - p.z) * s > 0;
    p.grab = { x, y, z, t: 0, long, side: left && !p.bag ? 0 : 1, follow };
  }
  // Where the handle of a door is, on the side of somebody.
  handle(o, p) {
    let best = null,
      d = 1e9;
    for (const l of o.leaves)
      if (l.grip) {
        const m = l.e.matrix.elements,
          e = Math.hypot(m[12] - p.x, m[14] - p.z);
        if (e < d) {
          d = e;
          best = m;
        }
      }
    return best && { x: best[12], y: best[13], z: best[14], d };
  }
  door(o, p) {
    if (o.slide || o.shutter || !p || p.six || p.load || p.hold || p.grab || p.soldier) return;
    const h = this.handle(o, p);
    if (h && h.d < 1.9) this.touch(p, h.x, h.y, h.z, 1.15, () => this.handle(o, p));
  }
  railsOf(ch) {
    let l = this.rails.get(ch);
    if (!l || l.n !== ch.parts.length) {
      l = ch.parts.filter((p) => RAIL.test(p.name) && p.collider);
      l.n = ch.parts.length;
      this.rails.set(ch, l);
    }
    return l;
  }
  // What both hands of somebody touch now: a list for left and right of [x,y,z,how firmly,how far the fingers are closed], or nothing.
  of(p, t, dt, d, moving) {
    const E = this.E,
      H = (p.touching ||= [0, 1].map(() => ({ k: 0, x: 0, y: 0, z: 0, curl: 0, to: 0 })));
    if (d > CLOSE || p.state === 'down' || p.six || p.soldier || p.mayor) {
      H[0].k = H[1].k = 0;
      p.grab = null;
      return null;
    }
    for (const h of H) {
      h.to = 0;
      h.mouth = false;
      h.level = 0;
    }
    const set = (i, x, y, z, k, curl = 0.9) => Object.assign(H[i], { x, y, z, to: k, curl });
    const c = Math.cos(p.yaw),
      s = Math.sin(p.yaw),
      seat = p.spot?.h || 0;
    if (p.pram && moving) {
      for (const i of [0, 1]) set(i, ...E.children.handle(p, i), 1, 1);
    }
    const bars = (p.bike || p === E.bikes.rider) && E.bikes.gripsOf(p);
    if (bars) {
      for (const i of [0, 1]) set(i, ...bars[i], 1, 1);
      H[0].k = H[1].k = 1;
    } else if ((p.state === 'act' && SEATED.has(p.act)) || p.act === 'drinkup' || p.act === 'eatStand') {
      const y = tableOf(p.act, seat),
        k = p.talk > 0 && !SEATED.has(p.act) ? 0 : sip(p.act, t + p.seed);
      if (y) for (const i of [0, 1]) H[i].level = p.y + y;
      if (k > 0.01) {
        H[1].mouth = true;
        H[1].to = k;
        H[1].curl = 1;
      }
    }
    // A railing beside them: the hand slides along, whether they walk or stand.
    else if (
      p.ch &&
      !p.load &&
      !p.hold &&
      !p.tow &&
      !p.jog &&
      !(p.fear > 0) &&
      p.state !== 'hunt' &&
      !p.bike &&
      (moving || p.act === 'idle' || p.act === 'look')
    ) {
      for (const i of [0, 1]) {
        if (i ? p.act !== 'idle' && !moving : p.bag && moving) continue;
        const k = i ? -1 : 1,
          x = p.x + c * k * 0.42 + s * 0.3,
          z = p.z - s * k * 0.42 + c * 0.3;
        let best = null;
        for (const r of this.railsOf(p.ch)) {
          if (!r.alive) continue;
          const b = r.collider,
            q = along(b, x, z);
          if (q.d < 0.42 && q.y > p.y + 0.6 && q.y < p.y + 1.25 && (!best || q.d < best.d)) best = q;
        }
        if (best) {
          set(i, best.x, best.y + 0.02, best.z, 1, 0.5);
          break;
        }
      }
    }
    // What the player's body holds by itself (vault.js, nerves.js): the edge of a wall, their knees.
    if (p.grips) for (const i of [0, 1]) if (p.grips[i]) set(i, ...p.grips[i]);
    const g = p.grab;
    if (g) {
      g.t += dt;
      if (g.t > g.long) p.grab = null;
      else {
        const q = g.follow?.() || g,
          k = clasp(g.t, g.long);
        if (Math.hypot(q.x - p.x, q.z - p.z) < 1.3) set(g.side, q.x, q.y, q.z, k);
      }
    }
    let any = false;
    for (const h of H) {
      h.k += (h.to - h.k) * ease(h.mouth ? 30 : 10, dt);
      if (h.k < 0.01 && !h.to) h.k = 0;
      any ||= h.k > 0 || h.level > 0;
    }
    return any ? H : null;
  }
}
