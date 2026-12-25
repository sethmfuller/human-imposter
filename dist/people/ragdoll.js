// Bodies that fall by their own weight. A figure that is knocked out becomes fifteen points held together by rods; where it was hit, and how, decides how it falls,
// and what it falls on decides how it lies. Pure: no DOM, no Three.js. Life.body() hands over its joints when somebody goes down (take(), begin()) and gets them back every frame (fill()).
// Only the falling is worked out here. What being knocked out means is still up to Life.down().
export const P = 0,
  C = 1,
  H = 2,
  SIDE = [3, 9],
  COUNT = 15; // pelvis, neck, head; the first point of the left arm and of the left leg (the right ones follow three later)
const PULL = 12,
  STEP = 1 / 90,
  TURNS = 7,
  TONE = 0.5,
  QUIET = 0.09,
  LONGEST = 7; // m/s²; seconds a step; rounds of holding the rods; seconds until somebody goes limp; m/s that count as lying still; seconds until they do in any case
export const THICK = [0.115, 0.12, 0.105, 0.075, 0.045, 0.04, 0.075, 0.045, 0.04, 0.08, 0.06, 0.05, 0.08, 0.06, 0.05]; // metres around each point
const WEIGHT = [4, 4, 2, 2, 1, 0.7, 2, 1, 0.7, 3, 2, 1, 3, 2, 1];
// Rods: [a,b]. The trunk is stiff; the neck gives a little.
const RODS = [
  [P, C],
  [P, 3],
  [P, 6],
  [P, 9],
  [P, 12],
  [C, 3],
  [C, 6],
  [3, 6],
  [9, 12],
  [3, 9],
  [6, 12],
  [3, 12],
  [6, 9],
  [C, 9],
  [C, 12],
  [3, 4],
  [4, 5],
  [6, 7],
  [7, 8],
  [9, 10],
  [10, 11],
  [12, 13],
  [13, 14],
  [C, H],
];
// Things that may come closer, but not closer than this share of what they are when stretched: [a,b,share].
const APART = [
  [3, 5, 0.36],
  [6, 8, 0.36],
  [9, 11, 0.42],
  [12, 14, 0.42],
  [C, 10, 0.52],
  [C, 13, 0.52],
  [H, 3, 0.8],
  [H, 6, 0.8],
  [H, P, 0.9],
];
const HOLD = [
  [3, 5],
  [6, 8],
  [9, 11],
  [12, 14],
  [10, 13],
  [P, 11],
  [P, 14],
  [C, 10],
  [C, 13],
]; // what a tense body still holds
const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// What a hit does to each point: [share of the push, share of the lift]. `how`: punch, shot, head, car, blast, drop.
export function blow(how, i) {
  const up = i <= 8,
    low = i === 10 || i === 11 || i === 13 || i === 14;
  if (how === 'car') return [low ? 1 : i === P || i === 9 || i === 12 ? 0.85 : 0.42, i === P || low ? 1 : 0.7];
  if (how === 'blast') return [1, 1];
  if (how === 'drop') return [0, 0];
  if (how === 'head') return [i === H ? 1.5 : i === C ? 0.8 : up ? 0.45 : 0.12, i === H ? 0.6 : 0.15];
  if (how === 'shot') return [i === C ? 1.1 : i === 3 ? 1.5 : i === 6 ? 0.55 : up ? 0.8 : 0.18, 0.12];
  return [i === H ? 1.25 : i === C || i === 3 || i === 6 ? 1 : up ? 0.7 : i === P ? 0.45 : 0.15, up ? 0.3 : 0];
}
export const speed = (how, force) =>
  how === 'car'
    ? [1.2 + force * 1.9, 0.9 + force * 0.75]
    : how === 'blast'
      ? [1.1 * force, 1.25 * force]
      : how === 'shot'
        ? [2.1, 0.6]
        : how === 'head'
          ? [2.3, 0.7]
          : [1.5 + force * 0.9, 0.6 + force * 0.3]; // m/s along, and up

