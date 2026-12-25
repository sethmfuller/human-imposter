// Materials, shapes and what draws the picture. The photographs of surfaces are loaded here, before anything is built.
import * as THREE from '../vendor/three/three.module.min.js';
import { Atmosphere, Post, makeMaterials } from '../render/gfx.js';
import { bottleGeometry } from '../player/toss.js';
import { loadGuns } from '../player/guns.js';
import { loadScans } from '../render/scans.js';
import { coat, fit, lookInside } from '../vehicles/coach.js';
import { dented, measure } from '../vehicles/dents.js';
import { Probe } from '../render/probe.js';
import { masonry } from '../buildings/masonry.js';
import { upholstery } from '../buildings/upholstery.js';
import { museumGeometry } from '../buildings/museum.js';
import { clinicGeometry } from '../buildings/clinic.js';
import { hotelGeometry } from '../buildings/hotel.js';
import { Grass } from '../world/grass.js';
import {
  VEHICLES,
  bazookaGeometry,
  buildVehicle,
  foliage,
  pane,
  pineLayer,
  prism,
  rackBike,
} from '../vehicles/models.js';
import { seatGeometry } from '../sports/football.js';
import { $ } from './basics.js';
import { renderer, scene } from './stage.js';

// Seamless handcrafted material maps. The texture detail is generated entirely locally.
export function texture(size, draw, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  draw(ctx, size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  t.repeat.set(repeat, repeat);
  return t;
}
// The photographs of surfaces come first; the city is built with them. The guns on display load meanwhile.
const guns = loadGuns();
export const scans = await loadScans(renderer, (k) => ($('loadbar').style.transform = `scaleX(${k})`));
$('loadingText').textContent = 'Building the city they copied…';
export const mats = makeMaterials(renderer, scans);
mats.vtrim = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0.35 });
mats.cglass = new THREE.MeshStandardMaterial({
  color: 0x0c1114,
  roughness: 0.05,
  metalness: 0.2,
  envMapIntensity: 1.3,
});
mats.cglass.userData.probe = 0.9;
lookInside(mats.cglass);
dented(coat(mats.carPaint), 'paint');
dented(mats.vtrim, 'trim');
mats.vlight = mats.neon.clone();
mats.vlight.onBeforeCompile = mats.neon.onBeforeCompile;
mats.vlight.customProgramCacheKey = mats.neon.customProgramCacheKey;
mats.vlight.vertexColors = true;
mats.vlight.emissiveIntensity = 0.5;
dented(mats.vlight, 'light');
export const geo = {
  ring: new THREE.TorusGeometry(0.5, 0.045, 8, 28),
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 16),
  cone: new THREE.ConeGeometry(0.5, 1, 16),
  sphere: new THREE.IcosahedronGeometry(0.5, 1),
  ball: new THREE.SphereGeometry(0.5, 12, 8),
  trunk: new THREE.CylinderGeometry(0.34, 0.5, 1, 9),
  roof: new THREE.ConeGeometry(0.707, 1, 4).rotateY(Math.PI / 4),
  plane: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  tile: new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
  tile_near: new THREE.PlaneGeometry(1, 1, 36, 36).rotateX(-Math.PI / 2),
  tile_fine: new THREE.PlaneGeometry(1, 1, 80, 80).rotateX(-Math.PI / 2),
  tile_far: new THREE.PlaneGeometry(1, 1, 27, 27).rotateX(-Math.PI / 2),
  pane: pane(),
  prism: prism(),
  leaf: foliage(64, 0.45, 77),
  leaflo: foliage(11, 0.86, 31),
  pine: pineLayer(91),
};
Object.assign(geo, masonry(), upholstery(), museumGeometry(), clinicGeometry(), hotelGeometry());
geo.bottle = bottleGeometry();
geo.st_seat = seatGeometry();
geo.door = geo.box; // Same box, but its own batch: moving doors then re-upload only a few matrices.
for (const t in VEHICLES) {
  const v = measure(t, fit(t, buildVehicle(t), THREE), THREE);
  for (const k in v) geo['v_' + t + '_' + k] = v[k];
}
{
  const b = rackBike();
  geo.bike_paint = b.paint;
  geo.bike_trim = b.trim;
}
geo.v_truck_open_trim = buildVehicle('truck', true).trim;
// Guns on display in the weapons stores: the models the player holds, lying along x.
const { far } = await guns;
for (const [k, g, x] of [
  ['w_revolver', far.revolver, 0],
  ['w_rifle', far.rifle, 0],
  ['w_sniper', far.sniper, 0.26],
  ['w_tube', bazookaGeometry().whole, -0.15],
])
  geo[k] = g
    .clone()
    .rotateY(Math.PI / 2)
    .translate(x, 0, 0);
export const CARMATS = [
  ['paint', 'carPaint'],
  ['glass', 'cglass'],
  ['trim', 'vtrim'],
  ['light', 'vlight'],
];
export const atmosphere = new Atmosphere(renderer, scene, scans);
export const post = new Post(renderer);
export const probe = new Probe(renderer, scene);
export const grass = new Grass(scene);
