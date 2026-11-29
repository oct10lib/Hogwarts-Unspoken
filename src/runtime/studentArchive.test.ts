import { describe, expect, it } from "vitest";
import { archiveHouses, studentArchive } from "./studentArchive";
describe("opening student archive", () => {
  it("orders all seven by descending age with the supplied Roman spelling", () => {
    expect(studentArchive.map(s => s.id)).toEqual(["jacob", "younghoon", "hyunjae", "juyeon", "q", "sunwoo", "eric"]);
    expect(studentArchive.map(s => s.born)).toEqual(studentArchive.map(s => s.born).sort());
    expect(studentArchive.find(s => s.id === "hyunjae")?.roman).toBe("Lee Hyunjae");
  });
  it("preserves actual route houses and paired authored Chinese/Korean quotes", () => {
    expect(studentArchive.map(s => s.house)).toEqual(["hufflepuff", "ravenclaw", "gryffindor", "slytherin", "ravenclaw", "gryffindor", "gryffindor"]);
    for (const s of studentArchive) { expect(archiveHouses[s.house]).toBeTruthy(); expect(s.chinese.length).toBeGreaterThan(10); expect(s.quote).toMatch(/[가-힣]/); }
    expect(studentArchive[6].chinese).toBe("今年的第一场雪，你可不许偷偷和别人看！");
  });
});
