// Recorded sounds. game.js plays its generated ones instead until these have loaded, or if they cannot be loaded.
// The files are cut from the raw library by tools/pack_sounds.py; the safe, bullets on metal and the tire are computed by tools/make_sounds.py. All peak at the same level, so loudness is set here.
// name: [volume, files (one is picked at random), how much the pitch varies]
export const SOUNDS = {
    punch: [.42, ['punch1', 'punch2', 'punch3', 'punch4'], .08], whoosh: [.10, ['whoosh'], .12], shot: [.45, ['shot'], .04], load: [.26, ['load'], .02], mg: [.34, ['mg'], .05], rocket: [.60, ['rocket'], .05], boom: [.95, ['boom'], .06], collapse: [.65, ['collapse'], .05],
    glass: [.42, ['glass'], .08], clank: [.26, ['clank1', 'clank2', 'clank3'], .14], tire: [.40, ['tire'], .08],
    safeWheel: [.24, ['safeWheel'], .03], safeBolt: [.42, ['safeBolt'], .03], safeSwing: [.30, ['safeSwing'], .05], safeShut: [.62, ['safeShut'], .03],
    beep: [.10, ['beep'], 0], set: [.30, ['set'], .04], good: [.16, ['good'], 0], bad: [.13, ['bad'], 0], note: [.14, ['note'], 0], repair: [.16, ['repair'], .05], alarm: [.20, ['alarm'], 0],
    honk: [.10, ['honk1', 'honk2'], .12], doorOpen: [.13, ['doorOpen'], .06], doorClose: [.15, ['doorClose'], .06], carOpen: [.22, ['carOpen'], .03], carClose: [.30, ['carClose'], .03]
};
export const VOICES = ['voice1', 'voice2'], LOOPS = ['street', 'crowd', 'rain', 'chase', 'drive'];
const LOOP_SPARE = .5, vary = k => 1 + (Math.random() * 2 - 1) * k;
export class Sounds {
    constructor() { this.buffers = new Map(); this.loops = {}; this.started = false }
    // Call once there is an AudioContext. Files arrive in the background; one that fails keeps its generated stand-in.
    load(ctx) {
        if (this.started) return; this.started = true; this.ctx = ctx; this.out = ctx.createDynamicsCompressor(); this.out.threshold.value = -8; this.out.ratio.value = 6; this.out.connect(ctx.destination);
        for (const n of [...Object.values(SOUNDS).flatMap(s => s[1]), ...VOICES, ...LOOPS]) fetch(new URL('./assets/sounds/' + n + '.mp3', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).then(b => this.buffers.set(n, b)).catch(e => console.warn('Sound unavailable: ' + n, e))
    }
    start(name, volume, rate = 1, at = 0, offset = 0, length) {
        const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime + at; s.buffer = this.buffers.get(name); s.playbackRate.value = rate; g.gain.value = volume; s.connect(g).connect(this.out);
        if (length) { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + .012); g.gain.setValueAtTime(volume, t + length * .6); g.gain.linearRampToValueAtTime(0, t + length); s.start(t, offset); s.stop(t + length + .02) } else s.start(t, offset)
    }
    // Returns false when there is no recording, so that the caller can make the sound itself.
    play(name, volume = 1) {
        if (name === 'voice') return this.babble(volume); const s = SOUNDS[name], ready = s?.[1].filter(n => this.buffers.has(n)); if (!ready?.length) return false;
        this.start(ready[Math.floor(Math.random() * ready.length)], s[0] * volume, vary(s[2])); return true
    }
    // Alien speech: a few syllables snipped from creature recordings, at a pitch that belongs to this speaker.
    babble(volume) {
        if (!VOICES.every(n => this.buffers.has(n))) return false; const base = .9 + Math.random() * .9; let at = 0;
        for (let i = 4 + Math.random() * 4 | 0; i > 0; i--) { const n = Math.random() < .4 ? VOICES[0] : VOICES[1], len = .09 + Math.random() * .11, rate = base * vary(.22), room = Math.max(0, this.buffers.get(n).duration - len * rate - .05); this.start(n, .20 * volume, rate, at, n === VOICES[0] ? 0 : Math.random() * room, len); at += len * .85 + Math.random() * .04 } return true
    }
    // Sets how loud a background loop should be; it starts the first time it is needed. False while there is no recording.
    // MP3 adds a little silence at both ends, so each file repeats its opening at the end and the loop runs inside that.
    loop(name, volume, fade = .5) {
        const b = this.buffers.get(name); if (!b) return false; let g = this.loops[name];
        if (!g) { if (volume < .001) return true; const s = this.ctx.createBufferSource(); g = this.loops[name] = this.ctx.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; const length = Math.floor(b.duration - LOOP_SPARE + .02); s.loopStart = .2; s.loopEnd = .2 + length; s.connect(g).connect(this.out); s.start(0, .2 + Math.random() * (length - 1)) }
        g.gain.setTargetAtTime(volume, this.ctx.currentTime, fade); return true
    }
}

// The engine of the player's car, its tires on the road and the wind. All of it is generated, because it follows the speed exactly.
export class Motor {
    constructor(ctx, out) {
        this.ctx = ctx; this.gain = ctx.createGain(); this.gain.gain.value = 0; this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = .8; this.tone.connect(this.gain).connect(out);
        this.parts = [['sawtooth', 1, .30], ['sawtooth', 1.006, .24], ['square', .5, .20], ['triangle', 2.01, .12]].map(([type, k, v]) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; g.gain.value = v; o.connect(g).connect(this.tone); o.start(); return { o, k } });
        const n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; this.cry = ctx.createBiquadFilter(); this.cry.type = 'bandpass'; this.cry.Q.value = 7; this.tires = ctx.createGain(); this.tires.gain.value = 0; s.connect(this.cry).connect(this.tires).connect(out); s.start()
    }
    // rpm and load: 0 to 1. slip: how fast the tires scrape, m/s. null: engine off.
    set(m) {
        if (!m && this.off) return; this.off = !m; const t = this.ctx.currentTime, to = (p, v, k = .05) => p.setTargetAtTime(v, t, k); if (!m) { to(this.gain.gain, 0, .12); to(this.tires.gain, 0); return }
        const f = (m.heavy ? 34 : 46) + m.rpm * (m.heavy ? 88 : 150); for (const { o, k } of this.parts) to(o.frequency, f * k); to(this.tone.frequency, 240 + m.rpm * 900 + m.load * 650, .08); to(this.gain.gain, .045 + m.rpm * .045 + m.load * .045, .08);
        const s = Math.max(0, Math.min(1, (m.slip - 1.6) / 7)); to(this.cry.frequency, (m.wet > .5 ? 2600 : 900) + s * 420, .06); to(this.tires.gain, s * (m.wet > .5 ? .22 : .5), .05)
    }
}
