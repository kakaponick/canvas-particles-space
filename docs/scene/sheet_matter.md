# Particles on the sheet

Moved there, by the laws of the rest. With Particles on Sheet (`gridRide`) above 0 that share of the field, chosen by each particle's own number (`ownSheet`), lives in the main hole's equator: `stepSheet` in `src/lib/step_sheet.ts`, a loop beside `stepSpace` and `stepShape`, picked in `main` (`field_step.ts`) behind `u_ride_share`, the first number of `u_ride`.

- Its record keeps its place in the equator and its speed there, in the hole's radii, with the speed share `SHEET_PLACE` marking it; a particle that changes sides is made anew where it now belongs, as Orbit Birth does.
- It is born evenly in radius between its last stable orbit (`s_sheetLastOrbit`, or just outside the well's bottom) and Disc Reach (`gridRideReach`, `sheetBorn`), at the speed of the circle through its place (`orbitBirth`, which solves it as it does in space), and made anew once it flies past 1.6 times that: where a shot puts its matter, a look. The pull on the sheet has no edge, and Gravity Reach does not touch it.
- It is taken at the well's bottom, the photon sphere, and not at Event Horizon's sphere: that bottom is the limit of the sheet's drawing, `sheetSpot` having no place for what lies inside the photon sphere, so the sheet cannot show matter nearer the hole than that. Round a hole that spins the bottom stays at 1.5 r_s, a simplification the operator's standing word took on 09.12.2026 (its comment over `sheetWell`): Kerr keeps matter going round with the spin nearer than that, on bound orbits from a spin of 0.464 along the normal and on circles from 0.782, which the bottom takes, 3.0% of the field at Spin 0.9 and 7.7% at 0.998 over 13 s with all of it on the sheet at Spin Tilt 0; kept on 10.12.2026 under the same word. F12 (`docs/physics_plan/f_light.md`), the sheet round a spinning hole as Kerr's equator with its own measure for light and matter, lifts the floor with it.
- Round a hole that spins it moves by Kerr's law in the equator of the spin's part along the sheet's normal (`sheetSpin`): Kerr's pull, the turn of space and its clock, and its last stable orbit is that spin's in its equator, 1.16 r_s going with a spin of 0.9 and 0.62 with 0.998, 4.36 and 4.50 against them (`lastOrbit`, handed to the step as `s_sheetLastOrbit`). The spin's part in the sheet's plane is left out, a simplification the operator's standing word took on 09.12.2026 (its comment over `sheetFall` says what it leaves out, where it stops holding and what nature's law would cost): it holds whole where the sheet is the spin's equator (Spin Tilt 0, or Swirl Follows Spin turning the swirl onto the spin), and at Spin 0.9, Spin Tilt 80 and Swirl Follows Spin 1 leaves out 0.106 of the spin, at Swirl Follows Spin 0 0.985 of it.

## One law with matter in orbit

The pull is Newton's with relativity's term, as in the other loops (`sheetPull`, `wellPull`), a second hole's added from its well's place on the sheet, and a frame of its fall (`sheetFall`) is stepped as the space loop steps matter in orbit: a leapfrog ("A step is a half kick, the move and a half kick"), in pieces whose own time (Far Clock) carries it no farther than `SHEET_PIECE` of its distance from the nearer hole, `SHEET_STEPS` at most for each 60 Hz frame. Viscosity takes angular momentum as in the other loops.

- Its speed is the one its own clock counts, with no bound: matter that leaves the last stable orbit meets the photon sphere at 1.2 c, the geodesic's sqrt(E^2 - 1 + r_s / r + L^2 r_s / r^3) c with E^2 = 8/9 and L = sqrt(3) r_s c, and the far camera, whose clock Far Clock slows the step by, never sees it outrun light.
- Base Speed, Inertia and Orbital Force do not move it, but a change of the flight pushes it by the part of the push that lies in its plane (`flightPush`; "A change of the flight pushes everything at once").

Checked:

- `pnpm test` (`scripts/laws/sheet_matter.mjs`), on `sheetFall` of the step's text as a card rounds it and in doubles, at Far Clock 1 and 0 and frameScale 1 and 6: matter let go at 0.999 of the last stable orbit's circular speed keeps nature's speed for its energy and angular momentum to 9.4e-5 of it at every frame's end of its fall, and a 64th of a frame before the bottom takes it, 1.500 to 1.502 r_s out, moves at 1.1987 to 1.2005 c, nature's to 0.006% (09.12.2026).
- The same laws, of 30 orbits let go 3 to 13 r_s out at shares of a circular orbit's speed: the bottom takes the 17 nature sends below the photon sphere and no other, and the 13 that turn keep their energy to 9.3e-5 over five seconds, six of them passing 2.1 to 2.8 r_s from the hole.
- On the step as it was, its speed held under 0.98 of light's and a kick then a whole move in 24 pieces a frame, the fall's speed missed nature's by 14% and 2 of the orbits came back out farther than they were let go; with the hold dropped alone, 0.36% and the same 2. At frameScale 6 its 24 pieces ran out near the hole: with the hold dropped alone, a particle let go at the last stable orbit was flung 25 000 r_s out in Node at Far Clock 0.
- `node scripts/lab.mjs step --sheet --records '[[1.1547005,0,0,-2,0,0.138669,0,1]]' --frames 120 --every 1`, with `--far-clock 1 --frames 240` and with `--set '{"frameScale":6}' --frames 30`, on the card: let go at the last stable orbit at 0.99 of its circular speed, it keeps nature's speed to 0.0086%, 0.0081% and 0.0086% over the 59 and 91 frames and 9 steps of its fall, the last of them 1.59, 1.53 and 2.11 r_s out at 1.119, 1.165 and 0.818 c (09.12.2026, the integrated card).
- The bottom takes it 0.9 frames after nature's would, at 59.4 frames of its own clock where the geodesic stepped finely takes 58.5: the leapfrog's error in its phase, a quarter as large at each halving of `SHEET_PIECE` (61.7, 59.4, 58.8 and 58.6 frames at 0.08, 0.04, 0.02 and 0.01, the step's arithmetic in doubles). The step as it was, on the card, took the same particle in 49 and 80 frames, its speed held at 0.98 c from 1.8 r_s in, 11.5% and 13.7% under nature's, and at frameScale 6 missed nature's by 0.98%.
- `node scripts/lab.mjs step --aim 3 --sheet`, at Far Clock 0 and 1 and at frameScale 1 and 6: of 1 000 particles shot across the well's bottom at 0.9 of light's speed, it takes all 1 000 at each, with no hold on their speed ("Drawn in the sheet's own measure").

## Drawn in the sheet's own measure

The sheet stands where light passing the hole is seen and lies as deep as time is slowed at that light's nearest approach (`dent`), so a body at r is drawn where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot`), as deep as its own clock is slowed; Well Width scales that measure as it scales the well.

- The well's bottom, the photon sphere of the hole the well is drawn for or a star's surface (`sheetWell`), takes it wherever a move reaches it, and the second hole's throat the same (`horizonMet`, as a horizon in space), and it is put where the move met the circle. `node scripts/lab.mjs step --aim 3 --sheet`, and at frameScale 6: of 1 000 particles on the sheet shot across the bottom at three of its widths a frame, 0.9 of light's speed, it takes all 1 000; tested where a piece ended, 29 came out on its far side at frameScale 1 (08.12.2026).

Changes with it:

- Light on the sheet is laid by the same measure (`sheetRadius` in `src/lib/light_front.ts`; The space grid, "Light stands on the sheet where matter does"): a change to `sheetSpot` goes there too.

## Its stroke lies on the surface whole

Its stroke lies on the surface whole: `stroke` lays both ends where the surface is over them (`underneath`, `laidOn`), cut at the sheet camera's near plane, and its light is its move across the screen, its climb out of the well and its Doppler shift seen from the sheet's camera.

## The flows on the sheet

The flows are laid on the sheet from their places in the scene: one within Ride Depth (`gridRideDepth`) of the equator is dropped onto that plane along the way it faces, the ride share, falling to 0 at the slab's edge, blending the two places in the scene before they are seen (`laidOn` in the flow vertex shader); their paths know nothing of it.

## One GLSL text for the sheet

The sheet's surface and its projection are one GLSL text, `SHEET_GLSL` in `src/lib/sheet_glsl.ts` (`sheetDepth`, `sheetSeen`, `sheetScreen`), which the grid program, the step (`RIDE_GLSL`) and the flows all read, with the numbers `sendSheet` hands each.

- Both ends of a stroke are seen through the sheet as it lies now: seen through the sheet of the frame before, a camera that moves would draw every slow particle as a long line.

Reads:

- The step reads the sheet through `StepSettings.sheet`, so `advance` lays it out (`placeSheet`) before the particles are stepped, drawn or not.

Changes with it:

- A change to how the sheet is placed, dented or seen goes there once. Its wells have twins in `space_grid.ts` (`dent`, `sheetSlow`, `sheetSpace`, and `sheetDepthAt` for `sheetDepth`, Well Shape's blend and both wells), and the mirrors of those names hold each to its twin (`pnpm test`). No check holds the twin of its pose yet (G8).
