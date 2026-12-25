// What a crash does to a car: the metal gives way where it was hit, lamps go out, and bumpers, bonnet, boot lid and mirrors come off.
// span(), where(), bash(), crush(), lamps() and engine() are pure and tested in tests/. dented() makes a material follow the same sums on the graphics card.
// A car carries it in c.harm: dent (how deep each of ZONES is, 0 to 1) and off (a bit for each part that is gone). bodywork.js draws and moves it along.
import { VEHICLES } from './models.js';

export const ZONES = ['front left', 'front right', 'rear left', 'rear right', 'left', 'right'];
export const LOOSE = { bumper: 1, rear: 2, bonnet: 4, boot: 8, left: 16, right: 32 };
export const NAMES = {
  bumper: 'front bumper',
  rear: 'rear bumper',
  bonnet: 'bonnet',
  boot: 'boot lid',
  left: 'left mirror',
  right: 'right mirror',
};
const SOFT = 4,
  HARD = 21; // m/s: below the first nothing gives, at the second it cannot get worse
const REAR = 0.55,
  NOSE = 0.5,
  TAIL = 0.27,
  SIDE = 0.2,
  BELT = [0.7, 1.0]; // metres: how much of the rear gives, how deep each may go, and the height at which doors stop giving
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  ss = (a, b, v) => {
    const t = clamp((v - a) / (b - a));
    return t * t * (3 - 2 * t);
  },
  f2 = (n) => {
    const s = String(+n.toFixed(4));
    return /\./.test(s) ? s : s + '.';
  };
export const fresh = () => ({ gone: 0, flat: 0, holes: [], dent: [0, 0, 0, 0, 0, 0], off: 0 });

// Half length, half width, how much of the front gives before the windscreen begins, and whether bonnet and boot can come off.
export function span(type) {
  const s = VEHICLES[type];
  if (!s || s.tank) return [0, 0, 0, 0];
  const c = s.cab && !s.box ? s.cab[0][0] : null;
  return [s.L / 2, s.W / 2, c === null ? 0 : Math.min(1.05, s.L / 2 + c - 0.08), s.body && !s.box ? 1 : 0];
}
// Which zones a blow at u (metres to the right), v (to the rear) meets, and how much of it each takes.
export function where(type, u, v) {
  const [l, w] = span(type);
  if (!l) return [];
  const a = u / w,
    b = v / l,
    x = clamp(0.5 + a * 0.8);
  if (Math.abs(b) >= Math.abs(a) * 0.92) {
    const k = b < 0 ? 0 : 2;
    return [
      [k, 1 - x],
      [k + 1, x],
    ].filter((q) => q[1] > 0.02);
  }
  const out = [[a < 0 ? 4 : 5, 1 - 0.35 * Math.abs(b)]];
  if (Math.abs(b) > 0.55) out.push([(b < 0 ? 0 : 2) + (a < 0 ? 0 : 1), (Math.abs(b) - 0.45) * 1.1]);
  return out;
}
// A blow of so many metres a second. Changes the damage H and returns the parts that come off.
export function bash(H, type, u, v, hard) {
  const [, , front, parts] = span(type),
    D = (H.dent ||= [0, 0, 0, 0, 0, 0]);
  H.off ||= 0;
  const k = clamp((hard - SOFT) / (HARD - SOFT));
  if (k <= 0) return [];
  for (const [i, s] of where(type, u, v)) D[i] = clamp(D[i] + k * (0.25 + 0.75 * s) * 0.95);
  if (!parts || !front) return [];
  const lost = [],
    off = (n, yes) => {
      if (yes && !(H.off & LOOSE[n])) {
        H.off |= LOOSE[n];
        lost.push(n);
      }
    },
    s = VEHICLES[type];
  off('bumper', D[0] + D[1] > 0.62);
  off('rear', D[2] + D[3] > 0.62);
  off('bonnet', D[0] + D[1] > 1.15);
  off('boot', !s.bed && D[2] + D[3] > 1.15);
  off('left', D[4] > 0.4 || D[0] > 0.75);
  off('right', D[5] > 0.4 || D[1] > 0.75);
  return lost;
}
// What is left of the engine: a share of the usual speed, and how much it smokes.
export function engine(H) {
  const n = H?.dent ? (H.dent[0] + H.dent[1]) / 2 : 0;
  return { speed: 1 - 0.45 * ss(0.35, 1, n), smoke: ss(0.45, 0.95, n) };
}
// Lamps that still burn: front and rear, 0 to 2 each.
export const lamps = (H) => {
  const D = H?.dent;
  return D ? { front: (D[0] < LAMP) + (D[1] < LAMP), rear: (D[2] < LAMP) + (D[3] < LAMP) } : { front: 2, rear: 2 };
};
const LAMP = 0.34;
// Where a point of the bodywork ends up. The shader below does the same sums: change both together.
export function crush(type, D, [x, y, z]) {
  const [l, w, n] = span(type);
  if (!l || !D) return [x, y, z];
  const m = ss(-0.7 * w, 0.7 * w, x),
    c = Math.sin(x * 9 + z * 5) * Math.sin(y * 11 + x * 4) + 0.5 * Math.sin(z * 23 + y * 17);
  const e = n > 0 ? ss(l - n, l, -z) * (D[0] + (D[1] - D[0]) * m) : 0,
    r = n > 0 ? ss(l - REAR, l, z) * (D[2] + (D[3] - D[2]) * m) : 0;
  const t =
      (x < 0 ? D[4] : D[5]) *
      Math.exp(-(z * z) / 1.1) *
      ss(0.5 * w, 0.95 * w, Math.abs(x)) *
      (1 - ss(BELT[0], BELT[1], y)),
    k = n / 1.05;
  return [
    x * (1 - (e + r) * 0.07) - Math.sign(x) * t * (SIDE + 0.05 * c),
    y + (e + r) * (0.07 * c - 0.05),
    z + e * k * (NOSE + 0.13 * c) - r * (TAIL + 0.07 * c),
  ];
}

