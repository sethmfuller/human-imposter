// The museum of human culture: a dinosaur, the things humans left behind, and what the city believes they were for.
// curate() runs after the floor plan, like livedIn() in homes.js: its pieces come last on their floor and have random numbers of their own.
// RELICS, spine() and reading() are pure and tested in tests/. Labels (p.tag = [title, text]) can be read with E anywhere in the city.
import * as THREE from '../vendor/three/three.module.min.js';
import {merge} from '../vehicles/models.js';
import {tiny} from './upholstery.js';
import {PICTURES} from './art.js';

const BONE=0xe3d6b8,GOLD=0xc9a24a,RED=0x8a2430,STONE=0xefeae0,BRONZE=0x6e4c2e,INK=0x1f2326;

// ---------- The dinosaur ----------
// Where its back runs, from the tip of the tail (t 0) to the neck (t 1): [x forwards, y up, how thick].
const BACK=[[-3.45,1.62,.03],[-2.7,1.72,.05],[-1.9,1.86,.08],[-1.0,1.98,.12],[-.1,2.02,.16],[.7,2.02,.15],[1.3,2.10,.14],[1.72,2.36,.12],[1.98,2.66,.10]];
export function spine(t){const n=BACK.length-1,x=Math.min(.99999,Math.max(0,t))*n,i=Math.floor(x),f=x-i,P=k=>BACK[Math.min(n,Math.max(0,k))],q=k=>{const[a,b,c,d]=[P(i-1)[k],P(i)[k],P(i+1)[k],P(i+2)[k]];return.5*(2*b+(c-a)*f+(2*a-5*b+4*c-d)*f*f+(3*b-a-3*c+d)*f*f*f)};return[q(0),q(1),q(2)]}
const V=(x,y,z)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
function rex(){
 const L=[],ball=new THREE.SphereGeometry(.5,9,7),rod=new THREE.CylinderGeometry(.5,.5,1,7,1),tooth=new THREE.ConeGeometry(.5,1,6);
 const knob=(p,sx,sy=sx,sz=sx,rz=0)=>L.push({g:ball,m:new THREE.Matrix4().compose(p,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,rz)),V(sx,sy,sz))});
 // A bone from a to b: a shaft that is thicker at both ends.
 const bone=(a,b,r,ends=1.5)=>{const d=b.clone().sub(a),l=d.length();L.push({g:rod,m:new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(UP,d.divideScalar(l)),V(r*2,l,r*2))});if(ends){knob(a,r*2*ends);knob(b,r*2*ends)}};
 const spike=(p,dir,r,l)=>L.push({g:tooth,m:new THREE.Matrix4().compose(p.clone().addScaledVector(dir,l/2),new THREE.Quaternion().setFromUnitVectors(UP,dir),V(r*2,l,r*2))});
 // Vertebrae, with a crest above and, on the tail, one below.
 for(let i=0;i<=52;i++){const t=i/52,[x,y,r]=spine(t),[u,v]=spine(Math.min(1,t+.01)),[o,w]=spine(Math.max(0,t-.01)),a=Math.atan2(v-w,u-o),p=V(x,y,0);knob(p,.115,r*1.5,r*1.5,a);if(i%1===0){bone(p,V(x-Math.sin(a)*.0-.05,y+r*1.55,0),.018+r*.10,0);if(t<.46&&i>3)bone(p,V(x-.07,y-r*1.5,0),.016,0);if(t>.35)for(const s of[-1,1])bone(p,V(x-.03,y+r*.25,s*r*1.25),.018,0)}}
 // Ribs, longest behind the shoulder.
 for(let i=0;i<11;i++){const t=.545+i*.0265,[x,y]=spine(t),k=Math.sin((i+2.2)/13*Math.PI),W=.20+.27*k,H=.45+.62*k;for(const s of[-1,1]){let a=V(x,y,s*.05);for(let j=1;j<=7;j++){const q=j/7*2.45,b=V(x-.10*j/7-.12*Math.sin(q),y+.04-H*(1-Math.cos(q))*.52,s*(.05+W*Math.sin(q)));bone(a,b,.021-.0012*j,0);a=b}}}
 for(let i=0;i<6;i++)bone(V(.35+i*.16,1.05+i*.025,-.16),V(.40+i*.16,1.02+i*.025,.16),.014,0);
 // Hips.
 for(const s of[-1,1]){knob(V(-.05,1.95,s*.17),.92,.42,.05,.08);bone(V(.05,1.75,s*.16),V(.42,1.12,s*.05),.040);bone(V(-.10,1.75,s*.16),V(-.62,1.30,s*.06),.032);knob(V(.45,1.08,0),.34,.09,.12,.15)}
 // Legs in mid-stride.
 for(const[s,A]of[[1,[[0,1.78],[.52,1.22],[.10,.66],[.34,.13]]],[-1,[[0,1.78],[.18,1.10],[-.42,.62],[-.30,.12]]]]){const z=[.24,.34,.33,.33].map(v=>v*s),P=A.map((q,i)=>V(q[0],q[1],z[i]));bone(P[0],P[1],.070);bone(P[1],P[2],.052);bone(P[1].clone().add(V(-.04,0,s*.05)),P[2].clone().add(V(0,.05,s*.04)),.022,0);bone(P[2],P[3],.046);
  for(const k of[-1,0,1]){const a=P[3],b=V(a.x+.22-Math.abs(k)*.04,.055,a.z+k*.11),c=V(b.x+.12,.045,b.z+k*.05);bone(a,b,.030,1.3);bone(b,c,.022,1.3);spike(c,V(.94,-.10,k*.3).normalize(),.020,.10)}}
 // Tiny arms.
 for(const s of[-1,1]){knob(V(1.20,1.72,s*.30),.40,.09,.05,1.0);const a=V(1.36,1.55,s*.27),b=V(1.30,1.30,s*.31),c=V(1.50,1.24,s*.29);bone(a,b,.024);bone(b,c,.018);for(const k of[-1,1])spike(c,V(.8,-.5,k*.3).normalize(),.013,.10)}
 // The skull: struts round its openings, and a jaw that hangs open.
 const Q=(x,y,z)=>V(1.96+x,2.72+y,z);for(const s of[-1,1]){const p={back:Q(-.02,.16,s*.17),brow:Q(.30,.25,s*.15),nose:Q(.80,.17,s*.07),tip:Q(1.02,.02,s*.045),lip:Q(.72,-.08,s*.10),cheek:Q(.34,-.13,s*.16),joint:Q(.02,-.16,s*.18)};
  for(const[a,b,r]of[['back','brow',.040],['brow','nose',.044],['nose','tip',.046],['tip','lip',.040],['lip','cheek',.040],['cheek','joint',.032],['joint','back',.036],['brow','cheek',.030],['nose','lip',.028]])bone(p[a],p[b],r,1.15);bone(Q(.14,.22,s*.165),Q(.12,-.14,s*.175),.024,0);
  const j=[Q(.0,-.20,s*.17),Q(.38,-.46,s*.14),Q(.86,-.47,s*.06)];bone(j[0],j[1],.044,1.1);bone(j[1],j[2],.036,1.1);
  for(let i=0;i<9;i++){const t=i/8,a=t<.5?p.cheek.clone().lerp(p.lip,t*2):p.lip.clone().lerp(p.tip,t*2-1);spike(a,V(-.15,-1,0).normalize(),.017,.085+.05*Math.sin(t*9+1));spike(j[1].clone().lerp(j[2],t),V(-.12,1,0).normalize(),.014,.075+.03*Math.sin(t*7))}}
 for(const[x,y,w]of[[.30,.25,.30],[.55,.21,.22],[.80,.17,.14],[1.02,.02,.09],[-.02,.16,.34],[.86,-.47,.12]])bone(Q(x,y,-w/2),Q(x,y,w/2),.034,0);knob(Q(.06,.02,0),.26,.24,.26);
 return merge(L)
}
export const museumGeometry=()=>({x_rex:rex(),x_ring:new THREE.TorusGeometry(.5,.012,8,72),x_rope:new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-.5,0,0),V(0,-.48,0),V(.5,0,0)),12,.021,6)});

