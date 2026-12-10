# Friction: the scene

Entries of the friction log (friction.md gives their shape and when one is due) on a law of the scene and what a change to it met, newest first.

### The census's sweeps hold the whole field inside the second hole (2026-12-09)
- Wanted / got: E13b's check, a second hole's past in the census's four sweeps (`scripts/gl_calls.mjs`). In all
  four the second hole (550 to 1 100 main radii) takes every birth of the disc in its first step, and the
  field is the ring the rebirth puts it on, far outside the column.
- Cause: the sweeps lay every slider at a share of its range for the uniforms' sake.
- Missing: a set of runs for the field's past whose field stands outside every horizon.
- Where: `scripts/gl_calls.mjs` (`scenesOf`, its header says what to read before a run is a check),
  docs/physics_plan/e_matter.md.

### Kerr's circle near a fast spin set going below its speed (2026-12-09)
- Wanted / got: matter on the sheet set going on Kerr's circles round a hole of spin 0.998; the circle 0.742
  r_s out sank toward the hole frame after frame while its energy and angular momentum held.
- Cause: `circleSpeed` (kerr_orbit.ts) and its twin `kerrCircle` (step_kerr.ts) hold the root under their
  speed at a tenth of r^1.5, "inside the photon orbit", but at 0.998 that floor reaches out to 0.78 r_s, past
  the photon orbit going with the spin and the last stable orbit: circles between are given 0.5 to 0.9 of
  their speed. The step reads it only as the first guess of the birth's secant, which solves it.
- Missing: the floor where the comment puts it, at the photon orbit's root, in both twins together (the
  mirror row `kerrCircle` holds them to each other, not to nature).
- Where: `circleSpeed` in `src/lib/kerr_orbit.ts`, `kerrCircle` in `src/lib/step_kerr.ts`.

### A law of the trails held at the default Trail Fade alone (2026-12-09)
- Wanted / got: a model of the card's rounding found F2's trails short of the steady light its law names, by 6
  to 27% at Trail Fade 0.01 on a 240 or 360 Hz display, which `pnpm test` (in doubles) and `light.mjs` (at
  Trail Fade 0.15) had passed. The fade is now owed until it comes to a halving (`OWED_MOST`).
- Missing: a model of the trails' format among the laws, so `pnpm test` meets the rounding itself.
- Where: `src/lib/particle_renderer.ts` (`OWED_MOST`), `scripts/laws/light.mjs`, `scripts/light.mjs`.

### A past guessed from the code, four to sixteen orders short (2026-12-09)
- Wanted / got: `gl_calls.mjs` run to its end on master never ended: the newborn's past of its sweeps is
  1e10 to 1e20 steps, where the stand-in runs some 24 000 a second. It now carries 250 000 steps at most.
- Missing: the sweeps' own pasts (docs/physics_plan/e_matter.md, E13), and `space.mjs check` naming a past
  longer than a render carries: a film at those knobs would never render.
- Where: `PAST_MOST` in `scripts/gl_calls.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### A birth judged by its first seconds near the hole (2026-12-09)
- Wanted / got: the field born with a short past beside the long, read within 2 r_s over the first seconds;
  they agreed, and both carried two defects (a field that thinned past the column, newborn bound for good),
  since fixed.
- Cause: within 2 r_s over the first half minute reads neither what leaves the column nor what circles at 10
  to 60 r_s.
- Missing: `measure.mjs --born` printing what stands past the column unasked (its header says how to read
  it meanwhile).
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`.

### Main-thread arithmetic that allocates nothing in the source and still fills the heap (2026-12-09)
- Wanted / got: a magnetar's loops laid each frame with no object made; the run still collected its young
  heap every few dozen frames and ran three times slower than its arithmetic. The same in `settleSteps` and
  `bornSpeed`, and in `foldWeights` by an index of -0.
- Cause: V8 boxes numbers (docs/render.md, "The per-frame path allocates nothing", says how and how to count it).
- Missing: a check of it in `pnpm test`: the young heap's collections counted over a scene's frames.
- Where: `src/lib/magnetosphere.ts`, `settleSteps` and `bornSpeed` in `src/lib/particle_simulation.ts`.

### A law of birth given to the card's rebirth alone (2026-12-08)
- Wanted / got: E2's flight as the speed a particle is born with, written into `rebirth`; `measure()` then
  read a wave of the whole first field falling from rest into the hole.
