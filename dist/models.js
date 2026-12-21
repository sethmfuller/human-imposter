// Procedural models: lofted vehicles, jointed people, dogs and foliage. Vehicles face -z; residents face +z.
import * as THREE from './three.module.min.js';

// ---------- Geometry helpers ----------
export function merge(list){ // [{g, m?:Matrix4, c?:hex}] -> one non-indexed geometry (vertex colours when any c is given)
 let n=0;const parts=list.map(({g,m,c})=>{let q=g.index?g.toNonIndexed():g.clone();if(m){q.applyMatrix4(m);if(m.determinant()<0){const p=q.attributes.position,no=q.attributes.normal;for(let i=0;i<p.count;i+=3)for(const a of[p,no])for(let k=0;k<3;k++){const t=a.array[(i+1)*3+k];a.array[(i+1)*3+k]=a.array[(i+2)*3+k];a.array[(i+2)*3+k]=t}}}n+=q.attributes.position.count;return{q,c}});
 const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=list.some(l=>l.c!==undefined)?new Float32Array(n*3):null,cc=new THREE.Color();let o=0;
 for(const{q,c}of parts){const k=q.attributes.position.count;pos.set(q.attributes.position.array,o*3);nor.set(q.attributes.normal.array,o*3);if(q.attributes.uv)uv.set(q.attributes.uv.array,o*2);if(col){cc.set(c??0xffffff);for(let i=0;i<k;i++){col[(o+i)*3]=cc.r;col[(o+i)*3+1]=cc.g;col[(o+i)*3+2]=cc.b}}o+=k;q.dispose()}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('normal',new THREE.BufferAttribute(nor,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));if(col)g.setAttribute('color',new THREE.BufferAttribute(col,3));return g
}
// Smooth shading across gentle bends, hard edges across sharp ones.
function crease(geom,deg){
 const g=geom.index?geom.toNonIndexed():geom,p=g.attributes.position,n=p.count,fn=[],by=new Map(),a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3(),lim=Math.cos(deg*Math.PI/180);
 const key=i=>Math.round(p.getX(i)*2e3)+','+Math.round(p.getY(i)*2e3)+','+Math.round(p.getZ(i)*2e3);
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const f=b.sub(a).cross(c.sub(a)).clone(),ar=f.length();fn.push({n:f.normalize(),ar});for(let k=0;k<3;k++){const q=key(i+k);if(!by.has(q))by.set(q,[]);by.get(q).push(i/3)}}
 const out=new Float32Array(n*3),s=new THREE.Vector3();for(let i=0;i<n;i++){const me=fn[Math.floor(i/3)];s.set(0,0,0);for(const f of by.get(key(i)))if(fn[f].n.dot(me.n)>lim)s.addScaledVector(fn[f].n,fn[f].ar);if(s.lengthSq()<1e-12)s.copy(me.n);s.normalize();out.set([s.x,s.y,s.z],i*3)}
 g.setAttribute('normal',new THREE.BufferAttribute(out,3));return g
}
// Skin a list of equal-length rings (each an array of [x,y,z]) and cap both ends.
function skin(rings,deg=40){
 const pos=[],uv=[],idx=[],m=rings[0].length;rings.forEach((r,j)=>r.forEach((p,i)=>{pos.push(...p);uv.push(i/m,j/rings.length)}));
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<m;i++){const a=j*m+i,b=j*m+(i+1)%m;idx.push(a,b,a+m,b,b+m,a+m)}
 for(const[j,f]of[[0,1],[rings.length-1,0]]){const c=pos.length/3,s=[0,0,0];rings[j].forEach(p=>p.forEach((v,k)=>s[k]+=v/m));pos.push(...s);uv.push(.5,.5);for(let i=0;i<m;i++){const a=j*m+i,b=j*m+(i+1)%m;f?idx.push(c,b,a):idx.push(c,a,b)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);
 // Orient outward: a closed skin must enclose positive volume.
 let v=0;for(let i=0;i<idx.length;i+=3){const[a,b,c]=[idx[i],idx[i+1],idx[i+2]].map(q=>[pos[q*3],pos[q*3+1],pos[q*3+2]]);v+=a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])}
 if(v<0){for(let i=0;i<idx.length;i+=3){const t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t}g.setIndex(idx)}
 return crease(g,deg)
}
const limb=(rings,seg=9,deg=80)=>skin(rings.map(([y,rx,rz=rx,cz=0,cx=0])=>Array.from({length:seg},(_,i)=>{const a=i/seg*Math.PI*2;return[cx+Math.cos(a)*rx,y,cz+Math.sin(a)*rz]})),deg);
const M=(x,y,z,sx=1,sy=1,sz=1,rx=0,ry=0,rz=0)=>new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),new THREE.Vector3(sx,sy,sz));
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,20),SPH=new THREE.SphereGeometry(.5,10,8);

