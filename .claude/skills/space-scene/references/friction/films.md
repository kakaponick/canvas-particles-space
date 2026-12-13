# Friction: making and checking films

Entries of the friction log (friction.md gives their shape and when one is due) on previews, the film mode, reels, voices and the live page, newest first.

### Where an orbiting star stands, read off stills (2026-12-13)
- Wanted / got: whether `no_hiding`'s star stands straight behind the hole on its reckoned second, 24.28 s;
  no tool says where a star is, so its place was read off three previews at Trail 0, as the angles of its two
  arcs round the shadow's middle in the JPEG, each preview 5 to 10 minutes in the machine's turn.
- Missing: `measure()`'s stars giving each star's place and its angle round the hole from the camera's line,
  and a film's check printing them at the seconds it is asked for.
- Where: `measureStars` in `src/lib/scene_measure.ts`; the habit in knobs/orbiting-stars.md.

### Several previews on one line, each behind the machine's turn (2026-12-13)
- Wanted / got: four single frames of `films/falling_cube` in one `space.mjs preview` line, the browser
  started once; each job asked for the turn anew, waited 80 to 190 s behind other agents' films and benches,
  and one line of three jobs outran the shell's ten minutes.
- Missing: one turn for every job of a line, or a still sheet of chosen seconds at the film's own size.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: one preview of every
  second to read, and a single job for a frame wanted at full size).

### One key's gates waited for the machine's turn still by still (2026-12-13)
- Wanted / got: `gates.mjs --keys cosmicWebAge`, a new gate held to the picture while eight films landed; each of
  its 39 stills took the turn on its own: 28 waits, 37 minutes, where a first run with a 50-minute limit drew
  no still before the limit took it.
- Missing: `gates.mjs` drawing its stills in one turn (one browser, the stills one after another).
- Where: `scripts/gates.mjs` (the habit in its header: start it first, in the background, with no limit under
  an hour and a half on a busy machine).

### A film whose subject is a stroke's length, reviewed on shrunk sheets (2026-12-13)
- Wanted / got: the reviewer of `too_fast` to judge strokes 20 and 60 px long and the sky's points; its sheets'
  tiles are 3.75 times smaller than the frame, so it worked the lengths out from the script, took the outer
  disc of take one for grey noise, and the blobs of a row of stars it could not tell from the shrinking.
- Missing: a sheet that holds a crop of a frame at its own size beside the tiles (the place a film's subject
  is), or `review.mjs --crop`.
- Where: `review.mjs`, the film-review agent; meanwhile a still at the film's size (`space.mjs preview` with
  one second) is read beside the sheet.

### A still of a change that drew nothing, its GL error unsaid (2026-12-13)
- Wanted / got: F39's first still of the Traced Disc preset, its flow cut by a pass of transform feedback; the
  still showed the ring alone, after a 10-minute wait for the turn, and said nothing of why: the feedback's draw
  was refused (its buffer still named by a disabled attribute), so every piece read no slice.
- Missing: `space.mjs still` and `preview` printing the GL errors the page met while drawing (`gl.getError()` read
  once a frame in the film mode, with the draw it followed), so a refused draw is named in the still's output.
- Where: `.claude/skills/space-scene/scripts/space.mjs`; docs/render.md (the habit, in "Frame pipeline": a
  buffer a feedback writes is named by no attribute).

### The film's guide waited in the machine's turn (2026-12-11)
- Wanted / got: the shape of a one-still film for F7's stills; `space.mjs guide` printed nothing for two
  minutes, behind another agent's check, though the guide is a text; the shape was read off the skill's
  tracer instead (SKILL.md, "The tracer").
- Cause: `guide` goes through the space server and its Chrome, and so waited behind the turn as `check` does.
- Missing: `space.mjs guide` printing FILM_GUIDE from Node with no page.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: a still's film is the skill's
  tracer, `{ "duration": 2, "size": "1080p", "warmup": 2, "preset": "<name>", "settings": { ... } }`).

