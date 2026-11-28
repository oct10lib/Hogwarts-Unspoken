import { useEffect, useId, useRef, useState } from "react";
import "./JuyeonCatHat.css";

export const CAT_HAT_DURATION = 3000;
export function JuyeonCatHat({ startedAt, onContinue }: { startedAt: number; onContinue: () => void }) {
  const id = useId();
  const elapsed = useRef(Math.max(0, Date.now() - startedAt));
  const [ready, setReady] = useState(elapsed.current >= CAT_HAT_DURATION);
  useEffect(() => {
    const timer = window.setTimeout(() => setReady(true), Math.max(0, startedAt + CAT_HAT_DURATION - Date.now()));
    return () => window.clearTimeout(timer);
  }, [startedAt]);
  const continueStory = () => { if (Date.now() >= startedAt + CAT_HAT_DURATION) onContinue(); };
  return <dialog className="juyeon-cat-hat" aria-label="黑色折纸猫耳帽" data-ready={ready} tabIndex={0}
    ref={node => { if (node && !node.open) node.showModal(); }} onCancel={event => event.preventDefault()}
    onClick={continueStory} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); continueStory(); } }}>
    <svg viewBox="0 0 400 300" role="img" aria-label="黑色纸帽的两只猫耳同步向内摆动、向外回弹两次">
      <defs>
        <linearGradient id={`${id}-paper`} x2=".7" y2="1"><stop stopColor="#35363b"/><stop offset="1" stopColor="#111216"/></linearGradient>
        <filter id={`${id}-shadow`} x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="12" stdDeviation="9" floodOpacity=".23"/></filter>
      </defs>
      <g className="cat-hat-fold" style={{ animationDelay: `${-elapsed.current}ms` }} filter={`url(#${id}-shadow)`}>
        <g className="cat-hat-ear cat-hat-ear-left" style={{ animationDelay: `${1000 - elapsed.current}ms` }}>
          <path d="M72 139 76 24 161 104Z" fill={`url(#${id}-paper)`} stroke="#45464c" strokeWidth="1.2"/>
          <path d="m76 24 25 102 60-22" fill="none" stroke="#55565b" strokeWidth=".8"/>
          <path d="m76 24 25 102-29 13Z" fill="#1b1c21"/>
        </g>
        <g className="cat-hat-ear cat-hat-ear-right" style={{ animationDelay: `${1000 - elapsed.current}ms` }}>
          <path d="m328 139-4-115-85 80Z" fill={`url(#${id}-paper)`} stroke="#45464c" strokeWidth="1.2"/>
          <path d="m324 24-25 102-60-22" fill="none" stroke="#55565b" strokeWidth=".8"/>
          <path d="m324 24-25 102 29 13Z" fill="#1b1c21"/>
        </g>
        <path d="m72 125 128-39 128 39 22 105H50Z" fill={`url(#${id}-paper)`} stroke="#45464c" strokeWidth="1.2"/>
        <path d="m72 125 128 43 128-43-128-39Z" fill="#303137"/>
        <path d="m72 125 128 43 128-43M200 86v82" fill="none" stroke="#55565b" strokeWidth=".9"/>
        <path d="m50 230 12-35h276l12 35Z" fill="#202126" stroke="#48494e" strokeWidth="1"/>
        <path d="M62 199h276M55 226h290" fill="none" stroke="#5a5b61" strokeWidth=".65" opacity=".5"/>
      </g>
    </svg>
  </dialog>;
}
