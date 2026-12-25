// What is kept between visits: saving, loading, repairing everything, and new worlds.
import { cityDay } from '../world/change.js';
import { HALL } from '../buildings/cityhall.js';
import { inEstate } from '../world/estate.js';
import { stationBlock, tramLine, valleyRow } from '../world/ground.js';
import { CORNER } from '../world/stadium.js';
import { PRISON } from '../buildings/prison.js';
import { campAt } from '../buildings/base.js';
import { Campaign, PLANS } from '../invasion/campaign.js';
import { $, E, chunks, claimed, collapseQueue, discovered, dust, layouts, notify, removed, visited } from './basics.js';
import { scene } from './stage.js';
import { state } from './state.js';
import { layout, plan, stood, survey, turnCity } from '../world/layout.js';
import { freeRow } from '../world/freeway.js';
import { disposeChunk } from '../world/stream.js';
import { mend, setAlive } from '../world/parts.js';
import { dropModel, exitCar } from '../vehicles/entering.js';
import { home } from '../player/respawn.js';

export function save(now) {
  clearTimeout(state.saveTimer);
  const f = () => {
    try {
      localStorage.setItem(
        'human-imposter-world-v1',
        JSON.stringify({
          seed: state.worldSeed,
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
          charges: state.weapons.supply.left,
          vaults: state.heist.pack(),
          weather: state.forecast.pack(),
          ground: state.winter?.ground.pack(),
        }),
      );
    } catch {}
  };
  if (now === true) f();
  else state.saveTimer = setTimeout(f, 250);
}
export function load() {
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
      state.worldSeed = Number(o.seed) || 79091;
      survey();
      state.savedCharges = o.charges;
      state.savedVaults = o.vaults;
      state.savedWeather = o.weather;
      state.savedGround = o.ground;
      state.oldStores = !o.stores;
      state.oldTanks = !o.tanks;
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
// Weapons stores took the place of some apartment buildings, aquariums that of all bars: the damage saved on those ground floors belongs to other furniture.
export function clearStores() {
  for (const [k, v] of removed)
    for (const b of layout(...k.split(',').map(Number)).bs)
      if ((state.oldStores && b.use === 'weapons') || (state.oldTanks && b.use === 'aquarium'))
        for (const id of v) if (id.startsWith(k + ':r' + b.i + '.0.')) v.delete(id);
  damageCount();
  save();
}
// Everything on this block counts as whole again. Only for damage that is not on screen: unloaded blocks and rooms.
export function forget(key) {
  if (removed.delete(key)) {
    damageCount();
    save();
  }
}
export function damageCount() {
  state.storedDamage = 0;
  for (const s of removed.values()) state.storedDamage += s.size;
  $('damage').textContent = state.storedDamage;
  $('explored').textContent = visited.size;
}
export function resetWorld() {
  state.toss.clear();
  E.scars.clear();
  state.fire.reset();
  state.crew.reset();
  collapseQueue.length = 0;
  for (const ch of chunks.values())
    for (const p of ch.parts)
      if (!p.alive) setAlive(p, true, false, false);
      else mend(p);
  state.weapons.clear();
  removed.clear();
  state.storedDamage = 0;
  $('damage').textContent = '0';
  state.physics.clear();
  state.driving.clear();
  for (const d of dust) {
    scene.remove(d.m);
    d.m.material.dispose();
  }
  dust.length = 0;
  for (const ch of chunks.values()) for (const b of ch.buildings) b.collapsing = false;
  state.heist.relock();
  save();
  notify('World restored');
}
export function newWorld() {
  E.fest.reset();
  state.sports.drop();
  E.vigor.drop();
  state.pocket.reset();
  state.happen.reset();
  state.caper.reset();
  state.fold.drop();
  state.giant.reset();
  state.titan.reset();
  state.fire.reset();
  E.onlookers.reset();
  E.children.reset();
  E.talk.reset();
  E.detective.reset();
  E.services.reset();
  if (state.vehicle) exitCar();
  if (state.parkedVehicle) {
    dropModel(state.parkedVehicle.model);
    state.parkedVehicle = null;
  }
  state.pursuit.reset();
  state.subway.reset();
  state.leaders.reset();
  state.base.reset();
  state.battle.reset();
  state.turrets.reset();
  state.reign.reset();
  state.war = E.war = new Campaign();
  enlist();
  E.saveWar();
  state.capture.reset();
  state.squad.reset();
  state.crew.reset();
  state.relief.reset();
  state.bikes.reset();
  state.life.reset();
  state.toss.clear();
  state.winter.reset();
  for (const ch of chunks.values()) disposeChunk(ch);
  chunks.clear();
  layouts.clear();
  state.cover.restart();
  state.weapons.reset();
  state.heist.reset();
  removed.clear();
  claimed.clear();
  visited.clear();
  discovered.clear();
  collapseQueue.length = 0;
  state.physics.clear();
  let nextSeed = Number($('worldSeed').value);
  state.worldSeed =
    (Number.isFinite(nextSeed) && nextSeed !== state.worldSeed ? nextSeed : Math.floor(Math.random() * 1e8)) | 0;
  state.cityNow = null;
  stood.clear();
  survey();
  $('worldSeed').value = state.worldSeed;
  state.storedDamage = 0;
  state.town.reset();
  state.business.reset();
  E.flat.reset();
  E.vigor.reset();
  state.transit.reset();
  state.paper.reset();
  state.favours.reset();
  E.sites.reset();
  if (location.hash !== '#dev') turnCity(cityDay(state.town.day, state.hour));
  home();
  damageCount();
  save();
  notify('Generated a new city with seed ' + state.worldSeed);
}
export const enlist = () => {
  state.war.told = (id, loud) => {
    const k = id.replace(/\d$/, ''),
      P = PLANS[k],
      n = P.n - state.war.count(k);
    notify(P.title + (n > 0 ? ' · ' + n + ' more to go' : loud ? ' · That works too' : ' · Done'));
    if (!n && state.basement.used)
      E.caption(
        {
          name: state.capture.army.found.includes('marlowe') ? 'Doc Marlowe' : 'Sergeant Okafor',
          what: 'Radio',
          line: P.radio,
        },
        5.5,
      );
  };
};
