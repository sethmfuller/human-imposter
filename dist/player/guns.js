// The guns the player holds, one generated model taken apart: loading them, and where they shoot from. tools/pack_guns.py makes the files.
// Space: metres, the barrel towards -z, up is +y, the top of the grip at the origin, as in models.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { pistolGeometry, machineGunGeometry } from '../vehicles/models.js';

export const GUNS = ['revolver', 'rifle', 'sniper'];
// The end of each barrel, and where the left hand holds the fore-end, seen from where it holds the old machine gun's.
export const BARREL = { revolver: [0, 0.05, -0.281], rifle: [0, 0.042, -0.4], sniper: [0, 0.062, -0.868] },
  FORE = { rifle: [0, -0.033, 0.13], sniper: [0, -0.04, 0.04] };
const WAIT = 9000; // milliseconds after which the game starts without them

// For the hands: near[name] with the material skin. For the back and the stores: far[name], one colour per point, no picture.
export const guns = { near: {}, far: {}, skin: null };

// If the files are missing, the player holds the plain guns the game draws by itself.
function plain() {
  guns.skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.4 });
  for (const n of GUNS) {
    const g = (n === 'revolver' ? pistolGeometry : machineGunGeometry)().whole;
    guns.near[n] = guns.far[n] = g;
  }
}
// Flat faces and plain numbers, as the other geometry of the city has them.
function light(g) {
  const f = g.toNonIndexed(),
    c = f.attributes.color,
    n = c.count,
    rgb = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    rgb[i * 3] = c.getX(i);
    rgb[i * 3 + 1] = c.getY(i);
    rgb[i * 3 + 2] = c.getZ(i);
  }
  f.setAttribute('color', new THREE.BufferAttribute(rgb, 3));
  f.computeVertexNormals();
  return f;
}
export async function loadGuns() {
  try {
    const { GLTFLoader } = await import('../vendor/three/addons/loaders/GLTFLoader.js'),
      L = new GLTFLoader(),
      file = (n) => L.loadAsync(new URL('../assets/' + n + '.glb', import.meta.url).href),
      [near, far] = await Promise.race([
        Promise.all([file('guns'), file('guns-far')]),
        new Promise((_, no) => setTimeout(() => no(new Error('took too long')), WAIT)),
      ]);
    for (const n of GUNS) {
      const m = near.scene.getObjectByName(n);
      guns.near[n] = m.geometry;
      guns.skin = m.material;
      guns.far[n] = light(far.scene.getObjectByName(n).geometry);
    }
    guns.skin.map.anisotropy = 4;
  } catch (e) {
    console.warn('Guns unavailable', e);
    plain();
  }
  return guns;
}
