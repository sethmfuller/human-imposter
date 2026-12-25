// Body poses. A pose is an array of joint values; act(name,t,phase,out) fills it for one instant of an activity.
// Angles are radians; positive pitch swings a limb forward, positive roll swings it outward.
import {legs} from '../vehicles/bike.js';
export const J={drop:0,lean:1,twist:2,side:3,nod:4,look:5,LP:6,LR:7,LE:8,LY:9,RP:10,RR:11,RE:12,RY:13,lP:14,lR:15,lK:16,rP:17,rR:18,rK:19,lie:20};
export const N=21;
const sin=Math.sin,cos=Math.cos,abs=Math.abs,max=Math.max;
const set=(o,v)=>{for(const k in v)o[J[k]]=v[k]};
const arms=(o,LP,LE,LY,RP,RE,RY,LR=.08,RR=.08)=>set(o,{LP,LE,LY,RP,RE,RY,LR,RR});
const sit=(o,knee=1.5)=>set(o,{lP:1.52,rP:1.52,lK:knee,rK:knee,lR:.10,rR:.10});
const squat=(o,k)=>set(o,{lP:k,rP:k,lK:k*1.75,rK:k*1.75,drop:-(1-cos(k*.92))*.92,lR:.16,rR:.16});
// prop: what is drawn in the hands while doing it
export const PROP={aim:'gun',phone:'phone',phoneSit:'phone',read:'book',drink:'cup',drinkup:'cup',eatStand:'food',hammer:'hammer',mend:'wand',hose:'nozzle',overhead:'wrench',lift:'barbell',curl:'dumbbells',sing:'mic',guitar:'guitar',photo:'camera',paint:'brush',haircut:'scissors',nurse:'clip',stock:'carton',pack:null,cook:'pan',sweep:'broom',pool:'cue',teach:'chalk',shelf:null,serve:null,wash:null,drum:'sticks',eat:'fork',write:'pen',barista:'cup'};
export const SEATED=new Set(['tv','read','sit','eat','drink','type','type2','meet','wait','phoneSit','chatSit','watch','write','drum','piano','swing','cycle','ride','perch']);
const ACT={
 idle(o,t){arms(o,.03,.18,.1,.03,.18,.1);set(o,{twist:sin(t*.4)*.06,look:sin(t*.31)*.35,side:sin(t*.5)*.02})},
 chat(o,t){const g=max(0,sin(t*.7));arms(o,.10+g*.45*abs(sin(t*2.1)),.5+g*.8,.3,.12+g*.5*abs(cos(t*1.7)),.6+g*.7,.3);set(o,{look:sin(t*.6)*.25,nod:sin(t*2.4)*.06})},
 gesture(o,t){arms(o,.8+sin(t*1.3)*.5,.7,.1,.9+cos(t*1.1)*.6,.6,.1,.3,.3);set(o,{twist:sin(t*.8)*.25})},
 phone(o,t){arms(o,.05,.25,.2,.55,1.75,.45);set(o,{nod:.42,look:-.05,side:sin(t*.4)*.02})},
 order(o,t){arms(o,.30+max(0,sin(t*.9))*.4,.8,.2,.05,.3,.1);set(o,{nod:.08,look:sin(t*.5)*.3})},
 serve(o,t){arms(o,.55+sin(t*2.3)*.12,1.0,.35,.55+cos(t*2.7)*.12,1.0,.35);set(o,{lean:.10,nod:.22+sin(t*.4)*.2,look:sin(t*.35)*.35})},
 barista(o,t){const s=sin(t*1.1);arms(o,.75+s*.12,1.05,.3,.65-s*.2,1.15,.25);set(o,{lean:.12,nod:.40,twist:sin(t*.55)*.35})},
 cook(o,t){arms(o,.45,1.1,.25,.75+sin(t*3.2)*.10,.95+cos(t*3.2)*.15,.2);set(o,{lean:.10,nod:.42,twist:sin(t*.3)*.12})},
 wash(o,t){arms(o,.65+sin(t*4)*.07,1.0,.5,.65-sin(t*4)*.07,1.0,.5);set(o,{lean:.16,nod:.45})},
 shelf(o,t){const k=max(0,sin(t*.55));arms(o,.1,.3,.1,.3+k*1.15,.9-k*.55,.1);set(o,{nod:.15-k*.3,look:sin(t*.4)*.4,twist:sin(t*.4)*.12})},
 browse(o,t){const k=max(0,sin(t*.6));arms(o,.3+k*.6,.9-k*.3,.1,.3+k*.4,.9,.1);set(o,{nod:.2})},
 look(o,t){arms(o,-.42,.55,.75,-.42,.55,.75,.02,.02);set(o,{look:sin(t*.25)*.3,side:sin(t*.3)*.05,nod:-.06})},
 photo(o,t){arms(o,1.25,1.25,.5,1.25,1.25,.5);set(o,{nod:.0,twist:sin(t*.4)*.1})},
 watchStand(o,t){arms(o,.38,1.65,1.25,.34,1.60,1.25);set(o,{look:sin(t*.35)*.2,side:sin(t*.6)*.03})},
 // A ball in both hands: held in front, and up over the head to be thrown.
 ball(o,t){arms(o,.62,1.05,.10,.62,1.05,.10);set(o,{nod:-.05,look:sin(t*.5)*.2,lK:.12,rK:.12})},
 hoop(o,t){const k=.5+.5*sin(t*3);arms(o,1.75+k*.35,1.15-k*.35,.18,1.75+k*.35,1.15-k*.35,.18);set(o,{nod:-.22,lP:.18,lK:.32-k*.2,rP:.06,rK:.28-k*.2,drop:-.04+k*.03})},
 guard(o,t){arms(o,.30,.9,1.1,.30,.9,1.1);set(o,{look:sin(t*.3)*.6})},
 aim(o){arms(o,1.42,.30,.50,1.50,.06,.06,-.05,0);set(o,{twist:-.10,lP:.16,lK:.12,rP:-.16,rK:.08,drop:-.015,lean:.04})},
 // A rifle in both hands: carried low, and at the shoulder. Soldiers keep these arms while they walk and run (soldierArms()).
 rifle(o,t,p){soldierArms(o,0);set(o,{look:sin(t*.45+p)*.55,side:sin(t*.5+p)*.02})},
 // Hands tied behind the back.
 captive(o,t,p){boundArms(o);set(o,{nod:.18,look:sin(t*.4+p)*.35,side:sin(t*.5+p)*.02})},
 ready(o){soldierArms(o,1);set(o,{lP:.34,lK:.30,rP:-.22,rK:.22,lR:.06,rR:.10,drop:-.05,lean:.10})},
 teach(o,t){const k=max(0,sin(t*.4));arms(o,.2+max(0,sin(t*.9))*.7,.8,.1,1.1+k*.5,.5+abs(sin(t*4))*.12*k,.1);set(o,{twist:.35,look:.6})},
 stock(o,t){const k=.5+.5*sin(t*.8);arms(o,.5+k*.9,.9-k*.4,.25,.5+k*.9,.9-k*.4,.25);squat(o,.7*(1-k));set(o,{lean:.32*(1-k)})},
 pack(o,t){arms(o,.75+sin(t*3)*.2,.8,.35,.75+cos(t*3)*.2,.8,.35);set(o,{lean:.14,nod:.4,twist:sin(t*1.1)*.22})},
 operate(o,t){arms(o,.85+sin(t*1.8)*.12,.7,.15,.65+max(0,sin(t*1.1))*.4,.7,.15);set(o,{nod:.2,lean:.06})},
 hammer(o,t){const k=max(0,sin(t*5));arms(o,.55,1.05,.3,.6+k*1.0,1.0+k*.5,.1);set(o,{lean:.18,nod:.42})},
 mend(o,t){arms(o,.10,.35,.2,1.95+sin(t*1.3)*.14,.10,.04+sin(t*.9)*.10,.10,.06);set(o,{nod:-.28,twist:sin(t*.9)*.08})},
 hose(o,t,p){arms(o,.75,1.0,.30,1.02+sin(t*.8+p)*.03,.42,.05);set(o,{lean:-.06,lP:.22,rP:-.18,lK:.10,rK:.16,drop:.02,twist:sin(t*.7+p)*.04})},
 cough(o,t,p){const k=max(0,sin(t*2.1+p))**6;arms(o,.05,.3,.1,1.15,1.95,.55);set(o,{lean:.28+k*.10,nod:.22+k*.22,twist:sin(t*.6)*.08})},
 point(o,t,p){arms(o,.35,1.2,.4,1.55+sin(t*.5+p)*.08,.06,0);set(o,{nod:-.12,look:sin(t*.4+p)*.15})},
 overhead(o,t){arms(o,2.5,.5,.2,2.5+sin(t*4)*.08,.55+sin(t*4)*.12,.2);set(o,{nod:-.55})},
 haircut(o,t){arms(o,1.2,.75,.45,1.25+sin(t*7)*.05,.8+sin(t*2)*.12,.4);set(o,{nod:.25,twist:sin(t*.6)*.18})},
 nurse(o,t){arms(o,.55,1.45,.7,.75+sin(t*3)*.05,1.25,.6);set(o,{nod:.38,look:sin(t*.4)*.3})},
 paint(o,t){arms(o,.35,1.3,.4,1.15+sin(t*1.7)*.18,.6+cos(t*2.1)*.18,.05);set(o,{nod:.05,look:sin(t*.5)*.1})},
 pool(o,t){const k=sin(t*1.4);arms(o,1.35,.15,.1,.25+k*.22,1.35,.2);set(o,{lean:.85,nod:-.55,lP:.75,lK:.25,rP:.72,rK:.45})},
 play(o,t){arms(o,.62+sin(t*7)*.04,1.0,.2,.62+cos(t*9)*.05,1.0,.2);set(o,{lean:.12,nod:.12,side:sin(t*2.2)*.06})},
 dance(o,t,p){const b=t*6.2+p,s=sin(b*.5);arms(o,1.1+sin(b)*.7,1.2,.1,1.1-sin(b)*.7,1.2,.1,.45,.45);set(o,{drop:-abs(sin(b))*.05,twist:s*.35,side:s*.12,nod:abs(sin(b))*.14,lP:.25*max(0,s),lK:.55*max(0,s),rP:.25*max(0,-s),rK:.55*max(0,-s)})},
 sing(o,t){arms(o,.9+sin(t*1.4)*.7,.5,-.1,.80,1.95,.55,.4,.1);set(o,{twist:sin(t*1.1)*.2,nod:-.08,side:sin(t*2.2)*.07})},
 guitar(o,t){arms(o,.55,1.35,-.15,.12,1.25+sin(t*9)*.09,.95,.35,.18);set(o,{nod:.18,side:sin(t*2.1)*.05,lean:-.04})},
 run(o,t,p){run(o,t*9.2+p,1)},
 // Marching on the spot, as they have seen it done: knees very high, arms straight, all together.
 march(o,t){const s=sin(t*5.2),u=max(0,s),v=max(0,-s);arms(o,-s*.75,.05,.02,s*.75,.05,.02);set(o,{lP:u*1.35,rP:v*1.35,lK:u*1.4,rK:v*1.4,drop:-.01,nod:-.08})},
 lift(o,t){const k=.5+.5*sin(t*1.5);arms(o,.5+k*2.35,1.9-k*1.75,0,.5+k*2.35,1.9-k*1.75,0,.18,.18);set(o,{lP:.12,lK:.2*(1-k),rP:-.10,rK:.2*(1-k)})},
 curl(o,t){const a=.2+1.7*(.5+.5*sin(t*1.8)),b=.2+1.7*(.5-.5*sin(t*1.8));arms(o,.05,a,0,.05,b,0)},
 yoga(o,t,p){const c=(t*.09+p)%3|0;if(c===0){arms(o,3.0,.05,0,3.0,.05,0,.12,.12);set(o,{rR:.75,rP:.5,rK:2.0})}else if(c===1){arms(o,0,.03,0,0,.03,0,1.5,1.5);set(o,{lP:.95,lK:.95,rP:-.62,rK:.05,drop:-.28})}else{arms(o,2.75,.05,0,2.75,.05,0,.2,.2);set(o,{lean:.0,drop:-.22,lP:.75,rP:.75,lK:1.35,rK:1.35})}},
 kneel(o,t){arms(o,.8+sin(t*2)*.3,.7,.2,.7+cos(t*2.4)*.3,.8,.2);squat(o,1.45);set(o,{lean:.30,nod:.35})},
 play2(o,t,p){const b=t*4+p;arms(o,1.6+sin(b)*1.1,.4,0,1.6-sin(b)*1.1,.4,0,.5,.5);set(o,{drop:max(0,sin(b*1.4))*.16,twist:sin(b*.4)*.6,lK:.25,rK:.25,lP:.15,rP:.15})},
 eatStand(o,t){const k=max(0,sin(t*1.1));arms(o,.3,1.1,.3,.45+k*.45,1.35+k*.7,.35);set(o,{nod:.12})},
 drinkup(o,t){const k=max(0,sin(t*.7));arms(o,.05,.3,.1,.45+k*.65,1.35+k*.65,.35);set(o,{nod:-.1*k})},
 sweep(o,t){const s=sin(t*2.4);arms(o,.75+s*.15,.7,.45,.55+s*.2,1.0,.55);set(o,{lean:.2,nod:.42,twist:s*.35})},
 wave(o,t){arms(o,.03,.18,.1,2.55,.5+sin(t*9)*.35,-.2,.1,.35);set(o,{nod:-.03})},
 cheer(o,t){arms(o,2.8,.3+sin(t*8)*.2,0,2.8,.3-sin(t*8)*.2,0,.25,.25)},
 // They have seen applause in films. The hands do not always meet in the same place.
 clap(o,t,p){const k=abs(sin(t*(8+p%3)+p)),h=(p%5)*.12;arms(o,.95+h,.95,.62-k*.42,.95+h,.95,.62-k*.42);set(o,{nod:-.05+sin(t*2+p)*.05,side:sin(t*1.6+p)*.03})},
 listen(o,t,p){const q=p%4;q<1?arms(o,.30,.9,1.1,.30,.9,1.1):q<2?arms(o,-.42,.55,.75,-.42,.55,.75,.02,.02):arms(o,.05,.25,.1,.05,.25,.1);set(o,{nod:-.14+max(0,sin(t*.5+p)-.8)*.9,look:sin(t*.27+p)*.10,side:sin(t*.45+p)*.03})},
 // t is the angle of the pedals here, not time.
 cycle(o,a){arms(o,1.30,.20,.05,1.30,.20,.05,.02,.02);const l=legs(a),r=legs(a+Math.PI);set(o,{lean:.55,nod:-.38,lP:l.hip,lK:l.knee,rP:r.hip,rK:r.knee,lR:.02,rR:.02})},
 // On a motorbike. p: how far the front wheel is up; the rider leans forward against it.
 ride(o,t,p){arms(o,1.18,.30,.10,1.18,.30,.10,.10,.10);set(o,{lean:.52+p*.5,nod:-.40-p*.3,lP:1.62,rP:1.62,lK:1.72,rK:1.72,lR:.20,rR:.20})},
 perch(o,t,p){arms(o,.92,.55,.06,.92,.55,.06,.10,.10);set(o,{lean:.06+p*.5,nod:-.04-p*.3,lP:1.30,rP:1.30,lK:1.32,rK:1.32,lR:.10,rR:.10})},
 // seated
 sit(o,t){sit(o);arms(o,.45,.95,.25,.45,.95,.25);set(o,{look:sin(t*.3)*.25})},
 tv(o,t){sit(o,1.35);arms(o,.30,.85,.35,.30,.8,.35);set(o,{lean:-.18,nod:.12,look:sin(t*.15)*.06})},
 read(o,t){sit(o);arms(o,.62,1.35,.45,.62,1.35,.45);set(o,{nod:.42,lean:-.04,look:sin(t*.9)*.08})},
 phoneSit(o,t){sit(o);arms(o,.4,.9,.35,.60,1.45,.45);set(o,{nod:.45,lean:.06})},
 chatSit(o,t){sit(o);const g=max(0,sin(t*.8));arms(o,.45+g*.35*abs(sin(t*2)),1.0,.2,.45,.95,.3);set(o,{look:.45+sin(t*.6)*.15,nod:sin(t*2.2)*.06})},
 type(o,t){sit(o);arms(o,.62+sin(t*11)*.018,1.0,.16,.62+cos(t*13)*.018,1.0,.16);set(o,{nod:.10,look:sin(t*.23)*.12,lean:.03})},
 type2(o,t){ACT.type(o,t)},
 write(o,t){sit(o);arms(o,.75,1.05,.45,.72+sin(t*5)*.02,1.05+sin(t*3)*.03,.25);set(o,{nod:.42+.25*(sin(t*.3)>.6?-1:0),lean:.16})},
 meet(o,t,p){sit(o);const g=max(0,sin(t*.45+p));arms(o,.60+g*.4*abs(sin(t*2)),1.05,.35,.55,1.1,.4);set(o,{look:sin(t*.37+p)*.5,nod:sin(t*1.7)*.05})},
 eat(o,t){sit(o);const k=max(0,sin(t*1.15));arms(o,.62,1.05,.3,.62+k*.18,1.05+k*1.05,.30+k*.1);set(o,{nod:.26-k*.12,lean:.12,look:sin(t*.33)*.3})},
 drink(o,t){sit(o);const k=max(0,sin(t*.75)-.35)*1.5;arms(o,.55,1.0,.35,.58+k*.25,1.05+k*1.0,.30);set(o,{nod:.05-k*.12,look:sin(t*.41)*.35})},
 wait(o,t){sit(o);arms(o,.42,.95,.45,.42,.95,.45);set(o,{look:sin(t*.27)*.5,nod:.06})},
 watch(o,t,p){sit(o);arms(o,.42,.95,.45,.42,.95,.45);const k=sin(t*.21+p)>.86;if(k)arms(o,.85,1.2,.75+sin(t*14)*.2,.85,1.2,.75+sin(t*14)*.2)},
 drum(o,t){sit(o,1.2);arms(o,.72+sin(t*12)*.25,1.05,.12,.72+cos(t*6)*.3,1.05,.12,.2,.2);set(o,{nod:abs(sin(t*6))*.12})},
 piano(o,t){sit(o);arms(o,.62+sin(t*5)*.05,1.0,-.1+sin(t*1.1)*.25,.62+cos(t*6)*.05,1.0,-.1+cos(t*.9)*.25);set(o,{lean:.10+sin(t*1.4)*.05,nod:.2})},
 swing(o,t){sit(o,1.2+sin(t*2)*.5);arms(o,1.25,1.0,-.1,1.25,1.0,-.1);set(o,{lean:sin(t*2)*-.2})},
 flinch(o,t){arms(o,.75,1.3,.7,.45,1.5,.9,.25,.3);set(o,{lean:-.24,twist:.38,nod:.28,drop:-.05,lP:.30,lK:.42,rP:-.22,rK:.20})},
 down(o,t,p){const a=sin(p)*.35;arms(o,.25+a,.35,.2,.15-a,.5,.1,.95+a*.5,.75-a*.5);set(o,{lie:1,look:.35*Math.sign(a||1),lP:.10+a*.3,lK:.35,rK:.12,lR:.22,rR:.18})},
 sleep(o,t){arms(o,.05,.6,.7,.05,.25,.2);set(o,{lie:1,look:.25,lK:.12,rK:.05,lean:sin(t*1.1)*.012})}
};
// up: 0 for the rifle held low across the body, 1 for the shoulder. The chest turns with it, so that both hands reach.
// Both hands under a box, held in front.
export const towArms=o=>{arms(o,-.32,.28,.12,-.32,.28,.12);o[J.lean]+=.10};
// What people carry in a parade.
export const propArms=(o,k,t)=>{const s=sin(t*10.05);k==='drum'?arms(o,.66+s*.10,1.02,.10,.66-s*.10,1.02,.10):k==='bass'?arms(o,.50+s*.16,1.15,-.30,.50-s*.16,1.15,-.30,.35,.35):k==='horn'?arms(o,1.05,1.05,.45,1.15,1.10,.40):k==='flute'?arms(o,1.05,1.30,.55,1.15,1.35,-.15):k==='baton'?arms(o,.05,.6,.3,1.5+s*.35,.7,.1):k==='rope'?arms(o,2.1,.5,.25,1.9,.7,.25):k==='sign'?arms(o,.75,1.55,.5,1.15,1.25,.35):arms(o,.05,.25,.1,1.25,1.0,.1)};
export const carryArms=o=>arms(o,.62,1.05,-.02,.62,1.05,-.02);
export const boundArms=o=>arms(o,-.42,.55,.75,-.42,.55,.75,.02,.02);
export function soldierArms(o,up){if(up){arms(o,1.42,.12,1.15,.58,1.83,.63,-.21,.51);set(o,{twist:-.55,look:.52,nod:.05,side:0})}else{arms(o,.76,.07,1.2,-.17,1.58,.32,-.16,.09);set(o,{twist:-.08})}}
export function walk(o,ph,k){ // k: 0 slow stroll .. 1 brisk
 const s=sin(ph),c=cos(ph),a=.40+k*.12;arms(o,-s*a*.75,.22+max(0,-s)*.25,.12,s*a*.75,.22+max(0,s)*.25,.12);
 set(o,{lP:s*a+.02,rP:-s*a+.02,lK:.10+max(0,c)*(.78+k*.1),rK:.10+max(0,-c)*(.78+k*.1),drop:-.022-abs(s)*.028,twist:-s*.09,side:c*.02,lean:.03+k*.03,nod:-.02});
}
export function run(o,ph,k){const s=sin(ph),c=cos(ph);arms(o,-s*.85,1.45,.25,s*.85,1.45,.25);set(o,{lP:.22+s*.80,rP:.22-s*.80,lK:.35+max(0,c)*1.45,rK:.35+max(0,-c)*1.45,drop:-.05+abs(c)*.05,twist:-s*.16,lean:.16*k})}
export function pose(o,name,t,phase){o.fill(0);(ACT[name]||ACT.idle)(o,t,phase)}
