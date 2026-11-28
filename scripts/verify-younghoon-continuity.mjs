import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const base=process.env.BASE_URL||'http://127.0.0.1:4183/';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true});
const errors=[];
const days=process.env.YOUNG_DAYS?process.env.YOUNG_DAYS.split(',').map(Number):[3,7,14,16,21,24,26,27,28,30];
for(const day of days) for(const branch of [0,1]){
 const context=await browser.newContext({viewport:branch?{width:1366,height:900}:{width:390,height:844},serviceWorkers:'block',reducedMotion:'reduce'});
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.goto(`${base}?preview=younghoon-day${day}`);
 await page.locator('dialog[open]').first().waitFor();
 const result=await page.evaluate(async({day,branch})=>{
  let fixed=0, choices=0;
  for(let i=0;i<6000;i++){
   await new Promise(r=>setTimeout(r,0));
   const text=document.body.innerText;
   if(text.includes('> 重要：')||text.includes('> Day16'))throw Error('authoring instruction leaked');
   if(document.querySelector('.younghoon-postcard-modal'))continue;
   const letter=document.querySelector('.younghoon-christmas-letter');
   if(letter){if(letter.dataset.written==='true')letter.querySelector('.jacob-letter-stage').click();continue;}
   const paper=document.querySelector('.younghoon-paper-note');
   if(paper){if(paper.dataset.ready==='true')paper.click();continue;}
   const wish=document.querySelector('.younghoon-wish');
   if(wish){const input=wish.querySelector('textarea');if(input){if(!input.value){Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(input,'愿这个冬天温暖。');input.dispatchEvent(new Event('input',{bubbles:true}));}else wish.querySelector('button:not([disabled])')?.click();}continue;}
   const dialog=document.querySelector('dialog[open]');
   if(dialog){
    const finish=dialog.querySelector('.hogwarts-continue-day');if(finish){finish.click();return{fixed,choices};}
    const advance=dialog.querySelector('.scene-current-step button,.scene-fixed-reply button');
    if(advance){if(advance.closest('.scene-fixed-reply'))fixed++;advance.click();continue;}
    const options=dialog.querySelectorAll('.hogwarts-device-choices button');
    if(options.length){options[Math.min(branch,options.length-1)].click();choices++;continue;}
    const clue=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='继续');if(clue){clue.click();continue;}
   }
   const mail=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='打开猫头鹰信箱'&&!b.disabled);if(mail){mail.click();continue;}
   const options=document.querySelectorAll('.hogwarts-device-choices button');
   if(options.length){options[Math.min(branch,options.length-1)].click();continue;}
   const resume=[...document.querySelectorAll('button')].find(b=>b.textContent.trim()==='继续今天的行程');if(resume){resume.click();continue;}
   const activity=document.querySelector('.hogwarts-today .hogwarts-activity:not([disabled])');if(activity){activity.click();continue;}
  }
  throw Error(`stalled ${day}/${branch}: ${document.body.innerText.slice(-1800)}`);
 },{day,branch});
 assert.ok(result.choices>0);console.log('PASS Younghoon day',day,'branch',branch,result);await context.close();
}
await browser.close();assert.deepEqual(errors,[]);
