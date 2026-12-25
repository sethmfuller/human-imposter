// What E would do here, and the marker of the mission.
import * as THREE from '../vendor/three/three.module.min.js';
import { seen } from '../world/lie.js';
import { gatePost, onGrounds } from '../world/estate.js';
import { FISTS, RIFLE, REVOLVER, REPAIR } from '../player/weapons.js';
import { $, CELL, E, player } from '../core/basics.js';
import { camera, scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { doorInReach } from '../buildings/doors.js';
import { findLift, target } from '../player/actions.js';
import { findCar } from '../vehicles/entering.js';

// Interaction and simulation. The city is generated around the player, not bounded by a fixed map.
export const outline = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)),
  new THREE.LineBasicMaterial({ color: 0xffce85, transparent: true, opacity: 0.95, depthTest: true }),
);
outline.visible = false;
scene.add(outline);
export function hintUpdate() {
  const hint = state.hud.hint;
  outline.visible = false;
  $('reticle').classList.remove('hit');
  if (state.vehicle && state.started && !state.paused) {
    const h = state.sports.hintCar() || state.business.hintCar() || E.upkeep.hint() || state.garage.hint();
    if (h) {
      hint.textContent = h;
      hint.classList.add('show');
      return;
    }
  }
  if (
    !state.started ||
    state.paused ||
    state.vehicle ||
    state.flight.on ||
    state.giant.on ||
    state.titan.on ||
    state.cover.question
  ) {
    hint.classList.remove('show');
    return;
  }
  if (state.rides.on || state.bikes.on || state.hide.on || state.climb.on) {
    hint.classList.remove('show');
    return;
  }
  const h = state.tool === REPAIR ? target() : null,
    l = findLift(),
    c = findCar(),
    who = state.life.talkTarget(),
    task =
      state.titan.hint() ||
      state.fire.hint() ||
      E.talk.hint() ||
      E.detective.hint() ||
      state.caper.hint() ||
      state.happen.hint() ||
      state.favours.hint() ||
      state.sports.hint() ||
      state.leaders.hint() ||
      state.base.hint() ||
      state.turrets.hint() ||
      state.reign.hint() ||
      state.cover.hint() ||
      state.weapons.hint() ||
      state.heist.hint() ||
      state.store.hint() ||
      state.wardrobe.hint() ||
      state.jobs.hint() ||
      state.business.hint() ||
      E.flat.hint() ||
      E.vigor.hint() ||
      state.basement.hint() ||
      state.capture.hint() ||
      state.giant.hint() ||
      state.flight.hint() ||
      (state.cover.cover.exposed && (state.climb.hint() || state.hide.hint())),
    door = doorInReach(who, l, c),
    small = !h && !task && !state.vehicle ? state.toss.near() : null;
  if (
    state.tool === FISTS
      ? state.weapons.inReach()
      : (state.tool === REVOLVER || state.tool === RIFLE) && state.weapons.inSights()
  )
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
    hint.textContent = state.toss.hint(small);
    const b = small.r * 1.25;
    outline.position.copy(small.at);
    outline.scale.set(b, b, b);
    outline.visible = false;
    $('reticle').classList.add('hit');
  } else if (state.toss.held && !door && !who && !l && !c)
    hint.textContent = 'Hold to aim, let go to throw · E · Put down';
  else if (door)
    hint.textContent =
      'E · ' +
      (door.shutter ? (door.open ? 'Lower shutter' : 'Raise shutter') : door.open ? 'Close door' : 'Open door');
  else if (who && !l)
    hint.textContent =
      'E · Talk to ' + (who.soldier ? who.name : who.name.split(' ')[0]) + ' · ' + state.life.describe(who);
  else if (state.rides.near() || state.rides.force) hint.textContent = state.rides.hint();
  else if (!l && !c && state.transit.hint()) hint.textContent = state.transit.hint();
  else if (!l && !c && state.fest.hint()) hint.textContent = state.fest.hint();
  else if (state.bikes.near()) hint.textContent = state.bikes.hint();
  else if (l)
    hint.textContent =
      l.f === l.b.n
        ? 'E · Return to street'
        : l.f === 0 && E.flat.mine(l.b)
          ? 'E · Take lift up to your flat'
          : 'E · Take lift to next floor';
  else if (state.climb.near()) hint.textContent = state.climb.hint();
  else if (!l && state.hide.near()) hint.textContent = state.hide.hint();
  else if (c) hint.textContent = 'E · Drive car';
  else if (!l && state.winter.near()) hint.textContent = state.winter.hint();
  else if (!l && state.firstAid.near()) hint.textContent = state.firstAid.hint();
  else if (state.paper.stand()) hint.textContent = state.paper.hint();
  else if (!l && state.labels.near()) hint.textContent = state.labels.hint();
  else if (E.flat.idle()) hint.textContent = E.flat.idle();
  else {
    hint.classList.remove('show');
    return;
  }
  hint.classList.add('show');
}
// A marker for the mission target, pinned to the edge of the screen when it is out of view.
const mark3 = new THREE.Vector3();
// Where to go: the mission's target, or down to the city when the mission can be done anywhere in it.
export function aim() {
  const t =
    E.sports.point() ||
    state.pocket.point() ||
    state.jobs.point() ||
    state.favours.point() ||
    state.capture.point() ||
    state.battle.point() ||
    state.cover.point();
  if (t || !onGrounds(player.x, player.z)) return t;
  const [x, z] = gatePost(CELL, 0);
  return { x, y: 1.6, z, name: 'Down to the city' };
}
export function waypoint() {
  const el = $('waypoint'),
    t =
      state.started &&
      !state.flight.high &&
      ((state.cover.story && !state.cover.cover.exposed) ||
        state.pocket.mark ||
        state.sports.race.on ||
        state.battle.on ||
        state.jobs.on ||
        (state.favours.on && !state.cover.cover.exposed)) &&
      !state.cover.question &&
      !state.command.on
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
