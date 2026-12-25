// Windows that bullets can break. game.js keeps track of which panes are broken (breakPane, mend);
// this file finds the pane on a line of fire and draws the pieces falling out of the frame.
import * as THREE from '../vendor/three/three.module.min.js';

export const GLASS = new Set(['glass', 'window']); // materials that shatter; car glass is part of the car
const CELL = 0.24,
  MOST = 11,
  LIE = 5,
  FADE = 1.2,
  GRAVITY = 9.8; // size of a shard, most of them across a pane, seconds they lie on the ground
const inverse = new THREE.Matrix4(),
  O = new THREE.Vector3(),
  D = new THREE.Vector3();

// Distance along a line to a pane (an entry of a part), or null. Works in the pane's own space, so an open door is hit where it really is.
export function paneHit(e, rayAABB, o, d, limit) {
  inverse.copy(e.matrix).invert();
  O.copy(o).applyMatrix4(inverse);
  const w = inverse.elements;
  D.set(
    w[0] * d.x + w[4] * d.y + w[8] * d.z,
    w[1] * d.x + w[5] * d.y + w[9] * d.z,
    w[2] * d.x + w[6] * d.y + w[10] * d.z,
  );
  const t = e.batch.geometry === 'pane' ? 0.02 : 0.5;
  return rayAABB({ minX: -0.5, maxX: 0.5, minY: -0.5, maxY: 0.5, minZ: -t, maxZ: t }, O, D, limit);
}

// The way through a wall left by a broken pane, for a body of radius r and height h: {sill, top, isX}, or null when it is too
// small, or the body is not in line with it. Any distance through the wall counts; the caller knows where the wall is.
export function gapAt(p, x, z, r, h) {
  if (!p?.broken || !p.window) return null;
  for (const e of p.entries)
    if (e.broken) {
      const m = e.matrix.elements,
        half = (i) =>
          (Math.abs(m[i]) + Math.abs(m[4 + i]) + (e.batch.geometry === 'pane' ? 0 : Math.abs(m[8 + i]))) / 2,
        X = half(0),
        Y = half(1),
        Z = half(2),
        isX = X < Z,
        wide = isX ? Z : X,
        off = Math.abs(isX ? z - m[14] : x - m[12]);
      if (wide >= r + 0.05 && 2 * Y >= h + 0.05 && off <= wide - r + 0.02)
        return { sill: m[13] - Y, top: m[13] + Y, isX };
    }
  return null;
}

