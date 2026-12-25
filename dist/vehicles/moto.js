// Motorbikes. They share taking, riding and lying about with the bicycles in bike.js; this module knows what an engine changes.
// MOTOS, throttle(), lean(), swing(), leap(), thrown() and stands() are pure and tested in tests/. motoGeometry() makes the shapes, Fleet draws them, and Motos parks them along the streets.
import * as THREE from '../vendor/three/three.module.min.js';
import {limb,merge,at as M,BOX,CYL,SPH} from './models.js';

// top: m/s. pull: how hard it speeds up, m/s². grip: how hard it can turn. seat: height, and how far behind the middle. r: wheel. axles: front and rear.
export const MOTOS={
 scooter:{name:'Scooter',top:19,pull:4.6,grip:8.5,seat:.76,back:.24,r:.23,axles:[-.62,.58],head:-.46,act:'perch',pitch:1.25},
 road:{name:'Road bike',top:44,pull:12.5,grip:12.5,seat:.80,back:.22,r:.31,axles:[-.74,.70],head:-.52,act:'ride',pitch:1.5},
 trail:{name:'Trail bike',top:31,pull:9.5,grip:10,seat:.88,back:.16,r:.34,axles:[-.74,.70],head:-.46,act:'ride',pitch:1.75},
};
export const SHARE=[['scooter',.42],['road',.33],['trail',.25]],COLORS={scooter:[0x9ccfc0,0xe9ddc0,0xc4483a,0x86a9cf],road:[0xa81f1c,0x1b1d21,0x1f4fa0,0xd8d9d6],trail:[0xe6a417,0x2f8a3c,0xe4e4e0,0x2d62b8]};
export const FALL=9,G=9.8; // m/s into something solid, from which the rider goes on alone
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),BRAKE=13;

// Speed after dt seconds. hand: both brakes at once.
export function throttle(m,v,forward,hand,dt){
 if(hand)return v>0?Math.max(0,v-BRAKE*1.15*dt):Math.min(0,v+BRAKE*dt);
 if(forward>0)return v<m.top?Math.min(m.top,v+(v<0?BRAKE:m.pull*Math.pow(1-v/m.top,.6)+.2)*forward*dt):Math.max(m.top,v-3*dt);
 if(forward<0)return v>0?Math.max(0,v+BRAKE*forward*dt):Math.max(-2,v+3*forward*dt);
 return v>0?Math.max(0,v-(.8+v*.10)*dt):Math.min(0,v+4*dt)
}
// How fast it turns with the bars at 1, in radians a second: tight when slow, and never harder than the tires hold.
export const swing=(m,v,wet=0)=>Math.abs(v)<.8?1.1:Math.sign(v)*Math.min(2,Math.abs(v)*.6,m.grip*(1-.3*wet)/Math.abs(v));
// How far it leans in that curve.
export const lean=(v,w)=>clamp(Math.atan(v*w/G),-.92,.92);
// How far the front wheel rises: only with power left over, and it comes down by itself.
export const rear=(m,v,forward,ask)=>ask&&forward>.3&&v>2.5&&v<m.top*.8?.62*clamp(m.pull/9,.35,1):0;
// Leaving the ground: the speed upwards after a slope that ended. rise: how fast it was climbing.
export const leap=(v,rise)=>v>7&&rise>1.6?Math.min(9,rise*1.05):0;
// What it costs the rider to meet something solid at v m/s.
export const thrown=v=>v<FALL?0:Math.round(Math.min(70,(v-FALL)*2.3+8));
// Which motorbikes stand at the kerb of a block: from its place alone. r: numbers of its own. free(side,s): whether there is room.
export function stands(r,free){
 const L=[],n=r()<.5?1:r()<.35?2:0;for(let i=0;i<n;i++){let k=r(),kind='trail';for(const[q,s]of SHARE)if((k-=s)<0){kind=q;break}const c=COLORS[kind],color=c[Math.floor(r()*c.length)],side=Math.floor(r()*4),s0=Math.floor(r()*9);
  for(let j=0;j<36;j++){const a=(side+Math.floor(j/9))%4,s=-14+((s0+j)%9)*3.5;if(!free(a,s)||L.some(q=>q.side===a&&Math.abs(q.s-s)<2))continue;L.push({kind,color,side:a,s});break}}
 return L
}

