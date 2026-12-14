# The physics plan

What the engine still owes: where its code is not simple, where its physics leaves nature, where it fails the
agents that drive it. The audit of 07.12.2026 (commit `9043e5a`) found most of it; packages added since find
the rest. Each package is one task for one agent in one worktree. A package that code, a doc or a commit
names and this plan does not has landed or been left: `git log --grep '<id>'` finds its commit.

## Taking a package

1. Choose one from **Order** whose "Waits for" is empty, the largest by its size first ("A new package").
2. Read its section in its letter's file of `docs/physics_plan/`, then the findings its Sources cite
   (`light 2.3`: `docs/physics_plan/sources.md`, the source, then the item).
3. **Confirm each finding at HEAD by its symbol, since the sources' line numbers are those of `9043e5a`**,
   and the code has moved since. One marked inferred is also confirmed in numbers or on a still before
   anything changes. A source naming
   `field_step.ts` or `webgl_shaders.ts` means their parts: `field_step.ts`'s header maps each function of
   the step to its `src/lib/step_*.ts`, `webgl_shaders.ts` says where each shader went. A package entered
   before 13.12.2026 carries no size: its taker reads it here, and brings one no frame can show to the agent
   that sent it before anything changes. Its Target is read against the laws landed since it was written
   (`git log` of its files from the commit that entered it): a Target the ground has moved under is rewritten
   by the law it names, the reason in the commit (E59's field's own H past R_t, written before E60 and E61
   built the comoving frame past R_t of the held hole's H, would have stepped the carry across R_t 0.19%).
4. Do it. Done when is the bar, beside the checks CLAUDE.md gives the change's kind. Its numbers come from
   `pnpm test`, `window.space.measure()` (`node scripts/measure.mjs` from a shell), a tracer still (the
   `space-scene` skill) or `node scripts/lab.mjs step`. "A law" is a law of `pnpm test` (`scripts/laws/`,
   the header of `scripts/laws.mjs`), "a mirror" a row of `scripts/mirrors/rows.mjs`; one that stands already
   as `waiting` (a law) or `waits` (a row) for this package is entered as holding by its change.
5. Land it: the same commit deletes the package's section and its row of Order (a file left with no package
   goes too), and writes the law it settled where it lives, in place of the text it replaces: its part's file
   of `docs/scene/` (`docs/scene.md` names it), a setting's description, CLAUDE.md. A package found done
   already, or untrue, is deleted the same way, the reason in the commit.

## A new package