// ---------- Vehicles ----------
// Body station: [z, half width, bottom, top]. Cabin station: [z, half width at belt, half width at top, belt, top].
const bodyRing=([z,w,y0,y2])=>{const h=y2-y0,s=[[.80,0],[.965,.09],[1,.34],[.995,.62],[.955,.86],[.84,.97],[.45,1.012]];return[...s.map(([a,b])=>[w*a,y0+h*b,z]),...s.slice().reverse().map(([a,b])=>[-w*a,y0+h*b,z])]};
const cabRing=([z,w,t,y0,y1])=>[[w,y0,z],[(w+t)/2+.012,(y0+y1)/2,z],[t,y1,z],[t*.5,y1+.015,z],[-t*.5,y1+.015,z],[-t,y1,z],[-(w+t)/2-.012,(y0+y1)/2,z],[-w,y0,z]];
const SEDAN={L:4.55,W:1.84,H:1.47,wb:[-1.38,1.40],wr:.335,body:[[-2.27,.66,.36,.60],[-2.20,.80,.25,.70],[-2.0,.875,.19,.77],[-1.4,.91,.18,.86],[-.72,.92,.18,.945],[.4,.92,.18,.965],[1.4,.915,.18,.985],[1.95,.885,.20,.985],[2.18,.83,.27,.95],[2.27,.74,.36,.82]],cab:[[-.98,.78,.74,.92,.94],[-.12,.80,.62,.94,1.405],[.35,.80,.63,.95,1.445],[.92,.80,.62,.96,1.40],[1.74,.76,.70,.96,.985]],roof:[-.10,.90]};
const HATCH={L:4.1,W:1.78,H:1.53,wb:[-1.25,1.25],wr:.325,body:[[-2.03,.66,.36,.64],[-1.96,.80,.25,.76],[-1.7,.87,.19,.84],[-1.1,.89,.18,.93],[-.6,.89,.18,.98],[1.3,.89,.18,1.02],[1.85,.87,.20,1.02],[2.03,.80,.30,.96]],cab:[[-1.0,.77,.72,.92,.96],[-.22,.78,.62,.97,1.46],[.4,.78,.63,.98,1.51],[1.35,.78,.62,1.0,1.46],[1.88,.76,.68,1.0,1.04]],roof:[-.18,1.38]};
const SUV={L:4.75,W:1.94,H:1.80,wb:[-1.44,1.46],wr:.385,body:[[-2.37,.74,.44,.84],[-2.30,.88,.32,.98],[-2.0,.95,.27,1.05],[-1.0,.97,.26,1.12],[1.6,.97,.26,1.16],[2.2,.95,.28,1.16],[2.37,.88,.38,1.08]],cab:[[-1.12,.86,.82,1.08,1.12],[-.38,.87,.72,1.12,1.70],[.4,.87,.73,1.13,1.76],[1.75,.87,.72,1.14,1.72],[2.22,.85,.78,1.14,1.2]],roof:[-.34,1.78],rails:1};
const PICKUP={L:5.3,W:1.96,H:1.80,wb:[-1.65,1.62],wr:.395,body:[[-2.65,.74,.46,.88],[-2.57,.90,.34,1.0],[-2.2,.96,.29,1.06],[-1.2,.97,.28,1.12],[.75,.97,.28,1.14],[2.5,.96,.30,1.14],[2.64,.93,.38,1.12]],cab:[[-1.36,.86,.82,1.08,1.12],[-.66,.87,.72,1.12,1.70],[-.1,.87,.73,1.13,1.76],[.55,.87,.72,1.14,1.72],[.80,.86,.80,1.14,1.2]],roof:[-.62,.58],bed:1};
const VAN={L:5.3,W:2.0,H:2.35,wb:[-1.7,1.6],wr:.36,body:[[-2.65,.78,.42,.90],[-2.56,.93,.30,1.04],[-2.2,.985,.24,1.14],[-1.75,.995,.24,1.22]],cab:[[-2.22,.90,.86,1.10,1.15],[-1.35,.93,.84,1.18,2.12],[-1.05,.93,.84,1.18,2.2]],box:[[-1.76,.995,.24,1.24],[-1.42,.995,.24,2.12],[-1.1,.995,.24,2.33],[2.45,.995,.24,2.35],[2.62,.97,.28,2.28],[2.65,.93,.32,2.2]]};
export const VEHICLES={sedan:SEDAN,hatch:HATCH,suv:SUV,pickup:PICKUP,van:VAN,taxi:{...SEDAN,taxi:1},police:{...SEDAN,police:1},truck:{L:7.4,W:2.3,H:3.2,truck:1,wb:[-2.5,2.0],wr:.46},bus:{L:10.6,W:2.5,H:3.05,bus:1,wb:[-3.3,2.9],wr:.48},fire:{L:8.2,W:2.4,H:3.1,fire:1,wb:[-2.7,2.3],wr:.5}};
export function buildVehicle(type){
 const s=VEHICLES[type],P=[],G=[],T=[],Lt=[],hw=s.W/2,hl=s.L/2;
 const box=(list,x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>list.push({g:BOX,m:M(x,y,z,a,b,c,rx,ry,rz),c:col}),cyl=(list,x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>list.push({g:CYL,m:M(x,y,z,a,b,c,rx,ry,rz),c:col});
 const strut=(list,a,b,w,d,col)=>{const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().sub(u).normalize());list.push({g:BOX,m:new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(.5),q,new THREE.Vector3(w,u.distanceTo(v),d)),c:col})};
 const wheels=(r,half,axles,tw=.23)=>{for(const z of axles)for(const k of[-1,1]){const x=k*(half-tw/2+.012);cyl(T,k*(half-.05),r+.035,z,r*2.32,.13,r*2.32,0x0b0c0d,0,0,Math.PI/2);cyl(T,x,r,z,r*2,tw,r*2,0x17181a,0,0,Math.PI/2);cyl(T,x+k*.012,r,z,r*1.42,tw,r*1.42,0x2c2f31,0,0,Math.PI/2);cyl(T,x+k*.02,r,z,r*1.30,tw,r*1.30,0x9a9ea0,0,0,Math.PI/2);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;box(T,x+k*(tw/2+.012),r+Math.cos(a+.63)*r*.40,z+Math.sin(a+.63)*r*.40,.02,r*.40,r*.24,0x26292b,a+.63)}cyl(T,x+k*.03,r,z,r*.32,tw,r*.32,0xc3c7c8,0,0,Math.PI/2)}};
 const front=(z,y,w,sz=.40)=>{for(const k of[-1,1]){box(Lt,k*w,y,z,sz,.13,.10,0xfff4dc);box(T,k*w,y,z+.025,sz+.05,.18,.10,0x15181a)}};
 const back=(z,y,w,sz=.34,h=.14)=>{for(const k of[-1,1])box(Lt,k*w,y,z,sz,h,.08,0xe01b14)};
 if(s.body&&!s.box){
  P.push({g:skin(s.body.map(bodyRing),34)});G.push({g:skin(s.cab.map(cabRing),30)});
  const[z0,z1]=s.roof,yAt=z=>{for(let i=0;i<s.cab.length-1;i++){const a=s.cab[i],b=s.cab[i+1];if(z<=b[0]){const t=(z-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t)}}return s.cab.at(-1)};
  P.push({g:skin([z0-.06,z0+.05,(z0+z1)/2,z1-.05,z1+.07].map((z,i)=>{const c=yAt(z),w=c[2]+.018,y=c[4];return[[w,y-.03,z],[w-.02,y+.018,z],[w*.6,y+.036,z],[-w*.6,y+.036,z],[-w+.02,y+.018,z],[-w,y-.03,z]]}),34)});
  const a=s.cab[0],b=yAt(z0),c=yAt(z1),d=s.cab.at(-1),bp=(z0+z1)/2+.02,mid=yAt(bp);
  for(const k of[-1,1]){strut(P,[k*(a[1]-.01),a[3]+.01,a[0]+.05],[k*(b[2]+.01),b[4]+.01,z0],.055,.07);strut(P,[k*(d[1]-.01),d[3]+.01,d[0]-.10],[k*(c[2]+.008),c[4]+.005,z1],.06,.16);strut(T,[k*(mid[1]+.006),mid[3],bp],[k*(mid[2]+.014),mid[4],bp],.03,.085,0x101214);
   box(T,k*(hw-.008),.60*s.H-.10,bp,.012,.52,.012,0x111315);box(T,k*(hw-.03),.60*s.H-.10,a[0]+.18,.03,.50,.012,0x111315);box(T,k*(hw-.008),mid[3]-.13,bp-.18,.035,.028,.16,0xa9adae);box(T,k*(hw-.03),mid[3]-.13,bp+.62,.06,.028,.16,0xa9adae);
   box(P,k*(hw+.05),a[3]+.10,a[0]+.42,.20,.13,.11);box(T,k*(hw+.05),a[3]+.10,a[0]+.482,.17,.10,.012,0x8fa0a8);
   box(T,k*(hw-.055),.235,0,.10,.10,s.wb[1]-s.wb[0]-.72,0x17191b)}
  const zf=s.body[1][0],yb=s.body[2][3];front(zf-.005,yb-.10,hw*.68);back(s.body.at(-2)[0]+.055,s.body.at(-2)[3]-.13,hw*.70);
  box(T,0,yb-.17,zf-.055,hw*.80,.15,.06,0x0d0f10);for(let i=0;i<4;i++)box(T,0,yb-.225+i*.036,zf-.088,hw*.78,.010,.012,0x8b9092);box(T,0,.32,zf-.02,hw*1.5,.15,.13,0x15171a);box(T,0,.34,-zf>hl-.2?s.body.at(-1)[0]-.03:hl-.05,hw*1.45,.17,.12,0x15171a);
  box(T,0,s.body.at(-1)[2]+.26,s.body.at(-1)[0]+.012,.46,.12,.02,0xe8e6dc);box(T,0,.42,s.body[0][0]-.03,.44,.11,.02,0xe8e6dc);for(const k of[-1,1])cyl(T,k*.52,.24,hl-.06,.07,.16,.07,0x9a9d9f,Math.PI/2);
  if(s.rails)for(const k of[-1,1])box(T,k*.62,1.85,.72,.035,.03,1.9,0x26292b);
  if(s.bed){box(T,0,1.146,1.62,1.62,.012,1.72,0x141618);for(const k of[-1,1])box(P,k*.90,1.17,1.62,.12,.08,1.84);box(P,0,1.17,2.55,1.7,.08,.10)}
  if(s.taxi){box(Lt,0,1.57,.32,.62,.16,.20,0xffe28a);box(T,0,1.49,.32,.70,.03,.26,0x111111);for(const k of[-1,1])for(let i=0;i<14;i++)box(T,k*(hw+.002),.80+(i%2)*.055,-.85+i*.17,.012,.055,.17,0x151515)}
  if(s.police){box(T,0,1.49,.3,1.02,.04,.30,0x111111);box(Lt,-.28,1.56,.3,.46,.11,.24,0xff2018);box(Lt,.28,1.56,.3,.46,.11,.24,0x2a5cff);for(const k of[-1,1])box(T,k*(hw-.002),.70,.30,.014,.44,2.0,0x15233c)}
 }else if(s.box){
  P.push({g:skin(s.box.map(bodyRing),34)},{g:skin(s.body.map(bodyRing),34)});G.push({g:skin(s.cab.map(cabRing),30)});
  for(const k of[-1,1]){box(P,k*(hw+.08),1.42,-1.62,.20,.24,.12);box(T,k*(hw-.004),1.2,-.35,.012,1.7,.012,0x151719);box(T,k*(hw-.004),1.2,1.0,.012,1.7,.012,0x151719);box(G,k*(hw-.03),1.66,-.95,.07,.62,.72);box(T,k*(hw-.06),.27,0,.12,.12,2.5,0x17191b)}
  front(-2.60,.80,.72);back(2.62,1.25,.86,.12,.44);box(T,0,.66,-2.66,1.0,.14,.06,0x0d0f10);box(T,0,.36,-2.57,1.75,.18,.16,0x17191b);box(T,0,.36,2.62,1.8,.17,.12,0x17191b);box(G,0,1.72,2.62,1.4,.62,.05);box(T,0,1.3,2.665,.014,1.8,.01,0x111315);box(T,0,.62,2.67,.46,.12,.02,0xe8e6dc)
 }else if(s.bus){
  const st=[[-5.28,1.10,.36,2.90],[-5.2,1.22,.32,2.99],[-4.9,1.25,.30,3.02],[4.9,1.25,.30,3.02],[5.2,1.22,.32,2.98],[5.28,1.12,.36,2.88]];P.push({g:skin(st.map(bodyRing),34)});
  for(const k of[-1,1]){box(G,k*1.236,1.92,.1,.05,1.02,9.6);for(let i=0;i<8;i++)box(T,k*1.25,1.92,-4.1+i*1.2,.045,1.04,.07,0x15181a);box(T,k*1.24,.42,0,.05,.16,9.8,0x202427);box(T,k*1.252,1.16,0,.02,.10,10,0xf2f0e6);box(T,k*1.42,2.1,-5.05,.12,.42,.2,0x15181a)}
  for(const z of[-4.2,.2]){box(G,1.255,1.42,z,.03,2.0,1.15);box(T,1.265,1.42,z,.03,2.0,.05,0x15181a)}
  box(G,0,1.82,-5.22,2.1,1.35,.12);box(G,0,2.0,5.24,1.9,.9,.08);box(Lt,0,2.74,-5.285,1.5,.24,.04,0xffa63a);box(P,0,3.08,1,1.9,.14,3.6);front(-5.27,.72,.86,.34);back(5.27,.95,1.0,.16,.5);box(T,0,.42,-5.25,2.2,.2,.14,0x17191b);box(T,0,.42,5.25,2.2,.2,.14,0x17191b)
 }else if(s.truck){
  P.push({g:skin([[-3.68,.98,.5,1.3],[-3.6,1.08,.45,2.0],[-3.2,1.1,.42,2.42],[-2.0,1.1,.42,2.46],[-1.9,1.06,.46,2.4]].map(bodyRing),34)});
  box(G,0,1.86,-3.50,1.9,.72,.12,undefined,-.30);for(const k of[-1,1]){box(G,k*1.09,1.80,-2.85,.05,.62,.85);box(T,k*1.28,1.8,-3.3,.12,.5,.2,0x15181a);box(T,k*.55,.62,.9,.16,.22,5.4,0x222527);box(T,k*1.12,.72,.5,.04,.34,2.2,0x3a3e40)}
  box(T,0,1.97,.98,2.3,2.45,5.3,0xe9e7e0);box(T,0,.78,.98,2.32,.08,5.32,0x777b7d);box(T,0,3.2,.98,2.32,.05,5.32,0x9a9d9f);box(T,0,1.97,3.64,.02,2.3,.02,0x444444);front(-3.67,.80,.78);back(3.64,.62,.9,.3,.14);box(T,0,.55,-3.66,2.1,.24,.14,0x17191b);box(T,0,1.1,-3.68,1.2,.24,.06,0x0d0f10)
 }else if(s.fire){
  P.push({g:skin([[-4.08,1.05,.45,2.4],[-3.98,1.17,.40,2.7],[-3.6,1.2,.38,2.8],[-1.3,1.2,.38,2.8],[-1.2,1.16,.42,2.75]].map(bodyRing),34)});box(P,0,1.5,1.45,2.36,2.2,5.2);box(G,0,2.0,-4.02,2.0,.85,.12);
  for(const k of[-1,1]){box(G,k*1.19,2.0,-3.2,.05,.7,.95);box(G,k*1.19,2.0,-1.95,.05,.7,.95);box(T,k*1.19,1.2,0,.03,.10,8,0xf2efe4);for(let i=0;i<4;i++)box(T,k*1.185,1.75,-.55+i*1.25,.03,1.0,1.1,0xb9bdbf);box(T,k*.34,2.86,1.2,.08,.10,5.6,0xc9cccd)}
  for(let i=0;i<11;i++)box(T,0,2.86,-1.4+i*.52,.62,.05,.06,0xc9cccd);box(T,0,2.86,-3.2,1.8,.05,.4,0x111111);box(Lt,-.5,2.95,-3.2,.8,.15,.3,0xff2018);box(Lt,.5,2.95,-3.2,.8,.15,.3,0x2a5cff);front(-4.07,.82,.85);back(4.06,.9,.95,.22,.4);box(T,0,.52,-4.1,2.35,.3,.2,0xd8dadb)
 }
 wheels(s.wr,hw,s.wb,s.truck||s.bus||s.fire?.32:.23);
 return{paint:merge(P),glass:merge(G.length?G:[{g:BOX,m:M(0,-9,0,.01,.01,.01)}]),trim:merge(T),light:merge(Lt)}
}

