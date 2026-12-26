# Friction: the scene

Entries of the friction log (friction.md gives their shape and when one is due) on a law of the scene and what a change to it met, newest first.

### A body off the picture's middle that showed the side it has in the middle (2026-12-25)
- Missing: the planet's face, the Horizon Grid and a spinning hole's shadow seen along the line from the camera to them;
  they are drawn as in the middle of the picture, turned wrong by the angle they stand off it (49 degrees at the
  corner of a 16:9 frame).
- Where: `holeFrame` and `seenAtHole` (`src/lib/camera_pose.ts`), which the neutron star's face, beams and loops go
  by; `turnPlanet` (`src/lib/planet_turn.ts`), `horizonAim` (`src/lib/composite_bodies.ts`).

### A law of two holes held while they stood apart, black from the frame they became one (2026-12-23)
- Missing: a check that plays each preset and a merger past their own events and reads the frame's light, so a picture
  that goes black is named before the operator sees it (the `Merger` preset's still is drawn before its two meet).
- Where: `layCameraClimb` in `src/lib/pair_metric.ts`, `scripts/preset_stills.mjs`; the habit: what reads a second hole
  takes the mass it still holds (`left` of `Pair`, `src/lib/companion.ts`), and a law of two is read past their merger
  too, against a lone hole ("The hole two leave is one hole", `scripts/laws/pair.mjs`).

### A finding's cause named from one factor of a stroke's light (2026-12-16)
- Missing: `measure({ list })` handing a region's strokes with each factor of their light (opacity, gain, the two
  stretches, the shift), so a bead is named by its factor and not guessed from a still.
- Where: `stroke` in `src/lib/step_stroke.ts`, `measureField` in `src/lib/scene_measure.ts`; the habit meanwhile, in
  friction/checking.md's entry of 2026-12-15: a scratch build writes the factors into record slots no frame reads
  back (deposit, heat, rushed), never lightLeft, the next frame's seed; a scratch step text so written, handed to
  `step_pair.mjs same <text> --show <n>`, prints them for the records whose light went infinite.

### A stepped past's delay that ran to its floor and kept the past open (2026-12-15)
- Missing: a law that runs the stepped past's solve over a field round a fast spin from a near camera and holds each
  delay to the light's time of the place it names (the secant along a cursor of 48 pieces a call ran off to
  `PAST_REACH`, and a kept delay that large kept `seeLine`'s past open the next frame).
- Where: `retardedDelay` in `src/lib/step_retarded.ts`, `pastMost` in `src/lib/step_past.ts`, `seeLine` in `src/lib/step_seen.ts` (the
  habit, in `pastMost`'s comment: a delay is held within the longest a light's time of the field can be).

### A closing that named a simplification's yes over code that had none (2026-12-14)
- Missing: a list of the simplifications' yeses by symbol, so a remainder that names one can be read against it.
- Where: `docs/physics_plan.md` ("Left as it is, with the reason"; the habit: grep each simplification a remainder
  names for "standing word" over its code before the package closes).

### A past's trap read on the step's model (2026-12-14)
- Missing: a reading of a field's fill on the step's model beside `olderPart` in `scripts/laws/birth.mjs`: the
  count off the place the field stands at, step by step, until it holds at its leak.
- Where: `scripts/laws/step_model.mjs`, `scripts/laws/birth.mjs`; the habit in `docs/checks.md` ("A past's span is
  read against how long its field takes to stand").

### Light a moving hole's march flung past it at Light Crossing 3 (2026-12-14)
- Missing: light's clock (and matter's, the law "a falling star keeps its clock's root") where g_tt is above 0
  beside a moving hole, in `spunTime` of `pair_metric.ts`: within 1 / (1 - v) r_s along a moving hole's motion
  light heading against the shift has no future root, which `spunTime` clamps to a clock of 1e15.
- Where: `spunTime` and `timeOf` in `src/lib/pair_metric.ts`, `lightAt` and `movingMarch` in
  `src/lib/blast_echo_moving.ts` (the habit: a march that breaks within 1.3 r_s of a moving hole, print the pair
  metric's g_tt there first, `pairMetric`'s out[0]).

