// The mayor's daily address. Late in the morning residents gather before City Hall; at noon the bell rings and the mayor speaks from the top of the stairs.
// Pure: SPEECHES, moment(), assembling(). Address runs it in the world: lectern, crowd, applause, subtitles, and what happens to somebody who does not clap.
import { RULED } from '../invasion/reign.js';
export const GATHER = 11.6,
  START = 12.15,
  LATEST = 13; // hours; a game hour is a minute
const SETTLE = 2,
  CLAP = 4.4,
  EVERY = 2; // seconds before the first line; seconds of applause after every second line
export const SPEECHES = [
  [
    'Citizens! Humans! Friends who are also humans!',
    'I stand before you on two legs, as is usual.',
    'The council has studied Tuesday. It will be kept, but watched.',
    'Unemployment is at zero. Everybody has been given something to hold.',
    'The fountain ran all night, and nobody drank from it. I am so proud.',
    'Go home, or to work, or to the place with the beans. Good noon!',
  ],
  [
    'Good noon! It is noon, and it is good. We have checked both.',
    'Some of you ask: why do we queue? Because they queued. And they were happy, or at least in a line.',
    'Yesterday eleven of you said "ouch" at the correct moment.',
    'The pigeons remain. We have asked them politely.',
    'A child asked me when they are coming back. I said: soon. Then I stood in my office for a while.',
    'Keep the lights on and the lawns short. That is all we were asked to do.',
  ],
  [
    'My fellow persons! I have a paper. It says: "Smile here." There.',
    'The buses ran on time today. Nobody was in them, but they were very punctual.',
    'I have cut a ribbon. It was a good ribbon. It has been replaced.',
    'To whoever left flowers at the statue: it has three arms, and it could not hold them. We are looking into a fourth.',
    'Remember: the hat goes on the head, and the soup does not.',
    'Thank you. You may now make the hand noise.',
  ],
  [
    'Dear neighbours! I shall be brief. I have practised being brief for nine hours.',
    'The Office of Normal Behaviour reports that behaviour was normal.',
    'Umbrellas are for rain. This was voted on. It was close.',
    'There are rumours of a real human among us. Please do not stare. If it is true, offer them a chair.',
    'I mean: report them! And then the chair.',
    'Long live the city, and whoever it belongs to!',
  ],
];
// After an invasion that failed.
export const GLOAT = [
  [
    'Citizens! We have won! I am told there was a war.',
    'General Vorn has written this part. It says: "I was magnificent."',
    'Some humans came to visit. They were asked to leave, and did not, and then did.',
    'Several of them are staying in the Guest House. They like the soup. They have not said so.',
    'The sky is back on. Please do not touch it.',
    'If you see a human, be kind, and tell everybody at once. Thank you. We are safe.',
  ],
];
const reading = (s) => Math.max(3.4, 1.4 + s.length * 0.052);
// What happens t seconds into a speech: {line, clap}, with line -1 before the first one, or null once it is over.
export function moment(lines, t) {
  if ((t -= SETTLE) < 0) return { line: -1, clap: false };
  for (let i = 0; i < lines.length; i++) {
    if ((t -= reading(lines[i])) < 0) return { line: i, clap: false };
    if (i % EVERY === EVERY - 1 && (t -= CLAP) < 0) return { line: i, clap: true };
  }
  return null;
}
export const lasts = (lines) =>
  SETTLE + lines.reduce((a, s) => a + reading(s), 0) + Math.floor(lines.length / EVERY) * CLAP;
// Once a day by itself; whenever City Hall is open if somebody has to see it for a mission.
export const invited = (h) => h >= 8.5 && h < 17;
export const assembling = (h) => h >= GATHER && h < LATEST;
const LISTEN = 30,
  EARSHOT = 45,
  FEW = 12; // metres for subtitles and for the voice; how many come when it rains

