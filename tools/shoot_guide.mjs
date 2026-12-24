// Takes the pictures of the game wiki inside the game: node tools/shoot_guide.mjs [name…]   (all of them without names)
// Every `pic` in dist/wiki.js needs a scene here with the same name. Needs Playwright with Chromium, like the smoke test.
import {spawn} from 'node:child_process';import {createRequire} from 'node:module';import {mkdirSync,writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
const {chromium}=createRequire(import.meta.url)('playwright'),ROOT=fileURLToPath(new URL('..',import.meta.url)),OUT=(process.env.OUT||ROOT+'dist/assets/guide')+'/';mkdirSync(OUT,{recursive:true});
// Everything below runs in the page. H: helpers. pose(at,look,fov); go(x,z); people.
const setup=()=>{
 const st=document.createElement('style');st.textContent='#game>*:not(#world){display:none!important}';document.head.append(st);
 const T=dev.title,L=dev.life,H=window.H={
  wait:n=>new Promise(r=>setTimeout(r,n)),reset(){dev.squad.reset();for(const p of[...L.people])if(p.shot)L.remove(p);for(const m of H.models)m.removeFromParent();H.models=[];H.hold=[];H.tick=null;H.then=null;H.off?.();H.off=null;T.pose=null;dev.wet(false);dev.time(10.5);dev.giant.vanish();dev.giant.rest=1e9},
  // Nobody walks in front of the camera.
  room(){const a=T.pose?.at;if(a)for(const p of[...L.people])if(!p.shot&&!p.star&&!p.soldier&&!p.mayor&&!p.general&&Math.hypot(p.x-a[0],p.z-a[2])<3.6&&Math.abs((p.y||0)+1.6-a[1])<3)L.remove(p)},models:[],hold:[],
  pose(at,look,fov=50){T.pose={at,look,fov}},
  go(x,z,y=.16){dev.go(x,z,0,y);dev.settle()},
  use(use,skip=0){let best=null;for(let r=0;r<16&&!best;r++)for(let i=-r;i<=r&&!best;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;const l=dev.layout(i,j);if(l.estate||l.valley)continue;const b=l.bs?.find(b=>b.use===use);if(b&&skip--<=0){best={b,l};break}}return best},
  // Inside the ground floor: from the front corner (k -1 left, 1 right) across the room.
  inside(use,{k=1,h=2.2,skip=0,fov=74,to=[-.3,-.28],at=null,ly=1.05,floor=0}={}){const{b}=H.use(use,skip);H.go(b.x,b.z+b.d/2-1.4);const B=dev.chunks.get(Math.round(b.x/54)+','+Math.round(b.z/54)).buildings.find(q=>q.i===b.i),y=B.floors[floor];if(floor)H.go(b.x,b.z,y+.05);const a=at||[k*.42,.41];H.pose([b.x+a[0]*b.w,y+h,b.z+a[1]*b.d],[b.x+k*to[0]*b.w*(at?k:1),y+ly,b.z+to[1]*b.d],fov);return b},
  outside(use,{skip=0,d=16,h=4,side=.5,fov=52,ly=4}={}){const{b}=H.use(use,skip);H.go(b.x,b.z+b.d/2+3);H.pose([b.x+side*b.w,h,b.z+b.d/2+d],[b.x,ly,b.z+b.d/2],fov);return b},
  person(o,x,z,yaw,more={}){const p=L.person({role:null,...o});if(o.six)L.six(p);p.shot=true;const ch=dev.chunks.get(Math.round(x/54)+','+Math.round(z/54));Object.assign(p,{x,z,y:more.y??.16,yaw,state:'act',act:'stand',until:1e9,ch,room:null,path:null,spot:null},more);H.hold.push([p,{x,z,yaw}]);return p},
  // One of the scenes in the street (scenes.js), with everybody in place; seen from the road, d metres off.
  scene(kind,{d=5,t=1,h=1.6,fov=46,r=0}={}){const S=dev.E.scenes;const open=o=>[t+r,t+r*.5,t].every((u,i)=>{const[x,z]=o.at(u,-d*(1-i*.4));return![...dev.chunks.values()].some(c=>c.parts.some(p=>p.alive&&(p.carType||p.name==='Street lamp')&&Math.hypot(p.x-x,p.z-z)<3))});for(let i=0;i<400&&!(S.begin(kind)&&open(S.on));i++)L.update(.1,L.hour,false);const o=S.on;o.step='wait';for(const p of o.cast){const q=p.place;p.shot=true;H.hold.push([p,{x:q.x,z:q.z,yaw:q.yaw,act:q.act,state:'act',path:null,until:1e9}])}S.update=()=>{};H.off=()=>{delete S.update;S.drop()};const[a,b]=o.at(t+r,-d),[x,z]=o.at(t,0);H.clear(o.at(t,-3)[0],o.at(t,-3)[1],0,30);H.pose([a,h,b],[x,1.05,z],fov)},
  car(type,color,x,z,yaw,y=.02){const m=dev.E.makeCarModel(type,color);m.position.set(x,y,z);m.rotation.y=yaw;H.models.push(m);return m},
  clear(x,z,r=26){L.cars=L.cars.filter(c=>Math.hypot(c.x-x,c.z-z)>r);for(const p of[...L.people])if(!p.shot&&!p.star&&!p.soldier&&Math.hypot(p.x-x,p.z-z)<4)L.remove(p)},
  shoot(){for(const c of dev.chunks.values())for(const p of c.parts)if(p.carType&&Math.hypot(p.x-H.at?.[0],p.z-H.at?.[1])<9)dev.E.claim(p,true)}
 };
 const f=dev.renderer.render.bind(dev.renderer);window.drawing=false;window.drawn=0;dev.renderer.render=(...a)=>{if(window.drawing){f(...a);drawn++}};
 const loop=()=>{for(const[p,o]of H.hold)Object.assign(p,o);H.tick?.();requestAnimationFrame(loop)};loop()
};
// The empty street east of the plaza, where cars are photographed.
const parade=(type,color,d=1)=>`dev.time(15.6);H.go(20,-2);H.at=[29,-6];H.shoot();H.tick=()=>H.clear(29,-6,34);H.car('${type}',${color},29,-6,-.35);H.pose([${29-4.6*d},${1.5+.35*d},${-6-5.4*d}],[29,${.75*Math.sqrt(d)},-6],42)`;
const S={
 // people
 dents:`dev.time(15.6);H.go(20,-2);H.at=[29,-6];H.shoot();const crash=(type,c,x,z,yaw,L)=>{const q=dev.E.physics.idle(type,c,{x,y:0,z,yaw},{carColor:c});q.age=-1e4;q.shot=true;const s=Math.sin(yaw),k=Math.cos(yaw);for(const[u,v,h]of L)dev.E.bodywork.dent(q,x+u*k+v*s,z-u*s+v*k,h);L_.push(q)};const L_=H.wrecks=[];crash('sedan',0x9a2f2a,28.4,-8,2.5,[[-.6,-2.3,24],[.3,-2.3,17],[-.9,.1,15]]);crash('hatch',0x2f5a8a,30.6,-13.5,.75,[[.8,2,20],[0,2,12]]);H.tick=()=>{H.clear(29,-6,34);dev.life.cars.push(...H.wrecks)};for(let i=0;i<160;i++)dev.E.physics.update(.03);H.pose([25.4,1.9,-3.2],[29,.65,-9],46)`,
 look:`dev.time(11.5);const{b}=H.use('clothes');H.go(b.x+1.6,b.z+b.d/2+3.4);const O=dev.E.outside,W=dev.E.wardrobe;dev.E.you.wear({...W.look.now,hair:'side',top:'jacket',topC:3,legsC:6,shoes:'boots',shoesC:2,glasses:'square'});Object.defineProperty(O,'free',{get:()=>true});O.glass=true;O.face=.35;O.update=function(){const p=dev.player;dev.title.pose&&this.pos.set(...dev.title.pose.at);this.look(p.x+.65,p.y+1.2,p.z)};H.tick=()=>H.clear(b.x+1.6,b.z+b.d/2+3.4,9);H.pose([b.x+2.5,1.72,b.z+b.d/2+5.5],[b.x+2.25,1.34,b.z+b.d/2+3.4],44);H.off=()=>{O.glass=false;delete O.free;delete O.update}`,
 business:`dev.time(10.5);const B=dev.E.business;B.t=0;B.update(1);let n=null;for(let r=0;r<9&&!n;r++)for(let i=-r;i<=r&&!n;i++)for(let j=-r;j<=r&&!n;j++){dev.go(i*54,j*54+21);dev.settle();B.t=0;B.update(1);n=(B.near||[]).find(q=>q.b.use==='cafe'||q.b.use==='bakery')}const s=Math.sin(n.yaw),c=Math.cos(n.yaw);H.go(n.x+s*2,n.z+c*2);B.t=0;B.update(1);H.person({},n.x+s*.5-c*1.0,n.z+c*.5+s*1.0,n.yaw+1.2,{act:'stand'});H.pose([n.x+s*2.5+c*1.9,1.45,n.z+c*2.5-s*1.9],[n.x+c*.15,.85,n.z-s*.15],50)`,
 radio:`dev.time(20.6);H.go(20,-2);H.at=[29,-6];H.shoot();H.tick=()=>H.clear(29,-6,34);H.car('sedan',0x7a2f28,29,-6,-.35);H.person({role:'Clerk'},26.6,-5.2,1.75,{act:'chat'});H.person({role:'Clerk'},27.2,-3.4,2.3,{act:'clap'});H.pose([22.2,1.7,-9.6],[28.2,1.0,-5.2],44)`,
 garage:`dev.time(20.8);const b=H.outside('garage',{d:9,h:1.7,side:.34,fov:46,ly:1.1}),z=b.z+b.d/2;for(const c of dev.E.life.cars.slice())if(Math.hypot(c.x-b.x,c.z-z)<22)dev.E.life.cars.splice(dev.E.life.cars.indexOf(c),1);for(const c of dev.E.chunkAt(b.x,b.z).cars)if(Math.hypot(c.x-b.x,c.z-z)<14)dev.E.claim(c,true);const m=H.car('sedan',0x1d2f55,b.x-.6,z+4.4,-2.2,.16),v={type:'sedan',color:0x1d2f55,model:m,tune:{finish:0,rims:1,metal:2,stripes:1,tone:0,glow:1,tint:1,engine:0,tires:0,brakes:0,frame:0}};dev.E.garage.dress(v);H.person({role:'Mechanic'},b.x+2.4,z+3.2,-1.0,{act:'point'})`,
 motorbikes:`dev.time(9.6);H.go(23,8);const B=dev.E.bikes;[['trail',0xe6a417,22.6,3.2],['road',0xa81f1c,22.6,5.4],['scooter',0x9ccfc0,22.6,7.4]].forEach(([k,c,x,z])=>B.lay(x,.035,z,1.15,dev.E.mats.road.color.clone().set(c),false,k));for(const c of dev.E.life.cars.slice())if(Math.hypot(c.x-23,c.z-6)<16)dev.E.life.cars.splice(dev.E.life.cars.indexOf(c),1);H.pose([26.9,1.25,3.6],[22.4,.55,5.6],50)`,
 neighbours:`dev.time(8.2);H.go(4,17);const role=['Baker','Nurse',null,'Mechanic'];role.forEach((role,i)=>H.person({role},1.2+i*1.5,12.9-(i%2)*1.1,-1.35,{act:'stand',state:'walk',path:[[-40,12]],i:0,speed:0,ph:i*1.7}));H.pose([-1.6,1.55,17.2],[3.6,1,12.3],40)`,
 friends:`H.go(4,17);H.person({},2.6,12.4,1.45,{act:'talk'});H.person({},3.75,12.45,-1.6,{act:'cheer'});H.person({},7.4,11.2,-2.6,{act:'idle'});H.pose([3.2,1.5,16.2],[3.7,1.05,12.3],40)`,
 supply:`dev.time(9.5);const b=H.outside('bakery',{d:9,h:2.2,side:.35,fov:50,ly:1.6}),z=b.z+b.d/2;H.person({role:'Delivery driver'},b.x+.6,z+3.4,Math.PI-1.25,{load:true,bag:null});H.car('van',0xe9e4d6,b.x-3.4,z+5.4,-Math.PI/2,.16)`,
 residents:`H.go(4,17);H.person({},2.2,12.6,.5);H.person({},3.7,12.1,-.4,{act:'talk'});H.person({},5.2,12.8,-.8);H.person({kid:true},4.4,13.6,-.2);H.pose([3.6,1.6,17.4],[3.6,1.05,12.6],38)`,
 warden:`H.go(4,17);H.person({role:'Warden'},3.2,13,.25,{warden:true,act:'guard'});H.person({role:'Warden'},4.7,12,-.2,{warden:true,act:'guard'});H.pose([4.4,1.5,17],[3.8,1.15,12.5],38)`,
 bob:`H.inside('office');const c=T_=dev.title.pose;const b=H.use('office').b;H.person({six:true,role:'Clerk'},b.x-.4,b.z+b.d*.2,.5);H.pose([b.x+2.2,1.9,b.z+b.d*.2+4.2],[b.x-.3,1.15,b.z+b.d*.2],46)`,
 mayor:`H.go(4,46);H.tick=()=>{const p=dev.life.people.find(p=>p.mayor);if(p){H.m=p;const y=p.y,a=p.yaw;H.pose([p.x+Math.sin(a+.35)*3,y+1.6,p.z+Math.cos(a+.35)*3],[p.x,y+1.15,p.z],42)}}`,
 crew:`dev.time(15.6);H.go(20,-2);H.at=[29,-6];H.shoot();H.car('truck',0xe2a02c,30.5,-9,Math.PI+.35);H.person({role:'Repair crew'},27.2,-3.4,.5,{act:'point'});H.person({role:'Repair crew'},28.6,-3,-.1,{act:'carry'});H.person({role:'Foreman'},30,-3.2,-.4,{act:'hammer'});H.tick=()=>H.clear(29,-6,34);H.pose([26.4,1.8,2.2],[29,1.3,-5],44)`,
 vorn:`H.go(0,-212);H.tick=()=>{const p=dev.life.people.find(p=>p.general);if(p){if(dev.player.z>-230)Object.assign(dev.player,{x:2,z:-272,y:.2});const a=p.yaw;H.pose([p.x+Math.sin(a+.3)*2.1,p.y+1.75,p.z+Math.cos(a+.3)*2.1],[p.x,p.y+1.6,p.z],56)}}`,
 okafor:`H.go(4,17);const p=dev.squad.make(0,3.6,.16,12.8,0,{team:0,leader:true});H.hold.push([p,{x:3.6,z:12.8,yaw:.2,state:'beam',act:'rifle'}]);H.pose([4.4,1.6,16.3],[3.6,1.2,12.8],38)`,
 trooper:`H.go(4,17);for(let i=0;i<2;i++){const p=dev.squad.make(i+1,3+i*1.5,.16,12.8-i*.8,0,{team:2,leader:false});H.hold.push([p,{x:3+i*1.5,z:12.8-i*.8,yaw:.2-.4*i,state:'beam',act:'rifle'}])}H.pose([4.2,1.5,17],[3.7,1.1,12.4],38)`,
 squad:`H.go(20,20);H.tick=()=>H.clear(27,8,20);[[0,1],[2,1],[1,0],[3,0],[0,0]].forEach(([t,l],i)=>{const p=dev.squad.make(i,24+i*1.45,.16,8+(i%2)*1.6,0,{team:t,leader:!!l});H.hold.push([p,{x:24+i*1.45,z:8+(i%2)*1.6,yaw:.1-.08*i}])});H.pose([25,1.5,15.5],[27.2,1.3,8],44)`,
 outfits:`H.go(4,17);['Doctor','Civil servant','Warden','Foreman'].forEach((role,i)=>H.person({role},1.4+i*1.45,12.8-(i%2)*.5,.35-i*.2,{warden:false}));H.pose([3.6,1.5,18.2],[3.55,1.05,12.6],38)`,
 // transport
 'v-sedan':parade('sedan','0xa8362c'),'v-hatch':parade('hatch','0x2f7f86'),'v-suv':parade('suv','0x33433c'),'v-pickup':parade('pickup','0xb7b3a4'),'v-van':parade('van','0xd9d5c8',1.1),'v-taxi':parade('taxi','0xf0b429'),'v-police':parade('police','0x16243f'),'v-truck':parade('truck','0x8d9aa0',1.45),bus:parade('bus','0xc8402c',1.75),'v-fire':parade('fire','0xb3231b',1.5),'v-tank':parade('tank','0x6d7756',1.35),carrier:parade('truck','0x3d4a38',1.45),
 bikes:`H.go(20,-2);let q=null;for(const c of dev.chunks.values())for(const p of c.parts)if(p.name==='Bike rack'&&(!q||Math.hypot(p.x,p.z)<Math.hypot(q.x,q.z)))q=p;H.go(q.x,q.z+3);H.pose([q.x+2.6,1.5,q.z+3.6],[q.x,.55,q.z],44)`,
 ship:`H.go(4,16);const F=dev.flight;F.build();F.calling=0;F.at={x:0,y:9,z:0,yaw:.5};H.off=()=>{F.at=null};H.pose([10,5.2,17],[0,8.6,0],52)`,
 // places
 city:`H.go(0,20);H.pose([-46,46,64],[30,4,-60],58)`,strips:`dev.time(15);H.go(80,73);H.pose([80.2,2.3,75],[80.6,1.7,50],52)`,hills:`dev.time(10);H.go(-54,127);H.pose([-54,1.8,126],[-55,2.6,108],62)`,plaza:`H.go(3,20);H.pose([-.5,3.4,24],[0,2.4,-2],56)`,hall:`H.go(0,20);H.pose([1.5,2.4,20],[4,9.5,54],58)`,
 embassy:`dev.time(12.5);H.go(-4,379);H.pose([34,30,322],[-6,26,379],48)`,basement:`H.go(-3.7,375.5,15.05);H.pose([-9.6,17.4,378.4],[-1.5,15.9,370.5],70)`,
 prison:`H.go(-270,24);H.pose([-254,17,34],[-272,1,-6],54)`,base:`H.go(0,-242);H.pose([-30,15,-236],[6,5,-276],56)`,
 valley:`H.go(20,-104);H.pose([12,13,-84],[-60,-7,-132],60)`,
 subway:`H.go(19,133,-10.6);H.hold=[];const y=dev.player.y;H.pose([22,y+1.9,133.5],[2,y+1.1,129.5],66)`,
 // city life
 fires:`dev.time(16.4);const b=H.outside('bakery',{d:15,h:2.4,side:.75,fov:56,ly:4.4}),z=b.z+b.d/2,B=dev.chunks.get(Math.round(b.x/54)+','+Math.round(b.z/54)).buildings.find(q=>q.i===b.i);dev.player.z=z+9;const f=dev.fire.start(B,undefined,'oven');f.delay=1e9;H.person({role:'Firefighter'},b.x-1.6,z+7.6,Math.PI+.1,{act:'hose'});H.person({role:'Firefighter'},b.x+2.6,z+8.4,Math.PI-.15,{act:'hose'});H.tick=()=>{if(dev.fire.list[0])dev.fire.list[0].blaze.heat=.85};H.off=()=>dev.fire.reset()`,
 phone:`dev.time(10);H.go(4,17);H.person({},3.2,10.4,.25,{act:"phone"});H.person({},4.6,10.2,-.2,{act:"phone"});H.pose([4.1,1.5,13.2],[3.95,1.15,10.3],40)`,
 heist:`const b=H.inside('bank'),V=b&&dev.chunks.get(Math.round(b.x/54)+','+Math.round(b.z/54)).buildings.find(q=>q.i===b.i).vault,x=V.b.x+V.u0,z=V.b.z+V.v;V.leaf.open=true;V.leaf.t=V.leaf.w=.999;H.person({formal:true},x-1.3,z+1.6,Math.PI-.5,{y:V.y,act:'look'});H.person({formal:true},x+1.5,z+2,Math.PI+.5,{y:V.y,act:'phone'});H.pose([x+.5,V.y+1.75,z+5.6],[x,V.y+1.2,z-1],58)`,
 scenes:`dev.time(11);H.go(4,17);H.scene('proposal',{t:.5,d:4.6,r:1.6});`,
 paper:`dev.time(10.5);H.go(4,17);let s=null;for(const c of dev.chunks.values())for(const p of c.parts)if(p.name==='News stand'&&(!s||Math.hypot(p.x,p.z)<Math.hypot(s.x,s.z)))s=p;H.go(s.x,s.z+3);dev.paper.log('fire',{t:dev.town.now-1,place:'The Bakery',how:'out'},s.x,s.z);dev.paper.slow=0;dev.paper.update(.1);H.person({},s.x+.5,s.z+1.1,Math.PI-.5,{act:'phone'});H.pose([s.x+2.1,1.5,s.z+3.5],[s.x+.35,.85,s.z],42)`,
 favours:`dev.time(11);H.go(4,17);H.person({},2.9,12.5,1.35,{act:'talk'});H.person({load:true},4.2,12.6,-1.5,{act:'idle',load:true});H.pose([3.9,1.5,16],[3.55,1.05,12.5],40)`,
 weather:`H.go(20,20);dev.time(20.2);dev.wet(true,'storm');H.pose([23,1.8,30],[27,4,-20],58)`,
 pigeons:`H.go(4,17);H.pose([3.4,1,14.2],[.4,.1,9.2],44)`,
 gear:`const b=H.inside('weapons',{h:1.9}),t=b.till;if(t){const w=t.x-b.x>0?-1:1;H.pose([t.x+w*3.4,1.9,t.z+2.6],[t.x-w*.4,1.35,t.z-.3],62)}`,
 throwing:`H.go(4,17);let s=null;for(const c of dev.chunks.values())for(const q of c.small||[])if(q.name==='Bottle')s=q;[[3.05,1.72,15.1,.9,.5],[3.62,1.62,13.2,2.2,.2],[2.5,1.5,12.6,3.6,.8]].forEach(([x,y,z,a,b])=>{const t=dev.toss.build(s);t.g.position.set(x,y,z);t.g.rotation.set(b,.4,a);dev.scene.add(t.g);H.models.push(t.g)});H.person({role:'Warden'},4.3,11.4,2.6,{warden:true,act:'guard'});H.pose([3.4,1.7,16.4],[3.5,1.35,11.4],44)`,
 explosion:`H.go(23,24);H.pose([23,2.6,21],[35,3.4,1],56);H.boom=1`,
 invasion:`H.go(20,20);dev.time(18.4);H.at=[22,9];H.shoot();for(let i=0;i<4;i++){const p=dev.squad.make(i,22.5+i*1.9,.16,9+(i%2)*2.4,0,{team:i?0:1,leader:!i});p.act='aim';H.hold.push([p,{x:22.5+i*1.9,z:9+(i%2)*2.4,yaw:Math.PI-.15,act:'aim'}])}for(let i=0;i<3;i++){const w=H.person({role:'Warden'},23+i*3,-9-i*2,.1,{warden:true,act:'aim'})}H.car('tank',0x6d7756,29.5,-17,Math.PI+.2);H.tick=()=>H.clear(27,0,34);H.pose([21.4,2.3,15.5],[27.5,1.4,-8],54)`,
 management:`H.go(27,60);const G=dev.giant;G.arrive(true);Object.assign(G.b,{x:10,z:-20,yaw:.4});G.walk.plant(G.b,G.ground);G.wait=99;H.pose([27,3,74],[8,52,-20],74)`,
 fold:`H.go(27,27);dev.time(22.5);dev.fold.start();H.then=async()=>{while(dev.fold.state!=='close'||dev.E.pending())await H.wait(100);dev.fold.k=.999;while(!dev.fold.closed)await H.wait(50);Object.assign(dev.player,{yaw:0,pitch:.42});H.off=()=>{dev.fold.drop()}}`,
 mothership:`H.go(20,20);dev.flight.board();H.then=async()=>{const F=dev.flight,{HOME}=await import('./mothership.js');F.hull=100;const at=()=>Object.assign(F,{x:HOME.x+150,y:HOME.y-70,z:HOME.z+560,vx:0,vy:0,vz:0,yaw:.26,pitch:.1});at();for(let i=0;i<30;i++){at();await H.wait(50)}H.tick=at;H.off=()=>F.drop()}`
};
for(const u of['cafe','bakery','restaurant','bookshop','records','grocery','clothes','flowers','barber','laundromat','arcade','clinic','hospital','gym','office','bank','hotel','library','museum','theatre','police','factory','warehouse','school','aquarium'])S['b-'+u]=`H.inside('${u}')`;
// Large rooms: from closer.
for(const u of['bakery','restaurant','bookshop','clothes','bank','theatre','gym','factory'])S['b-'+u]=`H.inside('${u}',{at:[.3,.14],h:1.9,fov:64})`;S['b-hospital']=`H.inside('hospital',{at:[.12,.3],to:[.3,-.3],h:1.9,fov:60})`;
Object.assign(S,{'b-weapons':S.gear,'b-apartments':`H.inside('apartments',{floor:1})`,'b-house':`H.inside('house')`,'b-fire':`H.outside('fire',{d:14})`,'b-garage':`H.inside('garage')`});
// The explosion comes last, because the street stays broken.
const names=(process.argv.slice(2).length?process.argv.slice(2):Object.keys(S)).sort((a,b)=>(a==='explosion')-(b==='explosion')),PORT=8900+Math.floor(Math.random()*90),server=spawn(process.execPath,[ROOT+'server.mjs'],{env:{...process.env,PORT},stdio:'ignore'});
let browser;try{
 for(let i=0;i<50;i++)try{await fetch('http://127.0.0.1:'+PORT);break}catch{await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const page=await browser.newPage({viewport:{width:960,height:540}});page.setDefaultTimeout(90000);page.on('pageerror',e=>console.log('error',e.message));
 await page.goto(`http://127.0.0.1:${PORT}/#dev`);await page.waitForFunction(()=>window.dev&&imposter.loadedBlocks>4);await page.evaluate(setup);await page.evaluate(()=>{dev.life.crowd.fetch();document.querySelector('#freeBtn').click()});await page.waitForFunction(()=>dev.life.crowd.waiting===false);
 for(const n of names){const t=Date.now();try{
  if(!S[n])throw new Error('no such scene');await page.evaluate(c=>{H.reset();(0,eval)('(()=>{var T_;'+c+'})()')},S[n]);await page.waitForTimeout(700);await page.evaluate(()=>H.then?.());
  await page.evaluate(()=>{dev.settle();H.room()});if(await page.evaluate(()=>H.boom)){await page.evaluate(()=>{H.boom=0;const at=dev.camera.position.clone().set(36,3,3);dev.weapons.detonate(at,8,'charge')});await page.waitForTimeout(120)}
  // Reflections and shadows need a few frames; so do people, who ease into their poses.
  const d=await page.evaluate(()=>{window.drawing=true;return drawn});const f0=await page.evaluate(()=>dev.renderer.info.render.frame);await page.waitForFunction(f=>dev.renderer.info.render.frame>f+22,f0);const buf=await page.screenshot();await page.evaluate(()=>window.drawing=false);
  const out=await page.evaluate(async b=>{const m=await createImageBitmap(await(await fetch('data:image/png;base64,'+b)).blob()),c=document.createElement('canvas');c.width=800;c.height=450;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(m,0,0,800,450);return c.toDataURL('image/webp',.8).split(',')[1]},buf.toString('base64'));
  writeFileSync(OUT+n+'.webp',Buffer.from(out,'base64'));console.log(n,((Date.now()-t)/1000).toFixed(1)+'s')
 }catch(e){console.log('FAILED',n,e.message.split('\n')[0]);await page.evaluate(()=>{window.drawing=false})}}
}finally{await browser?.close();server.kill()}
