// The invasion: five places to take, who defends them, reserves that fall from the sky, squads that fight somewhere else, and how it ends.
// Pure and tested in tests/: PLACES, guards(), assault(), standing(). War connects them to the running game through E. What was found out beforehand is in campaign.js.
import * as THREE from './three.module.min.js';
import {TEAMS} from './teams.js';
import {onGrounds} from './estate.js';
import {VEHICLES} from './models.js';

// n: how many defend it; late: how many more for every other place that is still theirs.
export const PLACES=[
 {id:'plaza',ix:0,iz:0,n:7,name:'Sunbreak Plaza',taken:'The plaza is ours. The statue is keeping its three arms.'},
 {id:'prison',ix:-5,iz:0,n:9,name:'The Guest House',taken:'The cells are open. Everybody out!'},
 {id:'motor',ix:1,iz:-5,n:9,name:'Motor Pool',taken:'The motor pool is ours. Do pet the tanks.'},
 {id:'command',ix:0,iz:-5,n:12,name:'Command',taken:'Their command building is ours. The general has asked for a receipt.'},
 {id:'hall',ix:0,iz:1,n:10,late:2,name:'City Hall',taken:'City Hall is ours.'}
];
const TANKED=['hall','command','plaza'];         // where their tanks stand, as many as still run
export const placeOf=id=>PLACES.find(p=>p.id===id)||null;
// How many defend a place now.
export const guards=(p,taken,war)=>war.garrison(p.n+(p.late||0)*PLACES.filter(q=>q!==p&&!taken.includes(q.id)).length);
export const armour=(id,war)=>TANKED.slice(0,war.tanks()).includes(id)?1:0;
// A squad on its own against a place: how likely it is to win. team: [{leader, team}].
export function chance(team,foes,tanks){
 const s=team.reduce((a,q)=>a+(q.leader?1.7:1)+(TEAMS[q.team]?.doctor?.25:0),0),t=tanks*(team.some(q=>TEAMS[q.team]?.rocket)?1.2:4);return team.length<2?0:s/(s+foes*.62+t)
}
// The end of such a fight: {won, back, jailed, dead, left}; left is how many defenders are still there.
export function assault(team,foes,tanks,r=Math.random){
 const p=chance(team,foes,tanks),won=r()<p,out={won,back:[],jailed:[],dead:[],left:won?0:Math.max(1,Math.round(foes*(1-p*.8)))};
 for(const q of team){const v=r();if(won)(v<.42*(1-p)&&!q.leader?out.dead:out.back).push(q);else(v<.3&&!q.leader?out.dead:v<.5?out.back:out.jailed).push(q)}return out
}
// Whether there is still an army. All numbers of soldiers: in the field (also wounded or led away), fighting elsewhere, in reserve, and leaders who could still be beamed in.
export const standing=({field,away,reserve,ready})=>field+away+reserve+ready>0;

const HOLD=6,NEAR=60,LOSE=115,BLOCK=25,FIGHT=38,DROP=13,ALERT=30; // seconds a place must be held; metres: to meet its garrison, to lose sight of it, half a block; seconds of a fight elsewhere and between reinforcements; metres; metres from which a defender notices the player
const $=id=>document.getElementById(id),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)],angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const LOYAL=['Go home! This is our copy of your home!','We queue for THEM!','You are not even doing the walk right!','Long live the council! It is a good council!','I have a permit for this pavement!','We liked you better in the brochures!'],THROWN=['a loaf of bread','a flowerpot','a left shoe','a very small umbrella','form nine'];

