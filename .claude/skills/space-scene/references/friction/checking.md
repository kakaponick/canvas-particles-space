# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node, the labs, stills read for numbers, the ends of sliders, newest first.

### A gate's open side that no scene of the gate check shows (2026-12-10)
- Wanted / got: every gate of the specs held by `scripts/gates.mjs` both ways (C3). The shut side, the one
  `inert` is told from, holds for all of them after 22 gates the picture refuted were corrected (Gravity
  Reach, Inertia, Far Clock, Relativity, Orbital Force and Spin Tilt act with Gravity 0 or no spin, the
  ring's side colours tint the field, Field at Hole and Sky Centre move the sky, Star Density stops no
  star, Blast Birth acts at Blast 0). The open side showed nothing for over a hundred keys, nearly all gated
  before C3: the title's (its light front and exit need the Blast Clock and the Leave clock), the shape's
  (fixed: it needed words in Shape A), the jets' and the field lines' (the jets' tables), matter on the
  sheet, the companion's slow knobs, a blast's remnant.
- Cause: a 3 s still at 640x360 of one scene per gate shows only what that scene lights by its second
  second; what needs a clock, a table or minutes does not draw there.
- Now: read `--json`'s open verdicts as "not shown", not "inert"; the shut side is what an agent is told.
  Still missing: entries in `SCENES` of `scripts/gates.mjs` for those keys (a clock set, the camera turned,
  the jets' tables waited for), so the open side holds them too.
- Where: `scripts/gates.mjs` (`OPEN`, `OPEN_WITH`, `SCENES`).

### A tracer placed by the laws' stand-in, drawn by a film that kept the slider's steps (2026-12-10)
- Wanted / got: D6's tracer, the second hole on a crossing of the Lensed Grid 36 degrees off the axis,
  placed by `frameOf` (`scripts/laws/stand_in.mjs`) at Position Y 0.755; the still put the hole 4.9 pixels
  lower, its shadow's edges read 3 to 4 pixels off on opposite sides and its ring as two lit lines either
  side of where the ray puts it, which read as an error of the change.
- Cause: a film's settings are taken to the slider's step (Position Y's 0.01, 0.755 to 0.76), and the
  stand-in takes a number as it is handed. The grid's line then passed 5 pixels off the point behind the
  hole, and a line off that point images as two arcs either side of the ring.
- Now: a tracer's settings are values on their sliders' steps (`describe` gives each step) before the
  stand-in places anything by them; on them the shadow and the ring each read within 0.72 pixels. Still
  missing: `frameOf` refusing, or taking to the step, a value off a slider's grid, as a film does.
- Where: `scripts/laws/stand_in.mjs`; `blackHoleY`, `companionDistance`, `gridCell`.

### Two mirrors the model of the card held and the card did not (2026-12-10)
- Wanted / got: `lab.mjs mirrors` on the RTX 3070 failed `traceSweep` (0.0295 rad at a ray just outside
  the shadow from 100 000 r_s) and `neutronSeen` (0.0129 at 0.9997 of the star's rim), both of which
  `pnpm test` held; docs/scene.md said the card gave the model's 0.0054 for the second.
- Cause: the model took the card's `sin` and `cos` as JavaScript's rounded to a float, good to a share of
  the number; a card's are good to some 1e-7 whatever the angle (`sin(1e-7)` is 0, `sin(2.65e-5)` 0.36%
  short), which the sweep took the impact parameter from. D2's far camera brought the small angle into
  use, but the row's inputs had it before. The neutron star's place failed at 5bec84b3 too, the commit
  that wrote the card's number down: near the rim, where the place moves the image least, the half-float
  table's rounding moved it more on the card than in the model, which rounds a half float to nearest.
- Now: the model cuts `sin` and `cos` toward 0 to a whole 2^-23 (`sinCos` in `glsl_run.mjs`) and fails the
  old sweep there (0.010); the shader takes a ray's angle as its sine and cosine from lengths, and Ray
  Image's table is 32-bit floats. A number said of the card is read off `lab.mjs mirrors` in the commit that
  says it. Still missing: what the card does to a half float (`table(.., { half })`), which the model does
  not reproduce; a row whose function inverts a flat stretch of a half-float table is read on the card.
- Where: `scripts/mirrors/glsl_run.mjs`, rows `traceSweep` and `neutronSeen`, `traceSweep` in
  `composite_lens.ts`, `sendRayImage` in `particle_renderer.ts`.

### Stills of a change drawn from the build before it (2026-12-09)
- Wanted / got: stills of D1's lab film, where a blast's light front, the sheet's photons and a ringing
  hole's wave cross 10 radii of the hole together at its second 2.0; the front stood at 11.6 radii with the
  lens off, while the scene on the stand-in (`sceneOf` with the film's settings) handed the composite 10.0.
- Cause: `space.mjs preview` and `still` draw the `dist/` the checkout last built, an hour older than the
  change to the blast; that build's law, the front at the frame's far corner in Light Crossing's seconds,
  puts it at 0.25 s × 1 503 px = 376 px, the 11.6 radii seen. The live screen (`screen.mjs live`, served
  from the source) showed the new law meanwhile, and nothing tells which build a still was drawn from.
- Now: `pnpm build` before the first still of a change, and a still that disagrees with a law of
  `pnpm test` is redrawn from a fresh build before anything else is suspected. Still missing: `space.mjs`
  printing the time of the `dist/` it draws and saying so when `src/` is newer.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (`preview`, `still`), `dist/`.

### Every law a change of units moved, seen one a run (2026-12-09)
- Wanted / got: the laws a change of Base Speed's unit moved, to convert them in one pass; `pnpm test`
  stops at the first broken law and prints none after it, so each run named one.
- Cause: `scripts/laws.mjs` ends the run (`process.exit(1)`) at the first BROKEN; a waiting law's tally
  goes on, a law's does not.
- Now: a throwaway copy of the runner whose laws' tallies go on (`createTally(true)`), deleted after the
  run. Still missing: `node scripts/laws.mjs --all`, every law run and the broken listed at the end.
- Where: `scripts/laws.mjs`.

### White points read where the picture was already near white (2026-12-09)
- Wanted / got: each brightness's white point, the least value at which its brightest place turns white,
  bisected on 1080p stills where they differ from one without it. On F2's light, whose stream already lies
  near white, a speck of the effect tipped those pixels: thirteen white points came out three times too low,
  Light Power's at 0.02. Five never whitened (Skim Light, Flow Light, Star Flare and its sides, whose ring
  holds its energy in a byte, and Cluster Light, which adds galaxies and not their light), and Core Deep Red
  hid in the shadow, where the supernova's centre stands.
- Cause: a mask of what moved counts the pixels under the effect that were bright before it.
- Now: read a white point only where the picture without the effect is under half white in every channel,
  its own place (the rule over the brightnesses in `simulation_specs.ts`); bisect the knob only after a
  still shows its light, at the moment a scan of its clock finds brightest; a light that cannot whiten ends
  where the picture stops. A series holds the machine's turn in blocks of minutes, or every still waits
  behind each other agent's measurement.
- Where: the `Ends:` comments of the brightnesses in `src/lib/simulation_specs.ts`, `scripts/turn.mjs`.

### A circle's rate on the card read off one line in twenty (2026-12-09)
- Wanted / got: how fast Kerr's circle on the sheet goes round on the card, at Far Clock 0 and 1, from
  `lab.mjs step --sheet --records ... --every 20` (and `--every 40`); the angles of its lines said 1.2 and 1.5
  degrees a step, eight to sixteen times short of Kerr's rates and faster by the far camera's clock than by
  the body's own, which nature has the other way round.
- Cause: the circle goes round 19.2 degrees a step by its own clock and 10.5 by a far camera's, more than a
  turn between two lines, and an angle read off a place is the angle modulo a turn.
- Now: read a line every step, or unwrap each line's angle by the rate the law expects (as the law
  `circleRun` in scripts/laws/sheet_matter.mjs does), before a rate is taken from `lab.mjs step`. Still
  missing: `lab.mjs step` printing the angle each particle has turned about the hole since its first line.
- Where: `scripts/lab.mjs` (`step`), `scripts/lab/step.js`.

### The main thread's arithmetic checked through the card's floats (2026-12-09)
- Wanted / got: each newborn E13's fall places, held against a direct quadrature of its fall; read off the
  records the scene sends the card, the time since each one's birth came within 3.4 roundings of its place
  in floats, which read as exact, and the speed within 1%. Called in doubles the same module was 3e-7 of a
  fall off with the hole aside: three nodes across a narrow piece of heights, where nine read 1e-11.
- Cause: a record is 32-bit floats, a few parts in 10^8 of a place a thousand units out, and as a time
  that is a frame for a body just made anew at the far end, whose speed is all but nothing.
- Now: a law of the main thread's arithmetic calls its function in doubles (a `Float64Array` handed where
  the scene hands the staging's floats: `placeNewborn` in `scripts/laws/birth.mjs`), and reads the card's
  floats only for what the card itself is handed.
- Where: `src/lib/newborn_fall.ts`, `send` in `src/lib/field_feedback.ts`.

### A new stamp that compiled clean and drew a black field (2026-12-09)
- Wanted / got: F2's stamp, light that adds, on the operator's screen beside master; got a black field
  there and in the stills, and `space.measure({ light: true })` read NaN, after `lab.mjs shaders` built
  every program and `pnpm test` held every law.
- Cause: the stamp's disc strip area takes `asin(u / r)` with u held within [-r, r]. Direct3D divides by a
  reciprocal, so r / r comes out a hair over 1 and asin gives NaN; a trail in half floats keeps a NaN for
  ever (NaN times what a fade keeps is NaN), and the composite reads it as black. `lab.mjs shaders` only
  compiles, and the GLSL reader of the mirrors rounds a division exactly, so neither runs into it.
- Now: hold a ratio that feeds asin or acos within [-1, 1] wherever it divides; before a new stamp, fade or
  composite is drawn, read the layer back on the card (`node scripts/light.mjs --counts 24000
  --rates 60 --warm 1 --over 1` prints NaN for a poisoned layer). Still missing: a `lab.mjs` command that
  draws the stamp and the fade on the card and refuses a NaN or an infinity in what they leave.
- Where: `discArea` in `src/lib/stroke_shaders.ts`; `readLight` in `src/lib/particle_renderer.ts`.

### A published table held as a law's truth, toward an extremal hole (2026-12-09)
- Wanted / got: the five l = 2 tones of the ringing held to Berti, Cardoso and Starinets' published tables
  at spins up to 0.998; the law failed on m = 1 at 0.998 by 3e-7, and the other modes were further off: m =
  -2 by 6e-5 at 0.99 and 3e-3 at 0.998.
- Cause: their tables, not the solver. Leaver's method in `scripts/ringdown/leaver.mjs` gives the same digits
  at 4 000, 8 000, 16 000 and 60 000 terms of the radial fraction and moves smoothly with the spin, and
  agrees with their tables to 1e-9 up to spin 0.9 for every m. Theirs part from it from 0.95 on, the more the
  lower m, and swing near 1 (m = -2: 0.2908 at 0.998, 0.2076 at 0.9999).
- Now: a law takes a published table only where it holds against the converged solver (to 0.998 for m = 2,
  0.99 for m = 1, 0.9 for the others), and the solver's own modes past that (`SOLVED` in
  `scripts/laws/ringing.mjs`). Still missing: a second converged source near extremality (Cook and Zalutskiy
  2014, the `qnm` package) to hold the solver to there.
- Where: `scripts/laws/ringing.mjs`, `scripts/ringdown/leaver.mjs`, the tables of
  centra.tecnico.ulisboa.pt/grit (`n1l2m*.dat`, `n1l2mm*.dat`).

### A particle the bottom took, read as one flung out (2026-12-09)
- Wanted / got: master's fall on the card read off `lab.mjs step --sheet --records ... --every 1`; the
  record after the bottom took it stood 6 r_s out at a speed its energy did not allow, which went into a
  draft of the docs as a fling.
- Cause: a particle the step takes is made anew in its own slot, and the lab prints its record as the same
  particle's; only its alpha (`drift.w`, 1 as it was handed) and its stroke's style changed.
- Now: a fall read off the records ends at the first record whose alpha is not the one handed. Still
  missing: the lab saying that a record's particle was made anew.
- Where: `scripts/lab/step.js`, `--records`.

### The lab's step refused every draw once the jets' table joined the step (2026-12-09)
- Wanted / got: master's sheet read back on the card (`lab.mjs step --aim 3 --sheet`, `--sheet --records`),
  before its speed bound was dropped; every run ended in "WebGL said error 1282 while the field was
  stepped", on master's text and the change's alike, each after five to eight minutes in the queue.
- Cause: d5833a0 gave the step a 3D sampler (`u_jetField`), and the lab page set only the samplers it knew
  (units 4, 15, 19, 21): `u_rayImage` and `u_jetField` stayed on unit 0, and WebGL refuses a draw in which
  samplers of two kinds share a unit (INVALID_OPERATION). The page reads the error once, after the last
  step, so nothing named the call.
- Now: `scripts/lab/step.js` puts each of the step's samplers on its unit of `TEXTURE_UNITS`, with a
  stand-in texture of its kind. Still missing: the page binding every sampler the program declares by
  itself (`getActiveUniform`), so a new sampler of the step needs no line there: the jets' second table
  (`u_jetEnergy`, 101f718) landed the same day without one, and needed it.
- Where: `stepField` in `scripts/lab/step.js`, `src/lib/texture_units.ts`.

### A law of a loop of the step, read in Node (2026-12-09)
- Wanted / got: a law of `pnpm test` that runs the sheet's loop frame after frame, as `flight.mjs` runs
  the sheet's push; the reader stops at `stepSheet`, which takes the `Stepped` struct, and the reader reads
  none.
- Now: the loop's motion is a function of plain values the loop calls once (`sheetFall` in
  `step_sheet.ts`: a place, a speed, which took it), which `cutFunction` cuts out and `readGlsl` runs in
  doubles and as a card rounds it, 2 000 frames in under a second (`scripts/laws/sheet_matter.mjs`).
  Still missing: the reader reading a struct, so the space loop's own motion can be held the same way.
