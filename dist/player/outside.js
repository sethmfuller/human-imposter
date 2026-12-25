// The player seen from outside: which pose their body takes, and the camera behind the shoulder.
// All rules of the game still belong to the eyes. The other camera is only put in its place while the picture is drawn: enter() and leave().
import * as THREE from '../vendor/three/three.module.min.js';
import { J, N, pose, walk, run, soldierArms } from '../people/poses.js';
import { FISTS, REVOLVER, CHARGE, RIFLE, BAZOOKA, SNIPER, GUNNED } from './weapons.js';
import { BARREL, guns } from './guns.js';
import { bazookaGeometry } from '../vehicles/models.js';
const KEY = 'human-imposter-view-v1',
  $ = (id) => document.getElementById(id),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (k, dt) => 1 - Math.exp(-k * dt);
export const BEHIND = 2.75,
  SHOULDER = 0.42,
  NEAREST = 0.85;
// Where the body turns: into the direction it walks, or where the player looks when that matters. fx, fz: metres per second.
export function facing(yaw, vx, vz, armed) {
  const v = Math.hypot(vx, vz),
    look = yaw + Math.PI;
  if (armed || v < 0.4) return look;
  const way = Math.atan2(vx, vz),
    d = angle(way - look);
  return Math.abs(d) > 2.2 ? angle(way + Math.PI) : way;
}
// Whether the legs go backwards for that.
export const backwards = (face, vx, vz) => Math.hypot(vx, vz) > 0.4 && Math.sin(face) * vx + Math.cos(face) * vz < -0.1;
// How far behind the eyes the camera may be. free(d): whether there is room at that distance.
export function room(free, want = BEHIND, step = 0.2) {
  let d = want;
  while (d > 0 && !free(d)) d -= step;
  return Math.max(0, d);
}
export class Outside {
  constructor(E) {
    this.E = E;
    let on = false;
    try {
      on = localStorage.getItem(KEY) === '1';
    } catch {}
    this.on = on;
    this.used = on;
    this.back = 0;
    this.aim = 20;
    this.depth = 0;
    this.glass = false;
    this.face = 0;
    this.k = 0;
    this.pos = new THREE.Vector3();
    this.q = new THREE.Quaternion();
    this.was = new THREE.Vector3();
    this.wasQ = new THREE.Quaternion();
    this.v = new THREE.Vector3();
    this.d = new THREE.Vector3();
    this.r = new THREE.Vector3();
    this.up = new THREE.Vector3(0, 1, 0);
    this.last = null;
    this.vx = this.vz = 0;
    this.goal = new Float32Array(N);
    const solid = (...g) => {
        const o = new THREE.Group();
        for (const [q, r, m] of g)
          o.add(new THREE.Mesh(q, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: r, metalness: m })));
        o.visible = false;
        E.scene.add(o);
        return o;
      },
      B = bazookaGeometry();
    this.arms = {
      [REVOLVER]: solid([guns.far.revolver, 0.45, 0.35]),
      [RIFLE]: solid([guns.far.rifle, 0.45, 0.35]),
      [SNIPER]: solid([guns.far.sniper, 0.45, 0.35]),
      [BAZOOKA]: solid([B.round, 0.5, 0.15], [B.body, 0.62, 0.1]),
    };
    this.flame = new THREE.Mesh(
      E.geo.ball,
      new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.95, depthWrite: false }),
    );
    this.flame.visible = false;
    E.scene.add(this.flame);
    this.tip = new THREE.Vector3();
  }
  figure() {
    return (this.p ||= Object.assign(this.E.bikes.figure(), { you: true }));
  }
  toggle(on = !this.on) {
    this.on = on;
    this.used = true;
    this.back = on ? 0.9 : this.back;
    try {
      localStorage.setItem(KEY, on ? '1' : '0');
    } catch {}
    this.E.notify(on ? 'Seen from behind · Y for your own eyes' : 'Your own eyes');
  }
  // Whether the picture shows the player from outside now. On vehicles and in special views others decide.
  get free() {
    const E = this.E;
    return (
      E.isStarted() &&
      !E.getVehicle() &&
      !E.bikes.on &&
      !E.flight?.on &&
      !E.giant?.on &&
      !E.command?.on &&
      !E.title?.on &&
      !E.hide.on &&
      !E.climb.on &&
      !E.rides.on &&
      !E.photosOn() &&
      !E.toss?.held &&
      !E.weapons?.scoped
    );
  }
  get live() {
    return ((this.on && this.free && this.back > NEAREST) || this.glass) && !!this.E.you?.ready;
  }
  // The mirror in front of a wardrobe. close: 0 the whole figure, 1 only the face.
  mirror(on, close = 0) {
    const c = this.E.camera;
    if (on && !this.glass) {
      this.k = close;
      this.pick();
    }
    this.glass = on;
    this.want = close;
    if (on && innerWidth > 900) c.setViewOffset(innerWidth, innerHeight, innerWidth * 0.15, 0, innerWidth, innerHeight);
    else c.clearViewOffset();
  }
  clear(x, y, z) {
    const E = this.E,
      e = E.camera.position;
    return E.clear(e.x, e.y, e.z, x, y, z) && !E.blocked(x, y - 1.53, z, 0.1);
  }
  // Turns the player to where there is most room for the mirror.
  pick() {
    const E = this.E,
      pl = E.player;
    let best = -1;
    for (let i = 0; i < 16; i++) {
      const a = pl.yaw + (i * Math.PI) / 8,
        d = room(
          (d) =>
            E.clear(pl.x, pl.y + 1.5, pl.z, pl.x + Math.sin(a) * d, pl.y + 1.3, pl.z + Math.cos(a) * d) &&
            !E.blocked(pl.x + Math.sin(a) * d, pl.y + 0.1, pl.z + Math.cos(a) * d, 0.12),
          2.9,
          0.15,
        );
      if (d > best + 0.05) {
        best = d;
        this.face = a;
      }
    }
    this.far = Math.max(1, best);
  }
  // Once a frame, after the eyes have moved.
  update(dt) {
    const E = this.E,
      pl = E.player,
      c = E.camera;
    dt = Math.min(dt, 0.1);
    if (this.last && dt > 0) {
      const k = ease(12, dt),
        x = (pl.x - this.last.x) / dt,
        z = (pl.z - this.last.z) / dt,
        ok = Math.hypot(x, z) < 30;
      this.vx += ((ok ? x : 0) - this.vx) * k;
      this.vz += ((ok ? z : 0) - this.vz) * k;
    }
    (this.last ||= new THREE.Vector3()).set(pl.x, pl.y, pl.z);
    if (this.glass) {
      const a = this.face,
        y = pl.y,
        w = (this.k += (this.want - this.k) * ease(6, dt)),
        d = this.far * (1 - w) + 0.86 * w,
        h = 1.02 + 0.62 * w;
      this.pos.set(pl.x + Math.sin(a) * d, y + h + 0.1 * (1 - w) + 0.01, pl.z + Math.cos(a) * d);
      this.look(pl.x, y + h - 0.07 * (1 - w), pl.z);
      return;
    }
    if (!this.on || !this.free) {
      this.back = Math.min(this.back, 1.2);
      return;
    }
    // Over the right shoulder, looking at whatever the eyes look at.
    c.getWorldDirection(this.d);
    this.r.crossVectors(this.d, this.up).normalize();
    const w = E.weapons.cast(c.position, this.d, 30),
      hit = Math.max(2.2, w?.t ?? 30);
    this.aim += (hit - this.aim) * ease(hit < this.aim ? 9 : 5, dt);
    const armed = this.armed,
      far = armed ? BEHIND * 0.78 : BEHIND,
      side = (d) => SHOULDER * Math.min(1, d / 1.2),
      at = (d) =>
        this.v
          .copy(c.position)
          .addScaledVector(this.d, -d)
          .addScaledVector(this.r, side(d))
          .setY(Math.max(pl.y + 0.28, c.position.y - this.d.y * d + 0.06)),
      d = room((q) => {
        at(q);
        return this.clear(this.v.x, this.v.y, this.v.z);
      }, far);
    this.back = d < this.back ? d + (this.back - d) * 0.25 : this.back + (d - this.back) * ease(3.5, dt);
    if (this.back > NEAREST) {
      this.pos.copy(at(this.back));
      this.v.copy(c.position).addScaledVector(this.d, Math.max(this.aim, 3));
      this.look(this.v.x, this.v.y, this.v.z);
    }
  }
  look(x, y, z) {
    this.m ||= new THREE.Matrix4();
    this.q.setFromRotationMatrix(this.m.lookAt(this.pos, this.v.set(x, y, z), this.up));
  }
  get armed() {
    return GUNNED.includes(this.E.toolNow());
  }
  enter() {
    if (this.depth++ || !(this.in = this.live)) return;
    const c = this.E.camera;
    this.was.copy(c.position);
    this.wasQ.copy(c.quaternion);
    c.position.copy(this.pos);
    c.quaternion.copy(this.q);
    c.updateMatrixWorld();
    this.kids = c.children.map((k) => [k, k.visible]);
    for (const [k] of this.kids) k.visible = false;
  }
  leave() {
    if (--this.depth || !this.in) return;
    const c = this.E.camera;
    c.position.copy(this.was);
    c.quaternion.copy(this.wasQ);
    c.updateMatrixWorld();
    for (const [k, v] of this.kids) k.visible = v;
  }
  // Poses the body and draws it. film: somebody else is making a picture of the player.
  draw(life, dt, film = false) {
    const E = this.E,
      pl = E.player,
      p = this.figure(),
      o = this.goal,
      c = p.cur,
      t = life.t,
      tool = E.toolNow(),
      air = !pl.grounded && !this.glass,
      v = Math.hypot(this.vx, this.vz),
      armed = this.armed && !this.glass;
    for (const g of Object.values(this.arms)) g.visible = false;
    this.flame.visible = false;
    const want = this.glass
      ? this.face + (E.wardrobe?.turn || 0)
      : facing(pl.yaw, this.vx, this.vz, armed || E.weapons.swing > 0);
    this.turned = (this.turned ?? want) + angle(want - (this.turned ?? want)) * (this.glass ? 1 : ease(11, dt));
    p.state = 'act';
    p.act = 'stand';
    p.fist = tool === FISTS && E.weapons.swing > 0 && !this.glass;
    p.spot = null;
    p.talk = 0;
    p.roll = 0;
    Object.assign(p, { x: pl.x, y: pl.y, z: pl.z, yaw: this.turned });
    const go = v > 0.45 && !air && !this.glass;
    if (go) {
      this.ph =
        (this.ph || 0) +
        dt * (v > 4.6 ? v * 1.32 + 3 : v * 1.9 + 2.2) * (backwards(this.turned, this.vx, this.vz) ? -1 : 1);
      v > 4.6 ? run(o.fill(0), this.ph, 1) : walk(o.fill(0), this.ph, Math.min(1.1, (v - 1.1) * 0.32));
    } else {
      const V = E.vigor?.act;
      pose(o, V || 'idle', t, 0);
      if (V && !this.glass) {
        p.act = V;
        p.spot = E.vigor.on.s;
        p.yaw = this.turned = p.spot.yaw;
      }
    }
    if (this.glass) o[J.look] *= 0.2;
    if (air && !E.flying()) {
      o[J.lP] = 0.75;
      o[J.lK] = 1.1;
      o[J.rP] = 0.1;
      o[J.rK] = 0.55;
      o[J.LP] = 0.5;
      o[J.RP] = 0.35;
      o[J.LR] = 0.5;
      o[J.RR] = 0.5;
      o[J.LE] = o[J.RE] = 0.6;
      o[J.drop] = 0.02;
    }
    if (E.flying()) {
      o[J.LR] = o[J.RR] = 0.6;
      o[J.lP] = 0.12;
      o[J.rK] = 0.35;
      o[J.drop] = 0.02;
    }
    const nod = -pl.pitch;
    if (armed) {
      const a = this.goal.slice();
      if (tool === REVOLVER) {
        pose(o, 'aim', t, 0);
        p.act = 'aim';
      } else soldierArms(o, 1);
      for (const k of [J.LP, J.RP]) o[k] += pl.pitch * 0.95;
      for (const k of [J.lP, J.lR, J.lK, J.rP, J.rR, J.rK, J.drop]) o[k] = a[k];
      o[J.nod] = nod * 0.7;
      o[J.lean] += nod * 0.12;
    } else if (!this.glass && !film) o[J.nod] += Math.max(-0.6, Math.min(0.5, nod * 0.75));
    if (tool === FISTS && E.weapons.swing > 0 && !this.glass) {
      const s = Math.sin(E.weapons.swing * Math.PI),
        k = E.weapons.side > 0;
      o[k ? J.RP : J.LP] = 0.7 + s * 0.85;
      o[k ? J.RE : J.LE] = 1.7 - s * 1.6;
      o[k ? J.LP : J.RP] = 0.7;
      o[k ? J.LE : J.RE] = 1.9;
      o[J.twist] = (k ? 1 : -1) * s * 0.45;
    }
    if (tool === CHARGE && !this.glass) {
      o[J.RP] = 0.55;
      o[J.RE] = 1.0;
      p.act = 'pack';
    }
    if (E.phone?.on) {
      o[J.RP] = 0.55;
      o[J.RE] = 1.75;
      o[J.RY] = 0.45;
      o[J.nod] = 0.35;
      p.act = 'phone';
    }
    const k = dt > 0 ? ease(16, dt) : 1;
    for (let i = 0; i < N; i++) c[i] += (o[i] - c[i]) * (this.fresh ? k : 1);
    this.fresh = true;
    p.ph = this.ph || 0;
    const walks = go && !air && !E.flying();
    life.body(
      p,
      this.glass || air || E.flying()
        ? ((p.sway = p.shift = 0), p.bear && (p.bear.on = p.bear.feet = false), c)
        : life.bear(p, c, o, 2.5, dt, walks, armed || p.act === 'phone'),
      2.5,
      false,
    );
    const R = E.you.G.R,
      g = armed && this.arms[tool];
    if ((E.weapons.kick > 0.72 && armed) || g) {
      this.e ||= new THREE.Euler();
      this.e.set(pl.pitch, pl.yaw, 0, 'YXZ');
      const L = new THREE.Vector3(0, 0, -1).applyEuler(this.e);
      this.tip.setFromMatrixPosition(R);
      if (g) {
        g.visible = true;
        g.position.copy(this.tip);
        g.rotation.copy(this.e);
        if (tool === BAZOOKA) g.position.y += 0.1;
      }
      this.tip.addScaledVector(
        L,
        tool === BAZOOKA ? 0.55 : -BARREL[tool === REVOLVER ? 'revolver' : tool === RIFLE ? 'rifle' : 'sniper'][2],
      );
      this.tip.y += 0.07;
      if (E.weapons.kick > 0.72) {
        this.flame.visible = true;
        this.flame.position.copy(this.tip);
        this.flame.scale.setScalar(tool === BAZOOKA ? 0.2 : 0.09);
      }
    }
  }
  // Where shots seem to come from, or null for the gun in front of the eyes.
  muzzle() {
    return this.live && this.armed ? this.tip.clone() : null;
  }
}
