# The sources: the audit's findings still open

The audit of 07.12.2026 read the engine at `9043e5a`: the step by the auditor (`step`), the lens, disc, ring,
sheet and waves (`light`), `scene.ts` and the bodies (`bodies`) and the settings, agent API and checks
(`registry`) by three subagents. A package cites `light 2.3`: the source, the goal (1 simplicity, 2 realism,
3 systematization), the item; the registry has one list (`registry 4`). Only findings an open package cites
stand here, cut to what is still open; the reports whole, in Russian as delivered, are
`git show d6144f2d:docs/physics_plan/audit_<step|light|bodies|registry>.md`.

**Confirm each finding at HEAD by its symbol** before anything changes: it was read at `9043e5a` (the line
numbers in the original reports are that commit's), and the code has moved since. Read in the code, nothing
run: no number here was measured. [inferred] marks what was worked out and not read; it is also confirmed in
numbers or on a still.

## step

- **1.2 Every law once for `hole` and once for `second`.** In `stepSpace`: the pull, the turn of space and
  the ring's light, each written twice. `STEP_KEYS` carries the pairs by name (`holeX`/`companionX`,
  `captureRadius`/`companionCapture`, `spinRight`/`companionSpinRight`, `holeWorldX`/`companionWorldX`,
  `holeVelX`/`companionVelX`).
- **1.4 A particle's kind is packed into a number that means something else.** `place.w` is the share of the
  flight speed and the kind: above 0 it flies, 0 matter in orbit, −1 a torn star's debris, `SHEET_PLACE` (−2)
  the sheet, `LINE_PLACE` (−3) and below the magnetic field, `GAS_LEAST` a bound. `look.y` is `CLAIMED` plus a
  rank or 0; the sign of `style.y` is the side of the holes, of `deposit.z` which hole; a colour's bytes ride
  in a float under `COLOR_KEPT`. The comparisons are spread over the step.
- **1.5 Not physics, in the step.** `stepShape` with `SHAPE_SPOT_GLSL`, `claimRank` and the census shaders;
  the reveal behind a blast (`s_revealRadius`); the pulse; the light a capture and a skim leave in the ring
  (`s_ringCaptureEnergy`, `s_ringSkimEnergy`).
- **1.7 Numbers with no name and no knob.** `0.02`, Orbital Force's multiplier; `0.5`, the least a frame's
  Viscosity leaves of the speed round the hole; in `magnetise` `0.9` and `1.1` of the last stable orbit,
  `0.8` and `1.2` of the lever, `0.5` and `2.0` of Field Height, `0.25` of the distance; `0.05`, the scatter
  of a torn star's debris; a newborn's alpha `0.3 + 0.7` and speed `2 + r^5 * 98`; the floors `0.1` in
  `circularSpeed` and `0.004` in `climbed`; `1.2` and `1.5` in `sheetBirth`, `1.05` and `0.5` in
  `orbitBirth`; `EXPANSE_SIDE`, `EXPANSE_MIDDLE`, `SHEET_ESCAPE`, `MOST_BETA`, named with no word on whether
  frame time, memory or precision holds them.
- **1.8 Streams of random numbers told by magic multipliers.** Each `own*` function draws from a pair of
  constants of its own; nothing lists the streams, so two could collide unseen.
- **2.8 The last stable orbit is 3 r_s whatever the spin**, in `magnetise` and in `discHeat`.
- **2.9 Viscosity removes angular momentum** and carries none: `around * max(1.0 - s_viscosity * turned,
  0.5)`.
- **2.10 The gas is a map of means.** One map round the main hole, in its equator (`gasOfMain`); `gasMeet`
  relaxes a particle toward its cell's mean; `gasPush` pushes with a sound speed of Pressure times a circular
  orbit's speed. No energy, no height, nothing round the second hole.
