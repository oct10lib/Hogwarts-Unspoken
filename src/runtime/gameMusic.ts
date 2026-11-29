export const gameMusicTracks = [
  { day: 6, id: "first-snow", title: "初雪", file: "dec06-first-snow.m4a" },
  { day: 12, id: "nimbus2000", title: "光轮2000", file: "dec12-nimbus2000.m4a" },
  { day: 24, id: "waltz", title: "圆舞曲", file: "dec24-waltz.m4a" },
  { day: 31, id: "finale", title: "跨年", file: "dec31-finale.m4a" },
] as const;
export const curtainTrack = { id: "curtain", title: "Fireworks", file: "curtain-fireworks.m4a" } as const;
type SavedMusic = { triggered: number[]; track?: string; position: number; finished: boolean; pending?: string[] };
export type MusicAudio = Pick<HTMLAudioElement, "src" | "currentTime" | "volume" | "loop" | "paused" | "duration" | "preload" | "play" | "pause" | "load" | "addEventListener" | "removeEventListener">;
export class GameMusicPlayer {
  private state: SavedMusic;
  private enabled: boolean;
  private disposed = false;
  private ready = false;
  constructor(private audio: MusicAudio, private base: string, private read: () => string | null, private write: (value: string) => void, enabled: boolean, private changed: () => void) {
    this.enabled = enabled;
    try {
      const saved = JSON.parse(read() ?? "null") as SavedMusic | null;
      this.state = saved && Array.isArray(saved.triggered) && Number.isFinite(saved.position) ? saved : { triggered: [], position: 0, finished: false };
    } catch { this.state = { triggered: [], position: 0, finished: false }; }
    audio.volume = .35; audio.loop = false; audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", this.restorePosition);
    audio.addEventListener("timeupdate", this.checkpoint);
    audio.addEventListener("ended", this.ended);
    if (this.track && !this.state.finished) this.loadTrack();
  }
  get track() { return [...gameMusicTracks, curtainTrack].find(track => track.id === this.state.track); }
  get active() { return Boolean(this.track && !this.state.finished); }
  private save() { try { this.write(JSON.stringify(this.state)); } catch { /* Continue playback if storage is unavailable. */ } }
  private restorePosition = () => {
    if (this.state.position > 0 && Number.isFinite(this.audio.duration)) this.audio.currentTime = Math.min(this.state.position, Math.max(0, this.audio.duration - .05));
    this.ready = true;
  };
  private checkpoint = () => {
    if (this.ready && this.active && Math.abs(this.audio.currentTime - this.state.position) >= 1) { this.state.position = this.audio.currentTime; this.save(); }
  };
  private ended = () => {
    const next = this.state.pending?.[0];
    this.state = next ? { ...this.state, track: next, pending: this.state.pending!.slice(1), position: 0, finished: false }
      : { ...this.state, finished: true, position: this.audio.currentTime };
    this.save(); if (next) this.loadTrack(); this.changed();
  };
  private loadTrack() {
    if (!this.track) return;
    this.ready = false;
    this.audio.src = `${this.base}music/${this.track.file}`; this.audio.load(); this.tryPlay();
  }
  enterDay(day: number) {
    if (day > 31) { this.stopForCurtain(); return; }
    const track = gameMusicTracks.find(track => track.day === day);
    if (track && !this.state.triggered.includes(day)) {
      const triggered = [...this.state.triggered, day];
      if (this.active) {
        this.state = { ...this.state, triggered, pending: [...this.state.pending ?? [], track.id] };
        this.save(); this.tryPlay();
      } else {
        this.state = { triggered, track: track.id, position: 0, finished: false };
        this.save(); this.loadTrack(); this.changed();
      }
    } else this.tryPlay(); // Advancing an ordinary day never resets an unfinished song.
  }
  tryPlay = () => {
    if (this.disposed || !this.enabled || !this.active || !this.audio.paused) return;
    void this.audio.play().catch(() => { /* Retry synchronously on the next user gesture. */ });
  };
  playCurtain = () => {
    this.audio.pause(); this.state = { ...this.state, track: curtainTrack.id, pending: [], position: 0, finished: false };
    this.save(); this.loadTrack(); this.changed();
  };
  stopForCurtain = () => {
    this.audio.pause();
    this.state = { ...this.state, finished: true, pending: [], position: this.audio.currentTime };
    this.save(); this.changed();
  };
  setEnabled(enabled: boolean) { this.enabled = enabled; if (enabled) this.tryPlay(); else this.audio.pause(); }
  dispose() {
    this.disposed = true;
    if (this.active && this.ready) { this.state.position = this.audio.currentTime; this.save(); }
    this.audio.pause();
    this.audio.removeEventListener("loadedmetadata", this.restorePosition);
    this.audio.removeEventListener("timeupdate", this.checkpoint);
    this.audio.removeEventListener("ended", this.ended);
    this.audio.src = ""; this.audio.load();
  }
}

// Call this from the future ending-page Continue action, before starting curtain music.
export const curtainMusicEvent = "foundphone:curtain-start";
export function stopMusicForCurtain() { window.dispatchEvent(new Event(curtainMusicEvent)); }

export const curtainPlayEvent = "foundphone:curtain-play";
export function startCurtainMusic() { stopMusicForCurtain(); window.dispatchEvent(new Event(curtainPlayEvent)); }

let curtainPreload: Promise<void> | undefined;
/** Warm the complete file while the player reads the ending; never await it in Continue. */
export function preloadCurtainMusic(): Promise<void> {
  return curtainPreload ??= fetch(`${import.meta.env.BASE_URL}music/${curtainTrack.file}`, { cache: "force-cache" })
    .then(response => { if (!response.ok) throw new Error("Audio preload unavailable"); return response.arrayBuffer(); })
    .then(() => undefined).catch(() => { curtainPreload = undefined; });
}
