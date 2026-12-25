// The radio in the car. Every station goes on whether somebody listens or not, so switching over lands in the middle of something.
// STATIONS, playlist(), onAir(), news() and tuneTo() are pure and tested in tests/. Radio plays the songs (tunes.js), lets the hosts talk, and shows what is on.
import { STYLES, compose, bar, Band } from './tunes.js';
// talk: what the host says between two songs. songs: titles, and who claims to have made them.
export const STATIONS = [
  {
    id: 'hum',
    name: 'Hum',
    fm: '91.5',
    style: 'slow',
    host: 'Dorothy',
    about: 'Slow songs for people who are sitting down.',
    songs: [
      ['Both Of My Hands', 'The Regular Family'],
      ['I Too Was Once A Child', 'Alan'],
      ['Rain (It Is Water)', 'Quiet Neighbour'],
      ['My Chair, My Chair', 'Dorothy’s Cousin'],
      ['Blinking In Turns', 'The Eyelids'],
      ['Soup For One', 'Alan'],
      ['Warm Inside, As Intended', 'The Regular Family'],
      ['The Wall And Me', 'Quiet Neighbour'],
    ],
    talk: [
      [
        'That was a song. It had a beginning, and I was there for the end.',
        'If you are sad, this is the station. If you are not, wait a little.',
      ],
      [
        'A listener asks what the words mean. There are none. That is what makes it so personal.',
        'Here is another without them.',
      ],
      ['I am told humans hum when they are content. I have hummed since Tuesday. Nothing yet.'],
      ['Please remember to breathe while listening. Both ways.'],
      ['This next one makes me feel something in my left knee. I believe it is called nostalgia.'],
      ['It is getting late, or early. The radio does not have a window.'],
      ['I once played this at a party. Everybody sat down. A triumph.'],
    ],
  },
  {
    id: 'forward',
    name: 'Radio Forward',
    fm: '96.3',
    style: 'drive',
    host: 'Chip Velocity',
    about: 'Fast music for going from one place to the next one.',
    songs: [
      ['Red Means Later', 'Turbo Greg'],
      ['Seat Belt Heart', 'Lane Change'],
      ['Forty Kilometres Per Hour', 'Chip Velocity'],
      ['Night Parking', 'Turbo Greg'],
      ['Indicate (Left Mix)', 'Lane Change'],
      ['My Car Knows My Name', 'The Mirrors'],
      ['Tunnel, Then No Tunnel', 'Lane Change'],
      ['Reverse Is Also A Direction', 'The Mirrors'],
    ],
    talk: [
      ['You are listening to Radio Forward! Are you moving? Then it is working!'],
      ['I am Chip Velocity! I have never driven a car! They will not let me!'],
      ['That song has a hundred and something beats per minute! I counted, and then I had to lie down!'],
      ['Keep both hands on the wheel! If you have more, keep those on your knees!'],
      ['A driver writes: I listen to you while parked. Sir! What are you doing!'],
      ['Coming up: more! And after that, the same amount again!'],
      ['The road is long! That is because they put the pieces one behind the other!'],
    ],
  },
  {
    id: 'floors',
    name: 'Between Floors',
    fm: '101.1',
    style: 'lounge',
    host: 'Mr. Penrose',
    about: 'The finest music humans made: the kind that plays in lifts.',
    songs: [
      ['Third Floor, Haberdashery', 'The Doors Are Closing'],
      ['Please Hold', 'Trio For Two'],
      ['Your Call Is Important', 'Trio For Two'],
      ['Going Up (Gently)', 'The Doors Are Closing'],
      ['A Plant In The Lobby', 'Marble & Brass'],
      ['Mezzanine', 'Marble & Brass'],
      ['You Are Next In Line', 'Trio For Two'],
      ['Stairs Are Also Available', 'The Doors Are Closing'],
    ],
    talk: [
      ['Of all their art, they chose this for the small rooms where nobody speaks. One understands why.'],
      ['That recording was made in an actual lift. It was stuck. You can hear the acceptance.'],
      ['A museum has asked for our whole collection. We have asked them to hold.'],
      ['Notice how the melody goes nowhere, and then opens its doors.'],
      ['I play this for my plants. They have reached the fourth floor.'],
      ['We shall now be silent for a moment, as is the custom between floors.', 'Thank you.'],
    ],
  },
  {
    id: 'barn',
    name: 'Hay',
    fm: '104.9',
    style: 'barn',
    host: 'Buck',
    about: 'Songs about animals the singers have not met.',
    songs: [
      ['The Cow Is Bigger Than I Was Told', 'Buck And The Bucks'],
      ['I Bought A Hat', 'Tall Wendell'],
      ['Fence', 'Tall Wendell'],
      ['My Dog Has Left With My Truck', 'Buck And The Bucks'],
      ['Dust On The Other Dust', 'The Gate Is Open'],
      ['Corn, In Rows', 'The Gate Is Open'],
      ['Hello, Horse', 'Tall Wendell'],
      ['Waltz For A Tractor', 'Buck And The Bucks'],
    ],
    talk: [
      ['Howdy. That is a word. I have looked it up, and there was nothing under it.'],
      ['I wrote that one about a goat I saw from a train. We made eye contact. It has moved on. I have not.'],
      ['They say you can take the person out of the country. Nobody has said where to put them.'],
      ['My boots are new. I keep them in dust, so they are ready.'],
      ['If your truck has broken down, sing to it. If it has not, sing to it anyway, so it knows you.'],
      ['A real cowhand rises at five. I rise at five. Then I ask myself what the cow wants.'],
    ],
  },
  {
    id: 'both',
    name: 'Both Songs',
    fm: '107.7',
    record: true,
    host: 'The Machine',
    about: 'They own two records, and they are proud of them.',
    songs: [
      ['Bounce', 'Both Songs'],
      ['Level Up', 'Both Songs'],
    ],
    files: ['bounce', 'levelup'],
    talk: [
      ['That was the one. Next: the other one.'],
      ['You have asked for a third song. We have discussed it. No.'],
      ['Voted best station by the people who work here. It is a machine.'],
      ['Both songs. All day. You always know where you are.'],
    ],
  },
  {
    id: 'facts',
    name: 'Fact Radio',
    fm: '88.0',
    talkOnly: true,
    host: 'Marjorie Plain',
    about: 'News, weather and traffic. Everything on it has happened, or will be said to have.',
    songs: [],
    talk: [],
  },
];
export const TALK = [7, 3],
  GAP = 1.2,
  SAY = 6.5; // seconds a host speaks before and after a line; silence; seconds for one line
