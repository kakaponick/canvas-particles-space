# Friction: measuring

Entries of the friction log (friction.md gives their shape and when one is due) on timing a pass, the step, a compile or the main thread, newest first.

### A browser frozen by a page torn down, and a past's slices, read by scratch probes (2026-12-15)
- Wanted / got: why a hard reload of the scene froze every tab of the browser 12 to 17 s, and why a visible tab
  drew a frame a second through a past; no command tears a page down or watches another tab, so a scratch probe
  loaded the page cold, logged each program it linked and when the driver had it (a wrapper of `linkProgram`
  and `COMPLETION_STATUS_KHR` asked every 250 ms), reloaded, closed or left it while a second tab counted its
  frames, and traced the GPU process (`Tracing.start` on the browser's socket); another drove a Chrome window on
  a kept profile; each run waited out a cold compile of 3 to 6 minutes, and a second navigation 3 s into the
  first held the browser 161 s by itself. `readout().compiling` read 0 while the page drew nothing, so the probes waited for `fps` instead.
- Cause: the GPU process waits for every compile in flight before it lets a context go; a headless tab does not
  wait for the card to show a frame, so the past's fences told nothing there.
- Missing: `bench.mjs teardown [<dist> ...] --at <s> --mode reload|close|navigate`, the programs in flight and the
  longest frame of a watching tab; and `bench.mjs past --headed`, the frames of a visible tab through a past.
- Where: `scripts/bench.mjs`, docs/render.md ("The page never waits for a shader", the habit: a large program is
  never started on speculation), `paceReady` in `src/lib/field_feedback.ts`.

### fxc's seconds of two trees, one read from the cache of a quieter run (2026-12-14)
- Wanted / got: the frame's step with both images' retarded solve in one call against `3ad578e9`; `lab.mjs hlsl` read
  fxc 581.5 -> 881.7 s, the before side read from its cache of a run that compiled it alone, the after side compiled
  beside two compiles of the past's program. The two texts run through fxc at the same moment read 1 065 and 468 s.
- Cause: the cache keeps each text's seconds with its counts, and the machine's load moves a compile by half and more.
- Missing: `lab.mjs hlsl` compiling both trees' texts afresh at the same moment when it is to compare their seconds
  (a `--time` option), or printing a cached side's seconds as such.
- Where: `scripts/lab/hlsl_compile.mjs` (CACHE); docs/checks.md, "What a shader compiles to is read without the
  card" (the habit: the two trees' HLSL kept with `--keep` and run through fxc together).

### The values a loop carries, found by cutting the text one call at a time (2026-12-13)
- Wanted / got: E63, the step's temporaries at the defaults back to 163 after E61's 166; `lab.mjs hlsl --loops` told
  how many components the loop of the pieces carried (223 before E61, 235 after E63's first form), never which, so
  each guess was a copy of src/ with one call cut and a run of fxc, fifteen of them, a minute to three each.
- Cause: fxc keeps values of uniforms alone, and values worked out on both sides of a loop, in registers through it.
- Missing: `lab.mjs hlsl --loops` naming the HLSL expressions (by their line) whose values stand live into a loop,
  before and after.
- Where: `scripts/lab/hlsl_live.mjs`, docs/step_cost.md ("What the step works out of the frame's numbers alone is a
  step number", the habit).

### fxc's minutes in lab.mjs hlsl, which the page's cold start did not show (2026-12-13)
- Wanted / got: F39, the flow program's assembly against master's; `lab.mjs hlsl` read fxc 3.1 -> 305 s for it, and
  two stubs of its new parts (the spares' search, the cut pass's arrays) left 276 s, two runs of five minutes; the
  page's cold start by `measure.mjs` held, 52.9 and 52.8 s on master against 49.5 and 46.7.
- Cause: not found; the lab compiles at /O3 one program at a time, Chrome's ANGLE as it compiles.
- Missing: `lab.mjs hlsl` saying beside fxc's seconds that they are the lab's /O3 alone, and timing the page's cold
  start of both trees where they move more than twice.
- Where: `scripts/lab/hlsl_compile.mjs`; docs/checks.md (the habit: a compile is judged by `measure.mjs`'s
  "page: drawing" of both builds, in turn).

### The sheet table's search judged by the mirror rows, its cost by shots in doubles (2026-12-12)
- Wanted / got: F31, why the search by planes read the sheet table 2.2 to 2.8 times master's; a scratch survey ran
  movingLeg over whole tables in worker threads and modelled a warp of 8 by 4 texels as the sum over shot rounds of
  its slowest lane's march stages: it read 1.28 for the place's side alone where the card read 2.18, so registers
  (a probe with 28 components more live through master's march: 1.13 and 0.97), the shots on the card (a mirror row
  counting them: master's 1 700 over 512 texels, the change's 1 916, each the twin's own) and the far side were
  chased in turn. Master's own search with its bound 32 -> 96 read 2.27 and 2.03: the few texels by a hole that
  never land (36 of 32 768 on the bench's table) run to the bound, and their warps set the pass.
  Before that, the mirror rows' 35 places and 174 grains held while 0 to 5.7% of a table's texels, by a hole's
  direction, stood dark or lit by a later light: the rows sample a few places a pair, and the hard texels stand within
  a few tenths of a radian of a hole's direction as the light meets it. And every fourth texel each way showed 8 of
  the 22 tables' texels dark where the sky lit them, every texel 56 (13.12.2026, the 943 texels that run to the bound
  dark read against the sky in 2.5 minutes on 14 threads).
  F38 (13.12.2026) was then written as a test that stops those dark texels; the same survey, read by the slowest
  texel's stages, lit or dark, showed the bench's tables set as much by lit texels a hole leaves as their light gets
  there (a perfect test: 0.95 and 0.70 of now), and the sky without the march's half turn lit 119 of the 943 where
  it lit 62 (rings of 16): the package was rewritten before anything changed.
- Cause: the model undercounts what a lane's long tail costs a warp on the card; at a bound of 32 it read 1.38 and
  1.16 where the card read 1.38 and 1.17. A package of a cost was entered from what runs to the bound, never from
  which texels are slowest.
- Missing: the card's side of `node scripts/lab.mjs sheet`: a table of the scene's (`--set '<json>'`) traced on
  the card with each texel's shots and stages read back, so the warps' cost is the card's and not the twin's
  stages. The Node side, every texel of the survey's 22 tables searched by the twin with its shots and stages,
  is `lab.mjs sheet` since F42's first part, judged by the blast's light front over the sheet since its second
  (13.12.2026).
- Where: `ECHO_MOVING_SHOTS` in `src/lib/blast_echo_moving.ts` (the habit: a change to the sheet table's search is
  benched against master with its bound unchanged first, read whole by `node scripts/lab.mjs sheet` before and
  after, and a cost of it is sized by the slowest texels, lit and dark, before a package names which),
  `scripts/lab/sheet.mjs`, docs/composite_cost.md.

### Two instanced attributes that doubled a line pass hlsl read as a seventh more (2026-12-12)
- Wanted / got: F20, each end of a star's stretch carrying its light, two vec4 of floats more a stretch; `lab.mjs hlsl`
  read the orbit program's vertex shader +14% math and +4 temps, and the bench read the orbits' pass 9.5 -> 18 ns a
  stretch, and as dear with the shift off. A build with the same stride whose shader read neither took 9.3: the cost
  was the corners reading them. One attribute of four half-float pairs took it to 13.6.
- Cause: every corner of an instanced quad reads every attribute its shader names; fxc's counts hold no input.
- Missing: `lab.mjs hlsl` counting a shader's inputs (`dcl_input`, their components) beside its temps, so an added
  attribute reads as a cost before any bench.
- Where: `scripts/lab.mjs` (hlsl), `STRETCH_FLOATS` in `src/lib/orbiters.ts` (the habit: a per-instance number a line
  program adds is packed, as half floats where their grain holds, and benched before it lands), docs/frame_cost.md.

### A slice of the main thread's work that held the page 100 ms (2026-12-12)
- Wanted / got: E51, the far end's births laid round a spinning pair a slice a frame (`layStream`); `measure.mjs --born`
  read a task of 100 and 102 ms at Relativity 1, where the pair's metric whirls, and none at 0.
- Cause: a slice is counted in the law's evaluations, a piece at `SPACE_PIECE_WORK`, and a whirled piece, which reads the
  pair's field six times, took 1 044 to 1 386 ns a unit where a spin's piece takes 87; nothing holds a unit to its time.
- Missing: a law that times each carry's unit of work (`swirlSpent` against the clock) within a few times of the others.
- Where: `WHIRLED_PIECE_WORK` in `src/lib/newborn_swirl.ts` (the habit: time a new carry's unit beside the old ones, as its
  comment does), docs/past_cost.md.

### The slots a round of the moving march runs, read off fxc's assembly by hand (2026-12-12)
- Wanted / got: F30's light-only pull, what a round of the march runs where a hole spins and where none does;
  `lab.mjs hlsl` counts a shader's slots as written, so a two-hole loop written out read +277 slots where a round
  runs 280 fewer, and a scratch script walked `--keep`'s assembly by its `loop` and `if` blocks to count each
  branch's slots, a loop's body counted twice. F30's third look did it again for lanes: slots at the card's rate
  had put the composite near 8 ms where it read 22, and the time hunted for elsewhere (temporaries, rays near the
  holes) was a scalar card running each slot's components, 2 250 lanes a round for 1 280 slots, 15 ms at its peak.
- Missing: `lab.mjs hlsl --rounds <words>` printing, for the loops of the programs named, the slots, lanes (a
  write mask's width, a `dp3` three), special-function operations (`rcp`, `rsq`, `sqrt`, `div`, `exp`, `log`,
  `sincos`), divisions and texture reads each branch of a round runs, a loop of a count fxc keeps counted that many
  times. The components live into each loop and at the most inside it, before and after, `--loops` prints since
  F37 (12.12.2026).
- Where: `scripts/lab.mjs` (`hlsl`), docs/composite_cost.md ("Slots cut from the pull buy a third of their share"
  and "The moving march is its lanes", the habit: a cut read off the assembly first, in lanes, and judged by its
  bench; what bounds a pass told by a probe that adds lanes a round and one that adds temporaries, each benched
  once beside master).

### The second before a merger, timed in two trees that merge at other frames (2026-12-12)
- Wanted / got: E42's cost to `advance` near a merger, master against the commit before it; `bench.mjs advance`
  times one window of frames in every tree, and E42 moved the merger (Peters' alone against the top and the
  horizons' gap: the closest pair at Inspiral 300 from Distance 9 at some frame 120 before, 137 after), so each
  scene's Distance and window were worked out by hand from both laws for the window to stand before both mergers.
- Missing: `bench.mjs advance --before-merger <s>`, each tree's window the seconds before its own merger
  (`measure().pair.since` read in a first pass).
- Where: `scripts/bench.mjs` (its header's "Name a window where what is measured runs in every tree"),
  docs/advance_cost.md.

### The defaults' step slowed by a pair's code they never run (2026-12-11)
- Wanted / got: why E36 took the defaults' step from 129 to 141-152 us at 24 000 (and 477-510 to 624-648 at
  200 000) while no default scene runs a pair. ANGLE's HLSL of both texts (`WEBGL_debug_shaders`, Chrome with
  `--enable-privileged-webgl-extensions`), its link's placeholders filled, through `fxc /T vs_5_0 /O3`: the
  change's step 186 temporaries (`dcl_temps`) against master's 165, from `pairBoosted` and `pairWhirled`
  keeping twelve vectors a hole from their first loop for their second. Worked out again in the second loop,
  158, and the defaults at master's microseconds. Two scratch scripts and a turn of Chrome each round.
- Missing: `node scripts/step_hash.mjs --temps`, the step's temporaries and slots for this checkout's text and
  another's, so a change's register pressure is read before a bench.
- Where: docs/step_cost.md ("What sets it"), docs/render.md ("The step is its parts").

### A cold page's wait for a part it is set to (2026-12-11)
- Wanted / got: how long a cold page waits for the traced disc set 10 s after its first frame, and whether its
  main thread is held meanwhile; no command loads a page in a fresh profile, sets a scene at a moment and
  times when a variant's program is first drawn, so a scratch probe wrapped WebGL's calls, and its first runs
  blamed the driver for a wait the page's own `advance()` made (`build(true)` there turned every frame whole).
- Missing: `bench.mjs cold [<dist> ...] --set '<json>' --at <s>`: a fresh profile a run, the seconds from the
  set to the first frame drawn with the part (`readout().compiling` 0), the longest task and the frames a
  second meanwhile, and the slow GL calls by program.
- Where: `scripts/bench.mjs`, `docs/render.md` ("The page never waits for a shader", the habit: name the GL
  call a long task sits in before blaming the driver).

### A composite variant's cold compile, cut by a reshape of its text (2026-12-11)
- Wanted / got: what the traced disc's variant spends its compile on; `lab.mjs shaders` read the variant 23 s
  with every program of `prepare` at once and swung with the queue, so a reshape was read through a scratch
  harness (ANGLE's HLSL of each text from `WEBGL_debug_shaders`, then FXC's slots and seconds offline), and its
  seconds moved a second from run to run under other agents' load.
- Cause: `step_pair.mjs compile` takes only the step's text; a composite's variant has no command of its own
  that times it.
- Missing: each variant's cold compile timed in turn in one Chrome, several rounds, beside the slots `lab.mjs hlsl`
  counts (`lab.mjs shaders --against <commit>` of the entry "The composite's cold compile before and after").
- Where: `scripts/lab.mjs`, `docs/composite_cost.md` ("The traced disc's variant", the habit: slots point at a
  part, seconds decide, five rounds).

### A scene timed with Ray Image that drew no image (2026-12-11)
- Wanted / got: F21's step timed with Ray Image on, `bench.mjs passes --set '{"threeDImage":1}'` at the defaults
  and at 200 000; both read as the scenes without it, run after run, and only a third bench after a 48-minute
  wait for the turn showed it: Ray Image draws only in 3D (`{"threeD":true,"threeDImage":1,"lensingEnabled":true}`
  drew at 24 000 under `step_pair.mjs same`, the second image's light in the record), and the same scene at
  200 000 under `passes` still read as the scene without it, for master too, three runs each, unexplained.
- Missing: `passes` printing beside each scene the step's numbers its knobs were to move (`rayImage`, `frontAway`)
  as the frame handed them, so a scene whose knob acts on nothing is told before its runs are spent.
- Where: `scripts/bench.mjs` (the habit, in its header: a Ray Image scene sets `threeD` too).

### Thirteen page timings, each waiting its own turn (2026-12-11)
- Wanted / got: E22's past timed in seven scenes on the change's build and five on master's, `measure.mjs --born`
  a run each; each waited 1 to 19 minutes for the machine's turn behind other agents' checks, and the batch
  with its bench outlasted the two hours a background command is given.
- Missing: `measure.mjs` taking several `--set` scenes and builds in one turn, a page loaded for each in turn, as
  `bench.mjs passes` takes several builds.
- Where: `scripts/measure.mjs` (the habit, in its header: the scenes of a ledger's rows in as few runs as tell
  them apart, the slowest last).

### A slice of the past that held the card, read off the fewest frames a second (2026-12-11)
- Wanted / got: E22's past in passes on the page, judged by `--born`'s longest task, none of 50 ms; the page drew
  11 to 19 frames a second in some slices, which only the line's lowest count said, and not where in the past.
- Cause: a paced past sized its slices by the particles it held, and a pass's steps cost from nothing to their
  whole along it.
- Missing: `--born` naming the longest gap between two frames and the steps of the past left when it fell, so a
  slice the card was held by is found without a scratch build.
- Where: `scripts/measure.mjs` (the habit, in its header), `carryPast` and `passShare` in
  `src/lib/field_feedback.ts`.

### The lab's lines before a change, queued while the step's text waited (2026-12-11)
- Wanted / got: `lab.mjs step` on master's text before E22's change to the step, run in the task's worktree; two
  of four runs waited 25 minutes behind another agent's `measure.mjs`, the step's text untouched meanwhile, and
  were given up.
- Missing: `lab.mjs step --at <commit>`, the step's source of another commit bundled beside this checkout's, so
  the lines before and after come from one run in the queue.
- Where: `scripts/lab.mjs`, `scripts/step_pair.mjs` (the habit, in its header).

### A step's deep bodies timed at the page's free frame rate (2026-12-11)
- Wanted / got: what bodies near a spin's horizon cost a 60 Hz frame; `bench.mjs passes` at its free frame rate read
  Spin 0.9 at 200 000 at 781 to 808 us and its repair at 0.61 of it, where `--rate 60` read 2 951 to 2 987 and 0.30.
- Cause: a piece's bound is a time, so the pieces a body takes go as the frame's length, and the free frames are a
  tenth of a 60 Hz frame and less; a group of the card's threads waits for its deepest body.
- Missing: `passes` printing its frames' length in 60 Hz frames beside a pass's time, and a count of the rounds the
  step's loop ran on the card (the record holds only what ran out, `rushed`).
- Where: `scripts/bench.mjs` (the habit, in its header: `--rate 60` for work that goes as the frame's length); `took`
  of `run` in `scripts/laws/step_model.mjs` (the rounds a record took, read by groups of 32).

### A table's base64 decoded in 14 ms (2026-12-11)
- Wanted / got: E15's table, 188 KB, decoded once a page by `Uint8Array.from(atob(text), c => c.charCodeAt(0))`,
  as the magnetosphere's is; it took 14 ms in Node 24, where a loop over `charCodeAt` into the array takes 0.7.
- Cause: `from` with a function walks the string as an iterable and calls the function for each byte.
- Missing: one decoder of a base64 table in `src/lib/`, by the loop, for `decodeMagnetosphere`
  (`magnetosphere.ts`, 137 KB) and `decode` and `placesOf` of `merger_fits.ts` (218 KB of phases) too: they
  still map a function over each byte, their time not measured.
- Where: `src/lib/remnant_fit.ts` (`decodeRemnant`, the habit), `docs/advance_cost.md` ("The main thread's part").

### A step timed in a scene the main thread was still placing (2026-12-11)
- Wanted / got: E23's step under the stream at 200 000 with no flight; master's build read every pass 0.0 at 60
  frames a second, the main thread placing the stream's own state past the 6 s `passes` lets a scene settle.
- Missing: `bench.mjs passes` waiting for the page's past and placing (`readout().past`, as `measure.mjs` does)
  before it counts.
- Where: `scripts/bench.mjs` (the habit, in its header), `docs/step_cost.md`.

### A pass that drew nothing timed as a cheap one (2026-12-10)
- Wanted / got: Ray Image's pass of points without `gl_PointSize`, to see what ANGLE's geometry shader for
  points cost; `bench.mjs passes` read 7 µs at 200 000 against 218, and the pass had written nothing.
- Cause: ANGLE draws no point whose shader leaves `gl_PointSize` unwritten; the timer times a draw however
  many pixels it writes.
- Missing: `bench.mjs passes` counting what a draw wrote (an occlusion query beside its timer), so a draw
  that wrote nothing says so.
- Where: `scripts/pass_timer.js`; `docs/render.md` ("The field is the graphics card's", the habit: a still
  beside each timed variant).

### A main-thread solve timed while other agents filled the machine (2026-12-10)
- Wanted / got: F18's Light Front field round a spin against the medium's march, a solve's milliseconds; the
  same solve read 100 ms at one minute and 600 at another, the processor at 100% with other agents' runs.
- Cause: no command times a solve or a trace run once on input change (`solveSheet`, `tracePhotons`,
  `traceLightPath`): `bench.mjs advance` times a frame, so a scratch bundle timed them outside any turn.
- Missing: a `bench.mjs` command timing a module's solve or trace inside a turn, medians, the build before
  beside it.
- Where: `scripts/bench.mjs`, `docs/advance_cost.md` ("The main thread's part", the habit: before and after
  interleaved in one process, medians of five, the ratio given beside the times).

### A step's tens of microseconds timed by the page's clock (2026-12-10)
- Wanted / got: F3's step against a control of master's text on the new record; `step_pair.mjs same` read
  0.98 to 1.03 of it while `bench.mjs passes` read 1.5 at 200 000 particles, 80 µs a frame.
- Cause: `same` times a step waited for (gl.finish, a read of the buffer), 14 to 36 ms at 200 000, so a step's
  tens of microseconds lie inside its spread.
- Missing: `same` timing its two texts by the card's clock (a timer query) where the card answers one.
- Where: `scripts/step_pair.mjs`, `docs/step_cost.md` ("The field's step", the habit: on RTX a control
  build timed by `bench.mjs passes`).

### A long task during a past at 200 000 particles (2026-12-10)
- Wanted / got: the page's longest task while the newborn's past ran, against master's; `--born` read 56 to
  102 ms in five runs of seven and none in two, and said nothing of where.
- Cause: the newborn went up in one send of 18 MiB, which waited on the driver while it compiled the past's
  program; four scratch builds timing the frame's parts found it.
- Missing: `--born` naming the part of the frame its longest task sat in (the page timing settleSlice's
  placing, its send and its carry into `readout()`), and the share of runs that had one.
- Where: `scripts/measure.mjs` (its header says how the parts are timed meanwhile), `settleSlice` in
  `src/components/particle_canvas.tsx`.

### A step timed against master's took the build made while it waited (2026-12-09)
- Wanted / got: the fall's build timed by `step_pair.mjs same`; the run waited 48 minutes for the turn, and
  timed the next change's build, made into `dist/` meanwhile.
- Missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`.

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Wanted / got: the jets' step at 120 000 particles by `step_pair.mjs same`; the last step held none on the
  jets' lines, where `measure.mjs` read 870 to 2 400.
- Cause: `same` times from three seconds after the settings, while the page still grows the field.
- Missing: `same` waiting for the page's past (`readout().past`, as `measure.mjs` does).
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### The composite's cold compile before and after a change (2026-12-09)
- Wanted / got: the neutron star's veins out of the composite, its variants' compile before and after; the
  composite, unchanged, read 9.0 to 21.8 s over eight runs.
- Cause: `lab.mjs shaders` compiles its own checkout's source, so a "before" is another run at another
  time.
- Missing: `lab.mjs shaders --against <commit>`, both texts compiled in turn, several rounds in one turn.
- Where: `scripts/lab.mjs shaders` (its header says how two are read meanwhile).

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Wanted / got: the step before and after `holeMass` joined `STEP_KEYS`; master's text read every later
  number one place off.
- Cause: `same` hands the other text the page's own uniforms.
- Missing: `same` handing the other text its numbers by their names (`#define s_<name>`).
- Where: `scripts/step_pair.mjs` (`same`; its header gives the controls made by hand meanwhile).

### The page bench built no commit (2026-12-06)
- Wanted / got: `bench.mjs page --against db01539` ended in "pnpm build exited with status 2", where the
  same commit builds in a sibling worktree.
- Missing: the build's own words when `--against` fails (`checkout` and `build` throw their output away).
- Where: `checkout` and `build` in `scripts/bench.mjs`.
