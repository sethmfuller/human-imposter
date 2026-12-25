// Money: what the player carries, the safe in the embassy, and the banks to steal it from.
// Wallet is pure and tested in tests/. fortify() turns the back room of a bank into a vault, safeDoor() builds the player's safe,
// and Heist connects both to the running game through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';

const KEY = 'human-imposter-money-v1',
  $ = (id) => document.getElementById(id);
const CRACK = 9; // seconds to open a vault by its lock
const WARNING = 12,
  RING = 30,
  SQUAD = 7; // an alarm: seconds until wardens come, seconds it rings, and how many of them
const NEAR_ALARM = 60,
  CAMERA_RANGE = 16,
  PER_BUNDLE = 1000; // metres, metres, and money per bundle seen in the safe
const WHEEL = 1.15; // seconds for the wheel of a steel door to spin
const WITHDRAW = 5000; // money taken out of the safe at a time
export const dollars = (n) => '$' + n.toLocaleString('en-US');

export class Wallet {
  // Old or damaged saves have no usable amounts: those start empty.
  constructor(o) {
    const n = (v) => (Number.isSafeInteger(v) && v > 0 ? v : 0);
    this.cash = n(o?.cash);
    this.safe = n(o?.safe);
  }
  earn(n) {
    this.cash += n;
  }
  deposit() {
    const n = this.cash;
    this.safe += n;
    this.cash = 0;
    return n;
  }
  spend(n) {
    if (n > this.cash) return false;
    this.cash -= n;
    return true;
  }
  // Takes up to n out of the safe; returns how much that was.
  withdraw(n) {
    const k = Math.min(n, this.safe);
    this.safe -= k;
    this.cash += k;
    return k;
  }
  // Being caught costs what the player carries, never what is in the safe.
  // keep: the part a good lawyer gets back.
  lose(keep = 0) {
    const n = Math.ceil(this.cash * (1 - keep));
    this.cash -= n;
    return n;
  }
  // Bills of the embassy are paid from the safe first.
  settle(n) {
    if (n > this.cash + this.safe) return false;
    const k = Math.min(n, this.safe);
    this.safe -= k;
    this.cash -= n - k;
    return true;
  }
}

// ---------- Hinged steel doors ----------
// A leaf whose pieces are entries of part p. Each piece: [geometry, distance from the hinge, height, distance out, width, height, depth, colour, material, turn about x, turn about z].
// yaw 0: the leaf runs east from the hinge and opens south. yaw PI: it runs west and opens north.
function hinged(E, ch, p, [x, y, z], yaw, pieces) {
  const o = {
    p,
    x,
    y,
    z,
    yaw,
    t: 0,
    w: 0,
    open: false,
    vault: true,
    leaves: pieces.map(([g, q, h, d, sx, sy, sz, c, m, rx = 0, rz = 0, moves]) => ({
      moves,
      at: new THREE.Vector3(q, h, d),
      size: new THREE.Vector3(sx, sy, sz),
      turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz)),
      e: E.shape(ch, x, y, z, sx, sy, sz, c, g === 'box' ? 'door' : g, m, p),
    })),
  };
  swing(E, o);
  return o;
}
const TAU = Math.PI * 2,
  SPINS = 2.25,
  OUT = new THREE.Vector3(0, 0, 1),
  W = new THREE.Quaternion(),
  clamp = (v) => Math.max(0, Math.min(1, v)),
  ease = (v) => v * v * (3 - 2 * v); // turns of the wheel
const UP = new THREE.Vector3(0, 1, 0),
  R = new THREE.Quaternion(),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3();
