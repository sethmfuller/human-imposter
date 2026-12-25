// Residents talk to each other: about their own day, their families, the shops, the paper. Now and then they know something worth hearing.
// spent(), CHATS, TIPS, dialogue() and seconds() are pure and tested in tests/. Talk finds two who are near each other, and is where the player overhears them.
import { hobby } from './census.js';
import { CUSTOMS } from './culture.js';
import { DEEDS } from '../player/disguise.js';
import { TRADES } from '../player/business.js';
import { isFree, buildNav } from './nav.js';
import { turning } from './bearing.js';
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)],
  rnd = (a, b) => a + Math.random() * (b - a),
  hyp = Math.hypot;
export const EAR = 7.5,
  CLOSE = 1.6,
  PATIENCE = 3,
  STASH = [60, 240]; // metres to overhear them from; so near, and for so many seconds, that they notice; dollars in an envelope
export const seconds = (line) => Math.min(6, 1.3 + line.length * 0.052);
const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? '').replace(/\ba ([AEIOU])/g, 'an $1');
const HI = [
  'Hello, {b}. You are standing very well today.',
  '{b}! What a coincidence. We were both outside.',
  'Good day, {b}. I recognised you by your outline.',
  'There you are, {b}. I had started without you.',
];
const HI2 = [
  '{a}! I was about to say the same.',
  'Hello, {a}. Is this a chat? I like those.',
  '{a}. Good. I had a pause left over.',
  'Oh, {a}. I was just being here.',
];
const BYE = [
    'Well. My legs want to go on.',
    'Good. That was seven sentences. We are done.',
    'I must go. I have an appointment with a chair.',
    'Let us stop here, while it is going well.',
  ],
  BYE2 = [
    'Same time, whenever that is.',
    'Goodbye. I shall wave until you turn.',
    'It was a normal conversation. Thank you.',
    'Go well. Use both feet.',
  ];
