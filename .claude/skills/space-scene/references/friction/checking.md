# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node, the labs, stills read for numbers, the ends of sliders, newest first.

### Six seeds of the step's model that drew one past (2026-12-12)
- Wanted / got: E55, why the passes round a pair on its metric left a field 3.66 standard deviations off itself
  carried on, the same band short at seeds 1 to 6 and 7 to 12; read first as the carry round a pair. The model drew
  a body's step of each pass from the pass plus the seed, so seed s + 1 drew seed s's passes one pass on: 1 800
  bodies stood in 1 260 states, and a band's count varied 1.86 times as the six added's bar takes it. The card seeds
  them by the seed times 0x9e3779b1 (`stepOnce`); so seeded, E55's readings hold, and 24 seeds apart read the passes
  against the model's own field at 2.07.
- Missing: a law that a model's draws at the seeds a law adds are apart, so a bar of six seeds' noise stands on six
  samples; and how often the widest of some 50 bins passes 3.5 by chance (E62: the model's own field against itself,
  none in 40).
- Where: `run`'s `redrawSpan` in `scripts/laws/step_model.mjs` (the habit, in its comment: a draw the card seeds is
  seeded so in the model), `fieldPassed` in `scripts/laws/birth.mjs`.

### A bar of 1.3 c by a body's own clock read by a moving pair's horizon (2026-12-12)
- Wanted / got: E57, the states within a few horizon radii of a pair whose Orbit Phase, Distance or Black Hole Size
  jumped, cut, under the plan's bar of 1.3 c by their own clock (E53's). They read 1.6 to 2.0 c, where the same states
  with no jump read 1.10 c: a jump sets some deeper by the main hole's horizon (1.006 to 1.08 horizon radii) than the
  still past leaves them. In the scene's coordinates a body there carries u = w - b T, T without bound toward a moving
  horizon, so no bar on u holds there; against space's own observer (gamma v) they moved under the same states round
  the pair held still, boosted by the faster hole's speed (E54's bar). States kept within 1.1 horizon radii had all
  fallen in three frames on, so none stood by a hole as it jumped: kept within 3, 316 to 387 of 1 287 did.
- Missing: the law "keeps its momentum as the pair sets off" (`scripts/laws/birth.mjs`) read by gamma v where neither
  hole spins too, as E54's case is, so its bar holds by nature at any depth and not by where its states happen to stand.
- Where: `scripts/laws/birth.mjs`, the laws "keeps its momentum as the pair sets off" and "A knob's jump of the pair is
  a cut" (the habit, in the latter's comment); `stepModel`'s `space` in `scripts/laws/step_model.mjs`.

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

### A past round a pair on the step's model whose field met no change as the frame began (2026-12-12)
- Wanted / got: E53, why the card threw bodies at 1e4 c after E47's passes round a pair where the step's model in
  doubles, through the same passes, did not; read first as the card's floats. The model ran the past and the frames
  after it with one set of numbers, so the pair's field changed under no body as the frame began, where the card's
  past holds the pair still (`settleStepNumbers`) and its frame moves it. Run so, the model threw them too.
- Missing: the model taking the past's numbers wherever a law runs a past round a pair: `stepModel`'s `past` is
  passed by E47's passes and E53's law alone, and the falls and crossings round a pair on the model still move it
  (E58 of `docs/physics_plan.md`).
- Where: `stepModel` in `scripts/laws/step_model.mjs` (the habit, in its comment), `settleStepNumbers` in
  `src/lib/step_numbers.ts`.

### A parameter named as a function of the step, cut out with it (2026-12-12)
- Wanted / got: the mirror rows of `pairWhirled` with a new `bool stood`; every one stopped at "the reader does not
  read ^ word": the cutter took `stood` for the step's `stood()`, which draws by a bitwise hash.
- Missing: `cutFunction` reading a function's own parameters and locals as its own.
- Where: `scripts/mirrors/cut.mjs` (the habit, in its header).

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

