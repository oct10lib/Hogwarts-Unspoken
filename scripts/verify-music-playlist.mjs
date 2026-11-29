import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:4182/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true}),context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
if(process.env.ONLINE_FETCH)await(await import('../work/trusted-online-fetch.mjs')).attach(context);
await context.addInitScript(()=>{const Original=window.Audio;window.__audios=[];window.Audio=function(...args){const a=new Original(...args);window.__audios.push(a);return a;};window.Audio.prototype=Original.prototype;});
const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
const run='ordinary-playlist',story=`hogwarts-younghoon-v1:${run}`,music=`foundphone-music-v1:${run}`;
await page.goto(base);await page.evaluate(({run,story,music})=>{
 localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'ravenclaw',year:6,loveInterest:'younghoon',runId:run}));
 localStorage.setItem(story,JSON.stringify({day:5,beat:100,cursor:{position:0},clues:[],affinity:55,done:true,open:false}));localStorage.removeItem(music);localStorage.removeItem(`foundphone-curtain-v1:${run}:younghoon`);localStorage.removeItem('foundphone-music-enabled-v1');
},{run,story,music});
async function playing(file,min=0.1){await page.waitForFunction(({file,min})=>window.__audios.some(a=>a.src.endsWith(file)&&!a.paused&&a.currentTime>min),{file,min});}
async function endTo(file,min=0.1){await page.evaluate(()=>{const a=window.__audios.findLast(a=>a.src.includes('/music/'));a.currentTime=a.duration-.25;});await playing(file,min);}
async function seek(time){await page.evaluate(time=>{window.__audios.findLast(a=>a.src.includes('/music/')).currentTime=time;},time);await page.waitForFunction(time=>{const a=window.__audios.findLast(a=>a.src.includes('/music/'));return !a.seeking&&a.currentTime>=time-.1;},time);await page.waitForTimeout(300);}
async function reload(){await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();}
await reload();await playing('ambient-01.m4a');await endTo('ambient-02.m4a');await endTo('ambient-03.m4a');await seek(45);
await page.getByRole('button',{name:'结束这一天',exact:true}).click();await playing('dec06-first-snow.m4a');
let saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),music);assert.equal(saved.ambient.index,2);assert.ok(saved.ambient.position>=44.9&&saved.ambient.position<47);
await seek(12);
for(const day of [7,8]){
 await page.evaluate(({key,day})=>{const p=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...p,day,beat:0,open:false,done:false}));},{key:story,day});
 await reload();await playing('dec06-first-snow.m4a',11.8);
}
await endTo('ambient-03.m4a',44.9);console.log('PASS ordinary song 3 interrupted on day 6, special carries through days 7 and 8, resumes original 45-second position');
await endTo('ambient-01.m4a');await endTo('ambient-02.m4a');await endTo('ambient-03.m4a');await endTo('ambient-01.m4a');console.log('PASS real media cycles 1 → 2 → 3 → 1');
await seek(27);
await page.evaluate(key=>{const p=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...p,day:12,beat:0,open:false,done:false}));},story);
await reload();await playing('dec12-nimbus2000.m4a');await endTo('ambient-01.m4a',26.9);console.log('PASS next special gets immediate priority and returns to suspended ordinary position');
await seek(33);
await page.evaluate(key=>{const p=JSON.parse(localStorage.getItem(key));localStorage.setItem(key,JSON.stringify({...p,day:31,beat:100,open:false,done:true,ending:'together'}));},story);
await reload();await playing('dec31-finale.m4a');await page.getByRole('main',{name:'31天结算'}).getByRole('button',{name:'继续',exact:true}).click();await playing('curtain-fireworks.m4a');
await endTo('ambient-01.m4a',32.9);assert.equal(await page.evaluate(()=>window.__audios.filter(a=>a.src.includes('/music/')&&!a.paused).length),1);
await page.waitForFunction(()=>document.querySelector('.curtain-roll')?.getAnimations().length>0);await page.locator('.curtain-roll').evaluate(el=>el.getAnimations()[0].finish());await page.getByRole('button',{name:'返回',exact:true}).waitFor({timeout:12000});
const before=await page.evaluate(()=>window.__audios.findLast(a=>a.src.includes('/music/')).currentTime);await page.getByRole('button',{name:'返回',exact:true}).click();await page.getByRole('button',{name:'查看结局',exact:true}).waitFor();
await playing('ambient-01.m4a',before-.1);console.log('PASS Fireworks also returns to ordinary music; readonly return does not restart it');
await page.getByRole('button',{name:'关闭背景音乐'}).click();assert.equal(await page.evaluate(()=>window.__audios.findLast(a=>a.src.includes('/music/')).paused),true);
await page.getByRole('button',{name:'开启背景音乐'}).click();await playing('ambient-01.m4a',before-.1);
assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).affinity,story),55);
await browser.close();assert.deepEqual(errors,[]);console.log('PASS mute/resume, one audio only, unchanged story affinity');
