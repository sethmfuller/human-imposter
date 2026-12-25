// Fire behind the front of a fireplace, worked out per pixel on one flat opaque pane: brick at the back, logs, embers and slow flames.
// tongue() is pure and tested in tests/: how high the flames stand at a place across the grate. The shader repeats it.
import * as THREE from '../vendor/three/three.module.min.js';

// x across from -1 to 1, t in seconds. It wanders slowly; nothing about it blinks.
export const tongue = (x, t) =>
  Math.max(0, 1 - x * x) * (0.62 + 0.2 * Math.sin(x * 5.1 + t * 1.3) + 0.12 * Math.sin(x * 11.7 - t * 2.1));

const FIRE = `
float hH(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float hN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hH(i),hH(i+vec2(1.,0.)),f.x),mix(hH(i+vec2(0.,1.)),hH(i+1.),f.x),f.y);}
float hT(float x,float t){return max(0.,1.-x*x)*(.62+.20*sin(x*5.1+t*1.3)+.12*sin(x*11.7-t*2.1));}
// p in metres from the lower left corner, d the line of sight into the wall, s the size of the opening.
vec3 hearth(vec2 p,vec2 d,vec2 s,float t){
 vec2 b=p+d*.42;vec2 m=clamp(b,vec2(.03),s-.03);float side=step(.002,length(b-m));vec2 g=(side>.5?vec2(b.x*2.+b.y*.0,p.y):b)/vec2(.21,.075);g.x+=.5*floor(mod(g.y,2.));vec2 f=abs(fract(g)-.5);float mortar=max(smoothstep(.45,.49,f.x),smoothstep(.40,.47,f.y));
 float lit=exp(-length((m-vec2(s.x*.5,.14))/vec2(.55,.45))*1.7);vec3 col=mix(vec3(.16,.085,.06)*(.6+.6*hH(floor(g))),vec3(.10,.08,.07),mortar)*(.05+1.5*lit*vec3(1.5,.75,.35));col*=side>.5?.55:1.;
 for(int i=0;i<3;i++){float z=.30-float(i)*.09;vec2 q=p+d*z;q.x-=s.x*.5;float w=s.x*(.41-.03*float(i)),x=q.x/w,h=hT(x+float(i)*.13-.13,t+float(i)*7.)*s.y*(.86-.12*float(i)),y=q.y-.10;
  x+=(hN(vec2(q.x*9.,y*7.-t*1.6+float(i)*9.))-.5)*.5*smoothstep(0.,.3,y);h*=.72+.5*hN(vec2(q.x*13.+float(i)*5.,y*5.-t*2.2));
  float a=smoothstep(0.,.10,h-y)*smoothstep(-.02,.03,y)*(1.-smoothstep(.72,1.,abs(x)))*step(.02,h),k=clamp(y/max(h,.05),0.,1.);
  col=mix(col,mix(mix(vec3(2.1,1.45,.55),vec3(1.7,.62,.10),smoothstep(.05,.55,k)),vec3(.75,.14,.02),smoothstep(.5,1.,k)),a*(.88-.45*k));
  // Logs lie across the grate, charred, with embers in their cracks.
  float yy=q.y-.075-float(i)*.018+q.x*(i==1?.10:-.07),r=.052;if(abs(q.x)<w*1.05&&abs(yy)<r){float n=hN(vec2(q.x*16.,yy*60.)),e=smoothstep(.56,.80,hN(vec2(q.x*22.+float(i)*4.,yy*30.)))*(.75+.25*sin(t*.9+q.x*9.));col=mix(vec3(.05,.035,.03)*(.5+n)*(1.2-abs(yy)/r),vec3(1.5,.38,.05),e*.8)+vec3(.22,.08,.02)*smoothstep(0.,r,yy);}}
 {vec2 q=p+d*.12;if(q.y<.05)col=mix(vec3(.07,.06,.055),vec3(1.1,.26,.04),smoothstep(.55,.8,hN(q*vec2(26.,40.)))*.7*smoothstep(s.x*.42,s.x*.2,abs(q.x-s.x*.5)));}
 return col;
}
`;
// Goes on the geometry `pane` (faces +z). It writes no alpha of its own.
export function hearthMaterial(U) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0, envMapIntensity: 0.1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.hT0 = U.time;
    s.vertexShader =
      'varying vec3 hV;varying vec2 hP,hS;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
 hP=vec2(0.);hS=vec2(1.);hV=vec3(0.,0.,-1.);
 #ifdef USE_INSTANCING
 {vec3 sc=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz)),d=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
  hV=vec3(dot(d,instanceMatrix[0].xyz)/sc.x,dot(d,instanceMatrix[1].xyz)/sc.y,dot(d,instanceMatrix[2].xyz)/sc.z);hS=sc.xy;hP=(position.xy+.5)*sc.xy;}
 #endif`,
      );
    s.fragmentShader =
      'varying vec3 hV;varying vec2 hP,hS;uniform float hT0;\n' +
      FIRE +
      s.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `{vec3 v=normalize(hV);totalEmissiveRadiance+=hearth(hP,v.xy/max(-v.z,.3),hS,mod(hT0,5000.))*1.5;diffuseColor.rgb=vec3(.02);}`,
      );
  };
  m.customProgramCacheKey = () => 'hearth';
  return m;
}