// ---------- On the graphics card ----------
// aSpan: span(), with 1 in the last place for what must keep its shape (wheels). aDentA: corners; the last one is stored as 1 minus its depth, because an attribute that is missing reads 0,0,0,1.
export function measure(type, parts, THREE) {
  const S = span(type),
    s = VEHICLES[type],
    tw = 0.23,
    x = s.W / 2 - tw / 2;
  for (const n of ['paint', 'trim', 'light']) {
    const g = parts[n],
      p = g.attributes.position,
      a = new Float32Array(p.count * 4);
    for (let i = 0; i < p.count; i++) {
      const stiff =
        n === 'trim' &&
        s.wb &&
        Math.abs(p.getX(i)) > x - 0.22 &&
        s.wb.some((z) => Math.hypot(p.getY(i) - s.wr, p.getZ(i) - z) < s.wr * 1.22);
      a.set([S[0], S[1], S[2], stiff ? 1 : 0], i * 4);
    }
    g.setAttribute('aSpan', new THREE.BufferAttribute(a, 4));
  }
  return parts;
}
const V = `attribute vec4 aSpan,aDentA;attribute vec3 aDentB;uniform vec4 uDentA;uniform vec3 uDentB;varying float vHurt;varying vec3 vCar;varying vec4 vCorner;varying vec3 vWhole;
`,
  MOVE = `
{vec4 A=vec4(aDentA.xyz,1.-aDentA.w)+uDentA;vec3 B=aDentB+uDentB;vWhole=vec3(B.z,aSpan.x*step(.01,aSpan.z),aSpan.y);vCar=position;vCorner=A;vHurt=0.;
 if(aSpan.x>.1&&aSpan.w<.5){vec3 p=position;float l=aSpan.x,w=aSpan.y,n=aSpan.z,m=smoothstep(-.7*w,.7*w,p.x),c=sin(p.x*9.+p.z*5.)*sin(p.y*11.+p.x*4.)+.5*sin(p.z*23.+p.y*17.),e=0.,r=0.;
  if(n>0.){e=smoothstep(l-n,l,-p.z)*mix(A.x,A.y,m);r=smoothstep(l-${f2(REAR)},l,p.z)*mix(A.z,A.w,m);}
  float t=(p.x<0.?B.x:B.y)*exp(-p.z*p.z/1.1)*smoothstep(.5*w,.95*w,abs(p.x))*(1.-smoothstep(${f2(BELT[0])},${f2(BELT[1])},p.y));
  transformed+=vec3(-p.x*(e+r)*.07-sign(p.x)*t*(${f2(SIDE)}+.05*c),(e+r)*(.07*c-.05),e*n/1.05*(${f2(NOSE)}+.13*c)-r*(${f2(TAIL)}+.07*c));vHurt=min(1.,max(max(e,r),t)*1.5);}}`;