### A composite's part read alone that carried the part read before it (2026-12-12)
- Wanted / got: F32, the composite's `main` run for one pixel part by part (the sky's plasma, then the blast's
  glare at the same pixel); the glare's light read the plasma's to the digit, since the plasma's uniforms
  handed to the run before stood in this one.
- Cause: `readGlsl`'s run keeps a uniform handed to it for every run after, until handed again.
- Missing: a run's `handed` uniforms going back to what `readGlsl` was made with once it ends (or a `fresh`
  run), so a part read alone is alone.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in `readGlsl`'s comment: hand every other part's uniforms
  off), `scripts/laws/light.mjs`.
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
### A mirror row the card's model passed and the card broke by a fifth (2026-12-12)
- Wanted / got: E35's `ownSpan` and `farSpan`, (e^x - 1) / x and ln(1 + y) / y by Kahan's tricks; `pnpm test`'s
  model of the card held both to 1e-7, and `lab.mjs mirrors` on the RTX 3070 read 1.19 and 0.683 where both are 1,
  some two hours of the card's queue later.
- Cause: the model took a card's exp and log as JavaScript's rounded to a float; the card's are exp2 and log2, its
  log2 good to an absolute 2^-23 near 1, and its compiler took ln(e^x) for x.
- Missing: the compiler's algebra in the model (it folds ln(exp(x)), and maybe more); the model now keeps the
  log2's absolute grain (`glsl_run.mjs`), which breaks both tricks, but would pass a folding the grain hides.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in `ownSpan` of `step_kerr.ts`: a share near 0 by its series,
  as `turnOf` of `step_stream.ts`, never a trick that leans on a built-in's last digit).

### A reference march stepped by the distance alone (2026-12-11)
- Wanted / got: the moving echo's laws after E36 boosted each moving hole's field. The out-and-back light read
  3.2e-4 r_s apart (the bar 1e-4) and the card's camera ray 2% to 7% off its grain, though nothing in either
  march had changed: both step by the distance to the nearer hole, and the boosted field changes as the pair
  turns, far from the holes too. Found by a scratch that marched one ray at the step, half and a quarter of it:
  the reference converged at a quarter, the card's ray at half (left for F30, `e36-echo-boosted`).
- Missing: a march's laws printing their own convergence, the gap at the step beside the gap at half of it, so a
  field that outruns the step names itself.
- Where: `src/lib/blast_echo_moving.ts` (`MOVING_FINE`), `scripts/laws/echo.mjs`.

### Where a row's float gap comes from (2026-12-11)
- Wanted / got: which part of E36's `pairBoosted` cost `pairPull`'s row its digits on the model of the card
  (1.2e-4 of its 1e-4); the row names its widest number and input alone. A scratch cut the function with
  `cutFunction`, put an intermediate in place of its result (`vec4(q)`, a hole's symbols, its carried and slope
  parts) and read each in doubles and as the card (`readGlsl(text, CARD)`) at that input: in two minutes it
  named n's last float digit times the 8 700 along n that a hole's carried and slope parts cancel.
- Missing: `node scripts/laws.mjs --row <name> --input '<json>' --probe '<GLSL expression>'`, a row's function
  at one input with an expression of its own scope read both ways.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in its header), `scripts/mirrors/cut.mjs`.

### A scene the change never runs read apart by `step_pair.mjs same` (2026-12-11)
- Wanted / got: E33's step text the same bytes in every scene its loops run in; every still scene was, but one
  scene that runs none of the new code read 1 533 floats apart. Taken (by the agent that sent E33) as the
  compiler's rounding of a longer text: nothing in the scene's path had changed.
- Missing: `step_pair.mjs same` telling a compile's rounding from a law's change, the text before with the new
  functions joined but never called, read against the text before.
- Where: `scripts/step_pair.mjs`, docs/checks.md ("The text of the field's step").

