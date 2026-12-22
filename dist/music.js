// Music that follows suspicion. It is not a recording: the notes are worked out here and played by oscillators, so it is entirely our own.
// Calm, it is a slow tune on something like a thumb piano. As people start to stare a bass joins in, then ticking, and the chords sour. A chase has its own recorded loop, so the music leaves then.
// Pure: mix(), chordAt(), score(). Music plays it.
const step=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const BPM=84,STEPS=16; // sixteenths in a bar
// How loud each part is at a suspicion of 0 to 100.
export function mix(v,exposed=false){if(exposed)return{pad:0,tune:0,bass:0,tick:0,sour:0};return{pad:.8-step(60,95,v)*.35,tune:1-step(30,62,v)*.85,bass:step(18,50,v),tick:step(48,72,v),sour:step(70,95,v)}}
// Semitones above the A below middle C. Each chord has a darker sister for when people are staring.
const CALM=[[0,4,7,11],[-3,0,4,7],[5,9,12,16],[7,11,14,17]],DARK=[[0,3,7,10],[-4,0,3,8],[5,8,12,15],[7,8,14,17]];
export const chordAt=(bar,v)=>(v>42?DARK:CALM)[((bar%4)+4)%4];
const noise=n=>{n=Math.imul(n^n>>>15,2246822519);n=Math.imul(n^n>>>13,3266489917);return((n^n>>>16)>>>0)/4294967296};
// What starts at this sixteenth: [part, semitones, length in sixteenths, loudness].
export function score(at,v){
 const bar=Math.floor(at/STEPS),i=at%STEPS,c=chordAt(bar,v),r=noise(at*7+3),out=[];
 if(i===0)for(const n of c)out.push(['pad',n,STEPS+2,.25]);
 // The tune rests every fourth bar, and always starts its phrase again after eight, so it can be recognised.
 if(bar%4!==3&&i%2===0&&noise((at%(STEPS*8))*13+5)<(i%4===0?.62:.34))out.push(['tune',c[Math.floor(noise((at%(STEPS*8))*31+1)*c.length)]+12,5,.6+r*.4]);
 if(i%4===0||i===10&&v>45)out.push(['bass',c[0]-24,i%8?2:3,i?.7:1]);
 if(i%2===0||v>75)out.push(['tick',0,1,i%4===2?1:.5]);
 if(i===4||i===12)out.push(['sour',c[0]+13,6,.6]);
 return out
}
const KEY='human-imposter-music-v1',AHEAD=.35;
export class Music{
 constructor(){this.volume=.6;try{const v=JSON.parse(localStorage.getItem(KEY));if(typeof v==='number'&&v>=0&&v<=1)this.volume=v}catch{}this.at=0;this.v=0}
 set(v){this.volume=v;try{localStorage.setItem(KEY,JSON.stringify(v))}catch{}}
 build(c){
  this.ctx=c;this.out=c.createGain();this.out.gain.value=0;this.out.connect(c.destination);this.parts={};
  for(const[k,type,f]of[['pad','lowpass',900],['tune','lowpass',2600],['bass','lowpass',420],['tick','highpass',6500],['sour','bandpass',1100]]){const g=c.createGain(),w=c.createBiquadFilter();w.type=type;w.frequency.value=f;g.gain.value=0;w.connect(g).connect(this.out);this.parts[k]={g,w}}
  const n=c.sampleRate*.05|0,b=this.hiss=c.createBuffer(1,n,c.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*Math.exp(-i/(n*.18));this.next=c.currentTime+.1
 }
 // One envelope around one or two voices.
 note(part,semi,len,vol,t){
  const c=this.ctx,to=this.parts[part].w,g=c.createGain(),beat=60/BPM/4,long=len*beat;g.connect(to);
  if(part==='tick'){const s=c.createBufferSource();s.buffer=this.hiss;g.gain.value=vol*.10;s.connect(g);s.start(t);return}
  const[wave,peak,rise]={pad:['triangle',.055,.5],tune:['sine',.13,.006],bass:['triangle',.20,.012],sour:['sawtooth',.018,.12]}[part],f=220*2**(semi/12);
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak*vol,t+rise);if(part==='tune')g.gain.exponentialRampToValueAtTime(.0001,t+long);else{g.gain.setValueAtTime(peak*vol,t+Math.max(rise,long*.6));g.gain.linearRampToValueAtTime(.0001,t+long)}
  for(const[k,a]of part==='tune'?[[1,1],[3.98,.18]]:[[1,1],[1.004,.6]]){const o=c.createOscillator(),q=c.createGain();o.type=wave;o.frequency.value=f*k;q.gain.value=a;o.connect(q).connect(g);o.start(t);o.stop(t+long+.05)}
 }
 // quiet: paused, or music has no place here. Call every frame.
 update(ctx,{suspicion=0,exposed=false,quiet=false}){
  if(!ctx||ctx.state!=='running')return;if(!this.ctx)this.build(ctx);const t=ctx.currentTime,off=quiet||!this.volume,dt=Math.min(1,t-(this.last??t));this.last=t;
  this.out.gain.setTargetAtTime(off?0:this.volume,t,off?.25:.8);if(this.next<t)this.next=t+.05;if(off)return;
  // Suspicion jumps; the music gets there within a few seconds.
  this.v+=(suspicion-this.v)*(1-Math.exp(-dt/1.6));this.levels=mix(this.v,exposed);for(const k in this.parts)this.parts[k].g.gain.setTargetAtTime(this.levels[k],t,exposed?.2:.9);
  while(this.next<t+AHEAD){for(const[p,s,l,vol]of score(this.at,this.v))if(this.levels[p]>.02)this.note(p,s,l,vol,this.next);this.next+=60/BPM/4;this.at++}
 }
}
