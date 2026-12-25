// Rooms are furnished only while the player is near.
import * as THREE from '../vendor/three/three.module.min.js';
import { furnish } from './purposes.js';
import { E, player } from '../core/basics.js';
import { buildMeshes } from '../world/parts.js';
import { FH, GF, clearFloor } from './facade.js';
import { state } from '../core/state.js';
import { localChunks } from '../world/collision.js';

// Rooms are built only when the player is close. IDs are namespaced per floor, so damage survives rebuilding.
export function furnishFloor(ch, b, f) {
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
  state.life.populate(room);
}
export function roomsUpdate(dt, all = false) {
  state.roomClock -= dt;
  if (state.roomClock > 0 && !all) return;
  state.roomClock = 0.12;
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
