# The physics plan

The audit of 07.12.2026, at commit `9043e5a`, read the engine for three things: what breaks the simplicity
of the simulation's code, where its physics leaves nature, and where it fails the agents that drive it.
This is what it found, cut into packages: each is one task for one agent in one worktree.

## Taking a package

1. Choose one from **Order** whose "Waits for" is done or empty.
2. Read its section in its file, then the findings it names in the sources.
3. Confirm the finding at HEAD, by the symbol: the sources' line numbers are those of `9043e5a`. A finding
   marked inferred is confirmed in numbers or on a still before anything is changed.
4. Do it. `Done when` is the bar, beside the checks CLAUDE.md gives the change's kind.
5. Land it: the same commit deletes the package's section and its row of **Order**, and writes the law it
   settled where it lives, in place of the text it replaces: its part's file of `docs/scene/` (`docs/scene.md`
   names it), a setting's description, CLAUDE.md. A file left with no
   package is deleted. A package that turns out done already, or untrue, is deleted the same way, with
   the reason in the commit.

## What every package keeps

CLAUDE.md holds the rules; these are the ones the packages meet most.

- "Working here": a worktree of its own; the friction log.
- "Checking a change": build and lint; the audit when a setting, a preset or a film's key changes;
  `bench.mjs passes` before and after for the per-frame path, which replace the pass's "Now" in
  `docs/frame_cost.md`.
- "Render performance": the per-frame path allocates nothing, an effect is gated, and each loop of the
  step is called in one place.
- "Driving the scene as an agent": a number that shapes the picture is a knob; where physics gives its
  value the knob is a multiple of it and 1 is the real thing.
- "Earlier films": a package changes a law or a default outright, and names no film as its cost.
- `docs/scene/`: the file of the part, read before the change and corrected by it where it stands.

