import { describe, expect, it } from "vitest";
import { animationByMode, animationCatalog, animationCharacters, animationEndingKinds, animationGroups, animationPreviewHref } from "./animationCatalog";
describe("isolated animation preview catalog", () => {
  it("has stable unique links that resolve to the intended item", () => {
    expect(new Set(animationCatalog.map(entry => entry.id)).size).toBe(animationCatalog.length);
    for (const entry of animationCatalog) {
      const mode = new URLSearchParams(animationPreviewHref(entry.id)).get("preview");
      expect(animationByMode(mode)).toBe(entry);
      expect(animationGroups).toContain(entry.group);
    }
  });
  it("does not take over normal gameplay, day previews or unknown links", () => {
    for (const mode of [null, "intro", "curtain", "eric-day22", "animations", "animation-missing"]) expect(animationByMode(mode)).toBeUndefined();
  });
  it("offers all seven characters' three ending illustrations without changing their thresholds", () => {
    for (const character of animationCharacters) for (const kind of animationEndingKinds) {
      expect(animationCatalog.find(entry => entry.id === `ending-${character.id}-${kind}`)).toBeDefined();
    }
  });
  it("retains distinct authored checklist states and all three Juyeon letters", () => {
    for (const id of ["q-tea", "q-chestnuts", "jacob-checklist16", "jacob-checklist21", ...animationEndingKinds.map(kind => `juyeon-letter-${kind}`)]) expect(animationCatalog.find(entry => entry.id === id)).toBeDefined();
  });
});
