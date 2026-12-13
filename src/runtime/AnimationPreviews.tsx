import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { animationByMode, animationCatalog, animationGroups, animationPreviewHref, type AnimationEntry } from "./animationCatalog";
import { HogwartsCover } from "./HogwartsCover";
import { StudentArchive } from "./StudentArchive";
import { CrestTransition } from "./CrestTransition";
import { MaraudersMap } from "./MaraudersMap";
import { CurtainPreview } from "./CurtainPreview";
import { LibraryPaperNote } from "./LibraryPaperNote";
import { HyunjaeBlackberryNote } from "./HyunjaeBlackberryNote";
import { WinterWishTag } from "./WinterWishTag";
import { JacobChristmasChecklist } from "./JacobChristmasChecklist";
import { JacobChristmasLetter } from "./JacobChristmasLetter";
import { JacobGingerbreadPhoto } from "./JacobGingerbreadPhoto";
import { JacobExpandedScene } from "./JacobExpandedScene";
import { jacobExpandedDay, jacobPreviewProgress, type JacobProgress, type JacobDay } from "./jcodeExpandedStory";
import { YounghoonPaperNote } from "./YounghoonPaperNote";
import { YounghoonPostcard } from "./YounghoonPostcard";
import { YounghoonChristmasLetter } from "./YounghoonChristmasLetter";
import { WishCard } from "./WishCard";
import { QMatchChecklist } from "./QMatchChecklist";
import { QGingerbreadPhoto } from "./QGingerbreadPhoto";
import { QChristmasLetter } from "./QChristmasLetter";
import { TruthParchment } from "./TruthParchment";
import { StarWishPaper, STAR_WISH_DURATION, starWishMoment } from "./StarWishPaper";
import { WriteStarWish, WRITE_STAR_FOLD_DURATION } from "./WriteStarWish";
import { JuyeonStarChart } from "./JuyeonStarChart";
import { startJuyeonGreetingCard } from "./JuyeonGreetingCard";
import { startJuyeonEndingLetter } from "./JuyeonEndingLetter";
import { JuyeonCatHat } from "./JuyeonCatHat";
import { EricPaperStar, ERIC_STAR_DURATION } from "./EricPaperStar";
import { EricBirthdayCard, type EricBirthdayEntry } from "./EricBirthdayCard";
import { EricChristmasCard } from "./EricChristmasCard";
import { QuidditchPaper, QuidditchResult } from "./QuidditchPaper";
import { HogwartsEnding } from "./HogwartsEnding";
import { useGameMusic } from "./GameMusic";
import { sunwooDay, sunwooEndings } from "./sunwooStory";
import { hyunjaeEndings } from "./hyunjaeExpandedStory";
import { younghoonEndings } from "./younghoonStory";
import { juyeonEndings } from "./juyeonStory";
import { ericEndings } from "./ericStory";
import { qEndingCopy } from "./routeWork";
import type { JcodeEndingKind } from "./jcodeStory";
import type { Progress } from "./JcodeScene";
import { animationCharacters } from "./animationCatalog";
import "./AnimationPreviews.css";

