// Doors and shutters, and the hand that opens them.
import { Hands } from '../people/reach.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { renderer } from '../core/stage.js';
import { E, ZERO, dummy, player } from '../core/basics.js';
import { state } from '../core/state.js';
import { aabb, collider, shape } from '../world/parts.js';
import { sound } from '../audio/cues.js';
import { activePart, localChunks, overlap } from '../world/collision.js';

export const hands = new Hands(null);
// The player's own hand goes to a door (or to a place), in both views.
export function reachFor(o, long) {
  if (!E.weapons) return;
  const h = o.leaves ? hands.handle(o, player) : o;
  if (!h || h.d > 2.2) return;
  if (E.outside?.live) {
    const p = E.outside.figure();
    if (!o.leaves && h.y < p.y + 0.2) h.y = p.y + 0.2;
    hands.touch(p, h.x, h.y, h.z, long || 0.9, o.leaves ? () => hands.handle(o, p) : null);
  } else state.weapons.reach(h, long);
}
// Only these entrances have automatic sliding doors. Every other door is opened by hand and is solid while shut.
const AUTOMATIC = ['hospital', 'grocery', 'hotel'];
// Double doors. Their leaves are entries of the 'Doorway' part, so damage and repair hide and restore them like any other piece.
// Hinged doors swing away from whoever opens them.
export function hangDoor(ch, p, b, isX, s, [x, y, z], dw, hh, color, house) {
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
export function hangShutter(ch, p, b, s, [x, y, z], seg, h, color) {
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
export const doorShut = (o) => !o.slide && o.t < (o.shutter ? 0.62 : 0.45) && activePart(o.p);
export function openDoor(o, from, stay = false) {
  if (!o.open && o.t === 0) o.dir = doorSide(o, from.x, from.z)[1] > 0 ? -1 : 1;
  if (!o.open) {
    doorSound(o, true);
    from === player ? reachFor(o) : hands.door(o, from);
  }
  o.open = true;
  o.stay = stay;
  o.hold = stay ? 0 : 2.5;
}
export function closeDoor(o) {
  if (o.open) doorSound(o, false);
  o.open = o.stay = false;
  o.hold = 0;
}
function doorSound(o, open) {
  if (state.started && Math.abs(player.y - o.y) < 2 && Math.hypot(player.x - o.x, player.z - o.z) < 9)
    sound(o.shutter ? 'shutter' : open ? (o.slide ? 'doorSlide' : 'doorOpen') : 'doorClose');
}
// The hand-operated door in front of the player.
function findDoor() {
  if (state.vehicle) return null;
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
export function doorInReach(who, lift, car) {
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
export function doorsUpdate(dt) {
  const folk = state.life.people.filter((p) => p.y < 1.5 || p.soldier),
    walks = (p) => p.state === 'walk' || p.state === 'hunt' || (p.soldier && p.v > 0.1);
  for (const ch of localChunks())
    for (const o of ch.doors) {
      if (!activePart(o.p)) continue;
      const near = (q, r) => (q.x - o.x) ** 2 + (q.z - o.z) ** 2 < r * r,
        you = !state.vehicle && Math.abs(player.y - o.y) < 2;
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
        parked = o.shutter && [state.vehicle, state.parkedVehicle].some((c) => c && near(c, 3.4)),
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
