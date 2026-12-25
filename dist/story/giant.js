// Upper Management: a resident of the same kind as Bob, only a hundred and more metres tall. He inspects the city in the afternoon and steps over the houses.
// Pure: foothold(), Strider (where six enormous feet stand), allowed(), visiting(), record(). Colossus draws him, Giant connects him to the game: visits, climbing up a leg, riding on his hat, stamping.
import * as THREE from '../vendor/three/three.module.min.js';
import { Hexapod } from '../people/resident.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (k) => k * k * (3 - 2 * k),
  wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  KEY = 'human-imposter-giant-v1',
  Y = V(0, 1, 0),
  X = V(1, 0, 0),
  Z = V(0, 0, 1);
const CELL = 54,
  HALF = CELL / 2;
export const S = 170,
  HIGH = 0.375,
  REACH = 52,
  SPEED = { visit: 9, call: 24, walk: 15, run: 26 },
  CRUSH = 5.5; // metres to one unit of the model, height of the hips in those units, how far from him he can stamp, metres a second, how wide a foot treads
// Where the feet rest around him, in units of the model: left front, middle, rear, then right.
export const HOMES = [1, -1].flatMap((k) =>
  [
    [0.2, 0.21, 0],
    [0.27, -0.05, 1],
    [0.2, -0.27, 0],
  ].map(([x, z, g]) => ({ x: x * k, z, group: k > 0 ? g : 1 - g })),
);
// The nearest spot in the middle of a street: he is careful where he puts his feet.
export function foothold(x, z) {
  const a = Math.round((x - HALF) / CELL) * CELL + HALF,
    b = Math.round((z - HALF) / CELL) * CELL + HALF;
  return Math.abs(a - x) < Math.abs(b - z) ? [a, z] : [x, b];
}
// The embassy's hill is not for him.
export const allowed = (x, z) => !(Math.abs(x) < 3.5 * CELL + 62 && z > 3.5 * CELL - 70 && z < 10.5 * CELL + 62);
export const visiting = (h) => h >= 15 && h < 18;
export const record = (o) => ({ own: !!o?.own, stamps: Math.max(0, o?.stamps | 0) });
export class Strider {
  constructor() {
    this.feet = HOMES.map((h) => ({
      x: 0,
      y: 0,
      z: 0,
      k: 1,
      fx: 0,
      fy: 0,
      fz: 0,
      tx: 0,
      ty: 0,
      tz: 0,
      T: 1,
      lift: 0,
      top: 0,
      slam: false,
      group: h.group,
    }));
    this.stamp = null;
  }
  home(i, b) {
    const h = HOMES[i],
      s = Math.sin(b.yaw),
      c = Math.cos(b.yaw);
    return [b.x + (h.x * c + h.z * s) * S, b.z + (h.z * c - h.x * s) * S];
  }
  plant(b, ground) {
    this.feet.forEach((f, i) => {
      [f.x, f.z] = foothold(...this.home(i, b));
      f.y = ground(f.x, f.z);
      f.k = 1;
      f.lift = 0;
      f.slam = false;
    });
    this.stamp = null;
  }
  step(f, x, z, ground, T, top, slam = false) {
    Object.assign(f, { k: 0, fx: f.x, fy: f.y, fz: f.z, tx: x, tz: z, ty: ground(x, z), T, top, slam });
  }
  // b: {x,z,yaw}, v: {x,z,w}, metres and radians a second. Returns the feet that came down.
  update(dt, b, v, ground) {
    const down = [],
      F = this.feet,
      sp = Math.hypot(v.x, v.z),
      T = clamp(2.2 - sp * 0.048, 1.05, 2.2);
    let up = false;
    F.forEach((f, i) => {
      if (f.k >= 1) return;
      f.k = Math.min(1, f.k + dt / f.T);
      const k = smooth(f.slam ? Math.min(1, f.k * 1.5) : f.k),
        h = f.slam
          ? Math.sin(Math.PI * Math.min(1, f.k < 0.66 ? f.k / 1.32 : 0.5 + (f.k - 0.66) / 0.68))
          : Math.sin(Math.PI * f.k ** 0.85);
      f.x = f.fx + (f.tx - f.fx) * k;
      f.z = f.fz + (f.tz - f.fz) * k;
      f.lift = h * f.top;
      f.y = f.fy + (f.ty - f.fy) * k + f.lift;
      if (f.k < 1) up = true;
      else {
        f.y = f.ty;
        f.lift = 0;
        down.push(i);
      }
    });
    if (up || down.length) return down; // whoever asked must see how a foot landed before it is lifted again
    if (this.stamp) {
      const { x, z } = this.stamp;
      let n = 0,
        d = 1e9;
      F.forEach((f, i) => {
        const h = this.home(i, b),
          q = Math.hypot(h[0] - x, h[1] - z);
        if (q < d) {
          d = q;
          n = i;
        }
      });
      this.stamp = null;
      this.step(F[n], x, z, ground, 1.35, 0.34 * S, true);
      return down;
    }
    const off = [0, 0],
      now = F.map((f, i) => {
        const [x, z] = foothold(...this.home(i, b)),
          e = Math.hypot(f.x - x, f.z - z);
        off[f.group] = Math.max(off[f.group], e);
        return e;
      }),
      g = off[0] >= off[1] ? 0 : 1,
      far = Math.max(6, sp * T * 0.5);
    if (off[g] <= far) return down;
    const lead = T * 1.45,
      a = { x: b.x + v.x * lead, z: b.z + v.z * lead, yaw: b.yaw + v.w * lead };
    F.forEach((f, i) => {
      if (f.group !== g || now[i] < far * 0.3) return;
      const [x, z] = foothold(...this.home(i, a));
      this.step(f, x, z, ground, T, 0.165 * S);
    });
    return down;
  }
  get standing() {
    return this.feet.filter((f) => f.k >= 1).length;
  }
}
// ---------- What he looks like ----------
const HAT = [0, 0.052, -0.012]; // where the brim sits, from the joint of the head
function hat() {
  const P = (L, c, rough) => {
      const g = new THREE.LatheGeometry(
        L.map((p) => new THREE.Vector2(...p)),
        64,
      );
      g.scale(1, 1, 1.18);
      return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: rough }));
    },
    g = new THREE.Group();
  g.add(
    P(
      [
        [0, -0.004],
        [0.085, -0.006],
        [0.112, 0.004],
        [0.115, 0.008],
        [0.111, 0.009],
        [0.086, 0.002],
        [0.074, 0.002],
        [0.073, 0.03],
        [0.068, 0.052],
        [0.055, 0.068],
        [0.03, 0.076],
        [0, 0.077],
      ],
      0x2a2624,
      0.95,
    ),
    P(
      [
        [0.0745, 0.002],
        [0.0755, 0.004],
        [0.075, 0.018],
        [0.0735, 0.02],
      ],
      0x7a1f26,
      0.6,
    ),
  );
  g.position.set(...HAT);
  for (const m of g.children) m.frustumCulled = false;
  return g;
}
export class Colossus extends Hexapod {
  // Everything is placed from g: {x,z,yaw,high,feet,nod,turn,lean,roll,wave}.
  stand(g, dt, t) {
    const B = this.B,
      G = this.group,
      q = this.q2,
      p = (this.at0 ||= { x: 0, y: 0, z: 0 });
    this.S = S;
    p.x = g.x;
    p.z = g.z;
    this.q2x ||= V();
    this.la ||= V();
    this.lb ||= V();
    this.ln ||= V();
    this.pel ||= new THREE.Quaternion();
    this.top ||= new THREE.Quaternion();
    this.face ||= new THREE.Quaternion();
    this.yawI.setFromAxisAngle(Y, -g.yaw);
    G.position.set(g.x, 0, g.z);
    G.quaternion.setFromAxisAngle(Y, g.yaw);
    G.scale.setScalar(S);
    const pel = this.pel.setFromAxisAngle(X, g.lean).multiply(q.setFromAxisAngle(Z, g.roll)),
      chest = this.top
        .setFromAxisAngle(Y, g.turn * 0.35)
        .multiply(q.setFromAxisAngle(X, g.lean * 1.6 - 0.14))
        .multiply(q.setFromAxisAngle(Z, -g.roll * 0.7)),
      nod = this.face.setFromAxisAngle(Y, g.turn).multiply(q.setFromAxisAngle(X, g.nod));
    B.pelvis.o.position.set(0, g.high + Math.sin(t * 0.7) * 0.002, B.pelvis.pos.z);
    this.goal('pelvis', pel);
    for (const [n, k] of [
      ['spine_01', 0.35],
      ['spine_02', 0.7],
      ['spine_03', 1],
    ])
      this.goal(n, q.slerpQuaternions(pel, chest, k));
    this.goal('neck', q.slerpQuaternions(chest, nod, 0.5));
    this.goal('head', nod);
    this.legs.forEach((L, i) => {
      const f = g.feet[i],
        n = L.names,
        foot = this.at.set(f.x, f.y, f.z);
      this.inside(foot, p);
      const hip = this.joint(B[n[0]], this.pole.clone()),
        way = wrap(Math.atan2(foot.x - hip.x, foot.z - hip.z) - L.way),
        b = B[n[2]],
        toe = (b.goal ||= new THREE.Quaternion()).setFromAxisAngle(Y, clamp(way, -1.1, 1.1));
      if (f.lift > 0)
        toe.multiply(
          q.setFromAxisAngle(this.w.set(Math.cos(L.way), 0, -Math.sin(L.way)), Math.min(0.5, (f.lift / S) * 3)),
        );
      foot.add(this.w.copy(L.up).applyQuaternion(toe));
      this.pole.set(L.k * 0.75 * Math.abs(Math.sin(L.way + way)), 1.25, 0.45 * Math.cos(L.way + way));
      this.limb(L, n, hip, foot);
    });
    for (const A of this.arms) {
      const s = A.s,
        k = A.k,
        from = this.joint(B['upperarm' + s], V()),
        to = this.at.copy(A.hang),
        w = k > 0 ? 0 : g.wave;
      to.z += Math.sin(t * 0.8 + k * 1.5) * 0.025 * (0.4 + g.pace);
      to.x += k * 0.015;
      if (w > 0) to.lerp(this.w.set(k * 0.2, 0.12 + Math.sin(t * 3) * 0.01, 0.12 + Math.sin(t * 3) * 0.03), w);
      to.add(from);
      this.pole.set(k * 0.9, 0.15 - w * 0.6, -0.75).applyQuaternion(chest);
      this.limb(A, ['upperarm' + s, 'lowerarm' + s], from, to);
      const hb = B['hand' + s];
      (hb.goal ||= new THREE.Quaternion()).copy(chest);
      if (w > 0) hb.goal.multiply(q.setFromAxisAngle(Z, (2.7 + Math.sin(t * 3) * 0.3) * w * -k));
      (B['fingers' + s].goal ||= new THREE.Quaternion())
        .copy(hb.goal)
        .multiply(q.setFromAxisAngle(X, -0.12 - 0.06 * Math.sin(t * 0.6 + k)));
    }
    const set = (n, b, x, y, z) => {
      const o = B[n];
      (o.goal ||= new THREE.Quaternion()).copy(b).multiply(q.setFromAxisAngle(X, x));
      if (y) o.goal.multiply(q.setFromAxisAngle(Y, y));
      if (z) o.goal.multiply(q.setFromAxisAngle(Z, z));
    };
    for (const [s, k] of [
      ['_l', 1],
      ['_r', -1],
    ]) {
      set('claw' + s, B.spine_01.goal, Math.sin(t * 0.5 + k) * 0.08, k * Math.sin(t * 0.4 + k * 2) * 0.1, 0);
      set('nip' + s, B['claw' + s].goal, Math.sin(t * 0.9 + k) * 0.14, 0, 0);
      set('antenna' + s, nod, -g.pace * 0.18 + Math.sin(t * 0.6 + k) * 0.07, 0, k * Math.sin(t * 0.45 + k) * 0.07);
      set('tendril' + s, nod, Math.sin(t * 0.7 + k) * 0.12, 0, Math.sin(t * 0.5 + k * 2) * 0.09);
      set('plume' + s, chest, g.pace * 0.25 + Math.sin(t * 0.5 + k) * 0.08, 0, 0);
    }
    this.pose();
  }
}
// ---------- Visits, climbing, riding ----------
const SAY = [
  'Upper Management is visiting the city today. Please look busy. Please do not be underneath.',
  'Upper Management has asked where the ground floor went. It is where it always was.',
  'Upper Management thanks you for your short stature.',
  'Residents who have been stepped on may apply for a commendation.',
];
export class Giant {
  constructor(E) {
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.log = record(o);
    this.E = E;
    this.state = 'away';
    this.on = null;
    this.walk = new Strider();
    this.b = {
      x: 0,
      z: 0,
      yaw: 0,
      high: HIGH,
      nod: 0.1,
      turn: 0,
      lean: 0,
      roll: 0,
      wave: 0,
      pace: 0,
      feet: this.walk.feet,
    };
    this.v = { x: 0, z: 0, w: 0 };
    this.t = 0;
    this.rest = 10;
    this.done = false;
    this.leg = 0;
    this.s = 0;
    this.outside = false;
    this.want = 0;
    this.quake = null;
    this.eye = V();
    this.spot = V();
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.log));
    } catch {}
  }
  get here() {
    return this.state !== 'away';
  }
  get riding() {
    return this.on === 'ride';
  }
  get model() {
    return this.E.life.crowd.models[3];
  }
  ground = (x, z) => Math.max(0, this.E.groundAt(x, z, 40));
  get heart() {
    const p = this.E.player;
    return [
      p.x,
      Math.abs(p.x) < 3.5 * CELL + 62 && p.z > 3.5 * CELL - 70 && p.z < 10.5 * CELL + 62 ? 3.5 * CELL - 75 : p.z,
    ];
  } // where he goes when the player is near this place
  refuse() {
    const E = this.E;
    if (!this.model) return 'He is not available';
    if (E.fold.on) return 'He does not fit into a folded city';
    if (E.flight.high) return 'He is tall, but not that tall';
    return null;
  }
  build() {
    if (this.body) return;
    const E = this.E,
      b = (this.body = new Colossus(E.scene, this.model)),
      white = new THREE.Color(1, 1, 1);
    b.wear({ original: true, skin: white, top: white, bottom: white, hair: white, eye: white, seed: 1 });
    this.hat = hat();
    b.B.head.o.add(this.hat);
    for (const m of b.bodies) m.castShadow = true;
    for (const m of this.hat.children) m.castShadow = true;
    E.prepare(b.group);
  }
  // He walks in out of the haze, from the north half, so that he never has to cross the embassy's hill.
  arrive(called) {
    const [x, z] = this.heart,
      b = this.b;
    this.build();
    let a = 0,
      far = called ? 300 : 400;
    for (let i = 0; i < 20; i++) {
      a = Math.PI + (Math.random() - 0.5) * 2.6;
      if (allowed(x + Math.sin(a) * far, z + Math.cos(a) * far)) break;
    }
    b.x = x + Math.sin(a) * far;
    b.z = z + Math.cos(a) * far;
    b.yaw = a + Math.PI;
    this.v.x = this.v.z = this.v.w = 0;
    this.walk.plant(b, this.ground);
    this.state = 'come';
    this.called = called;
    this.stops = 0;
    this.wait = 0;
    this.aim();
    this.body.group.visible = true;
    this.E.sound('good');
  }
  aim() {
    const [x, z] = this.heart,
      b = this.b,
      d = Math.hypot(b.x - x, b.z - z) || 1,
      near = this.stops % 2 && !this.called ? 95 : 38,
      a = this.stops && !this.called ? Math.random() * 6.28 : Math.atan2(b.x - x, b.z - z);
    let gx = x + Math.sin(a) * Math.min(d, near),
      gz = z + Math.cos(a) * Math.min(d, near);
    if (!allowed(gx, gz)) gz = 3.5 * CELL - 75;
    this.to = [gx, gz];
  }
  call() {
    const no = this.log.own ? this.refuse() : 'You have not met him yet';
    if (no) {
      this.E.notify(no);
      return;
    }
    if (this.on) return;
    this.called = true;
    this.E.flight.zap(70, 48, 1.8, 0.12, 'sawtooth');
    if (this.here) {
      this.state = 'come';
      this.stops = 0;
      this.aim();
      this.E.notify('He has heard you');
    } else {
      this.arrive(true);
      this.E.notify('Upper Management is on the way. Look up.');
    }
  }
  vanish() {
    this.drop();
    this.state = 'away';
    this.rest = 30;
    if (this.body) this.body.group.visible = false;
  }
  // ---- Getting on
  foot() {
    const p = this.E.player;
    if (!this.here || this.on || p.y > 4 || p.y < -1 || this.E.insideBuilding()) return -1;
    let n = -1,
      d = 10.5;
    this.walk.feet.forEach((f, i) => {
      const q = Math.hypot(f.x - p.x, f.z - p.z);
      if (f.k >= 1 && q < d) {
        d = q;
        n = i;
      }
    });
    return n;
  }
  hint() {
    return this.foot() >= 0 ? 'E · Climb Upper Management' : null;
  }
  interact() {
    const n = this.foot();
    if (n < 0) return false;
    const E = this.E,
      f = this.walk.feet[n];
    this.on = 'climb';
    this.lens(0.3, 760);
    this.leg = n;
    this.s = 0.01;
    this.felt = 0;
    this.quake = null;
    if (E.squad.up.length) E.squad.give('hold');
    E.keys.clear();
    document.body.classList.add('giant');
    E.player.yaw = Math.atan2(E.player.x - f.x, E.player.z - f.z);
    E.player.pitch = 0.25;
    E.player.grounded = false;
    this.want = 30;
    E.sound('climb');
    E.notify(E.thumbs() ? 'Push the stick up to climb · Interact lets go' : 'W climbs · S climbs down · E lets go');
    return true;
  }
  // Way up: along the leg, over his back, on to the hat. Every corner of it is a point in the world.
  way() {
    const B = this.body.B,
      L = this.body.legs[this.leg],
      f = this.walk.feet[this.leg],
      b = this.b,
      s = Math.sin(b.yaw),
      c = Math.cos(b.yaw),
      W = (n) => V().setFromMatrixPosition(B[n].o.matrixWorld),
      P = (this.path ||= []),
      back = (v, y, z) => v.add(V(s * z, y, c * z).multiplyScalar(S)),
      o = V(f.x - b.x, 0, f.z - b.z).normalize(),
      off = (v, r, y) => v.addScaledVector(o, r * S).setY(v.y + y * S);
    P[0] = off(V(f.x, f.y, f.z), 0.03, 0.004);
    P[1] = off(W(L.names[2]), 0.035, 0);
    P[2] = off(W(L.names[1]), 0.026, 0.036);
    P[3] = off(W(L.names[0]), 0.03, 0.085);
    P[4] = back(W('pelvis'), 0.13, -0.095);
    P[5] = back(W('spine_03'), 0.105, -0.075);
    P[6] = back(W('neck'), 0.075, -0.03);
    P[7] = V(0, 0.077, 0).applyMatrix4(this.hat.matrixWorld);
    P[8] = V(0, 0.01, 0.131).applyMatrix4(this.hat.matrixWorld);
    return P;
  }
  long() {
    const P = this.way();
    let l = 0;
    for (let i = 1; i < P.length; i++) l += P[i].distanceTo(P[i - 1]);
    return l;
  }
  along(k, out) {
    const P = this.path;
    let l = 0;
    const D = [];
    for (let i = 1; i < P.length; i++) l += D[i] = P[i].distanceTo(P[i - 1]);
    let r = clamp(k) * l;
    for (let i = 1; i < P.length; i++) {
      if (r <= D[i] || i === P.length - 1) return out.lerpVectors(P[i - 1], P[i], clamp(r / D[i]));
      r -= D[i];
    }
    return out.copy(P[0]);
  }
  // From game.js, instead of walking.
  move(dt, ahead, side) {
    const E = this.E,
      p = E.player;
    this.side = side;
    if (this.on === 'ride') {
      this.ahead = ahead;
      p.yaw -= side * 0.7 * dt;
      return;
    }
    if (this.on === 'slide') {
      this.s -= dt * 0.24;
      if (this.s <= 0) this.land();
      return;
    }
    const v = (this.log.own ? 0.13 : 0.052) * ahead;
    // While climbing, the view drifts to where the way up can be seen: from outside on the leg, from behind on his back.
    if (ahead > 0.1) {
      const f = this.walk.feet[this.leg],
        b = this.b,
        to = this.s > 0.55 ? b.yaw + Math.PI : Math.atan2(f.x - b.x, f.z - b.z);
      p.yaw += wrap(to - p.yaw) * (1 - Math.exp(-dt * 0.9));
    }
    this.busy = Math.abs(ahead) > 0.1;
    if (this.quake && this.quake.t > this.quake.warn) {
      if (!E.keys.has('Space') && !E.keys.has('Fire')) {
        this.quake = null;
        this.s = Math.max(0.02, this.s - 0.2);
        E.notify('You lost your grip and slid down');
        E.pursuit.hurt(Math.min(6, Math.max(0, E.pursuit.health.value - 1)), 'fall');
      }
      return;
    }
    this.s += v * dt;
    if (this.s <= 0) {
      this.land();
      return;
    }
    if (this.s >= 1) this.mount();
  }
  mount() {
    const E = this.E;
    this.on = 'ride';
    this.ahead = 0;
    this.outside = false;
    E.restream();
    document.getElementById('touchAct').textContent = 'Stamp';
    document.getElementById('touchMimic').textContent = 'Other view';
    const p = E.player;
    p.yaw = this.b.yaw + Math.PI;
    p.pitch = -0.3;
    E.sound('good');
    E.notify(
      E.thumbs()
        ? 'The stick walks · Act stamps where you look · Interact gets you down'
        : 'W walks where you look · Shift hurries · Click stamps · C other view · E down',
    );
    if (!this.log.own) {
      this.log.own = true;
      this.save();
      setTimeout(() => {
        if (this.riding)
          E.caption(
            {
              name: 'Upper Management',
              what: 'A voice from far below',
              line:
                'Is there something on my hat? No matter. I shall assume it is an idea. ' +
                (E.thumbs() ? 'The pause menu calls' : 'H calls') +
                ' me, whenever you have another.',
            },
            9,
          );
      }, 1500);
    }
  }
  // Down again: E.
  leave() {
    if (this.on === 'slide') return;
    if (this.on === 'ride') this.s = 1;
    this.on = 'slide';
    this.outside = false;
    this.E.keys.clear();
    this.E.restream();
  }
  land() {
    const E = this.E,
      f = this.walk.feet[this.leg],
      p = E.player;
    let at = null;
    for (let r = 7; r < 20 && !at; r += 2)
      for (let a = 0; a < 6.28; a += 0.5) {
        const x = f.x + Math.cos(a) * r,
          z = f.z + Math.sin(a) * r,
          y = E.floorAt(x, z, 1.5, 1.5);
        if (y < 1 && y > -1 && !E.blocked(x, y + 0.03, z, 0.4)) {
          at = { x, y: y + 0.03, z };
          break;
        }
      }
    this.drop();
    Object.assign(p, at || { x: f.x, y: 0.2, z: f.z }, { vy: 0, mx: 0, mz: 0, pitch: 0.1, grounded: true });
    this.want = 20;
  }
  // At once: whoever calls this takes care of the player.
  drop() {
    if (!this.on) return;
    const E = this.E;
    this.on = null;
    this.quake = null;
    this.ahead = 0;
    document.body.classList.remove('giant');
    document.getElementById('touchAct').textContent = 'Punch';
    document.getElementById('touchMimic').textContent = 'Hold to mimic';
    E.selectTool(1);
    E.keys.clear();
    this.lens(0.09, 420);
    this.far = false;
    E.resetSky();
  }
  lens(near, far) {
    const C = this.E.camera;
    C.near = near;
    C.far = far;
    C.updateProjectionMatrix();
  }
  // The air, once per picture: from up here one can see further.
  air(sky) {
    if (!this.on) return;
    const E = this.E,
      F = E.scene.fog,
      k = smooth(clamp((E.camera.position.y - 20) / 50));
    F.density = 0.004 - 0.0019 * k;
    sky.uniforms.ground.value.copy(F.color);
    this.far = k > 0;
  }
  view() {
    if (this.riding) this.outside = !this.outside;
  }
  // ---- Stamping: at what the middle of the view shows, as far as his leg reaches.
  stamp() {
    if (!this.riding || this.walk.stamp || this.walk.feet.some((f) => f.slam && f.k < 1)) return;
    const E = this.E,
      C = E.camera,
      d = V(0, 0, -1).applyQuaternion(C.quaternion),
      q = C.position.clone(),
      b = this.b;
    for (let i = 0; i < 110 && q.y > E.flight.top(q.x, q.z); i++) q.addScaledVector(d, 3);
    let x = q.x - b.x,
      z = q.z - b.z;
    const l = Math.hypot(x, z) || 1,
      r = clamp(l, 20, REACH);
    x = b.x + (x / l) * r;
    z = b.z + (z / l) * r;
    if (!allowed(x, z) && z > 3.5 * CELL - 20) {
      E.notify('Not on the embassy’s lawn');
      return;
    }
    this.walk.stamp = { x, z };
  }
  // A foot comes down.
  tread(i) {
    const E = this.E,
      f = this.walk.feet[i],
      p = E.player,
      d = Math.hypot(f.x - p.x, f.z - p.z),
      q = V(f.x, f.y + 0.5, f.z),
      loud = 1 / (1 + (this.on ? 0.6 : d / 45) ** 2);
    E.flight.zap(58, 24, 0.9, 0.3 * loud, 'sine');
    E.jolt(f.slam ? 0.9 : this.on ? 0.1 : 0.55 * loud);
    if (d < 150)
      for (let k = 0; k < 5; k++) E.puff(f.x + Math.cos(k * 1.26) * 6, f.y + 0.6, f.z + Math.sin(k * 1.26) * 6, 3.2, 1);
    if (f.slam) {
      this.log.stamps++;
      this.save();
      const top = E.flight.top(f.x, f.z);
      for (let y = top; y > 14; y -= 11) E.weapons.wreck(V(f.x, y, f.z), 12, false);
      E.weapons.detonate(q, 13, 'Stamped flat');
      return;
    }
    if (d > 170) return;
    if (d < 70 && !this.on) E.sound('collapse', 0.35 * loud);
    for (const o of E.life.people.slice())
      if (o.state !== 'down' && !o.soldier && !o.mayor && !o.star && Math.hypot(o.x - f.x, o.z - f.z) < CRUSH)
        E.life.down(o, f.x, f.z, 3);
    for (const c of E.life.cars.slice())
      if (
        !c.unit &&
        !c.works &&
        !c.wagon &&
        !c.enemy &&
        c.type !== 'tank' &&
        !c.way &&
        E.rides.on?.c !== c &&
        Math.hypot(c.x - f.x, c.z - f.z) < CRUSH
      ) {
        E.life.cars.splice(E.life.cars.indexOf(c), 1);
        E.fragment({ x: c.x, y: (c.y || 0) + 0.8, z: c.z, w: c.W, h: 1.3, d: c.L, color: c.color.getHex() }, 12);
      }
    if (!this.on && d < CRUSH && p.y < 4 && p.y > -1 && !E.insideBuilding() && !E.flight.on) {
      E.knock(((p.x - f.x) / (d || 1)) * 9, ((p.z - f.z) / (d || 1)) * 9);
      E.pursuit.hurt(Math.min(25, Math.max(0, E.pursuit.health.value - 1)), 'fall');
      E.caption({ name: 'Upper Management', what: 'From very high up', line: 'Pardon me. Was that somebody?' }, 4);
    }
  }
  // ---- Every frame
  update(dt) {
    const E = this.E,
      p = E.player,
      b = this.b,
      v = this.v;
    this.t += dt;
    if (!this.here) {
      const due = visiting(E.hour());
      if (!due) this.done = false;
      if (due && !this.done && (this.rest -= dt) < 0) {
        this.rest = 5;
        if (!this.refuse()) {
          this.done = true;
          E.paper.log('giant');
          this.arrive(false);
          this.line = 0;
          this.say(SAY[0], 8);
        }
      }
      return;
    }
    if (this.refuse()) {
      this.vanish();
      return;
    }
    const [hx, hz] = this.heart,
      away = Math.hypot(b.x - hx, b.z - hz);
    if (!this.on && away > 560) {
      this.vanish();
      return;
    }
    // Where he wants to go.
    let speed = 0,
      way = b.yaw;
    if (this.riding) {
      const w = this.ahead > 0.1;
      if (w) {
        way = p.yaw + Math.PI;
        speed =
          (E.keys.has('ShiftLeft') || E.keys.has('ShiftRight') || (Math.abs(this.ahead) > 0.96 && E.thumbs())
            ? SPEED.run
            : SPEED.walk) * Math.min(1, this.ahead);
      } else if (this.ahead < -0.1) speed = -7;
    } else if (this.on || this.want > 0) {
      if (!this.on) this.want -= dt;
    } // he stands still while somebody is on his leg, and for a while after
    else if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) {
        this.stops++;
        if (this.stops > 7 || this.called || !visiting(E.hour())) this.go();
        else {
          this.aim();
          if (++this.line < SAY.length) this.say(SAY[this.line]);
        }
      }
    } else {
      const x = this.to[0] - b.x,
        z = this.to[1] - b.z,
        d = Math.hypot(x, z);
      way = Math.atan2(x, z);
      speed = Math.min(this.called ? SPEED.call : SPEED.visit, d * 0.35 + 1.5);
      if (d < 7) {
        if (this.state === 'go') {
          this.vanish();
          return;
        }
        this.wait = this.called ? 100 : 20;
      }
    }
    if (this.walk.stamp || this.walk.feet.some((f) => f.slam && f.k < 1)) speed = 0;
    const turn = wrap(way - b.yaw),
      w = clamp(turn * 1.1, -0.34, 0.34) * (speed ? 1 : 0),
      fit = speed * (speed > 0 ? clamp(1.25 - Math.abs(turn) * 0.8, 0.12, 1) : 1),
      e = 1 - Math.exp(-dt * 1.4);
    v.w += (w - v.w) * e;
    b.yaw = wrap(b.yaw + v.w * dt);
    const tx = Math.sin(b.yaw) * fit,
      tz = Math.cos(b.yaw) * fit,
      ox = v.x,
      oz = v.z;
    v.x += (tx - v.x) * e;
    v.z += (tz - v.z) * e;
    let nx = b.x + v.x * dt,
      nz = b.z + v.z * dt;
    if (!allowed(nx, nz) && allowed(b.x, b.z)) {
      if (allowed(nx, b.z)) {
        nz = b.z;
        v.z = 0;
      } else if (allowed(b.x, nz)) {
        nx = b.x;
        v.x = 0;
      } else {
        nx = b.x;
        nz = b.z;
        v.x = v.z = 0;
      }
      if (this.riding && (this.lawn || 0) < this.t) {
        this.lawn = this.t + 8;
        E.notify('He will not step on the embassy’s lawn');
      }
    }
    b.x = nx;
    b.z = nz;
    for (const i of this.walk.update(dt, b, v, this.ground)) this.tread(i);
    // How he carries himself: he sinks a little when many feet are far out, leans into his steps, and looks at whoever stands below.
    const F = this.walk.feet,
      s = Math.hypot(v.x, v.z),
      q = 1 - Math.exp(-dt * 2);
    let side = 0;
    for (const f of F)
      if (f.lift > 0) side += (f.lift / S) * Math.sign((f.x - b.x) * Math.cos(b.yaw) - (f.z - b.z) * Math.sin(b.yaw));
    b.pace += (clamp(s / SPEED.run) - b.pace) * q;
    b.high += (HIGH - 0.02 * b.pace - 0.012 * clamp(F.reduce((n, f) => n + f.lift, 0) / 60) - b.high) * q;
    b.roll += (side * 0.1 - b.roll) * q;
    b.lean +=
      (0.05 +
        0.12 * b.pace +
        (((v.x - ox) * Math.sin(b.yaw) + (v.z - oz) * Math.cos(b.yaw)) / Math.max(dt, 0.001)) * 0.004 -
        b.lean) *
      q;
    const still = !this.riding && this.wait > 0,
      rel = wrap(Math.atan2(p.x - b.x, p.z - b.z) - b.yaw),
      down = this.riding ? clamp(-p.pitch * 0.4, -0.1, 0.35) : still ? 0.55 : 0.12;
    b.nod += (down - b.nod) * q * 0.6;
    b.turn +=
      (((this.riding ? wrap(p.yaw + Math.PI - b.yaw) * 0.6 : still ? rel : 0) *
        (Math.abs(rel) < 2 || this.riding ? 1 : 0) || 0) -
        b.turn) *
      q *
      0.5;
    b.turn = clamp(b.turn, -0.8, 0.8);
    b.wave += ((still && this.wait > 10 && this.wait < 16 && away < 130 ? 1 : 0) - b.wave) * q;
    // On his leg: twice on the first climb he feels something.
    if (this.on === 'climb') {
      if (!this.quake && !this.log.own && ((this.felt === 0 && this.s > 0.22) || (this.felt === 1 && this.s > 0.58))) {
        this.felt++;
        this.quake = { t: 0, warn: 1.9 };
        E.notify('He felt that! Hold ' + (E.thumbs() ? 'Jump' : 'Space') + ' to hang on');
      }
      if (this.quake) {
        this.quake.t += dt;
        if (this.quake.t > this.quake.warn) {
          b.roll += Math.sin(this.t * 21) * 0.012;
          b.lean += Math.sin(this.t * 17) * 0.008;
          E.jolt(0.22);
          if (this.quake.t > this.quake.warn + 1.8) {
            this.quake = null;
            E.notify('He has forgotten about it');
          }
        }
      }
    }
    const L = this.body,
      cam = E.camera.position,
      far = E.low() && !this.on;
    L.bodies.forEach((m, i) => (m.visible = i === (far ? 1 : 0)));
    L.group.visible = true;
    L.stand(b, dt, this.t);
    if (this.on) {
      this.way();
      this.along(this.riding ? 1 : this.s, this.spot);
      p.x = this.spot.x;
      p.y = this.spot.y;
      p.z = this.spot.z;
      p.vy = 0;
      p.grounded = false;
      const q = E.keys.has('KeyQ');
      if (q && !this.held) this.view();
      this.held = q;
    }
  }
  go() {
    this.state = 'go';
    this.called = false;
    const b = this.b,
      [x, z] = this.heart;
    let a = Math.PI + (Math.random() - 0.5) * 2;
    this.to = [x + Math.sin(a) * 430, Math.min(z, 100) + Math.cos(a) * 430];
  }
  say(line, s = 6) {
    this.E.caption({ name: 'City Services', what: 'Loudspeaker', line }, s);
  }
  // The tiny figure on his leg, drawn by Life.
  climber() {
    if ((this.on !== 'climb' && this.on !== 'slide' && !this.outside) || !this.on) return null;
    const E = this.E,
      r = (this.figure ||= Object.assign(E.bikes.figure(), { act: 'idle', spot: null })),
      f = this.walk.feet[this.leg];
    Object.assign(r, {
      x: this.spot.x,
      y: this.spot.y - (this.riding ? 0 : 1),
      z: this.spot.z,
      yaw: this.riding ? this.b.yaw : this.s > 0.5 ? this.b.yaw : Math.atan2(this.b.x - f.x, this.b.z - f.z),
      hang: this.riding ? 0 : 1,
      t: this.s * 170 * 1.6,
    });
    return r;
  }
  camera(dt) {
    const E = this.E,
      p = E.player,
      C = E.camera,
      e = this.eye.set(p.x, p.y, p.z),
      look = V(0, 0, -1).applyEuler(new THREE.Euler(p.pitch, p.yaw, 0, 'YXZ'));
    if (this.riding && !this.outside) {
      C.position.copy(e);
      C.position.y += 2.2;
      C.rotation.set(p.pitch, p.yaw, 0, 'YXZ');
    } else {
      if (this.riding) {
        e.set(this.b.x, S * 0.42, this.b.z);
      }
      const d = this.riding ? 165 : this.on === 'slide' ? 24 : 17;
      C.position.copy(e).addScaledVector(look, -d);
      C.position.y = Math.max(this.riding ? 14 : 1.2, C.position.y + (this.riding ? 18 : 2.5));
      C.lookAt(e.addScaledVector(look, this.riding ? 20 : 4));
    }
    C.updateMatrixWorld();
  }
  reset() {
    this.vanish();
    this.log = record();
    this.save();
    this.done = false;
  }
}
