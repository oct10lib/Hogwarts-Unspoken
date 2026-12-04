import { adminPage } from "./cardInboxPage";

type Card = { id: string; player_name: string; body: string; created_at: string };
interface Statement {
  bind(...values: (string | number)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface InboxEnv {
  CARDS_DB?: { prepare(sql: string): Statement };
  ADMIN_PASSWORD?: string;
  ASSETS: { fetch(request: Request): Promise<Response> };
}
const cookieName = "__Host-card-admin";
const security = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" };
const encoder = new TextEncoder();
const hex = (bytes: ArrayBuffer) => [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2, "0")).join("");
async function digest(value: string) { return hex(await crypto.subtle.digest("SHA-256", encoder.encode(value))); }
async function sign(value: string, secret: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, encoder.encode(value)));
}
function json(data: unknown, status = 200, extra = {}) {
  return Response.json(data, { status, headers: { ...security, ...extra } });
}
async function input(request: Request) {
  if (!request.headers.get("Content-Type")?.startsWith("application/json")) throw new Error("格式不正确");
  if (Number(request.headers.get("Content-Length")) > 24000) throw new Error("内容太长");
  const reader = request.body?.getReader();
  if (!reader) throw new Error("内容不能为空");
  let size = 0; const chunks: Uint8Array[] = [];
  while (true) {
    const { value, done } = await reader.read(); if (done) break;
    size += value.byteLength;
    if (size > 24000) { await reader.cancel(); throw new Error("内容太长"); }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size); let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}
