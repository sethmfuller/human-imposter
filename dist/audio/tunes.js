// Songs that nobody recorded: a composer and a small band.
// STYLES, compose(), chord() and bar() are pure and tested in tests/: the same number always gives the same song. Band plays the notes with oscillators and noise, on any audio clock (also an offline one).
const stream = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (a, r) => a[Math.floor(r() * a.length)],
  MAJOR = [0, 2, 4, 5, 7, 9, 11],
  MINOR = [0, 2, 3, 5, 7, 8, 10],
  DORIAN = [0, 2, 3, 5, 7, 9, 10];
// bpm: from, to. swing: how late every second sixteenth comes. ways: chords, as steps of the scale. roots: the lowest note of the key.
export const STYLES = {
  march: {
    bpm: [96, 96],
    swing: 0,
    scales: [MAJOR],
    ways: [
      [0, 4, 0, 4],
      [3, 0, 4, 0],
      [0, 3, 4, 0],
      [0, 0, 4, 4],
    ],
    roots: [46, 48, 51, 53],
    lead: 'saw',
    level: 1.1,
  },
  slow: {
    bpm: [72, 84],
    swing: 0.15,
    scales: [MAJOR, DORIAN],
    ways: [
      [3, 2, 1, 4],
      [1, 4, 0, 5],
      [0, 5, 1, 4],
      [3, 4, 2, 5],
    ],
    roots: [48, 50, 53, 55],
    lead: 'vibes',
  },
  drive: {
    bpm: [98, 112],
    swing: 0,
    scales: [MINOR],
    ways: [
      [0, 5, 2, 6],
      [0, 3, 5, 6],
      [0, 6, 5, 6],
      [5, 6, 0, 0],
    ],
    roots: [45, 47, 48, 50],
    lead: 'saw',
  },
  lounge: {
    bpm: [116, 130],
    swing: 0.04,
    scales: [MAJOR],
    ways: [
      [0, 5, 1, 4],
      [1, 4, 2, 5],
      [0, 3, 1, 4],
      [3, 2, 1, 0],
    ],
    roots: [48, 50, 51, 53],
    lead: 'flute',
  },
  barn: {
    bpm: [96, 112],
    swing: 0.06,
    scales: [MAJOR],
    ways: [
      [0, 3, 0, 4],
      [0, 0, 3, 4],
      [3, 0, 4, 0],
      [0, 5, 3, 4],
    ],
    roots: [50, 52, 55, 57],
    lead: 'fiddle',
    level: 1.35,
  },
};
// Rhythms of a tune, in sixteenths of a bar.
const FIGURES = {
  4: [
    [0, 4, 6, 8, 12],
    [0, 3, 6, 8],
    [2, 4, 8, 10, 12],
    [0, 6, 8, 14],
    [0, 2, 4, 8],
    [4, 6, 8, 12, 14],
    [0, 8],
    [0, 3, 6, 10, 12],
  ],
  3: [
    [0, 4, 8],
    [0, 6, 8],
    [0, 4, 6, 8, 10],
    [0, 8],
    [0, 2, 4, 8],
  ],
};
export const LENGTH = 88; // seconds a song wants to be

