# The field's step

## The step's text lies in parts

`src/lib/field_step.ts` is the step's door: it joins the shader from a module to each thought (`src/lib/step_*.ts`) and its header maps every function named in this file to its part.

- What a body's pull, clock and turn of space follow is in `step_laws.ts`, and round a spinning hole in `step_kerr.ts` too; the loops in `step_space.ts`, `step_sheet.ts` and `step_shape.ts`, the space loop's light in `step_space_light.ts`, joined into its text where it stands; the gas in `step_gas.ts`, the jets' field in `step_jet.ts` (its table in `jet_table.ts`), a birth in `step_birth.ts`; light in `step_light.ts`; the stroke in `step_stroke.ts`.
- A loop changes the particle's record and writes the rest into the `Stepped` `main` hands it (`step_record.ts`: what became of the particle and the stroke it is to draw), which `main` hands on to `rebirth` or to `stroke`.

Reads:

- What a frame found of the gas is handed to the loop (`Gas`), and a law of light is handed the stroke's shift it adds to.

Changes with it:

- `CLAUDE.md`, "The step is its parts", holds the rule.

## A step is a half kick, the move and a half kick

The holes' pull is worked out where a particle stands and half of it changes its speed, that speed moves it, and the other half is taken with the pull where the move ended (`stepSpace`, a leapfrog); a pull taken where the old speed would carry it points behind the hole for anything going round it and drains an orbit as a friction does.

- So an orbit holds, and speed is lost only where a law takes it: Inertia below 1 for the flight (`inertiaOver`: per 60 Hz frame the kept speed, `drift`, keeps that share of what it has beside the flight's and gains the push, so two half kicks give what a whole one would; at 0 the speed is the flight's and the push alone, a step taken once and nothing kept), Viscosity for matter in orbit.
- The pull where a piece ends is the one the next begins with: each round of the loop works it out once, closes one piece and opens the next, and a round after the last piece only closes it. The pull is along the radius and leaves the angular momentum as it was, so relativity's factor, worked out with the pull, serves both kicks.
- With Viscosity 0 and Collisions 0 the pull is along the radius alone, and matter in orbit keeps its angular momentum about the swirl's axis: the field's sum of it (`measure().field.momentum`) stays within 0.1% of its first value over 600 steps, read off the built page by `node scripts/measure.mjs --set '{"fieldOrbit":1,"fieldViscosity":0,"fieldCollisions":0,"frameRateCap":60}' --frames 600` (on 08.12.2026 it moved by a hundred-millionth of itself, 24 000 particles, the integrated card).
-  Round a spinning hole the law is Kerr's geodesic itself (`kerr_orbit.ts`, written again in GLSL in
  `step_laws.ts` and `step_kerr.ts`, the mirrors of `pnpm test` holding each function to its twin). A place is
  the hole's Boyer-Lindquist r, theta and phi about the spin's axis laid out flat, and a body's motion is w,
  in the time s, ds = (r^2 / Sigma) dtau: along the radius dr / ds, across it its momentum about the middle
  over r, and about the axis over its distance from the axis. In s the geodesic is exactly w moving the place
  straight, a pull along the radius and along the axis (`kerrPull`, the gradient of a potential), and a turn
  of the place and w together about the axis (`kerrTurn`), a transport that is no force and gives nothing
  angular momentum to keep. The pull and the turn ask the body's constants, E, L, K and Q (`kerrHeld`), which
  a piece holds from where it opens to where it closes: so held, the pull is a potential's and the leapfrog
  keeps Carter's torus, and the next piece opens with the constants of the body as the closing kick left it
  (one set for both kicks of a round made the step a first-order one). The turn about an axis through the hole
  and the straight move commute, so a piece's whole turn, half from where it opened and half from where its
  move ended, is taken once that move was tested against the horizons, before the half kick that closes it.
