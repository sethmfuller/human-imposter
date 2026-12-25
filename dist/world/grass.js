// Blades of grass on the lawns near the player. They are only drawn: walking and driving go through them.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';

export const CELL = 2,
  REACH = 20;
// Which squares of CELL metres near (x, z) touch a lawn. lawns: [{x0,z0,x1,z1,y,c}]. A square on two lawns appears once for each.
export function patches(lawns, x, z, reach = REACH) {
  const out = [];
  for (const l of lawns) {
    const a = Math.max(Math.floor(l.x0 / CELL), Math.floor((x - reach) / CELL)),
      b = Math.min(Math.ceil(l.x1 / CELL), Math.ceil((x + reach) / CELL)),
      c = Math.max(Math.floor(l.z0 / CELL), Math.floor((z - reach) / CELL)),
      d = Math.min(Math.ceil(l.z1 / CELL), Math.ceil((z + reach) / CELL));
    for (let i = a; i < b; i++)
      for (let j = c; j < d; j++) {
        const u = (i + 0.5) * CELL - x,
          v = (j + 0.5) * CELL - z;
        if (u * u + v * v < (reach + CELL) ** 2) out.push({ x: i * CELL, z: j * CELL, l });
      }
  }
  return out;
}
// What is left of a rectangle when another is cut out of it.
export function minus(r, h) {
  if (h.x0 >= r.x1 || h.x1 <= r.x0 || h.z0 >= r.z1 || h.z1 <= r.z0) return [r];
  const out = [],
    a = Math.max(r.z0, h.z0),
    b = Math.min(r.z1, h.z1);
  if (h.z0 > r.z0) out.push({ ...r, z1: h.z0 });
  if (h.z1 < r.z1) out.push({ ...r, z0: h.z1 });
  if (h.x0 > r.x0) out.push({ ...r, x1: h.x0, z0: a, z1: b });
  if (h.x1 < r.x1) out.push({ ...r, x0: h.x1, z0: a, z1: b });
  return out;
}
// One square full of blades, each a narrow strip that ends in a point. root: where it stands; uv.y: how far up.
function tuft(n) {
  let s = 7;
  const r = () => {
      s = (s * 16807) % 2147483647;
      return s / 2147483647;
    },
    pos = [],
    root = [],
    up = [],
    tone = [];
  for (let i = 0; i < n; i++) {
    const x = r() * CELL,
      z = r() * CELL,
      a = r() * 6.283,
      h = 0.035 + 0.05 * r() * r() + 0.025 * r(),
      w = 0.0022 + r() * 0.0026,
      lean = 0.25 + r() * 0.6,
      b = r() * 6.283,
      t = r(),
      ca = Math.cos(a) * w,
      sa = Math.sin(a) * w,
      at = (k, side) => {
        const q = lean * h * k * k;
        pos.push(x + Math.cos(b) * q + ca * side, h * k, z + Math.sin(b) * q + sa * side);
        root.push(x, z);
        up.push(k);
        tone.push(t);
      };
    at(0, -1);
    at(0, 1);
    at(0.55, -0.8);
    at(0.55, -0.8);
    at(0, 1);
    at(0.55, 0.8);
    at(0.55, -0.8);
    at(0.55, 0.8);
    at(1, 0);
  }
  const g = new THREE.BufferGeometry(),
    A = (k, v, q) => g.setAttribute(k, new THREE.Float32BufferAttribute(v, q));
  A('position', pos, 3);
  A('root', root, 2);
  A('up', up, 1);
  A('tone', tone, 1);
  A(
    'normal',
    pos.map((_, i) => (i % 3 === 1 ? 1 : 0)),
    3,
  );
  return g;
}
const MAX = 360,
  BLADES = 2000,
  NEAR = 7,
  THIN = 0.32; // squares drawn at once, blades in each; beyond NEAR metres only this share of them
