# Friction: making and checking films

Entries of the friction log (friction.md gives their shape and when one is due) on previews, the film mode, reels, voices and the live page, newest first.

### A check that draws nothing waited ten minutes for the turn, and a reel made with the browser forbidden (2026-12-08)
- Wanted / got: `space.mjs check` and `describe` of a lab film, with twelve agents at work: each stood ten
  minutes behind a measurement that holds the turn alone. On 2026-11-29 the operator forbade the browser, and
  `describe`, a reel's plan (`plan.mjs` answers `Unknown key "clips"`) and `voice.mjs mix`, which reads a
  reel's marks through `space.mjs check`, each needed one.
- Cause: `check` and `describe` open the page in Chrome as a preview does.
- Missing: `check` and `describe` answered from Node, without the turn; a reel's plan in Node; `mix`
  reading the marks through `plan.mjs`, so a voiced reel can be mixed with no browser.
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `plan.mjs`, `reelMarks` in `scripts/voice.mjs`.

### Judging bands and fine noise from a still (2026-12-05)
- Wanted / got: whether half an 8-bit step of dither takes the contours out of a dark gradient; the still
  said "a little", a frame of the mp4 "not at all", and neither is the canvas's own pixels.
- Cause: a still is a JPEG at 0.9 and a render H.264, both smoothing noise under about two levels.
- Missing: a lossless still from `space.mjs still`.
- Where: `toDataURL('image/jpeg', 0.9)` in `src/lib/film_render.ts`; knobs/grade.md, Bands.

### Seeking the film mode from a script in chrome-devtools (2026-11-29)
- Wanted / got: `fourth_dimension` paused at 2:08 by a synthetic drag on the timeline, which threw on
  `setPointerCapture` and left the film where it was.
- Missing: a seek in `window.space` for the film mode (references/live_page.md says how to open a film at
  its second meanwhile).
- Where: `film_player.tsx`, the timeline's pointer handlers; `film_session.ts`.

### A live film's second round taken for a camera bug (2026-11-29)
- Wanted / got: a gathered shape that behaved oddly when the camera turned on the live page; a fix of the
  camera was written, and A/B runs disagreed from one run to the next: some were the film's second round.
- Missing: the live page saying which round it plays (references/live_page.md, "Its rounds").
- Where: `src/lib/film_live.ts`, `film.liveTime`.

### A seek that shows a frame a little other than the render's (2026-11-29)
- Wanted / got: seeks with copies checked pixel for pixel against seeks from the start; three frames moved
  without any copy: pictures of the overlay in `scale` and `grs1915`, and 152 pixels of `fourth_dimension_pop`
  at 343 s.
- Cause: a picture drawn on a 2D canvas some milliseconds after it first shows comes out otherwise than on its
  first frames; `fourth_dimension_pop`'s not found.
- Missing: a picture drawn as it will stay from its first frame (warmed on the film's canvas when it is
  read), and the cause in `fourth_dimension_pop`.
- Where: `drawGraphics` in `film_graphics.ts`; docs/film_rules/player.md, "Every film seeks".

### A line written one way and said another (2026-11-29)
- Wanted / got: subtitles that show "4D" while Drama 3 is given "четыре-дэ"; `voiceFilm` takes one text per
  line for both the take's name and the words the subtitles show.
- Missing: a spoken form in `voiceFilm` itself, beside `cues` (the film-voice skill gives the film's own
  `say` meanwhile).
- Where: `takeFile` and `wordsOfLines` in `scripts/voice.mjs`.

### How far two builds' pictures are apart (2026-11-29)
- Wanted / got: whether a stroke's narrower quad drew the same light; the preview sheets came out up to 18
  of 255 apart where the builds' own pixels were 1 apart: a preview sheet is a JPEG.
- Missing: a lossless sheet from the film API, and a bench that says how far apart two pictures are, not only
  that they are (`space.mjs`'s header says how sheets are drawn as PNG meanwhile).
- Where: the sheet's encoding in `film_render.ts`; `films` in `scripts/bench.mjs`.

### Reading the page after a live film (2026-11-29)
- Wanted / got: a shape facing the camera on a worktree's dev page; it stood oblique and too large: the page
  held the last lab film's settings, saved while the film played.
- Cause: a film played in the scene writes its settings into the store, which is saved; the film mode keeps
  the page's settings aside (`holdSettingsPersistence`), a film in the scene does not.
- Missing: a film in the scene holding the persistence as the film mode does.
- Where: `src/lib/film_in_scene.ts`, `src/lib/settings_persistence.ts`.

### WebGL warnings on the dev server's page (2026-11-29)
- Wanted / got: a clean console on the dev page; got `glGetProgramiv: Program object expected` 36 to 60
  times, which no production build shows.
- Cause: not traced; in development React mounts the canvas's effect twice, which makes and drops a scene
  while its programs compile (`rendererProgramsDone` asks about programs).
- Missing: the dropped scene's programs kept out of the poll, so the dev console is clean.
- Where: `rendererProgramsDone` and `dropRendererPrograms` in `src/lib/particle_renderer.ts`.

### Speaking a film's lines, or changing voice.mjs, from a worktree (2026-11-29)
- Wanted / got: a re-speak of `meditation_4d`, and a changed `voice.mjs` tried, in worktrees of their own; the
  takes landed in the worktree's own `films/voice/`, out of git, gone with it unless copied back by hand.
- Cause: `scripts/voice.mjs` keeps takes in `films/voice/` beside itself (`takes`), so every checkout has its
  own.
- Missing: `voice.mjs` keeping takes in the main checkout's `films/voice/` from any worktree (git's common
  dir), or a way to name the takes' folder (the film-voice skill says what is copied meanwhile).
