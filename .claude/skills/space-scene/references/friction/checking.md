# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node but the mirrors, the labs, stills read for numbers, the ends of sliders, newest first.

### Stills of a change while the film server's previews were down (2026-12-15)
- Wanted / got: stills of the operator's settings before and after a fix; `space.mjs` previews failed on master, so a
  scratch server drove a headless Chrome a build over CDP (`window.space.step` at a seed, `Page.captureScreenshot`):
  a cold page came up in 192 to 304 s, 15 s once its profile's shader cache was warm, and its getting ready waited up
  to 37 minutes behind other agents' measurements. What drew a fan of strokes was read by keeping `measure()`'s
  records on `globalThis` in a scratch build and listing the strokes ending at the fan's point.
- Missing: `space.mjs still --dist <dist> --set '<json>' --seed <n>`, a build's page in a profile kept warm, and
  `measure({ list })` handing the records a region's strokes come from (their ends, light and delays).
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `measureField` in `src/lib/scene_measure.ts`. The habit
  (16.12.2026): a stroke's factors are read by a scratch build that writes them into record slots no frame reads back
  (deposit, heat, rushed; never lightLeft, the next frame's seed), the records kept on globalThis by `read` of
  `field_feedback.ts`, a page driven by `openBrowser` of `scripts/chrome.mjs` under `getReady` and `takeTurn`.

### A still's defect traced to its particles by variant builds (2026-12-13)
- Wanted / got: which particles drew F43's dark dots, dark arc and bright bands, which its law (cases from a
  quarter of the hole's depth, 4 r_s out) never met; nine builds each cutting one kind of stroke, a still of each
  (some 4 minutes a variant), told them apart: a delay solved past where the third-order line is a body's.
- Missing: `lab.mjs step --records` on the page's own camera and tables (it binds a stand-in for the light time's
  table and stands the camera at rest), so a still's region can be read back as records: delays, ends, NaN.
- Where: `scripts/lab/step.js`; the habit meanwhile: sweep the GLSL's function over every place a body can
  stand, beside the camera and behind it included, against the same line solved exactly, before the first still.

### A draw WebGL refused bisected as a wrong slice (2026-12-13)
- Wanted / got: why F39's stars' spares left 105 269 pixels of a still; a bisect of a still a build blamed the
  spares' search or their drawing, while the draw itself was refused: the spares turned the trace's arrays off,
  and an integer attribute whose array is off reads a float, which WebGL2 refuses (INVALID_OPERATION), so no spare
  was drawn. A still shows a refused draw only as what is missing.
