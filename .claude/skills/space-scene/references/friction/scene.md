# Friction: the scene

Entries of the friction log (friction.md gives their shape and when one is due) on a law of the scene and what a change to it met, newest first.

### A finding's cause named from one factor of a stroke's light (2026-12-16)
- Wanted / got: the beads 049aa50d named, "second images of bodies near the camera, their gain in the radial
  stretch"; imageShift's stretches, run in Node over bodies 2 to 50 r_s from a 32 r_s camera, gave every such second
  image a gain under 0.04. The brightest second images at the defaults were places behind the camera (no primary),
  opacity 350 438 times gain 2.9e-5: the footprint of the point opposite took the straight line's stretch D / z for
  a ray that leaves toward the hole.
- Missing: `measure({ list })` handing a region's strokes with each factor of their light (opacity, gain, the two
  stretches, the shift), so a bead is named by its factor and not guessed from a still.
- Where: `stroke` in `src/lib/step_stroke.ts`, `measureField` in `src/lib/scene_measure.ts`; the habit meanwhile, in
  friction/checking.md's entry of 2026-12-15: a scratch build writes the factors into record slots no frame reads
  back (deposit, heat, rushed), never lightLeft, the next frame's seed.

### A stepped past's delay that ran to its floor and kept the past open (2026-12-15)
- Wanted / got: Ray Image round Spin 0.998 at Size 25 seen from the hole's plane; a fan of bright strokes from the
  shadow's flat edge out past the frame. 401 of 24 000 records held a delay past 1 000 frames (to 30 767, the floor
  PAST_REACH 100 000), and a kept delay that large kept `seeLine`'s past open the next frame and seeded its solve there.
- Cause: the stepped past's secant along a cursor that reaches 48 pieces a call ran off, with nothing to say its root
  was no light's time; F43 landed with no still of a fast spin near the camera.
- Missing: a law that runs the stepped past's solve over a field round a fast spin from a near camera and holds each
  delay to the light's time of the place it names.
- Where: `retardedDelay` in `src/lib/step_retarded.ts`, `pastMost` and `seeLine` in `src/lib/step_past.ts` (the
  habit, in `pastMost`'s comment: a delay is held within the longest a light's time of the field can be).

### A closing that named a simplification's yes over code that had none (2026-12-14)
- Wanted / got: F41 closed as "simplifications already taken with their dated yes over their code"; the neutron
  star's surface past the growth's horizon (`holeWell` 0 over `surfaceGrown` in `advance`) had a one-line note and
  no three facts, so they were written there in the closing commit.
- Missing: a list of the simplifications' yeses by symbol, so a remainder that names one can be read against it.
- Where: `docs/physics_plan.md` ("Left as it is, with the reason"; the habit: grep each simplification a remainder
  names for "standing word" over its code before the package closes).

### A past's trap read on the step's model (2026-12-14)
- Wanted / got: the time the trap of Expansion below Inertia 1 takes to fill, to read the damped falls against it;
  no tool reads it, and a scratch script read it first as a point (the bodies swing along the axis about the
  turnaround radius) and then never ended at Expansion -3 and Inertia 0.9, where the trap leaks a few bodies into
  the horizon for good.
- Missing: a reading of a field's fill on the step's model beside `olderPart` in `scripts/laws/birth.mjs`: the
  count off the place the field stands at, step by step, until it holds at its leak.
- Where: `scripts/laws/step_model.mjs`, `scripts/laws/birth.mjs`; the habit in `docs/checks.md` ("A past's span is
  read against how long its field takes to stand").

### Light a moving hole's march flung past it at Light Crossing 3 (2026-12-14)
- Wanted / got: F25's far-field law, the card's steps against fine ones; at Light Crossing 3 one launch reached the
  50 r_s sphere in the card's steps and was taken by the second hole in the fine ones, and two agents took it for a
  step's error before reading the metric: within 1 / (1 - v) r_s along a moving hole's motion the pair's metric has
  g_tt above 0, and light heading against the shift has no future root there, which `spunTime` clamps to a clock
  of 1e15; a stage of the card's step lands there and the light flies out.
- Missing: light's clock (and matter's, the law "a falling star keeps its clock's root") where g_tt is above 0
  beside a moving hole, in `spunTime` of `pair_metric.ts`.