Its section goes in its letter's file (Sources, Now, Law, Target, Done when) and its row in Order. Its number
is the next free on master: several agents write packages at once, so name it after `git fetch` against
`git show master:docs/physics_plan.md` and the `docs/physics_plan.md` of every worktree beside it (`git worktree
list`), where a package not yet landed may hold the next number, and look again after the rebase. An operator's decision on a package
is written in its section, dated; a simplification's yes goes over its code (CLAUDE.md). A stand-in its Target
takes (one state standing for another, a closed form for a solve) is marked `[inferred]` until a number says
what it leaves out, so whoever takes the package measures it before building on it (step 3); it is read first over the range its own Done when asks (E60's static clock ended at the growth's own horizon, inside its 3 R_t; F41's static places reach a camera past that horizon only within asin(s / (g D)) of the hole, none farther from it than the camera), and a law's reference keeps every body of the scene the law runs in. A range its Done when asks that another open package owes (E59's held growth past `GROWN_MOST`, in E61's) is named as waiting for that package. A Target that makes a step exact where a closed form holds (a pull held over a piece) is read before it is entered on the step's model at its own pieces and at finer ones, over a field of the scene: the case it makes exact does not judge it (E30's drag integral, exact to 3e-10 in a held pull, left the field's paths farther from the equation). What nature's law
would cost is read off what the law needs, not off its data's file: of NRSur7dq4's 17.5 MB the last 100 M of its
dynamics are 0.27 (E27).

**Its size stands in its section, beside Now** (the operator, 13.12.2026): on 12.12.2026 packages were born
as fast as they landed, 31 against 34, and each was taken as it came.
- The size is how far the picture, or a law's number, leaves nature: measured, never inferred, at the
  defaults and at the end of a knob's range where it is largest, in the picture's own unit (a share of a
  brightness, pixels of the frame, a share of the law's number). A body near a horizon is read on the step's
  model by eighths of a frame beside the hole's own geodesic, lit by the step's light law (the climb, the
  motion's shift along the ray it leaves by) at the screen's gamma, over the ends of Redshift, Beaming and
  Exposure, as E31's was. A cost gives its microseconds a frame; a
  package of the code (C, D, G) what it takes away: the places a fact is written in, the lines.
- The agent the operator talks to takes the largest first, and a package that ends a chain of follow-ups
  before one that starts another.
- A finding no frame of a film can show, under a step of an 8-bit channel and half a pixel of the frame over
  its knobs' ranges and the longest film, is no package: it is brought to that agent with CLAUDE.md's three
  facts and entered under "Left as it is" with its numbers.

## Order

Packages that edit one file take turns; the rest run side by side.

| Package | In a line | Waits for | Edits mainly |
|---|---|---|---|

## Left as it is, with the reason

These leave nature or spend frame time and are no package: whoever wants one writes its package first.

- **Defaults the operator kept** (Q1, 08.12.2026): where the Nature preset still leaves Default
  (`audit.mjs --nature` lists them), each key keeps its default until the operator's word.

- **The particles are tracers.** They pull neither one another nor the holes; what a horizon takes is made
  anew far away; the hole's mass is Black Hole Size. A disc weighs nothing beside its hole and feeds it
  nothing a film's length could show: to the scene's precision this is nature.
- **The jets' field is read from a simulation, not solved** (`jetHolds`, the operator's option A and rule B,
  09.12.2026): the field, its rate and the gas's speed of a GRMHD library's MAD and SANE runs (Dhruv et al.
  2025), averaged round the axis, hold the gas where σ is above 1, and below it the gas that leaves for good;
  the disc's laws hold the rest. Gas that moves its own field is magnetohydrodynamics, a solver the frame has
  no time for. What the table leaves out, with its yes, and what the σ switch does stand in
  `docs/scene/orbit.md`.
- **The jets' escape test has no heat and no field's share, and SANE has no tables at spins 0, −0.5 and
  −0.94** (E11, left 09.12.2026: volumes of that size are not needed). The Bernoulli number
  −(h + b²/ρ) u_t + b^r b_t / (ρu^r) in place of −u_t, and those tables, need the library's snapshots
  fetched again, some 300 GB. SANE holds matter only from spin 0.5 up, as a law of `scripts/laws/jets.mjs`
  holds; the yes over the test in `jetHolds` (`step_jet.ts`) stands.
- **The gas has no height, no heat of its own and no map round the second hole.** Each is one more census
  pass and one more law.
- **Matter on the sheet takes a change of the flight's push in its plane alone.** The sheet is a diagram of
  the equator, with no third coordinate for an orbit the push tilts out of it (the standing word, 09.12.2026;
  `docs/scene/flight.md`).
- **The page's time slows when a frame takes longer than a tenth of a second** (`frameScale`'s cap of 6). A
  film is rendered in a plain loop and never meets it.
- **At Far Clock 0 matter on the sheet near a fast spin is rushed.** In the body's own time a fall within 1 r_s of
  a spin of 0.998 needs more pieces a frame than `SHEET_STEPS` (96): its last piece is rushed (`measure()`'s
  `rushed`), a plunge from the last stable orbit ends 9.5% off its energy and a circle leaves. Nature's law takes
  2 048 a frame there, the step 10.7 ms a frame at 200 000 on the RTX 3070 where 1.5 (the standing word, kept on
  11.12.2026, E33's commit). With them the bound a piece takes, the room over the faster of its own speed and the
  turn's (the operator's word of 11.12.2026), still loses the circle 0.68 r_s out (2.3% of its energy) where
  bounding the turn's speed by the distance keeps it to 0.14% (docs/scene/sheet_matter.md). Far Clock 1 is
  nature's, where every circle down to the last stable orbit holds.
- **Round a spin Light Front's field holds while the flash's distance moves.** Laid from Kerr's rays it takes 75 to
  103 ms a solve, so while a hole is dragged after the flash it stays as last solved and is solved again the
  first frame the distance stands still (`fieldTrace` in `scene.ts`): the front's bend behind the hole lags the
  motion. Nature's law, a solve each such frame, costs some 90 ms of the main thread a frame (the standing word,
  10.12.2026; the hold's commit). A solve off the main thread, the page drawing the last field until it is
  ready, would keep a moving flash's field a few frames behind instead of the whole motion.
- **A closing pair re-traces the blast's echo table on 43 to 69% of its frames** (Inspiral 50: some 730 µs a
  trace, 0.3 to 0.5 ms a frame; F13's commit, 67ef0d8c). The exact trigger, a trace whenever the pair's shape
  moves, stays until a film needs a blast round a closing pair (the standing word, 10.12.2026).

Packages whose code is built and whose remainder is only checks that the operator's word of 13.12.2026 (no tests)
forbids leave the plan (the coordinator's decision of 14.12.2026 on the standing word of 09.12.2026); their checks
stand unrun, their laws and rows in place:

- **E64, a piece's bound under Inertia's drag.** Built 13.12.2026: under Inertia below 1 a piece is bounded by the
  drag's error as the pull changes along it (`dragSpan`, `DRAG_BIAS` in `step_kerr.ts`, `step_space_clock.ts`,
  `step_space_whirl.ts` and the step's model). Run 14.12.2026, the operator's word of 13.12.2026 lifted for it: "Where
  every newborn falls from rest toward one hole, the field its fall places is the one the step's whole past leaves
  ..." (`scripts/laws/birth.mjs`) holds both ways at Inertia 0.9, 0 and 11 of 15 000 faster than the other's fastest,
  under 14; the row `dragSpan` holds on the card (RTX 3070, 864 inputs, 1.24e-7 of its 1e-5); the past's rounds on the step's model, the bound against none, 2.166 against 2.131 a body-step at Inertia
  0.5, 2.238 against 2.200 at 0.9 and 2.404 against 2.362 at 0.9 round Spin 0.5 (+1.6 to 1.8%). Found: the bound does
  not hold the error it names. The dragged fall's whole past still meets the horizon at 0.70469 c (0.70472 with no
  bound) where the placed field reads 0.70388 and pieces four times finer 0.70397; a bound 0.3 and 0.1 as long reads
  0.70411 and 0.70396, so the excess falls as the piece, not its square, and the leapfrog's S^2 term is not its cause.
  The bound a tenth as long costs 2.6 times the rounds (5.9 a body-step, the most 119 to 260 against 24 to 37), on every
  frame below Inertia 1. Unrun: the size where the card runs a past under drag.
- **F4, light takes time where it is free.** Built 13.12.2026: a flow's strokes and the traced disc's map of each
  crossing are drawn where their matter stood when its light left (`seenEnd` in `line_shaders.ts`, `placeAt`,
  `mapDelay`). Unrun: "A clump of a traced flow is drawn on each crossing's map where it stood when that crossing's
  light left it" (`scripts/laws/rays.mjs`); the frame's cost of three light times an end and three map draws. The
  third crossing's map is held by no law (`lightTimeTo` finds no ray that winds 2 pi + psi); the tilt of the
  camera's present a change of the flight gives keeps its yes of 09.12.2026 over `flightKick`
  (`docs/scene/flight.md`). No tests, the operator's word of 13.12.2026.
- **F25, a blast's light through the far field of a turning pair.** Built 13.12.2026: past half c / Omega of a hole
  the blast's light, the camera's ray and the camera's frame hear it from its retarded moment (`hearAt`, `lightRow`,
  `echoSwing`, `RETARDED_FROM`, `PAIR_APART`; `docs/scene/echo_retarded.md`). Run 14.12.2026: "Light hears each hole of a
  turning pair from where it stood at the light's retarded moment ..." holds; "Far from a turning pair the card's
  steps hold the blast's light ..." holds at Light Crossing 1 and 3 since light carries its clock where no root runs forward (14.12.2026,
  `docs/scene/echo.md`); the
  step now crosses no edge of a hole's join (`RETARDED_PAST`), which held the closest pair's grain row. Unrun: the
  composite's and the sheet table's time against master and their programs' compile. Beside them: a pair that merges while the light runs is heard merged at once far off,
  where nature's field still carries the pair's. No tests, the operator's word of 13.12.2026.