- Missing: the context's error read after a still's frame (the tracer, `lab.mjs`'s stills), naming the draw
  refused.
- Where: `drawOrbits` in `src/lib/particle_renderer.ts`; the habit, docs/render.md's rule of integer attributes,
  and `gl.getError()` read after the frame before a still is bisected.

### The sheet search's misses listed only by an hour-and-a-half survey (2026-12-13)
- Wanted / got: F42's step 2, the texels the search leaves dark that the front lights, with the front's launch for
  each, to try a search on; `lab.mjs sheet` gives them only at its end, after the search (3 minutes), the front (55
  minutes beside another agent's load) and the fine steps (some 35), and keeps no launch. The run was stopped and the
  named texels of F42's section tried one at a time, the front over one row from `frontOf` (2 minutes a row).
- Missing: a kept survey of master's search and front (the `apart` texels with their seeds, `--keep`) beside the
  repository, read by a change of the search alone, so a search is held against the front in the search's minutes.
- Where: `scripts/lab/sheet.mjs` (`--keep`, `apart`); F42's entry under "Left as it is" in `docs/physics_plan.md` (its full section: `git log -- docs/physics_plan/f_sheet.md`).

### A fall's size near a pair's horizon read by a script of one's own (2026-12-13)
- Wanted / got: E31's size, what a body crossing the last twentieth of a horizon's radius draws by the held field
  against the hole's own geodesic; no lab reads a body's place and light near a horizon over frames, so a script
  outside the repository bundled the modules as `laws.mjs` does, ran `stepModel` by eighths of a frame, integrated
  the radial geodesic by the far clock and lit both by the step's light law at the screen's gamma, over the light
  knobs' ends.
- Missing: `lab.mjs` (or a law's helper) that runs one body's fall on the step's model beside the hole's own
  geodesic and prints, a frame at a time, its place in pixels and its 8-bit level over Redshift, Beaming, Exposure
  and Ray Image, round a still, a spinning or a moving hole of a pair (E67 took a script of its own again: round a
  moving pair each eighth is a frame of the scene of its own, a model for each, and the geodesic is the hole's own
  boosted, t = gamma (t' + beta . x' / c)).
- Where: `docs/physics_plan.md`, "A new package" (the habit); `stepModel` in `scripts/laws/step_model.mjs`,
  `climbedAt` and `motionShift` in `src/lib/step_light.ts`; E66's Size in the history of `docs/physics_plan/e_matter.md` (`git log -- docs/physics_plan/e_matter.md`).

### A lab scene that did not come up, the shader's error found by another command (2026-12-13)
- Wanted / got: `lab.mjs units` on F39's orbits, after a turn in the queue, said only "the scene did not come up: a
  program did not build" three times; `lab.mjs hlsl --only orbit`, which takes no turn, named the line: unpackUnorm4x8,
  a function of GLSL ES 3.1, not of WebGL2's 3.0. A scratch build whose step did not build read `fps` 0 and `compiling` 0
  on the live page for 15 minutes (16.12.2026); a film still of it named the step.
- Missing: `scene.ready` and `readout()` handing back the program that failed and its driver's log.
- Where: scripts/lab/units.js (the habit in its error: `lab.mjs hlsl --only <program>` before a lab's turn),
  scripts/lab/disc.js, scripts/lab/seek.js, `ready` in scene.ts, `readout` in scene_api.ts (the habit in scripts/measure.mjs).

### A reference ray that never met a spinning horizon, and a front an hour deep (2026-12-13)
- Wanted / got: F42's light front over the sheet, rays launched over the whole sky through the pair's metric. A ray
  by the hole of Spin 0.9 ran to the 40 000 steps' end, 13 s a ray, its speed 10^141 r_s a step and then NaN: in Boyer
  and Lindquist's angle light winds round a horizon ever faster as it nears it, and the stride, a share of the
  distance from the horizon, never meets the floor. And the triangles halved where launches skim a photon sphere
  double their rays each halving: four rows by the close pair took 82 000 rays at seven halvings and did not end;
  the survey at four took 33 minutes, five some 80, and four still leaves 1 199 texels where the search's light comes
  first.
- Missing: a bound that closes. Since F42's third part (13.12.2026) a triangle past its depth is halved on while
  the light-time where its rays part and the distance on could still beat a texel's known light (`--beyond`), but
  that bound rises by some 1 r_s / c a halving along a photon sphere while the rays double, and a texel no light is
  known for keeps every triangle by it open: rows 20 and 22 round the close spinning pair face on took 148 s at no
  halving more and had not ended at two after 11 minutes. What would close it is a bound by the winding (light that
  has gone round a hole by an angle is that much later), or the search's light vouched and handed in for every texel.
- Where: `scripts/lab/sheet_front.mjs` (the habits, in its march: light 16 r_s / c within 1.5 horizons, or past a
  million a step, is the hole's; and a triangle's crossings made together light the row even where its rays part
  later), `node scripts/lab.mjs sheet --deep --beyond`, F42's entry under "Left as it is" in docs/physics_plan.md (its full section: git log -- docs/physics_plan/f_sheet.md).

### The defaults' bytes moved by a path they never run (2026-12-13)
- Wanted / got: E67's moving floor, a path no frame without a second hole takes, writing the defaults' same bytes
  (`step_pair.mjs same`); it wrote 170 000 to 250 000 of 86 million floats other by their last digits, four runs of
  some five minutes each (the turn's wait among them) and three texts to find the edit, a select inside the
  clock's loop over the holes.
- Missing: `step_pair.mjs same` taking several texts in one turn (`same <a> <b> ...`), so the parts of a change are
  told apart in one run; it takes one.
- Where: `docs/checks.md`, "A path the defaults do not run keeps their bytes" (the habit); `scripts/step_pair.mjs`.

### A change to a module the scene imports runs every law again (2026-12-13)
- Wanted / got: a law whose inputs did not move left alone; a kept law is keyed by its subject, and 21 of 27
  subjects build a scene, whose module imports 109 of the bundle's 116 files: over twenty landings a kept run
  spared 27% of a run's laws and 19% of its seconds, 0 to 2% wherever a module of the scene moved.
- Missing: a law's own reach (what its text calls, the modules those read) as its key; `stepFlight` making no
  closure a piece; the reader of GLSL compiled once a text (mirror echoMovingGrain, 153 to 282 s in one law);
  `laws.mjs --case <k> <words>`, one case in this process for a profiler.
- Where: `scripts/laws_kept.mjs`, `scripts/laws/step_model.mjs`, `scripts/mirrors/glsl_run.mjs`.

### Eleven field laws measured through words that name one law (2026-12-13)
- Wanted / got: E65, each field law's chance before and after; `laws.mjs` takes one phrase, so the eleven laws of
  `birth.mjs` took six runs side by side, and a phrase they share ("standard deviations") took E62's four too. The
  chance of a law over parts is read in its join, in one process: the passes' law on the pair's metric took 15 578 s
  of the clock where it takes 680.
- Missing: several phrases a run (`laws.mjs <words> --or <words>`); a law's chance read in its cases' processes.
- Where: `scripts/laws.mjs`'s words, `SPACE_LAW_CHANCE` in `scripts/laws/chance.mjs`.

### A bound read over a law's cases that stopped at its first number out (2026-12-13)
- Wanted / got: F24, how far the image of a path stands off the slices drawn, over ten pieces and both images, to
  set the law's bar; the law ended at the first case out (the second image, 0.78% past the arc), and the nine
  others were read by a `console.log` put into the law for the run and taken out after.
- Missing: a way to run one law through every number (`node scripts/laws.mjs --through "<words>"`), printing
  each line out and in, so a bar is read off every case at once.
- Where: `scripts/laws.mjs` (the habit, under "Writing one": a bar read off a law's cases before it is written
  is printed by a log run once and taken out).

### A number off one module before its law (2026-12-12)
- Wanted / got: E8, the Orbit Floor's share of touching for six pairs and the slider's ends over every pair, read
  off `orbitFloor` before the law was written; `node --experimental-strip-types` stopped at `companion.ts`'s first
  import, which names no extension, so the module was bundled by hand with esbuild into a folder outside the
  repository.
- Missing: a door to call one export of the laws' bundle from the shell (`node scripts/laws.mjs --eval
  'm.companion.orbitFloor(1, 1, 0, 0)'`).
- Where: `scripts/laws.mjs` (the habit, under "Writing one").

### Eight laws' numbers read before and after a change by a loop of the shell (2026-12-12)
- Wanted / got: E58, whether the laws that run a past round a pair read other numbers once the model holds the pair
  still. `laws.mjs` takes one phrase a run, so a shell loop ran five phrases in the main checkout and five in the
  worktree, each run entering every subject again (2 to 3 minutes of a busy machine), and `diff` read their lines
  with the seconds and the slowest list cut out by `grep`: 16 minutes a side for eight laws, all the same bytes.
- Missing: `node scripts/laws.mjs --against <tree> <words>...`, several phrases in one run, each law run on both
  trees and its lines compared, the seconds left out, a law that moved named with its lines side by side.
- Where: `scripts/laws.mjs` (the habit, in its header's "Writing one").

### Six seeds of the step's model that drew one past (2026-12-12)
- Wanted / got: E55, why the passes round a pair on its metric left a field 3.66 standard deviations off itself
  carried on, the same band short at seeds 1 to 6 and 7 to 12; read first as the carry round a pair. The model drew
  a body's step of each pass from the pass plus the seed, so seed s + 1 drew seed s's passes one pass on: 1 800
  bodies stood in 1 260 states, and a band's count varied 1.86 times as the six added's bar takes it. The card seeds
  them by the seed times 0x9e3779b1 (`stepOnce`); so seeded, E55's readings hold, and 24 seeds apart read the passes
  against the model's own field at 2.07.
- Missing: a law that a model's draws at the seeds a law adds are apart, so a bar of the seeds' noise stands on as
  many samples (E62 read it once, by hand: 32 seeds' counts in some 40 bins, the next seed's correlated -0.036, the
  -1/31 a mean taken out of 32 leaves, their spread 0.85 to 1.15 times a multinomial's).
- Where: `run`'s `redrawSpan` in `scripts/laws/step_model.mjs` (the habit, in its comment: a draw the card seeds is
  seeded so in the model), `fieldPassed` in `scripts/laws/birth.mjs`.

### A past round a pair spinning at 0.9 under Orbital Force 40 that met no horizon (2026-12-12)
- Wanted / got: E54, the states the still past leaves within 1.1 horizon radii round a pair whose holes both spin at
  0.9; under Orbital Force 40 the births circled and met no horizon in 2 000 000 past steps (34 minutes), where at
  Spin 0.5 they met it in 266 to 304 steps. A bar of 1.3 c on u was also read first round a spin, where u carries the
  turn of space and no such bar holds.
- Missing: the model telling how many of a past's births met a horizon before a law's cap of steps ran out, so a
  case that never reaches one says so in its first minute.
- Where: `stepModel` in `scripts/laws/step_model.mjs` (its `space` reading, gamma v against space's own observer);
  the law "keeps its momentum as the pair sets off" of `scripts/laws/birth.mjs` (the habit, in its comment: a
  spinning pair's case falls from the far end).

### A star's speed against light read from place to place (2026-12-12)
- Wanted / got: E52, the stars' speeds at both ends of Orbit Speed; read from one frame's trace row to the next,
  the closest stars at the old top, 100, fell in within a frame and read 0, and the fastest at 1 was no pass but a
  star the flight pushed to 0.70 c, 399 r_s out.
- Missing: `measure().stars` giving each star's speed against the world's light (its velocity at its clock's
  pace, Orbit Speed times), so a check reads it at the moment and needs no difference of rows.
- Where: `measureStars` in `src/lib/scene_measure.ts`; the habit (a star born this frame begins its stretch at
  itself, and has no speed from the last) in the law "No star moves at or past light" of `scripts/laws/stars.mjs`.

### A march's error and cost per share, worked out by a scratch harness (2026-12-12)
- Wanted / got: F30, which rays of `echoMovingGrain`'s row the camera's march misses and what a step rule costs;
  the row prints only its widest gap, so a harness bundled `movingMarch` with esbuild, counted its steps a ray by
  bisecting the loop's count, and compared shares and integrators with the fine light. Its first finding was the
  reference's own: across a merger `MOVING_FINE` and twice as fine stood 0.17 of the grain's place apart. F30's
  second part bundled it again, the loop's pulls counted by a line put into its text, to read over blocks of a
  frame's pixels how many a grid of a quarter of them leaves to its own ray. Its third look wanted the bench's own
  frame, which no row holds: a scratch build put the renderer's `echoFrame`, `echoHere` and `skyCamera` into a
  global, a copy of `measure.mjs` read it back under the bench's `--set`, and the twin marched every twelfth pixel
  and tiles of a warp's pixels, each step's limit (the stride, the pair's turn, the plane) counted by lines put
  into its text. F30's fourth (the coarse grid) bundled it once more for the pulls each ray takes, its stop and its
  grid's read, while the bench's frame came from the stand-in.
- Missing: `node scripts/lab.mjs march <row words> --share <s>` printing, for each of a row's inputs, the steps
  a ray takes and its gap at the card's share and at a finer one, and the reference against twice as fine, so a
  stride rule is weighed and an unconverged reference told before a bench; and `--grid <n>`, a row's frame
  sampled by blocks of pixels, the pulls a ray; and `--page '<json>'`, the frame the page lays under those
  settings in place of a row's, with the pulls a ray, those of a warp's slowest lane and the limit each step was
  held by. The page's frame and the grid's read are laid by a law now (below).
- Where: `scripts/lab.mjs`, `scripts/mirrors/rows.mjs` (the habit, beside `MOVING_FINE` in
  `src/lib/blast_echo_moving.ts`: a reference is run at twice its fineness on the inputs it is added for); the bench's frame
  as the renderer lays it from the stand-in's `composite`, and a window of its pixels read by the coarse grid, in
  the law "The coarse grid of the camera's rays" of `scripts/laws/echo.mjs`.

### The debris of one tearing read on the page (2026-12-12)
- Wanted / got: E25, measure() of a partial pass's debris; 128 stars on the widest orbit at Orbit Speed 1 tore
  none in 990 steps, and at Orbit Speed 100 the field held dozens of tearings, their means apart, the
  half-width 22% over the law.
- Cause: `measure().field.debris` reads every particle of the kind debris, whichever star it came from.
- Missing: the debris read by its tearing (`burstSeed`), so a crowd of stars gives each tearing's numbers.
- Where: `debrisOf` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`; the habit (one star on a tight orbit,
  the first row with debris) in docs/scene/orbiting_stars.md, "A star loses to a pass".

### A law run that printed nothing for ten minutes (2026-12-12)
- Wanted / got: E41 and E46, `node scripts/laws.mjs precess` after a change to the pair's clock; the run printed
  no line at all for ten minutes, no law named as running, and its one process held no workers.
- Cause: the subjects enter their laws before any runs, and the mirrors' rows (`scripts/mirrors/rows.mjs`) lay
  the echo's frames there, which march light back to 1e16 r_s / c through the clock; a clock laid by its old
  slots put a NaN in the root of its gap, and `carryFar`'s doubling never met it. The runner names a law still
  running after a minute, but not a subject still entering.
- Missing: the runner names the subject it is entering once a minute has passed, as it names a law.
- Where: `scripts/laws.mjs` (the habit, in its header: `node scripts/laws.mjs "no such law"` times the entering
  alone, 10 s on master on 12.12.2026, before a long run); `carryFar` in `src/lib/pair_clock.ts`, its loop now
  bounded.

### A uniform a line program is sent in one of its draws, 0 in the other (2026-12-12)
- Wanted / got: F29, the camera's climb as a line's light (`u_seen`, sent by `sendSides`); `pnpm test`, the
  shaders and the mirrors held, and `lab.mjs disc` read the traced disc's map empty: the flow program draws
  the map with `onMap`, which sends no sides, so the new uniform stood at 0 there.
- Cause: `drawFlows` (`particle_renderer.ts`) sends a program's uniforms by branch, and a uniform never sent
  reads 0; the stand-in law reads the numbers sent, not which draw lacks one.
- Missing: a law over the stand-in's calls that every uniform a program declares is sent before each of its
  draws, every branch of the draw taken.
- Where: `drawFlows` and `sendSides` in `src/lib/particle_renderer.ts`; `node scripts/lab.mjs disc` (the habit: a
  uniform added to the line programs is run through `lab.mjs disc` before the bench).

### A reference march stepped by the distance alone (2026-12-11)
- Wanted / got: the moving echo's laws after E36 boosted each moving hole's field. The out-and-back light read
  3.2e-4 r_s apart (the bar 1e-4) and the card's camera ray 2% to 7% off its grain, though nothing in either
  march had changed: both step by the distance to the nearer hole, and the boosted field changes as the pair
  turns, far from the holes too. Found by a scratch that marched one ray at the step, half and a quarter of it:
  the reference converged at a quarter, the card's ray at half (left for F30, `e36-echo-boosted`).
- Missing: a march's laws printing their own convergence, the gap at the step beside the gap at half of it, so a
  field that outruns the step names itself.
- Where: `src/lib/blast_echo_moving.ts` (`MOVING_FINE`), `scripts/laws/echo.mjs`.

### A scene the change never runs read apart by `step_pair.mjs same` (2026-12-11)
- Wanted / got: E33's step text the same bytes in every scene its loops run in; every still scene was, but one
  scene that runs none of the new code read 1 533 floats apart. Taken (by the agent that sent E33) as the
  compiler's rounding of a longer text: nothing in the scene's path had changed.
- Missing: `step_pair.mjs same` telling a compile's rounding from a law's change, the text before with the new
  functions joined but never called, read against the text before.
- Where: `scripts/step_pair.mjs`, docs/checks.md ("The text of the field's step").

### A subject's laws run by a word other subjects share (2026-12-11)
- Wanted / got: the lines' laws of `rays.mjs` after F23's change, by the word "piece"; the run took in
  twenty-three laws of the step's model and the pair as well, eight minutes of the processor beside other
  agents' checks.
- Cause: `laws.mjs <words>` names a law by any words of its sentence, in every subject.
- Missing: a subject's laws alone (`node scripts/laws.mjs --subject rays`), and the run saying how many laws
  its words name before the first runs.
- Where: `scripts/laws.mjs` (the habit, in its header).

### The past's program held to the same bytes (2026-12-11)
- Wanted / got: E33's past, whose threads go on to their next step inside the loop, its frame's text unchanged and
  the past's changed; CLAUDE.md's check for a step's text, `step_pair.mjs same`, runs the frame's program on the
  page's records and never the past's, so it could not tell. `lab.mjs step --steps 24` against the same run a draw
  a step held it on made-up records (the records' hash), but only where nothing stops the carrying on: the lab's
  ring keeps Collisions 4, the gas on, which the carry-on gives way to, so a ring run without `--collisions 0`
  compares two texts that run the same branch.
- Missing: `same` taking the past's program too (`--past <steps>`), the page's past drawn by both texts at once.
- Where: `scripts/step_pair.mjs`, `scripts/lab.mjs` (`step --steps`), docs/checks.md (the habit, beside `same`).

### The step's model run on one scene from a shell (2026-12-11)
- Wanted / got: `measure().fastest` of 7e9 c round a moving pair read on the step's model, body by body; no
  command runs the model on a scene, so a throwaway script bundled `src/lib` as `scripts/laws.mjs` does (its
  short list of modules failed on `m.base_speed`, the whole `MODULES` list ran), and a second drove it a frame
  at a time from `sceneOf`, the model laid anew from each frame's step as the pair moved, naming each body past
  50 c with its distance from both holes. It found the bodies at 1.12 r_s of the second hole in two minutes,
  where the card's `measure()` waited 20 minutes for its turn. E47 (2026-12-12) wrote the same throwaway again to
  read far-end births' cycles on the model against `streamCarry` at fines 1, 4 and 16 over twenty scenes, each
  run a second where `laws.mjs` spent 110 s entering its subjects on a busy machine. E44 (2026-12-12) wrote it a
  third time, as a waiting law in `scripts/laws/birth.mjs` run by its words: a body let go at rest round the hole at
  seven growths up to Nariai's, at Size 1, 8 and 102, its place rounded to a 32-bit float each frame as the card's
  record keeps it; each of five runs spent 60 to 175 s entering the subjects for 0.1 s of laws. E56 (2026-12-12)
  wrote it a fourth and fifth time: the newborn's past at Expansion −3 in its own frames, to name the 8 of 1 500
  first particles never made anew (bodies riding a shrinking space's horizon, 10¹⁶ c) and count those past the
  Hubble radius by distance and speed, and a body set at a share of that radius moving out, frame by frame.
- Missing: `node scripts/lab.mjs model --set '<json>' [--frames] [--fine]`, the step's model on a scene's first
  particles frame by frame, printing the fastest each `--every` steps and each body that passes a speed, with its
  distances from the holes in r_s and its history, and `--fine` to tell the pieces' share from the law's; and
  `--cycles <births>`, far-end births' cycles beside the main thread's carry (`streamCarry`) at the same fine;
  and `--float`, the record's place rounded to a 32-bit float between frames, as the card keeps it; and `--past`,
  the newborn's past in its frames (`SETTLE_SCALE`), naming the first particles it never made anew.
- Where: `scripts/laws/step_model.mjs` (the habit, in its header), `scripts/laws/stand_in.mjs`, `scripts/lab.mjs`.

### The step's model of the sheet stood behind the step's text (2026-12-11)
- Wanted / got: E33 tried the turn's rule of the sheet's fall on the model first, and found `stepSheet` and
  `stepSheetKerr` taking 24 pieces a frame, each 0.04 of the distance, where `sheetFall` since F12 takes 96 of
  its room. The laws of the sheet's past read that model "at its own pieces" and hold on both.
- Cause: the model's numbers stood written beside the shader's, and F12 changed the text alone.
- Missing: a law that steps the same records a frame by `sheetFall`'s text (`readGlsl`, as
  `scripts/laws/sheet_matter.mjs` reads it) and by the model's `stepSheet`, the two ending at one place.
- Where: `scripts/laws/step_model.mjs` (it reads `SHEET_STEPS`, `SHEET_PIECE` and `SHEET_ROOM` from the
  step's text now), `scripts/laws/sheet_matter.mjs`.

### A setting named by the step's word, taken by the laws' stand-in without a word (2026-12-11)
- Wanted / got: the pair's law at Far Clock 0 on the step's model; `sceneOf(m, { farClock: 0 })` ran at Far
  Clock 1, the store's key being `gravityFarClock`, and three probes read alike before the key was looked up.
- Missing: `sceneOf` refusing a key the page's store does not hold.
- Where: `scripts/laws/stand_in.mjs` (the habit, in its header).

### A pass's uniforms sent to names its text does not hold (2026-12-11)
- Wanted / got: F16's sheet table traced for the pair as it stood at the blast; its uniforms were asked for as
  `u_u_sheet...` (`getUniforms` adds the `u_`), each place was null, each value dropped, and the table read 0
  everywhere. Build, lint, `lab.mjs shaders`, both mirror rows in Node and on the card and seven laws passed; a
  still beside master's showed the echo's ring 5 r_s ahead, and a reference in Node on the film's own frame
  (`sceneOf`) said the table's term was the one missing.
- Cause: WebGL takes a value for a null place in silence; a mirror row holds a shader's function on the uniforms
  the lab sends, and nothing held what the renderer sends.
- Missing: a law over the stand-in's scenes that every place the renderer asks a program for is a uniform that
  program's text names (the stand-in keeping each program's sources), which would hold `getUniform` and
  `rowUniforms` as `getUniforms`' type now holds its own prefix.
- Where: `src/lib/gl_uniforms.ts` (the habit: `getUniforms` refuses a name with its `u_`),
  `scripts/laws/stand_in.mjs`, `scripts/laws/echo.mjs` (the sheet pass's own law).

### A ring's two sides compared on a still (2026-12-11)
- Wanted / got: F5's bar, the traced disc's ring brighter on its approaching side; at the Traced Disc preset the
  disc and the ring are white to the eye, so the still was redrawn at Grade Exposure -2 and its pixels scanned
  row by row in PowerShell (left limb 45.7, right 38.1 of 255); `ffmpeg` is on no PATH here.
- Missing: `space.mjs still` printing the light of boxes it is handed, mirrored about the hole, in linear light.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: the film server's ffmpeg,
  `crop` before `signalstats`).

### A line's image held by a law of its area, its joints seen only on a still (2026-12-11)
- Wanted / got: F19's first drawing of a line's image, a rectangle as wide as holds the image's area with its
  round ends flattened; a law held its area against rays followed directly to 0.8%, and the first still of
  stars' traces showed a comb of gaps where a wide trace turns, and a piece whose ends lie at two depths
  drawn too thin.
- Cause: a law of one piece's ends and area says nothing of how two pieces meet, nor of what the piece
  covers; a law runs a vertex shader's function, never a draw.
- Missing: a `lab.mjs` command that draws a line program's pieces on the card from made-up ends and a map
  and reads back what they cover against the shape their law gives, as `lab.mjs disc` reads the map.
- Where: `scripts/lab.mjs`; `docs/checks.md` (the habit, beside the mirrors); `pieceCorner` in
  `src/lib/line_shaders.ts`.

### The step on the card held against its model in Node by a comparer written for it (2026-12-11)
- Wanted / got: E23's stream's turn on the card against `step_model.mjs`; `lab.mjs step --records` prints the
  card's records alone, so a throwaway law laying the lab's settings into the model was written, and it found the
  card 1e-4 off where master's step held 1e-6: the card's sine of a piece's small angle. A follow-up read a
  place 1.3e-5 off, the seven digits a record prints.
  E33 wrote it again for the whirled pieces of a spinning pair (seven scenes, a place 1.6e-4 of its distance off
  at most): there the model refuses a body outside both holes' reaches, so its comparer hands the model only
  the records inside them.
- Missing: `lab.mjs step --records --model`, the model run on the same records and settings, the two side by
  side with how far apart, from the floats themselves.
- Where: `scripts/lab.mjs` (the habit, in its header), `scripts/lab/step.js`, `scripts/laws/step_model.mjs`.

### A law held at a knob's default while its slider reached three times as far (2026-12-10)
- Wanted / got: Ray Image's images over the whole field (F3); the law that held them against rays followed
  directly sampled points to 15.6 r_s, Image Reach's default, while the slider reached 52 r_s, where a point
  beside the camera was drawn 6.7% off and a point far behind sent the secant astray.
- Missing: a law's points drawn from its knob's whole range (the spec's ends), so a law of a knob covers what
  the slider reaches.
- Where: `scripts/laws/rays.mjs` (its points now run to 10 000 r_s); `docs/checks.md` (the habit: a law's
  points reach its slider's ends).

### A new law shown failing on the code before the change (2026-12-10)
- Wanted / got: E6's law of a star aimed at the hole at Size 1%, read on master's stars too; `laws.mjs` bundles
  this checkout alone, so master's `orbiters.ts` was copied beside it under another name, bundled by hand with
  the esbuild Vite carries and run on the law's numbers (88 of 186 stars went through the hole).
- Missing: `node scripts/laws.mjs --at <commit> <words>`, a law of this checkout run on another commit's
  modules, where their exports still meet it.
- Where: `scripts/laws.mjs`.

### A Kerr reference stepped in Boyer-Lindquist coordinates cannot cross the axis (2026-12-10)
- Wanted / got: F15's reference, Hamilton's equations of Kerr's metric in Boyer-Lindquist coordinates; at a
  pixel straight above the hole (lambda 0) it parted from the card by 0.4 r_s and from itself at each step size.
- Cause: the ray passes through the axis, where phi turns by pi in no time and g^(phi phi) has 1 / sin^2.
- Missing: a reference in Kerr-Schild's Cartesian coordinates, which have no axis.
- Where: `echoKerrTraced` in `src/lib/blast_echo.ts` (its step is held to a share of a radian in either angle),
  `echoKerrInputs` in `scripts/mirrors/rows.mjs` (the habit: pixels a tenth of a radian off the axis's ways).

### A placing judged wrong against the step's model where the model's pieces miss the law (2026-12-10)
- Wanted / got: E22's stream's own state held against the step's model; at Orbital Force −1 000 and on circles
  within 3 r_s at Relativity 0 the model's field drifted 8 to 30 standard deviations from the placed one, which
  read as the placing's error; at four times the model's pieces the two agreed within 2.8.
- Cause: the model at `fine` 1 is the card's step, whose pieces then moved a circle the stream holds by their
  square (since E23 they turn with the stream, and the two scenes read alike at `fine` 1 and 4); and a placed field read only against itself carried on reads a fluctuation of its draws, decaying as it
  moves, as a drift (3.7 at Inertia 0.5, 1.8 against an independent stationary field).
- Missing: the model saying, for a scene, whether its pieces have come to the law's (`fine` 1 and 4 side by
  side).
- Where: `scripts/laws/step_model.mjs` (the habit, in its header), `scripts/laws/birth.mjs` ("Under Orbital
  Force with no flight").

### Bodies the step's model holds on a balance the card's rounding leaves (2026-12-10)
- Wanted / got: every first particle made anew within E13g's span on the step's model, shrinking space with
  no pull; 4 of 1 500 stayed for 30 000 steps, on the axis where the shrinking balances the flight.
- Cause: born at rest beside the flight, their own speed is 0 and the drag's boosts give back exactly 0 in
  doubles; the shrinking grows any other speed as e^(|H| t), and the rest left on their rounding's residue.
- Missing: a float mode of the model (`Math.fround` where the step writes a record) that rounds as the card.
- Where: `scripts/laws/step_model.mjs` (its header, Expansion); `scripts/laws/birth.mjs`, "Where space grows or
  shrinks".

### A gate's open side that no scene of the gate check shows (2026-12-10)
- Wanted / got: every gate held both ways by `scripts/gates.mjs` (C3); the open side showed nothing for over
  a hundred keys: the title's, the jets' and the field lines', matter on the sheet, the companion's slow
  knobs, a blast's remnant.
- Cause: a 3 s still of one scene per gate shows only what that scene lights by its second second.
- Missing: entries in `SCENES` for those keys (a clock set, the camera turned, the jets' tables waited for).
- Where: `scripts/gates.mjs` (`OPEN`, `OPEN_WITH`, `SCENES`).

### A tracer placed by the laws' stand-in, drawn by a film that kept the slider's steps (2026-12-10)
- Wanted / got: D6's second hole placed by `frameOf` at Position Y 0.755; the still put it 4.9 pixels lower,
  which read as an error of the change.
- Cause: a film takes a setting to the slider's step (0.76), the stand-in takes it as handed.
- Missing: `frameOf` refusing, or taking to the step, a value off a slider's grid.
- Where: `scripts/laws/stand_in.mjs`; `blackHoleY`, `companionDistance`, `gridCell`.

### Stills of a change drawn from the build before it (2026-12-09)
- Wanted / got: D1's stills put the blast's light front at 11.6 radii, where the stand-in gave 10.0; they
  had been drawn from the build of an hour before.
- Missing: `space.mjs` printing the time of the `dist/` it draws, and saying so when `src/` is newer.
- Where: `preview`, `still` in `.claude/skills/space-scene/scripts/space.mjs`.

### A circle's rate on the card read off one line in twenty (2026-12-09)
- Wanted / got: Kerr's circle on the sheet from `lab.mjs step --sheet --records ... --every 20`; the angles
  read eight to sixteen times short.
- Cause: the circle goes round more than a turn between two lines, and an angle off a place is modulo a turn.
- Missing: `lab.mjs step` printing the angle each particle has turned since its first line.
- Where: `step` in `scripts/lab.mjs`, `scripts/lab/step.js`.

### A new stamp that compiled clean and drew a black field (2026-12-09)
- Wanted / got: F2's stamp drew a black field, `space.measure({ light: true })` read NaN, after `lab.mjs
  shaders` built every program and `pnpm test` held.
- Cause: `asin(u / r)` with r / r a hair over 1 under Direct3D; a half-float trail keeps a NaN for ever.
  `lab.mjs shaders` only compiles, and the mirrors' GLSL reader divides exactly.
- Missing: a `lab.mjs` command that draws the stamp and the fade on the card and refuses a NaN or an
  infinity (`light.mjs`'s header reads it meanwhile).
- Where: `discArea` in `src/lib/stroke_shaders.ts`; `readLight` in `src/lib/particle_renderer.ts`.

### A published table held as a law's truth, toward an extremal hole (2026-12-09)
- Wanted / got: the five l = 2 tones of the ringing held to Berti, Cardoso and Starinets' tables to spin
  0.998; the tables part from the converged solver past 0.95.
- Missing: a second converged source near extremality (Cook and Zalutskiy 2014, the `qnm` package).
- Where: `SOLVED` in `scripts/laws/ringing.mjs`, `scripts/ringdown/leaver.mjs`.

### A particle the bottom took, read as one flung out (2026-12-09)
- Wanted / got: `lab.mjs step --sheet --records ... --every 1`; the record after the bottom took a particle
  stood 6 r_s out at a speed its energy forbade, and went into a draft as a fling.
- Cause: a taken particle is made anew in its own slot, and the lab prints it as the same particle.
- Missing: the lab saying that a record's particle was made anew.
- Where: `--records` in `scripts/lab/step.js`.

### The lab's step refused every draw once the jets' table joined the step (2026-12-09)
- Wanted / got: "WebGL said error 1282 while the field was stepped": a new 3D sampler stood on unit 0
  beside a 2D one.
- Missing: the page binding every sampler the program declares (`getActiveUniform`), so a new sampler of
  the step needs no line in the lab (`u_jetEnergy` needed one).
- Where: `stepField` in `scripts/lab/step.js`, `src/lib/texture_units.ts`.

### Comparing ways of making the field before touching the card (2026-12-09)
- Wanted / got: which first field gives the stream, at three Base Speeds and 10 Hz; the step was written
  out in Node for one hole (some 140 lines, 3 s a run, within a tenth of the page's field), three times that
  day.
- Missing: that model in `scripts/`, held to the card's step by a law.
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `rebirth` in `step_birth.ts`.

### Which particles a share of measure() counts (2026-12-08)
- Wanted / got: why 9% of Nature's field ran out of the step's pieces (`measure().field.rushed`);
  `measure()` gives shares and binned distances, not which particles.
- Missing: `measure({ list: '<what>' })` handing the records it counts.
- Where: `measureField` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`.

### A number added to the middle of stepOrbiters' list broke its law's call without a word (2026-12-08)
- Wanted / got: the main body's mass handed to `stepOrbiters`; the build was clean, and `pnpm test` stopped
  in `samplePaletteColor` with an error that names nothing of the change.
- Cause: `stepOrbiters` takes 28 values by place, and a law calls it from JavaScript, unseen by tsc.
- Missing: `stepOrbiters` taking its numbers by name, or the laws checked by tsc.
- Where: `stepOrbiters` in `src/lib/orbiters.ts`; `createStar` in `scripts/laws/stars.mjs`.

### Finding every copy of a constant before it got one home (2026-12-08)
- Wanted / got: every copy of the shadow's radius by its digits; three more stood in other forms (its
  inverse, a fraction of roots, a square inside a root).
- Missing: a check of `pnpm lint` refusing the numbers of `units.ts`, in those forms, elsewhere in
  `src/lib`.
- Where: `src/lib/units.ts` (its header gives the grep meanwhile).
