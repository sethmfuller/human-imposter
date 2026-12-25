// After the victory: the aliens stay, and the player governs them from the mayor's office. They remain loyal to the council that is gone, so it has to be done with care.
// Rule and DECREES are pure and tested in tests/. Reign connects them to the running game through E: the desk, risings, and the alien who has joined the squads.
import { PLACES } from './war.js';

import { onGrounds } from '../world/estate.js';

// Every option: [what it says, unrest, money, what happens].
export const DECREES = [
  {
    ask: 'The residents ask to go on queueing. There is nothing at the front of the queue.',
    options: [
      ['Let them queue', -9, 0, 'The queue is delighted, and longer.'],
      ['Sell something at the front', -3, 350, 'It is umbrellas. They buy all of them.'],
      ['Forbid it', 8, 0, 'They form an orderly line to complain.'],
    ],
  },
  {
    ask: 'The old council’s flag still hangs in many windows.',
    options: [
      ['Leave the flags', -7, 0, 'Some of them wave at you. With the flag.'],
      ['Hang ours beside them', -1, 0, 'They ask which one is the towel.'],
      ['Fine every window', 10, 500, 'Curtains are now very popular.'],
    ],
  },
  {
    ask: 'The bakers want to know how human bread is made. Properly, this time.',
    options: [
      ['Teach them', -10, -150, 'For the first time the city smells right.'],
      ['Sell them the recipe', 2, 300, 'They frame it.'],
      ['Say it is a secret', 5, 0, 'They suspected as much.'],
    ],
  },
  {
    ask: 'A crowd has asked for curfew. They have heard that conquered cities have one.',
    options: [
      ['No curfew', -6, 0, 'They are a little disappointed.'],
      ['A curfew at noon, for five minutes', -3, 0, 'Everybody goes home, waves, and comes back.'],
      ['A real one', 9, 0, 'They obey it. That is worse.'],
    ],
  },
  {
    ask: 'The wardens would like their jobs back.',
    options: [
      ['As crossing guards', -8, -100, 'Nobody has ever crossed a street so safely.'],
      ['As gardeners', -4, 0, 'The lawns are now guarded.'],
      ['Never', 7, 0, 'They stand outside your office, in uniform, looking sorry.'],
    ],
  },
  {
    ask: 'The treasury has a room full of buttons they took for coins.',
    options: [
      ['Give everybody a button', -7, 0, 'They feel rich. Perhaps they are.'],
      ['Swap them for money', 4, 600, 'The buttons were worth more than you thought.'],
      ['Close the room', 2, 0, 'Somebody lays flowers at the door.'],
    ],
  },
  {
    ask: 'The mayor asks to give the speech at noon as before.',
    options: [
      ['Yes, with our words', -6, 0, 'The mayor reads them as if they were a menu.'],
      ['Yes, whatever they like', -9, 0, 'It is about soup. They weep.'],
      ['No more speeches', 9, 0, 'At noon they stand there anyway.'],
    ],
  },
  {
    ask: 'Schoolchildren have written to ask what humans were really like.',
    options: [
      ['Write back', -9, 0, 'Forty letters. You mention music, and arguing.'],
      ['Send a soldier to tell them', -4, 0, 'Tiny is asked back every week.'],
      ['Send them a leaflet', 3, 0, 'It becomes a set text.'],
    ],
  },
];
export const STYLES = {
  light: { name: 'A light hand', rest: 26, tax: 120 },
  firm: { name: 'A firm hand', rest: 48, tax: 320 },
}; // rest: where unrest settles by itself; tax: money per decree
const FRESH = 42;
export class Rule {
  constructor(o) {
    const n = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : d);
    this.unrest = n(o?.unrest, FRESH);
    this.style = STYLES[o?.style] ? o.style : 'light';
    this.done = Number.isInteger(o?.done) && o.done > 0 ? o.done : 0;
    this.calmed = !!o?.calmed;
  }
  pack() {
    return { unrest: Math.round(this.unrest * 10) / 10, style: this.style, done: this.done, calmed: this.calmed };
  }
  get label() {
    const u = this.unrest;
    return u < 15 ? 'Peaceful' : u < 35 ? 'Calm' : u < 60 ? 'Grumbling' : u < 80 ? 'Angry' : 'Close to revolt';
  }
  add(n) {
    this.unrest = Math.max(0, Math.min(100, this.unrest + n));
  }
  // Unrest moves slowly to where the way of governing lets it settle.
  tick(dt) {
    const to = STYLES[this.style].rest,
      d = to - this.unrest;
    this.unrest += Math.sign(d) * Math.min(Math.abs(d), dt * 0.035);
  }
  get decree() {
    return DECREES[this.done % DECREES.length];
  }
  // Signs one option. Returns {money, text}. A firm hand hurts more and pays more.
  sign(i) {
    const o = this.decree.options[i];
    if (!o) return null;
    const firm = this.style === 'firm';
    this.add(o[1] > 0 && firm ? o[1] * 1.3 : o[1]);
    this.done++;
    return { money: o[2] + STYLES[this.style].tax, text: o[3] };
  }
  get revolt() {
    return this.unrest >= 99.5;
  }
  // The first time it is really quiet.
  quiet() {
    if (this.calmed || this.unrest >= 12) return false;
    this.calmed = true;
    return true;
  }
}
// How many rise up at once.
export const rebels = (unrest) => Math.max(2, Math.min(7, Math.round(1 + unrest / 14)));

