// Everybody who is too far away for a body of their own (resident.js), and the thousands in the stands.
// They are the same modelled residents, in lighter meshes, all of one design drawn at once. The bones of everybody are rows of numbers in a picture (`poses`),
// and what they look like is another one (`looks`); the shader reads both. If the files are missing, Life draws its simple bodies instead.
// level() and seatPose() are pure. Throng: people. Stands: spectators, who share a handful of poses.
import * as THREE from '../vendor/three/three.module.min.js';
import { Resident, DESIGNS, surface } from './resident.js';
import { kitOf } from './wardrobe.js';
import { pose, J, N } from './poses.js';

export const ROWS = 160; // how many of one design at once; a third design of Life.max would do
const WIDE = 8,
  ACROSS = 16; // numbers for one look, and looks side by side in the picture
// Which mesh somebody gets at d metres: 0 as in resident.js from far away, 1 and 2 lighter still.
export const level = (d) => (d < 34 ? 0 : d < 64 ? 1 : 2);
// Only every few pictures does somebody far away move their limbs. Where they are is always exact.
export const rest = (d) => (d < 36 ? 1 : d < 60 ? 2 : 3);

// ---------- Drawn from pictures ----------
export const NAMES = {
  float: ['uTalk', 'uKit', 'uPrint', 'uLid', 'uTint', 'uPupil', 'uAge'],
  vec2: ['uLap', 'uGaze'],
  vec3: ['uLids', 'uSkin', 'uShirt', 'uShorts', 'uBall', 'uEye', 'uExtra'],
  vec4: ['uFace', 'uBuild'],
};
// What is a uniform for one resident is a plain variable here, filled at the start of the shader.
const loosen = (s) =>
  s.replace(/uniform (float|vec[234]) ([\w,]+);/g, (all, t, l) => {
    const L = l.split(','),
      mine = L.filter((n) => NAMES[t]?.includes(n)),
      rest = L.filter((n) => !mine.includes(n));
    return (rest.length ? `uniform ${t} ${rest.join(',')};` : '') + (mine.length ? `${t} ${mine.join(',')};` : '');
  });
const LOOK = `uniform highp sampler2D tLooks;
vec4 look(float row,int i){int r=int(row+.5);return texelFetch(tLooks,ivec2((r%${ACROSS})*${WIDE}+i,r/${ACROSS}),0);}
`;
// hR, hW: rows of poses to mix, and how much of each. Residents have one, spectators up to three.
const bones = (count, rows) => `
attribute vec4 skinIndex;attribute vec4 skinWeight;attribute vec2 aWho;uniform highp sampler2D tPoses;${LOOK}
flat varying float vWho;vec4 h0,h1,h2;float hR[${rows}],hW[${rows}];
void gather(){h0=h1=h2=vec4(0.);
 for(int k=0;k<4;k++){float w=skinWeight[k];if(w<.004)continue;int x=int(skinIndex[k]+.5)*3;
  for(int j=0;j<${rows};j++){float v=w*hW[j];if(v<=0.)continue;int y=int(hR[j]+.5);h0+=v*texelFetch(tPoses,ivec2(x,y),0);h1+=v*texelFetch(tPoses,ivec2(x+1,y),0);h2+=v*texelFetch(tPoses,ivec2(x+2,y),0);}}
 float s=dot(skinWeight,step(vec4(.004),skinWeight));h0/=s;h1/=s;h2/=s;}
`;
const VERTEX = (count) => `
 vWho=aWho.x;gather();
 uTalk=0.;uFace=vec4(0.);uKit=look(vWho,1).w;uBuild=look(vWho,6);uLap=texelFetch(tPoses,ivec2(${count * 3},int(hR[0]+.5)),0).xy;`;
const FRAGMENT = `
 { vec4 a=look(vWho,0),b=look(vWho,1),c=look(vWho,2),d=look(vWho,3),e=look(vWho,4),f=look(vWho,5);
 uSkin=a.rgb;uTint=a.w;uShirt=b.rgb;uKit=b.w;uShorts=c.rgb;uPrint=c.w;uBall=d.rgb;uAge=d.w;uEye=e.rgb;uLid=e.w;uExtra=f.rgb;uTalk=0.;uPupil=1.;uGaze=vec2(0.);uLids=vec3(0.);uFace=vec4(0.); }`;
const MOVE = '{ vec4 hp=vec4(transformed,1.);transformed=vec3(dot(h0,hp),dot(h1,hp),dot(h2,hp)); }',
  TURN = '{ vec3 hn=objectNormal;objectNormal=vec3(dot(h0.xyz,hn),dot(h1.xyz,hn),dot(h2.xyz,hn)); }';