### A check that draws nothing waited ten minutes for the turn, and a reel made with the browser forbidden (2026-12-08)
- Wanted / got: `space.mjs check` and `describe` of a lab film stood ten minutes behind a measurement holding
  the turn alone. With the browser forbidden (the operator, 2026-11-29), `describe`, a reel's plan
  (`plan.mjs` answers `Unknown key "clips"`) and `voice.mjs mix` (it reads a reel's marks through `check`)
  each needed one.
- Missing: `check` and `describe` answered from Node without the turn; a reel's plan in Node; `mix` reading
  the marks through `plan.mjs`.
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `plan.mjs`, `reelMarks` in `scripts/voice.mjs`.

### Judging bands and fine noise from a still (2026-12-05)
- Wanted / got: whether half an 8-bit step of dither takes the contours out of a dark gradient; the still
  said "a little", the mp4 "not at all".
- Cause: a still is a JPEG at 0.9 and a render H.264, both smoothing noise under about two levels.
- Missing: a lossless still from `space.mjs still`.
- Where: `toDataURL('image/jpeg', 0.9)` in `src/lib/film_render.ts`; knobs/grade.md, Bands.

### Seeking the film mode from a script in chrome-devtools (2026-11-29)
- Wanted / got: `fourth_dimension` paused at 2:08 by a synthetic drag on the timeline, which threw on
  `setPointerCapture`.
- Missing: a seek in `window.space` for the film mode (references/live_page.md opens a film at its second
  meanwhile).
- Where: the timeline's pointer handlers in `film_player.tsx`; `film_session.ts`.

### A live film's second round taken for a camera bug (2026-11-29)
- Wanted / got: a gathered shape odd when the camera turned on the live page; a camera fix was written, and
  A/B runs disagreed: some were the film's second round.
- Missing: the live page saying which round it plays (references/live_page.md, "Its rounds").
- Where: `src/lib/film_live.ts`, `film.liveTime`.

### A seek that shows a frame a little other than the render's (2026-11-29)
- Wanted / got: seeks with copies matched pixel for pixel against seeks from the start, but for pictures of
  the overlay in `scale` and `grs1915`, and 152 pixels of `fourth_dimension_pop` at 343 s.
- Cause: a picture drawn on a 2D canvas some milliseconds after it first shows comes out otherwise;
  `fourth_dimension_pop`'s not found.
- Missing: a picture drawn as it will stay from its first frame, and the cause in `fourth_dimension_pop`.
- Where: `drawGraphics` in `film_graphics.ts`; docs/film_rules/player.md, "Every film seeks".

### A line written one way and said another (2026-11-29)
- Wanted / got: subtitles showing "4D" while Drama 3 is given "четыре-дэ"; `voiceFilm` takes one text per
  line for the take's name and the subtitles both.
- Missing: a spoken form in `voiceFilm` itself, beside `cues` (the film-voice skill gives the film's own
  `say` meanwhile).
- Where: `takeFile` and `wordsOfLines` in `scripts/voice.mjs`.

### How far two builds' pictures are apart (2026-11-29)
- Wanted / got: whether a narrower stroke quad drew the same light; the preview sheets came out up to 18 of
  255 apart where the builds' pixels were 1 apart: a preview sheet is a JPEG.
- Missing: a lossless sheet from the film API, and a bench that says how far apart two pictures are
  (`space.mjs`'s header draws sheets as PNG meanwhile).
- Where: the sheet's encoding in `film_render.ts`; `films` in `scripts/bench.mjs`.

### Reading the page after a live film (2026-11-29)
- Wanted / got: a shape facing the camera on a dev page; it stood oblique and too large, in the last lab
  film's settings.
- Cause: a film played in the scene writes its settings into the saved store; the film mode holds them aside
  (`holdSettingsPersistence`), a film in the scene does not.
- Missing: a film in the scene holding the persistence as the film mode does.
- Where: `src/lib/film_in_scene.ts`, `src/lib/settings_persistence.ts`.

### WebGL warnings on the dev server's page (2026-11-29)
- Wanted / got: `glGetProgramiv: Program object expected` 36 to 60 times on the dev page, never on a
  production build.
- Cause: not traced; React mounts the canvas's effect twice in development, dropping a scene while its
  programs compile.
- Missing: the dropped scene's programs kept out of the poll.
- Where: `rendererProgramsDone` and `dropRendererPrograms` in `src/lib/particle_renderer.ts`.

### Speaking a film's lines, or changing voice.mjs, from a worktree (2026-11-29)
- Wanted / got: a re-speak of `meditation_4d` in a worktree; the takes landed in the worktree's own
  `films/voice/`, out of git, gone with it unless copied back.
- Cause: `takes` in `scripts/voice.mjs` lies beside the script, so every checkout has its own.
- Missing: takes kept in the main checkout's `films/voice/` from any worktree (git's common dir), or a way to
  name the folder (the film-voice skill says what is copied meanwhile).
- Where: `takes` in `scripts/voice.mjs`; `.claude/skills/film-voice/SKILL.md`.

### A screenshot of a live film lands seconds after the wait (2026-11-29)
- Wanted / got: the settled shape at 5.4 s of a `?live=` lab film; twice a picture smeared by the morph that
  began at 6 s, taken for a defect.
- Cause: the wait and `take_screenshot` are two calls, one to two seconds apart.
- Missing: the live page's film held at a second (references/live_page.md, "Its seconds").
- Where: `film.liveTime` and `film.liveStop` in `src/lib/scene_api.ts`.

### Three narrations of one reel on one rented pod (2026-11-29)
- Wanted / got: three texts of `meditation_4d` spoken on one Drama 3 pod; after each voice the card sat at 0%
  while this machine heard its cue words, and `verify` reported a phrase two takes never said.
- Cause: `speak` asks VoiceStudio for the cues inside the job the pod waits on; the phrase is Whisper's own
  on a quiet tail.
- Missing: `drama3_pod.mjs` speaking every voice first and hearing the cues after the pod is deleted, and
  `verify` ignoring words that fall on silence.
- Where: `speak` and `verify` in `scripts/voice.mjs`, `scripts/drama3_pod.mjs`.

### A cue asked for inside drive() is never written (2026-11-29)
- Wanted / got: clip 6 of `meditation_4d` starts matter out of the core at a word; the cue is never
  written, so it starts at half the line.
- Cause: `linesOfReel` plays a clip with a `drive` that only passes time.
- Missing: `linesOfReel` sampling driven functions once (the film-voice skill puts the cue at the clip's
  top meanwhile).
- Where: `linesOfReel` in `scripts/voice.mjs`.

### A check of a clip and its reel wrote the clip over the reel (2026-11-29)
- Wanted / got: `space.mjs check films/blind/clips/03_light.js films/blind/blind.json` wrote the clip's JSON
  over the reel.
- Cause: a script and then a `.json` read as `check <film> [out.json]`.
- Missing: `check` refusing to write over a film or a reel.
- Where: `check` in `.claude/skills/space-scene/scripts/space.mjs`.

### A film made without looking: what told and what did not (2026-11-29)
- Wanted / got: `films/blind`, a reel written from tested setups and never looked at; no tool says whether
  a frame shows its subject.
- Missing: every second's mean brightness, the largest step between frames and what moved, from `preview`
  and `render` (`space.mjs`'s header gives the ffmpeg lines meanwhile), and words measured against the
  scene's marks (a ray, the rings), which `Crowded:` does not see.
- Where: `films/blind/`.

### The film mode in chrome-devtools never made its player (2026-11-29)
- Wanted / got: a looping film in the film mode of a dev server; a black stage at 0:00, no canvas, no error,
  on master's code too, the store `status: 'ready'`.
- Missing: why the stage stays empty in that browser (references/live_page.md drives the engine itself
  meanwhile).
- Where: `startPlayer` and `attachStage` in `src/lib/film_session.ts`, `film_player.tsx`.

### `space.mjs guide` in a fresh worktree (2026-11-28)
- Wanted / got: "has no index.html": the guide is read from the built page, and a worktree has no `dist/`
  until `pnpm build`.
- Missing: a guide that reads the source.
- Where: `.claude/skills/space-scene/scripts/space.mjs`.

### A shape's width cannot follow a value (2026-11-27)
- Wanted / got: a body that thins as it stretches; "width takes a number, got 'w'".
- Missing: `width` as a value (craft/shapes.md gives the stroke over a stroke meanwhile).
- Where: the falling body in `films/fourth_dimension_pop/clips/10_more.js`.

### Reading a contact sheet's tiles as one frame (2026-11-27)
- Wanted / got: a reviewer's blocker in the pop film's clips 6 to 8, kinks at x 0.22 and 0.78 that no single
  frame has.
- Cause: the tiles of a preview and of `review.mjs` sheets touch, so lines of neighbouring frames meet at
  the shared edge.
- Missing: a dark gutter between a sheet's tiles.
- Where: `review.mjs` and the preview sheet in `film_render.ts`.
