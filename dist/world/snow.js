// What the seasons look like: snow on everything that lies open to the sky, bare trees, breath in the cold, footprints, snowmen, the plough, warm clothes.
// The rules are in seasons.js. Snow is drawn by the surfaces themselves: every material asks how high things reach above it (storm.js) and which way it faces.
// Nothing here is a part or in the way, and only what lies on the ground is saved, in the world save.
import * as THREE from '../vendor/three/three.module.min.js';
import { HEIGHTS, snowing, wet, keep } from './storm.js';
import {
  YEAR,
  SEASONS,
  SQUARES,
  SPAN,
  Ground,
  cleared,
  degrees,
  freezing,
  plough,
  seasonOf,
  shortness,
  trees,
  yearDay,
} from './seasons.js';
import { merge, at as M, SPH, CYL, BOX, limb, VEHICLES } from '../vehicles/models.js';

// Shared by all materials. [snow, road, ruts, slush], [middle of the picture from above x, z, -, snow in the air], [turned leaves, bare trees, blossom, new leaves].
export const SNOW = new Float32Array(12);
const map = new Uint8Array(SQUARES * SQUARES),
  clear = new THREE.DataTexture(map, SQUARES, SQUARES, THREE.RedFormat);
clear.wrapS = clear.wrapT = THREE.RepeatWrapping;
clear.magFilter = clear.minFilter = THREE.LinearFilter;
clear.needsUpdate = true;
const PARS = `varying vec3 vSnow;uniform vec4 snowK[3];
`,
  FRAG =
    PARS +
    `uniform sampler2D snowT[2];float snowA=0.;
float snH(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float snN(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1.,0.)),f.x),mix(snH(i+vec2(0.,1.)),snH(i+1.),f.x),f.y);}
float snOver(vec3 p){vec2 q=(p.xz-snowK[1].xy)/72.+.5;return textureLod(snowT[0],vec2(q.x,1.-q.y),0.).r-p.y>.32?1.:0.;}
// 1 under the open sky. What is narrower than about a metre, such as a wire or the arm of a lamp, keeps nothing off.
float snOpen(vec3 p){vec2 q=abs(p.xz-snowK[1].xy);if(max(q.x,q.y)>34.5){
#ifdef SNOW_LAND
 return 1.;
#else
 return step(2.6,p.y);
#endif
 }
 if(snOver(p)<.5)return 1.;const float d=.55;return 1.-max(snOver(p+vec3(d,0.,0.)),snOver(p-vec3(d,0.,0.)))*max(snOver(p+vec3(0.,0.,d)),snOver(p-vec3(0.,0.,d)));}
`,
  COLOUR = `
#ifdef SNOW_GRASS
 if(snowK[2].x>.01){float d1=snowK[2].x*(.35+.65*snN(vSnow.xz*.23))*(snowK[2].y>.5?.8+.2*snowK[2].y:.8);diffuseColor.rgb*=mix(vec3(1.),vec3(1.30,1.00,.62),d1);}
#endif
#ifndef NOSNOW
 if(snowK[0].x+snowK[0].y>.002){
  float upw=dot(nonPerturbedNormal,viewMatrix[1].xyz),n1=snN(vSnow.xz*.55),n2=snN(vSnow.xz*3.1),sn=n1*.6+n2*.4;vec2 sg=vec2(snN(vSnow.xz*3.1+vec2(.35,0.)),snN(vSnow.xz*3.1+vec2(0.,.35)))-n2;
  float px=length(fwidth(vSnow));float deep=snowK[0].x,ruf=.86,k=0.;vec3 col=vec3(.79,.83,.90);
#ifdef SNOW_MARK
  upw=1.;
#endif
  if(upw>.15){
   k=1.-smoothstep(.30,.80,upw);
#ifdef SNOW_ROAD
   {vec2 q,q2=abs(vSnow.xz-floor(vSnow.xz/54.)*54.-27.);vec3 id;float on=street(vSnow.xz,q,id);if(on>.5){
    float tr=on>1.5?max(tracks(q2.x),tracks(q2.y))*.8:tracks(q.x),cl=texture2D(snowT[1],vSnow.xz/${SPAN}.).r,mid=on>1.5?1.:smoothstep(6.,4.6,abs(q.x)),ruts=snowK[0].z*(tr*.95+.30*mid*smoothstep(.35,.75,sn));
    deep=snowK[0].y*(1.-.94*cl)*(1.-clamp(ruts,0.,1.)*(.62+.36*n1))+snowK[0].x*(1.-mid)*.22*step(on,1.5);
    float dirt=clamp(snowK[0].z*(.25+.9*n1)*mid+snowK[0].w*.45,0.,1.);col=mix(col,vec3(.40,.385,.37)*(.75+.5*n2),dirt*.82);ruf=mix(ruf,.38,dirt*.7);}}
#elif defined(SNOW_PAVE)
   {vec2 q2=abs(vSnow.xz-floor(vSnow.xz/54.)*54.-27.);float w=min(q2.x,q2.y),walk=smoothstep(6.5,7.4,w)*smoothstep(10.6,9.4,w)*snowK[0].z;deep*=1.-walk*(.35+.55*snN(vSnow.xz*1.7));col=mix(col,vec3(.50,.50,.51),walk*.42*n1+snowK[0].w*.15);}
#endif
   float cov=deep*1.45+(sn-.5)*.8*(1.-deep*.75)*step(.001,deep)-k*1.15;snowA=smoothstep(.10,.38+px*.4,cov)*smoothstep(.75,1.3,length(vViewPosition));
#ifdef SNOW_TREE
   snowA*=mix(.85,.62*smoothstep(.55,.95,upw)*step(.45,n2*.7+n1*.5),snowK[2].y);
#endif
#ifdef SNOW_BODY
   snowA*=.42*snowK[1].w*smoothstep(.80,.99,upw);
#endif
   if(snowA>.003)snowA*=snOpen(vSnow+vec3(0.,.02,0.));
   #ifdef SNOW_MARK
   if(snowA>.45)discard;
#endif
   diffuseColor.rgb=mix(diffuseColor.rgb,col*(.94+.10*n2),snowA);roughnessFactor=mix(roughnessFactor,ruf,snowA);metalnessFactor*=1.-snowA;
   vec3 sb=nonPerturbedNormal-(viewMatrix*vec4(sg.x,0.,sg.y,0.)).xyz*.55*smoothstep(.5,.08,px);normal=normalize(mix(normal,sb,snowA));
  }}
#endif
`;
// Called once, before any material is compiled.
export function snowShaders() {
  for (const k of ['standard', 'physical']) {
    const s = THREE.ShaderLib[k];
    s.uniforms.snowK = { value: SNOW };
    s.uniforms.snowT = { value: [HEIGHTS.texture, clear] };
    s.vertexShader = s.vertexShader.replace('#define STANDARD', '#define STANDARD\n' + PARS).replace(
      '#include <project_vertex>',
      `#include <project_vertex>
 { vec4 sw=vec4(transformed,1.);
 #ifdef USE_INSTANCING
 sw=instanceMatrix*sw;
 #endif
 vSnow=(modelMatrix*sw).xyz; }`,
    );
    s.fragmentShader = s.fragmentShader
      .replace('#define STANDARD', '#define STANDARD\n' + FRAG)
      .replace('#include <clearcoat_normal_fragment_maps>', '#include <clearcoat_normal_fragment_maps>\n' + COLOUR)
      .replace(
        '#include <lights_physical_fragment>',
        '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-snowA;\n#endif',
      );
  }
}
// Which surfaces belong to the ground of the city (they are white in the distance too), and which never carry snow.
export function snowKinds(m) {
  const def = (names, ...d) => {
    for (const n of names)
      if (m[n]) {
        m[n].defines = m[n].defines || {};
        for (const k of d) m[n].defines[k] = '';
      }
  };
  def(['road', 'marking'], 'SNOW_LAND', 'SNOW_ROAD');
  def(['pave'], 'SNOW_LAND', 'SNOW_PAVE');
  def(['grass', 'ground'], 'SNOW_LAND', 'SNOW_GRASS');
  def(['marking'], 'SNOW_MARK');
  def(['leaf'], 'SNOW_TREE');
  def(['leaf', 'leaflit', 'carPaint', 'rock', 'gravel'], 'SNOW_LAND');
  def(
    [
      'glass',
      'window',
      'salon',
      'cglass',
      'water',
      'river',
      'creek',
      'lagoon',
      'falls',
      'aqua',
      'hearth',
      'art',
      'film',
      'screen',
      'neon',
      'hologlobe',
      'warm',
      'glow',
    ],
    'NOSNOW',
  );
}
// A sprig without leaves, in the place of a leafy one.
export function twigs() {
  const n = 512,
    cv = document.createElement('canvas');
  cv.width = cv.height = n;
  const c = cv.getContext('2d');
  let a = 9241;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  c.lineCap = 'round';
  const grow = (x, y, t, l, w, d) => {
    const s = 5;
    c.lineWidth = w;
    const v = 86 + r() * 52;
    c.strokeStyle = `rgb(${v},${v * 0.84},${v * 0.7})`;
    c.beginPath();
    c.moveTo(x, y);
    const kids = [];
    for (let i = 1; i <= s; i++) {
      t += (r() - 0.5) * 0.38;
      x += (Math.cos(t) * l) / s;
      y += (Math.sin(t) * l) / s;
      c.lineTo(x, y);
      if (d && i > 1)
        kids.push([
          x,
          y,
          t + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.55),
          l * (0.42 + r() * 0.26),
          Math.max(1.9, w * 0.6),
          d - 1,
        ]);
    }
    c.stroke();
    for (const k of kids) grow(...k);
  };
  for (let i = 0; i < 4; i++) grow(n / 2, n / 2, (i / 4) * Math.PI * 2 + r() * 0.5, n * 0.36, 5.5, 2);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const C = 54,
  BANKS = 900,
  PRINTS = 420,
  MEN = 8,
  BREATHS = 14,
  TAU = Math.PI * 2;