- **2.11 Two holes are two pulls added**, each with its own `wellPull` about itself (since E16 the static
  metric of two still holes where the knobs are nature's).
- **2.12 Light.** `dopplerShift` is exact but takes the straight line to the eye, and its light is
  `exp2(s_beam * shift)`; `heated` is the fourth power of `discHeat`.
- **2.14 Expansion's redshift is its own knob.** `expanded` carries a particle from the field's middle by
  `exp(s_expansion * s_frameScale)`; `stretched` takes 1 + z = 1 + Far Redshift times the share of Field
  Depth, whatever `s_expansion` is.
- **2.17 A torn star's debris is scattered by free numbers**: `0.05` of its distance and Debris Spread of its
  speed (`burstBirth`), not by the tide's energy.

## light

- **1.1 The composite holds the show among the laws**: the title's dust, the nebula, the cosmic web, the
  blast's echo, the star, the planet and the film look beside the waves, the lens, the shadow and the rings.
  The clean form: the sky, the lens, the bodies and the film in parts of their own, as `KERR_GLSL` is.
- **1.2 Laws written twice, held by a comment**: `kerr_glsl.ts` and `kerr_trace.ts`; `disc_glsl.ts` and
  `disc_trace.ts`; `traceSweep` and `lens_trace.ts`; `dent`, `sheetSlow`, `sheetSpace` and `space_grid.ts`;
  `discHeat` in `disc_glsl.ts` and the step; `weakAdds` and `weakDelta`; `sheetSpot`, `sheetDistance` and
  `contour`.
- **1.3 Copies.** The main and the second hole's rings; the wave in the composite and on the sheet
  (`waveReach` and `sheetReach`, the angles' signs turned by JavaScript in `space_grid.ts`); the ray's
  integrator in `photons.ts` and `sheet_marks.ts`; `carlsonRF` in three places, Gauss's nodes in five, a
  stroke's capsule in several vertex shaders.
- **1.5 Sentinels in numbers.** The sign of `a_style.y` (in front of the holes); `u_sheetWell.w < 1` (a hole,
  else a star's radius); `u_turnX.w > 0` (3D); a photon's capture −1; `FRONT_UNREACHED = 10000`.
- **1.8 A comment against its code.** The one over `cosmicWeb` says nothing at these scales bends it;
  `cosmicWeb` reads `samplePx / u_pixelRatio`, the bent ray.
- **2.3 Matter behind a hole is bent as sky infinitely far away.** The layer is a screen texture read along
  the bent ray, rays past its edge mirrored. `lensShare` = d / (D + d) reaches 1 by Front Depth 2; in the band
  a stroke is drawn into both layers, a particle whole into one (`ownShare`). Ray Image gives the primary
  image alone, within Image Reach 6, for Kerr from Schwarzschild's table. The law: each point has its own
  b(r, ψ) and its second images; honestly, `rayShift` at each end of a stroke and a second pass for the
  second image.
- **2.7 The traced disc knows neither the spin nor the flow's speed.** The sky goes through `kerrRayFrom`
  under a spin, the disc through Schwarzschild's `discRadii`. `discShift = sqrt(1 - 1.5/r) / (1 - ΩL)` is
  exact for a Keplerian orbit and a far observer, and reads neither Swirl nor the flow's drift. Inside the
  last stable orbit the orbit stays circular down to `DISC_CLOSEST_ORBIT = 1.55`, where nature falls.
- **2.8 Disc Heat is a Newtonian disc with a plateau**: T ~ r^(-3/4) (1 - sqrt(r_in/r))^(1/4), r_in = 3 r_s at
  any spin, the heat held at its most inside 49/36 r_in. Nature: Novikov and Thorne, r_in down to 0.62 r_s
  with the spin, T → 0 at the last stable orbit and a dark gap to the ring. Absent: the angle of emission,
  limb darkening, returning radiation, thickness. Its colour is a mix toward the ring's two colours, not a
  black body.
- **2.9 The picture is a snapshot of one coordinate time.** Every order of image reads the current frame;
  each half turn round the photon sphere adds about 16 GM/c³. Only the Horizon Grid and the light on the
  sheet count a delay. [inferred]
- **2.10 g⁴ and T⁴ act on screen values**, about g^8.8 in light. [inferred]
- **2.11 The photon ring is drawn**, a line at the shadow's edge (the right place) lit from the captures, its
  Doppler at a free angle (F5's Now). Nature: the n ≥ 1 images of the matter that shines, the azimuth moved
  by nπ, brighter where the gas comes on.
- **2.15 Light Front, Photons, Light Path.** The index `(1 + q)^3 / (1 - q)`, q = r_s / 4ρ, is exactly
  isotropic, and the Shapiro delay exact as ∫n dl. The fast march (192 × 112, second order) gives the first
  arrival alone; neither the spin nor the second hole bends this light. `tracePhotons` is handed neither
  Strength nor the field: above Light Front's Strength 1 the photons and the band part.
- **2.16 A stroke's shift; bodies with no lens of their own.** g = sqrt(1 − β²) / (1 − β·n) is exact, but n is
  the straight line to the eye, not the bent ray. `particleBeam` is 3 by default, the disc's 4: a surface's
  brightness goes as g⁴, as the disc's knob has it. The flows drawn as strokes and the orbiting stars have no
  Doppler.
- **3.2 A shift into colour, five ways** (F1's Now lists them). The clean form: one `shifted(colour, g)`.
- **3.5 "One medium for light" is a convention**: three copies of the medium and three strengths
  (`gridFrontStrength`, held at 1 or more; `lightPathStrength`; none for the photons).
- **3.6 Numbers of the picture with no knob.** `rayTorn`'s quarter radius and sixth of a turn; the lens's
  core for the waves `0.5 * u_horizon`; the wave's near zone `share * share`; the ring's Doppler (0.5, the
  cube, the squared contrast); `shiftedLight`'s octave either way and floor `max(…, 0.2)`; the Lensed Grid's
  decades; `DISC_CLOSEST_ORBIT`, r_in = 3 and the plateau of 49/36; Light Front's zone (its outer tenth and
  "halfway"); `FIELD_RING_DASHES`, `FIELD_RING_FILL`; the ring's blur and saturation (`ring_energy.ts`); the
  planet's terminator; `TITLE_HALO_GAIN`, `TITLE_FALL_GAIN`, `* 1.15`. Keeping the rule, with a comment on
  cost or precision: `TRACE_FAR`, `1.00001`, `TAKEN_AT`, `FIELD_FLOOR`, `2.03`/`0.6`, `DISC_MAP_SIZE`.

## bodies

- **1.1 `advance` is one function of 1 820 lines**: 336 locals, 558 distinct `state.*`, 304 lines of plain
  copying (into `composite`, `settings`, `title`). Its concerns: the clocks and the pair, the hole's spring,
  the camera's pose, the bodies' projections, the step's numbers, the stars, the flows, the title, the
  composite, sky and film, the sheet, marks and grid. The clean form: an orchestrator of some ten functions,
  the copying a table of key to field beside the specs.
- **1.4 Laws written twice, held by the comment "A change to that law in the shader changes it here"**:
  `dragRate` (`sheet_marks.ts`) and `spaceTurn`; `orbitRate` and `circularSpeed`, `magnetise`, with the floor
  `Math.max(1 - share, 0.1)`; `marksView.light` and `lightIn`; the flow's pace (`scene.ts`, by `stepFlow`'s
  call) and `pullAt`, without Pull Falloff and Relativity, so they part off Pull Falloff 2; `orbiters.ts` and
  `ownClock`, `wellPull` and the reddening; Ω_H three times in `scene.ts`.
- **1.6 A hidden channel through module variables.** `shapeWell` → `layFlatSheet` → `laySpaceSheet` →
  `placeSheet` talk through `flat`, `space`, `shapeShare`, `shapeRim` (`space_grid.ts`); the same in
  `beams.ts`, `sheet_marks.ts`, `lens_trace.ts`. Shared by every scene of the thread (a film's render has two)
  and outside `carried`; safe today, as each is worked out before it is read.
- **1.7 The blocks' order is held by comments.** `placeSheet` before the flows' loop, the flash (which reads
  `grid.anchorX`, `grid.throat`) and `layMarks`; `stepOrbiters` after `equator`, `settings.ringEnergy` and
  `seenTurn`, with `settings.burst = 0` set early and armed after; `waveSheet` after `composite.pairWave`;
  the disc's loop after `traceU` and `stepFlow`; `marked` worked out long before it is read.
- **1.8 The show among the laws**: the title's layout in `advance`; the library of shapes, the shake, the
  film, the bloom and the grade. The clean form: the title is an input, as a planet's map is.
- **1.9 The state a seek needs is copied by hand**: `carried` and `HELD`, numbered slots in three places. A
  new `let` without its row in `held` comes back wrong after a seek, in silence. Derived state is copied too
  (`frame`, `settings`, `blast`, `titleLife`).
- **1.10 Two arguments of time** and **1.11 Euler on the main thread** (D3's Now): `stepSpring`'s result hangs
  on the frame rate, where the shape's spring in the step has a closed form.
- **2.4 The stars' integrator.** Leapfrog of second order, a substep of at most 0.12 r_s/c, 24 at most: at the
  default 0.65 r_s/c a frame, 6 substeps; at Size 1% 5.2 r_s/c and a substep of 0.22, precision falling in
  silence. Far Clock sets a substep's length from its start, so the reversibility and the energy the comment
  claims hold only at Far Clock 0. [inferred: the consequences]
- **2.5 Capture and tearing are tested once a frame.** A small hole or a long frame lets a star step over
  the sphere; inside r < 1 its pull is held (`heldSq`) and it comes out the other side. The real thing costs
  one comparison a substep. [inferred]
- **2.6 A tidal disruption is a fixed radius**: `torn = r < tuning.tidal && r >= taken`. Nature: r_t = R⋆
  (M_bh / M⋆)^(1/3), and a star has neither mass nor radius. The debris is `orbitTidalShare` (10%) of the
  whole field, its mass not kept, one star's a frame (`!orbiters.torn`).
- **2.7 The stars are test bodies, deaf to the field's knobs**: neither Gravity, Pull Falloff nor
  Relativity; a knob of their own for the spin (`orbitDrag` against `frameDrag`). The second hole pulls by
  Newton, its spin acts not, its slowed time is not in Far Clock though it is in their light. While a hole
  forms, the field's mass grows with `blackHoleFormed` and the stars' is whole.
- **2.10 The merger.** The chirp stops at Orbit Floor: 2 f_orb ≈ 0.058 c/r_s against the ringing's ≈ 0.086, a
  jump of 1.5 that Handover smooths. [inferred: the numbers]
- **2.11 The supernova is a show.** Exponentials of Blast Clock; matter flies at `matterSpeed` 0.4 c (nature
  0.03 to 0.1); the particles take no push, only `speedBoost` and `revealRadius`; the mass appears with
  `blackHoleFormed`, though the progenitor had it.
- **2.12 The flows are kinematics.** A free fall as r^1.5 with no L and a Keplerian turn at once, which do not
  agree; no L kept, no viscous drift v_r ~ α (H/R)² v_K, no pressure, no last stable orbit, no second hole.
  Gravity Pace ties Swirl to sqrt(GM/r³) / 2π and Life to the time of the fall, 0 by default and inert on a
  flow measured in metres.
- **3.2 The merger has its own clock** (D4's Now), against "an event in time is a setting on a clock"; `view.spin`
  is state with no knob too.
- **3.3 Numbers of the picture with no knob**: the shape of Camera Float; `3 * band`, `2 * (pair.gap +
  band)`; the threshold of half a radius a frame; `0.1 * pivot`; `0.5` under reduced motion; where the merger
  starts and its curve, `MERGED_SPIN_MAX` (`companion.ts`); a newborn's `0.3 + r * 0.7` and `2 + r^5 * 98`
  (`particle_simulation.ts`); `easeOutCubic` (`title_life.ts`); the window 0.9 to 1.1 of the last stable
  orbit (`sheet_marks.ts`).
- **3.4 Defaults in two homes**: the `frame` literal (`scene.ts`), `createStepSettings` and
  `createOrbitTuning` repeat `particle_store.ts`'s, dead, overwritten every frame.
- **3.5 Validation is spread**: the ranges are the specs', and `advance` clamps again here and there, as
  `flows.ts` does.
- **3.6 One generator for all** (D5's Now). The clean form: a stream a subsystem, or a counting hash as
  `chance` is.
- **3.8 What hangs on the frame rate**: the stars' substeps and capture tests, the spring, `view.swing`, and
  the differences of two frames `holeVel` and `metresPace`. On the page `pacedFrameMs` and the cap of 6
  frames keep the scene's time off the wall's, on purpose.

## registry

- **4 One law in several texts, held by prose**: `dragRate`, `lineRate` and `layFieldLine` against the step;
  the field's gravity in GLSL and the stars' in `orbiters.ts`. The clean form: one text of the law (as
  `BEHIND_GLSL`, `SHEET_GLSL`) and a test of a particle and a star on one orbit.
- **5 One thing under a name on each layer.** Store to step 56 copies, 39 renamed; store to composite 152, 54
  renamed: "Particles on Sheet" = `gridRide` = `u_ride.x`, Inertia = `gravityInertia` = `inertia`, Field
  Depth = `farZ` = `holeDepth` and `gravityDepth`, Orbital Force = `orbitalStrength` = `orbitSense`.
  `orbitEscape` is the stars' setting in the store and a consequence of `gravityReach` in the step. Prefixes
  cross categories (`grid*` covers two, `star*` the supernova and the background, `orbit*` the stars and
  `fieldOrbit*` the matter). The clean form: the step's and the uniforms' names made from the key.
- **7 A new setting is written in some twelve places**: `ParticleState`, its default in `particle_store.ts`,
  `SIMULATION_SETTING_KEYS`, the spec, the description, the row of `settings_body.tsx`, `knobs.md`, a line of
  `advance`, `StepSettings`, `STEP_KEYS`, `createStepSettings`, `s_<name>` in the shader; for the composite a
  uniform, its `setUniform` and its declaration. The clean form: one declaration, from which the store's
  type, the list of keys, the panel's rows and the step's names are made.
- **10 The structure follows the pipeline, and its files do not fit a read**: `advance` is one function of
  1 820 lines; the composite has 340 uniforms, 106 of them `vec4`s whose parts are named only by a comment
  (as `u_shape[8]`, `u_ride`). The step's `#define s_<name>` made from one list is the pattern. The clean
  form: a law's block is a module (its reading of settings, its GLSL, its uniforms packed with named fields).