- Where: `scripts/mirrors/glsl_run.mjs`, `scripts/laws/sheet_matter.mjs`.

### A law of a path held against the geodesic at a time the path never reached (2026-12-09)
- Wanted / got: the stars' Kerr leapfrog against the geodesic followed directly, after three turns of
  proper time, in two substep lengths, to show its second order; the gap did not shrink with the substep
  (7e-4 at 0.12, 0.06 and 0.03 r_s / c), which read as a first-order law, or a wrong one.
- Cause: the star was flown `Math.round(tauEnd / step)` substeps, a time up to half a substep off tauEnd,
  and the geodesic was read at tauEnd itself: the gap was the star's speed times that rounding.
- Now: read the path followed directly at the time the stepped body has flown (frames times step), as
  `scripts/laws/kerr_matter.mjs` does; then the gap falls fourfold a halving (2.2e-3 to 5.4e-4).
- Where: `scripts/laws/kerr_matter.mjs`, "follows the geodesic followed directly".

### Ends of sliders whose stills never stop moving (2026-12-09)
- Wanted / got: ends for the knobs 65a1f3e left open because their stills still moved at 32 times the
  range. Doubling on, the measure never stopped for a knob that draws its pattern anew by chance at each
  value (Flow Arms, Nebula Curl, Wave Strength past the fold, the nebula's cells under a pixel, Sky Size):
  every doubling moved the frame as much as the default to it did, up to 1 000 times the range.
- Cause: the mean difference of two stills counts a pattern moved by chance as changed through, however
  alike the two look; a thin line moved by more than its width counts the same as one moved across the
  frame.
- Now: where stills cannot stop, find the end in the code's arithmetic (a cell under a pixel, a turn of half
  a turn a frame, a stretch of a whole length, a search that misses by half a pixel) and hold it as a law in
  `scripts/laws/ends.mjs`; time what runs on the main thread in Node (the light path's tracer). A probe
  that takes the machine's turn once a sweep, not once a still, gets through while other agents measure.
- Where: `scripts/laws/ends.mjs`, the `Ends:` comments in `src/lib/simulation_specs.ts`, `scripts/turn.mjs`.

### A law of a shader's function made to fail once, on the code as it was (2026-12-09)
- Wanted / got: the dust's new law (`scripts/laws/blast.mjs`) run once with the flare's factor of the dust
  left taken out, as the code lit it before, to see the law fail on a number; the reader stopped instead:
  "the text declares no uniform u_dustSweep".
- Cause: `cutFunction` takes only what the named function reads, and without that factor the flare read no
  Matter Clears Dust; `readGlsl` refuses a uniform its text does not declare (`evaluate` in `glsl_run.mjs`),
  so a law that hands one stops, unread, on a text that has dropped it.
- Now: name in `cutFunction`'s third argument the functions that declare what the law hands (`['d',
  'dustLeft']` there): the text without the factor is then read, and its number shows out (1.2, the whole
  of Matter Lights Dust, on dust that is gone, where the law says 0).
- Where: `scripts/laws/blast.mjs`, `cutFunction` in `scripts/mirrors/cut.mjs`, `scripts/mirrors/glsl_run.mjs`.

### Finding where a slider's picture stops, slider by slider (2026-12-09)
- Wanted / got: each of 666 sliders' ends read off stills taken at the end and past it; `space.mjs still`
  costs a browser and a page a still, and `film.preview` clamps a value to its slider, so a value past an
  end draws as the end. One probe page that took the turn for each still waited on other agents' long
  `measure.mjs` runs and once hung on a preview for twenty minutes with nothing printed. Twice a still lost
  the card's context, and every page on the card with it: Particle Size 1 590 px (24 000 quads of 2.5 M px)
  and Lattice Line 2 400 px (the lattice's lines are quads too).
- Now: build a copy of `dist` whose `spec()` widens every range 64 times (a throwaway patch, restored after
  the build), load its page once outside the turn (`getReady`), take the turn per still, race each preview
  against a timeout, stop at the first lost context, and keep out of a sweep any width or size that a quad
  per particle or per piece of a line stamps: there frame time ends the range, which `bench.mjs passes`
  measures, not a still. A still shows the title once it has come in (`title` 1 and `titleEntrance` 1, 2 s
  into the film; `titleLeave` 0.5 with an exit for its leaving) and the blast's dust and echo at Blast Clock
  0.5, while the fronts cross the frame; by 3 the matter front has swept the dust away.
- Where: `film.preview(..., { still: true })` on `window.space`, `scripts/turn.mjs`, the slider specs in
  `src/lib/simulation_specs.ts`.

### A stand-in scene in a deep corner that did not come back (2026-12-09)
- Wanted / got: the span of the newborn's past at the knobs' far ends, from a scene on the laws' stand-in
  (`sceneOf`, then `advance(0, 0, ...)`); it ran for minutes: no past is cut now, and `advance` runs all of it,
  150 million steps there, each a step's calls on the stand-in.
- Now: read a span with `scene.settle(input)`, which runs one slice of it, then `scene.frame.fieldSettle`;
  `gl_calls.mjs` carries a past for 250 000 steps at most (`PAST_MOST`) and names on stderr the span it cut.
  Met again by a probe of the census's sweeps (2026-12-09, E13), ten minutes to a timeout on the sweep at a
  half: a setter put on `scene.frame.fieldSettle` before `advance` (`Object.defineProperty`, as `boundPast`
  in `gl_calls.mjs` does) keeps the span and hands the frame 0, so no step of it runs.
- Where: `scripts/laws/stand_in.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### Comparing ways of making the field before touching the card (2026-12-09)
- Wanted / got: which first field gives the stream (the field's even depths, a birth at the far end at
  moments drawn evenly, each particle's own age, a warm-up), at three Base Speeds and 10 Hz, each 30 s of
  24 000 particles; the card's tools take the machine's turn and a build each, and `docs/scene.md` said the
  first field was born at every depth, so a model of that birth did not read what the page read (no burst
  at 14.5 s): the page's field was a wall at the far end (`drawIdle` had marked it sent), which `measure()`
  showed only once its distances were asked from 1 r_s at the first measure.
- Now: the step written out in Node for one hole (the leapfrog, its pieces, relativity's term, `ownClock`,
  `horizonMet`, rebirth at the far end; some 140 lines, 3 s a run of 12 000 particles over 40 s) read the
  page's wall to within a tenth (1 324 at 14.5 s against 1 500), and then each birth in seconds. Read a
  first field's distances (`--from 1 --to 200 --json`) at its first measure before modelling it. Still
  missing: that model in `scripts/`, held to the card's step by a law, so the next agent runs it instead
  of writing it again (the second time: "Which particles a share of measure() counts" below wrote one too;
  the third the same day, for the past as old as the stream, with the field's side, the newborn's fall and
  the turn of space, nineteen scenes of two seeds of 24 000 over 30 s, some 40 s a scene).
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `rebirth` in `step_birth.ts`.

### Which particles a share of measure() counts (2026-12-08)
- Wanted / got: why 9% of Nature's field ran out of the step's pieces (`measure().field.rushed`), which E3 had
  read as particles flung by a long last piece; `measure()` gives the share and the distances of each kind
  in bins, not which particles, and nothing else reads a record back.
- Cause: the field's records are read back only by `scene.measure()`, which sums them.
- Now: a few throwaway lines in `measureField` (`scene_measure.ts`) that push each record's distance, speed,
  radial speed, angular momentum and energy, in r_s and c, into the returned object, a build, and
  `node scripts/measure.mjs --json <file>`: the ones that ran out stood 1.07 to 1.5 r_s in front of the hole
  at 20 to 290 c, held by the flight's slide while Far Clock all but stopped their fall, which a step written
  out in Node (one hole, a few dozen lines) then showed in seconds, with no card. Still missing:
  `measure({ list: '<what>' })` handing the records it counts, by kind or by a test.
- Where: `src/lib/scene_measure.ts` (`measureField`), `scripts/measure.mjs`.

### A number added to the middle of stepOrbiters' list broke its law's call without a word (2026-12-08)
- Wanted / got: the main body's mass handed to `stepOrbiters` after `capture`; the build was clean, and after
  a rebase `pnpm test` stopped in `samplePaletteColor` with "Cannot read properties of null (reading
  'colors')", which names nothing of the change.
