# B. Errors: one law, said two ways

Each of these is the code disagreeing with itself, not a choice of look. They are small and stand apart
from one another; none waits for a decision. A fix names its law in `docs/scene.md` where the section
says otherwise.

### B1. The second hole's ring on the picture, under the default lens

Sources: light 2.6. What is left of "The second hole's lens is as strong as its mass": the number is
settled (`einsteinRing`; `docs/scene.md`, "Its lens is as strong as its mass"), the picture under the
default lens is not.

- **Now.** `advance` hands the composite a second ring 0.50 of the first at Size 0.25 and equal depth,
  which `pnpm test` holds: each ring squared goes as its hole's projected shadow, the main one's traced from
  the scene's camera (D2). Before D2, on two tracer stills of 08.12.2026, the ring on the picture measured
  0.502 of the first with the lens's camera 109 r_s away, and 0.528 with it 5.2 r_s away. The scene's camera
  now stands 28.9 r_s from the default hole and 2 r_s from one as large as the frame; by the ray followed
  directly a hole a quarter as heavy has a ring 0.43 of the first from 5.2 r_s (`pnpm test` prints it for
  28.9 and 2, waiting for B1).
- **Do.** Say which ring the second hole's lens takes near a hole, the point mass's or the ray's, enter the
  law that now waits, and read the still again.
- **Done when.** At Size 0.25 and equal depth, under the default lens, the second ring on a tracer still
  measures 0.50 of the first, or what the law then says, within 3%. Not checked since those two stills:
  needs a browser, as do the stills at Size 0.5 and 1 and what `companionBend` does at Lens Core and Lens
  Style.

### B4. One medium for all the light on the sheet

Sources: light 2.15, light 3.5.

- **Now.** `docs/scene.md` promises "One medium for light". `tracePhotons(table, count, x, y)`
  (`photons.ts`) reads `frontIndex` bare; Light Front solves in `zoneIndex(rho, strength, zone, even)`
  (`light_front.ts`); Light Path has `lightPathStrength` of its own. At Light Front's Strength above 1 the
  photons and the front part ways. A star's surface takes the front's light and the path's
  (`mediumRadius` of `grid.star`) and not the photons', which pass through it to the photon sphere of a
  hole that is not there. A field that ends at a zone the front draws on the sheet's own plane, flat
  beyond the zone (`solveSheet`), while the photons and the path keep the hole's own medium and its
  measure (`sheetRadius`).
- **Do.** One `Medium` (strength, zone, even, the floor that takes light) made in `advance` and handed to
  the three, its radii the medium's (`mediumRadius` of what is set on the sheet); `followFlash` traces
  again when it changes. One knob for the strength, or the reason for two said in their
  descriptions. Where the sheet shows a place of a medium that ends at a zone is settled with it: rho n(rho)
  of the hole's own index is not flat beyond the zone, and of the zone's own index it folds at the zone's
  edge (at Strength 1, for a zone under about 4 radii).
- **Done when.** A law of A2: a photon reaches a place of the sheet at Light Front's time there, within 2%,
  at Strength 1 and at 3.

### B6. Small disagreements

Sources: step 2.12, bodies 1.4, light 1.2, light 1.8.

- The flow's Gravity Pace (`scene.ts`, by `stepFlow`'s call) writes `pullAt` again without Pull Falloff
  and Relativity: read the pace from the function the stars' and the field's pull come from.
- `discHeat` is written in `disc_glsl.ts` and again in `field_step.ts`: one exported GLSL text, as
  `BEHIND_GLSL` is.
- The comment over `cosmicWeb`'s call says nothing bends it; it is read along the bent ray. Make one true.
- **Done when.** Each line above is gone from the code.
