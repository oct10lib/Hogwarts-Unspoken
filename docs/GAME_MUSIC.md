# Game music

`src/runtime/gameMusic.ts` maps the user-supplied audio to December 6, 12, 24 and 31. Files are AAC audio extracted from the supplied videos without re-encoding. Videos are not published.

Each cue plays once. Date changes preserve playback position; a later cue waits for unfinished music. Playback progress and the queue are saved per player run. Date previews never write normal playback progress. The global sound preference is independent of story saves.

December 31 music remains active on the ending page. Continue calls `startCurtainMusic()` before opening the credits: this immediately stops calendar music, clears queued tracks and starts the user-supplied Fireworks on the same audio element. The global note/muted-note control applies to both calendar and curtain audio. Returning from the final thanks stops curtain music and opens the read-only day-31 schedule.

Curtain progress is saved separately by run and lead in `foundphone-curtain-v1`. Rolling credits resume after refresh; final thanks remain after their reveal. Explicit restart calls `stopMusicForCurtain()` before deleting all current-run keys, including music and curtain progress. Unrelated runs, unrelated app storage and the global music preference remain untouched. Preview progress is never written into the normal run.

Fireworks is fetched into the browser cache when December 31 starts and again on the ending page if necessary. Preloading never plays it. Continue calls `startCurtainMusic()` synchronously as its first operation; it never waits for the page transition, fonts, credits or a timer. The timing browser test records both the playback request and the native playing event.