const start = (s, code) => {
  const a = 'void main() {';
  if (!s.includes(a)) throw Error('Shader changed: main');
  return s.replace(a, a + code);
};
// who: GLSL that fills hR and hW. extra: what it needs.
function dress(model, { looks, poses, rows = 1, who = 'hR[0]=aWho.y;hW[0]=1.;', extra = '', u = {}, key = 'throng' }) {
  const T = model.table,
    n = model.names.length,
    mine = { tLooks: { value: looks }, tPoses: { value: poses }, ...u },
    m = surface(T, null, {}, model.photo),
    sew = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    sew(s, r);
    Object.assign(s.uniforms, mine);
    // Designs without clothes of their own do not know every name.
    const own = /uKit/.test(s.vertexShader) ? '' : 'float uKit;',
      own2 = /uniform float uKit/.test(s.fragmentShader) ? '' : 'float uKit,uPrint;vec3 uExtra;';
    s.vertexShader =
      bones(n, rows) +
      extra +
      own +
      start(loosen(s.vertexShader), '\n ' + who + VERTEX(n))
        .replace('#include <skinnormal_vertex>', TURN)
        .replace('#include <skinning_vertex>', MOVE);
    s.fragmentShader = 'flat varying float vWho;' + LOOK + own2 + start(loosen(s.fragmentShader), FRAGMENT);
  };
  m.customProgramCacheKey = () => key + '-' + T.file;
  const shade = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
  shade.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, mine);
    s.vertexShader =
      bones(n, rows) +
      extra +
      start(s.vertexShader, '\n ' + who + 'vWho=aWho.x;gather();').replace('#include <skinning_vertex>', MOVE);
  };
  shade.customProgramCacheKey = () => key + '-shade-' + T.file;
  return { m, shade };
}
const picture = (w, h) => {
  const t = new THREE.DataTexture(new Float32Array(w * h * 4), w, h, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
};
const looksFor = (n) => picture(WIDE * ACROSS, Math.ceil(n / ACROSS));
function instanced(g, { m, shade }, n) {
  const q = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'skinIndex', 'skinWeight']) q.setAttribute(k, g.attributes[k]);
  q.setIndex(g.index);
  const who = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
  who.setUsage(THREE.DynamicDrawUsage);
  q.setAttribute('aWho', who);
  const o = new THREE.InstancedMesh(q, m, n);
  o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  o.customDepthMaterial = shade;
  o.frustumCulled = false;
  o.receiveShadow = true;
  o.count = 0;
  o.visible = false;
  return o;
}
// What somebody looks like, as in Resident.wear().
function write(a, row, p) {
  const o = (Math.floor(row / ACROSS) * ACROSS * WIDE + (row % ACROSS) * WIDE) * 4,
    put = (i, c, w) => {
      a[o + i * 4] = c.r;
      a[o + i * 4 + 1] = c.g;
      a[o + i * 4 + 2] = c.b;
      a[o + i * 4 + 3] = w;
    },
    b = p.original ? null : p.build,
    kit = p.original ? '' : p.kit || '';
  put(0, p.skin, p.original ? 0 : 1);
  put(1, p.top, kitOf(kit));
  put(2, p.bottom, p.original || kit ? 0 : p.print || 0);
  put(3, p.hair, b?.age || 0);
  put(4, p.eye, p.act === 'sleep' || p.act === 'down' ? 1 : 0);
  put(5, p.wrap || p.over || p.hair, 0);
  a[o + 24] = b?.belly || 0;
  a[o + 25] = b?.chest || 0;
  a[o + 26] = b?.hips || 0;
  a[o + 27] = b?.limbs || 0;
}
// The bones of one design, borrowed by one person after another. It is never in the scene; its pose goes into the picture.
class Mannequin extends Resident {
  constructor(model) {
    super(new THREE.Group(), model);
    this.fore = 0;
  }
  flesh() {}
  wear() {}
  whip() {}
  begin(p) {
    super.begin(p);
    const a = p.original ? 0.5 : (p.seed * 7.13) % 1,
      b = p.original ? 0.5 : (p.seed * 3.77) % 1;
    this.B.head.o.scale.setScalar(p.kid ? 1.22 : 0.9 + a * 0.22);
    for (const s of ['_l', '_r']) this.B['antenna' + s].o.scale.setScalar(0.75 + b * 0.5);
    this.wide = 1 + (p.wide - 1) * 0.6;
  }
  trunk(root, T, H) {
    if (!this.skip) super.trunk(root, T, H);
  }
  limbs(k, A, F, Q, h, n, foot, bent) {
    if (this.skip) (k > 0 ? this.G.L : this.G.R).copy(Q);
    else super.limbs(k, A, F, Q, h, n, foot, bent);
  }
  finish(p, t, o) {
    if (this.skip) return;
    this.grip = Number(o.grip || 0);
    super.finish(p, t, o);
    this.save(p);
  }
  // Rows of three: what the shader multiplies a point of the standing figure with, seen from where the person is.
  save(p) {
    const a = this.out,
      W = this.across;
    let o = this.row * W * 4;
    for (const b of this.bones) {
      const e = b.o.matrixWorld.elements,
        { x, y, z } = b.pos;
      for (let r = 0; r < 3; r++) {
        a[o++] = e[r];
        a[o++] = e[4 + r];
        a[o++] = e[8 + r];
        a[o++] =
          e[12 + r] - (e[r] * x + e[4 + r] * y + e[8 + r] * z) - (r === 0 ? p.x : r === 1 ? p.y : p.z - this.fore);
      }
    }
    a[o] = this.u.uLap.value.x;
    a[o + 1] = this.u.uLap.value.y;
  }
}

