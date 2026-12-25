// Fishing from the jetties in the river valleys. Pure: FISH, wait() (how long nothing happens), catchOf() (what bites), reel() (the line) and worth(). Angling does it, through E, the engine helpers from game.js; buildJetty() is the jetty.
import * as THREE from '../vendor/three/three.module.min.js';
import { gripGeometry } from '../vehicles/models.js';
import { valleyOf, along, riverV, offRoad, landY, WATER, PORTAL } from '../world/ground.js';
// often: how many of a hundred. kilos: least and most. price: dollars a kilo, or for the whole thing. fight: how hard it pulls. when: 'rain', 'night', 'dusk': only then.
export const FISH = {
  roach: {
    name: 'Roach',
    often: 24,
    kilos: [0.2, 0.9],
    price: 14,
    fight: 0.25,
    say: 'It looks surprised. They all do.',
  },
  perch: {
    name: 'Perch',
    often: 20,
    kilos: [0.3, 1.6],
    price: 18,
    fight: 0.4,
    say: 'Striped, like the ones in the picture.',
  },
  trout: {
    name: 'River trout',
    often: 16,
    kilos: [0.6, 3.4],
    price: 26,
    fight: 0.6,
    say: 'The restaurants ask for it by name. It does not have one.',
  },
  bream: {
    name: 'Bream',
    often: 10,
    kilos: [1, 4.5],
    price: 15,
    fight: 0.5,
    when: 'dusk',
    say: 'It only comes at the edges of the day.',
  },
  eel: {
    name: 'Eel',
    often: 9,
    kilos: [0.5, 2.6],
    price: 34,
    fight: 0.7,
    when: 'night',
    say: 'Residents nod to eels. Nobody says why.',
  },
  pike: {
    name: 'Pike',
    often: 7,
    kilos: [2, 11],
    price: 24,
    fight: 0.95,
    say: 'More teeth than a dentist would allow.',
  },
  salmon: {
    name: 'Salmon',
    often: 9,
    kilos: [2.5, 12],
    price: 36,
    fight: 0.9,
    when: 'rain',
    say: 'It was on its way home, and in the rain, too.',
  },
  carp: {
    name: 'Golden carp',
    often: 1.5,
    kilos: [4, 14],
    price: 90,
    fight: 0.85,
    say: 'Somebody let it go here so that somebody could catch it.',
  },
  boot: { name: 'A boot', often: 5, whole: 2, fight: 0.1, say: 'Size nine. Its owner may be further down.' },
  phone: {
    name: 'A phone, still ringing',
    often: 3,
    whole: 35,
    fight: 0.12,
    say: 'You let it ring. It would only be for somebody else.',
  },
  umbrella: {
    name: 'An umbrella',
    often: 3,
    whole: 8,
    fight: 0.35,
    when: 'rain',
    say: 'It opened on the way up. That was the fight.',
  },
  probe: {
    name: 'A small silver disc',
    often: 1,
    whole: 400,
    fight: 0.8,
    say: 'It hums, and is warm. The cool box pays at once and asks nothing.',
  },
};
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const dusk = (h) => (h >= 5 && h < 8) || (h >= 18 && h < 21),
  night = (h) => h >= 21 || h < 5;
const suits = (f, { hour = 12, rain = false } = {}) =>
  !f.when || (f.when === 'rain' && rain) || (f.when === 'night' && night(hour)) || (f.when === 'dusk' && dusk(hour));
// Seconds until something bites. Rain and the edges of the day help.
export const wait = (r, { hour = 12, rain = false } = {}) =>
  (3.5 + r * 11) * (rain ? 0.6 : 1) * (dusk(hour) ? 0.65 : 1);
