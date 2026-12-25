// Procedural models: lofted vehicles, jointed people, dogs and foliage. Vehicles face -z; residents face +z.
import * as THREE from '../vendor/three/three.module.min.js';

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
const BOX=new THREE.BoxGeometry(1,1,1),CYL=new THREE.CylinderGeometry(.5,.5,1,26),SPH=new THREE.SphereGeometry(.5,10,8),LAMP=new THREE.SphereGeometry(.5,16,10);

export {limb,crease,M as at,BOX,CYL,SPH};

// ---------- Vehicles ----------
// Body station: [z, half width, bottom, top]. Cabin station: [z, half width at belt, half width at top, belt, top].
const bodyRing=([z,w,y0,y2])=>{const h=y2-y0,s=[[.80,0],[.965,.09],[1,.34],[.995,.62],[.955,.86],[.84,.97],[.45,1.012]];return[...s.map(([a,b])=>[w*a,y0+h*b,z]),...s.slice().reverse().map(([a,b])=>[-w*a,y0+h*b,z])]};
const cabRing=([z,w,t,y0,y1])=>[[w,y0,z],[(w+t)/2+.012,(y0+y1)/2,z],[t,y1,z],[t*.5,y1+.015,z],[-t*.5,y1+.015,z],[-t,y1,z],[-(w+t)/2-.012,(y0+y1)/2,z],[-w,y0,z]];
// Sheet metal bends gently: more stations between those in the tables, and more points round each, on curves that never overshoot.
const slopes=(x,y)=>{const n=x.length,d=x.slice(1).map((v,i)=>(y[i+1]-y[i])/((v-x[i])||1e-6)),m=[d[0]];for(let i=1;i<n-1;i++)m.push(d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));m.push(d[n-2]);return m};
export function smooth(rows,k=3){ // rows: [z, ...values], z rising
 const x=rows.map(r=>r[0]),cols=rows[0].slice(1).map((_,c)=>rows.map(r=>r[c+1])),M=cols.map(c=>slopes(x,c)),out=[];
 for(let i=0;i<rows.length-1;i++){const h=x[i+1]-x[i];for(let q=0;q<k;q++){const t=q/k,a=t*t,b=a*t;out.push([x[i]+h*t,...cols.map((c,j)=>c[i]*(2*b-3*a+1)+h*M[j][i]*(b-2*a+t)+c[i+1]*(3*a-2*b)+h*M[j][i+1]*(b-a))])}}
 out.push(rows.at(-1).slice());return out
}
const round=(ring,k=2)=>{const n=ring.length,out=[];for(let i=0;i<n;i++){const p=[ring[(i+n-1)%n],ring[i],ring[(i+1)%n],ring[(i+2)%n]],flat=i===n-1||i===n/2-1;for(let q=0;q<k;q++){const t=q/k;out.push(p[1].map((v,c)=>flat?v+(p[2][c]-v)*t:.5*(2*v+(p[2][c]-p[0][c])*t+(2*p[0][c]-5*v+4*p[2][c]-p[3][c])*t*t+(3*v-p[0][c]-3*p[2][c]+p[3][c])*t*t*t)))}}return out};
const bodywork=rows=>skin(smooth(rows,3).map(r=>round(bodyRing(r))),38);
const SEDAN={L:4.55,W:1.84,H:1.47,wb:[-1.38,1.40],wr:.335,body:[[-2.27,.66,.36,.60],[-2.20,.80,.25,.70],[-2.0,.875,.19,.77],[-1.4,.91,.18,.86],[-.72,.92,.18,.945],[.4,.92,.18,.965],[1.4,.915,.18,.985],[1.95,.885,.20,.985],[2.18,.83,.27,.95],[2.27,.74,.36,.82]],cab:[[-.98,.78,.74,.92,.94],[-.12,.80,.62,.94,1.405],[.35,.80,.63,.95,1.445],[.92,.80,.62,.96,1.40],[1.74,.76,.70,.96,.985]],roof:[-.10,.90]};
const HATCH={L:4.1,W:1.78,H:1.53,wb:[-1.25,1.25],wr:.325,body:[[-2.03,.66,.36,.64],[-1.96,.80,.25,.76],[-1.7,.87,.19,.84],[-1.1,.89,.18,.93],[-.6,.89,.18,.98],[1.3,.89,.18,1.02],[1.85,.87,.20,1.02],[2.03,.80,.30,.96]],cab:[[-1.0,.77,.72,.92,.96],[-.22,.78,.62,.97,1.46],[.4,.78,.63,.98,1.51],[1.35,.78,.62,1.0,1.46],[1.88,.76,.68,1.0,1.04]],roof:[-.18,1.38]};
const SUV={L:4.75,W:1.94,H:1.80,wb:[-1.44,1.46],wr:.385,body:[[-2.37,.74,.44,.84],[-2.30,.88,.32,.98],[-2.0,.95,.27,1.05],[-1.0,.97,.26,1.12],[1.6,.97,.26,1.16],[2.2,.95,.28,1.16],[2.37,.88,.38,1.08]],cab:[[-1.12,.86,.82,1.08,1.12],[-.38,.87,.72,1.12,1.70],[.4,.87,.73,1.13,1.76],[1.75,.87,.72,1.14,1.72],[2.22,.85,.78,1.14,1.2]],roof:[-.34,1.78],rails:1};
const PICKUP={L:5.3,W:1.96,H:1.80,wb:[-1.65,1.62],wr:.395,body:[[-2.65,.74,.46,.88],[-2.57,.90,.34,1.0],[-2.2,.96,.29,1.06],[-1.2,.97,.28,1.12],[.80,.97,.28,1.14],[.88,.97,.28,.78],[2.5,.96,.30,.78],[2.64,.93,.38,.76]],cab:[[-1.36,.86,.82,1.08,1.12],[-.66,.87,.72,1.12,1.70],[-.1,.87,.73,1.13,1.76],[.55,.87,.72,1.14,1.72],[.80,.86,.80,1.14,1.2]],roof:[-.62,.58],bed:1,deck:{half:.62,front:1.15,rear:2.25,floor:.80,rail:1.21}};
const VAN={L:5.3,W:2.0,H:2.35,wb:[-1.7,1.6],wr:.36,body:[[-2.65,.78,.42,.90],[-2.56,.93,.30,1.04],[-2.2,.985,.24,1.14],[-1.75,.995,.24,1.22]],cab:[[-2.22,.90,.86,1.10,1.15],[-1.35,.93,.84,1.18,2.12],[-1.05,.93,.84,1.18,2.2]],box:[[-1.76,.995,.24,1.24],[-1.42,.995,.24,2.12],[-1.1,.995,.24,2.33],[2.45,.995,.24,2.35],[2.62,.97,.28,2.28],[2.65,.93,.32,2.2]]};
export const VEHICLES={sedan:SEDAN,hatch:HATCH,suv:SUV,pickup:PICKUP,van:VAN,taxi:{...SEDAN,taxi:1},police:{...SEDAN,police:1},truck:{L:7.4,W:2.3,H:3.2,truck:1,wb:[-2.5,2.0],wr:.46,hold:{half:.78,front:.1,rear:3.05,floor:.83,door:3.62,wide:2.24,high:2.33}},bus:{L:10.6,W:2.5,H:3.05,bus:1,wb:[-3.3,2.9],wr:.48,floor:.5,doors:[-4.2,.2]},tram:{L:14.2,W:2.44,H:3.3,tram:1,wb:[-4.9,-3.3,3.3,4.9],wr:.34,floor:.62,doors:[-5.4,0,5.4]},fire:{L:8.2,W:2.4,H:3.1,fire:1,wb:[-2.7,2.3],wr:.5},ambulance:{...VAN,ambulance:1},tow:{L:8.2,W:2.35,H:2.5,tow:1,wb:[-2.75,2.35],wr:.46,deck:{y:1.02,front:-1.65,long:5.6}},tank:{L:6.2,W:3.2,H:2.4,tank:1,wb:[-2.3,-1.15,0,1.15,2.3],wr:.38,gun:[1.78,-4.3]}};
// open: the truck as it drives in traffic, hollow and without its rear doors. Life draws those, because they move.
export function buildVehicle(type,open=false){
 const s=VEHICLES[type],P=[],G=[],T=[],Lt=[],hw=s.W/2,hl=s.L/2;
 const box=(list,x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>list.push({g:BOX,m:M(x,y,z,a,b,c,rx,ry,rz),c:col}),cyl=(list,x,y,z,a,b,c,col,rx=0,ry=0,rz=0)=>list.push({g:CYL,m:M(x,y,z,a,b,c,rx,ry,rz),c:col});
 const strut=(list,a,b,w,d,col)=>{const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().sub(u).normalize());list.push({g:BOX,m:new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(.5),q,new THREE.Vector3(w,u.distanceTo(v),d)),c:col})};
 // A roof pillar lies on the glass: from [half width, height, front, rear] at the belt to the same at the roof.
 const pillar=(k,A,B)=>{const r=([w,y,p,q],o,i)=>[[k*(w+o),y,p],[k*(w+o),y,q],[k*(w-i),y,q],[k*(w-i),y,p]],mid=A.map((v,i)=>(v+B[i])/2);mid[0]+=.012;P.push({g:skin([r([A[0],A[1]-.03,A[2],A[3]],.012,.05),r(mid,.012,.05),r([B[0],B[1]+.012,B[2],B[3]],.012,.06)],30)})};
 const wheels=(r,half,axles,tw=.23)=>{for(const z of axles)for(const k of[-1,1]){const x=k*(half-tw/2+.012);cyl(T,k*(half-.05),r+.035,z,r*2.32,.13,r*2.32,0x0b0c0d,0,0,Math.PI/2);cyl(T,x,r,z,r*2,tw,r*2,0x17181a,0,0,Math.PI/2);cyl(T,x+k*.012,r,z,r*1.42,tw,r*1.42,0x2c2f31,0,0,Math.PI/2);cyl(T,x+k*.02,r,z,r*1.30,tw,r*1.30,0x9a9ea0,0,0,Math.PI/2);for(let i=0;i<5;i++){const a=i*Math.PI*2/5;box(T,x+k*(tw/2+.012),r+Math.cos(a+.63)*r*.40,z+Math.sin(a+.63)*r*.40,.02,r*.40,r*.24,0x26292b,a+.63)}cyl(T,x+k*.03,r,z,r*.32,tw,r*.32,0xc3c7c8,0,0,Math.PI/2)}};
 const front=(z,y,w,sz=.40)=>{for(const k of[-1,1]){Lt.push({g:LAMP,m:M(k*w,y,z+.045,sz*1.02,.135,.30,0,0,k*.10),c:0xfff4dc});T.push({g:LAMP,m:M(k*w,y,z+.075,sz*1.16,.19,.32,0,0,k*.10),c:0x15181a})}};
 const back=(z,y,w,sz=.34,h=.14)=>{for(const k of[-1,1])h>.3?box(Lt,k*w,y,z,sz,h,.08,0xe01b14):Lt.push({g:LAMP,m:M(k*w,y,z-.03,sz*1.1,h*1.1,.22),c:0xe01b14})};
 // Lamps of the cars are cut out of the car's own surface, so they lie flush however the nose bends. lens() lays a patch over it: at(u,v) says which x and y, off how far above the paint.
 const tip=(g,way)=>{const q=g.index?g.toNonIndexed():g,p=q.attributes.position,out=[];for(let i=0;i<p.count;i+=3){const z=[0,1,2].map(k=>p.getZ(i+k)*way),x=[0,1,2].map(k=>p.getX(i+k));if(Math.min(...z)<-hl+.75&&Math.max(...x)>hw*.3)for(let k=0;k<3;k++)out.push(p.getX(i+k),p.getY(i+k),p.getZ(i+k))}const t=new THREE.BufferGeometry();t.setAttribute('position',new THREE.Float32BufferAttribute(out,3));return t}; // the right half of one end of the body: all that lens() has to search
 const lens=(list,skinned,way,at,off,col,n=12,h=4)=>{const ray=new THREE.Raycaster(),mesh=new THREE.Mesh(skinned,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),O=new THREE.Vector3(),D=new THREE.Vector3(0,0,way),pos=[],idx=[];
  for(let i=0;i<=n;i++)for(let j=0;j<=h;j++){const[x,y]=at(i/n,j/h);ray.set(O.set(x,y,-way*9),D);const q=ray.intersectObject(mesh)[0];pos.push(x,y,(q?q.point.z:-way*(hl-.12))-way*off)}
  for(let i=0;i<n;i++)for(let j=0;j<h;j++){const a=i*(h+1)+j,b=a+h+1;way>0?idx.push(a,a+1,b,b,a+1,b+1):idx.push(a,b,a+1,b,b+1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();list.push({g,c:col},{g,m:M(0,0,0,-1,1,1),c:col});mesh.material.dispose()};
 // An almond from x0 to x1, r high in the middle; and a disc.
 const almond=(x0,x1,y,r,rise,lo=0,hi=1)=>(u,v)=>{const t=Math.pow(Math.sin(Math.PI*(.13+.80*u)),.7);return[x0+(x1-x0)*u,y+rise*u+r*t*((lo+(hi-lo)*v)*2-1)]},disc=(x,y,r)=>(u,v)=>{const q=Math.sqrt(Math.max(0,1-(2*u-1)**2));return[x+r*(2*u-1),y+r*q*(2*v-1)]};
 const eyes=(hull,y,r=.066)=>{const g=tip(hull,1),a=hw*.44,b=hw*.88,rise=.035;lens(T,g,1,almond(a,b,y,r,rise),.004,0x101214,14,4);lens(Lt,g,1,almond(a+.03,b-.05,y,r*.92,rise,.86,.99),.008,0xffffff,14,1);
  for(const u of[.27,.60]){const x=a+(b-a)*u,h=y+rise*u-.006;lens(T,g,1,disc(x,h,r*.70),.007,0xaab0b3,10,3);lens(Lt,g,1,disc(x,h,r*.50),.010,0xfff4dc,10,3)}};
 const tails=(hull,y,r=.062)=>{const g=tip(hull,-1),a=hw*.40,b=hw*.90;lens(T,g,-1,almond(a,b,y,r,.02),.004,0x3a0807,14,4);lens(Lt,g,-1,almond(a+.02,b-.03,y,r*.9,.02,.52,.92),.008,0xe01b14,14,2);lens(Lt,g,-1,almond(a+.04,a+.17,y-.004,r*.75,.006,.06,.40),.009,0x8c8a84,6,1)};
 if(s.body&&!s.box){
  const hull=s.bed?skin(s.body.map(bodyRing),34):bodywork(s.body);P.push({g:hull});G.push({g:skin(s.cab.map(cabRing),30)});
  const[z0,z1]=s.roof,yAt=z=>{for(let i=0;i<s.cab.length-1;i++){const a=s.cab[i],b=s.cab[i+1];if(z<=b[0]){const t=(z-a[0])/(b[0]-a[0]);return a.map((v,k)=>v+(b[k]-v)*t)}}return s.cab.at(-1)};
  P.push({g:skin(smooth([z0-.06,z0+.05,(z0+z1)/2,z1-.05,z1+.07].map(z=>{const c=yAt(z);return[z,c[2]+.018,c[4]]}),4).map(([z,w,y])=>[[w,y-.03,z],[w-.008,y,z],[w-.03,y+.018,z],[w*.8,y+.032,z],[w*.4,y+.042,z],[-w*.4,y+.042,z],[-w*.8,y+.032,z],[-w+.03,y+.018,z],[-w+.008,y,z],[-w,y-.03,z]]),34)});
  const a=s.cab[0],b=yAt(z0),c=yAt(z1),d=s.cab.at(-1),bp=(z0+z1)/2+.02,mid=yAt(bp);
  for(const k of[-1,1]){pillar(k,[a[1],a[3],a[0]-.03,a[0]+.10],[b[2],b[4],z0-.05,z0+.05]);pillar(k,[d[1],d[3],d[0]-.34,d[0]-.02],[c[2],c[4],z1-.05,z1+.06]);strut(T,[k*(mid[1]+.006),mid[3],bp],[k*(mid[2]+.014),mid[4],bp],.03,.085,0x101214);
   box(T,k*(hw-.008),.60*s.H-.10,bp,.012,.52,.012,0x111315);box(T,k*(hw-.03),.60*s.H-.10,a[0]+.18,.03,.50,.012,0x111315);box(T,k*(hw-.008),mid[3]-.13,bp-.18,.035,.028,.16,0xa9adae);box(T,k*(hw-.03),mid[3]-.13,bp+.62,.06,.028,.16,0xa9adae);
   box(P,k*(hw+.05),a[3]+.10,a[0]+.42,.20,.13,.11);box(T,k*(hw+.05),a[3]+.10,a[0]+.482,.17,.10,.012,0x8fa0a8);
   box(T,k*(hw-.055),.235,0,.10,.10,s.wb[1]-s.wb[0]-.72,0x17191b)}
  const zf=s.body[1][0],yb=s.body[2][3];eyes(hull,s.body[1][3]-.10);if(s.bed)back(2.665,.97,hw*.86,.2);else tails(hull,s.body.at(-2)[3]-.13);
  box(T,0,yb-.17,zf-.055,hw*.80,.15,.06,0x0d0f10);for(let i=0;i<4;i++)box(T,0,yb-.225+i*.036,zf-.088,hw*.78,.010,.012,0x8b9092);box(T,0,.32,zf-.02,hw*1.5,.15,.13,0x15171a);box(T,0,.34,-zf>hl-.2?s.body.at(-1)[0]-.03:hl-.05,hw*1.45,.17,.12,0x15171a);
  box(T,0,s.body.at(-1)[2]+.26,s.body.at(-1)[0]+.012,.46,.12,.02,0xe8e6dc);box(T,0,.42,s.body[0][0]-.03,.44,.11,.02,0xe8e6dc);for(const k of[-1,1])cyl(T,k*.52,.24,hl-.06,.07,.16,.07,0x9a9d9f,Math.PI/2);
  if(s.rails)for(const k of[-1,1])box(T,k*.62,1.85,.72,.035,.03,1.9,0x26292b);
  if(s.bed){ // open at the top, so that somebody can stand or lie in it
   box(T,0,.785,1.72,1.66,.03,1.66,0x202325);for(let i=-3;i<=3;i++)box(T,i*.22,.803,1.72,.05,.012,1.62,0x34383b);
   for(const k of[-1,1]){box(P,k*.90,.89,1.74,.13,.62,1.76);box(T,k*.90,1.205,1.74,.15,.025,1.78,0x17191b);box(T,k*.80,.83,1.62,.16,.10,.80,0x202325)}box(P,0,.90,2.60,1.90,.60,.09);box(T,0,1.205,2.60,1.90,.025,.11,0x17191b);box(P,0,.98,.88,1.70,.44,.07)}
  if(s.taxi){box(Lt,0,1.57,.32,.62,.16,.20,0xffe28a);box(T,0,1.49,.32,.70,.03,.26,0x111111);for(const k of[-1,1])for(let i=0;i<14;i++)box(T,k*(hw+.002),.80+(i%2)*.055,-.85+i*.17,.012,.055,.17,0x151515)}
  if(s.police){box(T,0,1.49,.3,1.02,.04,.30,0x111111);box(Lt,-.28,1.56,.3,.46,.11,.24,0xff2018);box(Lt,.28,1.56,.3,.46,.11,.24,0x2a5cff);for(const k of[-1,1])box(T,k*(hw-.002),.70,.30,.014,.44,2.0,0x15233c)}
 }else if(s.box){
  P.push({g:skin(s.box.map(r=>round(bodyRing(r))),34)},{g:bodywork(s.body)});eyes(P.at(-1).g,s.body[1][3]-.12,.075);G.push({g:skin(s.cab.map(cabRing),30)});
  for(const k of[-1,1]){box(P,k*(hw+.08),1.42,-1.62,.20,.24,.12);box(T,k*(hw-.004),1.2,-.35,.012,1.7,.012,0x151719);box(T,k*(hw-.004),1.2,1.0,.012,1.7,.012,0x151719);box(G,k*(hw-.03),1.66,-.95,.07,.62,.72);box(T,k*(hw-.06),.27,0,.12,.12,2.5,0x17191b)}
  back(2.62,1.25,.86,.12,.44);box(T,0,.66,-2.66,1.0,.14,.06,0x0d0f10);box(T,0,.36,-2.57,1.75,.18,.16,0x17191b);box(T,0,.36,2.62,1.8,.17,.12,0x17191b);box(G,0,1.72,2.62,1.4,.62,.05);box(T,0,1.3,2.665,.014,1.8,.01,0x111315);box(T,0,.62,2.67,.46,.12,.02,0xe8e6dc)
  if(s.ambulance){const R=0xc8302a;for(const k of[-1,1]){box(T,k*(hw+.003),1.02,.35,.014,.20,4.3,R);box(T,k*(hw+.003),1.21,.35,.012,.05,4.3,0x20508a);for(const a of[0,Math.PI/3,-Math.PI/3])box(T,k*(hw+.004),1.72,1.75,.014,.56,.13,0x20508a,a)}box(T,0,2.36,-1.0,1.5,.05,.40,0x15181a);box(Lt,-.42,2.45,-1.0,.62,.15,.30,0x2a5cff);box(Lt,.42,2.45,-1.0,.62,.15,.30,0x2a5cff);box(T,0,1.03,2.668,1.9,.18,.014,R)}
 }else if(s.tow){ // a cab, and a flat bed that can hold a car
  P.push({g:skin([[-4.08,.98,.5,1.2],[-4.0,1.08,.45,1.9],[-3.6,1.11,.42,2.34],[-2.3,1.11,.42,2.40],[-2.2,1.07,.46,2.34]].map(bodyRing),34)});box(G,0,1.66,-4.02,1.8,.60,.06,undefined,.114);for(const k of[-1,1]){box(G,k*1.10,1.74,-3.2,.05,.60,.86);box(T,k*1.29,1.74,-3.68,.12,.46,.2,0x15181a);box(T,k*.5,.62,1.0,.16,.24,6.0,0x222527);box(T,k*1.13,.90,1.15,.05,.16,5.7,0x9a9fa2);box(T,k*1.14,.72,.3,.04,.30,2.0,0x3a3e40);box(T,k*1.13,1.06,1.15,.05,.03,5.7,0xe0a020)}
  box(T,0,.94,1.15,2.26,.08,5.75,0x53585b);for(let i=0;i<12;i++)box(T,0,.985,-1.5+i*.47,2.1,.012,.05,0x2f3335);box(T,0,1.32,-1.78,2.2,.75,.08,0x3a3e40);cyl(T,0,1.12,-1.52,.26,.62,.26,0x8d8f90,0,0,Math.PI/2);box(T,0,.80,4.06,2.2,.20,.10,0x2a2d2f,.5);box(T,0,2.42,-3.0,1.2,.05,.26,0x15181a);box(Lt,-.36,2.50,-3.0,.36,.12,.22,0xffa01c);box(Lt,.36,2.50,-3.0,.36,.12,.22,0xffa01c);front(-4.07,.78,.80);back(4.06,.62,.95,.24,.14);box(T,0,.52,-4.06,2.15,.24,.16,0x17191b);box(T,0,1.02,-4.08,1.2,.24,.06,0x0d0f10)
 }else if(s.bus){
  const st=[[-5.28,1.10,.36,2.90],[-5.2,1.22,.32,2.99],[-4.9,1.25,.30,3.02],[4.9,1.25,.30,3.02],[5.2,1.22,.32,2.98],[5.28,1.12,.36,2.88]];P.push({g:skin(st.map(bodyRing),34)});
  for(const k of[-1,1]){box(G,k*1.236,1.92,.1,.05,1.02,9.6);for(let i=0;i<8;i++)box(T,k*1.25,1.92,-4.1+i*1.2,.045,1.04,.07,0x15181a);box(T,k*1.24,.42,0,.05,.16,9.8,0x202427);box(T,k*1.252,1.16,0,.02,.10,10,0xf2f0e6);box(T,k*1.42,2.1,-5.05,.12,.42,.2,0x15181a)}
  for(const z of[-4.2,.2]){box(G,1.255,1.42,z,.03,2.0,1.15);box(T,1.265,1.42,z,.03,2.0,.05,0x15181a)}
  box(G,0,1.82,-5.235,2.1,1.35,.12);box(G,0,2.0,5.255,1.9,.9,.08);box(Lt,0,2.74,-5.285,1.5,.24,.04,0xffa63a);box(P,0,3.08,1,1.9,.14,3.6);front(-5.27,.72,.86,.34);back(5.27,.95,1.0,.16,.5);box(T,0,.42,-5.25,2.2,.2,.14,0x17191b);box(T,0,.42,5.25,2.2,.2,.14,0x17191b)
 }else if(s.tram){ // an old one: red below, cream above, the same at both ends
  const CREAM=0xeadfc4,WOOD=0x7a4a26,ends=(a,b)=>[[-7.08,.86,a+.06,b-.05],[-6.95,1.02,a,b],[-6.5,1.18,a,b],[-5.8,1.22,a,b],[5.8,1.22,a,b],[6.5,1.18,a,b],[6.95,1.02,a,b],[7.08,.86,a+.06,b-.05]];
  P.push({g:skin(ends(.42,1.52).map(bodyRing),34)});T.push({g:skin(ends(2.60,3.12).map(([z,w,a,b])=>bodyRing([z,w+.05,a,b])),34),c:CREAM});box(T,0,3.18,0,1.35,.24,10.4,CREAM);for(let i=0;i<9;i++)for(const k of[-1,1])box(T,k*.685,3.19,-4.6+i*1.15,.02,.13,.7,0x2a3338);
  for(const k of[-1,1]){box(G,k*1.17,2.06,0,.05,1.12,11.8);for(let i=0;i<=10;i++)box(T,k*1.185,2.06,-5.9+i*1.18,.07,1.14,.11,CREAM);box(T,k*1.21,1.53,0,.05,.07,12.6,WOOD);box(T,k*1.225,1.18,0,.012,.05,11.4,0xe2b04a);box(T,k*1.225,.66,0,.012,.05,11.4,0xe2b04a);box(T,k*1.0,.40,0,.06,.34,8.2,0x24282a);box(T,k*1.20,2.56,0,.05,.12,12.4,WOOD);
   for(const z of[-5.4,0,5.4]){box(G,k*1.205,1.55,z,.05,1.9,1.02);for(const e of[-.53,0,.53])box(T,k*1.225,1.55,z+e,.05,1.96,.06,WOOD);box(T,k*1.16,.52,z,.34,.05,1.0,0x55595c)}
   box(G,0,2.06,k*6.93,1.62,1.08,.05);for(const e of[-.86,-.28,.28,.86])box(T,e,2.06,k*6.95,.09,1.12,.09,CREAM);box(T,0,1.53,k*7.0,1.9,.07,.10,WOOD);Lt.push({g:LAMP,m:M(0,1.16,k*7.10,.34,.34,.12),c:0xfff1cc});cyl(T,0,1.16,k*7.06,.42,.10,.42,0xd9b04a,Math.PI/2);for(const e of[-.62,.62])Lt.push({g:LAMP,m:M(e,.80,k*7.05,.16,.16,.08),c:0xe01b14});box(Lt,0,2.86,k*7.13,1.05,.24,.05,0xffc27a);box(T,0,.46,k*7.14,1.6,.14,.24,0x24282a);box(T,0,.30,k*6.75,1.7,.08,.5,0x24282a)}
  // The bow that takes the current from the wire.
  box(T,0,3.36,0,.9,.06,.9,0x33383b);for(const k of[-1,1]){box(T,k*.36,3.92,.36,.035,1.25,.035,0x33383b,.62);box(T,k*.36,4.92,.36,.03,1.25,.03,0x33383b,-.62)}box(T,0,5.42,0,1.2,.05,.16,0xb87a3a)
 }else if(s.truck){
  P.push({g:skin([[-3.68,.98,.5,1.3],[-3.6,1.08,.45,2.0],[-3.2,1.1,.42,2.42],[-2.0,1.1,.42,2.46],[-1.9,1.06,.46,2.4]].map(bodyRing),34)});
  box(G,0,1.72,-3.625,1.8,.62,.05,undefined,.114);for(const k of[-1,1]){box(G,k*1.09,1.80,-2.85,.05,.62,.85);box(T,k*1.28,1.8,-3.3,.12,.5,.2,0x15181a);box(T,k*.55,.62,.9,.16,.22,5.4,0x222527);box(T,k*1.12,.72,.5,.04,.34,2.2,0x3a3e40)}
  if(open){const W=0xe9e7e0,I=0x9b8260;box(T,0,.775,.98,2.3,.06,5.3,0x5b4a36);box(T,0,3.165,.98,2.3,.06,5.3,W);box(T,0,1.97,-1.64,2.3,2.45,.06,W);
   for(const k of[-1,1]){box(T,k*1.125,1.97,.98,.05,2.45,5.3,W);box(T,k*1.12,1.97,3.60,.06,2.45,.06,W);for(let i=0;i<5;i++)box(T,k*1.085,1.05+i*.44,.98,.03,.425,5.16,i%2?I:0x8a7150);for(let i=0;i<4;i++)box(T,k*1.06,1.97,-1.2+i*1.45,.03,2.3,.07,0x5d6265)}
   box(T,0,1.97,-1.60,2.1,2.3,.02,0x8a7150);for(let i=0;i<9;i++)box(T,-.92+i*.23,.807,.98,.012,.012,5.2,0x33281c);
   // Cargo at the front end: boxes the driver has never asked about.
   box(T,-.62,1.18,-1.12,.84,.74,.8,0xb58c58);box(T,-.62,1.552,-1.12,.12,.012,.81,0xd8c79a);box(T,.42,1.08,-1.10,.98,.54,.84,0xa67d4a);box(T,.38,1.62,-1.14,.66,.52,.62,0xc09a66);box(T,.38,1.62,-.825,.30,.20,.012,0xf2efe4);box(T,-.6,1.80,-1.2,.5,.48,.5,0x4f6a72)}
  else box(T,0,1.97,.98,2.3,2.45,5.3,0xe9e7e0);box(T,0,.78,.98,2.32,.08,5.32,0x777b7d);box(T,0,3.2,.98,2.32,.05,5.32,0x9a9d9f);if(!open)box(T,0,1.97,3.64,.02,2.3,.02,0x444444);front(-3.67,.80,.78);back(3.64,.62,.9,.3,.14);box(T,0,.55,-3.66,2.1,.24,.14,0x17191b);box(T,0,1.1,-3.68,1.2,.24,.06,0x0d0f10)
 }else if(s.tank){ // drawn from films: every line is a little too friendly
  const D=0x23261f,C=0x34382c;P.push({g:skin([[-3.02,1.02,.72,1.02],[-2.5,1.12,.45,1.30],[-1.6,1.14,.42,1.42],[2.5,1.14,.42,1.42],[3.0,1.08,.62,1.30]].map(bodyRing),34)});
  for(const k of[-1,1]){box(P,k*1.30,1.13,.05,.62,.09,5.9);box(T,k*1.30,.99,0,.54,.10,4.9,D);box(T,k*1.30,.06,0,.54,.11,4.4,D);box(T,k*1.30,.52,-2.58,.54,1.08,.10,D,-.62);box(T,k*1.30,.52,2.58,.54,1.08,.10,D,.62);box(P,k*1.585,.98,0,.03,.36,5.2);for(let i=0;i<15;i++){box(T,k*1.30,.015,-2.1+i*.3,.58,.05,.12,C);box(T,k*1.30,1.05,-2.1+i*.3,.58,.04,.12,C)}
   box(T,k*1.0,1.30,2.2,.5,.3,1.0,0x4a4f3b);cyl(T,k*.75,1.0,3.05,.16,.4,.16,D,Math.PI/2)}
  cyl(P,0,1.80,.15,2.15,.72,2.15);cyl(P,0,2.19,.35,.86,.14,.86);box(P,0,1.80,-.80,1.1,.56,.7);cyl(T,0,1.80,-2.55,.19,3.1,.19,C,Math.PI/2);cyl(T,0,1.80,-4.05,.28,.34,.28,D,Math.PI/2);cyl(T,0,1.80,-1.28,.34,.5,.34,C,Math.PI/2);cyl(T,.62,2.75,.75,.025,1.3,.025,D);box(G,.34,2.27,-.12,.26,.12,.10);box(G,-.34,2.27,-.12,.26,.12,.10);
  for(const k of[-1,1])box(T,k*1.10,1.62,.35,.02,.34,.34,0x8f7bff);front(-3.0,1.05,.72,.3);back(3.0,1.12,.8,.2)
 }else if(s.fire){
  P.push({g:skin([[-4.08,1.05,.45,2.4],[-3.98,1.17,.40,2.7],[-3.6,1.2,.38,2.8],[-1.3,1.2,.38,2.8],[-1.2,1.16,.42,2.75]].map(bodyRing),34)});box(P,0,1.5,1.45,2.36,2.2,5.2);box(G,0,2.0,-4.02,2.0,.85,.12);
  for(const k of[-1,1]){box(G,k*1.19,2.0,-3.2,.05,.7,.95);box(G,k*1.19,2.0,-1.95,.05,.7,.95);box(T,k*1.19,1.2,0,.03,.10,8,0xf2efe4);for(let i=0;i<4;i++)box(T,k*1.185,1.75,-.55+i*1.25,.03,1.0,1.1,0xb9bdbf);box(T,k*.34,2.86,1.2,.08,.10,5.6,0xc9cccd)}
  for(let i=0;i<11;i++)box(T,0,2.86,-1.4+i*.52,.62,.05,.06,0xc9cccd);box(T,0,2.86,-3.2,1.8,.05,.4,0x111111);box(Lt,-.5,2.95,-3.2,.8,.15,.3,0xff2018);box(Lt,.5,2.95,-3.2,.8,.15,.3,0x2a5cff);front(-4.07,.82,.85);back(4.06,.9,.95,.22,.4);box(T,0,.52,-4.1,2.35,.3,.2,0xd8dadb)
 }
 wheels(s.wr,hw,s.wb,s.truck||s.bus||s.tram||s.fire||s.tow?.32:.23);
 return{paint:merge(P),glass:merge(G.length?G:[{g:BOX,m:M(0,-9,0,.01,.01,.01)}]),trim:merge(T),light:merge(Lt)}
}

// ---------- Bicycles ----------
// Faces -z like a car, with its wheels on the ground. Moving pieces are apart: front turns about the head tube (z -.40), wheel and crank about their own axles.
export function bikeGeometry(){
 const tube=(a,b,r,c)=>{const u=new THREE.Vector3(...a),v=new THREE.Vector3(...b),q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.clone().sub(u).normalize());return{g:TUBE,m:new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(.5),q,new THREE.Vector3(r*2,u.distanceTo(v),r*2)),c}},TUBE=new THREE.CylinderGeometry(.5,.5,1,8);
 const box=(x,y,z,a,b,d,c,rx=0)=>({g:BOX,m:M(x,y,z,a,b,d,rx),c}),D=0x17191b,S=0xb9bdc0,BB=[0,.28,.06],seat=[0,.76,.19],head=[0,.80,-.385],low=[0,.62,-.405];
 const paint=[tube(seat,head,.019),tube(low,BB,.022),tube(seat,BB,.019),tube([0,.84,-.38],[0,.58,-.41],.024)];for(const k of[-.055,.055])paint.push(tube([k*.4,.28,.08],[k,.34,.5],.011),tube([0,.75,.2],[k,.34,.5],.010));
 const trim=[tube(seat,[0,.88,.225],.014,S),box(0,.905,.25,.13,.05,.24,D),box(0,.905,.12,.05,.04,.12,D),box(0,.30,.28,.012,.04,.46,D),box(0,.74,.52,.13,.015,.34,S),tube([.05,.34,.5],[.05,.73,.6],.006,S),tube([-.05,.34,.5],[-.05,.73,.6],.006,S),box(0,.66,.70,.05,.05,.02,0xd02018)];
 const front=[tube([0,.90,.015],[0,.60,-.01],.013,S),box(0,.60,-.02,.12,.03,.05,S),tube([-.29,1.02,.10],[-.13,1.03,.02],.013,S),tube([.29,1.02,.10],[.13,1.03,.02],.013,S),tube([-.14,1.03,.02],[.14,1.03,.02],.013,S),tube([0,1.03,.02],[0,.88,.015],.014,S),tube([-.31,1.02,.14],[-.27,1.02,.05],.019,D),tube([.31,1.02,.14],[.27,1.02,.05],.019,D),{g:SPH,m:M(-.17,1.055,.02,.055,.045,.055),c:0xe0c060}];
 for(const k of[-.05,.05])front.push(tube([k,.60,-.02],[k,.34,-.15],.012,S));
 // A basket, with a loaf in it. Everybody here has one.
 for(const[x,z,a,d]of[[0,-.30,.34,.012],[0,-.06,.34,.012],[-.17,-.18,.012,.25],[.17,-.18,.012,.25]])for(let i=0;i<4;i++)front.push(box(x,.84+i*.055,z,a,.022,d,0x9a7038));front.push(box(0,.82,-.18,.33,.015,.24,0x7d5a2c),box(.03,.93,-.18,.09,.09,.30,0xc98d45,.25),box(0,.84,-.315,.09,.07,.03,0xfff4dc));
 const wheel=[{g:new THREE.TorusGeometry(.315,.024,8,28),m:M(0,0,0,1,1,1,0,Math.PI/2),c:D},{g:new THREE.TorusGeometry(.292,.009,6,28),m:M(0,0,0,1,1,1,0,Math.PI/2),c:S},{g:CYL,m:M(0,0,0,.05,.11,.05,0,0,Math.PI/2),c:S}];for(let i=0;i<8;i++)wheel.push({g:BOX,m:M(0,0,0,.004,.58,.004,i*Math.PI/8),c:S});
 const crank=[{g:CYL,m:M(.05,0,0,.17,.012,.17,0,0,Math.PI/2),c:S}];for(const k of[-1,1])crank.push(box(k*.075,-k*.0825,0,.018,.17,.026,S),box(k*.13,-k*.165,0,.10,.022,.07,D));
 return{paint:merge(paint),trim:merge(trim),front:merge(front),wheel:merge(wheel),crank:merge(crank)}
}
// The whole bike in one piece, for the racks: paint, and everything else.
export function rackBike(){const G=bikeGeometry(),at=(x,y,z)=>M(x,y,z);const one=list=>{const L=list.map(({g,m})=>{const q=g.clone();q.applyMatrix4(m);return q}),n=L.reduce((s,g)=>s+g.attributes.position.count,0),out=new THREE.BufferGeometry();for(const[k,w]of[['position',3],['normal',3],['uv',2],['color',3]]){const a=new Float32Array(n*w);let o=0;for(const g of L){a.set(g.attributes[k].array,o);o+=g.attributes[k].array.length}out.setAttribute(k,new THREE.BufferAttribute(a,w))}return out};
 return{paint:G.paint,trim:one([{g:G.trim,m:at(0,0,0)},{g:G.front,m:at(0,0,-.4)},{g:G.wheel,m:at(0,.34,.5)},{g:G.wheel,m:at(0,.34,-.55)},{g:G.crank,m:at(0,.28,.06)}])}}

