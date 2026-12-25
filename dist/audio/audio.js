// Recorded sounds. game.js plays its generated ones instead until these have loaded, or if they cannot be loaded.
// The files are cut from the raw library by tools/pack_sounds.py; the safe, bullets on metal and the tire are computed by tools/make_sounds.py. All peak at the same level, so loudness is set here.
// name: [volume, files (one is picked at random), how much the pitch varies]
export const SOUNDS = {
  punch: [0.42, ['punch1', 'punch2', 'punch3', 'punch4'], 0.08],
  whoosh: [0.1, ['whoosh'], 0.12],
  shot: [0.45, ['shot'], 0.04],
  load: [0.26, ['load'], 0.02],
  mg: [0.34, ['mg'], 0.05],
  sniper: [0.6, ['sniper'], 0.03],
  rocket: [0.6, ['rocket'], 0.05],
  boom: [0.95, ['boom'], 0.06],
  collapse: [0.65, ['collapse'], 0.05],
  glass: [0.42, ['glass'], 0.08],
  clank: [0.26, ['clank1', 'clank2', 'clank3'], 0.14],
  tire: [0.4, ['tire'], 0.08],
  safeWheel: [0.24, ['safeWheel'], 0.03],
  safeBolt: [0.42, ['safeBolt'], 0.03],
  safeSwing: [0.3, ['safeSwing'], 0.05],
  safeShut: [0.62, ['safeShut'], 0.03],
  beep: [0.1, ['beep'], 0],
  set: [0.3, ['set'], 0.04],
  good: [0.16, ['good'], 0],
  bad: [0.13, ['bad'], 0],
  note: [0.14, ['note'], 0],
  repair: [0.16, ['repair'], 0.05],
  alarm: [0.2, ['alarm'], 0],
  honk: [0.1, ['honk1', 'honk2'], 0.12],
  doorOpen: [0.13, ['doorOpen'], 0.06],
  doorClose: [0.15, ['doorClose'], 0.06],
  carOpen: [0.22, ['carOpen'], 0.03],
  carClose: [0.3, ['carClose'], 0.03],
};
export const LOOPS = ['street', 'crowd', 'rain', 'chase', 'drive', 'fire', 'water'],
  MOTOR = { engine: 14, squeal: 0.7 }; // seconds after which the last two repeat, as in tools/pack_sounds.py
const LOOP_SPARE = 0.5,
  vary = (k) => 1 + (Math.random() * 2 - 1) * k;
export class Sounds {
  constructor() {
    this.buffers = new Map();
    this.loops = {};
    this.started = false;
  }
  // Call once there is an AudioContext. Files arrive in the background; one that fails keeps its generated stand-in.
  load(ctx) {
    if (this.started) return;
    this.started = true;
    this.ctx = ctx;
    this.out = ctx.createDynamicsCompressor();
    this.out.threshold.value = -8;
    this.out.ratio.value = 6;
    this.out.connect(ctx.destination);
    for (const n of [...Object.values(SOUNDS).flatMap((s) => s[1]), ...LOOPS, ...Object.keys(MOTOR)])
      fetch(new URL('../assets/sounds/' + n + '.mp3', import.meta.url))
        .then((r) => {
          if (!r.ok) throw new Error(r.status);
          return r.arrayBuffer();
        })
        .then((b) => ctx.decodeAudioData(b))
        .then((b) => this.buffers.set(n, b))
        .catch((e) => console.warn('Sound unavailable: ' + n, e));
  }
  start(name, volume, rate = 1, at = 0, offset = 0, length) {
    const s = this.ctx.createBufferSource(),
      g = this.ctx.createGain(),
      t = this.ctx.currentTime + at;
    s.buffer = this.buffers.get(name);
    s.playbackRate.value = rate;
    g.gain.value = volume;
    s.connect(g).connect(this.to || this.out);
    if (length) {
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(volume, t + 0.012);
      g.gain.setValueAtTime(volume, t + length * 0.6);
      g.gain.linearRampToValueAtTime(0, t + length);
      s.start(t, offset);
      s.stop(t + length + 0.02);
    } else s.start(t, offset);
  }
  // Returns false when there is no recording, so that the caller can make the sound itself.
  play(name, volume = 1) {
    const s = SOUNDS[name],
      ready = s?.[1].filter((n) => this.buffers.has(n));
    if (!ready?.length) return false;
    this.start(ready[Math.floor(Math.random() * ready.length)], s[0] * volume, vary(s[2]));
    return true;
  }
  // Sets how loud a background loop should be; it starts the first time it is needed. False while there is no recording.
  // MP3 adds a little silence at both ends, so each file repeats its opening at the end and the loop runs inside that.
  // cut: the highest notes that come through, Hz. The same recording can run twice, as in 'crowd#wall'.
  loop(name, volume, fade = 0.5, cut = 20000) {
    const b = this.buffers.get(name.split('#')[0]);
    if (!b) return false;
    let g = this.loops[name];
    if (!g) {
      if (volume < 0.001) return true;
      const s = this.ctx.createBufferSource();
      g = this.loops[name] = this.ctx.createGain();
      g.gain.value = 0;
      s.buffer = b;
      s.loop = true;
      const length = Math.floor(b.duration - LOOP_SPARE + 0.02);
      s.loopStart = 0.2;
      s.loopEnd = 0.2 + length;
      g.tone = this.ctx.createBiquadFilter();
      g.tone.type = 'lowpass';
      g.tone.Q.value = 0.3;
      g.tone.frequency.value = cut;
      s.connect(g.tone).connect(g).connect(this.out);
      s.start(0, 0.2 + Math.random() * (length - 1));
    }
    g.gain.setTargetAtTime(volume, this.ctx.currentTime, fade);
    g.tone.frequency.setTargetAtTime(Math.min(cut, this.ctx.sampleRate / 2), this.ctx.currentTime, fade * 0.7);
    return true;
  }
}

