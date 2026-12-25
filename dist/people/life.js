// The city's inhabitants: aliens living human lives, with jobs and routines, pets, wardens, and traffic that obeys the lights.
import { CORNER } from '../world/stadium.js';
import { build, aged, carry } from './builds.js';
import { Ragdoll } from './ragdoll.js';
import { light } from '../render/nightlights.js';
import * as THREE from '../vendor/three/three.module.min.js';
import { USES, isOpen } from '../buildings/purposes.js';
import { VEHICLES, MUZZLE, peopleGeometry, pistolGeometry } from '../vehicles/models.js';
import { buildNav, findPath, isFree, toCar, fromCar, aroundCar } from './nav.js';
import { Bearing, turning, heading } from './bearing.js';
import { going, legsFor, rate, tread } from './onfoot.js';
import { pose, walk, soldierArms, boundArms, carryArms, towArms, propArms, PROP, SEATED, J, N } from './poses.js';
import { U } from '../render/gfx.js';
import { Crowd, MAYOR } from './resident.js';
import { Throng } from './throng.js';
import { casual } from './wardrobe.js';
import { postId } from './relief.js';
import { soldierGeometry, RIFLE_MUZZLE, BLUE } from '../invasion/soldier.js';
import { onGrounds, gatePost, around } from '../world/estate.js';
import { street, freeCrossing, valleyRow, layered, ringAt, cutAt } from '../world/ground.js';
import { upOn } from '../world/freeway.js';
import { swerve, ringWay, cutWay, along, span, clear } from '../world/avenue.js';
import { stream } from './census.js';
import { alienName, SKIN, ACCENT, EYE, LINES } from './culture.js';

const TAU = Math.PI * 2,
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  rnd = (a, b) => a + Math.random() * (b - a),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const TOP = [
    0x2f3d52, 0x8c3b32, 0xe8e4da, 0x4f6a52, 0xc9a24a, 0x5d7f95, 0x222629, 0xb5654a, 0x7a6a8c, 0xd9c7a8, 0x3f5e58,
    0x9c4a5e,
  ],
  BOTTOM = [0x26303f, 0x34465e, 0x1f2224, 0x5a4c3c, 0x6b6f72, 0x8a7a5e, 0x3a3f36],
  DRESSES = [0xd9a02c, 0xd8553f, 0x2f8f8a, 0xe08aa0, 0x6a5bb0, 0x4f8fc4, 0x7fa84a, 0xe9dcc0];
const SUIT = {
  chef: { top: 0xf4f3ef, bottom: 0x2a2d30, hat: 0xf8f8f5 },
  med: { top: 0x3f8f94, bottom: 0x3f8f94 },
  doctor: { top: 0xf6f7f7, bottom: 0x34465e, coat: 0xf6f7f7 },
  police: { top: 0x1c2a4a, bottom: 0x161c2a, hat: 0x141b2c },
  fire: { top: 0x8c1f1a, bottom: 0x26282a },
  apron: { top: 0xe6e0d0, bottom: 0x2c3440, apron: 0x2f4a40 },
  hivis: { vest: 0xe8791c, bottom: 0x34404a, hat: 0xf0c020 },
  mech: { top: 0x2c4a6a, bottom: 0x2c4a6a },
  suit: { top: 0x23282f, bottom: 0x1f242b },
  patient: { top: 0xbfd6dc, bottom: 0xbfd6dc },
  red: { top: 0x8c1f2a, bottom: 0x17191b },
  warden: { top: 0x15181f, bottom: 0x101218, vest: 0x2a2f3a },
  sport: { top: 0x2aa39a, bottom: 0x17191b },
};
export const DRESS = {
  Warden: 'warden',
  Builder: 'hivis',
  'Repair crew': 'hivis',
  Foreman: 'hivis',
  Barista: 'apron',
  'Aquarium guide': 'apron',
  Baker: 'chef',
  Chef: 'chef',
  Nurse: 'med',
  'Ward nurse': 'med',
  Doctor: 'doctor',
  Pharmacist: 'doctor',
  'Police officer': 'police',
  'Desk sergeant': 'police',
  Detective: 'suit',
  Inspector: 'suit',
  'Security guard': 'police',
  Security: 'police',
  'Museum guard': 'suit',
  'Fire captain': 'fire',
  Firefighter: 'fire',
  'Warehouse worker': 'hivis',
  Machinist: 'hivis',
  Assembler: 'hivis',
  'Shift manager': 'suit',
  'Delivery driver': 'mech',
  Mechanic: 'mech',
  Florist: 'apron',
  Cashier: 'apron',
  'Hotel concierge': 'red',
  Usher: 'red',
  Concierge: 'suit',
  Patient: 'patient',
  Paramedic: 'med',
  'Tow driver': 'mech',
  'Street food vendor': 'apron',
  Trainer: 'sport',
  'Yoga instructor': 'sport',
  'Bank teller': 'suit',
  'Loan officer': 'suit',
  Host: 'suit',
};
// Which piece of armour takes the place of which piece of a resident.
const ARMOUR = {
    torso: 's_torso',
    pelvis: 's_pelvis',
    uarm: 's_uarm',
    farm: 's_farm',
    hand: 's_hand',
    thigh: 's_thigh',
    shin: 's_shin',
    shoe: 's_shoe',
  },
  WHITE = new THREE.Color(1, 1, 1),
  GLOW = new THREE.Color(BLUE);
const HEAR = 1.8,
  ALARM = 15,
  LIE = 40; // how much further wardens hear than others are frightened; seconds they look round where they heard something; that somebody lies there while the player looks
const GUN = 1.35,
  CYCLE = 27,
  RUNOVER = 3.5; // seconds for all lights; metres per second from which a car kills
