// Basketball, on the courts between the houses. Pure: lob() and need() (how steep and how hard to throw), fly() (the ball, the ring and the board), value(), Word (the game HUMAN) and aimOf() (how well a resident throws). Hoops plays it, through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { packHandGeometry } from '../vehicles/models.js';
export const BALL = 0.12,
  RING = 0.23,
  HIGH = 3.05,
  PULL = 9.8,
  THREE_FROM = 6,
  SOLO = 60,
  WORD = 'HUMAN',
  SLOW = 5,
  FAST = 12.5;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  rnd = (a, b) => a + Math.random() * (b - a);
// How steep a throw is, in radians, so that the ball comes down into the ring from d metres away and h metres below it: the nearer, the steeper.
export const lob = (d, h) => Math.atan(Math.max(1.3, 1 + (2 * h) / Math.max(0.4, d)));
// The speed that brings it into the middle.
export const need = (d, h) => {
  const a = lob(d, h);
  return Math.sqrt((PULL * d * d) / (2 * Math.cos(a) ** 2 * Math.max(0.05, d * Math.tan(a) - h)));
};
export const force = (v) => clamp((v - SLOW) / (FAST - SLOW)),
  speed = (k) => SLOW + (FAST - SLOW) * clamp(k);
// The meter goes up and comes down again while the button is held.
export const meter = (t) => {
  const k = (t / 1.15) % 2;
  return k < 1 ? k : 2 - k;
};
export const value = (d) => (d >= THREE_FROM ? 3 : 2);
// One small step of the ball. b: {x,y,z,vx,vy,vz}. The ring's middle is at 0, HIGH, 0; the board stands `back` metres behind it, towards +z. Returns 'in', 'ring', 'board', 'floor' or null.
export function fly(b, h, floor = 0.16, back = 0.28) {
  const was = b.y;
  b.vy -= PULL * h;
  b.x += b.vx * h;
  b.y += b.vy * h;
  b.z += b.vz * h;
  let out = null;
  const r = Math.hypot(b.x, b.z);
  if (was > HIGH && b.y <= HIGH && r < RING - 0.03 && !b.in) {
    b.in = true;
    b.vx *= 0.25;
    b.vz *= 0.25;
    return 'in';
  }
  if (!b.in) {
    if (r > 0.001) {
      const px = (b.x / r) * RING,
        pz = (b.z / r) * RING,
        dx = b.x - px,
        dy = b.y - HIGH,
        dz = b.z - pz,
        d = Math.hypot(dx, dy, dz);
      if (d < BALL && d > 1e-5) {
        const nx = dx / d,
          ny = dy / d,
          nz = dz / d,
          v = b.vx * nx + b.vy * ny + b.vz * nz;
        b.x += nx * (BALL - d);
        b.y += ny * (BALL - d);
        b.z += nz * (BALL - d);
        if (v < 0) {
          const k = 1.52 * v;
          b.vx -= k * nx;
          b.vy -= k * ny;
          b.vz -= k * nz;
          out = 'ring';
        }
      }
    }
    if (b.z > back - BALL && b.z < back + 0.25 && Math.abs(b.x) < 0.9 + BALL && b.y > 2.95 && b.y < 4.08 && b.vz > 0) {
      b.z = back - BALL;
      b.vz *= -0.62;
      out = 'board';
    }
  }
  if (b.y < floor + BALL && b.vy < 0) {
    b.y = floor + BALL;
    b.vy *= -0.72;
    b.vx *= 0.8;
    b.vz *= 0.8;
    out = 'floor';
  }
  return out;
}
// Whether a throw goes in, worked out to the end. For tests, and for what a resident is about to do.
export function goes(b) {
  b = { ...b };
  for (let i = 0; i < 600; i++) {
    const e = fly(b, 1 / 120);
    if (e === 'in') return true;
    if (e === 'floor') return false;
  }
  return false;
}
// The game of HUMAN: who leads throws from anywhere; if it goes in, the other has to do the same from there, or gets a letter. Whoever has the whole word is human, and has lost.
export class Word {
  constructor() {
    this.lead = 'you';
    this.copy = false;
    this.you = 0;
    this.them = 0;
  }
  get turn() {
    return this.copy ? (this.lead === 'you' ? 'them' : 'you') : this.lead;
  }
  get over() {
    return this.you >= WORD.length ? 'them' : this.them >= WORD.length ? 'you' : null;
  } // who has won
  // Returns what happened: 'set', 'miss', 'matched' or 'letter'.
  shot(made) {
    const who = this.turn;
    if (!this.copy) {
      if (made) {
        this.copy = true;
        return 'set';
      }
      this.lead = this.lead === 'you' ? 'them' : 'you';
      return 'miss';
    }
    this.copy = false;
    if (made) return 'matched';
    this[who]++;
    return 'letter';
  }
  text(who) {
    return [...WORD].map((c, i) => (i < this[who] ? c : '·')).join('');
  }
}
// How likely a resident is to hit from d metres.
export const aimOf = (d, skill = 0.5) => clamp(0.3 + skill * 0.55 - Math.max(0, d - 2.5) * 0.055, 0.08, 0.9);

