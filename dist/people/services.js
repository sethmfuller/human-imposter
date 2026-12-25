// Who comes when something has happened: an ambulance for whoever lies in the street, a tow truck for cars that nobody can drive any more. Nothing here vanishes in a puff while somebody watches.
// trail(), order(), deck(), hoist(), clearOf() and HELP are pure. Vehicles are sent by Crew.arrive() and drive like everybody else until they stop.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from '../vehicles/models.js';
import { fromCar } from './nav.js';
import { street } from '../world/ground.js';
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  ease = (u) => u * u * (3 - 2 * u);
export const REACH = 24,
  BEDS = 3,
  PATIENCE = 240,
  LATE = 110,
  BAR = 2.15; // metres round the first patient in which others are fetched too; how many fit in; seconds until nobody waits for help any longer; seconds after which an ambulance that is still far away gives up; metres between those who carry
export const HELP = 55; // health under which the player is patched up as well
// Something pulled along on a bar of length l: where its rear end is, once the front has moved to hx, hz.
export function trail(hx, hz, rx, rz, l) {
  const x = hx - rx,
    z = hz - rz,
    d = Math.hypot(x, z) || 1;
  return [hx - (x / d) * l, hz - (z / d) * l];
}
// Whom to fetch first: the nearest, and only those within reach.
export const order = (list, x, z, far = REACH, n = BEDS) =>
  list
    .map((p) => [Math.hypot(p.x - x, p.z - z), p])
    .filter((a) => a[0] < far)
    .sort((a, b) => a[0] - b[0])
    .slice(0, n)
    .map((a) => a[1]);
