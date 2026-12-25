// Shapes, parts and batches: what blocks are built of, and how it breaks and is put back together.
import * as THREE from '../vendor/three/three.module.min.js';
import { U } from '../render/gfx.js';
import { limitShadow, sortCasters } from '../render/swift.js';
import { GLASS } from '../buildings/glass.js';
import { $, E, ZERO, claimed, collapseQueue, dummy, dust, notify, removed } from '../core/basics.js';
import { renderer, scene } from '../core/stage.js';
import { state } from '../core/state.js';
import { save } from '../core/save.js';
import { geo, mats, texture } from '../core/materials.js';
import { nearness, sound } from '../audio/cues.js';
import { activePart } from './collision.js';

// Batch every chunk independently; this keeps streaming and culling inexpensive.
export function shape(
  ch,
  x,
  y,
  z,
  sx,
  sy,
  sz,
  color,
  geometry = 'box',
  mat = 'paint',
  p = null,
  rx = 0,
  ry = 0,
  rz = 0,
) {
  if (mat === 'leaf') geometry = geometry === 'cone' ? 'pine' : ch.detail ? 'leaf' : 'leaflo';
  const key = geometry + '|' + mat;
  let b = ch.batches.get(key);
  if (!b) {
    b = { geometry, mat, entries: [] };
    ch.batches.set(key, b);
  }
  dummy.position.set(x, y + (ch.up || 0), z);
  dummy.rotation.set(rx, ry, rz);
  dummy.scale.set(sx, sy, sz);
  dummy.updateMatrix();
  let e = { matrix: dummy.matrix.clone(), color: new THREE.Color(color), batch: b, index: b.entries.length, p };
  b.entries.push(e);
  if (p) p.entries.push(e);
  return e;
}
export function box(ch, x, y, z, w, h, d, c, p = null, m = 'paint') {
  return shape(ch, x, y, z, w, h, d, c, 'box', m, p);
}
export function aabb(x, y, z, w, h, d) {
  return { minX: x - w / 2, maxX: x + w / 2, minY: y - h / 2, maxY: y + h / 2, minZ: z - d / 2, maxZ: z + d / 2 };
}
export function collider(ch, x, y, z, w, h, d, p = null) {
  let c = { ...aabb(x, y, z, w, h, d), p };
  ch.colliders.push(c);
  return c;
}
export function floor(ch, x, y, z, w, h, d, c, mat = 'concrete', p = null) {
  box(ch, x, y, z, w, h, d, c, p, mat);
  let f = { ...aabb(x, y, z, w, h, d), p };
  ch.floors.push(f);
  return f.maxY;
}
// ch.up lifts everything made while it is set: things designed for the city's level can then stand on the embassy's hill.
export function part(ch, name, x, y, z, w, h, d, color, opts = {}) {
  y += ch.up || 0;
  let id = ch.key + ':' + (ch.ns ? ch.ns + ch.nsCount++ : ch.parts.length);
  let p = {
    id,
    ch,
    name,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    entries: [],
    bounds: aabb(x, y, z, w, h, d),
    alive: !removed.get(ch.key)?.has(id),
    occupied: claimed.has(id),
    extra: [],
    b: opts.b || null,
    level: opts.level ?? 0,
    support: !!opts.support,
    kind: opts.kind || 'piece',
  };
  if (opts.solid !== false) p.collider = collider(ch, x, y, z, w, h, d, p);
  ch.parts.push(p);
  if (p.b) {
    p.b.parts.push(p);
    if (p.support) p.b.support.push(p);
  }
  return p;
}
export function object(ch, name, x, y, z, w, h, d, c, m = 'paint', opts = {}) {
  let p = part(ch, name, x, y, z, w, h, d, c, opts);
  box(ch, x, y, z, w, h, d, c, p, m);
  return p;
}
export function slab(ch, b, y, w, d) {
  let p = part(ch, 'Floor slab', b.x, y, b.z, w, 0.24, d, 0xd4c8b3, {
    solid: false,
    b,
    level: Math.round((y - b.base) / 3.45),
    kind: 'slab',
  });
  floor(ch, b.x, y, b.z, w, 0.24, d, 0xd4c8b3, 'concrete', p);
  return p;
}
const signCache = new Map();
function signTexture(text, bg, fg) {
  let key = text + '|' + bg + '|' + fg;
  if (signCache.has(key)) return signCache.get(key);
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.strokeStyle = fg + '44';
  g.lineWidth = 3;
  g.strokeRect(7, 7, 498, 114);
  g.fillStyle = fg;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '600 58px Avenir Next,Futura,Trebuchet MS,sans-serif';
  g.fillText(text, 256, 65, 472);
  let t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  signCache.set(key, t);
  return t;
}
export function sign(ch, text, x, y, z, w, h, bg = '#34545b', fg = '#f7ead1', rot = 0, p = null) {
  let m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map: signTexture(text, bg, fg),
      roughness: 0.6,
      emissive: 0xffffff,
      emissiveMap: signTexture(text, bg, fg),
      emissiveIntensity: 0.06 + U.night.value * 0.85,
    }),
  );
  m.position.set(x, y, z);
  m.rotation.y = rot;
  m.userData.glow = bg;
  ch.group.add(m);
  ch.signs.push(m);
  if (p) {
    p.extra.push(m);
    m.visible = p.alive && !p.occupied;
  }
}
// Broken panes are saved with the removed parts, as the part's ID and which of its panes it is.
const paneId = (e) => e.p.id + '~' + e.p.entries.filter((q) => GLASS.has(q.batch.mat)).indexOf(e);
export function buildMeshes(ch, batches, group, shadows) {
  const gone = removed.get(ch.key),
    cracked = new Set();
  for (const b of batches.values()) {
    const cast =
        shadows &&
        ![
          'road',
          'pave',
          'marking',
          'grass',
          'water',
          'glow',
          'warm',
          'cosy',
          'ceiling',
          'neon',
          'screen',
          'glass',
          'window',
          'lightpool',
          'vlight',
          'salon',
          'emblem',
          'lettering',
          'hologlobe',
          'aqua',
          'hearth',
          'art',
          'film',
          'poster',
          'posterlit',
        ].includes(b.mat),
      casters = cast ? sortCasters(b, geo[b.geometry]) : 0;
    // Large pieces of ground follow the hills and the terraces of the houses.
    const mesh = new THREE.InstancedMesh(
      geo[
        b.geometry === 'tile' &&
        !ch.l?.estate &&
        b.entries.some((e) => e.matrix.elements[0] > 30 || e.matrix.elements[10] > 30)
          ? ch.detail
            ? b.mat === 'road'
              ? 'tile_near'
              : 'tile_fine'
            : 'tile_far'
          : b.geometry
      ],
      mats[b.mat],
      b.entries.length,
    );
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    for (const e of b.entries) {
      if (gone && e.p && GLASS.has(b.mat) && gone.has(paneId(e))) {
        e.broken = true;
        e.p.broken = (e.p.broken || 0) + 1;
        cracked.add(e.p);
      }
      mesh.setMatrixAt(e.index, e.broken || e.off || (e.p && (!e.p.alive || e.p.occupied)) ? ZERO : e.matrix);
      mesh.setColorAt(e.index, e.color);
    }
    mesh.castShadow = cast;
    if (cast) limitShadow(mesh, casters);
    mesh.receiveShadow = true;
    if (b.mat === 'glass') mesh.renderOrder = 3;
    if (b.mat === 'lightpool') mesh.renderOrder = 2;
    mesh.computeBoundingSphere();
    if (b.geometry === 'door') mesh.boundingSphere.radius += 2;
    group.add(mesh);
    b.mesh = mesh;
  }
  for (const p of cracked) visibility(p);
}
export function batchFinalize(ch) {
  buildMeshes(ch, ch.batches, ch.group, ch.detail);
  scene.add(ch.group);
}
export function addLight(ch, x, y, z, b = null, color = 0) {
  ch.lights.push({ x, y: y + (ch.up || 0), z, b, color });
}
export const dustTexture = texture(96, (c, n) => {
  c.clearRect(0, 0, n, n);
  let g = c.createRadialGradient(n / 2, n / 2, 2, n / 2, n / 2, n * 0.48);
  g.addColorStop(0, 'rgba(235,220,192,.75)');
  g.addColorStop(0.5, 'rgba(222,203,169,.36)');
  g.addColorStop(1, 'rgba(211,196,174,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, n, n);
});
export function puff(x, y, z, size = 1.5, n = 4, color = 0xe4d5c0) {
  for (let i = 0; i < n; i++) {
    if (dust.length >= 56) {
      let a = dust.shift();
      scene.remove(a.m);
      a.m.material.dispose();
    }
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: dustTexture, color, opacity: 0.65, transparent: true, depthWrite: false }),
    );
    m.position.set(
      x + (Math.random() - 0.5) * size,
      y + (Math.random() - 0.5) * size * 0.6,
      z + (Math.random() - 0.5) * size,
    );
    m.scale.setScalar(size * (0.6 + Math.random() * 0.7));
    scene.add(m);
    dust.push({
      m,
      age: 0,
      life: 0.9 + Math.random() * 0.9,
      v: new THREE.Vector3((Math.random() - 0.5) * 1.7, 0.5 + Math.random(), (Math.random() - 0.5) * 1.7),
      size: m.scale.x,
    });
  }
}
export const fragment = (p, count) => state.physics.fragment(p, count);
// Draws one entry where its matrix says, or not at all: its part may be gone, its glass broken, or the entry switched off (money that was taken).
export function place(e) {
  const p = e.p,
    mesh = e.batch.mesh;
  if (!mesh) return;
  mesh.setMatrixAt(e.index, (!p || activePart(p)) && !e.broken && !e.off && !(e.bar && p.broken) ? e.matrix : ZERO);
  mesh.instanceMatrix.needsUpdate = true;
}
export function visibility(p) {
  const visible = p.alive && !p.occupied;
  for (const e of p.entries) place(e);
  for (const m of p.extra) m.visible = visible;
  renderer.shadowMap.needsUpdate = true;
}
// A bullet takes out one pane and leaves the rest of its part standing. Repairing the part puts the glass back.
export function breakPane(e) {
  const p = e.p;
  if (e.broken || !activePart(p)) return false;
  let set = removed.get(p.ch.key);
  if (!set) {
    set = new Set();
    removed.set(p.ch.key, set);
  }
  set.add(paneId(e));
  state.storedDamage++;
  E.crew?.damaged(p.ch.key);
  e.broken = true;
  p.broken = (p.broken || 0) + 1;
  visibility(p);
  $('damage').textContent = state.storedDamage;
  save();
  return true;
}
export function mend(p) {
  if (!p.broken) return false;
  const set = removed.get(p.ch.key);
  for (const e of p.entries)
    if (e.broken) {
      e.broken = false;
      if (set?.delete(paneId(e))) state.storedDamage--;
    }
  p.broken = 0;
  if (set && !set.size) removed.delete(p.ch.key);
  visibility(p);
  $('damage').textContent = state.storedDamage;
  save();
  return true;
}
export function setAlive(p, yes, particles = true, collapseCheck = true) {
  if (p.alive === yes || p.occupied) return false;
  p.alive = yes;
  let set = removed.get(p.ch.key);
  if (!set) {
    set = new Set();
    removed.set(p.ch.key, set);
  }
  if (yes) {
    for (const e of p.entries) if (e.taken) e.off = e.taken = false;
    for (const s of p.small || []) s.gone = false;
    set.delete(p.id);
    state.storedDamage--;
    mend(p);
    state.physics.sweep(p.bounds);
  } else {
    set.add(p.id);
    state.storedDamage++;
    E.crew?.damaged(p.ch.key);
    if (particles) {
      fragment(p, p.kind === 'landmark' ? 14 : p.kind === 'tree' ? 9 : 6);
      puff(
        p.x,
        p.y,
        p.z,
        Math.min(3.7, Math.max(0.9, p.w * 0.68, p.h * 0.56, p.d * 0.68)),
        p.kind === 'landmark' ? 9 : 4,
      );
    }
  }
  if (!set.size) removed.delete(p.ch.key);
  visibility(p);
  state.life.dirty(p.ch);
  $('damage').textContent = state.storedDamage;
  save();
  if (!yes && p.b && p.support && collapseCheck) {
    const b = p.b,
      broken = b.support.filter((a) => !a.alive).length;
    if (!b.collapsing && broken >= Math.ceil(b.support.length * 0.63)) {
      b.collapsing = true;
      collapseQueue.push({ b, level: b.n, clock: 0.16 });
      sound('collapse', nearness(b.x, b.z), [b.x, b.z]);
      notify('Structure destabilized · upper floors collapsing!');
    }
  }
  return true;
}
export function collapseUpdate(dt) {
  for (let i = collapseQueue.length - 1; i >= 0; i--) {
    let c = collapseQueue[i];
    c.clock -= dt;
    if (c.clock > 0) continue;
    let b = c.b,
      pts = b.parts.filter((p) => p.level === c.level && p.alive);
    for (let k = 0; k < pts.length; k++)
      setAlive(pts[k], false, k % Math.max(1, Math.floor(pts.length / 7)) === 0, false);
    puff(b.x, Math.max(0.4, b.base + c.level * 3.45), b.z, Math.min(10, b.w * 0.56), 7);
    c.level--;
    c.clock = 0.22;
    if (c.level < 0) {
      b.collapsing = false;
      collapseQueue.splice(i, 1);
      notify('Building collapsed · Repair to restore it');
    }
  }
}
