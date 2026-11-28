import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:4183/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true});const errors=[];
for(const branch of [0,1]){
 const context=await browser.newContext({viewport:branch?{width:1366,height:900}:{width:390,height:844},serviceWorkers:'block'});
 if(process.env.ONLINE_FETCH)await(await import('../work/trusted-online-fetch.mjs')).attach(context);
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 const run='cat-hat-'+branch,key='hogwarts-juyeon-v1:'+run;
 await page.goto(base);await page.evaluate(({run,key})=>{
  localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house:'slytherin',year:6,loveInterest:'juyeon',runId:run}));
  localStorage.setItem(key,JSON.stringify({juyeonExpansionVersion:1,day:25,beat:7,cursor:{position:0},clues:[],affinity:40,open:true}));
 },{run,key});
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.locator('.hogwarts-device-choices button').nth(branch).click();
 const outcome=await page.evaluate(async branch=>{
  let last=false;
  for(let i=0;i<1200;i++){
   await new Promise(r=>setTimeout(r,0));
   const line=branch===0?'这个有点可爱。':'你和Eddie同时笑了起来。';
   if(document.querySelector('.scene-current-step')?.textContent.includes(line))last=true;
   if(document.querySelector('.juyeon-cat-hat[open]'))return{last,body:document.body.innerText};
   document.querySelector('.scene-current-step button,.scene-fixed-reply button')?.click();
  }throw Error('no hat popup');
 },branch);
 assert.equal(outcome.last,true,'branch final line must be read before interruption');
 assert.ok(!outcome.body.includes('桌面上的玩具雪人还在不停地跳舞。'));
 const hat=page.locator('.juyeon-cat-hat');
 await hat.click({position:{x:12,y:12}});assert.equal(await hat.count(),1,'early clicks cannot skip animation');
 const animations=await page.locator('.cat-hat-ear').evaluateAll(ears=>ears.map(e=>({count:getComputedStyle(e).animationIterationCount,name:getComputedStyle(e).animationName})));
 assert.deepEqual(animations.map(a=>a.count),['2','2']);
 await page.keyboard.press('Escape');assert.equal(await hat.count(),1);
 await page.waitForTimeout(3200);assert.equal(await hat.count(),1,'never closes automatically');
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await hat.waitFor();await page.waitForFunction(()=>document.querySelector('.juyeon-cat-hat')?.dataset.ready==='true');
 await page.screenshot({path:`work/juyeon-cat-hat-${branch}.png`});
 await hat.click({position:{x:12,y:12}});
 await page.getByText('桌面上的玩具雪人还在不停地跳舞。',{exact:true}).waitFor();
 const saved=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
 assert.equal(saved.affinity,41);assert.equal(saved.juyeonCatHat.done,true);assert.equal(saved.beat,8);
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 assert.equal(await hat.count(),0);assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).affinity,key),41);
 console.log('PASS branch',branch,'final-line trigger, two ear cycles, manual click, refresh and unchanged scoring');await context.close();
}
await browser.close();assert.deepEqual(errors,[]);
