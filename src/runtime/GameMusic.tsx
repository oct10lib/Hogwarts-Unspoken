import { useEffect, useRef, useState, type CSSProperties } from "react";
import { GameMusicPlayer } from "./gameMusic";
import "./GameMusic.css";
const preference = "foundphone-music-enabled-v1";
export function useGameMusic({ day, runKey, preview = false }: { day: number; runKey: string; preview?: boolean }) {
  const player = useRef<GameMusicPlayer | null>(null), currentDay = useRef(day);
  const [enabled, setEnabled] = useState(() => { try { return localStorage.getItem(preference) !== "false"; } catch { return true; } });
  const enabledRef = useRef(enabled);
  const [, redraw] = useState(0);
  const [peerOffset, setPeerOffset] = useState(12);
  useEffect(() => {
    const menu = document.querySelector(".hogwarts-player-menu");
    const align = () => { const rect = menu?.getBoundingClientRect(); setPeerOffset(rect?.width ? window.innerWidth - rect.left + 8 : 12); };
    align(); const observer = new ResizeObserver(align); if (menu) observer.observe(menu);
    window.addEventListener("resize", align);
    return () => { observer.disconnect(); window.removeEventListener("resize", align); };
  }, []);
  currentDay.current = day;
  useEffect(() => {
    const key = `foundphone-music-v1:${runKey}`;
    const music = new GameMusicPlayer(new Audio(), import.meta.env.BASE_URL,
      () => preview ? null : localStorage.getItem(key), value => { if (!preview) localStorage.setItem(key, value); },
      enabledRef.current, () => redraw(value => value + 1));
    player.current = music; music.enterDay(currentDay.current); redraw(value => value + 1);
    // Browsers may require an explicit gesture; failure never blocks the story.
    document.addEventListener("pointerdown", music.tryPlay, true);
    document.addEventListener("keydown", music.tryPlay, true);
    return () => {
      document.removeEventListener("pointerdown", music.tryPlay, true); document.removeEventListener("keydown", music.tryPlay, true);
      music.dispose(); player.current = null;
    };
  }, [runKey, preview]);
  useEffect(() => { player.current?.enterDay(day); }, [day]);
  if (!player.current?.active) return null;
  return <button className="hogwarts-music-control" style={{ "--music-peer-offset": `${peerOffset}px` } as CSSProperties} type="button" aria-pressed={enabled} aria-label={enabled ? "关闭背景音乐" : "开启背景音乐"} title={player.current.track?.title} onClick={() => {
    const next = !enabled; enabledRef.current = next; setEnabled(next); player.current?.setEnabled(next);
    try { localStorage.setItem(preference, String(next)); } catch { /* Session setting still applies. */ }
  }}>{enabled ? "♫ 音乐开" : "♫ 音乐关"}</button>;
}
