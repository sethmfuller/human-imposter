// The ship on the embassy's landing pad: flying it, its cannon, missiles and tractor beam, enemy saucers, and the sky above the clouds, where the mothership hangs (mothership.js).
// fly(), lead(), chase() and blur() are pure and tested in tests/. Flight connects them to the running game through E, the engine helpers from game.js.
import * as THREE from '../vendor/three/three.module.min.js';
import { Mothership, HOME, TUNNEL, CHAMBER, CORE, END, bend } from './mothership.js';
import { seen, lieOwn } from '../world/lie.js';

export const SPEED = { ahead: 46, boost: 88, back: 16, side: 26, lift: 26 },
  HULL = 100,
  CLOUDS = 230; // m/s; what the hull takes; height of the sea of clouds
const KEY = 'human-imposter-flight-v1',
  PAD = { ix: 0, iz: 7, id: '0,7:embassy/pad.ship#0' },
  SHOT = 250,
  RELOAD = 0.12,
  MISSILES = 4,
  REARM = 7,
  LOCK = 0.2,
  SIZE = 3,
  REACH = 62;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  angle = (a) => Math.atan2(Math.sin(a), Math.cos(a)),
  rnd = (a, b) => a + Math.random() * (b - a);
export const ahead = (yaw, pitch) => [
  -Math.sin(yaw) * Math.cos(pitch),
  Math.sin(pitch),
  -Math.cos(yaw) * Math.cos(pitch),
];
// One step of the ship. s: {yaw,pitch,roll,vx,vy,vz,fuel,spent}; i: {forward,side,lift: -1 to 1, boost, yaw, pitch: where the player looks}. It hangs still by itself, and slides on for a moment after every turn.
export function fly(s, i, dt) {
  const turn = clamp(angle(i.yaw - s.yaw) * 6, -2.7, 2.7),
    yaw = angle(s.yaw + turn * dt),
    pitch = s.pitch + clamp((i.pitch - s.pitch) * 6, -2.2, 2.2) * dt;
  const spent = s.spent ? s.fuel < 0.3 : s.fuel <= 0,
    burn = !!i.boost && i.forward > 0.2 && !spent,
    fuel = clamp(s.fuel + (burn ? -0.24 : 0.15) * dt, 0, 1);
  const [fx, fy, fz] = ahead(yaw, pitch),
    v = i.forward > 0 ? i.forward * (burn ? SPEED.boost : SPEED.ahead) : i.forward * SPEED.back,
    k = 1 - Math.exp(-(burn ? 3 : 2.3) * dt),
    c = Math.cos(yaw),
    n = Math.sin(yaw);
  const to = [fx * v + c * i.side * SPEED.side, fy * v + i.lift * SPEED.lift, fz * v - n * i.side * SPEED.side];
  return {
    yaw,
    pitch,
    roll: s.roll + (clamp(turn * 0.42 - i.side * 0.38, -1, 1) - s.roll) * (1 - Math.exp(-5 * dt)),
    vx: s.vx + (to[0] - s.vx) * k,
    vy: s.vy + (to[1] - s.vy) * k,
    vz: s.vz + (to[2] - s.vz) * k,
    fuel,
    spent,
    burn,
  };
}
// Where to aim so that a shot at speed v from p meets q, which moves with w. Straight at q if it cannot be caught.
export function lead(p, q, w, v) {
  const x = q.x - p.x,
    y = q.y - p.y,
    z = q.z - p.z,
    a = w.x * w.x + w.y * w.y + w.z * w.z - v * v,
    b = 2 * (x * w.x + y * w.y + z * w.z),
    c = x * x + y * y + z * z;
  let t = 0;
  if (Math.abs(a) < 1e-6) t = b < 0 ? -c / b : 0;
  else {
    const d = b * b - 4 * a * c;
    if (d >= 0) {
      const r = Math.sqrt(d),
        m = [(-b - r) / (2 * a), (-b + r) / (2 * a)].filter((k) => k > 0);
      t = m.length ? Math.min(...m) : 0;
    }
  }
  return { x: q.x + w.x * t, y: q.y + w.y * t, z: q.z + w.z * t, t };
}
// Turns the direction d (length 1) towards the point (x, y, z) seen from its own place, by at most a radians.
export function chase(d, x, y, z, a) {
  const l = Math.hypot(x, y, z) || 1;
  x /= l;
  y /= l;
  z /= l;
  const c = clamp(d.x * x + d.y * y + d.z * z, -1, 1),
    w = Math.acos(c);
  if (w <= a) return { x, y, z };
  let px = x - d.x * c,
    py = y - d.y * c,
    pz = z - d.z * c,
    n = Math.hypot(px, py, pz);
  if (n < 1e-4) {
    [px, py, pz] = Math.abs(d.y) < 0.9 ? [-d.z, 0, d.x] : [1, 0, 0];
    n = Math.hypot(px, py, pz) || 1;
  }
  const u = Math.cos(a),
    s = Math.sin(a) / n;
  return { x: d.x * u + px * s, y: d.y * u + py * s, z: d.z * u + pz * s };
}
// How white the view is at a height: 1 in the middle of the clouds.
export const blur = (y) => Math.max(0, 1 - Math.abs(y - CLOUDS) / 26);
// Old or damaged saves start empty.
export const record = (o) => ({
  downed: Number.isInteger(o?.downed) && o.downed > 0 ? o.downed : 0,
  best: Number.isFinite(o?.best) && o.best > 0 ? o.best : 0,
  kills: Number.isInteger(o?.kills) && o.kills > 0 ? o.kills : 0,
  taken: Number.isInteger(o?.taken) && o.taken > 0 ? o.taken : 0,
});
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z),
  M = new THREE.Matrix4(),
  Q = new THREE.Quaternion(),
  A = V(),
  B = V(),
  ONE = V(1, 1, 1),
  FRONT = V(0, 0, 1),
  EU = new THREE.Euler(0, 0, 0, 'YXZ'),
  NO = new THREE.Matrix4().makeScale(0, 0, 0);
const time = (s) => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');

