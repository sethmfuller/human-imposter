// Sunbreak Field: the stadium on four blocks that grew together, east of the plaza, the same in every world. Each block builds the quarter that lies on it.
// Positions are metres from the middle of the pitch, x east and z south, and heights start at the pavement. Parts are named `stadium/<name>#n`: add and reorder entries freely, but do not rename them.
// inStadium(), stadiumLayout(), standAt(), seats() and letters() are pure.
import { named } from '../buildings/embassy.js';
export const CORNER = { x: 3, z: -1 },
  KEY = '3,-1'; // the block in its north-west
const CELL = 54;
export const MIDDLE = { x: 3.5 * CELL, z: -0.5 * CELL },
  GRASS = 0.18;
export const PITCH = { x: 26, z: 18.5 },
  GOAL = { half: 2.6, high: 2.2 }; // half of the playing field; half of a goal, and how high it is
const AX = 30.5,
  AZ = 24,
  DEEP = 0.82,
  UP = 0.28,
  ROWS = 15,
  GATE = 2.2,
  HEAD = 10; // where the stands begin; a row; how wide the ways in are (half), and how many rows they cut through
export const OUT = { x: AX + ROWS * DEEP + 0.35, z: AZ + ROWS * DEEP + 0.35 }; // the outside of the wall
const WALL = 7.6,
  ROOF = 9.4,
  PALE = 0xe6e1d4,
  DARK = 0x2b3338,
  BLUE = 0x2f6f9c,
  GOLD = 0xe0a83a,
  WHITE = 0xf0eee6,
  STEEL = 0x9aa4a8;
export const inStadium = (ix, iz) =>
  (ix === CORNER.x || ix === CORNER.x + 1) && (iz === CORNER.z || iz === CORNER.z + 1);
