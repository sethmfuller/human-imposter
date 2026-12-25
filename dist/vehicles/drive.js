// Driving: how the player's car holds the road, and everything that shows it (camera, lean, wheels, tire marks, smoke, engine).
// drive(), gears(), slide() and HANDLING are pure. Speeds are in m/s, in the car's own directions: `speed` forward, `side` to its right.
import * as THREE from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';

// top: m/s. pull: m/s² from standstill. grip: how hard it can be pushed sideways, m/s². wide: the tightest curve, metres.
const PLAIN = { top: 31, pull: 11, grip: 19, wide: 3.8 };
export const HANDLING = {
  sedan: PLAIN,
  hatch: { top: 30, pull: 11.5, grip: 20.5, wide: 3.5 },
  suv: { top: 30, pull: 10, grip: 17, wide: 4.2 },
  pickup: { top: 30, pull: 10.5, grip: 16.5, wide: 4.4 },
  van: { top: 27, pull: 8, grip: 15, wide: 4.6 },
  taxi: PLAIN,
  police: { top: 35, pull: 14, grip: 21, wide: 3.7 },
  truck: { top: 24, pull: 6, grip: 13, wide: 6 },
  bus: { top: 22, pull: 5, grip: 12.5, wide: 7 },
  tram: { top: 22, pull: 5, grip: 12.5, wide: 7 },
  fire: { top: 27, pull: 7.5, grip: 13.5, wide: 6.2 },
  ambulance: { top: 31, pull: 10, grip: 16, wide: 4.6 },
  tow: { top: 24, pull: 6.5, grip: 13.5, wide: 6.2 },
  tank: { top: 15, pull: 7, grip: 14, wide: 3.2 },
};
const BRAKE = 21,
  REVERSE = 10,
  SPIN = 2.2,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  ease = (rate, dt) => 1 - Math.exp(-rate * dt);
