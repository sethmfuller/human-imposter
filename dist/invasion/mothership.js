// The mothership above the clouds: a disc half a kilometre wide that pretends to be a cloud.
// First its four shield emitters have to go, then its delivery hatch opens. Behind it are a tunnel full of moving gates, the reactor, and the way back out before everything blows up.
// Everything up to GONE is pure and tested in tests/. Places are in the ship's own metres: the middle of the disc is 0, 0, 0 and the hatch looks towards +z.
import * as THREE from '../vendor/three/three.module.min.js';

export const HOME = { x: 0, y: 520, z: -60 }; // where it hangs over the city
export const MOUTH = 276,
  RIM = 250,
  END = -560; // the tunnel's hatch, the edge of the disc, and where the tunnel meets the reactor
export const TUNNEL = 15,
  CHAMBER = 90,
  CORE = END - 82; // radius of the tunnel and of the reactor's hall, and where the reactor is
// Seen from the side: [metres from the middle, height], above and below.
const TOP = [
    [0, 58],
    [34, 55],
    [56, 41],
    [108, 31],
    [196, 17],
    [240, 8],
    [RIM, 0],
  ],
  LOW = [
    [0, -37],
    [42, -36],
    [72, -33],
    [122, -22],
    [192, -15],
    [240, -8],
    [RIM, 0],
  ];
const along = (L, r) => {
  for (let i = 1; i < L.length; i++)
    if (r <= L[i][0]) {
      const [a, b] = L[i - 1],
        [c, d] = L[i];
      return b + ((d - b) * (r - a)) / (c - a);
    }
  return 0;
};
export const skin = (r) => [along(LOW, r), along(TOP, r)];
// The middle of the tunnel at z: it starts and ends straight and winds in between.
export function bend(z) {
  const u = Math.max(0, Math.min(1, (RIM - z) / (RIM - END))),
    k = Math.min(1, u * 5, (1 - u) * 5),
    e = k * k * (3 - 2 * k),
    s = RIM - z;
  return [34 * e * Math.sin(s / 95), 20 * e * Math.sin(s / 61)];
}
// Gates in the tunnel. bar and cross turn, iris opens and shuts, half covers one side and turns, slit is a wall with a gap that goes up and down.
// a: where it is at time 0; w: how fast, radians a second.
export const GATES = [
  { z: 176, kind: 'bar', a: 0, w: 0.5 },
  { z: 120, kind: 'bar', a: 1.2, w: -0.75 },
  { z: 62, kind: 'half', a: 0, w: 0.55 },
  { z: 4, kind: 'cross', a: 0.3, w: 0.42 },
  { z: -50, kind: 'iris', a: 0, w: 1.0 },
  { z: -104, kind: 'slit', a: 0, w: 0.8 },
  { z: -156, kind: 'half', a: 2, w: -0.95 },
  { z: -206, kind: 'cross', a: 0, w: -0.65 },
  { z: -256, kind: 'bar', a: 0.6, w: 1.5 },
  { z: -304, kind: 'iris', a: 1.5, w: 1.25 },
  { z: -352, kind: 'slit', a: 2, w: 1.15 },
  { z: -402, kind: 'half', a: 1, w: 1.3 },
  { z: -452, kind: 'cross', a: 0.8, w: 0.85 },
  { z: -506, kind: 'iris', a: 3, w: 1.45 },
];
export const BAR = 1.7,
  GAP = 5.4;
export const open = (g, t) => 7.4 + 5 * Math.sin(g.a + g.w * t); // radius of an iris
export const slot = (g, t) => 8 * Math.sin(g.a + g.w * t); // height of the gap in a slit
// Whether something r metres thick at dx, dy from the middle of the tunnel hits gate g at time t.
export function hits(g, t, dx, dy, r) {
  const a = g.a + g.w * t,
    c = Math.cos(a),
    s = Math.sin(a),
    u = dx * c + dy * s,
    v = -dx * s + dy * c;
  switch (g.kind) {
    case 'bar':
      return Math.abs(v) < BAR + r;
    case 'cross':
      return Math.abs(v) < BAR + r || Math.abs(u) < BAR + r;
    case 'half':
      return u > -r;
    case 'iris':
      return Math.hypot(dx, dy) > open(g, t) - r;
    case 'slit':
      return Math.abs(dy - slot(g, t)) > GAP - r;
  }
}
// Keeps a ball of radius r inside the tunnel and the reactor's hall. Returns null while it touches nothing, or the way back in and how deep it is.
export function confine(x, y, z, r) {
  if (z < END + 4) {
    const dz = z - CORE,
      l = Math.hypot(x, y, dz) || 1;
    if (l < CHAMBER - r) return null;
    if (z > END - 14 && Math.hypot(x, y) < TUNNEL - r) return null;
    return { x: -x / l, y: -y / l, z: -dz / l, deep: l - CHAMBER + r };
  }
  const [cx, cy] = bend(z),
    dx = x - cx,
    dy = y - cy,
    l = Math.hypot(dx, dy);
  return l <= TUNNEL - r ? null : { x: -dx / l, y: -dy / l, z: 0, deep: l - TUNNEL + r };
}
// The same from outside, against the hull and the hatch's collar.
export function bump(x, y, z, r) {
  const c = Math.hypot(x, y);
  if (z > RIM - 46 && z < MOUTH && c < TUNNEL + 2.5 + r)
    return { x: x / (c || 1), y: y / (c || 1), z: 0, deep: TUNNEL + 2.5 + r - c };
  const d = Math.hypot(x, z);
  if (d > RIM + r) return null;
  const [lo, hi] = skin(Math.min(RIM, d));
  if (y > hi + r || y < lo - r) return null;
  if (d > RIM - 6) return { x: x / d, y: 0, z: z / d, deep: RIM + r - d };
  return y > (hi + lo) / 2 ? { x: 0, y: 1, z: 0, deep: hi + r - y } : { x: 0, y: -1, z: 0, deep: y - lo + r };
}
// How far the fire has come up the tunnel, s seconds after the reactor went: it waits a moment, then gets faster and faster.
export const fire = (s) => (s < 4.5 ? CORE : Math.min(MOUTH + 30, CORE + (s - 4.5) * 27 + (s - 4.5) ** 2 * 0.42));
export const ESCAPE = (() => {
  let s = 0;
  while (fire(s) < MOUTH) s += 0.1;
  return Math.round(s);
})(); // seconds until it reaches the hatch