// Which way the quarter on a block lies: [-1 or 1, -1 or 1].
export const quarter = (ix, iz) => [ix === CORNER.x ? -1 : 1, iz === CORNER.z ? -1 : 1];
export function stadiumLayout(ix, iz, theme) {
  const [a, b] = quarter(ix, iz),
    x = ix * CELL,
    z = iz * CELL,
    side = { kind: 'stadium', r: () => 0.5 },
    e = a < 0 ? 'e' : 'w',
    s = b < 0 ? 's' : 'n';
  return {
    ix,
    iz,
    x,
    z,
    theme,
    park: false,
    civic: true,
    stadium: true,
    bs: [
      {
        x: MIDDLE.x + (a * OUT.x) / 2,
        z: MIDDLE.z + (b * OUT.z) / 2,
        w: OUT.x,
        d: OUT.z,
        n: 2,
        style: 'stone',
        color: PALE,
        trim: 0xb9b4a6,
        reserved: 0,
        variant: 0,
        lotZ: 0,
        i: 0,
        use: 'stadium',
        purpose: 'Kicking and clapping',
        name: 'SUNBREAK FIELD',
        seed: 4711,
      },
    ],
    sides: { [e]: { ...side, first: a < 0 }, [s]: { ...side, first: b < 0 } },
    inner: (i, j) => i === (a < 0 ? 0 : -1) && j === (b < 0 ? 0 : -1),
    landmark: 'Sunbreak Field',
  };
}
// How high the stands are at a place (metres from the middle), or null where there are none.
export function standAt(u, v) {
  u = Math.abs(u);
  v = Math.abs(v);
  const r = Math.max(Math.ceil((u - AX) / DEEP), Math.ceil((v - AZ) / DEEP)) - 1;
  if (r < 0 || r >= ROWS) return null;
  if (u < GATE && r < HEAD) return null;
  return (r + 1) * UP;
}
// White seats among the blue ones spell something for whoever stands opposite. Five by seven.
const FONT = {
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  C: ['01111', '10000', '10000', '10000', '10000', '10000', '01111'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  ' ': ['00000', '00000', '00000', '00000', '00000', '00000', '00000'],
};
export const WORDS = 'WE CLAP';
export function letters(i, j, t = WORDS) {
  const k = Math.floor(i / 6),
    q = i - k * 6;
  return i >= 0 && k < t.length && q < 5 && j >= 0 && j < 7 && FONT[t[k]][j][q] === '1';
}
// Every seat of one quarter: [u, v, height, looking (radians), side, row], all with u and v above zero.
export function seats() {
  const L = [],
    W = 0.62;
  for (let r = 0; r < ROWS; r++) {
    const y = (r + 1) * UP,
      v = AZ + r * DEEP + 0.56,
      u = AX + r * DEEP + 0.56,
      low = r < HEAD ? GATE + 0.5 : 0.31;
    for (let a = low; a < AX + r * DEEP - 0.2; a += W) if (Math.abs(a - 14) > 0.6) L.push([a, v, y, Math.PI, 'z', r]);
    for (let a = 0.31; a < AZ + r * DEEP - 0.2; a += W)
      if (Math.abs(a - 10) > 0.6) L.push([u, a, y, -Math.PI / 2, 'x', r]);
  }
  return L;
}
export function buildStadium(E, ch, l) {
  const [a, b] = quarter(l.ix, l.iz),
    full = !!ch.detail,
    X = (u) => MIDDLE.x + a * u,
    Z = (v) => MIDDLE.z + b * v,
    N = Math.PI;
  const put = (p, g, u, y, v, w, h, d, c, m = 'concrete', rx = 0, ry = 0, rz = 0) =>
    E.shape(ch, X(u), 0.16 + y, Z(v), w, h, d, c, g, m, p, rx, ry, rz);
  const piece = (name, label, [u, y, v, w, h, d], build, o = {}) =>
    named(
      ch,
      name,
      () => {
        const p = E.part(ch, label, X(u), 0.16 + y, Z(v), w, h, d, PALE, { kind: 'piece', ...o });
        build(p);
        return p;
      },
      'stadium',
    );
  const cut = (from, to, n) =>
      Array.from({ length: n }, (_, i) => [from + ((to - from) * i) / n, from + ((to - from) * (i + 1)) / n]),
    mid = ([p, q]) => [(p + q) / 2, q - p];
  // Nobody takes a short cut across the pitch.
  (ch.holes ||= []).push({
    minX: Math.min(X(0), X(OUT.x)),
    maxX: Math.max(X(0), X(OUT.x)),
    minZ: Math.min(Z(0), Z(OUT.z)),
    maxZ: Math.max(Z(0), Z(OUT.z)),
  });
  // The ground: forecourt, track, grass in stripes, lines.
  for (const [u, v, w, d] of [
    [3, 24, 6.02, 48],
    [27, 3, 42.02, 6.02],
  ]) {
    put(null, 'box', u, -0.11, v, w, 0.13, d, 0xbeb8a7);
    ch.floors.push({
      minX: Math.min(X(u - w / 2), X(u + w / 2)),
      maxX: Math.max(X(u - w / 2), X(u + w / 2)),
      minZ: Math.min(Z(v - d / 2), Z(v + d / 2)),
      maxZ: Math.max(Z(v - d / 2), Z(v + d / 2)),
      minY: -0.01,
      maxY: 0.14,
      p: null,
    });
  }
  put(null, 'plane', 24, 0.004, 24, 48, 1, 48, 0xc9bda6, 'pave');
  put(null, 'plane', AX / 2, 0.008, AZ / 2, AX, 1, AZ, 0xa3543c, 'concrete');
  for (let i = 0; i < 6; i++) {
    const w = PITCH.x / 6 + (i === 5 ? 1.4 : 0),
      u = (i * PITCH.x) / 6 + w / 2;
    put(null, 'box', u, -0.02, (PITCH.z + 1.4) / 2, w, 0.09, PITCH.z + 1.4, i % 2 ? 0x5d8a3c : 0x98c268, 'grass');
  }
  const line = (u, v, w, d) => put(null, 'box', u, 0.034, v, w, 0.012, d, 0xf4f2ea, 'marking'),
    T = 0.12;
  line(PITCH.x / 2, PITCH.z, PITCH.x, T);
  line(PITCH.x, PITCH.z / 2, T, PITCH.z);
  line(T / 4, PITCH.z / 2, T / 2, PITCH.z);
  line(PITCH.x - 4, 8.6, 8, T);
  line(PITCH.x - 8, 4.3, T, 8.6);
  line(PITCH.x - 6, 0 + T / 4, 0.24, T);
  if (full)
    for (let i = 0; i < 9; i++) {
      const t = (((i + 0.5) / 9) * N) / 2;
      put(
        null,
        'box',
        Math.cos(t) * 5.5,
        0.034,
        Math.sin(t) * 5.5,
        T,
        0.012,
        1.0,
        0xf4f2ea,
        'marking',
        0,
        a * b > 0 ? -t : t,
      );
    }
  // The stands: every row is a step to stand on.
  for (let r = 0; r < ROWS; r++) {
    const y = (r + 1) * UP,
      row = (id, along, from, to, at) =>
        cut(from, to, 3).forEach((c, i) => {
          const [m, w] = mid(c),
            Q = along === 'u' ? [m, y - 0.17, at, w, 0.34, DEEP] : [at, y - 0.17, m, DEEP, 0.34, w];
          piece(
            'row.' + id + r + '.' + i,
            'Stand',
            Q,
            (p) => {
              E.floor(ch, X(Q[0]), 0.16 + Q[1], Z(Q[2]), Q[3], Q[4], Q[5], r % 2 ? 0xc7c3b8 : 0xcfcbc0, 'concrete', p);
            },
            { solid: false, kind: 'roof' },
          );
        });
    row('z', 'u', r < HEAD ? GATE : 0, AX + (r + 1) * DEEP, AZ + (r + 0.5) * DEEP);
    row('x', 'v', 0, AZ + r * DEEP, AX + (r + 0.5) * DEEP);
  }
  // The way in through the stand, and what stands on both sides of it.
  const deep = HEAD * DEEP;
  piece('gate.side', 'Stand', [GATE + 0.12, 1.45, AZ + deep / 2 + 2, 0.24, 2.9, deep + 4], (p) => {
    const n = 8;
    for (let i = 0; i < n; i++) {
      const h = Math.min(2.9, (i + 1.6) * UP * (HEAD / n) + 0.1);
      put(p, 'box', GATE + 0.12, h / 2, AZ + (i + 0.5) * (deep / n), 0.24, h, deep / n, PALE);
    }
    put(p, 'box', GATE + 0.12, 1.45, AZ + deep + 2, 0.24, 2.9, 4.1, PALE);
  });
  piece('gate.lintel', 'Stand', [GATE / 2, 3.5, OUT.z - 0.2, GATE, 1.2, 0.5], (p) => {
    put(p, 'box', GATE / 2, 3.5, OUT.z - 0.2, GATE + 0.01, 1.2, 0.5, BLUE, 'cladding');
  });
  // The wall outside: fins, bricks below and a band of glass blocks above.
  const wall = (id, along, at, from, to, n) =>
    cut(from, to, n).forEach((c, i) => {
      const [m, w] = mid(c),
        A = along === 'u',
        B = (p, y, off, w, h, d, col, mat, g = 'box') =>
          put(p, g, A ? m : at + off, y, A ? at + off : m, A ? w : d, h, A ? d : w, col, mat);
      piece(
        'wall.' + id + i,
        'Stadium wall',
        A ? [m, WALL / 2, at - 0.17, w, WALL, 0.34] : [at - 0.17, WALL / 2, m, 0.34, WALL, w],
        (p) => {
          B(p, 1.5, -0.17, w + 0.004, 3, 0.34, 0xa85a40, 'brick');
          B(p, 3.1, -0.12, w + 0.004, 0.24, 0.44, PALE, 'limestone');
          B(p, 5.1, -0.17, w + 0.004, 3.8, 0.3, PALE, 'concrete');
          B(p, WALL - 0.3, -0.1, w + 0.004, 0.6, 0.5, BLUE, 'cladding');
          if (full) {
            B(p, 5.2, 0.0, w * 0.62, 1.9, 0.08, 0xcfe4e8, 'salon');
            for (const k of [-0.5, 0.5]) {
              const f = k * w * 0.98;
              put(
                p,
                'box',
                A ? m + f : at + 0.12,
                ROOF / 2 - 0.2,
                A ? at + 0.12 : m + f,
                A ? 0.34 : 0.7,
                ROOF - 0.4,
                A ? 0.7 : 0.34,
                0xd9d4c6,
                'concrete',
              );
            }
          }
        },
      );
    });
  wall('z', 'u', OUT.z, GATE, OUT.x, 6);
  wall('x', 'v', OUT.x, 0, OUT.z, 6);
  // The roof hangs from the back and leaves the pitch open.
  const roof = (id, along, at, from, to, n, s) =>
    cut(from, to, n).forEach((c, i) => {
      const [m, w] = mid(c),
        A = along === 'u',
        R = 9.4;
      piece(
        'roof.' + id + i,
        'Stadium roof',
        A ? [m, ROOF, at - R / 2, w, 0.4, R] : [at - R / 2, ROOF, m, R, 0.4, w],
        (p) => {
          put(
            p,
            'box',
            A ? m : at - R / 2 + 0.6,
            ROOF + 0.35,
            A ? at - R / 2 + 0.6 : m,
            A ? w + 0.01 : R,
            0.1,
            A ? R : w + 0.01,
            WHITE,
            'cladding',
            A ? b * 0.09 : 0,
            0,
            A ? 0 : -a * 0.09,
          );
          put(
            p,
            'box',
            A ? m : at - R + 0.7,
            ROOF + 0.72,
            A ? at - R + 0.7 : m,
            A ? w + 0.01 : 0.16,
            0.5,
            A ? 0.16 : w + 0.01,
            GOLD,
            'cladding',
          );
          if (full) {
            for (const k of [-0.33, 0.33])
              put(
                p,
                'box',
                A ? m + k * w : at - R / 2 + 0.6,
                ROOF + 0.05,
                A ? at - R / 2 + 0.6 : m + k * w,
                A ? 0.12 : R,
                0.34,
                A ? R : 0.12,
                STEEL,
                'metal',
                A ? b * 0.09 : 0,
                0,
                A ? 0 : -a * 0.09,
              );
            put(
              p,
              'box',
              A ? m : at - R + 1.6,
              ROOF + 0.3,
              A ? at - R + 1.6 : m,
              A ? w * 0.6 : 0.24,
              0.06,
              A ? 0.24 : w * 0.6,
              0xfff4dc,
              'glow',
            );
          }
        },
        { solid: false, kind: 'roof' },
      );
    });
  roof('z', 'u', OUT.z, 0, OUT.x, 6);
  roof('x', 'v', OUT.x, 0, OUT.z - 9.3, 3);
  // Four masts look over it at the corners.
  piece(
    'mast',
    'Floodlight',
    [OUT.x - 1, 9, OUT.z - 1, 0.8, 18, 0.8],
    (p) => {
      put(p, 'cyl', OUT.x - 1, 9, OUT.z - 1, 0.55, 18, 0.55, STEEL, 'metal');
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 4; j++)
          put(
            p,
            'box',
            OUT.x - 1.2 + (j - 1.5) * -0.55,
            17.2 + i * 0.62,
            OUT.z - 1.2 + (j - 1.5) * 0.55,
            0.5,
            0.5,
            0.5,
            0xfff6e2,
            'warm',
            0.35 * -b,
            a * b * 0.785,
          );
    },
    { solid: true },
  );
  const gate = b > 0 ? 0 : N;
  if (a > 0) E.sign(ch, 'SUNBREAK FIELD', MIDDLE.x, 0.16 + 6.4, Z(OUT.z + 0.42), 9.5, 1.5, '#1f4a68', '#fff3d0', gate);
  for (const [u, v] of [
    [10, 42.5],
    [26, 42.5],
    [45, 30],
    [45, 12],
  ])
    E.addLight(ch, X(u), 4.4, Z(v));
  if (!full) return;
  ch.stadium = true;
  // Seats.
  const S = seats(),
    at = {};
  for (const s of S) {
    const [u, v, y, , side, r] = s,
      n = side === 'x' || b > 0 || !letters(Math.round((a * u) / 0.62 / 1.0 + 34) >> 1, ROWS - 3 - r) ? 0 : 1;
    at[n] = 1;
    const f = side === 'z' ? (b > 0 ? N : 0) : a > 0 ? -N / 2 : N / 2;
    put(null, 'st_seat', u, y, v, 1, 1, 1, n ? 0xf4f1e6 : r % 5 === 4 ? GOLD : BLUE, 'plain', 0, f);
  }
  // Boards along the pitch, with gaps to walk through, and the goals.
  const say = b < 0 ? ['DRINK WATER · IT IS WET', 'SHOES · WEAR TWO'] : ['BUY SOMETHING', 'THIS IS A BOARD'];
  say.forEach((t, i) =>
    piece('board.z' + i, 'Board', [8 + i * 12, 0.45, AZ - 1.2, 9.5, 0.8, 0.12], (p) => {
      put(p, 'box', 8 + i * 12, 0.45, AZ - 1.2, 9.5, 0.8, 0.12, DARK, 'metal');
      E.sign(
        ch,
        t,
        X(8 + i * 12),
        0.16 + 0.45,
        Z(AZ - 1.27),
        9.3,
        0.72,
        i ? '#8f2a20' : '#1f4a68',
        '#fff3d0',
        b > 0 ? N : 0,
        p,
      );
    }),
  );
  piece('board.x', 'Board', [AX - 1.2, 0.45, 11.5, 0.12, 0.8, 9.5], (p) => {
    put(p, 'box', AX - 1.2, 0.45, 11.5, 0.12, 0.8, 9.5, DARK, 'metal');
    E.sign(
      ch,
      a > 0 ? 'HUMAN SINCE BIRTH' : 'CHEESE',
      X(AX - 1.27),
      0.16 + 0.45,
      Z(11.5),
      9.3,
      0.72,
      '#2f6a4a',
      '#fff3d0',
      a > 0 ? -N / 2 : N / 2,
      p,
    );
  });
  if (b > 0) {
    const g = PITCH.x + 0.04;
    piece(
      'goal',
      'Goal',
      [g + 0.6, GOAL.high / 2, 0, 1.3, GOAL.high, GOAL.half * 2 + 0.2],
      (p) => {
        const c = 0xf6f5f0,
          q = (u, y, v, w, h, d, m = 'plain') => E.shape(ch, X(u), 0.16 + y, MIDDLE.z + v, w, h, d, c, 'box', m, p);
        for (const k of [-1, 1]) {
          q(g, GOAL.high / 2, k * (GOAL.half + 0.05), 0.11, GOAL.high + 0.1, 0.11);
          q(g + 1.2, 0.75, k * (GOAL.half + 0.05), 0.05, 1.5, 0.05);
          for (let i = 0; i < 5; i++) q(g + 0.6, 0.2 + i * 0.4, k * (GOAL.half + 0.05), 1.2, 0.012, 0.012);
        }
        q(g, GOAL.high + 0.05, 0, 0.11, 0.11, GOAL.half * 2 + 0.2);
        for (let i = 0; i < 11; i++) q(g + 1.2, 0.75, -GOAL.half + (i * GOAL.half) / 5, 0.012, 1.5, 0.012);
        for (let i = 0; i < 5; i++) q(g + 1.2, 0.1 + i * 0.35, 0, 0.012, 0.012, GOAL.half * 2);
        for (let i = 0; i < 11; i++)
          E.shape(
            ch,
            X(g + 0.6),
            0.16 + 1.85,
            MIDDLE.z - GOAL.half + (i * GOAL.half) / 5,
            1.4,
            0.012,
            0.012,
            c,
            'box',
            'plain',
            p,
            0,
            0,
            -a * 0.53,
          );
      },
      { solid: false, kind: 'prop' },
    );
  }
  // Flags over the ways in, and turnstiles in front of them.
  for (const u of [5, 9, 13])
    piece(
      'flag' + u,
      'Flagpole',
      [u, 4.5, 40.6, 0.16, 9, 0.16],
      (p) => {
        put(p, 'cyl', u, 4.5, 40.6, 0.1, 9, 0.1, 0xd9dcdd, 'metal');
        put(p, 'box', u + 0.8, 8, 40.6, 1.5, 1.0, 0.03, u === 9 ? GOLD : BLUE, 'fabric');
      },
      { kind: 'prop' },
    );
  piece('turnstile', 'Turnstile', [1.55, 0.55, OUT.z + 1.2, 0.5, 1.1, 1.0], (p) => {
    put(p, 'box', 1.55, 0.5, OUT.z + 1.2, 0.42, 1.0, 1.0, STEEL, 'metal');
    put(p, 'box', 1.05, 0.75, OUT.z + 1.2, 0.7, 0.05, 0.05, 0xd9dcdd, 'chrome');
  });
  for (const u of [17, 31])
    piece(
      'planter' + u,
      'Planter',
      [u, 0.35, 41.6, 5, 0.7, 1.4],
      (p) => {
        put(p, 'box', u, 0.35, 41.6, 5, 0.7, 1.4, 0xb7b1a2, 'concrete');
        for (let i = 0; i < 5; i++) put(p, 'ball', u - 1.9 + i * 0.95, 0.85, 41.6, 1.0, 0.8, 1.0, 0x6f9a55, 'leaf');
      },
      { kind: 'prop' },
    );
}