function swing(E, o) {
  R.setFromAxisAngle(UP, o.yaw - o.t * o.t * (3 - 2 * o.t) * 1.85);
  const a = -ease(o.w) * SPINS * TAU + (o.dial || 0);
  for (const l of o.leaves) {
    P.copy(l.at);
    Q.copy(l.turn);
    // The wheel turns about its middle, and the bolts slide into the door.
    if (l.moves?.length) {
      const [u, v] = l.moves;
      W.setFromAxisAngle(OUT, a);
      P.x -= u;
      P.y -= v;
      P.applyQuaternion(W);
      P.x += u;
      P.y += v;
      Q.premultiply(W);
    } else if (l.moves === 'bolt') P.x -= 0.13 * ease(clamp((o.w - 0.75) / 0.25));
    P.applyQuaternion(R);
    P.x += o.x;
    P.y += o.y;
    P.z += o.z;
    l.e.matrix.compose(P, Q.premultiply(R), l.size);
    E.place(l.e);
  }
}
// Opening: the wheel spins, the bolts slide back, and only then does the door swing. Shutting is the same the other way round.
// Moves door o on by dt seconds and returns the sounds that start in that time. spin, swing: seconds for each.
export function work(o, dt, spin, swing) {
  const was = [o.w, o.t],
    out = [];
  if (o.open) {
    if (o.w < 1) {
      o.w = Math.min(1, o.w + dt / spin);
      if (was[0] === 0) out.push('safeWheel');
      if (was[0] < 0.75 && o.w >= 0.75) out.push('safeBolt');
    } else if (o.t < 1) {
      o.t = Math.min(1, o.t + dt / swing);
      if (was[1] === 0) out.push('safeSwing');
    }
  } else if (o.t > 0) {
    o.t = Math.max(0, o.t - dt / swing);
    if (was[1] === 1) out.push('safeSwing');
    if (o.t === 0) out.push('safeShut');
  } else if (o.w > 0) {
    o.w = Math.max(0, o.w - dt / spin);
    if (was[0] === 1) out.push('safeWheel');
  }
  return out;
}
// Plain colours: polished metal reflects the dark room and turns black. Wheel, rim and hub, the same on every steel door. q: middle of the leaf, h: height of the wheel, d: its face.
const wheel = (q, h, d, s = 1) => [
  ['cyl', q, h, d + 0.02, 0.92 * s, 0.05, 0.92 * s, 0xb9a064, 'plain', Math.PI / 2],
  ['cyl', q, h, d + 0.05, 0.78 * s, 0.05, 0.78 * s, 0x7d858a, 'plain', Math.PI / 2],
  ['cyl', q, h, d + 0.12, 0.13 * s, 0.14, 0.13 * s, 0xd9dcde, 'plain', Math.PI / 2],
  ...[0, 1, 2].map((i) => [
    'box',
    q,
    h,
    d + 0.16,
    0.62 * s,
    0.045,
    0.045,
    0xd9dcde,
    'plain',
    0,
    (i * Math.PI) / 3,
    [q, h],
  ]),
  // Grips at the ends of the spokes; one is red, so that the turning shows.
  ...[0, 1, 2, 3, 4, 5].map((i) => [
    'ball',
    q + Math.cos((i * Math.PI) / 3) * 0.33 * s,
    h + Math.sin((i * Math.PI) / 3) * 0.33 * s,
    d + 0.17,
    0.095 * s,
    0.095 * s,
    0.095 * s,
    i ? 0x2b2f32 : 0xc23a2c,
    'plain',
    0,
    0,
    [q, h],
  ]),
];
const bundle = (E, ch, p, x, y, z, gold) =>
  gold
    ? [E.shape(ch, x, y + 0.04, z, 0.2, 0.08, 0.3, 0xe0b04a, 'box', 'plain', p)]
    : [
        E.shape(ch, x, y + 0.045, z, 0.2, 0.09, 0.32, 0x6f9a63, 'box', 'plain', p),
        E.shape(ch, x, y + 0.045, z, 0.205, 0.094, 0.08, 0xf0e8cc, 'box', 'plain', p),
      ];

