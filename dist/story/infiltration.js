// The disguise: what residents notice, how suspicion moves, wardens, missions and the notebook.
// Rules live in Cover (pure, tested in tests/). Infiltration connects them to the running game through G.
import { CUSTOMS, MISSIONS, missionAt, resume, bookmark } from '../people/culture.js';
import { dollars } from '../player/heist.js';
import { Lessons, ease } from './lessons.js';
import { noticed } from '../player/titan.js';
import { OUTFITS, PAPERS, Disguise, excused, gossip, rumour, DEEDS, REMEMBER } from '../player/disguise.js';
// rate = suspicion per second while a resident watches; hit = one-off when somebody sees it happen
export const OFFENCES = {
  site: { rate: 4, label: 'On a building site' },
  wanted: { rate: 8, label: 'Looks like the sketch' },
  alike: { rate: 2.2, label: 'Looks a little like the sketch' },
  suit: { rate: 1.6, label: 'Rather tall' },
  board: { hit: 30, label: 'Seen climbing in or out of the suit' },
  poster: { hit: 14, label: 'Tearing down a notice' },
  run: { rate: 7, label: 'Running' },
  jump: { hit: 5, label: 'Jumping' },
  climb: { rate: 5, label: 'Climbing a building' },
  bike: { hit: 8, label: 'Taking a bike' },
  cells: { rate: 13, label: 'Among the cells' },
  base: { rate: 8, label: 'In an army base' },
  command: { rate: 14, label: 'In the command building' },
  sabotage: { rate: 24, label: 'Sabotage' },
  pitch: { rate: 17, label: 'On the pitch during a match' },
  army: { rate: 13, label: 'Walking with soldiers' },
  ride: { rate: 3, label: 'Riding on a pickup' },
  breakin: { hit: 30, label: 'Breaking into a truck' },
  tool: { rate: 9, label: 'Carrying a weapon or tool' },
  throw: { hit: 10, label: 'Throwing things' },
  shot: { hit: 32, label: 'Firing a gun' },
  attack: { hit: 55, label: 'Attacking a resident' },
  vault: { rate: 24, label: 'Breaking into the vault' },
  steal: { hit: 50, label: 'Stealing money' },
  destroy: { hit: 45, label: 'Blowing things up' },
  strip: { hit: 25, label: "Taking somebody's clothes" },
  change: { hit: 12, label: 'Changing clothes in public' },
  known: { rate: 1.6, label: 'Recognised' },
  silent: { hit: 8, label: 'Not clapping' },
  records: { rate: 11, label: 'In the records room' },
  home: { rate: 5, label: 'In a private home' },
  closed: { rate: 7, label: 'Inside after closing' },
  close: { rate: 7, label: 'Standing too close' },
  search: { rate: 15, label: 'Searching' },
  wrong: { hit: 22, label: 'Wrong answer' },
  dodge: { hit: 9, label: 'Walked away mid-question' },
  crash: { hit: 10, label: 'Reckless driving' },
  runover: { hit: 60, label: 'Running somebody over' },
};
export const LEVELS = [
  [0, 'Blending in'],
  [25, 'Noticed'],
  [55, 'Suspected'],
  [82, 'Nearly exposed'],
];
export class Cover {
  constructor(v = 0) {
    this.value = v;
    this.exposed = false;
    this.hidden = 0;
    this.need = 8;
    this.gentle = 1;
    this.calm = 0;
    this.why = '';
  }
  get label() {
    return this.exposed ? 'Exposed! Get out of sight' : LEVELS.findLast((l) => this.value >= l[0])[1];
  }
  add(n, why = '') {
    if (this.exposed) return;
    this.value = Math.min(100, Math.max(0, this.value + (n > 0 ? n * this.gentle : n)));
    if (n > 0) {
      this.calm = 1.5;
      this.why = why;
    }
    if (this.value >= 100) {
      this.exposed = true;
      this.hidden = 0;
    }
  }
  // Whatever they wear, and however new they are.
  expose(why) {
    this.value = 100;
    this.why = why;
    this.exposed = true;
    this.hidden = 0;
  }
  hit(kind, watchers = 1) {
    if (watchers > 0) this.add(OFFENCES[kind].hit, OFFENCES[kind].label);
  }
  // watchers: how many residents can see the player. Returns 'escaped' on the frame the chase is lost.
  tick(dt, watchers, offences = [], mimic = false) {
    if (this.exposed) {
      this.hidden = watchers ? 0 : this.hidden + dt;
      if (this.hidden < this.need) return null;
      this.exposed = false;
      this.value = 45;
      this.why = '';
      return 'escaped';
    }
    const crowd = Math.min(1.8, 0.7 + watchers * 0.3),
      bad = watchers ? offences : [];
    if (bad.length) {
      let r = 0;
      for (const o of bad) r += OFFENCES[o].rate;
      this.add(r * crowd * dt, OFFENCES[bad[0]].label);
    } else {
      this.calm -= dt;
      if (this.calm <= 0) {
        this.why = '';
        this.value = Math.max(0, this.value - (watchers ? 1.1 : 2.6) * dt);
      }
      if (mimic) this.value = Math.max(0, this.value - 8 * dt);
    }
    return null;
  }
  caught() {
    this.exposed = false;
    this.value = 15;
    this.why = '';
  }
}
export function shuffled(a, r = Math.random) {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
const MAX_HUNTERS = 14; // the most wardens there can be in a chase; how many come, and how soon, is in ease()
const REINFORCE = 11; // seconds; longer than it takes to lose a chase
const GRAB = 0.45; // seconds a warden must hold on, which leaves time for a punch
const KEY = 'human-imposter-story-v1',
  CLOTHES = 'human-imposter-disguise-v1',
  BRIBE = 300,
  LOOK = 45,
  $ = (id) => document.getElementById(id);
const fresh = () => ({
  mode: 'story',
  mission: 0,
  at: '',
  progress: 0,
  learned: [],
  seen: [],
  recent: [],
  passed: 0,
  caught: 0,
  ending: null,
  target: null,
  taught: [],
});
export class Infiltration {
  constructor(G) {
    this.G = G;
    this.cover = new Cover();
    this.s = fresh();
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o)
        for (const k in this.s) if (typeof o[k] === typeof this.s[k] || (o[k] && this.s[k] === null)) this.s[k] = o[k];
      this.s.mission = resume(this.s.mission, this.s.at);
    } catch {}
    let me = null;
    try {
      me = JSON.parse(localStorage.getItem(CLOTHES));
    } catch {}
    this.me = new Disguise(me);
    this.eyes = [];
    this.known = 0;
    this.time = 0;
    this.last = null;
    this.asked = 20;
    this.watch = 0;
    this.clock = 0;
    this.look = null;
    this.gaze = 0;
    this.stare = 0;
    this.question = null;
    this.search = 0;
    this.mimicking = null;
    this.wardens = [];
    this.squad = 0;
    this.walked = 0;
    this.cams = 0;
    this.wave = 0;
    this.lessons = new Lessons(this.s.taught, (l) => {
      const e = $('lesson');
      e.classList.toggle('hidden', !l);
      if (l) e.textContent = l.touch && matchMedia('(pointer:coarse)').matches ? l.touch : l.text;
    });
    this.fade = 0;
    this.panel = 0;
    this.late = 0;
    this.tail = 0;
    this.brief = 0;
  }
  get story() {
    return this.s.mode === 'story';
  }
  // Whoever shoots or robs gets the full answer, from the first minute.
  get ease() {
    return ease(this.wild ? 99 : this.s.mission);
  }
  get mission() {
    return missionAt(this.s.mission);
  }
  // An observation mission counts behaviours not yet used in that mission, so later ones can never run dry.
  unseen(k) {
    return !(this.mission.kind === 'observe' ? this.s.recent : this.s.seen).includes(k);
  }
  save() {
    this.s.at = bookmark(this.s.mission);
    try {
      localStorage.setItem(KEY, JSON.stringify(this.s));
    } catch {}
  }
  saveMe() {
    const { own, worn, papers, envelopes, up } = this.me;
    try {
      localStorage.setItem(CLOTHES, JSON.stringify({ own, worn, papers, envelopes, up }));
    } catch {}
  }
  setMode(m) {
    this.s.mode = m;
    this.save();
    document.body.classList.toggle('story', m === 'story');
    if (m !== 'story') {
      this.endChase();
      this.closeQuestion();
      this.cover.caught();
      this.cover.value = 0;
    } else {
      this.G.land();
      this.showMission();
    }
    this.render();
  }
  restart() {
    const m = this.s.mode;
    this.s = fresh();
    this.lessons.taught = this.s.taught;
    this.s.mode = m;
    this.cover = new Cover();
    this.endChase();
    this.closeQuestion();
    this.save();
    if (this.story) this.showMission();
    this.render();
  }
  // ---------- Missions ----------
  showMission() {
    this.G.speak({ name: 'Mission: ' + this.mission.title, what: '', line: this.mission.brief }, 9);
  }
  need() {
    return this.mission.steps?.length || this.mission.n || 1;
  }
  // The step of an errand the player is at.
  get task() {
    return this.mission.kind === 'errand' ? this.mission.steps[this.s.progress] : null;
  }
  advance(kind, n = 1) {
    if (!this.story || this.mission.kind !== kind) return;
    this.s.progress = Math.min(this.need(), this.s.progress + n);
    if (this.s.progress >= this.need() - 1e-6) this.complete();
    else if (kind !== 'mimic' && kind !== 'ride') this.save();
    this.render();
  }
  complete(extra) {
    const m = this.mission;
    this.s.mission++;
    this.s.progress = 0;
    this.s.recent = [];
    this.s.target = null;
    this.search = 0;
    this.save();
    this.G.sound('good');
    this.G.banner?.('Mission complete', m.title, 'good');
    this.G.speak({ name: m.title, what: 'Complete', line: extra || m.done }, 8);
    this.brief = 9;
    this.render();
  }
  target() {
    // the building the current mission points at; the same one until the mission ends
    const m = this.mission;
    if (m.kind === 'choice') return { x: this.G.home.x, z: this.G.home.z, name: 'Sunbreak Plaza', home: true };
    if (m.kind === 'errand' || m.kind === 'applaud') return this.hall();
    if (m.kind === 'ride') {
      const t = this.G.truck();
      return t && !t.in ? { x: t.x, y: 3.6, z: t.z, name: 'Repair truck' } : null;
    }
    if (m.kind !== 'intel') return null;
    if (!this.s.target || this.s.target.use !== m.use) {
      const t = this.G.nearest(m.use);
      if (!t) return null;
      this.s.target = { use: m.use, ...t };
      this.save();
    }
    return this.s.target;
  }
  // City Hall is the same in every world. Errands lead to a place in it, or to the mayor.
  hall() {
    const h = this.G.hall,
      a = this.task?.at,
      m = a === 'mayor' ? this.G.people().find((p) => p.mayor && p.state !== 'down') : null;
    return {
      x: h.x + (m ? m.x - h.x : Array.isArray(a) ? a[0] : 0),
      y: m ? m.y + 1.3 : 1.9,
      z: h.z + (m ? m.z - h.z : Array.isArray(a) ? a[1] : a ? 12 : -17),
      name: 'City Hall',
      hall: true,
      near: a === 'mayor' ? !!m : !!a && this.G.hall.near(),
    };
  }
  point() {
    if (this.G.phase() !== 'quiet') return null;
    const t = this.target();
    if (!t) return null;
    if (t.hall || this.mission.kind === 'ride') return t;
    if (t.home) return { x: t.x, y: 1.2, z: t.z, name: t.name, near: true };
    const b = this.G.buildingAt(t),
      L = b?.rooms[0]?.spots?.filter((s) => !s.staff && s.ax !== undefined);
    if (L?.length) {
      const s = L[(t.i * 7 + this.s.mission * 5) % L.length];
      return { x: s.ax, y: b.floors[0] + 1.15, z: s.az, name: t.name, near: true };
    }
    return { x: t.x, y: 2, z: t.z, name: t.name, near: !!b };
  }
  // ---------- Clothes ----------
  change() {
    if (!this.story) return;
    const m = this.me;
    if (!m.own.length) {
      this.G.notify('You only have your own clothes. Uniforms come off people who lie down, or from a clothing store.');
      return;
    }
    this.perceive();
    const seen = this.watch;
    m.next();
    this.saveMe();
    this.G.sound('note');
    this.G.notify(m.worn ? 'You are wearing: ' + OUTFITS[m.worn].name : 'Your own clothes again');
    if (seen && !this.cover.exposed) this.cover.hit('change', seen);
    this.render();
  }
  // Somebody on the ground in a uniform the player does not have.
  body() {
    let b = null,
      d = 2.1;
    for (const p of this.G.people())
      if (p.state === 'down' && p.dist < d && Math.abs(p.y - this.G.player.y) < 1.2) {
        const k = Object.keys(OUTFITS).find((k) => OUTFITS[k].from.includes(p.role) && !this.me.has(k));
        if (k && !p.stripped) {
          d = p.dist;
          b = { p, k };
        }
      }
    return b;
  }
  // Who the uniform belongs to may ask what the player does here.
  colleague(dt) {
    const k = this.me.as,
      o = OUTFITS[k];
    if (
      (this.asked -= dt) > 0 ||
      !o?.asks.length ||
      this.question ||
      this.cover.exposed ||
      this.G.state().vehicle ||
      this.G.state().suit
    )
      return;
    const p = this.eyes.find((p) => o.asks.includes(p.role) && p.dist < 3.6 && p.fear <= 0 && p.act !== 'sleep');
    if (!p) return;
    this.asked = 60;
    this.ask(p, { ...o.quiz[Math.floor(Math.random() * o.quiz.length)], job: true });
  }
  // ---------- Talking ----------
  talk(p) {
    // returns true when the conversation is handled here; the mayor asks no questions
    if (!this.story || this.G.phase() !== 'quiet' || this.cover.exposed || (p.warden && !p.guard) || p.state === 'down')
      return false;
    if (p.guard) {
      if (this.question) return true;
      if (p.bribed > this.time || this.G.money().cash < BRIBE) return false;
      p.talk = 20;
      this.question = { p, bribe: true, left: 14, options: ['Good day.', 'Slip them ' + dollars(BRIBE) + '.'] };
      this.G.speak(
        {
          name: p.name,
          what: 'On duty',
          line: 'Move along, please. Or do not. I am only looking.',
          choices: this.question.options,
        },
        14,
      );
      this.G.sound('voice');
      return true;
    }
    if (p.mayor) {
      this.advance('talk');
      return false;
    }
    const s = this.s;
    if (this.question) return true;
    if (p.knows && !p.told2 && p.fear <= 0 && p.act !== 'sleep') {
      const same = p.knows.worn === this.me.worn;
      p.told2 = true;
      p.talk = 5;
      this.advance('talk');
      this.G.speak({ name: p.name, what: same ? 'Remembers you' : 'Gossiping', line: rumour(p.knows, same) }, 7);
      this.G.sound('voice');
      if (same) this.cover.add(4, OFFENCES.known.label);
      return true;
    }
    if (p.act === 'sleep' || p.fear > 0) return false;
    const known = s.learned.length,
      wantCheck = this.mission.kind === 'check' ? 0.75 : known > 1 ? 0.3 : 0;
    if (known && Math.random() < wantCheck) {
      const pool = Math.random() < 0.75 ? CUSTOMS.filter((c) => s.learned.includes(c.id)) : CUSTOMS;
      this.ask(p, pool[Math.floor(Math.random() * pool.length)]);
      return true;
    }
    this.advance('talk');
    const left = CUSTOMS.filter((c) => !s.learned.includes(c.id));
    if (left.length && !p.told && Math.random() < (this.mission.kind === 'learn' ? 0.7 : 0.4)) {
      p.told = true;
      const c = left[0];
      s.learned.push(c.id);
      this.save();
      p.talk = 5;
      this.G.speak({ name: p.name, what: this.G.describe(p), line: c.hint }, 7);
      this.G.sound('voice');
      this.G.notify('Custom learned · J opens your notebook');
      return true;
    }
    return false;
  }
  ask(p, c) {
    p.talk = 30;
    this.question = { p, c, left: 16, options: [...shuffled(c.options), ...(this.me.papers ? [PAPERS] : [])] };
    this.G.speak(
      {
        name: p.name,
        what: c.job
          ? p.role + ' · wants to know who you are'
          : this.s.learned.includes(c.id)
            ? 'Testing you · it is in your notes'
            : 'Testing you',
        line: c.ask,
        choices: this.question.options,
      },
      16,
    );
    this.G.sound('voice');
  }
  choose(i) {
    const q = this.question;
    if (!q || !q.options[i]) return false;
    const text = q.options[i];
    this.question = null;
    if (q.run) {
      q.run(i);
      return true;
    }
    if (q.mole) {
      if (i === 1) this.G.speak(this.G.accuse(q.p), 5);
      else this.G.hideSpeech();
      return true;
    }
    if (q.final) {
      const ch = this.mission.choices.find((c) => c.text === text);
      this.s.ending = ch.id;
      this.complete(ch.end);
      return true;
    }
    if (q.bribe) {
      const n = q.options.indexOf(text);
      q.p.talk = 2.5;
      if (n === 1 && this.G.pay(BRIBE)) {
        q.p.bribed = this.time + LOOK * 2;
        this.G.speak(
          {
            name: q.p.name,
            what: 'Looking the other way',
            line: 'What a lovely wall. I shall look at it for a while.',
          },
          4,
        );
        this.G.sound('good');
      } else this.G.hideSpeech();
      return true;
    }
    const shown = text === PAPERS && this.me.papers > 0;
    if (shown) {
      this.me.papers--;
      this.saveMe();
    }
    q.p.talk = 2.5;
    const ok = shown || text === q.c.options[0];
    if (ok) {
      this.s.passed++;
      this.cover.add(-14);
      this.G.speak(
        {
          name: q.p.name,
          what: 'Satisfied',
          line: shown
            ? 'Oh, papers! With a stamp! I have never seen a real one.'
            : 'Of course. Of course! Silly to ask.',
        },
        4,
      );
      this.G.sound('good');
      this.G.town?.liked(q.p, 'check');
      this.save();
      this.advance('check');
    } else {
      if (q.c.job) {
        this.me.blown = 90;
        this.G.notify('Nobody believes your uniform for a while');
      } else if (!this.s.learned.includes(q.c.id)) {
        this.s.learned.push(q.c.id);
        this.save();
      }
      this.G.speak({ name: q.p.name, what: 'Suspicious', line: '...That is not what one says.' }, 5);
      this.G.sound('bad');
      this.G.town?.annoyed(q.p, 'wrong');
      this.cover.hit('wrong');
    }
    this.render();
    return true;
  }
  closeQuestion() {
    if (this.question) {
      if (this.question.p) this.question.p.talk = 0;
      this.question = null;
      this.G.hideSpeech();
    }
  }
  // E pressed: mission objects come before people, cars and lifts
  interact() {
    if (!this.story || this.G.phase() !== 'quiet') return false;
    const u = this.body();
    if (u) {
      this.me.gain(u.k);
      u.p.stripped = true;
      this.saveMe();
      this.G.sound('set');
      this.G.notify(OUTFITS[u.k].name + ' taken · T to put it on');
      this.event('strip', u.p.x, u.p.z);
      return true;
    }
    if (this.late > 0) {
      this.late = 0.01;
      return true;
    }
    const t = this.point();
    if (!t?.near) return false;
    const pl = this.G.player,
      d = Math.hypot(t.x - pl.x, t.z - pl.z);
    if (this.mission.kind === 'choice') {
      if (d > 5 || this.cover.exposed) return false;
      const m = this.mission;
      if (!this.question) {
        this.question = { final: true, left: 1e9, options: m.choices.map((c) => c.text) };
        this.G.speak(
          {
            name: 'The signal',
            what: 'Your transmitter is ready',
            line: 'What should the ships hear?',
            choices: this.question.options,
          },
          1e6,
        );
      }
      return true;
    }
    const k = this.task;
    if (k && !k.search) {
      if (d > 2.4 || Math.abs(t.y - 1.3 - pl.y) > 1.6 || this.cover.exposed) return false;
      if (k.at !== 'mayor' && !this.G.isOpen('cityhall')) {
        this.G.notify('City Hall works from eight to six. Come back then.');
        return true;
      }
      this.did();
      return true;
    }
    if (d > 1.9 || Math.abs(t.y - 1.15 - pl.y) > 1.6) return false;
    if (!this.search) this.search = 0.01;
    return true;
  }
  // One step of an errand is done: somebody says something, and the next one begins.
  did() {
    const k = this.task,
      near = this.G.people()
        .filter((p) => (k.at === 'mayor' ? p.mayor : p.role === k.who && p.dist < 5 && p.state !== 'down'))
        .sort((a, b) => a.dist - b.dist)[0];
    if (near) near.talk = 5;
    this.G.sound(near ? 'voice' : 'note');
    const last = this.s.progress === this.need() - 1,
      say = { name: near?.name || k.who, what: near?.role || '', line: k.line };
    this.G.speak(say, 9);
    if (last) this.late = 9;
    else {
      this.s.progress++;
      this.G.notify('Next: ' + this.task.goal);
      this.save();
    }
    this.render();
  }
  hint() {
    if (!this.story || this.G.phase() !== 'quiet') return null;
    const u = this.body();
    if (u) return 'E · Take the ' + OUTFITS[u.k].name.toLowerCase();
    if (this.late > 0) return null;
    const t = this.point(),
      pl = this.G.player;
    if (!t?.near) return null;
    const d = Math.hypot(t.x - pl.x, t.z - pl.z);
    if (this.mission.kind === 'choice') return d < 5 && !this.question ? 'E · Use the transmitter' : null;
    const k = this.task;
    if (k && !k.search) return d < 2.4 && Math.abs(t.y - 1.3 - pl.y) < 1.6 ? 'E · ' + k.hint : null;
    return d < 1.9 && Math.abs(t.y - 1.15 - pl.y) < 1.6 ? (this.search ? 'Searching…' : 'E · Search here') : null;
  }
  // ---------- Events from the game ----------
  // A gunshot or a crash gives the player away to everybody close enough to hear it. An attack or an explosion only counts
  // against the player if somebody sees them there, so walking away from a burning fuse works.
  event(kind, x, z) {
    if (['shot', 'attack', 'destroy', 'steal', 'breakin'].includes(kind)) this.wild = true;
    // Residents remember by name who did what to whom, also in a chase and in free roam (town.js).
    if (DEEDS[kind] && this.G.phase() === 'quiet') {
      this.perceive();
      // Whoever is in the suit was somebody very large, and nobody in particular.
      const eyes = this.G.state().suit || Math.hypot(this.G.player.x - x, this.G.player.z - z) > 30 ? [] : this.eyes;
      this.G.town?.deed(kind, x, z, eyes, this.me.worn);
      this.G.reported?.(kind, x, z, eyes);
    }
    if (!this.story || this.cover.exposed) return;
    let n;
    if (kind === 'crash' || kind === 'shot' || kind === 'runover')
      n = this.G.people().filter(
        (p) => p.act !== 'sleep' && p.state !== 'down' && Math.hypot(p.x - x, p.z - z) < 22,
      ).length;
    else {
      if (kind !== 'jump') this.perceive();
      n = Math.hypot(this.G.player.x - x, this.G.player.z - z) > 30 ? 0 : this.watch;
    }
    if (n && DEEDS[kind] && !this.G.state().suit) {
      this.perceive();
      for (const p of this.eyes) p.knows = { what: kind, worn: this.me.worn, until: this.time + REMEMBER };
    }
    this.cover.hit(kind, n);
  }
  // ---------- Frame ----------
  update(dt, mimicKey) {
    if (!this.story) return;
    const G = this.G,
      pl = G.player,
      c = this.cover;
    // In the invasion nobody pretends any more, and afterwards nobody has to.
    if (G.phase() !== 'quiet') {
      if (!this.open) {
        this.open = true;
        this.endChase();
        this.closeQuestion();
        this.search = 0;
      }
      if ((this.clock -= dt) <= 0) {
        this.clock = 0.2;
        this.perceive();
      }
      this.time += dt;
      c.exposed = G.phase() === 'war' && !G.protected();
      c.value = c.exposed ? 100 : 0;
      c.why = '';
      c.hidden = 0;
      const q = this.question;
      if (q && ((q.left -= dt) <= 0 || q.p?.dead || q.p?.dist > 6)) this.closeQuestion();
      if ((this.panel -= dt) <= 0) {
        this.panel = 0.1;
        this.render();
      }
      return;
    }
    if (this.open) {
      this.open = false;
      c.caught();
    }
    if ((this.clock -= dt) <= 0) {
      this.clock = 0.2;
      this.perceive();
    }
    let off = [];
    const st = G.state();
    if (st.running && !c.exposed) off.push('run');
    if (st.company) off.push('army');
    if (st.riding) off.push('ride');
    if (st.climbing) off.push('climb');
    if (st.guilty) off.push('vault');
    if (st.tool) off.push('tool');
    const b = st.building;
    if (b) {
      if (b.use === 'house') off.push('home');
      else if (!G.isOpen(b.use) && !b.mine) off.push('closed');
    }
    if (st.private && !this.task?.search) off.push(b?.use === 'prison' ? 'cells' : 'records');
    if (st.camp) off.push(st.camp);
    if (st.crime) off.push(st.crime);
    if (this.stare > 3) off.push('close');
    if (this.known && c.value < 60) off.push('known');
    {
      const w = !st.vehicle && !c.exposed && G.wanted?.(this.eyes);
      if (w) off.push(w);
    }
    if (st.suit) off = noticed(off, c.value);
    this.time += dt;
    if (this.me.blown > 0) this.me.blown -= dt;
    c.gentle = (OUTFITS[this.me.as]?.calm || 1) * this.ease.rate * (this.G.homely?.() ?? 1);
    c.need = Math.min(this.ease.hide, this.me.up.includes('scanner') ? 5 : 8);
    if (this.at0 && !st.vehicle) this.walked += Math.min(1, Math.hypot(pl.x - this.at0[0], pl.z - this.at0[1]));
    this.at0 = [pl.x, pl.z];
    if (
      this.lessons.update(dt, {
        mission: this.mission.id,
        progress: this.s.progress,
        walked: this.walked,
        person: this.G.people().some((p) => !p.warden && p.dist < 9 && p.state !== 'down'),
        watch: this.watch,
        suspicion: c.value,
        exposed: c.exposed,
        ...G.lesson(),
      })
    )
      this.save();
    this.colleague(dt);
    if (this.mission.kind === 'ride') {
      const t = G.truck();
      if (t?.in) this.advance('ride', t.speed * dt);
    }
    // Search
    if (this.search) {
      const t = this.point();
      if (!t || Math.hypot(t.x - pl.x, t.z - pl.z) > 2.3 || c.exposed) this.search = 0;
      else {
        off.push('search');
        this.search += dt;
        if (this.search >= 3.5) {
          this.search = 0;
          this.task ? this.did() : this.complete();
        }
      }
    }
    // Mimic
    this.mimicking = null;
    if (mimicKey && !st.moving && !st.vehicle && !st.suit && !c.exposed) {
      let bd = 4.6;
      for (const p of G.people())
        if (p.state === 'act' && !p.warden && p.act !== 'sleep' && p.dist < bd && Math.abs(p.y - pl.y) < 1.3) {
          bd = p.dist;
          this.mimicking = p;
        }
      if (this.mimicking) this.advance('mimic', dt);
    }
    // Observe: keep a resident near the crosshair
    const L = this.look;
    if (L && !L.dead && L.state !== 'down' && L.dist < 13 && this.facing(L) > 0.985 && !this.question) {
      this.gaze += dt;
      if (this.gaze > 1.8) {
        this.gaze = -1;
        this.noted(G.describe(L));
        this.look = null;
      }
    } else {
      this.gaze = 0;
      this.look = null;
    }
    if (this.question?.p) {
      const q = this.question;
      q.left -= dt;
      if (q.p.dead || q.p.state === 'down') this.closeQuestion();
      else if (q.p.dist > 5) {
        this.closeQuestion();
        if (!q.run) c.hit('dodge');
      } else if (q.left <= 0) {
        this.closeQuestion();
        if (!q.run) c.hit('wrong');
      }
    }
    const was = c.exposed,
      r = c.tick(dt, this.watch, excused(off, this.me.as, st.building?.use, st.gun), !!this.mimicking);
    if ((c.exposed && !was) || (c.exposed && !this.wardens.length && !this.raised)) this.raise();
    if (r === 'escaped') {
      this.endChase(true);
      G.notify('You lost them. Keep a low profile.');
      G.news?.('chase', { how: 'lost' });
    }
    if (c.exposed) this.chase(dt);
    // The last words of an errand stay up for a moment before the mission ends.
    if (this.late > 0 && (this.late -= dt) <= 0) {
      this.late = 0;
      if (this.task) this.complete();
    }
    if (this.brief > 0 && (this.brief -= dt) <= 0) {
      this.brief = 0;
      this.showMission();
    }
    // Customs picked up before this mission count too.
    if (this.mission.kind === 'learn' && !this.brief) {
      this.s.progress = Math.min(this.need(), this.s.learned.length);
      if (this.s.progress >= this.need()) this.complete();
    }
    if ((this.panel -= dt) <= 0) {
      this.panel = 0.1;
      this.render();
    }
  }
  // Something residents do that was not yet recorded, by looking at them or in a photograph.
  noted(k) {
    if (!this.story || !this.unseen(k)) return false;
    if (!this.s.seen.includes(k)) this.s.seen.push(k);
    this.s.recent.push(k);
    this.save();
    this.G.notify('Noted: ' + k);
    this.G.sound('note');
    this.advance('observe');
    return true;
  }
  facing(p) {
    const pl = this.G.player,
      dx = p.x - pl.x,
      dy = p.y + 1.25 - (pl.y + 1.73),
      dz = p.z - pl.z,
      d = Math.hypot(dx, dy, dz) || 1,
      cp = Math.cos(pl.pitch);
    return (-Math.sin(pl.yaw) * cp * dx + Math.sin(pl.pitch) * dy - Math.cos(pl.yaw) * cp * dz) / d;
  }
  // During a chase, wardens see far; residents only give the player away when close.
  perceive() {
    const G = this.G,
      pl = G.player,
      st = G.state(),
      range = (this.cover.exposed ? 26 : st.vehicle ? 0 : 15) * G.sight(),
      near = [];
    let look = null,
      best = 0.985,
      close = false;
    for (const p of G.people()) {
      if (
        p.dead ||
        p.mayor ||
        G.blind?.(p) ||
        (p.bribed > this.time && !this.cover.exposed) ||
        p.state === 'down' ||
        Math.abs(p.y - pl.y) > 2
      )
        continue;
      const dx = pl.x - p.x,
        dz = pl.z - p.z,
        d = Math.hypot(dx, dz);
      if (d < 13 && !p.warden && p.state === 'act') {
        const f = this.facing(p);
        if (f > best && this.unseen(G.describe(p))) {
          best = f;
          look = p;
        }
      }
      if (d > (this.cover.exposed && !p.warden ? 6 : range) || (p.act === 'sleep' && p.state === 'act')) continue;
      if (d < 1.25 && p.talk <= 0 && !p.warden && !p.spot?.crowd) close = true;
      if (d > 2.2 && (!p.warden || p.guard) && (Math.sin(p.yaw) * dx + Math.cos(p.yaw) * dz) / d < 0.25) continue;
      near.push([d, p]);
    }
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    this.eyes = [];
    for (const [, p] of near.slice(0, 9)) {
      if (n >= 4) break;
      if (G.sees(p)) {
        if (G.town?.friend(p)) continue;
        n++;
        this.eyes.push(p);
        if (!p.knows) {
          const d = G.town?.heard(p);
          if (d) p.knows = { what: d.what, worn: d.worn, until: this.time + REMEMBER };
        }
      }
    }
    this.known = this.eyes.filter(
      (p) => G.town?.enemy(p) || (p.knows && p.knows.until > this.time && p.knows.worn === this.me.worn),
    ).length;
    if (n) this.last = { x: pl.x, y: pl.y, z: pl.z };
    gossip(G.people(), this.time, 0.03);
    this.cams = G.cameras();
    this.watch = n + this.cams + G.patrols();
    this.stare = close && n ? this.stare + 0.2 : 0;
    if (look && this.look !== look && G.sees(look)) {
      this.look = look;
      this.gaze = 0;
    } else if (!look) this.look = null;
  }
  // ---------- Wardens ----------
  // Something gave the player away without a witness, such as an alarm. n: how many wardens come.
  expose(why, n = 0) {
    if (!this.story || this.cover.exposed) return;
    this.squad = n;
    this.cover.expose(why);
  }
  raise() {
    this.raised = true;
    this.told = false;
    this.closeQuestion();
    this.search = 0;
    this.G.sound('alarm');
    this.G.banner?.('Exposed', 'Break line of sight and hide', 'bad');
    this.G.scare();
    this.wardens = this.G.spawnWardens(this.squad || this.ease.squad, this.ease.armed ? 1 : 0);
    this.squad = 0;
    this.wave = this.ease.wave;
  }
  // During a chase a warden who hears a fight joins it. Returns whether there is one.
  enlist(p) {
    if (!this.story || !this.raised || !this.cover.exposed || this.G.phase() !== 'quiet') return false;
    if (!this.wardens.includes(p)) {
      this.G.muster(p);
      this.wardens.push(p);
    }
    return true;
  }
  // walk: they give up where they are and walk away, instead of being gone at once.
  endChase(walk = false) {
    this.raised = this.wild = false;
    for (const w of this.wardens) walk ? this.G.dismissWarden(w) : this.G.removeWarden(w);
    this.wardens = [];
  }
  // Taking out every warden buys enough time to slip away before the next ones arrive.
  chase(dt) {
    if ((this.ears = (this.ears ?? 0) - dt) <= 0) {
      this.ears = 0.8;
      this.wardens.push(...this.G.joiners(...(this.ease.armed ? [20, 42] : [12, 20])));
    }
    const had = this.wardens.length,
      felled = this.wardens.some((w) => w.state === 'down');
    this.wardens = this.wardens.filter((w) => !w.dead && w.state !== 'down');
    if (had && !this.wardens.length) {
      this.tail = REINFORCE;
      this.G.notify(
        felled ? 'Wardens down! Hide before more arrive.' : 'You left the wardens behind. Stay out of sight.',
      );
    }
    if (!this.wardens.length) {
      if ((this.tail -= dt) <= 0) {
        this.tail = 4;
        this.wave = this.ease.wave;
        this.wardens = this.G.spawnWardens(Math.min(3, this.ease.squad), this.ease.armed ? 1 : 0);
      }
    } else if ((this.wave -= dt) <= 0) {
      this.wave = this.ease.wave;
      if (this.wardens.length < MAX_HUNTERS) this.wardens.push(...this.G.spawnWardens(2, 1));
    }
    const pl = this.G.player;
    for (const w of this.wardens) {
      if (w.waiting && !this.told) {
        this.told = true;
        this.G.notify('Wardens cannot enter the embassy. Stay out of their sight.');
      }
      w.clutch =
        w.state !== 'ride' &&
        !this.G.protected() &&
        Math.hypot(w.x - pl.x, w.z - pl.z) < 1.25 &&
        Math.abs(w.y - pl.y) < 1.3 &&
        !this.G.state().vehicle &&
        !this.G.state().suit &&
        !this.G.state().hiding
          ? (w.clutch || 0) + dt
          : 0;
      if (w.clutch > GRAB) {
        this.catch();
        break;
      }
    }
  }
  catch() {
    if (this.me.envelopes > 0) {
      this.me.envelopes--;
      this.saveMe();
      this.endChase(true);
      Object.assign(this.cover, { exposed: false, value: 45, why: '' });
      this.G.sound('good');
      this.G.speak(
        { name: 'Warden', what: 'Counting', line: 'This is a very convincing envelope. We have never met.' },
        5,
      );
      return;
    }
    const kept = this.me.caught();
    this.saveMe();
    if (kept) this.G.kept = OUTFITS[kept].name;
    this.endChase();
    this.cover.caught();
    this.s.caught++;
    this.search = 0;
    this.G.found?.();
    this.G.news?.('chase', { how: 'caught' });
    this.save();
    this.G.caught();
    this.render();
  }
  // The player's health ran out. The chase ends there, as it does when they are caught.
  died() {
    this.endChase();
    this.closeQuestion();
    this.cover.caught();
    this.search = 0;
    this.save();
    this.render();
  }
  // ---------- HUD ----------
  render() {
    const c = this.cover,
      m = this.mission,
      s = this.s;
    const F = this.G.front();
    $('coverFill').style.width = (F?.value ?? c.value) + '%';
    $('cover').dataset.level = c.exposed ? 4 : LEVELS.findLastIndex((l) => c.value >= l[0]);
    $('coverLabel').textContent = c.label;
    $('coverWhy').textContent = c.exposed
      ? this.watch
        ? 'They can see you'
        : 'Hidden · ' + Math.max(1, Math.ceil(c.need - c.hidden)) + ' s'
      : this.mimicking
        ? 'Copying: ' + this.G.describe(this.mimicking)
        : c.why ||
          (this.watch > this.cams
            ? this.watch - this.cams + (this.watch - this.cams > 1 ? ' residents see you' : ' resident sees you')
            : this.cams
              ? 'A security camera sees you'
              : 'Nobody is watching');
    $('outfitBtn').classList.toggle('hidden', !this.me.own.length);
    $('outfit').textContent = this.me.worn
      ? OUTFITS[this.me.worn].name + (this.me.blown > 0 ? ' · doubted' : '')
      : 'Your own clothes';
    $('missionTitle').textContent = m.title;
    $('missionGoal').textContent = this.goal();
    const n = this.need();
    $('missionBar').style.width = (this.search ? this.search / 3.5 : s.progress / n) * 100 + '%';
    if (F) {
      $('cover').dataset.level = F.level;
      $('coverLabel').textContent = F.label;
      $('coverWhy').textContent = F.why;
      $('missionTitle').textContent = F.title;
      $('missionGoal').textContent = F.goal;
      $('missionBar').style.width = F.bar * 100 + '%';
    }
  }
  goal() {
    const m = this.mission,
      k = Math.floor(this.s.progress),
      n = m.n;
    switch (m.kind) {
      case 'talk':
        return `Talk to residents · ${k}/${n}`;
      case 'observe':
        return `Record different behaviours · ${k}/${n}`;
      case 'learn':
        return `Learn customs by talking · ${k}/${n}`;
      case 'mimic':
        return `Hold Q or Mimic near a busy resident · ${k}/${n} s`;
      case 'check':
        return `Answer checks correctly · ${k}/${n}`;
      case 'errand':
        return this.task.goal;
      case 'ride': {
        const t = this.G.truck();
        return t?.in
          ? `Stay hidden in the truck · ${k}/${n} m`
          : t
            ? 'Force the back doors of the repair truck'
            : 'Damage something and wait for the repair crew';
      }
      case 'applaud':
        return `Clap in the crowd at City Hall · ${k}/${n}`;
      case 'choice':
        return 'Go to Sunbreak Plaza and use the transmitter';
      default:
        return 'Search ' + (this.target()?.name || 'the building');
    }
  }
  notebook() {
    const s = this.s,
      el = (t, x, c) => {
        const e = document.createElement(t);
        e.textContent = x;
        if (c) e.className = c;
        return e;
      },
      J = $('journalBody');
    J.replaceChildren();
    J.append(
      el('h3', 'Current mission'),
      el('p', this.mission.title + '. ' + this.mission.brief),
      ...(this.G.favour?.() ? [el('h3', 'A favour'), el('p', this.G.favour())] : []),
      ...(this.G.casePage?.(el) || []),
      el('h3', 'Customs ' + s.learned.length + ' / ' + CUSTOMS.length),
    );
    const u = el('ul', '');
    for (const c of CUSTOMS)
      u.append(
        el('li', s.learned.includes(c.id) ? c.note : 'Not learned yet', s.learned.includes(c.id) ? '' : 'unknown'),
      );
    J.append(u);
    {
      const L = this.G.town?.known() || [];
      J.append(
        el('h3', 'People you know ' + (L.length || '')),
        el(
          'p',
          L.length
            ? 'They have a home, a job and a good memory. Friends look the other way for you. Whoever cannot stand you knows you in any clothes.'
            : 'Nobody yet. Talk to somebody twice, some hours apart, and they begin to like you.',
        ),
      );
      if (L.length) {
        const u = el('ul', '');
        for (const p of L) u.append(el('li', p.name + ': ' + p.about + '. ' + p.mood + '. Now ' + p.now + '.'));
        J.append(u);
      }
    }
    J.append(
      el('h3', 'Behaviours recorded ' + s.seen.length),
      el('p', s.seen.join(' · ') || 'Nothing yet. Watch residents from a few steps away.'),
    );
    this.G.photos(J);
    {
      const w = this.G.money(),
        t = this.G.nearest('bank'),
        pl = this.G.player;
      J.append(
        el('h3', 'Money'),
        el(
          'p',
          'On you ' +
            dollars(w.cash) +
            ' · In your safe ' +
            dollars(w.safe) +
            '. Wardens take what you carry if they catch you.',
        ),
      );
      if (t)
        J.append(
          el(
            'p',
            'Nearest bank: ' +
              t.name +
              ', ' +
              Math.round(t.d) +
              ' m ' +
              ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][
                (Math.round(Math.atan2(t.x - pl.x, pl.z - t.z) / (Math.PI / 4)) + 8) % 8
              ] +
              '. Banks are marked $ on the map, weapons stores W.',
          ),
        );
    }
    {
      const m = this.me;
      J.append(
        el('h3', 'Disguises'),
        el(
          'p',
          (m.own.map((k) => OUTFITS[k].name + (k === m.worn ? ' (worn)' : '')).join(' · ') ||
            'Only your own clothes.') +
            (m.papers || m.envelopes
              ? ' In your pocket: ' + m.papers + ' forged papers, ' + m.envelopes + ' thick envelopes.'
              : ''),
        ),
      );
    }
    const done = MISSIONS.slice(0, s.mission).filter((m) => m.kind !== 'choice');
    J.append(el('h3', 'What you have found'));
    const f = el('ul', '');
    for (const m of done) f.append(el('li', m.title + ': ' + m.done));
    if (s.ending) f.append(el('li', 'The signal: ' + MISSIONS.at(-1).choices.find((c) => c.id === s.ending)?.end));
    if (!f.children.length) f.append(el('li', 'Nothing yet.', 'unknown'));
    J.append(f);
    J.append(
      el('h3', 'Your own side'),
      el(
        'p',
        this.G.basement()
          ? 'The beam in the basement of the embassy brings your soldiers, one squad for every leader you have found. The war table there shows who is still missing. They follow Z, X and V, B chooses a squad, and M shows the city from above. Whoever sees them with you knows what you are.'
          : 'The last ambassador wrote: “If it ever comes to that, read something about sunflowers.” There is one odd book in the office of your embassy.',
      ),
    );
    {
      const h = this.G.prisoners();
      if (h.length)
        J.append(
          el(
            'p',
            'In prison: ' +
              h.join(', ') +
              ". The Guest House, five blocks west of the middle of the city, is marked P on the map. Break in, or walk in: a warden's uniform and forged papers open every cell. Or send your squad from the table in the basement.",
          ),
        );
    }
    J.append(el('p', 'Checks passed: ' + s.passed + ' · Times caught: ' + s.caught, 'journal-foot'));
  }
}
