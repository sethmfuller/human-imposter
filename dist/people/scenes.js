// Small things that happen in the street: somebody is robbed, somebody kneels, a car gives up. The player can help, look on, or make it worse.
// Pure: SCENES (what can happen, what is said and what comes of it), fitting(), next(), deal() and directions(). Scenes makes passers-by act them out.
import { isFree, fromCar } from './nav.js';
import { bearing } from '../ui/phone.js';

// from, to: hours. dry: not in the rain. cast: where they stand, in metres along the pavement and towards the house, what they look at, and what they do.
// ways: of each option [what the player says, how it goes, what they answer]. good helps, odd is what one of them would say, bad makes it worse. One of `cases` is chosen each time.
export const SCENES = {
  thief: {
    name: 'A bag is taken',
    w: 3,
    from: 7,
    to: 22,
    cast: [
      [0, 0, 1.6, 0, 'chat'],
      [1.6, 0, 0, 0, 'chat'],
    ],
    shout: 'My bag! They have taken my bag! Like in the film!',
    news: 'bag',
  },
  wallet: { name: 'A wallet on the ground', w: 2, from: 7, to: 22, cast: [[0, 0, 3, 0, 'phone']], news: 'wallet' },
  breakdown: {
    name: 'A car that gives up',
    w: 3,
    from: 6,
    to: 23,
    cast: [],
    doing: 'Look under the bonnet',
    cases: [
      {
        clue: 'It is steaming',
        ask: 'It has begun to breathe. I did not know that it could.',
        ways: [
          ['It is thirsty. Give it water.', 'good', 'It drank all of it! And it did not even say thank you.'],
          ['Breathe with it.', 'odd', 'In. Out. We are both much calmer. It still does not go.'],
          ['The head gasket has gone, I am afraid.', 'bad', 'How do you know its head? Who ARE you?'],
        ],
      },
      {
        clue: 'It is quite silent',
        ask: 'I turn the key, and it says nothing. Have I offended it?',
        ways: [
          [
            'Let us push it. Then it wakes up.',
            'good',
            'It woke up! It was only asleep! I shall be quieter in future.',
          ],
          ['Apologise to it.', 'odd', 'I have said sorry eleven times. I feel better. Thank you.'],
          ['Kick it.', 'bad', 'You kicked it. In front of everybody. It was already sad.'],
        ],
      },
      {
        clue: 'It leans to one side',
        ask: 'One of its corners has become shorter. Is that age?',
        ways: [
          ['That wheel needs air.', 'good', 'Air! And there was so much of it about, all this time.'],
          ['Lean the other way, to be polite.', 'odd', 'Yes. Now we match. People are looking at us with respect.'],
          ['Leave it here. Somebody will take it.', 'bad', 'TAKE it? Is that a thing that happens?'],
        ],
      },
    ],
  },
  musician: {
    name: 'A street musician',
    w: 3,
    from: 9,
    to: 21,
    dry: true,
    cast: [
      [0, 0, 2, 0, 'guitar'],
      [2.1, 0.35, 0, 0, 'listen'],
      [2.5, -0.6, 0, 0, 'clap'],
      [3.2, 0, 0, 0, 'listen'],
    ],
    doing: 'Say something about the music',
    cases: [
      {
        ask: 'That was the pause between two songs. I think it is my best one. Did it touch you?',
        ways: [
          [
            'Give $2. “It touched me here, and here.”',
            'good',
            'Those are the right places! This one is for you. It is the same one.',
          ],
          ['Clap for slightly too long.', 'odd', 'Yes! That long! Nobody ever claps that long!'],
          ['“Do you know anything with a tune?”', 'bad', 'A... tune. Everybody, this person would like a TUNE.'],
        ],
      },
      {
        ask: 'I have learned all six strings. I play them in order, so that none feels left out.',
        ways: [
          ['Give $2. “The fourth one was brave.”', 'good', 'I have always said so. Always.'],
          [
            '“Now play them in the other order.”',
            'odd',
            'In the OTHER order. I shall need a moment. This changes everything.',
          ],
          ['“It is out of tune.”', 'bad', 'Out of it? It was never in it. How would you know?'],
        ],
      },
    ],
  },
  proposal: {
    name: 'Somebody kneels',
    w: 2,
    from: 10,
    to: 22,
    dry: true,
    cast: [
      [0, 0, 1.1, 0, 'kneel'],
      [1.15, 0, 0, 0, 'idle'],
      [2.9, -0.5, 0, 0, 'photo'],
      [-1.9, 0.2, 0, 0, 'watchStand'],
    ],
    doing: 'Help them out',
    speaker: 1,
    cases: [
      {
        ask: 'They have gone down on one knee, and now they hold up a very small box. Is it a repair? What do I do?',
        ways: [
          [
            '“Say yes. It means that you live together and share the soup.”',
            'good',
            'Oh. OH. Then yes. Yes! I have so much soup!',
          ],
          [
            '“Kneel as well. Then you are even.”',
            'odd',
            'Of course. Now we are both down here. It is quite nice down here.',
          ],
          ['“Take the box and go.”', 'bad', 'I have the box. I have gone. Why are they making that noise?'],
        ],
      },
      {
        ask: 'They asked for my hand. I have only the two. Should I give them the left one?',
        ways: [
          ['“They want you to keep it on. And to stay.”', 'good', 'I may KEEP it? Then of course they can have it!'],
          ['“Shake it. Firmly.”', 'odd', 'Very firmly. I believe that we are now a company.'],
          ['“Ask what it is worth.”', 'bad', 'They have started to cry. Is that a high price, or a low one?'],
        ],
      },
    ],
  },
  polite: {
    name: 'After you',
    w: 3,
    from: 7,
    to: 22,
    cast: [
      [0, 0, 1.5, 0, 'gesture'],
      [1.5, 0, 0, 0, 'gesture'],
    ],
    doing: 'Settle it',
    cases: [
      {
        ask: 'After you, I said. After YOU, they said. That was on Tuesday. Neither of us can be the rude one now.',
        ways: [
          ['“Both at once. On three.”', 'good', 'One. Two. Three! We are through! There was not even a door!'],
          ['“After me, then.”', 'odd', 'A third one! Now there are three of us! This will take until spring.'],
          ['“Nobody cares. Just walk.”', 'bad', 'Nobody CARES? But then what is the hand movement for?'],
        ],
      },
    ],
  },
  queue: {
    name: 'A queue for nothing',
    w: 3,
    from: 8,
    to: 20,
    cast: [
      [0, 0, -1, 0, 'idle'],
      [1.05, 0, 0, 0, 'phone'],
      [2.1, 0, 0, 0, 'idle'],
      [3.15, 0, 0, 0, 'phone'],
    ],
    doing: 'Ask the last one',
    speaker: 3,
    cases: [
      {
        ask: 'I do not know what it is for. But I am fourth, and yesterday I was sixth.',
        ways: [
          ['“It is open now. All of you may go in.”', 'good', 'It is OPEN! Everybody, it is open! We have done it!'],
          ['“May I be fifth?”', 'odd', 'Fifth! Of course! It is a good place. I remember it well.'],
          [
            '“There is nothing there. It is a wall.”',
            'bad',
            'They say that it is a wall. Do not tell the others. Please.',
          ],
        ],
      },
    ],
  },
  lost: { name: 'Somebody is lost', w: 3, from: 7, to: 22, cast: [[0, 0, 0, -3, 'read']], doing: 'Show them the way' },
};
// What the newspaper makes of it, if somebody helped.
export const NEWS = {
  thief: 'A bag belonging to {who} was taken near {place}, and then taken back. The bag is said to be dizzy.',
  wallet:
    '{who} lost a wallet near {place} and was given it by a stranger, who had not even been asked to steal it first.',
  proposal:
    'Near {place}, {who} was asked something by a person on one knee, and said yes. Both are expected to stand up in time.',
  queue:
    'The queue near {place} has ended after nine days. {who} was fourth. Nobody knows what for, and everybody was delighted.',
};
export const NAMES = Object.keys(SCENES);
export const REST = [70, 150],
  LONG = 170,
  FAR = 115; // seconds between two; how long one waits for the player; metres after which it goes on without them