- Frame Drag multiplies the turn of space itself (the turn of what does not turn against space, Kerr's omega = 2 G M a r / A, Lense-Thirring's c r_s^2 spin / (2 r^3) far out) and the push it gives what moves through it, out for what goes round with it and in for what goes against, which what keeps no speed (Inertia 0) does not feel; Drag Falloff steepens both by its powers of the distance (`dragAt`); Relativity takes its share of the rest of what the spin adds. A hole that does not spin pulls by Schwarzschild's term alone (`wellPull`), which needs no constants, so one pull serves a round's two kicks; what is no pull of a spinning hole (Orbital Force, the gas's push, the pull of a hole that does not spin) is counted in s by Sigma / r^2.
- The choice E5 left (`docs/physics_plan.md`): the Kerr geodesic, not a potential that keeps its circular orbits. The geodesic keeps tilted orbits, their precession and Carter's constant, the last stable orbit at every tilt and the turn of space at its true rate, where a potential holds the circles in the equator alone. What it costs the step, `docs/frame_cost.md`, "Kerr's law for matter", measures: nothing a piece's arithmetic adds that the card tells, the pieces of the matter it holds closer in than Schwarzschild's law, and a cold compile about twice master's, now longer than the composite's.
- The step's span is the particle's own time: Far Clock shortens it by the rate of a far camera's clock (`ownClock`, round a spinning hole `kerrClock`), and round a spinning hole the move is in s, the span over Sigma / r^2.
- Both rates are taken where a piece's move is halfway, the move at the speed the opening kick of that span leaves: a round finds that middle from the span the round before gave, first where the piece starts, whose rate bounds the piece, then twice at its middle while a clock changes (Far Clock above 0, or a spinning hole's s under Relativity), no nearer a hole that does not spin than the sphere that takes what reaches it. Near a horizon the rate falls two or three times over one piece. Taken where the piece starts, it ended a fall from rest 0.5 to 2 frames before the geodesic's far camera does, in frames of 60 Hz and in the past's steps of six alike; a middle found once, from that rate, lay deeper than the move reached and ended falls up to 5 frames late; a middle found twice ends them within 0.3 of a frame.
- A frame of what keeps its speed is taken in pieces whose own time carries it no farther than `FIELD_PIECE` of its distance from the nearer hole at its speed, so a close pass is a curve; what keeps none takes the frame whole. A piece of the far camera's time is its own time slowed by the pace of its clock (Far Clock), and its own time is the one it moves in: a bound laid on the far camera's time cut a frame near a horizon, where Far Clock slows that clock a thousandfold, into pieces each a thousandth of what it could take.
- A frame takes `FIELD_STEPS` pieces at most for each 60 Hz frame it is long (`pieces`, 48 at frameScale 6), so a long frame, of which the card draws that many times fewer a second, is stepped as finely as a short one. The last takes what is left of the frame: the 60 Hz frames it takes past its bound go into the record (`rushed`), and `measure().field.rushed` is the share of the field whose step ran out so.
- At the defaults, Inertia 1, Orbital Force 0 and Gravity Reach 200, none runs out, at 60 Hz or at frameScale 6. The 9.1% that ran out there under the far camera's bound stood 1.07 to 1.5 r_s in front of the hole, held by the flight, then a slide outside their speed that their clock did not slow, against a fall Far Clock had all but stopped; since the flight is their own speed ("The flight is a particle's own speed") none stands there.
- A horizon takes what a move carries within it: the nearest the straight move from where a piece began to where it ended comes to the hole's centre (`horizonMet`, one dot product and a clamp a hole), and the same for Expansion's carry before the loop, so nothing steps over a horizon however fast it goes. The particle is put where the move met the sphere, which is where the ring sees it taken, and what its speed or Expansion carries out of the field is made anew only if it crossed no horizon on the way.

Checked:

- `node scripts/lab.mjs step --collisions 0 --frames 3000 --every 1000`, and with `--set '{"frameScale":6}'`: a ring 4 radii out with Viscosity 0 keeps its mean radius within 0.006% at frameScale 1 and 0.27% at 6, and its angular momentum to the float's last digits, over 3 000 steps (08.12.2026, the integrated card; the same lines to the last digit once the flight was the particles' own speed). A kick then a whole move kept the momentum as well and moved the mean radius by 0.43% and 0.23%.
- `node scripts/lab.mjs step --aim 3`, with `--slide`, and each at frameScale 6: of 1 000 particles shot through the hole at three of its horizon's widths a frame, by the speed they keep at Inertia 1 or by the flight at Inertia 0, the horizon takes all 1 000 (again on 08.12.2026, once the flight was the particles' own speed). A capture tested where a piece ended let 570, 715, 1 000 and 1 000 through.
- `node scripts/measure.mjs --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":60}' --frames 1800 --every 600`, and with `"frameRateCap":10` (frameScale 6) over 450 steps: `rushed` reads 0.000% at every measure, where the bound in the far camera's time read 8.97% at 60 Hz and 0.93% at frameScale 6, and the bound in its own time with 8 pieces a step 0.25% at frameScale 6 (08.12.2026, 24 000 particles, the integrated card).
- `node scripts/measure.mjs --set '{"frameRateCap":60}' --frames 1800 --every 300 --from 2` at the defaults, and `"frameRateCap":10` over 450 steps: `rushed` 0.000% at every measure, 0 to 202 particles within 2 r_s at 60 Hz once the first field's fall was past, before the field was born as the stream, the fastest at 0.71 to 2.37 c (09.12.2026, 24 000 particles, the integrated card).
- `node scripts/lab.mjs step --far-clock 1 --collisions 0 --records '<seven particles>' --every 1 --frames 700 --set '{"inertia":1,"orbitShare":0,"speed":0,"captureRadius":14.5492,"gravityReach":2000}'`, and with `"frameScale":6` over 120 steps: seven falling straight in, from 40, 10, 4 and 2 r_s at rest and from 10 r_s at 9.5 c and 0.3 c and 4 r_s at 1 c, whom the geodesic by the far camera's clock brings to the sphere at 1.05 r_s at 655.45, 92.14, 28.33, 12.22, 22.46, 46.02 and 12.92 frames. The step taking its clock where a piece's move is halfway ends each in the frame that holds that time but the fall at 0.3 c, in frame 46, and each in the step of six that holds it (09.12.2026, the integrated card). Taken where a piece starts, it ended all seven a frame or two early (655, 91, 27, 12, 22, 45, 12) and four of the seven a step early at frameScale 6.
- `node scripts/lab.mjs step --collisions 0 --records '<one particle>' --set '{"spinToward":-0.998,"frameDrag":1,"dragFalloff":0,"captureRadius":7.7345}' --frames 622 --every 622`, and at frameScale 0.5 over 1 243 steps: the orbit of the stars' law against the geodesic (Spin 0.998, 6 r_s out, tipped 40 degrees, at 0.9 of a circle's speed), one particle in orbit stepped on the card by its own clock, a frame 0.63 r_s / c and one piece, stands 5.8% of its distance off the Kerr geodesic followed directly after three turns, and 1.1% at frameScale 0.5, 5.2 times nearer: a leapfrog of the second order, as far off as the stars' 0.22% at their 0.12 r_s / c is at five times the step (09.12.2026, the integrated card).
- `node scripts/measure.mjs --set '{"numParticles":24000,"blackHoleSpin":0.9,"fieldViscosity":0,"frameRateCap":60,"fieldOrbit":1,"fieldOrbitRadius":1.6,"fieldOrbitSpread":2.8,"fieldOrbitThick":0.03,"fieldOrbitScatter":0.01,"spinTilt":90,"orbitalSpinFollowCurve":0,"baseSpeed":0,"jetLength":30}' --born --frames 600 --every 300 --from 0.5 --to 8 --json <file>`: round Spin 0.9 matter in orbit holds down to the bin of 1.09 to 1.19 r_s, Kerr's last stable orbit (45 to 63 particles there), 342 to 356 within 1.5 r_s and 2 849 to 2 890 within 3 r_s over 600 steps, its angular momentum within 0.016%; round a hole that does not spin the same band holds none within 2 r_s (0 to 5 passing within 1.5 r_s) and 168 to 376 within 3 r_s, on passes that dip under its last stable orbit (09.12.2026, the integrated card).

Changes with it:

- A new force on the particles is a term of the kick (`force`), worked out where the particle stands.
- A new move of the particle outside the loop's pieces is tested against the horizons as Expansion's carry is, before the loop; a new loop that a horizon takes from tests each of its moves by `horizonMet` (`step_laws.ts`), as `stepSpace` and `stepSheet` do.

## One law of gravity for the field and the stars