const KEY = 'human-imposter-radio-v1',
  SOUND = 0.55,
  AHEAD = 0.35,
  $ = (id) => document.getElementById(id);
const made = new Map();
// What a station sends, over and over: songs with somebody talking between them. lengths: of recorded songs, in seconds.
export function playlist(S, lengths = {}) {
  if (made.has(S.id) && !S.record) return made.get(S.id);
  const L = [];
  let at = 0,
    k = 0;
  const seed = S.id.charCodeAt(0) * 13 + S.id.length;
  S.songs.forEach(([title, by], i) => {
    const song = S.record ? null : compose(S.style, seed + i * 3),
      d = S.record ? lengths[S.files[i]] || 120 : song.length + 2.5;
    L.push({ kind: 'song', title, by, song, file: S.files?.[i], from: at, to: at + d });
    at += d + GAP;
    const say = S.talk[k++ % S.talk.length],
      n = say.length * SAY;
    L.push({ kind: 'talk', lines: say, from: at, to: at + n });
    at += n + GAP;
  });
  const P = { list: L, total: at };
  if (!S.record) made.set(S.id, P);
  return P;
}
// What is on at second t of the station's life, and how far into it. Nothing in the gaps.
export function onAir(P, t) {
  if (!P.total) return null;
  t = ((t % P.total) + P.total) % P.total;
  const q = P.list.find((q) => t >= q.from && t < q.to);
  return q ? { q, at: t - q.from } : null;
}
// The next station; -1 is off.
export const tuneTo = (n, step = 1) => {
  const m = STATIONS.length + 1;
  return ((((n + 1 + step) % m) + m) % m) - 1;
};
const clock = (h) => {
  const m = Math.floor(h * 60) % 1440,
    a = Math.floor(m / 60),
    b = m % 60;
  return (
    (a % 12 || 12) +
    (b ? ':' + String(b).padStart(2, '0') : '') +
    (a < 12 ? ' in the morning' : a < 18 ? ' in the afternoon' : ' in the evening')
  );
};
// What people call a colour. Hosts are not good at the difference between grey and silver.
export function shade(hex) {
  const r = ((hex >> 16) & 255) / 255,
    g = ((hex >> 8) & 255) / 255,
    b = (hex & 255) / 255,
    M = Math.max(r, g, b),
    m = Math.min(r, g, b),
    d = M - m;
  if (d < 0.09 || d / M < 0.18) return M < 0.25 ? 'black' : M < 0.75 ? 'grey' : 'white';
  let h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h *= 60;
  return h < 16 || h >= 345
    ? 'red'
    : h < 42
      ? M < 0.5
        ? 'brown'
        : 'orange'
      : h < 68
        ? 'yellow'
        : h < 160
          ? 'green'
          : h < 200
            ? 'turquoise'
            : h < 255
              ? 'blue'
              : h < 300
                ? 'purple'
                : 'pink';
}
export const CALLED = {
  sedan: 'saloon car',
  hatch: 'small car',
  suv: 'big family car',
  pickup: 'pickup',
  van: 'van',
  taxi: 'taxi',
  police: 'police car',
  truck: 'truck',
  bus: 'bus, number 14',
  fire: 'fire engine',
};
const first = (s) => (s.match(/^.*?[.!?]”?(?=\s|$)/) || [s])[0];
// The bulletin. c: {hour, sky: {text}, stories: [{title, text}], ads, chase: what the wardens look for, or null, jam: a street or null}.
export function news(c) {
  const L = ['This is Fact Radio. It is ' + clock(c.hour) + '. We have checked.'];
  if (c.chase)
    L.push(
      'We interrupt this for something faster. Wardens are looking for ' + c.chase + '.',
      'If you see them, stay calm. If you are them, please stay where you are, it is easier for everybody.',
    );
  for (const s of (c.stories || []).slice(0, 4)) {
    L.push(s.title.replace(/[.!?]*$/, '') + '.');
    L.push(first(s.text));
  }
  L.push('Traffic. There is some.');
  if (c.busy) L.push('Our reporter has counted ' + c.busy + ' cars and then lost interest.');
  if (c.sky) L.push('And the sky: ' + c.sky.text);
  for (const a of (c.ads || []).slice(0, 2)) L.push('A message from somebody who paid for it. ' + a);
  L.push('That was everything. We begin again now.');
  return L;
}

