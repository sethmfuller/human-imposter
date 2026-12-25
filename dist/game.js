import { settle } from './core/keep.js';
import { Acoustics } from './audio/acoustics.js';
import { Drivers } from './vehicles/drivers.js';
import { Faces } from './people/faces.js';
import { Children } from './people/children.js';
import { Talk } from './people/talk.js';
import { Detective } from './story/detective.js';
import { Scars } from './world/scars.js';
import { Upkeep } from './vehicles/fuel.js';
import { Services } from './people/services.js';
import { Onlookers } from './people/onlookers.js';
import * as THREE from './vendor/three/three.module.min.js';
import { U } from './render/gfx.js';
import { Skyline } from './world/skyline.js';
import { cityDay } from './world/change.js';
import { Sites } from './world/sites.js';
import { Fire } from './story/fire.js';
import { Flat, calm } from './player/flat.js';
import { Vigor } from './player/vigor.js';
import { Transit } from './vehicles/transit.js';
import { Sports } from './sports/sports.js';
import { Paper } from './ui/paper.js';
import { Phone } from './ui/phone.js';
import { Scenes } from './people/scenes.js';
import { Caper } from './player/caper.js';
import { Favours } from './people/favours.js';
import { Toss } from './player/toss.js';
import { Air } from './world/air.js';
import { Winter, snowKinds } from './world/snow.js';
import { Pigeons } from './world/pigeons.js';
import { Neon } from './buildings/neon.js';
import { Business } from './player/business.js';
import { Garage, bill, tuned } from './vehicles/tuning.js';
import { Labels } from './buildings/museum.js';
import { FirstAid } from './buildings/clinic.js';
import { Gate, prepare, samples, upload } from './render/swift.js';
import { Grass } from './world/grass.js';
import { isOpen } from './buildings/purposes.js';
import { Life } from './people/life.js';
import { Crew } from './people/crew.js';
import { Relief } from './people/relief.js';
import { Rides } from './vehicles/ride.js';
import { Hide } from './player/hide.js';
import { Jobs } from './player/jobs.js';
import { Town } from './people/town.js';
import { Climb } from './player/climb.js';
import { Vault } from './player/vault.js';
import { Nerves } from './player/nerves.js';
import { Bikes } from './vehicles/bike.js';
import { Physics } from './vehicles/physics.js';
import { Bodywork } from './vehicles/bodywork.js';
import { Flight } from './invasion/flight.js';
import { Fold } from './story/fold.js';
import { lie } from './world/lie.js';
import { Giant } from './story/giant.js';
import { Titan } from './player/titan.js';
import { BLOCK as EMBASSY, embassySpawn } from './buildings/embassy.js';
import { Clock, HALL } from './buildings/cityhall.js';
import { Address } from './people/address.js';
import { EDGE, gatePost, heightAt, onDrive, onGrounds } from './world/estate.js';
import { below, groundAt, hitGround, inTunnel, street, tramLine } from './world/ground.js';
import { Fest } from './story/events.js';
import { roadOpen } from './sports/race.js';
import { Valley } from './world/valley.js';
import { Subway } from './world/subway.js';
import { Basement } from './buildings/basement.js';
import { Squad } from './invasion/squad.js';
import { Command, SLOW } from './invasion/command.js';
import { Leaders } from './invasion/leaders.js';
import { TEAMS } from './invasion/teams.js';
import { Capture } from './invasion/capture.js';
import { Base } from './buildings/base.js';
import { Campaign } from './invasion/campaign.js';
import { Shield } from './invasion/shield.js';
import { PLACES as FRONTS, War } from './invasion/war.js';
import { Elite } from './invasion/elite.js';
import { Turrets } from './invasion/turret.js';
import { Reign } from './invasion/reign.js';
import { Estate, bollard } from './world/scenery.js';
import { Infiltration } from './story/infiltration.js';
import { FISTS, GUNNED, RIFLE, Weapons, bodyBox } from './player/weapons.js';
import { Store } from './player/store.js';
import { CALLED, Radio, shade } from './audio/radio.js';
import { Photos } from './ui/photo.js';
import { Hud } from './ui/hud.js';
import { Guide } from './ui/guide.js';
import { Title } from './ui/title.js';
import { Driving, HANDLING, gears } from './vehicles/drive.js';
import { Pursuit } from './people/pursuit.js';
import { Forecast, Storm, sight } from './world/storm.js';
import { Heist } from './player/heist.js';
import { Human } from './people/human.js';
import { Arms } from './player/arms.js';
import { Outside } from './player/outside.js';
import { Wardrobe } from './player/look.js';
import { doorShut, doorsUpdate, hands, hangDoor, reachFor } from './buildings/doors.js';
import { ambient, audio, heardAir, hum, music, nearness, openAir, recorded, sound, voices } from './audio/cues.js';
import { state } from './core/state.js';
import {
  $,
  CELL,
  E,
  EYE,
  chunkKey,
  chunks,
  coord,
  hash,
  keys,
  notify,
  player,
  plaza,
  rand,
  removed,
  touch,
  visited,
} from './core/basics.js';
import { camera, lampPool, renderer, scene, sun } from './core/stage.js';
import { cityUpdate, layout, survey, turnCity } from './world/layout.js';
import { freeLine, freeRow } from './world/freeway.js';
import { Freeway } from './world/overpass.js';
import { clearStores, damageCount, enlist, forget, load, save } from './core/save.js';
import { CARMATS, atmosphere, geo, grass, mats, post, probe } from './core/materials.js';
import {
  addLight,
  box,
  breakPane,
  buildMeshes,
  collider,
  dustTexture,
  floor,
  fragment,
  mend,
  part,
  place,
  puff,
  setAlive,
  shape,
  sign,
} from './world/parts.js';
import { tree } from './world/parks.js';
import { bench, bin, car, cart, lamp, planter, traffic } from './world/street.js';
import { FH, GF, roofColor, segmentsOf } from './buildings/facade.js';
import { furnishFloor, roomsUpdate } from './buildings/furnishing.js';
import { createChunk, desiredChunks, disposeChunk, pendingChunks, stream } from './world/stream.js';
import { aim, hintUpdate, outline, waypoint } from './ui/hints.js';
import {
  activePart,
  blocked,
  clearLine,
  fits,
  floorAt,
  insideBuilding,
  localChunks,
  overlap,
  rayAABB,
  unstick,
  wedged,
} from './world/collision.js';
import { hideSpeech, pulseRingAt, selectTool, speak, useTool } from './player/actions.js';
import {
  COURT_X,
  COURT_Z,
  claim,
  dropModel,
  enterCar,
  exitCar,
  makeCarModel,
  releaseParked,
  restockCars,
  rideHeight,
} from './vehicles/entering.js';
import { die, home, wakeUp } from './player/respawn.js';
import {
  clockText,
  drawRain,
  exposure,
  hazy,
  passTime,
  setTime,
  setWeather,
  soak,
  wake,
  weather,
} from './world/daytime.js';
import { climbs, stride, updateCamera } from './player/movement.js';
import { updateEffects } from './render/effects.js';
import { bigMap, blips, mapUpdate, paintMap } from './ui/map.js';
import {
  journal,
  leaveMenu,
  menu,
  newspaper,
  readWiki,
  showReign,
  showSafe,
  showStore,
  showWar,
  start,
} from './ui/panels.js';
import { cityLights, lampsUpdate, skylineUpdate } from './render/citylights.js';
import { listen } from './ui/controls.js';
import { devHooks } from './core/dev.js';