const LINES = {
  set: [
    'In! Now you, from there. With the same face, please.',
    'It fell through the hole! That is where it was supposed to go!',
    'I threw it and I did not close my eyes. Your turn.',
  ],
  miss: ['It wanted to go somewhere else.', 'The hole moved. I saw it.', 'I aimed at the metal. That I hit.'],
  matched: ['The same! We are the same!', 'I did what you did. Is that not how one becomes human?'],
  letter: [
    'A letter for me. I am a little more human now. It is not good.',
    'I have more letters than before. I do not want them.',
  ],
  yours: ['You get a letter! Congratulations, and my condolences.', 'One letter more. It suits you.'],
  win: ['HUMAN! It says HUMAN! Oh. That means I have lost.', 'I am the whole word. Please tell nobody.'],
  lose: [
    'You are HUMAN! It is only a game. It is only a game, is it not?',
    'The whole word! You wear it very naturally.',
  ],
};
const pick = (a) => a[Math.floor(Math.random() * a.length)];
export function ballTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#c4622a';
  g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = i % 2 ? '#d0733a55' : '#a24c1e55';
    g.fillRect(Math.random() * 256, Math.random() * 128, 1.6, 1.6);
  }
  g.strokeStyle = '#241812';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(0, 64);
  g.lineTo(256, 64);
  for (const x of [0, 64, 128, 192, 256]) {
    g.moveTo(x, 0);
    g.lineTo(x, 128);
  }
  g.stroke();
  g.beginPath();
  for (const x of [32, 160]) {
    g.ellipse(x + 32, 64, 30, 40, 0, 0, 7);
  }
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
export class Hoops {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.ball = null;
  }
  // The ring the player stands in front of.
  near(max = 9) {
    const E = this.E,
      p = E.player;
    let best = null,
      m = max;
    if (p.y > 1) return null;
    for (const ch of E.chunks.values())
      if (ch.detail)
        for (const h of ch.hoops || []) {
          const d = Math.hypot(h.x - p.x, h.z - p.z);
          if (h.p.alive && d < m && (h.x - p.x) * h.bx + (h.z - p.z) * h.bz > -0.2) {
            m = d;
            best = h;
          }
        }
    return best;
  }
  make() {
    if (this.ball) return;
    const E = this.E,
      g = new THREE.SphereGeometry(BALL, 24, 16),
      m = new THREE.MeshStandardMaterial({ map: ballTexture(), roughness: 0.75 });
    this.ball = new THREE.Mesh(g, m);
    this.ball.castShadow = true;
    E.scene.add(this.ball);
    this.hold = new THREE.Group();
    this.held = new THREE.Mesh(g, m);
    this.hold.add(this.held);
    const H = packHandGeometry(),
      std = (g, c) =>
        new THREE.Mesh(
          g,
          new THREE.MeshStandardMaterial(
            c
              ? { color: c, roughness: 0.87, side: THREE.DoubleSide }
              : { vertexColors: true, roughness: 0.58, side: THREE.DoubleSide },
          ),
        );
    for (const k of [1, -1]) {
      const h = new THREE.Group();
      h.add(std(H.skin), std(H.cuff, 0xdfe3e1), std(H.sleeve, 0x27343c));
      h.scale.x = k;
      h.position.set(k * 0.035, -0.1, 0.03);
      h.rotation.z = k * 0.1;
      this.hold.add(h);
    }
    E.weapons.held.add(this.hold);
    this.mark = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.52, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0xffd36a,
        transparent: true,
        opacity: 0.8,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.SrcAlphaFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
      }),
    );
    E.scene.add(this.mark);
    this.hide();
  }
  hide() {
    if (this.ball) for (const m of [this.ball, this.hold, this.mark]) m.visible = false;
  }
  // kind: 'solo' (a minute, as many points as possible) or 'word' (against a resident).
  begin(h, kind) {
    this.make();
    const E = this.E;
    let p = null;
    if (kind === 'word') {
      const L = E.scenes.people(h.ch, 1);
      p = L?.[0];
      if (!p) return false;
      p.caper = true;
      p.scene = this;
      const [x, z] = this.at(h, -2.4, 5.2);
      p.place = { x, z, yaw: this.face(h, x, z), act: 'watchStand' };
      p.state = 'think';
    }
    this.on = {
      kind,
      h,
      p,
      left: SOLO,
      points: 0,
      row: 0,
      best: 0,
      shots: 0,
      hits: 0,
      word: kind === 'word' ? new Word() : null,
      b: null,
      t: 0,
      press: false,
      hold: 0,
      spot: null,
      wait: 1.2,
      skill: rnd(0.4, 0.68),
    };
    return true;
  }
  stop() {
    const o = this.on;
    this.on = null;
    this.hide();
    if (o?.p) {
      const p = o.p;
      p.caper = false;
      p.scene = p.place = null;
      if (!p.dead && p.state !== 'down' && p.state !== 'beam') {
        p.state = 'think';
        p.path = null;
        p.act = 'idle';
      }
    }
  }
  // A place on the court: `side` metres beside the ring's axis and `out` metres in front of it.
  at(h, side, out) {
    return [h.x - h.bx * out - h.bz * side, h.z - h.bz * out + h.bx * side];
  }
  face(h, x, z) {
    return Math.atan2(h.x - x, h.z - z);
  }
  toRing(h, x, y, z) {
    const dx = x - h.x,
      dz = z - h.z;
    return { x: dx * -h.bz + dz * h.bx, y, z: dx * h.bx + dz * h.bz };
  }
  think(p) {
    const L = this.E.life,
      o = this.on,
      q = p.place;
    if (o?.p !== p || !q) {
      p.scene = p.place = null;
      p.caper = false;
      p.state = 'think';
      p.act = 'idle';
      return;
    }
    if (Math.hypot(q.x - p.x, q.z - p.z) > 0.45) {
      if ((p.lost = (p.lost || 0) + 1) > 6) {
        p.lost = 0;
        q.x = p.x;
        q.z = p.z;
      } else {
        L.go(p, q.x, q.z, 'scene');
        return;
      }
    }
    p.lost = 0;
    p.state = 'act';
    p.act = q.act;
    p.want = q.yaw;
    p.until = 1e9;
  }
  get mine() {
    const o = this.on;
    return !!o && !o.b && o.wait <= 0 && (o.kind === 'solo' || o.word.turn === 'you');
  }
  // Where the player has to stand to copy a throw.
  get placed() {
    const o = this.on,
      p = this.E.player;
    return !o.spot || !o.word?.copy || Math.hypot(o.spot[0] - p.x, o.spot[1] - p.z) < 0.95;
  }
  say(k) {
    const o = this.on;
    if (o.p) this.E.speak({ name: o.p.name, what: 'On the court', line: pick(LINES[k]) }, 4);
  }
  throwIt(x, y, z, yaw, v, by) {
    const o = this.on,
      up = lob(Math.hypot(x - o.h.x, z - o.h.z), HIGH - y),
      c = Math.cos(up) * v;
    o.b = { w: { x, y, z }, ...this.toRing(o.h, x, y, z), by, age: 0, from: Math.hypot(x - o.h.x, z - o.h.z) };
    const wx = -Math.sin(yaw) * c,
      wz = -Math.cos(yaw) * c;
    Object.assign(o.b, { vx: wx * -o.h.bz + wz * o.h.bx, vz: wx * o.h.bx + wz * o.h.bz, vy: Math.sin(up) * v });
    this.E.sound('whoosh');
  }
  // Returns the end of the game when it is over: {points} or {won}.
  update(dt, hold) {
    const o = this.on,
      E = this.E,
      pl = E.player;
    if (!o) return null;
    const h = o.h;
    if (!h.p.alive || Math.hypot(h.x - pl.x, h.z - pl.z) > 17 || pl.y > 2) return { why: 'You have left the court.' };
    if (o.p && (o.p.dead || o.p.state === 'down')) return { why: 'The other one is lying down. The game is over.' };
    o.t += dt;
    if (o.wait > 0) o.wait -= dt;
    if (o.kind === 'solo' && o.left > 0) o.left = Math.max(0, o.left - dt);
    const y = pl.y + 1.72,
      d = Math.hypot(h.x - pl.x, h.z - pl.z),
      want = (o.want = force(need(d, HIGH - y)));
    if (this.mine && this.placed && (o.kind !== 'solo' || o.left > 0)) {
      if (hold && o.free) {
        o.press = true;
        o.hold += dt;
      } else if (o.press) {
        const k = meter(o.hold);
        o.press = false;
        o.free = false;
        o.hold = 0;
        o.shots++;
        this.throwIt(
          pl.x - Math.sin(pl.yaw) * 0.25,
          y,
          pl.z - Math.cos(pl.yaw) * 0.25,
          pl.yaw,
          speed(Math.abs(k - want) < 0.028 ? force(need(d - 0.25, HIGH - y)) : k),
          'you',
        );
      }
      if (!hold) o.free = true;
    } else {
      o.press = false;
      o.hold = 0;
      o.free = !hold;
    }
    // The resident walks to their place, takes a breath and throws.
    if (o.word && !o.b && o.wait <= 0 && o.word.turn === 'them') {
      const p = o.p,
        q = p.place;
      if (!o.aim) {
        const s = o.word.copy ? o.spot : this.at(h, rnd(-2.2, 2.2), rnd(2.2, 6.4));
        q.x = s[0];
        q.z = s[1];
        q.yaw = this.face(h, ...s);
        q.act = 'ball';
        p.state = 'think';
        o.aim = 1.6;
        o.gave = 0;
      }
      o.gave += dt;
      if ((p.state === 'act' && Math.hypot(q.x - p.x, q.z - p.z) < 0.6) || o.gave > 14) {
        p.act = 'hoop';
        if ((o.aim -= dt) <= 0) {
          o.aim = 0;
          const f = Math.hypot(h.x - p.x, h.z - p.z),
            v = need(f, HIGH - 1.95),
            good = Math.random() < aimOf(f, o.skill),
            yaw = Math.atan2(p.x - h.x, p.z - h.z);
          if (!o.word.copy) o.spot = [p.x, p.z];
          this.throwIt(
            p.x,
            1.95 + p.y,
            p.z,
            yaw + (good ? 0 : (Math.random() < 0.5 ? -1 : 1) * rnd(0.035, 0.075)),
            v * (good ? 1 : 1 + rnd(-0.05, 0.06)),
            'them',
          );
          q.act = 'watchStand';
          p.act = 'watchStand';
        }
      }
    }
    if (o.b) {
      const b = o.b;
      b.age += dt;
      let n = Math.max(1, Math.ceil(dt * 120));
      for (const s = dt / n; n-- > 0;) {
        const e = fly(b, s, 0.16);
        if (e === 'in') {
          E.sound('click');
          if (!b.done) {
            b.done = true;
            b.made = true;
          }
        } else if (e === 'ring' || e === 'board') E.sound('knock');
        else if (e === 'floor') {
          if (!b.hits) E.sound('bounce');
          b.hits = (b.hits || 0) + 1;
          b.done = true;
        }
      }
      b.w = { x: h.x + b.x * -h.bz + b.z * h.bx, y: b.y, z: h.z + b.x * h.bx + b.z * h.bz };
      if (b.done && !b.told) {
        b.told = true;
        this.landed(b);
      }
      if (this.on !== o) return null;
      if (b.told && b.age > 1.1 && (b.hits > 1 || b.age > 2.6)) {
        o.b = null;
        o.wait = o.word ? 0.6 : 0.05;
      }
    }
    if (o.kind === 'solo' && o.left <= 0 && !o.b) return { points: o.points };
    if (o.word?.over && (!o.b || o.b.age > 2.4)) return { won: o.word.over === 'you' };
    return null;
  }
  landed(b) {
    const o = this.on,
      E = this.E;
    if (o.kind === 'solo') {
      if (b.made) {
        o.hits++;
        o.row++;
        o.points += value(b.from) + (o.row >= 3 ? 1 : 0);
        E.sound('good');
      } else o.row = 0;
      return;
    }
    if (b.by === 'you' && !o.word.copy) o.spot = [E.player.x, E.player.z];
    const r = o.word.shot(!!b.made);
    if (b.made) E.sound('good');
    if (o.word.over) {
      this.say(o.word.over === 'you' ? 'win' : 'lose');
      return;
    }
    if (r === 'letter') this.say(b.by === 'you' ? 'yours' : 'letter');
    else if (b.by === 'them') this.say(r);
    if (o.word.turn === 'you' && o.p.place) {
      const [x, z] = this.at(o.h, Math.sign(this.side()) * -2.8 || 2.8, 5);
      Object.assign(o.p.place, { x, z, yaw: this.face(o.h, x, z), act: 'watchStand' });
      o.p.state = 'think';
    }
  }
  side() {
    const p = this.E.player,
      o = this.on;
    return this.toRing(o.h, p.x, 0, p.z).x;
  }
  draw(dt) {
    const o = this.on,
      E = this.E;
    if (!this.ball) return;
    if (!o) {
      this.hide();
      return;
    }
    const ready = !o.b && (o.kind === 'solo' ? o.left > 0 : o.word.turn === 'you');
    this.hold.visible = ready;
    const k = o.press ? meter(o.hold) : 0,
      c = E.weapons.calm ? 0.4 : 1;
    this.hold.position.set(0, -0.22 + k * 0.13 * c, -0.6 + k * 0.05 * c);
    this.hold.rotation.x = -0.2 + k * 0.35 * c;
    this.ball.visible = !!o.b || o.word?.turn === 'them';
    if (o.b) {
      this.ball.position.set(o.b.w.x, o.b.w.y, o.b.w.z);
      this.ball.rotation.x -= dt * 7;
      this.ball.rotation.z += dt * 2;
    } else if (o.p) {
      const p = o.p,
        s = Math.sin(p.yaw),
        q = Math.cos(p.yaw),
        up = p.act === 'hoop' ? 1.62 : 1.02;
      this.ball.position.set(p.x + s * 0.3, p.y + up, p.z + q * 0.3);
    }
    this.mark.visible = !!(o.word?.copy && o.spot && o.word.turn === 'you' && !o.b);
    if (this.mark.visible) this.mark.position.set(o.spot[0], E.player.y + 0.02, o.spot[1]);
  }
}