// Turning the car does not turn its movement: what was forward becomes partly sideways, until the tires catch it.
export const slide = (speed, side, turn) => [
  speed * Math.cos(turn) - side * Math.sin(turn),
  speed * Math.sin(turn) + side * Math.cos(turn),
];
export const across = (c, yaw = c.yaw) => [
  -Math.sin(yaw) * (c.speed || 0) + Math.cos(yaw) * (c.side || 0),
  -Math.cos(yaw) * (c.speed || 0) - Math.sin(yaw) * (c.side || 0),
];
// One step. c: {speed, side, steer, spin, yaw}. throttle and steer: -1 to 1 (right is positive). wet: 0 to 1. limit: part of the top speed left, with flat tires.
// Returns the new values, and slip: how fast the tires scrape over the road, in m/s.
export function drive(c, h, { throttle = 0, steer = 0, hand = false, wet = 0, limit = 1 }, dt) {
  let v = c.speed,
    side = c.side || 0;
  const top = h.top * limit,
    hold = 1 - 0.32 * wet;
  let wheel = c.steer || 0;
  {
    const rate = steer * wheel <= 0 ? 8 : 4.5,
      d = steer - wheel;
    wheel += clamp(d, -rate * dt, rate * dt);
  }
  const before = v;
  if (throttle > 0)
    v =
      v < 0
        ? Math.min(0, v + BRAKE * hold * throttle * dt)
        : v < top
          ? Math.min(top, v + h.pull * (1 - 0.82 * (v / top) ** 2) * throttle * (hand ? 0.45 : 1) * dt)
          : Math.max(top, v - 4 * dt);
  else if (throttle < 0)
    v =
      v > 0
        ? Math.max(0, v + BRAKE * (h.brake || 1) * hold * throttle * dt)
        : Math.max(-REVERSE, v + h.pull * 0.7 * throttle * dt);
  else {
    const drag = (0.7 + Math.abs(v) * 0.22) * dt;
    v = v > 0 ? Math.max(0, v - drag) : Math.min(0, v + drag);
  }
  if (hand && throttle <= 0) {
    const d = 11 * hold * dt;
    v = v > 0 ? Math.max(0, v - d) : Math.min(0, v + d);
  }
  // The wheels can only turn a car that rolls. When it is fast, grip sets the curve; the handbrake lets the rear step out.
  const roll = Math.hypot(v, side) * Math.sign(v || 1),
    pace = Math.abs(roll),
    most = Math.min(pace / h.wide, SPIN, (0.98 * h.grip * (1 - 0.2 * wet) * (hand ? 1.75 : 1)) / Math.max(1, pace));
  let spin = c.spin || 0;
  spin += (-wheel * most * Math.sign(roll) - spin) * ease(hand ? 6 : 10, dt);
  const turn = spin * dt,
    total = Math.hypot(v, side);
  [v, side] = slide(v, side, turn);
  // Then the tires bring it back in line. With the engine pulling, part of the slide becomes speed again.
  const catches = Math.min(Math.abs(side), h.grip * hold * (hand ? 0.38 : 1) * dt),
    slip = Math.max(0, Math.abs(side) - catches);
  side -= Math.sign(side) * catches;
  if (throttle > 0 && v > 2 && !hand)
    v = Math.min(Math.max(v, Math.sqrt(Math.max(0, total * total - side * side))), v + catches * 0.45);
  return {
    speed: v,
    side,
    steer: wheel,
    spin,
    yaw: c.yaw + turn,
    slip: Math.max(slip, hand && Math.abs(v) > 2 ? Math.min(5, Math.abs(v) * 0.5) : 0),
    push: (v - before) / Math.max(dt, 1e-4),
  };
}
// The gear and how fast the engine runs, 0 to 1. It changes down a little later than up, so it does not hunt between two.
const RATIOS = [0, 0.2, 0.38, 0.58, 0.79, 1.02];
export function gears(speed, top, was = 1) {
  const k = Math.abs(speed) / top;
  let g = clamp(was, 1, 5);
  if (speed < 0) return { gear: 1, rpm: clamp(0.18 + k * 2.2, 0, 1) };
  while (g < 5 && k > RATIOS[g]) g++;
  while (g > 1 && k < RATIOS[g - 1] - 0.035) g--;
  return {
    gear: g,
    rpm: clamp(0.18 + (0.8 * (k - RATIOS[g - 1] * 0.55)) / (RATIOS[g] - RATIOS[g - 1] * 0.55), 0.16, 1),
  };
}
// Along a wall: axis is the direction ('x' or 'z') that is blocked. Returns speed, side and yaw with that part taken away and the nose turning along it.
export function scrape(c, axis, dt) {
  const [x, z] = across(c),
    vx = axis === 'x' ? 0 : x,
    vz = axis === 'z' ? 0 : z,
    back = c.speed < 0 ? -1 : 1;
  let yaw = c.yaw;
  if (Math.hypot(vx, vz) > 0.3) {
    const d = Math.atan2(-vx * back, -vz * back) - yaw;
    yaw += Math.atan2(Math.sin(d), Math.cos(d)) * ease(7, dt);
  }
  const k = Math.pow(0.55, dt);
  return {
    speed: (-Math.sin(yaw) * vx - Math.cos(yaw) * vz) * k,
    side: (Math.cos(yaw) * vx - Math.sin(yaw) * vz) * k,
    yaw,
    spin: 0,
  };
}

const MARKS = 360,
  Y = new THREE.Vector3(0, 1, 0),
  Q = new THREE.Quaternion(),
  P = new THREE.Vector3(),
  S = new THREE.Vector3(),
  M4 = new THREE.Matrix4();
