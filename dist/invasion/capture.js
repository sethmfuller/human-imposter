// What happens to soldiers who go down: helped up again, or arrested, marched to an armoured wagon, driven to the prison (prison.js) and kept there.
// Army, chances(), raid() and nearest() are pure and tested in tests/. Capture connects them to the running game through E.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from '../vehicles/models.js';
import { fromCar } from '../people/nav.js';
import { street } from '../world/ground.js';
import { onGrounds } from '../world/estate.js';
import { directions, kerbs } from '../people/crew.js';
import { PRISON, DESK, berth, inYard, ROOM } from '../buildings/prison.js';
import { TABLE } from '../buildings/basement.js';
import { TEAMS, CAP, teamOf } from './teams.js';

export const BLEED = 42,
  HELP = 2.2,
  SEIZE = 1.8; // seconds a wounded trooper lasts, that it takes to help them up, and that a warden needs to arrest them
const LOCK = 2.6,
  PASS = 150,
  AWAY = 70,
  STANDSTILL = 75,
  SHOTS = 10; // seconds to pick a cell's lock; that forged transfer papers are believed; a rescue takes; until a stopped wagon drives on; bullets that stop one
const REACH = 1.9,
  KEY = 'human-imposter-army-v1'; // metres
const TAU = Math.PI * 2,
  rnd = (a, b) => a + Math.random() * (b - a),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const WORDS = [
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
  'Twenty',
];

// Who is in prison, and how many troopers there have been. A leader keeps the name and comes back only if somebody gets them out.
export class Army {
  constructor(o) {
    const ok = (h) => h && typeof h.name === 'string' && h.name.length < 40;
    this.held = (Array.isArray(o?.held) ? o.held : [])
      .filter(ok)
      .map((h) => ({ name: h.name, leader: !!h.leader, team: TEAMS[h.team] ? h.team : 0 }));
    this.found = TEAMS.map((t) => t.id).filter((id, i) => !i || (Array.isArray(o?.found) && o.found.includes(id)));
    // Kowalski's beam ended in a cell.
    const K = teamOf('kowalski');
    if (!this.found.includes('kowalski') && !this.has(TEAMS[K].leader))
      this.held.unshift({ name: TEAMS[K].leader, leader: true, team: K });
    this.dead = (Array.isArray(o?.dead) ? o.dead : []).filter((n) => typeof n === 'string' && n.length < 40);
  }
  pack() {
    return { held: this.held, dead: this.dead, found: this.found };
  }
  // The next trooper's name: Two to Twenty, then numbers; never that of somebody who is dead, in prison or in used.
  recruit(used = []) {
    for (let n = 0; ; n++) {
      const name = 'Trooper ' + (WORDS[n] || n + 2);
      if (!used.includes(name) && !this.dead.includes(name) && !this.has(name)) return name;
    }
  }
  jail(q) {
    if (!this.held.some((h) => h.name === q.name))
      this.held.push({ name: q.name, leader: !!q.leader, team: q.team || 0 });
  }
  has(name) {
    return this.held.some((h) => h.name === name);
  }
  release(name) {
    const i = this.held.findIndex((h) => h.name === name);
    if (i < 0) return null;
    const h = this.held.splice(i, 1)[0],
      t = TEAMS[h.team];
    if (h.leader && t && !this.found.includes(t.id)) this.found.push(t.id);
    return h;
  }
}
// How likely a squad gets everybody out by itself.
export const chances = (n, leader, doctor = false) =>
  n < 2 ? 0 : Math.min(0.92, 0.15 * n + (leader ? 0.16 : 0) + (doctor ? 0.12 : 0));
const odds = (team) =>
  chances(
    team.length,
    team.some((q) => q.leader),
    team.some((q) => TEAMS[q.team]?.doctor),
  );
// A rescue without the player. team: [{name, leader, team}]. Returns who comes back, who is captured and who is dead.
export function raid(team, r = Math.random) {
  const won = r() < odds(team),
    out = { won, back: [], jailed: [], dead: [] };
  for (const q of team) {
    const v = r();
    if (won) (v < 0.1 && !q.leader ? out.dead : out.back).push(q);
    else (v < 0.3 && !q.leader ? out.dead : v < 0.45 ? out.back : out.jailed).push(q);
  }
  return out;
}
// The nearest of a list to somebody, within a distance.
export function nearest(list, p, max = Infinity) {
  let b = null,
    d = max;
  for (const q of list) {
    const e = dist(q, p);
    if (e < d) {
      d = e;
      b = q;
    }
  }
  return b;
}

