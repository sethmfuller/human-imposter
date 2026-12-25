// Where a sound is: rooms and tunnels answer, walls take the high notes away, and every floor has its own footstep.
// ROOMS, STEPS, UNDER, space(), through(), side(), impulse() and top() are pure; Acoustics puts them between a sound and the loudspeakers.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// How a place answers: [how loud, seconds until it has died away, seconds until the first answer, how dull it is (0 bright, 1 dark)]
export const ROOMS = {
  open: [0, 0.1, 0, 1],
  street: [0.07, 0.9, 0.085, 0.75],
  cabin: [0, 0.1, 0, 1],
  room: [0.13, 0.45, 0.012, 0.6],
  hall: [0.3, 1.7, 0.028, 0.45],
  station: [0.38, 2.6, 0.04, 0.45],
  tunnel: [0.46, 3.4, 0.055, 0.6],
};
// Which of them somebody is in. o: {deep, tunnel, vault: 0..1; vehicle; area: m² of the building they are in, or 0; big: a building with one large room; high: metres above the street; green: in a park}
export const space = (o) =>
  o.vault
    ? 'hall'
    : o.tunnel > 0.5
      ? 'tunnel'
      : o.deep > 0.4
        ? 'station'
        : o.vehicle
          ? 'cabin'
          : o.area
            ? o.big || o.area > 520
              ? 'hall'
              : 'room'
            : o.green || o.high > 9
              ? 'open'
              : 'street';
// What reaches the ear. clear: nothing solid in between; same: both in the same room, or both outside; metres → {cut: Hz that still pass, gain}
export function through({ clear, same, d }) {
  const air = clamp(19000 / (1 + d / 70), 2600, 19000);
  return clear
    ? same
      ? { cut: air, gain: 1 }
      : { cut: Math.min(air, 3600), gain: 0.75 }
    : same
      ? { cut: Math.min(air, 3000), gain: 0.8 }
      : { cut: clamp(900 - d * 8, 380, 900), gain: 0.5 };
}
// How far to the right a sound is, -1 to 1, for somebody at 0,0 who looks along yaw. Close by it is in both ears.
export function side(dx, dz, yaw) {
  const d = Math.hypot(dx, dz);
  return d < 0.01 ? 0 : clamp((dx * Math.cos(yaw) - dz * Math.sin(yaw)) / d, -1, 1) * Math.min(1, d / 3) * 0.8;
}
// The answer itself: a few early reflections, then a tail that gets quieter and duller. One ear.
export function impulse(name, rate, r = Math.random) {
  const [, len, first, dark] = ROOMS[name],
    n = Math.max(1, Math.round(rate * (len + first))),
    d = new Float32Array(n),
    a = Math.round(first * rate);
  let y = 0;
  for (let i = a; i < n; i++) {
    const t = (i - a) / rate / len,
      k = clamp(1 - dark * (0.45 + t * 0.5), 0.05, 1);
    y += (r() * 2 - 1 - y) * k;
    d[i] = y * Math.pow(10, -3 * t) * 0.5;
  }
  for (let i = 0; i < 6; i++) {
    const at = Math.round(first * (1 + i * 0.8 + r() * 0.4) * rate);
    if (at < n) d[at] += (r() < 0.5 ? -1 : 1) * 0.7 * Math.pow(0.72, i);
  }
  return d;
}
// ---------- Footsteps ----------
// What a step on it is made of: noise [seconds, Hz, sharpness of the filter, volume], a knock from below [Hz, seconds, volume], and grains (how many small ones after it)
export const STEPS = {
  stone: { noise: [0.045, 2300, 0.7, 0.085], knock: [118, 0.05, 0.03], grains: 0 },
  asphalt: { noise: [0.055, 1500, 0.6, 0.075], knock: [96, 0.05, 0.026], grains: 1 },
  gravel: { noise: [0.05, 2600, 0.5, 0.06], knock: [80, 0.05, 0.016], grains: 9 },
  grass: { noise: [0.12, 900, 0.4, 0.045], knock: [62, 0.06, 0.016], grains: 3 },
  wood: { noise: [0.03, 1100, 0.9, 0.055], knock: [165, 0.09, 0.075], grains: 0 },
  carpet: { noise: [0.07, 420, 0.5, 0.05], knock: [72, 0.05, 0.018], grains: 0 },
  tile: { noise: [0.025, 3400, 1.2, 0.08], knock: [240, 0.035, 0.026], grains: 0 },
  metal: { noise: [0.03, 3000, 1.5, 0.05], knock: [390, 0.22, 0.045], grains: 0 },
  snow: { noise: [0.16, 1500, 0.9, 0.06], knock: [60, 0.05, 0.01], grains: 7 },
  leaves: { noise: [0.12, 3600, 0.5, 0.05], knock: [80, 0.05, 0.014], grains: 6 },
};
// Materials of the game, and what they sound like underfoot. Whatever is missing here is not a floor.
export const UNDER = {
  road: 'asphalt',
  pave: 'stone',
  grass: 'grass',
  gravel: 'gravel',
  planks: 'wood',
  parquet: 'wood',
  wood: 'wood',
  carpet: 'carpet',
  fabric: 'carpet',
  rubber: 'carpet',
  tiles: 'tile',
  tile: 'tile',
  ceramic: 'tile',
  marble: 'tile',
  terrazzo: 'tile',
  checker: 'tile',
  metal: 'metal',
  steel: 'metal',
  grate: 'metal',
  concrete: 'stone',
  limestone: 'stone',
  rock: 'stone',
  stone: 'stone',
  brick: 'stone',
  paint: 'stone',
  slabs: 'stone',
  ledge: 'stone',
  corrugated: 'metal',
  cladding: 'metal',
};
// The highest thing under a foot. list: entries {matrix, mat}; the shape is taken as the box around it. → a key of STEPS, or null
export function top(list, x, z, y) {
  let best = null,
    at = y - 0.45;
  for (const { e, mat, flat } of list) {
    if (!(mat in UNDER) || e.off || (e.p && (!e.p.alive || e.p.occupied))) continue;
    const m = e.matrix.elements,
      w = (Math.abs(m[0]) + Math.abs(m[8])) / 2,
      d = (Math.abs(m[2]) + Math.abs(m[10])) / 2;
    if (Math.abs(m[12] - x) > w || Math.abs(m[14] - z) > d) continue;
    const h = m[13] + (flat ? 0 : (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9])) / 2);
    if (h > at && h < y + 0.14) {
      at = h;
      best = UNDER[mat];
    }
  }
  return best;
}
const FLAT = new Set(['tile', 'plane']),
  DRY = new Set(['note', 'good', 'bad', 'beep', 'set', 'load', 'radio', 'repair', 'toll', 'thunder']),
  FAR = new Set(['shot', 'boom', 'mg', 'sniper', 'rocket', 'collapse']);
