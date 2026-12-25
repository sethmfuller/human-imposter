// Inspectors: they ask whoever saw you, draw what they are told, put it up in the street, and wait where you like to go.
// Pure and tested in tests/: GRAVE, TRAITS, traits(), recall(), likeness(), words(), Case. Detective sends them, through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { SKINS, DYES, HAIR, BEARDS, CLOTHS, TOPS, LEGS, HATS, GLASSES, dressed } from '../player/look.js';
import { isFree } from '../people/nav.js';
import { seconds, EAR } from '../people/talk.js';
const KEY = 'human-imposter-case-v1',
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a, r = Math.random) => a[Math.floor(r() * a.length)],
  hyp = Math.hypot;
// How serious a deed is. Only these are looked into.
export const GRAVE = { shot: 14, attack: 22, strip: 10, steal: 34, vault: 30, destroy: 38, runover: 36, breakin: 16 };
export const OPEN = 15,
  PRINT = 3,
  FULL = 7,
  COLD = 1.1,
  DELAY = 0.25; // heat that opens a case; features for a sketch; features for a good one; heat lost in an hour of the city's clock; hours until somebody comes
export const KNOWN = 0.68,
  LIKE = 0.5,
  TEAR = 5; // so like the sketch that people are sure, or that they look twice; heat lost for each sketch taken down
const named = (T, k) => (T[k]?.[0] || '').toLowerCase(),
  dye = (l) => (['none'].includes(l.hair) ? null : named(DYES, l.dye));
// What people notice about somebody: how much it counts, and how they put it. of: the feature, from a look (look.js).
export const TRAITS = {
  hat: {
    w: 1.3,
    of: (l) => l.hat,
    say: (v) =>
      v === 'none'
        ? 'no hat. I remember the not having of a hat'
        : 'a ' + (HATS[v] ? named(HATS, v) : v === 'peak' ? 'cap with a peak' : 'helmet'),
  },
  glasses: {
    w: 1.1,
    of: (l) => l.glasses,
    say: (v) => (v === 'none' ? 'no glasses. Only the eyes themselves' : named(GLASSES, v)),
  },
  hair: {
    w: 1,
    of: (l) => l.hair,
    say: (v) =>
      v === 'none'
        ? 'no hair at all. It looked aerodynamic'
        : {
            buzz: 'very short hair, like a lawn',
            short: 'short hair',
            side: 'hair with a line in it',
            curls: 'curls',
            bob: 'hair down to the chin',
            long: 'long hair',
            pony: 'hair tied at the back',
            bun: 'hair in a knot',
          }[v],
  },
  dye: { w: 0.8, of: dye, say: (v) => (v ? v + ' hair' : 'hair of no colour') },
  beard: {
    w: 0.9,
    of: (l) => l.beard,
    say: (v) =>
      ({
        none: 'a chin with nothing on it',
        stubble: 'a chin like a brush',
        beard: 'a beard. It moved when they spoke',
      })[v],
  },
  top: {
    w: 0.9,
    of: (l) => l.top,
    say: (v) =>
      ({
        tee: 'a T-shirt',
        hoodie: 'a shirt with a bag for the head',
        shirt: 'a shirt',
        jacket: 'a jacket',
        blazer: 'a coat for meetings',
      })[v],
  },
  colour: { w: 1.1, of: (l) => named(CLOTHS, l.topC), say: (v) => 'something ' + v + ' on top' },
  legs: {
    w: 0.5,
    of: (l) => l.legs,
    say: (v) =>
      ({
        jeans: 'blue working trousers',
        slacks: 'trousers with a fold',
        shorts: 'trousers that had stopped early',
        cargo: 'trousers with luggage',
      })[v],
  },
  skin: {
    w: 0.5,
    of: (l) => named(SKINS, l.skin),
    say: (v) =>
      'a face the colour of ' +
      {
        porcelain: 'a plate',
        fair: 'a biscuit',
        sand: 'sand',
        olive: 'olives',
        bronze: 'a statue',
        brown: 'a good table',
        'dark brown': 'chocolate',
        deep: 'coffee',
      }[v],
  },
};
export const traits = (look) => Object.fromEntries(Object.keys(TRAITS).map((k) => [k, TRAITS[k].of(look)]));
const ALLS = {
  hat: Object.keys(HATS),
  glasses: Object.keys(GLASSES),
  hair: Object.keys(HAIR),
  dye: DYES.map((d) => d[0].toLowerCase()),
  beard: Object.keys(BEARDS),
  top: Object.keys(TOPS),
  colour: CLOTHS.map((c) => c[0].toLowerCase()),
  legs: Object.keys(LEGS),
  skin: SKINS.map((s) => s[0].toLowerCase()),
};
// What one witness remembers: a feature nobody has named yet, the striking ones first. One in eight is wrong. had: what is on the sketch.
export function recall(look, had = {}, r = Math.random, err = 0.125) {
  const t = traits(look),
    L = Object.keys(TRAITS).filter((k) => !(k in had) && t[k] !== null);
  if (!L.length) return null;
  const g = L.map((k) => TRAITS[k].w * (t[k] === 'none' ? 0.45 : 1) * (0.4 + r())),
    k = L[g.indexOf(Math.max(...g))];
  return { k, v: r() < err ? wrong(k, t[k], r) : t[k] };
}
export const wrong = (k, v, r = Math.random) =>
  pick(
    ALLS[k].filter((q) => q !== v),
    r,
  );