const GONE = 11,
  NODES = 3,
  V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  rnd = (a, b) => a + Math.random() * (b - a),
  A = V(),
  B = V(),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  UP = V(0, 1, 0);
const RADIO =
  (who) =>
  (what, line, s = 5.5) => ({ name: who, what, line, seconds: s });
const ANNE = RADIO('ANNE'); // the ship's computer: Aircraft Not Noticed by Everyone
export const SAID = {
  near: ANNE(
    'Your ship’s computer',
    'That cloud is square to the wind, has windows, and is humming. I believe it is not a cloud.',
  ),
  seen: ANNE(
    'Your ship’s computer',
    'Mothership. Four shield emitters: two on top, two underneath. Its delivery hatch only opens when all are gone.',
  ),
  one: ANNE('Your ship’s computer', 'One down. They have sent a complaint. And fighters.'),
  open: ANNE('Your ship’s computer', 'The hatch is open! It says "Deliveries". We are a delivery.'),
  inside: ANNE('Your ship’s computer', 'It is bigger on the inside. Mind the doors. The doors do not mind you.'),
  core: ANNE(
    'Your ship’s computer',
    'The reactor. Break the three coolers, then shoot the thing that is glowing angrily.',
  ),
  bare: ANNE('Your ship’s computer', 'The coolers are gone. The core is open. Now!'),
  run: ANNE('Your ship’s computer', 'It is going to blow. Back the way we came. Fast. Use the boost!'),
  won: ANNE('Your ship’s computer', 'They will tell everybody it was weather.'),
  again: ANNE('Your ship’s computer', 'They have sent another one. It is pretending to be the same cloud.'),
};

