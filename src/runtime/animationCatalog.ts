export const animationGroups = ["开场与通用", "李贤在", "裴俊英", "金泳勋", "池昌民", "金善旴", "李柱延", "孙英宰", "七人结局页"] as const;
export type AnimationEntry = { id: string; group: typeof animationGroups[number]; title: string; date?: string; note?: string };
export const animationCharacters = [
  { id: "jacob", name: "裴俊英" }, { id: "younghoon", name: "金泳勋" }, { id: "hyunjae", name: "李贤在" },
  { id: "juyeon", name: "李柱延" }, { id: "q", name: "池昌民" }, { id: "sunwoo", name: "金善旴" }, { id: "eric", name: "孙英宰" },
] as const;
export const animationEndingKinds = ["together", "friends", "unspoken"] as const;
export const animationEndingLabels = { together: "恋人", friends: "朋友", unspoken: "未说出口" };
export const animationCatalog: readonly AnimationEntry[] = [
  { id: "cover", group: "开场与通用", title: "冬夜封面与推门转场" },
  { id: "intro", group: "开场与通用", title: "七人介绍与语音自动翻页", note: "点击播放本页开启语音。" },
  { id: "crests", group: "开场与通用", title: "四院院徽汇聚成校徽" },
  { id: "map", group: "开场与通用", title: "活点地图展开与墨迹消退" },
  { id: "wager", group: "开场与通用", date: "12月12日", title: "魁地奇竞猜纸条", note: "演示下注，不扣除正式加隆。" },
  { id: "wager-win", group: "开场与通用", date: "12月12日", title: "竞猜成功与饮品券" },
  { id: "wager-lose", group: "开场与通用", date: "12月12日", title: "竞猜未中纸条" },
  { id: "curtain", group: "开场与通用", title: "完整谢幕字幕与署名定格" },
  { id: "thanks", group: "开场与通用", title: "最后的感谢文字与金色光尘" },
  { id: "hyunjae-note", group: "李贤在", date: "12月4日", title: "图书馆悄悄话纸条" },
  { id: "hyunjae-blackberry", group: "李贤在", date: "12月13日", title: "两颗黑莓与酸脸涂鸦" },
  { id: "hyunjae-wish", group: "李贤在", date: "12月17日", title: "圣诞树许愿吊牌" },
  { id: "jacob-card-maker", group: "裴俊英", date: "12月13日", title: "制作圣诞贺卡", note: "互动界面：选择纸色、装饰与填写内容。" },
  { id: "jacob-checklist16", group: "裴俊英", date: "12月16日", title: "圣诞待办清单：部分划掉" },
  { id: "jacob-frog", group: "裴俊英", date: "12月18日", title: "巧克力蛙三张卡片选择", note: "互动界面：沿用正式版图片与中文选项。" },
  { id: "jacob-checklist21", group: "裴俊英", date: "12月21日", title: "圣诞待办清单：只剩睡到自然醒" },
  { id: "jacob-gingerbread", group: "裴俊英", date: "12月21日", title: "围巾姜饼人照片", note: "图片弹窗，A/B分支使用同一张图。" },
  { id: "jacob-letter", group: "裴俊英", date: "12月25日", title: "Jacob圣诞信封与手写信" },
  { id: "younghoon-note", group: "金泳勋", date: "12月13日", title: "三句悄悄话纸条" },
  { id: "younghoon-postcard", group: "金泳勋", date: "12月14日", title: "夜景明信片翻面与手写签名" },
  { id: "younghoon-wish", group: "金泳勋", date: "12月21日", title: "愿此刻永恒：愿望羊皮纸收卷" },
  { id: "younghoon-letter", group: "金泳勋", date: "12月25日", title: "Younghoon圣诞信封与贺卡" },
  { id: "q-tea", group: "池昌民", date: "12月11日", title: "购物清单：新增热茶" },
  { id: "q-chestnuts", group: "池昌民", date: "12月11日", title: "购物清单：圈出栗子" },
  { id: "q-gingerbread", group: "池昌民", date: "12月20日", title: "两只姜饼人照片", note: "图片弹窗。" },
  { id: "q-letter", group: "池昌民", date: "12月25日", title: "Q圣诞信封与贺卡" },
  { id: "sunwoo-truth", group: "金善旴", date: "12月5日", title: "不会说谎的羊皮纸" },
  { id: "sunwoo-write-star", group: "金善旴", date: "12月19日", title: "写下愿望并折成纸星星" },
  { id: "sunwoo-read-star", group: "金善旴", date: "12月19日", title: "匿名纸星星展开" },
  { id: "juyeon-chart", group: "李柱延", date: "12月14日", title: "星图从羊皮纸上升起" },
  { id: "juyeon-card", group: "李柱延", date: "12月25日", title: "银星圣诞贺卡展开" },
  { id: "juyeon-hat", group: "李柱延", date: "12月25日", title: "黑色折纸猫耳帽摆动" },
  ...animationEndingKinds.map(kind => ({ id: `juyeon-letter-${kind}`, group: "李柱延" as const, date: "12月31日", title: `跨年拆信：${animationEndingLabels[kind]}版` })),
  { id: "eric-star", group: "孙英宰", date: "12月8日", title: "漂浮的浅蓝色纸星星" },
  { id: "eric-birthday", group: "孙英宰", date: "12月22日", title: "玩家写生日贺卡", note: "仅本页演示，不向制作者后台发送。" },
  { id: "eric-card", group: "孙英宰", date: "12月25日", title: "Eric圣诞手写贺卡" },
  ...animationCharacters.flatMap(character => animationEndingKinds.map(kind => ({
    id: `ending-${character.id}-${kind}`, group: "七人结局页" as const, date: "12月31日", title: `${character.name}：${animationEndingLabels[kind]}结局插画与印章`,
  }))),
];
export const animationPreviewHref = (id: string) => `?preview=animation-${id}`;
export function animationByMode(mode: string | null) {
  return mode?.startsWith("animation-") ? animationCatalog.find(entry => entry.id === mode.slice(10)) : undefined;
}
