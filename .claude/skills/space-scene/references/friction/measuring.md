# Friction: measuring

Entries of the friction log (friction.md gives their shape and when one is due) on timing a pass, the step, a compile or the main thread, newest first.

### A pass read as half dearer against a main checkout's `dist/` older than its commit (2026-12-30)
- Missing: `bench.mjs passes` naming the commit each `dist` was built from, and saying when it is not its checkout's.
- Where: `scripts/bench.mjs`; the habit: build the base in a worktree at the branch's own commit of master before the bench.

### A film with a glow or a globe drawn seven times slower than any other on a pod (2026-12-30)
- Missing: its frame leaving the 2D canvas once, not twice: the numbers of `film_watch.ts` worked out by the worker that already
  holds the frame (`frame_pack_worker.ts`). 20 frames a second at 1080p on an RTX A4000, where a film without them goes at 146.
- Where: `LINES_SHOW` in `mcp/space_mcp.mjs`, which sends such a film by `vulkan-canvas`; the habit: its parts side by
  side (`scripts/pod_film.mjs`).

### Two seconds after a film's last frame came home from a pod (2026-12-30)
- Missing: the film's `sha1` told by the pod among the files of the job's end, in place of a connection of its own that reads the
  whole file again.
- Where: `placeFilm` in `scripts/pod_client.mjs`.

