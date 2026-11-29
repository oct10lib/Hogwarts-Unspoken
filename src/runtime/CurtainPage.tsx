import { useEffect, useRef, useState, type CSSProperties } from "react";
import { references, musicCredits, curtainThanks, curtainSeal, creditCopyright, readCurtainSnapshot, writeCurtainSnapshot, type CurtainSnapshot } from "./curtainContent";
import "./CurtainPage.css";
const loadCurtainFonts = () => Promise.all([document.fonts.load('28px "Curtain Cinzel"'), document.fonts.load('22px "Curtain Cormorant"'), document.fonts.load('18px "Curtain Cormorant Italic"'), document.fonts.load('15px "Curtain Chinese"'), document.fonts.load('italic 700 30px "Curtain Cormorant Italic"')]);
function sealPosition(viewport: HTMLDivElement, seal: HTMLElement) {
  return (viewport.parentElement?.clientHeight ?? viewport.clientHeight) / 2 - viewport.offsetTop - seal.offsetTop - seal.clientHeight / 2;
}
export function CurtainPage({ saveKey, preview, onBack, onRestart, initialScreen = "credits" }: { initialScreen?: "credits" | "thanks"; saveKey: string; preview: boolean; onBack: () => void; onRestart: () => void }) {
  const initial = useRef<CurtainSnapshot>(!preview && readCurtainSnapshot(saveKey) || { screen: initialScreen, elapsed: initialScreen === "thanks" ? 6000 : 0, duration: 0 });
  const [phase, setPhase] = useState(initial.current.screen === "thanks" ? "thanks" : initial.current.screen === "seal" ? "seal" : "credits");
  const [ready, setReady] = useState(false), [thanksElapsed] = useState(initial.current.screen === "thanks" ? initial.current.elapsed : 0);
  const viewport = useRef<HTMLDivElement>(null), roll = useRef<HTMLDivElement>(null), seal = useRef<HTMLElement>(null), allowSave = useRef(true);
  useEffect(() => {
    if (phase !== "credits") return;
    let animation: Animation | undefined, timer: number | undefined, cancelled = false;
    const save = () => {
      if (animation && allowSave.current) writeCurtainSnapshot(saveKey, { screen: "credits", elapsed: Number(animation.currentTime ?? 0), duration: Number(animation.effect?.getTiming().duration ?? 0) }, preview);
    };
    const visibility = () => { if (document.hidden) { animation?.pause(); save(); } else animation?.play(); };
    void loadCurtainFonts().then(() => {
      if (cancelled || !roll.current || !viewport.current || !seal.current) return;
      const end = sealPosition(viewport.current, seal.current), start = viewport.current.clientHeight;
      const duration = Math.max(65000, Math.min(95000, (start - end) / 32 * 1000));
      animation = roll.current.animate([{ transform: `translateY(${start}px)` }, { transform: `translateY(${end}px)` }], { duration, easing: "linear", fill: "both" });
      animation.currentTime = initial.current.duration > 0 ? Math.min(duration, initial.current.elapsed / initial.current.duration * duration) : 0;
      animation.onfinish = () => {
        if (roll.current) roll.current.style.transform = `translateY(${end}px)`;
        allowSave.current = false;
        writeCurtainSnapshot(saveKey, { screen: "seal", elapsed: 0, duration: 3000 }, preview);
        setPhase("seal");
      };
      if (document.hidden) animation.pause();
      timer = window.setInterval(save, 700); document.addEventListener("visibilitychange", visibility); window.addEventListener("pagehide", save); save();
    });
    return () => { cancelled = true; window.clearInterval(timer); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("pagehide", save); save(); animation?.cancel(); };
  }, [phase, preview, saveKey]);
  useEffect(() => {
    if (phase !== "seal") return;
    allowSave.current = true;
    let cancelled = false, positioned = false, running = false, started = 0;
    let elapsed = initial.current.screen === "seal" ? Math.min(3000, Math.max(0, initial.current.elapsed)) : 0;
    let timer: number | undefined;
    const currentElapsed = () => Math.min(3000, elapsed + (running ? performance.now() - started : 0));
    const save = () => { if (allowSave.current) writeCurtainSnapshot(saveKey, { screen: "seal", elapsed: currentElapsed(), duration: 3000 }, preview); };
    const pause = () => { elapsed = currentElapsed(); running = false; window.clearTimeout(timer); save(); };
    const resume = () => {
      if (!positioned || running || document.hidden) return;
      started = performance.now(); running = true;
      timer = window.setTimeout(() => { allowSave.current = false; writeCurtainSnapshot(saveKey, { screen: "thanks", elapsed: 0, duration: 6000 }, preview); setPhase("thanks"); }, Math.max(0, 3000 - elapsed));
    };
    const position = () => { if (roll.current && viewport.current && seal.current) roll.current.style.transform = `translateY(${sealPosition(viewport.current, seal.current)}px)`; };
    const visibility = () => { if (document.hidden) pause(); else resume(); };
    void loadCurtainFonts().then(() => { if (cancelled) return; position(); positioned = true; resume(); });
    document.addEventListener("visibilitychange", visibility); window.addEventListener("pagehide", pause); window.addEventListener("resize", position);
    return () => { cancelled = true; pause(); document.removeEventListener("visibilitychange", visibility); window.removeEventListener("pagehide", pause); window.removeEventListener("resize", position); };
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
      {phase !== "thanks" ? <div className="curtain-credits-window" ref={viewport}><div className="curtain-roll" ref={roll}>
        <section><h1>References &amp; Acknowledgements</h1><p className="curtain-section-chinese">参考来源与特别致谢</p><div className="curtain-rule" />
          {references.map(([title, body]) => <article key={title}><h2>{title}</h2><p className="curtain-chinese">{body}</p></article>)}
        </section>
        <section className="curtain-music-credits"><h1>Music Credits</h1><p className="curtain-section-chinese">音乐来源</p><div className="curtain-rule" />
          {musicCredits.map(([title, composer, film]) => <article key={title}><h2>{title}</h2><p className="curtain-composer">{composer}</p><p className="curtain-film">{film}</p></article>)}
          <p className="curtain-copyright">{creditCopyright}</p>
        </section>
        <section className="curtain-seal" ref={seal} aria-label="SEALED BY Seon-i">{curtainSeal.map(line => <p key={line}>{line}</p>)}</section>
      </div></div> : <section className="curtain-thanks" style={{ "--thanks-elapsed": `${thanksElapsed}ms` } as CSSProperties} aria-label="感谢你的赴约">
        <div className="curtain-thanks-copy"><h1>{curtainThanks[0]}</h1><h2>{curtainThanks[1].split("\n").map((part) => <span key={part}>{part}</span>)}</h2><p lang="en">{curtainThanks[2]}</p><p lang="en">{curtainThanks[3]}</p></div>
        {ready && <div className="curtain-actions"><button onClick={() => { allowSave.current = false; writeCurtainSnapshot(saveKey, { screen: "review", elapsed: 6000, duration: 6000 }, preview); onBack(); }}>返回</button><button onClick={() => { allowSave.current = false; onRestart(); }}>重新开始</button></div>}
      </section>}
      <div className="curtain-gold" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ left: `${5 + i * 8}%`, top: `${10 + i * 23 % 80}%`, animationDelay: `${-i * 1.3}s` }} />)}</div>
    </div>
  </main>;
}