// ---------- The bank ----------
// Called by furnish() for the ground floor of a bank. v: the wall between hall and back room; u0: the doorway in it. All relative to the building.
// Its parts have their own names, so the rest of the bank keeps its saved damage.
export function fortify(E, ch, b, { y, h, hw, hd, v, u0, spots }) {
  const ns = ch.ns,
    count = ch.nsCount;
  ch.ns = 'vault' + ch.buildings.indexOf(b) + '.';
  ch.nsCount = 0;
  const H = h - 0.27,
    STEEL = 0x747d83,
    V = (b.vault = { key: ch.key + ':' + b.i, b, ch, y, hw, hd, v, u0, shell: [], loot: [], cams: [] }),
    opt = { b, level: 0, kind: 'furniture' };
  const plate = (u, w, lo, hi, z, d) => {
    const p = E.part(ch, 'Vault wall', b.x + u, y + (lo + hi) / 2, b.z + z, w, hi - lo, d, STEEL, opt);
    E.box(ch, p.x, p.y, p.z, w, hi - lo, d, STEEL, p, 'metal');
    const along = w > d,
      n = Math.floor((along ? w : d) / 1.4);
    for (let i = 1; i <= n; i++) {
      const t = (i / (n + 1) - 0.5) * (along ? w : d);
      E.box(
        ch,
        p.x + (along ? t : 0),
        p.y,
        p.z + (along ? 0 : t),
        along ? 0.07 : w + 0.03,
        hi - lo,
        along ? d + 0.03 : 0.07,
        0x545c61,
        p,
        'metal',
      );
    }
    V.shell.push(p);
  };
  const back = -hd + 0.05,
    front = v - 0.12,
    mid = (back + front) / 2,
    deep = front - back;
  plate(0, 2 * hw, 0, H, back, 0.1);
  for (const k of [-1, 1]) plate(k * (hw - 0.05), 0.1, 0, H, mid, deep - 0.12);
  plate((-hw + u0 - 0.6) / 2, u0 - 0.6 + hw, 0, H, front, 0.1);
  plate((hw + u0 + 0.6) / 2, hw - u0 - 0.6, 0, H, front, 0.1);
  plate(u0, 1.2, 2.2, H, front, 0.1);
  E.shape(ch, b.x, y + 0.02, b.z + mid, 2 * hw - 0.2, 1, deep - 0.1, 0x596268, 'plane', 'metal');
  // The door, on the side of the hall. Its box stops being solid once it stands open.
  const D = (V.door = E.part(ch, 'Vault door', b.x + u0, y + 1.15, b.z + v + 0.18, 1.34, 2.3, 0.22, 0x9aa2a6, opt)),
    swingX = b.x + u0 - 0.66;
  V.shell.push(D);
  for (const k of [-0.75, 1.75])
    E.shape(ch, swingX - 0.03, y + 1.15 + k * 0.42, b.z + v + 0.2, 0.12, 0.34, 0.12, 0xb9a064, 'cyl', 'plain', D);
  V.leaf = hinged(E, ch, D, [swingX, y, b.z + v + 0.18], 0, [
    ['box', 0.66, 1.15, 0, 1.32, 2.28, 0.2, 0x9aa2a6, 'metal'],
    ['box', 0.66, 1.15, 0.11, 1.16, 2.1, 0.03, 0x858e93, 'metal'],
    ...wheel(0.66, 1.2, 0.12),
    ...[0.35, 0.9, 1.45, 2].map((q) => ['cyl', 1.3, q, 0, 0.07, 0.16, 0.07, 0xd9dcde, 'plain', 0, Math.PI / 2, 'bolt']),
  ]);
  D.collider.door = V.leaf;
  E.sign(ch, 'VAULT', b.x + u0, y + 2.52, b.z + v + 0.1, 1.1, 0.28, '#173a2c', '#e9cf8a', 0, D);
  // Racks of money along the back.
  const r = E.rand(b.seed + 77),
    n = Math.max(3, Math.min(6, Math.floor((2 * hw - 0.6) / 1.75)));
  for (let i = 0; i < n; i++) {
    const u = b.x + ((i - (n - 1) / 2) * (2 * hw - 0.7)) / n,
      z = b.z + back + 0.38,
      p = E.part(ch, 'Cash rack', u, y + 0.8, z, 1.5, 1.6, 0.55, 0x3b4347, opt),
      L = { i, p, amount: 2000 + 500 * Math.floor(r() * 9), entries: [] };
    p.loot = true;
    for (const a of [-0.72, 0.72])
      for (const c of [-0.24, 0.24]) E.box(ch, u + a, y + 0.8, z + c, 0.05, 1.6, 0.05, 0x3b4347, p, 'metal');
    for (let s = 0; s < 3; s++) {
      const at = y + 0.22 + s * 0.52;
      E.box(ch, u, at, z, 1.5, 0.04, 0.55, 0x596268, p, 'metal');
      for (let k = 0; k < 10; k++)
        L.entries.push(
          ...bundle(E, ch, p, u - 0.56 + (k % 5) * 0.28, at + 0.02 + (k > 4 ? (s ? 0.09 : 0.08) : 0), z, !s),
        );
    }
    V.loot.push(L);
  }
  // Cameras: a glass dome each. A shot through the glass blinds one.
  const cam = (u, z, yaw) => {
    const x = b.x + u,
      Z = b.z + z,
      Y = y + H - 0.02,
      p = E.part(ch, 'Security camera', x, Y - 0.16, Z, 0.34, 0.32, 0.34, 0xe8e6de, opt);
    E.shape(ch, x, Y - 0.04, Z, 0.34, 0.08, 0.34, 0xe8e6de, 'cyl', 'plain', p);
    E.shape(ch, x, Y - 0.17, Z, 0.17, 0.17, 0.17, 0x15181b, 'ball', 'plain', p);
    E.shape(
      ch,
      x + Math.sin(yaw) * 0.08,
      Y - 0.19,
      Z + Math.cos(yaw) * 0.08,
      0.05,
      0.05,
      0.05,
      0xff2a18,
      'ball',
      'neon',
      p,
    );
    E.box(ch, x, Y - 0.19, Z, 0.31, 0.22, 0.31, 0xdfeff2, p, 'glass');
    V.cams.push({ p, x, y: Y - 0.2, z: Z, yaw });
  };
  const s = b.doors.find((q) => q.side === 's'),
    du = s ? s.x - b.x : 0;
  cam(u0 + 1.5, v + 0.45, 0);
  cam(du - 1.9, hd - 0.35, Math.PI);
  cam(hw - 0.35, (v + hd) / 2, -Math.PI / 2);
  // Wardens stand guard day and night.
  const post = (u, z, yaw) =>
    spots.push({
      x: b.x + u,
      y,
      z: b.z + z,
      ax: b.x + u,
      az: b.z + z,
      yaw,
      act: 'guard',
      h: 0,
      staff: true,
      role: 'Warden',
      b,
      f: 0,
      used: null,
    });
  post(u0 - 1.5, v + 1.5, 0);
  post(du + 1.9, hd - 1.1, Math.PI);
  for (const q of spots) if (q.role === 'Warden') q.guard = true;
  ch.ns = ns;
  ch.nsCount = count;
  E.heist.adopt(V);
}

