import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const days=JSON.parse(readFileSync('stories/juyeon-expanded.json','utf8'));
const base=process.env.BASE_URL||'http://127.0.0.1:4183/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true});const errors=[];
const context=await browser.newContext({serviceWorkers:'block',reducedMotion:'reduce'});const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
await page.goto(base);
const old={day:25,beat:9,cursor:{position:0},clues:['juyeon-6','juyeon-24'],affinity:111,open:true,choiceHistory:{'25:7':1},mailBacklog:{11:{beat:10,cursor:{position:1}}}};
await page.evaluate(old=>{localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'旧玩家',house:'slytherin',year:6,loveInterest:'juyeon',runId:'legacy-juyeon-expansion'}));localStorage.setItem('hogwarts-juyeon-v1:legacy-juyeon-expansion',JSON.stringify(old));},old);
await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('hogwarts-juyeon-v1:legacy-juyeon-expansion')));
await page.waitForFunction(()=>JSON.parse(localStorage.getItem('hogwarts-juyeon-v1:legacy-juyeon-expansion')).juyeonExpansionVersion===1);
let save=await read();assert.equal(days[24].beats[save.beat].legacyBeat,9);assert.equal(save.affinity,111);assert.deepEqual(save.clues,old.clues);
assert.equal(days[24].beats[Number(Object.keys(save.choiceHistory)[0].split(':')[1])].legacyBeat,7);
const mapped=save.beat;
await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();save=await read();assert.equal(save.beat,mapped);assert.equal(save.affinity,111);
console.log('PASS legacy migration, shifted choices/mail, unchanged earned affinity and second reload');
for(const house of ['gryffindor','slytherin','ravenclaw','hufflepuff']) for(const year of [5,6,7]){
 const run=`j-exp-${house}-${year}`,key=`hogwarts-juyeon-v1:${run}`;
 const start=days[1].beats.findIndex(b=>b.id?.startsWith('juyeon-x:'));
 await page.evaluate(({house,year,run,key,start})=>{localStorage.setItem('foundphone-hogwarts-identity-v1',JSON.stringify({name:'林星',house,year,loveInterest:'juyeon',runId:run}));localStorage.setItem(key,JSON.stringify({juyeonExpansionVersion:1,day:2,beat:start,cursor:{position:0},clues:[],affinity:20,open:true}));},{house,year,run,key,start});
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();
 await page.evaluate(async()=>{for(let i=0;i<1000;i++){await new Promise(r=>setTimeout(r,0));const options=document.querySelectorAll('.hogwarts-device-choices:not(.scene-fixed-reply) button');if(options.length===2){options[0].click();options[0].click();return;}document.querySelector('.scene-current-step button,.scene-fixed-reply button')?.click();}throw Error('cannot reach new branch: '+document.body.innerText.slice(-1000));});
 let p=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(p.affinity,21);assert.equal(p.option,0);
 await page.reload();await page.getByRole('button',{name:'推开霍格沃茨的大门'}).click();p=await page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);assert.equal(p.affinity,21);assert.equal(p.option,0);
 console.log('PASS identity, new choice/double click and refresh',house,year);
}
await browser.close();assert.deepEqual(errors,[]);