// How much somebody looks like the sketch, 0 to 1. Nobody is recognised from two features.
export function likeness(sketch, look) {
  const t = traits(look);
  let a = 0,
    n = 0,
    c = 0;
  for (const k in sketch) {
    if (!TRAITS[k]) continue;
    c++;
    n += TRAITS[k].w;
    if (sketch[k] === t[k]) a += TRAITS[k].w;
  }
  return c < PRINT ? 0 : a / n;
}
export const words = (k, v) => TRAITS[k].say(v);
// One case at a time: what is known, how eager they are, and where the player is often seen.
export class Case {
  constructor(o) {
    this.heat = 0;
    this.sketch = {};
    this.at = null;
    this.next = 0;
    this.eyes = [];
    this.torn = [];
    this.places = [];
    this.asked = 0;
    this.watch = null;
    this.printed = false;
    if (o && typeof o === 'object') {
      const n = (v, d = 0) => (Number.isFinite(v) ? v : d);
      this.heat = clamp(n(o.heat), 0, 100);
      for (const k in o.sketch || {})
        if (TRAITS[k] && ALLS[k].concat('peak', 'helmet').includes(o.sketch[k])) this.sketch[k] = o.sketch[k];
      if (o.at && Number.isFinite(o.at.x) && Number.isFinite(o.at.z) && GRAVE[o.at.kind])
        this.at = { x: o.at.x, z: o.at.z, kind: o.at.kind, look: o.at.look || null };
      this.next = n(o.next);
      this.asked = n(o.asked);
      this.printed = !!o.printed;
      for (const k of ['eyes', 'torn'])
        this[k] = (Array.isArray(o[k]) ? o[k] : []).filter((q) => typeof q === 'string').slice(0, 60);
      this.places = (Array.isArray(o.places) ? o.places : [])
        .filter(
          (p) =>
            p &&
            typeof p.key === 'string' &&
            typeof p.name === 'string' &&
            Number.isFinite(p.x) &&
            Number.isFinite(p.z) &&
            Number.isFinite(p.n),
        )
        .slice(0, 12);
      if (!this.at) this.close();
    }
  }
  get open() {
    return !!this.at && this.heat > 0;
  }
  // Something was seen. n: how many saw it; look: what they looked at. Returns true if this opens a case.
  deed(kind, x, z, now, look, n, ids = []) {
    if (!GRAVE[kind] || !n) return false;
    const was = this.open;
    this.heat = clamp(this.heat + GRAVE[kind] * (0.7 + 0.1 * Math.min(3, n)), 0, 100);
    if (this.heat < OPEN && !was) {
      this.pre = 1;
      return false;
    }
    this.at = { kind, x, z, look };
    this.eyes = [...new Set([...ids, ...this.eyes])].slice(0, 8);
    if (!was || this.next > now + 1) this.next = now + DELAY;
    return !was;
  }
  // A witness, or somebody who claims to be one, has said something. Returns true when there is enough for a sketch.
  hear(k, v) {
    this.sketch[k] = v;
    this.asked++;
    if (!this.printed && Object.keys(this.sketch).length >= PRINT) {
      this.printed = true;
      return true;
    }
    return false;
  }
  // h: hours that have passed. Returns true when they give up.
  cool(h, lawyer = false) {
    if (!this.at) {
      this.heat = Math.max(0, this.heat - COLD * 2 * h);
      return false;
    }
    this.heat -= COLD * (lawyer ? 1.5 : 1) * h;
    if (this.heat > 0) return false;
    this.close();
    return true;
  }
  close() {
    const p = this.places;
    Object.assign(this, { heat: 0, sketch: {}, at: null, eyes: [], torn: [], asked: 0, watch: null, printed: false });
    this.places = p;
  }
  // The player spends time somewhere. h: hours.
  visit(p, h) {
    let q = this.places.find((o) => o.key === p.key);
    if (!q) {
      q = { key: p.key, name: p.name, x: p.x, z: p.z, n: 0 };
      this.places.push(q);
    }
    q.n += h;
    for (const o of this.places) o.n *= 1 - 0.02 * h;
    this.places.sort((a, b) => b.n - a.n);
    this.places.length = Math.min(12, this.places.length);
  }
  // Where it is worth waiting for them.
  haunt() {
    const p = this.places[0];
    return p && p.n > 0.3 ? p : null;
  }
  // Not everybody has looked at the sketch. seed: who; block: where they are.
  studied(seed, block) {
    return this.printed && !this.torn.some((t) => t.startsWith(block + ':')) && (seed * 3.7) % 1 < 0.4;
  }
  pack() {
    const { heat, sketch, at, next, eyes, torn, places, asked, printed } = this;
    return { heat, sketch, at, next, eyes, torn, places, asked, printed };
  }
}
// ---------- What is said ----------
export const LINES = {
  open: [
    'Good day. Did you see somebody do something?',
    'Excuse me. I am looking for a person with a face.',
    'You were here. I have it in writing. What did you see?',
    'Take your time. I have a pencil.',
  ],
  say: [
    'They had {it}.',
    'I remember it well: {it}.',
    'It went very quickly. But there was {it}.',
    '{It}. I would swear to it, if somebody showed me how.',
  ],
  no: [
    'I saw everything. I just cannot say what.',
    'I was looking at my shoes. They are new.',
    'My friend? They would never. Whoever it was.',
  ],
  done: ['Thank you. That is almost a nose.', 'I have drawn it. It looks like somebody.', 'Good. One line more.'],
  wait: [
    'They come here often, I am told. So do I, now.',
    'I have looked at this door for an hour. It is a good door.',
  ],
  you: ['You there. You were nearby. Did you see who did it?'],
};
export const ALL = [Object.values(LINES)];
const cap = (s) => s[0].toUpperCase() + s.slice(1),
  fill = (l, it) => l.replace('{it}', it).replace('{It}', cap(it));
