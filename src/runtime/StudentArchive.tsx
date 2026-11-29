import { useEffect, useRef, useState } from "react";
import { archiveHouses, archiveMedia, archiveVoice, studentArchive, startArchiveMusic, duckArchiveMusic, stopArchiveMusic } from "./studentArchive";
import "./StudentArchive.css";

export function StudentArchive({ onComplete, preview = false }: { onComplete: () => void; preview?: boolean }) {
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState(0);
  const [blocked, setBlocked] = useState(preview);
  const [turning, setTurning] = useState(false);
  const finish = useRef(onComplete);
  useEffect(() => { finish.current = onComplete; }, [onComplete]);
  const entry = studentArchive[index];
  const house = archiveHouses[entry.house];
  useEffect(() => {
    const audio = archiveVoice();
    let cancelled = false;
    let hold: ReturnType<typeof setTimeout> | undefined;
    let turn: ReturnType<typeof setTimeout> | undefined;
    let ended = false;
    const advance = () => {
      if (cancelled || document.hidden) return;
      setTurning(true);
      turn = setTimeout(() => {
        if (cancelled) return;
        if (index === studentArchive.length - 1) finish.current();
        else { setTurning(false); setIndex(value => value + 1); }
      }, 700);
    };
    const readHold = () => { clearTimeout(hold); hold = setTimeout(advance, 2300); };
    const onEnd = () => { duckArchiveMusic(false); ended = true; if (!document.hidden) readHold(); };
    const onError = () => { if (!cancelled) setBlocked(true); };
    const play = () => { startArchiveMusic(); duckArchiveMusic(true); void audio.play().then(() => { if (!cancelled) setBlocked(false); }).catch(onError); };
    const visibility = () => {
      if (document.hidden) { audio.pause(); clearTimeout(hold); clearTimeout(turn); setTurning(false); }
      else if (ended) readHold();
      else play();
    };
    audio.pause(); audio.src = archiveMedia(entry.id, "voice"); audio.currentTime = 0; audio.muted = false;
    audio.addEventListener("ended", onEnd); audio.addEventListener("error", onError);
    document.addEventListener("visibilitychange", visibility);
    const start = setTimeout(() => { if (!document.hidden && (!preview || replay > 0 || index > 0)) play(); }, 1500);
    // The next portrait and clip load while the current voice is playing.
    const next = studentArchive[index + 1];
    if (next) { const image = new Image(); image.src = archiveMedia(next.id, "portrait"); }
    return () => {
      cancelled = true; clearTimeout(start); clearTimeout(hold); clearTimeout(turn);
      audio.pause(); duckArchiveMusic(false); audio.removeEventListener("ended", onEnd); audio.removeEventListener("error", onError);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [entry.id, index, replay, preview]);
  const replayPage = () => {
    // Unlock both media elements inside this gesture, including on mobile Safari.
    startArchiveMusic();
    void archiveVoice().play().catch(() => { /* The effect retains the visible retry control. */ });
    setTurning(false); setReplay(value => value + 1);
  };
  return <section className={`student-archive archive-${entry.house}`} aria-label="霍格沃茨学生档案" data-student={entry.id} data-turning={turning}>
    <div className="archive-dust" aria-hidden="true">{Array.from({ length: 20 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 100}%`, animationDelay: `${-i * .7}s` }} />)}</div>
    <article className="archive-leaf" key={entry.id}>
      <div className="archive-corners" aria-hidden="true"><span>ᛟ</span><span>ᛉ</span><span>ᛜ</span><span>ᛟ</span></div>
      <header><span>Hogwarts</span><h1>Student Archive</h1><div className="archive-flourish" aria-hidden="true">─── ✧ ───</div></header>
      <div className="archive-composition">
        <div className="archive-portrait">
          <svg className="archive-orbit" viewBox="0 0 500 550" aria-hidden="true"><ellipse cx="250" cy="275" rx="205" ry="235"/><ellipse cx="250" cy="275" rx="190" ry="223" strokeDasharray="2 15"/><path d="M65 420Q-10 145 355 70M425 430Q520 180 145 70"/>{[ [80,150],[380,115],[440,325],[95,360],[300,55] ].map(([x,y])=><path key={x} d={`M${x-6} ${y}h12m-6-6v12`}/>)}</svg>
          <img src={archiveMedia(entry.id, "portrait")} alt={`${entry.name}半身像`} fetchPriority="high" />
        </div>
        <div className="archive-identity">
          <div className="archive-house-badge" aria-hidden="true">{house.glyph}</div>
          <p className="archive-house"><span lang="en">{house.english}</span><span>{house.name}</span></p>
          <h2>{entry.name}<span className="archive-name-dot"> · </span><span lang="ko">{entry.korean}</span></h2>
          <p className="archive-signature" lang="en">{entry.roman}</p>
        </div>
      </div>
      <div className="archive-words" aria-live="polite"><div className="archive-divider" aria-hidden="true"><span>✧</span></div><p>{entry.chinese}</p><p lang="ko">{entry.quote}</p></div>
      <footer><button type="button" onClick={replayPage}>{blocked ? "▷ 播放本页" : "↻ 重听本页"}</button><span className="archive-number">{["I", "II", "III", "IV", "V", "VI", "VII"][index]} / VII</span><button type="button" onClick={() => { archiveVoice().pause(); stopArchiveMusic(); onComplete(); }}>跳过介绍 »</button></footer>
    </article>
  </section>;
}
