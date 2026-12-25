// Speed: what is left out of the shadow pass, and shaders made ready while the loading screen is up.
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