// Where a car of length L stands on the tow truck, in the truck's own metres [height, middle], or null if it is too long and has to be pulled.
export const deck = (L) => {
  const D = VEHICLES.tow.deck;
  return L <= D.long + 0.2 ? [D.y, D.front + Math.max(L / 2 + 0.25, D.long / 2)] : null;
};
// The nearest place from s onwards where a truck does not stand in a crossing. A car that gave up in the middle of one is pulled out from beyond it.
export function clearOf(s, dir, C) {
  const mid = Math.floor(s / C + 0.5) * C,
    u = (s - mid) * dir;
  return u > 12 ? mid + dir * (C - 15) : u < -15 ? mid - dir * 15 : s;
}
// How far a car on the winch has come: k from 0 to 1 gives [part of the way to the ramp, part of the way up it].
export const hoist = (k, far) => {
  const a = far / (far + 5);
  return k < a ? [ease(k / a), 0] : [1, ease((k - a) / (1 - a))];
};
export const LINES = {
  come: [
    'Stand back, please. We have had two whole afternoons of training.',
    'Do not move them. That is our favourite part.',
    'Which one of you is lying down? Ah.',
  ],
  done: [
    'They will be home by tomorrow. Everybody always is.',
    'One, two, lift. No, on three. We never agreed on this.',
    'They are fine. They have a spare.',
  ],
  you: [
    'You are leaking. Humans do that, I have read about it. Hold still.',
    'This will sting. I am told that is the word.',
  ],
  tow: [
    'Nice car. It was, I mean.',
    'I collect these. Nobody has ever asked where I put them.',
    'Somebody drove this with their eyes closed. I respect that.',
    'Up you go, little one.',
  ],
};
export class Services {
  constructor(E) {
    this.E = E;
    this.sick = [];
    this.cars = [];
    this.job = null;
    this.tow = null;
    this.calm = location.hash === '#dev';
    this.rest = 0;
    this.beds = [];
    this.cargo = [];
  }
  get sirens() {
    const c = this.job?.c;
    return c?.siren ? [c] : [];
  }
  get closed() {
    const E = this.E;
    return this.calm || E.atWar || !!E.flight?.on || !!E.fold?.on || E.player.y < -3;
  }
  // ---------- Who needs help ----------
  // Life.down() tells. Those indoors on the ground floor are fetched too.
  call(p) {
    if (
      this.closed ||
      p.soldier ||
      p.bike ||
      p.six ||
      p.mayor ||
      p.y > 1.4 ||
      p.y < -1 ||
      p.ch?.l.valley ||
      p.ch?.l.estate ||
      !p.ch ||
      this.sick.length > 7
    )
      return;
    p.help = this.E.life.t;
    this.sick.push(p);
    if (p.y < 0.6 && !p.room) this.E.onlookers.see('hurt', p.x, p.z, p);
  }
  awaits(p) {
    return (
      p.help !== undefined && this.sick.includes(p) && (this.job?.list.includes(p) || this.E.life.t - p.help < PATIENCE)
    );
  }
  // The physics engine and Physics.tidy() ask before they take a car away.
  keeps(c) {
    if (
      this.closed ||
      c.unit ||
      c.enemy ||
      c.race ||
      c.wagon ||
      c.carrier ||
      c.type === 'tram' ||
      c.type === 'tank' ||
      c.way ||
      (c.y || 0) > 1 ||
      (c.y || 0) < -1
    )
      return false;
    let o = this.cars.find((o) => o.c === c);
    if (!o) {
      if (this.cars.length > 5) return false;
      this.cars.push((o = { c, t: 0 }));
    }
    return this.tow?.o === o || o.t < PATIENCE;
  }
  // ---------- The ambulance ----------
  send() {
    const E = this.E,
      L = E.life,
      pl = E.player,
      p = this.sick.find((p) => L.t - p.help > 5 && E.onlookers.told(p));
    if (!p) return;
    const ch = E.chunkAt(p.x, p.z);
    if (!ch?.detail) {
      this.sick.splice(this.sick.indexOf(p), 1);
      return;
    }
    const park = E.crew.bay(ch, [p]),
      c = park && E.crew.arrive(park, 'ambulance', 0xf1f0ea);
    if (!c) {
      this.rest = 4;
      return;
    }
    Object.assign(c, { siren: true, cruise: 13.5 });
    this.job = {
      c,
      ch,
      park,
      state: 'come',
      t: 0,
      list: order(
        this.sick.filter((q) => q.ch === p.ch),
        p.x,
        p.z,
      ),
      hands: [],
      aboard: 0,
    };
    if (Math.hypot(p.x - pl.x, p.z - pl.z) < 70) E.notify('Somebody has called an ambulance');
  }
  arrived(j) {
    const c = j.c,
      P = j.park;
    return (
      !c.turn &&
      c.axis === P.axis &&
      c.line === P.line &&
      c.dir === P.dir &&
      Math.abs((P.s - c.s) * c.dir) < 1.7 &&
      c.v < 0.7
    );
  }
  // Held up by a queue for a while, but close by: they walk the rest.
  near(j, dt) {
    const c = j.c,
      p = j.list[0];
    j.held = c.v < 0.6 ? (j.held || 0) + dt : 0;
    return j.held > 6 && !!p && Math.hypot(p.x - c.x, p.z - c.z) < 34;
  }
  person(role, at, j) {
    const E = this.E,
      L = E.life,
      p = L.person({ role, staff: true, six: 0 });
    return Object.assign(p, {
      x: at[0],
      z: at[1],
      y: E.groundAt(at[0], at[1], 0.6) + 0.01,
      ch: j.ch,
      bag: null,
      dog: null,
      speed: 1.9,
      scene: this,
      caper: true,
      job: j,
      state: 'pause',
      act: 'idle',
      until: L.t + 0.6,
      yaw: j.c.yaw + Math.PI,
      dist: Math.hypot(at[0] - E.player.x, at[1] - E.player.z),
    });
  }
  rear(c, far = 1.1) {
    return fromCar(c, 0, c.L / 2 + far);
  }
  unload(j) {
    const E = this.E,
      c = j.c;
    Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
    j.state = 'work';
    j.t = 0;
    const a = this.person('Paramedic', this.rear(c, 1.2 + BAR), j),
      b = this.person('Paramedic', this.rear(c, 1.1), j);
    j.hands = [a, b];
    a.lead = true;
    Object.assign(b, { state: 'beam', hold: true });
    a.tow = true;
    E.sound('carOpen', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
    j.bed = this.bed();
    this.next(j, a);
  }
  // The stretcher: a bed on two poles.
  bed() {
    let g = this.beds.find((g) => !g.visible);
    if (!g) {
      g = new THREE.Group();
      const m = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 }),
        add = (x, y, z, a, b, c, q) => {
          const o = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), q);
          o.position.set(x, y, z);
          o.castShadow = o.receiveShadow = true;
          g.add(o);
        },
        P = m(0xb9bdc0),
        W = m(0xe9e6da),
        R = m(0xc8402e);
      for (const k of [-1, 1]) add(k * 0.27, 0, 0, 0.04, 0.04, 2.5, P);
      add(0, 0.02, 0, 0.52, 0.05, 1.86, R);
      add(0, 0.075, -0.74, 0.4, 0.07, 0.28, W);
      add(0, 0.058, 0.25, 0.525, 0.03, 0.12, P);
      add(0, 0.058, -0.2, 0.525, 0.03, 0.12, P);
      this.E.scene.add(g);
      this.beds.push(g);
    }
    g.visible = true;
    return g;
  }
  // The next patient, or back.
  next(j, a) {
    const E = this.E,
      L = E.life;
    j.list = j.list.filter((p) => !p.dead && p.state === 'down');
    if (!j.list.length && j.aboard < BEDS)
      j.list = order(
        this.sick.filter((p) => !p.dead && p.state === 'down' && p.ch === j.ch),
        j.c.x,
        j.c.z,
        REACH,
        1,
      );
    const p = (j.p = j.list[0]);
    if (!p) {
      j.state = 'pack';
      a.step = 'home';
      this.walk(a, ...this.rear(j.c, 1.1), j.ch);
      return;
    }
    a.step = 'go';
    a.act = 'idle';
    let to = null;
    const d = Math.hypot(p.x - a.x, p.z - a.z) || 1,
      ux = (p.x - a.x) / d,
      uz = (p.z - a.z) / d;
    for (const k of [0.62, -0.62]) {
      const x = p.x + ux * 1.07 - uz * k,
        z = p.z + uz * 1.07 + ux * k;
      if (!to && d > 2.5 && !E.blocked(x, p.y + 0.02, z, 0.3)) to = [x, z];
    } // so that the stretcher comes to lie beside them
    for (let i = 0; i < 8 && !to; i++) {
      const u = (i * Math.PI) / 4 + Math.atan2(a.x - p.x, a.z - p.z),
        x = p.x + Math.sin(u) * 1.0,
        z = p.z + Math.cos(u) * 1.0;
      if (!E.blocked(x, p.y + 0.02, z, 0.3)) to = [x, z];
    }
    this.walk(a, ...(to || [p.x, p.z]), j.ch);
  }
  // Straight there if nothing is in the way; otherwise over the pavement, whose paths Life knows. The road is always crossed straight.
  walk(p, x, z, ch) {
    const E = this.E,
      free = (a, b, c, d) => {
        const l = Math.hypot(c - a, d - b),
          n = Math.ceil(l / 0.35);
        for (let i = 1; i < n; i++)
          if (E.blocked(a + ((c - a) * i) / n, p.y + 0.02, b + ((d - b) * i) / n, 0.26)) return false;
        return true;
      };
    if (free(p.x, p.z, x, z)) p.legs = [[x, z]];
    else {
      const R = 19.6,
        L = ch.l,
        edge = (a, b) => [L.x + Math.max(-R, Math.min(R, a - L.x)), L.z + Math.max(-R, Math.min(R, b - L.z))],
        A = edge(p.x, p.z),
        B = edge(x, z);
      p.ch = ch;
      p.legs = [A, [...B, 1], [x, z]].filter(
        (q, i) =>
          i === 1 ||
          (i === 0 && Math.hypot(q[0] - p.x, q[1] - p.z) > 0.3) ||
          (i === 2 && Math.hypot(q[0] - B[0], q[1] - B[1]) > 0.3),
      );
    }
    this.leg(p);
  }
  leg(p) {
    const [x, z, far] = p.legs.shift();
    if (far) return this.E.life.go(p, x, z, 'help');
    p.path = [[x, z]];
    p.i = 0;
    p.then = null;
    p.state = 'walk';
    p.act = 'idle';
  }
  think(p) {
    const E = this.E,
      L = E.life,
      j = p.job;
    p.fear = 0;
    if (!j || (j !== this.job && j !== this.tow) || j.over) {
      this.let(p);
      return;
    }
    if (j === this.tow) return this.driver(p, j);
    if (p.legs?.length) return this.leg(p);
    if (!p.lead) {
      p.state = 'pause';
      p.until = L.t + 1;
      return;
    }
    if (p.step === 'go') {
      const q = j.p;
      if (!q || q.dead || q.state !== 'down') return this.next(j, p);
      if (Math.hypot(q.x - p.x, q.z - p.z) > 3) {
        this.drop(q);
        j.list = j.list.filter((o) => o !== q);
        return this.next(j, p);
      }
      p.step = 'treat';
      p.state = 'act';
      p.act = 'kneel';
      p.yaw = Math.atan2(q.x - p.x, q.z - p.z);
      p.until = L.t + rnd(4, 6);
      const b = j.hands[1];
      if (b) b.act = 'kneel';
      if (!j.said) {
        j.said = true;
        this.say(p, pick(LINES.come));
      }
      return;
    }
    if (p.step === 'treat') {
      const q = j.p;
      p.act = 'idle';
      if (q && !q.dead && q.state === 'down') {
        j.on = q;
        Object.assign(q, { state: 'beam', act: 'sleep', path: null });
        q.lift = 0;
        p.step = 'back';
        this.say(p, pick(LINES.done));
      } else return this.next(j, p);
      return this.walk(p, ...this.rear(j.c, 1.1), j.ch);
    }
    if (p.step === 'back') {
      if (j.on) {
        const q = j.on;
        j.on = null;
        j.aboard++;
        this.drop(q);
        if (!q.dead) L.remove(q);
        E.sound('clank', 0.5 * E.nearness(j.c.x, j.c.z) * E.openAir(), [j.c.x, j.c.z]);
      }
      return this.next(j, p);
    }
    if (p.step === 'home') {
      this.finish(j);
      return;
    }
    this.next(j, p);
  }
  say(p, line) {
    const E = this.E,
      d = Math.hypot(p.x - E.player.x, p.z - E.player.z);
    if (d < 26) E.sound('voice', E.nearness(p.x, p.z) * 0.7 * E.openAir(), [p.x, p.z]);
    if (d < 11) E.caption({ name: p.name, what: p.role, line }, Math.min(5, 1.6 + line.length * 0.05));
  }
  let(p) {
    Object.assign(p, {
      scene: null,
      caper: null,
      job: null,
      hold: false,
      tow: false,
      state: 'think',
      act: 'idle',
      staff: false,
    });
  }
  drop(p) {
    const i = this.sick.indexOf(p);
    if (i >= 0) this.sick.splice(i, 1);
    delete p.help;
  }
  // Doors shut, and off to the hospital.
  finish(j) {
    const E = this.E,
      L = E.life,
      c = j.c;
    if (j.over) return;
    j.over = true;
    for (const p of j.hands)
      if (!p.dead && p.state !== 'down') L.remove(p);
      else p.scene = p.caper = null;
    if (j.bed) j.bed.visible = false;
    for (const p of j.list) this.drop(p);
    if (L.cars.includes(c) && !c.wreck && !c.empty) {
      E.sound('carClose', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
      c.siren = j.aboard > 0;
      c.leaving = c.pull > 1.5;
      E.crew.leave(c);
    }
    this.job = null;
    this.rest = 8;
  }
  // Something went wrong: whoever can still walk goes away, and the patient lies where they were put down.
  fail(j) {
    const E = this.E,
      L = E.life,
      q = j.on;
    if (q && !q.dead) {
      q.state = 'down';
      q.act = 'down';
      q.until = 0;
      q.y = E.groundAt(q.x, q.z, 0.6);
      q.floor = undefined;
      j.on = null;
    }
    j.over = true;
    if (j.bed) j.bed.visible = false;
    for (const p of j.hands) if (!p.dead && p.state !== 'down') this.let(p);
    const c = j.c;
    c.siren = false;
    if (L.cars.includes(c) && !c.wreck && !c.empty) {
      Object.assign(c, { empty: { carColor: 0xf1f0ea }, age: 0, parked: true, park: null, works: false });
    }
    this.job = null;
    this.rest = 25;
  }
  ambulance(j, dt) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      c = j.c;
    j.t += dt;
    if (!L.cars.includes(c) || c.wreck || c.empty || c.bail) {
      this.fail(j);
      return;
    }
    if (j.state === 'come') {
      if (this.arrived(j) || this.near(j, dt)) this.unload(j);
      else if (j.t > LATE && (j.t > LATE * 2 || Math.hypot(j.ch.l.x - c.x, j.ch.l.z - c.z) > 60)) {
        c.siren = false;
        E.crew.leave(c);
        this.job = null;
        this.rest = 10;
      }
      return;
    }
    const [a, b] = j.hands;
    if (a.dead || b.dead || a.state === 'down' || b.state === 'down' || j.t > 170) {
      this.fail(j);
      return;
    }
    // Who walks behind is pulled along; the stretcher hangs between them.
    const kneel = a.step === 'treat' && a.state === 'act',
      ox = b.x,
      oz = b.z,
      [x, z] = trail(a.x, a.z, b.x, b.z, BAR);
    b.x = x;
    b.z = z;
    b.ch = a.ch;
    b.room = a.room;
    b.y = E.groundAt(x, z, a.y + 0.4) + 0.01;
    b.v = Math.hypot(x - ox, z - oz) / Math.max(dt, 0.001);
    b.ph += (b.v * dt * Math.PI * 2) / (1.42 * b.scale);
    b.yaw += angle(Math.atan2(a.x - x, a.z - z) - b.yaw) * Math.min(1, dt * 8);
    b.dist = Math.hypot(x - pl.x, z - pl.z);
    b.hold = !kneel;
    b.act = kneel ? 'kneel' : 'idle';
    a.tow = !kneel;
    const h = (j.h = (j.h ?? 0.95) + ((kneel ? 0.07 : 0.95) - (j.h ?? 0.95)) * Math.min(1, dt * 4)),
      y = (a.y + b.y) / 2 + h,
      yaw = Math.atan2(a.x - b.x, a.z - b.z);
    j.bed.position.set((a.x + b.x) / 2, y, (a.z + b.z) / 2);
    j.bed.rotation.set(Math.atan2(b.y - a.y, BAR), yaw, 0, 'YXZ');
    const q = j.on;
    if (q) {
      if (q.dead) j.on = null;
      else {
        q.lift = Math.min(1, q.lift + dt * 1.6);
        const k = Math.min(1, dt * 9 + (q.lift >= 1 ? 1 : 0)),
          s = Math.sin(yaw),
          k2 = Math.cos(yaw);
        q.x += (j.bed.position.x - s * LIE - q.x) * k;
        q.z += (j.bed.position.z - k2 * LIE - q.z) * k;
        q.y += (y + 0.07 - UNDER - q.y) * k;
        q.yaw += angle(yaw - q.yaw) * k;
        q.room = null;
        q.ch = a.ch;
        q.dist = Math.hypot(q.x - pl.x, q.z - pl.z);
      }
    }
    // The player, if they look bad enough.
    if (
      !j.you &&
      E.pursuit.health.value < HELP &&
      !E.getVehicle() &&
      !E.chased() &&
      Math.hypot(a.x - pl.x, a.z - pl.z) < 3 &&
      Math.abs(a.y - pl.y) < 1.2
    ) {
      j.you = true;
      E.pursuit.health.fill();
      E.pursuit.render();
      this.say(a, pick(LINES.you));
      E.notify('The paramedic has patched you up');
    }
  }
  // ---------- The tow truck ----------
  fetch() {
    const E = this.E,
      L = E.life;
    for (const o of this.cars) {
      const c = o.c;
      if (!L.cars.includes(c) || o.t < 6 || c === E.rides.car || (c.wreck && c.wreck.still < 1)) continue;
      const ch = E.chunkAt(c.x, c.z);
      if (!ch?.detail || ch.l.valley || ch.l.estate) continue;
      // A truck that was held up in the jam behind the car does not try the same way again.
      const bay = E.crew.bay(ch, [c]),
        ways = [...this.places(c), ...(bay ? [bay] : [])],
        park = ways[(o.tries || 0) % ways.length],
        t = park && E.crew.arrive(park, 'tow', 0xe0a020);
      if (!t) {
        this.rest = 4;
        return;
      }
      o.tries = (o.tries || 0) + 1;
      t.cruise = 10.5;
      t.siren = true;
      this.tow = { c: t, ch, park, o, state: 'come', t: 0, k: 0 };
      if (Math.hypot(c.x - E.player.x, c.z - E.player.z) < 60) E.notify('A tow truck is on its way');
      return;
    }
  }
  // Where the truck can stop, the best first: in front of the car, in its lane or the other one, so that its bed points at it.
  places(c) {
    const E = this.E,
      C = E.CELL,
      axis = Math.abs(Math.sin(c.yaw)) > 0.7 ? 'x' : 'z',
      s = axis === 'z' ? c.z : c.x,
      o = axis === 'z' ? c.x : c.z,
      line = Math.floor(o / C),
      off = o - (line + 0.5) * C,
      own = axis === 'z' ? (off < 0 ? 1 : -1) : off > 0 ? 1 : -1;
    const out = [];
    if (Math.abs(off) > 6) return out;
    for (const dir of [own, -own]) {
      const q = clearOf(s + dir * (c.L / 2 + VEHICLES.tow.L / 2 + (dir === own ? 5 : 1.6)), dir, C),
        k = dir > 0 ? Math.ceil(q / C - 0.5) : Math.floor(q / C - 0.5);
      if (Math.abs(q - s) > 30 || !street(axis, line, Math.floor(q / C + 0.5))) continue;
      out.push({ axis, line, dir, k, s: q, pull: dir === own ? 0 : 0.9, in: [0, 0] });
    }
    return out;
  }
  driver(p, j) {
    const E = this.E,
      L = E.life,
      c = j.o.c;
    if (!p.step) {
      p.step = 'go';
      const u = Math.atan2(j.c.x - c.x, j.c.z - c.z);
      for (let i = 0; i < 8; i++) {
        const v = u + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.7,
          x = c.x + Math.sin(v) * (c.L / 2 + 0.5),
          z = c.z + Math.cos(v) * (c.L / 2 + 0.5);
        if (!E.blocked(x, 0.05, z, 0.3)) {
          p.path = [[x, z]];
          p.i = 0;
          p.state = 'walk';
          p.then = null;
          return;
        }
      }
    }
    if (p.step === 'go') {
      p.step = 'hook';
      p.state = 'act';
      p.act = 'kneel';
      p.yaw = Math.atan2(c.x - p.x, c.z - p.z);
      p.until = L.t + 4;
      this.say(p, pick(LINES.tow));
      return;
    }
    if (p.step === 'hook') {
      p.step = 'winch';
      j.state = 'winch';
      this.load(j);
      p.path = [fromCar(j.c, j.c.W / 2 + 0.8, j.c.L / 2 - 1)];
      p.i = 0;
      p.state = 'walk';
      p.act = 'idle';
      return;
    }
    if (p.step === 'winch') {
      p.state = 'act';
      p.act = 'operate';
      p.yaw = j.c.yaw - Math.PI / 2 + Math.PI;
      p.until = L.t + 1;
      return;
    }
    p.state = 'pause';
    p.until = L.t + 1;
  }
  // Off the road and onto the hook. From here on the car is only drawn.
  load(j) {
    const E = this.E,
      L = E.life,
      c = j.o.c,
      m = E.bodywork.matrix(c, new THREE.Matrix4()).clone();
    if (c.wreck) E.physics.free(c);
    const i = L.cars.indexOf(c);
    if (i >= 0) L.cars.splice(i, 1);
    const P = c.empty?.ch ? c.empty : null;
    this.drops(j.o);
    j.from = { p: new THREE.Vector3(), q: new THREE.Quaternion() };
    m.decompose(j.from.p, j.from.q, new THREE.Vector3());
    j.part = P;
    j.load = c;
    c.empty ||= { carColor: c.color.getHex() };
    c.wreck = { m, up: 1 };
    j.far = Math.hypot(...[0, 1].map((k) => this.rear(j.c, 2.6)[k] - (k ? j.from.p.z : j.from.p.x)));
    this.cargo.push(j);
    E.sound('clank', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
  }
  drops(o) {
    const i = this.cars.indexOf(o);
    if (i >= 0) this.cars.splice(i, 1);
  }
  // Where the car is that hangs on the winch, stands on the deck, or rolls along behind.
  carry(j, dt) {
    const E = this.E,
      t = j.c,
      c = j.load,
      D = deck(c.L),
      T = E.bodywork.matrix(t, A);
    if (!E.life.cars.includes(t)) return false;
    if (D) {
      to.makeTranslation(0, D[0], D[1]).premultiply(T).decompose(P1, Q1, S1);
      if (j.k < 1) {
        const [a, b] = hoist(j.k, j.far),
          [x, z] = this.rear(t, c.L / 2 + 0.4);
        P2.set(x, 0.03, z);
        P3.lerpVectors(j.from.p, P2, a);
        P3.y += Math.sin(Math.PI * a) * (j.from.q.angleTo(Q1) > 0.9 ? 1.1 : 0);
        P1.lerpVectors(P3, P1, b);
        Q2.copy(j.from.q).slerp(Q1, a);
        Q1.copy(Q2);
        if (b > 0 && b < 1) Q1.multiply(Q3.setFromAxisAngle(X, Math.sin(Math.PI * b) * 0.2));
      }
    } else {
      const h = this.rear(t, 0.35);
      if (!j.tail) {
        j.tail = [j.from.p.x - (h[0] - j.from.p.x), j.from.p.z - (h[1] - j.from.p.z)];
      }
      j.tail = trail(...h, ...j.tail, c.L);
      const x = (h[0] + j.tail[0]) / 2,
        z = (h[1] + j.tail[1]) / 2;
      P1.set(x, 0.35, z);
      Q1.setFromEuler(EU.set(0.09, Math.atan2(-(h[0] - x), -(h[1] - z)), 0, 'YXZ'));
      if (j.k < 1) {
        P1.lerpVectors(j.from.p, P1, ease(j.k));
        Q1.copy(Q2.copy(j.from.q).slerp(Q1, ease(j.k)));
      }
    }
    c.wreck.m.compose(P1, Q1, ONE);
    c.x = P1.x;
    c.y = P1.y;
    c.z = P1.z;
    return true;
  }
  towing(j, dt) {
    const E = this.E,
      L = E.life,
      c = j.c;
    j.t += dt;
    if (!L.cars.includes(c) || c.wreck || c.empty || c.bail) {
      j.over = true;
      if (j.p && !j.p.dead) this.let(j.p);
      this.tow = null;
      this.rest = 20;
      return;
    }
    if (j.state === 'come') {
      if (!L.cars.includes(j.o.c)) {
        this.drops(j.o);
        E.crew.leave(c);
        this.tow = null;
        return;
      }
      // Held up again and again, but close by: the rope is long enough.
      j.held = c.v < 0.6 ? (j.held || 0) + dt : 0;
      if (this.arrived(j) || (j.o.tries > 1 && j.held > 6 && Math.hypot(j.o.c.x - c.x, j.o.c.z - c.z) < 30)) {
        Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
        j.state = 'hook';
        j.t = 0;
        const at =
          [1, -1]
            .map((k) => fromCar(c, k * (c.W / 2 + 0.45), -c.L / 2 + 1.4))
            .find(([x, z]) => !E.blocked(x, 0.05, z, 0.25)) || this.rear(c);
        j.p = this.person('Tow driver', at, j);
        E.sound('carOpen', E.nearness(c.x, c.z) * E.openAir(), [c.x, c.z]);
      } else if (j.t > 110) {
        c.siren = false;
        E.crew.leave(c);
        this.tow = null;
        this.rest = 6;
      }
      return;
    }
    if (j.p.dead || j.p.state === 'down') {
      j.over = true;
      if (!j.load) this.drops(j.o);
      j.k = j.load ? 1 : 0;
      Object.assign(c, { empty: { carColor: 0xe0a020 }, age: 0, parked: true, park: null, works: false });
      this.tow = null;
      return;
    }
    if (j.state === 'winch') {
      j.k = Math.min(1, j.k + dt / (j.far / 1.7 + 4));
      if (j.k >= 1) {
        j.over = true;
        L.remove(j.p);
        c.siren = false;
        c.leaving = c.pull > 1.5;
        E.crew.leave(c);
        if (j.part) E.claim(j.part, false);
        this.tow = null;
        this.rest = 5;
      }
    } else if (j.t > 45) {
      j.state = 'winch';
      j.p.step = 'winch';
      this.load(j);
    }
  }
  update(dt) {
    const E = this.E,
      L = E.life;
    for (const p of this.sick.slice()) if (p.dead || (p.state !== 'down' && this.job?.on !== p)) this.drop(p);
    for (const o of this.cars.slice()) {
      o.t += dt;
      if (!L.cars.includes(o.c) || (o.t > PATIENCE && this.tow?.o !== o && !o.c.wreck && !o.c.empty)) this.drops(o);
    }
    if (this.job) this.ambulance(this.job, dt);
    if (this.tow) this.towing(this.tow, dt);
    for (const j of this.cargo.slice()) if (!this.carry(j, dt)) this.cargo.splice(this.cargo.indexOf(j), 1);
    if ((this.rest -= dt) > 0 || this.closed || E.chased()) return;
    this.rest = 1.5;
    if (!this.job && this.sick.length) this.send();
    if (!this.tow && this.cars.length) this.fetch();
  }
  // Whatever empties the city.
  reset() {
    for (const g of this.beds) g.visible = false;
    this.sick = [];
    this.cars = [];
    this.cargo = [];
    this.job = this.tow = null;
    this.rest = 3;
  }
}
const LIE = 0,
  UNDER = 0.4,
  A = new THREE.Matrix4(),
  to = new THREE.Matrix4(),
  P1 = new THREE.Vector3(),
  P2 = new THREE.Vector3(),
  P3 = new THREE.Vector3(),
  S1 = new THREE.Vector3(),
  ONE = new THREE.Vector3(1, 1, 1),
  Q1 = new THREE.Quaternion(),
  Q2 = new THREE.Quaternion(),
  Q3 = new THREE.Quaternion(),
  X = new THREE.Vector3(1, 0, 0),
  EU = new THREE.Euler();
