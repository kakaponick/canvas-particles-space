# B. Errors: one law, said two ways

Each of these is the code disagreeing with itself, not a choice of look. They are small and stand apart
from one another; none waits for a decision. A fix names its law in `docs/scene.md` where the section
says otherwise.

### B1. The second hole's lens is as strong as its mass

Sources: light 2.6. The code was read; the factor is arithmetic, to be confirmed on a still first.

- **Now.** `advance` sets `composite.companionEinstein = einstein * companionScale * pair.companion /
  pair.growth` (`scene.ts`), so the second hole's Einstein radius goes as its size q. `companionBend`
  (`webgl_shaders.ts`) moves a ray by E^2 / r, so the bend goes as q^2.
- **Law.** A point mass bends light by 2 r_s / b: E^2 goes as the mass, and a hole's mass is its size. At
  one distance from the camera E2 = E1 sqrt(q). The code's bend is q times too weak: 0.5 of nature's at
  Size 0.5.
- **Do.** Confirm on a tracer still of the Lensed Grid: Size 0.25 at the main hole's depth, the second
  ring's radius against the first. Then take both radii from one function of a hole's r_s and its distance
  from the camera; D2 gives that function its final form.
- **Done when.** At Size 0.25 and equal depth the second ring measures 0.50 of the first, within 3%.

### B2. A planet's surface is the main body's alone

Sources: bodies 2.8.

- **Now.** `advance` hands `stepOrbiters` one number for what takes a star, `Math.max(state.horizonScale,
  planetAt * SHADOW_RADII)`, and `stepOrbiters` gives the second hole the same (`secondTaken = taken *
  secondRadius`). With Planet on, the second hole takes stars 3.9 of its own r_s out. The field's own
  `companionCapture` holds no planet.
- **Do.** Hand over the horizon's scale and the main body's surface as two numbers; the second hole takes
  by the first.
- **Done when.** A law of `pnpm test` (A2): with Planet Surface 1.5 and a second hole, a star passing 2 of
  the second hole's r_s from it flies on.

### B3. Event Horizon is one unit in every loop

Sources: bodies 1.3, step 2.7.

- **Now.** In 3D the field is taken at Event Horizon times r_s; flat, at the shadow's edge on the screen
  (2.6 times farther) at any depth; on the sheet at the photon sphere with no Event Horizon in it; the
  stars at r_s; the flows in radii of the shadow, in both modes. The spec's hint says "1 = real".
- **Do.** One function in `units.ts` (A1) gives the surface of no return from Event Horizon and a body's
  surface, in r_s; the field in 3D, the stars and the flows read it. The sheet's bottom is the limit of
  its drawing, `sheetSpot` having no place for what is inside the photon sphere: say so in its section of
  `docs/scene.md` and in the knob's description. The flat step's circle goes with G1.
- **Done when.** `grep` finds one definition of the surface; a flow that ends "inside the horizon" ends at
  the radius a particle of the field is taken at in 3D, to a pixel on a still.

### B4. One medium for all the light on the sheet

Sources: light 2.15, light 3.5.

- **Now.** `docs/scene.md` promises "One medium for light". `tracePhotons(table, count, x, y)`
  (`photons.ts`) reads `frontIndex` bare; Light Front solves in `zoneIndex(rho, strength, zone, even)`
  (`light_front.ts`); Light Path has `lightPathStrength` of its own. At Light Front's Strength above 1 the
  photons and the front part ways.
- **Do.** One `Medium` (strength, zone, even) made in `advance` and handed to the three; `followFlash`
  traces again when it changes. One knob for the strength, or the reason for two said in their
  descriptions.
- **Done when.** A law of A2: a photon reaches a place of the sheet at Light Front's time there, within 2%,
  at Strength 1 and at 3.

### B5. Light and matter stand at one radius on the sheet

Sources: light 2.13 (inferred: confirm first), light 2.14.

- **Now.** The photon program lays a traced place on the plane as it is, in the isotropic radius the
  medium is solved in. The step lays matter at `sheetSpot`, b = r / sqrt(1 - r_s / r), "where light whose
  nearest approach is r is seen". The same sphere is two circles on one diagram.
- **Do.** Confirm on a tracer still: a photon held at the photon sphere and matter at 1.5 r_s. Then lay
  every light of the sheet (the photons, the front, the paths of Sheet Marks) through the measure matter
  is laid by: isotropic rho, to r = rho (1 + r_s / (4 rho))^2, to `sheetSpot`. F9 says what that measure
  is.
- **Done when.** On the still the photon's circle and the well's bottom are one circle, to a line's width.

### B6. Small disagreements

Sources: step 2.12, step 2.13, bodies 1.4, light 1.2, light 1.8.

- `climbed` counts r_s with `2.6`: `SHADOW_RADII`, after A1.
- `stepSheet` holds the speed under `MOST_BETA * light` while the other loops let the speed a body's own
  clock counts grow without limit. Find what the hold hides (a piece too long near the hole), fix that,
  and drop the hold.
- The flow's Gravity Pace (`scene.ts`, by `stepFlow`'s call) writes `pullAt` again without Pull Falloff
  and Relativity: read the pace from the function the stars' and the field's pull come from.
- `discHeat` is written in `disc_glsl.ts` and again in `field_step.ts`: one exported GLSL text, as
  `BEHIND_GLSL` is.
- The comment over `cosmicWeb`'s call says nothing bends it; it is read along the bent ray. Make one true.
- **Done when.** Each line above is gone from the code, and `node scripts/lab.mjs mirrors` (A3) or a still
  shows the sheet's matter passing 2 r_s without a jump once the hold is dropped.

### B7. The guides say what the code does

Sources: registry 2, registry 5, registry 8.

- **Now.** `FILM_GUIDE`'s recipe "Curved space sheet" sets `gridTilt`, which does nothing in 3D, the
  default. `SKILL.md` and `knobs.md` promise a unit and a real value from `describe`, which gives neither.
  Descriptions name labels no setting has ("Gravity Redshift", "Lattice Unit", "Ring Receding").
  `SKILL.md` points at "step 6 above" for what is step 7.
- **Do.** Fix each. Then make the drift a failure of `audit.mjs`: every recipe of `FILM_GUIDE` and
  `SKILL.md` plans without a note, and every label a description names is a label of the registry.
- **Done when.** The audit fails on a recipe that sets a knob its mode ignores, and on a description that
  names "Gravity Redshift".
