import { YounghoonPostcard } from "./YounghoonPostcard";
import { YounghoonChristmasLetter } from "./YounghoonChristmasLetter";
import { YounghoonPaperNote } from "./YounghoonPaperNote";
import { migrateJuyeonProgress } from "./juyeonStory";
import { jacobPreviewProgress } from "./jcodeExpandedStory";
import { hyunjaePreviewProgress } from "./hyunjaeExpandedStory";
import { quidditchStage } from "./quidditchStage";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { nextAlbumNotice } from "./albumNotices";
import { WishCard } from "./WishCard";
import { younghoonDays, younghoonEndings, younghoonStage } from "./younghoonStory";
import { SceneDialogue, sceneParts } from "./SceneDialogue";
import { QuidditchPaper } from "./QuidditchPaper";
import { spendGalleons } from "./MagicalShops";
import { jcodeDays, jcodeEndings, jcodeEndingFor, type JcodeEndingKind } from "./jcodeStory";

type Cursor = { position: number; accepted?: boolean };
export type Progress = { younghoonPostcard?: { startedAt?: number; done?: boolean }; younghoonChristmasLetter?: { startedAt: number; done?: boolean }; younghoonPaperNote?: { startedAt: number; done?: boolean }; juyeonCatHat?: { startedAt: number; done?: boolean }; juyeonExpansionVersion?: 1; ericChristmasCard?: { startedAt: number; done?: boolean }; ericBirthdayCard?: { draft: string; opened?: boolean; submitted?: string; done?: boolean; delivered?: boolean }; ericPaperStar?: { startedAt: number; done?: boolean }; juyeonEndingLetter?: { kind: JcodeEndingKind; startedAt: number; done?: boolean }; juyeonGreeting?: { startedAt: number; done?: boolean }; juyeonStarChart?: { startedAt: number; done?: boolean }; truthParchmentUntil?: number; starWishUntil?: number; starWishEntry?: { draft: string; submitted?: string; foldUntil?: number; done?: boolean }; day: number; beat: number; option?: number; cursor: Cursor; clues: string[]; affinity: number; team?: string; attended?: Record<string, boolean>; time?: string; open: boolean; done?: boolean; ending?: JcodeEndingKind; wishSubmitted?: boolean; choiceHistory?: Record<string, number>; mailHistory?: { day: number; time: string; lines: { speaker?: string; body: string; photo?: boolean }[] }[]; wagerStake?: number; wagerClaimed?: boolean; mailBacklog?: Record<number, { beat: number; option?: number; cursor: Cursor }> };
const first = (day: number): Progress => ({ day, beat: 0, cursor: { position: 0 }, clues: [], affinity: 0, open: false });

export function useJcodeProgress(key: string, enabled: boolean, previewDay?: number, previewEnding?: JcodeEndingKind, younghoon = false, sunwoo = false, juyeon = false, eric = false, hyunjae = false, jacob = false) {
  const storageKey = `hogwarts-${jacob ? "jacob-expanded" : hyunjae ? "hyunjae-expanded" : eric ? "eric" : juyeon ? "juyeon" : sunwoo ? "sunwoo" : younghoon ? "younghoon" : "jcode"}-v1:${key}`;
  const [progress, setProgress] = useState<Progress>(() => {
    if (!enabled) return first(1);
    if (jacob && previewDay) return { ...first(previewDay), ...jacobPreviewProgress(previewDay, previewEnding, new URLSearchParams(window.location.search).get("preview") === "jcode-chocolate-frog") };
    if (hyunjae && previewDay) return { ...first(previewDay), ...hyunjaePreviewProgress(previewDay, previewEnding) };
    if (previewEnding) return { ...first(31), open: true, beat: 0, ending: previewEnding };
    if (previewDay) return { ...first(previewDay), open: true };
    try {
      const saved = localStorage.getItem(storageKey);
      const loaded = saved ? JSON.parse(saved) as Progress : first(1);
      return juyeon ? migrateJuyeonProgress(loaded) : loaded;
    } catch { return juyeon ? migrateJuyeonProgress(first(1)) : first(1); }
  });
  const update = useCallback((patch: Partial<Progress>) => {
    setProgress(previous => {
      const next = { ...previous, ...patch };
      try { if (!previewDay) localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* The current session can still continue. */ }
      return next;
    });
  }, [storageKey, previewDay]);
  return { progress, update };
}

