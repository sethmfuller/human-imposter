// The player's soldiers: up to four squads (teams.js), each with a leader who takes orders and answers by radio; the squads work out the rest.
// Pure: slot(), inLine(), stepAside(), choose(), rival(). Squad moves them, lets them fight, and draws the panel.
import * as THREE from '../vendor/three/three.module.min.js';
import { buildNav, findPath, toCar } from '../people/nav.js';
import { onGrounds } from '../world/estate.js';
import { SOLDIER, SERGEANT, HEAVY } from '../people/resident.js';
import { aimChance } from '../people/pursuit.js';
import { tread } from '../people/onfoot.js';
import { MARKS, BOARD, PAD } from '../buildings/basement.js';
import { TEAMS, CAP, LIFTED, place, missing, clearOf } from './teams.js';
import { CROWDED } from './campaign.js';
import { LIFT, CHAMBER, CELL } from '../world/ground.js';
import { BLEED } from './capture.js';

const TAU = Math.PI * 2,
  rnd = (a, b) => a + Math.random() * (b - a),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  $ = (id) => document.getElementById(id),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
const full = (p) => TEAMS[p.team].hp[p.leader ? 0 : 1];
const SEE = 32,
  LEASH = 13,
  WOUND = 14,
  DOWNED = 3,
  GAP = 0.11,
  AIM = 0.7,
  TOUGH = 9; // metres a soldier sees; how far from the player they stop to fight; a warden's bullet; bullets that take a warden out; seconds between rounds; a warden's aim; bullets until a crew leaves its car
// A police car, or a wagon with prisoners; people have a unit too, the car they stand beside.
const isCar = (q) => q.unit === true || !!q.wagon || !!q.enemy;
const CRUMB = 1.2,
  TRAIL = 160; // metres between two points of the player's trail, and how many are kept
// The place for number i beside somebody at (x, z) who heads towards yaw (as the player's: 0 is north, -z).
export function slot(i, x, z, yaw) {
  const [r, b] = place(i),
    s = Math.sin(yaw),
    c = Math.cos(yaw);
  return [x + c * r + s * b, z - s * r + c * b];
}
// Whether q stands within r metres of the line from a to b, a little before a's own feet excluded.
export function inLine(a, b, q, r = 0.6) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    l = Math.hypot(dx, dz) || 1,
    u = ((q.x - a.x) * dx + (q.z - a.z) * dz) / l;
  if (u < 0.35 || u > l + 0.6) return false;
  return Math.abs((q.x - a.x) * dz - (q.z - a.z) * dx) / l < r;
}
// Somebody in front of the player's gun steps to the nearer side: [x, z] of that direction, or null when they are not in the way.
export function stepAside(pl, q, reach = 18) {
  const s = Math.sin(pl.yaw),
    c = Math.cos(pl.yaw),
    dx = q.x - pl.x,
    dz = q.z - pl.z,
    ahead = -dx * s - dz * c,
    side = dx * c - dz * s;
  if (ahead < 0.3 || ahead > reach || Math.abs(side) > 0.75 + ahead * 0.05) return null;
  const k = side < 0 ? -1 : 1;
  return [c * k, -s * k];
}
// Whom to shoot at. list: [{q, d, seen}]. What was ordered comes first; then the nearest one in sight, but nobody changes their mind for a metre or two.
export function choose(list, now = null, wish = null) {
  let best = null,
    b = 1e9;
  for (const { q, d, seen } of list) {
    if (!seen) continue;
    const v = d - (q === wish ? 100 : 0) - (q === now ? 4 : 0);
    if (v < b) {
      b = v;
      best = q;
    }
  }
  return best;
}
// Whom a warden fights: the nearest soldier in sight, unless the player is closer. list: [{q, d, seen}].
export function rival(list, player) {
  let best = null,
    b = player;
  for (const { q, d, seen } of list)
    if (seen && d < b) {
      b = d;
      best = q;
    }
  return best;
}

// Said by whoever is in command.
const SAY = {
  hello: [
    'Sergeant Okafor. Four of us, counting me. Nice basement. Smells of varnish.',
    'Okafor. We are all here and mostly the right way round.',
  ],
  more: ['Replacements are in. They asked about the food. I said nothing.'],
  back: ['Everybody back in the light. Good. Again.'],
  follow: [
    'With you.',
    'On your shoulder.',
    'Moving. Try to look harmless.',
    'Right behind you. Not in a sinister way.',
  ],
  hold: ['Holding here.', 'We will be here. Blending in terribly.', 'Staying put. Three-sixty, everybody.'],
  attack: ['On it.', 'That one. Understood.', 'Engaging.', 'Copy. Loudly, then.'],
  move: ['Moving up.', 'We will take that spot.', 'On our way there.'],
  there: ['In position.', 'We are there. Quiet so far.'],
  clear: ['Clear. Coming back to you.', 'That is done. Forming up.'],
  civilian: [
    'That is a civilian. No.',
    'They have a shopping bag. We are not doing that.',
    'Negative. Pick somebody with a baton.',
  ],
  car: ['Those are people going to work. No.'],
  contact: ['Contact.', 'Wardens. Here we go.', 'They have noticed us. Four humans in armour. Who could have guessed.'],
  quiet: ['That was the last of them. Anybody hurt? Do not answer if you are.', 'Quiet again. I give it a minute.'],
  late: ['Go. We will catch up.'],
  up: ['I am up. I have slept worse.', 'Still here. It takes more than a stick.'],
  loose: ['Loose again. Somebody give me a rifle.', 'They tied a very decorative knot.'],
  freed: [
    'Out. Which way is home?',
    'Thank you. I was starting to like the soup.',
    'Nobody signs the guest book. Move.',
  ],
  quietly: ['We just walk out? We just walk out. Do not run. Do not wave.'],
  armed: ['Far enough. Weapons back in hand.'],
  raid: ['The prison. Understood. Leave a light on.'],
  rescued: ['We have them. Everybody is hungry and nobody wants soup.'],
  beaten: ['They were ready for us. We could not get to the cells.'],
};
const TALK = {
  leader: [
    'I have fought in worse places. None of them waved at me.',
    'If anybody asks, we are a marching band.',
    'They clap when we walk past. I do not like it.',
    'You point. We go. That is the whole arrangement.',
    'I was told there would be a briefing. Was the book the briefing?',
  ],
  trooper: [
    'Sergeant does the talking.',
    'All good behind this helmet. Probably.',
    'One of them asked me where I bought my face.',
    'I have been saluted by a dog with six legs.',
  ],
};

