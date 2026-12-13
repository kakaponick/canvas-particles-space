# G. Structure: one thought in one place

Two faults run through the code: one thought held in several places (two holes, a law in GLSL and again in
TypeScript), or several thoughts in one place (`advance`). `scene.ts`, `particle_renderer.ts` and `film.ts`
are 2 400 to 2 950 lines: none is read in one call.

### G2. The bodies are a list

Sources: step 1.2, light 1.3, bodies 2.7.

- **Now.** Every law of the step is written for `hole` and again for `second`, three blocks a loop; `STEP_KEYS`
  names them in pairs; the composite draws the two rings in two blocks, and the second hole's lens is a
  function of its own (`companionBend`): it bends light as a point mass does, E² / r, E the ring from where it
  stands, which puts the ring right and leaves out the strong-field bend near its shadow, the higher images
  within some 1.2 of its shadow's radii, and the bend's next term beyond the ring, with no yes. The stars'
  pulls are written a third time in `orbiters.ts`.
- **Target.** In the step, `uniform vec4 u_body[BODIES * rows]` and a loop of `BODIES` (2, a constant) over
  three functions: a body's pull, its turn of space, what it takes; they join `step_laws.ts`, the table is a
  list of `step_numbers.ts` (`packed`), and the loops that call them are `step_space.ts` and `step_sheet.ts`.
  In the composite, one function for a ring and one for a shadow, and each body's lens traced as the main one
  is (`traceSweep` from its own camera, the Kerr ray for its spin), in place of `companionBend`. A third hole
  is then a number, though no package asks for one.
- **Keep.** A loop is called in one place (`main` in `field_step.ts` says why). The second hole's traced lens
  costs the composite a sweep a pixel where it bends: `bench.mjs passes` with a second hole, before and after,
  a row in `docs/frame_cost.md`. The step's pass and its cold compile before and after (`node
  scripts/step_pair.mjs`, which also tells whether the two texts write the same bytes).
- **Done when.** In the step's parts the word `companion` is left only where the bodies' table is packed; the
  two numbers are no worse. `companionBend` is gone, and on a tracer still the sky round the second hole
  stands where the ray followed directly from its camera puts it, its higher images within a pixel.

### G3. A particle's kind has a name

Sources: step 1.4, light 1.5.

- **Now.** `place.w` is the share of the flight speed and also the particle's kind; `look.y` is a rank plus
  `CLAIMED`; the signs of `style.y` and `deposit.z` are a layer and a hole. The tests are bare comparisons all
  over the step. The composite has the same habit: `u_trace_camera == 0.0` is no lens, `u_sheetWell_star <
  1.0` a hole and not a star, `u_turnX_focal > 0.0` is 3D.
- **Target.** One block of the step names the kinds and holds every test and every write: `isFlight()`,
  `isOrbit()`, `isDebris()`, `onSheet()`, `onLine()`, `setKind()`. It grows out of `KINDS_GLSL` in
  `step_record.ts`, which holds the four marks (`SHEET_PLACE`, `LINE_PLACE`, `GAS_LEAST`, `CLAIMED`) as one
  text for the step and both censuses. The record keeps its 22 floats: a float more is a read and a write for
  every particle, taken only if `bench.mjs passes` shows it free. The composite's switches become uniforms or
  `#define`d names of their own.
- **Done when.** `grep -n "place\.w" src/lib/field_step.ts src/lib/step_*.ts` finds that block alone, and the
  same holds for `CLAIMED` and for the two signs.

### G5. What is a show leaves the laws

Sources: step 1.5, bodies 1.8, light 1.1. Waits for the title's layout from G6.

- **Now.** `scripts/scene_kinds.mjs` (run by `pnpm lint`) enters each module the scene reaches as a law, show
  or joint; what is left of the show among the laws stands inside the joints. In the step (`field_step.ts`,
  `field_feedback.ts`): the shape the field gathers into and its census, its numbers among the step's own
  (`ShapeStep` in `StepSettings`, `particle_simulation.ts`: the one import of `WAITING`). In the composite: the
  title's dust, the cosmic web, the primordial plasma, the white hole, the film look. In `advance`: the
  title's layout. The sheet's two programs (`photon_program.ts`, `marks_program.ts`), laws, import parts that
  are laws: the program builders (`gl_program.ts`), the uniforms' senders (`gl_uniforms.ts`), the stroke's and
  the sheet's GLSL.