// ---------- Shapes ----------
// Facing -z, wheels on the ground. front turns about the steering head; everything of it is measured from there.
export function motoGeometry(kind){
 const m=MOTOS[kind],[f,b]=m.axles,R=m.r,D=0x141618,S=0xb4b9bc,K=0x26292c,TUBE=new THREE.CylinderGeometry(.5,.5,1,10),up=new THREE.Vector3(0,1,0);
 const tube=(a,c,r,col)=>{const u=new THREE.Vector3(...a),v=new THREE.Vector3(...c);return{g:TUBE,m:new THREE.Matrix4().compose(u.clone().add(v).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(up,v.clone().sub(u).normalize()),new THREE.Vector3(r*2,u.distanceTo(v),r*2)),c:col}},both=(a,c,r,col)=>[tube(a,c,r,col),tube([-a[0],a[1],a[2]],[-c[0],c[1],c[2]],r,col)];
 const box=(x,y,z,a,h,d,c,rx=0)=>({g:BOX,m:M(x,y,z,a,h,d,rx),c}),ball=(x,y,z,a,h,d,c,rx=0)=>({g:SPH,m:M(x,y,z,a,h,d,rx),c});
 // A body swept from front to back: rows of [z, half width, half height, y].
 const hull=(rows,c,seg=14)=>({g:limb(rows.map(([z,w,h,y])=>[z,w,h,-y]),seg),m:M(0,0,0,1,1,1,Math.PI/2),c});
 // Half a tire's cover. a0 and a1: from where to where, measured from straight up towards the front.
 const guard=(z,y,r,w,a0,a1,c)=>{const L=[];for(let i=0;i<7;i++){const a=a0+(a1-a0)*(i+.5)/7;L.push({g:BOX,m:M(0,y+Math.cos(a)*r,z-Math.sin(a)*r,w,.022,r*Math.abs(a1-a0)/7*1.12,a),c})}return L};
 const paint=[],trim=[],front=[],fender=[],lamp=[],h=m.head,tire=kind==='trail'?.055:kind==='road'?.07:.05,ax=f-h;
 if(kind==='road'){
  paint.push(hull([[-.40,.04,.03,.80],[-.36,.115,.075,.82],[-.22,.165,.125,.845],[-.06,.16,.12,.835],[.08,.115,.07,.80],[.14,.08,.03,.775]]),hull([[.34,.10,.03,.845],[.50,.105,.05,.875],[.68,.075,.045,.925],[.82,.03,.02,.955]]),hull([[-.86,.035,.03,.76],[-.80,.13,.10,.80],[-.66,.185,.15,.80],[-.50,.18,.16,.76],[-.40,.13,.10,.74]]));
  for(const k of[-1,1])paint.push({g:SPH,m:M(k*.15,.55,-.30,.07,.36,.62,.18),c:undefined});
  trim.push(hull([[.02,.10,.025,.80],[.16,.125,.035,.79],[.34,.125,.035,.815],[.42,.08,.03,.85]],D),box(0,.42,-.06,.24,.30,.40,K),ball(.13,.40,-.02,.10,.24,.26,S),ball(-.13,.40,-.02,.10,.24,.26,S),box(0,.62,-.02,.20,.16,.34,D),...both([.10,.40,.12],[.11,R,b],.026,K),...both([.13,.62,-.36],[.13,.66,.16],.022,S),tube([.10,.34,-.24],[.10,.22,-.02],.026,S),tube([.10,.22,-.02],[.17,.30,.38],.028,S),tube([.17,.30,.36],[.20,.50,.78],.05,S),tube([.20,.50,.77],[.202,.51,.80],.035,D),box(0,.98,-.70,.24,.16,.012,0x2a3338,-.75),box(0,.62,.84,.15,.10,.012,0xe6e8e8,.3),box(0,.76,.76,.02,.26,.02,D,.5));
  for(const k of[-1,1])trim.push(box(k*.20,.36,.20,.11,.022,.045,S));
  front.push(...both([.095,.90,.04],[.095,R,ax],.024,S),box(0,.88,.05,.24,.03,.08,K),...both([.10,.93,.06],[.29,.95,.14],.013,K),...both([.24,.945,.12],[.33,.955,.165],.019,D),...both([.17,.95,.08],[.27,1.10,.02],.007,D),ball(.29,1.12,.02,.12,.07,.03,D),ball(-.29,1.12,.02,.12,.07,.03,D));fender.push(...guard(ax,R,R+.035,.15,-1.1,.7));
  lamp.push(ball(.075,.80,-.835,.10,.055,.07,0xfff3da),ball(-.075,.80,-.835,.10,.055,.07,0xfff3da),ball(0,.935,.80,.12,.035,.05,0xe0140e));
 }else if(kind==='trail'){
  paint.push(hull([[-.36,.05,.05,.90],[-.26,.12,.10,.90],[-.08,.115,.09,.91],[.04,.07,.04,.92]]),hull([[.44,.10,.02,.93],[.66,.10,.022,.965],[.92,.06,.014,1.01]]));for(const k of[-1,1])paint.push({g:SPH,m:M(k*.135,.80,-.28,.05,.24,.40,.35),c:undefined},{g:SPH,m:M(k*.115,.80,.40,.04,.20,.40,-.2),c:undefined});
  trim.push(hull([[-.12,.06,.03,.945],[.06,.095,.035,.94],[.44,.10,.035,.94],[.60,.07,.025,.955]],D),box(0,.50,-.04,.20,.32,.30,K),ball(.12,.42,0,.08,.20,.22,S),ball(-.12,.42,0,.08,.20,.22,S),...both([.09,.48,.10],[.09,R,b],.024,S),...both([.07,.86,-.36],[.10,.34,-.22],.02,S),...both([.07,.86,-.30],[.08,.86,.44],.018,S),...both([.09,.44,.12],[.08,.86,.36],.016,S),tube([.12,.60,-.18],[.14,.62,.20],.024,S),tube([.15,.68,.22],[.16,.82,.62],.045,S),tube([0,.42,.18],[0,.78,.22],.035,0xd8b020));
  for(const k of[-1,1])trim.push(box(k*.20,.40,.08,.12,.022,.05,S));
  front.push(...both([.10,1.02,.06],[.10,R,ax],.027,S),box(0,.98,.06,.25,.03,.08,K),...both([.06,1.06,.06],[.24,1.14,.12],.013,K),tube([-.14,1.12,.09],[.14,1.12,.09],.011,K),...both([.24,1.14,.12],[.38,1.14,.17],.019,D));fender.push(...guard(ax+.03,R+.10,R+.13,.16,-.75,.75),box(0,.94,-.05,.20,.24,.02,undefined,.25));for(const q of fender)delete q.c;
  lamp.push(ball(0,.93,-.545,.12,.10,.05,0xfff3da),box(0,.985,.90,.08,.03,.03,0xe0140e));
 }else{
  paint.push(hull([[.02,.13,.10,.50],[.12,.185,.18,.52],[.34,.205,.20,.52],[.60,.18,.17,.53],[.80,.08,.07,.56]],undefined,18));
  // The shield in front of the legs, the floor, and the cover of the steering head.
  for(let i=0;i<6;i++){const k=i/5,y=.30+k*.52;paint.push({g:BOX,m:M(0,y,-.36-k*.075,.40-k*.12,.115,.035,-.145),c:undefined})}paint.push(box(0,.275,-.14,.36,.045,.50),{g:SPH,m:M(0,.90,-.47,.30,.20,.22),c:undefined});
  trim.push(hull([[.0,.10,.02,.72],[.10,.15,.045,.725],[.42,.155,.05,.74],[.60,.13,.035,.745],[.66,.08,.02,.74]],0x4a3526,16),box(0,.302,-.14,.30,.012,.44,D),box(.12,.27,.52,.08,.16,.34,K),tube([.17,.24,.40],[.19,.27,.78],.036,S),box(0,.60,.80,.13,.09,.012,0xe6e8e8,.15),...both([.10,.80,.62],[.10,.86,.82],.010,S),box(0,.865,.76,.24,.012,.20,S));
  front.push(tube([0,.88,.02],[0,R+.12,ax],.024,S),...both([.055,R+.14,ax],[.055,R,ax],.020,S),...both([.05,.93,0],[.24,.97,.07],.014,S),...both([.21,.965,.06],[.31,.975,.11],.020,D),...both([.16,.98,.05],[.25,1.14,.03],.007,S),ball(.26,1.16,.03,.10,.09,.02,S),ball(-.26,1.16,.03,.10,.09,.02,S));fender.push(...guard(ax,R,R+.04,.15,-1.2,.9));
  lamp.push(ball(0,.90,-.575,.15,.15,.06,0xfff3da),ball(0,.70,.795,.10,.06,.05,0xe0140e))
 }
 for(const L of[paint,fender])for(const q of L)delete q.c;
 const turn=(g,c)=>({g,m:M(0,0,0,1,1,1,0,Math.PI/2),c}),wheel=[turn(new THREE.TorusGeometry(R-tire*.75,tire,10,30),0x15171a),{g:CYL,m:M(0,0,0,.09,.12,.09,0,0,Math.PI/2),c:S}];
 if(kind==='trail'){wheel.push(turn(new THREE.TorusGeometry(R-tire*1.7,.012,6,30),S));for(let i=0;i<12;i++)wheel.push({g:BOX,m:M(0,0,0,.006,(R-tire*1.6)*2,.006,i*Math.PI/12),c:S});for(let i=0;i<26;i++){const a=i*Math.PI*2/26;wheel.push({g:BOX,m:M((i%2?.022:-.022),Math.cos(a)*(R+.002),Math.sin(a)*(R+.002),.04,.022,.03,a),c:0x15171a})}}
 else{const n=kind==='road'?3:5,r=R-tire*1.35;wheel.push(turn(new THREE.TorusGeometry(r,.022,6,30),kind==='road'?0x2a2d30:S));for(let i=0;i<n;i++)wheel.push({g:BOX,m:M(0,0,0,.035,r,.05).premultiply(new THREE.Matrix4().makeRotationX(i*Math.PI*2/n).multiply(new THREE.Matrix4().makeTranslation(0,r/2,0))),c:kind==='road'?0x2a2d30:S});wheel.push({g:CYL,m:M(.05,0,0,r*1.15,.008,r*1.15,0,0,Math.PI/2),c:S})}
 return{paint:merge(paint),trim:merge(trim),front:merge(front),fender:merge(fender),lamp:merge(lamp),wheel:merge(wheel)}
}