export class Acoustics {
  constructor(E) {
    this.E = E;
    this.kind = 'open';
    this.rooms = {};
    this.under = new Map();
    this.wait = 2;
    this.age = 0;
  }
  start(ctx, out) {
    if (this.ctx) return;
    this.ctx = ctx;
    this.out = out;
    this.send = ctx.createGain();
    this.near = ctx.createGain();
    this.near.connect(out);
    this.near.connect(this.send);
  }
  // The place the player is in; its answer fades in, the last one's out.
  enter(kind) {
    if (kind === this.kind) return;
    this.kind = kind;
    if (!this.ctx) return;
    const C = this.ctx,
      t = C.currentTime;
    if (ROOMS[kind][0] && !this.rooms[kind]) {
      const l = impulse(kind, C.sampleRate),
        r = impulse(kind, C.sampleRate),
        b = C.createBuffer(2, l.length, C.sampleRate);
      b.copyToChannel(l, 0);
      b.copyToChannel(r, 1);
      const conv = C.createConvolver(),
        gain = C.createGain();
      conv.buffer = b;
      gain.gain.value = 0;
      this.send.connect(conv).connect(gain).connect(this.out);
      this.rooms[kind] = gain;
    }
    for (const k in this.rooms) this.rooms[k].gain.setTargetAtTime(k === kind ? ROOMS[k][0] * 3 : 0, t, 0.12);
  }
  building(x, z, y) {
    if (y < -1) return undefined;
    const ch = this.E.chunkAt(x, z);
    return ch?.buildings.find((b) => Math.abs(b.x - x) < b.w / 2 && Math.abs(b.z - z) < b.d / 2 && y < b.roof - 0.2);
  }
  // What lies between the player and a place: see through().
  between(x, z, y) {
    const E = this.E,
      p = E.player,
      d = Math.hypot(x - p.x, z - p.z),
      same = this.building(x, z, y) === this.building(p.x, p.z, p.y) && Math.abs(y - p.y) < 4;
    return { d, same, clear: (d < 1.2 && same) || E.clear(p.x, p.y + 1.6, p.z, x, y + 1.4, z) };
  }
  // Where to send a sound. at: [x, z, y], or nothing for what the player makes.
  bus(name, at) {
    const C = this.ctx;
    if (!C) return null;
    if (DRY.has(name)) return this.out;
    if (!at) return this.near;
    const E = this.E,
      p = E.player,
      [x, z, y = p.y] = at,
      b = this.between(x, z, y),
      { cut, gain } = through(b),
      f = C.createBiquadFilter(),
      g = C.createGain(),
      pan = C.createStereoPanner();
    f.type = 'lowpass';
    f.frequency.value = cut;
    f.Q.value = 0.3;
    g.gain.value = gain;
    pan.pan.value = side(x - p.x, z - p.z, p.yaw);
    let to = f;
    if (FAR.has(name) && b.d > 25) {
      const l = C.createDelay(1);
      l.delayTime.value = Math.min(1, b.d / 343);
      l.connect(f);
      to = l;
    }
    f.connect(g).connect(pan).connect(this.out);
    pan.connect(this.send);
    return to;
  }
  // What the floor is made of there; asked once per half metre and kept for a while.
  floor(x, z, y) {
    const k = Math.round(x * 2) + ',' + Math.round(z * 2) + ',' + Math.round(y * 2);
    let s = this.under.get(k);
    if (s) return s;
    if (this.under.size > 600) this.under.clear();
    const ch = y > -1.2 ? this.E.chunkAt(x, z) : null;
    if (ch) {
      const list = [];
      for (const b of ch.batches?.values?.() || [])
        if (b.mat in UNDER) for (const e of b.entries) list.push({ e, mat: b.mat, flat: FLAT.has(b.geometry) });
      for (const q of ch.sub || [])
        for (const b of q.batches?.values?.() || [])
          if (b.mat in UNDER) for (const e of b.entries) list.push({ e, mat: b.mat, flat: FLAT.has(b.geometry) });
      s = top(list, x, z, y);
    }
    s ||= this.E.surface?.(x, z, y) || 'stone';
    this.under.set(k, s);
    return s;
  }
  noise() {
    if (!this.hiss) {
      const C = this.ctx,
        n = C.sampleRate,
        b = (this.hiss = C.createBuffer(1, n, n)),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    return this.hiss;
  }
  burst(to, at, len, hz, q, vol) {
    const C = this.ctx,
      s = C.createBufferSource(),
      f = C.createBiquadFilter(),
      g = C.createGain();
    s.buffer = this.noise();
    f.type = 'bandpass';
    f.frequency.value = hz;
    f.Q.value = q;
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(vol, at + Math.min(0.006, len * 0.2));
    g.gain.exponentialRampToValueAtTime(0.0001, at + len);
    s.connect(f).connect(g).connect(to);
    s.start(at, Math.random() * 0.7, len + 0.02);
  }
  // One footstep. k: how hard; wet: 0 to 1.
  play(kind, k, wet, to) {
    const S = STEPS[kind] || STEPS.stone,
      t = this.ctx.currentTime + 0.002,
      v = 1 + (Math.random() - 0.5) * 0.24,
      C = this.ctx,
      [len, hz, q, vol] = S.noise;
    this.burst(to, t, len * 1.1, hz * v, q, vol * k * 2.2);
    this.burst(to, t + 0.055 + Math.random() * 0.02, len * 0.8, hz * v * 1.25, q, vol * k * 1.1); // heel, then toe
    const [kh, kl, kv] = S.knock,
      o = C.createOscillator(),
      g = C.createGain();
    o.frequency.setValueAtTime(kh * v * 1.3, t);
    o.frequency.exponentialRampToValueAtTime(kh * v * 0.8, t + kl);
    g.gain.setValueAtTime(kv * k * 1.6, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + kl);
    o.connect(g).connect(to);
    o.start(t);
    o.stop(t + kl + 0.02);
    for (let i = 0; i < S.grains; i++)
      this.burst(
        to,
        t + Math.random() * 0.11,
        0.012 + Math.random() * 0.016,
        hz * (0.7 + Math.random() * 1.2),
        2,
        vol * k * (0.7 + Math.random()),
      );
    if (wet > 0.25 && !['carpet', 'wood', 'tile'].includes(kind)) {
      this.burst(to, t + 0.012, 0.11, 3400 * v, 0.8, 0.055 * k * wet * 2);
      this.burst(to, t + 0.05, 0.07, 900 * v, 3, 0.05 * k * wet * 2);
    }
  }
  // A step of the player, or of somebody at `at`.
  step(k = 1, at = null) {
    if (!this.ctx) return;
    const p = this.E.player,
      [x, z, y = p.y] = at || [p.x, p.z, p.y],
      inside = this.building(x, z, y);
    const made = this.floor(x, z, y),
      kind = (!inside && y > -1 && this.E.snow?.under(x, z, made)) || made;
    this.play(kind, k, inside || y < -1 ? 0 : this.E.wetness(), this.bus('step', at));
  }
  // Every frame: the place, the steps of others, and people talking behind walls.
  update(dt, where) {
    this.enter(space(where));
    if (!this.ctx) return;
    const E = this.E,
      p = E.player;
    if ((this.age += dt) > 12) {
      this.age = 0;
      this.under.clear();
    }
    if (where.vehicle) return;
    let n = 0;
    const talkers = [];
    for (const q of E.life.people) {
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 15 || Math.abs(q.y - p.y) > 4.5) continue;
      if (d < 15 && (q.act === 'chat' || q.act === 'phone') && q.state === 'act') talkers.push([q, d]);
      if (d > 10 || q.bike || !['walk', 'crossing', 'hunt', 'squad', 'escort'].includes(q.state)) continue;
      const s = Math.floor(q.ph / Math.PI);
      if (q.tread !== undefined && s !== q.tread && n < 3) {
        n++;
        this.step(((q.kid ? 0.3 : 0.55) / (1 + (d / 4) ** 2)) * (q.state === 'hunt' ? 1.5 : 1), [q.x, q.z, q.y]);
      }
      q.tread = s;
    }
    if ((this.wait -= dt) < 0) {
      this.wait = 1.6 + Math.random() * 3.4;
      if (talkers.length) {
        const [q, d] = talkers[Math.floor(Math.random() * talkers.length)];
        E.sound('voice', 0.5 / (1 + (d / 5) ** 2), [q.x, q.z, q.y]);
      }
    }
  }
}
