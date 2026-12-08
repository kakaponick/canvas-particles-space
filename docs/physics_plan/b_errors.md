# B. Errors: one law, said two ways

Each of these is the code disagreeing with itself, not a choice of look. They are small and stand apart
from one another; none waits for a decision. A fix names its law in `docs/scene.md` where the section
says otherwise.

### B1. The second hole's ring on the picture, under the default lens

Sources: light 2.6. What is left of "The second hole's lens is as strong as its mass": the number is
settled (`einsteinRing`; `docs/scene.md`, "Its lens is as strong as its mass"), the picture under the
default lens is not.

- **Now.** `advance` hands the composite a second ring 0.50 of the first at Size 0.25 and equal depth,
  which `pnpm test` holds. On two tracer stills of 08.12.2026 the ring on the picture measured 0.502 of the
  first with the lens's camera 109 r_s away (Einstein Radius 6), and 0.528 at the default Einstein Radius
  1.7: from 5.2 r_s the Ray Traced lens draws the whole sky 1.12 times as far from the main hole, and the
  second hole's ring 1.06 times as wide. By the ray followed directly a hole a quarter as heavy has a ring
  0.43 of the first from there (`pnpm test` prints it, waiting for D2).
- **Do.** After D2, with the lens's camera the scene's: say which ring the second hole's lens takes near a
  hole, the point mass's or the ray's, enter the law that now waits, and read the still again.
- **Done when.** At Size 0.25 and equal depth, under the default lens, the second ring on a tracer still
  measures 0.50 of the first, or what the law then says, within 3%. Not checked since those two stills:
  needs a browser, as do the stills at Size 0.5 and 1 and what `companionBend` does at Lens Core and Lens
  Style.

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

### B5. Light and matter at one radius on the sheet: what a browser has to show

Sources: light 2.13, light 2.14. The measure is in, and its law stands in `docs/scene.md`, "Light stands on
the sheet where matter does" (F8 says what surface lies over it). On a still a photon held at the photon
sphere stood at 0.35 of the throat's radius before it and stands on the rim with it, where matter at 1.5
r_s ends; `pnpm test` holds the measure, the photons, the path and the front's field. This is what was left
when the operator took the browser from the agents' checks (08.12.2026).

- **The lit band was never drawn.** `flashAt` (`grid_shaders.ts`) finds a place of the sheet in the medium
  and reads the field there. Its text compiled, with the sheet of the still, and the field it reads is
  held by `pnpm test`; no still shows Light Front's band through it. Not checked: needs a browser.
- **A long trail shows its corners.** A photon's trail is 16 straight pieces (`PHOTON_PIECES`), and the rim
  is 2.8 times wider than the circle the photon sphere was drawn at: a trail of 6.5 radii cuts 3.8 px
  inside a rim of 172.8 px at the pieces' middles, under a stroke 2 px wide. 32 pieces hold a whole turn
  within half a percent of the rim's radius, by arithmetic; the shader's line with 32 was never compiled.
- **The cost was not timed.** The measure adds a few multiplications to a vertex of the sheet while Light
  Front is on, and to a vertex of the photons. Not checked: needs a browser.
- **Done when.** On a still of the sheet from above the band's leading edge lies on the photons' front all
  round the hole and stops at the rim, and with Front Field above 0 lies on Front Ghost's ring beyond the
  zone. On the still the photon's circle and the well's bottom are one circle, to a line's width, along a
  trail a whole turn long. `bench.mjs passes` gives the sheet's and the photons' passes before and after,
  with its row in `docs/frame_cost.md`.

### B6. Small disagreements

Sources: step 2.12, step 2.13, bodies 1.4, light 1.2, light 1.8.

- `stepSheet` holds the speed under `MOST_BETA * light` while the other loops let the speed a body's own
  clock counts grow without limit. Find what the hold hides (a piece too long near the hole), fix that,
  and drop the hold.
- The flow's Gravity Pace (`scene.ts`, by `stepFlow`'s call) writes `pullAt` again without Pull Falloff
  and Relativity: read the pace from the function the stars' and the field's pull come from.
- `discHeat` is written in `disc_glsl.ts` and again in `field_step.ts`: one exported GLSL text, as
  `BEHIND_GLSL` is.
- The comment over `cosmicWeb`'s call says nothing bends it; it is read along the bent ray. Make one true.
- **Done when.** Each line above is gone from the code, and a mirror of `pnpm test` or a still
  shows the sheet's matter passing 2 r_s without a jump once the hold is dropped.

