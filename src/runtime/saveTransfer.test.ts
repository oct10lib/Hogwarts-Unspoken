import { expect, test } from "vitest";
import { captureGameSave, decodeGameSave, encodeGameSave, restoreGameSave, saveSummary, validateGameSave, SAVE_IDENTITY_KEY } from "./saveTransfer";
class Store {
  values = new Map<string, string>(); failKey?: string;
  get length() { return this.values.size; }
  key(i: number) { return [...this.values.keys()][i] ?? null; }
  getItem(k: string) { return this.values.get(k) ?? null; }
  setItem(k: string, v: string) { if (k === this.failKey) { this.failKey = undefined; throw Error("quota"); } this.values.set(k, v); }
  removeItem(k: string) { this.values.delete(k); }
}
const progress = { day: 22, beat: 8, cursor: { position: 11 }, affinity: 76, clues: ["snow"], open: true, choiceHistory: { "6:3": 1 }, mailHistory: [{ day: 20, time: "21:00", lines: [{ body: "留给你的信" }] }], ericBirthdayCard: { draft: "希望你生日快乐", submitted: "希望你生日快乐", opened: true }, starWishEntry: { submitted: "只属于我的愿望", done: true } };
function fixture(lead = "eric", legacy = false) {
  const s = new Store(), run = legacy ? "名字-ravenclaw-6" : "source-run";
  s.setItem(SAVE_IDENTITY_KEY, JSON.stringify({ name: "名字", house: "ravenclaw", year: 6, loveInterest: lead, ...(legacy ? {} : { runId: run }), avatar: "data:image/jpeg;base64,aGk=" }));
  const suffix = lead === "jacob" ? "jacob-expanded" : lead === "hyunjae" ? "hyunjae-expanded" : lead;
  if (lead === "q") s.setItem(`foundphone-q-day01-${run}`, JSON.stringify({ version: 3, choices: ["q-day01-a", "q-expanded-18-0-selected"], readDays: [1, 2, 21], attended: { "18": true }, extraMail: [{ body: "晚安" }], mailRead: { q: 4 }, time: "19:10" }));
  else s.setItem(`hogwarts-${suffix}-v1:${run}`, JSON.stringify(progress));
  for (const [key, value] of Object.entries({ [`hogwarts-match-v1:${run}`]: { step: "done", team: "斯莱特林", stake: 5 }, [`foundphone-album-notices-v1-${run}-${lead}`]: { acknowledged: ["snow"], completedDays: [6] }, [`foundphone-hogwarts-shopping-v1-${run}`]: { wallet: 56, vault: 300, inventory: { tea: 2 }, gifts: { q: 3 } }, [`hogwarts-gift-jealousy:${run}:${lead}`]: 9, [`hogwarts-date-invitations-v1:${run}:${lead}`]: { invitations: [{ day: 18, accepted: true }], attended: [18] }, [`hogwarts-q-scene:${run}:21`]: { position: 7, letterSeen: true }, [`hogwarts-q-pub:${run}`]: [1, 2], [`foundphone-curtain-v1:${run}:${lead}`]: { screen: "seal", elapsed: 800, duration: 3000 }, [`foundphone-music-v1:${run}:${lead}`]: { day: 22, ambient: 2, time: 55 }, "foundphone-music-enabled-v1": false })) s.setItem(key, JSON.stringify(value));
  s.setItem("unrelated-session", "private"); s.setItem("hogwarts-eric-v1:other-run", JSON.stringify(progress)); return s;
}
for (const lead of ["hyunjae", "jacob", "younghoon", "q", "juyeon", "sunwoo", "eric"]) test(`lossless offline round trip: ${lead}`, async () => {
  const source = fixture(lead), save = captureGameSave(source), code = await encodeGameSave(save), target = new Store();
  const decoded = await decodeGameSave(code.replaceAll(".", ".\n")); restoreGameSave(target, decoded);
  expect([...target.values]).toEqual(save.entries.filter(e => e[0] !== SAVE_IDENTITY_KEY).concat(save.entries.filter(e => e[0] === SAVE_IDENTITY_KEY)));
  expect(save.entries.some(e => e[0] === "unrelated-session" || e[0].endsWith(":other-run"))).toBe(false);
  expect(saveSummary(decoded)).toMatchObject({ name: "名字", loveInterest: lead, day: 22 });
});
test("legacy identities without runId remain intact", async () => { const s = fixture("hyunjae", true), save = await decodeGameSave(await encodeGameSave(captureGameSave(s))); expect(save.entries.some(e => e[0].endsWith(":名字-ravenclaw-6"))).toBe(true); });
test("truncation, checksum changes and unsupported codes cannot overwrite a target", async () => {
  const target = fixture("jacob"), before = [...target.values], code = await encodeGameSave(captureGameSave(fixture()));
  await expect(decodeGameSave(code.slice(0, -10))).rejects.toThrow();
  await expect(decodeGameSave(code.replace(/^HU1\./, "HU9."))).rejects.toThrow();
  const parts = code.split("."); parts[3] = "0".repeat(64); await expect(decodeGameSave(parts.join("."))).rejects.toThrow(/损坏/); expect([...target.values]).toEqual(before);
});
test("import retains unrelated saves, removes stale fields of the imported run, and restores gifts and memories exactly", () => {
  const save = captureGameSave(fixture()), target = fixture("jacob"); target.setItem("hogwarts-eric-v1:source-run:stale", "{}"); restoreGameSave(target, save);
  expect(target.getItem("hogwarts-eric-v1:source-run:stale")).toBeNull(); expect(target.getItem("unrelated-session")).toBe("private"); expect(target.getItem("hogwarts-eric-v1:other-run")).not.toBeNull();
  expect(JSON.parse(target.getItem("hogwarts-eric-v1:source-run")!)).toEqual(progress);
});
test("an interrupted storage write rolls back the previous identity and all affected bytes", () => {
  const target = fixture("jacob"), before = new Map(target.values); target.failKey = "foundphone-hogwarts-shopping-v1-source-run";
  expect(() => restoreGameSave(target, captureGameSave(fixture()))).toThrow(/已恢复/); expect(target.values).toEqual(before);
});
test("rejects foreign storage keys, duplicate keys, malformed route state and bad JSON before writing", () => {
  for (const kind of ["foreign", "duplicate", "bad-route", "bad-json"]) {
    const save = captureGameSave(fixture());
    if (kind === "foreign") save.entries.push(["unrelated-admin", "secret"]);
    if (kind === "duplicate") save.entries.push(save.entries[0]);
    if (kind === "bad-route") save.entries = save.entries.map(e => e[0] === "hogwarts-eric-v1:source-run" ? [e[0], JSON.stringify({ ...progress, day: 80 })] : e);
    if (kind === "bad-json") save.entries.push(["hogwarts-eric-v1:source-run:broken", "{incomplete"]);
    expect(() => validateGameSave(save)).toThrow();
  }
});
test("can import uncompressed codes for browsers exporting without CompressionStream", async () => {
  const save = captureGameSave(fixture()), raw = new TextEncoder().encode(JSON.stringify(save));
  const digest = [...new Uint8Array(await crypto.subtle.digest("SHA-256", raw))].map(n => n.toString(16).padStart(2, "0")).join("");
  const base = btoa(String.fromCharCode(...raw)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
  expect(await decodeGameSave(`HU1.j.${base}.${digest}`)).toEqual(save);
});
