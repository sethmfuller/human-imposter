// What residents think of the player, and how news of a deed travels from mouth to mouth: at home first, then to friends and at work.
// Pure: MOODS, mood(), HARM, KIND, travels(), Bonds. town.js applies it.
export const MOODS = {
  enemy: 'Cannot stand you',
  cold: 'Wary of you',
  none: 'Knows you by sight',
  warm: 'Likes you',
  friend: 'A friend',
};
export const mood = (n) => (n >= 40 ? 'friend' : n >= 14 ? 'warm' : n <= -40 ? 'enemy' : n <= -12 ? 'cold' : 'none');
// What a deed does to the person it is done to, and what being kind is worth.
export const HARM = { attack: -70, runover: -90, throw: -18, wrong: -8, steal: -10, strip: -45 },
  KIND = { talk: 4, check: 9, served: 7, brought: 12 };
export const SHARE = { kin: 0.65, friend: 0.4, mate: 0.12, foe: -0.25 }; // how much of it those close to them feel; whoever cannot stand them is rather pleased
export const AGAIN = 2,
  LASTS = 30,
  FORGET = 24; // hours between two chats that count; that a rumour lasts; in which a quarter of a grudge or a liking fades
const HOURS = { kin: 3, friend: 8, mate: 7 },
  MAX = 400,
  clamp = (n) => Math.max(-100, Math.min(100, n));
// Who hears of something and how many hours later, as a Map of ids. person: from the census; mates: those they work with. Two steps, no further.
export function travels(person, find, mates = () => []) {
  const at = new Map([[person.id, 0]]),
    step = (p, t) => {
      const tell = (id, k) => {
        const v = t + HOURS[k];
        if (id !== p.foe?.id && !(at.get(id) <= v)) at.set(id, v);
      };
      p.kin.forEach((i) => tell(i, 'kin'));
      p.friends.forEach((i) => tell(i, 'friend'));
      mates(p).forEach((i) => tell(i, 'mate'));
    };
  step(person, 0);
  for (const [id, t] of [...at])
    if (t > 0 && t <= HOURS.friend) {
      const q = find(id);
      if (q)
        for (const [i, k] of [...q.kin.map((i) => [i, 'kin']), ...q.friends.map((i) => [i, 'friend'])])
          if (i !== person.foe?.id && !(at.get(i) <= t + HOURS[k])) at.set(i, t + HOURS[k]);
    }
  return at;
}
export class Bonds {
  constructor(o) {
    this.list = new Map();
    this.news = [];
    const ok = Number.isFinite;
    for (const e of Array.isArray(o?.list) ? o.list : [])
      if (Array.isArray(e) && typeof e[0] === 'string' && ok(e[1]))
        this.list.set(e[0], {
          n: clamp(e[1]),
          met: ok(e[2]) ? e[2] : 0,
          t: ok(e[3]) ? e[3] : 0,
          why: typeof e[4] === 'string' ? e[4] : null,
        });
    for (const d of Array.isArray(o?.news) ? o.news : [])
      if (d && typeof d.id === 'string' && typeof d.what === 'string' && ok(d.t))
        this.news.push({ id: d.id, what: d.what, worn: d.worn || null, t: d.t });
  }
  pack() {
    return {
      list: [...this.list].map(([id, b]) => [id, Math.round(b.n), b.met, Math.round(b.t * 10) / 10, b.why]),
      news: this.news.map((d) => ({ id: d.id, what: d.what, worn: d.worn, t: d.t })),
    };
  }
  of(id) {
    return this.list.get(id)?.n || 0;
  }
  mood(id) {
    return mood(this.of(id));
  }
  met(id) {
    return this.list.get(id)?.met || 0;
  }
  change(id, n, t, why = null) {
    let b = this.list.get(id);
    if (!b) {
      b = { n: 0, met: 0, t: -99, why: null };
      this.list.set(id, b);
      if (this.list.size > MAX) {
        let w = null;
        for (const [k, q] of this.list)
          if (k !== id && (!w || Math.abs(q.n) + q.met < w[1])) w = [k, Math.abs(q.n) + q.met];
        this.list.delete(w[0]);
      }
    }
    b.n = clamp(b.n + n);
    if (why) b.why = why;
    return b;
  }
  // A chat. It only counts again some hours later, so nobody is won over by saying hello thirty times.
  chat(id, t) {
    const b = this.change(id, 0, t);
    if (t - b.t < AGAIN && t >= b.t) return false;
    b.met++;
    b.t = t;
    b.n = clamp(b.n + KIND.talk);
    return true;
  }
  // Something was done to this person. known: whether those close to them will learn who it was.
  harm(p, what, t, known, mates = []) {
    const n = HARM[what] || -20;
    this.change(p.id, n, t, what);
    if (!known) return;
    const each = (L, k) => {
      for (const id of L) this.change(id, n * SHARE[k], t, k === 'foe' ? null : what + ':' + p.id);
    };
    each(p.kin, 'kin');
    each(p.friends, 'friend');
    each(mates, 'mate');
    if (p.foe) each([p.foe.id], 'foe');
  }
  // Somebody saw it. They will tell.
  saw(id, what, worn, t) {
    if (this.news.some((d) => d.id === id && d.what === what && d.worn === worn && t - d.t < 1)) return;
    this.news.push({ id, what, worn, t, at: null });
    if (this.news.length > 40) this.news.shift();
  }
  // What this person has heard by now, the latest first, or null.
  heard(id, t, spread) {
    for (let i = this.news.length - 1; i >= 0; i--) {
      const d = this.news[i];
      if (t - d.t > LASTS || t < d.t) continue;
      const h = (d.at ??= spread(d.id)).get(id);
      if (h !== undefined && t - d.t >= h) return d;
    }
    return null;
  }
  // Time passes: old rumours die, and feelings fade a little every day. Real enemies and friends stay what they are for long.
  pass(hours, t) {
    this.news = this.news.filter((d) => t - d.t <= LASTS && d.t <= t + 1);
    const k = Math.pow(0.75, hours / FORGET);
    for (const [id, b] of this.list) {
      b.n *= k;
      if (Math.abs(b.n) < 1 && t - b.t > LASTS * 2) this.list.delete(id);
    }
  }
}
