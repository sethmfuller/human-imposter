// The music: recorded songs, made into MP3s by tools/pack_music.py. They play one after another, each slowly blending into the next;
// then the city is left to itself for a while before they come back in another order. A chase has its own loop (see ambient() in cues.js), so the songs wait until it is over.
// Pure: lay(), loud(). Music plays them.
export const SONGS = ['bounce', 'levelup'],
  BLEND = 10,
  RISE = 4,
  REST = [60, 150]; // seconds: one song into the next, out of silence, and the silence in between
// When each song of a set starts and ends, in seconds. songs: [name, length].
export function lay(songs) {
  let at = 0;
  return songs.map(([name, length], i) => {
    const s = { name, from: at, to: at + length, rise: i ? BLEND : RISE };
    at = s.to - BLEND;
    return s;
  });
}
// How loud a song is at a moment of its set. Two that overlap always add up to the same power, so the blend has no dip.
export function loud(s, at) {
  const k = Math.max(0, Math.min(1, (at - s.from) / s.rise, (s.to - at) / BLEND));
  return Math.sin((k * Math.PI) / 2);
}
const KEY = 'human-imposter-music-v1',
  LEVEL = 0.5,
  HOLD = 3,
  POINT = 0.5; // loudness at full volume, seconds to fade before stopping, seconds between points of a fade
export class Music {
  constructor() {
    this.volume = 0.6;
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (typeof v === 'number' && v >= 0 && v <= 1) this.volume = v;
    } catch {}
    this.at = 0;
    this.held = HOLD;
    this.songs = null;
    this.playing = new Map();
  }
  set(v) {
    this.volume = v;
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch {}
  }
  // Songs are only fetched once they are wanted. One that fails is left out.
  load(c) {
    this.ctx = c;
    this.out = c.createGain();
    this.out.gain.value = 0;
    this.out.connect(c.destination);
    const got = new Map();
    Promise.all(
      SONGS.map((n) =>
        fetch(new URL('../assets/music/' + n + '.mp3', import.meta.url))
          .then((r) => {
            if (!r.ok) throw new Error(r.status);
            return r.arrayBuffer();
          })
          .then((b) => c.decodeAudioData(b))
          .then((b) => got.set(n, b))
          .catch((e) => console.warn('Song unavailable: ' + n, e)),
      ),
    ).then(() => {
      this.order = SONGS.filter((n) => got.has(n));
      this.buffers = got;
    });
  }
  // Starts a song wherever the set has got to. Its fades are planned ahead on the audio clock, so they also happen in a hidden tab.
  start(s, t) {
    const c = this.ctx,
      src = c.createBufferSource(),
      g = c.createGain();
    src.buffer = this.buffers.get(s.name);
    g.gain.setValueAtTime(loud(s, this.at), t);
    for (let a = this.at + POINT; a < s.to + POINT; a += POINT)
      g.gain.linearRampToValueAtTime(loud(s, a), t + a - this.at);
    src.connect(g).connect(this.out);
    src.start(t, this.at - s.from);
    this.playing.set(s, src);
  }
  stop(s) {
    const src = this.playing.get(s);
    src.stop();
    src.disconnect();
    this.playing.delete(s);
  }
  // quiet: paused, or music has no place here. exposed: a chase is on. Either way the songs later go on where they stopped. Call every frame.
  update(ctx, { exposed = false, quiet = false }) {
    if (!ctx || ctx.state !== 'running') return;
    const still = quiet || exposed || !this.volume,
      t = ctx.currentTime,
      dt = t - (this.last ?? t);
    this.last = t;
    if (!this.ctx) {
      if (still) return;
      this.load(ctx);
    }
    if (!this.buffers?.size) return;
    this.out.gain.setTargetAtTime(still ? 0 : this.volume * LEVEL, t, quiet ? 0.25 : exposed ? 0.6 : 1);
    this.held = still ? this.held + dt : 0;
    if (this.held >= HOLD) {
      for (const s of [...this.playing.keys()]) this.stop(s);
      return;
    }
    this.at += dt;
    if (!this.songs || this.at >= this.songs.at(-1).to + this.rest) {
      for (const s of [...this.playing.keys()]) this.stop(s);
      this.songs = lay(this.order.map((n) => [n, this.buffers.get(n).duration]));
      this.order.reverse();
      this.rest = REST[0] + Math.random() * (REST[1] - REST[0]);
      this.at = 0;
    }
    for (const s of this.songs) {
      const on = this.at >= s.from && this.at < s.to;
      if (on && !this.playing.has(s)) this.start(s, t);
      else if (!on && this.playing.has(s)) this.stop(s);
    }
  }
}