async function authenticated(request: Request, secret: string) {
  const token = request.headers.get("Cookie")?.split(";").map(x => x.trim()).find(x => x.startsWith(cookieName + "="))?.slice(cookieName.length + 1);
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 3 || !/^\d+$/.test(parts[0]) || !/^[a-f0-9]{32}$/.test(parts[1])) return false;
  const expiry = Number(parts[0]);
  if (expiry <= Date.now() || expiry > Date.now() + 8 * 3600000) return false;
  return token === `${parts[0]}.${parts[1]}.${await sign(`${parts[0]}.${parts[1]}`, secret)}`;
}
const schemaReady = new WeakMap<NonNullable<InboxEnv["CARDS_DB"]>, Promise<void>>();
async function ensureSchema(env: InboxEnv) {
  const db = env.CARDS_DB!;
  let pending = schemaReady.get(db);
  if (!pending) {
    pending = (async () => {
      await db.prepare("CREATE TABLE IF NOT EXISTS birthday_cards (id TEXT PRIMARY KEY, player_name TEXT NOT NULL, body TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')))").run();
      await db.prepare("CREATE INDEX IF NOT EXISTS birthday_cards_created ON birthday_cards(created_at,id)").run();
      await db.prepare("CREATE TABLE IF NOT EXISTS inbox_limits (bucket TEXT PRIMARY KEY,count INTEGER NOT NULL,expires INTEGER NOT NULL)").run();
    })();
    schemaReady.set(db, pending);
    pending.catch(() => schemaReady.delete(db));
  }
  await pending;
}
async function limited(request: Request, env: InboxEnv, action: string, max: number) {
  await ensureSchema(env);
  const now = Date.now();
  const ip = request.headers.get("CF-Connecting-IP") || "local";
  const bucket = await digest(`${env.ADMIN_PASSWORD}:${action}:${Math.floor(now / 600000)}:${ip}`);
  await env.CARDS_DB!.prepare("DELETE FROM inbox_limits WHERE expires < ?").bind(now).run();
  const row = await env.CARDS_DB!.prepare("INSERT INTO inbox_limits(bucket,count,expires) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 RETURNING count").bind(bucket, now + 1200000).first<{ count: number }>();
  return !row || row.count > max;
}
export function csvCell(value: string) {
  return `"${(/^[\s\uFEFF]*[=+@-]/.test(value) ? "'" : "") + value.replaceAll('"', '""')}"`;
}
export default {
  async fetch(request: Request, env: InboxEnv): Promise<Response> {
    const url = new URL(request.url), path = url.pathname;
    if (path === "/admin/cards" || path === "/admin/cards/") return new Response(adminPage, { headers: { ...security, "Content-Type": "text/html; charset=utf-8", "X-Frame-Options": "DENY", "Content-Security-Policy": "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'" } });
    if (!path.startsWith("/api/cards/")) return env.ASSETS.fetch(request);
    const enabled = Boolean(env.CARDS_DB && env.ADMIN_PASSWORD && env.ADMIN_PASSWORD.length >= 20);
    if (path === "/api/cards/status" && request.method === "GET") {
      if (!enabled) return json({ enabled: false });
      try { await ensureSchema(env); return json({ enabled: true }); }
      catch { return json({ enabled: false }, 503); }
    }
    if (!enabled) return json({ error: "贺卡后台尚未启用，请稍后重试。" }, 503);
    if (request.method !== "GET" && request.headers.get("Origin") !== url.origin) return json({ error: "请求来源不正确" }, 403);
    try {
      if (path === "/api/cards/login" && request.method === "POST") {
        if (await limited(request, env, "login", 8)) return json({ error: "尝试次数过多，请十分钟后再试。" }, 429);
        const data = await input(request);
        if (typeof data.password !== "string" || await digest(data.password) !== await digest(env.ADMIN_PASSWORD!)) return json({ error: "登录口令不正确" }, 401);
        const payload = `${Date.now() + 8 * 3600000}.${hex(crypto.getRandomValues(new Uint8Array(16)).buffer)}`;
        return json({ ok: true }, 200, { "Set-Cookie": `${cookieName}=${payload}.${await sign(payload, env.ADMIN_PASSWORD!)}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=28800` });
      }
      if (path === "/api/cards/submit" && request.method === "POST") {
        if (await limited(request, env, "submit", 30)) return json({ error: "提交过于频繁，请稍后重试。" }, 429);
        const data = await input(request);
        if (typeof data.id !== "string" || !/^[a-f0-9]{64}$/.test(data.id) || typeof data.name !== "string" || !data.name.trim() || data.name.length > 80 || typeof data.body !== "string" || !data.body.trim() || data.body.length > 4000) return json({ error: "请填写姓名和不超过4000字的祝福。" }, 400);
        const existing = await env.CARDS_DB!.prepare("SELECT id FROM birthday_cards WHERE id=?").bind(data.id).first();
        if (!existing) await env.CARDS_DB!.prepare("INSERT OR IGNORE INTO birthday_cards(id,player_name,body) VALUES(?,?,?)").bind(data.id, data.name, data.body).run();
        return json({ ok: true });
      }
      if (!await authenticated(request, env.ADMIN_PASSWORD!)) return json({ error: "请先登录" }, 401);
      if (path === "/api/cards/logout" && request.method === "POST") return json({ ok: true }, 200, { "Set-Cookie": `${cookieName}=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0` });
      if (path === "/api/cards/list" && request.method === "GET") {
        const page = Math.max(0, Math.min(100000, Number(url.searchParams.get("page")) || 0));
        const cards = await env.CARDS_DB!.prepare("SELECT id,player_name,body,created_at FROM birthday_cards ORDER BY created_at DESC,id DESC LIMIT 51 OFFSET ?").bind(Math.floor(page) * 50).all<Card>();
        return json({ cards: cards.results.slice(0, 50), more: cards.results.length > 50 });
      }
      if (path === "/api/cards/export" && request.method === "GET") {
        // Stream in bounded batches so exporting does not truncate a busy inbox.
        const stream = new ReadableStream<Uint8Array>({ async start(controller) {
          try {
            controller.enqueue(encoder.encode('\uFEFF姓名,提交时间（UTC）,贺卡内容\r\n'));
            let lastDate = "", lastId = "";
            while (true) {
              const rows = await env.CARDS_DB!.prepare("SELECT id,player_name,body,created_at FROM birthday_cards WHERE created_at > ? OR (created_at = ? AND id > ?) ORDER BY created_at,id LIMIT 200").bind(lastDate, lastDate, lastId).all<Card>();
              if (!rows.results.length) break;
              for (const card of rows.results) controller.enqueue(encoder.encode([card.player_name, card.created_at, card.body].map(csvCell).join(",") + "\r\n"));
              const last = rows.results.at(-1)!; lastDate = last.created_at; lastId = last.id;
            }
            controller.close();
          } catch (error) { controller.error(error); }
        } });
        return new Response(stream, { headers: { ...security, "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="eric-birthday-cards.csv"' } });
      }
      return json({ error: "页面不存在" }, 404);
    } catch { return json({ error: "暂时无法处理，请稍后重试。" }, 400); }
  },
};
