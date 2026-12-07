# G. Structure: one thought in one place

Two faults run through the code. One thought is held in several places (two engines, two holes, a law in
GLSL and again in TypeScript), or several thoughts lie in one place (the step, `advance`, the composite).
The files that hold them are 2 400 to 3 350 lines: none is read in one call, and `field_step.ts` cost the
audit two refused reads.

Three of these packages (G4, G6, G7) begin with a cut that changes no behaviour, proven by the shader's
text or the frame's numbers being the same before and after (`node scripts/shader_hash.mjs` prints the
hash of every shader source the renderer is given). Take those cuts before the packages of E and
F that edit the same files, and when no other worktree has the file changed (`git worktree list`, then
`git diff master...<branch> --stat`).

### G1. One engine: the flat mode is the 3D camera looking straight on

Sources: step 1.1, bodies 1.2, light 1.6. Waits for the operator's decision Q3.

- **Now.** `stepFlat` and `stepSpace` hold the laws twice, and not the same laws: the flat step pulls by
  the distance on the screen through a bell over depth (`gravityDepth`, `gravityBell`), takes what crosses
  a circle on the screen at any depth, and drags along the sight by a knob (`dragSight`). `advance`
  branches on `threeD` 27 times and keeps `view.blend`, `flatHoleScale`, two sheet cameras
  (`layFlatSheet`, `laySpaceSheet`) and their blend. The composite has `flatStar` and `sphereStar`,
  `nebulaFlat` and `nebulaSphere`, a grid on a box and on a sphere. 51 descriptions say "flat mode".
- **Target.** `stepFlat` is gone. 3D off is the camera's pose with no turn; the sheet's tilt is a pose of
  that camera. The knobs only the flat step read are taken out through the audit, and the films of
  `films/` that name one are edited until they plan. CLAUDE.md and `docs/scene.md` lose "a new law of the
  particles goes into both".
- **Done when.** `grep -c stepFlat src/lib` is 0; `advance` has no branch on `threeD` outside the camera's
  pose; the step's pass and the cold compile of its program are no slower than before (both numbers in the
  commit).

### G2. The bodies are a list

Sources: step 1.2, light 1.3, bodies 2.7.

- **Now.** Every law of the step is written for `hole` and again for `second`, three blocks a loop;
  `STEP_KEYS` names them in pairs; the composite draws the two rings in two blocks, and the second hole's
  lens is a function of its own (`companionBend`), which is how B1 came to be. The stars' pulls are
  written a third time in `orbiters.ts`.
- **Target.** In the step, `uniform vec4 u_body[BODIES * rows]` and a loop of `BODIES` (2, a constant)
  over three functions: a body's pull, its turn of space, what it takes. In the composite, one function
  for a ring and one for a shadow. A third hole is then a number, though no package asks for one.
- **Keep.** A loop is called in one place (`main` in `field_step.ts` says why). Measure the step's pass
  and the cold compile (`scene.ready()`), before and after.
- **Done when.** In `field_step.ts` the word `companion` is left only where the bodies' table is packed;
  the two numbers are no worse.

### G3. A particle's kind has a name

Sources: step 1.4, light 1.5.

- **Now.** `place.w` is the share of the flight speed and also the particle's kind (above 0, 0, -1, -2, -3
  and below); `look.y` is a rank plus `CLAIMED`; the signs of `style.y` and `deposit.z` are a layer and a
  hole. The tests are bare comparisons all over the step. The composite has the same habit: `u_trace.x ==
  0.0` is the stylized lens, `u_sheetWell.w < 1.0` a hole and not a star, `u_turnX.w > 0.0` is 3D.
- **Target.** One block of the step names the kinds and holds every test and every write: `isFlight()`,
  `isOrbit()`, `isDebris()`, `onSheet()`, `onLine()`, `setKind()`. The record keeps its 22 floats: a
  float more is a read and a write for every particle, taken only if `bench.mjs passes` shows it free.
  The composite's switches become uniforms or `#define`d names of their own.
- **Done when.** `grep -n "place\.w" src/lib/field_step.ts` finds that block alone, and the same holds for
  `CLAIMED` and for the two signs.

### G4. The step in parts: motion, light, picture

Sources: step 1.3, 1.5, 1.6; registry 10.

- **Now.** `fieldStepVertexShaderSource` is one template of 1 800 lines. The loops leave their results in
  fifteen globals for `stroke` and `rebirth`.