const VOICE = {
  kowalski: {
    follow: ['I walk behind you. I am a wall with feet.', 'Coming. Careful, that kerb is small.'],
    hold: ['We stand. Nobody moves us.', 'Here is good. There is a dog here.'],
    attack: ['Okay. I am sorry, little one.', 'We go. Loudly.'],
    move: ['We go there. Slowly. But we go.'],
    there: ['We are there. It is ours now.'],
    clear: ['Finished. Everybody can breathe.'],
    contact: ['They shoot at me. Good. I am big.'],
    freed: ['The soup was small. The people were nice.'],
  },
  vex: {
    follow: ['Coming! Can I blow up that? No? What about that?', 'Behind you. Do not stop suddenly.'],
    hold: ['Holding. Not touching anything. Much.', 'Fine. I will count my rockets again.'],
    attack: ['Oh, yes. Finally.', 'Stand back! No, further.'],
    move: ['On the way! Is there something to blow up there?'],
    there: ['We are there. It is still standing. For now.'],
    clear: ['It was there a moment ago!'],
    contact: ['They started it! Everybody saw that they started it!'],
    up: ['Did you see that? I flew!'],
  },
  marlowe: {
    follow: [
      'With you. One of them just smiled with the wrong muscles. Fascinating.',
      'Coming. I only need one more drawing.',
    ],
    hold: ['Good. I have notes to write.', 'We stay. Nobody touch the specimens.'],
    attack: ['If we must. Aim for something I do not need later.', 'Understood. For the record, I object.'],
    move: ['Moving. Mind the flower beds, they are listening.'],
    there: ['We are in place. The architecture is wrong in an interesting way.'],
    clear: ['Done. Who is bleeding? Hands up. Not you.'],
    contact: ['They are shooting at a doctor!'],
  },
};