// a: which one, b: how big; both 0 to 1. Big ones are rare.
export function catchOf(a, b, now = {}) {
  const L = Object.keys(FISH).filter((k) => suits(FISH[k], now)),
    all = L.reduce((n, k) => n + FISH[k].often, 0);
  let q = clamp(a, 0, 0.999999) * all,
    k = L[0];
  for (k of L) {
    if ((q -= FISH[k].often) < 0) break;
  }
  const f = FISH[k];
  return { kind: k, kilos: f.whole ? 0 : Math.round((f.kilos[0] + (f.kilos[1] - f.kilos[0]) * b ** 2.4) * 10) / 10 };
}
export const worth = (c) => {
  const f = Object.hasOwn(FISH, c.kind) && FISH[c.kind];
  return f ? f.whole || Math.max(1, Math.round(f.price * c.kilos)) : 0;
};
// How hard it pulls now: FISH.fight, more for a heavy one, in runs that come and go.
export const tug = (c, t) => {
  const f = FISH[c.kind],
    k = f.whole ? 0 : (c.kilos - f.kilos[0]) / (f.kilos[1] - f.kilos[0]);
  return (
    f.fight *
    (0.7 + 0.5 * k) *
    (0.55 + 0.45 * Math.sin(t * 1.7 + Math.sin(t * 0.63) * 2) + (Math.sin(t * 0.9) > 0.55 ? 0.35 : 0))
  );
};
// One step of reeling in. s: {line (metres out), pull (0: slack, 1: snaps), slack (seconds), t}. hold: the player reels. Returns 'in', 'snap', 'lost' or null.
export function reel(s, hold, dt, c) {
  s.t += dt;
  const p = Math.max(0, tug(c, s.t));
  s.pull = clamp(s.pull + (hold ? 0.3 + p * 0.55 : -0.8 + p * 0.35) * dt, 0, 1);
  s.line = Math.max(0, s.line + (hold ? -(2.6 - p * 1.1) : p * 0.6) * dt);
  s.slack = s.pull <= 0.02 && !hold ? s.slack + dt : 0;
  return s.pull >= 1 ? 'snap' : s.slack > 2.6 || s.line > 26 ? 'lost' : s.line <= 0.6 ? 'in' : null;
}
// Where a jetty can stand on this block's half of the valley, or null: {x, z, v, s} with s: which way the water is (-1 north, 1 south).
export function jettyAt(l) {
  const V = valleyOf(l.iz);
  if (!V) return null;
  const k = l.iz === V.r ? -1 : 1;
  for (const dx of [9, -9, 14, -14, 5]) {
    const x = l.x + dx,
      u = along(V, x);
    if (Math.abs(u) < PORTAL + 14 || Math.abs(u) > 200) continue;
    for (const s of [-1, 1]) {
      const v = riverV(u) - s * 10.6;
      if (Math.sign(v) !== k || Math.abs(v) < 4.5 || Math.abs(v) > 36) continue;
      let ok = true;
      for (let i = -4; i <= 6 && ok; i++) for (const w of [-1.5, 1.5]) if (offRoad(u + w, v - s * i) < 8) ok = false;
      if (ok) return { x, z: V.z + v, v, s };
    }
  }
  return null;
}
export const DECK = WATER + 0.62;
export function buildJetty(E, ch, put) {
  const j = jettyAt(ch.l);
  if (!j) return;
  const { x, z, s } = j,
    WOOD = 0x8a6f52,
    DARK = 0x5f4b38;
  put('jetty', () => {
    const p = E.part(ch, 'Jetty', x, DECK - 0.1, z, 2.5, 0.2, 8, WOOD, { solid: false, kind: 'prop' });
    ch.floors.push({ minX: x - 1.25, maxX: x + 1.25, minY: DECK - 0.12, maxY: DECK, minZ: z - 4, maxZ: z + 4, p });
    for (let i = 0; i < 30; i++)
      E.box(
        ch,
        x + (((i * 37) % 5) - 2) * 0.008,
        DECK - 0.03 + ((i * 13) % 3) * 0.004,
        z - 3.87 + i * 0.267,
        2.42 + ((i * 7) % 4) * 0.03,
        0.06,
        0.245,
        i % 3 ? WOOD : 0x94795a,
        p,
        'wood',
      );
    for (const k of [-1, 1]) {
      E.box(ch, x + k * 0.95, DECK - 0.13, z, 0.14, 0.14, 7.9, DARK, p, 'wood');
      for (const t of [-3.7, -0.4, 2.8, 3.8]) {
        const h = t * s > 3 ? 1.0 : 0.12;
        E.shape(ch, x + k * 1.14, DECK + h / 2 - 1.2, z + t, 0.17, 2.4 + h, 0.17, DARK, 'cyl', 'wood', p);
      }
    }
  });
  const b = z - s * 2.6;
  put('jetty.rack', () => {
    const p = E.part(ch, 'Rod rack', x - 0.98, DECK + 0.55, b, 0.3, 1.1, 1.1, DARK, { kind: 'prop' });
    for (const t of [-0.45, 0.45]) E.box(ch, x - 1.0, DECK + 0.5, b + t, 0.08, 1.0, 0.08, DARK, p, 'wood');
    for (const y of [0.35, 0.85]) E.box(ch, x - 1.0, DECK + y, b, 0.1, 0.06, 1.1, WOOD, p, 'wood');
    for (let i = 0; i < 4; i++) {
      E.shape(
        ch,
        x - 0.93,
        DECK + 1.15,
        b - 0.33 + i * 0.22,
        0.022,
        2.2,
        0.022,
        [0x2b2f33, 0x6e3b2a, 0x2f5a4a, 0x2b2f33][i],
        'cyl',
        'plain',
        p,
        0,
        0,
        0.05,
      );
      E.shape(ch, x - 0.9, DECK + 0.55, b - 0.33 + i * 0.22, 0.05, 0.07, 0.07, 0xb9bdc0, 'ball', 'metal', p);
    }
  });
  put('jetty.box', () => {
    const p = E.part(ch, 'Cool box', x + 0.82, DECK + 0.22, b, 0.55, 0.44, 0.8, 0x2f6f9c, { kind: 'prop' });
    E.box(ch, x + 0.82, DECK + 0.19, b, 0.5, 0.38, 0.74, 0x2f6f9c, p, 'plain');
    E.box(ch, x + 0.82, DECK + 0.42, b, 0.54, 0.08, 0.78, 0xf1ede2, p, 'plain');
    E.box(ch, x + 0.82, DECK + 0.49, b, 0.06, 0.05, 0.34, 0xf1ede2, p, 'plain');
  });
  E.sign(ch, 'FISH BOUGHT BY WEIGHT', x + 0.545, DECK + 0.24, b, 0.66, 0.16, '#f1ede2', '#2f4f68', -Math.PI / 2);
  ch.jetty = { x, z, s, y: DECK };
}