- Cause: `stepOrbiters` takes 28 values by their place, and `scripts/laws/stars.mjs`, which landed meanwhile,
  calls it from JavaScript, where tsc does not look: every value after the new one moved one place on.
- Now: after a change to a signature the laws call, grep `scripts/laws/` for the name and run `pnpm test`
  before the rebase is called done. Still missing: `stepOrbiters` taking its numbers by name, or the laws
  checked by tsc.
- Where: `stepOrbiters` in `src/lib/orbiters.ts`; `createStar` in `scripts/laws/stars.mjs`.

### A headless page's frame taken for a 60 Hz one (2026-12-08)
- Wanted / got: 600 frames of the built page as ten seconds of the scene, to see whether a sum of the field
  holds, from a headless Chrome started without the flags `bench.mjs` takes the frame-rate limit off with;
  its first measure read 246 steps of the field in 1.48 s of the scene, 166 a second, so 600 frames would
  have been under four seconds.
- Cause: not traced. A headless Chrome has no display to keep pace with; the pace it took may be this
  machine's display's.
- Now: count the field's own steps (`measure().field.steps`) and read the scene's seconds beside them,
  never the page's frames, and give `"frameRateCap":60` in `--set` where a step is to be a 60 Hz frame.
  `scripts/measure.mjs` waits by steps and prints both.