- Where: `takes` in `scripts/voice.mjs`; `.claude/skills/film-voice/SKILL.md`.

### A screenshot of a live film lands seconds after the wait (2026-11-29)
- Wanted / got: the settled shape at 5.4 s of a `?live=` lab film; twice a picture smeared by the morph that
  began at 6 s, taken for a defect of the shape.
- Cause: the wait for the film's second and `take_screenshot` are two calls, the second one to two seconds
  later.
- Missing: a way to hold the live page's film at a second (references/live_page.md, "Its seconds").
- Where: `film.liveTime` and `film.liveStop` of `window.space.film` in `src/lib/scene_api.ts`.

### Three narrations of one reel on one rented pod (2026-11-29)
- Wanted / got: three texts of `films/meditation_4d` spoken on one Drama 3 pod; after each voice its card sat
  at 0% while this machine's recognizer heard that voice's cue words, three idle spells, and `verify`
  reported a phrase two takes never said.
- Cause: `speak` asks VoiceStudio for the cues inside the job the pod waits on; the phrase is Whisper's own on a
  quiet tail.
- Missing: `drama3_pod.mjs` speaking every voice first and hearing the cues after the pod is deleted, and
  `verify` ignoring words that fall on silence.
- Where: `speak` and `verify` in `scripts/voice.mjs`, `scripts/drama3_pod.mjs`.

### A cue asked for inside drive() is never written (2026-11-29)
- Wanted / got: clip 6 of `films/meditation_4d` starts matter out of the core at a word; the voice script
  never writes that cue, so the outflow starts at half the line whatever the voice.
- Cause: `linesOfReel` plays a clip with a `drive` that only passes time.
- Missing: `linesOfReel` sampling driven functions once (the film-voice skill gives the cue at the clip's top
  meanwhile).
- Where: `linesOfReel` in `scripts/voice.mjs`.

### A check of a clip and its reel wrote the clip over the reel (2026-11-29)
- Wanted / got: `space.mjs check films/blind/clips/03_light.js films/blind/blind.json` wrote the clip's own
  JSON over the reel, with no word that a film stood there.
- Cause: exactly two words, a script and then a `.json`, are read as `check <film> [out.json]`.
- Missing: `check` refusing to write over a file that reads as a film or a reel.
- Where: `check` in `.claude/skills/space-scene/scripts/space.mjs`.

### A film made without looking: what told and what did not (2026-11-29)
- Wanted / got: `films/blind`, a reel written from tested setups and never looked at; whether a frame shows
  its subject no tool says.
- Missing: the mean brightness of every second, the largest step between frames and what moved, from
  `preview` and `render` themselves (`space.mjs`'s header gives the ffmpeg lines meanwhile), and words
  measured against the scene's own marks (a ray, the rings), which `Crowded:` does not see.
- Where: `films/blind/`.

### The film mode in chrome-devtools never made its player (2026-11-29)
- Wanted / got: a looping film in the film mode of the worktree's dev server; a black stage with the
  transport at 0:00, no canvas and no error, on master's code too.
- Cause: not found. The store said `status: 'ready'`.
- Missing: why the mode's stage stays empty in that browser (references/live_page.md says how to drive the
  engine itself meanwhile).
- Where: `startPlayer` and `attachStage` in `src/lib/film_session.ts`, `film_player.tsx`.

### `space.mjs guide` in a fresh worktree (2026-11-28)
- Wanted / got: the film format from `space.mjs guide` in a new worktree; "has no index.html".
- Cause: the guide is read from the built page, and a worktree has no `dist/` until `pnpm build`.
- Missing: a guide that reads the source.
- Where: `.claude/skills/space-scene/scripts/space.mjs`.

### A shape's width cannot follow a value (2026-11-27)
- Wanted / got: a body that thins as it stretches; "width takes a number, got 'w'".
- Missing: `width` as a value (craft/shapes.md gives the stroke over a stroke meanwhile).
- Where: the falling body in `films/fourth_dimension_pop/clips/10_more.js`.

### Reading a contact sheet's tiles as one frame (2026-11-27)
- Wanted / got: a reviewer reported a blocker in the pop film's clips 6 to 8: kinks belonging to no line, at
  x 0.22 and 0.78 of the frame; no single frame has them.
- Cause: the tiles of a preview and of `review.mjs` sheets touch with no gap, so lines of neighbouring frames
  meet at the shared edge.
- Missing: a dark gutter between the tiles of a sheet, which would end this misreading for reviewers too.
- Where: `review.mjs` and the preview sheet in `film_render.ts`.
