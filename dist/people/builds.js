// What somebody's body is like: tall or short, slim or stout, young or old. Nothing here needs Three.js or the page.
// build() is worked out from who somebody is, so it is the same every time; carry() changes a pose for old and young; SHAPE and AGE are GLSL for resident.js.
import { J } from './poses.js';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)),
  { sin, abs, max } = Math;
const part = (seed, k) => {
  const v = sin(seed * 91.17 + k * 47.853) * 24634.6345;
  return v - Math.floor(v);
};
// Whether somebody without an entry in the census is old. One in seven.
export const aged = (seed) => part(seed, 9) < 0.14;
// belly, chest, hips, limbs: from slim (below zero) to stout. size: the whole body, 1 is 1.8 metres. pace: how fast they walk. age: 0 to 1, for what shows on the skin. cane: whether they walk with a stick.
export function build(seed, { kid = false, old = false, kit = false } = {}) {
  const r = (k) => part(seed, k);
  if (kid)
    return {
      belly: 0.1 + 0.55 * r(1) * r(1),
      chest: -0.6,
      hips: -0.3,
      limbs: -0.1 + 0.4 * r(1),
      size: 0.56 + 0.27 * r(2),
      pace: 0.95,
      age: 0,
      cane: false,
    };
  const g = clamp((r(1) + r(3) + r(4)) / 1.5 - 1, -1, 1),
    k = kit ? 0.4 : 1; // most people are neither slim nor stout
  return {
    belly: k * clamp(max(0, g * 1.35) + (old ? 0.28 : 0) + (r(5) > 0.82 ? 0.45 : 0), 0, 1.15),
    chest: k * clamp((r(6) - 0.5) * 1.6 - (old ? 0.35 : 0), -1, 1),
    hips: k * clamp((r(7) - 0.5) * 1.3 + g * 0.5, -1, 1),
    limbs: k * clamp(g * 1.1 - (old ? 0.25 : 0), -1, 1),
    size: old ? 0.95 : 1,
    pace: old ? 0.6 + 0.2 * r(8) : 1,
    age: old ? 0.65 + 0.35 * r(2) : 0,
    cane: old && r(10) < 0.45,
  };
}
// Skipping along, as children do now and then: 0 or 1.
export const skips = (seed, t) => (part(seed, 20 + Math.floor(t / 7 + seed)) > 0.55 ? 1 : 0);
// On top of a pose o. b: the build; ph: where in their step they are.
export function carry(o, b, { moving = false, kid = false, seed = 0, t = 0, ph = 0, free = true } = {}) {
  if (b.age > 0) {
    const a = b.age;
    o[J.lean] += 0.17 * a;
    o[J.nod] -= 0.13 * a;
    if (moving || free) {
      o[J.lK] += 0.16 * a;
      o[J.rK] += 0.16 * a;
      o[J.lP] += 0.08 * a;
      o[J.rP] += 0.08 * a;
      if (moving) {
        o[J.LP] *= 0.55;
        o[J.side] += sin(ph) * 0.03 * a;
      }
      // The stick goes forward with the opposite leg.
      if (b.cane && free) {
        o[J.RP] = 0.34 + (moving ? -sin(ph) * 0.2 : 0);
        o[J.RE] = 0.42;
        o[J.RR] = 0.12;
        o[J.RY] = 0;
      }
    }
  }
  if (kid && moving && free && skips(seed, t)) {
    const u = abs(sin(ph));
    o[J.drop] += u * 0.085;
    o[J.LP] += sin(ph) * 0.35;
    o[J.RP] -= sin(ph) * 0.35;
    o[J.lK] += 0.25 * u;
    o[J.rK] += 0.25 * u;
  }
  return o;
}
// The surface of the standing figure, moved before the bones bend it, so clothes go along. Needs armOf() of wardrobe.js.
export const SHAPE = `
 { float ax=abs(position.x),y=position.y,a=armOf(ax,y),t=1.-a,f=smoothstep(-.03,.05,position.z);
   float b=uBuild.x*t*smoothstep(.470,.575,y)*(1.-smoothstep(.600,.705,y));transformed.z+=b*(f*.046-(1.-f)*.010);transformed.x+=position.x*b*.26;
   float c=uBuild.y*t*smoothstep(.600,.690,y)*(1.-smoothstep(.730,.765,y));transformed.z+=c*(f-.35)*.020;transformed.x+=position.x*c*.05;
   float h=uBuild.z*t*smoothstep(.360,.470,y)*(1.-smoothstep(.530,.600,y));transformed.x+=position.x*h*.15;transformed.z+=(position.z+.02)*h*.12;
   float l=a*smoothstep(.500,.560,y)*(1.-smoothstep(.690,.720,y))+t*smoothstep(.100,.180,y)*(1.-smoothstep(.400,.470,y));transformed+=normal*uBuild.w*l*.0070; }
`;
// Lines on the forehead, under the eyes and beside the mouth, paler skin and grey brows. y, ax, e, c, face: as in a design's paint; R: the radius of an eye.
export const AGE = (lip, brow, R) => `
   if(uAge>0.){ float w=smoothstep(${(brow + 0.026).toFixed(4)},${(brow + 0.032).toFixed(4)},y)*(1.-smoothstep(${(brow + 0.052).toFixed(4)},${(brow + 0.06).toFixed(4)},y))*(1.-smoothstep(.040,.072,ax))*pow(.5+.5*cos((y+.0035*sin(ax*55.))*720.),5.);
     float r=length(e)/${R};w+=smoothstep(1.10,1.20,r)*(1.-smoothstep(1.55,1.85,r))*step(e.y,.004)*pow(.5+.5*cos(r*24.),4.);
     vec2 p=vec2(ax,y)-vec2(.020,${(lip + 0.03).toFixed(4)}),q=vec2(.030,-.034);float d=length(p-q*clamp(dot(p,q)/dot(q,q),0.,1.));w+=exp(-d*d*1.6e5);
     float grey=step(${(brow - 0.022).toFixed(4)},y)*(1.-step(${(brow + 0.026).toFixed(4)},y))*step(ax,.11)*(1.-gEye)*(1.-smoothstep(.02,.06,max(c.r,max(c.g,c.b))));
     float live=max(gSkin,.0)*uAge;c=mix(c,vec3(dot(c,vec3(.3,.5,.2)))*1.12,live*.34);c*=1.-.42*uAge*min(w,1.)*face;c=mix(c,vec3(.50,.50,.48),grey*face*uAge); }`;
