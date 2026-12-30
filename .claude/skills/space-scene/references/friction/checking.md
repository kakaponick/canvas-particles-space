# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node but the mirrors, the labs, stills read for numbers, the ends of sliders, newest first.

### Particles that answered the camera answered the frame's length (2026-12-30)
- Missing: a check that draws a scene at Frame Rate Cap 30, 60 and 0 and compares the pictures: Inertia 0 stepped a frame
  whole for months, and a drag of the camera, which lengthens frames, was read as the cause. Meanwhile set the three by
  hand before blaming the camera, and read `measure()`'s `field.distances` twice, some 30 s apart, for a stream that drains.
- Where: `stepSpace` (`src/lib/step_space.ts`), `scripts/laws/flight.mjs` ("keeps no speed goes the same way"), `docs/checks.md`.

### Seven stills of a camera's small steps, all the same bytes (2026-12-30)
- Missing: `shots.mjs` printing the film's `Adjusted` lines, and drawing a view as the page copied it (`view_clip.ts`: its settings unrounded
  and its `moment`), so two copied views are drawn from one line.
- Where: `.claude/skills/space-scene/scripts/shots.mjs` (the habit, in its header).

### A place of the Earth soft whatever its shader does (2026-12-30)
- Missing: `earth_pieces.py <place> seen`: each satellite's own picture of the day side by side over a box told in degrees, with
  the lines between their passes and how far aside each looked. The Nile's front was told by the smeared edge of a pass and
  cut by its seam, and three finds of the operator's went to the pass and the march before the map was held against its source.
- Where: `films/pictures/earth_pieces.py`, whose head keeps the habit (`passes`, `SEAMS`, `line`); `src/lib/globe_clouds_*.ts`.

### The live page's Earth judged under a moving hand, and by two texts of its shader (2026-12-30)
- Missing: `ui_page.mjs hand '<steps>'`: a wheel, a turn and a slide on the page with its scene, told frame by frame by the share
  of the picture left bare and the longest frame, for two checkouts in turn; and a shader's number tried from the line, with
  the page's own picture timed. A still at rest passes a picture that is torn while the camera goes.
- Where: `scripts/ui_page.mjs`, `src/lib/earth_pass.ts` (the operator found it: the Nile Delta preset at Zoom 7.39); the habit: a
  script in `scratch/` over `openUi` with `scene: true`, which reads the page's canvas after each frame in `requestAnimationFrame`.

### A film whose bytes part only from a cold start (2026-12-28)
- Missing: `space.mjs repeat <film> [--runs 10]`: the film drawn that many times, several at once, each by a browser whose
  driver has an empty shader cache, its frames' hashes compared, and for the first frame that parts the channel and the
  columns or rows it parts in. One warm run repeats itself where cold ones do not: the empty sky stood in stripes in
  films with a blast, and no check drew one twice cold.
- Where: `SPACE_FRAMES_TOLD` of `mcp/local_encoder.cjs`; the habit: each run its own `__GL_SHADER_DISK_CACHE_PATH`, with
  `SPACE_KEEP=0`, `SPACE_STREAM=0` and `SPACE_TURN_HELD=1`. A stage of the composite is then shown by its own band of
  the picture, all in one frame, since two runs may differ by the driver's state alone.

### Whole frames of two builds held to the same bytes (2026-12-28)
- Missing: `step_pair.mjs frames <dist> <dist> --set '<json>' ...`, a hash of the frame each build draws from one seed,
  scene by scene, each build read twice so a scene that does not repeat itself is told from one that changed. A change of
  what the strokes are read from (a buffer, an array) shows there alone: `same` reads the records before they are drawn.
- Where: `scripts/step_pair.mjs` (the habit, in its header).

