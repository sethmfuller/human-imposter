// Football at Sunbreak Field, as the residents understood it: seven on each side, one ball, and a great deal of clapping.
// Match, kick(), roll() and clockOf() are pure and tested in tests/. Football shows a match, through E, the engine helpers from game.js: players, ball, board, crowd.
import * as THREE from '../vendor/three/three.module.min.js';
import { MIDDLE, PITCH, GOAL, GRASS, OUT, seats, standAt } from '../world/stadium.js';
import { turning } from '../people/bearing.js';
import { build } from '../people/builds.js';
import { tread } from '../people/onfoot.js';
export const HALF = 80,
  BREAK = 9,
  BALL = 0.13; // seconds of a half (45 minutes on the board) and of the break; how big the ball is
const PULL = 9.8,
  RUN = 6.2,
  JOG = 3.4,
  clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  TAU = Math.PI * 2;
// Where everybody belongs, for a team that plays towards +x: parts of the half pitch.
export const POSTS = [
  [-0.96, 0],
  [-0.58, -0.42],
  [-0.58, 0.42],
  [-0.22, -0.66],
  [-0.26, 0.05],
  [-0.18, 0.62],
  [0.26, -0.08],
];
export const TEAMS = [
  { name: 'Sunbreak United', short: 'SUN', shirt: 0xc23a2c, shorts: 0xf2efe6 },
  { name: 'The Visitors', short: 'VIS', shirt: 0x2f6fae, shorts: 0x17191b },
];
// How the ball must leave to land d metres away after rising `up` metres a second.
export const kick = (from, to, v, up = 0) => {
  const dx = to[0] - from[0],
    dz = to[1] - from[1],
    l = Math.hypot(dx, dz) || 1;
  return { vx: (dx / l) * v, vz: (dz / l) * v, vy: up };
};
// One step of the ball: it bounces, and grass slows it down.
export function roll(b, h) {
  b.x += b.vx * h;
  b.z += b.vz * h;
  b.y += b.vy * h;
  b.vy -= PULL * h;
  if (b.y <= BALL) {
    b.y = BALL;
    if (b.vy < -1.2) b.vy *= -0.55;
    else b.vy = 0;
    const l = Math.hypot(b.vx, b.vz),
      k = l ? Math.max(0, l - 3.0 * h - l * 0.42 * h) / l : 0;
    b.vx *= k;
    b.vz *= k;
  }
  return b;
}
// What the board says: minutes of 90, stopping at each half.
export const clockOf = (m) =>
  m.half === 0 ? Math.min(45, Math.floor((m.t / HALF) * 45)) : 45 + Math.min(45, Math.floor((m.t / HALF) * 45));
