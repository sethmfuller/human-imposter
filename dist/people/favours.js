// Favours: residents who have come to like the player ask for help with something in their own life, and so does the paper, in its small advertisements.
// Pure: FAVOURS, able(), offer(), words(), options(). Favours connects them to the running game: asking, the marker, handing over, saving.
import { GOODS } from './trade.js';

// ---------- Rules (pure) ----------
export const HOURS = 14,
  THANKS = { from: 30, to: 14, late: -6, wrong: -8 },
  REST = 70; // hours to do it in; what they think of the player afterwards; seconds before anybody asks again
// What can be asked for. ad: in the paper. ask: in person. {b}: the other person. done: what the last one says.
export const FAVOURS = {
  parcel: {
    name: 'Take a parcel to somebody',
    pay: [25, 45],
    ad: 'seeks a person with free hands. One parcel, one address, no shaking.',
    ask: [
      'This is for {b}. It is wrapped, so I have forgotten what it is. Would you take it to them?',
      'Could you bring {b} this parcel? I would go myself, but then we would have to say goodbye, and we are slow at it.',
    ],
    done: [
      'A parcel! From {a}? It is exactly what I thought it would be: square.',
      'For me? I shall open it when nobody looks. Thank you for having hands.',
    ],
  },
  goods: {
    name: 'Fetch something from a shop',
    pay: [35, 60],
    ad: 'needs {what} and cannot leave. Will pay for the {what}, and for the walk.',
    ask: [
      'I need {what}, and it is my turn to need something. Would you get me some? I pay you back, and more.',
      'Would you bring me {what}? They know me at the shop. I once asked how the door works.',
    ],
    done: [
      '{What}! You found them. I shall use them for what they are for.',
      "Look at that. {What}, just like in other people's homes. Here, for your trouble.",
    ],
  },
  peace: {
    name: 'Make peace between two people',
    pay: [20, 35],
    ad: 'would like to speak to {b} again, through somebody else, to begin with.',
    ask: [
      '{b} and I do not speak. It has gone on for so long that I forget what about. Tell them: “{say}” They will know.',
      'You know {b}, who {why}? I miss being annoyed in person. Tell them this from me: “{say}”',
    ],
    done: [
      'They said THAT? Oh. Oh! Then I shall go over there and be quiet with them.',
      'I have waited so long for that sentence. Tell them the ladder is forgiven.',
    ],
  },
  picture: {
    name: 'Take somebody’s picture',
    pay: [30, 50],
    ad: 'would like a photograph of {b}, for the shelf where photographs go.',
    ask: [
      'One needs pictures of the people one likes, on a shelf. I have the shelf. Would you take one of {b}?',
      'I should like a photograph of {b}. Not posing. They pose like a chair. You have a camera, have you not?',
    ],
    done: [
      'That is {b}! From the side that has the face. It goes on the shelf at once.',
      'Wonderful. {b}, and so flat. Now I can look at them without having to answer.',
    ],
  },
};
export const SAYINGS = [
  'The umbrella was yours all along.',
  'I have kept your chair warm.',
  'You were right about the soup.',
  'I still hum your song.',
  'The hedge looks better your way.',
  'I waved. You did not see it.',
  'Nobody claps like you do.',
  'I never liked that goat.',
];
const pick = (a, r) => a[Math.floor(r() * a.length)],
  SELLS = ['bakery', 'flowers', 'bookshop', 'records', 'grocery', 'clinic', 'clothes'];