- Where: `spunTime` and `timeOf` in `src/lib/pair_metric.ts`, `lightAt` and `movingMarch` in
  `src/lib/blast_echo_moving.ts` (the habit: a march that breaks within 1.3 r_s of a moving hole, print the pair
  metric's g_tt there first, `pairMetric`'s out[0]).

### A remainder that named the moving pair's echo for a camera only a lone hole has (2026-12-14)
- Wanted / got: F41's "echo's rays" from the camera that moves with the growth; its remainder said they waited for
  F25's rewrite of `blast_echo_moving.ts`, and the brief named the still and moving pairs' rays and the sheet's
  table, yet that camera stands only round a lone still hole (`comovingAt` in `advance`), so the pairs' echoes keep
  the static camera and the work was the lone hole's `echoGrain` in `blast_echo.ts`, found by reading `advance`.
- Missing: a list in `docs/scene/comoving_camera.md` of every part of the frame that reads the lens's camera, each
  with the file its ray is in, so a remainder names the right one.
- Where: `docs/scene/comoving_camera.md` (the habit: read `comovingAt` before a task of that camera), `comovingAt`
  in `src/lib/scene.ts`.

### A package's Target that drew places through a camera that sees none of them (2026-12-13)
- Wanted / got: F41, the frame seen by a camera moving with the growth, every place drawn where its ray reaches
  that camera; past the growth's horizon, where that camera stands from Expansion 1.33 round the default hole
  (every Expansion of its Done when but 1.2), a static place reaches it only within asin(s / (g D)) of the hole
  (7.74 degrees at Expansion 10) and none farther from the hole than the camera. The frame was left as it was and
  the camera's laws landed alone; the images wait for where a place is seen as its light left.
- Cause: the Target was written from the shadow's numbers alone (E39), a static place taken to stand on some ray
  of any camera.
- Missing: a lab command that maps a frame's places through a camera's sky (which have a ray, which have two,
  which none), so a Target that moves the camera is read over its places before it is entered.
