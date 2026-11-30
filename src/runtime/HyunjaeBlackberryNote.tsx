import { useEffect, useRef, useState, type CSSProperties } from "react";
import { createPortal } from "react-dom";
import type { HyLine } from "./hyunjaeExpandedStory";
import "./HyunjaeBlackberryNote.css";

export const BLACKBERRY_ANCHOR = "它看起来真的挺甜的。";
export const BLACKBERRY_NARRATION = "纸条右下角，李贤在画了两颗歪歪扭扭的黑莓。其中一颗旁边还画着一张皱起来的脸。";
export const BLACKBERRY_READY_MS = 8500;
export function blackberryMoment(day: number, lines: HyLine[]) {
  return day === 13 && lines.some(l => l.speaker === "李贤在" && l.body === BLACKBERRY_ANCHOR)
    && lines.some(l => !l.speaker && l.body === BLACKBERRY_NARRATION);
}

const outline = "M-9-23 Q-2-29 7-23 Q18-24 19-12 Q26-6 19 3 Q22 15 11 18 Q3 28-7 20 Q-19 23-20 10 Q-29 3-21-7 Q-24-18-14-20 Q-12-24-9-23Z";
const dots = ["M-9-18q-7-2-7 5q1 6 7 3q5-4 0-8", "M4-20q-6 1-5 6q4 5 9 0q2-5-4-6", "M13-11q-6-2-7 4q1 6 7 3q5-4 0-7", "M-10-6q-7-2-8 4q2 6 8 3q4-4 0-7", "M0-5q-6 0-5 6q3 5 8 0q2-4-3-6", "M-7 7q-7 0-6 6q3 5 8 0q2-5-2-6", "M8 6q-7-1-7 5q2 6 8 2q3-4-1-7", "M0 17l3 2"];
function Pen({ d, at, duration = 350, className = "" }: { d: string; at: number; duration?: number; className?: string }) {
  return <path d={d} pathLength={1000} className={`blackberry-pen ${className}`} style={{ "--at": `${at}ms`, "--duration": `${duration}ms` } as CSSProperties} />;
}
function Berry({ x, y, small = false, at }: { x: number; y: number; small?: boolean; at: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${small ? -18 : 9}) scale(${small ? .78 : 1})`}>
    <Pen d={outline} at={at} duration={750} />
    {dots.map((d, i) => <Pen key={i} d={d} at={at + 820 + i * 105} duration={240} />)}
    <Pen d="M-4-25q-6-9-11-6M-3-25l4-8M-17 15l-5 3" at={at + 1840} duration={310} />
    <path d="M-16 3q4 17 17 16q15-2 18-15q-5 10-12 7q-4 7-10 0q-8 5-13-8Z" className="blackberry-shade" style={{ "--at": `${at + 2200}ms` } as CSSProperties} />
  </g>;
}

export function HyunjaeBlackberryNote({ startedAt, onContinue }: { startedAt: number; onContinue: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const start = useRef(startedAt);
  const elapsed = useRef(Math.max(0, Date.now() - start.current));
  const [ready, setReady] = useState(elapsed.current >= BLACKBERRY_READY_MS);
  const proceedCallback = useRef(onContinue);
  proceedCallback.current = onContinue;
  useEffect(() => {
    const node = dialog.current!;
    node.showModal(); node.focus({ preventScroll: true });
    const timer = window.setTimeout(() => setReady(true), Math.max(0, BLACKBERRY_READY_MS - elapsed.current));
    return () => { window.clearTimeout(timer); if (node.open) node.close(); };
  }, []);
  const proceed = () => { if (Date.now() - start.current >= BLACKBERRY_READY_MS) proceedCallback.current(); };
  return createPortal(<dialog ref={dialog} className="hyunjae-blackberry-note" aria-label="李贤在画的酸黑莓纸条" tabIndex={0} data-ready={ready}
    onCancel={e => e.preventDefault()} onClick={proceed} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); proceed(); } }}>
    <div className="blackberry-ui" style={{ "--elapsed": `-${elapsed.current}ms` } as CSSProperties}>
      <div className="blackberry-paper">
        <svg viewBox="0 0 440 230" role="img" aria-label="两颗歪歪扭扭的黑莓和一张酸得皱起来的脸，依次手绘出现">
          <Berry x={309} y={167} at={850} />
          <Berry x={254} y={151} small at={3450} />
          <g className="blackberry-sour-face">
            <Pen d="M348 151q7 0 11 5M371 153q6-5 11-4" at={6100} duration={330} />
            <Pen d="M349 164l8-3-6 7M380 161l-8 3 7 4" at={6500} duration={400} />
            <Pen d="M365 164q-3 6 1 7M343 160q-4 22 16 27q21 4 28-17" at={6980} duration={450} />
            <Pen d="M354 179q10-10 20 1" at={7520} duration={470} />
          </g>
        </svg>
      </div>
    </div>
  </dialog>, document.body);
}

/** Isolated animation review: never loads, changes, or clears a player's run. */
export function HyunjaeBlackberryPreview() {
  const [start, setStart] = useState(() => Date.now());
  const [done, setDone] = useState(false);
  return done ? <section className="blackberry-preview-complete">
    <h1>黑莓纸条动画已播放完毕</h1>
    <button onClick={() => { setStart(Date.now()); setDone(false); }}>重新观看</button>
    <a href="?preview=hyunjae-day13">查看13日完整剧情</a>
    <a href="./">返回正式游戏</a>
  </section> : <HyunjaeBlackberryNote startedAt={start} onContinue={() => setDone(true)} />;
}