export class Match {
  constructor(r = Math.random) {
    this.r = r;
    this.score = [0, 0];
    this.half = 0;
    this.t = 0;
    this.state = 'kickoff';
    this.wait = 3;
    this.first = r() < 0.5 ? 0 : 1;
    this.with = this.first;
    this.ball = { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0 };
    this.last = 0;
    this.players = [];
    for (let t = 0; t < 2; t++)
      POSTS.forEach((p, i) => {
        const [x, z] = this.home(t, i, 0, 0);
        this.players.push({
          t,
          i,
          x,
          z,
          yaw: t ? -Math.PI / 2 : Math.PI / 2,
          v: 0,
          cool: 0,
          act: 'idle',
          pace: 0.92 + r() * 0.16,
        });
      });
  }
  // Which way a team plays. They change ends at half-time.
  way(t) {
    return (t === 0) === (this.half === 0) ? 1 : -1;
  }
  // Where a player should be while the ball is at (bx, bz).
  home(t, i, bx, bz) {
    const w = this.way(t),
      [a, b] = POSTS[i],
      k = (bx * w) / PITCH.x;
    if (i === 0) return [w * -PITCH.x * 0.955, clamp(bz * 0.22, -GOAL.half, GOAL.half)];
    return [
      clamp(w * (a + k * 0.46 + (k > 0 ? 0.05 : 0)) * PITCH.x, -PITCH.x + 1, PITCH.x - 1),
      clamp(b * PITCH.z * 0.9 + bz * 0.24, -PITCH.z + 1, PITCH.z - 1),
    ];
  }
  get over() {
    return this.state === 'over';
  }
  put(x, z) {
    Object.assign(this.ball, { x, z, y: BALL, vx: 0, vy: 0, vz: 0 });
  }
  // Somebody who is not in the match kicks the ball.
  poke(dx, dz, v, up = 1.2) {
    Object.assign(this.ball, kick([0, 0], [dx, dz], v, up));
    for (const p of this.players) p.cool = Math.max(p.cool, 0.5);
  }
  // Moves everything on. Returns what happened: ['whistle'], ['kick', player], ['goal', team], ['save', player], ['out'], ['half'], ['over'].
  step(h) {
    const out = [],
      b = this.ball,
      P = this.players;
    if (this.over) return out;
    this.wait -= h;
    if (this.state === 'play') {
      this.t += h;
      if (this.t >= HALF) {
        this.t = HALF;
        out.push(['whistle']);
        if (this.half) {
          this.state = 'over';
          out.push(['over']);
          for (const p of P) {
            p.act = 'shake';
            p.v = 0;
          }
          return out;
        }
        this.state = 'break';
        this.wait = BREAK;
        out.push(['half']);
      }
    } else if (this.wait <= 0) {
      if (this.state === 'break') {
        this.half = 1;
        this.t = 0;
        this.with = 1 - this.first;
        this.state = 'kickoff';
        this.wait = 4;
        this.put(0, 0);
      } else if (this.state === 'goal') {
        this.state = 'kickoff';
        this.wait = 4.5;
        this.put(0, 0);
      } else if (this.state === 'kickoff' || this.state === 'set') {
        if (this.state === 'kickoff') out.push(['whistle']);
        this.state = 'play';
      }
    }
    if (this.state === 'play' || this.state === 'goal') {
      const n = Math.ceil(h / 0.02);
      for (let i = 0; i < n; i++) {
        roll(b, h / n);
        if (this.state === 'play') {
          const e = this.border();
          if (e) {
            out.push(e);
            break;
          }
        } else if (Math.abs(b.x) > PITCH.x) {
          b.x = Math.sign(b.x) * Math.min(Math.abs(b.x), PITCH.x + 1.05);
          b.z = clamp(b.z, -GOAL.half + 0.1, GOAL.half - 0.1);
          b.vx *= 0.9;
        }
      }
    }
    // The nearest of each team goes for the ball; everybody else goes where they belong.
    const go = [null, null];
    for (const t of [0, 1]) {
      let m = 1e9;
      for (const p of P)
        if (p.t === t && (p.i || Math.abs(b.x - p.x) < 6)) {
          const l = Math.hypot(p.x - b.x - b.vx * 0.35, p.z - b.z - b.vz * 0.35) + (p.cool > 0 ? 4 : 0);
          if (l < m) {
            m = l;
            go[t] = p;
          }
        }
    }
    const start = this.state === 'kickoff' || this.state === 'break';
    for (const p of P) {
      p.cool -= h;
      let [x, z] = this.home(p.t, p.i, start ? 0 : b.x, start ? 0 : b.z),
        v = JOG;
      if (this.state === 'break') {
        x = p.t ? 3 + p.i * 0.9 : -3 - p.i * 0.9;
        z = -PITCH.z + 2 + (p.i % 2) * 1.1;
      } else if (start) {
        x = -this.way(p.t) * Math.max(1.2, Math.abs(x));
        if (p.t === this.with && p.i === 6) {
          x = -this.way(p.t) * 0.5;
          z = 0;
        }
        v = 4.6;
      } else if (this.state === 'goal') {
        if (p.t === this.last) {
          x = b.x - Math.sign(b.x) * (5 + p.i * 0.7);
          z = (p.i - 3) * 0.8;
          v = 4.8;
        }
      } else if (p === go[p.t] && (this.state === 'play' || p.t === this.with)) {
        x = b.x + b.vx * 0.3;
        z = b.z + b.vz * 0.3;
        v = RUN;
        if (this.state === 'set') {
          x -= this.way(p.t) * 0.45;
        }
      } else if (Math.hypot(x - p.x, z - p.z) > 6) v = 4.8;
      const dx = x - p.x,
        dz = z - p.z,
        l = Math.hypot(dx, dz),
        s = l < 0.35 ? 0 : Math.min(v * p.pace, l * 3);
      p.v += clamp(s - p.v, -14 * h, 9 * h);
      if (l > 0.05) {
        p.x += (dx / l) * Math.min(l, p.v * h);
        p.z += (dz / l) * Math.min(l, p.v * h);
      }
      p.to = p.v > 0.4 ? Math.atan2(dx, dz) : Math.atan2(b.x - p.x, b.z - p.z);
      p.act = this.state === 'goal' ? (p.t === this.last ? 'cheer' : 'idle') : 'idle';
    }
    // Nobody stands in anybody.
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const p = P[i],
          q = P[j],
          dx = q.x - p.x,
          dz = q.z - p.z,
          l = Math.hypot(dx, dz);
        if (l < 0.62 && l > 1e-4) {
          const k = (0.62 - l) / 2 / l;
          p.x -= dx * k;
          p.z -= dz * k;
          q.x += dx * k;
          q.z += dz * k;
        }
      }
    if (this.state === 'play')
      for (const p of P) {
        const l = Math.hypot(p.x - b.x, p.z - b.z);
        if (p.cool > 0 || b.y > (p.i ? 1.3 : 2.1) || l > (p.i ? 0.72 : 1.05)) continue;
        out.push(...this.touch(p));
        break;
      }
    return out;
  }
  border() {
    const b = this.ball,
      s = Math.sign(b.x);
    if (Math.abs(b.x) > PITCH.x && Math.abs(b.z) < GOAL.half && b.y < GOAL.high) {
      const t = this.way(0) === s ? 0 : 1;
      this.score[t]++;
      this.last = t;
      this.with = 1 - t;
      this.state = 'goal';
      this.wait = 6;
      b.vx *= 0.35;
      b.vz *= 0.35;
      return ['goal', t];
    }
    if (Math.abs(b.x) <= PITCH.x + 0.2 && Math.abs(b.z) <= PITCH.z + 0.2) return null;
    // Out: the others put it back, from the line or from in front of the goal.
    const end = Math.abs(b.x) > PITCH.x + 0.2,
      mine = this.way(0) === -s ? 0 : 1;
    this.with = end ? mine : 1 - this.last;
    this.put(
      end ? s * (PITCH.x - 4.5) : clamp(b.x, -PITCH.x + 2, PITCH.x - 2),
      end ? (b.z < 0 ? -3 : 3) : Math.sign(b.z) * (PITCH.z - 0.3),
    );
    this.state = 'set';
    this.wait = 1.8;
    return ['out'];
  }
  // Somebody has reached the ball: shoot, pass or run with it.
  touch(p) {
    const b = this.ball,
      r = this.r,
      w = this.way(p.t),
      gx = w * PITCH.x,
      d = Math.hypot(gx - b.x, b.z),
      foes = this.players.filter((q) => q.t !== p.t),
      near = Math.min(...foes.map((q) => Math.hypot(q.x - b.x, q.z - b.z))),
      fast = Math.hypot(b.vx, b.vz);
    const give = (x, z, v, up) => {
      Object.assign(b, kick([b.x, b.z], [x, z], v, up));
      this.last = p.t;
      p.cool = 0.7;
      return [['kick', p]];
    };
    if (p.i === 0 && this.last !== p.t && fast > 6) {
      if (r() < 0.3) {
        p.cool = 1;
        return [];
      }
      b.vx = b.vz = b.vy = 0;
      this.last = p.t;
      const q = this.players[p.t * 7 + 1 + Math.floor(r() * 5)];
      give(q.x, q.z, 14, 5);
      p.cool = 1.4;
      return [['save', p]];
    }
    if (p.i === 0) {
      const q = this.players[p.t * 7 + 1 + Math.floor(r() * 5)];
      return give(q.x, q.z, 15, 5);
    }
    if (d < 15 && Math.abs(b.z) < 11 && r() < 0.62) {
      const z = (r() * 2 - 1) * GOAL.half * 1.25;
      return give(gx, z, 15 + r() * 6, r() * 3.2);
    }
    const mates = this.players
      .filter((q) => q.t === p.t && q !== p && q.i)
      .map((q) => {
        const l = Math.hypot(q.x - b.x, q.z - b.z),
          free = Math.min(...foes.map((f) => Math.hypot(f.x - q.x, f.z - q.z)));
        return { q, l, s: (q.x - b.x) * w * 0.5 + free * 1.4 - Math.abs(l - 11) * 0.4 };
      })
      .filter((o) => o.l > 4 && o.l < 24)
      .sort((a, c) => c.s - a.s);
    if (mates.length && (near < 2.4 || r() < 0.24)) {
      const { q, l } = mates[r() < 0.75 ? 0 : Math.min(1, mates.length - 1)];
      return give(q.x + w * 1.5, q.z, Math.min(17, 6 + l * 0.72), l > 13 ? 3.4 : 0.4);
    }
    // Running with it: a little ahead every time.
    const dz = (b.z > 0 ? -1 : 1) * (d < 20 ? 0.5 : 0.1) + (r() - 0.5) * 0.8;
    Object.assign(b, kick([0, 0], [w, dz], p.v * 0.75 + 3.2, 0));
    const mine = this.last === p.t;
    this.last = p.t;
    p.cool = 0.16;
    return mine ? [] : [['kick', p]];
  }
}

