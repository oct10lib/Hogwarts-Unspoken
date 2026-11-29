export const gameMusicTracks = [
  { day: 6, id: "first-snow", title: "初雪", file: "dec06-first-snow.m4a" },
  { day: 12, id: "nimbus2000", title: "光轮2000", file: "dec12-nimbus2000.m4a" },
  { day: 24, id: "waltz", title: "圆舞曲", file: "dec24-waltz.m4a" },
  { day: 31, id: "finale", title: "跨年", file: "dec31-finale.m4a" },
] as const;
export const curtainTrack = { id: "curtain", title: "Fireworks", file: "curtain-fireworks.m4a" } as const;
export const ambientMusicTracks = [
  { id: "ambient-1", title: "背景音乐 1", file: "ambient-01.m4a" },
  { id: "ambient-2", title: "背景音乐 2", file: "ambient-02.m4a" },
  { id: "ambient-3", title: "背景音乐 3", file: "ambient-03.m4a" },
] as const;
type SavedMusic = { triggered: number[]; track?: string; position: number; finished: boolean; pending?: string[]; ambient?: { index: number; position: number }; stopped?: boolean };
export type MusicAudio = Pick<HTMLAudioElement, "src" | "currentTime" | "volume" | "loop" | "paused" | "duration" | "preload" | "play" | "pause" | "load" | "addEventListener" | "removeEventListener">;
export class GameMusicPlayer {
  private state: SavedMusic;
  private enabled: boolean;
  private disposed = false;
  private ready = false;
  constructor(private audio: MusicAudio, private base: string, read: () => string | null, private write: (value: string) => void, enabled: boolean, private changed: () => void) {
    this.enabled = enabled;
    try {
      const saved = JSON.parse(read() ?? "null") as SavedMusic | null;
      this.state = saved && Array.isArray(saved.triggered) && Number.isFinite(saved.position) ? saved : { triggered: [], position: 0, finished: false };
    } catch { this.state = { triggered: [], position: 0, finished: false }; }
    // Old calendar queues are superseded by the explicitly prioritised special-day cues.
    const oldPending = this.state.pending ?? [];
    this.state.triggered = this.state.triggered.filter(day => !gameMusicTracks.some(track => track.day === day && oldPending.includes(track.id)));
    this.state.pending = [];
    const bookmark = this.state.ambient;
    this.state.ambient = bookmark && Number.isInteger(bookmark.index) && bookmark.index >= 0 && bookmark.index < ambientMusicTracks.length && Number.isFinite(bookmark.position) && bookmark.position >= 0
      ? bookmark : { index: 0, position: 0 };
    audio.volume = .35; audio.loop = false; audio.preload = "metadata";
    audio.addEventListener("loadedmetadata", this.restorePosition);
    audio.addEventListener("timeupdate", this.checkpoint);
    audio.addEventListener("ended", this.ended);
    if (this.active) this.loadTrack();
  }
  get track() { return [...gameMusicTracks, ...ambientMusicTracks, curtainTrack].find(track => track.id === this.state.track); }
  get active() { return Boolean(this.track && !this.state.finished && !this.state.stopped); }
  private save() { try { this.write(JSON.stringify(this.state)); } catch { /* Continue if storage is unavailable. */ } }
  private restorePosition = () => {
    if (this.state.position > 0 && Number.isFinite(this.audio.duration)) this.audio.currentTime = Math.min(this.state.position, Math.max(0, this.audio.duration - .05));
    this.ready = true;
  };
  private capturePosition() {
    if (this.ready && this.active) this.state.position = this.audio.currentTime;
    const index = ambientMusicTracks.findIndex(track => track.id === this.state.track);
    if (index >= 0) this.state.ambient = { index, position: this.state.position };
  }
  private checkpoint = () => {
    if (this.ready && this.active && Math.abs(this.audio.currentTime - this.state.position) >= 1) { this.capturePosition(); this.save(); }
  };
  private ended = () => {
    if (this.state.stopped || this.disposed) return;
    const index = ambientMusicTracks.findIndex(track => track.id === this.state.track);
    if (index >= 0) this.state.ambient = { index: (index + 1) % ambientMusicTracks.length, position: 0 };
    // Both calendar specials and Fireworks return to the suspended ordinary song.
    this.startAmbient();
  };
  private loadTrack() {
    if (!this.track) return;
    this.ready = false;
    this.audio.src = `${this.base}music/${this.track.file}`; this.audio.load(); this.tryPlay();
  }
  private switchTrack(id: string, position: number) {
    this.audio.pause(); this.state = { ...this.state, track: id, position, finished: false, stopped: false, pending: [] };
    this.save(); this.loadTrack(); this.changed();
  }
  private startAmbient() {
    const bookmark = this.state.ambient!;
    this.switchTrack(ambientMusicTracks[bookmark.index].id, bookmark.position);
  }
  enterDay(day: number) {
    if (day > 31) { this.stopForCurtain(); return; }
    if (day < 1) return; // Standalone curtain previews trigger their own music.
    const track = gameMusicTracks.find(track => track.day === day);
    if (track && !this.state.triggered.includes(day)) {
      this.capturePosition(); this.state.triggered = [...this.state.triggered, day];
      // A dated cue starts immediately, even if another cue has not finished.
      this.switchTrack(track.id, 0);
    } else if (!this.active && !this.state.stopped) this.startAmbient();
    else this.tryPlay();
  }
  tryPlay = () => {
    if (this.disposed || !this.enabled || !this.active || !this.audio.paused) return;
    void this.audio.play().catch(() => { /* Retry synchronously on the next user gesture. */ });
  };
  playCurtain = () => { this.capturePosition(); this.switchTrack(curtainTrack.id, 0); };
  stopForCurtain = () => {
    this.capturePosition(); this.audio.pause();
    this.state = { ...this.state, finished: true, stopped: true, pending: [] };
    this.save(); this.changed();
  };
  setEnabled(enabled: boolean) { this.enabled = enabled; if (enabled) this.tryPlay(); else this.audio.pause(); }
  dispose() {
    this.disposed = true;
    if (this.active) { this.capturePosition(); this.save(); }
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


const ambientPreloads = new Map<string, Promise<void>>();
export function preloadNextAmbientMusic(trackId?: string) {
  const index = ambientMusicTracks.findIndex(track => track.id === trackId);
  if (index < 0) return;
  const next = ambientMusicTracks[(index + 1) % ambientMusicTracks.length];
  if (!ambientPreloads.has(next.id)) ambientPreloads.set(next.id,
    fetch(`${import.meta.env.BASE_URL}music/${next.file}`, { cache: "force-cache" })
      .then(response => { if (!response.ok) throw new Error("Audio preload unavailable"); return response.arrayBuffer(); })
      .then(() => undefined).catch(() => { ambientPreloads.delete(next.id); }));
}
