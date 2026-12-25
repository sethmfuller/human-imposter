// The city after dark: every street lamp, headlight, tail light, siren, traffic signal and shop sign lights what is around it and glows in the damp air.
// Real lamps would each make every material slower. Instead the finished picture is lit: from the depth of a spot follow its place and which way it faces.
import * as THREE from '../vendor/three/three.module.min.js';
import { lie } from '../world/lie.js';

export const MAX = 110,
  FAR = 150;
// A light: where it is, how far it reaches (r), its colour times its strength, how much it glows in the air, which way it shines, and the cosine of half its cone (-1: all round).
export const light = (x, y, z, r, color, power, haze = 0, dir = null, cone = -1) => ({
  x,
  y,
  z,
  r,
  color,
  power,
  haze,
  dx: dir ? dir[0] : 0,
  dy: dir ? dir[1] : -1,
  dz: dir ? dir[2] : 0,
  cone,
});
// Which lights are worth drawing: the nearest in front of the camera, each with `k`, its strength. The last ones fade, so that none ever pops in or out. Small ones are left out sooner.
// eye: place and direction of the camera. A light far behind it cannot be seen, unless its circle reaches into the view.
export function choose(list, eye, max = MAX) {
  const near = [];
  for (const l of list) {
    const x = l.x - eye.x,
      y = l.y - eye.y,
      z = l.z - eye.z,
      d = Math.hypot(x, y, z);
    if (d > Math.min(FAR, l.r * 9) + l.r || x * eye.dx + y * eye.dy + z * eye.dz < -l.r) continue;
    near.push({ l, d: Math.max(0, d - l.r) });
  }
  near.sort((a, b) => a.d - b.d);
  const edge = near.length > max ? Math.min(FAR, near[max].d) : FAR;
  return near
    .slice(0, max)
    .map(({ l, d }) => ({ l, k: Math.max(0, Math.min(1, (Math.min(edge, l.r * 9) - d) / 12)) }))
    .filter((o) => o.k > 0);
}
// What a car shines with. yaw: vehicles face -z. blink: which half of the siren is on.
export function carLights(
  c,
  L,
  out = [],
  { brake = false, siren = false, blink = 0, lamps = { front: 2, rear: 2 } } = {},
) {
  const sx = -Math.sin(c.yaw),
    sz = -Math.cos(c.yaw),
    y = (c.y || 0) + 0.72,
    f = L / 2 + 0.1;
  if (lamps.front)
    out.push(
      light(
        c.x + sx * f,
        y,
        c.z + sz * f,
        34,
        0xfff0d2,
        6.5 * lamps.front,
        0.16,
        [sx * 0.985, -0.17, sz * 0.985],
        0.84,
      ),
    );
  if (lamps.rear)
    out.push(
      light(c.x - sx * (f + 0.15), y + 0.1, c.z - sz * (f + 0.15), brake ? 8 : 5, 0xff2212, brake ? 8 : 3.5, 0.12),
    );
  if (siren)
    out.push(
      light(
        c.x - sz * (blink ? 0.5 : -0.5),
        (c.y || 0) + 1.9,
        c.z + sx * (blink ? 0.5 : -0.5),
        19,
        blink ? 0x2a55ff : 0xff2010,
        11,
        0.35,
      ),
    );
  return out;
}

const V = `attribute vec4 aAt,aCol,aDir;uniform mat4 V,P;varying vec4 vAt,vCol,vDir;varying vec2 vUv;
void main(){vec3 c=(V*vec4(aAt.xyz,1.)).xyz;float r=aAt.w,d=-c.z;vAt=vec4(c,r);vCol=aCol;vDir=vec4(mat3(V)*aDir.xyz,aDir.w);vec2 lo=vec2(-1.),hi=vec2(1.);
 // A rectangle around the ball of light, or the whole picture once the camera is in it.
 if(d>r*1.05+.2){vec2 s=vec2(P[0][0],P[1][1]),a=(c.xy-r)*s,b=(c.xy+r)*s;lo=max(lo,min(a/(d-r),a/(d+r)));hi=min(hi,max(b/(d-r),b/(d+r)));}
 vec2 p=mix(lo,hi,position.xy);if(lo.x>=hi.x||lo.y>=hi.y||d<-r)p=vec2(2.);vUv=p*.5+.5;gl_Position=vec4(p,0.,1.);}`;
const HEAD = `varying vec4 vAt,vCol,vDir;varying vec2 vUv;uniform sampler2D tD;uniform mat4 iP;uniform vec2 px;uniform float wet;uniform vec3 up;
vec3 vp(vec2 u){u=(floor(u/px+.25)+.5)*px;vec4 p=iP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
float fall(float q){float e=max(0.,1.-q*q);return e*e/(1.+q*q*9.);}
float cone(vec3 to){return vDir.w<-.99?1.:smoothstep(vDir.w,mix(vDir.w,1.,.55),dot(to,vDir.xyz));}
`;
// How much light falls on every spot. The picture is multiplied by it later, so things keep their own colours.
const LIT =
  HEAD +
  `void main(){vec3 p=vp(vUv),d=vAt.xyz-p;float l=length(d);if(l>vAt.w)discard;d/=max(l,.01);
 vec3 a=vp(vUv+vec2(px.x,0.))-p,b=p-vp(vUv-vec2(px.x,0.)),c=vp(vUv+vec2(0.,px.y))-p,e=p-vp(vUv-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
 gl_FragColor=vec4(vCol.rgb*clamp((dot(n,d)+.10)/1.10,0.,1.)*fall(l/vAt.w)*cone(-d),1.);}`;
