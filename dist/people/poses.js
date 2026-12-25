// Body poses. A pose is an array of joint values; act(name,t,phase,out) fills it for one instant of an activity.
// Angles are radians; positive pitch swings a limb forward, positive roll swings it outward.
import { legs } from '../vehicles/bike.js';
export const J = {
  drop: 0,
  lean: 1,
  twist: 2,
  side: 3,
  nod: 4,
  look: 5,
  LP: 6,
  LR: 7,
  LE: 8,
  LY: 9,
  RP: 10,
  RR: 11,
  RE: 12,
  RY: 13,
  lP: 14,
  lR: 15,
  lK: 16,
  rP: 17,
  rR: 18,
  rK: 19,
  lie: 20,
  // Only on foot (onfoot.js): the hips, tilted forward, turned, raised on the left and moved to the left (metres); each foot, toes down, and its toes, bent back.
  tilt: 21,
  yaw: 22,
  list: 23,
  shift: 24,
  lF: 25,
  rF: 26,
  lT: 27,
  rT: 28,
};
export const N = 29;
const sin = Math.sin,
  cos = Math.cos,
  abs = Math.abs,
  max = Math.max;
const set = (o, v) => {
  for (const k in v) o[J[k]] = v[k];
};
const arms = (o, LP, LE, LY, RP, RE, RY, LR = 0.08, RR = 0.08) => set(o, { LP, LE, LY, RP, RE, RY, LR, RR });
const sit = (o, knee = 1.5) => set(o, { lP: 1.52, rP: 1.52, lK: knee, rK: knee, lR: 0.1, rR: 0.1 });
const squat = (o, k) =>
  set(o, { lP: k, rP: k, lK: k * 1.75, rK: k * 1.75, drop: -(1 - cos(k * 0.92)) * 0.92, lR: 0.16, rR: 0.16 });
