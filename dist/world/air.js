// What moves in the air of the streets: steam from the manholes, and leaves that drift down from the trees and gather under them.
// steaming(), pressure() and shed() are pure and tested in tests/. Air draws both; the graphics card moves every puff and every leaf.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';
import { bendOwn } from '../story/fold.js';
import { keep, COVER } from './storm.js';
import { Grass } from './grass.js';

// ---------- Rules (pure) ----------
const mix = (x, z) => {
  let h = Math.imul(Math.round(x * 50), 0x9e3779b1) ^ Math.imul(Math.round(z * 50), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};
// Whether a manhole lets off steam. It only depends on the place, so it is always the same ones.
export const steaming = (x, z) => mix(x, z) < 0.4;
// How much comes out, 0 to 1: most in the cool of the night and early morning, and from wet streets.
export function pressure(hour, wet = 0) {
  const cool = Math.max(0, Math.cos(((hour - 3) / 24) * Math.PI * 2));
  return Math.min(1, 0.45 + 0.55 * cool + 0.35 * wet);
}
// Where the leaves of a tree end up, as [x, z, how much of the fall is left at 0..1, tone]. kind: 'full' in autumn colours, 'few' for green trees.
export function shed(x, z, size, kind) {
  let a = Math.floor(mix(x, z) * 2147483646) + 1;
  const r = () => (a = (a * 16807) % 2147483647) / 2147483647,
    out = [],
    n = kind === 'full' ? 170 : 100;
  for (let i = 0; i < n; i++) {
    const d = (0.35 + 2.5 * Math.pow(r(), 0.75)) * size,
      t = r() * Math.PI * 2;
    out.push([x + Math.cos(t) * d, z + Math.sin(t) * d, r(), r()]);
  }
  return out;
}

// ---------- Drawing ----------
const VENTS = 8,
  PUFFS = 26,
  FAR = 70,
  TREES = 16,
  LEAVES = 2200,
  REACH = 42; // manholes and puffs of each, how far they are seen; trees and their leaves
const TURNED = [0xc98a24, 0xb5601c, 0x9a3416, 0xd0a03a].map((c) => new THREE.Color(c));
const AUTUMN = new THREE.Color(0xc98a34),
  DRYLEAF = new THREE.Color(0x8a6a3a);
export class Air {
  // light: what Storm knows about the lamps and the colour of the air.
  constructor(scene, light) {
    this.group = new THREE.Group();
    scene.add(this.group);
    this.t = 0;
    this.tint = new THREE.Color();
    this.key = '';
    this.trees = new Map();
    this.wind = 0;
    // ----- Steam -----
    const g = new THREE.InstancedBufferGeometry(),
      n = VENTS * PUFFS,
      seed = new Float32Array(n * 4);
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (let i = 0; i < n; i++)
      seed.set([Math.floor(i / PUFFS), (i % PUFFS) / PUFFS, Math.random(), Math.random()], i * 4);
    g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4));
    this.vents = Array.from({ length: VENTS }, () => new THREE.Vector4(0, -99, 0, 0));
    const m = new THREE.ShaderMaterial({
      ...keep,
      side: THREE.DoubleSide,
      uniforms: { ...light, vents: { value: this.vents }, time: { value: 0 }, gust: { value: 0 } },
      vertexShader:
        COVER +
        `
uniform vec3 eye;uniform vec4 vents[${VENTS}];uniform float time,gust;attribute vec4 seed;varying vec2 v;varying vec3 vC;varying float vA,vUp,vS;
void main(){vec4 o=vents[int(seed.x+.5)];float k=time*(.17+.05*gust)+seed.y,t=fract(k),turn=floor(k)*2.4+seed.z*6.3;
 // It shoots up, slows down, spreads, and the wind takes it.
 float up=4.3*(1.-pow(1.-t,1.7)),size=.24+1.45*t,push=t*t*(.7+2.2*gust);vec3 c=o.xyz+vec3(cos(turn)*.30*t+push+sin(time*.7+t*5.)*.14*t,up,sin(turn)*.30*t+push*.45);
 vec3 w=c-eye,right=normalize(cross(vec3(0.,1.,0.),w)+1e-4),top=normalize(cross(w,right));float d=length(w),a=turn+t*(seed.w-.5)*2.,ca=cos(a),sa=sin(a);
 vec3 b=c+(right*(position.x*ca-position.y*sa)+top*(position.x*sa+position.y*ca))*size;
 v=position.xy;vS=seed.z*17.+floor(k);vUp=b.y-o.y;vC=lit(c)*.8;vA=o.w*smoothstep(0.,.07,t)*pow(1.-t,1.5)*smoothstep(.6,2.4,d)*smoothstep(${FAR.toFixed(1)},${(FAR * 0.7).toFixed(1)},d);if(vA<.004)b=eye-vec3(0.,900.,0.);
 vec4 p=vec4(b,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader: `uniform vec3 tone;varying vec2 v;varying vec3 vC;varying float vA,vUp,vS;
float h2(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float vn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){float r=length(v),n=vn(v*1.7+vS*3.1)*.65+vn(v*4.1+vS*5.7)*.35,a=smoothstep(1.,.15,r+(n-.5)*.75)*smoothstep(1.,.75,r);
 gl_FragColor=vec4(tone*(.95+.35*n)+vC*1.1,a*vA*.8*smoothstep(-.02,.30,vUp));}`,
    });
    bendOwn(m);
    this.steam = new THREE.Mesh(g, m);
    this.steam.frustumCulled = false;
    this.steam.renderOrder = 4;
    this.group.add(this.steam);
    // ----- Leaves: one instance each, standing where the leaf will lie -----
    const P = [
        [0, 0, -0.5],
        [0.25, 0.07, -0.12],
        [0.17, 0.05, 0.24],
        [0, 0, 0.36],
        [-0.17, 0.05, 0.24],
        [-0.25, 0.07, -0.12],
      ],
      tri = [
        [0, 3, 1],
        [1, 3, 2],
        [0, 5, 3],
        [5, 4, 3],
      ],
      lg = new THREE.BufferGeometry();
    lg.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        tri.flat().flatMap((i) => P[i]),
        3,
      ),
    );
    lg.computeVertexNormals();
    const from = (this.from = new THREE.InstancedBufferAttribute(new Float32Array(LEAVES * 4), 4));
    lg.setAttribute('from', from);
    const lm = new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide, envMapIntensity: 0.5 });
    this.gust = { value: 0 };
    lm.onBeforeCompile = (s) => {
      s.uniforms.uT = U.time;
      s.uniforms.uG = this.gust;
      s.vertexShader =
        'attribute vec4 from;uniform float uT,uG;\n' +
        s.vertexShader
          .replace(
            '#include <beginnormal_vertex>',
            `
 // from: where in the crown it began, seen from where it lies, and its number. Most lie still; some are on their way.
 float id=from.w,faller=step(.72,fract(id*13.7)),cyc=fract(uT/(17.+9.*fract(id*5.3))+id*7.),air_=faller*(1.-smoothstep(.0,.42,cyc)),t_=1.-air_,rock=sin(uT*(1.7+id)+id*40.);
 float lift=(1.-faller)*max(0.,sin(uT*.9+instanceMatrix[3].x*.35+instanceMatrix[3].z*.21)-.72+uG*.5)*step(.6,fract(id*31.));
 float yaw=id*50.+air_*uT*(1.5+id)+lift*3.,tip=air_*(1.1*rock)+lift*2.2+.12*sin(id*90.),bank=air_*(.7*sin(uT*1.3+id*20.))+.14*sin(id*70.);
 mat3 spin=mat3(cos(yaw),0.,-sin(yaw),0.,1.,0.,sin(yaw),0.,cos(yaw))*mat3(1.,0.,0.,0.,cos(tip),sin(tip),0.,-sin(tip),cos(tip))*mat3(cos(bank),sin(bank),0.,-sin(bank),cos(bank),0.,0.,0.,1.);
 vec3 objectNormal=spin*normal;
 #ifdef USE_TANGENT
 vec3 objectTangent=vec3(tangent.xyz);
 #endif`,
          )
          .replace(
            '#include <begin_vertex>',
            `
 float grow=mix(1.,smoothstep(0.,.02,cyc)*smoothstep(1.,.96,cyc),faller)*(.115+.075*fract(id*17.))*smoothstep(${REACH.toFixed(1)},${(REACH * 0.75).toFixed(1)},distance(instanceMatrix[3].xyz,cameraPosition));
 vec3 transformed=spin*position*grow+vec3(from.x,0.,from.z)*air_+vec3(sin(uT*1.1+id*30.),0.,cos(uT*.9+id*17.))*air_*(1.-air_)*1.3;
 transformed.y+=from.y*air_*(1.+.05*rock)+lift*(.10+.25*uG);transformed.xz+=lift*vec2(.45,.2);`,
          );
    };
    lm.customProgramCacheKey = () => 'fallen';
    this.leaves = new THREE.InstancedMesh(lg, lm, LEAVES);
    this.leaves.count = 0;
    this.leaves.frustumCulled = false;
    this.leaves.receiveShadow = true;
    this.leaves.setColorAt(0, new THREE.Color());
    this.group.add(this.leaves);
  }
  // The leaves of one tree, worked out once: matrices, colours and where they fell from. floor(x, z, y): how high the ground is.
  tree(p, floor) {
    let q = p.shed;
    if (q) return q;
    const crown = p.entries.filter((e) => e.batch.mat === 'leaf'),
      L = [];
    if (crown.length && crown[0].batch.geometry !== 'pine') {
      const own = crown[0].color,
        full = own.r > own.g * 1.15,
        size = p.h / 3.2,
        base = p.y - p.h / 2,
        houses = p.ch.buildings,
        lawns = Grass.lawns(p.ch),
        C = new THREE.Color();
      for (const [x, z, k, tone] of shed(p.x, p.z, size, full ? 'full' : 'few')) {
        if (houses.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.25 && Math.abs(z - b.z) < b.d / 2 + 0.25)) continue;
        let y = floor(x, z, base + 0.2);
        for (const l of lawns)
          if (x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && l.y > y - 0.1 && l.y < y + 0.5) {
            y = l.y + 0.035 + 0.02 * tone;
            break;
          } // on top of the blades
        if (Math.abs(y - base) > 0.7) continue;
        C.copy(crown[Math.floor(k * crown.length)].color);
        if (!full) C.lerp(AUTUMN, 0.35 + 0.6 * tone);
        C.lerp(DRYLEAF, 0.45 * k * k).multiplyScalar(0.7 + 0.5 * tone);
        const s = mix(x, z);
        L.push({
          x,
          y: y + 0.012 + 0.014 * tone,
          z,
          c: C.clone(),
          from: [
            (p.x - x) * 0.35 + (s - 0.5) * 2 * size - 0.9,
            (2.5 + 1.5 * k) * size,
            (p.z - z) * 0.35 + (tone - 0.5) * 2 * size - 0.4,
            (k + tone * 0.37) % 1,
          ],
        });
      }
    }
    return (p.shed = L);
  }
  // eye: the camera; share: 0 to 1, how much this machine draws; show: whether there is a street to see; shaken: hour, wetness and storm (0 to 1).
  update(dt, { chunks, eye, share, show, hour, wet, storm, floor, season = { fall: 0, bare: 0 }, buried = 0 }) {
    this.group.visible = show;
    if (!show) return;
    this.t += dt;
    const gust = 0.25 + 0.25 * Math.sin(this.t * 0.37) * Math.sin(this.t * 0.91 + 2) + storm * 0.8;
    this.wind += (gust - this.wind) * Math.min(1, dt);
    this.gust.value = this.wind;
    const u = this.steam.material.uniforms;
    u.time.value = this.t % 3600;
    u.gust.value = this.wind;
    this.steam.geometry.instanceCount = share > 0.5 ? VENTS * PUFFS : (VENTS * PUFFS) / 2;
    const near = [...chunks.values()].filter((c) => c.detail && c.parts),
      d = (q) => Math.hypot(q.x - eye.x, q.z - eye.z),
      P = pressure(hour, wet);
    const V = near
      .flatMap((c) => c.vents || [])
      .filter((q) => d(q) < FAR)
      .sort((a, b) => d(a) - d(b));
    this.vents.forEach((v, i) => {
      const q = V[i];
      q ? v.set(q.x, q.y, q.z, P * (0.6 + 0.4 * mix(q.z, q.x)) * (share > 0.5 ? 1 : 1.5)) : (v.w = 0);
    });
    // Leaves: again when the player has moved on or a tree is gone. New trees are worked out one per frame.
    const T = near
        .flatMap((c) => (c.trees ||= c.parts.filter((p) => p.name === 'Tree')))
        .filter((p) => p.alive && d(p) < REACH + 4)
        .sort((a, b) => d(a) - d(b))
        .slice(0, TREES),
      fresh = T.find((p) => !p.shed);
    if (fresh) this.tree(fresh, floor);
    const ready = T.filter((p) => p.shed),
      many =
        share *
        (buried > 0.12
          ? 0
          : Math.round(
              (season.fall >= 1 && season.bare >= 1
                ? 0.12
                : 0.55 + 0.45 * Math.min(1, season.fall * 2) - 0.3 * season.bare) * 10,
            ) / 10),
      turned = season.fall > 0.4,
      key =
        many +
        ':' +
        turned +
        ready
          .map((p) => p.id)
          .sort()
          .join();
    if (key === this.key) return;
    this.key = key;
    const M = new THREE.Matrix4(),
      mesh = this.leaves;
    let i = 0;
    for (const p of ready)
      for (const l of p.shed) {
        if (i >= LEAVES) break;
        if (l.from[3] > many) continue;
        mesh.setMatrixAt(i, M.makeTranslation(l.x, l.y, l.z));
        mesh.setColorAt(i, turned ? this.tint.copy(l.c).lerp(TURNED[Math.floor(l.from[3] * 971) % 4], 0.6) : l.c);
        this.from.array.set(l.from, i * 4);
        i++;
      }
    mesh.count = i;
    mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = this.from.needsUpdate = true;
  }
}