Where a `Done when` gets its numbers: `pnpm test`, `window.space.measure()` (`node scripts/measure.mjs`
reads it from a shell), a tracer still (the `space-scene` skill), or, for the field's step on the card,
`node scripts/lab.mjs step`. A package that moves the step's text and is to move no number
proves it from the shell: `node scripts/step_hash.mjs` (the same text) or `node scripts/step_pair.mjs
same` (the same bytes written, and each text's time a step; `compile` for the cold compile).

"A law of A2" in a package is a law of `pnpm test`: a file of `scripts/laws/` holds its subject's, and
the header of `scripts/laws.mjs` says how one is written. A law the engine does not keep yet may stand
there already, entered as `waiting` for its package and printed at every run with the engine's number:
the package's change enters it as a law.

"A mirror" in a package is a law written twice and held by `pnpm test`: a row of
`scripts/mirrors/rows.mjs`, whose header gives a row's shape, with the shader's function read in Node and
no graphics card. A row may stand there before a card holds it, too: it `waits` for its package and is
printed at every run with both numbers. `node scripts/lab.mjs mirrors` runs the rows on the card itself,
`shaders` builds every program with the driver and `step` runs the field's step on records.

## The sources

Four files of `docs/physics_plan/`. A package cites a finding as `light 2.6`: the file, the goal's number
(1 simplicity, 2 realism, 3 systematization), the item. The registry's findings have one list: `registry 3`.

| Cited as | File | Who read what |
|---|---|---|
| `step` | `audit_step.md` | the auditor: the particles' step, `field_step.ts` |
| `light` | `audit_light.md` | a subagent: the lens, the disc, the ring, the sheet, the waves |
| `bodies` | `audit_bodies.md` | a subagent: `scene.ts`, the stars, the pair, the flows, the blast |
| `registry` | `audit_registry.md` | a subagent: the settings, the agent API, the checks, the friction log |

The three subagents' reports are as they were delivered, in Russian. The auditor read again the lines
behind B1 to B4, D1, D4, D5, E1 to E4, E6 to E8, G2 to G4 and G10, and part of those behind B6 and D3;
what else the subagents report was not read a second time. Nothing was run: no build, no bench, no film,
no still.

### Corrections to the sources

- `bodies 2.2` gives a lone ringdown's real pitch and length as 0.309 and 2.163. Those are
  `RINGDOWN_PHYSICAL_FREQUENCY` and `RINGDOWN_PHYSICAL_DECAY`, in c / R and R / c. The knobs multiply
  them: nature is Wobble Pitch 1 and Wobble Length 1, against the defaults 0.28 and 5.1 (Q1, E8).
- The registry's closing list counts `particleBeam` 3 among the defaults that are real. A surface's
  brightness goes as g^4, as the disc's knob has it (F1).
- `light 2.6` is settled: the second hole's ring is the ray's from where it stands, near a hole too (B1;
  `docs/scene.md`, "Its ring is the ray's from where it stands").
- The costs the sources guess ("+0.1 to 0.3 ms", "hundreds of steps a pixel") were not measured.

## The operator's decisions

Four packages change what the scene is, which is the operator's to say. An answer is written here, with
its date, by whoever receives it.

| | The question | Recommended | Opens |
|---|---|---|---|
| Q1 | Which defaults move to nature's values (where Nature leaves Default: `audit.mjs --nature`): all, or which? | See the Nature preset first (C2). Move the field's three (Inertia, Orbital Force, Gravity Reach) together, after E3 | the field's three, the defaults of E4 and E8 |
| Q2 | Does light add, in place of the brighter-of-two stamp CLAUDE.md lays down? | Decide on a lab film of both | F2 |
| Q3 | Does the flat mode become the 3D camera looking straight on, its own laws gone (the bell over depth, capture at any depth)? | Yes: it halves the step's laws | G1 |
| Q4 | Does the stylized lens leave the engine (eight knobs that do nothing under the default lens)? The neutron star's show left it on 09.12.2026 | Take it out | its removal in G5 |

- 07.12.2026: the operator skips E5 (the spin, for matter) for now. It is taken at the operator's word
  alone, and F7, which waits for it, with it.
- 08.12.2026, Q3: yes. The flat mode becomes the 3D camera looking straight on, and G1 is open.
- 08.12.2026, Q2: as recommended. A lab film puts the two laws side by side on the operator's screen, and
  F2 lands only once the operator has chosen on it.
- 08.12.2026, Q1: as recommended. The operator sees the Nature preset (C2) first; then the field's three,
  Inertia, Orbital Force and Gravity Reach, move to nature's values together, after E3. The rest of E1's
  table keeps its defaults, and E4 and E8 keep theirs.
- 09.12.2026, Q1: the operator has seen the Nature preset and approves it. E1 is open.
- 09.12.2026, Q2: light adds, by the operator's standing word (CLAUDE.md), as recommended on the lab film:
  a particle's stroke lays the light it gives off over the frame, whatever its speed, and strokes add in
  linear light, in place of the brighter-of-two stamp. F2 landed with it (`docs/scene.md`, "A particle's
  light adds").
- 09.12.2026, Q4, in part: the neutron star's show leaves the engine, everything of the star that nature
  does not draw: its veins and their noise, the plasma's flow, the lit rim and the glow, with no knob, flag
  or preset keeping them. Done the same day; the star's face is its heat, its light and its dipole's loops.
- 09.12.2026: E1 landed: the field's three stand at nature's values by default. Where Nature still leaves
  Default, `audit.mjs --nature` lists, each key at its default until the operator's word: the 14 the
  operator kept on 08.12.2026, and the stylized lens's Twist and Reach, which act only with Ray Traced off
  and wait for Q4.
- 09.12.2026, Q4: the ray-traced lens, the default, is the only lens. The stylized lens leaves the engine
  with everything that serves it alone: the switch between the two (`lensingTraced`), the eight knobs that
  act only under it (Reach, Bubble, Falloff and its Pivot, Twist and its Limit, Fold Limit, Core) and the
  second hole's Lens Style, which blended its shape into that hole's lens, with no flag, preset or mode
  keeping it. Done the same day; Twist and Reach, which E1 left at their defaults for this answer, went
  with it. Q4 is closed.
- 09.12.2026: rule B of the jets' field, taken as recommended under the operator's standing word: below
  σ 1 the field also carries the table's gas that leaves for good, unbound (−u_t ≥ 1, worked out when the
  table is built) and moving out. Its simplification, the gas's own energy without its heat and its
  field's share, has its yes over `jetHolds`; E11 brings nature's law and waits for the operator's word on
  the link it is fetched over.
- 09.12.2026, taken as recommended under the operator's standing word: a field the flight does not carry
  away keeps its whole past, two falls from rest, nature's law, however long it runs; no past is cut. At
  Pull Falloff 2 (Newton's, the default) that is seconds; past 4 it grows to minutes, days and years. E13
  brings it to seconds at every Pull Falloff without leaving the law.
- 09.12.2026: E5 is taken up, by the operator's standing word, as recommended: matter round a spinning hole
  moves by the Kerr geodesic itself, the field's step and the orbiting stars alike, which E5 left to choose
  against a potential that keeps its orbits (the choice and its reasons in `docs/scene.md`, "A step is a half
  kick, the move and a half kick"). Done the same day with B3, which it took first, and B2; F7 no longer
  waits for it. The matter on the sheet keeps Schwarzschild's law until a word on the simplification Kerr's
  would bring there (its section in `docs/scene.md`, "Particles on the sheet").
- 09.12.2026, taken as recommended under the operator's standing word: matter on the sheet moves by Kerr's
  equatorial law, the spin's part along the sheet's normal. It leaves out the spin's part lying in the
  sheet's plane, which in nature carries orbits off a sheet that holds no motion off its plane. Taken up the
  same day, together with the step's cold compile, which E5 doubled.
- 09.12.2026, taken as recommended under the operator's standing word: two simplifications F2 found with
  no yes in the code become packages, E14 (a body is taken at its horizon) first and F10 (a particle's
  light falls as the inverse square of its distance) after it.
- 09.12.2026, the operator: volumes of that size are not needed. E11, which would have fetched the GRMHD
  library's snapshots again (some 300 GB), is left: the jets' tables stay as the averages on disk build
  them. A large download waits for the operator's yes from now on (CLAUDE.md, "Working here").
- 09.12.2026, taken as recommended under the operator's standing word: round a hole that spins the sheet
  keeps its floor at the photon sphere, 1.5 r_s, until a sheet of Kerr's own lifts the floor with it (F12
  since 10.12.2026). It leaves out matter going round with the spin that Kerr keeps nearer than that, on bound
  orbits from a spin of 0.464 along the sheet's normal and on circles from 0.782: 3.0% of the field at spin
  0.9 and 7.7% at 0.998 over 13 s. Its yes stands over `sheetWell`. Taken at the horizon instead, what lies
  below the floor would be drawn on its rim, and a sheet of Kerr's own is F12's work.
- 09.12.2026, taken as recommended under the operator's standing word: Spin Drag's top is 5.4, by Frame
  Drag's rule (c842a6f): Kerr's turn of space reaches half a turn a 60 Hz frame of the stars' clock at the
  nearest a horizon takes them, 0.558 r_s round a spin of 0.998. The 740 it replaces was Lense-Thirring's
  rate at 4.24 r_s, no last stable orbit of that spin. `immersion` and `three_d` take 5.4.
- 09.12.2026, taken as recommended under the operator's standing word: the step of the newborn's past, which
  nothing waits for, compiles a fifth to two fifths longer with the sheet's own copy of Kerr's leapfrog
  (medians 67.4 s against 55.3 and 48.0); the frame's step, which the page waits for, did not grow (13.0 s
  against 12.4 and 11.4). One integrator for the sheet and space, which would take it back, stands under G8.
- 09.12.2026, on E13's report, taken as recommended under the operator's standing word: the step's clock is
  taken where a piece's move is halfway, a simplification found with no yes over it (done the same day:
  `docs/scene.md`, "A step is a half kick, the move and a half kick"); and each class of matter gets a past
  of its own, a class whose measured bound does not hold over the whole range of the knobs keeping its
  whole past, nothing simplified: E13b to E13h, in that order.