// ---------- Foliage ----------
export function foliage(cards,size,seed,flat=1){ // leaf cards on a sphere, shaded like a volume
 let a=seed;const r=()=>{a=(a*16807)%2147483647;return a/2147483647},L=[];
 for(let i=0;i<cards;i++){const y=1-2*(i+.5)/cards,q=Math.sqrt(1-y*y),t=i*2.39996,d=new THREE.Vector3(Math.cos(t)*q,y,Math.sin(t)*q),k=.27+r()*.16;const g=new THREE.PlaneGeometry(size*(.8+r()*.45),size*(.8+r()*.45));g.lookAt(d.clone().add(new THREE.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(1.1)));g.translate(d.x*k,d.y*k*flat,d.z*k);const p=g.attributes.position,n=g.attributes.normal;for(let j=0;j<p.count;j++){const v=new THREE.Vector3(p.getX(j),p.getY(j)+.12,p.getZ(j)).normalize();n.setXYZ(j,v.x,v.y,v.z)}L.push({g})}
 return merge(L)
}
export function pineLayer(seed){let a=seed;const r=()=>{a=(a*16807)%2147483647;return a/2147483647},L=[];for(let i=0;i<17;i++){const t=i*2.39996,lvl=i/17,g=new THREE.PlaneGeometry(.42,.62);g.rotateX(-1.0-r()*.3);g.translate(0,.38-lvl*.72,.10+lvl*.25);g.rotateY(t);const p=g.attributes.position,n=g.attributes.normal;for(let j=0;j<p.count;j++){const v=new THREE.Vector3(p.getX(j),.32,p.getZ(j)).normalize();n.setXYZ(j,v.x,v.y,v.z)}L.push({g})}return merge(L)}
export const pane=()=>new THREE.PlaneGeometry(1,1);
export function prism(){ // gable roof, ridge along x, unit size, centred
 const p=[[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,0],[-.5,.5,0],[.5,-.5,-.5],[-.5,-.5,-.5]],t=[0,1,2,0,2,3,4,5,3,4,3,2,5,0,3,1,4,2,0,5,4,0,4,1],g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(t.flatMap(i=>p[i]),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(t.flatMap(i=>[p[i][0]+.5,p[i][2]+.5]),2));g.computeVertexNormals();return g}