// ---------- What humans left behind ----------
// [title, what the label says, how it is built around the middle of the cushion, y = 0 being its top]
export const RELICS=[
 ['The Bread Launcher','Every morning humans loaded two slices and waited in fear. Range: 30 centimetres.',I=>{I.g('f_block',0,.13,0,.34,.22,.19,0xc9cdcf,'chrome');for(const k of[-.035,.035])I.b(0,.245,k,.25,.01,.025,INK,'plain');I.b(0,.275,-.035,.20,.10,.02,0xc98a45,'fabric');I.b(.18,.17,0,.03,.02,.05,INK,'plain');I.g('cyl',.176,.09,0,.05,.012,.05,0x3a3e41,'metal',0,0,Math.PI/2)}],
 ['Idol of the Bath','Worshipped in warm water, once a day. It squeaks when it is pleased.',I=>{I.g('ball',0,.11,-.02,.24,.20,.30,0xf2c02e,'ceramic');I.g('ball',0,.26,.07,.17,.16,.17,0xf2c02e,'ceramic');I.g('ball',0,.245,.165,.09,.035,.08,0xe2702a,'ceramic');for(const k of[-1,1]){I.g('ball',k*.055,.285,.135,.028,.034,.02,INK,'plain');I.g('ball',k*.115,.13,-.03,.05,.11,.18,0xe2ae22,'ceramic')}I.g('ball',0,.18,-.17,.10,.08,.09,0xf2c02e,'ceramic')}],
 ['Portable Roof','For one human. Turns inside out to show that the wind has won.',I=>{I.g('cone',0,.46,0,.62,.20,.62,0xa8322c,'fabric');for(let i=0;i<8;i++)I.g('cyl',Math.cos(i*.785)*.15,.462,Math.sin(i*.785)*.15,.008,.36,.008,0x5a1614,'plain',Math.sin(i*.785)*1.0,0,-Math.cos(i*.785)*1.0);I.g('cyl',0,.28,0,.016,.54,.016,0x8a6240,'wood');I.g('cyl',0,.57,0,.012,.05,.012,GOLD,'chrome');I.g('ball',.02,.02,0,.05,.04,.03,0x8a6240,'wood')}],
 ['Morning Alarm','It screamed until it was hit. Then the human got up. We do not know who won.',I=>{I.g('f_disc',0,.17,0,.28,.10,.28,0x3f8a86,'ceramic',Math.PI/2);I.g('f_disc',0,.17,.052,.235,.006,.235,0xf6f1e2,'plain',Math.PI/2);for(let i=0;i<12;i++)I.b(Math.sin(i*.5236)*.10,.17+Math.cos(i*.5236)*.10,.057,.010,.016,.003,INK,'plain',0,0,-i*.5236);I.b(-.022,.195,.061,.012,.075,.003,INK,'plain',0,0,.42);I.b(.034,.18,.062,.010,.085,.003,INK,'plain',0,0,-1.25);for(const k of[-1,1]){I.g('ball',k*.09,.325,0,.11,.09,.09,GOLD,'chrome');I.g('cyl',k*.08,.03,0,.02,.07,.02,GOLD,'chrome',0,0,k*.4)}I.g('cyl',0,.35,0,.012,.05,.012,GOLD,'chrome');I.g('ball',0,.37,0,.034,.034,.034,GOLD,'chrome')}],
 ['Ceremonial Hat','Worn by roads. Placed wherever nothing is happening.',I=>{I.g('f_block',0,.02,0,.34,.035,.34,0xe2602a,'plain');I.g('cone',0,.28,0,.25,.50,.25,0xe2602a,'plain');for(const[y,w]of[[.17,.192],[.31,.122]])I.g('cyl',0,y,0,w,.055,w-.0,0xf4f2ea,'plain')}],
 ['Garden Guardian','Humans were afraid of their lawns and left somebody outside to watch them.',I=>{I.b(0,.12,0,.22,.22,.18,0x3a6aa0,'fabric');for(const k of[-1,1]){I.b(k*.06,.03,.03,.09,.07,.15,0x5a3a24,'fabric');I.b(k*.13,.15,.02,.07,.17,.08,0x3a6aa0,'fabric')}I.g('ball',0,.27,.0,.17,.16,.16,0xe6b08a,'plain');I.b(0,.215,.065,.15,.15,.08,0xf4f2ea,'fabric');I.g('ball',0,.28,.085,.045,.04,.04,0xd88a6a,'plain');I.g('cone',0,.42,0,.18,.26,.18,0xc8322a,'plain');for(const k of[-1,1])I.g('ball',k*.04,.30,.072,.018,.02,.01,INK,'plain')}],
 ['Hand Computer (Extinct)','Humans stroked it all day. It rarely stroked back.',I=>{I.b(0,.20,0,.16,.32,.018,INK,'plain',-.22);I.b(0,.20,.012,.145,.29,.004,0x3f7ab0,'screen',-.22);for(let i=0;i<12;i++)I.b(-.045+(i%3)*.045,.285-(i>>2)*.0-Math.floor(i/3)*.05,.015-Math.floor(i/3)*-.011+.018,.030,.030,.003,[0xe2602a,0xf2c02e,0x4fa05a,0xf4f2ea][i%4],'screen',-.22);I.b(0,.03,-.03,.18,.05,.12,0x8a6240,'wood')}],
 ['Wooden Belly With Strings','Hold it and look sad: other humans will come closer.',I=>{I.g('f_disc',0,.14,0,.27,.07,.27,0xb8743a,'wood',Math.PI/2);I.g('f_disc',0,.31,0,.21,.07,.21,0xb8743a,'wood',Math.PI/2);I.g('cyl',0,.255,.037,.075,.004,.075,INK,'plain',Math.PI/2);I.b(0,.56,.02,.036,.42,.025,0x4a2f1e,'wood');I.b(0,.79,.015,.055,.09,.02,0x4a2f1e,'wood');for(let i=0;i<4;i++)I.b(-.012+i*.008,.46,.042,.002,.62,.002,0xe6e8e9,'chrome');I.b(0,.11,.042,.09,.016,.014,0x2a1c14,'wood')}],
 ['Left Shoe','The right one is in another museum. We are not on speaking terms.',I=>{I.b(0,.07,0,.13,.09,.36,0xe9e6dc,'fabric');I.b(0,.14,-.08,.13,.15,.19,0xc8322a,'fabric');I.b(0,.022,0,.14,.035,.38,0xf6f4ee,'plain');for(let i=0;i<4;i++)I.b(0,.125-i*.011,.015+i*.035,.075,.010,.012,0xf6f4ee,'plain');I.b(0,.20,-.075,.09,.05,.11,INK,'fabric')}],
 ['Cup, Holding Nothing','Awarded to the human who was least bad at something.',I=>{I.b(0,.05,0,.18,.10,.18,0x2a1c14,'wood');I.g('cyl',0,.14,0,.035,.10,.035,GOLD,'chrome');I.g('f_bowl',0,.27,0,.24,.20,.24,GOLD,'chrome');for(const k of[-1,1])I.g('x_ring',k*.125,.29,0,.13,.14,.9,GOLD,'chrome');I.b(0,.05,.092,.10,.045,.004,GOLD,'chrome')}]
];
const label=(I,x,y,z,w=.34)=>{I.b(x,y,z,w,.16,.02,0xf4f1e6,'plain',-.5);I.b(x-w*.05,y+.035,z+.001,w*.66,.014,.022,INK,'plain',-.5);for(let i=0;i<3;i++)I.b(x-w*.02*i,y+.003-i*.026,z+.012-i*.013+.004,w*(.76-i*.08),.006,.012,0x8a8a84,'plain',-.5)};
// A red rope on brass posts through the points [x, z].
const ropes=(I,P)=>{for(const[x,z]of P){I.g('f_disc',x,.02,z,.30,.04,.30,GOLD,'chrome');I.g('cyl',x,.48,z,.045,.92,.045,GOLD,'chrome');I.g('ball',x,.97,z,.09,.09,.09,GOLD,'chrome')}
 for(let i=1;i<P.length;i++){const[a,b]=P[i-1],[c,d]=P[i];I.g('x_rope',(a+c)/2,.86,(b+d)/2,Math.hypot(c-a,d-b),1,1,RED,'carpet',0,Math.atan2(b-d,c-a))}};