// need(a, b, c): whether they have this to talk about; returns what goes into the braces, or null. a and b: {name, first, ...their entry in the census}; c: what is known about the city.
export const CHATS = {
  work: {
    need: (a) => (a.shift && a.role && a.kind === 'worker' ? { role: a.role.toLowerCase(), shop: a.shop } : null),
    says: [
      [
        [0, 'I was at {shop} again. They pay me to be there, so I go.'],
        [1, 'And what does a {role} do all day?'],
        [0, 'I watch what the others do. They watch me. By evening it is finished.'],
      ],
      [
        [0, 'Somebody at {shop} thanked me today.'],
        [1, 'What for?'],
        [0, 'I did not ask. I was busy being a {role}.'],
      ],
    ],
  },
  way: {
    need: (a, b, c) => (c.doing === 'way' && a.shop ? { shop: a.shop } : null),
    says: [
      [
        [0, 'I am on my way to {shop}. I left early, to have time to be late.'],
        [1, 'I walk slowly past clocks. It is only polite.'],
      ],
    ],
  },
  back: {
    need: (a, b, c) => (c.doing === 'back' ? {} : null),
    says: [
      [
        [0, 'I am going home. I have been tired since four, on purpose.'],
        [1, 'Do you sit down first, or sigh first?'],
        [0, 'Both. My family claps.'],
      ],
    ],
  },
  lunch: {
    need: (a, b, c) => (c.doing === 'lunch' ? {} : null),
    says: [
      [
        [0, 'It is my lunch hour. I have looked at a sandwich for most of it.'],
        [1, 'And?'],
        [0, 'It did not look away.'],
      ],
    ],
  },
  child: {
    need: (a) => (a.child ? { kid: a.child } : null),
    says: [
      [
        [0, '{kid} brought homework home. We have hung it up.'],
        [1, 'Was it good?'],
        [0, 'It was on paper. We are very proud.'],
      ],
      [
        [0, '{kid} asked me where people come from.'],
        [1, 'What did you say?'],
        [0, 'From the left, mostly.'],
      ],
    ],
  },
  friend: {
    need: (a) => (a.friend ? { who: a.friend } : null),
    says: [
      [
        [0, 'I visited {who}. We sat. Then we sat in another room.'],
        [1, 'That sounds like a full evening.'],
        [0, 'We are thinking of doing it with tea.'],
      ],
    ],
  },
  foe: {
    need: (a) => (a.why ? { who: a.foe, why: a.why } : null),
    says: [
      [
        [0, 'I am still not speaking to {who}.'],
        [1, 'What happened?'],
        [0, 'They {why}.'],
        [1, 'In daylight? I am so sorry.'],
      ],
    ],
  },
  hurt: {
    need: (a) => (a.hurt ? { who: a.hurt } : null),
    says: [
      [
        [0, '{who} is in hospital. I took them a grape.'],
        [1, 'One?'],
        [0, 'I did not want them to feel worse than they are.'],
      ],
    ],
  },
  lack: {
    need: (a, b, c) => (c.lack?.what ? c.lack : null),
    says: [
      [
        [0, '{shop} has no {what}. I looked at the shelf for a while.'],
        [1, 'Did it help?'],
        [0, 'The shelf seemed grateful.'],
      ],
    ],
  },
  gone: {
    need: (a, b, c) => (c.lack?.name ? c.lack : null),
    says: [
      [
        [0, 'Nobody was behind the counter at {shop}. {name} did not come in.'],
        [1, 'So you served yourself?'],
        [0, 'I am not trained for that. I bowed and left.'],
      ],
    ],
  },
  paper: {
    need: (a, b, c) => (c.news ? { news: c.news } : null),
    says: [
      [
        [0, 'Did you read it? “{news}”.'],
        [1, 'I only look at the pictures. They are flat, and they mean it.'],
      ],
      [
        [0, '“{news}”, it says in the paper.'],
        [1, 'Then it has happened. They would not print it before.'],
      ],
    ],
  },
  rain: {
    need: (a, b, c) => (c.rain ? {} : null),
    says: [
      [
        [0, 'It is raining.'],
        [1, 'I am sorry for your loss.'],
        [0, 'Thank you. One gets wet so quickly.'],
      ],
    ],
  },
  hobby: {
    need: (a) => (a.likes ? { hobby: hobby(a) } : null),
    says: [
      [
        [0, 'In my free time I enjoy {hobby}.'],
        [1, 'And does it enjoy you?'],
        [0, 'We are taking it slowly.'],
      ],
      [
        [0, 'I have a hobby now. It is {hobby}.'],
        [1, 'Does it hurt?'],
        [0, 'Only at weekends.'],
      ],
    ],
  },
  stranger: {
    need: (a, b, c) => (c.seen ? { seen: c.seen } : null),
    says: [
      [
        [0, 'They say there is somebody here who {seen}.'],
        [1, 'What did they look like?'],
        [0, 'Like somebody who has done it before. I would change my clothes, if I were them.'],
      ],
    ],
  },
  small: {
    need: () => ({}),
    says: [
      [
        [0, 'I have practised laughing. Listen: ha. Ha.'],
        [1, 'Very good. The second one was almost sad.'],
        [0, 'That is where the skill is.'],
      ],
      [
        [0, 'My neighbour has bought a plant.'],
        [1, 'What does it do?'],
        [0, 'Nothing. He is delighted.'],
      ],
      [
        [0, 'I have been blinking both eyes at once. It saves time.'],
        [1, 'I do one, then the other. In case I miss something.'],
      ],
      [
        [0, 'How many chairs do you have?'],
        [1, 'Six. There are two of us.'],
        [0, 'That is how one knows that it is a home.'],
      ],
      [
        [0, 'I held a door open yesterday.'],
        [1, 'For whom?'],
        [0, 'Nobody has come yet. I gave it to a colleague at noon.'],
      ],
    ],
  },
};
// What is worth listening to. Each ends with a line the player has to catch. need(c.tip) is filled in by Talk.know().
export const TIPS = {
  bank: {
    name: 'About a bank',
    says: {
      cameras: [
        [0, 'My cousin dusts at {bank}. There are three cameras. One of them watches a plant.'],
        [1, 'What has the plant done?'],
        [0, 'Nobody will say.'],
      ],
      guards: [
        [0, 'The wardens at {bank} always look the same way.'],
        [1, 'Which way?'],
        [0, 'Straight ahead. If one walks behind them, it does not count as walking.'],
      ],
      vault: [
        [0, 'They showed us the vault at {bank}. It has an enormous wheel.'],
        [1, 'Is it safe?'],
        [0, 'The lock is older than the rest of the door. We were told to admire the wheel.'],
      ],
      back: [
        [0, 'Do you know what is behind {bank}? A wall.'],
        [1, 'And behind the wall?'],
        [0, 'The money. It is only one wall. I counted.'],
      ],
    },
  },
  sale: {
    name: 'A shop for sale',
    says: [
      [0, 'They want to sell {shop}.'],
      [1, 'The whole shop? With the door?'],
      [0, 'With the door. For {price}. There is a red board beside it.'],
    ],
  },
  stash: {
    name: 'An envelope nobody wants',
    says: [
      [0, 'An envelope has been lying beside a {thing} for a week.'],
      [1, 'What is in it?'],
      [0, 'Pictures of people, with numbers. It is over there, on {block}. Nobody knows whose job it is.'],
    ],
  },
  leader: {
    name: 'Somebody in armour',
    says: [
      [0, 'There is somebody in armour {where}. They have not moved for days.'],
      [1, 'A statue?'],
      [0, 'It sneezed. I gave it a coin.'],
    ],
  },
  custom: {
    name: 'A custom',
    says: [
      [0, 'My child asked me why we do it. You know. The thing.'],
      [1, 'And what did you tell them?'],
      [0, '{hint}'],
    ],
  },
};
// A whole conversation: [who, line] in turn. c.tip: {kind, key, fill}, what one of them knows. Returns {lines, topics, tip: the index of the line that gives it away, or -1}.
export function dialogue(a, b, c = {}, r = Math.random) {
  const N = { a: a.first || a.name, b: b.first || b.name },
    lines = [
      [0, fill(pick(HI, r), N)],
      [1, fill(pick(HI2, r), N)],
    ],
    topics = [];
  let at = -1;
  const add = (who, o, k) => {
    const f = k.says;
    lines.push(...pick(f, r).map(([w, l]) => [w ^ who, fill(l, o)]));
  };
  const from = (who) => {
    const [p, q] = who ? [b, a] : [a, b],
      C = who ? { ...c, doing: c.doing2, lack: c.lack2 } : c,
      L = Object.keys(CHATS).filter((k) => k !== 'small' && !topics.includes(k) && CHATS[k].need(p, q, C)),
      k = L.length && r() < 0.85 ? pick(L, r) : topics.includes('small') ? null : 'small';
    if (!k) return;
    topics.push(k);
    add(who, CHATS[k].need(p, q, C), CHATS[k]);
  };
  from(0);
  if (c.tip) {
    const T = TIPS[c.tip.kind],
      S = Array.isArray(T.says) ? T.says : T.says[c.tip.key];
    lines.push(...S.map(([w, l]) => [w ^ 1, fill(l, c.tip.fill || {})]));
    at = lines.length - 1;
  } else from(1);
  lines.push([0, pick(BYE, r)], [1, pick(BYE2, r)]);
  return { lines, topics, tip: at };
}
export const ALL = [
  HI,
  HI2,
  BYE,
  BYE2,
  Object.values(CHATS).map((k) => k.says),
  Object.values(TIPS).map((k) => k.says),
];
const LEAD = { vex: 'on the platform of the subway', marlowe: 'in the queue at City Hall' },
  NOTICE = [
    'Were you going to say something? We can wait.',
    'There are two of us. We had counted.',
    'You are standing in our conversation.',
  ];
