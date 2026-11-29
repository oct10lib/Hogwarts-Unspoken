# Seven-person opening archive

The cover's gate click opens the archive before registration for a new player. Existing valid identities bypass it. Explicit restart still clears the current run and goes directly to registration. `?preview=intro` isolates the introduction from normal saves and ends on a preview completion surface.

Order is oldest first: Bae Junyoung, Kim Younghoon, Lee Hyunjae, Lee Juyeon, Ji Changmin, Kim Sunwoo, Sohn Youngjae. Names and paired Chinese/Korean quotes are stored in `src/runtime/studentArchive.ts`; no biographies are added. Actual existing houses are retained, including Hyunjae's Gryffindor.

The seven owner-supplied photos have transparent cutouts. Original voice clips are extracted without transcription or rewriting. Voice end events begin a 2.3-second reading pause and a 0.7-second page transition. Replay cancels the previous transition. Hidden tabs pause the narration and advance timer. Browser-blocked audio exposes the play/replay control.

The final owner-supplied MOV supplies looping introduction music. It plays only through the archive, ducks underneath each voice, and stops on completion/skip. Registration is silent, per the latest instruction. Normal game music starts with its existing ambient track 1 after identity confirmation; existing players keep their saved music state.

Visual: dark house-colored paper, fine metallic border and corner runes, low house-colored glow, restrained star orbits and dust, transparent half-body portraits. Roman names use Pinyon Script. Cinzel Decorative, IM Fell English, Cormorant Garamond, Noto Serif KR and Noto Serif SC are bundled with licenses. Proprietary FangZheng fonts and MaruBuri are not claimed as present: Chinese names/quotes use Noto Serif SC and Korean names/quotes use Noto Serif KR.

Verification: `npm run typecheck`, `npm run lint`, `npm test`, `npm run story:validate`, `npm run story:test`, and the production build. `scripts/verify-student-archive.mjs` runs Chromium with native audio, seven auto-advances, one narration at a time, replay, skip, silent registration, ambient track 1 on new-game entry, saved identity bypass, preview storage isolation, and mobile/desktop overflow checks. The script seeks close to each actual media end to exercise native end events rather than synthesizing events.

No route JSON, story compiler, album, mailbox, ending, calendar music controller, or saved progress schema is changed.
