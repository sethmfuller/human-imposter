// The three leaders whose beam went wrong. Vex and Marlowe stand somewhere in the city until the player talks to them; Kowalski is in prison (capture.js).
import { TEAMS, teamOf } from './teams.js';
import { CELL, PLATFORM } from '../world/ground.js';
import { HALL } from '../buildings/cityhall.js';
import { PRISON } from '../buildings/prison.js';

// Where they wait, the same in every world. mark: the block to show on the map.
export const PLACES = {
  vex: {
    x: 19.1,
    y: PLATFORM,
    z: 2.5 * CELL - 2.9,
    yaw: -1.9,
    mark: [0, 2],
    lines: [
      'Finally! A human! Do you know how long I have stood here? They think I am a statue. I have earned four coins.',
      'I am going to need something that explodes. Meet you at your place.',
    ],
  },
  marlowe: {
    x: HALL.ix * CELL + 11.9,
    y: 0.75,
    z: HALL.iz * CELL - 0.6,
    yaw: Math.PI / 2,
    mark: [HALL.ix, HALL.iz],
    lines: [
      'Shh. I am next. I have been next since Tuesday. This is extraordinary.',
      'Forty pages of notes, and nobody has asked why I wear armour. I am coming with you. After I keep this ticket.',
    ],
  },
  kowalski: { mark: [PRISON.ix, PRISON.iz] },
};
const NEAR = 70,
  FAR = 95,
  REACH = 2.6;
export class Leaders {
  constructor(E) {
    this.E = E;
    this.here = new Map();
    this.slow = 0;
    this.after = [];
  }
  get found() {
    return this.E.capture.army.found;
  }
  // Leaders who are still out there, once the player knows the basement. For the map and the war table.
  signals() {
    return this.E.basement.used ? TEAMS.filter((t) => t.signal && !this.found.includes(t.id)) : [];
  }
  who() {
    const pl = this.E.player;
    for (const [id, p] of this.here)
      if (!p.leaving2 && Math.hypot(p.x - pl.x, p.z - pl.z) < REACH && Math.abs(p.y - pl.y) < 1.4) return { id, p };
    return null;
  }
  hint() {
    const q = this.who();
    return q ? 'E · Talk to the human in armour' : null;
  }
  interact() {
    const q = this.who(),
      E = this.E;
    if (!q) return false;
    const { id, p } = q,
      L = PLACES[id].lines,
      t = TEAMS[teamOf(id)];
    p.leaving2 = true;
    p.talk = 5;
    this.join(id);
    E.sound('voice');
    E.caption({ name: p.name, what: 'Human', line: L[0] }, 5);
    this.after.push({ p, left: 5, line: L[1] });
    E.notify(t.leader + ' found. ' + t.what + ' can be beamed in from now on.');
    return true;
  }
  // Kowalski is released like any other prisoner.
  join(id) {
    const A = this.E.capture;
    if (A.army.found.includes(id)) return;
    A.army.found.push(id);
    A.save();
  }
  reset() {
    for (const p of this.here.values()) this.E.life.remove(p);
    this.here.clear();
    this.after = [];
  }
  update(dt) {
    const E = this.E,
      pl = E.player;
    for (const a of this.after.slice()) {
      const was = a.left;
      a.left -= dt;
      if (was > 0.6 && a.left <= 0.6) E.caption({ name: a.p.name, what: 'Human', line: a.line }, 5);
      if (a.left > -4) continue;
      this.after.splice(this.after.indexOf(a), 1);
      const p = a.p;
      E.basement.column(
        p.x,
        p.y,
        p.z,
        () => {
          for (const [id, q] of this.here) if (q === p) this.here.delete(id);
          E.life.remove(p);
        },
        p.y < -3 ? 8 : 14,
      );
    }
    for (const p of this.here.values()) {
      p.act = p.talk > 0 ? 'chat' : 'idle';
      if (p.dist < 6)
        p.yaw +=
          Math.atan2(
            Math.sin(Math.atan2(pl.x - p.x, pl.z - p.z) - p.yaw),
            Math.cos(Math.atan2(pl.x - p.x, pl.z - p.z) - p.yaw),
          ) * Math.min(1, dt * 4);
    }
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.7;
    for (const id of ['vex', 'marlowe']) {
      const P = PLACES[id],
        d = Math.hypot(P.x - pl.x, P.z - pl.z),
        p = this.here.get(id);
      if (p && d > FAR) {
        E.life.remove(p);
        this.here.delete(id);
      } else if (!p && d < NEAR && !this.found.includes(id)) {
        const t = TEAMS[teamOf(id)],
          y = E.floorAt(P.x, P.z, P.y, P.y + 0.1),
          q = E.squad.body({ name: t.leader, leader: true, team: teamOf(id) }, P.x, y, P.z);
        Object.assign(q, { state: 'lost', unarmed: true, free: true, yaw: P.yaw });
        this.here.set(id, q);
      }
    }
  }
}