// The engine of the player's car and its tires. Both are recordings that repeat; the engine's idles, and plays faster the faster it runs.
export const revs = (rpm, heavy) => (heavy ? 0.72 : 1) * (0.95 + 2.1 * Math.max(0, Math.min(1, (rpm - 0.16) / 0.84)));
export class Motor {
  constructor(sounds) {
    this.s = sounds;
    this.ctx = sounds.ctx;
    this.off = true;
    this.rate = 1;
  }
  // A recording that repeats, silent at first. Null until it has loaded.
  voice(name, cut) {
    const b = this.s.buffers.get(name);
    if (!b) return null;
    const c = this.ctx,
      src = c.createBufferSource(),
      tone = c.createBiquadFilter(),
      gain = c.createGain();
    src.buffer = b;
    src.loop = true;
    src.loopStart = 0.1;
    src.loopEnd = 0.1 + MOTOR[name];
    tone.type = 'lowpass';
    tone.frequency.value = cut;
    gain.gain.value = 0;
    src.connect(tone).connect(gain).connect(this.s.out);
    src.start(0, 0.1);
    return { src, tone, gain };
  }
  // rpm and load: 0 to 1. slip: how fast the tires scrape, m/s. null: engine off.
  set(m) {
    if (!m && this.off) return;
    this.engine ||= this.voice('engine', 1500);
    this.tires ||= this.voice('squeal', 6000);
    this.echo ||= this.voice('squeal', 4500); // twice, at different speeds: that hides how short it is
    const t = this.ctx.currentTime,
      to = (p, v, k = 0.05) => p.setTargetAtTime(v, t, k);
    this.off = !m;
    if (!m) {
      for (const v of [this.engine, this.tires, this.echo]) if (v) to(v.gain.gain, 0, 0.1);
      return;
    }
    // Changing gear takes a moment, as the engine has to speed up or slow down.
    if (this.engine) {
      to(this.engine.src.playbackRate, revs(m.rpm, m.heavy) * (m.pitch || 1), 0.11);
      to(this.engine.tone.frequency, 1100 + m.rpm * 1700 + m.load * 1800, 0.1);
      to(this.engine.gain.gain, 0.3 + m.rpm * 0.14 + m.load * 0.16, 0.1);
    }
    const s = Math.max(0, Math.min(1, (m.slip - 1.8) / 6));
    [
      [this.tires, 1],
      [this.echo, 0.87],
    ].forEach(([v, k]) => {
      if (v) {
        to(v.gain.gain, s * k * (m.wet > 0.5 ? 0.07 : 0.3), 0.06);
        to(v.src.playbackRate, k * (0.92 + s * 0.14), 0.08);
      }
    });
  }
}
