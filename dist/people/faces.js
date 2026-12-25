// Faces: where eyes look, what a face says about its owner, and which shape lips have for each vowel. The shaders of resident.js move skin, lids and pupils by it.
// gaze(), saccade(), MIENS, mien(), blend() and lips() are pure and tested in tests/. Faces decides who looks at whom, through E, the engine helpers from game.js.
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// smile: corners of the mouth up (1) or down (-1). brow: raised or lowered. worry: inner ends of the brows up; below zero they frown. lid, low: how far the upper and the lower lid cover the eye. pupil: how wide.
export const MIENS={
 calm:{smile:0,brow:0,worry:0,lid:0,low:0,pupil:1},
 happy:{smile:.8,brow:.25,worry:.1,lid:0,low:.20,pupil:1.2},
 glad:{smile:1,brow:.55,worry:.15,lid:0,low:.28,pupil:1.3},
 polite:{smile:.35,brow:.1,worry:0,lid:0,low:.06,pupil:1},
 cold:{smile:-.35,brow:-.35,worry:-.3,lid:.22,low:.08,pupil:.85},
 angry:{smile:-.8,brow:-.8,worry:-1,lid:.24,low:.20,pupil:.7},
 wary:{smile:-.25,brow:.1,worry:-.45,lid:.26,low:.18,pupil:.75},
 afraid:{smile:-.7,brow:1,worry:.9,lid:0,low:0,pupil:.5},
 hurt:{smile:-.9,brow:-.3,worry:1,lid:.5,low:.35,pupil:.8},
 sad:{smile:-.7,brow:.1,worry:1,lid:.25,low:.05,pupil:1.1},
 curious:{smile:.1,brow:.8,worry:.1,lid:0,low:0,pupil:1.25},
 busy:{smile:-.1,brow:-.3,worry:-.25,lid:.14,low:.05,pupil:.95},
 sleepy:{smile:0,brow:-.1,worry:.2,lid:.5,low:0,pupil:1.1}};
