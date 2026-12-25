// The body of the suit (titan.js): hard plates that turn on joints. Nothing of it bends, so every piece follows one bone and all of them are drawn together.
// Pure and tested in tests/: cadence(), duty(), foot(), bend(), arms(). tools/pack_titan.py cuts the model into the pieces.
import * as THREE from '../vendor/three/three.module.min.js';

// Metres, soles at 0, facing +z, its left at +x. Joints of the middle and of the left side; the right one mirrors them.
export const JOINTS = {
  hips: [0, 2.034, -0.098],
  chest: [0, 2.255, -0.123],
  arm: [0.98, 3.676, -0.196],
  fore: [1.397, 2.696, -0.27],
  thigh: [0.588, 1.961, -0.025],
  shin: [0.76, 1.324, -0.049],
  foot: [0.784, 0.515, -0.172],
};
export const TALL = 4.65,
  EYE = 3.95;
const PIECES = ['hips', 'chest', 'arm', 'fore', 'thigh', 'shin', 'foot'],
  BONES = PIECES.flatMap((p, i) => (i < 2 ? [p] : [p + 'L', p + 'R'])),
  NEAR = 26; // metres up to which it is drawn with its picture
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  mix = (a, b, k) => a + (b - a) * k,
  smooth = (a, b, v) => {
    const k = clamp((v - a) / (b - a));
    return k * k * (3 - 2 * k);
  },
  part = (k) => k - Math.floor(k);

// ---------- How it walks ----------
// Whole strides a second at a pace in metres a second, and how much of one a foot stands on the ground.
export const cadence = (v) => 0.7 + 0.17 * Math.min(v, 4.2) + 0.11 * Math.max(0, v - 4.2);
export const duty = (v) => mix(0.62, 0.3, smooth(2.5, 10, v));
// One foot at a moment k (0 to 1) of its stride: how far in front of its place (metres), how high, and how it tips (toes up is positive).
// While it stands it goes back exactly as fast as the ground does.
export function foot(k, v) {
  k = part(k);
  const D = duty(v),
    S = (v * D) / cadence(v),
    big = smooth(0, 2.5, v);
  if (k < D)
    return {
      along: S * (0.5 - k / D),
      up: 0,
      tip: big * (0.28 * (1 - smooth(0, 0.16, k / D)) - 0.42 * smooth(0.72, 1, k / D)),
    };
  const u = (k - D) / (1 - D),
    m = (-S * (1 - D)) / D,
    a = u * u * (3 - 2 * u);
  // It leaves and meets the ground at the speed of the ground, so that it never skids.
  return {
    along: S * (a - 0.5) + m * (u * (1 - u) * (1 - u) - u * u * (1 - u)),
    up: big * mix(0.34, 0.62, smooth(4, 11, v)) * Math.sin(Math.PI * u) ** 1.4,
    tip: big * (-0.42 * (1 - smooth(0, 0.55, u)) + 0.28 * smooth(0.6, 1, u)),
  };
}
// How far the hips turn towards the way it goes (0 is ahead), so that the legs do not cross when it walks sideways. back: whether it goes backwards now.
export function heading(u, f, back) {
  let a = Math.atan2(u, f);
  if (Math.abs(a) > (back ? 1.4 : 1.75)) {
    a -= Math.sign(a) * Math.PI;
    back = true;
  } else back = false;
  return { turn: clamp(a, -1.15, 1.15), back };
}
// Where a knee goes between two joints that are fixed: the point at a from the first and b from the second, on the side of `pole`.
export function bend(from, to, a, b, pole, out = V()) {
  const d = V().subVectors(to, from),
    l = clamp(d.length(), Math.abs(a - b) + 0.02, (a + b) * 0.999);
  d.normalize();
  const x = (a * a - b * b + l * l) / (2 * l),
    p = V().copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  return out
    .copy(from)
    .addScaledVector(d, x)
    .addScaledVector(p, Math.sqrt(Math.max(0, a * a - x * x)));
}
// Both arms: how far forward the upper arm points (0 is down), how much the elbow bends, how far they are spread, and how the chest turns with them.
// w: {swing (of the stride), own (seen by the player's own eyes), pitch, blow (0 to 1), side, slam, stoop, kneel}
export function arms(w) {
  const own = w.own || 0,
    A = [1, -1].map((s) => ({
      p: mix(0.12 - s * w.swing * 0.5, 0.5 - s * w.swing * 0.1 + w.pitch * 0.8, own),
      e: mix(0.5 + Math.abs(w.swing) * 0.2, 1.3, own),
      r: 0.12,
    }));
  let twist = w.swing * 0.12 * (1 - own),
    lean = 0;
  const to = (a, p, e, r, k) => {
    a.p = mix(a.p, p, k);
    a.e = mix(a.e, e, k);
    a.r = mix(a.r, r, k);
  };
  if (w.blow > 0) {
    // Back, out, and slowly home again.
    const a = A[w.side > 0 ? 0 : 1],
      back = smooth(0, 0.24, w.blow) * (1 - smooth(0.24, 0.42, w.blow)),
      hit = smooth(0.26, 0.42, w.blow) * (1 - smooth(0.56, 1, w.blow));
    to(a, mix(-0.35, 0.1, own), 1.75, 0.2, back);
    to(a, mix(1.42, 1.12, own) + clamp(w.pitch, -0.95, 0.6) * 0.95, mix(0.12, 0.42, own), mix(-0.12, -0.3, own), hit);
    twist += w.side * (0.22 * back - 0.4 * hit);
    lean += 0.16 * hit;
  }
  if (w.slam) for (const a of A) to(a, mix(2.6, 1.75, own), mix(0.7, 0.45, own), mix(0.05, -0.2, own), w.slam);
  if (w.stoop) {
    for (const a of A) to(a, mix(0.75, 1.1, own), 0.25, mix(0.1, -0.2, own), w.stoop);
    lean += 0.55 * w.stoop;
  }
  if (w.kneel) {
    for (const a of A) to(a, 0.28, 0.75, 0.16, Math.min(1, w.kneel));
    lean += 0.2 * w.kneel;
  }
  return { A, twist, lean };
}

