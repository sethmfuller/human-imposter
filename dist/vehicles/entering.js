// Finding a car, getting in, getting out, and what becomes of the one left behind.
import * as THREE from '../vendor/three/three.module.min.js';
import { coat, lookInside } from './coach.js';
import { dented, none } from './dents.js';
import { finery, looks } from './tuning.js';
import { VEHICLES } from './models.js';
import { fromCar } from '../people/nav.js';
import { BLOCK as EMBASSY } from '../buildings/embassy.js';
import { groundAt } from '../world/ground.js';
import { rig } from './drive.js';
import { $, chunks, claimed, notify, player } from '../core/basics.js';
import { scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { save } from '../core/save.js';
import { CARMATS, geo, mats } from '../core/materials.js';
import { visibility } from '../world/parts.js';
import { motor, sound } from '../audio/cues.js';
import { blocked, clearLine, localChunks } from '../world/collision.js';

export function findCar() {
  let hit = null,
    d = 3.6;
  if (state.parkedVehicle && !state.vehicle && Math.abs(player.y - state.parkedVehicle.y) < 1.3) {
    let a = Math.hypot(state.parkedVehicle.x - player.x, state.parkedVehicle.z - player.z);
    if (a < d) {
      d = a;
      hit = state.parkedVehicle;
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
  for (const c of state.life.cars)
    if (c.empty && !c.wreck && Math.abs(player.y - c.y) < 1.3) {
      const a = Math.hypot(c.x - player.x, c.z - player.z);
      if (a < d) {
        d = a;
        hit = c;
      }
    }
  return hit;
}
export function makeCarModel(type, color) {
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
export const dropModel = (m) => {
  scene.remove(m);
  m.traverse((o) => {
    if (o.isMesh && o.material !== mats.lightpool) o.material.dispose();
  });
};
// The car the player left standing, as one of the empty cars in the street, so that somebody can ride in the back of it.
export const COURT_X = -4.5;
export const COURT_Z = 347;
export function releaseParked() {
  const v = state.parkedVehicle;
  if (!v) return null;
  const c = state.physics.idle(v.type, v.color, v, { carColor: v.color });
  c.harm = v.harm;
  c.tune = v.tune;
  c.own = v.own;
  c.care = v.care;
  dropModel(v.model);
  state.parkedVehicle = null;
  state.life.cars.push(c);
  return c;
}
// Where a car's wheels are: on the road, or on the ground of the embassy's hill.
export const rideHeight = (x, z, y = 1) => groundAt(x, z, y) + 0.01;
// A parked car that is no longer where it was parked: driven away, or knocked away.
export function claim(p, yes) {
  p.occupied = yes;
  if (yes) claimed.add(p.id);
  else claimed.delete(p.id);
  visibility(p);
  state.life.dirty(p.ch);
}
export function enterCar(p) {
  sound('carClose');
  if (p === state.parkedVehicle) {
    state.vehicle = p;
    state.parkedVehicle = null;
  } else {
    const c = p.empty;
    if (c) {
      state.life.cars.splice(state.life.cars.indexOf(p), 1);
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
    state.vehicle = {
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
    state.bodywork.dress(state.vehicle);
    state.garage.dress(state.vehicle);
    if (state.parkedVehicle) {
      dropModel(state.parkedVehicle.model);
      state.parkedVehicle = null;
    }
    save();
  }
  state.driving.enter(state.vehicle);
  state.bodywork.seat(state.vehicle);
  state.fly = false;
  player.x = state.vehicle.x;
  player.z = state.vehicle.z;
  player.y = state.vehicle.y;
  player.yaw = state.vehicle.yaw;
  player.vy = 0;
  $('vehicleHelp').textContent =
    state.vehicle.type === 'tank' ? 'E exit · F fire' : 'E exit · Space drift · F horn · R radio';
  $('vehicleHud').classList.remove('hidden');
  $('hotbar').classList.add('hidden');
  document.body.classList.add('driving');
  state.hud.touch('help');
}
export function exitCar() {
  if (!state.vehicle) return;
  state.garage.keep();
  state.physics.free(state.vehicle);
  sound('carOpen');
  const v = state.vehicle;
  const { L, W } = VEHICLES[v.type],
    free = ([x, z]) =>
      !blocked(x, v.y, z) && clearLine(v.x, v.y + 1.1, v.z, x, v.y + 1.1, z) && !state.life.hit(x, z, 0.3, v.y),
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
  state.bodywork.seat(v);
  state.parkedVehicle = v;
  motor?.set(null);
  state.vehicle = null;
  $('vehicleHud').classList.add('hidden');
  $('hotbar').classList.remove('hidden');
  document.body.classList.remove('driving');
  notify('Exited vehicle');
}
// Cars the player took from the forecourt are replaced while they are away, unless something stands in that place.
export function restockCars() {
  const ch = chunks.get(EMBASSY.key);
  for (const id of [...claimed])
    if (id.startsWith(EMBASSY.key + ':')) {
      const p = ch?.cars.find((c) => c.id === id);
      if (p && state.parkedVehicle && Math.hypot(state.parkedVehicle.x - p.x, state.parkedVehicle.z - p.z) < 5)
        continue;
      claimed.delete(id);
      if (p) {
        p.occupied = false;
        visibility(p);
      }
    }
}
