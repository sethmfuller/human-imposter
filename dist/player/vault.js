// Getting over things: a hop onto a low step, a hand on a wall and the legs past it, a jump at a ledge and up.
// Pure: judge() (what is in front, and whether there is a way), course() (where the feet are on the way) and over() (the pose). Vault does it for the player.
import { J } from '../people/poses.js';
import { reach } from './vigor.js';

const { sin, min, max, hypot, PI } = Math,
  clamp = (v, a = 0, b = 1) => min(b, max(a, v)),
  mix = (a, b, k) => a + (b - a) * k,
  smooth = (k) => ((k = clamp(k)), k * k * (3 - 2 * k));
export const LOW = 0.6, // up to here it is a step
  HIP = 1.3, // up to here one hand and a jump are enough
  LEDGE = 2.3; // as high as the hands get with a jump, measured from the ground
const GAP = 0.2, // half the width of the body on its way
  THICK = 0.95, // a wall deeper than this is something to stand on
  DROP = 1.4;
// What is in the way of somebody at x, y, z who goes along ux, uz, and how to get past it, or null.
// w: { solid(x, y, z, r, h), floor(x, z, y) }. near: how far ahead they look. most: the highest edge above the feet.
export function judge(w, x, y, z, ux, uz, near = 0.5, most = LEDGE) {
  const at = (d, h, r, tall) => w.solid(x + ux * d, h, z + uz * d, r, tall);
  let s = 0;
  while (s <= near && !at(s, y, GAP, 1.7)) s += 0.08;
  if (s > near) return null;
  const edge = s + GAP;
  // The lowest height at which there is room for somebody bent over it.
  let rise = 0;
  for (let h = 0.1; h <= most && !rise; h += 0.06) if (!at(edge + 0.1, y + h, 0.1, 0.8)) rise = h + 0.06;
  if (!rise) return null;
  // Floors let somebody through a step early: the real edge is where they would stand.
  rise = max(rise, w.floor(x + ux * (edge + 0.1), z + uz * (edge + 0.1), y + rise + 0.2) - y);
  if (rise < 0.2 || rise > most + 0.1) return null;
  const top = y + rise;
  // A post is walked round: there has to be an edge for both hands.
  const beside = (k) =>
    w.solid(x + ux * (edge + 0.1) + uz * k, y + 0.12, z + uz * (edge + 0.1) - ux * k, 0.1, rise - 0.15);
  if (!beside(0.32) && !beside(-0.32)) return null;
  // Room above their own head, or there is nowhere to pull themselves up to.
  if (rise > HIP && at(0, y + rise - 0.7, 0.18, 1.5)) return null;
  let thick = 0,
    wall = false;
  for (let d = 0.05; d <= THICK + 0.1 && !thick && !wall; d += 0.1) {
    if (at(edge + d, top + 0.03, 0.1, 0.8)) wall = true;
    else if (!at(edge + d, top - 0.36, 0.06, 0.1)) thick = d;
  }
  const way = { edge, rise, top, thick };
  if (thick && thick <= THICK) {
    const to = edge + thick + GAP + 0.18,
      ty = w.floor(x + ux * to, z + uz * to, top);
    if (
      top - ty > 0.3 &&
      ty > y - DROP &&
      !at(to, ty + 0.01, 0.32, 1.73) &&
      !at(to, top - 0.3, 0.2, 1) &&
      !at(edge + thick / 2, top + 0.03, 0.16, 0.8)
    )
      return { ...way, kind: rise <= HIP ? 'vault' : 'scale', to, ty };
  }
  const to = edge + 0.36,
    ty = w.floor(x + ux * to, z + uz * to, top);
  if (Math.abs(ty - top) < 0.2 && !at(to, ty + 0.01, 0.32, 1.73))
    return { ...way, kind: rise <= LOW ? 'step' : 'climb', to, ty };
  return null;
}
// How long it takes, in seconds. v: how fast they arrive.
export const long = (n, v = 0) =>
  n.kind === 'step' ? 0.42 : n.kind === 'vault' ? mix(0.8, 0.62, clamp((v - 2) / 6)) : 0.6 + n.rise * 0.36;