### What a page waits for, cold and after the browser's restart, read by a script of the task's own (2026-12-27)
- Missing: `bench.mjs open [<film>] [--states fresh,again,second]`, a built page or a film of it opened in a fresh
  profile, in the browser started again on that profile and a second time in it: each program's link and end, the
  past's first and last draw, the first frame that moves. The habit: the script asks for `KHR_parallel_shader_compile`
  in its poll, never in its wrapper of `linkProgram`, or it makes the very thing it measures (docs/render.md, "What the
  driver has made outlives the browser"); it closes by `Browser.close`; `again` is read apart from `second`; the
  browser runs with `--disable-background-networking`, or a fresh profile fetches Chrome's field trials and its next start
  throws the shader cache away.
- Where: `scripts/bench.mjs`; the entry "A cold page's seconds" below asks for its first state alone.

### A film that stuttered in the film mode, timed by a player of the task's own (2026-12-27)
- Missing: `bench.mjs play <film> [--from <s>]`, the film mode of a built page and, by window of the film, its pace, the
  frames shown a second (the composite's draws), the gaps between ticks, the card's passes and the main thread's
  functions. `passes` and `advance` time a scene: its shapes, its captions' readback and its seek copies are in neither.
- Where: `scripts/bench.mjs`, `scripts/pass_timer.js` (it asks the clock of the first context that draws, the page's own,
  so a film's passes read nothing until each context has its own).

### A pass read at four times its cost in a turn of its own (2026-12-26)
- Missing: `takeTurn` with `alone` telling the card's clock and its other work (`nvidia-smi`: P3, 1125 of 2100 MHz) and
  refusing a run it makes worthless.
- Where: `scripts/turn.mjs`; the habit: a pass is timed beside its text of an earlier commit in one turn, each twice, so
  a slow card shows in both.

### The composite of a neutron star, a body no line of hlsl names (2026-12-25)
- Missing: `lab.mjs hlsl --scene '<json>'`, the composite's variant a scene asks for (`startVariant`'s defines)
  translated and compiled beside the default's; now a star's, a planet's or a disc's text is weighed on the card alone.
- Where: `scripts/lab.mjs`, `scripts/lab/hlsl.js`; the habit: a variant is timed by `bench.mjs passes` with its effect
  off and on, and the default's unmoved assembly shows only that the other scenes pay nothing.

### The whole text of master held to a page on a variant, and DIFFERS in four scenes of five (2026-12-23)
- Missing: `step_pair.mjs same` telling a whole text from the variant the page steps with (the gates the other
  text defines against `readout()`'s), and stopping before the run with the build it needs.
- Where: `scripts/step_pair.mjs` (the habit in its header: a page built with `VITE_STEP_WHOLE=1`).

### A pass at twice its time that its assembly does not explain (2026-12-23)
- Missing: `lab.mjs hlsl` naming the varyings a program declares `flat`, whose cost none of its counts show.
- Where: `scripts/lab.mjs`, `scripts/lab/hlsl_compile.mjs`; the habit, with the rule in `docs/checks.md`: a dearer
  pass is told apart by throwaway builds timed in one turn (`bench.mjs passes <before> <a> <b> <after>`), the new
  code unused in one and its varyings gone in the next.

### A cold page's seconds, and every scene's step variant against the whole text, read by scratch scripts (2026-12-16)
- Missing: `bench.mjs cold [<dist> ...] [--headed]`, a fresh profile's seconds from navigation to `fps > 0` and
  `compiling === 0` (`bench.mjs`, `measure.mjs` and `light.mjs` waited 180 s for a first frame, shorter
  than the whole step's cold compile, and now wait step_pair.mjs's half hour); and `step_pair.mjs variants`, the
  page built with `VITE_STEP_WHOLE=1`, each preset's variant text written by `step_hash.mjs --gates`, and `same
  --within 1e-5 --nudge` run over the presets grouped by variant, in one turn. A preset whose stars orbit, or
  whose field is off, makes no step `same` reads. And which program a cold page waits for: a CDP trace of the GPU process's
  categories (`gpu`, `gpu.angle`) gives each `D3DCompile` on the pool's threads, its start and seconds; the first
  frame comes when the longest ends.
- Where: `scripts/bench.mjs`, `scripts/step_pair.mjs` (`same --nudge`, the habit: a variant is read against the
  whole text with the page on the whole text, so every uniform the variant reads is the page's own).

### What of the step fxc's minutes go to, read by cutting its HLSL by hand (2026-12-16)
- Missing: `lab.mjs hlsl --lines`, a program's slots by the function they come from, in one compile: fxc's `/Zi /Fc`
  writes each instruction of its listing under the `#line` of the HLSL it came from, which added up by function found
  half the composite in one law (docs/composite_cost.md, "Its cold compile"). And `--cut <functions>`, the text with each
  named function's body emptied compiled beside the whole in one batch, where seconds and not slots are asked.
- Where: `scripts/lab.mjs` (hlsl), `scripts/lab/hlsl_compile.mjs`; docs/step_cost.md ("The step's cold compile",
  the habit: the compile goes as the cube of the slots, so a cut is weighed by its slots first).

### A browser frozen by a page torn down, and a past's slices, read by scratch probes (2026-12-15)
- Missing: `bench.mjs teardown [<dist> ...] --at <s> --mode reload|close|navigate`, the programs in flight and the
  longest frame of a watching tab (the GPU process waits for every compile in flight before it lets a context
  go); and `bench.mjs past --headed`, the frames of a visible tab through a past (a headless tab does not wait
  for the card to show a frame). `readout().compiling` reads 0 while the page draws nothing: wait for `fps`.
- Where: `scripts/bench.mjs`, docs/render.md ("The page never waits for a shader", the habit: a large program is
  never started on speculation), `paceReady` in `src/lib/field_feedback.ts`.

### fxc's seconds of two trees, one read from the cache of a quieter run (2026-12-14)
- Missing: `lab.mjs hlsl` compiling both trees' texts afresh at the same moment when it is to compare their seconds
  (a `--time` option), or printing a cached side's seconds as such; the machine's load moves a compile by half
  and more.
- Where: `scripts/lab/hlsl_compile.mjs` (CACHE); docs/checks.md, "What a shader compiles to is read without the
  card" (the habit: the two trees' HLSL kept with `--keep` and run through fxc together).

### The values a loop carries, found by cutting the text one call at a time (2026-12-13)
- Missing: `lab.mjs hlsl --loops` naming the HLSL expressions (by their line) whose values stand live into a loop,
  before and after; it tells how many components, never which.
- Where: `scripts/lab/hlsl_live.mjs`, docs/step_cost.md ("What the step works out of the frame's numbers alone is a
  step number", the habit).

### fxc's minutes in lab.mjs hlsl, which the page's cold start did not show (2026-12-13)
- Missing: `lab.mjs hlsl` saying beside fxc's seconds that they are the lab's /O3 alone, and timing the page's cold
  start of both trees where they move more than twice (fxc read the flow program 3.1 -> 305 s while the page's cold
  start held).
- Where: `scripts/lab/hlsl_compile.mjs`; docs/checks.md (the habit: a compile is judged by `measure.mjs`'s
  "page: drawing" of both builds, in turn).

### The sheet table's search judged by the mirror rows, its cost by shots in doubles (2026-12-12)
- Missing: the card's side of `node scripts/lab.mjs sheet`: a table of the scene's (`--set '<json>'`) traced on
  the card with each texel's shots and stages read back, so the warps' cost is the card's and not the twin's
  stages (the twin's model undercounts what a lane's long tail costs a warp).
- Where: `ECHO_MOVING_SHOTS` in `src/lib/blast_echo_moving.ts` (the habit: a change to the sheet table's search is
  benched against master with its bound unchanged first, read whole by `node scripts/lab.mjs sheet` before and
  after, and its cost sized by the slowest texels, lit and dark, before the cut is chosen),
  `scripts/lab/sheet.mjs`, docs/composite_cost.md.

### Two instanced attributes that doubled a line pass hlsl read as a seventh more (2026-12-12)
- Missing: `lab.mjs hlsl` counting a shader's inputs (`dcl_input`, their components) beside its temps, so an added
  attribute reads as a cost before any bench; every corner of an instanced quad reads every attribute its shader
  names.
- Where: `scripts/lab.mjs` (hlsl), `STRETCH_FLOATS` in `src/lib/orbiters.ts` (the habit: a per-instance number a line
  program adds is packed, as half floats where their grain holds, and benched before it lands), docs/lines_cost.md.

### A slice of the main thread's work that held the page 100 ms (2026-12-12)
- Missing: a law that times each carry's unit of work (`swirlSpent` against the clock) within a few times of the
  others (a whirled piece took 1 044 to 1 386 ns a unit where a spin's piece takes 87).
- Where: `WHIRLED_PIECE_WORK` in `src/lib/newborn_swirl.ts` (the habit: time a new carry's unit beside the old ones, as its
  comment does), docs/past_cost.md.

### The slots a round of the moving march runs, read off fxc's assembly by hand (2026-12-12)
- Missing: `lab.mjs hlsl --rounds <words>` printing, for the loops of the programs named, the slots, lanes (a
  write mask's width, a `dp3` three), special-function operations (`rcp`, `rsq`, `sqrt`, `div`, `exp`, `log`,
  `sincos`), divisions and texture reads each branch of a round runs, a loop of a count fxc keeps counted that many
  times; `lab.mjs hlsl` counts slots as written.
- Where: `scripts/lab.mjs` (`hlsl`), docs/composite_cost.md ("Slots cut from the pull buy a third of their share"
  and "The moving march is its lanes", the habit: a cut read off the assembly first, in lanes, and judged by its
  bench; what bounds a pass told by a probe that adds lanes a round and one that adds temporaries, each benched
  once beside master).

### The second before a merger, timed in two trees that merge at other frames (2026-12-12)
- Missing: `bench.mjs advance --before-merger <s>`, each tree's window the seconds before its own merger
  (`measure().pair.since` read in a first pass).
- Where: `scripts/bench.mjs` (its header's "Name a window where what is measured runs in every tree"),
  docs/advance_cost.md.

### The defaults' step slowed by a pair's code they never run (2026-12-11)
- Missing: `node scripts/step_hash.mjs --temps`, the step's temporaries and slots for this checkout's text and
  another's, so a change's register pressure is read before a bench.
- Where: docs/step_cost.md ("What sets it"), docs/render.md ("The step is its parts").

### A cold page's wait for a part it is set to (2026-12-11)
- Missing: `bench.mjs cold [<dist> ...] --set '<json>' --at <s>`: a fresh profile a run, the seconds from the
  set to the first frame drawn with the part (`readout().compiling` 0), the longest task and the frames a
  second meanwhile, and the slow GL calls by program.
- Where: `scripts/bench.mjs`, `docs/render.md` ("The page never waits for a shader", the habit: name the GL
  call a long task sits in before blaming the driver).

### A composite variant's cold compile, cut by a reshape of its text (2026-12-11)
- Missing: each variant's cold compile timed in turn in one Chrome, several rounds, beside the slots `lab.mjs hlsl`
  counts (`lab.mjs shaders --against <commit>` of the entry "The composite's cold compile before and after").
- Where: `scripts/lab.mjs`, `docs/composite_cost.md` ("The traced disc's variant", the habit: slots point at a
  part, seconds decide, five rounds).

### A scene timed with Ray Image that drew no image (2026-12-11)
- Missing: `passes` printing beside each scene the step's numbers its knobs were to move (`rayImage`, `frontAway`)
  as the frame handed them, so a scene whose knob acts on nothing is told before its runs are spent. The same
  scene at 200 000 under `passes` read as the scene without it, for master too, unexplained.
- Where: `scripts/bench.mjs` (the habit, in its header).

### Thirteen page timings, each waiting its own turn (2026-12-11)
- Missing: `measure.mjs` taking several `--set` scenes and builds in one turn, a page loaded for each in turn, as
  `bench.mjs passes` takes several builds.
- Where: `scripts/measure.mjs` (the habit, in its header: the scenes of a ledger's rows in as few runs as tell
  them apart, the slowest last).

### A slice of the past that held the card, read off the fewest frames a second (2026-12-11)
- Missing: `--born` naming the longest gap between two frames and the steps of the past left when it fell, so a
  slice the card was held by is found without a scratch build.
- Where: `scripts/measure.mjs` (the habit, in its header), `carryPast` and `passShare` in
  `src/lib/field_feedback.ts`.

### The lab's lines before a change, queued while the step's text waited (2026-12-11)
- Missing: `lab.mjs step --at <commit>`, the step's source of another commit bundled beside this checkout's, so
  the lines before and after come from one run in the queue.
- Where: `scripts/lab.mjs`, `scripts/step_pair.mjs` (the habit, in its header).

### A step's deep bodies timed at the page's free frame rate (2026-12-11)
- Missing: `passes` printing its frames' length in 60 Hz frames beside a pass's time, and a count of the rounds the
  step's loop ran on the card (the record holds only what ran out, `rushed`).
- Where: `scripts/bench.mjs` (the habit, in its header: `--rate 60` for work that goes as the frame's length); `took`
  of `run` in `scripts/laws/step_model.mjs` (the rounds a record took, read by groups of 32).

### A table's base64 decoded in 14 ms (2026-12-11)
- Missing: one decoder of a base64 table in `src/lib/`, by the loop, for `decodeMagnetosphere`
  (`magnetosphere.ts`, 137 KB) and `decode` and `placesOf` of `merger_fits.ts` (218 KB of phases) too:
  `Uint8Array.from(atob(text), c => c.charCodeAt(0))` calls a function a byte, 14 ms for 188 KB where a loop
  takes 0.7.
- Where: `src/lib/remnant_fit.ts` (`decodeRemnant`, the habit), `docs/advance_cost.md` ("The main thread's part").

### A pass that drew nothing timed as a cheap one (2026-12-10)
- Missing: `bench.mjs passes` counting what a draw wrote (an occlusion query beside its timer), so a draw
  that wrote nothing says so (ANGLE draws no point whose shader leaves `gl_PointSize` unwritten).
- Where: `scripts/pass_timer.js`; `docs/render.md` ("The field is the graphics card's", the habit: a still
  beside each timed variant).

### A main-thread solve timed while other agents filled the machine (2026-12-10)
- Missing: a `bench.mjs` command timing a module's solve or trace run once on input change (`solveSheet`,
  `tracePhotons`, `traceLightPath`) inside a turn, medians, the build before beside it.
- Where: `scripts/bench.mjs`, `docs/advance_cost.md` ("The main thread's part", the habit: before and after
  interleaved in one process, medians of five, the ratio given beside the times).

### A step's tens of microseconds timed by the page's clock (2026-12-10)
- Missing: `step_pair.mjs same` timing its two texts by the card's clock (a timer query) where the card answers
  one; it times a step waited for, 14 to 36 ms at 200 000.
- Where: `scripts/step_pair.mjs`, `docs/step_cost.md` ("The field's step", the habit: on RTX a control
  build timed by `bench.mjs passes`).

### A long task during a past at 200 000 particles (2026-12-10)
- Missing: `--born` naming the part of the frame its longest task sat in (the page timing settleSlice's
  placing, its send and its carry into `readout()`), and the share of runs that had one.
- Where: `scripts/measure.mjs` (its header says how the parts are timed meanwhile), `settleSlice` in
  `src/components/particle_canvas.tsx`.

### A step timed against master's took the build made while it waited (2026-12-09)
- Missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`.

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Missing: `same` waiting for the page's past (`readout().past`, as `measure.mjs` does); it times from three
  seconds after the settings, while the page still grows the field.
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### The composite's cold compile before and after a change (2026-12-09)
- Missing: `lab.mjs shaders --against <commit>`, both texts compiled in turn, several rounds in one turn.
- Where: `scripts/lab.mjs shaders` (its header says how two are read meanwhile).

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Missing: `same` handing the other text its numbers by their names (`#define s_<name>`); it hands the page's own
  uniforms.
- Where: `scripts/step_pair.mjs` (`same`; its header gives the controls made by hand meanwhile).

### The page bench built no commit (2026-12-06)
- Missing: the build's own words when `--against` fails (`checkout` and `build` throw their output away).
- Where: `checkout` and `build` in `scripts/bench.mjs`.
