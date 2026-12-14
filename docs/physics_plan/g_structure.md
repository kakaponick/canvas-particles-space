# G. Structure: one thought in one place

Two faults run through the code: one thought held in several places (two holes, a law in GLSL and again in
TypeScript), or several thoughts in one place (`advance`). `scene.ts`, `particle_renderer.ts` and `film.ts`
are 2 400 to 2 950 lines: none is read in one call.

### G2. The bodies are a list

Sources: bodies 2.7.

- **Now.** The step reads each hole from the bodies' table (`BODY_TABLE` of `step_numbers.ts`, `b_<name>(k)`,
  `bodyAt`, `bodyVel`, `bodySpin`), rows of `u_step` after its own numbers, and the composite follows each hole's
  lens by one text (`tracedLook`) and draws each shadow and ring by one (`shadowEdgeOf`, `shadowBeside`,
  `ringLight`). Left: a body's pull, its turn of space and what it takes are still written in the loops over the
  holes in `stepSpace` and in the floor's loop (`step_space_pair.ts`), not three functions of `step_laws.ts`'s text
  (it stands at 399 lines: a part of its own joined into it), and the stars' pulls are a third text of each
  hole's in `orbiters.ts` (2.7), which a list of the same rows on the main thread would read.
- **Keep.** A loop is called in one place (`main` in `field_step.ts` says why). Measured when the operator lifts
  the word of 13.12.2026: the second hole's traced lens costs the composite a sweep a pixel where it bends
  (`bench.mjs passes` with a second hole, a row in `docs/frame_cost.md`); the step's pass and cold compile with
  the table (`step_pair.mjs`); on a tracer still the sky round the second hole stands where the ray followed
  directly from its camera puts it, its higher images within a pixel.
- **Done when.** The three functions are `step_laws.ts`'s and each loop over the holes calls them; the stars read
  the bodies' rows.

### G5. What is a show leaves the laws

Sources: step 1.5, light 1.1.

- **Now.** `WAITING` of `scripts/scene_kinds.mjs` is empty and its joints are `scene.ts`, the renderer,
  `field_step.ts` and `composite_shader.ts`: the step's runner (`field_feedback.ts`) is a law, handed the
  step's text and a shape's census (`FieldClaims`, `shape_census.ts`) by the renderer; the shape's numbers
  travel beside the step's (`ShapeStep` of `step_shape.ts`, the step keeping `shapeHeld`); the title's layout,
  the shape library and the film look are functions of show modules a stage of `advance` calls (`layTitle`,
  `shape_library.ts`, `layFilm`); the composite's show declares the uniforms only it reads in its modules, and
  the ringing horizon's oval and the lens fringe left its `main`. Left: `scene.ts`'s stages still work the
  laws' numbers of a frame themselves (G6 made each a function of `scene.ts`), a joint holding laws of its own;
  the Horizon Grid's light in `BODIES_MAIN` (`composite_bodies.ts`, a law) gives way by White Hole, a number
  of the show's; the planet drawn in the hole's stead stands in `composite_bodies.ts` (`PLANET_GLSL`) beside
  its map's turn of the show's (`planet_turn.ts`).
- **Target.** Each stage of `advance` hands its numbers to a function of its law's module, as `layTitle` and
  `layShape` are the show's; a law's text reads no number of the show's.
- **Done when.** `scene.ts`'s stages hold calls and no law's arithmetic, and no law's GLSL reads a uniform the
  show declares.

### G17. A seek's frame of the merger over the sheet is the play's

Sources: G10's `node scripts/lab.mjs seek` (13.12.2026), its scene of the Merger preset, which waits for this.

