import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import strokes from "./younghoonPostcardStrokes.json";
import "./YounghoonPostcard.css";
const phrase = "给今天陪我寄信的人";
const characters = Array.from(phrase).map(letter => strokes[letter as keyof typeof strokes]);
const strokeTime = 6500 / characters.reduce((sum, character) => sum + character.strokes.length, 0);
const writingStart = 3400;
const strokeCount = characters.reduce((sum, character) => sum + character.strokes.length, 0);
const signatureStart = writingStart + strokeCount * strokeTime + 650;
export const YOUNGHOON_POSTCARD_FINISH = signatureStart + 2900 + 1700;
// Original cursive pen paths: y o u n g h o n g. Each curve is drawn continuously.
const signature = [
 "M 7 24 C 3 38 7 42 15 26 L 8 53 C 4 68 -5 63 1 55 C 8 47 16 43 25 28",
 "M 25 28 C 33 17 39 21 34 33 C 29 44 20 38 25 28 C 28 21 35 26 43 25",
 "M 43 25 C 37 44 47 40 54 24 C 48 44 56 39 62 30",
 "M 62 30 L 65 24 L 62 39 C 73 18 79 18 74 35 C 72 43 81 37 84 30",
 "M 84 30 C 93 15 103 20 95 34 C 86 47 79 35 89 25 C 99 16 99 22 96 35 L 90 57 C 86 69 77 61 85 53 C 93 45 103 42 111 28",
 "M 111 28 C 128 -4 131 0 123 16 L 110 39 C 123 19 132 18 126 34 C 123 43 133 39 138 29",
 "M 138 29 C 145 16 154 22 147 35 C 140 45 132 36 140 25 C 144 20 150 27 159 25",
 "M 159 25 L 155 39 C 167 17 174 20 169 34 C 165 45 176 37 181 28",
 "M 181 28 C 190 14 199 22 190 35 C 181 46 176 34 184 26 C 194 17 196 22 192 37 L 186 57 C 181 70 173 61 181 53 C 190 45 201 44 210 36",
];
export function YounghoonPostcard({ startedAt, onStart, onContinue }: {
  startedAt?: number; onStart: (time: number) => void; onContinue: () => void;
}) {
  const id = useId().replace(/:/g, ""), dialog = useRef<HTMLDialogElement>(null), image = useRef<HTMLImageElement>(null);
  const initial = useRef(startedAt), callbacks = useRef({ onStart, onContinue });
  const [elapsed, setElapsed] = useState<number>();
  useEffect(() => { callbacks.current = { onStart, onContinue }; }, [onStart, onContinue]);
  useEffect(() => {
    dialog.current?.showModal();
    let cancelled = false, timer: number | undefined;
    const run = () => {
      if (cancelled) return;
      const start = initial.current ?? Date.now();
      if (initial.current === undefined) callbacks.current.onStart(start);
      // Negative animation delay restores the same pen position after refresh.
      setElapsed(Math.max(0, Date.now() - start));
      timer = window.setTimeout(() => callbacks.current.onContinue(), Math.max(0, YOUNGHOON_POSTCARD_FINISH - (Date.now() - start)));
    };
    void image.current?.decode().then(run, run);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, []);
  let strokeIndex = 0;
  return <dialog ref={dialog} className="younghoon-postcard-modal" aria-label="金泳勋的夜景明信片" onCancel={event => event.preventDefault()}>
    <div className="younghoon-postcard-stage" data-ready={elapsed !== undefined} style={{ "--postcard-elapsed": `${elapsed ?? 0}ms` } as CSSProperties}>
      <div className="younghoon-postcard-turn">
        <div className="younghoon-postcard-front"><img ref={image} src={`${import.meta.env.BASE_URL}media/younghoon/day14-postcard-front.jpg`} alt="霍格沃茨城堡夜景，灯火与弯月倒映在湖面" /></div>
        <div className="younghoon-postcard-back">
          <svg className="younghoon-postcard-words" viewBox="0 0 9400 1100" role="img" aria-label={phrase}>
            {characters.map((character, index) => <g key={index} transform={`translate(${index * 1040 + 20} 980) scale(1 -1)`}>
              {character.strokes.map((outline, n) => {
                const delay = writingStart + strokeIndex++ * strokeTime;
                const points = character.medians[n];
                const path = points.map((p, i) => `${i ? "L" : "M"} ${p[0]} ${p[1]}`).join(" ");
                const mask = `${id}-${index}-${n}`;
                return <g key={n}>
                  <defs><mask id={mask} maskUnits="userSpaceOnUse" x="-100" y="-150" width="1224" height="1224"><path className="younghoon-postcard-pen" d={path} pathLength="1" fill="none" stroke="white" strokeWidth="90" strokeLinecap="round" strokeLinejoin="round" style={{ "--pen-delay": `${delay}ms`, "--pen-duration": `${strokeTime}ms` } as CSSProperties} /></mask></defs>
                  <path d={outline} fill="#3e3c39" mask={`url(#${mask})`} />
                </g>;
              })}
            </g>)}
          </svg>
          <svg className="younghoon-postcard-signature" viewBox="-8 0 230 75" role="img" aria-label="younghong">
            {signature.map((path, index) => <path key={index} className="younghoon-postcard-pen" d={path} pathLength="1" fill="none" stroke="#3e3c39" strokeWidth={index % 2 ? 1.5 : 1.9} strokeLinecap="round" strokeLinejoin="round" style={{ "--pen-delay": `${signatureStart + index * 300}ms`, "--pen-duration": "300ms" } as CSSProperties} />)}
          </svg>
        </div>
      </div>
    </div>
  </dialog>;
}