- Where: `scripts/measure.mjs`, `window.space.frames`.

### Finding every copy of a constant before it got one home (2026-12-08)
- Wanted / got: every copy of the shadow's radius in Schwarzschild radii, by the grep its package gave (the
  digits `2.598`, `2.6 *`, the root of 27); it finds five, and three more stood in other forms: the inverse as
  `0.3849002` (the sheet's rings, `grid_shaders.ts`) and as `2 / (3 * Math.sqrt(3))` (`FRONT_RS`,
  `light_front.ts`), and four times the square inside a root, `Math.sqrt(27 * (1 - 2 / rr))`
  (`kerr_trace.ts`). The photon sphere stood as `2 / 3`, one over it, in `ray_image.ts` and `film_body.ts`.
- Cause: a number is copied in the form the formula at hand wants, and a grep for its digits finds one form.
- Now: before a number gets a name, grep its inverse, its square and its small multiples to four digits, and
  read the modules whose header states the law. Still missing: a check of `pnpm lint` that refuses the
  numbers of `units.ts`, in those forms, anywhere else in `src/lib`.
- Where: `src/lib/units.ts`; `docs/physics_plan/g_structure.md`, G9.

### The ragged edge of a spreading ring taken for a fault of the gas's map (2026-12-06)
- Wanted / got: a tracer of Collisions on a thin ring; the ring spread as the numbers said, but its edges
  showed a step drawn out into a one-armed spiral, which read as a fault at the map's seam. Hours went to
  the seam, the card's points, the blend state and the hole's speed, all of which were sound.