// prop: what is drawn in the hands while doing it
export const PROP = {
  aim: 'gun',
  phone: 'phone',
  phoneSit: 'phone',
  read: 'book',
  drink: 'cup',
  drinkup: 'cup',
  eatStand: 'food',
  hammer: 'hammer',
  mend: 'wand',
  hose: 'nozzle',
  overhead: 'wrench',
  lift: 'barbell',
  curl: 'dumbbells',
  sing: 'mic',
  guitar: 'guitar',
  photo: 'camera',
  paint: 'brush',
  haircut: 'scissors',
  nurse: 'clip',
  stock: 'carton',
  pack: null,
  cook: 'pan',
  sweep: 'broom',
  pool: 'cue',
  teach: 'chalk',
  shelf: null,
  serve: null,
  wash: null,
  drum: 'sticks',
  eat: 'fork',
  write: 'pen',
  barista: 'cup',
};
export const SEATED = new Set([
  'tv',
  'read',
  'sit',
  'eat',
  'drink',
  'type',
  'type2',
  'meet',
  'wait',
  'phoneSit',
  'chatSit',
  'watch',
  'write',
  'drum',
  'piano',
  'swing',
  'cycle',
  'ride',
  'perch',
]);
const ACT = {
  idle(o, t) {
    arms(o, 0.03, 0.18, 0.1, 0.03, 0.18, 0.1);
    set(o, { twist: sin(t * 0.4) * 0.06, look: sin(t * 0.31) * 0.35, side: sin(t * 0.5) * 0.02 });
  },
  chat(o, t) {
    const g = max(0, sin(t * 0.7));
    arms(
      o,
      0.1 + g * 0.45 * abs(sin(t * 2.1)),
      0.5 + g * 0.8,
      0.3,
      0.12 + g * 0.5 * abs(cos(t * 1.7)),
      0.6 + g * 0.7,
      0.3,
    );
    set(o, { look: sin(t * 0.6) * 0.25, nod: sin(t * 2.4) * 0.06 });
  },
  gesture(o, t) {
    arms(o, 0.8 + sin(t * 1.3) * 0.5, 0.7, 0.1, 0.9 + cos(t * 1.1) * 0.6, 0.6, 0.1, 0.3, 0.3);
    set(o, { twist: sin(t * 0.8) * 0.25 });
  },
  phone(o, t) {
    arms(o, 0.05, 0.25, 0.2, 0.55, 1.75, 0.45);
    set(o, { nod: 0.42, look: -0.05, side: sin(t * 0.4) * 0.02 });
  },
  order(o, t) {
    arms(o, 0.3 + max(0, sin(t * 0.9)) * 0.4, 0.8, 0.2, 0.05, 0.3, 0.1);
    set(o, { nod: 0.08, look: sin(t * 0.5) * 0.3 });
  },
  serve(o, t) {
    arms(o, 0.55 + sin(t * 2.3) * 0.12, 1.0, 0.35, 0.55 + cos(t * 2.7) * 0.12, 1.0, 0.35);
    set(o, { lean: 0.1, nod: 0.22 + sin(t * 0.4) * 0.2, look: sin(t * 0.35) * 0.35 });
  },
  barista(o, t) {
    const s = sin(t * 1.1);
    arms(o, 0.75 + s * 0.12, 1.05, 0.3, 0.65 - s * 0.2, 1.15, 0.25);
    set(o, { lean: 0.12, nod: 0.4, twist: sin(t * 0.55) * 0.35 });
  },
  cook(o, t) {
    arms(o, 0.45, 1.1, 0.25, 0.75 + sin(t * 3.2) * 0.1, 0.95 + cos(t * 3.2) * 0.15, 0.2);
    set(o, { lean: 0.1, nod: 0.42, twist: sin(t * 0.3) * 0.12 });
  },
  wash(o, t) {
    arms(o, 0.65 + sin(t * 4) * 0.07, 1.0, 0.5, 0.65 - sin(t * 4) * 0.07, 1.0, 0.5);
    set(o, { lean: 0.16, nod: 0.45 });
  },
  shelf(o, t) {
    const k = max(0, sin(t * 0.55));
    arms(o, 0.1, 0.3, 0.1, 0.3 + k * 1.15, 0.9 - k * 0.55, 0.1);
    set(o, { nod: 0.15 - k * 0.3, look: sin(t * 0.4) * 0.4, twist: sin(t * 0.4) * 0.12 });
  },
  browse(o, t) {
    const k = max(0, sin(t * 0.6));
    arms(o, 0.3 + k * 0.6, 0.9 - k * 0.3, 0.1, 0.3 + k * 0.4, 0.9, 0.1);
    set(o, { nod: 0.2 });
  },
  look(o, t) {
    arms(o, -0.42, 0.55, 0.75, -0.42, 0.55, 0.75, 0.02, 0.02);
    set(o, { look: sin(t * 0.25) * 0.3, side: sin(t * 0.3) * 0.05, nod: -0.06 });
  },
  photo(o, t) {
    arms(o, 1.25, 1.25, 0.5, 1.25, 1.25, 0.5);
    set(o, { nod: 0.0, twist: sin(t * 0.4) * 0.1 });
  },
  watchStand(o, t) {
    arms(o, 0.38, 1.65, 1.25, 0.34, 1.6, 1.25);
    set(o, { look: sin(t * 0.35) * 0.2, side: sin(t * 0.6) * 0.03 });
  },
  // A ball in both hands: held in front, and up over the head to be thrown.
  ball(o, t) {
    arms(o, 0.62, 1.05, 0.1, 0.62, 1.05, 0.1);
    set(o, { nod: -0.05, look: sin(t * 0.5) * 0.2, lK: 0.12, rK: 0.12 });
  },
  hoop(o, t) {
    const k = 0.5 + 0.5 * sin(t * 3);
    arms(o, 1.75 + k * 0.35, 1.15 - k * 0.35, 0.18, 1.75 + k * 0.35, 1.15 - k * 0.35, 0.18);
    set(o, { nod: -0.22, lP: 0.18, lK: 0.32 - k * 0.2, rP: 0.06, rK: 0.28 - k * 0.2, drop: -0.04 + k * 0.03 });
  },
  guard(o, t) {
    arms(o, 0.3, 0.9, 1.1, 0.3, 0.9, 1.1);
    set(o, { look: sin(t * 0.3) * 0.6 });
  },
  aim(o) {
    arms(o, 1.42, 0.3, 0.5, 1.5, 0.06, 0.06, -0.05, 0);
    set(o, { twist: -0.1, lP: 0.16, lK: 0.12, rP: -0.16, rK: 0.08, drop: -0.015, lean: 0.04 });
  },
  // A rifle in both hands: carried low, and at the shoulder. Soldiers keep these arms while they walk and run (soldierArms()).
  rifle(o, t, p) {
    soldierArms(o, 0);
    set(o, { look: sin(t * 0.45 + p) * 0.55, side: sin(t * 0.5 + p) * 0.02 });
  },
  // Hands tied behind the back.
  captive(o, t, p) {
    boundArms(o);
    set(o, { nod: 0.18, look: sin(t * 0.4 + p) * 0.35, side: sin(t * 0.5 + p) * 0.02 });
  },
  ready(o) {
    soldierArms(o, 1);
    set(o, { lP: 0.34, lK: 0.3, rP: -0.22, rK: 0.22, lR: 0.06, rR: 0.1, drop: -0.05, lean: 0.1 });
  },
  teach(o, t) {
    const k = max(0, sin(t * 0.4));
    arms(o, 0.2 + max(0, sin(t * 0.9)) * 0.7, 0.8, 0.1, 1.1 + k * 0.5, 0.5 + abs(sin(t * 4)) * 0.12 * k, 0.1);
    set(o, { twist: 0.35, look: 0.6 });
  },
  stock(o, t) {
    const k = 0.5 + 0.5 * sin(t * 0.8);
    arms(o, 0.5 + k * 0.9, 0.9 - k * 0.4, 0.25, 0.5 + k * 0.9, 0.9 - k * 0.4, 0.25);
    squat(o, 0.7 * (1 - k));
    set(o, { lean: 0.32 * (1 - k) });
  },
  pack(o, t) {
    arms(o, 0.75 + sin(t * 3) * 0.2, 0.8, 0.35, 0.75 + cos(t * 3) * 0.2, 0.8, 0.35);
    set(o, { lean: 0.14, nod: 0.4, twist: sin(t * 1.1) * 0.22 });
  },
  operate(o, t) {
    arms(o, 0.85 + sin(t * 1.8) * 0.12, 0.7, 0.15, 0.65 + max(0, sin(t * 1.1)) * 0.4, 0.7, 0.15);
    set(o, { nod: 0.2, lean: 0.06 });
  },
  hammer(o, t) {
    const k = max(0, sin(t * 5));
    arms(o, 0.55, 1.05, 0.3, 0.6 + k * 1.0, 1.0 + k * 0.5, 0.1);
    set(o, { lean: 0.18, nod: 0.42 });
  },
  mend(o, t) {
    arms(o, 0.1, 0.35, 0.2, 1.95 + sin(t * 1.3) * 0.14, 0.1, 0.04 + sin(t * 0.9) * 0.1, 0.1, 0.06);
    set(o, { nod: -0.28, twist: sin(t * 0.9) * 0.08 });
  },
  hose(o, t, p) {
    arms(o, 0.75, 1.0, 0.3, 1.02 + sin(t * 0.8 + p) * 0.03, 0.42, 0.05);
    set(o, { lean: -0.06, lP: 0.22, rP: -0.18, lK: 0.1, rK: 0.16, drop: 0.02, twist: sin(t * 0.7 + p) * 0.04 });
  },
  cough(o, t, p) {
    const k = max(0, sin(t * 2.1 + p)) ** 6;
    arms(o, 0.05, 0.3, 0.1, 1.15, 1.95, 0.55);
    set(o, { lean: 0.28 + k * 0.1, nod: 0.22 + k * 0.22, twist: sin(t * 0.6) * 0.08 });
  },
  point(o, t, p) {
    arms(o, 0.35, 1.2, 0.4, 1.55 + sin(t * 0.5 + p) * 0.08, 0.06, 0);
    set(o, { nod: -0.12, look: sin(t * 0.4 + p) * 0.15 });
  },
  overhead(o, t) {
    arms(o, 2.5, 0.5, 0.2, 2.5 + sin(t * 4) * 0.08, 0.55 + sin(t * 4) * 0.12, 0.2);
    set(o, { nod: -0.55 });
  },
  haircut(o, t) {
    arms(o, 1.2, 0.75, 0.45, 1.25 + sin(t * 7) * 0.05, 0.8 + sin(t * 2) * 0.12, 0.4);
    set(o, { nod: 0.25, twist: sin(t * 0.6) * 0.18 });
  },
  nurse(o, t) {
    arms(o, 0.55, 1.45, 0.7, 0.75 + sin(t * 3) * 0.05, 1.25, 0.6);
    set(o, { nod: 0.38, look: sin(t * 0.4) * 0.3 });
  },
  paint(o, t) {
    arms(o, 0.35, 1.3, 0.4, 1.15 + sin(t * 1.7) * 0.18, 0.6 + cos(t * 2.1) * 0.18, 0.05);
    set(o, { nod: 0.05, look: sin(t * 0.5) * 0.1 });
  },
  pool(o, t) {
    const k = sin(t * 1.4);
    arms(o, 1.35, 0.15, 0.1, 0.25 + k * 0.22, 1.35, 0.2);
    set(o, { lean: 0.85, nod: -0.55, lP: 0.75, lK: 0.25, rP: 0.72, rK: 0.45 });
  },
  play(o, t) {
    arms(o, 0.62 + sin(t * 7) * 0.04, 1.0, 0.2, 0.62 + cos(t * 9) * 0.05, 1.0, 0.2);
    set(o, { lean: 0.12, nod: 0.12, side: sin(t * 2.2) * 0.06 });
  },
  dance(o, t, p) {
    const b = t * 6.2 + p,
      s = sin(b * 0.5);
    arms(o, 1.1 + sin(b) * 0.7, 1.2, 0.1, 1.1 - sin(b) * 0.7, 1.2, 0.1, 0.45, 0.45);
    set(o, {
      drop: -abs(sin(b)) * 0.05,
      twist: s * 0.35,
      side: s * 0.12,
      nod: abs(sin(b)) * 0.14,
      lP: 0.25 * max(0, s),
      lK: 0.55 * max(0, s),
      rP: 0.25 * max(0, -s),
      rK: 0.55 * max(0, -s),
    });
  },
  sing(o, t) {
    arms(o, 0.9 + sin(t * 1.4) * 0.7, 0.5, -0.1, 0.8, 1.95, 0.55, 0.4, 0.1);
    set(o, { twist: sin(t * 1.1) * 0.2, nod: -0.08, side: sin(t * 2.2) * 0.07 });
  },
  guitar(o, t) {
    arms(o, 0.55, 1.35, -0.15, 0.12, 1.25 + sin(t * 9) * 0.09, 0.95, 0.35, 0.18);
    set(o, { nod: 0.18, side: sin(t * 2.1) * 0.05, lean: -0.04 });
  },
  run(o, t, p) {
    run(o, t * 9.2 + p, 1);
  },
  // Marching on the spot, as they have seen it done: knees very high, arms straight, all together.
  march(o, t) {
    const s = sin(t * 5.2),
      u = max(0, s),
      v = max(0, -s);
    arms(o, -s * 0.75, 0.05, 0.02, s * 0.75, 0.05, 0.02);
    set(o, { lP: u * 1.35, rP: v * 1.35, lK: u * 1.4, rK: v * 1.4, drop: -0.01, nod: -0.08 });
  },
  lift(o, t) {
    const k = 0.5 + 0.5 * sin(t * 1.5);
    arms(o, 0.5 + k * 2.35, 1.9 - k * 1.75, 0, 0.5 + k * 2.35, 1.9 - k * 1.75, 0, 0.18, 0.18);
    set(o, { lP: 0.12, lK: 0.2 * (1 - k), rP: -0.1, rK: 0.2 * (1 - k) });
  },
  curl(o, t) {
    const a = 0.2 + 1.7 * (0.5 + 0.5 * sin(t * 1.8)),
      b = 0.2 + 1.7 * (0.5 - 0.5 * sin(t * 1.8));
    arms(o, 0.05, a, 0, 0.05, b, 0);
  },
  yoga(o, t, p) {
    const c = ((t * 0.09 + p) % 3) | 0;
    if (c === 0) {
      arms(o, 3.0, 0.05, 0, 3.0, 0.05, 0, 0.12, 0.12);
      set(o, { rR: 0.75, rP: 0.5, rK: 2.0 });
    } else if (c === 1) {
      arms(o, 0, 0.03, 0, 0, 0.03, 0, 1.5, 1.5);
      set(o, { lP: 0.95, lK: 0.95, rP: -0.62, rK: 0.05, drop: -0.28 });
    } else {
      arms(o, 2.75, 0.05, 0, 2.75, 0.05, 0, 0.2, 0.2);
      set(o, { lean: 0.0, drop: -0.22, lP: 0.75, rP: 0.75, lK: 1.35, rK: 1.35 });
    }
  },
  kneel(o, t) {
    arms(o, 0.8 + sin(t * 2) * 0.3, 0.7, 0.2, 0.7 + cos(t * 2.4) * 0.3, 0.8, 0.2);
    squat(o, 1.45);
    set(o, { lean: 0.3, nod: 0.35 });
  },
  play2(o, t, p) {
    const b = t * 4 + p;
    arms(o, 1.6 + sin(b) * 1.1, 0.4, 0, 1.6 - sin(b) * 1.1, 0.4, 0, 0.5, 0.5);
    set(o, { drop: max(0, sin(b * 1.4)) * 0.16, twist: sin(b * 0.4) * 0.6, lK: 0.25, rK: 0.25, lP: 0.15, rP: 0.15 });
  },
  eatStand(o, t) {
    const k = max(0, sin(t * 1.1));
    arms(o, 0.3, 1.1, 0.3, 0.45 + k * 0.45, 1.35 + k * 0.7, 0.35);
    set(o, { nod: 0.12 });
  },
  drinkup(o, t) {
    const k = max(0, sin(t * 0.7));
    arms(o, 0.05, 0.3, 0.1, 0.45 + k * 0.65, 1.35 + k * 0.65, 0.35);
    set(o, { nod: -0.1 * k });
  },
  sweep(o, t) {
    const s = sin(t * 2.4);
    arms(o, 0.75 + s * 0.15, 0.7, 0.45, 0.55 + s * 0.2, 1.0, 0.55);
    set(o, { lean: 0.2, nod: 0.42, twist: s * 0.35 });
  },
  wave(o, t) {
    arms(o, 0.03, 0.18, 0.1, 2.55, 0.5 + sin(t * 9) * 0.35, -0.2, 0.1, 0.35);
    set(o, { nod: -0.03 });
  },
  cheer(o, t) {
    arms(o, 2.8, 0.3 + sin(t * 8) * 0.2, 0, 2.8, 0.3 - sin(t * 8) * 0.2, 0, 0.25, 0.25);
  },
  // They have seen applause in films. The hands do not always meet in the same place.
  clap(o, t, p) {
    const k = abs(sin(t * (8 + (p % 3)) + p)),
      h = (p % 5) * 0.12;
    arms(o, 0.95 + h, 0.95, 0.62 - k * 0.42, 0.95 + h, 0.95, 0.62 - k * 0.42);
    set(o, { nod: -0.05 + sin(t * 2 + p) * 0.05, side: sin(t * 1.6 + p) * 0.03 });
  },
  listen(o, t, p) {
    const q = p % 4;
    q < 1
      ? arms(o, 0.3, 0.9, 1.1, 0.3, 0.9, 1.1)
      : q < 2
        ? arms(o, -0.42, 0.55, 0.75, -0.42, 0.55, 0.75, 0.02, 0.02)
        : arms(o, 0.05, 0.25, 0.1, 0.05, 0.25, 0.1);
    set(o, {
      nod: -0.14 + max(0, sin(t * 0.5 + p) - 0.8) * 0.9,
      look: sin(t * 0.27 + p) * 0.1,
      side: sin(t * 0.45 + p) * 0.03,
    });
  },
  // t is the angle of the pedals here, not time.
  cycle(o, a) {
    arms(o, 1.3, 0.2, 0.05, 1.3, 0.2, 0.05, 0.02, 0.02);
    const l = legs(a),
      r = legs(a + Math.PI);
    set(o, { lean: 0.55, nod: -0.38, lP: l.hip, lK: l.knee, rP: r.hip, rK: r.knee, lR: 0.02, rR: 0.02 });
  },
  // On a motorbike. p: how far the front wheel is up; the rider leans forward against it.
  ride(o, t, p) {
    arms(o, 1.18, 0.3, 0.1, 1.18, 0.3, 0.1, 0.1, 0.1);
    set(o, { lean: 0.52 + p * 0.5, nod: -0.4 - p * 0.3, lP: 1.62, rP: 1.62, lK: 1.72, rK: 1.72, lR: 0.2, rR: 0.2 });
  },
  perch(o, t, p) {
    arms(o, 0.92, 0.55, 0.06, 0.92, 0.55, 0.06, 0.1, 0.1);
    set(o, { lean: 0.06 + p * 0.5, nod: -0.04 - p * 0.3, lP: 1.3, rP: 1.3, lK: 1.32, rK: 1.32, lR: 0.1, rR: 0.1 });
  },
  // seated
  sit(o, t) {
    sit(o);
    arms(o, 0.45, 0.95, 0.25, 0.45, 0.95, 0.25);
    set(o, { look: sin(t * 0.3) * 0.25 });
  },
  tv(o, t) {
    sit(o, 1.35);
    arms(o, 0.3, 0.85, 0.35, 0.3, 0.8, 0.35);
    set(o, { lean: -0.18, nod: 0.12, look: sin(t * 0.15) * 0.06 });
  },
  read(o, t) {
    sit(o);
    arms(o, 0.62, 1.35, 0.45, 0.62, 1.35, 0.45);
    set(o, { nod: 0.42, lean: -0.04, look: sin(t * 0.9) * 0.08 });
  },
  phoneSit(o, t) {
    sit(o);
    arms(o, 0.4, 0.9, 0.35, 0.6, 1.45, 0.45);
    set(o, { nod: 0.45, lean: 0.06 });
  },
  chatSit(o, t) {
    sit(o);
    const g = max(0, sin(t * 0.8));
    arms(o, 0.45 + g * 0.35 * abs(sin(t * 2)), 1.0, 0.2, 0.45, 0.95, 0.3);
    set(o, { look: 0.45 + sin(t * 0.6) * 0.15, nod: sin(t * 2.2) * 0.06 });
  },
  type(o, t) {
    sit(o);
    arms(o, 0.62 + sin(t * 11) * 0.018, 1.0, 0.16, 0.62 + cos(t * 13) * 0.018, 1.0, 0.16);
    set(o, { nod: 0.1, look: sin(t * 0.23) * 0.12, lean: 0.03 });
  },
  type2(o, t) {
    ACT.type(o, t);
  },
  write(o, t) {
    sit(o);
    arms(o, 0.75, 1.05, 0.45, 0.72 + sin(t * 5) * 0.02, 1.05 + sin(t * 3) * 0.03, 0.25);
    set(o, { nod: 0.42 + 0.25 * (sin(t * 0.3) > 0.6 ? -1 : 0), lean: 0.16 });
  },
  meet(o, t, p) {
    sit(o);
    const g = max(0, sin(t * 0.45 + p));
    arms(o, 0.6 + g * 0.4 * abs(sin(t * 2)), 1.05, 0.35, 0.55, 1.1, 0.4);
    set(o, { look: sin(t * 0.37 + p) * 0.5, nod: sin(t * 1.7) * 0.05 });
  },
  eat(o, t) {
    sit(o);
    const k = max(0, sin(t * 1.15));
    arms(o, 0.62, 1.05, 0.3, 0.62 + k * 0.18, 1.05 + k * 1.05, 0.3 + k * 0.1);
    set(o, { nod: 0.26 - k * 0.12, lean: 0.12, look: sin(t * 0.33) * 0.3 });
  },
  drink(o, t) {
    sit(o);
    const k = max(0, sin(t * 0.75) - 0.35) * 1.5;
    arms(o, 0.55, 1.0, 0.35, 0.58 + k * 0.25, 1.05 + k * 1.0, 0.3);
    set(o, { nod: 0.05 - k * 0.12, look: sin(t * 0.41) * 0.35 });
  },
  wait(o, t) {
    sit(o);
    arms(o, 0.42, 0.95, 0.45, 0.42, 0.95, 0.45);
    set(o, { look: sin(t * 0.27) * 0.5, nod: 0.06 });
  },
  watch(o, t, p) {
    sit(o);
    arms(o, 0.42, 0.95, 0.45, 0.42, 0.95, 0.45);
    const k = sin(t * 0.21 + p) > 0.86;
    if (k) arms(o, 0.85, 1.2, 0.75 + sin(t * 14) * 0.2, 0.85, 1.2, 0.75 + sin(t * 14) * 0.2);
  },
  drum(o, t) {
    sit(o, 1.2);
    arms(o, 0.72 + sin(t * 12) * 0.25, 1.05, 0.12, 0.72 + cos(t * 6) * 0.3, 1.05, 0.12, 0.2, 0.2);
    set(o, { nod: abs(sin(t * 6)) * 0.12 });
  },
  piano(o, t) {
    sit(o);
    arms(
      o,
      0.62 + sin(t * 5) * 0.05,
      1.0,
      -0.1 + sin(t * 1.1) * 0.25,
      0.62 + cos(t * 6) * 0.05,
      1.0,
      -0.1 + cos(t * 0.9) * 0.25,
    );
    set(o, { lean: 0.1 + sin(t * 1.4) * 0.05, nod: 0.2 });
  },
  swing(o, t) {
    sit(o, 1.2 + sin(t * 2) * 0.5);
    arms(o, 1.25, 1.0, -0.1, 1.25, 1.0, -0.1);
    set(o, { lean: sin(t * 2) * -0.2 });
  },
  flinch(o, t) {
    arms(o, 0.75, 1.3, 0.7, 0.45, 1.5, 0.9, 0.25, 0.3);
    set(o, { lean: -0.24, twist: 0.38, nod: 0.28, drop: -0.05, lP: 0.3, lK: 0.42, rP: -0.22, rK: 0.2 });
  },
  down(o, t, p) {
    const a = sin(p) * 0.35;
    arms(o, 0.25 + a, 0.35, 0.2, 0.15 - a, 0.5, 0.1, 0.95 + a * 0.5, 0.75 - a * 0.5);
    set(o, { lie: 1, look: 0.35 * Math.sign(a || 1), lP: 0.1 + a * 0.3, lK: 0.35, rK: 0.12, lR: 0.22, rR: 0.18 });
  },
  sleep(o, t) {
    arms(o, 0.05, 0.6, 0.7, 0.05, 0.25, 0.2);
    set(o, { lie: 1, look: 0.25, lK: 0.12, rK: 0.05, lean: sin(t * 1.1) * 0.012 });
  },
};
// up: 0 for the rifle held low across the body, 1 for the shoulder. The chest turns with it, so that both hands reach.
// Both hands under a box, held in front.
export const towArms = (o) => {
  arms(o, -0.32, 0.28, 0.12, -0.32, 0.28, 0.12);
  o[J.lean] += 0.1;
};
// What people carry in a parade.
export const propArms = (o, k, t) => {
  const s = sin(t * 10.05);
  k === 'drum'
    ? arms(o, 0.66 + s * 0.1, 1.02, 0.1, 0.66 - s * 0.1, 1.02, 0.1)
    : k === 'bass'
      ? arms(o, 0.5 + s * 0.16, 1.15, -0.3, 0.5 - s * 0.16, 1.15, -0.3, 0.35, 0.35)
      : k === 'horn'
        ? arms(o, 1.05, 1.05, 0.45, 1.15, 1.1, 0.4)
        : k === 'flute'
          ? arms(o, 1.05, 1.3, 0.55, 1.15, 1.35, -0.15)
          : k === 'baton'
            ? arms(o, 0.05, 0.6, 0.3, 1.5 + s * 0.35, 0.7, 0.1)
            : k === 'rope'
              ? arms(o, 2.1, 0.5, 0.25, 1.9, 0.7, 0.25)
              : k === 'sign'
                ? arms(o, 0.75, 1.55, 0.5, 1.15, 1.25, 0.35)
                : arms(o, 0.05, 0.25, 0.1, 1.25, 1.0, 0.1);
};
export const carryArms = (o) => arms(o, 0.62, 1.05, -0.02, 0.62, 1.05, -0.02);
export const boundArms = (o) => arms(o, -0.42, 0.55, 0.75, -0.42, 0.55, 0.75, 0.02, 0.02);
export function soldierArms(o, up) {
  if (up) {
    arms(o, 1.42, 0.12, 1.15, 0.58, 1.83, 0.63, -0.21, 0.51);
    set(o, { twist: -0.55, look: 0.52, nod: 0.05, side: 0 });
  } else {
    arms(o, 0.76, 0.07, 1.2, -0.17, 1.58, 0.32, -0.16, 0.09);
    set(o, { twist: -0.08 });
  }
}
export function walk(o, ph, k) {
  // k: 0 slow stroll .. 1 brisk
  const s = sin(ph),
    c = cos(ph),
    a = 0.4 + k * 0.12;
  arms(o, -s * a * 0.75, 0.22 + max(0, -s) * 0.25, 0.12, s * a * 0.75, 0.22 + max(0, s) * 0.25, 0.12);
  set(o, {
    lP: s * a + 0.02,
    rP: -s * a + 0.02,
    lK: 0.1 + max(0, c) * (0.78 + k * 0.1),
    rK: 0.1 + max(0, -c) * (0.78 + k * 0.1),
    drop: -0.022 - abs(s) * 0.028,
    twist: -s * 0.09,
    side: c * 0.02,
    lean: 0.03 + k * 0.03,
    nod: -0.02,
  });
}
export function run(o, ph, k) {
  const s = sin(ph),
    c = cos(ph);
  arms(o, -s * 0.85, 1.45, 0.25, s * 0.85, 1.45, 0.25);
  set(o, {
    lP: 0.22 + s * 0.8,
    rP: 0.22 - s * 0.8,
    lK: 0.35 + max(0, c) * 1.45,
    rK: 0.35 + max(0, -c) * 1.45,
    drop: -0.05 + abs(c) * 0.05,
    twist: -s * 0.16,
    lean: 0.16 * k,
  });
}
export function pose(o, name, t, phase) {
  o.fill(0);
  (ACT[name] || ACT.idle)(o, t, phase);
}
