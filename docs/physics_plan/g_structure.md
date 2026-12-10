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

### G2. The bodies are a list

Sources: step 1.2, light 1.3, bodies 2.7.

- **Now.** Every law of the step is written for `hole` and again for `second`, three blocks a loop;
  `STEP_KEYS` names them in pairs; the composite draws the two rings in two blocks, and the second hole's
  lens is a function of its own (`companionBend`), which is how B1 came to be: it bends light as a point
  mass does, E^2 / r, E the ring B1 gave it from where it stands, which puts the ring right and leaves out
  the strong-field bend near its shadow, the higher images within some 1.2 of its shadow's radii, and the
  bend's next term beyond the ring. The stars' pulls are
  written a third time in `orbiters.ts`.
- **Target.** In the step, `uniform vec4 u_body[BODIES * rows]` and a loop of `BODIES` (2, a constant)
  over three functions: a body's pull, its turn of space, what it takes. In the composite, one function
  for a ring and one for a shadow, and each body's lens traced as the main one is (`traceSweep` from its own
  camera, the Kerr ray for its spin): the strong-field bend and the higher images round the second hole
  too, in place of `companionBend`. A third hole is then a number, though no package asks for one. In the
  step the three functions join `step_laws.ts`, the table is a list of `step_numbers.ts` (`packed`), and
  the loops that call them are `step_space.ts` and `step_sheet.ts`.
- **Keep.** A loop is called in one place (`main` in `field_step.ts` says why). The second hole's traced
  lens costs the composite a sweep a pixel where it bends: `bench.mjs passes` with a second hole, before and
  after, a row in `docs/frame_cost.md`. Measure the step's pass
  and the cold compile, before and after (`node scripts/step_pair.mjs`, which also tells whether the two
  texts write the same bytes).
- **Done when.** In the step's parts (`src/lib/step_*.ts`) the word `companion` is left only where the
  bodies' table is packed; the two numbers are no worse. `companionBend` is gone, and on a tracer still the
  sky round the second hole stands where the ray followed directly from its camera puts it, its higher
  images within a pixel.

### G3. A particle's kind has a name

Sources: step 1.4, light 1.5.

- **Now.** `place.w` is the share of the flight speed and also the particle's kind (above 0, 0, -1, -2, -3
  and below); `look.y` is a rank plus `CLAIMED`; the signs of `style.y` and `deposit.z` are a layer and a
  hole. The tests are bare comparisons all over the step. The composite has the same habit: `u_trace_camera ==
  0.0` is no lens, `u_sheetWell_star < 1.0` a hole and not a star, `u_turnX_focal > 0.0` is 3D.
- **Target.** One block of the step names the kinds and holds every test and every write: `isFlight()`,
  `isOrbit()`, `isDebris()`, `onSheet()`, `onLine()`, `setKind()`. It grows out of `KINDS_GLSL` in
  `step_record.ts`, which holds the four marks (`SHEET_PLACE`, `LINE_PLACE`, `GAS_LEAST`, `CLAIMED`) as
  one text for the step and both censuses. The record keeps its 22 floats: a
  float more is a read and a write for every particle, taken only if `bench.mjs passes` shows it free.
  The composite's switches become uniforms or `#define`d names of their own.
- **Done when.** `grep -n "place\.w" src/lib/field_step.ts src/lib/step_*.ts` finds that block alone, and
  the same holds for `CLAIMED` and for the two signs.

### G5. What is a show leaves the laws

Sources: step 1.5, bodies 1.8, light 1.1, 1.4. What is left waits for the title's layout for G6. The
neutron star's show (its veins, the plasma's flow, the lit rim, the glow) and the stylized lens left the
engine on 09.12.2026 at the operator's answer to Q4.

- **Now.** The modules the scene reaches are entered as laws, show or joints in `scripts/scene_kinds.mjs`,
  which `pnpm lint` runs: no law imports the show, and none of them reads `document` or `window`, the
  title's sprite being handed to the scene (CLAUDE.md, "The modules the scene reaches are laws or show").
  What is left of the show among the laws stands inside the joints. In the step (`field_step.ts`,
  `field_feedback.ts`): the shape the field gathers into and its census, with its numbers among the step's
  own (`ShapeStep` in `StepSettings`, `particle_simulation.ts`: the one import of `WAITING` in the
  script). In the composite (`webgl_shaders.ts`): the title's dust, the cosmic web, the primordial plasma,
  the white hole, the film look.
  In `advance`: the title's layout. The sheet's two programs (`photon_program.ts`, `marks_program.ts`), laws,
  import parts that are laws: the program builders (`gl_program.ts`), the uniforms' senders
  (`gl_uniforms.ts`), the stroke's and the sheet's GLSL.