- **Now.** The Merger preset (the sheet, no field), 1500 frames of 60 Hz at 1280 x 720, a copy put back after
  frame 300 or after frame 1499, draws its last frame 20 to 31 bytes apart from the play's, 1 level at most,
  scattered over x 31 to 1244 and y 161 to 632; every number of `measure()` and of `scene.frame` (33 613 of
  them: the step's settings, the composite's, the merger's table) is the play's, on master and after G10 alike.
  The count moved between five runs of one scene (31, 20, 21, 23, 25), which the second asks first. A 6 s film
  of a closing pair over the sheet, Light Path and the photons on, renders the same bytes by master's build and
  G10's. Its first part landed 13.12.2026: what the renderer carries from one frame to the next is its `own`,
  which its copy takes whole in place of the 17 slots (`docs/render.md`, "The renderer's state is in one place
  too"); a load traces the echo's tables, solves the flash's field and sends the ring's energy again from the
  keys put back, and forgets every table sent by a version, the merger's and the flows' paths now too. Read, not
  run (no tests, 13.12.2026): of what this adds to the copy the Merger preset reaches only the merger's version,
  whose table a seek sent again before unless its version had not moved, so the bytes are left to a pass that
  does not draw the same bytes twice, as the moving count says, and the scene keeps its `waits`.
- **Size.** 20 to 31 of 3 686 400 bytes, 1 level of 255, in the frame a seek lands on.
- **Target.** A seek's frame is the play's to the byte: the pass that draws other bytes from one play to the
  next found (two plays of the scene, the frame's bytes compared pass by pass) and made to draw the same.
- **Done when.** `lab.mjs seek` holds the Merger scene (its `waits` taken away), and two plays of it give the
  same bytes.

### G18. Every texture on a unit of its own

Sources: the decision of 13.12.2026 (the agent the operator talks to, under the operator's standing word of
09.12.2026): the borrowing kept for now, this package entered for its way out. F39 (`lendTitle` in
`particle_renderer.ts`), F43 (`TEXTURE_UNITS.lightTime`, `copyTarget` in `field_feedback.ts`), F30
(`drawEchoGrid`).

- **Now.** Its first part landed 13.12.2026: the jets' two tables are one RGBA8 texture of two bands along its
  depth (`jetTable` 23, the energy in the second band's red, `step_jet.ts` reading the first band at half the
  layer and the second at half past the middle), which freed 25 for the lines' table (`lineTable`); a neutron
  star's lean is the last row of the merger's texture (`MERGER_LEAN_ROW`, read by the composite at its texel's
  middle), which freed 24 for `make`, where `copyTarget` makes the scene's copy and the brightest light's target,
  no sampler pointed there. `lendTitle` and the binding back in `copyTarget` are gone. Two textures take turns
  on a unit still: the echo's coarse grid is bound on the still pair's table's unit (`echoTable`) as the echo
  turns from the still pair's to the moving one's, and the bloom's levels take `bloom` in turn every frame. The
  two gasMeans/gasSums and shapeRows/shapeTally pairs the first Target guessed at cannot merge: the means and the
  tally passes read the one and draw into the other, a feedback loop on one texture.
- **Size.** Of the code: the grid's binding as the echo turns and the bloom's per pass, the two exceptions
  `texture_units.ts` names. Of memory: the energy band holds four bytes a cell where its R8 table held one, some
  28 MB more for MAD's five spins at 96 x 96 x 201 [inferred: from orbit.md's sizes, not measured].
- **Target.** No frame binds a unit: the grid on a unit of its own, which a third merge frees [inferred: two
  tables one program reads at their texels' middles, as the lean and the merger's were: `clockTable` and
  `echoSheet`, both the composite's echo's, read off their formats first]; the bloom's levels as the levels of
  one texture on `bloom`, each pass drawing into level k and reading k - 1 through its base and top level (a
  texture parameter, no binding), which WebGL2 takes as no feedback loop [inferred].
- **Done when.** `lab.mjs units` holds over the title's, `lineTable`'s, `lightTime`'s and `make`'s units (its
  defaults, `lab/units.js`), at the defaults and in its scene; the law "Each texture stays on its unit" holds;
  the jets' laws of `scripts/laws/jets.mjs` and the mirrors `jetHolds`, `neutronHeat`, `neutronLight` and the
  sheet's waves hold; the step's frame at the defaults is the same bytes (`step_pair.mjs same`); none of these
  ran for the first part (the operator's word of 13.12.2026, no tests).
