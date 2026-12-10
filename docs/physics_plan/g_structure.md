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

### G11. What an agent reads is read in one call

Sources: registry 10 and 11, read again on 10.12.2026; the `writing-for-agents` skill (mattpocock-skills):
context pointers, the two loads, progressive disclosure, sprawl, sediment, single source of truth, cache.

- **Now.** The agents' text is sprawl, and it grows by sediment. Sizes on 10.12.2026 (on 07.12, when the
  audit read them):

  | File | How an agent reaches it | Size | Lines over 1 000 characters |
  |---|---|---|---|
  | `CLAUDE.md` | always in context, every turn of every agent | 47 KB (28) | 10, up to 1 804 |
  | `references/friction.md` | CLAUDE.md: read before any film or change to the scene; every brief names it | 157 KB (72) | |
  | `docs/scene.md` | CLAUDE.md: read the subsystem's section before a change | 224 KB (58) | 11 |
  | `references/knobs.md` | SKILL.md: find the law there | 218 KB (188) | |
  | `docs/frame_cost.md` | CLAUDE.md: a change to the frame's path adds its row | 162 KB (12) | 18 |
  | `references/films.md`, `docs/films.md` | before a film longer than a shot; before film code | 85 KB, 69 KB | `docs/films.md`: 123 lines, 560 characters a line |

  An agent that takes one package of this plan loads some 55 000 tokens of rules before its first edit,
  and the Read tool shows none of the four largest files whole.
- **Why the audits let it through.** The audit of 07.12 found it (registry 10: "files do not fit in the
  context in parts", `docs/scene.md` 12 lines over 1 000 characters; registry 11: `knobs.md` 190 KB of
  prose), but filed it under the code's structure, and the packages that took registry 10 (C4, G6, G8)
  cut code, never a document. Nothing holds a document's size, as `scripts/step_parts.mjs` holds a step
  part's 400 lines. And the rules make the files grow: "Taking a package", step 5, writes each settled
  law into `docs/scene.md`; "Where a frame's time goes" adds a row to `docs/frame_cost.md` for each
  change; the friction log's entries leave only when the missing piece is built. Each is an append with
  no prune. Some 50 packages landed in three days, and `docs/frame_cost.md` grew 13 times.