- **Target.** `WAITING` is empty: the shape's numbers travel beside the step's, from a module of the shape,
  and a joint hands them to the step. The title's layout is a function of the title's module that a stage
  of `advance` calls (with G6).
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
- **Target.** Stages as functions of the module: the clocks, the world (`layLight`, `layHole`), the bodies, the camera, the
  step's numbers, the stars and the flows, the sheet and its marks, the composite's numbers. A stage takes
  what the stages before it made, by type, so one cannot be called early. They write into the objects
  made once with the scene and allocate nothing; no closure is made a frame. The plain copies are one
  list of keys and one loop (with C4).
- **Done when.** `advance` is under 150 lines of calls and no stage over 250; `advance`'s time on the main
  thread, a mean over 600 frames of the default scene in a lab page, is no higher than before (both
  numbers in the commit).

### G8. One text for a law

Sources: light 1.2, 1.3; bodies 1.4; registry 4.

- **Now.** Written twice, held in step by a comment:
  - GLSL and TypeScript: `kerr_glsl.ts` and `kerr_trace.ts`; `disc_glsl.ts` and `disc_trace.ts`;
    `traceSweep` and `lens_trace.ts`; `dent`, `sheetSlow`, `sheetSpace` and `space_grid.ts`; `weakAdds`
    and `weakDelta`; `sheetSpot`, `sheetDistance` and `contour`; `spaceTurn` and `dragRate`
    (`sheet_marks.ts`); `circularSpeed`, `magnetise` and `orbitRate`, `lineRate`; `lightIn` and
    `marksView.light`; `ownClock`, `wellPull` and the stars' loop.
  - GLSL twice: the two rings,
    `discHeat`; and Kerr's leapfrog, a piece's closing turn and pull and the next one's opening, in
    `stepSpace` and again in `sheetFall` (09.12.2026). The card's compiler writes each where it stands: 332
    instruction slots more, and the step of the newborn's past compiles a fifth to two fifths longer
    (`docs/frame_cost.md`, "Matter on the sheet by Kerr's equatorial law"). One integrator for the sheet and
    space, the sheet's matter stepped through the space loop's pieces in its plane, takes them back.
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
- **Read first.** `docs/frame_cost.md`, "Constants that stay constants", and the header of
  `scripts/bench.mjs`: a constant turned into a uniform is not free, gated or not.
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

### G12. The merger's tables come with the first merger

Sources: E12 (10.12.2026), which put SEOBNRv5HM's tables (`merger_phases.ts`, 294 KB since E19, 290 KB of
it base64) into the page's first script; how a planet's map is handed to the scene (`setPlanetMap`, CLAUDE.md, "The scene
reads no store, no window and no clock").

- **Now.** `merger_fits.ts` imports `merger_phases.ts`, so every visit carries the tables, 264 KB more than
  before E12 (30 KB), though most never see a merger.
- **Target.** The page hands the scene the tables as a planet's map is handed: a chunk of their own, fetched
  in idle time and before a merger first runs (a second hole on, or a film that holds one), kept for a
  renderer made later, and a film's render waits for it as it waits for the programs. Until it is there,
  the merger rings from the fits with the phases of the last table it had, or of none (the scene's merger
  waits a frame, never a stall). The laws read the tables as now.
- **Done when.** The first script is smaller by the tables' size (the build's output, before and after),
  `pnpm test` holds, and a film with a merger renders the same bytes as before.

### G15. The instruction files say each rule once, in the fewest words that keep an agent right

