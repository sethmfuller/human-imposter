// Blocks come and go around the player.
import * as THREE from '../vendor/three/three.module.min.js';
import { signature } from './change.js';
import { farSite, scaffold, shopfront, frame as siteFrame } from './sites.js';
import { hangPosters } from './posters.js';
import { buildTram } from '../vehicles/transit.js';
import { litter } from '../player/toss.js';
import { buildEscape } from '../player/climb.js';
import { BLOCK as EMBASSY, buildEmbassy } from '../buildings/embassy.js';
import { buildHall } from '../buildings/cityhall.js';
import { inEstate } from './estate.js';
import { layered, ringAt } from './ground.js';
import { between, terraces, yard } from './quarter.js';
import { buildCut, buildRing } from './avenue.js';
import { buildStadium } from './stadium.js';
import { buildValley } from './valley.js';
import { buildEntrance } from './subway.js';
import { buildPrison } from '../buildings/prison.js';
import { buildCamp } from '../buildings/base.js';
import { bordersCity, buildGrounds } from './scenery.js';
import { CITY } from '../ui/title.js';
import {
  $,
  E,
  HALF,
  chunkKey,
  chunks,
  collapseQueue,
  coord,
  discovered,
  hash,
  notify,
  pick,
  player,
  rand,
  removed,
  visited,
} from '../core/basics.js';
import { renderer, scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { buildHighway } from './overpass.js';
import { damageCount, save } from '../core/save.js';
import { batchFinalize, box, object } from './parts.js';
import { layout, stood } from './layout.js';
import { built, road, streetProps, wallRoad } from './street.js';
import { park } from './parks.js';
import { FH, GF, building } from '../buildings/facade.js';

export function createChunk(ix, iz, detail) {
  const key = chunkKey(ix, iz),
    l = layout(ix, iz),
    look = signature(l);
  // Damage belongs to the houses that stood here then. What was built since is whole.
  if (removed.has(key) && (stood.get(key) || '') !== look) {
    removed.delete(key);
    damageCount();
    save();
  }
  stood.set(key, look);
  const ch = {
    key,
    ix,
    iz,
    l,
    detail,
    r: rand(l.embassy ? l.bs[0].seed : hash(ix, iz, state.worldSeed + 9999)),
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
  };
  ch.group.name = 'Block ' + key;
  if (l.estate) {
    if (bordersCity(ix, iz)) wallRoad(ch, l);
    if (l.embassy) buildEmbassy(E, ch, l);
    buildGrounds(E, ch, l);
    batchFinalize(ch);
    return ch;
  }
  if (l.valley) {
    buildValley(E, ch, l);
    batchFinalize(ch);
    return ch;
  }
  road(ch, l);
  if (l.station && detail) buildEntrance(E, ch, l);
  if (l.cut) buildCut(E, ch, l);
  else if (l.park) park(ch, l);
  else if (l.civic) (l.stadium ? buildStadium : l.camp ? buildCamp : l.prison ? buildPrison : buildHall)(E, ch, l);
  else {
    for (const b of l.bs) {
      const s = b.site;
      if (s && s.phase !== 'skin') {
        (ch.sites ||= []).push(detail ? siteFrame(E, ch, b, GF, FH) : farSite(E, ch, b, GF, FH));
        continue;
      }
      building(ch, b);
      const q = ch.buildings.at(-1);
      if (s) (ch.sites ||= []).push(detail ? scaffold(E, ch, q, GF, FH) : farSite(E, ch, b, GF, FH));
      else if (detail && b.phase) shopfront(E, ch, q);
    }
    l.yards?.forEach((y, i) => yard(E, ch, l, y, i));
    if (detail && l.theme.kind === 'industrial') {
      for (let i = 0; i < 4; i++) {
        if (built(l, l.x + 17.4, l.z - 14 + i * 2.15, 1.3)) continue;
        let p = object(
          ch,
          'Shipping crate',
          l.x + 17.4,
          0.8,
          l.z - 14 + i * 2.15,
          2.0,
          1.5,
          1.8,
          pick(ch.r, [0xa58a62, 0xb38b66, 0x798a82]),
          'planks',
          { kind: 'prop' },
        );
        box(ch, p.x, p.y + 0.76, p.z, p.w + 0.09, 0.08, p.d + 0.09, 0x806e52, p, 'wood');
      }
    }
  }
  between(E, ch, l);
  streetProps(ch, l);
  if (ringAt(ix + 1, iz + 1)) buildRing(E, ch, l.x + HALF, l.z + HALF);
  buildTram(E, ch, l);
  buildHighway(E, ch, l);
  // Last, once everything else that could be in the way is there.
  if (detail && !l.park && !l.civic) for (const b of ch.buildings) buildEscape(E, ch, b, GF, FH);
  if (detail) litter(E, ch);
  terraces(E, ch, l);
  hangPosters(
    E,
    ch,
    (x, z, m) =>
      !built(l, x, z, m) &&
      !ch.colliders.some((c) => x > c.minX - m && x < c.maxX + m && z > c.minZ - m && z < c.maxZ + m && c.minY < 3),
    GF,
    FH,
  );
  batchFinalize(ch);
  return ch;
}
export function disposeChunk(ch) {
  state.life.release(ch);
  scene.remove(ch.group);
  for (const set of [ch.batches, ...ch.sub.map((s) => s.batches)]) for (let b of set.values()) b.mesh.dispose();
  for (let m of ch.signs) {
    m.geometry.dispose();
    m.material.dispose();
  }
  for (const g of ch.own || []) g.dispose();
  for (let i = collapseQueue.length - 1; i >= 0; i--) if (collapseQueue[i].b.ch === ch) collapseQueue.splice(i, 1);
}
let onEstate = true;
export let pendingChunks = [];
let generationFrames = 0;
export function desiredChunks(cx, cz, immediate = false) {
  // From the player's ship, high or fast, only the outside of the city is needed, and more of it.
  const quick = E.flight?.on && E.flight.rush,
    next = new Map(),
    far = quick || E.giant?.riding ? 4 : 3,
    near = quick ? -1 : 1;
  for (let i = -far; i <= far; i++)
    for (let j = -far; j <= far; j++) {
      const ix = cx + i,
        iz = cz + j,
        k = chunkKey(ix, iz),
        detail = Math.max(Math.abs(i), Math.abs(j)) <= near;
      next.set(k, { ix, iz, detail, d: Math.hypot(i, j) });
    }
  if (state.fold?.on) {
    next.clear();
    for (const n of state.fold.rows(cx, cz)) next.set(chunkKey(n.ix, n.iz), n);
  }
  // The embassy is always complete, and seen from afar. From its hill the view goes north over the nearest streets of the city.
  if (!state.fold?.on && Math.hypot(EMBASSY.ix - cx, EMBASSY.iz - cz) < 7)
    next.set(EMBASSY.key, {
      ix: EMBASSY.ix,
      iz: EMBASSY.iz,
      detail: true,
      d: Math.hypot(EMBASSY.ix - cx, EMBASSY.iz - cz),
    });
  if (!state.fold?.on && inEstate(cx, cz))
    for (let ix = -4; ix <= 4; ix++)
      for (let iz = 0; iz < 4; iz++) {
        const k = chunkKey(ix, iz);
        if (!next.has(k)) next.set(k, { ix, iz, detail: false, d: Math.hypot(ix - cx, iz - cz) });
      }
  if (state.title.streets)
    for (let i = -3; i <= 3; i++)
      for (let j = -3; j <= 3; j++)
        for (const [ox, oz] of [CITY, [EMBASSY.ix, EMBASSY.iz]]) {
          const near = Math.max(Math.abs(i), Math.abs(j)) <= 1,
            k = chunkKey(ox + i, oz + j),
            o = next.get(k);
          if (!o || (near && !o.detail))
            next.set(k, { ix: ox + i, iz: oz + j, detail: near, d: 10 + Math.hypot(i, j) });
        }
  // Nothing stands in the way of the view along a river valley, so more of it is loaded.
  if (!state.fold?.on)
    for (let iz = cz - 1; iz <= cz + 1; iz++)
      if (layered(iz))
        for (const i of [-6, -5, -4, 4, 5, 6]) {
          const k = chunkKey(cx + i, iz);
          if (!next.has(k)) next.set(k, { ix: cx + i, iz, detail: false, d: Math.hypot(i, iz - cz) });
        }
  for (const [k, ch] of chunks) {
    const n = next.get(k);
    if (!n) {
      disposeChunk(ch);
      chunks.delete(k);
    }
  }
  pendingChunks = [];
  for (const [k, n] of next) {
    let old = chunks.get(k);
    if (!old || old.detail !== n.detail) pendingChunks.push({ ...n, k });
  }
  pendingChunks.sort((a, b) => a.d - b.d);
  const buildOne = () => {
    const n = pendingChunks.shift();
    if (!n) return;
    const old = chunks.get(n.k);
    if (old) {
      disposeChunk(old);
      chunks.delete(n.k);
    }
    const ch = createChunk(n.ix, n.iz, n.detail);
    chunks.set(n.k, ch);
  };
  while (pendingChunks.length && pendingChunks[0].d <= (immediate ? 1.5 : 0.5)) buildOne();
  renderer.shadowMap.needsUpdate = true;
}
let quickly = false;
export function stream() {
  if (state.flight?.high) return;
  if (state.flight && state.flight.fast !== quickly) {
    quickly = !quickly;
    state.lastCenter = '';
  }
  let cx = coord(player.x),
    cz = coord(player.z),
    key = chunkKey(cx, cz);
  if (state.fold?.aloft && state.lastCenter) key = state.lastCenter;
  if (key !== state.lastCenter) {
    state.lastCenter = key;
    state.currentChunk = layout(cx, cz);
    desiredChunks(cx, cz);
    if (state.currentChunk.estate) {
      if (state.started && !onEstate) notify(state.currentChunk.landmark);
      onEstate = true;
    } else if (((onEstate = false), !state.title.on && !visited.has(key))) {
      visited.add(key);
      $('explored').textContent = visited.size;
      save();
      if (state.started && state.deep < 0.5 && visited.size % 5 === 0)
        notify('Explorer · ' + visited.size + ' blocks discovered');
    }
    if (!state.title.on && !state.currentChunk.estate && !discovered.has(state.currentChunk.theme.name)) {
      discovered.add(state.currentChunk.theme.name);
      save();
    }
  }
  if (pendingChunks.length && generationFrames++ % (quickly || state.fold?.on ? 1 : 3) === 0) {
    const n = pendingChunks.shift(),
      old = chunks.get(n.k);
    if (old) {
      disposeChunk(old);
      chunks.delete(n.k);
    }
    chunks.set(n.k, createChunk(n.ix, n.iz, n.detail));
    if (n.detail) renderer.shadowMap.needsUpdate = true;
  }
}
