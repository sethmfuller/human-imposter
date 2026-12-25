// The shield: a thin net of light over the whole sky, held up by the tower in the base. When it falls, it cracks from the tower outwards.
import * as THREE from '../vendor/three/three.module.min.js';
import { TOWER, CAMPS } from '../buildings/base.js';
const FALL = 7; // seconds until the last piece is gone
export class Shield {
  constructor(E) {
    this.E = E;
    this.gone = 0;
    this.k = 1;
    const V =
      'varying vec3 vP;void main(){vP=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}';
    this.mat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        t: { value: 0 },
        k: { value: 1 },
        fall: { value: 0 },
        night: { value: 0 },
        from: { value: new THREE.Vector3(0, 0.2, -1) },
      },
      vertexShader: V,
      fragmentShader: `
   varying vec3 vP;uniform float t,k,fall,night;uniform vec3 from;
   float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
   // Distance to the edge of a hexagon, and which one it is.
   vec4 hex(vec2 p){vec2 r=vec2(1.,1.7320508),h=r*.5,a=mod(p,r)-h,b=mod(p-h,r)-h,g=dot(a,a)<dot(b,b)?a:b;vec2 q=abs(g);return vec4(.5-max(q.x,dot(q,normalize(r))),length(g),p-g);}
   void main(){vec3 d=normalize(vP);if(d.y<.015)discard;vec2 u=d.xz/(d.y+.42)*7.;vec4 H=hex(u);float id=h2(floor(H.zw*4.+.5)),line=smoothstep(.055,.0,H.x),wave=pow(.5+.5*sin(length(u-from.xz/(from.y+.42)*7.)*1.3-t*.7),10.),low=smoothstep(.015,.14,d.y)*(1.-.55*d.y);
    vec3 c=mix(vec3(.42,.34,1.),vec3(.35,.85,1.),id);float a=line*(.07+.30*wave)+.012+.05*wave*id;a*=mix(.75,.6,night);
    if(fall>0.){float far=acos(clamp(dot(d,normalize(from)),-1.,1.))/3.14159,at=far*.8+id*.18,x=(fall-at)*6.;float crack=smoothstep(-.7,0.,x)*(1.-smoothstep(.0,.9,x));c=mix(c,vec3(1.,.92,.78),crack);a=mix(a,(line*1.4+.22*step(.5,id)+.05),crack)*(1.-smoothstep(.35,1.,x));}
    gl_FragColor=vec4(c*a*k*low,1.);}`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(300, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2 + 0.05), this.mat);
    this.dome.frustumCulled = false;
    this.dome.renderOrder = -50;
    E.scene.add(this.dome);
    const c = CAMPS[1];
    this.at = new THREE.Vector3(c.ix * E.CELL + TOWER.x, TOWER.top, c.iz * E.CELL + TOWER.z);
    this.beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 1.1, 260, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x7d6bff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        fog: false,
      }),
    );
    this.beam.position.copy(this.at).y += 130;
    E.scene.add(this.beam);
  }
  fall() {
    if (!this.gone) {
      this.gone = 0.0001;
      this.E.sound('glass', 1);
      this.E.jolt(0.7);
    }
  }
  update(dt, cam, night, shown) {
    const up = this.E.war.shield,
      u = this.mat.uniforms;
    if (up && this.gone && !this.E.war.falling) this.gone = 0;
    if (this.gone && this.gone < 1) this.gone = Math.min(1, this.gone + dt / FALL);
    const on = shown && (up || this.gone > 0) && this.gone < 1;
    this.dome.visible = on;
    this.beam.visible = shown && up && !this.gone;
    if (!on) return;
    u.t.value += dt;
    u.night.value = night;
    u.fall.value = this.gone * 1.35;
    u.k.value += ((this.gone ? 1.6 : 1) - u.k.value) * Math.min(1, dt * 3);
    u.from.value.copy(this.at).sub(cam).normalize();
    this.beam.material.opacity = 0.16 + 0.07 * Math.sin(u.t.value * 2.3);
  }
}