const FREE = [260, 380]; // seconds until they try to free General Vorn
const DESK = { x: 0, z: 12.3 },
  EVERY = 75,
  RISING = [150, 240],
  PATIENCE = 170,
  MOLE = [110, 200],
  SLIP = 170; // seconds between decrees, between risings, until a rising has gone on too long, until an alien joins the squads, and until they do harm
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  $ = (id) => document.getElementById(id);
// What the alien in uniform says, and what the others say. Each of them has more than one line, so it pays to ask again.
export const FALSE = [
  'I too am breathing, sir. In, and then the other one.',
  'My blood is red. I checked it this morning with a chart.',
  'I miss my mother. Both of her.',
  'I look forward to eating a sandwich with my mouth.',
  'Yes. War. It is terrible, and terribly warm.',
];
export const TRUE = [
  'My boots are wet, my back hurts, and somebody ate my chocolate.',
  'Any word from home? I owe my sister money.',
  'I would give my rifle for a proper coffee.',
  'I keep dreaming about traffic jams. I loved them.',
  'They saluted me with a spoon. I saluted back.',
];
export const RULED = [
  [
    'Citizens! It is noon. I have been given a paper by the new people.',
    'It says: "You are free." We have looked for the second page.',
    'You may keep the hats. This was in the paper. I asked twice.',
    'The old council sends its love, from the old council’s house, where it is resting.',
    'The human has asked you to stop clapping when they sneeze.',
    'Thank you. You may be whoever you are, from two until four.',
  ],
  [
    'Good noon! The human governs. I hold the ribbon.',
    'They have explained weekends to me. There were always two of them!',
    'Whoever threw the flowerpot: the human would like to return it.',
    'We are asked to be ourselves. Forms for this are at counter three.',
    'I still believe that the council was very good.',
    'But I will say: the bread has improved.',
  ],
];

