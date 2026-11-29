# Game music

The four dated cues are December 6, 12, 24 and 31. The three ordinary tracks use the upload order: ambient-01 → ambient-02 → ambient-03 → ambient-01, forever. All files are audio extracted from the supplied videos without re-encoding; videos are not published.

A dated cue immediately interrupts ordinary music, saving the ordinary track index and position. It continues across ordinary days until it ends, then resumes that exact ordinary track position. A newer dated cue immediately supersedes an unfinished earlier dated cue; obsolete special cues are not queued. Preloading the next ordinary track reduces gaps at playlist transitions.

Continue on the ending page synchronously stops calendar music and starts Fireworks on the same audio element, without waiting for animation or fonts. Fireworks is fetched in advance on December 31 and on the ending page. Under the latest playlist rule, Fireworks also returns to the ordinary bookmark when it ends. Returning from the thanks page preserves the current music: an unfinished Fireworks continues, and any ordinary music already playing stays uninterrupted. The note/muted-note control applies to every track.

Current audio position and the ordinary bookmark are saved per player run; preview playback never writes normal progress. Legacy music saves migrate without touching story saves. Explicit restart pauses audio before deleting all current-run records. Only explicit stopping/reset or leaving the game stops the loop; ordinary scene and date changes do not reset it.

Curtain progress remains separately saved in foundphone-curtain-v1. Credits resume after refresh; thanks remain after reveal. Ending IDs, affinity, clues, mail, other runs and unrelated app storage are unaffected.
