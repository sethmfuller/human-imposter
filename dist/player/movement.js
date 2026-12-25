// Walking, driving, and where the camera is.
import * as THREE from '../vendor/three/three.module.min.js';
import { engine } from '../vehicles/dents.js';
import { tuned } from '../vehicles/tuning.js';
import { thud } from './climb.js';
import { limp } from '../vehicles/bodywork.js';
import { lie } from '../world/lie.js';
import { heightAt, onGrounds } from '../world/estate.js';
import { WATER, groundAt, inShaft, inTunnel, layered, valleyRow } from '../world/ground.js';
import { HANDLING, across, drive, scrape } from '../vehicles/drive.js';
import { EARLY, Eyes, LATE, Leap, glide } from './stride.js';
import { ahead, cadence, gait, landing } from '../people/gait.js';
import { $, E, EYE, coord, keys, player, touch } from '../core/basics.js';
import { camera } from '../core/stage.js';
import { state } from '../core/state.js';
import { sound } from '../audio/cues.js';
import { SCOPE } from './weapons.js';
import { blocked, ceiling, clearLine, fits, floorAt, wedged } from '../world/collision.js';
import { rideHeight } from '../vehicles/entering.js';

// Metres per second of somebody who has time (key U).
export const STROLL = 1.7;
export function look(dx, dy, s = 0.0021) {
  if (state.hud.wheel) {
    state.hud.steer(dx, dy);
    return;
  }
  if (state.vehicle) {
    state.driving.look(dx, dy, s);
    return;
  }
  if (state.weapons.scoped) s /= SCOPE * 0.7;
  player.yaw -= dx * s;
  player.pitch = THREE.MathUtils.clamp(player.pitch - dy * s, -1.35, 1.35);
}
// Streets bend, but only in the picture. Whoever goes straight on there has to turn a little here, and steer along with the street.
export const climbs = (x, z, dx, dz) =>
  player.y < -1 || player.y > 2 || lie.k <= 0 ? 0 : lie.slope.grade(x, z, dx, dz);