### A law's GLSL function whose local shared a name with the step's (2026-12-11)
- Wanted / got: F10's law, `footprint` of the step cut out by name and run in Node; the reader stopped at "does
  not read ^ word) * 277803737u", a hash no line of `footprint` calls: its local `drawn` named `drawn` of
  `step_chance.ts`, which the cut took in with its bitwise operators.
- Cause: `cutFunction` (`scripts/mirrors/cut.mjs`) follows every word of a piece, a local's name too.
- Missing: the cut leaving out a word the piece declares itself, or the reader's refusal naming the word that
  brought the piece in.
- Where: `scripts/mirrors/cut.mjs` (the habit, in its header: a cut function's locals are named apart from the
  program's functions).

### A subject's laws run by a word other subjects share (2026-12-11)
- Wanted / got: the lines' laws of `rays.mjs` after F23's change, by the word "piece"; the run took in
  twenty-three laws of the step's model and the pair as well, eight minutes of the processor beside other
  agents' checks.
- Cause: `laws.mjs <words>` names a law by any words of its sentence, in every subject.
- Missing: a subject's laws alone (`node scripts/laws.mjs --subject rays`), and the run saying how many laws
  its words name before the first runs.
- Where: `scripts/laws.mjs` (the habit, in its header).

### A GLSL law for the mirrors written with a struct and a reserved word (2026-12-11)
- Wanted / got: F27, the pair's clock handed to the echo's functions as a struct; the Node reader of the mirrors
  stops at a struct and a matrix (its header says so), so the clock became ten plain vec4s, a rewrite of every
  signature. Then `float flat` passed `pnpm test`, the Node reader and `pnpm build`, and only `node scripts/lab.mjs
  shaders` refused it, ten minutes of the card later: `flat` is reserved in GLSL ES.
- Missing: `glsl_run.mjs` reading a struct (a law's state of a dozen numbers wants one), and refusing the words
  GLSL ES reserves, so a name the driver rejects stops the Node run.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit: a function a row cuts takes plain vectors, and its locals are
  named off the reserved list: flat, smooth, layout, sample, input, output, filter, ...).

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

### A row the card holds by a three-hundredth of its tolerance (2026-12-11)
- Wanted / got: every row standing on the RTX 3070 with room to spare; `pairSpun` stands at 0.0000997 of its
  0.0001 (Node's model of the card 0.0000718), at one number of 3 024: a.x 0.743 of an acceleration 62 long, a
  body half a radius off the second hole's floor moving at 14. The gap is 1.6e-6 of the vector, a float's
  digits through sums of terms hundreds across; a change to `pairSpun`'s order of sums may tip it over.
- Cause: a row's numbers are read each against itself or 1 (`apart`), so a vector's small part is held to
  digits the vector does not carry.
- Missing: a row's gives read as shares of their vector's length (a measure a side names), the tolerance
  what the law holds of the whole acceleration.
- Where: `apart` and `gapsOf` in `scripts/mirrors/rows.mjs`, the rows `pairSpun` and `pairPull`.

### A built-in function of the card read off it for the model (2026-12-11)
- Wanted / got: the model of the card taking `atan(y, x)` as the RTX 3070 does; no command reads a built-in off
  the card, so a throwaway page ran a one-line function through `floatProgram` on 12 544 pairs and a throwaway
  script fitted the compiler's expansion to the bits (four forms tried: 12 474 the card's bits, 11 794, 11 412,
  10 904). The one-argument `atan` read beside it showed the model's own a digit off in 304 of 1 314.
- Missing: `node scripts/lab.mjs builtins`, each built-in the model writes out (asin, acos, atan of one and two
  arguments, sin, cos, a division) read off the card on a sweep and held to the model by its bits, how many the
  same and the widest gap, so the model's claim of a function is a check and a new card's is read in a minute.
- Where: `scripts/mirrors/glsl_run.mjs` (`direct3d`, `sinCos`; the habit, in its header), `scripts/lab/glsl.js`.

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

### The laws' run still takes four and a half minutes (2026-12-11)
- Wanted / got: `pnpm test` in a minute or two; from 1 239 s in one process it came to 270 s in three, 769 s of
  the processor: 281 s of them one law's five scenes on the step's model (its scene round a pair 125 s alone),
  88 s Orbital Force's law of `flight.mjs`.
- Cause: the step's model takes 1 to 2.4 microseconds a particle's step round one hole and 12 round a moving
  pair. Its flight (`stepFlight`) makes closures a call and a piece, and a pair's row is a new Float64Array a
  moment; three other changes were open in that function that day, so it was left as it stood.
- Missing: `stepFlight` making no closure and no array a piece; `pairRow` laying into a row it is handed; the
  reader of GLSL compiled once a text (it walks the tree a call: the sheet's laws, 22 s).
- Where: `scripts/laws/step_model.mjs`, `pairRow` in `src/lib/pair_metric.ts`, `scripts/mirrors/glsl_run.mjs`;
  the run's last lines name its slowest laws.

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

### A table read by bitwise operators in a mirrored GLSL function (2026-12-10)
- Wanted / got: E7's row `debrisOffset`, a vec4 of the star's table picked by `point >> 2` and `point & 3` and the
  point by an int's `min`; the reader stopped on each, "does not read & 3]" and "a built-in function takes a float".
- Missing: the reader reading the bitwise operators and the built-ins' int overloads (its header names them
  among what it does not read, and how to write around them meanwhile).
- Where: `scripts/mirrors/glsl_run.mjs`, `starCube` and `debrisOffset` in `src/lib/step_birth.ts`.

### A mirror row's run that read a step number by its name (2026-12-10)
- Wanted / got: E6's row `bodyPull`, the step's pull with Drag Falloff's push written `(1.0 + s_dragFalloff /
  3.0)` in its `run`; the reader refused it, "the text names s_dragFalloff, which nothing it holds declares",
  though `dragAt`, which the same run calls, reads that number.
- Cause: a step number is a #define of the cut text, which glsl_run.mjs puts in only where the text stands; a
  row's run is read apart from it.
- Missing: glsl_run.mjs reading a row's run through the defines its cut holds.
- Where: `scripts/mirrors/glsl_run.mjs`, the header of `scripts/mirrors/rows.mjs` (the habit).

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

### A law of the step written with structs and arrays of vectors, which no mirror reads (2026-12-10)
- Wanted / got: E17's moving pair as a `Pair` struct handed to `pairPull`, with its two holes in `vec3[2]`; the
  mirror rows could not read it, and the law was written again as functions of plain values.
- Cause: the GLSL reader of `pnpm test` reads arrays of floats and no struct, as its header says.
- Missing: structs and arrays of vectors in `scripts/mirrors/glsl_run.mjs`.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in its header); `pairPull`, `pairHoleAt` and `pairAt` of
  `src/lib/step_pair.ts`.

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

### Two mirrors the model of the card held and the card did not (2026-12-10)
- Wanted / got: `lab.mjs mirrors` on the RTX 3070 failed `traceSweep` and `neutronSeen`, which `pnpm test`
  held.
- Cause: near the star's rim the half-float table's rounding moves the place more on the card than in the
  model, which rounds a half float to nearest.
- Missing: what the card does to a half float (`table(.., { half })`), reproduced in the model.
- Where: `scripts/mirrors/glsl_run.mjs`, rows `traceSweep` and `neutronSeen`, `sendRayImage` in
  `particle_renderer.ts`.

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

### A law of a loop of the step, read in Node (2026-12-09)
- Wanted / got: a law running the sheet's loop frame after frame; the reader stops at `stepSheet`, which
  takes the `Stepped` struct.
- Missing: the reader reading a struct, so the space loop's motion can be held as the sheet's fall is.
- Where: `scripts/mirrors/glsl_run.mjs`, `scripts/laws/sheet_matter.mjs`.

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