export class Flight {
  constructor(E) {
    let old = null;
    try {
      old = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {}
    this.E = E;
    this.log = record(old);
    this.on = false;
    this.at = null;
    this.calling = 0;
    this.bolts = [];
    this.rockets = [];
    this.fighters = [];
    this.held = null;
    this.wanted = 0;
    this.next = 9;
    this.hull = HULL;
    this.quiet = 9;
    this.clear();
    this.mother = new Mothership(E, this);
    this.canvas = document.getElementById('flightHud');
    this.c = this.canvas.getContext('2d');
    this.mist = document.getElementById('flightMist');
    this.say = null;
    this.sayT = 0;
  }
  clear() {
    Object.assign(this, {
      x: 0,
      y: 0,
      z: 0,
      yaw: 0,
      pitch: 0,
      roll: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      fuel: 1,
      spent: false,
      burn: false,
      wait: 0,
      side: 1,
      stock: MISSILES,
      arm: 0,
      spared: 0,
      pull: 0,
      hitT: 0,
      lockT: 0,
      lock: null,
      cam: null,
    });
  }
  save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(this.log));
    } catch {}
  }
  get high() {
    return this.on && this.y > CLOUDS;
  }
  // Low and slow enough that the city is needed in detail. A little slack, so that it is not rebuilt over and over.
  get fast() {
    const v = Math.hypot(this.vx, this.vz);
    return this.on && (this.rush = this.rush ? this.y > 58 || v > 30 : this.y > 78 || v > 40);
  }
  // ---------- Its own meshes ----------
  build() {
    if (this.g) return;
    const E = this.E,
      G = E.geo,
      add = (g, geo, mat) => {
        const m = new THREE.Mesh(geo, mat);
        g.add(m);
        return m;
      },
      glow = (c) =>
        new THREE.MeshBasicMaterial({
          color: c,
          transparent: true,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          fog: false,
        });
    const g = (this.g = new THREE.Group());
    g.rotation.order = 'YXZ';
    this.paint = new THREE.MeshPhysicalMaterial({
      color: 0xc9b89f,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.7,
      clearcoatRoughness: 0.2,
    });
    add(g, G.emb_hull, this.paint);
    add(g, G.emb_dark, new THREE.MeshStandardMaterial({ color: 0x10181d, roughness: 0.1, metalness: 0.6 }));
    add(g, G.emb_lit, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 1.5, 3) }));
    const cone = new THREE.ConeGeometry(0.42, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, 0.5);
    this.jets = [-1, 1].map((k) => {
      const m = add(g, cone, glow(new THREE.Color(0.5, 1.3, 3)));
      m.position.set(k * 2.35, 0.12, 6.5);
      return m;
    });
    g.visible = false;
    E.scene.add(g);
    // The tractor beam: light with rings running up it.
    this.beam = add(
      new THREE.Group(),
      new THREE.CylinderGeometry(0.8, 3.4, 1, 28, 1, true).translate(0, -0.5, 0),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { t: { value: 0 }, k: { value: 0 } },
        vertexShader:
          'varying vec2 q;void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
          'varying vec2 q;uniform float t,k;void main(){float r=pow(.5+.5*sin(q.y*34.-t*16.),4.);gl_FragColor=vec4(vec3(.35,1.5,1.1)*(.16+.5*r)*k*(.35+.65*q.y),1.);}',
      }),
    );
    this.beam.visible = false;
    E.scene.add(this.beam);
    lieOwn(this.beam.material);
    const bolt = new THREE.CylinderGeometry(0.16, 0.16, 1, 6).rotateX(Math.PI / 2);
    this.shots = new THREE.InstancedMesh(
      bolt,
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
      420,
    );
    this.shots.frustumCulled = false;
    this.shots.setColorAt(0, new THREE.Color());
    this.shots.count = 0;
    E.scene.add(this.shots);
    // Enemy saucers.
    const body = new THREE.LatheGeometry(
        [
          [0.01, -0.7],
          [1.6, -0.62],
          [3.6, 0.0],
          [3.7, 0.16],
          [1.7, 0.62],
          [0.01, 0.8],
        ].map((p) => new THREE.Vector2(...p)),
        28,
      ),
      dome = new THREE.SphereGeometry(1.35, 16, 8, 0, 7, 0, 1.6).translate(0, 0.5, 0),
      ring = new THREE.TorusGeometry(3.15, 0.17, 6, 32).rotateX(Math.PI / 2),
      shell = new THREE.MeshStandardMaterial({ color: 0x8a4038, roughness: 0.35, metalness: 0.6 }),
      top = new THREE.MeshStandardMaterial({ color: 0x1b2630, roughness: 0.1, metalness: 0.7 }),
      red = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 0.7, 0.3), fog: false });
    this.saucer = () => {
      const s = new THREE.Group();
      add(s, body, shell);
      add(s, dome, top);
      add(s, ring, red);
      s.scale.setScalar(1.15);
      E.scene.add(s);
      return s;
    };
    this.dart = new THREE.ConeGeometry(0.22, 1.6, 8).rotateX(Math.PI / 2);
    this.hot = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2, 0.8), fog: false });
    this.halo = add(
      new THREE.Group(),
      new THREE.TorusGeometry(1, 0.02, 6, 96).rotateX(Math.PI / 2),
      glow(new THREE.Color(2.4, 1.8, 1)),
    );
    this.halo.visible = false;
    E.scene.add(this.halo);
    this.sea();
  }
  // The clouds from above: a rolling sheet that goes with the player and fades into the horizon.
  sea() {
    const E = this.E,
      g = new THREE.PlaneGeometry(1, 1, 180, 180).rotateX(-Math.PI / 2),
      p = g.attributes.position;
    /* finer near the middle */ for (let i = 0; i < p.count; i++) {
      const f = (v) => Math.sign(v) * (Math.abs(v) * 2) ** 2.2 * 2600;
      p.setXYZ(i, f(p.getX(i)), 0, f(p.getZ(i)));
    }
    this.cloud = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        side: THREE.DoubleSide,
        uniforms: {
          t: { value: 0 },
          at: { value: new THREE.Vector2() },
          show: { value: 0 },
          sun: { value: V(0, 1, 0) },
          light: { value: new THREE.Color() },
          hor: { value: new THREE.Color() },
          zen: { value: new THREE.Color() },
          night: { value: 0 },
        },
        vertexShader: `varying vec3 w;varying float d,h;uniform float t;uniform vec2 at;
    float r(vec2 p){return fract(sin(dot(mod(p,509.),vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(r(i),r(i+vec2(1,0)),f.x),mix(r(i+vec2(0,1)),r(i+vec2(1,1)),f.x),f.y);}
    float hill(vec2 p){return pow(n(p*.0052+t*.004),1.6)*74.+n(p*.016-t*.006)*25.+n(p*.046)*8.;}
    void main(){vec3 q=position;w=vec3(q.x+at.x,0.,q.z+at.y);d=length(q.xz);h=hill(w.xz)*(1.-smoothstep(900.,2300.,d)*.8);q.y=h-54.;w.y=q.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);}`,
        fragmentShader: `varying vec3 w;varying float d,h;uniform vec3 sun,light,hor,zen;uniform float show,night;
    void main(){vec3 n=normalize(cross(dFdx(w),dFdy(w)));if(n.y<0.)n=-n;float s=clamp(dot(n,normalize(sun))*.6+.48,0.,1.),k=smoothstep(8.,86.,h);vec3 shade=mix(zen,hor,.42)*mix(.62,.9,k)+vec3(.02),c=mix(shade,light*mix(.82,1.12,k)+hor*.16,s*mix(.5,1.,k));c=mix(c,c*vec3(.42,.5,.72),night*.6);c=mix(c,hor,smoothstep(500.,2100.,d));gl_FragColor=vec4(c,show);}`,
      }),
    );
    this.cloud.frustumCulled = false;
    this.cloud.renderOrder = -20;
    this.cloud.visible = false;
    E.scene.add(this.cloud);
  }
  // ---------- Getting in and out ----------
  part() {
    return this.E.chunks.get(PAD.ix + ',' + PAD.iz)?.parts.find((p) => p.id === PAD.id);
  }
  // Where it stands: on its pad, or wherever the player left it.
  spot() {
    return this.at || { x: -33, y: 36.4, z: 375.5, yaw: 0.95, pad: true };
  }
  near() {
    const E = this.E,
      s = this.spot(),
      p = E.player;
    return (
      !this.on &&
      !E.getVehicle() &&
      !this.calling &&
      Math.hypot(p.x - s.x, p.z - s.z) < 14 &&
      Math.abs(p.y - s.y) < 26 &&
      !this.roofed() &&
      !E.basement.inside() &&
      (s.pad ? this.part()?.alive !== false : true)
    );
  }
  roofed() {
    const b = this.E.insideBuilding();
    return !!b && this.E.player.y < b.roof - 0.5;
  }
  hint() {
    return this.near() ? 'E · Beam up to your ship' : null;
  }
  interact() {
    if (!this.near()) return false;
    this.board();
    return true;
  }
  // Calls the ship to the player, wherever there is open sky.
  call() {
    const E = this.E,
      p = E.player;
    if (this.on || this.calling) return;
    if (E.cover.story && E.cover.cover.exposed) {
      E.notify('Not while they are after you: they would follow it home');
      return;
    }
    if (E.getVehicle() || this.roofed() || p.y < -1 || E.basement.inside() || E.covered(p)) {
      E.notify('Your ship needs open sky');
      return;
    }
    if (!this.at && this.part()?.alive === false) {
      E.notify('Your ship is broken. Repair it on its pad first');
      return;
    }
    this.build();
    const y = Math.max(p.y + 17, this.top(p.x, p.z) + 7);
    this.at = { x: p.x, y, z: p.z, yaw: p.yaw };
    this.calling = 2.2;
    this.zap(90, 420, 1.6, 0.05, 'sine');
    E.notify('Your ship is on its way');
  }
  top(x, z) {
    const E = this.E;
    let y = E.groundAt(x, z, 60);
    for (const b of E.layoutAt(x, z).bs)
      if (Math.abs(x - b.x) < b.w / 2 + SIZE && Math.abs(z - b.z) < b.d / 2 + SIZE) y = Math.max(y, E.roofOf(b));
    return y;
  }
  board() {
    const E = this.E,
      s = this.spot();
    E.leave();
    this.build();
    this.clear();
    Object.assign(this, { x: s.x, y: s.y + (s.pad ? 3.5 : 0), z: s.z, yaw: s.yaw, vy: 7 });
    this.on = true;
    this.at = null;
    this.rush = false;
    this.quiet = 9;
    this.wanted = 0;
    Object.assign(E.player, { x: this.x, y: this.y, z: this.z, yaw: s.yaw, pitch: 0.05, vy: 0, grounded: false });
    if (E.squad.up.length) E.squad.give('hold');
    document.body.classList.add('flying');
    document.getElementById('touchAct').textContent = 'Hold to fire';
    document.getElementById('touchMimic').textContent = 'Tractor beam';
    E.sound('carClose');
    this.zap(60, 260, 1.2, 0.06, 'sawtooth');
    this.thumbs = matchMedia('(pointer:coarse)').matches;
    E.notify(
      this.thumbs
        ? 'Push the stick all the way for boost · Look down to go down · Interact gets you out when low'
        : 'W S fly · Mouse steers · Space and C up and down · Shift boost · Click fire · E get out when low',
    );
    setTimeout(() => {
      if (this.on)
        E.caption(
          {
            name: 'ANNE',
            what: 'Your ship’s computer',
            line: this.log.downed
              ? 'Welcome back. The sky is ours, more or less.'
              : 'Good day. I have plates of theirs, so the shield lets us through. There is something odd above the clouds. Shall we go up?',
          },
          6,
        );
    }, 1200);
  }
  // Beams the player down below the ship, on a roof or in the street. It waits up there.
  leave() {
    const E = this.E;
    if (this.high) {
      E.notify('There is nothing to stand on here');
      return;
    }
    const g = E.groundAt(this.x, this.z, this.y),
      f = this.rush ? g : E.floorAt(this.x, this.z, this.y - SIZE, this.y - SIZE),
      v = Math.hypot(this.vx, this.vy, this.vz);
    if (this.y - f > 26) {
      E.notify('Too high to get out · go lower');
      return;
    }
    if (v > 14) {
      E.notify('Too fast to get out · slow down');
      return;
    }
    let place = null;
    for (let r = 0; r < 8 && !place; r += 1.5)
      for (let a = 0; a < 6.28; a += 0.8) {
        const x = this.x + Math.cos(a) * r,
          z = this.z + Math.sin(a) * r,
          y = E.floorAt(x, z, this.y - SIZE, this.y - SIZE);
        if (!E.blocked(x, y + 0.03, z, 0.4)) {
          place = { x, y: y + 0.03, z };
          break;
        }
      }
    if (!place) {
      E.notify('No room to stand down there');
      return;
    }
    this.at = { x: this.x, y: Math.max(this.y, place.y + 9), z: this.z, yaw: this.yaw };
    this.drop(false);
    Object.assign(E.player, place, { pitch: 0, yaw: this.yaw, vy: 0, grounded: true });
    E.notify('E below your ship takes you up again · K calls it');
  }
  // Ends the flight. home: the ship goes back to its pad, and whoever calls this takes care of the player.
  drop(home = true) {
    if (home) {
      this.at = null;
      this.calling = 0;
    }
    if (!this.on) return;
    const E = this.E;
    this.release();
    this.on = false;
    this.clearShots();
    this.dropFighters();
    document.body.classList.remove('flying');
    document.getElementById('touchAct').textContent = 'Punch';
    document.getElementById('touchMimic').textContent = 'Hold to mimic';
    E.selectTool(1);
    E.keys.clear();
    this.c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.mist.style.opacity = 0;
    this.hum(0);
    if (this.beam) this.beam.visible = false;
    this.mother.reset();
    E.camera.far = 420;
    E.camera.near = 0.09;
    E.camera.updateProjectionMatrix();
    if (this.cloud) this.cloud.visible = false;
    E.resetSky();
    this.save();
  }
  // ---------- Sounds it makes itself ----------
  zap(a, b, len, vol, type = 'square') {
    const x = this.E.audio();
    if (!x) return;
    try {
      const t = x.currentTime,
        o = x.createOscillator(),
        g = x.createGain();
      o.type = type;
      o.frequency.setValueAtTime(a, t);
      o.frequency.exponentialRampToValueAtTime(b, t + len);
      g.gain.setValueAtTime(vol, t);
      g.gain.exponentialRampToValueAtTime(0.0006, t + len);
      o.connect(g).connect(x.destination);
      o.start(t);
      o.stop(t + len + 0.02);
    } catch {}
  }
  hum(v) {
    const x = this.E.audio();
    if (!x || (!v && !this.drone)) return;
    if (!this.drone) {
      const g = x.createGain(),
        f = x.createBiquadFilter(),
        L = [55, 55.7, 110.4].map((q) => {
          const o = x.createOscillator();
          o.type = 'sawtooth';
          o.frequency.value = q;
          o.connect(f);
          o.start();
          return [o, q];
        });
      f.type = 'lowpass';
      f.frequency.value = 300;
      g.gain.value = 0;
      f.connect(g).connect(x.destination);
      this.drone = { g, f, L };
    }
    const t = x.currentTime,
      D = this.drone;
    D.g.gain.setTargetAtTime(v ? 0.035 + v * 0.03 : 0, t, 0.15);
    for (const [o, q] of D.L) o.frequency.setTargetAtTime(q * (1 + v * 0.9), t, 0.15);
    D.f.frequency.setTargetAtTime(260 + v * 900, t, 0.15);
  }
  // ---------- Flying ----------
  move(dt, forward, side) {
    const E = this.E,
      K = E.keys,
      p = E.player,
      key = (a, b) => (K.has(a) ? 1 : 0) - (K.has(b) ? 1 : 0);
    p.yaw -= key('ArrowRight', 'ArrowLeft') * dt * 1.7;
    p.pitch = clamp(p.pitch + key('ArrowUp', 'ArrowDown') * dt * 1.3, -1.35, 1.35);
    const full = Math.hypot(E.touch.x, E.touch.z) > 0.97 && E.touch.z < -0.7;
    Object.assign(
      this,
      fly(
        this,
        {
          forward: clamp(forward, -1, 1),
          side: clamp(side, -1, 1),
          lift: key('Space', 'KeyC'),
          boost: K.has('ShiftLeft') || K.has('ShiftRight') || full,
          yaw: p.yaw,
          pitch: p.pitch,
        },
        dt,
      ),
    );
    const nx = this.x + this.vx * dt,
      ny = this.y + this.vy * dt,
      nz = this.z + this.vz * dt;
    if (this.y > CLOUDS - 90) {
      this.x = nx;
      this.y = Math.min(ny, HOME.y + 420);
      this.z = nz;
      const l = Math.hypot(this.x - HOME.x, this.z - HOME.z);
      if (this.high && l > 1500) {
        this.x += (HOME.x - this.x) * (1 - 1500 / l);
        this.z += (HOME.z - this.z) * (1 - 1500 / l);
      }
      const hard = this.mother.collide(SIZE);
      if (hard) this.knock(hard);
    } else this.city(nx, ny, nz);
    Object.assign(p, { x: this.x, y: this.y, z: this.z, vy: 0, mx: 0, mz: 0, grounded: false });
  }
  knock(v) {
    if (v > 9 && this.hitT <= 0) {
      this.hitT = 0.5;
      this.hurt((v - 6) * 0.55);
      this.E.jolt(Math.min(0.8, v * 0.02));
      this.E.sound('clank', 1.5);
    }
  }
  // Houses and the ground stop it, axis by axis, so that it slides along them.
  solid(x, y, z) {
    const E = this.E,
      g = E.groundAt(x, z, y);
    if (y - 1.6 < g) return true;
    if (y > 150) return false;
    if (E.chunkAt(x, z)?.detail) return E.blocked(x, y - 1.7, z, SIZE, 3);
    for (const b of E.layoutAt(x, z).bs)
      if (Math.abs(x - b.x) < b.w / 2 + SIZE && Math.abs(z - b.z) < b.d / 2 + SIZE && y - 1.6 < E.roofOf(b) + 1)
        return true;
    return false;
  }
  city(nx, ny, nz) {
    if (this.solid(this.x, this.y, this.z)) {
      this.y += 0.6;
      this.vy = Math.max(0, this.vy);
      return;
    }
    let hard = 0;
    if (this.solid(nx, this.y, this.z)) {
      hard = Math.abs(this.vx);
      this.vx *= -0.25;
      nx = this.x;
    }
    if (this.solid(nx, this.y, nz)) {
      hard = Math.max(hard, Math.abs(this.vz));
      this.vz *= -0.25;
      nz = this.z;
    }
    if (this.solid(nx, ny, nz)) {
      hard = Math.max(hard, Math.abs(this.vy));
      this.vy *= -0.2;
      ny = this.y;
    }
    this.x = nx;
    this.y = ny;
    this.z = nz;
    if (hard) this.knock(hard);
  }
  // ---------- Damage ----------
  hurt(n) {
    if (!this.on || this.over || n <= 0) return;
    this.quiet = 0;
    this.hull -= n;
    if (n > 2) {
      this.flashT = 0.35;
      this.zap(180, 50, 0.25, 0.07, 'sawtooth');
    }
    if (this.hull > 0) return;
    this.over = true;
    this.boom(this.x, this.y, this.z, 14);
    this.E.jolt(1);
    this.E.die('ship');
    this.over = false;
    this.hull = HULL;
  }
  // Every big success mends the hull a little.
  patch(n) {
    this.hull = Math.min(HULL, this.hull + n);
  }
  boom(x, y, z, s = 5, loud = true) {
    const E = this.E,
      q = V(x, y, z),
      W = E.weapons,
      far = E.camera.position.distanceTo(q);
    if (loud) E.sound('boom', clamp(1.3 / (1 + (far / (40 + s * 9)) ** 2), 0.05, 1));
    W.flash(q, 0xfff0c0, s * 0.9, 0.18);
    W.flash(q, 0xff8a2a, s * 1.6, 0.45);
    for (let i = 0; i < 4; i++)
      W.flash(
        q.clone().add(V(rnd(-s, s) * 0.6, rnd(-s, s) * 0.6, rnd(-s, s) * 0.6)),
        i % 2 ? 0xffb44a : 0xe8501c,
        s * rnd(0.5, 1),
        rnd(0.3, 0.7),
      );
    E.puff(x, y, z, s * 0.9, 5);
    if (far < s * 6) E.jolt(Math.min(0.7, (s / far) * 1.2));
  }
  nova(x, y, z) {
    this.boom(x, y, z, 150);
    this.boom(x, y + 20, z, 90);
    this.halo.position.set(x, Math.max(y, CLOUDS + 20), z);
    this.halo.visible = true;
    this.haloT = 0;
    this.white = 1;
    this.E.jolt(1);
    this.E.sound('collapse', 1.4);
  }
  banner(text, seconds) {
    this.say = text;
    this.sayT = seconds;
  }
  // The mothership is on its way down.
  won(clock) {
    const E = this.E,
      L = this.log,
      first = !L.downed;
    L.downed++;
    const best = !L.best || clock < L.best;
    if (best) L.best = Math.round(clock * 10) / 10;
    this.save();
    this.hull = HULL;
    this.stock = MISSILES;
    this.banner('MOTHERSHIP DOWN', 7);
    this.sub = time(clock) + (best ? ' · your best time' : ' · best ' + time(L.best));
    E.heist.wallet.safe += 2500;
    E.heist.saveMoney();
    if (E.war.phase === 'war') {
      E.war.reserve += 10;
      E.saveWar();
    }
    setTimeout(() => {
      E.sound('applause');
      E.notify(
        '$2,500 of salvage is in your safe' +
          (E.war.phase === 'war'
            ? ' · 10 prisoners from its hold join your reserve'
            : first
              ? ' · Your ship is painted gold'
              : ''),
      );
    }, 3500);
    this.mother.say('won');
  }
  // ---------- Shots ----------
  shoot(x, y, z, vx, vy, vz, foe, dmg, life = 2.6) {
    if (this.bolts.length < 420) this.bolts.push({ x, y, z, vx, vy, vz, foe, dmg, life });
  }
  // Someone fires at the player: aimed ahead of them, off by up to `off` radians.
  enemyShot(x, y, z, v, off, dmg) {
    const t = lead({ x, y, z }, this, { x: this.vx, y: this.vy, z: this.vz }, v),
      d = A.set(t.x - x, t.y - y, t.z - z).normalize();
    d.x += rnd(-off, off);
    d.y += rnd(-off, off);
    d.z += rnd(-off, off);
    d.normalize();
    this.shoot(x, y, z, d.x * v, d.y * v, d.z * v, true, dmg, 4);
    const far = Math.hypot(x - this.x, y - this.y, z - this.z);
    if (far < 160) this.zap(420, 130, 0.14, 0.022 * (1 - far / 200), 'sawtooth');
  }
  clearShots() {
    this.bolts.length = 0;
    for (const r of this.rockets) this.E.scene.remove(r.m);
    this.rockets.length = 0;
    if (this.shots) this.shots.count = 0;
  }
  // Everything that can be hit in the air.
  foes() {
    return [
      ...this.fighters.map((f) => ({ x: f.x, y: f.y, z: f.z, vx: f.d.x * f.v, vy: f.d.y * f.v, vz: f.d.z * f.v, f })),
      ...this.mother.targets().map((t) => ({ ...t, vx: 0, vy: 0, vz: 0, ship: true })),
    ];
  }
  fire() {
    const [fx, fy, fz] = ahead(this.yaw, this.pitch);
    this.wait = RELOAD;
    this.side *= -1;
    const c = Math.cos(this.yaw),
      s = Math.sin(this.yaw),
      x = this.x + c * this.side * 2.35 + fx * 4,
      y = this.y + fy * 4,
      z = this.z - s * this.side * 2.35 + fz * 4;
    let d = A.set(this.x + fx * 190 - x, this.y + fy * 190 - y, this.z + fz * 190 - z).normalize();
    // Whoever aims nearly right is helped a little.
    let best = 0.055;
    for (const q of this.foes()) {
      const t = lead(this, q, { x: q.vx, y: q.vy, z: q.vz }, SHOT),
        e = B.set(t.x - x, t.y - y, t.z - z),
        l = e.length();
      e.divideScalar(l);
      const a = Math.acos(clamp(e.x * fx + e.y * fy + e.z * fz, -1, 1));
      if (a < best && l < 420) {
        best = a;
        d = e.clone();
      }
    }
    this.shoot(
      x,
      y,
      z,
      d.x * SHOT + this.vx * 0.3,
      d.y * SHOT + this.vy * 0.3,
      d.z * SHOT + this.vz * 0.3,
      false,
      this.log.downed ? 1.5 : 1,
      1.9,
    );
    this.zap(1500, 320, 0.09, 0.028);
  }
  missile() {
    if (!this.on || this.stock < 1) {
      if (this.on) this.E.sound('bad');
      return;
    }
    if (!this.lock) {
      this.E.notify('No target in front of you');
      return;
    }
    this.stock--;
    const [fx, fy, fz] = ahead(this.yaw, this.pitch),
      m = new THREE.Mesh(this.dart, this.hot);
    this.E.scene.add(m);
    this.rockets.push({
      m,
      x: this.x + fx * 5,
      y: this.y - 1.4,
      z: this.z + fz * 5,
      d: { x: fx, y: fy, z: fz },
      v: Math.max(70, Math.hypot(this.vx, this.vy, this.vz) + 20),
      t: this.lock,
      life: 5,
      puff: 0,
    });
    this.E.sound('rocket', 0.8);
  }
  // How far a shot from a to b flies before it meets something of the city, or null.
  meet(a, b) {
    const E = this.E,
      d = A.copy(b).sub(a),
      l = d.length();
    if (!l || a.y > 150) return null;
    d.divideScalar(l);
    let t = E.weapons.cast(a, d, l)?.t ?? null;
    t = Math.min(t ?? l, E.weapons.traffic(a, d, l));
    for (let k = 0; k <= l; k += 3) {
      const x = a.x + d.x * k,
        y = a.y + d.y * k,
        z = a.z + d.z * k;
      if (
        !E.chunkAt(x, z)?.detail &&
        E.layoutAt(x, z).bs.some((q) => Math.abs(x - q.x) < q.w / 2 && Math.abs(z - q.z) < q.d / 2 && y < E.roofOf(q))
      ) {
        t = Math.min(t, k);
        break;
      }
    }
    return t < l ? t : null;
  }
  // The player's shot has met the city. Only every now and then it is a real explosion, or a burst would level a block.
  strike(q) {
    const E = this.E;
    if (this.blastT > 0) {
      E.weapons.flash(q, 0x9fe8ff, 0.9, 0.12);
      E.puff(q.x, q.y, q.z, 0.5, 1);
      return;
    }
    this.blastT = 0.42;
    E.weapons.detonate(q, 2.3, '');
    this.alarm(1);
  }
  // The city defends its sky once the player has done something up here that nobody can overlook.
  alarm(n) {
    if (!this.wanted) {
      this.next = 3;
      this.E.notify('They are sending fighters');
    }
    this.wanted = Math.min(12, this.wanted + n);
    this.calm = 0;
  }
  spawn(x, y, z) {
    if (this.fighters.length >= 9) return;
    this.build();
    const d = A.set(this.x - x, this.y - y, this.z - z).normalize();
    this.fighters.push({
      x,
      y,
      z,
      d: { x: d.x, y: d.y, z: d.z },
      v: rnd(44, 56),
      hp: 5,
      g: this.saucer(),
      mode: 'chase',
      t: rnd(0, 2),
      wait: rnd(1, 3),
      burst: 0,
      roll: 0,
      turn: rnd(1.15, 1.6),
    });
  }
  dropFighters() {
    for (const f of this.fighters) this.E.scene.remove(f.g);
    this.fighters.length = 0;
  }
  kill(f) {
    const i = this.fighters.indexOf(f);
    if (i < 0) return;
    this.fighters.splice(i, 1);
    this.E.scene.remove(f.g);
    this.boom(f.x, f.y, f.z, 7);
    this.log.kills++;
    this.E.notify('Fighter down · ' + this.log.kills + ' so far');
  }
  // They come at the player, shoot in bursts, turn away before they collide, and come round again.
  pilots(dt) {
    const E = this.E,
      near = this.fighters
        .filter((f) => f.mode === 'chase')
        .sort(
          (a, b) =>
            Math.hypot(a.x - this.x, a.y - this.y, a.z - this.z) - Math.hypot(b.x - this.x, b.y - this.y, b.z - this.z),
        )
        .slice(0, 2); // two at a time may shoot
    for (const f of this.fighters.slice()) {
      const x = this.x - f.x,
        y = this.y - f.y,
        z = this.z - f.z,
        l = Math.hypot(x, y, z);
      f.t -= dt;
      if (f.mode === 'chase' && (l < 34 || f.t < -9)) {
        f.mode = 'away';
        f.t = rnd(1.4, 2.6);
        const s = rnd(-1, 1);
        f.to = { x: -x + z * s * 2, y: rnd(-30, 60), z: -z - x * s * 2 };
      } else if (f.mode === 'away' && f.t <= 0) {
        f.mode = 'chase';
        f.t = 0;
      }
      let tx = x,
        ty = y,
        tz = z;
      if (f.mode === 'away') ({ x: tx, y: ty, z: tz } = f.to);
      else {
        const q = lead(f, this, { x: this.vx, y: this.vy, z: this.vz }, 120);
        tx = q.x - f.x;
        ty = q.y - f.y;
        tz = q.z - f.z;
      }
      for (const o of this.fighters)
        if (o !== f) {
          const a = f.x - o.x,
            b = f.y - o.y,
            c = f.z - o.z,
            q = Math.hypot(a, b, c);
          if (q < 22 && q > 0) {
            tx += (a / q) * l * 0.7;
            ty += (b / q) * l * 0.7;
            tz += (c / q) * l * 0.7;
          }
        }
      // Not into the mothership, the clouds or the houses.
      if (this.high) {
        const a = f.x - HOME.x,
          b = f.y - HOME.y,
          c = f.z - HOME.z;
        if (Math.hypot(a, c) < 275 && b < 95 && b > -75 && this.mother.stage !== 'gone')
          ty = Math.max(Math.abs(ty), l) * (b > 8 ? 1.4 : -1.4);
        if (f.y < CLOUDS + 45) ty = l;
      } else if (f.y < 48) ty = l;
      const was = Math.atan2(f.d.x, f.d.z);
      f.d = chase(f.d, tx, ty, tz, f.turn * dt);
      const now = Math.atan2(f.d.x, f.d.z);
      f.roll += (clamp((angle(now - was) / Math.max(dt, 0.001)) * 0.5, -1, 1) - f.roll) * Math.min(1, dt * 4);
      const v = f.v * (l > 260 ? 1.7 : 1);
      f.x += f.d.x * v * dt;
      f.y += f.d.y * v * dt;
      f.z += f.d.z * v * dt;
      if ((f.wait -= dt) <= 0 && near.includes(f) && l < 200 && (f.d.x * x + f.d.y * y + f.d.z * z) / l > 0.93) {
        f.wait = ++f.burst % 4 ? 0.16 : rnd(1.9, 3.4);
        this.enemyShot(f.x + f.d.x * 4, f.y + f.d.y * 4, f.z + f.d.z * 4, 118, 0.04, 4);
      }
      if (l < 5.5 && this.spared <= 0) {
        this.spared = 1;
        this.hurt(22);
        this.kill(f);
        continue;
      }
      f.g.position.set(f.x, f.y, f.z);
      f.g.rotation.set(-f.d.y * 0.7, now, -f.roll * 0.8, 'YXZ');
      if (l > 1300) (this.fighters.splice(this.fighters.indexOf(f), 1), E.scene.remove(f.g));
    }
  }
  shotsUpdate(dt) {
    const a = V(),
      b = V();
    let n = 0;
    const F = this.shots;
    this.blastT = Math.max(0, (this.blastT || 0) - dt);
    this.bolts = this.bolts.filter((s) => {
      a.set(s.x, s.y, s.z);
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += s.vz * dt;
      b.set(s.x, s.y, s.z);
      if ((s.life -= dt) <= 0) return false;
      const l = a.distanceTo(b) || 1,
        d = B.copy(b).sub(a).divideScalar(l);
      const close = (x, y, z) => {
        const k = clamp((x - a.x) * d.x + (y - a.y) * d.y + (z - a.z) * d.z, 0, l);
        return Math.hypot(a.x + d.x * k - x, a.y + d.y * k - y, a.z + d.z * k - z);
      };
      if (s.foe) {
        if (close(this.x, this.y, this.z) < 2.9) {
          this.hurt(s.dmg);
          this.E.weapons?.flash(b, 0xff6a3a, 1.6, 0.15);
          return false;
        }
        if (!this.high && !this.fast && this.meet(a, b) !== null) return false;
      } else {
        for (const f of this.fighters)
          if (close(f.x, f.y, f.z) < 4.6) {
            this.E.weapons.flash(V(f.x, f.y, f.z), 0xaef2ff, 2, 0.12);
            this.mark = 0.15;
            if ((f.hp -= s.dmg) <= 0) this.kill(f);
            return false;
          }
        if (this.high) {
          const t = this.mother.struck(a, b, s.dmg);
          if (t !== null) {
            this.mark = 0.12;
            this.E.weapons.flash(a.clone().addScaledVector(d, t), 0xaef2ff, 1.7, 0.14);
            return false;
          }
        } else {
          const t = this.meet(a, b);
          if (t !== null) {
            this.strike(a.clone().addScaledVector(B.copy(b).sub(a).normalize(), Math.max(0, t - 0.1)));
            return false;
          }
        }
      }
      M.compose(b, Q.setFromUnitVectors(FRONT, d), A.set(s.foe ? 1.7 : 1, s.foe ? 1.7 : 1, s.foe ? 4.5 : 7));
      F.setMatrixAt(n, M);
      F.setColorAt(n, s.foe ? RED : BLUE);
      n++;
      return true;
    });
    F.count = n;
    F.instanceMatrix.needsUpdate = true;
    if (F.instanceColor) F.instanceColor.needsUpdate = true;
    this.rockets = this.rockets.filter((r) => {
      const gone = () => {
        this.E.scene.remove(r.m);
        return false;
      };
      r.life -= dt;
      r.v = Math.min(170, r.v + 90 * dt);
      const t = r.t.f
        ? this.fighters.includes(r.t.f)
          ? r.t.f
          : null
        : r.t.o && (r.t.o.hp === undefined || r.t.o.hp > 0)
          ? r.t
          : null;
      if (t) r.d = chase(r.d, t.x - r.x, t.y - r.y, t.z - r.z, 3.4 * dt);
      a.set(r.x, r.y, r.z);
      r.x += r.d.x * r.v * dt;
      r.y += r.d.y * r.v * dt;
      r.z += r.d.z * r.v * dt;
      b.set(r.x, r.y, r.z);
      r.m.position.copy(b);
      r.m.quaternion.setFromUnitVectors(FRONT, A.set(r.d.x, r.d.y, r.d.z));
      if ((r.puff -= dt) <= 0) {
        r.puff = 0.04;
        this.E.weapons.flash(a, 0xffb060, 0.8, 0.3);
      }
      for (const f of this.fighters)
        if (Math.hypot(f.x - r.x, f.y - r.y, f.z - r.z) < 8) {
          this.kill(f);
          return gone();
        }
      if (this.high) {
        const k = this.mother.struck(a, b, 9);
        if (k !== null) {
          this.boom(r.x, r.y, r.z, 5);
          return gone();
        }
      } else {
        const k = this.meet(a, b);
        if (k !== null) {
          this.E.weapons.detonate(a.clone(), 4.6, '');
          this.alarm(2);
          return gone();
        }
      }
      if (r.life <= 0) {
        this.boom(r.x, r.y, r.z, 3);
        return gone();
      }
      return true;
    });
  }
  // ---------- Tractor beam ----------
  // Lifts the car or resident below. What is dropped from high up falls like a bomb.
  tractor(dt, wants) {
    const E = this.E,
      U = this.beam.material.uniforms,
      on = wants && !this.high && this.y < 130;
    this.pull += ((on ? 1 : 0) - this.pull) * Math.min(1, dt * 7);
    U.t.value += dt;
    U.k.value = this.pull;
    const y = this.y - 1;
    const g = E.groundAt(this.x, this.z, y),
      deep = clamp(y - (this.held ? this.held.y : g), 2, REACH);
    this.beam.visible = this.pull > 0.03;
    this.beam.position.set(this.x, y, this.z);
    this.beam.scale.set(1, deep, 1);
    if (on && !this.held && !this.rush) this.grab(g);
    if (!on) {
      if (this.held) this.release();
      return;
    }
    const h = this.held;
    if (!h) return;
    if (h.p) {
      const p = h.p;
      if (p.dead || !E.life.people.includes(p)) {
        this.held = null;
        return;
      }
      h.y += 9 * dt;
      p.x += (this.x - p.x) * Math.min(1, dt * 3);
      p.z += (this.z - p.z) * Math.min(1, dt * 3);
      p.y = h.y;
      p.yaw += dt * 2.6;
      if (h.y > this.y - 3.2) {
        this.held = null;
        E.life.remove(p);
        this.log.taken++;
        this.save();
        E.sound('good');
        E.caption({ name: p.name, what: 'Aboard your ship', line: POLITE[this.log.taken % POLITE.length] }, 4);
      }
      return;
    }
    const c = h.c;
    if (!E.life.cars.includes(c) || !c.wreck) {
      this.held = null;
      return;
    }
    const b = c.wreck.body,
      q = b.translation(),
      v = b.linvel(),
      k = Math.min(1, dt * 5);
    c.wreck.t = 0;
    c.wreck.still = 0;
    h.y = q.y;
    const to = this.y - 7;
    b.setLinvel(
      {
        x: v.x + ((this.x - q.x) * 3 + this.vx - v.x) * k,
        y: v.y + (clamp((to - q.y) * 1.6, -14, 14) + this.vy - v.y) * k + 15.5 * dt,
        z: v.z + ((this.z - q.z) * 3 + this.vz - v.z) * k,
      },
      true,
    );
  }
  grab(g) {
    const E = this.E,
      L = E.life,
      R = 3.6;
    if (this.y - g > REACH) return;
    let best = R,
      hit = null;
    for (const p of L.people) {
      if (
        p.soldier ||
        p.kid ||
        p.mayor ||
        p.star ||
        p.boss ||
        p.yields ||
        p.state === 'down' ||
        p.room ||
        p.bike ||
        p.still
      )
        continue;
      const d = Math.hypot(p.x - this.x, p.z - this.z);
      if (d < best) {
        best = d;
        hit = { p };
      }
    }
    if (E.physics.ready) {
      for (const c of L.cars) {
        if (c.type === 'tank' || c.wagon) continue;
        const d = Math.hypot(c.x - this.x, c.z - this.z) - 1;
        if (d < best) {
          best = d;
          hit = { c };
        }
      }
      if (!hit)
        for (const q of E.physics.parked(this.x, this.z, g))
          if (Math.hypot(q.x - this.x, q.z - this.z) < R) {
            const c = E.physics.loosen(q.p);
            if (c) hit = { c };
            break;
          }
    }
    if (!hit) return;
    if (hit.p) {
      const p = hit.p;
      L.down(p, p.x, p.z - 1, 0);
      p.rag = null;
      Object.assign(p, { state: 'beam', act: 'cheer', path: null, until: 1e9 });
      hit.y = p.y;
      E.sound('voice');
    } else {
      E.physics.release(hit.c);
      hit.y = hit.c.y || 0;
      E.sound('clank');
    }
    this.held = hit;
    this.zap(240, 900, 0.5, 0.05, 'sine');
    L.scare(this.x, this.z, 26);
    this.alarm(1);
    E.cover.event('attack', this.x, this.z);
  }
  release() {
    const h = this.held;
    this.held = null;
    if (!h) return;
    if (h.p) {
      const p = h.p;
      Object.assign(p, {
        state: 'down',
        act: 'down',
        fx: p.x,
        fz: p.z,
        fyaw: p.yaw,
        fall: 1,
        vy: 0,
        floor: null,
        until: this.E.life.t + 14,
      });
      if (!p.six) p.rag = this.E.life.limp(p, 0, 0, 0, 'drop');
    } else if (this.E.life.cars.includes(h.c)) this.falling = [...(this.falling || []), { c: h.c, y: h.c.y, t: 0 }];
  }
  // Cars that were let go: what falls more than two storeys blows up.
  bombs(dt) {
    if (!this.falling?.length) return;
    const E = this.E;
    this.falling = this.falling.filter((f) => {
      const c = f.c;
      if (!E.life.cars.includes(c) || (f.t += dt) > 8) return false;
      const v = c.wreck?.body.linvel().y ?? 0;
      f.top = Math.max(f.top ?? c.y, c.y);
      if (f.fast && v > -6) {
        if (f.top - c.y > 8) {
          E.weapons.detonate(V(c.x, c.y + 0.6, c.z), 5.4, '');
          this.alarm(2);
        }
        return false;
      }
      f.fast = f.fast || v < -8;
      return !!c.wreck || f.t < 0.2;
    });
  }
  // ---------- Frame ----------
  update(dt) {
    const E = this.E,
      p = this.part();
    if (p) {
      const away = this.on || !!this.at;
      if (!!p.occupied !== away) {
        p.occupied = away;
        for (const e of p.entries) E.place(e);
      }
    }
    this.bombs(dt);
    // The hour stops meaning anything to a ship that is left alone: far from the player it flies home.
    if (!this.on) {
      if (!this.g) return;
      const s = this.at;
      this.g.visible = !!s;
      this.jets.forEach((j) => (j.visible = false));
      if (!s) {
        this.beam.visible = false;
        return;
      }
      if (!this.calling && Math.hypot(E.player.x - s.x, E.player.z - s.z) > 260) {
        this.at = null;
        this.g.visible = this.beam.visible = false;
        return;
      }
      let k = 0;
      if (this.calling) {
        this.calling = Math.max(0, this.calling - dt);
        k = (this.calling / 2.2) ** 2;
      }
      const t = E.life.t;
      this.g.position.set(
        s.x + Math.sin(s.yaw) * k * 170,
        s.y + k * 130 + Math.sin(t * 1.4) * 0.25,
        s.z + Math.cos(s.yaw) * k * 170,
      );
      this.g.rotation.set(-k * 0.5, s.yaw, Math.sin(t * 0.9) * 0.02);
      this.beam.visible = !this.calling;
      if (this.beam.visible) {
        const g = E.floorAt(s.x, s.z, s.y - 4, s.y - 4);
        this.beam.position.set(s.x, s.y - 1, s.z);
        this.beam.scale.set(0.8, Math.max(1, s.y - 1 - g), 0.8);
        this.beam.material.uniforms.t.value += dt;
        this.beam.material.uniforms.k.value =
          0.12 + 0.43 * clamp((Math.hypot(E.player.x - s.x, E.player.z - s.z) - 2) / 6, 0, 1);
      }
      return;
    }
    const K = E.keys;
    this.paint.color.setHex(this.log.downed ? 0xe0a83c : 0xc9b89f);
    this.wait -= dt;
    this.spared -= dt;
    this.hitT -= dt;
    this.quiet += dt;
    this.mark = Math.max(0, (this.mark || 0) - dt);
    this.flashT = Math.max(0, (this.flashT || 0) - dt);
    if (this.sayT > 0 && (this.sayT -= dt) <= 0) this.sub = null;
    if (this.quiet > 3.5) this.patch(8 * dt);
    if (this.stock < MISSILES && (this.arm += dt) > REARM) {
      this.arm = 0;
      this.stock++;
    }
    if ((K.has('Fire') || K.has('KeyF')) && this.wait <= 0) this.fire();
    this.tractor(dt, K.has('KeyQ'));
    this.pilots(dt);
    if (!this.on) return;
    this.mother.update(dt);
    if (!this.on) return;
    this.shotsUpdate(dt);
    if (!this.on) return;
    this.aim(dt);
    if (!this.high && this.wanted) {
      this.calm = (this.calm || 0) + dt;
      if (this.calm > 45 && !this.fighters.length) {
        this.wanted = 0;
        E.notify('They have stopped looking for you');
      } else if ((this.next -= dt) <= 0 && this.calm <= 45) {
        this.next = 13;
        for (let i = 0; i < 2 && this.fighters.length < Math.min(6, 1 + this.wanted); i++) {
          const a = rnd(0, 6.28);
          this.spawn(this.x + Math.cos(a) * 230, Math.max(90, this.y + 40), this.z + Math.sin(a) * 230);
        }
      }
    }
    if (this.haloT !== undefined && this.halo.visible) {
      this.haloT += dt;
      this.halo.scale.setScalar(20 + this.haloT * 420);
      this.halo.material.opacity = Math.max(0, 1 - this.haloT / 3.2);
      if (this.haloT > 3.2) this.halo.visible = false;
    }
    const v = Math.hypot(this.vx, this.vy, this.vz);
    this.hum(clamp(v / SPEED.boost, 0.05, 1));
    this.g.visible = !E.photos?.hide;
    this.g.position.set(this.x, this.y, this.z);
    this.g.rotation.set(this.pitch, this.yaw, this.roll);
    for (const j of this.jets) {
      j.visible = true;
      const k = this.burn ? 5.5 + Math.random() : 0.6 + (v / SPEED.ahead) * 2.2 + Math.random() * 0.3;
      j.scale.set(this.burn ? 1.3 : 1, this.burn ? 1.3 : 1, k);
    }
  }
  // Missiles lock on to whatever is nearest to the middle of the view.
  aim() {
    const [fx, fy, fz] = ahead(this.yaw, this.pitch);
    let best = LOCK,
      t = null;
    for (const q of this.foes()) {
      const x = q.x - this.x,
        y = q.y - this.y,
        z = q.z - this.z,
        l = Math.hypot(x, y, z),
        a = Math.acos(clamp((x * fx + y * fy + z * fz) / (l || 1), -1, 1));
      if (l < 460 && a < best) {
        best = a;
        t = q;
      }
    }
    this.lock = t;
  }
  camera(dt) {
    const E = this.E,
      C = E.camera,
      inside = this.mother.inside,
      f = ahead(this.yaw, this.pitch * 0.92),
      long = inside ? 12 : 20 + (this.burn ? 3 : 0),
      up = inside ? 2.9 : 5.4,
      want = A.set(this.x - f[0] * long, this.y - f[1] * long + up, this.z - f[2] * long);
    if (inside) {
      const x = want.x - HOME.x,
        y = want.y - HOME.y,
        z = want.z - HOME.z;
      if (z > END) {
        const [cx, cy] = bend(z),
          l = Math.hypot(x - cx, y - cy),
          m = TUNNEL - 1.2;
        if (l > m) {
          want.x = HOME.x + cx + ((x - cx) * m) / l;
          want.y = HOME.y + cy + ((y - cy) * m) / l;
        }
      } else {
        const d = B.set(x, y, z - CORE),
          l = d.length();
        if (l > CHAMBER - 2) {
          d.multiplyScalar((CHAMBER - 2) / l);
          want.set(HOME.x + d.x, HOME.y + d.y, HOME.z + CORE + d.z);
        }
      }
    } else if (this.y < 90) {
      let k = 1;
      for (; k > 0.35; k -= 0.13)
        if (
          !this.solidCam(this.x + (want.x - this.x) * k, this.y + (want.y - this.y) * k, this.z + (want.z - this.z) * k)
        )
          break;
      want.set(this.x + (want.x - this.x) * k, this.y + (want.y - this.y) * k, this.z + (want.z - this.z) * k);
    }
    // It swings after the ship, but moves along with it.
    want.sub(B.set(this.x, this.y, this.z));
    if (!this.cam) this.cam = want.clone();
    else this.cam.lerp(want, 1 - Math.exp(-9 * dt));
    C.position.copy(this.cam).add(B);
    const s = E.weapons.calm ? 0 : E.weapons.shake || 0;
    C.position.x += rnd(-s, s) * 0.6;
    C.position.y += rnd(-s, s) * 0.6;
    C.up.set(0, 1, 0);
    C.lookAt(this.x + f[0] * 60, this.y + f[1] * 60 + 2, this.z + f[2] * 60);
    if (!E.weapons.calm) C.rotateZ(this.roll * 0.16);
    const far = this.y > CLOUDS - 60 ? 4200 : 900;
    if (C.far !== far) {
      C.far = far;
      C.near = far > 1000 ? 0.5 : 0.2;
      C.updateProjectionMatrix();
    }
    C.updateMatrixWorld();
  }
  solidCam(x, y, z) {
    const E = this.E;
    if (y < E.groundAt(x, z, y + 2) + 0.6) return true;
    return E.layoutAt(x, z).bs.some(
      (b) => Math.abs(x - b.x) < b.w / 2 + 0.4 && Math.abs(z - b.z) < b.d / 2 + 0.4 && y < E.roofOf(b) + 0.5,
    );
  }
  // The air, once per picture: haze thickens with height so that the edge of the loaded city never shows, and thins out above the clouds.
  air(dt, sky) {
    if (!this.on) return;
    const E = this.E,
      F = E.scene.fog,
      u = this.cloud.material.uniforms,
      s = sky.uniforms,
      y = E.camera.position.y;
    F.density = y > CLOUDS ? 0.00042 : 0.004 + 0.0062 * clamp((y - 30) / 120, 0, 1);
    s.ground.value.copy(y > CLOUDS ? s.hor.value : F.color);
    u.t.value += dt;
    u.show.value = clamp((y - CLOUDS + 34) / 30, 0, 1);
    this.cloud.visible = u.show.value > 0 && !(this.mother.inside && this.z - HOME.z < 200);
    this.cloud.position.set(this.x, CLOUDS, this.z);
    u.at.value.set(this.x, this.z);
    u.sun.value.copy(s.sunDir.value);
    u.light.value.copy(s.sunCol.value);
    u.hor.value.copy(s.hor.value);
    u.zen.value.copy(s.zen.value);
    u.night.value = s.night.value;
    this.white = Math.max(0, (this.white || 0) - dt * 0.45);
    this.mist.style.opacity = Math.max(blur(y), this.white).toFixed(2);
  }
  // ---------- Cockpit display ----------
  draw() {
    const c = this.c,
      W = innerWidth,
      H = innerHeight,
      k = Math.min(devicePixelRatio || 1, 2);
    if (this.canvas.width !== Math.round(W * k) || this.canvas.height !== Math.round(H * k)) {
      this.canvas.width = Math.round(W * k);
      this.canvas.height = Math.round(H * k);
    }
    c.setTransform(k, 0, 0, k, 0, 0);
    c.clearRect(0, 0, W, H);
    if (!this.on) return;
    const E = this.E,
      C = E.camera,
      small = W < 700,
      font = (n, w = 700) => (c.font = w + ' ' + n + 'px Inter,system-ui,sans-serif');
    c.lineJoin = 'round';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    const at = (x, y, z) => {
        seen(A.set(x, y, z), C).applyMatrix4(C.matrixWorldInverse);
        const back = A.z > -0.5;
        if (back) A.z = -0.5;
        A.applyMatrix4(C.projectionMatrix);
        let a = A.x,
          b = A.y;
        const m = Math.max(Math.abs(a) / 0.9, Math.abs(b) / 0.8),
          off = back || m > 1;
        if (off) {
          a /= m || 1;
          b /= m || 1;
        }
        return { x: ((a + 1) / 2) * W, y: ((1 - b) / 2) * H, off };
      },
      text = (s, x, y, col = '#eaf6f4') => {
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(8,18,24,.75)';
        c.strokeText(s, x, y);
        c.fillStyle = col;
        c.fillText(s, x, y);
      };
    // Fighters, with the point to aim at.
    for (const f of this.fighters) {
      const q = at(f.x, f.y, f.z),
        l = Math.hypot(f.x - this.x, f.y - this.y, f.z - this.z);
      c.strokeStyle = '#ff6a4a';
      c.lineWidth = 2;
      if (q.off) {
        c.beginPath();
        c.arc(q.x, q.y, 5, 0, 7);
        c.fillStyle = '#ff6a4a';
        c.fill();
        continue;
      }
      const r = clamp(2400 / l, 9, 34);
      c.beginPath();
      for (const [a, b] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        c.moveTo(q.x + a * r, q.y + b * r * 0.5);
        c.lineTo(q.x + a * r, q.y + b * r);
        c.lineTo(q.x + a * r * 0.5, q.y + b * r);
      }
      c.stroke();
      if (l < 330) {
        const t = lead(this, f, { x: f.d.x * f.v, y: f.d.y * f.v, z: f.d.z * f.v }, SHOT),
          n = at(t.x, t.y, t.z);
        if (!n.off) {
          c.beginPath();
          c.arc(n.x, n.y, 6, 0, 7);
          c.strokeStyle = '#ffd38c';
          c.stroke();
          c.fillStyle = '#ffd38c';
          c.fillRect(n.x - 1, n.y - 1, 2, 2);
        }
      }
    }
    if (this.high)
      for (const m of this.mother.marks()) {
        const q = at(m.x, m.y, m.z),
          l = Math.hypot(m.x - this.x, m.y - this.y, m.z - this.z);
        c.save();
        c.translate(q.x, q.y);
        c.rotate(Math.PI / 4);
        c.strokeStyle = '#ffd38c';
        c.lineWidth = 2.5;
        c.strokeRect(-7, -7, 14, 14);
        c.restore();
        font(12);
        text(m.name + ' · ' + Math.round(l) + ' m', clamp(q.x, 80, W - 80), q.y + 21, '#ffe7bd');
      }
    // Crosshair: where the guns point, not the middle of the picture.
    const [fx, fy, fz] = ahead(this.yaw, this.pitch),
      s = at(this.x + fx * 190, this.y + fy * 190, this.z + fz * 190);
    c.strokeStyle = this.mark > 0 ? '#ff8a5a' : '#c9fff0';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(s.x, s.y, 13, 0, 7);
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      c.moveTo(s.x + a * 9, s.y + b * 9);
      c.lineTo(s.x + a * 20, s.y + b * 20);
    }
    c.stroke();
    if (this.lock) {
      const q = at(this.lock.x, this.lock.y, this.lock.z);
      if (!q.off) {
        const a = performance.now() / 400;
        c.strokeStyle = '#7dffb0';
        for (let i = 0; i < 4; i++) {
          c.beginPath();
          c.arc(q.x, q.y, 27, a + i * 1.571, a + i * 1.571 + 0.9);
          c.stroke();
        }
      }
    }
    // Hull, boost, missiles, speed and height.
    const w = small ? Math.min(250, W - 40) : 330,
      x = W / 2 - w / 2,
      y = H - 76,
      bar = (b, h, v, col, back = 'rgba(10,22,28,.72)') => {
        c.fillStyle = back;
        c.fillRect(x - 3, b - 3, w + 6, h + 6);
        c.fillStyle = col;
        c.fillRect(x, b, w * clamp(v, 0, 1), h);
      };
    bar(y, 11, this.hull / HULL, this.hull < 30 ? '#ff5a3c' : this.flashT > 0 ? '#ffb08a' : '#7fe3a0');
    bar(y + 18, 6, this.fuel, this.spent ? '#c9785a' : '#6cc7ff');
    font(12, 800);
    c.textAlign = 'left';
    text('HULL ' + Math.max(0, Math.round(this.hull)), x, y - 14);
    c.textAlign = 'right';
    text(
      Math.round(Math.hypot(this.vx, this.vy, this.vz) * 3.6) + ' km/h · ' + Math.round(this.y) + ' m',
      x + w,
      y - 14,
    );
    c.textAlign = 'center';
    for (let i = 0; i < MISSILES; i++) {
      c.fillStyle = i < this.stock ? '#ffd38c' : 'rgba(255,255,255,.22)';
      c.beginPath();
      c.arc(W / 2 + (i - 1.5) * 18, y + 36, 5, 0, 7);
      c.fill();
    }
    if (!small && !this.thumbs) {
      font(11, 700);
      text(
        this.high
          ? 'CLICK fire · R missile · SHIFT boost'
          : 'CLICK fire · R missile · SHIFT boost · Q tractor beam · E get out',
        W / 2,
        y + 56,
        '#cfe3e0',
      );
    }
    // What to do.
    const goal = this.high
      ? this.mother.goal()
      : this.held
        ? this.held.p
          ? 'Hold on until they are aboard'
          : 'Let go over something · it will not survive'
        : this.fighters.length
          ? 'Interceptors · ' + this.fighters.length
          : 'Something odd is above the clouds';
    font(small ? 15 : 18, 800);
    text(goal, W / 2, small ? 150 : W < 1000 ? 92 : 34, this.mother.stage === 'escape' ? '#ff9a6a' : '#ffe7bd');
    if (this.sayT > 0) {
      const a = Math.min(1, this.sayT * 2);
      c.globalAlpha = a;
      font(Math.min(74, W / 11, (Math.max(240, W - 470) / this.say.length) * 1.45), 900);
      text(this.say, W / 2, H * 0.3, this.say === 'GET OUT!' ? '#ff7a4a' : '#fff3dc');
      if (this.sub) {
        font(Math.min(28, W / 22), 700);
        text(this.sub, W / 2, H * 0.3 + Math.min(62, W / 12));
      }
      c.globalAlpha = 1;
    }
    if (this.flashT > 0 || this.hull < 25) {
      const a = Math.max(this.flashT * 1.1, this.hull < 25 ? 0.16 + 0.1 * Math.sin(performance.now() / 160) : 0),
        g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.65);
      g.addColorStop(0, 'rgba(255,60,20,0)');
      g.addColorStop(1, `rgba(255,60,20,${a.toFixed(2)})`);
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    }
  }
}
const RED = new THREE.Color(3, 0.55, 0.25),
  BLUE = new THREE.Color(0.5, 2, 2.8);
// What residents say once they are aboard. They are not told where they are going.
const POLITE = [
  'Finally! I have been on the list for eleven years.',
  'Is there a window seat? I would like to wave.',
  'I left my oven on. It is not my oven. I do not know whose oven it is.',
  'An abduction! How traditional.',
  'I must inform you that I have a dental appointment. I do not have teeth, but I have the appointment.',
  'Is this the bus? It is very vertical.',
];
