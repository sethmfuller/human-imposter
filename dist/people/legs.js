// Walking on many legs. Gait decides where every foot stands and which ones may step; bend() works out a knee.
// Plain numbers only, no Three.js, so that it can be tested in Node.
const TUCK = [1, 0.8, 0.62, 0.45, 0.3],
  // Within a group the hind foot goes first and the front one last, by so much of a step.
  LATE = 0.12,
  clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export class Gait {
  // `homes` lists where each foot rests around a body that faces +z: {x,z,group}. Feet of one group swing together, and
  // never while the other group is in the air, so with six legs there are always three on the ground.
  constructor(homes) {
    this.homes = homes;
    this.late = homes.map((h) => homes.filter((q) => q.group === h.group && q.z < h.z - 1e-6).length * LATE);
    this.feet = homes.map(() => ({ x: 0, y: 0, z: 0, k: 1, fx: 0, fy: 0, fz: 0, tuck: 1, lift: 0 }));
    this.on = false;
  }
  home(i, b, spread, out) {
    const h = this.homes[i],
      s = Math.sin(b.yaw),
      c = Math.cos(b.yaw),
      k = spread * this.feet[i].tuck;
    out.x = b.x + (h.x * c + h.z * s) * k;
    out.z = b.z + (h.z * c - h.x * s) * k;
    return out;
  }
  // Pull a foot in until it is clear of walls: this is how he gets through doors.
  fit(i, b, spread, wall, ax = 0, az = 0) {
    const f = this.feet[i],
      o = Gait.o;
    for (const t of TUCK) {
      f.tuck = t;
      this.home(i, b, spread, o);
      if (!wall || !wall(o.x + ax, o.z + az)) return;
    }
  }
  plant(b, o) {
    this.feet.forEach((f, i) => {
      this.fit(i, b, o.spread, o.wall);
      this.home(i, b, o.spread, f);
      f.y = o.ground(f.x, f.z);
      f.k = 1;
      f.lift = 0;
    });
    this.bx = b.x;
    this.bz = b.z;
    this.vx = this.vz = 0;
    this.steps = 0;
    this.on = true;
  }
  // b: {x,z,yaw}. o: {size, spread, ground(x,z), wall(x,z)}. Spread and size turn the home positions into metres.
  update(dt, b, o) {
    const jump = Math.hypot(b.x - this.bx, b.z - this.bz);
    if (!this.on || jump > 1.2) return this.plant(b, o);
    if (dt <= 0) return;
    const e = Math.min(1, dt * 12);
    this.vx += ((b.x - this.bx) / dt - this.vx) * e;
    this.vz += ((b.z - this.bz) / dt - this.vz) * e;
    this.bx = b.x;
    this.bz = b.z;
    const v = Math.hypot(this.vx, this.vz),
      T = clamp(0.26 - v * 0.043, 0.09, 0.25),
      far = Math.max(0.05 * o.size, v * T * 0.5),
      q = Gait.o,
      F = this.feet,
      up = [false, false],
      off = [0, 0];
    F.forEach((f, i) => {
      const g = this.homes[i].group;
      if (f.k < 1) {
        f.k = Math.min(1, f.k + dt / T);
        if (f.k <= 0) {
          up[g] = true;
          return;
        }
        const left = (1 - f.k) * T + T * 0.5,
          h = this.home(i, b, o.spread, q),
          x = h.x + this.vx * left,
          z = h.z + this.vz * left,
          k = f.k * f.k * (3 - 2 * f.k),
          y = o.ground(x, z);
        f.x = f.fx + (x - f.fx) * k;
        f.z = f.fz + (z - f.fz) * k;
        f.lift = Math.sin(f.k * Math.PI) * (0.035 + Math.min(0.03, v * 0.012)) * o.size;
        f.y = f.fy + (y - f.fy) * k + f.lift;
        if (f.k < 1) up[g] = true;
        else {
          f.y = y;
          f.lift = 0;
        }
      }
      const h = this.home(i, b, o.spread, q);
      f.err = Math.hypot(f.x - h.x, f.z - h.z);
      if (f.k >= 1) off[g] = Math.max(off[g], f.err);
    });
    const g = off[0] >= off[1] ? 0 : 1;
    if (off[g] <= far || up[1 - g] || up[g]) return;
    // The first steps are taken all at once, or the last foot would be left behind.
    const late = this.steps++ > 1;
    F.forEach((f, i) => {
      if (this.homes[i].group !== g || f.err < far * 0.35) return;
      f.k = late ? -this.late[i] : 0;
      f.fx = f.x;
      f.fy = f.y;
      f.fz = f.z;
      this.fit(i, b, o.spread, o.wall, this.vx * T * 1.5, this.vz * T * 1.5);
    });
  }
  get standing() {
    return this.feet.filter((f) => f.k >= 1).length;
  }
}
Gait.o = { x: 0, z: 0 };
// The middle joint of a limb of two pieces, `a` and `b` long, that runs from p to q and bends towards `pole`. All are [x,y,z].
// q is moved closer when it is out of reach.
export function bend(p, q, a, b, pole, out) {
  let x = q[0] - p[0],
    y = q[1] - p[1],
    z = q[2] - p[2],
    d = Math.hypot(x, y, z) || 1e-6;
  x /= d;
  y /= d;
  z /= d;
  const l = clamp(d, Math.abs(a - b) * 1.02 + 1e-4, (a + b) * 0.992);
  q[0] = p[0] + x * l;
  q[1] = p[1] + y * l;
  q[2] = p[2] + z * l;
  const t = pole[0] * x + pole[1] * y + pole[2] * z;
  let u = pole[0] - x * t,
    v = pole[1] - y * t,
    w = pole[2] - z * t;
  let n = Math.hypot(u, v, w);
  if (n < 1e-4) {
    const s = Math.abs(x) < 0.7 ? 1 : 0;
    u = s - x * (s ? x : z);
    v = -y * (s ? x : z);
    w = 1 - s - z * (s ? x : z);
    n = Math.hypot(u, v, w);
  } // straight along the pole: any side will do
  const m = (a * a - b * b + l * l) / (2 * l),
    h = Math.sqrt(Math.max(0, a * a - m * m)) / n;
  out[0] = p[0] + x * m + u * h;
  out[1] = p[1] + y * m + v * h;
  out[2] = p[2] + z * m + w * h;
  return out;
}
