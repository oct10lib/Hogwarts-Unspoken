import { describe, expect, it, vi } from "vitest";
import worker, { csvCell, type InboxEnv } from "./cardInbox";
const assets = { fetch: vi.fn(async () => new Response("game")) };
const disabled: InboxEnv = { ASSETS: assets };
const env: InboxEnv = { ...disabled, ADMIN_PASSWORD: "test-only-long-password-1234", CARDS_DB: { prepare: () => { throw Error("must not read private DB"); } } };
const request = (path: string, init?: RequestInit) => new Request("https://game.example" + path, init);
describe("private birthday inbox boundaries", () => {
  it("preserves the static game handler", async () => {
    expect(await (await worker.fetch(request("/assets/game.js"), disabled)).text()).toBe("game");
  });
  it("keeps collection disabled when storage or password is absent", async () => {
    expect(await (await worker.fetch(request("/api/cards/status"), disabled)).json()).toEqual({ enabled: false });
    expect((await worker.fetch(request("/api/cards/submit", { method: "POST" }), disabled)).status).toBe(503);
  });
  it("does not enable uploads if the database is unavailable", async () => {
    const response = await worker.fetch(request("/api/cards/status"), env);
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ enabled: false });
  });
  it("protects both list and export without touching the DB", async () => {
    for (const path of ["/api/cards/list", "/api/cards/export"]) {
      const response = await worker.fetch(request(path), env);
      expect(response.status).toBe(401); expect(response.headers.get("Cache-Control")).toBe("no-store");
    }
  });
  it("rejects cross-origin mutations", async () => {
    const response = await worker.fetch(request("/api/cards/submit", { method: "POST", headers: { Origin: "https://another.example" } }), env);
    expect(response.status).toBe(403);
  });
  it("does not treat an invented or expired cookie as login", async () => {
    const response = await worker.fetch(request("/api/cards/list", { headers: { Cookie: "__Host-card-admin=1." + "a".repeat(32) + ".fake" } }), env);
    expect(response.status).toBe(401);
  });
  it("disables admin HTML caching and framing", async () => {
    const response = await worker.fetch(request("/admin/cards"), disabled);
    expect(response.headers.get("X-Frame-Options")).toBe("DENY");
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.text()).not.toContain(env.ADMIN_PASSWORD);
  });
  it("quotes commas, quotes and line breaks while neutralizing spreadsheet formulas", () => {
    expect(csvCell('hello,"world"\nnext')).toBe('"hello,""world""\nnext"');
    expect(csvCell(" =SUM(A1)")).toBe('"\' =SUM(A1)"');
    expect(csvCell("生日快乐！")).toBe('"生日快乐！"');
  });
});
