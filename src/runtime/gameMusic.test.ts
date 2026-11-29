import { expect, test } from "vitest";
import { GameMusicPlayer, type MusicAudio } from "./gameMusic";
class AudioStub extends EventTarget {
  src="";currentTime=0;duration=400;volume=1;loop=true;paused=true;preload="";plays=0;loads=0;
  play(){this.paused=false;this.plays++;return Promise.resolve();}
  pause(){this.paused=true;}
  load(){this.loads++;this.currentTime=0;this.dispatchEvent(new Event("loadedmetadata"));}
  end(){this.paused=true;this.dispatchEvent(new Event("ended"));}
}
function setup(saved?:string,enabled=true){const audio=new AudioStub();let store=saved??null;const player=new GameMusicPlayer(audio as MusicAudio,"/FoundPhone-Studio/",()=>store,value=>{store=value;},enabled,()=>{});return{audio,player,saved:()=>store};}
test("ordinary music cycles 1 to 2 to 3 to 1 indefinitely without HTML looping",()=>{
 const {audio,player}=setup();player.enterDay(1);expect(audio.src).toContain("ambient-01.m4a");
 for(const index of [2,3,1,2,3,1]){audio.end();expect(audio.src).toContain(`ambient-0${index}.m4a`);expect(audio.paused).toBe(false);}
 expect(audio.loop).toBe(false);
});
test("special day immediately suspends ordinary song 3 and resumes its exact position after crossing days",()=>{
 const {audio,player}=setup();player.enterDay(5);audio.end();audio.end();audio.currentTime=73;
 player.enterDay(6);expect(audio.src).toContain("dec06-first-snow.m4a");expect(audio.currentTime).toBe(0);
 audio.currentTime=42;const loads=audio.loads;player.enterDay(7);player.enterDay(8);expect(audio.currentTime).toBe(42);expect(audio.loads).toBe(loads);
 audio.end();expect(audio.src).toContain("ambient-03.m4a");expect(audio.currentTime).toBe(73);
 audio.end();expect(audio.src).toContain("ambient-01.m4a");
});
test("a new special date has immediate priority and does not queue obsolete special songs",()=>{
 const {audio,player}=setup();player.enterDay(5);audio.currentTime=21;player.enterDay(6);audio.currentTime=18;player.enterDay(12);
 expect(audio.src).toContain("dec12-nimbus2000.m4a");audio.end();expect(audio.src).toContain("ambient-01.m4a");expect(audio.currentTime).toBe(21);
});
test("all four dated songs return to the ambient bookmark, including the day 31 song",()=>{
 for(const day of [6,12,24,31]){const {audio,player}=setup();player.enterDay(1);audio.end();audio.currentTime=38;player.enterDay(day);audio.end();expect(audio.src).toContain("ambient-02.m4a");expect(audio.currentTime).toBe(38);}
});
test("refresh restores both unfinished special music and the suspended ordinary song",()=>{
 const a=setup();a.player.enterDay(1);a.audio.end();a.audio.end();a.audio.currentTime=61;a.player.enterDay(6);a.audio.currentTime=30;a.audio.dispatchEvent(new Event("timeupdate"));
 const b=setup(a.saved()!);b.player.enterDay(8);expect(b.audio.src).toContain("dec06-first-snow.m4a");expect(b.audio.currentTime).toBe(30);
 b.audio.end();expect(b.audio.src).toContain("ambient-03.m4a");expect(b.audio.currentTime).toBe(61);
});
test("ordinary playlist position survives refresh on another ordinary day",()=>{
 const a=setup();a.player.enterDay(1);a.audio.end();a.audio.currentTime=28;a.audio.dispatchEvent(new Event("timeupdate"));
 const b=setup(a.saved()!);b.player.enterDay(4);expect(b.audio.src).toContain("ambient-02.m4a");expect(b.audio.currentTime).toBe(28);
});
test("muting pauses without losing the ordinary bookmark or restarting the current song",()=>{
 const {audio,player}=setup();player.enterDay(5);audio.currentTime=19;player.setEnabled(false);player.enterDay(6);expect(audio.paused).toBe(true);
 player.setEnabled(true);audio.end();expect(audio.src).toContain("ambient-01.m4a");expect(audio.currentTime).toBe(19);
});
test("Continue starts Fireworks immediately and its end also returns to ordinary music",()=>{
 const {audio,player}=setup();player.enterDay(1);audio.end();audio.currentTime=46;player.enterDay(31);audio.currentTime=29;player.stopForCurtain();player.playCurtain();
 expect(audio.src).toContain("curtain-fireworks.m4a");expect(audio.paused).toBe(false);expect(audio.currentTime).toBe(0);
 audio.end();expect(audio.src).toContain("ambient-02.m4a");expect(audio.currentTime).toBe(46);
});
test("returning to day 31 preserves Fireworks until it finishes, then resumes the ordinary song",()=>{
 const {audio,player}=setup();player.enterDay(1);audio.currentTime=17;player.enterDay(31);player.playCurtain();audio.currentTime=24;const loads=audio.loads;player.enterDay(31);
 expect(audio.src).toContain("curtain-fireworks.m4a");expect(audio.currentTime).toBe(24);expect(audio.loads).toBe(loads);
 audio.end();expect(audio.src).toContain("ambient-01.m4a");expect(audio.currentTime).toBe(17);
});
test("explicit stop and advancing beyond day 31 stop music and never resurrect it after reload",()=>{
 const a=setup();a.player.enterDay(31);a.player.stopForCurtain();a.audio.end();a.player.enterDay(31);expect(a.audio.paused).toBe(true);
 const b=setup(a.saved()!);b.player.enterDay(31);expect(b.audio.plays).toBe(0);b.player.enterDay(32);expect(b.audio.paused).toBe(true);
});
test("older music saves migrate without resetting a running special or replaying legacy queues",()=>{
 const {audio,player}=setup(JSON.stringify({triggered:[6],track:"first-snow",position:44,finished:false,pending:["waltz"]}));player.enterDay(7);expect(audio.currentTime).toBe(44);audio.end();expect(audio.src).toContain("ambient-01.m4a");
 const done=setup(JSON.stringify({triggered:[24],track:"waltz",position:139,finished:true}));done.player.enterDay(25);expect(done.audio.src).toContain("ambient-01.m4a");
});
test("autoplay rejection retries on a later gesture and disposal preserves playback progress",async()=>{
 const {audio,player,saved}=setup(undefined,false);player.enterDay(2);audio.play=()=>Promise.reject(new Error("NotAllowedError"));player.setEnabled(true);await Promise.resolve();
 audio.play=()=>{audio.paused=false;return Promise.resolve();};player.tryPlay();expect(audio.paused).toBe(false);audio.currentTime=16;player.dispose();expect(audio.paused).toBe(true);expect(JSON.parse(saved()!).position).toBe(16);player.tryPlay();expect(audio.paused).toBe(true);
});

