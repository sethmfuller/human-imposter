// Fire escapes: the way up a building from outside, and off its roof again.
// Pure: fits(), sites(), climbTo() and thud(). buildEscape() hangs one on a building; Climb lets the player use it.
const OUT = 0.62,
  BODY = 0.42,
  UP = 2.7,
  DOWN = 4.4,
  REACH = 1.35;
// Flat roofs only, up to eight storeys, and not where the upper floors step back.
import { reach } from './vigor.js';
export const fits = (b) => b.style !== 'garden' && b.n <= 8 && !(b.style === 'glass' && b.n >= 7);
// Places along the back wall, in order of preference: x of the ladder, and z of the wall.
export const sites = (b) =>
  [-0.28, 0.3, -0.4, 0.42, 0, -0.14, 0.14].map((k) => ({ x: b.x + b.w * k, z: b.z - b.d / 2 }));
// The new height on a ladder. way: 1 up, -1 down.
export const climbTo = (y, way, dt, lo, hi) => Math.max(lo, Math.min(hi, y + way * (way > 0 ? UP : DOWN) * dt));
// What a fall costs that ends at v m/s. One storey is free, even with a jump.
export const thud = (v) => (v < 14.5 ? 0 : Math.min(100, (v - 14.5) * 9));
// One part per storey, so an explosion takes away that piece of the way. Names its own IDs: nothing else in the block shifts.
export function buildEscape(E, ch, b, GF, FH) {
  if (!fits(b)) return;
  const top = b.floors.at(-1) + (b.n > 1 ? FH : GF),
    clear = (s) =>
      !ch.colliders.some(
        (c) =>
          c.minX < s.x + 0.75 &&
          c.maxX > s.x - 0.75 &&
          c.minZ < s.z - 0.3 &&
          c.maxZ > s.z - 1.5 &&
          c.minY < 2.1 &&
          c.maxY > 0.4,
      ),
    s = sites(b).find(clear);
  if (!s) return;
  const ns = ch.ns,
    n = ch.nsCount;
  ch.ns = 'escape' + b.i + '.';
  ch.nsCount = 0;
  const z = s.z - OUT,
    steps = [],
    C = 0x2f3437;
  for (let f = 0; f < b.n; f++) {
    const lo = f ? b.floors[f] : 0.3,
      hi = f + 1 < b.n ? b.floors[f + 1] : top + 0.95,
      h = hi - lo,
      p = E.part(ch, 'Fire escape', s.x, lo + h / 2, z, 1.9, h, 1.1, C, { solid: false, b, level: f, kind: 'piece' });
    steps.push(p);
    for (const k of [-1, 1]) E.box(ch, s.x + k * 0.27, lo + h / 2, z, 0.045, h, 0.045, C, p, 'metal');
    for (let y = lo + 0.2; y < hi - 0.05; y += 0.36) E.box(ch, s.x, y, z, 0.52, 0.03, 0.03, C, p, 'metal');
    if (f) {
      for (const k of [-1, 1]) {
        E.box(ch, s.x + k * 0.72, lo - 0.03, s.z - 0.62, 0.72, 0.05, 1.1, C, p, 'metal');
        E.box(ch, s.x + k * 1.06, lo + 0.5, s.z - 0.62, 0.03, 1.0, 0.03, C, p, 'metal');
        E.box(ch, s.x + k * 1.06, lo + 1, s.z - 0.62, 0.03, 0.04, 1.1, C, p, 'metal');
        E.box(ch, s.x + k * 1.06, lo + 0.5, s.z - 1.14, 0.03, 1.0, 0.03, C, p, 'metal');
        E.box(ch, s.x + k * 0.72, lo + 1, s.z - 1.14, 0.7, 0.04, 0.03, C, p, 'metal');
      }
    } else for (const k of [-1, 1]) E.box(ch, s.x + k * 0.27, 2.6, s.z - 0.3, 0.03, 0.03, 0.6, C, p, 'metal');
  }
  ch.ns = ns;
  ch.nsCount = n;
  b.escape = { x: s.x, z, wall: s.z, top, steps };
}
export class Climb {
  constructor(E) {
    this.E = E;
    this.on = null;
  }
  // The piece of ladder at this height, unless it is gone.
  step(b, y) {
    const e = b.escape,
      f = b.floors.findLastIndex((h, i) => i === 0 || y >= h - 0.05),
      p = e.steps[Math.min(f, e.steps.length - 1)];
    return p.alive ? p : null;
  }
  near() {
    const E = this.E,
      pl = E.player;
    if (this.on || E.getVehicle()) return null;
    for (const ch of E.localChunks())
      for (const b of ch.buildings) {
        const e = b.escape;
        if (!e || pl.y > e.top + 1 || Math.abs(e.x - pl.x) > REACH) continue;
        const high = pl.y > e.top - 0.6,
          d = Math.abs(pl.z - (high ? e.wall + 0.5 : e.z - BODY));
        if (d < REACH && this.step(b, Math.min(pl.y + 0.2, e.top - 0.1))) return b;
      }
    return null;
  }
  hint() {
    const b = this.near();
    return !b ? null : this.E.player.y > b.escape.top - 0.6 ? 'E · Climb down' : 'E · Climb the fire escape';
  }
  interact() {
    const b = this.near();
    if (!b) return false;
    const pl = this.E.player,
      e = b.escape;
    this.on = b;
    Object.assign(pl, {
      x: e.x,
      z: e.z - BODY,
      y: Math.min(pl.y, e.top - 0.35),
      vy: 0,
      mx: 0,
      mz: 0,
      kx: 0,
      kz: 0,
      grounded: false,
      yaw: Math.PI,
      pace: 0,
    });
    this.tick = 0;
    this.E.notify('W up · S down · Space to let go');
    return true;
  }
  drop() {
    this.on = null;
  }
  leap() {
    const pl = this.E.player;
    if (!this.on) return;
    this.drop();
    pl.vy = 2.4;
    pl.kz = -5;
    pl.grounded = false;
  }
  move(way, dt) {
    const b = this.on,
      pl = this.E.player,
      e = b.escape,
      lo = this.E.groundAt(pl.x, pl.z, pl.y) + 0.01;
    if (!this.step(b, pl.y + 0.3)) {
      this.drop();
      this.E.notify('The ladder ends here!');
      return;
    }
    const y = climbTo(pl.y, way, dt * reach(this.E.vigor?.me.strength || 0), lo, e.top + 0.05);
    if (Math.abs(y - pl.y) > 0 && (this.tick -= Math.abs(y - pl.y)) <= 0) {
      this.tick = 0.72;
      this.E.sound('step');
    }
    if (y > pl.y && !this.step(b, y + 0.3) && y < e.top - 0.4) {
      pl.vy = 0;
      return;
    }
    pl.y = y;
    pl.vy = 0;
    if (way > 0 && y >= e.top) {
      this.drop();
      Object.assign(pl, { z: e.wall + 0.75, y: e.top + 0.12, grounded: true });
    } else if (way < 0 && y <= lo) this.drop();
  }
}