- Cause: the edge of a ring that spreads by collisions is ragged by a cell or two of the map, the grain of
  the particles, and the shear draws each step into a spiral. The eighths of the turn the Node copy of the
  step printed hid it; by 64ths the copy has the same jumps (0.25 to 0.44 radii at 5 s).
- Now: before blaming the card, run the step itself on made-up records and read them back
  (`node scripts/lab.mjs step`), and compare the edge by 64ths with the Node copy's. Turning the map by a whole number of cells is no test
  of its seam alone: the picture comes out the same to the pixel, which only says the seam is sound.
- Where: `takeGas` in `src/lib/field_feedback.ts`, `gasMeet` in `src/lib/field_step.ts`.

### Drawings of the geometry were shown as if they were frames (2026-12-02)
- Wanted / got: stills of clip 10 to check a change against; for a whole task the operator was shown
  pictures Python (Pillow) drew from coordinates (first from the agent's own copy of the sheet's projection,
  later from space_grid.ts, camera_pose.ts and film_body.ts compiled and run in node), called "frames" and
  "checks". They had no shader, glow, stars, lens, sheet lines or fonts of the scene, a straight stand-in for
  the lattice, and a plain disc for the shadow; the operator's own screenshots looked nothing like them, and
  he learnt how they were made only by asking.
