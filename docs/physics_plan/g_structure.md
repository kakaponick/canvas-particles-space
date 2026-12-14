# G. Structure: one thought in one place

Two faults run through the code: one thought held in several places (two holes, a law in GLSL and again in
TypeScript), or several thoughts in one place (`advance`). `scene.ts`, `particle_renderer.ts` and `film.ts`
are 2 400 to 2 950 lines: none is read in one call.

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