// ---------- People ----------
class Design {
  constructor(scene, model) {
    const n = model.names.length;
    this.model = model;
    this.poses = picture(n * 3 + 1, ROWS);
    this.looks = looksFor(ROWS);
    const M = dress(model, this);
    this.meshes = [model.levels[2], ...model.light].map((g) => instanced(g, M, ROWS));
    this.group = new THREE.Group();
    this.group.add(...this.meshes);
    scene.add(this.group);
    const d = (this.body = new Mannequin(model));
    d.out = this.poses.image.data;
    d.across = n * 3 + 1;
    this.rows = new Map();
    this.free = Array.from({ length: ROWS }, (_, i) => ROWS - 1 - i);
  }
}
export class Throng {
  constructor(scene) {
    this.scene = scene;
    this.designs = [];
    this.frame = 0;
    this.casts = false;
  }
  // The light meshes of a design that has been loaded. Only those who walk like everybody else have them.
  async add(i, model, prepare) {
    if (![0, 1, 2].includes(i)) return;
    await model.lighten();
    const d = new Design(this.scene, model);
    if (prepare) {
      for (const m of d.meshes) m.visible = true;
      await prepare(d.group);
      for (const m of d.meshes) m.visible = false;
    }
    this.designs[i] = d;
  }
  stands(E, g, list) {
    return new Stands(E, g, list);
  }
  begin() {
    this.frame++;
    for (const d of this.designs) if (d) for (const m of d.meshes) m.count = 0;
  }
  // Bones for somebody without a body of their own, or null. Life.body() bends them and finish() keeps the pose.
  of(p, d) {
    const D = p.plain && !p.six && !p.wraith && !p.soldier && !p.mayor && !p.you ? this.designs[p.look] : null;
    if (!D) return null;
    let r = D.rows.get(p);
    const fresh = !r;
    if (fresh) {
      if (!D.free.length) return null;
      D.rows.set(p, (r = { row: D.free.pop() }));
    }
    // Drawn twice in one picture (a film, for example): once is enough.
    if (r.frame !== this.frame) {
      r.frame = this.frame;
      const m = D.meshes[level(d)],
        n = m.count++,
        a = m.instanceMatrix.array,
        o = n * 16;
      a.fill(0, o, o + 16);
      a[o] = a[o + 5] = a[o + 10] = a[o + 15] = 1;
      a[o + 12] = p.x;
      a[o + 13] = p.y;
      a[o + 14] = p.z;
      m.geometry.attributes.aWho.array.set([r.row, r.row], n * 2);
      write(D.looks.image.data, r.row, p);
    }
    D.body.row = r.row;
    D.body.skip = !fresh && r.act === p.act && p.state !== 'down' && (this.frame + r.row) % rest(d) !== 0;
    r.act = p.act;
    return D.body;
  }
  end() {
    for (const D of this.designs)
      if (D) {
        let n = 0;
        for (const [p, r] of D.rows)
          if (r.frame !== this.frame) {
            D.rows.delete(p);
            D.free.push(r.row);
          }
        for (const m of D.meshes) {
          n += m.count;
          m.visible = m.count > 0;
          m.castShadow = this.casts;
          if (m.count) {
            m.instanceMatrix.needsUpdate = m.geometry.attributes.aWho.needsUpdate = true;
          }
        }
        if (n) D.poses.needsUpdate = D.looks.needsUpdate = true;
      }
  }
}

