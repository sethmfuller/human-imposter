// Every sound the game makes: recordings, the generated cues that stand in for them, and the city in the background.
import { Voices } from './voices.js';
import { tuned } from '../vehicles/tuning.js';
import { VEHICLES } from '../vehicles/models.js';
import { MOTOS } from '../vehicles/moto.js';
import { Motor, Sounds } from './audio.js';
import { Music } from './music.js';
import { HANDLING, gears } from '../vehicles/drive.js';
import { state } from '../core/state.js';
import { E, keys, player, touch } from '../core/basics.js';
import { activePart, insideBuilding } from '../world/collision.js';

export const recorded = new Sounds();
export const voices = new Voices(null, (at) => {
  if (!audio || audio.state === 'suspended') return null;
  return [audio, state.ears?.bus('voice', at) || recorded.out || audio.destination];
});
export const music = new Music();
let dest = null; // where sounds are (acoustics.js), and where the one being made goes
export let audio = null;
// How loud something this far away should be.
export const nearness = (x, z) => Math.max(0.15, 1 / (1 + (Math.hypot(x - player.x, z - player.z) / 38) ** 2));
// Short synthesised cues: [wave, start seconds, frequency from, to, length, volume]
const CUES = {
  whistle: [
    ['square', 0, 2350, 2450, 0.16, 0.02],
    ['sine', 0, 2480, 2390, 0.16, 0.03],
    ['square', 0.2, 2350, 2480, 0.42, 0.022],
    ['sine', 0.2, 2490, 2380, 0.42, 0.03],
  ],
  till: [
    ['sine', 0, 1980, 1960, 0.1, 0.02],
    ['sine', 0.07, 2640, 2620, 0.3, 0.022],
    ['triangle', 0.02, 300, 210, 0.09, 0.03],
  ],
  bell2: [
    ['sine', 0, 1560, 1540, 0.32, 0.03],
    ['sine', 0, 2340, 2330, 0.22, 0.014],
    ['sine', 0.17, 1560, 1540, 0.4, 0.03],
    ['sine', 0.17, 2340, 2330, 0.28, 0.014],
  ],
  cutlery: [
    ['sine', 0, 3150, 3080, 0.09, 0.012],
    ['sine', 0.05, 4300, 4210, 0.07, 0.007],
    ['triangle', 0.21, 2650, 2600, 0.06, 0.006],
  ],
  coo: [
    ['sine', 0, 330, 410, 0.16, 0.018],
    ['sine', 0.18, 430, 360, 0.34, 0.022],
    ['sine', 0.6, 370, 330, 0.22, 0.014],
  ],
  radio: [
    ['square', 0, 1900, 1700, 0.035, 0.014],
    ['square', 0.05, 900, 2100, 0.03, 0.01],
  ],
  beam: [
    ['sine', 0, 90, 520, 0.75, 0.05],
    ['sine', 0, 181, 1046, 0.75, 0.03],
    ['triangle', 0.05, 1400, 3600, 0.7, 0.01],
    ['sine', 0.55, 1568, 1560, 1.3, 0.035],
    ['sine', 0.6, 2349, 2340, 1.1, 0.02],
    ['sine', 0.62, 65, 40, 0.7, 0.1],
  ],
  toll: [
    ['sine', 0, 196, 194, 2.6, 0.09],
    ['sine', 0, 392, 390, 1.8, 0.05],
    ['sine', 0, 470, 468, 1.3, 0.035],
    ['sine', 0, 784, 780, 0.8, 0.02],
    ['triangle', 0, 1180, 1160, 0.18, 0.02],
  ],
  bell: [
    ['sine', 0, 2350, 2330, 0.5, 0.03],
    ['sine', 0.13, 2350, 2330, 0.6, 0.03],
    ['sine', 0, 5900, 5880, 0.2, 0.008],
  ],
  beep: [['square', 0, 1500, 1500, 0.05, 0.02]],
  set: [
    ['square', 0, 300, 180, 0.05, 0.03],
    ['sine', 0.08, 900, 1300, 0.09, 0.03],
  ],
  doorSlide: [['sine', 0, 130, 210, 0.2, 0.018]],
  doorOpen: [
    ['square', 0, 950, 500, 0.03, 0.012],
    ['triangle', 0.05, 150, 190, 0.24, 0.014],
  ],
  doorClose: [
    ['sine', 0, 200, 120, 0.3, 0.012],
    ['triangle', 0.5, 85, 55, 0.09, 0.03],
  ],
  shutter: Array.from({ length: 15 }, (_, i) => ['square', i * 0.1, i % 2 ? 120 : 150, 70, 0.06, 0.012]),
  good: [
    ['sine', 0, 520, 520, 0.12, 0.04],
    ['sine', 0.1, 780, 780, 0.2, 0.04],
  ],
  bad: [['square', 0, 190, 120, 0.3, 0.025]],
  note: [['sine', 0, 1250, 1500, 0.07, 0.02]],
  alarm: [0, 0.32, 0.64, 0.96].flatMap((t) => [
    ['sawtooth', t, 420, 760, 0.16, 0.035],
    ['sawtooth', t + 0.16, 760, 420, 0.16, 0.035],
  ]),
};
// Bursts of filtered noise under a falling tone: [noise seconds, filter from, to, noise volume, tone from, to, tone volume]
const BANGS = {
  shot: [0.22, 5200, 500, 0.22, 190, 48, 0.16],
  boom: [1.5, 1500, 55, 0.5, 95, 24, 0.42],
  mg: [0.13, 3800, 420, 0.2, 150, 50, 0.14],
  rocket: [0.9, 2600, 260, 0.3, 120, 40, 0.2],
  punch: [0.09, 900, 180, 0.22, 150, 52, 0.2],
  glass: [0.5, 9000, 4500, 0.1, 0, 0, 0],
  clank: [0.1, 7000, 1500, 0.1, 900, 500, 0.05],
  tire: [0.5, 6000, 2500, 0.22, 120, 40, 0.2],
  safeWheel: [0.8, 4000, 900, 0.05, 0, 0, 0],
  safeBolt: [0.4, 900, 120, 0.2, 120, 60, 0.2],
  safeSwing: [1.6, 400, 160, 0.12, 80, 60, 0.03],
  safeShut: [0.8, 800, 60, 0.35, 70, 30, 0.3],
  whoosh: [0.16, 500, 1500, 0.035, 0, 0, 0],
  plop: [0.16, 1400, 300, 0.08, 420, 140, 0.07],
  reel: [0.05, 5200, 3000, 0.03, 0, 0, 0],
  knock: [0.14, 2600, 500, 0.07, 340, 190, 0.09],
  chip: [0.2, 6800, 900, 0.13, 420, 160, 0.03],
  splinter: [0.17, 3400, 420, 0.17, 300, 120, 0.1],
  thud: [0.12, 700, 120, 0.16, 120, 58, 0.14],
  spray: [0.75, 5200, 3600, 0.05, 0, 0, 0],
  bounce: [0.1, 700, 160, 0.1, 150, 70, 0.16],
};
let hiss = null;
function bang([len, a, b, vol, ta, tb, tv]) {
  if (!hiss) {
    const n = audio.sampleRate * 2,
      d = (hiss = audio.createBuffer(1, n, audio.sampleRate)).getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = audio.currentTime,
    s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(a, t);
  f.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start(t, Math.random() * 0.4, len + 0.05);
  if (tv) {
    const o = audio.createOscillator(),
      v = audio.createGain();
    o.frequency.setValueAtTime(ta, t);
    o.frequency.exponentialRampToValueAtTime(tb, t + len);
    v.gain.setValueAtTime(tv, t);
    v.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(v).connect(dest || audio.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  }
}
// at: [x, z, y], where it comes from. Without it, the player makes it.
export function sound(mode, volume = 1, at = null) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    recorded.load(audio);
    state.ears?.start(audio, recorded.out);
    if (mode === 'step' && state.ears) {
      state.ears.step(volume, at);
      return;
    }
    if (mode === 'voice') {
      voices.cue(volume, at);
      return;
    }
    dest = recorded.to = state.ears?.bus(mode, at) || null;
    if (mode === 'applause') {
      applause(volume);
      return;
    }
    if (mode === 'thunder') {
      thunder(volume);
      return;
    }
    if (mode === 'breath') {
      breath(volume);
      return;
    }
    if (mode === 'wings') {
      wings(volume);
      return;
    }
    if (recorded.play(mode, volume) || ['load', 'collapse', 'carOpen', 'carClose'].includes(mode)) return;
    if (BANGS[mode]) {
      bang(BANGS[mode]);
      return;
    }
    let t = audio.currentTime;
    const cue = CUES[mode];
    if (cue) {
      for (const [w, at, a, b, len, vol] of cue) {
        const o = audio.createOscillator(),
          g = audio.createGain();
        o.type = w;
        o.frequency.setValueAtTime(a, t + at);
        o.frequency.exponentialRampToValueAtTime(b, t + at + len);
        g.gain.setValueAtTime(vol, t + at);
        g.gain.exponentialRampToValueAtTime(0.0008, t + at + len);
        o.connect(g).connect(dest || audio.destination);
        o.start(t + at);
        o.stop(t + at + len + 0.02);
      }
      return;
    }
    let osc = audio.createOscillator(),
      gain = audio.createGain();
    if (mode === 'honk' || mode === 'step') {
      osc.type = mode === 'honk' ? 'sawtooth' : 'sine';
      osc.frequency.value = mode === 'honk' ? 392 : 70 + Math.random() * 25;
      gain.gain.setValueAtTime(mode === 'honk' ? 0.03 : 0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (mode === 'honk' ? 0.38 : 0.07));
      osc.connect(gain).connect(dest || audio.destination);
      osc.start();
      osc.stop(t + 0.4);
      return;
    }
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(770, t + 0.25);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain).connect(dest || audio.destination);
    osc.start();
    osc.stop(t + 0.27);
  } catch {}
}
// Continuous city ambience: filtered noise for traffic and rain, driven by the surroundings each second.
let ambience = null;
// Two dozen pairs of hands, each at its own speed: short bursts of noise that begin one after another and die away.
let clapping = null;
// Near thunder cracks first; far away only the rolling is left.
function thunder(volume) {
  if (!hiss) bang([0.02, 200, 100, 0.0009, 0, 0, 0]);
  const t = audio.currentTime,
    len = 3.5 + Math.random() * 2.5,
    part = (type, a, b, at, l, vol) => {
      const s = audio.createBufferSource(),
        f = audio.createBiquadFilter(),
        g = audio.createGain();
      s.buffer = hiss;
      s.loop = true;
      f.type = type;
      f.frequency.setValueAtTime(a, t + at);
      f.frequency.exponentialRampToValueAtTime(b, t + at + l);
      g.gain.setValueAtTime(0.0008, t + at);
      g.gain.exponentialRampToValueAtTime(vol, t + at + Math.min(0.25, l * 0.1));
      g.gain.exponentialRampToValueAtTime(0.0008, t + at + l);
      s.connect(f)
        .connect(g)
        .connect(dest || audio.destination);
      s.start(t + at, Math.random());
      s.stop(t + at + l + 0.05);
    };
  if (volume > 0.6) part('lowpass', 3800, 300, 0, 0.7, 0.2 * volume);
  part('lowpass', 260, 55, 0, len, 0.75 * volume);
  for (let i = 0; i < 3; i++)
    part('lowpass', 170, 50, 0.4 + i * 0.8 + Math.random() * 0.5, 1.6, 0.5 * volume * (1 - i * 0.22));
}
// One breath of the player's own, out and a little in again. volume: how hard they breathe, 0 to 1.
function breath(volume) {
  if (!hiss) bang([0.02, 200, 100, 0.0009, 0, 0, 0]);
  const t = audio.currentTime;
  for (const [at, len, from, to, vol] of [
    [0, 0.42, 1100, 620, 0.028],
    [0.5, 0.34, 1300, 1900, 0.013],
  ]) {
    const s = audio.createBufferSource(),
      f = audio.createBiquadFilter(),
      g = audio.createGain();
    s.buffer = hiss;
    f.type = 'bandpass';
    f.Q.value = 1.1;
    f.frequency.setValueAtTime(from, t + at);
    f.frequency.linearRampToValueAtTime(to, t + at + len);
    g.gain.setValueAtTime(0, t + at);
    g.gain.linearRampToValueAtTime(vol * volume, t + at + len * 0.35);
    g.gain.linearRampToValueAtTime(0, t + at + len);
    s.connect(f)
      .connect(g)
      .connect(dest || audio.destination);
    s.start(t + at, Math.random());
    s.stop(t + at + len + 0.05);
  }
}
// A flock taking off: claps of many wings, quick at first, fading as they climb.
function wings(volume) {
  if (!hiss) bang([0.02, 200, 100, 0.0009, 0, 0, 0]);
  const t = audio.currentTime,
    s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  s.loop = true;
  f.type = 'bandpass';
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(1500, t);
  f.frequency.linearRampToValueAtTime(800, t + 1.6);
  g.gain.setValueAtTime(0.0008, t);
  for (let i = 0, at = 0.01; i < 26; i++) {
    const v = 0.1 * volume * (1 - i / 27) * (0.5 + Math.random() * 0.7);
    g.gain.linearRampToValueAtTime(v, t + at + 0.012);
    g.gain.linearRampToValueAtTime(0.12 * v, t + at + 0.042);
    at += 0.045 + i * 0.0012 + Math.random() * 0.012;
  }
  g.gain.linearRampToValueAtTime(0, t + 1.8);
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start(t, Math.random());
  s.stop(t + 1.9);
}
function applause(volume) {
  if (!clapping) {
    const r = audio.sampleRate,
      n = Math.round(r * 4.4),
      d = (clapping = audio.createBuffer(1, n, r)).getChannelData(0);
    for (let k = 0; k < 24; k++) {
      const gap = 0.17 + Math.random() * 0.1,
        own = 0.3 + Math.random() * 0.7,
        stop = 3.3 + Math.random() * 0.9;
      for (let t = Math.random() * 0.9; t < stop; t += gap * (0.9 + Math.random() * 0.2)) {
        const a = Math.floor(t * r),
          v = own * (t > 3 ? Math.max(0, (4.3 - t) / 1.3) : 1) * 0.22;
        for (let i = 0; i < r * 0.03 && a + i < n; i++)
          d[a + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / (r * 0.006));
      }
    }
  }
  const s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = clapping;
  f.type = 'bandpass';
  f.frequency.value = 1300;
  f.Q.value = 0.6;
  g.gain.value = 0.42 * volume;
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start();
}
// The siren of the nearest police car: one tone that rises and falls.
function wail() {
  const o = audio.createOscillator(),
    l = audio.createOscillator(),
    d = audio.createGain(),
    f = audio.createBiquadFilter(),
    v = audio.createGain();
  o.type = 'sawtooth';
  o.frequency.value = 820;
  l.frequency.value = 0.55;
  d.gain.value = 290;
  f.type = 'lowpass';
  f.frequency.value = 1900;
  v.gain.value = 0;
  l.connect(d).connect(o.frequency);
  o.connect(f).connect(v).connect(audio.destination);
  o.start();
  l.start();
  return v;
}
export function ambient() {
  try {
    if (!state.started) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    recorded.load(audio);
    state.ears?.start(audio, recorded.out);
    if (!ambience) {
      const n = audio.sampleRate * 3,
        b = audio.createBuffer(1, n, audio.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const mk = (type, f, q) => {
        const s = audio.createBufferSource();
        s.buffer = b;
        s.loop = true;
        const w = audio.createBiquadFilter();
        w.type = type;
        w.frequency.value = f;
        w.Q.value = q;
        const v = audio.createGain();
        v.gain.value = 0;
        s.connect(w).connect(v).connect(audio.destination);
        s.start(0, Math.random() * 2);
        return { w, v };
      };
      ambience = {
        road: mk('lowpass', 210, 0.6),
        rain: mk('highpass', 2600, 0.3),
        talk: mk('bandpass', 520, 1.4),
        siren: wail(),
      };
    }
    const at = insideBuilding(),
      inside = !!at,
      air = (heardAir = openAir()),
      t = audio.currentTime,
      mute = state.paused ? 0 : 1;
    let cars = 0;
    for (const c of state.life.cars) {
      const d = Math.hypot(c.x - player.x, c.z - player.z);
      cars += c.v / (6 + d);
    }
    let folk = 0,
      behind = 0;
    for (const p of state.life.people)
      if (p.dist < 9 && Math.abs(p.y - player.y) < 4) {
        const k = inside ? (p.room?.b === at ? 1 : p.room ? 0 : air) : p.room ? 0 : 1;
        folk += k / (1 + p.dist);
        behind += (1 - k) / (1 + p.dist);
      }
    // What comes through walls and shut windows has lost its high notes.
    const wall = inside ? Math.max(air, 0.16) : air,
      dull = inside ? 700 + air * air * 12000 : state.vehicle && state.vehicle.type !== 'tank' ? 1500 : 20000;
    // Walls keep the city out: indoors only the people in the same building are heard, and whatever comes in through an open door.
    // Recordings carry the place; the generated road noise underneath follows the cars that are really nearby.
    const day = state.hour > 7 && state.hour < 21 ? 1 : 0.5,
      speed = state.vehicle ? Math.abs(state.vehicle.speed) : 0,
      has = (n, v, fade, cut) => recorded.loop(n, mute * v, fade, cut);
    has('street', (state.vehicle ? 0.16 : 0.38) * wall * day * (1 - state.upHill * 0.88), 0.15, dull);
    has('crowd#wall', Math.min(0.16, behind * 0.04), 0.6, 480);
    has('drive', state.vehicle ? 0.08 + Math.min(0.34, speed * 0.014) : 0);
    has('chase', state.cover.story && state.cover.cover.exposed && !state.radio.heard ? 0.42 : 0);
    {
      let near = 1e9;
      for (const c of [...state.pursuit.sirens, ...state.fire.sirens, ...E.services.sirens])
        near = Math.min(near, Math.hypot(c.x - player.x, c.z - player.z));
      ambience.siren.gain.setTargetAtTime(mute * air * (near < 1e9 ? 0.03 / (1 + (near / 30) ** 2) : 0), t, 0.3);
    }
    {
      const [f, w] = state.fire.loud();
      has('fire', Math.min(0.6, f * 0.7));
      has('water', Math.min(0.4, w * 0.45));
    }
    const rainy = has(
        'rain',
        state.raining ? (state.vehicle ? 0.3 : 0.5) * (inside ? Math.max(air, 0.3) : air) : 0,
        0.15,
        state.vehicle ? 2400 : inside ? 1100 + air * air * 12000 : 20000,
      ),
      chatty = has('crowd', Math.min(0.3, folk * 0.05) * (inside ? 1 : 0.45));
    ambience.road.v.gain.setTargetAtTime(
      mute * Math.max(Math.min(0.11, 0.012 + cars * 0.018) * air, player.y < -2 ? state.subway.speed * 0.009 : 0),
      t,
      0.15,
    );
    ambience.rain.v.gain.setTargetAtTime(mute * (state.raining && !rainy ? 0.035 * air : 0), t, 0.5);
    ambience.talk.v.gain.setTargetAtTime(
      mute * (chatty ? 0 : 1) * Math.min(0.02, folk * 0.004) * (0.6 + Math.random() * 0.8),
      t,
      0.3,
    );
  } catch {}
}
// How much of the outdoors reaches the player, 0 to 1. Outside it is everything. Indoors it is what comes in through the doors of
// this building, as far as they stand open and fading with distance, and nothing once they are shut.
export let heardAir = 0;
export function openAir() {
  if (state.deep > 0.02) return Math.max(0, 1 - state.deep * 1.2);
  if (state.rides.shade) return 1 - state.rides.shade * 0.65;
  const b = insideBuilding();
  if (!b || state.vehicle || player.y > b.roof - 0.2) return 1;
  let most = 0;
  for (const o of b.ch.doors)
    if (o.p.b === b) {
      const open = activePart(o.p) ? o.t : 1;
      if (open > 0)
        most = Math.max(
          most,
          (0.9 * open) / (1 + (Math.hypot(o.x - player.x, o.y - player.y, o.z - player.z) / 8) ** 2),
        );
    }
  return most;
}
export let motor = null;
export function hum() {
  const ridden = state.bikes.on?.kind ? state.bikes.on : null;
  if (!motor && (state.vehicle || ridden) && recorded.ctx) motor = new Motor(recorded);
  if (!motor) return;
  if (ridden && !state.paused) {
    const g = gears(ridden.v, MOTOS[ridden.kind].top, ridden.gear);
    ridden.gear = g.gear;
    motor.set({
      rpm: g.rpm,
      load: ridden.push || 0,
      slip: ridden.braking && ridden.v > 9 ? 3.2 : 0,
      pitch: MOTOS[ridden.kind].pitch,
      wet: state.wetness,
    });
    return;
  }
  if (!state.vehicle || state.paused) {
    motor.set(null);
    return;
  }
  const v = state.vehicle,
    g = gears(v.speed, tuned(HANDLING[v.type], v.tune).top, v.gear);
  v.gear = g.gear;
  motor.set({
    rpm: g.rpm,
    load: keys.has('KeyW') || keys.has('ArrowUp') || touch.z < -0.1 ? 1 : 0,
    slip: v.wreck ? 0 : v.slip || 0,
    heavy: VEHICLES[v.type].H > 2.2,
    wet: state.wetness,
  });
}