### A picture whole on every pod and torn in the viewer's browser (2026-12-27)
- Missing: `space.mjs still --ways`, one frame by Vulkan and by Direct3D 11 from one build, with the count of pixels that
  part and a crop of the worst: pods draw by Vulkan alone, and a rounding that differs from pixel to pixel shows under
  Direct3D alone (the operator found it: the Open Cluster preset's sky at Zoom 11.8, stars in stripes).
- Where: `WAYS` in `mcp/space_mcp.mjs` (the habit beside it), `cubeHome` in `src/lib/composite_sky.ts`.

### A switch of the page's own drawn under a moving camera (2026-12-27)
- Missing: `space.mjs still --device '<json>' --moving '<json>'`: a still of the page with its device's settings
  (`DEVICE_SETTING_KEYS`, which no film takes) while a camera key moves by a step a frame, beside the same pose stood
  still in, and the mean gap between the two.
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `src/store/settings_persistence.ts`; the habit: a page of your own
  that hands `createScene` its `SceneInput` (`docs/scene/light.md`, "A trail without the camera's motion is drawn anew").

### A body looked at over its whole turn (2026-12-26)
- Missing: `space.mjs turn <film> <key> <from> <to>`: a still a step on one sheet, for two builds side by side, from each
  distance the shader takes another way at and from within the body, and the picture's change from frame to frame over
  the angle, its own shift taken off, with the angle of the greatest named. A
  shader that goes from one law to another over a few degrees passes every still on either side of them, and so does a
  pattern laid by the ray, which slides over the body at every turn (the operator found it: the Supernova Remnant
  preset's haze over its lace).
- Where: `.claude/skills/space-scene/scripts/space.mjs`; the habit: `docs/scene/galaxy.md`, "Checked" under "Its gas is read
  at the pixel": one film with `"linear"` on the angle's key, its stills by `preview`, its frames compared.

### A shader every pod builds and Direct3D refuses (2026-12-26)
- Missing: a landing told what Direct3D's compiler says of each program that moved: `lab.mjs shaders` builds them by
  Vulkan, and the viewer meets the refusal as a lost context.
- Where: `scripts/lab.mjs` (the habit, in its header at `hlsl`), `scripts/land_owes.mjs`; the operator found it: the
  Supernova Remnant preset.

### Clouds fitted to a photograph whose light had been pressed on the way (2026-12-26)
- Missing: `photo_match.mjs` telling how a photograph was developed, from its own XMP (`crs:Highlights2012`, the lens's
  profile, the white), before its light is matched.
- Where: `scripts/photo_match.mjs`; `films/pictures/pacific/state.py` (`surfaces`), which reads thickness between bare sea
  and the lightest sheets; the habit in `docs/film_rules/frame.md`, "The clouds' maps are measured, never painted".

### A film's globe that builds and draws the wrong thing (2026-12-26)
- Missing: the globe's programs among those `lab.mjs shaders` builds, and a line of lint that names a fragment shader
  which hashes whole numbers without `precision highp int`. The sea's wind came out one number everywhere on the card and
  right in Node (`readGlsl`), and only a still with the noise turned up seven times showed it.
- Where: `src/lib/globe_shader.ts`, `scripts/lab/shaders.js`, `scripts/mirrors/glsl_run.mjs`; the habit:
  `docs/film_rules/frame.md`, "The globe's shaders are built by its first frame alone".

### A pass of its own drawn, timed and read back without the page (2026-12-26)
- Missing: `lab.mjs pass <module>`, a page that makes one pass from its start and create functions, draws a list of its
  numbers to stills, times them, compares two checkouts in one turn, sweeps a number to where the picture stops and
  reads a texture's means.
- Where: `scripts/lab.mjs`, `src/lib/galaxy_pass.ts`; the habit: a term said to average 1 is read off the card before
  its comment is written.

### A cluster's arrangement chosen over trial stills (2026-12-26)
- Missing: `space.mjs stars <film>` over seeds: for each `clusterSeed` where its brightest stars stand on the frame, their
  light and heat, ranked by how evenly they fill it, so a still is drawn of the few that serve.
- Where: `src/lib/star_cluster_shaders.ts`; the habit: star-cluster.md, `clusterSeed`.

### A hash of cells that another card would draw otherwise (2026-12-26)
- Missing: `lab.mjs hash <function>`, a GLSL hash run over whole faces of cells for stars in rows and for how far another
  rounding moves its draws, on the card and in Node.
- Where: `hash33` of `src/lib/composite_sky.ts`; the habit: a draw's inputs are mixed by whole numbers alone, and a draw
  is never made another by a factor and `fract` (a fraction of 0.006 times 91 is a new number), it is hashed again.

### A lone star aimed at through trial stills (2026-12-26)
- Missing: `measure({ stars: n })` or `space.mjs stars <film>`, the photographed sky's brightest stars with the Orbit Angle
  and Elevation that bring each to a place of the frame.
- Where: `photographedSky` in `src/lib/composite_sky.ts`; the habit: its hash and its cells run in Node, the light by rank
  sorted, the camera's turn (`cameraTurn`) searched over whole degrees.

### A change's stills at a dozen angles, before and after (2026-12-23)
- Missing: `space.mjs still` and `preview` holding one turn for all the films of a call: each film asks for its own,
  so ten stills of two builds wait in the queue twenty times.
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `mcp/space_mcp.mjs`; the habit: one film of a second a
  setup, its cameras and knobs held (`"hold"`), drawn as one contact sheet a build (`SPACE_DIST=<dist>`,
  `space.mjs preview <film> <out.jpg> 0.9,1.9,...`), a full still only of the setups that differ.

### A sky's look chosen with no turn of the card (2026-12-23)
- Missing: a command that draws a full-screen pass's GLSL in Node, over the machine's cores, as `glsl_run.mjs` runs a
  function of it: the nebula's look was found on a second text of its shader written in JavaScript, some 40 s a sheet
  of nine, while the card's queue stood at an hour.
- Where: `scripts/mirrors/glsl_run.mjs`, `src/lib/nebula.ts`; the habit: the passes' numbers (`layNebulaShell`,
  `gasWidth`) bundled with esbuild and the shader's functions written after them line by line, their noise held
  against `readGlsl`'s before a picture is believed.

### A preset's stills read at one window shape and one moment (2026-12-16)
- Missing: a still command that shoots a preset at the window shapes the operator uses (16:9 and 2.45:1) and
  at several moments after it is applied, so a cut the frame's edge or a passing moment hides is seen: a sphere
  matter ends at showed as a crescent at 80 radii on 16:9 and only past 130 at 2.45:1.
- Where: `.claude/skills/space-scene/scripts/space.mjs`; the habit: read a cut's place off the camera's distance
  for the widest frame; `measure({ light })` tells the layer a dark patch lies in (front or behind the holes)
  before a cause is guessed.

### A stroke cut where the straight line put it, found in a still (2026-12-16)
- Missing: a law that runs the step's seenStroke and stroke on a field's records in Node (as the mirror rows run one
  function), so a stroke cut, culled or shifted out of order fails a law rather than a still read by eye: a shrinking
  space's field stood in a rectangle 0.46 of the frame at Expansion -1 for a landing and a review.
- Where: `src/lib/step_seen.ts`, `src/lib/step_stroke.ts`, `scripts/mirrors/glsl_run.mjs`; the habit: a still at the
  slider's ends, cropped and enlarged, read for a straight edge the scene's matter has no reason for.

### Stills of a change while the film server's previews were down (2026-12-15)
- Missing: `space.mjs still --dist <dist> --set '<json>' --seed <n>`, a build's page in a profile kept warm, and
  `measure({ list })` handing the records a region's strokes come from (their ends, light and delays).
- Where: `.claude/skills/space-scene/scripts/space.mjs`, `measureField` in `src/lib/scene_measure.ts`. The habit:
  a stroke's factors are read by a scratch build that writes them into slots of the picture's record no frame reads back
  (deposit, heat; never lightLeft, the next frame's seed), that buffer (`view` of `field_feedback.ts`) kept on
  globalThis as `read` keeps the matter's, a page driven by `openBrowser` of `scripts/chrome.mjs` under `getReady` and `takeTurn`.

### A still's defect traced to its particles by variant builds (2026-12-13)
- Missing: `lab.mjs step --records` on the page's own camera and tables (it binds a stand-in for the light time's
  table and stands the camera at rest), so a still's region can be read back as records: delays, ends, NaN.
- Where: `scripts/lab/step.js`; the habit meanwhile: sweep the GLSL's function over every place a body can
  stand, beside the camera and behind it included, against the same line solved exactly, before the first still.

### A draw WebGL refused bisected as a wrong slice (2026-12-13)
- Missing: the refused draw named, and `lab.mjs`'s stills reading the error at all. A preview's `Picture:` tells the
  error and its frame, not the draw.
- Where: `drawOrbits` in `src/lib/particle_renderer.ts`; the habit, docs/render.md's rule of integer attributes,
  and `Picture:` read for a refused call before a still is bisected.

### The sheet search's misses listed only by an hour-and-a-half survey (2026-12-13)
- Missing: a kept survey of master's search and front (the `apart` texels with their seeds, `--keep`) beside the
  repository, read by a change of the search alone, so a search is held against the front in the search's minutes.
- Where: `scripts/lab/sheet.mjs` (`--keep`, `apart`); F42's line under "Not run" in `docs/physics_plan.md`.

### A fall's size near a pair's horizon read by a script of one's own (2026-12-13)
- Missing: `lab.mjs` (or a law's helper) that runs one body's fall on the step's model beside the hole's own
  geodesic and prints, a frame at a time, its place in pixels and its 8-bit level over Redshift, Beaming, Exposure
  and Ray Image, round a still, a spinning or a moving hole of a pair (round a moving pair each eighth of a frame
  is a scene of its own, a model for each, and the geodesic is the hole's own boosted,
  t = gamma (t' + beta . x' / c)).
- Where: `stepModel` in `scripts/laws/step_model.mjs`, `climbedAt` and `motionShift` in `src/lib/step_light.ts`.

### A lab scene that did not come up, the shader's error found by another command (2026-12-13)
- Missing: `scene.ready` and `readout()` handing back the program that failed and its driver's log.
- Where: scripts/lab/units.js (the habit in its error: `lab.mjs hlsl --only <program>` before a lab's turn),
  scripts/lab/disc.js, scripts/lab/seek.js, `ready` in scene.ts, `readout` in scene_api.ts (the habit in scripts/measure.mjs).

### A reference ray that never met a spinning horizon, and a front an hour deep (2026-12-13)
- Missing: a bound on the reference front's halvings that closes: by the winding (light that has gone round a
  hole by an angle is that much later), or the search's light vouched and handed in for every texel. `--beyond`'s
  bound rises some 1 r_s / c a halving along a photon sphere while the rays double, and a texel no light is known
  for keeps every triangle by it open.
- Where: `scripts/lab/sheet_front.mjs` (the habits, in its march: light 16 r_s / c within 1.5 horizons, or past a
  million a step, is the hole's; and a triangle's crossings made together light the row even where its rays part
  later), `node scripts/lab.mjs sheet --deep --beyond`, F42's line under "Not run" in docs/physics_plan.md.

### The defaults' bytes moved by a path they never run (2026-12-13)
- Missing: `step_pair.mjs same` taking several texts in one turn (`same <a> <b> ...`), so the parts of a change are
  told apart in one run.
- Where: `docs/checks.md`, "A path the defaults do not run keeps their bytes" (the habit); `scripts/step_pair.mjs`.

### The model stepped a step a call is run again at every landing (2026-12-24)
- Missing: a method of the step's model that carries births each to an age of its own, kept by its numbers as `run` is
  (`keptWork`): three laws of birth.mjs step it a step a call with `born`, some
  650 s of the processor of the 2 100 a change of the scene still runs.
- Where: `scripts/laws/step_model.mjs` (`runUntilBorn` beside it), `stationaryPart` in `scripts/laws/birth.mjs`.

### One case of a law profiled by a script of one's own (2026-12-13)
- Missing: `laws.mjs --case <k> <words>`, one case in this process under the profiler, its self time by function; and
  `stepFlight` making no closure a piece.
- Where: `scripts/laws.mjs`, `scripts/laws/step_model.mjs`.

### Eleven field laws measured through words that name one law (2026-12-13)
- Missing: several phrases a run (`laws.mjs <words> --or <words>`); a law's chance read in its cases' processes
  (read in its join, one process, the passes' law on the pair's metric took 15 578 s where it takes 680).
- Where: `scripts/laws.mjs`'s words, `SPACE_LAW_CHANCE` in `scripts/laws/chance.mjs`.

### A bound read over a law's cases that stopped at its first number out (2026-12-13)
- Missing: a way to run one law through every number (`node scripts/laws.mjs --through "<words>"`), printing
  each line out and in, so a bar is read off every case at once.
- Where: `scripts/laws.mjs` (the habit, under "Writing one": a bar read off a law's cases before it is written
  is printed by a log run once and taken out).

### A number off one module before its law (2026-12-12)
- Missing: a door to call one export of the laws' bundle from the shell (`node scripts/laws.mjs --eval
  'm.companion.orbitFloor(1, 1, 0, 0)'`); `node --experimental-strip-types` stops at an import that names no
  extension.
- Where: `scripts/laws.mjs` (the habit, under "Writing one").

### Eight laws' numbers read before and after a change by a loop of the shell (2026-12-12)
- Missing: `node scripts/laws.mjs --against <tree> <words>...`, several phrases in one run, each law run on both
  trees and its lines compared, the seconds left out, a law that moved named with its lines side by side.
- Where: `scripts/laws.mjs` (the habit, in its header's "Writing one").

### Six seeds of the step's model that drew one past (2026-12-12)
- Missing: a law that a model's draws at the seeds a law adds are apart, so a bar of the seeds' noise stands on as
  many samples (read once by hand: 32 seeds' counts in some 40 bins, the next seed's correlated -0.036, the
  -1/31 a mean taken out of 32 leaves, their spread 0.85 to 1.15 times a multinomial's).
- Where: `run`'s `redrawSpan` in `scripts/laws/step_model.mjs` (the habit, in its comment: a draw the card seeds is
  seeded so in the model), `fieldPassed` in `scripts/laws/birth.mjs`.

### A past round a pair spinning at 0.9 under Orbital Force 40 that met no horizon (2026-12-12)
- Missing: the model telling how many of a past's births met a horizon before a law's cap of steps ran out, so a
  case that never reaches one says so in its first minute.
- Where: `stepModel` in `scripts/laws/step_model.mjs` (its `space` reading, gamma v against space's own observer);
  the law "keeps its momentum as the pair sets off" of `scripts/laws/birth.mjs` (the habit, in its comment: a
  spinning pair's case falls from the far end).

### A star's speed against light read from place to place (2026-12-12)
- Missing: `measure().stars` giving each star's speed against the world's light (its velocity at its clock's
  pace, Orbit Speed times), so a check reads it at the moment and needs no difference of rows.
- Where: `measureStars` in `src/lib/scene_measure.ts`; the habit (a star born this frame begins its stretch at
  itself, and has no speed from the last) in the law "No star moves at or past light" of `scripts/laws/stars.mjs`.

### A march's error and cost per share, worked out by a scratch harness (2026-12-12)
- Missing: `node scripts/lab.mjs march <row words> --share <s>` printing, for each of a row's inputs, the steps
  a ray takes and its gap at the card's share and at a finer one, and the reference against twice as fine, so a
  stride rule is weighed and an unconverged reference told before a bench; and `--page '<json>'`, the frame the
  page lays under those settings in place of a row's, with the pulls a ray, those of a warp's slowest lane and
  the limit each step was held by.
- Where: `scripts/lab.mjs`, `scripts/mirrors/rows.mjs` (the habit, beside `MOVING_FINE` in
  `src/lib/blast_echo_moving.ts`: a reference is run at twice its fineness on the inputs it is added for); the
  page's frame and the coarse grid's read, in the law "The coarse grid of the camera's rays" of
  `scripts/laws/echo.mjs`.

### The debris of one tearing read on the page (2026-12-12)
- Missing: the debris read by its tearing (`burstSeed`), so a crowd of stars gives each tearing's numbers;
  `measure().field.debris` reads every particle of the kind debris, whichever star it came from.
- Where: `debrisOf` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`; the habit (one star on a tight orbit,
  the first row with debris) in docs/scene/orbiting_stars.md, "A star loses to a pass".

### A law run that printed nothing for ten minutes (2026-12-12)
- Missing: the runner names the subject it is entering once a minute has passed, as it names a law.
- Where: `scripts/laws.mjs` (the habit, in its header: `node scripts/laws.mjs "no such law"` times the entering
  alone, before a long run).

### A uniform a line program is sent in one of its draws, 0 in the other (2026-12-12)
- Missing: a law over the stand-in's calls that every uniform a program declares is sent before each of its
  draws, every branch of the draw taken.
- Where: `drawFlows` and `sendSides` in `src/lib/particle_renderer.ts`; `node scripts/lab.mjs disc` (the habit: a
  uniform added to the line programs is run through `lab.mjs disc` before the bench).

### A reference march stepped by the distance alone (2026-12-11)
- Missing: a march's laws printing their own convergence, the gap at the step beside the gap at half of it, so a
  field that outruns the step names itself.
- Where: `src/lib/blast_echo_moving.ts` (`MOVING_FINE`), `scripts/laws/echo.mjs`.

### A scene the change never runs read apart by `step_pair.mjs same` (2026-12-11)
- Missing: `step_pair.mjs same` telling a compile's rounding from a law's change, the text before with the new
  functions joined but never called, read against the text before.
- Where: `scripts/step_pair.mjs`, docs/checks.md ("The text of the field's step").

### The past's program held to the same bytes (2026-12-11)
- Missing: `step_pair.mjs same` taking the past's program too (`--past <steps>`), the page's past drawn by both
  texts at once; `same` runs the frame's two programs alone.
- Where: `scripts/step_pair.mjs`, `scripts/lab.mjs` (`step --steps`; a ring run without `--collisions 0` compares
  two texts that run the same branch), docs/checks.md (the habit, beside `same`).

### The step's model run on one scene from a shell (2026-12-11)
- Missing: `node scripts/lab.mjs model --set '<json>' [--frames] [--fine]`, the step's model on a scene's first
  particles frame by frame, printing the fastest each `--every` steps and each body that passes a speed, with its
  distances from the holes in r_s and its history, and `--fine` to tell the pieces' share from the law's;
  `--cycles <births>`, far-end births' cycles beside the main thread's carry (`streamCarry`) at the same fine;
  `--float`, the record's place rounded to a 32-bit float between frames, as the card keeps it; and `--past`,
  the newborn's past in its frames (`SETTLE_SCALE`), naming the first particles it never made anew. Written as a
  throwaway five times.
- Where: `scripts/laws/step_model.mjs` (the habit, in its header), `scripts/laws/stand_in.mjs`, `scripts/lab.mjs`.

### The step's model of the sheet stood behind the step's text (2026-12-11)
- Missing: a law that steps the same records a frame by `sheetFall`'s text (`readGlsl`, as
  `scripts/laws/sheet_matter.mjs` reads it) and by the model's `stepSheet`, the two ending at one place.
- Where: `scripts/laws/step_model.mjs` (it reads `SHEET_STEPS`, `SHEET_PIECE` and `SHEET_ROOM` from the
  step's text), `scripts/laws/sheet_matter.mjs`.

### A setting named by the step's word, taken by the laws' stand-in without a word (2026-12-11)
- Missing: `sceneOf` refusing a key the page's store does not hold (`farClock` for `gravityFarClock` ran at 1).
- Where: `scripts/laws/stand_in.mjs` (the habit, in its header).

### A pass's uniforms sent to names its text does not hold (2026-12-11)
- Missing: a law over the stand-in's scenes that every place the renderer asks a program for is a uniform that
  program's text names (the stand-in keeping each program's sources), which would hold `getUniform` and
  `rowUniforms` as `getUniforms`' type holds its own prefix. WebGL takes a value for a null place in silence.
- Where: `src/lib/gl_uniforms.ts` (the habit: `getUniforms` refuses a name with its `u_`),
  `scripts/laws/stand_in.mjs`, `scripts/laws/echo.mjs` (the sheet pass's own law).

### A ring's two sides compared on a still (2026-12-11)
- Missing: `space.mjs still` printing the light of boxes it is handed, mirrored about the hole, in linear light.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: the film server's ffmpeg,
  `crop` before `signalstats`; `ffmpeg` is on no PATH).

### A line's image held by a law of its area, its joints seen only on a still (2026-12-11)
- Missing: a `lab.mjs` command that draws a line program's pieces on the card from made-up ends and a map
  and reads back what they cover against the shape their law gives, as `lab.mjs disc` reads the map. A law runs
  a vertex shader's function, never a draw, so it says nothing of how two pieces meet.
- Where: `scripts/lab.mjs`; `docs/checks.md` (the habit, beside the mirrors); `pieceCorner` in
  `src/lib/line_shaders.ts`.

### The step on the card held against its model in Node by a comparer written for it (2026-12-11)
- Missing: `lab.mjs step --records --model`, the model run on the same records and settings, the two side by
  side with how far apart, from the floats themselves (the model refuses a body outside both holes' reaches, so
  it is handed only the records inside them).
- Where: `scripts/lab.mjs` (the habit, in its header), `scripts/lab/step.js`, `scripts/laws/step_model.mjs`.

### A law held at a knob's default while its slider reached three times as far (2026-12-10)
- Missing: a law's points drawn from its knob's whole range (the spec's ends), so a law of a knob covers what
  the slider reaches.
- Where: `scripts/laws/rays.mjs` (its points run to 10 000 r_s); `docs/checks.md` (the habit: a law's
  points reach its slider's ends).

### A new law shown failing on the code before the change (2026-12-10)
- Missing: `node scripts/laws.mjs --at <commit> <words>`, a law of this checkout run on another commit's
  modules, where their exports still meet it.
- Where: `scripts/laws.mjs`.

### A Kerr reference stepped in Boyer-Lindquist coordinates cannot cross the axis (2026-12-10)
- Missing: a reference in Kerr-Schild's Cartesian coordinates, which have no axis.
- Where: `echoKerrTraced` in `src/lib/blast_echo.ts` (its step is held to a share of a radian in either angle),
  `echoKerrInputs` in `scripts/mirrors/rows.mjs` (the habit: pixels a tenth of a radian off the axis's ways).

### A placing judged wrong against the step's model where the model's pieces miss the law (2026-12-10)
- Missing: the model saying, for a scene, whether its pieces have come to the law's (`fine` 1 and 4 side by
  side).
- Where: `scripts/laws/step_model.mjs` (the habit, in its header), `scripts/laws/birth.mjs` ("Under Orbital
  Force with no flight").

### Bodies the step's model holds on a balance the card's rounding leaves (2026-12-10)
- Missing: a float mode of the model (`Math.fround` where the step writes a record) that rounds as the card.
- Where: `scripts/laws/step_model.mjs` (its header, Expansion); `scripts/laws/birth.mjs`, "Where space grows or
  shrinks".

### A gate's open side that no scene of the gate check shows (2026-12-10)
- Missing: entries in `SCENES` for the keys whose open side shows nothing in a 3 s still (the title's, the
  field lines', matter on the sheet, the companion's slow knobs, a blast's remnant): a clock set, the camera
  turned.
- Where: `scripts/gates.mjs` (`OPEN`, `OPEN_WITH`, `SCENES`).

### A tracer placed by the laws' stand-in, drawn by a film that kept the slider's steps (2026-12-10)
- Missing: `frameOf` refusing, or taking to the step, a value off a slider's grid.
- Where: `scripts/laws/stand_in.mjs` (the habit, in its header); `blackHoleY`, `companionDistance`, `gridCell`.

### A circle's rate on the card read off one line in twenty (2026-12-09)
- Missing: `lab.mjs step` printing the angle each particle has turned since its first line.
- Where: `step` in `scripts/lab.mjs` (the habit, "Reading step"), `scripts/lab/step.js`.

### A new stamp that compiled clean and drew a black field (2026-12-09)
- Missing: a `lab.mjs` command that draws the stamp and the fade on the card and refuses a NaN or an
  infinity (`light.mjs`'s header reads it meanwhile); `lab.mjs shaders` only compiles, and the mirrors' GLSL
  reader divides exactly.
- Where: `discArea` in `src/lib/stroke_shaders.ts`; `readLight` in `src/lib/particle_renderer.ts`.

### A published table held as a law's truth, toward an extremal hole (2026-12-09)
- Missing: a second converged source near extremality (Cook and Zalutskiy 2014, the `qnm` package); Berti,
  Cardoso and Starinets' tables part from the converged solver past spin 0.95.
- Where: `SOLVED` in `scripts/laws/ringing.mjs`, `scripts/ringdown/leaver.mjs`.

### A particle the bottom took, read as one flung out (2026-12-09)
- Missing: the lab saying that a record's particle was made anew.
- Where: `--records` in `scripts/lab/step.js` (the habit, in `scripts/lab.mjs`'s "Reading step").

### The lab's step refused every draw once a 3D texture joined the step (2026-12-09)
- Missing: the page binding every sampler the program declares (`getActiveUniform`), so a new sampler of
  the step needs no line in the lab.
- Where: `stepField` in `scripts/lab/step.js`, `src/lib/texture_units.ts`.

### Which particles a share of measure() counts (2026-12-08)
- Missing: `measure({ list: '<what>' })` handing the records it counts.
- Where: `measureField` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`.

### A number added to the middle of stepOrbiters' list broke its law's call without a word (2026-12-08)
- Missing: `stepOrbiters` taking its numbers by name, or the laws checked by tsc.
- Where: `stepOrbiters` in `src/lib/orbiters.ts`; `createStar` in `scripts/laws/stars.mjs`.

### Finding every copy of a constant before it got one home (2026-12-08)
- Missing: a check of `pnpm lint` refusing the numbers of `units.ts`, in their other forms (an inverse, a
  fraction of roots, a square inside a root), elsewhere in `src/lib`.
- Where: `src/lib/units.ts` (its header gives the grep meanwhile).
