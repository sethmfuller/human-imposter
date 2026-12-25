// What the river valleys look like: land, river, the winding road with its tunnel, the street bridges, boats, and the traffic down there.
// Every shape comes from ground.js, which also decides where the player can stand. Land, road and tunnel cannot be damaged, like the city's streets;
// railings, bridge arches, trees and lamps are parts. Their names are part of saved damage, so do not rename them.
import { buildJetty } from '../sports/angling.js';
import * as THREE from '../vendor/three/three.module.min.js';
import {
  CELL,
  PORTAL,
  WATER,
  DECK,
  JUNCTION,
  EDGE_V,
  BASE,
  valleyOf,
  along,
  roadV,
  roadTurn,
  roadY,
  riverV,
  offRoad,
  roof,
  bridge,
  deckY,
  landY,
} from './ground.js';
import { strip } from './forms.js';
import { sheetGeometry, WAKES } from './water.js';
import { named, raised } from '../buildings/embassy.js';
import { VEHICLES } from '../vehicles/models.js';

const ASPHALT = 0x74767a,
  STONE = 0xd9c8a8,
  STEEL = 0x3b4448,
  RED = 0xa8402e,
  WHITE = 0xe9e6dc,
  mod = (a, n) => ((a % n) + n) % n;
export const THEME = {
  name: 'River Valley',
  kind: 'valley',
  road: 0x666a69,
  wall: [STONE],
  trim: [STONE],
  floors: [1],
};
export const valleyLayout = (ix, iz) => ({
  ix,
  iz,
  x: ix * CELL,
  z: iz * CELL,
  theme: THEME,
  park: false,
  valley: valleyOf(iz),
  bs: [],
  landmark: 'River Valley',
});
let M = null;
const materials = (E) =>
  (M ||= (() => {
    return {
      road: new THREE.MeshStandardMaterial({
        map: E.mats.road.map,
        normalMap: E.mats.road.normalMap,
        color: 0x8f8b86,
        roughness: 0.88,
      }),
      lining: new THREE.MeshStandardMaterial({
        color: 0xb9b3a4,
        roughness: 0.62,
        side: THREE.DoubleSide,
        emissive: 0xffc98a,
        emissiveIntensity: 0.1,
      }),
    };
  })());

