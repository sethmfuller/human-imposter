// Plays the first minutes of the game in a real browser: npm run smoke. Needs Playwright with Chromium; see CLAUDE.md.
// SHOT=file.png saves a picture at the end, or when a step fails.
import {spawn} from 'node:child_process';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright'),PORT=process.env.PORT||8123,url=`http://127.0.0.1:${PORT}/#dev`,STORY='human-imposter-story-v1';
const server=spawn(process.execPath,[fileURLToPath(new URL('../../server.mjs',import.meta.url))],{env:{...process.env,PORT},stdio:'ignore'});
let browser,page,code=0;const errors=[];
async function step(name,fn){const t=Date.now();await fn();assert.deepEqual(errors,[],'errors in the page');console.log(`ok   ${name} (${((Date.now()-t)/1000).toFixed(1)} s)`)}
// Drawing without a graphics card takes most of the time, so only one frame in twelve is drawn, on Low quality. The game itself runs in all of them.
function thin(){let n=0;const raf=requestAnimationFrame;requestAnimationFrame=f=>raf.call(window,t=>{n++;f(t)});const wait=setInterval(()=>{if(!window.dev)return;clearInterval(wait);const q=document.querySelector('#quality'),r=dev.renderer,draw=r.render;q.value='low';q.onchange();r.render=function(...a){if(n%12===0)return draw.apply(this,a)}},5)}
async function open(again=false){/* going to the same address with a # does not load it again */await(again?page.reload():page.goto(url));await page.waitForFunction(()=>window.dev&&window.imposter.loadedBlocks>4,null,{timeout:120000})}
const story=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),STORY);
try{
 for(let i=0;;i++)try{await fetch(url);break}catch(e){if(i>50)throw e;await new Promise(r=>setTimeout(r,100))}
 browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});page=await browser.newPage({viewport:{width:400,height:250}});await page.addInitScript(thin);page.setDefaultTimeout(40000);
 page.on('pageerror',e=>errors.push(e.stack||e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
 await step('loads',open);
 await step('starts the story',async()=>{await page.evaluate(()=>document.querySelector('#playBtn').click());await page.waitForFunction(()=>dev.cover.story);assert.equal(await page.evaluate(()=>dev.cover.mission.id),'words')});
 await step('walks',async()=>{const at=()=>page.evaluate(()=>({...imposter.position})),a=await at();await page.evaluate(()=>dev.keys.add('KeyW'));await page.waitForFunction(({x,z})=>Math.hypot(imposter.position.x-x,imposter.position.z-z)>1.5,a);await page.evaluate(()=>dev.keys.delete('KeyW'))});
 await step('fills the city with people and traffic',async()=>{await page.evaluate(()=>{dev.time(10);dev.go(19.4,12,0,.16)});await page.waitForFunction(()=>imposter.people>20&&imposter.traffic>0)});
 await step('talks to two residents, which completes the first mission',async()=>{
  for(let n=0;n<2;n++){await page.waitForFunction(()=>{const d=dev,p=d.life.people.find(p=>!p.used&&!p.warden&&!p.mayor&&!p.room&&!p.bike&&!p.still&&p.fear<=0&&['act','pause','walk'].includes(p.state)&&!d.blocked(p.x,p.y+.05,p.z+1.4,.33));if(!p){for(const q of d.life.people)if(q.used===1)q.used=0;return false}p.used=1;d.go(p.x,p.z+1.4,0,p.y);p.dist=1.4;if(d.life.talkTarget()!==p)return false;const s=document.querySelector('#speech').classList;s.remove('show');d.interact();if(!s.contains('show'))return false;p.used=2;return true}); // a door may be nearer than the person
  
   await page.waitForFunction(()=>document.querySelector('#speech').classList.contains('show'))}
  await page.waitForFunction(()=>dev.cover.mission.id==='watching')});
 await step('cars plan their way at every crossing',async()=>{const ok=await page.evaluate(()=>{const L=dev.life;for(let i=0;i<20*40;i++)L.update(.05,10,false);const c=L.cars.filter(c=>!c.way&&!c.unit&&!c.empty&&!c.turn);return[c.length,c.filter(c=>c.next!==undefined&&'SRL'.includes(c.move)).length]});assert.ok(ok[0]>3);assert.equal(ok[0],ok[1])});
 await step('pauses, looks through the menu and resumes',async()=>{
  const view=()=>page.evaluate(()=>document.querySelector('#menu [data-view]:not(.hidden)').dataset.view),open=()=>page.evaluate(()=>!document.querySelector('#menu').classList.contains('hidden')),mission=()=>page.evaluate(()=>dev.cover.mission.id);
  await page.evaluate(()=>document.querySelector('#menuBtn').click());assert.equal(await view(),'main');
  for(const v of['controls','settings','game']){await page.evaluate(v=>document.querySelector(`#menu [data-open=${v}]`).click(),v);assert.equal(await view(),v);await page.keyboard.press('Escape');assert.equal(await view(),'main')}
  const was=await mission();await page.evaluate(()=>{document.querySelector('#menu [data-open=game]').click();document.querySelector('#restartStory').click()});assert.equal(await mission(),was,'one press must not restart');
  await page.keyboard.press('Escape');await page.keyboard.press('Escape');assert.equal(await open(),false)});
 await step('takes a photograph',async()=>{await page.keyboard.press('KeyP');await page.keyboard.press('KeyF');await page.waitForFunction(()=>dev.photos.list.length===1);await page.keyboard.press('KeyP');assert.equal(await page.evaluate(()=>dev.photos.on),false)});
 await step('climbs a fire escape to the roof',async()=>{await page.evaluate(()=>dev.go(48,-20,0,.16));await page.waitForFunction(()=>dev.chunks.get('1,0')?.buildings.some(b=>b.escape));await page.evaluate(()=>{const b=dev.chunks.get('1,0').buildings.find(b=>b.escape),e=b.escape;dev.go(e.x,e.z-.6,Math.PI,.16);if(!dev.climb.interact())throw new Error('no way up');window.roof=e.top;dev.keys.add('KeyW')});await page.waitForFunction(()=>!dev.climb.on);await page.evaluate(()=>dev.keys.delete('KeyW'));assert.ok(await page.evaluate(()=>imposter.position.y>roof-.1))});
 await step('is caught, and wakes up in the embassy',async()=>{await page.evaluate(()=>{dev.life.update(0,10,false);dev.cover.expose('Test')});await page.waitForFunction(()=>dev.cover.wardens.length>0);await page.evaluate(()=>dev.cover.catch());await page.waitForFunction(()=>!document.querySelector('#caught').classList.contains('hidden'));assert.ok(await page.evaluate(()=>imposter.position.z>300));assert.equal((await story()).caught,1);await page.waitForFunction(()=>document.querySelector('#caught').classList.contains('hidden'))});
 await step('keeps progress when the page is loaded again',async()=>{const was=await story(),mission=await page.evaluate(()=>dev.cover.mission.id);assert.notEqual(mission,'words');await page.evaluate(()=>{window.before=true});await open(true);assert.equal(await page.evaluate(()=>window.before),undefined);await page.evaluate(()=>document.querySelector('#playBtn').click());/* the photograph may have finished 'watching' already */assert.equal(await page.evaluate(()=>dev.cover.mission.id),mission);const s=await story();assert.equal(s.caught,1);assert.deepEqual(s.learned,was.learned)});
}catch(e){code=1;if(page)console.error(await page.evaluate(()=>JSON.stringify({...imposter,mission:dev.cover.mission.id,exposed:dev.cover.cover.exposed,chunks:[...dev.chunks.values()].filter(c=>c.detail).length,t:dev.life.t})).catch(()=>''));console.error('FAILED',e.message,errors.join('\n'))}finally{if(process.env.SHOT&&page)await page.screenshot({path:process.env.SHOT}).catch(()=>{});await browser?.close();server.kill();process.exit(code)}
