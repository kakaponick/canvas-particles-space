# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node, the labs, stills read for numbers, the ends of sliders, newest first.

### `pnpm test` owed again by each rebase while master moved under it (2026-12-11)
- Wanted / got: B6 landed after five rebases in an afternoon (D4, F1, E18, F5, E26); each owed the whole `pnpm test` again,
  1 045 to 1 181 s of one process, and master moved during each run.
- Missing: a run of the laws a rebase's incoming files can move (the subjects whose bundled modules changed), so a
  rebase that brings files no law of the change reads owes minutes, not the whole suite.
- Where: `SUBJECTS` and `MODULES` in `scripts/laws.mjs`, CLAUDE.md's "After a rebase on a master that moved"; the
  habit in `docs/checks.md` ("`pnpm test` holds the laws of the main thread").

### A ring's two sides compared on a still (2026-12-11)
- Wanted / got: F5's bar, the traced disc's ring brighter on its approaching side; at the Traced Disc preset the
  disc and the ring are white to the eye, so the still was redrawn at Grade Exposure -2 and its pixels scanned
  row by row in PowerShell (left limb 45.7, right 38.1 of 255); `ffmpeg` is on no PATH here.
- Missing: `space.mjs still` printing the light of boxes it is handed, mirrored about the hole, in linear light.
- Where: the header of `.claude/skills/space-scene/scripts/space.mjs` (the habit: the film server's ffmpeg,
  `crop` before `signalstats`).

### The step on the card held against its model in Node by a comparer written for it (2026-12-11)
- Wanted / got: E23's stream's turn on the card against `step_model.mjs`; `lab.mjs step --records` prints the
  card's records alone, so a throwaway law laying the lab's settings into the model was written, and it found the
  card 1e-4 off where master's step held 1e-6: the card's sine of a piece's small angle. A follow-up read a
  place 1.3e-5 off, the seven digits a record prints.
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

### A law run that stops at the first broken law hid the next one (2026-12-10)
- Wanted / got: every law F12's change to the sheet's fall broke; `node scripts/laws.mjs sheet` printed the
  first broken law and stopped, and a later one, a plunge's energy, read as holding until the first was fixed.
- Missing: a word of `scripts/laws.mjs` that runs every law the words name and lists each broken one.
- Where: `scripts/laws.mjs` (its header gives the habit meanwhile: run the words of each later law alone).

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

### Every law a change of units moved, seen one a run (2026-12-09)
- Wanted / got: the laws a change of Base Speed's unit moved, to convert in one pass; `pnpm test` stops at
  the first BROKEN.
- Missing: `node scripts/laws.mjs --all`, every law run and the broken listed at the end.
- Where: `scripts/laws.mjs`.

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

### A law counted in spans of the newborn's past grew with the past and ran for hours (2026-12-10)
- Wanted / got: `pnpm test` after a longer past under Orbital Force (E13h); E21's law ran 128 spans of it,
  now 1 024 falls each with no flight, and the suite hit a 90-minute timeout with no word of which law.
- Habit: a law that runs many spans fixes its span on the scene it was written for (here the past with no
  swirl), so a change of the past leaves its length alone.
- Missing: `scripts/laws.mjs` naming the law it is in while a law runs past a minute.
- Where: `scripts/laws.mjs`; `fastestOver` in `scripts/laws/flight.mjs`.
