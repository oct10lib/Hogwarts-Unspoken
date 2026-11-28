import { useEffect, useRef, useState } from "react";
import "./YounghoonPaperNote.css";
const phrases = ["你刚才那句话已经改了四遍", "你一直在偷看我？", "因为你每次改完都会叹气"];
const inkDuration = (phrase: string) => (phrase.length - 1) * 130 + 250;
const starts = [1100, 1100 + inkDuration(phrases[0]) + 800, 1100 + inkDuration(phrases[0]) + 800 + inkDuration(phrases[1]) + 800];
export const YOUNGHOON_NOTE_WRITTEN = starts[2] + inkDuration(phrases[2]);
export const YOUNGHOON_NOTE_READY = YOUNGHOON_NOTE_WRITTEN + 1700;
export function YounghoonPaperNote({ startedAt, onContinue }: { startedAt: number; onContinue: () => void }) {
  const elapsed = useRef(Math.max(0, Date.now() - startedAt));
  const [clock, setClock] = useState(elapsed.current);
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    let active = true;
    void Promise.all([document.fonts.load('26px "Younghoon Casual"', phrases[0] + phrases[2]), document.fonts.load('26px "Younghoon Neat"', phrases[1])])
      .then(() => { if (active) setFontsReady(true); }).catch(() => { if (active) setFontsReady(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!fontsReady || elapsed.current >= YOUNGHOON_NOTE_READY) return;
    const timer = window.setInterval(() => {
      const next = Math.max(0, Date.now() - startedAt);
      setClock(Math.min(next, YOUNGHOON_NOTE_READY));
      if (next >= YOUNGHOON_NOTE_READY) window.clearInterval(timer);
    }, 40);
    return () => window.clearInterval(timer);
  }, [startedAt, fontsReady]);
  const ready = fontsReady && clock >= YOUNGHOON_NOTE_READY;
  const next = () => { if (ready) onContinue(); };
  return <dialog className="younghoon-paper-note" aria-label="金泳勋的图书馆纸条" data-ready={ready} tabIndex={0}
    ref={node => { if (node && !node.open) node.showModal(); }} onCancel={event => event.preventDefault()} onClick={next}
    onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); next(); } }}>
    <div className="younghoon-note-sheet" style={{ animationDelay: `-${elapsed.current}ms` }}>
      {phrases.map((phrase, row) => <p key={row} className={`younghoon-note-line younghoon-note-line-${row}`} aria-label={phrase}>
        {Array.from(phrase).slice(0, fontsReady ? Math.max(0, Math.min(phrase.length, clock < starts[row] ? 0 : Math.floor((clock - starts[row]) / 130) + 1)) : 0).map((letter, index) => <span key={index}>{letter}</span>)}
      </p>)}
    </div>
  </dialog>;
}