export class Life {
  constructor(E) {
    this.E = E;
    this.people = [];
    this.cars = [];
    this.hour = 12;
    this.t = 0;
    this.rain = false;
    this.queue = [];
    this.slow = 0;
    this.speech = null;
    this.max = 270;
    this.crowd = new Crowd(E.scene, E.renderer);
    this.crowd.prepare = E.prepare;
    this.throng = this.crowd.throng = new Throng(E.scene);
    this.crowd.load();
    const S = E.scene,
      G = peopleGeometry(),
      std = (o = {}) =>
        new THREE.MeshStandardMaterial({ roughness: 0.82, defines: { STANDARD: '', NOSNOW: '' }, ...o }),
      cloth = std(),
      skin = std({ roughness: 0.42, vertexColors: true }),
      face = std({ vertexColors: true, roughness: 0.1 }),
      hair = std({ roughness: 0.62 }),
      hard = std({ roughness: 0.4, metalness: 0.2 });
    const mk = (g, m, n, shadow = true) => {
      const q = new THREE.InstancedMesh(g, m, n);
      q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      q.setColorAt(0, new THREE.Color(1, 1, 1));
      q.instanceColor.setUsage(THREE.DynamicDrawUsage);
      q.count = 0;
      q.frustumCulled = false;
      q.userData.casts = shadow;
      q.castShadow = false;
      q.receiveShadow = true;
      S.add(q);
      return q;
    };
    const n = this.max;
    this.M = {
      torso: mk(G.torso, cloth, n * 2),
      torsoF: mk(G.torsoF, cloth, n * 2),
      pelvis: mk(G.pelvis, cloth, n),
      skirt: mk(G.skirt, cloth, n),
      head0: mk(G.head0, skin, n),
      head1: mk(G.head1, skin, n),
      head2: mk(G.head2, skin, n),
      face0: mk(G.face0, face, n, false),
      face1: mk(G.face1, face, n, false),
      face2: mk(G.face2, face, n, false),
      antennae: mk(G.antennae, hair, n),
      crest: mk(G.crest, hair, n),
      tendrils: mk(G.tendrils, hair, n),
      frill: mk(G.frill, hair, n),
      tail: mk(G.tail, hair, n),
      hat: mk(G.hat, cloth, n),
      uarm: mk(G.uarm, cloth, n * 2),
      farm: mk(G.farm, cloth, n * 2),
      hand: mk(G.hand, skin, n * 2, false),
      thigh: mk(G.thigh, cloth, n * 2),
      shin: mk(G.shin, cloth, n * 2),
      shoe: mk(G.shoe, hard, n * 2),
      box: mk(G.box, hard, 900),
      cyl: mk(G.cyl, hard, 500),
      ball: mk(G.ball, hard, 120),
      umbrella: mk(
        new THREE.ConeGeometry(0.56, 0.26, 10, 1, true).translate(0, 0.13, 0),
        std({ side: THREE.DoubleSide }),
        80,
      ),
      dog: mk(G.dog, hair, 24),
      dogleg: mk(G.dogleg, hair, 144),
    };
    const sc = document.createElement('canvas');
    sc.width = sc.height = 64;
    const c = sc.getContext('2d'),
      gr = c.createRadialGradient(32, 32, 2, 32, 32, 32);
    gr.addColorStop(0, 'rgba(0,0,0,.62)');
    gr.addColorStop(0.6, 'rgba(0,0,0,.34)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
    this.M.blob = mk(
      E.geo.plane,
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc), transparent: true, depthWrite: false }),
      n + 90,
      false,
    );
    this.M.blob.renderOrder = 1;
    this.M.beam = mk(E.geo.plane, E.mats.lightpool, 90, false);
    this.M.beam.renderOrder = 2;
    this.V = {};
    for (const t of [
      'sedan',
      'hatch',
      'suv',
      'taxi',
      'van',
      'pickup',
      'bus',
      'tram',
      'truck',
      'police',
      'tank',
      'fire',
      'ambulance',
      'tow',
    ])
      this.V[t] = E.CARMATS.map(([k, m]) =>
        k === 'glass'
          ? mk(...E.bodywork.instanced(t, 16), 16)
          : mk(
              E.bodywork.dents(E.geo['v_' + t + '_open_' + k] || E.geo['v_' + t + '_' + k], 16),
              E.mats[m],
              16,
              k === 'paint',
            ),
      );
    this.M.hole = mk(E.bodywork.hole, E.bodywork.holeMat, 500, false);
    // The wardens' pistol, turned from the way it is modelled to the way it lies in a hand: barrel along the arm. Their hands are large.
    {
      const g = pistolGeometry().whole,
        m = new THREE.Matrix4().set(-GUN, 0, 0, 0, 0, 0, GUN, -0.1, 0, GUN, 0, 0.066, 0, 0, 0, 1);
      this.M.gun = mk(g.applyMatrix4(m), std({ vertexColors: true, roughness: 0.42, metalness: 0.4 }), 40, false);
    }
    // The player's soldiers: a dozen at most for now.
    {
      const g = soldierGeometry(),
        armour = std({ vertexColors: true, roughness: 0.46, metalness: 0.12 }),
        steel = std({ vertexColors: true, roughness: 0.42, metalness: 0.4 }),
        twice = ['uarm', 'farm', 'hand', 'thigh', 'shin', 'shoe'];
      for (const k in g)
        this.M['s_' + k] = mk(
          g[k],
          k === 'visor' ? E.mats.neon : k === 'rifle' ? steel : armour,
          twice.includes(k) ? 48 : 24,
          k !== 'visor',
        );
    }
    this.M.brake = mk(G.box, E.mats.neon, 90, false);
    this.shining = []; // the signal lamps that are on, for the picture after dark (nightlights.js)
    const lens = (this.lens = mk(new THREE.CircleGeometry(0.115, 14), E.mats.neon, 420, false));
    lens.receiveShadow = false;
    const bg = new THREE.BufferGeometry();
    bg.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        [0, 0, 0.22, 0, 0, -0.2, 0.62, 0.3, -0.05, 0, 0, 0.22, -0.62, 0.3, -0.05, 0, 0, -0.2],
        3,
      ),
    );
    bg.computeVertexNormals();
    this.birds = mk(bg, new THREE.MeshBasicMaterial({ color: 0x2a2d33, side: THREE.DoubleSide }), 18, false);
    this.puffs = Array.from({ length: 26 }, () => {
      const s = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: E.dustTexture,
          transparent: true,
          depthWrite: false,
          opacity: 0,
          color: 0xd4d2cc,
        }),
      );
      s.visible = false;
      S.add(s);
      return { s, age: 9, life: 0 };
    });
    this.m = Array.from({ length: 15 }, () => new THREE.Matrix4());
    this.l = new THREE.Matrix4();
    this.eu = new THREE.Euler();
    this.col = new THREE.Color();
    this.view = new THREE.Matrix4();
    this.fr = new THREE.Frustum();
    this.sph = new THREE.Sphere(new THREE.Vector3(), 1.6);
  }
  // Moving bodies may only enter the shadow map when it is refreshed continuously; otherwise they would leave ghosts.
  castShadows(on) {
    this.crowd.castShadows(on);
    this.throng.casts = on;
    for (const q of [...Object.values(this.M), ...Object.values(this.V).flat()]) q.castShadow = on && q.userData.casts;
  }
  // ---------- People ----------
  // o.who: somebody from the census. They look the same every time, in whatever they wear, because every number is drawn in the same order. o.same does that for people without an entry there.
  person(o) {
    const own = o.who?.seed ?? o.same,
      R = own === undefined ? Math.random : stream(own),
      pick = (a) => a[Math.floor(R() * a.length)],
      rnd = (a, b) => a + R() * (b - a);
    const kid = o.kid || false,
      f = R() < 0.5,
      style = pick(['antennae', 'antennae', 'crest', 'tendrils', 'frill', null]),
      suit = SUIT[DRESS[o.role]] || (o.formal ? SUIT.suit : null),
      warm = R() < 0.45,
      skin = pick(SKIN),
      [top1, bottom1, hat1, over1, bag1] = [
        pick(TOP),
        pick(BOTTOM),
        pick(TOP),
        pick(TOP),
        pick(['tote', 'back', 'brief']),
      ],
      [q1, q2, q3, q4, q5] = [R(), R(), R(), R(), R()],
      top = suit?.top ?? top1,
      bottom = suit?.bottom ?? bottom1,
      skirt = f && !suit && q1 < 0.3,
      shorts = !suit && !skirt && !warm && q2 < 0.22,
      C = (h) => new THREE.Color(h);
    const p = {
      x: 0,
      y: 0.16,
      z: 0,
      yaw: rnd(0, TAU),
      state: 'think',
      path: null,
      i: 0,
      spot: null,
      room: null,
      ch: null,
      act: 'idle',
      until: 0,
      speed: rnd(1.15, 1.65),
      ph: rnd(0, TAU),
      seed: rnd(0, 100),
      cur: new Float32Array(N),
      to: new Float32Array(N),
      scale: kid ? rnd(0.6, 0.76) : rnd(0.88, 1.13),
      wide: rnd(0.84, 1.14),
      kind: Math.floor(R() * 3),
      eye: C(pick(EYE)),
      tail: R() < 0.4,
      warden: o.role === 'Warden',
      female: f,
      kid,
      role: o.role || null,
      staff: !!o.staff,
      who: o.who || null,
      name: o.who?.name || alienName(R),
      skin: C(skin),
      hair: C(pick(ACCENT)),
      style,
      top: C(top),
      sleeve: C(warm || suit ? top : skin),
      bottom: C(bottom),
      shin: C(skirt || shorts ? skin : bottom),
      skirt: skirt ? C(over1) : null,
      shoe: C(pick([0x1d1a18, 0xe8e6e0, 0x5a3a26, 0x2a3550])),
      hat: suit?.hat ? C(suit.hat) : !suit && q3 < 0.1 ? C(hat1) : null,
      over: suit?.vest ? C(suit.vest) : suit?.apron ? C(suit.apron) : !suit && warm && q4 < 0.4 ? C(over1) : null,
      coat: suit?.coat ? C(suit.coat) : null,
      bag: !o.staff && !kid && q5 < 0.34 ? bag1 : null,
      bagC: C(pick(TOP)),
      umb: C(pick([0x1d2024, 0xa83a30, 0x2f5a8c, 0xd9a83a, 0x3f7a5a])),
      dog: null,
      fear: 0,
      talk: 0,
      dx: 0,
      dz: 0,
    };
    if (o.dog) p.dog = { x: 0, z: 0, yaw: 0, ph: 0, col: C(pick(SKIN)), s: rnd(0.7, 1.1) };
    // Anybody without a uniform wears the modelled outfit. Dress the simple body to match, since it stands in for it far away.
    if (!SUIT[DRESS[o.role]] && !this.crowd.failed) {
      p.plain = true;
      p.look = f ? 1 : 0;
      p.sleeve = p.skin;
      p.hat = p.over = null;
      p.style = 'antennae';
      p.tail = false;
      if (f) {
        const d = C(pick(DRESSES));
        if (R() < 0.6 && !suit) p.top = d;
        p.skirt = p.top;
        p.shin = p.skin;
        p.shoe = p.bottom;
      } else {
        p.skirt = null;
        p.shin = C(0xe8e2d6);
        p.shoe = C(0x5a3a26);
      }
    }
    // At work they wear the uniform of the job, cut for the same modelled bodies.
    const kit = p.warden ? null : DRESS[o.role] || (o.formal ? 'suit' : null);
    if (kit && !kid && !this.crowd.failed) {
      Object.assign(p, {
        plain: true,
        look: f ? 1 : 0,
        kit,
        style: 'antennae',
        tail: false,
        wide: Math.min(p.wide, 1.06),
      });
      if (f) p.skirt = p.coat || p.bottom;
    } else if (p.plain && !kid) Object.assign(p, casual(p.seed));
    if (p.plain && !kit && !p.warden && !kid && R() < (o.six ?? 0.07)) this.six(p, stream(Math.floor(p.seed * 1e6)));
    if (p.warden && !this.crowd.failed) Object.assign(p, { plain: true, look: 2, original: true, wide: 1 });
    // How they are built. It follows from their number alone, so nothing else is drawn differently.
    p.old = !kid && !p.six && !p.warden && !o.role && (o.old ?? (o.who ? o.who.kind === 'retired' : aged(p.seed)));
    p.build = build(p.seed, { kid, old: p.old, kit: !!kit });
    if (kid) {
      p.scale = p.build.size;
      p.print = 1 + (Math.floor(p.seed * 7) % 4);
      p.extra = (p.seed * 3) % 1 < 0.3 ? 'cap' : null;
    } else if (!p.six && !p.warden) p.scale *= p.build.size;
    p.speed *= p.build.pace;
    if (p.old) {
      p.hair.lerp(WHITE, 0.65);
      if ((p.seed * 5) % 1 < 0.55 && !p.kit) p.extra = 'glasses';
      if (p.build.cane) p.bag = null;
    }
    this.people.push(p);
    return p;
  }
  // Bob: a businessman with six legs. He is most often found at an office, but turns up everywhere.
  six(p, R = Math.random) {
    const pick = (a) => a[Math.floor(R() * a.length)],
      rnd = (a, b) => a + R() * (b - a);
    if (this.crowd.loaded && !this.crowd.models[3]) return;
    const C = (h) => new THREE.Color(h),
      [r, g, b] = pick([
        [1, 1, 1],
        [1, 1, 1],
        [0.8, 0.92, 1.25],
        [1.18, 0.98, 0.8],
        [0.86, 1.04, 0.92],
      ]);
    Object.assign(p, {
      look: 3,
      six: true,
      female: false,
      wide: 1,
      scale: rnd(0.92, 1.06),
      bag: null,
      skirt: null,
      style: 'antennae',
      top: C(0xffffff).setRGB(r, g, b),
      sleeve: C(0x2e2b2a),
      bottom: C(0x2a2726),
      shin: C(0x2a2726),
      shoe: C(0x6b5450),
      skin: C(pick([0xffffff, 0xffe4ea, 0xdcefff, 0xf2e6ff])),
      hair: C(0xd8cfd0),
    });
  }
  // Somebody from the census changes: into the uniform of their job (role), or out of it.
  redress(p, role) {
    const q = this.person({ who: p.who, role, six: p.six ? 1 : 0, kid: p.kid, formal: p.formal });
    this.people.pop();
    for (const k of [
      'top',
      'sleeve',
      'bottom',
      'shin',
      'skirt',
      'shoe',
      'hat',
      'over',
      'coat',
      'style',
      'tail',
      'wide',
    ])
      p[k] = q[k];
    for (const k of ['kit', 'print', 'extra', 'build']) p[k] = q[k];
    p.role = role;
    this.crowd.of(p)?.wear(p);
  }
  // Offices, and the office floors above shops and banks.
  business(r) {
    const u = USES[r.b.use];
    return (r.f > 0 ? u.upper : u.ground) === 'office' || r.b.use === 'office' || r.b.use === 'bank';
  }
  remove(p) {
    if (p.spot) p.spot.used = null;
    if (p.next?.spot) p.next.spot.used = null;
    p.dead = true;
    if (p.who) this.E.town.lost(p);
    const i = this.people.indexOf(p);
    if (i >= 0) this.people.splice(i, 1);
  }
  release(ch) {
    for (const p of this.people.slice()) if (p.ch === ch || p.to2 === ch) this.remove(p);
    for (const r of ch.sub) r.gone = true;
  }
  reset() {
    this.people.slice().forEach((p) => this.remove(p));
    this.cars.length = 0;
    this.primed = false;
  }
  navOf(p) {
    if (p.room && p.room.f > 0) return (p.room.nav ||= buildNav(p.ch, p.room, this.E.activePart));
    return (p.ch.nav ||= buildNav(p.ch, null, this.E.activePart));
  }
  groundAt(p) {
    if (p.still || p.ch?.l?.valley || p.y < -1 || (p.y > 4 && upOn(p.x, p.y, p.z) !== null) || p.ch?.l?.ramp)
      return this.E.floorAt(p.x, p.z, p.y, p.y);
    if (!p.ch?.l) return 0.035;
    if (p.room && p.room.f > 0) return p.room.y;
    const l = p.ch.l,
      a = Math.max(Math.abs(p.x - l.x), Math.abs(p.z - l.z));
    if (a > 20.95) return l.stride?.(p.x - l.x, p.z - l.z) ?? 0.035;
    const up = l.level?.(p.x - l.x, p.z - l.z);
    if (up !== undefined) return up;
    for (const b of p.ch.buildings)
      if (Math.abs(p.x - b.x) < b.w / 2 + 0.1 && Math.abs(p.z - b.z) < b.d / 2 + 0.1) return b.base + 0.015;
    return l.park ? 0.21 : 0.155;
  }
  homely(use) {
    return use === 'house' || use === 'apartments';
  }
  residential(r) {
    return (USES[r.b.use].upper === 'flat' && r.f > 0) || this.homely(r.b.use);
  }
  wants(s, home) {
    // how attractive a spot is right now
    if (s.used || (s.p && !s.p.alive) || (s.when && !s.when(this.hour))) return 0;
    const h = this.hour,
      night = h >= 22.5 || h < 6.3;
    if (s.act === 'sleep')
      return s.role === 'Patient' ? 3 : s.b?.use === 'hotel' ? (night ? 4 : 0.12) : night ? 9 : home ? 0.05 : 0.1;
    if (home && night) return 0.12;
    if (s.act === 'cook' || s.act === 'eat')
      return (h > 6.5 && h < 9) || (h > 11.5 && h < 14) || (h > 17.5 && h < 21) ? 3 : 0.7;
    if (s.act === 'tv') return h > 17 ? 3 : 1;
    return 1;
  }
  choose(list, home, kid) {
    let sum = 0;
    const w = list.map((s) => {
      const v = (!!s.kid && !kid ? 0 : s.kid && kid ? 3 : 1) * this.wants(s, home);
      sum += v;
      return v;
    });
    if (sum <= 0) return null;
    let q = Math.random() * sum;
    for (let i = 0; i < list.length; i++) if ((q -= w[i]) <= 0 && w[i] > 0) return list[i];
    return null;
  }
  // Guards work nights; everybody else goes home at closing time.
  quota(r) {
    const u = r.b.use,
      open = isOpen(u, this.hour),
      S = r.spots.filter((s) => !s.when || s.when(this.hour)),
      staff = S.filter((s) => s.staff).length,
      pub = S.length - staff,
      h = this.hour,
      home = this.residential(r);
    if (home) {
      const night = h >= 22 || h < 7;
      return {
        staff: 0,
        pub: Math.min(
          pub,
          r.b.use === 'house'
            ? night
              ? r.f
                ? 3
                : 0
              : h > 8.5 && h < 16
                ? 2
                : 3
            : night
              ? 3
              : h > 8.5 && h < 16
                ? 2
                : 4,
        ),
      };
    }
    if (!open) return { staff: S.filter((s) => s.guard).length, pub: 0 };
    const busy =
      {
        cafe: 0.55,
        restaurant: (h > 11 && h < 14) || h > 17 ? 0.6 : 0.25,
        aquarium: 0.6,
        school: 0.85,
        theatre: 0.7,
        library: 0.35,
        gym: 0.5,
        hospital: 0.6,
        museum: 0.45,
        arcade: 0.5,
        cityhall: 0.6,
      }[u] ?? 0.32;
    const cap = u === 'school' ? 26 : u === 'theatre' ? 34 : u === 'cityhall' ? 26 : 16;
    return {
      staff: Math.min(u === 'cityhall' ? 26 : u === 'camp' ? 16 : 14, Math.ceil(staff * 0.85)),
      pub: Math.min(cap, Math.round(pub * (r.f > 0 && u === 'office' ? 0.3 : busy))),
    };
  }
  // Whether there is no place for one more person indoors. The one farthest away goes first.
  crowded(r) {
    let n = 0;
    for (const q of this.people)
      if (q.room) {
        n++;
        q.dist = Math.hypot(q.x - this.E.player.x, q.z - this.E.player.z);
      }
    if (n < 150) return false;
    let far = null;
    for (const q of this.people) if (q.dist > 38 && q.room && q.room !== r && (!far || q.dist > far.dist)) far = q;
    if (!far) {
      r.check = 1.5;
      r.short = true;
      return true;
    }
    this.remove(far);
    return false;
  }
  // seen: the player is in there, so nobody may appear out of thin air. Most places are filled with the people who live and work there (town.js); guards, patients and visitors from elsewhere are not in the census.
  populate(r, seen = false) {
    if (r.b.burning || this.E.flat?.mine(r.b, r.f)) return;
    const q = this.quota(r),
      home = this.residential(r),
      here = this.people.filter((p) => p.room === r || (p.spot && r.spots.includes(p.spot)));
    let ns = here.filter((p) => p.staff).length,
      np = here.length - ns;
    const add = (staff) => {
      if (this.crowded(r)) return false;
      let list = r.spots.filter((s) => !!s.staff === staff && !(s.guard && this.E.relief.empty(r.ch, s)));
      if (staff) {
        const g = list.filter((s) => s.guard && !s.used);
        if (g.length && !this.E.battle?.holds(r.ch)) list = g;
        else if (!home && !isOpen(r.b.use, this.hour)) return false;
      }
      if (this.E.battle?.holds(r.ch)) list = list.filter((s) => !s.guard);
      const s = this.choose(list, home, Math.random() < 0.5);
      if (!s) return false;
      const p = this.person({
        six: this.business(r) ? (this.people.some((q) => q.six && q.room === r) ? 0.1 : 0.8) : 0.07,
        role: s.role,
        staff,
        kid: s.kid || (home && !staff && s.act !== 'sleep' && Math.random() < 0.18 && !SEATED.has(s.act)),
        formal: r.b.use === 'office' && Math.random() < 0.6,
      });
      p.ch = r.ch;
      p.room = r;
      if (s.guard) this.uniform(p).guard = true;
      this.occupy(p, s);
      p.until = this.t + rnd(6, 45);
      return true;
    };
    if (this.E.town?.runs(r.b)) {
      let n = this.E.town.fill(r, seen);
      if (seen) return;
      for (const s of r.spots) if (s.guard && !s.used && !add(true)) break;
      while (n-- > 0 && add(false));
      return;
    }
    if (seen) return;
    while (ns < q.staff && add(true)) ns++;
    while (np < q.pub && add(false)) np++;
  }
  occupy(p, s) {
    if (p.spot && p.spot !== s) p.spot.used = null;
    s.used = p;
    p.spot = s;
    p.state = 'act';
    p.act = s.act;
    p.homing = false;
    p.tries = 0;
    if (s.guard && p.guard) p.stand = { kind: 'spot', key: (p.ch || s.b?.ch).key, id: postId(s), spot: s };
    p.x = s.x;
    p.z = s.z;
    p.y = s.y;
    p.yaw = s.yaw;
    if (s.b && s.f === 0) p.room = s.b.rooms[0] || p.room;
    const sleeper = s.act === 'sleep';
    p.until = this.t + (sleeper ? rnd(90, 200) : p.staff ? rnd(18, 50) : SEATED.has(s.act) ? rnd(22, 60) : rnd(9, 24));
    if (p.who) this.E.town.settled(p, s);
  }
  go(p, x, z, then) {
    p.path = null;
    p.state = 'plan';
    p.goal = [x, z];
    p.then = then;
    this.queue.push(p);
  }
  toSpot(p, s) {
    if (p.spot) p.spot.used = null;
    p.spot = s;
    s.used = p;
    this.go(p, s.ax, s.az, 'spot');
  }
  think(p) {
    if (p.scene) return (p.caper ? p.scene : this.E.scenes).think(p);
    if (p.brigade) return this.E.fire.think(p);
    if (p.trapped) {
      p.state = 'act';
      p.act = 'cough';
      p.until = 1e9;
      return;
    }
    if (p.star && !(p.fear > 0)) return this.starThink(p);
    if (p.mayor) return this.mayorThink(p);
    if (p.haul) return this.E.town.haul(p);
    if (p.leaving) return this.leaveThink(p);
    if (p.homing) return this.homeThink(p);
    if (p.patrol) return this.beatThink(p);
    if (p.works) {
      p.fear = 0;
      return this.E.crew.think(p);
    }
    p.act = 'idle';
    const r = p.room;
    if (p.fear > 0) {
      p.fear = 0;
    }
    if (p.who && this.E.town.think(p)) return;
    if (r && !r.gone) {
      const home = this.residential(r),
        open = home || p.guard || (isOpen(r.b.use, this.hour) && !(p.spot?.when && !p.spot.when(this.hour)));
      if (
        (r.f === 0 && !p.staff && (!open || Math.random() < (home ? 0.1 : 0.38))) ||
        (r.f === 0 && p.staff && !open)
      ) {
        p.staff = false;
        if (p.spot) {
          p.spot.used = null;
          p.spot = null;
        }
        p.room = null;
        return this.think(p);
      }
      if (!p.staff && !p.who && Math.random() < 0.14) {
        const o = r.b.rooms.filter((q) => q?.spots && q !== r && !q.gone);
        if (o.length) {
          const q = pick(o),
            s = this.choose(
              q.spots.filter((s) => !s.staff),
              home,
              p.kid,
            );
          if (s) {
            if (p.spot) p.spot.used = null;
            p.spot = null;
            s.used = p;
            p.next = { room: q, spot: s };
            return this.go(p, r.b.liftX, r.b.liftZ, 'lift');
          }
        }
      }
      const s = this.choose(
        r.spots.filter((s) => !!s.staff === p.staff && s !== p.spot && (!p.staff || !s.role || s.role === p.role)),
        home,
        p.kid,
      );
      if (s) return this.toSpot(p, s);
      p.state = 'act';
      p.act = p.spot ? p.spot.act : 'idle';
      p.until = this.t + rnd(14, 40);
      return;
    }
    p.room = null;
    const ch = p.ch,
      q = Math.random(),
      night = this.hour > 22 || this.hour < 6;
    // Markets, courts and benches where a street is missing draw people in.
    if (ch.l.sides && !night && !this.rain && !p.dog && Math.random() < 0.34) {
      const s = this.choose(
        ch.spots.filter((s) => !s.staff && Math.max(Math.abs(s.x - ch.l.x), Math.abs(s.z - ch.l.z)) > 21),
        false,
        p.kid,
      );
      if (s) return this.toSpot(p, s);
    }
    if (q < (p.dog ? 0.12 : this.rain ? 0.62 : 0.44)) {
      const L = [
        ...ch.spots.filter((s) => !s.staff && !this.rain),
        ...ch.buildings.flatMap((b) =>
          b.rooms[0]?.spots && !this.homely(b.use) && isOpen(b.use, this.hour)
            ? b.rooms[0].spots.filter((s) => !s.staff && s.act !== 'sleep' && s.role !== 'Student')
            : [],
        ),
      ];
      const s = this.choose(L, false, p.kid);
      if (s) return this.toSpot(p, s);
    }
    if (q < 0.52 && night) {
      const homes = ch.buildings.filter((b) => this.homely(b.use) && b.rooms[0]?.spots);
      if (homes.length) {
        const s = this.choose(
          pick(homes).rooms[0].spots.filter((s) => !s.staff),
          true,
          p.kid,
        );
        if (s) return this.toSpot(p, s);
      }
    }
    if (q < 0.9) {
      const o = [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]
        .map(([a, b]) => ({ a, b, n: this.E.chunks.get(ch.ix + a + ',' + (ch.iz + b)) }))
        .filter((o) => o.n?.detail && !o.n.l.estate && !o.n.l.valley);
      if (o.length) return this.crossTo(p, pick(o));
    }
    const s = rnd(-18, 18),
      k = Math.random() < 0.5 ? 19.6 : -19.6;
    Math.random() < 0.5 ? this.go(p, ch.l.x + s, ch.l.z + k, 'think') : this.go(p, ch.l.x + k, ch.l.z + s, 'think');
  }
  arrive(p) {
    const t = p.then;
    p.then = null;
    if (p.scene) return this.think(p);
    if (t === 'spot' && p.spot) {
      const s = p.spot;
      if (s.p && !s.p.alive) {
        s.used = null;
        p.spot = null;
        return this.think(p);
      }
      if (s.b) {
        p.room = s.b.rooms[s.f];
        if (!p.role) p.role = null;
      }
      p.state = 'settle';
      p.k = 0;
      p.sx = p.x;
      p.sz = p.z;
      return;
    }
    if (t === 'brigade') return this.E.fire.arrived(p);
    if (t === 'gawk' && p.gawk) return this.E.fire.gawk(p);
    if (t === 'door') return this.E.town.atDoor(p);
    if (t === 'haul' && p.haul) return this.E.town.hauled(p);
    if (t === 'lift' && p.next && 'vanish' in p.next) {
      const n = p.next;
      p.next = null;
      return this.E.town.lifted(p, n);
    }
    if (t === 'lift' && p.next) {
      const { room, spot } = p.next;
      p.next = null;
      if (room.gone) {
        return this.think(p);
      }
      p.room = room;
      p.y = room.y;
      p.spot = spot;
      this.go(p, spot.ax, spot.az, 'spot');
      return;
    }
    if (t === 'work' && p.works) return this.E.crew.arrived(p);
    if (p.mayor) {
      p.state = 'think';
      return;
    }
    if (t === 'flee') {
      this.flee(p, ...p.from);
      return;
    }
    if (t === 'kerb') {
      p.state = 'wait';
      p.act = 'idle';
      return;
    }
    p.state = 'pause';
    p.act = Math.random() < 0.4 ? 'phone' : 'idle';
    p.until = this.t + rnd(0.5, 4);
  }
  signal(I, K, t = this.t) {
    if (this.E.fest?.holds(I, K)) return { z: 'r', x: 'r', ago: 9 };
    if (ringAt(I, K)) return { z: 'g', x: 'g', ago: 2.5 };
    if (freeCrossing(K)) return { z: 'g', x: 'r', ago: 9 };
    const o = (((I * 7 + K * 11) % CYCLE) + CYCLE) % CYCLE,
      c = (t + o) % CYCLE,
      s = { z: 'r', x: 'r', ago: 0 };
    if (c < 10) {
      s.z = 'g';
      s.ago = c;
    } else if (c < 12) s.z = 'y';
    else if (c < 13.5);
    else if (c < 23.5) {
      s.x = 'g';
      s.ago = c - 13.5;
    } else if (c < 25.5) s.x = 'y';
    return s;
  }
  step(p, dt) {
    const pl = this.E.player;
    p.dist = Math.hypot(p.x - pl.x, p.z - pl.z);
    if (p.state === 'down') {
      this.fallen(p, dt);
      return;
    }
    if (p.state === 'beam') return;
    if (p.soldier) {
      this.E.squad.step(p, dt);
      return;
    }
    if (p.bike) {
      if (p.talk > 0) p.talk -= dt;
      this.E.bikes.cycle(p, dt);
      return;
    }
    if (p.talk > 0) {
      p.talk -= dt;
      if (!SEATED.has(p.act) && p.act !== 'sleep') p.yaw = turning(p.yaw, Math.atan2(pl.x - p.x, pl.z - p.z), dt);
      if (p.state !== 'act') return;
    }
    if (p.state === 'act' || p.state === 'wait') p.go = 0.3;
    switch (p.state) {
      case 'hunt':
        this.hunt(p, dt);
        break;
      case 'escort':
        this.E.capture.step(p, dt);
        break;
      case 'think':
        this.think(p);
        break;
      case 'plan':
        break;
      case 'walk':
      case 'crossing': {
        const g = p.path[p.i];
        if (!g) {
          if (p.state === 'crossing') {
            p.ch = p.cross.n;
            p.cross = null;
            p.state = 'think';
            break;
          }
          this.arrive(p);
          break;
        }
        const dx = g[0] - p.x,
          dz = g[1] - p.z,
          d = Math.hypot(dx, dz);
        if (d < 0.22) {
          p.i++;
          break;
        }
        let sp =
            p.speed *
            (p.fear > 0 ? 2.9 : p.state === 'crossing' ? 1.15 : this.rain && !p.room ? 1.3 : 1) *
            (p.kid ? 0.95 : 1),
          ux = dx / d,
          uz = dz / d;
        // Nobody is at full speed with their first step, or stops dead where they were going.
        p.go = p.fear > 0 ? 1 : Math.min(1, (p.go ?? 1) + dt * 2.2);
        sp *= p.go;
        if (p.then && p.i === p.path.length - 1 && !(p.fear > 0)) sp *= Math.min(1, 0.35 + d * 0.9);
        if (!p.six && !(p.fear > 0)) sp *= heading(Math.abs(angle(Math.atan2(ux, uz) - p.yaw)));
        // Give way to one another and to the player.
        let ox = 0,
          oz = 0;
        if (p.dist < 45)
          for (const q of this.near(p)) {
            const ax = p.x - q.x,
              az = p.z - q.z,
              r = Math.hypot(ax, az);
            if (q === p || r > 0.95 || r < 0.001 || Math.abs(q.y - p.y) > 1) continue;
            const f = (0.95 - r) * 1.6;
            ox += (ax / r) * f + uz * f * 0.55;
            oz += (az / r) * f - ux * f * 0.55;
          }
        if (!this.E.getVehicle() && Math.abs(pl.y - p.y) < 1) {
          const ax = p.x - pl.x,
            az = p.z - pl.z,
            r = Math.hypot(ax, az);
          if (r < 1.1 && r > 0.01) {
            // Where they are going, the player stands: this is as close as they come.
            if (p.i === p.path.length - 1 && Math.hypot(g[0] - pl.x, g[1] - pl.z) < 1.1) {
              p.i++;
              break;
            }
            const f = (1.1 - r) * 3;
            ox += (ax / r) * f + uz * f * 0.55;
            oz += (az / r) * f - ux * f * 0.55;
          }
        }
        let nx = p.x + (ux * sp + ox) * dt,
          nz = p.z + (uz * sp + oz) * dt;
        if (
          (ox || oz) &&
          ((p.state === 'walk' && !isFree(this.navOf(p), nx, nz)) ||
            (p.dist < 45 && this.E.blocked(nx, p.y + 0.02, nz, 0.27, undefined, false)))
        ) {
          nx = p.x + ux * sp * dt;
          nz = p.z + uz * sp * dt;
        }
        p.v = Math.hypot(nx - p.x, nz - p.z) / Math.max(dt, 0.001);
        p.x = nx;
        p.z = nz;
        tread(p, dt);
        p.yaw += angle(Math.atan2(ux + ox * 0.2, uz + oz * 0.2) - p.yaw) * Math.min(1, dt * 7);
        const gy = this.groundAt(p);
        p.y += (gy - p.y) * Math.min(1, dt * 14);
        if (p.fear > 0) p.fear -= dt;
        break;
      }
      case 'wait': {
        const c = p.cross;
        if (!c?.n || !this.E.chunks.has(c.n.key)) {
          p.cross = null;
          p.state = 'think';
          break;
        }
        p.yaw = turning(p.yaw, Math.atan2(c.x - p.x, c.z - p.z), dt);
        const s = this.signal(c.I, c.K);
        if (c.free || (s[c.axis] === 'g' && s.ago > 0.6 && s.ago < 2.6 + (p.seed % 1))) {
          p.path = [[p.x + (c.x - p.x), p.z + (c.z - p.z)]];
          p.i = 0;
          p.state = 'crossing';
        }
        break;
      }
      case 'pause':
        if (this.t > p.until) p.state = 'think';
        break;
      case 'settle': {
        const s = p.spot;
        if (!s) {
          p.state = 'think';
          break;
        }
        p.k = Math.min(1, p.k + dt * 1.9);
        const e = p.k * p.k * (3 - 2 * p.k);
        p.x = p.sx + (s.x - p.sx) * e;
        p.z = p.sz + (s.z - p.sz) * e;
        p.y += (s.y - p.y) * e;
        p.yaw += angle(s.yaw - p.yaw) * Math.min(1, dt * 8);
        p.act = e > 0.35 ? s.act : 'idle';
        if (p.k >= 1) this.occupy(p, s);
        break;
      }
      case 'act':
        if (p.spot?.when && !p.spot.when(this.hour)) p.until = Math.min(p.until, this.t + (p.seed % 6));
        if (p.want !== undefined && !(p.talk > 0)) p.yaw = turning(p.yaw, p.want, dt, 2.5, 2.6);
        if (p.spot?.p && !p.spot.p.alive) {
          p.spot.used = null;
          p.spot = null;
          p.state = 'think';
          break;
        }
        if (this.t > p.until) {
          const s = p.spot;
          if (s && Math.abs(s.ax - s.x) + Math.abs(s.az - s.z) > 0.1) {
            p.x = s.ax;
            p.z = s.az;
          }
          p.state = 'think';
        }
        break;
    }
  }
  // ---------- Knocked out ----------
  // Anybody can be taken out. They drop where they are, lie there for a while, and then they are gone.
  // (x,z) is where the blow came from; force 1 is a punch, 4 an explosion.
  seated(p) {
    return SEATED.has(p.act) && p.state === 'act';
  }
  down(p, x, z, force = 1, how = force > 2 ? 'blast' : 'punch') {
    // Nobody can harm a child: whatever happens, they are off in time.
    if (p.kid) {
      if (!p.dead && p.state !== 'beam' && p.act !== 'sleep') this.flee(p, x, z);
      return false;
    }
    if (p.state === 'down' || p.dead) return false;
    if (p.boss > 0 && this.E.battle.strike(p, x, z, force)) return false;
    if (p.tough > 0 && this.E.elite.withstand(p, force, how)) return false;
    const E = this.E,
      s = p.spot,
      at = Math.atan2(x - p.x, z - p.z),
      l = Math.hypot(p.x - x, p.z - z);
    let ux = l > 0.05 ? (p.x - x) / l : Math.sin(p.yaw),
      uz = l > 0.05 ? (p.z - z) / l : Math.cos(p.yaw);
    p.fx = p.x;
    p.fz = p.z;
    p.pace =
      p.state === 'walk' || p.state === 'crossing'
        ? p.speed * (p.fear > 0 ? 1.6 : 1)
        : p.state === 'hunt'
          ? p.v || 0
          : 0;
    if (s) {
      s.used = null;
      s.rest = this.t + 60;
      p.spot = null;
      if (p.state === 'act' && s.ax !== undefined) {
        p.fx = s.ax;
        p.fz = s.az;
      }
    }
    if (p.next) {
      p.next.spot.used = null;
      p.next = null;
    }
    if (p.star) this.starRest = this.t + 45;
    if (p.mayor) this.mayorRest = this.t + 45;
    if (p.warden) this.E.relief.lost(p);
    Object.assign(p, { alarm: null, homing: false, found: false });
    const from = p.fx,
      far = p.fz,
      reach = force * 0.45;
    for (let d = 0.15; d <= reach; d += 0.15) {
      const a = from + ux * d,
        b = far + uz * d;
      if (E.blocked(a, p.y + 0.02, b, 0.28)) break;
      p.fx = a;
      p.fz = b;
    }
    // Struck from the front they fall on their back, from behind on their face; the other way round if a wall is in the way.
    p.fall = Math.cos(at - p.yaw) >= 0 ? 1 : -1;
    p.fyaw = p.fall > 0 ? at : at + Math.PI;
    const room = (a, b) => [0.5, 1.1, 1.65].every((k) => !E.blocked(p.fx + a * k, p.y + 0.02, p.fz + b * k, 0.2));
    // No room either way: along the wall.
    if (!room(ux, uz)) {
      if (room(-ux, -uz)) p.fall = -p.fall;
      else
        for (const t of [0.8, -0.8, 1.57, -1.57, 2.35, -2.35]) {
          const a = ux * Math.cos(t) - uz * Math.sin(t),
            b = ux * Math.sin(t) + uz * Math.cos(t);
          if (room(a, b)) {
            p.fall = 1;
            p.fyaw = Math.atan2(-a, -b);
            break;
          }
        }
    }
    Object.assign(p, {
      state: 'down',
      act: 'down',
      path: null,
      then: null,
      cross: null,
      fear: 0,
      talk: 0,
      v: 0,
      floor: p.up || p.soldier ? p.y : null,
      vy: force > 2 ? 3 + force * 0.5 : 0,
      until: this.t + 14,
    });
    if (!p.six && !p.mayor && !p.wraith) p.rag = this.limp(p, ux, uz, force, how);
    if (p.who) this.E.town.fell(p);
    this.E.services.call(p);
    return true;
  }
  runOver(p, veh) {
    if (p.kid) {
      this.dodge(p, veh);
      return;
    }
    const E = this.E,
      v = Math.abs(veh.speed);
    p.killed = true;
    this.down(p, veh.x, veh.z, Math.min(4.5, 1 + v * 0.16), 'car');
    veh.speed *= 0.93;
    E.sound('punch', 1.5);
    E.puff(p.x, p.y + 0.6, p.z, 0.6, 3);
    E.notify('You ran over ' + p.name);
    E.cover.event('runover', p.x, p.z);
    this.scare(p.x, p.z, 18);
  }
  // A child jumps out of the way of a car, and whoever is driving has some explaining to do.
  dodge(p, veh) {
    const E = this.E,
      s = Math.sin(veh.yaw),
      q = Math.cos(veh.yaw),
      l = (p.x - veh.x) * q - (p.z - veh.z) * s;
    for (const k of l < 0 ? [-1, 1] : [1, -1]) {
      const d = 2.1 - Math.abs(l) * (Math.sign(l) === k ? 1 : -1),
        x = p.x + q * k * d,
        z = p.z - s * k * d;
      if (!E.blocked(x, p.y + 0.02, z, 0.25)) {
        p.x = x;
        p.z = z;
        break;
      }
    }
    if (!(p.fear > 0)) {
      E.notify(p.name + ' jumped out of the way');
      E.cover.event('crash', p.x, p.z);
      this.scare(p.x, p.z, 9);
    }
    if (p.state !== 'beam') this.flee(p, veh.x, veh.z);
  }
  limp(p, dx, dz, force, how) {
    p.gone = [p.x, p.z, 0];
    return new Ragdoll({ dx, dz, force, how, size: p.scale }, this.solid);
  }
  // What a falling body can lie on and bump into.
  get solid() {
    return (this.hard ||= {
      ground: (x, z, y) => this.E.floorAt(x, z, y, y),
      solid: (x, y, z, r) => this.E.blocked(x, y - 0.06, z, r, 0.12),
    });
  }
  // Falls by its own weight once it has been seen (body()); whoever nobody looks at just lies down.
  tumble(p, dt) {
    const R = p.rag;
    if (!R) return false;
    if (!R.on) {
      if (++p.gone[2] < 4) return true;
      p.rag = null;
      return false;
    }
    R.update(dt);
    const l = R.lying();
    p.x = l.x;
    p.z = l.z;
    p.y = l.y;
    p.fall = l.fall;
    if (p.floor !== null) p.floor = l.y;
    const c = !R.asleep || p.dist < 30 ? this.hit(p.x, p.z, 0.15, p.y) : null,
      v = c && !c.parked ? c.v || 0 : 0;
    if (Math.abs(v) > 2)
      R.push(p.x, p.y, p.z, -Math.sin(c.yaw) * v * dt * 5, 0.5 * dt * 5, -Math.cos(c.yaw) * v * dt * 5, 1.4);
    return true;
  }
  // On their feet again: from where they lay.
  rise(p) {
    const l = p.rag.on && p.rag.lying();
    p.rag = null;
    if (!l) return;
    if (l.yaw !== null) p.yaw = l.yaw;
    pose(p.cur, 'down', 0, 0);
  }
  fallen(p, dt) {
    if (!this.tumble(p, dt)) {
      const k = Math.min(1, dt * 6);
      p.x += (p.fx - p.x) * k;
      p.z += (p.fz - p.z) * k;
      p.yaw += angle(p.fyaw - p.yaw) * Math.min(1, dt * 9);
      p.vy -= 14 * dt;
      const g = p.floor ?? this.groundAt(p);
      p.y = Math.max(g, p.y + p.vy * dt);
      if (p.y === g) p.vy = 0;
    }
    if (this.t > p.until && p.soldier) {
      this.E.squad.fallen(p);
      return;
    }
    // Nobody dissolves in front of the player: they lie there as long as somebody looks, up to a point.
    if (this.t > p.until && !this.E.services.awaits(p) && (!this.inView(p) || p.dist > 45 || this.t > p.until + LIE)) {
      if (p.dist < 45 && this.inView(p)) this.E.puff(p.x, p.y + 0.3, p.z, 0.8, 4);
      this.remove(p);
    }
  }
  near(p) {
    return this.hash.get(Math.floor(p.x / 3) + ',' + Math.floor(p.z / 3)) || [];
  }
  // Returns how many wardens heard it.
  scare(x, z, r) {
    const heard = this.rouse(x, z, r * HEAR);
    this.E.pigeons?.scare(x, z, r);
    this.E.address?.fright(x, z, r);
    this.E.fest?.fright(x, z, r);
    for (const p of this.people) {
      if (p.bike && Math.hypot(p.x - x, p.z - z) < r) p.bike.hurry = 6;
      if (
        p.bike ||
        p.still ||
        p.soldier ||
        p.guide ||
        p.act === 'sleep' ||
        (p.warden && !p.guard) ||
        p.state === 'down' ||
        Math.hypot(p.x - x, p.z - z) > r
      )
        continue;
      if (p.guard || p.mayor) {
        if (p.state === 'act') p.yaw = Math.atan2(x - p.x, z - p.z);
        continue;
      }
      this.flee(p, x, z);
    }
    return heard;
  }
  // Runs for the far end of the block, away from x, z.
  flee(p, x, z) {
    if (p.spot) {
      p.spot.used = null;
      p.spot = null;
    }
    if (p.next) {
      p.next.spot.used = null;
      p.next = null;
    }
    if (p.state === 'crossing') return;
    p.cross = null;
    p.fear = rnd(4, 7);
    const n = this.navOf(p);
    let b = null,
      bd = 0;
    for (let i = 0; i < 9; i++) {
      const a = n.x0 + Math.random() * n.W * n.c,
        c = n.z0 + Math.random() * n.H * n.c;
      if (!isFree(n, a, c)) continue;
      const d = Math.hypot(a - x, c - z);
      if (d > bd) {
        bd = d;
        b = [a, c];
      }
    }
    if (b) {
      this.go(p, b[0], b[1], 'think');
      if (p.room && p.room.f === 0) p.room = null;
    }
  }
  dirty(ch) {
    ch.nav = null;
    for (const r of ch.sub) r.nav = null;
  }
  // ---------- The modelled resident ----------
  // One of each design, in its original colours. They live on the first block, so they are always easy to find.
  starCheck() {
    if (!this.crowd.ready || this.starRest > this.t || this.people.filter((p) => p.star).length === 2) return;
    const look = this.people.some((p) => p.star && p.look === 0) ? 1 : 0,
      ch = this.E.chunks.get('0,0');
    if (!ch?.detail) return;
    const n = (ch.nav ||= buildNav(ch, null, this.E.activePart));
    for (const [x, z] of [
      [18.4, 12.6],
      [19.6, 12],
      [19.6, 8],
      [19.6, 0],
      [-19.6, 0],
      [0, 19.6],
    ]) {
      if (
        !isFree(n, x, z) ||
        this.people.some((p) => p.star && Math.hypot(x - p.x, z - p.z) < 0.9) ||
        Math.hypot(x - this.E.player.x, z - this.E.player.z) < 1.2
      )
        continue;
      // Never a Bob: he would keep his six legs, and with them the simple body when no other is free.
      const p = this.person({ six: 0 }),
        C = (h) => new THREE.Color(h);
      Object.assign(p, {
        star: true,
        original: true,
        x,
        z,
        ch,
        y: 0.16,
        yaw: 0.6,
        state: 'pause',
        act: 'idle',
        until: this.t + 7,
        turn: 0,
        scale: 1,
        wide: 1,
        kind: 0,
        female: false,
        tail: false,
        speed: 1.3,
        style: 'antennae',
        skin: C(0x3fb8a4),
        eye: C(0xffd24a),
        hair: C(0xf08020),
        top: C(0xc8402c),
        sleeve: C(0x3fb8a4),
        bottom: C(0xcdb592),
        shin: C(0xe8e2d6),
        shoe: C(0x5a3a26),
        hat: null,
        over: null,
        coat: null,
        skirt: null,
        bag: null,
        look,
      });
      if (look)
        Object.assign(p, {
          female: true,
          scale: 0.98,
          skin: C(0x4aa3c4),
          sleeve: C(0x4aa3c4),
          shin: C(0x4aa3c4),
          top: C(0xd9a02c),
          skirt: C(0xd9a02c),
          bottom: C(0x24406e),
          shoe: C(0x24406e),
        });
      return;
    }
  }
  // Stroll, sit, stroll, stand about. Never leaves the block.
  starThink(p) {
    p.fear = 0;
    p.room = null;
    p.act = 'idle';
    const ch = p.ch,
      L = ch.l;
    if (p.turn++ % 2) {
      const s = ch.spots
        .filter((s) => !s.staff && !s.used && SEATED.has(s.act) && s.act !== 'swing' && (!s.p || s.p.alive))
        .sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
      if (s) return this.toSpot(p, s);
    }
    const s = rnd(-16, 16),
      k = p.x > L.x ? 19.6 : -19.6;
    this.go(p, L.x + k, L.z + s, 'think');
  }
  // ---------- The mayor ----------
  // There is one, who lives in the office at City Hall: standing at one place, then walking slowly to the next. Never runs or sits down, and only leaves for the daily address (address.js).
  mayorCheck() {
    if (!this.crowd.models[MAYOR] || this.mayorRest > this.t || this.people.some((p) => p.mayor)) return;
    const ch = this.E.chunks.get('0,1'),
      b = ch?.detail ? ch.buildings[0] : null,
      r = b?.rooms[0];
    if (!r?.spots || !b.mayor) return;
    const C = (h) => new THREE.Color(h),
      p = this.person({ role: 'Mayor' }),
      [x, z, yaw] = b.mayor[0];
    Object.assign(p, {
      mayor: true,
      plain: true,
      original: true,
      look: MAYOR,
      six: false,
      name: 'Mayor ' + p.name.split(' ').pop(),
      x,
      z,
      yaw,
      y: b.base + 0.015,
      ch,
      room: r,
      state: 'act',
      act: 'idle',
      until: this.t + rnd(8, 20),
      turn: 0,
      scale: 1.12,
      wide: 1,
      speed: 0.62,
      female: false,
      kid: false,
      tail: false,
      bag: null,
      skirt: null,
      style: 'antennae',
      skin: C(0x6f8f3a),
      hair: C(0xb08a5a),
      eye: C(0xffb52e),
      top: C(0x6a1c22),
      sleeve: C(0x6a1c22),
      bottom: C(0x26262c),
      shin: C(0x26262c),
      shoe: C(0x4a2c1c),
      hat: C(0x17171a),
      coat: C(0x6a1c22),
      over: null,
    });
  }
  mayorThink(p) {
    p.fear = 0;
    const L = p.ch.buildings[0]?.mayor,
      to = this.E.address?.stand();
    if (!L) return this.remove(p);
    if (to) {
      p.act = 'idle';
      p.moved = false;
      p.room = null;
      p.speed = 0.95;
      if (Math.hypot(to[0] - p.x, to[1] - p.z) < 0.45) {
        p.podium = true;
        p.want = to[2];
        p.state = 'act';
        p.until = 1e9;
      } else {
        p.podium = false;
        p.want = undefined;
        this.go(p, to[0], to[1], 'think');
      }
      return;
    }
    if (p.podium !== undefined) {
      p.podium = undefined;
      p.speed = 0.62;
      p.room = p.ch.buildings[0].rooms[0];
    }
    const at = L[p.turn];
    if (at && Math.hypot(at[0] - p.x, at[1] - p.z) < 0.4 && p.moved) {
      p.moved = false;
      p.yaw = angle(p.yaw);
      p.want = at[2];
      p.state = 'act';
      p.act = 'idle';
      p.until = this.t + rnd(16, 40);
      return;
    }
    p.turn = (p.turn + 1 + Math.floor(Math.random() * (L.length - 1))) % L.length;
    p.moved = true;
    p.want = undefined;
    p.act = 'idle';
    this.go(p, L[p.turn][0], L[p.turn][1], 'think');
  }
  // ---------- Wardens ----------
  // They run straight at the player where they can, and use the block's walking grid where walls are in the way.
  uniform(p) {
    return Object.assign(p, {
      scale: rnd(1.12, 1.2),
      style: p.style === 'crest' ? 'crest' : 'antennae',
      tail: false,
      bag: null,
    });
  }
  // Wardens on guard at a bank or on patrol nearby leave their post and join the chase. From then on they are like any other.
  callGuards() {
    const L = this.people.filter((p) => this.free(p) && p.dist < (p.guard && !p.patrol ? 35 : 60));
    for (const p of L) this.muster(p);
    return L;
  }
  // During a chase, whoever stands close enough to hear it, or sees it from afar, does not walk on by.
  joiners(near, far) {
    const pl = this.E.player;
    return this.people
      .filter(
        (p) =>
          this.free(p) &&
          p.dist < far &&
          Math.abs(p.y - pl.y) < 7 &&
          (p.dist < near || this.E.clear(p.x, p.y + 1.4, p.z, pl.x, pl.y + 1.3, pl.z)),
      )
      .map((p) => this.muster(p));
  }
  // A warden who is not in a chase, not leading anybody away and not sitting in a car.
  free(p) {
    return (
      p.warden &&
      !p.dead &&
      !p.yields &&
      !p.post &&
      !p.boss &&
      !p.raider &&
      p.y > -2 &&
      !['down', 'ride', 'escort', 'beam'].includes(p.state) &&
      !this.E.cover.wardens.includes(p) &&
      p.role !== 'Resistance'
    );
  }
  // Away from the post and into the fight. p.stand remembers where they belong.
  muster(p) {
    if (p.spot) {
      p.spot.used = null;
      p.spot = null;
    }
    if (p.next) {
      p.next.spot.used = null;
      p.next = null;
    }
    p.huntSpeed = p.general ? 5.4 : rnd(6.3, 7);
    Object.assign(p, {
      guard: false,
      patrol: false,
      unit: null,
      room: null,
      cross: null,
      act: 'idle',
      talk: 0,
      homing: false,
      site: false,
      alarm: null,
    });
    this.recall(p);
    return p;
  }
  // Shots, blows, explosions: every warden in earshot comes to look, whether they stand guard, walk their beat or are on their way home. Soldiers they find there they fight (squad.js); the player only if they know who that is.
  rouse(x, z, r) {
    if (this.E.player.y < -2) return 0;
    let n = 0;
    for (const p of this.people) {
      if (!p.warden || p.dead || Math.hypot(p.x - x, p.z - z) > r) continue;
      if (p.post) {
        if (p.state === 'hunt' && Math.hypot(p.x - x, p.z - z) < r * 0.8) {
          p.alert = true;
          p.calm = 0;
          n++;
        }
        continue;
      }
      if (this.free(p) && !p.seize) {
        n++;
        this.alert(p, x, z);
      }
    }
    return n;
  }
  alert(p, x, z) {
    if (this.E.cover.enlist(p)) return;
    if (this.E.atWar) {
      if (p.state !== 'hunt' || p.leaving) this.muster(p);
      return;
    }
    const a = p.alarm;
    if (a) {
      a.x = x;
      a.z = z;
      a.until = Math.max(a.until, this.t + ALARM);
      return;
    }
    if (p.state === 'hunt' && !p.leaving) {
      p.alarm = { x, z, until: this.t + ALARM };
      return;
    }
    this.muster(p);
    p.alarm = { x, z, until: this.t + ALARM + rnd(0, 5) };
    p.stun = rnd(0.15, 0.7);
    if (Math.random() < 0.3) this.E.sound('voice', this.E.nearness(p.x, p.z) * 0.7, [p.x, p.z]);
  }
  // A colleague on the ground is not something to step over.
  bodies() {
    for (const b of this.people)
      if (b.state === 'down' && b.warden && !b.found && this.t > b.until - 13)
        for (const p of this.people)
          if (
            p !== b &&
            this.free(p) &&
            !p.alarm &&
            Math.hypot(p.x - b.x, p.z - b.z) < 18 &&
            Math.abs(p.y - b.y) < 2 &&
            (Math.sin(p.yaw) * (b.x - p.x) + Math.cos(p.yaw) * (b.z - p.z) > 0 ||
              Math.hypot(p.x - b.x, p.z - b.z) < 4) &&
            this.E.clear(p.x, p.y + 1.5, p.z, b.x, b.y + 0.5, b.z)
          ) {
            b.found = true;
            this.rouse(b.x, b.z, 24);
            break;
          }
  }
  // ---------- Back to the post ----------
  toPost(p) {
    Object.assign(p, {
      leaving: false,
      homing: true,
      guard: true,
      patrol: p.stand.kind !== 'spot',
      alarm: null,
      state: 'think',
      path: null,
      act: 'idle',
      speed: rnd(1.6, 1.9),
      waiting: false,
      clutch: 0,
      room: null,
      lift: 0,
      aim: 0,
      foe: null,
    });
  }
  homeThink(p) {
    const S = p.stand,
      ch = S && this.E.chunks.get(S.key);
    if (!ch?.detail || p.up) {
      p.homing = false;
      p.stand = null;
      return this.dismiss(p);
    }
    const L = p.ch?.l;
    if (!L || L.valley || L.estate) return this.dismiss(Object.assign(p, { homing: false, stand: null }));
    if (this.ashore(p)) return;
    if (p.ch !== ch) {
      const a = Math.sign(ch.ix - p.ch.ix),
        b = Math.sign(ch.iz - p.ch.iz),
        way = [
          [a, 0],
          [0, b],
        ]
          .filter(([a, b]) => a || b)
          .map(([a, b]) => ({ a, b, n: this.E.chunks.get(p.ch.ix + a + ',' + (p.ch.iz + b)) }))
          .find((o) => o.n?.detail && !o.n.l.estate && !o.n.l.valley);
      if (!way) return this.dismiss(Object.assign(p, { homing: false, stand: null }));
      return this.crossTo(p, way);
    }
    if (S.kind === 'spot') {
      const s =
        S.spot && (!S.spot.used || S.spot.used === p) && !(S.spot.p && !S.spot.p.alive)
          ? S.spot
          : ch.sub.flatMap((r) => r.spots || []).find((s) => s.guard && !s.used);
      if (s) {
        // Nobody sees how they get past a door that has been buried.
        if ((p.tries = (p.tries || 0) + 1) > 4 && !this.inView(p) && !this.inView(s)) {
          p.homing = false;
          p.room = s.b.rooms[s.f];
          this.occupy(p, s);
          return;
        }
        return this.toSpot(p, s);
      }
    }
    Object.assign(p, { homing: false, patrol: true, tries: 0 });
    p.stand = { kind: 'beat', key: S.key, id: 'beat' };
    this.beatThink(p);
  }
  // To a neighbouring block, over the crossing and when the light is green, or at once where no street runs between (free).
  crossTo(p, { a, b, n }) {
    const ch = p.ch,
      k =
        ch.l.stadium && n.l.stadium
          ? a
            ? ch.iz < 0
              ? -1
              : 1
            : ch.ix === CORNER.x
              ? -1
              : 1
          : ch.l.cut
            ? -(a || b) * ch.l.cut
            : n.l.cut
              ? (a || b) * n.l.cut
              : (a ? p.z > ch.l.z : p.x > ch.l.x)
                ? 1
                : -1,
      x = a ? ch.l.x + a * 20.7 : ch.l.x + k * 19.4,
      z = b ? ch.l.z + b * 20.7 : ch.l.z + k * 19.4;
    p.cross = {
      a,
      b,
      n,
      x: x + a * 12.7,
      z: z + b * 12.7,
      I: ch.ix + (a ? (a > 0 ? 1 : 0) : k > 0 ? 1 : 0),
      K: ch.iz + (b ? (b > 0 ? 1 : 0) : k > 0 ? 1 : 0),
      axis: a ? 'x' : 'z',
      free: !street(a ? 'z' : 'x', a ? Math.min(ch.ix, n.ix) : Math.min(ch.iz, n.iz), a ? ch.iz : ch.ix),
    };
    this.go(p, x, z, 'kerb');
  }
  // The walking grid ends at the kerb, so from the road they first step onto the pavement.
  ashore(p) {
    const L = p.ch.l,
      S = L.sides || {},
      kx = Math.max(S.w ? -26.7 : -19.6, Math.min(S.e ? 26.7 : 19.6, p.x - L.x)),
      kz = Math.max(S.n ? -26.7 : -19.6, Math.min(S.s ? 26.7 : 19.6, p.z - L.z));
    if (Math.hypot(p.x - L.x - kx, p.z - L.z - kz) <= 1.5) return false;
    p.path = [[L.x + kx, L.z + kz]];
    p.i = 0;
    p.then = 'think';
    p.state = 'walk';
    return true;
  }
  // They arrive behind the player, so there is always a way to run. Any who are still walking away from the last chase turn back first.
  // fresh: always somebody new, for whoever needs another body (elite.js).
  spawnWarden(fresh = false) {
    const E = this.E,
      pl = E.player,
      back = !fresh && this.people.find((p) => p.leaving && !p.up && p.state !== 'down' && p.dist < 45);
    if (back) {
      this.recall(back);
      return back;
    }
    for (let i = 0; i < 40; i++) {
      const a = pl.yaw + rnd(-1.3, 1.3) * (1 + i / 20),
        r = rnd(24, 34),
        x = pl.x + Math.sin(a) * r,
        z = pl.z + Math.cos(a) * r,
        ch = E.chunkAt(x, z);
      if (
        !ch?.detail ||
        onGrounds(x, z, E.CELL, 1) ||
        E.blocked(x, 0.2, z) ||
        ch.buildings.some((b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4) ||
        (i < 30 && this.inView({ x, y: 0.16, z }))
      )
        continue;
      const p = this.person({ role: 'Warden', staff: true });
      Object.assign(p, {
        x,
        z,
        y: ch.l.valley ? E.groundAt(x, z, 2) : 0.16,
        ch,
        state: 'hunt',
        fear: 0,
        speed: rnd(6.3, 7),
      });
      return this.uniform(p);
    }
    return null;
  }
  inView(p) {
    this.sph.center.set(p.x, p.y + 0.9, p.z);
    return this.fr.intersectsSphere(this.sph);
  }
  // The chase is over: they walk off, and are only taken away once nobody is looking.
  dismiss(p) {
    if (p.dead || p.state === 'down' || p.state === 'escort') return;
    p.huntSpeed = p.speed;
    Object.assign(p, {
      leaving: true,
      state: 'think',
      path: null,
      act: 'idle',
      speed: 1.7,
      waiting: false,
      clutch: 0,
      room: null,
      alarm: null,
    });
    if (p.stand && !p.up && !this.E.battle.on && this.E.chunks.get(p.stand.key)?.detail) this.toPost(p);
  }
  recall(p) {
    Object.assign(p, { leaving: false, state: 'hunt', path: null, then: null, speed: p.huntSpeed });
  }
  // On patrol: from one stretch of pavement to the next, around their own block.
  beatThink(p) {
    p.act = 'idle';
    const L = p.ch.l,
      s = rnd(-18, 18),
      k = Math.random() < 0.5 ? 19.6 : -19.6;
    Math.random() < 0.5 ? this.go(p, L.x + s, L.z + k, 'think') : this.go(p, L.x + k, L.z + s, 'think');
  }
  leaveThink(p) {
    const L = p.ch?.l,
      pl = this.E.player;
    if (p.up || !L || L.valley) {
      p.state = 'pause';
      p.act = 'idle';
      p.until = this.t + 3;
      return;
    }
    if (this.ashore(p)) return;
    let best = null,
      far = -1;
    for (let i = 0; i < 6; i++) {
      const s = rnd(-18, 18),
        k = Math.random() < 0.5 ? 19.6 : -19.6,
        q = Math.random() < 0.5 ? [L.x + s, L.z + k] : [L.x + k, L.z + s],
        d = Math.hypot(q[0] - pl.x, q[1] - pl.z);
      if (d > far && !onGrounds(q[0], q[1], this.E.CELL)) {
        far = d;
        best = q;
      }
    }
    if (best) this.go(p, best[0], best[1], 'think');
    else {
      p.state = 'pause';
      p.until = this.t + 3;
    }
  }
  // The car the player drives or has left standing. Wardens go round it and never stand inside it.
  ownCar() {
    const c = this.E.getVehicle() || this.E.getParked();
    return c ? { x: c.x, z: c.z, yaw: c.yaw, L: VEHICLES[c.type].L, W: VEHICLES[c.type].W } : null;
  }
  // Where they stand around a car with the player in it: at the doors, in front, behind, then by the wheels.
  post(p, c) {
    const S = c.W / 2 + 0.6,
      E = c.L / 2 + 0.6,
      posts = [
        [-S, -0.4],
        [S, -0.4],
        [0, -E],
        [0, E],
        [-S, 1],
        [S, 1],
      ]
        .map((q) => fromCar(c, ...q))
        .filter(([x, z]) => !this.E.blocked(x, 0.2, z, 0.24)),
      k = this.people.filter((q) => q.state === 'hunt').indexOf(p);
    return posts.length ? posts[k % posts.length] : fromCar(c, -S, 0);
  }
  hunt(p, dt) {
    // At war most of them guard a place until they notice somebody (war.js).
    const E = this.E,
      feud = E.pursuit.feud > 0,
      A = p.alarm && !p.foe && !p.seize ? p.alarm : null;
    if (A && this.t > A.until && !feud) {
      this.dismiss(p);
      return;
    }
    const look = A && !(feud && p.dist < 50) ? A : null;
    // There, and nothing to be seen: they look round, and go back after a while.
    if (look && Math.hypot(look.x - p.x, look.z - p.z) < (look.r ??= rnd(1.5, 5)) && !(p.stun > 0)) {
      p.v = 0;
      p.path = null;
      p.act = 'guard';
      p.yaw += Math.sin(this.t * 0.9 + p.seed) * dt * 1.6;
      p.ch = E.chunkAt(p.x, p.z) || p.ch;
      return;
    }
    const post = p.post && !p.alert && !p.seize && !p.foe ? p.post : look;
    if (post && !look && Math.hypot(post.x - p.x, post.z - p.z) < 1.3 && !(p.stun > 0) && !(p.aim > 0)) {
      p.v = 0;
      p.path = null;
      p.act = 'guard';
      return;
    }
    const foe = p.seize || p.foe || post,
      pl = foe || E.hide.target(p) || E.rides.target,
      safe = onGrounds(pl.x, pl.z, E.CELL);
    p.ch = E.chunkAt(p.x, p.z) || p.ch;
    const car = this.ownCar(),
      driving = !foe && !!E.getVehicle(),
      inCar = (x, z, r) => {
        const [u, v] = toCar(car, x, z);
        return Math.abs(u) < car.W / 2 + r && Math.abs(v) < car.L / 2 + r;
      };
    if (car && p.y < 1.2 && inCar(p.x, p.z, 0.3)) {
      const [u, v] = toCar(car, p.x, p.z),
        X = car.W / 2 + 0.31,
        Z = car.L / 2 + 0.31,
        side = X - Math.abs(u) < Z - Math.abs(v),
        [x, z] = fromCar(car, side ? (u < 0 ? -X : X) : u, side ? v : v < 0 ? -Z : Z);
      if (!E.blocked(x, p.y + 0.02, z, 0.2)) {
        p.x = x;
        p.z = z;
      }
    }
    if (p.stun > 0) {
      p.stun -= dt;
      p.v = 0;
      p.act = 'flinch';
      return;
    }
    p.act = 'idle';
    // Taking aim: they stand still and face the player. Pursuit decides when, and fires.
    if (p.aim > 0) {
      p.v = 0;
      p.act = 'aim';
      p.yaw += angle(Math.atan2(pl.x - p.x, pl.z - p.z) - p.yaw) * Math.min(1, dt * 14);
      return;
    }
    // Nobody can grab hold of a suit of armour: they keep out of its reach and shoot.
    const gap =
      !foe && !p.ride && E.titan?.on && Math.abs(p.y - pl.y) < 3 ? Math.hypot(p.x - pl.x, p.z - pl.z) || 0.01 : 0;
    if (gap > 5 && gap < 8.5 && E.pursuit.sees(p.x, p.y + 1.4 * p.scale, p.z)) {
      p.v = 0;
      p.yaw += angle(Math.atan2(pl.x - p.x, pl.z - p.z) - p.yaw) * Math.min(1, dt * 8);
      return;
    }
    // The embassy is out of bounds: they wait at the gate while the player is inside, and otherwise go round it.
    const T = p.ride
      ? E.pursuit.door(p.ride, p.seat)
      : safe
        ? gatePost(E.CELL, ((this.people.indexOf(p) % 3) - 1) * 0.9)
        : driving
          ? this.post(p, car)
          : gap && gap <= 5
            ? [pl.x + ((p.x - pl.x) / gap) * 7, pl.z + ((p.z - pl.z) / gap) * 7]
            : [pl.x, pl.z];
    let next = around(p.x, p.z, T[0], T[1], E.CELL);
    if (
      car &&
      p.y < 1.2 &&
      Math.hypot(p.x - car.x, p.z - car.z) < 14 &&
      !inCar(next[0], next[1], 0.4) &&
      !inCar(p.x, p.z, 0.29)
    )
      next = aroundCar(car, p.x, p.z, next[0], next[1]);
    const detour = safe || next[0] !== T[0] || next[1] !== T[1],
      dx = next[0] - p.x,
      dz = next[1] - p.z,
      d = Math.hypot(dx, dz) || 0.01,
      up = safe || p.ride ? 0 : pl.y - p.y;
    p.waiting = safe && next[0] === T[0] && next[1] === T[1] && d < 1.2;
    if (p.waiting) {
      p.v = 0;
      p.path = null;
      p.act = 'guard';
      p.yaw += angle(Math.atan2(pl.x - p.x, pl.z - p.z) - p.yaw) * Math.min(1, dt * 6);
      return;
    }
    if (driving && !detour && d < 0.3) {
      p.v = 0;
      p.path = null;
      p.act = 'guard';
      p.yaw += angle(Math.atan2(car.x - p.x, car.z - p.z) - p.yaw) * Math.min(1, dt * 8);
      return;
    }
    // Different floor: take the lift, a few seconds behind the player.
    // From roof to roof they go down again first: they never jump, and stop at the edge.
    p.lift = !foe && (Math.abs(up) > 2 || (p.up && p.top !== E.insideBuilding())) && d < 30 ? (p.lift || 0) + dt : 0;
    if (p.lift > (p.up ? 11 : 7)) {
      p.lift = 0;
      const b = E.insideBuilding();
      p.path = null;
      if (p.ch?.l?.valley && !p.up);
      else if (b && pl.y > 2) {
        p.x = b.liftX;
        p.z = b.liftZ;
        p.y = E.floorAt(p.x, p.z, pl.y, pl.y);
        p.up = true;
        p.top = b;
      } else {
        if (p.up && p.top) {
          p.x = p.top.liftX;
          p.z = p.top.liftZ;
        }
        p.y = 0.2;
        p.up = false;
        p.top = null;
      }
    }
    p.re = (p.re ?? 0) - dt;
    if (p.re <= 0) {
      p.re = 0.6;
      p.path = null;
      if (!detour && !p.ride && !E.clear(p.x, p.y + 0.9, p.z, pl.x, pl.y + 0.9, pl.z) && !p.up && Math.abs(up) < 2) {
        const n = p.ch?.l && !p.ch.l.valley && (p.ch.nav ||= buildNav(p.ch, null, E.activePart));
        if (n && p.ch === E.chunkAt(pl.x, pl.z)) {
          p.path = findPath(n, p.x, p.z, T[0], T[1]);
          p.i = 0;
        }
      }
    }
    let gx = dx / d,
      gz = dz / d;
    if (p.path) {
      let g = p.path[p.i];
      while (g && Math.hypot(g[0] - p.x, g[1] - p.z) < 0.35) g = p.path[++p.i];
      if (g) {
        const l = Math.hypot(g[0] - p.x, g[1] - p.z);
        gx = (g[0] - p.x) / l;
        gz = (g[1] - p.z) / l;
      }
    }
    const sp = p.speed * (this.rain ? 0.95 : 1),
      try1 = (a) => {
        const c = Math.cos(a),
          s = Math.sin(a),
          ux = gx * c - gz * s,
          uz = gx * s + gz * c,
          x = p.x + ux * sp * dt,
          z = p.z + uz * sp * dt;
        if (
          (E.blocked(x, p.y + 0.02, z, 0.28) && !E.blocked(p.x, p.y + 0.02, p.z, 0.28)) ||
          E.blocked(x, p.y + 0.02, z, 0.22) ||
          (p.up && E.floorAt(x, z, p.y, p.y) < p.y - 0.6) ||
          (car && p.y < 1.2 && inCar(x, z, 0.29) && !inCar(p.x, p.z, 0.29)) ||
          (onGrounds(x, z, E.CELL, 0.4) && !onGrounds(p.x, p.z, E.CELL, 0.4))
        )
          return false;
        p.x = x;
        p.z = z;
        p.yaw += angle(Math.atan2(ux, uz) - p.yaw) * Math.min(1, dt * 9);
        return true;
      };
    // From soldiers they keep some distance, and shoot.
    if (p.seize && d < 1.3) {
      p.v = 0;
      p.path = null;
      p.act = 'kneel';
      p.yaw += angle(Math.atan2(foe.x - p.x, foe.z - p.z) - p.yaw) * Math.min(1, dt * 9);
      return;
    }
    if (
      foe &&
      !post &&
      !p.seize &&
      !detour &&
      !p.ride &&
      d < 9 &&
      E.clear(p.x, p.y + 1.4, p.z, foe.x, foe.y + 1.2, foe.z)
    ) {
      p.v = 0;
      p.path = null;
      p.act = 'aim';
      p.yaw += angle(Math.atan2(foe.x - p.x, foe.z - p.z) - p.yaw) * Math.min(1, dt * 9);
      return;
    }
    p.v = 0;
    if (d > (detour || driving || p.ride ? 0.2 : 0.9))
      for (const a of [0, 0.5, -0.5, 1, -1, 1.5, -1.5, 2.2, -2.2].map((a) => a * (p.seed > 50 ? -1 : 1)))
        if (try1(a)) {
          p.v = sp;
          break;
        }
    tread(p, dt);
    if (!p.up) {
      const g = this.groundAt(p);
      p.y += (g - p.y) * Math.min(1, dt * 14);
    }
  }
  // ---------- Talking ----------
  talkTarget() {
    const pl = this.E.player,
      fx = -Math.sin(pl.yaw),
      fz = -Math.cos(pl.yaw);
    let b = null,
      s = 1.2;
    for (const p of this.people) {
      if (p.dist > (p.soldier ? 2 : 3) || p.state === 'down' || p.state === 'lost' || Math.abs(p.y - pl.y) > 1.2)
        continue;
      const dx = p.x - pl.x,
        dz = p.z - pl.z,
        d = Math.hypot(dx, dz) || 0.01,
        c = (dx * fx + dz * fz) / d;
      if (c < (p.soldier ? 0.95 : 0.72)) continue;
      const v = c + (3 - d) * 0.25;
      if (v > s - 0.2 && v >= (b?.v ?? 0)) {
        b = { p, v };
      }
    }
    return b?.p || null;
  }
  describe(p) {
    const own = p.who && p.state !== 'down' && this.E.town.describe(p);
    if (own) return own;
    if (p.soldier) return p.state === 'cell' ? 'In prison' : p.state === 'captive' ? 'Under arrest' : p.role;
    if (p.fest)
      return p.stall
        ? 'Selling ' + p.stall.name.toLowerCase()
        : p.march
          ? 'In the parade'
          : p.number
            ? 'Running'
            : 'Out for the day';
    if (p.ball) return 'Playing football';
    if (p.fan !== undefined) return 'Watching the football';
    if (p.game) return 'Playing tag';
    if (p.chat?.i >= 0) return 'Talking to ' + (p.chat.a === p ? p.chat.b : p.chat.a).name;
    if (p.guide) return 'Out with ' + p.guide.name;
    if (p.state === 'down') return p.killed ? 'Dead' : 'Out cold';
    if (p.trapped) return 'Looking for the way out';
    if (p.role) return p.role;
    const V = {
      cough: 'Looking for the way out',
      cook: 'Cooking',
      eat: 'Having a meal',
      tv: 'Watching TV',
      sleep: 'Asleep',
      read: 'Reading',
      type: 'Working',
      shelf: 'Browsing',
      run: 'Working out',
      dance: 'Dancing',
      yoga: 'Practising yoga',
      look: 'Admiring the art',
      drink: 'Having a drink',
      wash: 'Washing up',
      phone: 'On the phone',
      phoneSit: 'On the phone',
      play: 'Gaming',
      chat: 'Chatting',
      chatSit: 'Chatting',
      wait: 'Waiting',
      photo: 'Sightseeing',
      order: 'Ordering',
      swing: 'Playing',
      play2: 'Playing',
      kneel: 'Playing',
      pool: 'Playing pool',
      paint: 'Painting',
      write: 'Studying',
      curl: 'Working out',
      lift: 'Working out',
      piano: 'Playing piano',
      cycle: 'Riding a bicycle',
      browse: 'Browsing',
      listen: 'Listening to the mayor',
      clap: 'Applauding',
      cheer: 'Cheering',
      watch: 'Watching the show',
    };
    if (p.state === 'act' && V[p.act]) return V[p.act];
    return p.dog
      ? 'Walking the dog'
      : p.state === 'walk' && p.spot?.b
        ? 'Heading to ' + USES[p.spot.b.use].label.toLowerCase()
        : 'Out for a walk';
  }
  // Damage and repairs on this block are talked about, but not by those who work on them.
  news(p) {
    const E = this.E,
      k = p.ch?.key;
    if (p.works || p.mayor || !k || Math.random() < 0.45) return null;
    return (E.removed.get(k)?.size || 0) > 5 ? LINES.fell : E.crew?.mended.get(k) > this.t - 240 ? LINES.mended : null;
  }
  talk(p) {
    if (p.soldier) return this.E.squad.talk(p);
    if (p.who) {
      this.E.town.met(p);
      const t = this.E.town.says(p);
      if (t) {
        p.talk = 4.5;
        return t;
      }
    }
    const L =
      p.fear > 0
        ? LINES.flee
        : p.podium
          ? LINES.podium
          : p.site
            ? LINES['Site guard']
            : p.patrol
              ? LINES.patrol
              : p.yields
                ? LINES.yields
                : p.general
                  ? LINES.general
                  : p.guard
                    ? p.room?.b.use === 'camp'
                      ? LINES.campWarden
                      : p.room?.b.use === 'cityhall'
                        ? LINES.hallWarden
                        : p.room?.b.use === 'prison'
                          ? LINES.prisonWarden
                          : LINES.bankWarden
                    : p.role === 'Resistance' || (this.E.reign?.on && !p.staff && Math.random() < 0.45)
                      ? LINES.ruled
                      : this.news(p) ||
                        LINES[p.role] ||
                        (p.state === 'act' && LINES[p.act]) ||
                        (p.room && this.homely(p.room.b.use) && LINES.home) ||
                        (p.dog && LINES.walkDog) ||
                        (this.rain && LINES.rain) ||
                        (this.hour > 21 || this.hour < 5 ? LINES.night : LINES.any);
    if (p.act !== 'sleep') p.talk = p.mayor ? 6 : 3.2;
    return {
      name: p.name,
      what: (p.who && this.E.town.what(p)) || this.describe(p),
      line: p.mayor ? L[(p.said = (p.said ?? -1) + 1) % L.length] : pick(L),
    };
  }
  // ---------- Traffic ----------
  // c.pull: how far they have moved over for a siren.
  lane(c) {
    const C = this.E.CELL,
      r = (c.line + 0.5) * C,
      k = Math.round(c.s / C - 0.5),
      ring = c.axis === 'z' ? ringAt(c.line + 1, k + 1) : ringAt(k + 1, c.line + 1),
      d = c.s - (k + 0.5) * C,
      o = 1.75 + (c.type === 'tram' ? (c.pull = 0) : c.pull || 0) + (ring ? swerve(d) : 0);
    if (c.axis === 'z') {
      c.x = r - c.dir * o;
      c.z = c.s;
      c.yaw = c.dir < 0 ? 0 : Math.PI;
    } else {
      c.x = c.s;
      c.z = r + c.dir * o;
      c.yaw = c.dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    }
    if (ring) c.yaw -= Math.atan(swerve(d + c.dir * 0.5) - swerve(d - c.dir * 0.5));
    this.climb(c);
  }
  // The way over a boulevard from the crossing (I, K): which block it cuts, and which street comes after it. Null if there is none, or none that starts ahead.
  boulevard(c, I, K) {
    const F = this.E.fest,
      go = (a, l, i) => street(a, l, i) && !F?.shut(a, l, i),
      q = c.dir,
      ways = [];
    for (const s of [1, -1]) {
      const [qx, qz] = c.axis === 'z' ? [s, q] : [q, s];
      if (cutAt(qx > 0 ? I : I - 1, qz > 0 ? K : K - 1) !== qx * qz) continue;
      const A = I + qx,
        B = K + qz,
        ends = [
          [qx, 0, go('x', B - 1, qx > 0 ? A : A - 1)],
          [0, qz, go('z', A - 1, qz > 0 ? B : B - 1)],
        ].filter((e) => e[2]);
      if (ends.length) ways.push({ qx, qz, ends, right: (c.axis === 'z' ? -q * s : q * s) > 0 });
    }
    return ways.length ? pick(ways) : null;
  }
  // Streets are flat except on the bridges over a river valley.
  climb(c) {
    if (!valleyRow(Math.floor(c.z / this.E.CELL + 0.5))) {
      c.y = 0;
      c.slope = 0;
      return;
    }
    const g = (z) => this.E.groundAt(c.x, z, 1.5);
    c.y = g(c.z) - 0.035;
    c.slope = Math.atan2(g(c.z - Math.cos(c.yaw)) - g(c.z + Math.cos(c.yaw)), 2);
  }
  spawnCar(first) {
    const C = this.E.CELL,
      pl = this.E.player,
      axis = Math.random() < 0.5 ? 'x' : 'z',
      pa = axis === 'z' ? pl.z : pl.x,
      pb = axis === 'z' ? pl.x : pl.z,
      near = Math.floor(pb / C),
      line = near + pick([-1, 0, 0, 1, -2]),
      dir = Math.random() < 0.5 ? 1 : -1,
      s = pa + (first ? rnd(-115, 115) : (Math.random() < 0.5 ? -1 : 1) * rnd(88, 125)),
      q = Math.random(),
      type =
        q < 0.28
          ? 'sedan'
          : q < 0.45
            ? 'hatch'
            : q < 0.62
              ? 'suv'
              : q < 0.75
                ? 'taxi'
                : q < 0.81
                  ? 'van'
                  : q < 0.9
                    ? 'pickup'
                    : q < 0.93
                      ? 'bus'
                      : q < 0.985
                        ? 'truck'
                        : 'police';
    const f = ((((s / C - 0.5) % 1) + 1) % 1) * C;
    if (
      f < 13 ||
      f > C - 13 ||
      !street(axis, line, Math.floor(s / C + 0.5)) ||
      this.E.fest?.shut(axis, line, Math.floor(s / C + 0.5))
    )
      return;
    const c = {
      type,
      axis,
      line,
      dir,
      s,
      v: first ? 7 : 9,
      cruise: rnd(8.2, 11.5),
      L: VEHICLES[type].L,
      W: VEHICLES[type].W,
      color: new THREE.Color(
        type === 'taxi'
          ? 0xe0a81e
          : type === 'bus'
            ? pick([0x2f6a9c, 0xb8402c, 0x3f7a5a])
            : type === 'police'
              ? 0xf0f0ee
              : type === 'van' || type === 'truck'
                ? pick([0xf0f0ec, 0xc9ccce, 0x27405c])
                : pick([
                    0x8c2a24, 0x27405c, 0xc9ccce, 0xf0f0ec, 0x1c1f22, 0x5a6266, 0x2f4a3c, 0xb08a4a, 0x3f6f8c, 0x6b2230,
                  ]),
      ),
      stuck: 0,
      pitch: 0,
      brake: false,
      turn: null,
      honk: 0,
    };
    this.plan(c);
    this.lane(c);
    const d = Math.hypot(c.x - pl.x, c.z - pl.z);
    if (d < 16) return;
    if (this.cars.filter((o) => o.type === type).length >= 15) return;
    for (const o of this.cars) if (Math.hypot(o.x - c.x, o.z - c.z) < 14) return;
    this.cars.push(c);
  }
  // A truck of the repair crew knows its way: c.steer(k) gives the turn at crossing k.
  // What to do at the next crossing. Some roads end at the wall of the embassy's grounds, so only streets that go on can be chosen.
  plan(c) {
    const q = Math.random(),
      C = this.E.CELL,
      k = c.dir > 0 ? Math.ceil((c.s + 6) / C - 0.5) : Math.floor((c.s - 6) / C - 0.5),
      turn = (R) => {
        const d = R * (c.axis === 'z' ? -c.dir : c.dir);
        const a = c.axis === 'z' ? 'x' : 'z',
          i = d > 0 ? c.line + 1 : c.line;
        return go(a, k, i);
      },
      F = this.E.fest,
      go = (a, l, i) => street(a, l, i) && !F?.shut(a, l, i),
      open = { S: go(c.axis, c.line, c.dir > 0 ? k + 1 : k), R: turn(1), L: turn(-1) };
    c.next = k;
    const way = c.type === 'tram' ? 'S' : c.steer?.(k);
    c.cut = null;
    if (way) {
      c.move = way;
      return;
    }
    if (
      c.type !== 'bus' &&
      !c.works &&
      !c.unit &&
      !c.park &&
      Math.random() < 0.5 &&
      (c.cut = this.boulevard(c, c.axis === 'z' ? c.line + 1 : k + 1, c.axis === 'z' ? k + 1 : c.line + 1))
    ) {
      c.move = 'D';
      return;
    }
    c.move = c.type === 'bus' || c.type === 'truck' || q < 0.56 ? 'S' : q < 0.8 ? 'R' : 'L';
    if (!open[c.move])
      c.move = ['S', 'R', 'L'].find((m) => open[m]) || (street(c.axis, c.line, c.dir > 0 ? k + 1 : k) ? 'S' : 'R');
  }
  // How far to move over (negative: to the left) to get past an empty car, or null when none is in the way or there is no room.
  passing(c, fx, fz) {
    if (c.type === 'tram') return null; // on rails
    const C = this.E.CELL,
      mid = (c.dir > 0 ? Math.ceil((c.s + 6) / C - 0.5) : Math.floor((c.s - 6) / C - 0.5)) + 0.5,
      left = (mid * C - c.s) * c.dir;
    let to = null,
      far = 0;
    for (const o of this.cars) {
      if (o === c || !this.E.drivers.stands(o) || (o.pull || 0) > 2) continue;
      const dx = o.x - c.x,
        dz = o.z - c.z,
        f = dx * fx + dz * fz,
        half = (o.L * Math.abs(Math.cos(o.yaw - c.yaw)) + o.W * Math.abs(Math.sin(o.yaw - c.yaw))) / 2;
      if (f < -(c.L / 2 + half + 0.4) || f > 22) continue;
      const l = -dx * fz + dz * fx + (c.pull || 0),
        wide = (o.W * Math.abs(Math.cos(o.yaw - c.yaw)) + o.L * Math.abs(Math.sin(o.yaw - c.yaw))) / 2 + c.W / 2 + 0.35;
      if (Math.abs(l) >= wide) continue;
      to = Math.min(to ?? 0, l - wide);
      far = Math.max(far, f + half + c.L / 2 + 3);
    }
    if (to === null || to < -3.9 || (left - far < (c.stuck > 8 ? -7 : c.stuck > 3 ? 1.5 : 9) && !(c.pull < -1)))
      return null; // whoever has waited long enough also squeezes past close to a crossing
    if (!(c.pull < -1) && !this.E.drivers.gap(c, far)) return null; // nowhere to come back to
    if (!(c.pull < -1))
      for (const o of this.cars)
        if (o.axis === c.axis && o.line === c.line && o.dir === -c.dir && !o.empty) {
          const f = (o.s - c.s) * c.dir;
          if (f > -4 && f < far + 22) return null;
        }
    return to;
  }
  drive(c, dt, obstacles) {
    const C = this.E.CELL,
      D = this.E.drivers;
    let v0 = c.cruise * (this.rain ? 0.8 : 1) * (this.E.snow?.slow ?? 1) * D.pace(c),
      gap = 1e3,
      lead = v0;
    const fx = -Math.sin(c.yaw),
      fz = -Math.cos(c.yaw),
      rx = -fz,
      rz = fx,
      see = (o, hl, hw, ov) => {
        if (Math.abs((o.y || 0) - (c.y || 0)) > 2.5) return;
        const dx = o.x - c.x,
          dz = o.z - c.z,
          f = dx * fx + dz * fz,
          l = Math.abs(dx * rx + dz * rz);
        if (f <= 0 || f > 32 || l > c.W / 2 + hw + 0.12) return;
        const g = f - c.L / 2 - hl;
        if (g < gap) {
          gap = g;
          lead = ov;
        }
      };
    const patient = c.stuck < (c.behind ? 40 : 9),
      siren =
        !c.turn &&
        !c.siren &&
        c !== this.E.rides.car &&
        [...this.E.pursuit.sirens, ...this.E.fire.sirens, ...this.E.services.sirens].some(
          (q) => Math.hypot(q.x - c.x, q.z - c.z) < 40,
        );
    if (siren) v0 = 2.5;
    // c.park: where to stop, and how far to move over for it. bay: metres to go on that road.
    const P = c.park,
      bay = P && !c.turn && P.axis === c.axis && P.line === c.line && P.dir === c.dir ? (P.s - c.s) * c.dir : 1e3,
      over = bay < (c.errand ? 6 : 9) && bay > -2 ? P.pull : siren ? 0.9 : c.leaving && c.hold !== -1 ? c.pull : 0,
      was = c.pull || 0;
    const boxed = c.pull < -1 && !c.over ? D.boxed(c) : null;
    if (boxed) v0 = Math.max(0.4, Math.min(v0, boxed.v - 2.5));
    else if (!c.turn && this.passing(c, fx, fz) === null)
      c.pull =
        was < over
          ? Math.min(over, was + (c.errand ? 2.1 : P ? 1.5 : 1.2) * dt)
          : Math.max(over, was - (was > 0.9 ? 1.1 : 0.6) * dt);
    if (bay > -2 && bay < 30) v0 = Math.min(v0, 2.6 + Math.max(0, bay - 7) * 0.4);
    // An empty car in the way: round it, if nobody is coming and there is room before the crossing.
    const round = !c.turn && (!P || bay > 14) && !siren ? this.passing(c, fx, fz) : null;
    if (round !== null) {
      v0 = Math.min(v0, 4.5);
      c.pull = c.pull > round ? Math.max(round, c.pull - 1.5 * dt) : c.pull;
    }
    // With the siren on, through the middle: everybody else keeps to the side.
    if (c.siren && !c.turn && bay > 16 && D.queue(c)) {
      c.pull = Math.max(Math.min(-1.6, round ?? 0), (c.pull || 0) - 2.6 * dt);
      v0 = Math.min(v0, 8);
    }
    // A slow one: past it, if the road is free.
    {
      const l = D.beside(c);
      if (l !== null) {
        c.pull = Math.max(l, (c.pull || 0) - 2.6 * dt);
        v0 = c.back ? Math.max(0.2, Math.min(v0, c.over.v - 3.5)) : Math.min(14.5, v0 * 1.25);
      }
    }
    // ahead: the car that is the reason for stopping, if it is one.
    let ahead = null;
    if (patient)
      for (const o of this.cars) {
        if (o === c || (o.pull > 2 && !o.leaving && !(c.pull > 1))) continue;
        const was = gap;
        const al = Math.cos(o.yaw - c.yaw);
        if (al < -0.7 && !c.turn && !o.turn) continue;
        see(o, Math.abs(al) > 0.7 ? o.L / 2 : o.W / 2, Math.abs(al) > 0.7 ? o.W / 2 : o.L / 2, Math.max(0, o.v * al));
        if (gap < was) ahead = o;
      }
    c.behind = !!ahead && D.stands(ahead);
    const near = gap;
    let person = false,
      you = false;
    const g0 = gap;
    for (const o of obstacles) {
      const g = gap;
      see(o, o.r, o.r, 0);
      if (gap < g) you = !!o.you;
    }
    person = gap < g0;
    if (!c.turn) {
      const k = c.dir > 0 ? Math.ceil((c.s + 6) / C - 0.5) : Math.floor((c.s - 6) / C - 0.5),
        mid = (k + 0.5) * C,
        dist = (mid - c.s) * c.dir,
        I = c.axis === 'z' ? c.line + 1 : k + 1,
        K = c.axis === 'z' ? k + 1 : c.line + 1,
        light = this.signal(I, K)[c.axis],
        sig =
          c.siren &&
          light !== 'g' &&
          D.free(c, c.axis === 'z' ? (c.line + 0.5) * C : mid, c.axis === 'z' ? mid : (c.line + 0.5) * C)
            ? 'g'
            : light,
        stop = dist - 10.1 - c.L / 2,
        ring = ringAt(I, K);
      // At a roundabout: whoever is already in it goes first. They come from the left.
      if (ring && stop > -1.6 && stop < 14 && c.stuck < 7) {
        const X = (I - 0.5) * C,
          Z = (K - 0.5) * C;
        for (const o of this.cars) {
          if (o === c || o.empty || o.parked) continue;
          const dx = o.x - X,
            dz = o.z - Z,
            f = dx * fx + dz * fz,
            l = dx * rx + dz * rz;
          if (
            f * f + l * l > 132 ||
            l > 3 ||
            f > 5 ||
            f < -9 ||
            (!o.turn && (o.axis === c.axis || Math.sin(o.yaw - c.yaw) > 0))
          )
            continue;
          if (stop < gap) {
            gap = Math.max(0.05, stop + 1.2);
            lead = 0;
          }
          break;
        }
        v0 = Math.min(v0, 4.6 + Math.max(0, stop) * 0.35);
      } else if (ring && dist < 9) v0 = Math.min(v0, 5.4);
      if (ahead) D.pass(c, ahead, gap, dist);
      c.near = dist;
      if (c.next !== k) this.plan(c); // past a crossing: decide about the next one
      if (c.move !== 'S') v0 = Math.min(v0, 4.2 + Math.max(0, dist - 8) * 0.32);
      if (stop > -1.2 && (sig === 'r' || (sig === 'y' && stop > (c.v * c.v) / 7)))
        if (stop < gap) {
          gap = Math.max(0.05, stop + 1.6);
          lead = 0;
        }
      if (stop > -1.2 && stop < 3 && sig === 'g' && D.asleep(c, this.signal(I, K).ago)) {
        gap = 0.05;
        lead = 0;
        c.dozes = true;
      } else c.dozes = false;
      if (dist - 6.2 <= c.v * dt + 0.05 && dist > 4 && c.move !== 'S') {
        let yieldTo = false;
        if (((c.move === 'L' && !ring) || (c.move === 'D' && c.cut && !c.cut.right)) && sig !== 'r' && c.stuck < 6)
          for (const o of this.cars)
            if (o.axis === c.axis && o.line === c.line && o.dir === -c.dir && (o.turn || o.move !== 'L')) {
              if (o.turn) {
                if (o.move === 'L' && o.next === c.next) yieldTo = true;
                continue;
              }
              const od = (mid - o.s) * o.dir;
              if (od > -7 && od < 24 && (o.v > 1.5 || od < 4)) yieldTo = true;
            }
        if (yieldTo) {
          gap = 0.05;
          lead = 0;
        } else if (c.move === 'D' || (c.move === 'L' && ring)) {
          const cx = (I - 0.5) * C,
            cz = (K - 0.5) * C;
          c.pull = 0;
          if (c.move === 'D') {
            const w = c.cut,
              e = pick(w.ends),
              T = cutWay([c.x, c.z], cx, cz, fx, fz, w.qx, w.qz, e[0], e[1]);
            c.turn = { u: 0, wide: 0, ...T };
          } else c.turn = { u: 0, wide: 0, way: ringWay([c.x, c.z], cx, cz, fx, fz), nx: -rx, nz: -rz, cx, cz };
          c.turn.len = span(c.turn.way);
        } else {
          c.pull = 0;
          const R = c.move === 'R' ? 1 : -1,
            cx = c.axis === 'z' ? (c.line + 0.5) * C : mid,
            cz = c.axis === 'z' ? mid : (c.line + 0.5) * C,
            nx = rx * R,
            nz = rz * R,
            mx = -nz,
            mz = nx,
            wide = c.siren && D.shut(cx + nx * 11 + mx * 1.75, cz + nz * 11 + mz * 1.75) ? -3.4 : 0,
            o = 1.75 + wide;
          c.turn = {
            u: 0,
            p: [
              [c.x, c.z],
              [cx + rx * 1.75 + mx * o, cz + rz * 1.75 + mz * o],
              [cx + nx * 6.2 + mx * o, cz + nz * 6.2 + mz * o],
            ],
            nx,
            nz,
            cx,
            cz,
            wide,
          };
          const q = c.turn.p;
          c.turn.len =
            (Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) +
              Math.hypot(q[2][0] - q[1][0], q[2][1] - q[1][1]) +
              Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1])) /
            2;
        }
      }
    } else if (c.turn.stop) {
      // Along a boulevard, and at its end into the crossing when there is room.
      const T = c.turn,
        at = T.u * T.len,
        left = T.stop - at - c.L / 2;
      v0 = left > -1 ? Math.min(v0, 4.8 + Math.max(0, Math.min(left, at - 6)) * 0.5) : 4.8;
      if (left > -0.6 && left < 16) {
        const s = this.signal(Math.round(T.cx / C + 0.5), Math.round(T.cz / C + 0.5));
        if (!clear(c, this.cars, T.cx, T.cz, (a) => s[a] === 'g', c.stuck > 6) && left < gap) {
          gap = Math.max(0.05, left + 1.2);
          lead = 0;
        }
      }
    } else v0 = 4.6;
    if (bay > -2 && bay < 30 && bay + 2 < gap) {
      gap = Math.max(0.05, bay + 2);
      lead = 0;
    }
    if (c.held || (c.leaving && c.hold !== -1)) {
      gap = 0.05;
      lead = 0;
    } // stopped by wardens
    const want = (2.0 + c.v * 1.0) * D.near(c) + Math.max(0, (c.v * (c.v - lead)) / 5.6);
    let a = 2.4 * (1 - (c.v / v0) ** 4 - (gap < 900 ? (want / Math.max(0.3, gap)) ** 2 : 0));
    a = Math.max(-8.5, Math.min(2.4, a));
    if (gap < 0.5 && !(you && c.v > 2.5)) c.v = 0; // brakes only do so much for a player who steps out in front
    c.v = Math.max(0, c.v + a * dt);
    c.brake = a < -0.7 || c.v < 0.3;
    c.pitch += ((a < 0 ? -0.018 : 0.012) * Math.min(1, Math.abs(a) / 3) - c.pitch) * Math.min(1, dt * 5);
    // Waiting at a light, or behind somebody who does, is no reason to lose patience. A car that nobody drives is, and so is whoever has been stuck behind one.
    const idle = ahead && gap === near && (D.stands(ahead) || ahead.parked || ahead.stuck > 3);
    c.stuck =
      c.v < 0.25 && (idle || !(gap < 3 && lead === 0 && !person && !c.turn && c.stuck < 1))
        ? c.stuck + dt
        : Math.max(0, c.stuck - dt * 3);
    if (
      person &&
      c.v < 0.3 &&
      c.stuck > 1.6 &&
      this.t > c.honk &&
      this.E.openAir() > 0.1 &&
      Math.hypot(c.x - this.E.player.x, c.z - this.E.player.z) < 9
    ) {
      c.honk = this.t + rnd(3, 7);
      this.E.sound('honk', this.E.openAir());
    }
    // The horn: for whoever dreams at a green light, or stands in the way for longer than this driver can bear.
    if (ahead && gap === near && gap < 5 && c.v < 0.4 && !c.works) {
      const S = ahead.v < 0.4 && (D.stands(ahead) || ahead.dozes);
      c.fume = S ? (c.fume || 0) + dt : 0;
      if (c.fume > D.of(c).patience * (ahead.dozes ? 0.35 : 1) && !person) D.honk(c, 0.7);
    } else c.fume = 0;
    if (c.turn) {
      const T = c.turn;
      T.u = Math.min(1, T.u + (c.v * dt) / T.len);
      if (T.way) {
        const [x, z, tx, tz] = along(T.way, T.u * T.len);
        c.x = x;
        c.z = z;
        c.yaw = Math.atan2(-tx, -tz);
      } else {
        const u = T.u,
          [A, B, D] = T.p,
          w = 1 - u;
        c.x = w * w * A[0] + 2 * w * u * B[0] + u * u * D[0];
        c.z = w * w * A[1] + 2 * w * u * B[1] + u * u * D[1];
        const tx = w * (B[0] - A[0]) + u * (D[0] - B[0]),
          tz = w * (B[1] - A[1]) + u * (D[1] - B[1]);
        c.yaw = Math.atan2(-tx, -tz);
      }
      if (T.u >= 1) {
        c.axis = Math.abs(T.nx) > 0.5 ? 'x' : 'z';
        c.dir = Math.sign(c.axis === 'x' ? T.nx : T.nz);
        c.line = Math.round((c.axis === 'x' ? T.cz : T.cx) / C - 0.5);
        c.s = c.axis === 'x' ? c.x : c.z;
        c.pull = T.wide || 0;
        c.turn = null;
        this.plan(c);
        this.lane(c);
      }
    } else {
      c.s += c.v * dt * c.dir;
      this.lane(c);
    }
  }
  // ---------- Drivers who are shot at ----------
  // They stop, jump out and run. The car stays where it is, and anybody can take it. Out in a river valley there is nowhere to run, so they step on it.
  bail(c) {
    if (c.wagon) this.E.capture.struck(c);
    if (c.carrier) this.E.relief.struck(c);
    if (c.bail || c.unit || c.works || c.empty || c.enemy || c.race || c.type === 'tram') return false;
    if (c.way) {
      c.cruise = Math.min(19, c.cruise * 1.6);
      return false;
    }
    c.bail = {
      t: 0,
      left: c.type === 'bus' ? 5 : 1 + (Math.random() < (c.type === 'taxi' ? 0.7 : 0.35) ? 1 : 0),
      out: 0,
    };
    c.pull = 0;
    delete c.off;
    return true;
  }
  halt(c, dt) {
    const b = c.bail,
      E = this.E;
    c.v = Math.max(0, c.v - 9.5 * dt);
    c.brake = true;
    {
      const x = c.x - Math.sin(c.yaw) * c.v * dt,
        z = c.z - Math.cos(c.yaw) * c.v * dt;
      if (c.v && !E.fits(c, x, z)) c.v = 0;
      else {
        c.x = x;
        c.z = z;
      }
    }
    c.pitch += ((c.v ? -0.022 : 0) - c.pitch) * Math.min(1, dt * 6);
    if (c.v > 0 || (b.t -= dt) > 0) return;
    if (b.left > 0) {
      if (!b.out) E.sound('carOpen', E.nearness(c.x, c.z), [c.x, c.z]);
      {
        const p = this.jumpOut(c, b.out++);
        b.calm?.(p);
      }
      b.left--;
      b.t = b.left ? 0.45 : 0.6;
      return;
    }
    c.bail = null;
    c.brake = false;
    c.over = null;
    c.pitch = 0;
    c.parked = true;
    c.empty = { carColor: c.color.getHex() };
    c.age = 0;
  }
  // i: 0 the driver, on the left; everybody else on the right. Buses let everybody out on the right.
  jumpOut(c, i) {
    const E = this.E,
      V = VEHICLES[c.type],
      pl = E.player,
      side = c.type === 'bus' ? 1 : i % 2 ? 1 : -1,
      at = [side, -side]
        .map((k) =>
          fromCar(c, k * (c.W / 2 + 0.5), V.roof ? V.roof[0] + 0.7 : -c.L / 2 + (c.type === 'bus' ? 1.1 : 1.5)),
        )
        .find(([x, z]) => !E.blocked(x, 0.05, z, 0.25)),
      ch = at && E.chunkAt(at[0], at[1]);
    if (!ch?.detail || ch.l.estate || ch.l.valley) return null;
    const [x, z] = at,
      p = this.person({ six: 0 }),
      R = 19.7,
      L = ch.l,
      edge = (v) => Math.max(-R, Math.min(R, v));
    Object.assign(p, {
      ch,
      x,
      z,
      y: c.y || 0,
      dist: Math.hypot(x - pl.x, z - pl.z),
      yaw: c.yaw + Math.PI,
      fear: rnd(7, 11),
      state: 'walk',
      act: 'idle',
      then: 'flee',
      from: [pl.x, pl.z],
      i: 0,
    });
    // Straight to the pavement first, by whichever way is not blocked by a parked car.
    let to = null;
    for (const s of [0, 2, -2, 4, -4, 6.5, -6.5]) {
      const a = Math.abs(x - L.x) > R,
        q = [L.x + edge(x - L.x + (a ? 0 : s)), L.z + edge(z - L.z + (a ? s : 0))],
        n = Math.ceil(Math.hypot(q[0] - x, q[1] - z) / 0.5);
      let free = true;
      for (let k = 1; k <= n && free; k++)
        if (E.blocked(x + ((q[0] - x) * k) / n, 0.17, z + ((q[1] - z) * k) / n, 0.24)) free = false;
      to ||= q;
      if (free) {
        to = q;
        break;
      }
    }
    p.path = [to];
    if (Math.random() < 0.8) E.sound('voice', E.nearness(x, z) * 0.8, [x, z]);
    return p;
  }
  // Solid bodies the player's car (or feet) should not pass through.
  hit(x, z, r, y = 0) {
    for (const c of this.cars) {
      if (Math.abs(y - (c.y || 0)) > 1.7) continue;
      const s = Math.sin(c.yaw),
        q = Math.cos(c.yaw),
        dx = x - c.x,
        dz = z - c.z;
      if (Math.abs(dx * q - dz * s) < c.W / 2 + r && Math.abs(dx * s + dz * q) < c.L / 2 + r) return c;
    }
    return null;
  }
  // ---------- Frame ----------
  update(dt, hour, rain, live) {
    this.t += dt;
    this.hour = hour;
    this.rain = rain;
    const E = this.E,
      pl = E.player,
      det = [...E.chunks.values()].filter((c) => c.detail && !c.l.estate && !c.l.valley);
    const target = Math.round(
        (hour > 7 && hour < 20 ? 72 : hour >= 20 && hour < 23 ? 50 : hour >= 5 && hour <= 7 ? 34 : 20) *
          (rain ? 0.6 : 1) *
          (this.E.atWar ? 0.45 : 1),
      ),
      flow = this.cars.filter((c) => !c.unit && !c.way && !c.empty && !c.race).length,
      cars = Math.round(
        (this.E.atWar ? 0.35 : 1) *
          (hour > 6.5 && hour < 21 ? 30 : hour >= 21 && hour < 24 ? 18 : 9) *
          (E.lowQuality() ? 0.6 : 1),
      );
    // Fill the streets at once when the game starts in them. Coming down from the embassy they fill up ahead of the player instead.
    if (!this.primed && onGrounds(pl.x, pl.z, E.CELL)) this.primed = true;
    if (!this.primed && det.length >= 4) {
      this.primed = true;
      for (let i = 0; i < 110 && this.cars.length < cars; i++) this.spawnCar(true);
      for (let i = 0; i < target; i++) this.spawnPed(det, true);
    }
    if ((this.slow -= dt) <= 0) {
      this.slow = 0.5;
      let out = 0;
      for (const p of this.people.slice()) {
        if (p.soldier) continue;
        if (!p.room && !p.staff && !p.still) out++;
        if (p.dist > 98 || p.room?.gone || (p.leaving && p.state !== 'down' && p.dist > 10 && !this.inView(p)))
          this.remove(p);
      }
      for (const c of this.cars.slice()) {
        const d = Math.hypot(c.x - pl.x, c.z - pl.z);
        if (!c.race && ((d > 150 && !c.works) || (c.stuck > 25 && d > 35))) this.cars.splice(this.cars.indexOf(c), 1);
      }
      for (let i = 0; i < (out < target * 0.6 ? 14 : 3) && out + i < target; i++) this.spawnPed(det, false);
      if (flow < cars) for (let i = 0; i < 3; i++) this.spawnCar(false);
      for (const ch of det) {
        for (const s of ch.spots)
          if (
            s.staff &&
            !s.used &&
            !(s.rest > this.t) &&
            hour > 7.5 &&
            hour < 21 &&
            !rain &&
            this.people.length < this.max - 6
          ) {
            const p = this.person({
              role: s.role,
              staff: true,
              same: E.hash(Math.round(s.x * 4), Math.round(s.z * 4), 77),
            });
            p.ch = ch;
            this.occupy(p, s);
            p.until = 1e9;
          } else if (s.staff && s.used && (rain || hour > 21 || hour < 7.5)) {
            const p = s.used;
            s.used = null;
            p.spot = null;
            p.staff = false;
            p.role = null;
            p.state = 'think';
          }
        // Off-screen shift changes keep rooms in step with the clock.
        for (const r of ch.sub) {
          r.check = (r.check ?? rnd(0, 20)) - 0.5;
          if (r.check <= 0) {
            r.check = rnd(14, 26);
            const inside = Math.abs(pl.x - r.b.x) < r.b.w / 2 + 3 && Math.abs(pl.z - r.b.z) < r.b.d / 2 + 3;
            if (!inside || r.short) {
              r.short = false;
              this.populate(r);
            } else this.populate(r, true);
            const Q = this.quota(r);
            if (!Q.staff) for (const p of this.people) if (p.room === r && p.staff && r.f > 0 && !inside) p.until = 0;
          }
        }
      }
      this.bodies();
      this.starCheck();
      this.mayorCheck();
      this.lenses(det);
    }
    for (let i = 0; i < 3 && this.queue.length; i++) {
      const p = this.queue.shift();
      if (p.dead || p.state !== 'plan') continue;
      const path = findPath(this.navOf(p), p.x, p.z, p.goal[0], p.goal[1]);
      if (path) {
        p.path = path;
        p.i = 0;
        p.state = 'walk';
      } else {
        if (p.spot) {
          p.spot.used = null;
          if ((p.spot.miss = (p.spot.miss || 0) + 1) > 2) p.spot.used = 'unreachable';
          p.spot = null;
        }
        if (p.next) {
          p.next.spot.used = null;
          p.next = null;
        }
        p.cross = null;
        p.state = 'pause';
        p.until = this.t + rnd(1, 4);
      }
    }
    this.hash = new Map();
    for (const p of this.people) {
      const a = Math.floor(p.x / 3),
        b = Math.floor(p.z / 3);
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const k = a + i + ',' + (b + j);
          let l = this.hash.get(k);
          if (!l) this.hash.set(k, (l = []));
          l.push(p);
        }
    }
    const veh = E.getVehicle(),
      obst = [];
    for (const p of this.people.slice()) {
      this.step(p, dt);
      if (p.state === 'crossing') obst.push({ x: p.x, z: p.z, y: p.y, r: 0.45 });
      // The player's car kills whoever it hits at speed. People only step clear of it while it crawls.
      if (veh && !p.soldier && Math.abs(veh.speed) >= RUNOVER && p.dist < 5 && p.y < 1 && p.state !== 'down') {
        const [u, v] = toCar(veh, p.x, p.z),
          V = VEHICLES[veh.type];
        if (
          Math.abs(u) < V.W / 2 + 0.3 &&
          Math.abs(v) < V.L / 2 + 0.35 &&
          E.clear(veh.x, 1.1, veh.z, p.x, p.y + 1.1, p.z)
        ) {
          this.runOver(p, veh);
          continue;
        }
      }
      if (
        veh &&
        Math.abs(veh.speed) > 0.5 &&
        (p.soldier || Math.abs(veh.speed) < RUNOVER) &&
        p.dist < 5 &&
        p.y < 0.5 &&
        p.state !== 'down' &&
        !SEATED.has(p.act)
      ) {
        const s = Math.sin(veh.yaw),
          q = Math.cos(veh.yaw),
          dx = p.x - veh.x,
          dz = p.z - veh.z,
          l = dx * q - dz * s,
          f = -(dx * s + dz * q) * Math.sign(veh.speed);
        if (Math.abs(l) < 1.6 && f > -2.6 && f < 4.6) {
          const k = (l < 0 ? -1 : 1) * dt * 7;
          if (!E.blocked(p.x + q * k, p.y + 0.02, p.z - s * k, 0.25)) {
            p.x += q * k;
            p.z -= s * k;
          }
        }
      }
    }
    if (!veh && !E.rides?.on && (pl.y < 0.12 || layered(Math.floor(pl.z / E.CELL + 0.5))))
      obst.push({ x: pl.x, z: pl.z, y: pl.y, r: E.titan?.on ? 1.3 : 0.6, you: true });
    if (E.titan?.here && !E.titan.on) obst.push({ x: E.titan.s.x, z: E.titan.s.z, y: E.titan.s.y, r: 1.3 });
    if (veh) obst.push({ x: veh.x, z: veh.z, y: veh.y, r: 1.5 });
    const pv = E.getParked();
    if (pv) obst.push({ x: pv.x, z: pv.z, y: pv.y, r: 1.3 });
    const h = Math.min(dt, 0.06);
    for (const c of this.cars) {
      if (c.wreck || c.unit || c.parked || c.race || c.bump) continue;
      if (c.bail) {
        this.halt(c, h);
        continue;
      }
      E.physics.before(c);
      if (c.way) (c.way.hw === undefined ? E.valley : E.freeway).drive(c, h, obst);
      else this.drive(c, h, obst);
      E.physics.after(c, h);
    }
    E.drivers.update(dt);
    E.services.update(dt);
    E.onlookers.update(dt);
    E.children.update(dt);
    E.talk.update(dt);
    E.transit.place();
    this.draw(dt);
    E.fest?.drawn();
    this.sky(dt, det);
  }
  spawnPed(det, first) {
    if (!det.length || this.people.length >= this.max - 10) return;
    const pl = this.E.player,
      ch = pick(det),
      s = rnd(-18, 18),
      k = Math.random() < 0.5 ? 19.6 : -19.6,
      sw = Math.random() < 0.5,
      x = ch.l.x + (sw ? s : k),
      z = ch.l.z + (sw ? k : s),
      d = Math.hypot(x - pl.x, z - pl.z);
    if (d < (first ? 7 : 26)) return;
    const n = (ch.nav ||= buildNav(ch, null, this.E.activePart));
    if (!isFree(n, x, z)) return;
    const p =
      this.E.town.walker(ch) ||
      this.person({ dog: Math.random() < 0.13, kid: Math.random() < 0.08, formal: Math.random() < 0.18 });
    p.ch = ch;
    p.x = x;
    p.z = z;
    p.dist = d;
    if (p.dog) {
      p.dog.x = x - 0.8;
      p.dog.z = z;
    }
    if (Math.random() < 0.07 && !p.dog && !p.old && !p.kid && !p.six && !p.kit && (!p.who || p.errand)) {
      p.jog = true;
      p.speed = 3.1;
      p.top.set(pick([0x2aa39a, 0xe8791c, 0xd0305a]));
      p.bag = null;
    } else this.E.children.bring(p);
  }
  // Whether the player's own body is among the figures.
  // How they carry themselves, on top of the pose: a copy, so that the pose itself stays clean.
  bear(p, c, o, camd, dt, moving, hands) {
    const at = (p.bear ||= new Bearing(p.seed || 0));
    p.sway = p.shift = 0;
    at.feet = false;
    if (
      camd > 45 ||
      p.state === 'down' ||
      p.state === 'beam' ||
      p.bike ||
      p.mayor ||
      c[J.lie] > 0.02 ||
      (SEATED.has(p.act) && !moving) ||
      p.state === 'settle'
    ) {
      at.on = false;
      return c;
    }
    const x = (this.posed ||= new Array(N)),
      still = Math.abs(o[J.lP]) + Math.abs(o[J.rP]) + Math.abs(o[J.lR]) + Math.abs(o[J.drop]) < 0.08;
    for (let i = 0; i < N; i++) x[i] = c[i];
    const G = (this.under ||= {}),
      near = camd < 24 && !p.six && (!p.room || p.room.f === 0);
    Object.assign(G, { still: p.still, ch: p.ch, y: p.y, room: p.room });
    const ground = near
      ? p.soldier || p.you || p.up || !p.ch
        ? (a, b) => this.E.floorAt(a, b, p.y + 0.02, p.y)
        : (a, b) => {
            G.x = a;
            G.z = b;
            return this.groundAt(G);
          }
      : null;
    const shift = at.tick(
      x,
      {
        x: p.x,
        z: p.z,
        y: p.y,
        yaw: p.yaw,
        moving,
        running: moving && (p.fear > 0 || p.state === 'hunt' || at.v > 3),
        phase: p.ph,
        stand: !moving && still && !p.six,
        rest: !p.fist && p.act !== 'aim',
        free: !p.soldier && !p.six && !p.load && !p.hold && !p.tow && !hands,
        six: p.six,
        scale: p.scale,
        legs: legsFor(p),
        ground,
        t: this.t + p.seed,
      },
      Math.min(dt, 0.1),
    );
    if (!p.six) {
      p.sway = at.roll;
      p.shift = shift;
      at.feet = !!ground;
    }
    return x;
  }
  shown(yes) {
    if (this.filmed) this.crowd.you.group.visible = yes;
    for (const [q, a, b] of this.own || []) {
      q.count = yes ? b : a;
      q.visible = q.count > 0;
    }
  }
  put(name, m, c) {
    const q = this.M[name],
      i = q.count;
    if (i >= q.instanceMatrix.count) return;
    m.toArray(q.instanceMatrix.array, i * 16);
    if (c) c.toArray(q.instanceColor.array, i * 3);
    else q.instanceColor.array.fill(1, i * 3, i * 3 + 3);
    q.count = i + 1;
  }
  local(out, par, x, y, z, rx = 0, ry = 0, rz = 0, order = 'XYZ') {
    this.l.makeRotationFromEuler(this.eu.set(rx, ry, rz, order));
    this.l.elements[12] = x;
    this.l.elements[13] = y;
    this.l.elements[14] = z;
    return out.multiplyMatrices(par, this.l);
  }
  prim(name, par, x, y, z, sx, sy, sz, hex, rx = 0, ry = 0, rz = 0) {
    const m = this.m[13];
    this.local(m, par, x, y, z, rx, ry, rz);
    this.l.makeScale(sx, sy, sz);
    m.multiply(this.l);
    this.put(name, m, hex.isColor ? hex : this.col.set(hex));
  }
  draw(dt) {
    this.E.outside?.enter();
    try {
      this.drawAll(dt);
    } finally {
      this.E.outside?.leave();
    }
  }
  // The player alone, while the game is paused: in front of the mirror.
  still(dt) {
    const n = new Map();
    for (const k in this.M) n.set(k, this.M[k].count);
    this.t += dt;
    this.E.outside.draw(this, dt);
    for (const [k, v] of n) this.M[k].count = v;
  }
  drawAll(dt) {
    this.step1 = Math.min(dt, 0.1);
    const E = this.E,
      cam = E.camera;
    if (this.crowd.you) this.crowd.you.group.visible = false;
    for (const k in this.M) this.M[k].count = 0;
    for (const t in this.V) for (const q of this.V[t]) q.count = 0;
    E.talk.draw(this);
    this.view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    this.fr.setFromProjectionMatrix(this.view);
    const seen = [];
    for (const p of this.people) {
      const camd = Math.hypot(p.x - cam.position.x, p.z - cam.position.z);
      if (
        camd > 92 ||
        (p.still && cam.position.y > 0.5) ||
        (!p.still && cam.position.y < -8 && p.y > -3 && E.player.y < -9) ||
        p.hide
      )
        continue;
      if (p.room && p.room.f > 0 && Math.abs(cam.position.y - p.y - 1.5) > 4 && (p.room.b.n > 3 || camd > 40)) continue;
      if (p.room?.group && !p.room.group.visible) continue;
      this.sph.center.set(p.x, p.y + 0.9, p.z);
      if (!this.fr.intersectsSphere(this.sph)) continue;
      seen.push({ p, d: camd });
    }
    this.crowd.lend(seen);
    this.throng.begin();
    for (const { p, d: camd } of seen) {
      const moving =
          p.state === 'walk' ||
          p.state === 'crossing' ||
          ((p.state === 'hunt' ||
            p.state === 'escort' ||
            (p.soldier && (p.state === 'squad' || p.state === 'captive')) ||
            (p.state === 'beam' && (p.job || p.guide || p.game))) &&
            p.v > 0.1),
        o = p.to;
      if (moving) {
        going(o, p);
        if (p.soldier) {
          // The rifle goes with the chest, and up and down with every step.
          const turn = o[J.twist],
            bob = Math.sin(2 * p.ph) * Math.min(0.05, (p.tread || 0) * 0.014);
          p.unarmed ? boundArms(o) : soldierArms(o, 0);
          o[J.twist] += turn * 0.6;
          o[J.look] = -o[J.twist] * 0.85;
          o[J.LP] += bob;
          o[J.RP] += bob;
        }
      } else if (p.bike && p.bike.kind) {
        pose(o, p.act, 0, 0);
      } else if (p.act === 'cycle') {
        pose(o, 'cycle', p.crank, 0);
        if (E.bikes.halt > 0) o[J.nod] = -0.95;
      } else if (p.act === 'run') {
        // On a treadmill.
        going(o, p, 2.9, (this.t + p.seed) * rate(p, 2.9));
      } else pose(o, p.talk > 0 && !SEATED.has(p.act) ? 'chat' : p.act, this.t + p.seed, p.seed);
      if ((p.load || p.hold) && p.state !== 'down') carryArms(o);
      else if (p.tow && p.state !== 'down') towArms(o);
      else if (p.prop && p.state === 'beam') propArms(o, p.prop, this.t + p.seed);
      const umb =
        this.rain &&
        !p.works &&
        !p.soldier &&
        p.state !== 'down' &&
        !p.room &&
        !p.bike &&
        p.y < 0.3 &&
        !p.kid &&
        !p.pram &&
        !p.fear &&
        !SEATED.has(p.act);
      if (umb) {
        o[J.RP] = 0.75;
        o[J.RE] = 1.65;
        o[J.RY] = 0.2;
        o[J.RR] = 0.08;
      }
      if (p.build && !p.six && !p.soldier && !p.rag && p.act !== 'sleep' && p.act !== 'down')
        carry(o, p.build, {
          moving,
          kid: p.kid,
          seed: p.seed,
          t: this.t,
          ph: p.ph,
          free:
            !umb &&
            !p.load &&
            !p.hold &&
            !p.grab &&
            !SEATED.has(p.act) &&
            (moving || p.act === 'idle' || p.act === 'look'),
        });
      if (p.pram && moving) carryArms(o);
      if (E.faces) E.faces.turn(p, o, J, this.t, camd, moving);
      // Whoever has set off has their feet where the stride wants them, not a little behind, or they would slide.
      p.stepping = moving ? Math.min(1, (p.stepping || 0) + dt * 4) : 0;
      const k = p.act === 'cycle' ? 1 : Math.min(1, dt * (moving ? 16 : 9)),
        legs = Math.max(k, p.stepping),
        c = p.cur;
      if (p.rag) {
        if (p.state !== 'down') this.rise(p);
        else {
          this.body(p, c, camd, false);
          continue;
        }
      }
      for (let i = 0; i < N; i++) c[i] += (o[i] - c[i]) * (i === J.drop || i >= J.lP ? legs : k);
      this.body(p, this.bear(p, c, o, camd, dt, moving, umb), camd, umb);
    }
    {
      const r = E.giant?.climber();
      if (r) {
        const k = Math.sin(r.t) * r.hang,
          c = r.cur;
        pose(c, 'idle', this.t, 0);
        if (r.hang) {
          c[J.LP] = 2.5 + k * 0.45;
          c[J.RP] = 2.5 - k * 0.45;
          c[J.LE] = c[J.RE] = 0.35;
          c[J.lP] = 0.55 - k * 0.4;
          c[J.rP] = 0.55 + k * 0.4;
          c[J.lK] = c[J.rK] = 0.9;
        }
        this.body(r, c, Math.hypot(r.x - cam.position.x, r.z - cam.position.z), false);
      }
    }
    E.scenes?.draw(this, this.m[0]);
    {
      const r = E.bikes.on && E.bikes.rider;
      if (r) {
        r.act === 'cycle' ? pose(r.cur, 'cycle', r.crank, 0) : pose(r.cur, r.act, 0, r.tip || 0);
        this.body(r, r.cur, Math.hypot(r.x - cam.position.x, r.z - cam.position.z), false);
      }
    }
    const Y = 0.045;
    for (const c of [...this.cars, ...E.services.cargo.map((j) => j.load)]) {
      if (c === E.transit?.inside) continue;
      const cy = c.y || 0;
      if (cy > -1 && E.player.y < -9) continue;
      this.sph.center.set(c.x, cy + 1, c.z);
      this.sph.radius = c.L / 2 + 3.2;
      const vis = this.fr.intersectsSphere(this.sph);
      this.sph.radius = 1.6;
      if (!vis && Math.hypot(c.x - cam.position.x, c.z - cam.position.z) > 45) continue;
      const m = E.bodywork.matrix(c, this.m[0]);
      const V = this.V[c.type];
      for (let i = 0; i < 4; i++) {
        const q = V[i],
          n = q.count;
        if (n >= 16) continue;
        m.toArray(q.instanceMatrix.array, n * 16);
        if (i === 0) c.color.toArray(q.instanceColor.array, n * 3);
        else {
          q.instanceColor.array.fill(1, n * 3, n * 3 + 3);
          if (c.armour && E.CARMATS[i][0] === 'trim') q.instanceColor.array.set([0.27, 0.33, 0.4], n * 3);
        }
        if (i === 1) {
          q.geometry.attributes.aGone.array[n] = c.harm?.gone || 0;
          q.geometry.attributes.aSit.array[n] =
            c.empty || c.sit === 0
              ? 0
              : (c.look ??= Math.random() * 0.9) + (c.unit ? Math.min(2, c.crew.length) : c.look > 0.6 ? 2 : 1);
        } else E.bodywork.shape(q.geometry, n, c.harm);
        q.count = n + 1;
      }
      E.bodywork.draw(this, c, m, c.unit ? Math.min(2, c.crew.length) : 0);
      if (c.type === 'truck') this.doors(m, c.door || 0, c.armour);
      // The armoured wagon of the wardens: plates, a stripe, and a blue lamp.
      if (c.armour) {
        const H = VEHICLES.truck.hold,
          w = H.wide / 2 + 0.07,
          z = (H.front + H.door) / 2,
          l = H.door - H.front,
          y = H.floor + H.high / 2;
        for (const k of [-1, 1]) {
          this.prim('box', m, k * w, y - 0.35, z, 0.05, 0.22, l * 0.98, 0xe0a63a);
          for (const u of [-0.33, 0, 0.33])
            this.prim('box', m, k * w, y, z + u * l, 0.06, H.high * 0.96, 0.09, 0x151b20);
          this.prim('box', m, k * w, y + 0.5, z, 0.05, 0.22, 0.8, 0x0c1013);
        }
      }
      if (c.siren) {
        const k = Math.floor(this.t * 5) % 2 ? 1 : -1,
          F = c.type === 'fire',
          M = c.type === 'ambulance';
        this.prim(
          'brake',
          m,
          k * (F ? 0.62 : M ? 0.42 : 0.28),
          F ? VEHICLES.fire.H - 0.02 : M ? 2.46 : 1.57,
          F ? -3.1 : M ? -1 : 0.3,
          M ? 0.64 : 0.5,
          0.17,
          0.32,
          F || M ? 0x2450ff : k < 0 ? 0xff2010 : 0x2450ff,
        );
      }
      if (
        c.works &&
        c.type !== 'fire' &&
        c.type !== 'ambulance' &&
        c.type !== 'van' &&
        c.type !== 'taxi' &&
        Math.floor(this.t * 3) % 2
      )
        this.prim(
          'brake',
          m,
          0,
          c.type === 'tow' ? 2.5 : 2.56,
          c.type === 'tow' ? -3 : -2.7,
          0.9,
          0.16,
          0.22,
          c.wagon || c.carrier ? 0x3a7cff : 0xffa01c,
        );
      if (!c.wreck || c.wreck.up > 0.95) this.prim('blob', m, 0, Y, 0, c.W * 1.45, 1, c.L * 1.22, 0xffffff);
      if (c.brake)
        for (const k of [-1, 1])
          this.prim(
            'brake',
            m,
            k * c.W * 0.34,
            c.type === 'bus' || c.type === 'truck' ? 0.98 : 0.8,
            c.L / 2 - 0.045,
            0.3,
            0.1,
            0.1,
            0xff2a18,
          );
      if (U.night.value > 0.15 && !c.empty) {
        const D = c.harm?.dent;
        if (!D || D[0] < 0.34 || D[1] < 0.34) this.prim('beam', m, 0, 0.06, -c.L / 2 - 5.2, 5.4, 1, 12, 0xfff0d0);
        this.prim('beam', m, 0, 0.06, c.L / 2 + 1.2, 2.6, 1, 2.6, 0x8a1008);
      }
    }
    // Indicators: slow, on both ends.
    for (const c of this.cars) {
      const s = c.empty || c.wreck ? 0 : E.drivers.signal(c);
      if (!s || (this.t * 1.4 + c.L * 7) % 1 > 0.5 || Math.hypot(c.x - cam.position.x, c.z - cam.position.z) > 70)
        continue;
      const m = E.bodywork.matrix(c, this.m[0]),
        y = c.type === 'bus' || c.type === 'truck' || c.type === 'tram' ? 1.0 : 0.72;
      for (const k of s === 2 ? [-1, 1] : [s])
        for (const e of [-1, 1])
          this.prim('brake', m, k * c.W * 0.42, y, e * (c.L / 2 - 0.05), 0.16, 0.09, 0.12, 0xff9a1c);
    }
    for (const v of [E.getVehicle(), E.getParked()])
      if (v?.model) v.model.userData.sit.value = v === E.getVehicle() ? 1.35 : 0;
    for (const v of [E.getVehicle(), E.getParked()])
      if (v?.harm) E.bodywork.draw(this, v, v.model.matrixWorld, v === E.getVehicle() ? 1 : 0);
    // The player, for a film that somebody else is making. They must not see their own back.
    this.filmed = false;
    if (E.outside?.in) E.outside.draw(this, dt);
    this.own = null;
    if (!E.outside?.in && E.phone?.clips.sees()) {
      const r = (this.you ||= Object.assign(E.bikes.figure(), {
          skin: new THREE.Color(0xc58f6c),
          eye: new THREE.Color(0x3a2a20),
          hair: new THREE.Color(0x3b2a1e),
        })),
        pl = E.player,
        was = new Map();
      for (const k in this.M) was.set(this.M[k], this.M[k].count);
      Object.assign(r, { x: pl.x, y: pl.y, z: pl.z, yaw: pl.yaw + Math.PI });
      pl.pace > 0.5 ? walk(r.cur, this.t * 7, (pl.pace - 1.1) * 0.6) : pose(r.cur, 'idle', this.t, 0);
      this.body(r, r.cur, 3, false);
      this.filmed = !!this.crowd.of(r);
      this.own = [];
      for (const [q, n] of was) if (q.count > n) this.own.push([q, n, q.count]);
    }
    this.throng.end();
    for (const k in this.M) {
      const q = this.M[k];
      q.visible = q.count > 0;
      q.instanceMatrix.needsUpdate = true;
      q.instanceColor.needsUpdate = true;
    }
    for (const t in this.V)
      for (const q of this.V[t]) {
        if (q.geometry.attributes.aGone)
          q.geometry.attributes.aGone.needsUpdate = q.geometry.attributes.aSit.needsUpdate = true;
        else q.geometry.attributes.aDentA.needsUpdate = q.geometry.attributes.aDentB.needsUpdate = true;
        q.visible = q.count > 0;
        q.instanceMatrix.needsUpdate = true;
        q.instanceColor.needsUpdate = true;
      }
    this.shown(false);
  }
  // One pose for the bones of `by`, and nothing drawn.
  model(p, c, by) {
    const n = this.M.blob.count;
    this.body(p, c, 999, false, by);
    this.M.blob.count = n;
  }
  // The rear doors of a truck. open: 0 shut, 1 wide open.
  doors(m, open, dark) {
    const H = VEHICLES.truck.hold,
      w = H.wide / 2,
      h = H.high,
      y = H.floor + h / 2 - 0.02;
    for (const k of [-1, 1]) {
      const g = this.local(this.m[1], m, k * w, y, H.door + 0.02, 0, k * open * 1.95, 0);
      this.prim('box', g, (-k * w) / 2, 0, 0, w - 0.015, h, 0.05, dark ? 0x3a464f : 0xdedbd2);
      this.prim('box', g, -k * (w - 0.1), 0, 0.035, 0.035, h * 0.96, 0.03, 0x70767a);
      this.prim('box', g, -k * (w - 0.2), -0.25, 0.05, 0.2, 0.05, 0.04, 0x33383b);
      this.prim('box', g, (-k * w) / 2, 0, -0.03, w - 0.06, h - 0.1, 0.012, 0x8a7150);
    }
  }
  // by: bones to pose instead (throng.js).
  body(p, c, camd, umb, by) {
    // The modelled resident uses the same joints; only what is drawn differs. Far away it is one of many (throng.js); the simple body is for when the models are missing.
    const own = by || this.crowd.of(p) || this.throng.of(p, camd),
      put = own
        ? () => {}
        : p.soldier
          ? (n, m) => {
              const q = ARMOUR[n];
              if (q) this.put(q, m, WHITE);
            }
          : (n, m, c) => this.put(n, m, c);
    if (own) own.begin(p);
    const M = this.m,
      R = (p.state === 'down' && p.rag) || null,
      on = !!R?.on,
      flip = p.state === 'down' ? p.fall : 1,
      bed = p.state === 'down' ? 0.02 : p.spot?.h || 0.5,
      s = p.scale,
      sit =
        (SEATED.has(p.act) && p.state === 'act' && p.spot?.h) ||
        (SEATED.has(p.act) && p.spot?.h ? p.spot.h * Math.min(1, (p.k ?? 1) * 1.6) : 0),
      lie = c[J.lie],
      root = M[0];
    // Hips: standing height, or on the seat, or level with the mattress.
    const stand = 0.922 * s,
      hip = sit ? Math.max(0.12, sit + 0.085) : stand + c[J.drop] * s;
    this.eu.set((-lie * Math.PI) / 2, 0, 0);
    if (lie > 0.02) {
      const T = M[1];
      T.makeRotationY(p.yaw);
      T.setPosition(p.x, p.y, p.z);
      this.local(root, T, 0, (1 - lie) * hip + lie * (bed + 0.13), lie * 0.02, (-lie * flip * Math.PI) / 2);
    } else if (p.roll || p.sway || p.shift || c[J.shift]) {
      const T = M[1];
      T.makeRotationY(p.yaw);
      T.setPosition(p.x, p.y, p.z);
      T.multiply(this.l.makeRotationZ((p.roll || 0) + (p.sway || 0)));
      this.local(root, T, ((p.shift || 0) + c[J.shift]) * s, hip, 0);
    } else {
      root.makeRotationY(p.yaw);
      root.setPosition(p.x, p.y + hip, p.z);
    }
    const wide = own ? 1 : p.wide;
    if (on) R.root(root, s * wide, s);
    else {
      this.l.makeScale(s * wide, s, s * wide);
      root.multiply(this.l);
      R?.take(0, root);
    }
    if (lie < 0.5 && !on) this.blob(p, sit);
    // On foot the hips tilt, turn and rise under the chest.
    const swung = !on && (c[J.tilt] || c[J.yaw] || c[J.list]),
      P = swung ? this.local(M[14], root, 0, 0, 0, c[J.tilt], c[J.yaw], c[J.list], 'YXZ') : root;
    put('pelvis', P, p.bottom);
    const T = this.local(M[1], root, 0, 0.03, 0, c[J.lean], c[J.twist], c[J.side]);
    if (on) R.trunk(T, s * wide, s);
    const torso = p.female && !p.kid ? 'torsoF' : 'torso';
    put(torso, T, p.top);
    const far = camd > 42;
    if (p.over && !far) {
      M[12].copy(T);
      this.l.makeScale(1.07, 0.86, 1.09);
      this.l.elements[13] = 0.012;
      M[12].multiply(this.l);
      put(torso, M[12], p.over);
    }
    if (p.coat) put('skirt', P, p.coat);
    if (p.skirt) put('skirt', P, p.skirt);
    const H = this.local(M[2], T, 0, 0.525, -0.002, c[J.nod], c[J.look], 0, 'YXZ');
    if (on) R.head(H, s * wide, s);
    else R?.take(2, H, 0.12);
    if (p.kid) {
      this.l.makeScale(1.22, 1.18, 1.22);
      H.multiply(this.l);
    }
    put('head' + p.kind, H, p.skin);
    if (camd < 40) put('face' + p.kind, H, p.eye);
    if (p.style && !(p.hat && p.style === 'crest')) put(p.style, H, p.hair);
    if (p.hat) {
      const h = M[12].copy(H);
      if (p.kind === 1) {
        this.l.makeTranslation(0, -0.035, 0);
        h.multiply(this.l);
      }
      put('hat', h, p.hat);
    }
    if (p.warden && !own) this.prim('brake', H, 0, p.kind === 1 ? 0.262 : 0.205, 0.098, 0.19, 0.03, 0.06, 0xff2a18);
    if (p.tail && !sit && lie < 0.3 && !p.coat && !p.skirt) put('tail', P, p.skin);
    if (p.soldier && !own) {
      this.put(p.leader ? 's_leader' : 's_helmet', H, WHITE);
      if (!p.leader && p.hp > 0) this.put('s_visor', H, GLOW);
    }
    if (own) own.trunk(P, T, H);
    let RH = null,
      LH = null;
    const sw = p.female ? 0.162 : 0.186;
    for (const k of [1, -1]) {
      const a = k > 0 ? J.LP : J.RP,
        A = this.local(M[3], T, k * sw, 0.435, 0, -c[a], 0, k * c[a + 1]);
      if (on) R.limb(A, k > 0 ? 3 : 6, 0, -1, s * wide, s);
      else R?.take(k > 0 ? 3 : 6, A);
      put('uarm', A, p.top);
      const F = this.local(M[4], A, 0, -0.275, 0, -c[a + 2], -k * c[a + 3], 0, 'YXZ');
      if (on) R.limb(F, k > 0 ? 3 : 6, 1, -1, s * wide, s);
      else R?.take(k > 0 ? 4 : 7, F);
      put('farm', F, p.sleeve);
      const Q = k > 0 ? M[5] : M[6];
      this.local(Q, F, 0, -0.24, 0, 0, 0, 0);
      if (R && !on) R.take(k > 0 ? 5 : 8, Q);
      if (!far) put('hand', Q, p.skin);
      if (k > 0) LH = Q;
      else RH = Q;
      const b = k > 0 ? J.lP : J.rP,
        h = this.local(
          M[7],
          root,
          k * 0.086,
          -0.02 + k * 0.086 * Math.sin(c[J.list]),
          -k * 0.086 * Math.sin(c[J.yaw]),
          -c[b],
          0,
          k * c[b + 1],
        );
      if (on) R.limb(h, k > 0 ? 9 : 12, 0, 1, s * wide, s);
      else R?.take(k > 0 ? 9 : 12, h);
      put('thigh', h, p.skirt ? p.shin : p.bottom);
      const n = this.local(M[8], h, 0, -0.44, 0, c[b + 2]);
      if (on) R.limb(n, k > 0 ? 9 : 12, 1, 1, s * wide, s);
      else R?.take(k > 0 ? 10 : 13, n);
      put('shin', n, p.shin);
      const foot = on
        ? 0.45
        : lie > 0.5
          ? -0.35
          : c[b] - c[b + 2] + c[k > 0 ? J.lF : J.rF] - (p.bear?.feet ? p.bear.tilt[k > 0 ? 0 : 1] : 0);
      put('shoe', this.local(M[9], n, 0, -0.42, 0, foot), p.shoe);
      if (R && !on) R.take(k > 0 ? 11 : 14, M[9]);
      if (own) own.limbs(k, A, F, Q, h, n, M[9], c[k > 0 ? J.lT : J.rT]);
    }
    if (own) {
      own.finish(p, this.t, {
        grip:
          umb ||
          (p.fist && 2) ||
          (p.act === 'aim' && 2) ||
          (p.soldier && !p.unarmed && p.state !== 'down' && 1.6) ||
          (p.state === 'act' && p.talk <= 0 && !!PROP[p.act]),
        seated: !!sit,
        lying: lie > 0.05 || on,
        airborne: c[J.drop] > 0.01 || (p.stepping > 0 && p.tread > 2.7),
        feet: p.bear?.feet ? p.bear.h : null,
        face: this.E.faces?.of(p, this.t, this.step1, camd, c[J.look], c[J.nod]),
        touch: this.E.hands?.of(p, this.t, this.step1, camd, p.state === 'walk' || p.state === 'crossing'),
        ...(p.six ? this.footing(p, c, umb) : p.wraith ? { ground: (x, z) => this.E.floorAt(x, z, p.y, p.y) } : null),
      });
      RH = own.G.R;
      LH = own.G.L;
    }
    if (p.soldier) {
      if (!p.unarmed) this.rifle(p, RH, LH, T, own);
      if (R && !on) this.topple(p, R);
      return;
    }
    {
      const go = p.state === 'walk' || p.state === 'crossing';
      if (p.pram && camd < 60 && p.state !== 'down') this.E.children.drawPram(this, p, go);
      if (
        p.build?.cane &&
        camd < 38 &&
        !umb &&
        lie < 0.05 &&
        !sit &&
        (go || p.act === 'idle' || p.act === 'look') &&
        !p.load
      )
        this.E.children.drawCane(this, p, RH, go);
    }
    if (p.prop || p.plume || p.number) this.E.fest.prop(this, p, RH, LH, T);
    if (camd < 38) this.props(p, RH, LH, T, umb);
    if (p.dog) this.dog(p, LH);
    if (R && !on) this.topple(p, R);
  }
  topple(p, R) {
    for (let i = 0; i < 3; i++) R.p[3 + i] = (R.p[9 + i] + R.p[18 + i]) / 2;
    const v = p.stood === false ? 0 : Math.min(3, p.pace || 0);
    R.begin(Math.sin(p.yaw) * v, Math.cos(p.yaw) * v);
  }
  // What six legs need to know about the world: the ground under each foot, and what is in its way.
  footing(p, cur, umbrella) {
    return {
      cur,
      umbrella,
      moving: p.state === 'walk' || p.state === 'crossing',
      ground: (x, z) => this.groundAt({ x, z, ch: p.ch, room: p.room }),
      wall: (x, z) => this.E.blocked(x, p.y + 0.02, z, 0.07),
    };
  }
  // A soldier's rifle lies between the two hands. The fallen have dropped theirs beside them.
  rifle(p, R, L, T, own) {
    const V = (this.v ||= [0, 0, 0, 0].map(() => new THREE.Vector3())),
      [g, f, u, s] = V,
      m = this.m[10];
    if (p.state === 'down') {
      m.makeRotationFromEuler(this.eu.set(0, p.yaw + 1.1, Math.PI / 2));
      m.setPosition(p.x + Math.cos(p.yaw) * 0.7, p.y + 0.04, p.z - Math.sin(p.yaw) * 0.7);
      this.put('s_rifle', m, WHITE);
      return;
    }
    g.set(0, -0.075, 0.01).applyMatrix4(R);
    f.set(0, -0.075, 0.01).applyMatrix4(L).sub(g).normalize();
    if (own) {
      g.copy(own.gun);
      f.copy(own.barrel);
    }
    u.setFromMatrixColumn(T, 1);
    s.crossVectors(f, u).normalize();
    u.crossVectors(s, f);
    m.makeBasis(s, u, f.negate());
    m.setPosition(g);
    this.put('s_rifle', m, WHITE);
    p.muzzle.set(...RIFLE_MUZZLE).applyMatrix4(m);
  }
  blob(p, sit) {
    const m = this.m[11];
    m.makeRotationY(p.yaw);
    m.setPosition(p.x, p.y + 0.02, p.z);
    const k = p.six ? 1.9 : 1;
    this.prim('blob', m, 0, 0, 0, 0.85 * k, 1, 0.75 * k, 0xffffff);
  }
  props(p, R, L, T, umb) {
    const B = (...a) => this.prim('box', ...a),
      C = (...a) => this.prim('cyl', ...a),
      S = (...a) => this.prim('ball', ...a),
      moving = p.state === 'walk' || p.state === 'crossing';
    if (umb) {
      C(R, 0, -0.08, 0.3, 0.02, 0.85, 0.02, 0x2a2d30, Math.PI / 2);
      this.local(this.m[10], R, 0, -0.08, 0.58, Math.PI / 2);
      this.put('umbrella', this.m[10], p.umb);
    }
    if (p.bag === 'back') B(T, 0, 0.28, -0.17, 0.27, 0.36, 0.14, p.bagC);
    else if (p.bag && moving) {
      if (p.bag === 'tote') {
        B(L, 0, -0.3, 0, 0.1, 0.3, 0.32, p.bagC);
        B(L, 0, -0.12, 0, 0.02, 0.12, 0.16, p.bagC);
      } else B(L, 0, -0.26, 0, 0.09, 0.27, 0.38, 0x3a281c);
    }
    const w = p.load && p.state !== 'down' ? 'carton' : !moving && p.talk <= 0 && PROP[p.act];
    if (!w || (p.state === 'settle' && p.k < 0.5)) return;
    switch (w) {
      case 'gun':
        if (p.you) break; // outside.js draws the revolver
        this.put('gun', R);
        this.prim('brake', R, 0, -0.1 + (MUZZLE[2] + 0.004) * GUN, 0.066 + 0.01 * GUN, 0.012, 0.01, 0.01, 0xff2a18);
        break;
      case 'wand':
        C(R, 0, -0.2, 0.03, 0.035, 0.3, 0.035, 0x3a4046);
        this.prim('brake', R, 0, -0.38, 0.03, 0.05, 0.07, 0.05, 0x4dffd0);
        (p.tip ||= new THREE.Vector3()).setFromMatrixPosition(this.m[13]);
        p.tipped = this.t;
        break; // where the crew's beams start

      case 'phone':
        B(R, 0.012, -0.09, 0.03, 0.075, 0.145, 0.01, 0x111417, 0.25);
        break;
      case 'book':
        B(R, 0.1, -0.12, 0.05, 0.3, 0.018, 0.21, 0x7a2f2a, 0.6);
        B(R, 0.1, -0.112, 0.055, 0.28, 0.012, 0.19, 0xf3eee0, 0.6);
        break;
      case 'cup':
        C(R, 0, -0.09, 0.055, 0.075, 0.1, 0.075, 0xf6f3ea, Math.PI / 2);
        break;
      case 'food':
        C(R, 0, -0.09, 0.05, 0.06, 0.18, 0.06, 0xc98a45, Math.PI / 2);
        break;
      case 'fork':
        B(R, 0, -0.11, 0.04, 0.012, 0.012, 0.17, 0xd0d3d5);
        break;
      case 'pen':
        B(R, 0, -0.1, 0.03, 0.01, 0.13, 0.01, 0x2a4a9c, 0.4);
        break;
      case 'hammer':
        B(R, 0, -0.09, 0.13, 0.03, 0.03, 0.32, 0x8a6240);
        B(R, 0, -0.09, 0.29, 0.05, 0.13, 0.05, 0x3a3e41);
        break;
      case 'wrench':
        B(R, 0, -0.16, 0.04, 0.03, 0.26, 0.02, 0xc4c8ca);
        break;
      case 'barbell': {
        const a = R.elements,
          b = L.elements,
          m = this.m[10];
        m.makeRotationY(p.yaw);
        m.setPosition((a[12] + b[12]) / 2, (a[13] + b[13]) / 2 + 0.02, (a[14] + b[14]) / 2);
        C(m, 0, 0.05, 0.03, 0.03, 1.7, 0.03, 0xc4c8ca, 0, 0, Math.PI / 2);
        for (const k of [-1, 1]) C(m, k * 0.72, 0.05, 0.03, 0.42, 0.1, 0.42, 0x15171a, 0, 0, Math.PI / 2);
        break;
      }
      case 'dumbbells':
        for (const h of [R, L]) {
          C(h, 0, -0.08, 0, 0.035, 0.24, 0.035, 0xc4c8ca, Math.PI / 2);
          for (const k of [-1, 1]) C(h, 0, -0.08, k * 0.11, 0.13, 0.07, 0.13, 0x17191b, Math.PI / 2);
        }
        break;
      case 'mic':
        C(R, 0, -0.1, 0.06, 0.03, 0.16, 0.03, 0x17191b, Math.PI / 2);
        S(R, 0, -0.1, 0.15, 0.05, 0.05, 0.05, 0x55595c);
        break;
      case 'guitar':
        S(T, -0.1, 0.1, 0.17, 0.38, 0.4, 0.1, 0xb06a2c);
        S(T, -0.02, 0.22, 0.17, 0.28, 0.28, 0.1, 0xb06a2c);
        C(T, -0.08, 0.13, 0.222, 0.1, 0.01, 0.1, 0x1a120c, Math.PI / 2);
        B(T, 0.24, 0.36, 0.18, 0.6, 0.05, 0.03, 0x3a2418, 0, 0, 0.62);
        break;
      case 'camera':
        B(R, 0.1, -0.06, 0.06, 0.15, 0.1, 0.08, 0x17191b);
        C(R, 0.1, -0.1, 0.12, 0.07, 0.08, 0.07, 0x2a2d30, 0);
        break;
      case 'brush':
        B(R, 0, -0.1, 0.09, 0.012, 0.012, 0.24, 0xc79a58);
        break;
      case 'chalk':
        B(R, 0, -0.17, 0, 0.014, 0.05, 0.014, 0xffffff);
        break;
      case 'scissors':
        B(R, 0, -0.13, 0.04, 0.015, 0.15, 0.03, 0xc4c8ca);
        break;
      case 'clip':
        B(L, -0.07, -0.12, 0.05, 0.2, 0.015, 0.28, 0x8a6240, 0.4);
        B(L, -0.07, -0.11, 0.055, 0.18, 0.012, 0.25, 0xf6f5f0, 0.4);
        break;
      case 'nozzle': {
        const a = R.elements,
          b = L.elements,
          m = this.m[10];
        m.makeRotationY(p.yaw);
        m.setPosition((a[12] + b[12]) / 2, (a[13] + b[13]) / 2 + 0.03, (a[14] + b[14]) / 2);
        B(m, 0, 0, 0.18, 0.055, 0.055, 0.62, 0x8f1c16);
        B(m, 0, 0, 0.56, 0.04, 0.04, 0.18, 0xc9a040);
        break;
      }
      case 'carton': {
        const a = R.elements,
          b = L.elements,
          m = this.m[10],
          k = p.load ? 1.35 : 1;
        m.makeRotationY(p.yaw);
        m.setPosition((a[12] + b[12]) / 2, (a[13] + b[13]) / 2, (a[14] + b[14]) / 2);
        B(m, 0, p.load ? 0.09 : 0.02, p.load ? 0.01 : 0.12, 0.36 * k, 0.26 * k, 0.28 * k, 0xb98a58);
        break;
      }
      case 'pan':
        C(R, 0, -0.1, 0.33, 0.28, 0.05, 0.28, 0x25282a);
        B(R, 0, -0.09, 0.12, 0.03, 0.02, 0.22, 0x17191b);
        break;
      case 'broom':
        C(R, 0, -0.5, 0.12, 0.025, 1.35, 0.025, 0xb08a54, -0.25);
        B(R, 0, -1.15, 0.3, 0.34, 0.12, 0.08, 0xc9a24a, -0.25);
        break;
      case 'cue':
        C(R, 0, -0.1, 0.45, 0.025, 1.4, 0.025, 0xc79a58, Math.PI / 2);
        break;
      case 'sticks':
        for (const h of [R, L]) C(h, 0, -0.1, 0.16, 0.014, 0.38, 0.014, 0xd8b48a, Math.PI / 2);
    }
  }
  dog(p, H) {
    const d = p.dog,
      tx = p.x - Math.sin(p.yaw - 0.75) * 0.95,
      tz = p.z - Math.cos(p.yaw - 0.75) * 0.95,
      dx = tx - d.x,
      dz = tz - d.z,
      l = Math.hypot(dx, dz);
    if (l > 6) {
      d.x = tx;
      d.z = tz;
    }
    const v = Math.min(l * 3, 4);
    if (l > 0.12) {
      d.x += (dx / l) * v * 0.016;
      d.z += (dz / l) * v * 0.016;
      d.yaw += angle((v > 0.4 ? Math.atan2(dx, dz) : p.yaw) - d.yaw) * 0.12;
      d.ph += v * 0.16;
    }
    const m = this.m[10];
    m.makeRotationY(d.yaw);
    m.setPosition(d.x, p.y, d.z);
    this.l.makeScale(d.s, d.s, d.s);
    m.multiply(this.l);
    this.put('dog', m, d.col);
    for (const [x, z, o] of [
      [0.07, 0.2, 0],
      [-0.07, 0.2, Math.PI],
      [0.08, 0, Math.PI],
      [-0.08, 0, 0],
      [0.07, -0.2, 0],
      [-0.07, -0.2, Math.PI],
    ])
      this.put('dogleg', this.local(this.m[9], m, x, 0.38, z, Math.sin(d.ph + o) * Math.min(0.55, v * 0.4)), d.col);
    this.prim('blob', m, 0, 0.02, 0, 0.5, 1, 0.9, 0xffffff);
    const e = H.elements,
      ax = d.x + Math.sin(d.yaw) * 0.25 * d.s,
      ay = p.y + 0.62 * d.s,
      az = d.z + Math.cos(d.yaw) * 0.25 * d.s,
      vx = e[12] - ax,
      vy = e[13] - 0.08 - ay,
      vz = e[14] - az,
      n = Math.hypot(vx, vy, vz);
    const q = this.m[8];
    q.makeRotationFromEuler(this.eu.set(Math.atan2(Math.hypot(vx, vz), vy), Math.atan2(vx, vz), 0, 'YXZ'));
    q.setPosition(ax + vx / 2, ay + vy / 2, az + vz / 2);
    this.prim('cyl', q, 0, 0, 0, 0.012, n, 0.012, 0xa8302a);
  }
  // ---------- Signals, birds, chimney smoke ----------
  lenses(det) {
    const q = this.lens,
      shine = this.shining;
    let n = 0;
    shine.length = 0;
    const m = new THREE.Matrix4(),
      c = this.col;
    for (const ch of det)
      for (const s of ch.signals) {
        if (s.p && !s.p.alive) continue;
        const l = ch.l,
          I = ch.ix + (s.p.x > l.x ? 1 : 0),
          K = ch.iz + (s.p.z > l.z ? 1 : 0),
          st = this.signal(I, K)[s.axis];
        for (let i = 0; i < 3; i++) {
          if (n >= 420) break;
          m.makeRotationY(s.face);
          m.setPosition(s.x, s.y + 0.3 - i * 0.3, s.z);
          q.setMatrixAt(n, m);
          const on = (i === 0 && st === 'r') || (i === 1 && st === 'y') || (i === 2 && st === 'g');
          q.setColorAt(n, c.set(i === 0 ? 0xff2418 : i === 1 ? 0xffa81c : 0x2aff7a).multiplyScalar(on ? 1.5 : 0.05));
          if (on)
            shine.push(
              light(
                s.x + Math.sin(s.face) * 0.2,
                s.y + 0.3 - i * 0.3,
                s.z + Math.cos(s.face) * 0.2,
                5,
                i === 0 ? 0xff2418 : i === 1 ? 0xffa81c : 0x2aff7a,
                2.2,
                0.22,
                [Math.sin(s.face), 0, Math.cos(s.face)],
                -0.2,
              ),
            );
          n++;
        }
      }
    q.count = n;
    q.instanceMatrix.needsUpdate = true;
    q.instanceColor.needsUpdate = true;
  }
  sky(dt, det) {
    const q = this.birds,
      pl = this.E.player,
      day = U.night.value < 0.5 && !this.rain;
    q.visible = day;
    if (day) {
      const m = new THREE.Matrix4(),
        e = this.eu,
        s = new THREE.Vector3(),
        o = new THREE.Vector3(),
        Q = new THREE.Quaternion();
      for (let i = 0; i < 18; i++) {
        const g = i % 3,
          a = this.t * (0.1 + g * 0.03) * (g % 2 ? 1 : -1) + i * 0.13 + g * 2,
          r = 34 + g * 16 + Math.sin(i * 7) * 5;
        o.set(pl.x + Math.cos(a) * r, 30 + g * 7 + Math.sin(this.t * 0.4 + i) * 2.5 + (i % 5), pl.z + Math.sin(a) * r);
        e.set(0, -a + (g % 2 ? 0 : Math.PI), 0);
        Q.setFromEuler(e);
        s.set(1, Math.sin(this.t * (7 + (i % 4)) + i * 2) * 1.1, 1);
        m.compose(o, Q, s);
        q.setMatrixAt(i, m);
      }
      q.count = 18;
      q.instanceMatrix.needsUpdate = true;
    }
    this.pt = (this.pt || 0) - dt;
    if (this.pt <= 0) {
      this.pt = 0.35;
      const src = det.flatMap((c) => c.smoke.filter((s) => s.p.alive && Math.hypot(s.x - pl.x, s.z - pl.z) < 85));
      if (src.length) {
        const s = pick(src),
          f = this.puffs.find((f) => f.age >= f.life);
        if (f) {
          Object.assign(f, { age: 0, life: rnd(4, 6.5), big: s.small ? 0.8 : 2.2 });
          f.s.position.set(s.x, s.y, s.z);
          f.s.visible = true;
        }
      }
    }
    for (const f of this.puffs) {
      if (f.age >= f.life) {
        f.s.visible = false;
        continue;
      }
      f.age += dt;
      const k = f.age / f.life;
      f.s.position.x += dt * 0.7;
      f.s.position.y += dt * (1.5 - k);
      f.s.scale.setScalar(f.big * (0.6 + k * 2.4));
      f.s.material.opacity = 0.34 * (1 - k) * Math.min(1, k * 8) * (0.3 + 0.7 * U.day.value);
    }
  }
}
