import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:4182/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true});
const context=await browser.newContext({viewport:process.env.MUSIC_DESKTOP?{width:1366,height:900}:{width:390,height:844},serviceWorkers:'block'});
if(process.env.ONLINE_FETCH)await(await import('../work/trusted-online-fetch.mjs')).attach(context);
await context.addInitScript(()=>{
 const AudioOriginal=window.Audio;window.__musicAudios=[];
 window.Audio=function(...args){const audio=new AudioOriginal(...args);window.__musicAudios.push(audio);return audio;};window.Audio.prototype=AudioOriginal.prototype;
});
const errors=[];const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
for(const route of ((process.env.MUSIC_CROSS_ONLY||process.env.MUSIC_FINALE_ONLY)?[]:['hyunjae','jcode','q','younghoon','sunwoo','juyeon','eric']))for(const day of [6,12,24,31]){
 await page.goto(`${base}?preview=${route}-day${day}`);await page.locator('.hogwarts-device').waitFor();
 await page.mouse.click(190,420);
 await page.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('/music/')&&!a.paused&&a.currentTime>.15));
 const result=await page.evaluate(()=>{const a=window.__musicAudios.findLast(a=>a.src.includes('/music/'));return{src:a.src,duration:a.duration,loop:a.loop,error:a.error?.message};});
 assert.ok(result.src.includes(day===6?'dec06-first-snow.m4a':day===12?'dec12-nimbus2000.m4a':day===24?'dec24-waltz.m4a':'dec31-finale.m4a'));assert.ok(result.duration>40);assert.equal(result.loop,false);assert.equal(result.error,undefined);
 assert.equal(await page.locator('.hogwarts-dock button').count(),4);console.log('PASS real audio',route,day,result.duration);
}
for(const day of (process.env.MUSIC_FINALE_ONLY?[]:[6,12,24])){
 const run=`music-cross-day-${day}`,key=`hogwarts-younghoon-v1:${run}`;
 await page.goto(base);await page.evaluate(({run,key,day})=>{
  localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'ravenclaw',year:7,loveInterest:'younghoon',runId:run}));
  localStorage.setItem(key,JSON.stringify({day,beat:100,cursor:{position:0},clues:[],affinity:55,done:true,open:false}));
  localStorage.removeItem(`foundphone-music-v1:${run}`);localStorage.removeItem('foundphone-music-enabled-v1');
 },{run,key,day});
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.getByRole('button',{name:'关闭背景音乐'}).waitFor();
 await page.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('/music/')&&!a.paused&&a.currentTime>.2));
 const controlBox=await page.getByRole('button',{name:'关闭背景音乐'}).boundingBox(),menuBox=await page.locator('.hogwarts-player-menu').boundingBox();
 assert.ok(menuBox.x+menuBox.width<=controlBox.x-6,'music icon must sit after the player menu without overlap');assert.ok(Math.abs(controlBox.y-menuBox.y)<2);
 await page.screenshot({path:`work/music-${day}-${process.env.MUSIC_DESKTOP?'desktop':'mobile'}.png`});
 await page.evaluate(()=>{window.__musicAudios.findLast(a=>a.src.includes('/music/')).currentTime=40;});
 await page.getByRole('button',{name:'结束这一天',exact:true}).click();
 await page.waitForFunction(day=>document.querySelector('.hogwarts-device-top')?.textContent.includes(`12月${day+1}日`),day);
 let state=await page.evaluate(()=>{const a=window.__musicAudios.findLast(a=>a.src.includes('/music/'));return{time:a.currentTime,paused:a.paused,count:window.__musicAudios.filter(a=>a.src.includes('/music/')).length};});
 assert.ok(state.time>=40);assert.equal(state.paused,false);assert.equal(state.count,1);
 assert.equal(await page.getByRole('button',{name:'关闭背景音乐'}).textContent(),'');
 await page.getByRole('button',{name:'关闭背景音乐'}).click();
 assert.ok(await page.getByRole('button',{name:'开启背景音乐'}).locator('path[d="M3 3l18 18"]').count()===2,'muted note must have a slash');assert.equal(await page.evaluate(()=>window.__musicAudios.at(-1).paused),true);
 await page.getByRole('button',{name:'开启背景音乐'}).click();
 await page.waitForFunction(()=>!window.__musicAudios.at(-1).paused);
 await page.waitForTimeout(1200);await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('/music/')&&!a.paused&&a.currentTime>39));
 await page.evaluate(()=>{const a=window.__musicAudios.findLast(a=>a.src.includes('/music/'));a.currentTime=a.duration-.35;});
 await page.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('/music/')&&a.ended));
 assert.equal(await page.getByRole('button',{name:'关闭背景音乐'}).count(),0);
 const score=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).affinity,key);assert.equal(score,55);
 console.log('PASS cross-day continuation, mute, refresh restore, natural end, unchanged score',day);}
{
 const run='music-finale-boundary',key=`hogwarts-younghoon-v1:${run}`;
 await page.goto(base);await page.evaluate(({run,key})=>{
  localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'ravenclaw',year:7,loveInterest:'younghoon',runId:run}));
  localStorage.setItem(key,JSON.stringify({day:31,beat:100,cursor:{position:0},clues:[],affinity:110,done:true,open:false,ending:'together'}));
  localStorage.removeItem(`foundphone-music-v1:${run}`);localStorage.removeItem('foundphone-music-enabled-v1');
 },{run,key});
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.getByRole('main',{name:'31天结算'}).waitFor();await page.mouse.click(190,420);
 await page.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('dec31-finale.m4a')&&!a.paused&&a.currentTime>.15));
 await page.getByRole('button',{name:'返回',exact:true}).click();await page.getByRole('button',{name:'查看结局',exact:true}).click();
 await page.getByRole('main',{name:'31天结算'}).waitFor();
 assert.equal(await page.evaluate(()=>window.__musicAudios.filter(a=>a.src.includes('/music/')).length),1,'reading ending must preserve the same audio');
 await page.evaluate(()=>window.dispatchEvent(new Event('foundphone:curtain-start')));
 assert.ok(await page.evaluate(()=>window.__musicAudios.findLast(a=>a.src.includes('/music/')).paused));
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.getByRole('main',{name:'31天结算'}).waitFor();
 assert.equal(await page.evaluate(()=>window.__musicAudios.filter(a=>a.src.includes('/music/')).length),0,'curtain transition must stay stopped after refresh');
 console.log('PASS finale music plays on ending page; curtain transition stops without adding a Continue button');
}
await browser.close();assert.deepEqual(errors,[]);
