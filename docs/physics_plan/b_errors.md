# B. Errors: one law, said two ways

The code disagreeing with itself, not a choice of look; none waits for a decision.

### B4. One medium for all the light on the sheet

Sources: light 2.15, 3.5.

- **Now.** `docs/scene/sheet_marks.md` promises "One medium for light". `tracePhotons(table, count, x, y)`
  (`photons.ts`) reads `frontIndex` bare; Light Front solves in `zoneIndex(rho, strength, zone, even)`
  (`light_front.ts`); Light Path has `lightPathStrength` of its own. Above Light Front's Strength 1 the
  photons and the front part ways. A star's surface takes the front's light and the path's (`mediumRadius`
  of `grid.star`) and not the photons', which pass through it to the photon sphere of a hole that is not
  there. A field that ends at a zone the front draws on the sheet's own plane, flat beyond the zone
  (`solveSheet`), while the photons and the path keep the hole's own medium and its measure (`sheetRadius`).
- **Do.** One `Medium` (strength, zone, even, the floor that takes light) made in `advance` and handed to the
  three, its radii the medium's (`mediumRadius` of what is set on the sheet); `followFlash` traces again when
  it changes. One knob for the strength, or the reason for two in their descriptions. Settle with it where the
  sheet shows a place of a medium that ends at a zone: rho n(rho) of the hole's own index is not flat beyond
  the zone, and of the zone's own index it folds at the zone's edge (at Strength 1, for a zone under about 4
  radii).
- **Done when.** A law: a photon reaches a place of the sheet at Light Front's time there, within 2%, at
  Strength 1 and at 3.

### B6. Small disagreements

Sources: step 2.12, bodies 1.4, light 1.2, 1.8.

- The flow's Gravity Pace (`scene.ts`, by `stepFlow`'s call) writes `pullAt` again without Pull Falloff and
  Relativity: read the pace from the function the stars' and the field's pull come from.
- `discHeat` is written in `disc_glsl.ts` and again in the step: one exported GLSL text, as `BEHIND_GLSL` is.
- The comment over `cosmicWeb`'s call says nothing bends it; it is read along the bent ray. Make one true.
- **Done when.** Each line above is gone from the code.
