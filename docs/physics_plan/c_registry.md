# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.

### C4. One declaration for a setting: the frame's numbers

Sources: registry 5, 7; bodies 3.4.

The store's side is done (a setting's default is its spec's; the store and `SIMULATION_SETTING_KEYS` are made
from the specs), and the step's and the stars' (a slider they take unchanged is a key of `STEP_COPIES` or
`ORBIT_COPIES`, a number of `StepSettings` or `OrbitTuning` and of the shader under the store's key, copied in
`advance` by one loop; `docs/settings.md`, "A new setting"). What is left is the frame's.

- **Now.** `advance` copies 161 settings plainly into the frame it hands the renderer (`frame`, its
  `composite` and `title`: `frame.tintGradient = state.flightTintGradient`, `title.tidal = state.titleTidal`,
  `composite.discKelvin = state.discKelvin`), many under another name, and the `frame` literal of `scene.ts`
  writes their defaults again, dead (`tintGradient: 1.7`, `tidal: 2`, `discKelvin: 20000`, `beam: 4`).
- **Target.** A number of the frame copied from a setting unchanged keeps the store's key in `FrameInput` and
  joins a copy list of its part, copied in `advance` by one loop that allocates nothing, as `STEP_COPIES` is; the
  literal keeps only what is worked out, at rest.
- **Done when.** No setting's default is written in `frame`, and a slider the composite reads unchanged is
  written in its spec, its description, its row, the knobs map, the copy list and its reading in the shader.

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
