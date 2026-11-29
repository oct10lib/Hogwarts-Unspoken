import { expect, test } from "vitest";
import { GameMusicPlayer, type MusicAudio } from "./gameMusic";
class AudioStub extends EventTarget {
  src = ""; currentTime = 0; duration = 140; volume = 1; loop = true; paused = true; preload = "";
  plays = 0; loads = 0;
  play() { this.paused = false; this.plays++; return Promise.resolve(); }
  pause() { this.paused = true; }
  load() { this.loads++; this.currentTime = 0; this.dispatchEvent(new Event("loadedmetadata")); }
}
function setup(saved?: string, enabled = true) {
 const audio = new AudioStub(); let store = saved ?? null;
 const player = new GameMusicPlayer(audio as MusicAudio, "/FoundPhone-Studio/", () => store, value => { store = value; }, enabled, () => {});
 return { audio, player, saved: () => store };
}
test("assigned music starts on its day and keeps position over later days without looping", () => {
 const { audio, player } = setup(); player.enterDay(11); expect(audio.plays).toBe(0);
 player.enterDay(12); expect(audio.src).toContain("dec12-nimbus2000.m4a"); expect(audio.loop).toBe(false);
 audio.currentTime = 67; const loads = audio.loads; player.enterDay(13); player.enterDay(14);
 expect(audio.currentTime).toBe(67); expect(audio.loads).toBe(loads); expect(audio.paused).toBe(false);
});
test("24th starts the supplied waltz; finishing the day does not cut it off", () => {
 const { audio, player } = setup(); player.enterDay(24); audio.currentTime = 42;
 player.enterDay(25); expect(audio.src).toContain("dec24-waltz.m4a"); expect(audio.currentTime).toBe(42);
 expect(audio.loads).toBe(1); audio.dispatchEvent(new Event("ended")); expect(player.active).toBe(false);
 player.enterDay(25); player.enterDay(24); expect(audio.loads).toBe(1);
});
test("refresh restores unfinished music on the following day, but does not replay finished music", () => {
 const a = setup(); a.player.enterDay(12); a.audio.currentTime = 83; a.audio.dispatchEvent(new Event("timeupdate"));
 const b = setup(a.saved()!); b.audio.dispatchEvent(new Event("loadedmetadata")); b.player.enterDay(13);
 expect(b.audio.currentTime).toBe(83); expect(b.audio.paused).toBe(false);
 b.audio.dispatchEvent(new Event("ended")); const c = setup(b.saved()!); c.player.enterDay(13);
 expect(c.audio.plays).toBe(0); expect(c.audio.loads).toBe(0);
});
test("mute pauses and resumes without restarting; next assigned song waits until the unfinished song ends", () => {
 const { audio, player } = setup(); player.enterDay(12); audio.currentTime = 20;
 player.setEnabled(false); player.enterDay(13); expect(audio.paused).toBe(true);
 player.setEnabled(true); expect(audio.currentTime).toBe(20); expect(audio.paused).toBe(false);
 player.enterDay(24); expect(audio.src).toContain("dec12-nimbus2000.m4a"); expect(audio.currentTime).toBe(20);
 audio.paused = true; audio.dispatchEvent(new Event("ended"));
 expect(audio.src).toContain("dec24-waltz.m4a"); expect(audio.currentTime).toBe(0);
});
test("autoplay rejection can be retried, and disposal stops audio and saves the position", async () => {
 const { audio, player, saved } = setup(undefined, false); player.enterDay(12);
 audio.play = () => Promise.reject(new Error("NotAllowedError")); player.setEnabled(true); await Promise.resolve();
 audio.play = () => { audio.paused = false; return Promise.resolve(); }; player.tryPlay(); expect(audio.paused).toBe(false);
 audio.currentTime = 16; player.dispose(); expect(audio.paused).toBe(true); expect(JSON.parse(saved()!).position).toBe(16);
 player.tryPlay(); expect(audio.paused).toBe(true);
});
test("pending assigned music survives refresh and starts only after the current song ends", () => {
 const a = setup(); a.player.enterDay(12); a.audio.currentTime = 61; a.audio.dispatchEvent(new Event("timeupdate")); a.player.enterDay(24);
 const b = setup(a.saved()!); b.player.enterDay(25); expect(b.audio.src).toContain("dec12-nimbus2000.m4a"); expect(b.audio.currentTime).toBe(61);
 b.audio.paused = true; b.audio.dispatchEvent(new Event("ended")); expect(b.audio.src).toContain("dec24-waltz.m4a"); expect(b.audio.currentTime).toBe(0); expect(b.audio.loop).toBe(false);
});
test("all three supplied tracks stay in date order without cutting off unfinished music", () => {
 const {audio, player} = setup(); player.enterDay(6); audio.currentTime = 30;
 player.enterDay(7); player.enterDay(12); player.enterDay(24);
 expect(audio.src).toContain("dec06-first-snow.m4a"); expect(audio.currentTime).toBe(30);
 audio.paused=true; audio.dispatchEvent(new Event("ended")); expect(audio.src).toContain("dec12-nimbus2000.m4a");
 audio.paused=true; audio.dispatchEvent(new Event("ended")); expect(audio.src).toContain("dec24-waltz.m4a");
 audio.dispatchEvent(new Event("ended")); expect(player.active).toBe(false);
});
test("31st music is stopped at the curtain boundary and cannot leak into the next scene", () => {
 const {audio,player,saved}=setup();player.enterDay(31);audio.currentTime=73;
 expect(audio.src).toContain("dec31-finale.m4a");expect(player.active).toBe(true);
 player.stopForCurtain();expect(audio.paused).toBe(true);expect(player.active).toBe(false);
 player.enterDay(31);expect(audio.paused).toBe(true);
 const restored=setup(saved()!);restored.player.enterDay(31);expect(restored.audio.plays).toBe(0);
});
test("advancing beyond December 31 clears any remaining queued songs", () => {
 const {audio,player,saved}=setup();player.enterDay(24);player.enterDay(31);player.enterDay(32);
 expect(audio.paused).toBe(true);expect(JSON.parse(saved()!).pending).toEqual([]);
 audio.dispatchEvent(new Event("ended"));expect(player.active).toBe(false);
});
test("Continue switches from December 31 to Fireworks immediately, clearing queued calendar music", () => {
 const {audio,player,saved}=setup();player.enterDay(31);audio.currentTime=29;player.playCurtain();
 expect(audio.src).toContain("curtain-fireworks.m4a");expect(audio.currentTime).toBe(0);expect(audio.paused).toBe(false);
 expect(JSON.parse(saved()!).pending).toEqual([]);expect(audio.loop).toBe(false);
 player.enterDay(31);expect(audio.src).toContain("curtain-fireworks.m4a");
});