const REACH = 2.4,
  TALK = 1.25,
  BLOCK = 62;
export class Detective {
  constructor(E) {
    this.E = E;
    this.calm = /dev/.test(globalThis.location?.hash || '');
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.case = new Case(o && o.seed === E.seed() ? o.case : null);
    this.job = null;
    this.rest = 0;
    this.slow = 0;
    this.since = null;
    this.near = null;
    this.boards = [];
    this.caught = null;
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ seed: this.E.seed(), case: this.case.pack() }));
    } catch {}
  }
  reset() {
    this.leave();
    this.case = new Case();
    this.shown = '';
    this.save();
    for (const b of this.boards) b.visible = false;
  }
  get look() {
    const E = this.E;
    return dressed(E.wardrobe.look.now, E.cover.me.worn);
  }
  get like() {
    return this.case.printed ? likeness(this.case.sketch, this.look) : 0;
  }
  get on() {
    return this.E.cover.story && !this.E.atWar && this.E.war.phase === 'quiet';
  }
  // From Infiltration.event(): who saw what the player did.
  deed(kind, x, z, eyes) {
    const E = this.E;
    if (!E.cover.story || !GRAVE[kind]) return;
    const L = eyes.filter((p) => !p.warden);
    if (
      this.case.deed(
        kind,
        x,
        z,
        E.town.now,
        this.look,
        L.length,
        L.map((p) => p.who?.id)
          .filter((k) => k !== undefined)
          .map(String),
      )
    )
      E.notify('Somebody has reported you. An inspector will ask who saw it');
    for (const p of L) p.saw = E.town.now;
    this.save();
  }
  // Whoever is taken to the embassy by the wardens has been found.
  found() {
    if (!this.case.open) return;
    this.leave();
    this.case.close();
    this.save();
  }
  // ---------- Who recognises the player ----------
  // From Infiltration: what those who can see the player make of them, as a list of offences.
  offence(eyes) {
    const l = this.like;
    if (l < LIKE) return null;
    const sure = eyes.some((p) => p.inspector || p.warden || this.case.studied(p.seed, p.ch?.key));
    return sure ? (l >= KNOWN ? 'wanted' : 'alike') : null;
  }
  // ---------- An inspector ----------
  // Out of sight on a pavement of the block.
  arrive(ch) {
    const E = this.E,
      L = E.life,
      pl = E.player;
    for (let i = 0; i < 40; i++) {
      const s = rnd(-18, 18),
        k = Math.random() < 0.5 ? 19.6 : -19.6,
        w = Math.random() < 0.5,
        x = ch.l.x + (w ? s : k),
        z = ch.l.z + (w ? k : s),
        d = hyp(x - pl.x, z - pl.z);
      if (
        d < 11 ||
        (L.inView({ x, y: 0.16, z, scale: 1 }) && E.clear(x, 1.4, z, pl.x, pl.y + 1.6, pl.z)) ||
        !isFree(L.navOf({ ch, room: null }), x, z) ||
        E.blocked(x, 0.18, z, 0.3)
      )
        continue;
      const p = L.person({ role: 'Inspector', staff: true, six: 0 });
      Object.assign(p, {
        role: 'Inspector',
        inspector: true,
        extra: 'sunhat',
        x,
        z,
        y: 0.16,
        ch,
        room: null,
        state: 'think',
        act: 'idle',
        dist: d,
        scene: this,
        caper: true,
        speed: 1.5,
        bag: null,
      });
      return p;
    }
    return null;
  }
  // The next one to ask: who saw it, else whoever has heard of it, else anybody.
  witness(ch, p) {
    const E = this.E,
      L = E.life.people.filter(
        (q) =>
          q.ch === ch &&
          !q.room &&
          !q.dead &&
          !q.kid &&
          !q.warden &&
          !q.soldier &&
          !q.mayor &&
          !q.asked &&
          !q.scene &&
          !q.chat &&
          !q.bike &&
          !q.game &&
          !q.guide &&
          !q.still &&
          !q.inspector &&
          !(q.fear > 0) &&
          ['walk', 'pause', 'act', 'think'].includes(q.state) &&
          q.act !== 'sleep',
      ),
      v = (q) =>
        ((q.who && this.case.eyes.includes(String(q.who.id))) || q.saw ? 0 : q.knows ? 20 : 60) +
        hyp(q.x - p.x, q.z - p.z);
    return L.sort((a, b) => v(a) - v(b))[0] || null;
  }
  begin(ch, kind = 'ask') {
    if (this.job || !ch?.detail) return null;
    const p = this.arrive(ch);
    if (!p) return null;
    return (this.job = { kind, p, ch, w: null, step: 'seek', t: 0, left: 0, n: 0, i: 0, lines: null });
  }
  // Life.think() asks: the inspector, or whoever is being asked.
  think(p) {
    const j = this.job,
      L = this.E.life;
    if (!j || (p !== j.p && p !== j.w)) {
      Object.assign(p, { scene: null, caper: false, state: 'think' });
      return;
    }
    p.state = 'act';
    p.until = 1e9;
    p.act = 'idle';
    if (p === j.p && j.step === 'go') {
      const w = j.w;
      if (w && hyp(w.x - p.x, w.z - p.z) < 2) this.face(j);
      else if (w && ++j.tries < 4) this.follow(j);
      else this.release(j);
    }
    if (p === j.p && j.step === 'post') {
      p.want = Math.atan2(j.at.x - p.x, j.at.z - p.z) + Math.PI;
      p.act = 'nurse';
    }
  }
  follow(j) {
    const { p, w } = j,
      L = this.E.life,
      d = hyp(w.x - p.x, w.z - p.z) || 1;
    j.step = 'go';
    L.go(p, w.x + ((p.x - w.x) / d) * TALK, w.z + ((p.z - w.z) / d) * TALK, 'think');
  }
  release(j) {
    const w = j.w;
    j.w = null;
    j.lines = null;
    j.step = 'seek';
    j.left = 1.5;
    if (w && w.scene === this) {
      Object.assign(w, { scene: null, caper: false, state: 'think', act: 'idle', asked: true });
      delete w.want;
    }
    if (!j.p.dead) {
      j.p.state = 'act';
      j.p.act = 'nurse';
      j.p.until = 1e9;
      delete j.p.want;
    }
  }
  face(j) {
    const { p, w } = j,
      E = this.E,
      friend = E.town.friend(w),
      had = this.case.sketch,
      sure = w.saw || (w.who && this.case.eyes.includes(String(w.who.id))),
      m =
        !friend && (sure || Math.random() < 0.6) && this.case.at?.look
          ? recall(this.case.at.look, had, Math.random, sure ? 0.1 : 0.3)
          : null;
    j.step = 'talk';
    j.i = -1;
    j.left = 0.5;
    j.tell = m;
    j.lines = [
      [p, pick(LINES.open)],
      [w, m ? fill(pick(LINES.say), words(m.k, m.v)) : friend ? LINES.no[2] : pick(LINES.no.slice(0, 2))],
      [p, m ? pick(LINES.done) : 'I see. I shall draw the shoes.'],
    ];
    for (const q of [p, w]) {
      q.state = 'act';
      q.act = 'idle';
      q.until = 1e9;
      q.path = null;
    }
    p.want = Math.atan2(w.x - p.x, w.z - p.z);
    w.want = p.want + Math.PI;
  }
  say(p, line) {
    const E = this.E,
      s = seconds(line),
      d = hyp(p.x - E.player.x, p.z - E.player.z),
      say = { name: p.name, what: p.inspector ? 'Inspector' : 'Witness', line, p };
    if (d < EAR + 2 && Math.abs(p.y - E.player.y) < 2 && !E.cover.question) E.caption(say, s);
    else if (d < 26) E.voices.line(say);
    return s;
  }
  told(m) {
    if (!m) return;
    const E = this.E;
    if (this.case.hear(m.k, m.v)) {
      E.notify('They have a sketch of you. It hangs in the street, and in your notebook');
      E.sound('bad');
      E.paper.log('sketch', {}, this.case.at.x, this.case.at.z);
    }
    this.save();
  }
  // The inspector walks away, and is gone once nobody looks.
  leave() {
    const j = this.job;
    this.job = null;
    if (!j) return;
    if (j.w) this.release(j);
    const p = j.p;
    if (p.dead) return;
    Object.assign(p, { scene: null, caper: false, act: 'idle', state: 'think', path: null, off: true });
    delete p.want;
    this.gone = p;
  }
  over(ok = true) {
    const E = this.E;
    this.leave();
    this.case.next = E.town.now + (ok ? rnd(2.5, 5) : 0.5);
    this.save();
  }
  run(j, dt) {
    const E = this.E,
      { p } = j,
      c = this.case,
      pl = E.player;
    j.t += dt;
    if (p.dead || p.state === 'down' || p.fear > 0 || p.scene !== this) {
      const w = j.w;
      if (w) this.release(j);
      this.job = null;
      c.next = E.town.now + 3;
      this.save();
      return;
    }
    if (j.w) {
      const w = j.w;
      if (w.dead || w.state === 'down' || w.fear > 0 || (j.step === 'talk' && w.scene !== this)) {
        this.release(j);
        return;
      }
    }
    if (!c.open || hyp(p.x - pl.x, p.z - pl.z) > 150) {
      this.over();
      return;
    }
    if (E.cover.question?.p === p) {
      p.want = Math.atan2(pl.x - p.x, pl.z - p.z);
      return;
    }
    if (j.kind === 'post') {
      if (j.step === 'seek') {
        j.step = 'post';
        E.life.go(p, j.at.sx, j.at.sz, 'think');
      }
      if (j.t > 150) this.over();
      else if ((j.left -= dt) < 0) {
        j.left = rnd(14, 26);
        if (p.dist < 12 && p.state === 'act') this.say(p, pick(LINES.wait));
      }
      return;
    }
    if (j.step === 'talk') {
      if ((j.left -= dt) > 0) return;
      if (j.i === 1 && j.tell) {
        this.told(j.tell);
        j.tell = null;
      }
      if (++j.i >= j.lines.length) {
        j.n++;
        this.release(j);
        if (j.n >= 4 || Object.keys(c.sketch).length >= FULL) this.over();
        return;
      }
      const [q, l] = j.lines[j.i];
      j.left = this.say(q, l) + 0.4;
      q.act = 'chat';
      (q === p ? j.w : p).act = q === p ? 'idle' : 'nurse';
      return;
    }
    if (j.step === 'seek' && (j.left -= dt) <= 0) {
      const w = this.witness(j.ch, p);
      if (!w || j.t > 200) {
        this.over();
        return;
      }
      j.w = w;
      j.tries = 0;
      E.scenes.take(w);
      w.scene = this;
      w.caper = true;
      w.state = 'act';
      w.until = 1e9;
      this.follow(j);
    }
  }
  // ---------- The player ----------
  reach() {
    const j = this.job,
      E = this.E;
    if (!j || E.cover.question || E.cover.cover.exposed || !E.cover.story || E.getVehicle()) return null;
    const p = j.p;
    return p.state !== 'down' &&
      !p.dead &&
      hyp(p.x - E.player.x, p.z - E.player.z) < REACH &&
      Math.abs(p.y - E.player.y) < 1
      ? p
      : null;
  }
  board() {
    const pl = this.E.player;
    return this.case.printed
      ? this.boards.find((b) => b.visible && hyp(b.position.x - pl.x, b.position.z - pl.z) < 1.4 && pl.y < 1.2) || null
      : null;
  }
  hint() {
    return this.reach() ? 'E · Talk to the inspector' : this.board() ? 'E · Tear down the sketch' : null;
  }
  interact() {
    const E = this.E,
      p = this.reach(),
      b = !p && this.board();
    if (b) {
      const id = b.at;
      this.case.torn.push(id);
      this.case.heat = Math.max(0.5, this.case.heat - TEAR);
      b.visible = false;
      E.reachFor({ x: b.position.x, y: 1.5, z: b.position.z, d: 0 }, 0.5);
      E.sound('note');
      E.notify('One less. On this block nobody will remember your face');
      E.cover.event('poster', b.position.x, b.position.z);
      this.slow = 0;
      this.save();
      return true;
    }
    if (!p) return false;
    const j = this.job,
      l = this.like,
      K = Object.keys(TRAITS),
      t = traits(this.look),
      k = pick(K.filter((k) => k !== 'skin' && k !== 'dye' && t[k] !== null)),
      v = wrong(k, t[k]),
      O = [
        '“They had ' + words(k, v).split('.')[0] + '.”',
        '“I saw nothing. I was busy standing.”',
        ...(E.cover.me.envelopes > 0 ? ['Hand over a thick envelope'] : []),
      ];
    if (j.w && j.step !== 'talk') this.release(j);
    p.path = null;
    p.state = 'act';
    p.act = 'idle';
    p.until = 1e9;
    E.cover.question = { p, left: 18, options: O, run: (i) => this.answer(i, p, k, v, l) };
    E.speak(
      {
        name: p.name,
        what: 'Inspector',
        line: l >= LIKE ? 'Hold this next to your face, would you? ... Did you see who did it?' : LINES.you[0],
        choices: O,
      },
      18,
    );
    E.sound('voice');
    return true;
  }
  answer(i, p, k, v, l) {
    const E = this.E,
      C = E.cover,
      say = (line) => E.speak({ name: p.name, what: 'Inspector', line }, 5);
    p.act = 'nurse';
    if (i === 2) {
      C.me.envelopes--;
      C.saveMe();
      say('What a thick envelope. The case is so much thinner now.');
      this.case.heat = 0;
      this.shut(true);
      return;
    }
    if (i === 1) {
      say('Then you are the first who admits it. Thank you.');
      if (l >= KNOWN) C.cover.add(12, 'Looks like the sketch');
      return;
    }
    if (l >= KNOWN) {
      say('Interesting. Because it is you I have drawn. Look: your ears.');
      E.sound('bad');
      C.expose('Recognised by an inspector');
      return;
    }
    this.told({ k, v });
    this.case.heat = Math.max(1, this.case.heat - 6);
    say('Wonderful! That changes the whole head.');
    E.sound('good');
    E.notify('The sketch now shows ' + words(k, v).split('.')[0] + '. Like you: ' + Math.round(this.like * 100) + '%');
  }
  shut(quiet) {
    const E = this.E;
    this.leave();
    this.case.close();
    this.save();
    if (!quiet) {
      E.paper.log('cold', {}, E.player.x, E.player.z);
    }
    E.notify('The case is closed. They have taken down your sketch');
    E.sound('good');
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      c = this.case,
      pl = E.player,
      T = E.town;
    if (this.gone) {
      const p = this.gone;
      if (p.dead) this.gone = null;
      else if ((p.dist > 18 && !E.life.inView(p)) || p.dist > 70) {
        E.life.remove(p);
        this.gone = null;
      }
    }
    if (!this.on) {
      if (this.job) this.leave();
      return;
    }
    const was = this.since ?? T.now,
      h = clamp(T.now - was, 0, 2);
    this.since = T.now;
    if (this.job) this.run(this.job, dt);
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.5;
    // Hours are counted between two looks, twice a second.
    const hours = T.now - (this.last ?? T.now);
    this.last = T.now;
    if (hours > 0 && hours < 12) {
      const b = E.insideBuilding();
      if (b && b.ch && !b.ch.l.estate && b.use !== 'house')
        c.visit({ key: b.ch.key + '/' + b.i, name: b.name, x: b.x, z: b.z }, hours);
      if (c.cool(hours, E.cover.me.up.includes('lawyer'))) this.shut();
    }
    this.place();
    if (!c.open || this.calm || this.job || E.cover.cover.exposed || T.now < c.next) return;
    const ch = E.chunkAt(c.at.x, c.at.z);
    if (!c.printed || Object.keys(c.sketch).length < FULL - 2) {
      if (ch?.detail && hyp(c.at.x - pl.x, c.at.z - pl.z) < BLOCK * 1.5) {
        if (!this.begin(ch)) c.next = T.now + 0.2;
        return;
      }
      // Nobody is there to watch them: it takes them a while, and then they have asked.
      c.next = T.now + 1.5;
      const m = recall(c.at.look || this.look, c.sketch);
      if (m) this.told(m);
      this.save();
      return;
    }
    const q = c.haunt();
    if (!q) {
      c.next = T.now + 2;
      return;
    }
    const at = E.chunkAt(q.x, q.z);
    if (!at?.detail || hyp(q.x - pl.x, q.z - pl.z) > BLOCK * 1.6) return;
    this.post(q, at);
  }
  // In front of a place the player likes.
  post(q, ch) {
    const E = this.E,
      b = ch.buildings.find((b) => ch.key + '/' + b.i === q.key),
      j = b && this.begin(ch, 'post');
    if (!j) {
      this.case.next = E.town.now + 0.5;
      return null;
    }
    const n = E.life.navOf({ ch, room: null }),
      dx = b.x - ch.l.x,
      dz = b.z - ch.l.z,
      s = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
    for (let i = 0; i < 30; i++) {
      const x = s[0] ? ch.l.x + s[0] * 19.4 : b.x + rnd(-6, 6),
        z = s[0] ? b.z + rnd(-6, 6) : ch.l.z + s[1] * 19.4;
      if (isFree(n, x, z) && !E.blocked(x, 0.18, z, 0.3)) {
        j.at = { x: b.x, z: b.z, sx: x, sz: z };
        E.notify('An inspector is asking for you at ' + q.name);
        return j;
      }
    }
    this.over(false);
    return null;
  }
  // ---------- The sketch ----------
  // As drawn by somebody who has only been told. Where nobody said anything there is what everybody has: antennas are understood.
  draw(g, W, H) {
    const s = this.case.sketch,
      X = (x) => W * (0.5 + x),
      Y = (y) => H * y,
      ink = '#2b2925',
      hex = (T, n) => {
        const c = T.find((q) => q[0].toLowerCase() === n);
        return c ? '#' + c[1].toString(16).padStart(6, '0') : null;
      },
      tone = (c, a) => {
        if (!c) return;
        g.globalAlpha = a;
        g.fillStyle = c;
        g.fill();
        g.globalAlpha = 1;
      };
    let q = 7;
    const wob = () => {
      q = (q * 16807) % 2147483647;
      return (q / 2147483647 - 0.5) * W * 0.01;
    };
    const line = (P, w = 1, close) => {
        for (let k = 0; k < 2; k++) {
          g.beginPath();
          P.forEach(([x, y], i) => (i ? g.lineTo(X(x) + wob(), Y(y) + wob()) : g.moveTo(X(x) + wob(), Y(y) + wob())));
          if (close) g.closePath();
          g.strokeStyle = ink;
          g.lineWidth = (w * W) / 150;
          g.lineJoin = g.lineCap = 'round';
          g.globalAlpha = k ? 0.45 : 0.9;
          g.stroke();
          g.globalAlpha = 1;
        }
      },
      arc = (x, y, rx, ry, a = 0, b = Math.PI * 2, n = 26) =>
        Array.from({ length: n + 1 }, (_, i) => [
          x + Math.cos(a + ((b - a) * i) / n) * rx,
          y + Math.sin(a + ((b - a) * i) / n) * ry,
        ]),
      path = (P) => {
        g.beginPath();
        P.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y))));
        g.closePath();
      };
    g.fillStyle = '#efe6d0';
    g.fillRect(0, 0, W, H);
    g.textAlign = 'center';
    g.fillStyle = ink;
    g.font = '900 ' + Math.round(W * 0.105) + 'px Georgia,serif';
    g.fillText('HAVE YOU SEEN', X(0), Y(0.1));
    // Shoulders, neck, head.
    const body = [
      [-0.36, 0.86],
      [-0.32, 0.73],
      [-0.1, 0.675],
      [0.1, 0.675],
      [0.32, 0.73],
      [0.36, 0.86],
    ];
    path(body);
    tone(hex(CLOTHS, s.colour), 0.65);
    line(body, 1.4);
    if (s.top === 'shirt' || s.top === 'blazer' || s.top === 'jacket')
      (line(
        [
          [-0.09, 0.68],
          [0, 0.76],
          [0.09, 0.68],
        ],
        1.3,
      ),
        line(
          [
            [0, 0.76],
            [0, 0.86],
          ],
          1,
        ));
    if (s.top === 'hoodie')
      (line(arc(0, 0.665, 0.17, 0.045, 0, Math.PI), 1.6),
        line([
          [-0.05, 0.71],
          [-0.06, 0.79],
        ]),
        line([
          [0.05, 0.71],
          [0.06, 0.79],
        ]));
    if (s.top === 'tee') line(arc(0, 0.675, 0.09, 0.022, 0, Math.PI), 1.3);
    const head = arc(0, 0.44, 0.165, 0.165);
    path(head);
    tone(hex(SKINS, s.skin), 0.6);
    line(
      [
        [-0.06, 0.6],
        [-0.065, 0.68],
      ],
      1.2,
    );
    line(
      [
        [0.06, 0.6],
        [0.065, 0.68],
      ],
      1.2,
    );
    line(head, 1.6);
    for (const k of [-1, 1]) line(arc(k * 0.172, 0.45, 0.022, 0.035), 1);
    const dyed = hex(DYES, s.dye) || (s.hair && s.hair !== 'none' ? '#6b5a48' : null),
      fuzz = (P) => {
        path(P);
        tone(dyed, 0.8);
        line(P, 1.3, true);
      };
    if (s.hair && s.hair !== 'none') {
      const top = arc(0, 0.42, 0.178, 0.155, Math.PI, Math.PI * 2),
        low =
          { buzz: 0.385, short: 0.37, side: 0.375, curls: 0.385, bob: 0.375, long: 0.375, pony: 0.36, bun: 0.36 }[
            s.hair
          ] || 0.37;
      if (s.hair === 'bob' || s.hair === 'long')
        for (const k of [-1, 1])
          fuzz([
            [k * 0.178, 0.4],
            [k * 0.205, s.hair === 'bob' ? 0.55 : 0.7],
            [k * 0.135, s.hair === 'bob' ? 0.56 : 0.7],
            [k * 0.15, 0.42],
          ]);
      if (s.hair === 'pony') fuzz(arc(0.2, 0.36, 0.035, 0.1));
      if (s.hair === 'bun') fuzz(arc(0, 0.255, 0.055, 0.04));
      fuzz([...top, [0.14, low], [0.03, low - 0.03], [-0.1, low - (s.hair === 'side' ? 0.045 : 0.01)]]);
      if (s.hair === 'curls')
        for (let i = 0; i < 9; i++)
          fuzz(arc(-0.17 + i * 0.0425, 0.345 - Math.sin((i / 8) * Math.PI) * 0.075, 0.032, 0.026));
    }
    if (s.beard === 'beard') fuzz([...arc(0, 0.47, 0.15, 0.15, 0.25, Math.PI - 0.25), [-0.08, 0.51], [0.08, 0.51]]);
    if (s.beard === 'stubble')
      for (let i = 0; i < 34; i++) {
        const a = 0.35 + i * 0.072,
          r = 0.78 + ((i * 37) % 20) / 100;
        line(
          [
            [Math.cos(a) * 0.145 * r, 0.47 + Math.sin(a) * 0.125 * r],
            [Math.cos(a) * 0.145 * r + 0.003, 0.478 + Math.sin(a) * 0.125 * r],
          ],
          0.8,
        );
      }
    for (const k of [-1, 1]) {
      line(arc(k * 0.065, 0.435, 0.03, 0.018), 1.2);
      g.beginPath();
      g.arc(X(k * 0.065), Y(0.436), W * 0.011, 0, 7);
      g.fillStyle = ink;
      g.fill();
      line(
        [
          [k * 0.03, 0.402],
          [k * 0.1, 0.395],
        ],
        1.8,
      );
    }
    line(
      [
        [0.0, 0.45],
        [0.018, 0.49],
        [-0.004, 0.497],
      ],
      1,
    );
    line(
      [
        [-0.045, 0.535],
        [0, 0.54],
        [0.045, 0.533],
      ],
      1.5,
    );
    if (s.glasses && s.glasses !== 'none') {
      for (const k of [-1, 1]) {
        const P =
          s.glasses === 'round'
            ? arc(k * 0.068, 0.436, 0.046, 0.034)
            : [
                [k * 0.022, 0.405],
                [k * 0.115, 0.405],
                [k * 0.11, 0.468],
                [k * 0.03, 0.468],
                [k * 0.022, 0.405],
              ];
        path(P);
        if (s.glasses === 'sun') tone('#17181a', 0.88);
        line(P, 1.8);
      }
      line(
        [
          [-0.022, 0.425],
          [0.022, 0.425],
        ],
        1.6,
      );
    }
    if (s.hat && s.hat !== 'none') {
      const c = '#7d7466';
      if (s.hat === 'sunhat') {
        const b = arc(0, 0.335, 0.3, 0.032);
        path(b);
        tone(c, 0.6);
        line(b, 1.5);
        const d = [...arc(0, 0.33, 0.165, 0.125, Math.PI, Math.PI * 2), [-0.165, 0.33]];
        path(d);
        tone(c, 0.6);
        line(d, 1.5);
      } else {
        const d = [...arc(0, 0.36, 0.18, 0.145, Math.PI, Math.PI * 2), [-0.18, 0.36]];
        path(d);
        tone(c, 0.75);
        line(d, 1.6);
        if (s.hat === 'cap' || s.hat === 'peak') {
          const b = arc(0.02, 0.362, 0.2, 0.026, 0, Math.PI);
          path(b);
          tone('#3a362f', 0.8);
          line(b, 1.5);
        }
        if (s.hat === 'beanie')
          line(
            [
              [-0.18, 0.325],
              [0.18, 0.325],
            ],
            1.4,
          );
      }
    } else {
      for (const k of [-1, 1]) {
        line(
          [
            [k * 0.055, 0.285],
            [k * 0.095, 0.225],
            [k * 0.13, 0.205],
          ],
          1.4,
        );
        line(arc(k * 0.14, 0.2, 0.018, 0.014), 1.5);
      }
    }
    g.fillStyle = ink;
    g.font = '700 ' + Math.round(W * 0.066) + 'px Georgia,serif';
    g.fillText('this person?', X(0), Y(0.915));
    g.font = 'italic ' + Math.round(W * 0.046) + 'px Georgia,serif';
    g.fillText('Antennas assumed.', X(0), Y(0.965));
  }
  // For the notebook.
  page(el) {
    const c = this.case;
    if (!this.on || !c.open) return [];
    const out = [
      el('h3', 'The case'),
      el(
        'p',
        (c.printed
          ? 'They have a sketch. At the moment you look ' +
            Math.round(this.like * 100) +
            '% like it: ' +
            (this.like >= KNOWN
              ? 'whoever has studied it will know you.'
              : this.like >= LIKE
                ? 'people look twice.'
                : 'nobody would think of you.') +
            ' Other hair, a hat or other clothes change that.'
          : 'An inspector is asking who saw you.') +
          (c.haunt() && c.printed ? ' They know that you like ' + c.haunt().name + '.' : '') +
          ' If nothing new happens, they give up in about ' +
          Math.max(1, Math.round(c.heat / COLD)) +
          ' hours.',
      ),
    ];
    if (c.printed) {
      const q = document.createElement('canvas');
      q.width = 300;
      q.height = 412;
      q.className = 'sketch';
      q.setAttribute('role', 'img');
      q.setAttribute(
        'aria-label',
        'The sketch: ' +
          Object.keys(c.sketch)
            .map((k) => words(k, c.sketch[k]).split('.')[0])
            .join(', '),
      );
      this.draw(q.getContext('2d'), 300, 412);
      out.push(q);
    }
    return out;
  }
  // On the lamp posts around the player.
  place() {
    const E = this.E,
      c = this.case,
      pl = E.player,
      near = [];
    if (!c.printed) {
      for (const b of this.boards) b.visible = false;
      return;
    }
    if (!this.boards.length) {
      const v = (this.canvas = document.createElement('canvas'));
      v.width = 256;
      v.height = 352;
      this.tex = new THREE.CanvasTexture(v);
      this.tex.colorSpace = THREE.SRGBColorSpace;
      this.tex.anisotropy = 4;
      const m = new THREE.MeshStandardMaterial({ map: this.tex, roughness: 0.9, side: THREE.DoubleSide }),
        g = new THREE.PlaneGeometry(0.42, 0.58, 6, 1),
        a = g.attributes.position;
      for (let i = 0; i < a.count; i++) a.setZ(i, -a.getX(i) * a.getX(i) * 1.1);
      g.computeVertexNormals();
      this.boards = Array.from({ length: 8 }, () => {
        const o = new THREE.Mesh(g, m);
        o.visible = false;
        o.receiveShadow = true;
        E.scene.add(o);
        return o;
      });
    }
    const key = JSON.stringify(c.sketch);
    if (key !== this.shown) {
      this.shown = key;
      this.draw(this.canvas.getContext('2d'), 256, 352);
      this.tex.needsUpdate = true;
    }
    for (const ch of E.chunks.values()) {
      if (!ch.detail || ch.l.estate || ch.l.valley || hyp(ch.l.x - pl.x, ch.l.z - pl.z) > 90) continue;
      ch.posts ||= ch.parts.filter((p) => p.name === 'Street light');
      ch.posts.forEach((p, i) => {
        const id = ch.key + ':' + i;
        if (p.alive && !c.torn.includes(id)) near.push({ p, id, ch, d: hyp(p.x - pl.x, p.z - pl.z) });
      });
    }
    near.sort((a, b) => a.d - b.d);
    this.boards.forEach((b, i) => {
      const s = near[i];
      b.visible = !!s;
      if (!s) return;
      const dx = s.ch.l.x - s.p.x,
        dz = s.ch.l.z - s.p.z,
        [u, w] = Math.abs(dx) > Math.abs(dz) ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
      b.at = s.id;
      b.position.set(s.p.x + u * 0.095, 1.62, s.p.z + w * 0.095);
      b.rotation.y = Math.atan2(u, w);
    });
  }
}
