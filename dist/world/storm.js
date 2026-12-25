// Weather: when it rains, the rain itself, and thunderstorms.
// Every drop is moved by the graphics card. What keeps rain off is a picture from above, of how high everything near the player reaches, so no drop falls through a roof.
import * as THREE from '../vendor/three/three.module.min.js';
import { bendOwn } from '../story/fold.js';

// ---------- Rules (pure) ----------
// The weather belongs to the city, not to the player: it changes by itself, and announces itself. Clouds gather before it rains; fog comes and goes on its own.
// How long each kind lasts, in seconds, at least and at most, and what may follow, each with its chance.
export const WEATHER = {
  dry: { name: 'Clear', icon: '☀', news: 'Clear skies', span: [300, 620], next: { cloudy: 0.78, fog: 0.22 } },
  cloudy: {
    name: 'Cloudy',
    icon: '☁',
    news: 'Clouds are gathering',
    span: [45, 95],
    next: { shower: 0.45, storm: 0.35, dry: 0.2 },
  },
  shower: { name: 'Rain', icon: '☂', news: 'It starts to rain', span: [130, 280], next: { dry: 0.75, storm: 0.25 } },
  storm: { name: 'Storm', icon: '⚡', news: 'A storm breaks loose', span: [120, 240], next: { shower: 0.5, dry: 0.5 } },
  fog: {
    name: 'Fog',
    icon: '≋',
    news: 'Fog rolls in from the river',
    span: [110, 220],
    next: { dry: 0.75, cloudy: 0.25 },
  },
  // In winter: these take the place of rain and storm, see frozen().
  snow: {
    name: 'Snow',
    icon: '❄',
    news: 'It starts to snow',
    span: [200, 380],
    next: { cloudy: 0.35, dry: 0.35, blizzard: 0.3 },
  },
  blizzard: {
    name: 'Blizzard',
    icon: '❅',
    news: 'A blizzard sweeps into the city',
    span: [110, 200],
    next: { snow: 0.7, cloudy: 0.3 },
  },
};
export const frozen = (kind, cold) =>
  cold ? { shower: 'snow', storm: 'blizzard' }[kind] || kind : { snow: 'shower', blizzard: 'storm' }[kind] || kind;
// How thickly it snows.
export const snowing = (kind) => (kind === 'snow' ? 1 : kind === 'blizzard' ? 1.8 : 0);
export const wet = (kind) => kind === 'shower' || kind === 'storm';
// How far away residents, wardens and cameras still recognise somebody, compared with clear weather.
export const sight = (rain = 0, fury = 0, fog = 0, snow = 0) =>
  1 - Math.max(0.22 * rain, 0.38 * fury, 0.45 * fog, 0.24 * snow);
export class Forecast {
  cold = () => false; // whether rain falls as snow, asked at every change
  // saved: {kind, left} from the last visit, so that a storm does not end by reloading the page.
  constructor(random = Math.random, saved = null) {
    this.random = random;
    this.turn('dry');
    if (saved && WEATHER[saved.kind] && saved.left > 0) {
      this.kind = saved.kind;
      this.left = Math.min(saved.left, WEATHER[saved.kind].span[1]);
    }
  }
  turn(kind) {
    const [a, b] = WEATHER[kind].span;
    this.kind = kind;
    this.left = a + (b - a) * this.random();
  }
  // Returns the new weather when it changes, else null.
  step(dt) {
    this.left -= dt;
    if (this.left > 0) return null;
    let r = this.random(),
      to = 'dry';
    for (const [k, p] of Object.entries(WEATHER[this.kind].next)) {
      to = k;
      if ((r -= p) < 0) break;
    }
    to = frozen(to, this.cold());
    this.turn(to);
    return to;
  }
  pack() {
    return { kind: this.kind, left: Math.round(this.left) };
  }
}
// How bright the sky is, t seconds after a lightning strike: one flash and a weaker second one, never more.
export const flash = (t) =>
  t < 0 || t > 0.9 ? 0 : Math.exp(-t * 9) * 0.75 + (t > 0.22 ? Math.exp(-(t - 0.22) * 7) * 0.55 : 0);
