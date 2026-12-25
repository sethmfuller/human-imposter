// Photographed surfaces, loaded before the city is built. Made by tools/pack_surfaces.py, which also lists where each comes from.
// Every surface has three pictures: colour (-c), normals (-n), and cavities, roughness (-r: red and green).
// Colours are evened out to the averages the painted surfaces in gfx.js have, because the game tints them. A surface that fails to load stays painted.
import * as THREE from '../vendor/three/three.module.min.js';

// Metres that one picture covers.
export const SURFACES = {
  road: 4,
  pave: 3.4,
  concrete: 2.6,
  paint: 2.6,
  brick: 1.35,
  block: 2.4,
  grass: 3,
  wood: 1.2,
  planks: 2,
  roof: 2.6,
  marble: 2.4,
  corrugated: 1.8,
  gravel: 1.8,
  rock: 6,
  bark: 1.2,
  fabric: 0.6,
};
export const EXTRA = ['clouds', 'leaves'];
const DIR = 'assets/surfaces/',
  ART = 'assets/art/paintings.webp',
  WAIT = 25000;

// The files to fetch, for a list of what is there: [key, address].
export const files = (names, extra = EXTRA) => [
  ...names.flatMap((n) => ['c', 'n', 'r'].map((k) => [n + '-' + k, DIR + n + '-' + k + '.webp'])),
  ...extra.map((n) => [n, DIR + n + '.webp']),
];

// progress(share from 0 to 1). Resolves to {name: {map, normalMap, rough, tile}} and the extra pictures under their names.
export async function loadScans(renderer, progress = () => {}) {
  const list = [...files(Object.keys(SURFACES)), ['paintings', ART]],
    got = {};
  let done = 0;
  const aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const one = async ([key, url]) => {
    try {
      const i = new Image();
      i.src = url;
      await i.decode();
      const t = (got[key] = new THREE.Texture(i));
      t.needsUpdate = true;
      t.anisotropy = /-c$|paintings/.test(key) ? aniso : /-n$/.test(key) ? Math.min(4, aniso) : 1;
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (key === 'clouds') {
        t.generateMipmaps = false;
        t.minFilter = THREE.LinearFilter;
        t.wrapT = THREE.ClampToEdgeWrapping;
      }
      if (/-c$|^leaves$|^paintings$/.test(key)) t.colorSpace = THREE.SRGBColorSpace;
    } catch {}
    progress(++done / list.length);
  };
  await Promise.race([Promise.all(list.map(one)), new Promise((r) => setTimeout(r, WAIT))]);
  for (const t of Object.values(got)) renderer.initTexture(t); // now, not at the first look at them
  const out = {};
  for (const [n, tile] of Object.entries(SURFACES))
    if (got[n + '-c'] && got[n + '-n'] && got[n + '-r'])
      out[n] = { map: got[n + '-c'], normalMap: got[n + '-n'], rough: got[n + '-r'], tile };
  for (const n of [...EXTRA, 'paintings']) if (got[n]) out[n] = got[n];
  return out;
}
