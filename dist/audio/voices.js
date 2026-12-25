// What residents sound like. They speak a language nobody else does, and every one of them with a voice of their own.
// translate(), alien(), voiceOf(), prosody() and mouth() are pure: the same word is always the same word, whoever says it. Voices makes it heard with oscillators and noise: a throat that buzzes, and three formants that turn it into vowels.
const num = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  return (h ^ (h >>> 15)) >>> 0;
};
// Their sounds: where the three formants of each vowel lie (Hz), and how far the mouth is open for it.
export const VOWELS = {
  a: [790, 1240, 2550, 1],
  e: [520, 1880, 2600, 0.62],
  i: [310, 2280, 3000, 0.32],
  o: [480, 880, 2450, 0.72],
  u: [330, 760, 2300, 0.38],
  y: [320, 1650, 2250, 0.34],
};
// Consonants: noise (Hz, how sharp, how loud), how long, and how much of the voice goes on meanwhile.
export const CONSONANTS = {
  z: [5200, 1.4, 0.5, 0.07, 0.5],
  zh: [2900, 1.6, 0.5, 0.08, 0.5],
  th: [4200, 0.6, 0.32, 0.07, 0.1],
  v: [1500, 0.7, 0.2, 0.05, 0.7],
  r: [900, 2, 0.18, 0.05, 0.8],
  m: [0, 1, 0, 0.07, 0.55],
  n: [0, 1, 0, 0.06, 0.55],
  l: [0, 1, 0, 0.05, 0.75],
  b: [500, 1, 0.35, 0.05, 0.15],
  q: [2100, 5, 0.9, 0.035, 0],
};
const HEAD = ['z', 'm', 'v', 'l', 'n', 'r', 'b', 'th', 'zh', 'q', '', 'z', 'm', 'l', 'v', 'n'],
  TAIL = ['', '', '', '', 'n', 'l', 'r', 'm', '', 'v'],
  V = 'aeiouyaeiou';
// Endings that mean the same on every word, as in a real language.
const ENDS = [
    [/ing$/, 'ren'],
    [/ed$/, 'av'],
    [/ly$/, 'u'],
    [/([^s])s$/, 'i'],
  ],
  ODD = /bum|nal|bo+b|balz|numb/;
