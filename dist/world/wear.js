// What years of traffic leave behind: worn wheel tracks, tarred cracks, patches and trenches, oil, skid marks, dirt in the gutter, chewing gum on the pavement and chipped paint.
// All of it is drawn by the surface's shader from its place in the city. Nothing here is a part, so nothing of it is saved or can break.
import * as THREE from '../vendor/three/three.module.min.js';

// Streets lie 54 m apart, the middle of one at x (or z) = 27, and are 12 m wide. The same in numbers for tests: how far a place is from the middle of its street, or null beside it.
export const PITCH = 54,
  SIDE = 6,
  LANE = 2.35,
  WHEEL = 0.78;
export function across(x, z) {
  const f = (v) => (((v % PITCH) + PITCH) % PITCH) - PITCH / 2,
    a = f(x),
    b = f(z),
    n = Math.abs(a) <= SIDE,
    e = Math.abs(b) <= SIDE;
  return n && e ? { crossing: true } : n ? { a, way: 'z' } : e ? { a: b, way: 'x' } : null;
}

const GRID = `
float wh(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float line(float d,float w,float px){return smoothstep(w+px,max(0.,w-px),abs(d))*w/(w+px*.5);}
// q: metres from the middle of the street and along it from the last crossing (0 to 54); id: which street, which stretch of it, which way it runs. Returns 0 beside the streets, 1 on one, 2 where two cross.
float street(vec2 p,out vec2 q,out vec3 id){vec2 k=floor(p/54.),f=p-k*54.-27.,b=floor((p-27.)/54.),s=p-27.-b*54.;float n=step(abs(f.x),6.1),e=step(abs(f.y),6.1);
 if(n>.5){q=vec2(f.x,s.y);id=vec3(k.x,b.y,1.);}else{q=vec2(f.y,s.x);id=vec3(k.y,b.x,2.);}return n+e;}
float tracks(float a){return smoothstep(.36,.08,abs(abs(abs(a)-${LANE.toFixed(2)})-${WHEEL.toFixed(2)}));}
`;
// c: colour of the clean surface, changed in place; returns how much smoother it has become.
export const ROAD =
  GRID +
  `
float roadWear(vec2 p,inout vec3 c,sampler2D t){
 vec3 n1=texture2D(t,p/23.).rgb,n2=texture2D(t,p/4.7+.21).rgb,n3=texture2D(t,p.yx/67.).rgb;float px=max(length(dFdx(p)),length(dFdy(p))),g=0.,seam=0.;vec2 q;vec3 id;float on=street(p,q,id);if(on<.5)return 0.;
 // Every stretch was laid in another year.
 float age=wh(id+.5);c*=on>1.5?.98:mix(.80,1.14,age);c*=.80+.26*n1.r+.14*n3.g;
 if(on<1.5){
  float a=q.x,s=q.y,end=min(s,54.-s),stop=smoothstep(22.,9.,end);
  // The trench of a pipe, filled with fresher asphalt.
  if(wh(id+3.1)>.5){float d=a-mix(-3.6,3.6,wh(id+4.7)),in_=smoothstep(.45+px,.45-px,abs(d))*step(8.,end);c*=1.-.36*in_;seam=max(seam,line(abs(d)-.45,.045,px)*step(8.,end));}
  // Patches, one in some of the squares of seven metres.
  {float j=floor(s/7.);vec3 o=vec3(id.x*3.+id.z*17.,id.y*5.,j);float h=wh(o+7.7);if(h>.40&&end>7.){vec2 half_=vec2(mix(.5,1.5,wh(o+1.3)),mix(.5,2.3,wh(o+2.9))),m=vec2(mix(-4.,4.,wh(o+5.3)),(j+.5)*7.+(wh(o+6.1)-.5)*2.),d=abs(vec2(a,s)-m)-half_;
   float e=max(d.x,d.y)+(n2.g-.5)*.10,in_=smoothstep(px,-px,e);c=mix(c,c*mix(.50,1.34,step(.78,h)*.75+wh(o+9.)*.25),in_);seam=max(seam*(1.-in_),line(e,.03,px)*.7);}}
  // Where wheels roll the stone is polished and dark; between them oil drips, most where cars wait.
  float tr=tracks(a),mid=smoothstep(.55,.0,abs(abs(a)-${LANE.toFixed(2)}));c*=1.-tr*(.16+.14*n1.g+.08*stop);g+=tr*.10;float oil=mid*(.08+.34*stop)*smoothstep(.36,.62,n2.r*.6+n1.b*.4);c*=1.-oil;g+=oil*.35;
  // Somebody braked late: two dark stripes before a crossing.
  {float k=step(27.,s);vec3 o=id+k*11.+21.;float side=k>.5?1.:-1.,h=wh(o);if(h>.45){float from=9.5+h*3.,len=4.+6.*wh(o+2.),d=abs(a*(id.z>1.5?-side:side)-${LANE.toFixed(2)}-(h-.7)*.5-(end-from)*(wh(o+4.)-.5)*.05);
   c*=1.-.46*smoothstep(.13+px,.07-px*.5,abs(d-${WHEEL.toFixed(2)}))*smoothstep(from-.2,from+.6,end)*smoothstep(from+len,from+len*.4,end)*(.55+.7*n2.r);}}
  // Parked cars leave spots.
  {vec2 r=vec2(s,a)/2.6,i=floor(r);vec3 o=vec3(i+id.xy*37.,id.z);if(wh(o)>.55&&abs(a)>2.6){vec2 d=(fract(r)-.5)*2.6-(vec2(wh(o+1.),wh(o+2.))-.5)*1.4;float w=.12+.34*wh(o+3.),k=smoothstep(w,w*.35,length(d)+(n2.g-.5)*.35);c*=1.-.42*k;g+=.22*k;}}
  // Dirt gathers along the kerb.
  float gut=smoothstep(4.7,6.,abs(a)+(n2.r-.5)*1.1);c=mix(c,c*vec3(.52,.45,.36),gut*.9);
  // Cracks across the street, and the seam between two lanes. Some were sealed with tar.
  {float j=floor(s/5.4);vec3 o=vec3(id.xy*7.+id.z*3.,j);float d=s-(j+.5)*5.4+(n1.g-.5)*3.2+(n2.g-.5)*.9+(n2.b-.5)*.35,h=wh(o+13.);if(h>.30)seam=max(seam,line(d,h>.6?.055:.018,px)*smoothstep(-6.+h*6.,-4.+h*6.,a*(h>.65?1.:-1.)+2.));}
  if(age>.35)seam=max(seam,line(a-.32+(n1.g-.5)*.5+(n2.g-.5)*.22,.032,px)*smoothstep(.40,.56,n1.r));
 }else{float j=wh(id+40.);seam=line(q.x+(n1.g-.5)*7.+(n2.g-.5)*1.2+j*4.-2.,.03,px)*step(.4,j);c*=1.-.13*smoothstep(.42,.62,n1.b*.5+n2.r*.5);}
 c*=1.-seam*.74;g+=seam*.36;return g;
}
`;
export const PAVE =
  GRID +
  `
float paveWear(vec2 p,inout vec3 c,sampler2D t){
 vec3 n1=texture2D(t,p/17.+.4).rgb,n2=texture2D(t,p/3.9).rgb;float px=max(length(dFdx(p)),length(dFdy(p)));c*=.84+.32*n1.r;
 // Trodden chewing gum, spilt drinks, and dirt washed towards the kerb.
 vec2 r=p/.55,i=floor(r);float h=wh(vec3(i,3.));if(h>.84){vec2 d=(fract(r)-.5)*.55-(vec2(wh(vec3(i,5.)),wh(vec3(i,6.)))-.5)*.4;float w=.018+.022*fract(h*37.);c*=1.-.42*smoothstep(w+px,w-px,length(d))*w/(w+px);}
 r=p/4.3;i=floor(r);h=wh(vec3(i,8.));if(h>.60){vec2 d=(fract(r)-.5)*4.3-(vec2(wh(vec3(i,9.)),wh(vec3(i,10.)))-.5)*2.;float w=.25+.6*fract(h*23.);c*=1.-.20*smoothstep(w,w*.6,length(d)+(n2.g-.5)*.9);}
 vec2 q=abs(p-floor(p/54.)*54.-27.);float k=min(q.x,q.y);c*=mix(vec3(1.),vec3(.80,.76,.70),smoothstep(7.1,6.1,k+(n2.r-.5)*1.2)*.8);return 0.;
}
`;
// Lines and crossings: the paint has chipped off where wheels roll, and the road shows through. Far away it only looks paler.
export function worn(m, stains) {
  m.alphaToCoverage = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.uStain = { value: stains };
    s.vertexShader =
      'varying vec2 vMark;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvMark=vec2(0.);\n#ifdef USE_INSTANCING\nvMark=(instanceMatrix*vec4(position,1.)).xz;\n#endif',
      );
    s.fragmentShader =
      'varying vec2 vMark;uniform sampler2D uStain;\n' +
      GRID +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `#include <color_fragment>
  {vec2 q;vec3 id;float on=street(vMark,q,id),px=max(length(dFdx(vMark)),length(dFdy(vMark))),near=smoothstep(.09,.02,px);vec3 a=texture2D(uStain,vMark/2.3).rgb,b=texture2D(uStain,vMark.yx/.71).rgb,w=texture2D(uStain,vMark/19.).rgb,d=texture2D(uStain,vMark/.19).rgb;
   float left=a.r*.18+b.b*.44+d.r*.38,gone=.40+.07*tracks(q.x)*step(on,1.5)+(w.r-.5)*.30;// Soft edges: the picture's samples share out a half worn pixel.
   float e=max(.03,fwidth(left)*.7);diffuseColor.a=smoothstep(gone*near-e,gone*near+e,left+(1.-near));if(diffuseColor.a<.05)discard;
   diffuseColor.rgb*=(.74+.34*w.g)*(.80+.24*a.r)*mix(1.-gone*.35,1.,near);diffuseColor.rgb*=1.-near*.40*smoothstep(gone+.09,gone,left);}`,
      );
  };
  m.customProgramCacheKey = () => 'worn';
  return m;
}