// ---------- The safe in the embassy ----------
// p: its part, 2.8 wide, 2.6 high and .6 deep, facing north. y: the floor.
export function buildSafe(E, ch, p, y) {
  const { x, z } = p,
    B = (dx, dy, dz, w, h, d, c, m = 'metal') => E.box(ch, x + dx, y + dy, z + dz, w, h, d, c, p, m),
    S = 0x4c555b,
    safe = (ch.safe = { p, bundles: [] });
  for (const k of [-1, 1]) B(k * 1.09, 1.3, 0, 0.62, 2.6, 0.6, S);
  B(0, 0.15, 0, 1.56, 0.3, 0.6, S);
  B(0, 2.4, 0, 1.56, 0.4, 0.6, S);
  B(0, 1.25, 0.27, 1.56, 1.9, 0.05, 0x2c3338);
  // The top shelf fills first: the panel covers the lower ones.
  for (let s = 0; s < 4; s++) {
    const at = 0.3 + (3 - s) * 0.475;
    if (s < 3) B(0, at - 0.02, 0.04, 1.56, 0.03, 0.42, 0x7d858a);
    for (let k = 0; k < 12; k++)
      safe.bundles.push(bundle(E, ch, p, x - 0.625 + (k % 6) * 0.25, y + at + (k > 5 ? 0.09 : 0), z + 0.08, false));
  }
  B(0, 2.17, -0.05, 1.2, 0.03, 0.05, 0xffe1ae, 'glow');
  safe.leaf = hinged(E, ch, p, [x + 0.79, y, z - 0.25], Math.PI, [
    ['box', 0.79, 1.25, 0, 1.58, 1.92, 0.12, 0x5f696f, 'metal'],
    ['box', 0.79, 1.25, 0.065, 1.4, 1.74, 0.03, 0x4c555b, 'metal'],
    ...wheel(0.79, 1.25, 0.07, 0.9),
    ...[0.55, 1.25, 1.95].map((q) => ['cyl', 1.6, q, 0, 0.06, 0.14, 0.06, 0xd9dcde, 'plain', 0, Math.PI / 2, 'bolt']),
  ]);
  E.heist?.fill(safe);
}

