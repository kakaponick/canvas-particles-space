# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.

### C4. One declaration for a setting: the step's numbers

Sources: registry 5, 7; bodies 3.4, 3.5.

The store's side is done: a setting's default is its spec's, and the store and `SIMULATION_SETTING_KEYS` are
made from the specs (`docs/settings.md`, "A new setting"). What is left is the scene's.

- **Now.** `advance` copies 44 settings plainly into the step's numbers (`settings.<name> = state.<key>`), 31
  of them under another name (`gravityInertia` to `inertia`, `fieldOrbit` to `orbitShare`, `particleSize` to
  `lineWidth`), and 19 into `OrbitTuning`, each under another (`orbitEscape` to `escape`, `ringStarFlare` to
  `flare`); `threeDImage` reaches the step as `rayImage`. A slider the step reads is still written in its
  spec, its description and its row, and again in `StepSettings`, `STEP_KEYS`, `createStepSettings` and a
  line of `advance`. Defaults are written again, dead, in `frame` (`scene.ts`), `createStepSettings` and
  `createOrbitTuning` (the laws build on the last two: `scripts/laws/stars.mjs`, `measure.mjs`,
  `step_hash.mjs`).
- **Size.** A slider the step reads is written in 9 places (its spec, description, row and knobs map, then
  `StepSettings`, `STEP_KEYS`, `createStepSettings`, `advance` and the shader); the target leaves 6. It takes
  away 50 second names and the dead defaults, `createStepSettings`'s 167 lines among them.
- **Target.** A number the step takes unchanged keeps the store's key in `StepSettings`, `STEP_KEYS` and the
  shader (`s_<key>`), and one list copies them all in `advance`, in a loop that allocates nothing; a number
  worked out from several keeps a name of its own. The same for `OrbitTuning`. A rename moves the step's text:
  `step_pair.mjs same` holds its bytes in every scene its loops run in.
- **Done when.** A slider the step reads is added and taken away in its spec, its description, its row, the
  knobs map, the copy list and its reading in the shader, shown once in the commit; the dead defaults are gone, the laws'
  stand-ins read the specs' defaults.

### C6. The docs name the check behind each law written twice

Sources: registry 10.

- **Now.** Four sentences of `docs/scene/` send a change of one text into another and say no check holds the
  two yet (G8): the step's turn of space into `dragRate` (`sheet_marks.md`); the sheet's pose into its twin
  in `space_grid.ts` (`sheet_matter.md`; its wells are held by the mirrors `dent`, `sheetSlow`,
  `sheetSpace`); the lens's camera and pixel-to-ray rule into `discLight` (`flows.md`); `softKnee` into the
  finish pass (`finish.md`).
- **Do.** Whoever brings a mirror that holds one (a row of `scripts/mirrors/rows.mjs`), or makes its two
  texts one, names the mirror in the sentence or takes the sentence out.
- **Done when.** `grep -rli "no check hold" docs/scene` prints nothing.
