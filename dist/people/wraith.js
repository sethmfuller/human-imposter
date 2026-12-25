// The Iron Wraith: how its body is divided among its bones, and how it moves. Plain numbers only, no Three.js. The body in the scene is the class Wraith in resident.js.
// Its two sides differ (the right arm is a great deal thicker), so every limb has its own joints. The legs have a third piece: knee forwards, heel high at the back.
// Pure and tested in tests/: stride(), step(), blow(), and the weights in IRON.skin().
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  smooth = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  mix = (a, b, k) => a + (b - a) * k,
  line = (L, y) => {
    if (y <= L[0][0]) return L[0][1];
    for (let i = 1; i < L.length; i++)
      if (y <= L[i][0]) {
        const [a, p] = L[i - 1],
          [b, q] = L[i];
        return mix(p, q, (y - a) / (b - a));
      }
    return L[L.length - 1][1];
  };

// Between trunk and arm, and between legs and hands: how far out at each height. The thick right arm hangs further in.
const FLANK_R = [
    [0.6, 0.5],
    [0.95, 0.47],
    [1.1, 0.42],
    [1.2, 0.36],
    [1.31, 0.28],
    [1.45, 0.255],
    [1.57, 0.27],
    [1.72, 0.31],
  ],
  FLANK_L = [
    [0.6, 0.53],
    [0.95, 0.5],
    [1.1, 0.46],
    [1.2, 0.4],
    [1.31, 0.34],
    [1.45, 0.31],
    [1.57, 0.3],
    [1.72, 0.32],
  ],
  // Between the hips and the thighs.
  GROIN = [
    [0.93, 0.02],
    [1.0, 0.09],
    [1.1, 0.13],
    [1.2, 0.19],
  ];
export const IRON = {
  file: 'wraith',
  later: 'wraith',
  wraith: true,
  colours: true,
  lift: 0.95355,
  size: 0.987, // metres for each unit of the mesh, on a body of scale 1
  parent: {
    spine_03: 'spine_01',
    shoulder_r: 'spine_03',
    elbow_r: 'shoulder_r',
    wrist_r: 'elbow_r',
    claw_r: 'wrist_r',
    shoulder_l: 'spine_03',
    elbow_l: 'shoulder_l',
    wrist_l: 'elbow_l',
    claw_l: 'wrist_l',
    hip_r: 'pelvis',
    knee_r: 'hip_r',
    hock_r: 'knee_r',
    foot_r: 'hock_r',
    hip_l: 'pelvis',
    knee_l: 'hip_l',
    hock_l: 'knee_l',
    foot_l: 'hock_l',
  },
  centre: {
    pelvis: [0, 1.04, -0.13],
    spine_01: [0, 1.17, -0.11],
    spine_03: [0, 1.32, -0.09],
    neck: [0, 1.52, 0.02],
    head: [0, 1.6, 0.08],
    shoulder_r: [-0.33, 1.53, -0.05],
    elbow_r: [-0.61, 1.17, -0.1],
    wrist_r: [-0.71, 0.75, 0.04],
    claw_r: [-0.77, 0.6, 0.08],
    shoulder_l: [0.34, 1.51, -0.05],
    elbow_l: [0.577, 1.23, -0.08],
    wrist_l: [0.73, 0.888, 0.096],
    claw_l: [0.81, 0.66, 0.13],
    hip_r: [-0.2, 1.05, -0.14],
    knee_r: [-0.29, 0.69, -0.1],
    hock_r: [-0.365, 0.39, -0.25],
    foot_r: [-0.4, 0.18, -0.155],
    hip_l: [0.2, 1.05, -0.14],
    knee_l: [0.29, 0.69, -0.1],
    hock_l: [0.3, 0.39, -0.25],
    foot_l: [0.345, 0.18, -0.155],
  },
  // Every skeleton has these, and nothing hangs on them.
  side: { antenna: [0.1, 1.8, 0] },
  skin(p, add) {
    const { x, y, z } = p,
      s = x < 0 ? '_r' : '_l',
      ax = Math.abs(x),
      C = IRON.centre,
      arm = y > 0.26 ? smooth(-0.025, 0.03, ax - line(x < 0 ? FLANK_R : FLANK_L, y)) : 0,
      body = 1 - arm;
    if (arm > 0) {
      // 0 before a joint and 1 after it, across a band at right angles to the limb.
      const past = (a, b, c, r) => {
          const d = [C[c + s][0] - C[a + s][0], C[c + s][1] - C[a + s][1], C[c + s][2] - C[a + s][2]],
            j = C[b + s],
            l = Math.hypot(...d);
          return smooth(-r, r, ((x - j[0]) * d[0] + (y - j[1]) * d[1] + (z - j[2]) * d[2]) / l);
        },
        e = past('shoulder', 'elbow', 'wrist', 0.045),
        w = past('elbow', 'wrist', 'claw', 0.03),
        c = past('wrist', 'claw', 'claw', 0.03);
      add('shoulder' + s, arm * (1 - e));
      add('elbow' + s, arm * e * (1 - w));
      add('wrist' + s, arm * e * w * (1 - c));
      add('claw' + s, arm * e * w * c);
    }
    if (body <= 0) return;
    const leg = body * smooth(1.2, 1.09, y) * smooth(-0.025, 0.025, ax - line(GROIN, y));
    if (leg > 0) {
      const k = smooth(0.74, 0.64, y),
        h = smooth(0.435, 0.345, y),
        f = smooth(0.215, 0.155, y);
      add('hip' + s, leg * (1 - k));
      add('knee' + s, leg * k * (1 - h));
      add('hock' + s, leg * k * h * (1 - f));
      add('foot' + s, leg * k * h * f);
    }
    // The hood stands out in front of the shell; the face is inside it.
    const t = body - leg,
      h = smooth(0.06, 0.16, z) * smooth(1.42, 1.52, y) * smooth(0.21, 0.16, ax),
      a = smooth(1.09, 1.19, y),
      b = smooth(1.22, 1.34, y);
    add('head', t * h);
    add('pelvis', t * (1 - h) * (1 - a));
    add('spine_01', t * (1 - h) * a * (1 - b));
    add('spine_03', t * (1 - h) * a * b);
  },
  eye: 'vec2(1.)',
  lid: 0,
  paint: `
   gEye=0.;skin=c;c*=1.25;`,
};