// The glow in the air between the camera and what is behind it, and the glint of the lamp on a wet street.
const AIR =
  HEAD +
  `void main(){vec3 p=vp(vUv),v=normalize(p);float far=length(p),b=dot(v,vAt.xyz),h=b*b-dot(vAt.xyz,vAt.xyz)+vAt.w*vAt.w;if(h<=0.)discard;h=sqrt(h);float s=max(0.,b-h),e=min(far,b+h);if(e<=s)discard;
 vec2 g=mod(floor(gl_FragCoord.xy),4.);float j=fract((g.x*5.+g.y*7.+mod(g.x*g.y,3.)*2.)/16.),w=(e-s)/12.,sum=0.;
 for(int i=0;i<12;i++){vec3 o=v*(s+(float(i)+j)*w)-vAt.xyz;float l=length(o),q=l/vAt.w;float f=max(0.,1.-q);sum+=f*f*f/(1.+q*q*150.)*cone(o/max(l,.01));}
 float air=sum*w/vAt.w*vCol.a*.42;
 if(wet>.01&&far<70.){vec3 d=vAt.xyz-p;float l=length(d);if(l<vAt.w){d/=l;vec3 m=normalize(d-v);air+=wet*pow(max(0.,dot(m,up)),140.)*fall(l/vAt.w)*.5*cone(-d);}}
 gl_FragColor=vec4(vCol.rgb*air,1.);}`;

export class NightLights {
  constructor() {
    const g = (this.geo = new THREE.InstancedBufferGeometry()),
      at = (this.at = {});
    g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const k of ['aAt', 'aCol', 'aDir']) {
      at[k] = new THREE.InstancedBufferAttribute(new Float32Array(MAX * 4), 4);
      at[k].setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, at[k]);
    }
    this.uniforms = {
      tD: { value: null },
      V: { value: new THREE.Matrix4() },
      P: { value: new THREE.Matrix4() },
      iP: { value: new THREE.Matrix4() },
      px: { value: new THREE.Vector2() },
      wet: { value: 0 },
      up: { value: new THREE.Vector3() },
    };
    const mk = (f) =>
      new THREE.ShaderMaterial({
        vertexShader: V,
        fragmentShader: f,
        uniforms: this.uniforms,
        depthTest: false,
        depthWrite: false,
        transparent: true,
        blending: THREE.CustomBlending,
        blendSrc: THREE.OneFactor,
        blendDst: THREE.OneFactor,
        blendEquation: THREE.AddEquation,
      });
    this.lit = mk(LIT);
    this.air = mk(AIR);
    this.mesh = new THREE.Mesh(g, this.lit);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
    this.cam = new THREE.Camera();
    this.colour = new THREE.Color();
    this.black = new THREE.Color(0);
    this.old = new THREE.Color();
    // The first picture draws one lamp without any light, so that the shaders are ready before the evening.
    this.warm = false;
    this.tL = this.tH = null;
  }
  size(w, h) {
    if (this.w === w && this.h === h) return;
    this.w = w;
    this.h = h;
    this.tL?.dispose();
    this.tH?.dispose();
    const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false };
    this.tL = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), o);
    this.tH = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(h / 2), o);
  }
  // list: from choose(). Returns whether there is anything to add to the picture.
  render(r, depth, camera, w, h, list, power, wet = 0) {
    const on = list.length > 0 && power > 0.01;
    if (!on && this.warm) return false;
    this.size(w, h);
    const { aAt, aCol, aDir } = this.at;
    let n = 0;
    for (const { l, k } of on ? list : []) {
      const c = this.colour.set(l.color),
        s = l.power * k * power,
        [x, z] = lie.at(l.x, l.z),
        [dx, dz] = lie.look(l.x, l.z, l.dx, l.dz, 2);
      aAt.setXYZW(n, x, l.y + lie.up(l.x, l.z, l.y), z, l.r);
      aCol.setXYZW(n, c.r * s, c.g * s, c.b * s, l.haze);
      aDir.setXYZW(n, dx, l.dy, dz, l.cone);
      n++;
    }
    if (!on) {
      aAt.setXYZW(0, 0, 0, 0, 1);
      aCol.setXYZW(0, 0, 0, 0, 0);
      n = 1;
    }
    this.warm = true;
    for (const a of [aAt, aCol, aDir]) a.needsUpdate = true;
    this.geo.instanceCount = n;
    const u = this.uniforms;
    u.tD.value = depth;
    u.V.value.copy(camera.matrixWorldInverse);
    u.P.value.copy(camera.projectionMatrix);
    u.iP.value.copy(camera.projectionMatrixInverse);
    u.px.value.set(1 / w, 1 / h);
    u.wet.value = wet;
    u.up.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse);
    r.getClearColor(this.old);
    const alpha = r.getClearAlpha();
    r.setClearColor(this.black, 0);
    for (const [m, t] of [
      [this.lit, this.tL],
      [this.air, this.tH],
    ]) {
      this.mesh.material = m;
      r.setRenderTarget(t);
      r.clear(true, false, false);
      r.render(this.scene, this.cam);
    }
    r.setClearColor(this.old, alpha);
    return on;
  }
}
