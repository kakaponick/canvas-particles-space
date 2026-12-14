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