// ---------- The body ----------
const D0 = V(),
  D1 = V(),
  D2 = V();
// The turn that takes a direction, and the way its front faces, to others.
function basis(dir, front, q) {
  D0.copy(dir).normalize();
  D1.copy(front).addScaledVector(D0, -front.dot(D0)).normalize();
  D2.crossVectors(D0, D1);
  return q.setFromRotationMatrix(M.makeBasis(D0, D1, D2));
}
const M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  FRONT = V(0, 0, 1),
  AXIS = [V(1, 0, 0), V(0, 1, 0), V(0, 0, 1)];
function align(from, to, front, out) {
  return basis(to, front, out).multiply(basis(from, FRONT, Q).invert());
}
export class Bulwark {
  constructor(E) {
    this.E = E;
    this.ready = false;
    this.bob = this.sway = 0;
    this.phase = 0;
    this.pace = 0;
    this.kneel = 1;
    this.turn = 0; // of the hips and legs, towards the way it goes
    this.own = 0;
    this.slam = 0;
    this.high = JOINTS.hips[1];
    this.air = 0;
    const J = (n, s) => V(JOINTS[n][0] * s, JOINTS[n][1], JOINTS[n][2]);
    this.at = {};
    for (const b of BONES) this.at[b] = PIECES.includes(b) ? J(b, 1) : J(b.slice(0, -1), b.endsWith('L') ? 1 : -1);
    const len = (a, b) => this.at[a].distanceTo(this.at[b]);
    this.long = { thigh: len('thighL', 'shinL'), shin: len('shinL', 'footL') };
  }
  // Fetched when it is first called. Without the files it has a simple shape.
  load() {
    return (this.asked ||= this.fetch());
  }
  async fetch() {
    const E = this.E;
    let near, far;
    try {
      const { GLTFLoader } = await import('../vendor/three/addons/loaders/GLTFLoader.js'),
        L = new GLTFLoader(),
        [a, b] = await Promise.all(
          ['titan', 'titan-far'].map((f) => L.loadAsync(new URL('../assets/' + f + '.glb', import.meta.url).href)),
        ),
        of = (f) =>
          Object.fromEntries(
            BONES.map((n) => {
              // The files hold the left limbs only.
              const g = f.scene.getObjectByName(PIECES.includes(n) ? n : n.slice(0, -1)).geometry;
              if (!g.attributes.normal) g.computeVertexNormals();
              return [n, n.endsWith('R') ? mirrored(g) : g];
            }),
          );
      near = { of: of(a), m: a.scene.getObjectByName('chest').material };
      near.m.map.anisotropy = 4;
      far = { of: of(b), m: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.25 }) };
    } catch (e) {
      console.warn('The suit has a simple shape.', e);
      near = {
        of: this.plain(),
        m: new THREE.MeshStandardMaterial({ color: 0xe4e6e8, roughness: 0.5, metalness: 0.2 }),
      };
      far = near;
    }
    const root = (this.root = new THREE.Group()),
      bones = (this.bones = {}),
      list = BONES.map((n) => {
        const b = (bones[n] = new THREE.Bone());
        b.position.copy(this.at[n]);
        root.add(b);
        return b;
      });
    root.updateMatrixWorld(true);
    const skeleton = new THREE.Skeleton(list),
      make = ({ of, m }, names) => {
        const q = new THREE.SkinnedMesh(joined(of, names, this.at), m);
        q.frustumCulled = false;
        q.castShadow = q.receiveShadow = true;
        root.add(q);
        q.bind(skeleton, new THREE.Matrix4());
        return q;
      },
      trunk = ['hips', 'chest', 'armL', 'armR'],
      limbs = BONES.filter((n) => !trunk.includes(n));
    // From the inside only legs, forearms and fists are drawn: the rest is around the eyes.
    this.near = [make(near, trunk), make(near, limbs)];
    this.far = make(far, BONES);
    const flame = new THREE.MeshBasicMaterial({
      color: 0x9fd4ff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.flames = [1, -1].map(() => {
      const f = new THREE.Mesh(
        new THREE.ConeGeometry(0.2, 1.5, 12, 1, true).rotateX(Math.PI).translate(0, -0.75, 0),
        flame,
      );
      root.add(f);
      return f;
    });
    const spot = (this.shade = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 3.2).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        map: E.dustTexture,
        color: 0x000000,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
      }),
    ));
    root.add(spot);
    root.visible = false;
    await E.prepare?.(root);
    E.scene.add(root);
    this.ready = true;
  }
  // Boxes in the right places.
  plain() {
    const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z),
      one = {
        hips: box(1, 0.5, 0.7),
        chest: box(1.7, 1.6, 1.2, 0, 0.8),
        arm: box(0.55, 1, 0.6, 0.1, -0.4),
        fore: box(0.65, 1.5, 0.7, 0, -0.65),
        thigh: box(0.5, 0.9, 0.55, 0, -0.4),
        shin: box(0.6, 0.95, 0.65, 0, -0.4),
        foot: box(0.6, 0.3, 1.1, 0, -0.15, 0.12),
      };
    return Object.fromEntries(BONES.map((b) => [b, one[PIECES.includes(b) ? b : b.slice(0, -1)]]));
  }
  // Puts it straight into a pose. kneel: 1 on one knee.
  rest(kneel) {
    this.kneel = kneel;
    this.pace = this.slam = this.own = this.air = 0;
  }
  // w: where it is and what it does, from Titan.update().
  update(dt, w) {
    const e = (k) => 1 - Math.exp(-k * dt),
      s = Math.sin(w.yaw),
      c = Math.cos(w.yaw),
      // The way it goes, seen by itself.
      u = w.vx * c - w.vz * s,
      f = w.vx * s + w.vz * c,
      v = Math.hypot(u, f),
      turned =
        dt > 0
          ? Math.abs(Math.atan2(Math.sin(w.yaw - (this.yaw ?? w.yaw)), Math.cos(w.yaw - (this.yaw ?? w.yaw)))) / dt
          : 0;
    this.yaw = w.yaw;
    this.pace += (v - this.pace) * e(10);
    this.spin = (this.spin || 0) + (Math.min(turned, 2.5) - (this.spin || 0)) * e(8);
    this.kneel += (w.kneel - this.kneel) * e(w.kneel > this.kneel ? 3.2 : 4.5);
    this.slam += ((w.slam ? 1 : 0) - this.slam) * e(16);
    this.own += ((w.own ? 1 : 0) - this.own) * e(9);
    this.air += ((w.grounded ? 0 : 1) - this.air) * e(w.grounded ? 18 : 7);
    if (v > 0.1) {
      this.ux = u / v;
      this.uz = f / v;
      const h = heading(u, f, this.back);
      this.back = h.back;
      this.way = h.turn;
    }
    this.turn += ((this.way || 0) * clamp(this.pace / 2) * (1 - clamp(this.kneel)) - this.turn) * e(6);
    const still = clamp(1 - this.pace / 0.8),
      step = still * clamp((this.spin - 0.35) / 1.2), // on the spot, to turn round
      was = this.phase;
    if (w.grounded && (v > 0.25 || step > 0.05)) this.phase += dt * cadence(Math.max(v, step * 2));
    const sides = [0, 0.5],
      F = sides.map((o) => foot(this.phase + o, this.pace));
    if (step > 0)
      for (const [i, o] of sides.entries())
        F[i].up += 0.22 * step * Math.max(0, Math.sin((this.phase + o) * 2 * Math.PI)) ** 1.5;
    if (w.tread && w.grounded && this.phase !== was)
      for (const o of sides)
        if (Math.floor(this.phase + o) !== Math.floor(was + o)) w.tread(clamp(this.pace / 9 + step * 0.2));
    const swing = Math.sin(this.phase * 2 * Math.PI) * clamp(this.pace / 4) * (1 - this.air);
    this.pose(w, F, swing, dt);
  }
  pose(w, F, swing, dt) {
    const T = this.at,
      kneel = clamp(this.kneel),
      low = Math.max(0, this.kneel - 1), // broken: it hangs lower
      air = this.air,
      stoop = smooth(0, 1, w.stoop) * (1 - kneel),
      P = (this.P ||= Object.fromEntries(BONES.map((b) => [b, { p: V(), q: new THREE.Quaternion() }]))),
      L = this.long,
      feet = (this.feet ||= [V(), V()]);
    // Feet first: where the stride wants them, or under it in a jump, or as one kneels.
    F.forEach((o, i) => {
      const k = i ? -1 : 1,
        q = feet[i].copy(T[i ? 'footR' : 'footL']),
        a = o.along * (1 - air) * (1 - kneel);
      q.x += 0.12 * k * stoop;
      q.applyAxisAngle(AXIS[1], this.turn);
      q.x += a * (this.ux || 0);
      q.z += a * (this.uz || 0) + (i ? -0.95 : 0.62) * kneel + (i ? -0.5 : 0.3) * stoop + (i ? -0.55 : 0.15) * air;
      q.y += o.up * (1 - air) + 0.12 * (i ? 1 : 0) * kneel + (i ? 0.45 : 0.25) * air;
      o.tip = mix(mix(o.tip, i ? -0.55 : -0.25, air), i ? -1.05 : 0, kneel);
    });
    // The hips as high as both legs allow, a little lower with weight on one of them.
    const d = V();
    let high = T.hips.y - 0.06 - 0.03 * clamp(this.pace / 3);
    for (const [i, n] of ['thighL', 'thighR'].entries()) {
      const hip = d.copy(T[n]).applyAxisAngle(AXIS[1], this.turn),
        dx = feet[i].x - hip.x,
        dz = feet[i].z - hip.z,
        l = (L.thigh + L.shin) * 0.985;
      if (F[i].up < 0.05 || kneel > 0.5)
        high = Math.min(high, feet[i].y + Math.sqrt(Math.max(0.05, l * l - dx * dx - dz * dz)) + T.hips.y - T[n].y);
    }
    high = mix(high, T.hips.y - (L.thigh + L.shin) * 0.42, kneel) - 0.55 * stoop - 0.12 * low;
    this.high += (high - this.high) * (dt > 0 ? 1 - Math.exp(-14 * dt) : 1);
    const A = arms({
        swing,
        own: this.own,
        pitch: w.pitch,
        blow: w.blow,
        side: w.side,
        slam: this.slam * (1 - stoop),
        stoop,
        kneel: this.kneel,
      }),
      run = clamp(this.pace / 11),
      E3 = (this.e ||= new THREE.Euler()),
      over = -Math.cos(this.phase * 2 * Math.PI) * 0.07 * clamp(this.pace / 3) * (1 - air); // over the foot that stands
    this.sway = over * 0.35;
    this.bob = (this.high - T.hips.y) * 0.75;
    const hips = P.hips,
      chest = P.chest;
    hips.p.set(T.hips.x + over * 0.8, this.high, T.hips.z - 0.05 * stoop);
    hips.q.setFromEuler(E3.set(0.1 * run, this.turn - swing * 0.1, -over * 0.5, 'YXZ'));
    const from = (o, n, b) => o.p.clone().add(V().subVectors(T[n], T[b]).applyQuaternion(o.q));
    chest.p.copy(from(hips, 'chest', 'hips'));
    chest.q.setFromEuler(
      E3.set(
        A.lean + 0.14 * run - 0.12 * air + clamp(-w.pitch * 0.22, -0.12, 0.2) * (1 - kneel),
        clamp(w.look, -0.7, 0.7) * 0.8 + A.twist,
        over * 0.35,
        'YXZ',
      ),
    );
    const e = V(),
      front = V();
    for (const [i, s] of [1, -1].entries()) {
      const n = i ? 'R' : 'L',
        a = A.A[i],
        arm = P['arm' + n],
        fore = P['fore' + n],
        aim = (p, r) => e.set(s * Math.sin(r), -Math.cos(p) * Math.cos(r), Math.sin(p) * Math.cos(r)),
        ahead = (p) => front.set(0, Math.sin(p), Math.cos(p));
      arm.p.copy(from(chest, 'arm' + n, 'chest'));
      aim(a.p, a.r);
      align(d.subVectors(T['fore' + n], T['arm' + n]), e, ahead(a.p), arm.q).premultiply(chest.q);
      fore.p.copy(from(arm, 'fore' + n, 'arm' + n));
      aim(a.p + a.e, a.r * 0.4 - 0.34 * Math.min(1, a.e) * this.own);
      align(d.set(0, -1, 0), e, ahead(a.p + a.e), fore.q).premultiply(chest.q);
      const thigh = P['thigh' + n],
        shin = P['shin' + n],
        sole = P['foot' + n],
        q = feet[i];
      thigh.p.copy(from(hips, 'thigh' + n, 'hips'));
      const pole = V(s * 0.12, 0, 1).applyAxisAngle(AXIS[1], this.turn);
      bend(thigh.p, q, L.thigh, L.shin, pole, shin.p);
      align(d.subVectors(T['shin' + n], T['thigh' + n]), e.subVectors(shin.p, thigh.p), pole, thigh.q);
      e.subVectors(q, shin.p);
      sole.p.copy(shin.p).addScaledVector(e.normalize(), L.shin);
      align(d.subVectors(T['foot' + n], T['shin' + n]), e, pole, shin.q);
      sole.q.setFromEuler(E3.set(-F[i].tip, this.turn, 0, 'YXZ'));
    }
    if (!this.ready) return;
    const root = this.root,
      E = this.E;
    root.visible = !w.hidden;
    root.position.set(w.x, w.y, w.z);
    root.rotation.y = w.yaw;
    for (const n of BONES) {
      this.bones[n].position.copy(P[n].p);
      this.bones[n].quaternion.copy(P[n].q);
    }
    const near = E.camera.position.distanceTo(root.position) < NEAR + (this.near[1].visible ? 2 : 0);
    this.near[0].visible = near && !w.own;
    this.near[1].visible = near;
    this.far.visible = !near;
    const jet = w.jets && !w.own;
    for (const [i, f] of this.flames.entries()) {
      f.visible = jet;
      f.position.set(i ? -0.35 : 0.35, this.high + 0.35, -0.75);
      f.rotation.x = 0.2;
    }
    this.shade.visible = w.grounded;
    this.shade.position.y = 0.03;
  }
}
// The same piece for the other side.
function mirrored(g) {
  const m = g.clone(),
    i = m.index.array;
  for (const n of ['position', 'normal']) {
    const a = m.attributes[n];
    for (let k = 0; k < a.count; k++) a.setX(k, -a.getX(k));
  }
  for (let k = 0; k < i.length; k += 3) [i[k], i[k + 1]] = [i[k + 1], i[k]];
  return m;
}
// One mesh of several pieces, each with the number of its bone. The geometry of a piece has its joint at the origin.
function joined(of, names, at) {
  const G = names.map((n) =>
      of[n].index
        ? of[n]
        : of[n].clone().setIndex([...of[n].attributes.position.array.keys()].slice(0, of[n].attributes.position.count)),
    ),
    n = G.reduce((s, g) => s + g.attributes.position.count, 0),
    out = new THREE.BufferGeometry(),
    index = [],
    bone = new Uint16Array(n * 4),
    weight = new Float32Array(n * 4);
  for (const [k, a] of Object.entries(G[0].attributes)) {
    const w = a.itemSize,
      A = new Float32Array(n * w);
    let o = 0;
    for (const [j, g] of G.entries()) {
      const b = g.attributes[k],
        t = at[names[j]];
      for (let i = 0; i < b.count; i++, o++)
        for (let c = 0; c < w; c++) A[o * w + c] = b.getComponent(i, c) + (k === 'position' ? t.getComponent(c) : 0);
    }
    out.setAttribute(k, new THREE.BufferAttribute(A, w));
  }
  let o = 0;
  for (const [j, g] of G.entries()) {
    for (const i of g.index.array) index.push(i + o);
    const c = g.attributes.position.count;
    for (let i = o; i < o + c; i++) {
      bone[i * 4] = BONES.indexOf(names[j]);
      weight[i * 4] = 1;
    }
    o += c;
  }
  out.setIndex(index);
  out.setAttribute('skinIndex', new THREE.BufferAttribute(bone, 4));
  out.setAttribute('skinWeight', new THREE.BufferAttribute(weight, 4));
  return out;
}