- 09.12.2026, taken as recommended under the operator's standing word: the check of E13b to E13h. Each
  package checks its own case in the census's four runs with the cases after it off, where the first frame
  comes in seconds; with every case on, the four runs reach a first frame in seconds only once E13h is in.
- 09.12.2026: E12 widened, as recommended: a merger rings as SEOBNRv5HM's merger-ringdown, in its seven
  modes about the remnant's spin, in place of the overtones of l = m = 2. Landed in part: what is left is the
  table of each mode's phase at the peak over the scene's whole range, a pod run of pyseobnr. The operator,
  the same day: not now; it runs once development has moved to another machine, and it is no yes to the
  simplification, so the table's edge stands as a finding with its waiting law. The modes outside the seven
  are left out by a yes of the same day over `merger_ring.ts`.
- 09.12.2026, D1, taken as recommended under the operator's standing word: Light Cross Time is a multiple of
  the time the world's light takes, its default 1, nature's: the blast's light front runs at `world.light`,
  18% slower than the 0.8 s it replaces did at 16:9 and as fast at 4:3. It paces the blast alone: a lone
  hole's ringdown and its wave go by `world.light`, Wobble Pitch and Wobble Length their multiples, and Front
  Reach says where the matter's push is spent, no speed.
- 09.12.2026, D1, under the same word: Horizon Pace is a multiple of the hole's own time, 1 the real thing.
  Its top is 66, by the frame-rate rule: half a turn a 60 Hz frame at spin 0.998 round the largest hole (Black
  Hole Size 102%). Its default is 0.2, the fastest pace at which the default grid still reads at every spin:
  its 30° meridians turn at most a quarter of their spacing in a 60 Hz frame at spin 0.998 round the default
  hole (7.0° of nature's 34.9°). 0.01 would hide the law the grid shows at low spins, a hole spinning 0.3
  turning its grid some 3° a second; 0.2 keeps every spin's turn readable, five times nearer nature.
- 09.12.2026, D1, under the same word: Base Speed is the flight's speed in c, u by a particle's own clock, in
  a commit of its own within D1, and Scroll Speed Step and Flight Tint's From and Full with it. The films',
  the presets' and the recipes' values are written in it by one conversion, the one at 16:9 and the default
  depth.
- 09.12.2026, D1, under the same word: the field keeps the world's light at every Gravity and with no hole,
  so its clocks, its Doppler shift and the push of a change of flight are Einstein's everywhere; the turn of
  space round a spin stays gated on Gravity above 0, as Frame Drag's gate says.
- 09.12.2026, taken as recommended under the operator's standing word: the blast's light, read through the
  lens, is to be lit where and when nature's light lights it, the light echo along the bent ray: F11. Until
  then it stands as D1 found it, with no yes. It leaves out the dust's place along the ray and the time its
  light takes to the camera; it stops holding near the hole, some 15% at 10 radii round a hole of Size 3%;
  nature's law costs the dust's depth for each pixel of the composite while a blast runs, not yet measured.
- 09.12.2026, taken as recommended under the same word: F11 waits for D2. The dust is read on the lens's
  sky, and the lens's camera stands 5.24 r_s from the hole at the default Einstein Radius, where a pixel 10
  radii out looks 134° away from the hole: a depth along that ray would draw the default scene from inside
  the blast, and a camera of the dust's own beside the lens's would stand in for D2.
- 09.12.2026, D2, taken as recommended under the same word: the lens sees through the scene's camera, the
  sky's, in its perspective; Einstein Radius and From Camera leave the settings, the ring is worked out and
  reported (`measure()`'s `lens.einstein`, a film's `einsteinRadius`), and Lens on/off stays the switch. The
  hole's distance is the field's r_s (the flat shadow over `SHADOW_RADII`) at the frame's distance, and the
  shadow is drawn where a static camera there sees it, 1.4% inside the projection of `SHADOW_RADII` r_s round
  the default hole: nature's, in place of a distance solved to keep the shadow at Size, which would give the
  lens an r_s of its own. The second hole's ring kept the far field's law until B1 (10.12.2026) gave it
  the ray's from where it stands.
- 10.12.2026, F11, taken as recommended under the operator's standing word: the blast's dust is a sheet square
  to the line of sight at Dust Depth (where the dust lies is the scene's choice; the light on it is nature's),
  the light front, its echo and the matter front read one grain with one delay, and the echo is a variant of
  the composite drawn while a grain on the frame may still be seen lit. A cloud of some thickness, its depth
  varied by the dust's own noise or its echo summed along each ray, is not built. The front's and the echo's
  fades count the front's run to the grain, not the camera's clock, so dust seen late is lit as brightly as
  the light that reached it. A pair's dust took the pair's own field with F13 (10.12.2026, docs/scene/lens.md).
- 10.12.2026, taken as recommended under the operator's standing word: the merger's kick (E8) takes its direction
  in the orbit's plane and the superkick's phase from the line at the peak, which Lousto, Zlochower, Dotti and
  Volonteri's fit leaves open. Its yes, with its three facts, stands over `kickPair`; E15 brings
  NRSur7dq4Remnant's whole vector where it holds.
- 09.12.2026, on E13b's finding, taken as recommended under the operator's standing word: the check of E13b to
  E13h runs on the census's four runs with every horizon held where it clears the field's births (Event Horizon
  1, no planet, no neutron star, Star Surface 0, Companion Size 5), since the census's runs hold their whole
  field inside a horizon, where the past stays whole and the plan reports them so; this replaces the check of
  the same day. A law for births a horizon holds waits, with its reasons in E13's text.
- 09.12.2026, on E13b's measurement, taken as recommended under the operator's standing word: round two holes
  the crossings stand where the step keeps the energy, at Relativity 0 with neither hole spinning; the step's
  two holes' relativity, which keeps no energy, gets no yes and is repaired by E16, taken before E13c, after
  which E13b reaches Relativity above 0.
- 10.12.2026, F8, taken as recommended under the operator's standing word: Well Depth is a multiple of
  nature's depth, 1 its `real`: at Well Shape 1 and Well Width 1 the sheet is Flamm's paraboloid over the
  sheet's measure, its height at the sheet's edge taken off. The well of slowed time, which nature gives no
  length, keeps the scene's unit, 2.5 of the hole's radii at the shadow's edge for each Well Depth
  (`TIME_WELL`), whatever Well Width is; the well of space at Well Width W is the Flamm surface of a hole W
  times larger. The default goes from 2.5 radii to 1, the top from 1 100 to 440, presets and the guides'
  recipes divided by 2.5. Well Shape takes `real` 1, so Nature draws the well of space.
- 10.12.2026, after B1, taken as recommended under the operator's standing word: the second hole's light is
  repaired, not given a yes. Its bend, a point mass's (`companionBend`), goes to G2, which traces each body's
  lens as the main one's; its shadow, drawn as the frame projects it and round, went to D6, after F11, and
  D6 drew it as the first's the same day.
- 10.12.2026, F8, taken as recommended under the same word: the sheet's floor stays at 1.5 r_s round a spin
  (its yes over `sheetWell` renewed, with its three facts), and the sheet round a spinning hole is a package
  of its own, F12: its measure, its throat against the shadow drawn and the light laid on it are choices
  Flamm's surface at one setting does not take, and its light overlaps B4.
- 10.12.2026, on E16's measurements, taken as recommended under the operator's standing word: round two still
  holes the step moves a body on the geodesic of their static metric (each hole's Schwarzschild space laid
  together, the product of their lapses and Einstein, Infeld and Hoffmann's static interaction) where that is
  exact, Pull Falloff 2, Relativity 1 and Gravity 1 with neither hole spinning, and no stand-in elsewhere: off
  nature's knobs a second hole keeps the newborn's falls, the census's runs among them. The moving pair's own
  field (E17) and a spinning hole in a pair (E18) are packages of their own.
- 10.12.2026, E13c, taken as recommended under the operator's standing word, no past cut anywhere: matter in
  orbit born all at once went round in step for good, and the falls left it short of its stream at low Viscosity
  and wide Orbit Scatter. Where gravity alone moves it round one hole that neither spins nor moves, with no gas
  and no jets' field (Viscosity 0), the main thread places it at its age from the step's own law; elsewhere the
  card carries it with its births spread over the past, for a span measured on the step's model, taken where it
  passes the falls too; with a spin, a second hole, the gas or the jets' field it keeps the falls.
- 10.12.2026, E13d, taken as recommended under the operator's standing word, no past cut either way: matter on
  the sheet asks a past of its own by E13c's law in the hole's equator, placed at its age on the main thread at
  Viscosity 0 round one hole that neither spins nor moves, carried by the card over its own span elsewhere, the
  falls with a spin or a second hole. Kerr's integrals and the step's model's spin are built once, in E13e,
  which places the fall from rest and the sheet's equatorial orbit (its Q = 0 case) round a spin.
- 10.12.2026, E13e, taken as recommended under the operator's standing word, nothing cut: Kerr's integrals once in
  their general form, used at nature's knobs to place matter on the sheet and in orbit round a spin at Viscosity 0
  and to spread their births over their own span elsewhere. The fall from rest round a spin keeps its falls:
  Kerr's integrals hold only at Pull Falloff 2, where the falls take 0.23 to 1.67 s of the page's wait.
- 10.12.2026, E13f, taken as recommended under the operator's standing word, nothing cut: below Inertia 1 the
  flight's crossings at the speed Inertia leaves, and elsewhere the fall Inertia drags, placed on the main thread
  where every newborn falls from rest toward one hole and carried by the card, however long, with a spin, a
  second hole, Gravity below 0, Expansion or a shape.

## Order

The checks of A are in: `pnpm test`, `lab.mjs` and `measure()` give every package its numbers. The
cut that changes nothing (the first step of G6) first, before E and F edit the same file. Then
B, in any order. Packages that edit one file take turns; the rest run side by side.

The step's cut is in: `field_step.ts` joins the shader from its parts (`src/lib/step_*.ts`), and its header
maps each function to its part. A row below that names `field_step.ts` edits the part its symbol lies in.
The flight has one loop, `stepSpace` (G1 took `stepFlat` away): 3D off is its camera at rest.

A new package takes the next number free on master, not in the checkout it is written in: several agents
write packages at once, so it is named after `git fetch` against `git show master:docs/physics_plan.md`, and
looked at again after the rebase.

| Package | In a line | Waits for | Edits mainly |
|---|---|---|---|
| **`b_errors.md`** | | | |
| B4 | One medium for all the light on the sheet | A2 | `photons.ts`, `light_front.ts`, `sheet_marks.ts` |
| B6 | Small disagreements | A1 | `field_step.ts`, `disc_glsl.ts`, `scene.ts` |
| **`c_registry.md`** | | | |
| C4 | One declaration for a setting | C1 | `particle_store.ts`, `scene.ts`, `field_step.ts` |
| C6 | `docs/scene.md` names the check behind each law written twice | G8 | `docs/scene.md` |
| **`d_one_world.md`** | | | |
| D3 | One time; motion that does not know the frame rate | A2 | `scene.ts`, `black_hole_motion.ts` |
| D4 | The merger on a clock a film moves | A4 | `companion.ts`, `scene.ts` |
| D5 | A stream of random numbers for each subsystem | A4 | `scene.ts`, `orbiters.ts`, `field_step.ts` |
| **`e_matter.md`** | | | |
| E4 | Viscosity carries angular momentum | | `field_step.ts` |
| E6 | The stars under the field's law | A2 | `orbiters.ts`, `scene.ts` |
| E7 | A star is torn where its size and mass say | A2, A4 | `orbiters.ts`, `field_step.ts` |
| E8 | The pair's chirp meets the ringing: the rest | | `companion.ts`, `scene.ts` |
| E9 | Expansion's redshift follows from Expansion | | `field_step.ts` |
| E10 | The blast and the flows keep what gravity keeps | A4 | `blast.ts`, `flows.ts`, `field_step.ts` |
| E13g | Expansion: a past of its own | | `particle_simulation.ts` |
| E13h | Orbital Force's past, by measurement | E13g | `particle_simulation.ts` |
| E14 | A body is taken at its horizon | | `units.ts`, the step's capture (`horizonMet`) |
| E15 | The kick's whole vector where numerical relativity holds it | | `companion.ts`, a script reading `fit_7dq4.h5` |
| E17 | A moving pair's own field at first post-Newtonian order | | `step_pair.ts`, `step_space.ts` |
| E18 | A spinning hole in a pair: a stationary metric of the two | | `step_pair.ts`, `step_kerr.ts` |
| E20 | The merger's phases and attachment where E19's tables still miss the model | | `merger_fits.ts`, `scripts/ringdown/v5_attach.py`, `v5_table.mjs` |
| **`f_light.md`** | | | |
| F1 | One shift of light, one function | | `composite_bodies.ts`, `field_step.ts` |
| F3 | Matter behind a hole: its second image | | `behind_glsl.ts`, `ray_image.ts` |
| F4 | Light takes time, where it is free | | `flows.ts`, `disc_glsl.ts` |
| F5 | The photon ring is the light of what shines | F1 | `composite_bodies.ts`, `ring_energy.ts` |
| F7 | A disc's heat is Novikov and Thorne's | A2, B6 | `disc_glsl.ts`, `disc_trace.ts` |
| F9 | Light round a ringing horizon is bent at its own distance | | `composite_shader.ts`, a table as `magnetosphere_table.ts` |
| F10 | A particle's light falls as the inverse square of its distance | E14 | `step_stroke.ts`, `simulation_specs.ts` |
| F12 | The sheet round a spinning hole is Kerr's equator | | `step_sheet.ts`, `sheet_glsl.ts`, `light_front.ts` |
| F14 | A struck hole's wave is as strong as its tones make it | | `ring_modes.ts`, a table as `scripts/ringdown/build.mjs` makes |
| **`g_structure.md`** | | | |
| G2 | The bodies are a list | | `step_laws.ts`, `step_space.ts`, `composite_bodies.ts`, `composite_lens.ts` |
| G3 | A particle's kind has a name | | `step_record.ts`, the step's parts |
| G5 | What is a show leaves the laws | G6 | `scripts/scene_kinds.mjs`, `particle_simulation.ts` |
| G6 | `advance` in stages whose order is the code's | C4 | `scene.ts` |
| G8 | One text for a law | | many |
| G9 | Numbers that shape the picture have a name | A1, C1 | many |
| G10 | The scene's state in one place | A4 | `scene.ts`, `space_grid.ts` |
| G12 | The merger's tables come with the first merger | | `merger_fits.ts`, `scene.ts`, the page's chunks |
| G15 | The instruction files say each rule once, in the fewest words that keep an agent right | | `CLAUDE.md`, `docs/`, `.claude/skills/`, `films/README.md`, `public/index.md` |

## Left as it is, with the reason

The audit names these as leaving nature. None is a package: whoever wants one writes its package first.

- **The particles are tracers.** They do not pull one another or the holes; what a horizon takes is made
  anew far away; the hole's mass is Black Hole Size. A disc weighs nothing beside its hole and feeds it
  nothing a film's length could show: to the scene's precision this is nature.
- **Two holes' gravity is the sum of two.** The true field of a pair has no closed form.
- **The jets' field is read from a simulation, not solved** (`jetHolds`, the operator's option A of
  09.12.2026, and rule B the same day): the field, its rate and the gas's speed of a GRMHD library's MAD and
  SANE runs (Dhruv et al. 2025), averaged round the axis, hold the gas where σ is above 1 and below it the
  gas that leaves for good, and the disc's laws the rest. Gas that
  moves its own field is magnetohydrodynamics, a solver the frame has no time for. What the table leaves out,
  with the operator's yes, and what the σ switch does to a jet stand in `docs/scene.md`.
- **The jets' escape test has no heat and no field's share, and SANE has no tables at spins 0, −0.5 and
  −0.94.** The averages on disk keep neither, and SANE holds matter only from spin 0.5 up, which a law of
  `scripts/laws/jets.mjs` holds. Both would need the library's snapshots fetched again, some 300 GB over a
  link that runs through a phone. The operator's word of 09.12.2026: volumes of that size are not needed
  (E11, left).
- **The gas has no height, no heat of its own and no map round the second hole.** Each is one more census
  pass and one more law.
- **The field's light arrives at once.** A delay needs the records of earlier frames (F4 takes what is
  free).
- **Matter on the sheet takes a change of the flight's push in its plane alone.** The sheet is a diagram
  of the equator, with no third coordinate for an orbit the push tilts out of it (the operator's standing
  word, 09.12.2026; docs/scene.md, "A change of the flight pushes everything at once").
- **The page's time slows when a frame takes longer than a tenth of a second** (`frameScale`'s cap of 6).
  A film is rendered in a plain loop and never meets it.