// How it walks at v metres a second: metres from one step of a foot to its next, and the share of that time the foot is on the ground.
export const stride = (v) => {
  const k = clamp((v - 1) / 4.2);
  // Setting off, it shuffles: short steps, so that no foot slides.
  return {
    length: v < 1 ? 0.5 + 1.2 * Math.max(0, v) : mix(1.7, 3.5, k),
    duty: mix(0.64, 0.46, k),
    lift: mix(0.16, 0.34, k),
  };
};
// Where a foot is, u from 0 to 1 through its step: z in metres before (+) or behind the hip, y above the ground, tip: how far the heel is up, in radians.
// On the ground it goes back exactly as fast as the body goes forward, so that it never slides.
export function step(u, { length, duty, lift }) {
  const far = (length * duty) / 2;
  if (u < duty) {
    const k = u / duty;
    return { z: far * (1 - 2 * k), y: 0, tip: 0.5 * smooth(0.65, 1, k) };
  }
  const k = (u - duty) / (1 - duty);
  return {
    z: far * (2 * smooth(0, 1, k) - 1),
    y: Math.sin(k * Math.PI) * lift,
    tip: 0.5 * (1 - smooth(0, 0.7, k)) - 0.15 * Math.sin(k * Math.PI),
  };
}
// The blow of the thick arm. up: 0 to 1 while it goes back; down: 0 to 1 while it strikes. The hand from the shoulder, in units of the mesh, and how far the trunk turns and leans.
const PATH = [
  [-0.32, 0.6, -0.12],
  [-0.2, 0.55, 0.62],
  [0.22, -0.35, 0.8],
  [0.42, -0.72, 0.3],
];
export function blow(up, down) {
  const t = clamp(down),
    i = 1 - t,
    at = [0, 1, 2].map(
      (n) => i * i * i * PATH[0][n] + 3 * i * i * t * PATH[1][n] + 3 * i * t * t * PATH[2][n] + t * t * t * PATH[3][n],
    );
  return { at, twist: mix(-0.45 * up, 0.5, t), lean: mix(-0.16 * up, 0.42, t) };
}
