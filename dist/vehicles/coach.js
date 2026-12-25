// What makes a car look built instead of moulded: a cabin behind the glass, seams and road dirt on the paint.
// cabin() and panels() are pure and tested in tests/. lookInside() and coat() change the materials of glass and paint.
// Nothing here is geometry: the shader follows the line of sight through the window and finds the seats, the driver and the street beyond.
import { Vector2 } from '../vendor/three/three.module.min.js';
import { VEHICLES } from './models.js';

export const SEAT = 0.72; // metres from the front edge of the roof to the front seats, also in bodywork.js

// The room behind the windows, in the car's own metres: the glass runs from z0 (belt) to z1 (roof) in front and from z3 (belt) to z2 (roof) at the back.
export function cabin(type) {
  const s = VEHICLES[type];
  if (!s?.roof) return null;
  const at = (z) => {
      const c = s.cab;
      for (let i = 0; i < c.length - 1; i++)
        if (z <= c[i + 1][0]) {
          const t = (z - c[i][0]) / (c[i + 1][0] - c[i][0]);
          return c[i].map((v, k) => v + (c[i + 1][k] - v) * t);
        }
      return c.at(-1);
    },
    [z1, z2] = s.roof,
    a = at(z1),
    b = at(z2);
  return {
    z0: s.cab[0][0],
    z1,
    z2,
    z3: s.cab.at(-1)[0],
    belt: (a[3] + b[3]) / 2,
    roof: (a[4] + b[4]) / 2,
    low: a[1],
    high: (a[2] + b[2]) / 2,
  };
}
// Where the paint has seams: bonnet, boot (none on a pickup) and the end of the rear doors.
export function panels(type) {
  const s = VEHICLES[type];
  if (!s?.body || s.box) return null;
  return {
    hood: s.cab[0][0] - 0.03,
    boot: s.bed ? 99 : s.cab.at(-1)[0] + 0.03,
    half: s.W / 2,
    door: s.bed ? 99 : s.wb[1] - s.wr - 0.09,
  };
}
// The shaders get both as attributes that are the same for the whole car, so one material serves every type. Whatever lacks them is drawn as before.
export function fit(type, parts, THREE) {
  const all = (g, name, v) => {
      const n = g.attributes.position.count,
        a = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) a.set(v, i * 4);
      g.setAttribute(name, new THREE.BufferAttribute(a, 4));
    },
    c = cabin(type),
    p = panels(type);
  if (c) {
    all(parts.glass, 'aCabA', [c.z0, c.z1, c.z2, c.z3]);
    all(parts.glass, 'aCabB', [c.belt, c.roof, c.low, c.high]);
  }
  if (p) all(parts.paint, 'aSeam', [p.hood, p.boot, p.half, p.door]);
  return parts;
}

