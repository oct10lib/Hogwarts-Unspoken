import { describe, expect, it } from "vitest";
import corrections from "../../stories/juyeon-expanded-approved-adaptations.json";
import original from "../../stories/juyeon.json";
import { juyeonDays, juyeonEndings, juyeonEndingFor, migrateJuyeonProgress } from "./juyeonStory";
import { castleLocation } from "./castleFloors";
import { knownMapPoint } from "./mapLocations";
const expanded = new Set([2, 7, 11, 13, 16, 19, 21, 22, 24, 25, 27, 29]);
describe("Juyeon approved expansion", () => {
  it("preserves all original beats outside the explicit approved correction list", () => {
    for (const day of juyeonDays) {
      const before = original[day.day - 1];
      const reviewed = { ...before, beats: before.beats.map(beat => JSON.parse(JSON.stringify(beat), (key, value) => key === "body" ? corrections.replacements.find(r => r.day === day.day && (!r.channel || r.channel === beat.channel) && r.from === value)?.to ?? value : value)) };
      if (!expanded.has(day.day)) expect(day).toEqual(reviewed);
      else expect(day.beats.filter(b => b.legacyBeat !== undefined).map(b => {
        const old = before.beats[b.legacyBeat!];
        const { id: _id, legacyBeat: _legacy, ...rest } = b;
        void _id; void _legacy;
        return { ...rest, time: old.time, place: old.place };
      })).toEqual(reviewed.beats);
    }
  });
  it("includes 16 insertion scenes and 15 independent +1 choices", () => {
    const additions = juyeonDays.flatMap(d => d.beats.filter(b => b.id?.startsWith("juyeon-x:")));
    expect(new Set(additions.map(b => b.id!.split(":").slice(0, 4).join(":"))).size).toBe(16);
    const choices = additions.filter(b => b.kind === "choice");
    expect(choices).toHaveLength(15);
    for (const b of choices) if (b.kind === "choice") {
      expect(b.options).toHaveLength(2);
      expect(b.options.map(o => o.affinity)).toEqual([1, 1]);
      expect(b.options.every(o => o.lines.length > 0)).toBe(true);
    }
    for (const beat of additions) expect(knownMapPoint(beat.place), beat.place).toBeDefined();
  });
  it("maps new classroom and the original fourth-floor old trophy room correctly", () => {
    expect(castleLocation("城堡侧翼的旧教室").room).toBe("空教室");
    expect(castleLocation("霍格沃茨·旧奖品陈列室").floor).toBe("four");
    expect(castleLocation("奖品陈列室").floor).toBe("one");
  });
  it("never rewrites Day 31 and retains Juyeon's own friends/unspoken mapping", () => {
    expect(Object.keys(juyeonEndings).sort()).toEqual(["friends", "together", "unspoken"]);
    expect([79, 80, 99, 100].map(juyeonEndingFor)).toEqual(["unspoken", "friends", "friends", "together"]);
  });
  it("migrates old beat/choice/mail coordinates once without resetting points or cursor", () => {
    const before = { day: 25, beat: 9, cursor: { position: 3 }, clues: ["juyeon-24"], affinity: 111, open: true,
      choiceHistory: { "2:7": 1, "25:4": 0 }, mailBacklog: { 11: { beat: 10, cursor: { position: 2 } } } };
    const after = migrateJuyeonProgress(before);
    expect(juyeonDays[24].beats[after.beat].legacyBeat).toBe(9);
    expect(after.affinity).toBe(111); expect(after.cursor).toEqual(before.cursor); expect(after.clues).toEqual(before.clues);
    for (const key of Object.keys(after.choiceHistory!)) {
      const [d, b] = key.split(":").map(Number);
      expect(juyeonDays[d - 1].beats[b].kind).toBe("choice");
    }
    expect(juyeonDays[10].beats[after.mailBacklog![11].beat].legacyBeat).toBe(10);
    expect(migrateJuyeonProgress(after)).toBe(after);
  });
});