- **Target.** `WAITING` is empty: the shape's numbers travel beside the step's, from a module of the shape,
  and a joint hands them to the step. The title's layout is a function of the title's module that a stage of
  `advance` calls (with G6).
- **Done when.** `WAITING` is empty, and its joints are `scene.ts`, the renderer and the modules that hold the
  step's and the composite's `main`, each holding no law and no show of its own.

### G6. `advance` in stages whose order is the code's

Sources: bodies 1.1, 1.7, 3.4, 3.5; registry 10.

- **First, a cut that changes no behaviour**, proven by the same text or the same frame before and after
  (`node scripts/shader_hash.mjs`, `node scripts/step_hash.mjs`, `node scripts/gl_calls.mjs`: every call a
  scene makes on the card, taken in Node). Take it before the packages of E and F that edit `scene.ts`, when
  no other worktree has it changed (`git worktree list`, then `git diff master...<branch> --stat`).
- **Now.** `advance` is one function of 1 820 lines: 336 locals, 304 lines that copy a setting into
  `composite`, `settings` or `title`. Its order is held by comments (bodies 1.7). Ranges are clamped again
  here and there, apart from the specs.
- **Target.** Stages as functions of the module: the clocks, the world (`layLight`, `layHole`), the bodies,
  the camera, the step's numbers, the stars and the flows, the sheet and its marks, the composite's numbers. A
  stage takes what the stages before it made, by type, so one cannot be called early. They write into the
  objects made once with the scene and allocate nothing; no closure is made a frame. The plain copies are one
  list of keys and one loop (with C4).
- **Done when.** `advance` is under 150 lines of calls and no stage over 250; `advance`'s time on the main
  thread, a mean over 600 frames of the default scene in a lab page, is no higher than before (both numbers in
  the commit).

### G8. One text for a law

Sources: light 1.2, 1.3; bodies 1.4; registry 4.

- **Now.** Written twice, held in step by a comment:
  - GLSL and TypeScript: `kerr_glsl.ts` and `kerr_trace.ts`; `disc_glsl.ts` and `disc_trace.ts`;
    `traceSweep` and `lens_trace.ts`; `dent`, `sheetSlow`, `sheetSpace` and `space_grid.ts`; `weakAdds` and
    `weakDelta`; `sheetSpot` and `sheetDistance`; `spaceTurn` and `dragRate` (`sheet_marks.ts`);
    `circularSpeed`, `magnetise` and their twins; `lightIn` and `marksView.light`; `ownClock`, `wellPull` and
    the stars' loop.
  - GLSL twice: the two rings; and Kerr's leapfrog, a piece's closing turn and pull and the next
    one's opening, in `stepSpace` and again in `sheetFall`. The card's compiler writes each where it stands:
    332 instruction slots more, and the step of the newborn's past compiles a fifth to two fifths longer
    (medians 67.4 s against 55.3 and 48.0; 09.12.2026). One integrator for the sheet and space, the sheet's
    matter stepped through the space loop's pieces in its plane, takes them back.
  - TypeScript twice: the ray's integrator in `photons.ts` and in `sheet_marks.ts`; `carlsonRF` in three
    places; Gauss's nodes in five; the horizon's rate three times in `advance`.
- **Target.** What is twice in one language becomes one function or one exported text. What must be in two
  languages is a mirror, a row of `scripts/mirrors/rows.mjs`, and the sentence of `docs/scene/` that says "a
  change to X goes into Y" names the row (C6).
- **Done when.** Every pair above is one text or one row, and each row fails when one side's constant is
  changed (tried once for each, noted in the commit).

### G9. Numbers that shape the picture have a name

Sources: step 1.7, light 3.6, bodies 3.3.

- **Now.** Some sixty numbers the three sources list are neither a knob nor a constant with its reason
  (CLAUDE.md: "A number that shapes the picture is a knob").
- **Do.** Sort each into one of three: a knob (a spec whose default is the number, a row in its category's
  Fine Tuning, the audit); a constant that frame time, memory or precision holds, with the comment that says
  which; a consequence of a law, taken from `units.ts` or worked out. A number of the step joins `STEP_KEYS`;
  an effect's own goes in the effect's packed uniform, sent while it is on.
- **Read first.** `docs/composite_cost.md`, "Constants that stay constants", and the header of
  `scripts/bench.mjs`: a constant turned into a uniform is not free, gated or not.