### A remainder that named the moving pair's echo for a camera only a lone hole has (2026-12-14)
- Missing: a list in `docs/scene/comoving_camera.md` of every part of the frame that reads the lens's camera, each
  with the file its ray is in.
- Where: `docs/scene/comoving_camera.md` (the habit: read `comovingAt` before a task of that camera), `comovingAt`
  in `src/lib/scene.ts`.

### A Target that drew places through a camera that sees none of them (2026-12-13)
- Missing: a lab command that maps a frame's places through a camera's sky (which have a ray, which have two,
  which none), so a change that moves the camera is read over its places before it is written; past the
  growth's horizon a static place reaches the comoving camera only within asin(s / (g D)) of the hole.
- Where: `comovingSeen` in `src/lib/lens_trace.ts`.

### A word the record keeps from frame to frame, written at one frame's end of two (2026-12-13)
- Missing: one block of a frame's end both join, or a line in `docs/render.md`, "How a per-particle value joins
  the record", naming the past's block (`SPACE_PAST_GLSL`) beside main's.
- Where: `src/lib/step_space_past.ts` (the habit: a value the record keeps is written in both ends), `step_space.ts`.

### A bound of the step's piece with no room beside pieceSpan's twin (2026-12-13)
- Missing: `step_laws.ts` cut by what its functions do (its TypeScript twins of the piece's span, `pieceSpan`,
  `ownSpan`, `farSpan`, `fieldRoom`, apart from the GLSL it joins), so the next law of a piece finds its home; it
  stands at 399 of the 400 lines `scripts/step_parts.mjs` allows.
- Where: `src/lib/step_laws.ts`, `src/lib/step_kerr.ts`; `scripts/step_parts.mjs`.

### A law's uniform for the composite sent only by the renderer (2026-12-13)
- Missing: rows of the composite put from the scene's composite object by their names, so a law's uniforms join
  the pass with no line of `particle_renderer.ts`.
- Where: `src/lib/particle_renderer.ts`, where holeOval's rows are put.

### A new table for the step with no texture unit free (2026-12-13)
- Missing: a free texture unit (all 32 taken), or a table packed beside another.
- Where: `src/lib/texture_units.ts`; `docs/render.md` ("Uniforms go through the dirty-checked setters").

### A ring's lost angular momentum read off a disc the horizon feeds (2026-12-13)
- Missing: `measure()` telling the matter born since a mark (a field's first generation) from what was made anew,
  with that cohort's L and distances (`momentum` reads a disc fed in a steady state); and the step's model holding
  the gas, so a gas ring is read in Node.
- Where: `momentum` in `src/lib/scene_measure.ts`, `scripts/measure.mjs`; the habit: a ring's loss is read with
  `node scripts/lab.mjs step --engine --shader-birth --set '{"orbitSpread":0}'`, whose ring line reads one ring.

### A step's change judged by the one case it makes exact (2026-12-13)
- Missing: a lab command that runs a change of the step's model against master's model and against pieces finer,
  over a field of a scene, and prints each body's offset on the frame (median, 90%, 99%, and how many pass half a
  pixel).
- Where: `stepModel` in `scripts/laws/step_model.mjs` (`fine`).

