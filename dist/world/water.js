// Rivers and pools: waves that travel with the current, the bed showing through where it is shallow, foam along the banks, wakes behind boats and rings of rain.
// What stands beside the water is mirrored by Post in gfx.js, which finds water by its alpha (below -6; wet streets stay above -4).
import * as THREE from '../vendor/three/three.module.min.js';

export const WAKES = [0, 1, 2].map(() => new THREE.Vector4(1e6, 1e6, 1, 0)); // boats: where they are (x, z) and which way they head
// A flat sheet of water. xs, zs: its lines; at(x, z) gives [x, z] of a point; deep(x, z): metres of water there, below zero under land; froth(x, z): how much a fall stirs it, 0 to 1.
export function sheet(us, vs, y, at, deep, froth = () => 0) {
  const P = [],
    D = [],
    F = [],
    I = [],
    n = vs.length;
  us.forEach((u, i) =>
    vs.forEach((v, j) => {
      const [x, z] = at(u, v);
      P.push(x, y, z);
      D.push(deep(x, z));
      F.push(froth(x, z));
      if (i && j) {
        const a = (i - 1) * n + j - 1,
          b = a + n;
        I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }),
  );
  // Every triangle must look up, whichever way the lines run.
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3];
    if ((P[b + 2] - P[a + 2]) * (P[c] - P[a]) - (P[b] - P[a]) * (P[c + 2] - P[a + 2]) < 0)
      [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]];
  }
  return { P, D, F, I };
}
export function sheetGeometry(...a) {
  const { P, D, F, I } = sheet(...a),
    g = new THREE.BufferGeometry(),
    n = P.length / 3,
    N = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) N[i * 3 + 1] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2), 2));
  g.setAttribute('aDepth', new THREE.Float32BufferAttribute(D, 1));
  g.setAttribute('aFroth', new THREE.Float32BufferAttribute(F, 1));
  g.setIndex(I);
  return g;
}

// deep, shallow: colours of the water and of the bed; flow: metres per second; rough: height of the waves.
export function waterMaterial(U, { deep, shallow, flow, rough = 1, clear = 0.8 }) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.05, metalness: 0 });
  m.userData.probe = 1.15;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, {
      uT: U.time,
      uRain: U.rain,
      uWake: { value: WAKES },
      uDeep: { value: new THREE.Color(deep) },
      uShallow: { value: new THREE.Color(shallow) },
      uFlow: { value: new THREE.Vector2(...flow) },
      uRough: { value: rough },
      uClear: { value: clear },
    });
    s.vertexShader =
      'attribute float aDepth,aFroth;varying float vDepth,vFroth;varying vec3 vW;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvDepth=aDepth;vFroth=aFroth;vW=(modelMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader =
      `varying float vDepth,vFroth;varying vec3 vW;uniform float uT,uRain,uRough,uClear;uniform vec4 uWake[3];uniform vec3 uDeep,uShallow;uniform vec2 uFlow;
  float w1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*3.);}
  float w2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(w1(i),w1(i+vec2(1.,0.)),f.x),mix(w1(i+vec2(0.,1.)),w1(i+1.),f.x),f.y);}
  // Which way value noise rises, exactly.
  vec2 wave(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=w1(i),b=w1(i+vec2(1.,0.)),c=w1(i+vec2(0.,1.)),e=w1(i+1.);return d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx);}
  vec2 rings(vec2 p){vec2 i=floor(p),f=fract(p)-.5;float r=w1(i),a=fract(uT*(.9+r*.5)+r*7.),l=length(f);return f/max(l,.02)*smoothstep(.10,0.,abs(l-a*.45))*(1.-a);}
  float foam=0.;vec2 slope=vec2(0.);\n` +
      s.fragmentShader
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
  {vec2 p=vW.xz,go=uFlow*uT;float far=length(vViewPosition);mat2 r=mat2(.80,.60,-.60,.80),r2=mat2(.28,.96,-.96,.28);
   // Five sizes of waves, each drifting its own way across the current. They fade before they get smaller than a pixel. The crests lie across the river.
   float px=max(length(dFdx(p)),length(dFdy(p)));mat2 m=mat2(1.);float len=9.,high=.044;
   for(int i=0;i<5;i++){vec2 q=m*(p-go*(.5+.16*float(i)))*vec2(1.,.62)/len+vec2(float(i)*7.3,uT*(.05+.09*float(i)));slope+=wave(q)*m*high*smoothstep(.55,.12,px/len);m=r*m;len*=.47;high*=1.2;}
   slope*=uRough*mix(.45,1.,smoothstep(0.,.8,vDepth));
   if(uRain>.01)slope+=(rings(p*2.5)+rings(p*2.1+4.7))*.15*uRain*smoothstep(38.,4.,far);
   // Boats: two crests that open behind them, and churned water in the middle.
   float churn=w2(r*p*2.3-go)*.42+w2(p*6.1+vec2(uT*.5,-uT*.3))*.33+w2(r2*p*15.+vec2(-uT*.4,uT*.6))*.25;
   for(int i=0;i<3;i++){vec2 d=p-uWake[i].xy,h=uWake[i].zw;float a=5.6-dot(d,h),b=dot(d,vec2(-h.y,h.x));if(a<-1.||a>46.||abs(b)>18.)continue;float age=exp(-max(a,0.)/15.),e=abs(b)-1.0-a*.26,crest=exp(-e*e*3.2)*age*smoothstep(-1.,1.,a);slope+=vec2(-h.y,h.x)*sign(b)*crest*cos(e*3.)*.26;foam=max(foam,crest*smoothstep(.40,.80,churn+crest*.12)*.85);foam=max(foam,smoothstep(1.9,.4,abs(b))*smoothstep(10.4,11.4,a)*exp(-max(a-11.,0.)/6.)*smoothstep(.32,.8,churn+.05)*.85);}
   // The bank: a thin line that breathes, broken up by the same churning.
   float lap=.10+.05*sin(uT*.8+w2(p*.35)*9.);foam=max(foam,smoothstep(lap+.10,lap-.06,vDepth)*smoothstep(.40,.78,churn)*.55);foam=max(foam,smoothstep(1.05-vFroth,1.35-vFroth,churn+.35*vFroth)*min(1.,vFroth*1.6)*.9);
   float see=exp(-max(vDepth,0.)*(3.4-uClear));vec3 bed=uShallow*(.72+.5*w2(p*1.7+slope*6.));diffuseColor.rgb=mix(uDeep*(.86+.28*w2(p*.09)),bed,see);
   foam=clamp(foam,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.84,.82),foam);}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.08,.22,smoothstep(12.,120.,length(vViewPosition))),.85,foam);',
        )
        // Real water shows 2% of the sky from above. A little more makes the waves readable. The same number is in Post's mirror.
        .replace(
          '#include <lights_physical_fragment>',
          '#include <lights_physical_fragment>\nmaterial.specularColor=vec3(.05)*(1.-foam*.8);',
        )
        .replace('#include <normal_fragment_maps>', 'normal=normalize(mat3(viewMatrix)*vec3(-slope.x,1.,-slope.y));')
        .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.a=-8.-4.*(1.-foam);');
  };
  m.customProgramCacheKey = () => 'river';
  return m;
}
