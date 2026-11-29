import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
await build({entryPoints:['scripts/generate-curtain-q-fixtures.ts'],bundle:true,platform:'node',format:'esm',outfile:'work/generate-curtain-q-fixtures.mjs'});
await import('../work/generate-curtain-q-fixtures.mjs');
const qSeeds=JSON.parse(readFileSync('work/curtain-q-seeds.json','utf8'));
const base=process.env.BASE_URL||'http://127.0.0.1:4182/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true}),errors=[];
async function setup(desktop=false){
 const c=await browser.newContext({viewport:desktop?{width:1366,height:900}:{width:390,height:844},serviceWorkers:'block'});
 if(process.env.ONLINE_FETCH)await(await import('../work/trusted-online-fetch.mjs')).attach(c);
 await c.addInitScript(()=>{const Original=window.Audio;window.__musicAudios=[];window.Audio=function(...args){const a=new Original(...args);window.__musicAudios.push(a);return a;};window.Audio.prototype=Original.prototype;});
 const p=await c.newPage();p.on('pageerror',e=>errors.push(e.message));return{c,p};
}
const prefix={hyunjae:'hyunjae-expanded',jacob:'jacob-expanded',younghoon:'younghoon',sunwoo:'sunwoo',juyeon:'juyeon',eric:'eric'};
async function seed(p,lead,kind,run,screen){
 await p.goto(base);await p.evaluate(({lead,kind,run,prefix,qSeed,screen})=>{
  localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'ravenclaw',year:6,loveInterest:lead,runId:run}));
  if(lead==='q')localStorage.setItem(`foundphone-q-day01-${run}`,JSON.stringify(qSeed));
  else localStorage.setItem(`hogwarts-${prefix[lead]}-v1:${run}`,JSON.stringify({day:31,beat:100,cursor:{position:0},clues:[],affinity:87,done:true,open:false,ending:kind}));
  const key=`foundphone-curtain-v1:${run}:${lead}`;localStorage.removeItem(key);localStorage.removeItem(`foundphone-music-v1:${run}`);localStorage.removeItem('foundphone-music-enabled-v1');
  if(screen)localStorage.setItem(key,JSON.stringify(screen));
 },{lead,kind,run,prefix,qSeed:qSeeds[kind],screen});
 await p.reload();await p.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
}
if(!process.env.CURTAIN_FLOW_ONLY){
 const {c,p}=await setup();
 for(const lead of ['hyunjae','jacob','younghoon','sunwoo','juyeon','eric','q'])for(const kind of ['together','friends','unspoken']){
  await seed(p,lead,kind,`curtain-all-${lead}-${kind}`);
  const ending=p.getByRole('main',{name:'31天结算'});await ending.waitFor();assert.equal(await ending.getAttribute('data-kind'),kind);
  assert.equal(await ending.getByRole('button',{name:'返回',exact:true}).count(),0);assert.equal(await ending.getByRole('button',{name:'重新开始',exact:true}).count(),0);
  await ending.getByRole('button',{name:'继续',exact:true}).click();
  await p.getByRole('main',{name:'谢幕',exact:true}).waitFor();
  await p.waitForFunction(()=>window.__musicAudios.some(a=>a.src.includes('curtain-fireworks.m4a')&&!a.paused&&a.currentTime>.1));
  assert.equal(await p.locator('.curtain-roll article').count(),14);assert.equal(await p.locator('.curtain-actions').count(),0);
  assert.equal(await p.evaluate(()=>window.__musicAudios.filter(a=>a.src.includes('/music/')).length),1);
  console.log('PASS ending Continue and Fireworks',lead,kind);
 }await c.close();
}
for(const desktop of [false,true]){
 const {c,p}=await setup(desktop);const run=`curtain-flow-${desktop}`,key=`foundphone-curtain-v1:${run}:younghoon`,storyKey=`hogwarts-younghoon-v1:${run}`;
 await seed(p,'younghoon','friends',run);await p.getByRole('button',{name:'继续',exact:true}).click();
 await p.waitForFunction(()=>document.querySelector('.curtain-roll')?.getAnimations().length>0);
 const duration=await p.locator('.curtain-roll').evaluate(el=>el.getAnimations()[0].effect.getTiming().duration);assert.ok(duration>=65000&&duration<=95000);
 await p.waitForTimeout(1600);
 const before=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(before.screen,'credits');assert.ok(before.elapsed>0);
 await p.reload();await p.getByRole('button',{name:'推开霍格沃茨的大门'}).click();await p.getByRole('main',{name:'谢幕',exact:true}).waitFor();
 await p.waitForFunction(()=>document.querySelector('.curtain-roll')?.getAnimations().length>0);
 assert.ok(await p.locator('.curtain-roll').evaluate(el=>el.getAnimations()[0].currentTime)>before.elapsed-100);
 await p.waitForTimeout(5500);await p.screenshot({path:`work/curtain-${desktop?'desktop':'mobile'}-credits.png`});
 const fonts=await p.evaluate(()=>({h:getComputedStyle(document.querySelector('.curtain-roll h1')).fontFamily,c:getComputedStyle(document.querySelector('.curtain-chinese')).fontFamily,film:getComputedStyle(document.querySelector('.curtain-film')).fontStyle,composer:getComputedStyle(document.querySelector('.curtain-composer')).fontStyle}));
 assert.ok(fonts.h.includes('Curtain Cinzel'));assert.ok(fonts.c.includes('Curtain Chinese'));assert.equal(fonts.film,'italic');assert.equal(fonts.composer,'normal');
 if(process.env.CURTAIN_REAL_TIME&& !desktop)await p.locator('.curtain-thanks').waitFor({timeout:110000});
 else{await p.locator('.curtain-roll').evaluate(el=>el.getAnimations()[0].finish());await p.locator('.curtain-thanks').waitFor();}
 await p.getByRole('button',{name:'返回',exact:true}).waitFor({timeout:15000});await p.waitForTimeout(1100);await p.screenshot({path:`work/curtain-${desktop?'desktop':'mobile'}-thanks.png`});
 const thankStyles=await p.locator('.curtain-thanks-copy').evaluate(el=>({head:getComputedStyle(el.querySelector('h1')).fontSize,lines:[...el.querySelectorAll('h2 span')].map(e=>({size:getComputedStyle(e).fontSize,text:e.textContent})),english:getComputedStyle(el.querySelector('p')).fontWeight}));
 assert.ok(thankStyles.lines.every(line=>line.size===thankStyles.head&&!/[，。、！？]/.test(line.text)));assert.equal(thankStyles.english,'700');
 assert.ok(await p.getByText('感谢你的赴约',{exact:true}).isVisible());assert.ok(await p.getByText("There's no need to say goodbye just yet. There is always another winter at Hogwarts.",{exact:true}).isVisible());
 await p.getByRole('button',{name:'返回',exact:true}).click();await p.getByRole('button',{name:'查看结局',exact:true}).waitFor();
 assert.equal(await p.getByRole('button',{name:'结束这一天',exact:true}).isDisabled(),true);
 await p.locator('.hogwarts-dock button').filter({hasText:'Date'}).click();assert.ok(await p.locator('select').evaluateAll(els=>els.every(el=>el.disabled)));
 await p.reload();await p.getByRole('button',{name:'推开霍格沃茨的大门'}).click();await p.getByRole('button',{name:'查看结局',exact:true}).waitFor();
 const saved=await p.evaluate(key=>JSON.parse(localStorage.getItem(key)),storyKey);assert.equal(saved.ending,'friends');assert.equal(saved.affinity,87);
 await p.getByRole('button',{name:'查看结局',exact:true}).click();assert.equal(await p.getByRole('main',{name:'31天结算'}).getAttribute('data-kind'),'friends');
 // Restore completed thanks to check explicit deletion without replaying the roll.
 await p.evaluate(({key,run})=>{localStorage.setItem(key,JSON.stringify({screen:'thanks',elapsed:6000,duration:6000}));localStorage.setItem(`foundphone-hogwarts-shopping-v1-${run}`,'{}');localStorage.setItem('unrelated-app-data','preserve');},{key,run});
 await p.reload();await p.getByRole('button',{name:'推开霍格沃茨的大门'}).click();await p.getByRole('button',{name:'重新开始',exact:true}).waitFor();await p.getByRole('button',{name:'重新开始',exact:true}).click();
 await p.getByRole('region',{name:'霍格沃茨入学登记'}).waitFor();await p.waitForTimeout(150);
 const keys=await p.evaluate(run=>({identity:localStorage.getItem('foundphone-hogwarts-identity-v1'),left:Object.keys(localStorage).filter(k=>k.includes(run)),other:localStorage.getItem('unrelated-app-data')}),run);
 assert.equal(keys.identity,null);assert.deepEqual(keys.left,[]);assert.equal(keys.other,'preserve');
 console.log('PASS',desktop?'desktop':'mobile','credits, thanks, readonly return, ending lock, refresh, true reset');
 // Mid-game reload resumes; the top-right restart clears that same run.
 const mid=`curtain-mid-${desktop}`;await p.evaluate(mid=>{localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'ravenclaw',year:6,loveInterest:'younghoon',runId:mid}));localStorage.setItem(`hogwarts-younghoon-v1:${mid}`,JSON.stringify({day:13,beat:2,cursor:{position:14},clues:[],affinity:61,open:true}));},mid);
 for(let i=0;i<2;i++){await p.reload();await p.getByRole('button',{name:'推开霍格沃茨的大门'}).click();await p.getByText('上面写着：',{exact:true}).waitFor();assert.equal(await p.evaluate(mid=>JSON.parse(localStorage.getItem(`hogwarts-younghoon-v1:${mid}`)).affinity,mid),61);}
 // Hide the scene only in this test, so the original player menu can be exercised.
 await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));await p.locator('.hogwarts-player-menu summary').click();await p.locator('.hogwarts-player-menu').getByRole('button',{name:'重新开始',exact:true}).click();
 await p.getByRole('region',{name:'霍格沃茨入学登记'}).waitFor();assert.equal(await p.evaluate(mid=>localStorage.getItem(`hogwarts-younghoon-v1:${mid}`),mid),null);
 console.log('PASS mid-game resume and top-right deletion',desktop?'desktop':'mobile');await c.close();
}
await browser.close();assert.deepEqual(errors,[]);
