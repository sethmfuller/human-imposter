// What people do when something has happened in the street: one calls for help, one kneels down, some film it, the rest stand around and know better. They make way for the ambulance, and drivers slow down to look.
// ring(), parts(), aside() and SAYS are pure. The people are ordinary passers-by with p.scene and p.caper (life.js), given back when there is nothing left to see.
import { isFree } from './nav.js';
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)];
export const CROWD = 9,
  LANE = 2.1,
  CALL = 5; // how many at most; half as wide as the way they leave free; seconds on the phone
// What there is to see: how far it is noticed, how long it holds them, and whether somebody needs help.
export const EVENTFUL = {
  hurt: { far: 30, last: 150, help: true },
  crash: { far: 36, last: 40 },
  bump: { far: 20, last: 60 },
  blast: { far: 44, last: 45 },
};
export const SAYS = {
  call: {
    hurt: [
      'Hello? Somebody is lying down here. No, on purpose I do not think so.',
      'Emergency? One resident, horizontal. Please bring the long bed.',
      'Hello, yes, they have stopped standing. Come quickly.',
    ],
    crash: ['Hello? Two cars have become one car.', 'Yes, hello, a car has been folded.'],
    bump: ['Hello? They are shouting politely. Should I be worried?'],
    blast: ['Hello? Something went off. No, not the milk.'],
  },
  help: [
    'Stay with me. I have read the first page of a book about this.',
    'Do not get up. Or do. I am not a doctor.',
    'Breathe in. Now the other one.',
    'Your hearts are both going. That is a good sign.',
  ],
  film: [
    'Can you move a little? You are in my picture.',
    'This is going straight on Blink.',
    'Could it happen again? I was not recording.',
  ],
  hurt: [
    'Give them some air. They like it.',
    'Is it a game? Do we lie down too?',
    'I saw nothing, and I saw it very clearly.',
    'Somebody should do something. I am watching.',
    'Poor thing. At least the pavement is clean.',
  ],
  crash: [
    'I told them wheels were a bad idea.',
    'It was shorter yesterday. No, longer.',
    'Nobody look. Is everybody looking?',
    'That will not polish out.',
  ],
  bump: [
    'I say the blue one is right. There is no blue one.',
    'They have been at it for a minute. It is very good.',
    'Somebody should write this down.',
  ],
  blast: ['Was that thunder? Indoors?', 'My ears are ringing. Shall I answer?', 'That wall was there this morning.'],
  part: ['Make way, make way! Professionals!', 'Step back. No, further. That is too far.'],
  end: ['Well. That was that.', 'Right. I have a kettle on.', 'Same time tomorrow?', 'I shall tell everybody.'],
};
// Places to stand around something at 0,0: n of them, loosely in a ring, none nearer than r.
export function ring(n, r = 3, turn = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = turn + i * 2.39996,
      d = r + 0.45 * Math.sqrt(i) + (i % 3) * 0.28;
    out.push([Math.sin(a) * d, Math.cos(a) * d]);
  }
  return out;
}
// Who does what, in the order in which they arrive.
export const parts = (kind, i) =>
  i === 0 ? 'call' : EVENTFUL[kind].help && i === 1 ? 'help' : i % 3 === 2 ? 'film' : 'look';