const CABIN_F = `
uniform float uSit,uTint;varying vec4 vCabA,vCabB;varying vec3 vCabP,vCabD,vCabW;varying float vSit;
vec3 cabTone,cabN;float cabT;
void slab(vec3 o,vec3 d,vec3 c,vec3 h,vec3 tone){vec3 a=(c-o)/d,b=abs(h/d),n=a-b,f=a+b;float t=max(max(n.x,n.y),n.z);if(t>0.&&t<min(min(f.x,f.y),f.z)&&t<cabT){cabT=t;cabTone=tone;cabN=-sign(d)*step(n.yzx,n.xyz)*step(n.zxy,n.xyz);}}
bool blob(vec3 o,vec3 d,vec3 c,vec3 r,vec3 tone){vec3 p=(o-c)/r,q=d/r;float a=dot(q,q),b=dot(p,q),k=b*b-a*(dot(p,p)-1.);if(k<0.)return false;float t=(-b-sqrt(k))/a;if(t<0.||t>cabT)return false;cabT=t;cabTone=tone;cabN=normalize((p+q*t)/r);return true;}
// A round rod from a to b, for arms.
void rod(vec3 o,vec3 d,vec3 a,vec3 b,float r,vec3 tone){vec3 u=b-a,q=o-a;float l=dot(u,u),m=dot(u,d),n=dot(u,q),A=l*dot(d,d)-m*m,B=l*dot(d,q)-n*m,C=l*dot(q,q)-n*n-r*r*l,h=B*B-A*C;if(h<0.)return;float t=(-B-sqrt(h))/A,y=n+t*m;if(t<0.||t>cabT||y<0.||y>l)return;cabT=t;cabTone=tone;cabN=normalize((q+d*t-u*y/l)/r);}
vec3 sleeve,palm;
void sitter(vec3 o,vec3 d,float x,float z,float y,float s){
 vec3 cloth=mix(vec3(.10,.13,.20),vec3(.42,.30,.24),fract(s*7.3));cloth=mix(cloth,vec3(.55,.55,.52),step(.7,fract(s*3.7)));sleeve=cloth;palm=mix(vec3(.62,.42,.30),vec3(.20,.11,.07),fract(s*5.1));
 blob(o,d,vec3(x,y-.10,z),vec3(.215,.33,.13),cloth);vec3 c=vec3(x,y+.29,z-.03);
 if(blob(o,d,c,vec3(.090,.128,.108),palm)){}
 blob(o,d,c+vec3(0.,.040,.034),vec3(.098,.108,.104),mix(vec3(.025,.018,.014),vec3(.22,.13,.06),fract(s*9.7)));
}
vec3 beyond(vec3 w){
#if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_CUBE_UV)
 return textureCubeUV(envMap,envMapRotation*w,.04).rgb*envMapIntensity;
#elif defined(USE_FOG)
 return fogColor*mix(.22,1.,smoothstep(-.08,.12,w.y));
#else
 return vec3(.3)*mix(.22,1.,smoothstep(-.08,.12,w.y));
#endif
}
vec3 throughGlass(){
 vec3 o=vCabP,d=normalize(vCabD),w=normalize(vCabW);d+=vec3(lessThan(abs(d),vec3(1e-4)))*2e-4;
 float belt=vCabB.x,roof=vCabB.y,half0=vCabB.z,H=roof-belt,ks=(half0-vCabB.w)/H,kf=(vCabA.y-vCabA.x)/H,kr=(vCabA.w-vCabA.z)/H,seat=vCabA.y+${SEAT.toFixed(2)};
 // Where the line of sight leaves the cabin again.
 float sx=d.x<0.?-1.:1.,v,t=1e3;int by=0;
 v=sx*d.x+ks*d.y;if(v>0.){t=(half0+ks*belt-sx*o.x-ks*o.y)/v;by=1;}
 v=-d.z+kf*d.y;if(v>0.){float q=(kf*belt-vCabA.x+o.z-kf*o.y)/v;if(q<t){t=q;by=2;}}
 v=d.z+kr*d.y;if(v>0.){float q=(kr*belt+vCabA.w-o.z-kr*o.y)/v;if(q<t){t=q;by=3;}}
 v=d.y>0.?(roof-.02-o.y)/d.y:(.40-o.y)/d.y;if(v<t){t=v;by=4;}
 t=max(t,0.);vec3 e=o+d*t,dark=vec3(.055,.056,.060),hue=vec3(fract(vCabA.x*7.31)),cloth=mix(vec3(.17,.17,.18),vec3(.50,.36,.24),step(.55,hue.x)),door=cloth*.55+.02;
 cabT=t;cabTone=by==4&&d.y>0.?vec3(.62,.60,.56):by==4?dark:e.y<belt?door:dark;cabN=by==4?vec3(0.,-sign(d.y),0.):vec3(-sx*float(by==1),.1,0.);
 float across=half0-ks*(e.y-belt)-abs(e.x),mid=(vCabA.y+vCabA.z)*.5+.02;bool open=by<4&&e.y>belt+.02&&e.y<roof-.055;
 if(by==1)open=open&&abs(e.z-mid)>.05&&e.z-vCabA.x-kf*(e.y-belt)>.09&&vCabA.w-e.z-kr*(e.y-belt)>.16;else open=open&&across>.06;
 float x=half0*.47;
 slab(o,d,vec3(0.,belt-.17,vCabA.y-.36),vec3(half0*.96,.205,.36),dark);slab(o,d,vec3(-x,belt+.045,vCabA.y-.20),vec3(.17,.035,.13),dark);
 for(float k=-1.;k<2.;k+=2.){slab(o,d,vec3(k*x,belt-.12,seat+.10),vec3(.235,.34,.06),cloth);slab(o,d,vec3(k*x,belt+.30,seat+.13),vec3(.115,.070,.04),cloth);}
 if(vCabA.z-seat>.55){slab(o,d,vec3(0.,belt-.10,vCabA.z+.02),vec3(half0*.88,.26,.07),cloth);slab(o,d,vec3(0.,belt-.01,vCabA.z+.36),vec3(half0*.95,.02,.32),dark);}
 slab(o,d,vec3(0.,roof-.105,vCabA.y+.04),vec3(.115,.028,.012),dark);
 float sit=vSit+uSit;if(sit>.5){sitter(o,d,-x,seat-.05,belt,fract(sit)+.13);
  // Both arms reach for the wheel.
  for(float k=-1.;k<2.;k+=2.){vec3 S=vec3(-x+k*.175,belt+.08,seat-.08),W=vec3(-x+k*.158,belt+.085,vCabA.y+.185),E=mix(S,W,.48)+vec3(k*.055,-.115,.02);rod(o,d,S,E,.047,sleeve);rod(o,d,E,W,.037,sleeve);blob(o,d,E,vec3(.047),sleeve);blob(o,d,W,vec3(.036,.045,.040),palm);}}if(sit>1.95)sitter(o,d,x,seat-.05,belt,fract(sit*1.7)+.41);
 // The steering wheel: a ring, tipped towards the driver.
 vec3 c=vec3(-x,belt+.02,vCabA.y+.20),n=vec3(0.,.42,.91);v=dot(d,n);float q=dot(c-o,n)/v;if(q>0.&&q<cabT){float r=length(o+d*q-c);if(abs(r-.172)<.015||(r<.17&&abs(o.y+d.y*q-c.y)<.02)){cabT=q;cabTone=dark*.6;cabN=n;}}
 vec3 tint=vec3(.80,.86,.83);if(o.z>mid)tint*=.80;
 if(open&&cabT>=t)return beyond(w)*tint*tint;
 vec3 at=o+d*cabT;float light=(.30+.70*smoothstep(belt-.45,roof-.1,at.y))*(.62+.38*cabN.y);
 vec3 glow=beyond(vec3(0.,1.,0.))*1.1+beyond(normalize(vec3(-w.x,.25,-w.z)))*1.1;glow=mix(glow,vec3(dot(glow,vec3(.3,.5,.2)))*vec3(1.06,1.,.93),.8); // daylight, less blue than the sky it comes from
 return cabTone*tint*light*glow;
}
`;
// sit: how many people are in the car, for a model that is not instanced; the part behind the point chooses what they look like.
export function lookInside(m, sit = { value: 0 }, key = 'cabin', tint = { value: 0 }) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r);
    s.uniforms.uSit = sit;
    s.uniforms.uTint = tint;
    s.vertexShader =
      'attribute vec4 aCabA,aCabB;attribute float aSit;varying vec4 vCabA,vCabB;varying vec3 vCabP,vCabD,vCabW;varying float vSit;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