// ---------- Drawing ----------
const MANY=20;
export class Fleet{
 constructor(E,trim){
  const mk=(g,m,n=MANY)=>{const q=new THREE.InstancedMesh(g,m,n);q.instanceMatrix.setUsage(THREE.DynamicDrawUsage);q.setColorAt(0,new THREE.Color(1,1,1));q.count=0;q.frustumCulled=false;q.castShadow=true;q.receiveShadow=true;E.scene.add(q);return q};
  const paint=new THREE.MeshStandardMaterial({roughness:.24,metalness:.35}),lamp=new THREE.MeshBasicMaterial({vertexColors:true});this.kinds={};
  for(const k in MOTOS){const g=motoGeometry(k);this.kinds[k]={n:0,m:MOTOS[k],paint:mk(g.paint,paint),fender:mk(g.fender,paint),trim:mk(g.trim,trim),front:mk(g.front,trim),lamp:mk(g.lamp,lamp),wheel:mk(g.wheel,trim,MANY*2)};this.kinds[k].lamp.castShadow=false}
  this.a=new THREE.Matrix4();this.b=new THREE.Matrix4();this.e=new THREE.Euler();this.o=new THREE.Object3D()
 }
 begin(){for(const k in this.kinds)this.kinds[k].n=0}
 // up: how far the nose points upwards, about the rear wheel.
 one(x,y,z,yaw,{kind,lean=0,turn=0,spin=0,up=0,color}){
  const K=this.kinds[kind],i=K.n;if(i>=MANY)return;K.n++;const put=(q,n,m)=>m.toArray(q.instanceMatrix.array,n*16),A=this.a.makeRotationFromEuler(this.e.set(0,yaw,lean,'YXZ')).setPosition(x,y,z),B=this.b,o=this.o,[f,b]=K.m.axles;
  if(up){o.position.set(0,b*Math.sin(up),b*(1-Math.cos(up)));o.rotation.set(up,0,0);o.updateMatrix();A.multiply(o.matrix)}
  put(K.paint,i,A);K.paint.setColorAt(i,color);put(K.trim,i,A);put(K.lamp,i,A);o.position.set(0,K.m.r,b);o.rotation.set(spin,0,0);o.updateMatrix();put(K.wheel,i*2,B.multiplyMatrices(A,o.matrix));
  o.position.set(0,0,K.m.head);o.rotation.set(0,turn,0);o.updateMatrix();A.multiply(o.matrix);put(K.front,i,A);put(K.fender,i,A);K.fender.setColorAt(i,color);o.position.set(0,K.m.r,f-K.m.head);o.rotation.set(spin,0,0);o.updateMatrix();put(K.wheel,i*2+1,B.multiplyMatrices(A,o.matrix))
 }
 end(){for(const k in this.kinds){const K=this.kinds[k];for(const n of['paint','fender','trim','front','lamp','wheel']){const q=K[n];q.count=n==='wheel'?K.n*2:K.n;q.visible=q.count>0;q.instanceMatrix.needsUpdate=true}K.paint.instanceColor.needsUpdate=K.fender.instanceColor.needsUpdate=true}}
}
// The motorbikes that belong to a block, once it is there in detail. They stand slantwise between the parked cars.
const SIDES=['e','s','w','n'];
export function park(E,ch,taken){
 if(ch.motos)return ch.motos;const l=ch.l;if(!ch.detail||l.estate||l.valley||l.station||l.ramp)return ch.motos=[];
 const at=(a,s)=>a===0?[22.45,s]:a===1?[s,22.45]:a===2?[-22.45,s]:[s,-22.45],free=(a,s)=>{if(l.sides?.[SIDES[a]])return false;const[x,z]=at(a,s);return!ch.cars.some(c=>Math.hypot(c.x-l.x-x,c.z-l.z-z)<4.4)&&E.groundAt(l.x+x,l.z+z,0)<.1&&!E.blocked(l.x+x,.02,l.z+z,.5)};
 return ch.motos=stands(E.rand(E.seed()+l.ix*7919+l.iz*104729+31),free).map((q,i)=>{const[x,z]=at(q.side,q.s),id=ch.key+':m'+i;return{id,kind:q.kind,color:new THREE.Color(q.color),x:l.x+x,z:l.z+z,yaw:[Math.PI/2,0,-Math.PI/2,Math.PI][q.side]+Math.PI+.5,gone:taken.has(id)}})
}
