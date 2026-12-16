# The physics plan

Closed to new packages (CLAUDE.md, "Checking a change"). An id that code, a doc or a commit names has landed or
been left: `git log --grep '<id>'` finds its commit.

## Laws waiting

One line per id a `waiting('<id>', ...)` of `scripts/laws/` or a `waits` of `scripts/lab.mjs` names: what is to
hold, and what waits on it. A law entered as waiting adds or extends its id's line here (CLAUDE.md, "A threshold
is the law's own"); the change that makes the law hold enters it as a law and deletes the line.

- **E31, the pair's matched floor on each hole**: a fall, a shift and a star's clock near either hole of a pair
  that moves or spins hold as that hole's own Kerr frame says. Waiting: four laws of `scripts/laws/birth.mjs` (a
  knob's jump of the pair, a fall along a spinning hole's axis, a falling body's shift round a moving pair and
  round one whose hole spins) and two of `scripts/laws/stars.mjs` (a falling star's clock root near the closest
  pair, an orbiting star's shift round a pair that moves or spins).
- **E38, a pair's holes in a growing space**: each takes a body at its grown sphere. Waiting: one law of
  `scripts/laws/birth.mjs`.
- **F26, a hole that outruns the blast's light**: every place the light reaches lit at its first light, at
  outruns 10 and 20. Waiting: one law of `scripts/laws/echo.mjs`.
- **F42, the sheet table by the light front**: the fixed sky's light round the close spinning pair within 2% of
  the reference front. Waiting: one law of `scripts/laws/echo.mjs`.
- **F43, every image where its particle stood when its light left**, at Base Speed 0.3 too. Waiting: one law of
  `scripts/laws/rays.mjs`.
- **G19, a body's image as large as the space that moves with it shows it**: far from a still hole the comoving
  camera's disc of a body within 2% of FLRW's solid angle, 1 / (a_e chi)^2; the straight line's depth in the hole's
  measure stretched by comovingSeen's map draws it up to 7% larger at Expansion 10 and 37% at -1, 22 to 24 degrees
  off the hole. Waiting: one law of `scripts/laws/rays.mjs`.
- **G17, a seek's frame of the merger over the sheet**: the same bytes from one play to the next. Waiting:
  `lab.mjs seek`'s Merger scene.

## Not run

Their laws and mirror rows run at every landing now; what no landing runs is owed when a change next touches
the code named.

- **E64** (`dragSpan`): a bench of the card's past under drag.
- **F4** (`seenEnd`, `placeAt`, `mapDelay`): a bench of the light times and map draws.
- **F25** (`hearAt`, `lightRow`, `echoSwing`): the composite's and the sheet table's time and compile.
- **F26** (`outrunSky`, `echoSheetOutrun`): the survey at an outrun, the outrun table's time and compile,
  `sheetHere` on the main thread.
- **F41** (`docs/scene/comoving_camera.md`): `lab.mjs hlsl`, a bench of the step under the growth, a still.
- **G2** (`BODY_TABLE`, `tracedLook`): the second hole's lens in `bench.mjs passes`, `step_pair.mjs` and its
  compile.
- **G18** (`jetTable`, `bloom`'s mip levels, `PhotonTables`): `lab.mjs units`, `step_pair.mjs same`, the
  bloom's bench.
- **F42** (`ECHO_FRONT`): `lab.mjs sheet`, the front's cost against the search.
- **E38** (`step_kerr_grown.ts`, `pairGrown`): `step_pair.mjs same` at Expansion 0, the step's cost in the
  pair's frame.
- **F43** (`step_retarded.ts`, `step_past.ts`): `lab.mjs hlsl`, a bench of the step, a still of a place
  behind the camera.
- **G5** (`advance`'s stages): `step_pair.mjs same`.

## Left as it is, with the reason

These leave nature or spend frame time, each with its yes.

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
  −0.94** (E11). The Bernoulli number −(h + b²/ρ) u_t + b^r b_t / (ρu^r) in place of −u_t, and those tables,
  need the library's snapshots fetched again, some 300 GB. SANE holds matter only from spin 0.5 up, as a law
  of `scripts/laws/jets.mjs` holds; the yes over the test in `jetHolds` (`step_jet.ts`) stands.
- **The gas has no height, no heat of its own and no map round the second hole.** Each is one more census
  pass and one more law.
- **Matter on the sheet takes a change of the flight's push in its plane alone.** The sheet is a diagram of
  the equator, with no third coordinate for an orbit the push tilts out of it (the standing word of
  09.12.2026; `docs/scene/flight.md`).
- **The page's time slows when a frame takes longer than a tenth of a second** (`frameScale`'s cap of 6). A
  film is rendered in a plain loop and never meets it.
- **At Far Clock 0 matter on the sheet near a fast spin is rushed.** In the body's own time a fall within 1 r_s
  of a spin of 0.998 needs more pieces a frame than `SHEET_STEPS` (96): its last piece is rushed (`measure()`'s
  `rushed`), a plunge from the last stable orbit ends 9.5% off its energy. Nature's law takes 2 048 pieces a
  frame there, the step 10.7 ms a frame at 200 000 on the RTX 3070 where 1.5 (the standing word of 09.12.2026;
  `docs/scene/sheet_matter.md`). Far Clock 1 is nature's, where every circle down to the last stable orbit
  holds.
- **Round a spin Light Front's field holds while the flash's distance moves.** Laid from Kerr's rays it takes
  75 to 103 ms a solve, so while a hole is dragged after the flash it stays as last solved and is solved again
  the first frame the distance stands still (`fieldTrace` in `scene.ts`). Nature's law, a solve each such frame,
  costs some 90 ms of the main thread a frame (the standing word of 09.12.2026).
- **A closing pair re-traces the blast's echo table on 43 to 69% of its frames** (Inspiral 50: some 730 µs a
  trace, 0.3 to 0.5 ms a frame). The exact trigger, a trace whenever the pair's shape moves, stays until a film
  needs a blast round a closing pair (the standing word of 09.12.2026).
- **Light round a ringing horizon inside 1.5 shadow radii** (F9): the oval stands in, its three facts dated
  over it in `composite_shader.ts` and `composite_bodies.ts`; nature's law is a table of the bend through the
  ringing metric in time, a generator run for days whose open questions only its run can settle.
- **A bound field's newborn** (E13): births a horizon holds are put on the far end's plane after their tries
  (`rebirth` in `step_birth.ts`), and a bound birth where the pull leaves no well has no past of its own
  (`newborn_fall.ts` carries the rest from rest toward one hole that does not spin).