// Turns the wheels inside the trim of the player's car, and lights its brake lamps. They are part of one mesh, so the shader moves them.
export function rig(type, trim, light) {
  const s = VEHICLES[type],
    tw = s.truck || s.bus || s.fire || s.tow ? 0.32 : 0.23,
    u = {
      uWheel: {
        value: s.tank
          ? new THREE.Vector4(99, 99, 0.1, 99)
          : new THREE.Vector4(s.wb[0], s.wb[1], s.wr, s.W / 2 - tw / 2),
      },
      uRoll: { value: 0 },
      uSteer: { value: 0 },
      uBrake: { value: 0 },
    };
  trim.onBeforeCompile = (p) => {
    Object.assign(p.uniforms, u);
    p.vertexShader =
      'uniform vec4 uWheel;uniform float uRoll,uSteer;\n' +
      p.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `#include <beginnormal_vertex>
 float front=step(position.z,(uWheel.x+uWheel.y)*.5);vec3 hub=vec3(sign(position.x)*uWheel.w,uWheel.z,mix(uWheel.y,uWheel.x,front));
 bool wheel=abs(position.x)>uWheel.w-.22&&distance(position.yz,hub.yz)<uWheel.z*1.03;float ra=wheel?uRoll:0.,sa=wheel?uSteer*front:0.;
 mat3 turnW=mat3(cos(sa),0.,-sin(sa),0.,1.,0.,sin(sa),0.,cos(sa))*mat3(1.,0.,0.,0.,cos(ra),sin(ra),0.,-sin(ra),cos(ra));if(wheel)objectNormal=turnW*objectNormal;`,
        )
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nif(wheel)transformed=hub+turnW*(position-hub);');
  };
  trim.customProgramCacheKey = () => 'rig';
  const was = light.onBeforeCompile;
  light.onBeforeCompile = (p, r) => {
    was?.(p, r);
    p.uniforms.uBrake = u.uBrake;
    p.fragmentShader =
      'uniform float uBrake;\n' +
      p.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        'totalEmissiveRadiance*=1.+uBrake*step(vColor.g*2.,vColor.r);\n#include <lights_physical_fragment>',
      );
  };
  light.customProgramCacheKey = () => 'brakes';
  return u;
}
export class Driving {
  constructor(E) {
    this.E = E;
    this.heading = 0;
    this.turned = 0;
    this.tilt = 0;
    this.idle = 9;
    this.dist = 7;
    this.fresh = true;
    this.smoke = 0;
    this.at = 0;
    this.rush = 0;
    const g = E.geo.plane,
      m = (this.marks = new THREE.InstancedMesh(
        g,
        new THREE.MeshBasicMaterial({
          color: 0x08090a,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -2,
          polygonOffsetUnits: -2,
        }),
        MARKS,
      ));
    m.instanceMatrix.array.fill(0);
    m.frustumCulled = false;
    m.renderOrder = 1;
    m.count = 0;
    E.scene.add(m);
    this.last = [null, null];
  }
  // The view swings back behind the car once the player stops looking around.
  look(dx, dy, s) {
    this.turned = clamp(this.turned - dx * s, -3.1, 3.1);
    this.tilt = clamp(this.tilt - dy * s, -0.35, 0.75);
    this.idle = 0;
  }
  enter(v) {
    Object.assign(v, { side: 0, steer: 0, spin: 0, gear: 1, slip: 0, roll: 0, squat: 0 });
    this.turned = this.tilt = 0;
    this.idle = 9;
    this.heading = v.yaw;
    this.fresh = true;
    this.last = [null, null];
  }
  // After the car has moved: lean, wheels, marks and smoke.
  update(v, dt, push, hand, calm) {
    const E = this.E,
      k = ease(8, dt),
      a = v.speed * v.spin,
      r = v.model.userData.rig;
    v.roll += (clamp(-a * 0.0022, -0.05, 0.05) * (calm ? 0 : 1) - v.roll) * k;
    v.squat += (clamp(push * 0.0016, -0.035, 0.022) * (calm ? 0 : 1) - v.squat) * k;
    r.uRoll.value = (r.uRoll.value - ((hand ? 0 : v.speed) * dt) / VEHICLES[v.type].wr) % (Math.PI * 2);
    r.uSteer.value = -v.steer * 0.42;
    const braking = hand || (push < -7 && v.speed > 0.5) || v.speed < -0.2;
    r.uBrake.value += ((braking ? 2.6 : 0) - r.uBrake.value) * ease(18, dt);
    const model = v.model.children[3].material;
    model.emissiveIntensity = E.mats.vlight.emissiveIntensity;
    if (v.slip > 2.2 && Math.abs(v.pitch) < 0.06 && !v.wreck) this.scrub(v, dt);
    else this.last = [null, null];
  }
  // Both rear tires draw a strip on the ground, piece by piece. The oldest pieces are used again.
  scrub(v, dt) {
    const s = VEHICLES[v.type],
      co = Math.cos(v.yaw),
      si = Math.sin(v.yaw);
    let moved = false;
    [-1, 1].forEach((k, i) => {
      const u = k * (s.W / 2 - 0.15),
        w = s.wb[1],
        x = v.x + co * u + si * w,
        z = v.z - si * u + co * w,
        l = this.last[i];
      if (!l) {
        this.last[i] = [x, z];
        return;
      }
      const d = Math.hypot(x - l[0], z - l[1]);
      if (d < 0.3) return;
      if (d < 4) {
        Q.setFromAxisAngle(Y, Math.atan2(x - l[0], z - l[1]));
        M4.compose(P.set((x + l[0]) / 2, v.y + 0.026, (z + l[1]) / 2), Q, S.set(0.19, 1, d + 0.04));
        this.marks.setMatrixAt(this.at, M4);
        this.at = (this.at + 1) % MARKS;
        this.marks.count = Math.max(this.marks.count, this.at || MARKS);
        moved = true;
      }
      this.last[i] = [x, z];
    });
    if (moved) this.marks.instanceMatrix.needsUpdate = true;
    if ((this.smoke -= dt) < 0 && v.slip > 3.5) {
      this.smoke = 0.09;
      this.E.puff(v.x + si * s.wb[1], v.y + 0.25, v.z + co * s.wb[1], 0.55 + Math.min(0.7, v.slip * 0.06), 1);
    }
  }
  clear() {
    this.marks.count = this.at = 0;
    this.last = [null, null];
  }
  // Behind the car, turning towards where it is going, a little farther away and wider when it is fast.
  camera(v, dt, calm) {
    const E = this.E,
      cam = E.camera,
      s = VEHICLES[v.type],
      pace = Math.hypot(v.speed, v.side || 0),
      lead = pace > 4 && v.speed > 0 ? Math.atan2(-(v.side || 0), v.speed) * 0.55 : 0,
      turn = v.yaw + lead - this.heading;
    this.heading += Math.atan2(Math.sin(turn), Math.cos(turn)) * (this.fresh ? 1 : ease(v.wreck ? 2.2 : 5.5, dt));
    if ((this.idle += dt) > 1.3 && pace > 2) {
      const k = ease(2.6, dt);
      this.turned -= this.turned * k;
      this.tilt -= this.tilt * k;
    }
    const a = this.heading + this.turned,
      want = s.L * 0.5 + 4.6 + (calm ? 0 : Math.min(1.5, pace * 0.045)),
      roofed = E.covered(v),
      high = (s.H + 2.1 + this.tilt * -4) * (roofed ? 0.72 : 1),
      out = (d) => {
        const x = v.x + Math.sin(a) * d,
          z = v.z + Math.cos(a) * d;
        return [x, Math.max(v.y + high, E.groundAt(x, z, v.y + 1) + 0.6), z];
      };
    // Never inside a building.
    let d = want;
    while (d > 2.2) {
      const [x, y, z] = out(d),
        b = E.chunkAt(x, z)?.buildings.find(
          (b) => Math.abs(b.x - x) < b.w / 2 + 0.35 && Math.abs(b.z - z) < b.d / 2 + 0.35,
        );
      if (!b || y > b.roof + 0.5 || y < -1) break;
      d -= 0.3;
    }
    this.dist += (d - this.dist) * (this.fresh ? 1 : ease(d < this.dist ? 16 : 3, dt));
    const [x, y, z] = out(this.dist);
    this.height = this.fresh ? y : this.height + (y - this.height) * ease(9, dt);
    cam.position.set(x, this.height, z);
    this.fresh = false;
    cam.lookAt(v.x - Math.sin(a) * 3.2, v.y + s.H * 0.5 + 0.45 + Math.sin(v.pitch || 0) * 3.2, v.z - Math.cos(a) * 3.2);
    cam.updateMatrixWorld();
    this.rush += ((calm ? 0 : clamp((pace - 13) / 18, 0, 1)) - this.rush) * ease(4, dt);
  }
}
