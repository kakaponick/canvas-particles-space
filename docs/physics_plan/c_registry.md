# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.

### C4. One declaration for a setting

Sources: registry 5, 7; bodies 3.4, 3.5.

- **Now.** A new slider is written in about twelve places (registry 7). Of the 95 numbers the store hands
  the step, 39 change their name on the way (`gravityInertia` to `inertia`, `threeDImage` to `rayImage`);
  `orbitEscape` means one thing in the store and another in the step. Defaults are written again, dead, in
  `frame` (`scene.ts`), `createStepSettings` and `createOrbitTuning`. `audit.mjs` is no part of `pnpm lint`.
- **Target.** The default is a field of the spec; the store's defaults, `SIMULATION_SETTING_KEYS` and the
  sliders' part of `ParticleState` are made from the specs. A number the step takes unchanged keeps the
  store's key, and one list copies them all in `advance`, in a loop that allocates nothing; a number worked
  out from several keeps a name of its own. The audit runs in `pnpm lint`.
- **Done when.** A slider is added and taken away in three places (its spec, its description, its row),
  shown once in the commit; the dead defaults are gone; `pnpm lint` fails where the audit does.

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
