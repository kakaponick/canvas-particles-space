# C. The registry: what an agent can ask a knob

A spec (`simulation_specs.ts`) says a knob's unit, nature's value (`real`), what it needs to act (`gate`,
`mode`) and its category; `describe` gives them (`docs/settings.md`). A gate is held to the picture by
`scripts/gates.mjs`; `real` only to its slider's grid. The panel shows none of `real`, `gate` or `mode`, and no
package asks it to yet.

### C4. One declaration for a setting: the composite's own sending

Sources: registry 5, 7; bodies 3.4.

The store's side is done, the step's and the stars', and the frame's copies: a setting the frame, its title or
its composite takes unchanged is a key of `FRAME_COPIES`, `TITLE_COPIES` or `COMPOSITE_COPIES`
(`particle_renderer.ts`), a number of `FrameInput`, `TitleSettings` or `CompositeSettings` under the store's
key, copied in `advance` by `copyFrameSettings`, and the `frame` literal of `scene.ts` holds only what is
worked out, at rest (`docs/settings.md`, "A new setting"). What is left is the composite's sending.

- **Now.** A slider the composite reads unchanged still takes the renderer's lines beside its copy: its uniform
  declared in `composite_shader.ts`, named in `COMPOSITE_UNIFORMS` and sent in `composite`. Of the 42 uniforms
  named after a copied key, 24 go up unchanged, 16 clamped or scaled on the way (`echoDecay`, `starCell` and
  `titleTidal` held above a floor, `lensFringe` and `titleDrift` times the pixel ratio, `gridSkyLine` halved,
  `filmGrain` through `compositeGrain`), and `u_dustWarp` and `u_nebulaPatch` are rows that carry more than
  their key.
- **Target.** The composite sends its copies itself, each read as `u_<key>`, a clamp or a scale done where the
  shader reads it.
- **Done when.** A slider the composite reads unchanged is written in its spec, its description, its row, the
  knobs map, the copy list and its reading in the shader, and nowhere else.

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