export const PAY = {
  thief: [25, 60],
  wallet: [20, 45],
  breakdown: [20, 40],
  lost: [5, 15],
  proposal: [0, 0],
  polite: [0, 0],
  queue: [0, 0],
  musician: [0, 0],
};
export const CALM = { good: 12, odd: 16, bad: -14 },
  FIND = [35, 90];
export const fitting = (kind, hour, wet) => {
  const S = SCENES[kind];
  return hour >= S.from && hour < S.to && !(S.dry && wet);
};
// What happens next: never the same twice in a row.
export function next(last, hour, wet, r = Math.random) {
  const L = NAMES.filter((k) => k !== last && fitting(k, hour, wet));
  let q = r() * L.reduce((n, k) => n + SCENES[k].w, 0);
  return L.find((k) => (q -= SCENES[k].w) < 0) || null;
}
// The options of a case, in any order.
export function deal(ways, r = Math.random) {
  const L = ways.slice();
  for (let i = L.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [L[i], L[j]] = [L[j], L[i]];
  }
  return L;
}
// Three ways to send somebody: the right one, and two that lead elsewhere.
export function directions(dx, dz, r = Math.random) {
  const right = bearing(dx, dz),
    ALL = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ].map((d) => bearing(...d)),
    far = ALL.filter((d) => !right.includes(d)),
    wrong = far.splice(Math.floor(r() * far.length), 1)[0];
  return deal(
    [
      ['“That way: ' + right + '.”', 'good', 'That way! And I had been so sure of the other one.'],
      ['“That way: ' + wrong + '.”', 'bad', 'Thank you! I shall write to you when I get there.'],
      ['“Stay here. Places move about.”', 'odd', 'That is what I have always suspected. Then I shall wait for it.'],
    ],
    r,
  );
}
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  R = 19.6;