test("a queued legacy cue still gets priority if the player is currently on its date",()=>{
 const {audio,player}=setup(JSON.stringify({triggered:[6,24],track:"first-snow",position:44,finished:false,pending:["waltz"]}));player.enterDay(24);expect(audio.src).toContain("dec24-waltz.m4a");
});
test("switching dates before metadata arrives does not lose a restored ordinary position",()=>{
 const audio=new AudioStub();audio.load=()=>{audio.loads++;audio.currentTime=0;};let store=JSON.stringify({triggered:[],track:"ambient-3",position:52,finished:false,ambient:{index:2,position:52}});
 const player=new GameMusicPlayer(audio as MusicAudio,"/",()=>store,value=>{store=value;},true,()=>{});player.enterDay(6);expect(JSON.parse(store).ambient.position).toBe(52);
 audio.dispatchEvent(new Event("loadedmetadata"));audio.end();audio.dispatchEvent(new Event("loadedmetadata"));expect(audio.src).toContain("ambient-03.m4a");expect(audio.currentTime).toBe(52);
});
test("Continue remembers ordinary progress made after the day-31 song has already ended",()=>{
 const {audio,player}=setup();player.enterDay(1);audio.currentTime=15;player.enterDay(31);audio.end();audio.currentTime=64;player.stopForCurtain();player.playCurtain();audio.end();expect(audio.src).toContain("ambient-01.m4a");expect(audio.currentTime).toBe(64);
});
