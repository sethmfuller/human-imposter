// The command view (M): the player looks at the city from above, time nearly stands still, and squads are moved with the mouse.
// ground(), middle() and apart() are pure and tested in tests/.
import * as THREE from '../vendor/three/three.module.min.js';
import { TEAMS } from './teams.js';
import { lie, seen } from '../world/lie.js';

export const SLOW = 0.16; // how fast time runs meanwhile
const REACH = 85,
  LOW = 26,
  HIGH = 95,
  TILT = -1.08,
  PICK = 30; // metres from the player it can look; heights; the camera's angle; pixels around the pointer
const $ = (id) => document.getElementById(id),
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  css = (c) => '#' + c.toString(16).padStart(6, '0');
// Where a line of sight (from o, direction d) meets the ground of height(x, z), or null.
export function ground(o, d, height = () => 0) {
  if (d.y > -0.02) return null;
  let t = (o.y - height(o.x, o.z)) / -d.y;
  for (let i = 0; i < 6; i++) {
    const y = height(o.x + d.x * t, o.z + d.z * t);
    t = (o.y - y) / -d.y;
  }
  return { x: o.x + d.x * t, y: o.y + d.y * t, z: o.z + d.z * t };
}
// Moves labels that would cover each other upwards. L: [[x, y]] in pixels, changed in place.
export function apart(L, w = 92, h = 30) {
  const done = [];
  for (const p of L.slice().sort((a, b) => b[1] - a[1])) {
    for (let k = 0; k < 20; k++) {
      const q = done.find((q) => Math.abs(q[0] - p[0]) < w && Math.abs(q[1] - p[1]) < h);
      if (!q) break;
      p[1] = q[1] - h;
    }
    done.push(p);
  }
  return L;
}
// The middle of a squad: where most of them are, not somewhere between two groups.
export function middle(list) {
  if (!list.length) return null;
  const a = list[0],
    L = list.filter((q) => Math.hypot(q.x - a.x, q.z - a.z) < 14);
  return { x: L.reduce((s, q) => s + q.x, 0) / L.length, y: a.y, z: L.reduce((s, q) => s + q.z, 0) / L.length };
}