export const MUSEUM_ITEMS={
 rex:['Dinosaur skeleton',7.7,3.5,2.9,I=>{I.b(0,.09,0,7.3,.18,2.3,0x3a3632,'wood');I.b(0,.19,0,7.1,.03,2.1,0xb9a27c,'concrete');for(let i=0;i<16;i++)I.g('ball',-3.2+i*.42,.20,(i*.37%1-.5)*1.8,.16+.1*(i%3),.08,.14,0x9a8a6c,'concrete');I.g('x_rex',.45,.22,0,1,1,1,BONE,'plain');for(const x of[-1.6,.5,1.7])I.g('cyl',x+.45,1.05+(x>1?.45:0),0,.035,1.75+(x>1?.95:0),.035,INK,'metal');
   ropes(I,[[-3.75,1.35],[-1.9,1.35],[0,1.35],[1.9,1.35],[3.75,1.35]]);ropes(I,[[-3.75,-1.35],[-1.9,-1.35],[0,-1.35],[1.9,-1.35],[3.75,-1.35]]);I.b(2.4,.50,1.30,.06,.95,.06,INK,'metal');label(I,2.4,1.02,1.32,.5);for(const x of[-2.6,0,2.6])for(const k of[-1,1])I.b(x,.21,k*.98,.16,.06,.06,0xffe9c4,'glow');
   I.tag(['The Previous Landlord','It owned the whole city and ate its tenants. Its arms were too short to sign the contract.']);for(const x of[-2.2,.2,2.9])for(const k of[-1,1])I.spot('look',x,k*1.75,k>0?2:0,{front:0})},{fc:.9,bc:.9}],
 orrery:['Model of the heavens',3.2,3.0,3.2,I=>{I.g('f_disc',0,.10,0,2.9,.20,2.9,0x2a2622,'wood');I.g('f_disc',0,.21,0,2.75,.02,2.75,0x1c2c44,'plain');I.g('cyl',0,.85,0,.10,1.3,.10,GOLD,'chrome');I.g('f_vase',0,.42,0,.40,.45,.40,GOLD,'chrome');I.g('ball',0,1.62,0,.46,.46,.46,0xffd98a,'glow');
   for(const[r,a,tilt,s,c]of[[.45,.6,.10,.10,0xb8866a],[.68,2.3,-.12,.15,0xe2c890],[.92,4.1,.08,.16,0x3f7fc0],[1.16,5.4,-.06,.13,0xc85a34],[1.42,1.4,.14,.30,0xd8a86a]]){I.g('x_ring',0,1.62,0,r*2,r*2,1.2,GOLD,'chrome',Math.PI/2+tilt);const x=Math.cos(a)*r,z=Math.sin(a)*r,y=1.62-z*Math.sin(tilt);I.g('ball',x,y,z*Math.cos(tilt),s,s,s,c,'ceramic');if(r>1.3){I.g('x_ring',x,y,z,s*2,s*2,3,0xe9d8b0,'chrome',Math.PI/2-.3)}if(c===0x3f7fc0){I.g('ball',x+.14,y+.06,z,.045,.045,.045,0xd8d8d2,'ceramic');I.g('ball',x-.02,y+.045,z+.03,.10,.08,.10,0x5a9a5a,'ceramic')}}
   I.b(0,.50,1.42,.05,.60,.05,INK,'metal');label(I,0,.84,1.44,.4);I.tag(['Where We Parked','The blue one, third from the lamp. Please remember it this time.']);for(let k=0;k<4;k++)I.spot('look',[0,1,0,-1][k]*2.0,[1,0,-1,0][k]*2.0,[2,3,0,1][k],{front:0})},{fc:.9,bc:.9}],
 diorama:['Human habitat',4.6,2.7,3.0,I=>{I.b(0,.08,-.1,4.4,.16,2.6,0x3a3632,'wood');I.b(0,.17,-.1,4.3,.02,2.5,0xb98d64,'planks');I.b(0,1.40,-1.36,4.4,2.5,.08,0xd9b8a0,'paint');I.b(-2.16,1.40,-.5,.08,2.5,1.7,0xd9b8a0,'paint');I.b(0,.30,-1.30,4.3,.22,.03,0xf4f1e8,'paint');
   I.b(.55,1.55,-1.31,1.2,1.0,.03,0xf4f1e8,'paint');I.b(.55,1.55,-1.292,1.08,.88,.01,0x9fc6d8,'screen');I.b(.55,1.30,-1.285,1.08,.36,.01,0x6f9a5a,'screen');for(const k of[-1,0,1])I.b(.55+k*.55,1.55,-1.28,.035,.95,.02,0xf4f1e8,'paint');for(const k of[-1,1])for(let i=0;i<4;i++)I.g('cyl',.55+k*(.68+i*.06),1.45,-1.26,.08,1.45,.08,0xb8402e,'fabric');
   I.b(.35,.19,.15,2.5,.02,1.5,0x6a4a5a,'carpet');I.b(.35,.205,.15,2.2,.02,1.2,0xd8c8a8,'carpet');for(const k of[-1,1]){I.b(.55+k*.40,.46,-.62,.80,.22,.70,0x6f7a5a,'fabric');I.b(.55+k*.40,.74,-.92,.80,.50,.24,0x6f7a5a,'fabric',-.12);I.b(.55+k*.90,.52,-.66,.22,.46,.78,0x6f7a5a,'fabric')}I.g('f_pillow',.25,.74,-.70,.40,.38,.18,0xe2a03a,'fabric',-.3);
   I.b(.45,.50,.42,.95,.04,.50,0x8a6240,'wood');for(const a of[-1,1])for(const b of[-1,1])I.g('f_leg',.45+a*.40,.34,.42+b*.18,.05,.30,.05,0x8a6240,'wood');I.g('cyl',.62,.565,.40,.08,.09,.08,0xf4f1e8,'ceramic');I.b(.20,.54,.44,.24,.03,.17,0xc8322a,'plain',0,.3);I.g('f_bowl',.38,.55,.30,.18,.07,.18,0x7f9aa0,'ceramic');
   I.b(-1.55,.42,-.55,.62,.46,.50,0x7a5236,'wood');I.b(-1.55,.88,-.55,.56,.44,.44,0x4a3424,'wood',0,.5);I.b(-1.44,.89,-.335,.38,.32,.02,0x7a8a80,'screen',0,.5);for(const k of[-1,1])I.g('cyl',-1.55+k*.09,1.25,-.55,.010,.40,.010,0xc9cdcf,'chrome',0,0,k*-.45);
   I.g('cyl',1.85,.95,-.85,.03,1.5,.03,GOLD,'chrome');I.g('f_shade',1.85,1.75,-.85,.46,.32,.46,0xffdfa8,'glow');I.g('f_disc',1.85,.20,-.85,.30,.03,.30,GOLD,'chrome');
   ropes(I,[[-2.2,1.32],[-.75,1.32],[.75,1.32],[2.2,1.32]]);I.b(-1.45,.50,1.28,.05,.95,.05,INK,'metal');label(I,-1.45,1.0,1.30,.42);I.tag(['Humans in the Wild','A complete nest with sofa. The humans themselves were out on the day we collected it.']);for(const x of[-1.4,0,1.4])I.spot('look',x,1.75,2,{front:0})},{fc:.9}],
 relic:['Museum piece',.72,1.95,.72,(I,r,o)=>{const[title,text,build]=RELICS[(o.no||0)%RELICS.length];I.b(0,.03,0,.70,.06,.70,INK,'plain');I.b(0,.53,0,.62,.96,.62,o.no%2?0xf0ede4:0x2f4a4c,'paint');I.b(0,1.02,0,.68,.03,.68,0xf0ede4,'marble');I.g('f_disc',0,1.05,0,.50,.035,.50,RED,'fabric');
   // Relics are small things: a little larger than life here, so that they can be seen from the door.
   const k=title.startsWith('Wooden')?.86:1.12,J={b:(x,y,z,a,b,c,...q)=>I.b(x*k,1.066+y*k,z*k,a*k,b*k,c*k,...q),g:(g,x,y,z,a,b,c,...q)=>I.g(g,x*k,1.066+y*k,z*k,a*k,b*k,c*k,...q)};build(J);
   I.b(0,1.45,0,.64,.80,.64,0x5f7070,'glass');for(const a of[-1,1])for(const b of[-1,1])I.b(a*.32,1.45,b*.32,.012,.82,.012,GOLD,'chrome');label(I,0,.90,.33,.30);I.tag([title,text]);I.spot('look',0,.95,2,{front:0})},{fc:.9,bc:.4}],
 bench:['Gallery bench',1.8,.48,.60,I=>{I.b(0,.40,0,1.78,.16,.58,RED,'fabric');for(const k of[-1,1]){I.b(k*.70,.17,0,.05,.34,.50,GOLD,'chrome')}for(const k of[-1,1])I.spot('wait',k*.45,.05,0,{h:.48,front:.7})},{fc:.4,bc:.4}],
 screenwall:['Gallery wall',3.6,2.8,.34,(I,r,o)=>{I.b(0,1.45,0,3.6,2.7,.26,o.c??0x3f5a5e,'paint');I.b(0,.06,0,3.64,.12,.32,INK,'plain');I.b(0,2.82,0,3.64,.05,.32,0xf0ede4,'paint');for(const s of[1,-1])for(const u of[-.88,.88])canvas(I,u,1.62,s*.135,u*o.flip<0?1.05:1.30,u*o.flip<0?1.30:.95,(o.no||0)+(s>0?0:2)+(u>0?1:0),s);for(const s of[1,-1])for(const u of[-.88,.88])I.mark(u,s*.15,PICTURES[((o.no||0)+(s>0?0:2)+(u>0?1:0))%PICTURES.length]);for(const u of[-.88,.88]){I.spot('look',u,1.5,2,{front:0});I.spot('look',u,-1.5,0,{front:0})}},{fc:1.1,bc:1.1}]
};
// A framed picture, w by h, on the side s (1 or -1) of a wall.
export function canvas(I,x,y,z,w,h,k,s=1,wood=null){
 const g=wood??0xb8893a,m=wood===null?'chrome':'wood',ry=s>0?0:Math.PI;I.b(x,y,z,w+.15,h+.15,.03,wood??0x6a4a24,'wood');
 for(const e of[-1,1]){I.b(x+e*(w/2+.045),y,z+s*.022,.085,h+.17,.045,g,m);I.b(x,y+e*(h/2+.045),z+s*.022,w+.17,.085,.045,g,m);I.b(x+e*(w/2+.010),y,z+s*.030,.022,h+.02,.020,wood===null?0xe2c078:0xe9dfc8,m);I.b(x,y+e*(h/2+.010),z+s*.030,w+.02,.022,.020,wood===null?0xe2c078:0xe9dfc8,m);if(wood===null)for(const f of[-1,1])I.g('ball',x+e*(w/2+.045),y+f*(h/2+.045),z+s*.035,.10,.10,.05,g,m)}
 I.g('pane',x,y,z+s*.026,w,h,1,I.hue(k),'art',0,ry);I.b(x+s*(w/2+.20),y-h/2+.08,z+s*.002,.13,.085,.012,0xf6f3ea,'plain')
}

