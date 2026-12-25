// What bullets do to cars: windows shatter, tires go flat and the metal keeps the holes.
// panes(), paneOf(), wheels(), wheelAt(), lean() and limp() are pure and tested in tests/. Bodywork connects them to the running game through E, the engine helpers from game.js.
// A car carries its damage in c.harm, whatever it is at the moment: traffic, knocked loose, or the player's own.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';
import { lookInside } from './coach.js';
import { fresh, bash, crush, engine, lamps, span, LOOSE, NAMES } from './dents.js';
import { tough } from './tuning.js';

const HOLES = 28,
  SIZE = 0.042,
  DROP = 0.3; // holes kept per car, their radius in metres, and how far a flat tire sinks, as a part of the wheel's radius
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Side windows, front to rear: [where the first begins, how long each is, how many]. z runs to the rear, as everywhere on a car.
export function panes(type) {
  const s = VEHICLES[type];
  if (s.bus) return [-5.3, 1.2, 9];
  if (s.box) return [-11.33, 10, 2];
  if (s.fire) return [-3.8, 1.2, 2];
  if (s.tow) return [-4, 1.6, 1];
  if (!s.roof) return [-9, 18, 1];
  const mid = (s.roof[0] + s.roof[1]) / 2 + 0.02;
  return [mid - 10, 10, 2];
}
// The number of a window. face: 0 windscreen, 1 rear window, 2 left side, 3 right side. The shader below does the same sum.
export function paneOf(type, face, z) {
  if (face < 2) return face;
  const [a, w, n] = panes(type);
  return 2 + (face - 2) * n + clamp(Math.floor((z - a) / w), 0, n - 1);
}
// Wheels: front left, front right, rear left, rear right.
export function wheels(type) {
  const s = VEHICLES[type];
  if (s.tank) return [];
  /* tracks do not go flat */ const tw = s.truck || s.bus || s.fire || s.tow ? 0.32 : 0.23,
    x = s.W / 2 - tw / 2;
  return s.wb.flatMap((z) => [
    { x: -x, y: s.wr, z, r: s.wr },
    { x, y: s.wr, z, r: s.wr },
  ]);
}
export function wheelAt(type, x, y, z) {
  return wheels(type).findIndex((w) => Math.abs(x - w.x) < 0.3 && Math.hypot(y - w.y, z - w.z) < w.r + 0.02);
}
// How a car stands on flat tires (a bit for each wheel): lower, and tipped towards them.
export function lean(type, flat) {
  if (!flat) return { y: 0, pitch: 0, roll: 0 };
  const s = VEHICLES[type],
    d = [0, 1, 2, 3].map((i) => ((flat >> i) & 1 ? s.wr * DROP : 0));
  return {
    y: -(d[0] + d[1] + d[2] + d[3]) / 4,
    pitch: (d[2] + d[3] - d[0] - d[1]) / 2 / (s.wb[1] - s.wb[0]),
    roll: (d[0] + d[2] - d[1] - d[3]) / 2 / (s.W - 0.23),
  };
}
// How a car drives on them: speed is a share of its usual top speed, pull is to which side it drifts (1 right, -1 left).
export function limp(flat) {
  const f = (i) => (flat >> i) & 1,
    n = f(0) + f(1) + f(2) + f(3);
  return { speed: Math.max(0.35, 1 - 0.17 * n), pull: (f(1) + f(3) - f(0) - f(2)) / 2 };
}