// ---------- In the stands ----------
// What a spectator does: 0 watches, 1 and 2 clap (hands apart, together), 3 and 4 stand and cheer. Gives the joints.
export function seatPose(i) {
  const o = new Float32Array(N);
  if (i < 3) {
    pose(o, 'watch', 0, 0);
    if (i) {
      const c = new Float32Array(N);
      pose(c, 'clap', i === 1 ? Math.PI / 16 : 0, 0);
      for (const k of ['LP', 'LR', 'LE', 'LY', 'RP', 'RR', 'RE', 'RY']) if (k in J) o[J[k]] = c[J[k]];
    }
  } else pose(o, 'cheer', i === 3 ? -Math.PI / 16 : Math.PI / 16, 0);
  return o;
}
const POSES = 5,
  NEAR = 34;
export class Stands {
  // list: {m: matrix of 16 numbers, me: 0 to 1, home, female, …colours as a person has them}
  constructor(E, scene, list) {
    this.E = E;
    this.list = list;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.u = { uT: { value: 0 }, uJoy: { value: new THREE.Vector2() }, uClap: { value: 0 } };
    this.sets = [];
    for (const look of [0, 1]) {
      const mine = list.map((s, i) => i).filter((i) => list[i].look === look),
        D = E.life.throng.designs[look],
        n = D.model.names.length,
        poses = picture(n * 3 + 1, POSES),
        looks = looksFor(mine.length),
        body = new Mannequin(D.model);
      body.out = poses.image.data;
      body.across = n * 3 + 1;
      for (let i = 0; i < POSES; i++) {
        body.row = i;
        body.fore = i < 3 ? 0.08 : 0.3;
        const p = {
          x: 0,
          y: 0,
          z: 0,
          yaw: 0,
          scale: 1,
          wide: 1,
          seed: 50,
          plain: true,
          look,
          female: !!look,
          kid: false,
          state: 'act',
          act: i < 3 ? 'watch' : 'cheer',
          spot: { h: 0.46 },
          talk: 0,
          build: null,
          style: null,
        };
        E.life.model(p, seatPose(i), body);
      }
      mine.forEach((i, k) => write(looks.image.data, k, list[i]));
      const M = dress(D.model, {
        looks,
        poses,
        rows: 3,
        key: 'stands',
        u: this.u,
        extra: 'uniform float uT,uClap;uniform vec2 uJoy;\n',
        who: `
 float me=fract(aWho.y),joy=mix(uJoy.y,uJoy.x,step(1.5,aWho.y)),up=smoothstep(me*.5,me*.5+.35,joy),beat=uT*(6.+me*2.)+me*40.,k=.5+.5*sin(beat*1.6),c=uClap*step(me,.85);
 hR[0]=c>.5?1.:0.;hR[1]=c>.5?2.:3.;hR[2]=4.;if(up<=0.){hW[0]=c>.5?k:1.;hW[1]=c>.5?1.-k:0.;hW[2]=0.;}else{hR[0]=0.;hR[1]=3.;hW[0]=1.-up;hW[1]=up*k;hW[2]=up*(1.-k);}
 float hop=up*abs(sin(beat*.62))*.16,lean=sin(uT*(.6+me)+me*30.)*.012;`,
      });
      // They sway a little, and hop when their side has scored.
      const sew = M.m.onBeforeCompile;
      M.m.onBeforeCompile = (s, r) => {
        sew(s, r);
        s.vertexShader = s.vertexShader.replace(
          MOVE,
          MOVE + 'transformed.y+=hop;transformed.x+=lean*step(.6,transformed.y);',
        );
      };
      const meshes = D.model.light.map((g) => instanced(g, M, mine.length));
      this.group.add(...meshes);
      this.sets.push({ mine, meshes });
    }
    this.at = null;
  }
  // Who is close enough for the better mesh changes as the player walks.
  sort(x, z) {
    this.at = [x, z];
    for (const { mine, meshes } of this.sets) {
      for (const m of meshes) m.count = 0;
      mine.forEach((i, k) => {
        const s = this.list[i];
        if (s.off) return;
        const m = meshes[Math.hypot(s.m[12] - x, s.m[14] - z) < NEAR ? 0 : 1],
          n = m.count++;
        m.instanceMatrix.array.set(s.m, n * 16);
        const w = m.geometry.attributes.aWho.array;
        w[n * 2] = k;
        w[n * 2 + 1] = s.me * 0.999 + (s.home ? 2 : 0);
      });
      for (const m of meshes) {
        m.visible = m.count > 0;
        m.instanceMatrix.needsUpdate = m.geometry.attributes.aWho.needsUpdate = true;
      }
    }
  }
  show(i, on) {
    this.list[i].off = !on;
    this.at = null;
  }
  update(x, z) {
    if (!this.at || Math.hypot(x - this.at[0], z - this.at[1]) > 3) this.sort(x, z);
  }
}
