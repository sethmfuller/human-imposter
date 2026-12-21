// Procedural models: lofted vehicles, jointed people, dogs and foliage. Vehicles face -z; people face +z.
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
export function peopleGeometry(){
 const g={};
 g.torso=limb([[-.01,.148,.10],[.07,.140,.098,.004],[.17,.132,.095,.006],[.28,.150,.108,.010],[.37,.172,.112,.008],[.43,.184,.100],[.475,.170,.084,-.004],[.505,.11,.066,-.006],[.53,.058,.056,-.004]],14);
 g.torsoF=limb([[-.01,.156,.105],[.06,.140,.098,.004],[.16,.112,.086,.004],[.26,.128,.104,.016],[.33,.146,.124,.026],[.40,.160,.104,.010],[.455,.152,.080,-.004],[.495,.10,.062,-.006],[.525,.050,.050,-.004]],14);
 g.pelvis=limb([[-.13,.05,.06],[-.10,.135,.102],[-.04,.158,.112,-.004],[.03,.154,.108],[.06,.149,.102]],14);
 g.head=merge([{g:limb([[-.05,.056,.058,-.004],[.05,.050,.054,-.002],[.075,.046,.060,.010],[.088,.040,.062,.026],[.103,.053,.078,.022],[.135,.066,.090,.012],[.17,.073,.095,.004],[.205,.076,.096],[.245,.074,.092,-.004],[.28,.060,.076,-.006],[.302,.034,.044,-.006],[.308,.01,.01,-.006]],16)},{g:limb([[-.024,.017,.012],[-.008,.014,.014],[.028,.008,.007,-.007]],8),m:M(0,.165,.098)},{g:SPH,m:M(.077,.178,-.002,.018,.052,.034)},{g:SPH,m:M(-.077,.178,-.002,.018,.052,.034)}]);
 const F=[];for(const k of[-1,1]){F.push({g:SPH,m:M(k*.029,.189,.0885,.027,.016,.013),c:0xf4efe8},{g:SPH,m:M(k*.029,.189,.0940,.012,.0135,.006),c:0x2c1c12},{g:BOX,m:M(k*.030,.209,.0925,.034,.0065,.010,0,k*.22,k*-.08),c:0x2b1d14},{g:BOX,m:M(k*.029,.1985,.0935,.030,.0035,.008,0,k*.2),c:0x3b2a20})}F.push({g:SPH,m:M(0,.124,.0935,.046,.011,.014),c:0x9d5148},{g:BOX,m:M(0,.1245,.0995,.036,.0016,.004),c:0x4e201c});g.face=merge(F);
 const cap=[[.150,.070,.050,-.040],[.185,.0815,.082,-.022],[.222,.083,.0965,-.010],[.250,.082,.103,-.006],[.285,.069,.088,-.008],[.313,.040,.052,-.008],[.322,.01,.01,-.008]];
 g.hairShort=limb(cap,14);g.hairLong=merge([{g:limb(cap,14)},{g:limb([[-.10,.050,.020,-.075],[-.03,.082,.038,-.070],[.08,.086,.050,-.056],[.17,.084,.066,-.036],[.24,.074,.07,-.02]],12)}]);g.hairBun=merge([{g:limb(cap,14)},{g:SPH,m:M(0,.27,-.115,.085,.08,.075)}]);
 g.hat=merge([{g:limb([[.215,.086,.103,-.004],[.25,.086,.104,-.004],[.29,.076,.092,-.006],[.325,.045,.056,-.006],[.333,.01,.01,-.006]],14)},{g:CYL,m:M(0,.226,.10,.145,.010,.17)}]);
 g.uarm=limb([[.032,.018],[.018,.046],[-.02,.056],[-.10,.050],[-.20,.042],[-.27,.039],[-.29,.034],[-.30,.01]],9);
 g.farm=limb([[.02,.02],[.0,.038],[-.05,.042],[-.14,.036],[-.23,.026],[-.245,.024]],9);
 g.hand=merge([{g:limb([[.01,.018,.020],[-.02,.018,.036],[-.06,.016,.040],[-.10,.013,.036],[-.145,.010,.028],[-.165,.005,.012]],8)},{g:limb([[0,.010],[-.03,.010],[-.055,.006]],6),m:M(0,-.022,.034,1,1,1,-.65)}]);
 g.thigh=limb([[.05,.04],[.02,.078,.082],[-.06,.086,.090],[-.20,.075,.080],[-.36,.057,.062],[-.44,.052,.057],[-.46,.03]],10);
 g.shin=limb([[.02,.035],[0,.052,.056],[-.09,.055,.062,-.010],[-.20,.047,.052,-.010],[-.34,.036,.038],[-.42,.037,.040]],10);
 g.shoe=merge([{g:skin([[-.075,.030],[-.055,.040],[.02,.043],[.10,.050],[.155,.044],[.19,.024]].map(([z,w],i)=>{const t=[.045,.055,.052,.022,.004,-.018][i];return[[w,-.062,z],[w*1.05,-.035,z],[w*.72,t,z],[-w*.72,t,z],[-w*1.05,-.035,z],[-w,-.062,z]]}),50)}]);
 g.skirt=limb([[.06,.150,.104],[-.05,.168,.128],[-.22,.186,.156],[-.42,.200,.178],[-.43,.17,.15]],14);
 g.dog=merge([{g:limb([[-.30,.04,.05],[-.26,.085,.10],[-.05,.082,.095],[.16,.10,.125],[.27,.075,.09],[.30,.03,.04]],10),m:M(0,.43,0,1,1,1,Math.PI/2)},{g:limb([[-.10,.055,.06],[.10,.05,.055]],8),m:M(0,.55,.30,1,1,1,.7)},{g:limb([[-.10,.035,.03],[-.06,.045,.038],[.02,.05,.048],[.05,.072,.07],[.12,.07,.065],[.16,.03,.03]],9),m:M(0,.655,.40,1,1,1,-Math.PI/2)},{g:BOX,m:M(.055,.70,.33,.03,.10,.06,0,0,-.3)},{g:BOX,m:M(-.055,.70,.33,.03,.10,.06,0,0,.3)},{g:limb([[0,.022],[.14,.018],[.26,.008]],6),m:M(0,.50,-.28,1,1,1,-.75)}]);
 g.dogleg=limb([[.04,.045],[-.10,.034],[-.24,.022],[-.36,.022],[-.38,.03,.036,.01]],7);
 g.box=BOX;g.cyl=CYL;g.ball=SPH;return g
}
