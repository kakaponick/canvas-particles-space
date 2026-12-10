# Friction: the scene

Entries of the friction log (friction.md gives their shape and when one is due) on a law of the scene and what a change to it met, newest first.

### A table's law held only where its check points stood (2026-12-10)
- Wanted / got: E12, the merger's phase table run again over the scene's range (q to 1100, spins to
  0.998). The first run broke the phase law at once, (2,1) missing by 0.108 rad against the 0.08
  `attachPhases` claimed, and it took two more pod runs and a turn back to the agent that sent the task.
- Cause: the claim was measured at 300 check points of q 1 to 30 alone, and E12's Target sized the run's
  grid by that claim. Past q 100 the model attaches by another rule (its t_ISCO looked for only in its last
  250 M of fine dynamics, then its attachment clipped to the dynamics' end), which puts two kinks in every
  phase on a slant in ln q and the heavier's spin, and the heavier's spin wanted steps half as long
  everywhere. Neither was in the plan, the code or the paper.
- Now: a table read by a cubic is sized by its check points where it will be read, before the run: drop
  every other node of the last run and read the dropped points back (it told which spin needs the steps in
  minutes, with no pod), and record in the run how the model found each number (v5_attach.py's `branch`),
  so a kink is told from a steep stretch. Still missing: the kinks read by the model's own rule (E19).
- Where: `scripts/ringdown/v5_attach.py`, `merger_fits.ts` (`attachModel`), `scripts/laws/merger.mjs`.

### A ray march held near the default hole, then run at the knobs' ends (2026-12-10)
- Wanted / got: F11's march of a pixel's ray to the dust's sheet, its time within 2%; 48 even steps of 0.1
  rad held 0.5% round the default hole and at sheets within 5 radii, and missed by 40% to 5 000% from a
  camera 770 r_s off (Size 0.3%) or at Dust Depth -190, where most of the ray's time lies far from the
  hole; a sheet behind the blast then stayed dark on the screen, the front's and the echo's fades running
  on the camera's clock while the grain's light came late.
- Cause: the time was integrated as dt / dphi = 1 / (b u^2 (1 - u)), which grows as r^2 where the ray is
  far and the even step is long; the mirror row's inputs stopped at the default hole's neighbourhood.
- Now: a march's row takes the knobs' ends among its inputs from the first run (the farthest camera Size
  gives, a slider's ends, a ray skimming the shadow); a time along a ray is its chords plus what the clock
  adds past them. A strength that fades on a clock is read at the moment the light that shows it left.
- Where: `src/lib/blast_echo.ts`, `scripts/mirrors/rows.mjs` ("echoGrain, round a hole"),
  `BLAST_ECHO_MAIN` in `composite_show.ts`.

### A placing on the main thread timed by its seconds, not by its longest task (2026-12-10)
- Wanted / got: E13d's placing of the sheet's matter, timed by the page's whole wait (3.31 s at 200 000, Sheet
  Orbit 0.5), landed; the agent that sent the task sent back the 2.7 s of it that was one task, in which the page
  drew 5 frames a second. E13c's placing and a kind's working out (290 ms at Pull Falloff 4) were the same.
- Cause: `measure.mjs --born` told the wait, the main thread's busy seconds and the frames a second, and no
  number read a single task; CLAUDE.md's rule ("a long task while the scene runs makes the next frame jump")
  was read for Settings, not for the past.
- Now: `measure.mjs --born` names the longest task from the call, and the placing and the kinds come a slice
  a frame (`send` in `field_feedback.ts`, `orbitKind`'s jobs in `orbit_age.ts`). A new piece of main-thread work
  the past waits for is read by that line, never by its seconds alone.
- Where: `scripts/measure.mjs`, `src/lib/field_feedback.ts`, `src/lib/orbit_age.ts`, `src/components/particle_canvas.tsx`.

### A class's share that stays, missed by a sample, and a reference past too short (2026-12-10)
- Wanted / got: the sheet's matter placed at its age (E13d), held against a long past on the step's model.
  E13c's law passed while a class some of whose orbits stay (a share below 1 / 1 024) was placed as if none
  stayed; and Pull Falloff 4 on the sheet read 3.7 standard deviations from the model's past, where the
  placing was right and the past was not.
- Cause: 1 024 sampled births cannot see a share under 1 / 1 024; the law's count of what goes out and in read
  a birth of the last step, with no radial speed, as going out; and the model's own past at 1 000 particles
  and 3 000 steps had not settled at Pull Falloff 4 (two of its seeds stood 1.56 apart, against 2.08 for the
  placing at 3 000 particles and 6 000 steps).
- Now: a class's staying share is found over a grid of what a birth is drawn from (`stayShare`); a law that
  holds a placing against the model first reads the model against itself, two seeds, at the length it uses.
- Where: `src/lib/orbit_age.ts`, `scripts/laws/birth.mjs`, `scripts/laws/step_model.mjs`.

### A past's class read as settled from births all at one step (2026-12-10)
- Wanted / got: a bound for matter in orbit's past (E13c), read as the steps after which its counts stop
  moving. Born all at the past's first step, a ring of tilted circles never stopped: it went round in step
  for good, and no bound came. Then a span from the fastest birth's orbit fell short where Scatter is wide,
  and one from the longest of a sample of births came out past 10^150 frames.
- Cause: a stream gives birth all along, and a past that births all at once at its first step is not the
  stream's at any length; the slowest orbits of a class are its near-marginal ones, not its fastest; a search
  for a turning point by steps of a third in the log of the radius stepped over relativity's barrier, and the
  time integral then crossed a forbidden band.
- Now: a class's past spreads its births over the past's steps (`orbitWaits`), its span is the longest of a
  sample of its births' own times, and the search steps a hundredth of the radius at most (`orbit_age.ts`).
- Where: `src/lib/orbit_age.ts`, `step_birth.ts`, `scripts/laws/step_model.mjs`; docs/scene.md, "Matter in
  orbit is born at its age".

### The census's sweeps hold the whole field inside the second hole (2026-12-09)
- Wanted / got: E13b's check, a second hole's past in the census's four runs (`scripts/gl_calls.mjs`, every
  slider at a half, flat, four fifths, its top) with the cases after it off. In all four the second hole
  (Companion Size 550, 880 and 1 100 main radii) takes everything within 7.7e5 to 1.4e7 scene units of it at
  Event Horizon 1, and 1e9 to 3.5e10 at the runs' own Event Horizon, where the field's farthest place is 1.6e4
  to 8.4e4 from it: every birth of the disc is taken in its first step, and the step's rebirth puts it on the
  far end's plane in the ring from that capture radius to twice it about the hole's axis (`rebirth` in
  `step_birth.ts`). The runs' field is that ring, far outside the column, at rest (a half) or grazing the hole
  at 2 800 and 11 600 c (four fifths, the top).
- Cause: the sweeps lay every slider at a share of its range for the uniforms' sake; a second hole a half of
  Companion Size's range across is a hole 550 times the main one's, and the sweeps were not read for where
  the field stands.
- Now: before taking a census run as a scene's check, read where its holes' spheres stand against the field
  (`companionCapture`, `captureRadius` times the step's scene units a pixel, against the column's farthest
  place). Still missing: a set of runs for the field's past whose field stands outside every horizon.
- Where: `scripts/gl_calls.mjs` (`scenesOf`), docs/physics_plan/e_matter.md, E13b to E13h.

### Kerr's circle near a fast spin set going below its speed (2026-12-09)
- Wanted / got: matter on the sheet set going on Kerr's circles round a hole of spin 0.998, to hold the
  sheet's law to them; the circle 0.742 r_s out sank toward the hole frame after frame while its energy and
  angular momentum held, and at Far Clock 1 the horizon took it.
- Cause: `circleSpeed` (kerr_orbit.ts) and its twin `kerrCircle` (step_kerr.ts) hold the root under their
  speed at a tenth of r^1.5, "inside the photon orbit", but at 0.998 that floor reaches out to 0.78 r_s, past
  the photon orbit going with the spin (0.54 r_s) and the last stable orbit (0.62 r_s): circles between are
  given 0.5 to 0.9 of their speed (0.904 c at 0.742 r_s, where nature's is 0.995 c). The step reads it only
  as the first guess of the birth's secant (`orbitSpeed`), which the secant then solves.
- Now: a law takes nature's circle in its closed form (`circleOf` in scripts/laws/sheet_matter.mjs). Still
  missing: the floor where the comment puts it, at the photon orbit's root, in both twins together (the
  mirror row `kerrCircle` holds them to each other, not to nature).
- Where: `circleSpeed` in `src/lib/kerr_orbit.ts`, `kerrCircle` in `src/lib/step_kerr.ts`.

### A law of the trails held at the default Trail Fade alone (2026-12-09)
- Wanted / got: the fade's cost under F2's light that adds. A model of the card's rounding (each frame's
  fade and stroke rounded to a half float) found F2's trails short of the steady light its law names, by
  0.3% at the defaults and 6 to 27% at Trail Fade 0.01 on a 240 or 360 Hz display, which `pnpm test` (in
  doubles) and `light.mjs` (at Trail Fade 0.15) had passed.
- Cause: near its steady level a light's change in a frame is its share of a small fade, under half a step
  of a half float's 10 bits there, which rounds back to itself; a law read in doubles has no rounding to
  find, and the card's check ran one Trail Fade.
- Now: the fade is owed and taken once it comes to a halving (`OWED_MOST`), and `scripts/laws/light.mjs`
  holds every fade to a half or more at Trail Fade 0.01 to 1. Read a law of the trails on the card at the
  ends of the knobs it reads too (`light.mjs --set '{"trailIntensity":0.02}' --rates 60,240`), and model a
  rounding in Node before the card (a few lines that round to the format, as `glsl_run.mjs` rounds to 32
  bits). Still missing: such a model of the trails' format among the laws.
- Where: `src/lib/particle_renderer.ts` (`OWED_MOST`, `trailCarried`), `scripts/laws/light.mjs`, `scripts/light.mjs`.

### A past guessed from the code, four to sixteen orders short (2026-12-09)
- Wanted / got: `gl_calls.mjs` run to its end on master. It never ended, whatever kept or hashed its calls;
  the brief guessed the past's draws of many steps (f28adfa), and the agent before guessed some ten million
  draws. Read off the frame, the newborn's past of its sweeps is 6.1e10 steps at a half of every range,
  4.8e16 at four fifths and 3.5e20 at the top, three draws a step while the gas is mapped. The stand-in runs
  some 24 000 such steps a second even with nothing recorded, so the sweep at a half alone would take a month.
- Cause: no past is cut (00c0708), and 65a1f3e moved the ends to Pull Falloff 12 and Gravity Reach 2 100. In
  those sweeps the flight does not carry the births away (a second hole, matter in orbit), so the past is two
  falls from the field's far end. Past Pull Falloff 4 such a fall runs for days to years
  (docs/physics_plan/e_matter.md, E13).
- Now: read a span off the frame before reckoning a run's length (`scene.frame.fieldSettle`, as "A stand-in
  scene in a deep corner" below reads it). `gl_calls.mjs` carries 250 000 steps of a past at most and names
  the whole span on stderr. E13 carries a past by the fall where every newborn falls from rest toward one
  hole (`newborn_fall.ts`, 09.12.2026); the sweeps are not such a field and keep theirs, 8.6e10, 5.8e16 and
  4.2e20 steps since c842a6f. Still missing: their own pasts (e_matter.md, E13). A film at those knobs would
  never render either, and `space.mjs check` does not name a past longer than a render carries.
- Where: `PAST_MOST` in `scripts/gl_calls.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### A birth judged by its first seconds near the hole (2026-12-09)
- Wanted / got: the field born with a short past beside the field born with the long, read as the earlier
  checks of the birth read it: within 2 r_s from the first second, the fastest, the distance bins round the
  hole. They agreed, and both fields carried two defects those checks had passed. Nothing made anew what a
  hole flung aside past the column, so the field thinned as it ran: master's default page held 2 064
  particles past the column at its birth and 3 242 two minutes on, 4 746 and 6 957 at Base Speed 5. And the
  newborn went up with the flight's own speed, bound where their births were not: 280 of the default field
  (1 280 at Base Speed 5) circled the hole for good, on orbits no birth at the far end has.
- Cause: within 2 r_s over the first half minute reads neither what leaves the column nor what circles at 10
  to 60 r_s, and the model of the step had the card's rule and the page's birth, so it read the same.
- Now: the step makes anew what leaves the column's sphere going away, and a newborn goes up with its fall's
  speed (docs/scene.md, "What leaves the field is made anew", "The field is born as the stream");
  `scripts/laws/birth.mjs` counts the newborn bound whose birth was not. Hold a birth to a stream born at the
  far end alone and run three times the span, and read past the column (`--to 20000`) and over the last
  minute too. Still missing: `measure.mjs --born` printing what stands past the column unasked.
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `bornSpeed` in
  `src/lib/particle_simulation.ts`.

### Main-thread arithmetic that allocates nothing in the source and still fills the heap (2026-12-09)
- Wanted / got: a magnetar's loops laid each frame with no object, array or closure made (`traceLoop` in
  `magnetosphere.ts`); the code made none, and the run still collected its young heap every few dozen frames,
  some 15 KB a loop of 256 points, and ran three times slower than its arithmetic.
- Cause: V8 keeps a number written to a module-level `let` as a box it makes anew at each write, and a number
  handed to or returned by a function it does not fold into its caller (a long caller's calls usually) is a
  box made for the call. `process.memoryUsage().heapUsed` and the inspector's sampling heap profiler both
  missed it; a frame loop written at a module's top level boxes every number too, since it runs once, in the
  interpreter.
- Now: per-frame scratch numbers live in a module's `Float64Array` (`sums`, `place` in `magnetosphere.ts`),
  numbers go to hot helpers through it rather than as arguments, a function's result is written there, and a
  hot loop's body is written out in its function; `Math.hypot` of three takes their list too. Count the
  young heap's collections over the frames with a `PerformanceObserver` of `gc` entries (`kind`
  `NODE_PERFORMANCE_GC_MINOR`), the frames inside a function: `scripts/magnetosphere/lay_bench.mjs` does.
  A function the engine compiles and throws away again boxes every number while it waits: `node
  --trace-deopt` names it and why. An index of -0 was one (`w[-first]` with `first` 0 in `foldWeights`,
  "not unsigned int32" at every film's low twists, some 700 bytes a call of `fillTwisted`, 2026-12-09):
  an index is never a negated number. Again the same day (the past as old as the stream): `settleSteps`,
  which `advance` runs each frame, and `bornSpeed`, run for each newborn, handed numbers to helpers and made
  one collection in 60 000 frames and fourteen in 600 growths of 500, none once the numbers went through
  `birth` (`particle_simulation.ts`). Still missing: that habit in CLAUDE.md's "The per-frame path
  allocates nothing", and a check of it in `pnpm test`.
- Where: `src/lib/magnetosphere.ts`, `layDipoleLoop` in `src/lib/sheet_marks.ts`, `settleSteps` and
  `bornSpeed` in `src/lib/particle_simulation.ts`.

### A law of birth given to the card's rebirth alone (2026-12-08)
- Wanted / got: E2's flight as the speed a particle is born with, written into `rebirth` (`step_birth.ts`);
  at Nature `measure()` then read 1 187 particles within 2 r_s at 14.6 s, a wave of the whole first field
  falling from rest into the hole, though no particle made anew stood still.
- Cause: a particle is born in two places: on the card when the step makes it anew (`rebirth`), and on the
  main thread when the field grows, the scene's first 24 000 among them (`spawnParticle` in
  `particle_simulation.ts`, which wrote a kept speed of 0). Nothing in either says the other exists.
- Now: a change to what a particle is born with goes into both; `spawnParticle` takes the flight from
  `SpawnSettings.speed`. Still missing: one text of a birth both read, or a law of `pnpm test` that holds
  the two to the same record.
- Where: `spawnParticle` in `src/lib/particle_simulation.ts`, `rebirth` in `src/lib/step_birth.ts`.

### A photon held at the photon sphere, to read its circle off a still (2026-12-08)
- Wanted / got: one photon circling the hole, to measure where the sheet draws the photon sphere; Front
  Place lands on tenths of a radius and Photon Count on multiples of 64, so no setting puts a photon on the
  circle, and the photons a flash sends evenly miss the critical impact parameter by a thousandth of it,
  which winds them a third of a turn before they leave or fall.
- Now: search the flash's place and the count in Node for the photon nearest the critical impact parameter
  (sin of its angle off the hole is 1 / (rho n(rho)) at the flash's place of the medium, `mediumRadius` of
  the sheet's; then `tracePhoton` for the best few): the flash 5 radii out with `gridPhotonCount` 3136
  holds photon 1668 on the rim from 9 to 15 radii of run, which knobs.md now gives with Photons. Read the
  circle off the still's pixels by sector (the red over the other channels, its mean radius every 5
  degrees), with `gridClearing` 0, or the shadow's clearing hides the rim at Well Width 1. Still missing:
  a knob that sends one photon at a chosen impact parameter.
- Where: `gridFrontX`, `gridPhotonCount`, `gridClearing`; `tracePhoton` in `src/lib/photons.ts`.

### A neutron star's surface taken for the radius Star Surface names (2026-12-08)
- Wanted / got: matter taken at a neutron star's surface "at a radius of 3 r_s", as its package says; `advance`
  holds a planet's surface in shadow radii by the true distance (`planetAt`), so the star's was first taken
  the same way, at `neutronSurface` shadow radii from the middle.
- Cause: Star Surface is where the star's rim is seen, the grazing ray's impact parameter, and the surface
  itself lies nearer by a cubic (3 r_s is Star Surface 1.41, not 1.15). That stood only in the knob's
  description ("whose surface is seen this many shadow radii from its middle") and in `sheetSlow`'s
  arithmetic; knobs.md and the package said "its surface" for both.
- Now: `docs/scene.md`, "Its surface lies inside the rim seen", and `starRim`, `starRadius` in
  `src/lib/hole_stead.ts`; knobs.md gives both radii at three surfaces. A planet's Planet Surface is its
  own radius, drawn unbent: the two bodies' surfaces are in two measures until a planet's face is bent too.
- Where: `neutronSurface`, `planetSurface`; `surfaceDepth` in `src/lib/ray_image.ts`.

### Where growth and a pull are even, in the whole field (2026-12-06)
- Wanted / got: the ring r = (GM / H^2)^(1/3) from a mass, where Expansion and the pull are even, dark
  between matter falling in and matter receding (`gravityInertia` 1); the whole field, straight on, drew
  radial streaks from the middle to the frame's edges and no ring, at any pull.
- Cause: the even place is a sphere inside a column 5000 deep, and the matter before and behind it
  crosses the same pixels at Hubble's pace. A thin slab across the sight (`farZ` 500, `blackHoleDepth`
  50, `spawnRadius` 2500, `cameraMoveIn` -59) drew no flight at all; why was not found.
- Now: the field as one narrow current through the mass, seen from the side: `spawnRadius` 150,
  `cameraYaw` 70, lit by its speed (`speedGlow` 0.35, `speedGlowKnee` 0.06), so it dims where it stands,
  with marks at that radius either way along it. GM in short sides cubed a second squared is
  `gravityStrength` × 0.277 × the shadow's radius as a share of the short side. Matter carried from within
  two thirds of the radius turns back and falls; from beyond, it leaves. Still missing: that recipe in
  knobs.md, "Expansion", and a field that can be a sheet across the sight.
- Where: `films/standoff/standoff.js`.

### A pair that spiralled in stays one hole when a live film loops (2026-12-05)
- Wanted / got: a tracer of Inspiral on the operator's screen, looping; the second round would have opened
  on the merged hole, since Distance stood still through the wrap and the gap is the pair's state.
- Cause: `?live=` wraps the film's clock inside the page's own scene and restarts nothing; the pair's
  angle carries over too. (`restart` in `scene.ts` does put the pair back, since the change that logged this.)
- Now: a film that uses `companionInspiral` holds it at 0 for its first tenth of a second, which puts the
  gap back at Distance (knobs.md, section 8). Still missing: a live film's wrap restarting the pair.
- Where: `films/_lab_inspiral.js` of the task, `stepPair` in `src/lib/companion.ts`, `film_in_scene.ts`.

### Reading where a ring stands off a tracer's still (2026-12-05)
- Wanted / got: the radius of the ring Inertia closes, to test the law of knobs.md section 3 ("Where that
  ring stands") at three inertias; the flat tracers' rings stood a whole radius outside the law's (3.1, 4.1
  and 5.4 radii for 2.2, 3.2 and 4.3), which read as a law misunderstood.
- Cause: the default lens draws the flat field as if it lay behind the hole, so a ring is seen where a
  point lens images it, farther out; with `lensingEnabled` false the rings peaked at 2.1, 3.1 and 4.4.
  And no tool reads a radius off a still: the eye is good to half a radius at 720p.
- Now: measure a place round the hole in a tracer with `lensingEnabled` false (section 3 now gives both
  sets of numbers), and from the still's pixels, not by eye: the mean brightness of rings a quarter of a
  radius wide round the hole's centre (R is `blackHoleSize` percent of the short side), with Pillow and
  numpy. Still missing: that profile from `space.mjs` itself, beside `still`.
- Where: `gravityInertia`, `orbitalStrength`, `lensingEnabled`; `space.mjs still`.

### Matter on the sheet reached the throat only by Viscosity (2026-12-05)
- Wanted / got: the guide's recipe "Matter on the sheet" and the rows of films.md, "On the sheet", drawn
  again under the step that is a kick, then a move; the default `fieldViscosity` 0.01 and 0.05 left the
  throat's wall bare, and the recipe, which did not set `threeD` false, drew the sheet standing on edge
  from the 3D camera's default place (`gridTilt` does nothing there).
- Cause: an orbit now holds, so nothing but Viscosity brings a circling disc to the last stable orbit, and
  at `gravityStrength` 1 an orbit five radii out takes 11 s, longer than a warm-up.
- Now: a shot of matter draining into the throat takes `fieldViscosity` 0.15 to 0.2 (its top) or
  `gridRideOrbit` below 1, and the flat setup names `threeD` false. Still missing: a Viscosity above 0.2
  for a disc that must drain within a few seconds at `gravityStrength` 1.
- Where: `fieldViscosity`, `gridRideOrbit`, `gridRide`; FILM_GUIDE in `src/lib/film.ts`.

### A hole opened over a title took the whole free field (2026-11-29)
- Wanted / got: a hole that takes a title's words as they crumble; got every particle of the field pulled at
  once, a frame of lit streaks rising into the hole under the words.
- Cause: a particle no shape holds obeys the pull, and at Pull Falloff 0 the pull reaches the whole field
  within Gravity Reach; the title's fall needs Gravity on (its pull is Gravity / 2.5).
- Now: in a clip where the field draws nothing, turn it off (`fieldEnabled` false); otherwise hold it in a
  shape while the hole pulls.
- Where: clip 3 of `films/meditation_4d` at commit 205477c.

### A banknote let go into a pull went dark halfway down (2026-11-29)
- Wanted / got: a shape released into a pull below the frame (Pull Falloff 0, Inertia 0.97) pouring down as
  a waterfall; got the particles browning and going out a third of the way down.
- Cause: inertia 0.97 keeps 33 times the pull's push as the top speed, near the field's speed of light
  (1.2 short sides a second at any Gravity above 0, 21.6 px a 60th at 1080), where the Doppler
  factor (`particleDoppler`) dims and reddens a stroke.
- Now: hold the top speed to about two thirds of that (Inertia 0.92 at Gravity 1.2: at Pull Falloff 0 the
  top speed is 1.04 Gravity / (1 - Inertia) px a 60th at 1080), and turn `particleDoppler` to 0 for a fall
  that is a picture, not a body near the speed of light.
- Where: `drop` in clip 3 of `films/meditation_4d` at commit 0218510.

### Rings at equal steps along the well's surface (2026-11-27)
- Wanted / got: two cells of one well, a wide one and a thin one, the same length along the surface; the
  scene's rings are contour lines (equal steps of depth) or, with Ring Spacing, equal radii, and between two
  contour lines a cell is as long as the depth step where the wall is steep and longer everywhere else, so no
  wide and thin cell is ever equal, and no Ring Spacing between the two gives equal surface steps.
- Now: the film rules its own rings as shapes on `{ sheet }` points, one every equal step along the surface
  (a walked table of radius against surface length), leaves the scene's spokes on with Sheet Rings 1 and
  tunes the step so one ring lies on that one ring. Still missing: a Ring Spacing that lays the rings at
  equal steps along the surface, which would also clear them round the shadow as the scene's lines are.
- Where: "cells" in `films/fourth_dimension_pop/clips/06_above.js` (`RINGS`, `WALK`).

### A body that fades in or out over a hole showed the hole through it (2026-11-27)
- Wanted / got: the textbook's ball coming up with the picture and going with it; got a see-through ball with
  the hole's black shadow and the throat's crowded rings inside it at every fade (pop film clips 5 to 8), and
  at the openings the chapter's title lying over the ball.
- Cause: a shape's `opacity` dims its fill too, and shapes lie over the fade, so a half-lit ball shows what
  is under it at full strength.
- Now: a planet drawn by the scene (`planet`) never lets the hole through and fades with the picture; for a
  shape over the frame, lay an opaque black disc of the body's size under it for the body's whole life (same centre and
  values) and ramp only the body. At an opening, the chapter kit fades the picture in under the title, so
  the black disc showed alone on the lit sheet for 0.7 s, a bare black hole (review 5), whatever the ball's
  ramp: hold the whole frame black under the captions with a black rect (`size` [1.9, 1.05], its opacity
  1 until the title is gone at 2.4 s, then 0 over 0.6 s) and ramp the ball over the same 0.6 s. Still
  missing: a word of the chapter kit for "the picture comes up after the title", so no clip needs a rect.
- Where: the ball's draws at the head of `films/fourth_dimension_pop/clips/06_above.js` to `_08_ripple.js`, and at
  "mass" in `_05_sheet.js`.

### A pair's ripple not seen until the merger (2026-11-27)
- Wanted / got: crests running out over the sheet from a circling pair; got a flat-looking sheet until the
  merger, and raising `gridWaveLift` folded the throats into bright needles beside the pair (pop film 5:02).
- Cause: the spiral wave grows as 1 over the pair's distance and its crests lengthen with a slow orbit, so 6
  radii apart it is long and low; it is strongest at the pair's middle, where the steep wells fold first.
- Now: knobs.md, the pair's waves, "Crests seen while the pair still circles far apart": a faster orbit and
  coarser cells, not more lift, make the crests read. Four rounds of review went to lift and clearing alone.
- Still missing: a lift that falls off near the wells (a knob). At lift 3.5 a few pinched lines still
  converge beside the pair's middle; any lift that raises the far crests more folds them into a crease.
- Where: `PAIR`, `WAVES` in `films/fourth_dimension_pop/clips/08_ripple.js`.
