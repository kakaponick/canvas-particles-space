# G. Structure: one thought in one place

Two faults run through the code. One thought is held in several places (two engines, two holes, a law in
GLSL and again in TypeScript), or several thoughts lie in one place (`advance`). The files that hold
them (`scene.ts`, `particle_renderer.ts`, `film.ts`) are 2 400 to 2 950 lines: none is read in one call.

The step was such a place and is cut: `field_step.ts` joins the shader from its parts
(`src/lib/step_*.ts`, none over 400 lines), and its header maps each function to its part. Where a package
below or a source names `field_step.ts`, it means the step: find the symbol in its part. The renderer's
shaders were another, and are cut by subject: `webgl_shaders.ts` says where each is, and a source that
names it means the part.

One of these packages (G6) begins with a cut that changes no behaviour, proven by the shader's
text or the frame's numbers being the same before and after, as the step's and the composite's were (`node
scripts/shader_hash.mjs` prints the hash of every shader source the renderer is given, `node
scripts/step_hash.mjs` those of the step's module, `node scripts/gl_calls.mjs` that of every call a scene
makes on the card, taken in Node). Take that cut before the packages of E and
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
  for a ring and one for a shadow. A third hole is then a number, though no package asks for one. In the
  step the three functions join `step_laws.ts`, the table is a list of `step_numbers.ts` (`packed`), and
  the loops that call them are `step_flat.ts`, `step_space.ts` and `step_sheet.ts`.
- **Keep.** A loop is called in one place (`main` in `field_step.ts` says why). Measure the step's pass
  and the cold compile, before and after (`node scripts/step_pair.mjs`, which also tells whether the two
  texts write the same bytes).
- **Done when.** In the step's parts (`src/lib/step_*.ts`) the word `companion` is left only where the
  bodies' table is packed; the two numbers are no worse.

### G3. A particle's kind has a name

Sources: step 1.4, light 1.5.

- **Now.** `place.w` is the share of the flight speed and also the particle's kind (above 0, 0, -1, -2, -3
  and below); `look.y` is a rank plus `CLAIMED`; the signs of `style.y` and `deposit.z` are a layer and a
  hole. The tests are bare comparisons all over the step. The composite has the same habit: `u_trace_camera ==
  0.0` is the stylized lens, `u_sheetWell_star < 1.0` a hole and not a star, `u_turnX_focal > 0.0` is 3D.
- **Target.** One block of the step names the kinds and holds every test and every write: `isFlight()`,
  `isOrbit()`, `isDebris()`, `onSheet()`, `onLine()`, `setKind()`. It grows out of `KINDS_GLSL` in
  `step_record.ts`, which holds the four marks (`SHEET_PLACE`, `LINE_PLACE`, `GAS_LEAST`, `CLAIMED`) as
  one text for the step and both censuses. The record keeps its 22 floats: a
  float more is a read and a write for every particle, taken only if `bench.mjs passes` shows it free.
  The composite's switches become uniforms or `#define`d names of their own.
- **Done when.** `grep -n "place\.w" src/lib/field_step.ts src/lib/step_*.ts` finds that block alone, and
  the same holds for `CLAIMED` and for the two signs.

### G4. The step reads the sheet's uniforms by name

Sources: step 1.6; registry 10. What is left of "The step in parts": its cut, its structs
and the names of its own packed uniforms are in, and so are the names it waited for, the sheet's rows.

- **Now.** A packed uniform the step declares is named once, by a list of the part that reads it (`packed`
  in `step_numbers.ts`: `u_shape`, `u_gas`, `u_paletteSize`). The sheet's uniforms are rows of
  `SHEET_ROWS` and `RIDE_ROWS` (`sheet_glsl.ts`), which name each component where it is declared
  (`u_sheetWell_throat`, `u_ride_share`) and where it is sent (`sendSheet`); `step_sheet.ts` still reads
  four of them by letter: `u_sheetWell.x` and `.w`, `u_sheetWell2.xy` and `.w`. `u_ride` has two lists:
  `RIDE` in `step_sheet.ts`, which the step reads by (`ride_share`, `ride_unit`, `ride_seen`) and
  `fillRide` packs by, and its row of `RIDE_ROWS`, which `RIDE_GLSL`, the flows' shader
  (`line_shaders.ts`) and `particle_renderer.ts` go by.
- **Target.** The step reads the wells by the rows' names, and `RIDE` gives way to its row for `u_ride`.
  A line given a name is a line no driver has compiled: it lands once a browser has compiled the step.
- **Done when.** `grep -nE "u_sheetWell2?\.[xyzw]" src/lib/step_*.ts` finds nothing, and `u_ride`'s numbers
  are named in one module.
- **Not checked: needs a browser.** What the step's structs were landed without, each open until taken
  (`docs/frame_cost.md`, "The step in parts", holds what was measured):
  - the same bytes as the text of `7b8d564` in the two scenes of twelve that were not run once nature's
    constants stood in the step: `node scripts/step_pair.mjs same <that text> --set
    '{"threeD":false,"blast":1.5,"expansion":-0.05,"expansionRedshift":2}' --set
    '{"orbitCount":64,"orbitSize":6,"orbitEccentricity":0.8,"orbitSpeed":5,"orbitTidal":20,"orbitTidalShare":0.3,"orbitClosest":1.5,"then":{"fieldOrbit":0.4}}'`;
  - whether a `Stepped` handed to the loops costs the step's cold compile anything: it took longer than the
    cut's text (`c62055e`) in 17 of 24 rounds, inside its spread in every session; ten rounds of
    `step_pair.mjs compile` of the two texts on a quiet machine tell;
  - the step's pass on the card's clock, `node scripts/bench.mjs passes <the cut's build> <this build>`
    twice each on a disc in orbit, on the discrete card;
  - `node scripts/lab.mjs step` run once since it sends `u_gas`, `u_ride` and `u_paletteSize` through
    the parts' own `fillGas`, `fillRide` and `fillPaletteSize` (in Node they pack the floats it sent
    before).

