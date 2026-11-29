import { useEffect, useRef, useState, type CSSProperties } from "react";
import "./CrestTransition.css";

export const crestAssets = ["gryffindor", "slytherin", "ravenclaw", "hufflepuff", "hogwarts"] as const;
const crestUrl = (id: string) => `${import.meta.env.BASE_URL}intro/crests/${id}.png`;
const houses = [
  { id: "gryffindor", label: "格兰芬多", x: -1, y: -1, color: "#c29151", tint: "#a14238" },
  { id: "slytherin", label: "斯莱特林", x: 1, y: -1, color: "#b7c5bd", tint: "#4b8068" },
  { id: "ravenclaw", label: "拉文克劳", x: -1, y: 1, color: "#aa8961", tint: "#537ca4" },
  { id: "hufflepuff", label: "赫奇帕奇", x: 1, y: 1, color: "#c3aa5b", tint: "#544629" },
] as const;

export function CrestTransition({ onComplete }: { onComplete: () => void }) {
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(document.hidden);
  const [attempt, setAttempt] = useState(0);
  const complete = useRef(onComplete);
  useEffect(() => { complete.current = onComplete; }, [onComplete]);
  useEffect(() => {
    let cancelled = false;
    Promise.all(crestAssets.map(async id => {
      const image = new Image(); image.src = crestUrl(id); await image.decode();
    })).then(() => { if (!cancelled) { setPaused(document.hidden); setLoaded(true); } }).catch(() => { if (!cancelled) setFailed(true); });
    return () => { cancelled = true; };
  }, [attempt]);
  useEffect(() => {
    if (!loaded) return;
    let remaining = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1800 : 9000;
    let started = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => { started = performance.now(); timer = setTimeout(() => setReady(true), remaining); };
    const visibility = () => {
      setPaused(document.hidden);
      if (document.hidden) { clearTimeout(timer); remaining = Math.max(0, remaining - (performance.now() - started)); }
      else schedule();
    };
    if (!document.hidden) schedule();
    document.addEventListener("visibilitychange", visibility);
    return () => { clearTimeout(timer); document.removeEventListener("visibilitychange", visibility); };
  }, [loaded]);
  const proceed = () => { if (ready) complete.current(); };
  return <section className="crest-transition" role={failed ? "group" : "button"} tabIndex={ready ? 0 : -1}
    aria-label={ready ? "霍格沃茨校徽，点击任意位置继续入学登记" : "四学院院徽正在汇聚为霍格沃茨校徽"}
    aria-disabled={!ready} aria-busy={!ready} data-started={loaded} data-paused={paused} data-ready={ready}
    onClick={proceed} onKeyDown={event => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); proceed(); } }}>
    <div className="crest-canvas" aria-hidden="true">
      {houses.map(house => <div key={house.id} className="crest-traveller" data-house={house.id} style={{ "--corner-x": house.x, "--corner-y": house.y, "--crest-color": house.color, "--crest-tint": house.tint } as CSSProperties}>
        <img className="crest-house-image" src={crestUrl(house.id)} alt="" />
      </div>)}
      <div className="crest-stardust">{houses.flatMap(house => Array.from({ length: 10 }, (_, i) => <i key={`${house.id}-${i}`} style={{ "--corner-x": house.x, "--corner-y": house.y, "--crest-color": i % 2 ? house.color : house.tint, "--scatter": `${(i % 5 - 2) * 9}px`, "--delay": `${i * .065}s` } as CSSProperties} />))}</div>
      <div className="crest-gold-halo" />
      <img className="crest-school-image" src={crestUrl("hogwarts")} alt="" />
    </div>
    {failed && <button className="crest-retry" type="button" onClick={event => { event.stopPropagation(); setFailed(false); setAttempt(value => value + 1); }}>徽章素材尚未就绪，点击重新加载</button>}
  </section>;
}