// ---------- Hanging the exhibition ----------
// Looks for room for one piece, from the places that suit it best (nearest to `near`), turned as in ks. free(u, v) can rule out places.
export const placer=({hw,hd,put,q,free=()=>true})=>(kind,o,ks=[0,1],near=[0,0])=>{const c=[],room=[-hw,hw,-hd,hd];for(let u=-hw+1;u<=hw-1;u+=.7)for(let v=-hd+1;v<=hd-1;v+=.7)c.push([Math.hypot(u-near[0],v-near[1])+q()*.6,u,v]);c.sort((a,b)=>a[0]-b[0]);for(const k of ks)for(const[,u,v]of c){if(!free(u,v))continue;const p=put(kind,u,v,k,{...o,room,r:q});if(p)return p}return null};
export function curate(E,ch,b,{f,y,h,hw,hd,lv,put}){
 const q=tiny(b.seed+f*577+3),place=placer({hw,hd,put,q});
 const big=f===0?['rex','orrery']:[['orrery','diorama'],['diorama','orrery']][f%2],hall=[hw*.2,-hd*.45];let has=null;
 for(const kind of big)if(!has&&(has=place(kind,{},[0,1],hall))){E.addLight(ch,has.x,y+h-.9,has.z,b,0xfff0d8)}
 let no=(b.seed+f*5)%RELICS.length|0,art=(b.seed+f*7)%PICTURES.length;
 for(const at of[[hw*.35,hd*.25],[-hw*.6,hd*.2],[hw*.3,hd*.6]]){const p=place('screenwall',{no:art,flip:q()<.5?1:-1,c:[0x3f5a5e,0x7a3a38,0x4a4f66][Math.floor(q()*3)]},[1,0],at);if(p)art+=4}
 for(let i=0;i<6;i++){const p=place('relic',{no},[Math.floor(q()*4)],[(q()-.5)*hw*1.7,(q()-.5)*hd*1.7]);if(p)no++}
 for(let i=0;i<3;i++)place('bench',{},[i%2,1-i%2],[(q()-.5)*hw*1.4,(q()-.5)*hd*1.4])
}

