// Children out and about: hand in hand with a grown-up, in a pram, or playing tag in a park.
// flight(), pursue(), caught() and beside() are pure and tested in tests/. Children moves them, through E, the engine helpers from game.js.
import { isFree, buildNav } from './nav.js';
import { turning } from './bearing.js';
const TAU = Math.PI * 2,
  rnd = (a, b) => a + Math.random() * (b - a),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const CATCH = 0.75,
  FIELD = 8; // metres: near enough to be tagged, and how far they stray from the middle of the game
export const RUN = { it: 2.9, others: 2.65, near: 5.5 };
// Where whoever is not "it" runs: away from "it", round the edge of the field, and not at all while "it" is far off. [x, z] or null.
export function flight(me, it, mid, wave = 0) {
  const dx = me.x - it.x,
    dz = me.z - it.z,
    d = Math.hypot(dx, dz) || 0.01,
    ex = mid.x - me.x,
    ez = mid.z - me.z,
    e = Math.hypot(ex, ez);
  if (d > RUN.near && e < FIELD) return null;
  const u = dx / d,
    w = dz / d,
    k = clamp((e - FIELD * 0.45) / (FIELD * 0.55)) * 1.7,
    s = Math.sin(wave) * 0.5;
  return norm(u - w * s + (ex / (e || 1)) * k, w + u * s + (ez / (e || 1)) * k);
}
const norm = (x, z) => {
  const l = Math.hypot(x, z) || 1;
  return [x / l, z / l];
};
// Whom "it" goes for: the nearest, but not the one who has just passed it on.
export function pursue(it, all, last = null) {
  let best = null,
    d = 1e9;
  for (const q of all) {
    if (q === it || (q === last && all.length > 2)) continue;
    const l = Math.hypot(q.x - it.x, q.z - it.z);
    if (l < d) {
      d = l;
      best = q;
    }
  }
  return best;
}
export const caught = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < CATCH;
// Where a child walks beside a grown-up. side: 1 on their left.
export const beside = (p, side = 1, far = 0.5) => [
  p.x + Math.cos(p.yaw) * side * far,
  p.z - Math.sin(p.yaw) * side * far,
];
const CRIES = ['You are it!', 'Got you!', 'Not fair, my antenna was on base!', 'Cannot catch me!', 'I was resting!'];
export class Children {
  constructor(E) {
    this.E = E;
    this.pairs = [];
    this.game = null;
    this.rest = 12;
    this.calm = /dev/.test(globalThis.location?.hash || '');
  }
  reset() {
    for (const q of this.pairs.slice()) this.part(q);
    this.stop();
  }
  // ---------- Out with a grown-up ----------
  // A new passer-by: perhaps they have a child of theirs along, or a pram.
  bring(p) {
    if (p.kid || p.six || p.dog || p.jog || p.warden || p.kit || p.bike || p.pram) return null;
    const E = this.E,
      L = E.life,
      T = E.town,
      w = p.who;
    if (w) {
      const Q = T.census.of(w.home?.ix ?? 0, w.home?.iz ?? 0),
        k = (w.kin || [])
          .map((id) => Q.at.get(id))
          .find((q) => q?.kind === 'child' && T.free(q) && ['home', 'out'].includes(T.plan(q).what));
      if (k && Math.random() < 0.75) return this.join(p, T.body(k));
      if (!p.old && w.seed % 11 === 0) this.pram(p);
      return null;
    }
    if (!p.old && Math.random() < 0.05) return this.pram(p);
    return Math.random() < 0.12 ? this.join(p, L.person({ kid: true })) : null;
  }
  pram(p) {
    p.pram = { x: p.x, z: p.z, yaw: p.yaw, c: [0x2d4a6a, 0x6b2f3a, 0x3c5a44, 0x4a4350][Math.floor(p.seed * 9) % 4] };
    p.bag = null;
    p.speed = Math.min(p.speed, 1.2);
    return p.pram;
  }
  join(p, kid) {
    const side = p.bag === 'tote' ? -1 : 1;
    p.speed = Math.min(p.speed, 1.15);
    if (side > 0 && p.bag !== 'back') p.bag = null;
    const [x, z] = beside(p, side);
    Object.assign(kid, {
      x,
      z,
      y: p.y,
      yaw: p.yaw,
      ch: p.ch,
      room: p.room,
      state: 'beam',
      act: 'idle',
      guide: p,
      path: null,
      dist: p.dist,
      bag: null,
    });
    const q = { p, kid, side };
    p.child = kid;
    this.pairs.push(q);
    return kid;
  }
  part(q) {
    const i = this.pairs.indexOf(q);
    if (i >= 0) this.pairs.splice(i, 1);
    q.p.child = null;
    q.kid.guide = null;
    if (q.kid.state === 'beam') Object.assign(q.kid, { state: 'think', act: 'idle' });
  }
  // Where their hands meet.
  hand(q, kid) {
    const a = q.p,
      b = q.kid,
      k = 0.5;
    return { x: a.x + (b.x - a.x) * k, y: b.y + Math.min(0.8, 0.98 * b.scale + 0.08), z: a.z + (b.z - a.z) * k };
  }
  lead(q, dt) {
    const E = this.E,
      L = E.life,
      { p, kid } = q;
    if (kid.dead || p.child !== kid) {
      this.part(q);
      return;
    }
    if (p.dead || p.state === 'down') {
      const seen = L.inView(kid) && kid.dist < 50;
      this.part(q);
      if (!seen) L.remove(kid);
      return;
    }
    if (kid.state !== 'beam') {
      this.part(q);
      return;
    }
    kid.ch = p.ch;
    kid.room = p.room;
    kid.dist = p.dist;
    const go = p.state === 'walk' || p.state === 'crossing',
      sit = !!p.spot?.h && p.state === 'act',
      [x, z] = beside(p, q.side, sit ? 0.62 : 0.5),
      d = Math.hypot(x - kid.x, z - kid.z);
    if (d > 2.4 || kid.room !== q.room) {
      kid.x = x;
      kid.z = z;
      kid.y = p.y;
      kid.yaw = p.yaw;
      kid.v = 0;
      q.room = kid.room;
      return;
    }
    const f = Math.min(1, dt * 7),
      ox = kid.x,
      oz = kid.z;
    kid.x += (x - kid.x) * f;
    kid.z += (z - kid.z) * f;
    kid.y += ((sit ? L.groundAt(kid) : p.y) - kid.y) * Math.min(1, dt * 12);
    kid.v = dt > 0 ? Math.hypot(kid.x - ox, kid.z - oz) / dt : 0;
    kid.ph += (kid.v * dt * TAU) / (1.42 * kid.scale);
    kid.speed = Math.max(1.1, kid.v);
    kid.fear = p.fear > 0 ? 0.2 : 0;
    if (go) kid.yaw = turning(kid.yaw, p.yaw, dt, 7, 6);
    else {
      kid.act = p.talk > 0 || p.spot?.staff ? 'look' : 'idle';
    }
    if (kid.v > 0.3) {
      for (const a of [p, kid])
        if (!a.grab && !(p.fear > 0))
          a.grab = {
            ...this.hand(q),
            t: 0.3,
            long: 1e9,
            side: (a === p ? q.side : -q.side) > 0 ? 0 : 1,
            follow: () => this.hand(q),
            pair: q,
          };
    } else for (const a of [p, kid]) if (a.grab?.pair === q) a.grab.long = Math.min(a.grab.long, a.grab.t + 0.3);
  }
  // ---------- Tag ----------
  // A lawn in a park near the player, out of sight or far enough away that nobody sees them appear.
  field() {
    const E = this.E,
      L = E.life,
      pl = E.player;
    for (const ch of [...E.chunks.values()].sort(() => Math.random() - 0.5)) {
      if (!ch.detail || !ch.l.park || ch.l.estate || ch.l.valley || ch.l.hill || ch.l.civic) continue;
      const n = (ch.nav ||= buildNav(ch, null, E.activePart));
      for (let i = 0; i < 24; i++) {
        const x = ch.l.x + rnd(-12, 12),
          z = ch.l.z + rnd(-12, 12),
          d = Math.hypot(x - pl.x, z - pl.z);
        if (d < 16 || d > 60) continue;
        let ok = 0;
        for (let k = 0; k < 16; k++)
          if (isFree(n, x + Math.cos(k * 2.4) * (1 + k * 0.4), z + Math.sin(k * 2.4) * (1 + k * 0.4))) ok++;
        if (ok >= 14) return { ch, n, x, z };
      }
    }
    return null;
  }
  start(g = this.field(), n = 3 + Math.floor(Math.random() * 3)) {
    if (!g || this.game) return null;
    const E = this.E,
      L = E.life,
      T = E.town,
      Q = T?.of(g.ch),
      pool = (Q?.people || [])
        .filter((w) => w.kind === 'child' && T.free(w) && ['home', 'out'].includes(T.plan(w).what))
        .sort(() => Math.random() - 0.5),
      kids = [];
    for (let i = 0; i < n; i++) {
      const p = pool[i] ? T.body(pool[i]) : L.person({ kid: true }),
        a = (i / n) * TAU,
        [x, z] = this.clear(g, g.x + Math.cos(a) * 2.5, g.z + Math.sin(a) * 2.5);
      Object.assign(p, {
        x,
        z,
        ch: g.ch,
        room: null,
        yaw: a,
        state: 'beam',
        act: 'idle',
        game: g,
        jog: true,
        bag: null,
        dist: Math.hypot(x - E.player.x, z - E.player.z),
      });
      p.y = L.groundAt(p);
      kids.push(p);
    }
    return (this.game = Object.assign(g, { kids, it: kids[0], last: null, wait: 1.2, t: rnd(90, 200), wave: 0 }));
  }
  // The nearest place to x, z that is free. A child that stood inside a bench could never take a step.
  clear(g, x, z) {
    for (let r = 0; r < 9; r += 0.5)
      for (let k = 0; k < 12; k++) {
        const a = x + Math.cos((k * TAU) / 12) * r,
          b = z + Math.sin((k * TAU) / 12) * r;
        if (isFree(g.n, a, b)) return [a, b];
      }
    return [x, z];
  }
  stop() {
    const g = this.game;
    if (!g) return;
    this.game = null;
    for (const p of g.kids) {
      p.game = null;
      p.jog = false;
      if (p.state === 'beam') Object.assign(p, { state: 'think', act: 'idle' });
    }
    this.rest = rnd(50, 140);
  }
  run(p, x, z, v, g, dt) {
    p.yaw = turning(p.yaw, Math.atan2(x, z), dt, 9, 8);
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 2]) {
      const nx = p.x + Math.sin(p.yaw + a) * v * dt,
        nz = p.z + Math.cos(p.yaw + a) * v * dt;
      if (!isFree(g.n, nx, nz)) continue;
      if (a) p.yaw += a * 0.35;
      p.x = nx;
      p.z = nz;
      p.v = v;
      p.speed = v;
      p.ph += (v * dt * TAU) / (2.3 * p.scale);
      p.y += (this.E.life.groundAt(p) - p.y) * Math.min(1, dt * 14);
      return;
    }
    if (!isFree(g.n, p.x, p.z)) [p.x, p.z] = this.clear(g, p.x, p.z);
    p.v = 0;
    p.yaw += dt * 4;
  }
  play(dt) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      g = this.game;
    g.t -= dt;
    g.wave += dt * 1.7;
    g.kids = g.kids.filter((p) => {
      const on = p.state === 'beam' && !p.dead && !(p.fear > 0);
      if (!on) {
        p.game = null;
        p.jog = false;
      }
      return on;
    });
    if (g.kids.length < 3 || g.t < 0 || L.rain || L.hour > 20.5 || Math.hypot(g.x - pl.x, g.z - pl.z) > 95) {
      this.stop();
      return;
    }
    if (!g.kids.includes(g.it)) g.it = g.kids[0];
    g.wait -= dt;
    const to = pursue(g.it, g.kids, g.last);
    for (const p of g.kids) {
      p.dist = Math.hypot(p.x - pl.x, p.z - pl.z);
      if (p.talk > 0) {
        p.talk -= dt;
        p.v = 0;
        p.yaw = turning(p.yaw, Math.atan2(pl.x - p.x, pl.z - p.z), dt);
        continue;
      }
      if (p === g.it) {
        if (g.wait > 0) {
          p.v = 0;
          p.act = 'cheer';
          continue;
        }
        const [x, z] = norm(to.x - p.x, to.z - p.z);
        this.run(p, x, z, RUN.it, g, dt);
      } else {
        const f = flight(p, g.it, g, g.wave + p.seed);
        if (f) this.run(p, f[0], f[1], RUN.others * (0.92 + (p.seed % 0.16)), g, dt);
        else {
          p.v = 0;
          p.act = p.seed % 2 < 1 ? 'wave' : 'idle';
          p.yaw = turning(p.yaw, Math.atan2(g.it.x - p.x, g.it.z - p.z), dt);
        }
      }
    }
    if (g.wait <= 0 && to && caught(g.it, to)) {
      E.hands?.touch(g.it, to.x, to.y + 0.9 * to.scale, to.z, 0.5);
      g.last = g.it;
      g.it = to;
      g.wait = 1.6;
      if (to.dist < 14 && !E.photo?.open) {
        E.sound('voice', E.nearness(to.x, to.z) * 0.6, [to.x, to.z, to.y]);
        if (to.dist < 9)
          E.caption(
            { name: g.last.name, what: 'Playing tag', line: CRIES[Math.floor(Math.random() * CRIES.length)] },
            2.4,
          );
      }
    }
  }
  update(dt) {
    const L = this.E.life;
    for (const q of this.pairs.slice()) this.lead(q, dt);
    if (this.game) {
      this.play(dt);
      return;
    }
    if (this.calm || (this.rest -= dt) > 0) return;
    this.rest = 6;
    if (L.rain || L.hour < 9 || L.hour > 19.5 || L.people.length > L.max - 8 || this.E.atWar) return;
    if (Math.random() < 0.5) this.start();
  }
  // ---------- Drawing ----------
  // A pram stands where it was left, and rolls along in front of whoever pushes it.
  drawPram(L, p, moving) {
    const q = p.pram,
      f = 0.8;
    if (moving || Math.hypot(q.x - p.x, q.z - p.z) > 1.5) {
      q.x = p.x + Math.sin(p.yaw) * f;
      q.z = p.z + Math.cos(p.yaw) * f;
      q.yaw = p.yaw;
    }
    const m = L.m[10];
    m.makeRotationY(q.yaw);
    m.setPosition(q.x, p.y, q.z);
    L.prim('box', m, 0, 0.56, 0.06, 0.4, 0.2, 0.66, q.c);
    L.prim('ball', m, 0, 0.7, 0.22, 0.42, 0.44, 0.42, q.c);
    L.prim('box', m, 0, 0.68, -0.06, 0.34, 0.05, 0.4, 0xe9e4d8);
    L.prim('ball', m, 0, 0.72, 0.12, 0.17, 0.16, 0.17, 0x9cd6a0);
    for (const k of [-1, 1]) {
      for (const z of [-0.2, 0.32]) L.prim('cyl', m, k * 0.21, 0.13, z, 0.26, 0.04, 0.26, 0x17191b, 0, 0, Math.PI / 2);
      L.prim('box', m, k * 0.2, 0.33, 0.06, 0.025, 0.025, 0.58, 0x9aa0a4, 0.55);
      L.prim('box', m, k * 0.2, 0.33, 0.06, 0.025, 0.025, 0.58, 0x9aa0a4, -0.55);
      L.prim('box', m, k * 0.2, 0.8, -0.34, 0.025, 0.46, 0.025, 0x9aa0a4, -0.45);
    }
    L.prim('cyl', m, 0, 1.0, -0.44, 0.035, 0.42, 0.035, 0x17191b, 0, 0, Math.PI / 2);
    L.prim('blob', m, 0, 0.02, 0.05, 0.8, 1, 1, 0xffffff);
  }
  // Both hands on the handle, for reach.js.
  handle(p, i) {
    const s = Math.sin(p.yaw),
      c = Math.cos(p.yaw),
      k = i ? -0.15 : 0.15;
    return [p.x + s * 0.36 + c * k, p.y + 1.0, p.z + c * 0.36 - s * k];
  }
  // The stick of somebody old, from the palm to the ground.
  drawCane(L, p, R, moving) {
    const e = R.elements,
      x = e[12] - e[4] * 0.08,
      y = e[13] - e[5] * 0.08,
      z = e[14] - e[6] * 0.08,
      k = moving ? Math.max(0, Math.sin(p.ph + Math.PI / 2)) * 0.04 : 0,
      t = moving ? -Math.sin(p.ph) * 0.16 + 0.05 : 0.08,
      h = Math.max(0.3, y - p.y - k),
      m = L.m[10];
    m.makeRotationY(p.yaw);
    m.setPosition(x, p.y + k, z);
    const a = Math.atan2(t, h);
    L.prim('cyl', m, 0, h / 2, t / 2, 0.022, Math.hypot(h, t), 0.022, 0x5a3820, -a);
    L.prim('cyl', m, 0, h + 0.005, 0, 0.03, 0.13, 0.03, 0x3a2416, Math.PI / 2);
  }
}
