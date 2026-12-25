// Which lamps, headlights and signs shine tonight, and the city beyond the loaded blocks.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from './gfx.js';
import { MAX, carLights, choose, light } from './nightlights.js';
import { FAR as FARTHEST, VIEW } from '../world/skyline.js';
import { lamps } from '../vehicles/dents.js';
import { VEHICLES } from '../vehicles/models.js';
import { inTunnel } from '../world/ground.js';
import { camera, lampPool } from '../core/stage.js';
import { chunks, coord, keys, player } from '../core/basics.js';
import { state } from '../core/state.js';
import { atmosphere } from '../core/materials.js';
import { insideBuilding, localChunks } from '../world/collision.js';

let lampClock = 0;
export function lampsUpdate(dt) {
  if ((lampClock -= dt) > 0) return;
  lampClock = 0.2;
  const n = U.night.value,
    inside = insideBuilding(),
    near = [];
  for (const ch of localChunks())
    for (const l of ch.lights) {
      if ((l.p && !l.p.alive) || (state.fold?.on && coord(l.x) !== coord(player.x))) continue;
      const d = Math.hypot(l.x - player.x, (l.y - player.y - 2.5) * 2.2, l.z - player.z);
      if (
        d > 30 ||
        (l.deep
          ? l.hill
            ? state.deep < 0.05
            : player.y > -2
          : l.b
            ? (l.b.i !== inside?.i && d > 16) || l.y - player.y > 4.4 || l.y < player.y
            : n < 0.2)
      )
        continue;
      near.push([d + (l.b && inside ? 0 : 4), l]);
    }
  near.sort((a, b) => a[0] - b[0]);
  const lit = n > 0.2 || !!inside || state.deep > 0.05 || inTunnel(player.x, player.y, player.z) > 0;
  lampPool.forEach((p, i) => {
    const l = near[i]?.[1];
    if (l) {
      p.position.set(l.x, l.y, l.z);
      p.color.setHex(l.color || 0xffd9a4);
      p.intensity = l.deep ? 26 : l.b ? 5 + n * 7 : (state.quality === 'low' ? 30 : 10) * n;
      p.distance = l.deep ? 20 : l.b ? 11 : 17;
    } else p.intensity = 0;
    p.visible = lit;
  });
}
// Everything that shines outdoors after dark, for the picture: see nightlights.js. Lamps and signs stand still, so they are only looked up now and then.
let still = [];
let stillClock = 0;
const eyeAt = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };
const ahead3 = new THREE.Vector3();
export function cityLights(dt) {
  if (state.quality === 'low' || U.night.value < 0.12 || state.deep > 0.05 || state.fold.on || state.flight.high)
    return [];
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
    for (const l of state.neon.lights) still.push(l);
  }
  const all = still.slice(),
    blink = Math.floor(state.life.t * 5) % 2;
  for (const c of state.life.cars)
    if (!c.empty && !c.wreck)
      carLights(c, c.L, all, { lamps: lamps(c.harm), brake: !!c.brake, siren: !!c.siren, blink });
  if (state.vehicle)
    carLights(state.vehicle, VEHICLES[state.vehicle.type].L, all, {
      lamps: lamps(state.vehicle.harm),
      brake: keys.has('KeyS') || keys.has('Space'),
    });
  if (state.bikes.on?.kind) {
    const b = state.bikes.on;
    carLights({ x: player.x, y: player.y, z: player.z, yaw: b.yaw }, 2.1, all, {
      lamps: { front: 1.3, rear: 1 },
      brake: b.braking,
    });
  }
  for (const p of state.bikes.riders)
    if (p.bike?.kind)
      carLights({ x: p.x, y: p.y, z: p.z, yaw: p.bike.yaw }, 2.1, all, { lamps: { front: 1, rear: 0.8 } });
  state.transit.lights(all, light);
  state.winter.lights(all, light);
  for (const s of state.life.shining) all.push(s);
  for (const s of state.fire.lights) all.push(s);
  camera.getWorldDirection(ahead3);
  Object.assign(eyeAt, camera.position, { dx: ahead3.x, dy: ahead3.y, dz: ahead3.z });
  return choose(all, eyeAt, state.quality === 'high' ? MAX : state.spare ? 56 : 24);
}
// A sign shines in its own colour, but brighter: a dark green board still throws green light.
const glowing = new Map();
const signGlow = (bg) => {
  let v = glowing.get(bg);
  if (v === undefined) {
    const c = new THREE.Color(bg || '#ffd9a4'),
      h = c.getHSL({});
    c.setHSL(h.h, Math.min(1, h.s * 1.6 + 0.1), 0.62);
    glowing.set(bg, (v = c.getHex()));
  }
  return v;
};
export function skylineUpdate() {
  const u = atmosphere.mat.uniforms,
    on = !state.fold.on && !state.flight.high && state.deep < 0.5;
  u.city.value = on ? 1 - Math.max(state.deep, state.dug * 0.5) : 0;
  u.eye.value = Math.min(0.11, Math.max(0, camera.position.y - 6) / 620);
  state.skyline?.show(on, player.x, player.z, state.giant.far && state.giant.on ? FARTHEST : VIEW);
}
