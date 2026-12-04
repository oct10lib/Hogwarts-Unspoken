export const SAVE_IDENTITY_KEY = "foundphone-hogwarts-identity-v1";
const MUSIC = "foundphone-music-enabled-v1";
const LIMIT = 8 * 1024 * 1024;
const PREFIXES = ["hogwarts-jacob-expanded-v1:", "hogwarts-hyunjae-expanded-v1:", "hogwarts-jcode-v1:", "hogwarts-younghoon-v1:", "hogwarts-sunwoo-v1:", "hogwarts-juyeon-v1:", "hogwarts-eric-v1:", "foundphone-q-day01-", "foundphone-hogwarts-shopping-v1-", "foundphone-album-notices-v1-", "hogwarts-gift-jealousy:", "hogwarts-match-v1:", "hogwarts-q-owlpost:", "hogwarts-jcode-owlpost:", "hogwarts-younghoon-mail:", "hogwarts-date-invitations-v1:", "hogwarts-q-pub:", "hogwarts-q-scene:", "foundphone-curtain-v1:", "foundphone-music-v1:"];
export const SAVE_LEADS: Record<string, string> = { hyunjae: "李贤在", jacob: "裴俊英", younghoon: "金泳勋", q: "池昌民", juyeon: "李柱延", sunwoo: "金善旴", eric: "孙英宰" };
export const SAVE_HOUSES: Record<string, string> = { gryffindor: "格兰芬多", slytherin: "斯莱特林", ravenclaw: "拉文克劳", hufflepuff: "赫奇帕奇" };
type SaveIdentity = { name: string; house: string; year: number; loveInterest: string; runId?: string; avatar?: string };
export type GameSave = { format: "hogwarts-unspoken-save"; version: 1; exportedAt: string; entries: [string, string][] };
type Store = Pick<Storage, "length" | "key" | "getItem" | "setItem" | "removeItem">;
function identityFrom(raw: string): SaveIdentity {
  const i = JSON.parse(raw);
  if (!i || typeof i.name !== "string" || !i.name.trim() || i.name.length > 200 || !Object.hasOwn(SAVE_HOUSES, i.house) || !Object.hasOwn(SAVE_LEADS, i.loveInterest) || ![5, 6, 7].includes(i.year) || (i.runId !== undefined && (typeof i.runId !== "string" || !i.runId || i.runId.length > 200 || [...i.runId].some(c => c.charCodeAt(0) < 32)))) throw Error("存档中的玩家资料无效。");
  return i;
}
function belongs(key: string, i: SaveIdentity) {
  if (key === SAVE_IDENTITY_KEY || key === MUSIC) return true;
  const run = i.runId ?? [i.name, i.house, i.year].join("-");
  return PREFIXES.some(prefix => key === prefix + run || key.startsWith(prefix + run + ":") || (prefix === "foundphone-album-notices-v1-" && key.startsWith(prefix + run + "-")));
}
function keys(store: Store) { return Array.from({ length: store.length }, (_, n) => store.key(n)).filter((k): k is string => k !== null); }
export function validateGameSave(input: unknown): GameSave {
  const s = input as GameSave;
  if (!s || s.format !== "hogwarts-unspoken-save" || s.version !== 1 || !Number.isFinite(Date.parse(s.exportedAt)) || !Array.isArray(s.entries) || s.entries.length > 500) throw Error("不是可识别的 Hogwarts Unspoken 存档，或版本不兼容。");
  if (s.entries.some(e => !Array.isArray(e) || e.length !== 2 || typeof e[0] !== "string" || typeof e[1] !== "string")) throw Error("存档数据不完整。");
  if (new Set(s.entries.map(e => e[0])).size !== s.entries.length) throw Error("存档包含重复记录。");
  const raw = s.entries.find(e => e[0] === SAVE_IDENTITY_KEY)?.[1];
  if (!raw) throw Error("存档缺少玩家资料。");
  const i = identityFrom(raw);
  if (s.entries.some(([k]) => !belongs(k, i))) throw Error("存档包含不属于此轮游戏的记录。");
  for (const [key, value] of s.entries) {
    let record: unknown;
    try { record = JSON.parse(value); } catch { throw Error("存档记录损坏，请重新导出。"); }
    if (/^hogwarts-(?:jacob-expanded|hyunjae-expanded|jcode|younghoon|sunwoo|juyeon|eric)-v1:/.test(key)) {
      const p = record as { day?: number; affinity?: number; beat?: number; cursor?: { position?: number }; clues?: unknown } | null;
      if (!p || !Number.isInteger(p.day) || p.day! < 1 || p.day! > 31 || !Number.isInteger(p.beat) || p.beat! < 0 || !Number.isFinite(p.affinity) || !p.cursor || !Number.isInteger(p.cursor.position) || p.cursor.position! < 0 || !Array.isArray(p.clues)) throw Error("剧情进度记录不完整，请重新导出。");
    }
  }
  if (new TextEncoder().encode(JSON.stringify(s)).length > LIMIT) throw Error("存档过大，无法安全导入。");
  return s;
}
export function captureGameSave(store: Store): GameSave {
  const raw = store.getItem(SAVE_IDENTITY_KEY);
  if (!raw) throw Error("当前浏览器没有可导出的游戏进度，请在原来游玩的浏览器打开旧网址。");
  const i = identityFrom(raw);
  const entries: [string, string][] = keys(store).filter(k => belongs(k, i)).sort().map(k => [k, store.getItem(k)!]);
  return validateGameSave({ format: "hogwarts-unspoken-save", version: 1, exportedAt: new Date().toISOString(), entries });
}
export function saveSummary(s: GameSave) {
  const identity = identityFrom(s.entries.find(e => e[0] === SAVE_IDENTITY_KEY)![1]);
  const run = identity.runId ?? [identity.name, identity.house, identity.year].join("-");
  const prefix = identity.loveInterest === "jacob" ? "jacob-expanded" : identity.loveInterest === "hyunjae" ? "hyunjae-expanded" : identity.loveInterest;
  let day: number | undefined;
  try { day = JSON.parse(s.entries.find(e => e[0] === `hogwarts-${prefix}-v1:${run}`)?.[1] ?? "null")?.day; } catch { /* Older records can omit a scene checkpoint. */ }
  if (identity.loveInterest === "q") {
    try { const q = JSON.parse(s.entries.find(e => e[0] === `foundphone-q-day01-${run}`)?.[1] ?? "null"); day = Math.min(31, Math.max(0, ...(q?.readDays ?? []).filter((d: unknown) => Number.isInteger(d))) + 1); } catch { /* Keep the date unspecified if absent. */ }
  }
  return { ...identity, day: Number.isInteger(day) && day! >= 1 && day! <= 31 ? day : undefined, exportedAt: s.exportedAt };
}
async function bounded(stream: ReadableStream<Uint8Array>) {
  const reader = stream.getReader(), chunks: Uint8Array[] = []; let size = 0;
  try { for (;;) { const { value, done } = await reader.read(); if (done) break; size += value.length; if (size > LIMIT) { await reader.cancel(); throw Error("存档过大，无法安全导入。"); } chunks.push(value); } } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size); let offset = 0; for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; } return bytes;
}
async function digest(bytes: Uint8Array) { return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new Uint8Array(bytes).buffer))].map(n => n.toString(16).padStart(2, "0")).join(""); }
function base64(bytes: Uint8Array) { let s = ""; for (let n = 0; n < bytes.length; n += 32768) s += String.fromCharCode(...bytes.subarray(n, n + 32768)); return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, ""); }
export async function encodeGameSave(save: GameSave) {
  const raw = new TextEncoder().encode(JSON.stringify(validateGameSave(save)));
  const compressed = typeof CompressionStream !== "undefined";
  const bytes = compressed ? await bounded(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))) : raw;
  return `HU1.${compressed ? "g" : "j"}.${base64(bytes)}.${await digest(bytes)}`;
}
export async function decodeGameSave(code: string): Promise<GameSave> {
  if (code.length > LIMIT * 2) throw Error("存档码过长，请选择正确的存档文件。");
  const parts = code.replace(/\s/g, "").split(".");
  if (parts.length !== 4 || parts[0] !== "HU1" || !["g", "j"].includes(parts[1]) || !/^[A-Za-z0-9_-]+$/.test(parts[2]) || !/^[a-f0-9]{64}$/.test(parts[3])) throw Error("存档码格式不正确，请完整复制，或选择存档文件。");
  const bytes = Uint8Array.from(atob(parts[2].replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
  if (bytes.length > LIMIT || await digest(bytes) !== parts[3]) throw Error("存档码不完整或已损坏，请重新导出。");
  if (parts[1] === "g" && typeof DecompressionStream === "undefined") throw Error("此浏览器不支持解压存档，请更新浏览器后重试。");
  try { const raw = parts[1] === "g" ? await bounded(new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"))) : bytes; return validateGameSave(JSON.parse(new TextDecoder().decode(raw))); } catch (error) { if (error instanceof Error && /存档/.test(error.message)) throw error; throw Error("存档无法读取，请重新导出。"); }
}
export function restoreGameSave(store: Store, input: GameSave) {
  const save = validateGameSave(input), i = saveSummary(save);
  const affected = new Set([...keys(store).filter(k => belongs(k, i)), ...save.entries.map(e => e[0])]);
  const before = [...affected].map(k => [k, store.getItem(k)] as const);
  try {
    for (const k of affected) if (!save.entries.some(e => e[0] === k)) store.removeItem(k);
    for (const [k, v] of save.entries) if (k !== SAVE_IDENTITY_KEY) store.setItem(k, v);
    store.setItem(SAVE_IDENTITY_KEY, save.entries.find(e => e[0] === SAVE_IDENTITY_KEY)![1]);
  } catch {
    // Free imported data before restoring the previous bytes, including the identity.
    try { for (const k of affected) store.removeItem(k); for (const [k, v] of before) if (v !== null) store.setItem(k, v); }
    catch { throw Error("浏览器拒绝写入存档，无法完成恢复。请保留导出的存档文件并检查浏览器储存权限。"); }
    throw Error("浏览器无法保存导入的进度，原存档已恢复。请检查储存空间后重试。");
  }
}
