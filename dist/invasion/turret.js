// The auto turrets of Camp Cordial: they guard the yard and the shield core. Asleep on a quiet day, awake once the alarm has gone off, and Doc Marlowe's engineers can turn one round for good.
// Pure and tested in tests/: mode(), ease(), bite(). Turrets connects them to the running game through E. Where they stand is TURRETS in base.js; tools/pack_turret.py makes the model.
import * as THREE from '../vendor/three/three.module.min.js';
import { CAMPS, TURRETS } from '../buildings/base.js';
import { aimChance } from '../people/pursuit.js';
import { TEAMS } from './teams.js';

export const TURRET = {
  name: 'Auto turret',
  hits: 12, // bullets it takes; anything that explodes is enough at once
  range: 25,
  blind: 3.2, // nearer than this its barrels reach over whoever stands there
  turn: 1.15, // radians a second: somebody who runs round it close by is faster
  lock: 0.9, // seconds the lamp is red before it fires
  burst: 4,
  gap: 0.15,
  rest: 1.8,
  harm: 6, // what a round takes off the player; through the body of a car less
  car: 3,
  wound: 11, // off a soldier
  work: 6, // seconds an engineer needs
  beside: 3, // metres from which they can
};
// Metres: how high the plinth is; above it, the ring the neck turns on and the joint the gun tilts on; from that joint, where the shots leave its two barrels (up, out, to either side) and the lamp.
export const SHAPE = { plinth: 0.2, ring: 0.586, joint: 0.779, muzzle: [0.17, 1.72, 0.26], lamp: [0, 0.54, 0.3] };
const PARTS = ['foot', 'neck', 'gun'];
const TIP = [-0.45, 0.6],
  DROOP = 0.32,
  LOOK = 110,
  NEAR = 20,
  LAMPS = { off: 0x1c1f1d, theirs: 0xffb02e, lock: 0xff2a1a, ours: 0x2fa8ff };
