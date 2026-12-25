// The state of the invasion: what the player found out and sabotaged, and what that changes in the battle. Pure, tested in tests/; saved apart from the world.
import { TURRETS } from '../buildings/base.js';
// What can be done in the base, in any order. n: how many pieces it takes; war: what it changes, as the war table says it; radio: what a leader says once it is done.
export const PLANS = {
  plans: {
    n: 1,
    title: 'Patrol plans',
    war: 'Every enemy shows on the map',
    none: 'You will not see them coming',
    radio: 'Every patrol, every hour, in crayon. I love these people.',
  },
  tanks: {
    n: 3,
    title: 'Motor pool',
    war: 'No tanks',
    none: 'They have tanks',
    radio: 'Sugar in the tank. They will think it is a custom.',
  },
  codes: {
    n: 1,
    title: 'Radio codes',
    war: 'A third of them march to the wrong place',
    none: 'Their orders arrive',
    radio: 'We can order them about now. One of them asked if it was his birthday.',
  },
  core: {
    n: 1,
    title: 'Shield',
    war: 'The shield cracks when you give the signal, and the beam opens fully',
    none: 'The shield jams the beam: only a few can come at a time',
    radio: 'The core is rigged. It will hold until you say the word.',
  },
  cells: {
    n: 3,
    title: 'Power cells',
    war: 'More troops to beam in',
    none: 'Few troops in reserve',
    radio: 'Another crate of cells. That is four more of us.',
  },
};
export const CROWDED = 8; // soldiers the beam can keep in the city while the shield is up
const RESERVE = 8,
  PER_CELL = 4,
  JAMMED = 0.5; // troopers waiting on the other side; how many more for every crate; how much of that gets through the shield
const KEY = /^(plans|codes|core|key|tanks\d|cells\d)$/;
export class Campaign {
  constructor(o) {
    this.done = [...new Set((Array.isArray(o?.done) ? o.done : []).filter((k) => KEY.test(k)))];
    this.guard = Object.fromEntries(
      Object.entries(o?.guard && typeof o.guard === 'object' ? o.guard : {}).filter(
        ([k, n]) => /^(plaza|prison|motor|command|hall|gate)$/.test(k) && Number.isInteger(n) && n > 0 && n < 9,
      ),
    );
    this.turned = [
      ...new Set((Array.isArray(o?.turned) ? o.turned : []).filter((k) => TURRETS.some((t) => t.id === k))),
    ];
    this.general = !!o?.general;
    this.gloat = !!o?.gloat;
    this.phase = ['quiet', 'war', 'won'].includes(o?.phase) ? o.phase : 'quiet';
    this.taken = (Array.isArray(o?.taken) ? o.taken : []).filter((k) => typeof k === 'string' && k.length < 20);
    this.tries = Number.isInteger(o?.tries) && o.tries > 0 ? o.tries : 0;
    const n = (v, d) => (Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : d);
    this.reserve = Number.isInteger(o?.reserve) ? n(o.reserve, 0) : 0;
    this.rule = o?.rule && typeof o.rule === 'object' ? o.rule : null;
  }
  // guard: troopers left at a place; turned: turrets of the base that fight for the player; general: whether General Vorn is a prisoner; gloat: whether the council still has to boast about its victory.
  pack() {
    return {
      done: this.done,
      phase: this.phase,
      taken: this.taken,
      tries: this.tries,
      guard: this.guard,
      turned: this.turned,
      general: this.general,
      gloat: this.gloat,
      reserve: this.reserve,
      rule: this.rule,
    };
  }
  has(k) {
    return this.done.includes(k);
  }
  mark(k) {
    if (!KEY.test(k) || this.has(k)) return false;
    this.done.push(k);
    return true;
  }
  // How many pieces of a plan are done, and whether all are.
  count(id) {
    return this.done.filter((k) => k === id || (k.startsWith(id) && /^\d$/.test(k.slice(id.length)))).length;
  }
  ready(id) {
    return this.count(id) >= PLANS[id].n;
  }
  get shield() {
    return this.phase === 'quiet' || (this.phase === 'war' && !this.ready('core'));
  }
  // The most soldiers there can be in the city now.
  limit(cap) {
    return this.shield ? Math.min(cap, CROWDED) : cap;
  }
  // Troopers who can still come once the invasion has begun.
  troops() {
    return Math.round((RESERVE + PER_CELL * this.count('cells')) * (this.ready('core') ? 1 : JAMMED));
  }
  tanks() {
    return PLANS.tanks.n - this.count('tanks');
  }
  // How many defend a place that has n of them on paper.
  garrison(n) {
    return Math.max(2, Math.round(n * (this.ready('codes') ? 0.67 : 1)));
  }
  // orderly: the player called a retreat in time, and only the shield has to be brought down again.
  // What is lost with a failed invasion: the shield is back, and so is one of the tanks. What was found out stays known.
  fail(orderly = false) {
    this.phase = 'quiet';
    this.taken = [];
    this.guard = {};
    this.turned = [];
    this.general = false;
    this.tries++;
    this.reserve = 0;
    this.gloat = !orderly;
    this.done = this.done.filter((k) =>
      orderly ? k !== 'core' : k !== 'core' && k !== 'key' && k !== 'tanks0' && !k.startsWith('cells'),
    );
  }
}
