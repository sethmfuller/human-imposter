import test from 'node:test';
import assert from 'node:assert/strict';
import {Cover,OFFENCES,shuffled} from '../dist/infiltration.js';
import {CUSTOMS,MISSIONS,missionAt,alienName,LINES} from '../dist/culture.js';
import {USES,assignUse} from '../dist/purposes.js';

const run=(c,s,...a)=>{let r=null;for(let t=0;t<s;t+=.1)r=c.tick(.1,...a)||r;return r};
test('offences only count when somebody is watching',()=>{const c=new Cover();run(c,20,0,['run']);assert.equal(c.value,0);run(c,3,2,['run']);assert.ok(c.value>10)});
test('running in plain sight takes several seconds to expose you',()=>{const c=new Cover();run(c,4,1,['run']);assert.equal(c.exposed,false);run(c,20,1,['run']);assert.equal(c.exposed,true)});
test('suspicion fades, and mimicry speeds it up',()=>{const a=new Cover(50),b=new Cover(50);run(a,5,1);run(b,5,1,[],true);assert.ok(a.value<50);assert.ok(b.value<a.value-20)});
test('hiding ends a chase, being seen restarts the countdown',()=>{const c=new Cover();c.add(100);assert.ok(c.exposed);assert.equal(run(c,6,0),null);run(c,.2,1);assert.equal(run(c,6,0),null);assert.equal(run(c,3,0),'escaped');assert.equal(c.exposed,false);assert.equal(c.value,45)});
test('one-off offences need a witness',()=>{const c=new Cover();c.hit('destroy',0);assert.equal(c.value,0);c.hit('destroy',1);assert.equal(c.value,OFFENCES.destroy.hit)});
test('suspicion stays within 0 and 100',()=>{const c=new Cover();c.add(-50);assert.equal(c.value,0);c.add(900);assert.equal(c.value,100)});
test('customs are complete and unique',()=>{assert.equal(new Set(CUSTOMS.map(c=>c.id)).size,CUSTOMS.length);for(const c of CUSTOMS){assert.ok(c.hint&&c.note&&c.ask);assert.equal(new Set(c.options).size,3)}});
test('shuffling keeps every answer',()=>assert.deepEqual(shuffled(['a','b','c']).sort(),['a','b','c']));
test('every mission can be finished',()=>{
 const placed=new Set();for(let x=-20;x<20;x++)for(let z=-20;z<20;z++)for(const kind of['loft','glass','garden','industrial','color','stone'])for(let i=0;i<2;i++){const b={};assignUse(b,i,x,z,kind,(a,c,s=1)=>(Math.imul(a,73856093)^Math.imul(c,19349663)^s)>>>0);placed.add(b.use)}
 for(let i=0;i<MISSIONS.length+48;i++){const m=missionAt(i);assert.ok(m.title&&m.brief,'mission '+i);if(m.kind==='intel'){assert.ok(USES[m.use],m.use);assert.ok(placed.has(m.use),m.use+' is never built')}else if(m.kind!=='choice')assert.ok(m.n>0)}});
test('assignments are repeatable',()=>assert.deepEqual(missionAt(40),missionAt(40)));
test('residents have alien names and something to say',()=>{assert.match(alienName(),/^\w+ \w+$/);for(const k in LINES)assert.ok(LINES[k].length&&LINES[k].every(Boolean),k)});
