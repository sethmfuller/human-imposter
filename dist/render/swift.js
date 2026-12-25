// Speed: what is left out of the shadow pass, and shaders and pictures made ready before they are first seen.
import * as THREE from '../vendor/three/three.module.min.js';

// A dot of the shadow map covers about six centimetres, and its edge is blurred over several. Rails, window frames, fruit and flat trim leave no shadow there that anybody could see.
export const THIN = 0.1,
  SMALL = 0.22;
// Close to the wall they sit on, or inside the outline of a bigger piece that casts the same shadow.
const FLAT = /^(m_(sill|band|casing|stone|key|fan|louver)|v_.*_(trim|glass|light))$/;
// size: the three measures of a piece in metres.
export function casts(geometry, [a, b, c]) {
  if (FLAT.test(geometry)) return false;
  const s = [a, b, c].sort((p, q) => p - q);
  return s[1] >= THIN && s[2] >= SMALL;
}

const S = new THREE.Vector3(),
  V = new THREE.Vector3();
const whole = (mesh) => {
  const f = mesh.userData;
  f.all = mesh.count;
  mesh.onBeforeShadow = () => {
    f.all = mesh.count;
    mesh.count = f.casters;
  };
  mesh.onAfterShadow = () => {
    mesh.count = f.all;
  };
};
// Puts the pieces of a batch that cast a shadow first. Returns how many do. Call it before the mesh is filled: it renumbers the entries.
export function sortCasters(batch, geometry) {
  if (!geometry.boundingBox) geometry.computeBoundingBox();
  geometry.boundingBox.getSize(S);
  const yes = [],
    no = [];
  for (const e of batch.entries) {
    const m = e.matrix,
      w = [0, 1, 2].map((i) => V.setFromMatrixColumn(m, i).length() * S.getComponent(i));
    (casts(batch.geometry, w) ? yes : no).push(e);
  }
  if (yes.length && no.length) {
    batch.entries = yes.concat(no);
    batch.entries.forEach((e, i) => (e.index = i));
  }
  return yes.length;
}
// Draws only the first `n` pieces into the shadow map.
export function limitShadow(mesh, n) {
  if (n === 0) mesh.castShadow = false;
  else if (n < mesh.count) {
    mesh.userData.casters = n;
    whole(mesh);
  }
}

// Waits until the programs of these materials are ready. Unlike compileAsync() it does not mind if one of them is thrown away meanwhile.
function compiled(renderer, materials) {
  const left = new Set(materials);
  return new Promise((done) => {
    const look = () => {
      for (const m of left) {
        const p = renderer.properties.get(m).currentProgram;
        if (!p || p.isReady()) left.delete(m);
      }
      if (left.size) setTimeout(look, 10);
      else done();
    };
    look();
  });
}
// Compiles what is under `root` for the lamps lit and unlit: switching them on changes every shader. The state it is in now comes last.
export function prepare(renderer, root, camera, scene, lamps) {
  const was = lamps[0].visible,
    set = (v) => lamps.forEach((l) => (l.visible = v)),
    jobs = [];
  for (const v of [!was, was]) {
    set(v);
    jobs.push(compiled(renderer, renderer.compile(root, camera, scene)));
  }
  return Promise.all(jobs);
}
// One tiny piece of every material that the city uses, so that those of streets not built yet are ready too.
export function samples(mats, geometry) {
  const g = new THREE.Group(),
    c = new THREE.Color(1, 1, 1),
    m = new THREE.Matrix4();
  for (const k in mats) {
    if (!mats[k]?.isMaterial) continue;
    const q = new THREE.InstancedMesh(geometry, mats[k], 1);
    q.setMatrixAt(0, m);
    q.setColorAt(0, c);
    q.castShadow = q.receiveShadow = true;
    g.add(q);
  }
  return g;
}