- **Done when.** Each number the three sources list is one of the three, and the passes the new uniforms join
  are no slower.

### G17. A seek's frame of the merger over the sheet is the play's

Sources: G10's `node scripts/lab.mjs seek` (13.12.2026), its scene of the Merger preset, which waits for this.

- **Now.** The Merger preset (the sheet, no field), 1500 frames of 60 Hz at 1280 x 720, a copy put back after
  frame 300 or after frame 1499, draws its last frame 20 to 31 bytes apart from the play's, 1 level at most,
  scattered over x 31 to 1244 and y 161 to 632; every number of `measure()` and of `scene.frame` (33 613 of
  them: the step's settings, the composite's, the merger's table) is the play's, on master and after G10 alike.
  What differs is the card's or the renderer's: something a frame reads that `save` in `particle_renderer.ts`
  leaves out (its `numbers`, 17 slots written by hand, the layers it keeps, a table it sends by a version), or a
  pass that does not draw the same bytes twice. The count moved between five runs of one scene (31, 20, 21, 23, 25),
  which the second asks first. A 6 s film of a closing pair over the sheet, Light Path and the photons on, renders
  the same bytes by master's build and G10's.
- **Size.** 20 to 31 of 3 686 400 bytes, 1 level of 255, in the frame a seek lands on.
- **Target.** A seek's frame is the play's to the byte; what the renderer carries from one frame to the next is
  one object its copy takes whole, as the scene's `own` is, in place of the 17 slots.
- **Done when.** `lab.mjs seek` holds the Merger scene (its `waits` taken away), and two plays of it give the
  same bytes.

### G18. Every texture on a unit of its own

Sources: the decision of 13.12.2026 (the agent the operator talks to, under the operator's standing word of
09.12.2026): the borrowing kept for now, this package entered for its way out. F39 (`lendTitle` in
`particle_renderer.ts`), F43 (`TEXTURE_UNITS.lightTime`, `copyTarget` in `field_feedback.ts`).

- **Now.** All 32 units hold a texture (`texture_units.ts`, whose rule is that a frame binds nothing), and two
  textures borrow one: the lines' table (`flowLookupTexture`: the flows' and the stars' trails, and the ring of
  traces below it) takes the title's unit while the orbits and the flows are drawn, `lendTitle` binding it there
  at the start of `drawOrbits` and `drawFlows` and the title again at their end, the composite, the title's one
  reader, never drawing between; and F43's light-time table shares unit 16 with the scene's copy and the brightest
  light's target, which `copyTarget` binds there while they are made and then binds the table again. A borrow left
  standing draws no GL error: the composite would lay the table as the title, a trace would read the title as its
  table. `node scripts/lab.mjs units` reads the title's unit at every draw (13.12.2026: `u_title` one texture,
  `u_flowLookup` another; with the title's binding left out of `drawFlows`' end, `u_title` read the table and it
  failed); unit 16 it does not read yet.
- **Size.** Of the code: two borrows, `lendTitle` with its five calls and `copyTarget`'s binding back, some 30
  lines, and the one exception each to the rule of `texture_units.ts`. No frame leaves nature by it while `lab.mjs
  units` holds.
- **Target.** Each texture on a unit no other texture takes, bound once when it is made, so no frame binds a unit.
  Units come free where two textures one program reads together become one: the jets' two tables (`jetField` 23,
  RGBA8, and `jetEnergy` 25, R8, `field_feedback.ts`, read by the step's `step_jet.ts`) as two bands of one RGBA8
  texture, the energy in a band's red, frees 25 for the lines' table; the copy and the brightest target, which no
  shader reads, made on a unit kept for making textures alone, which a second merge frees [inferred: which pair of
  textures is read together and by which program is read off `TEXTURE_UNITS`' readers first: `gasMeans` and
  `gasSums`, or the shape census' `shapeRows` and `shapeTally`].
- **Done when.** `lendTitle` and the binding back in `copyTarget` are gone, every texture bound once where it is
  made; `lab.mjs units` holds over the title's unit, unit 16 and the units the merges free (its `units` option,
  `lab/units.js`), at the defaults and in its scene; the jets' laws of `scripts/laws/jets.mjs` hold and the step's
  frame at the defaults is the same bytes (`step_pair.mjs same`).