// Sound needs its time.
export const thunderAfter = (metres) => metres / 343;
// A lightning's way down from (0, height) to about (0, 0): pieces [x0, y0, x1, y1, width]. Branches are thinner and end in the air.
export function bolt(random, height = 150, steps = 26) {
  const out = [];
  const grow = (x, y, lean, n, w) => {
    for (let i = 0; i < n; i++) {
      const nx = x + lean + (random() - 0.5) * height * 0.075,
        ny = y - height / steps;
      out.push([x, y, nx, ny, w * (1 - (0.4 * i) / n)]);
      x = nx;
      y = ny;
      if (w > 0.9 && i > 2 && i < n - 5 && random() < 0.26)
        grow(x, y, (random() < 0.5 ? -1 : 1) * (1.6 + random() * 2.6), 4 + Math.floor(random() * 6), w * 0.42);
    }
  };
  grow(0, height, (random() - 0.5) * 1.2, steps, 1);
  return out;
}
const PIECES = 140;
// The picture from above. Snow lies only where nothing is above it, so all surfaces read it too (snow.js).
export const HEIGHTS = new THREE.WebGLRenderTarget(288, 288, {
  type: THREE.HalfFloatType,
  minFilter: THREE.NearestFilter,
  magFilter: THREE.NearestFilter,
});

// ---------- Drawing ----------
const AREA = 72,
  SIZE = 288,
  TOP = 230,
  LAMPS = 8; // metres and points of the picture from above, and how many lamps light the rain
// Alpha of the picture says how much a place mirrors, so the rain must leave it alone.
export const keep = {
  transparent: true,
  depthWrite: false,
  blending: THREE.CustomBlending,
  blendEquation: THREE.AddEquation,
  blendSrc: THREE.SrcAlphaFactor,
  blendDst: THREE.OneMinusSrcAlphaFactor,
  blendSrcAlpha: THREE.ZeroFactor,
  blendDstAlpha: THREE.OneFactor,
};
export const COVER = `uniform sampler2D cover;uniform vec4 at;
float roof(vec2 p){vec2 q=(p-at.xy)/${AREA}.+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return at.w;return texture2D(cover,vec2(q.x,1.-q.y)).r;}
uniform vec4 lamps[${LAMPS}];uniform vec3 shine[${LAMPS}];
vec3 lit(vec3 p){vec3 c=vec3(0.);for(int i=0;i<${LAMPS};i++){float d=length(p-lamps[i].xyz)/max(.1,lamps[i].w);c+=shine[i]*max(0.,1.-d)*max(0.,1.-d);}return c;}`;
const NEAR = new THREE.Vector3(26, 18, 26),
  FARB = new THREE.Vector3(84, 34, 84),
  FALL = 13;
