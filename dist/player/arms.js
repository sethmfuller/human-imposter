// The player's arms in front of the eyes: the same skin and the same sleeves as on the body (human.js).
// sleeve() is pure and tested in tests/. Arms makes the hands that weapons, balls, rods and hoses are held with, and dresses all of them at once.
import * as THREE from '../vendor/three/three.module.min.js';
import { SKINS, CLOTHS } from './look.js';
import { CLOTH, WOVEN, below, plain, roll } from '../people/human.js';

const MODELLED = 0xd9a07c; // the skin the hands in models.js are painted with
// What a look shows of itself on the forearms. long: whether there is a sleeve down to the wrist; cuff: the colour of what looks out of it, or null;
// print: as in PRINTS; watch: whether there is room for it to be seen.
export function sleeve(l) {
  const colour = CLOTHS[l.topC][1],
    long = l.top !== 'tee',
    cuff = { hoodie: colour, shirt: colour, blazer: below(l) }[l.top] ?? null;
  return {
    skin: SKINS[l.skin][1],
    long,
    colour,
    cuff: long ? cuff : null,
    print: l.top === 'blazer' || l.top === 'jacket' ? 0 : l.print || 0,
    cloth: WOVEN[l.top],
    rough: l.top === 'jacket' ? 0.5 : 0.92,
    watch: l.extra === 'watch' && cuff === null,
  };
}
// Cloth with the pattern and the photograph the body wears. uv are metres around and along the arm.
function cloth(rib) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92 }),
    u = (m.u = { uP: { value: 0 }, uT: { value: new THREE.Vector3(8, 1, 1) }, uCloth: { value: plain } });
  m.defines.USE_UV = '';
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.fragmentShader =
      'uniform int uP;uniform vec3 uT;uniform sampler2D uCloth;vec3 weft=vec3(0.);\n' +
      s.fragmentShader
        .replace(
          '#include <map_fragment>',
          `{vec3 a=diffuseColor.rgb,c=a;float run=vUv.y,round=vUv.x,dark=step(.35,dot(a,vec3(.33)));weft=texture2D(uCloth,vUv*uT.x).rgb-.5;
 if(uP==1)c=mix(a,mix(vec3(.9),a*.25,dark),smoothstep(.45,.55,abs(fract(run*22.)*2.-1.)));
 if(uP==2){float h=smoothstep(.55,.62,abs(fract(run*16.)*2.-1.)),v=smoothstep(.55,.62,abs(fract(round*16.)*2.-1.));c=a*mix(1.,.45,h*.5+v*.5);}
 if(uP==5){vec2 g=vec2(run,round)*26.;g.x+=.5*step(1.,mod(g.y,2.));c=mix(a,vec3(.92,.84,.55),smoothstep(.26,.20,length(fract(g)-.5)));}
 ${rib ? 'c*=1.-.16*smoothstep(-.2,.9,sin(round*1500.))*(1.-smoothstep(.0008,.002,fwidth(round)));' : ''}
 diffuseColor.rgb=c*(1.+2.*weft.b*uT.z);}`,
        )
        .replace(
          '#include <normal_fragment_maps>',
          `#include <normal_fragment_maps>
{vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx);float d=dot(dx,r1);vec2 ux=dFdx(vUv),uy=dFdy(vUv);vec3 t=r1*ux.x+r2*uy.x,b=r1*ux.y+r2*uy.y;
 float k=inversesqrt(max(max(dot(t,t),dot(b,b)),1e-20))*sign(d);normal=normalize(normal+(t*weft.r+b*weft.g)*k*uT.y*1.5);}`,
        );
  };
  m.customProgramCacheKey = () => 'arm-cloth-' + rib;
  return m;
}
export class Arms {
  constructor() {
    this.now = null;
    this.skin = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58 });
    this.sleeve = cloth(false);
    this.cuff = cloth(true);
    this.case = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: 0.2, metalness: 0.95 });
    this.dial = new THREE.MeshStandardMaterial({ color: 0x14181d, roughness: 0.25 });
    this.strap = new THREE.MeshStandardMaterial({ color: 0x2a1c14, roughness: 0.6 });
    this.long = [];
    this.bare = [];
    this.cuffs = [];
    this.watches = [];
  }
  // A hand of models.js with its arm. left: whether it is the one with the watch.
  hand(H, left = false) {
    const g = new THREE.Group(),
      add = (geo, m, list) => {
        if (!geo) return;
        const q = new THREE.Mesh(geo, m);
        g.add(q);
        list?.push(q);
      };
    add(H.skin, this.skin);
    add(H.bare, this.skin, this.bare);
    add(H.short, this.sleeve, this.bare);
    add(H.cuff, this.cuff, this.cuffs);
    add(H.sleeve, this.sleeve, this.long);
    if (left) {
      const w = new THREE.Group(),
        round = (r, h, m, y) => {
          const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m);
          q.position.y = y;
          w.add(q);
        },
        band = new THREE.Mesh(new THREE.TorusGeometry(0.0268, 0.0042, 10, 32).scale(1, 0.86, 2), this.strap);
      w.add(band);
      round(0.0175, 0.009, this.case, 0.0255);
      round(0.0148, 0.0096, this.dial, 0.0256);
      w.position.set(...H.wrist.at);
      w.lookAt(w.position.clone().add(new THREE.Vector3(...H.wrist.dir)));
      g.add(w);
      this.watches.push(w);
    }
    if (this.now) this.show();
    return g;
  }
  show() {
    const s = this.now;
    for (const m of this.long) m.visible = s.long;
    for (const m of this.bare) m.visible = !s.long || s.cuff === null;
    for (const m of this.cuffs) m.visible = s.cuff !== null;
    for (const m of this.watches) m.visible = s.watch;
  }
  // Called by Wardrobe.dress() with what the body wears, disguise included.
  wear(l) {
    const s = (this.now = sleeve(l)),
      a = new THREE.Color(s.skin),
      b = new THREE.Color(MODELLED);
    this.skin.color.setRGB(a.r / b.r, a.g / b.g, a.b / b.b, THREE.LinearSRGBColorSpace);
    this.sleeve.color.set(s.colour);
    this.sleeve.roughness = s.rough;
    this.sleeve.u.uP.value = s.print;
    this.cuff.color.set(s.cuff ?? s.colour);
    this.show();
    return Promise.all([roll(s.cloth), roll(l.top === 'blazer' ? 'weave' : s.cloth)]).then(([t, q]) => {
      if (this.now !== s) return;
      this.sleeve.u.uCloth.value = t;
      this.sleeve.u.uT.value.set(...CLOTH[s.cloth]);
      this.cuff.u.uCloth.value = q;
      this.cuff.u.uT.value.set(...CLOTH[l.top === 'blazer' ? 'weave' : s.cloth]);
    });
  }
}