export function buildValley(E, ch, l) {
  const V = l.valley,
    m = materials(E),
    top = l.iz === V.r,
    k = top ? -1 : 1,
    x0 = l.x - CELL / 2,
    put = (name, make) => named(ch, name, make, 'valley'),
    r = E.rand((l.ix + 500) * 977 + (l.iz + 500) * 31),
    mine = (v) => (top ? v < 0 : v >= 0);
  const add = (g, mat, o = {}) => {
    const q = new THREE.Mesh(g, mat);
    q.receiveShadow = true;
    q.castShadow = !!o.cast && ch.detail;
    ch.group.add(q);
    (ch.own ||= []).push(g);
    return q;
  };
  // ---------- Land ----------
  // Columns 2 m apart. At a tunnel mouth there are two in the same place, below and above; the headwall stands between them.
  const cols = [];
  for (let i = 0; i <= 27; i++) {
    const x = x0 + i * 2,
      u = along(V, x);
    if (Math.abs(Math.abs(u) - PORTAL) < 0.01) cols.push([x, u > 0], [x, u < 0, true]);
    else cols.push([x, Math.abs(u) < PORTAL]);
  }
  const rows = EDGE_V / 2 + 1,
    P = [],
    N = [],
    I = [],
    n = new THREE.Vector3();
  cols.forEach(([x, inside, skip], i) => {
    for (let j = 0; j < rows; j++) {
      const v = k * j * 2,
        h = (a, b) => landY(V, x + a, v + b, inside);
      P.push(x, Math.abs(v) === EDGE_V ? h(0, -k * 0.01) : h(0, 0), V.z + v);
      n.set(h(-1, 0) - h(1, 0), 2, h(0, -1) - h(0, 1)).normalize();
      N.push(n.x, n.y, n.z);
      if (i && j && !skip) {
        const a = (i - 1) * rows + j - 1,
          b = a + rows;
        k > 0 ? I.push(a, a + 1, b, b, a + 1, b + 1) : I.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  });
  {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
    g.setIndex(I);
    add(g, E.mats.ground, { cast: true });
  }
  // ---------- River ----------
  if (top)
    add(
      sheetGeometry(
        Array.from({ length: 28 }, (_, i) => x0 + i * 2),
        Array.from({ length: 33 }, (_, i) => i - 16),
        WATER,
        (x, d) => [x, V.z + riverV(along(V, x)) + d],
        (x, z) => WATER - landY(V, x, z - V.z),
      ),
      E.mats.river,
    );
  // ---------- Winding road ----------
  const at = (x) => {
      const u = along(V, x),
        t = roadTurn(u),
        q = Math.hypot(1, t);
      return { x, u, y: roadY(u), v: roadV(u), z: V.z + roadV(u), tx: 1 / q, tz: t / q, s: x };
    },
    pts = Array.from({ length: 28 }, (_, i) => at(x0 + i * 2)),
    runs = [];
  for (let i = 0; i < 27; i++)
    if (mine((pts[i].v + pts[i + 1].v) / 2)) {
      const last = runs.at(-1);
      if (last && last.at(-1) === i) last.push(i + 1);
      else runs.push([i, i + 1]);
    }
  for (const run of runs) {
    const L = run.map((i) => pts[i]);
    add(strip(L, -5.4, 5.4, 0.004), m.road);
    // The tunnel's vault, swept along the road.
    const deep = L.filter((q) => Math.abs(q.u) <= PORTAL + 0.01);
    if (deep.length > 1) {
      const S = [-5.6, -5.6, -4.4, -2, 2, 4.4, 5.6, 5.6],
        G = [],
        J = [];
      deep.forEach((q, i) =>
        S.forEach((d, j) => {
          G.push(q.x - q.tz * d, q.y + (j === 0 || j === 7 ? -0.3 : roof(Math.abs(d))), q.z + q.tx * d);
          if (i && j) {
            const a = (i - 1) * 8 + j - 1,
              b = a + 8;
            J.push(a, b, a + 1, b, b + 1, a + 1);
          }
        }),
      );
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(G, 3));
      g.setIndex(J);
      g.computeVertexNormals();
      add(g, m.lining);
    }
    for (let j = 1; j < L.length; j++) {
      const a = L[j - 1],
        b = L[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz) + 0.04,
        ry = -Math.atan2(dz, dx),
        rz = Math.atan2(b.y - a.y, len),
        X = (a.x + b.x) / 2,
        Z = (a.z + b.z) / 2,
        Y = (a.y + b.y) / 2,
        u = along(V, X),
        nx = -(a.tz + b.tz) / 2,
        nz = (a.tx + b.tx) / 2,
        i = Math.round((X - 1) / 2),
        inside = Math.abs(u) < PORTAL,
        quay = 216 - Math.abs(u) < JUNCTION + 3;
      const bar = (d, y, w, h, c, mat = 'plain', p = null, long = len) =>
        E.shape(ch, X + nx * d, Y + y, Z + nz * d, long, h, w, c, 'box', mat, p, 0, ry, rz);
      if (!quay) for (const d of [-4.7, 4.7]) bar(d, 0.018, 0.12, 0.014, 0xe3dfd2);
      if (mod(i, 3) < 2) bar(0, 0.02, 0.13, 0.014, 0xe9bb71);
      const drop = Y - landY(V, X, (a.v + b.v) / 2) > 0.9;
      if (drop) {
        bar(0, -0.42, 11.2, 0.78, 0xb6ab98, 'concrete');
        for (const d of [-5.3, 5.3]) bar(d, -0.42, 0.4, 1.0, STONE, 'ashlar');
        if (mod(i, 5) === 0)
          for (const d of [-3.4, 3.4])
            E.shape(
              ch,
              X + nx * d,
              (Y - 0.8 + WATER - 1.6) / 2,
              Z + nz * d,
              1.1,
              Y - 0.8 - WATER + 1.6,
              1.1,
              0xb6ab98,
              'cyl',
              'concrete',
            );
      }
      if (!inside && !quay)
        for (const s of [-1, 1])
          if (drop || Y - landY(V, X + nx * s * 8.5, (a.v + b.v) / 2 + nz * s * 8.5) > 1.1)
            put('rail.' + Math.round(X) + (s < 0 ? 'n' : 's'), () => {
              const d = s * 5.25,
                p = E.part(
                  ch,
                  'Guard rail',
                  X + nx * d,
                  Y + 0.45,
                  Z + nz * d,
                  Math.abs(dx) + 0.1,
                  0.9,
                  Math.abs(dz) + 0.1,
                  0xb9bdc0,
                  { kind: 'prop' },
                );
              bar(d, 0.62, 0.07, 0.3, 0xb9bdc0, 'metal', p);
              E.box(ch, X + nx * d, Y + 0.32, Z + nz * d, 0.12, 0.7, 0.12, STEEL, p, 'metal');
            });
      if (inside) {
        for (const s of [-1, 1]) {
          bar(s * 5.52, 1.25, 0.05, 0.1, 0xffb45c, 'neon');
          bar(s * 5.15, 0.1, 0.7, 0.2, 0x8d877a, 'concrete');
        }
        if (mod(i, 4) === 0) {
          bar(0, 5.18, 0.5, 0.1, 0xffe6c0, 'neon', null, 1.5);
          if (mod(i, 8) === 0) {
            E.addLight(ch, X, Y + 4.6, Z);
            ch.lights.at(-1).deep = true;
          }
        }
      } else if (ch.detail && mod(i, 13) === 4 && !drop && !quay)
        put('lamp.' + Math.round(X), () =>
          raised(ch, Y - 0.15, () => E.lamp(ch, X + nx * 6.4, Z + nz * 6.4, Math.atan2(-nz, -nx))),
        );
    }
  }
  // ---------- Tunnel mouths ----------
  for (const u of [-PORTAL, PORTAL]) {
    const x = V.x0 + u + 432 * Math.round((l.x - V.x0 - u) / 432);
    if (Math.abs(x - l.x) > 27 || x === l.x + 27) continue;
    const out = Math.sign(u);
    for (let v = k * 0.25; Math.abs(v) < EDGE_V; v += k * 0.5) {
      const d = offRoad(u, v),
        over = landY(V, x, v, true),
        under = landY(V, x, v, false);
      if (over - under < 0.3) continue;
      const low = d < 5.6 ? roadY(u) + roof(d) : under - 0.5,
        h = over + 0.7 - low;
      E.box(ch, x + out * 0.25, low + h / 2, V.z + v, 1.1, h, 0.5, STONE, null, 'ashlar');
      E.box(ch, x + out * 0.25, over + 0.78, V.z + v, 1.4, 0.2, 0.5, 0xf0e3c8, null, 'ashlar');
      if ((d > 5.5 && d < 6.3) || d < 5.6)
        E.box(
          ch,
          x + out * 0.45,
          d < 5.6 ? low + 0.3 : roadY(u) + 1.7,
          V.z + v,
          1.0,
          d < 5.6 ? 0.6 : 3.6,
          0.5,
          0xf0e3c8,
          null,
          'ashlar',
        );
    }
    if (mine(roadV(u)))
      E.sign(
        ch,
        'RIVER ROAD TUNNEL',
        x + out * 0.99,
        roadY(u) + 6.25,
        V.z + roadV(u),
        5,
        0.62,
        '#2b2723',
        '#ffdca0',
        (out * Math.PI) / 2,
      );
  }
  // ---------- The street along the edge ----------
  const zs = V.z + k * 51,
    edge = [];
  E.shape(ch, l.x, -0.008, zs, CELL, 0.01, 6, ASPHALT, 'tile', 'road');
  for (let t = -17; t <= 17; t += 7)
    E.box(ch, l.x + t, 0.014, V.z + k * 54, 3.8, 0.015, 0.13, 0xe9bb71, null, 'marking');
  for (let t = -18; t <= 18; t += 4.5)
    E.box(ch, l.x + t, 0.02, V.z + k * (54 - 4.65), 3.8, 0.013, 0.1, 0xcdd3c5, null, 'marking');
  const cross = (s) => bridge(V, s > 0 ? l.ix : l.ix - 1),
    mouth = V.x0 + 216 + 432 * Math.round((l.x - V.x0 - 216) / 432),
    open = k > 0 && Math.abs(mouth - l.x) < CELL;
  const pieces = (a, b, gap) => {
    const L = [[a, b]];
    if (open) {
      const [p, q] = [mouth - gap, mouth + gap];
      return L.flatMap(([a, b]) => [
        [a, Math.min(b, p)],
        [Math.max(a, q), b],
      ]).filter(([a, b]) => b - a > 0.2);
    }
    return L;
  };
  for (const [a, b] of pieces(l.x - (cross(-1) ? 21 : 27), l.x + (cross(1) ? 21 : 27), JUNCTION)) {
    E.box(ch, (a + b) / 2, 0.065, V.z + k * 46, b - a, 0.15, 4, 0xbdb8ae, null, 'pave');
    E.box(ch, (a + b) / 2, 0.07, V.z + k * 47.9, b - a, 0.16, 0.19, 0xe7d6bf, null, 'concrete');
    edge.push([a, b]);
  }
  if (open) {
    const a = Math.max(l.x - 27, mouth - JUNCTION),
      b = Math.min(l.x + 27, mouth + JUNCTION);
    if (b > a) E.shape(ch, (a + b) / 2, 0.026, V.z + 45.4, b - a, 0.01, 5.4, ASPHALT, 'tile', 'road');
  }
  for (const [a, b] of pieces(l.x - (cross(-1) ? 18.4 : 27), l.x + (cross(1) ? 18.4 : 27), JUNCTION + 0.6)) {
    const c = Math.ceil((b - a) / 3);
    for (let i = 0; i < c; i++) {
      const w = (b - a) / c,
        x = a + w * (i + 0.5);
      if (Math.abs(x - l.x) < 1.7) continue;
      put('fence.' + Math.round(x * 2), () => {
        const p = E.part(ch, 'Railing', x, 0.7, V.z + k * 44.1, w, 1.12, 0.12, STEEL, { kind: 'prop' });
        E.box(ch, x, 1.2, V.z + k * 44.1, w, 0.07, 0.1, STEEL, p, 'metal');
        E.box(ch, x, 0.35, V.z + k * 44.1, w, 0.05, 0.06, STEEL, p, 'metal');
        E.box(ch, x - w / 2, 0.66, V.z + k * 44.1, 0.1, 1.12, 0.1, STEEL, p, 'metal');
        for (let t = 0.3; t < w; t += 0.3)
          E.box(ch, x - w / 2 + t, 0.76, V.z + k * 44.1, 0.03, 0.84, 0.03, STEEL, p, 'metal');
      });
    }
  }
  // Steps down to the river through a gap in the railing.
  if (!open || Math.abs(l.x - mouth) > JUNCTION + 3)
    for (let i = 0; i < 26; i++) {
      const v = k * (43.8 - i * 0.4),
        y = landY(V, l.x, v);
      if ((i > 3 && y < -6.2) || offRoad(along(V, l.x), v) < 6) break;
      E.box(ch, l.x, y - 0.1, V.z + v, 3, 0.34, 0.44, 0xc9bda5, null, 'concrete');
    }
  if (ch.detail) {
    for (const s of [-1, 1])
      if (edge.some(([a, b]) => l.x + s * 13 > a + 1 && l.x + s * 13 < b - 1))
        put('lamp.edge' + s, () => E.lamp(ch, l.x + s * 13, V.z + k * 46.9, (k * Math.PI) / 2));
    for (const s of [-1, 1]) if (cross(s)) put('signal' + s, () => E.traffic(ch, l.x + s * 17.7, V.z + k * 47.3, s, k));
  }
  // ---------- Street bridges ----------
  // Each block builds the half of the bridge on its side: s is the side of the block it is on, f(d) is d metres from the middle of the street.
  for (const s of [-1, 1]) {
    const kind = cross(s);
    if (!kind) continue;
    const X = l.x + s * 27,
      f = (d) => X - s * d,
      name = s < 0 ? 'w' : 'e';
    for (let i = 0; i < 16; i++) {
      const v = k * (i * 3 + 1.5),
        a = deckY(v - 1.5),
        b = deckY(v + 1.5),
        y = (a + b) / 2,
        rx = -Math.atan2(b - a, 3),
        z = V.z + v,
        bar = (d, h, w, t, c, mat, p = null, long = 3.03) =>
          E.shape(ch, f(d), y + h, z, w, t, long, c, 'box', mat, p, rx);
      bar(3, -0.25, 6, 0.5, ASPHALT, 'road');
      bar(7.2, -0.09, 2.4, 0.44, 0xbdb8ae, 'pave');
      bar(6.08, -0.08, 0.18, 0.44, 0xe7d6bf, 'concrete');
      bar(
        8.25,
        -0.5,
        0.4,
        1.35,
        kind === 'arch' ? RED : kind === 'stone' ? STONE : WHITE,
        kind === 'stone' ? 'ashlar' : 'metal',
      );
      if (i % 2) bar(0.0, 0.012, 0.13, 0.012, 0xe9bb71, 'marking', null, 2.2);
      if (i % 2) bar(4.65, 0.012, 0.1, 0.012, 0xcdd3c5, 'marking', null, 2.2);
      put('bridge.' + name + i, () => {
        const p = E.part(ch, 'Bridge railing', f(8.25), y + 0.65, z, 0.25, 1.25, 3, STEEL, { kind: 'prop' });
        if (kind === 'stone') {
          bar(8.25, 0.55, 0.34, 0.95, STONE, 'ashlar', p);
          bar(8.25, 1.08, 0.5, 0.14, 0xf0e3c8, 'ashlar', p);
        } else {
          for (const h of [0.45, 0.8, 1.2]) bar(8.25, h, 0.07, 0.06, kind === 'arch' ? RED : WHITE, 'metal', p);
          for (const t of [-1.4, 0])
            E.box(ch, f(8.25), y + 0.65, z + t, 0.09, 1.2, 0.09, kind === 'arch' ? RED : WHITE, p, 'metal');
        }
      });
      if (ch.detail && i % 5 === 2)
        put('bridge.lamp.' + name + i, () => raised(ch, y + 0.02, () => E.lamp(ch, f(7.6), z, s > 0 ? 0 : Math.PI)));
    }
    if (kind === 'arch')
      put('bridge.arch.' + name, () => {
        const p = E.part(ch, 'Bridge arch', f(8.3), 7, V.z + k * 24, 0.6, 13, 42, RED, {
            solid: false,
            kind: 'landmark',
          }),
          h = (v) => deckY(v) + 12.5 * (1 - (v / 45) ** 2);
        for (let i = 0; i < 15; i++) {
          const v = k * (i * 3 + 1.5),
            a = h(v - 1.5),
            b = h(v + 1.5),
            y = (a + b) / 2;
          E.shape(
            ch,
            f(8.3),
            y,
            V.z + v,
            0.65,
            0.8,
            Math.hypot(3, b - a) + 0.1,
            RED,
            'box',
            'metal',
            p,
            -Math.atan2(b - a, 3),
          );
          if (y - deckY(v) > 2)
            E.box(ch, f(8.3), (y + deckY(v)) / 2, V.z + v, 0.09, y - deckY(v), 0.09, RED, p, 'metal');
          if (i % 3 === 0 && y > 6.5) E.box(ch, f(4.15), y, V.z + v, 8.3, 0.4, 0.4, RED, p, 'metal');
        }
      });
    if (kind === 'cable')
      put('bridge.pylon.' + name, () => {
        const v = k * 22,
          z = V.z + v,
          p = E.part(ch, 'Bridge pylon', f(8.9), 8, z, 1.1, 34, 1.5, WHITE, { kind: 'landmark' });
        E.box(ch, f(8.9), 7, z, 1.0, 36, 1.4, WHITE, p, 'paint');
        E.box(ch, f(4.45), 22, z, 8.9, 1.1, 1.0, WHITE, p, 'paint');
        E.box(ch, f(4.45), 14, z, 8.9, 0.7, 0.8, WHITE, p, 'paint');
        E.shape(ch, f(8.9), 25.4, z, 0.5, 0.5, 0.5, 0xff3a28, 'ball', 'neon', p);
        for (const t of [-1, 1])
          for (let i = 1; i <= 6; i++) {
            const d = t * i * 3.5,
              w = v + d;
            if (Math.abs(w) > 46) continue;
            const y0 = deckY(w) + 0.2,
              y1 = 24 - (6 - i) * 1.5,
              L = Math.hypot(d, y1 - y0);
            E.shape(
              ch,
              f(8.5),
              (y0 + y1) / 2,
              z + d / 2,
              0.07,
              0.07,
              L,
              0xdfe4e6,
              'box',
              'metal',
              p,
              Math.atan2(y1 - y0, d),
            );
          }
      });
  }
  // ---------- A jetty to fish from ----------
  buildJetty(E, ch, put);
  // ---------- What grows and lies there ----------
  for (let i = 0; i < 30; i++) {
    const x = l.x + (r() - 0.5) * 50,
      v = k * r() * 42,
      s = r(),
      t = r(),
      u = along(V, x),
      near = Math.min(Math.abs(x - l.x - 27), Math.abs(x - l.x + 27)),
      bank = Math.abs(v - riverV(u));
    if (
      offRoad(u, v) < 8.5 ||
      bank < 10.5 ||
      Math.abs(x - l.x) < 3.5 ||
      near < 12 ||
      Math.abs(Math.abs(u) - PORTAL) < 5
    )
      continue;
    const y = landY(V, x, v),
      z = V.z + v;
    if (bank < 15) {
      for (let j = 0; j < 3; j++)
        E.shape(
          ch,
          x + j * 0.7,
          y + 0.4,
          z + (j % 2) * 0.8,
          1.1,
          1.5,
          1.1,
          [0x5f7a3a, 0x78894a, 0x4d6b38][j],
          'sphere',
          'leaf',
        );
      continue;
    }
    if (i < 16)
      put('tree.' + i, () =>
        raised(ch, y - 0.3, () =>
          E.tree(ch, x, z, 0.75 + s * 0.6, t < 0.2 ? 'maple' : t < 0.4 ? 'pine' : t < 0.55 ? 'autumn' : 'broad'),
        ),
      );
    else
      E.shape(
        ch,
        x,
        y + 0.1,
        z,
        1 + s * 2,
        0.7 + s * 1.3,
        1 + t * 2,
        0x8d8272,
        'sphere',
        'concrete',
        null,
        s,
        t * 6,
        t,
      );
  }
}

// ---------- What moves ----------
const rnd = (a, b) => a + Math.random() * (b - a),
  COLORS = [0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a, 0x3f6f8c];
export class Valley {
  constructor(E) {
    this.E = E;
    this.wait = 0;
    this.boats = [0, 1, 2].map((i) => {
      const g = new THREE.Group(),
        put = (geo, mat, x, y, z, w, h, d, c) => {
          const q = new THREE.Mesh(E.geo[geo], E.mats[mat].clone());
          if (mat === 'neon' || mat === 'warm') q.material.onBeforeCompile = E.mats[mat].onBeforeCompile;
          q.material.color.set(c);
          q.material.emissive?.set(mat === 'warm' ? 0xffa548 : mat === 'neon' ? c : 0);
          q.position.set(x, y, z);
          q.scale.set(w, h, d);
          q.castShadow = false;
          g.add(q);
        };
      const c = [0x8c2f28, 0x2f5f7a, 0x3f6a4a][i];
      put('box', 'paint', 0, 0.35, 0, 11, 1.0, 3.4, c);
      put('box', 'paint', 5.9, 0.5, 0, 1.4, 0.9, 2.2, c);
      put('box', 'planks', 0, 0.88, 0, 10.6, 0.08, 3.0, 0xa58a62);
      put('box', 'paint', -2.6, 1.7, 0, 4, 1.6, 2.4, 0xefe8d8);
      put('box', 'warm', -2.6, 1.85, 0, 4.04, 0.6, 2.44, 0xffd9a0);
      put('box', 'paint', -2.6, 2.55, 0, 4.4, 0.12, 2.8, c);
      put('ball', 'neon', 5.6, 1.5, 0, 0.25, 0.25, 0.25, 0xfff2d0);
      put('cyl', 'metal', 5.6, 1.1, 0, 0.08, 0.9, 0.08, 0x3b4448);
      for (let k = 0; k < 3; k++) put('box', 'planks', 1 + k * 1.4, 1.3, ((k % 2) - 0.5) * 0.9, 1, 0.8, 1, 0xb38b66);
      g.visible = false;
      E.scene.add(g);
      return g;
    });
  }
  // The valley the player is in or beside, if any.
  near() {
    const z = this.E.player.z,
      i = Math.floor(z / CELL + 0.5);
    for (const d of [0, 1, -1, 2, -2]) {
      const V = valleyOf(i + d);
      if (V && Math.abs(z - V.z) < 130) return V;
    }
    return null;
  }
  update(dt, t) {
    const E = this.E,
      pl = E.player,
      V = this.near();
    this.boats.forEach((g, i) => {
      g.visible = !!V;
      if (!V) {
        WAKES[i].x = 1e6;
        return;
      }
      const s = t * 2.4,
        n = Math.round((pl.x - s - i * 150) / 450),
        x = s + i * 150 + n * 450,
        u = along(V, x),
        a = riverV(u + 1) - riverV(u - 1);
      g.position.set(x, WATER + Math.sin(t * 1.1 + i) * 0.05, V.z + riverV(u) + (i - 1) * 2.5);
      {
        const q = Math.hypot(2, a);
        WAKES[i].set(x, g.position.z, 2 / q, a / q);
      }
      g.rotation.set(Math.sin(t * 0.9 + i) * 0.012, -Math.atan2(a, 2), 0);
    });
    if ((this.wait -= dt) > 0 || !V) return;
    this.wait = 0.5;
    const life = E.life,
      mineN = life.cars.filter((c) => c.way).length,
      want = (life.hour > 6.5 && life.hour < 22 ? 11 : 5) * (E.lowQuality() ? 0.6 : 1);
    for (let i = 0; i < 4 && mineN < want; i++) this.spawn(V);
  }
  spawn(V) {
    const E = this.E,
      pl = E.player,
      cars = E.life.cars,
      dir = Math.random() < 0.5 ? 1 : -1,
      x = pl.x + (Math.random() < 0.5 ? -1 : 1) * rnd(this.ready === V.r ? 85 : 30, 130),
      q = Math.random(),
      type = q < 0.32 ? 'sedan' : q < 0.52 ? 'hatch' : q < 0.74 ? 'suv' : q < 0.86 ? 'pickup' : 'van';
    if (
      cars.filter((c) => c.type === type).length >= 15 ||
      cars.some((c) => c.way && c.dir === dir && Math.abs(c.u - x) < 16)
    )
      return;
    const c = {
      type,
      way: V,
      dir,
      u: x,
      v: 9,
      cruise: rnd(10, 14),
      L: VEHICLES[type].L,
      W: VEHICLES[type].W,
      color: new THREE.Color(COLORS[Math.floor(Math.random() * COLORS.length)]),
      stuck: 0,
      pitch: 0,
      slope: 0,
      brake: false,
      turn: null,
      honk: 0,
    };
    this.place(c);
    if (Math.hypot(c.x - pl.x, c.z - pl.z) < 20) return;
    cars.push(c);
    if (cars.filter((c) => c.way).length >= 5) this.ready = V.r;
  }
  // c.u is the car's place along the road; it keeps to the right of the middle.
  place(c) {
    const V = c.way,
      u = along(V, c.u),
      t = roadTurn(u),
      q = Math.hypot(1, t),
      d = c.dir * 2.5;
    c.x = c.u - (t / q) * d;
    c.z = V.z + roadV(u) + d / q;
    c.y = roadY(u);
    c.yaw = Math.atan2(-c.dir, -t * c.dir);
    c.slope = Math.atan((roadY(along(V, c.u + c.dir)) - roadY(along(V, c.u - c.dir))) / 2 / q);
  }
  drive(c, dt, obstacles) {
    let gap = 1e3,
      lead = c.cruise;
    const q = Math.hypot(1, roadTurn(along(c.way, c.u)));
    for (const o of this.E.life.cars)
      if (o !== c && o.way === c.way && o.dir === c.dir) {
        const g = (o.u - c.u) * c.dir * q - (o.L + c.L) / 2;
        if (g > -c.L && g < gap) {
          gap = g;
          lead = o.v;
        }
      }
    const fx = -Math.sin(c.yaw),
      fz = -Math.cos(c.yaw);
    for (const o of obstacles) {
      if (Math.abs((o.y || 0) - c.y) > 2) continue;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * fx + dz * fz;
      if (f <= 0 || f > 34 || Math.abs(dx * -fz + dz * fx) > c.W / 2 + o.r + 0.3) continue;
      const g = f - c.L / 2 - o.r;
      if (g < gap) {
        gap = g;
        lead = 0;
      }
    }
    const want = 2 + c.v * 1.0 + Math.max(0, (c.v * (c.v - lead)) / 5.6),
      a = Math.max(
        -8.5,
        Math.min(2.4, 2.4 * (1 - (c.v / c.cruise) ** 4 - (gap < 900 ? (want / Math.max(0.3, gap)) ** 2 : 0))),
      );
    c.v = Math.max(0, c.v + a * dt);
    c.brake = a < -0.7 || c.v < 0.3;
    c.stuck = c.v < 0.25 ? c.stuck + dt : 0;
    c.u += (c.dir * c.v * dt) / q;
    this.place(c);
  }
}
