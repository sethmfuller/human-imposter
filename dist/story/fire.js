// Buildings on fire: flames behind the windows, a column of smoke over the roofs, the brigade with its engine and hoses, and a hydrant hose for the player.
// Pure: burn(), Blaze, lob(), risky(). Fire connects them to the running game through E. A fire breaks window panes and empties shops; it never takes a building apart.
import * as THREE from '../vendor/three/three.module.min.js';
import { bendOwn } from './fold.js';
import { keep } from '../world/storm.js';
import { light } from '../render/nightlights.js';
import { isFree } from '../people/nav.js';
import { JOBS } from '../people/census.js';
import { packHandGeometry } from '../vehicles/models.js';

// ---------- Rules (pure) ----------
export const FUEL = 210,
  JET = 0.034,
  HAND = 0.05,
  REACH = 21,
  TETHER = 34,
  SCORCH = 1.5; // seconds a building feeds a fire at full heat; how much a brigade hose and the player's cool it per second; metres water flies; metres of hose; metres from flames that hurt
const RISK = {
  bakery: 3,
  restaurant: 3,
  cafe: 2,
  factory: 3,
  garage: 2,
  laundromat: 2,
  house: 1,
  apartments: 1,
  clothes: 1,
  warehouse: 1,
};
export const risky = (use) => RISK[use] || 0;
// The heat (0 to 1) after dt seconds. water: hoses on it, as cooling per second. Rain helps a little; a fire that is nearly out does not come back by itself.
export function burn(heat, dt, { water = 0, rain = 0, fuel = 1 } = {}) {
  const grow = fuel > 0 ? 0.0035 + 0.022 * heat * (1.15 - heat) : -0.03;
  return Math.max(0, Math.min(1, heat + dt * (grow - water - rain * 0.006)));
}
export class Blaze {
  constructor(heat = 0.12) {
    this.heat = heat;
    this.fuel = FUEL;
    this.t = 0;
    this.peak = heat;
  }
  // Returns 'out' when it is over.
  step(dt, water = 0, rain = 0) {
    this.t += dt;
    this.fuel -= dt * this.heat;
    this.heat = burn(this.heat, dt, { water, rain, fuel: this.fuel });
    this.peak = Math.max(this.peak, this.heat);
    return this.heat <= 0.015 ? 'out' : null;
  }
}
// The speed with which water leaves a nozzle to come down at a place: [vx, vy, vz, seconds].
export const GRAVITY = 9.8;
export function lob(a, b, speed = 17) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    z = b[2] - a[2],
    T = Math.max(0.25, Math.hypot(x, y, z) / speed);
  return [x / T, y / T + (GRAVITY * T) / 2, z / T, T];
}

// ---------- Drawing ----------
const SEATS = 18,
  EACH = 9,
  TONGUES = 8,
  WISPS = 9,
  COLS = 2,
  PUFFS = 34,
  SPARKS = 6,
  JETS = 4,
  DROPS = 70,
  STAINS = 40;
