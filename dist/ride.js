// Riding along with the city's traffic: standing or lying in the back of a pickup.
// reach(), inBed() and overSide() are pure and tested in tests/. Rides connects them to the running game through E, the engine helpers from game.js.
import {VEHICLES} from './models.js';
import {toCar,fromCar} from './nav.js';

export const REACH=1.5,SLOW=4.5;      // metres from the edge of the bed, and the fastest a car may go (m/s), to climb on
const EYE=1.73,LYING=.52;             // height of the eyes above the floor of the bed
const CLIMB=.55,STEP=1.7,JUMP=9;      // seconds to climb on; m/s walking about in the bed; most speed kept when jumping off
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),$=id=>document.getElementById(id);

// Decks are in the car's own metres: u to its right, v to its rear. floor and rail are heights above the road.
export const inBed=(D,u,v)=>[clamp(u,-D.half,D.half),clamp(v,D.front,D.rear)];
// How far somebody at u, v is from the bed, or null when they cannot climb on from there: too far off, or it goes too fast.
export function reach(D,u,v,speed){if(Math.abs(speed)>SLOW)return null;const[a,b]=inBed(D,u,v),d=Math.hypot(u-a,v-b);return d<=REACH?d:null}
// Whether eyes at height h above the road, d metres away, look over the side of the bed at somebody lying in it.
export const overSide=(D,h,d)=>h>D.rail&&(h-D.rail)*.5>=(D.rail-D.floor-.2)*Math.max(0,d-.5);

export class Rides{
 constructor(E){this.E=E;this.on=null;this.eyes=EYE;this.shown='';this.trail=null}
 get car(){return this.on?.c||null}
 get speed(){return this.on?Math.abs(this.on.c.v):0}
 // Where wardens look for the player: the place they last saw them, once the player has got out of sight in a car.
 get target(){return this.trail||this.E.player}
 // The nearest pickup the player can climb on.
 near(){
  const E=this.E,pl=E.player;if(this.on||E.getVehicle())return null;let best=null,min=1e9;
  for(const c of E.life.cars){const D=VEHICLES[c.type].deck;if(!D||Math.abs(pl.y-(c.y||0))>1.3||Math.abs(c.x-pl.x)+Math.abs(c.z-pl.z)>9)continue;const d=reach(D,...toCar(c,pl.x,pl.z),c.v);if(d!==null&&d<min){min=d;best=c}}
  return best
 }
 hint(){return this.near()?'E · Climb into the back':null}
 // E pressed. Returns whether it was used.
 interact(){if(this.on){this.leave();return true}const c=this.near();if(!c)return false;this.board(c);return true}
 board(c){
  const E=this.E,pl=E.player,D=VEHICLES[c.type].deck,[u,v]=toCar(c,pl.x,pl.z),[a,b]=inBed(D,u,v);
  this.on={c,D,u:a,v:b,low:false,t:0,from:[u,v,pl.y-(c.y||0)],yaw:c.yaw};Object.assign(pl,{vy:0,kx:0,kz:0,grounded:true});E.sound('step');
  $('rideHud').classList.remove('hidden');document.body.classList.add('riding');E.notify('The driver has not noticed. E to hop off');this.render()
 }
 duck(){const r=this.on;if(!r)return;r.low=!r.low;this.render()}
 // The player walks about in the bed. forward and strafe are what the keys ask for.
 walk(forward,strafe,dt){
  const r=this.on,pl=this.E.player;if(r.t<CLIMB||r.low){pl.pace=0;return}const a=pl.yaw-r.c.yaw,co=Math.cos(a),si=Math.sin(a),l=Math.max(1,Math.hypot(forward,strafe)),k=STEP*dt/l;
  [r.u,r.v]=inBed(r.D,r.u+(strafe*co-forward*si)*k,r.v+(-strafe*si-forward*co)*k)
 }
 // After the traffic has moved: takes the player along. Returns whether the camera has to follow.
 carry(dt){
  const r=this.on,E=this.E,pl=E.player,eyes=r?.low?LYING:EYE;this.eyes+=(eyes-this.eyes)*Math.min(1,dt*7);if(!r){this.eyes=EYE;return false}
  if(!E.life.cars.includes(r.c)){this.drop();return true} // blown up, or gone
  const c=r.c,tilt=(c.slope||0)+c.pitch;r.t+=dt;const k=Math.min(1,r.t/CLIMB),s=k*k*(3-2*k),u=r.from[0]+(r.u-r.from[0])*s,v=r.from[1]+(r.v-r.from[1])*s,[x,z]=fromCar(c,u,v);
  const y=r.from[2]+(r.D.floor-r.from[2])*s+Math.sin(Math.PI*k)*.35-Math.sin(tilt)*v*s;
  Object.assign(pl,{x,z,y:(c.y||0)+y,vy:0,grounded:true,yaw:pl.yaw+angle(c.yaw-r.yaw)});r.yaw=c.yaw;
  if(!r.low||E.cover.watch)this.trail=null;else this.trail||={x,y:c.y||0,z};this.render();return true
 }
 // Off the side, towards the pavement if there is room, with some of the car's speed.
 leave(){
  const r=this.on;if(!r)return;const E=this.E,pl=E.player,c=r.c,y=c.y||0,h=pl.y,free=([x,z])=>!E.blocked(x,y+.1,z,.3)&&!E.life.hit(x,z,.35,y);
  const side=c.W/2+.65,spots=[[side,r.v],[-side,r.v],[0,c.L/2+.7]].map(([u,v])=>fromCar(c,u,v)),at=spots.find(free)||spots[2],k=Math.min(JUMP,c.v)*.7;
  this.drop();Object.assign(pl,{x:at[0],z:at[1],y:Math.max(h,E.groundAt(at[0],at[1],y+1)+.01),vy:2.2,grounded:false,kx:-Math.sin(c.yaw)*k,kz:-Math.cos(c.yaw)*k});E.pursuit.spared=.8;E.sound('step')
 }
 // Ends the ride where the player is, without moving them.
 drop(){if(!this.on)return;this.on=this.trail=null;this.eyes=EYE;this.shown='';$('rideHud').classList.add('hidden');document.body.classList.remove('riding')}
 // Whether the side of the bed hides the player from eyes at this place.
 hidden(x,y,z){const r=this.on;if(!r?.low)return false;const pl=this.E.player;return!overSide(r.D,y-(r.c.y||0),Math.hypot(x-pl.x,z-pl.z))}
 render(){
  const r=this.on;if(!r)return;const v=Math.round(this.speed*3.6),key=v+'|'+r.low;if(key===this.shown)return;this.shown=key;
  $('rideSpeed').textContent=v;$('rideWhat').textContent=r.low?'· Out of sight':'· In plain view';$('rideDuck').textContent=r.low?'C · Stand up':'C · Lie down'
 }
}