// Which side of the car each triangle of the glass is on, for paneOf().
function faces(g) {
  const p = g.attributes.position,
    out = new Float32Array(p.count),
    a = new THREE.Vector3(),
    b = new THREE.Vector3(),
    c = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i);
    b.fromBufferAttribute(p, i + 1).sub(a);
    c.fromBufferAttribute(p, i + 2).sub(a);
    b.cross(c).normalize();
    out.fill(Math.abs(b.x) > 0.55 ? (b.x < 0 ? 2 : 3) : b.z < 0 ? 0 : 1, i, i + 3);
  }
  return new THREE.BufferAttribute(out, 1);
}
// A bullet hole: a dark middle, bare metal round it, and chipped paint.
function holeGeometry() {
  const pos = [],
    col = [],
    N = 9,
    ring = (r0, r1, c0, c1, seed) => {
      const at = (i, r) => {
        const a = ((i % N) / N) * Math.PI * 2,
          k = r && r > 0.4 ? 1 + 0.22 * Math.sin((i % N) * seed) : 1;
        return [Math.cos(a) * r * k, Math.sin(a) * r * k, 0];
      };
      for (let i = 0; i < N; i++) {
        const A = at(i, r0),
          B = at(i + 1, r0),
          C = at(i, r1),
          D = at(i + 1, r1);
        pos.push(...C, ...D, ...A);
        col.push(...[c1, c1, c0].flatMap((c) => [c, c, c]));
        if (r0) {
          pos.push(...A, ...D, ...B);
          col.push(...[c0, c1, c0].flatMap((c) => [c, c, c]));
        }
      }
    };
  ring(0, 0.42, 0.004, 0.004, 1);
  ring(0.42, 0.7, 0.05, 0.62, 2.3);
  ring(0.7, 1, 0.5, 0.16, 3.7);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const A = new THREE.Matrix4(),
  B = new THREE.Matrix4(),
  EU = new THREE.Euler(),
  Q = new THREE.Quaternion(),
  Z = new THREE.Vector3(0, 0, 1),
  P = new THREE.Vector3(),
  N = new THREE.Vector3(),
  S = new THREE.Vector3(),
  WHITE = new THREE.Color(1, 1, 1);

export class Bodywork {
  constructor(E) {
    this.E = E;
    this.ray = new THREE.Raycaster();
    this.meshes = new Map();
    this.glasses = new Map();
    this.hole = holeGeometry();
    this.holeMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.55,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }
  // ---------- Glass with windows that can go missing ----------
  // aGone has a bit for each broken window. Cars whose cabin is hollow show it; the others show a dark opening.
  glass(type) {
    let q = this.glasses.get(type);
    if (q) return q;
    const g = this.E.geo['v_' + type + '_glass'].clone(),
      m = this.E.mats.cglass.clone();
    g.setAttribute('face', faces(g));
    m.side = THREE.DoubleSide;
    const cut = { value: new THREE.Vector3(...panes(type)) },
      hollow = { value: VEHICLES[type].roof ? 1 : 0 };
    m.onBeforeCompile = (s) => {
      s.uniforms.uCut = cut;
      s.uniforms.uHollow = hollow;
      s.vertexShader =
        'attribute float face;attribute float aGone;varying float vFace;varying float vGone;varying float vZ;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\nvFace=face;vGone=aGone;vZ=position.z;',
        );
      s.fragmentShader =
        'uniform vec3 uCut;uniform float uHollow;varying float vFace;varying float vGone;varying float vZ;\n' +
        s.fragmentShader
          .replace(
            '#include <clipping_planes_fragment>',
            '#include <clipping_planes_fragment>\nfloat side=floor(vFace+.5),pane=side<1.5?side:2.+(side-2.)*uCut.z+clamp(floor((vZ-uCut.x)/uCut.y),0.,uCut.z-1.);bool gone=mod(floor((vGone+.5)/exp2(pane)),2.)>.5;if(gone&&uHollow>.5)discard;',
          )
          .replace(
            '#include <opaque_fragment>',
            '#include <opaque_fragment>\nif(gone)gl_FragColor.rgb=vec3(.008,.009,.010);',
          );
    };
    lookInside(m, undefined, 'carpanes');
    this.glasses.set(type, (q = { g, m }));
    return q;
  }
  // For Life: the glass of all traffic of one type. The number of broken windows is per car.
  instanced(type, n) {
    const { g, m } = this.glass(type),
      q = g.clone();
    for (const a of ['aGone', 'aSit'])
      q.setAttribute(a, new THREE.InstancedBufferAttribute(new Float32Array(n), 1).setUsage(THREE.DynamicDrawUsage));
    return [q, m];
  }
  // The same for its paint, trim and lamps, which follow the dents (dents.js).
  dents(g, n) {
    const q = g.clone();
    q.setAttribute(
      'aDentA',
      new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage),
    );
    q.setAttribute(
      'aDentB',
      new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage),
    );
    return q;
  }
  shape(q, n, H) {
    const D = H?.dent,
      a = q.attributes;
    a.aDentA.setXYZW(n, D?.[0] || 0, D?.[1] || 0, D?.[2] || 0, 1 - (D?.[3] || 0));
    a.aDentB.setXYZ(n, D?.[4] || 0, D?.[5] || 0, H?.off || 0);
  }
  // The player's own car is a model of its own.
  dress(v) {
    if (v?.model && v.harm?.dent) {
      const u = v.model.userData.hurt,
        D = v.harm.dent;
      if (u) {
        u.a.value = D.slice(0, 4);
        u.b.value = [D[4], D[5], v.harm.off || 0];
      }
    }
    if (!v?.model || !v.harm?.gone) return;
    const { g, m } = this.glass(v.type),
      mesh = v.model.children[1];
    if (!v.model.userData.panes) {
      v.model.userData.panes = true;
      mesh.geometry = g.clone();
      mesh.geometry.setAttribute('aGone', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1));
      mesh.material.dispose();
      mesh.material = Object.assign(m.clone(), {
        onBeforeCompile: (s, r) => {
          m.onBeforeCompile(s, r);
          s.uniforms.uSit = v.model.userData.sit;
          if (v.model.userData.looks) s.uniforms.uTint = v.model.userData.looks.uTint;
        },
        customProgramCacheKey: m.customProgramCacheKey,
      });
    }
    const a = mesh.geometry.attributes.aGone;
    a.array.fill(v.harm.gone);
    a.needsUpdate = true;
  }
  // ---------- Where a car is ----------
  // Everything that draws or hits a car uses this, so holes stay where they were made.
  matrix(c, m) {
    if (c.model) {
      c.model.updateMatrixWorld();
      return m.copy(c.model.matrixWorld);
    }
    if (c.wreck) return m.copy(c.wreck.m);
    m.makeRotationFromEuler(EU.set(c.pitch + (c.slope || 0), c.yaw, 0, 'YXZ'));
    m.setPosition(c.x, (c.y || 0) + 0.02, c.z);
    return this.tip(c, m);
  }
  tip(c, m) {
    const f = c.harm?.flat;
    if (!f) return m;
    const l = lean(c.type, f);
    B.makeRotationFromEuler(EU.set(l.pitch, 0, l.roll, 'YXZ'));
    B.setPosition(0, l.y, 0);
    return m.multiply(B);
  }
  // Places the player's own car: position, slope, flat tires, and how it leans in curves.
  seat(v) {
    const m = v.model;
    if (v.wreck) A.copy(v.wreck.m);
    else {
      A.makeRotationFromEuler(EU.set(v.pitch, v.yaw, 0, 'YXZ'));
      A.setPosition(v.x, v.y, v.z);
      this.tip(v, A);
      if (v.roll || v.squat) A.multiply(B.makeRotationFromEuler(EU.set(v.squat, 0, v.roll, 'YXZ')));
    }
    A.decompose(m.position, m.quaternion, m.scale);
  }
  // ---------- Bullets ----------
  parts(type, door) {
    const k = type + (type === 'truck' && door > 0.1 ? '_open' : '');
    let l = this.meshes.get(k);
    if (!l)
      this.meshes.set(
        k,
        (l = ['paint', 'glass', 'trim', 'light'].map((n) => {
          const g =
              n === 'glass'
                ? this.glass(type).g
                : (n === 'trim' && this.E.geo['v_' + k + '_trim']) || this.E.geo['v_' + type + '_' + n],
            m = new THREE.Mesh(g, new THREE.MeshBasicMaterial());
          m.name = n;
          return m;
        })),
      );
    return l;
  }
  // Where a line of fire meets the car itself, not just the box around it: {c,t,kind,p,n,pane,wheel} in the car's own metres, or null. Broken windows let it through.
  cast(c, o, d, limit) {
    A.copy(this.matrix(c, A)).invert();
    const r = this.ray;
    r.ray.origin.copy(o).applyMatrix4(A);
    r.ray.direction.copy(d).transformDirection(A);
    r.near = 0;
    r.far = limit;
    for (const h of r.intersectObjects(this.parts(c.type, c.door || 0), false)) {
      const kind = h.object.name,
        p = h.point;
      let pane = -1,
        wheel = -1;
      if (kind === 'glass') {
        pane = paneOf(c.type, h.object.geometry.attributes.face.getX(h.face.a), p.z);
        if (((c.harm?.gone || 0) >> pane) & 1) {
          if (VEHICLES[c.type].roof) continue;
          return { c, t: h.distance, kind: 'inside', p: p.clone(), n: h.face.normal.clone(), pane, wheel };
        }
      }
      if (kind === 'trim') wheel = wheelAt(c.type, p.x, p.y, p.z);
      return { c, t: h.distance, kind, p: p.clone(), n: h.face.normal.clone(), pane, wheel };
    }
    return null;
  }
  // The first car on a line, traffic or the player's own. skip: one that does not count.
  first(o, d, limit, skip) {
    const E = this.E;
    let best = null;
    for (const c of [...E.life.cars, E.getParked()]) {
      if (!c || c === skip) continue;
      const V = VEHICLES[c.type],
        dx = c.x - o.x,
        dy = (c.y || 0) + 1.2 - o.y,
        dz = c.z - o.z,
        k = clamp(dx * d.x + dy * d.y + dz * d.z, 0, limit),
        R = V.L / 2 + 1.4;
      if ((dx - d.x * k) ** 2 + (dy - d.y * k) ** 2 + (dz - d.z * k) ** 2 > R * R) continue;
      const h = this.cast(c, o, d, best ? best.t : limit);
      if (h) best = h;
    }
    return best;
  }
  // Leaves the mark of a bullet. d: the way it flew. tires: whether it may burst one. Returns what it did.
  mark(h, d, tires = true) {
    const E = this.E,
      { c } = h,
      H = (c.harm ||= fresh()),
      M = this.matrix(c, new THREE.Matrix4()),
      at = h.p.clone().applyMatrix4(M),
      near = E.nearness(at.x, at.z);
    if (h.kind === 'inside') return 'inside';
    if (h.kind === 'glass') {
      H.gone |= 1 << h.pane;
      this.dress(c);
      E.weapons.shards.burst(
        { matrix: this.frame(c.type, h.pane).clone().premultiply(M), batch: { geometry: 'box' } },
        at,
        d,
      );
      setTimeout(() => E.sound('glass', near), 50);
      return 'glass';
    }
    if (h.wheel >= 0) {
      if (!tires || (H.flat >> h.wheel) & 1) return 'tire';
      H.flat |= 1 << h.wheel;
      E.sound('tire', near);
      E.puff(at.x, at.y, at.z, 0.5, 4);
      if (c.model) this.seat(c);
      return 'tire';
    }
    H.holes.push({
      p: h.p.clone().addScaledVector(h.n, 0.004),
      n: h.n.clone(),
      turn: Math.random() * 6,
      s: SIZE * (0.85 + Math.random() * 0.4),
    });
    if (H.holes.length > HOLES) H.holes.shift();
    E.sound('clank', near);
    return 'metal';
  }
  // ---------- Crashes ----------
  // Something met the car at x, z with so many metres a second.
  dent(c, x, z, hard) {
    const E = this.E,
      s = Math.sin(c.yaw),
      q = Math.cos(c.yaw),
      dx = x - c.x,
      dz = z - c.z,
      u = dx * q - dz * s,
      v = dx * s + dz * q,
      H = c.harm || fresh(),
      was = Math.round(100 * (H.dent || []).reduce((a, b) => a + b, 0)),
      lost = bash(H, c.type, u, v, tough(hard, c.tune));
    if (Math.round(100 * (H.dent || []).reduce((a, b) => a + b, 0)) === was && !lost.length) return lost;
    c.harm = H;
    const M = this.matrix(c, new THREE.Matrix4()),
      near = E.nearness(c.x, c.z);
    for (const n of lost) this.drop(c, n, M, hard);
    if (lost.length) setTimeout(() => E.sound('clank', near), 160);
    // Hard blows also cost windows: the windscreen, the one at the back, or those of a side.
    const D = H.dent,
      w = panes(c.type)[2],
      break_ = (i) => {
        if (!((H.gone >> i) & 1)) {
          H.gone |= 1 << i;
          const m = this.frame(c.type, i).clone().premultiply(M);
          E.weapons.shards.burst(
            { matrix: m, batch: { geometry: 'box' } },
            P.setFromMatrixPosition(m).clone(),
            N.set(0, -1, 0).clone(),
          );
          setTimeout(() => E.sound('glass', near), 70);
        }
      };
    if (VEHICLES[c.type].glassy !== false && span(c.type)[0]) {
      if (D[0] + D[1] > 1.5) break_(0);
      if (D[2] + D[3] > 1.4) break_(1);
      for (const k of [0, 1]) if (D[4 + k] > 0.55) for (let i = 0; i < w; i++) break_(2 + k * w + i);
    }
    this.dress(c);
    return lost;
  }
  // A part comes off and tumbles away with the car's own colour.
  drop(c, n, M, hard) {
    const [l, w] = span(c.type),
      s = VEHICLES[c.type],
      hood = s.body[2][3],
      T = {
        bumper: [
          [0, 0.34, -l - 0.1],
          [w * 1.45, 0.17, 0.13],
        ],
        rear: [
          [0, 0.36, l + 0.1],
          [w * 1.45, 0.17, 0.13],
        ],
        bonnet: [
          [0, hood + 0.35, -l + 0.7],
          [w * 1.5, 0.03, (l + s.cab[0][0]) * 0.8],
        ],
        boot: [
          [0, s.H * 0.75, l - 0.2],
          [w * 1.5, 0.03, 0.5],
        ],
        left: [
          [-w - 0.2, 1.1, -0.6],
          [0.2, 0.13, 0.11],
        ],
        right: [
          [w + 0.2, 1.1, -0.6],
          [0.2, 0.13, 0.11],
        ],
      }[n],
      p = new THREE.Vector3(...T[0]).applyMatrix4(M),
      q = new THREE.Quaternion().setFromRotationMatrix(M),
      r = () => Math.random() - 0.5,
      k = Math.min(6, hard * 0.35),
      out = p
        .clone()
        .sub(P.set(c.x, p.y, c.z))
        .normalize();
    this.E.physics.sheet(
      p,
      q,
      new THREE.Vector3(...T[1]),
      new THREE.Vector3(out.x * k * 0.5 + r() * 2, 1.6 + k * 0.45, out.z * k * 0.5 + r() * 2),
      new THREE.Vector3(r() * 9, r() * 5, r() * 9),
      /bumper|rear/.test(n) ? 0x1c1f21 : new THREE.Color(this.colour(c)).multiplyScalar(0.62).getHex(),
    );
  }
  colour(c) {
    return c.color?.isColor ? c.color.getHex() : (c.color ?? 0x888888);
  }
  // A tired engine smokes.
  smoke(dt) {
    if ((this.puffs = (this.puffs || 0) - dt) > 0) return;
    this.puffs = 0.34;
    const E = this.E;
    for (const c of [...E.life.cars, E.getVehicle(), E.getParked()]) {
      const k = c?.harm?.dent ? engine(c.harm).smoke : 0;
      if (k < 0.1 || Math.random() > 0.35 + k * 0.6 || Math.hypot(c.x - E.player.x, c.z - E.player.z) > 45) continue;
      const [l] = span(c.type);
      P.set((Math.random() - 0.5) * 0.9, 0.95, -l + 0.7).applyMatrix4(this.matrix(c, A));
      E.puff(P.x, P.y, P.z, 0.35 + k * 0.35, 2);
    }
  }
  // As good as new.
  mend(c) {
    c.harm = null;
    if (!c.model) return;
    const u = c.model.userData.hurt;
    if (u) {
      u.a.value = [0, 0, 0, 0];
      u.b.value = [0, 0, 0];
    }
    const a = c.model.children[1].geometry.attributes.aGone;
    if (a) {
      a.array.fill(0);
      a.needsUpdate = true;
    }
    this.seat(c);
  }
  // What is wrong with a car, in words.
  faults(c) {
    const H = c?.harm,
      out = [];
    if (!H) return out;
    const n = (k, a, b) => k && out.push(k === 1 ? '1 ' + a : k + ' ' + b),
      bits = (v) => {
        let k = 0;
        for (; v; v &= v - 1) k++;
        return k;
      };
    n(bits(H.flat), 'flat tire', 'flat tires');
    n(bits(H.gone), 'broken window', 'broken windows');
    n((H.dent || []).filter((v) => v > 0.12).length, 'dent', 'dents');
    for (const k in LOOSE) if (H.off & LOOSE[k]) out.push('no ' + NAMES[k]);
    n(H.holes.length, 'hole', 'holes');
    return out;
  }
  // A window as a flat pane, for the pieces that fall out of it.
  frame(type, pane) {
    const g = this.glass(type).g,
      p = g.attributes.position,
      f = g.attributes.face,
      [a, w, n] = panes(type),
      b = new THREE.Box3(),
      side = pane > 1;
    for (let i = 0; i < p.count; i++) {
      if (paneOf(type, f.getX(i), p.getZ(i)) !== pane && !(side && f.getX(i) === 2 + Math.floor((pane - 2) / n)))
        continue;
      P.fromBufferAttribute(p, i);
      if (side) {
        const k = (pane - 2) % n;
        P.z = clamp(P.z, k ? a + k * w : -99, k < n - 1 ? a + (k + 1) * w : 99);
      }
      b.expandByPoint(P);
    }
    b.getCenter(P);
    b.getSize(S);
    const m = new THREE.Matrix4();
    if (side)
      m.makeBasis(
        new THREE.Vector3(0.02, 0, 0),
        new THREE.Vector3(0, S.y * 0.8, 0),
        new THREE.Vector3(0, 0, S.z * 0.85),
      );
    else
      m.makeBasis(
        new THREE.Vector3(S.x * 0.85, 0, 0),
        new THREE.Vector3(0, S.y * 0.8, (pane ? -1 : 1) * S.z * 0.7),
        new THREE.Vector3(0, 0, 0.02),
      );
    return m.setPosition(P);
  }
  // ---------- Drawing ----------
  // m: where the car is. L: Life, whose instanced boxes this borrows. sitters: how many people sit in front.
  draw(L, c, m, sitters = 0) {
    const H = c.harm;
    if (!H) return;
    for (const h of H.holes) {
      Q.setFromUnitVectors(Z, h.n);
      B.compose(H.dent ? P.set(...crush(c.type, H.dent, [h.p.x, h.p.y, h.p.z])) : h.p, Q, S.setScalar(h.s));
      B.multiply(A.makeRotationZ(h.turn));
      B.premultiply(m);
      L.put('hole', B, WHITE);
    }
    // The rubber of a flat tire spreads out on the road.
    if (H.flat && !c.wreck)
      wheels(c.type).forEach((w, i) => {
        if ((H.flat >> i) & 1) L.prim('box', m, w.x, w.r * DROP + 0.035, w.z, 0.34, 0.07, w.r * 1.5, 0x141516);
      });
    if (H.off & (LOOSE.bonnet | LOOSE.boot)) this.bay(L, c, m, H);
    if (H.gone && VEHICLES[c.type].roof) this.cabin(L, c, m, sitters);
  }
  // What is under the bonnet, and in the boot.
  bay(L, c, m, H) {
    const s = VEHICLES[c.type],
      [l, w] = span(c.type),
      box = (...a) => L.prim('box', m, ...a),
      top = s.body[2][3];
    if (H.off & LOOSE.bonnet) {
      const e = (H.dent[0] + H.dent[1]) * 0.2,
        a = -l + 0.3 + e,
        b = s.cab[0][0] - 0.05,
        z = (a + b) / 2,
        d = b - a;
      box(0, top - 0.32, z, w * 1.6, 0.34, d, 0x0d0f10);
      box(0, top - 0.13, z + 0.06, 0.62, 0.14, d * 0.52, 0x4b5054);
      box(0, top - 0.045, z + 0.06, 0.4, 0.05, d * 0.36, 0x8a2f26);
      L.prim('cyl', m, -w * 0.52, top - 0.12, z - 0.1, 0.24, 0.14, 0.24, 0x202427);
      box(w * 0.52, top - 0.11, z + 0.12, 0.26, 0.17, 0.2, 0x1b2a44);
      for (const k of [-1, 1])
        box(w * 0.52 + k * 0.07, top - 0.02, z + 0.12, 0.035, 0.03, 0.035, k < 0 ? 0xb8342a : 0x9aa0a3);
      box(0, top - 0.13, a + 0.03, w * 1.2, 0.1, 0.07, 0x5d6467);
    }
    if (H.off & LOOSE.boot) {
      const a = s.cab.at(-1)[0] + 0.03,
        b = l - 0.14 - (H.dent[2] + H.dent[3]) * 0.1,
        y = s.body.at(-3)[3];
      if (b - a > 0.12) {
        box(0, y - 0.34, (a + b) / 2, w * 1.55, 0.4, b - a, 0x15181a);
        box(-0.3, y - 0.1, (a + b) / 2, 0.34, 0.1, (b - a) * 0.6, 0x7a4a2a);
      }
    }
  }
  // Seats, dashboard and steering wheel, seen once a window is gone.
  cabin(L, c, m, sitters) {
    const s = VEHICLES[c.type],
      b = s.cab,
      y = Math.max(...b.map((q) => q[3])) + 0.03,
      w = b[1][1] * 0.94,
      z0 = b[0][0] + 0.12,
      z1 = b.at(-1)[0] - 0.12,
      front = s.roof[0] + 0.72,
      D = 0x15181a,
      F = 0x3a3d40,
      box = (...a) => L.prim('box', m, ...a);
    box(0, y, (z0 + z1) / 2, w * 2, 0.03, z1 - z0, D);
    box(0, y + 0.03, s.roof[0] - 0.3, w * 1.9, 0.09, 0.3, 0x1e2123);
    L.prim('cyl', m, -w * 0.48, y + 0.1, s.roof[0] + 0.02, 0.36, 0.03, 0.36, 0x0c0d0e, 1.15);
    for (const k of [-1, 1]) {
      box(k * w * 0.48, y + 0.14, front + 0.1, 0.46, 0.32, 0.13, F, -0.12);
      box(k * w * 0.48, y + 0.36, front + 0.13, 0.25, 0.15, 0.09, F, -0.12);
    }
    if (s.roof[1] - front > 0.55) box(0, y + 0.12, s.roof[1] - 0.06, w * 1.72, 0.28, 0.14, F, -0.12);
    for (let i = 0; i < sitters; i++) {
      const x = (i ? 1 : -1) * w * 0.48;
      box(x, y + 0.12, front - 0.05, 0.42, 0.36, 0.22, 0x15181f);
      L.prim('ball', m, x, y + 0.4, front - 0.06, 0.21, 0.25, 0.22, c.unit ? 0x58b08a : 0xc99a78);
      if (!i)
        for (const k of [-1, 1]) {
          const z = s.roof[0] + 0.05;
          box(x + k * 0.17, y + 0.15, (front - 0.1 + z) / 2, 0.075, 0.075, front - 0.1 - z, 0x15181f, 0.1);
          L.prim('ball', m, x + k * 0.155, y + 0.17, z, 0.08, 0.09, 0.08, c.unit ? 0x58b08a : 0xc99a78);
        }
    }
  }
}
