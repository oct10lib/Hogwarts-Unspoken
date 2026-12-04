import { afterEach, expect, it, vi } from "vitest";
import { deliverBirthdayCard } from "./cardDelivery";
afterEach(() => vi.unstubAllGlobals());
it("sends only the explicit card and player name, hashing the local identity and deduplicating retries", async () => {
  const fetch = vi.fn(async (_url: string, _init: RequestInit) => Response.json({ ok: true })); vi.stubGlobal("fetch", fetch);
  await deliverBirthdayCard("private-run-key", "玩家", "生日快乐\nEric！");
  await deliverBirthdayCard("private-run-key", "玩家", "生日快乐\nEric！");
  const first = JSON.parse(fetch.mock.calls[0][1].body as string);
  const second = JSON.parse(fetch.mock.calls[1][1].body as string);
  expect(first).toEqual(second);
  expect(Object.keys(first).sort()).toEqual(["body", "id", "name"]);
  expect(first.id).toMatch(/^[a-f0-9]{64}$/);
  expect(JSON.stringify(first)).not.toContain("private-run-key");
  expect(first.body).toBe("生日快乐\nEric！");
});
it("reports failed delivery instead of claiming success", async () => {
  vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "offline" }, { status: 503 })));
  await expect(deliverBirthdayCard("run", "玩家", "贺卡")).rejects.toThrow("未能送达");
});
