import { Acoustics } from './audio/acoustics.js';
import { Drivers } from './vehicles/drivers.js';
import { Hands } from './people/reach.js';
import { Faces } from './people/faces.js';
import { Children } from './people/children.js';
import { Talk } from './people/talk.js';
import { Detective } from './story/detective.js';
import { Scars } from './world/scars.js';
import { Upkeep } from './vehicles/fuel.js';
import { Voices, alien, ours } from './audio/voices.js';
import { Services } from './people/services.js';
import { Onlookers } from './people/onlookers.js';
import * as THREE from './vendor/three/three.module.min.js';
import { makeMaterials, tune, Atmosphere, Post, U } from './render/gfx.js';
import { light, carLights, choose, MAX } from './render/nightlights.js';
import { Skyline, VIEW, FAR as FARTHEST } from './world/skyline.js';
import { cityDay, evolve, signature, news as cityNews } from './world/change.js';
import { Sites, frame as siteFrame, scaffold, farSite, shopfront } from './world/sites.js';
import { hangPosters, poster, print as printPosters } from './world/posters.js';
import { Fire } from './story/fire.js';
import { Flat, calm } from './player/flat.js';
import { Vigor } from './player/vigor.js';
import { Transit, buildTram } from './vehicles/transit.js';
import { Sports } from './sports/sports.js';
import { Paper } from './ui/paper.js';
import { Phone } from './ui/phone.js';
import { Scenes } from './people/scenes.js';
import { Caper } from './player/caper.js';
import { Favours } from './people/favours.js';
import { Toss, litter, bottleGeometry } from './player/toss.js';
import { loadScans } from './render/scans.js';
import { Air, steaming } from './world/air.js';
import { Winter, snowKinds } from './world/snow.js';
import { SEASONS, sunHour as skyHour } from './world/seasons.js';
import { Pigeons } from './world/pigeons.js';
import { Neon } from './buildings/neon.js';
import { mist, glow } from './render/haze.js';
import { fit, lookInside, coat } from './vehicles/coach.js';
import { measure, dented, none, lamps, engine } from './vehicles/dents.js';
import { Business } from './player/business.js';
import { Garage, bill, tuned, looks, wear, finery } from './vehicles/tuning.js';
import { WAKES } from './world/water.js';
import { Probe } from './render/probe.js';
import { masonry } from './buildings/masonry.js';
import { upholstery } from './buildings/upholstery.js';
import { museumGeometry, Labels } from './buildings/museum.js';
import { clinicGeometry, FirstAid } from './buildings/clinic.js';
import { hotelGeometry } from './buildings/hotel.js';
import { sortCasters, limitShadow, prepare, samples } from './render/swift.js';
import { Grass } from './world/grass.js';
import { GLASS, gapAt } from './buildings/glass.js';
import {
  VEHICLES,
  buildVehicle,
  foliage,
  pineLayer,
  pane,
  prism,
  pistolGeometry,
  machineGunGeometry,
  bazookaGeometry,
  rackBike,
} from './vehicles/models.js';
import { USES, assignUse, furnish, dressExterior, isOpen } from './buildings/purposes.js';
import { Life } from './people/life.js';
import { Crew } from './people/crew.js';
import { Relief } from './people/relief.js';
import { Rides } from './vehicles/ride.js';
import { Hide } from './player/hide.js';
import { Jobs } from './player/jobs.js';
import { Town } from './people/town.js';
import { Climb, buildEscape, thud } from './player/climb.js';
import { Bikes } from './vehicles/bike.js';
import { MOTOS } from './vehicles/moto.js';
import { Physics, contact } from './vehicles/physics.js';
import { Bodywork, limp } from './vehicles/bodywork.js';
import { fromCar } from './people/nav.js';
import { Flight } from './invasion/flight.js';
import { Fold } from './story/fold.js';
import { lie, bend, seen } from './world/lie.js';
import { Giant } from './story/giant.js';
import { BLOCK as EMBASSY, buildEmbassy, embassyLayout, embassySpawn } from './buildings/embassy.js';
import { HALL, hallLayout, buildHall, Clock } from './buildings/cityhall.js';
import { Address } from './people/address.js';
import { onGrounds, inEstate, heightAt, gatePost, onDrive, EDGE, DRIVE } from './world/estate.js';
import {
  ringAt,
  groundAt,
  street,
  tramLine,
  walled,
  layered,
  hitGround,
  seeThrough,
  inTunnel,
  below,
  valleyOf,
  valleyRow,
  stationBlock,
  bridge,
  along,
  roadV,
  roadY,
  riverV,
  subwayLine,
  LINE_COLOR,
  PORTAL,
  WATER,
  inShaft,
} from './world/ground.js';
import { lay } from './world/ground.js';
import { Plan, SIDES, arrange, yards, hill, rise, stream as numbers } from './world/plan.js';
import { terraces, between, strideAt, yard, buildHill, BASE as LAWN } from './world/quarter.js';
import { Fest } from './story/events.js';
import { buildCut, buildRing, lane as boulevard, HALF as BROAD, MEDIAN } from './world/avenue.js';
import { roadOpen } from './sports/race.js';
import { seatGeometry } from './sports/football.js';
import { inStadium, stadiumLayout, buildStadium, CORNER } from './world/stadium.js';
import { Valley, valleyLayout, buildValley } from './world/valley.js';
import { Subway, buildEntrance, HOLE } from './world/subway.js';
import { Basement } from './buildings/basement.js';
import { Squad } from './invasion/squad.js';
import { Command, SLOW } from './invasion/command.js';
import { Leaders, PLACES } from './invasion/leaders.js';
import { TEAMS } from './invasion/teams.js';
import { PRISON, prisonLayout, buildPrison } from './buildings/prison.js';
import { Capture } from './invasion/capture.js';
import { campAt, campLayout, buildCamp, Base, CAMPS } from './buildings/base.js';
import { Campaign, PLANS } from './invasion/campaign.js';
import { Shield } from './invasion/shield.js';
import { War, PLACES as FRONTS } from './invasion/war.js';
import { Reign, STYLES } from './invasion/reign.js';
import { Estate, estateLayout, buildGrounds, bordersCity, bollard } from './world/scenery.js';
import { Infiltration } from './story/infiltration.js';
import { Weapons, bodyBox, FISTS, PISTOL, CHARGE, REPAIR, MACHINEGUN, BAZOOKA } from './player/weapons.js';
import { Store } from './player/store.js';
import { Sounds, Motor } from './audio/audio.js';
import { Music } from './audio/music.js';
import { Radio, CALLED, shade } from './audio/radio.js';
import { Photos } from './ui/photo.js';
import { Menu } from './ui/menu.js';
import { Hud } from './ui/hud.js';
import { Guide } from './ui/guide.js';
import { Title, CITY } from './ui/title.js';
import { Driving, HANDLING, drive, gears, scrape, across, rig } from './vehicles/drive.js';
import { glide, Leap, Eyes } from './player/stride.js';
import { Pursuit } from './people/pursuit.js';
import { Storm, Forecast, WEATHER, wet, sight } from './world/storm.js';
import { Heist, dollars } from './player/heist.js';
import { Human } from './people/human.js';
import { Outside } from './player/outside.js';
import { Wardrobe } from './player/look.js';
const hands = new Hands(null);
// The player's own hand goes to a door (or to a place), in both views.
function reachFor(o, long) {
  if (!E.weapons) return;
  const h = o.leaves ? hands.handle(o, player) : o;
  if (!h || h.d > 2.2) return;
  if (E.outside?.live) {
    const p = E.outside.figure();
    if (!o.leaves && h.y < p.y + 0.2) h.y = p.y + 0.2;
    hands.touch(p, h.x, h.y, h.z, long || 0.9, o.leaves ? () => hands.handle(o, p) : null);
  } else weapons.reach(h, long);
}
const recorded = new Sounds(),
  voices = new Voices(null, (at) => {
    if (!audio || audio.state === 'suspended') return null;
    return [audio, ears?.bus('voice', at) || recorded.out || audio.destination];
  }),
  music = new Music();
let ears = null,
  dest = null; // where sounds are (acoustics.js), and where the one being made goes
const $ = (id) => document.getElementById(id),
  W = $('world');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
} catch (e) {
  $('loading').classList.add('hidden');
  $('error').classList.remove('hidden');
  $('error').textContent = 'WebGL is unavailable. Open this game in a hardware-accelerated desktop browser.';
  throw e;
}
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
W.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0xc5c4b7, 0.004);
const camera = new THREE.PerspectiveCamera(68, innerWidth / innerHeight, 0.09, 420);
camera.rotation.order = 'YXZ';
scene.add(camera);
const hemi = new THREE.HemisphereLight(0xe1eafa, 0x8b8474, 0.5);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xffd8a4, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 1, far: 260 });
sun.shadow.normalBias = 0.05;
sun.shadow.bias = -0.0002;
sun.shadow.radius = 2.2;
scene.add(sun, sun.target);
// A small pool of lamps follows the fixtures nearest the player. It is all on or all off, so only two sets of shaders exist.
const lampPool = Array.from({ length: 4 }, () => {
  const l = new THREE.PointLight(0xffd9a4, 0, 13, 1.7);
  scene.add(l);
  return l;
});
bend.lights.push(sun, ...lampPool);
const CELL = 54,
  HALF = CELL / 2,
  STREET = 12,
  LOT = CELL - STREET,
  EYE = 1.73,
  ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const dummy = new THREE.Object3D(),
  tmp = new THREE.Vector3(),
  col = new THREE.Color();
let worldSeed = 79091;
const chunks = new Map(),
  removed = new Map(),
  claimed = new Set(),
  layouts = new Map(),
  visited = new Set(),
  discovered = new Set(),
  dust = [],
  collapseQueue = [],
  rings = [];
let toss = null,
  tossX = 0,
  tossZ = 0;
let currentChunk = null,
  tool = FISTS,
  started = false,
  paused = false,
  fly = false,
  hour = 15.2,
  raining = false,
  quality = 'auto',
  storedDamage = 0,
  totalDriven = 0,
  vehicle = null,
  parkedVehicle = null,
  saveTimer = 0;
// The player always starts, returns and is sent back to the embassy hall. The transmitter mission stays on the plaza.
const spawn = embassySpawn(CELL),
  plaza = { x: 19.7, z: 16.4 };
const player = { ...spawn, vy: 0, grounded: true };
const keys = new Set(),
  touch = { x: 0, z: 0 };
let savedCharges = null,
  savedVaults = null,
  savedWeather = null,
  savedGround = null,
  oldStores = false,
  oldTanks = false,
  drag = null,
  dragged = false,
  audio = null;
const rand = (seed) => {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
function hash(x, z, s = worldSeed) {
  let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(z, 0x85ebca6b) ^ s;
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d);
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b);
  return (h ^ (h >>> 16)) >>> 0;
}
function pick(r, a) {
  return a[Math.floor(r() * a.length)];
}
function range(r, a, b) {
  return a + (b - a) * r();
}
function coord(v) {
  return Math.floor((v + HALF) / CELL);
}
function chunkKey(x, z) {
  return x + ',' + z;
}
let hud = null;
function notify(message) {
  if (hud) hud.note(message);
  else $('notice').textContent = message;
}
// Which streets were built, for this world's seed (plan.js). The blocks round the plaza keep the shape they were given by hand.
let plan;
const byHand = (x, z) =>
  Math.abs(x) + Math.abs(z) < 2 ||
  (x === HALL.ix && z === HALL.iz) ||
  (x === PRISON.ix && z === PRISON.iz) ||
  !!campAt(x, z) ||
  inStadium(x, z) ||
  !!rampOf(x, z);
const isPark = (x, z) => (x === 0 && z === 0) || (!byHand(x, z) && rand(hash(x, z))() < 0.11);
// Hand-made places of several blocks: straight from end to end. The embassy's hill, the stadium and Camp Cordial.
const PIECES = [
  [EMBASSY.ix - 3, EMBASSY.iz - 3, EMBASSY.ix + 3, EMBASSY.iz + 3],
  [CORNER.x, CORNER.z, CORNER.x + 1, CORNER.z + 1],
  [-1, -5, 1, -5],
];
function survey() {
  plan = new Plan(worldSeed, {
    special: byHand,
    whole: (x, z) => (inStadium(x, z) ? 'stadium' : null),
    kind: (x, z) => district(x, z).kind,
    park: isPark,
  });
  lay({
    closed: (a, l, i) => plan.closed(a, l, i),
    hill: (x, z) => layout(x, z).height || null,
    ring: (I, K) => plan.ring(I, K),
    cut: (x, z) => plan.cut(x, z),
  });
  lie.lay(
    worldSeed,
    PIECES,
    [...PIECES, [HALL.ix, HALL.iz, HALL.ix, HALL.iz], [PRISON.ix, PRISON.iz, PRISON.ix, PRISON.iz]],
    (x, z) => layout(x, z).bs,
  );
}
survey();
import {
  freeRow,
  freeLine,
  rampOf,
  onRamp,
  upOn,
  HALF as DECK_HALF,
  WIDE as RAMP_WIDE,
  PATH as RAMP_PATH,
} from './world/freeway.js';
import { buildHighway, Freeway } from './world/overpass.js';
function save(now) {
  clearTimeout(saveTimer);
  const f = () => {
    try {
      localStorage.setItem(
        'human-imposter-world-v1',
        JSON.stringify({
          seed: worldSeed,
          removed: [...removed].map(([k, v]) => [k, [...v]]),
          visited: [...visited],
          claimed: [],
          discovered: [...discovered],
          embassy: 2,
          stores: 1,
          fuel: 1,
          tanks: 1,
          rivers: 1,
          hall: 1,
          prison: 1,
          base: 1,
          stadium: 1,
          streets: 4,
          looks: [...stood].filter(([k, v]) => v && removed.has(k)),
          charges: weapons.supply.left,
          vaults: heist.pack(),
          weather: forecast.pack(),
          ground: winter?.ground.pack(),
        }),
      );
    } catch {}
  };
  if (now === true) f();
  else saveTimer = setTimeout(f, 250);
}
function load() {
  try {
    let o = JSON.parse(
      localStorage.getItem('human-imposter-world-v1') || localStorage.getItem('sunbreak-world-v3') || 'null',
    );
    // v2 worlds keep their seed and exploration; their removed-piece IDs refer to geometry that no longer exists.
    if (!o) {
      o = JSON.parse(localStorage.getItem('sunbreak-world-v2') || 'null');
      if (o) o.removed = [];
    }
    if (o) {
      worldSeed = Number(o.seed) || 79091;
      survey();
      savedCharges = o.charges;
      savedVaults = o.vaults;
      savedWeather = o.weather;
      savedGround = o.ground;
      oldStores = !o.stores;
      oldTanks = !o.tanks;
      // Up to version 1 the embassy stood on block 0,1 (none at all before that), and its hill was part of the city. Pieces removed there no longer exist.
      const moved = (k) => {
        const [a, b] = k.split(',').map(Number);
        return (
          (o.embassy !== 2 && (k === '0,1' || inEstate(a, b))) ||
          (!o.rivers && (valleyRow(b) || stationBlock(a, b))) ||
          (!o.hall && k === HALL.key) ||
          (!o.prison && k === PRISON.key) ||
          (!o.base && !!campAt(a, b)) ||
          (!o.stadium && Math.abs(a - CORNER.x - 0.5) < 8 && Math.abs(b - CORNER.z - 0.5) < 8) ||
          ((o.streets || 0) < 3 && (!plan.fixed(a, b) || tramLine(b) || tramLine(b - 1))) ||
          ((o.streets || 0) < 4 && [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5].some((d) => freeRow(b + d) !== null)) ||
          (!o.fuel && ['e', 'w', 'n', 's'].some((s) => plan.between(a, b, s)?.kind === 'fuel'))
        );
      }; // the same for blocks that became river valleys and subway squares, for City Hall's, and for all that were laid out anew when the city lost its grid
      for (const [k, v] of o.removed || []) if (!moved(k)) removed.set(k, new Set(v));
      for (const [k, v] of o.looks || []) stood.set(k, v);
      for (const v of o.visited || []) visited.add(v);
      for (const v of o.discovered || []) discovered.add(v);
    }
  } catch {}
}
load();
$('worldSeed').value = worldSeed;
// Weapons stores took the place of some apartment buildings, aquariums that of all bars: the damage saved on those ground floors belongs to other furniture.
function clearStores() {
  for (const [k, v] of removed)
    for (const b of layout(...k.split(',').map(Number)).bs)
      if ((oldStores && b.use === 'weapons') || (oldTanks && b.use === 'aquarium'))
        for (const id of v) if (id.startsWith(k + ':r' + b.i + '.0.')) v.delete(id);
  damageCount();
  save();
}
// Everything on this block counts as whole again. Only for damage that is not on screen: unloaded blocks and rooms.
// ---------- A city that changes ----------
// Every dawn the layouts are worked out again. A block that is loaded is only built anew while the player does not see it.
let cityWait = 0,
  cityHurry = false;
const cityBall = new THREE.Sphere(new THREE.Vector3(), 46);
function turnCity(d) {
  const before = cityNow;
  cityNow = d;
  layouts.clear();
  town.census.refresh();
  const soon = [];
  for (const ch of chunks.values()) {
    if (ch.l.estate || ch.l.valley) continue;
    const l = layout(ch.ix, ch.iz);
    for (const b of l.bs) if (b.use === 'vacant' && b.next) soon.push(b.next);
    if (before !== null && d !== null)
      for (const n of cityNews(ch.l, l)) {
        const b = l.bs[n.i];
        paper.log(n.kind, { place: n.name, what: USES[n.use].label.toLowerCase(), n: n.n }, b.x, b.z);
      }
  }
  printPosters(d || 0, worldSeed, soon);
  if (skyline) skyline.key = '';
}
function cityUpdate(dt) {
  if ((cityWait -= dt) > 0) return;
  cityWait = 0.8;
  if (location.hash !== '#dev' && !E.atWar) {
    const d = cityDay(town.day, hour);
    if (d !== cityNow) turnCity(d);
  }
  for (const ch of chunks.values()) {
    const look = signature(ch.l);
    if (ch.l.estate || ch.l.valley || signature(layout(ch.ix, ch.iz)) === look) continue;
    cityBall.center.set(ch.l.x, 10, ch.l.z);
    if (
      (ch.ix === coord(player.x) && ch.iz === coord(player.z)) ||
      (!cityHurry && life.fr.intersectsSphere(cityBall)) ||
      fire.list.some((f) => f.ch === ch) ||
      crew.job?.ch === ch
    )
      continue;
    disposeChunk(ch);
    chunks.set(ch.key, createChunk(ch.ix, ch.iz, ch.detail));
    if (!cityHurry) return;
  }
  cityHurry = false;
}
function forget(key) {
  if (removed.delete(key)) {
    damageCount();
    save();
  }
}
function damageCount() {
  storedDamage = 0;
  for (const s of removed.values()) storedDamage += s.size;
  $('damage').textContent = storedDamage;
  $('explored').textContent = visited.size;
}
damageCount();
// Seamless handcrafted material maps. The texture detail is generated entirely locally.
function texture(size, draw, repeat = 1) {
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
// The photographs of surfaces come first; the city is built with them.
const scans = await loadScans(renderer, (k) => ($('loadbar').style.transform = `scaleX(${k})`));
$('loadingText').textContent = 'Building the city they copied…';
const mats = makeMaterials(renderer, scans);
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
const geo = {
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
for (const [k, g] of [
  ['w_pistol', pistolGeometry],
  ['w_mg', machineGunGeometry],
  ['w_tube', bazookaGeometry],
])
  geo[k] = g()
    .whole.rotateY(Math.PI / 2)
    .translate(k === 'w_pistol' ? 0 : -0.15, 0, 0);
const CARMATS = [
    ['paint', 'carPaint'],
    ['glass', 'cglass'],
    ['trim', 'vtrim'],
    ['light', 'vlight'],
  ],
  atmosphere = new Atmosphere(renderer, scene, scans),
  post = new Post(renderer),
  probe = new Probe(renderer, scene),
  grass = new Grass(scene);
// Batch every chunk independently; this keeps streaming and culling inexpensive.
function shape(ch, x, y, z, sx, sy, sz, color, geometry = 'box', mat = 'paint', p = null, rx = 0, ry = 0, rz = 0) {
  if (mat === 'leaf') geometry = geometry === 'cone' ? 'pine' : ch.detail ? 'leaf' : 'leaflo';
  const key = geometry + '|' + mat;
  let b = ch.batches.get(key);
  if (!b) {
    b = { geometry, mat, entries: [] };
    ch.batches.set(key, b);
  }
  dummy.position.set(x, y + (ch.up || 0), z);
  dummy.rotation.set(rx, ry, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  let e = { matrix: dummy.matrix.clone(), color: new THREE.Color(color), batch: b, index: b.entries.length, p };
  b.entries.push(e);
  if (p) p.entries.push(e);
  return e;
}
function box(ch, x, y, z, w, h, d, c, p = null, m = 'paint') {
  return shape(ch, x, y, z, w, h, d, c, 'box', m, p);
}
function aabb(x, y, z, w, h, d) {
  return { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 };
}
function collider(ch, x, y, z, w, h, d, p = null) {
  let c = { ...aabb(x, y, z, w, h, d), p };
  ch.colliders.push(c);
  return c;
}
function floor(ch, x, y, z, w, h, d, c, mat = 'concrete', p = null) {
  box(ch, x, y, z, w, h, d, c, p, mat);
  let f = { ...aabb(x, y, z, w, h, d), p };
  ch.floors.push(f);
  return f.maxY;
}
// ch.up lifts everything made while it is set: things designed for the city's level can then stand on the embassy's hill.
function part(ch, name, x, y, z, w, h, d, color, opts = {}) {
  y += ch.up || 0;
  let id = ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length);
  let p = {
    id,
    ch,
    name,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    entries: [],
    bounds: aabb(x, y, z, w, h, d),
    alive: !removed.get(ch.key)?.has(id),
    occupied: claimed.has(id),
    extra: [],
    b: opts.b || null,
    level: opts.level ?? 0,
    support: !!opts.support,
    kind: opts.kind || 'piece',
  };
  if (opts.solid !== false) p.collider = collider(ch, x, y, z, w, h, d, p);
  ch.parts.push(p);
  if (p.b) {
    p.b.parts.push(p);
    if (p.support) p.b.support.push(p);
  }
  return p;
}
function object(ch, name, x, y, z, w, h, d, c, m = 'paint', opts = {}) {
  let p = part(ch, name, x, y, z, w, h, d, c, opts);
  box(ch, x, y, z, w, h, d, c, p, m);
  return p;
}
function slab(ch, b, y, w, d) {
  let p = part(ch, 'Floor slab', b.x, y, b.z, w, 0.24, d, 0xd4c8b3, {
    solid: false,
    b,
    level: Math.round((y - b.base) / 3.45),
    kind: 'slab',
  });
  floor(ch, b.x, y, b.z, w, 0.24, d, 0xd4c8b3, 'concrete', p);
  return p;
}
const signCache = new Map();
function signTexture(text, bg, fg) {
  let key = text + '|' + bg + '|' + fg;
  if (signCache.has(key)) return signCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg + '44';
  g.lineWidth = 3;
  g.strokeRect(7, 7, 498, 114);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 58px Avenir Next,Futura,Trebuchet MS,sans-serif';
  g.fillText(text, 256, 65, 472);
  let t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, t);
  return t;
}
function sign(ch, text, x, y, z, w, h, bg = '#34545b', fg = '#f7ead1', rot = 0, p = null) {
  let m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: signTexture(text, bg, fg),
      roughness: 0.6,
      emissive: 0xffffff,
      emissiveMap: signTexture(text, bg, fg),
      emissiveIntensity: 0.06 + U.night.value * 0.85,
    }),
  );
  m.position.set(x, y, z);
  m.rotation.y = rot;
  m.userData.glow = bg;
  ch.group.add(m);
  ch.signs.push(m);
  if (p) {
    p.extra.push(m);
    m.visible = p.alive && !p.occupied;
  }
}
const themes = [
  {
    name: 'Old Town',
    kind: 'loft',
    road: 0x666a69,
    wall: [0xc47f64, 0xa8644d, 0xd8b286, 0xa88f78, 0x9a7767],
    trim: [0x5b5850, 0xbbad91, 0xeee1c5],
    floors: [2, 3, 4, 5],
  },
  {
    name: 'Skyline District',
    kind: 'glass',
    road: 0x626c70,
    wall: [0x6f8c9b, 0x96adae, 0xc2bdb1, 0x78999f],
    trim: [0x344d59, 0xc2c9c2, 0x526e75],
    floors: [5, 7, 9, 12, 15],
  },
  {
    name: 'Garden Quarter',
    kind: 'garden',
    road: 0x656a67,
    wall: [0xc8b396, 0xe5c6a1, 0x8baba0, 0xa6b99a, 0xd1957c],
    trim: [0x736556, 0xf1e7ce, 0x668578],
    floors: [1, 2, 3],
  },
  {
    name: 'Foundry District',
    kind: 'industrial',
    road: 0x5b6262,
    wall: [0x9b826a, 0x818e8a, 0xb69278, 0x8c9d9d],
    trim: [0x495758, 0xc6ba9c, 0x766b5b],
    floors: [1, 2, 3],
  },
  {
    name: 'Market Quarter',
    kind: 'color',
    road: 0x626b6b,
    wall: [0xb6ad8c, 0x73a4a2, 0xd3a06f, 0xb97d6b, 0x9aa6b4],
    trim: [0x384d54, 0xe6d8b8, 0x735b50],
    floors: [2, 3, 4, 5, 6],
  },
  {
    name: 'Museum Quarter',
    kind: 'stone',
    road: 0x6b6d68,
    wall: [0xd5c5a6, 0xb7b3a5, 0xc0a988, 0xc4c9ba],
    trim: [0x716f64, 0xeadebf, 0x667775],
    floors: [3, 4, 6, 7, 9],
  },
];
const landmarks = [
  'Sculpture Garden',
  'Clocktower Square',
  'Sunken Plaza',
  'Community Park',
  'Terrace Garden',
  'Civic Courtyard',
];
function district(ix, iz) {
  if (ix === 0 && iz === 0) return themes[4];
  if (Math.abs(ix) <= 1 && Math.abs(iz) <= 1) {
    if (ix === 1 && iz <= 0) return themes[0];
    if (ix === -1 || iz === -1) return themes[1];
    return themes[4];
  }
  let a = Math.floor((ix + 1) / 3),
    b = Math.floor((iz + 1) / 3);
  return themes[hash(a, b, worldSeed + 791) % themes.length];
}
// The day the city stands at: buildings follow from it. null: as it was in the beginning, always so with #dev until dev.city(day).
let cityNow = null;
const stood = new Map();
function layout(ix, iz) {
  const k = chunkKey(ix, iz);
  let l = layouts.get(k);
  if (!l) {
    if (layouts.size > 4000) layouts.clear();
    l = makeLayout(ix, iz);
    layouts.set(k, l);
  }
  return l;
}
// Stone houses have their mouldings cut from the wall's own stone, a little paler; dark paint would hide the carving.
function carved(wall, trim) {
  const a = new THREE.Color(wall),
    b = new THREE.Color(trim),
    y = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  return y(b) > y(a) * 0.8 ? trim : a.lerp(new THREE.Color(0xf2ecdc), 0.45).getHex();
}
function makeLayout(ix, iz) {
  if (ix === EMBASSY.ix && iz === EMBASSY.iz) return embassyLayout(CELL, estateLayout(ix, iz).theme);
  if (inEstate(ix, iz)) return estateLayout(ix, iz);
  if (valleyRow(iz)) return valleyLayout(ix, iz);
  if (stationBlock(ix, iz))
    return {
      ix,
      iz,
      x: ix * CELL,
      z: iz * CELL,
      theme: district(ix, iz),
      park: false,
      station: true,
      bs: [],
      landmark: 'Subway Square',
    };
  if (ix === HALL.ix && iz === HALL.iz) return hallLayout(CELL, district(ix, iz));
  if (inStadium(ix, iz)) return stadiumLayout(ix, iz, district(ix, iz));
  if (ix === PRISON.ix && iz === PRISON.iz) return prisonLayout(CELL, district(ix, iz));
  if (campAt(ix, iz)) return campLayout(campAt(ix, iz), CELL, district(ix, iz));
  {
    const ramp = rampOf(ix, iz);
    if (ramp)
      return {
        ix,
        iz,
        x: ix * CELL,
        z: iz * CELL,
        theme: district(ix, iz),
        park: false,
        ramp,
        bs: [],
        landmark: 'Under the Skyway',
      };
  }
  const r = rand(hash(ix, iz)),
    t = district(ix, iz),
    x = ix * CELL,
    z = iz * CELL;
  let park = (ix === 0 && iz === 0) || r() < 0.11,
    bs = [];
  const mk = (px, pz, w, d, n, style = t.kind) => ({
    x: x + px,
    z: z + pz,
    w,
    d,
    n,
    style,
    color: pick(r, t.wall),
    trim: pick(r, t.trim),
    reserved: (r(), r(), 0),
    variant: Math.floor(r() * 5),
  });
  if (!park) {
    if (ix === 1 && iz === 0) {
      bs.push(mk(-10, 1, 17.5, 26, 3, 'loft'));
      bs.push(mk(10, -2, 16.8, 29, 5, 'loft'));
      bs[0].color = 0xc98868;
      bs[0].trim = 0xf0dfba;
      bs[1].color = 0xae6957;
      bs[1].trim = 0xbab394;
    } else if (ix === 0 && iz === -1) {
      bs.push(mk(-10, 1, 17, 27, 4, 'stone'));
      bs.push(mk(10, -3, 17, 27, 10, 'glass'));
      bs[0].color = 0xdac8a1;
      bs[1].color = 0x84adb9;
      bs[1].trim = 0x4e6a77;
    } else if (ix === -1 && iz === 0) {
      bs.push(mk(0, 0, 30, 25, 9, 'glass'));
      bs[0].color = 0x8ca8ad;
      bs[0].trim = 0x3d5965;
    } else if (t.kind === 'garden') {
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          bs.push(mk(a * 10.1, b * 9.9, range(r, 13, 16), range(r, 12, 16), pick(r, t.floors), 'garden'));
    } else if (t.kind === 'industrial') {
      bs.push(mk(-5, -4, 25, 27, pick(r, t.floors), 'industrial'));
      if (r() < 0.7) bs.push(mk(13, 11, 9, 13, 1, 'industrial'));
    } else if (t.kind === 'glass' && r() < 0.43) {
      bs.push(mk(0, -1, range(r, 26, 32), range(r, 23, 30), pick(r, t.floors), 'glass'));
    } else if (r() < 0.48) {
      for (let i = 0; i < 3; i++)
        bs.push(mk((i - 1) * 13, range(r, -2, 1), range(r, 10.7, 12), range(r, 25, 31), pick(r, t.floors)));
    } else {
      bs.push(mk(-10, -1, range(r, 16, 18.5), range(r, 22, 30), pick(r, t.floors)));
      bs.push(mk(10, range(r, 0, 3), range(r, 16, 18.5), range(r, 18, 28), pick(r, t.floors)));
    }
  }
  bs.forEach((b, i) => {
    b.i = i;
    assignUse(b, i, ix, iz, b.style, hash);
    if (b.style === 'stone') b.trim = carved(b.color, b.trim);
  });
  // The plan of the city: sides without a street, buildings moved about on their plot, open corners, and parks that are hills. It has numbers of its own, so who lives where stays the same.
  const l = {
    ix,
    iz,
    x,
    z,
    theme: t,
    park,
    bs,
    landmark: ix === 0 && iz === 0 ? 'Sunbreak Plaza' : pick(r, landmarks),
  };
  if (!plan.fixed(ix, iz)) {
    for (const s in SIDES) {
      const q = plan.between(ix, iz, s);
      if (q) (l.sides ||= {})[s] = q;
    }
    if (l.sides) {
      l.inner = (i, j) => plan.inner(ix + i, iz + j);
      l.stride = strideAt(l);
    }
    if (bs.length) {
      const reach = (s) => (l.sides?.[s]?.kind === 'alley' ? 24.4 : 'ns'.includes(s) ? 17.4 : 18.9);
      arrange(bs, x, z, { e: reach('e'), w: reach('w'), n: reach('n'), s: reach('s') }, numbers(worldSeed, ix, iz, 91));
      l.yards = yards(bs, x, z);
    }
    if (park && (l.cut = plan.cut(ix, iz))) {
      l.landmark = 'The Boulevard';
      l.level = (u, v) => (boulevard(l.cut, u, v) ? 0.035 : 0.155);
    } else if (park) {
      const q = numbers(worldSeed, ix, iz, 92);
      if (q() < 0.5) {
        const H = (l.hill = hill(q));
        l.level = (u, v) => {
          const h = rise(H, u, v);
          return h > 0.01 ? LAWN + h : 0.155;
        };
        l.height = (a, b) => {
          const h = rise(H, a - x, b - z);
          return h > 0.01 ? LAWN + h : 0;
        };
      }
    }
  }
  for (const b of bs) b.lotZ = b.z - z;
  // What has become of its buildings since (change.js). Last of all, and with numbers of its own.
  if (cityNow !== null && !park && !plan.fixed(ix, iz) && !byHand(ix, iz))
    for (const b of bs) {
      const f = E?.business?.firms.find((f) => f.ix === ix && f.iz === iz && f.i === b.i);
      if (f) {
        if (f.use !== b.use) {
          b.first = { use: b.use, name: b.name, n: b.n };
          b.use = f.use;
          b.purpose = USES[f.use].label;
          b.name = f.name;
          b.phase = 'own';
        }
      } else evolve(b, { seed: worldSeed, ix, iz, day: cityNow, walls: t.wall, most: Math.max(...t.floors) + 2 });
    }
  return l;
}
// Broken panes are saved with the removed parts, as the part's ID and which of its panes it is.
const paneId = (e) => e.p.id + '~' + e.p.entries.filter((q) => GLASS.has(q.batch.mat)).indexOf(e);
function buildMeshes(ch, batches, group, shadows) {
  const gone = removed.get(ch.key),
    cracked = new Set();
  for (const b of batches.values()) {
    const cast =
        shadows &&
        ![
          'road',
          'pave',
          'marking',
          'grass',
          'water',
          'glow',
          'warm',
          'cosy',
          'ceiling',
          'neon',
          'screen',
          'glass',
          'window',
          'lightpool',
          'vlight',
          'salon',
          'emblem',
          'lettering',
          'hologlobe',
          'aqua',
          'hearth',
          'art',
          'film',
          'poster',
          'posterlit',
        ].includes(b.mat),
      casters = cast ? sortCasters(b, geo[b.geometry]) : 0;
    // Large pieces of ground follow the hills and the terraces of the houses.
    const mesh = new THREE.InstancedMesh(
      geo[
        b.geometry === 'tile' &&
        !ch.l?.estate &&
        b.entries.some((e) => e.matrix.elements[0] > 30 || e.matrix.elements[10] > 30)
          ? ch.detail
            ? b.mat === 'road'
              ? 'tile_near'
              : 'tile_fine'
            : 'tile_far'
          : b.geometry
      ],
      mats[b.mat],
      b.entries.length,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const e of b.entries) {
      if (gone && e.p && GLASS.has(b.mat) && gone.has(paneId(e))) {
        e.broken = true;
        e.p.broken = (e.p.broken || 0) + 1;
        cracked.add(e.p);
      }
      mesh.setMatrixAt(e.index, e.broken || e.off || (e.p && (!e.p.alive || e.p.occupied)) ? ZERO : e.matrix);
      mesh.setColorAt(e.index, e.color);
    }
    mesh.castShadow = cast;
    if (cast) limitShadow(mesh, casters);
    mesh.receiveShadow = true;
    if (b.mat === 'glass') mesh.renderOrder = 3;
    if (b.mat === 'lightpool') mesh.renderOrder = 2;
    mesh.computeBoundingSphere();
    if (b.geometry === 'door') mesh.boundingSphere.radius += 2;
    group.add(mesh);
    b.mesh = mesh;
  }
  for (const p of cracked) visibility(p);
}
function batchFinalize(ch) {
  buildMeshes(ch, ch.batches, ch.group, ch.detail);
  scene.add(ch.group);
}
function addLight(ch, x, y, z, b = null, color = 0) {
  ch.lights.push({ x, y: y + (ch.up || 0), z, b, color });
}
// The half of the street outside the embassy's wall. Nothing may reach inside it: the ground there lies lower than the city.
function wallRoad(ch, l) {
  const D = HALF - LOT / 2,
    W = HALF - 9;
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]) {
    if (inEstate(l.ix + a, l.iz + b)) continue; // Pavements and kerbs stop at the corner, where the other street crosses.
    const end = (s) => (inEstate(l.ix + (a ? 0 : s), l.iz + (a ? s : 0)) ? HALF : HALF - D),
      t0 = -end(-1),
      t1 = end(1),
      strip = (from, to, y, h, c, m, u = -HALF, v = HALF) => {
        const mid = (from + to) / 2,
          k = (u + v) / 2;
        box(
          ch,
          l.x + (a ? a * mid : k),
          y,
          l.z + (b ? b * mid : k),
          a ? to - from : v - u,
          h,
          b ? to - from : v - u,
          c,
          null,
          m,
        );
      };
    strip(W - 0.6, HALF, -0.012, 0.02, 0x74767a, 'road');
    strip(W - 0.6, HALF - D, 0.075, 0.15, 0xbdb8ae, 'pave', t0, t1);
    strip(HALF - D - 0.19, HALF - D, 0.155, 0.16, 0xe7d6bf, 'concrete', t0, t1);
    ch.floors.push({
      ...aabb(
        l.x + (a ? (a * (W + HALF - D)) / 2 : (t0 + t1) / 2),
        0.075,
        l.z + (b ? (b * (W + HALF - D)) / 2 : (t0 + t1) / 2),
        a ? HALF - D - W + 0.6 : t1 - t0,
        0.15,
        b ? HALF - D - W + 0.6 : t1 - t0,
      ),
      p: null,
    });
    for (let t = -17; t <= 17; t += 7)
      box(
        ch,
        l.x + (a ? a * HALF : t),
        0.012,
        l.z + (b ? b * HALF : t),
        a ? 0.13 : 3.8,
        0.014,
        a ? 3.8 : 0.13,
        0xe9bb71,
        null,
        'marking',
      );
    for (let t = -22.5; t <= 22.5; t += 4.5)
      box(
        ch,
        l.x + (a ? a * (HALF - 4.65) : t),
        0.019,
        l.z + (b ? b * (HALF - 4.65) : t),
        a ? 0.1 : 3.8,
        0.013,
        a ? 3.8 : 0.1,
        0xcdd3c5,
        null,
        'marking',
      );
  }
}
function road(ch, l) {
  let x = l.x,
    z = l.z,
    r = ch.r,
    dc = ch.detail;
  const S = l.sides || {};
  // A subway square has an opening for the stairs: everything flat is laid around it. pieces(size) gives [x, z, width, depth].
  const H = l.station && dc ? HOLE : null,
    pieces = (s) => {
      const h = s / 2;
      return H
        ? [
            [x, z + (H.z0 - h) / 2, s, H.z0 + h],
            [x, z + (H.z1 + h) / 2, s, h - H.z1],
            [x + (H.x0 - h) / 2, z + (H.z0 + H.z1) / 2, H.x0 + h, H.z1 - H.z0],
            [x + (H.x1 + h) / 2, z + (H.z0 + H.z1) / 2, h - H.x1, H.z1 - H.z0],
          ]
        : [[x, z, s, s]];
    };
  for (const [a, b, w, d] of pieces(CELL)) shape(ch, a, -0.008, b, w, 0.01, d, 0x74767a, 'tile', 'road');
  // Each block shares the outer strips of continuous streets with its neighbors.
  // Where a boulevard cuts across, avenue.js lays the pavement.
  if (!l.cut && !H) {
    for (const s of [-1, 1]) {
      box(ch, x + s * (LOT / 2 - 0.15), 0.0625, z, 0.3, 0.155, LOT, 0xbeb8a7, null, 'concrete');
      box(ch, x, 0.0625, z + s * (LOT / 2 - 0.15), LOT, 0.155, 0.3, 0xbeb8a7, null, 'concrete');
    }
    ch.floors.push({ ...aabb(x, 0.065, z, LOT, 0.15, LOT), p: null });
  } else if (!l.cut)
    for (const [a, b, w, d] of pieces(LOT)) {
      box(ch, a, 0.05, b, w, 0.13, d, 0xbeb8a7, null, 'concrete');
      floor(ch, a, 0.065, b, w, 0.15, d, 0xd5c9b0, 'concrete');
    }
  if (!l.cut) for (const [a, b, w, d] of pieces(LOT - 0.3)) shape(ch, a, 0.146, b, w, 1, d, 0xbdb8ae, 'tile', 'pave');
  for (const s of [-1, 1]) {
    const u = !S[s > 0 ? 'e' : 'w'],
      v = !S[s > 0 ? 's' : 'n'];
    if (u && !l.cut) box(ch, x + s * (LOT / 2 - 0.1), 0.155, z, 0.19, 0.16, LOT, 0xe7d6bf, null, 'concrete');
    if (v && !l.cut) box(ch, x, 0.156, z + s * (LOT / 2 - 0.1), LOT, 0.16, 0.19, 0xe7d6bf, null, 'concrete');
    // road lanes and faded dashed yellow centerline
    for (let t = -17; t <= 17; t += 7) {
      if (u) box(ch, x + s * HALF, 0.012, z + t, 0.13, 0.014, 3.8, 0xe9bb71, null, 'marking');
      if (v) box(ch, x + t, 0.014, z + s * HALF, 3.8, 0.015, 0.13, 0xe9bb71, null, 'marking');
    }
    for (let t = -18; t <= 18; t += 4.5) {
      if (u) box(ch, x + s * (HALF - 4.65), 0.019, z + t, 0.1, 0.013, 3.8, 0xcdd3c5, null, 'marking');
      if (v) box(ch, x + t, 0.02, z + s * (HALF - 4.65), 3.8, 0.013, 0.1, 0xcdd3c5, null, 'marking');
    }
  }
  // zebra crossings span each block's half of the intersection, with ramps at curb.
  for (let sx of [-1, 1])
    for (let sz of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        if (!S[sx > 0 ? 'e' : 'w'])
          box(
            ch,
            x + sx * (HALF - 1.1 - k * 1.25),
            0.022,
            z + sz * (HALF - 7.6),
            0.66,
            0.014,
            3.0,
            0xe8dfca,
            null,
            'marking',
          );
        if (!S[sz > 0 ? 's' : 'n'])
          box(
            ch,
            x + sx * (HALF - 7.6),
            0.023,
            z + sz * (HALF - 1.1 - k * 1.25),
            3.0,
            0.014,
            0.66,
            0xe8dfca,
            null,
            'marking',
          );
      }
      if (dc && sx * sz !== l.cut) {
        box(ch, x + sx * 19.8, 0.15, z + sz * 18.5, 1.4, 0.05, 1.7, 0xc7a85a, null, 'concrete');
      }
    }
  if (dc) {
    for (let i = 0; i < 4; i++) {
      let px = x + pick(r, [-23, 23]),
        pz = z + range(r, -16, 16);
      if (S[px > x ? 'e' : 'w']) continue;
      if (steaming(px, pz)) (ch.vents ||= []).push({ x: px, y: 0.05, z: pz });
      shape(ch, px, 0.024, pz, 0.88, 0.045, 0.88, 0x525c5d, 'cyl', 'metal');
      shape(ch, px, 0.049, pz, 0.7, 0.013, 0.7, 0x747c76, 'cyl', 'metal');
      for (let j = 0; j < 3; j++) box(ch, px + (j - 1) * 0.19, 0.059, pz, 0.06, 0.013, 0.47, 0x465251, null, 'metal');
    }
  }
}
function tree(ch, x, z, s = 1, type = 'broad') {
  const r = ch.r,
    colors =
      type === 'autumn'
        ? [0xc98f3c, 0xd6a648, 0xb0722f, 0xb9652f]
        : type === 'maple'
          ? [0x8c1f3c, 0xa62a48, 0x74203a, 0xb8405c]
          : [0x587a3c, 0x6c8f46, 0x7f9f50, 0x648741, 0x4c6e37],
    y = 0.18;
  let p = part(ch, 'Tree', x, y + 1.6 * s, z, 0.52 * s, 3.2 * s, 0.52 * s, 0x75523d, { kind: 'tree' });
  p.bounds = aabb(x, y + 2.5 * s + (ch.up || 0), z, 3.8 * s, 5 * s, 3.8 * s);
  shape(ch, x, y + 1.55 * s, z, 0.4 * s, 3.1 * s, 0.4 * s, 0x6d5846, 'trunk', 'bark', p, 0.025, 0, 0.05);
  if (type === 'pine') {
    for (let i = 0; i < 4; i++)
      shape(
        ch,
        x,
        y + (1.8 + i * 0.9) * s,
        z,
        (3.9 - i * 0.72) * s,
        2.3 * s,
        (3.9 - i * 0.72) * s,
        pick(r, [0x3d5f3c, 0x4a6e42, 0x365537]),
        'cone',
        'leaf',
        p,
        0,
        i * 0.31,
      );
    return;
  }
  for (let n = 0; n < 3; n++) {
    let a = n * 2.1 + range(r, -0.3, 0.3);
    shape(
      ch,
      x + Math.cos(a) * 0.47 * s,
      y + 2.75 * s,
      z + Math.sin(a) * 0.47 * s,
      0.21 * s,
      1.65 * s,
      0.21 * s,
      0x6d5846,
      'trunk',
      'bark',
      p,
      Math.sin(a) * 0.55,
      0,
      -Math.cos(a) * 0.55,
    );
  }
  const leafCount = ch.detail ? 15 : 5;
  for (let i = 0; i < leafCount; i++) {
    let a = i * 2.4,
      d = i === 0 ? 0 : range(r, 0.28, 1.45) * s;
    let size = range(r, 1.7, 2.8) * s;
    shape(
      ch,
      x + Math.cos(a) * d,
      y + (i === 0 ? 4.3 : range(r, 2.9, 4.35)) * s,
      z + Math.sin(a) * d,
      size,
      size * range(r, 0.85, 1.18),
      size,
      pick(r, colors),
      ch.detail ? 'leaf' : 'sphere',
      'leaf',
      p,
      range(r, -0.35, 0.35),
      r() * 6.28,
    );
  }
}
function shrub(ch, x, z, s = 1) {
  let r = ch.r;
  for (let i = 0; i < 3; i++)
    shape(
      ch,
      x + range(r, -0.3, 0.3) * s,
      0.22 + range(r, 0.35, 0.7) * s,
      z + range(r, -0.3, 0.3) * s,
      1.35 * s,
      1.1 * s,
      1.3 * s,
      pick(r, [0x5f843f, 0x78994c, 0x4f7539]),
      'sphere',
      'leaf',
    );
}
function planter(ch, x, z, w = 3, d = 1.1, angle = 0, flower = false) {
  let p = part(ch, 'Planter', x, 0.38, z, w, 0.6, d, 0xb9ad95, { kind: 'prop' });
  box(ch, x, 0.3, z, w, 0.35, d, 0xb9ad95, p, 'concrete');
  box(ch, x, 0.52, z, w + 0.12, 0.12, d + 0.12, 0xd3c3a3, p, 'concrete');
  box(ch, x, 0.58, z, w - 0.14, 0.05, d - 0.14, 0x675640, p, 'wood');
  for (let i = 0; i < Math.floor(w / 0.7); i++) {
    let a = x - w / 2 + 0.42 + i * 0.74;
    shape(ch, a, 0.83, z, 1.1, 0.95, 1.1, pick(ch.r, [0x64883f, 0x4a7038, 0x809a4c]), 'sphere', 'leaf', p);
    if (flower)
      for (let j = 0; j < 3; j++)
        shape(
          ch,
          a + range(ch.r, -0.27, 0.27),
          1.11,
          z + range(ch.r, -0.28, 0.28),
          0.19,
          0.17,
          0.19,
          pick(ch.r, [0xe6a050, 0xdc826f, 0xefe5bc]),
          'ball',
          'plain',
          p,
        );
  }
}
function lamp(ch, x, z, angle = 0) {
  let p = part(ch, 'Street light', x, 2.4, z, 0.24, 4.8, 0.24, 0x3e5356, { kind: 'prop' });
  let dx = Math.cos(angle),
    dz = Math.sin(angle);
  shape(ch, x, 0.38, z, 0.43, 0.56, 0.43, 0x657271, 'cyl', 'metal', p);
  shape(ch, x, 2.51, z, 0.13, 4.45, 0.13, 0x3d4b50, 'cyl', 'metal', p);
  shape(ch, x + dx * 0.48, 4.6, z + dz * 0.48, 1.2, 0.14, 0.11, 0x46595c, 'box', 'metal', p, 0, -angle);
  box(ch, x + dx * 1.03, 4.55, z + dz * 1.03, 0.59, 0.2, 0.38, 0x536267, p, 'metal');
  box(ch, x + dx * 1.03, 4.43, z + dz * 1.03, 0.44, 0.06, 0.29, 0xffe1ae, p, 'glow');
  shape(ch, x + dx * 1.6, 0.242, z + dz * 1.6, 9, 1, 9, 0xffc98a, 'plane', 'lightpool', p);
  addLight(ch, x + dx * 1.03, 4.2, z + dz * 1.03);
  ch.lights.at(-1).p = p;
}
const r2 = (x, z) => rand(hash(Math.round(x * 8), Math.round(z * 8), 555));
function outdoorSpot(x, z, yaw, act, h = 0, front = 0, p = null, o = {}) {
  return {
    x,
    y: 0.16,
    z,
    ax: x + Math.sin(yaw) * front,
    az: z + Math.cos(yaw) * front,
    yaw,
    act,
    h,
    p,
    staff: false,
    f: 0,
    b: null,
    used: null,
    ...o,
  };
}
function bench(ch, x, z, rotation = 0) {
  let p = part(ch, 'Bench', x, 0.67, z, 2.3, 1.0, 0.85, 0xa17c58, { kind: 'prop' });
  const at = (u, v, w, sx, sy, sz, c, m = 'wood') => {
    const co = Math.cos(rotation),
      si = Math.sin(rotation);
    shape(ch, x + u * co + w * si, v, z - u * si + w * co, sx, sy, sz, c, 'box', m, p, 0, rotation);
  };
  for (let i = 0; i < 4; i++) at(0, 0.57, -0.25 + i * 0.17, 2.25, 0.085, 0.14, 0xb58a61);
  for (let i = 0; i < 3; i++) at(0, 0.75 + i * 0.14, -0.36, 2.25, 0.1, 0.08, 0xb68b62);
  for (const u of [-0.5, 0.5])
    ch.spots.push(
      outdoorSpot(
        x + u * Math.cos(rotation),
        z - u * Math.sin(rotation),
        rotation,
        pick(r2(x, z), ['read', 'phoneSit', 'chatSit', 'eat']),
        0.6,
        0.8,
        p,
      ),
    );
  for (let u of [-0.8, 0.8]) {
    at(u, 0.33, 0, 0.12, 0.6, 0.64, 0x4a5859, 'metal');
    at(u, 0.79, -0.32, 0.1, 0.74, 0.1, 0x4a5859, 'metal');
    at(u, 0.81, 0.05, 0.1, 0.075, 0.6, 0x4a5859, 'metal');
  }
}
function bin(ch, x, z) {
  let p = part(ch, 'Litter bin', x, 0.64, z, 0.58, 0.94, 0.58, 0x385d54, { kind: 'prop' });
  shape(ch, x, 0.66, z, 0.55, 0.92, 0.55, 0x50766b, 'cyl', 'metal', p);
  shape(ch, x, 1.14, z, 0.62, 0.08, 0.62, 0x384f4e, 'cyl', 'metal', p);
  shape(ch, x, 1.19, z, 0.35, 0.022, 0.35, 0x233433, 'cyl', 'plain', p);
  for (let i = 0; i < 8; i++) {
    let a = (i * Math.PI) / 4;
    shape(
      ch,
      x + Math.cos(a) * 0.276,
      0.65,
      z + Math.sin(a) * 0.276,
      0.047,
      0.76,
      0.045,
      0x345e53,
      'box',
      'metal',
      p,
      0,
      -a,
    );
  }
}
function hydrant(ch, x, z) {
  let p = part(ch, 'Hydrant', x, 0.58, z, 0.47, 0.85, 0.47, 0xba5a48, { kind: 'prop' });
  shape(ch, x, 0.6, z, 0.29, 0.75, 0.29, 0xb65a4b, 'cyl', 'metal', p);
  shape(ch, x, 1.0, z, 0.4, 0.18, 0.4, 0xc87554, 'ball', 'metal', p);
  for (let s of [-1, 1])
    shape(ch, x + s * 0.2, 0.67, z, 0.24, 0.26, 0.26, 0xa74b3e, 'cyl', 'metal', p, 0, 0, Math.PI / 2);
}
// Where the lamp hangs that lights the crossing, out on the arm of the signal.
const mast = (x, z, sx, sz) => (sx * sz > 0 ? [x, 5.35, z + sz * 2.9] : [x + sx * 2.9, 5.35, z]);
// One mast-arm signal per corner; life.js lights the lenses. `face` is the direction the lenses point.
function traffic(ch, x, z, sx, sz) {
  const face = sx < 0 ? (sz > 0 ? 0 : -Math.PI / 2) : sz < 0 ? Math.PI : Math.PI / 2,
    axis = Math.abs(Math.sin(face)) < 0.5 ? 'z' : 'x',
    p = part(ch, 'Traffic signal', x, 2.9, z, 0.3, 5.8, 0.3, 0x3e5053, { kind: 'prop' });
  const ax = axis === 'z' ? sx : 0,
    az = axis === 'z' ? 0 : sz,
    hx = x + ax * 4.5,
    hz = z + az * 4.5;
  shape(ch, x, 2.95, z, 0.17, 5.8, 0.17, 0x3b4144, 'cyl', 'metal', p);
  shape(ch, x, 0.28, z, 0.34, 0.4, 0.34, 0x3b4144, 'cyl', 'metal', p);
  {
    const [a, y, b] = mast(x, z, sx, sz);
    box(ch, a, y + 0.19, b, ax ? 0.62 : 0.34, 0.13, az ? 0.62 : 0.34, 0x3b4144, p, 'metal');
    box(ch, a, y + 0.11, b, ax ? 0.5 : 0.24, 0.05, az ? 0.5 : 0.24, 0xffe1ae, p, 'glow');
    addLight(ch, a, y, b);
    Object.assign(ch.lights.at(-1), { p, dim: true });
  }
  box(ch, x + ax * 2.3, 5.65, z + az * 2.3, ax ? 4.7 : 0.11, 0.11, az ? 4.7 : 0.11, 0x3b4144, p, 'metal');
  for (const [a, b, y] of [
    [hx, hz, 5.2],
    [x + Math.sin(face) * 0.18, z + Math.cos(face) * 0.18, 3.0],
  ]) {
    box(ch, a, y, b, axis === 'z' ? 0.36 : 0.22, 1.0, axis === 'z' ? 0.22 : 0.36, 0x16191a, p, 'plain');
    ch.signals.push({ x: a + Math.sin(face) * 0.125, y, z: b + Math.cos(face) * 0.125, face, axis, p });
  }
}
function car(ch, x, z, color, angle = 0, type = 'sedan') {
  const V = VEHICLES[type],
    side = Math.abs(Math.sin(angle)) > 0.5,
    w = side ? V.L : V.W,
    d = side ? V.W : V.L,
    p = part(ch, 'Parked ' + (type === 'suv' ? 'SUV' : type), x, V.H / 2, z, w, V.H, d, color, { kind: 'vehicle' });
  p.angle = angle;
  p.carColor = color;
  p.carType = type;
  ch.cars.push(p);
  for (const [k, m] of CARMATS)
    shape(ch, x, 0.02, z, 1, 1, 1, k === 'paint' ? color : 0xffffff, 'v_' + type + '_' + k, m, p, 0, angle);
}
const CARCOLORS = [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a, 0x3f6f8c, 0x6b2230];
// Whether a building or a yard stands within m metres of a place.
const onLane = (l, x, z, m) => {
  if (!l.ramp) return false;
  const r = onRamp((x - l.ramp.x) * l.ramp.sx, (z - l.ramp.z) * l.ramp.sz);
  return !!r && r.d < RAMP_WIDE + m;
};
const built = (l, x, z, m = 0.6) =>
  onLane(l, x, z, m) ||
  l.bs.some((b) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(z - b.z) < b.d / 2 + m) ||
  !!l.yards?.some((b) => Math.abs(x - b.x) < b.w / 2 && Math.abs(z - b.z) < b.d / 2) ||
  (!!l.cut && Math.abs(l.cut > 0 ? x - l.x - z + l.z : x - l.x + z - l.z) * Math.SQRT1_2 < BROAD + m);
function streetProps(ch, l) {
  const { x, z, theme } = l,
    r = ch.r,
    S = l.sides || {},
    lit = (sx, sz) => sx * sz !== l.cut && !l.inner?.(sx > 0 ? 0 : -1, sz > 0 ? 0 : -1);
  // Blocks further away have no lamp posts, but their streets are lit all the same.
  if (!ch.detail) {
    for (const sx of [-1, 1])
      for (const sz of [-1, 1]) {
        addLight(ch, x + sx * 18.97, 4.2, z + sz * 7.8);
        if (!lit(sx, sz)) continue;
        addLight(ch, ...mast(x + sx * 20.6, z + sz * 20.6, sx, sz));
        ch.lights.at(-1).dim = true;
      }
    return;
  }
  const q = rand(hash(l.ix, l.iz, 1234)),
    home = theme.kind === 'garden',
    ind = theme.kind === 'industrial';
  const types = ind
    ? ['van', 'pickup', 'truck', 'sedan']
    : home
      ? ['suv', 'hatch', 'sedan', 'pickup']
      : ['sedan', 'hatch', 'suv', 'sedan', 'taxi', 'van'];
  const parked = (px, pz, a) => {
    if (onLane(l, px, pz, 2.6)) return;
    const t = pick(q, types);
    car(
      ch,
      px,
      pz,
      t === 'taxi'
        ? 0xe0a81e
        : t === 'van' || t === 'truck'
          ? pick(q, [0xf0f0ec, 0xc9ccce, 0x27405c])
          : pick(q, CARCOLORS),
      a + (q() < 0.5 ? 0 : Math.PI),
      t,
    );
  };
  for (let sx of [-1, 1])
    for (let sz of [-1, 1]) {
      let tx = x + sx * 19.2,
        tz = z + sz * 14.6;
      if (!l.park && !built(l, tx, tz, 0.2) && !onLane(l, tx, tz, 1.6)) {
        tree(ch, tx, tz, range(r, 0.72, 1.13), home ? (r() < 0.5 ? 'autumn' : 'broad') : r() < 0.13 ? 'pine' : 'broad');
        box(ch, tx, 0.15, tz, 1.7, 0.04, 1.7, 0x5d4a38, null, 'concrete');
      }
      if (!built(l, x + sx * 20, z + sz * 7.8, 0.3))
        lamp(
          ch,
          x + sx * 20.0,
          z + sz * 7.8,
          (sx > 0 ? 0 : Math.PI) + (S[sx > 0 ? 'e' : 'w'] && S[sx > 0 ? 'e' : 'w'].kind === 'alley' ? Math.PI : 0),
        );
      // A signal stands at the corner for whoever comes towards it, if there is a street to come from.
      if (
        sx < 0
          ? sz > 0
            ? street('z', l.ix - 1, l.iz + 1)
            : street('x', l.iz - 1, l.ix - 1)
          : sz < 0
            ? street('z', l.ix, l.iz - 1)
            : street('x', l.iz, l.ix + 1)
      )
        if (!ringAt(l.ix + (sx > 0 ? 1 : 0), l.iz + (sz > 0 ? 1 : 0))) {
          const off = sx * sz === l.cut ? 8.6 : 0,
            a = x + sx * (20.6 - (sx * sz > 0 ? off : 0)),
            b = z + sz * (20.6 - (sx * sz < 0 ? off : 0));
          if (!built(l, a, b, 0.3)) traffic(ch, a, b, sx, sz);
        }
    }
  // Kerbside parking on all four sides, clear of the crossings.
  for (const s of [-1, 1]) {
    if (!S[s > 0 ? 'e' : 'w'])
      for (const t of [-10.5, -3.6, 3.3, 10.2]) if (q() < 0.52) parked(x + s * 22.25, z + t, 0);
    if (!S[s > 0 ? 's' : 'n'])
      for (const t of [-9.8, -2.6, 4.6, 11]) if (q() < 0.45) parked(x + t, z + s * 22.25, Math.PI / 2);
  }
  if (!l.park) {
    const on = (a, b, make, m) => {
      if (!built(l, a, b, m)) make(ch, a, b);
    };
    on(x + 19.6, z + 11.4, bin);
    on(x - 20.2, z + 11.3, hydrant);
    if (!l.civic) on(x - 13, z - 19.9, bin);
    on(x - 19.9, z + 3.5, (c, a, b) => bench(c, a, b, Math.PI / 2), 1);
    if (!home) on(x + 19.9, z - 3.2, (c, a, b) => bench(c, a, b, -Math.PI / 2), 1);
    const f = [
      () => {
        if (!S.s) shelter(ch, x + q() * 4 - 2, z + 20.0);
      },
      () => on(x + 9, z + 19.4, (c, a, b) => cart(c, a, b, q), 1),
      () => on(x - 9, z + 19.6, (c, a, b) => bikeRack(c, a, b, q), 1.2),
      () => on(x + 13.5, z + 19.9, postbox),
      () => on(x - 15.5, z + 19.9, news, 0.8),
      () => on(x + 20, z + 1, phone),
    ];
    f.forEach((h, i) => {
      if (q() < (home ? [0.2, 0.1, 0.5, 0.7, 0.2, 0] : [0.55, 0.5, 0.6, 0.6, 0.6, 0.3])[i]) h();
    });
    for (const s of [-1, 1])
      if (!S[s > 0 ? 'e' : 'w'])
        for (let i = 0; i < 4; i++)
          if (!onLane(l, x + s * 20.75, z - 12 + i * 7.2, 0.6)) meter(ch, x + s * 20.75, z - 12 + i * 7.2);
    if (!home && !l.civic && !l.ramp)
      for (let i = 0; i < 2; i++) {
        const a = x + (q() - 0.5) * 4;
        if (!built(l, a + (i ? 6.5 : -6.5), z - 18.6, 1)) dumpster(ch, a, z - 18.6, i, q);
      }
    if (ind && !built(l, x + 16, z - 19.6, 1.2)) for (let i = 0; i < 3; i++) cone(ch, x + 15 + i * 1.1, z - 19.6);
  }
}
const cyl = (ch, p, x, y, z, a, h, c, m = 'metal') => shape(ch, x, y, z, a, h, a, c, 'cyl', m, p);
function shelter(ch, x, z) {
  const p = part(ch, 'Bus shelter', x, 1.3, z - 0.6, 3.8, 2.6, 0.2, 0x33383b, { kind: 'prop' });
  p.window = true;
  for (const k of [-1.85, 1.85])
    for (const a of [-0.6, 0.5]) box(ch, x + k, 1.3, z + a, 0.08, 2.3, 0.08, 0x2b2f32, p, 'metal');
  box(ch, x, 2.5, z - 0.05, 4.1, 0.1, 1.6, 0x2b2f32, p, 'metal');
  box(ch, x, 1.35, z - 0.62, 3.6, 1.9, 0.03, 0xdff2f4, p, 'glass');
  shape(
    ch,
    x - 1.85,
    1.35,
    z - 0.1,
    1.12,
    1.68,
    1,
    poster(hash(coord(x) * 7, coord(z) * 5, 813) % 12),
    'pane',
    'posterlit',
    p,
    0,
    -Math.PI / 2,
  );
  box(ch, x + 0.3, 0.62, z - 0.35, 2.4, 0.06, 0.4, 0x9b7550, p, 'wood');
  for (const k of [-0.6, 0.3, 1.2]) ch.spots.push(outdoorSpot(x + k, z - 0.3, 0, 'wait', 0.62, 0.8, p));
  for (const k of [-0.9, 1.4]) ch.spots.push(outdoorSpot(x + k, z + 0.55, 0, 'phone', 0, 0, p));
  sign(ch, 'BUS · 14', x + 2.35, 2.5, z + 0.5, 0.8, 0.34, '#1d4f8c', '#ffffff');
  box(ch, x + 2.35, 1.35, z + 0.48, 0.06, 2.4, 0.06, 0x8c9194, p, 'metal');
}
function cart(ch, x, z, q) {
  const c = pick(q, [0xc8402c, 0x2f7a6a, 0xd9952a]),
    p = part(ch, 'Food cart', x, 1, z, 2.0, 2.0, 1.0, c, { kind: 'prop' });
  box(ch, x, 0.75, z, 2.0, 0.85, 0.95, c, p, 'plain');
  box(ch, x, 1.2, z, 2.1, 0.05, 1.05, 0xc9cdcf, p, 'chrome');
  for (const k of [-0.7, 0.7]) {
    shape(ch, x + k, 0.32, z + 0.42, 0.5, 0.08, 0.5, 0x17191b, 'cyl', 'rubber', p, Math.PI / 2);
    cyl(ch, p, x + k, 1.75, z, 0.04, 1.1, 0xc9cdcf, 'chrome');
  }
  for (let i = 0; i < 8; i++)
    box(ch, x - 1.14 + i * 0.325, 2.35, z, 0.325, 0.07, 1.7, i % 2 ? 0xf6f1e4 : c, p, 'fabric');
  for (let i = 0; i < 6; i++)
    shape(
      ch,
      x - 0.6 + i * 0.22,
      1.28,
      z + 0.1,
      0.09,
      0.09,
      0.24,
      pick(q, [0xc98a45, 0xb0502c, 0xe0c070]),
      'ball',
      'plain',
      p,
    );
  ch.spots.push(
    outdoorSpot(x, z - 0.85, 0, 'serve', 0, 0, p, { staff: true, role: 'Street food vendor' }),
    outdoorSpot(x - 0.3, z + 0.95, Math.PI, 'order', 0, 0, p),
    outdoorSpot(x + 1.6, z + 0.5, -1.2, 'eatStand', 0, 0, p),
  );
}
function bikeRack(ch, x, z, q) {
  const p = part(ch, 'Bike rack', x, 0.55, z, 3, 1.1, 1.7, 0x8c9194, { kind: 'prop' });
  for (let i = 0; i < 4; i++) {
    const a = x - 1.1 + i * 0.75;
    box(ch, a + 0.3, 0.55, z, 0.05, 0.8, 0.05, 0x8c9194, p, 'chrome');
    if (q() < 0.75) {
      const c = pick(q, [0xb0302a, 0x2a6aa0, 0x2f3336, 0x5a8a4a]),
        id = ch.key + ':' + i,
        gone = bikes.taken.has(id),
        e = [
          shape(ch, a, 0.155, z, 1, 1, 1, c, 'bike_paint', 'plain', p),
          shape(ch, a, 0.155, z, 1, 1, 1, 0xffffff, 'bike_trim', 'vtrim', p),
        ];
      for (const k of e) k.off = gone;
      (ch.bikes ||= []).push({ id, p, x: a, z, yaw: 0, color: new THREE.Color(c), e, gone });
    }
  }
}
function postbox(ch, x, z) {
  const p = part(ch, 'Post box', x, 0.8, z, 0.55, 1.3, 0.5, 0x2a4f8c, { kind: 'prop' });
  box(ch, x, 0.72, z, 0.54, 0.95, 0.48, 0x24508c, p, 'plain');
  shape(ch, x, 1.19, z, 0.48, 0.54, 0.48, 0x24508c, 'cyl', 'plain', p, 0, 0, Math.PI / 2);
  box(ch, x, 1.12, z + 0.245, 0.36, 0.05, 0.02, 0x101418, p, 'plain');
}
function news(ch, x, z) {
  const p = part(ch, 'News stand', x, 0.7, z, 1.6, 1.1, 0.5, 0xb03a2a, { kind: 'prop' });
  [0xb8402c, 0xe0a82c, 0x2f6a9c].forEach((c, i) => {
    box(ch, x - 0.52 + i * 0.52, 0.62, z, 0.46, 0.92, 0.42, c, p, 'plain');
    box(ch, x - 0.52 + i * 0.52, 0.8, z + 0.215, 0.36, 0.36, 0.01, 0xe9e6da, p, 'plain');
  });
  ch.spots.push(outdoorSpot(x, z + 0.9, Math.PI, 'browse', 0, 0, p));
}
function phone(ch, x, z) {
  const p = part(ch, 'Phone booth', x, 1.25, z, 0.95, 2.3, 0.95, 0xa8261f, { kind: 'prop' });
  for (const a of [-0.44, 0.44])
    for (const b of [-0.44, 0.44]) box(ch, x + a, 1.25, z + b, 0.09, 2.2, 0.09, 0xa8261f, p, 'plain');
  box(ch, x, 2.42, z, 1.02, 0.22, 1.02, 0xa8261f, p, 'plain');
  for (const a of [-0.45, 0.45]) box(ch, x + a, 1.3, z, 0.02, 1.8, 0.8, 0xffffff, p, 'glass');
}
function meter(ch, x, z) {
  const p = part(ch, 'Parking meter', x, 0.75, z, 0.16, 1.3, 0.16, 0x55595c, { kind: 'prop' });
  cyl(ch, p, x, 0.6, z, 0.05, 1.0, 0x55595c);
  box(ch, x, 1.22, z, 0.15, 0.28, 0.11, 0x3a3f42, p, 'metal');
}
function dumpster(ch, x, z, i, q) {
  x += i ? 6.5 : -6.5;
  const p = part(ch, 'Dumpster', x, 0.75, z, 1.9, 1.2, 1.1, 0x2f5b46, { kind: 'prop' });
  box(ch, x, 0.72, z, 1.9, 1.0, 1.1, 0x2f5b46, p, 'metal');
  box(ch, x, 1.27, z, 1.95, 0.07, 1.15, 0x1d2022, p, 'plain');
  for (let k = 0; k < 3; k++)
    shape(ch, x + 1.3 + k * 0.3, 0.4, z + (q() - 0.5) * 0.6, 0.5, 0.5, 0.5, 0x1b1d20, 'ball', 'plain', p);
}
function cone(ch, x, z) {
  const p = part(ch, 'Traffic cone', x, 0.45, z, 0.35, 0.6, 0.35, 0xe86a1c, { kind: 'prop' });
  shape(ch, x, 0.44, z, 0.3, 0.6, 0.3, 0xe86a1c, 'cone', 'plain', p);
  shape(ch, x, 0.46, z, 0.2, 0.1, 0.2, 0xf6f3ea, 'cyl', 'plain', p);
  box(ch, x, 0.17, z, 0.36, 0.04, 0.36, 0x1d2022, p, 'rubber');
}
function parkLife(ch, l) {
  const { x, z } = l,
    q = rand(hash(l.ix, l.iz, 777)),
    S = (dx, dz, yaw, act, o = {}) =>
      ch.spots.push({ ...outdoorSpot(x + dx, z + dz, yaw, act, 0, 0, null, o), y: o.y ?? 0.23 });
  for (const [a, b] of [
    [-9.5, 8.4],
    [-7.8, 8.7],
    [-8.7, 10.4],
  ])
    S(a, b, Math.atan2(-8.7 - a, 9.2 - b), 'chat');
  for (let i = 0; i < 4; i++) {
    S(7.2 + i * 1.7, 12.6, 0, 'yoga');
    box(
      ch,
      x + 7.2 + i * 1.7,
      0.24,
      z + 12.6,
      0.66,
      0.02,
      1.8,
      pick(q, [0x7a5aa0, 0x3a8a8a, 0xc0607a]),
      null,
      'rubber',
    );
  }
  S(9.8, 15.3, Math.PI, 'yoga', { staff: true, role: 'Yoga instructor' });
  S(-3.2, -9, 1.6, 'guitar', { staff: true, role: 'Busker', y: 0.19 });
  S(-1.2, -9.6, -1.6, 'watchStand', { y: 0.19 });
  S(-1.2, -8.2, -1.8, 'watchStand', { y: 0.19 });
  for (const [a, b, w] of [
    [2.8, 7.2, 2.6],
    [-6.9, 2.2, 1.9],
    [6.9, -2.6, -1.6],
  ])
    S(a, b, w, 'photo', { y: 0.19 });
  // Playground
  {
    const px = x - 12.4,
      pz = z - 10.2;
    let p = part(ch, 'Slide', px, 1.1, pz, 1.2, 2.0, 3.6, 0xd9402c, { kind: 'prop' });
    shape(ch, px, 1.05, pz + 0.6, 0.8, 0.07, 2.8, 0xe0a82c, 'box', 'plain', p, 0.62);
    for (const k of [-0.42, 0.42])
      shape(ch, px + k, 1.15, pz + 0.6, 0.06, 0.24, 2.8, 0xd9402c, 'box', 'plain', p, 0.62);
    box(ch, px, 1.78, pz - 0.95, 1, 0.08, 0.9, 0x2f6a9c, p, 'plain');
    for (const a of [-0.45, 0.45])
      for (const b of [-1.35, -0.55]) box(ch, px + a, 1.1, pz + b, 0.07, 1.9, 0.07, 0x2f6a9c, p, 'metal');
    for (let i = 0; i < 5; i++) box(ch, px, 0.42 + i * 0.3, pz - 1.42, 0.8, 0.05, 0.06, 0xe0a82c, p, 'metal');
    p = part(ch, 'Swings', px + 3.8, 1.2, pz - 0.6, 0.3, 2.2, 0.3, 0x2f6a9c, { kind: 'prop', solid: false });
    box(ch, px + 3.8, 2.35, pz - 0.6, 3, 0.08, 0.08, 0x2f6a9c, p, 'metal');
    for (const k of [-1.5, 1.5])
      for (const a of [-0.35, 0.35])
        shape(ch, px + 3.8 + k, 1.25, pz - 0.6 + a * 0.6, 0.07, 2.3, 0.07, 0x2f6a9c, 'box', 'metal', p, -a * 0.45);
    for (const k of [-0.7, 0.7]) {
      for (const c of [-0.2, 0.2]) box(ch, px + 3.8 + k + c, 1.5, pz - 0.6, 0.015, 1.65, 0.015, 0x8c9194, p, 'metal');
      box(ch, px + 3.8 + k, 0.68, pz - 0.6, 0.46, 0.04, 0.2, 0x1d2022, p, 'rubber');
      ch.spots.push({ ...outdoorSpot(px + 3.8 + k, pz - 0.6, 0, 'swing', 0.7, 0.9, p, { kid: true }), y: 0.2 });
    }
    S(-11, -7.4, 2.4, 'play2', { kid: true });
    S(-14.4, -8.6, 0.8, 'play2', { kid: true });
    S(-9.8, -6.6, 3.4, 'watchStand');
  }
  // Picnic tables
  for (const [a, b] of [
    [12.8, -9.5],
    [8.9, -11.8],
  ]) {
    const px = x + a,
      pz = z + b,
      p = part(ch, 'Picnic table', px, 0.6, pz, 1.9, 0.8, 1.7, 0x9b7550, { kind: 'prop' });
    box(ch, px, 0.96, pz, 1.9, 0.07, 0.8, 0xa9825a, p, 'wood');
    for (const k of [-1, 1]) {
      box(ch, px, 0.66, pz + k * 0.68, 1.9, 0.06, 0.3, 0xa9825a, p, 'wood');
      box(ch, px + k * 0.7, 0.58, pz, 0.08, 0.7, 1.4, 0x6b4a32, p, 'wood');
      for (const s of [-0.45, 0.45])
        ch.spots.push({ ...outdoorSpot(px + s, pz + k * 0.68, k < 0 ? 0 : Math.PI, 'eat', 0.5, -0.7, p), y: 0.19 });
    }
    for (let i = 0; i < 3; i++)
      shape(
        ch,
        px - 0.5 + i * 0.5,
        1.03,
        pz,
        0.2,
        0.07,
        0.2,
        pick(q, [0xf6f4ee, 0xd8432e, 0xe9b83a]),
        'cyl',
        'plain',
        p,
      );
  }
}
function park(ch, l) {
  let { x, z } = l,
    r = ch.r;
  if (l.hill) {
    buildHill(E, ch, l);
    return;
  }
  shape(ch, x, 0.157, z, LOT - 0.6, 1, LOT - 0.6, 0x8fa562, 'tile', 'grass');
  box(ch, x, 0.165, z, 8, 0.06, LOT - 0.8, 0xe2d1b4, null, 'pave');
  box(ch, x, 0.167, z, LOT - 0.8, 0.06, 8, 0xdbceb0, null, 'pave');
  for (let a of [-1, 1])
    for (let b of [-1, 1]) {
      let tx = x + a * 12.6,
        tz = z + b * 12.6;
      box(ch, tx, 0.18, tz, 13.8, 0.1, 13.8, 0x86a05a, null, 'grass');
      if (ch.detail) {
        tree(ch, tx + a * 2, tz + b * 2, 1.32, 'broad');
        tree(ch, tx - a * 2.6, tz - b * 2.9, 0.94, r() < 0.36 ? 'autumn' : 'broad');
        for (let i = 0; i < 6; i++) shrub(ch, tx - 4.5 + i * 1.8, tz + b * 5.4, 1.0);
        bench(ch, tx, z + b * 5.4, b === 1 ? 0 : Math.PI);
        bin(ch, tx + 4.5, z + b * 5.4);
        planter(ch, tx, tz - b * 4.9, 5.2, 1.2, 0, true);
      } else tree(ch, tx, tz, 1.15, 'broad');
    }
  // Landmark varieties: circular stepped fountain, a sculpture garden, or a clock tower.
  if (ch.detail) {
    if ((l.ix === 0 && l.iz === 0) || hash(l.ix, l.iz) % 3 === 0) {
      let p = part(ch, 'Stone fountain', x, 1.6, z, 11.1, 3.2, 11.1, 0xbcc9c4, { solid: false, kind: 'landmark' });
      p.collider = collider(ch, x, 0.55, z, 9.8, 1.1, 9.8, p);
      shape(ch, x, 0.28, z, 12, 0.24, 12, 0xa99f8c, 'cyl', 'concrete', p);
      shape(ch, x, 0.53, z, 10.8, 0.52, 10.8, 0xd6ccb7, 'cyl', 'concrete', p);
      shape(ch, x, 0.83, z, 10.1, 0.1, 10.1, 0x69c2cb, 'cyl', 'water', p);
      shape(ch, x, 1.28, z, 1.95, 1, 1.95, 0xbdbeb0, 'cyl', 'concrete', p);
      shape(ch, x, 2.1, z, 0.69, 1.9, 0.69, 0xc5bdac, 'cyl', 'concrete', p);
      shape(ch, x, 3.01, z, 3.75, 0.39, 3.75, 0xd5d0bd, 'cyl', 'concrete', p);
      shape(ch, x, 3.25, z, 3.4, 0.055, 3.4, 0x83d2d4, 'cyl', 'water', p);
      shape(ch, x, 3.49, z, 0.32, 0.58, 0.32, 0xe6e1cd, 'cyl', 'concrete', p);
      for (let i = 0; i < 16; i++) {
        let a = (i * Math.PI) / 8;
        shape(
          ch,
          x + Math.cos(a) * 1.78,
          2.13,
          z + Math.sin(a) * 1.78,
          0.056,
          1.72,
          0.056,
          0x9de7e8,
          'cyl',
          'water',
          p,
          Math.sin(a) * 0.25,
          0,
          Math.cos(a) * 0.25,
        );
      }
    } else if (hash(l.ix, l.iz) % 3 === 1) {
      let p = part(ch, 'Modern sculpture', x, 2.9, z, 5, 5.4, 4, 0xc59c63, { kind: 'landmark' });
      shape(ch, x, 0.25, z, 6, 0.4, 6, 0xcac5b4, 'cyl', 'concrete', p);
      for (let i = 0; i < 4; i++)
        shape(
          ch,
          x + Math.sin(i * 1.6) * 0.8,
          1.1 + i * 1.05,
          z,
          2.9,
          0.65,
          2.3,
          0xb99660,
          'box',
          'metal',
          p,
          0.12,
          i * 0.7,
          0.28,
        );
    } else {
      let p = part(ch, 'Clock tower', x, 4.8, z, 3.8, 9.6, 3.8, 0xc3aa86, { kind: 'landmark' });
      box(ch, x, 4.5, z, 3.4, 8.6, 3.4, 0xb5a086, p, 'brick');
      shape(ch, x, 9.3, z, 4.7, 2.2, 4.7, 0x678080, 'roof', 'roof', p);
      for (let s of [-1, 1]) {
        shape(ch, x, 7.1, z + s * 1.75, 1.65, 0.1, 1.65, 0xe5d8b9, 'cyl', 'plain', p, Math.PI / 2);
        box(ch, x, 7.45, z + s * 1.81, 0.055, 0.69, 0.055, 0x4b5756, p, 'metal');
        box(ch, x + 0.22, 7.1, z + s * 1.81, 0.45, 0.05, 0.06, 0x4b5756, p, 'metal');
      }
    }
    parkLife(ch, l);
    sign(ch, l.landmark.toUpperCase(), x - 5, 0.98, z + 19, 6.3, 0.71, '#345a56', '#f4e6cf');
    box(ch, x - 7.9, 0.55, z + 19.1, 0.19, 1.1, 0.19, 0x4f6c62, null, 'metal');
    box(ch, x - 2.1, 0.55, z + 19.1, 0.19, 1.1, 0.19, 0x4f6c62, null, 'metal');
    for (let s of [-1, 1]) {
      lamp(ch, x + s * 19, z + 4, s > 0 ? Math.PI : 0);
      lamp(ch, x + 4, z + s * 19, s > 0 ? -Math.PI / 2 : Math.PI / 2);
    }
    if (l.ix === 0 && l.iz === 0) {
      for (let s of [-1, 1]) {
        planter(ch, x + s * 6.4, z + 18.8, 4.3, 1.25, 0, true);
        planter(ch, x + s * 6.4, z - 18.8, 4.3, 1.25, 0, true);
      }
    }
  } else shape(ch, x, 0.42, z, 9.8, 0.72, 9.8, 0x83c3c7, 'cyl', 'water');
}
const GF = 4.35,
  FH = 3.4;
const segmentsOf = (len, style) => Math.max(3, Math.round(len / (style === 'glass' ? 3.1 : 3.5)));
// Floors you can see into (and that get real furnished rooms visible from the street).
const clearFloor = (b, f) => f === 0 || b.n <= 3;
const OPENING = {
  glass: [0, 0],
  loft: [1.75, 2.05],
  stone: [1.35, 2.15],
  color: [1.45, 1.85],
  garden: [1.55, 1.5],
  industrial: [2.7, 1.45],
};
// Only these entrances have automatic sliding doors. Every other door is opened by hand and is solid while shut.
const AUTOMATIC = ['hospital', 'grocery', 'hotel'];
// Double doors. Their leaves are entries of the 'Doorway' part, so damage and repair hide and restore them like any other piece.
// Hinged doors swing away from whoever opens them.
function hangDoor(ch, p, b, isX, s, [x, y, z], dw, hh, color, house) {
  const door = {
      p,
      x,
      y,
      z,
      isX,
      s,
      dw,
      house,
      slide: AUTOMATIC.includes(b.use),
      t: 0,
      hold: 0,
      dir: -1,
      open: false,
      stay: false,
      leaves: [],
      c: aabb(x, y + hh / 2, z, isX ? 0.12 : dw, hh, isX ? dw : 0.12),
    },
    W = dw / 2 - 0.015,
    H = hh - 0.09,
    mid = 0.05 + H / 2;
  // q: distance from the hinge, h: height above the step, then width, height and thickness.
  const add = (k, q, h, w, t, d, c, m, grip = false) =>
    door.leaves.push({ k, q, h, w, t, d, grip, e: shape(ch, x, y + h, z, w, t, d, c, 'door', m, p) });
  for (const k of [-1, 1]) {
    if (house) {
      add(k, W / 2, mid, W, H, 0.06, color, 'wood');
      for (const v of [0.27, 0.7]) add(k, W / 2, 0.05 + H * v, W * 0.66, H * 0.3, 0.085, color, 'wood');
      add(k, W - 0.09, 1.08, 0.05, 0.16, 0.17, 0xc9a44e, 'metal', true);
      add(k, W / 2, 0.14, W - 0.1, 0.16, 0.075, 0xc9a44e, 'metal');
      if (k > 0) add(k, W / 2, 1.12, 0.26, 0.06, 0.1, 0xc9a44e, 'metal');
    } else {
      add(k, W / 2, mid, W - 0.08, H - 0.08, 0.03, 0xd8f0f2, 'glass');
      for (const q of [0.03, W - 0.03]) add(k, q, mid, 0.06, H, 0.055, color, 'metal');
      for (const h of [0.12, H]) add(k, W / 2, h, W - 0.12, h < 1 ? 0.14 : 0.1, 0.055, color, 'metal');
      add(k, W - 0.14, 1.15, 0.035, 0.7, 0.14, 0xc4c8ca, 'metal', true);
      add(k, W / 2, 0.28, W - 0.14, 0.2, 0.06, 0xb0b5b7, 'metal');
    }
  }
  poseDoor(door);
  ch.doors.push(door);
}
// Roller shutter: sections run up inside the wall above the opening. Its collider is the whole panel, ignored while the shutter is up.
function hangShutter(ch, p, b, s, [x, y, z], seg, h, color) {
  const o = {
      p,
      x,
      y,
      z,
      isX: false,
      s,
      dw: seg - 0.2,
      shutter: true,
      h,
      t: 0,
      hold: 0,
      open: false,
      stay: false,
      leaves: [],
    },
    n = 8,
    H = 3.44 / n;
  const add = (u, h, v, w, t, d, c, m) =>
    o.leaves.push({ u, h, v, w, t, d, e: shape(ch, x + u, y + h, z + s * v, w, t, d, c, 'door', m, p) });
  for (let i = 0; i < n; i++) add(0, (i + 0.5) * H, -0.05, seg - 0.24, H, i % 2 ? 0.1 : 0.085, color, 'corrugated');
  for (let k = 0; k < 3; k++) add(-seg * 0.27 + k * seg * 0.27, 5.5 * H, 0.005, 0.5, 0.3, 0.05, 0x1a2226, 'cglass');
  add(0, 0.05, -0.05, seg - 0.26, 0.1, 0.14, 0x2b2f32, 'metal');
  add(0, 0.32, 0.02, 0.42, 0.05, 0.08, 0xc4c8ca, 'metal');
  p.collider.door = o;
  collider(ch, x, y + h - 0.45, z, seg, 0.9, 0.34, p);
  poseDoor(o);
  ch.doors.push(o);
}
function poseDoor(o) {
  const e = o.t * o.t * (3 - 2 * o.t),
    a = o.slide ? 0 : e * 1.5,
    ca = Math.cos(a),
    sa = Math.sin(a),
    visible = activePart(o.p);
  for (const l of o.leaves) {
    if (o.shutter) {
      dummy.position.set(o.x + l.u, o.y + Math.min(l.h + e * 3.36, o.h - 0.45), o.z + o.s * l.v);
      dummy.rotation.set(0, 0, 0);
    } else {
      // u runs along the wall, v points out of the building.
      const du = -l.k * ca,
        dv = o.dir * sa,
        u = l.k * (o.dw / 2 - 0.01) + du * l.q + (o.slide ? l.k * e * (o.dw / 2 - 0.08) : 0),
        v = (o.slide ? -0.225 : -0.08) + dv * l.q;
      dummy.position.set(o.x + (o.isX ? o.s * v : u), o.y + l.h, o.z + (o.isX ? u : o.s * v));
      dummy.rotation.set(0, o.isX ? Math.atan2(-du, o.s * dv) : Math.atan2(-o.s * dv, du), 0);
    }
    dummy.scale.set(l.w, l.t, l.d);
    dummy.updateMatrix();
    l.e.matrix.copy(dummy.matrix);
    const mesh = l.e.batch.mesh;
    if (mesh) {
      mesh.setMatrixAt(l.e.index, visible && !l.e.broken ? l.e.matrix : ZERO);
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
}
// A point relative to a door: [along the wall, out of the building].
const doorSide = (o, x, z) => (o.isX ? [z - o.z, (x - o.x) * o.s] : [x - o.x, (z - o.z) * o.s]);
const doorShut = (o) => !o.slide && o.t < (o.shutter ? 0.62 : 0.45) && activePart(o.p);
function openDoor(o, from, stay = false) {
  if (!o.open && o.t === 0) o.dir = doorSide(o, from.x, from.z)[1] > 0 ? -1 : 1;
  if (!o.open) {
    doorSound(o, true);
    from === player ? reachFor(o) : hands.door(o, from);
  }
  o.open = true;
  o.stay = stay;
  o.hold = stay ? 0 : 2.5;
}
function closeDoor(o) {
  if (o.open) doorSound(o, false);
  o.open = o.stay = false;
  o.hold = 0;
}
function doorSound(o, open) {
  if (started && Math.abs(player.y - o.y) < 2 && Math.hypot(player.x - o.x, player.z - o.z) < 9)
    sound(o.shutter ? 'shutter' : open ? (o.slide ? 'doorSlide' : 'doorOpen') : 'doorClose');
}
// The hand-operated door in front of the player.
function findDoor() {
  if (vehicle) return null;
  const fx = -Math.sin(player.yaw),
    fz = -Math.cos(player.yaw);
  let hit = null,
    best = 2.6;
  for (const ch of localChunks())
    for (const o of ch.doors) {
      if (o.slide || !activePart(o.p) || Math.abs(player.y - o.y) > 1.2) continue;
      const [u] = doorSide(o, player.x, player.z),
        k = THREE.MathUtils.clamp(u, -o.dw / 2 + 0.3, o.dw / 2 - 0.3),
        dx = o.x + (o.isX ? 0 : k) - player.x,
        dz = o.z + (o.isX ? k : 0) - player.z,
        d = Math.hypot(dx, dz);
      if (d < best && (d < 0.35 || (dx * fx + dz * fz) / d > 0.6)) {
        best = d;
        hit = o;
      }
    }
  return hit && { o: hit, d: best };
}
// What E does at a door. An open door gives way to people, lifts and cars that are also in reach.
function doorInReach(who, lift, car) {
  const h = findDoor();
  return h && !(who && (h.o.open || who.dist < h.d)) && !(h.o.open && (lift || car)) ? h.o : null;
}
// Does this resident's route lead through the doorway?
function headsThrough(p, o) {
  let [u, v] = doorSide(o, p.x, p.z);
  const route = p.path ? p.path.slice(p.i, p.i + 3) : p.state === 'hunt' ? [[player.x, player.z]] : [];
  for (const q of route) {
    const [a, b] = doorSide(o, q[0], q[1]);
    if (v * b < 0 && Math.abs(u + ((a - u) * v) / (v - b)) < o.dw / 2 + 0.15) return true;
    u = a;
    v = b;
  }
  return false;
}
function doorsUpdate(dt) {
  const folk = life.people.filter((p) => p.y < 1.5 || p.soldier),
    walks = (p) => p.state === 'walk' || p.state === 'hunt' || (p.soldier && p.v > 0.1);
  for (const ch of localChunks())
    for (const o of ch.doors) {
      if (!activePart(o.p)) continue;
      const near = (q, r) => (q.x - o.x) ** 2 + (q.z - o.z) ** 2 < r * r,
        you = !vehicle && Math.abs(player.y - o.y) < 2;
      if (o.slide) {
        const by = you && near(player, 3.2) ? player : folk.find((p) => near(p, walks(p) ? 2.1 : 1));
        if (by) {
          openDoor(o, by);
          o.hold = 0.7;
        }
      } else if (!o.shutter) {
        const by = folk.find(
          (p) =>
            walks(p) &&
            near(p, p.state === 'hunt' ? 3 : 2.2) &&
            (p.soldier ? near(p, 1.7) && Math.abs(p.y - o.y) < 2 : headsThrough(p, o)),
        );
        if (by && !o.stay) openDoor(o, by);
      }
      // Never shut on somebody, and never leave the player stuck in a door that was just repaired.
      const inWay = (q) => {
          const [u, v] = doorSide(o, q.x, q.z);
          return Math.abs(u) < o.dw / 2 + 0.3 && Math.abs(v) < (o.slide || o.shutter ? 0.7 : 1.25);
        },
        parked = o.shutter && [vehicle, parkedVehicle].some((c) => c && near(c, 3.4)),
        busy = parked || (you && inWay(player)) || folk.some(inWay);
      if (you && doorShut(o) && !o.open && overlap(o.shutter ? o.p.collider : o.c, player.x, player.y, player.z, 0.2))
        openDoor(o, player);
      if (o.open && !o.stay && !busy && (o.hold -= dt) <= 0) closeDoor(o);
      const rate = o.open ? (o.shutter ? 0.62 : 2.8) : busy ? 0 : o.shutter ? -0.62 : -1.6,
        t = THREE.MathUtils.clamp(o.t + dt * rate, 0, 1);
      if (t === o.t) continue;
      o.t = t;
      poseDoor(o);
      if ((o.house || o.shutter) && (t === 0 || t === 1) && near(player, 40)) renderer.shadowMap.needsUpdate = true;
    }
}
function facade(ch, b, f, side, coord, len, py, h) {
  const isX = side === 'e' || side === 'w',
    s = side === 'e' || side === 's' ? 1 : -1,
    r = ch.r,
    segments = segmentsOf(len, b.style),
    seg = len / segments,
    doorIndex = Math.floor(segments / 2),
    house = b.use === 'house',
    style = b.style;
  const mat =
      style === 'loft' || (style === 'garden' && b.variant % 3 === 1)
        ? 'brickwall'
        : style === 'industrial'
          ? 'cladding'
          : style === 'stone'
            ? 'limestone'
            : 'stucco',
    wall = b.color,
    trim = b.trim,
    faceY = { s: 0, n: Math.PI, e: Math.PI / 2, w: -Math.PI / 2 }[side],
    clear = clearFloor(b, f);
  const position = (along, high, depth) =>
    isX ? [coord + s * depth, high, b.z + along] : [b.x + along, high, coord + s * depth];
  // Turned so that the piece's own +z looks outwards: only that side is weathered (outer() in gfx.js).
  const piece = (u, v, depth, w, y, d, c, p, m = mat, g = 'box') => {
    let [x, yy, z] = position(u, v, depth);
    shape(ch, x, yy, z, w, y, d, c, g, m === 'concrete' ? 'ledge' : m, p, 0, faceY);
  };
  for (let i = 0; i < segments; i++) {
    const u = (i + 0.5) * seg - len / 2,
      [px, , pz] = position(u, 0, 0),
      w = isX ? 0.34 : seg + 0.016,
      d = isX ? seg + 0.016 : 0.34;
    const door = f === 0 && i === doorIndex && (side === 's' || (side === 'w' && style !== 'garden')),
      bay =
        f === 0 && side === 's' && !door && (b.use === 'fire' || b.use === 'garage') && Math.abs(i - doorIndex) <= 1;
    const p = part(
      ch,
      door ? 'Doorway' : f === 0 ? 'Storefront facade' : 'Facade panel',
      px,
      py + h / 2,
      pz,
      w,
      h,
      d,
      wall,
      { b, level: f, support: f === 0, solid: !door },
    );
    p.window = !house || !door;
    p.inside = { isX, s, seg, ww: Math.min(2.0, seg * 0.7) + 0.14, lo: 0, hi: 2.75, door: true }; // the opening as seen from the room, for rooms.js
    if (door) {
      const dw = Math.min(2.0, seg * 0.7),
        hh = 2.75,
        sw = (seg - dw) / 2,
        leaf = house ? [0x7a2f2a, 0x2f4a63, 0x3f5a46, 0x6b4a32][b.variant % 4] : 0x23282b;
      for (const k of [-1, 1]) {
        piece(u + k * (dw / 2 + sw / 2), py + hh / 2, 0, sw, hh, 0.36, wall, p, mat);
        const [xx, yy, zz] = position(u + k * (dw / 2 + sw / 2), py + hh / 2, 0);
        collider(ch, xx, yy, zz, isX ? 0.36 : sw, hh, isX ? sw : 0.36, p);
        piece(u + k * (dw / 2 + 0.02), py + hh / 2, 0.15, 0.11, hh, 0.2, trim, p, 'metal');
      }
      hangDoor(ch, p, b, isX, s, position(u, py, 0), dw, hh, leaf, house);
      if (!house)
        for (const k of [-1, 1]) {
          piece(u + k * (dw / 2 + 0.3), py + 2.22, 0.27, 0.13, 0.32, 0.14, 0xfff0d0, p, 'glow');
          piece(u + k * (dw / 2 + 0.3), py + 2.41, 0.27, 0.17, 0.05, 0.18, 0x24292b, p, 'metal');
        }
      piece(u, py + hh + (h - hh) / 2, 0, seg, h - hh, 0.36, wall, p, mat);
      if (house || style === 'glass' || style === 'industrial')
        piece(u, py + hh, 0.2, dw + 0.22, 0.13, 0.25, trim, p, 'concrete');
      else {
        piece(u, py + hh + 0.06, 0.27, dw + 0.62, 0.26, 0.36, trim, p, 'concrete', 'm_crown');
        for (const k of [-1, 1])
          piece(u + k * (dw / 2 + 0.14), py + hh - 0.21, 0.25, 0.15, 0.36, 0.24, trim, p, 'concrete', 'm_bracket');
      }
      if (!house) {
        piece(u + dw / 2 + 0.3, py + 1.34, 0.19, 0.13, 0.24, 0.05, 0xb9bec0, p, 'metal');
        for (let k = 0; k < 3; k++)
          piece(u + dw / 2 + 0.3, py + 1.29 + k * 0.055, 0.22, 0.06, 0.022, 0.02, 0x22282b, p, 'plain');
      }
      piece(u, py + 0.02, 0.35, dw + 0.3, 0.05, 0.9, 0x3a3d3f, p, 'rubber');
      const S = USES[b.use].sign;
      if (S) {
        const sw2 = Math.min(6.2, seg * 1.75),
          out = b.n === 1 ? 0.68 : 0.46;
        /* in front of the cornice or the band */ if (side === 'w' || (side === 's' && b.use !== 'theatre'))
          piece(u, py + h - 0.42, out / 2 + 0.04, sw2 + 0.1, 0.76, out - 0.1, 0x24292b, p, 'metal');
        if (side === 's' && b.use !== 'theatre')
          sign(ch, b.name, px, py + h - 0.42, pz + out, sw2, 0.66, S[0], S[1], 0, p);
        else if (side === 'w') sign(ch, b.name, px - out, py + h - 0.42, pz, sw2, 0.66, S[0], S[1], -Math.PI / 2, p);
        if (side === 's' && b.use === 'theatre')
          sign(ch, b.name, px, 4.0, pz + 2.16, 5.2, 0.72, '#fff3d6', '#6a1420', 0, p);
      }
      piece(u, py + h - 0.06, 0.2, seg + 0.018, 0.14, 0.22, trim, p, 'concrete');
      continue;
    }
    if (bay) {
      p.inside = null;
      piece(u, py + h - 0.45, 0, seg, 0.9, 0.34, wall, p, mat);
      hangShutter(ch, p, b, s, position(u, py, 0), seg, h, b.use === 'fire' ? 0xa3201b : 0xb9bec0);
      for (const k of [-1, 1]) piece(u + k * (seg / 2 - 0.06), py + 1.72, 0.05, 0.14, 3.5, 0.36, trim, p, 'metal');
      continue;
    }
    // The opening: [width, height, centre height]
    let [ww, wh] = OPENING[style],
      cy;
    if (f === 0 && !house) {
      ww = seg - 0.44;
      wh = style === 'industrial' ? 1.5 : 2.75;
      cy = style === 'industrial' ? 2.55 : 1.92;
    } else if (style === 'glass') {
      ww = seg - 0.12;
      wh = h - 0.62;
      cy = h / 2 + 0.18;
    } else {
      ww = Math.min(ww, seg - 0.7);
      cy = (f === 0 ? 0.95 : 0.85) + wh / 2;
    }
    if (f === 0 && house) [ww, wh, cy] = [Math.min(1.9, seg - 0.8), 1.65, 1.75];
    p.inside = { isX, s, seg, ww, lo: cy - wh / 2, hi: cy + wh / 2, door: false };
    const lo = cy - wh / 2,
      hi = h - (cy + wh / 2),
      Y = py + cy,
      frame =
        style === 'loft' || style === 'industrial'
          ? 0x24292b
          : style === 'garden' || style === 'color'
            ? 0xf1ede2
            : 0x3c474b;
    if (lo > 0.02)
      piece(
        u,
        py + lo / 2,
        0,
        seg + 0.01,
        lo,
        0.34,
        style === 'glass' && f > 0 ? trim : wall,
        p,
        style === 'glass' && f > 0 ? 'metal' : mat,
      );
    piece(
      u,
      py + h - hi / 2,
      0,
      seg + 0.01,
      hi,
      0.34,
      style === 'glass' && f > 0 ? trim : wall,
      p,
      style === 'glass' && f > 0 ? 'metal' : mat,
    );
    if (style !== 'glass' || f === 0)
      for (const k of [-1, 1])
        piece(u + k * (ww / 2 + (seg - ww) / 4), Y, 0, (seg - ww) / 2 + 0.005, wh, 0.34, wall, p, mat);
    if (clear) {
      piece(u, Y, 0.02, ww, wh, 0.03, 0xeaf6f6, p, 'glass');
    } else {
      const [x, yy, z] = position(u, Y, 0.03);
      shape(ch, x, yy, z, ww, wh, 1, 0xffffff, 'pane', 'window', p, 0, faceY);
    }
    const fw = style === 'glass' ? 0.07 : 0.085;
    if (style === 'glass' && f > 0) {
      piece(u - seg / 2, py + h / 2, 0.16, 0.09, h, 0.14, trim, p, 'metal');
    } else {
      for (const k of [-1, 1]) {
        piece(u + k * (ww / 2 - fw / 2), Y, 0.05, fw, wh, 0.1, frame, p, 'metal');
        piece(u, Y + k * (wh / 2 - fw / 2), 0.05, ww, fw, 0.1, frame, p, 'metal');
      }
      if (f > 0 || house) {
        const n = p.entries.length;
        piece(u, Y + (house ? 0 : 0.12), 0.05, ww, 0.05, 0.07, frame, p, 'metal');
        if (ww > 1.5) piece(u, Y, 0.05, 0.05, wh, 0.07, frame, p, 'metal');
        for (const e of p.entries.slice(n)) e.bar = true;
      } else {
        piece(u, Y + wh * 0.27, 0.05, ww, 0.05, 0.08, frame, p, 'metal');
        if (style === 'industrial')
          for (const k of [-0.25, 0.25]) piece(u + k * ww, Y, 0.05, 0.05, wh, 0.07, frame, p, 'metal');
      }
      piece(u, py + lo - 0.05, 0.22, ww + 0.24, 0.13, 0.27, trim, p, 'concrete', 'm_sill');
    }
    if (f > 0 && (style === 'stone' || style === 'loft' || (style === 'color' && b.variant % 2 === 0))) {
      if (style === 'stone') piece(u, Y + wh / 2 + 0.14, 0.25, ww + 0.5, 0.24, 0.26, trim, p, 'concrete', 'm_crown');
      else piece(u, Y + wh / 2 + 0.12, 0.19, ww + 0.3, 0.22, 0.12, trim, p, 'concrete', 'm_stone');
    }
    if (style === 'garden' && !isX)
      for (const k of [-1, 1])
        piece(
          u + k * (ww / 2 + 0.22),
          Y,
          0.2,
          0.4,
          wh + 0.05,
          0.06,
          [0x3f5a46, 0x2f4a63, 0x7a3a30, 0x4a4038, 0x5d6f6a][b.variant],
          p,
          'wood',
          'm_louver',
        );
    if ((style === 'stone' || style === 'loft') && (f === 0 || i % 2 === 0))
      piece(u - seg / 2, py + h / 2, 0.2, 0.34, h, 0.18, f === 0 ? trim : wall, p, f === 0 ? 'concrete' : mat);
    if ((style === 'stone' || style === 'loft') && f === 0) {
      piece(u - seg / 2, py + 0.21, 0.23, 0.44, 0.42, 0.22, trim, p, 'concrete', 'm_stone');
      piece(u - seg / 2, py + h - 0.27, 0.26, 0.5, 0.24, 0.3, trim, p, 'concrete', 'm_crown');
    }
    // Lived-in details: flower boxes, balconies, window air conditioners, fire escapes.
    const flat = f > 0 && USES[b.use].upper === 'flat',
      x = r();
    if (flat && side === 's' && x < 0.34) {
      const [ax, ay, az] = position(u, py + lo + 0.06, 0.42);
      box(ch, ax, ay, az, isX ? 0.24 : ww, 0.2, isX ? ww : 0.24, 0x7a4a34, p, 'wood');
      for (let k = 0; k < 3; k++)
        shape(
          ch,
          ax + (isX ? 0 : (k - 1) * ww * 0.3),
          ay + 0.2,
          az + (isX ? (k - 1) * ww * 0.3 : 0),
          0.55,
          0.42,
          0.45,
          0x5f8a42,
          'sphere',
          'leaf',
          p,
        );
      for (let k = 0; k < 5; k++)
        shape(
          ch,
          ax + (isX ? 0 : (k - 2) * ww * 0.2),
          ay + 0.34,
          az + 0.08,
          0.09,
          0.09,
          0.09,
          [0xe04a5a, 0xf0c040, 0xffffff][b.variant % 3],
          'ball',
          'plain',
          p,
        );
    } else if (flat && style !== 'glass' && (side === 'e' || side === 'w' || side === 'n') && x < 0.3) {
      piece(u, py + lo + 0.24, 0.3, 0.62, 0.42, 0.5, 0xd6d8d4, p, 'metal');
      piece(u, py + lo + 0.24, 0.555, 0.5, 0.3, 0.01, 0x5a6063, p, 'plain');
    }
    if (
      f > 0 &&
      (flat || b.use === 'hotel') &&
      style !== 'loft' &&
      side === 's' &&
      (i + b.variant) % 2 === 1 &&
      x > 0.34
    ) {
      piece(u, py + 0.06, 0.8, seg - 0.3, 0.14, 1.25, 0xc4bfb2, p, 'concrete');
      for (const k of [-1, 1])
        piece(u + k * (seg * 0.5 - 0.55), py - 0.22, 0.52, 0.18, 0.44, 0.74, 0xc4bfb2, p, 'concrete', 'm_bracket');
      piece(u, py + 1.06, 1.38, seg - 0.3, 0.06, 0.06, 0x2b2f32, p, 'metal');
      for (let k = 0; k < 7; k++)
        piece(u - (seg - 0.4) / 2 + (k * (seg - 0.4)) / 6, py + 0.58, 1.38, 0.03, 0.95, 0.03, 0x2b2f32, p, 'metal');
      for (const k of [-1, 1]) piece(u + (k * (seg - 0.34)) / 2, py + 1.06, 0.8, 0.05, 0.06, 1.2, 0x2b2f32, p, 'metal');
    }
    if (style === 'loft' && f > 0 && side === 'e' && (i === 1 || i === 2)) {
      piece(u, py + 0.02, 0.85, seg, 0.06, 1.2, 0x23282a, p, 'metal');
      for (const q of [0.5, 1.0]) piece(u, py + q, 1.43, seg, 0.035, 0.035, 0x23282a, p, 'metal');
      for (let k = 0; k < 4; k++)
        piece(u - seg / 2 + (k * seg) / 3, py + 0.5, 1.43, 0.03, 1, 0.03, 0x23282a, p, 'metal');
      if (i === 1 && f < b.n) {
        const [ax, ay, az] = position(u + seg * 0.45, py - h / 2 + 0.05, 0.95);
        shape(ch, ax, ay, az, 0.55, 0.05, h * 1.22, 0x23282a, 'box', 'metal', p, -0.96);
      }
    }
    piece(
      u,
      py + h - 0.08,
      0.2,
      seg + 0.018,
      style === 'glass' ? 0.1 : 0.16,
      style === 'glass' ? 0.08 : 0.16,
      trim,
      p,
      style === 'glass' ? 'metal' : 'concrete',
      style === 'glass' ? 'box' : 'm_band',
    );
    if (f === 0 && !house) piece(u, py + 0.14, 0.21, seg, 0.28, 0.13, trim, p, 'concrete', 'm_sill');
    if (!house || f > 0)
      trimFacade(b, f, i, { style, seg, segments, len, py, h, u, Y, ww, wh, trim, wall, mat, p, piece, side });
  }
}
// Relief on the outside of one segment. It only adds pieces to a part that exists already, and draws no random numbers, so layouts and saved damage stay as they are.
function trimFacade(b, f, i, { style, seg, segments, len, py, h, u, Y, ww, wh, trim, wall, mat, p, piece, side }) {
  const top = f === b.n - 1,
    last = i === segments - 1,
    v = b.variant;
  if (top && style !== 'glass' && style !== 'garden') {
    piece(u, py + h - 0.24, 0.38, seg + 0.018, 0.34, 0.48, trim, p, 'concrete', 'm_crown');
    const n = style === 'stone' ? 3 : style === 'loft' ? 5 : style === 'color' && v % 2 ? 3 : 0;
    for (let k = 0; k < n; k++)
      piece(
        u - seg / 2 + ((k + 0.5) * seg) / n,
        py + h - 0.56,
        0.29,
        style === 'loft' ? 0.22 : 0.17,
        style === 'loft' ? 0.3 : 0.38,
        0.28,
        style === 'loft' ? wall : trim,
        p,
        style === 'loft' ? mat : 'concrete',
        style === 'loft' ? 'box' : 'm_bracket',
      );
  }
  if (f > 0 && style === 'stone') {
    for (const k of [-1, 1])
      piece(u + k * (ww / 2 + 0.1), Y, 0.2, 0.2, wh + 0.04, 0.11, trim, p, 'concrete', 'm_casing');
    piece(u, Y + wh / 2 + 0.15, 0.3, 0.28, 0.4, 0.26, trim, p, 'concrete', 'm_key');
    for (const k of [-1, 1])
      piece(
        u + k * (ww / 2 - 0.02),
        py + (Y - py) - wh / 2 - 0.18,
        0.22,
        0.13,
        0.18,
        0.16,
        trim,
        p,
        'concrete',
        'm_bracket',
      );
  }
  if (f > 0 && style === 'loft' && v % 2)
    piece(u, Y + wh / 2 + 0.14, 0.24, 0.26, 0.34, 0.16, trim, p, 'concrete', 'm_key');
  if (f > 0 && style === 'color' && v % 2)
    piece(u, Y + wh / 2 + 0.1, 0.25, ww + 0.38, 0.16, 0.26, trim, p, 'concrete', 'm_crown');
  if (style === 'garden') piece(u, Y + wh / 2 + 0.09, 0.2, ww + 0.26, 0.14, 0.08, 0xf1ede2, p, 'wood');
  // Corner stones, long and short in turn.
  if (f > 0 && (style === 'stone' || (style === 'color' && v % 2 === 0)))
    for (const k of [i === 0 ? -1 : 0, last ? 1 : 0])
      if (k)
        for (let j = 0; j < 4; j++) {
          const w = j % 2 ? 0.62 : 0.4;
          piece(
            k * (len / 2 - w / 2 + 0.17),
            py + ((j + 0.5) * h) / 4,
            0.21,
            w,
            h / 4 - 0.04,
            0.1,
            style === 'stone' ? trim : wall,
            p,
            'concrete',
            'm_stone',
          );
        }
  if (style === 'glass' && f > 0) {
    const n = p.entries.length;
    piece(u, Y, 0.06, 0.05, wh, 0.07, trim, p, 'metal');
    piece(u, Y + wh * 0.3, 0.06, ww, 0.05, 0.07, trim, p, 'metal');
    for (const e of p.entries.slice(n)) e.bar = true;
    if (v % 2 === 0) piece(u - seg / 2, py + h / 2, 0.3, 0.06, h, 0.26, trim, p, 'metal');
  }
  if (style === 'industrial') piece(u - seg / 2, py + h / 2, 0.22, 0.24, h, 0.16, trim, p, 'metal');
  // A rain pipe near the back corner of the long sides.
  if ((side === 'e' || side === 'w') && i === 0 && style !== 'glass') {
    piece(u - seg / 2 + 0.62, py + h / 2, 0.27, 0.11, h, 0.11, 0x3d4344, p, 'metal');
    piece(u - seg / 2 + 0.62, py + h * 0.62, 0.25, 0.19, 0.07, 0.16, 0x3d4344, p, 'metal');
  }
}
// Rooms are built only when the player is close. IDs are namespaced per floor, so damage survives rebuilding.
function furnishFloor(ch, b, f) {
  b.rooms[f] = { pending: true };
  const bi = ch.buildings.indexOf(b),
    set = b.setback(f),
    y = b.floors[f],
    h = f === 0 ? GF : FH,
    slabPart = f > 0 ? b.parts.find((p) => p.kind === 'slab' && Math.abs(p.y - (y - 0.12)) < 0.2) : null;
  if (slabPart && !slabPart.alive) {
    b.rooms[f] = null;
    return;
  }
  const base = ch.batches,
    proxy = set === 1 ? b : Object.assign(Object.create(b), { w: b.w * set, d: b.d * set });
  ch.batches = new Map();
  ch.ns = 'r' + bi + '.' + f + '.';
  ch.nsCount = 0;
  const spots = E.flat?.mine(b, f)
      ? E.flat.build(ch, b, f, y, h, slabPart)
      : b.fit
        ? b.fit()
        : furnish(E, ch, proxy, f, y, h, slabPart),
    group = new THREE.Group();
  buildMeshes(ch, ch.batches, group, false);
  ch.group.add(group);
  const room = { ch, b, f, y, h, spots, group, batches: ch.batches, nav: null };
  ch.batches = base;
  ch.ns = '';
  ch.sub.push(room);
  b.rooms[f] = room;
  ch.nav = f === 0 ? null : ch.nav;
  life.populate(room);
}
let roomClock = 0;
function roomsUpdate(dt, all = false) {
  roomClock -= dt;
  if (roomClock > 0 && !all) return;
  roomClock = 0.12;
  const todo = [];
  for (const ch of localChunks())
    for (const b of ch.buildings) {
      const dx = Math.max(0, Math.abs(player.x - b.x) - b.w / 2),
        dz = Math.max(0, Math.abs(player.z - b.z) - b.d / 2),
        d = Math.hypot(dx, dz),
        inside = d < 1.5;
      for (let f = 0; f < b.n; f++) {
        const near = inside && Math.abs(player.y - b.floors[f]) < 4.2,
          want = near || (clearFloor(b, f) && d < 34),
          R = b.rooms[f];
        if (R?.group) R.group.visible = near || (clearFloor(b, f) && d < 46);
        else if (want && !R && !b.collapsing) todo.push([near ? -1 : d + f * 3, ch, b, f]);
      }
    }
  todo.sort((a, b) => a[0] - b[0]);
  for (const t of all ? todo : todo.slice(0, 1)) furnishFloor(t[1], t[2], t[3]);
}
function simpleBuilding(ch, b) {
  const h = GF + (b.n - 1) * FH,
    mat = 'far' + b.style;
  if (b.style === 'glass' && b.n >= 7) {
    const base = GF + (Math.floor(b.n * 0.54) - 1) * FH,
      top = FH * 2,
      mid = h - base - top;
    box(ch, b.x, 0.13 + base / 2, b.z, b.w, base, b.d, b.trim, null, mat);
    box(ch, b.x, 0.13 + base + mid / 2, b.z, b.w * 0.83, mid, b.d * 0.83, b.trim, null, mat);
    box(ch, b.x, 0.13 + h - top / 2, b.z, b.w * 0.64, top, b.d * 0.64, b.trim, null, mat);
    box(ch, b.x, h + 0.18, b.z, b.w * 0.64 + 0.4, 0.34, b.d * 0.64 + 0.4, b.trim, null, 'metal');
  } else {
    box(ch, b.x, 0.13 + h / 2, b.z, b.w, h, b.d, b.style === 'glass' ? b.trim : b.color, null, mat);
    for (let f = 1; f < b.n; f++)
      box(ch, b.x, 0.15 + GF + (f - 1) * FH, b.z, b.w + 0.56, 0.16, b.d + 0.56, b.trim, null, 'ledge');
    if (b.style !== 'garden') {
      box(ch, b.x, h + 0.3, b.z, b.w + 0.6, 0.8, b.d + 0.6, b.trim, null, 'ledge');
      box(ch, b.x, h - 0.13, b.z, b.w + 0.96, 0.2, b.d + 0.96, b.trim, null, 'ledge');
    }
  }
  if (b.style === 'garden') shape(ch, b.x, h + 1.6, b.z, b.w + 1.1, 3, b.d + 1.2, roofColor(b), 'prism', 'roof');
  else if (b.n >= 4)
    box(ch, b.x - b.w * 0.12, h + 1.0, b.z - b.d * 0.16, b.w * 0.42, 1.8, b.d * 0.35, b.trim, null, 'paint');
  if (b.style !== 'garden') {
    const k = b.style === 'glass' && b.n >= 7 ? 0.64 : 1;
    box(
      ch,
      b.x,
      h + (k < 1 ? 0.36 : 0.71),
      b.z,
      b.w * k - 0.2,
      0.03,
      b.d * k - 0.2,
      [0xb9b3a6, 0x9a9a98, 0xc4b8a2, 0x8d9194, 0xb0a89c][b.variant],
      null,
      'gravel',
    );
  }
}
const roofColor = (b) => [0x6a4a40, 0x4d5357, 0x7a5242, 0x5b5148, 0x55605a][b.variant];
function building(ch, layoutB) {
  const b = {
    ...layoutB,
    base: 0.23,
    parts: [],
    support: [],
    floors: [],
    rooms: [],
    collapsing: false,
    ch,
    roofC: roofColor(layoutB),
  };
  ch.buildings.push(b);
  b.setback = (f) =>
    b.style === 'glass' && b.n >= 7 ? (f >= b.n - 2 ? 0.64 : f >= Math.floor(b.n * 0.54) ? 0.83 : 1) : 1;
  if (!ch.detail) {
    simpleBuilding(ch, b);
    return;
  }
  const height = GF + (b.n - 1) * FH,
    roof = b.base + height + 0.13;
  b.roof = roof;
  b.liftX = b.x + b.w * 0.19;
  b.liftZ = b.z - b.d * 0.23;
  b.doors = ['s', ...(b.style === 'garden' ? [] : ['w'])].map((side) => {
    const len = side === 's' ? b.w : b.d,
      n = segmentsOf(len, b.style),
      u = ((Math.floor(n / 2) + 0.5) * len) / n - len / 2;
    return side === 's' ? { side, x: b.x + u, z: b.z + b.d / 2 } : { side, x: b.x - b.w / 2, z: b.z + u };
  });
  floor(ch, b.x, b.base - 0.1, b.z, b.w + 0.23, 0.2, b.d + 0.23, 0x9b978c, 'concrete');
  let prevW = b.w,
    prevD = b.d;
  for (let f = 0; f < b.n; f++) {
    const y = f === 0 ? b.base : b.base + GF + (f - 1) * FH,
      h = f === 0 ? GF : FH,
      set = b.setback(f),
      fw = b.w * set,
      fd = b.d * set;
    b.floors.push(y);
    const floorPanel = f > 0 ? slab(ch, b, y - 0.12, Math.max(prevW, fw), Math.max(prevD, fd)) : null;
    if (floorPanel) floorPanel.level = f;
    if (floorPanel && fw < prevW) {
      for (let s of [-1, 1]) {
        box(ch, b.x, y + 0.2, b.z + (s * prevD) / 2, prevW + 0.1, 0.46, 0.22, b.trim, floorPanel, 'metal');
        box(ch, b.x + (s * prevW) / 2, y + 0.2, b.z, 0.22, 0.46, prevD, b.trim, floorPanel, 'metal');
      }
    }
    for (let [side, co, len] of [
      ['s', b.z + fd / 2, fw],
      ['n', b.z - fd / 2, fw],
      ['e', b.x + fw / 2, fd],
      ['w', b.x - fw / 2, fd],
    ])
      facade(ch, b, f, side, co, len, y, h);
    prevW = fw;
    prevD = fd;
    const lx = b.liftX,
      lz = b.liftZ;
    ch.lifts.push({ x: lx, z: lz, y, b, f });
    box(ch, lx, y + 0.035, lz, 1.72, 0.06, 1.72, 0x3a4346, null, 'metal');
    box(ch, lx, y + 0.068, lz, 1.5, 0.012, 1.5, 0xd8dbdc, null, 'chrome');
    for (const k of [-1, 1]) box(ch, lx + k * 0.8, y + 0.07, lz, 0.05, 0.03, 1.6, 0x6affc0, null, 'neon');
    if (f === 0) sign(ch, 'LIFT · E', lx, y + 2.5, lz - 0.9, 1.5, 0.34, '#1d3a36', '#d8fff0');
  }
  const rw = prevW,
    rd = prevD,
    roofSlab = slab(ch, b, roof - 0.12, rw + 0.48, rd + 0.48);
  roofSlab.level = b.n;
  ch.lifts.push({ x: b.liftX, z: b.liftZ, y: roof, b, f: b.n });
  if (b.style === 'garden') {
    const p = part(ch, 'Pitched roof', b.x, roof + 1.5, b.z, b.w + 1.1, 3.0, b.d + 1.2, b.roofC, {
      b,
      level: b.n,
      solid: false,
      kind: 'roof',
    });
    shape(ch, b.x, roof + 1.5, b.z, b.w + 1.1, 3.0, b.d + 1.2, b.roofC, 'prism', 'roof', p);
    box(ch, b.x - b.w * 0.28, roof + 2.5, b.z - b.d * 0.2, 0.8, 2.6, 0.8, 0x96705a, p, 'brick');
    box(ch, b.x - b.w * 0.28, roof + 3.85, b.z - b.d * 0.2, 1.0, 0.16, 1.0, 0x5a5450, p, 'concrete');
    ch.smoke.push({ x: b.x - b.w * 0.28, y: roof + 4.1, z: b.z - b.d * 0.2, p, small: true });
    for (const k of [-1, 1])
      box(ch, b.x, roof + 0.02, b.z + k * (b.d / 2 + 0.62), b.w + 1.1, 0.14, 0.12, 0xf1ede2, p, 'plain');
    ch.lifts.pop();
  } else {
    for (let s of [-1, 1]) {
      box(ch, b.x, roof + 0.35, b.z + (s * rd) / 2, rw + 0.32, 0.72, 0.26, b.trim, roofSlab, 'concrete');
      box(ch, b.x + (s * rw) / 2, roof + 0.35, b.z, 0.26, 0.72, rd, b.trim, roofSlab, 'concrete');
    }
    box(ch, b.liftX, roof + 0.04, b.liftZ, 1.76, 0.06, 1.76, 0xc9b875, roofSlab, 'metal');
    // Gravel, a coping on the parapet, and vents.
    box(
      ch,
      b.x,
      roof + 0.012,
      b.z,
      rw - 0.2,
      0.022,
      rd - 0.2,
      [0xb9b3a6, 0x9a9a98, 0xc4b8a2, 0x8d9194, 0xb0a89c][b.variant],
      roofSlab,
      'gravel',
    );
    for (let s of [-1, 1]) {
      box(ch, b.x, roof + 0.74, b.z + (s * rd) / 2, rw + 0.44, 0.07, 0.38, 0xb9bcb6, roofSlab, 'metal');
      box(ch, b.x + (s * rw) / 2, roof + 0.74, b.z, 0.38, 0.07, rd, 0xb9bcb6, roofSlab, 'metal');
    }
    for (let k = 0; k < 3; k++) {
      const vx = b.x - rw * 0.36 + k * 0.9,
        vz = b.z + rd * 0.4;
      shape(ch, vx, roof + 0.22, vz, 0.16, 0.42, 0.16, 0x7e8688, 'cyl', 'metal', roofSlab);
      shape(ch, vx, roof + 0.46, vz, 0.28, 0.1, 0.28, 0x7e8688, 'cone', 'metal', roofSlab);
    }
    const h = b.n > 7 ? 3.3 : 2.6,
      p = object(
        ch,
        'Rooftop service room',
        b.x - rw * 0.17,
        roof + h / 2,
        b.z - rd * 0.14,
        rw * 0.34,
        h,
        rd * 0.28,
        b.trim,
        b.style === 'loft' ? 'brickwall' : 'stucco',
        { b, level: b.n, kind: 'roof' },
      );
    box(ch, p.x, roof + h + 0.1, p.z, p.w + 0.35, 0.21, p.d + 0.35, 0xbcc1b1, p, 'metal');
    if (b.n > 4) {
      shape(ch, p.x, roof + h + 1.75, p.z, 0.13, 3.3, 0.13, 0xbac7c4, 'cyl', 'metal', p);
      box(ch, p.x, roof + h + 2.8, p.z, 1.85, 0.08, 0.11, 0xe0d7bc, p, 'metal');
      shape(ch, p.x, roof + h + 3.45, p.z, 0.2, 0.2, 0.2, 0xff2a20, 'ball', 'neon', p);
    }
    for (let j = 0; j < 3; j++) {
      const v = object(
        ch,
        'HVAC unit',
        b.x + rw * 0.25,
        roof + 0.55,
        b.z + rd * 0.05 + j * 1.9,
        1.55,
        0.94,
        1.3,
        0xb4babb,
        'metal',
        { b, level: b.n, kind: 'roof' },
      );
      shape(ch, v.x, roof + 1.03, v.z, 1.0, 0.03, 1.0, 0x1c2022, 'cyl', 'metal', v);
      shape(ch, v.x, roof + 1.04, v.z, 1.08, 0.2, 1.08, 0xa4abad, 'm_fan', 'metal', v);
      for (const k of [-1, 1]) box(ch, v.x + k * 0.62, roof + 0.05, v.z, 0.12, 0.1, 1.36, 0x4a4f52, v, 'metal');
      for (let k = 0; k < 4; k++)
        box(ch, v.x, roof + 0.3 + k * 0.16, v.z + 0.66, 1.35, 0.04, 0.01, 0x5a6063, v, 'plain');
    }
    // Ducts and pipes from the machines to the service room, a skylight, and dishes. All of them belong to pieces that were there before.
    {
      const ax = p.x + p.w / 2,
        bx = b.x + rw * 0.25 - 0.78,
        L = bx - ax,
        dz = b.z + rd * 0.05;
      if (L > 0.6) {
        const zz = Math.min(dz, p.z + p.d / 2 - 0.4);
        box(ch, ax + L / 2, roof + 0.62, zz, L, 0.42, 0.5, 0xa9b0b2, p, 'metal');
        for (let q = 0.5; q < L; q += 1.1) {
          box(ch, ax + q, roof + 0.62, zz, 0.05, 0.48, 0.56, 0x8f9698, p, 'metal');
          box(ch, ax + q, roof + 0.21, zz, 0.06, 0.42, 0.4, 0x4a4f52, p, 'metal');
        }
        if (dz - zz > 0.3)
          box(ch, bx - 0.2, roof + 0.62, (zz + dz) / 2 + 0.1, 0.42, 0.42, dz - zz + 0.4, 0xa9b0b2, p, 'metal');
      }
      for (const k of [0, 0.16]) {
        box(
          ch,
          b.x + rw * 0.25 + 0.95 + k,
          roof + 0.13,
          b.z + rd * 0.05 + 1.6,
          0.07,
          0.07,
          5.2,
          k ? 0x8a5a3c : 0x7e8688,
          roofSlab,
          'metal',
        );
      }
      for (let k = 0; k < 3; k++)
        box(
          ch,
          b.x + rw * 0.25 + 1.03,
          roof + 0.06,
          b.z + rd * 0.05 - 0.6 + k * 2.1,
          0.36,
          0.08,
          0.1,
          0x4a4440,
          roofSlab,
          'wood',
        );
      if (b.variant !== 3 || b.n >= 8) {
        const sx = b.x + rw * 0.04,
          sz = b.z + rd * 0.3;
        box(ch, sx, roof + 0.12, sz, 2.1, 0.22, 1.3, 0xb9bcb6, roofSlab, 'metal');
        box(ch, sx, roof + 0.25, sz, 1.94, 0.05, 1.14, 0x2a3a42, roofSlab, 'cglass');
        for (const k of [-1, 0, 1])
          box(ch, sx + k * 0.98, roof + 0.27, sz, 0.07, 0.07, 1.24, 0xdfe2df, roofSlab, 'metal');
        for (const k of [-1, 1]) box(ch, sx, roof + 0.27, sz + k * 0.58, 2.03, 0.07, 0.07, 0xdfe2df, roofSlab, 'metal');
      }
      for (let k = 0; k < 1 + (b.variant % 3); k++)
        shape(
          ch,
          p.x + p.w / 2 - 0.5 - k * 0.95,
          roof + h + 0.66,
          p.z + p.d / 2 - 0.4,
          0.95,
          0.95,
          0.95,
          0xd8dbd8,
          'm_dish',
          'metal',
          p,
          0,
          k * 0.25 - 0.2,
        );
      box(ch, p.x + p.w * 0.22, roof + 1.03, p.z + p.d / 2 + 0.02, 0.9, 2.05, 0.05, 0x55605f, p, 'metal');
      box(ch, p.x + p.w * 0.22 + 0.32, roof + 1.02, p.z + p.d / 2 + 0.07, 0.05, 0.18, 0.07, 0xc4c8ca, p, 'metal');
      box(ch, p.x - p.w * 0.22, roof + 1.7, p.z + p.d / 2 + 0.02, 0.9, 0.6, 0.05, 0x7e8688, p, 'metal');
      for (let k = 0; k < 5; k++)
        box(ch, p.x - p.w * 0.22, roof + 1.48 + k * 0.11, p.z + p.d / 2 + 0.05, 0.84, 0.03, 0.05, 0x5a6063, p, 'metal');
    }
    if (b.style === 'loft') {
      const t = part(ch, 'Water tower', b.x - rw * 0.26, roof + 2.6, b.z + rd * 0.24, 2.4, 5.2, 2.4, 0x7a5a42, {
        b,
        level: b.n,
        kind: 'roof',
      });
      for (const a of [-0.8, 0.8])
        for (const c of [-0.8, 0.8]) box(ch, t.x + a, roof + 1, t.z + c, 0.14, 2, 0.14, 0x4a4440, t, 'metal');
      shape(ch, t.x, roof + 3.2, t.z, 2.4, 2.5, 2.4, 0x8a6648, 'cyl', 'planks', t);
      shape(ch, t.x, roof + 4.95, t.z, 2.7, 1.1, 2.7, 0x4d5357, 'cone', 'roof', t);
      for (let k = 0; k < 5; k++)
        shape(ch, t.x, roof + 2.15 + k * 0.5, t.z, 2.45, 0.045, 2.45, 0x3a3431, 'cyl', 'metal', t);
      shape(ch, t.x + 0.4, roof + 1.1, t.z + 0.2, 0.14, 2.2, 0.14, 0x4a4440, 'cyl', 'metal', t);
    }
    if (b.variant === 3 && b.n < 8) {
      box(
        ch,
        b.x - b.w * 0.21,
        roof + 0.14,
        b.z + b.d * 0.25,
        b.w * 0.35,
        0.23,
        b.d * 0.27,
        0x77945e,
        roofSlab,
        'grass',
      );
      for (let i = 0; i < 3; i++)
        shape(
          ch,
          b.x - b.w * 0.2 + i * 0.65,
          roof + 0.49,
          b.z + b.d * 0.24,
          0.9,
          0.95,
          0.9,
          0x688948,
          'sphere',
          'leaf',
          roofSlab,
        );
    }
  }
  const shop = ![
    'house',
    'office',
    'hospital',
    'police',
    'school',
    'library',
    'museum',
    'fire',
    'factory',
    'warehouse',
    'garage',
    'theatre',
  ].includes(b.use);
  if (shop && b.n < 9) {
    const door = b.doors[0].x,
      aw = part(ch, 'Shop canopy', b.x, 3.25, b.z + b.d / 2 + 0.86, b.w - 0.45, 0.45, 1.6, b.trim, {
        solid: false,
        b,
        level: 0,
      }),
      A = parseInt(USES[b.use].sign[0].slice(1), 16),
      n = Math.round(aw.w / 0.8);
    for (let i = 0; i < n; i++) {
      const w = aw.w / n,
        ax = aw.x - aw.w / 2 + w * (i + 0.5);
      if (Math.abs(ax - door) < 1.5) continue;
      const c = i % 2 ? 0xf1ead9 : A;
      shape(ch, ax, 3.42, aw.z, w, 0.05, 1.7, c, 'box', 'fabric', aw, 0.24);
      box(ch, ax, 3.1, aw.z + 0.82, w, 0.24, 0.04, c, aw, 'fabric');
    }
  }
  dressExterior(E, ch, b);
  if (b.style === 'garden') {
    for (let i = 0; i < 4; i++) shrub(ch, b.x - b.w * 0.42 + i * 1.3, b.z + b.d / 2 + 0.9, 0.8);
    for (let i = 0; i < 3; i++) shrub(ch, b.x + b.w / 2 + 0.8, b.z - b.d * 0.3 + i * 2.4, 0.8);
  } else if (b.variant % 3 === 1) planter(ch, b.x + b.w * 0.36, b.z + b.d / 2 + 1.2, 2.0, 0.85, 0, true);
  if (['cafe', 'bakery', 'restaurant'].includes(b.use) && b.z + b.d / 2 < ch.l.z + 16.6)
    for (const cx of [b.x - b.w * 0.36, b.x - b.w * 0.36 + 2.9]) {
      if (Math.abs(cx - b.doors[0].x) < 1.9) continue;
      const cz = b.z + b.d / 2 + 2.3,
        p = part(ch, 'Patio table', cx, 0.58, cz, 0.9, 1.12, 0.9, 0xa48663, { kind: 'prop' });
      shape(ch, cx, 0.88, cz, 0.9, 0.05, 0.9, 0xbf9c6e, 'cyl', 'wood', p);
      shape(ch, cx, 0.5, cz, 0.07, 0.75, 0.07, 0x2b2f32, 'cyl', 'metal', p);
      shape(ch, cx, 0.17, cz, 0.5, 0.05, 0.5, 0x2b2f32, 'cyl', 'metal', p);
      shape(ch, cx, 1.6, cz, 0.045, 2.3, 0.045, 0xd8dadb, 'cyl', 'chrome', p);
      shape(ch, cx, 2.72, cz, 2.7, 0.55, 2.7, parseInt(USES[b.use].sign[0].slice(1), 16), 'cone', 'fabric', p);
      for (let a of [-1, 1]) {
        const q = part(ch, 'Patio chair', cx + a * 0.8, 0.6, cz, 0.48, 0.95, 0.48, 0x3f5e58, { kind: 'prop' });
        box(ch, q.x, 0.6, q.z, 0.44, 0.05, 0.44, 0x3f5e58, q, 'plain');
        box(ch, q.x + a * 0.2, 0.86, q.z, 0.04, 0.46, 0.42, 0x3f5e58, q, 'plain');
        for (const k of [-0.18, 0.18])
          for (const m of [-0.18, 0.18]) box(ch, q.x + k, 0.37, q.z + m, 0.03, 0.46, 0.03, 0x2b2f32, q, 'metal');
        ch.spots.push(
          outdoorSpot(q.x, cz, (-a * Math.PI) / 2, a > 0 ? 'drink' : 'eat', 0.47, -0.0, p, { az: cz + 0.75, ax: q.x }),
        );
        shape(ch, cx + a * 0.2, 0.95, cz, 0.08, 0.09, 0.08, 0xf5f2ea, 'cyl', 'ceramic', p);
      }
    }
}
function createChunk(ix, iz, detail) {
  const key = chunkKey(ix, iz),
    l = layout(ix, iz),
    look = signature(l);
  // Damage belongs to the houses that stood here then. What was built since is whole.
  if (removed.has(key) && (stood.get(key) || '') !== look) {
    removed.delete(key);
    damageCount();
    save();
  }
  stood.set(key, look);
  const ch = {
    key,
    ix,
    iz,
    l,
    detail,
    r: rand(l.embassy ? l.bs[0].seed : hash(ix, iz, worldSeed + 9999)),
    group: new THREE.Group(),
    batches: new Map(),
    sub: [],
    parts: [],
    colliders: [],
    floors: [],
    buildings: [],
    cars: [],
    lifts: [],
    signs: [],
    spots: [],
    lights: [],
    signals: [],
    smoke: [],
    doors: [],
    ns: '',
    nsCount: 0,
    nav: null,
  };
  ch.group.name = 'Block ' + key;
  if (l.estate) {
    if (bordersCity(ix, iz)) wallRoad(ch, l);
    if (l.embassy) buildEmbassy(E, ch, l);
    buildGrounds(E, ch, l);
    batchFinalize(ch);
    return ch;
  }
  if (l.valley) {
    buildValley(E, ch, l);
    batchFinalize(ch);
    return ch;
  }
  road(ch, l);
  if (l.station && detail) buildEntrance(E, ch, l);
  if (l.cut) buildCut(E, ch, l);
  else if (l.park) park(ch, l);
  else if (l.civic) (l.stadium ? buildStadium : l.camp ? buildCamp : l.prison ? buildPrison : buildHall)(E, ch, l);
  else {
    for (const b of l.bs) {
      const s = b.site;
      if (s && s.phase !== 'skin') {
        (ch.sites ||= []).push(detail ? siteFrame(E, ch, b, GF, FH) : farSite(E, ch, b, GF, FH));
        continue;
      }
      building(ch, b);
      const q = ch.buildings.at(-1);
      if (s) (ch.sites ||= []).push(detail ? scaffold(E, ch, q, GF, FH) : farSite(E, ch, b, GF, FH));
      else if (detail && b.phase) shopfront(E, ch, q);
    }
    l.yards?.forEach((y, i) => yard(E, ch, l, y, i));
    if (detail && l.theme.kind === 'industrial') {
      for (let i = 0; i < 4; i++) {
        if (built(l, l.x + 17.4, l.z - 14 + i * 2.15, 1.3)) continue;
        let p = object(
          ch,
          'Shipping crate',
          l.x + 17.4,
          0.8,
          l.z - 14 + i * 2.15,
          2.0,
          1.5,
          1.8,
          pick(ch.r, [0xa58a62, 0xb38b66, 0x798a82]),
          'planks',
          { kind: 'prop' },
        );
        box(ch, p.x, p.y + 0.76, p.z, p.w + 0.09, 0.08, p.d + 0.09, 0x806e52, p, 'wood');
      }
    }
  }
  between(E, ch, l);
  streetProps(ch, l);
  if (ringAt(ix + 1, iz + 1)) buildRing(E, ch, l.x + HALF, l.z + HALF);
  buildTram(E, ch, l);
  buildHighway(E, ch, l);
  // Last, once everything else that could be in the way is there.
  if (detail && !l.park && !l.civic) for (const b of ch.buildings) buildEscape(E, ch, b, GF, FH);
  if (detail) litter(E, ch);
  terraces(E, ch, l);
  hangPosters(
    E,
    ch,
    (x, z, m) =>
      !built(l, x, z, m) &&
      !ch.colliders.some((c) => x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m && c.minY < 3),
    GF,
    FH,
  );
  batchFinalize(ch);
  return ch;
}
function disposeChunk(ch) {
  life.release(ch);
  scene.remove(ch.group);
  for (const set of [ch.batches, ...ch.sub.map((s) => s.batches)]) for (let b of set.values()) b.mesh.dispose();
  for (let m of ch.signs) {
    m.geometry.dispose();
    m.material.dispose();
  }
  for (const g of ch.own || []) g.dispose();
  for (let i = collapseQueue.length - 1; i >= 0; i--) if (collapseQueue[i].b.ch === ch) collapseQueue.splice(i, 1);
}
let subway = null,
  basement = null,
  onEstate = true,
  pendingChunks = [],
  lastCenter = '',
  generationFrames = 0;
function desiredChunks(cx, cz, immediate = false) {
  // From the player's ship, high or fast, only the outside of the city is needed, and more of it.
  const quick = E.flight?.on && E.flight.rush,
    next = new Map(),
    far = quick || E.giant?.riding ? 4 : 3,
    near = quick ? -1 : 1;
  for (let i = -far; i <= far; i++)
    for (let j = -far; j <= far; j++) {
      const ix = cx + i,
        iz = cz + j,
        k = chunkKey(ix, iz),
        detail = Math.max(Math.abs(i), Math.abs(j)) <= near;
      next.set(k, { ix, iz, detail, d: Math.hypot(i, j) });
    }
  if (fold?.on) {
    next.clear();
    for (const n of fold.rows(cx, cz)) next.set(chunkKey(n.ix, n.iz), n);
  }
  // The embassy is always complete, and seen from afar. From its hill the view goes north over the nearest streets of the city.
  if (!fold?.on && Math.hypot(EMBASSY.ix - cx, EMBASSY.iz - cz) < 7)
    next.set(EMBASSY.key, {
      ix: EMBASSY.ix,
      iz: EMBASSY.iz,
      detail: true,
      d: Math.hypot(EMBASSY.ix - cx, EMBASSY.iz - cz),
    });
  if (!fold?.on && inEstate(cx, cz))
    for (let ix = -4; ix <= 4; ix++)
      for (let iz = 0; iz < 4; iz++) {
        const k = chunkKey(ix, iz);
        if (!next.has(k)) next.set(k, { ix, iz, detail: false, d: Math.hypot(ix - cx, iz - cz) });
      }
  if (title.streets)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (const [ox, oz] of [CITY, [EMBASSY.ix, EMBASSY.iz]]) {
          const near = Math.max(Math.abs(i), Math.abs(j)) <= 1,
            k = chunkKey(ox + i, oz + j),
            o = next.get(k);
          if (!o || (near && !o.detail))
            next.set(k, { ix: ox + i, iz: oz + j, detail: near, d: 10 + Math.hypot(i, j) });
        }
  // Nothing stands in the way of the view along a river valley, so more of it is loaded.
  if (!fold?.on)
    for (let iz = cz - 1; iz <= cz + 1; iz++)
      if (layered(iz))
        for (const i of [-6, -5, -4, 4, 5, 6]) {
          const k = chunkKey(cx + i, iz);
          if (!next.has(k)) next.set(k, { ix: cx + i, iz, detail: false, d: Math.hypot(i, iz - cz) });
        }
  for (const [k, ch] of chunks) {
    const n = next.get(k);
    if (!n) {
      disposeChunk(ch);
      chunks.delete(k);
    }
  }
  pendingChunks = [];
  for (const [k, n] of next) {
    let old = chunks.get(k);
    if (!old || old.detail !== n.detail) pendingChunks.push({ ...n, k });
  }
  pendingChunks.sort((a, b) => a.d - b.d);
  const buildOne = () => {
    const n = pendingChunks.shift();
    if (!n) return;
    const old = chunks.get(n.k);
    if (old) {
      disposeChunk(old);
      chunks.delete(n.k);
    }
    const ch = createChunk(n.ix, n.iz, n.detail);
    chunks.set(n.k, ch);
  };
  while (pendingChunks.length && pendingChunks[0].d <= (immediate ? 1.5 : 0.5)) buildOne();
  renderer.shadowMap.needsUpdate = true;
}
let quickly = false;
function stream() {
  if (flight?.high) return;
  if (flight && flight.fast !== quickly) {
    quickly = !quickly;
    lastCenter = '';
  }
  let cx = coord(player.x),
    cz = coord(player.z),
    key = chunkKey(cx, cz);
  if (fold?.aloft && lastCenter) key = lastCenter;
  if (key !== lastCenter) {
    lastCenter = key;
    currentChunk = layout(cx, cz);
    desiredChunks(cx, cz);
    if (currentChunk.estate) {
      if (started && !onEstate) notify(currentChunk.landmark);
      onEstate = true;
    } else if (((onEstate = false), !title.on && !visited.has(key))) {
      visited.add(key);
      $('explored').textContent = visited.size;
      save();
      if (started && deep < 0.5 && visited.size % 5 === 0) notify('Explorer · ' + visited.size + ' blocks discovered');
    }
    if (!title.on && !currentChunk.estate && !discovered.has(currentChunk.theme.name)) {
      discovered.add(currentChunk.theme.name);
      save();
    }
  }
  if (pendingChunks.length && generationFrames++ % (quickly || fold?.on ? 1 : 3) === 0) {
    const n = pendingChunks.shift(),
      old = chunks.get(n.k);
    if (old) {
      disposeChunk(old);
      chunks.delete(n.k);
    }
    chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
    if (n.detail) renderer.shadowMap.needsUpdate = true;
  }
}
// Interaction and simulation. The city is generated around the player, not bounded by a fixed map.
const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: 0xffce85, transparent: true, opacity: 0.95, depthTest: true }),
);
outline.visible = false;
scene.add(outline);
const dustTexture = texture(96, (c, n) => {
  c.clearRect(0, 0, n, n);
  let g = c.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n * 0.48);
  g.addColorStop(0, 'rgba(235,220,192,.75)');
  g.addColorStop(0.5, 'rgba(222,203,169,.36)');
  g.addColorStop(1, 'rgba(211,196,174,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
});
function puff(x, y, z, size = 1.5, n = 4, color = 0xe4d5c0) {
  for (let i = 0; i < n; i++) {
    if (dust.length >= 56) {
      let a = dust.shift();
      scene.remove(a.m);
      a.m.material.dispose();
    }
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: dustTexture, color, opacity: 0.65, transparent: true, depthWrite: false }),
    );
    m.position.set(
      x + (Math.random() - 0.5) * size,
      y + (Math.random() - 0.5) * size * 0.6,
      z + (Math.random() - 0.5) * size,
    );
    m.scale.setScalar(size * (0.6 + Math.random() * 0.7));
    scene.add(m);
    dust.push({
      m,
      age: 0,
      life: 0.9 + Math.random() * 0.9,
      v: new THREE.Vector3((Math.random() - 0.5) * 1.7, 0.5 + Math.random(), (Math.random() - 0.5) * 1.7),
      size: m.scale.x,
    });
  }
}
const fragment = (p, count) => physics.fragment(p, count);
// Draws one entry where its matrix says, or not at all: its part may be gone, its glass broken, or the entry switched off (money that was taken).
function place(e) {
  const p = e.p,
    mesh = e.batch.mesh;
  if (!mesh) return;
  mesh.setMatrixAt(e.index, (!p || activePart(p)) && !e.broken && !e.off && !(e.bar && p.broken) ? e.matrix : ZERO);
  mesh.instanceMatrix.needsUpdate = true;
}
function visibility(p) {
  const visible = p.alive && !p.occupied;
  for (const e of p.entries) place(e);
  for (const m of p.extra) m.visible = visible;
  renderer.shadowMap.needsUpdate = true;
}
// A bullet takes out one pane and leaves the rest of its part standing. Repairing the part puts the glass back.
function breakPane(e) {
  const p = e.p;
  if (e.broken || !activePart(p)) return false;
  let set = removed.get(p.ch.key);
  if (!set) {
    set = new Set();
    removed.set(p.ch.key, set);
  }
  set.add(paneId(e));
  storedDamage++;
  E.crew?.damaged(p.ch.key);
  e.broken = true;
  p.broken = (p.broken || 0) + 1;
  visibility(p);
  $('damage').textContent = storedDamage;
  save();
  return true;
}
function mend(p) {
  if (!p.broken) return false;
  const set = removed.get(p.ch.key);
  for (const e of p.entries)
    if (e.broken) {
      e.broken = false;
      if (set?.delete(paneId(e))) storedDamage--;
    }
  p.broken = 0;
  if (set && !set.size) removed.delete(p.ch.key);
  visibility(p);
  $('damage').textContent = storedDamage;
  save();
  return true;
}
function setAlive(p, yes, particles = true, collapseCheck = true) {
  if (p.alive === yes || p.occupied) return false;
  p.alive = yes;
  let set = removed.get(p.ch.key);
  if (!set) {
    set = new Set();
    removed.set(p.ch.key, set);
  }
  if (yes) {
    for (const e of p.entries) if (e.taken) e.off = e.taken = false;
    for (const s of p.small || []) s.gone = false;
    set.delete(p.id);
    storedDamage--;
    mend(p);
    physics.sweep(p.bounds);
  } else {
    set.add(p.id);
    storedDamage++;
    E.crew?.damaged(p.ch.key);
    if (particles) {
      fragment(p, p.kind === 'landmark' ? 14 : p.kind === 'tree' ? 9 : 6);
      puff(
        p.x,
        p.y,
        p.z,
        Math.min(3.7, Math.max(0.9, p.w * 0.68, p.h * 0.56, p.d * 0.68)),
        p.kind === 'landmark' ? 9 : 4,
      );
    }
  }
  if (!set.size) removed.delete(p.ch.key);
  visibility(p);
  life.dirty(p.ch);
  $('damage').textContent = storedDamage;
  save();
  if (!yes && p.b && p.support && collapseCheck) {
    const b = p.b,
      broken = b.support.filter((a) => !a.alive).length;
    if (!b.collapsing && broken >= Math.ceil(b.support.length * 0.63)) {
      b.collapsing = true;
      collapseQueue.push({ b, level: b.n, clock: 0.16 });
      sound('collapse', nearness(b.x, b.z), [b.x, b.z]);
      notify('Structure destabilized · upper floors collapsing!');
    }
  }
  return true;
}
// How loud something this far away should be.
const nearness = (x, z) => Math.max(0.15, 1 / (1 + (Math.hypot(x - player.x, z - player.z) / 38) ** 2));
function collapseUpdate(dt) {
  for (let i = collapseQueue.length - 1; i >= 0; i--) {
    let c = collapseQueue[i];
    c.clock -= dt;
    if (c.clock > 0) continue;
    let b = c.b,
      pts = b.parts.filter((p) => p.level === c.level && p.alive);
    for (let k = 0; k < pts.length; k++)
      setAlive(pts[k], false, k % Math.max(1, Math.floor(pts.length / 7)) === 0, false);
    puff(b.x, Math.max(0.4, b.base + c.level * 3.45), b.z, Math.min(10, b.w * 0.56), 7);
    c.level--;
    c.clock = 0.22;
    if (c.level < 0) {
      b.collapsing = false;
      collapseQueue.splice(i, 1);
      notify('Building collapsed · Repair to restore it');
    }
  }
}
// Short synthesised cues: [wave, start seconds, frequency from, to, length, volume]
const CUES = {
  whistle: [
    ['square', 0, 2350, 2450, 0.16, 0.02],
    ['sine', 0, 2480, 2390, 0.16, 0.03],
    ['square', 0.2, 2350, 2480, 0.42, 0.022],
    ['sine', 0.2, 2490, 2380, 0.42, 0.03],
  ],
  till: [
    ['sine', 0, 1980, 1960, 0.1, 0.02],
    ['sine', 0.07, 2640, 2620, 0.3, 0.022],
    ['triangle', 0.02, 300, 210, 0.09, 0.03],
  ],
  bell2: [
    ['sine', 0, 1560, 1540, 0.32, 0.03],
    ['sine', 0, 2340, 2330, 0.22, 0.014],
    ['sine', 0.17, 1560, 1540, 0.4, 0.03],
    ['sine', 0.17, 2340, 2330, 0.28, 0.014],
  ],
  cutlery: [
    ['sine', 0, 3150, 3080, 0.09, 0.012],
    ['sine', 0.05, 4300, 4210, 0.07, 0.007],
    ['triangle', 0.21, 2650, 2600, 0.06, 0.006],
  ],
  coo: [
    ['sine', 0, 330, 410, 0.16, 0.018],
    ['sine', 0.18, 430, 360, 0.34, 0.022],
    ['sine', 0.6, 370, 330, 0.22, 0.014],
  ],
  radio: [
    ['square', 0, 1900, 1700, 0.035, 0.014],
    ['square', 0.05, 900, 2100, 0.03, 0.01],
  ],
  beam: [
    ['sine', 0, 90, 520, 0.75, 0.05],
    ['sine', 0, 181, 1046, 0.75, 0.03],
    ['triangle', 0.05, 1400, 3600, 0.7, 0.01],
    ['sine', 0.55, 1568, 1560, 1.3, 0.035],
    ['sine', 0.6, 2349, 2340, 1.1, 0.02],
    ['sine', 0.62, 65, 40, 0.7, 0.1],
  ],
  toll: [
    ['sine', 0, 196, 194, 2.6, 0.09],
    ['sine', 0, 392, 390, 1.8, 0.05],
    ['sine', 0, 470, 468, 1.3, 0.035],
    ['sine', 0, 784, 780, 0.8, 0.02],
    ['triangle', 0, 1180, 1160, 0.18, 0.02],
  ],
  bell: [
    ['sine', 0, 2350, 2330, 0.5, 0.03],
    ['sine', 0.13, 2350, 2330, 0.6, 0.03],
    ['sine', 0, 5900, 5880, 0.2, 0.008],
  ],
  beep: [['square', 0, 1500, 1500, 0.05, 0.02]],
  set: [
    ['square', 0, 300, 180, 0.05, 0.03],
    ['sine', 0.08, 900, 1300, 0.09, 0.03],
  ],
  doorSlide: [['sine', 0, 130, 210, 0.2, 0.018]],
  doorOpen: [
    ['square', 0, 950, 500, 0.03, 0.012],
    ['triangle', 0.05, 150, 190, 0.24, 0.014],
  ],
  doorClose: [
    ['sine', 0, 200, 120, 0.3, 0.012],
    ['triangle', 0.5, 85, 55, 0.09, 0.03],
  ],
  shutter: Array.from({ length: 15 }, (_, i) => ['square', i * 0.1, i % 2 ? 120 : 150, 70, 0.06, 0.012]),
  good: [
    ['sine', 0, 520, 520, 0.12, 0.04],
    ['sine', 0.1, 780, 780, 0.2, 0.04],
  ],
  bad: [['square', 0, 190, 120, 0.3, 0.025]],
  note: [['sine', 0, 1250, 1500, 0.07, 0.02]],
  alarm: [0, 0.32, 0.64, 0.96].flatMap((t) => [
    ['sawtooth', t, 420, 760, 0.16, 0.035],
    ['sawtooth', t + 0.16, 760, 420, 0.16, 0.035],
  ]),
};
// Bursts of filtered noise under a falling tone: [noise seconds, filter from, to, noise volume, tone from, to, tone volume]
const BANGS = {
  shot: [0.22, 5200, 500, 0.22, 190, 48, 0.16],
  boom: [1.5, 1500, 55, 0.5, 95, 24, 0.42],
  mg: [0.13, 3800, 420, 0.2, 150, 50, 0.14],
  rocket: [0.9, 2600, 260, 0.3, 120, 40, 0.2],
  punch: [0.09, 900, 180, 0.22, 150, 52, 0.2],
  glass: [0.5, 9000, 4500, 0.1, 0, 0, 0],
  clank: [0.1, 7000, 1500, 0.1, 900, 500, 0.05],
  tire: [0.5, 6000, 2500, 0.22, 120, 40, 0.2],
  safeWheel: [0.8, 4000, 900, 0.05, 0, 0, 0],
  safeBolt: [0.4, 900, 120, 0.2, 120, 60, 0.2],
  safeSwing: [1.6, 400, 160, 0.12, 80, 60, 0.03],
  safeShut: [0.8, 800, 60, 0.35, 70, 30, 0.3],
  whoosh: [0.16, 500, 1500, 0.035, 0, 0, 0],
  plop: [0.16, 1400, 300, 0.08, 420, 140, 0.07],
  reel: [0.05, 5200, 3000, 0.03, 0, 0, 0],
  knock: [0.14, 2600, 500, 0.07, 340, 190, 0.09],
  chip: [0.2, 6800, 900, 0.13, 420, 160, 0.03],
  splinter: [0.17, 3400, 420, 0.17, 300, 120, 0.1],
  thud: [0.12, 700, 120, 0.16, 120, 58, 0.14],
  spray: [0.75, 5200, 3600, 0.05, 0, 0, 0],
  bounce: [0.1, 700, 160, 0.1, 150, 70, 0.16],
};
let hiss = null;
function bang([len, a, b, vol, ta, tb, tv]) {
  if (!hiss) {
    const n = audio.sampleRate * 2,
      d = (hiss = audio.createBuffer(1, n, audio.sampleRate)).getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = audio.currentTime,
    s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  f.type = 'lowpass';
  f.frequency.setValueAtTime(a, t);
  f.frequency.exponentialRampToValueAtTime(b, t + len);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0008, t + len);
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start(t, Math.random() * 0.4, len + 0.05);
  if (tv) {
    const o = audio.createOscillator(),
      v = audio.createGain();
    o.frequency.setValueAtTime(ta, t);
    o.frequency.exponentialRampToValueAtTime(tb, t + len);
    v.gain.setValueAtTime(tv, t);
    v.gain.exponentialRampToValueAtTime(0.0008, t + len);
    o.connect(v).connect(dest || audio.destination);
    o.start(t);
    o.stop(t + len + 0.02);
  }
}
// at: [x, z, y], where it comes from. Without it, the player makes it.
function sound(mode, volume = 1, at = null) {
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') audio.resume();
    recorded.load(audio);
    ears?.start(audio, recorded.out);
    if (mode === 'step' && ears) {
      ears.step(volume, at);
      return;
    }
    if (mode === 'voice') {
      voices.cue(volume, at);
      return;
    }
    dest = recorded.to = ears?.bus(mode, at) || null;
    if (mode === 'applause') {
      applause(volume);
      return;
    }
    if (mode === 'thunder') {
      thunder(volume);
      return;
    }
    if (mode === 'wings') {
      wings(volume);
      return;
    }
    if (recorded.play(mode, volume) || ['load', 'collapse', 'carOpen', 'carClose'].includes(mode)) return;
    if (BANGS[mode]) {
      bang(BANGS[mode]);
      return;
    }
    let t = audio.currentTime;
    const cue = CUES[mode];
    if (cue) {
      for (const [w, at, a, b, len, vol] of cue) {
        const o = audio.createOscillator(),
          g = audio.createGain();
        o.type = w;
        o.frequency.setValueAtTime(a, t + at);
        o.frequency.exponentialRampToValueAtTime(b, t + at + len);
        g.gain.setValueAtTime(vol, t + at);
        g.gain.exponentialRampToValueAtTime(0.0008, t + at + len);
        o.connect(g).connect(dest || audio.destination);
        o.start(t + at);
        o.stop(t + at + len + 0.02);
      }
      return;
    }
    let osc = audio.createOscillator(),
      gain = audio.createGain();
    if (mode === 'honk' || mode === 'step') {
      osc.type = mode === 'honk' ? 'sawtooth' : 'sine';
      osc.frequency.value = mode === 'honk' ? 392 : 70 + Math.random() * 25;
      gain.gain.setValueAtTime(mode === 'honk' ? 0.03 : 0.028, t);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + (mode === 'honk' ? 0.38 : 0.07));
      osc.connect(gain).connect(dest || audio.destination);
      osc.start();
      osc.stop(t + 0.4);
      return;
    }
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(770, t + 0.25);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain).connect(dest || audio.destination);
    osc.start();
    osc.stop(t + 0.27);
  } catch {}
}
// Continuous city ambience: filtered noise for traffic and rain, driven by the surroundings each second.
let ambience = null;
// Two dozen pairs of hands, each at its own speed: short bursts of noise that begin one after another and die away.
let clapping = null;
// Near thunder cracks first; far away only the rolling is left.
function thunder(volume) {
  if (!hiss) bang([0.02, 200, 100, 0.0009, 0, 0, 0]);
  const t = audio.currentTime,
    len = 3.5 + Math.random() * 2.5,
    part = (type, a, b, at, l, vol) => {
      const s = audio.createBufferSource(),
        f = audio.createBiquadFilter(),
        g = audio.createGain();
      s.buffer = hiss;
      s.loop = true;
      f.type = type;
      f.frequency.setValueAtTime(a, t + at);
      f.frequency.exponentialRampToValueAtTime(b, t + at + l);
      g.gain.setValueAtTime(0.0008, t + at);
      g.gain.exponentialRampToValueAtTime(vol, t + at + Math.min(0.25, l * 0.1));
      g.gain.exponentialRampToValueAtTime(0.0008, t + at + l);
      s.connect(f)
        .connect(g)
        .connect(dest || audio.destination);
      s.start(t + at, Math.random());
      s.stop(t + at + l + 0.05);
    };
  if (volume > 0.6) part('lowpass', 3800, 300, 0, 0.7, 0.2 * volume);
  part('lowpass', 260, 55, 0, len, 0.75 * volume);
  for (let i = 0; i < 3; i++)
    part('lowpass', 170, 50, 0.4 + i * 0.8 + Math.random() * 0.5, 1.6, 0.5 * volume * (1 - i * 0.22));
}
// A flock taking off: claps of many wings, quick at first, fading as they climb.
function wings(volume) {
  if (!hiss) bang([0.02, 200, 100, 0.0009, 0, 0, 0]);
  const t = audio.currentTime,
    s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = hiss;
  s.loop = true;
  f.type = 'bandpass';
  f.Q.value = 0.8;
  f.frequency.setValueAtTime(1500, t);
  f.frequency.linearRampToValueAtTime(800, t + 1.6);
  g.gain.setValueAtTime(0.0008, t);
  for (let i = 0, at = 0.01; i < 26; i++) {
    const v = 0.1 * volume * (1 - i / 27) * (0.5 + Math.random() * 0.7);
    g.gain.linearRampToValueAtTime(v, t + at + 0.012);
    g.gain.linearRampToValueAtTime(0.12 * v, t + at + 0.042);
    at += 0.045 + i * 0.0012 + Math.random() * 0.012;
  }
  g.gain.linearRampToValueAtTime(0, t + 1.8);
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start(t, Math.random());
  s.stop(t + 1.9);
}
function applause(volume) {
  if (!clapping) {
    const r = audio.sampleRate,
      n = Math.round(r * 4.4),
      d = (clapping = audio.createBuffer(1, n, r)).getChannelData(0);
    for (let k = 0; k < 24; k++) {
      const gap = 0.17 + Math.random() * 0.1,
        own = 0.3 + Math.random() * 0.7,
        stop = 3.3 + Math.random() * 0.9;
      for (let t = Math.random() * 0.9; t < stop; t += gap * (0.9 + Math.random() * 0.2)) {
        const a = Math.floor(t * r),
          v = own * (t > 3 ? Math.max(0, (4.3 - t) / 1.3) : 1) * 0.22;
        for (let i = 0; i < r * 0.03 && a + i < n; i++)
          d[a + i] += (Math.random() * 2 - 1) * v * Math.exp(-i / (r * 0.006));
      }
    }
  }
  const s = audio.createBufferSource(),
    f = audio.createBiquadFilter(),
    g = audio.createGain();
  s.buffer = clapping;
  f.type = 'bandpass';
  f.frequency.value = 1300;
  f.Q.value = 0.6;
  g.gain.value = 0.42 * volume;
  s.connect(f)
    .connect(g)
    .connect(dest || audio.destination);
  s.start();
}
// The siren of the nearest police car: one tone that rises and falls.
function wail() {
  const o = audio.createOscillator(),
    l = audio.createOscillator(),
    d = audio.createGain(),
    f = audio.createBiquadFilter(),
    v = audio.createGain();
  o.type = 'sawtooth';
  o.frequency.value = 820;
  l.frequency.value = 0.55;
  d.gain.value = 290;
  f.type = 'lowpass';
  f.frequency.value = 1900;
  v.gain.value = 0;
  l.connect(d).connect(o.frequency);
  o.connect(f).connect(v).connect(audio.destination);
  o.start();
  l.start();
  return v;
}
function ambient() {
  try {
    if (!started) return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    recorded.load(audio);
    ears?.start(audio, recorded.out);
    if (!ambience) {
      const n = audio.sampleRate * 3,
        b = audio.createBuffer(1, n, audio.sampleRate),
        d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const mk = (type, f, q) => {
        const s = audio.createBufferSource();
        s.buffer = b;
        s.loop = true;
        const w = audio.createBiquadFilter();
        w.type = type;
        w.frequency.value = f;
        w.Q.value = q;
        const v = audio.createGain();
        v.gain.value = 0;
        s.connect(w).connect(v).connect(audio.destination);
        s.start(0, Math.random() * 2);
        return { w, v };
      };
      ambience = {
        road: mk('lowpass', 210, 0.6),
        rain: mk('highpass', 2600, 0.3),
        talk: mk('bandpass', 520, 1.4),
        siren: wail(),
      };
    }
    const at = insideBuilding(),
      inside = !!at,
      air = (heardAir = openAir()),
      t = audio.currentTime,
      mute = paused ? 0 : 1;
    let cars = 0;
    for (const c of life.cars) {
      const d = Math.hypot(c.x - player.x, c.z - player.z);
      cars += c.v / (6 + d);
    }
    let folk = 0,
      behind = 0;
    for (const p of life.people)
      if (p.dist < 9 && Math.abs(p.y - player.y) < 4) {
        const k = inside ? (p.room?.b === at ? 1 : p.room ? 0 : air) : p.room ? 0 : 1;
        folk += k / (1 + p.dist);
        behind += (1 - k) / (1 + p.dist);
      }
    // What comes through walls and shut windows has lost its high notes.
    const wall = inside ? Math.max(air, 0.16) : air,
      dull = inside ? 700 + air * air * 12000 : vehicle && vehicle.type !== 'tank' ? 1500 : 20000;
    // Walls keep the city out: indoors only the people in the same building are heard, and whatever comes in through an open door.
    // Recordings carry the place; the generated road noise underneath follows the cars that are really nearby.
    const day = hour > 7 && hour < 21 ? 1 : 0.5,
      speed = vehicle ? Math.abs(vehicle.speed) : 0,
      has = (n, v, fade, cut) => recorded.loop(n, mute * v, fade, cut);
    has('street', (vehicle ? 0.16 : 0.38) * wall * day * (1 - upHill * 0.88), 0.15, dull);
    has('crowd#wall', Math.min(0.16, behind * 0.04), 0.6, 480);
    has('drive', vehicle ? 0.08 + Math.min(0.34, speed * 0.014) : 0);
    has('chase', cover.story && cover.cover.exposed && !radio.heard ? 0.42 : 0);
    {
      let near = 1e9;
      for (const c of [...pursuit.sirens, ...fire.sirens, ...E.services.sirens])
        near = Math.min(near, Math.hypot(c.x - player.x, c.z - player.z));
      ambience.siren.gain.setTargetAtTime(mute * air * (near < 1e9 ? 0.03 / (1 + (near / 30) ** 2) : 0), t, 0.3);
    }
    {
      const [f, w] = fire.loud();
      has('fire', Math.min(0.6, f * 0.7));
      has('water', Math.min(0.4, w * 0.45));
    }
    const rainy = has(
        'rain',
        raining ? (vehicle ? 0.3 : 0.5) * (inside ? Math.max(air, 0.3) : air) : 0,
        0.15,
        vehicle ? 2400 : inside ? 1100 + air * air * 12000 : 20000,
      ),
      chatty = has('crowd', Math.min(0.3, folk * 0.05) * (inside ? 1 : 0.45));
    ambience.road.v.gain.setTargetAtTime(
      mute * Math.max(Math.min(0.11, 0.012 + cars * 0.018) * air, player.y < -2 ? subway.speed * 0.009 : 0),
      t,
      0.15,
    );
    ambience.rain.v.gain.setTargetAtTime(mute * (raining && !rainy ? 0.035 * air : 0), t, 0.5);
    ambience.talk.v.gain.setTargetAtTime(
      mute * (chatty ? 0 : 1) * Math.min(0.02, folk * 0.004) * (0.6 + Math.random() * 0.8),
      t,
      0.3,
    );
  } catch {}
}
// How much of the outdoors reaches the player, 0 to 1. Outside it is everything. Indoors it is what comes in through the doors of
// this building, as far as they stand open and fading with distance, and nothing once they are shut.
let heardAir = 0;
function openAir() {
  if (deep > 0.02) return Math.max(0, 1 - deep * 1.2);
  if (rides.shade) return 1 - rides.shade * 0.65;
  const b = insideBuilding();
  if (!b || vehicle || player.y > b.roof - 0.2) return 1;
  let most = 0;
  for (const o of b.ch.doors)
    if (o.p.b === b) {
      const open = activePart(o.p) ? o.t : 1;
      if (open > 0)
        most = Math.max(
          most,
          (0.9 * open) / (1 + (Math.hypot(o.x - player.x, o.y - player.y, o.z - player.z) / 8) ** 2),
        );
    }
  return most;
}
function insideBuilding() {
  return flight?.on || E.giant?.on || player.y < -1 || basement?.inside()
    ? undefined
    : chunks
        .get(chunkKey(coord(player.x), coord(player.z)))
        ?.buildings.find((b) => Math.abs(b.x - player.x) < b.w / 2 && Math.abs(b.z - player.z) < b.d / 2);
}
function localChunks(x = player.x, z = player.z, r = 1) {
  let a = [],
    cx = coord(x),
    cz = coord(z);
  for (let ix = cx - r; ix <= cx + r; ix++)
    for (let iz = cz - r; iz <= cz + r; iz++) {
      let ch = chunks.get(chunkKey(ix, iz));
      if (ch?.detail) a.push(ch);
    }
  if (subway) a.push(...subway.near(x, z));
  if (basement) a.push(...basement.near(x, z));
  if (E.fest) a.push(...E.fest.near(x, z));
  return a;
}
function overlap(c, x, y, z, r = 0.33, h = EYE) {
  return (
    x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ && y + h > c.minY + 0.02 && y + 0.09 < c.maxY
  );
}
function activePart(p) {
  return !p || (p.alive && !p.occupied);
}
// Residents open doors for themselves, so their own checks pass doors=false.
const STEP = 0.29;
function blocked(x, y, z, r = 0.32, h = EYE, doors = true) {
  if (walled(x, y, z, r)) return true;
  for (const ch of localChunks(x, z, 1)) {
    if (doors) for (const o of ch.doors) if (!o.shutter && doorShut(o) && overlap(o.c, x, y, z, r, h)) return true;
    for (const c of ch.colliders) {
      if (!activePart(c.p) || (c.door && !doorShut(c.door))) continue;
      if (overlap(c, x, y, z, r, h)) {
        const g = gapAt(c.p, x, z, r, h);
        if (!g || y + STEP < g.sill || y + h > g.top + 0.02) return true;
      }
    }
    for (const c of ch.floors) {
      if (!activePart(c.p) || c.maxY < y + 0.29 || c.minY > y + h - 0.08) continue;
      if (overlap(c, x, y, z, r, h)) return true;
    }
  }
  return false;
}
// How deep a car would stand in something solid at a place, from its bumpers to its wheels: {deep, nx, nz}, with the shortest way out, or null.
function wedged(c, x = c.x, z = c.z, yaw = c.yaw, y = c.y || 0) {
  const V = VEHICLES[c.type],
    me = { x, z, yaw, L: V.L - 0.08, W: V.W - 0.08 },
    R = Math.hypot(me.L, me.W) / 2,
    h = 1.48;
  let worst = null,
    stone = 0;
  const test = (b) => {
    if (!overlap(b, x, y, z, R, h)) return;
    const n = contact(me, {
      x: (b.minX + b.maxX) / 2,
      z: (b.minZ + b.maxZ) / 2,
      yaw: 0,
      W: b.maxX - b.minX,
      L: b.maxZ - b.minZ,
    });
    if (n && !(worst?.deep > n.deep)) worst = { deep: n.deep, nx: -n.nx, nz: -n.nz };
  };
  for (const ch of localChunks(x, z, 1)) {
    for (const o of ch.doors) if (!o.shutter && doorShut(o)) test(o.c);
    for (const b of ch.colliders) if (activePart(b.p) && !(b.door && !doorShut(b.door))) test(b);
    for (const b of ch.floors) if (activePart(b.p) && b.maxY >= y + 0.29 && b.minY <= y + h - 0.08) test(b);
  }
  if (walled(x, y, z, 0.89)) stone += 0.5;
  for (const [u, v] of [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ]) {
    const [a, b] = fromCar(me, u * (me.W / 2 - 0.1), v * (me.L / 2 - 0.1));
    if (walled(a, y, b, 0.1)) stone += 0.5;
  }
  if (stone) worst = { deep: stone + (worst?.deep || 0), nx: 0, nz: 0 };
  return worst;
}
// Whether a car may move there: it stays out of walls, but whatever is already stuck in one can always get out.
function fits(c, x, z, yaw = c.yaw, y = c.y || 0) {
  const n = wedged(c, x, z, yaw, y);
  if (!n || n.deep < 0.02) return true;
  const o = wedged(c);
  return !!o && n.deep <= o.deep + 1e-4;
}
// Out of whatever it is stuck in, by the shortest way.
function unstick(c) {
  for (let i = 0; i < 4; i++) {
    const w = wedged(c);
    if (!w || w.deep < 0.01 || (!w.nx && !w.nz) || w.deep > 1.2) return;
    c.x += w.nx * (w.deep + 0.005);
    c.z += w.nz * (w.deep + 0.005);
  }
}
function floorAt(x, z, y, old) {
  let highest = groundAt(x, z, Math.max(y, old));
  for (const ch of localChunks(x, z, 1))
    for (const f of ch.floors) {
      if (!activePart(f.p)) continue;
      if (x >= f.minX && x <= f.maxX && z >= f.minZ && z <= f.maxZ && f.maxY <= Math.max(y, old) + 0.31)
        highest = Math.max(highest, f.maxY);
    }
  // The sill of a broken window carries the player until they are clear of the wall on the other side.
  for (const ch of localChunks(x, z, 1))
    for (const c of ch.colliders)
      if (
        c.p?.broken &&
        activePart(c.p) &&
        x > c.minX - 0.34 &&
        x < c.maxX + 0.34 &&
        z > c.minZ - 0.34 &&
        z < c.maxZ + 0.34
      ) {
        const g = gapAt(c.p, x, z, 0.32, EYE);
        if (g && g.sill <= Math.max(y, old) + STEP) highest = Math.max(highest, g.sill);
      }
  return highest;
}
function ceiling(x, z, y, newY) {
  for (const ch of localChunks(x, z, 1))
    for (const f of ch.floors) {
      if (!activePart(f.p)) continue;
      if (x > f.minX && x < f.maxX && z > f.minZ && z < f.maxZ && y + EYE <= f.minY + 0.03 && newY + EYE > f.minY)
        return f.minY - EYE - 0.03;
    }
  return null;
}
const rayDir = new THREE.Vector3(),
  rayOrigin = new THREE.Vector3();
function rayAABB(b, o, d, limit) {
  let mn = 0,
    mx = limit;
  for (let [a, min, max] of [
    ['x', b.minX, b.maxX],
    ['y', b.minY, b.maxY],
    ['z', b.minZ, b.maxZ],
  ]) {
    let q = d[a],
      v = o[a];
    if (Math.abs(q) < 0.000001) {
      if (v < min || v > max) return null;
      continue;
    }
    let t1 = (min - v) / q,
      t2 = (max - v) / q;
    if (t1 > t2) [t1, t2] = [t2, t1];
    mn = Math.max(mn, t1);
    mx = Math.min(mx, t2);
    if (mn > mx) return null;
  }
  return mn;
}
// The removed piece the player is looking at, for repairs.
function target() {
  camera.getWorldDirection(rayDir);
  rayOrigin.copy(camera.position);
  {
    const p = lie.ray(rayOrigin, rayDir, 18, 18)[1];
    rayDir.set(p[0] - rayOrigin.x, p[1] - rayOrigin.y, p[2] - rayOrigin.z).normalize();
  }
  let limit = 26,
    pick = null;
  for (const ch of localChunks(player.x, player.z, 1))
    for (const p of ch.parts) {
      if (p.occupied || (p.alive && !p.broken)) continue;
      let d = rayAABB(p.bounds, rayOrigin, rayDir, limit);
      if (d !== null && d < limit) {
        limit = d;
        pick = p;
      }
    }
  return pick;
}
function pulseRingAt(c) {
  const m = new THREE.Mesh(
    new THREE.RingGeometry(0.88, 1, 48),
    new THREE.MeshBasicMaterial({
      color: 0xffd393,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    }),
  );
  m.position.copy(c);
  m.rotation.x = -Math.PI / 2;
  m.position.y += 0.15;
  scene.add(m);
  rings.push({ m, age: 0 });
}
function repair(center, dist) {
  let n = 0;
  for (const ch of localChunks(center.x, center.z, 2))
    for (const p of ch.parts) {
      if ((p.alive && !p.broken) || p.occupied || Math.hypot(p.x - center.x, p.y - center.y, p.z - center.z) > dist)
        continue;
      if (p.collider && overlap(p.collider, player.x, player.y, player.z, 0.45, EYE)) continue;
      if (p.alive) {
        if (mend(p)) n++;
        continue;
      }
      if (setAlive(p, true, false, false)) n++;
    }
  if (n) {
    for (let i = collapseQueue.length - 1; i >= 0; i--) {
      const q = collapseQueue[i];
      if (Math.hypot(q.b.x - center.x, q.b.z - center.z) < dist + 5) {
        q.b.collapsing = false;
        collapseQueue.splice(i, 1);
      }
    }
    sound('repair');
    notify(n + ' section' + (n === 1 ? '' : 's') + ' restored');
  } else notify('No removed sections nearby');
}
function useTool() {
  if (flight.on) return;
  if (E.vigor.busy) {
    E.vigor.press();
    return;
  }
  if (giant.on) {
    giant.stamp();
    return;
  }
  if (sports.foot) return;
  if (!started || paused) return;
  if (vehicle) {
    if (vehicle.type === 'tank') weapons.shell(vehicle);
    else if (!jobs.doors() && !sports.press() && !business.press() && !E.upkeep.press() && !garage.press())
      sound('honk');
    return;
  }
  if (hide.on || climb.on) return;
  if (rides.on?.D.door) {
    notify('Not in here. The driver would notice.');
    return;
  }
  if (bikes.on) {
    bikes.bell();
    return;
  }
  if (fire.hose) return;
  if (E.flat.mode) {
    E.flat.click();
    return;
  }
  if (toss.held) {
    toss.press();
    return;
  }
  if (tool !== REPAIR) {
    weapons.use(tool);
    return;
  }
  weapons.swing = 1;
  const p = target();
  repair(p ? new THREE.Vector3(p.x, p.y, p.z) : camera.position, 9);
}
function findLift() {
  let hit = null,
    d = 2.3;
  for (const ch of localChunks())
    for (const l of ch.lifts) {
      if (Math.abs(l.y - player.y) > 0.65) continue;
      let a = Math.hypot(l.x - player.x, l.z - player.z);
      if (a < d) {
        d = a;
        hit = l;
      }
    }
  return hit;
}
function findCar() {
  let hit = null,
    d = 3.6;
  if (parkedVehicle && !vehicle && Math.abs(player.y - parkedVehicle.y) < 1.3) {
    let a = Math.hypot(parkedVehicle.x - player.x, parkedVehicle.z - player.z);
    if (a < d) {
      d = a;
      hit = parkedVehicle;
    }
  }
  for (const ch of localChunks())
    for (const p of ch.cars) {
      if (!p.alive || p.occupied || Math.abs(player.y - p.y + p.h / 2) > 0.9) continue;
      let a = Math.hypot(p.x - player.x, p.z - player.z);
      if (a < d) {
        d = a;
        hit = p;
      }
    }
  for (const c of life.cars)
    if (c.empty && !c.wreck && Math.abs(player.y - c.y) < 1.3) {
      const a = Math.hypot(c.x - player.x, c.z - player.z);
      if (a < d) {
        d = a;
        hit = c;
      }
    }
  return hit;
}
function makeCarModel(type, color) {
  const g = new THREE.Group(),
    hurt = (g.userData.hurt = none());
  g.userData.looks = looks();
  for (const [k, m] of CARMATS) {
    const mat = mats[m].clone();
    if (k === 'light') {
      mat.onBeforeCompile = mats.neon.onBeforeCompile;
      mat.customProgramCacheKey = mats.neon.customProgramCacheKey;
    }
    if (k === 'paint') {
      coat(mat, (g.userData.muck = { value: new THREE.Vector2(0, -99) }));
      mat.color.set(color);
    }
    if (k === 'glass') lookInside(mat, (g.userData.sit = { value: 0 }), 'cabin', g.userData.looks.uTint);
    const m2 = new THREE.Mesh(geo['v_' + type + '_' + k], mat);
    m2.castShadow = k !== 'light';
    m2.receiveShadow = true;
    g.add(m2);
  }
  g.userData.rig = rig(type, g.children[2].material, g.children[3].material);
  for (const [i, k] of [
    [0, 'paint'],
    [2, 'trim'],
    [3, 'light'],
  ])
    dented(g.children[i].material, k, hurt);
  finery(g.children[0].material, 'paint', g.userData.looks);
  finery(g.children[2].material, 'trim', g.userData.looks);
  g.userData.paint = g.children[0].material;
  const beam = new THREE.Mesh(geo.plane, mats.lightpool);
  beam.position.set(0, 0.06, -VEHICLES[type].L / 2 - 6);
  beam.scale.set(7, 1, 15);
  beam.renderOrder = 2;
  g.add(beam);
  scene.add(g);
  return g;
}
const dropModel = (m) => {
  scene.remove(m);
  m.traverse((o) => {
    if (o.isMesh && o.material !== mats.lightpool) o.material.dispose();
  });
};
// The car the player left standing, as one of the empty cars in the street, so that somebody can ride in the back of it.
const COURT_X = -4.5,
  COURT_Z = 347;
function releaseParked() {
  const v = parkedVehicle;
  if (!v) return null;
  const c = physics.idle(v.type, v.color, v, { carColor: v.color });
  c.harm = v.harm;
  c.tune = v.tune;
  c.own = v.own;
  c.care = v.care;
  dropModel(v.model);
  parkedVehicle = null;
  life.cars.push(c);
  return c;
}
// Where a car's wheels are: on the road, or on the ground of the embassy's hill.
const rideHeight = (x, z, y = 1) => groundAt(x, z, y) + 0.01;
// A parked car that is no longer where it was parked: driven away, or knocked away.
function claim(p, yes) {
  p.occupied = yes;
  if (yes) claimed.add(p.id);
  else claimed.delete(p.id);
  visibility(p);
  life.dirty(p.ch);
}
function enterCar(p) {
  sound('carClose');
  if (p === parkedVehicle) {
    vehicle = p;
    parkedVehicle = null;
  } else {
    const c = p.empty;
    if (c) {
      life.cars.splice(life.cars.indexOf(p), 1);
      p = {
        x: p.x,
        y: p.y,
        z: p.z,
        angle: p.yaw,
        carType: p.type,
        carColor: c.carColor,
        harm: p.harm,
        tune: p.tune,
        own: p.own,
        care: p.care,
      };
    } else claim(p, true);
    vehicle = {
      x: p.x,
      y: rideHeight(p.x, p.z, p.y),
      z: p.z,
      yaw: p.angle,
      pitch: 0,
      speed: 0,
      model: makeCarModel(p.carType, p.carColor),
      color: p.carColor,
      type: p.carType,
      harm: p.harm,
      tune: p.tune,
      own: p.own,
      care: p.care,
    };
    bodywork.dress(vehicle);
    garage.dress(vehicle);
    if (parkedVehicle) {
      dropModel(parkedVehicle.model);
      parkedVehicle = null;
    }
    save();
  }
  driving.enter(vehicle);
  bodywork.seat(vehicle);
  fly = false;
  player.x = vehicle.x;
  player.z = vehicle.z;
  player.y = vehicle.y;
  player.yaw = vehicle.yaw;
  player.vy = 0;
  $('vehicleHelp').textContent =
    vehicle.type === 'tank' ? 'E exit · F fire' : 'E exit · Space drift · F horn · R radio';
  $('vehicleHud').classList.remove('hidden');
  $('hotbar').classList.add('hidden');
  document.body.classList.add('driving');
  hud.touch('help');
}
function exitCar() {
  if (!vehicle) return;
  garage.keep();
  physics.free(vehicle);
  sound('carOpen');
  const v = vehicle;
  const { L, W } = VEHICLES[v.type],
    free = ([x, z]) =>
      !blocked(x, v.y, z) && clearLine(v.x, v.y + 1.1, v.z, x, v.y + 1.1, z) && !life.hit(x, z, 0.3, v.y),
    [x, z] =
      [
        [-W / 2 - 0.75, -0.2],
        [W / 2 + 0.75, -0.2],
        [-W / 2 - 0.75, 1.2],
        [W / 2 + 0.75, 1.2],
        [0, L / 2 + 0.8],
        [0, -L / 2 - 0.8],
      ]
        .map((q) => fromCar(v, ...q))
        .find(free) || fromCar(v, 0, L / 2 + 0.8);
  Object.assign(player, { x, z, y: Math.max(-20, groundAt(x, z, v.y) + 0.005), yaw: v.yaw, vy: 0, pitch: 0 });
  v.speed = v.side = v.spin = v.roll = v.squat = 0;
  v.model.userData.rig.uBrake.value = 0;
  bodywork.seat(v);
  parkedVehicle = v;
  motor?.set(null);
  vehicle = null;
  $('vehicleHud').classList.add('hidden');
  $('hotbar').classList.remove('hidden');
  document.body.classList.remove('driving');
  notify('Exited vehicle');
}
let speechTimer = 0;
function hideSpeech() {
  clearTimeout(speechTimer);
  $('speech').classList.remove('show');
}
function speak(s, seconds = 4.2) {
  $('speechName').textContent = s.name;
  $('speechWhat').textContent = s.what;
  $('speechLine').textContent = s.line;
  const by = voices.who(s);
  $('speechAlien').textContent = by && !ours(by, s) ? alien(s.line) : '';
  voices.line(s);
  $('speechChoices').replaceChildren(
    ...(s.choices || []).map((c, i) => {
      const b = document.createElement('button'),
        k = document.createElement('kbd');
      k.textContent = i + 1;
      b.append(k, c);
      b.onclick = () => cover.choose(i);
      return b;
    }),
  );
  $('speech').classList.add('show');
  clearTimeout(speechTimer);
  if (seconds < 1e5) speechTimer = setTimeout(hideSpeech, seconds * 1000);
}
function interact() {
  if (flight.on) {
    flight.leave();
    return;
  }
  if (giant.on) {
    giant.leave();
    return;
  }
  if (E.vigor.busy) {
    E.vigor.press();
    return;
  }
  if (jobs.press()) return;
  if (sports.foot) {
    sports.stop();
    return;
  }
  if (vehicle) {
    exitCar();
    return;
  }
  if (climb.on) {
    climb.drop();
    return;
  }
  if (hide.on) {
    hide.leave();
    return;
  }
  if (rides.on) {
    rides.leave();
    return;
  }
  if (bikes.on) {
    bikes.leave();
    return;
  }
  if (
    fire.interact() ||
    E.talk.interact() ||
    E.detective.interact() ||
    caper.interact() ||
    happen.interact() ||
    favours.interact() ||
    sports.interact() ||
    leaders.interact() ||
    base.interact() ||
    reign.interact() ||
    cover.interact() ||
    weapons.interact() ||
    heist.interact() ||
    store.interact() ||
    wardrobe.interact() ||
    jobs.interact() ||
    business.interact() ||
    E.flat.interact() ||
    E.vigor.interact() ||
    basement.interact() ||
    capture.interact() ||
    giant.interact() ||
    flight.interact()
  )
    return;
  // In a chase, the way out comes before a chat.
  if (cover.cover.exposed && (climb.interact() || hide.interact())) return;
  if (toss.interact()) return;
  const who = life.talkTarget(),
    door = doorInReach(who, findLift(), findCar());
  if (door) {
    if (door.open) {
      closeDoor(door);
      if (!door.shutter) reachFor(door);
    } else openDoor(door, player, !!(door.house || door.shutter));
    return;
  }
  if (who && !findLift() && fest.give(who)) return;
  if (who && !findLift()) {
    if (who.chat) E.talk.end(who.chat);
    if (who.soldier || (!favours.talk(who) && !cover.talk(who))) {
      speak(life.talk(who));
      sound('voice');
    }
    return;
  }
  if (
    rides.interact() ||
    (!findLift() && !findCar() && (transit.interact() || fest.interact())) ||
    climb.interact() ||
    bikes.interact() ||
    hide.interact()
  )
    return;
  const l = findLift();
  if (l) {
    {
      const s = Math.sin(player.yaw),
        c = Math.cos(player.yaw);
      reachFor({ x: player.x - s * 0.7 + c * 0.12, y: player.y + 1.2, z: player.z - c * 0.7 - s * 0.12, d: 0 }, 0.5);
    }
    let b = l.b,
      f = l.f === b.n ? 0 : l.f === 0 && E.flat.mine(b) ? E.flat.own.f : l.f + 1;
    let y = f === b.n ? b.roof : b.floors[f];
    const slabs = b.parts.filter((p) => p.kind === 'slab' && Math.abs(p.y - (y - 0.12)) < 0.3);
    if (slabs.length && slabs.every((p) => !p.alive)) {
      notify('This level has collapsed. Repair the structure first.');
      return;
    }
    Object.assign(player, { x: l.x, z: l.z, y: y + 0.03, vy: 0, grounded: true });
    fly = false;
    notify(
      f === b.n ? 'Rooftop · E returns to street' : (f === 0 ? 'Ground floor' : 'Floor ' + (f + 1)) + ' · ' + b.name,
    );
    roomClock = 0;
    roomsUpdate(0, true);
    return;
  }
  let p = findCar();
  if (p) {
    enterCar(p);
    return;
  }
  if (firstAid.interact() || paper.interact() || labels.interact() || toss.putDown() || winter.scoop()) return;
  notify('Approach a door, a person, a parked car, or a lift pad inside a building.');
}
function selectTool(i) {
  if (E.sports?.foot) E.sports.stop();
  toss?.putDown();
  fire?.drop();
  if (!weapons.arms.owns(i)) {
    notify('Buy one at a weapons store first (W on the map)');
    return;
  }
  keys.delete('Fire');
  if (started && tool !== i && [PISTOL, MACHINEGUN, BAZOOKA].includes(i)) sound('load');
  tool = i;
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', +b.dataset.tool === i));
  $('touchAct').textContent = ['', 'Punch', 'Fire', 'Set charge', 'Repair', 'Hold to fire', 'Fire rocket'][i];
  if (started) hud.touch('tools');
}
// Cars the player took from the forecourt are replaced while they are away, unless something stands in that place.
function restockCars() {
  const ch = chunks.get(EMBASSY.key);
  for (const id of [...claimed])
    if (id.startsWith(EMBASSY.key + ':')) {
      const p = ch?.cars.find((c) => c.id === id);
      if (p && parkedVehicle && Math.hypot(parkedVehicle.x - p.x, parkedVehicle.z - p.z) < 5) continue;
      claimed.delete(id);
      if (p) {
        p.occupied = false;
        visibility(p);
      }
    }
}
function home() {
  E.fest.quit();
  caper.abandon();
  sports.drop();
  E.vigor.drop();
  pocket.open(false);
  command.open(false);
  fold.drop();
  flight.drop();
  giant.drop();
  climb.drop();
  if (vehicle) exitCar();
  rides.drop();
  hide.leave();
  bikes.drop();
  restockCars();
  capture.abandon();
  squad.retreat();
  Object.assign(player, spawn, { vy: 0, grounded: true });
  fly = false;
  lastCenter = '';
  stream();
  notify('Returned to the embassy');
}
function resetWorld() {
  toss.clear();
  E.scars.clear();
  fire.reset();
  crew.reset();
  collapseQueue.length = 0;
  for (const ch of chunks.values())
    for (const p of ch.parts)
      if (!p.alive) setAlive(p, true, false, false);
      else mend(p);
  weapons.clear();
  removed.clear();
  storedDamage = 0;
  $('damage').textContent = '0';
  physics.clear();
  driving.clear();
  for (const d of dust) {
    scene.remove(d.m);
    d.m.material.dispose();
  }
  dust.length = 0;
  for (const ch of chunks.values()) for (const b of ch.buildings) b.collapsing = false;
  heist.relock();
  save();
  notify('World restored');
}
function newWorld() {
  E.fest.reset();
  sports.drop();
  E.vigor.drop();
  pocket.reset();
  happen.reset();
  caper.reset();
  fold.drop();
  giant.reset();
  fire.reset();
  E.onlookers.reset();
  E.children.reset();
  E.talk.reset();
  E.detective.reset();
  E.services.reset();
  if (vehicle) exitCar();
  if (parkedVehicle) {
    dropModel(parkedVehicle.model);
    parkedVehicle = null;
  }
  pursuit.reset();
  subway.reset();
  leaders.reset();
  base.reset();
  battle.reset();
  reign.reset();
  war = E.war = new Campaign();
  enlist();
  E.saveWar();
  capture.reset();
  squad.reset();
  crew.reset();
  relief.reset();
  bikes.reset();
  life.reset();
  toss.clear();
  winter.reset();
  for (const ch of chunks.values()) disposeChunk(ch);
  chunks.clear();
  layouts.clear();
  cover.restart();
  weapons.reset();
  heist.reset();
  removed.clear();
  claimed.clear();
  visited.clear();
  discovered.clear();
  collapseQueue.length = 0;
  physics.clear();
  let nextSeed = Number($('worldSeed').value);
  worldSeed = (Number.isFinite(nextSeed) && nextSeed !== worldSeed ? nextSeed : Math.floor(Math.random() * 1e8)) | 0;
  cityNow = null;
  stood.clear();
  survey();
  $('worldSeed').value = worldSeed;
  storedDamage = 0;
  town.reset();
  business.reset();
  E.flat.reset();
  E.vigor.reset();
  transit.reset();
  paper.reset();
  favours.reset();
  E.sites.reset();
  if (location.hash !== '#dev') turnCity(cityDay(town.day, hour));
  home();
  damageCount();
  save();
  notify('Generated a new city with seed ' + worldSeed);
}
// How much mist and glowing haze the air holds (haze.js). None underground, in the folded city or above the clouds, and little indoors.
function hazy() {
  const k = (1 - Math.max(deep, dug)) * (1 - indoors * 0.75);
  if (k < 0.02 || fold.on || flight.high) return null;
  return [
    Math.max(mist(hour, wetness * (raining ? 0 : 1), storm.cloud), storm.fog) * k,
    glow(atmosphere.mat.uniforms.sunDir.value.y, U.night.value, storm.cloud) * k,
  ];
}
// The clock runs a minute per second; the sun, sky, shop hours and everybody's routine follow it.
const clockText = () => {
  const m = Math.floor(hour * 60) % 1440,
    h = Math.floor(m / 60);
  return (h % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (h < 12 ? ' AM' : ' PM');
};
let sunHour = -9,
  flight = null,
  fold = null,
  giant = null;
let indoors = 0,
  upHill = 1; // how far the player is inside, and in the embassy's grounds, 0 to 1
let deep = 0,
  dug = 0; // how far down in the subway, and in the road tunnel
function setTime(force = true) {
  atmosphere.low = winter?.short || 0;
  atmosphere.white = storm.flakes * storm.cloud * (0.6 + 0.4 * storm.gale);
  const s = atmosphere.update(
      skyHour(hour, winter?.short || 0),
      storm.cloud * (1 - 0.35 * storm.flakes),
      { sun, hemi },
      indoors,
      upHill,
      storm.fury,
      storm.flash * (1 - deep),
      Math.max(storm.fog, storm.flakes * (0.22 + 0.55 * storm.gale)),
    ),
    n = U.night.value;
  exposure = s.exposure;
  // Down there it always looks the same: no sun, no sky, only lamps.
  if (deep > 0 || dug > 0) {
    const k = Math.max(deep, dug * 0.75),
      mix = THREE.MathUtils.lerp;
    sun.intensity *= 1 - k;
    hemi.intensity = mix(hemi.intensity, 0.62, k);
    hemi.color.lerp(LAMPLIGHT, k);
    scene.environmentIntensity = mix(scene.environmentIntensity, 0.1, k);
    exposure = mix(exposure, 1.05, k);
    scene.fog.color.lerp(MURK, k);
  }
  mats.glow.emissiveIntensity = 0.7 + n * 1.5;
  mats.warm.emissiveIntensity = 0.7 + n * 1.7;
  mats.vlight.emissiveIntensity = 0.35 + n * 2.6;
  mats.screen.emissiveIntensity = 0.55 + n * 0.4;
  mats.posterlit.emissiveIntensity = 0.04 + n * 0.62;
  mats.neon.emissiveIntensity = 1.1 + n * 1.6;
  soak(0);
  for (const ch of chunks.values()) for (const m of ch.signs) m.material.emissiveIntensity = 0.06 + n * 0.85;
  if (force || Math.abs(hour - sunHour) > 0.07) {
    sunHour = hour;
    lastLight = '';
  }
}
let exposure = 1,
  spare = 2;
const LAMPLIGHT = new THREE.Color(0xffe9cc),
  MURK = new THREE.Color(0x1a1815);
// Hours pass at once, for somebody asleep: h of them. The systems of the town see every step.
function passTime(h) {
  if (h > 0.5) {
    cityHurry = true;
    cityWait = 0;
  }
  hour = (hour + h) % 24;
  life.hour = hour;
  town.update(0.6);
  if (location.hash !== '#dev')
    for (let s = h * 60; s > 0; s -= 30) {
      const kind = forecast.step(Math.min(30, s));
      if (kind) setWeather(kind);
      seasons(Math.min(30, s));
    }
}
// Morning: everybody is somewhere else by now.
function wake() {
  setTime();
  const seen = (p) => Math.hypot(p.x - player.x, p.z - player.z) < 4;
  for (const p of life.people.slice())
    if (p.who && !p.scene && !p.soldier && p.state !== 'down' && !seen(p)) life.remove(p);
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random();
  save();
}
function skipTime() {
  const stops = [8, 13, 18.6, 22];
  hour = stops.find((s) => s > hour + 0.2) ?? 8;
  setTime();
  life.people.forEach((p) => {
    if (p.state === 'act' && p.until < 1e8) p.until = Math.min(p.until, life.t + Math.random() * 9);
  });
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random() * 3;
  notify(clockText());
}
// The weather changes by itself (forecast in storm.js). Nothing in the game lets the player choose it.
const storm = new Storm(scene, renderer),
  air = new Air(scene, storm.shared),
  forecast = new Forecast(Math.random, savedWeather);
let shining = [],
  winter = null;
// The year goes on, min minutes at a time. With #dev it stays summer, unless a test says otherwise.
function seasons(min) {
  if (!winter) return;
  const come = winter.step(town.day, hour, min, forecast.kind);
  if (!come) return;
  const S = SEASONS[come];
  notify(S.icon + ' ' + S.news);
  paper.log('season', { name: S.name, text: S.text }, player.x, player.z);
  if (come === 'winter' && !raining) setWeather('cloudy');
  save();
}
function setWeather(kind) {
  if (forecast.kind !== kind) forecast.turn(kind);
  raining = wet(kind);
  const W = WEATHER[kind];
  $('weather').textContent = W.icon + ' ' + W.name;
  $('weather').title = 'The weather changes by itself';
  setTime();
}
function weather(dt) {
  if (started && location.hash !== '#dev') {
    const kind = forecast.step(dt);
    if (kind) {
      setWeather(kind);
      notify(WEATHER[kind].news);
      save();
    }
  }
  seasons(dt);
  const mood = () => storm.cloud + storm.fury + storm.flash + storm.fog + storm.flakes + storm.gale,
    was = mood();
  storm.step(dt, {
    kind: forecast.kind,
    calm: weapons.calm,
    thunder: (far) => sound('thunder', Math.max(0.15, 1 - far / 1300) * (0.35 + 0.65 * openAir())),
  });
  if (was !== mood()) setTime(false);
}
function drawRain(dt) {
  storm.lying = winter.ground.snow + winter.ground.road > 0.01 && deep < 0.5 && !flight.high;
  storm.without = winter.look.bare > 0.8 ? bareLeaves : null;
  const dry = deep > 0.1 || inTunnel(player.x, player.y, player.z) > 0.3 || !!rides.on?.D.door || flight.high;
  storm.draw(dt, {
    camera,
    dry,
    shining,
    tone: scene.fog.color,
    flat: !fold.on,
    share: quality === 'low' ? 0.3 : quality === 'high' ? 1 : spare ? 0.7 : 0.45,
    solid:
      raining || storm.power > 0 || storm.white > 0 || storm.lying
        ? [...[...chunks.values()].map((c) => c.group), estate.group]
        : [],
  });
  winter.off = deep > 0.5 && player.y < -2;
  winter.share(storm.shared.at.value, storm.white, mats.leaf.sprig, mats.leaf);
  winter.update(dt, { show: (!flight.high && deep < 0.5 && !title.on) || title.on, flat: !fold.on });
  air.update(dt, {
    chunks,
    season: winter.look,
    buried: winter.ground.snow,
    eye: camera.position,
    share: quality === 'low' ? 0.4 : quality === 'high' || spare ? 1 : 0.6,
    show: !dry && deep < 0.5,
    hour,
    wet: wetness,
    storm: storm.fury,
    floor: (x, z, y) => floorAt(x, z, y, y),
  });
  fire.draw(dt, { show: deep < 0.5 && !flight.high, wind: 0.3 + storm.fury, night: U.night.value });
  neon.update(dt, { chunks, eye: camera.position, hour, isOpen, show: deep < 0.5 && !flight.high, calm: weapons.calm });
  pigeons.update(Math.min(dt, 0.1), {
    chunks,
    eye: camera.position,
    share: quality === 'low' ? 0.6 : 1,
    show: !dry && deep < 0.5 && !fold.on,
    good: hour > 6.2 && hour < 20 && !raining,
    shadows: quality === 'high',
  });
}
let wheeled = 0;
function look(dx, dy, s = 0.0021) {
  if (hud.wheel) {
    hud.steer(dx, dy);
    return;
  }
  if (vehicle) {
    driving.look(dx, dy, s);
    return;
  }
  player.yaw -= dx * s;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * s, -1.35, 1.35);
}
// Streets bend, but only in the picture. Whoever goes straight on there has to turn a little here, and steer along with the street.
const climbs = (x, z, dx, dz) => (player.y < -1 || player.y > 2 || lie.k <= 0 ? 0 : lie.slope.grade(x, z, dx, dz));
function stride(dt) {
  const x = player.x,
    z = player.z;
  move(dt);
  if (
    !started ||
    paused ||
    lie.k <= 0 ||
    rides.on ||
    fold.on ||
    (player.x === x && player.z === z) ||
    Math.hypot(player.x - x, player.z - z) > 4
  )
    return;
  const y = player.yaw,
    s = -Math.sin(y),
    c = -Math.cos(y),
    a = lie.turn(x, z, s, c) - lie.turn(player.x, player.z, s, c);
  if (!a) return;
  const v = vehicle;
  if (v) {
    if (v.wreck || !fits(v, v.x, v.z, v.yaw + a)) return;
    v.yaw += a;
    bodywork.seat(v);
  } else if (bikes.on) bikes.on.yaw += a;
  player.yaw = y + a;
}
function move(dt) {
  if (!started || paused) return;
  const forward = command.on ? 0 : (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - touch.z,
    strafe = command.on ? 0 : (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x;
  if (flight.on) {
    flight.move(dt, forward, strafe);
    return;
  }
  if (giant.on) {
    giant.move(dt, forward, strafe);
    return;
  }
  if (vehicle) {
    const v = vehicle,
      arrow = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0),
      fit = (n) => THREE.MathUtils.clamp(n, -1, 1),
      throttle = fit(forward + arrow('ArrowUp', 'ArrowDown')),
      wheel = fit(strafe + arrow('ArrowRight', 'ArrowLeft')),
      hand = keys.has('Space'),
      H = tuned(HANDLING[v.type], v.tune);
    // After a hard crash the physics engine moves the car until it runs straight again.
    if (v.wreck) {
      v.slip = v.spin = v.side = 0;
      physics.push(v, throttle);
      bodywork.seat(v);
      driving.update(v, dt, 0, hand, weapons.calm);
      Object.assign(player, { x: v.x, z: v.z, y: v.y, vy: 0, yaw: v.yaw });
      $('speed').textContent = Math.round(Math.abs(v.speed) * 3.6);
      return;
    }
    // Flat tires: slower, and it pulls to that side.
    const yaw0 = v.yaw,
      flat = v.harm?.flat ? limp(v.harm.flat) : null;
    if (flat) v.yaw -= flat.pull * dt * 0.22 * Math.min(1, Math.abs(v.speed) / 10) * Math.sign(v.speed);
    const held = E.upkeep.busy,
      climb = v.y < 0.5 && Math.abs(v.speed) > 0.8 ? climbs(v.x, v.z, -Math.sin(v.yaw), -Math.cos(v.yaw)) : 0,
      now = drive(
        climb ? { ...v, speed: v.speed - climb * 6.5 * dt } : v,
        H,
        {
          throttle: held ? 0 : throttle,
          steer: held ? 0 : wheel,
          hand: hand || held,
          wet: inTunnel(v.x, v.y, v.z) ? 0 : Math.max(wetness, winter.slick(v.x, v.z)),
          limit: (flat?.speed ?? 1) * engine(v.harm).speed * E.upkeep.power(v),
        },
        dt,
      ),
      push = now.push;
    Object.assign(v, now);
    // Turning beside a wall pushes the car away from it; without room it cannot turn.
    if (v.yaw !== yaw0 && !fits({ ...v, yaw: yaw0 }, v.x, v.z, v.yaw)) {
      const w = wedged(v),
        x = v.x + w.nx * (w.deep + 0.005),
        z = v.z + w.nz * (w.deep + 0.005);
      if ((w.nx || w.nz) && !(wedged(v, x, z)?.deep > 0.02)) {
        v.x = x;
        v.z = z;
      } else {
        v.yaw = yaw0;
        v.spin = 0;
      }
    }
    let [mx, mz] = across(v),
      nx = v.x + mx * dt,
      nz = v.z + mz * dt;
    E.scars.ram(v, nx, nz, dt);
    const met = physics.impact(v, nx, nz);
    if (met === true) return;
    // Grazing a wall: the car slides along it.
    const along = (axis) => {
      Object.assign(v, scrape(v, axis, dt));
      [mx, mz] = across(v);
      nx = v.x + mx * dt;
      nz = v.z + mz * dt;
    };
    if (met) {
      const into = Math.abs(met === 'x' ? mx : mz);
      if (into > 3 && !v.crash)
        bodywork.dent(
          v,
          v.x + (met === 'x' ? Math.sign(mx) * 2 : -Math.sin(v.yaw) * Math.sign(v.speed) * 1.2),
          v.z + (met === 'z' ? Math.sign(mz) * 2 : -Math.cos(v.yaw) * Math.sign(v.speed) * 1.2),
          into + 3.5,
        );
      v.crash = Math.max(v.crash || 0, 0.6);
      along(met);
    }
    const bump = physics.touching(v, nx, nz);
    if (bump && Math.abs(v.speed) > 1.5) bump.v *= 0.4;
    // One collision counts once, however long the cars stay in touch.
    v.crash = Math.max(0, (v.crash || 0) - dt);
    if (bump && Math.abs(v.speed) > 6) {
      if (!v.crash) cover.event('crash', v.x, v.z);
      v.crash = 1.5;
    }
    // Another car stops the player, but never holds them: they can always move away from it, and push a police car aside.
    const away = bump && physics.parting(v, nx, nz, bump),
      pushed = bump && !away && pursuit.shove(bump, nx - v.x, nz - v.z);
    if (pushed) v.speed *= Math.pow(0.25, dt);
    if (bump) v.side *= Math.pow(0.02, dt);
    // On the embassy's hill cars follow the ground, and stop where it is too steep.
    const ny = rideHeight(nx, nz, v.y),
      run = Math.hypot(nx - v.x, nz - v.z),
      ax = nx - Math.sin(v.yaw) * Math.sign(v.speed),
      az = nz - Math.cos(v.yaw) * Math.sign(v.speed),
      low = layered(coord(nz)),
      steep = onGrounds(nx, nz)
        ? Math.abs(heightAt(ax, az) - heightAt(nx, nz)) > 0.75
        : inShaft(ax, az) || (low && (groundAt(ax, az, v.y) - ny > 0.75 || (valleyRow(coord(nz)) && ny < WATER - 0.2)));
    const shut = (x, z) => !fits(v, x, z, v.yaw, Math.max(v.y, ny));
    let wall = shut(nx, nz);
    if (wall && !bump && !steep) {
      const axis = !shut(v.x, nz) ? 'x' : !shut(nx, v.z) ? 'z' : null;
      if (axis && Math.abs(axis === 'x' ? mx : mz) < Math.max(1.5, Math.hypot(mx, mz) * 0.6)) {
        along(axis);
        wall = shut(nx, nz);
      }
    }
    if ((!bump || away || pushed) && !steep && !wall) {
      totalDriven += Math.hypot(nx - v.x, nz - v.z);
      v.x = nx;
      v.z = nz;
      v.y += (ny - v.y) * Math.min(1, 0.12 + run * 1.5);
    } else if (bump || steep || !physics.wall(v)) {
      v.speed *= -0.22;
      v.side *= -0.2;
      v.spin = 0;
    }
    {
      const s = Math.sin(v.yaw) * 1.4,
        c = Math.cos(v.yaw) * 1.4,
        t = Math.atan2(rideHeight(v.x - s, v.z - c, v.y) - rideHeight(v.x + s, v.z + c, v.y), 2.8);
      v.pitch += (t - v.pitch) * Math.min(1, dt * 10);
    }
    driving.update(v, dt, push, hand, weapons.calm);
    bodywork.seat(v);
    Object.assign(player, { x: v.x, z: v.z, y: v.y, vy: 0, yaw: v.yaw });
    $('speed').textContent = Math.round(Math.abs(v.speed) * 3.6);
    return;
  }
  if (keys.has('ArrowLeft')) player.yaw += dt * 1.65;
  if (keys.has('ArrowRight')) player.yaw -= dt * 1.65;
  if (keys.has('ArrowUp')) player.pitch = Math.min(1.35, player.pitch + dt * 1.2);
  if (keys.has('ArrowDown')) player.pitch = Math.max(-1.35, player.pitch - dt * 1.2);
  if (rides.on) {
    rides.walk(forward, strafe, dt);
    return;
  }
  if (hide.on) return;
  if (E.vigor.busy) {
    E.vigor.moved(!!(forward || strafe || keys.has('Space')));
    return;
  }
  if (climb.on) {
    climb.move(Math.sign(forward), dt);
    return;
  }
  let co = Math.cos(player.yaw),
    si = Math.sin(player.yaw),
    len = Math.max(1, Math.hypot(forward, strafe)),
    speed = fly
      ? 22
      : fold.light && !player.grounded
        ? 14
        : keys.has('ShiftLeft') || keys.has('ShiftRight')
          ? cover.story
            ? 8.8
            : 10.8
          : cover.story
            ? 4.2
            : 5.9;
  speed *= fly ? 1 : E.vigor.run(E.running(), dt);
  let dx = (((strafe * co - forward * si) * speed) / len) * dt,
    dz = (((-strafe * si - forward * co) * speed) / len) * dt;
  const x0 = player.x,
    z0 = player.z;
  if (!fly && !bikes.on && dt > 0) {
    player.mx = glide(player.mx || 0, dx / dt, player.grounded, dt);
    player.mz = glide(player.mz || 0, dz / dt, player.grounded, dt);
    dx = player.mx * dt;
    dz = player.mz * dt;
  } else player.mx = player.mz = 0;
  if (bikes.on) [dx, dz] = bikes.push(dt, forward, strafe, keys.has('ShiftLeft') || keys.has('ShiftRight'));
  if (fly) {
    player.x += dx;
    player.z += dz;
    if (keys.has('Space')) player.y += 12 * dt;
    if (keys.has('ShiftLeft') || keys.has('ShiftRight')) player.y -= 12 * dt;
    player.y = THREE.MathUtils.clamp(player.y, groundAt(player.x, player.z, player.y) + 0.005, 115);
    return;
  }
  // Thrown by a car. Fades within a second.
  if (player.kx || player.kz) {
    dx += player.kx * dt;
    dz += player.kz * dt;
    const k = Math.pow(0.03, dt);
    player.kx *= k;
    player.kz *= k;
    if (Math.hypot(player.kx, player.kz) < 0.3) player.kx = player.kz = 0;
  }
  player.pace = dt > 0 ? Math.hypot(dx, dz) / dt : 0;
  const free = (x, z) =>
    !blocked(x, player.y, z) && !(life.hit(x, z, 0.3, player.y) && !life.hit(player.x, player.z, 0.3, player.y));
  // Wading through the river is slow.
  if (valleyRow(coord(player.z)) && player.y < WATER - 0.25) {
    dx *= 0.5;
    dz *= 0.5;
  }
  // Steep ground is climbed slowly, so nobody runs up a cliff, and nobody is ever stuck below one.
  if (player.grounded) {
    const up = subway.L && player.y < 0.2 ? 0 : groundAt(player.x + dx, player.z + dz, player.y) - player.y,
      most = 2.6 * dt;
    if (up > most && up > Math.hypot(dx, dz) * 0.9) {
      dx *= most / up;
      dz *= most / up;
    }
  }
  if (free(player.x + dx, player.z)) player.x += dx;
  else player.mx = 0;
  if (free(player.x, player.z + dz)) player.z += dz;
  else player.mz = 0;
  if (leap.tick(player.grounded, dt)) {
    if (!fold.on) cover.event('jump');
    player.vy = 6.3;
    player.grounded = false;
  }
  let old = player.y;
  player.vy = fold.light && !player.grounded ? fold.fall(player.vy, dt, keys.has('Space')) : player.vy - 17.5 * dt;
  let y = old + player.vy * dt;
  if (player.vy > 0) {
    let cap = ceiling(player.x, player.z, old, y);
    if (cap !== null) {
      y = cap;
      player.vy = 0;
    }
  }
  let f = floorAt(player.x, player.z, y, old);
  if (player.vy <= 0 && y <= f) {
    if (!player.grounded && player.vy < -3) {
      eyes.land(-player.vy);
      sound('step', Math.min(3, 1 - player.vy * 0.14));
      const n = cover.story && !bikes.on && !fold.light ? thud(-player.vy) : 0;
      if (n) pursuit.hurt(n, 'fall');
    }
    y = f;
    player.vy = 0;
    player.grounded = true;
  } else player.grounded = false;
  player.y = y;
  if (bikes.on) bikes.moved(x0, z0, dt);
}
let walkPhase = 0,
  stepCount = 0,
  wetness = 0,
  motor = null;
const leap = new Leap(),
  eyes = new Eyes();
// The view widens with speed.
function widen(want, dt) {
  if (photos.on) want = (2 * Math.atan(Math.tan((want * Math.PI) / 360) / photos.zoom) * 180) / Math.PI;
  const f = camera.fov + (want - camera.fov) * (1 - Math.exp(-5 * (dt || 0)));
  if (Math.abs(f - camera.fov) > 0.01) {
    camera.fov = f;
    camera.updateProjectionMatrix();
  }
}
// The street soaks quickly and dries slowly.
function soak(dt) {
  const to = raining ? 1 : winter?.ground.wet || 0;
  if (wetness !== to)
    wetness = wetness < to ? Math.min(to, wetness + dt / (raining ? 7 : 60)) : Math.max(to, wetness - dt / 45);
  U.wet.value = wetness;
  mats.road.roughness = 0.93 - 0.55 * wetness;
  mats.road.color.setScalar(1 - 0.38 * wetness);
  mats.pave.roughness = 0.9 - 0.4 * wetness;
  mats.pave.color.setScalar(1 - 0.25 * wetness);
}
function hum() {
  const ridden = bikes.on?.kind ? bikes.on : null;
  if (!motor && (vehicle || ridden) && recorded.ctx) motor = new Motor(recorded);
  if (!motor) return;
  if (ridden && !paused) {
    const g = gears(ridden.v, MOTOS[ridden.kind].top, ridden.gear);
    ridden.gear = g.gear;
    motor.set({
      rpm: g.rpm,
      load: ridden.push || 0,
      slip: ridden.braking && ridden.v > 9 ? 3.2 : 0,
      pitch: MOTOS[ridden.kind].pitch,
      wet: wetness,
    });
    return;
  }
  if (!vehicle || paused) {
    motor.set(null);
    return;
  }
  const v = vehicle,
    g = gears(v.speed, tuned(HANDLING[v.type], v.tune).top, v.gear);
  v.gear = g.gear;
  motor.set({
    rpm: g.rpm,
    load: keys.has('KeyW') || keys.has('ArrowUp') || touch.z < -0.1 ? 1 : 0,
    slip: v.wreck ? 0 : v.slip || 0,
    heavy: VEHICLES[v.type].H > 2.2,
    wet: wetness,
  });
}
const bikeSeen = new THREE.Vector3();
function updateCamera(dt) {
  if (title.camera(dt || 0)) {
    eyes.reset();
    return;
  }
  if (command.on) {
    widen(62, dt);
    eyes.reset();
    command.camera(dt || 0);
    return;
  }
  if (flight?.on) {
    widen(72 + (weapons.calm || !flight.burn ? 0 : 14), dt);
    eyes.reset();
    flight.camera(dt || 0);
    return;
  }
  if (giant?.on) {
    widen(giant.riding ? 74 : 66, dt);
    eyes.reset();
    giant.camera(dt || 0);
    return;
  }
  if (vehicle) {
    widen(68 + (weapons.calm ? 0 : driving.rush * 13), dt);
    driving.camera(vehicle, dt || 0, weapons.calm);
    eyes.reset();
    return;
  }
  driving.rush = 0;
  if (bikes.on) {
    const pace = bikes.on.kind ? Math.min(1, Math.abs(bikes.on.v) / 40) : 0;
    widen(68 + (weapons.calm ? 0 : pace * 16), dt);
    eyes.reset();
    // The camera travels along, and only then swings into place, or it would fall far behind a fast bike.
    {
      const c = bikeSeen,
        mx = player.x - c.x,
        my = player.y - c.y,
        mz = player.z - c.z;
      if (pace && Math.hypot(mx, my, mz) < 4) {
        camera.position.x += mx * 0.97;
        camera.position.y += my * 0.9;
        camera.position.z += mz * 0.97;
      }
      bikeSeen.copy(player);
    }
    // Behind the rider, but never on the far side of a wall.
    const a = player.yaw,
      h = player.y + 1.55,
      cp = Math.cos(player.pitch * 0.7),
      sp = Math.sin(player.pitch * 0.7);
    let d = 4.4 + pace * 1.2,
      x,
      y,
      z;
    for (;;) {
      x = player.x + Math.sin(a) * d * cp;
      z = player.z + Math.cos(a) * d * cp;
      y = Math.max(player.y + 0.5, h + 0.75 - sp * d);
      if (d < 1.2 || (clearLine(player.x, h, player.z, x, y, z) && !blocked(x, y - EYE + 0.2, z, 0.12))) break;
      d -= 0.45;
    }
    camera.position.lerp(new THREE.Vector3(x, y, z), 1 - Math.pow(0.0004, dt || 0));
    if (camera.position.distanceTo(player) > 9) camera.position.set(x, y, z);
    camera.lookAt(player.x - Math.sin(a) * 1.6, h - 0.15 + sp * 2, player.z - Math.cos(a) * 1.6);
    camera.updateMatrixWorld();
    return;
  }
  let walking =
    started &&
    !paused &&
    !fly &&
    !E.vigor?.busy &&
    !giant?.on &&
    !rides.on &&
    !hide.on &&
    !climb.on &&
    (keys.has('KeyW') ||
      keys.has('KeyA') ||
      keys.has('KeyS') ||
      keys.has('KeyD') ||
      Math.abs(touch.x) + Math.abs(touch.z) > 0.1) &&
    player.grounded;
  // How much the hands swing: 0 standing, 1 walking, 2 running.
  player.stride =
    (player.stride || 0) +
    ((walking && player.pace > 0.4 ? (keys.has('ShiftLeft') ? 2 : 1) : 0) - (player.stride || 0)) *
      Math.min(1, (dt || 0) * 7);
  player.phase = walkPhase;
  if (walking) walkPhase += dt * (keys.has('ShiftLeft') ? 14 : 9);
  let bob = walking ? Math.sin(walkPhase) * 0.03 : 0;
  if (walking && Math.floor(walkPhase / Math.PI / 2) !== stepCount) {
    stepCount = Math.floor(walkPhase / Math.PI / 2);
    sound('step', keys.has('ShiftLeft') ? 1.5 : 1);
  }
  const ran = walking && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && player.pace > 5.5,
    side = walking ? (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x : 0;
  let up = 0;
  if (rides.on || fly) eyes.reset();
  else up = eyes.tick(player.y, player.grounded, side, ran, dt || 0);
  const calm = weapons.calm;
  if (calm) up = eyes.lift;
  widen(68 + (calm ? 0 : eyes.wide * 6), dt);
  if (transit.camera(camera)) return;
  if (hide.on) camera.position.set(...hide.eye());
  else camera.position.set(player.x, player.y + rides.eyes + (E.vigor?.low || 0) + (calm ? 0 : bob) + up, player.z);
  camera.rotation.set(player.pitch, player.yaw, calm ? 0 : eyes.tilt, 'YXZ');
  camera.updateMatrixWorld();
}
function updateEffects(dt) {
  collapseUpdate(dt);
  for (let i = dust.length - 1; i >= 0; i--) {
    let p = dust[i];
    p.age += dt;
    if (p.age > p.life) {
      scene.remove(p.m);
      p.m.material.dispose();
      dust.splice(i, 1);
      continue;
    }
    p.m.position.addScaledVector(p.v, dt);
    p.m.scale.setScalar(p.size * (1 + p.age * 1.3));
    p.m.material.opacity = 0.66 * (1 - p.age / p.life);
  }
  for (let i = rings.length - 1; i >= 0; i--) {
    let p = rings[i];
    p.age += dt;
    p.m.scale.setScalar(0.5 + p.age * 12);
    p.m.material.opacity = Math.max(0, 0.82 - p.age * 1.28);
    if (p.age > 0.7) {
      scene.remove(p.m);
      p.m.geometry.dispose();
      p.m.material.dispose();
      rings.splice(i, 1);
    }
  }
}
let mc = null,
  MS = 240,
  scale = 1,
  names = null; // names: collects letters instead of drawing them, for the radar, which turns
// The embassy's grounds on the map: land, the house, and then the driveway over both.
function drawGrounds(l, px, pz) {
  const x0 = Math.max(l.x - HALF, EMBASSY.ix * CELL - EDGE),
    x1 = Math.min(l.x + HALF, EMBASSY.ix * CELL + EDGE),
    z0 = Math.max(l.z - HALF, EMBASSY.iz * CELL - EDGE),
    z1 = Math.min(l.z + HALF, EMBASSY.iz * CELL + EDGE);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const a = x0 + ((x1 - x0) * i) / 4,
        b = z0 + ((z1 - z0) * j) / 4,
        h = heightAt(a + (x1 - x0) / 8, b + (z1 - z0) / 8);
      mc.fillStyle = h < -10 ? '#6fa3a8' : h < -1 ? '#5d7a52' : h < 13 ? '#6f9459' : h < 25 ? '#86a867' : '#8a7d70';
      mc.fillRect(px(a), pz(b), ((x1 - x0) * scale) / 4 + 0.6, ((z1 - z0) * scale) / 4 + 0.6);
    }
}
// What lies between two blocks without a street, and a park that is a hill: lighter towards the top.
const BETWEEN = {
  stadium: '#7fa955',
  green: '#7ca76e',
  fuel: '#5b6f6c',
  promenade: '#c9b894',
  market: '#d0a878',
  alley: '#8c9386',
  court: '#b98a68',
  parking: '#5b6f6c',
  basin: '#8fc0c8',
};
function drawBetween(l, px, pz) {
  const base = mc.fillStyle,
    D = HALF - LOT / 2 + 0.6;
  for (const s in l.sides) {
    const [a, b] = SIDES[s],
      x = l.x + a * (LOT / 2 + D / 2 - 0.3),
      z = l.z + b * (LOT / 2 + D / 2 - 0.3);
    mc.fillStyle = BETWEEN[l.sides[s].kind];
    const w = a ? D : LOT,
      d = a ? LOT : D;
    mc.fillRect(px(x - w / 2), pz(z - d / 2), w * scale, d * scale);
  }
  for (const i of [0, -1])
    for (const j of [0, -1])
      if (l.inner(i, j)) {
        mc.fillStyle = BETWEEN.promenade;
        mc.fillRect(px(l.x + (i ? -HALF : LOT / 2 - 0.3)), pz(l.z + (j ? -HALF : LOT / 2 - 0.3)), D * scale, D * scale);
      }
  mc.fillStyle = base;
}
function drawHill(l, px, pz) {
  for (const [k, c] of [
    [1, '#7ca76e'],
    [0.62, '#8db97c'],
    [0.34, '#a3c98e'],
    [0.14, '#bcd9a2'],
  ]) {
    mc.fillStyle = c;
    if (k === 1) mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
    else {
      mc.beginPath();
      mc.arc(px(l.x + l.hill.x), pz(l.z + l.hill.z), k * 22 * scale, 0, 7);
      mc.fill();
    }
  }
}
function drawDrive(pt) {
  mc.strokeStyle = '#e8c78c';
  mc.lineWidth = 3;
  mc.lineJoin = 'round';
  mc.beginPath();
  for (const q of DRIVE) mc.lineTo(...pt(EMBASSY.ix * CELL + q.x, EMBASSY.iz * CELL + q.z));
  mc.stroke();
  const b = layout(EMBASSY.ix, EMBASSY.iz).bs[0];
  mc.fillStyle = '#f3e3c4';
  mc.beginPath();
  for (const [i, k] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ])
    mc.lineTo(...pt(b.x + (i * b.w) / 2, b.z + (k * b.d) / 2));
  mc.fill();
  mc.fillStyle = '#5a8fc0';
  mc.beginPath();
  mc.arc(...pt(b.x + 2.3, b.z), 4, 0, 7);
  mc.fill();
}
// A river valley on the map: meadow, river, the winding road (dashed where it is in the tunnel) and the street bridges.
function drawValley(l, px, pz) {
  const V = l.valley,
    x0 = l.x - HALF,
    z0 = l.z - HALF,
    line = (f, w, c, dash) => {
      mc.strokeStyle = c;
      mc.lineWidth = w;
      mc.setLineDash(dash || []);
      mc.beginPath();
      for (let x = x0 - 1; x <= x0 + CELL + 1; x += 5) mc.lineTo(px(x), pz(V.z + f(along(V, x))));
      mc.stroke();
      mc.setLineDash([]);
    };
  mc.save();
  mc.beginPath();
  mc.rect(px(x0), pz(z0), CELL * scale + 0.6, CELL * scale + 0.6);
  mc.clip();
  mc.fillStyle = '#6f9459';
  mc.fillRect(px(x0), pz(V.z - 48), CELL * scale + 1, 96 * scale);
  line(riverV, 24 * scale, '#6fa9b8');
  const hill = Math.abs(along(V, l.x)) < PORTAL + 20;
  line(roadV, 10 * scale, '#33413f', hill ? [5, 4] : null);
  line(roadV, 7 * scale, '#c9c0a6', hill ? [5, 4] : null);
  mc.restore();
  for (const s of [-1, 1])
    if (bridge(V, s > 0 ? l.ix : l.ix - 1)) {
      mc.fillStyle = '#e8ddc2';
      mc.fillRect(px(l.x + s * HALF) - (s > 0 ? 8 * scale : 0), pz(z0), 8 * scale, CELL * scale);
    }
}
// Subway lines and their stations.
function drawLines(pt, cx, cz, R = 4) {
  for (let k = cz - R; k <= cz + R; k++) {
    if (!subwayLine(k)) continue;
    const c = '#' + LINE_COLOR(k).toString(16),
      z = (k + 0.5) * CELL;
    mc.strokeStyle = c;
    mc.lineWidth = 2.5;
    mc.setLineDash([6, 4]);
    mc.beginPath();
    for (let i = cx - R; i <= cx + R + 1; i++) mc.lineTo(...pt((i - 0.5) * CELL, z));
    mc.stroke();
    mc.setLineDash([]);
    for (let i = cx - R; i <= cx + R; i++)
      if (stationBlock(i, k)) {
        const [x, y] = pt(i * CELL, k * CELL);
        mc.fillStyle = c;
        mc.fillRect(x - 9, y - 9, 18, 18);
        mc.font = '900 14px sans-serif';
        mc.textAlign = 'center';
        mc.textBaseline = 'middle';
        mc.fillStyle = '#fff';
        mc.fillText('M', x, y + 1);
      }
  }
}
// The city round a place, as the canvas in `mc` shows it: r blocks each way.
function cityMap(ox, oz, r) {
  mc.fillStyle = '#405753';
  mc.fillRect(0, 0, MS, MS);
  const px = (x) => (x - ox) * scale + MS / 2,
    pz = (z) => (z - oz) * scale + MS / 2,
    cx = coord(ox),
    cz = coord(oz),
    here = lie.shift(ox, oz),
    pt = (x, z) => {
      const [a, b] = lie.shift(x, z);
      return [px(x + a - here[0]), pz(z + b - here[1])];
    };
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++) {
      let l = layout(a, b),
        k = chunkKey(a, b);
      // Every block leans as it does in the city.
      const X = px(a * CELL),
        Z = pz(b * CELL),
        h = CELL / 2 - 0.01,
        [A, B, C, D] = [
          [-h, -h],
          [h, -h],
          [-h, h],
          [h, h],
        ].map(([u, v]) => pt(a * CELL + u, b * CELL + v)),
        g = (n) => [
          (B[n] + D[n] - A[n] - C[n]) / 4 / h / scale,
          (C[n] + D[n] - A[n] - B[n]) / 4 / h / scale,
          (A[n] + B[n] + C[n] + D[n]) / 4,
        ],
        [ux, vx, tx] = g(0),
        [uz, vz, tz] = g(1);
      mc.setTransform(ux, uz, vx, vz, tx - ux * X - vx * Z, tz - uz * X - vz * Z);
      if (l.estate) {
        drawGrounds(l, px, pz);
        continue;
      }
      if (l.valley) {
        drawValley(l, px, pz);
        continue;
      }
      mc.fillStyle = visited.has(k) ? '#a5a994' : '#778b81';
      mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
      if (l.sides) drawBetween(l, px, pz);
      if (l.hill) drawHill(l, px, pz);
      else if (l.cut) {
        const h = LOT / 2,
          k = l.cut,
          X = px(l.x),
          Z = pz(l.z),
          q = h * scale,
          line = (w, c) => {
            mc.strokeStyle = c;
            mc.lineWidth = w * scale;
            mc.beginPath();
            mc.moveTo(X - q * 1.03, Z - k * q * 1.03);
            mc.lineTo(X + q * 1.03, Z + k * q * 1.03);
            mc.stroke();
          };
        mc.save();
        mc.beginPath();
        mc.rect(X - q - 0.5, Z - q - 0.5, q * 2 + 1, q * 2 + 1);
        mc.clip();
        mc.fillStyle = '#7ca76e';
        mc.fillRect(X - q, Z - q, q * 2, q * 2);
        line(BROAD * 2, '#405753');
        line(MEDIAN * 2, '#7ca76e');
        mc.restore();
      } else if (l.park) {
        mc.fillStyle = '#7ca76e';
        mc.fillRect(px(l.x - LOT / 2), pz(l.z - LOT / 2), LOT * scale, LOT * scale);
        mc.fillStyle = '#a3cdd1';
        mc.beginPath();
        mc.arc(px(l.x), pz(l.z), 4, 0, Math.PI * 2);
        mc.fill();
      } else if (l.stadium) {
        const k = l.ix === CORNER.x ? -1 : 1,
          q = l.iz === CORNER.z ? -1 : 1,
          X = l.x - (k * CELL) / 2,
          Z = l.z - (q * CELL) / 2,
          R = (c, w, d) => {
            mc.fillStyle = c;
            mc.fillRect(px(Math.min(X, X + k * w)), pz(Math.min(Z, Z + q * d)), w * scale + 0.5, d * scale + 0.5);
          };
        R('#dcd6c6', 43, 36.6);
        R('#7f98a8', 39, 33);
        R('#6fa04a', 29, 21);
      } else
        for (const bb of l.bs) {
          mc.fillStyle = '#' + bb.color.toString(16).padStart(6, '0');
          mc.fillRect(px(bb.x - bb.w / 2), pz(bb.z - bb.d / 2), bb.w * scale, bb.d * scale);
          const mark = {
            bank: ['$', '#ffe27a', '#12261c'],
            weapons: ['W', '#ffa27a', '#33120c'],
            cityhall: ['★', '#ffe9b0', '#4a2f12'],
            prison: ['P', '#9fdcff', '#12283a'],
            camp: ['!', '#d3c6ff', '#2a1a4a'],
          }[bb.use];
          if (mark && names) names.push({ x: bb.x, z: bb.z, text: mark[0], c: mark[1], e: mark[2] });
          else if (mark) {
            mc.font = '900 19px sans-serif';
            mc.textAlign = 'center';
            mc.textBaseline = 'middle';
            mc.lineWidth = 4;
            mc.strokeStyle = mark[2];
            mc.strokeText(mark[0], px(bb.x), pz(bb.z));
            mc.fillStyle = mark[1];
            mc.fillText(mark[0], px(bb.x), pz(bb.z));
          }
        }
    }
  mc.setTransform(1, 0, 0, 1, 0, 0);
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++) {
      const l = layout(a, b);
      for (const s of ['e', 's'])
        if (l.sides?.[s]?.kind === 'fuel') {
          const X = l.x + (s === 'e' ? CELL / 2 : 0),
            Z = l.z + (s === 's' ? CELL / 2 : 0);
          if (names) {
            names.push({ x: X, z: Z, text: 'F', c: '#ffca5a', e: '#2a1d08', disc: true });
            continue;
          }
          const [x, y] = pt(X, Z),
            k = Math.max(6, 2.2 * scale);
          mc.fillStyle = '#ffca5a';
          mc.strokeStyle = '#2a1d08';
          mc.lineWidth = 2;
          mc.beginPath();
          mc.arc(x, y, k, 0, 7);
          mc.fill();
          mc.stroke();
          mc.fillStyle = '#2a1d08';
          mc.font = '900 ' + Math.round(k * 1.35) + 'px sans-serif';
          mc.textAlign = 'center';
          mc.textBaseline = 'middle';
          mc.fillText('F', x, y + 0.5);
        }
    }
  // The highway lies over everything.
  for (let b = cz - r; b <= cz + r; b++)
    if (freeLine(b)) {
      const z = (b + 0.5) * CELL,
        way = (w, c) => {
          mc.lineWidth = Math.max(w === 1 ? 3.4 : 2, (w === 1 ? 13 : 9.5) * scale);
          mc.strokeStyle = c;
          mc.beginPath();
          for (let a = (cx - r - 0.5) * CELL, i = 0; a <= (cx + r + 0.5) * CELL; a += 13.5, i++)
            mc[i ? 'lineTo' : 'moveTo'](...pt(a, z));
          mc.stroke();
          for (let a = cx - r; a <= cx + r; a++)
            for (const k of [b, b + 1]) {
              const R = rampOf(a, k);
              if (!R) continue;
              mc.lineWidth = Math.max(w === 1 ? 2.4 : 1.4, (w === 1 ? 5.4 : 3.6) * scale);
              mc.beginPath();
              RAMP_PATH.forEach((q, i) => {
                if (i % 6 === 0 || i === RAMP_PATH.length - 1)
                  mc[i ? 'lineTo' : 'moveTo'](...pt(R.x + R.sx * q[0], R.z + R.sz * q[1]));
              });
              mc.stroke();
            }
        };
      way(1, '#3d2f1e');
      way(0, '#f0b45a');
    }
  for (let a = cx - r; a <= cx + r; a++)
    for (let b = cz - r; b <= cz + r; b++)
      if (ringAt(a + 1, b + 1)) {
        mc.fillStyle = '#7ca76e';
        mc.beginPath();
        mc.arc(...pt(a * CELL + HALF, b * CELL + HALF), 2.9 * scale, 0, 7);
        mc.fill();
      }
  if (Math.abs(oz - EMBASSY.iz * CELL) < EDGE + CELL * r) drawDrive(pt);
  drawLines(pt, cx, cz, r + 1);
  const way = E.sports?.route() || E.phone?.path,
    m = E.phone?.mark;
  if (way?.length > 1) {
    mc.lineJoin = mc.lineCap = 'round';
    for (const [w, c] of [
      [7, '#10202a'],
      [4, '#ffcf5a'],
    ]) {
      mc.strokeStyle = c;
      mc.lineWidth = (names ? w * 1.5 : (w * MS) / 480) + 1.2;
      mc.beginPath();
      way.forEach(([x, z], i) => {
        const [a, b] = way[i - 1] || [x, z],
          n = Math.ceil(Math.hypot(x - a, z - b) / CELL) || 1;
        for (let k = 1; k <= n; k++) mc.lineTo(...pt(a + ((x - a) * k) / n, b + ((z - b) * k) / n));
      });
      mc.stroke();
    }
  }
  if (m && !names) {
    mc.fillStyle = '#ff6a4a';
    mc.strokeStyle = '#10202a';
    mc.lineWidth = 2;
    mc.beginPath();
    mc.arc(...pt(m.x, m.z), MS / 42, 0, 7);
    mc.fill();
    mc.stroke();
  }
  return [pt, cx, cz];
}
// The same, for the radar: letters are returned, not drawn, because it turns.
function paintMap(canvas, s) {
  const was = [mc, MS, scale];
  mc = canvas.getContext('2d');
  MS = canvas.width;
  scale = s;
  names = [];
  cityMap(player.x, player.z, Math.ceil(MS / s / CELL / 2));
  const out = names;
  names = null;
  [mc, MS, scale] = was;
  return out;
}
const hex = (c) => '#' + c.toString(16).padStart(6, '0');
// What moves or matters on the radar. rim: it waits on the edge when it is farther away.
function blips() {
  const L = [];
  for (const c of life.cars)
    L.push({
      x: c.x,
      z: c.z,
      r: c.unit ? (c.siren ? 4 : 2.4) : c.works ? 3.4 : 1.8,
      c: c.enemy
        ? '#ff4a38'
        : c.wagon || c.carrier
          ? '#9fdcff'
          : c.works
            ? '#ff9a2a'
            : !c.unit
              ? '#f4f1e4'
              : c.siren && Math.floor(life.t * 2) % 2
                ? '#ff4a38'
                : '#5a8cff',
    });
  for (const p of life.people)
    if (p.state === 'down') continue;
    else if (p.soldier)
      L.push({ x: p.x, z: p.z, r: p.leader ? 4.5 : 3.4, c: hex(TEAMS[p.team || 0].color), e: '#0d2430' });
    else if (p.y < 1) {
      const hunts = p.warden && !p.leaving && !p.guard;
      L.push({
        x: p.x,
        z: p.z,
        r: hunts ? 3.6 : 1.1,
        c: hunts ? '#ff4a38' : '#a8f07a',
        e: hunts ? '#2a0b08' : undefined,
      });
    }
  {
    const q = happen.mark;
    if (q) L.push({ x: q.x, z: q.z, rim: true, text: '!', c: '#c78bff' });
  }
  {
    const q = E.fest?.mark();
    if (q) L.push({ x: q.x, z: q.z, rim: true, text: q.icon, c: '#ff9ac2' });
  }
  for (const t of leaders.signals()) {
    const [a, b] = PLACES[t.id].mark;
    L.push({ x: a * CELL, z: b * CELL, rim: true, pulse: 5 + 3 * Math.abs(Math.sin(life.t * 2)), c: hex(t.color) });
  }
  {
    const m = pocket.mark;
    if (m) L.push({ x: m.x, z: m.z, rim: true, text: '●', c: '#ff6a4a' });
  }
  {
    const t = (cover.story || battle.on || sports.race.on) && aim();
    if (t) L.push({ x: t.x, z: t.z, rim: true, c: '#ffd38c' });
  }
  return L;
}
function mapUpdate() {
  const ox = player.x,
    oz = player.z,
    cx = coord(ox),
    cz = coord(oz);
  let l = currentChunk || layout(cx, cz),
    b = chunks
      .get(chunkKey(cx, cz))
      ?.buildings.find((b) => Math.abs(b.x - ox) < b.w / 2 && Math.abs(b.z - oz) < b.d / 2);
  const under = subway.place() || basement.place3() || freeway.place(),
    dug = l.valley && player.y < -3;
  $('district').textContent = (
    under ? under.name : b ? b.name : l.park || l.station || l.valley ? l.landmark : l.theme.name
  ).toUpperCase();
  $('place').textContent = under
    ? under.line
    : dug
      ? inTunnel(player.x, player.y, player.z)
        ? 'River Road Tunnel'
        : 'Riverside'
      : b
        ? b.purpose
        : l.theme.name;
  $('timeBtn').textContent = clockText();
  $('folk').textContent = life.people.length;
}
// The same map, larger, on the phone.
function bigMap(canvas, x, z, s) {
  const was = [mc, MS, scale];
  mc = canvas.getContext('2d');
  MS = canvas.width;
  scale = s;
  const [pt] = cityMap(x, z, Math.min(14, Math.ceil(MS / s / CELL / 2) + 1)),
    t = aim();
  if (t && t.name !== E.phone.mark?.name) {
    mc.save();
    mc.translate(...pt(t.x, t.z));
    mc.rotate(Math.PI / 4);
    mc.fillStyle = '#ffd38c';
    mc.strokeStyle = '#192b30';
    mc.lineWidth = 3;
    mc.fillRect(-9, -9, 18, 18);
    mc.strokeRect(-9, -9, 18, 18);
    mc.restore();
  }
  mc.save();
  mc.translate(...pt(player.x, player.z));
  mc.rotate(-player.yaw - lie.turn(player.x, player.z, -Math.sin(player.yaw), -Math.cos(player.yaw)));
  mc.fillStyle = '#fff';
  mc.strokeStyle = '#192b30';
  mc.lineWidth = 3;
  mc.beginPath();
  mc.moveTo(0, -15);
  mc.lineTo(11, 12);
  mc.lineTo(0, 6);
  mc.lineTo(-11, 12);
  mc.closePath();
  mc.fill();
  mc.stroke();
  mc.restore();
  [mc, MS, scale] = was;
}
function hintUpdate() {
  const hint = hud.hint;
  outline.visible = false;
  $('reticle').classList.remove('hit');
  if (vehicle && started && !paused) {
    const h = sports.hintCar() || business.hintCar() || E.upkeep.hint() || garage.hint();
    if (h) {
      hint.textContent = h;
      hint.classList.add('show');
      return;
    }
  }
  if (!started || paused || vehicle || flight.on || giant.on || cover.question) {
    hint.classList.remove('show');
    return;
  }
  if (rides.on || bikes.on || hide.on || climb.on) {
    hint.classList.remove('show');
    return;
  }
  const h = tool === REPAIR ? target() : null,
    l = findLift(),
    c = findCar(),
    who = life.talkTarget(),
    task =
      fire.hint() ||
      E.talk.hint() ||
      E.detective.hint() ||
      caper.hint() ||
      happen.hint() ||
      favours.hint() ||
      sports.hint() ||
      leaders.hint() ||
      base.hint() ||
      reign.hint() ||
      cover.hint() ||
      weapons.hint() ||
      heist.hint() ||
      store.hint() ||
      wardrobe.hint() ||
      jobs.hint() ||
      business.hint() ||
      E.flat.hint() ||
      E.vigor.hint() ||
      basement.hint() ||
      capture.hint() ||
      giant.hint() ||
      flight.hint() ||
      (cover.cover.exposed && (climb.hint() || hide.hint())),
    door = doorInReach(who, l, c),
    small = !h && !task && !vehicle ? toss.near() : null;
  if (tool === FISTS ? weapons.inReach() : (tool === PISTOL || tool === MACHINEGUN) && weapons.inSights())
    $('reticle').classList.add('hit');
  if (h) {
    const bb = h.bounds;
    outline.position.set((bb.minX + bb.maxX) / 2, (bb.minY + bb.maxY) / 2, (bb.minZ + bb.maxZ) / 2);
    outline.scale.set(bb.maxX - bb.minX + 0.045, bb.maxY - bb.minY + 0.045, bb.maxZ - bb.minZ + 0.045);
    outline.visible = true;
    hint.textContent = 'Restore · ' + h.name;
    $('reticle').classList.add('hit');
  } else if (task) hint.textContent = task;
  else if (small) {
    hint.textContent = toss.hint(small);
    const b = small.r * 1.25;
    outline.position.copy(small.at);
    outline.scale.set(b, b, b);
    outline.visible = false;
    $('reticle').classList.add('hit');
  } else if (toss.held && !door && !who && !l && !c) hint.textContent = 'Hold to aim, let go to throw · E · Put down';
  else if (door)
    hint.textContent =
      'E · ' +
      (door.shutter ? (door.open ? 'Lower shutter' : 'Raise shutter') : door.open ? 'Close door' : 'Open door');
  else if (who && !l)
    hint.textContent = 'E · Talk to ' + (who.soldier ? who.name : who.name.split(' ')[0]) + ' · ' + life.describe(who);
  else if (rides.near() || rides.force) hint.textContent = rides.hint();
  else if (!l && !c && transit.hint()) hint.textContent = transit.hint();
  else if (!l && !c && fest.hint()) hint.textContent = fest.hint();
  else if (bikes.near()) hint.textContent = bikes.hint();
  else if (l)
    hint.textContent =
      l.f === l.b.n
        ? 'E · Return to street'
        : l.f === 0 && E.flat.mine(l.b)
          ? 'E · Take lift up to your flat'
          : 'E · Take lift to next floor';
  else if (climb.near()) hint.textContent = climb.hint();
  else if (!l && hide.near()) hint.textContent = hide.hint();
  else if (c) hint.textContent = 'E · Drive car';
  else if (!l && winter.near()) hint.textContent = winter.hint();
  else if (!l && firstAid.near()) hint.textContent = firstAid.hint();
  else if (paper.stand()) hint.textContent = paper.hint();
  else if (!l && labels.near()) hint.textContent = labels.hint();
  else if (E.flat.idle()) hint.textContent = E.flat.idle();
  else {
    hint.classList.remove('show');
    return;
  }
  hint.classList.add('show');
}
function start(lock = true) {
  started = true;
  paused = false;
  title.leave();
  menu.leave();
  document.body.classList.add('playing');
  if (lock && matchMedia('(pointer:fine)').matches) {
    try {
      renderer.domElement.requestPointerLock?.()?.catch?.(() => notify('Drag to look, or use arrow keys.'));
    } catch {
      notify('Drag to look, or use arrow keys.');
    }
  }
}
const menu = new Menu();
// Closes the menu, whether or not a game is running behind it.
function leaveMenu(lock) {
  if (started) start(lock);
  else {
    paused = false;
    const v = menu.view;
    menu.leave();
    title.show(cover.s);
    $('welcome').querySelector(`[data-menu="${v}"]`)?.focus({ preventScroll: true });
  }
}
// The wiki opens over the title page or the pause menu, and leaves the reader where they were.
function readWiki(id) {
  if (started && !paused) return;
  guide.enter(id);
}
function showMenu(view = 'main') {
  command.open(false);
  pocket.open(false);
  $('foldBtn').classList.toggle('hidden', !fold.log.own);
  $('giantBtn').classList.toggle('hidden', !giant.log.own);
  if (['journal', 'paper', 'safe', 'store', 'war'].some((id) => !$(id).classList.contains('hidden'))) return;
  paused = true;
  $('mode').value = cover.s.mode;
  keys.clear();
  if (document.pointerLockElement) document.exitPointerLock?.();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  menu.enter(view, started);
}
$('playBtn').onclick = () => {
  fly = false;
  start();
  cover.setMode('story');
};
$('freeBtn').onclick = () => {
  start();
  cover.setMode('free');
  notify('Free roam · nobody suspects you here');
};
$('mode').onchange = () => {
  fly = false;
  cover.setMode($('mode').value);
};
menu.confirm($('restartStory'), 'Restart now?', () => {
  cover.restart();
  leaveMenu();
});
menu.confirm($('newWorld'), 'Create now?', () => {
  newWorld();
  leaveMenu();
});
function newspaper(open) {
  if (open) {
    paper.render();
    paused = true;
    keys.clear();
    outline.visible = false;
    document.exitPointerLock?.();
    $('paper').classList.remove('hidden');
    $('closePaper').focus();
  } else {
    $('paper').classList.add('hidden');
    start();
  }
}
function journal(open) {
  if (open) {
    cover.notebook();
    paused = true;
    keys.clear();
    outline.visible = false;
    document.exitPointerLock?.();
    $('journal').classList.remove('hidden');
    $('closeJournal').focus();
  } else {
    $('journal').classList.add('hidden');
    start();
  }
}
function showSafe(open) {
  if (open) {
    $('safeNote').textContent = '';
    store.render();
    paused = true;
    keys.clear();
    outline.visible = false;
    $('targetHint').classList.remove('show');
    document.exitPointerLock?.();
    $('safe').classList.remove('hidden');
    $(heist.wallet.cash ? 'deposit' : 'closeSafe').focus();
  } else {
    $('safe').classList.add('hidden');
    heist.closeSafe();
    start();
  }
}
function showStore(open) {
  $('store').classList.toggle('hidden', !open);
  if (open) {
    paused = true;
    keys.clear();
    outline.visible = false;
    $('storeNote').textContent = '';
    $('targetHint').classList.remove('show');
    document.exitPointerLock?.();
    $('closeStore').focus();
  } else start();
}
// The war table: what each squad is good at, where the missing leaders are, and the rescue.
function showWar(open) {
  $('war').classList.toggle('hidden', !open);
  if (!open) {
    start();
    return;
  }
  paused = true;
  keys.clear();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  document.exitPointerLock?.();
  const A = capture.army,
    lost = leaders.signals();
  $('warTeams').replaceChildren(
    ...TEAMS.map((t, i) => {
      const li = document.createElement('li'),
        d = document.createElement('div'),
        b = document.createElement('b'),
        p = document.createElement('p'),
        s = document.createElement('span'),
        n = squad.up.filter((p) => p.team === i).length,
        out = lost.includes(t) || !A.found.includes(t.id),
        held = A.held.some((h) => h.name === t.leader);
      li.style.borderLeft = '4px solid #' + t.color.toString(16).padStart(6, '0');
      b.textContent = t.leader + ' · ' + t.what;
      p.textContent = out && t.signal ? 'Missing. ' + t.signal : t.about;
      s.textContent = out ? 'Missing' : held ? 'In prison' : n ? n + ' in the city' : 'Ready';
      d.append(b, p);
      li.append(d, s);
      return li;
    }),
  );
  {
    const w = war.phase,
      f = war.troops();
    $('warWar').classList.toggle('hidden', false);
    $('warText').textContent =
      w === 'quiet'
        ? 'Once you give the signal there is no more hiding. ' +
          f +
          ' troopers wait in reserve. Five places have to be taken; whoever falls is replaced from the reserve, and when nobody is left, it is over.'
        : w === 'war'
          ? war.shield
            ? battle.open
              ? 'The shield is still up, but the subway is yours and takes you anywhere. '
              : 'The shield is still up: from here you have to walk. Take their command building, and it falls.'
            : 'The shield is down. The light sets you and your squads down wherever you like. ' +
              war.reserve +
              ' troopers are in reserve.'
          : 'The city is yours. The mayor’s desk in City Hall is waiting.';
    const no = battle.can();
    $('warGo').classList.toggle('hidden', w !== 'quiet');
    $('warGo').disabled = !!no;
    $('warGo').textContent = no || 'Give the signal: invade the city';
    $('warDrop').replaceChildren(
      ...(w === 'war'
        ? FRONTS.map((p) => {
            const li = document.createElement('li'),
              d = document.createElement('div'),
              b = document.createElement('b'),
              q = document.createElement('p'),
              a = document.createElement('button'),
              mine = battle.mine(p.id);
            b.textContent = p.name;
            q.textContent =
              battle.threat?.id === p.id
                ? 'Under attack'
                : mine
                  ? 'Yours · ' + p.bonus
                  : battle.left(p) + ' defenders' + (battle.tanks(p.id) ? ' · tank' : '');
            a.textContent = 'Land there';
            a.dataset.id = p.id;
            a.disabled = !battle.open;
            a.setAttribute('aria-label', 'Land near ' + p.name);
            d.append(b, q);
            li.append(d);
            if (!mine || battle.threat?.id === p.id) li.append(a);
            return li;
          })
        : []),
    );
  }
  $('warPlans').replaceChildren(
    ...Object.entries(PLANS).map(([k, P]) => {
      const li = document.createElement('li'),
        d = document.createElement('div'),
        b = document.createElement('b'),
        p = document.createElement('p'),
        s = document.createElement('span'),
        n = war.count(k);
      b.textContent = P.title;
      p.textContent = n ? P.war + (n < P.n ? ' (in part)' : '') : P.none;
      s.textContent = P.n > 1 ? n + ' of ' + P.n : n ? 'Done' : 'To do';
      li.classList.toggle('done', n >= P.n);
      d.append(b, p);
      li.append(d, s);
      return li;
    }),
  );
  const h = A.held.length;
  $('warPrison').textContent = h
    ? A.held.map((q) => q.name).join(', ') +
      (h === 1 ? ' is' : ' are') +
      ' held there. Send soldiers to break in, or go yourself.'
    : 'Nobody is held there.';
  $('warRaid').textContent = capture.raidHint();
  $('warRaid').disabled = !!capture.away || !h || squad.picked.length < 2;
  $('closeWar').focus();
}
$('closeWar').onclick = () => showWar(false);
$('warGo').onclick = () => {
  if (battle.begin()) showWar(true);
};
$('warDrop').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  showWar(false);
  battle.land(b.dataset.id);
};
$('victoryGo').onclick = () => {
  $('victory').classList.add('hidden');
  start();
};
function showReign(open) {
  $('reign').classList.toggle('hidden', !open);
  if (!open) {
    start();
    return;
  }
  paused = true;
  keys.clear();
  outline.visible = false;
  $('targetHint').classList.remove('show');
  document.exitPointerLock?.();
  reignDraw();
  $('closeReign').focus();
}
function reignDraw() {
  const R = reign.rule,
    ready = reign.wait <= 0;
  $('reignMood').textContent = R.label + ' · unrest ' + Math.round(R.unrest) + ' of 100';
  $('reignBar').style.width = R.unrest + '%';
  for (const k in STYLES) $('reign_' + k).classList.toggle('active', R.style === k);
  $('reignNews').textContent = reign.news || '';
  $('reignAsk').textContent = ready
    ? R.decree.ask
    : 'Nothing to sign at the moment. The next decree comes in ' + Math.ceil(reign.wait) + ' seconds.';
  $('reignOptions').replaceChildren(
    ...(ready
      ? R.decree.options.map(([t, u, m], i) => {
          const li = document.createElement('li'),
            d = document.createElement('div'),
            b = document.createElement('b'),
            p = document.createElement('p'),
            a = document.createElement('button');
          b.textContent = t;
          p.textContent =
            (u < 0 ? 'Calms them' : u > 4 ? 'Angers them' : 'They will not like it much') +
            (m > 0 ? ' · brings in $' + m : m < 0 ? ' · costs $' + -m : '');
          a.textContent = 'Sign';
          a.onclick = () => {
            reign.sign(i);
            reignDraw();
            $('closeReign').focus();
          };
          a.setAttribute('aria-label', 'Sign: ' + t);
          d.append(b, p);
          li.append(d, a);
          return li;
        })
      : []),
  );
}
$('closeReign').onclick = () => showReign(false);
for (const k in STYLES)
  $('reign_' + k).onclick = () => {
    reign.set(k);
    reignDraw();
  };
$('warRaid').onclick = () => {
  showWar(false);
  capture.raid();
};
$('commandBtn').onclick = () => command.open(true);
$('closeStore').onclick = () => showStore(false);
$('withdraw').onclick = () => {
  heist.withdraw();
  if ($('withdraw').disabled) $('closeSafe').focus();
};
$('deposit').onclick = () => {
  heist.deposit();
  $('closeSafe').focus();
};
$('closeSafe').onclick = () => showSafe(false);
$('cameraBtn').onclick = () => {
  start();
  photos.open(true);
};
$('photoTake').onclick = () => photos.take();
$('photoClose').onclick = () => photos.open(false);
window.addEventListener(
  'wheel',
  (e) => {
    if (photos.on && !paused) photos.wheel(e.deltaY);
    else if (command.on && !paused) command.zoom(e.deltaY);
    else if (started && !paused && !pocket.on && Math.abs(e.deltaY) > 3 && performance.now() - wheeled > 140) {
      wheeled = performance.now();
      hud.next(Math.sign(e.deltaY));
    }
  },
  { passive: true },
);
$('phoneBtn').onclick = () => {
  if (started && !paused && !flight.on && !giant.on) pocket.on ? pocket.shut() : pocket.open(true);
};
$('phoneBack').onclick = () => pocket.back();
$('phoneHome').onclick = () => (pocket.app === 'home' ? pocket.shut() : pocket.go('home'));
$('outfitBtn').onclick = () => cover.change();
$('journalBtn').onclick = () => journal(true);
$('closeJournal').onclick = () => journal(false);
$('closePaper').onclick = () => newspaper(false);
$('resumeBtn').onclick = () => leaveMenu();
for (const b of document.querySelectorAll('[data-menu]')) b.onclick = () => showMenu(b.dataset.menu);
$('wikiOpen').onclick = () => readWiki();
$('quitBtn').onclick = () => {
  save(true);
  location.reload();
};
$('menuBtn').onclick = () => showMenu();
$('missileBtn').onclick = () => flight.missile();
$('homeBtn').onclick = () => {
  home();
  start();
};
menu.confirm($('resetBtn'), 'Repair now?', () => {
  resetWorld();
  leaveMenu();
});
$('timeBtn').onclick = skipTime;
{
  const m = $('music'),
    say = () => ($('musicLevel').textContent = m.value > 0 ? m.value + '%' : 'Off');
  m.value = Math.round(music.volume * 100);
  m.oninput = () => {
    music.set(m.value / 100);
    say();
  };
  say();
}
$('quality').onchange = () => {
  quality = $('quality').value;
  post.quality = quality;
  tune(mats, quality === 'low');
  geo.leaf.setDrawRange(0, quality === 'low' ? 28 * 6 : quality === 'high' ? Infinity : 40 * 6);
  spare = 2;
  probe.set(quality !== 'low');
  renderer.setPixelRatio(
    quality === 'low' ? 0.75 : quality === 'high' ? Math.min(devicePixelRatio, 1.75) : Math.min(devicePixelRatio, 1.25),
  );
  renderer.setSize(innerWidth, innerHeight);
  renderer.shadowMap.enabled = quality !== 'low';
  life.castShadows(quality === 'high');
  scene.traverse((o) => {
    if (o.isMesh) for (const m of [o.material].flat()) m.needsUpdate = true;
  });
  renderer.shadowMap.needsUpdate = true;
  notify('Graphics quality: ' + quality);
};
document
  .querySelectorAll('.tool')
  .forEach(
    (b) =>
      (b.onclick = () =>
        matchMedia('(pointer:coarse)').matches && b.classList.contains('active')
          ? hud.open()
          : selectTool(+b.dataset.tool)),
  );
window.addEventListener('keydown', (e) => {
  if (started && !menu.open && ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code))
    e.preventDefault(); // in the menu they press buttons and move sliders
  if ((e.code === 'Escape' || e.code === 'KeyE') && !$('paper').classList.contains('hidden')) {
    if (!e.repeat) {
      e.preventDefault();
      newspaper(false);
    }
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyJ') && !$('journal').classList.contains('hidden')) {
    journal(false);
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyE') && !$('safe').classList.contains('hidden')) {
    if (!e.repeat) {
      e.preventDefault();
      showSafe(false);
    }
    return;
  }
  if (wardrobe.open) {
    if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      wardrobe.show(false);
    }
    return;
  }
  if (sports.open) {
    sports.key(e, true);
    return;
  }
  if (business.open) {
    if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      business.show(false);
    }
    return;
  }
  if (E.flat.open) {
    if ((e.code === 'Escape' || e.code === 'KeyE' || e.code === 'KeyL') && !e.repeat) {
      e.preventDefault();
      E.flat.show(false);
    }
    return;
  }
  if (garage.open) {
    if ((e.code === 'Escape' || e.code === 'KeyE') && !e.repeat) {
      e.preventDefault();
      garage.show(false);
    }
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyE') && !$('store').classList.contains('hidden')) {
    if (!e.repeat) {
      e.preventDefault();
      showStore(false);
    }
    return;
  }
  if ((e.code === 'Escape' || e.code === 'KeyE') && !$('war').classList.contains('hidden')) {
    if (!e.repeat) {
      e.preventDefault();
      showWar(false);
    }
    return;
  }
  if (e.code === 'Tab' && started && !paused) {
    e.preventDefault();
    if (!e.repeat && !photos.on && !command.on) hud.hold();
    return;
  }
  if (command.on && !paused) {
    if (/^Arrow/.test(e.code)) e.preventDefault();
    if (!e.repeat) {
      if (e.code === 'KeyZ' || e.code === 'KeyX') squad.give(e.code === 'KeyZ' ? 'follow' : 'hold');
      else if (e.code === 'KeyB') squad.next();
      else command.key(e.code);
    }
    return;
  }
  if (pocket.on && !paused && pocket.key(e.code)) {
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyN' && !e.repeat && started && !paused && !flight.on && !giant.on && !photos.on && !command.on) {
    pocket.open(true);
    return;
  }
  if (e.code === 'KeyP' && !e.repeat && started && !paused) {
    pocket.open(false);
    photos.open(!photos.on);
    return;
  }
  if (e.code === 'KeyJ' && started && !paused) {
    pocket.open(false);
    photos.open(false);
    journal(true);
    return;
  }
  if (e.code === 'Escape') {
    if (menu.open) {
      if (!menu.back()) leaveMenu(false);
    } else if (paused) return;
    else if (started && !document.pointerLockElement) showMenu();
    return;
  }
  if (paused || !started) return;
  keys.add(e.code);
  if (e.repeat) return;
  if (flight.on && !photos.on) {
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyR') flight.missile();
    return;
  }
  if (giant.on && !photos.on) {
    if (e.code === 'KeyE') interact();
    if (e.code === 'KeyF') useTool();
    if (e.code === 'KeyC') giant.view();
    return;
  }
  if (e.code === 'KeyH' && giant.log.own && !cover.question) {
    giant.call();
    return;
  }
  if (e.code === 'KeyK') {
    if (fold.on) notify('There is no open sky at the moment');
    else flight.call();
    return;
  }
  if (e.code === 'KeyO' && fold.log.own && !cover.question) {
    fold.toggle();
    return;
  }
  if (!photos.on && !vehicle && !cover.question && E.flat.key(e.code)) {
    keys.delete(e.code);
    return;
  }
  if (photos.on && (e.code === 'KeyF' || e.code === 'Enter')) {
    photos.take();
    return;
  }
  if (photos.on && (/^Digit/.test(e.code) || e.code === 'KeyE')) return;
  if (/^Digit[1-4]$/.test(e.code) && cover.question) cover.choose(+e.code.slice(-1) - 1);
  else if (/^Digit[1-6]$/.test(e.code)) selectTool(Number(e.code.slice(-1)));
  if (e.code === 'KeyR' && vehicle && vehicle.type !== 'tank') radio.turn(e.shiftKey ? -1 : 1);
  if (e.code === 'KeyY' && outside.free) outside.toggle();
  if (e.code === 'KeyE') interact();
  if (e.code === 'KeyF') useTool();
  if (e.code === 'KeyC') rides.duck();
  if (e.code === 'KeyT') transit.nap();
  if (e.code === 'KeyZ') squad.give('follow');
  if (e.code === 'KeyX') squad.give('hold');
  if (e.code === 'KeyV') squad.give('attack');
  if (e.code === 'KeyB' && squad.members.length) squad.next();
  if (e.code === 'KeyM') command.open(true);
  if (e.code === 'KeyT') cover.change();
  if (e.code === 'KeyG' && !vehicle && cover.story) notify('Nobody here can fly. Free roam allows it.');
  else if (e.code === 'KeyG' && !vehicle && !rides.on && !bikes.on) {
    fly = !fly;
    player.vy = 0;
    notify(fly ? 'Free flight · Space rises · Shift descends' : 'Free flight off');
  }
  if (e.code === 'Space' && rides.on) {
    rides.leave();
    return;
  }
  if (e.code === 'Space' && climb.on) {
    climb.leap();
    return;
  }
  if (e.code === 'Space' && !fly && !vehicle && !bikes.on?.kind) leap.ask();
});
window.addEventListener('keyup', (e) => {
  if (e.code === 'Tab') hud.let();
  sports.key(e, false);
  keys.delete(e.code);
  command.keys.delete(e.code);
});
for (const t of ['pointerup', 'pointercancel']) window.addEventListener(t, () => keys.delete('Fire'));
window.addEventListener('blur', () => {
  hud.drop();
  keys.clear();
  command.keys.clear();
  touch.x = touch.z = 0;
});
document.addEventListener('mousemove', (e) => {
  if (started && !paused && document.pointerLockElement === renderer.domElement) look(e.movementX, e.movementY);
});
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (!started || paused) return;
  if (hud.wheel) {
    hud.close(true);
    return;
  }
  if (pocket.on) {
    pocket.shut();
    return;
  }
  if (command.on) {
    command.click(e.clientX, e.clientY);
    return;
  }
  if (document.pointerLockElement === renderer.domElement) {
    if (e.button === 0) {
      if (photos.on) photos.take();
      else {
        keys.add('Fire');
        useTool();
      }
    }
    return;
  }
  dragged = false;
  drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
  renderer.domElement.setPointerCapture(e.pointerId);
});
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag || drag.id !== e.pointerId || !started || paused) return;
  let x = e.clientX - drag.x,
    y = e.clientY - drag.y;
  if (Math.abs(x) + Math.abs(y) > 1) dragged = true;
  look(x, y, 0.0036);
  drag.x = e.clientX;
  drag.y = e.clientY;
});
renderer.domElement.addEventListener('pointerup', (e) => {
  if (drag && e.pointerId === drag.id) {
    if (!dragged && e.pointerType !== 'touch') useTool();
    drag = null;
  }
});
renderer.domElement.addEventListener('pointercancel', () => (drag = null));
renderer.domElement.oncontextmenu = (e) => e.preventDefault();
// The machine gun fires while the button is held (animate()), everything else once per press.
$('touchAct').onpointerdown = () => {
  if (tool === MACHINEGUN || flight.on || toss.held || fire.hose || sports.foot) keys.add('Fire');
  if (toss.held) toss.press();
};
$('touchAct').onclick = () => {
  if (tool !== MACHINEGUN) useTool();
};
$('touchInteract').onclick = interact;
$('viewBtn').onclick = () => {
  if (outside.free) outside.toggle();
};
$('rideDuck').onclick = () => rides.duck();
$('touchJump').onclick = () => {
  if (rides.on) rides.leave();
  else if (fly) player.y += 2.8;
  else if (!vehicle && !flight.on && !giant.on) leap.ask();
};
$('shipBtn').onclick = () => {
  start();
  if (fold.on) notify('There is no open sky at the moment');
  else flight.call();
};
$('radioBtn').onclick = () => radio.turn();
$('foldBtn').onclick = () => {
  start();
  fold.toggle();
};
$('giantBtn').onclick = () => {
  start();
  giant.call();
};
$('touchJump').onpointerdown = () => {
  if (vehicle || flight.on || fold.on || giant.on) keys.add('Space');
};
$('touchJump').onpointerup =
  $('touchJump').onpointercancel =
  $('touchJump').onpointerleave =
    () => keys.delete('Space');
$('touchMimic').onpointerdown = () => keys.add('KeyQ');
$('touchMimic').onpointerup =
  $('touchMimic').onpointercancel =
  $('touchMimic').onpointerleave =
    () => keys.delete('KeyQ');
const joystick = $('joystick'),
  thumb = $('joystickThumb');
function joy(e) {
  let r = joystick.getBoundingClientRect(),
    x = e.clientX - r.left - r.width / 2,
    z = e.clientY - r.top - r.height / 2,
    d = Math.max(36, Math.hypot(x, z));
  touch.x = x / d;
  touch.z = z / d;
  thumb.style.transform = 'translate(' + touch.x * 32 + 'px,' + touch.z * 32 + 'px)';
}
joystick.onpointerdown = (e) => {
  joystick.setPointerCapture(e.pointerId);
  joy(e);
};
joystick.onpointermove = (e) => {
  if (joystick.hasPointerCapture(e.pointerId)) joy(e);
};
joystick.onpointerup = joystick.onpointercancel = () => {
  touch.x = touch.z = 0;
  thumb.style.transform = '';
};
window.addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
let lampClock = 0;
function lampsUpdate(dt) {
  if ((lampClock -= dt) > 0) return;
  lampClock = 0.2;
  const n = U.night.value,
    inside = insideBuilding(),
    near = [];
  for (const ch of localChunks())
    for (const l of ch.lights) {
      if ((l.p && !l.p.alive) || (fold?.on && coord(l.x) !== coord(player.x))) continue;
      const d = Math.hypot(l.x - player.x, (l.y - player.y - 2.5) * 2.2, l.z - player.z);
      if (
        d > 30 ||
        (l.deep
          ? l.hill
            ? deep < 0.05
            : player.y > -2
          : l.b
            ? (l.b.i !== inside?.i && d > 16) || l.y - player.y > 4.4 || l.y < player.y
            : n < 0.2)
      )
        continue;
      near.push([d + (l.b && inside ? 0 : 4), l]);
    }
  near.sort((a, b) => a[0] - b[0]);
  const lit = n > 0.2 || !!inside || deep > 0.05 || inTunnel(player.x, player.y, player.z) > 0;
  lampPool.forEach((p, i) => {
    const l = near[i]?.[1];
    if (l) {
      p.position.set(l.x, l.y, l.z);
      p.color.setHex(l.color || 0xffd9a4);
      p.intensity = l.deep ? 26 : l.b ? 5 + n * 7 : (quality === 'low' ? 30 : 10) * n;
      p.distance = l.deep ? 20 : l.b ? 11 : 17;
    } else p.intensity = 0;
    p.visible = lit;
  });
}
// Everything that shines outdoors after dark, for the picture: see nightlights.js. Lamps and signs stand still, so they are only looked up now and then.
let still = [],
  stillClock = 0;
const eyeAt = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 },
  ahead3 = new THREE.Vector3();
function cityLights(dt) {
  if (quality === 'low' || U.night.value < 0.12 || deep > 0.05 || fold.on || flight.high) return [];
  if ((stillClock -= dt) <= 0) {
    stillClock = 0.25;
    still = [];
    for (const ch of chunks.values()) {
      if (!ch.group.visible) continue;
      for (const l of ch.lights)
        if (!l.b && !l.deep && (!l.p || l.p.alive))
          still.push(light(l.x, l.y, l.z, l.dim ? 16 : 21, l.color || 0xffc27a, l.dim ? 4 : 9, 0.18, [0, -1, 0], 0.05));
      for (const m of ch.signs)
        if (m.visible) {
          const a = m.rotation.y,
            s = Math.sin(a),
            c = Math.cos(a);
          still.push(
            light(m.position.x + s * 0.5, m.position.y, m.position.z + c * 0.5, 8, signGlow(m.userData.glow), 7, 0.05),
          );
        }
    }
    for (const l of neon.lights) still.push(l);
  }
  const all = still.slice(),
    blink = Math.floor(life.t * 5) % 2;
  for (const c of life.cars)
    if (!c.empty && !c.wreck)
      carLights(c, c.L, all, { lamps: lamps(c.harm), brake: !!c.brake, siren: !!c.siren, blink });
  if (vehicle)
    carLights(vehicle, VEHICLES[vehicle.type].L, all, {
      lamps: lamps(vehicle.harm),
      brake: keys.has('KeyS') || keys.has('Space'),
    });
  if (bikes.on?.kind) {
    const b = bikes.on;
    carLights({ x: player.x, y: player.y, z: player.z, yaw: b.yaw }, 2.1, all, {
      lamps: { front: 1.3, rear: 1 },
      brake: b.braking,
    });
  }
  for (const p of bikes.riders)
    if (p.bike?.kind)
      carLights({ x: p.x, y: p.y, z: p.z, yaw: p.bike.yaw }, 2.1, all, { lamps: { front: 1, rear: 0.8 } });
  transit.lights(all, light);
  winter.lights(all, light);
  for (const s of life.shining) all.push(s);
  for (const s of fire.lights) all.push(s);
  camera.getWorldDirection(ahead3);
  Object.assign(eyeAt, camera.position, { dx: ahead3.x, dy: ahead3.y, dz: ahead3.z });
  return choose(all, eyeAt, quality === 'high' ? MAX : spare ? 56 : 24);
}
// A sign shines in its own colour, but brighter: a dark green board still throws green light.
const glowing = new Map(),
  signGlow = (bg) => {
    let v = glowing.get(bg);
    if (v === undefined) {
      const c = new THREE.Color(bg || '#ffd9a4'),
        h = c.getHSL({});
      c.setHSL(h.h, Math.min(1, h.s * 1.6 + 0.1), 0.62);
      glowing.set(bg, (v = c.getHex()));
    }
    return v;
  };
// A marker for the mission target, pinned to the edge of the screen when it is out of view.
const mark3 = new THREE.Vector3();
// Where to go: the mission's target, or down to the city when the mission can be done anywhere in it.
function aim() {
  const t =
    E.sports.point() ||
    pocket.point() ||
    jobs.point() ||
    favours.point() ||
    capture.point() ||
    battle.point() ||
    cover.point();
  if (t || !onGrounds(player.x, player.z)) return t;
  const [x, z] = gatePost(CELL, 0);
  return { x, y: 1.6, z, name: 'Down to the city' };
}
function waypoint() {
  const el = $('waypoint'),
    t =
      started &&
      !flight.high &&
      ((cover.story && !cover.cover.exposed) ||
        pocket.mark ||
        sports.race.on ||
        battle.on ||
        jobs.on ||
        (favours.on && !cover.cover.exposed)) &&
      !cover.question &&
      !command.on
        ? aim()
        : null;
  el.classList.toggle('hidden', !t);
  if (!t) return;
  seen(mark3.set(t.x, t.y + 0.35, t.z), camera).applyMatrix4(camera.matrixWorldInverse);
  const back = mark3.z > -0.1;
  if (back) mark3.z = -0.1;
  mark3.applyMatrix4(camera.projectionMatrix);
  let x = mark3.x,
    y = mark3.y;
  const m = Math.max(Math.abs(x) / 0.86, Math.abs(y) / 0.62);
  if (back || m > 1) {
    x /= m || 1;
    y /= m || 1;
  }
  el.style.transform =
    'translate(' + ((x + 1) / 2) * innerWidth + 'px,' + ((1 - y) / 2) * innerHeight + 'px) translate(-50%,-50%)';
  $('waypointText').textContent = t.name + ' · ' + Math.round(Math.hypot(t.x - player.x, t.z - player.z)) + ' m';
}
// What is seen beyond the loaded blocks. Not where the city itself is hidden, or bent.
let skyline = null;
function skylineUpdate() {
  const u = atmosphere.mat.uniforms,
    on = !fold.on && !flight.high && deep < 0.5;
  u.city.value = on ? 1 - Math.max(deep, dug * 0.5) : 0;
  u.eye.value = Math.min(0.11, Math.max(0, camera.position.y - 6) / 620);
  skyline?.show(on, player.x, player.z, giant.far && giant.on ? FARTHEST : VIEW);
}
let frame = 0,
  last = performance.now(),
  smoothed = 0.02,
  lastLight = '';
function animate(now) {
  requestAnimationFrame(animate);
  /* nothing of the city shows behind the wiki */ if (guide.open) {
    last = now;
    return;
  }
  let elapsed = (now - last) / 1000,
    dt = Math.min(0.35, elapsed);
  last = now;
  smoothed = smoothed * 0.94 + elapsed * 0.06;
  const real = dt;
  if (command.on) dt *= SLOW;
  else if (hud.wheel) dt *= 0.2;
  if (quality === 'auto' && frame > 30 && frame % 40 === 0 && smoothed > 0.024 && renderer.getPixelRatio() > 0.73) {
    renderer.setPixelRatio(Math.max(0.7, renderer.getPixelRatio() * 0.83));
    renderer.setSize(innerWidth, innerHeight);
  }
  // Still too slow: first the reflections of the surroundings stop being renewed, then the blades of grass go.
  else if (quality === 'auto' && frame > 30 && frame % 60 === 0 && smoothed > 0.026 && spare > 0) spare--;
  if (!paused && started) {
    subway.update(dt);
    basement.update(Math.min(dt, 0.1));
    physics.update(Math.min(dt, 0.1));
  }
  let steps = Math.max(1, Math.ceil(dt / 0.036), bikes.on?.kind ? Math.ceil((Math.abs(bikes.on.v) * dt) / 0.45) : 0);
  for (let i = 0; i < steps; i++) stride(dt / steps);
  if (!paused && started) {
    fold.update(Math.min(dt, 0.1));
    giant.update(Math.min(dt, 0.1));
  }
  stream();
  if (!paused) soak(dt);
  updateCamera(real);
  outside.update(real);
  hum();
  radio.update(
    audio,
    Math.min(dt, 0.1) * (paused ? 0 : 1),
    started && vehicle && vehicle.type !== 'tank' ? vehicle : null,
    paused,
  );
  music.update(audio, { exposed: cover.story && cover.cover.exposed, quiet: paused || !started || radio.heard });
  updateEffects(dt);
  if (!paused) weather(dt);
  if (tool === MACHINEGUN && !flight.on && !giant.on && !paused && (keys.has('Fire') || keys.has('KeyF'))) useTool();
  if (started) sports.draw(paused ? 0 : Math.min(dt, 0.1));
  if (started && !paused)
    toss.update(Math.min(dt, 0.1), keys.has('Fire') || keys.has('KeyF'), {
      x: dt ? (player.x - tossX) / dt : 0,
      z: dt ? (player.z - tossZ) / dt : 0,
    });
  tossX = player.x;
  tossZ = player.z;
  weapons.update(
    paused ? 0 : Math.min(dt, 0.1),
    toss.held || fire.hose || sports.foot ? 0 : tool,
    started &&
      !paused &&
      !vehicle &&
      !bikes.on &&
      !photos.on &&
      !hide.on &&
      !climb.on &&
      !command.on &&
      !flight.on &&
      !giant.on,
  );
  if (!paused) flight.update(Math.min(dt, 0.05));
  if (frame % 7 === 0) {
    mapUpdate();
    hintUpdate();
  }
  hud.update(real, started && !paused);
  estate.update(now / 1000, player.x, player.z);
  valley.update(paused ? 0 : Math.min(dt, 0.1), now / 1000);
  freeway.update(paused ? 0 : Math.min(dt, 0.1));
  roomsUpdate(dt);
  lampsUpdate(dt);
  heist.animate(Math.min(dt, 0.1));
  garage.animate(Math.min(dt, 0.1));
  if (!paused) {
    hour = (hour + dt / 60) % 24;
    bikes.update(Math.min(dt, 0.1));
    life.update(Math.min(dt, 0.1), hour, raining);
    if (started) {
      town.update(Math.min(dt, 0.1));
      cityUpdate(Math.min(dt, 0.1));
      E.sites.update(Math.min(dt, 0.1));
      E.detective.update(Math.min(dt, 0.1));
      E.scars.update(Math.min(dt, 0.1));
      E.upkeep.update(Math.min(dt, 0.1));
      E.flat.update(Math.min(dt, 0.1));
      E.vigor.update(Math.min(dt, 0.1));
      transit.update(Math.min(dt, 0.1));
      fest.update(Math.min(dt, 0.1));
      business.update(Math.min(dt, 0.1));
      sports.update(Math.min(dt, 0.1));
    }
    clock.update(dt, hour);
    if (started) address.update(Math.min(dt, 0.1), hour, raining);
    bikes.draw();
    if (rides.carry(Math.min(dt, 0.1))) updateCamera(0);
    wardrobe.update();
    doorsUpdate(Math.min(dt, 0.1));
    if (started) {
      pursuit.update(Math.min(dt, 0.1));
      crew.update(Math.min(dt, 0.1));
      paper.update(Math.min(dt, 0.1));
      pocket.update(Math.min(dt, 0.1));
      happen.update(Math.min(dt, 0.1));
      bodywork.smoke(dt);
      caper.update(Math.min(dt, 0.1));
      favours.update(Math.min(dt, 0.1));
      fire.update(Math.min(dt, 0.1), keys.has('Fire') || keys.has('KeyF'));
      relief.update(Math.min(dt, 0.1));
      hide.update(Math.min(dt, 0.1));
      jobs.update(Math.min(dt, 0.1));
      squad.update(Math.min(dt, 0.1));
      capture.update(Math.min(dt, 0.1));
      leaders.update(Math.min(dt, 0.1));
      base.update(Math.min(dt, 0.1));
      battle.update(Math.min(dt, 0.1));
      reign.update(Math.min(dt, 0.1));
      command.update(real);
      cover.update(Math.min(dt, 0.1), keys.has('KeyQ'));
      heist.update(Math.min(dt, 0.1));
    }
    waypoint();
  }
  {
    const t = insideBuilding() && !vehicle && !title.on ? 1 : 0;
    if (Math.abs(t - indoors) > 0.01) {
      indoors += (t - indoors) * Math.min(1, dt * 3);
      setTime(false);
    } else if (frame % 20 === 0) setTime(false);
  }
  {
    const a = below(player.x, player.y, player.z),
      b = Math.max(inTunnel(player.x, player.y, player.z), rides.shade);
    if (Math.abs(a - deep) > 0.004 || Math.abs(b - dug) > 0.004) {
      const k = Math.min(1, dt * 5);
      deep = Math.abs(a - deep) < 0.01 ? a : deep + (a - deep) * k;
      dug = Math.abs(b - dug) < 0.01 ? b : dug + (b - dug) * k;
      setTime(false);
    }
    // From the platforms the city cannot be seen, so it is not drawn.
    const hide = deep > 0.9 && (player.y < -9 || basement.inside());
    for (const ch of chunks.values())
      ch.group.visible = !hide || !!ch.l.station || (ch.key === EMBASSY.key && basement.inside());
  }
  {
    const far = Math.max(Math.abs(player.x - EMBASSY.ix * CELL), Math.abs(player.z - EMBASSY.iz * CELL)) - EDGE;
    upHill = THREE.MathUtils.clamp(1 - far / 50, 0, 1);
  }
  if (frame % 45 === 0 || (started && Math.abs(openAir() - heardAir) > 0.03)) ambient();
  if (started && !paused) {
    const b = insideBuilding();
    ears.update(Math.min(dt, 0.1), {
      deep,
      tunnel: dug,
      vault: basement.inside(),
      vehicle: (!!vehicle && vehicle.type !== 'tank') || flight.on,
      area: b ? b.w * b.d : 0,
      big:
        (b &&
          ['museum', 'cinema', 'theatre', 'warehouse', 'factory', 'aquarium', 'gym', 'supermarket'].includes(b.use)) ||
        b?.civic ||
        b?.embassy,
      high: player.y,
      green: currentChunk?.park || upHill > 0.6,
    });
  }
  const lx = Math.round(player.x / 16) * 16,
    lz = Math.round(player.z / 16) * 16,
    ly = Math.round(Math.max(0, heightAt(player.x, player.z)) / 12) * 12,
    lk = lx + ',' + lz + ',' + ly;
  if (lk !== lastLight) {
    lastLight = lk;
    sun.target.position.set(lx, ly, lz);
    sun.position.copy(atmosphere.mat.uniforms.sunDir.value).multiplyScalar(130).add(sun.target.position);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }
  // Moving things cast real shadows on High; elsewhere they use soft contact shadows.
  if (quality === 'high' && frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
  outside.enter();
  if (paused && outside.glass && outside.in) life.still(real);
  atmosphere.sky.position.copy(camera.position);
  shield.update(paused ? 0 : real, camera.position, U.night.value, deep < 0.5 && indoors < 0.5 && !flight.high);
  grass.update(
    chunks,
    camera.position.x,
    camera.position.z,
    camera.rotation.y,
    quality === 'low' || deep > 0.5 ? 0 : quality === 'high' ? 1 : spare ? 0.4 : 0,
  );
  if (quality !== 'low' && (spare > 1 || !probe.env || quality === 'high'))
    probe.update(
      dt,
      camera.position,
      [grass.mesh, air.group, pigeons.mesh, ...camera.children, vehicle?.model].filter(Boolean),
    );
  flight.air(paused ? 0 : real, atmosphere.mat);
  giant.air(atmosphere.mat);
  skylineUpdate();
  if (flight.on) flight.draw();
  U.time.value = (now / 1000) % 3600;
  U.hour.value = hour;
  mats.water.normalMap.offset.set((now / 9000) % 1, (now / 13000) % 1);
  drawRain(paused ? 0 : real);
  pocket.clips.shoot((yes) => life.shown(yes));
  lie.k = THREE.MathUtils.clamp(
    lie.k + (fold.on || flight.high ? -1 : 1) * (flight.high ? 1 : real / (weapons.calm ? 0.01 : 4)),
    0,
    1,
  );
  if (lie.k > 0 && lie.k < 1) renderer.shadowMap.needsUpdate = true;
  fold.apply();
  post.render(scene, camera, exposure, now / 1000, {
    haze: hazy(),
    air: scene.fog.color,
    wet: fold.on ? 0 : wetness,
    rain: raining,
    water:
      (spare > 0 || quality === 'high') && !fold.on && deep < 0.5 && indoors < 0.5 && (upHill > 0 || !!valley.near()),
    sun: atmosphere.mat.uniforms.sunDir.value,
    light: atmosphere.mat.uniforms.sunCol.value,
    shafts: raining || deep > 0.05 || fold.on ? 0 : 1 - U.night.value,
    lights: (shining = cityLights(real)),
    lit: THREE.MathUtils.smoothstep(U.night.value, 0.12, 0.75) * (1 - indoors * 0.7),
    rush: flight.on ? (flight.burn && !weapons.calm ? 0.7 : 0) : driving.rush,
  });
  fold.undo();
  outside.leave();
  photos.drawn(renderer.domElement);
  paper.drawn(renderer.domElement);
  frame++;
}
// Everything the feature modules need from the engine.
const E = {
  cart,
  bin,
  layoutAt: (x, z) => layout(coord(x), coord(z)),
  festRoad: (a, l, i) =>
    roadOpen(a, l, i) && !(a === 'x' && (tramLine(l) || freeLine(l))) && !(a === 'z' && freeRow(i) !== null),
  speakers: () => (audio?.state === 'running' && !paused ? [audio, recorded.out || audio.destination] : null),
  wetness: () => wetness,
  holdsGas: () => (keys.has('KeyW') || keys.has('ArrowUp') || touch.z < -0.2 ? 1 : 0),
  surface: (x, z, y) =>
    y < -1.2
      ? subway.inside
        ? 'metal'
        : 'tile'
      : onGrounds(x, z)
        ? onDrive(x - EMBASSY.ix * CELL, z - EMBASSY.iz * CELL).d < 3.2
          ? 'gravel'
          : 'grass'
        : heightAt(x, z) || layout(coord(x), coord(z)).valley
          ? 'grass'
          : 'stone',
  talking: () => $('speech').classList.contains('show') || !!cover.question,
  bulletin() {
    const P = paper.sheet();
    return {
      hour,
      sky: P.sky,
      stories: P.stories.filter((s) => s.text),
      ads: [...business.adverts(), ...P.ads.slice().sort(() => Math.random() - 0.5)],
      busy: life.cars.length,
      chase:
        cover.story && cover.cover.exposed
          ? vehicle
            ? 'a ' + shade(vehicle.color) + ' ' + (CALLED[vehicle.type] || 'car')
            : 'somebody on foot'
          : null,
    };
  },
  held: (k) => keys.has(k),
  wetness: () => wetness,
  seed: () => worldSeed,
  layout,
  groundAt,
  makeCarModel: (...a) => makeCarModel(...a),
  prepare: (o) => prepare(renderer, o, camera, scene, lampPool),
  covered: (v) => inTunnel(v.x, v.y, v.z) > 0.3,
  releaseParked: () => releaseParked(),
  claim: (p, yes) => claim(p, yes),
  planter,
  bench,
  lawns: (ch) => Grass.lawns(ch),
  floorAt: (...a) => floorAt(...a),
  nearness: (x, z) => nearness(x, z),
  jolt(k) {
    if (!weapons.calm) weapons.shake = Math.max(weapons.shake, k);
  },
  // Blocks that are not part of the city: the subway's stations, tunnels and trains.
  fits,
  wedged,
  unstick,
  newSet: (key) => ({
    key,
    detail: false,
    l: null,
    r: rand(7),
    group: new THREE.Group(),
    batches: new Map(),
    sub: [],
    parts: [],
    colliders: [],
    floors: [],
    buildings: [],
    cars: [],
    lifts: [],
    signs: [],
    spots: [],
    lights: [],
    signals: [],
    smoke: [],
    doors: [],
    ns: '',
    nsCount: 0,
    nav: null,
  }),
  finishSet: (s) => buildMeshes(s, s.batches, s.group, false),
  dropSet(s) {
    scene.remove(s.group);
    for (const b of s.batches.values()) b.mesh.dispose();
    for (const m of s.signs) {
      m.geometry.dispose();
      m.material.dispose();
    }
  },
  renderer,
  slabAbove: (b, f) => b.parts.find((p) => p.kind === 'slab' && p.level === f + 1) || null,
  scene,
  camera,
  mats,
  geo,
  CARMATS,
  CELL,
  chunks,
  player,
  hash,
  rand,
  shape,
  box,
  part,
  floor,
  collider,
  sign,
  addLight,
  hangDoor,
  tree,
  lamp,
  traffic,
  car,
  bollard: (...a) => bollard(E, ...a),
  hitGround,
  activePart,
  dustTexture,
  sound,
  getVehicle: () => vehicle,
  getParked: () => parkedVehicle,
  lowQuality: () => quality === 'low',
  insideBuilding,
  chunkAt: (x, z) => chunks.get(chunkKey(coord(x), coord(z))),
  blocked: (x, y, z, r) => blocked(x, y, z, r, EYE, false),
  clear: clearLine,
  localChunks,
  rayAABB,
  bodyBox,
  doorShut,
  floorAt,
  setAlive,
  mend,
  forget,
  removed,
  overlap,
  breakPane,
  nearness,
  puff,
  fragment,
  ring: pulseRingAt,
  notify,
  save,
  place,
  openAir,
  showSafe,
  showStore,
  selectTool,
  // Subtitles for what is said to everybody. They never take the place of a conversation.
  speak(s, seconds) {
    speak(s, seconds);
  },
  caption(s, seconds) {
    if (cover.question || ($('speech').classList.contains('show') && $('speechName').textContent !== s.name)) {
      voices.line(s);
      return;
    }
    speak(s, seconds);
  },
};
E.standAt = (at) => {
  Object.assign(player, embassySpawn(CELL), at ? { x: at[0], z: at[1], y: 0.16 } : {});
  lastCenter = '';
};
E.pending = () => pendingChunks.length;
const guide = new Guide(),
  title = (E.title = new Title(E, readWiki));
menu.close = () => leaveMenu(false);
// Straight line of sight between two points. Colliders and shut wooden doors stop it; panes of glass have none of their own.
const sightO = new THREE.Vector3(),
  sightD = new THREE.Vector3();
function clearLine(ax, ay, az, bx, by, bz) {
  sightO.set(ax, ay, az);
  sightD.set(bx - ax, by - ay, bz - az);
  const l = sightD.length();
  if (l < 0.4) return true;
  if (!seeThrough(ax, ay, az, bx, by, bz)) return false;
  sightD.divideScalar(l);
  for (const ch of localChunks((ax + bx) / 2, (az + bz) / 2)) {
    for (const c of ch.colliders)
      if (activePart(c.p) && !(c.door && !doorShut(c.door))) {
        const t = rayAABB(c, sightO, sightD, l - 0.25);
        if (t !== null && t > 0.12) return false;
      }
    for (const o of ch.doors)
      if (o.house && o.t < 0.25 && activePart(o.p) && rayAABB(o.p.bounds, sightO, sightD, l - 0.25) !== null)
        return false;
  }
  return true;
}
E.drivers = new Drivers(E);
E.services = new Services(E);
E.onlookers = new Onlookers(E);
hands.E = E;
E.hands = hands;
E.faces = new Faces(E);
E.children = new Children(E);
E.talk = new Talk(E);
E.detective = new Detective(E);
E.scars = new Scars(E);
E.upkeep = new Upkeep(E);
E.furnishFloor = furnishFloor;
E.reachFor = reachFor;
ears = E.ears = new Acoustics(E);
voices.E = E;
E.voices = voices;
const freeway = (E.freeway = new Freeway(E));
E.sites = new Sites(E);
const bodywork = (E.bodywork = new Bodywork(E)),
  physics = (E.physics = new Physics(E)),
  rides = (E.rides = new Rides(E)),
  transit = (E.transit = new Transit(E)),
  fest = (E.fest = new Fest(E)),
  hide = (E.hide = new Hide(E)),
  jobs = (E.jobs = new Jobs(E)),
  labels = (E.labels = new Labels(E)),
  firstAid = (E.firstAid = new FirstAid(E)),
  climb = (E.climb = new Climb(E)),
  bikes = (E.bikes = new Bikes(E)),
  driving = (E.driving = new Driving(E)),
  estate = new Estate(E),
  life = new Life(E),
  valley = (E.valley = new Valley(E)),
  clock = new Clock(E),
  address = (E.address = new Address(E, life)),
  town = (E.town = new Town(E)),
  business = (E.business = new Business(E)),
  abode = (E.flat = new Flat(E)),
  vigor = (E.vigor = new Vigor(E)),
  sports = (E.sports = new Sports(E)),
  fire = (E.fire = new Fire(E, storm.shared)),
  paper = (E.paper = new Paper(E)),
  favours = (E.favours = new Favours(E)),
  pocket = (E.phone = new Phone(E)),
  happen = (E.scenes = new Scenes(E)),
  garage = (E.garage = new Garage(E)),
  radio = (E.radio = new Radio(E, recorded, music)),
  you = (E.you = life.crowd.you = new Human(E)),
  outside = (E.outside = new Outside(E)),
  wardrobe = (E.wardrobe = new Wardrobe(E)),
  caper = (E.caper = new Caper(E));
E.toolNow = () => tool;
E.isStarted = () => started;
E.flying = () => fly;
E.photosOn = () => photos.on;
E.forecast = forecast;
E.showPaper = (on) => newspaper(on);
E.showNotes = () => journal(true);
E.drawMap = bigMap;
E.lock = () => {
  if (started && !paused) start();
};
E.street = street;
winter = E.snow = new Winter(E, savedGround);
snowKinds(mats);
const bareLeaves = new Set([mats.leaf]);
forecast.cold = () => winter.cold;
fire.calm = winter.calm = location.hash === '#dev';
if (winter.calm) winter.day = 1;
E.segmentsOf = segmentsOf;
const neon = (E.neon = new Neon(scene, E)),
  pigeons = (E.pigeons = new Pigeons(scene, E));
const photos = (E.photos = new Photos({
  camera,
  vector: new THREE.Vector3(),
  people: () => life.people,
  clear: clearLine,
  describe: (p) => life.describe(p),
  sound,
  when: () => clockText(),
  taken: (who) => favours.seen(who),
  recorded: (l) => {
    for (const k of l) cover.noted(k);
  },
}));
const cover = new Infiltration({
  banner: (...a) => hud?.banner(...a),
  reported: (k, x, z, eyes) => E.detective?.deed(k, x, z, eyes),
  wanted: (eyes) => E.detective?.offence(eyes),
  found: () => E.detective?.found(),
  casePage: (el) => E.detective.page(el),
  blind: (p) => E.caper?.blind(p),
  town,
  favour: () => favours.note(),
  news: (k, o) => paper.log(k, o),
  phase: () => war?.phase || 'quiet',
  accuse: (p) => E.reign.accuse(p),
  front: () => {
    if (!war || war.phase === 'quiet') return null;
    if (war.phase === 'war') {
      const n = war.taken.length;
      return {
        value: 100,
        level: 4,
        label: 'You are at war',
        why: war.reserve + ' in reserve',
        title: 'The invasion',
        goal: 'Take all five places · ' + n + '/' + FRONTS.length,
        bar: n / FRONTS.length,
      };
    }
    const R = E.reign.rule;
    return {
      value: R.unrest,
      level: R.unrest < 15 ? 0 : R.unrest < 35 ? 1 : R.unrest < 60 ? 2 : R.unrest < 80 ? 3 : 4,
      label: R.label,
      why: 'Unrest in the city',
      title: battle.threat ? 'They want General Vorn' : E.reign.rising ? 'A rising' : 'Govern the city',
      goal: battle.threat
        ? 'Defend the Guest House'
        : E.reign.rising
          ? 'Stop the resistance · ' + E.reign.rising.L.length + ' left'
          : E.reign.wait > 0
            ? 'Keep the peace. The next decree is being typed'
            : 'A decree waits on the mayor’s desk',
      bar: 1 - R.unrest / 100,
    };
  },
  photos: (J) => photos.pages(J),
  player,
  home: plaza,
  hall: { x: HALL.ix * CELL, z: HALL.iz * CELL, near: () => !!chunks.get(HALL.key)?.detail },
  notify,
  speak,
  hideSpeech,
  sound,
  isOpen: (u) => isOpen(u, hour),
  people: () => (squad.members.length ? life.people.filter((p) => !p.soldier) : life.people),
  basement: () => !!basement.used,
  prisoners: () =>
    capture.army.held.filter((q) => basement.used || capture.army.found.includes(TEAMS[q.team].id)).map((q) => q.name),
  homely: () => calm(E.flat?.own) * (E.fest?.easy ?? 1),
  lesson: () => ({
    site: E.sites.list.some(
      (s) => s.stage === 'frame' && s.posts.length && Math.hypot(s.x - player.x, s.z - player.z) < 26,
    ),
    climbed: !!E.sites.at(3),
    snow: !!winter?.lies && E.onFoot(),
    snowball: E.toss?.held?.name === 'Snowball',
    fest: !!E.fest?.on && !E.fest.calm && E.fest.dist() < 40,
    festive: !!E.fest?.run || !!E.fest?.flowers,
    cab: !!E.transit && !E.transit.calm && !E.transit.on && !!E.transit.hint()?.startsWith('E · Hail'),
    rode: !!E.transit?.on,
    winded: !!E.vigor?.out,
    tooled: !!hud?.wheeled,
    cared: !!E.vigor && (E.vigor.fed || E.vigor.me.stamina > 0.04),
    home: !!E.flat?.home(),
    bought: (E.flat?.own?.items.length || 0) > 4,
    thirsty: !!vehicle?.care && vehicle.care.fuel < 0.15,
    filled: !!E.upkeep?.filled,
    sketched: !!E.detective?.case.printed,
    unlike: !!E.detective?.case.printed && E.detective.like < 0.5,
    chatting: E.talk.on.some((o) => o.i >= 0 && o.d < 9),
    heard: E.talk.heard > 0,
    fun: !!sports.here(),
    played: sports.on || sports.played,
    sale: !!business.here(),
    owner: business.firms.length > 0,
    closet: wardrobe.near()?.where === 'home',
    looked: wardrobe.seen,
    styled: wardrobe.seen && outside.free,
    behind: outside.used,
    cruise: !!vehicle && vehicle.type !== 'tank' && radio.clock - radio.since > 12,
    tuned: radio.turned,
    moto: !!bikes.on?.kind,
    rode: bikes.on?.kind && bikes.on.v > 12,
    wreck: !!vehicle && bill(vehicle.harm) > 450,
    shop: garage.open || garage.cars.length > 0,
    bank: insideBuilding()?.use === 'bank',
    planned: !!caper.plan.target || caper.done > 0,
    scene: !!happen.mark,
    scenes: happen.done > 0 || !!happen.on?.met,
    phone: pocket.opened,
    fire: !!fire.near(player.x, player.z, 45),
    hose: !!fire.hose,
    stand: !!paper.close,
    read: !!paper.read,
    favour: !!favours.on,
    favours: favours.done,
    friends: town.bonds.list.size,
    board: !!town.board,
    small: !!toss.seen || !!toss.held,
    threw: !!toss.thrown,
    squad: squad.up.length > 0,
    wounded: capture.wounded.length > 0,
    teams: squad.teams.length,
    commanding: command.on,
    ship: flight.near(),
    flying: flight.on,
    giant: giant.here && !giant.on && !giant.log.own,
    aboard: !!giant.on,
    war: war.phase === 'war',
    won: war.phase === 'won',
    taken: war.taken.length,
    attacked: battle.on && !!battle.threat,
    guarded: Object.keys(war.guard).length,
    signed: reign.rule.done,
  }),
  protected: () => onGrounds(player.x, player.z, CELL),
  describe: (p) => life.describe(p),
  land() {
    fly = false;
  },
  cameras: () => heist.watching(),
  patrols: () => pursuit.watching() + (rides.searched ? 1 : 0) + (squad.fighting ? 1 : 0),
  truck: () => {
    const c = crew.truck;
    return c && life.cars.includes(c) ? { x: c.x, z: c.z, in: rides.on?.c === c, speed: Math.abs(c.v) } : null;
  },
  money: () => heist.wallet,
  pay(n) {
    const ok = heist.wallet.spend(n);
    heist.saveMoney();
    return ok;
  },
  sight: () =>
    insideBuilding() || deep > 0.5
      ? 1
      : sight(storm.cloud * storm.drops, storm.fury, storm.fog, storm.flakes * (1 + 0.8 * storm.gale)),
  state: () => ({
    vehicle,
    riding: !!rides.on,
    company: squad.company,
    guilty: heist.guilty,
    building: insideBuilding(),
    private: !!insideBuilding()?.isPrivate?.(player.x, player.z),
    camp: base.trespass() || E.sites.trespass(),
    crime: base.crime() || E.fest?.crime,
    tool: tool !== FISTS && !vehicle && !bikes.on && !hide.on,
    gun: [PISTOL, MACHINEGUN, BAZOOKA].includes(tool),
    hiding: !!hide.on,
    climbing: !!climb.on,
    moving: ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => keys.has(k)) || Math.abs(touch.x) + Math.abs(touch.z) > 0.1,
    running:
      !E.fest?.runs &&
      !vehicle &&
      !rides.on &&
      !bikes.on &&
      (keys.has('ShiftLeft') || keys.has('ShiftRight')) &&
      ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => keys.has(k)),
  }),
  sees: (p) =>
    !rides.hidden(p.x, p.y + 1.5 * p.scale, p.z) &&
    clearLine(p.x, p.y + 1.5 * p.scale, p.z, player.x, player.y + 1.45, player.z),
  // Searches start at the gate while the player is in the embassy's grounds: there is no other way out.
  nearest(use) {
    const [gx, gz] = onGrounds(player.x, player.z) ? gatePost(CELL, 0) : [player.x, player.z],
      cx = coord(gx),
      cz = coord(gz);
    let best = null;
    for (let r = 0; r < 16; r++) {
      for (let i = cx - r; i <= cx + r; i++)
        for (let j = cz - r; j <= cz + r; j++) {
          if (Math.max(Math.abs(i - cx), Math.abs(j - cz)) !== r) continue;
          for (const b of layout(i, j).bs)
            if (b.use === use) {
              const d = Math.hypot(b.x - gx, b.z - gz);
              if (!best || d < best.d) best = { d, ix: i, iz: j, i: b.i, x: b.x, z: b.z, name: b.name };
            }
        }
      if (best) return best;
    }
    return null;
  },
  buildingAt: (t) => {
    const c = chunks.get(chunkKey(t.ix, t.iz));
    return c?.detail ? c.buildings.find((b) => b.i === t.i) : null;
  },
  scare() {
    life.scare(player.x, player.z, 14);
  },
  muster: (p) => life.muster(p),
  joiners: (a, b) => life.joiners(a, b), // n on foot and some by car. Nobody catches a car on foot, so while the player drives a second car comes instead.
  spawnWardens(n, cars = 0) {
    const near = life.callGuards(),
      foot = vehicle ? 0 : Math.max(2, n - near.length);
    return [
      ...near,
      ...Array.from({ length: foot }, () => life.spawnWarden()).filter(Boolean),
      ...pursuit.send(cars + (vehicle ? 1 : 0)),
    ];
  },
  removeWarden: (p) => life.remove(p),
  dismissWarden(p) {
    if (p.state !== 'ride') life.dismiss(p);
  },
  caught() {
    wakeUp(
      'They caught you.',
      'The wardens count your fingers, look at each other, and very politely walk you back to your embassy.',
    );
  },
});
// The player is taken back to the embassy and loses what they carry, except in free roam, where nobody is after it.
function wakeUp(title, text) {
  caper.abandon();
  sports.drop();
  E.vigor.drop();
  pocket.open(false);
  photos.open(false);
  command.open(false);
  const el = $('caught'),
    lost = cover.story ? heist.caught() : 0;
  restockCars();
  $('caughtTitle').textContent = title;
  $('caughtText').textContent = text;
  pursuit.health.fill();
  pursuit.render();
  jobs.end('Your shift is over');
  $('caughtMoney').textContent = lost
    ? 'They took the ' +
      dollars(lost) +
      ' you were carrying.' +
      (heist.wallet.safe ? ' The ' + dollars(heist.wallet.safe) + ' in your safe is untouched.' : '')
    : '';
  if (cover.G.kept) {
    $('caughtMoney').textContent += ' They kept your ' + cover.G.kept.toLowerCase() + '.';
    cover.G.kept = null;
  }
  el.classList.remove('hidden');
  paused = true;
  keys.clear();
  fold.drop();
  flight.drop();
  giant.drop();
  climb.drop();
  if (vehicle) exitCar();
  rides.drop();
  hide.leave();
  bikes.drop();
  capture.abandon();
  squad.retreat();
  Object.assign(player, spawn, { vy: 0, kx: 0, kz: 0, grounded: true });
  lastCenter = '';
  stream();
  hour = (hour + 3) % 24;
  setTime();
  for (const ch of chunks.values()) for (const r of ch.sub) r.check = Math.random();
  setTimeout(() => {
    el.classList.add('hidden');
    if ($('menu').classList.contains('hidden') && $('journal').classList.contains('hidden')) paused = false;
  }, 3800);
}
const DEATHS = {
  bike: [
    'You and the motorbike parted ways.',
    'The motorbike is fine. A resident sets it upright, pats it, and has you delivered to your embassy.',
  ],
  fire: [
    'You were in there too long.',
    'The brigade carries you out and asks whether you are supposed to be that colour. They leave you at your embassy, slightly smoked.',
  ],
  ship: [
    'They shot you down.',
    'You land in a tree, still in your seat. The wardens hand you a leaflet about air safety and carry you to your embassy. Your ship finds its own way home.',
  ],
  fall: [
    'You fell off a building.',
    'A resident congratulates you on your landing. They carry you to your embassy, in the right order.',
  ],
  shot: ['They shot you.', 'The wardens apologise to one another, and carry you back to your embassy to be repaired.'],
  car: ['You were run over.', 'A crowd gathers to admire how badly you bend. Somebody drops you off at your embassy.'],
  shell: ['A tank hit you.', 'The crew climbs out to see whether it worked. They carry you home, very impressed.'],
  loyal: [
    'You were beaten with bread.',
    'The residents of the city are proud, and out of bread. Somebody leaves you at your embassy.',
  ],
  train: [
    'You were hit by a train.',
    'It leaves on time. The staff return you to your embassy with a leaflet about platforms.',
  ],
  ram: ['They ran you off the road.', 'The wardens fill in a form about it, and leave you at your embassy.'],
};
function die(why) {
  cover.died();
  wakeUp(...DEATHS[why]);
}
const pursuit = new Pursuit(E);
Object.assign(E, {
  selectTool: (i) => selectTool(i),
  shiftAt: (x, z) => lie.shift(x, z),
  heading: () => player.yaw + lie.turn(player.x, player.z, -Math.sin(player.yaw), -Math.cos(player.yaw)),
  paintMap,
  blips,
  topSpeed: (v) => tuned(HANDLING[v.type] || HANDLING.sedan, v.tune).top,
  gear: (v) => (v.gearNow = gears(v.speed, E.topSpeed(v), v.gearNow || 1).gear),
  canArm: () =>
    started &&
    !paused &&
    !vehicle &&
    !bikes.on &&
    !flight.on &&
    !giant.on &&
    !photos.on &&
    !command.on &&
    !hide.on &&
    !climb.on &&
    !toss.held &&
    !sports.foot &&
    !pocket.on &&
    !E.vigor.busy &&
    !cover.question,
});
Object.assign(E, {
  rideHeight,
  climbs,
  slope: lie.slope,
  indoors: () => !!insideBuilding(),
  holding: () => keys.has('Fire') || keys.has('KeyF'),
  isOpen: (u) => isOpen(u, hour),
  leaveCar: () => exitCar(),
  dropParked() {
    if (parkedVehicle) {
      dropModel(parkedVehicle.model);
      parkedVehicle = null;
    }
  },
  placeCar(o) {
    const p = parkedVehicle;
    if (p) {
      if (p.own) E.dropParked();
      else releaseParked();
    }
    for (const c of life.cars.slice()) if (c.own && c.own === o.own) life.cars.splice(life.cars.indexOf(c), 1);
    const v = (parkedVehicle = {
      ...o,
      y: rideHeight(o.x, o.z, o.y),
      pitch: 0,
      speed: 0,
      side: 0,
      spin: 0,
      roll: 0,
      squat: 0,
      model: makeCarModel(o.type, o.color),
    });
    bodywork.dress(v);
    bodywork.seat(v);
    return v;
  },
  driving,
  chased: () => cover.story && cover.cover.exposed,
  onFoot: () => !vehicle && !bikes.on && !fly && !rides.on && !hide.on && !climb.on && !flight.on && !giant.on,
  running: () =>
    (keys.has('ShiftLeft') || keys.has('ShiftRight')) && E.onFoot() && !E.vigor.busy && (player.pace || 0) > 3,
  passTime,
  wake,
  loseThem() {
    cover.endChase();
    cover.cover.caught();
  },
  deepOrHigh: () => deep > 0.3 || player.y < -1 || !!flight.on || !!giant.on || !!fold.on,
  court: () => ({ x: COURT_X, z: COURT_Z, y: heightAt(COURT_X, COURT_Z), yaw: Math.PI / 2 }),
  pauseFor(on, id) {
    if (on) {
      paused = true;
      keys.clear();
      outline.visible = false;
      $('targetHint').classList.remove('show');
      document.exitPointerLock?.();
      $(id).focus();
    } else start();
  },
  takeBus(x, z, yaw, type = 'bus', carColor = 0x2f6db5) {
    const c = { type, x, y: 0, z, yaw, v: 0, empty: { carColor } };
    life.cars.push(c);
    enterCar(c);
    return vehicle;
  },
  aim,
  life,
  cover,
  pursuit,
  die,
  pace: () => player.pace || 0,
  knock(x, z) {
    player.kx = x;
    player.kz = z;
    player.vy = 3.2;
    player.grounded = false;
  },
});
const weapons = new Weapons(E, savedCharges);
weapons.render();
E.weapons = weapons;
E.bodyBox = (p) => bodyBox(p, life.seated(p));
toss = E.toss = new Toss(E);
const heist = (E.heist = new Heist(E, savedVaults));
heist.render();
const store = new Store(E);
subway = E.subway = new Subway(E);
let war;
const enlist = () => {
  war.told = (id, loud) => {
    const k = id.replace(/\d$/, ''),
      P = PLANS[k],
      n = P.n - war.count(k);
    notify(P.title + (n > 0 ? ' · ' + n + ' more to go' : loud ? ' · That works too' : ' · Done'));
    if (!n && basement.used)
      E.caption(
        {
          name: capture.army.found.includes('marlowe') ? 'Doc Marlowe' : 'Sergeant Okafor',
          what: 'Radio',
          line: P.radio,
        },
        5.5,
      );
  };
};
let warSave = null;
try {
  warSave = JSON.parse(localStorage.getItem('human-imposter-war-v1') || 'null');
} catch {}
war = E.war = new Campaign(warSave);
enlist();
E.saveWar = () => {
  try {
    const o = war.pack();
    /* the squads are not saved: troopers in the field wait in the reserve after loading */ if (o.phase === 'war')
      o.reserve += squad.members.filter((p) => !p.leader).length + battle.absent.filter((q) => !q.leader).length;
    localStorage.setItem('human-imposter-war-v1', JSON.stringify(o));
  } catch {}
};
E.car = car;
const base = (E.base = new Base(E)),
  shield = (E.shield = new Shield(E));
const squad = (E.squad = new Squad(E)),
  capture = (E.capture = new Capture(E));
basement = E.basement = new Basement(E);
const battle = (E.battle = new War(E)),
  reign = (E.reign = new Reign(E));
Object.defineProperty(E, 'atWar', { get: () => war.phase === 'war' || reign.riot });
Object.assign(E, {
  wakeUp,
  home,
  showReign,
  busy: () => paused || !$('caught').classList.contains('hidden'),
  leave() {
    command.open(false);
    flight.drop(false);
    climb.drop();
    if (vehicle) exitCar();
    rides.drop();
    hide.leave();
    bikes.drop();
    restockCars();
  },
  goTo(x, z, yaw) {
    fold.drop();
    flight.drop();
    giant.drop();
    Object.assign(player, { x, z, y: 0.16, yaw, pitch: 0, vy: 0, kx: 0, kz: 0, grounded: true });
    fly = false;
    lastCenter = '';
    stream();
    while (pendingChunks.length && pendingChunks[0].d <= 1.5) {
      const n = pendingChunks.shift(),
        o = chunks.get(n.k);
      if (o) disposeChunk(o);
      chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
    }
    roomsUpdate(0, true);
  },
  triumph() {
    paused = true;
    keys.clear();
    document.exitPointerLock?.();
    $('victory').classList.remove('hidden');
    $('victoryGo').focus();
    sound('applause');
  },
});
const leaders = (E.leaders = new Leaders(E)),
  command = (E.command = new Command(
    Object.assign(E, {
      showWar,
      height: heightAt,
      calm: () => !!weapons.calm,
      roofed: (x, z) =>
        !!chunks
          .get(chunkKey(coord(x), coord(z)))
          ?.buildings.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.3 && Math.abs(b.z - z) < b.d / 2 + 0.3),
      release() {
        keys.clear();
        drag = null;
        outline.visible = false;
        document.exitPointerLock?.();
      },
      grab() {
        if (!paused && matchMedia('(pointer:fine)').matches)
          try {
            renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
          } catch {}
      },
    }),
  ));
E.armed = () => [PISTOL, MACHINEGUN, BAZOOKA].includes(tool);
const crew = (E.crew = new Crew(E)),
  relief = (E.relief = new Relief(E));
if (oldStores || oldTanks) clearStores();
// A search target saved before the embassy existed may point at the building it replaced.
if (
  cover.s.target &&
  !layout(cover.s.target.ix, cover.s.target.iz).bs.some((b) => b.i === cover.s.target.i && b.use === cover.s.target.use)
)
  cover.s.target = null;
// Build the near world before the first frame. Outer blocks continue streaming in the background.
try {
  if (location.hash !== '#dev') turnCity(cityDay(town.day, hour));
  lastCenter = chunkKey(coord(player.x), coord(player.z));
  currentChunk = layout(coord(player.x), coord(player.z));
  if (!currentChunk.estate) visited.add(lastCenter);
  desiredChunks(coord(player.x), coord(player.z), true);
  roomsUpdate(0, true);
  if (location.hash === '#dev') forecast.turn('dry');
  setWeather(forecast.kind);
  storm.settle(forecast.kind);
  damageCount();
  updateCamera(0.016);
  mapUpdate();
  // Shaders are made while the loading screen is up; otherwise the picture freezes at each first look at something, and at dusk. A machine that cannot do it starts without.
  $('loadingText').textContent = 'Practising your walk…';
  await new Promise((r) => setTimeout(r, 30));
  try {
    const all = samples(mats, geo.box);
    await prepare(renderer, scene, camera, scene, lampPool);
    await prepare(renderer, all, camera, scene, lampPool);
    for (const q of all.children) q.dispose();
  } catch (e) {
    console.warn('Shaders are made on first use.', e);
  }
  $('loading').classList.add('hidden');
  requestAnimationFrame(animate);
  title.show(cover.s);
  title.focus();
  if (/^#wiki\b/.test(location.hash)) readWiki(location.hash.slice(6).replace(/^shelf/, ''));
} catch (e) {
  console.error(e);
  $('loading').classList.add('hidden');
  $('error').classList.remove('hidden');
  $('error').textContent = 'The city could not be generated. Try reloading the page.';
}
flight = E.flight = new Flight(
  Object.assign(E, {
    keys,
    touch,
    audio: () => audio || recorded.ctx,
    roofOf: (b) => (b.base ?? 0.2) + GF + FH * ((b.n || 2) - 1) + 1.4,
    resetSky() {
      setTime();
      lastCenter = '';
    },
    photos,
  }),
);
fold = E.fold = new Fold(
  Object.assign(E, {
    EYE,
    hour: () => hour,
    pending: () => pendingChunks.length,
    restream() {
      lastCenter = '';
    },
    thumbs: () => matchMedia('(pointer:coarse)').matches,
    sky(a) {
      atmosphere.sky.rotation.z = a;
      shield.dome.rotation.z = a;
    },
  }),
);
skyline = new Skyline({
  CELL,
  GF,
  FH,
  mats,
  scene,
  chunks,
  groundAt,
  layoutAt: E.layoutAt,
  pending: () => pendingChunks.length,
  seed: () => worldSeed,
  roofColor,
  roof: geo.prism,
});
giant = E.giant = new Giant(Object.assign(E, { low: () => quality === 'low' }));
hud = E.hud = new Hud(E);
window.imposter = {
  get seed() {
    return worldSeed;
  },
  get position() {
    return { ...player };
  },
  get loadedBlocks() {
    return chunks.size;
  },
  get explored() {
    return visited.size;
  },
  get removed() {
    return storedDamage;
  },
  get pending() {
    return pendingChunks.length;
  },
  get people() {
    return life.people.length;
  },
  get traffic() {
    return life.cars.length;
  },
  get time() {
    return clockText();
  },
};
document.body.classList.toggle('story', cover.story);
cover.render();
// Testing hooks: only with #dev in the address.
if (location.hash === '#dev')
  window.dev = {
    city(d) {
      turnCity(d);
      cityHurry = true;
      cityWait = 0;
      cityUpdate(0);
    },
    looks: signature,
    get winter() {
      return winter;
    },
    season(t, o = {}) {
      winter.day = t;
      Object.assign(winter.ground, { snow: 0, road: 0, ruts: 0, slush: 0 }, o);
      winter.step(0, hour, 0, forecast.kind);
      winter.clothes();
      setTime();
    },
    radio,
    fest,
    town,
    fire,
    paper,
    favours,
    title,
    guide,
    wakes: WAKES,
    toss,
    flight,
    fold,
    giant,
    get spare() {
      return spare;
    },
    probe,
    grass,
    air,
    neon,
    pigeons,
    scans,
    climb,
    hide,
    jobs,
    photos,
    music,
    address,
    driving,
    getVehicle: () => vehicle,
    bodywork,
    physics,
    bikes,
    wedged,
    fits,
    rides,
    crew,
    relief,
    subway,
    squad,
    capture,
    leaders,
    command,
    base,
    shield,
    battle,
    reign,
    get war() {
      return war;
    },
    basement,
    valley,
    groundAt,
    floorAt,
    blocked,
    estate,
    heightAt,
    home,
    store,
    pursuit,
    heist,
    openAir,
    cover,
    weapons,
    recorded,
    sound,
    createChunk,
    disposeChunk,
    furnishFloor,
    setAlive,
    useTool,
    selectTool,
    interact,
    post,
    sun,
    lampPool,
    life,
    chunks,
    player,
    renderer,
    mats,
    layout,
    scene,
    camera,
    E,
    roomsUpdate,
    go(x, z, yaw = 0, y = 0.16, pitch = 0) {
      giant.drop();
      Object.assign(player, { x, z, y, yaw, pitch, vy: 0 });
      lastCenter = '';
      stream();
      while (pendingChunks.length && pendingChunks[0].d <= 1.5) {
        const n = pendingChunks.shift(),
          o = chunks.get(n.k);
        if (o) disposeChunk(o);
        chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
      }
      roomsUpdate(0, true);
    },
    time(h) {
      hour = h;
      setTime();
      for (const ch of chunks.values()) for (const r of ch.sub) r.check = 0;
    },
    sky: setWeather,
    forecast,
    storm,
    wet(on, kind = 'shower') {
      setWeather(on ? kind : 'dry');
      storm.cloud = wetness = on ? 1 : 0;
      storm.drops = on && raining ? 1 : 0;
      storm.fog = on && kind === 'fog' ? 1 : 0;
      storm.fury = kind === 'storm' && on ? 1 : 0;
      storm.flakes = on && (kind === 'snow' || kind === 'blizzard') ? 1 : 0;
      storm.gale = on && kind === 'blizzard' ? 1 : 0;
      if (storm.flakes) wetness = 0;
      setTime();
    },
    settle() {
      while (pendingChunks.length) {
        const n = pendingChunks.shift(),
          o = chunks.get(n.k);
        if (o) disposeChunk(o);
        chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
      }
    },
    fly(v) {
      fly = v;
    },
    enter: () => {
      const c = findCar();
      if (c) enterCar(c);
      return !!c;
    },
    keys,
  };