// Where the feet are at k (0 to 1) of the way: [how far along, height]. from: the height they started at.
// On the way over a wall the legs are drawn up, so the feet, as the game counts them, stay below the edge.
export function course(n, k, from) {
  if (n.kind === 'step') return [mix(0, n.to, smooth(k * 0.9 + 0.1 * k)), mix(from, n.ty, smooth(k / 0.75))];
  if (n.kind === 'vault') {
    const crest = max(from, n.top - 0.5);
    return [n.to * k, k < 0.5 ? mix(from, crest, smooth(k / 0.36)) : mix(crest, n.ty, clamp((k - 0.55) / 0.45) ** 1.7)];
  }
  // First the arms do the work, close to the wall; then a knee comes over the edge.
  const hang = n.top - 0.95,
    near = max(0, n.edge - 0.24),
    end = n.kind === 'scale' ? n.top - 0.42 : n.ty,
    up = k < 0.6 ? mix(from, max(from, hang), smooth(k / 0.55)) : mix(max(from, hang), end, smooth((k - 0.6) / 0.34));
  return [k < 0.6 ? mix(0, near, smooth(k / 0.3)) : mix(near, n.to, smooth((k - 0.62) / 0.38)), up];
}
// The body on its way, as in poses.js; the hands are held to the edge besides (grips()).
export function over(o, kind, k) {
  const set = (v) => {
      for (const i in v) o[J[i]] = v[i];
    },
    h = sin(PI * clamp((k - 0.06) / 0.88));
  o.fill(0);
  if (kind === 'step') {
    const f = sin(PI * clamp(k / 0.7)),
      b = sin(PI * clamp((k - 0.3) / 0.7));
    set({
      lean: 0.1 + 0.3 * h,
      nod: -0.15 * h,
      lP: 1.25 * f,
      lK: 1.35 * f,
      rP: 0.8 * b - 0.35 * f,
      rK: 1.3 * b + 0.2 * f,
    });
    set({ LP: -0.45 * f + 0.2 * b, RP: 0.7 * f - 0.3 * b, LE: 0.9, RE: 1.1, LR: 0.2, RR: 0.2 });
  } else if (kind === 'vault') {
    // The left hand on the wall, both legs past it on the right, the right leg first.
    const u = smooth(k / 0.3) * smooth((1 - k) / 0.22),
      out = smooth((k - 0.55) / 0.3) * smooth((1 - k) / 0.15);
    set({ lean: 0.2 + 0.44 * u, twist: 0.28 * u, side: 0.16 * u, nod: -0.3 * u });
    set({ rP: 1.45 * u - 0.55 * out + 0.12, rK: 1.15 * u - 0.7 * out + 0.2, rR: 0.75 * u });
    set({ lP: 1.3 * u + 0.05, lK: 1.7 * u - 0.5 * out + 0.25, lR: -0.4 * u });
    set({ LP: 0.55, LR: 0.25, LE: 0.35, RP: 0.35 - 0.75 * u, RR: 0.3 + 0.55 * u, RE: 0.85 });
  } else {
    const pull = smooth(k / 0.55),
      knee = smooth((k - 0.42) / 0.2) * smooth((1 - k) / 0.2),
      bow = smooth((k - 0.35) / 0.25) * smooth((1 - k) / 0.25),
      kick = sin(PI * clamp(k / 0.5));
    set({ lean: 0.08 + 0.8 * bow, nod: -0.35 * (1 - pull) - 0.4 * bow, twist: 0.12 * bow });
    set({ rP: 0.55 * kick + 1.75 * knee, rK: 0.9 * kick + 1.95 * knee, rR: 0.15 * knee });
    set({ lP: 0.15 * kick + 0.45 * knee, lK: 0.55 * kick + 0.95 * knee });
    set({ LP: mix(2.75, 0.5, smooth((k - 0.1) / 0.6)), RP: mix(2.75, 0.5, smooth((k - 0.1) / 0.6)) });
    set({ LE: 0.3 + 0.9 * pull, RE: 0.3 + 0.9 * pull, LR: 0.15, RR: 0.15 });
  }
  return o;
}
// How firmly the left and the right hand are on the edge.
export const grips = (kind, k) =>
  kind === 'step'
    ? [0, 0]
    : kind === 'vault'
      ? [smooth((k - 0.04) / 0.18) * smooth((0.72 - k) / 0.14), 0]
      : [smooth(k / 0.14) * smooth((0.84 - k) / 0.12), smooth(k / 0.14) * smooth((0.88 - k) / 0.12)];