export class Ragdoll {
  // dir: which way they are pushed; world: {ground(x,z,y) → height, solid(x,y,z,r) → true inside something}.
  constructor({ dx = 0, dz = 0, force = 1, how = 'punch', size = 1 }, world) {
    Object.assign(this, { dx, dz, force, how, size, world, on: false, asleep: false, t: 0, still: 0, left: 0 });
    this.p = new Float64Array(COUNT * 3);
    this.o = new Float64Array(COUNT * 3);
    this.g = new Float64Array(COUNT);
    this.at = new Float64Array(COUNT * 3).fill(1e9);
    this.stuck = new Uint8Array(COUNT);
  }
  take(i, m, down = 0) {
    const e = m.elements,
      k = i * 3;
    this.p[k] = e[12] + e[4] * down;
    this.p[k + 1] = e[13] + e[5] * down;
    this.p[k + 2] = e[14] + e[6] * down;
  }
  dist(a, b) {
    const p = this.p;
    a *= 3;
    b *= 3;
    return len(p[a] - p[b], p[a + 1] - p[b + 1], p[a + 2] - p[b + 2]);
  }
  // All joints are known: from here on they fall. vx, vz: how they were moving; r() gives numbers from 0 to 1.
  begin(vx = 0, vz = 0, r = Math.random) {
    const p = this.p,
      o = this.o;
    this.on = true;
    this.rods = RODS.map(([a, b]) => [a, b, Math.max(0.02, this.dist(a, b))]);
    const full = (a, b) => {
      const k = (a === 3 || a === 6 || a === 9 || a === 12) && b === a + 2;
      return k ? this.dist(a, a + 1) + this.dist(a + 1, b) : this.dist(a, b);
    };
    this.apart = APART.map(([a, b, s]) => [a, b, (b === 10 || b === 13 ? 0.95 * this.size * 0.92 : full(a, b)) * s]);
    this.hold = HOLD.map(([a, b]) => [a, b, this.dist(a, b)]);
    const [v, up] = speed(this.how, this.force),
      spin = (r() - 0.5) * (this.how === 'blast' ? 3 : this.how === 'car' ? 2.4 : 1.1),
      side = (r() - 0.5) * 0.7,
      cx = p[0],
      cz = p[2];
    for (let i = 0; i < COUNT; i++) {
      const [a, b] = blow(this.how, i),
        k = i * 3;
      const ax = vx + this.dx * v * a - this.dz * side * a + (p[k + 2] - cz) * spin,
        az = vz + this.dz * v * a + this.dx * side * a - (p[k] - cx) * spin,
        ay = up * b;
      o[k] = p[k] - ax * STEP;
      o[k + 1] = p[k + 1] - ay * STEP;
      o[k + 2] = p[k + 2] - az * STEP;
      this.stuck[i] = this.world.solid(p[k], p[k + 1], p[k + 2], THICK[i] * 0.6) ? 1 : 0;
    }
    return this;
  }
  // A push from outside: an explosion nearby, a car. Wakes them up.
  push(x, y, z, vx, vy, vz, r = 1e9) {
    if (!this.on) return;
    let hit = false;
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3,
        d = len(this.p[k] - x, this.p[k + 1] - y, this.p[k + 2] - z);
      if (d > r) continue;
      const w = r > 1e8 ? 1 : 1 - (d / r) * 0.6;
      this.o[k] -= vx * w * STEP;
      this.o[k + 1] -= vy * w * STEP;
      this.o[k + 2] -= vz * w * STEP;
      hit = true;
    }
    if (hit) {
      this.asleep = false;
      this.still = 0;
      this.t = Math.max(TONE, Math.min(this.t, LONGEST - 3));
    }
  }
  rod(a, b, l, k) {
    const p = this.p,
      A = a * 3,
      B = b * 3,
      x = p[B] - p[A],
      y = p[B + 1] - p[A + 1],
      z = p[B + 2] - p[A + 2],
      d = len(x, y, z) || 1e-6,
      wa = 1 / WEIGHT[a],
      wb = 1 / WEIGHT[b],
      f = (((d - l) / d) * k) / (wa + wb);
    p[A] += x * f * wa;
    p[A + 1] += y * f * wa;
    p[A + 2] += z * f * wa;
    p[B] -= x * f * wb;
    p[B + 1] -= y * f * wb;
    p[B + 2] -= z * f * wb;
  }
  // The way the trunk faces (front), its left and its up.
  frame() {
    const p = this.p,
      x = [p[9] - p[18] + p[27] - p[36], p[10] - p[19] + p[28] - p[37], p[11] - p[20] + p[29] - p[38]],
      y = [p[3] - p[0], p[4] - p[1], p[5] - p[2]];
    let l = len(...y) || 1;
    y[0] /= l;
    y[1] /= l;
    y[2] /= l;
    const d = x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
    x[0] -= d * y[0];
    x[1] -= d * y[1];
    x[2] -= d * y[2];
    l = len(...x);
    if (l < 1e-5) {
      x[0] = 1;
      x[1] = x[2] = 0;
    } else {
      x[0] /= l;
      x[1] /= l;
      x[2] /= l;
    }
    this.X = x;
    this.Y = y;
    this.Z = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
    return this;
  }
  // Knees only bend backwards and elbows only forwards; legs hardly go behind the back.
  hinges() {
    const p = this.p,
      Z = this.frame().Z;
    for (const [a, way] of [
      [3, -1],
      [6, -1],
      [9, 1],
      [12, 1],
    ]) {
      const A = a * 3,
        K = A + 3,
        B = A + 6;
      let f = 0;
      for (let i = 0; i < 3; i++) f += (p[K + i] - (p[A + i] + p[B + i]) / 2) * Z[i] * way;
      if (f < 0)
        for (let i = 0; i < 3; i++) {
          const c = -f * Z[i] * way * 0.5;
          p[K + i] += c;
          p[A + i] -= c * 0.25;
          p[B + i] -= c * 0.5;
        }
      if (way > 0) {
        let b = 0;
        for (let i = 0; i < 3; i++) b += (p[K + i] - p[A + i]) * Z[i];
        const m = -0.16 * this.size;
        if (b < m)
          for (let i = 0; i < 3; i++) {
            const c = (m - b) * Z[i] * 0.4;
            p[K + i] += c;
            p[A + i] -= c * 0.3;
          }
      }
    }
  }
  step() {
    const p = this.p,
      o = this.o,
      h2 = PULL * STEP * STEP;
    this.t += STEP;
    let most = 0;
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3;
      for (let j = 0; j < 3; j++) {
        const v = clamp((p[k + j] - o[k + j]) * 0.9985, -0.22, 0.22);
        o[k + j] = p[k + j];
        p[k + j] += v - (j === 1 ? h2 : 0);
      }
    }
    const tone = Math.max(0, 1 - this.t / TONE) * (this.how === 'blast' || this.how === 'car' ? 0.05 : 0.22);
    for (let n = 0; n < TURNS; n++) {
      if (tone > 0) for (const [a, b, l] of this.hold) this.rod(a, b, l, tone);
      for (const [a, b, l] of this.apart) if (this.dist(a, b) < l) this.rod(a, b, l, 0.6);
      this.hinges();
      for (const [a, b, l] of this.rods) this.rod(a, b, l, 1);
      for (let i = 0; i < COUNT; i++) {
        const k = i * 3 + 1,
          f = this.g[i] + THICK[i] * this.size;
        if (p[k] < f) p[k] = f;
      }
    }
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3,
        f = this.g[i] + THICK[i] * this.size;
      if (p[k + 1] <= f + 0.004) {
        // on the ground: it holds, and hardly bounces
        const vy = p[k + 1] - o[k + 1];
        if (vy < 0 || o[k + 1] < f) o[k + 1] = p[k + 1] + Math.min(0, vy) * 0.12;
        const s = len(p[k] - o[k], 0, p[k + 2] - o[k + 2]) / STEP,
          q = s < 0.25 ? 0.35 : 0.86;
        o[k] = p[k] - (p[k] - o[k]) * q;
        o[k + 2] = p[k + 2] - (p[k + 2] - o[k + 2]) * q;
      }
      most = Math.max(most, len(p[k] - o[k], p[k + 1] - o[k + 1], p[k + 2] - o[k + 2]) / STEP);
    }
    this.still = most < QUIET ? this.still + STEP : 0;
    if (this.still > 0.35 || this.t > LONGEST) this.asleep = true;
  }
  // Walls stop a point where it was; the ground is asked again once it has moved a little.
  around() {
    const p = this.p,
      o = this.o,
      a = this.at,
      W = this.world;
    for (let i = 0; i < COUNT; i++) {
      const k = i * 3,
        r = THICK[i] * this.size;
      if (len(p[k] - a[k], p[k + 1] - a[k + 1], p[k + 2] - a[k + 2]) < 0.03) continue;
      if (a[k] < 1e8) {
        if (W.solid(p[k], p[k + 1], p[k + 2], r * 0.6)) {
          if (!this.stuck[i]) {
            const x = p[k],
              z = p[k + 2];
            if (!W.solid(a[k], p[k + 1], z, r * 0.6)) p[k] = a[k];
            else if (!W.solid(x, p[k + 1], a[k + 2], r * 0.6)) p[k + 2] = a[k + 2];
            else {
              p[k] = a[k];
              p[k + 2] = a[k + 2];
            }
            o[k] = p[k] + (x - p[k]) * 0.2;
            o[k + 2] = p[k + 2] + (z - p[k + 2]) * 0.2;
          }
        } else this.stuck[i] = 0;
      }
      this.g[i] = W.ground(p[k], p[k + 2], p[k + 1] - r);
      a[k] = p[k];
      a[k + 1] = p[k + 1];
      a[k + 2] = p[k + 2];
    }
  }
  update(dt) {
    if (!this.on || this.asleep) return;
    this.left = Math.min(this.left + dt, 0.1);
    while (this.left >= STEP && !this.asleep) {
      this.left -= STEP;
      if ((this.n = (this.n || 0) + 1) % 2) this.around();
      this.step();
    }
  }
  // Their place and heading for everybody who only asks for those: on the back, or on the face.
  lying() {
    const f = this.frame(),
      back = f.Z[1] >= 0,
      k = back ? -1 : 1;
    return {
      x: this.p[0],
      y: this.g[0],
      z: this.p[2],
      yaw: Math.hypot(f.Y[0], f.Y[2]) > 0.2 ? Math.atan2(f.Y[0] * k, f.Y[2] * k) : null,
      fall: back ? 1 : -1,
    };
  }
  // The matrix of a joint, as Life.body() would have made it. what: root, trunk, head, or the first (0), second (1) or last (2) piece of a limb starting at point `a`; way: 1 for legs, -1 for arms.
  write(m, X, Y, Z, x, y, z, w, s) {
    const e = m.elements;
    for (let i = 0; i < 3; i++) {
      e[i] = X[i] * w;
      e[4 + i] = Y[i] * s;
      e[8 + i] = Z[i] * w;
    }
    e[3] = e[7] = e[11] = 0;
    e[12] = x;
    e[13] = y;
    e[14] = z;
    e[15] = 1;
  }
  root(m, w, s) {
    const f = this.frame(),
      p = this.p;
    this.write(m, f.X, f.Y, f.Z, p[0], p[1], p[2], w, s);
  }
  // The hips stay with the pelvis; the shoulders may turn against them.
  trunk(m, w, s) {
    const f = this,
      p = this.p,
      a = [p[9] - p[18], p[10] - p[19], p[11] - p[20]],
      Y = f.Y,
      d = a[0] * Y[0] + a[1] * Y[1] + a[2] * Y[2];
    for (let i = 0; i < 3; i++) a[i] -= d * Y[i];
    const l = len(...a);
    const X = l < 0.05 ? f.X : a.map((v) => v / l),
      Z = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]];
    this.TX = X;
    this.write(m, X, Y, Z, p[0] + Y[0] * 0.03 * s, p[1] + Y[1] * 0.03 * s, p[2] + Y[2] * 0.03 * s, w, s);
  }
  head(m, w, s) {
    const p = this.p,
      k = H * 3,
      q = C * 3,
      Y = [p[k] - p[q], p[k + 1] - p[q + 1], p[k + 2] - p[q + 2]];
    const l = len(...Y) || 1;
    for (let i = 0; i < 3; i++) Y[i] /= l;
    this.across(
      m,
      this.TX || this.X,
      Y,
      p[k] - Y[0] * 0.12 * s,
      p[k + 1] - Y[1] * 0.12 * s,
      p[k + 2] - Y[2] * 0.12 * s,
      w,
      s,
    );
  }
  across(m, ref, Y, x, y, z, w, s) {
    const X = ref.slice(),
      d = X[0] * Y[0] + X[1] * Y[1] + X[2] * Y[2];
    for (let i = 0; i < 3; i++) X[i] -= d * Y[i];
    let l = len(...X);
    if (l < 0.15) {
      const Z = this.Z;
      X[0] += (Y[1] * Z[2] - Y[2] * Z[1]) * 0.5;
      X[1] += (Y[2] * Z[0] - Y[0] * Z[2]) * 0.5;
      X[2] += (Y[0] * Z[1] - Y[1] * Z[0]) * 0.5;
      l = len(...X) || 1;
    }
    for (let i = 0; i < 3; i++) X[i] /= l;
    this.write(
      m,
      X,
      Y,
      [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]],
      x,
      y,
      z,
      w,
      s,
    );
  }
  // A piece hangs along its own -y. Its hinge lies across the plane in which the limb bends; a straight limb takes the trunk's.
  limb(m, a, n, way, w, s) {
    const p = this.p,
      A = a * 3,
      K = A + 3,
      B = A + 6,
      u = [0, 1, 2].map((i) => p[K + i] - p[A + i]),
      v = [0, 1, 2].map((i) => p[B + i] - p[K + i]),
      lu = len(...u) || 1,
      lv = len(...v) || 1;
    for (let i = 0; i < 3; i++) {
      u[i] /= lu;
      v[i] /= lv;
    }
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]].map((q) => q * way),
      r = way > 0 ? this.X : this.TX || this.X,
      k = clamp((len(...c) - 0.1) * 2.5, 0, 1) * (c[0] * r[0] + c[1] * r[1] + c[2] * r[2] > 0 ? 1 : 0.0),
      ref = r.map((q, i) => q * (1 - k) + (c[i] / (len(...c) || 1)) * k),
      d = n ? v : u,
      at = n === 0 ? A : n === 1 ? K : B;
    this.across(m, ref, [-d[0], -d[1], -d[2]], p[at], p[at + 1], p[at + 2], w, s);
  }
}