mat4 cabM=modelMatrix;
#ifdef USE_INSTANCING
cabM=modelMatrix*instanceMatrix;
#endif
vCabA=aCabA;vCabB=aCabB;vSit=aSit;vCabP=position;vCabW=(cabM*vec4(position,1.)).xyz-cameraPosition;vCabD=transpose(mat3(cabM))*vCabW;`,
      );
    s.fragmentShader = s.fragmentShader.replace('void main() {', CABIN_F + 'void main() {').replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
if(vCabB.y>.1){diffuseColor.rgb*=.15;metalnessFactor=0.;float facing=clamp(dot(normalize(vViewPosition),normal),0.,1.);totalEmissiveRadiance+=throughGlass()*(1.-uTint)*(1.-pow(1.-facing,4.)*.85);}`,
    );
  };
  m.customProgramCacheKey = () => key;
  return m;
}
// muck: x is mud (-1 just washed, 0 as most cars, 1 all over), y how far back the foam reaches.
const NONE = { value: new Vector2(0, -99) };
export function coat(m, muck = NONE) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uMuck = muck;
    s.vertexShader =
      'attribute vec4 aSeam;varying vec4 vSeam;varying vec3 vPaintP,vPaintN;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvSeam=aSeam;vPaintP=position;vPaintN=normal;',
      );
    s.fragmentShader =
      `uniform vec2 uMuck;varying vec4 vSeam;varying vec3 vPaintP,vPaintN;float grime=0.;
float ph(vec3 p){p=fract(p*.3183+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float pn(vec3 p){vec3 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+1.),f.x),f.y),f.z);}
// A gap of 6 mm. Farther away it gets wider and fainter instead of flickering.
float gap(float d,float px){float w=max(.003,px*.6);return (1.-smoothstep(w,w+px,abs(d)))*min(1.,.0045/w);}
` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
if(vSeam.z>.1){vec3 p=vPaintP,n=normalize(vPaintN),dp=fwidth(p);float px=max(dp.x,max(dp.y,dp.z)),ax=abs(p.x),k=0.,top=smoothstep(.35,.6,n.y),side=smoothstep(.5,.75,abs(n.x));
 if(p.z<vSeam.x){k=max(k,gap(ax-vSeam.z*.80,px)*top);}
 if(p.z>vSeam.y){k=max(k,gap(ax-vSeam.z*.78,px)*top);k=max(k,gap(ax-vSeam.z*.78,px)*step(.6,n.z)*step(.62,p.y));}
 float reach=vSeam.w-.16*smoothstep(.62,.36,p.y);k=max(k,gap(p.z-reach,px)*side*step(.34,p.y));
 k=max(k,gap(p.y-.315,px)*side*.7);
 // The flap over the tank, on the right.
 if(p.x>0.&&side>.5&&vSeam.w<50.){vec2 q=abs(vec2(p.z-vSeam.w-.52,p.y-.80))-vec2(.055);k=max(k,gap(length(max(q,0.))+min(max(q.x,q.y),0.)-.025,px));}
 diffuseColor.rgb*=1.-.86*k;
 // Flakes of metal glint one by one close by; from the side the colour deepens.
 float face=clamp(dot(normalize(vViewPosition),normalize(vNormal)),0.,1.),near=1.-smoothstep(.0012,.0045,px);
 diffuseColor.rgb*=mix(.74,1.10,face)*(1.+near*.5*(ph(floor(p*620.)+floor(face*24.))-.5));
 // What the road throws up: most on the sills and behind the wheels.
 float dust=pn(p*vec3(3.,5.,3.))*.6+pn(p*13.)*.4,low=1.-smoothstep(.22,.74,p.y+(dust-.5)*.34);grime=(low*low*(.55+.45*dust)*.75*(1.-top)+top*.07*dust)*(1.+min(0.,uMuck.x));
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.098,.078),grime);
 // Mud climbs up from the sills, first in splashes and then all over.
 if(uMuck.x>.02){float m=uMuck.x,h=(p.y-.25)/1.15,c=clamp((m*1.55-h-.22+(dust-.5)*.95)*3.2,0.,1.),dot=smoothstep(.80-.24*m,.86-.24*m,pn(p*34.))*smoothstep(1.25*m+.25,.9*m,h);
  c=max(c*(.80+.2*pn(p*22.)),dot*.85);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.105,.062)*(.72+.5*pn(p*9.)),c);grime=max(grime,c);}
 if(p.z<uMuck.y){float f=smoothstep(.12,.46,pn(p*7.+vec3(0.,uMuck.y*.6,0.))*.65+pn(p*24.)*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.91,.94),f*.92);grime=max(grime,f*.8);}}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.95,grime);',
        )
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.clearcoat*=1.-min(1.,grime*1.5);',
        );
  };
  m.customProgramCacheKey = () => 'coat';
  return m;
}
