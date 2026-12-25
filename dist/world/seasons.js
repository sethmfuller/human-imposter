// The year of the city: when the leaves turn, how cold it is, and how much snow lies.
// Everything here is pure and tested in tests/. snow.js draws it.

// A year has sixteen days, four for each season. A new world begins in summer.
export const YEAR = 16,
  LENGTH = 4;
export const SEASONS = {
  summer: { name: 'Summer', icon: '☀', news: 'It is summer', text: 'The trees are full and the evenings are long.' },
  autumn: {
    name: 'Autumn',
    icon: '🍂',
    news: 'Autumn has come to the city',
    text: 'The leaves turn, and then they fall.',
  },
  winter: {
    name: 'Winter',
    icon: '❄',
    news: 'Winter has come to the city',
    text: 'Rain turns to snow, and it gets dark early.',
  },
  spring: {
    name: 'Spring',
    icon: '✿',
    news: 'Spring has come to the city',
    text: 'The snow is melting, and the first trees are in blossom.',
  },
};
const NAMES = Object.keys(SEASONS),
  clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  ease = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
export const yearDay = (day, hour = 0) => (((day + hour / 24) % YEAR) + YEAR) % YEAR;
export const seasonOf = (t) => NAMES[Math.floor(t / LENGTH) % 4];
// What the trees look like, each 0 to 1. fall: how far the leaves have turned; bare: how many are gone; bloom: blossom; fresh: the light green of new leaves.
export function trees(t) {
  return {
    fall: t < 4 ? 0 : t < 11 ? ease(4, 6.4, t) : 0,
    bare: t < 5.5 ? 0 : t < 8.2 ? ease(5.5, 8.2, t) : t < 12.3 ? 1 : 1 - ease(12.3, 14, t),
    bloom: ease(12.7, 13.6, t) * (1 - ease(14.6, 15.7, t)),
    fresh: ease(12.3, 13.2, t) * (1 - ease(15, 16, t)),
  };
}
// Degrees, by the day of the year and the hour: warmest in the middle of summer, about two o'clock.
export const degrees = (t, hour = 12) =>
  10 + 15 * Math.cos(((t - 2) / YEAR) * Math.PI * 2) + 3.5 * Math.cos(((hour - 14) / 24) * Math.PI * 2);
// Cold enough for snow. It asks the whole day, not the hour, or it would rain at noon and snow at night.
export const freezing = (t) => 10 + 15 * Math.cos(((t - 2) / YEAR) * Math.PI * 2) < 1.5;
// How short the days are, 0 in the middle of summer to 1 in the middle of winter.
export const shortness = (t) => 0.5 - 0.5 * Math.cos(((t - 2) / YEAR) * Math.PI * 2);
// The hour the sky shows. In winter the sun rises later and sets earlier; noon and midnight stay where they are.
export function sunHour(hour, short) {
  const up = 5.6,
    down = 19.7,
    rise = up + 1.7 * short,
    set = down - 2.3 * short,
    at = (v, a, b, c, d) => c + ((v - a) / (b - a)) * (d - c);
  if (hour < rise) return at(hour, 0, rise, 0, up);
  if (hour < 12.6) return at(hour, rise, 12.6, up, 12.6);
  if (hour < set) return at(hour, 12.6, set, 12.6, down);
  return at(hour, set, 24, down, 24);
}
// What lies on the ground. snow: on roofs, lawns and pavements; road: on the streets; ruts: how far wheels have worn it down; slush: how dirty and wet it is. All 0 to 1.
export class Ground {
  constructor(o) {
    this.snow = 0;
    this.road = 0;
    this.ruts = 0;
    this.slush = 0;
    if (o) for (const k of ['snow', 'road', 'ruts', 'slush']) if (Number.isFinite(o[k])) this[k] = clamp(o[k]);
  }
  // min: minutes of the game; falling: 0 no snow, 1 snow, 1.8 a blizzard; rain: whether it rains on it.
  step(min, { falling = 0, temp = 0, rain = false }) {
    if (falling) {
      this.snow = clamp(this.snow + (falling * min) / 150);
      this.road = clamp(this.road + (falling * min) / 130);
      this.ruts += clamp((falling > 1.4 ? 0.3 : 0.6) - this.ruts, -min / 40, min / 60);
      this.slush = clamp(this.slush - min / 70);
    } else {
      const melt = (Math.max(0, temp) * (1 + this.slush * 0.4) + (rain ? 14 : 0)) / 2400;
      this.snow = clamp(this.snow - melt * min);
      this.road = clamp(this.road - (1 / 420 + melt * 1.6) * min);
      this.ruts = clamp(this.ruts + min / 60);
      this.slush = clamp(this.slush + (this.road > 0.02 || (this.snow > 0.02 && temp > 0) ? min / 160 : -min / 90));
    }
    if (this.road <= 0 && this.snow <= 0) this.ruts = this.slush = 0;
  }
  // How slippery a street is, 0 to about 1.6, on the scale where 1 is a soaked one.
  get slick() {
    return Math.min(1.6, this.road * 2.2 * (1 - 0.45 * this.ruts) + this.slush * 0.25);
  }
  // Water from melting snow, 0 to 1.
  get wet() {
    return this.road > 0.01 || this.snow > 0.01 ? this.slush * 0.75 : 0;
  }
  pack() {
    return Object.fromEntries(['snow', 'road', 'ruts', 'slush'].map((k) => [k, Math.round(this[k] * 1000) / 1000]));
  }
}
// How much of a street a plough has cleared. The map repeats every SPAN metres; one square of it is about 3.4 m.
export const SQUARES = 256,
  SPAN = 864;
export function plough(map, x, z, r = 3.6, k = 1) {
  const s = SPAN / SQUARES,
    n = Math.ceil(r / s) + 1,
    cx = Math.floor(x / s),
    cz = Math.floor(z / s);
  let changed = false;
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const d = Math.hypot((cx + i + 0.5) * s - x, (cz + j + 0.5) * s - z),
        v = Math.round(255 * k * clamp((r + s * 0.5 - d) / s)),
        at = ((((cz + j) % SQUARES) + SQUARES) % SQUARES) * SQUARES + ((((cx + i) % SQUARES) + SQUARES) % SQUARES);
      if (v > map[at]) {
        map[at] = v;
        changed = true;
      }
    }
  return changed;
}
export const cleared = (map, x, z) => {
  const s = SPAN / SQUARES,
    f = (v) => ((Math.floor(v / s) % SQUARES) + SQUARES) % SQUARES;
  return map[f(z) * SQUARES + f(x)] / 255;
};
