// The basement of the embassy: a lift hidden in the office floor, a chamber inside the hill, and the beam that brings soldiers from Earth.
// Where it is and what is solid is in ground.js. Like the subway it is a `set`, not a block: nothing down here can be damaged.
import * as THREE from '../vendor/three/three.module.min.js';
import { lieOwn } from '../world/lie.js';
import { CHAMBER, LIFT, overLift, inBasement } from '../world/ground.js';

const F = CHAMBER.floor,
  TOP = CHAMBER.top,
  TRAVEL = 2.6; // floor, ceiling, and the lift's speed in metres per second
export const PAD = { x: LIFT.x + 13.2, z: LIFT.z - 0.4, r: 3.7 };
export const CONSOLE = { x: PAD.x - 6.1, z: PAD.z - 3.1 };
// Where the soldiers appear on the pad, and where people stand on the lift: the middle is the player's.
export const MARKS = [
  [-1.5, 0],
  [0.4, -1.75],
  [1.75, 0.25],
  [0.2, 1.75],
  [-1.6, -1.7],
  [-1.5, 1.8],
  [1.9, -1.6],
  [0.1, 0.1],
].map(([a, b]) => [PAD.x + a, PAD.z + b]);
export const BOARD = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
  [0, -1.05],
  [1.05, 0],
  [0, 1.05],
  [-1.05, 0],
].map(([a, b]) => [LIFT.x + a, LIFT.z + b]);
export const TABLE = { x: LIFT.x + 4.6, z: CHAMBER.z1 - 3.6 }; // the war table
// What the lift should do. at: where it is, 'top' or 'bottom', or null while it moves. home: the level the player is on. armed: the book was pulled, or E pressed on the platform.
// on: the player stands on it. waiting: soldiers who follow the player and are on the other level. boarding: those who are on the player's level or on the platform but not aboard yet. aboard: soldiers on it. patience: seconds left to wait.
export function call({ at, home, armed, on, waiting, boarding, aboard, patience }) {
  if (!at) return null;
  const away = home === 'top' ? 'bottom' : 'top';
  if (on) return armed && (!boarding || patience <= 0) ? (at === 'top' ? 'bottom' : 'top') : null;
  if (at === home) return waiting ? away : null;
  return waiting > aboard && patience > 0 ? null : home;
}
const VERT = 'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const COLUMN = `uniform float t,k,seed;varying vec2 v;
float n(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){float x=v.x*26.,c=floor(x),s=n(vec2(c,seed)),run=fract(v.y*(.7+s)-t*(1.4+s*2.6)+s*7.);
 float streak=smoothstep(.55,1.,run)*step(.25,s)*(1.-abs(fract(x)-.5)*1.7),ring=smoothstep(.94,1.,sin(v.y*46.-t*21.)),base=.16+.55*pow(1.-v.y,3.);
 vec3 col=mix(vec3(.10,.42,1.),vec3(.85,.97,1.),streak*.8+ring*.6);float a=(base+streak*.95+ring*.35)*k*smoothstep(1.,.72,v.y);gl_FragColor=vec4(col*a*1.7,1.);}`;

export class Basement {
  constructor(E) {
    this.E = E;
    this.y = LIFT.top;
    this.want = 'top';
    this.armed = 0;
    this.patience = 0;
    this.t = 0;
    this.beams = [];
    this.shown = true;
    this.build();
    this.platform();
    this.beamGeo = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true).translate(0, 0.5, 0);
    this.coreGeo = new THREE.CylinderGeometry(0.42, 0.6, 1, 20, 1, true).translate(0, 0.5, 0);
    this.beamMat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, k: { value: 0 }, seed: { value: 0 } },
      vertexShader: VERT,
      fragmentShader: COLUMN,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    lieOwn(this.beamMat);
    // A beam kept ready, so that its shader is made while the loading screen is up.
    const m = new THREE.Mesh(this.beamGeo, this.beamMat);
    m.scale.setScalar(0.001);
    m.position.set(PAD.x, F - 1, PAD.z);
    this.set.group.add(m);
  }
  // ---------- The chamber ----------
  build() {
    const E = this.E,
      ch = (this.set = E.newSet('basement')),
      C = CHAMBER,
      X = PAD.x,
      Z = PAD.z,
      L = LIFT,
      WALL = 0x59636b,
      DARK = 0x20262b,
      STEEL = 0x8b969d,
      BLUE = 0x38b6ff,
      AMBER = 0xffb347;
    ch.l = {
      x: (C.x0 + C.x1) / 2,
      z: (C.z0 + C.z1) / 2,
      park: false,
      under: true,
      bs: [],
      theme: { name: 'The basement', kind: 'estate' },
    };
    const s = (x0, x1, y0, y1, z0, z1, c, m = 'metal') =>
        E.box(
          ch,
          (x0 + x1) / 2,
          (y0 + y1) / 2,
          (z0 + z1) / 2,
          Math.abs(x1 - x0),
          Math.abs(y1 - y0),
          Math.abs(z1 - z0),
          c,
          null,
          m,
        ),
      wall = (x, z, w, d, h = 2) => E.collider(ch, x, F + h / 2, z, w, h, d);
    const at = (g, x, y, z, a, b, c, col, m = 'metal', rx = 0, ry = 0, rz = 0) =>
        E.shape(ch, x, F + y, z, a, b, c, col, g, m, null, rx, ry, rz),
      light = (x, y, z, c) => {
        E.addLight(ch, x, y, z);
        Object.assign(ch.lights.at(-1), { deep: true, hill: true, color: c });
      };
    // Floor, walls and ceiling. The ceiling leaves the shaft open.
    s(C.x0, C.x1, F - 0.3, F, C.z0, C.z1, 0x767f85, 'concrete');
    s(C.x0, C.x1, TOP, TOP + 0.3, C.z0, L.z - L.half, 0x3a4248, 'concrete');
    s(C.x0, C.x1, TOP, TOP + 0.3, L.z + L.half, C.z1, 0x3a4248, 'concrete');
    s(C.x0, L.x - L.half, TOP, TOP + 0.3, L.z - L.half, L.z + L.half, 0x3a4248, 'concrete');
    s(L.x + L.half, C.x1, TOP, TOP + 0.3, L.z - L.half, L.z + L.half, 0x3a4248, 'concrete');
    s(C.x0 - 0.3, C.x0, F, TOP, C.z0, C.z1, WALL, 'concrete');
    s(C.x1, C.x1 + 0.3, F, TOP, C.z0, C.z1, WALL, 'concrete');
    s(C.x0, C.x1, F, TOP, C.z0 - 0.3, C.z0, WALL, 'concrete');
    s(C.x0, C.x1, F, TOP, C.z1, C.z1 + 0.3, WALL, 'concrete');
    // Steel ribs, with a line of light at the foot and the head of the walls between them.
    for (let x = C.x0 + 1.5; x < C.x1; x += 4.6) {
      for (const k of [C.z0, C.z1]) {
        const d = k === C.z0 ? 1 : -1;
        s(x - 0.22, x + 0.22, F, TOP, k, k + d * 0.42, DARK);
        s(x - 0.05, x + 0.05, F + 0.6, F + 4.6, k + d * 0.42, k + d * 0.44, BLUE, 'neon');
      }
      s(x - 0.22, x + 0.22, TOP - 0.42, TOP, C.z0, C.z1, DARK);
    }
    for (const k of [C.z0, C.z1]) {
      const d = k === C.z0 ? 1 : -1;
      s(C.x0, C.x1, F + 0.1, F + 0.16, k, k + d * 0.05, AMBER, 'neon');
      s(C.x0, C.x1, F, F + 0.1, k, k + d * 0.1, DARK);
      s(C.x0, C.x1, TOP - 0.75, TOP - 0.62, k, k + d * 0.32, STEEL);
      s(C.x0, C.x1, TOP - 1.05, TOP - 0.95, k, k + d * 0.22, 0xa8542c);
    }
    for (let z = C.z0 + 2; z < C.z1; z += 5)
      for (const x of [-9.2, -4, 1.4, 6.2])
        s(L.x + 5 + x - 0.9, L.x + 5 + x + 0.9, TOP - 0.1, TOP - 0.02, z - 0.12, z + 0.12, 0xe8f4ff, 'neon');
    // The shaft: dark plates with lights that rush past.
    for (const k of [-1, 1]) {
      const a = L.half + 0.02,
        b = L.half + 0.16;
      s(L.x - b, L.x + b, TOP, LIFT.top - 0.94, L.z + k * a, L.z + k * b, DARK);
      s(L.x + k * a, L.x + k * b, TOP, LIFT.top - 0.94, L.z - b, L.z + b, DARK);
      for (let y = TOP + 0.5; y < LIFT.top - 1.1; y += 0.8) {
        s(L.x - 1.1, L.x + 1.1, y, y + 0.06, L.z + k * (a - 0.02), L.z + k * a, BLUE, 'neon');
        s(L.x + k * (a - 0.02), L.x + k * a, y, y + 0.06, L.z - 1.1, L.z + 1.1, BLUE, 'neon');
      }
    }
    // Where the lift lands: four guide rails and a painted square.
    for (const a of [-1, 1])
      for (const b of [-1, 1]) {
        s(
          L.x + a * 1.62 - 0.09,
          L.x + a * 1.62 + 0.09,
          F,
          TOP + 0.1,
          L.z + b * 1.62 - 0.09,
          L.z + b * 1.62 + 0.09,
          STEEL,
        );
        wall(L.x + a * 1.66, L.z + b * 1.66, 0.16, 0.16, 4);
      }
    for (const k of [-1, 1]) {
      s(L.x - 1.9, L.x + 1.9, F, F + 0.012, L.z + k * 1.75 - 0.1, L.z + k * 1.75 + 0.1, 0xe0b030, 'plain');
      s(L.x + k * 1.75 - 0.1, L.x + k * 1.75 + 0.1, F, F + 0.012, L.z - 1.9, L.z + 1.9, 0xe0b030, 'plain');
    }
    // Lines of light in the floor, from the lift to the pad.
    for (const k of [-1, 1])
      s(L.x + 2.4, X - PAD.r - 0.3, F, F + 0.014, Z + k * 0.95 - 0.04, Z + k * 0.95 + 0.04, BLUE, 'neon');
    for (let x = L.x + 3.2; x < X - PAD.r - 1; x += 1.25)
      for (const k of [-1, 1])
        E.shape(ch, x, F + 0.012, Z + k * 0.17, 0.5, 0.014, 0.09, 0x9fdcff, 'box', 'neon', null, 0, k * 0.62);
    // The pad: a low step in three rings, and its twin under the ceiling.
    at('cyl', X, 0.05, Z, PAD.r * 2 + 0.9, 0.1, PAD.r * 2 + 0.9, DARK, 'metal');
    at('cyl', X, 0.105, Z, PAD.r * 2 + 0.25, 0.03, PAD.r * 2 + 0.25, BLUE, 'neon');
    at('cyl', X, 0.12, Z, PAD.r * 2, 0.05, PAD.r * 2, 0x39434b);
    at('cyl', X, 0.146, Z, PAD.r * 1.3, 0.012, PAD.r * 1.3, 0x59c8ff, 'neon');
    at('cyl', X, 0.151, Z, PAD.r * 1.24, 0.012, PAD.r * 1.24, 0x2a3238);
    ch.floors.push({
      minX: X - PAD.r * 0.92,
      maxX: X + PAD.r * 0.92,
      minY: F,
      maxY: F + 0.15,
      minZ: Z - PAD.r * 0.92,
      maxZ: Z + PAD.r * 0.92,
      p: null,
    });
    for (const [x, z] of MARKS.slice(0, 4)) {
      at('cyl', x, 0.16, z, 1.36, 0.014, 1.36, 0x9fe2ff, 'neon');
      at('cyl', x, 0.166, z, 1.22, 0.014, 1.22, 0x161b1f);
    }
    const roof = TOP - F;
    at('cyl', X, roof - 0.3, Z, PAD.r * 2, 0.6, PAD.r * 2, DARK);
    at('cyl', X, roof - 0.62, Z, PAD.r * 1.7, 0.06, PAD.r * 1.7, BLUE, 'neon');
    at('cyl', X, roof - 0.66, Z, PAD.r * 1.55, 0.08, PAD.r * 1.55, 0x1a2024);
    for (const [x, z] of MARKS.slice(0, 4)) {
      at('cyl', x, roof - 0.86, z, 0.72, 0.42, 0.72, STEEL);
      at('cyl', x, roof - 1.08, z, 0.52, 0.05, 0.52, 0xd8f2ff, 'neon');
    }
    // Six pylons around it lean inwards, with cables to the ceiling.
    for (let i = 0; i < 6; i++) {
      const a = ((i + 0.5) / 6) * Math.PI * 2,
        q = Math.cos(a),
        w = Math.sin(a),
        R = PAD.r + 1.05;
      if (i === 2 || i === 3) continue;
      at('box', X + q * R, 1.3, Z + w * R, 0.55, 2.6, 0.55, 0x4a555d, 'metal', w * -0.12, -a, q * 0.12);
      at('box', X + q * (R - 0.34), 1.45, Z + w * (R - 0.34), 0.05, 1.9, 0.16, BLUE, 'neon', w * -0.12, -a, q * 0.12);
      at('box', X + q * (R + 0.1), 0.18, Z + w * (R + 0.1), 1, 0.36, 1, DARK, 'metal', 0, -a);
      at('cyl', X + q * (R + 0.05), 3.95, Z + w * (R + 0.05), 0.1, 3.2, 0.1, 0x14181b, 'rubber');
      wall(X + q * R, Z + w * R, 0.7, 0.7);
    }
    // The console with its screens.
    {
      const { x, z } = CONSOLE;
      at('box', x, 0.45, z, 2.2, 0.9, 0.8, DARK, 'metal');
      at('box', x, 0.94, z + 0.04, 2.3, 0.07, 0.95, STEEL, 'metal', 0.16);
      at('box', x - 0.55, 1.0, z + 0.05, 0.86, 0.02, 0.6, 0x2f9fd8, 'screen', 0.16);
      for (let i = 0; i < 5; i++)
        at('box', x + 0.22 + i * 0.17, 1.005, z + 0.12, 0.11, 0.03, 0.11, i === 2 ? 0xff5a3c : 0x9fe2ff, 'neon', 0.16);
      at('cyl', x + 0.55, 1.02, z - 0.16, 0.26, 0.05, 0.26, 0xffb347, 'neon', 0.16);
      wall(x, z, 2.3, 0.95, 1.1);
      for (const k of [-1, 0, 1]) {
        at(
          'box',
          x + k * 1.05,
          2.15,
          z - 0.62 - Math.abs(k) * -0.12,
          1.0,
          0.66,
          0.06,
          0x12171a,
          'metal',
          0.1,
          -k * 0.24,
        );
        at(
          'box',
          x + k * 1.05,
          2.15,
          z - 0.58 + Math.abs(k) * 0.12,
          0.92,
          0.58,
          0.03,
          [0x2b7fa8, 0x1f6a58, 0x8a5a22][k + 1],
          'screen',
          0.1,
          -k * 0.24,
        );
      }
      at('box', x, 1.45, z - 0.7, 0.12, 1.2, 0.1, STEEL);
    }
    // The city as light, on the table where the war will be planned.
    {
      const x = L.x + 4.6,
        z = C.z1 - 3.6;
      at('cyl', x, 0.42, z, 3.0, 0.84, 3.0, DARK);
      at('cyl', x, 0.86, z, 3.3, 0.08, 3.3, STEEL);
      at('cyl', x, 0.905, z, 2.9, 0.02, 2.9, 0x12384a, 'screen');
      wall(x, z, 2.5, 2.5, 1);
      const r = E.rand(77);
      for (let i = -3; i <= 3; i++)
        for (let j = -3; j <= 3; j++) {
          if (i * i + j * j > 10 || (i === 0 && j === 0)) continue;
          const h = 0.05 + r() * 0.34 * (1 - (i * i + j * j) / 16);
          at(
            'box',
            x + i * 0.38 + (r() - 0.5) * 0.04,
            0.92 + h / 2,
            z + j * 0.38,
            0.24,
            h,
            0.24,
            r() < 0.16 ? 0xffa53a : 0x3fb8ff,
            'neon',
          );
        }
      at('cyl', x, 1.12, z, 0.12, 0.44, 0.12, 0xff5a3c, 'neon');
      at('cone', x, 1.42, z, 0.2, 0.18, 0.2, 0xff5a3c, 'neon');
    }
    // Computers along the north wall, blinking; weapon racks and lockers in the south; crates for what is still to come.
    {
      const r = E.rand(12);
      for (let i = 0; i < 8; i++) {
        const x = C.x0 + 3.1 + i * 1.15,
          z = C.z0 + 0.85;
        if (x > X - 8.2) break;
        at('box', x, 1.15, z, 1.05, 2.3, 0.8, 0x2b3338);
        at('box', x, 1.15, z + 0.405, 0.92, 2.1, 0.02, 0x11161a, 'plain');
        for (let j = 0; j < 11; j++)
          for (let k = 0; k < 5; k++)
            if (r() < 0.62)
              at(
                'box',
                x - 0.34 + k * 0.16,
                0.3 + j * 0.17,
                z + 0.42,
                0.05,
                0.035,
                0.02,
                [0x39ff9a, 0x59c8ff, 0x59c8ff, 0xffb347][Math.floor(r() * 4)],
                'neon',
              );
        wall(x, z, 1.05, 0.8, 2.3);
      }
    }
    for (let i = 0; i < 4; i++) {
      const x = X - 3.8 + i * 2.1,
        z = C.z1 - 0.55;
      at('box', x, 1.05, z + 0.28, 1.8, 1.7, 0.08, 0x2b3338);
      for (const y of [0.55, 1.0, 1.45]) {
        at('box', x, y - 0.08, z + 0.12, 1.6, 0.05, 0.22, STEEL);
        at('w_rifle', x, y, z + 0.1, 1.15, 1.15, 1.15, 0xffffff, 'vtrim');
      }
      at('box', x, 1.98, z + 0.2, 1.8, 0.07, 0.2, BLUE, 'neon');
      wall(x, z + 0.1, 1.8, 0.6, 2);
    }
    for (const [x, z, w, h, c] of [
      [C.x0 + 1.2, C.z1 - 1.4, 1.5, 1, 0x4f5a3a],
      [C.x0 + 1.3, C.z1 - 2.9, 1.2, 0.8, 0x4f5a3a],
      [C.x0 + 1.1, C.z1 - 1.5, 1, 0.7, 0x6a5a3a],
      [C.x1 - 1.3, C.z0 + 1.6, 1.5, 1.1, 0x4f5a3a],
      [C.x1 - 1.2, C.z0 + 3.4, 1.1, 0.8, 0x6a5a3a],
    ]) {
      const up = c === 0x6a5a3a && x < X - 9 ? 1 : 0;
      at('box', x, up + h / 2, z, w, h, w * 0.8, c, 'planks', 0, 0.06);
      at('box', x, up + h / 2, z, w + 0.03, 0.08, w * 0.8 + 0.03, DARK, 'metal', 0, 0.06);
      if (!up) wall(x, z, w, w * 0.8, h);
    }
    // Signs. Somebody down here has a sense of humour.
    const sign = (...a) => {
      E.sign(ch, ...a);
      ch.signs.at(-1).material.emissiveIntensity = 0.5;
    };
    sign('LEVEL −1  ·  THERE IS NO LEVEL −1', L.x - 0.2, F + 3.5, C.z0 + 0.46, 5.2, 0.6, '#182128', '#9fe2ff');
    sign('EARTH  ⇄  HERE', X, F + 3.9, C.z1 - 0.46, 3.6, 0.62, '#182128', '#ffd08a', Math.PI);
    sign('KEEP ARMS AND LEGS INSIDE THE LIGHT', C.x1 - 0.46, F + 3.3, Z, 5, 0.52, '#3a1512', '#ffd9a0', -Math.PI / 2);
    sign('ORDERS', L.x + 4.6, F + 2.9, C.z1 - 0.46, 2.2, 0.5, '#182128', '#9fe2ff', Math.PI);
    light(L.x + 0.4, F + 4.2, L.z + 0.6, 0xbfe4ff);
    light(X - 1.6, F + 3.9, Z + 2.6, 0x9fd6ff);
    light(X + 2, F + 3.6, Z - 3.4, 0xa8dcff);
    light(CONSOLE.x - 0.5, F + 3.4, CONSOLE.z + 0.9, 0xffd2a0);
    light(L.x + 4.6, F + 3.2, C.z1 - 3.2, 0xffc890);
    light(C.x0 + 3, F + 3.2, C.z0 + 3, 0xbfe4ff);
    light(C.x1 - 2.5, F + 3.2, C.z1 - 3.5, 0xffd2a0);
    // Round it all off with the fence that keeps people out of the open shaft upstairs.
    ch.fence = {
      minX: L.x - L.half,
      maxX: L.x + L.half,
      minY: LIFT.top + 0.1,
      maxY: LIFT.top + 1.3,
      minZ: L.z - L.half,
      maxZ: L.z + L.half,
      p: { alive: false, occupied: false },
    };
    ch.colliders.push(ch.fence);
    E.finishSet(ch);
    for (const m of ch.group.children) if (m.isMesh) m.castShadow = false;
    E.scene.add(ch.group);
    ch.group.visible = true;
  }
  // The piece of the office floor that moves. From above it is floorboards with a rug.
  platform() {
    const E = this.E,
      g = (this.lift = E.newSet('lift')),
      w = LIFT.half * 2 - 0.03,
      b = (x, y, z, a, h, c, col, m) => E.box(g, x, y, z, a, h, c, col, null, m);
    b(0, -0.1, 0, w, 0.18, w, 0x2b3338, 'metal');
    E.shape(g, 0, 0.012, 0, w, 1, w, 0x9d7148, 'plane', 'planks');
    b(0, 0.018, 0, 2.5, 0.016, 2.5, 0x7a2f2f, 'carpet');
    b(0, 0.022, 0, 2.2, 0.016, 2.2, 0xd8c49a, 'carpet');
    b(0, 0.026, 0, 2.02, 0.016, 2.02, 0x7a2f2f, 'carpet');
    b(0, -0.42, 0, 0.7, 0.46, 0.7, 0x59636b, 'metal');
    for (const k of [-1, 1]) {
      b(k * (w / 2 - 0.03), -0.1, 0, 0.03, 0.05, w * 0.9, 0x38b6ff, 'neon');
      b(0, -0.1, k * (w / 2 - 0.03), w * 0.9, 0.05, 0.03, 0x38b6ff, 'neon');
      b(k * 0.9, -0.26, 0, 0.18, 0.18, w * 0.92, 0x20262b, 'metal');
    }
    E.finishSet(g);
    for (const m of g.group.children) if (m.isMesh) m.castShadow = false;
    E.scene.add(g.group);
    this.deck = {
      minX: LIFT.x - LIFT.half,
      maxX: LIFT.x + LIFT.half,
      minZ: LIFT.z - LIFT.half,
      maxZ: LIFT.z + LIFT.half,
      minY: 0,
      maxY: 0,
      p: null,
    };
    this.set.floors.push(this.deck);
    this.place();
  }
  place() {
    this.lift.group.position.set(LIFT.x, this.y, LIFT.z);
    this.deck.maxY = this.y + 0.02;
    this.deck.minY = this.y - 0.2;
    this.set.fence.p.alive = this.y < LIFT.top - 0.25;
  }
  // ---------- For game.js ----------
  near(x, z) {
    return Math.abs(x - this.set.l.x) < 40 && Math.abs(z - this.set.l.z) < 40 ? [this.set] : [];
  }
  get at() {
    return this.y > LIFT.top - 0.005 ? 'top' : this.y < F + 0.005 ? 'bottom' : null;
  }
  inside(p = this.E.player) {
    return inBasement(p.x, p.y, p.z);
  }
  riding(q) {
    return overLift(q.x, q.z, -0.05) && Math.abs(q.y - this.y) < 0.6;
  }
  // Which level somebody is on; people on the lift belong to where it is going.
  level(q) {
    return this.riding(q) ? this.want : inBasement(q.x, q.y, q.z) ? 'bottom' : 'top';
  }
  place3() {
    return this.inside() ? { name: 'The basement', line: 'Officially, there is none' } : null;
  }
  book() {
    const E = this.E,
      p = E.player,
      s = E.chunkAt(p.x, p.z)?.secret;
    return s?.alive && Math.abs(p.y - LIFT.top) < 1 && Math.hypot(p.x - s.x, p.z - s.z) < 1.7 ? s : null;
  }
  console() {
    const p = this.E.player;
    return this.inside() && Math.hypot(p.x - CONSOLE.x, p.z - CONSOLE.z - 0.8) < 1.7;
  }
  hint() {
    const p = this.E.player;
    if (this.E.getVehicle()) return null;
    if (this.console()) return this.E.squad.beamHint();
    if (this.riding(p) && this.at && !this.armed)
      return this.at === 'bottom' ? 'E · Ride up' : this.used ? 'E · Ride down' : null;
    return this.book() ? (this.armed || this.y < LIFT.top ? null : 'E · Pull out “Sunflowers of Earth”') : null;
  }
  interact() {
    const E = this.E,
      p = E.player;
    if (this.console()) {
      E.squad.call();
      return true;
    }
    if (this.riding(p) && this.at && (this.used || this.at === 'bottom')) {
      this.arm();
      return true;
    }
    if (!this.book() || (!this.at && this.y < LIFT.top)) return false;
    E.life.crowd.fetch();
    this.arm();
    if (!this.riding(p)) E.notify('Something hums under the rug. Stand on it.');
    return true;
  }
  arm() {
    if (this.armed) return;
    this.armed = 14;
    this.used = true;
    this.patience = 3.5;
    this.E.sound('safeBolt', 0.8);
  }
  // ---------- The beam ----------
  // A column of light at (x, y, z). after(): called at its brightest, when whoever comes or goes can appear or vanish unseen. high: how tall.
  column(x, y, z, after, high = TOP - F - 0.9) {
    const g = new THREE.Group(),
      mats = [];
    for (const [geo, r] of [
      [this.beamGeo, 0.72],
      [this.coreGeo, 0.62],
    ]) {
      const m = this.beamMat.clone();
      m.uniforms.seed.value = Math.random() * 9;
      mats.push(m);
      const q = new THREE.Mesh(geo, m);
      q.scale.set(r, high, r);
      q.renderOrder = 4;
      g.add(q);
    }
    g.position.set(x, y, z);
    this.E.scene.add(g);
    this.beams.push({ g, mats, age: 0, after, x, y, z, spark: 0 });
    this.E.sound('beam', this.E.nearness(x, z), [x, z]);
  }
  glowing(dt) {
    const E = this.E;
    for (const b of this.beams.slice()) {
      b.age += dt;
      const a = b.age,
        k = a < 0.55 ? (a / 0.55) ** 2 : a < 1 ? 1.5 - (a - 0.55) * 0.9 : Math.max(0, 1.1 - (a - 1) / 0.95);
      for (const m of b.mats) {
        m.uniforms.t.value = a;
        m.uniforms.k.value = k;
      }
      const w = a < 0.5 ? 0.35 + a * 1.3 : Math.max(0.12, 1 - Math.max(0, a - 1.05) * 0.9);
      b.g.scale.set(w, 1, w);
      if (b.after && a > 0.55) {
        b.after();
        b.after = null;
        const V = new THREE.Vector3(b.x, b.y + 1, b.z);
        E.weapons.flash(V, 0xbfe9ff, 2.7, 0.32);
        E.weapons.flash(V, 0x4fb4ff, 4.2, 0.5);
        E.ring(new THREE.Vector3(b.x, b.y, b.z));
        if (Math.hypot(b.x - E.player.x, b.z - E.player.z) < 9) E.jolt(0.22);
      }
      if ((b.spark -= dt) <= 0 && a < 1.6) {
        b.spark = 0.05;
        const r = 0.3 + Math.random() * 0.5,
          c = Math.random() * 6.28,
          q = new THREE.Vector3(b.x + Math.cos(c) * r, b.y + Math.random() * 2.4, b.z + Math.sin(c) * r);
        E.weapons.flash(q, 0xcdf0ff, 0.1 + Math.random() * 0.1, 0.35);
      }
      if (a > 2.1) {
        E.scene.remove(b.g);
        for (const m of b.mats) m.dispose();
        this.beams.splice(this.beams.indexOf(b), 1);
      }
    }
  }
  // ---------- Frame ----------
  // Before the player moves, so that the lift carries them.
  update(dt) {
    const E = this.E,
      p = E.player,
      on = !E.getVehicle() && this.riding(p),
      S = E.squad,
      at = this.at;
    this.t += dt;
    this.glowing(dt);
    const far = Math.hypot(p.x - LIFT.x, p.z - LIFT.z);
    if (far > 200 && this.y !== LIFT.top && !S.followers().some((q) => this.riding(q))) {
      this.y = LIFT.top;
      this.want = 'top';
      this.place();
    }
    const home = this.level(p),
      L = far < 70 ? S.followers().filter((q) => Math.hypot(q.x - LIFT.x, q.z - LIFT.z) < 45) : [],
      aboard = L.filter((q) => this.riding(q)).length;
    if (at) {
      if (this.armed > 0) this.armed = Math.max(0, this.armed - dt);
      this.patience = Math.max(0, this.patience - dt);
      const waiting = on ? 0 : L.filter((q) => (this.riding(q) ? at !== home : this.level(q) !== home)).length,
        boarding = on ? L.filter((q) => !this.riding(q) && this.level(q) === at).length : 0,
        to = call({
          at,
          home: on ? at : home,
          armed: this.armed > 0,
          on,
          waiting,
          boarding,
          aboard,
          patience: this.patience,
        });
      if (to && to !== at) {
        this.want = to;
        this.armed = 0;
        this.go = 0;
        E.sound('safeSwing', this.gain());
        if (on) {
          p.x = Math.max(LIFT.x - 1.1, Math.min(LIFT.x + 1.1, p.x));
          p.z = Math.max(LIFT.z - 1.1, Math.min(LIFT.z + 1.1, p.z));
        }
        for (const q of L) if (this.riding(q)) q.aboard = true;
      }
    }
    const goal = this.want === 'top' ? LIFT.top : F;
    if (this.y !== goal) {
      // It starts and stops gently.
      this.go = Math.min(1, (this.go || 0) + dt * 1.4);
      const left = Math.abs(goal - this.y),
        v = Math.min(TRAVEL * this.go, 0.25 + left * 2.2),
        was = this.y;
      this.y = left <= v * dt ? goal : this.y + Math.sign(goal - this.y) * v * dt;
      this.place();
      for (const q of [
        ...(on ? [p] : []),
        ...S.members.filter((q) => q.aboard || (overLift(q.x, q.z, -0.05) && Math.abs(q.y - was) < 0.6)),
      ])
        q.y = this.y + 0.02;
      if (on) {
        p.vy = 0;
        p.grounded = true;
      }
      if (this.y === goal) {
        this.patience = 7;
        E.sound('safeBolt', this.gain());
        for (const q of S.members) q.aboard = false;
      }
    }
    const show = this.inside() || this.y < LIFT.top - 0.01 || (far < 25 && this.armed > 0);
    if (show !== this.shown) {
      this.shown = show;
      this.set.group.visible = show;
    }
    this.lift.group.visible = far < 80;
  }
  gain() {
    const p = this.E.player;
    return 0.9 * this.E.nearness(LIFT.x, LIFT.z) * (Math.hypot(p.x - LIFT.x, p.z - LIFT.z) < 40 ? 1 : 0);
  }
}