let tossX = 0;
let tossZ = 0;
state.tool = FISTS;
survey();
load();
$('worldSeed').value = state.worldSeed;
damageCount();
// The weather changes by itself (forecast in storm.js). Nothing in the game lets the player choose it.
state.storm = new Storm(scene, renderer);
state.air = new Air(scene, state.storm.shared);
state.forecast = new Forecast(Math.random, state.savedWeather);
listen();
let frame = 0;
let last = performance.now();
let smoothed = 0.02;
// A mistake in the rules must not take the picture with it: the frame goes on without them, and the console says once what happened.
const reported = new Set();
function carefully(rules) {
  try {
    rules();
  } catch (e) {
    if (reported.has(e.message)) return;
    reported.add(e.message);
    console.error(e);
  }
}
const gate = new Gate(renderer, lampPool, (m) => probe.wear(m));
function animate(now) {
  requestAnimationFrame(animate);
  /* nothing of the city shows behind the wiki */ if (state.guide.open) {
    last = now;
    return;
  }
  let elapsed = (now - last) / 1000,
    dt = Math.min(0.35, elapsed);
  last = now;
  smoothed = smoothed * 0.94 + elapsed * 0.06;
  const real = dt;
  if (state.command.on) dt *= SLOW;
  else if (state.hud.wheel) dt *= 0.2;
  if (
    state.quality === 'auto' &&
    frame > 30 &&
    frame % 40 === 0 &&
    smoothed > 0.024 &&
    renderer.getPixelRatio() > 0.73
  ) {
    renderer.setPixelRatio(Math.max(0.7, renderer.getPixelRatio() * 0.83));
    renderer.setSize(innerWidth, innerHeight);
  }
  // Still too slow: first the reflections of the surroundings stop being renewed, then the blades of grass go.
  else if (state.quality === 'auto' && frame > 30 && frame % 60 === 0 && smoothed > 0.026 && state.spare > 0)
    state.spare--;
  if (!state.paused && state.started) {
    state.subway.update(dt);
    state.basement.update(Math.min(dt, 0.1));
    state.physics.update(Math.min(dt, 0.1));
  }
  let steps = Math.max(
    1,
    Math.ceil(dt / 0.036),
    state.bikes.on?.kind ? Math.ceil((Math.abs(state.bikes.on.v) * dt) / 0.45) : 0,
  );
  for (let i = 0; i < steps; i++) stride(dt / steps);
  if (!state.paused && state.started) {
    state.fold.update(Math.min(dt, 0.1));
    state.giant.update(Math.min(dt, 0.1));
    state.titan.update(Math.min(dt, 0.1));
  }
  stream();
  if (!state.paused) soak(dt);
  updateCamera(real);
  state.outside.update(real);
  hum();
  state.radio.update(
    audio,
    Math.min(dt, 0.1) * (state.paused ? 0 : 1),
    state.started && state.vehicle && state.vehicle.type !== 'tank' ? state.vehicle : null,
    state.paused,
  );
  music.update(audio, {
    exposed: state.cover.story && state.cover.cover.exposed,
    quiet: state.paused || !state.started || state.radio.heard,
  });
  updateEffects(dt);
  if (!state.paused) weather(dt);
  if (
    state.tool === RIFLE &&
    !state.flight.on &&
    !state.giant.on &&
    !state.paused &&
    (keys.has('Fire') || keys.has('KeyF'))
  )
    useTool();
  if (state.started) state.sports.draw(state.paused ? 0 : Math.min(dt, 0.1));
  if (state.started && !state.paused)
    state.toss.update(Math.min(dt, 0.1), keys.has('Fire') || keys.has('KeyF'), {
      x: dt ? (player.x - tossX) / dt : 0,
      z: dt ? (player.z - tossZ) / dt : 0,
    });
  tossX = player.x;
  tossZ = player.z;
  state.weapons.update(
    state.paused ? 0 : Math.min(dt, 0.1),
    state.toss.held || state.fire.hose || state.sports.foot ? 0 : state.tool,
    state.started &&
      !state.paused &&
      !state.vehicle &&
      !state.bikes.on &&
      !state.photos.on &&
      !state.hide.on &&
      !state.climb.on &&
      !state.command.on &&
      !state.flight.on &&
      !state.giant.on &&
      !state.titan.on,
  );
  if (!state.paused) state.flight.update(Math.min(dt, 0.05));
  if (frame % 7 === 0) {
    mapUpdate();
    hintUpdate();
  }
  state.hud.update(real, state.started && !state.paused);
  state.estate.update(now / 1000, player.x, player.z);
  state.valley.update(state.paused ? 0 : Math.min(dt, 0.1), now / 1000);
  state.freeway.update(state.paused ? 0 : Math.min(dt, 0.1));
  roomsUpdate(dt);
  lampsUpdate(dt);
  state.heist.animate(Math.min(dt, 0.1));
  state.garage.animate(Math.min(dt, 0.1));
  if (!state.paused)
    carefully(() => {
      state.hour = (state.hour + dt / 60) % 24;
      state.bikes.update(Math.min(dt, 0.1));
      state.life.update(Math.min(dt, 0.1), state.hour, state.raining);
      if (state.started) {
        state.town.update(Math.min(dt, 0.1));
        cityUpdate(Math.min(dt, 0.1));
        E.sites.update(Math.min(dt, 0.1));
        E.detective.update(Math.min(dt, 0.1));
        E.scars.update(Math.min(dt, 0.1));
        E.upkeep.update(Math.min(dt, 0.1));
        E.flat.update(Math.min(dt, 0.1));
        E.vigor.update(Math.min(dt, 0.1));
        state.nerves.update(Math.min(dt, 0.1));
        state.transit.update(Math.min(dt, 0.1));
        state.fest.update(Math.min(dt, 0.1));
        state.business.update(Math.min(dt, 0.1));
        state.sports.update(Math.min(dt, 0.1));
      }
      clock.update(dt, state.hour);
      if (state.started) state.address.update(Math.min(dt, 0.1), state.hour, state.raining);
      state.bikes.draw();
      if (state.rides.carry(Math.min(dt, 0.1))) updateCamera(0);
      state.wardrobe.update();
      doorsUpdate(Math.min(dt, 0.1));
      if (state.started) {
        state.pursuit.update(Math.min(dt, 0.1));
        state.crew.update(Math.min(dt, 0.1));
        state.paper.update(Math.min(dt, 0.1));
        state.pocket.update(Math.min(dt, 0.1));
        state.happen.update(Math.min(dt, 0.1));
        state.bodywork.smoke(dt);
        state.caper.update(Math.min(dt, 0.1));
        state.favours.update(Math.min(dt, 0.1));
        state.fire.update(Math.min(dt, 0.1), keys.has('Fire') || keys.has('KeyF'));
        state.relief.update(Math.min(dt, 0.1));
        state.hide.update(Math.min(dt, 0.1));
        state.jobs.update(Math.min(dt, 0.1));
        state.squad.update(Math.min(dt, 0.1));
        state.capture.update(Math.min(dt, 0.1));
        state.leaders.update(Math.min(dt, 0.1));
        state.base.update(Math.min(dt, 0.1));
        state.battle.update(Math.min(dt, 0.1));
        state.elite.update(Math.min(dt, 0.1));
        state.turrets.update(Math.min(dt, 0.1));
        state.reign.update(Math.min(dt, 0.1));
        state.command.update(real);
        state.cover.update(Math.min(dt, 0.1), keys.has('KeyQ'));
        state.heist.update(Math.min(dt, 0.1));
      }
      waypoint();
    });
  {
    const t = insideBuilding() && !state.vehicle && !state.title.on ? 1 : 0;
    if (Math.abs(t - state.indoors) > 0.01) {
      state.indoors += (t - state.indoors) * Math.min(1, dt * 3);
      setTime(false);
    } else if (frame % 20 === 0) setTime(false);
  }
  {
    const a = below(player.x, player.y, player.z),
      b = Math.max(inTunnel(player.x, player.y, player.z), state.rides.shade);
    if (Math.abs(a - state.deep) > 0.004 || Math.abs(b - state.dug) > 0.004) {
      const k = Math.min(1, dt * 5);
      state.deep = Math.abs(a - state.deep) < 0.01 ? a : state.deep + (a - state.deep) * k;
      state.dug = Math.abs(b - state.dug) < 0.01 ? b : state.dug + (b - state.dug) * k;
      setTime(false);
    }
    // From the platforms the city cannot be seen, so it is not drawn.
    const hide = state.deep > 0.9 && (player.y < -9 || state.basement.inside());
    for (const ch of chunks.values())
      ch.group.visible = !hide || !!ch.l.station || (ch.key === EMBASSY.key && state.basement.inside());
  }
  {
    const far = Math.max(Math.abs(player.x - EMBASSY.ix * CELL), Math.abs(player.z - EMBASSY.iz * CELL)) - EDGE;
    state.upHill = THREE.MathUtils.clamp(1 - far / 50, 0, 1);
  }
  if (frame % 45 === 0 || (state.started && Math.abs(openAir() - heardAir) > 0.03)) ambient();
  if (state.started && !state.paused) {
    const b = insideBuilding();
    state.ears.update(Math.min(dt, 0.1), {
      deep: state.deep,
      tunnel: state.dug,
      vault: state.basement.inside(),
      vehicle: (!!state.vehicle && state.vehicle.type !== 'tank') || state.flight.on,
      area: b ? b.w * b.d : 0,
      big:
        (b &&
          ['museum', 'cinema', 'theatre', 'warehouse', 'factory', 'aquarium', 'gym', 'supermarket'].includes(b.use)) ||
        b?.civic ||
        b?.embassy,
      high: player.y,
      green: state.currentChunk?.park || state.upHill > 0.6,
    });
  }
  const lx = Math.round(player.x / 16) * 16,
    lz = Math.round(player.z / 16) * 16,
    ly = Math.round(Math.max(0, heightAt(player.x, player.z)) / 12) * 12,
    lk = lx + ',' + lz + ',' + ly;
  if (lk !== state.lastLight) {
    state.lastLight = lk;
    sun.target.position.set(lx, ly, lz);
    sun.position.copy(atmosphere.mat.uniforms.sunDir.value).multiplyScalar(130).add(sun.target.position);
    sun.target.updateMatrixWorld();
    renderer.shadowMap.needsUpdate = true;
  }
  // Moving things cast real shadows on High; elsewhere they use soft contact shadows.
  if (state.quality === 'high' && frame % 2 === 0) renderer.shadowMap.needsUpdate = true;
  state.outside.enter();
  if (state.paused && state.outside.glass && state.outside.in) state.life.still(real);
  atmosphere.sky.position.copy(camera.position);
  state.shield.update(
    state.paused ? 0 : real,
    camera.position,
    U.night.value,
    state.deep < 0.5 && state.indoors < 0.5 && !state.flight.high,
  );
  grass.update(
    chunks,
    camera.position.x,
    camera.position.z,
    camera.rotation.y,
    state.quality === 'low' || state.deep > 0.5 ? 0 : state.quality === 'high' ? 1 : state.spare ? 0.4 : 0,
  );
  gate.enter(scene, camera);
  if (state.quality !== 'low' && (state.spare > 1 || !probe.env || state.quality === 'high'))
    probe.update(
      dt,
      camera.position,
      [grass.mesh, state.air.group, state.pigeons.mesh, ...camera.children, state.vehicle?.model].filter(Boolean),
    );
  state.flight.air(state.paused ? 0 : real, atmosphere.mat);
  state.giant.air(atmosphere.mat);
  skylineUpdate();
  if (state.flight.on) state.flight.draw();
  U.time.value = (now / 1000) % 3600;
  U.hour.value = state.hour;
  mats.water.normalMap.offset.set((now / 9000) % 1, (now / 13000) % 1);
  drawRain(state.paused ? 0 : real);
  state.pocket.clips.shoot((yes) => state.life.shown(yes));
  lie.k = THREE.MathUtils.clamp(
    lie.k +
      (state.fold.on || state.flight.high ? -1 : 1) * (state.flight.high ? 1 : real / (state.weapons.calm ? 0.01 : 4)),
    0,
    1,
  );
  if (lie.k > 0 && lie.k < 1) renderer.shadowMap.needsUpdate = true;
  state.fold.apply();
  post.render(scene, camera, exposure, now / 1000, {
    haze: hazy(),
    air: scene.fog.color,
    wet: state.fold.on ? 0 : state.wetness,
    rain: state.raining,
    water:
      (state.spare > 0 || state.quality === 'high') &&
      !state.fold.on &&
      state.deep < 0.5 &&
      state.indoors < 0.5 &&
      (state.upHill > 0 || !!state.valley.near()),
    sun: atmosphere.mat.uniforms.sunDir.value,
    light: atmosphere.mat.uniforms.sunCol.value,
    shafts: state.raining || state.deep > 0.05 || state.fold.on ? 0 : 1 - U.night.value,
    lights: (state.shining = cityLights(real)),
    lit: THREE.MathUtils.smoothstep(U.night.value, 0.12, 0.75) * (1 - state.indoors * 0.7),
    rush: state.flight.on ? (state.flight.burn && !state.weapons.calm ? 0.7 : 0) : state.driving.rush,
  });
  gate.leave();
  state.fold.undo();
  state.outside.leave();
  state.photos.drawn(renderer.domElement);
  state.paper.drawn(renderer.domElement);
  frame++;
}
// Everything the feature modules need from the engine.
Object.assign(E, {
  cart,
  bin,
  layoutAt: (x, z) => layout(coord(x), coord(z)),
  festRoad: (a, l, i) =>
    roadOpen(a, l, i) && !(a === 'x' && (tramLine(l) || freeLine(l))) && !(a === 'z' && freeRow(i) !== null),
  speakers: () => (audio?.state === 'running' && !state.paused ? [audio, recorded.out || audio.destination] : null),
  wetness: () => state.wetness,
  holdsGas: () => (keys.has('KeyW') || keys.has('ArrowUp') || touch.z < -0.2 ? 1 : 0),
  surface: (x, z, y) =>
    y < -1.2
      ? state.subway.inside
        ? 'metal'
        : 'tile'
      : onGrounds(x, z)
        ? onDrive(x - EMBASSY.ix * CELL, z - EMBASSY.iz * CELL).d < 3.2
          ? 'gravel'
          : 'grass'
        : heightAt(x, z) || layout(coord(x), coord(z)).valley
          ? 'grass'
          : 'stone',
  talking: () => $('speech').classList.contains('show') || !!state.cover.question,
  bulletin() {
    const P = state.paper.sheet();
    return {
      hour: state.hour,
      sky: P.sky,
      stories: P.stories.filter((s) => s.text),
      ads: [...state.business.adverts(), ...P.ads.slice().sort(() => Math.random() - 0.5)],
      busy: state.life.cars.length,
      chase:
        state.cover.story && state.cover.cover.exposed
          ? state.vehicle
            ? 'a ' + shade(state.vehicle.color) + ' ' + (CALLED[state.vehicle.type] || 'car')
            : 'somebody on foot'
          : null,
    };
  },
  held: (k) => keys.has(k),
  wetness: () => state.wetness,
  seed: () => state.worldSeed,
  layout,
  groundAt,
  makeCarModel: (...a) => makeCarModel(...a),
  prepare: async (o) => {
    probe.dress(o);
    await prepare(renderer, o, camera, scene, lampPool);
    await upload(renderer, o);
  },
  covered: (v) => inTunnel(v.x, v.y, v.z) > 0.3,
  releaseParked: () => releaseParked(),
  claim: (p, yes) => claim(p, yes),
  planter,
  bench,
  lawns: (ch) => Grass.lawns(ch),
  floorAt: (...a) => floorAt(...a),
  nearness: (x, z) => nearness(x, z),
  jolt(k) {
    if (!state.weapons.calm) state.weapons.shake = Math.max(state.weapons.shake, k);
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
  getVehicle: () => state.vehicle,
  getParked: () => state.parkedVehicle,
  lowQuality: () => state.quality === 'low',
  insideBuilding,
  chunkAt: (x, z) => chunks.get(chunkKey(coord(x), coord(z))),
  blocked: (x, y, z, r) => blocked(x, y, z, r, EYE, false),
  solid: blocked,
  raining: () => state.raining,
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
    if (state.cover.question || ($('speech').classList.contains('show') && $('speechName').textContent !== s.name)) {
      voices.line(s);
      return;
    }
    speak(s, seconds);
  },
});
E.standAt = (at) => {
  Object.assign(player, embassySpawn(CELL), at ? { x: at[0], z: at[1], y: 0.16 } : {});
  state.lastCenter = '';
};
E.pending = () => pendingChunks.length;
state.guide = new Guide();
state.title = E.title = new Title(E, readWiki);
menu.close = () => leaveMenu(false);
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
state.ears = E.ears = new Acoustics(E);
voices.E = E;
E.voices = voices;
state.freeway = E.freeway = new Freeway(E);
E.sites = new Sites(E);
state.bodywork = E.bodywork = new Bodywork(E);
state.physics = E.physics = new Physics(E);
state.rides = E.rides = new Rides(E);
state.transit = E.transit = new Transit(E);
state.fest = E.fest = new Fest(E);
state.hide = E.hide = new Hide(E);
state.jobs = E.jobs = new Jobs(E);
state.labels = E.labels = new Labels(E);
state.firstAid = E.firstAid = new FirstAid(E);
state.climb = E.climb = new Climb(E);
state.vault = E.vault = new Vault(E);
state.nerves = E.nerves = new Nerves(E);
state.bikes = E.bikes = new Bikes(E);
state.driving = E.driving = new Driving(E);
state.estate = new Estate(E);
state.life = new Life(E);
state.valley = E.valley = new Valley(E);
const clock = new Clock(E);
state.address = E.address = new Address(E, state.life);
state.town = E.town = new Town(E);
state.business = E.business = new Business(E);
const abode = (E.flat = new Flat(E));
const vigor = (E.vigor = new Vigor(E));
state.sports = E.sports = new Sports(E);
state.fire = E.fire = new Fire(E, state.storm.shared);
state.paper = E.paper = new Paper(E);
state.favours = E.favours = new Favours(E);
state.pocket = E.phone = new Phone(E);
state.happen = E.scenes = new Scenes(E);
state.garage = E.garage = new Garage(E);
state.radio = E.radio = new Radio(E, recorded, music);
const you = (E.you = state.life.crowd.you = new Human(E));
E.arms = new Arms();
state.outside = E.outside = new Outside(E);
state.wardrobe = E.wardrobe = new Wardrobe(E);
state.caper = E.caper = new Caper(E);
E.toolNow = () => state.tool;
E.isStarted = () => state.started;
E.flying = () => state.fly;
E.photosOn = () => state.photos.on;
E.forecast = state.forecast;
E.showPaper = (on) => newspaper(on);
E.showNotes = () => journal(true);
E.drawMap = bigMap;
E.lock = () => {
  if (state.started && !state.paused) start();
};
E.street = street;
state.winter = E.snow = new Winter(E, state.savedGround);
snowKinds(mats);
state.bareLeaves = new Set([mats.leaf]);
state.forecast.cold = () => state.winter.cold;
state.fire.calm = state.winter.calm = state.nerves.calm = location.hash === '#dev';
if (state.winter.calm) state.winter.day = 1;
E.segmentsOf = segmentsOf;
state.neon = E.neon = new Neon(scene, E);
state.pigeons = E.pigeons = new Pigeons(scene, E);
state.photos = E.photos = new Photos({
  camera,
  vector: new THREE.Vector3(),
  people: () => state.life.people,
  clear: clearLine,
  describe: (p) => state.life.describe(p),
  sound,
  when: () => clockText(),
  taken: (who) => state.favours.seen(who),
  recorded: (l) => {
    for (const k of l) state.cover.noted(k);
  },
});
state.cover = new Infiltration({
  banner: (...a) => state.hud?.banner(...a),
  reported: (k, x, z, eyes) => E.detective?.deed(k, x, z, eyes),
  wanted: (eyes) => E.detective?.offence(eyes),
  found: () => E.detective?.found(),
  casePage: (el) => E.detective.page(el),
  blind: (p) => E.caper?.blind(p),
  town: state.town,
  favour: () => state.favours.note(),
  news: (k, o) => state.paper.log(k, o),
  phase: () => state.war?.phase || 'quiet',
  accuse: (p) => E.reign.accuse(p),
  front: () => {
    if (!state.war || state.war.phase === 'quiet') return null;
    if (state.war.phase === 'war') {
      const n = state.war.taken.length;
      return {
        value: 100,
        level: 4,
        label: 'You are at war',
        why: state.war.reserve + ' in reserve',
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
      title: state.battle.threat ? 'They want General Vorn' : E.reign.rising ? 'A rising' : 'Govern the city',
      goal: state.battle.threat
        ? 'Defend the Guest House'
        : E.reign.rising
          ? 'Stop the resistance · ' + E.reign.rising.L.length + ' left'
          : E.reign.wait > 0
            ? 'Keep the peace. The next decree is being typed'
            : 'A decree waits on the mayor’s desk',
      bar: 1 - R.unrest / 100,
    };
  },
  photos: (J) => state.photos.pages(J),
  player,
  home: plaza,
  hall: { x: HALL.ix * CELL, z: HALL.iz * CELL, near: () => !!chunks.get(HALL.key)?.detail },
  notify,
  speak,
  hideSpeech,
  sound,
  isOpen: (u) => isOpen(u, state.hour),
  people: () => (state.squad.members.length ? state.life.people.filter((p) => !p.soldier) : state.life.people),
  basement: () => !!state.basement.used,
  prisoners: () =>
    state.capture.army.held
      .filter((q) => state.basement.used || state.capture.army.found.includes(TEAMS[q.team].id))
      .map((q) => q.name),
  homely: () => calm(E.flat?.own) * (E.fest?.easy ?? 1),
  lesson: () => ({
    site: E.sites.list.some(
      (s) => s.stage === 'frame' && s.posts.length && Math.hypot(s.x - player.x, s.z - player.z) < 26,
    ),
    climbed: !!E.sites.at(3),
    snow: !!state.winter?.lies && E.onFoot(),
    snowball: E.toss?.held?.name === 'Snowball',
    fest: !!E.fest?.on && !E.fest.calm && E.fest.dist() < 40,
    festive: !!E.fest?.run || !!E.fest?.flowers,
    cab: !!E.transit && !E.transit.calm && !E.transit.on && !!E.transit.hint()?.startsWith('E · Hail'),
    rode: !!E.transit?.on,
    winded: !!E.vigor?.out,
    wall: state.vault.wall,
    vaulted: state.vault.used,
    tooled: !!state.hud?.wheeled,
    cared: !!E.vigor && (E.vigor.fed || E.vigor.me.stamina > 0.04),
    home: !!E.flat?.home(),
    bought: (E.flat?.own?.items.length || 0) > 4,
    thirsty: !!state.vehicle?.care && state.vehicle.care.fuel < 0.15,
    filled: !!E.upkeep?.filled,
    sketched: !!E.detective?.case.printed,
    unlike: !!E.detective?.case.printed && E.detective.like < 0.5,
    chatting: E.talk.on.some((o) => o.i >= 0 && o.d < 9),
    heard: E.talk.heard > 0,
    fun: !!state.sports.here(),
    played: state.sports.on || state.sports.played,
    sale: !!state.business.here(),
    owner: state.business.firms.length > 0,
    closet: state.wardrobe.near()?.where === 'home',
    looked: state.wardrobe.seen,
    styled: state.wardrobe.seen && state.outside.free,
    behind: state.outside.used,
    cruise: !!state.vehicle && state.vehicle.type !== 'tank' && state.radio.clock - state.radio.since > 12,
    tuned: state.radio.turned,
    moto: !!state.bikes.on?.kind,
    rode: state.bikes.on?.kind && state.bikes.on.v > 12,
    wreck: !!state.vehicle && bill(state.vehicle.harm) > 450,
    shop: state.garage.open || state.garage.cars.length > 0,
    bank: insideBuilding()?.use === 'bank',
    planned: !!state.caper.plan.target || state.caper.done > 0,
    scene: !!state.happen.mark,
    scenes: state.happen.done > 0 || !!state.happen.on?.met,
    phone: state.pocket.opened,
    fire: !!state.fire.near(player.x, player.z, 45),
    hose: !!state.fire.hose,
    stand: !!state.paper.close,
    read: !!state.paper.read,
    favour: !!state.favours.on,
    favours: state.favours.done,
    friends: state.town.bonds.list.size,
    board: !!state.town.board,
    small: !!state.toss.seen || !!state.toss.held,
    threw: !!state.toss.thrown,
    squad: state.squad.up.length > 0,
    wounded: state.capture.wounded.length > 0,
    teams: state.squad.teams.length,
    commanding: state.command.on,
    ship: state.flight.near(),
    flying: state.flight.on,
    giant: state.giant.here && !state.giant.on && !state.giant.log.own,
    aboard: !!state.giant.on,
    // Somewhere the suit could come, once the first missions are done.
    sky: state.cover.s.mission > 2 && !state.titan.refuse(),
    plated: state.titan.used,
    war: state.war.phase === 'war',
    won: state.war.phase === 'won',
    taken: state.war.taken.length,
    attacked: state.battle.on && !!state.battle.threat,
    guarded: Object.keys(state.war.guard).length,
    signed: state.reign.rule.done,
  }),
  protected: () => onGrounds(player.x, player.z, CELL),
  describe: (p) => state.life.describe(p),
  land() {
    state.fly = false;
  },
  cameras: () => state.heist.watching(),
  patrols: () => state.pursuit.watching() + (state.rides.searched ? 1 : 0) + (state.squad.fighting ? 1 : 0),
  truck: () => {
    const c = state.crew.truck;
    return c && state.life.cars.includes(c)
      ? { x: c.x, z: c.z, in: state.rides.on?.c === c, speed: Math.abs(c.v) }
      : null;
  },
  money: () => state.heist.wallet,
  pay(n) {
    const ok = state.heist.wallet.spend(n);
    state.heist.saveMoney();
    return ok;
  },
  sight: () =>
    insideBuilding() || state.deep > 0.5
      ? 1
      : sight(
          state.storm.cloud * state.storm.drops,
          state.storm.fury,
          state.storm.fog,
          state.storm.flakes * (1 + 0.8 * state.storm.gale),
        ),
  state: () => ({
    vehicle: state.vehicle,
    riding: !!state.rides.on,
    suit: !!state.titan.on,
    company: state.squad.company,
    guilty: state.heist.guilty,
    building: insideBuilding(),
    private: !!insideBuilding()?.isPrivate?.(player.x, player.z),
    camp: state.base.trespass() || E.sites.trespass(),
    crime: state.base.crime() || E.fest?.crime,
    tool: state.tool !== FISTS && !state.vehicle && !state.bikes.on && !state.hide.on,
    gun: GUNNED.includes(state.tool),
    hiding: !!state.hide.on,
    climbing: !!state.climb.on,
    moving: ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => keys.has(k)) || Math.abs(touch.x) + Math.abs(touch.z) > 0.1,
    running:
      !E.fest?.runs &&
      !state.vehicle &&
      !state.rides.on &&
      !state.bikes.on &&
      (keys.has('ShiftLeft') || keys.has('ShiftRight')) &&
      ['KeyW', 'KeyA', 'KeyS', 'KeyD'].some((k) => keys.has(k)),
  }),
  sees: (p) =>
    !state.rides.hidden(p.x, p.y + 1.5 * p.scale, p.z) &&
    clearLine(p.x, p.y + 1.5 * p.scale, p.z, player.x, player.y + (state.titan.on ? 3 : 1.45), player.z),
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
    state.life.scare(player.x, player.z, 14);
  },
  muster: (p) => state.life.muster(p),
  joiners: (a, b) => state.life.joiners(a, b), // n on foot and some by car. Nobody catches a car on foot, so while the player drives a second car comes instead.
  spawnWardens(n, cars = 0) {
    const near = state.life.callGuards(),
      foot = state.vehicle ? 0 : Math.max(2, n - near.length);
    return [
      ...near,
      ...Array.from({ length: foot }, () => state.life.spawnWarden()).filter(Boolean),
      ...state.pursuit.send(cars + (state.vehicle ? 1 : 0)),
      ...state.elite.alarm(),
    ];
  },
  removeWarden: (p) => state.life.remove(p),
  dismissWarden(p) {
    if (p.state !== 'ride') state.life.dismiss(p);
  },
  caught() {
    wakeUp(
      'They caught you.',
      'The wardens count your fingers, look at each other, and very politely walk you back to your embassy.',
    );
  },
});
state.pursuit = new Pursuit(E);
Object.assign(E, {
  selectTool: (i) => selectTool(i),
  shiftAt: (x, z) => lie.shift(x, z),
  heading: () => player.yaw + lie.turn(player.x, player.z, -Math.sin(player.yaw), -Math.cos(player.yaw)),
  paintMap,
  blips,
  topSpeed: (v) => tuned(HANDLING[v.type] || HANDLING.sedan, v.tune).top,
  gear: (v) => (v.gearNow = gears(v.speed, E.topSpeed(v), v.gearNow || 1).gear),
  canArm: () =>
    state.started &&
    !state.paused &&
    !state.vehicle &&
    !state.bikes.on &&
    !state.flight.on &&
    !state.giant.on &&
    !state.titan.on &&
    !state.photos.on &&
    !state.command.on &&
    !state.hide.on &&
    !state.climb.on &&
    !state.toss.held &&
    !state.sports.foot &&
    !state.pocket.on &&
    !E.vigor.busy &&
    !state.cover.question,
});
Object.assign(E, {
  rideHeight,
  climbs,
  slope: lie.slope,
  indoors: () => !!insideBuilding(),
  holding: () => keys.has('Fire') || keys.has('KeyF'),
  isOpen: (u) => isOpen(u, state.hour),
  leaveCar: () => exitCar(),
  dropParked() {
    if (state.parkedVehicle) {
      dropModel(state.parkedVehicle.model);
      state.parkedVehicle = null;
    }
  },
  placeCar(o) {
    const p = state.parkedVehicle;
    if (p) {
      if (p.own) E.dropParked();
      else releaseParked();
    }
    for (const c of state.life.cars.slice())
      if (c.own && c.own === o.own) state.life.cars.splice(state.life.cars.indexOf(c), 1);
    const v = (state.parkedVehicle = {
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
    state.bodywork.dress(v);
    state.bodywork.seat(v);
    return v;
  },
  driving: state.driving,
  chased: () => state.cover.story && state.cover.cover.exposed,
  onFoot: () =>
    !state.vehicle &&
    !state.bikes.on &&
    !state.fly &&
    !state.rides.on &&
    !state.hide.on &&
    !state.climb.on &&
    !state.flight.on &&
    !state.giant.on &&
    !state.titan.on,
  running: () =>
    (keys.has('ShiftLeft') || keys.has('ShiftRight')) && E.onFoot() && !E.vigor.busy && (player.pace || 0) > 3,
  passTime,
  wake,
  loseThem() {
    state.cover.endChase();
    state.cover.cover.caught();
  },
  deepOrHigh: () => state.deep > 0.3 || player.y < -1 || !!state.flight.on || !!state.giant.on || !!state.fold.on,
  court: () => ({ x: COURT_X, z: COURT_Z, y: heightAt(COURT_X, COURT_Z), yaw: Math.PI / 2 }),
  pauseFor(on, id) {
    if (on) {
      state.paused = true;
      keys.clear();
      outline.visible = false;
      $('targetHint').classList.remove('show');
      document.exitPointerLock?.();
      $(id).focus();
    } else start();
  },
  takeBus(x, z, yaw, type = 'bus', carColor = 0x2f6db5) {
    const c = { type, x, y: 0, z, yaw, v: 0, empty: { carColor } };
    state.life.cars.push(c);
    enterCar(c);
    return state.vehicle;
  },
  aim,
  life: state.life,
  cover: state.cover,
  pursuit: state.pursuit,
  die,
  pace: () => player.pace || 0,
  knock(x, z) {
    player.kx = x;
    player.kz = z;
    player.vy = 3.2;
    player.grounded = false;
  },
});
state.weapons = new Weapons(E, state.savedCharges);
state.weapons.render();
E.weapons = state.weapons;
E.bodyBox = (p) => bodyBox(p, state.life.seated(p));
state.toss = E.toss = new Toss(E);
state.heist = E.heist = new Heist(E, state.savedVaults);
state.heist.render();
state.store = new Store(E);
state.subway = E.subway = new Subway(E);
let warSave = null;
try {
  warSave = JSON.parse(localStorage.getItem('human-imposter-war-v1') || 'null');
} catch {}
state.war = E.war = new Campaign(warSave);
enlist();
E.saveWar = () => {
  try {
    const o = state.war.pack();
    /* the squads are not saved: troopers in the field wait in the reserve after loading */ if (o.phase === 'war')
      o.reserve +=
        state.squad.members.filter((p) => !p.leader).length + state.battle.absent.filter((q) => !q.leader).length;
    localStorage.setItem('human-imposter-war-v1', JSON.stringify(o));
  } catch {}
};
E.car = car;
state.base = E.base = new Base(E);
state.shield = E.shield = new Shield(E);
state.squad = E.squad = new Squad(E);
state.capture = E.capture = new Capture(E);
state.basement = E.basement = new Basement(E);
state.elite = E.elite = new Elite(E);
state.turrets = E.turrets = new Turrets(E);
state.battle = E.battle = new War(E);
state.reign = E.reign = new Reign(E);
Object.defineProperty(E, 'atWar', { get: () => state.war.phase === 'war' || state.reign.riot });
Object.assign(E, {
  wakeUp,
  home,
  showReign,
  busy: () => state.paused || !$('caught').classList.contains('hidden'),
  leave() {
    state.command.open(false);
    state.flight.drop(false);
    state.climb.drop();
    state.vault.drop();
    if (state.vehicle) exitCar();
    state.rides.drop();
    state.hide.leave();
    state.bikes.drop();
    state.titan.drop();
    restockCars();
  },
  goTo(x, z, yaw) {
    state.fold.drop();
    state.flight.drop();
    state.giant.drop();
    state.titan.drop();
    Object.assign(player, { x, z, y: 0.16, yaw, pitch: 0, vy: 0, kx: 0, kz: 0, grounded: true });
    state.fly = false;
    state.lastCenter = '';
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
    state.paused = true;
    keys.clear();
    document.exitPointerLock?.();
    $('victory').classList.remove('hidden');
    $('victoryGo').focus();
    sound('applause');
  },
});
state.leaders = E.leaders = new Leaders(E);
state.command = E.command = new Command(
  Object.assign(E, {
    showWar,
    height: heightAt,
    calm: () => !!state.weapons.calm,
    roofed: (x, z) =>
      !!chunks
        .get(chunkKey(coord(x), coord(z)))
        ?.buildings.some((b) => Math.abs(b.x - x) < b.w / 2 + 0.3 && Math.abs(b.z - z) < b.d / 2 + 0.3),
    release() {
      keys.clear();
      state.drag = null;
      outline.visible = false;
      document.exitPointerLock?.();
    },
    grab() {
      if (!state.paused && matchMedia('(pointer:fine)').matches)
        try {
          renderer.domElement.requestPointerLock?.()?.catch?.(() => {});
        } catch {}
    },
  }),
);
E.armed = () => GUNNED.includes(state.tool);
state.crew = E.crew = new Crew(E);
state.relief = E.relief = new Relief(E);
if (state.oldStores || state.oldTanks) clearStores();
// A search target saved before the embassy existed may point at the building it replaced.
if (
  state.cover.s.target &&
  !layout(state.cover.s.target.ix, state.cover.s.target.iz).bs.some(
    (b) => b.i === state.cover.s.target.i && b.use === state.cover.s.target.use,
  )
)
  state.cover.s.target = null;
// Build the near world before the first frame. Outer blocks continue streaming in the background.
try {
  if (location.hash !== '#dev') turnCity(cityDay(state.town.day, state.hour));
  state.lastCenter = chunkKey(coord(player.x), coord(player.z));
  state.currentChunk = layout(coord(player.x), coord(player.z));
  if (!state.currentChunk.estate) visited.add(state.lastCenter);
  desiredChunks(coord(player.x), coord(player.z), true);
  roomsUpdate(0, true);
  if (location.hash === '#dev') state.forecast.turn('dry');
  setWeather(state.forecast.kind);
  state.storm.settle(state.forecast.kind);
  damageCount();
  updateCamera(0.016);
  mapUpdate();
  // Shaders are made while the loading screen is up; otherwise the picture freezes at each first look at something, and at dusk. A machine that cannot do it starts without.
  $('loadingText').textContent = 'Practising your walk…';
  await new Promise((r) => setTimeout(r, 30));
  try {
    const all = samples(mats, geo.box);
    probe.blank();
    probe.dress();
    probe.dress(all);
    await prepare(renderer, scene, camera, scene, lampPool);
    await prepare(renderer, all, camera, scene, lampPool);
    await upload(renderer, all);
    for (const q of all.children) q.dispose();
  } catch (e) {
    console.warn('Shaders are made on first use.', e);
  }
  $('loading').classList.add('hidden');
  requestAnimationFrame(animate);
  state.title.show(state.cover.s);
  state.title.focus();
  if (location.hash !== '#dev') settle();
  if (/^#wiki\b/.test(location.hash)) readWiki(location.hash.slice(6).replace(/^shelf/, ''));
} catch (e) {
  console.error(e);
  $('loading').classList.add('hidden');
  $('error').classList.remove('hidden');
  $('error').textContent = 'The city could not be generated. Try reloading the page.';
}
state.flight = E.flight = new Flight(
  Object.assign(E, {
    keys,
    touch,
    audio: () => audio || recorded.ctx,
    roofOf: (b) => (b.base ?? 0.2) + GF + FH * ((b.n || 2) - 1) + 1.4,
    resetSky() {
      setTime();
      state.lastCenter = '';
    },
    photos: state.photos,
  }),
);
state.fold = E.fold = new Fold(
  Object.assign(E, {
    EYE,
    hour: () => state.hour,
    pending: () => pendingChunks.length,
    restream() {
      state.lastCenter = '';
    },
    thumbs: () => matchMedia('(pointer:coarse)').matches,
    sky(a) {
      atmosphere.sky.rotation.z = a;
      state.shield.dome.rotation.z = a;
    },
  }),
);
state.skyline = new Skyline({
  CELL,
  GF,
  FH,
  mats,
  scene,
  chunks,
  groundAt,
  layoutAt: E.layoutAt,
  pending: () => pendingChunks.length,
  seed: () => state.worldSeed,
  roofColor,
  roof: geo.prism,
});
state.giant = E.giant = new Giant(Object.assign(E, { low: () => state.quality === 'low' }));
state.titan = E.titan = new Titan(E);
state.hud = E.hud = new Hud(E);
window.imposter = {
  get seed() {
    return state.worldSeed;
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
    return state.storedDamage;
  },
  get pending() {
    return pendingChunks.length;
  },
  get people() {
    return state.life.people.length;
  },
  get traffic() {
    return state.life.cars.length;
  },
  get time() {
    return clockText();
  },
};
document.body.classList.toggle('story', state.cover.story);
state.cover.render();
devHooks();
