import { compileStory } from '../src/story-engine/compiler';
import story from '../stories/hyunjae/story.json';
import {gateRouteDays,qRouteWork} from '../src/runtime/routeWork';
import {initialRuntime} from '../src/schema';
import {choose,dispatch} from '../src/engine';
import {writeFileSync} from 'node:fs';
const original=compileStory(story as never).work,work=gateRouteDays(qRouteWork(original,4)),result:Record<string,unknown>={};
for(const kind of ['together','friends','unspoken']){
 let state=dispatch(work,initialRuntime(work),'start');const history:string[]=[];
 for(let step=0;state.choices.length&&step<1000;step++){
  const gain=(target:string)=>Number(work.nodes.find(n=>n.id===target)?.actions.find(a=>a.type==='increment'&&a.key==='q_affection')?.value??0);
  const choice=state.choices.find(e=>(kind==='unspoken'&&(e.target==='q-day24-stage2-1'||/^q-day(?:2[7-9]|3[01])-stage[01]-1$/.test(e.target)))||(kind==='together'&&/^q-day31-stage[01]-1$/.test(e.target)))??state.choices.reduce((best,e)=>(kind==='friends'?gain(e.target)<gain(best.target):gain(e.target)>gain(best.target))?e:best,state.choices[0]);
  history.push(choice.target);state=choose(work,state,choice.target);
 }
 if(!state.endings.includes(`q-${kind}`))throw Error(kind+JSON.stringify(state.endings));
 result[kind]={version:2,choices:history,readDays:Array.from({length:31},(_,i)=>i+1),acknowledgedClues:['q-photo-snow','q-photo-silver-leaf','q-photo-ball-arch','q-photo-paper-stars','photo-new-year'],reviewingEnding:false,time:'23:55',jealousy:3};
}
writeFileSync('work/curtain-q-seeds.json',JSON.stringify(result));