export const AWAY = [3.5, 11.5]; // how far a cast can go, in metres
const depth = (x, z) => {
  const V = valleyOf(Math.round(z / 54));
  return V ? WATER - landY(V, x, z - V.z) : -1;
};
export class Angling {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.rod = null;
    this.w = new THREE.Vector3();
  }
  near() {
    const E = this.E,
      p = E.player;
    for (const ch of E.localChunks(p.x, p.z, 1)) {
      const j = ch.jetty;
      if (j && Math.abs(p.x - j.x) < 1.6 && Math.abs(p.z - j.z) < 4.3 && Math.abs(p.y - j.y) < 0.7) return j;
    }
    return null;
  }
  make() {
    if (this.rod) return;
    const E = this.E,
      std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.6, ...o }),
      g = (this.rod = new THREE.Group()),
      add = (geo, m, x, y, z, rx = 0) => {
        const q = new THREE.Mesh(geo, m);
        q.position.set(x, y, z);
        q.rotation.x = rx;
        g.add(q);
        return q;
      };
    // The rod points forward and up; it bends at the tip, segment by segment.
    this.joints = [];
    let at = g;
    const N = 7;
    for (let i = 0; i < N; i++) {
      const j = new THREE.Group();
      j.position.set(0, 0, i ? -0.27 : -0.05);
      at.add(j);
      const a = 0.0095 - i * 0.0011,
        m = new THREE.Mesh(
          new THREE.CylinderGeometry(a * 0.86, a, 0.275, 9).rotateX(-Math.PI / 2).translate(0, 0, -0.135),
          std(0x2b3a33, { roughness: 0.35 }),
        );
      j.add(m);
      if (i) {
        const r = new THREE.Mesh(
          new THREE.TorusGeometry(0.011 - i * 0.001, 0.0016, 5, 12),
          std(0xc9ced1, { metalness: 0.8, roughness: 0.3 }),
        );
        r.position.set(0, -0.012, 0);
        j.add(r);
      }
      this.joints.push(j);
      at = j;
    }
    this.tip = new THREE.Object3D();
    this.tip.position.z = -0.27;
    at.add(this.tip);
    add(
      new THREE.CylinderGeometry(0.0165, 0.0165, 0.3, 12),
      std(0xb58a5a, { roughness: 0.9 }),
      0,
      0,
      0.06,
      Math.PI / 2,
    );
    const s = (this.spool = add(
      new THREE.CylinderGeometry(0.034, 0.034, 0.03, 18),
      std(0x9aa1a5, { metalness: 0.7, roughness: 0.35 }),
      0,
      -0.062,
      -0.03,
    ));
    s.rotation.z = Math.PI / 2;
    this.crank = new THREE.Group();
    this.crank.position.set(0.03, -0.062, -0.03);
    this.crank.add(
      new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06, 0.008).translate(0, 0.03, 0), std(0x33383b)),
      new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 6).translate(0.012, 0.06, 0), std(0x33383b)),
    );
    g.add(this.crank);
    const H = gripGeometry(),
      h = new THREE.Group();
    for (const [geo, c] of [[H.skin], [H.cuff, 0xdfe3e1], [H.sleeve, 0x27343c]])
      if (geo)
        h.add(
          new THREE.Mesh(
            geo,
            new THREE.MeshStandardMaterial(c ? { color: c, roughness: 0.87 } : { vertexColors: true, roughness: 0.58 }),
          ),
        );
    h.rotation.x = -0.95;
    h.position.set(0, 0.045, 0.03);
    g.add(h);
    this.hand = h;
    E.weapons.held.add(g);
    this.bob = new THREE.Group();
    for (const [c, y, k] of [
      [0xf4f1ea, -0.018, 1],
      [0xd8302a, 0.018, 0.98],
    ]) {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(0.05, 16, 10, 0, Math.PI * 2, k === 1 ? Math.PI / 2 : 0, Math.PI / 2),
        std(c, { roughness: 0.4 }),
      );
      this.bob.add(m);
    }
    this.bob.add(
      new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6).translate(0, 0.09, 0), std(0xd8302a)),
    );
    E.scene.add(this.bob);
    this.N = 14;
    this.line = new THREE.Line(
      new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.N * 3), 3)),
      new THREE.LineBasicMaterial({
        color: 0xe9efef,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      }),
    );
    this.line.frustumCulled = false;
    E.scene.add(this.line);
    this.rings = Array.from({ length: 3 }, () => {
      const m = new THREE.Mesh(
        new THREE.RingGeometry(0.92, 1, 40).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({
          color: 0xdfeef0,
          transparent: true,
          opacity: 0,
          depthWrite: false,
          blending: THREE.CustomBlending,
          blendSrc: THREE.SrcAlphaFactor,
          blendDst: THREE.OneMinusSrcAlphaFactor,
          blendSrcAlpha: THREE.ZeroFactor,
          blendDstAlpha: THREE.OneFactor,
        }),
      );
      E.scene.add(m);
      return m;
    });
    this.hide();
  }
  hide() {
    if (this.rod) for (const m of [this.rod, this.bob, this.line, ...this.rings]) m.visible = false;
  }
  begin(j) {
    this.make();
    this.on = { j, step: 'ready', t: 0, hold: 0, free: false, caught: 0, earned: 0, ring: 0 };
    return true;
  }
  stop() {
    this.on = null;
    this.hide();
  }
  now() {
    return { hour: this.E.life.hour, rain: !!this.E.life.rain };
  }
  // Returns {fish} for a catch, {why} when it is over.
  update(dt, hold) {
    const o = this.on,
      E = this.E,
      p = E.player;
    if (!o) return null;
    if (!this.near() || this.near() !== o.j) return { why: 'You put the rod back.' };
    o.t += dt;
    if (o.step === 'ready') {
      if (hold && o.free) {
        o.press = true;
        o.hold += dt;
      } else if (o.press) {
        const k = 1 - Math.abs(1 - ((o.hold / 1.1) % 2)),
          d = AWAY[0] + (AWAY[1] - AWAY[0]) * k,
          x = p.x - Math.sin(p.yaw) * d,
          z = p.z - Math.cos(p.yaw) * d;
        o.press = false;
        o.hold = 0;
        o.free = false;
        if (depth(x, z) < 0.25) {
          E.notify('That is land. Turn to the water.');
          return null;
        }
        Object.assign(o, { step: 'fly', t: 0, x, z, from: this.point(new THREE.Vector3()) });
        E.sound('whoosh');
      }
      if (!hold) o.free = true;
      return null;
    }
    if (o.step === 'fly') {
      if (o.t > 0.75) {
        o.step = 'wait';
        o.t = 0;
        o.left = wait(Math.random(), this.now());
        o.nib = 0;
        this.splash(0.5);
        E.sound('plop');
      }
      return null;
    }
    if (o.step === 'wait') {
      if (hold && o.free) {
        o.step = 'ready';
        o.free = false;
        o.t = 0;
        E.notify('You wind it in. Nothing had been about to happen.');
        return null;
      }
      if (!hold) o.free = true;
      if (o.t > o.left) {
        o.step = 'bite';
        o.t = 0;
        o.free = !hold;
        o.fish = catchOf(Math.random(), Math.random(), this.now());
        this.splash(0.7);
        E.sound('plop');
      } else if (Math.random() < dt * 0.22) {
        o.nib = 0.35;
        this.splash(0.25);
      }
      o.nib = Math.max(0, o.nib - dt);
      return null;
    }
    if (o.step === 'bite') {
      if (!hold) o.free = true;
      if (hold && o.free) {
        o.step = 'reel';
        o.t = 0;
        o.s = { line: Math.hypot(o.x - p.x, o.z - p.z), pull: 0.35, slack: 0, t: Math.random() * 9 };
        E.sound('reel');
      } else if (o.t > 1.7) {
        o.step = 'wait';
        o.t = 0;
        o.left = wait(Math.random(), this.now());
        E.notify('It has eaten and left. Hold as soon as the float goes under.');
      }
      return null;
    }
    if (o.step === 'reel') {
      const r = reel(o.s, hold, dt, o.fish),
        d = Math.max(0.4, o.s.line),
        a = Math.atan2(o.x - p.x, o.z - p.z) + Math.sin(o.s.t * 1.1) * tug(o.fish, o.s.t) * 0.6 * dt;
      let x = p.x + Math.sin(a) * d,
        z = p.z + Math.cos(a) * d;
      if (depth(x, z) < 0.1 && d > 2.5) {
        x = o.x + (p.x - o.x) * dt * 0.3;
        z = o.z + (p.z - o.z) * dt * 0.3;
      }
      o.x = x;
      o.z = z;
      if ((o.ring -= dt) < 0) {
        o.ring = 0.55 - tug(o.fish, o.s.t) * 0.25;
        this.splash(0.25 + tug(o.fish, o.s.t) * 0.4);
      }
      if (hold && (o.click = (o.click || 0) - dt) < 0) {
        o.click = 0.16;
        E.sound('reel');
      }
      if (r === 'in') {
        const f = o.fish;
        Object.assign(o, { step: 'show', t: 0, caught: o.caught + 1 });
        o.earned += worth(f);
        E.sound('good');
        this.show(f);
        return { fish: f };
      }
      if (r) {
        Object.assign(o, { step: 'ready', t: 0, free: false });
        E.sound('bad');
        E.notify(r === 'snap' ? 'The line has snapped. Let go when it pulls.' : 'It is gone. Keep the line tight.');
      }
      return null;
    }
    if (o.step === 'show') {
      if (o.t > 3.2 || (o.t > 0.8 && hold && o.free)) {
        o.step = 'ready';
        o.free = false;
        if (this.fish) this.fish.visible = false;
      }
      if (!hold) o.free = true;
      return null;
    }
    return null;
  }
  // What was caught hangs from the line for a moment.
  show(c) {
    const E = this.E;
    if (this.fish) {
      this.bob.parent.remove(this.fish);
      this.fish = null;
    }
    const g = (this.fish = new THREE.Group()),
      F = FISH[c.kind],
      std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, ...o }),
      put = (geo, m, x, y, z, a = 1, b = 1, d = 1) => {
        const q = new THREE.Mesh(geo, m);
        q.position.set(x, y, z);
        q.scale.set(a, b, d);
        g.add(q);
        return q;
      };
    if (!F.whole) {
      const col = {
          roach: 0xb9c2c0,
          perch: 0x8a9a4a,
          trout: 0xa08a5a,
          bream: 0xa89a70,
          eel: 0x3d4436,
          pike: 0x6d7d4a,
          salmon: 0xb7bcc2,
          carp: 0xe0962a,
        }[c.kind],
        l = clamp(0.12 + Math.cbrt(c.kilos) * 0.115, 0.12, 0.4),
        thin = c.kind === 'eel' ? 0.1 : c.kind === 'pike' ? 0.17 : 0.27,
        G = new THREE.SphereGeometry(1, 20, 14),
        P = G.attributes.position,
        C = [],
        A = new THREE.Color(col),
        B = new THREE.Color(0xe9ebe4),
        K = new THREE.Color();
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i),
          x = P.getX(i),
          t = (1 - y) / 2;
        P.setX(i, x * thin * (0.35 + 1.25 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8))));
        P.setZ(i, P.getZ(i) * thin * 0.46 * (0.35 + 1.25 * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.8))));
        K.copy(A).lerp(B, clamp(x * 1.4));
        if (c.kind === 'perch' && Math.sin(y * 14) > 0.55) K.multiplyScalar(0.45);
        if (
          (c.kind === 'trout' || c.kind === 'pike' || c.kind === 'salmon') &&
          x < 0.4 &&
          Math.sin(y * 31) * Math.sin(x * 27 + y * 9) > 0.72
        )
          K.multiplyScalar(0.45);
        C.push(K.r, K.g, K.b);
      }
      G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      G.computeVertexNormals();
      put(G, std(0xffffff, { vertexColors: true, metalness: 0.25 }), 0, -l, 0, l, l, l);
      const fin = (pts, x, y) => {
        const s = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0] * l, q[1] * l)));
        put(new THREE.ShapeGeometry(s), std(col, { side: THREE.DoubleSide, roughness: 0.6 }), x, y, 0);
      };
      fin(
        [
          [0, 0.1],
          [0.34, -0.36],
          [0, -0.2],
          [-0.34, -0.36],
        ],
        0,
        -l * 1.95,
      );
      fin(
        [
          [0, 0.25],
          [-0.24, -0.1],
          [0, -0.3],
        ],
        -l * thin * 0.95,
        -l * 0.9,
      );
      fin(
        [
          [0, 0.12],
          [0.17, -0.14],
          [0, -0.1],
        ],
        l * thin * 0.95,
        -l * 0.95,
      );
      for (const k of [-1, 1]) {
        put(
          new THREE.SphereGeometry(0.0085 + l * 0.012, 8, 6),
          std(0x14181a, { roughness: 0.1 }),
          -l * thin * 0.22,
          -l * 0.24,
          k * l * thin * 0.4,
        );
      }
      this.long = l;
    } else if (c.kind === 'boot') {
      const m = std(0x4a3a2a, { roughness: 0.8 });
      put(new THREE.CylinderGeometry(0.055, 0.05, 0.2, 14), m, 0, -0.12, 0);
      put(new THREE.SphereGeometry(0.06, 14, 10), m, 0.06, -0.23, 0, 1.9, 0.75, 0.85);
      put(new THREE.BoxGeometry(0.21, 0.02, 0.09), std(0x1b1714), 0.05, -0.275, 0);
    } else if (c.kind === 'phone') {
      put(new THREE.BoxGeometry(0.075, 0.15, 0.009), std(0x15181b), 0, -0.1, 0);
      put(new THREE.PlaneGeometry(0.066, 0.135), new THREE.MeshBasicMaterial({ color: 0x7fd0ff }), 0, -0.1, 0.0052);
    } else if (c.kind === 'umbrella') {
      put(
        new THREE.ConeGeometry(0.26, 0.13, 10, 1, true),
        std(0x7a2f3a, { side: THREE.DoubleSide, roughness: 0.8 }),
        0,
        -0.09,
        0,
      );
      put(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 6), std(0x2b2f33), 0, -0.27, 0);
    } else {
      put(
        new THREE.SphereGeometry(0.12, 28, 14),
        std(0xc9d2d6, { metalness: 0.9, roughness: 0.15 }),
        0,
        -0.09,
        0,
        1,
        0.28,
        1,
      );
      put(
        new THREE.SphereGeometry(0.05, 18, 10),
        std(0x9fe8ff, { emissive: 0x4ab8e0, emissiveIntensity: 0.8 }),
        0,
        -0.066,
        0,
        1,
        0.7,
        1,
      );
    }
    E.scene.add(g);
  }
  splash(k) {
    if (!this.rings) return;
    const m = this.rings.find((q) => !q.k) || this.rings[0];
    m.k = k;
    m.age = 0;
    m.position.set(this.on.x, WATER + 0.025, this.on.z);
  }
  point(v) {
    this.rod.updateWorldMatrix(true, true);
    return this.tip.getWorldPosition(v);
  }
  draw(dt) {
    const o = this.on,
      E = this.E;
    if (!this.rod) return;
    if (!o) {
      this.hide();
      return;
    }
    const calm = E.weapons.calm ? 0.4 : 1,
      reel = o.step === 'reel',
      pull = reel ? o.s.pull : o.step === 'bite' ? 0.35 : 0;
    this.rod.visible = true;
    const back = o.step === 'ready' && o.press ? Math.min(1, o.hold * 1.6) : 0,
      fling = o.step === 'fly' ? Math.max(0, 1 - o.t * 2.4) : 0;
    this.rod.position.set(0.2, -0.2 + back * 0.05 * calm, -0.42);
    this.rod.rotation.set(
      0.3 + back * 0.9 * calm - fling * 0.55 * calm + (reel ? 0.14 : 0) + (o.step === 'show' ? 0.22 : 0),
      0.1,
      0,
    );
    for (const [i, j] of this.joints.entries()) j.rotation.x = i ? -((pull * 0.115 * i) / 3 + 0.006 * i) : 0;
    if (reel) this.crank.rotation.x -= dt * (o.turning ? 11 : 0);
    const out = !['ready', 'show'].includes(o.step);
    this.bob.visible = out;
    this.line.visible = out || o.step === 'show';
    const tip = this.point(this.w);
    if (out) {
      const f = o.step === 'fly' ? o.t / 0.75 : 1,
        b = this.bob.position;
      if (f < 1) {
        b.lerpVectors(o.from, A.set(o.x, WATER, o.z), f);
        b.y += Math.sin(f * Math.PI) * 1.6;
      } else
        b.set(
          o.x,
          WATER +
            0.012 +
            Math.sin(E.life.t * 2.1) * 0.008 -
            (o.step === 'bite' ? 0.11 + Math.sin(o.t * 9) * 0.03 * calm : o.nib > 0 ? 0.045 : reel ? 0.06 : 0),
          o.z,
        );
      this.bob.rotation.set(Math.sin(E.life.t * 1.3) * 0.1, 0, reel ? 0.5 : Math.sin(E.life.t * 1.7) * 0.1);
    }
    if (o.step === 'show' && this.fish) {
      this.fish.visible = true;
      const pl = E.player,
        s = Math.sin(pl.yaw),
        c = Math.cos(pl.yaw);
      A.set(pl.x - s * 1.15 + c * 0.1, pl.y + 1.93, pl.z - c * 1.15 - s * 0.1);
      this.fish.position.copy(A);
      this.fish.rotation.y = pl.yaw + Math.sin(o.t * 2.2) * 0.35 * Math.exp(-o.t * 0.4) + 0.2;
    } else if (this.fish) this.fish.visible = false;
    if (this.line.visible) {
      const e = o.step === 'show' ? A : this.bob.position,
        P = this.line.geometry.attributes.position,
        sag = (reel ? 1 - o.s.pull : o.step === 'fly' ? 0.2 : 0.8) * Math.min(1.1, tip.distanceTo(e) * 0.09);
      for (let i = 0; i < this.N; i++) {
        const t = i / (this.N - 1);
        P.setXYZ(
          i,
          tip.x + (e.x - tip.x) * t,
          Math.max(o.step === 'show' ? -99 : WATER, tip.y + (e.y - tip.y) * t - Math.sin(t * Math.PI) * sag),
          tip.z + (e.z - tip.z) * t,
        );
      }
      P.needsUpdate = true;
    }
    for (const m of this.rings) {
      if (!m.k) {
        m.visible = false;
        continue;
      }
      m.age += dt;
      const t = m.age / 1.5;
      m.visible = true;
      m.scale.setScalar(0.08 + t * m.k * 1.5);
      m.material.opacity = 0.5 * (1 - t);
      if (t >= 1) m.k = 0;
    }
  }
}
const A = new THREE.Vector3();