// ---------- In the world ----------
// One seat of the stands: a shell on a foot, looking towards +z.
export function seatGeometry() {
  const G = [
      new THREE.BoxGeometry(0.44, 0.05, 0.4).translate(0, 0.42, 0.02),
      new THREE.BoxGeometry(0.44, 0.36, 0.05).rotateX(-0.16).translate(0, 0.62, -0.19),
      new THREE.BoxGeometry(0.1, 0.4, 0.1).translate(0, 0.2, -0.08),
    ].map((g) => g.toNonIndexed()),
    o = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'uv']) {
    const s = G[0].attributes[k].itemSize,
      a = new Float32Array(G.reduce((n, g) => n + g.attributes[k].array.length, 0));
    let i = 0;
    for (const g of G) {
      a.set(g.attributes[k].array, i);
      i += g.attributes[k].array.length;
    }
    o.setAttribute(k, new THREE.BufferAttribute(a, s));
  }
  return o;
}
const NOISE = [
  'Which one is ours? I like ours.',
  'They have only one ball. Could nobody buy a second?',
  'He kicked it away! He had it, and he kicked it away!',
  'I clap when the others clap. It has gone well so far.',
  "The one with the whistle is nobody's friend. I should like to be his friend.",
  'Why does nobody pick it up?',
  'It went into the net. That is what the net is for.',
  'My team is the one that is winning. It changes.',
];
export class Football {
  constructor(E) {
    this.E = E;
    this.m = null;
    this.people = [];
    this.g = null;
    this.heat = 0;
  }
  near(r = 95) {
    const p = this.E.player;
    return Math.hypot(p.x - MIDDLE.x, p.z - MIDDLE.z) < r;
  }
  at(x, z) {
    return [MIDDLE.x + x, MIDDLE.z + z];
  }
  // On the grass, in the player's own feet.
  get onPitch() {
    const p = this.E.player;
    return p.y < 0.8 && Math.abs(p.x - MIDDLE.x) < PITCH.x + 0.5 && Math.abs(p.z - MIDDLE.z) < PITCH.z + 0.5;
  }
  get inside() {
    const p = this.E.player;
    return Math.abs(p.x - MIDDLE.x) < OUT.x && Math.abs(p.z - MIDDLE.z) < OUT.z;
  }
  make() {
    if (this.g) return;
    const E = this.E,
      g = (this.g = new THREE.Group());
    g.name = 'Football';
    E.scene.add(g);
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const q = c.getContext('2d');
    q.fillStyle = '#f2f1ec';
    q.fillRect(0, 0, 128, 128);
    q.fillStyle = '#1b1d20';
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 5; j++) {
        q.beginPath();
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * TAU + j;
          q.lineTo((((i + 0.5 + (j % 2) * 0.5) * 32) % 140) + Math.cos(a) * 7, (j + 0.3) * 26 + Math.sin(a) * 7);
        }
        q.fill();
      }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    this.ball = new THREE.Mesh(
      new THREE.SphereGeometry(BALL, 20, 14),
      new THREE.MeshStandardMaterial({ map, roughness: 0.5 }),
    );
    this.ball.castShadow = true;
    g.add(this.ball);
    // The board over the eastern stand.
    this.canvas = document.createElement('canvas');
    this.canvas.width = 1024;
    this.canvas.height = 384;
    this.map = new THREE.CanvasTexture(this.canvas);
    this.map.colorSpace = THREE.SRGBColorSpace;
    const m = new THREE.MeshStandardMaterial({
        color: 0x111416,
        emissive: 0xffffff,
        emissiveMap: this.map,
        emissiveIntensity: 0.8,
        roughness: 0.6,
      }),
      dark = new THREE.MeshStandardMaterial({ color: 0x23282c, roughness: 0.7 });
    for (const s of [-1, 1]) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(11, 4.1), m);
      f.position.set(MIDDLE.x + s * (OUT.x - 9.1), 12.4, MIDDLE.z);
      f.rotation.y = (-s * Math.PI) / 2;
      const back = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.5, 11.4), dark);
      back.position.set(MIDDLE.x + s * (OUT.x - 8.85), 12.4, MIDDLE.z);
      g.add(f, back);
      for (const z of [-4, 4]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.25, 2, 0.25), dark);
        leg.position.set(MIDDLE.x + s * (OUT.x - 8.8), 10, MIDDLE.z + z);
        g.add(leg);
      }
    }
    this.crowdMesh();
    this.write();
  }
  // Several hundred who only sit, clap and jump up. They are drawn, nothing more: whoever is near the player is a real resident.
  crowdMesh() {
    const parts = [],
      add = (geo, x, y, z, part, rx = 0) => {
        geo.rotateX(rx);
        geo.translate(x, y, z);
        const n = geo.attributes.position.count;
        geo.setAttribute('part', new THREE.BufferAttribute(new Float32Array(n).fill(part), 1));
        parts.push(geo.toNonIndexed());
      };
    add(new THREE.CapsuleGeometry(0.155, 0.3, 4, 10), 0, 0.74, -0.02, 0);
    add(new THREE.SphereGeometry(0.125, 12, 9).scale(1, 1.12, 1), 0, 1.17, 0.01, 1);
    for (const k of [-1, 1]) {
      add(new THREE.SphereGeometry(0.05, 6, 5).scale(0.6, 1.4, 0.8), k * 0.135, 1.18, 0, 1);
      add(new THREE.CylinderGeometry(0.01, 0.012, 0.16, 5).rotateZ(-k * 0.4), k * 0.06, 1.36, 0, 1);
      add(new THREE.SphereGeometry(0.026, 6, 5), k * 0.095, 1.44, 0, 3);
      add(new THREE.CapsuleGeometry(0.075, 0.32, 3, 8), k * 0.09, 0.5, 0.2, 2, Math.PI / 2);
      add(new THREE.CapsuleGeometry(0.055, 0.32, 3, 8), k * 0.09, 0.24, 0.4, 2);
      add(new THREE.CapsuleGeometry(0.042, 0.26, 3, 7), k * 0.19, 0.86, 0.03, 4 + (k > 0 ? 0.5 : 0));
      add(new THREE.CapsuleGeometry(0.036, 0.22, 3, 7), k * 0.12, 0.76, 0.2, 5 + (k > 0 ? 0.5 : 0), 1.25);
    }
    const n = parts.reduce((a, g) => a + g.attributes.position.count, 0),
      geo = new THREE.BufferGeometry();
    for (const [k, s] of [
      ['position', 3],
      ['normal', 3],
      ['part', 1],
    ]) {
      const a = new Float32Array(n * s);
      let o = 0;
      for (const p of parts) {
        a.set(p.attributes[k].array, o);
        o += p.attributes[k].array.length;
      }
      geo.setAttribute(k, new THREE.BufferAttribute(a, s));
    }
    const all = [],
      num = (k) => {
        const x = Math.sin(k * 127.1 + 3.7) * 43758.5453;
        return x - Math.floor(x);
      };
    let i = 0;
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        for (const [u, v, y, yaw, side, r] of seats()) {
          i++;
          const home = a < 0;
          if (
            num(i) < 0.8 - 0.36 * Math.exp(-Math.hypot(u - (side === 'z' ? 0 : AXIS), v) * 0.03) &&
            num(i + 0.5) < 0.9
          )
            all.push([
              MIDDLE.x + a * u,
              0.16 + y,
              MIDDLE.z + b * v,
              side === 'z' ? (b > 0 ? Math.PI : 0) : a > 0 ? -Math.PI / 2 : Math.PI / 2,
              num(i * 1.7),
              home,
            ]);
        }
    this.sitting = all;
    this.wear = [];
    const mesh = (this.fans = new THREE.InstancedMesh(
        geo,
        (this.cloth = new THREE.MeshStandardMaterial({ roughness: 0.85 })),
        all.length,
      )),
      m = new THREE.Matrix4(),
      tone = new Float32Array(all.length * 3),
      SKIN = [0x8fd0a0, 0xb79be0, 0xe0a27a, 0x8fc4dc, 0xd9d08a, 0xe08fa8],
      WEAR = [0xd8d2c4, 0x3f7a5a, 0x7a4a9a, 0xe0a52c, 0x2a2e33, 0xb8a48a],
      C = new THREE.Color(),
      skin = new Float32Array(all.length * 3);
    all.forEach(([x, y, z, yaw, r, home], i) => {
      const s = 0.92 + r * 0.14;
      m.makeRotationY(yaw);
      m.scale(new THREE.Vector3(s, s, s));
      m.setPosition(x, y, z);
      mesh.setMatrixAt(i, m);
      C.set((r * 37) % 1 < 0.55 ? TEAMS[home ? 0 : 1].shirt : WEAR[Math.floor(((r * 71) % 1) * 6)]);
      tone.set([C.r, C.g, C.b], i * 3);
      C.set(SKIN[Math.floor(((r * 53) % 1) * 6)]);
      skin.set([C.r, C.g, C.b], i * 3);
      this.wear.push([tone[i * 3], tone[i * 3 + 1], tone[i * 3 + 2], ...skin.slice(i * 3, i * 3 + 3)]);
    });
    geo.setAttribute('wear', new THREE.InstancedBufferAttribute(tone, 3));
    geo.setAttribute('skin', new THREE.InstancedBufferAttribute(skin, 3));
    geo.setAttribute(
      'own',
      new THREE.InstancedBufferAttribute(
        Float32Array.from(all, (o) => o[4] + (o[5] ? 2 : 0)),
        1,
      ),
    );
    this.u = { uT: { value: 0 }, uJoy: { value: new THREE.Vector2() }, uClap: { value: 0 } };
    this.cloth.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, this.u);
      s.vertexShader =
        'attribute float part;attribute float own;attribute vec3 wear;attribute vec3 skin;uniform float uT,uClap;uniform vec2 uJoy;varying vec3 vWear;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `vec3 transformed=position;
 float me=fract(own),home=step(1.5,own),joy=mix(uJoy.y,uJoy.x,home),up=smoothstep(me*.5,me*.5+.35,joy),beat=uT*(6.+me*2.)+me*40.;
 float hop=up*abs(sin(beat*.62))*.16;vWear=part<.5?wear:part<1.5?skin:part<2.5?wear*.32+.02:part<3.5?wear:part<4.9?wear:skin;
 if(part>1.5&&part<2.5){float k=smoothstep(.62,.30,transformed.y);transformed.z=mix(transformed.z,transformed.z*.25,up);transformed.y=mix(transformed.y,transformed.y+ (transformed.y>.42?.30:0.),up);}
 else transformed.y+=.40*up;
 if(part>3.5){float s=fract(part)>.25?1.:-1.,c=max(uClap*step(me,.85),0.),a=up;transformed.x-=s*c*(1.-a)*step(4.9,part)*(.06+.05*sin(beat*1.6));transformed.y+=a*(part>4.9?.52:.22);transformed.z-=a*(part>4.9?.16:.02);}
 transformed.y+=hop;transformed.x+=sin(uT*(.6+me)+me*30.)*.012*step(.6,position.y);`,
        );
      s.fragmentShader =
        'varying vec3 vWear;\n' +
        s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb*=vWear;');
    };
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    this.g.add(mesh);
  }
  // As soon as the models are there, they are residents like everybody else (throng.js).
  real() {
    const T = this.E.life.throng;
    if (this.stands || !T.designs[0] || !T.designs[1]) return;
    const m = new THREE.Matrix4(),
      v = new THREE.Vector3(),
      C = (r, g, b) => new THREE.Color(r, g, b),
      EYES = [0xd98a10, 0x6fae3a, 0x3a9ab0, 0xc25a3a].map((h) => new THREE.Color(h)),
      SHORTS = [0x2a3550, 0x6a5a44, 0x23262a, 0x7a7466].map((h) => new THREE.Color(h));
    this.stands = T.stands(
      this.E,
      this.g,
      this.sitting.map(([x, y, z, yaw, r, home], i) => {
        const k = 0.92 + r * 0.14,
          w = this.wear[i],
          shirt = C(w[0], w[1], w[2]),
          b = build(r * 100, {});
        m.makeRotationY(yaw);
        m.scale(v.set(k, k, k));
        m.setPosition(x, y, z);
        return {
          m: m.toArray(),
          me: r,
          home,
          look: (r * 19) % 1 < 0.5 ? 1 : 0,
          off: this.sitting[i].off,
          skin: C(w[3], w[4], w[5]),
          top: shirt,
          bottom: SHORTS[Math.floor(((r * 91) % 1) * 4)],
          hair: shirt.clone().lerp(C(1, 1, 1), 0.35),
          eye: EYES[Math.floor(((r * 67) % 1) * 4)],
          print: (r * 37) % 1 < 0.55 ? 1 : Math.floor(((r * 83) % 1) * 5),
          build: b,
        };
      }),
    );
    this.fans.visible = false;
  }
  write(next = '') {
    const g = this.canvas.getContext('2d'),
      m = this.m;
    g.fillStyle = '#0a0d0f';
    g.fillRect(0, 0, 1024, 384);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (!m) {
      g.fillStyle = '#ffcf6a';
      g.font = '700 84px sans-serif';
      g.fillText('SUNBREAK FIELD', 512, 130);
      g.font = '600 50px sans-serif';
      g.fillStyle = '#cfd8da';
      g.fillText(next || 'THE GRASS IS RESTING', 512, 260, 980);
    } else {
      TEAMS.forEach((T, i) => {
        const x = i ? 790 : 234;
        g.fillStyle = '#' + T.shirt.toString(16).padStart(6, '0');
        g.fillRect(x - 150, 34, 300, 14);
        g.fillStyle = '#e9eeee';
        g.font = '700 78px sans-serif';
        g.fillText(T.short, x, 108);
        g.fillStyle = '#ffcf6a';
        g.font = '800 170px sans-serif';
        g.fillText(m.score[i], x, 255);
      });
      g.fillStyle = '#8fe3a0';
      g.font = '700 92px sans-serif';
      g.fillText(clockOf(m) + "'", 512, 250);
      g.font = '600 38px sans-serif';
      g.fillStyle = '#9fb0b4';
      g.fillText(
        m.over
          ? 'THE END'
          : m.state === 'break'
            ? 'A PAUSE'
            : m.state === 'goal'
              ? 'IT IS IN'
              : m.half
                ? 'PART TWO'
                : 'PART ONE',
        512,
        345,
      );
    }
    this.map.needsUpdate = true;
  }
  begin() {
    this.stop();
    this.make();
    const E = this.E,
      L = E.life;
    this.m = new Match();
    this.heat = 0.3;
    this.joy = [0, 0];
    this.m.players.forEach((p, k) => {
      const T = TEAMS[p.t],
        q = L.person({ role: 'Footballer', six: 0 });
      q.top.set(p.i ? T.shirt : p.t ? 0xe0b02c : 0x3a8a5a);
      q.sleeve.copy(q.top);
      q.bottom.set(T.shorts);
      q.shin.copy(q.skin);
      q.over = null;
      q.number = p.i === 0 ? 1 : p.i + 3;
      this.join(q, p);
    });
    const ref = (this.ref = { x: 2, z: -3, v: 0, to: 0, act: 'idle' }),
      q = L.person({ role: 'Footballer', six: 0 });
    q.top.set(0x17191b);
    q.sleeve.copy(q.top);
    q.bottom.set(0x17191b);
    q.number = 0;
    this.join(q, ref);
    this.said = 6;
    this.write();
    this.shown = -1;
  }
  join(q, p) {
    Object.assign(q, { hat: null, over: null, coat: null, skirt: null, print: 0, extra: 0, kid: false });
    const [x, z] = this.at(p.x, p.z);
    Object.assign(q, {
      x,
      z,
      y: GRASS,
      yaw: p.yaw || 0,
      state: 'beam',
      act: 'idle',
      game: this,
      jog: true,
      bag: null,
      dog: null,
      ball: p,
      ch: this.E.chunkAt(MIDDLE.x - 1, MIDDLE.z + 1),
      room: null,
      sport: true,
    });
    this.people.push(q);
  }
  stop() {
    const L = this.E.life;
    for (const p of this.people)
      if (L.people.includes(p)) {
        p.game = p.ball = null;
        p.jog = false;
        if (p.state === 'beam') L.remove(p);
      }
    this.people = [];
    for (const p of this.fanList || []) if (L.people.includes(p) && p.state === 'beam') L.remove(p);
    this.fanList = [];
    this.m = null;
    if (this.g) {
      this.write();
      this.fans.visible = false;
      if (this.stands) this.stands.group.visible = false;
    }
  }
  // Real residents on the seats round the player, so that nobody drawn is ever close.
  fill() {
    const E = this.E,
      L = E.life,
      pl = E.player,
      h = standAt(pl.x - MIDDLE.x, pl.z - MIDDLE.z),
      L0 = (this.fanList ||= []);
    for (const p of L0.slice())
      if (!L.people.includes(p) || p.state !== 'beam') L0.splice(L0.indexOf(p), 1);
      else if (Math.hypot(p.x - pl.x, p.z - pl.z) > 16 && !L.inView(p)) {
        L.remove(p);
        L0.splice(L0.indexOf(p), 1);
        this.show(p.seat, true);
      }
    if (h === null && !this.inside) return;
    let n = 0;
    for (let i = 0; i < this.sitting.length && n < 2 && L0.length < 20 && L.people.length < L.max - 4; i++) {
      const s = this.sitting[i],
        d = Math.hypot(s[0] - pl.x, s[2] - pl.z);
      if (d > 9 || s.off) continue;
      const p = L.person({ six: 0, kid: s[4] < 0.12 });
      p.top.set(TEAMS[s[5] ? 0 : 1].shirt);
      Object.assign(p, {
        x: s[0] + Math.sin(s[3]) * 0.08,
        y: s[1],
        z: s[2] + Math.cos(s[3]) * 0.08,
        yaw: s[3],
        state: 'beam',
        act: 'watch',
        spot: { h: 0.46, x: s[0], y: s[1], z: s[2] },
        seat: i,
        dist: d,
        ch: E.chunkAt(pl.x, pl.z),
        room: null,
        bag: null,
        dog: null,
        game: null,
        fan: s[5] ? 0 : 1,
      });
      L0.push(p);
      this.show(i, false);
      n++;
    }
  }
  show(i, on) {
    const s = this.sitting[i];
    if (!s) return;
    s.off = !on;
    this.stands?.show(i, on);
    const m = new THREE.Matrix4();
    if (on) {
      const k = 0.92 + s[4] * 0.14;
      m.makeRotationY(s[3]);
      m.scale(new THREE.Vector3(k, k, k));
      m.setPosition(s[0], s[1], s[2]);
    } else m.makeScale(0, 0, 0);
    this.fans.setMatrixAt(i, m);
    this.fans.instanceMatrix.needsUpdate = true;
  }
  say() {
    const L = (this.fanList || []).filter((p) => Math.hypot(p.x - this.E.player.x, p.z - this.E.player.z) < 8);
    if (!L.length) return;
    const p = L[Math.floor(Math.random() * L.length)];
    this.E.caption(
      { name: p.name, what: 'Watching the football', line: NOISE[Math.floor(Math.random() * NOISE.length)] },
      3.4,
    );
  }
  // Whoever gets to the ball may kick it, invited or not.
  foot() {
    const E = this.E,
      pl = E.player,
      b = this.m ? this.m.ball : this.lone,
      [x, z] = this.at(b.x, b.z);
    if ((this.kicked -= 1 / 60) > 0 || pl.y > 0.8 || E.getVehicle() || Math.hypot(pl.x - x, pl.z - z) > 0.62 || b.y > 1)
      return false;
    const v = Math.min(15, 4 + E.life.around * 1.6 || 6),
      dx = -Math.sin(pl.yaw),
      dz = -Math.cos(pl.yaw);
    this.kicked = 0.5;
    if (this.m) this.m.poke(dx, dz, v);
    else Object.assign(b, kick([0, 0], [dx, dz], v, 1.6));
    E.sound('punch', 0.35, [x, z, 0.2]);
    return true;
  }
  // Returns 'over' on the frame the match ends, or 'goal' if the player put it in while nobody played.
  update(dt) {
    const E = this.E,
      m = this.m;
    let end = null;
    if (!this.near()) {
      if (this.g) this.g.visible = false;
      return m ? this.far(dt) : null;
    }
    this.make();
    this.g.visible = true;
    this.u.uT.value += dt;
    if (this.stands) this.stands.u.uT.value = this.u.uT.value;
    this.kicked ??= 0;
    const b = m ? m.ball : (this.lone ||= { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0 });
    if (E.life && !m) {
      const n = Math.ceil(dt / 0.02);
      if (Math.abs(b.vx) + Math.abs(b.vz) + b.vy > 0.02 || b.y > BALL) for (let i = 0; i < n; i++) roll(b, dt / n);
      if (Math.abs(b.x) > PITCH.x && !b.in) {
        if (Math.abs(b.z) < GOAL.half && b.y < GOAL.high) {
          b.in = true;
          b.vx *= 0.2;
          b.vz *= 0.2;
          end = 'goal';
          this.back = 3;
        }
      }
      if ((Math.abs(b.x) > PITCH.x + 1.05 && b.in) || Math.abs(b.x) > PITCH.x + 2.5 || Math.abs(b.z) > PITCH.z + 3) {
        b.vx = b.vz = 0;
        this.back ??= 2;
      }
      if (this.back > 0 && (this.back -= dt) <= 0) {
        this.lone = null;
        this.back = undefined;
      }
    }
    this.foot();
    if (m) this.real();
    this.fans.visible = !!m && !this.stands;
    if (this.stands) {
      this.stands.group.visible = !!m;
      if (m) this.stands.update(E.player.x, E.player.z);
    }
    if (m) {
      for (const e of m.step(Math.min(dt, 0.06))) {
        const [x, z] = this.at(m.ball.x, m.ball.z),
          n = E.nearness(x, z);
        if (e[0] === 'kick') E.sound('punch', 0.3 * n, [x, z, 0.3]);
        else if (e[0] === 'whistle') E.sound('whistle', 0.8 * n, [MIDDLE.x, MIDDLE.z, 1.5]);
        else if (e[0] === 'goal') {
          this.joy[e[1]] = 1;
          this.joy[1 - e[1]] = 0.25;
          this.heat = 1;
          E.sound('applause', 1.3 * E.nearness(E.player.x, E.player.z) * (this.inside ? 1 : 0.4), [
            MIDDLE.x,
            MIDDLE.z,
            4,
          ]);
          if (this.near(70))
            E.notify(
              'It is in the net! ' + TEAMS[0].name + ' ' + m.score[0] + ' · ' + TEAMS[1].name + ' ' + m.score[1],
            );
          this.write();
        } else if (e[0] === 'save') {
          this.heat = 0.8;
          E.sound('applause', 0.5 * n, [x, z, 2]);
        } else if (e[0] === 'half') {
          this.write();
        } else if (e[0] === 'over') {
          this.write();
          end = 'over';
        }
      }
      const min = clockOf(m);
      if (min !== this.shown) {
        this.shown = min;
        this.write();
      }
      for (let i = 0; i < 2; i++) this.joy[i] = Math.max(0, this.joy[i] - dt * 0.16);
      this.heat = Math.max(0.12, this.heat - dt * 0.1);
      this.u.uJoy.value.set(this.joy[0], this.joy[1]);
      this.u.uClap.value = this.heat > 0.55 ? 1 : 0;
      if (this.stands) {
        this.stands.u.uJoy.value.copy(this.u.uJoy.value);
        this.stands.u.uClap.value = this.u.uClap.value;
      }
      const ref = this.ref,
        rx = m.ball.x * 0.8,
        rz = m.ball.z * 0.7 - 4.5,
        l = Math.hypot(rx - ref.x, rz - ref.z);
      ref.v = l < 1.2 ? 0 : Math.min(4.4, l);
      if (ref.v) {
        ref.x += ((rx - ref.x) / l) * ref.v * dt;
        ref.z += ((rz - ref.z) / l) * ref.v * dt;
      }
      ref.to = ref.v > 0.4 ? Math.atan2(rx - ref.x, rz - ref.z) : Math.atan2(m.ball.x - ref.x, m.ball.z - ref.z);
      for (const q of this.people) {
        const p = q.ball;
        if (q.state !== 'beam' || !p) continue;
        const [x, z] = this.at(p.x, p.z);
        q.x = x;
        q.z = z;
        q.y = GRASS;
        q.v = p.v;
        q.speed = Math.max(1.2, p.v);
        tread(q, dt);
        q.yaw = turning(q.yaw, p.to || 0, dt, 10, 9);
        q.act = p.act;
        q.dist = Math.hypot(x - E.player.x, z - E.player.z);
      }
      for (const p of this.fanList || []) p.act = this.joy[p.fan] > 0.3 ? 'cheer' : this.heat > 0.55 ? 'clap' : 'watch';
      if ((this.wait = (this.wait || 0) - dt) <= 0) {
        this.wait = 0.12;
        this.fill();
      }
      if ((this.said -= dt) <= 0) {
        this.said = 9 + Math.random() * 9;
        if (this.inside) this.say();
      }
    }
    const [x, z] = this.at(b.x, b.z);
    this.ball.rotation.z -= (b.vx * dt) / BALL;
    this.ball.rotation.x += (b.vz * dt) / BALL;
    this.ball.position.set(x, GRASS + b.y, z);
    return end;
  }
  // Nobody looks: it goes on all the same.
  far(dt) {
    let end = null;
    for (const e of this.m.step(Math.min(dt, 0.1))) if (e[0] === 'over') end = 'over';
    return end;
  }
}
const AXIS = 36;
