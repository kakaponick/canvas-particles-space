# Friction: making and checking films

Entries of the friction log (friction.md gives their shape and when one is due) on previews, the film mode, reels, voices and the live page, newest first.

### A paused turn held against a reference player drawn in the same page (2026-12-09)
- Wanted / got: the frame a paused turn draws, byte for byte against a player of the film turned so since
  its first frame, made in the same page after the live one; after nine timed turns and a drag the
  references laid a caption's plate up to 10 levels apart on 12 801 pixels, which read as the turn's
  defect for two runs, while the live player's frames were the same bytes in every run.
- Cause: the references' 2D canvas laid the plate's half-dark fill otherwise from one run to the next (the
  page had read pixels back many times before it); not followed further.
- Now: hold the live frames of two runs against each other first, then the references; a difference that
  stays inside a caption's box is the overlay's raster, not the scene's. And a check of a turn's tail picks
  a frame whose trails hold light: `three_d` at 20 s, the check docs/films.md named, holds none, so its
  tail is two frames.
- Where: a scratch `films/_lab_*.htm` driving `createLivePlayer` and `createFilmPlayer`; `drawCaptions` in
  `src/lib/film_captions.ts`.

### A check that draws nothing waited ten minutes for the turn (2026-12-08)
- Wanted / got: `space.mjs check` of a lab film before it was shown, and `space.mjs describe` for seven ranges; with twelve agents at work
  each stood behind a measurement that holds the turn alone (`step_pair.mjs same` for 330 s, then
  `bench.mjs passes`): ten minutes and more for a check that draws nothing, and a still of the build before
  a change stood in the same queue while the change waited to be built.
- Cause: `check` and `describe` open the page in Chrome as a preview does, and nothing is started beside a
  measurement (`getReady` in `scripts/turn.mjs`).
- Now: `node .claude/skills/space-scene/scripts/plan.mjs <film>` plans the film in Node with no browser and
  prints what a check prints but the frames; a range is read from `src/lib/simulation_specs.ts`. Copy
  `dist/` aside before building a change and draw the stills of the build before it with
  `SPACE_DIST=<the copy>`, so the queue does not hold the build. Still missing: `check` and `describe`
  answered from Node, without the turn.
- Where: `.claude/skills/space-scene/scripts/space.mjs` and `plan.mjs`, `scripts/turn.mjs`.

### The page's opening stood at 0 s in a new chrome-devtools context (2026-12-07)
- Wanted / got: the built page's opening replayed and caught at 2.5 s (`window.space.opening.replay()`, then a
  wait on `opening.time()`) in an isolated context of chrome-devtools; the wait ran out after ten seconds with
  `time()` at 0 while `requestAnimationFrame` ran 178 times a second, which read as a broken opening.
- Cause: a context of its own has no compiled shaders, the scene's programs compile there for ten seconds
  and more, and the page's loop starts only once they are done (`awaitPrograms`), so nothing steps the opening.
- Now: before driving a page just opened, wait until `window.space.readout().fps` is above 0, then replay.
- Where: `src/components/particle_canvas.tsx` (`awaitPrograms`), `src/lib/scene_api.ts`.

### A script's helper named as one of the script's words (2026-12-06)
- Wanted / got: a helper `const mark = ...` in a film's script; "Identifier 'mark' has already been
  declared", learnt from a check that had stood four minutes in the queue behind another agent's bench.
- Cause: the script's words are names of its scope (`mark`, `at`, `draw`, `fire`, `title`, `slow`,
  `show`, `hide`, `pick`, `random`, `speak`, `spring`, `input`, `now` and the rest of the guide's).
- Now: `plan.mjs <film>` reads a script in Node in four seconds and stands in no queue: run it after
  every edit, before the first call that takes the machine's turn.
- Where: `.claude/skills/space-scene/scripts/plan.mjs`, `SCRIPT_WORDS` in `src/lib/film_script.ts`.

