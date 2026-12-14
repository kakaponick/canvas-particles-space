# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.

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