export class Vault {
  constructor(E) {
    this.E = E;
    this.world = { solid: E.solid, floor: (x, z, y) => E.floorAt(x, z, y - 0.2, y - 0.2) };
    this.on = null;
    this.rest = 0;
    this.base = 0;
    this.wall = false; // something to get over is right in front (for the lesson)
    this.used = false;
    this.t = 0;
  }
  // The player wants to go along ux, uz. asked: they pressed jump. Returns whether they are on their way now.
  tries(ux, uz, asked, dt) {
    const E = this.E,
      pl = E.player;
    if (pl.grounded) this.base = pl.y;
    if ((this.rest -= dt) > 0) return false;
    const air = !pl.grounded,
      run = E.running();
    if (!asked && !air && !run) {
      if (!this.used && (this.t -= dt) <= 0) {
        this.t = 0.5;
        this.wall = judge(this.world, pl.x, pl.y, pl.z, ux, uz, 0.3)?.rise > LOW;
      }
      return false;
    }
    const n = judge(
      this.world,
      pl.x,
      pl.y,
      pl.z,
      ux,
      uz,
      asked ? 0.62 : run && !air ? 0.5 : 0.3,
      // In the air the hands reach a ledge above them, but not a higher one than from the ground.
      air ? min(1.95, max(LEDGE, this.base - pl.y > 3 ? 9 : 0) + this.base - pl.y) : LEDGE,
    );
    // Whoever only runs does not climb walls by themselves; and in the air a low edge takes care of itself.
    if (!n || (air ? n.rise < 0.35 || (n.kind === 'vault' && pl.vy > 0 && n.rise < 0.6) : !asked && n.rise > HIP))
      return false;
    if (E.life.hit(pl.x + ux * n.to, pl.z + uz * n.to, 0.35, n.ty)) return false;
    const v = hypot(pl.mx || 0, pl.mz || 0);
    this.on = {
      n,
      t: 0,
      v,
      long: (long(n, v) * (E.vigor?.out ? 1.15 : 1)) / reach(E.vigor?.me.strength || 0),
      x: pl.x,
      y: pl.y,
      z: pl.z,
      ux,
      uz,
      sx: pl.x,
      sz: pl.z,
      sy: pl.y,
    };
    this.used = true;
    pl.vy = 0;
    pl.grounded = false;
    const g = this.grip(-1);
    if (n.kind !== 'step') E.weapons.reach({ x: g[0], y: g[1], z: g[2] }, this.on.long * 0.75);
    E.sound('step', 1.3);
    return true;
  }
  get k() {
    return this.on ? clamp(this.on.t / this.on.long) : 0;
  }
  // Where a hand lies on the edge: i 1 for the left, -1 for the right.
  grip(i) {
    const { n, x, z, ux, uz } = this.on,
      d = n.edge + (n.kind === 'vault' ? min(0.16, n.thick / 2) : 0.06),
      s = n.kind === 'vault' ? 0.24 : 0.23;
    return [x + ux * d + uz * s * i, n.top + 0.02, z + uz * d - ux * s * i];
  }
  // For the body: what both hands hold (reach.js).
  hold(out) {
    const K = grips(this.on.n.kind, this.k);
    for (const i of [0, 1]) out[i] = K[i] > 0.01 ? [...this.grip(i ? -1 : 1), K[i], 0.35] : null;
    return out;
  }
  drop() {
    this.on = null;
    this.rest = 0.2;
  }
  move(dt) {
    const a = this.on,
      pl = this.E.player,
      n = a.n;
    // Somebody took them elsewhere.
    if (hypot(pl.x - a.sx, pl.z - a.sz) > 0.6 || Math.abs(pl.y - a.sy) > 0.6 || pl.kx || pl.kz) {
      this.drop();
      return;
    }
    a.t += dt;
    const k = this.k,
      [d, y] = course(n, k, a.y);
    pl.x = a.sx = a.x + a.ux * d;
    pl.z = a.sz = a.z + a.uz * d;
    pl.y = a.sy = y;
    pl.vy = 0;
    pl.pace = n.to / a.long;
    if (k < 1) return;
    this.drop();
    // The run goes on; behind a high wall they let go and fall the rest.
    const v = n.kind === 'vault' || n.kind === 'step' ? min(a.v, 6.5) : 1.2;
    pl.mx = a.ux * v;
    pl.mz = a.uz * v;
    pl.grounded = n.kind !== 'scale';
    if (pl.grounded) this.E.sound('step', 1.6);
  }
  // The eyes: they go down behind the hands, and the head leans away from them. Nothing for players who asked for reduced motion.
  get low() {
    return this.on ? -sin(PI * this.k) * (this.on.n.kind === 'step' ? 0.06 : 0.24) : 0;
  }
  get tilt() {
    return this.on?.n.kind === 'vault' ? -sin(PI * this.k) * 0.055 : 0;
  }
}
