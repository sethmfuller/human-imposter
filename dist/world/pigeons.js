// Pigeons: they peck about in parks and on street corners, take off when somebody runs at them, circle and come down again.
// They report upward, of course. flocks(), startle() and steer() are pure and tested in tests/. Pigeons moves and draws them.
import * as THREE from '../vendor/three/three.module.min.js';

// ---------- Rules (pure) ----------
const CELL = 54,
  CORNER = 18.6; // a block, and how far from its middle the corners of the pavement are
const stream = (ix, iz) => {
  let a = (Math.imul(ix + 4099, 0x9e3779b1) ^ Math.imul(iz + 8191, 0x85ebca6b)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
// Where flocks would like to be on a block, best place first: {x, z, n: birds, cx, cz, r: the circle they fly, h: how high}. `take` is how many of them are used.
export function flocks(ix, iz, park) {
  const r = stream(ix, iz),
    x = ix * CELL,
    z = iz * CELL,
    take = park ? 2 : r() < 0.55 ? 1 : 0,
    list = [];
  if (park)
    for (let i = 0; i < 24; i++) {
      const far = (r() < 0.5 ? -1 : 1) * (8.5 + r() * 8),
        off = (r() - 0.5) * 4.5,
        along = r() < 0.5;
      list.push({
        x: x + (along ? far : off),
        z: z + (along ? off : far),
        n: 9 + Math.floor(r() * 8),
        cx: x,
        cz: z,
        r: 16,
        h: 13,
      });
    }
  else
    for (let i = 0; i < 12; i++) {
      const a = r() < 0.5 ? -1 : 1,
        b = r() < 0.5 ? -1 : 1;
      list.push({
        x: x + a * (CORNER + (r() - 0.5) * 1.6),
        z: z + b * (CORNER + (r() - 0.5) * 1.6),
        n: 5 + Math.floor(r() * 5),
        cx: x + (a * CELL) / 2,
        cz: z + (b * CELL) / 2,
        r: 6.5,
        h: 10,
      });
    }
  return { take, list };
}
// How close somebody may come (metres) before a pigeon flies, by their speed (m/s). Walk up slowly and they only step aside.
export const startle = (v) => (v < 0.3 ? 0.45 : v < 3.2 ? 0.7 + v * 0.35 : Math.min(11, 2.2 + v * 0.75));
// Turns a velocity [x,y,z] towards the wanted one, by at most `most` metres per second.
export function steer(v, want, most) {
  const d = want.map((w, i) => w - v[i]),
    n = Math.hypot(...d),
    k = n > most ? most / n : 1;
  return v.map((q, i) => q + d[i] * k);
}

// ---------- Drawing ----------
// One pigeon, looking along +z, its feet on the ground. limb: 0 body, 1 head, 2 legs, 3 and 4 the wings; `open` is where a wing's points are once it is spread.
export function pigeonGeometry() {
  const P = [],
    N = [],
    C = [],
    L = [],
    O = [],
    col = new THREE.Color(),
    put = (g, limb, paint, to) => {
      g = g.index ? g.toNonIndexed() : g;
      const p = g.attributes.position,
        n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) {
        const v = [p.getX(i), p.getY(i), p.getZ(i)];
        P.push(...v);
        N.push(n.getX(i), n.getY(i), n.getZ(i));
        col.set(paint(...v));
        C.push(col.r, col.g, col.b);
        L.push(limb);
        O.push(...(to ? to(...v) : v));
      }
    };
  const ball = (x, y, z, a, b, c, tilt = 0, w = 12, h = 8) =>
    new THREE.SphereGeometry(1, w, h).scale(a, b, c).rotateX(tilt).translate(x, y, z);
  put(ball(0, 0.155, -0.005, 0.062, 0.066, 0.135, 0.16, 14, 10), 0, (x, y, z) =>
    z < -0.07 && y > 0.15 ? 0xd6dadd : y < 0.12 ? 0x9aa2ab : z > 0.06 ? 0x6b6f84 : 0x8d959f,
  );
  put(new THREE.BoxGeometry(0.075, 0.012, 0.12, 2, 1, 3).rotateX(0.16).translate(0, 0.15, -0.17), 0, (x, y, z) =>
    z < -0.205 ? 0x2f3338 : 0x7f8790,
  );
  put(ball(0, 0.208, 0.098, 0.036, 0.066, 0.04, 0.35, 10, 8), 1, (x, y) => (y > 0.215 ? 0x3f7a63 : 0x6b4a78)); // the neck shines green and purple
  put(ball(0, 0.272, 0.122, 0.028, 0.028, 0.034, 0, 10, 8), 1, () => 0x59636f);
  put(
    new THREE.ConeGeometry(0.0095, 0.036, 6).rotateX(Math.PI / 2 + 0.15).translate(0, 0.266, 0.168),
    1,
    () => 0x2b2b2d,
  );
  put(ball(0, 0.274, 0.15, 0.01, 0.008, 0.01, 0, 6, 5), 1, () => 0xdedbd2);
  for (const s of [-1, 1]) put(ball(s * 0.0255, 0.279, 0.131, 0.0055, 0.0065, 0.0065, 0, 6, 5), 1, () => 0xd2521e);
  for (const s of [-1, 1]) {
    put(new THREE.CylinderGeometry(0.0055, 0.0055, 0.075, 5).translate(s * 0.026, 0.048, 0.008), 2, () => 0xb84a42);
    for (const a of [-0.5, 0, 0.5])
      put(
        new THREE.BoxGeometry(0.006, 0.006, 0.042)
          .translate(0, 0, 0.018)
          .rotateY(a)
          .translate(s * 0.026, 0.006, 0.006),
        2,
        () => 0xb84a42,
      );
  }
  // A wing is a sheet of squares: u from the shoulder to the tip, v from the front edge to the back. Folded it lies along the body.
  const U = 7,
    V = 4,
    folded = (s, u, v) => {
      const a = 0.35 + v * 1.1;
      return [
        s * (0.066 * Math.sin(a + 0.35) + 0.006 - 0.018 * u),
        0.158 + 0.062 * Math.cos(a) - 0.012 * u,
        0.075 - u * 0.235 + v * 0.012,
      ];
    },
    spread = (s, u, v) => [
      s * (0.045 + u * 0.31),
      0.196 + 0.012 * Math.sin(v * 3.1) * (1 - u),
      0.075 - 0.05 * u * u - v * (0.125 - 0.075 * u * u) - 0.02 * u,
    ];
  const paint = (u, v) =>
    u > 0.8 || (v > 0.86 && u > 0.35)
      ? 0x33373d
      : ((v > 0.42 && v < 0.56) || (v > 0.7 && v < 0.84)) && u < 0.62
        ? 0x3a3f46
        : 0xa3abb4;
  for (const s of [-1, 1]) {
    const g = [];
    for (let i = 0; i < U; i++)
      for (let j = 0; j < V; j++) {
        const q = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ].map(([a, b]) => [a / U, b / V]),
          c = paint((i + 0.5) / U, (j + 0.5) / V);
        for (const k of s > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]) {
          const [u, v] = q[k],
            f = folded(s, u, v),
            o = spread(s, u, v);
          P.push(...f);
          N.push(s * 0.75, 0.65, 0);
          col.set(c);
          C.push(col.r, col.g, col.b);
          L.push(s > 0 ? 3 : 4);
          O.push(...o);
        }
      }
  }
  const g = new THREE.BufferGeometry(),
    A = (k, v, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, n));
  A('position', P, 3);
  A('normal', N, 3);
  A('color', C, 3);
  A('limb', L, 1);
  A('open', O, 3);
  return g;
}
const MAX = 150,
  SEEN = 75,
  SIZE = 1.12,
  COATS = [0xffffff, 0xffffff, 0xe9edf2, 0x9a9fa8, 0x777b84, 0xc9a184, 0xffffff, 0xf2f2f0];