// ---------- Foliage ----------
export function foliage(cards,size,seed,flat=1){ // leaf cards on a sphere, shaded like a volume
 let a=seed;const r=()=>{a=(a*16807)%2147483647;return a/2147483647},L=[];
 for(let i=0;i<cards;i++){const y=1-2*(i+.5)/cards,q=Math.sqrt(1-y*y),t=i*2.39996,d=new THREE.Vector3(Math.cos(t)*q,y,Math.sin(t)*q),k=cards>20?(.14+.30*Math.sqrt(r()))*(1+.42*Math.sin(d.x*4.1+seed)*Math.sin(d.y*3.7+1)+.30*Math.sin(d.z*6.3+d.x*2)):.27+r()*.16;const g=new THREE.PlaneGeometry(size*(.8+r()*.45),size*(.8+r()*.45));g.lookAt(d.clone().add(new THREE.Vector3(r()-.5,r()-.5,r()-.5).multiplyScalar(1.1)));g.translate(d.x*k,d.y*k*flat,d.z*k);const p=g.attributes.position,n=g.attributes.normal;for(let j=0;j<p.count;j++){const v=new THREE.Vector3(p.getX(j),p.getY(j)+.12,p.getZ(j)).normalize();n.setXYZ(j,v.x,v.y,v.z)}L.push({g})}
 // Mixed, so that the first few cards alone already make a whole crown.
 return merge(L.map((_,i)=>L[i*37%cards]))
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

// ---------- The pistol, and the hand that holds it ----------
// In metres. The barrel points to -z, up is +y, and the origin is where the slide, the frame and the grip meet.
// A side profile, [z, y] points, given a width and rounded edges.
function plate(points,width,bevel,hole){
 const s=new THREE.Shape(points.map(p=>new THREE.Vector2(...p)));if(hole)s.holes.push(new THREE.Path(hole.map(p=>new THREE.Vector2(...p))));
 const d=width-bevel*2;return crease(new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelOffset:-bevel,bevelSegments:2,curveSegments:8}).translate(0,0,-d/2).rotateY(-Math.PI/2),35)
}
// A soft tube through [x, y, z, radius across, radius up] points, with rounded ends.
function tube(path,seg=14,sub=4){
 const V=p=>new THREE.Vector3(p[0],p[1],p[2]),curve=new THREE.CatmullRomCurve3(path.map(V)),n=(path.length-1)*sub,rad=t=>{const k=Math.min(path.length-2,Math.floor(t*(path.length-1))),f=t*(path.length-1)-k,e=f*f*(3-2*f),a=path[k],b=path[k+1];return[a[3]+(b[3]-a[3])*e,(a[4]??a[3])+((b[4]??b[3])-(a[4]??a[3]))*e]},rings=[];
 // The sides of a ring follow the ring before it, or a tube that turns past straight up or down would be twisted there.
 let last=null;const ring=(c,d,rx,ry)=>{const side=new THREE.Vector3(0,1,0).cross(d);if(side.lengthSq()<.01)side.copy(last||{x:1,y:0,z:0}).addScaledVector(d,-side.dot(d));side.normalize();if(last&&side.dot(last)<0)side.negate();last=side.clone();const up=d.clone().cross(side);rings.push(Array.from({length:seg},(_,i)=>{const a=i/seg*Math.PI*2;return c.clone().addScaledVector(side,Math.cos(a)*rx).addScaledVector(up,Math.sin(a)*ry).toArray()}))};
 const cap=(t,s)=>{const c=curve.getPoint(t),d=curve.getTangent(t),[rx,ry]=rad(t),r=Math.min(rx,ry);for(const a of s<0?[1.45,1.05,.55]:[.55,1.05,1.45])ring(c.clone().addScaledVector(d,s*Math.sin(a)*r),d,rx*Math.cos(a),ry*Math.cos(a))};
 cap(0,-1);for(let i=0;i<=n;i++){const t=i/n;ring(curve.getPoint(t),curve.getTangent(t),...rad(t))}cap(1,1);return skin(rings,80)
}
export const MUZZLE=[0,.036,-.196];
export function pistolGeometry(){
 const STEEL=0x3a4046,DARK=0x15181b,BRIGHT=0xa3abb1,POLYMER=0x1d2023,PANEL=0x121416,b=(x,y,z,w,h,d,c,rx=0)=>({g:BOX,m:M(x,y,z,w,h,d,rx),c}),both=f=>[-1,1].flatMap(f);
 const slide=[
  {g:plate([[-.190,.024],[-.184,.017],[.040,.017],[.040,.052],[.036,.056],[-.182,.056],[-.190,.050]],.030,.0035),c:STEEL},
  ...both(k=>[...Array.from({length:7},(_,i)=>b(k*.0149,.036,.034-i*.0052,.0008,.030,.0022,DARK,.16)),...Array.from({length:4},(_,i)=>b(k*.0149,.036,-.150-i*.0052,.0008,.030,.0022,DARK,.16))]),
  b(.0085,.0525,-.066,.0140,.0080,.040,BRIGHT),b(.0150,.046,-.066,.0010,.0120,.040,BRIGHT),b(.0152,.044,-.042,.0014,.005,.012,DARK),
  {g:CYL,m:M(0,.038,-.189,.0170,.008,.0170,Math.PI/2),c:BRIGHT},{g:CYL,m:M(0,.038,-.1932,.0110,.0006,.0110,Math.PI/2),c:0x030404},{g:CYL,m:M(0,.0235,-.1895,.0070,.004,.0070,Math.PI/2),c:DARK},
  // Sights: a notch with two dots at the back, a post with one in front.
  ...both(k=>[b(k*.0070,.0610,.030,.0066,.0090,.010,DARK),{g:SPH,m:M(k*.0070,.0618,.0352,.0034,.0034,.0014),c:0xe9f2e6}]),b(0,.0575,.030,.0200,.0030,.012,DARK),b(0,.0605,-.176,.0042,.0100,.011,DARK),{g:SPH,m:M(0,.0628,-.1703,.0032,.0032,.0014),c:0xffb13d}];
 const frame=[
  {g:plate([[-.178,.004],[-.172,.000],[-.080,-.002],[-.012,-.004],[.004,-.050],[.018,-.108],[.066,-.108],[.052,-.040],[.050,-.010],[.060,.008],[.056,.016],[.040,.018],[-.178,.018]],.030,.0045),c:POLYMER},
  {g:plate([[-.010,.000],[-.080,.000],[-.080,-.030],[-.072,-.040],[-.016,-.040],[-.004,-.034]],.012,.0022,[[-.016,-.004],[-.010,-.028],[-.018,-.0345],[-.068,-.0345],[-.074,-.027],[-.074,-.004]]),c:POLYMER},
  {g:plate([[-.036,-.002],[-.044,-.002],[-.043,-.014],[-.047,-.027],[-.041,-.028],[-.036,-.015]],.0075,.0012),c:DARK},
  {g:plate([[.012,-.107],[.070,-.107],[.072,-.117],[.012,-.119]],.032,.003),c:DARK},
  ...both(k=>[...Array.from({length:9},(_,i)=>b(k*.0151,-.030-i*.0078,.027+i*.0021,.0012,.0038,.030,PANEL,-.2)),...[0,1,2].map(i=>b(k*.0125,-.0010,-.112-i*.016,.006,.0060,.0060,DARK)),{g:CYL,m:M(k*.0150,.008,-.020,.006,.0016,.006,0,0,Math.PI/2),c:BRIGHT},{g:CYL,m:M(k*.0150,.006,.034,.0045,.0016,.0045,0,0,Math.PI/2),c:BRIGHT}]),
  b(-.0158,.0125,.006,.0022,.0045,.034,DARK),{g:CYL,m:M(-.0160,-.020,.004,.0085,.003,.0085,0,0,Math.PI/2),c:DARK}];
 return{slide:merge(slide),frame:merge(frame),whole:merge([...slide,...frame])}
}
// The player's right hand around the grip, and the arm behind it.
export function gripGeometry(){
 const SKIN=0xd9a07c,NAIL=0xf0b493,parts=[],add=(g,c=SKIN)=>parts.push({g,c});
 // The palm behind the grip, then the back of the hand along its right side to the knuckles, and the ball and web of the thumb.
 add(tube([[.030,-.078,.158,.026,.022],[.024,-.071,.130,.030,.026],[.014,-.060,.102,.034,.036],[.008,-.052,.080,.030,.040],[.010,-.048,.066,.024,.036]],20));
 add(tube([[.020,-.056,.100,.020,.034],[.026,-.052,.070,.0175,.039],[.0295,-.050,.044,.0135,.037],[.0315,-.049,.026,.0095,.033]],18));
 add(tube([[.008,-.062,.100,.024,.028],[-.004,-.040,.084,.021,.025],[-.010,-.022,.070,.0165,.019],[-.014,-.016,.060,.0140,.015]],16));
 add(tube([[.022,-.026,.074,.016,.020],[.008,-.012,.071,.015,.014],[-.008,-.012,.066,.014,.014]],14));
 // Three fingers close around the front of the grip, under the trigger guard.
 [[-.052,.0108],[-.0725,.0104],[-.0915,.0092]].forEach(([y,r],i)=>{const z=-(y+.052)*.24;add(tube([[.030,y+.006,.050+z,r],[.034,y+.003,.026+z,r*1.08],[.031,y,.000+z,r],[.017,y-.001,-.0165+z,r*1.02],[-.004,y-.001,-.0175+z,r*.96],[-.021,y,-.004+z,r*.94],[-.0245,y,.013+z,r*.80]],12))});
 for(const[y,z]of[[-.050,.026],[-.070,.031],[-.089,.035]])add(new THREE.SphereGeometry(.0088,10,8).translate(.0365,y,z));
 // The first finger on the trigger.
 add(tube([[.030,-.026,.046,.0125],[.032,-.019,.020,.0112],[.030,-.015,-.008,.0100],[.023,-.016,-.032,.0094],[.009,-.017,-.0445,.0084]],12));
 // The thumb along the left side of the frame, with its nail.
 add(tube([[-.012,-.018,.066,.0145],[-.024,-.011,.046,.0125],[-.0275,-.005,.022,.0112],[-.0270,-.001,-.002,.0104],[-.0255,.001,-.018,.0082]],12));
 parts.push({g:SPH,m:M(-.0335,.004,-.013,.0070,.0130,.0175,0,-.15,.35),c:NAIL});
 // The arm: a shirt cuff, then a jacket sleeve with a few folds.
 const arm=t=>[.030+t*.06,-.074-t*.13,.150+t*.40],A=(t,r)=>[...arm(t),r,r];
 return{skin:merge(parts),cuff:tube([A(-.030,.0315),A(.02,.0335),A(.07,.034)],22),sleeve:tube([A(.045,.0385),A(.06,.0425),A(.12,.0415),A(.17,.0455),A(.23,.0435),A(.32,.0490),A(.40,.0465),A(.52,.0530),A(.70,.0540),A(1,.0600)],22)}
}
// The rest of what the player can hold is drawn in the same space. Everything below shares the pistol's grip, so gripGeometry() fits it all.
const SKIN=0xd9a07c,NAIL=0xf0b493,both=f=>[-1,1].flatMap(f),bar=(x,y,z,w,h,d,c,rx=0)=>({g:BOX,m:M(x,y,z,w,h,d,rx),c}),rod=(x,y,z,r,l,c)=>({g:CYL,m:M(x,y,z,r*2,l,r*2,Math.PI/2),c});
// A sleeve and shirt cuff from a wrist, running back along a direction.
function forearm(from,dir,length=1){
 const l=Math.hypot(...dir),A=(t,r)=>[...from.map((v,i)=>v+dir[i]/l*t),r,r];
 return{cuff:tube([A(-.010,.0315),A(.04,.0335),A(.09,.034)],22),sleeve:tube([[.065,.0385],[.08,.0425],[.14,.0415],[.19,.0455],[.25,.0435],[.34,.049],[.42,.0465],[.54,.053],[.72,.054],[length,.06]].map(q=>A(...q)),22)}
}
// A clenched right fist at the origin, knuckles towards -z, back of the hand up. Mirror it for the left.
export function fistGeometry(){
 const parts=[],add=(g,c=SKIN)=>parts.push({g,c});
 add(tube([[0,-.003,.140,.024,.020],[0,-.001,.098,.029,.024],[0,.001,.060,.040,.028],[0,.001,.020,.045,.030],[.001,.001,-.018,.044,.027]],22));
 // The palm the fingers close on.
 parts.push({g:SPH,m:M(-.001,-.012,-.026,.092,.054,.084),c:SKIN});
 // Each finger runs forward from its knuckle, folds down, and tucks its tip into the palm.
 [[-.0335,0,.0125],[-.0110,.0025,.0130],[.0115,.0010,.0125],[.0330,-.0035,.0112]].forEach(([x,y,r],i)=>{const z=Math.abs(i-1)*.0045;add(tube([[x*.94,.010+y,-.004+z,r*1.02],[x,.013+y,-.034+z,r*1.1],[x,.007+y,-.060+z,r],[x,-.012+y,-.069+z,r*1.04],[x,-.030+y,-.056+z,r*.96],[x,-.032+y,-.030+z,r*.92],[x,-.026+y,-.012+z,r*.8]],14));add(new THREE.SphereGeometry(r*.92,12,9).translate(x,.017+y,-.037+z))});
 // The thumb folds across the fingers from below.
 add(tube([[-.010,-.003,.088,.016],[-.034,-.011,.046,.0190],[-.047,-.023,.008,.0160],[-.045,-.035,-.026,.0130],[-.028,-.043,-.046,.0122],[-.010,-.045,-.050,.0100]],14));
 parts.push({g:SPH,m:M(-.014,-.045,-.0595,.0150,.0120,.0060,0,.1,0),c:NAIL});
 const a=forearm([0,-.004,.130],[.02,-.10,1],1.1);return{skin:merge(parts),...a}
}
// An open right hand reaching forward, palm down, the fingers a little bent as if around a handle. Knuckles at the origin; mirror it for the left.
export function openHandGeometry(){
 const parts=[],add=(g,c=SKIN)=>parts.push({g,c});
 add(tube([[0,-.003,.140,.024,.020],[0,-.001,.098,.029,.022],[0,.002,.060,.040,.022],[0,.003,.020,.044,.020],[.001,.001,-.006,.043,.016]],22));
 [[-.0335,0,.0108,.86],[-.0112,.003,.0114,1],[.0112,.002,.0112,.95],[.0325,-.003,.0098,.76]].forEach(([x,y,r,l],i)=>{const s=1+(i-1.5)*.05;add(tube([[x*.95,.004+y,.004,r*1.08],[x*s,.007+y,-.026*l,r*1.04],[x*s*1.03,.002+y,-.054*l,r],[x*s*1.04,-.014+y,-.077*l,r*.94],[x*s*1.03,-.034+y,-.088*l,r*.80]],14));parts.push({g:SPH,m:M(x*s*1.04,-.021+y,-.0885*l,.0100,.0150,.0060,-.35,0,0),c:NAIL})});
 add(tube([[-.014,-.004,.090,.017],[-.040,-.012,.052,.0165],[-.058,-.020,.018,.0138],[-.064,-.028,-.012,.0118],[-.062,-.034,-.032,.0092]],14));
 const a=forearm([0,-.004,.130],[.04,-.16,1],1.1);return{skin:merge(parts),...a}
}
// A right hand holding a flat pack by its right edge: fingers below, thumb on top. The pack is .21 wide, .042 thick, and lies in x and z.
export function packHandGeometry(){
 const parts=[],add=(g,c=SKIN)=>parts.push({g,c});
 add(tube([[.158,.018,.140,.026,.024],[.146,.008,.105,.030,.027],[.134,-.004,.060,.034,.028],[.126,-.010,.015,.034,.023],[.120,-.013,-.018,.030,.019]],20));
 [.034,.011,-.012,-.034].forEach((z,i)=>add(tube([[.134,-.006,z+.006,.0125],[.122,-.015,z,.0122],[.090,-.0155,z-.004,.0112],[.050,-.0125,z-.007,.0102],[.022,-.0115,z-.008,.0086]].map(p=>[p[0]+(i===3?.004:0),p[1],p[2],p[3]*(i===3?.9:1)]),12)));
 add(tube([[.146,.010,.086,.0195],[.140,.030,.056,.0170],[.126,.046,.030,.0142],[.112,.053,.006,.0126],[.101,.0535,-.014,.0104]],14));
 parts.push({g:SPH,m:M(.104,.0635,-.010,.0125,.0060,.0170,-.1,.5,0),c:NAIL});
 const a=forearm([.160,.020,.145],[.30,.30,.92],.95);return{skin:merge(parts),...a}
}
// The left hand under the front of a long gun: palm below, fingers up the right side, thumb up the left. Fits a grip .044 wide, from y .028 to .078, around z -.34.
export function foreGeometry(){
 const parts=[],add=(g,c=SKIN)=>parts.push({g,c});
 add(tube([[-.078,-.052,-.205,.025,.022],[-.060,-.034,-.235,.030,.026],[-.030,-.004,-.280,.036,.026],[-.008,.006,-.325,.040,.021],[.004,.009,-.362,.034,.017]],20));
 [[-.300,.0118],[-.3235,.0124],[-.3470,.0120],[-.3695,.0106]].forEach(([z,r])=>add(tube([[-.010,.008,z+.004,r*1.1],[.016,.010,z,r*1.08],[.0325,.024,z-.002,r],[.0355,.046,z-.002,r*.96],[.0330,.064,z,r*.90],[.0305,.074,z+.001,r*.78]],12)));
 add(tube([[-.046,-.018,-.262,.0185],[-.043,.006,-.290,.0165],[-.0385,.030,-.312,.0138],[-.0355,.050,-.330,.0124],[-.0330,.066,-.342,.0098]],14));
 parts.push({g:SPH,m:M(-.0425,.061,-.339,.0060,.0165,.0130,-.5,0,-.15),c:NAIL});
 const a=forearm([-.082,-.056,-.200],[-.42,-.50,.78],.95);return{skin:merge(parts),...a}
}
export const MG_MUZZLE=[0,.062,-.700],TUBE_MUZZLE=[0,.138,-.640];
const GRIP={g:plate([[.000,.010],[.004,-.050],[.018,-.108],[.066,-.108],[.052,-.040],[.050,.010]],.030,.0045),c:0x1d2023},GUARD=[{g:plate([[-.006,.006],[-.082,.006],[-.082,-.030],[-.074,-.040],[-.016,-.040],[-.004,-.034]],.012,.0022,[[-.014,-.002],[-.010,-.028],[-.018,-.0345],[-.068,-.0345],[-.075,-.027],[-.075,-.002]]),c:0x1d2023},{g:plate([[-.036,-.002],[-.044,-.002],[-.043,-.014],[-.047,-.027],[-.041,-.028],[-.036,-.015]],.0075,.0012),c:0x15181b}];
// A machine gun: receiver, perforated barrel jacket, curved magazine and a short stock. bolt: the piece that slides back with every shot.
export function machineGunGeometry(){
 const STEEL=0x3a4046,DARK=0x15181b,BRIGHT=0xa3abb1,POLYMER=0x1d2023,WOOD=0x7a4a2a,BRASS=0xc9a24a;
 const bolt=[bar(.0265,.066,-.010,.010,.010,.090,BRIGHT),{g:CYL,m:M(.040,.066,-.040,.012,.028,.012,0,0,Math.PI/2),c:BRIGHT},{g:SPH,m:M(.056,.066,-.040,.017,.017,.017),c:DARK}];
 const body=[GRIP,...GUARD,
  {g:plate([[-.215,.012],[-.200,.004],[.080,.004],[.105,.022],[.105,.086],[.092,.094],[-.200,.094],[-.215,.084]],.046,.005),c:STEEL},
  {g:plate([[-.190,.090],[.070,.090],[.052,.108],[-.170,.108]],.030,.004),c:POLYMER},
  bar(.0235,.066,-.030,.0014,.020,.120,DARK),bar(.0238,.040,.045,.0014,.012,.040,BRIGHT),...both(k=>[-.180,-.070,.080].map(z=>({g:CYL,m:M(k*.0235,.020,z,.008,.0024,.008,0,0,Math.PI/2),c:BRIGHT}))),
  // Wooden fore-end below, slotted steel jacket and barrel above.
  {g:plate([[-.455,.034],[-.445,.028],[-.225,.028],[-.212,.034],[-.212,.076],[-.455,.076]],.044,.007),c:WOOD},...Array.from({length:4},(_,i)=>bar(0,.0275,-.405+i*.048,.030,.003,.010,0x55321c)),
  rod(0,.078,-.375,.0225,.335,STEEL),...Array.from({length:7},(_,i)=>i*.040-.500).flatMap(z=>[...both(k=>bar(k*.0200,.088,z,.0060,.0090,.024,DARK)),bar(0,.1000,z,.0090,.0030,.024,DARK)]),
  rod(0,.062,-.555,.0125,.250,DARK),rod(0,.062,-.655,.0185,.075,STEEL),...both(k=>[-.640,-.662].map(z=>bar(k*.0170,.062,z,.0060,.0120,.010,0x050606))),rod(0,.062,-.6935,.0110,.0012,0x030404),
  rod(0,.030,-.505,.0085,.100,DARK),
  // Magazine: a curve of plates, with brass showing at the top.
  {g:plate([[-.112,.010],[-.172,.010],[-.182,-.060],[-.206,-.128],[-.240,-.186],[-.188,-.212],[-.152,-.150],[-.124,-.078]],.030,.004),c:0x2a2f33},...both(k=>[[-.147,-.030,-.05],[-.156,-.075,-.22],[-.172,-.118,-.36],[-.194,-.158,-.5]].map(([z,y,a])=>bar(k*.0152,y,z,.0012,.005,.050,DARK,a))),bar(0,.012,-.142,.022,.008,.048,BRASS),
  // Sights, carrying handle and stock.
  bar(0,.118,.020,.022,.020,.012,DARK),...both(k=>bar(k*.0085,.131,.020,.005,.012,.012,DARK)),bar(0,.112,-.520,.006,.046,.012,DARK),{g:SPH,m:M(0,.133,-.513,.005,.005,.002),c:0xffb13d},...both(k=>bar(k*.013,.120,-.520,.003,.030,.012,DARK)),
  {g:plate([[.100,.030],[.100,.078],[.230,.072],[.300,.078],[.300,-.050],[.280,-.050],[.200,.014]],.034,.007),c:WOOD},{g:plate([[.298,-.054],[.298,.082],[.314,.080],[.314,-.052]],.036,.004),c:POLYMER}];
 return{bolt:merge(bolt),body:merge(body),whole:merge([...bolt,...body])}
}
// A bazooka: a long tube on the shoulder. round: the rocket's nose in its mouth, gone after the shot. rocket: the whole rocket in flight, nose towards -z.
export function bazookaGeometry(){
 const GREEN=0x4d5b38,DEEP=0x35402a,DARK=0x15181b,BRIGHT=0xa3abb1,YELLOW=0xe0a81e,RED=0xb8402c,Y=TUBE_MUZZLE[1];
 // Open rings around the tube's axis: [z, radius] points, front to back, outside then inside.
 const lathe=pts=>new THREE.LatheGeometry(pts.map(([z,r])=>new THREE.Vector2(r,z)),30).rotateX(Math.PI/2).translate(0,Y,0);
 const tubeWall=crease(lathe([[-.560,.049],[-.640,.049],[-.640,.066],[-.618,.068],[-.596,.060],[-.590,.0565],[.270,.0565],[.276,.060],[.350,.082],[.362,.082],[.362,.075],[.276,.050],[.200,.049]]),35);
 const nose=z=>[{g:crease(lathe([[z-.150,.0005],[z-.140,.010],[z-.105,.030],[z-.060,.043],[z-.030,.046],[z,.046]]),35),c:DEEP},{g:lathe([[z-.034,.0468],[z-.020,.0468]]),c:YELLOW},{g:lathe([[z-.156,.0005],[z-.154,.007],[z-.136,.011]]),c:BRIGHT}];
 const body=[GRIP,...GUARD,{g:tubeWall,c:GREEN},{g:lathe([[-.300,.0465],[-.301,.0005]]),c:0x030404},{g:lathe([[.200,.0005],[.201,.0485]]),c:0x030404},
  ...[-.470,-.120,.120].flatMap(z=>[{g:lathe([[z-.012,.0566],[z-.010,.0600],[z+.010,.0600],[z+.012,.0566]]),c:DARK}]),{g:lathe([[-.545,.0572],[-.520,.0572]]),c:YELLOW},
  // Grip housing, fore-end, shoulder rest and sight.
  {g:plate([[-.150,.004],[.075,.004],[.090,.020],[.090,.086],[-.165,.086],[-.165,.018]],.036,.005),c:DARK},{g:plate([[-.455,.034],[-.445,.028],[-.235,.028],[-.222,.034],[-.222,.090],[-.455,.090]],.044,.007),c:0x24292c},
  {g:plate([[.120,.086],[.120,.050],[.150,.030],[.235,.030],[.255,.050],[.255,.086]],.052,.010),c:0x24292c},
  bar(-.050,.200,-.130,.030,.040,.090,DARK),bar(-.040,.178,-.130,.018,.020,.050,DARK),{g:CYL,m:M(-.050,.202,-.082,.026,.008,.026,Math.PI/2),c:0x2f5d6c},{g:CYL,m:M(-.050,.202,-.177,.026,.006,.026,Math.PI/2),c:0x7fc0d8},bar(0,.206,-.590,.006,.026,.010,DARK),
  bar(.0570,.150,-.300,.0020,.026,.110,YELLOW),...[0,1,2].map(i=>bar(.0582,.150,-.335+i*.035,.0012,.026,.012,DARK))];
 const flying=[...nose(-.010),{g:lathe([[-.010,.046],[.060,.030],[.250,.026],[.262,.018],[.262,.0005]]),c:GREEN},{g:lathe([[.080,.0305],[.100,.0300]]),c:RED},...[0,1,2,3].map(i=>({g:new THREE.BoxGeometry(.004,.060,.080).translate(0,.050,.215).rotateZ(i*Math.PI/2+Math.PI/4).translate(0,Y,0),c:DARK}))];
 return{body:merge(body),round:merge(nose(-.590)),rocket:merge(flying).translate(0,-Y,0),whole:merge([...body,...nose(-.590)])}
}