/** This entry point bypasses StoryPlayer, its identity, persistence, and card delivery. */
export function AnimationPreviews({ mode }: { mode: string | null }) {
  const selected = animationByMode(mode);
  const [epoch, setEpoch] = useState(0), [done, setDone] = useState(false);
  const complete = useCallback(() => setDone(true), []);
  useEffect(() => { document.title = `${selected?.title ?? "全部动画预览"} · Hogwarts Unspoken`; }, [selected]);
  if (!selected) return <main className="animation-preview-root"><div className="animation-directory">
    <h1>动画预览目录</h1>
    <p>点击任意项目直接播放。预览可重复观看；填写、选项、下注及结局盖章仅在本页演示，不改动正式存档，也不上传生日贺卡。</p>
    {animationGroups.map(group => <section key={group} aria-label={group}><h2>{group}</h2><ul>
      {animationCatalog.filter(entry => entry.group === group).map(entry => <li key={entry.id}><a href={animationPreviewHref(entry.id)}>
        {entry.date && <small>{entry.date}</small>}<strong>{entry.title}</strong>{entry.note && <span>{entry.note}</span>}
      </a></li>)}
    </ul></section>)}
  </div></main>;
  return <main className="animation-preview-root" data-animation-preview={selected.id}>
    {done ? <section className="animation-complete"><h1>{selected.title}</h1><p>本次预览已结束，正式游戏进度未改变。</p>
      <button type="button" onClick={() => { setDone(false); setEpoch(value => value + 1); }}>重新观看</button>
      <a href="?preview=animations">返回动画目录</a>
    </section> : <AnimationBody key={`${selected.id}:${epoch}`} entry={selected} onComplete={complete} />}
  </main>;
}
function Timed({ duration, onComplete, children }: { duration: number; onComplete: () => void; children: ReactNode }) {
  useEffect(() => { const timer = window.setTimeout(onComplete, duration); return () => clearTimeout(timer); }, [duration, onComplete]);
  return <>{children}</>;
}
function PaperDialog({ children }: { children: ReactNode }) {
  return <dialog className="animation-wish-preview" aria-label="许愿吊牌预览" ref={node => { if (node && !node.open) node.showModal(); }} onCancel={event => event.preventDefault()}>{children}</dialog>;
}
function JuyeonLetterPreview({ kind, startedAt, onComplete }: { kind?: JcodeEndingKind; startedAt: number; onComplete: () => void }) {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const options = { container: host.current, playerName: "你", startedAt, onContinueRequest: onComplete };
    const controller = kind ? startJuyeonEndingLetter({ ...options, kind }) : startJuyeonGreetingCard(options);
    return () => controller.hide();
  }, [kind, startedAt, onComplete]);
  return <div ref={host} />;
}
function JacobInteractive({ cards, onComplete }: { cards: boolean; onComplete: () => void }) {
  const day = cards ? 18 : 13;
  const [progress, setProgress] = useState<Progress>(() => ({ day, cursor: { position: 0 }, clues: [], affinity: 0, open: true,
    ...jacobPreviewProgress(day), beat: (jacobExpandedDay(day) as unknown as JacobDay).beats.findIndex(beat => beat.kind === (cards ? "trading-cards" : "greeting-card")) }));
  return <JacobExpandedScene progress={progress} update={patch => {
    const next = patch as Partial<JacobProgress>;
    if (next.jacobTradingCard || next.jacobCard?.submitted) { onComplete(); return; }
    setProgress(current => ({ ...current, ...patch }));
  }} identityKey="animation-preview-only" score={0} player="你" mailOpen={false} onMail={() => {}} onFinish={onComplete} onClue={() => {}}
    note={(name, body, _outgoing, key) => <p key={key}>{name}：{body}</p>} highlight={body => body} />;
}
function EndingPreview({ id, onComplete }: { id: string; onComplete: () => void }) {
  const musicControl = useGameMusic({ day: 0, runKey: "isolated-ending-preview", preview: true });
  const [, lead, ending] = id.split("-");
  const kind = ending as JcodeEndingKind;
  const character = animationCharacters.find(entry => entry.id === lead)!;
  const text = lead === "q" ? qEndingCopy(kind).text : lead === "younghoon" ? younghoonEndings[kind].text : lead === "hyunjae" ? hyunjaeEndings[kind].ending.text : lead === "jacob" ? jacobExpandedDay(31, kind).ending!.text : lead === "juyeon" ? juyeonEndings[kind].ending.text : lead === "sunwoo" ? sunwooEndings[kind].ending.text : ericEndings[kind].ending.text;
  return <>{musicControl}<HogwartsEnding kind={kind} text={text} character={character} affinity={{ together: 100, friends: 80, unspoken: 79 }[kind]} jealousy={0}
    showFriendGift={lead === "q" || lead === "hyunjae"} preview saveKey="animation-ending-preview-only" onBack={onComplete} onRestart={onComplete} /></>;
}
function AnimationBody({ entry, onComplete }: { entry: AnimationEntry; onComplete: () => void }) {
  const { id } = entry;
  const [startedAt] = useState(() => Date.now());
  const [draft, setDraft] = useState("");
  const [submitted, setSubmitted] = useState<string>();
  const [foldUntil, setFoldUntil] = useState<number>();
  const [birthday, setBirthday] = useState<EricBirthdayEntry>({ draft: "" });
  const [team, setTeam] = useState(""); const [stake, setStake] = useState(1); const [result, setResult] = useState(false);
  const ignoreStart = useCallback((_time: number) => {}, []);
  if (id.startsWith("ending-")) return <EndingPreview id={id} onComplete={onComplete} />;
  switch (id) {
    case "cover": return <HogwartsCover onEnter={onComplete} />;
    case "intro": return <StudentArchive preview onComplete={onComplete} />;
    case "crests": return <CrestTransition onComplete={onComplete} />;
    case "map": return <div className="animation-map-preview hogwarts-device"><p className="animation-map-hint">点击羊皮卷轴展开，再点击誓词查看地图。</p><MaraudersMap day={12} time="10:30" selectedId="hyunjae" /></div>;
    case "curtain": return <CurtainPreview />;
    case "thanks": return <CurtainPreview thanks />;
    case "wager": return result ? <QuidditchResult won={team === "斯莱特林"} stake={stake} onContinue={onComplete} /> : <QuidditchPaper team={team} stake={stake} error="" onTeam={setTeam} onStake={setStake} onSubmit={() => setResult(true)} onReturn={onComplete} />;
    case "wager-win": case "wager-lose": return <QuidditchResult won={id === "wager-win"} stake={1} onContinue={onComplete} />;
    case "hyunjae-note": return <LibraryPaperNote onComplete={onComplete} />;
    case "hyunjae-blackberry": return <HyunjaeBlackberryNote startedAt={startedAt} onContinue={onComplete} />;
    case "hyunjae-wish": return <PaperDialog><WinterWishTag draft={draft} submitted={submitted} onDraft={setDraft} onSubmit={setSubmitted} onContinue={onComplete} onReset={() => { setDraft(""); setSubmitted(undefined); }} /></PaperDialog>;
    case "jacob-card-maker": case "jacob-frog": return <JacobInteractive cards={id === "jacob-frog"} onComplete={onComplete} />;
    case "jacob-checklist16": case "jacob-checklist21": return <JacobChristmasChecklist day={id === "jacob-checklist16" ? 16 : 21} onStart={ignoreStart} onComplete={onComplete} />;
    case "jacob-gingerbread": return <JacobGingerbreadPhoto onContinue={onComplete} />;
    case "jacob-letter": return <JacobChristmasLetter onStart={ignoreStart} onContinue={onComplete} />;
    case "younghoon-note": return <YounghoonPaperNote startedAt={startedAt} onContinue={onComplete} />;
    case "younghoon-postcard": return <YounghoonPostcard onStart={ignoreStart} onContinue={onComplete} />;
    case "younghoon-wish": return <WishCard onSubmit={onComplete} />;
    case "younghoon-letter": return <YounghoonChristmasLetter onStart={ignoreStart} onContinue={onComplete} />;
    case "q-tea": case "q-chestnuts": return <QMatchChecklist choice={id === "q-tea" ? "tea" : "chestnuts"} onComplete={onComplete} />;
    case "q-gingerbread": return <QGingerbreadPhoto onContinue={onComplete} />;
    case "q-letter": return <QChristmasLetter onStart={ignoreStart} onContinue={onComplete} />;
    case "sunwoo-truth": return <Timed duration={2500} onComplete={onComplete}><TruthParchment until={startedAt + 2500} /></Timed>;
    case "sunwoo-write-star": return <>{foldUntil && <Timed duration={WRITE_STAR_FOLD_DURATION} onComplete={onComplete}>{null}</Timed>}<WriteStarWish draft={draft} submitted={submitted} foldUntil={foldUntil} onDraft={setDraft} onSubmit={() => { if (draft.trim()) { setSubmitted(draft.trim()); setFoldUntil(Date.now() + WRITE_STAR_FOLD_DURATION); } }} /></>;
    case "sunwoo-read-star": {
      const wish = sunwooDay(19).beats.flatMap(beat => beat.kind === "lines" ? beat.lines : []).find(line => line.body.startsWith("你也展开自己的纸条。"))!;
      return <Timed duration={STAR_WISH_DURATION} onComplete={onComplete}><StarWishPaper until={startedAt + STAR_WISH_DURATION} text={starWishMoment([wish])!.text} /></Timed>;
    }
    case "juyeon-chart": return <JuyeonStarChart startedAt={startedAt} onContinue={onComplete} />;
    case "juyeon-card": return <JuyeonLetterPreview startedAt={startedAt} onComplete={onComplete} />;
    case "juyeon-hat": return <JuyeonCatHat startedAt={startedAt} onContinue={onComplete} />;
    case "juyeon-letter-together": case "juyeon-letter-friends": case "juyeon-letter-unspoken": return <JuyeonLetterPreview kind={id.slice(14) as JcodeEndingKind} startedAt={startedAt} onComplete={onComplete} />;
    case "eric-star": return <Timed duration={ERIC_STAR_DURATION} onComplete={onComplete}><EricPaperStar startedAt={startedAt} /></Timed>;
    // Deliberately omit player/identityKey: the real card component disables all network delivery without them.
    case "eric-birthday": return <EricBirthdayCard entry={birthday} onDraft={value => setBirthday({ draft: value })} onSubmit={() => setBirthday(current => ({ ...current, submitted: current.draft }))} onContinue={onComplete} />;
    case "eric-card": return <EricChristmasCard player="你" startedAt={startedAt} onContinue={onComplete} />;
    default: return null;
  }
}