// ---------- People ----------
// Residents share a humanoid skeleton (see poses.js) with alien heads, hands and tails.
export function peopleGeometry(){
 const g={};
 g.torso=limb([[-.01,.148,.10],[.07,.140,.098,.004],[.17,.132,.095,.006],[.28,.150,.108,.010],[.37,.172,.112,.008],[.43,.184,.100],[.475,.170,.084,-.004],[.505,.11,.066,-.006],[.53,.058,.056,-.004]],14);
 g.torsoF=limb([[-.01,.156,.105],[.06,.140,.098,.004],[.16,.112,.086,.004],[.26,.128,.104,.016],[.33,.146,.124,.026],[.40,.160,.104,.010],[.455,.152,.080,-.004],[.495,.10,.062,-.006],[.525,.050,.050,-.004]],14);
 g.pelvis=limb([[-.13,.05,.06],[-.10,.135,.102],[-.04,.158,.112,-.004],[.03,.154,.108],[.06,.149,.102]],14);
 // Three head shapes. Vertex colours carry the shading and markings; the instance colour carries the skin tone.
 const PALE=0xffffff,DARK=0x8f9a98,lim=(r,seg=18)=>limb(r,seg),mark=(x,y,z,a,b,c)=>({g:SPH,m:M(x,y,z,a,b,c),c:DARK});
 const tone=(q,f)=>{const p=q.attributes.position,c=q.attributes.color;for(let k=0;k<p.count;k++){const v=f(p.getX(k),p.getY(k),p.getZ(k));c.setXYZ(k,c.getX(k)*v,c.getY(k)*v,c.getZ(k)*v)}return q},shade=(x,y,z)=>.62+.38*Math.min(1,Math.max(0,(z+.09)/.15));
 g.head0=tone(merge([{g:lim([[-.05,.042,.044,-.004],[.05,.036,.040,-.002],[.072,.030,.040,.014],[.088,.034,.050,.024],[.115,.055,.070,.018],[.15,.080,.092,.010],[.20,.104,.110],[.25,.117,.122,-.012],[.30,.111,.118,-.020],[.34,.083,.092,-.024],[.365,.045,.05,-.026],[.372,.01,.01,-.026]]),c:PALE},mark(0,.345,-.05,.09,.05,.12),mark(.095,.27,-.06,.05,.07,.08),mark(-.095,.27,-.06,.05,.07,.08),mark(.05,.335,.02,.03,.03,.04),mark(-.04,.345,.03,.025,.02,.03)]),shade);
 g.head1=tone(merge([{g:lim([[-.05,.050,.050,-.004],[.045,.046,.048],[.072,.072,.070,.010],[.11,.112,.096,.012],[.155,.130,.108,.006],[.20,.128,.108],[.245,.108,.096,-.004],[.28,.068,.066,-.008],[.295,.01,.01,-.008]]),c:PALE},mark(0,.262,-.05,.12,.05,.10),mark(.11,.17,-.05,.05,.09,.06),mark(-.11,.17,-.05,.05,.09,.06),mark(0,.09,.085,.07,.03,.03)]),shade);
 g.head2=tone(merge([{g:lim([[-.05,.040,.044,-.004],[.05,.034,.040,-.002],[.075,.036,.050,.018],[.10,.052,.074,.018],[.15,.070,.096,.006],[.20,.080,.118,-.016],[.25,.080,.138,-.050],[.30,.068,.130,-.088],[.335,.044,.092,-.122],[.35,.012,.03,-.14]]),c:PALE},mark(0,.325,-.09,.06,.05,.16),mark(.066,.25,-.10,.04,.05,.12),mark(-.066,.25,-.10,.04,.05,.12)]),shade);
 // Eyes: white is tinted by the instance colour, dark stays dark.
 const INK=0x07090d,eye=(x,y,z,w,h,d,rz,slit)=>[{g:SPH,m:M(x,y,z,w,h,d,0,x*2.2,rz),c:0xffffff},{g:SPH,m:M(x*1.02,y,z+d*.24,w*(slit?.30:.80),h*(slit?.86:.80),d*.72,0,x*2.2,rz),c:INK},{g:SPH,m:M(x*1.02+w*.14,y+h*.20,z+d*.56,w*.13,h*.15,d*.16),c:0xffffff}],lip=(y,z,w,h)=>[{g:SPH,m:M(0,y,z,w,h,.012),c:0x3a2030}];
 g.face0=merge([...eye(.050,.205,.082,.074,.050,.048,.42),...eye(-.050,.205,.082,.074,.050,.048,-.42),...lip(.112,.086,.030,.006),{g:SPH,m:M(.008,.142,.099,.005,.010,.006),c:INK},{g:SPH,m:M(-.008,.142,.099,.005,.010,.006),c:INK}]);
 g.face1=merge([...eye(.062,.262,.052,.072,.072,.068,0,true),...eye(-.062,.262,.052,.072,.072,.068,0,true),...lip(.120,.108,.120,.008),{g:SPH,m:M(.012,.168,.112,.007,.006,.006),c:INK},{g:SPH,m:M(-.012,.168,.112,.007,.006,.006),c:INK}]);
 g.face2=merge([...eye(0,.200,.086,.082,.076,.050,0,true),...eye(.052,.158,.070,.030,.028,.024,0),...eye(-.052,.158,.070,.030,.028,.024,0),...lip(.108,.090,.024,.010)]);
 // Head growths, in the accent colour.
 const pair=f=>merge([1,-1].flatMap(f));
 g.antennae=pair(k=>[{g:limb([[.27,.012,.012,0,k*.045],[.36,.008,.008,.008,k*.070],[.43,.007,.007,.030,k*.092],[.475,.006,.006,.058,k*.100]],6)},{g:SPH,m:M(k*.101,.485,.068,.036,.036,.036)}]);
 g.crest=merge([.0,.07,.14].map((o,i)=>({g:limb([[.20,.013,.040,-.03-o],[.31-i*.03,.012,.050,-.05-o],[.42-i*.06,.006,.026,-.08-o],[.46-i*.07,.002,.006,-.10-o]],8)})));
 g.tendrils=merge([-2,-1,0,1,2].map(i=>({g:limb([[.29,.020,.020,-.07,i*.022],[.22,.024,.024,-.125,i*.036],[.08,.021,.021,-.128,i*.044],[-.04-(i&1)*.05,.015,.015,-.118,i*.047],[-.13-(i&1)*.05,.006,.006,-.108,i*.05]],7)})));
 g.frill=pair(k=>[{g:limb([[.10,.008,.018,-.01,k*.075],[.17,.012,.050,-.03,k*.125],[.25,.010,.054,-.05,k*.165],[.32,.006,.028,-.06,k*.185],[.35,.002,.006,-.065,k*.19]],8)}]);
 g.hat=merge([{g:limb([[.245,.122,.130,-.010],[.29,.120,.128,-.014],[.335,.100,.108,-.020],[.372,.058,.066,-.022],[.384,.01,.01,-.022]],14)},{g:CYL,m:M(0,.256,.10,.20,.010,.22)}]);
 g.tail=limb([[.0,.046,.046,-.070],[-.10,.044,.044,-.125],[-.24,.036,.036,-.185],[-.38,.027,.027,-.250],[-.49,.019,.019,-.345],[-.55,.011,.011,-.450],[-.555,.004,.004,-.50]],8);
 g.uarm=limb([[.032,.018],[.018,.046],[-.02,.056],[-.10,.050],[-.20,.042],[-.27,.039],[-.29,.034],[-.30,.01]],9);
 g.farm=limb([[.02,.02],[.0,.038],[-.05,.042],[-.14,.036],[-.23,.026],[-.245,.024]],9);
 // Three long fingers and a thumb, with rounded tips.
 g.hand=merge([{g:limb([[.01,.018,.020],[-.02,.017,.032],[-.055,.016,.038],[-.085,.012,.034]],8),c:PALE},...[-1,0,1].flatMap(k=>[{g:limb([[-.075,.010,.010,k*.022],[-.13,.008,.008,k*.029],[-.175,.007,.007,k*.031]],6),c:PALE},{g:SPH,m:M(0,-.180,k*.031,.021,.024,.021),c:DARK}]),{g:limb([[0,.010],[-.035,.009],[-.065,.007]],6),m:M(0,-.022,.032,1,1,1,-.7),c:PALE}]);
 g.thigh=limb([[.05,.04],[.02,.078,.082],[-.06,.086,.090],[-.20,.075,.080],[-.36,.057,.062],[-.44,.052,.057],[-.46,.03]],10);
 g.shin=limb([[.02,.035],[0,.052,.056],[-.09,.055,.062,-.010],[-.20,.047,.052,-.010],[-.34,.036,.038],[-.42,.037,.040]],10);
 g.shoe=merge([{g:skin([[-.075,.030],[-.055,.040],[.02,.043],[.10,.050],[.155,.044],[.19,.024]].map(([z,w],i)=>{const t=[.045,.055,.052,.022,.004,-.018][i];return[[w,-.062,z],[w*1.05,-.035,z],[w*.72,t,z],[-w*.72,t,z],[-w*1.05,-.035,z],[-w,-.062,z]]}),50)}]);
 g.skirt=limb([[.06,.150,.104],[-.05,.168,.128],[-.22,.186,.156],[-.42,.200,.178],[-.43,.17,.15]],14);
 // The household pet: six legs, two eye stalks, a curled tail.
 g.dog=merge([{g:limb([[-.32,.03,.04],[-.27,.095,.10],[-.08,.125,.120],[.10,.120,.125],[.24,.085,.09],[.29,.03,.04]],10),m:M(0,.43,0,1,1,1,Math.PI/2)},{g:SPH,m:M(0,.52,.33,.21,.18,.20)},{g:SPH,m:M(0,.485,.42,.13,.07,.09)},...[1,-1].flatMap(k=>[{g:limb([[0,.014],[.10,.011],[.17,.010]],6),m:M(k*.05,.58,.33,1,1,1,.15,0,-k*.25)},{g:SPH,m:M(k*.094,.755,.358,.070,.070,.070)}]),{g:limb([[0,.030],[.12,.024,.024,-.03],[.22,.018,.018,.0],[.27,.013,.013,.06],[.25,.006,.006,.10]],7),m:M(0,.46,-.27,1,1,1,-.45)}]);
 g.dogleg=limb([[.04,.045],[-.10,.034],[-.24,.022],[-.36,.022],[-.38,.03,.036,.01]],7);
 g.box=BOX;g.cyl=CYL;g.ball=SPH;return g
}
