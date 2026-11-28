import { useEffect, useRef } from "react";
import { showJacobChristmasLetter, type ChristmasLetterContent } from "./JacobChristmasLetter";
export const younghoonChristmasLetterText = [
  "圣诞快乐！",
  "谢谢你陪我度过今年冬天里这么多特别的日子",
  "希望接下来的日子也有许多值得一起记住的事情",
  "Younghoon",
] as const;
const content: ChristmasLetterContent = {
  label: "金泳勋的圣诞来信",
  front: "Merry Christmas from Younghoon",
  text: younghoonChristmasLetterText,
  reveals: [4300, 5600, 7600, 9800],
  writtenAt: 11000,
  className: "younghoon-christmas-letter",
};
export function YounghoonChristmasLetter({
  startedAt,
  onStart,
  onContinue,
}: {
  startedAt?: number;
  onStart: (time: number) => void;
  onContinue: () => void;
}) {
  const callbacks = useRef({ onStart, onContinue }),
    initial = useRef(startedAt);
  useEffect(() => {
    callbacks.current = { onStart, onContinue };
  }, [onStart, onContinue]);
  useEffect(
    () =>
      showJacobChristmasLetter(
        initial.current,
        (time) => callbacks.current.onStart(time),
        () => callbacks.current.onContinue(),
        content,
      ),
    [],
  );
  return null;
}