export class Talk {
  constructor(E) {
    this.E = E;
    this.on = [];
    this.rest = 4;
    this.stash = null;
    this.heard = 0;
    this.since = 99;
    this.calm = /dev/.test(globalThis.location?.hash || '');
  }
  reset() {
    for (const o of this.on.slice()) this.end(o);
    this.stash = null;
  }
  // ---------- What they know ----------
  facts(p) {
    const T = this.E.town,
      w = p.who;
    if (!w) return { name: p.name, first: p.name.split(' ')[0] };
    const f = (i) => T.find(i),
      kin = w.kin.map(f).filter(Boolean),
      pals = w.friends.map(f).filter(Boolean),
      hurt = [...kin, ...pals].find((q) => T.out(q.id) === 'hurt'),
      foe = w.foe && f(w.foe.id);
    return {
      ...w,
      child: kin.find((q) => q.kind === 'child')?.first,
      friend: pals[0]?.name,
      foe: foe?.name,
      why: foe && w.foe.why,
      hurt: hurt?.name,
    };
  }
  city(a, b) {
    const E = this.E,
      T = E.town,
      P = E.paper?.sheet(),
      knows = a.knows || b.knows,
      plan = (p) => (p.who ? T.plan(p.who).what : null),
      lack = (p) => (p.who && (p.who.home || p.who.work) ? T.lack(p.who) : null);
    return {
      doing: plan(a),
      doing2: plan(b),
      lack: lack(a),
      lack2: lack(b),
      rain: E.life.rain,
      news: P?.true ? P.stories[0].title : null,
      seen: (knows && DEEDS[knows.what]) || null,
    };
  }
  // Something true and useful, or null. kind: only this one.
  know(kind = null) {
    const E = this.E,
      pl = E.player,
      L = [];
    const add = (k, f) => {
      if (!kind || kind === k) {
        const o = f();
        if (o) L.push({ kind: k, ...o });
      }
    };
    add('custom', () => {
      const s = E.cover.s,
        c = E.cover.story && CUSTOMS.find((c) => !s.learned.includes(c.id));
      return c && { key: c.id, fill: { hint: c.hint } };
    });
    add('bank', () => {
      const C = E.caper,
        t = C.plan.target || C.banks().sort((a, b) => hyp(a.x - pl.x, a.z - pl.z) - hyp(b.x - pl.x, b.z - pl.z))[0];
      if (!t || C.on || hyp(t.x - pl.x, t.z - pl.z) > 330) return null;
      const k = ['cameras', 'guards', 'vault', 'back'].filter((k) => !C.plan.target || !C.plan.seen.includes(k));
      return k.length ? { key: pick(k), bank: t, fill: { bank: t.name } } : null;
    });
    add('sale', () => {
      const T = E.town,
        ch = E.chunkAt(pl.x, pl.z),
        s = ch && T.shopsOf(T.of(ch)).filter((s) => E.business.sale(s));
      if (!s?.length) return null;
      const o = pick(s),
        b = E.layoutAt(o.ix * E.CELL, o.iz * E.CELL).bs.find((b) => b.i === o.i);
      return (
        b && {
          x: b.x,
          z: b.z,
          fill: { shop: o.name, price: '$' + TRADES[o.use].price.toLocaleString('en-US') },
          shop: o.name,
        }
      );
    });
    if (!this.stash)
      add('stash', () => {
        const s = this.hiding();
        return s && { stash: s, fill: { thing: s.thing, block: 'block ' + s.block } };
      });
    add('leader', () => {
      const t = E.leaders.signals().find((t) => LEAD[t.id]);
      return t && { key: t.id, fill: { where: LEAD[t.id] } };
    });
    return L.length ? pick(L) : null;
  }
  // Beside something that stands in the street, on a loaded block, where nobody can see it appear.
  hiding() {
    const E = this.E,
      pl = E.player,
      L = [];
    for (const ch of E.chunks.values()) {
      if (!ch.detail || ch.l.estate || ch.l.valley || ch.l.civic || ch.l.camp) continue;
      const n = (ch.nav ||= buildNav(ch, null, E.activePart));
      for (const p of ch.parts) {
        const thing = /bench/i.test(p.name)
          ? 'bench'
          : /litter bin/i.test(p.name)
            ? 'litter bin'
            : /planter/i.test(p.name)
              ? 'planter'
              : null;
        if (!thing || !p.alive || p.y > 1.2) continue;
        const x = p.x + 0.75,
          z = p.z + 0.55,
          d = hyp(x - pl.x, z - pl.z);
        if (d > 12 && isFree(n, x, z) && !E.blocked(x, 0.2, z, 0.2))
          L.push({ x, z, y: E.floorAt(x, z, 0.4), thing, block: ch.key });
      }
    }
    return L.length ? pick(L) : null;
  }
  learn(o) {
    const E = this.E,
      t = o.tip,
      N = E.notify;
    if (!t || o.told) return;
    o.told = true;
    this.heard++;
    this.since = 0;
    E.sound('good');
    if (t.kind === 'custom') {
      const s = E.cover.s;
      if (!s.learned.includes(t.key)) {
        s.learned.push(t.key);
        E.cover.save();
      }
      N('Overheard · a custom, now in your notebook');
    } else if (t.kind === 'bank') {
      const C = E.caper;
      if (!C.plan.target) C.choose(t.bank);
      if (!C.plan.seen.includes(t.key)) {
        C.plan.seen.push(t.key);
        C.save();
      }
      N('Overheard · worth knowing about ' + t.fill.bank + '. See Plans on your phone');
    } else if (t.kind === 'sale') {
      if (!E.phone.mark) E.phone.set(t.x, t.z, t.shop);
      N('Overheard · ' + t.shop + ' is for sale');
    } else if (t.kind === 'stash') {
      this.stash = { ...t.stash, n: Math.round(rnd(...STASH) / 5) * 5 };
      if (!E.phone.mark) E.phone.set(t.stash.x, t.stash.z, 'An envelope');
      N('Overheard · an envelope that nobody wants');
    } else N('Overheard · somebody in armour, ' + t.fill.where);
  }
  // ---------- Two of them ----------
  // Both free, on the same block or in the same room.
  can(p) {
    if (
      p.dead ||
      p.kid ||
      p.soldier ||
      p.warden ||
      p.mayor ||
      p.six === undefined ||
      p.guide ||
      p.game ||
      p.chat ||
      p.scene ||
      p.caper ||
      p.bike ||
      p.still ||
      p.haul ||
      p.works ||
      p.brigade ||
      p.trapped ||
      p.mole ||
      p.jog ||
      p.fear > 0 ||
      p.talk > 0 ||
      p.alarm ||
      p.stand
    )
      return false;
    if (p.state === 'act')
      return (
        !p.staff && ['idle', 'look', 'chat', 'chatSit', 'phone', 'lean', 'drink', 'order', 'coffee'].includes(p.act)
      );
    return !p.room && !p.staff && !p.errand?.urgent && (p.state === 'walk' || p.state === 'pause') && p.then !== 'lift';
  }
  pair() {
    const E = this.E,
      L = E.life,
      P = L.people.filter((p) => p.dist < 34 && this.can(p)),
      out = [];
    for (let i = 0; i < P.length; i++)
      for (let j = i + 1; j < P.length; j++) {
        const a = P[i],
          b = P[j];
        if (a.ch !== b.ch || a.room !== b.room || Math.abs(a.y - b.y) > 0.5) continue;
        const d = hyp(a.x - b.x, a.z - b.z),
          still = a.state === 'act' && b.state === 'act';
        if (still ? d < 2.4 : d < 9 && !(a.room || b.room))
          out.push({ a, b, still, d: d + Math.max(0, a.dist - 14) * 0.4 });
      }
    return out.sort((p, q) => p.d - q.d)[0] || null;
  }
  begin(q = this.pair(), kind = undefined) {
    if (!q || this.on.length > 2) return null;
    const { a, b, still } = q,
      E = this.E,
      L = E.life,
      o = { a, b, still, i: -1, left: 0.6, t: 0, near: 0, miss: 0 };
    if (!still) {
      const n = L.navOf(a),
        x = (a.x + b.x) / 2,
        z = (a.z + b.z) / 2,
        d = hyp(a.x - b.x, a.z - b.z) || 1,
        ux = (a.x - b.x) / d,
        uz = (a.z - b.z) / d,
        at = [
          [x + ux * 0.55, z + uz * 0.55],
          [x - ux * 0.55, z - uz * 0.55],
        ];
      if (!at.every(([x, z]) => isFree(n, x, z) && !E.blocked(x, a.y + 0.05, z, 0.25))) return null;
      [a, b].forEach((p, i) => {
        p.back = { path: p.path, i: p.i, then: p.then, state: p.state, spot: p.spot, next: p.next };
        p.path = [at[i]];
        p.i = 0;
        p.then = 'chat';
        p.state = 'walk';
        p.scene = this;
        p.caper = true;
      });
    }
    for (const p of [a, b]) {
      p.chat = o;
      if (still) p.until = Math.max(p.until || 0, L.t + 60);
    }
    o.tip = kind === null ? null : kind || (this.since > 70 && Math.random() < 0.6) ? this.know(kind) : null;
    const c = this.city(a, b);
    c.tip = o.tip;
    Object.assign(o, { D: dialogue(this.facts(a), this.facts(b), c) });
    this.on.push(o);
    return o;
  }
  think(p) {
    if (!p.chat) {
      p.scene = null;
      p.caper = false;
      p.state = 'think';
      return;
    }
    p.state = 'act';
    p.act = 'idle';
    p.until = 1e9;
    p.there = true;
  }
  end(o, why) {
    const i = this.on.indexOf(o);
    if (i >= 0) this.on.splice(i, 1);
    const L = this.E.life;
    for (const p of [o.a, o.b]) {
      if (p.chat !== o) continue;
      p.chat = null;
      p.there = false;
      delete p.want;
      if (!o.still) {
        if (p.scene === this) {
          p.scene = null;
          p.caper = false;
        }
        const q = p.back;
        p.back = null;
        if (p.dead || !['act', 'walk', 'think', 'pause'].includes(p.state) || p.fear > 0) continue;
        p.act = 'idle';
        p.until = 0;
        // On with what they were doing, from where they stand now.
        const to = q.path?.at(-1);
        if (to && (q.state === 'walk' || q.state === 'pause') && q.then !== 'lift') {
          L.go(p, to[0], to[1], q.then);
          if (q.next) p.next = q.next;
        } else p.state = 'think';
      } else if (p.state === 'act') p.until = L.t + rnd(3, 9);
    }
  }
  // The player can hear them, and nothing else is being said to them.
  ears(o) {
    const E = this.E,
      pl = E.player,
      x = (o.a.x + o.b.x) / 2,
      z = (o.a.z + o.b.z) / 2,
      d = hyp(x - pl.x, z - pl.z);
    if (E.photo?.open || Math.abs(o.a.y - pl.y) > 2) return 99;
    return d < EAR && E.clear(x, o.a.y + 1.45, z, pl.x, pl.y + 1.6, pl.z) ? d : 99;
  }
  say(o, dt) {
    const E = this.E,
      L = o.D.lines;
    if ((o.left -= dt) > 0) return;
    const was = o.i;
    if (was >= 0 && was === o.D.tip && o.got) this.learn(o);
    if (++o.i >= L.length) {
      this.end(o);
      return;
    }
    const [who, line] = L[o.i],
      p = who ? o.b : o.a,
      q = who ? o.a : o.b,
      s = seconds(line),
      d = this.ears(o),
      free = !E.cover.question && !(p.talk > 0 && !p.chat);
    o.left = s + 0.35;
    o.who = p;
    p.talking = s;
    q.talking = 0;
    p.act = o.still && p.act !== 'idle' ? p.act : 'chat';
    if (!o.still) q.act = 'idle';
    const say = { name: p.name, what: 'Talking to ' + (q.who?.first || q.name.split(' ')[0]), line, p };
    if (d < 99 && free && !this.on.some((k) => k !== o && k.d < d)) {
      E.caption(say, s);
      if (o.i === o.D.tip) o.got = true;
    } else {
      if (o.i === o.D.tip) o.got = false;
      if (p.dist < 26) E.voices.line(say);
    }
    o.d = d;
  }
  update(dt) {
    const E = this.E,
      L = E.life,
      pl = E.player;
    this.since += dt;
    for (const o of this.on.slice()) {
      const { a, b } = o;
      o.t += dt;
      const off = (p) =>
        p.dead ||
        p.chat !== o ||
        p.fear > 0 ||
        !['act', 'walk', 'think', 'pause'].includes(p.state) ||
        p.dist > 60 ||
        (!o.still && p.scene !== this) ||
        p.talk > 6 ||
        E.cover.question?.p === p;
      if (off(a) || off(b) || o.t > 110) {
        this.end(o);
        continue;
      }
      if (!o.still && o.i < 0) {
        if (!(a.there && b.there)) {
          if (o.t > 14) this.end(o);
          continue;
        }
      }
      a.want = Math.atan2(b.x - a.x, b.z - a.z);
      b.want = a.want + Math.PI;
      if (!o.still) for (const p of [a, b]) p.yaw = turning(p.yaw, p.want, dt, 4, 5);
      // Whoever stands right beside them, and does not even look at a phone, is noticed.
      const d = Math.min(hyp(a.x - pl.x, a.z - pl.z), hyp(b.x - pl.x, b.z - pl.z)),
        rude =
          d < CLOSE &&
          Math.abs(a.y - pl.y) < 1.5 &&
          !E.phone?.on &&
          !E.getVehicle() &&
          !E.rides?.hidden(a.x, a.y + 1.5, a.z) &&
          !E.cover.mimicking;
      o.near = rude ? o.near + dt : Math.max(0, o.near - dt);
      if (o.near > PATIENCE && o.i >= 0) {
        const p = hyp(a.x - pl.x, a.z - pl.z) < hyp(b.x - pl.x, b.z - pl.z) ? a : b;
        this.end(o);
        p.talk = 3;
        E.speak({ name: p.name, what: 'Has noticed you', line: pick(NOTICE) }, 4);
        if (E.cover.story) E.cover.cover.add(9, 'Listened in too closely');
        continue;
      }
      this.say(o, dt);
    }
    if (this.stash && hyp(this.stash.x - pl.x, this.stash.z - pl.z) > 170) this.stash = null;
    if (this.calm || (this.rest -= dt) > 0) return;
    this.rest = rnd(5, 11);
    if (E.atWar || (E.cover.story && E.cover.cover.exposed) || E.getVehicle() || this.on.length > 1) return;
    this.begin();
  }
  // ---------- The envelope ----------
  near() {
    const s = this.stash,
      pl = this.E.player;
    return !!s && !this.E.getVehicle() && hyp(s.x - pl.x, s.z - pl.z) < 1.7 && Math.abs(pl.y - s.y) < 1.2;
  }
  hint() {
    return this.near() ? 'E · Pick up the envelope' : null;
  }
  interact() {
    if (!this.near()) return false;
    const E = this.E,
      s = this.stash;
    this.stash = null;
    E.reachFor({ x: s.x, y: s.y + 0.1, z: s.z, d: 0 }, 0.5);
    E.heist.wallet.earn(s.n);
    E.heist.saveMoney();
    E.sound('good');
    E.notify('Pictures of people, with numbers · $' + s.n);
    if (E.phone.mark?.name === 'An envelope') E.phone.mark = null;
    return true;
  }
  draw(L) {
    const s = this.stash;
    if (!s || hyp(s.x - this.E.camera.position.x, s.z - this.E.camera.position.z) > 60) return;
    const m = L.m[10];
    m.makeRotationY(0.6);
    m.setPosition(s.x, s.y, s.z);
    L.prim('box', m, 0, 0.012, 0, 0.24, 0.022, 0.15, 0xd9b77a);
    L.prim('box', m, 0, 0.025, 0.02, 0.2, 0.006, 0.004, 0x9a7440);
    L.prim('box', m, 0.03, 0.026, -0.02, 0.05, 0.006, 0.05, 0xb03a2e);
  }
}
