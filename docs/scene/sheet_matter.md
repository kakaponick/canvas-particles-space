# Particles on the sheet

Moved there by the laws of the rest. With Particles on Sheet (`gridRide`) above 0 that share of the field, chosen by each particle's own number (`ownSheet`), lives in the main hole's equator: `stepSheet` in `src/lib/step_sheet.ts`, a loop beside `stepSpace` and `stepShape`, picked in `main` (`field_step.ts`) behind `u_ride_share`, the first number of `u_ride`.

- Its record keeps its place and speed in the equator, in the hole's radii, the speed share `SHEET_PLACE` marking it; a particle that changes sides is made anew where it now belongs, as Orbit Birth does.
- It is born evenly in radius between its last stable orbit (`s_sheetLastOrbit`, or just outside the well's bottom) and Disc Reach (`gridRideReach`, `sheetBorn`), at the circle's speed through its place (`orbitBirth`, solved as in space), and made anew past 1.6 times that. The pull on the sheet has no edge: Gravity Reach does not touch it. How it is born at its age: "Matter in orbit is born at its age".
- It is taken at the well's bottom, the photon sphere, not at Event Horizon's sphere: `sheetSpot` has no place for what lies inside the photon sphere, so the sheet cannot show matter nearer than that.
- Round a spin along the sheet's normal the sheet is Kerr's equator (`docs/scene/space_grid.md`, "The sheet round a spinning hole is Kerr's equator"): matter stands where light going round with the spin whose nearest approach is its distance is seen, and the bottom takes it at that light's circle or, where that lies farther out, the nearest a horizon takes (`kerrSheetTaken`): 0.779 r_s round 0.9 and 0.539 round 0.998, inside the last stable orbits going with the spin, 1.16 and 0.618 r_s, so it takes nothing Kerr keeps circling.
- Round a spin it moves by Kerr's law in the equator of the spin's part along the sheet's normal (`sheetSpin`): Kerr's pull, the turn of space and its clock, its last stable orbit that spin's in its equator (`lastOrbit`, handed as `s_sheetLastOrbit`): 1.16 r_s going with a spin of 0.9 and 0.62 with 0.998, 4.36 and 4.50 against them.
- The spin's part in the sheet's plane is left out, a simplification under the standing word (09.12.2026, its three facts over `sheetFall`): whole where the sheet is the spin's equator (Spin Tilt 0, or Swirl Follows Spin turning the swirl onto the spin); at Spin 0.9 and Spin Tilt 80 it leaves out 0.106 of the spin at Swirl Follows Spin 1 and 0.985 at 0.

## One law with matter in orbit

The pull is Newton's with relativity's term, as in the other loops (`sheetPull`, `wellPull`), a second hole's added from its well's place on the sheet. A frame of its fall (`sheetFall`) is stepped as the space loop steps matter in orbit: a leapfrog ("A step is a half kick, the move and a half kick") in pieces whose own time (Far Clock) carries it no farther than `SHEET_PIECE` of its distance from the nearer hole, `SHEET_STEPS` at most per 60 Hz frame. Round a spin its pieces are the space loop's own text, in its plane (`kerrOpen`, `kerrClose`, `kerrRate` in `step_kerr.ts`). Orbit Drag takes angular momentum as in the other loops; the gas does not reach the sheet.

- A piece carries it no farther than `SHEET_PIECE` of its room: its distance from the nearer hole, round a spinning one its distance from the horizon, where Kerr's terms change on the scale of what is left of the way there, but no less than `SHEET_ROOM` (0.4) of its distance from the hole. With that room a plunge from the last stable orbit, at Far Clock 1 in under 96 pieces a frame, keeps its energy and angular momentum to 0.07% down to the bottom, with or against a spin of 0.9 or 0.998. Bounded by the distance from the hole alone a plunge against 0.9 ends 0.2% off; by the distance from the horizon alone a frame near the horizon of 0.998 needs more than `SHEET_STEPS` pieces and is rushed (0.25% off); with 24 pieces a frame a plunge against 0.9 at Far Clock 0 is rushed near the bottom and ends 58% off. Only a particle that needs the pieces runs them.
- At Far Clock 0, where the step runs in the body's own time, a fall near a fast spin needs more pieces a frame than `SHEET_STEPS`: its last piece is rushed (`measure()`'s `rushed`), and a circle within 1 r_s of a spin of 0.998 leaves it. A cut for frame time, kept on 11.12.2026 (E33) with nature's price measured: a plunge from 0.998's last stable orbit takes up to 1 024 pieces a 60 Hz frame near the bottom and against it 2 048, where at 96 every frame of the first is rushed and it ends 9.5% off its energy (at 2 048 none is, and both keep E and L to 0.07%); at 2 048 the step at Far Clock 0 round 0.998 with the whole field on the sheet took 1.6 ms a frame at 24 000 and 10.7 ms at 200 000 on the RTX 3070 (`bench.mjs passes --rate 60`), where 96 takes 0.25 and 1.5, and the past 38 s where 17. At Far Clock 1, nature's, every circle down to the last stable orbit holds, and no plunge is rushed.
  - The tortoise radius does not lift the cut (in doubles on `sheetFall`'s text): at Far Clock 0 there is no far clock to take along it, and the turn's 1 / Delta integrated along the radius in closed form, or the far time taken in s by the pace's slope at Far Clock 1, moves the plunges and the circle 0.68 r_s out by nothing in three digits, since E and L read no turn. What lifts it is the turn's speed out of the bound: at Far Clock 0 no frame then runs past 96, the plunge with 0.998 keeps E and L to 5.7e-5 (9.5e-2 now) and against it to 3.5e-4, the circle holds within 1.5e-3; but at Far Clock 1 the plunge against 0.998 ends 1.49e-3 off E and L at frameScale 1 and 1.62e-3 at 6, past the law's 0.001, so the turn's speed stays in the bound.
- The bound of a piece is the room over the faster of its own speed and the turn's speed by its own clock, summed from the piece's two ends: the operator's word of 11.12.2026 (E33, under the standing word of 09.12.2026), a trade of pieces for what the laws read. Read at the clock's middle the turn moves nothing the laws read (E and L read no turn about the axis, and a circle's rate moves by 4% of its gap), so the sheet's error is its own motion's, and the turn's speed in the room keeps its pieces finer near a fast spin. The bounds measured, in doubles: the plunge from the last stable orbit against a spin of 0.998, then with it, then a circle 0.68 r_s from it (the widest change of E or L, or the circle's widest gap, and the most pieces a 60 Hz frame took at Far Clock 1; then that circle at Far Clock 0):

  | The bound of a piece | Against 0.998 | With 0.998 | The circle | The circle, Far Clock 0 |
  |---|---|---|---|---|
  | the room over the faster of its own speed and the turn's (taken) | 7.0e-4, 38 | 1.7e-6, 37 | 2.0e-4, 23 | 2.3e-2, taken in some 30 s |
  | its own by the room, the turn's by the distance, the lesser (`stepSpace`'s) | 1.02e-3, 15 | 1.0e-5, 15 | 1.3e-3, 10 | 1.4e-3, 65 of 96 |
  | the two shares squared and summed | 8.0e-4, 15 | 8.5e-6, 15 | 6.3e-4, 13 | 7.2e-4, 90 of 96 |
  | the two shares summed | 4.6e-4, 19 | 5.0e-6, 18 | 3.2e-4, 18 | rushed |

  The second row stands at the law's 0.001 for E and L. At Far Clock 0 the bound taken loses the circle 0.68 r_s out even with 2 048 pieces a frame and none rushed, where the others keep it.
- Its speed is the one its own clock counts, with no bound: matter leaving the last stable orbit meets the photon sphere at 1.2 c, the geodesic's sqrt(E^2 - 1 + r_s / r + L^2 r_s / r^3) c with E^2 = 8/9 and L = sqrt(3) r_s c; the far camera, whose clock Far Clock slows the step by, never sees it outrun light.
- Base Speed, Inertia and Orbital Force do not move it; a change of the flight pushes it by the push's part in its plane (`flightPush`; "A change of the flight pushes everything at once").

Checked:

- `pnpm test` (`scripts/laws/sheet_matter.mjs`), on `sheetFall` cut from the step's text and run as a card rounds it and in doubles, at Far Clock 1 and 0 and frameScale 1 and 6: a fall from the last stable orbit keeps nature's speed for its energy and angular momentum to the end, 1.2 c at the bottom; of 30 orbits let go 3 to 13 r_s out, the bottom takes the 17 nature sends below the photon sphere and no other, and the 13 that turn keep their energy.
- The same laws round spins of 0.9 and 0.998: Kerr's circles with the spin and against it hold their distance and Kerr's rate, the bottom never taking them, from 1.1 times the last stable orbit (0.68 r_s round 0.998) at Far Clock 1 and from 1.65 r_s at Far Clock 0; bound orbits keep Kerr's energy and angular momentum and the bottom takes those nature sends below it and no other (at Far Clock 0 those turning outside 1.5 r_s); a plunge from each last stable orbit keeps them to 0.1%; the leapfrog's second order, in doubles, where the card's rounding is the gap of pieces half as long.
- `node scripts/lab.mjs step --sheet --records '[[1.1547005,0,0,-2,0,0.138669,0,1]]' --frames 120 --every 1`, with `--far-clock 1 --frames 240` and with `--set '{"frameScale":6}' --frames 30`, on the card: let go at the last stable orbit at 0.99 of its circular speed, it keeps nature's speed to 0.009%. The bottom takes it 0.9 frames after nature's, the leapfrog's phase error, a quarter as large at each halving of `SHEET_PIECE`.

## Drawn in the sheet's own measure

The sheet stands where light passing the hole is seen and lies as deep as time is slowed at that light's nearest approach (`dent`), so a body at r is drawn where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot`), as deep as its own clock is slowed; Well Width scales that measure as it scales the well. Round a spin along the sheet's normal the light is the light going round with the spin (`kerrSheetSeen`), and the clock one that does not turn against space.

- The well's bottom, the photon sphere of the hole the well is drawn for or a star's surface (`sheetWell`), takes it wherever a move reaches it, and the second hole's throat the same (`horizonMet`, as a horizon in space); it is put where the move met the circle. `node scripts/lab.mjs step --aim 3 --sheet`, at Far Clock 0 and 1 and frameScale 1 and 6: of 1 000 particles shot across the bottom at three of its widths a frame, 0.9 c, it takes all 1 000.

Changes with it: light on the sheet is laid by the same measure (`sheetRadius` in `src/lib/light_front.ts`; "Light stands on the sheet where matter does"): a change to `sheetSpot` goes there too.

## Its stroke lies on the surface whole

`stroke` lays both ends where the surface is over them (`underneath`, `laidOn`), cut at the sheet camera's near plane; its light is its move across the screen, its climb out of the well and its Doppler shift seen from the sheet's camera.

- **The lens leaves it alone, as it leaves the sheet's lines.** The sheet stands where light passing the hole is seen, so its matter read through the lens again would be bent twice: the disc's far side would hang off it as a crescent past an empty gap the lines run through, its mirror image an arc under the well. It is drawn over the picture where the sheet lays it (`stroke`), and Sheet Through Lens (`gridLensed`) gives the lens its share of what lies behind the nearer hole, each particle by its own number (`ridersThrough`, one text with the flows).
- A hole hides the stretch of a stroke that passes behind it within its shadow, or within a star's or a planet's surface in its stead (`hiddenWithin` in `behind_glsl.ts`, `rideBody`); a stroke that runs in on one side and out on the other is drawn as two, the last in the place of a second image, which nothing on the sheet has. The lines keep farther off, by Hole Clearing.

Checked: `pnpm test` ("What rides the sheet is drawn where the sheet lays it", `scripts/laws/sheet_matter.mjs`).

## The flows on the sheet

The flows are laid on the sheet from their places in the scene: one within Ride Depth (`gridRideDepth`) of the equator is dropped onto it along the way it faces, by the ride share, falling to 0 at the slab's edge, blending its two places before they are seen (`laidOn` in the flow vertex shader); their paths know nothing of it. The lens takes of them what it takes of the field's matter there, and a hole hides the rest pixel by pixel, a piece behind it told by its middle as the lines' are.

## One GLSL text for the sheet

The sheet's surface and projection are one GLSL text, `SHEET_GLSL` in `src/lib/sheet_glsl.ts` (`sheetDepth`, `sheetSeen`, `sheetScreen`), which the grid program, the step (`RIDE_GLSL`) and the flows read, with the numbers `sendSheet` hands each.

- Both ends of a stroke are seen through the sheet as it lies now, so a moving camera draws a slow particle short.

Reads: the step reads the sheet through `StepSettings.sheet`, so `advance` lays it out (`placeSheet`) before the particles are stepped, drawn or not.

Changes with it: a change to how the sheet is placed, dented or seen goes there once. Its wells have twins in `space_grid.ts` (`dent`, `sheetSlow`, `sheetSpace`, and `sheetDepthAt` for `sheetDepth`, Well Shape's blend and both wells), each held by the mirror row of its name (`pnpm test`). Its pose's twin, `seenThrough` (`sheetSpacePoint`, `sheetPoint`, `sheetAroundSeen`), is held to `sheetSeen` and `sheetScreen` by the row `sheetPose`.