const F = `varying float vHurt;varying vec3 vCar;varying vec4 vCorner;varying vec3 vWhole;
bool lost(float bit){return mod(floor((vWhole.x+.5)/bit),2.)>.5;}
float dh(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float dn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(dh(i),dh(i+vec3(1,0,0)),f.x),mix(dh(i+vec3(0,1,0)),dh(i+vec3(1,1,0)),f.x),f.y),mix(mix(dh(i+vec3(0,0,1)),dh(i+vec3(1,0,1)),f.x),mix(dh(i+vec3(0,1,1)),dh(i+1.),f.x),f.y),f.z);}
// Folds in the metal, -1 to 1, and where paint is gone: along the sharpest folds, and in long scratches.
float creased(vec3 p){return dn(p*vec3(3.1,4.7,3.4))+.6*dn(p*vec3(7.,9.,6.)+4.)-.8;}
float scraped(vec3 p,float hurt){float a=dn(p*vec3(5.,11.,4.)+9.),b=dn(p*vec3(4.,58.,4.)+a*2.),c=dn(p*vec3(26.,31.,26.));return smoothstep(1.02-hurt*.24,1.12-hurt*.24,a*.62+b*.42+(c-.5)*.22);}
`;
// kind: paint, trim or light. own: the damage of a single model, as uniforms; instanced cars bring theirs as attributes.
export const none = () => ({ a: { value: [0, 0, 0, 0] }, b: { value: [0, 0, 0] } });
export function dented(m, kind, own = none()) {
  const was = m.onBeforeCompile,
    key = m.customProgramCacheKey?.call(m) || '';
  m.onBeforeCompile = (s, r) => {
    was?.call(m, s, r);
    s.uniforms.uDentA = own.a;
    s.uniforms.uDentB = own.b;
    s.vertexShader = V + s.vertexShader.replace('#include <project_vertex>', MOVE + '\n#include <project_vertex>');
    const cut =
      kind === 'paint'
        ? `if(vWhole.x>.5&&vWhole.y>.1){float ax=abs(vCar.x),up=normalize(vPaintN).y;if(lost(4.)&&vCar.z<vSeam.x&&ax<vWhole.z*.80&&up>.42&&vCar.z>-vWhole.y+.20)discard;if(lost(8.)&&vCar.z>vSeam.y&&ax<vWhole.z*.78&&up>.5&&vCar.z<vWhole.y-.05)discard;}
if(vWhole.x>.5&&abs(vCar.x)>vWhole.z-.045&&vCar.y>.98&&vCar.z<-.25&&vWhole.y>.1&&(vCar.x<0.?lost(16.):lost(32.)))discard;`
        : kind === 'trim'
          ? `if(vWhole.x>.5&&vWhole.y>.1){if(vCar.y<.50&&vCar.y>.10&&(vCar.z<0.?lost(1.)&&vCar.z<-vWhole.y+.36:lost(2.)&&vCar.z>vWhole.y-.24))discard;if(abs(vCar.x)>vWhole.z-.045&&vCar.y>.98&&vCar.z<-.25&&(vCar.x<0.?lost(16.):lost(32.)))discard;}`
          : '';
    s.fragmentShader =
      F +
      s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + cut);
    if (kind === 'light')
      s.fragmentShader = s.fragmentShader.replace(
        '#include <lights_physical_fragment>',
        `{float q=vCar.z<0.?(vCar.x<0.?vCorner.x:vCorner.y):(vCar.x<0.?vCorner.z:vCorner.w);if(q>${f2(LAMP)}&&vCar.y<1.3){totalEmissiveRadiance*=0.;diffuseColor.rgb=vec3(.02)+.05*step(.62,dn(vCar*40.));}}\n#include <lights_physical_fragment>`,
      );
    else {
      // Creased metal has edges: the surface as it lies now, not as it was pressed. Paint cracks off along them.
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
if(vHurt>.04){vec3 q=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));float k=creased(vCar*1.6),h=creased(vCar.zxy*1.9+3.);normal=normalize(mix(normal,q,min(.9,vHurt*1.4))+vec3(k,h,0.)*.55*vHurt);}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
if(vHurt>.04){float bare=scraped(vCar,vHurt);diffuseColor.rgb=mix(diffuseColor.rgb*(1.-.22*vHurt),${kind === 'paint' ? 'vec3(.22,.215,.21)' : 'diffuseColor.rgb*.7'},bare*min(1.,vHurt*2.));roughnessFactor=mix(roughnessFactor,.62,vHurt*.7);}`,
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\n#ifdef USE_CLEARCOAT\nmaterial.clearcoat*=1.-.8*vHurt;\n#endif',
        );
    }
  };
  m.customProgramCacheKey = () => key + '|dent-' + kind;
  return m;
}