- **What each file is, and where its parts belong.**
  - `CLAUDE.md` mixes rules with the mechanics behind them (what each check prints and how to read it,
    the invariants' reasons and history): a cache of the scripts' headers and of `docs/`. It keeps the
    rules and one pointer each; the mechanics go behind pointers, each pointer worded by the branch that
    reaches it ("before a change to the step", "before a bench").
  - `docs/scene.md` is a book of laws by subsystem. It becomes a folder, `docs/scene/<subsystem>.md`, one
    file to each subsystem CLAUDE.md names under "The subsystems", so the pointer there names the file.
  - `docs/frame_cost.md` is a journal by date. What an agent needs is the cost of each pass now and what
    makes it cost: a ledger by pass, where a change replaces its row. The history is git's, and every
    commit message already carries its numbers (CLAUDE.md, "A commit message").
  - The friction log is a list of what is still missing. An entry whose missing piece exists leaves; an
    entry that is a habit goes beside the knob or the tool it is about, as its head already asks. What is
    left is split by its sections, and the rule to read it names the section of the task, not the log.
  - `knobs.md` maps an effect to its knobs, and caches `describe()` (ranges, units, defaults, gates). It
    keeps what `describe()` cannot give (which knobs make an effect, how they work together, the traps),
    split by the categories of `SETTINGS_CATEGORIES`, so a task about one effect reads one file.
  - The two `films.md` are split by the sections CLAUDE.md and SKILL.md already point at.
- **A search index in the files' stead was measured, and left out (10.12.2026).** Gortex 0.64.11, wired as
  `gortex init` wires it (its MCP server, its rules, its hooks), on four questions an agent here meets (the
  Sheet's laws, the composite's cost on the RTX, the knobs of a ring of matter and their traps, the friction
  of a film with a merger), one `claude -p` run (Sonnet 5.5) each with and without it, both answering right
  every time:
  - It cannot reach three of the files: it indexes nothing under `.claude/` (`friction.md`, `knobs.md`,
    `references/films.md`, `SKILL.md`), and a `!.claude/` in its repo or workspace ignore list is not obeyed.
  - Its rules and its session note add 4 840 tokens to every turn of every agent (57 000 → 61 840 at the
    first call). The four runs loaded 221 000 tokens with it and 234 000 without; the gap is one run's own
    spread, since the agents called it three times in all, each a whole-file read, two refused as too long.
  - In a worktree, where every agent here works, its hook reports the checkout as still being discovered
    and holds nothing to it; the agents went back to Grep and Read.
  - It indexes `docs/` by heading, and a section can be fetched by itself, but a subsystem comes as its
    leaf sections: the Sheet's laws (lines 726–961 of `docs/scene.md`) are 21 calls and 49 KB of JSON,
    where Read gives the same 31.6 KB of lines in one. Its search of the prose ranks by words, not by date,
    so the newest composite row of the journal is not among its first eight hits: "what it costs now"
    needs the ledger, not a search.
  - Its check of agent files (`audit_agent_config`) names 65 dead paths in `CLAUDE.md`; none is dead.

  The cut stands as written. What the four questions loaded without the index, after the 57 000 every
  agent starts with (83 000, 16 000, 57 000 and 78 000 tokens), is a before for "Done when" below.
- **Law.** The `writing-for-agents` skill. Each meaning has one home; a document restating the
  environment (a script's header, `describe()`, the specs) is a cache, kept only where the lookup is dear;
  a rule names its target positively; every always-loaded line earns its tokens on every turn.
- **Target.** A check in `pnpm lint`, `scripts/doc_sizes.mjs`, beside `step_parts.mjs`: `CLAUDE.md` at
  most 16 KB; every other Markdown file an agent is pointed at (`docs/`, `.claude/skills/*/`,
  `films/README.md`, `public/index.md`) at most 40 KB; no line over 1 000 characters. The three appends
  above rewritten as replacements: a settled law edits its subsystem's file, a measured pass replaces its
  row, a friction entry leaves with its fix.
- **Do.** One file at a time, each its own commit, when no other worktree has that file changed (`git
  worktree list`, then `git diff master...<branch> --stat`): every package of this plan writes into
  `docs/scene.md` and `docs/frame_cost.md`. `CLAUDE.md` last, once the files it points at stand. A cut
  carries every live line to one place: the commit says where each section went; a line that is stale
  (a law since replaced, a number since measured again) is deleted, with its replacement named.
- **Done when.** `scripts/doc_sizes.mjs` passes in `pnpm lint`; every pointer in `CLAUDE.md` and
  `SKILL.md` names a file that exists; a fresh agent given a package of this plan reads its rules, its
  subsystem's laws and its friction section in calls that each show a whole file, and the tokens it loads
  before its first edit are measured against the 55 000 of today.

### G12. The merger's tables come with the first merger

Sources: E12 (10.12.2026), which put SEOBNRv5HM's tables (`merger_phases.ts`, 296 KB, 286 KB of it base64)
into the page's first script; how a planet's map is handed to the scene (`setPlanetMap`, CLAUDE.md, "The scene
reads no store, no window and no clock").

- **Now.** `merger_fits.ts` imports `merger_phases.ts`, so every visit carries the tables, 266 KB more than
  before E12 (30 KB), though most never see a merger.
- **Target.** The page hands the scene the tables as a planet's map is handed: a chunk of their own, fetched
  in idle time and before a merger first runs (a second hole on, or a film that holds one), kept for a
  renderer made later, and a film's render waits for it as it waits for the programs. Until it is there,
  the merger rings from the fits with the phases of the last table it had, or of none (the scene's merger
  waits a frame, never a stall). The laws read the tables as now.
- **Done when.** The first script is smaller by the tables' size (the build's output, before and after),
  `pnpm test` holds, and a film with a merger renders the same bytes as before.

### G13. A habit stands beside its tool, not in the friction log

Sources: G11 (10.12.2026), which cut the log into `references/friction/` by task and took out the entries
whose missing piece was built or whose rule was retired; the log's head, which asks a habit that works to
go beside the knob or the tool it is about.

- **Now.** 119 entries stand in six files (13.9 to 29.2 KB). Most of their "Now" lines are habits that work
  (time a compile pair again with a third text, read a span with `scene.settle`, name a package after `git
  fetch`), kept in a log an agent reads before a whole kind of task, where the tool's own header, the one
  thing an agent reads before running it, says none of them.
- **Target.** Each entry's "Now" goes to its one home: a habit of a script into its header (`bench.mjs`,
  `step_pair.mjs`, `lab.mjs`, `measure.mjs`, `space.mjs`, `worktree.mjs`), a habit of a knob into its section
  of the knobs map, a habit of the craft into `references/craft/`; its "Still missing" stays in the log as
  the entry, or becomes a package of this plan when it is a law's. An entry whose habit has moved and that
  misses nothing leaves.
- **Done when.** Every entry left in `references/friction/` names something still missing; each habit that
  left is found in the header or the file named in the commit, one line each; `pnpm lint` and the audit hold.

### G14. A paragraph of the rules holds one rule

Sources: G11 (10.12.2026), which wrapped the lines over 1 000 characters of `docs/scene/` and
`docs/film_rules/` without changing a word; `docs/scene.md`'s head (paragraphs of 600 characters at most).

- **Now.** `node scripts/sentences.mjs --longest` finds paragraphs of up to 7 228 characters: "The film mode is
  a video player first" (`docs/film_rules/player.md`), "Every film seeks" (3 083), "A journey through the
  powers of ten" (`plan.md`, 3 009), and in `docs/scene/` 14 paragraphs over 1 000 (six of them in
  `waves.md`, three in `birth.md`). Each holds several rules, so a rule is found only by reading the rest.
- **Target.** Each such paragraph is cut into rules of its own, a bold lead each, in the shape its file's head
  gives (for `docs/scene/`: the law, `Reads:`, `Changes with it:`, `Checked:`, `Gated:`), no sentence lost
  (`sentences.mjs <before> <after>`), and `scripts/doc_sizes.mjs` holds the 600 characters of a paragraph in
  `docs/scene/` once none is over.
- **Done when.** `sentences.mjs --longest` prints no paragraph over 600 characters in `docs/scene/` and none
  over 1 000 in `docs/film_rules/`; `sentences.mjs` of each file before and after prints only headings and
  leads written on purpose.