const NOISE = `float fh(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*97.);}
float fn(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(fh(i),fh(i+vec2(1,0)),f.x),mix(fh(i+vec2(0,1)),fh(i+1.),f.x),f.y);}
float fb(vec2 p){return fn(p)*.55+fn(p*2.1+7.)*.3+fn(p*4.3+3.)*.15;}`;
const quads = (n, fill) => {
  const g = new THREE.InstancedBufferGeometry(),
    s = new Float32Array(n * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  for (let i = 0; i < n; i++) s.set(fill(i), i * 4);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(s, 4));
  g.instanceCount = n;
  return g;
};
class Drawn {
  constructor(E, shared) {
    this.group = new THREE.Group();
    this.group.visible = false;
    E.scene.add(this.group);
    const V = (n, w = 0) => Array.from({ length: n }, () => new THREE.Vector4(0, -99, 0, w));
    this.seat = V(SEATS);
    this.face = V(SEATS);
    this.col = V(COLS);
    this.from = V(JETS);
    this.vel = V(JETS, 1);
    this.time = { value: 0 };
    this.wind = { value: 0.4 };
    const u = {
        eye: shared.eye,
        tone: shared.tone,
        time: this.time,
        wind: this.wind,
        seat: { value: this.seat },
        face: { value: this.face },
        col: { value: this.col },
        from: { value: this.from },
        vel: { value: this.vel },
      },
      R = Math.random,
      add = (g, m, order) => {
        bendOwn(m);
        const q = new THREE.Mesh(g, m);
        q.frustumCulled = false;
        q.renderOrder = order;
        this.group.add(q);
        return q;
      };
    // Flames: one glowing sheet in every burning window, tongues that lick out of it, and sparks. They sway and climb; the light never jumps.
    const per = 1 + TONGUES + SPARKS;
    add(
      quads(SEATS * per, (i) => {
        const k = i % per;
        return [Math.floor(i / per), k === 0 ? 0 : k <= TONGUES ? 1 : 2, R(), R()];
      }),
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.CustomBlending,
        blendEquation: THREE.AddEquation,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.ZeroFactor,
        blendDstAlpha: THREE.OneFactor,
        uniforms: u,
        vertexShader: `
uniform vec3 eye;uniform vec4 seat[${SEATS}],face[${SEATS}];uniform float time,wind;attribute vec4 seed;varying vec2 v;varying vec4 w;
void main(){int i=int(seed.x+.5);vec4 o=seat[i],f=face[i];float pw=clamp(o.w,0.,1.);vec3 n=vec3(f.x,0.,f.y),t=dot(n,n)>.1?vec3(f.y,0.,-f.x):vec3(1.,0.,0.),c;v=position.xy;w=vec4(seed.y,seed.z*37.+seed.x*3.1,pw,0.);
 if(seed.y<.5){c=o.xyz+t*position.x*f.z*.5+vec3(0.,position.y*f.w*.5,0.)+n*.07;w.w=f.z/max(f.w,.1);if(dot(n,n)<.1)c=eye-vec3(0.,900.,0.);}
 else if(seed.y<1.5){float H=(f.w*.75+1.5*seed.w)*(.35+.75*pw),W=(.55+.55*seed.z)*(.6+.4*pw)*min(1.,f.z*.7),y=position.y*.5+.5;vec3 b=o.xyz+t*(seed.z-.5)*f.z*.8+vec3(0.,(-.46+.42*seed.w)*f.w,0.)+n*(.10+.30*seed.w),d=b-eye;vec3 r=normalize(vec3(-d.z,0.,d.x)+1e-4);
  c=b+r*position.x*W+vec3(0.,y*H,0.)+n*y*y*.55+vec3(.35,0.,.16)*wind*y*y*H*.35;w.w=H/W;}
 else{float k=fract(time*(.16+.1*seed.w)+seed.z),a=seed.z*40.;vec3 b=o.xyz+t*(seed.z-.5)*f.z+n*(.3+k*1.2)+vec3(sin(a+time*1.3)*k+wind*k*k*3.,k*(5.+5.*seed.w),cos(a+time*.9)*k*.9),d=b-eye,r=normalize(vec3(-d.z,0.,d.x)+1e-4);float s=.028*(1.-k)*(.7+seed.w);c=b+r*position.x*s+vec3(0.,position.y*s*1.4,0.);w.w=1.-k;}
 if(pw<.02)c=eye-vec3(0.,900.,0.);vec4 p=vec4(c,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
        fragmentShader: `uniform float time;varying vec2 v;varying vec4 w;${NOISE}
void main(){
 if(w.x>1.5){float a=smoothstep(1.,.2,length(v))*w.z*w.w;gl_FragColor=vec4(vec3(3.2,1.25,.28)*a,a);return;}
 if(w.x<.5){vec2 q=vec2(v.x*w.w,v.y)*1.5;float n=fb(vec2(q.x+w.y,q.y*.8-time*.75)),up=.5-.5*v.y,a=w.z*smoothstep(1.,.86,abs(v.x))*smoothstep(1.,.86,abs(v.y))*(.45+.55*up);vec3 c=mix(vec3(.22,.018,.002),vec3(1.35,.33,.03),smoothstep(.30,.78,n+.22*up));gl_FragColor=vec4(c*a,a*.94);return;}
 float y=v.y*.5+.5,n=fb(vec2(v.x*1.2+w.y,y*w.w*.62-time*1.05)),n2=fn(vec2(w.y*3.,y*1.6-time*.8))-.5,x=v.x+n2*.8*y;
 float a=(1.-abs(x)*(1.05+1.0*y))*1.1+(n-.5)*1.7*(.35+y)-y*.95+.05,m=smoothstep(.0,.30,a)*smoothstep(0.,.10,y)*smoothstep(1.,.75,abs(v.x))*w.z,core=smoothstep(.12,.75,a);
 vec3 c=mix(vec3(.62,.045,.004),mix(vec3(1.25,.27,.018),vec3(1.9,.82,.14),smoothstep(.62,1.,core)),smoothstep(.0,.8,core));gl_FragColor=vec4(c*m,m*(.72+.25*core));}`,
      }),
      5,
    );
    // Smoke: wisps from every window, and a column above the roof that can be seen from the other end of the city.
    add(
      quads(SEATS * WISPS + COLS * PUFFS, (i) =>
        i < SEATS * WISPS
          ? [Math.floor(i / WISPS), (i % WISPS) / WISPS, R(), R()]
          : [SEATS + Math.floor((i - SEATS * WISPS) / PUFFS), ((i - SEATS * WISPS) % PUFFS) / PUFFS, R(), R()],
      ),
      new THREE.ShaderMaterial({
        ...keep,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `
uniform vec3 eye;uniform vec4 seat[${SEATS}],face[${SEATS}],col[${COLS}];uniform float time,wind;attribute vec4 seed;varying vec2 v;varying vec4 w;
void main(){int i=int(seed.x+.5);bool big=i>=${SEATS};vec3 o,n=vec3(0.);float pw,size,up,t;if(big){vec4 q=col[i-${SEATS}];o=q.xyz;pw=q.w;}else{vec4 q=seat[i];o=q.xyz+vec3(0.,face[i].w*.4,0.);pw=clamp(q.w,0.,1.);n=vec3(face[i].x,0.,face[i].y);}
 float k=time*(big?.050:.17)+seed.y;t=fract(k);float turn=floor(k)*2.4+seed.z*6.3,a=turn+t*(seed.w-.5)*3.;
 if(big){size=1.7+8.5*t;up=44.*(1.-pow(1.-t,1.45));}else{size=.6+1.9*t;up=8.*t;}
 vec3 c=o+n*(.45+.5*t)+vec3(cos(turn)*(big?1.4+2.5*t:.3),up,sin(turn)*(big?1.4+2.5*t:.3))+vec3(1.,0.,.45)*(big?t*t*(9.+22.*wind):t*t*(.6+1.2*wind)),d=c-eye,r=normalize(cross(vec3(0.,1.,0.),d)+1e-4),top=normalize(cross(d,r));float ca=cos(a),sa=sin(a);
 vec3 b=c+(r*(position.x*ca-position.y*sa)+top*(position.x*sa+position.y*ca))*size;v=position.xy;w=vec4(seed.z*19.+floor(k),t,pw*smoothstep(0.,.08,t)*pow(1.-t,big?.6:.8)*(big?.95:.88)*smoothstep(.8,3.5,length(d)),big?1.:0.);
 if(pw<.02)b=eye-vec3(0.,900.,0.);vec4 p=vec4(b,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
        fragmentShader: `uniform vec3 tone;varying vec2 v;varying vec4 w;${NOISE}
void main(){float r=length(v),n=fb(v*1.5+w.x*2.7),a=min(1.,1.9*smoothstep(1.,.15,r+(n-.5)*1.1))*smoothstep(1.,.75,r);vec3 c=mix(vec3(.010,.009,.009),tone*.11,.05+.62*w.y+.42*(n-.4)+.10*v.y)+vec3(.30,.07,.01)*pow(1.-w.y,9.)*.5;gl_FragColor=vec4(c,a*w.z);}`,
      }),
      4,
    );
    // Water: drops along the arc, and spray where it lands.
    add(
      quads(JETS * DROPS, (i) => [
        Math.floor(i / DROPS),
        (i % DROPS) / DROPS,
        R(),
        i % DROPS < DROPS * 0.74 ? R() * 0.8 : 1,
      ]),
      new THREE.ShaderMaterial({
        ...keep,
        side: THREE.DoubleSide,
        uniforms: u,
        vertexShader: `
uniform vec3 eye;uniform vec4 from[${JETS}],vel[${JETS}];uniform float time;attribute vec4 seed;varying vec2 v;varying vec2 w;
void main(){int i=int(seed.x+.5);vec4 o=from[i],q=vel[i];float T=max(q.w,.05),t=fract(seed.y*1.37+time*(.9/T)*(.93+.14*seed.z)),a=seed.z*6.283,h;vec3 c,b;v=position.xy;
 if(seed.w<.9){float s=t*T;c=o.xyz+q.xyz*s+vec3(cos(a),sin(a*1.7),sin(a))*(.02+.30*t*t*seed.w);c.y-=${(GRAVITY / 2).toFixed(2)}*s*s;vec3 d=normalize(q.xyz-vec3(0.,${GRAVITY.toFixed(2)}*s,0.)),r=normalize(cross(d,c-eye)+1e-4);b=c+d*position.y*(.42+.3*seed.w)+r*position.x*(.026+.05*t);h=.62;w.y=0.;}
 else{c=o.xyz+q.xyz*T;c.y-=${(GRAVITY / 2).toFixed(2)}*T*T;vec3 d=normalize(c-eye),r=normalize(cross(vec3(0.,1.,0.),d)+1e-4),u=cross(d,r);c+=vec3(cos(a)*t*1.1,t*.9*sin(a*3.)-t*t*.6,sin(a)*t*1.1)-d*.25;b=c+(r*position.x+u*position.y)*(.16+.75*t);h=.34*(1.-t);w.y=1.;}
 w.x=h*o.w*smoothstep(.25,1.1,length(b-eye));if(o.w<.05)b=eye-vec3(0.,900.,0.);vec4 p=vec4(b,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
        fragmentShader: `uniform vec3 tone;varying vec2 v;varying vec2 w;void main(){float a=w.y>.5?smoothstep(1.,.0,length(v)):smoothstep(1.,.3,abs(v.x))*smoothstep(1.,.5,abs(v.y));gl_FragColor=vec4(tone*1.05+vec3(.10,.13,.15),a*w.x);}`,
      }),
      6,
    );
    // Soot above the windows. It stays when the fire is out.
    this.stains = quads(STAINS, () => [0, 0, 0, 0]);
    this.at = new THREE.InstancedBufferAttribute(new Float32Array(STAINS * 4), 4);
    this.dir = new THREE.InstancedBufferAttribute(new Float32Array(STAINS * 4), 4);
    this.stains.setAttribute('at', this.at);
    this.stains.setAttribute('dir', this.dir);
    this.stains.instanceCount = 0;
    const soot = new THREE.ShaderMaterial({
      ...keep,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: `attribute vec4 at,dir;varying vec2 v;varying vec2 w;void main(){v=position.xy;w=vec2(at.w,at.x+at.z);vec3 b=at.xyz+vec3(dir.y,0.,-dir.x)*position.x*dir.z+vec3(0.,position.y*dir.w,0.)+vec3(dir.x,0.,dir.y)*.05;b+=normalize(cameraPosition-b)*.40;/* clear of sills and cornices, at the same place in the picture */vec4 p=vec4(b,1.);gl_Position=projectionMatrix*modelViewMatrix*p;}`,
      fragmentShader: `varying vec2 v;varying vec2 w;${NOISE}void main(){float y=v.y*.5+.5,n=fb(vec2(v.x*2.2+w.y,y*2.6)),a=smoothstep(1.,.35,abs(v.x)*(1.-.25*y)+(n-.5)*.7)*pow(1.-y,.9)*smoothstep(0.,.04,y)*(.55+.9*n);gl_FragColor=vec4(vec3(.012,.011,.010),clamp(a*1.7,0.,.93)*w.x);}`,
      uniforms: {},
    });
    this.stain = add(this.stains, soot, 2);
    E.prepare?.(this.group);
  }
  marks(list) {
    const L = list.slice(-STAINS);
    L.forEach((s, i) => {
      this.at.setXYZW(i, s.x, s.y + s.h / 2 + s.h * 0.75 - 0.12, s.z, s.k);
      this.dir.setXYZW(i, s.nx, s.nz, s.w * 0.58, s.h * 0.75);
    });
    this.stains.instanceCount = L.length;
    this.at.needsUpdate = this.dir.needsUpdate = true;
  }
}

// ---------- In the running game ----------
const ENGINE = 0xb3201a,
  CREW = ['Fire captain', 'Firefighter', 'Firefighter'],
  PAVEMENT = 20.3,
  WATCHERS = 7;
const rnd = (a, b) => a + Math.random() * (b - a),
  pick = (a) => a[Math.floor(Math.random() * a.length)],
  V = (...a) => new THREE.Vector3(...a),
  turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export class Fire {
  constructor(E, shared) {
    this.E = E;
    this.list = [];
    this.soot = [];
    this.lights = [];
    this.hose = null;
    this.t = 0;
    this.slow = 0;
    this.rest = 0;
    this.hourly = null;
    this.wet = null;
    this.pipes = [];
    this.leaving = [];
    this.art = new Drawn(E, shared);
  }
  get sirens() {
    return this.list.map((f) => f.job?.c).filter((c) => c?.siren);
  }
  at(b) {
    return this.list.find((f) => f.b === b) || null;
  }
  // The nearest fire to a place, for the map, the paper and the marker.
  near(x, z, r = 1e9) {
    let b = null;
    for (const f of this.list) {
      const d = Math.hypot(f.b.x - x, f.b.z - z);
      if (d < r) {
        r = d;
        b = f;
      }
    }
    return b;
  }
  // Homes and everything in the census. City Hall, the bases, the embassy and hospitals do not burn.
  burns(b) {
    return (
      !!b &&
      !!(JOBS[b.use] || risky(b.use)) &&
      !['hospital', 'fire'].includes(b.use) &&
      !b.ch?.l?.civic &&
      !b.ch?.l?.estate &&
      !b.ch?.l?.valley &&
      !b.collapsing
    );
  }
  // ---------- Beginning ----------
  // The openings a fire comes out of, the nearest to where it began first, and the higher the later.
  windows(b, q) {
    const out = [];
    for (const p of b.ch.parts) {
      if (p.b !== b || !p.window || !p.alive) continue;
      let n = 0,
        x = 0,
        y = 0,
        z = 0,
        m = null,
        lo = 1e9,
        hi = -1e9,
        l = 1e9,
        r = -1e9;
      for (const e of p.entries) {
        if (!['glass', 'window'].includes(e.batch.mat)) continue;
        const M = e.matrix.elements;
        m ||= M;
        const h = Math.hypot(M[4], M[5], M[6]),
          w = Math.hypot(M[0], M[1], M[2]),
          k = Math.hypot(M[8], M[9], M[10]) || 1,
          u = (M[12] * M[10]) / k - (M[14] * M[8]) / k;
        n++;
        x += M[12];
        y += M[13];
        z += M[14];
        lo = Math.min(lo, M[13] - h / 2);
        hi = Math.max(hi, M[13] + h / 2);
        l = Math.min(l, u - w / 2);
        r = Math.max(r, u + w / 2);
      }
      if (!n) continue;
      const k = Math.hypot(m[8], m[10]);
      if (k < 1e-4) continue;
      const nx = m[8] / k,
        nz = m[10] / k,
        w = Math.min(3.4, r - l),
        h = Math.min(2.9, hi - lo);
      if (w < 0.5 || h < 0.5) continue;
      out.push({
        x: x / n,
        y: (lo + hi) / 2,
        z: z / n,
        nx,
        nz,
        w: w * 0.94,
        h: h * 0.96,
        level: p.level || 0,
        p,
        d:
          Math.hypot(x / n - q.x, z / n - q.z) +
          Math.max(0, (lo + hi) / 2 - q.y) * 1.6 +
          Math.max(0, q.y - (lo + hi) / 2) * 3.5,
      });
    }
    return out.sort((a, b) => a.d - b.d).slice(0, EACH);
  }
  // why: 'blast' or 'kitchen'. q: where it begins.
  start(b, q = { x: b.x, y: b.base + 1.2, z: b.z + b.d / 2 }, why = 'kitchen') {
    const E = this.E;
    if (this.list.length >= COLS || !this.burns(b) || this.at(b) || !b.ch.detail) return null;
    const wins = this.windows(b, q);
    if (wins.length < 2) return null;
    const slot = [0, 1].find((i) => !this.list.some((f) => f.slot === i)),
      f = {
        b,
        ch: b.ch,
        slot,
        wins,
        blaze: new Blaze(why === 'blast' ? 0.2 : 0.1),
        why,
        t: 0,
        water: 0,
        job: null,
        called: 0,
        floor: [],
        trapped: null,
        wanted: wins.some((w) => w.level === 0) && Math.random() < 0.6,
        helped: 0,
        crowd: [],
        name: b.name,
        first: !!E.town.runs(b),
      };
    this.list.push(f);
    b.burning = true;
    this.alarm(f, true);
    if (Math.hypot(b.x - E.player.x, b.z - E.player.z) < 120) E.notify('Fire! Smoke is coming out of ' + this.title(f));
    E.sound('alarm', E.nearness(b.x, b.z) * 0.8, [b.x, b.z]);
    return f;
  }
  title(f) {
    return f.b.use === 'house' ? 'a house' : f.b.use === 'apartments' ? 'the flats' : f.name;
  }
  // An explosion sets the building beside it alight, more often than not.
  blast(q, r) {
    let best = null,
      d = r;
    for (const ch of this.E.localChunks(q.x, q.z))
      for (const b of ch.buildings || []) {
        const k = Math.hypot(Math.max(0, Math.abs(q.x - b.x) - b.w / 2), Math.max(0, Math.abs(q.z - b.z) - b.d / 2));
        if (k < d && this.burns(b)) {
          d = k;
          best = b;
        }
      }
    if (best && Math.random() < 0.6) this.start(best, q, 'blast');
  }
  // Now and then something is left in an oven, somewhere the player may come by.
  accident() {
    const E = this.E,
      pl = E.player,
      L = [];
    if (this.list.length || E.atWar || E.fold?.on || E.flight?.high || (E.cover.story && E.cover.cover.exposed))
      return null;
    for (const ch of E.chunks.values())
      if (ch.detail && ch.buildings && !ch.l.estate && !ch.l.valley)
        for (const b of ch.buildings) {
          const d = Math.hypot(b.x - pl.x, b.z - pl.z);
          if (this.burns(b) && d > 22 && d < 100 && b !== E.insideBuilding())
            for (let i = risky(b.use); i > 0; i--) L.push(b);
        }
    const b = L.length ? pick(L) : null;
    return b && this.start(b);
  }
  // Everybody out, except whoever does not find the way.
  alarm(f, first) {
    const L = this.E.life;
    for (const p of L.people.slice()) {
      if (p.room?.b !== f.b || p.state === 'down' || p.soldier || p.warden || p === f.trapped) continue;
      if (first && f.wanted && !f.trapped && p.who && p.who.kind !== 'child' && p.room.f === 0 && p.state === 'act') {
        this.trap(f, p);
        continue;
      }
      if (p.room.f > 0) {
        if (p.dist > 25 || !L.inView(p)) L.remove(p);
        continue;
      }
      L.flee(p, f.b.x, f.b.z - f.b.d / 2);
    }
  }
  trap(f, p) {
    f.trapped = p;
    f.wanted = false;
    f.life = 150;
    if (p.spot) {
      p.spot.used = null;
      p.spot = null;
    }
    Object.assign(p, { trapped: f, state: 'act', act: 'cough', until: 1e9, fear: 0, staff: false });
  }
  // The player has come in, and there is somebody at the back.
  lost(f) {
    const E = this.E,
      b = f.b,
      r = b.rooms[0];
    if (!r?.spots || !E.town.runs(b)) return;
    f.wanted = false;
    const w = E.town.idle(E.town.of(f.ch));
    if (!w) return;
    const s = r.spots.filter((s) => !s.used).sort((a, c) => a.z - c.z)[0];
    if (!s) return;
    const p = E.town.body(w);
    Object.assign(p, {
      x: s.ax,
      z: s.az,
      y: r.y,
      ch: f.ch,
      room: r,
      yaw: 0,
      dist: Math.hypot(s.ax - E.player.x, s.az - E.player.z),
    });
    this.trap(f, p);
  }
  // ---------- The brigade ----------
  // Without a captain at the station it takes them longer to find the boots.
  delay(f) {
    const T = this.E.town,
      Q = T.of(f.ch),
      L = Q.people.filter((p) => p.role === 'Fire captain');
    return L.length && L.every((p) => T.out(p.id)) ? 55 : 7;
  }
  send(f) {
    const E = this.E,
      b = f.b,
      park = E.crew.bay(f.ch, [{ x: f.wins[0].x, z: f.wins[0].z }]),
      c = park && E.crew.arrive(park, 'fire', ENGINE);
    if (!c) return;
    Object.assign(c, { siren: true, cruise: 16, v: 12 });
    f.job = { c, park, state: 'drive', t: 0, hands: [] };
  }
  alight(f) {
    const E = this.E,
      L = E.life,
      j = f.job,
      P = j.park,
      z = P.axis === 'z',
      l = f.ch.l;
    E.sound('carOpen', E.nearness(j.c.x, j.c.z) * E.openAir(), [j.c.x, j.c.z]);
    CREW.forEach((role, i) => {
      const s = P.s + (i - 1) * 1.5,
        x = z ? l.x - P.in[0] * PAVEMENT : s,
        w = z ? s : l.z - P.in[1] * PAVEMENT,
        p = L.person({ role, staff: true, six: 0 });
      Object.assign(p, {
        x,
        z: w,
        y: 0.16,
        ch: f.ch,
        brigade: f,
        bag: null,
        speed: 3.4,
        state: 'pause',
        until: L.t + 0.3 + i * 0.4,
        yaw: Math.atan2(P.in[0], P.in[1]),
        dist: Math.hypot(x - E.player.x, w - E.player.z),
        n: i,
      });
      j.hands.push(p);
    });
  }
  // Where to stand: in front of a burning window, as far out as the pavement allows.
  stand(f, p) {
    const n = this.E.life.navOf(p),
      L = f.wins,
      k = f.job.park;
    for (let i = 0; i < 60; i++) {
      const w = L[(p.n + i) % Math.min(L.length, 4)],
        out = rnd(3.4, 8),
        side = rnd(-3, 3) + (p.n - 1) * 2.5,
        x = w.x + w.nx * out - w.nz * side,
        z = w.z + w.nz * out + w.nx * side;
      if (
        Math.max(Math.abs(x - f.ch.l.x), Math.abs(z - f.ch.l.z)) > 20.4 ||
        !isFree(n, x, z) ||
        f.job.hands.some((q) => q !== p && q.post && Math.hypot(q.post[0] - x, q.post[1] - z) < 1.4)
      )
        continue;
      return (p.post = [x, z]);
    }
    return (p.post = [p.x + k.in[0] * rnd(0.5, 1.5), p.z + k.in[1] * rnd(0.5, 1.5)]);
  }
  // Life asks what one of the crew does next.
  think(p) {
    const L = this.E.life,
      f = p.brigade,
      j = f.job;
    p.fear = 0;
    p.act = 'idle';
    p.from0 ||= [p.x, p.z];
    if (!j || j.state === 'pack') {
      p.home = true;
      return L.go(p, ...p.from0, 'brigade');
    }
    const [x, z] = this.stand(f, p);
    L.go(p, x, z, 'brigade');
  }
  arrived(p) {
    const L = this.E.life;
    if (p.home) {
      L.remove(p);
      return;
    }
    if (p.brigade.job?.state !== 'work') return this.think(p);
    p.state = 'act';
    p.act = p.n ? 'hose' : 'point';
    p.until = 1e9;
  }
  // A window that still burns, for a hose. Each looks for its own.
  target(f, n) {
    const L = f.wins.map((w, i) => ({ w, k: this.power(f, i) })).filter((o) => o.k > 0.02);
    return L.length ? L[Math.min(L.length - 1, n)].w : f.wins[0];
  }
  power(f, i) {
    return Math.max(0, Math.min(1, f.blaze.heat * (f.wins.length + 1) - i * 0.8));
  }
  // ---------- The player ----------
  hydrant() {
    const E = this.E,
      pl = E.player;
    if (E.getVehicle() || pl.y > 1.4) return null;
    for (const ch of E.localChunks())
      for (const p of ch.parts)
        if (p.name === 'Hydrant' && p.alive && Math.hypot(p.x - pl.x, p.z - pl.z) < 1.6) return p;
    return null;
  }
  victim() {
    const pl = this.E.player;
    for (const f of this.list) {
      const p = f.trapped;
      if (p && !p.dead && Math.abs(p.y - pl.y) < 1.3 && Math.hypot(p.x - pl.x, p.z - pl.z) < 2.3) return f;
    }
    return null;
  }
  hint() {
    const f = this.victim();
    if (f) return 'E · Lead ' + f.trapped.name.split(' ')[0] + ' out';
    if (this.hose) return 'Hold to spray · E · Put the hose back';
    if (this.E.life.talkTarget()) return null;
    return this.hydrant() ? 'E · Take the fire hose' : null;
  }
  interact() {
    const E = this.E,
      f = this.victim();
    if (f) {
      this.rescue(f);
      return true;
    }
    if (this.hose) {
      this.drop();
      E.sound('carClose', 0.5);
      return true;
    }
    const p = !E.life.talkTarget() && this.hydrant();
    if (!p) return false;
    E.selectTool(1);
    this.take(p);
    E.sound('clank', 0.7);
    E.notify(
      'Fire hose · ' +
        (matchMedia('(pointer:coarse)').matches ? 'hold Spray' : 'hold the mouse button to spray, E puts it back'),
    );
    return true;
  }
  take(p) {
    this.hose = { p, on: false, len: 0 };
    if (!this.nozzle) {
      const E = this.E,
        g = (this.nozzle = new THREE.Group()),
        std = (q, c, o = {}) => new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, ...o })),
        tube = (r0, r1, l, z, c, o) => {
          const m = std(new THREE.CylinderGeometry(r0, r1, l, 16), c, o);
          m.rotation.x = -Math.PI / 2;
          m.position.z = z;
          g.add(m);
        };
      tube(0.017, 0.027, 0.17, -0.17, 0xc9a040, { metalness: 0.85, roughness: 0.3 });
      tube(0.032, 0.032, 0.035, -0.075, 0x24282c);
      tube(0.027, 0.03, 0.16, 0.01, 0xa82018);
      tube(0.034, 0.034, 0.03, 0.1, 0xc9a040, { metalness: 0.85, roughness: 0.3 });
      tube(0.026, 0.026, 0.5, 0.36, 0xd8d0b8, { roughness: 0.95 });
      const H = packHandGeometry();
      for (const k of [1, -1]) {
        const h = new THREE.Group(),
          skin = (q, c) => {
            const m = new THREE.Mesh(
              q,
              new THREE.MeshStandardMaterial(
                c ? { color: c, roughness: 0.87 } : { vertexColors: true, roughness: 0.58 },
              ),
            );
            m.material.side = THREE.DoubleSide;
            h.add(m);
          };
        skin(H.skin);
        skin(H.cuff, 0xdfe3e1);
        skin(H.sleeve, 0x27343c);
        h.scale.x = k;
        h.position.set(k > 0 ? -0.075 : 0.075, -0.045, k > 0 ? 0.06 : -0.05);
        h.rotation.set(0, 0, k * 0.35);
        g.add(h);
      }
      E.weapons.held.add(g);
    }
    this.nozzle.visible = true;
    this.label('Spray');
  }
  label(s) {
    const b = document.getElementById('touchAct');
    if (b) b.textContent = s;
  }
  drop() {
    if (!this.hose) return;
    this.hose = null;
    if (this.nozzle) this.nozzle.visible = false;
    this.label('Punch');
    this.wet = null;
  }
  rescue(f) {
    const E = this.E,
      p = f.trapped,
      w = p.who;
    f.trapped = null;
    f.saved = p.name;
    p.trapped = null;
    p.until = 0;
    p.act = 'idle';
    E.life.flee(p, f.b.x, f.b.z - f.b.d / 2);
    p.fear = 9;
    p.speed = Math.max(p.speed, 1.4);
    E.sound('good');
    E.speak(
      {
        name: p.name,
        what: 'Rescued',
        line: pick([
          'I had read about this! You are supposed to carry me. Never mind. I can walk. Thank you.',
          'You came in. The others all came out. That is the wrong direction, and I shall never forget it.',
          'I was waiting for the end of the film. Is this not a film?',
        ]),
      },
      6,
    );
    if (w) {
      E.town.bonds.change(w.id, 70, E.town.now);
      for (const k of w.kin) E.town.bonds.change(k, 32, E.town.now);
      for (const k of w.friends) E.town.bonds.change(k, 16, E.town.now);
      E.town.touched();
    }
    if (E.cover.story && !E.cover.cover.exposed) E.cover.cover.value = Math.max(0, E.cover.cover.value - 35);
  }
  // The player's water: where it flies, and what it meets.
  spray(dt, firing) {
    const E = this.E,
      h = this.hose,
      pl = E.player;
    h.on = firing;
    const calm = E.weapons.calm;
    this.nozzle.position.set(
      0.21,
      -0.25 + (firing && !calm ? Math.sin(this.t * 31) * 0.0018 : 0),
      -0.52 + (firing ? 0.02 : 0),
    );
    this.nozzle.rotation.set(0.1, 0.06, 0);
    if (!firing) {
      this.wet = null;
      return;
    }
    const o = E.camera.position,
      d = E.camera.getWorldDirection(V()),
      right = V(-d.z, 0, d.x).normalize(),
      a = o.clone().addScaledVector(d, 0.75).addScaledVector(right, 0.2);
    a.y -= 0.17;
    const aim = E.weapons.cast(o, d, REACH * 1.6),
      far = aim ? aim.t : REACH * 1.3,
      b = o.clone().addScaledVector(d, Math.min(far, REACH * 1.3));
    // Beyond its reach the arc falls short.
    const v = d.clone().multiplyScalar(17);
    if (aim && far < REACH * 1.05) {
      const q = lob(a.toArray(), b.toArray(), 17);
      v.set(q[0], q[1], q[2]);
    } else v.y += 2.2;
    const s = a.clone(),
      step = 0.06;
    let T = 0,
      end = null;
    for (; T < 2.6; T += step) {
      const n = V(v.x * step, v.y * step - GRAVITY * (T * step + (step * step) / 2), v.z * step),
        l = n.length(),
        dir = n.clone().divideScalar(l),
        c = E.weapons.cast(s, dir, l);
      let who = null;
      for (const p of E.life.people)
        if (p.state !== 'down' && !p.soldier && !p.dead && p.dist < 30 && E.rayAABB(E.bodyBox(p), s, dir, l) !== null) {
          who = p;
          break;
        }
      if (who) {
        this.soak(who, d, dt);
        end = s.clone();
        break;
      }
      if (c) {
        end = c.point.clone();
        T += (step * c.t) / l;
        break;
      }
      s.add(n);
    }
    end ||= s;
    this.wet = { a, v, T: Math.max(0.1, T), end };
    for (const f of this.list) {
      let k = 0;
      for (const w of f.wins) if (Math.hypot(w.x - end.x, w.y - end.y, w.z - end.z) < 3.2) k = 1;
      for (const q of f.floor) if (Math.hypot(q.x - end.x, q.z - end.z) < 2.2 && Math.abs(q.y - end.y) < 2) k = 1;
      if (k) {
        f.water += HAND;
        f.helped += dt;
      }
    }
  }
  // Nobody enjoys it. Wardens cannot come closer while it lasts.
  soak(p, d, dt) {
    const E = this.E;
    if (p.warden) {
      p.stun = Math.max(p.stun || 0, 0.5);
      const x = p.x + d.x * dt * 2.6,
        z = p.z + d.z * dt * 2.6;
      if (!E.blocked(x, p.y + 0.1, z, 0.3)) {
        p.x = x;
        p.z = z;
      }
    } else if (!p.still && !p.mayor && !p.brigade && !p.trapped && !(p.fear > 0))
      E.life.flee(p, E.player.x, E.player.z);
    if (!(p.soaked > this.t)) {
      p.soaked = this.t + 9;
      if (p.who) E.town.annoyed(p, 'throw');
      if (!p.brigade) E.cover.event('throw', p.x, p.z);
      if (p.dist < 14 && !p.warden)
        E.caption(
          {
            name: p.name,
            what: 'Wet',
            line: pick([
              'Indoor rain! Outdoors!',
              'I have been watered. Will I grow?',
              'This is what the coat was for. I am not wearing the coat.',
            ]),
          },
          3,
        );
    }
  }
  // ---------- The end ----------
  finish(f, how) {
    const E = this.E,
      T = E.town,
      b = f.b;
    b.burning = false;
    this.list.splice(this.list.indexOf(f), 1);
    if (f.trapped && !f.trapped.dead) {
      const p = f.trapped;
      f.trapped = null;
      f.hurt = p.name;
      p.trapped = null;
      T.fell(p);
      E.life.remove(p);
    }
    const shop = T.runs(b) && T.shop(b);
    if (shop && f.blaze.peak > 0.55) {
      T.ledger.sale(shop, T.ledger.stock(shop) * 0.85);
      T.touched();
    }
    if (how !== 'gone') {
      const help = f.helped > 6,
        near = Math.hypot(b.x - E.player.x, b.z - E.player.z) < 70;
      if (near)
        E.notify(
          how === 'burnt'
            ? 'The fire at ' + this.title(f) + ' has eaten everything it liked'
            : 'The fire at ' + this.title(f) + ' is out',
        );
      if (near)
        for (const p of f.crowd)
          if (!p.dead && p.state === 'act') {
            p.act = 'clap';
            p.until = E.life.t + rnd(6, 10);
            if (help && p.who) T.bonds.change(p.who.id, 14, T.now);
          }
      if (help) {
        E.sound('good');
        if (E.cover.story && !E.cover.cover.exposed) E.cover.cover.value = Math.max(0, E.cover.cover.value - 20);
        const c = f.job?.hands.find((p) => !p.dead && p.state !== 'down' && p.n === 0);
        if (c && near)
          setTimeout(
            () =>
              E.caption(
                {
                  name: c.name,
                  what: 'Fire captain',
                  line: 'You held the wet end the right way round. We usually need a meeting for that.',
                },
                6,
              ),
            900,
          );
      }
      E.paper?.log(
        'fire',
        {
          place: this.title(f),
          how,
          saved: f.saved || null,
          hurt: f.hurt || null,
          helped: help,
          why: f.why,
          pic: f.pic || null,
        },
        b.x,
        b.z,
      );
    } else for (const p of f.crowd) if (!p.dead) p.until = 0;
    const j = f.job;
    if (!j) return;
    j.t = 0;
    if (j.state === 'drive') {
      j.c.siren = false;
      E.crew.leave(j.c);
      f.job = null;
      return;
    }
    j.state = 'pack';
    j.c.siren = false;
    for (const p of j.hands) if (!p.dead && p.state === 'act') p.until = E.life.t + rnd(1, 4);
    this.leaving.push(f);
  }
  reset() {
    for (const f of this.list) {
      f.b.burning = false;
      for (const p of f.job?.hands || []) if (!p.dead) this.E.life.remove(p);
    }
    this.list = [];
    this.leaving = [];
    this.soot = [];
    this.drop();
    this.art.marks([]);
  }
  // ---------- Frame ----------
  step(f, dt) {
    const E = this.E,
      L = E.life,
      b = f.b,
      pl = E.player;
    f.t += dt;
    if (E.chunks.get(f.ch.key) !== f.ch) return this.finish(f, 'gone');
    if (b.collapsing) return this.finish(f, 'burnt');
    const j = f.job;
    if (!j && f.t > this.wait(f) && (f.called -= dt) <= 0) {
      f.called = 4;
      this.send(f);
    }
    if (j) {
      const c = j.c,
        P = j.park;
      j.t += dt;
      if (!L.cars.includes(c) || c.wreck || c.empty) {
        if (j.state === 'drive') {
          f.job = null;
          f.called = 20;
          E.notify('The fire engine will not arrive. They are looking for the other one.');
        }
      } else if (j.state === 'drive') {
        if (
          !c.turn &&
          c.axis === P.axis &&
          c.line === P.line &&
          c.dir === P.dir &&
          Math.abs((P.s - c.s) * c.dir) < 1.6 &&
          c.v < 0.7
        ) {
          Object.assign(c, { v: 0, parked: true, brake: false, stuck: 0 });
          j.state = 'work';
          j.t = 0;
          this.alight(f);
          if (Math.hypot(c.x - pl.x, c.z - pl.z) < 80)
            E.notify('The fire brigade has arrived. They have waited years for this.');
        } else if (j.t > 120) {
          E.crew.leave(c);
          c.siren = false;
          f.job = null;
        }
      }
      for (const p of j.hands)
        if (!p.dead && p.state === 'act' && p.act === 'hose') {
          const w = this.target(f, p.n - 1);
          p.yaw += turn(Math.atan2(w.x - p.x, w.z - p.z) - p.yaw) * Math.min(1, dt * 4);
          if (p.talk <= 0) f.water += JET;
        }
    }
    if (f.wanted && b.rooms[0]?.spots && E.insideBuilding() === b) this.lost(f);
    if (f.trapped) {
      const p = f.trapped;
      if (p.dead || p.state === 'down') f.trapped = null;
      else if ((f.life -= dt) < 0 && p.dist > 12) {
        f.hurt = p.name;
        f.trapped = null;
        p.trapped = null;
        E.town.fell(p);
        L.remove(p);
        if (p.dist < 90) E.notify('The brigade has carried ' + f.hurt + ' out. They are on the way to hospital.');
      }
    }
    // Flames indoors, once the player can see them.
    const low = f.wins.findIndex((w) => w.level === 0);
    if (b.rooms[0]?.spots && low >= 0 && !f.floor.length && f.blaze.heat > 0.2) {
      const r = b.rooms[0],
        door = b.doors[0];
      for (let i = 0; i < 60 && f.floor.length < 3; i++) {
        const x = b.x + rnd(-0.42, 0.42) * b.w,
          z = b.z + rnd(-0.42, 0.42) * b.d;
        if (
          E.blocked(x, r.y + 0.05, z, 0.45) ||
          (door && Math.hypot(door.x - x, door.z - z) < 3.4) ||
          (f.trapped && Math.hypot(f.trapped.x - x, f.trapped.z - z) < 2.2) ||
          f.floor.some((q) => Math.hypot(q.x - x, q.z - z) < 3) ||
          Math.hypot(pl.x - x, pl.z - z) < 2.5
        )
          continue;
        f.floor.push({ x, y: r.y + 0.55, z });
      }
    }
    // Panes burst one after another.
    for (let i = 0; i < f.wins.length; i++)
      if (this.power(f, i) > 0.75 && !f.wins[i].burst) {
        const w = f.wins[i];
        w.burst = true;
        let n = 0;
        for (const e of w.p.entries)
          if (['glass', 'window'].includes(e.batch.mat) && !e.broken && n++ < 4) E.breakPane(e);
        if (n) {
          E.sound('glass', E.nearness(w.x, w.z), [w.x, w.z]);
          if (Math.hypot(w.x - pl.x, w.z - pl.z) < 40) E.puff(w.x + w.nx * 0.6, w.y, w.z + w.nz * 0.6, 1, 2);
        }
        break;
      }
    for (let i = 0; i < f.wins.length; i++) {
      const w = f.wins[i],
        k = Math.min(1, this.power(f, i) * 1.1);
      if (k > 0.25) {
        let s = w.soot;
        if (!s) {
          s = w.soot = { x: w.x, y: w.y, z: w.z, nx: w.nx, nz: w.nz, w: w.w, h: w.h, k: 0, ch: f.ch };
          this.soot.push(s);
          this.dirty = true;
        }
        if (k > s.k + 0.05) {
          s.k = Math.min(k, s.k + dt * 0.12);
          this.dirty = true;
        }
      }
    }
    const over = f.blaze.step(dt, f.water, E.life.rain ? 1 : 0);
    f.water = 0;
    if (over) this.finish(f, f.blaze.fuel <= 0 ? 'burnt' : 'out');
  }
  wait(f) {
    return (f.delay ??= this.delay(f));
  }
  // Some of those who are about stop and watch. They have only ever read about this.
  gather(f) {
    const L = this.E.life;
    f.crowd = f.crowd.filter((p) => !p.dead && p.state !== 'down' && !(p.fear > 0) && !p.trapped);
    if (f.crowd.length >= WATCHERS) return;
    const w = f.wins[0],
      n = L.people.filter(
        (p) =>
          !f.crowd.includes(p) &&
          !p.room &&
          !p.staff &&
          !p.warden &&
          !p.soldier &&
          !p.brigade &&
          !p.bike &&
          !p.mayor &&
          !p.star &&
          !p.still &&
          !p.haul &&
          !p.works &&
          !(p.fear > 0) &&
          p.ch === f.ch &&
          ['walk', 'act', 'pause'].includes(p.state) &&
          Math.hypot(p.x - f.b.x, p.z - f.b.z) < 45,
      )[0];
    if (!n) return;
    const nav = L.navOf(n);
    for (let i = 0; i < 40; i++) {
      const out = rnd(2.5, 12),
        side = rnd(4, 13) * (Math.random() < 0.5 ? 1 : -1),
        x = w.x + w.nx * out - w.nz * side,
        z = w.z + w.nz * out + w.nx * side;
      if (
        Math.max(Math.abs(x - f.ch.l.x), Math.abs(z - f.ch.l.z)) > 20.4 ||
        !isFree(nav, x, z) ||
        f.crowd.some((p) => p.see && Math.hypot(p.see[0] - x, p.see[1] - z) < 1)
      )
        continue;
      if (n.spot) {
        n.spot.used = null;
        n.spot = null;
      }
      n.see = [x, z];
      n.gawk = f;
      f.crowd.push(n);
      L.go(n, x, z, 'gawk');
      return;
    }
  }
  // They have found a place to look from.
  gawk(p) {
    const f = p.gawk;
    p.gawk = null;
    if (!this.list.includes(f)) {
      p.state = 'think';
      return;
    }
    p.state = 'act';
    p.act = Math.random() < 0.3 ? 'photo' : 'listen';
    p.want = Math.atan2(f.b.x - p.x, f.b.z - p.z);
    p.until = this.E.life.t + 200;
  }
  update(dt, firing) {
    const E = this.E,
      pl = E.player,
      hour = Math.floor(E.town.now);
    this.t += dt;
    if (this.hourly === null) this.hourly = hour;
    if (hour !== this.hourly) {
      this.hourly = hour;
      const h = E.life.hour;
      if (this.calm !== true && h >= 6 && h < 23 && Math.random() < 0.13) this.accident();
    }
    if (this.hose) {
      const h = this.hose,
        d = Math.hypot(h.p.x - pl.x, h.p.z - pl.z);
      if (
        !h.p.alive ||
        d > TETHER ||
        E.getVehicle() ||
        pl.y > 30 ||
        E.flight?.on ||
        E.giant?.on ||
        E.rides.on ||
        E.bikes.on ||
        E.hide.on ||
        E.climb.on
      ) {
        this.drop();
        if (d > TETHER) E.notify('The hose is not that long');
      } else this.spray(dt, firing);
    }
    for (const f of this.list.slice()) this.step(f, dt);
    if ((this.slow -= dt) <= 0) {
      this.slow = 1.2;
      for (const f of this.list) {
        if (f.t > 4) this.gather(f);
        if (Math.random() < 0.3) this.alarm(f);
      }
      const S = this.soot.length;
      this.soot = this.soot.filter((s) => E.chunks.get(s.ch.key) === s.ch);
      if (S !== this.soot.length) this.dirty = true;
      let harm = 0;
      for (const f of this.list) {
        const inside = E.insideBuilding() === f.b;
        for (const q of [...f.floor, ...f.wins.filter((w, i) => this.power(f, i) > 0.3)])
          if (Math.hypot(q.x - pl.x, q.z - pl.z) < SCORCH && Math.abs(q.y - pl.y - 0.9) < 2)
            harm = Math.max(harm, 11 * Math.min(1, f.blaze.heat + 0.3));
        if (inside && f.blaze.heat > 0.35) harm += 3.5 * f.blaze.heat;
      }
      if (harm) E.pursuit.hurt(harm, 'fire');
    }
    for (const f of this.leaving.slice()) {
      const j = f.job;
      j.t += dt;
      j.hands = j.hands.filter((p) => !p.dead);
      if (!j.hands.length || j.t > 45) {
        for (const p of j.hands) E.life.remove(p);
        if (E.life.cars.includes(j.c) && !j.c.wreck && !j.c.empty) E.crew.leave(j.c);
        this.leaving.splice(this.leaving.indexOf(f), 1);
      }
    }
    // How thick the smoke is around the player.
    const g = this.list.find((f) => E.insideBuilding() === f.b),
      thick = g ? Math.min(0.8, 0.15 + g.blaze.heat * 0.7) : 0;
    this.haze = (this.haze || 0) + (thick - (this.haze || 0)) * Math.min(1, dt * 1.5);
    const el = document.getElementById('smoke');
    if (el && Math.abs((this.shown ?? -1) - this.haze) > 0.01) {
      this.shown = this.haze;
      el.style.opacity = this.haze.toFixed(2);
    }
  }
  // A hose along the ground, from where it is fixed to the hands that hold it.
  pipe(i, a, b) {
    let m = this.pipes[i];
    if (!m) {
      m = this.pipes[i] = new THREE.Mesh(
        new THREE.BufferGeometry(),
        new THREE.MeshStandardMaterial({ color: 0xcfc6ac, roughness: 0.95 }),
      );
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false;
      this.E.scene.add(m);
    }
    m.visible = !!a;
    if (!a) {
      m.key = '';
      return;
    }
    const key = [...a, ...b].map((v) => Math.round(v * 8)).join();
    if (key === m.key) return;
    m.key = key;
    const x = b[0] - a[0],
      z = b[2] - a[2],
      l = Math.hypot(x, z) || 1,
      pts = [V(...a)];
    for (let k = 1; k < 8; k++) {
      const u = k / 8,
        s = Math.sin(u * Math.PI * 3 + i) * Math.min(0.9, l * 0.09) * Math.sin(u * Math.PI),
        px = a[0] + x * u - (z / l) * s,
        pz = a[2] + z * u + (x / l) * s;
      pts.push(V(px, this.E.floorAt(px, pz, 1, 1) + 0.045, pz));
    }
    pts.push(V(...b));
    m.geometry.dispose();
    m.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), 36, 0.036, 6);
  }
  // eye: the camera. show: whether there is a street to see.
  draw(dt, { show, wind, night }) {
    const any = this.list.length || this.soot.length || this.hose || this.leaving.length;
    this.lights = [];
    if (!any) {
      this.art.group.visible = false;
      for (let i = 0; i < this.pipes.length; i++) this.pipe(i, null);
      return;
    }
    const A = this.art,
      E = this.E;
    A.group.visible = show;
    A.time.value += dt;
    A.wind.value += (0.25 + wind - A.wind.value) * Math.min(1, dt);
    for (const v of [...A.seat, ...A.col, ...A.from]) v.w = 0;
    let n = 0,
      h = 0;
    const jet = (a, v, T) => {
      if (n < JETS) {
        A.from[n].set(...a, 1);
        A.vel[n].set(...v, T);
        n++;
      }
    };
    for (const f of this.list) {
      const o = f.slot * EACH;
      f.wins.forEach((w, i) => {
        if (f.floor[i - EACH + 3]) return;
        const k = this.power(f, i);
        A.seat[o + i].set(w.x, w.y, w.z, k);
        A.face[o + i].set(w.nx, w.nz, w.w, w.h);
        if (k > 0.1 && i % 2 === 0)
          this.lights.push(
            light(
              w.x + w.nx * 1.3,
              w.y + 0.2,
              w.z + w.nz * 1.3,
              15,
              0xff7a24,
              9 * k * (0.94 + 0.06 * Math.sin(this.t * 1.1 + i)),
              0.16,
            ),
          );
      });
      f.floor.forEach((q, i) => {
        A.seat[o + EACH - 3 + i].set(q.x, q.y, q.z, Math.min(1, f.blaze.heat * 1.5));
        A.face[o + EACH - 3 + i].set(0, 0, 1.7, 1.5);
      });
      A.col[f.slot].set(
        f.b.x * 0.3 + f.wins[0].x * 0.7,
        f.b.roof - 0.6,
        f.b.z * 0.3 + f.wins[0].z * 0.7,
        Math.min(1, f.blaze.heat * 1.6),
      );
    }
    for (const f of [...this.list, ...this.leaving])
      for (const p of f.job?.hands || [])
        if (!p.dead && p.act === 'hose' && p.state === 'act') {
          const s = Math.sin(p.yaw),
            c = Math.cos(p.yaw),
            a = [p.x + s * 0.85, p.y + 1.18 * p.scale, p.z + c * 0.85],
            w = this.target(f, p.n - 1);
          if (this.list.includes(f) && p.talk <= 0) {
            const q = lob(a, [w.x - w.nx * 0.2, w.y, w.z - w.nz * 0.2]);
            jet(a, q, q[3]);
          }
          const t = f.job.c;
          if (h < 3)
            this.pipe(
              h++,
              [t.x - Math.sin(t.yaw) * -2.6, 0.6, t.z - Math.cos(t.yaw) * -2.6],
              [a[0] - s * 0.5, a[1] - 0.1, a[2] - c * 0.5],
            );
        }
    if (this.hose) {
      const pl = E.player,
        y = pl.yaw,
        p = this.hose.p;
      if (this.wet) jet(this.wet.a.toArray(), this.wet.v.toArray(), this.wet.T);
      this.pipe(
        h++,
        [p.x, 0.67, p.z],
        [pl.x + Math.cos(y) * 0.3 + Math.sin(y) * 0.25, pl.y + 0.75, pl.z - Math.sin(y) * 0.3 + Math.cos(y) * 0.25],
      );
    }
    for (; h < this.pipes.length; h++) this.pipe(h, null);
    if (this.dirty) {
      this.dirty = false;
      A.marks(this.soot);
    }
  }
  // How loud the fire and the water are for the player: [fire, water].
  loud() {
    const pl = this.E.player,
      k = (x, z) => 1 / (1 + (Math.hypot(x - pl.x, z - pl.z) / 13) ** 2);
    let a = 0,
      b = this.wet ? 0.7 : 0;
    for (const f of this.list) {
      a = Math.max(a, k(f.wins[0].x, f.wins[0].z) * Math.min(1, f.blaze.heat * 1.6));
      for (const p of f.job?.hands || []) if (p.act === 'hose' && !p.dead) b = Math.max(b, k(p.x, p.z) * 0.6);
    }
    return [a, b];
  }
}