const ACTS={clap:'glad',cheer:'glad',dance:'happy',sing:'happy',wave:'happy',play:'happy',play2:'happy',swing:'glad',drink:'happy',drinkup:'polite',eat:'polite',cough:'hurt',lift:'hurt',curl:'busy',type:'busy',type2:'busy',write:'busy',read:'busy',operate:'busy',nurse:'busy',photo:'curious',look:'curious',browse:'curious',point:'curious',flinch:'afraid',guard:'cold',listen:'polite',yoga:'sleepy',chat:'polite',chatSit:'polite'};
// What the face of somebody shows. mood: what they think of the player (bonds.js); watched: whether they look at the player; doubt: how suspicious the player is, 0 to 1.
export function mien(p,mood='none',watched=false,doubt=0){
 if(p.mien)return p.mien;if(p.state==='down')return'hurt';if(p.fear>0||p.trapped)return'afraid';if(p.warden)return p.state==='hunt'?'angry':'cold';if(p.role2==='help')return'sad';if(p.cross)return'angry';if(p.sight)return'curious';
 if(watched){if(mood==='enemy')return'angry';if(doubt>.55)return'wary';if(mood==='friend')return'glad';if(mood==='warm')return'happy';if(mood==='cold')return'cold';if(p.talk>0)return'polite'}
 return ACTS[p.act]||'calm'
}
// Moves a face towards another one. Faces change quickly, but not at once.
export function blend(face,to,dt,rate=7){const k=1-Math.exp(-rate*dt);for(const n in to)face[n]+=(to[n]-face[n])*k;return face}
// Where a point is, seen from the eyes of somebody who faces `yaw`: how far to the left and how far up they have to look.
export const gaze=(x,y,z,yaw)=>[wrap(Math.atan2(x,z)-yaw),Math.atan2(y,Math.hypot(x,z))];
// Eyes never rest: every second or two they jump a little, each pair at its own times.
export function saccade(t,seed=0){const f=t*.9+seed*17.3,n=Math.floor(f),h=k=>{const v=Math.sin(n*127.1+seed*311.7+k*74.7)*43758.5453;return v-Math.floor(v)},jump=h(0)>.55;return jump&&f-n<.35+h(3)*.6?[(h(1)-.5)*.9,(h(2)-.6)*.3]:[(h(1)-.5)*.08,(h(2)-.5)*.05]}
// How round (1) or wide (-1) the lips are for what is being said, from the notes of voices.js.
const ROUND={a:-.1,e:-.45,i:-.8,o:.8,u:1,y:.65};
export function lips(u,t){for(const n of u.notes)if(t>=n.t&&t<n.t+n.len){const k=clamp((t-n.t)/.05)*clamp((n.t+n.len-t)/.04);return ROUND[n.v]*k}return 0}
const SEE=7,TURN=.62,EYES=.75; // metres in which somebody notices the player; how far heads turn and eyes roll, in radians
export class Faces{
 constructor(E){this.E=E;this.out={}}
 // Whom somebody looks at: [x, y, z] or nothing.
 at(p,t){
  const E=this.E,pl=E.player;if(p.state==='down'||p.act==='sleep')return null;if(p.mien&&p.eyes)return p.eyes;
  if(p.sight&&p.sight.x!==undefined)return[p.sight.x,.6,p.sight.z];
  // In a conversation, at each other, but for a glance at whoever is listening.
  if(p.chat?.i>=0&&Math.sin(t*.5+p.seed*7)<.9){const q=p.chat.a===p?p.chat.b:p.chat.a;return[q.x,q.y+1.55*(q.scale||1),q.z]}
  if(E.flight?.on||E.rides?.hidden(p.x,p.y+1.4,p.z))return null;const x=pl.x-p.x,z=pl.z-p.z,d=Math.hypot(x,z);if(d>SEE||Math.abs(pl.y-p.y)>2.5)return null;const[a]=gaze(x,0,z,p.yaw);if(Math.abs(a)>1.45)return null;
  // Whoever talks to the player looks at them. Others look now and then, and more often the closer, and the stranger, the player is.
  const doubt=this.doubt(),n=Math.sin(t*.37+p.seed*9)+Math.sin(t*.61+p.seed*4)*.7,keen=p.talk>0||p.warden||p.state==='hunt'?9:(d<2.6?1.1:.1)+doubt*2.2-(p.room&&p.act!=='serve'?.25:0);
  return n<keen?[pl.x,pl.y+(E.getVehicle?.()?1.1:1.62),pl.z]:null
 }
 doubt(){const c=this.E.cover;return c?.story?clamp((c.cover.exposed?100:c.cover.value)/100):0}
 // Before the body is posed: the head turns part of the way. o: the angles of the pose, J: their names.
 turn(p,o,J,t,d,moving){
  const F=p.looks||={smile:0,brow:0,worry:0,lid:0,low:0,pupil:1,x:0,y:0,a:0,n:0,at:null};if(d>16||p.six||p.soldier||p.mayor){F.at=null;return}
  const q=F.at=this.at(p,t);let a=0,n=0;if(q){const g=gaze(q[0]-p.x,q[1]-p.y-1.56*(p.scale||1),q[2]-p.z,p.yaw);a=clamp(g[0],-1.3,1.3);n=g[1]}
  F.a=a;F.n=n;if(q&&p.act!=='cycle'&&!p.rag){o[J.look]=(moving?.35:.15)*o[J.look]+clamp(a*.72,-TURN,TURN);o[J.nod]=o[J.nod]*.4-clamp(n*.6,-.35,.35)}
 }
 // What the shaders need. look, nod: how the head is turned now.
 of(p,t,dt,d,look=0,nod=0){
  if(d>16||p.six||p.soldier||p.mayor)return null;const F=p.looks;if(!F)return null;const E=this.E,q=F.at,mood=p.who&&E.town?E.town.bonds.mood(p.who.id):'none';
  blend(F,MIENS[mien(p,mood,!!q,this.doubt())]||MIENS.calm,dt);const s=saccade(t,p.seed),x=q?clamp(F.a-look,-EYES,EYES)+s[0]*.15:s[0],y=q?clamp(F.n+nod,-.5,.5):s[1],k=1-Math.exp(-28*dt);F.x+=(x-F.x)*k;F.y+=(y-F.y)*k;
  F.round=p.voice?lips(p.voice.u,t-p.voice.t0):0;return F
 }
}
