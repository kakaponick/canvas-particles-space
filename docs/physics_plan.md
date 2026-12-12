# The physics plan

What the engine still owes: where its code is not simple, where its physics leaves nature, where it fails the
agents that drive it. The audit of 07.12.2026 (commit `9043e5a`) found most of it; packages added since find
the rest. Each package is one task for one agent in one worktree. A package that code, a doc or a commit
names and this plan does not has landed or been left: `git log --grep '<id>'` finds its commit.

## Taking a package

1. Choose one from **Order** whose "Waits for" is empty.
2. Read its section in its letter's file of `docs/physics_plan/`, then the findings its Sources cite
   (`light 2.3`: `docs/physics_plan/sources.md`, the source, then the item).
3. **Confirm each finding at HEAD by its symbol, since the sources' line numbers are those of `9043e5a`**,
   and the code has moved since. One marked inferred is also confirmed in numbers or on a still before
   anything changes. A source naming
   `field_step.ts` or `webgl_shaders.ts` means their parts: `field_step.ts`'s header maps each function of
   the step to its `src/lib/step_*.ts`, `webgl_shaders.ts` says where each shader went.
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
what it leaves out, so whoever takes the package measures it before building on it (step 3). What nature's law
would cost is read off what the law needs, not off its data's file: of NRSur7dq4's 17.5 MB the last 100 M of its
dynamics are 0.27 (E27).

## Order

Packages that edit one file take turns; the rest run side by side.

| Package | In a line | Waits for | Edits mainly |
|---|---|---|---|
| **`c_registry.md`** | | | |
| C4 | One declaration for a setting | | `particle_store.ts`, `scene.ts`, `field_step.ts` |
| C6 | The docs name the check behind each law written twice | G8 | `docs/scene/` |
| **`d_one_world.md`** | | | |
| D5 | A stream of random numbers for each subsystem | | `scene.ts`, `orbiters.ts`, `field_step.ts` |
| **`e_matter.md`** | | | |
| E4 | Viscosity carries angular momentum | | `field_step.ts` |
| E8 | The pair's chirp meets the ringing: the rest | | `companion.ts`, `scene.ts` |
| E9 | Expansion's redshift follows from Expansion | | `field_step.ts` |
| E10 | The blast and the flows keep what gravity keeps | | `blast.ts`, `flows.ts`, `field_step.ts` |
| E22 | Orbital Force's past where a ring holds matter round a spin whose axis is not the swirl's | | `newborn_swirl.ts`, `field_feedback.ts` |
| E25 | A star passing near r_t loses part of itself, and is torn whole only as deep as its structure says | | `orbiters.ts`, `tidal_debris.ts`, `step_birth.ts` |
| E30 | Under Inertia below 1 a piece moves a body by the drag's own integral | | `step_space.ts`, `step_stream.ts` |
| E31 | Inside a twentieth of its horizon's radius a hole of a pair moves a body by its own law | | `step_space.ts`, `step_pair.ts`, `orbiters.ts` |
| E38 | Round a spinning hole and a pair in a growing space the metric takes the growth |  | `step_kerr.ts`, `step_pair.ts`, `units.ts`, `flows.ts` |
| E39 | A far camera sees a hole's shadow in a growing space as Kottler's metric draws it | | `units.ts`, `scene.ts`, `composite_shader.ts`, `kerr_trace.ts` |
| E42 | Two holes become one where their horizons meet, and neither passes light on the way | | `pair_clock.ts`, `companion.ts`, `scene.ts` |
| E43 | A piece near a moving hole of a pair rides the turn of its boosted space | | `step_space_whirl.ts`, `step_pair_whirl.ts`, `pair_metric.ts` |
| E44 | A still hole's well holds up to Nariai's growth | | `units.ts`, `step_expansion.ts` |
| E46 | Each hole's spin precesses at its own rate, and the spins turn each other | | `companion.ts`, `pair_clock.ts`, `scene.ts` |
| E47 | Under Orbital Force with no flight the past round a second hole leaves the stream's field | | `particle_simulation.ts`, `newborn_swirl.ts`, `field_feedback.ts` |
| **`f_light.md`** | | | |
| F4 | Light takes time, where it is free | | `flows.ts`, `disc_glsl.ts` |
| F9 | Light round a ringing horizon is bent at its own distance | | `composite_shader.ts`, a table as `magnetosphere_table.ts` |
| F20 | The orbiting stars and the flows drawn as strokes take the shift | | `orbiters.ts`, `line_shaders.ts` |
| F24 | A line that sweeps round a hole's ring is drawn along its arc | | `line_shaders.ts`, `flows.ts` |
| F25 | A blast's light through the far field of a turning pair | | `pair_metric.ts`, `blast_echo_moving.ts` |
| F26 | A blast's light where a hole outruns it | | `blast_echo_moving.ts` |
| F28 | Round a spinning hole a particle's shift takes the speed the observer who turns with space measures | | `step_light.ts`, `step_space_light.ts`, `step_sheet.ts` |
| F30 | A spinning pair's echo costs the composite what a turning pair's did, and the boosted light what the still did | | `blast_echo_moving.ts`, `pair_clock.ts` |
| F31 | A blast's light reaches a place by a shadow's edge | | `blast_echo_moving.ts` |
| F32 | What the composite draws with no shift of its own comes in bluer by the camera's climb | | `composite_sky.ts`, `composite_show.ts`, `composite_bodies.ts` |
| F33 | Round a spinning hole the lens's camera stands at rest, as the scene's does | | `kerr_trace.ts`, `composite_lens.ts`, `disc_kerr.ts` |
| F34 | Round a pair a particle's climb and the camera's are the pair's lapse | | `step_space_light.ts`, `step_sheet.ts`, `scene.ts` |
| F35 | The bloom spreads light, and the grade's exposure multiplies it | | `finish_shaders.ts`, `particle_renderer.ts`, `grade.ts` |
| **`g_structure.md`** | | | |
| G2 | The bodies are a list | | `step_laws.ts`, `step_space.ts`, `composite_bodies.ts`, `composite_lens.ts` |
| G3 | A particle's kind has a name | | `step_record.ts`, the step's parts |
| G5 | What is a show leaves the laws | G6 | `scripts/scene_kinds.mjs`, `particle_simulation.ts` |
| G6 | `advance` in stages whose order is the code's | C4 | `scene.ts` |
| G8 | One text for a law | | many |
| G9 | Numbers that shape the picture have a name | | many |
| G10 | The scene's state in one place | | `scene.ts`, `space_grid.ts` |
| G12 | The merger's tables come with the first merger | | `merger_fits.ts`, `scene.ts`, the page's chunks |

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
- **The field's light arrives at once.** A delay needs the records of earlier frames (F4 takes what is free).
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
