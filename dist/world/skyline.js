// The city beyond the loaded blocks: simple houses from the same plans, out to where the haze takes them. What lies behind them is painted on the sky (SKY_F in gfx.js).
import * as THREE from '../vendor/three/three.module.min.js';

export const VIEW = 7,
  FAR = 11; // how many blocks to see on foot, and from the hat of Upper Management
// The boxes a building is made of from afar, like simpleBuilding() in facade.js: [height of the foot, height, how wide]. Tall glass towers step back twice.
export function boxes(style, n, GF, FH) {
  const h = GF + (n - 1) * FH;
  if (style !== 'glass' || n < 7) return [[0, h, 1]];
  const base = GF + (Math.floor(n * 0.54) - 1) * FH,
    top = FH * 2;
  return [
    [0, base, 1],
    [base, h - base - top, 0.83],
    [h - top, top, 0.64],
  ];
}
// Which blocks to draw: those around (cx, cz) that are not loaded.
export function ring(cx, cz, view, loaded) {
  const out = [];
  for (let i = cx - view; i <= cx + view; i++)
    for (let j = cz - view; j <= cz + view; j++)
      if (Math.hypot(i - cx, j - cz) <= view + 0.4 && !loaded(i, j)) out.push([i, j]);
  return out;
}

const STYLES = ['stone', 'loft', 'color', 'garden', 'industrial', 'glass'],
  MOST = 700;
export class Skyline {
  // E: CELL, GF, FH, mats, scene, chunks, layoutAt(x, z), groundAt(), pending(), roofColor(b), roof (the prism).
  constructor(E) {
    this.E = E;
    const { CELL } = E,
      c = document.createElement('canvas'),
      n = (c.width = c.height = 256),
      g = c.getContext('2d'),
      r = (6 / CELL) * n;
    g.fillStyle = '#74777a';
    g.fillRect(0, 0, n, n);
    g.fillStyle = '#ffffff';
    g.fillRect(r, r, n - 2 * r, n - 2 * r);
    // The streets along the edges, with their lines.
    g.fillStyle = '#c9b27a';
    for (let i = 0; i < n; i += 16)
      for (const k of [0, n - 1]) {
        g.fillRect(i, k, 9, 1);
        g.fillRect(k, i, 1, 9);
      }
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    const box = new THREE.BoxGeometry(1, 1, 1),
      mk = (geo, mat, count) => {
        const m = new THREE.InstancedMesh(geo, mat, count);
        m.frustumCulled = false;
        m.count = 0;
        m.setColorAt(0, new THREE.Color(1, 1, 1));
        this.group.add(m);
        return m;
      };
    this.group = new THREE.Group();
    this.group.name = 'Skyline';
    this.tiles = mk(
      new THREE.PlaneGeometry(CELL, CELL).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ map, roughness: 0.95 }),
      (FAR * 2 + 1) ** 2,
    );
    this.houses = Object.fromEntries(STYLES.map((s) => [s, mk(box, E.mats['far' + s], MOST)]));
    this.tops = mk(box, E.mats.gravel, MOST * 3);
    this.roofs = mk(E.roof, E.mats.roof, MOST);
    this.group.visible = false;
    E.scene.add(this.group);
  }
  show(on, x, z, view = VIEW) {
    this.group.visible = on;
    if (!on) return;
    const E = this.E,
      { CELL, GF, FH } = E,
      cx = Math.round(x / CELL),
      cz = Math.round(z / CELL);
    // While blocks are being built, look again now and then only.
    const key = [cx, cz, view, E.chunks.size, E.pending(), E.seed()].join();
    if (key === this.key || (E.pending() && this.wait-- > 0 && this.at === cx + ',' + cz + ',' + view)) return;
    this.key = key;
    this.at = cx + ',' + cz + ',' + view;
    this.wait = 20;
    const m = new THREE.Matrix4(),
      c = new THREE.Color(),
      all = [this.tiles, this.tops, this.roofs, ...Object.values(this.houses)];
    for (const q of all) q.count = 0;
    const put = (q, x, y, z, w, h, d, col) => {
      if (q.count >= q.instanceMatrix.count) return;
      m.makeScale(w, h, d).setPosition(x, y, z);
      q.setMatrixAt(q.count, m);
      q.setColorAt(q.count++, c.set(col));
    };
    for (const [i, j] of ring(cx, cz, view, (i, j) => E.chunks.has(i + ',' + j))) {
      const X = i * CELL,
        Z = j * CELL,
        l = E.layoutAt(X, Z),
        hill = l.estate || l.embassy;
      put(
        this.tiles,
        X,
        hill ? Math.max(-0.1, E.groundAt(X, Z, 90) - 1) : -0.1,
        Z,
        1,
        1,
        1,
        l.park || l.valley || hill ? 0x5f7d45 : 0xbeb8a7,
      );
      if (hill) continue;
      // No street on this side: cover the painted one.
      for (const s in l.sides || {}) {
        const a = s === 'e' ? 1 : s === 'w' ? -1 : 0,
          b = s === 's' ? 1 : s === 'n' ? -1 : 0,
          k = l.sides[s].kind;
        put(
          this.tops,
          X + a * 24,
          -0.07,
          Z + b * 24,
          a ? 6.1 : 42,
          0.08,
          a ? 42 : 6.1,
          k === 'green' ? 0x7d9a58 : k === 'stadium' ? 0x7fa955 : k === 'parking' || k === 'fuel' ? 0x74777a : 0xbeb8a7,
        );
      }
      for (const b of l.bs || []) {
        const q = this.houses[b.style];
        if (!q) continue;
        const L = boxes(b.style, b.n, GF, FH);
        let h = 0,
          k = 1;
        for (const [y, t, w] of L) {
          put(q, b.x, 0.13 + y + t / 2, b.z, b.w * w, t, b.d * w, b.style === 'glass' ? b.trim : b.color);
          h = y + t;
          k = w;
        }
        if (b.style === 'garden') put(this.roofs, b.x, h + 1.6, b.z, b.w + 1.1, 3, b.d + 1.2, E.roofColor(b));
        else {
          put(this.tops, b.x, h + 0.33, b.z, b.w * k + 0.5, 0.5, b.d * k + 0.5, b.trim ?? 0x9a9a98);
          if (b.n >= 4)
            put(this.tops, b.x - b.w * 0.12, h + 1.3, b.z - b.d * 0.16, b.w * 0.36, 1.8, b.d * 0.3, b.trim ?? 0x9a9a98);
        }
      }
    }
    for (const q of all) {
      q.visible = q.count > 0;
      q.instanceMatrix.needsUpdate = true;
      q.instanceColor.needsUpdate = true;
    }
  }
}