export class Squad {
  constructor(E) {
    this.E = E;
    this.members = [];
    this.sel = -1;
    this.recall();
    this.trail = [];
    this.first = 0;
    this.head = 0;
    this.scan = 0;
    this.quiet = 9;
    this.fought = false;
    this.loudT = 0;
    this.met = false;
    this.due = 0;
    this.line = null;
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.8, 1, 40).rotateX(-Math.PI / 2),
      new THREE.MeshBasicMaterial({
        color: 0x4fc0ff,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    );
    this.ring.renderOrder = 3;
    this.ring.visible = false;
    E.scene.add(this.ring);
    $('squadFollow').onclick = () => this.give('follow');
    $('squadHold').onclick = () => this.give('hold');
    $('squadAttack').onclick = () => this.give('attack');
  }
  get up() {
    return this.members.filter((p) => p.state !== 'down');
  }
  // Every squad has an order of its own. sel: the squad that listens to the player now, or -1 for all of them.
  recall() {
    this.orders = TEAMS.map(() => ({ kind: 'follow' }));
  }
  of(p) {
    return this.orders[p.team];
  }
  get teams() {
    return TEAMS.map((_, i) => i).filter((i) => this.members.some((p) => p.team === i));
  }
  get picked() {
    return this.sel < 0 ? this.up : this.up.filter((p) => p.team === this.sel);
  }
  get chief() {
    return this.picked[0] || null;
  }
  get order() {
    return this.orders[this.sel < 0 ? (this.chief?.team ?? 0) : this.sel];
  }
  choose(i) {
    this.sel = this.teams.includes(i) ? i : -1;
    this.E.sound('set', 0.5);
    this.render();
  }
  // B goes through the squads, and then to all of them.
  next() {
    const L = this.teams;
    if (L.length < 2) {
      if (L.length) this.E.notify('You only have one squad so far. The basement knows where the others are.');
      return;
    }
    const k = L.indexOf(this.sel);
    this.choose(k < 0 ? L[0] : k === L.length - 1 ? -1 : L[k + 1]);
    this.E.notify(
      this.sel < 0
        ? 'All squads are listening'
        : TEAMS[this.sel].short + '’s ' + TEAMS[this.sel].what.toLowerCase() + ' are listening',
    );
  }
  // The lift carries so many; the others take the back stairs.
  get following() {
    return this.up.filter((p) => this.of(p).kind === 'follow');
  }
  followers() {
    return this.following.slice(0, LIFTED);
  }
  // by: the squad that answers.
  say(kind, urgent = true, by = null) {
    const p = (by === null ? null : this.up.find((p) => p.team === by)) || this.chief || this.up[0];
    if (!p || (!urgent && this.hush > 0)) return;
    this.hush = 6;
    p.talk = 2.6;
    this.E.sound('radio');
    this.E.caption(
      { name: p.name, what: 'Radio', line: pick((p.leader && VOICE[TEAMS[p.team].id]?.[kind]) || SAY[kind]) },
      3.6,
    );
  }
  // ---------- Arriving ----------
  missing() {
    const C = this.E.capture;
    return missing(
      [...this.members, ...this.E.battle.absent],
      C.army.found,
      TEAMS.map((t) => t.leader).filter((n) => C.gone(n)),
      this.E.war.limit(CAP),
    );
  }
  // A free number for somebody who joins, or -1. Numbers only tell places apart; the name is who somebody is.
  room(used = []) {
    for (let i = 0; i < CAP; i++) if (!this.members.some((p) => p.no === i) && !used.includes(i)) return i;
    return -1;
  }
  sort() {
    this.members.sort((a, b) => a.team - b.team || !!b.leader - !!a.leader || a.no - b.no);
  }
  away() {
    return this.up.filter((p) => !this.E.basement.inside(p) && !this.E.basement.riding(p));
  }
  beamHint() {
    if (this.due > 0) return null;
    if (this.E.capture.away) return 'Your soldiers are at the prison';
    const L = this.missing(),
      n =
        this.E.war.phase === 'war'
          ? L.filter((q) => q.leader).length + Math.min(this.E.war.reserve, L.filter((q) => !q.leader).length)
          : L.length;
    return n && !this.members.length
      ? 'E · Beam in your soldiers'
      : n
        ? 'E · Beam in ' + n + (n === 1 ? ' soldier' : ' more soldiers')
        : this.E.war.shield && this.members.length >= CROWDED
          ? 'The shield lets nobody else through'
          : this.away().length
            ? 'E · Call everybody back here'
            : 'Everybody is here';
  }
  // Empty places are filled, and whoever is somewhere else comes back through the light.
  call() {
    if (this.due > 0 || this.E.capture.away) return;
    const E = this.E,
      first = !this.members.length;
    let n = this.missing();
    if (E.war.phase === 'war') {
      let k = E.war.reserve;
      n = n.filter((q) => q.leader || k-- > 0);
      E.war.reserve -= n.filter((q) => !q.leader).length;
      E.saveWar();
    }
    const gone = this.away(),
      back = gone.map((p) => {
        E.basement.column(p.x, p.y, p.z, () => {}, 14);
        const o = { hp: p.hp, q: { name: p.name, leader: p.leader, team: p.team } };
        this.drop(p);
        return o;
      }),
      all = [...n.map((q) => ({ q })), ...back].sort((a, b) => a.q.team - b.q.team || !!b.q.leader - !!a.q.leader);
    if (!all.length) {
      E.notify('Everybody is here.');
      return;
    }
    this.bring(all, first && all[0].q.team === 0 && all[0].q.leader ? 'hello' : n.length ? 'more' : 'back');
    E.sound('set');
  }
  bring(all, word) {
    this.E.life.crowd.fetch();
    const E = this.E,
      used = [];
    for (const o of all) {
      o.i = this.room(used);
      used.push(o.i);
    }
    all = all.filter((o) => o.i >= 0);
    if (!all.length) return;
    this.recall();
    this.due = all.length;
    this.line = word;
    this.queue = all.map((o, k) => ({ ...o, at: 0.5 + k * 0.4 }));
  }
  make(i, x, y, z, hp, q) {
    const C = this.E.capture;
    q = { leader: !i, team: 0, ...q };
    q.name ||= q.leader ? TEAMS[q.team].leader : C.recruit();
    const p = this.body(q, x, y, z);
    p.no = i;
    if (hp) p.hp = hp;
    this.members.push(p);
    this.sort();
    return p;
  }
  // Somebody who is already in the city joins.
  enlist(p) {
    p.no = this.room();
    p.state = 'squad';
    p.crumb = -1;
    this.members.push(p);
    this.sort();
    this.render();
  }
  // q: {name, leader, team}. The body alone; prisoners have one too.
  body(q, x, y, z) {
    this.E.life.crowd.fetch();
    const i = q.leader ? 0 : 1,
      team = q.team || 0,
      T = TEAMS[team],
      L = this.E.life,
      p = L.person({ role: i ? 'Trooper' : T.rank, staff: true, six: 0 });
    Object.assign(p, {
      soldier: true,
      leader: !i,
      team,
      no: i,
      hp: T.hp[i],
      name: q.name,
      plain: true,
      heavy: !!T.heavy,
      look: T.heavy ? HEAVY : i || team ? SOLDIER : SERGEANT,
      top: new THREE.Color(T.color),
      original: true,
      kit: null,
      print: null,
      extra: null,
      six: false,
      style: null,
      hat: null,
      over: null,
      coat: null,
      skirt: null,
      bag: null,
      dog: null,
      tail: false,
      female: false,
      kid: false,
      kind: 0,
      wide: 1,
      scale: T.tall[i] + (i ? (q.name.length % 5) * 0.008 : 0),
      rocket: 3,
      x,
      y,
      z,
      ch: null,
      room: null,
      state: 'squad',
      act: 'rifle',
      yaw: Math.PI * 1.5,
      v: 0,
      vy: 0,
      reload: rnd(0.3, 1),
      burst: 0,
      gap: 0,
      target: null,
      seen: false,
      re: 0,
      path: null,
      crumb: -1,
      stuck: 0,
      lost: 0,
      calm: 9,
      stun: 0,
      muzzle: new THREE.Vector3(),
      dist: 0,
    });
    L.people.includes(p) || L.people.push(p);
    return p;
  }
  drop(p) {
    const i = this.members.indexOf(p);
    if (i >= 0) this.members.splice(i, 1);
    this.E.life.remove(p);
  }
  // The player was carried off to the embassy: the soldiers come back to the pad.
  retreat() {
    const L = this.up;
    this.trail = [];
    this.first = 0;
    this.recall();
    for (const p of L) {
      const [a, b] = MARKS[p.no % 8],
        k = p.no > 7 ? 0.72 : 1,
        x = PAD.x + (a - PAD.x) * k - (p.no > 7 ? 3.4 : 0),
        z = PAD.z + (b - PAD.z) * k;
      Object.assign(p, {
        x,
        z,
        y: CHAMBER.floor + 0.15,
        vy: 0,
        target: null,
        tend: null,
        path: null,
        crumb: -1,
        aboard: false,
        lost: 0,
        stun: 0,
      });
    }
  }
  reset() {
    for (const p of this.members.slice()) this.drop(p);
    this.trail = [];
    this.first = 0;
    this.sel = -1;
    this.recall();
    this.queue = [];
    this.due = 0;
  }
  // ---------- Orders ----------
  give(kind) {
    const E = this.E;
    if (!this.up.length) {
      E.notify('You have no soldiers yet. There is an odd book in your office at the embassy.');
      return;
    }
    if (!this.chief) {
      E.notify('That squad is not here');
      return;
    }
    if (kind === 'follow') {
      this.set({ kind });
      this.say('follow');
    } else if (kind === 'hold') {
      const p = this.chief,
        pl = E.player,
        near = Math.hypot(p.x - pl.x, p.z - pl.z) < 14 && !E.getVehicle() && !E.command.on,
        at = near ? pl : p;
      this.set({ kind, x: at.x, y: at.y, z: at.z, yaw: pl.yaw });
      this.say('hold');
    } else {
      const t = this.aimed();
      if (!t) return;
      if (t.no) {
        this.say(t.no);
        return;
      }
      this.send(t);
    }
  }
  set(o) {
    for (const p of this.picked) Object.assign(p, { path: null, re: 0, crumb: -1 });
    for (const i of this.sel < 0 ? this.teams : [this.sel]) this.orders[i] = { ...o };
    this.render();
  }
  // t: {who, x, y, z}: somebody to attack, or a place to take.
  send(t) {
    if (!this.chief) {
      this.E.notify('That squad is not here');
      return;
    }
    this.set({ kind: 'attack', place: this.E.battle.placeAt(t.x, t.z), ...t, quiet: 0 });
    this.say(t.who ? 'attack' : 'move');
  }
  // What the player points at: a warden, a police car, or a place.
  aimed() {
    const E = this.E,
      W = E.weapons;
    W.eye();
    const o = W.o.clone(),
      d = W.d.clone(),
      see = (x, y, z) => {
        const dx = x - o.x,
          dy = y - o.y,
          dz = z - o.z,
          l = Math.hypot(dx, dy, dz) || 1;
        return { l, c: (dx * d.x + dy * d.y + dz * d.z) / l };
      };
    const off = (q) => q.l * Math.sqrt(Math.max(0, 1 - q.c * q.c));
    let best = null,
      s = 0.978,
      civil = null,
      cs = 0;
    for (const p of E.life.people) {
      if (p.soldier || p.state === 'down') continue;
      const { l, c } = see(p.x, p.y + 1.1, p.z);
      if (l > 60) continue;
      if (p.warden) {
        if (c > s && E.clear(o.x, o.y, o.z, p.x, p.y + 1.2, p.z)) {
          s = c;
          best = p;
        }
      } else if (c > cs && l < 35 && off({ l, c }) < 0.55 && E.clear(o.x, o.y, o.z, p.x, p.y + 1.2, p.z)) {
        cs = c;
        civil = 'civilian';
      }
    }
    if (!best)
      for (const c of E.life.cars) {
        const q = see(c.x, (c.y || 0) + 0.8, c.z);
        if (q.l > 60) continue;
        if (c.wagon ? this.lives(c) : c.unit && c.crew.length) {
          if (q.c > 0.985) best = c;
        } else if (!c.empty && !c.unit && off(q) < 1.1) civil ||= 'car';
      }
    if (!best)
      for (const t of E.turrets.foes) {
        const q = see(t.x, t.y + 0.8, t.z);
        if (q.l < 60 && q.c > 0.985 && E.turrets.sees(t, E.player)) best = t;
      }
    if (best) return { who: best, x: best.x, y: best.y || 0, z: best.z };
    if (civil) return { no: civil };
    const h = W.cast(o, d, 75),
      q = h ? h.point : o.clone().addScaledVector(d, 30);
    if (h) {
      q.addScaledVector(d, -0.6);
    }
    const y = E.floorAt(q.x, q.z, q.y, q.y);
    return { who: null, x: q.x, y, z: q.z };
  }
  // ---------- Wounds ----------
  // At the end of their strength they are only wounded (capture.js), except that a blast kills a trooper.
  hurt(p, n, x, z, blast = false) {
    if (p.state !== 'squad') return;
    p.hp -= n;
    p.calm = 0;
    if (p.hp > 0) {
      this.render();
      return;
    }
    const E = this.E;
    p.hp = 0;
    E.life.down(p, x, z, 1.4);
    p.target = null;
    if (blast && !p.leader) {
      p.until = E.life.t + 4.5;
      E.capture.killed(p);
      E.notify(p.name + ' is dead');
    } else {
      E.capture.wound(p);
      E.notify(p.name + ' is wounded. Get to them before the wardens do');
    }
    if (this.up.length) {
      E.sound('radio');
      E.caption(
        {
          name: this.chief.name,
          what: 'Radio',
          line: p.leader ? 'Sergeant is down. I have the squad.' : p.name.replace('Trooper ', '') + ' is down.',
        },
        3.4,
      );
    }
    this.render();
  }
  // The light takes the fallen home.
  fallen(p) {
    if (p.fetched) return;
    p.fetched = true;
    this.E.basement.column(p.x, p.y, p.z, () => this.drop(p), 12);
  }
  // ---------- Sight ----------
  sees(p, q) {
    const E = this.E,
      h = isCar(q) ? 0.95 : 1.2;
    if (q.turret) return E.turrets.sees(q, p);
    return E.clear(p.x, p.y + 1.38, p.z, q.x, (q.y || 0) + h, q.z);
  }
  lives(q) {
    return (
      q &&
      (q.turret
        ? this.E.turrets.live(q)
        : q.enemy
          ? this.E.life.cars.includes(q) && !q.wreck
          : q.wagon
            ? this.E.capture.moving(q)
            : isCar(q)
              ? q.crew.length > 0 && !q.leaving && this.E.life.cars.includes(q)
              : !q.dead && q.state !== 'down' && !q.leaving)
    );
  }
  // Everybody they may shoot at. Wardens who only stand guard are left alone until somebody says otherwise.
  enemies() {
    const E = this.E,
      O = this.orders.filter((o, i) => o.kind === 'attack' && this.teams.includes(i)),
      told = (q) => O.some((o) => o.who === q);
    return [
      ...E.life.people.filter(
        (p) =>
          p.warden &&
          this.lives(p) &&
          (p.state === 'hunt' ||
            p.state === 'escort' ||
            told(p) ||
            (this.fought && O.some((o) => Math.hypot(p.x - o.x, p.z - o.z) < 20))),
      ),
      ...E.life.cars.filter(
        (c) => (c.unit || c.wagon || c.enemy) && this.lives(c) && (c.siren || c.wagon || c.enemy || told(c)),
      ),
      ...E.turrets.foes,
    ];
  }
  look() {
    const E = this.E,
      foes = this.enemies(),
      L = this.up,
      pl = E.player;
    for (const p of L) {
      const mine = this.of(p),
        range = mine.kind === 'attack' ? SEE + 8 : SEE;
      p.cared = L.some((q) => TEAMS[q.team].doctor && Math.hypot(q.x - p.x, q.z - p.z) < 8);
      const list =
        onGrounds(p.x, p.z, CELL) || p.unarmed
          ? []
          : foes
              .filter((q) => !q.enemy || TEAMS[p.team].rocket)
              .map((q) => ({ q, d: Math.hypot(q.x - p.x, q.z - p.z) }))
              .filter((o) => o.d < range)
              .sort((a, b) => a.d - b.d)
              .slice(0, 6);
      for (const o of list) o.seen = this.sees(p, o.q);
      p.target = choose(list, p.target, mine.who);
      p.seen = !!p.target;
    }
    if (L.some((p) => p.target)) {
      if (this.quiet > 8 && this.met !== true) {
        this.say('contact', false);
      }
      this.met = true;
      this.quiet = 0;
    }
    // Wardens turn on the soldiers they can see.
    for (const w of E.life.people)
      if (w.warden) {
        if (w.state !== 'hunt' || w.ride) {
          w.foe = null;
          continue;
        }
        const list = L.filter((q) => !onGrounds(q.x, q.z, CELL) && !E.basement.inside(q) && Math.abs(q.y - w.y) < 5)
          .map((q) => ({ q, d: Math.max(0.1, Math.hypot(q.x - w.x, q.z - w.z) - TEAMS[q.team].draw) }))
          .filter((o) => o.d < 26);
        for (const o of list) o.seen = this.sees(w, o.q);
        const was = w.foe;
        w.foe = rival(list, Math.hypot(pl.x - w.x, pl.z - w.z) + 1);
        if (was && !w.foe) w.aim = 0;
        // Without a story nobody is after the player: once the soldiers are gone, they give up.
        if (!E.cover.story && !E.atWar) {
          w.bored = w.foe || w.alarm ? 0 : (w.bored || 0) + 0.4;
          if (w.bored > 8) {
            w.bored = 0;
            E.life.dismiss(w);
          }
        }
      }
  }
  // Whether there is a fight around the player, which nobody forgets just because the player hides.
  get fighting() {
    const pl = this.E.player;
    return this.quiet < 3 && this.up.some((p) => p.target && Math.hypot(p.x - pl.x, p.z - pl.z) < 45);
  }
  // Whether residents can tell that these soldiers belong to the player.
  get company() {
    return this.up.some((p) => !p.unarmed && p.dist < 16 && Math.abs(p.y - this.E.player.y) < 3);
  }
  // ---------- Fire ----------
  loud(p) {
    const E = this.E,
      first = !this.fought;
    this.fought = true;
    if (this.loudT > 0) return;
    this.loudT = 0.8;
    E.life.scare(p.x, p.z, 22);
    if (E.cover.story) {
      E.cover.wild = true;
      E.cover.expose('Your soldiers opened fire');
    } else if (first || Math.random() < 0.2) E.life.callGuards();
  }
  fire(p) {
    const E = this.E,
      t = p.target,
      d = Math.hypot(t.x - p.x, t.z - p.z),
      y = p.y + 1.38,
      x = p.x + Math.sin(p.yaw) * 0.75,
      z = p.z + Math.cos(p.yaw) * 0.75,
      hit = Math.random() < aimChance(d, 0) * TEAMS[p.team].aim,
      near = E.nearness(p.x, p.z);
    if (p.burst % 2 === 0 || p.dist < 12) E.sound('mg', 0.55 * near);
    this.loud(p);
    const got = E.weapons.incoming(x, y, z, t.x, (t.y || 0) + (isCar(t) ? 0.95 : 1.2), t.z, hit, 0x9fe0ff);
    if (t.wagon) {
      if (got) E.capture.struck(t);
      return;
    }
    if (t.enemy) return;
    if (isCar(t)) {
      t.pounded = (t.pounded || 0) + 1;
      if (t.pounded >= TOUGH && t.crew.length) {
        t.pounded = 0;
        t.v = 0;
        E.pursuit.alight(t);
      }
      return;
    }
    if (got && this.wing(t, p)) p.target = null;
  }
  // A bullet of ours meets a warden. from: whoever fired it. Returns whether that was enough.
  wing(t, from) {
    const E = this.E;
    t.shots = (t.shots || 0) + 1;
    if (t.tough || t.shots >= DOWNED) {
      E.life.down(t, from.x, from.z, 1.6);
      return true;
    }
    t.stun = Math.max(t.stun || 0, 0.28);
    E.puff(t.x, t.y + 1.2, t.z, 0.22, 1);
    return false;
  }
  // A rocket, if nobody of ours is close to where it lands.
  launch(p, t) {
    const E = this.E,
      pl = E.player,
      at = { x: t.x, z: t.z };
    if (
      p.rocket > 0 ||
      !clearOf(p, at, [
        ...this.up,
        ...E.capture.captives,
        ...this.members.filter((q) => q.wound),
        ...(E.getVehicle() ? [E.getVehicle()] : [pl]),
      ])
    )
      return false;
    if (t.wagon) return false;
    p.rocket = TEAMS[p.team].rocket * rnd(0.8, 1.3);
    this.loud(p);
    E.weapons.rocketFrom(
      [p.x + Math.sin(p.yaw) * 0.8, p.y + 1.5, p.z + Math.cos(p.yaw) * 0.8],
      [t.x, (t.y || 0) + (isCar(t) ? 0.7 : 0.8), t.z],
      E.nearness(p.x, p.z),
    );
    return true;
  }
  // Wardens' shots at soldiers. Those at the player are in pursuit.js.
  duel(dt) {
    const E = this.E;
    for (const w of E.life.people) {
      if (!w.warden || !w.foe || w.wraith || w.state !== 'hunt') {
        continue;
      }
      const q = w.foe;
      if (q.dead || q.state === 'down') {
        w.foe = null;
        w.aim = 0;
        continue;
      }
      if (w.stun > 0) {
        w.aim = 0;
        continue;
      }
      w.reload = (w.reload ?? rnd(0.6, 1.6)) - dt;
      if (w.aim > 0) {
        w.aim -= dt;
        if (w.aim > 0) continue;
        w.aim = 0;
        w.reload = rnd(1.2, 2.3);
        const d = Math.hypot(q.x - w.x, q.z - w.z),
          y = w.y + 1.42 * w.scale;
        if (!this.sees(w, q)) continue;
        E.sound('shot', 0.5 * E.nearness(w.x, w.z), [w.x, w.z]);
        E.life.rouse(w.x, w.z, 42);
        if (
          E.weapons.incoming(
            w.x + Math.sin(w.yaw) * 0.75,
            y,
            w.z + Math.cos(w.yaw) * 0.75,
            q.x,
            q.y + 1.2,
            q.z,
            Math.random() < aimChance(d, q.v || 0) * 0.75,
          )
        )
          this.hurt(q, WOUND, w.x, w.z);
      } else if (w.reload <= 0) w.aim = AIM;
    }
  }
  // ---------- Where to go ----------
  // The point somebody should walk to: {x, z, y, trail}. trail: the player went there, so their steps show the way. stay: do not move at all.
  goal(p) {
    const E = this.E,
      o = this.of(p),
      B = E.basement,
      pl = E.player,
      i = (
        o.kind === 'follow'
          ? this.following
          : this.up.filter((q) => {
              const r = this.of(q);
              return r.kind === o.kind && r.x === o.x && r.z === o.z;
            })
      ).indexOf(p);
    if (p.tend) return { x: p.tend.x, z: p.tend.z, y: p.tend.y, loose: 1.1 };
    p.back = o.kind === 'follow' && i >= LIFTED;
    if (o.kind === 'follow' && !E.getVehicle()) {
      const g = E.subway.lead(p, i);
      if (g !== undefined) return g;
    }
    if (o.kind === 'follow') {
      const mine = B.level(p),
        his = B.level(pl),
        on = B.riding(pl) && !E.getVehicle(),
        near = Math.hypot(p.x - LIFT.x, p.z - LIFT.z);
      if (p.back && mine !== his) return null;
      if (!p.back && near < 45 && (on || mine !== his)) {
        const [x, z] = BOARD[i];
        if (B.riding(p) || B.at === mine) return { x, z, y: p.y, board: true };
        if (near < 3.4) return null;
        return {
          x: LIFT.x + (mine === 'top' ? 2.4 : 3),
          z: LIFT.z + ((i % 4) - 1.5) * 0.8,
          y: p.y,
          trail: mine === 'top',
        };
      }
      if (E.getVehicle() && p.dist > 9) return { x: pl.x, z: pl.z, y: pl.y, trail: true };
      const [x, z] = slot(i, pl.x, pl.z, this.head);
      if (
        p.dist < 14 &&
        !E.blocked(x, pl.y + 0.05, z, 0.3) &&
        E.clear(pl.x, pl.y + 0.6, pl.z, x, pl.y + 0.6, z) &&
        Math.abs(E.floorAt(x, z, pl.y, pl.y) - pl.y) < 0.5
      )
        return { x, z, y: pl.y, trail: true };
      const c = this.trail[Math.max(0, this.trail.length - 2 - i)];
      return c && Math.abs(c.y - pl.y) < 1.5 && Math.hypot(c.x - pl.x, c.z - pl.z) > 1.1
        ? { ...c, trail: true }
        : p.dist > 3
          ? { x: pl.x, z: pl.z, y: pl.y, trail: true }
          : null;
    }
    if (o.kind === 'hold') {
      const [x, z] = slot(i, o.x, o.z, o.yaw);
      return E.blocked(x, o.y + 0.05, z, 0.3) || !E.clear(o.x, o.y + 0.6, o.z, x, o.y + 0.6, z)
        ? { x: o.x, z: o.z, y: o.y, loose: 1.2 + i * 0.7 }
        : { x, z, y: o.y };
    }
    const q = this.lives(o.who) ? o.who : o,
      a = (i * TAU) / 4 + 0.6,
      r = o.who ? 0 : 1.5,
      far = Math.hypot(q.x - p.x, q.z - p.z);
    if (o.who && far < 14 && p.seen) return null;
    return { x: q.x + Math.cos(a) * r, z: q.z + Math.sin(a) * r, y: q.y || 0, loose: o.who ? 5 : 0.8 };
  }
  // The next point on the way to g: straight if nothing is in between, else in the player's steps, else over the walkable grid.
  way(p, g) {
    const E = this.E,
      open = (x, y, z) =>
        Math.abs(y - p.y) < 2.6 &&
        E.clear(p.x, p.y + 0.5, p.z, x, y + 0.5, z) &&
        E.clear(p.x, p.y + 1.2, p.z, x, y + 1.2, z);
    p.path = null;
    if (g.board || open(g.x, g.y, g.z)) return;
    if (p.around > 0) p.around -= 0.4;
    else if (g.trail && this.trail.length) {
      const T = this.trail,
        last = this.first + T.length - 1,
        at = (n) => T[n - this.first];
      if (p.crumb < this.first || p.crumb > last) {
        let b = 1e9;
        p.crumb = -1;
        T.forEach((c, k) => {
          const d = Math.hypot(c.x - p.x, c.z - p.z) + Math.abs(c.y - p.y) * 3;
          if (d <= b) {
            b = d;
            p.crumb = this.first + k;
          }
        });
        if (b > 25) p.crumb = -1;
      }
      if (p.crumb >= 0) {
        for (let n = Math.min(last, p.crumb + 7); n >= p.crumb; n--) {
          const c = at(n);
          if (open(c.x, c.y, c.z)) {
            p.crumb = n;
            p.path = [[c.x, c.z]];
            p.i = 0;
            p.off = 0;
            return;
          }
        }
        p.off = (p.off || 0) + 1;
        const c = at(p.crumb);
        p.path = [[c.x, c.z]];
        p.i = 0;
        if (p.off < 8) return;
        p.crumb = -1;
        p.off = 0;
        p.around = 3;
      }
    }
    // From one block to the next across the street: to the edge of this one, over the road, and in again.
    const ch = E.chunkAt(p.x, p.z);
    if (!ch?.detail || ch.l.estate || ch.l.valley || p.y > 1 || p.y < -0.5) return;
    const R = 20.4,
      fit = (v, c) => Math.max(c - R, Math.min(c + R, v)),
      L = ch.l,
      to = E.chunkAt(g.x, g.z);
    let gx = g.x,
      gz = g.z;
    if (to !== ch) {
      const dx = g.x - L.x,
        dz = g.z - L.z,
        ex = fit(g.x, L.x),
        ez = fit(g.z, L.z),
        out = Math.abs(p.x - L.x) > R - 0.6 || Math.abs(p.z - L.z) > R - 0.6;
      const wide = Math.abs(dx) > Math.abs(dz),
        road = (wide ? (p.x - L.x) * Math.sign(dx) : (p.z - L.z) * Math.sign(dz)) > R + 0.6;
      /* already on the road: on, not back */ if (road || (out && Math.hypot(p.x - ex, p.z - ez) < 1.6)) {
        const X = Math.abs(dx) > Math.abs(dz) ? L.x + Math.sign(dx) * CELL : L.x,
          Z = Math.abs(dx) > Math.abs(dz) ? L.z : L.z + Math.sign(dz) * CELL;
        p.path = [[fit(p.x, X), fit(p.z, Z)]];
        p.i = 0;
        return;
      }
      gx = ex;
      gz = ez;
    }
    if (Math.abs(p.x - L.x) > 21 || Math.abs(p.z - L.z) > 21) {
      p.path = [[fit(p.x, L.x), fit(p.z, L.z)]];
      p.i = 0;
      return;
    }
    // Something on the road beside this block: to the kerb, and then straight on.
    const kerb = to === ch && (Math.abs(gx - L.x) > R || Math.abs(gz - L.z) > R);
    if (kerb) {
      gx = fit(gx, L.x);
      gz = fit(gz, L.z);
    }
    const n = (ch.nav ||= buildNav(ch, null, E.activePart));
    p.path = findPath(n, p.x, p.z, gx, gz);
    p.i = 0;
    if (kerb && p.path) p.path.push([g.x, g.z]);
  }
  // One step towards g, round what is in the way. Returns the distance that was left.
  walk(p, g, dt) {
    const E = this.E,
      all = Math.hypot(g.x - p.x, g.z - p.z);
    if ((p.re -= dt) <= 0) {
      p.re = rnd(0.3, 0.45);
      this.way(p, g);
    }
    let q = [g.x, g.z];
    if (p.path) {
      let n = p.path[p.i];
      while (n && Math.hypot(n[0] - p.x, n[1] - p.z) < 0.4) n = p.path[++p.i];
      if (n) q = n;
      else p.path = null;
    }
    const dx = q[0] - p.x,
      dz = q[1] - p.z,
      d = Math.hypot(dx, dz) || 0.01,
      v = all > 9 ? 8.9 : all > 3.2 ? 7 : all > 1.8 ? 4.6 : 2.1,
      sp = Math.min(v, g.board ? 3.4 : g.slow || 9),
      car = E.life.ownCar(),
      pl = E.player,
      you = !E.getVehicle();
    let ux = dx / d,
      uz = dz / d;
    // Room for one another.
    for (const m of this.up) {
      if (m === p) continue;
      const ax = p.x - m.x,
        az = p.z - m.z,
        r = Math.hypot(ax, az);
      if (r < 0.95 && r > 0.01 && Math.abs(m.y - p.y) < 1) {
        ux += (ax / r) * (0.95 - r) * 1.3;
        uz += (az / r) * (0.95 - r) * 1.3;
      }
    }
    const l = Math.hypot(ux, uz) || 1;
    ux /= l;
    uz /= l;
    const go = (a) => {
      const c = Math.cos(a),
        s = Math.sin(a),
        mx = ux * c - uz * s,
        mz = ux * s + uz * c,
        k = Math.min(sp * dt, d),
        x = p.x + mx * k,
        z = p.z + mz * k;
      if (
        (E.blocked(x, p.y + 0.02, z, 0.28) && !E.blocked(p.x, p.y + 0.02, p.z, 0.28)) ||
        E.blocked(x, p.y + 0.02, z, 0.22)
      )
        return false;
      const hit = E.life.hit(x, z, 0.28, p.y);
      if (hit && !E.life.hit(p.x, p.z, 0.28, p.y)) return false;
      if (car && Math.abs(p.y - (E.getVehicle() || E.getParked()).y) < 1.5) {
        const [u, w] = toCar(car, x, z);
        if (Math.abs(u) < car.W / 2 + 0.3 && Math.abs(w) < car.L / 2 + 0.3) {
          const [u0, w0] = toCar(car, p.x, p.z);
          if (!(Math.abs(u0) < car.W / 2 + 0.3 && Math.abs(w0) < car.L / 2 + 0.3)) return false;
        }
      }
      if (you && Math.abs(pl.y - p.y) < 1.2) {
        const r = Math.hypot(x - pl.x, z - pl.z);
        if (r < 0.75 && r < Math.hypot(p.x - pl.x, p.z - pl.z)) return false;
      }
      const f = E.floorAt(x, z, p.y, p.y);
      if (f < p.y - 1.6 && !g.trail) return false;
      p.x = x;
      p.z = z;
      p.v = k / Math.max(dt, 0.001);
      p.yaw += angle(Math.atan2(mx, mz) - p.yaw) * Math.min(1, dt * 10);
      return true;
    };
    const turn = p.turn || 1;
    p.v = 0;
    for (const a of [0, 0.45, -0.45, 0.95, -0.95, 1.5, -1.5, 2.2, -2.2]) if (go(a * turn)) break;
    // Getting nowhere: try the other way round, and think again.
    p.near = Math.min(p.near ?? all, all);
    p.stuck = all > 1.5 && all > p.near - 0.15 ? p.stuck + dt : 0;
    if (all < p.near - 0.1) p.near = all;
    if (p.stuck > 1.6) {
      p.stuck = 0;
      p.near = all;
      p.turn = -turn;
      p.fails = (p.fails || 0) + 1;
      p.around = p.fails % 2 ? 3 : 0;
      p.crumb = -1;
      p.re = 0;
    }
    return all;
  }
  // Left behind, or on a level they cannot reach: they turn up again just out of the player's sight, on the way the player came.
  rejoin(p, dt) {
    const E = this.E,
      pl = E.player,
      B = E.basement;
    if (this.of(p).kind !== 'follow' || B.riding(p) || B.riding(pl)) {
      p.lost = 0;
      return false;
    }
    // On the train: whoever is in it stays, and whoever missed it got into another car.
    {
      const t = E.subway.inside;
      if (t) {
        if (p.train === t) {
          p.lost = p.fails = 0;
          return false;
        }
        if (Math.abs(t.v) < 1.5) return false;
        E.subway.board(p, this.following.indexOf(p));
        return true;
      }
    }
    if (p.dist < 6) p.fails = 0;
    const far = p.dist > 42 || p.fails > 2,
      high = Math.abs(pl.y - p.y) > 2.2 && !(!p.back && B.level(p) !== B.level(pl) && p.dist < 45);
    p.lost = far || high ? p.lost + dt : Math.max(0, p.lost - dt * 2);
    if (
      p.lost < (far ? 2.5 : 6) ||
      (E.getVehicle() && Math.abs(E.getVehicle().speed) > 2) ||
      (!E.player.grounded && !E.getVehicle())
    )
      return false;
    if (p.dist < 60 && E.life.inView(p) && E.clear(p.x, p.y + 1.2, p.z, pl.x, pl.y + 1.5, pl.z)) return false;
    const free = (x, y, z) =>
        !E.blocked(x, y + 0.03, z, 0.3) &&
        !E.life.hit(x, z, 0.35, y) &&
        !E.life.inView({ x, y, z }) &&
        !this.up.some((q) => q !== p && Math.hypot(q.x - x, q.z - z) < 0.8),
      put = (x, y, z) => {
        Object.assign(p, { x, y, z, vy: 0, lost: 0, stuck: 0, crumb: -1, path: null, re: 0 });
        return true;
      };
    for (let k = this.trail.length - 1; k >= 0; k--) {
      const c = this.trail[k],
        d = Math.hypot(c.x - pl.x, c.z - pl.z);
      if (d < 3 || d > 26 || Math.abs(c.y - pl.y) > 1.4) continue;
      if (free(c.x, c.y, c.z)) return put(c.x, c.y, c.z);
    }
    for (let k = 0; k < 6; k++) {
      const a = pl.yaw + rnd(-1.1, 1.1),
        r = rnd(5, 13),
        x = pl.x + Math.sin(a) * r,
        z = pl.z + Math.cos(a) * r,
        y = E.floorAt(x, z, pl.y, pl.y);
      if (Math.abs(y - pl.y) < 1 && free(x, y, z) && E.clear(pl.x, pl.y + 1.2, pl.z, x, y + 1.2, z))
        return put(x, y, z);
    }
    return false;
  }
  // ---------- One soldier ----------
  step(p, dt) {
    // called by Life.step()
    if (p.state === 'lost') return; // leaders.js
    if (p.state !== 'squad') return this.E.capture.step(p, dt);
    const E = this.E,
      pl = E.player;
    p.calm += dt;
    if (p.calm > (p.cared ? 3 : 7) && p.hp < full(p)) p.hp = Math.min(full(p), p.hp + dt * (p.cared ? 9 : 3));
    p.rocket -= dt;
    const hold = p.aboard;
    p.v = 0;
    p.ch = null;
    if (!p.tend && this.rejoin(p, dt)) return;
    // Where the city is not loaded there is nothing to stand on or walk around.
    const ch = E.chunkAt(p.x, p.z);
    if (p.dist > 75 && !ch?.detail) return;
    if (!hold) {
      const t = p.target,
        fight = t && this.lives(t),
        o = this.of(p).kind,
        d = fight ? Math.hypot(t.x - p.x, t.z - p.z) : 0,
        stand = fight && (o === 'follow' ? p.dist < LEASH && !E.getVehicle() : o === 'attack' ? d < 24 : true),
        gun = E.armed?.();
      let moved = false;
      const aside =
        gun && !E.getVehicle() && Math.abs(p.y - pl.y) < 2 && !E.basement.riding(p) ? stepAside(pl, p) : null;
      if (aside) {
        p.dodge = [aside[0], aside[1], 0.35];
      }
      if (p.dodge && (p.dodge[2] -= dt) > 0) {
        p.re = 1;
        p.path = null;
        const [x, z] = p.dodge;
        this.walk(p, { x: p.x + x * 3, z: p.z + z * 3, y: p.y }, dt);
        moved = p.v > 0.1;
      } else p.dodge = null;
      if (stand && !moved) {
        p.act = 'ready';
        const want = Math.atan2(t.x - p.x, t.z - p.z);
        p.yaw += angle(want - p.yaw) * Math.min(1, dt * 11);
        p.reload -= dt;
        if (p.burst > 0) {
          if ((p.gap -= dt) <= 0) {
            p.gap = GAP;
            p.burst--;
            this.fire(p);
            if (!p.burst) p.reload = rnd(0.8, 1.5);
          }
        } else if (p.reload <= 0 && Math.abs(angle(want - p.yaw)) < 0.2) {
          // Never through a friend: step to the side until the line is free.
          const friend = [...this.up.filter((m) => m !== p), ...(E.getVehicle() ? [] : [pl])].find(
            (m) => Math.abs(m.y - p.y) < 2 && inLine(p, t, m),
          );
          if (friend) {
            const k = (friend.x - p.x) * (t.z - p.z) - (friend.z - p.z) * (t.x - p.x) > 0 ? -1 : 1,
              l = d || 1;
            p.dodge = [((t.z - p.z) / l) * k, (-(t.x - p.x) / l) * k, rnd(0.25, 0.5)];
            p.reload = 0.2;
          } else if (TEAMS[p.team].rocket && this.launch(p, t)) p.reload = 1.6;
          else {
            p.burst = TEAMS[p.team].burst + (Math.random() < 0.3 ? 1 : 0);
            p.gap = 0;
          }
        }
      } else if (!moved) {
        p.burst = 0;
        const g = this.goal(p),
          left = g ? Math.hypot(g.x - p.x, g.z - p.z) : 0,
          end = g?.loose ?? (p.going ? 0.35 : g?.board ? 0.4 : 1.25);
        if (g && left > end) {
          p.going = true;
          this.walk(p, g, dt);
        } else {
          p.going = false;
          p.near = null;
          p.stuck = 0;
        }
        if (p.v < 0.1) {
          p.act = p.tend ? 'kneel' : p.unarmed ? 'idle' : 'rifle';
          const back = [0.5, -0.6, 2.5, -2.4][p.no % 4],
            base = E.basement.riding(p)
              ? Math.atan2(pl.x - p.x, pl.z - p.z)
              : (this.of(p).yaw ?? this.head) + Math.PI + back;
          if (!p.going) p.yaw += angle(base - p.yaw) * Math.min(1, dt * 3);
        }
      }
    } else p.act = 'rifle';
    tread(p, dt);
    if (!hold) {
      const f = E.floorAt(p.x, p.z, p.y, p.y);
      if (p.y > f + 0.35) {
        p.vy -= 17 * dt;
        p.y = Math.max(f, p.y + p.vy * dt);
        if (p.y === f) p.vy = 0;
      } else {
        p.vy = 0;
        p.y += (f - p.y) * Math.min(1, dt * 14);
      }
    }
  }
  talk(p) {
    if (p.state !== 'squad') return this.E.capture.talk(p);
    const said = this.E.reign.talk(p);
    if (said) {
      this.E.sound('radio');
      return said;
    }
    this.E.sound('radio');
    return {
      name: p.name,
      what: p.role,
      line: pick(p.leader ? VOICE[TEAMS[p.team].id]?.follow || TALK.leader : TALK.trooper),
    };
  }
  // ---------- Frame ----------
  track() {
    const E = this.E,
      pl = E.player;
    if (E.subway.inside) {
      this.first += this.trail.length + 1;
      this.trail = [];
      return;
    }
    /* no footprints on a moving train */ const T = this.trail,
      c = T.at(-1),
      d = c ? Math.hypot(c.x - pl.x, c.z - pl.z, (c.y - pl.y) * 1.5) : 9;
    if (!pl.grounded && !E.getVehicle()) return;
    if ((d > 14 && !E.getVehicle()) || d > 40) {
      this.trail = [{ x: pl.x, y: pl.y, z: pl.z }];
      this.first += T.length + 1;
      return;
    }
    if (d < CRUMB) return;
    if (c) {
      const a = Math.atan2(-(pl.x - c.x), -(pl.z - c.z));
      this.head += angle(a - this.head) * 0.45;
    }
    T.push({ x: pl.x, y: pl.y, z: pl.z });
    if (T.length > TRAIL) {
      T.shift();
      this.first++;
    }
  }
  update(dt) {
    const E = this.E;
    this.hush = Math.max(0, (this.hush || 0) - dt);
    this.loudT -= dt;
    if (this.queue?.length && !E.life.crowd.waiting)
      for (const o of this.queue.slice())
        if ((o.at -= dt) <= 0) {
          this.queue.splice(this.queue.indexOf(o), 1);
          const [x, z] = MARKS[o.i % 8],
            y = CHAMBER.floor + 0.15;
          E.basement.column(x, y, z, () => {
            this.make(o.i, x, y, z, o.hp, o.q);
            if (--this.due === 0) {
              this.render();
              setTimeout(() => this.say(this.line), 900);
            }
          });
        }
    if (!this.members.length) {
      if (this.shown) this.render();
      this.ring.visible = false;
      return;
    }
    this.track();
    this.quiet += dt;
    if ((this.scan -= dt) <= 0) {
      this.scan = 0.4;
      this.look();
    }
    this.duel(dt);
    if (this.met && this.quiet > 5) {
      this.met = false;
      this.fought = false;
      if (!this.orders.some((o) => o.kind === 'attack')) this.say('quiet', false);
    }
    this.orders.forEach((o, i) => {
      if (o.kind !== 'attack') return;
      const L = this.up.filter((p) => p.team === i),
        c = L[0];
      if (!c) return;
      if (o.who) {
        if (this.lives(o.who)) {
          o.x = o.who.x;
          o.y = o.who.y || 0;
          o.z = o.who.z;
          o.quiet = 0;
        } else if (!L.some((p) => p.target) && (o.quiet += dt) > 2.5) {
          if (this.E.battle.hunt(o, c)) return;
          this.orders[i] = o.far ? { kind: 'hold', x: c.x, y: c.y, z: c.z, yaw: 0 } : { kind: 'follow' };
          this.say('clear', true, i);
        }
      } else if (Math.hypot(c.x - o.x, c.z - o.z) < 3.5 && !L.some((p) => p.target) && (o.quiet += dt) > 1.2) {
        if (this.E.battle.hunt(o, c)) return;
        this.orders[i] = {
          kind: 'hold',
          x: o.x,
          y: o.y,
          z: o.z,
          yaw: Math.atan2(-(o.x - E.player.x), -(o.z - E.player.z)),
        };
        this.say('there', true, i);
      }
    });
    const at = this.order.kind === 'follow' ? null : this.order;
    this.ring.visible = !!at && !E.getVehicle();
    if (at) {
      const k = 1 + Math.sin(E.life.t * 4) * 0.08,
        r = (at.who ? 0.7 : 0.9) * k;
      this.ring.position.set(at.x, at.y + 0.06, at.z);
      this.ring.scale.set(r, 1, r);
      this.ring.material.color.setHex(at.kind === 'attack' ? 0xff7a4a : 0x4fc0ff);
    }
    if ((this.paint = (this.paint || 0) - dt) <= 0) {
      this.paint = 0.25;
      this.render();
    }
  }
  render() {
    const L = this.members,
      el = $('squad'),
      teams = this.teams;
    this.shown = L.length > 0;
    el.classList.toggle('hidden', !this.shown);
    if (this.sel >= 0 && !teams.includes(this.sel)) this.sel = -1;
    if (!this.shown) return;
    const all = this.sel < 0,
      mine = all ? L : L.filter((p) => p.team === this.sel),
      o = this.order,
      c = this.chief,
      hurt = mine.filter((p) => p.wound).length,
      same = !all || teams.every((i) => this.orders[i].kind === o.kind),
      t = !c
        ? hurt
          ? 'Everybody is wounded'
          : 'Nobody left standing'
        : !same
          ? 'Different orders'
          : o.kind === 'follow'
            ? 'Following you'
            : o.kind === 'hold'
              ? 'Holding position'
              : o.who
                ? 'Attacking'
                : 'Moving up',
      n = mine.filter((p) => p.target && !p.wound).length;
    $('squadName').textContent = all && teams.length > 1 ? 'All squads' : TEAMS[all ? teams[0] : this.sel].leader;
    $('squadOrder').textContent = t + (n ? ' · fighting' : '') + (c && hurt ? ' · ' + hurt + ' wounded' : '');
    const chips = $('squadTeams');
    chips.classList.toggle('hidden', teams.length < 2);
    if (chips.dataset.for !== teams.join()) {
      chips.dataset.for = teams.join();
      chips.replaceChildren(
        ...teams.map((i) => {
          const b = document.createElement('button');
          b.textContent = TEAMS[i].short;
          b.dataset.team = i;
          b.style.setProperty('--c', '#' + TEAMS[i].color.toString(16).padStart(6, '0'));
          b.onclick = () => this.choose(this.sel === i ? -1 : i);
          return b;
        }),
      );
    }
    for (const b of chips.children) b.classList.toggle('active', +b.dataset.team === this.sel);
    const bars = $('squadBars');
    while (bars.children.length < mine.length) {
      const a = document.createElement('i');
      a.append(document.createElement('b'));
      bars.append(a);
    }
    [...bars.children].forEach((a, i) => {
      const p = mine[i],
        w = p?.wound;
      a.className = !p ? 'hidden' : (p.leader ? 'lead ' : '') + (w ? 'hurt' : p.state === 'down' ? 'gone' : '');
      if (!p) return;
      a.firstChild.style.width = (w ? (w.left / BLEED) * 100 : (p.hp / full(p)) * 100) + '%';
      a.firstChild.style.background = w ? '' : '#' + TEAMS[p.team].color.toString(16).padStart(6, '0');
    });
    for (const [id, k] of [
      ['squadFollow', 'follow'],
      ['squadHold', 'hold'],
      ['squadAttack', 'attack'],
    ])
      $(id).classList.toggle('active', same && o.kind === k);
  }
}