// What this person could ask for now. c: {find(id), out(id): 'hurt', 'dead' or null, shops: [{use}] in their quarter}.
export function able(p, c) {
  if (p.kind === 'child') return [];
  const well = (id) => {
      const q = c.find(id);
      return q && q.kind !== 'child' && c.out(id) !== 'dead' ? q : null;
    },
    near = [...p.friends, ...p.kin].map(well).filter(Boolean),
    out = [];
  if (near.length) out.push('parcel');
  if (c.shops.some((s) => SELLS.includes(s.use) && s.use !== p.use)) out.push('goods');
  if (p.foe?.why && well(p.foe.id)) out.push('peace');
  if (near.some((q) => q.kind === 'worker' && !c.out(q.id))) out.push('picture');
  return out;
}
// Draws a favour: {kind, from, to, use, what, say, why, pay, until, step} or null.
export function offer(p, c, now, r = Math.random, kind = pick(able(p, c), r)) {
  if (!kind || !able(p, c).includes(kind)) return null;
  const F = FAVOURS[kind],
    o = {
      kind,
      from: p.id,
      to: null,
      pay: Math.round((F.pay[0] + (F.pay[1] - F.pay[0]) * r()) / 5) * 5,
      until: now + HOURS,
      step: kind === 'goods' ? 'buy' : kind === 'picture' ? 'snap' : 'give',
    },
    near = [...p.friends, ...p.kin].map(c.find).filter((q) => q && q.kind !== 'child' && c.out(q.id) !== 'dead');
  if (kind === 'parcel') o.to = pick(near, r).id;
  if (kind === 'picture')
    o.to = pick(
      near.filter((q) => q.kind === 'worker' && !c.out(q.id)),
      r,
    ).id;
  if (kind === 'peace') {
    o.to = p.foe.id;
    o.why = p.foe.why;
    o.say = pick(SAYINGS, r);
  }
  if (kind === 'goods') {
    const s = pick(
      c.shops.filter((s) => SELLS.includes(s.use) && s.use !== p.use),
      r,
    );
    o.use = s.use;
    o.what = GOODS[s.use].what;
    o.cost = Math.round(6 + r() * 12);
  }
  return o;
}
export const words = (s, o, c) => {
  const n = (id) => c.find(id)?.name || 'somebody';
  return s
    .replace(/\{(\w)\}/g, (_, k) => n(k === 'a' ? o.from : o.to))
    .replace(
      /\{What\}/g,
      (o.what || '').replace(/^./, (x) => x.toUpperCase()),
    )
    .replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '');
};
// Three sentences to choose from, one of which is the right one.
export function options(say, r = Math.random) {
  const L = SAYINGS.filter((s) => s !== say),
    out = [say];
  while (out.length < 3) out.push(L.splice(Math.floor(r() * L.length), 1)[0]);
  for (let i = 2; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------- In the running game ----------
const KEY = 'human-imposter-favours-v1',
  LINES = ['I knew it. You have a helping sort of face.', 'Good. I shall now worry about something else.'],
  NOD = ['Yes, of course.', 'Not today.'];
export class Favours {
  constructor(E) {
    this.E = E;
    this.begin();
    try {
      const o = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (o?.seed === E.seed()) {
        if (o.on && FAVOURS[o.on.kind] && typeof o.on.from === 'string' && Number.isFinite(o.on.until)) this.on = o.on;
        this.done = Number.isInteger(o.done) ? o.done : 0;
        this.asked = o.asked && typeof o.asked === 'object' ? o.asked : {};
        for (const id of Array.isArray(o.peace) ? o.peace : []) if (typeof id === 'string') E.town.census.peace.add(id);
      }
    } catch {}
  }
  begin() {
    this.on = null;
    this.done = 0;
    this.asked = {};
    this.rest = 20;
    this.slow = 0;
    this.spot = null;
  }
  reset() {
    this.begin();
    try {
      localStorage.removeItem(KEY);
    } catch {}
  }
  save() {
    try {
      localStorage.setItem(
        KEY,
        JSON.stringify({
          seed: this.E.seed(),
          on: this.on,
          done: this.done,
          asked: this.asked,
          peace: [...this.E.town.census.peace],
        }),
      );
    } catch {}
  }
  context(p) {
    const T = this.E.town,
      h = p.home || p.work;
    return { find: (id) => T.find(id), out: (id) => T.out(id), shops: T.shopsOf(T.census.of(h.ix, h.iz)) };
  }
  get c() {
    const T = this.E.town;
    return { find: (id) => T.find(id) };
  }
  // ---------- Being asked ----------
  // Called when the player talks to somebody. True when this is what the conversation is about.
  talk(p) {
    const E = this.E,
      T = E.town,
      w = p.who,
      C = E.cover;
    if (
      this.on ||
      this.rest > 0 ||
      !w ||
      w.kind === 'child' ||
      p.fear > 0 ||
      p.act === 'sleep' ||
      p.state === 'down' ||
      p.trapped ||
      p.brigade ||
      p.warden ||
      E.atWar ||
      C.question ||
      (C.story && C.cover.exposed)
    )
      return false;
    const m = T.bonds.mood(w.id),
      day = T.day;
    if (this.asked[w.id] === day) return false;
    const k = m === 'friend' ? 0.85 : m === 'warm' ? 0.55 : m === 'none' && T.bonds.met(w.id) ? 0.15 : 0;
    if (Math.random() >= k) return false;
    return this.ask(p, offer(w, this.context(w), T.now));
  }
  ask(p, o) {
    if (!o) return false;
    const E = this.E,
      w = p.who;
    this.asked[w.id] = E.town.day;
    const ids = Object.keys(this.asked);
    if (ids.length > 60) delete this.asked[ids[0]];
    E.town.met(p);
    p.talk = 18;
    E.cover.question = {
      p,
      left: 18,
      options: NOD,
      run: (i) => {
        p.talk = 3;
        if (i) {
          E.speak({ name: p.name, what: 'A favour', line: 'Then I shall stand here a little longer.' }, 4);
          this.rest = REST;
          return;
        }
        this.take(o);
        E.speak({ name: p.name, what: 'A favour', line: LINES[Math.floor(Math.random() * LINES.length)] }, 4);
      },
    };
    E.speak(
      {
        name: p.name,
        what: 'Asks you for a favour',
        line: words(FAVOURS[o.kind].ask[Math.floor(Math.random() * 2)], o, this.c),
        choices: NOD,
      },
      18,
    );
    E.sound('voice');
    return true;
  }
  take(o) {
    this.on = o;
    this.spot = null;
    this.slow = 0;
    this.save();
    this.E.sound('note');
    this.E.notify(this.task());
  }
  // What to do now, in one line.
  task() {
    const o = this.on;
    if (!o) return '';
    const n = (id) => this.E.town.find(id)?.name || 'somebody';
    return o.step === 'buy'
      ? 'Buy ' + o.what + ' for ' + n(o.from)
      : o.step === 'snap'
        ? 'Photograph ' + n(o.to) + ' (P)'
        : o.kind === 'parcel'
          ? 'Bring the parcel to ' + n(o.to)
          : o.kind === 'peace'
            ? 'Give ' + n(o.to) + ' the message'
            : o.kind === 'picture'
              ? 'Bring the picture to ' + n(o.from)
              : 'Bring the ' + o.what + ' to ' + n(o.from);
  }
  // One small advertisement a day comes from somebody who means it.
  ad() {
    const E = this.E,
      T = E.town;
    if (this.on || E.atWar) return null;
    const Q = T.census.of(Math.round(E.player.x / E.CELL), Math.min(2, Math.round(E.player.z / E.CELL))),
      day = Math.floor((T.now - 6) / 24);
    if (this.answered === day) return null;
    for (let i = 0; i < 30; i++) {
      const p = Q.people[(E.hash(day * 7 + i, i * 13, 911) >>> 0) % Q.people.length];
      if (!p || p.kind === 'child' || T.out(p.id) || T.bonds.mood(p.id) === 'enemy') continue;
      let n = E.hash(day, i, 77) >>> 0;
      const r = () => (n = (Math.imul(n ^ (n >>> 15), 2246822519) + 13) >>> 0) / 4294967296,
        o = offer(p, this.context(p), T.now, r);
      if (!o) continue;
      return {
        text:
          p.name.toUpperCase() +
          (p.role ? ', ' + p.role.toLowerCase() + ',' : '') +
          ' ' +
          words(FAVOURS[o.kind].ad, o, this.c),
        take: () => {
          this.answered = day;
          if (o.say)
            E.speak({ name: p.name, what: 'On the telephone', line: words(FAVOURS.peace.ask[0], o, this.c) }, 8);
          this.take(o);
        },
      };
    }
    return null;
  }
  // ---------- Where to go ----------
  // Where somebody is: themselves if they are about, else the door of the building they are in.
  where(id) {
    const E = this.E,
      T = E.town,
      w = T.find(id);
    if (!w) return null;
    const p = T.live.get(id),
      pl = E.player;
    if (p && !p.dead && p.state !== 'down' && (!p.room || p.room.f === 0 || E.insideBuilding() === p.room.b))
      return { x: p.x, y: p.y + 2, z: p.z, p };
    const at = T.want({ who: w, errand: null })?.at || w.home || w.work;
    if (!at) return null;
    const l = E.layoutAt(at.ix * E.CELL, at.iz * E.CELL),
      b = at.i >= 0 ? l.bs?.find((b) => b.i === at.i) : null;
    if (!b) return { x: l.x, y: 2, z: l.z, wide: 9 };
    const d = E.chunks.get(at.ix + ',' + at.iz)?.buildings?.find((q) => q.i === b.i)?.doors?.[0];
    return { x: d?.x ?? b.x, y: 2.6, z: d?.z ?? b.z + b.d / 2, name: b.name };
  }
  shop() {
    const E = this.E,
      T = E.town,
      o = this.on,
      pl = E.player,
      w = T.find(o.from),
      h = w?.home || w?.work;
    if (!h) return null;
    let best = null,
      d = 1e9;
    for (const s of T.shopsOf(T.census.of(h.ix, h.iz)))
      if (s.use === o.use) {
        const b = E.layoutAt(s.ix * E.CELL, s.iz * E.CELL).bs.find((b) => b.i === s.i),
          q = Math.hypot(b.x - pl.x, b.z - pl.z) + (T.ledger.stock(s) < 1 ? 400 : 0);
        if (q < d) {
          d = q;
          best = { s, b, x: b.x, y: 2.6, z: b.z + b.d / 2 };
        }
      }
    return best;
  }
  goal() {
    const o = this.on;
    return o
      ? o.step === 'buy'
        ? this.shop()
        : this.where(o.step === 'snap' || ['parcel', 'peace'].includes(o.kind) ? o.to : o.from)
      : null;
  }
  point() {
    const o = this.on,
      s = this.spot;
    if (!o || !s) return null;
    const p = s.p,
      n = (id) => this.E.town.find(id)?.first || 'somebody';
    return {
      x: p && !p.dead ? p.x : s.x,
      y: p && !p.dead ? p.y + 2 : s.y,
      z: p && !p.dead ? p.z : s.z,
      name: o.step === 'buy' ? s.b.name : n(o.step === 'snap' || ['parcel', 'peace'].includes(o.kind) ? o.to : o.from),
    };
  }
  // ---------- Doing it ----------
  reach() {
    const o = this.on,
      s = this.spot,
      E = this.E,
      pl = E.player;
    if (!o || !s || E.getVehicle() || o.step === 'snap') return null;
    if (o.step === 'buy') {
      const b = E.insideBuilding();
      if (b?.use !== o.use || !E.town.runs(b) || pl.y > b.base + 1.5) return null;
      const p = E.life.people.find(
        (p) => p.room?.b === b && p.staff && p.state !== 'down' && p.dist < 4.5 && !(p.fear > 0),
      );
      return p ? { b, p } : null;
    }
    const t = E.life.talkTarget();
    if (
      t?.who &&
      t.who === E.town.find(['parcel', 'peace'].includes(o.kind) ? o.to : o.from) &&
      !(t.fear > 0) &&
      t.act !== 'sleep'
    )
      return { p: t };
    return !s.p && !t && Math.abs(pl.y - 0.2) < 1.5 && Math.hypot(s.x - pl.x, s.z - pl.z) < (s.wide || 2.6)
      ? { door: true }
      : null;
  }
  hint() {
    const r = this.reach(),
      o = this.on;
    if (!r) return null;
    return r.b
      ? 'E · Buy ' + o.what + ' · $' + o.cost
      : o.kind === 'peace'
        ? 'E · ' + (r.door ? 'Ring · ' : '') + '“From ' + (this.E.town.find(o.from)?.first || 'a friend') + '...”'
        : 'E · ' +
          (r.door ? 'Ring and hand over the ' : 'Hand over the ') +
          (o.kind === 'parcel' ? 'parcel' : o.kind === 'picture' ? 'picture' : o.what);
  }
  interact() {
    const r = this.reach(),
      o = this.on,
      E = this.E;
    if (!r || E.cover.question) return false;
    if (r.b) return this.buy(r);
    const w = E.town.find(['parcel', 'peace'].includes(o.kind) ? o.to : o.from),
      p = r.p;
    if (p) p.talk = 5;
    if (o.kind !== 'peace') {
      this.finish(w, p);
      return true;
    }
    const L = options(o.say),
      q = {
        p: p || null,
        left: 18,
        options: L,
        run: (i) => {
          if (L[i] === o.say) this.finish(w, p);
          else {
            E.speak(
              {
                name: w.name,
                what: 'Not convinced',
                line: 'That does not sound like them. That sounds like somebody who was not listening.',
              },
              5,
            );
            E.sound('bad');
            E.town.bonds.change(o.from, THANKS.wrong, E.town.now);
            E.town.touched();
            this.end();
          }
        },
      };
    E.cover.question = q;
    E.speak(
      {
        name: w.name,
        what: p ? 'Waiting' : 'At the door',
        line: 'From them? After everything? Well. What do they say?',
        choices: L,
      },
      18,
    );
    E.sound('voice');
    return true;
  }
  buy({ b, p }) {
    const E = this.E,
      T = E.town,
      o = this.on,
      s = T.shop(b);
    if (T.ledger.stock(s) < 1) {
      E.speak(
        {
          name: p.name,
          what: p.role,
          line: 'There is nothing left. The shelf is for sale. Somebody would have to bring us more.',
        },
        5,
      );
      p.talk = 4;
      this.spot = null;
      this.slow = 0;
      return true;
    }
    if (E.heist.wallet.cash < o.cost) {
      E.notify('That is $' + o.cost + '. You do not carry that much.');
      return true;
    }
    E.heist.wallet.spend(o.cost);
    E.heist.saveMoney();
    T.ledger.sale(s, 1);
    T.touched();
    p.talk = 4;
    E.speak({ name: p.name, what: p.role, line: 'One bag. I have put a bag in it, for later.' }, 4);
    E.sound('good');
    o.step = 'give';
    this.spot = null;
    this.slow = 0;
    this.save();
    E.notify(this.task());
    return true;
  }
  // A picture was taken, and these people can be made out in it.
  seen(people) {
    const o = this.on;
    if (o?.step !== 'snap' || !people.some((p) => p.who && p.who.id === o.to)) return;
    o.step = 'give';
    this.spot = null;
    this.slow = 0;
    this.save();
    this.E.notify('That is a good one. ' + this.task());
  }
  finish(w, p) {
    const E = this.E,
      T = E.town,
      o = this.on,
      F = FAVOURS[o.kind],
      pay = o.pay + (o.cost || 0);
    E.speak(
      {
        name: w.name,
        what: p ? 'Delighted' : 'At the door',
        line: words(F.done[Math.floor(Math.random() * 2)], o, this.c),
      },
      6,
    );
    E.sound('good');
    T.bonds.change(o.from, THANKS.from, T.now);
    if (o.to && o.kind !== 'picture') T.bonds.change(o.to, THANKS.to, T.now);
    if (o.kind === 'peace') {
      for (const id of [o.from, o.to]) {
        T.census.peace.add(id);
        const q = T.find(id);
        if (q) q.foe = null;
      }
    }
    T.touched();
    E.heist.wallet.earn(pay);
    E.heist.saveMoney();
    if (E.cover.story && !E.cover.cover.exposed) E.cover.cover.value = Math.max(0, E.cover.cover.value - 15);
    this.done++;
    E.notify('A favour done · $' + pay + ' · ' + (T.find(o.from)?.first || 'They') + ' will remember it');
    this.end();
  }
  end() {
    this.on = null;
    this.spot = null;
    this.rest = REST;
    this.save();
  }
  update(dt) {
    const E = this.E,
      T = E.town,
      o = this.on,
      q = E.cover.question;
    if (this.rest > 0) this.rest -= dt;
    // In free roam nobody else counts the seconds of a question.
    if (q?.run && !E.cover.story && ((q.left -= dt) <= 0 || (q.p && q.p.dist > 5))) E.cover.closeQuestion();
    if (!o || (this.slow -= dt) > 0) return;
    this.slow = 0.7;
    const late = T.now > o.until,
      gone = [o.from, o.to].some((id) => id && (T.out(id) === 'dead' || !T.find(id)));
    if (late || gone) {
      if (late) T.bonds.change(o.from, THANKS.late, T.now);
      E.notify(
        gone
          ? 'The favour has nobody left to thank you'
          : (T.find(o.from)?.first || 'They') + ' has stopped waiting for you',
      );
      this.end();
      return;
    }
    this.spot = this.goal();
  }
  // For the notebook.
  note() {
    const o = this.on;
    if (!o) return null;
    const h = Math.max(0, Math.round(o.until - this.E.town.now));
    return (
      this.task() + '. ' + (o.say ? 'The message: “' + o.say + '” ' : '') + (h > 1 ? h + ' hours left.' : 'Very soon.')
    );
  }
}