// ---------- Reading ----------
// The label the player stands before: of all pieces with one (p.tag) or several (p.tags, each with its place), the nearest that lies in front of them. d: how far they can read.
export function reading(list,x,y,z,yaw,d=1.7){
 let best=null,at=d;const fx=-Math.sin(yaw),fz=-Math.cos(yaw),look=(q,cx,cz)=>{const dx=cx-x,dz=cz-z,l=Math.hypot(dx,dz);if(l<at&&(l<.05||(dx*fx+dz*fz)/l>.72)){at=l;best=q}};
 for(const p of list){if(!p.tag&&!p.tags||!p.alive||p.occupied||y<p.y-p.h/2-1.2||y>p.y+p.h/2)continue;if(p.tag)look(p,Math.min(p.x+p.w/2,Math.max(p.x-p.w/2,x)),Math.min(p.z+p.d/2,Math.max(p.z-p.d/2,z)));else for(const q of p.tags)look(q,q.x,q.z)}return best}
export class Labels{
 constructor(E){this.E=E;this.at=null;this.t=0}
 near(){const E=this.E,p=E.player,now=performance.now();if(now-this.t>150){this.t=now;this.at=null;for(const ch of E.localChunks(p.x,p.z,0)){const q=reading(ch.parts,p.x,p.y,p.z,p.yaw);if(q){this.at=q;break}}}return this.at}
 hint(){return'E · Read “'+this.at.tag[0]+'”'}
 interact(){this.t=0;const p=this.near();if(!p)return false;this.E.speak({name:p.tag[0],what:'Label',line:p.tag[1]},7);return true}
}
