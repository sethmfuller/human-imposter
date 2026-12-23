// The first minutes: one idea at a time, when it is needed, and wardens who are not at their best yet.
// Pure: LESSONS, pick(), ease(). Lessons shows them, one after the other.
// when: whether this is the moment for it. done: the player has got it. s: {mission, progress, walked, person, watch, suspicion, exposed, chasing}.
export const LESSONS=[
 {id:'chase',urgent:true,text:'They know! Run round a corner or into a building, or press E at a dumpster to hide. Out of everybody\'s sight for a few seconds, you are forgotten.',touch:'They know! Run round a corner or into a building, or tap Interact at a dumpster to hide. Out of everybody\'s sight for a few seconds, you are forgotten.',when:s=>s.exposed,done:s=>!s.exposed},
 {id:'walk',text:'W A S D to walk, the mouse to look around. Follow the marker down to the city.',touch:'Walk with the left circle, drag to look around. Follow the marker down to the city.',when:s=>s.mission==='words',done:s=>s.walked>15},
 {id:'talk',text:'Go up to somebody and press E to talk. They will think you are one of them.',touch:'Go up to somebody and tap Interact to talk. They will think you are one of them.',when:s=>s.mission==='words'&&s.person,done:s=>s.progress>0||s.mission!=='words'},
 {id:'eyes',text:'That bar is how suspicious they are. Walk, keep your hands empty and do not stand too close. It sinks by itself.',when:s=>s.suspicion>14&&s.watch>0&&!s.exposed,done:s=>s.suspicion<4},
 {id:'gaze',text:'Stop a few steps away and keep somebody in the middle of the view until you have noted what they do.',when:s=>s.mission==='watching',done:s=>s.progress>0||s.mission!=='watching'},
 {id:'customs',text:'Residents mention their customs when you talk to them. J opens your notebook, where they are written down.',touch:'Residents mention their customs when you talk to them. They are written down in your notebook.',when:s=>s.mission==='manners',done:s=>s.mission!=='manners'},
 {id:'mimic',text:'Stand near somebody who is busy, let go of the other keys and hold Q.',touch:'Stand near somebody who is busy and hold the Mimic button.',when:s=>s.mission==='mimic',done:s=>s.progress>1||s.mission!=='mimic'},
 {id:'search',text:'The marker shows where to search. Press E there and stay close, while nobody looks. If they do, wait or mimic.',touch:'The marker shows where to search. Tap Interact there and stay close, while nobody looks. If they do, wait or mimic.',when:s=>s.mission==='shelf',done:s=>s.mission!=='shelf'},
 {id:'throw',text:'Small things can be picked up with E. Hold the mouse button and let go to throw. Glass breaks, and wardens go to see what that was.',touch:'Small things can be picked up with Interact. Hold Throw and let go. Glass breaks, and wardens go to see what that was.',when:s=>s.small&&s.mission!=='words'&&!s.exposed,done:s=>!!s.threw},
 {id:'friends',text:'They have names, homes and jobs, and they remember you. J shows whom you know. Friends look the other way. Somebody you hurt will tell their family.',touch:'They have names, homes and jobs, and they remember you. Your notebook shows whom you know. Friends look the other way. Somebody you hurt will tell their family.',when:s=>s.friends>2&&s.mission!=='words'&&!s.exposed,done:s=>false},
 {id:'deliver',text:'A board beside a bakery, warehouse or factory: press E there to drive a van to the shops that have run low. They will like you for it.',touch:'A board beside a bakery, warehouse or factory: tap Interact there to drive a van to the shops that have run low. They will like you for it.',when:s=>s.board&&!s.exposed&&s.mission!=='words',done:s=>false},
 {id:'squad',text:'Your soldiers do what you say. Z: follow me. X: hold here. V: attack what is in the middle of the view. Walk with them in the open, and everybody knows.',touch:'Your soldiers do what you say: use the three buttons under their names. Walk with them in the open, and everybody knows.',when:s=>s.squad,done:s=>s.squad===false},
 {id:'wounded',text:'A soldier is down, not dead. Stand beside them and press E before the time runs out, or a warden takes them to prison.',touch:'A soldier is down, not dead. Stand beside them and tap Interact before the time runs out, or a warden takes them to prison.',when:s=>s.wounded,done:s=>s.wounded===false},
 {id:'command',text:'You have more than one squad now. B: choose which one listens. M: see the city from above and send squads with a click, while time crawls.',touch:'You have more than one squad now. Tap a name to choose which one listens. Command view shows the city from above: tap to send them.',when:s=>s.teams>1,done:s=>s.commanding},
 {id:'signal',text:'You are at war. The panel on the left shows the five places and who holds them. Send squads from there, or go yourself. The reserve replaces whoever falls.',touch:'You are at war. The panel on the left shows the five places and who holds them. Tap to send squads there, or go yourself.',when:s=>s.war,done:s=>s.taken>0,urgent:true},
 {id:'guards',text:'They come back for what you hold. Go there, send a squad, or leave two troopers on guard. If it goes badly, call a retreat before nobody is left.',touch:'They come back for what you hold. Go there, send a squad, or leave two troopers on guard. If it goes badly, call a retreat before nobody is left.',when:s=>s.attacked,done:s=>s.guarded>0,urgent:true},
 {id:'ship',text:'That ship is yours. Press E to beam up. Later, K calls it to you wherever there is open sky.',touch:'That ship is yours. Tap Interact to beam up. Later you can call it from the pause menu.',when:s=>s.ship,done:s=>s.flying},
 {id:'giant',text:'That is Upper Management. When he stands still, walk up to one of his feet and press E. W climbs. Hold Space when he feels you.',touch:'That is Upper Management. When he stands still, walk up to one of his feet and tap Interact. Hold Jump when he feels you.',when:s=>s.giant,done:s=>s.aboard},
 {id:'govern',text:'The city is yours. The mayor’s desk in City Hall is where you sign decrees. Keep the unrest low.',touch:'The city is yours. The mayor’s desk in City Hall is where you sign decrees. Keep the unrest low.',when:s=>s.won,done:s=>s.signed>0}
];
// What to teach now: danger first, then in order.
export const pick=(taught,s)=>LESSONS.find(l=>!taught.includes(l.id)&&l.when(s)&&!l.done(s))||null;
// How much easier the first missions are. rate: of suspicion gained; squad: wardens in a chase; wave: seconds between more; hide: seconds out of sight to lose them; armed: whether they shoot and come by car.
const START=[{rate:.45,squad:2,wave:45,hide:4,armed:false},{rate:.55,squad:2,wave:40,hide:5,armed:false},{rate:.65,squad:3,wave:32,hide:6,armed:false},{rate:.8,squad:3,wave:26,hide:7,armed:true},{rate:.9,squad:4,wave:22,hide:7,armed:true}],FULL={rate:1,squad:5,wave:18,hide:8,armed:true};
export const ease=mission=>START[mission]||FULL;
export const SHOWN=14,READ=5,PAUSE=2.5; // seconds a lesson stays at most, before it counts as read, and between two
export class Lessons{
 // taught: the list in the story save. show(text or null).
 constructor(taught,show){this.taught=taught;this.show=show;this.now=null;this.t=0;this.rest=1}
 update(dt,s){
  const l=this.now;this.t+=dt;
  if(l){const danger=!l.urgent&&s.exposed;if(!l.done(s)&&this.t<SHOWN&&!danger)return false;this.now=null;this.rest=danger?0:PAUSE;this.show(null);if(l.done(s)||this.t>=READ){this.taught.push(l.id);return true}return false}
  const n=pick(this.taught,s);if((this.rest-=dt)>0&&!n?.urgent||!n)return false;this.now=n;this.t=0;this.show(n);return false
 }
}