### G5. What is a show leaves the laws

Sources: step 1.5, bodies 1.8, light 1.1, 1.4. What is left waits for the cuts of G4 and G7 to land, the
title's layout for G6, and taking a feature out for the operator's decision Q4.

- **Now.** The modules the scene reaches are entered as laws, show or joints in `scripts/scene_kinds.mjs`,
  which `pnpm lint` runs: no law imports the show, and none of them reads `document` or `window`, the
  title's sprite being handed to the scene (CLAUDE.md, "The modules the scene reaches are laws or show").
  What is left of the show among the laws stands inside the joints. In the step (`field_step.ts`,
  `field_feedback.ts`): the shape the field gathers into and its census, with its numbers among the step's
  own (`ShapeStep` in `StepSettings`, `particle_simulation.ts`: the one import of `WAITING` in the
  script). In the composite (`webgl_shaders.ts`): the title's dust, the cosmic web, the primordial plasma,
  the white hole, the film look, and the stylized lens, eight knobs that do nothing under the traced lens.
  In `advance`: the title's layout. The sheet's two programs (`photon_program.ts`, `marks_program.ts`), laws,
  import parts that are laws: the program builders (`gl_program.ts`), the stroke's and the sheet's GLSL.
- **Target.** Each part G4 and G7 cut out has its line in the script as a law or as show, and `WAITING` is
  empty: the shape's numbers travel beside the step's, from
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

### G7. The photons' and Sheet Marks' uniforms by name

Sources: light 1.7; registry 10.

- **Now.** The renderer's programs take their packed uniforms from rows (`src/lib/uniform_rows.ts`): a row
  declares the vector, gives the GLSL a name for each component and types its send, and tsc refuses a
  value sent in another's place. Two programs built in modules of their own do not: the photons'
  (`photon_program.ts`) and Sheet Marks' (`marks_program.ts`) declare twenty `vec4` uniforms whose
  components a comment names, most with a component nothing reads, and send them through a setter of their own
  (`set(u.run, ...)`). Their shaders read the sheet's uniforms by letter eleven times (`u_sheetWell.x`), as
  the field's step does (G4 names the step's). Four lines of `grid_shaders.ts` read a row by letter as well
  (`u_flash.yz` twice, `u_flashField.x` and `.y`, `u_sheetWell.x`): A1 and B5 landed them while the rows
  were on a branch, and they stand as their agents compiled them. So does one of `composite_bodies.ts`
  (`u_neutronVeins.x`), beside a plain vec2 read by its letters (`u_neutronBend`): E11's section holds both.
- **Target.** Each program's packed uniforms are rows of a table in its module, declared by
  `declareRows` and sent by name. `rowUniforms` and `put2` to `put4` stand in
  `particle_renderer.ts` today: they and the setters under them move to a module both programs import.
  The sheet's uniforms are read by their names (`u_sheetWell_throat`), in `grid_shaders.ts` too. A
  component nothing reads is `''`.
- **Keep.** A line given a name is a line no driver has compiled, though the preprocessor makes it the
  line it was: it lands once a browser has compiled its program. Prove the change as the composite's was
  (the commit of 08.12.2026 that named the composite's says how): the names put back to letters and the
  code line for line the same, from `node scripts/shader_hash.mjs --dump` and, for these two programs,
  whose sources are joined inside their modules, `node scripts/gl_calls.mjs --sources`; and
  `node scripts/gl_calls.mjs` printing the same lines before and after, which says the card is sent the
  same calls.
- **Done when.**
  - `grep -nE "uniform vec[234] u_" src/lib/photon_program.ts src/lib/marks_program.ts` finds only
    vectors that are one thing throughout.
  - `grep -rnE "u_(sheet|flash)[A-Za-z0-9]*\.[xyzw]" src/lib` finds `field_step.ts` and the step's parts
    alone, or nothing once G4 has named the step's.
  - The composite's pass is no slower with its uniforms named than it was with their letters. Not checked:
    needs a browser. The rounds taken before browsers were closed to agents do not settle it
    (`docs/frame_cost.md`, "Names for the packed uniforms"): four of an earlier build of the names read
    it level with the control, two of the build that landed read it 1.8 times the control's, on a card
    other agents' jobs shared, and no round was taken after. What says the card's work is the same: its
    calls (`gl_calls.mjs`, the same lines as master's) and its shaders once the preprocessor has put the
    letters back. Take master's build and the build before the names in one turn of the bench, each
    named three times.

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
  two languages is a mirror, a row of `scripts/mirrors/rows.mjs`, and the sentence of `docs/scene.md`
  that says "a change to X goes into Y" names the row.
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
- **Read first.** The friction log, "Constants of the composite turned into uniforms cost a scene that
  draws none of them": a constant turned into a uniform is not free.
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