export class Storm {
  constructor(scene, renderer) {
    this.r = renderer;
    this.group = new THREE.Group();
    this.group.visible = false;
    scene.add(this.group);
    this.scene = scene;
    this.cloud = 0;
    this.drops = 0;
    this.fog = 0;
    this.heavy = 0;
    this.fury = 0;
    this.flash = 0;
    this.strike = 9;
    this.next = 6;
    this.late = [];
    this.t = 0;
    this.wind = new THREE.Vector3();
    this.drift = [new THREE.Vector3(), new THREE.Vector3()];
    this.rt = HEIGHTS;
    this.flakes = 0;
    this.gale = 0;
    this.cam = new THREE.OrthographicCamera(-AREA / 2, AREA / 2, AREA / 2, -AREA / 2, 1, TOP + 60);
    this.cam.up.set(0, 0, -1);
    this.seen = 0;
    this.from = new THREE.Vector3(1e9, 0, 0);
    this.height = new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      vertexShader:
        'varying float vH;void main(){vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\np=modelMatrix*p;vH=p.y;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'varying float vH;void main(){gl_FragColor=vec4(vH,0.,0.,1.);}',
    });
    this.shared = {
      cover: { value: this.rt.texture },
      at: { value: new THREE.Vector4() },
      eye: { value: new THREE.Vector3() },
      tone: { value: new THREE.Color() },
      lamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -99, 0, 1)) },
      shine: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0)) },
    };
    // ----- Streaks: a thick curtain near the camera and a wide, faint one behind it -----
    const quads = (n, make) => {
      const g = new THREE.InstancedBufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
      g.setIndex([0, 1, 2, 0, 2, 3]);
      const s = new Float32Array(n * 4);
      for (let i = 0; i < n * 4; i++) s[i] = Math.random();
      g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4));
      g.instanceCount = 0;
      const m = new THREE.Mesh(g, make);
      m.frustumCulled = false;
      m.renderOrder = 5;
      m.most = n;
      this.group.add(m);
      return m;
    };
    const streak = (box, long, wide, strength) => {
      const m = new THREE.ShaderMaterial({
        ...keep,
        side: THREE.DoubleSide,
        uniforms: {
          ...this.shared,
          shift: { value: new THREE.Vector3() },
          box: { value: box },
          fall: { value: new THREE.Vector3() },
          shape: { value: new THREE.Vector3(long, wide, strength) },
          flake: { value: 0 },
          clock: { value: 0 },
        },
        vertexShader:
          COVER +
          `
uniform vec3 eye,shift,box,fall,shape;uniform float flake,clock;attribute vec4 seed;varying vec2 v;varying vec3 vC;varying float vA;
void main(){v=position.xy;vec3 b=eye+(fract(seed.xyz+shift)-.5)*box,w=b-eye;float d=length(w),top=roof(b.xz);vec3 f=normalize(fall+vec3(seed.w-.5,0.,fract(seed.w*7.)-.5)*.6),side=normalize(cross(f,w)+1e-4);
// Never thinner than a pixel or two, only fainter: thinner lines would break into dashes.
float wide=max(shape.y,d*.0019);vec4 p=vec4(b-f*position.y*shape.x*(.6+.8*seed.w)+side*position.x*wide,1.);
vA=shape.z*min(1.,.25+.75*shape.y/wide)*smoothstep(1.2,4.,d)*smoothstep(box.x*.5,box.x*.32,length(w.xz))*step(top,b.y);vC=lit(b);
// Flakes: small and round, and never straight down.
if(flake>0.){vec3 up=normalize(cross(w,vec3(1.,0.,.01))+1e-4),s2=normalize(cross(up,w)+1e-4);float big=max(box.x>40.?.030:.013+.013*seed.w,d*.0016);b+=vec3(sin(clock*(.9+seed.w)+seed.x*40.),0.,cos(clock*(.7+seed.y)+seed.z*40.))*.22;
p=vec4(b+(s2*position.x+up*(position.y*2.-1.))*big,1.);vA=flake*smoothstep(.5,1.6,d)*smoothstep(box.x*.5,box.x*.32,length(w.xz))*step(top,b.y)*(box.x>40.?.75:.95);}
if(vA<.004)p.xyz=eye-vec3(0.,900.,0.);
gl_Position=projectionMatrix*modelViewMatrix*p;}`,
        fragmentShader:
          'uniform vec3 tone;uniform float flake;varying vec2 v;varying vec3 vC;varying float vA;void main(){float a=(1.-v.x*v.x)*smoothstep(0.,.15,v.y)*smoothstep(1.,.45,v.y);if(flake>0.){a=smoothstep(1.,.35,length(vec2(v.x,v.y*2.-1.)));gl_FragColor=vec4(tone*1.25+vC,min(1.,a*vA));return;}gl_FragColor=vec4(tone+vC,min(1.,a*vA*(1.+dot(vC,vec3(.5)))));}',
      });
      bendOwn(m);
      return m;
    };
    this.curtains = [quads(7000, streak(NEAR, 0.85, 0.005, 0.34)), quads(9000, streak(FARB, 2.3, 0.016, 0.17))];
    // ----- Splashes: little crowns where drops land -----
    const splash = new THREE.ShaderMaterial({
      ...keep,
      side: THREE.DoubleSide,
      uniforms: { ...this.shared, time: { value: 0 }, right: { value: new THREE.Vector3(1, 0, 0) } },
      vertexShader:
        COVER +
        `
uniform vec3 eye,right;uniform float time;attribute vec4 seed;varying vec2 v;varying vec3 vC;varying float vA,vT,vS;
void main(){v=position.xy;vS=seed.w;float n=time*2.6+seed.z*37.,k=floor(n);vT=fract(n);vec2 r=fract(seed.xy+k*vec2(.61803,.41421)),at_=eye.xz+(fract(r-eye.xz/30.)-.5)*30.;float h=roof(at_),d=length(vec3(at_.x,h,at_.y)-eye),s=.035+.055*seed.w*seed.w;
vec4 p=vec4(vec3(at_.x,h+.01,at_.y)+right*position.x*s+vec3(0.,position.y*s*1.3,0.),1.);vA=smoothstep(14.,4.,d)*step(h,eye.y+.3);vC=lit(p.xyz);if(vA<.01)p.xyz=eye-vec3(0.,900.,0.);
gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader: `uniform vec3 tone;varying vec2 v;varying vec3 vC;varying float vA,vT,vS;
// A flat burst that opens and sinks, soft at every edge, with a few drops thrown up.
void main(){float t=min(1.,vT*1.6),w=.25+.75*t,y=v.y/(.18+.9*t*(1.-t)*2.4),x=v.x/w,a=smoothstep(1.,.0,length(vec2(x,y)))*.8;
for(int i=0;i<3;i++){float k=float(i)-1.;a+=smoothstep(.16,.0,length(v-vec2(k*t*(.45+.3*vS)+(vS-.5)*.3,t*(1.-t)*(1.9+1.6*fract(vS*7.+k*.37)))))*.5;}
gl_FragColor=vec4(tone*1.15+vC,min(1.,a)*(1.-t)*vA*.55);}`,
    });
    bendOwn(splash);
    this.splash = quads(3600, splash);
    // ----- Lightning -----
    const bg = new THREE.BufferGeometry();
    bg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(PIECES * 18), 3));
    this.light = new THREE.MeshBasicMaterial({
      ...keep,
      color: new THREE.Color(5, 5.6, 7.5),
      fog: false,
      side: THREE.DoubleSide,
      opacity: 0,
    });
    this.bolt = new THREE.Mesh(bg, this.light);
    this.bolt.frustumCulled = false;
    this.bolt.visible = false;
    scene.add(this.bolt);
  }
  // Draws from above whatever keeps rain off: only the city's fixed things, not people, cars or grass.
  look(solid, x, z) {
    const thin = [];
    if (this.without)
      for (const g of solid)
        for (const o of g.children)
          if (o.visible && this.without.has(o.material)) {
            o.visible = false;
            thin.push(o);
          } // snow falls through bare trees
    const s = this.scene,
      r = this.r,
      was = [],
      keepIt = new Set(solid);
    for (const o of s.children) {
      was.push(o.visible);
      if (!keepIt.has(o) && !o.isLight) o.visible = false;
    } // hidden lights would make the engine look at every material again
    this.cam.position.set(x, TOP, z);
    this.cam.lookAt(x, 0, z);
    this.cam.updateMatrixWorld();
    const target = r.getRenderTarget(),
      shadows = r.shadowMap.needsUpdate,
      color = r.getClearColor(new THREE.Color()),
      alpha = r.getClearAlpha(),
      auto = r.autoClear,
      fog = s.fog,
      env = s.environment;
    r.shadowMap.needsUpdate = false;
    s.overrideMaterial = this.height;
    s.fog = null;
    s.environment = null;
    r.autoClear = true;
    r.setClearColor(0, 1);
    r.setRenderTarget(this.rt);
    r.render(s, this.cam);
    r.setRenderTarget(target);
    r.setClearColor(color, alpha);
    r.autoClear = auto;
    s.fog = fog;
    s.environment = env;
    s.overrideMaterial = null;
    r.shadowMap.needsUpdate = shadows;
    s.children.forEach((o, i) => {
      o.visible = was[i];
    });
    for (const o of thin) o.visible = true;
    this.shared.at.value.set(x, z, 0, 0);
    this.from.set(x, 0, z);
    this.seen = 0;
  }
  // Straight to how the sky looks in this weather, without the seconds in between.
  settle(kind) {
    this.step(1e3, { kind, calm: true, thunder() {} });
    this.strike = 9;
    this.late = [];
  }
  // kind: the weather. The sky needs some seconds to follow. calm: no flashes, for players who asked for less motion. thunder(distance) is called when it is heard.
  step(dt, { kind, calm, thunder }) {
    const raining = wet(kind),
      snow = snowing(kind),
      closed = raining ? 1 : snow > 1 ? 0.95 : snow ? 0.8 : kind === 'cloudy' ? 0.7 : kind === 'fog' ? 0.25 : 0;
    const go = (v, to, s) => (v < to ? Math.min(to, v + dt / s) : Math.max(to, v - dt / s));
    this.cloud = go(this.cloud, closed, closed > this.cloud ? (raining ? 7 : 22) : 16);
    this.drops = go(this.drops, raining ? 1 : 0, 5);
    this.fog = go(this.fog, kind === 'fog' ? 1 : 0, 24);
    this.fury = go(this.fury, kind === 'storm' ? 1 : 0, 9);
    this.flakes = go(this.flakes, snow ? 1 : 0, snow ? 14 : 8);
    this.gale = go(this.gale, snow > 1 ? 1 : 0, 12);
    this.t += dt;
    // Drops need the clouds first, and stop before they are gone.
    this.power = Math.max(0, this.cloud * 1.7 - 0.7) * this.drops;
    this.white = Math.max(0, this.cloud * 1.6 - 0.28) * this.flakes;
    this.strike += dt;
    for (const l of this.late) l.t -= dt;
    while (this.late.length && this.late[0].t <= 0) thunder(this.late.shift().far);
    if (this.fury > 0.8 && (this.next -= dt) <= 0) {
      this.next = 7 + Math.random() * 17;
      this.hit(200 + Math.random() * 900, calm);
    }
    this.flash = calm ? 0 : flash(this.strike) * this.near;
  }
  near = 0;
  white = 0;
  hit(far, calm = false) {
    this.strike = 0;
    this.near = Math.max(0.25, 1 - far / 1400);
    this.late.push({ t: thunderAfter(far), far });
    this.late.sort((a, b) => a.t - b.t);
    this.fresh = !calm && far < 800;
  }
  // eye: the camera; solid: what rain cannot pass; shining: lights from choose(); tone: the colour of the air; dry: under cover everywhere (tunnels); share: 0 to 1, how many drops this machine draws.
  draw(dt, { camera, solid, shining, tone, dry, share, flat }) {
    const eye = camera.position,
      snow = this.white > this.power,
      on = Math.max(this.power, this.white) > 0.01 && !dry;
    this.group.visible = on;
    if (this.fresh) {
      this.fresh = false;
      this.shape(camera);
    }
    this.bolt.visible = this.strike < 0.5 && !dry && this.light.userData.on;
    this.light.opacity = Math.min(1, flash(this.strike) * 2);
    this.shared.eye.value.copy(eye);
    this.shared.tone.value
      .copy(tone)
      .multiplyScalar(1.45)
      .addScalar(0.015 + this.flash * 0.9);
    // The nearest lamps light the drops around them, and the steam (see air.js).
    for (let i = 0; i < LAMPS; i++) {
      const o = shining[i],
        L = this.shared.lamps.value[i],
        C = this.shared.shine.value[i];
      if (!o) {
        L.set(0, -999, 0, 1);
        C.setScalar(0);
        continue;
      }
      const l = o.l;
      L.set(l.x, l.y, l.z, Math.min(l.r, 9));
      C.set(l.color).multiplyScalar(Math.min(1.4, l.power * 0.16) * o.k);
    }
    // Where snow lies, the picture from above is needed all the time.
    if (!on && !this.lying) return;
    this.seen += dt;
    if (!flat) this.shared.at.value.set(1e6, 0, 0, -1e3);
    else if (
      Math.hypot(eye.x - this.from.x, eye.z - this.from.z) > (on ? 5 : 7) ||
      this.seen > (on ? 4 : 9) ||
      this.shared.at.value.x > 1e5
    )
      this.look(solid, eye.x, eye.z);
    if (!on) return;
    const gust = 0.6 + 0.4 * Math.sin(this.t * 0.31) * Math.sin(this.t * 0.83 + 1);
    if (snow) this.wind.set(0.35 + this.gale * 7.5 * gust, -1.25 - this.gale * 1.6, 0.2 + this.gale * 2.6 * gust);
    else this.wind.set(1.3 + this.fury * 3.4 * gust, -FALL, 0.5 + this.fury * 1.3 * gust);
    this.curtains.forEach((m, i) => {
      const u = m.material.uniforms,
        b = u.box.value,
        d = this.drift[i];
      d.addScaledVector(this.wind, dt);
      d.set(d.x % b.x, d.y % b.y, d.z % b.z);
      const f = (v) => v - Math.floor(v);
      u.shift.value.set(f((d.x - eye.x) / b.x), f((d.y - eye.y) / b.y), f((d.z - eye.z) / b.z));
      u.fall.value.copy(this.wind);
      u.flake.value = snow ? Math.min(1, this.white * 1.4) : 0;
      u.clock.value = this.t % 600;
      m.geometry.instanceCount = Math.round(
        m.most * share * (snow ? this.white * (0.55 + 0.45 * this.gale) : this.power * (0.55 + 0.45 * this.fury)),
      );
    });
    this.splash.geometry.instanceCount =
      flat && !snow ? Math.round(this.splash.most * share * this.power * (0.55 + 0.45 * this.fury)) : 0;
    const s = this.splash.material.uniforms;
    s.time.value = this.t % 600;
    s.right.value.setFromMatrixColumn(camera.matrixWorld, 0);
  }
  // A new way down, somewhere in front of the camera and behind the houses.
  shape(camera) {
    const a =
        Math.atan2(-camera.matrixWorld.elements[8], -camera.matrixWorld.elements[10]) + (Math.random() - 0.5) * 1.0,
      D = 300,
      x = camera.position.x + Math.sin(a) * D,
      z = camera.position.z + Math.cos(a) * D,
      rx = Math.cos(a),
      rz = -Math.sin(a),
      p = this.bolt.geometry.attributes.position,
      L = bolt(Math.random, 190).slice(0, PIECES);
    let i = 0;
    for (const [x0, y0, x1, y1, w] of L) {
      const h = w * 0.75,
        q = [
          [x0 - h, y0],
          [x0 + h, y0],
          [x1 + h, y1],
          [x0 - h, y0],
          [x1 + h, y1],
          [x1 - h, y1],
        ];
      for (const [u, y] of q) p.setXYZ(i++, x + rx * u, y, z + rz * u);
    }
    this.bolt.geometry.setDrawRange(0, i);
    p.needsUpdate = true;
    this.light.userData.on = true;
  }
}
