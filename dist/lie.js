// The lie of the land: how the city is bent. Everything that thinks (collision, traffic, people, saves) lives on straight streets in blocks of CELL metres; only what is drawn follows the real course of the streets.
// Every crossing is moved a few metres, and whatever lies between four crossings follows evenly. Straight walls stay straight that way, and neighbours keep touching, because every corner goes through the same sums.
// Pure: strain(), and Lie (lay(), shift(), at(), back(), look(), turn(), ray()). lieShaders() teaches every material, and `bend` moves camera and lights for as long as a picture is drawn.
import * as THREE from './three.module.min.js';
export const CELL=54,GRID=64; // GRID: crossings in the picture the shaders read; it repeats
const ease=t=>t*t*(3-2*t),mod=(a,n)=>((a%n)+n)%n,AHEAD=9;
const noise=(...v)=>{let h=0x811c9dc5;for(const k of v){h=Math.imul(h^(k|0),0x01000193);h^=h>>>13;h=Math.imul(h,0x5bd1e995)}h^=h>>>15;h=Math.imul(h,0x85ebca6b);return((h^(h>>>13))>>>0)/2147483648-1};
// Smooth numbers from -1 to 1, one hill about every `wide` crossings.
const wave=(s,x,z,wide,k)=>{x/=wide;z/=wide;const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),v=ease(z-j),n=(a,b)=>noise(s,i+a,j+b,k);return(n(0,0)*(1-u)+n(1,0)*u)*(1-v)+(n(0,1)*(1-u)+n(1,1)*u)*v};
export const WIDE=[[3.4,23],[1.8,5]]; // [how many crossings a bend is long, how many metres it goes to the side]

export class Lie{
 constructor(){this.map=new Map();this.k=1;this.lay(0)}
 // whole: [[i0, k0, i1, k1], ...], blocks that are one piece (a stadium, the embassy's hill): long walls stay straight there from end to end.
 lay(seed,whole=[]){
  this.seed=seed;this.map.clear();this.name=(this.no=(this.no||0)+1);
  // The even lean that comes closest to how the crossings of the piece would lie by themselves.
  this.whole=whole.map(([i0,k0,i1,k1])=>{const mx=(i0+i1+1)/2,mz=(k0+k1+1)/2,n=(i1-i0+2)*(k1-k0+2),s=[0,0],gx=[0,0],gz=[0,0];let xx=0,zz=0;
   for(let i=i0;i<=i1+1;i++)for(let k=k0;k<=k1+1;k++){const p=this.raw(i,k),u=i-mx,v=k-mz;xx+=u*u;zz+=v*v;for(const a of[0,1]){s[a]+=p[a]/n;gx[a]+=p[a]*u;gz[a]+=p[a]*v}}
   return{i0,k0,i1:i1+1,k1:k1+1,at:(i,k)=>[0,1].map(a=>s[a]+gx[a]/xx*(i-mx)+gz[a]/zz*(k-mz))}})
 }
 // How far crossing (I, K), the north-western corner of block I, K, is moved.
 raw(I,K){let x=0,z=0;WIDE.forEach(([w,m],i)=>{x+=wave(this.seed,I,K,w,91+i)*m;z+=wave(this.seed,I,K,w,97+i)*m});return[x,z]}
node(I,K){
  const key=I+','+K;let p=this.map.get(key);if(p)return p;if(this.map.size>40000)this.map.clear();p=this.raw(I,K);
  // Around such a piece the streets come round to it over a few blocks.
  for(const w of this.whole){const d=Math.hypot(Math.max(w.i0-I,0,I-w.i1),Math.max(w.k0-K,0,K-w.k1));if(d<4){const q=w.at(I,K),f=ease(d/4);p=[q[0]+(p[0]-q[0])*f,q[1]+(p[1]-q[1])*f]}}
  this.map.set(key,p);return p
 }
 // How far the drawing of a place is moved.
 shift(x,z){
  if(this.k<=0)return[0,0];const u=x/CELL+.5,v=z/CELL+.5,i=Math.floor(u),j=Math.floor(v),a=u-i,b=v-j,A=this.node(i,j),B=this.node(i+1,j),C=this.node(i,j+1),D=this.node(i+1,j+1),m=n=>((A[n]*(1-a)+B[n]*a)*(1-b)+(C[n]*(1-a)+D[n]*a)*b)*this.k;return[m(0),m(1)]
 }
 at(x,z){const[a,b]=this.shift(x,z);return[x+a,z+b]}
 // The place whose drawing is at (x, z).
 back(x,z){let p=x,q=z;for(let i=0;i<7;i++){const[a,b]=this.at(p,q),e=x-a,f=z-b;p+=e;q+=f;if(e*e+f*f<1e-8)break}return[p,q]}
 // Which way a direction points in the drawing, seen from (x, z): looks `far` metres ahead.
 look(x,z,dx,dz,far=AHEAD){const l=Math.hypot(dx,dz);if(l<1e-6)return[dx,dz];const a=this.at(x,z),b=this.at(x+dx/l*far,z+dz/l*far),u=b[0]-a[0],v=b[1]-a[1],m=Math.hypot(u,v);return[u/m*l,v/m*l]}
 // By how much something at (x, z) that faces (dx, dz) is turned: an angle about the vertical.
 turn(x,z,dx=0,dz=-1,far){const[u,v]=this.look(x,z,dx,dz,far);return Math.atan2(dz*u-dx*v,dx*u+dz*v)}
 // Where a line of the picture that starts at o along d ends, if it would reach the point p in straight streets.
 along(o,d,p){const l=Math.hypot(p.x-o.x,p.z-o.z),[u,v]=this.look(o.x,o.z,d.x,d.z),h=Math.hypot(u,v)||1,[X,Z]=this.at(o.x,o.z),[x,z]=this.back(X+u/h*l,Z+v/h*l);return{x,y:p.y,z}}
 // A straight line in the picture, as places in the city: from o along d (unit vectors, as the camera has them in the city), a corner every `step` metres. [[x, y, z, metres so far], ...]
 ray(o,d,limit,step=6){
  const flat=Math.hypot(d.x,d.z),out=[[o.x,o.y,o.z,0]];if(this.k<=0||flat<.02||limit<step){out.push([o.x+d.x*limit,o.y+d.y*limit,o.z+d.z*limit,limit]);return out}
  const[u,v]=this.look(o.x,o.z,d.x,d.z),[X,Z]=this.at(o.x,o.z);for(let t=0;t<limit;){t=Math.min(limit,t+step);const[x,z]=this.back(X+u*t,Z+v*t);out.push([x,o.y+d.y*t,z,t])}return out
 }
}
export const lie=new Lie();
// The strongest bend in an area: how much the sides of its blocks are stretched or leant.
export function strain(L,r=20){let most=0;for(let i=-r;i<r;i++)for(let k=-r;k<r;k++){const a=L.node(i,k);for(const b of[L.node(i+1,k),L.node(i,k+1)])most=Math.max(most,Math.hypot(b[0]-a[0],b[1]-a[1])/CELL)}return most}

