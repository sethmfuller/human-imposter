// What the player does with the hands: tools, repairs, lifts, talking.
import { alien, ours } from '../audio/voices.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { lie } from '../world/lie.js';
import { GUNNED, REPAIR, SNIPER } from './weapons.js';
import { closeDoor, doorInReach, openDoor, reachFor } from '../buildings/doors.js';
import { sound, voices } from '../audio/cues.js';
import { $, E, EYE, collapseQueue, keys, notify, player, rings } from '../core/basics.js';
import { camera, scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { roomsUpdate } from '../buildings/furnishing.js';
import { mend, setAlive } from '../world/parts.js';
import { localChunks, overlap, rayAABB, rayDir, rayOrigin } from '../world/collision.js';
import { enterCar, exitCar, findCar } from '../vehicles/entering.js';

// The removed piece the player is looking at, for repairs.
export function target() {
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
export function pulseRingAt(c) {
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
export function useTool() {
  if (state.flight.on) return;
  if (E.vigor.busy) {
    E.vigor.press();
    return;
  }
  if (state.giant.on) {
    state.giant.stamp();
    return;
  }
  if (state.titan.on) {
    if (state.started && !state.paused) state.titan.strike();
    return;
  }
  if (state.sports.foot) return;
  if (!state.started || state.paused) return;
  if (state.vehicle) {
    if (state.vehicle.type === 'tank') state.weapons.shell(state.vehicle);
    else if (
      !state.jobs.doors() &&
      !state.sports.press() &&
      !state.business.press() &&
      !E.upkeep.press() &&
      !state.garage.press()
    )
      sound('honk');
    return;
  }
  if (state.hide.on || state.climb.on || state.vault.on) return;
  if (state.rides.on?.D.door) {
    notify('Not in here. The driver would notice.');
    return;
  }
  if (state.bikes.on) {
    state.bikes.bell();
    return;
  }
  if (state.fire.hose) return;
  if (E.flat.mode) {
    E.flat.click();
    return;
  }
  if (state.toss.held) {
    state.toss.press();
    return;
  }
  if (state.tool !== REPAIR) {
    state.weapons.use(state.tool);
    return;
  }
  state.weapons.swing = 1;
  const p = target();
  repair(p ? new THREE.Vector3(p.x, p.y, p.z) : camera.position, 9);
}
export function findLift() {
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
let speechTimer = 0;
export function hideSpeech() {
  clearTimeout(speechTimer);
  $('speech').classList.remove('show');
}
export function speak(s, seconds = 4.2) {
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
      b.onclick = () => state.cover.choose(i);
      return b;
    }),
  );
  $('speech').classList.add('show');
  clearTimeout(speechTimer);
  if (seconds < 1e5) speechTimer = setTimeout(hideSpeech, seconds * 1000);
}
export function interact() {
  if (state.flight.on) {
    state.flight.leave();
    return;
  }
  if (state.giant.on) {
    state.giant.leave();
    return;
  }
  if (state.titan.on) {
    state.titan.leave();
    return;
  }
  if (E.vigor.busy) {
    E.vigor.press();
    return;
  }
  if (state.jobs.press()) return;
  if (state.sports.foot) {
    state.sports.stop();
    return;
  }
  if (state.vehicle) {
    exitCar();
    return;
  }
  if (state.vault.on) return;
  if (state.climb.on) {
    state.climb.drop();
    return;
  }
  if (state.hide.on) {
    state.hide.leave();
    return;
  }
  if (state.rides.on) {
    state.rides.leave();
    return;
  }
  if (state.bikes.on) {
    state.bikes.leave();
    return;
  }
  if (
    state.titan.interact() ||
    state.fire.interact() ||
    E.talk.interact() ||
    E.detective.interact() ||
    state.caper.interact() ||
    state.happen.interact() ||
    state.favours.interact() ||
    state.sports.interact() ||
    state.leaders.interact() ||
    state.base.interact() ||
    state.reign.interact() ||
    state.cover.interact() ||
    state.weapons.interact() ||
    state.heist.interact() ||
    state.store.interact() ||
    state.wardrobe.interact() ||
    state.jobs.interact() ||
    state.business.interact() ||
    E.flat.interact() ||
    E.vigor.interact() ||
    state.basement.interact() ||
    state.capture.interact() ||
    state.giant.interact() ||
    state.flight.interact()
  )
    return;
  // In a chase, the way out comes before a chat.
  if (state.cover.cover.exposed && (state.climb.interact() || state.hide.interact())) return;
  if (state.toss.interact()) return;
  const who = state.life.talkTarget(),
    door = doorInReach(who, findLift(), findCar());
  if (door) {
    if (door.open) {
      closeDoor(door);
      if (!door.shutter) reachFor(door);
    } else openDoor(door, player, !!(door.house || door.shutter));
    return;
  }
  if (who && !findLift() && state.fest.give(who)) return;
  if (who && !findLift()) {
    if (who.chat) E.talk.end(who.chat);
    if (who.soldier || (!state.favours.talk(who) && !state.cover.talk(who))) {
      speak(state.life.talk(who));
      sound('voice');
    }
    return;
  }
  if (
    state.rides.interact() ||
    (!findLift() && !findCar() && (state.transit.interact() || state.fest.interact())) ||
    state.climb.interact() ||
    state.bikes.interact() ||
    state.hide.interact()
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
    state.fly = false;
    notify(
      f === b.n ? 'Rooftop · E returns to street' : (f === 0 ? 'Ground floor' : 'Floor ' + (f + 1)) + ' · ' + b.name,
    );
    state.roomClock = 0;
    roomsUpdate(0, true);
    return;
  }
  let p = findCar();
  if (p) {
    enterCar(p);
    return;
  }
  if (
    state.firstAid.interact() ||
    state.paper.interact() ||
    state.labels.interact() ||
    state.toss.putDown() ||
    state.winter.scoop()
  )
    return;
  notify('Approach a door, a person, a parked car, or a lift pad inside a building.');
}
export function selectTool(i) {
  if (E.sports?.foot) E.sports.stop();
  state.toss?.putDown();
  state.fire?.drop();
  if (!state.weapons.arms.owns(i)) {
    notify('Buy one at a weapons store first (W on the map)');
    return;
  }
  keys.delete('Fire');
  if (state.started && state.tool !== i && GUNNED.includes(i)) sound('load');
  state.tool = i;
  document.querySelectorAll('.tool').forEach((b) => b.classList.toggle('active', +b.dataset.tool === i));
  $('touchAct').textContent = ['', 'Punch', 'Fire', 'Set charge', 'Repair', 'Hold to fire', 'Fire rocket', 'Fire'][i];
  $('touchScope').classList.toggle('hidden', i !== SNIPER);
  if (state.started) state.hud.touch('tools');
}
