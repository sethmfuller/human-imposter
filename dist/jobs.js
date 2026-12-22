// Working undercover: a shift behind the counter of a café, and driving the bus. The trick is to be as bad at it as everybody else.
// Pure: pour(), punctual(), WAGES, due(). Jobs runs a shift, through E, the engine helpers from game.js.
import {USES} from './purposes.js';
import {dollars} from './heist.js';
// What a cup or a stop pays, and what it does to suspicion.
export const WAGES={cafe:{good:[140,-6],perfect:[180,9],poor:[30,2]},bus:{good:[260,-7],perfect:[300,9],poor:[90,2]}};
export const CUPS=5,STOPS=4,LINE=.80,CLOSE=.022,ZONE=[.64,.96],LATE=[6,50];
// A cup filled to f (1 is the rim). Exactly on the line is what a human would do.
export const pour=f=>Math.abs(f-LINE)<=CLOSE?'perfect':f>=ZONE[0]&&f<=ZONE[1]?'good':'poor';
// A bus that opens its doors t seconds after it was due. Nobody here is ever on time.
export const punctual=t=>t<LATE[0]?'perfect':t<=LATE[1]?'good':'poor';
// Seconds to the next stop, in streets.
export const due=(a,b)=>Math.round(10+(Math.abs(a.x-b.x)+Math.abs(a.z-b.z))/8);
const ORDERS=['One hot bean water. I will hold it, and not drink it.','The large one, please. I want to be seen with it.','Bean water with the white cloud on top. Is the cloud extra?','The same as yesterday. I was never here yesterday.','Something for my outer child. No beans. It is awake enough.','A cup, please. What goes in it I leave to you.','One flat white. Why is it not flat?'];
const SAY={cafe:{good:'"Slightly too full. Exactly how they make it!"',perfect:'"This is... perfect. Who ARE you?"',poor:'"It is on my shoes. How lifelike."'},bus:{good:'"Late, as is the custom!" They got on, and the others got off.',perfect:'"On time? A bus?" They look at you, and at each other.',poor:'"We had begun to live here."'}};
const REACH=1.7,REST=150,$=id=>document.getElementById(id),pick=a=>a[Math.floor(Math.random()*a.length)];
export class Jobs{
 constructor(E){this.E=E;this.on=null;this.rest=new Map();this.t=0;$('jobAct').onclick=()=>{if(this.on?.kind==='bus')this.doors();else this.press()};$('jobQuit').onclick=()=>this.end(this.on?.kind==='bus'?'The 14 is out of service':'You hang up the apron')}
 near(){
  const E=this.E,pl=E.player;if(this.on||E.getVehicle()||E.cover.story&&E.cover.cover.exposed)return null;
  for(const ch of E.localChunks()){
   for(const b of ch.buildings){const p=b.bar;if(p?.alive&&b.use==='cafe'&&E.isOpen(b.use)&&!(this.rest.get(p.id)>this.t)&&Math.abs(pl.y-(p.y-p.h/2))<1.2&&Math.hypot(Math.max(0,Math.abs(pl.x-p.x)-p.w/2),Math.max(0,Math.abs(pl.z-p.z)-p.d/2))<REACH)return{kind:'cafe',p,b}}
   // Whoever waits there can still be talked to.
   if(!E.life.talkTarget())for(const p of ch.parts)if(p.name==='Bus shelter'&&p.alive&&!(this.rest.get(p.id)>this.t)&&Math.abs(pl.y-p.y)<2&&Math.hypot(p.x+2.35-pl.x,p.z+1.1-pl.z)<1.6)return{kind:'bus',p}
  }return null
 }
 hint(){const n=this.near();return n?n.kind==='cafe'?'E · Work a shift at the counter':'E · Drive the 14 for a while':null}
 interact(){
  const n=this.near();if(!n)return false;const E=this.E;
  if(n.kind==='bus'){const stops=this.stops(n.p),at=stops.length&&[0,-7,7,-14,14].map(k=>[n.p.x+k,n.p.z+5.2]).find(([x,z])=>[-5,-2.5,0,2.5,5].every(k=>!E.blocked(x+k,.045,z,1.05)&&!E.life.hit(x+k,z,1.4,0)));if(!at){E.notify(stops.length?'There is a car where the bus should stand. Try again in a moment.':'The 14 goes nowhere from here.');return true}
   this.on={kind:'bus',n:0,earned:0,car:E.takeBus(at[0],at[1],Math.PI/2),from:n.p,p:n.p};this.leg(stops[0]);E.notify('You drive the 14. Stop at each shelter and open the doors with F. Never be on time.')}
  else{this.on={kind:'cafe',p:n.p,n:0,earned:0};this.order();E.notify('Stop pouring with E. The line is where a human would stop.')}
  $('job').classList.remove('hidden');this.render();return true
 }
 // The other shelters around, the nearest that are worth a drive first.
 stops(from,not){return[...this.E.chunks.values()].flatMap(c=>c.parts.filter(p=>p.name==='Bus shelter'&&p.alive)).filter(p=>p!==from&&p!==not).map(p=>({p,d:Math.hypot(p.x-from.x,p.z-from.z)})).sort((a,b)=>(a.d<45)-(b.d<45)||a.d-b.d).map(o=>o.p)}
 leg(p){const o=this.on;o.last=o.from;o.from=o.to||o.from;o.to=p;o.t=-due(o.from,p)}
 order(){Object.assign(this.on,{phase:'order',t:0,f:0,say:pick(ORDERS)})}
 // E pressed during a shift. Returns whether it was used.
 press(){const o=this.on;if(o?.kind!=='cafe')return false;if(o.phase==='pour')this.pay(pour(o.f));return true}
 // F pressed in the bus. Returns whether the doors opened.
 doors(){
  const o=this.on,E=this.E;if(o?.kind!=='bus')return false;const c=E.getVehicle();if(!c||!this.there(c))return false;if(Math.abs(c.speed)>.8){E.notify('Stop first. They have not practised jumping.');return true}
  E.sound('carOpen');for(const p of E.life.people.slice())if(!p.warden&&!p.mayor&&!p.star&&['wait','phone'].includes(p.act)&&Math.hypot(p.x-o.to.x,p.z-o.to.z)<4)E.life.remove(p);
  this.pay(punctual(o.t));if(this.on){const n=this.stops(o.to,o.from)[0]||this.stops(o.to)[0];if(n)this.leg(n);else this.end('The 14 has run out of stops')}return true
 }
 there(c){const t=this.on.to;return Math.abs(c.x-t.x)<9&&Math.abs(c.z-t.z-4)<5.5}
 pay(how){
  const o=this.on,E=this.E,[money,s]=WAGES[o.kind][how];E.heist.wallet.earn(money);E.heist.saveMoney();o.earned+=money;o.n++;E.sound(how==='poor'?'bad':'good');
  if(E.cover.story&&!E.cover.cover.exposed){E.cover.perceive();if(s<0)E.cover.cover.value=Math.max(0,E.cover.cover.value+s);else if(E.cover.watch||o.kind==='bus')E.cover.cover.add(s,how==='perfect'?'Too good at your job':'Clumsy at work')}
  o.say=SAY[o.kind][how]+' + '+dollars(money);if(o.kind==='cafe'){o.phase='done';o.t=0}else if(o.n>=STOPS)this.end('End of the line');else E.notify(o.say)
 }
 end(why){const o=this.on;if(!o)return;this.on=null;this.rest.set(o.p.id,this.t+REST);$('job').classList.add('hidden');this.E.notify(why+'. '+(o.earned?'You earned '+dollars(o.earned)+'.':'You earned nothing.'))}
 // Where the marker points during a bus route.
 point(){const o=this.on;return o?.kind==='bus'?{x:o.to.x,y:3.4,z:o.to.z,name:'Next stop'}:null}
 update(dt){
  this.t+=dt;const o=this.on,E=this.E,pl=E.player;if(!o)return;o.t+=dt;if(E.cover.story&&E.cover.cover.exposed){this.end('You have been recognised at work');return}
  if(o.kind==='bus'){if(E.getVehicle()!==o.car){this.end('You left the bus. Somebody else will pretend to drive it');return}if(!o.to.alive){const n=this.stops(o.to,o.from)[0];if(!n){this.end('The stop is gone');return}this.leg(n)}}
  else{
   if(!o.p.alive||Math.hypot(Math.max(0,Math.abs(pl.x-o.p.x)-o.p.w/2),Math.max(0,Math.abs(pl.z-o.p.z)-o.p.d/2))>REACH+.8||Math.abs(pl.y-(o.p.y-o.p.h/2))>1.5){this.end('You walked away from the counter');return}
   if(o.phase==='order'&&o.t>1.8){o.phase='pour';o.t=0;E.sound('note')}else if(o.phase==='pour'){o.f=o.t*(.34+o.n*.07);if(o.f>1.12)this.pay('poor')}else if(o.phase==='done'&&o.t>2.1){if(o.n>=CUPS){this.end('The shift is over');return}this.order()}
  }
  this.render()
 }
 render(){
  const o=this.on;if(!o)return;const bus=o.kind==='bus',c=this.E.getVehicle(),here=bus&&c&&this.there(c);$('jobTitle').textContent=(bus?'Bus 14 · stop ':'Café · cup ')+Math.min(o.n+1,bus?STOPS:CUPS)+' of '+(bus?STOPS:CUPS)+' · '+dollars(o.earned);
  $('jobSay').textContent=bus?(o.t<0?'Due in '+Math.ceil(-o.t)+' s':'Due '+Math.floor(o.t)+' s ago')+(here?o.t<LATE[0]?' · You are here. Wait until you are late.':' · Open the doors!':' · '+Math.round(c?Math.hypot(c.x-o.to.x,c.z-o.to.z):0)+' m to go'):o.say;
  $('jobCup').classList.toggle('hidden',bus);$('jobFill').style.width=Math.min(100,(o.f||0)/1.12*100)+'%';$('jobAct').textContent=bus?'Doors · F':'Stop pouring · E';$('jobAct').disabled=bus?!here:o.phase!=='pour'
 }
}