const lump = () => {
  // a ridge of ploughed snow, 6.6 m long, one high, with uneven sides
  const n = 22,
    P = [],
    idx = [],
    ring = 5;
  let a = 77;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i <= n; i++) {
    const e = Math.min(1, Math.min(i, n - i) / 3),
      h = (0.62 + 0.38 * r()) * Math.sqrt(e),
      w = (0.3 + 0.1 * r()) * (0.35 + 0.65 * Math.sqrt(e)),
      o = (r() - 0.5) * 0.08;
    for (let k = 0; k < ring; k++) {
      const t = k / (ring - 1),
        y = k === 0 || k === 4 ? -0.15 : Math.sin(t * Math.PI) * h * (0.9 + 0.2 * r());
      P.push(o + (t - 0.5) * 2 * w, y, (i / n - 0.5) * 6.6);
    }
  }
  for (let i = 0; i < n; i++)
    for (let k = 0; k < ring - 1; k++) {
      const p = i * ring + k,
        q = p + ring;
      idx.push(p, q, p + 1, p + 1, q, q + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
// The residents have seen pictures of snowmen. They noticed the hat, and added what was missing.
const snowman = () => {
  const W = 0xe9eef4,
    s = (x, y, z, d, c = W) => ({ g: SPH, m: M(x, y, z, d, d * 0.94, d), c }),
    arm = (k) => [
      {
        g: limb(
          [
            [0, 0.016],
            [0.3, 0.012],
            [0.52, 0.007],
          ],
          5,
        ),
        m: M(k * 0.22, 0.92, 0, 1, 1, 1, 0, 0, -k * 1.05),
        c: 0x4a3524,
      },
      {
        g: limb(
          [
            [0, 0.009],
            [0.16, 0.005],
          ],
          4,
        ),
        m: M(k * 0.56, 1.1, 0, 1, 1, 1, 0, 0, -k * 0.35),
        c: 0x4a3524,
      },
    ],
    ear = (k) => [
      {
        g: limb(
          [
            [0, 0.01],
            [0.24, 0.007],
          ],
          5,
        ),
        m: M(k * 0.05, 1.5, 0, 1, 1, 1, 0.12, 0, -k * 0.35),
        c: 0x4a3524,
      },
      s(k * 0.135, 1.745, 0.03, 0.07, 0xb8402c),
    ];
  return merge([
    s(0, 0.36, 0, 0.84),
    s(0, 0.9, 0, 0.6),
    s(0, 1.34, 0, 0.4),
    { g: new THREE.ConeGeometry(0.5, 1, 10), m: M(0, 1.33, 0.29, 0.055, 0.22, 0.055, Math.PI / 2), c: 0xd8712a },
    ...[-1, 1].flatMap((k) => [s(k * 0.075, 1.4, 0.175, 0.045, 0x15171b), ...arm(k), ...ear(k)]),
    ...[0, 1, 2].map((i) => s(0, 0.8 + i * 0.105, 0.285 - Math.abs(i - 1) * 0.012, 0.045, 0x15171b)),
    { g: CYL, m: M(0, 1.505, 0, 0.42, 0.022, 0.42), c: 0x22262c },
    { g: CYL, m: M(0, 1.6, 0, 0.27, 0.19, 0.27), c: 0x22262c },
    { g: CYL, m: M(0, 1.53, 0, 0.278, 0.045, 0.278), c: 0xa83a30 },
    { g: new THREE.TorusGeometry(0.155, 0.035, 8, 20), m: M(0, 1.165, 0, 1, 1, 1, Math.PI / 2), c: 0x2f6a9c },
    { g: BOX, m: M(0.1, 1.03, 0.2, 0.075, 0.27, 0.03, -0.25, 0, 0.1), c: 0x2f6a9c },
  ]);
};
const print = () => {
  const s = new THREE.Shape();
  s.absellipse(0, 0.075, 0.046, 0.075, 0, TAU);
  const h = new THREE.Shape();
  h.absellipse(0, -0.095, 0.036, 0.045, 0, TAU);
  return new THREE.ShapeGeometry([s, h], 10).rotateX(-Math.PI / 2);
};
const COATS = [0x27405c, 0x7a2f2a, 0x2f4f3f, 0x3a3d44, 0x8a5a24, 0x5a3f66, 0x9a3f24, 0x24565c],
  TROUSERS = [0x23262c, 0x2c3140, 0x3a3128, 0x2a332e];

export class Winter {
  // saved: from the world save.
  constructor(E, saved) {
    this.E = E;
    this.ground = new Ground(saved);
    this.day = null;
    this.t = 1;
    this.season = null;
    this.look = trees(1);
    this.short = 0;
    this.at = '';
    this.fall = 0;
    this.walkers = 0;
    this.ploughs = null;
    this.wait = 20;
    this.calm = false;
    this.feet = new Map();
    this.next = 0;
    this.gone = new Set();
    this.dirty = 0;
    const white = new THREE.MeshStandardMaterial({
        color: 0xc9d2de,
        roughness: 0.9,
        defines: { STANDARD: '', NOSNOW: '' },
      }),
      inst = (g, m, n) => {
        const q = new THREE.InstancedMesh(g, m, n);
        q.count = 0;
        q.frustumCulled = false;
        q.receiveShadow = true;
        E.scene.add(q);
        return q;
      };
    this.banks = inst(lump(), white, BANKS);
    this.men = inst(
      snowman(),
      new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, defines: { STANDARD: '', NOSNOW: '' } }),
      MEN,
    );
    this.men.castShadow = true;
    this.prints = inst(
      print(),
      new THREE.MeshBasicMaterial({
        ...keep,
        color: 0x5a6678,
        opacity: 0.42,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
      PRINTS,
    );
    this.prints.receiveShadow = false;
    this.prints.renderOrder = 1;
    this.breath = Array.from({ length: BREATHS }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({ ...keep, map: E.dustTexture, opacity: 0, color: 0xe6ebf2 }),
      );
      s.visible = false;
      E.scene.add(s);
      return { s, age: 9, v: new THREE.Vector3() };
    });
    // What makes a truck a snow plough.
    const o = 0xe08a1e,
      y = 0xf2c230,
      k = 0x1c1f22;
    this.blade = new THREE.Mesh(
      merge([
        {
          g: new THREE.CylinderGeometry(1, 1, 1, 14, 1, true, Math.PI * 1.12, Math.PI * 0.5),
          m: M(0, 0.7, -3.3, 0.68, 2.9, 0.72, 0, 0, Math.PI / 2),
          c: o,
        },
        ...[-1, 1].map((s) => ({ g: BOX, m: M(s * 1.42, 0.95, -3.75, 0.05, 1.1, 0.05), c: y })),
        { g: BOX, m: M(0, 0.62, -3.05, 0.5, 0.22, 1.0), c: k },
        { g: CYL, m: M(-0.6, 3.0, -1.9, 0.24, 0.16, 0.24), c: 0xffa53a },
        { g: CYL, m: M(0.6, 3.0, -1.9, 0.24, 0.16, 0.24), c: 0xffa53a },
      ]),
      new THREE.MeshStandardMaterial({
        vertexColors: true,
        roughness: 0.55,
        side: THREE.DoubleSide,
        defines: { STANDARD: '', NOSNOW: '' },
      }),
    );
    this.blade.visible = false;
    this.blade.frustumCulled = false;
    this.blade.matrixAutoUpdate = false;
    this.blade.castShadow = true;
    E.scene.add(this.blade);
  }
  get cold() {
    return freezing(this.t);
  }
  get lies() {
    return this.ground.snow > 0.18;
  }
  get name() {
    return SEASONS[seasonOf(this.t)].name;
  }
  degrees(hour) {
    return Math.round(degrees(this.t, hour) - (this.E.forecast?.kind === 'blizzard' ? 4 : 0));
  }
  // How slippery it is at a place, on the scale of drive(): 0 dry, 1 soaked, more on snow.
  slick(x, z) {
    const g = this.ground;
    return g.road < 0.02 ? g.slush * 0.25 : g.slick * (1 - 0.85 * cleared(map, x, z));
  }
  get slow() {
    return 1 - 0.28 * Math.min(1, this.ground.road * 1.5);
  }
  // What somebody walks on, if it is not what the floor is made of.
  under(x, z, kind) {
    if (!['stone', 'grass', 'asphalt', 'gravel'].includes(kind)) return null;
    const g = this.ground;
    if (kind === 'asphalt' ? g.road > 0.25 && cleared(map, x, z) < 0.5 : g.snow > 0.18) return 'snow';
    return kind === 'grass' &&
      this.look.fall > 0.6 &&
      this.look.bare > 0.35 &&
      this.look.bare < 1.01 &&
      g.snow < 0.05 &&
      this.t < 12
      ? 'leaves'
      : null;
  }
  // ---------- Time ----------
  // day: of the town; hour; min: minutes of the game that have passed; kind: the weather.
  step(day, hour, min, kind) {
    const t = this.day ?? yearDay(day, hour),
      name = seasonOf(t);
    this.t = t;
    this.look = trees(t);
    this.short = shortness(t);
    this.ground.step(min, { falling: snowing(kind), temp: degrees(t, hour), rain: wet(kind) });
    if (this.ground.road <= 0 || snowing(kind)) {
      this.fall += min;
      if (this.fall > 4) {
        const n = Math.min(255, Math.ceil(this.fall * (snowing(kind) ? 2.2 : 9)));
        this.fall = 0;
        let any = false;
        for (let i = 0; i < map.length; i++)
          if (map[i]) {
            map[i] = Math.max(0, map[i] - n);
            any = true;
          }
        if (any) clear.needsUpdate = true;
      }
    }
    const was = this.season;
    this.season = name;
    return was && was !== name ? name : null;
  }
  // What all materials know.
  share(at, air, twig, leaf) {
    const g = this.ground,
      l = this.look,
      off = this.off ? 0 : 1;
    SNOW.set([g.snow * off, g.road * off, g.ruts, g.slush, at.x, at.y, 0, air, l.fall, l.bare, l.bloom, l.fresh]);
    if (leaf && twig) {
      const m = l.bare >= 0.995 ? twig : leaf.userData.leafy;
      if (leaf.map !== m) {
        leaf.map = m;
        this.E.renderer.shadowMap.needsUpdate = true;
      }
    }
  }
  // ---------- Every frame ----------
  update(dt, { show, flat }) {
    const E = this.E,
      g = this.ground,
      pl = E.player,
      on = show && g.snow > 0.12;
    this.banks.visible = on;
    this.men.visible = on;
    this.prints.visible = show && g.snow > 0.1;
    if (on) this.heap();
    if (on) this.build();
    this.trace(on, dt);
    this.breathe(show && degrees(this.t, E.life.hour) < 5, dt);
    this.drive(dt, show);
    if ((this.walkers -= dt) < 0) {
      this.walkers = 0.7;
      this.clothes();
    }
  }
  // Ridges along the kerbs, with gaps where people cross.
  heap() {
    const E = this.E,
      p = E.player,
      h = Math.min(1, this.ground.snow * 1.25 - 0.12),
      key = Math.round(p.x / 18) + ',' + Math.round(p.z / 18);
    this.banks.position.y = 0.06;
    this.banks.scale.y = 0.12 + 0.4 * h;
    if (key === this.at) return;
    this.at = key;
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      v = new THREE.Vector3(),
      s = new THREE.Vector3(),
      UP = new THREE.Vector3(0, 1, 0);
    let n = 0;
    for (const axis of ['x', 'z'])
      for (
        let line = Math.floor((axis === 'z' ? p.x : p.z) / C) - 2;
        line <= Math.floor((axis === 'z' ? p.x : p.z) / C) + 2;
        line++
      )
        for (
          let i = Math.round((axis === 'z' ? p.z : p.x) / C) - 2;
          i <= Math.round((axis === 'z' ? p.z : p.x) / C) + 2;
          i++
        ) {
          if (!E.festRoad(axis, line, i)) continue;
          const mid = (line + 0.5) * C;
          for (const side of [-1, 1])
            for (let k = 0; k < 5; k++) {
              if (n >= BANKS) break;
              const r = (E.hash(line * 7 + i, k * 3 + side, axis === 'x' ? 5 : 9) >>> 0) / 4294967296,
                b = mid + side * (6.12 + 0.1 * r),
                a = (i - 0.5) * C + 13.6 + k * 6.7;
              if (r < 0.12) continue;
              q.setFromAxisAngle(UP, (axis === 'x' ? Math.PI / 2 : 0) + (r < 0.5 ? Math.PI : 0) + (r - 0.5) * 0.05);
              m.compose(
                v.set(axis === 'z' ? b : a, 0, axis === 'z' ? a : b),
                q,
                s.set(0.8 + 0.5 * r, 0.7 + 0.5 * ((r * 7) % 1), 1.02),
              );
              this.banks.setMatrixAt(n++, m);
            }
        }
    this.banks.count = n;
    this.banks.instanceMatrix.needsUpdate = true;
  }
  // Where residents have built snowmen: on the lawns of parks.
  build() {
    const E = this.E,
      p = E.player,
      m = new THREE.Matrix4(),
      h = Math.min(1, Math.max(0, (this.ground.snow - 0.4) / 0.35));
    let n = 0;
    if (h > 0)
      for (const ch of E.chunks.values()) {
        if (!ch.detail || !ch.l?.park || ch.l.hill || !ch.batches) continue;
        for (const o of (ch.snowmen ||= this.places(ch))) {
          if (n >= MEN || this.gone.has(o.id)) continue;
          const d = Math.hypot(o.x - p.x, o.z - p.z);
          // Whoever walks through one has to live with that.
          if (d < 0.62 && Math.abs(p.y - o.y) < 1.2 && h > 0.5) {
            this.gone.add(o.id);
            for (let i = 0; i < 5; i++)
              E.puff(
                o.x + (Math.random() - 0.5) * 0.6,
                o.y + 0.3 + i * 0.25,
                o.z + (Math.random() - 0.5) * 0.6,
                0.5,
                2,
              );
            E.sound('step', 0.9, [o.x, o.z, o.y]);
            continue;
          }
          m.makeRotationY(o.yaw)
            .scale(new THREE.Vector3(o.s, o.s * h, o.s))
            .setPosition(o.x, o.y - 0.04, o.z);
          this.men.setMatrixAt(n++, m);
        }
      }
    this.men.count = n;
    if (n) this.men.instanceMatrix.needsUpdate = true;
  }
  places(ch) {
    const E = this.E,
      L = E.lawns(ch)
        .filter((l) => l.x1 - l.x0 > 3 && l.z1 - l.z0 > 3)
        .sort((a, b) => (b.x1 - b.x0) * (b.z1 - b.z0) - (a.x1 - a.x0) * (a.z1 - a.z0)),
      out = [];
    for (let i = 0; i < 14 && out.length < 3 && L.length; i++) {
      const a = (E.hash(ch.l.x | 0, ch.l.z | 0, 900 + i) >>> 0) / 4294967296,
        b = (E.hash(ch.l.z | 0, ch.l.x | 0, 950 + i) >>> 0) / 4294967296,
        l = L[i % Math.min(4, L.length)],
        x = l.x0 + 1 + a * (l.x1 - l.x0 - 2),
        z = l.z0 + 1 + b * (l.z1 - l.z0 - 2);
      if (
        ch.parts.some((p) => Math.abs(p.x - x) < p.w / 2 + 0.8 && Math.abs(p.z - z) < p.d / 2 + 0.8) ||
        out.some((o) => Math.hypot(o.x - x, o.z - z) < 4)
      )
        continue;
      out.push({ id: ch.key + ':' + i, x, z, y: l.y, yaw: a * TAU, s: 0.72 + 0.45 * b });
    }
    return out;
  }
  // Footprints: the player's, and those of whoever walks nearby.
  trace(on, dt) {
    const E = this.E,
      p = E.player;
    if (!on) {
      if (this.prints.count && this.ground.snow < 0.08) {
        this.prints.count = 0;
        this.next = 0;
      }
      return;
    }
    const put = (x, z, y, yaw, s, left) => {
      const f = E.floorAt(x, z, y, y);
      if (Math.abs(f - y) > 0.6) return;
      const ch = E.chunkAt(x, z);
      if (ch?.buildings.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.2 && Math.abs(b.z - z) < b.d / 2 + 0.2)) return;
      const kind = E.ears.floor(x, z, f);
      if (this.under(x, z, kind) !== 'snow') return;
      const c = Math.cos(yaw),
        n = Math.sin(yaw),
        k = left ? 0.1 : -0.1;
      this.prints.setMatrixAt(
        this.next % PRINTS,
        new THREE.Matrix4()
          .makeRotationY(yaw + (left ? 0.1 : -0.1))
          .scale(new THREE.Vector3(s, 1, s))
          .setPosition(x + c * k * s, f + 0.016, z - n * k * s),
      );
      this.next++;
      this.prints.count = Math.min(PRINTS, this.next);
      this.prints.instanceMatrix.needsUpdate = true;
    };
    if (E.onFoot() && p.grounded !== false) {
      const l = (this.last ||= { x: p.x, z: p.z }),
        d = Math.hypot(p.x - l.x, p.z - l.z);
      if (d > 3) Object.assign(l, { x: p.x, z: p.z });
      else if (d > 0.74) {
        this.left = !this.left;
        put(p.x, p.z, p.y, Math.atan2(p.x - l.x, p.z - l.z), 1.15, this.left);
        Object.assign(l, { x: p.x, z: p.z });
      }
    }
    if ((this.look2 = (this.look2 || 0) - dt) > 0) return;
    this.look2 = 0.1;
    for (const q of E.life.people) {
      if (q.bike || q.room || q.state === 'down') continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 24) continue;
      const s = Math.floor(q.ph / Math.PI),
        was = this.feet.get(q);
      if (was !== s) {
        this.feet.set(q, s);
        if (
          was !== undefined &&
          (q.state === 'walk' || q.state === 'crossing' || q.state === 'hunt' || q.state === 'squad')
        )
          put(q.x, q.z, q.y, q.yaw, q.scale * (q.six ? 0.7 : 1), s & 1);
      }
    }
    if (this.feet.size > 400) this.feet.clear();
  }
  // In the cold everybody's breath can be seen.
  breathe(on, dt) {
    for (const b of this.breath) {
      if (b.age > 1.5) {
        b.s.visible = false;
        continue;
      }
      b.age += dt;
      const k = b.age / 1.5;
      b.s.position.addScaledVector(b.v, dt);
      b.v.multiplyScalar(1 - 1.6 * dt);
      b.s.scale.setScalar(b.r * (0.35 + 1.3 * k));
      b.s.material.opacity = 0.2 * Math.min(1, k * 6) * (1 - k) ** 1.4;
      b.s.visible = k < 1;
    }
    if (!on) return;
    const E = this.E,
      p = E.player,
      go = (x, y, z, dx, dz, r) => {
        const b = this.breath.find((b) => b.age > 1.5);
        if (!b) return;
        b.age = 0;
        b.r = r;
        b.s.position.set(x + dx * 0.12, y, z + dz * 0.12);
        b.v.set(dx * 0.75, 0.1, dz * 0.75);
      };
    if ((this.air = (this.air ?? 2) - dt) < 0 && !E.insideBuilding() && !E.getVehicle() && p.y > -1) {
      this.air = E.running?.() ? 1.1 : 3.1;
      if (!E.outside?.in) {
        const s = -Math.sin(p.yaw),
          c = -Math.cos(p.yaw);
        go(p.x + s * 0.42, p.y + 1.6, p.z + c * 0.42, s, c, 0.17);
      }
    }
    for (const q of E.life.people) {
      if (q.room || q.six || q.state === 'down' || (q.kid && q.scale < 0.5)) continue;
      const d = Math.hypot(q.x - p.x, q.z - p.z);
      if (d > 10) continue;
      q.puff = (q.puff ?? Math.random() * 3) - dt;
      if (q.puff < 0) {
        q.puff = 2.6 + Math.random() * 1.2;
        const s = Math.sin(q.yaw),
          c = Math.cos(q.yaw);
        go(q.x + s * 0.2 * q.scale, q.y + 1.5 * q.scale, q.z + c * 0.2 * q.scale, s, c, 0.22 * q.scale);
      }
    }
  }
  // Who goes out in winter puts on a coat, and takes it off indoors.
  warm(p) {
    return (
      p.plain &&
      !p.six &&
      !p.warden &&
      !p.soldier &&
      !p.mayor &&
      !p.original &&
      !p.star &&
      !p.inspector &&
      (!p.kit || p.kit === 'parka') &&
      !p.jog &&
      !p.you
    );
  }
  clothes() {
    const E = this.E,
      cold = degrees(this.t, E.life.hour) < 6,
      p0 = E.player;
    for (const p of E.life.people) {
      if (!this.warm(p) && !p.layer) continue;
      const want = cold && !p.room && this.warm(p);
      if (!!p.layer === want) continue;
      if (Math.hypot(p.x - p0.x, p.z - p0.z) > 150) continue;
      if (want) {
        p.layer = {};
        for (const k of ['kit', 'top', 'sleeve', 'bottom', 'shin', 'skirt', 'over', 'hat']) p.layer[k] = p[k];
        const c = (a) => new THREE.Color(a[Math.floor(p.seed * 7.3) % a.length]),
          top = c(COATS),
          bottom = c(TROUSERS);
        Object.assign(p, {
          kit: 'parka',
          top,
          sleeve: top,
          bottom,
          shin: bottom,
          skirt: null,
          over: null,
          wrap: new THREE.Color([0xb8402c, 0xd9a83a, 0xe8e2d6, 0x3a77b5, 0x7f9f50][Math.floor(p.seed * 3.7) % 5]),
          hat: null,
        });
      } else {
        if (p.kit === 'parka') Object.assign(p, p.layer);
        p.layer = p.wrap = null;
      }
      E.life.crowd.of(p)?.wear(p);
    }
  }
  // ---------- The plough ----------
  drive(dt, show) {
    const E = this.E,
      L = E.life,
      g = this.ground;
    let c = this.ploughs;
    if (c && (!L.cars.includes(c) || c.wreck || c.empty || c.bail)) {
      c = this.ploughs = null;
      this.wait = 90;
    }
    if (!c) {
      this.blade.visible = false;
      if (g.road < 0.22 || this.calm || (this.wait -= dt) > 0) return;
      this.wait = 6;
      const p = E.player,
        o = L.cars.find(
          (c) =>
            ['truck', 'van', 'suv', 'sedan'].includes(c.type) &&
            !c.unit &&
            !c.works &&
            !c.park &&
            !c.empty &&
            !c.wreck &&
            !c.enemy &&
            !c.race &&
            !c.errand &&
            !c.way &&
            !c.bail &&
            !c.over &&
            !c.call &&
            !c.siren &&
            !c.carrier &&
            !c.wagon &&
            Math.hypot(c.x - p.x, c.z - p.z) > 58,
        );
      if (o) this.make(o);
      return;
    }
    c.cruise = 6.2;
    c.plough = true;
    this.blade.visible = show;
    this.blade.matrix.copy(E.bodywork.matrix(c, new THREE.Matrix4()));
    this.blade.matrixWorldNeedsUpdate = true;
    if (g.road < 0.03) {
      c.plough = false;
      c.cruise = 9;
      c.color = new THREE.Color(0xc9ccce);
      this.ploughs = null;
      this.wait = 60;
      return;
    }
    this.dirty += dt;
    if (this.dirty > 0.12) {
      this.dirty = 0;
      if (plough(map, c.x, c.z, 3.1)) clear.needsUpdate = true;
    }
  }
  make(c) {
    const q = VEHICLES.truck;
    Object.assign(c, {
      type: 'truck',
      L: q.L,
      W: q.W,
      color: new THREE.Color(0xe08a1e),
      plough: true,
      cruise: 6.2,
      sit: c.sit,
    });
    if (c.harm) c.harm = null;
    this.ploughs = c;
    return c;
  }
  lights(all, light) {
    const c = this.ploughs;
    if (c && this.blade.visible) all.push(light(c.x, c.y + 3.3 || 3.3, c.z, 12, 0xffa040, 5, 0.3));
  }
  // ---------- Snowballs ----------
  // Looking down at snow with empty hands.
  near() {
    const E = this.E,
      p = E.player;
    if (!this.lies || !E.onFoot() || p.pitch > -0.55 || E.toss.held || E.insideBuilding() || p.y < -1) return false;
    const d = 1.1,
      x = p.x - Math.sin(p.yaw) * d,
      z = p.z - Math.cos(p.yaw) * d;
    return this.under(x, z, E.ears.floor(x, z, E.floorAt(x, z, p.y, p.y))) === 'snow';
  }
  hint() {
    return 'E · Make a snowball';
  }
  scoop() {
    if (!this.near()) return false;
    const E = this.E,
      g = new THREE.Group(),
      m = new THREE.InstancedMesh(E.geo.ball, E.mats.plain, 1),
      s = new THREE.Vector3(0.105, 0.1, 0.105);
    m.setMatrixAt(0, new THREE.Matrix4().makeScale(s.x, s.y, s.z));
    m.setColorAt(0, new THREE.Color(0xe4ebf4));
    m.castShadow = true;
    m.frustumCulled = false;
    g.add(m);
    E.reachFor?.({
      x: E.player.x - Math.sin(E.player.yaw) * 0.6,
      y: E.player.y + 0.5,
      z: E.player.z - Math.cos(E.player.yaw) * 0.6,
      d: 0,
    });
    E.toss.give({
      name: 'Snowball',
      g,
      size: s,
      r: 0.09,
      color: 0xe4ebf4,
      drop() {
        g.parent?.remove(g);
        m.dispose();
      },
    });
    return true;
  }
  reset() {
    this.ground = new Ground();
    map.fill(0);
    clear.needsUpdate = true;
    this.gone.clear();
    this.ploughs = null;
    this.blade.visible = false;
    this.prints.count = 0;
    this.next = 0;
  }
}
export { YEAR, SEASONS };