### B8. Light Front's field holds the delay far from the flash

Sources: light 2.15, which did not measure the march; `pnpm test` did, and prints the law that waits here.

- **Now.** The fast march of `light_front.ts` converges at the first order, and what it gets wrong is the
  cone round the flash, by a share of a node's spacing there, with or without the hole. For a flash 10
  radii from the hole its first light is within 0.04 radii of the ray traced through the medium, and the
  delay of a ray that passes within 3 radii of the hole is held to 0.7%. For a flash 30 radii away it is
  up to 0.11 radii early: of the Shapiro delay along a ray 20 radii from the hole (0.46 to 1.08 radii) the
  field shows 76% to 91%, where the traced ray keeps the closed form to 0.7%. The photons of the same flash
  are traced rays, so their front and the band part by that much. Twice the nodes each way halve it
  (0.11, 0.06, 0.03 radii) at two to four times the solve's time (13, 24 and 92 ms a solve, measured
  beside eleven other agents' work).
- **Do.** Solve for the delay itself: T is the straight way in the flash's own index plus tau, and the
  upwind differences are tau's alone (the factored eikonal), so the cone is exact and the march's error is
  the hole's part only. The nodes, the texture and `arrival` stay as they are.
- **Done when.** The law of `scripts/laws/light_front.mjs` that waits for B8 holds, the field's delay within
  2% of r_s ln((rF + rP + D) / (rF + rP - D)) along a ray 20 radii from the hole, and is entered as a law;
  `light_front_check.mjs` prints a solve no longer than today's.

### B9. The lens's sweep takes no arcsine from the card

Sources: none of the audit's. The mirror `traceSweepFar` of `pnpm test` found it, and prints it at every run.

- **Now.** `traceSweep` (`composite_lens.ts`) builds a ray's three roots on the angle `2.0 *
  asin(CRITICAL_IMPACT / b)`, and `discRadii` (`disc_glsl.ts`) on the same. Under Direct3D `asin` is a
  short polynomial the shader compiler writes out, good to 0.00007 wherever it is asked: `asin(0)` comes
  back 0.0000675. For a ray that passes far from the hole the angle is small and that is a share of it: ten
  shadow radii from the hole the sweep comes out 0.0009 rad off, whatever the camera's distance. The lens
  turns the ray's source by as much, which on the frame is that angle over the shadow's own, and a far
  camera's shadow is a small angle. So the sky ten shadow radii from the hole is moved by 0.0001 shadow
  radii at the default Einstein Radius 1.7 (the camera 5 r_s away), by 0.02 at 5.8 (100 r_s), 0.1 at 10,
  0.4 at 20 and a whole shadow radius at 30; three radii out by a tenth as much, thirty out by nothing,
  so the sky is not moved as one but warped in rings. Across the whole sky the sweep is off by 0.00001 / u
  rad: 0.009 at `FAR_CAMERA`, 0.5 at `FARTHEST_CAMERA`. The Kerr ray takes no inverse trigonometric
  function of the card and stays within 0.0000013 of its reference; `discRadii`'s crossings are within
  0.00004 / r_s of theirs, a hundredth of a radius at the disc's edge.
- **How it is known.** In Node, by the reader of `scripts/mirrors/glsl_run.mjs`: the shader's own text in
  32-bit floats with Direct3D's two polynomials (Abramowitz and Stegun 4.4.45 and 4.4.47). That is a model
  of the card. The card itself gives the model's sweep: `node scripts/lab.mjs mirrors traceSweepFar`
  printed 1.064377 where the model gives 1.063924 and the law 0.5415955 (08.12.2026).
- **Do.** Take the angle with no arcsine of the card, as the Kerr ray does (`kerrAtan`: asin x is 2 atan(x
  / (1 + sqrt(1 - x^2)))), or write the three roots from b_c / b with no angle between them; the same in
  `discRadii`. The sweep runs for every pixel, so the composite pass is timed before and after (`bench.mjs
  passes`), and `lab.mjs shaders` and `lab.mjs mirrors` run on the changed text.
- **Done when.** The mirror `traceSweepFar` holds within its 0.0001 rad as a card works it out and loses
  its `waits`; its cameras join `traceSweep`'s, whose tolerance comes down to the same, and `discRadii`'s
  comes down to what it then measures; `docs/scene.md`, "The lens", says the new numbers.