- **F26, a blast's light where a hole outruns it.** Built 13.12.2026: past an outrun of 1 the sheet table is traced
  by a pass of its own that inverts launches over the whole sky, its marches 96 steps times the outrun, 20 times at
  most (`outrunSky`, `echoOutrunSky`, `echoSheetOutrun`, `echoSheetOutrunShaderSource`). Unrun: the law waiting for
  F26 in `scripts/laws/echo.mjs` ("Where a hole outruns the blast's light every place the blast's light reaches is
  lit at its first light", products 10 and 20: run 14.12.2026, 8 of 24 places dark at 10, 3 of 20 at 20), the
  survey at an outrun, the outrun table's time and compile, `sheetHere`'s on the main thread, and whether the bound of 20
  holds light slowed past it. Light in a sliver of launches between two of a ring's is not sought; that law says
  whether a place is left dark by it. No tests, the operator's word of 13.12.2026.
- **F41, the camera that moves with the growth.** Built 13 and 14.12.2026: round a lone still hole in a growing or
  shrinking space the frame's camera is McVittie's comoving observer, its rays, sky, shadow, ring, the field's and the
  lines' images, their light time and place, its climb, the stars, a neutron star in the hole's stead and the blast's
  echo (`docs/scene/comoving_camera.md`). Its simplifications stand, each with its three facts and dated yes over its
  code: the own move beside the carry to third order where the past is not stepped (`pastPlace`), the straight images
  past a shrinking space's horizon (`comovingAt`, `skyOnly`), a neutron star's surface past the growth's horizon drawn
  dark (over `surfaceGrown` in `scene.ts`), the echo's fades read off the pixel's ray as it is now (`echoLit`).
  Unrun: "The light of an image takes by McVittie's clock ...", "The step draws a place carried with the growth where
  comovingImage sees it", "A camera that moves with the growth sees a grain of the blast's dust lit when the blast's
  light gets there", "A camera that moves with the growth sees a neutron star's face where its rays followed directly
  meet the surface" and "A camera that moves in with a shrinking space sees a still hole's shadow where its rays
  followed directly fall in" (`scripts/laws/rays.mjs`), "The camera that moves with the growth climbs by its own clock
  against the far one" (`scripts/laws/light.mjs`), "In a growing space the orbiting stars circle the comoving camera's
  lighter hole" (`scripts/laws/stars.mjs`), "In a growing space a neutron star in the hole's stead is seen from the
  camera that moves with the growth" (`scripts/laws/bodies.mjs`); the mirror rows `comovingSweep`, `comovingTan`,
  `comovingPast`, `mcVittieTime` and `sliceLead` (`lab.mjs mirrors`), `lab.mjs hlsl`, a bench of the step's cost under
  the growth, a still. No law's text is written for the stepped past under the growth, the camera's span, the solve
  past the cone, the echo's fades, the shrinking space's images or its echo. No tests, the operator's word of
  13.12.2026.
- **G17, a seek's frame of the merger over the sheet.** Built 13.12.2026: what the renderer carries from one
  frame to the next is its `own`, which its copy takes whole; a load sends every table again from the keys put
  back. Left: finding the pass that draws other bytes from one play to the next (20 to 31 of 3 686 400 bytes, 1
  level, in the Merger preset's frame a seek lands on) asks two plays compared pass by pass, which only a run
  shows; `lab.mjs seek`'s Merger scene keeps its `waits: 'G17'`. No tests, the operator's word of 13.12.2026.
- **G2, the bodies are a list.** Built 14.12.2026: the step reads each hole from the bodies' table (`BODY_TABLE`,
  `b_<name>(k)`), a hole's pull, its turn of space as a piece opens and what it takes are three functions of its
  index that each loop over the holes calls (`bodyPull`, `bodyTurn`, `bodyTakes` in `step_bodies.ts`), the composite
  follows each hole's lens by one text (`tracedLook`), and the stars read the same bodies as a list of rows
  (`StarBody`, `layBody` in `orbiters.ts`). Unrun: what the second hole's traced lens costs the composite, a sweep a
  pixel where it bends (`bench.mjs passes` with a second hole, a row in `docs/frame_cost.md`); the step's pass and
  cold compile with the table and the three functions (`step_pair.mjs`), and its bytes against the text before
  (`step_hash.mjs`); on a tracer still, the sky round the second hole where the ray followed directly from its
  camera puts it, its higher images within a pixel; and the stars' laws on the bodies' list (`pnpm test`). No
  tests, the operator's word of 13.12.2026.
- **G18, every texture on a unit of its own.** Built 13 and 14.12.2026: no frame binds a texture to a unit. The
  jets' two tables are one texture (`jetTable`), a neutron star's lean a row of the merger's (`MERGER_LEAN_ROW`),
  the Sheet Marks' table rows of the pair's clock's texture (`CLOCK_MARKS_ROW`), so the lines' table, `make` and the
  echo's coarse grid (`echoGrid`) have units of their own; the bloom's levels are the mip levels of one texture on
  `bloom` (`sizeFinish`, `bloomRead`; `levelAt` in `finish_shaders.ts`), each pass drawing into level k and reading
  k - 1 through its base and top level, each level its own size in the corner of its mip level; the photons', the
  beams' and the field ring's tables are blocks of one texture (`PhotonTables`). The clock's table and the echo's
  sheet table cannot share one: the sheet table's pass reads the clock and draws the sheet, a feedback loop. Unrun:
  "Each texture stays on its unit" and "No frame binds a texture to a unit" (`scripts/laws/rays.mjs`), the clock's
  law of `scripts/laws/echo.mjs` and its mirrors, the laws of `scripts/laws/finish.mjs`, `lab.mjs units`, the jets'
  laws and the mirrors `jetHolds`, `neutronHeat`, `neutronLight` and the sheet's waves, the step's frame at the
  defaults (`step_pair.mjs same`), the bloom's frame against master's, and whether the card's WebGL2 takes a mip
  level drawn while another is read with no feedback error. No tests, the operator's word of 13.12.2026.
- **F42, the sheet table by a hole.** Built 14.12.2026 by way B (65c98d75): the card lays the table from the
  blast's light front over a fixed sky of 512 x 257 launches, the least crossing's time kept by depth, the search
  only where the front lays nothing. The fixed sky in place of the halvings by a photon sphere is a simplification,
  its three facts dated over `ECHO_FRONT` under the standing word of 09.12.2026. The law waiting for F42 in
  `scripts/laws/echo.mjs` (the fixed sky's light at (80, 22) round the close spinning pair face on), run 14.12.2026:
  8.163 r_s / c after its distance at c against the reference front's 7.638, 5.2% where the bar is 2%. Unrun: `lab.mjs
  sheet` (which needs a twin of the card's front, and the reference front's bound that closes by the winding,
  before it can judge the card's table: tooling for a check), the front's cost against master's search. No tests,
  the operator's word of 13.12.2026.
- **F38, the search's slowest texels.** Made moot by F42's way B (14.12.2026): the texels a hole leaves as their
  light gets there, whose search set the table's time, are laid by the front, and the search covers only the
  slivers the front leaves dark. Whether the search's lanes would still pay off there is a measure, unrun: no
  tests, the operator's word of 13.12.2026.
- **E38, round a spinning hole and a pair in a growing space the metric takes the growth.** Built 13 and 14.12.2026:
  a lone spinning hole has Kerr and de Sitter's well, horizon, capture and, within its turnaround radius on the axis,
  static frame (`step_kerr_grown.ts`); a pair has its static frame within the turnaround radius of its whole mass or of
  a hole's own (`pairHeld`, `pairGrown`), where a newborn is not drawn, the push and each hole's grown well reach inside
  a moving or spinning hole's floor, and a spinning hole's pieces are Kerr and de Sitter's of its own mass (`grownFor`,
  `grownBeside`, `grownMotion`). Left, as simplifications whose three facts stand dated over their code under the
  standing word of 09.12.2026: the growth's term in the pair's lapse alone (`pairGrown`); past a spinning hole's
  turnaround radius its comoving frame, whose nature's way is a table of the observers' geodesics solved once a frame
  (`kerrClock`, `spunOver`, and the carry round a pair's spinning hole, `carryPace`); a pair's spinning hole's light by
  Kerr's lapse (over the light in `step_space.ts`); the stars round a pair with no grown well (`bodyLift` in
  `orbiters.ts`). Tooling for a check: the step's model (`scripts/laws/step_model.mjs`) and `pair_metric.ts` with its
  mirror rows taking the pair's frame, on which the pair's law runs. Unrun: "In a growing space a spinning hole takes a
  body ..." and "In a growing space a spinning hole's static frame is Kerr and de Sitter's"
  (`scripts/laws/kerr_matter.mjs`), "In a growing space a flow's path is Kottler's" (`scripts/laws/flows.mjs`), "In a
  growing space a pair's holes take a body at their grown spheres" (`scripts/laws/birth.mjs`), the step's frame at
  Expansion 0 (`step_pair.mjs same`) and its cost within the pair's frame. No tests, the operator's word of 13.12.2026.
- **F43, every image of a field particle where it stood when its light left.** Built 13 and 14.12.2026: each image at
  the crossing of its world line with the camera's past light cone (`worldLine`, `retardedDelay`, `retardedEnds` in
  `step_retarded.ts`), the line's third order where it holds to half a pixel (its yes over `RETARDED_GLSL`) and the
  body's own geodesic stepped back over the delay elsewhere (`pastStep`, `seeLine`, `pastSeen` in `step_past.ts`), a
  body born in place drawn from its birth, and the second image of a place behind the camera drawn where its ray
  leaves the camera, near the far edge of the ring (`seenStroke`, `imageShift`; `docs/scene/front.md`). The stepped
  past is a simplification with its three facts over `PAST_GLSL` (14.12.2026, the standing word): it leaves out the
  holes' motion over the delay, a pair's exact metric, Orbital Force's medium, Inertia below 1 and Expansion where the
  camera does not move with the growth. Unrun: the law waiting for F43 at Base Speed 0.3 (24 px), the falls and
  circles from 2 r_s and a newborn in orbit drawn nothing before its birth (`scripts/laws/rays.mjs`), whose text for
  the stepped past is not written, since `RETARDED_STEPPED_GLSL` reads the step's numbers and laws (`LAWS_GLSL`,
  `u_step`) that no stand-in hands; `lab.mjs hlsl` and a bench of the step's cost at the defaults (`bench.mjs
  passes`: the cursor's pieces within 6 r_s, two pulls a piece, `kerrSeen` written out twice more); a still of a
  place behind the camera and its second image. No tests, the operator's word of 13.12.2026.
- **G5, what is a show leaves the laws.** Built 14.12.2026: each stage of `advance` hands its numbers to its
  law's module or the show's (`stepFrameClock`, `stepTwoHoles`, `layLensTrace`, `stepTheStars`, `layWhiteHole` and the
  rest) and works none out itself; the planet is a show module of its own (`composite_planet.ts`); the Horizon Grid
  gives way by White Hole handed to it as its own number (`u_horizonGrowth_given`); the echo's rows and the sky's lens
  are declared by the laws that read them. Unrun: that the frame is the same bytes as before the move (`step_pair.mjs
  same`, a still against master's) and the white hole's law of `scripts/laws/light.mjs`. No tests, the operator's
  word of 13.12.2026.
- **F9, light round a ringing horizon near the shadow.** Built 13.12.2026: the far law (a tone's quadrupole bends
  light as a still one at the time the ray passes) and the still law near the hole (`ringBend`, `RING_BEND_FIT`,
  `scripts/ringdown/bend_curved.mjs`), read from 1.5 shadow radii out. Inside 1.5 shadow radii the oval stands in,
  its three facts dated 13.12.2026 over it in `composite_shader.ts` and `composite_bodies.ts`. Nature's law there,
  a table of the bend through the ringing metric in time (spin 0 by Zerilli's function moved to a gauge flat far
  away, some 1 to 2 days; every spin through Chrzanowski, Cohen and Kegeles' radiation gauge, most of a week),
  leaves three questions open: the gauge at the sky end, whether the strike's front cancels against the hole's
  curvature, and Kerr's radial function along the ray. A generator whose table is right only once it is run and
  read is no code an agent writes blind: the coordinator's decision of 14.12.2026 under the operator's standing
  word of 09.12.2026, beside the operator's word of 13.12.2026 (no tests). Its full section: `git log --
  docs/physics_plan/f_light.md`.
- **E13, a bound field's newborn stand where their fall puts them.** The law: a field nothing carries away is what
  has fallen since the hole began to pull, no past cut (the operator's word of 09.12.2026), carried event by event
  in `newborn_fall.ts` where every newborn falls from rest toward one hole that does not spin. Waiting since
  09.12.2026: births a horizon holds, put on the far end's plane after their tries (`rebirth` in `step_birth.ts`),
  and a bound birth where the pull leaves no well, which would give such a field a short past of its own: round
  two holes no proof holds that a bound body finds no orbit, and a field born inside a horizon is no scene a film
  makes. Its full section: `git log -- docs/physics_plan/e_matter.md`.