export class Address {
  constructor(E, life) {
    this.E = E;
    this.life = life;
    this.state = 'off';
    this.done = false;
    this.ch = null;
    this.last = -1;
    this.was = null;
    this.toll = 0;
    this.wait = 0;
  }
  get open() {
    return this.state !== 'off';
  }
  // Where the mayor has to be now, or null: [x, z, yaw].
  stand() {
    return this.open ? this.ch.podium.at : null;
  }
  close() {
    const pl = this.E.player;
    return Math.hypot(pl.x, pl.z - this.E.CELL);
  }
  near() {
    const pl = this.E.player,
      [x, z] = this.ch.podium.at;
    return Math.hypot(pl.x - x, pl.z - z);
  }
  // How well the player hears it: walls keep it out.
  heard(d) {
    const b = this.E.insideBuilding();
    return (
      (!b || b.ch === this.ch ? 1 : 0) * this.E.openAir() * (d < EARSHOT ? this.E.nearness(...this.ch.podium.at) : 0)
    );
  }
  // Among the crowd, on foot.
  among() {
    const E = this.E,
      pl = E.player,
      [x, z] = this.ch.podium.at,
      dz = pl.z - z;
    return !E.getVehicle() && !E.rides.on && pl.y < 1 && Math.abs(pl.x - x) < 8.5 && dz < -2.3 && dz > -8.6;
  }
  // Put out or cleared away; whatever happened to it, tomorrow's is a new one. Never put down on top of the player.
  lectern(on) {
    const E = this.E,
      p = this.ch.podium.p,
      pl = E.player;
    if (p.occupied === !on || (on && pl.y < 3 && Math.hypot(pl.x - p.x, pl.z - p.z) < 1.1)) return;
    p.occupied = false;
    if (!p.alive) E.setAlive(p, true, false);
    p.occupied = !on;
    for (const e of p.entries) E.place(e);
    this.life.dirty(this.ch);
  }
  update(dt, hour, rain) {
    const E = this.E,
      ch = E.chunks.get('0,1');
    this.bell(dt, hour, ch);
    if (hour < GATHER) this.done = false;
    const asked = E.cover.story && E.cover.mission.kind === 'applaud';
    if (this.again > 0) this.again -= dt;
    if (this.open && (ch !== this.ch || !ch.detail)) {
      this.state = 'off';
      this.ch = null;
    } // unloaded: it starts again when the player returns in time
    if (!ch?.detail || !ch.podium) return;
    if (!this.open) {
      const daily = !this.done && assembling(hour);
      if (!daily && !(asked && invited(hour) && !(this.again > 0) && this.close() < 70)) return;
      this.extra = !daily;
      this.ch = ch;
      this.state = 'gather';
      const m = this.mayor();
      if (m?.state === 'act') m.until = 0;
      if (this.near() < 90)
        E.notify(
          this.extra ? 'The mayor has found one more speech · City Hall' : 'The mayor speaks at City Hall at noon',
        );
    }
    if (this.extra ? hour < 8 || hour > 19 : hour < GATHER || hour > 14.5) return this.end();
    const m = this.mayor();
    if (m?.state === 'down') return this.end(true);
    if (this.life.people.some((p) => p.spot?.crowd && p.state === 'act' && p.fear > 0) || this.alarm)
      return this.end(true);
    this.fill(dt, rain);
    if (this.state === 'gather') this.lectern(true);
    if (this.state === 'gather') {
      if (
        m?.podium &&
        m.state === 'act' &&
        (this.extra ? this.crowd().filter((p) => p.state === 'act').length >= FEW : hour >= START)
      ) {
        this.state = 'speak';
        this.t = 0;
        this.line = -1;
        this.clap = false;
        const S = E.war.gloat ? GLOAT : E.reign.on ? RULED : SPEECHES;
        if (E.war.gloat) {
          E.war.gloat = false;
          E.saveWar();
        }
        let i;
        do i = Math.floor(Math.random() * S.length);
        while (i === this.last && S.length > 1);
        this.last = i;
        this.speech = S[i];
        if (!this.extra) E.paper.log('speech', { line: (S[i].lines || S[i])[0] }, 0, E.CELL);
      } else if (!this.extra && hour >= LATEST) this.end();
      return;
    }
    if (!m) return this.end();
    this.t += dt;
    const now = moment(this.speech, this.t);
    if (!now) return this.end();
    const d = this.near(),
      loud = this.heard(d);
    if (now.line !== this.line) {
      this.line = now.line;
      const s = this.speech[now.line];
      if (d < LISTEN && loud > 0.1)
        E.caption({ name: m.name, what: 'Speaking to the city', line: s, loud }, reading(s) + 0.4);
    }
    m.speaking = now.line >= 0 && !now.clap;
    if (now.clap !== this.clap) {
      this.clap = now.clap;
      if (now.clap) {
        if (loud > 0.05) E.sound('applause', loud);
        this.present = this.among();
        this.joined = false;
        if (this.present && E.cover.story && !this.told) {
          this.told = true;
          E.notify('Everybody claps · hold Q to join in');
        }
      } else if (this.joined) E.cover.advance('applaud');
      else if (this.present) E.cover.event('silent', E.player.x, E.player.z);
    }
    if (this.clap) {
      this.present &&= this.among();
      this.joined ||= this.present && !!E.cover.mimicking;
    }
    for (const p of this.crowd())
      if (p.state === 'act')
        p.act = !this.clap ? 'listen' : p.seed % 7 < 1 ? 'cheer' : p.seed % 7 < 1.6 ? 'wave' : 'clap';
  }
  mayor() {
    return this.life.people.find((p) => p.mayor);
  }
  crowd() {
    return this.life.people.filter((p) => p.spot?.crowd);
  }
  // People come from the pavement, from inside City Hall, and round the corner. Where nobody is looking they are simply there.
  fill(dt, rain) {
    const L = this.life,
      E = this.E,
      ch = this.ch,
      pl = E.player;
    for (const p of this.crowd()) if (p.state === 'act') p.until = L.t + 60;
    if ((this.wait -= dt) > 0) return;
    this.wait = 0.35;
    for (let n = 0; n < 3; n++) {
      if (rain && this.crowd().length >= FEW) return;
      const s = ch.crowd.find((s) => !s.used);
      if (!s) return;
      if (Math.hypot(s.x - pl.x, s.z - pl.z) > 18 && !L.inView(s)) {
        if (L.people.length > L.max - 6) return;
        const p = L.person({ six: 0 });
        p.ch = ch;
        p.x = s.x;
        p.z = s.z;
        p.dist = Math.hypot(s.x - pl.x, s.z - pl.z);
        L.occupy(p, s);
        continue;
      }
      let best = null,
        bd = 1e9;
      for (const p of L.people) {
        if (
          p.ch !== ch ||
          p.staff ||
          p.warden ||
          p.guard ||
          p.star ||
          p.mayor ||
          p.dog ||
          p.bike ||
          p.works ||
          p.still ||
          p.jog ||
          p.next ||
          p.spot?.crowd ||
          p.talk > 0 ||
          p.fear > 0 ||
          !['walk', 'pause', 'act'].includes(p.state) ||
          (p.room && p.room.b.use !== 'cityhall')
        )
          continue;
        const d = Math.hypot(p.x - s.x, p.z - s.z);
        if (d < bd) {
          bd = d;
          best = p;
        }
      }
      if (!best) {
        if (L.people.length > L.max - 6) return;
        for (let i = 0; i < 8 && !best; i++) {
          const k = Math.random() < 0.5 ? 1 : -1,
            q = { x: ch.l.x + k * 19.4, y: 0.16, z: ch.l.z - 10 + Math.random() * 28 };
          if (L.inView(q) || Math.hypot(q.x - pl.x, q.z - pl.z) < 9) continue;
          best = L.person({ six: 0 });
          best.ch = ch;
          best.x = q.x;
          best.z = q.z;
          best.y = 0.16;
          best.dist = Math.hypot(q.x - pl.x, q.z - pl.z);
        }
        if (!best) return;
      }
      if (best.state === 'act' && best.spot) {
        best.x = best.spot.ax;
        best.z = best.spot.az;
      }
      best.room = null;
      best.cross = null;
      best.act = 'idle';
      L.toSpot(best, s);
      return; // one at a time where the player can see it
    }
  }
  // broken: something frightened them.
  end(broken = false) {
    const L = this.life,
      m = this.mayor();
    this.lectern(false);
    this.state = 'off';
    if (!this.extra) this.done = true;
    this.again = 30;
    this.alarm = false;
    if (m) {
      m.speaking = false;
      if (m.state === 'act') m.until = broken ? L.t + 3 : L.t + 1.5;
      if (broken && m.podium && m.state === 'act' && this.near() < LISTEN && this.heard(this.near()) > 0.1)
        this.E.caption(
          { name: m.name, what: 'Speaking to the city', line: 'Remain normal! Everybody, please remain normal!' },
          4,
        );
    }
    for (const p of this.crowd()) {
      if (p.state === 'act') {
        p.act = 'idle';
        p.until = L.t + Math.random() * 7;
      } else {
        p.spot.used = null;
        p.spot = null;
        if (p.state === 'plan' || p.state === 'walk' || p.state === 'settle') p.state = 'think';
      }
    }
    for (const s of this.ch.crowd) if (typeof s.used === 'string') s.used = null;
  }
  // An explosion or a shot nearby.
  fright(x, z, r) {
    if (this.open && Math.hypot(x - this.ch.podium.at[0], z - this.ch.podium.at[1]) < r + 8) this.alarm = true;
  }
  // Twelve o'clock from the tower.
  bell(dt, hour, ch) {
    if (this.was !== null && this.was < 12 && hour >= 12 && hour - this.was < 0.05) this.toll = 12;
    this.was = hour;
    if (this.toll > 0 && (this.ring = (this.ring || 0) - dt) <= 0) {
      this.ring = 1.5;
      this.toll--;
      const pl = this.E.player,
        d = Math.hypot(pl.x, pl.z - this.E.CELL);
      if (d < 160 && ch?.parts?.find((p) => p.id === '0,1:hall/tower.belfry#0')?.alive)
        this.E.sound('toll', this.E.nearness(0, this.E.CELL) * this.E.openAir(), [0, this.E.CELL]);
    }
  }
}
