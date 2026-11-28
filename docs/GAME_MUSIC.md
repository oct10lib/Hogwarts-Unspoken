# Game music

`src/runtime/gameMusic.ts` maps the user-supplied audio to December 6, 12, 24 and 31. Files are AAC audio extracted from the supplied videos without re-encoding. Videos are not published.

Each cue plays once. Date changes preserve playback position; a later cue waits for unfinished music. Playback progress and the queue are saved per player run. Date previews never write normal playback progress. The global sound preference is independent of story saves.

December 31 music remains active on the ending page. Returning to that day's schedule and reopening the ending must not restart it. The future curtain scene is a hard boundary: call the exported function below from the future Continue handler **before** starting curtain music:

```ts
import { stopMusicForCurtain } from "./gameMusic";
stopMusicForCurtain();
// Then open the curtain scene and start its separately supplied audio.
```

This immediately pauses calendar music, clears pending tracks and saves the stopped state, so reloading does not restart it. Advancing beyond day 31 also stops it. No curtain scene or new Continue button is implemented yet.
