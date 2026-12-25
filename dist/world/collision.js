// What is solid: walls, floors and ceilings around a place, room for a car, lines of sight.
import * as THREE from '../vendor/three/three.module.min.js';
import { gapAt } from '../buildings/glass.js';
import { VEHICLES } from '../vehicles/models.js';
import { contact } from '../vehicles/physics.js';
import { fromCar } from '../people/nav.js';
import { groundAt, seeThrough, walled } from './ground.js';
import { E, EYE, chunkKey, chunks, coord, player } from '../core/basics.js';
import { doorShut } from '../buildings/doors.js';
import { state } from '../core/state.js';

export function insideBuilding() {
  return state.flight?.on || E.giant?.on || player.y < -1 || state.basement?.inside()
    ? undefined
    : chunks
        .get(chunkKey(coord(player.x), coord(player.z)))
        ?.buildings.find((b) => Math.abs(b.x - player.x) < b.w / 2 && Math.abs(b.z - player.z) < b.d / 2);
}
export function localChunks(x = player.x, z = player.z, r = 1) {
  let a = [],
    cx = coord(x),
    cz = coord(z);
  for (let ix = cx - r; ix <= cx + r; ix++)
    for (let iz = cz - r; iz <= cz + r; iz++) {
      let ch = chunks.get(chunkKey(ix, iz));
      if (ch?.detail) a.push(ch);
    }
  if (state.subway) a.push(...state.subway.near(x, z));
  if (state.basement) a.push(...state.basement.near(x, z));
  if (E.fest) a.push(...E.fest.near(x, z));
  return a;
}
export function overlap(c, x, y, z, r = 0.33, h = EYE) {
  return (
    x + r > c.minX && x - r < c.maxX && z + r > c.minZ && z - r < c.maxZ && y + h > c.minY + 0.02 && y + 0.09 < c.maxY
  );
}
export function activePart(p) {
  return !p || (p.alive && !p.occupied);
}
// Residents open doors for themselves, so their own checks pass doors=false.
const STEP = 0.29;
export function blocked(x, y, z, r = 0.32, h = EYE, doors = true) {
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
export function wedged(c, x = c.x, z = c.z, yaw = c.yaw, y = c.y || 0) {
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
export function fits(c, x, z, yaw = c.yaw, y = c.y || 0) {
  const n = wedged(c, x, z, yaw, y);
  if (!n || n.deep < 0.02) return true;
  const o = wedged(c);
  return !!o && n.deep <= o.deep + 1e-4;
}
// Out of whatever it is stuck in, by the shortest way.
export function unstick(c) {
  for (let i = 0; i < 4; i++) {
    const w = wedged(c);
    if (!w || w.deep < 0.01 || (!w.nx && !w.nz) || w.deep > 1.2) return;
    c.x += w.nx * (w.deep + 0.005);
    c.z += w.nz * (w.deep + 0.005);
  }
}
export function floorAt(x, z, y, old) {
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
export function ceiling(x, z, y, newY) {
  for (const ch of localChunks(x, z, 1))
    for (const f of ch.floors) {
      if (!activePart(f.p)) continue;
      if (x > f.minX && x < f.maxX && z > f.minZ && z < f.maxZ && y + EYE <= f.minY + 0.03 && newY + EYE > f.minY)
        return f.minY - EYE - 0.03;
    }
  return null;
}
export const rayDir = new THREE.Vector3();
export const rayOrigin = new THREE.Vector3();
export function rayAABB(b, o, d, limit) {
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
// Straight line of sight between two points. Colliders and shut wooden doors stop it; panes of glass have none of their own.
const sightO = new THREE.Vector3();
const sightD = new THREE.Vector3();
export function clearLine(ax, ay, az, bx, by, bz) {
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