export class Reign {
  constructor(E) {
    this.E = E;
    this.rule = new Rule(E.war.rule);
    this.wait = 20;
    this.t = rnd(60, 100);
    this.rising = null;
    this.mole = null;
    this.moleT = rnd(...MOLE);
    this.slow = 0;
    this.free = rnd(...FREE);
  }
  get on() {
    return this.E.war.phase === 'won';
  }
  get riot() {
    return !!this.rising?.L.length || !!this.E.battle.threat?.up;
  }
  start() {
    this.rule = new Rule();
    this.wait = 15;
    this.t = rnd(...RISING);
    this.save();
  }
  save() {
    this.E.war.rule = this.on ? this.rule.pack() : null;
    this.E.saveWar();
  }
  reset() {
    this.rule = new Rule();
    this.rising = null;
    this.mole = null;
    this.wait = 20;
  }
  // ---------- The desk ----------
  near() {
    const p = this.E.player,
      C = this.E.CELL;
    return this.on && Math.hypot(p.x - DESK.x, p.z - C - DESK.z) < 2.5 && Math.abs(p.y - 0.2) < 1;
  }
  hint() {
    return this.near() ? 'E · Govern the city' : null;
  }
  interact() {
    if (!this.near()) return false;
    this.E.showReign(true);
    return true;
  }
  sign(i) {
    const E = this.E;
    if (this.wait > 0) return;
    const r = this.rule.sign(i);
    if (!r) return;
    this.wait = EVERY;
    const w = E.heist.wallet;
    if (r.money > 0) w.earn(r.money);
    else w.settle(-r.money);
    E.heist.saveMoney();
    E.sound('good');
    this.news = r.text + (r.money > 0 ? ' The city pays you $' + r.money + '.' : '');
    this.after();
  }
  set(style) {
    if (STYLES[style]) {
      this.rule.style = style;
      this.save();
    }
  }
  after() {
    this.save();
    if (this.rule.quiet())
      setTimeout(
        () =>
          this.E.caption(
            {
              name: 'The mayor',
              what: 'In a small voice',
              line: 'It is quiet. Nobody has told them to be. I think they like it here.',
            },
            7,
          ),
        1200,
      );
  }
  // ---------- Risings ----------
  rise() {
    const E = this.E,
      det = [...E.chunks.values()].filter((c) => c.detail && !c.l.estate && !c.l.valley);
    if (!det.length || onGrounds(E.player.x, E.player.z, E.CELL) || E.basement.inside()) return false;
    const L = [];
    for (let i = 0, n = rebels(this.rule.unrest) + (E.war.general ? 0 : 2); i < n; i++) {
      const w = E.life.spawnWarden();
      if (w) L.push(Object.assign(w, { name: w.name, role: 'Resistance', warden: true, post: null }));
    }
    if (!L.length) return false;
    this.rising = { L, t: 0 };
    E.sound('alarm');
    E.notify('A rising! ' + L.length + ' of the old wardens are in the street');
    E.caption({ name: L[0].name, what: 'Resistance', line: 'For the council! And for the queue!' }, 5);
    return true;
  }
  riots(dt) {
    const E = this.E,
      r = this.rising;
    r.L = r.L.filter((w) => !w.dead && w.state !== 'down');
    r.t += dt;
    if (!r.L.length) {
      this.rising = null;
      this.t = rnd(...RISING);
      this.rule.add(-9);
      E.sound('good');
      E.notify('The rising is over. The city calms down');
      this.after();
      return;
    }
    if (r.t > PATIENCE) {
      for (const w of r.L) E.life.dismiss(w);
      this.rising = null;
      this.t = rnd(...RISING);
      this.rule.add(14);
      E.sound('bad');
      E.notify('The rising went on too long. Others have begun to join in');
      this.save();
    }
  }
  // They have marched on the prison, where General Vorn is. ok: whether they were stopped (war.js).
  held(ok) {
    const E = this.E;
    this.free = rnd(...FREE) * 1.5;
    if (ok) {
      this.rule.add(-10);
      E.caption(
        {
          name: 'General Vorn',
          what: 'From the cell',
          line: 'Did they bring my megaphone? No? Then I am glad you won.',
        },
        5.5,
      );
    } else {
      E.war.general = false;
      this.rule.add(22);
      E.notify('General Vorn is free, and leads the resistance');
    }
    this.after();
  }
  // ---------- One of them among us ----------
  seekMole(dt) {
    const E = this.E,
      S = E.squad;
    if (this.mole && !S.members.includes(this.mole)) {
      this.mole.mole = false;
      this.mole = null;
      this.moleT = rnd(...MOLE);
    }
    if (!this.mole) {
      if ((this.moleT -= dt) > 0) return;
      const L = S.up.filter((p) => !p.leader);
      if (L.length < 2) {
        this.moleT = 20;
        return;
      }
      this.mole = pick(L);
      this.mole.mole = true;
      this.harm = SLIP;
      E.caption(
        {
          name: S.up.find((p) => p.leader)?.name || 'Radio',
          what: 'Radio',
          line: 'Odd thing. One of the troopers just thanked a letterbox. Talk to them, will you?',
        },
        6.5,
      );
      return;
    }
    if ((this.harm -= dt) <= 0) {
      this.harm = SLIP;
      this.rule.add(9);
      this.t = Math.min(this.t, 12);
      E.sound('bad');
      E.notify('Somebody tells the resistance where your squads are. One of your troopers is not human');
      this.save();
    }
  }
  // The player talks to a trooper: they may be told to their face. Returns what they say, or null.
  talk(p) {
    if (!this.on || !p.soldier || p.leader || p.state !== 'squad') return null;
    const L = p.mole ? FALSE : TRUE;
    p.said = ((p.said ?? Math.floor(Math.random() * 5)) + 1) % L.length;
    this.E.cover.question = { p, mole: true, left: 14, options: ['Carry on.', 'You are one of them!'] };
    p.talk = 5;
    return { name: p.name, what: p.role, line: L[p.said], choices: this.E.cover.question.options };
  }
  accuse(p) {
    const E = this.E,
      S = E.squad;
    if (!p.mole) {
      this.rule.add(4);
      E.sound('bad');
      this.save();
      return { name: p.name, what: 'Hurt', line: 'Me? I was born in Leeds!' };
    }
    this.mole = null;
    p.mole = false;
    this.moleT = rnd(...MOLE) * 1.4;
    const q = { name: p.name, leader: false, team: p.team },
      w = E.life.uniform(E.life.person({ role: 'Warden', staff: true }));
    Object.assign(w, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, ch: E.chunkAt(p.x, p.z), state: 'hunt', speed: 6.4 });
    E.puff(p.x, p.y + 1, p.z, 1.2, 8);
    S.drop(p);
    E.life.dismiss(w);
    this.rule.add(-11);
    E.sound('good');
    E.battle.coming = [...(E.battle.coming || []), q];
    E.notify('You found the imposter! The real ' + q.name + ' was in a cupboard at City Hall');
    this.after();
    S.render();
    return { name: w.name, what: 'Found out', line: 'It was the letterbox, was it not. It is always the letterbox.' };
  }
  // ---------- Frame ----------
  update(dt) {
    if (!this.on) return;
    const E = this.E;
    this.rule.tick(dt);
    const was = this.wait;
    this.wait -= dt;
    if (was > 0 && this.wait <= 0) E.notify('A new matter waits on your desk in City Hall');
    if (E.war.general && !this.rising && !E.battle.threat && (this.free -= dt) <= 0)
      E.battle.threaten('prison', rebels(this.rule.unrest) + 2);
    if (this.rising) this.riots(dt);
    else if (!E.battle.threat && (this.t -= dt) <= 0 && !this.rise()) this.t = 15;
    this.seekMole(dt);
    E.battle.settle(dt);
    if (this.rule.revolt) this.revolt();
    if ((this.slow -= dt) <= 0) {
      this.slow = 5;
      this.save();
    }
  }
  // They take part of the city back, and it has to be won again.
  revolt() {
    const E = this.E,
      c = E.war,
      lost = ['hall', pick(PLACES.filter((p) => p.id !== 'hall')).id];
    if (this.rising) for (const w of this.rising.L) E.life.dismiss(w);
    this.rising = null;
    this.mole = null;
    c.phase = 'war';
    c.taken = PLACES.map((p) => p.id).filter((id) => !lost.includes(id));
    c.reserve = 8;
    c.mark('core');
    for (const k of ['tanks0', 'tanks1', 'tanks2']) c.mark(k);
    c.rule = null;
    c.guard = {};
    c.general = false;
    this.rule = new Rule();
    E.battle.clear();
    E.saveWar();
    E.sound('alarm');
    E.notify('Revolt! They have taken back City Hall and ' + PLACES.find((p) => p.id === lost[1]).name);
  }
}