export function stride(dt) {
  const x = player.x,
    z = player.z;
  move(dt);
  if (
    !state.started ||
    state.paused ||
    lie.k <= 0 ||
    state.rides.on ||
    state.fold.on ||
    (player.x === x && player.z === z) ||
    Math.hypot(player.x - x, player.z - z) > 4
  )
    return;
  const y = player.yaw,
    s = -Math.sin(y),
    c = -Math.cos(y),
    a = lie.turn(x, z, s, c) - lie.turn(player.x, player.z, s, c);
  if (!a) return;
  const v = state.vehicle;
  if (v) {
    if (v.wreck || !fits(v, v.x, v.z, v.yaw + a)) return;
    v.yaw += a;
    state.bodywork.seat(v);
  } else if (state.bikes.on) state.bikes.on.yaw += a;
  player.yaw = y + a;
}
function move(dt) {
  if (!state.started || state.paused) return;
  const forward = state.command.on ? 0 : (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0) - touch.z,
    strafe = state.command.on ? 0 : (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x;
  if (state.flight.on) {
    state.flight.move(dt, forward, strafe);
    return;
  }
  if (state.giant.on) {
    state.giant.move(dt, forward, strafe);
    return;
  }
  if (state.titan.on) {
    state.titan.move(dt, forward, strafe);
    return;
  }
  if (state.vehicle) {
    const v = state.vehicle,
      arrow = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0),
      fit = (n) => THREE.MathUtils.clamp(n, -1, 1),
      throttle = fit(forward + arrow('ArrowUp', 'ArrowDown')),
      wheel = fit(strafe + arrow('ArrowRight', 'ArrowLeft')),
      hand = keys.has('Space'),
      H = tuned(HANDLING[v.type], v.tune);
    // After a hard crash the physics engine moves the car until it runs straight again.
    if (v.wreck) {
      v.slip = v.spin = v.side = 0;
      state.physics.push(v, throttle);
      state.bodywork.seat(v);
      state.driving.update(v, dt, 0, hand, state.weapons.calm);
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
          wet: inTunnel(v.x, v.y, v.z) ? 0 : Math.max(state.wetness, state.winter.slick(v.x, v.z)),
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
    const met = state.physics.impact(v, nx, nz);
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
        state.bodywork.dent(
          v,
          v.x + (met === 'x' ? Math.sign(mx) * 2 : -Math.sin(v.yaw) * Math.sign(v.speed) * 1.2),
          v.z + (met === 'z' ? Math.sign(mz) * 2 : -Math.cos(v.yaw) * Math.sign(v.speed) * 1.2),
          into + 3.5,
        );
      v.crash = Math.max(v.crash || 0, 0.6);
      along(met);
    }
    const bump = state.physics.touching(v, nx, nz);
    if (bump && Math.abs(v.speed) > 1.5) bump.v *= 0.4;
    // One collision counts once, however long the cars stay in touch.
    v.crash = Math.max(0, (v.crash || 0) - dt);
    if (bump && Math.abs(v.speed) > 6) {
      if (!v.crash) state.cover.event('crash', v.x, v.z);
      v.crash = 1.5;
    }
    // Another car stops the player, but never holds them: they can always move away from it, and push a police car aside.
    const away = bump && state.physics.parting(v, nx, nz, bump),
      pushed = bump && !away && state.pursuit.shove(bump, nx - v.x, nz - v.z);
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
      state.totalDriven += Math.hypot(nx - v.x, nz - v.z);
      v.x = nx;
      v.z = nz;
      v.y += (ny - v.y) * Math.min(1, 0.12 + run * 1.5);
    } else if (bump || steep || !state.physics.wall(v)) {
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
    state.driving.update(v, dt, push, hand, state.weapons.calm);
    state.bodywork.seat(v);
    Object.assign(player, { x: v.x, z: v.z, y: v.y, vy: 0, yaw: v.yaw });
    $('speed').textContent = Math.round(Math.abs(v.speed) * 3.6);
    return;
  }
  if (keys.has('ArrowLeft')) player.yaw += dt * 1.65;
  if (keys.has('ArrowRight')) player.yaw -= dt * 1.65;
  if (keys.has('ArrowUp')) player.pitch = Math.min(1.35, player.pitch + dt * 1.2);
  if (keys.has('ArrowDown')) player.pitch = Math.max(-1.35, player.pitch - dt * 1.2);
  if (state.rides.on) {
    state.rides.walk(forward, strafe, dt);
    return;
  }
  if (state.hide.on) return;
  if (E.vigor.busy) {
    E.vigor.moved(!!(forward || strafe || keys.has('Space')));
    return;
  }
  if (state.climb.on) {
    state.climb.move(Math.sign(forward), dt);
    return;
  }
  if (state.vault.on) {
    state.vault.move(dt);
    return;
  }
  let co = Math.cos(player.yaw),
    si = Math.sin(player.yaw),
    len = Math.max(1, Math.hypot(forward, strafe)),
    speed = state.fly
      ? 22
      : state.fold.light && !player.grounded
        ? 14
        : keys.has('ShiftLeft') || keys.has('ShiftRight')
          ? state.cover.story
            ? 8.8
            : 10.8
          : player.slow
            ? STROLL
            : state.cover.story
              ? 4.2
              : 5.9;
  speed *= state.fly ? 1 : E.vigor.run(E.running(), dt);
  let dx = (((strafe * co - forward * si) * speed) / len) * dt,
    dz = (((-strafe * si - forward * co) * speed) / len) * dt;
  const x0 = player.x,
    z0 = player.z;
  if (!state.fly && !state.bikes.on && dt > 0) {
    player.mx = glide(player.mx || 0, dx / dt, player.grounded, dt);
    player.mz = glide(player.mz || 0, dz / dt, player.grounded, dt);
    dx = player.mx * dt;
    dz = player.mz * dt;
  } else player.mx = player.mz = 0;
  if (state.bikes.on) [dx, dz] = state.bikes.push(dt, forward, strafe, keys.has('ShiftLeft') || keys.has('ShiftRight'));
  if (state.fly) {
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
  // Something in the way that can be got over: by a jump, or in full run without one.
  if ((forward || strafe) && dt > 0 && !state.bikes.on && !state.fold.on && !player.kx && !player.kz) {
    const l = Math.hypot(strafe * co - forward * si, strafe * si + forward * co),
      jump = leap.asked < EARLY && (player.grounded || leap.air <= LATE);
    if (state.vault.tries((strafe * co - forward * si) / l, (-strafe * si - forward * co) / l, jump, dt)) {
      leap.asked = 9;
      state.cover.event('jump');
      return;
    }
  }
  const free = (x, z) =>
    !blocked(x, player.y, z) &&
    !state.titan.bars(x, z) &&
    !(state.life.hit(x, z, 0.3, player.y) && !state.life.hit(player.x, player.z, 0.3, player.y));
  // Wading through the river is slow.
  if (valleyRow(coord(player.z)) && player.y < WATER - 0.25) {
    dx *= 0.5;
    dz *= 0.5;
  }
  // Steep ground is climbed slowly, so nobody runs up a cliff, and nobody is ever stuck below one.
  if (player.grounded) {
    const up = state.subway.L && player.y < 0.2 ? 0 : groundAt(player.x + dx, player.z + dz, player.y) - player.y,
      most = 2.6 * dt;
    if (up > most && up > Math.hypot(dx, dz) * 0.9) {
      dx *= most / up;
      dz *= most / up;
    }
  }
  if (free(player.x + dx, player.z)) player.x += dx;
  else {
    if (Math.abs(player.mx) > 5) state.nerves.brace(Math.abs(player.mx), Math.sign(player.mx), 0);
    player.mx = 0;
  }
  if (free(player.x, player.z + dz)) player.z += dz;
  else {
    if (Math.abs(player.mz) > 5) state.nerves.brace(Math.abs(player.mz), 0, Math.sign(player.mz));
    player.mz = 0;
  }
  if (leap.tick(player.grounded, dt)) {
    if (!state.fold.on) state.cover.event('jump');
    player.vy = 6.3;
    player.grounded = false;
  }
  let old = player.y;
  player.vy =
    state.fold.light && !player.grounded ? state.fold.fall(player.vy, dt, keys.has('Space')) : player.vy - 17.5 * dt;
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
      // The leg that was in front comes down first, and the stride goes on from there.
      player.gait = Math.floor(player.gait) + landing(ahead(player.gait, gait(player.pace).duty));
      stepCount = Math.floor(player.gait * 2);
      sound('step', Math.min(3, 1 - player.vy * 0.14));
      const n = state.cover.story && !state.bikes.on && !state.fold.light ? thud(-player.vy) : 0;
      if (n) state.pursuit.hurt(n, 'fall');
    }
    y = f;
    player.vy = 0;
    player.grounded = true;
  } else player.grounded = false;
  player.y = y;
  if (state.bikes.on) state.bikes.moved(x0, z0, dt);
}
// Strides so far: a foot lands at every half. The body (gait.js), the steps one hears, the eyes and the hands all go by it.
player.gait = 0;
let stepCount = 0;
let rested = true;
export const leap = new Leap();
const eyes = new Eyes();
const narrow = (fov, by) => (2 * Math.atan(Math.tan((fov * Math.PI) / 360) / by) * 180) / Math.PI;
// The view widens with speed.
function widen(want, dt) {
  if (state.photos.on) want = narrow(want, state.photos.zoom);
  if (state.weapons.scoped) want = narrow(want, SCOPE);
  const f = camera.fov + (want - camera.fov) * (1 - Math.exp(-5 * (dt || 0)));
  if (Math.abs(f - camera.fov) > 0.01) {
    camera.fov = f;
    camera.updateProjectionMatrix();
  }
}
const bikeSeen = new THREE.Vector3();
export function updateCamera(dt) {
  if (state.title.camera(dt || 0)) {
    eyes.reset();
    return;
  }
  if (state.command.on) {
    widen(62, dt);
    eyes.reset();
    state.command.camera(dt || 0);
    return;
  }
  if (state.flight?.on) {
    widen(72 + (state.weapons.calm || !state.flight.burn ? 0 : 14), dt);
    eyes.reset();
    state.flight.camera(dt || 0);
    return;
  }
  if (state.giant?.on) {
    widen(state.giant.riding ? 74 : 66, dt);
    eyes.reset();
    state.giant.camera(dt || 0);
    return;
  }
  if (state.titan?.on) {
    widen(70 + (state.weapons.calm ? 0 : Math.max(0, player.pace - 5) * 1.4), dt);
    eyes.reset();
    state.titan.camera(dt || 0);
    return;
  }
  if (state.vehicle) {
    widen(68 + (state.weapons.calm ? 0 : state.driving.rush * 13), dt);
    state.driving.camera(state.vehicle, dt || 0, state.weapons.calm);
    eyes.reset();
    return;
  }
  state.driving.rush = 0;
  if (state.bikes.on) {
    const pace = state.bikes.on.kind ? Math.min(1, Math.abs(state.bikes.on.v) / 40) : 0;
    widen(68 + (state.weapons.calm ? 0 : pace * 16), dt);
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
    state.started &&
    !state.paused &&
    !state.fly &&
    !E.vigor?.busy &&
    !state.giant?.on &&
    !state.rides.on &&
    !state.hide.on &&
    !state.climb.on &&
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
  if (!(walking && player.pace > 0.3)) rested ||= player.grounded;
  else {
    if (rested) player.gait = Math.ceil(player.gait * 2) / 2 + 0.05;
    else {
      const back = player.mx * Math.sin(player.yaw) + player.mz * Math.cos(player.yaw) > player.pace * 0.5;
      player.gait += dt * cadence(player.pace, back) * (back ? -1 : 1);
    }
    if (Math.floor(player.gait * 2) !== stepCount && !rested)
      sound('step', keys.has('ShiftLeft') ? 1.5 : player.slow ? 0.7 : 1);
    stepCount = Math.floor(player.gait * 2);
    rested = false;
  }
  player.phase = player.gait * 4 * Math.PI;
  const bob = Math.sin(player.phase - 2.2) * 0.02 * Math.min(1, player.stride) * (player.slow ? 0.7 : 1);
  const ran = walking && (keys.has('ShiftLeft') || keys.has('ShiftRight')) && player.pace > 5.5,
    side = walking ? (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0) + touch.x : 0;
  let up = 0;
  if (state.rides.on || state.fly) eyes.reset();
  else up = eyes.tick(player.y, player.grounded, side, ran, dt || 0);
  const calm = state.weapons.calm;
  const felt = calm ? null : state.nerves.eyes(player.gait);
  if (felt) up += state.vault.low + (state.hide.on || state.fly ? 0 : felt.up);
  if (calm) up = eyes.lift;
  widen(68 + (calm ? 0 : eyes.wide * 6), dt);
  if (state.transit.camera(camera)) return;
  if (state.hide.on) camera.position.set(...state.hide.eye());
  else
    camera.position.set(player.x, player.y + state.rides.eyes + (E.vigor?.low || 0) + (calm ? 0 : bob) + up, player.z);
  camera.rotation.set(player.pitch, player.yaw, calm ? 0 : eyes.tilt + state.vault.tilt + felt.roll, 'YXZ');
  camera.updateMatrixWorld();
}
