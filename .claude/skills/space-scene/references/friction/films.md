# Friction: making and checking films

Entries of the friction log (friction.md gives their shape and when one is due) on previews, the film mode, reels, voices and the live page, newest first.

### A blink at a cut: the first frame without what the clip draws (2026-12-26)
- Missing: a note of the plan for a graphic that stands from a clip's second 0 with a `fade`, 0.01 too, where the clip arrives by a
  cut: it is not in the first frame (`fade: 0` is). No sheet shows it; the light of each frame over the joins does.
- Where: `src/lib/plan_notes.ts`; clips 3 and 9 of `films/it_wakes/`.

### Two subtitles over each other in a dissolve (2026-12-26)
- Missing: a `Crowded:` line for a line that starts while the clip before is still dissolving, its last subtitle under
  the new one (the clip's first `say` waits for the transition's seconds meanwhile).
- Where: `planReel` in `src/lib/reel.ts`; found at clip 7 of `films/it_wakes/`.

### Captions under Instagram's header, told only by the finished render of the reel (2026-12-26)
- Missing: `review.mjs sheets` drawing a reel's clips with the reel's `platforms` and `subtitles`, and a preview of a clip
  that takes them and its `input` from the reel it names.
- Where: `review.mjs`, `space.mjs preview`, `handDown` in `src/lib/reel.ts`; references/reels.md (the habit).

### The first drawing of every command compiled for a minute, its shaders kept from the last (2026-12-25)
- Missing: the reason a browser given the kept `GPUCache` compiles the page's programs again, found on a machine
  no other agent draws on: one tracer drawn over and over leaves a folder half a megabyte larger each time and still
  compiles. The browser is not killed too early (it leaves by itself in 0.15 s), and room for 256 MB
  (`--gpu-disk-cache-size-kb`, `--gpu-program-cache-size-kb`) did not help. Two checkouts also replace each other's
  folder.
- Where: `layShaders` and `keepShaders` in `mcp/space_mcp.mjs`; docs/films.md, "The shaders a browser compiled".
  Meanwhile the films and seconds to look at share one call (the header of `space.mjs`), and a test keeps the
  machine's TEMP, where the turn lives (the header of `scripts/turn.mjs`).

### A sheet lost after its wait: the page was not up in 30 seconds on a loaded machine (2026-12-25)
- Missing: a second load of the page before the turn is given back, and the page's own errors in the message: it says
  to rebuild, though the same build came up in 2.5 s with none a minute later, and the place in the queue is gone.
- Where: `PAGE_READY_MS` and the wait after `Page.navigate` in `mcp/space_mcp.mjs`; meanwhile the build is loaded once by
  hand (`scripts/chrome.mjs`) before it is rebuilt, and the sheet asked for again.

### Seven stills lost to a pipe after half an hour's wait (2026-12-23)
- Missing: `space.mjs` and the film server going on when nobody reads what they print: a `| head -3` closed the pipe
  on the "waiting for" lines, and each run died as its turn came, with no picture and no word.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (the habit, in its header), `scripts/turn.mjs`.

### Where an orbiting star stands, read off stills (2026-12-13)
- Missing: `measure()`'s stars giving each star's place and its angle round the hole from the camera's line,
  and a film's check printing them at the seconds it is asked for.
- Where: `measureStars` in `src/lib/scene_measure.ts`; the habit in knobs/orbiting-stars.md.

### Several previews on one line, each behind the machine's turn (2026-12-13)
- Missing: one turn for every job of a line, or a still sheet of chosen seconds at the film's own size.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: one preview of every
  second to read, and a single job for a frame wanted at full size).

### A film whose subject is a stroke's length, reviewed on shrunk sheets (2026-12-13)
- Missing: a sheet that holds a crop of a frame at its own size beside the tiles (the place a film's subject
  is), or `review.mjs --crop`; a sheet's tiles are 3.75 times smaller than the frame.
- Where: `review.mjs`, the film-review agent; meanwhile a still at the film's size (`space.mjs preview` with
  one second) is read beside the sheet.

### A still of a change that drew nothing, its GL error unsaid (2026-12-13)
- Missing: the draw a refused call belongs to: `Picture:` tells WebGL's error and the frames it lies between.
- Where: `glErrors` in `src/lib/film_watch.ts`; docs/render.md (the habit, in "Frame pipeline": a buffer a feedback
  writes is named by no attribute).

### Judging bands and fine noise from a still (2026-12-05)
- Missing: a lossless still from `space.mjs still`; a still is a JPEG at 0.9 and a render H.264, both
  smoothing noise under about two levels.
