import { useEffect, useRef, useState, type CSSProperties } from "react";
import { references, musicCredits, curtainThanks, creditCopyright, readCurtainSnapshot, writeCurtainSnapshot, type CurtainSnapshot } from "./curtainContent";
import { stopMusicForCurtain } from "./gameMusic";
import "./CurtainPage.css";
export function CurtainPage({ saveKey, preview, onBack, onRestart, initialScreen = "credits" }: { initialScreen?: "credits" | "thanks"; saveKey: string; preview: boolean; onBack: () => void; onRestart: () => void }) {
  const initial = useRef<CurtainSnapshot>(!preview && readCurtainSnapshot(saveKey) || { screen: initialScreen, elapsed: initialScreen === "thanks" ? 6000 : 0, duration: 0 });
  const [phase, setPhase] = useState(initial.current.screen === "thanks" ? "thanks" : "credits");
  const [ready, setReady] = useState(false), [thanksElapsed] = useState(initial.current.screen === "thanks" ? initial.current.elapsed : 0);
  const viewport = useRef<HTMLDivElement>(null), roll = useRef<HTMLDivElement>(null), allowSave = useRef(true);
  useEffect(() => {
    if (phase !== "credits") return;
    let animation: Animation | undefined, timer: number | undefined, cancelled = false;
    const save = () => {
      if (animation && allowSave.current) writeCurtainSnapshot(saveKey, { screen: "credits", elapsed: Number(animation.currentTime ?? 0), duration: Number(animation.effect?.getTiming().duration ?? 0) }, preview);
    };
    const visibility = () => { if (document.hidden) { animation?.pause(); save(); } else animation?.play(); };
    void Promise.all([document.fonts.load('28px "Curtain Cinzel"'), document.fonts.load('22px "Curtain Cormorant"'), document.fonts.load('18px "Curtain Cormorant Italic"'), document.fonts.load('15px "Curtain Chinese"')]).then(() => {
      if (cancelled || !roll.current || !viewport.current) return;
      const height = roll.current.scrollHeight, distance = height + viewport.current.clientHeight;
      const duration = Math.max(65000, Math.min(95000, distance / 32 * 1000));
      animation = roll.current.animate([{ transform: `translateY(${viewport.current.clientHeight}px)` }, { transform: `translateY(${-height}px)` }], { duration, easing: "linear", fill: "both" });
      animation.currentTime = initial.current.duration > 0 ? Math.min(duration, initial.current.elapsed / initial.current.duration * duration) : 0;
      animation.onfinish = () => { allowSave.current = false; writeCurtainSnapshot(saveKey, { screen: "thanks", elapsed: 0, duration: 6000 }, preview); setPhase("thanks"); };
      timer = window.setInterval(save, 700); document.addEventListener("visibilitychange", visibility); window.addEventListener("pagehide", save); save();
    });
    return () => { cancelled = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("pagehide", save); save(); animation?.cancel(); };
  }, [phase, preview, saveKey]);
  useEffect(() => {
    if (phase !== "thanks") return;
    allowSave.current = true;
    const start = performance.now();
    const save = () => { if (allowSave.current) writeCurtainSnapshot(saveKey, { screen: "thanks", elapsed: Math.min(6000, thanksElapsed + performance.now() - start), duration: 6000 }, preview); };
    const timer = window.setTimeout(() => { setReady(true); save(); }, Math.max(0, 6000 - thanksElapsed));
    window.addEventListener("pagehide", save);
    return () => { window.clearTimeout(timer); window.removeEventListener("pagehide", save); save(); };
  }, [phase, preview, saveKey, thanksElapsed]);
  return <main className="curtain-page" aria-label="谢幕" data-phase={phase}>
    <div className="curtain-paper">
      <svg className="curtain-ornament" viewBox="0 0 320 40" aria-hidden="true"><path d="M15 20h100m90 0h100M120 20q20-20 40 0 20-20 40 0-20 20-40 0-20 20-40 0m28 0 12-10 12 10-12 10z" fill="none" stroke="currentColor" /></svg>
      {phase === "credits" ? <div className="curtain-credits-window" ref={viewport}><div className="curtain-roll" ref={roll}>
        <section><h1>References &amp; Acknowledgements</h1><p className="curtain-section-chinese">参考来源与特别致谢</p><div className="curtain-rule" />
          {references.map(([title, body]) => <article key={title}><h2>{title}</h2><p className="curtain-chinese">{body}</p></article>)}
        </section>
        <section className="curtain-music-credits"><h1>Music Credits</h1><p className="curtain-section-chinese">音乐来源</p><div className="curtain-rule" />
          {musicCredits.map(([title, composer, film]) => <article key={title}><h2>{title}</h2><p className="curtain-composer">{composer}</p><p className="curtain-film">{film}</p></article>)}
          <p className="curtain-copyright">{creditCopyright}</p>
        </section>
      </div></div> : <section className="curtain-thanks" style={{ "--thanks-elapsed": `${thanksElapsed}ms` } as CSSProperties} aria-label="感谢你的赴约">
        <div className="curtain-thanks-copy"><h1>{curtainThanks[0]}</h1><h2>{curtainThanks[1].split("\n").map((part) => <span key={part}>{part}</span>)}</h2><p lang="en">{curtainThanks[2]}</p><p lang="en">{curtainThanks[3]}</p></div>
        {ready && <div className="curtain-actions"><button onClick={() => { allowSave.current = false; writeCurtainSnapshot(saveKey, { screen: "review", elapsed: 6000, duration: 6000 }, preview); stopMusicForCurtain(); onBack(); }}>返回</button><button onClick={() => { allowSave.current = false; onRestart(); }}>重新开始</button></div>}
      </section>}
      <div className="curtain-gold" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${5 + i * 8}%`, top: `${10 + i * 23 % 80}%`, animationDelay: `${-i * 1.3}s` }} />)}</div>
    </div>
  </main>;
}