// What a turret does now. w: {phase, taken, turned, chase}, chase: whether somebody is being hunted in the base. Returns 'off', 'theirs' or 'ours'.
export function mode(t, w) {
  const ours = w.turned.includes(t.id);
  if (w.phase === 'war') return ours ? 'ours' : w.taken.includes(t.place) ? 'off' : 'theirs';
  return w.phase === 'quiet' && w.chase ? (ours ? 'ours' : 'theirs') : 'off';
}
// Turns an angle towards another by at most `most`, the short way round.
export function ease(from, to, most) {
  const d = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + Math.max(-most, Math.min(most, d));
}
// How many hits a bullet counts for. force: as in Weapons.bullet(), more for the sniper rifle.
export const bite = (force) => (force > 1 ? 4 : 1);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export class Turrets {
  constructor(E) {
    this.E = E;
    this.slow = 0;
    this.list = TURRETS.map((t) => {
      const c = CAMPS.find((c) => c.id === t.camp),
        o = { ...t, key: c.key, x: c.ix * E.CELL + t.at[0], y: 0.17 + SHAPE.plinth, z: c.iz * E.CELL + t.at[1] };
      // `enemy` as on their tanks: soldiers leave it to those with rockets.
      return Object.assign(o, { home: t.yaw, turret: true, enemy: true, p: null, mode: 'off' }, this.fresh(o));
    });
  }
  fresh(t) {
    return { yaw: t.yaw, pitch: DROOP, hp: TURRET.hits, hack: 0, lock: 0, left: 0, wait: 0, aim: null };
  }
  // Whether soldiers have a reason to fire a rocket at it. Not while one of them is at work on it.
  live(t) {
    return !!t.p?.alive && t.mode === 'theirs' && t.hack <= 0;
  }
  get foes() {
    return this.list.filter((t) => this.live(t));
  }
  // ---------- Whom it shoots at ----------
  eye(t, q) {
    const l = dist(t, q) || 1;
    return [
      t.x + ((q.x - t.x) / l) * SHAPE.muzzle[1],
      t.y + SHAPE.joint + SHAPE.muzzle[0],
      t.z + ((q.z - t.z) / l) * SHAPE.muzzle[1],
    ];
  }
  sees(t, q) {
    const E = this.E,
      e = this.eye(t, q);
    return q === E.player ? E.pursuit.sees(...e) : E.clear(...e, q.x, (q.y || 0) + 1.2, q.z);
  }
  targets(t) {
    const E = this.E;
    if (t.mode === 'ours') return E.life.people.filter((p) => p.warden && !p.dead && p.state === 'hunt');
    // On a quiet day the player's troubles need not be the soldiers', and the other way round.
    return [...E.squad.up.filter((p) => !p.unarmed), ...(E.pursuit.chasing && !E.pursuit.sheltered ? [E.player] : [])];
  }
  look(t) {
    const R = TURRET.range;
    return (
      this.targets(t)
        .map((q) => ({ q, d: dist(t, q) - (q === t.aim ? 3 : 0) }))
        .filter((o) => o.d < R && dist(t, o.q) > TURRET.blind && Math.abs((o.q.y || 0) - t.y) < 8)
        .sort((a, b) => a.d - b.d)
        .slice(0, 5)
        .find((o) => this.sees(t, o.q))?.q || null
    );
  }
  // ---------- Damage ----------
  // A bullet of the player's. p: the part it met.
  struck(p, force) {
    const t = p?.turret && this.list.find((t) => t.p === p);
    if (!t || !p.alive) return;
    const E = this.E;
    t.hp -= bite(force);
    E.hud?.hit(t.hp <= 0);
    E.sound('clank', E.nearness(t.x, t.z), [t.x, t.z]);
    if (t.hp > 0) return;
    E.weapons.flash(new THREE.Vector3(t.x, t.y + 1, t.z), 0xff8a2a, 2.4, 0.35);
    E.sound('boom', 0.5 * E.nearness(t.x, t.z), [t.x, t.z]);
    E.setAlive(p, false);
    E.cover.event('destroy', t.x, t.z);
    E.notify('Turret destroyed');
  }
  // However it was broken: what stands there after a repair is one of theirs again.
  broken(t) {
    const T = this.E.war.turned;
    Object.assign(t, this.fresh(t));
    if (T.includes(t.id)) {
      T.splice(T.indexOf(t.id), 1);
      this.E.saveWar();
    }
  }
  // ---------- Turning one round ----------
  engineer(t) {
    return this.E.squad.up.find(
      (p) => TEAMS[p.team].doctor && !p.unarmed && Math.abs(p.y - t.y) < 1.5 && dist(p, t) < TURRET.beside,
    );
  }
  work(t, dt) {
    const E = this.E,
      p = E.war.phase !== 'won' && !E.war.turned.includes(t.id) && this.engineer(t);
    if (!p) {
      t.hack = Math.max(0, t.hack - dt);
      return;
    }
    if (t.hack === 0) E.sound('set', E.nearness(t.x, t.z), [t.x, t.z]);
    if ((t.hack += dt) < TURRET.work) return;
    Object.assign(t, { hack: 0, lock: 0, left: 0, aim: null, wait: 1 });
    E.war.turned.push(t.id);
    E.saveWar();
    E.sound('good');
    E.notify('The turret is yours');
    E.caption(
      {
        name: p.name,
        what: 'Radio',
        line:
          E.war.phase === 'war'
            ? 'I told it who we are. It said it had always wondered.'
            : 'It is ours. It will pretend to be theirs until you give the signal. It is quite good at it.',
      },
      5,
    );
  }
  hint() {
    const E = this.E,
      pl = E.player,
      t = this.list.find((t) => t.p?.alive && dist(t, pl) < 4 && Math.abs(pl.y - t.y) < 1.5);
    if (!t || E.war.phase === 'won') return null;
    if (t.hack > 0) return 'Turning it round · ' + Math.floor((t.hack / TURRET.work) * 100) + '%';
    if (E.war.turned.includes(t.id)) return E.squad.up.length ? 'This turret is yours' : null;
    return E.squad.up.some((p) => TEAMS[p.team].doctor) ? 'Bring an engineer beside it to turn it round' : null;
  }
  // ---------- Fire ----------
  fire(t) {
    const E = this.E,
      q = t.aim,
      [up, out, side] = SHAPE.muzzle,
      s = Math.sin(t.yaw),
      c = Math.cos(t.yaw),
      k = t.left % 2 ? side : -side, // one barrel after the other
      a = [t.x + s * out + c * k, t.y + SHAPE.joint + up - Math.sin(t.pitch) * out, t.z + c * out - s * k],
      me = q === E.player,
      veh = me && E.getVehicle(),
      d = dist(t, q),
      hit = Math.random() < aimChance(d, me ? E.pursuit.speed() : q.v || 0) * 0.75;
    E.sound('mg', 0.7 * E.nearness(t.x, t.z), [t.x, t.z]);
    const got = E.weapons.incoming(
      ...a,
      q.x,
      (q.y || 0) + (veh ? 0.95 : 1.2),
      q.z,
      hit,
      t.mode === 'ours' ? 0x9fe0ff : 0xffc48a,
    );
    if (!got) return;
    if (me) E.pursuit.hurt(veh ? TURRET.car : TURRET.harm, 'turret', [t.x, t.z]);
    else if (t.mode === 'theirs') E.squad.hurt(q, TURRET.wound, t.x, t.z);
    else E.squad.wing(q, t);
  }
  // Turn, wait for the lamp, fire, rest.
  step(t, dt) {
    t.wait -= dt;
    const q = t.aim;
    if (t.mode === 'off' || !q) {
      t.lock = t.left = 0;
      const on = t.mode !== 'off';
      t.yaw = ease(t.yaw, t.home + (on ? Math.sin(this.E.life.t * 0.5 + t.x) * 0.9 : 0), dt * TURRET.turn * 0.5);
      t.pitch = ease(t.pitch, on ? 0 : DROOP, dt * 0.6);
      return;
    }
    const d = dist(t, q),
      to = Math.atan2(q.x - t.x, q.z - t.z),
      dip = Math.atan2(t.y + SHAPE.joint - (q.y || 0) - 1.1, d);
    t.yaw = ease(t.yaw, to, dt * TURRET.turn);
    t.pitch = ease(t.pitch, Math.max(TIP[0], Math.min(TIP[1], dip)), dt * TURRET.turn);
    const on = Math.abs(ease(t.yaw, to, 9) - t.yaw) < 0.09 && d > TURRET.blind;
    if (t.left > 0) {
      if (t.wait > 0) return;
      if (on) this.fire(t);
      t.wait = --t.left ? TURRET.gap : TURRET.rest;
      t.lock = 0;
    } else if (!on || t.wait > 0) t.lock = 0;
    else {
      if (t.lock === 0 && q === this.E.player) this.E.sound('beep', 1, [t.x, t.z]);
      if ((t.lock += dt) >= TURRET.lock) {
        t.left = TURRET.burst;
        t.wait = 0;
      }
    }
  }
  // ---------- Picture ----------
  // One batch for all of them, near and far, so that they cost seven draws together at most.
  async load() {
    const E = this.E,
      n = this.list.length;
    let part;
    try {
      const { GLTFLoader } = await import('../vendor/three/addons/loaders/GLTFLoader.js'),
        L = new GLTFLoader(),
        [near, far] = await Promise.all(
          ['turret', 'turret-far'].map((f) => L.loadAsync(new URL('../assets/' + f + '.glb', import.meta.url).href)),
        ),
        of = (f, k) => f.scene.getObjectByName(k);
      // One picture a frame: together they would be felt.
      const m = of(near, 'gun').material;
      for (const k of ['map', 'normalMap', 'roughnessMap'])
        if (m[k]) {
          E.renderer.initTexture(m[k]);
          await new Promise((r) => requestAnimationFrame(r));
        }
      const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6, metalness: 0.35 });
      part = {
        near: PARTS.map((k) => [of(near, k).geometry, m]),
        far: PARTS.map((k) => [of(far, k).geometry, plain]),
      };
    } catch (e) {
      console.warn('The turrets have a simple shape.', e);
      const m = new THREE.MeshStandardMaterial({ color: 0x5b6350, roughness: 0.6, metalness: 0.4 }),
        foot = new THREE.CylinderGeometry(0.5, 0.75, SHAPE.ring, 10).translate(0, SHAPE.ring / 2, 0),
        neck = new THREE.BoxGeometry(0.5, 0.25, 0.4).translate(0, 0.12, 0),
        gun = new THREE.BoxGeometry(0.6, 0.45, 2.2).translate(0, 0.3, 0.6);
      part = {
        near: [
          [foot, m],
          [neck, m],
          [gun, m],
        ],
      };
      part.far = part.near;
    }
    const make = ([g, m], cast) => {
      const q = new THREE.InstancedMesh(g, m, n);
      q.castShadow = cast;
      q.receiveShadow = true;
      q.frustumCulled = false;
      q.count = 0;
      return q;
    };
    const lamp = new THREE.InstancedMesh(new THREE.SphereGeometry(0.08, 12, 8), new THREE.MeshBasicMaterial(), n);
    lamp.setColorAt(0, new THREE.Color());
    lamp.frustumCulled = false;
    lamp.count = 0;
    const g = new THREE.Group();
    this.near = part.near.map((q) => make(q, true));
    this.far = part.far.map((q) => make(q, false));
    this.lamp = lamp;
    g.add(...this.near, ...this.far, lamp);
    await E.prepare?.(g);
    E.scene.add(g);
    this.group = g;
  }
  draw() {
    const { near, far, lamp, E } = this;
    if (!this.group) return;
    const n = [0, 0];
    let k = 0;
    for (const t of this.list) {
      if (!t.p?.alive) continue;
      const l = dist(t, E.player) < NEAR ? 0 : 1,
        [foot, neck, gun] = l ? far : near,
        i = n[l]++;
      O.rotation.set(0, t.home, 0);
      O.position.set(t.x, t.y, t.z);
      O.updateMatrix();
      foot.setMatrixAt(i, O.matrix);
      O.rotation.set(0, t.yaw, 0, 'YXZ');
      O.position.y = t.y + SHAPE.ring;
      O.updateMatrix();
      neck.setMatrixAt(i, O.matrix);
      O.rotation.x = t.pitch;
      O.position.y = t.y + SHAPE.joint;
      O.updateMatrix();
      gun.setMatrixAt(i, O.matrix);
      O.matrix.multiply(M.makeTranslation(...SHAPE.lamp));
      lamp.setMatrixAt(k, O.matrix);
      lamp.setColorAt(k++, C.setHex(LAMPS[t.mode === 'theirs' && (t.lock > 0 || t.left > 0) ? 'lock' : t.mode]));
    }
    for (const [l, L] of [near, far].entries())
      for (const q of L) {
        q.visible = n[l] > 0;
        q.count = n[l];
        q.instanceMatrix.needsUpdate = true;
      }
    lamp.visible = k > 0;
    lamp.count = k;
    lamp.instanceMatrix.needsUpdate = lamp.instanceColor.needsUpdate = true;
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      c = CAMPS[1],
      far = Math.max(Math.abs(E.player.x - c.ix * E.CELL), Math.abs(E.player.z - c.iz * E.CELL)) - E.CELL * 1.5;
    if (far > LOOK) {
      if (this.group) this.group.visible = false;
      return;
    }
    // Long before anybody can see one.
    if (!this.asked) {
      this.asked = true;
      this.load();
    }
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.3;
      const W = E.war,
        w = {
          phase: W.phase,
          taken: W.taken,
          turned: W.turned,
          chase: E.pursuit.chasing && !!E.base.here() && (E.pursuit.feud > 0 || E.cover.ease.armed),
        };
      for (const t of this.list) {
        const ch = E.chunks.get(t.key);
        if (t.p?.ch !== ch || !ch?.detail) t.p = (ch?.detail && ch.parts.find((p) => p.turret === t.id)) || null;
        if (!t.p) continue;
        if (!t.p.alive) {
          if (!t.gone) this.broken(t);
          t.gone = true;
          t.mode = 'off';
          continue;
        }
        t.gone = false;
        t.mode = mode(t, w);
        t.aim = t.mode === 'off' ? null : this.look(t);
      }
    }
    for (const t of this.list)
      if (t.p?.alive) {
        this.work(t, dt);
        this.step(t, dt);
      }
    if (this.group) this.group.visible = true;
    this.draw();
  }
  reset() {
    for (const t of this.list) Object.assign(t, this.fresh(t), { p: null, mode: 'off', gone: false });
  }
}
const O = new THREE.Object3D(),
  M = new THREE.Matrix4(),
  C = new THREE.Color();