function tex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
export class Mothership {
  // F: the player's flight (flight.js), which owns the shots, the enemy fighters and the explosions.
  constructor(E, F) {
    this.E = E;
    this.F = F;
    this.g = null;
    this.stage = 'cloud';
    this.t = 0;
    this.told = new Set();
    this.clock = 0;
    this.broken = new Set();
    this.hatch = false;
    this.turrets = [];
    this.emitters = [];
    this.nodes = [];
    this.hp = 0;
  }
  // ---------- What it looks like ----------
  build() {
    const E = this.E,
      g = (this.g = new THREE.Group());
    g.position.set(HOME.x, HOME.y, HOME.z);
    g.visible = false;
    E.scene.add(g);
    let seed = 5;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const plates = tex(512, 512, (c, w, h) => {
      c.fillStyle = '#8c93a1';
      c.fillRect(0, 0, w, h);
      for (let i = 0; i < 230; i++) {
        const k = 112 + Math.floor(r() * 70);
        c.fillStyle = `rgb(${k},${k + 5},${k + 16})`;
        c.fillRect(
          Math.floor(r() * 16) * 32,
          Math.floor(r() * 32) * 16,
          32 * (1 + Math.floor(r() * 3)),
          16 * (1 + Math.floor(r() * 2)),
        );
      }
      c.strokeStyle = 'rgba(20,24,34,.55)';
      c.lineWidth = 2;
      for (let i = 0; i <= 16; i++) {
        c.beginPath();
        c.moveTo(i * 32, 0);
        c.lineTo(i * 32, h);
        c.stroke();
        c.beginPath();
        c.moveTo(0, i * 32);
        c.lineTo(w, i * 32);
        c.stroke();
      }
    });
    const lights = tex(512, 512, (c, w, h) => {
      c.fillStyle = '#000';
      c.fillRect(0, 0, w, h);
      for (let y = 0; y < 16; y++)
        for (let x = 0; x < 64; x++)
          if (r() < (y % 4 === 1 ? 0.62 : 0.05)) {
            c.fillStyle = r() < 0.78 ? '#ffd9a0' : '#8fe9ff';
            c.fillRect(x * 8 + 2, y * 32 + 12, 4, 6);
          }
    });
    for (const t of [plates, lights]) t.repeat.set(44, 9);
    const hull = new THREE.MeshStandardMaterial({
      map: plates,
      color: 0x6d7790,
      roughness: 0.52,
      metalness: 0.55,
      emissive: 0xffffff,
      emissiveMap: lights,
      emissiveIntensity: 1.5,
    });
    // The disc has a hole where the tunnel goes in.
    hull.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOwn;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn=position;');
      s.fragmentShader = s.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vOwn;')
        .replace(
          '#include <clipping_planes_fragment>',
          `#include <clipping_planes_fragment>\nif(vOwn.z>190.&&length(vOwn.xy)<${TUNNEL.toFixed(1)})discard;`,
        );
    };
    this.out = new THREE.Group();
    g.add(this.out);
    const add = (geo, mat, x = 0, y = 0, z = 0, to = this.out) => {
        const m = new THREE.Mesh(geo, mat);
        m.position.set(x, y, z);
        to.add(m);
        return m;
      },
      P = [...LOW, ...TOP.slice(0, -1).reverse()].map((p) => new THREE.Vector2(Math.max(0.01, p[0]), p[1]));
    add(new THREE.LatheGeometry(P, 128), hull);
    const dark = new THREE.MeshStandardMaterial({ color: 0x39404f, roughness: 0.6, metalness: 0.5 }),
      glow = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false }),
      cyan = glow(new THREE.Color(0.5, 1.7, 2.3)),
      amber = glow(new THREE.Color(2.4, 1.15, 0.35));
    for (const [R, y, m] of [
      [RIM - 3, 3.6, cyan],
      [RIM - 3, -3.6, cyan],
      [150, -19.6, cyan],
      [98, -28.2, cyan],
      [60, -35.5, amber],
      [112, 31, amber],
    ])
      add(new THREE.TorusGeometry(R, 0.75, 6, 160).rotateX(Math.PI / 2), m, 0, y, 0);
    this.belly = add(
      new THREE.CircleGeometry(40, 48).rotateX(Math.PI / 2),
      glow(new THREE.Color(0.7, 1.5, 2)),
      0,
      -37.3,
      0,
    );
    // Houses, vents and towers all over it.
    const n = 760,
      box = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), dark, n);
    for (let i = 0; i < n; i++) {
      const a = r() * 6.283,
        d = 38 + r() ** 0.8 * 196,
        up = r() < 0.68,
        [lo, hi] = skin(d),
        h = 1.5 + r() ** 3 * (d < 120 ? 17 : 9),
        w = 2 + r() * 9;
      M.compose(
        A.set(Math.cos(a) * d, up ? hi + h * 0.3 : lo - h * 0.3, Math.sin(a) * d),
        Q.setFromAxisAngle(UP, -a),
        B.set(w, h, 2 + r() * 12),
      );
      if (Math.abs(a - Math.PI / 2) < 0.13 && d > 170) M.scale(B.set(0, 0, 0));
      box.setMatrixAt(i, M);
    }
    box.instanceMatrix.needsUpdate = true;
    this.out.add(box);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9,
        h = 26 + r() * 34;
      add(
        new THREE.CylinderGeometry(0.5, 1.6, h, 6),
        dark,
        Math.cos(a) * (12 + i * 3),
        56 + h / 2,
        Math.sin(a) * (12 + i * 3),
      );
      add(new THREE.SphereGeometry(1.1, 8, 6), amber, Math.cos(a) * (12 + i * 3), 57 + h, Math.sin(a) * (12 + i * 3));
    }
    // The hatch: a collar, and a shutter with an apology on it.
    add(
      new THREE.CylinderGeometry(TUNNEL + 2.4, TUNNEL + 3.4, MOUTH - RIM + 30, 48, 1, true).rotateX(Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0x4a5266, roughness: 0.5, metalness: 0.6, side: THREE.DoubleSide }),
      0,
      0,
      (MOUTH + RIM - 30) / 2,
    );
    add(new THREE.TorusGeometry(TUNNEL + 1.2, 1.4, 10, 48), amber, 0, 0, MOUTH);
    const sign = (a, b, bg) =>
      tex(1024, 1024, (c, w) => {
        c.fillStyle = bg;
        c.fillRect(0, 0, w, w);
        c.strokeStyle = '#ffd58a';
        c.lineWidth = 14;
        for (const k of [470, 430]) {
          c.beginPath();
          c.arc(512, 512, k, 0, 7);
          c.stroke();
        }
        c.fillStyle = '#ffe9c4';
        c.textAlign = 'center';
        c.font = '900 104px sans-serif';
        c.fillText(a, 512, 480);
        c.font = '600 62px sans-serif';
        c.fillText(b, 512, 590);
      });
    this.shut = add(
      new THREE.CircleGeometry(TUNNEL + 0.4, 48),
      new THREE.MeshBasicMaterial({ map: sign('WE ARE A CLOUD', 'please fly around us', '#26304a'), fog: false }),
      0,
      0,
      MOUTH - 1,
    );
    // The shield emitters, each a ball of light on a mast.
    const ball = new THREE.IcosahedronGeometry(5, 2),
      mast = new THREE.CylinderGeometry(1.4, 4, 14, 8),
      cage = new THREE.TorusGeometry(7, 0.6, 6, 24);
    this.emitters = [
      [0.9, 1],
      [2.35, -1],
      [3.9, 1],
      [5.5, -1],
    ].map(([a, k], i) => {
      const d = 168,
        x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        [lo, hi] = skin(d),
        y = k > 0 ? hi + 16 : lo - 16,
        e = { i, x, y, z, r: 8, hp: 0, k, g: new THREE.Group() };
      const m = add(mast, dark, x, k > 0 ? hi + 5 : lo - 5, z);
      if (k < 0) m.rotation.x = Math.PI;
      e.g.position.set(x, y, z);
      e.ball = add(ball, glow(new THREE.Color(1.5, 0.8, 2.8)), 0, 0, 0, e.g);
      add(cage, dark, 0, 0, 0, e.g);
      add(cage, dark, 0, 0, 0, e.g).rotation.y = Math.PI / 2;
      this.out.add(e.g);
      return e;
    });
    // Turrets around them.
    const base = new THREE.CylinderGeometry(3, 4, 3, 10),
      head = new THREE.SphereGeometry(2.6, 12, 8),
      gun = new THREE.CylinderGeometry(0.35, 0.45, 7, 6).rotateX(Math.PI / 2).translate(0, 0, 3.5);
    this.turrets = [
      [0.55, 205, 1],
      [1.3, 118, 1],
      [3.5, 205, 1],
      [4.3, 130, 1],
      [1.95, 205, -1],
      [2.8, 125, -1],
      [5.1, 205, -1],
      [5.95, 125, -1],
      [1.42, 228, 1],
      [1.72, 228, 1],
    ].map(([a, d, k]) => {
      const x = Math.cos(a) * d,
        z = Math.sin(a) * d,
        [lo, hi] = skin(d),
        y = k > 0 ? hi + 2.5 : lo - 2.5,
        g = new THREE.Group();
      g.position.set(x, y, z);
      add(base, dark, 0, -1.5 * k, 0, g);
      const h = add(
        head,
        new THREE.MeshStandardMaterial({ color: 0x8c4b42, roughness: 0.5, metalness: 0.4 }),
        0,
        k * 0.6,
        0,
        g,
      );
      for (const u of [-1, 1]) add(gun, dark, u * 1.1, 0, 0, h);
      this.out.add(g);
      return { x, y, z, k, g, h, r: 4.2, hp: 0, wait: rnd(0, 2), burst: 0 };
    });
    // The cloud it hides in.
    this.puffs = [];
    const mat = new THREE.SpriteMaterial({
      map: E.dustTexture,
      color: 0xffffff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    this.fluff = mat;
    for (let i = 0; i < 84; i++) {
      const a = r() * 6.283,
        d = Math.sqrt(r()) * RIM,
        s = new THREE.Sprite(mat);
      s.position.set(Math.cos(a) * d, (r() - 0.35) * 62 * (1.25 - d / RIM), Math.sin(a) * d);
      s.scale.setScalar(110 + r() * 120);
      g.add(s);
    }
    this.interior();
    this.reset();
  }
  // The tunnel and the hall make their own light: ribs, strips along the walls, and whatever the player's lamps reach.
  interior() {
    const add = (geo, mat, x = 0, y = 0, z = 0, to = this.in) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      to.add(m);
      return m;
    };
    this.in = new THREE.Group();
    this.g.add(this.in);
    const u = (this.u = { t: { value: 0 }, red: { value: 0 }, hot: { value: -9999 } });
    const mat = (hall) =>
      new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader:
          'varying vec3 p;varying vec2 q;varying float far;void main(){p=position;q=uv;vec4 e=modelViewMatrix*vec4(position,1.);far=-e.z;gl_Position=projectionMatrix*e;}',
        fragmentShader: `varying vec3 p;varying vec2 q;varying float far;uniform float t,red,hot;
   float h2(vec2 a){return fract(sin(dot(a,vec2(127.1,311.7)))*43758.5453);}
   void main(){${hall ? `if(p.z>${(CHAMBER - 8).toFixed(1)}&&length(p.xy)<${TUNNEL.toFixed(1)})discard;vec2 c=vec2(q.x*72.,q.y*36.);float z=p.z+${CORE.toFixed(1)};` : 'vec2 c=vec2(q.x*24.,-p.z/4.);float z=p.z;'}
    vec2 i=floor(c),f=fract(c);float line=min(min(f.x,1.-f.x),min(f.y,1.-f.y)),id=h2(i),groove=smoothstep(.02,.07,line);
    vec3 col=mix(vec3(.050,.058,.080),vec3(.115,.120,.150),id)*(.35+.65*groove);float lamp=60./(60.+far*far*.35);col*=.35+2.2*lamp;
    vec3 warm=mix(vec3(.35,1.5,2.1),vec3(2.4,.30,.12),red);float beat=mix(1.,.45+.55*sin(t*9.+z*.05),red);
    float rib=${hall ? 'step(.93,f.y)*step(4.5,mod(i.y,6.))' : 'step(mod(-z,18.),1.0)'};col+=warm*rib*1.15*beat;
    float strip=${hall ? 'step(.94,f.x)*step(7.5,mod(i.x,9.))' : 'step(.9,f.x)*step(5.5,mod(i.x,6.))'};col+=warm*.8*strip*(.35+.65*step(.5,fract(z*.05+t*mix(.8,-2.6,red))));
    col+=vec3(1.7,1.05,.45)*step(.985,id)*step(.3,f.x)*step(f.x,.7)*step(.4,f.y)*step(f.y,.6);
    float near=clamp(1.-(z-hot)/70.,0.,1.);col+=vec3(3.2,1.2,.25)*near*near;col=mix(col,vec3(4.,2.,.7),step(z,hot));
    gl_FragColor=vec4(mix(col,warm*.10,1.-exp(-far*.0045)),1.);}`,
      });
    const n = ((MOUTH - END + 12) / 4) | 0,
      k = 40,
      P = [],
      U = [],
      I = [];
    for (let i = 0; i <= n; i++) {
      const z = MOUTH - 1 - i * 4,
        [x, y] = bend(z);
      for (let j = 0; j <= k; j++) {
        const a = (j / k) * Math.PI * 2;
        P.push(x + Math.cos(a) * TUNNEL, y + Math.sin(a) * TUNNEL, z);
        U.push(j / k, i / n);
      }
      if (i)
        for (let j = 0; j < k; j++) {
          const b = i * (k + 1) + j;
          I.push(b, b - k - 1, b + 1, b + 1, b - k - 1, b - k);
        }
    }
    const tube = new THREE.BufferGeometry();
    tube.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    tube.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    tube.setIndex(I);
    this.tube = add(tube, mat(false));
    this.tube.frustumCulled = false;
    this.hall = add(new THREE.SphereGeometry(CHAMBER, 64, 40), mat(true), 0, 0, CORE);
    // Gates: plain slabs with a warning edge.
    const slab = new THREE.MeshStandardMaterial({
        color: 0x596074,
        roughness: 0.55,
        metalness: 0.5,
        emissive: 0x232838,
      }),
      edge = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.6, 1.0, 0.2), fog: false }),
      bx = (to, x, y, w, h, m = slab, d = 1.6) => {
        const q = add(new THREE.BoxGeometry(w, h, d), m, x, y, 0, to);
        return q;
      },
      R = TUNNEL;
    const cut = (shape, m, d, to) =>
      add(
        new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 24 }).translate(0, 0, -d / 2),
        m,
        0,
        0,
        0,
        to,
      );
    this.gates = GATES.map((q) => {
      const [x, y] = bend(q.z),
        G = new THREE.Group();
      G.position.set(x, y, q.z);
      this.in.add(G);
      G.q = q;
      const bar = () => {
        const b = new THREE.Group();
        G.add(b);
        bx(b, 0, 0, R * 2, BAR * 2);
        for (const s of [-1, 1]) bx(b, 0, s * BAR, R * 2, 0.34, edge, 1.8);
        return b;
      };
      if (q.kind === 'bar' || q.kind === 'cross') {
        bar();
        if (q.kind === 'cross') bar().rotation.z = Math.PI / 2;
        add(new THREE.CylinderGeometry(2.6, 2.6, 2.6, 16).rotateX(Math.PI / 2), slab, 0, 0, 0, G);
      } else if (q.kind === 'half') {
        const s = new THREE.Shape();
        s.absarc(0, 0, R + 0.2, -Math.PI / 2, Math.PI / 2);
        cut(s, slab, 1.6, G);
        bx(G, 0, 0, 0.4, R * 2, edge, 1.9);
      } else if (q.kind === 'slit') {
        for (const s of [-1, 1]) {
          bx(G, 0, s * (GAP + R), R * 2.2, R * 2);
          bx(G, 0, s * GAP, R * 2.2, 0.4, edge, 1.9);
        }
      }
      // An iris: eight blades that slide outwards.
      else
        for (let i = 0; i < 8; i++) {
          const b = new THREE.Group();
          b.rotation.z = (i * Math.PI) / 4;
          G.add(b);
          const k = new THREE.Group();
          b.add(k);
          bx(k, R * 0.75, 0, R * 1.5, R * 1.7);
          bx(k, 0, 0, 0.4, R * 0.9, edge, 1.9);
        }
      return G;
    });
    // The reactor.
    const H = (this.heart = new THREE.Group());
    H.position.set(0, 0, CORE);
    this.in.add(H);
    this.core = add(
      new THREE.IcosahedronGeometry(13, 4),
      new THREE.ShaderMaterial({
        uniforms: { t: u.t, k: { value: 0 }, hit: { value: 0 } },
        vertexShader:
          'varying vec3 n,p;uniform float t;void main(){p=position;n=normalize(normalMatrix*normal);vec3 q=position*(1.+.05*sin(t*3.+position.y*.6)+.04*sin(t*5.+position.x));gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}',
        fragmentShader:
          'varying vec3 n,p;uniform float t,k,hit;void main(){float w=.5+.5*sin(p.x*.7+t*2.)*sin(p.y*.8-t*1.6)*sin(p.z*.6+t*2.3),r=1.-abs(n.z);vec3 a=mix(vec3(.25,1.1,1.8),vec3(2.6,.7,.15),k);gl_FragColor=vec4(a*(.45+w*1.5+r*1.3)+hit*2.,1.);}',
      }),
      0,
      0,
      0,
      H,
    );
    this.cage = [0, 1, 2].map((i) => {
      const m = add(new THREE.TorusGeometry(19 + i * 3, 0.9, 8, 64), slab, 0, 0, 0, H);
      m.rotation.set(i * 1.1, i * 0.7, 0);
      return m;
    });
    this.nodes = Array.from({ length: NODES }, (_, i) => {
      const G = new THREE.Group();
      H.add(G);
      const b = add(
          new THREE.IcosahedronGeometry(5.5, 2),
          new THREE.MeshBasicMaterial({ color: new THREE.Color(0.6, 1.9, 2.6), fog: false }),
          0,
          0,
          0,
          G,
        ),
        c = add(new THREE.TorusGeometry(8, 0.7, 6, 28), slab, 0, 0, 0, G);
      const l = add(
        new THREE.CylinderGeometry(0.5, 0.5, 1, 6, 1, true).translate(0, 0.5, 0),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(0.5, 1.6, 2.2),
          transparent: true,
          opacity: 0.6,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
        0,
        0,
        0,
        H,
      );
      return { i, g: G, ball: b, ring: c, line: l, x: 0, y: 0, z: 0, r: 8, hp: 0 };
    });
    this.ray = add(
      new THREE.CylinderGeometry(1.4, 1.4, CHAMBER, 8, 1, true).translate(0, CHAMBER / 2, 0),
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(3, 0.5, 0.25),
        transparent: true,
        opacity: 0.75,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      0,
      0,
      0,
      H,
    );
    this.blaze = add(
      new THREE.PlaneGeometry(TUNNEL * 2.2, TUNNEL * 2.2),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: { t: u.t },
        vertexShader:
          'varying vec2 q;void main(){q=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 q;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float k=n(q*4.+vec2(0.,-t*4.))*.6+n(q*9.-vec2(t*3.,0.))*.4;gl_FragColor=vec4(mix(vec3(3.4,.7,.1),vec3(5.,3.2,1.2),k),1.);}',
      }),
    );
    this.blaze.visible = false;
  }
  // A new one arrives, or the same one again after the player was shot down: what was broken stays broken until it is destroyed.
  reset(fresh = false) {
    if (fresh) {
      this.broken.clear();
      this.hatch = false;
      this.told.clear();
    }
    this.stage = 'cloud';
    this.veil = 1;
    this.clock = 0;
    this.fresh = 0;
    this.sink = 0;
    this.fighters = 0;
    this.blown = 0;
    this.ran = 0;
    this.spin = 0;
    this.shot = 0;
    if (!this.g) return;
    this.g.visible = false;
    this.g.position.y = HOME.y;
    this.g.rotation.set(0, 0, 0);
    this.out.visible = true;
    for (const e of this.emitters) {
      e.hp = this.broken.has(e.i) ? 0 : 26;
      e.g.visible = e.hp > 0;
    }
    for (const q of this.turrets) {
      q.hp = 9;
      q.g.visible = true;
    }
    for (const n of this.nodes) n.hp = 22;
    this.hp = 70;
    this.u.red.value = 0;
    this.u.hot.value = -9999;
    this.core.visible = true;
    this.core.material.uniforms.k.value = 0;
    this.blaze.visible = false;
    this.in.visible = false;
    this.shut.visible = !this.hatch;
  }
  say(k) {
    if (this.told.has(k)) return;
    this.told.add(k);
    const s = SAID[k];
    this.E.caption(s, s.seconds);
  }
  // Without the reactor every second gate has lost its power, and stands open.
  works(q) {
    return this.stage !== 'escape' || GATES.indexOf(q) % 2 === 0;
  }
  get inside() {
    return ['tunnel', 'core', 'escape'].includes(this.stage);
  }
  local(p, o = B) {
    return o.set(p.x - HOME.x, p.y - HOME.y, p.z - HOME.z);
  }
  // Where the player should go or shoot next, in the world, and what it is.
  marks() {
    const L = [],
      W = (o, name, kind = 'goal') => L.push({ x: o.x + HOME.x, y: o.y + HOME.y, z: o.z + HOME.z, name, kind });
    if (this.stage === 'gone') return L;
    if (this.stage === 'cloud') W({ x: 0, y: 0, z: 0 }, 'A very regular cloud');
    else if (this.stage === 'outside') {
      if (this.hatch) W({ x: 0, y: 0, z: MOUTH }, 'Hatch');
      else for (const e of this.emitters) if (e.hp > 0) W(e, 'Emitter');
    } else if (this.stage === 'core') {
      const up = this.nodes.filter((n) => n.hp > 0);
      if (up.length) for (const n of up) W({ x: n.x, y: n.y, z: n.z + CORE }, 'Cooler');
      else W({ x: 0, y: 0, z: CORE }, 'Reactor core');
    } else if (this.stage === 'escape') {
      if (this.F.z - HOME.z < END) W({ x: 0, y: 0, z: END }, 'Way out');
    }
    return L;
  }
  goal() {
    const n = this.emitters.filter((e) => e.hp > 0).length,
      m = this.nodes.filter((q) => q.hp > 0).length;
    return {
      cloud: 'Find out what that cloud is',
      outside: this.hatch ? 'Fly into the hatch' : 'Destroy the shield emitters · ' + (4 - n) + ' of 4',
      tunnel: 'Get through to the reactor',
      core: m ? 'Break the coolers · ' + (3 - m) + ' of 3' : 'Destroy the core',
      escape: 'GET OUT · ' + Math.max(0, ESCAPE - this.blown).toFixed(1) + ' s',
      gone: 'Mothership down',
    }[this.stage];
  }
  // A shot of the player's from a to b (world). Returns how far along it something was hit, or null.
  struck(a, b, dmg) {
    if (!this.g?.visible || this.stage === 'gone') return null;
    const o = this.local(a, V()),
      d = this.local(b, V()).sub(o),
      l = d.length();
    if (!l) return null;
    d.divideScalar(l);
    const ball = (x, y, z, r) => {
      const m = A.set(x, y, z).sub(o),
        k = m.dot(d);
      if (k < -r || k > l + r) return null;
      const c = m.lengthSq() - k * k;
      return c > r * r ? null : Math.max(0, k - Math.sqrt(r * r - c));
    };
    let best = null;
    const tryIt = (t, f) => {
      if (t !== null && t <= l && (!best || t < best.t)) best = { t, f };
    };
    if (this.inside) {
      if (this.stage === 'core') {
        const open = !this.nodes.some((n) => n.hp > 0);
        for (const n of this.nodes)
          if (n.hp > 0)
            tryIt(ball(n.x, n.y, n.z + CORE, n.r), () => {
              n.hp -= dmg;
              if (n.hp <= 0) this.cooler(n);
            });
        tryIt(ball(0, 0, CORE, 15), () => {
          if (!open) return;
          this.hp -= dmg;
          this.core.material.uniforms.hit.value = 1;
          if (this.hp <= 0) this.blow();
        });
      }
      const e = o.clone().addScaledVector(d, l);
      if (!best && confine(e.x, e.y, e.z, 0.2)) tryIt(l, () => {});
      for (const q of GATES)
        if (this.works(q) && (o.z - q.z) * (e.z - q.z) < 0) {
          const k = (q.z - o.z) / (e.z - o.z),
            [x, y] = bend(q.z);
          if (hits(q, this.spin, o.x + (e.x - o.x) * k - x, o.y + (e.y - o.y) * k - y, 0.1)) tryIt(k * l, () => {});
        }
    } else {
      for (const e of this.emitters)
        if (e.hp > 0)
          tryIt(ball(e.x, e.y, e.z, e.r), () => {
            e.hp -= dmg;
            if (e.hp <= 0) this.pop(e);
          });
      for (const q of this.turrets)
        if (q.hp > 0)
          tryIt(ball(q.x, q.y, q.z, q.r), () => {
            q.hp -= dmg;
            if (q.hp <= 0) {
              q.g.visible = false;
              this.boom(q, 7);
            }
          });
      const e = o.clone().addScaledVector(d, l);
      if (!best && bump(e.x, e.y, e.z, 0) && !(this.hatch && Math.hypot(e.x, e.y) < TUNNEL)) tryIt(l, () => {});
    }
    if (!best) return null;
    best.f();
    return best.t;
  }
  // What homing missiles can be locked on.
  targets() {
    const W = (o, q, z = 0) => ({ x: o.x + HOME.x, y: o.y + HOME.y, z: o.z + z + HOME.z, o, q });
    return this.stage === 'outside'
      ? [...this.emitters, ...this.turrets].filter((e) => e.hp > 0).map((e) => W(e))
      : this.stage === 'core'
        ? this.nodes.some((n) => n.hp > 0)
          ? this.nodes.filter((n) => n.hp > 0).map((n) => W(n, 0, CORE))
          : [W({ x: 0, y: 0, z: 0 }, 0, CORE)]
        : [];
  }
  boom(o, s, z = 0) {
    this.F.boom(o.x + HOME.x, o.y + HOME.y, o.z + z + HOME.z, s);
  }
  pop(e) {
    this.broken.add(e.i);
    e.g.visible = false;
    this.boom(e, 16);
    const n = this.emitters.filter((q) => q.hp > 0).length;
    this.E.notify(n ? 'Emitter destroyed · ' + n + ' left' : 'The shield is down · the hatch is opening');
    this.F.patch(30);
    if (n) this.say('one');
    else {
      this.hatch = true;
      this.shut.visible = false;
      this.say('open');
    }
    this.F.spawn(e.x * 1.25 + HOME.x, e.y + HOME.y + e.k * 25, e.z * 1.25 + HOME.z);
  }
  cooler(n) {
    n.g.visible = n.line.visible = false;
    this.boom(n, 12, CORE);
    this.F.patch(25);
    const m = this.nodes.filter((q) => q.hp > 0).length;
    this.E.notify(m ? 'Cooler destroyed · ' + m + ' left' : 'The core is open');
    if (!m) {
      this.say('bare');
      this.core.material.uniforms.k.value = 1;
    }
  }
  blow() {
    this.stage = 'escape';
    this.blown = 0;
    this.core.visible = false;
    this.F.clearShots();
    this.boom({ x: 0, y: 0, z: 0 }, 40, CORE);
    this.E.jolt(1);
    this.say('run');
    this.F.banner('GET OUT!', 2.2);
    this.E.sound('alarm');
  }
  // ---------- Frame ----------
  update(dt) {
    if (!this.F.high) {
      if (this.g) this.g.visible = false;
      if (this.stage === 'away') this.stage = 'cloud';
      return;
    }
    if (this.stage === 'away') {
      this.g.visible = false;
      return;
    }
    if (!this.g) this.build();
    const F = this.F,
      p = this.local(F, V()),
      d = p.length();
    this.t += dt;
    this.u.t.value = this.t;
    this.spin += dt * (this.stage === 'escape' ? 1.15 : 1);
    this.g.visible = true;
    if (this.stage !== 'cloud' && this.stage !== 'gone') this.clock += dt;
    if (this.stage === 'cloud') {
      if (d < 760) this.say(this.F.log.downed ? 'again' : 'near');
      if (d < 470) {
        this.stage = 'outside';
        this.say('seen');
        F.banner('MOTHERSHIP', 2.6);
        this.E.sound('alarm');
        for (let i = 0; i < 3; i++) F.spawn(HOME.x + rnd(-90, 90), HOME.y + rnd(40, 90), HOME.z + rnd(-60, 160));
      }
    } else this.veil = Math.max(0, this.veil - dt / 3);
    this.fluff.opacity = 0.92 * this.veil;
    this.fluff.visible = this.veil > 0;
    this.out.visible = !this.inside && (this.veil < 1 || d < 620);
    if (this.stage === 'outside') this.fight(p, dt);
    if (this.inside) this.within(p, dt);
    else if (this.stage === 'gone') this.fall(dt);
    if (!this.inside && this.stage !== 'gone') {
      this.in.visible = this.hatch;
      for (const e of this.emitters) {
        e.g.rotation.y += dt * 1.4;
        e.ball.scale.setScalar(1 + 0.08 * Math.sin(this.t * 6 + e.i));
      }
    }
    this.tube.geometry.setDrawRange(0, this.inside ? Infinity : 60 * 40 * 6);
    this.hall.visible = this.heart.visible = this.inside; // from outside only the first stretch is there: the rest would stick out of the disc
    if (this.in.visible)
      this.gates.forEach((G) => {
        const q = G.q;
        G.visible = this.inside ? this.works(q) : q.z > 50;
        const a = q.a + q.w * this.spin;
        if (q.kind === 'iris') {
          const r = open(q, this.spin);
          for (const b of G.children) b.children[0].position.x = r;
        } else if (q.kind === 'slit')
          G.children.forEach(
            (m, i) => (m.position.y = slot(q, this.spin) + [-1, -1, 1, 1][i] * (i % 2 ? GAP : GAP + TUNNEL)),
          );
        else G.rotation.z = a;
      });
  }
  fight(p, dt) {
    const F = this.F;
    if (p.z < MOUTH - 4 && p.z > RIM - 60 && Math.hypot(p.x, p.y) < TUNNEL && this.hatch) {
      this.stage = 'tunnel';
      this.say('inside');
      F.clearShots();
      F.dropFighters();
      return;
    }
    if ((this.fresh -= dt) <= 0) {
      this.fresh = 13;
      const n = 2 + this.broken.size;
      if (F.fighters.length < n) F.spawn(HOME.x + rnd(-60, 60), HOME.y - 60, HOME.z + rnd(-60, 60));
    }
    // Only the three nearest turrets shoot, or nobody would ever get close.
    for (const q of this.turrets
      .filter((q) => q.hp > 0)
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z) - Math.hypot(b.x - p.x, b.y - p.y, b.z - p.z))
      .slice(0, 3)) {
      const x = p.x - q.x,
        y = p.y - q.y,
        z = p.z - q.z,
        l = Math.hypot(x, y, z);
      if (l > 215 || y * q.k < -6) continue;
      q.h.lookAt(F.x, F.y, F.z);
      if ((q.wait -= dt) <= 0) {
        q.wait = q.burst++ % 3 === 2 ? rnd(2.4, 3.8) : 0.2;
        F.enemyShot(q.x + HOME.x + (x / l) * 7, q.y + HOME.y + (y / l) * 7, q.z + HOME.z + (z / l) * 7, 88, 0.05, 5);
      }
    }
  }
  within(p, dt) {
    const F = this.F,
      E = this.E;
    this.in.visible = true;
    if (this.stage === 'tunnel') {
      if (p.z > MOUTH + 4) {
        this.stage = 'outside';
        return;
      }
      if (p.z < END - 12) {
        this.stage = 'core';
        this.say('core');
        F.banner('THE REACTOR', 2.2);
        F.patch(30);
      }
    }
    if (this.stage === 'escape') {
      this.blown += dt;
      const z = fire(this.blown);
      this.u.red.value = 1;
      this.u.hot.value = z;
      const [x, y] = bend(z);
      this.blaze.visible = z > END;
      this.blaze.position.set(x, y, z);
      if ((this.ran -= dt) <= 0) {
        this.ran = 0.35;
        E.jolt(0.28);
        const q = Math.max(z + 8, p.z - 60),
          [a, b] = bend(q);
        this.boom({ x: a + rnd(-9, 9), y: b + rnd(-9, 9), z: q }, rnd(4, 8));
      }
      if (p.z > MOUTH + 6) {
        this.win();
        return;
      }
      if ((this.blown > 4.5 && p.z < z + (p.z < END ? -8 : 2)) || (p.z < END && this.blown > 9)) {
        F.hurt(1e3);
        return;
      }
    } else this.u.red.value = this.stage === 'core' ? 0.35 : 0;
    // Gates: whoever hits one is shaken through it.
    if (p.z > END && (F.spared || 0) <= 0)
      for (const q of GATES)
        if (this.works(q) && Math.abs(p.z - q.z) < 2.6) {
          const [x, y] = bend(q.z);
          if (hits(q, this.spin, p.x - x, p.y - y, 2)) {
            F.spared = 1;
            const run = this.stage === 'escape',
              k = run ? 0.6 : 0.4;
            F.hurt(run ? 18 : 24);
            F.vx *= k;
            F.vy *= k;
            F.vz *= k;
            E.jolt(0.8);
            E.sound('clank', 2);
            F.boom(F.x, F.y, F.z, 3);
          }
        }
    if (this.stage !== 'core') return;
    // Coolers go round the core; the core shoots spirals, and turns a ray like a lighthouse. Without coolers it does both faster.
    const left = this.nodes.filter((n) => n.hp > 0).length,
      wild = 1 + (NODES - left) * 0.28;
    this.nodes.forEach((n, i) => {
      const a = this.t * 0.35 * wild + i * 2.094;
      n.x = Math.cos(a) * 44;
      n.y = Math.sin(this.t * 0.6 + i * 2) * 24;
      n.z = Math.sin(a) * 44;
      n.g.position.set(n.x, n.y, n.z);
      n.ring.rotation.x += dt * 2;
      n.ring.rotation.y += dt * 1.3;
      n.g.visible = n.line.visible = n.hp > 0;
      A.set(n.x, n.y, n.z);
      const l = A.length();
      n.line.quaternion.setFromUnitVectors(UP, A.divideScalar(l));
      n.line.scale.set(1, l, 1);
    });
    this.cage.forEach((c, i) => {
      c.rotation.x += dt * (0.4 + i * 0.2) * wild;
      c.rotation.y += dt * 0.3 * (i % 2 ? -1 : 1);
      c.visible = left > 0 || i < 2;
    });
    const k = this.core.material.uniforms.hit;
    k.value = Math.max(0, k.value - dt * 6);
    const a = this.t * 0.62 * wild,
      ray = A.set(
        Math.cos(a) * Math.cos(Math.sin(this.t * 0.4) * 0.5),
        Math.sin(Math.sin(this.t * 0.4) * 0.5),
        Math.sin(a) * Math.cos(Math.sin(this.t * 0.4) * 0.5),
      );
    this.ray.quaternion.setFromUnitVectors(UP, ray);
    const q = V(p.x, p.y, p.z - CORE),
      s = q.dot(ray);
    if (s > 10 && q.addScaledVector(ray, -s).length() < 3.6) {
      F.hurt(38 * dt);
      E.jolt(0.15);
    }
    if ((this.shot -= dt) <= 0) {
      this.shot = 0.26 / wild;
      for (let i = 0; i < 2; i++) {
        const b = this.t * 1.9 + i * Math.PI,
          e = Math.sin(this.t * 0.9 + i) * 0.9;
        F.shoot(
          HOME.x + Math.cos(b) * 17,
          HOME.y + Math.sin(e) * 15,
          HOME.z + CORE + Math.sin(b) * 17,
          Math.cos(b) * Math.cos(e) * 36,
          Math.sin(e) * 36,
          Math.sin(b) * Math.cos(e) * 36,
          true,
          8,
          3.2,
        );
      }
      if (Math.random() < 0.34 * wild) {
        const l = Math.hypot(p.x, p.y, p.z - CORE) || 1;
        F.enemyShot(
          HOME.x + (p.x / l) * 17,
          HOME.y + (p.y / l) * 17,
          HOME.z + CORE + ((p.z - CORE) / l) * 17,
          58,
          0.05,
          9,
        );
      }
    }
    if (Math.hypot(p.x, p.y, p.z - CORE) < 18) {
      F.hurt(60 * dt);
    }
  }
  win() {
    this.stage = 'gone';
    this.sink = 0;
    this.ran = 0;
    this.in.visible = false;
    this.out.visible = true;
    this.shut.visible = false;
    this.F.dropFighters();
    this.F.clearShots();
    this.F.won(this.clock);
  }
  // It goes down through the clouds, politely at first.
  fall(dt) {
    this.sink += dt;
    const s = this.sink,
      g = this.g;
    g.position.y = HOME.y - s * s * 2.4;
    g.rotation.z = s * s * 0.0042;
    g.rotation.x = s * s * 0.0018;
    if ((this.ran -= dt) <= 0) {
      this.ran = Math.max(0.1, 0.4 - s * 0.03);
      const a = rnd(0, 6.283),
        d = rnd(20, 230);
      this.F.boom(
        HOME.x + Math.cos(a) * d,
        g.position.y + rnd(-20, 40),
        HOME.z + Math.sin(a) * d,
        rnd(12, 34),
        s < 2 || Math.random() < 0.35,
      );
    }
    if (s > GONE) {
      this.F.nova(HOME.x, g.position.y, HOME.z);
      this.reset(true);
      this.stage = 'away';
      this.g.visible = false;
    }
  }
  // Pushes the player's ship out of whatever it flew into. Returns how deep it was in, or 0.
  collide(r) {
    if (!this.g || this.stage === 'gone' || this.stage === 'away' || this.stage === 'cloud') return 0;
    const F = this.F,
      p = this.local(F, V()),
      into = this.hatch && Math.hypot(p.x, p.y) < TUNNEL - 1 && p.z > RIM - 70;
    const h =
      this.inside && p.z < MOUTH
        ? confine(p.x, p.y, p.z, r)
        : this.inside || into
          ? null
          : this.hatch || p.z < MOUTH - 2 || Math.hypot(p.x, p.y) > TUNNEL + 2.5
            ? bump(p.x, p.y, p.z, r)
            : null;
    if (!h || h.deep <= 0) return 0;
    F.x += h.x * h.deep;
    F.y += h.y * h.deep;
    F.z += h.z * h.deep;
    const v = F.vx * h.x + F.vy * h.y + F.vz * h.z;
    if (v < 0) {
      F.vx -= h.x * v * 1.25;
      F.vy -= h.y * v * 1.25;
      F.vz -= h.z * v * 1.25;
    }
    return Math.max(0.01, -v);
  }
}