// ---------- Shaders ----------
// The crossings around the camera, for every material. (Not marked as a texture, or every material would keep a copy of its own.)
const DATA=new Float32Array(GRID*GRID*4),MAP=new THREE.DataTexture(DATA,GRID,GRID,THREE.RGBAFormat,THREE.FloatType);MAP.magFilter=MAP.minFilter=THREE.NearestFilter;MAP.needsUpdate=true;MAP.isTexture=false;
// Where the camera is in the city, and how strongly the land is bent.
const EYE=new Float32Array(4),HELD=2048; // HELD: what the player holds is drawn that far below itself, as a sign that it is already in its place
const PARS=`
#ifndef LIE_PARS
#define LIE_PARS
uniform sampler2D lieMap;
// Moves a place to where it is drawn; t: how directions along x and z come out there.
vec3 lain(vec3 w,out vec4 t){t=vec4(1.,0.,0.,1.);if(w.y<-${HELD/2}.){w.y+=${HELD}.;return w;}if(lieEye.w<=0.)return w;vec2 q=w.xz/${CELL}.+.5,i=floor(q),f=q-i;ivec2 a=ivec2(i);
 vec2 A=texelFetch(lieMap,a&${GRID-1},0).xy,B=texelFetch(lieMap,(a+ivec2(1,0))&${GRID-1},0).xy,C=texelFetch(lieMap,(a+ivec2(0,1))&${GRID-1},0).xy,D=texelFetch(lieMap,(a+1)&${GRID-1},0).xy;
 t+=vec4(mix(B-A,D-C,f.y),mix(C-A,D-B,f.x))*(lieEye.w/${CELL}.);w.xz+=mix(mix(A,B,f.x),mix(C,D,f.x),f.y)*lieEye.w;return w;}
vec4 lay(vec4 w){vec4 t;return vec4(lain(w.xyz,t),w.w);}
#endif
`;
export const LIE={lieMap:{value:MAP},lieEye:{value:EYE}};
// Where a material asks for the camera, it gets its place in the city, because everything it compares with that is in the city as well.
const LOGIC='\n#ifndef LIE_EYE\n#define LIE_EYE\nuniform vec4 lieEye;\n#define cameraPosition lieEye.xyz\n#endif\n';
export function lieShaders(){
 const C=THREE.ShaderChunk,swap=(k,a,b)=>{if(!C[k].includes(a))throw Error('Shader changed: '+k);C[k]=C[k].replace(a,b)};
 C.common=LOGIC+C.common;C.logdepthbuf_pars_vertex+=PARS;
 swap('worldpos_vertex','worldPosition = modelMatrix * worldPosition;','worldPosition = lay( modelMatrix * worldPosition );');
 // Normals lean with the walls they belong to.
 swap('defaultnormal_vertex','transformedNormal = normalMatrix * transformedNormal;',`transformedNormal = normalMatrix * transformedNormal;
 if(lieEye.w>0.){vec4 lt,lp=vec4(position,1.);
 #ifdef USE_INSTANCING
 lp=instanceMatrix*lp;
 #endif
 lain((modelMatrix*lp).xyz,lt);vec3 ln=(vec4(transformedNormal,0.)*viewMatrix).xyz;transformedNormal=mat3(viewMatrix)*vec3(ln.x*lt.w-ln.z*lt.y,ln.y*(lt.x*lt.w-lt.y*lt.z),ln.z*lt.x-ln.x*lt.z);}`);
 const sp=THREE.ShaderLib.sprite;if(!sp.vertexShader.includes('modelViewMatrix[ 3 ]'))throw Error('Shader changed: sprite');sp.vertexShader=sp.vertexShader.replace('modelViewMatrix[ 3 ]','viewMatrix*lay(modelMatrix[ 3 ])');
 for(const s of Object.values(THREE.ShaderLib))if(s.uniforms)Object.assign(s.uniforms,LIE);
 // What is out of view is decided by where things are drawn.
 const F=THREE.Frustum.prototype,seen=F.intersectsSphere,B=new THREE.Sphere();F.intersectsSphere=function(s){if(!bend.depth||lie.k<=0)return seen.call(this,s);const c=s.center;if(c.y<-HELD/2)return true;const[x,z]=lie.shift(c.x,c.z);B.center.set(c.x+x,c.y,c.z+z);B.radius=s.radius*1.3;return seen.call(this,B)}
}
// For materials with a shader of their own that is written for straight streets.
export function lieOwn(m){Object.assign(m.uniforms,LIE);m.vertexShader=LOGIC+PARS+m.vertexShader.replace(/projectionMatrix\*modelViewMatrix\*([^;]+);/g,'projectionMatrix*viewMatrix*lay(modelMatrix*$1);');m.fragmentShader=LOGIC+m.fragmentShader;return m}

