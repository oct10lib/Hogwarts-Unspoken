import { afterEach, expect, test, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { HogwartsEnding } from "./HogwartsEnding";
import { references, musicCredits, curtainThanks } from "./curtainContent";
import { clearGameRun } from "./resetGameRun";
afterEach(() => vi.unstubAllGlobals());
test("all seven characters and three endings retain their prose and offer only Continue before the curtain", () => {
 for(const id of ["hyunjae","jacob","younghoon","sunwoo","juyeon","eric","q"]) for(const kind of ["together","friends","unspoken"] as const){
  const html=renderToStaticMarkup(<HogwartsEnding kind={kind} text={`原版结尾-${id}-${kind}`} character={{id,name:id}} affinity={87} jealousy={4} onBack={()=>{}} onRestart={()=>{}} preview />);
  expect(html).toContain(`原版结尾-${id}-${kind}`);expect(html).toContain(">继续</button>");expect(html).not.toContain(">返回</button>");expect(html).not.toContain(">重新开始</button>");
 }
});
test("credits keep every supplied reference, composer, film and final wording", () => {
 expect(references).toHaveLength(6);expect(musicCredits).toHaveLength(8);
 expect(musicCredits.map(item=>item[0])).toEqual(["Hedwig’s Theme","Harry’s Wondrous World","Hogwarts’ Hymn","Christmas at Hogwarts","Nimbus 2000","Fireworks","Potter Waltz","Lumos! (Hedwig’s Theme)"]);
 expect(curtainThanks).toEqual(["感谢你的赴约","不必急着告别\n霍格沃茨还有下一个冬天","Thank you for sharing this winter with us.","There's no need to say goodbye just yet. There is always another winter at Hogwarts."]);
});
test("restart deletes this run's identity, scenes, mail, gifts, album, dates, audio and curtain, preserving other runs and preferences", () => {
 const run="run-123",data=new Map([
  ["foundphone-hogwarts-identity-v1","identity"],[`hogwarts-younghoon-v1:${run}`,"story"],[`foundphone-q-day01-${run}`,"q"],[`hogwarts-q-scene:${run}:17`,"scene"],
  [`hogwarts-younghoon-mail:${run}`,"mail"],[`foundphone-hogwarts-shopping-v1-${run}`,"gifts"],[`foundphone-album-notices-v1-${run}-younghoon`,"album"],
  [`hogwarts-date-invitations-v1:${run}:q`,"dates"],[`foundphone-music-v1:${run}`,"music"],[`foundphone-curtain-v1:${run}:younghoon`,"curtain"],
  ["hogwarts-younghoon-v1:run-1234","other"],["foundphone-music-enabled-v1","false"],["unrelated-app-data","keep"],
 ]);
 clearGameRun({get length(){return data.size;},key:i=>[...data.keys()][i]??null,removeItem:key=>{data.delete(key);}}, {name:"玩家",house:"ravenclaw",year:7,runId:run});
 expect([...data.keys()]).toEqual(["hogwarts-younghoon-v1:run-1234","foundphone-music-enabled-v1","unrelated-app-data"]);
});

test("a saved creator-seal hold resumes before thanks without replaying the ending", () => {
 vi.stubGlobal("localStorage", { getItem: () => JSON.stringify({ screen: "seal", elapsed: 750, duration: 2000 }) });
 const html = renderToStaticMarkup(<HogwartsEnding kind="friends" text="原版结尾" character={{id:"younghoon",name:"金泳勋"}} affinity={87} jealousy={0} onBack={()=>{}} onRestart={()=>{}} saveKey="seal-resume" />);
 expect(html).toContain('data-phase="seal"');
 expect(html).toContain('SEALED BY Seon-i');
 expect(html).toContain('ONE WINTER, SEVEN STORIES');
 expect(html).toContain('EST. 2026');
 expect(html).not.toContain('>继续</button>');
});