export class Radio {
  constructor(E, sounds, music) {
    this.E = E;
    this.sounds = sounds;
    this.music = music;
    this.clock = Math.floor(Math.random() * 4000);
    this.on = 0;
    this.show = 0;
    this.line = '';
    this.in = null;
    try {
      const n = JSON.parse(localStorage.getItem(KEY));
      if (Number.isInteger(n) && n >= -1 && n < STATIONS.length) this.on = n;
    } catch {}
  }
  get station() {
    return STATIONS[this.on] || null;
  }
  get heard() {
    return !!this.in && this.on >= 0 && this.music.volume > 0;
  }
  turn(step = 1) {
    this.turned = true;
    this.on = tuneTo(this.on, step);
    try {
      localStorage.setItem(KEY, JSON.stringify(this.on));
    } catch {}
    this.cut();
    this.E.sound('note');
    this.show = 5;
    this.panel(this.what());
  }
  // The speakers of a car: no deep bass, no fine treble.
  open(c) {
    this.c = c;
    this.gain = c.createGain();
    this.gain.gain.value = 0;
    const lo = c.createBiquadFilter(),
      hi = c.createBiquadFilter(),
      q = c.createDynamicsCompressor();
    lo.type = 'highpass';
    lo.frequency.value = 70;
    hi.type = 'lowpass';
    hi.frequency.value = 8200;
    const shelf = c.createBiquadFilter();
    shelf.type = 'lowshelf';
    shelf.frequency.value = 170;
    shelf.gain.value = -6;
    q.threshold.value = -16;
    q.ratio.value = 3.5;
    this.into = lo;
    lo.connect(shelf).connect(hi).connect(q).connect(this.gain).connect(c.destination);
  }
  // Ends what is being played at once.
  cut() {
    if (this.bus) {
      const b = this.bus,
        t = this.c.currentTime;
      b.gain.cancelScheduledValues(t);
      b.gain.setTargetAtTime(0, t, 0.04);
      setTimeout(() => b.disconnect(), 400);
      this.bus = null;
    }
    if (this.src) {
      try {
        this.src.stop(this.c.currentTime + 0.2);
      } catch {}
      this.src = null;
    }
    this.band = null;
    this.now = null;
    this.line = '';
    this.bulletin = null;
  }
  what() {
    const S = this.station;
    if (!S) return null;
    if (S.talkOnly) return null;
    const P = playlist(S, this.lengths());
    return onAir(P, this.clock);
  }
  lengths() {
    const o = {};
    for (const [k, b] of this.music.buffers || []) o[k] = b.duration;
    return o;
  }
  // Call every frame. car: the car the player sits in, or null.
  update(c, dt, car, quiet) {
    this.in = car;
    this.clock += dt;
    if (car && car !== this.was) {
      this.show = 5;
      this.since = this.clock;
    }
    this.was = car;
    const S = this.station,
      on = this.heard && !quiet;
    this.show = Math.max(0, this.show - dt);
    if (!car || !S) {
      if (this.bus && !car) this.cut();
      this.panel(null);
      return;
    }
    if (!c || c.state !== 'running') {
      this.panel(this.what());
      return;
    }
    if (!this.c) this.open(c);
    const t = c.currentTime;
    this.gain.gain.setTargetAtTime(on ? this.music.volume * SOUND * (this.E.talking() ? 0.35 : 1) : 0, t, 0.12);
    if (quiet) {
      if (this.bus) this.cut();
      return;
    }
    if (!this.bus) {
      this.bus = c.createGain();
      this.bus.connect(this.into);
      this.band = null;
    }
    if (S.talkOnly) {
      this.speak(S, dt);
      this.panel(null);
      return;
    }
    if (S.record && !this.music.ctx) this.music.load(c);
    const w = this.what(),
      q = w?.q;
    if (q !== this.now) {
      this.now = q;
      if (this.src) {
        try {
          this.src.stop();
        } catch {}
        this.src = null;
      }
      this.next = null;
      if (q) this.show = Math.max(this.show, q.kind === 'song' ? 5 : 0);
    }
    if (q?.kind === 'talk') {
      const i = Math.min(q.lines.length - 1, Math.floor(w.at / SAY));
      this.say(q.lines[i], dt);
    } else this.line = '';
    if (q?.kind === 'song') {
      if (S.record) {
        const b = this.music.buffers?.get(q.file);
        if (b && !this.src) {
          const s = (this.src = c.createBufferSource()),
            g = c.createGain();
          g.gain.value = 0.62;
          s.buffer = b;
          s.connect(g).connect(this.bus);
          s.start(t, Math.min(w.at, b.duration - 0.1));
        }
      } else this.perform(q.song, w.at, t);
    }
    this.panel(w);
  }
  // Hands the band one bar after another, a little ahead of time.
  perform(s, at, t) {
    this.band ||= new Band(this.c, this.bus);
    this.band.out.gain.value = STYLES[s.style].level || 1;
    const one = s.beat * s.beats;
    if (this.next === null) {
      this.next = Math.floor(at / one);
      this.zero = t - at;
    } else if (Math.abs(t - at - this.zero) > 0.25) this.zero = t - at; // the game's clock and the audio's drift apart when frames are long
    while (this.next < s.bars && this.zero + this.next * one < t + AHEAD) {
      const from = this.zero + this.next * one;
      for (const n of bar(s, this.next)) {
        const when = from + n.t * s.beat;
        if (when >= t - 0.01) this.band.play(n, Math.max(when, t + 0.005), s.beat);
      }
      this.next++;
    }
  }
  speak(S, dt) {
    this.age = (this.age || 0) + dt;
    if (!this.bulletin || this.item >= this.bulletin.length) {
      this.bulletin = news(this.E.bulletin());
      this.item = 0;
      this.age = 0;
    }
    if (this.age > SAY) {
      this.age = 0;
      this.item++;
      if (this.item >= this.bulletin.length) return;
    }
    this.say(this.bulletin[this.item], dt);
    // Something soft underneath, so that it sounds true.
    const P = playlist(STATIONS[0]),
      q = P.list[0],
      t = this.c.currentTime;
    if (this.now !== q) {
      this.now = q;
      this.next = null;
      this.bed = t;
    }
    const at = (t - this.bed) % q.song.length;
    if (this.last > at) this.next = null;
    this.last = at;
    this.bus.gain.setTargetAtTime(0.22, t, 0.2);
    this.perform(q.song, at, t);
  }
  // The voice of the host: the same sounds everybody here makes, and the words on the display.
  say(line, dt) {
    if (line !== this.line) {
      this.line = line;
      this.words = Math.min(SAY - 1.2, line.length * 0.055);
      this.mouth = 0;
    }
    if ((this.words -= dt) > 0 && (this.mouth -= dt) <= 0) {
      this.mouth = 0.75 + Math.random() * 0.35;
      if (this.music.volume > 0) this.sounds.play('voice', 0.55 * this.music.volume);
    }
    this.show = Math.max(this.show, 0.5);
  }
  panel(w) {
    const el = $('radio'),
      S = this.station,
      on = !!this.in && this.show > 0;
    el.classList.toggle('hidden', !on);
    if (!on) return;
    const a = S ? S.name + ' ' + S.fm : 'Radio off',
      b = !S
        ? 'R · Next station'
        : this.line
          ? S.host + ': ' + this.line
          : w?.q.kind === 'song'
            ? '“' + w.q.title + '” · ' + w.q.by
            : S.about;
    if (this.shownA !== a) $('radioName').textContent = this.shownA = a;
    if (this.shownB !== b) $('radioLine').textContent = this.shownB = b;
  }
}