### Judging bands and fine noise from a still (2026-12-05)
- Wanted / got: whether half an 8-bit step of dither takes the contours out of a dark gradient; the still
  said "a little" (0.66 to 0.60 of the gradient's pixels in runs of 12 px and more of one value), a frame
  of the rendered mp4 said "not at all" (0.74 with and without), and neither is the canvas's own pixels.
- Cause: a still is a JPEG at 0.9 and a render is H.264 at a quantizer of 20; both smooth away noise under
  about two 8-bit levels, so what they show of a dither or of a faint grain is the encoder's doing.
- Now: judge what the viewer gets in a frame of the render (`ffmpeg -ss <second> -i film.mp4 -frames:v 1
  frame.png`) and count the runs of equal values along rows of the gradient; a look that lives under two
  levels is not judged from a still. Still missing: a lossless still from `space.mjs still`.
- Where: `toDataURL('image/jpeg', 0.9)` in `src/lib/film_render.ts`; knobs.md, "The grade", Bands.

### A cloud sandbox with no package registry could not build or preview (2026-12-02)
- Wanted / got: a film change previewed in the engine; `pnpm install --offline --frozen-lockfile` found an
  empty store, and the online install got ENOTFOUND for registry.npmjs.org, so no `dist/`, no `space.mjs`
  preview, no `screen.mjs live`, no `pnpm build` or `pnpm lint`.
- Cause: a claude.ai cloud session clones through a git proxy but reaches no package registry.
- Now: a change to `films/` alone can still be checked: `node --check` on the clip, `node scripts/films.mjs
  check`, and the clip run under stubbed film globals with its shapes drawn at chosen seconds (the clip's own
  `side` exported for the sheet) to judge the geometry; the engine preview waits for a machine with the store.
- Where: any session without the pnpm store; first met on films/fourth_dimension_pop/clips/10_more.js.

### A film-mode fix checked along one way into the frame (2026-11-29)
- Wanted / got: the paused turn of `fourth_dimension` at 2:08 fixed and checked by opening the film at
  `?t=127`; the operator sent it back unchanged: they had moved a setting in the panel while it played, and
  that frame had no copy behind it to draw a turn from.
- Cause: the live player behaves differently by the way the frame on screen came (a seek, playing on, after
  a setting taken over, under a turn), and one check covered one of them.
- Now: check a change to the film mode's paused frame along every way into it: opened at `?t=`, played from
  the start, stepped with `.`, sought with the slider, after a setting moved while playing, after a turn while
  playing, and a setting and RESET moved while paused. W A S D turn by fixed degrees, so two ways to one
  frame (`.` steps from Home against two PageUps on the slider) compare byte for byte.
- Where: `createLivePlayer` in `src/lib/film_live.ts` (`played`, `makeTail`, `review`).

### Seeking the film mode from a script in chrome-devtools (2026-11-29)
- Wanted / got: to pause `fourth_dimension` at 2:08 for the operator's paused-turn defect, seeking by a
  synthetic pointer drag on the timeline; the drag threw on `setPointerCapture`, since a made-up `pointerId`
  is no pointer the browser has, and the film stayed where it was. A first settings test (the 3D switch)
  showed nothing for a second, since the switch eases in.
- Cause: the timeline captures the pointer before it moves (`scrubFilm`), which only a real pointer allows.
- Now: open the film at its second with `?film=<name>&t=<seconds>&agent` and pause by the play button
  (`aria-keyshortcuts="Space"`); a turn of the canvas works with synthetic pointer events, as the canvas
  catches a failed capture. Test a paused redraw with a setting that shows at once (Black Hole Size by
  PageUp on its slider), not one that eases. Still missing: a seek in `window.space` for the film mode.
- Where: `film_player.tsx`, the timeline's pointer handlers; `film_session.ts`.

### A live film's second round taken for a camera bug (2026-11-29)
- Wanted / got: to check the operator's word that a gathered shape behaves oddly with the camera; turned the
  camera on the live page (`?live=`) and saw the "Т" of "ТЫ" go, wrote a fix for the camera, and then A/B runs
  of master and the fix disagreed from one run to the next.
- Cause: the live page plays a film round and round in one scene, so from the second round a shape gathers
  out of the field the round before let go, and the shape had a defect there (its census, since fixed); the
  camera had nothing to do with it. Some runs were the first round, others the second or third (a page left
  open; a `space.pause` during the film, after which `space.play` jumps the film's clock ahead by the pause).
- Now: reload the page before each live check and count the rounds by `film.liveTime()` wrapping, and judge a
  second gather in a film whose script plays its timeline twice, through `space.mjs preview` at the display's
  rate (`fps` the display's), where every run draws the same frames. Still missing: the live
  page saying which round it plays.
- Where: `src/lib/film_live.ts`, `film.liveTime`, `space.pause` and `space.play` in `src/lib/scene_api.ts`.

### A seek that shows a frame a little other than the render's (2026-11-29)
- Wanted / got: the film mode's seeks with copies (`docs/films.md`, "Every film seeks") checked pixel for
  pixel against seeks from the film's start; the scene matched on every film, but three frames moved without
  any copy: `scale` at 74.8 s (15 790 pixels of the Sun's picture, by a few levels), `grs1915` at its last
  frame (4 pixels of the plot's label, on the first player made after the page loads) and
  `fourth_dimension_pop` at 343 s (152 pixels, up to 16 levels, between two players from its start).
- Cause: `scale` and `grs1915` are pictures of the overlay drawn on a 2D canvas: drawn again some
  milliseconds after they first show they come out other than on their first frames (Chrome's downscale with
  `imageSmoothingQuality` 'high' settling, it seems); a film player alone shows it (frame 4489 of `scale`'s
  first clip differs when frame 4309 or 4440 was shown, not when 4488 was). `fourth_dimension_pop` not found.
- Now: compare a seek's frames with `keep: false` on both sides before blaming the copies. Still missing: a
  picture drawn as it will stay from its first frame (warmed on the film's canvas when it is read), and the
  cause in `fourth_dimension_pop`.
- Where: `drawGraphics` in `film_graphics.ts`; clips of `films/scale` and `films/fourth_dimension_pop`.

### A line written one way and said another (2026-11-29)
- Wanted / got: subtitles that show "4D" while Drama 3 is given "четыре-дэ", which it says right; and two
  takes in which the voice said a word of its own ("ничего" for "ничему", "Называть" for "Назвать"), heard
  so twice, the second time in the word cut out alone, to be kept without another rent; `voiceFilm` takes one
  text per line for both the take's name and the words the subtitles show.
- Cause: `scripts/voice.mjs` names a take by the text the model is given and writes `input.words` from the
  line as the clips write it; nothing between them says how a word is said.
- Now: write the line as it is to be shown and said, and give the model the other form in the film's own
  `say` (`SPOKEN` in `meditation_4d/voice.mjs` at commit 205477c): the take's name follows what the model was given, so
  the takes are kept and `speak` with no server writes the words anew. Still missing: a spoken form in
  `voiceFilm` itself, beside `cues`.
- Where: `say` and `SPOKEN` in `meditation_4d/voice.mjs` at commit 205477c; `takeFile` and `wordsOfLines` in
  `scripts/voice.mjs`.

### How far two builds' pictures are apart (2026-11-29)
- Wanted / got: to see that a stroke's narrower quad drew the same light; the preview sheets of the two
  builds came out up to 18 of 255 apart in most lit pixels, where the builds' own pixels were 1 apart.
- Cause: a preview sheet is a JPEG (`toDataURL('image/jpeg')` in `film_render.ts`), and one level of
  difference in a block moves the whole block.
- Now: draw both sheets as PNG (in the page, before `film.preview`, make `HTMLCanvasElement.prototype.toDataURL`
  answer with `'image/png'`), then count the pixels that differ and by how much. Still missing: a lossless
  sheet from the film API, and a bench that says how far apart two pictures are, not only that they are.
- Where: the sheet's encoding in `film_render.ts`; `films` in `scripts/bench.mjs`.

### Reading the page after a live film (2026-11-29)
- Wanted / got: the page of a worktree's dev server at its own settings, to see a shape face the camera; got
  the shape seen obliquely and far too large, and took it for a defect of Face Camera. The page held the last
  lab film's settings (`shapeFace` 0, `shapeDepth` 0.6, `cameraYaw` 40), saved while the film played.
- Cause: a film played in the scene (`?live=`, `film_in_scene.ts`) writes its settings into the store, which
  `settings_persistence.ts` saves; the tab closed without `film.liveStop`, so they were never put back. The
  film mode keeps the page's settings aside (`holdSettingsPersistence`); a film in the scene does not.
- Now: on a page a live film has played on, apply the Default preset (`space.preset.apply`) before judging
  anything. Still missing: a film in the scene holding the persistence as the film mode does.
- Where: `src/lib/film_in_scene.ts`, `src/lib/settings_persistence.ts`.

### WebGL warnings on the dev server's page (2026-11-29)
- Wanted / got: a clean console on the worktree's dev page; got `GL_INVALID_VALUE: glGetProgramiv: Program
  object expected` 36 to 60 times, and spent a production build of both master and the branch (`vite
  preview`) to learn that neither shows it.
- Cause: not traced; it shows only in development, where React mounts the canvas's effect twice, which makes
  and drops a scene while its programs compile (`rendererProgramsDone` asks about programs).
- Now: judge GL warnings on a production build (`npx vite preview --port <p> --strictPort` in the checkout).
  Still missing: the dropped scene's programs kept out of the poll, so the dev console is clean.
- Where: `rendererProgramsDone` and `dropRendererPrograms` in `src/lib/particle_renderer.ts`.

### Speaking a film's lines from a worktree (2026-11-29)
- Wanted / got: a re-speak of `meditation_4d` in a worktree of its own, as CLAUDE.md asks of every change; the
  `film-voice` skill says "Work from the main checkout, not a worktree", and the takes landed in the
  worktree's own `films/voice/`, out of git, gone with the worktree unless copied back by hand.
- Cause: `scripts/voice.mjs` keeps takes in `films/voice/` beside itself (`takes`), so every checkout has its
  own; the sample had to be copied in before the rent too.
- Now: copy the sample into the worktree's `films/voice/` before speaking, and the new takes and their
  `.words.json` back to the main checkout's before dropping it. Still missing: `voice.mjs` keeping takes in
  the main checkout's `films/voice/` from any worktree (git's common dir), and the skill saying so.
- Where: `takes` in `scripts/voice.mjs`; `.claude/skills/film-voice/SKILL.md`, its third paragraph.

### Changing voice.mjs from a worktree (2026-11-29)
- Wanted / got: a changed `scripts/voice.mjs` tried on a voiced film in its worktree; the takes live in the
  main checkout's `films/voice/`, out of git, and the script reads the takes of the checkout it runs from.
- Now: copy the film's takes and their `.words.json` (`films/voice/<prefix>*`, a few dozen MB) into the
  worktree's `films/voice/`, run there, and revert what `speak` and `mix` rewrite in the film's folder before
  the commit. Still missing: a way to name the takes' folder (an environment variable).
- Where: `takes` in `scripts/voice.mjs`.

### A screenshot of a live film lands seconds after the wait (2026-11-29)
- Wanted / got: the settled shape at 5.4 s of a `?live=` lab film in chrome-devtools; twice got a picture
  smeared with radial strokes and took it for a defect of the shape. It was the morph that began at 6 s.
- Cause: the wait for the film's second (`film.liveTime()` in `evaluate_script`) and `take_screenshot` are two
  calls, and the second lands one to two seconds later while the film plays on.
- Now: judge a second of a film by `space.mjs preview` at that second; on the live page, stop the film with
  `film.liveStop({ keep: true })` and set the second's values before the screenshot. Still missing: a way to
  hold the live page's film at a second. The same two seconds struck again in a 3D lab film turning its camera:
  a shape seen as short dashes on the live page was a clean grain in every exact frame of the preview.
- Where: `film.liveTime` and `film.liveStop` of `window.space.film` in `src/lib/scene_api.ts`.

### Three narrations of one reel on one rented pod (2026-11-29)
- Wanted / got: three texts of `films/meditation_4d` spoken on one Drama 3 pod; the pod lived 4.7 min, and after
  each voice its card sat at 0% while this machine's recognizer heard that voice's cue words, three idle spells.
  `verify` then reported "Продолжение следует..." at the end of two takes that never said it.
- Cause: `speak` asks VoiceStudio for the cues inside the same job the pod waits on, voice after voice; the
  phrase is Whisper's own on a quiet tail (a breath at -31 to -38 dB, or silence), not the model's.
- Now: before re-speaking a line `verify` flags with a trailing phrase, read the take's words against its
  loudness (`silencedetect`, RMS every 0.1 s): words placed on a tail under -30 dB are the recognizer's. Still
  missing: `drama3_pod.mjs` speaking every voice first and hearing the cues after the pod is deleted, and
  `verify` ignoring words that fall on silence.
- Where: `speak` and `verify` in `scripts/voice.mjs`, `scripts/drama3_pod.mjs`.

### A cue asked for inside drive() is never written (2026-11-29)
- Wanted / got: clip 6 of `films/meditation_4d` starts matter out of the core at the word "создать"; the voice
  script never writes that cue, so the outflow starts at half the line whatever the voice.
- Cause: `linesOfReel` plays a clip with a `drive` that only passes time, so a `heard()` called inside a
  driven function is never run and its word never asked for.
- Now: work out a cue's second at the top of the script (`const T = start + heard(...)`) and use the constant
  inside the drive, as the reel's clips now do for every word (`spokenAt`). Still missing: `linesOfReel`
  sampling driven functions once.
- Where: `linesOfReel` in `scripts/voice.mjs`.

### A reel made with the browser forbidden (2026-11-29)
- Wanted / got: the operator forbade the browser mid-task ("использование браузера запрещено"); `plan.mjs`
  planned each clip, but `space.mjs describe` turned out to go through the film server's headless Chrome
  too (one call was made before that was known), `plan.mjs films/<reel>` answers `Unknown key "clips"`, and
  `voice.mjs mix` reads a reel's marks through `space.mjs check`, a browser again.
- Now: read ranges and units from `src/lib/simulation_specs.ts` (`grep -n "  <key>:"`), plan every clip on its
  own, and add a reel's clip lengths by hand (less each dissolve). Still missing: `describe` and a reel's plan
  in Node, and `mix` reading the marks through `plan.mjs`, so a voiced reel can be mixed with no browser.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (describe), `plan.mjs`, `reelMarks` in `scripts/voice.mjs`.

### A check of a clip and its reel wrote the clip over the reel (2026-11-29)
- Wanted / got: one call that checks a changed clip and the reel it belongs to, `space.mjs check
  films/blind/clips/03_light.js films/blind/blind.json`; got "Wrote ... blind.json": the reel replaced by the
  clip's own JSON, with no word that a film stood there. The same five files in one call had checked as five
  films a minute before.
- Cause: exactly two words, a script and then a `.json`, are read as `check <film> [out.json]`.
- Now: a script and a `.json` film go in two calls, or with a third film beside them. Still missing: `check`
  refusing to write over a file that reads as a film or a reel.
- Where: `check` in `.claude/skills/space-scene/scripts/space.mjs`.

### A film made without looking: what told and what did not (2026-11-29)
- Wanted / got: `films/blind`, a reel written from tested setups and never looked at. The plan's timeline
  caught the one mistake it could (labels written inside a shot ended with the shot, before the shot they
  were for); the render printed no `Crowded:` line. Whether a frame shows its subject no tool says.
- Now: after the render, ffmpeg's `signalstats` over the mp4 gives the mean brightness of every second (a
  stretch at 16 is black where a picture was meant) and the largest step between two frames (a flash), and a
  `blend=all_mode=difference` of two seconds says whether what should move moved. Still missing: the same
  numbers from `preview` and `render` themselves, and words measured against the scene's own marks (a ray, the
  rings), which `Crowded:` does not see.
- Where: `films/blind/`; the mean brightness is `-vf fps=1,signalstats,metadata=print:key=lavfi.signalstats.YAVG`.

### The film mode in chrome-devtools never made its player (2026-11-29)
- Wanted / got: a looping film played round and round in the film mode of the worktree's dev server; got a
  black stage with the transport at 0:00, a click on Play doing nothing, no canvas in the stage and no
  error, on master's code as well as the change's (`?film=waltz` the same).
- Cause: not found. The store said `status: 'ready'`, `waiting: false`; importing `film_session.ts` from
  `evaluate_script` and calling `openFilm` reached the store but no stage.
- Now: drive the engine itself: `evaluate_script` imports `/src/lib/film_live.ts`, makes the film with
  `loadFilm(name, text, [], null)` and plays it with `createLivePlayer(film, 1, report, problem, { loop })`,
  its canvas appended to the body, and reads `report`'s time and the rAF gaps. Still missing: why the mode's
  stage stays empty in that browser.
- Where: `startPlayer` and `attachStage` in `src/lib/film_session.ts`, `film_player.tsx`.

### Checking the film mode on the dev server (2026-11-28)
- Wanted / got: the film playing on after an edit of `film_mode.tsx`; got a black stage with the transport
  still counting, which read as a bug of the change.
- Cause: Vite's hot reload remounts the stage, `attachStage` gives the player a new host, and the canvas of
  the film that was playing is gone with the old one.
- Now: reload the page after any edit of the film mode's files before judging the picture; a brief for an
  agent that checks the player on the dev server says so.
- Where: `src/components/film_mode.tsx`, `film_player.tsx`, `attachStage` in `src/lib/film_session.ts`.

### `space.mjs guide` in a fresh worktree (2026-11-28)
- Wanted / got: the film format from `space.mjs guide` in a new worktree; it stopped with "has no index.html".
- Cause: the guide is read from the built page, and a worktree has no `dist/` until `pnpm build`.
- Now: run `guide` from the main checkout, whose `dist/` exists. Still missing: a guide that reads the source.
- Where: `.claude/skills/space-scene/scripts/space.mjs`.

### A clip that computes too long to have its lines read (2026-11-27)
- Wanted / got: the reel's lines read by `linesOfReel`; got "could not be read for its lines: Script execution
  timed out after 5000ms" for a clip whose script integrated the well's surface anew inside a bisection.
- Cause: `scripts/voice.mjs` runs each clip in a sandbox with 5 s to play; `space.mjs check` has no such
  limit, so the clip checked clean.
- Now: build a table once and look values up; time a clip's script with `linesOfReel` after adding sums to it.
- Where: `films/fourth_dimension_pop/clips/06_above.js` (`WALK`), `linesOfReel` in `scripts/voice.mjs`.

### A shape's width cannot follow a value (2026-11-27)
- Wanted / got: a body that thins as it stretches; "width takes a number, got 'w'".
- Now: a thick stroke whose `opacity` follows the value over a thin one. Still missing: `width` as a value.
- Where: the falling body in `films/fourth_dimension_pop/clips/10_more.js`.

### Reading a contact sheet's tiles as one frame (2026-11-27)
- Wanted / got: compare two stills stacked side by side; read the right tile's coordinates as the whole
  picture's and "saw" the camera jump. A reviewer reported a blocker in the pop film's clips 6 to 8: "<" and
  ">" kinks belonging to no spoke or ring at x 0.22 and 0.78 of the frame. No single frame has them.
- Cause: the tiles of a preview and of `review.mjs` sheets touch with no gap, so the spokes and long lines
  of one frame meet those of the frame above, below or beside it at the shared edge and read as one zigzag.
- Now: measure inside a tile, or render single stills (`space.mjs still`) when positions matter; a line that
  bends exactly on a tile's edge is two frames. Still missing: a dark gutter between the tiles of a preview
  sheet, which would end this misreading for reviewers too.