Sources: the cut of the agents' docs (G11, 10.12.2026), which split them by branch word for word and
compressed nothing; G13, which moved the friction log's habits beside their tools; G14's goal, left to this
package (no paragraph of `docs/scene/` over 600 characters, none of `docs/film_rules/` over 1 000:
`scripts/sentences.mjs --longest`); the `writing-for-agents` skill (mattpocock-skills 1.3.2,
`productivity/writing-for-agents/SKILL.md`); the eval, `C:\Users\kakaponick\Desktop\dev\g15-eval\`, kept
outside the repository so no agent under test reads a rubric (its `README.md` says how to run it).

- **Now.** At `39518eec` the instruction files are 998 KB in 95 files (`node sizes.mjs` of the eval, as
  git keeps them). The eval's 30 tasks, each tagged with the groups it exercises, run once on Sonnet 5.5 in
  a clean checkout and graded by three votes of a grader that sees only the answer and the rubric: a mean
  score of 0.882, 45 796 tokens at the first call, 47 285 loaded by the tools a task (1.42 M in all), $10.23
  of runs and $1.81 of grading, 1 379 s of runs in all.

  | Group | Files | KB | Tasks of its slice | Score | Tools load a task | A run of the slice |
  |---|---|---|---|---|---|---|
  | 1 rules: `CLAUDE.md`, `docs/checks.md` | 2 | 22.6 | C2 F3 L2 L3 R1–R6 S1 S2 V1–V4 X1 | 0.88 | 48 570 | $7.00 |
  | 2 `docs/render.md`, `settings.md`, `ux.md`, `public/index.md` | 4 | 34.6 | S1 S2 U1 V1–V4 | 0.85 | 67 907 | $3.72 |
  | 3 `docs/scene.md`, `docs/scene/` | 21 | 236.3 | L1–L3 R1 | 0.83 | 53 984 | $1.78 |
  | 4 `docs/frame_cost.md` | 1 | 28.0 | C1 C2 V1 V3 X1 | 0.92 | 51 391 | $2.10 |
  | 5 `docs/films.md`, `docs/film_rules/`, `docs/fractal_films.md`, `films/README.md` | 6 | 80.3 | F1 F2 F6 F7 | 0.84 | 51 555 | $1.67 |
  | 6 the `space-scene` skill's `SKILL.md`, `references/` but knobs and friction, `craft/` | 12 | 118.6 | F1 F2 F5 F6 K1 K2 S1 | 0.91 | 59 136 | $3.24 |
  | 7 `references/knobs.md`, `knobs/` | 28 | 215.7 | F4 K1–K3 | 0.85 | 46 329 | $1.60 |
  | 8 `references/friction*`, `film-voice`, `youtube-seo`, `postiz/SKILL.md` | 10 | 95.3 | F3–F5 R5 V3 X1 X2 | 0.89 | 53 357 | $3.12 |
  | 9 `docs/physics_plan.md`, `docs/physics_plan/` | 11 | 166.5 | R3–R5 | 1.00 | 33 791 | $1.00 |

- **Target.** Each group rewritten by the skill's levers, one agent a group in its own worktree, side by
  side (the groups share no file): a pointer names its branches and leads with its word; steps end on a
  completion criterion; what only some branches need is disclosed behind a pointer; a meaning has one home,
  and what a command, a header or a spec already says is left to it; a triad said at three sites becomes one
  leading word; a prohibition is said as the behaviour wanted, unless it is a guardrail; sediment and no-ops
  go. The rules themselves stay: a rewrite changes how a rule is said, never what it asks. Groups 3 and 7
  are large enough for two agents each, cut by file. Group 9 goes last, when few packages are in flight,
  since every package that lands edits it; group 1 before the rest where their pointers name its sections.
- **Group 1 is done** (10.12.2026: `CLAUDE.md` 14.5 → 11.8 KB, `docs/checks.md` 8.2 → 4.8 KB, its slice 0.852
  → 0.876). Its runs left two items short on both sides, each in another group's file:
  - Group 8, X1: every answer follows `references/friction/measuring.md`, which says `step_pair.mjs compile`,
    one text after the other, settles nothing under a dozen agents' load and has the agent write a throwaway
    script that links both texts at once; the item asks for `step_pair.mjs compile` itself. Group 8 brings
    the eval's item to the entry before its base run (README, "Changing the eval"), or the entry's missing
    mode is built and the entry deleted.
- **Group 4 is done** (10.12.2026: `docs/frame_cost.md` 29.3 → 25.5 KB, its slice 0.869 → 0.917). Its header
  says the turn as an action beside the commands; answers still leave it out (V3 every run on both sides, C2
  two runs of three on the base and one of four on the head), since the commands take it themselves.
- **Done when.** For each group: its slice run on the commit it is rebased on and on its head, the same
  day (`node run.mjs --commit <sha> --label <group>-base --tags <its tags>`, then `--commit <branch>`, then
  `node report.mjs <group>-head <group>-base`), every task at least as right as its base and the tokens the
  tools load and the cost down; a task that reads worse is run twice more on both sides and is worse when
  the three agree, and then the rule its answer lost comes back. The report's table and the group's KB
  before and after go into the commit message; `pnpm build` and `pnpm lint` clean, and the audit for groups
  6 and 7 (a guide's text). Group 3 leaves no paragraph of `docs/scene/` over 600 characters and group 5
  none of `docs/film_rules/` over 1 000. The package leaves the plan with the last group.