export class War{
 constructor(E){this.E=E;this.posts={};this.away=[];this.drop=6;this.loyal=9;this.raidT=70;this.slow=0;this.hold={};this.flags=new Map();this.panel=0;this.over=0;this.end=null;this.shells=0;const f=$('frontList');f.onclick=e=>{const b=e.target.closest('button');if(b)this.send(b.dataset.id)}}
 get c(){return this.E.war}
 get on(){return this.c.phase==='war'}
 get won(){return this.c.phase==='won'}
 at(p){return{x:p.ix*this.E.CELL,z:p.iz*this.E.CELL}}
 mine(id){return this.won||this.c.taken.includes(id)}
 // Whether the guards of this block are gone for good.
 holds(ch){if(!this.on&&!this.won)return false;const p=PLACES.find(p=>ch.l.ix===p.ix&&ch.l.iz===p.iz);return p?this.mine(p.id):this.won&&!!ch.l.camp}
 // ---------- The signal ----------
 can(){const S=this.E.squad;return this.c.phase!=='quiet'?null:!S.members.length?'Beam in your soldiers first':this.E.capture.away?'Wait for the soldiers at the prison':''}
 begin(){
  const E=this.E,c=this.c,no=this.can();if(no!==''){if(no)E.notify(no);return false}const rigged=c.ready('core');c.phase='war';c.taken=[];c.reserve=c.troops();this.posts={};this.hold={};this.away=[];this.drop=4;this.raidT=80;this.end=null;E.saveWar();E.sound('alarm');E.life.scare(E.player.x,E.player.z,60);
  if(rigged){E.shield.fall();E.caption({name:'Sergeant Okafor',what:'Radio',line:'There goes their sky! All squads: go, go, go!'},6)}else E.caption({name:'Sergeant Okafor',what:'Radio',line:'The shield is still up. The beam only reaches this basement, so we walk. Go!'},6);E.notify('The invasion has begun');return true
 }
 // The light sets the player and the squads down a street away from a place.
 land(id){
  const E=this.E,p=placeOf(id);if(!this.on||!p||this.c.shield)return false;const q=this.at(p),h=E.CELL/2,others=PLACES.filter(o=>o!==p&&!this.mine(o.id)).map(o=>this.at(o)),far=c=>Math.min(200,...others.map(o=>Math.hypot(o.x-c[0],o.z-c[1])));
  // The crossing at one of its corners, as far as possible from everybody else.
  const best=[[1,1],[-1,1],[1,-1],[-1,-1]].map(([a,b])=>[q.x+a*h,q.z+b*h,Math.atan2(a,b)]).filter(c=>!onGrounds(c[0],c[1],E.CELL,6)).sort((a,b)=>far(b)-far(a))[0];
  E.leave();E.goTo(best[0],best[1],best[2]);const S=E.squad;S.recall();S.trail=[{x:best[0],y:E.player.y,z:best[1]}];S.first=0;let i=0;
  for(const m of S.up){let x=best[0],z=best[1];for(let k=0;k<30;k++){const a=(i*2.4+k)*1.0,r=1.6+(i%5)*.8+k*.15;x=best[0]+Math.cos(a)*r;z=best[1]+Math.sin(a)*r;if(!E.blocked(x,.2,z,.35)&&!E.life.hit(x,z,.5,.1))break}i++;Object.assign(m,{x,z,y:E.floorAt(x,z,2,.1),vy:0,target:null,tend:null,path:null,crumb:-1,aboard:false,lost:0,stun:0});E.basement.column(x,m.y,z,()=>{},14)}
  E.sound('beam');E.notify('You are near '+p.name+'. Take it!');return true
 }
 // ---------- Defenders ----------
 garrison(p){return this.posts[p.id]||=({L:[],left:guards(p,this.c.taken,this.c),tank:armour(p.id,this.c),helped:this.c.ready('codes')})}
 // How many are still standing there.
 left(p){const g=this.garrison(p);return g.up?g.L.filter(w=>!w.dead&&w.state!=='down').length:g.left}
 post(p){
  const E=this.E,g=this.garrison(p),q=this.at(p),ch=E.chunks.get(p.ix+','+p.iz);if(!ch?.detail)return;g.up=true;const pl=E.player;
  for(let n=0;n<g.left;n++){
   for(let k=0;k<50;k++){const edge=k<30&&n%3>0,a=rnd(-1,1)*19,b=edge?pick([-1,1])*rnd(18.4,20):rnd(-1,1)*19,[u,v]=Math.random()<.5?[a,b]:[b,a],x=q.x+u,z=q.z+v,y=E.floorAt(x,z,.6,.16);
    if(y>1.2||y<0||E.blocked(x,y+.05,z,.35)||Math.hypot(x-pl.x,z-pl.z)<16||ch.buildings.some(h=>Math.abs(x-h.x)<h.w/2+.5&&Math.abs(z-h.z)<h.d/2+.5)||k<20&&E.life.inView({x,y,z}))continue;
    const w=E.life.uniform(E.life.person({role:'Warden',staff:true}));Object.assign(w,{x,z,y,ch,state:'hunt',fear:0,speed:rnd(5.8,6.8),post:{x,y,z},yaw:Math.atan2(u,v),place:p.id,dist:Math.hypot(x-pl.x,z-pl.z)});g.L.push(w);break}
  }
  // Guards who were there anyway belong to it as well.
  for(const w of E.life.people)if(w.guard&&w.ch===ch&&w.state!=='down'&&!g.L.includes(w)&&g.L.length<g.left+3){if(w.spot){w.spot.used=null;w.spot=null}Object.assign(w,{guard:false,general:false,room:null,state:'hunt',act:'idle',path:null,speed:rnd(5.8,6.8),post:{x:w.x,y:w.y,z:w.z},place:p.id});g.L.push(w)}
  if(!g.L.length){g.up=false;return}
  if(g.tank&&!g.car){const D=E.CELL/2,s=p.iz<0?1:-1,x=q.x+8,z=q.z+s*(D-4.2);const c=E.physics.idle('tank',0x5d6a46,{x,y:0,z,yaw:Math.PI/2},null);Object.assign(c,{enemy:true,armor:2,gun:3,crew:[],turn:null});E.life.cars.push(c);g.car=c}
 }
 // Too far away: they are only a number again.
 forget(p){const E=this.E,g=this.posts[p.id];g.left=Math.max(1,this.left(p));for(const w of g.L)if(!w.dead&&w.state!=='down')E.life.remove(w);if(g.car){const i=E.life.cars.indexOf(g.car);if(i>=0)E.life.cars.splice(i,1);else g.tank=0;g.car=null}g.L=[];g.up=false}
 watch(p){
  const E=this.E,g=this.posts[p.id],q=this.at(p),pl=E.player;for(const w of g.L){if(w.dead||w.state==='down')continue;const far=dist(w,q)>62;w.lostT=far?(w.lostT||0)+.4:0;if(w.lostT>14&&!w.foe&&!E.life.inView(w)){E.life.remove(w);w.dead=true;continue}
   const see=w.foe||w.shots>0&&w.alert||w.dist<ALERT&&!E.rides.hidden(w.x,w.y+1.4,w.z)&&Math.abs(w.y-pl.y)<6&&E.clear(w.x,w.y+1.4,w.z,pl.x,pl.y+1.2,pl.z);if(see){if(!w.alert)for(const o of g.L)if(dist(o,w)<16)o.alert=true;w.alert=true;w.calm=0}else if(w.alert&&(w.calm=(w.calm||0)+.4)>9){w.alert=false;w.shots=0}}
  // Half of them gone: help arrives, unless somebody sends it to the wrong place.
  if(!g.helped&&this.left(p)<=g.left/2){g.helped=true;for(let i=0;i<4;i++){const w=E.life.spawnWarden();if(w){Object.assign(w,{alert:true,post:{...q,y:.16},place:p.id});g.L.push(w)}}E.notify('They send reinforcements to '+p.name)}
 }
 placeAt(x,z){if(!this.on)return null;const p=PLACES.find(p=>{const q=this.at(p);return Math.abs(x-q.x)<30&&Math.abs(z-q.z)<30});return p&&!this.mine(p.id)?p.id:null}
 // A squad that was sent to a place looks for whoever is left there. c: one of the squad.
 hunt(o,c){
  const E=this.E,g=o.place&&!this.mine(o.place)&&this.posts[o.place];if(!g?.up)return false;const L=g.L.filter(w=>!w.dead&&w.state!=='down');if(TEAMS[c.team].rocket&&g.car&&E.life.cars.includes(g.car))L.push(g.car);
  const w=L.sort((a,b)=>dist(a,c)-dist(b,c))[0];if(!w)return false;Object.assign(o,{kind:'attack',who:w,x:w.x,y:w.y||0,z:w.z,quiet:0});return true
 }
 tank(c,dt){
  const E=this.E,pl=E.player,T=[...E.squad.up,E.getVehicle()||pl].filter(t=>Math.abs((t.y||0)-c.y)<9&&dist(t,c)<52&&!onGrounds(t.x,t.z,E.CELL)).sort((a,b)=>dist(a,c)-dist(b,c));if((c.look=(c.look||0)-dt)<=0){c.look=.5;c.aimAt=T.find(t=>dist(t,c)>5&&E.clear(c.x,2,c.z,t.x,(t.y||0)+1.1,t.z))||null}const t=c.aimAt;if(!t){c.gun=Math.max(c.gun,1.6);return}
  // It turns as a whole: nobody has told them that the top does.
  const want=Math.atan2(-(t.x-c.x),-(t.z-c.z)),d=angle(want-c.yaw);c.yaw+=Math.sign(d)*Math.min(Math.abs(d),dt*.62);if(Math.abs(d)>.05){c.gun=Math.max(c.gun,.9);return}
  if((c.gun-=dt)>0)return;c.gun=rnd(4.6,6.4);const[h,z]=VEHICLES.tank.gun,s=Math.sin(c.yaw),k=Math.cos(c.yaw),a=[c.x+s*z,h,c.z+k*z],miss=()=>rnd(-1.7,1.7);E.puff(a[0],a[1],a[2],1.4,7);E.weapons.rocketFrom(a,[t.x+miss(),(t.y||0)+.25,t.z+miss()],E.nearness(c.x,c.z),true)
 }
 // ---------- Taking a place ----------
 take(p,by){
  const E=this.E,c=this.c;if(c.taken.includes(p.id))return;c.taken.push(p.id);const g=this.posts[p.id];if(g){for(const w of g.L)if(!w.dead&&w.state!=='down')E.life.dismiss(w);if(g.car&&E.life.cars.includes(g.car))g.car.empty={carColor:0x5d6a46},g.car.enemy=false}
  E.sound('good');E.notify(p.name+' is yours · '+c.taken.length+' of '+PLACES.length);E.caption({name:by||E.squad.up[0]?.name||'Radio',what:'Radio',line:p.taken},5.5);
  if(p.id==='command'&&c.shield){c.mark('core');E.shield.fall();E.notify('The shield is down. Reserves can land anywhere now')}
  if(p.id==='motor'){for(const k of['cells0','cells1','cells2'])if(c.mark(k))c.reserve+=2}
  if(p.id==='prison'){const A=E.capture.army,held=A.held.slice();if(E.capture.inmates.length)E.capture.release(E.capture.ch.cells.map(k=>k.i),true);else for(const h of held){A.release(h.name);if(!h.leader)c.reserve++}E.capture.save();if(held.length)E.notify(held.length+(held.length===1?' soldier is':' soldiers are')+' free')}
  E.saveWar();if(c.taken.length===PLACES.length)this.victory()
 }
 // The chosen soldiers go to a place that is far away, and fight there without the player.
 team(){return this.E.squad.picked.filter(p=>!p.wound)}
 send(id){
  const E=this.E,p=placeOf(id),S=E.squad,L=this.team();if(!this.on||!p||this.mine(id))return;if(!L.length){E.notify('Nobody can go there');return}
  const q=this.at(p);if(dist(E.player,q)<NEAR+15){S.send({who:null,x:q.x,y:.16,z:q.z+(p.id==='hall'||p.id==='plaza'?16:12)});return}
  if(this.c.shield){E.notify('The shield is in the way of the beam. They can only follow you');return}if(L.length<2){E.notify('One soldier alone cannot take a place');return}if(this.away.some(a=>a.id===id)){E.notify('Somebody is fighting there already');return}
  this.away.push({id,left:FIGHT,team:L.map(m=>({name:m.name,leader:!!m.leader,team:m.team}))});S.say('move');for(const m of L)E.basement.column(m.x,m.y,m.z,()=>S.drop(m),14);E.notify(L.length+' soldiers land at '+p.name)
 }
 fights(dt){
  const E=this.E;for(const a of this.away.slice()){if((a.left-=dt)>0)continue;this.away.splice(this.away.indexOf(a),1);const p=placeOf(a.id),g=this.garrison(p),r=this.mine(a.id)?{won:true,back:a.team,jailed:[],dead:[],left:0}:assault(a.team,this.left(p),g.tank);
   for(const q of r.jailed)E.capture.army.jail(q);E.capture.army.dead.push(...r.dead.map(q=>q.name));E.capture.save();const lost=(r.dead.length?', '+r.dead.length+' dead':'')+(r.jailed.length?', '+r.jailed.length+' captured':'');
   if(r.won)this.take(p,a.team[0].name);else{if(!g.up)g.left=r.left;E.sound('bad')}E.notify(r.won?p.name+' taken'+lost:'The attack on '+p.name+' failed'+lost);
   // Whoever is left comes to where the player is.
   this.coming=[...(this.coming||[]),...r.back]}
 }
 // Somebody is set down beside the player.
 beam(q){
  const E=this.E,pl=E.player,S=E.squad;if(S.room()<0)return false;for(let k=0;k<24;k++){const a=rnd(0,Math.PI*2),r=rnd(3,8),x=pl.x+Math.cos(a)*r,z=pl.z+Math.sin(a)*r,y=E.floorAt(x,z,pl.y,pl.y);if(Math.abs(y-pl.y)>1||E.blocked(x,y+.05,z,.35)||E.life.hit(x,z,.5,y)||E.roofed(x,z)||S.up.some(m=>Math.hypot(m.x-x,m.z-z)<1))continue;this.falling=(this.falling||0)+1;E.basement.column(x,y,z,()=>{this.falling--;if(this.on||this.won){S.make(S.room(),x,y,z,0,q);S.render()}},16);return true}return false
 }
 reserves(dt){
  const E=this.E,c=this.c,pl=E.player,open=!E.insideBuilding()&&!E.basement.inside()&&!onGrounds(pl.x,pl.z,E.CELL)&&pl.y<3&&pl.y>-.6;if((this.drop-=dt)>0||c.shield||!open||this.falling>0)return;this.drop=1;
  if(this.coming?.length){if(this.beam(this.coming[0]))this.coming.shift();return}
  const q=E.squad.missing().find(q=>q.leader||c.reserve>0);if(!q){this.drop=3;return}if(this.beam({...q,name:q.name})){if(!q.leader)c.reserve--;this.drop=DROP;E.saveWar()}
 }
 // After the victory: whoever still has to come does, and nothing else.
 settle(dt){if(!this.coming?.length)return;const E=this.E,pl=E.player;if((this.drop-=dt)>0||this.falling>0||E.insideBuilding()||onGrounds(pl.x,pl.z,E.CELL)||pl.y>3||pl.y<-.6)return;this.drop=1.5;if(this.beam(this.coming[0]))this.coming.shift()}
 // Soldiers who are neither here nor lost, so that nobody takes their place.
 get absent(){return[...this.away.flatMap(a=>a.team),...(this.coming||[])]}
 // Residents are on the side of the council, with whatever they have at hand.
 heckle(){
  const E=this.E,pl=E.player;if(E.getVehicle()||E.rides.on)return;const p=E.life.people.find(p=>!p.warden&&!p.soldier&&!p.mayor&&!p.kid&&p.state!=='down'&&p.state!=='lost'&&p.act!=='sleep'&&p.dist>3&&p.dist<14&&Math.abs(p.y-pl.y)<2&&E.clear(p.x,p.y+1.4,p.z,pl.x,pl.y+1.3,pl.z));if(!p)return;p.talk=2;p.yaw=Math.atan2(pl.x-p.x,pl.z-p.z);E.caption({name:p.name,what:'Loyal',line:pick(LOYAL)},4);
  if(Math.random()<.6){E.puff(pl.x,pl.y+1.4,pl.z,.3,2);E.sound('punch',.4);E.pursuit.hurt(3,'loyal');E.notify('Somebody threw '+pick(THROWN)+' at you')}
 }
 // ---------- The end ----------
 clear(){const E=this.E;for(const k in this.posts){const g=this.posts[k];for(const w of g.L)if(!w.dead&&w.state!=='down')E.life.dismiss(w);if(g.car&&E.life.cars.includes(g.car)){g.car.enemy=false;g.car.empty={carColor:0x5d6a46}}}for(const w of E.life.people)if(w.warden&&w.state==='hunt')E.life.dismiss(w);this.posts={};this.hold={};this.away=[];this.coming=[]}
 lose(){
  const E=this.E,c=this.c,n=c.taken.length,A=E.capture.army;this.clear();c.fail();E.saveWar();E.squad.retreat();E.wakeUp('The invasion has failed.','Nobody of yours is left standing. You held '+n+' of '+PLACES.length+' places. '+(A.held.length?A.held.length+' of your people are in the Guest House, waiting for you. ':'')+'The aliens sweep up, apologise to the statue, and switch their sky back on.')
 }
 victory(){const E=this.E,c=this.c;c.phase='won';this.clear();c.rule=null;E.reign.start();E.saveWar();E.pursuit.health.fill();this.over=5}
 // ---------- Flags ----------
 flag(p,ch){
  const E=this.E,q=this.at(p),g=new THREE.Group(),m=(geo,x,y,z,a,b,c,color,glow=0)=>{const o=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.7,side:THREE.DoubleSide,emissive:color,emissiveIntensity:glow}));o.position.set(x,y,z);o.scale.set(a,b,c);g.add(o);return o};let x=q.x+6,z=q.z+19.2;
  for(let k=0;k<40;k++){const u=6+(k%8)*1.6-(k>7?12:0),v=19.2-Math.floor(k/16)*7;if(!E.blocked(q.x+u,.25,q.z+v,.5)&&!E.roofed(q.x+u,q.z+v)){x=q.x+u;z=q.z+v;break}}
  m(E.geo.cyl,0,5,0,.14,10,.14,0xdfe3e5);m(E.geo.ball,0,10.05,0,.28,.28,.28,0xffd27a,.3);const c=new THREE.Group();c.add(...[[E.geo.box,1.55,0,0,3,1.9,.03,0x2f6db5],[E.geo.ball,1.55,0,0,.95,.95,.07,0xffd66b]].map(([a,X,Y,Z,A,B,C,col])=>{const o=m(a,X,Y,Z,A,B,C,col,.18);g.remove(o);return o}));g.add(c);g.position.set(x,E.floorAt(x,z,.6,.16),z);g.userData={cloth:c,up:this.fresh===p.id?0:1,ch};E.scene.add(g);return g
 }
 banners(dt){
  const E=this.E;for(const p of PLACES){const ch=E.chunks.get(p.ix+','+p.iz),have=this.flags.get(p.id),want=(this.on||this.won)&&this.mine(p.id)&&ch?.detail;if(have&&(!want||have.userData.ch!==ch)){E.scene.remove(have);have.traverse(o=>o.material?.dispose());this.flags.delete(p.id)}else if(!have&&want){this.fresh=this.on||this.over>0?p.id:null;this.flags.set(p.id,this.flag(p,ch))}}
  for(const g of this.flags.values()){const u=g.userData;u.up=Math.min(1,u.up+dt/3.5);u.cloth.position.y=2+7*u.up;u.t=(u.t||0)+dt;u.cloth.rotation.y=.35+Math.sin(u.t*1.7)*.16;u.cloth.rotation.z=Math.sin(u.t*2.6)*.03}
 }
 // Where the player should go next: the nearest place that is not taken.
 point(){if(!this.on)return null;const pl=this.E.player,p=PLACES.filter(p=>!this.mine(p.id)).sort((a,b)=>dist(this.at(a),pl)-dist(this.at(b),pl))[0];return p?{...this.at(p),y:6,name:p.name}:null}
 // Defenders for the map, if their plans are known.
 seen(){return this.on&&this.c.ready('plans')}
 render(){
  const E=this.E,el=$('front');el.classList.toggle('hidden',!this.on||E.basement.inside());if(!this.on)return;const S=E.squad,pick=S.sel<0?'all':TEAMS[S.sel].short,key=JSON.stringify([this.c.taken,this.c.reserve,pick,this.c.shield,this.away.map(a=>a.id),PLACES.map(p=>[this.left(p),Math.ceil(this.hold[p.id]||0)])]);if(key===this.was)return;this.was=key;
  $('frontReserve').textContent=this.c.reserve+' in reserve'+(this.c.shield?' · shield up':'');$('frontList').replaceChildren(...PLACES.map(p=>{const li=document.createElement('li'),b=document.createElement('b'),s=document.createElement('span'),mine=this.mine(p.id),g=this.posts[p.id],n=this.left(p),busy=this.away.some(a=>a.id===p.id),h=this.hold[p.id]||0;li.className=mine?'mine':'';b.textContent=p.name;s.textContent=mine?'Yours':h>0?'Hold it · '+Math.ceil(HOLD-h):busy?'Fighting':n+(n===1?' defender':' defenders')+((g?g.tank&&(!g.car||E.life.cars.includes(g.car)):armour(p.id,this.c))?' · tank':'');li.append(b,s);if(!mine&&!busy){const a=document.createElement('button');a.dataset.id=p.id;a.textContent='Send '+pick;a.setAttribute('aria-label','Send '+pick+' to '+p.name);li.append(a)}return li}))
 }
 reset(){this.clear();this.end=null;this.over=0}
 // ---------- Frame ----------
 update(dt){
  const E=this.E;this.banners(dt);if(this.over>0&&(this.over-=dt)<=0)E.triumph();if((this.panel-=dt)<=0){this.panel=.3;this.render()}if(!this.on)return;
  const pl=E.player,S=E.squad;this.fights(dt);if(!this.on)return;this.reserves(dt);
  for(const k in this.posts){const c=this.posts[k].car;if(c&&c.enemy&&!c.wreck&&E.life.cars.includes(c))this.tank(c,dt)}
  for(const p of PLACES){if(this.mine(p.id))continue;const g=this.garrison(p),q=this.at(p),d=dist(q,pl);if(!g.up&&d<NEAR)this.post(p);else if(g.up&&d>LOSE)this.forget(p);
   if(g.up&&!this.left(p)&&(!g.car||!E.life.cars.includes(g.car))){const here=[...S.up,pl].some(m=>Math.abs(m.x-q.x)<BLOCK&&Math.abs(m.z-q.z)<BLOCK);this.hold[p.id]=here?(this.hold[p.id]||0)+dt:0;if(this.hold[p.id]>=HOLD){this.take(p);if(!this.on)return}}else this.hold[p.id]=0}
  if((this.slow-=dt)>0)return;this.slow=.4;for(const p of PLACES)if(this.posts[p.id]?.up&&!this.mine(p.id))this.watch(p);
  const safe=onGrounds(pl.x,pl.z,E.CELL)||E.basement.inside();if(!safe&&(this.loyal-=.4)<=0){this.loyal=rnd(8,15);this.heckle()}
  // Now and then a few of them come looking.
  if(!safe&&(this.raidT-=.4)<=0){this.raidT=rnd(55,85);if(E.life.people.filter(w=>w.warden&&w.state==='hunt').length<8)for(let i=0;i<(this.c.ready('codes')?1:2);i++){const w=E.life.spawnWarden();if(w)w.post=null}}
  const M=S.members.length+E.capture.captives.length+S.due+(this.coming?.length||0)+(this.falling||0),A=standing({field:M,away:this.away.length+(E.capture.away?1:0),reserve:this.c.reserve,ready:S.missing().filter(q=>q.leader).length});if(M!==this.count){this.count=M;E.saveWar()}this.end=A?null:(this.end??3)-.4;if(this.end!==null&&this.end<=0&&!E.busy())this.lose()
 }
}