const sylls = (w) => Math.max(1, Math.min(4, (w.match(/[aeiouy]+/g) || [1]).length - (/[^aeiouyl]e$/.test(w) ? 1 : 0)));
function root(w) {
  for (let salt = 0; ; salt++) {
    let h = num(w + '~' + salt),
      out = '';
    const step = (n) => {
      const k = h % n;
      h = Math.imul(h ^ (h >>> 9), 0x9e3779b1) >>> 0;
      return k;
    };
    for (let i = sylls(w); i > 0; i--) {
      const c = HEAD[step(HEAD.length)];
      out += (c || !out ? c : 'l') + V[step(V.length)] + (i === 1 || step(4) === 0 ? TAIL[step(TAIL.length)] : '');
    }
    if (!ODD.test(out)) return out;
  }
}
// One word, in lower case, in their language.
export function translate(word) {
  const w = word.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!w) return '';
  if (w.length > 4)
    for (const [r, e] of ENDS)
      if (r.test(w)) {
        const a = root(w.replace(r, '$1').replace('$1', '')) + e;
        if (!ODD.test(a)) return a;
      }
  return root(w);
}
// A whole line. Names stay as they are.
export function alien(line) {
  let first = true;
  return line.replace(/[A-Za-z0-9’']+|[.?!:]/g, (w) => {
    if (/[.?!:]/.test(w)) {
      first = true;
      return w;
    }
    const name = /^[A-Z][a-z]/.test(w) && !first,
      t = name ? w : translate(w);
    const s = first ? t[0]?.toUpperCase() + t.slice(1) : t;
    first = false;
    return s || '';
  });
}
// Cuts what is written into what is said: consonant, vowel, and what follows a word.
export function syllables(text) {
  const out = [];
  for (const m of text
    .toLowerCase()
    .matchAll(/([^\saeiouy.,?!:;]*)([aeiouy])([^\saeiouy.,?!:;]*(?=[\s.,?!:;]|$))?|([.,?!:;])/g)) {
    if (m[4]) {
      const l = out[out.length - 1];
      if (l) {
        l.pause = m[4] === ',' ? 0.1 : 0.24;
        l.end = m[4];
      }
      continue;
    }
    const c = (m[1] || '').replace(/^.*(?=zh|th)/, ''),
      k = CONSONANTS[c]
        ? c
        : { s: 'z', c: 'z', j: 'zh', g: 'q', k: 'q', p: 'b', d: 'b', t: 'q', f: 'v', w: 'v', h: 'th', x: 'z' }[c[0]] ||
          (CONSONANTS[c[0]] ? c[0] : '');
    out.push({ c: k, v: m[2], pause: 0, end: '' });
    if (m[3] !== undefined) out[out.length - 1].last = true;
  }
  return out;
}
// Somebody's voice. It belongs to them, like their face.
export function voiceOf(p) {
  const s = (Math.abs(p.seed || 0) * 7919) % 1,
    r = (Math.abs(p.seed || 0) * 104729) % 1,
    q = (Math.abs(p.seed || 0) * 1299709) % 1,
    v = {
      pitch: 105 + s * 70,
      tract: 0.92 + r * 0.14,
      rate: 0.92 + q * 0.22,
      double: 0,
      growl: 0,
      breath: 0.05 + q * 0.08,
      lilt: 0.1 + r * 0.12,
    };
  if (p.look === 1 || (p.look === undefined && p.female))
    Object.assign(v, { pitch: 178 + s * 90, tract: 1.08 + r * 0.12 });
  if (p.six)
    Object.assign(v, { pitch: 62 + s * 22, tract: 0.74 + r * 0.1, growl: 0.35, double: 0.4, rate: 0.8 + q * 0.12 });
  else if (p.mayor) Object.assign(v, { pitch: 96, tract: 0.86, rate: 0.74, double: 0.5, lilt: 0.26 });
  else if (p.warden) Object.assign(v, { pitch: 74 + s * 26, tract: 0.8 + r * 0.06, growl: 0.6, rate: 1, lilt: 0.06 });
  else if (p.kid) Object.assign(v, { pitch: 300 + s * 90, tract: 1.34 + r * 0.1, rate: 1.16 + q * 0.2, lilt: 0.24 });
  else if (p.old)
    Object.assign(v, { pitch: v.pitch * (p.look === 1 ? 0.88 : 1.1), rate: v.rate * 0.82, breath: 0.2, shake: 0.05 });
  if (!p.soldier && !p.warden && !p.human) v.double = Math.max(v.double, q < 0.4 ? 0.22 + r * 0.2 : 0); // some have two throats
  return v;
}
// Soldiers and whoever is human speak as the player does.
export const ours = (p, s) => !!(p?.soldier || p?.leader || p?.human || s?.what === 'Human');
// When each syllable sounds, how high and how loud. Questions rise at the end, orders are loud, and every line sinks a little.
export function prosody(line, voice = { rate: 1, lilt: 0.15 }, most = 6.5) {
  const S = syllables(line),
    notes = [];
  let t = 0;
  const n = S.length;
  S.forEach((s, i) => {
    if (t > most) return;
    const h = num(s.c + s.v + i),
      con = CONSONANTS[s.c]?.[3] || 0,
      strong = i === 0 || S[i - 1].last,
      len = (0.105 + (strong ? 0.035 : 0) + (s.last ? 0.03 : 0) + (h % 7) * 0.004) / voice.rate;
    const left = S.slice(i).findIndex((q) => q.end && q.end !== ','),
      end = left < 0 ? '' : S[i + left].end;
    let f = 1 + 0.1 * (1 - i / n) + voice.lilt * (strong ? 0.8 : -0.3) + voice.lilt * 0.5 * Math.sin(i * 2.1 + (h % 5));
    if (end === '?' && left < 3) f *= 1 + 0.13 * (3 - left);
    else if (end !== '!' && left >= 0 && left < 2) f *= 1 - 0.09 * (2 - left);
    notes.push({
      t,
      con: con / voice.rate,
      len: con / voice.rate + len,
      f,
      c: s.c,
      v: s.v,
      loud: (strong ? 1 : 0.78) * (end === '!' ? 1.25 : 1),
    });
    t += con / voice.rate + len + s.pause / voice.rate;
  });
  return { notes, dur: t };
}
// How far the mouth is open at a moment, 0 to 1.
export function mouth(u, t) {
  for (const n of u.notes)
    if (t >= n.t && t < n.t + n.len) {
      const k = t - n.t;
      if (k < n.con) return n.c === 'm' || n.c === 'b' ? 0 : 0.14;
      const x = (k - n.con) / (n.len - n.con);
      return VOWELS[n.v][3] * Math.min(1, x * 5, (1 - x) * 3.5 + 0.25);
    }
  return 0;
}
export const HEARD = 5; // how many voices at once
const MUMBLE = [
  'Yes, yes, quite so, and then?',
  'It was the other one, I think.',
  'And what did they say to that?',
  'No. Really? No!',
  'I had it here a moment ago.',
  'Well, somebody has to.',
  'In the afternoon, or later?',
  'They never told me about it.',
];
export class Voices {
  // out(at): the audio context and where to send what sounds there; null while there is no sound.
  constructor(E, out) {
    this.E = E;
    this.out = out;
    this.on = [];
    this.lines = [];
    this.cues = [];
    this.due = false;
  }
  // Somebody says something, and somebody is heard. Often both are told in the same breath, in any order.
  line(s) {
    this.lines.push(s);
    this.later();
  }
  cue(volume, at) {
    this.cues.push([volume, at]);
    this.later();
  }
  later() {
    if (!this.due) {
      this.due = true;
      queueMicrotask(() => {
        this.due = false;
        this.flush();
      });
    }
  }
  who(s) {
    const L = this.E.life;
    if (s.p?.x !== undefined) return s.p;
    let b = null,
      d = 40;
    for (const p of L.people)
      if (p.name === s.name && p.dist < d && !p.dead) {
        d = p.dist;
        b = p;
      }
    return b;
  }
  flush() {
    const E = this.E,
      L = this.lines.splice(0),
      C = this.cues.splice(0);
    for (const s of L) {
      const p = this.who(s),
        c = C.shift();
      if (!p && !c) continue;
      const at = p ? [p.x, p.z, (p.y || 0) + 1.5 * (p.scale || 1)] : c?.[1];
      this.say(p, s.line, {
        at: /radio|phone/i.test(s.what || '') ? null : at,
        volume: s.loud ?? c?.[0] ?? E.nearness(p.x, p.z) * 0.8,
        radio: /radio|phone|computer|Loudspeaker/i.test(s.what || ''),
        name: s.name,
        what: s.what,
      });
    }
    for (const [v, at] of C) {
      let p = null,
        d = 2;
      if (at)
        for (const q of E.life.people) {
          const e = Math.hypot(q.x - at[0], q.z - at[1]);
          if (e < d && !q.dead) {
            d = e;
            p = q;
          }
        }
      if (p && this.busy(p)) continue;
      this.say(p, MUMBLE[Math.floor(Math.random() * MUMBLE.length)], {
        at: p ? [p.x, p.z, (p.y || 0) + 1.5] : at,
        volume: v,
      });
    }
  }
  busy(p) {
    return !!p.voice && this.E.life.t < p.voice.t0 + p.voice.u.dur;
  }
  say(p, line, { at, volume = 1, radio = false, name = '', what = '' } = {}) {
    const E = this.E,
      v = voiceOf(p || { seed: (num(name || line) % 1000) / 10, look: num(name) % 2 }),
      u = prosody(ours(p, { what }) ? line : alien(line), v);
    if (!u.notes.length) return null;
    if (p) {
      p.voice = { u, t0: E.life.t };
      if (!(p.talk > 0) && !p.chat) p.talk = Math.min(5, u.dur);
    }
    const now = performance.now();
    this.on = this.on.filter((o) => o > now);
    if (this.on.length >= HEARD || volume < 0.02) return u;
    const o = this.out(at);
    if (!o) return u;
    this.on.push(now + u.dur * 1000);
    sing(o[0], o[1], u, v, volume, radio);
    return u;
  }
}
let hush = null;
const noise = (C) => {
  if (hush?.sampleRate === C.sampleRate) return hush;
  const b = C.createBuffer(1, C.sampleRate, C.sampleRate),
    d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (hush = b);
};
// Makes one line heard. Also works offline, for measuring.
export function sing(C, to, u, v, volume = 1, radio = false) {
  const t0 = C.currentTime + 0.03,
    end = t0 + u.dur + 0.12,
    out = C.createGain(),
    throat = C.createGain(),
    hiss = C.createBufferSource(),
    nf = C.createBiquadFilter(),
    ng = C.createGain(),
    make = (r, g) => {
      const o = C.createOscillator(),
        a = C.createGain();
      o.type = 'sawtooth';
      a.gain.value = g;
      o.connect(a).connect(throat);
      return [o, r];
    },
    src = [make(1, 1), ...(v.double ? [make(1.498, v.double)] : [])];
  throat.gain.value = 0;
  out.gain.value = 0.34 * volume;
  const F = [0, 1, 2].map((i) => {
    const f = C.createBiquadFilter(),
      g = C.createGain();
    f.type = 'bandpass';
    f.Q.value = [5, 9, 11][i];
    g.gain.value = [1, 0.62, 0.34][i];
    throat.connect(f).connect(g).connect(out);
    return f;
  });
  {
    const f = C.createBiquadFilter(),
      g = C.createGain();
    f.type = 'lowpass';
    f.frequency.value = v.pitch * 2.2;
    g.gain.value = 0.16;
    throat.connect(f).connect(g).connect(out);
  } // the chest
  hiss.buffer = noise(C);
  hiss.loop = true;
  nf.type = 'bandpass';
  ng.gain.value = 0;
  hiss.connect(nf).connect(ng).connect(out);
  if (v.growl) {
    const o = C.createOscillator(),
      g = C.createGain(),
      a = C.createGain();
    o.type = 'square';
    o.frequency.value = 23 + v.growl * 9;
    g.gain.value = v.growl * 0.45;
    a.gain.value = 1 - v.growl * 0.45;
    o.connect(g).connect(a.gain);
    out.connect(a);
    o.start(t0);
    o.stop(end);
    tail(C, a, to, radio);
  } else tail(C, out, to, radio);
  if (v.shake) {
    const o = C.createOscillator(),
      g = C.createGain();
    o.frequency.value = 6.5;
    g.gain.value = v.pitch * v.shake;
    o.connect(g);
    for (const [s] of src) g.connect(s.frequency);
    o.start(t0);
    o.stop(end);
  }
  for (const n of u.notes) {
    const t = t0 + n.t,
      a = t + n.con,
      b = t + n.len,
      V = VOWELS[n.v],
      K = CONSONANTS[n.c],
      hz = v.pitch * n.f;
    for (const [o, r] of src) {
      o.frequency.setTargetAtTime(hz * r * (1 + 0.03 * (Math.random() - 0.5)), t, 0.022);
      o.frequency.setTargetAtTime(hz * r * 0.95, a + (b - a) * 0.5, 0.05);
    }
    F.forEach((f, i) =>
      f.frequency.setTargetAtTime(
        (n.c === 'm' || n.c === 'n' || n.c === 'l' ? [270, 1100, 2300][i] : V[i]) * v.tract,
        t,
        0.012,
      ),
    );
    F.forEach((f, i) => f.frequency.setTargetAtTime(V[i] * v.tract, a - 0.008, 0.018));
    throat.gain.setTargetAtTime(n.loud * (K ? K[4] : 1) * 0.8, t, 0.012);
    throat.gain.setTargetAtTime(n.loud, a, 0.014);
    throat.gain.setTargetAtTime(n.loud * 0.18, b - 0.03, 0.018);
    nf.frequency.setTargetAtTime(K?.[0] ? K[0] * Math.sqrt(v.tract) : V[1] * v.tract, t, 0.004);
    nf.Q.setTargetAtTime(K?.[0] ? K[1] : 1.2, t, 0.004);
    ng.gain.setTargetAtTime(K?.[2] ? K[2] * 0.3 * n.loud : v.breath * 0.3, t, 0.006);
    ng.gain.setTargetAtTime(v.breath * 0.3, a, 0.012);
  }
  throat.gain.setTargetAtTime(0, end - 0.13, 0.025);
  ng.gain.setTargetAtTime(0, end - 0.13, 0.025);
  for (const [o] of src) {
    o.frequency.setValueAtTime(v.pitch, t0);
    o.start(t0);
    o.stop(end);
  }
  hiss.start(t0, Math.random() * 0.8);
  hiss.stop(end);
}
function tail(C, from, to, radio) {
  if (!radio) {
    from.connect(to);
    return;
  }
  const h = C.createBiquadFilter(),
    l = C.createBiquadFilter();
  h.type = 'highpass';
  h.frequency.value = 480;
  l.type = 'lowpass';
  l.frequency.value = 2500;
  from.connect(h).connect(l).connect(to);
}