export class Grass {
  constructor(scene) {
    const all = tuft(BLADES);
    const m = (this.m = new THREE.MeshStandardMaterial({
      roughness: 0.8,
      side: THREE.DoubleSide,
      envMapIntensity: 0.6,
      defines: { STANDARD: '', NOSNOW: '' },
    }));
    m.onBeforeCompile = (s) => {
      s.uniforms.uT = U.time;
      s.uniforms.uDay = U.day;
      s.vertexShader =
        'attribute vec2 root;attribute float up;attribute float tone;attribute vec4 lawn;uniform float uT;varying vec2 vB;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
 { vec2 w=root+instanceMatrix[3].xz;float in_=step(lawn.x,w.x)*step(lawn.y,w.y)*step(w.x,lawn.z)*step(w.y,lawn.w),d=distance(w,cameraPosition.xz),k=in_*smoothstep(${REACH.toFixed(1)},${(REACH * 0.55).toFixed(1)},d)*step(fract(tone*7.3),1.25-d/${REACH.toFixed(1)});
   transformed.xz=root+(transformed.xz-root)*(k>0.?1.+d*.22:0.);transformed.y*=k*(1.-.78*snowK[0].x);
   float g=sin(uT*1.6+w.x*.55+w.y*.35)*.5+sin(uT*3.1+w.x*1.7+tone*6.)*.25;transformed.xz+=vec2(g,g*.6)*.028*up*up*k;vB=vec2(up,tone); }`,
        );
      s.fragmentShader =
        'varying vec2 vB;uniform float uDay;\n' +
        s.fragmentShader
          .replace(
            '#include <color_fragment>',
            `#include <color_fragment>
  diffuseColor.rgb*=mix(.42,1.25,vB.x)*mix(vec3(.82,.90,.70),vec3(1.22,1.12,.80),vB.y);if(vB.y>.96)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.36,.17),.65);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.45,1.02,.55),snowK[2].x*(.25+.6*vB.y));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.85,.92),snowK[0].x*(.55+.4*vB.x));`,
          )
          .replace('float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;', 'float faceDirection = 1.0;');
    };
    m.customProgramCacheKey = () => 'blades';
    // Two meshes of the same blades: all of them close by, a few further away.
    this.mesh = new THREE.Group();
    scene.add(this.mesh);
    this.key = '';
    this.parts = [1, THIN].map((share) => {
      const g = new THREE.BufferGeometry();
      for (const k in all.attributes) g.setAttribute(k, all.attributes[k]);
      const box = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
      g.setAttribute('lawn', box);
      const mesh = new THREE.InstancedMesh(g, m, MAX);
      mesh.count = 0;
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.setColorAt(0, new THREE.Color());
      this.mesh.add(mesh);
      return { share, g, box, mesh };
    });
  }
  // Lawns are the flat boxes of grass in the detailed blocks, and what shows of the ground between them and the paving.
  static lawns(ch) {
    if (ch.lawns) return ch.lawns;
    const L = [],
      ground = [],
      cover = [];
    for (const b of ch.batches.values())
      if (['box', 'tile', 'cyl'].includes(b.geometry))
        for (const e of b.entries) {
          const m = e.matrix.elements,
            flat = b.geometry === 'tile';
          if (Math.abs(m[2]) > 0.01 || Math.abs(m[1]) > 0.01) continue;
          const l = {
            x0: m[12] - m[0] / 2,
            x1: m[12] + m[0] / 2,
            z0: m[14] - m[10] / 2,
            z1: m[14] + m[10] / 2,
            y: m[13] + (flat ? 0 : m[5] / 2),
            c: e.color,
            e,
          };
          if (b.mat !== 'grass') {
            if (b.geometry !== 'cyl' && l.y < 0.6) cover.push(l);
          } else if (flat) ground.push(l);
          else {
            L.push(l);
            cover.push(l);
          }
        }
    for (const p of ch.paths || []) cover.push({ ...p, y: 1 }); // winding paths, whose pieces lie at an angle
    for (const g of ground) {
      let R = [g];
      for (const c of cover) if (c.y > g.y && R.length < 400) R = R.flatMap((r) => minus(r, c));
      L.push(...R.filter((r) => r.x1 - r.x0 > 0.25 && r.z1 - r.z0 > 0.25));
    }
    return (ch.lawns = L);
  }
  // dense: 0 to 1, how many of the blades are drawn. (x, z) and yaw: the camera; squares behind it are left out.
  update(chunks, x, z, yaw, dense = 1) {
    this.mesh.visible = dense > 0;
    if (!dense) return;
    const turn = Math.round((yaw / Math.PI) * 8),
      near = [...chunks.values()].filter((c) => c.detail && c.batches),
      key = dense + ':' + turn + ':' + Math.floor(x) + ',' + Math.floor(z) + ':' + near.map((c) => c.key).join(' ');
    if (key === this.key) return;
    this.key = key;
    const M = new THREE.Matrix4(),
      a = (turn * Math.PI) / 8,
      L = near.flatMap((c) => Grass.lawns(c)).filter((l) => !l.e.p || l.e.p.alive),
      P = patches(L, x, z, dense < 1 ? REACH * 0.75 : REACH)
        .map((p) => {
          const u = p.x + CELL / 2 - x,
            v = p.z + CELL / 2 - z,
            d = Math.hypot(u, v);
          return { p, d, front: -u * Math.sin(a) - v * Math.cos(a) };
        })
        .filter((q) => q.d < 4 || q.front > q.d * 0.45)
        .sort((a, b) => a.d - b.d);
    this.parts.forEach(({ share, g, box, mesh }, k) => {
      g.setDrawRange(0, Math.floor(BLADES * dense * share) * 9);
      const mine = P.filter((q) => q.d < NEAR === !k).slice(0, MAX);
      mine.forEach(({ p }, i) => {
        mesh.setMatrixAt(i, M.makeTranslation(p.x, p.l.y - 0.004, p.z));
        mesh.setColorAt(i, p.l.c);
        box.array.set([p.l.x0 + 0.03, p.l.z0 + 0.03, p.l.x1 - 0.03, p.l.z1 - 0.03], i * 4);
      });
      mesh.count = mine.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor.needsUpdate = true;
      box.needsUpdate = true;
    });
  }
}