- Cause: a particle is born in two places, on the card (`rebirth`) and on the main thread (`spawnParticle`),
  and nothing in either says the other exists.
- Missing: one text of a birth both read, or a law of `pnpm test` that holds the two to the same record.
- Where: `spawnParticle` in `src/lib/particle_simulation.ts`, `rebirth` in `src/lib/step_birth.ts`.

### A photon held at the photon sphere, to read its circle off a still (2026-12-08)
- Wanted / got: one photon circling the hole, to measure where the sheet draws the photon sphere; no setting
  puts one on the circle, and the photons a flash sends evenly miss the critical impact parameter.
- Missing: a knob that sends one photon at a chosen impact parameter (knobs/sheet-light.md gives the search
  that finds one meanwhile).
- Where: `gridFrontX`, `gridPhotonCount`; `tracePhoton` in `src/lib/photons.ts`.

### Where growth and a pull are even, in the whole field (2026-12-06)
- Wanted / got: the ring where Expansion and the pull are even, dark between matter falling in and matter
  receding; the whole field, straight on, drew radial streaks and no ring, and a thin slab across the sight
  drew no flight at all, for no reason found.
- Missing: a field that can be a sheet across the sight (knobs/particles.md, "Expansion", gives the side view
  that shows it meanwhile).
- Where: `films/standoff/standoff.js`.

### A pair that spiralled in stays one hole when a live film loops (2026-12-05)
- Wanted / got: a tracer of Inspiral looping on the operator's screen; the second round would have opened on
  the merged hole.
- Cause: `?live=` wraps the film's clock inside the page's own scene and restarts nothing.
- Missing: a live film's wrap restarting the pair (knobs/companion.md gives the hold key meanwhile).
- Where: `stepPair` in `src/lib/companion.ts`, `film_in_scene.ts`.

### Reading where a ring stands off a tracer's still (2026-12-05)
- Wanted / got: the radius of the ring Inertia closes, at three inertias; the eye is good to half a radius
  at 720p, and no tool reads a radius off a still.
- Missing: a profile of brightness by radius from `space.mjs` itself, beside `still` (knobs/black-hole.md
  says how it is read meanwhile).
- Where: `space.mjs still`; `gravityInertia`, `lensingEnabled`.

### Matter on the sheet reached the throat only by Viscosity (2026-12-05)
- Wanted / got: matter on the sheet draining into the throat; at `gravityStrength` 1 an orbit five radii out
  takes 11 s, and only Viscosity winds a circling disc in.
- Missing: a Viscosity above 0.2, for a disc that must drain within a few seconds at `gravityStrength` 1.
- Where: `fieldViscosity`, `gridRideOrbit`; knobs/space-grid.md.

### Rings at equal steps along the well's surface (2026-11-27)
- Wanted / got: two cells of one well, a wide one and a thin one, the same length along the surface; the
  scene's rings are contour lines or equal radii, so no cell pair is ever equal.
- Missing: a Ring Spacing that lays the rings at equal steps along the surface, which would also clear them
  round the shadow as the scene's lines are (knobs/space-grid.md gives the film's own rings meanwhile).
- Where: `gridRingSpacing`; `films/fourth_dimension_pop/clips/06_above.js` (`RINGS`, `WALK`).

### A body that fades in or out over a hole showed the hole through it (2026-11-27)
- Wanted / got: the textbook's ball coming up with the picture; got a see-through ball with the hole inside,
  and at the openings a bare black disc under the chapter's title.
- Missing: a word of the chapter kit for "the picture comes up after the title", so no clip needs a black
  rect (craft/shapes.md gives the rect meanwhile).
- Where: `films/fourth_dimension_pop/clips/05_sheet.js` to `08_ripple.js`.

### A pair's ripple not seen until the merger (2026-11-27)
- Wanted / got: crests running out over the sheet from a circling pair; raising `gridWaveLift` folded the
  throats into bright needles beside the pair (pop film 5:02).
- Missing: a lift that falls off near the wells (a knob). At lift 3.5 a few pinched lines still converge
  beside the pair's middle; any lift that raises the far crests more folds them into a crease.
- Where: `PAIR`, `WAVES` in `films/fourth_dimension_pop/clips/08_ripple.js`; knobs/companion.md.
