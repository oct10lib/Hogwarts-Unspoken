import { describe, expect, it } from "vitest";
import { younghoonDays, younghoonEndings, younghoonMailSteps } from "./younghoonStory";
import { castleLocation } from "./castleFloors";
const body = (day: number) => JSON.stringify(younghoonDays[day - 1]);
describe("approved Younghoon continuity repairs", () => {
  it("removes stale editing notes from both possible mailbox replies", () => {
    for (const day of [14, 16]) {
      const beat = younghoonDays[day - 1].beats.find(b => b.kind === "mail");
      if (beat?.kind !== "mail") throw new Error("missing mail");
      for (const option of [0, 1]) expect(JSON.stringify(younghoonMailSteps(beat.mail, option))).not.toMatch(/> 重要|> Day16|不进入魔法相册|不恢复冗长/);
    }
  });
  it("uses only branch-independent recollections in common dialogue and mail", () => {
    expect(body(3)).toContain("前天墨水留下的痕迹"); expect(body(3)).not.toContain("今天谢谢你陪我在书架之间");
    expect(body(16)).not.toContain("你不是说会躲开吗"); expect(body(16)).not.toContain("明明是你先说自己能躲开");
    expect(body(21)).not.toContain("不是说十五分钟吗");
    expect(body(26)).not.toContain("昨天不是猜到一半了吗");
    expect(body(27)).not.toContain("现在不是带你来了"); expect(body(27)).toContain("昨天不是带你来了吗");
    expect(body(28)).not.toContain("你说我讲自己喜欢的东西时，会变得不一样");
    expect(body(30)).toContain("前天你说不想再看那么厚的书");
  });
  it("keeps the old dance classroom on the third floor and the approved cross-year card date", () => {
    expect(younghoonDays[23].place).toBe("三楼空教室外");
    expect(castleLocation(younghoonDays[23].place).floor).toBe("three");
    expect(body(31)).toContain("还有另一张画着舞步的草稿");
    expect(body(31)).toContain("旧年的最后一夜");
    expect(JSON.stringify(younghoonEndings)).not.toContain("明年才能打开");
    expect(JSON.stringify(younghoonEndings)).not.toContain("明年应该就能打开");
  });
  it("retains the optional author-decision passages the user explicitly left unchanged", () => {
    expect(body(5)).toContain("拿到了我等了很久的书");
    expect(body(5)).toContain("我记得你前几天说想去那里看看");
    expect(body(26)).toContain("圣诞节后的第二天");
    expect(body(28)).toContain("项目负责人的回复");
    expect(body(31)).toContain("我喜欢你");
  });
});