- Where: `toDataURL('image/jpeg', 0.9)` in `src/lib/film_render.ts`; knobs/grade.md, Bands.

### Seeking the film mode from a script in chrome-devtools (2026-11-29)
- Missing: a seek in `window.space` for the film mode; a synthetic drag on the timeline throws on
  `setPointerCapture` (references/live_page.md opens a film at its second meanwhile).
- Where: the timeline's pointer handlers in `film_player.tsx`; `film_session.ts`.

### A live film's second round taken for a camera bug (2026-11-29)
- Missing: the live page saying which round it plays (references/live_page.md, "Its rounds").
- Where: `src/lib/film_live.ts`, `film.liveTime`.

### A seek that shows a frame a little other than the render's (2026-11-29)
- Missing: a picture drawn as it will stay from its first frame (a picture drawn on a 2D canvas some
  milliseconds after it first shows comes out otherwise, in `scale` and `grs1915`), and the cause of
  `fourth_dimension_pop`'s 152 pixels at 343 s.
- Where: `drawGraphics` in `film_graphics.ts`; docs/film_rules/player.md, "Every film seeks".

### How far two builds' pictures are apart (2026-11-29)
- Missing: a lossless sheet from the film API, and a bench that says how far apart two pictures are
  (`space.mjs`'s header draws sheets as PNG meanwhile).
- Where: the sheet's encoding in `film_render.ts`; `films` in `scripts/bench.mjs`.

### WebGL warnings on the dev server's page (2026-11-29)
- Missing: the dropped scene's programs kept out of the poll (`glGetProgramiv: Program object expected` 36 to 60
  times on the dev page alone; React mounts the canvas's effect twice there).
- Where: `rendererProgramsDone` and `dropRendererPrograms` in `src/lib/particle_renderer.ts`.

### Speaking a film's lines, or changing voice.mjs, from a worktree (2026-11-29)
- Missing: takes kept in the main checkout's `films/voice/` from any worktree (git's common dir), or a way to
  name the folder (the film-voice skill says what is copied meanwhile).
- Where: `takes` in `scripts/voice.mjs`; `.claude/skills/film-voice/SKILL.md`.

### A screenshot of a live film lands seconds after the wait (2026-11-29)
- Missing: the live page's film held at a second (references/live_page.md, "Its seconds").
- Where: `film.liveTime` and `film.liveStop` in `src/lib/scene_api.ts`.

### Three narrations of one reel on one rented pod (2026-11-29)
- Missing: `drama3_pod.mjs` speaking every voice first and hearing the cues after the pod is deleted (`speak`
  asks VoiceStudio for the cues inside the job the pod waits on), and `verify` ignoring words that fall on
  silence.
- Where: `speak` and `verify` in `scripts/voice.mjs`, `scripts/drama3_pod.mjs`.

### A cue asked for inside drive() is never written (2026-11-29)
- Missing: `linesOfReel` sampling driven functions once (the film-voice skill puts the cue at the clip's
  top meanwhile).
- Where: `linesOfReel` in `scripts/voice.mjs`.

### A check of a clip and its reel wrote the clip over the reel (2026-11-29)
- Missing: `check` refusing to write over a film or a reel (`check <film> [out.json]` takes a second `.json` as
  its output).
- Where: `check` in `.claude/skills/space-scene/scripts/space.mjs`.

### A film made without looking: what told and what did not (2026-11-29)
- Missing: words measured against the scene's marks (a ray, the rings), which `Crowded:` does not see.
- Where: `films/blind/`.

### The film mode in chrome-devtools never made its player (2026-11-29)
- Missing: why the stage stays black, with no canvas and no error, in that browser (references/live_page.md
  drives the engine itself meanwhile).
- Where: `startPlayer` and `attachStage` in `src/lib/film_session.ts`, `film_player.tsx`.

### A shape's width cannot follow a value (2026-11-27)
- Missing: `width` as a value (craft/shapes.md gives the stroke over a stroke meanwhile).
- Where: the falling body in `films/fourth_dimension_pop/clips/10_more.js`.

### Reading a contact sheet's tiles as one frame (2026-11-27)
- Missing: a dark gutter between a sheet's tiles; touching tiles join lines of neighbouring frames at the edge.
- Where: `review.mjs` and the preview sheet in `film_render.ts`.

### A 4K film's best quality joined by hand on the pod (2026-12-26)
- Missing: `pod_film.mjs` keeping the parts of `--quality max` on their pod, joining them there and bringing one file encoded for a
  viewer. By hand the card's encoder dropped the film's second frame, told only by counting the packets (`-fps_mode cfr -r 60` kept it).
- Where: `scripts/pod_film.mjs` (the habit, in its header at `--quality max`).