const breathe = () => new Promise((r) => setTimeout(r));
// Hands the pictures and points of what is under `root` to the graphics card, a little at a time. Otherwise that happens in the frame that first shows them.
export async function upload(renderer, root) {
  const maps = new Set(),
    shapes = new Set();
  root.traverse((o) => {
    if (!o.isMesh) return;
    shapes.add(o.geometry);
    for (const m of [o.material].flat())
      for (const t of Object.values(m)) if (t?.isTexture && t.image && !t.isRenderTargetTexture) maps.add(t);
  });
  for (const t of maps) {
    renderer.initTexture(t);
    await breathe();
  }
  const target = new THREE.WebGLRenderTarget(1, 1),
    plain = new THREE.MeshBasicMaterial(),
    scene = new THREE.Scene(),
    eye = new THREE.Camera();
  for (const g of shapes) {
    const q = new THREE.Mesh(g, plain),
      was = renderer.getRenderTarget();
    q.frustumCulled = false;
    scene.add(q);
    renderer.setRenderTarget(target);
    renderer.render(scene, eye);
    renderer.setRenderTarget(was);
    scene.remove(q);
    await breathe();
  }
  target.dispose();
  plain.dispose();
}

// What the shader of a material depends on besides the material: one that is ready for single things is not for instanced ones.
export const kindOf = (o) => {
  const a = o.geometry?.attributes || {};
  return (
    (o.isInstancedMesh ? 1 : 0) +
    (o.instanceColor ? 2 : 0) +
    (o.isSkinnedMesh ? 4 : 0) +
    (a.color?.itemSize === 4 ? 8 : 0) +
    (a.tangent ? 16 : 0) +
    (o.geometry?.morphAttributes?.position ? 32 : 0) +
    (o.isMesh ? 0 : o.isSprite ? 64 : o.isPoints ? 128 : 192)
  );
};
// Something new is left out of the picture until its shaders are ready, a few frames later. Drawing it at once would stop the game until they are.
const PATIENCE = 4000; // milliseconds after which it is drawn in any case
export class Gate {
  // dress(material): called before the shaders of a new material are made.
  constructor(renderer, lamps, dress = () => {}) {
    Object.assign(this, { renderer, lamps, dress, known: new WeakMap(), waiting: [], hidden: [] });
  }
  // Between enter() and leave(), what is not ready is invisible.
  enter(scene, camera, now = performance.now()) {
    this.waiting = this.waiting.filter((w) => {
      w.programs = w.programs.filter((p) => !p.isReady());
      w.done = !w.programs.length || now > w.until;
      return !w.done;
    });
    const fresh = [],
      late = [],
      batch = { done: false, programs: [], until: now + PATIENCE };
    scene.traverseVisible((o) => {
      if (!o.material || !(o.isMesh || o.isPoints || o.isLine || o.isSprite)) return;
      const kind = kindOf(o);
      let wait = false,
        add = false;
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
        let kinds = this.known.get(m);
        if (!kinds) this.known.set(m, (kinds = new Map()));
        let b = kinds.get(kind);
        if (!b) {
          kinds.set(kind, (b = batch));
          this.dress(m);
          add = true;
        }
        if (!b.done) wait = true;
      }
      if (add) fresh.push(o);
      if (wait) late.push(o);
    });
    if (fresh.length) {
      const each = (f) => fresh.forEach(f);
      prepare(this.renderer, { traverse: each, traverseVisible: each }, camera, scene, this.lamps);
      batch.programs = this.renderer.info.programs.filter((p) => !p.isReady());
      batch.done = !batch.programs.length;
      if (!batch.done) this.waiting.push(batch);
    }
    if (this.waiting.length)
      for (const o of late)
        if ([o.material].flat().some((m) => !this.known.get(m).get(kindOf(o)).done)) {
          o.visible = false;
          this.hidden.push(o);
        }
  }
  leave() {
    for (const o of this.hidden) o.visible = true;
    this.hidden.length = 0;
  }
}
