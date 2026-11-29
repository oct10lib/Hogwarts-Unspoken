/** Authored opening quotes; order is oldest to youngest, not route order. */
export const studentArchive = [
  { id: "jacob", name: "裴俊英", korean: "배준영", roman: "Bae Junyoung", born: "1997-05-30", house: "hufflepuff", chinese: "如果这个冬天有什么值得留下的回忆，我希望照片里也有你。", quote: "이번 겨울에 간직할 만한 추억이 있다면, 그 사진 속에 너도 있었으면 좋겠어." },
  { id: "younghoon", name: "金泳勋", korean: "김영훈", roman: "Kim Younghoon", born: "1997-08-08", house: "ravenclaw", chinese: "如果我们注定会在某个地方相遇，那为什么不能是今天？", quote: "우리가 어딘가에서 만날 운명이라면, 그게 오늘이어도 되지 않을까?" },
  { id: "hyunjae", name: "李贤在", korean: "이재현", roman: "Lee Hyunjae", born: "1997-09-13", house: "gryffindor", chinese: "走吧，今年冬天还有很多地方想带你去。", quote: "가자. 이번 겨울엔 너랑 같이 가고 싶은 곳이 많아." },
  { id: "juyeon", name: "李柱延", korean: "이주연", roman: "Lee Juyeon", born: "1998-01-15", house: "slytherin", chinese: "有些话不必急着说出口，我们还有一整个冬天。", quote: "어떤 말은 서둘러 꺼내지 않아도 돼. 우리에겐 아직 겨울이 통째로 남아 있으니까." },
  { id: "q", name: "池昌民", korean: "지창민", roman: "Ji Changmin", born: "1998-11-05", house: "ravenclaw", chinese: "嘘，接下来的事情，是我们之间的秘密。", quote: "쉿, 지금부터는 우리 둘만의 비밀이야." },
  { id: "sunwoo", name: "金善旴", korean: "김선우", roman: "Kim Sunwoo", born: "2000-04-12", house: "gryffindor", chinese: "别太相信预言课上的那些话，故事的结局应该由你决定。", quote: "점술 수업에서 들은 말들을 너무 믿지는 마. 이야기의 결말은 네가 정하는 거니까." },
  { id: "eric", name: "孙英宰", korean: "손영재", roman: "Sohn Youngjae", born: "2000-12-22", house: "gryffindor", chinese: "今年的第一场雪，你可不许偷偷和别人看！", quote: "올해 첫눈은 몰래 다른 사람이랑 보면 안 돼!" },
] as const;
export const archiveHouses = {
  hufflepuff: { name: "赫奇帕奇", english: "Hufflepuff", glyph: "H" },
  ravenclaw: { name: "拉文克劳", english: "Ravenclaw", glyph: "R" },
  gryffindor: { name: "格兰芬多", english: "Gryffindor", glyph: "G" },
  slytherin: { name: "斯莱特林", english: "Slytherin", glyph: "S" },
};
export const archiveMedia = (id: string, kind: "portrait" | "voice") => `${import.meta.env.BASE_URL}intro/${id}-${kind}.${kind === "portrait" ? "png" : "m4a"}`;
let voice: HTMLAudioElement | undefined;
export function archiveVoice() { return voice ??= new Audio(); }
/** Called inside the original cover click so later narration can use the same unlocked element. */
export function prepareArchiveVoice() {
  const audio = archiveVoice();
  audio.src = archiveMedia(studentArchive[0].id, "voice");
  audio.muted = true;
  void audio.play().then(() => { audio.pause(); audio.currentTime = 0; }).catch(() => { /* A visible retry remains available. */ });
}

let openingMusic: HTMLAudioElement | undefined;
export function startArchiveMusic() {
  if (!openingMusic) { openingMusic = new Audio(`${import.meta.env.BASE_URL}intro/opening-music.m4a`); openingMusic.loop = true; openingMusic.volume = .28; }
  void openingMusic.play().catch(() => { /* Retry on narration's visible play control. */ });
}
export function duckArchiveMusic(speaking: boolean) { if (openingMusic) openingMusic.volume = speaking ? .10 : .28; }
export function stopArchiveMusic() { if (openingMusic) { openingMusic.pause(); openingMusic.currentTime = 0; } }