const LINES = {
  cell: [
    'They bring soup. Nobody says of what.',
    'I have been asked to look more sorry.',
    'They practise their stern faces in front of my cell.',
    'Every morning they count us. They seem surprised each time.',
  ],
  leader: ['You took your time. The soup has a face in it.', 'I have learned a great deal here. Mostly about soup.'],
  captive: [
    'Do not worry about me. Worry about the ones who tied this knot.',
    'They said please. That is the worst part.',
  ],
  desk: ['A transfer! With a stamp! All of them? How efficient. Do take the noisy one first.'],
};

export class Capture {
  constructor(E) {
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.E = E;
    this.army = new Army(o);
    this.captives = [];
    this.inmates = [];
    this.wagon = null;
    this.job = null;
    this.pass = 0;
    this.away = null;
    this.slow = 0;
    this.rest = 0;
    this.ch = null;
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.army.pack()));
    } catch {}
  }
  get squad() {
    return this.E.squad;
  }
  get wounded() {
    return this.squad.members.filter((p) => p.wound);
  }
  // The ones that wait for help or are on their way to prison.
  get aboard() {
    return this.captives.filter((p) => p.state === 'caged');
  }
  // Whether a leader is somewhere in the city, or in prison, and cannot be beamed in.
  gone(name) {
    return this.army.has(name) || this.captives.some((p) => p.name === name);
  }
  recruit() {
    return this.army.recruit([...this.squad.members, ...this.captives].map((p) => p.name));
  }
  killed(p) {
    this.army.dead.push(p.name);
    this.save();
  }
  // ---------- Wounded ----------
  wound(p) {
    p.wound = { left: BLEED, help: 0, seize: 0 };
    p.until = 1e9;
    p.tend = null;
  }
  // Back on their feet.
  raise(p, hp = 45) {
    p.wound = null;
    Object.assign(p, {
      state: 'squad',
      act: 'rifle',
      hp,
      calm: 0,
      path: null,
      re: 0,
      crumb: -1,
      stuck: 0,
      near: null,
      floor: null,
      reload: 1,
    });
    this.E.sound('set', this.E.nearness(p.x, p.z), [p.x, p.z]);
    this.squad.render();
  }
  // The player helps: E, then stay beside them.
  patient() {
    const E = this.E,
      pl = E.player;
    if (E.getVehicle() || E.rides.on) return null;
    return nearest(
      this.wounded.filter((p) => Math.abs(p.y - pl.y) < 1.4),
      pl,
      REACH,
    );
  }
  tend(dt) {
    const E = this.E,
      S = this.squad,
      L = this.wounded,
      up = S.up;
    for (const p of up) if (p.tend && (!L.includes(p.tend) || p.target)) p.tend = null;
    for (const p of L) {
      const w = p.wound;
      if (p === this.helping) {
        if (dist(p, E.player) > REACH + 0.4 || E.getVehicle()) this.helping = null;
        else w.help += (dt / HELP) * (E.battle.on && E.battle.mine('prison') ? 2 : 1);
      }
      let by = up.find((q) => q.tend === p);
      const fast = E.battle.on && E.battle.mine('prison') ? 2 : 1;
      /* the Guest House is their hospital now */ if (!by && S.quiet > 1.2) {
        by = nearest(
          up.filter((q) => !q.tend && !q.target && Math.abs(q.y - p.y) < 3 && !q.unarmed),
          p,
          40,
        );
        if (by) {
          by.tend = p;
          by.path = null;
          by.re = 0;
        }
      }
      if (by && dist(by, p) < 1.5) w.help += ((fast * dt) / (HELP * 1.5)) * (TEAMS[by.team].doctor || 1);
      if (w.help >= 1) {
        if (this.helping === p) this.helping = null;
        this.raise(p);
        E.notify(p.name + ' is back on their feet');
        continue;
      }
      // Somebody is with them: they hang on. Otherwise time runs out; a leader gets up alone in the end.
      if (w.seize > 0 || by || this.helping === p) continue;
      w.left -= dt;
      if (w.left > 0) continue;
      if (p.leader) {
        this.raise(p, 30);
        S.say('up', true, p.team);
      } else {
        p.wound = null;
        p.until = E.life.t;
        this.killed(p);
        E.notify(p.name + ' did not make it');
      }
    }
  }
  // ---------- Arrests ----------
  // Wardens who have nobody to shoot at go for the wounded.
  seize(dt) {
    const E = this.E,
      L = this.wounded,
      W = E.life.people.filter((w) => w.warden && w.state === 'hunt');
    for (const w of W)
      if (w.seize && (w.foe || w.ride || !L.includes(w.seize))) {
        w.seize = null;
        w.aim = 0;
      }
    for (const p of L) {
      if (onGrounds(p.x, p.z, E.CELL) || E.basement.inside(p)) continue;
      let by = W.find((w) => w.seize === p);
      if (!by) {
        by = nearest(
          W.filter(
            (w) =>
              !w.foe &&
              !w.boss &&
              !w.wraith &&
              !w.ride &&
              !w.seize &&
              !w.up &&
              !(w.stun > 0) &&
              Math.abs(w.y - p.y) < 3,
          ),
          p,
          45,
        );
        if (by) {
          by.seize = p;
          by.path = null;
        }
      }
      if (by) {
        by.bored = 0;
        if (dist(by, p) < 1.45 && !(by.stun > 0)) {
          p.wound.seize += dt;
          by.act = 'kneel';
          if (p.wound.seize >= SEIZE) this.arrest(p, by);
        } else p.wound.seize = Math.max(0, p.wound.seize - dt);
      } else p.wound.seize = 0;
    }
  }
  arrest(p, w) {
    const E = this.E,
      S = this.squad,
      i = S.members.indexOf(p);
    if (i >= 0) S.members.splice(i, 1);
    Object.assign(p, {
      wound: null,
      state: 'captive',
      act: 'captive',
      unarmed: true,
      hp: 30,
      escort: w,
      waited: 0,
      floor: null,
      path: null,
      re: 0,
      near: null,
      stuck: 0,
      v: 0,
      yaw: w.yaw,
    });
    Object.assign(w, {
      seize: null,
      foe: null,
      aim: 0,
      state: 'escort',
      act: 'guard',
      leads: p,
      path: null,
      re: 0,
      near: null,
      stuck: 0,
      crumb: -1,
    });
    this.captives.push(p);
    E.sound('radio');
    E.notify(p.name + ' has been arrested. Stop them before they reach the wagon!');
    S.render();
  }
  // Nobody holds them any longer.
  loose(p, why) {
    const i = this.captives.indexOf(p),
      S = this.squad,
      E = this.E;
    if (i >= 0) this.captives.splice(i, 1);
    if (p.escort) {
      const w = p.escort;
      p.escort = null;
      if (w.state === 'escort') this.back(w);
    }
    if (S.room() < 0) {
      E.basement.column(p.x, p.y, p.z, () => E.life.remove(p), 12);
      E.notify(p.name + ' is free, and on the way home');
      return;
    }
    p.unarmed = this.pass > 0;
    S.enlist(p);
    this.raise(p, 60);
    if (why) E.notify(p.name + ' ' + why);
  }
  back(w) {
    Object.assign(w, { leads: null, path: null, state: 'hunt' });
    if (this.E.cover.wardens.includes(w) || !this.E.cover.story) {
      w.state = 'hunt';
      w.speed = w.huntSpeed || w.speed;
    } else this.E.life.dismiss(w);
  }
  // Called by Life.step() for wardens who lead somebody, and by Squad.step() for the captives.
  step(p, dt) {
    const E = this.E,
      S = this.squad;
    p.v = 0;
    if (p.state === 'escort') {
      const q = p.leads;
      if (!q || q.dead || !this.captives.includes(q) || q.state !== 'captive') {
        this.back(p);
        return;
      }
      p.dist = dist(p, E.player);
      const s = Math.sin(q.yaw),
        c = Math.cos(q.yaw),
        g = { x: q.x - s * 1.05 + c * 0.25, z: q.z - c * 1.05 - s * 0.25, y: q.y, slow: 3.4 };
      if (dist(p, g) > 0.3) S.walk(p, g, dt);
      else {
        p.act = 'guard';
        p.yaw += angle(q.yaw - p.yaw) * Math.min(1, dt * 6);
      }
      if (p.v > 0.1) p.act = 'idle';
      p.ph += (p.v * dt * TAU) / (1.42 * p.scale);
      p.y += (E.floorAt(p.x, p.z, p.y, p.y) - p.y) * Math.min(1, dt * 14);
      p.ch = E.chunkAt(p.x, p.z) || p.ch;
      return;
    }
    if (p.state === 'captive') {
      const w = p.escort;
      p.act = 'captive';
      if (!w || (w.dead && p.dist > 70)) {
        this.jail(p);
        return;
      }
      if (w.dead || w.state === 'down') {
        this.loose(p, 'got away');
        S.say('loose');
        return;
      }
      p.waited += dt;
      const j = this.job,
        c = this.wagon;
      // Without a wagon they wait where they are; if none gets through, they are led away on foot.
      if (c && c.parked && j.state === 'load' && dist(w, p) < 4) {
        const [x, z] = fromCar(c, 0, c.L / 2 + 0.75);
        if (dist(p, { x, z }) < 0.7) {
          p.state = 'caged';
          p.escort = null;
          this.back(w);
          E.sound('carClose', E.nearness(c.x, c.z), [c.x, c.z]);
          j.t = Math.min(j.t, 24);
          return;
        }
        S.walk(p, { x, z, y: p.y, slow: 1.7 }, dt);
      } else if (p.waited > 75 && !E.life.inView(p) && p.dist > 22) {
        p.escort = null;
        this.back(w);
        this.jail(p);
        return;
      }
      p.ph += (p.v * dt * TAU) / (1.42 * p.scale);
      p.y += (E.floorAt(p.x, p.z, p.y, p.y) - p.y) * Math.min(1, dt * 14);
      return;
    }
    if (p.state === 'caged') {
      const c = this.wagon;
      if (!c) return;
      const H = VEHICLES.truck.hold,
        i = this.aboard.indexOf(p),
        [x, z] = fromCar(c, (i % 2 ? 1 : -1) * 0.42, H.front + 0.5 + Math.floor(i / 2) * 0.75);
      Object.assign(p, {
        x,
        z,
        y: (c.y || 0) + H.floor,
        yaw: c.yaw + ((i % 2 ? -1 : 1) * Math.PI) / 2,
        act: 'captive',
      });
      return;
    }
    if (p.sentry) {
      p.act = 'rifle';
      return;
    }
    if (p.state === 'cell') {
      p.act = p.no2 % 3 === 0 ? 'idle' : p.no2 % 3 === 1 ? 'watchStand' : 'captive';
      if (p.talk > 0 || p.dist < 5)
        p.yaw += angle(Math.atan2(E.player.x - p.x, E.player.z - p.z) - p.yaw) * Math.min(1, dt * 3);
    }
  }
  jail(p) {
    const i = this.captives.indexOf(p);
    if (i >= 0) this.captives.splice(i, 1);
    this.army.jail(p);
    this.E.life.remove(p);
    this.save();
  }
  // The player leaves the field, by choice or not: whoever cannot walk stays behind.
  abandon() {
    const S = this.squad,
      E = this.E,
      L = [...this.wounded, ...this.captives];
    for (const p of L) {
      const i = S.members.indexOf(p);
      if (i >= 0) S.members.splice(i, 1);
      if (p.escort) this.back(p.escort);
      if (E.basement.inside(p) || (onGrounds(p.x, p.z, E.CELL) && p.wound)) {
        p.wound = null;
        E.basement.column(p.x, p.y, p.z, () => E.life.remove(p), 12);
        continue;
      }
      this.jail(p);
    }
    if (L.length)
      setTimeout(
        () =>
          E.notify(
            L.length === 1
              ? L[0].name + ' was left behind, and is in prison now'
              : L.length + ' soldiers were left behind, and are in prison now',
          ),
        4200,
      );
    this.dismiss();
    this.helping = null;
    S.render();
  }
  reset() {
    for (const p of [...this.captives, ...this.inmates]) this.E.life.remove(p);
    this.captives = [];
    this.inmates = [];
    this.ch = null;
    this.dismiss();
    this.army = new Army();
    this.away = null;
    this.pass = 0;
    this.helping = this.lock = null;
    this.save();
  }
  // ---------- The wagon ----------
  get chunk() {
    const p = this.captives.find((p) => p.state === 'captive') || this.wounded.find((p) => p.wound.seize > 0);
    return p ? this.E.chunkAt(p.x, p.z) : null;
  }
  send() {
    const E = this.E,
      ch = this.chunk,
      p = this.captives.find((p) => p.state === 'captive') || this.wounded[0];
    if (!ch?.detail || ch.l.estate || ch.l.valley) return;
    const park = E.crew.bay(ch, [{ x: p.x, z: p.z }]),
      c = park && E.crew.arrive(park);
    if (!c) {
      this.rest = 2;
      return;
    }
    Object.assign(c, { wagon: true, armour: true, cruise: 12.5, color: new THREE.Color(0x27333d), hits: 0 });
    this.wagon = c;
    this.job = { state: 'come', park, t: 0, held: 0 };
    E.notify('An armoured wagon is on its way');
  }
  dismiss() {
    const c = this.wagon;
    if (c) {
      c.wagon = c.held = false;
      this.E.crew.leave(c);
    }
    this.wagon = this.job = null;
    this.rest = 8;
  }
  arrived() {
    const c = this.wagon,
      P = c.park;
    return (
      !c.turn &&
      c.axis === P.axis &&
      c.line === P.line &&
      c.dir === P.dir &&
      Math.abs((P.s - c.s) * c.dir) < 1.8 &&
      c.v < 0.7
    );
  }
  drive(dt) {
    const E = this.E,
      L = E.life,
      c = this.wagon,
      j = this.job,
      near = dist(c, E.player);
    j.t += dt;
    if (!L.cars.includes(c)) {
      // blown up, or it landed on its side and was taken away
      const list = this.aboard;
      this.wagon = this.job = null;
      this.rest = 10;
      for (const [i, p] of list.entries()) {
        Object.assign(p, {
          x: c.x + Math.cos(i * 2) * 1.1,
          z: c.z + Math.sin(i * 2) * 1.1,
          y: E.floorAt(c.x, c.z, (c.y || 0) + 1, (c.y || 0) + 1),
        });
        this.loose(p, c.wreck ? 'climbed out of the wreck' : '');
        if (!c.wreck && !p.dead) this.squad.hurt(p, 999, c.x, c.z, true);
      }
      return;
    }
    if (c.wreck) {
      this.halt();
      return;
    }
    if (j.state === 'come') {
      if (this.arrived()) {
        Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
        j.state = 'load';
        j.t = 0;
        L.E.rides.swing(c, 1);
        E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
      } else if (j.t > 120 || (!this.captives.length && !this.wounded.length && j.t > 20)) this.dismiss();
      return;
    }
    if (j.state === 'load') {
      const on = this.aboard.length,
        more = this.captives.some((p) => p.state === 'captive') || this.wounded.some((p) => p.wound.seize > 0);
      if (((on && !more) || j.t > 45) && (on || j.t > 12)) {
        if (!on) {
          E.rides.swing(c, 0);
          this.dismiss();
          return;
        }
        this.depart();
      }
      return;
    }
    if (j.state === 'go') {
      if (!j.held && c.stuck > 2.5 && near < 26 && this.blocked(c)) this.halt();
      if (c.held) {
        j.held += dt;
        this.open(dt);
        if (!this.wagon) return;
        if (j.held > STANDSTILL) {
          if (c.harm?.flat || c.wreck) {
            if (near > 45 || !L.inView(c)) {
              this.arrive();
              return;
            }
          } else {
            c.held = false;
            j.held = 0;
            c.hits = 0;
            E.notify('The wagon is moving again');
          }
        }
        return;
      }
      if (this.arrived()) {
        Object.assign(c, { v: 0, parked: true, brake: false });
        j.state = 'unload';
        j.t = 0;
        if (near < 60) E.rides.swing(c, 1);
      } else if (j.t > 420) this.arrive();
      return;
    }
    if (j.state === 'unload' && j.t > 3.5) this.arrive();
  }
  depart() {
    const E = this.E,
      c = this.wagon,
      j = this.job,
      P = {
        ...kerbs(PRISON.ix, PRISON.iz).find((k) => k.axis === 'x' && k.line === PRISON.iz),
        s: PRISON.ix * E.CELL + 4,
        pull: 0.9,
      };
    E.rides.swing(c, 0);
    j.state = 'go';
    j.t = 0;
    Object.assign(c, { park: P, parked: false, stuck: 0, v: 0 });
    c.steer = (k) => directions({ axis: c.axis, line: c.line, dir: c.dir, k }, P, street, 60)?.[0];
    E.life.plan(c);
    E.sound('carClose', E.nearness(c.x, c.z), [c.x, c.z]);
    E.notify('The wagon is leaving for the prison. Stop it: shoot the tires, or block the road');
  }
  // Whether something of the player's stands in its way.
  blocked(c) {
    const E = this.E,
      f = [-Math.sin(c.yaw), -Math.cos(c.yaw)];
    return [E.getVehicle(), E.getParked(), ...E.life.cars.filter((o) => o.empty)].some((o) => {
      if (!o) return false;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        a = dx * f[0] + dz * f[1];
      return a > 0 && a < c.L / 2 + 7 && Math.abs(dx * f[1] - dz * f[0]) < 2.6;
    });
  }
  moving(c) {
    return c === this.wagon && this.job.state === 'go' && !c.held && this.aboard.length > 0;
  }
  struck(c) {
    if (c !== this.wagon) return;
    c.hits++;
    if (c.harm?.flat || c.hits >= SHOTS) this.halt();
  }
  // It stops, and the two in front get out and fight.
  halt() {
    const E = this.E,
      c = this.wagon,
      j = this.job;
    if (!c || j.state !== 'go' || c.held) return;
    c.held = true;
    j.held = 0.01;
    if (j.fought) return;
    j.fought = true;
    E.notify('The wagon has stopped. Get them out of the back!');
    E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
    const was = E.cover.cover.exposed;
    for (const k of [-1, 1]) {
      let [x, z] = fromCar(c, k * (c.W / 2 + 0.55), -c.L / 2 + 1.4);
      if (E.blocked(x, 0.2, z, 0.24)) [x, z] = fromCar(c, -k * (c.W / 2 + 0.55), -c.L / 2 + 2.4);
      const w = E.pursuit.warden({
        x,
        z,
        y: 0.16,
        ch: E.chunkAt(x, z),
        state: 'hunt',
        dist: dist({ x, z }, E.player),
        yaw: c.yaw,
      });
      if (!w.ch) {
        w.dead = true;
        continue;
      }
      E.life.people.push(w);
      if (E.cover.story) E.cover.wardens.push(w);
    }
    if (E.cover.story && !was && dist(c, E.player) < 40) E.cover.expose('Stopping a prison wagon');
  }
  // A stopped wagon: a soldier who is near opens it when it is quiet. The player does it with E (rides.js).
  open(dt) {
    const c = this.wagon,
      [x, z] = fromCar(c, 0, c.L / 2 + 0.8),
      by = this.squad.quiet > 2 && nearest(this.squad.up, { x, z }, 9);
    this.job.pry = by ? (this.job.pry || 0) + dt * (TEAMS[by.team].doctor || 1) : 0;
    if (this.job.pry > 3.5) this.unlock(c);
  }
  unlock(c) {
    if (c !== this.wagon || !this.aboard.length) return false;
    const E = this.E;
    E.rides.swing(c, 1);
    E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
    const list = this.aboard;
    list.forEach((p, i) => {
      const [x, z] = fromCar(c, ((i % 3) - 1) * 0.7, c.L / 2 + 0.8 + Math.floor(i / 3) * 0.8);
      Object.assign(p, { x, z, y: E.floorAt(x, z, (c.y || 0) + 0.5, (c.y || 0) + 0.5) });
      this.loose(p);
    });
    E.sound('good');
    E.notify(list.length === 1 ? list[0].name + ' is free!' : list.length + ' soldiers are free!');
    this.squad.say('freed');
    c.held = true;
    this.wagon = null;
    this.job = null;
    this.rest = 20;
    Object.assign(c, {
      wagon: false,
      works: false,
      held: false,
      parked: true,
      v: 0,
      park: null,
      steer: null,
      empty: { carColor: c.color.getHex() },
      age: 0,
    });
    return true;
  }
  arrive() {
    const E = this.E,
      L = this.aboard;
    for (const p of L) {
      this.captives.splice(this.captives.indexOf(p), 1);
      this.army.jail(p);
      E.life.remove(p);
    }
    this.save();
    if (this.wagon) {
      if (this.wagon.door) E.rides.swing(this.wagon, 0);
    }
    this.dismiss();
    if (L.length)
      E.notify(
        L.map((p) => p.name).join(', ') +
          (L.length === 1 ? ' is' : ' are') +
          ' in prison now. They stay there until somebody gets them out.',
      );
  }
  // ---------- In the prison ----------
  // Prisoners are only people while the block is loaded in detail.
  cells() {
    const E = this.E,
      ch = E.chunks.get(PRISON.key),
      on = ch?.detail && ch.cells ? ch : null;
    if (on !== this.ch) {
      for (const p of this.inmates) E.life.remove(p);
      this.inmates = [];
      this.ch = on;
      this.lock = null;
    }
    if (!on) return;
    this.inmates = this.inmates.filter((p) => !p.dead);
    // A cell whose front was blown away holds nobody.
    {
      const out = on.cells.filter((c) => !c.bars.alive && this.inmates.some((p) => p.cell === c.i)).map((c) => c.i);
      if (out.length) this.release(out);
    }
    this.army.held.slice(0, ROOM).forEach((h, n) => {
      if (this.inmates.some((p) => p.name === h.name) || this.captives.some((p) => p.name === h.name)) return;
      const used = new Set(this.inmates.map((p) => p.no2));
      let k = 0;
      while (used.has(k)) k++;
      const b = berth(k),
        c = on.cells[b.cell];
      if (!c.bars.alive) E.setAlive(c.bars, true, false, false);
      if (c.bars.occupied) E.claim(c.bars, false);
      const p = this.squad.body(h, on.l.x + b.x, 0.185, on.l.z + b.z);
      Object.assign(p, { state: 'cell', unarmed: true, no2: k, cell: b.cell, ch: on, yaw: rnd(-0.6, 0.6) });
      this.inmates.push(p);
    });
  }
  at() {
    const ch = this.ch,
      pl = this.E.player;
    return ch && Math.abs(pl.y - 0.2) < 1 ? { ch, u: pl.x - ch.l.x, v: pl.z - ch.l.z } : null;
  }
  inside() {
    const a = this.at();
    return !!a && inYard(a.u, a.v);
  }
  door() {
    const a = this.at();
    if (!a) return null;
    return (
      a.ch.cells.find(
        (c) =>
          c.bars.alive &&
          !c.bars.occupied &&
          this.inmates.some((p) => p.cell === c.i) &&
          Math.abs(this.E.player.x - c.x) < 1.9 &&
          Math.abs(this.E.player.z - c.front) < 1.5,
      ) || null
    );
  }
  desk() {
    const a = this.at();
    return (
      !!a &&
      this.inmates.length > 0 &&
      this.pass <= 0 &&
      this.E.cover.me.as === 'warden' &&
      !this.E.cover.cover.exposed &&
      Math.hypot(a.u - DESK.x, a.v - DESK.z) < 1.8
    );
  }
  release(list, quiet = false) {
    const E = this.E,
      ch = this.ch,
      out = this.inmates.filter((p) => list.includes(p.cell));
    for (const c of ch.cells) if (list.includes(c.i) && c.bars.alive && !c.bars.occupied) E.claim(c.bars, true);
    E.sound('safeSwing');
    this.inmates = this.inmates.filter((p) => !out.includes(p));
    for (const p of out) {
      this.army.release(p.name);
      this.loose(p);
    }
    this.save();
    if (out.length) {
      E.notify(out.length === 1 ? out[0].name + ' is free' : out.length + ' soldiers are free');
      this.squad.say(quiet ? 'quietly' : 'freed');
    }
    if (!quiet) {
      E.sound('alarm');
      if (E.cover.story) E.cover.expose('Breaking somebody out of prison', 5);
      else E.life.callGuards();
    }
  }
  // ---------- Rescue without the player ----------
  table() {
    const E = this.E,
      p = E.player;
    return E.basement.inside() && Math.hypot(p.x - TABLE.x, p.z - TABLE.z) < 2.6;
  }
  raidHint() {
    const L = this.squad.picked,
      n = L.length,
      h = this.army.held.length;
    return this.away
      ? 'They are at the prison'
      : !h
        ? 'Nobody is in prison'
        : n < 2
          ? 'You need at least two soldiers to send'
          : `Send ${n} soldiers to break them out · ${Math.round(odds(L) * 100)}%`;
  }
  raid() {
    const E = this.E,
      S = this.squad,
      L = S.picked;
    if (this.away || !this.army.held.length || L.length < 2) {
      E.notify(this.raidHint());
      return;
    }
    S.say('raid');
    const team = L.map((p) => ({ name: p.name, leader: p.leader, team: p.team }));
    this.away = { team, left: AWAY, told: false };
    for (const p of L) E.basement.column(p.x, p.y, p.z, () => S.drop(p), 14);
    E.notify('They are on their way. You will hear from them by radio.');
  }
  returning(dt) {
    const a = this.away,
      E = this.E,
      S = this.squad;
    a.left -= dt;
    const name = a.team[0].name,
      say = (line) => {
        E.sound('radio');
        E.caption({ name, what: 'Radio', line }, 4.5);
      };
    if (!a.told && a.left < AWAY * 0.5) {
      a.told = true;
      say('We are at the wall. There is a sign that says walk here, in despair. Going in.');
    }
    if (a.left > 0) return;
    this.away = null;
    const r = raid(a.team),
      freed = r.won ? this.army.held.slice().map((h) => this.army.release(h.name)) : [];
    for (const q of r.jailed) this.army.jail(q);
    this.army.dead.push(...r.dead.map((q) => q.name));
    for (const p of this.inmates) E.life.remove(p);
    this.inmates = [];
    this.save();
    const home = [...r.back, ...freed].sort((a, b) => b.leader - a.leader);
    S.bring(
      home.slice(0, CAP - S.members.length).map((q) => ({ q })),
      r.won ? 'rescued' : 'beaten',
    );
    E.notify(
      r.won
        ? 'Rescue: ' + freed.length + ' freed' + (r.dead.length ? ', ' + r.dead.length + ' lost' : '')
        : 'The rescue failed: ' + r.jailed.length + ' captured, ' + r.dead.length + ' lost',
    );
    if (!home.length) E.sound('bad');
  }
  // ---------- For game.js ----------
  hint() {
    const p = this.patient();
    if (p)
      return this.helping === p
        ? 'Helping ' + p.name + ' up · ' + Math.min(99, Math.floor(p.wound.help * 100)) + '% · Stay close'
        : 'E · Help ' + p.name + ' up · ' + Math.ceil(p.wound.left) + ' s';
    if (this.table()) return 'E · War table';
    if (this.desk())
      return this.E.cover.me.papers
        ? 'E · Hand over a transfer order (forged papers)'
        : 'You need forged papers. Clothing stores have them under the counter';
    if (this.lock) return 'Picking the lock · ' + Math.floor((this.lock.t / LOCK) * 100) + '% · Stay close';
    if (this.pass <= 0 && this.door()) return 'E · Pick the lock of the cell';
    return null;
  }
  interact() {
    const E = this.E,
      p = this.patient();
    if (p) {
      this.helping = p;
      return true;
    }
    if (this.table()) {
      E.showWar(true);
      return true;
    }
    if (this.desk()) {
      const me = E.cover.me;
      if (!me.papers) {
        E.sound('bad');
        E.notify('You need forged papers for this');
        return true;
      }
      me.papers--;
      E.cover.saveMe();
      this.pass = PASS;
      const r = E.life.people.find((q) => q.role === 'Registrar' && q.state !== 'down');
      if (r) r.talk = 4;
      E.caption({ name: r?.name || 'Registrar', what: 'Delighted', line: pick(LINES.desk) }, 6);
      this.release(
        this.ch.cells.map((c) => c.i),
        true,
      );
      return true;
    }
    if (this.lock) return true;
    const d = this.pass <= 0 && this.door();
    if (d) {
      this.lock = { c: d, t: 0, tick: 0 };
      return true;
    }
    return false;
  }
  talk(p) {
    if (p.sentry)
      return {
        name: p.name,
        what: 'On guard',
        line: pick([
          'Nothing to report. Somebody brought me a cushion.',
          'They walk past and tut. It is working on me.',
          'All quiet. An old one saluted the flagpole, then said sorry to it.',
        ]),
      };
    return {
      name: p.name,
      what: p.state === 'cell' ? 'In prison' : 'Under arrest',
      line: pick(p.state === 'cell' ? (p.leader ? LINES.leader : LINES.cell) : LINES.captive),
    };
  }
  // Where to go for the captured: the wagon, or the prison.
  point() {
    if (this.wagon && this.job.state !== 'come' && this.captives.length)
      return { x: this.wagon.x, y: 3.4 + (this.wagon.y || 0), z: this.wagon.z, name: 'Prison wagon' };
    const c = this.captives.find((p) => p.state === 'captive');
    return c ? { x: c.x, y: 2.2 + c.y, z: c.z, name: c.name } : null;
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E;
    this.rest -= dt;
    if (this.away) this.returning(dt);
    this.tend(dt);
    if (this.wounded.length || E.life.people.some((w) => w.seize)) this.seize(dt);
    if (this.wagon) this.drive(dt);
    else if (
      this.rest <= 0 &&
      (this.captives.some((p) => p.state === 'captive') || this.wounded.some((p) => p.wound.seize > 0))
    ) {
      this.rest = 1;
      this.send();
    }
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.5;
      this.cells();
    }
    // Transfer papers work until somebody shoots, or until everybody is well away.
    if (this.pass > 0) {
      this.pass -= dt;
      const pl = E.player;
      if (
        this.pass <= 0 ||
        E.cover.cover.exposed ||
        Math.hypot(pl.x - PRISON.ix * E.CELL, pl.z - PRISON.iz * E.CELL) > 80
      ) {
        this.pass = 0;
        for (const p of this.squad.members) p.unarmed = false;
        if (!E.cover.cover.exposed) this.squad.say('armed');
      }
    }
    const k = this.lock;
    if (k) {
      const c = k.c;
      if (Math.abs(E.player.x - c.x) > 2.2 || Math.abs(E.player.z - c.front) > 1.9 || c.bars.occupied) this.lock = null;
      else {
        k.t += dt;
        if ((k.tick -= dt) <= 0) {
          k.tick = 0.5;
          E.sound('set', 0.7);
        }
        if (k.t >= LOCK) {
          this.lock = null;
          this.release([c.i]);
        }
      }
    }
  }
}
