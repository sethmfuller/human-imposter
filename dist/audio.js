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
export const VOICES = ['voice1', 'voice2'], LOOPS = ['street', 'crowd', 'rain', 'chase', 'drive', 'fire', 'water'], MOTOR = { engine: 14, squeal: .7 }; // seconds after which the last two repeat, as in tools/pack_sounds.py
const LOOP_SPARE = .5, vary = k => 1 + (Math.random() * 2 - 1) * k;
export class Sounds {
    constructor() { this.buffers = new Map(); this.loops = {}; this.started = false }
    // Call once there is an AudioContext. Files arrive in the background; one that fails keeps its generated stand-in.
    load(ctx) {
        if (this.started) return; this.started = true; this.ctx = ctx; this.out = ctx.createDynamicsCompressor(); this.out.threshold.value = -8; this.out.ratio.value = 6; this.out.connect(ctx.destination);
        for (const n of [...Object.values(SOUNDS).flatMap(s => s[1]), ...VOICES, ...LOOPS, ...Object.keys(MOTOR)]) fetch(new URL('./assets/sounds/' + n + '.mp3', import.meta.url)).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() }).then(b => ctx.decodeAudioData(b)).then(b => this.buffers.set(n, b)).catch(e => console.warn('Sound unavailable: ' + n, e))
    }
    start(name, volume, rate = 1, at = 0, offset = 0, length) {
        const s = this.ctx.createBufferSource(), g = this.ctx.createGain(), t = this.ctx.currentTime + at; s.buffer = this.buffers.get(name); s.playbackRate.value = rate; g.gain.value = volume; s.connect(g).connect(this.to || this.out);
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
    // cut: the highest notes that come through, Hz. The same recording can run twice, as in 'crowd#wall'.
    loop(name, volume, fade = .5, cut = 20000) {
        const b = this.buffers.get(name.split('#')[0]); if (!b) return false; let g = this.loops[name];
        if (!g) { if (volume < .001) return true; const s = this.ctx.createBufferSource(); g = this.loops[name] = this.ctx.createGain(); g.gain.value = 0; s.buffer = b; s.loop = true; const length = Math.floor(b.duration - LOOP_SPARE + .02); s.loopStart = .2; s.loopEnd = .2 + length; g.tone = this.ctx.createBiquadFilter(); g.tone.type = 'lowpass'; g.tone.Q.value = .3; g.tone.frequency.value = cut; s.connect(g.tone).connect(g).connect(this.out); s.start(0, .2 + Math.random() * (length - 1)) }
        g.gain.setTargetAtTime(volume, this.ctx.currentTime, fade); g.tone.frequency.setTargetAtTime(Math.min(cut, this.ctx.sampleRate / 2), this.ctx.currentTime, fade * .7); return true
    }
}

// The engine of the player's car and its tires. Both are recordings that repeat; the engine's idles, and plays faster the faster it runs.
export const revs = (rpm, heavy) => (heavy ? .72 : 1) * (.95 + 2.1 * Math.max(0, Math.min(1, (rpm - .16) / .84)));
export class Motor {
    constructor(sounds) { this.s = sounds; this.ctx = sounds.ctx; this.off = true; this.rate = 1 }
    // A recording that repeats, silent at first. Null until it has loaded.
    voice(name, cut) {
        const b = this.s.buffers.get(name); if (!b) return null; const c = this.ctx, src = c.createBufferSource(), tone = c.createBiquadFilter(), gain = c.createGain(); src.buffer = b; src.loop = true; src.loopStart = .1; src.loopEnd = .1 + MOTOR[name]; tone.type = 'lowpass'; tone.frequency.value = cut; gain.gain.value = 0;
        src.connect(tone).connect(gain).connect(this.s.out); src.start(0, .1); return { src, tone, gain }
    }
    // rpm and load: 0 to 1. slip: how fast the tires scrape, m/s. null: engine off.
    set(m) {
        if (!m && this.off) return; this.engine ||= this.voice('engine', 1500); this.tires ||= this.voice('squeal', 6000); this.echo ||= this.voice('squeal', 4500); // twice, at different speeds: that hides how short it is
        const t = this.ctx.currentTime, to = (p, v, k = .05) => p.setTargetAtTime(v, t, k);
        this.off = !m; if (!m) { for (const v of [this.engine, this.tires, this.echo]) if (v) to(v.gain.gain, 0, .1); return }
        // Changing gear takes a moment, as the engine has to speed up or slow down.
        if (this.engine) { to(this.engine.src.playbackRate, revs(m.rpm, m.heavy) * (m.pitch || 1), .11); to(this.engine.tone.frequency, 1100 + m.rpm * 1700 + m.load * 1800, .1); to(this.engine.gain.gain, .30 + m.rpm * .14 + m.load * .16, .1) }
        const s = Math.max(0, Math.min(1, (m.slip - 1.8) / 6)); [[this.tires, 1], [this.echo, .87]].forEach(([v, k]) => { if (v) { to(v.gain.gain, s * k * (m.wet > .5 ? .07 : .30), .06); to(v.src.playbackRate, k * (.92 + s * .14), .08) } })
    }
}