class Bend{
 constructor(){this.depth=0;this.lights=[];this.m=new THREE.Matrix4();this.d=[0,0]}
 // The crossings for the 64 around the camera.
 fill(x,z){
  const I=Math.round(x/CELL),K=Math.round(z/CELL),key=lie.name+':'+I+','+K;if(key===this.key)return;this.key=key;const h=GRID/2;
  for(let k=K-h;k<K+h;k++)for(let i=I-h;i<I+h;i++){const p=lie.node(i,k),n=(mod(k,GRID)*GRID+mod(i,GRID))*4;DATA[n]=p[0];DATA[n+1]=p[1]}MAP.needsUpdate=true
 }
 // How far the view is turned, and where the camera is in the picture. In the city nothing moves: only the matrices of the camera and of what hangs on it change, until leave().
 enter(scene,camera){
  if(this.depth++)return;scene.updateMatrixWorld();if(!camera.parent)camera.updateMatrixWorld();const e=camera.matrixWorld.elements,x=e[12],z=e[14];EYE[0]=x;EYE[1]=e[13];EYE[2]=z;EYE[3]=lie.k;this.fill(x,z);this.scene=scene;this.cam=camera;this.auto=[scene.matrixWorldAutoUpdate,camera.matrixWorldAutoUpdate];
  if(lie.k<=0)return;scene.matrixWorldAutoUpdate=camera.matrixWorldAutoUpdate=false;
  // Straight up or down there is no direction to follow but that of the upper edge.
  const down=Math.hypot(e[8],e[10])<.02,a=down?lie.turn(x,z,e[4],e[6]):lie.turn(x,z,-e[8],-e[10]),[dx,dz]=this.d=lie.shift(x,z),M=this.m.makeRotationY(a);M.setPosition(x+dx-(M.elements[0]*x+M.elements[8]*z),0,z+dz-(M.elements[2]*x+M.elements[10]*z));
  camera.matrixWorld.premultiply(M);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();for(const c of camera.children)c.traverse(o=>{o.matrixWorld.premultiply(M);o.matrixWorld.elements[13]-=HELD});
  for(const o of scene.children)if(o.userData.eye){o.matrixWorld.elements[12]+=dx;o.matrixWorld.elements[14]+=dz}
  // A sun goes with the place it shines on, so that its shadows need not be drawn anew at every step.
  for(const l of this.lights){const E=l.matrixWorld.elements,T=l.target?.matrixWorld.elements||E,[x,z]=lie.shift(T[12],T[14]);E[12]+=x;E[14]+=z;if(T!==E){T[12]+=x;T[14]+=z}}
 }
 leave(){if(--this.depth)return;[this.scene.matrixWorldAutoUpdate,this.cam.matrixWorldAutoUpdate]=this.auto;if(lie.k>0)this.cam.updateMatrixWorld(true)}
}
export const bend=new Bend();
// Moves a place (x, y, z) to where the camera would have to see it if the streets were straight, for marks that are put on the screen by the camera's own matrices.
export function seen(v,camera){if(lie.k<=0)return v;const c=camera.position,e=camera.matrixWorld.elements,a=lie.turn(c.x,c.z,-e[8],-e[10]),[x,z]=lie.at(v.x,v.z),[X,Z]=lie.at(c.x,c.z),u=x-X,w=z-Z,s=Math.sin(-a),k=Math.cos(-a);v.x=c.x+u*k+w*s;v.z=c.z-u*s+w*k;return v}