- **First, the cut that changes nothing.** The text in modules of its own, joined as `ride` and `behind`
  are joined today: the laws (`pullAt`, `wellPull`, `circularSpeed`, `ownClock`, `spaceTurn`,
  `inertiaOver`), the gas, the magnetic field, the sheet, the shape, the light (`climbed`, `heated`,
  `dopplerShift`, `stretched`), the stroke. The joined string is the same, byte for byte.
- **Then.** What a loop hands on is a `struct` it returns, where the compile time allows; the packed
  uniforms (`u_shape[8]`, `u_ride`, `u_gas`) get their names from one list, as `STEP_DEFINES` names
  `u_step`.
- **Done when.** The hash of the joined source is equal before and after the cut (both in the commit); no
  part is over 400 lines; no component of a packed uniform is named by a comment alone.

### G5. What is a show leaves the laws

Sources: step 1.5, bodies 1.8, light 1.1, 1.4. What is left waits for the cuts of G4 and G7 to land, the
title's layout for G6, and taking a feature out for the operator's decision Q4.

- **Now.** The modules the scene reaches are entered as laws, show or joints in `scripts/scene_kinds.mjs`,
  which `pnpm lint` runs: no law imports the show, and none of them reads `document` or `window`, the
  title's sprite being handed to the scene (CLAUDE.md, "The modules the scene reaches are laws or show").
  What is left of the show among the laws stands inside the joints. In the step (`field_step.ts`,
  `field_feedback.ts`): the shape the field gathers into and its census, with its numbers among the step's
  own (`ShapeStep` in `StepSettings`, `particle_simulation.ts`: the third import of `WAITING` in the
  script). In the composite (`webgl_shaders.ts`): the title's dust, the cosmic web, the primordial plasma,
  the white hole, the film look, and the stylized lens, eight knobs that do nothing under the traced lens.
  In `advance`: the title's layout. The sheet's two programs (`photon_program.ts`, `marks_program.ts`), laws,
  import the composite's module for the program builders and the sheet's GLSL: the other two of `WAITING`.
- **Target.** Each part G4 and G7 cut out has its line in the script as a law or as show, and `WAITING` is
  empty: the sheet's programs import parts that are laws; the shape's numbers travel beside the step's, from
  a module of the shape, and a joint hands them to the step. The title's layout is a function of the title's
  module that a stage of `advance` calls (with G6). Nothing is taken out without Q4.
- **Done when.** `WAITING` in `scripts/scene_kinds.mjs` is empty, and its joints are `scene.ts`, the renderer
  and the modules that hold the step's and the composite's `main`, each holding no law and no show of its
  own.

### G6. `advance` in stages whose order is the code's

Sources: bodies 1.1, 1.7, 3.4, 3.5; registry 10.

- **Now.** `advance` is one function of 1 820 lines: 336 locals, 304 lines that copy a setting into
  `composite`, `settings` or `title`. Its order is held by comments: `placeSheet` before the flows, the
  flash and `layMarks`; `stepOrbiters` after `equator`, `settings.ringEnergy` and `seenTurn`; `waveSheet`
  after `composite.pairWave`; the disc's loop after `traceU` and `stepFlow`. Ranges are clamped again
  here and there, apart from the specs.
- **Target.** Stages as functions of the module: the clocks, the world (D1), the bodies, the camera, the
  step's numbers, the stars and the flows, the sheet and its marks, the composite's numbers. A stage takes
  what the stages before it made, by type, so one cannot be called early. They write into the objects
  made once with the scene and allocate nothing; no closure is made a frame. The plain copies are one
  list of keys and one loop (with C4).
- **Done when.** `advance` is under 150 lines of calls and no stage over 250; `advance`'s time on the main
  thread, a mean over 600 frames of the default scene in a lab page, is no higher than before (both
  numbers in the commit).

### G7. The composite in parts, its uniforms and units by name

Sources: light 1.1, 1.7; registry 4, 10.

- **Now.** The composite's fragment shader is 1 720 lines with 226 uniforms, its `main` 600. The lens,
  the shadows and the rings are interleaved with the title's dust, the nebula, the web and the film. 106
  `vec4` uniforms name their components in a comment; the Horizon Grid's numbers lie in four of them and
  are put together at the call; `SHEET_GLSL` has 13, some marked unused, and nothing checks `sendSheet`'s
  order against them. The 23 texture units are numbers written in five files, with the list in CLAUDE.md
  as their only index.