// ---------- Playing it ----------
export class Heist {
  constructor(E, vaults) {
    this.E = E;
    let o = null;
    try {
      o = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.wallet = new Wallet(o);
    this.vaults = new Map();
    if (Array.isArray(vaults))
      for (const v of vaults)
        if (Array.isArray(v) && typeof v[0] === 'string')
          this.vaults.set(v[0], { open: !!v[1], taken: new Set(Array.isArray(v[2]) ? v[2] : []) });
    this.crack = null;
    this.alarm = null;
    this.near = null;
    this.safe = null;
  }
  // What has been done to the vaults of this world, for the world save.
  pack() {
    return [...this.vaults].map(([k, v]) => [k, v.open ? 1 : 0, [...v.taken]]);
  }
  record(V) {
    let r = this.vaults.get(V.key);
    if (!r) this.vaults.set(V.key, (r = { open: false, taken: new Set() }));
    return r;
  }
  saveMoney() {
    try {
      localStorage.setItem(KEY, JSON.stringify({ cash: this.wallet.cash, safe: this.wallet.safe }));
    } catch {}
    this.render();
  }
  // A bank was furnished: put its vault back the way the player left it.
  adopt(V) {
    const r = this.vaults.get(V.key);
    if (r?.open) {
      V.leaf.open = true;
      V.leaf.t = V.leaf.w = 1;
      swing(this.E, V.leaf);
    }
    for (const L of V.loot) {
      L.taken = !!r?.taken.has(L.i);
      if (L.taken) for (const e of L.entries) e.off = true;
    }
    V.hole = this.holed(V);
  }
  holed(V) {
    return V.shell.some((p) => !p.alive);
  }
  *banks() {
    for (const ch of this.E.localChunks()) for (const b of ch.buildings) if (b.vault) yield b.vault;
  }
  // Where the player stands, relative to a bank: null when on another floor or not in it.
  at(V) {
    const pl = this.E.player,
      u = pl.x - V.b.x,
      w = pl.z - V.b.z;
    return Math.abs(pl.y - V.y) < 1.2 && Math.abs(u) < V.hw && Math.abs(w) < V.hd
      ? { u, w, inside: w < V.v - 0.05 }
      : null;
  }
  // ---------- What is in reach ----------
  reach() {
    const E = this.E,
      pl = E.player,
      s = E.chunkAt(pl.x, pl.z)?.safe;
    if (
      s &&
      Math.abs(pl.x - s.p.x) < 1.3 &&
      pl.z < s.p.z &&
      s.p.z - pl.z < 1.9 &&
      Math.abs(pl.y - (s.p.y - s.p.h / 2)) < 1
    )
      return { safe: s };
    for (const V of this.banks()) {
      const a = this.at(V);
      if (!a) continue;
      if (!V.leaf.open && V.door.alive && Math.hypot(a.u - V.u0, a.w - V.v) < 1.7) return { lock: V, inside: a.inside };
      if (!a.inside) continue;
      let best = null,
        d = 1.15;
      for (const L of V.loot)
        if (!L.taken && L.p.alive) {
          const q = Math.hypot(Math.max(0, Math.abs(pl.x - L.p.x) - 0.6), Math.max(0, Math.abs(pl.z - L.p.z) - 0.28));
          if (q < d || (q === d && best && Math.abs(pl.x - L.p.x) < Math.abs(pl.x - best.p.x))) {
            d = q;
            best = L;
          }
        }
      if (best) return { loot: best, V };
    }
    return null;
  }
  hint() {
    if (this.crack)
      return 'Cracking the lock · ' + Math.floor((this.crack.t / this.time(this.crack.V)) * 100) + '% · Stay close';
    const r = this.reach();
    if (!r) return null;
    if (r.safe) return r.safe.p.alive ? 'E · Open your safe' : 'Your safe is destroyed. Repair it to open it';
    if (r.lock) return r.inside ? 'E · Open the vault from inside' : 'E · Crack the vault lock';
    return 'E · Take ' + dollars(r.loot.amount);
  }
  interact() {
    if (this.crack) return true;
    const E = this.E,
      r = this.reach();
    if (!r) return false;
    if (r.safe) {
      if (r.safe.p.alive) this.openSafe(r.safe);
      else E.notify('Your safe is destroyed. The money is still yours: repair it first (4).');
      return true;
    }
    if (r.lock) {
      if (r.inside) this.unlock(r.lock);
      else {
        this.crack = { V: r.lock, t: 0, tick: 0 };
        E.sound('set');
      }
      return true;
    }
    const L = r.loot;
    L.taken = true;
    if (!E.paper.events.some((e) => e.kind === 'robbery' && e.place === r.V.b.name && E.town.now - e.t < 6))
      E.paper.log('robbery', { place: r.V.b.name }, r.V.b.x, r.V.b.z);
    for (const e of L.entries) {
      e.off = true;
      E.place(e);
    }
    this.record(r.V).taken.add(L.i);
    this.wallet.earn(L.amount);
    this.saveMoney();
    E.save();
    E.sound('good');
    const calm = E.caper?.covered(r.V);
    E.caper?.took(L, r.V);
    E.notify(
      dollars(L.amount) + ' taken · You carry ' + dollars(this.wallet.cash) + '. Put it in your safe at the embassy.',
    );
    if (!calm) E.cover.event('steal', E.player.x, E.player.z);
    return true;
  }
  time(V) {
    return this.E.caper?.lock(V, CRACK) ?? CRACK;
  }
  unlock(V) {
    V.leaf.open = true;
    this.record(V).open = true;
    this.crack = null;
    this.E.save();
    this.E.life.dirty(V.ch);
    this.E.notify('The vault is open');
  }
  // ---------- The safe ----------
  // The panel waits until the door has swung open, so that it can be seen.
  openSafe(s) {
    if (this.safe) return;
    this.safe = this.near = s;
    this.shown = false;
    s.leaf.open = true;
    this.render();
  }
  closeSafe() {
    if (this.safe) {
      this.safe.leaf.open = false;
      this.safe = null;
    }
  }
  deposit() {
    const n = this.wallet.deposit();
    if (!n) return;
    this.saveMoney();
    this.E.sound('good');
    this.E.notify(dollars(n) + ' is safe now');
    if (this.safe) this.fill(this.safe);
  }
  withdraw() {
    const n = this.wallet.withdraw(WITHDRAW);
    if (!n) return;
    this.saveMoney();
    this.E.sound('good');
    this.E.notify('You carry ' + dollars(this.wallet.cash));
    if (this.safe) this.fill(this.safe);
  }
  fill(s) {
    const n = Math.ceil(this.wallet.safe / PER_BUNDLE);
    s.bundles.forEach((b, i) => {
      for (const e of b) {
        e.off = i >= n;
        this.E.place(e);
      }
    });
  }
  // ---------- Security ----------
  // How many cameras have the player in view.
  watching() {
    const E = this.E,
      pl = E.player;
    let n = 0;
    for (const V of this.banks())
      if (this.at(V) && !E.caper?.loops(V))
        for (const c of V.cams) {
          if (!c.p.alive || c.p.broken) continue;
          const dx = pl.x - c.x,
            dz = pl.z - c.z,
            d = Math.hypot(dx, dz) || 0.01;
          if (
            d < CAMERA_RANGE &&
            (d < 2 || (Math.sin(c.yaw) * dx + Math.cos(c.yaw) * dz) / d > 0.25) &&
            E.clear(pl.x, pl.y + 1.45, pl.z, c.x, c.y, c.z)
          )
            n++;
        }
    return n;
  }
  // Whether the player is somewhere, or doing something, that has no innocent explanation.
  get guilty() {
    if (this.crack) return true;
    for (const V of this.banks()) if (this.at(V)?.inside) return true;
    return false;
  }
  ring(V) {
    if (this.alarm) return;
    this.alarm = { x: V.b.x, z: V.b.z, t: 0, next: 0, called: false };
    this.E.notify(
      this.E.cover.story
        ? 'BANK ALARM! Wardens arrive in ' + Math.round(this.E.caper?.grace(WARNING) ?? WARNING) + ' seconds.'
        : 'The bank alarm is ringing',
    );
  }
  // Caught: returns what was lost.
  caught() {
    this.crack = null;
    this.alarm = null;
    const n = this.wallet.lose(this.E.cover.me.up.includes('lawyer') ? 0.5 : 0);
    this.saveMoney();
    return n;
  }
  // Restore world locks the vaults again but does not refill them. A new city has new banks. The safe keeps its money either way.
  relock() {
    this.crack = this.alarm = null;
    for (const r of this.vaults.values()) r.open = false;
    for (const V of this.banks()) {
      V.leaf.open = false;
      V.leaf.t = V.leaf.w = 0;
      swing(this.E, V.leaf);
      V.hole = this.holed(V);
    }
  }
  reset() {
    this.crack = this.alarm = null;
    this.vaults.clear();
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      pl = E.player,
      c = this.crack;
    for (const V of this.banks()) {
      this.turn(V.leaf, dt, WHEEL, 1.9);
      const hole = this.holed(V);
      if (hole && !V.hole) this.ring(V);
      V.hole = hole;
    }
    for (const V of this.banks())
      if (V.leaf.dial && c?.V !== V) {
        V.leaf.dial *= Math.max(0, 1 - dt * 6);
        if (Math.abs(V.leaf.dial) < 0.01) V.leaf.dial = 0;
        swing(E, V.leaf);
      }
    if (c) {
      const a = this.at(c.V);
      if (!a || E.getVehicle() || !c.V.door.alive || Math.hypot(a.u - c.V.u0, a.w - c.V.v) > 2) this.crack = null;
      else {
        c.t += dt;
        c.V.leaf.dial = Math.sin(c.t * 1.9) * 0.55 + Math.sin(c.t * 4.3) * 0.12;
        swing(E, c.V.leaf);
        if ((c.tick -= dt) <= 0) {
          c.tick = 0.75;
          E.sound('beep');
        }
        if (c.t >= this.time(c.V)) this.unlock(c.V);
      }
    }
    const a = this.alarm;
    if (a) {
      a.t += dt;
      if ((a.next -= dt) <= 0) {
        a.next = 1.7;
        E.sound('alarm', E.nearness(a.x, a.z), [a.x, a.z]);
      }
      const wait = E.caper?.grace(WARNING) ?? WARNING;
      if (a.t >= wait && !a.called) {
        a.called = true;
        if (Math.hypot(pl.x - a.x, pl.z - a.z) < NEAR_ALARM) E.cover.expose('Bank alarm', SQUAD);
      }
      if (a.t > Math.max(RING, wait + 6)) this.alarm = null;
    }
  }
  // The safe also moves while its panel pauses the game.
  animate(dt) {
    const s = this.near;
    if (!s) return;
    const o = s.leaf,
      pl = this.E.player;
    this.turn(o, dt, WHEEL, 1.5);
    if (!o.open && o.t === 0 && o.w === 0) {
      this.near = null;
      return;
    }
    if (this.safe !== s || this.shown) return;
    if (!s.p.alive || Math.hypot(pl.x - s.p.x, pl.z - s.p.z) > 3.2) {
      this.closeSafe();
      return;
    }
    if (o.t >= 0.85) {
      this.shown = true;
      this.E.showSafe(true);
    }
  }
  turn(o, dt, spin, time) {
    const t = o.t,
      w = o.w;
    for (const s of work(o, dt, spin, time)) this.E.sound(s, this.E.nearness(o.x, o.z), [o.x, o.z]);
    if (t !== o.t || w !== o.w) swing(this.E, o);
  }
  render() {
    const { cash, safe } = this.wallet;
    for (const e of document.querySelectorAll('.cash-now')) e.textContent = dollars(cash);
    for (const e of document.querySelectorAll('.cash-safe')) e.textContent = dollars(safe);
    const b = $('deposit');
    b.disabled = !cash;
    b.textContent = cash ? 'Deposit ' + dollars(cash) : 'Nothing to deposit';
    const w = $('withdraw');
    w.disabled = !safe;
    w.textContent = safe ? 'Take out ' + dollars(Math.min(WITHDRAW, safe)) : 'Safe is empty';
  }
}