// Whoever stands in the way between a and b steps aside: where to, or null.
export function aside(p, a, b, w = LANE) {
  const x = b[0] - a[0],
    z = b[1] - a[1],
    l = Math.hypot(x, z) || 1,
    u = ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / l,
    v = (-(p[0] - a[0]) * z + (p[1] - a[1]) * x) / l;
  if (u < -w || u > l + w || Math.abs(v) >= w) return null;
  const k = (v < 0 ? -1 : 1) * (w + 0.35) - v;
  return [p[0] - (z / l) * k, p[1] + (x / l) * k];
}
export class Onlookers {
  constructor(E) {
    this.E = E;
    this.list = [];
    this.slow = 0;
    this.calm = location.hash === '#dev';
  }
  reset() {
    for (const s of this.list) for (const p of s.crowd) if (!p.dead && p.scene === this) this.let(p);
    this.list = [];
  }
  get closed() {
    const E = this.E;
    return this.calm || E.atWar || !!E.flight?.on || !!E.fold?.on || E.player.y < -3;
  }
  // Something has happened. of: whoever or whatever it is about (a person, a car, an argument).
  see(kind, x, z, of = null) {
    const E = this.E;
    if (this.closed || Math.hypot(x - E.player.x, z - E.player.z) > 90) return null;
    const ch = E.chunkAt(x, z);
    if (!ch?.detail || ch.l.estate || ch.l.valley) return null;
    const o = this.list.find((s) => Math.hypot(s.x - x, s.z - z) < 9);
    if (o) {
      if (kind === 'hurt' && o.kind !== 'hurt') Object.assign(o, { kind, of, x, z, t: 0, called: false });
      return o;
    }
    if (this.list.length > 3) return null;
    const s = {
      kind,
      x,
      z,
      of,
      ch,
      t: 0,
      turn: Math.random() * 6.28,
      crowd: [],
      n: 0,
      called: false,
      wait: kind === 'bump' ? 1 : rnd(1.5, 3.5),
      line: rnd(3, 6),
    };
    this.list.push(s);
    return s;
  }
  // Whether an ambulance would already know: once somebody has called, or after a while in any case.
  told(p) {
    const s = this.list.find((s) => s.kind === 'hurt' && Math.hypot(s.x - p.x, s.z - p.z) < 12);
    return !s || s.called || s.t > 25;
  }
  over(s) {
    const L = this.E.life,
      o = s.of;
    if (s.t > EVENTFUL[s.kind].last) return true;
    if (s.kind === 'hurt') {
      if (o.dead || (o.state !== 'down' && o.state !== 'beam'))
        return !L.people.some(
          (p) => p.state === 'down' && !p.dead && Math.hypot(p.x - s.x, p.z - s.z) < 8 && (s.of = p),
        );
      return false;
    }
    return s.kind === 'crash' ? !L.cars.includes(o) : s.kind === 'bump' ? !this.E.drivers.jobs.includes(o) : false;
  }
  // One more who has seen it and has the time.
  join(s) {
    const E = this.E,
      L = E.life,
      far = EVENTFUL[s.kind].far;
    if (s.crowd.length >= CROWD) return;
    let best = null,
      min = far;
    for (const p of L.people) {
      if (p.ch !== s.ch || !E.scenes.free(p) || p.gawk || p.after > L.t) continue;
      const d = Math.hypot(p.x - s.x, p.z - s.z);
      if (d < min && E.clear(p.x, p.y + 1.4, p.z, s.x, 1.2, s.z)) {
        min = d;
        best = p;
      }
    }
    if (!best && s.crowd.length < 5) best = E.scenes.people(s.ch, 1)?.[0]; // round the corner, if the street is empty
    if (!best) return;
    const role = parts(s.kind, s.n),
      at = this.place(s, best, role);
    if (!at) return;
    s.n++;
    const p = best;
    E.scenes.take(p);
    Object.assign(p, {
      scene: this,
      caper: true,
      sight: s,
      role2: role,
      at,
      step: 'come',
      pace0: p.speed,
      speed: Math.max(p.speed, 1.35) * 1.4,
    });
    s.crowd.push(p);
    if (role === 'help') E.services.walk(p, at[0], at[1], s.ch);
    else L.go(p, at[0], at[1], 'look');
  }
  place(s, p, role) {
    const E = this.E,
      L = E.life,
      nav = L.navOf({ ch: s.ch, room: null }),
      C = s.ch.l,
      way = this.way(s);
    if (role === 'help') {
      const d = Math.hypot(p.x - s.x, p.z - s.z) || 1;
      for (const k of [0, 1.2, -1.2, 2.4]) {
        const a = Math.atan2(p.x - s.x, p.z - s.z) + k,
          x = s.of.x + Math.sin(a) * 0.85,
          z = s.of.z + Math.cos(a) * 0.85;
        if (!E.blocked(x, 0.2, z, 0.25)) return [x, z];
      }
      return null;
    }
    for (const [a, b] of ring(34, s.kind === 'crash' ? 3.6 : s.kind === 'bump' ? 3.2 : 2.7, s.turn)) {
      const x = s.x + a,
        z = s.z + b;
      if (
        Math.max(Math.abs(x - C.x), Math.abs(z - C.z)) > 20.3 ||
        !isFree(nav, x, z) ||
        E.blocked(x, 0.2, z, 0.3) ||
        s.crowd.some((q) => Math.hypot(q.at[0] - x, q.at[1] - z) < 0.95) ||
        (way && aside([x, z], ...way))
      )
        continue;
      return [x, z];
    }
    return null;
  }
  // The line between the ambulance and whoever it is for, while it is there.
  way(s) {
    const j = this.E.services.job;
    return s.kind === 'hurt' && j && j.state !== 'come' && Math.hypot(j.c.x - s.x, j.c.z - s.z) < 30
      ? [this.E.services.rear(j.c), [s.x, s.z]]
      : null;
  }
  think(p) {
    const E = this.E,
      L = E.life,
      s = p.sight;
    if (!s || p.fear > 0 || !this.list.includes(s)) {
      this.let(p);
      return;
    }
    if (p.legs?.length) return E.services.leg(p);
    p.yaw = Math.atan2(s.x - p.x, s.z - p.z);
    p.want = p.yaw;
    p.state = 'act';
    if (p.step === 'come') {
      p.step = 'look';
      if (p.role2 === 'call') {
        p.act = 'phone';
        p.until = L.t + CALL;
        this.say(p, pick(SAYS.call[s.kind]));
        return;
      }
      if (p.role2 === 'help' && Math.hypot(p.x - s.of.x, p.z - s.of.z) < 2.4) {
        p.act = 'kneel';
        p.until = L.t + 200;
        this.say(p, pick(SAYS.help));
        return;
      }
    }
    if (p.role2 === 'call' && !s.called) {
      s.called = true;
    }
    p.act = p.role2 === 'film' ? 'photo' : pick(['listen', 'listen', 'point', 'gesture', 'idle']);
    p.until = L.t + (p.role2 === 'film' ? rnd(12, 25) : rnd(4, 9));
    if (p.act === 'point') p.until = L.t + 2.5;
  }
  say(p, line) {
    this.E.drivers.say(p, line);
  }
  let(p) {
    Object.assign(p, {
      scene: null,
      caper: null,
      sight: null,
      legs: null,
      role2: null,
      speed: p.pace0 || p.speed,
      after: this.E.life.t + 60,
    });
    if (p.state !== 'down' && !p.dead) {
      p.state = 'think';
      p.path = null;
      p.act = 'idle';
    }
  }
  // How fast a driver goes past: everybody looks.
  gape(c) {
    return this.list.some((s) => s.t > 2 && Math.hypot(s.x - c.x, s.z - c.z) < 13) ? 0.55 : 1;
  }
  // The paramedics are here.
  part(s, way) {
    let said = false;
    for (const p of s.crowd) {
      const help = p.act === 'kneel';
      if (help) {
        const j = this.E.services.job;
        if (Math.hypot(j.hands[0]?.x - p.x, j.hands[0]?.z - p.z) > 4.5) continue;
        p.role2 = 'look';
      }
      const to = help ? this.place(s, p, 'look') : aside(p.at, ...way);
      if (!to || this.E.blocked(to[0], 0.2, to[1], 0.28)) continue;
      p.at = to;
      p.path = [to];
      p.i = 0;
      p.then = null;
      p.state = 'walk';
      p.act = 'idle';
      if (!said && !s.said) {
        said = s.said = true;
        this.say(p, pick(SAYS.part));
      }
    }
  }
  update(dt) {
    const L = this.E.life;
    for (const s of this.list) s.t += dt;
    if ((this.slow -= dt) > 0 || !this.list.length) return;
    this.slow = 0.6;
    for (const s of this.list.slice()) {
      s.crowd = s.crowd.filter((p) => !p.dead && p.sight === s && p.state !== 'down');
      if (s.kind === 'hurt' && s.of.state === 'down') {
        s.x = s.of.x;
        s.z = s.of.z;
      }
      if (this.closed || this.over(s)) {
        this.list.splice(this.list.indexOf(s), 1);
        const w = pick(s.crowd);
        if (w) this.say(w, pick(SAYS.end));
        for (const p of s.crowd) this.let(p);
        continue;
      }
      if (s.t > s.wait && (s.wait = s.t + rnd(0.6, 2.2))) this.join(s);
      const way = this.way(s);
      if (way) this.part(s, way);
      if ((s.line -= 0.6) < 0) {
        s.line = rnd(7, 13);
        const p = pick(s.crowd.filter((p) => p.state === 'act' && p.role2 !== 'call'));
        if (p) this.say(p, pick(p.role2 === 'help' ? SAYS.help : p.role2 === 'film' ? SAYS.film : SAYS[s.kind]));
      }
    }
  }
}