- Where: `docs/physics_plan.md`, "A new package" (the habit, beside E60's); `comovingSeen` in
  `src/lib/lens_trace.ts`.

### A word the record keeps from frame to frame, written at one frame's end of two (2026-12-13)
- Wanted / got: E49, the root of a body's clock kept in its alpha where a frame ends; the step of the newborn's past
  ends a frame and opens the next inside the loop (`SPACE_PAST_GLSL`), which the package's sources did not name, so
  the word was written at `stepSpace`'s end alone until a reading of the past's block found it.
- Cause: a frame's end stands in two texts, `stepSpace`'s after the loop and the past's inside it, each writing the
  record its own way.
- Missing: one block of a frame's end both join, or a line in `docs/render.md`, "How a per-particle value joins
  the record", naming the past's block beside main's.
- Where: `src/lib/step_space_past.ts` (the habit: a value the record keeps is written in both ends), `step_space.ts`.

### A bound of the step's piece with no room beside pieceSpan's twin (2026-12-13)
- Wanted / got: E64's `dragSpan`, a piece's bound under Inertia's drag, written in TypeScript beside `pieceSpan`
  in `step_laws.ts` for the step's model and a mirror row; that part stands at 399 of the 400 lines
  `scripts/step_parts.mjs` lets a step part hold, so the twin and `DRAG_BIAS` went to `step_kerr.ts`, whose text
  holds the GLSL `pieceSpan`, and `step_kerr` joined the laws' bundle (`MODULES` of `scripts/laws.mjs`).
- Missing: `step_laws.ts` cut by what its functions do (its TypeScript twins of the piece's span, `pieceSpan`,
  `ownSpan`, `farSpan`, `fieldRoom`, apart from the GLSL it joins), so the next law of a piece finds its home.
- Where: `src/lib/step_laws.ts`, `src/lib/step_kerr.ts`; `scripts/step_parts.mjs`.

### A law's uniform for the composite sent only by the renderer, a file another package held (2026-12-13)
- Wanted / got: F9's near part, a struck hole's quadrupole read by the composite; its three rows could join the
  pass only through `particle_renderer.ts` (the settings' type and a `put4` a row), which the brief had left to
  F40, so the work stood until F40 had landed.
- Missing: rows of the composite put from the scene's composite object by their names, so a law's uniforms join
  the pass with no line of the renderer.
- Where: `src/lib/particle_renderer.ts`, where holeOval's rows are put; a package that adds a uniform of a pass
  names the renderer among the files it edits (`docs/physics_plan.md`, Order).

### A package's Target whose third-order past was sized at one speed alone (2026-12-13)
- Wanted / got: F43, each image at its retarded place with the past to third order outside 4 r_s, sized at Base
  Speed 0.044 against a delay counted from the hole's depth. At 0.3 a particle near the camera is drawn some 21 r_s
  / c ahead of now and the line's fourth order leaves it 24 px off; the law at 0.3 waits for the stepped-back
  geodesic. Also: the brief's "a new texture on its own unit" met 32 units all taken.
- Missing: a size that reads a stand-in at both ends of the knobs it rides (Base Speed here) and over the field's
  whole depth, not at the defaults alone; a free texture unit, or a table packed beside another.
- Where: `docs/physics_plan.md`, "A new package" ("at the end of a knob's range where it is largest"); the habit
  for units in `docs/render.md` ("Uniforms go through the dirty-checked setters").

### A ring's lost angular momentum read off a disc the horizon feeds (2026-12-13)
- Wanted / got: E4's size, the angular momentum a ring in orbit loses to Viscosity 0.01 over a film; `measure()`'s
  `momentum` held within 0.32% over 3 600 steps under that drag, since what the horizon takes is born again in its
  band with a new orbit's L: it reads a disc fed in a steady state, not what a ring lost. The ring's loss (16.5%
  in 10 s) came from a throwaway law running the step's model on a ring born at once, which knows no gas.
- Missing: `measure()` telling the matter born since a mark (a field's first generation) from what was made anew,
  with that cohort's L and distances; and the step's model holding the gas, so a gas ring is read in Node.
- Where: `momentum` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`; the habit: a ring's loss is read with
  `node scripts/lab.mjs step --engine --shader-birth --set '{"orbitSpread":0}'`, whose ring line reads one ring.

### A package's Target judged by the one case it makes exact (2026-12-13)
- Wanted / got: E30, the move of a dragged piece by the drag's own integral, exact for a pull held over the piece
  (3e-10, where the move at the opening kick's speed is 0.86% to 5.2% off); built in the step's model, it left the
  default field's paths farther from the drag's equation than master (bodies past half a pixel in 30 s at Inertia
  0.5, 18 against 27), and the fall its waiting law reads still met the horizon at 0.7046 c. The package was deleted.
- Cause: the move's own drag error, S³ g d'/24 a piece, takes a quarter off the leapfrog's S³ b F'/6 where a body
  rides its terminal speed in a pull that changes; the Target took the one and left the other whole. Its Now named
  the error the held case shows, not the field's.
- Missing: a lab command that runs a change of the step's model against master's model and against pieces finer,
  over a field of a scene, and prints each body's offset on the frame (median, 90%, 99%, and how many pass half a
  pixel); the scripts that did it stood outside the repository.
- Where: `docs/physics_plan.md`, "A new package" (the habit); `stepModel` in `scripts/laws/step_model.mjs` (`fine`).

### A traced disc's band past seven radii drawn as specks (2026-12-13)
- Wanted / got: the traced disc out to where Novikov and Thorne's light falls to 3% (`flowAFrom` and `flowATo`
  4.45, `flowASpread` 6.5, 1.2 to 7.7 radii, Black Hole Size 8, the camera from 11 to 180 radii); the disc
  stood as faint specks, not traced, at every distance. 4.1 and 5.8 (to 7.0 radii) traced; the count (40 000
  either way, the flow's capacity) and the trail made no difference.
- Cause: not found; `discReach` (scene.ts) came to 7.85 radii, inside the map, and the flow's gate reads no
  spread.
- Missing: the cause, and a traced band as wide as its heat reaches; a band whose births thin out toward its
  outer edge, so the disc ends where its light does and not at a cut.
- Where: `flowASpread`, `flowTrace`, `drawDiscMap` (particle_renderer.ts), `discReach` (scene.ts);
  `films/dolly_zoom`.

### A shift's size round a spinning hole read by a tracer of one's own (2026-12-13)
- Wanted / got: F28's size, how far the step's shift leaves Kerr's on the frame; no lab reads a shift against
  Kerr's rays, so two scripts were written for it: rays followed back to the equator from a camera 29 r_s off
  (an hour of the agent's), and a still hole's ray through the same place found by halving the pixel (8.5
  minutes a run).
- Missing: `lab.mjs` reading the step's shift as a card rounds it over a frame of matter in the equator, against
  Kerr's rays (`kerrReach`), at a spin and a tilt, so a package's size round a spin is one command.
- Where: `kerrReach` in `scripts/laws/direct.mjs` (the habit: a size is read off its crossings, each a place on
  an orbit and the photon's p there), the law "Round a spinning hole a particle's light is shifted" in
  `scripts/laws/rays.mjs`.

### A package's Target written before later packages moved its ground (2026-12-13)
- Wanted / got: E59, the carry within a still hole's turnaround radius R_t at the held growth and past it the
  field's own H, as its Target asked; E60 and E61, landed after it was written, made the comoving frame past R_t
  the held hole's, so the field's H there would have stepped the carry 0.19% across R_t at Expansion 15, where
  E60's law holds 0.1%, and left Kottler's geodesic past it by the real H over the held (8.55 at Expansion 128).
  The Target was rewritten: the space round a held hole grows at the held H.
- Missing: a landing that moves what an open package's Target stands on rereads that Target.
- Where: `docs/physics_plan.md`, "Taking a package", step 3 (the habit).

### A galaxy of flows: a light that thins outward, a round bulge, one light at two speeds (2026-12-13)
- Wanted / got: `too_fast`'s galaxy, a disc whose light thins to its edge round a bulge whose light climbs to
  its middle, drawn twice at two speeds with one light. The disc ends in a sharp rim at 40 radii; seen from ten
  degrees over its plane the bulge stands a box at Flare 1 and 0.4, a spike at -0.4 and -0.8, a flat puck at
  Flare 0 and Thickness 0.5, never a ball; 2 500 bulge stars lay one flat plate; the measured take's rim, its
  strokes 3.2 times as long, is 2.7 times as bright on the frame (luma 36 against 13 in two boxes at the rim of
  previews at one second of each take, the core 175 against 169).
- Cause: a band's radii are drawn evenly (`band` in the flow vertex shader, `line_shaders.ts`); a thick
  disc's height is added to its star's circle (`placeAt`), so its orbits are sheared, not tipped, and stand
  up to `sqrt(1 + Thickness^2)` of their radius out; a flow's stroke holds its head's light all along and
  strokes keep the brighter of two, where the field's particles spread their light along their path
  (docs/scene/light.md, "A particle's light adds").
- Missing: a band's light along its radius (an exponential disc, a Sérsic or Hernquist bulge); orbits
  tipped by Thickness; a flow's stroke as an exposure, its light spread over its path and added; births
  clumped along an arm (its knots) and a dust lane on its inner edge, where the arms are even ribbons.
- Where: `placeAt` and `band` in `src/lib/line_shaders.ts`, `docs/scene/flows.md`; knobs/flows.md, "A spiral
  galaxy is three flows" (the habits); `films/too_fast` 59 to 64 s and both takes' rims.

### A package's Done when over a range another package still owes (2026-12-12)
- Wanted / got: E61, a body's clock through a still hole's turnaround radius within 0.1% at Expansion 1.2, 10 and 15, as
  its Done when asked; at 15, past `GROWN_MOST`, `handOver` boosts by the real H against the held well, which E59 owes,
  and the clock stepped 0.185% across the radius: the law was split, its Expansion 15 waiting for E59.
- Missing: a new package's Done when that names a range another open package owes as waiting for it.
- Where: `docs/physics_plan.md`, "A new package" (the habit); the clock's law through R_t in `scripts/laws/birth.mjs`,
  its Expansion 15 entered by E59.

### A package's clock that ended inside its own check, and a law's reference with the hole left out (2026-12-12)
- Wanted / got: E60, McVittie's flow past a still hole's turnaround radius by the far clock its Target named,
  Kottler's static time `[inferred]`; its Done when asks 3 R_t at Expansion 10 and 15, past the growth's own horizon
  (1.65 and 1.03 R_t), where no clock stands at rest and g_tt is below 0. And E56's law of a shrinking space's dip
  read de Sitter's geodesic, the hole left out, and held the step at 1.07%, where Kottler's geodesic, the hole in,
  stood 5.4% off it; E60's carry moved it to 2.15% of de Sitter's and broke the law.
- Missing: a check of a package's `[inferred]` stand-in over the range its own Done when asks, before the package
  is entered, and a law's reference written with every body of the scene it runs in.
- Where: `docs/physics_plan.md`, "A new package" (the habit), the law "… comes in as deep as Kottler's geodesic does" in
  `scripts/laws/birth.mjs`.

### A number added to the pair's clock, laid by hand four times (2026-12-12)
- Wanted / got: E42, the closing's top speed and the gap the horizons meet at in the pair's clock; the clock is laid
  from a pair by hand in four places, and each needed the two numbers and the merger's moment written again.
- Missing: one function that lays a clock (PAIR_CLOCK) from a stepped pair and its knobs, which the four call.
- Where: `sceneClock` in `src/lib/scene.ts`, `clockOf` in `scripts/mirrors/rows.mjs`, `steppedPair` in
  `scripts/laws/echo.mjs`, the moments `blast_echo_moving.ts` refits (`echoMovingFrame`); the habit stands over
  `PAIR_CLOCK` in `src/lib/pair_clock.ts`.

### A spin along the line of flight read with exact zeros (2026-12-11)
- Wanted / got: E22, the stream's own state round a spin whose axis is the line of flight; at Spin Tilt 180 the
  step held Spin Up 1.1e-16 and the swirl's y -1.4e-16, and a test of exact zeros refused the scene.
- Cause: the scene turns the spin's axis and the swirl's by Spin Tilt's sine and cosine, and sin(pi) is 1.2e-16.
- Missing: the spin's axis and the swirl's laid exactly along the line of flight at Spin Tilt 0 and 180 (and
  exactly across it at 90), so a branch that asks "along" needs no tolerance.
- Where: the spin's and the swirl's axes in `scene.ts`; `along` in `src/lib/newborn_swirl.ts` (the habit: read an
  axis along a line within 1e-12 of its size).

### A light echo's delay counted the grain's distance twice (2026-12-10)
- Wanted / got: F13 reading F11's fronts; the composite showed the light front at a grain while its radius
  was r + tau, where tau already holds r: dust in the blast's plane lit when the front had run twice its
  distance.
- Cause: the mirror rows hold the grain's numbers, not how the composite reads them: no check reads
  `BLAST_ECHO_MAIN`.
- Missing: a law of the front's seen radius in the blast's plane, ct = R for a far camera, read off the
  composite, and the matter front's on a sheet at depth, r + (Matter Speed)(tau - r): the law of the echo's
  gate (`scripts/laws/blast.mjs`, "A slow matter front") works it out beside the shader, not from its text.
- Where: `BLAST_ECHO_MAIN` in `src/lib/composite_show.ts`, `docs/scene/echo.md`.

### The census's sweeps hold the whole field inside the second hole (2026-12-09)
- Wanted / got: E13b's check, a second hole's past in the census's four sweeps (`scripts/gl_calls.mjs`); in
  all four the second hole (550 to 1 100 main radii) takes every birth of the disc in its first step.
- Cause: the sweeps lay every slider at a share of its range for the uniforms' sake.
- Missing: a set of runs for the field's past whose field stands outside every horizon.
- Where: `scenesOf` in `scripts/gl_calls.mjs` (its header says what to read before a run is a check),
  E13 under "Left as it is" in docs/physics_plan.md.

### Kerr's circle near a fast spin set going below its speed (2026-12-09)
- Wanted / got: matter on the sheet set on Kerr's circles round spin 0.998; the circle 0.742 r_s out sank
  toward the hole frame after frame while its energy and angular momentum held.
- Cause: `circleSpeed` (kerr_orbit.ts) and its twin `kerrCircle` (step_kerr.ts) floor the root at a tenth
  of r^1.5, "inside the photon orbit", which at 0.998 reaches 0.78 r_s, past the prograde photon orbit and
  the last stable orbit: circles there get 0.5 to 0.9 of their speed. The step reads it only as the birth's
  secant's first guess.
- Missing: the floor at the photon orbit's root, in both twins (the mirror row `kerrCircle` holds them to
  each other, not to nature).
- Where: `circleSpeed` in `src/lib/kerr_orbit.ts`, `kerrCircle` in `src/lib/step_kerr.ts`.

### A law of the trails held at the default Trail Fade alone (2026-12-09)
- Wanted / got: a model of the card's rounding found F2's trails 6 to 27% short of their steady light at
  Trail Fade 0.01 on a 240 or 360 Hz display, which `pnpm test` (doubles) and `light.mjs` (Trail Fade 0.15)
  had passed.
- Missing: a model of the trails' format among the laws, so `pnpm test` meets the rounding.
- Where: `OWED_MOST` in `src/lib/particle_renderer.ts`, `scripts/laws/light.mjs`, `scripts/light.mjs`.

### A past guessed from the code, four to sixteen orders short (2026-12-09)
- Wanted / got: `gl_calls.mjs` on master never ended: its sweeps' newborn past is 1e10 to 1e20 steps, at
  some 24 000 a second; it now stops at 250 000.
- Missing: the sweeps' own pasts (E13 under "Left as it is" in docs/physics_plan.md), and `space.mjs check` naming a past
  longer than a render carries.
- Where: `PAST_MOST` in `scripts/gl_calls.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### A birth judged by its first seconds near the hole (2026-12-09)
- Wanted / got: the field born with a short past beside the long, read within 2 r_s over the first
  seconds; they agreed while both carried two defects.
- Cause: that reads neither what leaves the column nor what circles at 10 to 60 r_s.
- Missing: `measure.mjs --born` printing what stands past the column unasked (its header says how to read
  it meanwhile).
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`.

### Main-thread arithmetic that allocates nothing in the source and still fills the heap (2026-12-09)
- Wanted / got: a magnetar's loops laid each frame with no object made, yet its young heap was collected
  every few dozen frames and it ran three times slower than its arithmetic; the same in `settleSteps`,
  `bornSpeed` and `foldWeights`; and the orbiting stars beside a second hole (E24, 2026-12-11): 128 of them
  were collected once in 12 frames, `sphereMet`, "small, so the loop takes it into its own code", taken in
  round one hole and not round two.
- Cause: V8 boxes numbers (docs/render.md, "The per-frame path allocates nothing", says how to count it).
- Missing: a check in `pnpm test` counting the young heap's collections over a scene's frames.
- Where: `src/lib/magnetosphere.ts`, `settleSteps` and `bornSpeed` in `src/lib/particle_simulation.ts`,
  `sphereMet` in `src/lib/orbiters.ts`.

### A law of birth given to the card's rebirth alone (2026-12-08)
- Wanted / got: E2's flight written into `rebirth` as a newborn's speed; `measure()` then read the whole
  first field falling from rest into the hole.
- Cause: a particle is born on the card (`rebirth`) and on the main thread (`spawnParticle`), and neither
  names the other.
- Missing: one text of a birth both read, or a law holding the two to the same record.
- Where: `spawnParticle` in `src/lib/particle_simulation.ts`, `rebirth` in `src/lib/step_birth.ts`.

### A photon held at the photon sphere, to read its circle off a still (2026-12-08)
- Wanted / got: one photon circling the hole; no setting puts one on the circle, and a flash's photons
  miss the critical impact parameter.
- Missing: a knob that sends one photon at a chosen impact parameter (knobs/sheet-light.md gives the search
  meanwhile).
- Where: `gridFrontX`, `gridPhotonCount`; `tracePhoton` in `src/lib/photons.ts`.

### Where growth and a pull are even, in the whole field (2026-12-06)
- Wanted / got: the ring where Expansion and the pull are even; the whole field, straight on, drew radial
  streaks and no ring, and a thin slab across the sight drew no flight at all.
- Missing: a field that can be a sheet across the sight (knobs/particles.md, "Expansion", gives the side
  view meanwhile).
- Where: `films/standoff/standoff.js`.

### A pair that spiralled in stays one hole when a live film loops (2026-12-05)
- Wanted / got: a tracer of Inspiral looping on the operator's screen; its second round would have opened
  on the merged hole.
- Cause: `?live=` wraps the film's clock inside the page's scene and restarts nothing.
- Missing: a live film's wrap restarting the pair (knobs/companion.md gives the hold key meanwhile).
- Where: `stepPair` in `src/lib/companion.ts`, `film_in_scene.ts`.

### Reading where a ring stands off a tracer's still (2026-12-05)
- Wanted / got: the radius of the ring Inertia closes, at three inertias; the eye is good to half a radius
  at 720p.
- Missing: a profile of brightness by radius from `space.mjs`, beside `still` (knobs/black-hole.md reads it
  meanwhile).
- Where: `space.mjs still`; `gravityInertia`, `lensingEnabled`.

### Matter on the sheet reached the throat only by Viscosity (2026-12-05)
- Wanted / got: matter on the sheet draining into the throat; at `gravityStrength` 1 an orbit five radii out
  takes 11 s, and only Viscosity winds a circling disc in.
- Missing: a Viscosity above 0.2, for a disc that drains within a few seconds.
- Where: `fieldViscosity`, `gridRideOrbit`; knobs/space-grid.md.

### Rings at equal steps along the well's surface (2026-11-27)
- Wanted / got: two cells of one well, a wide and a thin, the same length along the surface; the rings are
  contour lines or equal radii.
- Missing: a Ring Spacing at equal steps along the surface, cleared round the shadow as the scene's lines
  are (knobs/space-grid.md gives the film's own rings meanwhile).
- Where: `gridRingSpacing`; `RINGS`, `WALK` in `films/fourth_dimension_pop/clips/06_above.js`.

### A body that fades in or out over a hole showed the hole through it (2026-11-27)
- Wanted / got: the textbook's ball coming up with the picture; a see-through ball with the hole inside, and
  at the openings a bare black disc under the chapter's title.
- Missing: a word of the chapter kit for "the picture comes up after the title" (craft/shapes.md gives the
  black rect meanwhile).
- Where: `films/fourth_dimension_pop/clips/05_sheet.js` to `08_ripple.js`.

### A pair's ripple not seen until the merger (2026-11-27)
- Wanted / got: crests running out over the sheet from a circling pair; raising `gridWaveLift` folded the
  throats into bright needles beside the pair (pop film 5:02).
- Missing: a lift that falls off near the wells (a knob); any lift that raises the far crests more folds
  them into a crease, and at 3.5 a few lines still pinch beside the pair's middle.
- Where: `PAIR`, `WAVES` in `films/fourth_dimension_pop/clips/08_ripple.js`; knobs/companion.md.