`advance` lays one world a frame (`units.ts`): the speed of light c first, `LIGHT_SPEED` short sides a second (`layLight`), and the main hole's shadow and r_s in CSS pixels and its GM = c^2 r_s / 2 once the hole stands (`layHole`); everything that keeps time reads c by name (`world.light`): the field's step, the orbiting stars, the pair, a blast's fronts (Light Cross Time times as slow, 1 the real thing), both ringdowns and their waves, and a horizon's turn. What reads c before a frame is laid (a blast's crossing, for the flight a field is made at) takes it from the same function, `lightAcross`. The step is handed Gravity and c (`s_gravityStrength`, `s_light`) and pulls by Gravity times c^2 / (2 `SHADOW_RADII` R) at the shadow's edge, R its radius (`edgePull`, falling as `pullAt` says), so Gravity 1 is the stars' gravity and clock at any size of the frame and a hole's mass is its size.

- Gravity is the pull's multiple alone. At any Gravity, and with no hole, the field keeps c (`lightIn`): its clocks, its Doppler shift and the push of a change of flight are Einstein's everywhere, relativity's term multiplies whatever the pull is, and above 1 a fall from rest meets the horizon past light's speed by its own clock, sqrt(Gravity) of it, as no hole of that size has it. The turn of space round a spinning hole, Kerr's law with it, and what a hole holds bound are the pull's: at Gravity 0 and below the step takes a spinning hole as one that does not spin and holds all matter in orbit bound (`turns` in `stepSpace`, `boundTo`), as Frame Drag's gate says, and so do Sheet Marks' drag rings.
- Relativity is the term of the Schwarzschild geodesic the stars follow: by its own clock a body moves by Newton's pull times 1 + 3 L^2 / (c^2 r^2), L its angular momentum per mass (`wellPull`), which puts the last stable orbit at three Schwarzschild radii and turns an ellipse by 6 pi GM / (c^2 a (1 - e^2)) a pass; what keeps no speed falls by Newton's pull. Round a spinning hole the field and the stars move by Kerr's geodesic ("A step is a half kick, the move and a half kick"), and the disc's last stable orbit, the inner edge of its heat (`discHeat`), is the spin's own for the disc's tilt (`lastOrbit` in `kerr_orbit.ts`, `s_lastOrbit`): 1.16 r_s going round with a spin of 0.9, 4.36 against it.
- Speeds are the ones a body's own clock counts, without limit; the Doppler shift sees them as u / sqrt(1 + u^2). So a place in Schwarzschild radii and a speed in the speed of light mean the same to the stars and to the field.
- A hole takes a particle at its surface of no return (`noReturn` in `units.ts`, the one home of nature's constants and the one definition of that surface, which the stars and the flows read too): Event Horizon of the horizon's radius, which the spin draws in to M (1 + sqrt(1 - a^2)), never nearer than `LEAST_CAPTURE` of it, or a planet's surface or a neutron star's, wherever along its move it reaches it ("A step is a half kick, the move and a half kick"). A second hole takes at its own, which no planet in the main hole's stead moves; on the sheet matter is taken at the well's bottom ("Particles on the sheet").
- What stands at the main hole has a mass of its own, `s_holeMass` of the hole's (a planet's Planet Mass; 1 otherwise): the loops hand its laws that mass as the radius of the shadow a hole that heavy casts (`heavy`), and keep `s_holeRadius` for lengths. "A planet in the hole's stead" says what goes by it.
- A particle's speed share says what it is: above 0 it flies with the field; 0 is matter born in orbit (`orbitBirth`, at `orbitSpeed`: the speed the step's own pull holds on a circle through its place, round a spinning hole Kerr's circle in the equator and off it a spherical orbit, found by the secant method from `kerrCircle`), below 0 the debris of a torn star (`burstBirth`). Either keeps all its speed, feels no Orbital Force and no Gravity Reach, loses angular momentum to Viscosity round the nearer hole, and is made anew past Orbit Escape; which particle is matter in orbit is its own number against Orbit Birth (`ownOrbit`), so a change of the share moves particles between the two at once.

Reads:

- A torn star is one frame's numbers (`burst`..`burstSeed`), which the step reads to set a share of the field, chosen by the tearing's own number, where the star came apart.
- The holes' own speeds (`holeVelX`..`companionVelZ`) come from where they stood at the last step.

## One step: 3D off is the camera at rest

- `stepSpace` (`src/lib/step_space.ts`) steps the field in space, with 3D on or off:
  - the holes are points (`holeWorldX`..`companionWorldZ`),
  - gravity follows the true distance and ends at the sphere of Gravity Reach,
  - the horizon is a sphere (`respawnBeyondSphere`),
  - the spin's drag turns space about the axis as it stands in the scene,
  - Orbital Force swirls about an axis `advance` hands over (`swirlX`..`swirlZ`: the line of flight, turned to the spin's axis by Swirl Follows Spin),
  - a blast that bears the field (`blastBirth`) reveals a sphere round its place, the hole (`fromBlast`),
  - and Inertia keeps speed along all three axes (`vz` as well).
- With 3D off `advance` hands the step the camera's pose with no turn (`cameraPose` at rest, which sees a point where it stands), so 3D at rest and 3D off draw the same bytes, and `advance` branches on `threeD` only for the camera's pose and the sheet's: with 3D off the sheet is seen through the camera at rest turned about the hole by Sheet Tilt (`tiltedPose` in `space_grid.ts`).
- A switch of 3D is a cut: the camera goes from its pose to rest, or back, in one frame. A film that switches with the camera away from rest and wants no cut turns the camera to rest first (Orbit Angle and Elevation 0, Sheet Tilt 0).

Changes with it:

- A new law of the particles is a function of its part and a few lines of `stepSpace`; `stepSheet` and `stepShape` take it where their matter feels it.

## The camera in 3D

Each particle is seen through two poses of the camera (`cameraPose` in `src/lib/camera_pose.ts`: its circle round the hole, then its move, its head and its roll): the frame before's where its stroke starts, this frame's where it ends, and a turn of more than `cameraCutTurn` in a frame, or a move past `cameraCutShift`, starts the trails afresh.

- Its brightness is judged by its own move, both ends seen through this frame's pose (`own`), so a camera that turns streaks the trails and lights nothing.
- The circle places things in the scene; only the pose sees them.