- **First, the cut that changes nothing.** The text in modules, as `KERR_GLSL` already is: the sky, the
  lens, the bodies, the waves, the show, the finish. The joined string is the same, byte for byte.
- **Then.** A packed uniform is a row of a table (its name, its components' names) that writes both the
  shader's names and the call that sends it. The units are one object in one module, checked for a number
  used twice; CLAUDE.md points at it.
- **Read first.** The friction log, "Constants of the composite turned into uniforms cost a scene that
  draws none of them".
- **Done when.** The hash of each joined source is equal before and after the cut; `grep -nE
  "_TEXTURE_UNIT = [0-9]+" src/lib` finds one module; the composite's pass is no slower.

### G8. One text for a law

Sources: light 1.2, 1.3; bodies 1.4; registry 4.

- **Now.** Written twice, held in step by a comment:
  - GLSL and TypeScript: `kerr_glsl.ts` and `kerr_trace.ts`; `disc_glsl.ts` and `disc_trace.ts`;
    `traceSweep` and `lens_trace.ts`; `dent`, `sheetSlow`, `sheetSpace` and `space_grid.ts`; `weakAdds`
    and `weakDelta`; `sheetSpot`, `sheetDistance` and `contour`; `spaceTurn` and `dragRate`
    (`sheet_marks.ts`); `circularSpeed`, `magnetise` and `orbitRate`, `lineRate`; `lightIn` and
    `marksView.light`; `ownClock`, `wellPull` and the stars' loop.
  - GLSL twice: the wave in the composite and on the sheet (`waveReach` and `sheetReach`), the two rings,
    `discHeat`.
  - TypeScript twice: the ray's integrator in `photons.ts` and in `sheet_marks.ts`; `carlsonRF` in three
    places; Gauss's nodes in five; the horizon's rate three times in `advance`.
- **Target.** What is twice in one language becomes one function or one exported text. What must be in
  two languages is a row of `MIRRORS` (A3), and the sentence of `docs/scene.md` that says "a change to X
  goes into Y" names the row.
- **Done when.** Every pair above is one text or one row, and each row fails when one side's constant is
  changed (tried once for each, noted in the commit).

### G9. Numbers that shape the picture have a name

Sources: step 1.7, light 3.6, bodies 3.3.

- **Now.** CLAUDE.md: "A number that shapes the picture is a knob". The three sources list about sixty
  that are neither a knob nor a constant with its reason: the `0.02` of Orbital Force, Viscosity's floor
  of `0.5`, the windows of `magnetise`, `rayTorn`'s quarter radius and sixth of a turn, the ring's
  Doppler (`0.5`, the cube, the squared contrast), the octave of `shiftedLight`, the Lensed Grid's
  decades, the merger's curve in `stepPair`, the shape of Camera Float, a newborn's alpha and speed.
- **Do.** Sort each into one of three: a knob (a spec whose default is the number, a row in its
  category's Fine Tuning, the audit); a constant that frame time, memory or precision holds, with the
  comment that says which; a consequence of a law, taken from `units.ts` (A1) or worked out. A number of
  the step joins `STEP_KEYS`; an effect's own goes in the effect's packed uniform, sent while it is on.
- **Read first.** The same friction entry as G7: a constant turned into a uniform is not free.
- **Done when.** Each number the three sources list is one of the three, and the passes the new uniforms
  join are no slower.

### G10. The scene's state in one place

Sources: bodies 1.6, 1.9.

- **Now.** A film seeks by a copy of the scene: `carried`, a list of 32 objects, and `held`, 23 numbered
  slots written by hand in `held` and `putHeld` for the closure's own `let`s. A new `let` without a slot
  comes back wrong after a seek, in silence. Four modules pass results between their functions in
  variables of the module (`space_grid.ts`: `flat`, `space`, `shapeShare`, `shapeRim`; `beams.ts`;
  `sheet_marks.ts`; `lens_trace.ts`), shared by every scene of the thread; a film's render has two.
- **Target.** The closure's numbers are fields of one object in `carried`, and `HELD`, `held` and
  `putHeld` are gone (`state_copy.ts` copies a plain object all the way down). A module's scratch is made
  with the scene and handed to its functions.
- **Done when.** `HELD` is gone; the four modules declare no `let` and no object they write at their top
  level; a seek and a play to one second give one `measure()` (A4).