export class Scenes {
  constructor(E) {
    this.E = E;
    this.on = null;
    this.rest = 50;
    this.last = null;
    this.slow = 0;
    this.done = 0;
    this.seen = 0;
    this.calm = location.hash === '#dev';
  }
  reset() {
    this.drop();
    this.rest = 50;
    this.last = null;
  }
  // ---------- Beginning ----------
  refuse() {
    const E = this.E,
      pl = E.player,
      ch = E.chunkAt(pl.x, pl.z);
    return !!(
      E.atWar ||
      E.fold?.on ||
      E.flight?.on ||
      E.giant?.on ||
      E.titan?.on ||
      (E.cover.story && E.cover.cover.exposed) ||
      E.fire.list.length ||
      pl.y < -1 ||
      !ch?.detail ||
      ch.l.estate ||
      ch.l.valley
    );
  }
  free(p) {
    return (
      !p.room &&
      !p.staff &&
      !p.warden &&
      !p.soldier &&
      !p.kid &&
      !p.six &&
      !p.bike &&
      !p.dog &&
      !p.jog &&
      !p.mayor &&
      !p.star &&
      !p.haul &&
      !p.works &&
      !p.brigade &&
      !p.trapped &&
      !p.errand &&
      !p.scene &&
      !p.caper &&
      !p.mole &&
      !(p.fear > 0) &&
      !(p.talk > 0) &&
      ['walk', 'pause', 'act', 'think'].includes(p.state)
    );
  }
  // The way a pavement runs: a point `t` along it and `n` metres towards the houses.
  line(ch, side, s) {
    const [ox, oz] = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ][side],
      ax = -oz,
      az = ox;
    return (t, n = 0) => [ch.l.x + ox * (R - n) + ax * (s + t), ch.l.z + oz * (R - n) + az * (s + t)];
  }
  // A stretch of pavement with room for all of them, not too near and not too far.
  room(cast) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      all = [...E.chunks.values()].filter(
        (c) =>
          c.detail &&
          !c.l.estate &&
          !c.l.valley &&
          !c.l.civic &&
          !c.l.camp &&
          Math.hypot(c.l.x - pl.x, c.l.z - pl.z) < 75,
      );
    if (!all.length) return null;
    for (let i = 0; i < 40; i++) {
      const ch = pick(all),
        at = this.line(ch, Math.floor(Math.random() * 4), rnd(-14, 11)),
        [x, z] = at(0),
        d = Math.hypot(x - pl.x, z - pl.z);
      if (d < 15 || d > 58) continue;
      const n = L.navOf({ ch, room: null });
      if (
        cast.every(([t, k]) => {
          const [a, b] = at(t, k);
          return isFree(n, a, b) && !E.blocked(a, 0.18, b, 0.3);
        })
      )
        return { ch, at, x, z };
    }
    return null;
  }
  // Somebody for each place: passers-by of the block first, and others who come round the corner.
  people(ch, n) {
    const E = this.E,
      L = E.life,
      pl = E.player,
      out = L.people
        .filter((p) => p.ch === ch && this.free(p))
        .sort(() => Math.random() - 0.5)
        .slice(0, n);
    for (let i = 0; out.length < n && i < 60 && L.people.length < L.max - 4; i++) {
      const s = rnd(-18, 18),
        k = Math.random() < 0.5 ? R : -R,
        w = Math.random() < 0.5,
        q = { x: ch.l.x + (w ? s : k), y: 0.16, z: ch.l.z + (w ? k : s) };
      if (
        Math.hypot(q.x - pl.x, q.z - pl.z) < 14 ||
        (L.inView(q) && E.clear(q.x, 1.4, q.z, pl.x, pl.y + 1.6, pl.z)) ||
        E.blocked(q.x, 0.18, q.z, 0.3)
      )
        continue;
      out.push(Object.assign(L.person({ six: 0 }), q, { ch, dist: Math.hypot(q.x - pl.x, q.z - pl.z) }));
    }
    if (out.length < n) return null;
    for (const p of out) this.take(p);
    return out;
  }
  take(p) {
    if (p.spot) {
      p.spot.used = null;
      p.spot = null;
    }
    if (p.next) {
      p.next.spot && (p.next.spot.used = null);
      p.next = null;
    }
    Object.assign(p, { path: null, then: null, cross: null, fear: 0, act: 'idle', state: 'think', lost: 0 });
  }
  begin(kind) {
    if (this.on) this.drop();
    if (!kind) return false;
    const E = this.E,
      S = SCENES[kind];
    if (kind === 'breakdown') return this.stall();
    const G = this.room(kind === 'wallet' ? [...S.cast, [7, 0]] : S.cast);
    if (!G) return false;
    const cast = this.people(G.ch, S.cast.length);
    if (!cast) return false;
    const o = (this.on = { kind, ...G, cast, t: 0, step: 'come', case: S.cases ? pick(S.cases) : null });
    cast.forEach((p, i) => {
      const [t, n, lt, ln, act] = S.cast[i],
        [x, z] = G.at(t, n),
        [a, b] = G.at(lt, ln);
      p.scene = o;
      p.place = { x, z, yaw: Math.atan2(a - x, b - z), act };
    });
    if (kind === 'lost') {
      const L = this.goals(G);
      if (!L.length) {
        this.drop();
        return false;
      }
      o.goal = pick(L);
    }
    return true;
  }
  // Places somebody could be looking for: a named house a few blocks away.
  goals(G) {
    const E = this.E,
      C = E.CELL,
      out = [];
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++) {
        if (Math.abs(i) + Math.abs(j) < 2) continue;
        const l = E.layoutAt(G.x + i * C, G.z + j * C);
        if (l.estate || l.valley || l.camp) continue;
        for (const b of l.bs || []) {
          const dx = b.x - G.x,
            dz = b.z - G.z,
            q = ((((Math.atan2(dx, -dz) / Math.PI) * 4) % 1) + 1) % 1;
          if (b.name && !['house', 'apartments'].includes(b.use) && (q < 0.3 || q > 0.7))
            out.push({ x: b.x, z: b.z, name: b.name });
        }
      }
    return out;
  }
  // A car in traffic stops for good, and its driver gets out.
  stall() {
    const E = this.E,
      L = E.life,
      pl = E.player,
      C = E.CELL,
      c = L.cars.find((c) => {
        const d = Math.hypot(c.x - pl.x, c.z - pl.z),
          f = ((((c.s / C - 0.5) % 1) + 1) % 1) * C;
        const l = E.chunkAt(c.x, c.z);
        return (
          d > 20 &&
          d < 70 &&
          l?.detail &&
          !l.l.estate &&
          !l.l.valley &&
          ['sedan', 'hatch', 'suv', 'taxi'].includes(c.type) &&
          !c.unit &&
          !c.works &&
          !c.empty &&
          !c.bail &&
          !c.wreck &&
          !c.enemy &&
          !c.way &&
          !c.harm &&
          c.axis &&
          f > 17 &&
          f < C - 17 &&
          c.v > 2
        );
      });
    if (!c) return false;
    const o = (this.on = {
      kind: 'breakdown',
      x: c.x,
      z: c.z,
      ch: E.chunkAt(c.x, c.z),
      cast: [],
      car: c,
      t: 0,
      step: 'come',
      case: pick(SCENES.breakdown.cases),
    });
    c.bail = {
      t: 0,
      left: 1,
      out: 0,
      calm: (p) => {
        if (this.on !== o) return;
        if (!p) {
          this.drop();
          return;
        }
        const [x, z] = p.path.at(-1);
        p.fear = 0;
        p.scene = o;
        p.then = 'scene';
        p.lost = 0;
        p.place = { x, z, yaw: Math.atan2(c.x - x, c.z - z), act: 'look' };
        o.ch = p.ch;
        o.cast = [p];
        o.x = c.x;
        o.z = c.z;
      },
    };
    return true;
  }
  // ---------- Those who take part ----------
  // Life asks here instead of thinking of something itself.
  think(p) {
    const L = this.E.life,
      o = p.scene,
      q = p.place;
    if (o !== this.on || !q) {
      p.scene = p.place = null;
      p.state = 'think';
      p.act = 'idle';
      return;
    }
    if (p.flees) {
      p.fear = 5;
      L.flee(p, this.E.player.x, this.E.player.z);
      if (p.state === 'think') {
        p.state = 'pause';
        p.until = L.t + 0.3;
      }
      return;
    }
    if (Math.hypot(q.x - p.x, q.z - p.z) > 0.5) {
      if (++p.lost > 5) {
        this.drop();
        return;
      }
      L.go(p, q.x, q.z, 'scene');
      return;
    }
    if (q.then) {
      const f = q.then;
      q.then = null;
      f(p);
      if (p.dead || !p.scene) return;
    }
    p.state = 'act';
    p.act = q.act;
    p.want = q.yaw;
    p.until = 1e9;
  }
  get speaker() {
    const o = this.on;
    return o ? o.cast[SCENES[o.kind].speaker || 0] : null;
  }
  there(p) {
    return p.state === 'act' && Math.hypot(p.place.x - p.x, p.place.z - p.z) < 0.7;
  }
  act(p, act, yaw) {
    if (!p || p.dead || p.state === 'down') return;
    p.place.act = act;
    if (yaw !== undefined) p.place.yaw = p.want = yaw;
    if (p.state === 'act') p.act = act;
  }
  say(p, line, s = 5) {
    this.E.speak({ name: p.name, what: SCENES[this.on.kind].name, line }, s);
    p.talk = Math.min(s, 3);
    this.E.sound('voice');
  }
  // Everybody goes back to what they were doing.
  drop() {
    const o = this.on;
    this.on = null;
    if (!o) return;
    for (const p of o.cast) this.let(p);
    if (this.E.cover?.question?.scene === o) this.E.cover.closeQuestion();
    this.rest = rnd(...REST);
  }
  let(p) {
    if (!p || (p.scene !== undefined && p.dead)) return;
    p.scene = p.place = null;
    p.flees = false;
    p.fear = 0;
    delete p.want;
    if (p.state !== 'down' && p.state !== 'beam') {
      p.state = 'think';
      p.path = null;
      p.act = 'idle';
    }
  }
  // ---------- The player ----------
  reach() {
    const o = this.on,
      E = this.E,
      pl = E.player;
    if (!o || o.step === 'come' || o.step === 'end' || E.getVehicle() || E.cover.question) return null;
    if (o.kind === 'wallet' && o.step === 'lies')
      return Math.hypot(o.drop[0] - pl.x, o.drop[1] - pl.z) < 1.9 && Math.abs(pl.y - 0.2) < 1
        ? { what: 'Pick up the wallet' }
        : null;
    const t = E.life.talkTarget(),
      who = t?.scene === o ? t : null;
    if (o.kind === 'thief') {
      const v = o.cast[0],
        q = o.cast[1];
      if (o.step === 'run') {
        if (q.state === 'down')
          return Math.hypot(q.x - pl.x, q.z - pl.z) < 2.6 ? { what: 'Take the bag back', take: true } : null;
        return q.dist < 2.5 ? { what: 'Stop!', stop: true } : null;
      }
      return o.step === 'back' && who === v ? { what: 'About the bag', p: v } : null;
    }
    if (o.kind === 'wallet') return who ? { what: 'About the wallet', p: who } : null;
    if (o.kind === 'breakdown') {
      const c = o.car,
        h = fromCar(c, 0, -c.L / 2 - 0.3);
      return who || Math.hypot(h[0] - pl.x, h[1] - pl.z) < 1.9
        ? { what: SCENES.breakdown.doing + ' · ' + o.case.clue, p: o.cast[0] }
        : null;
    }
    return who ? { what: SCENES[o.kind].doing, p: this.speaker } : null;
  }
  hint() {
    const r = this.reach();
    return r ? 'E · ' + r.what : null;
  }
  interact() {
    const r = this.reach(),
      o = this.on,
      E = this.E;
    if (!r) return false;
    o.met = true;
    if (o.kind === 'wallet' && o.step === 'lies') {
      o.step = 'have';
      E.sound('click');
      E.notify('A wallet. Somebody nearby is patting their pockets.');
      return true;
    }
    if (r.stop) {
      this.caught();
      return true;
    }
    if (r.take) {
      this.bag();
      return true;
    }
    if (o.kind === 'thief' || o.kind === 'wallet') {
      const bag = o.kind === 'thief',
        L = [
          [
            bag ? '“Here is your bag.”' : '“Is this yours?”',
            'good',
            bag
              ? 'My bag! And everything is in it! Even the smaller bag!'
              : 'My wallet! And the picture of the wallet I had before!',
          ],
          [
            bag ? '“I have not seen any bag.”' : '“I have not seen any wallet.”',
            'bad',
            bag
              ? 'You are holding... No. You must be right. I am tired.'
              : 'Oh. Then I shall go on being somebody without one.',
          ],
        ];
      this.ask(
        r.p,
        bag
          ? 'You ran after them! With your legs! Did you...?'
          : 'I had it here. Or here. Have you seen it? It is small and full of me.',
        L,
      );
      return true;
    }
    if (o.kind === 'lost') {
      this.ask(
        r.p,
        'I am looking for ' + o.goal.name + '. My map shows it, but my map is very small, and I am outside.',
        directions(o.goal.x - o.x, o.goal.z - o.z),
      );
      return true;
    }
    this.ask(r.p, o.case.ask, deal(o.case.ways));
    return true;
  }
  ask(p, line, ways) {
    const E = this.E,
      o = this.on;
    p.talk = 20;
    E.cover.question = {
      p,
      scene: o,
      left: 20,
      options: ways.map((w) => w[0]),
      run: (i) => {
        p.talk = 2.5;
        if (this.on === o) this.end(ways[i][1], ways[i][2], p);
      },
    };
    E.speak({ name: p.name, what: SCENES[o.kind].name, line, choices: ways.map((w) => w[0]) }, 20);
    E.sound('voice');
  }
  caught() {
    const o = this.on,
      q = o.cast[1];
    q.flees = false;
    q.fear = 0;
    q.path = null;
    q.place = { x: q.x, z: q.z, yaw: q.yaw, act: 'cheer' };
    q.state = 'act';
    q.act = 'cheer';
    q.until = 1e9;
    this.bag(true);
  }
  bag(up) {
    const o = this.on,
      q = o.cast[1];
    o.step = 'back';
    q.bag = null;
    if (up) {
      this.say(
        q,
        pick([
          'You have caught me. It is a fair catch. In the film I also get a biscuit.',
          'I only took it to see whether somebody would run. You ran beautifully.',
          'Here. I had not thought about what comes after the running.',
        ]),
      );
      o.go = 3;
    } else {
      o.cast.length = 1;
      q.scene = q.place = null;
    }
    this.E.sound('good');
    this.E.notify('You have the bag. Its owner is waiting.');
    const v = o.cast[0];
    this.act(v, 'watchStand');
  }
  end(how, line, p) {
    const E = this.E,
      o = this.on,
      K = o.kind,
      S = SCENES[K],
      C = E.cover,
      T = E.town;
    if (K === 'musician' && how === 'good' && !E.heist.wallet.spend(2)) {
      this.say(p, 'You have no money? Then that was art. Thank you.');
      how = 'odd';
    } else this.say(p, line, 5.5);
    E.heist.saveMoney();
    if (C.story && !C.cover.exposed) {
      if (CALM[how] > 0) C.cover.value = Math.max(0, C.cover.value - CALM[how]);
      else C.cover.add(-CALM[how], 'Said something odd');
    }
    if (p.who && !p.dead) {
      T.bonds.change(p.who.id, how === 'good' ? 16 : how === 'odd' ? 6 : -10, T.now);
      T.touched();
    }
    const keeps = how === 'bad' && (K === 'thief' || K === 'wallet');
    if (keeps) {
      const n = Math.round(rnd(...FIND));
      E.heist.wallet.earn(n);
      E.heist.saveMoney();
      E.notify('You keep it · $' + n);
    }
    if (how === 'good') {
      this.done++;
      const n = Math.round(rnd(...PAY[K]));
      if (n) {
        E.heist.wallet.earn(n);
        E.heist.saveMoney();
        E.notify('Helped · they press $' + n + ' into your hand');
      }
      if (K === 'thief' || K === 'proposal' || K === 'queue' || K === 'wallet') {
        const l = E.layoutAt(o.x, o.z),
          place = l.landmark || l.theme?.name || 'the corner';
        E.paper.log('street', { place, line: NEWS[K].replace('{who}', p.name).replace('{place}', place) }, o.x, o.z);
      }
      E.sound(K === 'proposal' || K === 'queue' ? 'applause' : 'good');
    } else E.sound(how === 'bad' ? 'bad' : 'click');
    this.after(how, p);
    o.step = 'end';
    o.t = 0;
  }
  // How it looks afterwards.
  after(how, p) {
    const o = this.on,
      A = o.cast,
      K = o.kind,
      go = (q) => this.let(q);
    if (K === 'proposal') {
      if (how === 'good') {
        A.forEach((q, i) => this.act(q, i < 2 ? 'dance' : 'clap'));
      } else if (how === 'odd') this.act(A[1], 'kneel');
      else {
        this.act(A[0], 'cough');
        A[2] && this.act(A[2], 'watchStand');
        const q = A[1];
        A.splice(1, 1);
        go(q);
      }
    } else if (K === 'queue' || K === 'polite') {
      if (how === 'good') A.forEach((q) => this.act(q, 'cheer'));
      else if (how === 'bad') A.forEach((q, i) => this.act(q, i % 2 ? 'look' : 'cough'));
    } else if (K === 'musician') {
      if (how !== 'bad') A.slice(1).forEach((q) => this.act(q, how === 'good' ? 'dance' : 'clap'));
      else {
        this.act(A[0], 'cough');
        A.slice(1).forEach((q) => this.act(q, 'watchStand'));
      }
    } else if (K === 'breakdown') {
      if (how === 'good') this.mend(A[0]);
      else this.act(A[0], how === 'odd' ? 'yoga' : 'cough');
    } else this.act(p, how === 'bad' ? 'look' : 'wave');
  }
  // It goes again: the driver walks back to the door, gets in and drives on.
  mend(p) {
    const o = this.on,
      E = this.E,
      L = E.life,
      c = o.car;
    o.mended = true;
    const s = [-1, 1].map((k) => fromCar(c, k * (c.W / 2 + 0.5), 0.1)).find((q) => !E.blocked(q[0], 0.05, q[1], 0.22));
    if (!s) return;
    p.talk = 1.5;
    p.place = {
      x: s[0],
      z: s[1],
      yaw: c.yaw,
      act: 'idle',
      then: () => {
        if (L.cars.includes(c) && c.empty && !c.wreck && E.getVehicle() !== c) {
          L.remove(p);
          c.empty = null;
          c.parked = false;
          c.bail = null;
          c.v = 0;
          c.s = c.axis === 'z' ? c.z : c.x;
          c.stuck = 0;
          L.plan(c);
          E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
        }
        this.drop();
      },
    };
    p.path = [s];
    p.i = 0;
    p.then = 'scene';
    p.state = 'walk';
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      o = this.on,
      pl = E.player,
      L = E.life;
    if (!o) {
      if (!this.calm && (this.rest -= dt) <= 0) {
        this.rest = 8;
        if (!this.refuse()) {
          const k = next(this.last, L.hour, L.rain);
          if (k && this.begin(k)) this.last = k;
        }
      }
      return;
    }
    o.t += dt;
    if (
      o.kind === 'breakdown' &&
      o.cast.length &&
      !o.mended &&
      (o.puff = (o.puff || 0) - dt) <= 0 &&
      o.case.clue.includes('steam')
    ) {
      o.puff = 0.7;
      const h = fromCar(o.car, 0, -o.car.L / 2 + 0.6);
      E.puff(h[0], 1.15, h[1], 0.7, 1);
    }
    if ((this.slow -= dt) > 0) return;
    this.slow = 0.25;
    const far = Math.hypot(o.x - pl.x, o.z - pl.z),
      bad = o.cast.find((p, i) => p.dead || p.scene !== o || (p.state === 'down' && !(o.kind === 'thief' && i === 1)));
    if (o.step === 'end') {
      if (o.t > (o.mended ? 25 : 9)) this.drop();
      return;
    }
    if (
      bad ||
      far > FAR ||
      o.t > (o.met ? LONG * 2 : LONG) ||
      E.atWar ||
      (E.cover.story && E.cover.cover.exposed && o.kind !== 'thief')
    ) {
      this.drop();
      return;
    }
    // Frightened by a shot, or gone after a fright: that was it.
    if (o.cast.some((p) => p.fear > 0 && !p.flees)) {
      this.drop();
      return;
    }
    if (o.step === 'come') {
      if (
        o.kind === 'breakdown'
          ? o.cast.length && this.there(o.cast[0]) && o.car.empty
          : o.cast.every((p) => this.there(p))
      ) {
        o.step = 'wait';
        o.t = 0;
        if (o.kind === 'wallet') {
          const q = o.cast[0],
            [x, z] = o.at(0.7),
            [a, b] = o.at(7),
            [c, d] = o.at(0);
          o.drop = [x, z];
          o.step = 'lies';
          q.lost = 0;
          q.place = { x: a, z: b, yaw: Math.atan2(c - a, d - b), act: 'look' };
          q.state = 'think';
        }
      }
      return;
    }
    if (!o.told && far < 20) {
      o.told = true;
      this.seen++;
      if (o.kind !== 'thief') E.notify(SCENES[o.kind].name);
    }
    if (o.kind === 'thief') this.chase(o);
    if (o.kind === 'breakdown' && (!L.cars.includes(o.car) || !o.car.empty) && !o.mended) {
      const p = o.cast[0];
      this.say(p, 'It goes! It goes very well! It goes without me!');
      this.drop();
    }
  }
  chase(o) {
    const E = this.E,
      [v, q] = o.cast,
      pl = E.player;
    if (
      o.step === 'wait' &&
      ((Math.hypot(v.x - pl.x, v.z - pl.z) < 20 && E.clear(v.x, 1.5, v.z, pl.x, pl.y + 1.6, pl.z)) || o.t > 60)
    ) {
      o.step = 'run';
      o.t = 0;
      q.bag = 'tote';
      q.bagC = q.bagC.clone().setHex(0xc23a5a);
      q.flees = true;
      q.state = 'think';
      this.act(v, 'point');
      E.speak({ name: v.name, what: SCENES.thief.name, line: SCENES.thief.shout }, 4.5);
      E.sound('voice');
      v.place.yaw = Math.atan2(q.x - v.x, q.z - v.z);
    }
    if (o.step === 'run') {
      v.want = v.place.yaw = Math.atan2(q.x - v.x, q.z - v.z);
      if (q.state === 'act' || (q.state === 'pause' && !q.path)) q.state = 'think';
      if (q.state !== 'down' && (o.t > 60 || q.dist > 70)) {
        E.notify('The bag is gone, and so is whoever took it');
        this.drop();
      }
    }
    if (o.go && (o.go -= 0.25) <= 0) {
      o.go = 0;
      o.cast.length = 1;
      this.let(q);
    }
  }
  // What lies about: a wallet, a guitar case, a very small box.
  draw(L, m) {
    const o = this.on;
    if (!o || o.step === 'come') return;
    const put = (x, z, f) => {
      m.makeRotationY(o.cast[0]?.place?.yaw || 0);
      m.setPosition(x, 0.17, z);
      f(m);
    };
    if (o.kind === 'wallet' && o.step === 'lies')
      put(...o.drop, (m) => {
        L.prim('box', m, 0, 0.015, 0, 0.13, 0.025, 0.1, 0x5a3320);
        L.prim('box', m, 0.01, 0.03, 0, 0.09, 0.008, 0.07, 0x7fa06a);
      });
    if (o.kind === 'musician')
      put(...o.at(0.95, 0), (m) => {
        L.prim('box', m, 0, 0.05, 0, 0.95, 0.09, 0.36, 0x1d1a18);
        L.prim('box', m, 0, 0.098, 0, 0.87, 0.01, 0.29, 0x9c2f3a);
        for (let i = 0; i < 7; i++)
          L.prim('cyl', m, Math.sin(i * 2.4) * 0.3, 0.108, Math.cos(i * 4.1) * 0.1, 0.035, 0.008, 0.035, 0xe0c050);
      });
  }
  // For the map.
  get mark() {
    const o = this.on;
    if (!o || o.step === 'come' || o.step === 'end') return null;
    const p =
      o.kind === 'thief' && o.step === 'run'
        ? o.cast[1]
        : o.kind === 'wallet' && o.step === 'lies'
          ? { x: o.drop[0], z: o.drop[1] }
          : o.cast[0] || o;
    return { x: p.x, z: p.z };
  }
}
