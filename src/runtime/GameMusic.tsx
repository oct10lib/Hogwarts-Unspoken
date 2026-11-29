import { useEffect, useRef, useState } from "react";
import { curtainPlayEvent, curtainMusicEvent, GameMusicPlayer, preloadCurtainMusic, preloadNextAmbientMusic } from "./gameMusic";
import "./GameMusic.css";
const preference = "foundphone-music-enabled-v1";
export function useGameMusic({ day, runKey, preview = false }: { day: number; runKey: string; preview?: boolean }) {
  const player = useRef<GameMusicPlayer | null>(null), currentDay = useRef(day);
  const [enabled, setEnabled] = useState(() => { try { return localStorage.getItem(preference) !== "false"; } catch { return true; } });
  const enabledRef = useRef(enabled);
  const [, redraw] = useState(0);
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
    window.addEventListener(curtainMusicEvent, music.stopForCurtain);
    window.addEventListener(curtainPlayEvent, music.playCurtain);
    return () => {
      document.removeEventListener("pointerdown", music.tryPlay, true); document.removeEventListener("keydown", music.tryPlay, true);
      window.removeEventListener(curtainMusicEvent, music.stopForCurtain);
      window.removeEventListener(curtainPlayEvent, music.playCurtain);
      music.dispose(); player.current = null;
    };
  }, [runKey, preview]);
  useEffect(() => { player.current?.enterDay(day); if (day === 31) void preloadCurtainMusic(); }, [day]);
  const currentTrack = player.current?.track?.id;
  useEffect(() => { preloadNextAmbientMusic(currentTrack); }, [currentTrack]);
  if (!player.current?.active) return null;
  return <button className="hogwarts-music-control" type="button" aria-pressed={enabled} aria-label={enabled ? "关闭背景音乐" : "开启背景音乐"} title={player.current.track?.title} onClick={() => {
    const next = !enabled; enabledRef.current = next; setEnabled(next); player.current?.setEnabled(next);
    try { localStorage.setItem(preference, String(next)); } catch { /* Session setting still applies. */ }
  }}><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 18V5l12-2v13" /><ellipse cx="6" cy="18" rx="3" ry="2.4" fill="currentColor" /><ellipse cx="18" cy="16" rx="3" ry="2.4" fill="currentColor" />
    {!enabled && <><path d="M3 3l18 18" stroke="#1a2522" strokeWidth="4" /><path d="M3 3l18 18" /></>}
  </svg></button>;
}