export class Shards {
  constructor(scene, floorAt) {
    this.scene = scene;
    this.floorAt = floorAt;
    this.live = [];
    this.tinted = new Map();
    this.mat = new THREE.MeshStandardMaterial({
      color: 0xdcf1f4,
      emissive: 0x9fc4cc,
      emissiveIntensity: 0.1,
      roughness: 0.06,
      metalness: 0.1,
      envMapIntensity: 1.6,
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
      depthWrite: false,
      flatShading: true,
    });
  }
  // Splits the pane into triangles that fill it exactly, then lets them go, starting where the bullet went through.
  // color: of something else that breaks, such as a cup; the same shader, but not to be seen through.
  burst(e, at, dir, color) {
    const M = e.matrix.elements,
      ax = new THREE.Vector3(M[0], M[1], M[2]),
      ay = new THREE.Vector3(M[4], M[5], M[6]),
      az = new THREE.Vector3(M[8], M[9], M[10]),
      mid = new THREE.Vector3(M[12], M[13], M[14]);
    // A pane lies across its two longest sides, whichever way the wall runs.
    const [, U, W] = [ax, ay, az]
        .map((v) => [e.batch.geometry === 'pane' && v === az ? 0 : v.length(), v])
        .sort((a, b) => a[0] - b[0])
        .map((q) => q[1]),
      nx = Math.min(MOST, Math.max(2, Math.round(U.length() / CELL))),
      ny = Math.min(MOST, Math.max(2, Math.round(W.length() / CELL)));
    const grid = [];
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        const u = (i + (i % nx ? (Math.random() - 0.5) * 0.75 : 0)) / nx - 0.5,
          v = (j + (j % ny ? (Math.random() - 0.5) * 0.75 : 0)) / ny - 0.5;
        grid.push(mid.clone().addScaledVector(U, u).addScaledVector(W, v));
      }
    const bits = [],
      add = (a, b, c) => {
        const p = a.clone().add(b).add(c).divideScalar(3),
          far = p.distanceTo(at),
          push = Math.max(0, 1 - far / 1.3),
          k = Math.random() < 0.22 ? -0.5 : 1,
          r = () => Math.random() - 0.5;
        const v = new THREE.Vector3(
          dir.x * k * (0.5 + push * 4 * Math.random()) + r() * 0.8,
          dir.y * push * 2 + r() * 0.8,
          dir.z * k * (0.5 + push * 4 * Math.random()) + r() * 0.8,
        ).addScaledVector(p.clone().sub(at), push * 1.6);
        bits.push({
          p,
          v,
          c: [a, b, c].map((q) => q.clone().sub(p)),
          axis: new THREE.Vector3(r(), r(), r()).normalize(),
          spin: 4 + Math.random() * 9,
          wait: Math.min(0.28, far * 0.07 + Math.random() * 0.05),
          down: false,
          floor: this.floorAt(p.x + v.x * 0.6, p.z + v.z * 0.6, p.y, p.y) + 0.012,
        });
      };
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = grid[j * (nx + 1) + i],
          b = grid[j * (nx + 1) + i + 1],
          c = grid[(j + 1) * (nx + 1) + i],
          d = grid[(j + 1) * (nx + 1) + i + 1];
        if (Math.random() < 0.5) {
          add(a, b, d);
          add(a, d, c);
        } else {
          add(a, b, c);
          add(b, d, c);
        }
      }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array(bits.length * 9), 3).setUsage(THREE.DynamicDrawUsage),
    );
    const m = new THREE.Mesh(geo, color === undefined ? this.mat : this.tint(color));
    m.frustumCulled = false;
    m.renderOrder = 4;
    const s = { m, bits, age: 0 };
    this.write(s, 1);
    this.scene.add(m);
    this.live.push(s);
    if (this.live.length > 14) this.drop(this.live[0]);
  }
  tint(c) {
    let m = this.tinted.get(c);
    if (!m) {
      if (this.tinted.size > 24) {
        for (const [k, o] of this.tinted)
          if (!this.live.some((s) => s.m.material === o)) {
            o.dispose();
            this.tinted.delete(k);
          }
      }
      this.tinted.set(c, (m = this.mat.clone()));
      m.color.set(c);
      m.emissive.set(c);
      m.emissiveIntensity = 0.04;
      m.opacity = 0.99;
      m.roughness = 0.35;
      m.metalness = 0;
    }
    return m;
  }
  write(s, size) {
    const a = s.m.geometry.attributes.position;
    let n = 0;
    for (const b of s.bits)
      for (const c of b.c) a.setXYZ(n++, b.p.x + c.x * size, b.p.y + c.y * size, b.p.z + c.z * size);
    a.needsUpdate = true;
  }
  drop(s) {
    this.scene.remove(s.m);
    s.m.geometry.dispose();
    this.live.splice(this.live.indexOf(s), 1);
  }
  update(dt) {
    for (const s of this.live.slice()) {
      s.age += dt;
      let falling = false;
      for (const b of s.bits) {
        if (b.down) continue;
        falling = true;
        if (s.age < b.wait) continue;
        b.v.y -= GRAVITY * dt;
        b.p.addScaledVector(b.v, dt);
        for (const c of b.c) c.applyAxisAngle(b.axis, b.spin * dt);
        // On the ground a piece lies flat.
        if (b.p.y <= b.floor) {
          b.down = true;
          b.p.y = b.floor;
          const l = b.c.map((c) => c.length());
          b.c.forEach((c, i) => {
            c.y = 0;
            if (c.lengthSq() < 1e-6) c.x = 0.01;
            c.setLength(l[i]);
          });
        }
      }
      if (!falling) s.landed ??= s.age;
      const lying = s.landed === undefined ? 0 : s.age - s.landed,
        size = 1 - Math.max(0, lying - LIE) / FADE;
      if (size <= 0) {
        this.drop(s);
        continue;
      }
      if (falling || size < 1) this.write(s, size);
    }
  }
  clear() {
    for (const s of this.live.slice()) this.drop(s);
  }
}