export class Command {
  constructor(E) {
    this.E = E;
    this.on = false;
    this.at = new THREE.Vector3();
    this.h = 58;
    this.k = 0;
    this.yaw = 0;
    this.keys = new Set();
    this.pool = [];
    this.v = new THREE.Vector3();
    this.from = new THREE.Vector3();
    $('commandClose').onclick = () => this.open(false);
    $('commandAll').onclick = () => this.pick(-1);
  }
  allowed() {
    const E = this.E;
    return !E.squad.up.length
      ? 'You have no soldiers to command'
      : E.player.y < -1 || E.basement.inside()
        ? 'There is nothing to see from down here'
        : null;
  }
  open(on) {
    const E = this.E;
    if (on === this.on) return;
    if (on) {
      const no = this.allowed();
      if (no) {
        E.notify(no);
        return;
      }
      this.at.set(E.player.x, 0, E.player.z);
      this.yaw = E.player.yaw;
      this.k = 0;
      this.from.copy(E.camera.position);
      E.release();
      E.sound('radio');
    }
    this.on = on;
    this.keys.clear();
    document.body.classList.toggle('commanding', on);
    $('command').classList.toggle('hidden', !on);
    if (!on) E.grab();
    E.squad.render();
  }
  pick(i) {
    this.E.squad.choose(i);
  }
  zoom(d) {
    this.h = clamp(this.h * (d > 0 ? 1.12 : 0.89), LOW, HIGH);
  }
  key(code) {
    if (code === 'KeyM' || code === 'Escape') {
      this.open(false);
      return;
    }
    this.keys.add(code);
  }
  camera(dt) {
    const E = this.E,
      c = E.camera,
      K = this.keys,
      f = (K.has('KeyW') || K.has('ArrowUp') ? 1 : 0) - (K.has('KeyS') || K.has('ArrowDown') ? 1 : 0),
      r = (K.has('KeyD') || K.has('ArrowRight') ? 1 : 0) - (K.has('KeyA') || K.has('ArrowLeft') ? 1 : 0),
      s = Math.sin(this.yaw),
      q = Math.cos(this.yaw),
      v = this.h * 0.9 * dt,
      pl = E.player;
    this.at.x += (-s * f + q * r) * v;
    this.at.z += (-q * f - s * r) * v;
    const dx = this.at.x - pl.x,
      dz = this.at.z - pl.z,
      l = Math.hypot(dx, dz);
    if (l > REACH) {
      this.at.x = pl.x + (dx / l) * REACH;
      this.at.z = pl.z + (dz / l) * REACH;
    }
    this.k = Math.min(1, this.k + dt * (E.calm() ? 9 : 1.9));
    const e = this.k * this.k * (3 - 2 * this.k),
      base = Math.max(0, E.height(this.at.x, this.at.z)),
      back = this.h / Math.tan(-TILT);
    this.v.set(this.at.x + s * back, base + this.h, this.at.z + q * back);
    c.position.lerpVectors(this.from, this.v, e);
    c.rotation.set(TILT * e + (1 - e) * pl.pitch, this.yaw, 0, 'YXZ');
    c.updateMatrixWorld();
  }
  screen(x, y, z) {
    const c = this.E.camera,
      v = seen(this.v.set(x, y, z), c).applyMatrix4(c.matrixWorldInverse);
    if (v.z > -1) return null;
    v.applyMatrix4(c.projectionMatrix);
    return Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05
      ? null
      : [((v.x + 1) / 2) * innerWidth, ((1 - v.y) / 2) * innerHeight];
  }
  // What is drawn over the city: [{x, y, z, kind, text, color, team, q}].
  marks() {
    const E = this.E,
      S = E.squad,
      L = [{ x: E.player.x, y: E.player.y + 1, z: E.player.z, kind: 'you', text: 'You' }];
    TEAMS.forEach((t, i) => {
      const M = S.up.filter((p) => p.team === i),
        m = middle(M);
      if (m)
        L.push({
          x: m.x,
          y: m.y + 2.4,
          z: m.z,
          kind: 'team',
          text: t.short + ' ' + M.length,
          color: css(t.color),
          team: i,
          sel: S.sel < 0 || S.sel === i,
        });
    });
    for (const p of S.up) L.push({ x: p.x, y: p.y + 1, z: p.z, kind: 'dot', color: css(TEAMS[p.team].color) });
    for (const p of S.members)
      if (p.wound) L.push({ x: p.x, y: p.y + 1, z: p.z, kind: 'hurt', text: 'Wounded ' + Math.ceil(p.wound.left) });
    const alert = E.cover.cover.exposed || S.fought;
    for (const w of E.life.people)
      if (
        w.warden &&
        w.state !== 'down' &&
        !w.leaving &&
        (w.state === 'hunt' || w.state === 'escort' || alert || w.guard)
      )
        L.push({ x: w.x, y: w.y + 1, z: w.z, kind: 'foe', q: w });
    for (const c of E.life.cars)
      if ((c.unit && c.crew.length) || c.wagon || c.enemy)
        L.push({
          x: c.x,
          y: (c.y || 0) + 1.5,
          z: c.z,
          kind: 'foe car',
          q: c,
          text: c.wagon ? 'Prison wagon' : c.enemy ? 'Tank' : 'Police',
        });
    E.squad.orders.forEach((o, i) => {
      if (o.kind !== 'follow' && S.up.some((p) => p.team === i))
        L.push({ x: o.x, y: o.y + 0.3, z: o.z, kind: 'goal', color: css(TEAMS[i].color) });
    });
    return L;
  }
  draw() {
    this.shown = [];
    const box = $('commandMarks');
    let n = 0;
    const L = this.marks()
      .map((m) => ({ ...m, p: this.screen(m.x, m.y, m.z) }))
      .filter((m) => m.p);
    for (const m of L) if (m.kind === 'team') m.p[1] -= 24;
    apart(L.filter((m) => m.kind === 'team').map((m) => m.p));
    for (const m of L) {
      const p = m.p;
      let el = this.pool[n];
      if (!el) {
        el = document.createElement('i');
        box.append(el);
        this.pool.push(el);
      }
      n++;
      const cls = 'mark ' + m.kind + (m.sel ? ' sel' : '');
      if (el.className !== cls) el.className = cls;
      if (el.textContent !== (m.text || '')) el.textContent = m.text || '';
      el.style.setProperty('--c', m.color || '');
      el.style.transform = `translate(${p[0].toFixed(1)}px,${p[1].toFixed(1)}px) translate(-50%,-50%)`;
      this.shown.push(m);
    }
    for (let i = n; i < this.pool.length; i++) this.pool[i].className = 'hidden';
  }
  near(x, y, kinds) {
    let b = null,
      d = PICK;
    for (const m of this.shown || []) {
      if (!kinds.includes(m.kind)) continue;
      const e = Math.hypot(m.p[0] - x, m.p[1] - y);
      if (e < d) {
        d = e;
        b = m;
      }
    }
    return b;
  }
  // A click: choose a squad, or send the chosen ones to a place or at somebody.
  click(x, y) {
    const E = this.E,
      S = E.squad,
      t = this.near(x, y, ['team']);
    if (t) {
      this.pick(S.sel === t.team ? -1 : t.team);
      return;
    }
    const f = this.near(x, y, ['foe', 'foe car']);
    if (f) {
      S.send({ who: f.q, x: f.q.x, y: f.q.y || 0, z: f.q.z });
      return;
    }
    const c = E.camera,
      o = c.position,
      d = new THREE.Vector3((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2, 0.5).unproject(c).sub(o).normalize(),
      high = (a, b) => Math.max(0, E.height(a, b)),
      g = lie.k > 0 ? lie.meet(o, d, 320, high) : ground(o, d, high);
    if (!g) return;
    // Not into a building: to its nearest side.
    let p = null;
    for (let r = 0; r < 16 && !p; r += 1.5)
      for (let i = 0; i < (r ? 14 : 1) && !p; i++) {
        const a = (i / 14) * Math.PI * 2,
          X = g.x + Math.cos(a) * r,
          Z = g.z + Math.sin(a) * r,
          Y = E.floorAt(X, Z, g.y + 0.4, g.y + 0.4);
        if (!E.blocked(X, Y + 0.05, Z, 0.35) && !E.roofed(X, Z)) p = { x: X, y: Y, z: Z };
      }
    if (p) S.send({ who: null, ...p });
    else E.notify('Nobody can stand there');
  }
  update(dt) {
    if (!this.on) return;
    const no = this.allowed();
    if (no) {
      this.E.notify(no);
      this.open(false);
      return;
    }
    this.draw();
  }
}