- Cause: the sandbox had no node_modules (no package registry), so no build and no preview; the agent did
  not look for a browser (google-chrome was installed) and filled the gap with its own drawings.
- Now: a still that the scene did not draw is a sketch of the geometry, and is named so wherever it is
  shown, with what it leaves out; before drawing one, look for a browser (`which google-chrome chromium`) and
  a built `dist/` (the deployment's, through the Vercel connector, when the build cannot run).
- Where: films/fourth_dimension_pop/clips/10_more.js, shots noodle and noodlew; a cloud chat sandbox.

### A rule in index.css that loses to an element's utilities (2026-11-30)
- Wanted / got: `[data-group-frame] [data-group-frame]` in `index.css` to set the spacing of a Settings
  group inside a framed one; the auditor measured it unapplied: uneven gaps above the inner groups.
- Cause: two attributes tie with a variant utility such as `data-[group-named]:pt-3` or `first:mt-2`, and
  Tailwind's utilities come later in the stylesheet, so they win; the rule's `border-width` took effect only
  because no utility set it.
- Now: a rule meant to override an element's own utilities outweighs them (a third attribute), or the
  override goes on the element as an arbitrary variant; measure the computed style, not the screenshot.
- Where: `src/index.css`, `SettingsGroup` in `src/components/controls/settings_section.tsx`.
