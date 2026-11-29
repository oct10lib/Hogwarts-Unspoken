export const references = [
  ["Original Novels by J. K. Rowling", "J. K. Rowling 创作的《哈利·波特》系列原著及魔法世界观。"],
  ["Harry Potter and the Goblet of Fire", "《哈利·波特与火焰杯》中的圣诞舞会情节及相关设定。"],
  ["Harry Potter Encyclopedia", "哈利·波特百科全书中的霍格沃茨城堡布局、各教室的位置，以及对角巷与霍格莫德村的商店及地理设定。"],
  ["Marauder’s Map", "活点地图的概念及游戏内魔法地图的设计灵感。"],
  ["Quidditch", "魁地奇比赛的规则及相关设定。"],
  ["Wizard’s Chess", "巫师棋的规则及相关设定。"],
] as const;
export const musicCredits = [
  ["Hedwig’s Theme", "John Williams · 2001", "Harry Potter and the Philosopher’s Stone"],
  ["Harry’s Wondrous World", "John Williams · 2001", "Harry Potter and the Philosopher’s Stone"],
  ["Hogwarts’ Hymn", "Patrick Doyle · 2005", "Harry Potter and the Goblet of Fire"],
  ["Christmas at Hogwarts", "John Williams · 2001", "Harry Potter and the Philosopher’s Stone"],
  ["Nimbus 2000", "John Williams · 2001", "Harry Potter and the Philosopher’s Stone"],
  ["Fireworks", "Nicholas Hooper · 2007", "Harry Potter and the Order of the Phoenix"],
  ["Potter Waltz", "Patrick Doyle · 2005", "Harry Potter and the Goblet of Fire"],
  ["Lumos! (Hedwig’s Theme)", "John Williams · 2004", "Harry Potter and the Prisoner of Azkaban"],
] as const;
export const curtainThanks = [
  "感谢你的赴约",
  "不必急着告别\n霍格沃茨还有下一个冬天",
  "Thank you for sharing this winter with us.",
  "There's no need to say goodbye just yet. There is always another winter at Hogwarts.",
] as const;
export const creditCopyright = "All music rights belong to their respective copyright holders.";
export const curtainSeal = ["SEALED BY Seon-i", "ONE WINTER, SEVEN STORIES", "EST. 2026"] as const;
export type CurtainSnapshot = { screen: "credits" | "seal" | "thanks" | "review"; elapsed: number; duration: number };
export const curtainStorageKey = (run: string) => `foundphone-curtain-v1:${run}`;
export function readCurtainSnapshot(key: string): CurtainSnapshot | undefined {
  try { const saved = JSON.parse(localStorage.getItem(key) ?? "null") as CurtainSnapshot | null;
    if (saved && ["credits", "seal", "thanks", "review"].includes(saved.screen) && Number.isFinite(saved.elapsed) && Number.isFinite(saved.duration)) return saved;
  } catch { /* No curtain progress has been saved. */ }
}
export function writeCurtainSnapshot(key: string, snapshot: CurtainSnapshot, preview = false) {
  try { if (!preview) localStorage.setItem(key, JSON.stringify(snapshot)); } catch { /* Keep the current session usable. */ }
}