### A traced disc's band past seven radii drawn as specks (2026-12-13)
- Missing: the cause (`discReach` came to 7.85 radii, inside the map; the flow's gate reads no spread), and a
  traced band as wide as its heat reaches; a band whose births thin out toward its outer edge, so the disc ends
  where its light does and not at a cut. 4.1 and 5.8 (to 7.0 radii) trace; 4.45 with `flowASpread` 6.5 does not.
- Where: `flowASpread`, `flowTrace`, `drawDiscMap` (particle_renderer.ts), `discReach` (scene.ts);
  `films/dolly_zoom`.

### A shift's size round a spinning hole read by a tracer of one's own (2026-12-13)
- Missing: `lab.mjs` reading the step's shift as a card rounds it over a frame of matter in the equator, against
  Kerr's rays (`kerrReach`), at a spin and a tilt, so a size round a spin is one command.
- Where: `kerrReach` in `scripts/laws/direct.mjs` (the habit: a size is read off its crossings, each a place on
  an orbit and the photon's p there), the law "Round a spinning hole a particle's light is shifted" in
  `scripts/laws/rays.mjs`.

### A galaxy of flows: a light that thins outward, a round bulge, one light at two speeds (2026-12-13)
- Missing: a band's light along its radius (an exponential disc, a Sérsic or Hernquist bulge; radii are drawn
  evenly now); orbits tipped by Thickness (height is added to the circle, so orbits shear); a flow's stroke as an
  exposure, its light spread over its path and added (it holds its head's light and keeps the brighter of two);
  births clumped along an arm (its knots) and a dust lane on its inner edge.
- Where: `placeAt` and `band` in `src/lib/line_shaders.ts`, `docs/scene/flows.md`; knobs/flows.md, "A spiral
  galaxy is three flows" (the habits); `films/too_fast` 59 to 64 s and both takes' rims.

### A law's reference with the hole left out (2026-12-12)
- Missing: a law's reference written with every body of the scene it runs in: de Sitter's geodesic, the hole left
  out, held the step at 1.07% where Kottler's, the hole in, stood 5.4% off it.
- Where: the law "… comes in as deep as Kottler's geodesic does" in `scripts/laws/birth.mjs`.

### A number added to the pair's clock, laid by hand four times (2026-12-12)
- Missing: one function that lays a clock (PAIR_CLOCK) from a stepped pair and its knobs, which the four call.
- Where: `sceneClock` in `src/lib/scene.ts`, `clockOf` in `scripts/mirrors/rows.mjs`, `steppedPair` in
  `scripts/laws/echo.mjs`, the moments `blast_echo_moving.ts` refits (`echoMovingFrame`); the habit stands over
  `PAIR_CLOCK` in `src/lib/pair_clock.ts`.

### A spin along the line of flight read with exact zeros (2026-12-11)
- Missing: the spin's axis and the swirl's laid exactly along the line of flight at Spin Tilt 0 and 180 (and
  exactly across it at 90), so a branch that asks "along" needs no tolerance; sin(pi) is 1.2e-16.
- Where: the spin's and the swirl's axes in `scene.ts`; `along` in `src/lib/newborn_swirl.ts` (the habit: read an
  axis along a line within 1e-12 of its size).

### A light echo's delay counted the grain's distance twice (2026-12-10)
- Missing: a law of the front's seen radius in the blast's plane, ct = R for a far camera, read off the
  composite, and the matter front's on a sheet at depth, r + (Matter Speed)(tau - r); the mirror rows hold the
  grain's numbers, and the law of the echo's gate (`scripts/laws/blast.mjs`, "A slow matter front") works it
  out beside the shader, not from its text.
- Where: `BLAST_ECHO_MAIN` in `src/lib/composite_show.ts`, `docs/scene/echo.md`.

### The census's sweeps hold the whole field inside the second hole (2026-12-09)
- Missing: a set of runs for the field's past whose field stands outside every horizon; the sweeps lay every
  slider at a share of its range for the uniforms' sake.
- Where: `scenesOf` in `scripts/gl_calls.mjs` (its header says what to read before a run is a check),
  E13 under "Left as it is" in docs/physics_plan.md.

### Kerr's circle near a fast spin set going below its speed (2026-12-09)
- Missing: the floor of `circleSpeed`'s root at the photon orbit's root, in both twins (it floors at a tenth of
  r^1.5, which at spin 0.998 reaches 0.78 r_s, past the prograde photon orbit; the mirror row `kerrCircle` holds
  the twins to each other, not to nature).
- Where: `circleSpeed` in `src/lib/kerr_orbit.ts`, `kerrCircle` in `src/lib/step_kerr.ts`.

### A law of the trails held at the default Trail Fade alone (2026-12-09)
- Missing: a model of the trails' format among the laws, so `pnpm test` meets the rounding (F2's trails read 6 to
  27% short at Trail Fade 0.01 on a 240 or 360 Hz display).
- Where: `OWED_MOST` in `src/lib/particle_renderer.ts`, `scripts/laws/light.mjs`, `scripts/light.mjs`.

### A past guessed from the code, four to sixteen orders short (2026-12-09)
- Missing: the sweeps' own pasts (E13 under "Left as it is" in docs/physics_plan.md), and `space.mjs check` naming a
  past longer than a render carries.
- Where: `PAST_MOST` in `scripts/gl_calls.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### A birth judged by its first seconds near the hole (2026-12-09)
- Missing: `measure.mjs --born` printing what stands past the column unasked (its header says how to read
  it meanwhile).
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`.

### Main-thread arithmetic that allocates nothing in the source and still fills the heap (2026-12-09)
- Missing: a check in `pnpm test` counting the young heap's collections over a scene's frames (V8 boxes numbers;
  docs/render.md, "The per-frame path allocates nothing", says how to count it).
- Where: `src/lib/magnetosphere.ts`, `settleSteps` and `bornSpeed` in `src/lib/particle_simulation.ts`,
  `sphereMet` in `src/lib/orbiters.ts`.

### A law of birth given to the card's rebirth alone (2026-12-08)
- Missing: one text of a birth both read, or a law holding the two to the same record.
- Where: `spawnParticle` in `src/lib/particle_simulation.ts`, `rebirth` in `src/lib/step_birth.ts`.

### A photon held at the photon sphere, to read its circle off a still (2026-12-08)
- Missing: a knob that sends one photon at a chosen impact parameter (knobs/sheet-light.md gives the search
  meanwhile).
- Where: `gridFrontX`, `gridPhotonCount`; `tracePhoton` in `src/lib/photons.ts`.

### Where growth and a pull are even, in the whole field (2026-12-06)
- Missing: a field that can be a sheet across the sight (knobs/particles.md, "Expansion", gives the side
  view meanwhile).
- Where: `films/standoff/standoff.js`.

### A pair that spiralled in stays one hole when a live film loops (2026-12-05)
- Missing: a live film's wrap restarting the pair (knobs/companion.md gives the hold key meanwhile).
- Where: `stepPair` in `src/lib/companion.ts`, `film_in_scene.ts`.

### Reading where a ring stands off a tracer's still (2026-12-05)
- Missing: a profile of brightness by radius from `space.mjs`, beside `still` (knobs/black-hole.md reads it
  meanwhile).
- Where: `space.mjs still`; `gravityInertia`, `lensingEnabled`.

### Rings at equal steps along the well's surface (2026-11-27)
- Missing: a Ring Spacing at equal steps along the surface, cleared round the shadow as the scene's lines
  are (knobs/space-grid.md gives the film's own rings meanwhile).
- Where: `gridRingSpacing`; `RINGS`, `WALK` in `films/fourth_dimension_pop/clips/06_above.js`.

### A body that fades in or out over a hole showed the hole through it (2026-11-27)
- Missing: a word of the chapter kit for "the picture comes up after the title" (craft/shapes.md gives the
  black rect meanwhile).
- Where: `films/fourth_dimension_pop/clips/05_sheet.js` to `08_ripple.js`.

### A pair's ripple not seen until the merger (2026-11-27)
- Missing: a lift that falls off near the wells (a knob); any lift that raises the far crests more folds
  them into a crease.
- Where: `PAIR`, `WAVES` in `films/fourth_dimension_pop/clips/08_ripple.js`; knobs/companion.md.

### A film's globe loses its red under clouds on a card's own GL (2026-12-26)
- Missing: the line at fault, by which bare sea is drawn cyan there (NVIDIA's GL, Electron's `--use-angle=gl-egl`), right without `clouds` and
  at the edge, where a pixel is several rays. Meanwhile: a globe with clouds is drawn by Vulkan or Direct3D.
- Where: `main` of `GLOBE_FRAGMENT` in `src/lib/globe_shader.ts`, past `cloudsOver`.