type Props = {
  younghoon?: boolean;
  onMail?: () => void;
  onClue?: (id: string) => void;
  progress: Progress;
  update: (patch: Partial<Progress>) => void;
  identityKey: string;
  affinity: number;
  onFinish: () => void;
  note: (name: string, text: string, outgoing: boolean, key?: number) => ReactNode;
  player: string;
  highlight: (body: string) => ReactNode;
};

export function JcodeScene({ progress, update, identityKey, affinity, onFinish, note, player, highlight, younghoon, onMail, onClue }: Props) {
  const day = (younghoon ? younghoonDays : jcodeDays)[progress.day - 1];
  const beat = day.beats[progress.beat];
  useEffect(() => {
    if (younghoon && progress.day === 13) {
      void document.fonts.load('26px "Younghoon Casual"', "你刚才那句话已经改了四遍因为你每次改完都会叹气");
      void document.fonts.load('26px "Younghoon Neat"', "你一直在偷看我？");
    }
  }, [younghoon, progress.day]);
  const stage = day.beats.slice(0, progress.beat + 1).reverse().find(beat => beat.kind === "lines" && beat.schedule);
  const schedule = quidditchStage(day, progress.beat, progress.cursor.position)?.schedule ?? (younghoon ? younghoonStage(progress.day, progress.beat, progress.cursor.position).schedule : stage?.kind === "lines" ? stage.schedule ?? day.schedule : day.schedule);
  const [team, setTeam] = useState("");
  const [stake, setStake] = useState(1);
  const [error, setError] = useState("");
  const [wagerOpen, setWagerOpen] = useState(true);
  const next = (patch: Partial<Progress> = {}) => update({ beat: progress.beat + 1, option: undefined, cursor: { position: 0 }, ...patch });
  if (beat?.kind === "wager" && wagerOpen) return <QuidditchPaper team={team} stake={stake} error={error}
    onTeam={setTeam} onStake={setStake} onReturn={() => setWagerOpen(false)} onSubmit={() => {
      if (!spendGalleons(identityKey, stake)) { setError("钱包里的加隆不够。"); return; }
      next({ team, wagerStake: stake });
    }} />;
  if (beat?.kind === "mail") return <button className="hogwarts-activity" onClick={onMail}>打开猫头鹰信箱</button>;
  const clue = beat?.kind === "clue" ? nextAlbumNotice([beat.clue], [], false) : undefined;
  const ending = progress.ending ?? jcodeEndingFor(affinity);
  if (younghoon && beat?.kind === "ending" && !progress.ending) return <dialog
    ref={node => { if (node && !node.open) node.showModal(); }} onCancel={event => event.preventDefault()}
    className="hogwarts-scene" aria-label="最终选择">
    <h2>最终选择</h2><div className="hogwarts-device-choices">
      {(["together", "friends", "unspoken"] as const).map(kind => <button key={kind}
        onClick={() => update({ ending: kind, cursor: { position: 0, accepted: true } })}>{younghoonEndings[kind].reply}</button>)}
    </div></dialog>;
  const lines = beat?.kind === "ending" ? (younghoon ? younghoonEndings : jcodeEndings)[ending].lines : beat?.kind === "lines" ? beat.lines
    : beat?.kind === "team" ? beat.options[progress.team === "斯莱特林" ? 1 : 0]
    : beat?.kind === "choice" && progress.option !== undefined
      ? beat.options[progress.option].lines : [];
  const paperMoment = younghoon && day.day === 13 && beat?.kind === "lines" && lines[21]?.body === "几分钟后，金泳勋忽然把一张折好的小纸条推了过来。";
  const postcardMoment = younghoon && day.day === 14 && beat?.kind === "lines" && lines[70]?.body === "你低头看去。";
  const postcardOpen = postcardMoment && progress.younghoonPostcard && !progress.younghoonPostcard.done;
  const letterMoment = younghoon && day.day === 25 && beat?.kind === "lines" && lines[36]?.body === "上面是他熟悉而工整的字迹。";
  const letterOpen = letterMoment && progress.younghoonChristmasLetter && !progress.younghoonChristmasLetter.done;
  const paperOpen = paperMoment && progress.younghoonPaperNote && !progress.younghoonPaperNote.done;
  // Replace the contents of the original narration step, retaining saved cursor indices.
  // Once read in the paper, the three lines and their exchange never repeat in the prose.
  const visibleLines = paperMoment ? progress.younghoonPaperNote?.done ? lines.filter((_, index) => index < 20 || index >= 33) : lines.filter((_, index) => index <= 23 || index >= 35) : letterMoment ? progress.younghoonChristmasLetter?.done ? lines.filter((_, index) => index < 35 || index >= 41) : lines.filter((_, index) => index <= 36 || index >= 42) : postcardMoment ? progress.younghoonPostcard?.done ? lines.filter((_, index) => index < 67 || index >= 74) : lines.filter((_, index) => index <= 70 || index >= 75) : lines;
  const paperPosition = paperMoment ? 14 : -1;
  const dialogue = visibleLines.map((line, index) => line.speaker
    ? note(line.speaker === "你" ? player : line.speaker, line.body, line.speaker === "你", index)
    : <p key={index} className="hogwarts-narration">{highlight(line.body)}</p>);
  if (younghoon && day.day === 21 && beat?.kind === "lines" && !progress.wishSubmitted &&
    sceneParts(dialogue).steps[progress.cursor.position]?.text.startsWith("你们分别写好卡片。")) {
    return <WishCard onSubmit={() => update({ wishSubmitted: true })} />;
  }
  return <><dialog key={clue?.id ?? "story"} ref={node => { if (node && !node.open) node.showModal(); }}
    onCancel={event => event.preventDefault()} className={`hogwarts-scene${clue ? " hogwarts-clue" : ""}`} aria-labelledby="jcode-scene-title">
    <h2 id="jcode-scene-title">{clue ? "魔法相册解锁新内容" : younghoon ? <>金泳勋 <small>· YOUNGHOON</small></> : <>裴俊英 <small>· JACOB</small></>}</h2>
    {clue ? <>
      <p>在魔法相册中查看「{clue.title}」。</p>
      <button onClick={() => { onClue?.(clue.id); next({ clues: [...new Set([...progress.clues, clue.id])] }); }}>继续</button>
    </> : <>
      <p>{schedule}</p>
      {!beat ? <button className="hogwarts-continue-day" onClick={onFinish}>{day.day === 31 ? "查看结局" : "继续今天的行程"}</button>
        : beat.kind === "wager" ? <button onClick={() => setWagerOpen(true)}>打开竞猜纸条</button>
        : beat.kind === "choice" && progress.option === undefined ? <div className="hogwarts-device-choices">
          {beat.options.map((option, index) => <button key={index} onClick={() => update({
            option: index, cursor: { position: 0, accepted: true },
            affinity: progress.affinity + (option.affinity ?? 0),
          })}>{option.body}</button>)}
        </div> : <SceneDialogue key={progress.beat} instantNarration={Boolean(paperMoment || letterMoment || postcardMoment)} checkpoint={progress.cursor}
          onCheckpoint={cursor => {
            if (paperMoment && !progress.younghoonPaperNote?.done && progress.cursor.position === paperPosition && cursor.position === paperPosition + 1)
              update({ younghoonPaperNote: { startedAt: progress.younghoonPaperNote?.startedAt ?? Date.now() } });
            else if (letterMoment && !progress.younghoonChristmasLetter?.done && progress.cursor.position === 30 && cursor.position === 31)
              update({ younghoonChristmasLetter: { startedAt: progress.younghoonChristmasLetter?.startedAt ?? Date.now() } });
            else if (postcardMoment && !progress.younghoonPostcard?.done && progress.cursor.position === 48 && cursor.position === 49)
              update({ younghoonPostcard: {} });
            else update(beat.kind === "ending" ? { cursor, ending } : { cursor });
          }} onComplete={() => next(beat.kind === "ending" ? { ending } : {})}>
          {younghoon && beat.kind === "ending" && note(player, younghoonEndings[ending].reply, true, -2)}
          {beat.kind === "choice" && note(player, beat.options[progress.option!].body, true, -1)}
          {dialogue}
          <button onClick={() => next()}>继续</button>
        </SceneDialogue>}
    </>}
  </dialog>{paperOpen && progress.younghoonPaperNote && <YounghoonPaperNote startedAt={progress.younghoonPaperNote.startedAt} onContinue={() => update({ younghoonPaperNote: { ...progress.younghoonPaperNote!, done: true } })} />}{letterOpen && progress.younghoonChristmasLetter && <YounghoonChristmasLetter startedAt={progress.younghoonChristmasLetter.startedAt} onStart={startedAt => update({ younghoonChristmasLetter: { startedAt } })} onContinue={() => update({ younghoonChristmasLetter: { ...progress.younghoonChristmasLetter!, done: true } })} />}{postcardOpen && progress.younghoonPostcard && <YounghoonPostcard startedAt={progress.younghoonPostcard.startedAt} onStart={startedAt => update({ younghoonPostcard: { startedAt } })} onContinue={() => update({ younghoonPostcard: { ...progress.younghoonPostcard!, done: true } })} />}</>;
}
