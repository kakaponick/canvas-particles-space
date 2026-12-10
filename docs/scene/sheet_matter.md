# Particles on the sheet

Moved there by the laws of the rest. With Particles on Sheet (`gridRide`) above 0 that share of the field, chosen by each particle's own number (`ownSheet`), lives in the main hole's equator: `stepSheet` in `src/lib/step_sheet.ts`, a loop beside `stepSpace` and `stepShape`, picked in `main` (`field_step.ts`) behind `u_ride_share`, the first number of `u_ride`.

- Its record keeps its place and speed in the equator, in the hole's radii, the speed share `SHEET_PLACE` marking it; a particle that changes sides is made anew where it now belongs, as Orbit Birth does.
- It is born evenly in radius between its last stable orbit (`s_sheetLastOrbit`, or just outside the well's bottom) and Disc Reach (`gridRideReach`, `sheetBorn`), at the circle's speed through its place (`orbitBirth`, solved as in space), and made anew past 1.6 times that. The pull on the sheet has no edge: Gravity Reach does not touch it. How it is born at its age: "Matter in orbit is born at its age".
- It is taken at the well's bottom, the photon sphere, not at Event Horizon's sphere: `sheetSpot` has no place for what lies inside the photon sphere, so the sheet cannot show matter nearer than that.
- Round a spin the bottom stays at 1.5 r_s, a simplification under the standing word (09.12.2026, kept 10.12.2026; its comment over `sheetWell`): Kerr keeps matter going with the spin nearer (bound orbits from a spin of 0.464 along the normal, circles from 0.782), 3.0% of the field at Spin 0.9 and 7.7% at 0.998 over 13 s, all on the sheet at Spin Tilt 0. F12 (`docs/physics_plan/f_light.md`), the sheet as Kerr's equator with its own measure, lifts the floor.
- Round a spin it moves by Kerr's law in the equator of the spin's part along the sheet's normal (`sheetSpin`): Kerr's pull, the turn of space and its clock, its last stable orbit that spin's in its equator (`lastOrbit`, handed as `s_sheetLastOrbit`): 1.16 r_s going with a spin of 0.9 and 0.62 with 0.998, 4.36 and 4.50 against them.
- The spin's part in the sheet's plane is left out, a simplification under the standing word (09.12.2026, its three facts over `sheetFall`): whole where the sheet is the spin's equator (Spin Tilt 0, or Swirl Follows Spin turning the swirl onto the spin); at Spin 0.9 and Spin Tilt 80 it leaves out 0.106 of the spin at Swirl Follows Spin 1 and 0.985 at 0.

## One law with matter in orbit

The pull is Newton's with relativity's term, as in the other loops (`sheetPull`, `wellPull`), a second hole's added from its well's place on the sheet. A frame of its fall (`sheetFall`) is stepped as the space loop steps matter in orbit: a leapfrog ("A step is a half kick, the move and a half kick") in pieces whose own time (Far Clock) carries it no farther than `SHEET_PIECE` of its distance from the nearer hole, `SHEET_STEPS` at most per 60 Hz frame. Viscosity takes angular momentum as in the other loops.

- Its speed is the one its own clock counts, with no bound: matter leaving the last stable orbit meets the photon sphere at 1.2 c, the geodesic's sqrt(E^2 - 1 + r_s / r + L^2 r_s / r^3) c with E^2 = 8/9 and L = sqrt(3) r_s c; the far camera, whose clock Far Clock slows the step by, never sees it outrun light.
- Base Speed, Inertia and Orbital Force do not move it; a change of the flight pushes it by the push's part in its plane (`flightPush`; "A change of the flight pushes everything at once").

Checked:

- `pnpm test` (`scripts/laws/sheet_matter.mjs`), on `sheetFall` cut from the step's text and run as a card rounds it and in doubles, at Far Clock 1 and 0 and frameScale 1 and 6: a fall from the last stable orbit keeps nature's speed for its energy and angular momentum to the end, 1.2 c at the bottom; of 30 orbits let go 3 to 13 r_s out, the bottom takes the 17 nature sends below the photon sphere and no other, and the 13 that turn keep their energy.
- `node scripts/lab.mjs step --sheet --records '[[1.1547005,0,0,-2,0,0.138669,0,1]]' --frames 120 --every 1`, with `--far-clock 1 --frames 240` and with `--set '{"frameScale":6}' --frames 30`, on the card: let go at the last stable orbit at 0.99 of its circular speed, it keeps nature's speed to 0.009%. The bottom takes it 0.9 frames after nature's, the leapfrog's phase error, a quarter as large at each halving of `SHEET_PIECE`.

## Drawn in the sheet's own measure

The sheet stands where light passing the hole is seen and lies as deep as time is slowed at that light's nearest approach (`dent`), so a body at r is drawn where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot`), as deep as its own clock is slowed; Well Width scales that measure as it scales the well.

- The well's bottom, the photon sphere of the hole the well is drawn for or a star's surface (`sheetWell`), takes it wherever a move reaches it, and the second hole's throat the same (`horizonMet`, as a horizon in space); it is put where the move met the circle. `node scripts/lab.mjs step --aim 3 --sheet`, at Far Clock 0 and 1 and frameScale 1 and 6: of 1 000 particles shot across the bottom at three of its widths a frame, 0.9 c, it takes all 1 000.

Changes with it: light on the sheet is laid by the same measure (`sheetRadius` in `src/lib/light_front.ts`; "Light stands on the sheet where matter does"): a change to `sheetSpot` goes there too.

## Its stroke lies on the surface whole

`stroke` lays both ends where the surface is over them (`underneath`, `laidOn`), cut at the sheet camera's near plane; its light is its move across the screen, its climb out of the well and its Doppler shift seen from the sheet's camera.

## The flows on the sheet

The flows are laid on the sheet from their places in the scene: one within Ride Depth (`gridRideDepth`) of the equator is dropped onto it along the way it faces, by the ride share, falling to 0 at the slab's edge, blending its two places before they are seen (`laidOn` in the flow vertex shader); their paths know nothing of it.

## One GLSL text for the sheet

The sheet's surface and projection are one GLSL text, `SHEET_GLSL` in `src/lib/sheet_glsl.ts` (`sheetDepth`, `sheetSeen`, `sheetScreen`), which the grid program, the step (`RIDE_GLSL`) and the flows read, with the numbers `sendSheet` hands each.

- Both ends of a stroke are seen through the sheet as it lies now, so a moving camera draws a slow particle short.

Reads: the step reads the sheet through `StepSettings.sheet`, so `advance` lays it out (`placeSheet`) before the particles are stepped, drawn or not.

Changes with it: a change to how the sheet is placed, dented or seen goes there once. Its wells have twins in `space_grid.ts` (`dent`, `sheetSlow`, `sheetSpace`, and `sheetDepthAt` for `sheetDepth`, Well Shape's blend and both wells), each held by the mirror row of its name (`pnpm test`). No check holds its pose's twin yet (G8).