const step = (scale, d) => scale[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
// The notes of the chord on step d, as midi numbers.
export const chord = (s, d, n = 4) => Array.from({ length: n }, (_, i) => s.root + step(s.scale, d + i * 2));
export function compose(style, seed) {
  const S = STYLES[style],
    r = stream(seed * 7919 + style.length * 131 + style.charCodeAt(0)),
    beats = style === 'barn' && r() < 0.45 ? 3 : 4,
    bpm = Math.round(S.bpm[0] + r() * (S.bpm[1] - S.bpm[0])),
    scale = pick(S.scales, r),
    root = pick(S.roots, r),
    A = pick(S.ways, r);
  let B = pick(S.ways, r);
  if (B === A) B = S.ways[(S.ways.indexOf(A) + 1) % S.ways.length];
  // A tune is two short ideas. The second bar answers the first.
  const idea = () => {
    const at = pick(FIGURES[beats], r);
    let d = pick([0, 2, 4, 7], r);
    return at.map((a, i) => {
      const n = { a, d, l: (at[i + 1] ?? beats * 4) - a };
      d += pick([-2, -1, -1, 1, 1, 2, i % 2 ? -3 : 3], r);
      d = Math.max(-2, Math.min(9, d));
      return n;
    });
  };
  const one = (60 / bpm) * beats * 4,
    L = [...'iAABACAB'],
    want = Math.max(6, Math.round(LENGTH / one)),
    form = ['i'];
  for (let i = 1; i < want - 1; i++) form.push(L[1 + ((i - 1) % 7)]);
  form.push('o');
  return {
    style,
    seed,
    beats,
    bpm,
    scale,
    root,
    swing: S.swing,
    lead: S.lead,
    ways: { A, B },
    ideas: { A: [idea(), idea()], B: [idea(), idea()] },
    form,
    bars: form.length * 4,
    beat: 60 / bpm,
    length: form.length * one,
  };
}
// The notes of bar i: v (who), t (when, in beats), d (how long, in beats), n (midi), g (how loud, 0 to 1).
export function bar(s, i) {
  const N = [],
    part = s.form[Math.floor(i / 4)],
    q = i % 4,
    way = s.ways[part === 'B' || part === 'C' ? 'B' : 'A'],
    deg = part === 'o' && q === 3 ? 0 : way[q],
    C = chord(s, deg),
    r = stream(s.seed * 31 + i * 977),
    b = s.beats,
    add = (v, t, d, n, g) => {
      if (t < b) N.push({ v, t: t + (Math.round(t * 4) % 2 ? s.swing * 0.25 : 0), d, n, g: g * (0.92 + r() * 0.16) });
    };
  const thin = part === 'i' || part === 'o',
    end = part === 'o' && q === 3,
    full = !thin,
    low = C[0] - (C[0] >= 52 ? 24 : 12),
    fifth = low + 7,
    near = (n) => {
      while (n < 57) n += 12;
      while (n > 71) n -= 12;
      return n;
    };
  if (end) {
    for (const n of C) add(s.style === 'barn' ? 'pluck' : 'keys', 0, b, near(n), 0.5);
    add('bass', 0, b, low, 0.8);
    add('kick', 0, 1, 0, 0.7);
    return N;
  }
  if (s.style === 'slow') {
    const V = C.map(near).sort((x, y) => x - y);
    V.forEach((n, k) => add('keys', k * 0.03, 1.9, n, 0.5));
    if (r() < 0.7) V.forEach((n, k) => add('keys', 2.5 + k * 0.02, 1.2, n, 0.34));
    if (!thin || q > 1) {
      add('kick', 0, 1, 0, 0.9);
      add('kick', r() < 0.5 ? 2.5 : 2.25, 1, 0, 0.65);
      add('snare', 1, 1, 0, 0.5);
      add('snare', 3, 1, 0, 0.55);
      for (let k = 0; k < 8; k++) add('hat', k * 0.5, 0.2, 0, k % 2 ? 0.32 : 0.2);
      if (q === 3) add('hat', 3.75, 0.2, 0, 0.25);
    }
    add('bass', 0, 1.4, low, 0.85);
    add('bass', 1.75, 0.6, low, 0.5);
    add('bass', 2.5, 1.2, r() < 0.6 ? fifth : low + 12, 0.7);
  } else if (s.style === 'drive') {
    for (const n of C.slice(0, 3)) add('pad', 0, b, near(n), 0.42);
    const arp = [0, 1, 2, 3, 2, 1, 2, 1];
    for (let k = 0; k < 16; k++) {
      if (part === 'C' && k % 2) continue;
      add('arp', k * 0.25, 0.22, near(C[arp[k % 8]]) + (k % 8 > 5 ? 12 : 0), (thin ? 0.3 : 0.36) * (k % 4 ? 0.8 : 1));
    }
    if (full || q > 1) {
      for (let k = 0; k < b; k++) add('kick', k, 1, 0, 1);
      for (let k = 0; k < 8; k++) add('bass', k * 0.5, 0.4, k % 2 ? low + 12 : low, k % 2 ? 0.55 : 0.8);
      for (let k = 0; k < 4; k++) add('hat', k + 0.5, 0.2, 0, 0.42);
    } else add('bass', 0, b, low, 0.6);
    if (full) {
      add('clap', 1, 1, 0, 0.75);
      add('clap', 3, 1, 0, 0.75);
      if (q === 3 && part !== 'A') for (let k = 0; k < 3; k++) add('tom', 3.25 + k * 0.25, 0.4, 52 - k * 5, 0.6);
    }
  } else if (s.style === 'march') {
    const V = C.map(near).sort((x, y) => x - y);
    add('kick', 0, 1, 0, 1);
    add('kick', 2, 1, 0, 0.95);
    add('tom', 0, 0.5, 40, 0.7);
    add('tom', 2, 0.5, 38, 0.6);
    add('bass', 0, 0.6, low, 0.8);
    add('bass', 1, 0.4, low, 0.3);
    add('bass', 2, 0.6, fifth, 0.75);
    add('bass', 3, 0.4, fifth, 0.3);
    for (const [t, g] of [
      [0, 0.55],
      [0.5, 0.3],
      [0.75, 0.34],
      [1, 0.62],
      [1.5, 0.3],
      [1.75, 0.34],
      [2, 0.55],
      [2.5, 0.3],
      [2.75, 0.34],
      [3, 0.62],
      [3.25, 0.3],
      [3.5, 0.36],
      [3.75, 0.4],
    ])
      add('snare', t, 0.2, 0, g);
    if (q % 2) add('clap', 3, 0.3, 0, 0.3);
    if (!thin) for (const t of [0.5, 1.5, 2.5, 3.5]) V.forEach((n) => add('strum', t, 0.3, n, 0.5));
    if (q === 3) add('hat', 3, 0.4, 0, 0.9);
    if (full && part === 'B') V.forEach((n) => add('flute', 0, 1.8, n + 12, 0.3));
  } else if (s.style === 'lounge') {
    const V = C.map(near).sort((x, y) => x - y),
      hits = q % 2 ? [0, 1.5, 2.5] : [0.5, 1.5, 3];
    for (const h of hits) V.forEach((n, k) => add('nylon', h + k * 0.012, 0.9, n, 0.4));
    add('bass', 0, 1.4, low, 0.75);
    add('bass', 1.5, 0.5, fifth, 0.5);
    add('bass', 2, 1.4, fifth, 0.7);
    add('bass', 3.5, 0.5, low, 0.5);
    if (full || q > 1) {
      for (let k = 0; k < 16; k++) add('shake', k * 0.25, 0.1, 0, k % 4 === 2 ? 0.36 : 0.18);
      for (const t of q % 2 ? [1, 2.5] : [0, 1.5, 3]) add('rim', t, 0.1, 0, 0.42);
      add('kick', 0, 1, 0, 0.45);
      add('kick', 2, 1, 0, 0.4);
    }
  } else {
    const V = [C[0], C[1], C[2], C[0] + 12].map((n) => (n < 55 ? n + 12 : n)),
      roll = b === 3 ? [0, 2, 1, 2, 3, 2] : [0, 2, 1, 3, 0, 2, 3, 1];
    roll.forEach((k, j) => add('pluck', j * 0.5, 0.6, V[k], j % 2 ? 0.42 : 0.52));
    add('bass', 0, 0.9, low, 0.85);
    if (b === 4) add('bass', 2, 0.9, fifth, 0.75);
    if (full || q > 1) {
      add('kick', 0, 1, 0, 0.6);
      if (b === 4) add('kick', 2, 1, 0, 0.5);
      for (const t of b === 3 ? [1, 2] : [1, 3]) {
        add('brush', t, 0.2, 0, 0.5);
        for (const n of C.slice(0, 3)) add('strum', t, 0.35, near(n), 0.34);
      }
    }
  }
  // The tune. On the strong beats it goes to a note of the chord. Part C leaves it out, so that somebody can talk.
  if (full && part !== 'C') {
    const I = s.ideas[part === 'B' ? 'B' : 'A'][q === 3 ? 1 : 0],
      lift = part === 'B' ? 2 : 0;
    for (const k of I) {
      let d = k.d + lift;
      if (k.a % 8 === 0) {
        const c = [deg, deg + 2, deg + 4].flatMap((x) => [x - 7, x, x + 7]);
        d = c.reduce((m, x) => (Math.abs(x - d) < Math.abs(m - d) ? x : m));
      }
      if (q === 1 && k.a > b * 2 && r() < 0.3) continue;
      add(s.lead, k.a / 4, Math.min(k.l / 4, 2) * 0.95, s.root + 12 + step(s.scale, d), k.a % 4 ? 0.52 : 0.62);
    }
  }
  return N;
}

// ---------- The band ----------
export class Band {
  constructor(ctx, out) {
    this.c = ctx;
    this.out = ctx.createGain();
    this.room = ctx.createConvolver();
    const n = Math.floor(ctx.sampleRate * 1.7),
      ir = ctx.createBuffer(2, n, ctx.sampleRate),
      r = stream(5);
    for (let k = 0; k < 2; k++) {
      const d = ir.getChannelData(k);
      for (let i = 0; i < n; i++) d[i] = (r() * 2 - 1) * Math.pow(1 - i / n, 3.2);
    }
    this.room.buffer = ir;
    const wet = ctx.createGain();
    wet.gain.value = 0.2;
    this.send = ctx.createGain();
    this.send.connect(this.room).connect(wet).connect(this.out);
    this.duck = ctx.createGain();
    this.duck.connect(this.out);
    this.duck.connect(this.send);
    this.dry = ctx.createGain();
    this.dry.connect(this.out);
    this.out.connect(out);
    const m = ctx.sampleRate,
      b = (this.noise = ctx.createBuffer(1, m, m)),
      d = b.getChannelData(0);
    for (let i = 0; i < m; i++) d[i] = r() * 2 - 1;
  }
  // All sources end by themselves. to: which way out.
  osc(type, f, t, d, to, cents = 0) {
    const o = this.c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    o.detune.value = cents;
    o.connect(to);
    o.start(t);
    o.stop(t + d);
    return o;
  }
  env(t, a, d, g, rel, to) {
    const v = this.c.createGain(),
      p = v.gain;
    p.setValueAtTime(0, t);
    p.linearRampToValueAtTime(g, t + a);
    p.setTargetAtTime(g * 0.6, t + a, Math.max(0.04, d * 0.5));
    p.setTargetAtTime(0, t + Math.max(a, d), rel);
    v.connect(to);
    return v;
  }
  hit(t, g, k, to) {
    const v = this.c.createGain();
    v.gain.setValueAtTime(g, t);
    v.gain.exponentialRampToValueAtTime(0.0008, t + k);
    v.connect(to);
    return v;
  }
  hiss(t, g, k, type, f, q, to) {
    const s = this.c.createBufferSource(),
      w = this.c.createBiquadFilter();
    s.buffer = this.noise;
    w.type = type;
    w.frequency.value = f;
    w.Q.value = q;
    s.connect(w).connect(this.hit(t, g, k, to));
    s.start(t, (t * 7.13) % 0.6);
    s.stop(t + k);
  }
  low(f, q = 0.7) {
    const w = this.c.createBiquadFilter();
    w.type = 'lowpass';
    w.frequency.value = f;
    w.Q.value = q;
    return w;
  }
  play(n, t, beat) {
    const f = 440 * Math.pow(2, (n.n - 69) / 12),
      d = n.d * beat,
      g = n.g,
      D = this.dry,
      W = this.duck;
    switch (n.v) {
      case 'kick': {
        const v = this.hit(t, g * 0.85, 0.36, D),
          o = this.osc('sine', 145, t, 0.38, v);
        o.frequency.exponentialRampToValueAtTime(46, t + 0.1);
        const k = this.duck.gain;
        k.setValueAtTime(0.62, t);
        k.linearRampToValueAtTime(1, t + 0.2);
        break;
      }
      case 'snare':
        this.hiss(t, g * 0.42, 0.17, 'bandpass', 1900, 0.6, W);
        this.osc('triangle', 185, t, 0.12, this.hit(t, g * 0.34, 0.11, D));
        break;
      case 'clap':
        for (const k of [0, 0.011, 0.023]) this.hiss(t + k, g * 0.3, k ? 0.16 : 0.03, 'bandpass', 1500, 0.9, W);
        break;
      case 'hat':
        this.hiss(t, g * 0.2, 0.05, 'highpass', 7600, 0.6, D);
        break;
      case 'shake':
        this.hiss(t, g * 0.16, 0.055, 'bandpass', 6200, 0.8, D);
        break;
      case 'brush':
        this.hiss(t, g * 0.26, 0.15, 'bandpass', 3200, 0.5, W);
        break;
      case 'rim':
        this.osc('triangle', 1650, t, 0.04, this.hit(t, g * 0.2, 0.035, W));
        this.osc('square', 820, t, 0.03, this.hit(t, g * 0.05, 0.03, W));
        break;
      case 'tom': {
        const o = this.osc('sine', f * 1.5, t, 0.4, this.hit(t, g * 0.6, 0.38, W));
        o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.2);
        break;
      }
      case 'bass': {
        const w = this.low(420),
          e = this.env(t, 0.008, d, g * 0.46, 0.05, this.duck);
        w.connect(e);
        w.frequency.setValueAtTime(900, t);
        w.frequency.setTargetAtTime(320, t, 0.09);
        this.osc('sawtooth', f, t, d + 0.3, w);
        this.osc('sine', f, t, d + 0.3, e);
        break;
      }
      case 'pad': {
        const w = this.low(1100),
          e = this.env(t, 0.22, d, g * 0.085, 0.25, W);
        w.connect(e);
        for (const c of [-9, 0, 8]) this.osc('sawtooth', f, t, d + 1, w, c);
        break;
      }
      case 'arp': {
        const w = this.low(2200, 3),
          e = this.env(t, 0.004, d * 0.5, g * 0.17, 0.05, W);
        w.frequency.setValueAtTime(3000, t);
        w.frequency.setTargetAtTime(700, t, 0.07);
        w.connect(e);
        this.osc('sawtooth', f, t, d + 0.3, w, 4);
        this.osc('square', f, t, d + 0.3, w, -5);
        break;
      }
      // Two sines, one bending the other: an electric piano.
      case 'keys': {
        const e = this.env(t, 0.006, d, g * 0.2, 0.18, W),
          o = this.osc('sine', f, t, d + 1, e),
          m = this.c.createGain();
        m.gain.setValueAtTime(f * 1.5 * g, t);
        m.gain.setTargetAtTime(f * 0.12, t, 0.16);
        m.connect(o.frequency);
        this.osc('sine', f * 2.001, t, d + 1, m);
        this.osc('sine', f * 14, t, 0.12, this.hit(t, g * 0.012, 0.1, W));
        break;
      }
      case 'vibes': {
        const e = this.hit(t, g * 0.26, Math.max(0.9, d + 0.7), W);
        this.osc('sine', f, t, d + 1.2, e);
        this.osc('sine', f * 4, t, 0.5, this.hit(t, g * 0.045, 0.35, W));
        break;
      }
      case 'nylon': {
        const w = this.low(1900),
          e = this.hit(t, g * 0.26, Math.max(0.4, d * 0.9), W);
        w.connect(e);
        this.osc('triangle', f, t, 1.2, w);
        this.osc('sawtooth', f, t, 0.25, this.hit(t, g * 0.03, 0.14, w));
        break;
      }
      case 'pluck': {
        const w = this.low(3400),
          e = this.hit(t, g * 0.26, 0.55, W);
        w.connect(e);
        w.frequency.setTargetAtTime(900, t, 0.08);
        this.osc('sawtooth', f, t, 0.6, w);
        this.osc('triangle', f * 2, t, 0.3, this.hit(t, g * 0.05, 0.16, W));
        break;
      }
      case 'strum': {
        const w = this.low(1500),
          e = this.hit(t, g * 0.15, 0.24, W);
        w.connect(e);
        this.osc('sawtooth', f, t, 0.28, w);
        break;
      }
      // Those who hold a note begin to tremble after a while.
      case 'saw':
      case 'flute':
      case 'fiddle': {
        const F = n.v === 'flute',
          V = n.v === 'fiddle',
          w = this.low(F ? 1800 : V ? 2300 : 2600, V ? 2 : 1),
          e = this.env(t, F ? 0.05 : V ? 0.06 : 0.02, d, g * (F ? 0.21 : V ? 0.1 : 0.115), F ? 0.09 : 0.12, W);
        w.connect(e);
        const L = F
          ? [this.osc('sine', f, t, d + 0.6, w), this.osc('triangle', f, t, d + 0.6, w)]
          : V
            ? [this.osc('sawtooth', f, t, d + 0.7, w, 3), this.osc('sawtooth', f, t, d + 0.7, w, -4)]
            : [
                this.osc('sawtooth', f, t, d + 0.7, w, -7),
                this.osc('sawtooth', f, t, d + 0.7, w, 7),
                this.osc('square', f / 2, t, d + 0.7, w),
              ];
        if (d > 0.3) {
          const a = this.c.createGain();
          a.gain.setValueAtTime(0, t);
          a.gain.linearRampToValueAtTime(f * 0.008, t + Math.min(d, 0.5));
          this.osc('sine', 5.4, t, d + 0.6, a);
          for (const o of L) a.connect(o.frequency);
        }
        if (F) this.hiss(t, g * 0.035, 0.12, 'bandpass', f * 2, 1, W);
      }
    }
  }
}