const rnd = (a, b) => a + Math.random() * (b - a);
export class Pigeons {
  // E: floorAt, blocked, player, getVehicle, sound, nearness and the people (life).
  constructor(scene, E) {
    this.E = E;
    this.t = 0;
    this.birds = 0;
    this.loud = [];
    this.last = null;
    this.speed = 0;
    this.clap = 0;
    const g = pigeonGeometry(),
      m = new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.62,
        side: THREE.DoubleSide,
        envMapIntensity: 0.7,
        defines: { STANDARD: '', NOSNOW: '' },
      });
    this.pose = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
    g.setAttribute('pose', this.pose);
    // pose: how far the wings beat (radians), how far they are spread, how low the head is, and the legs (angle, or tucked in below -5).
    m.onBeforeCompile = (s) => {
      s.vertexShader =
        `attribute float limb;attribute vec3 open;attribute vec4 pose;
vec3 bow(vec3 p,float a){float c=cos(a),s=sin(a);p-=vec3(0.,.17,.07);return vec3(p.x,p.y*c-p.z*s,p.y*s+p.z*c)+vec3(0.,.17,.07);}
vec2 turn2(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(p.x*c-p.y*s,p.x*s+p.y*c);}
` +
        s.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `vec3 objectNormal=normal;float side_=limb>3.5?-1.:1.;
 if(limb>2.5){objectNormal=normalize(mix(normal,vec3(0.,1.,0.),pose.y));objectNormal.xy=turn2(objectNormal.xy,side_*pose.x*pose.y);}
 #ifdef USE_TANGENT
 vec3 objectTangent=vec3(tangent.xyz);
 #endif`,
          )
          .replace(
            '#include <begin_vertex>',
            `vec3 transformed=position;
 if(limb>2.5){transformed=mix(position,open,pose.y);float far_=smoothstep(.12,.36,abs(transformed.x));vec2 q=transformed.xy-vec2(side_*.04,.19);transformed.xy=turn2(q,side_*pose.x*pose.y*(1.+.35*far_))+vec2(side_*.04,.19);}
 else if(limb>1.5){float a=pose.w<-5.?1.25:(position.x>0.?pose.w:-pose.w);vec2 q=transformed.zy-vec2(.006,.09);transformed.zy=turn2(q,-a)+vec2(.006,.09);}
 else if(limb>.5){transformed=bow(transformed,pose.z);transformed.z+=pose.w>-5.?.012*sin(pose.w*6.):0.;}`,
          );
    };
    m.customProgramCacheKey = () => 'pigeon';
    this.mesh = new THREE.InstancedMesh(g, m, MAX);
    this.mesh.name = 'Pigeons';
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.receiveShadow = true;
    this.mesh.setColorAt(0, new THREE.Color());
    scene.add(this.mesh);
  }
  free(f, x, z) {
    return (
      Math.abs(x - f.bx) < 20.6 &&
      Math.abs(z - f.bz) < 20.6 &&
      !this.E.blocked(x, f.y + 0.05, z, 0.25) &&
      Math.abs(this.E.floorAt(x, z, f.y + 0.25, f.y + 0.25) - f.y) < 0.12
    );
  }
  // The flocks of a block, made when it is first seen near.
  settle(ch) {
    const l = ch.l,
      { take, list } = flocks(ch.ix, ch.iz, !!l.park),
      out = [];
    ch.flocks = out;
    if (l.estate || l.station || l.cut) return;
    for (const q of list) {
      if (out.length >= take) break;
      if (
        ch.buildings.some((b) => Math.abs(q.x - b.x) < b.w / 2 + 1 && Math.abs(q.z - b.z) < b.d / 2 + 1) ||
        out.some((o) => Math.hypot(o.x - q.x, o.z - q.z) < 9)
      )
        continue;
      const y = this.E.floorAt(q.x, q.z, 0.4, 0.4);
      if (y < 0.08 || y > 0.5) continue;
      const f = { ...q, y, bx: l.x, bz: l.z, birds: [], state: 'ground', calm: 0 };
      if (!this.free(f, q.x, q.z)) continue;
      for (let i = 0; i < q.n; i++) {
        let x = q.x,
          z = q.z;
        for (let k = 0; k < 6; k++) {
          const a = rnd(0, 6.28),
            d = rnd(0.2, 2.6);
          if (this.free(f, q.x + Math.cos(a) * d, q.z + Math.sin(a) * d)) {
            x = q.x + Math.cos(a) * d;
            z = q.z + Math.sin(a) * d;
            break;
          }
        }
        f.birds.push({
          x,
          y,
          z,
          yaw: rnd(0, 6.28),
          v: [0, 0, 0],
          hx: x,
          hz: z,
          mode: 'ground',
          wait: rnd(0, 3),
          peck: 0,
          step: 0,
          spread: 0,
          beat: rnd(0, 6),
          flap: 0,
          pitch: 0,
          roll: 0,
          own: Math.random(),
          coat: COATS[Math.floor(Math.random() * COATS.length)],
        });
      }
      if (!this.good) {
        f.state = 'away';
        for (const b of f.birds) b.mode = 'away';
      }
      out.push(f);
    }
  }
  // Something loud at (x, z), heard r metres away.
  scare(x, z, r) {
    if (this.loud.length < 6) this.loud.push([x, z, r + 8]);
  }
  rise(f, b, x, z, first) {
    if (b.mode === 'fly') return;
    const a = Math.atan2(b.x - x, b.z - z) + rnd(-0.6, 0.6);
    b.mode = 'fly';
    b.up = rnd(0.7, 1.1);
    b.v = [Math.sin(a) * rnd(2.5, 4), rnd(3.4, 4.6), Math.cos(a) * rnd(2.5, 4)];
    b.yaw = a;
    b.down = rnd(0, 5);
    f.calm = 0;
    f.state = 'air';
    if (first) this.clapping(b.x, b.z, f.birds.length);
  }
  clapping(x, z, n) {
    if (this.clap > 0) return;
    const v = this.E.nearness(x, z);
    if (v > 0.4) {
      this.clap = 0.7;
      this.E.sound('wings', v * Math.min(1, 0.35 + n * 0.07));
    }
  }
  // One bird for dt seconds. good: whether it is a time for pigeons; away from (px, pz), who moves at `speed`.
  step(f, b, dt, px, pz, speed, walkers) {
    const near = Math.hypot(b.x - px, b.z - pz);
    if (b.mode === 'away') {
      if (!this.good || f.calm < b.own * 14) return;
      Object.assign(b, {
        x: f.cx + rnd(-9, 9),
        y: f.h + 16,
        z: f.cz + rnd(-9, 9),
        v: [0, -2, 0],
        mode: 'fly',
        up: 0,
        down: rnd(0, 4),
        yaw: rnd(0, 6),
      });
      f.state = 'air';
    }
    if (b.mode === 'ground') {
      b.spread = Math.max(0, b.spread - dt * 4);
      b.pitch *= 1 - Math.min(1, dt * 8);
      b.roll = 0;
      if (near < startle(speed) && Math.abs(this.E.player.y - b.y) < 2.5) {
        this.rise(f, b, px, pz, true);
        for (const o of f.birds)
          if (o.mode === 'ground' && (speed > 3.2 || Math.random() < 0.4)) o.fright = rnd(0.03, 0.55);
        return;
      }
      if (b.fright && (b.fright -= dt) <= 0) {
        b.fright = 0;
        this.rise(f, b, px, pz, true);
        return;
      }
      if (!this.good && Math.random() < dt * 0.4) {
        this.rise(f, b, b.x + rnd(-1, 1), b.z + rnd(-1, 1), true);
        return;
      }
      const w = near < 2.2 ? { x: px, z: pz } : walkers.find((p) => Math.hypot(p.x - b.x, p.z - b.z) < 0.9);
      if ((w && !b.to) || (w && b.lazy)) {
        const a = Math.atan2(b.x - w.x, b.z - w.z) + rnd(-0.5, 0.5);
        for (const t of [0, 0.9, -0.9]) {
          const x = b.x + Math.sin(a + t) * 1.1,
            z = b.z + Math.cos(a + t) * 1.1;
          if (this.free(f, x, z)) {
            b.to = [x, z];
            b.lazy = false;
            break;
          }
        }
      }
      if (b.to) {
        const dx = b.to[0] - b.x,
          dz = b.to[1] - b.z,
          d = Math.hypot(dx, dz),
          v = b.lazy ? 0.32 : 0.85;
        if (d < 0.05) {
          b.to = null;
          b.wait = rnd(0.4, 3);
        } else {
          let t = Math.atan2(dx, dz) - b.yaw;
          t = Math.atan2(Math.sin(t), Math.cos(t));
          b.yaw += t * Math.min(1, dt * 9);
          const m = Math.min(d, v * dt) * Math.max(0, Math.cos(t));
          b.x += Math.sin(b.yaw) * m;
          b.z += Math.cos(b.yaw) * m;
          b.step += m * 42;
          if ((b.stuck = (b.stuck || 0) + dt) > 5) b.to = null;
        }
        b.peck *= 1 - Math.min(1, dt * 9);
      } else {
        b.stuck = 0;
        b.wait -= dt;
        const k = Math.sin(b.wait * 7 + b.own * 9) > 0.15 && b.own + Math.sin(b.wait * 1.3) > 0.2 ? 1.5 : 0;
        b.peck += (k - b.peck) * Math.min(1, dt * 13);
        if (b.wait < 0) {
          const a = rnd(0, 6.28),
            d = rnd(0.2, 2.8),
            x = f.x + Math.cos(a) * d,
            z = f.z + Math.sin(a) * d;
          b.wait = rnd(1, 4);
          if (this.free(f, x, z)) {
            b.to = [x, z];
            b.lazy = true;
          }
        }
      }
      return;
    }
    // ----- In the air -----
    b.spread = Math.min(1, b.spread + dt * 7);
    b.peck *= 1 - Math.min(1, dt * 6);
    let want,
      most = dt * 13;
    const old = Math.hypot(b.v[0], b.v[2]);
    if (b.mode === 'fly') {
      if ((b.up -= dt) > 0) want = [b.v[0] * 1.25, 4.6, b.v[2] * 1.25];
      else {
        const way = f.r * (0.75 + 0.4 * b.own),
          a = Math.atan2(b.x - f.cx, b.z - f.cz) + 5.5 / way,
          h = f.h + b.own * 5,
          x = f.cx + Math.sin(a) * way,
          z = f.cz + Math.cos(a) * way,
          d = Math.hypot(x - b.x, z - b.z) || 1,
          sp = 7 + b.own * 1.5;
        want = [((x - b.x) / d) * sp, Math.max(-3, Math.min(3.6, h - b.y)), ((z - b.z) / d) * sp];
      }
      if (!this.good) {
        want[1] = 4;
        if (b.y > f.h + 16) {
          b.mode = 'away';
          return;
        }
      } else if (f.calm > 9 + b.down && Math.hypot(px - f.x, pz - f.z) > 7) b.mode = 'land';
    } else {
      const dx = b.hx - b.x,
        dy = f.y - b.y,
        dz = b.hz - b.z,
        flat = Math.hypot(dx, dz),
        d = Math.hypot(flat, dy) || 0.01,
        sp = Math.min(7, 0.9 + d * 1.1);
      want = [(dx / d) * sp, (dy / d) * sp + (flat > 2 ? Math.min(1.5, flat * 0.12) : 0), (dz / d) * sp];
      most = dt * 16;
      if (near < startle(speed) + 1 || f.calm < 1) {
        b.mode = 'fly';
        b.up = 0.3;
        b.down = rnd(0, 5);
      } else if (d < 0.12 || (b.y < f.y + 0.02 && flat < 0.6)) {
        Object.assign(b, { mode: 'ground', y: f.y, v: [0, 0, 0], wait: rnd(0.3, 2), to: null });
        if (f.birds.every((o) => o.mode === 'ground')) f.state = 'ground';
        return;
      }
    }
    b.v = steer(b.v, want, most);
    b.x += b.v[0] * dt;
    b.y = Math.max(f.y, b.y + b.v[1] * dt);
    b.z += b.v[2] * dt;
    const flat = Math.hypot(b.v[0], b.v[2]);
    if (flat > 0.3) {
      let t = Math.atan2(b.v[0], b.v[2]) - b.yaw;
      t = Math.atan2(Math.sin(t), Math.cos(t));
      b.yaw += t * Math.min(1, dt * 7);
      b.roll += (Math.max(-0.9, Math.min(0.9, -t * 2.2)) - b.roll) * Math.min(1, dt * 5);
    }
    // They stand on their tail to brake, climb with deep quick beats, and glide now and then on the round.
    const slow = 1 - Math.min(1, flat / 3.5),
      glide = b.mode === 'fly' && b.up <= 0 && Math.abs(b.v[1]) < 0.8 && Math.sin(this.t * 0.9 + b.own * 20) > 0.35;
    b.pitch += (-0.12 - Math.max(-0.2, b.v[1] * 0.09) - slow * 0.75 - b.pitch) * Math.min(1, dt * 6);
    b.beat += dt * (glide ? 1.5 : b.up > 0 || slow > 0.3 ? 56 : 40);
    const reach = glide ? 0.1 : b.up > 0 ? 1.15 : 0.8,
      at = (glide ? 0.22 : 0.12) + Math.sin(b.beat) * reach;
    b.flap += (at - b.flap) * Math.min(1, dt * (glide ? 6 : 60));
  }
  update(dt, { chunks, eye, show, share, good, shadows }) {
    this.mesh.visible = show;
    this.good = good;
    this.t += dt;
    this.clap -= dt;
    const E = this.E,
      pl = E.player;
    if (this.last && dt > 0) {
      const v = Math.hypot(pl.x - this.last[0], pl.z - this.last[1]) / dt;
      this.speed += ((v > 60 ? 0 : v) - this.speed) * Math.min(1, dt * 10);
    }
    this.last = [pl.x, pl.z];
    if (!show) {
      this.loud.length = 0;
      return;
    }
    this.mesh.castShadow = shadows;
    const all = [];
    let made = false;
    for (const ch of chunks.values()) {
      if (!ch.detail || !ch.parts) continue;
      if (!ch.flocks) {
        if (made) continue;
        made = true;
        this.settle(ch);
      }
      for (const f of ch.flocks) {
        const d = Math.hypot(f.x - eye.x, f.z - eye.z);
        if (d < SEEN) all.push([d, f]);
      }
    }
    all.sort((a, b) => a[0] - b[0]);
    let i = 0;
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      e = new THREE.Euler(0, 0, 0, 'YXZ'),
      o = new THREE.Vector3(),
      s = new THREE.Vector3(SIZE, SIZE, SIZE),
      c = new THREE.Color();
    for (const [, f] of all) {
      f.calm += dt;
      for (const [x, z, r] of this.loud)
        if (Math.hypot(x - f.x, z - f.z) < r) {
          f.calm = Math.min(f.calm, 3);
          for (const b of f.birds) if (b.mode === 'ground' && !b.fright) b.fright = rnd(0.05, 0.6);
        }
      const walkers =
          f.state === 'ground'
            ? E.life.people.filter((p) => Math.abs(p.x - f.x) < 4.5 && Math.abs(p.z - f.z) < 4.5)
            : [],
        n = Math.ceil(f.birds.length * share);
      if (f.state === 'ground' && Math.random() < dt * 0.12) {
        const v = E.nearness(f.x, f.z);
        if (v > 0.5) E.sound('coo', v * 0.6);
      }
      for (let k = 0; k < n; k++) {
        const b = f.birds[k];
        if (dt > 0) this.step(f, b, dt, pl.x, pl.z, this.speed, walkers);
        if (b.mode === 'away' || i >= MAX) continue;
        e.set(b.pitch, b.yaw, b.roll);
        M.compose(o.set(b.x, b.y, b.z), Q.setFromEuler(e), s);
        this.mesh.setMatrixAt(i, M);
        this.mesh.setColorAt(i, c.set(b.coat));
        this.pose.array.set([b.flap, b.spread, b.peck, b.mode === 'ground' ? Math.sin(b.step) * 0.55 : -9], i * 4);
        i++;
      }
    }
    this.loud.length = 0;
    this.birds = this.mesh.count = i;
    this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = this.pose.needsUpdate = true;
  }
}
