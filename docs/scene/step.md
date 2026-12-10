# The field's step

## The step's text lies in parts

`src/lib/field_step.ts` is the step's door: it joins the shader from a module to each thought (`src/lib/step_*.ts`), and its header maps every function named in this file to its part.

- What a body's pull, clock and turn of space follow is in `step_laws.ts`, round a spinning hole `step_kerr.ts` too; the loops in `step_space.ts`, `step_sheet.ts` and `step_shape.ts`, the space loop's light in `step_space_light.ts`; the gas in `step_gas.ts`, the jets' field in `step_jet.ts` (its table in `jet_table.ts`), a birth in `step_birth.ts`; light in `step_light.ts`; the stroke in `step_stroke.ts`.
- A loop changes the particle's record and writes the rest into the `Stepped` `main` hands it (`step_record.ts`: what became of the particle and the stroke it draws), which `main` hands on to `rebirth` or `stroke`.

Reads: what a frame found of the gas is handed to the loop (`Gas`), and a law of light the stroke's shift it adds to.

Changes with it: `CLAUDE.md`, "The step is its parts", holds the rule.

## A step is a half kick, the move and a half kick

The holes' pull is worked out where a particle stands and half of it changes its speed, that speed moves it, and the other half is taken with the pull where the move ended (`stepSpace`, a leapfrog). A pull taken where the old speed would carry it points behind the hole and drains an orbit as friction does.

- So an orbit holds, and speed is lost only where a law takes it: Inertia below 1 for the flight (`inertiaOver`: per 60 Hz frame the kept speed, `drift`, keeps that share beside the flight's and gains the push; at 0 the speed is the flight's and the push alone), Viscosity for matter in orbit.
- **Orbital Force is the infalling stream's drag** (`kickOver`): the stream moves with the flight and turns round the swirl's axis at Swirl Speed of the circular speed where the body stands, and it draws the body's speed toward its own at Orbital Force / 50 of the circular orbit's rate there, sqrt(g / r). By the body's clock dv/dτ = a (flow − v) + b (F + rate (flow + w − v)), a = −ln Inertia, b = a / (1 − Inertia) (1 at Inertia 1); the kick is that equation solved exactly for a pull and a stream held over it, so the stream does work on a body only while the body is slower: no energy without end (`scripts/laws/flight.mjs`, "Orbital Force's medium"). On a body at rest it pushes round with Orbital Force / 50 of the pull; at Inertia 0 the speed is flow + (F + rate w) / (1 + rate). Round two holes each hole's stream adds its rate and its draw; round a spinning hole both are counted in s by Sigma / r^2.
- The pull where a piece ends is the one the next begins with: each round works it out once, closing one piece and opening the next. The pull is along the radius and leaves the angular momentum as it was, so relativity's factor, worked out with it, serves both kicks.
- **Round a spinning hole the law is Kerr's geodesic itself** (`kerr_orbit.ts`, written again in GLSL in `step_laws.ts` and `step_kerr.ts`, each function held to its twin by a mirror row). A place is Boyer-Lindquist r, theta, phi about the spin's axis laid out flat, and the motion is w in the time s, ds = (r^2 / Sigma) dtau.
  - In s the geodesic is exactly w moving the place straight, a pull along the radius and the axis (`kerrPull`, a potential's gradient), and a turn of place and w together about the axis (`kerrTurn`), a transport that gives nothing angular momentum to keep.
  - The pull and turn ask the body's constants E, L, K, Q (`kerrHeld`), held from where a piece opens to where it closes, so the pull is a potential's and the leapfrog keeps Carter's torus; the next piece opens with the constants the closing kick left. The turn commutes with the straight move, so a piece's whole turn is taken once, after its move is tested against the horizons and before the closing half kick.
- Frame Drag multiplies the turn of space (Kerr's omega = 2 G M a r / A, Lense-Thirring's c r_s^2 spin / (2 r^3) far out) and the push it gives what moves through it, which what keeps no speed (Inertia 0) does not feel; Drag Falloff steepens both by powers of the distance (`dragAt`); Relativity takes its share of the rest of what the spin adds. A hole that does not spin pulls by Schwarzschild's term alone (`wellPull`). What is no pull of a spinning hole (Orbital Force, the gas's push, a still hole's pull) is counted in s by Sigma / r^2.
- E5's choice (`docs/physics_plan.md`): the Kerr geodesic, not a potential that keeps circular orbits, so tilted orbits, their precession, Carter's constant, the last stable orbit at every tilt and the true turn of space are kept. Its cost: `docs/frame_cost.md`, "Kerr's law for matter".
- **The step's span is the particle's own time**: Far Clock shortens it by a far camera's clock rate (`ownClock`, round a spinning hole `kerrClock`), and round a spinning hole the move is in s, the span over Sigma / r^2.
- Both rates are taken where a piece's move is halfway, at the speed the opening kick leaves: from the span the round before gave, first where the piece starts (whose rate bounds the piece), then twice at its middle while a clock changes (Far Clock above 0, or a spinning hole's s under Relativity), no nearer a still hole than the sphere that takes what reaches it. Near a horizon the rate falls two or three times over a piece; so found, a fall ends within 0.3 of a frame of the geodesic's.
- **A frame is cut in pieces** whose own time carries what keeps its speed no farther than `FIELD_PIECE` of its distance from the nearer hole, so a close pass is a curve; what keeps none takes the frame whole. The bound is on the own time: on the far camera's, which Far Clock slows a thousandfold near a horizon, it would cut a frame there into pieces a thousandth as long.
- A frame takes `FIELD_STEPS` pieces at most per 60 Hz frame it is long (`pieces`, 48 at frameScale 6), so a long frame is stepped as finely as a short one. The last takes what is left: the 60 Hz frames past its bound go into the record (`rushed`), and `measure().field.rushed` is the share of the field whose step ran out so. At the defaults none runs out.
- **A horizon takes what a move carries within it**: the nearest the straight move of a piece comes to the hole's centre (`horizonMet`, one dot product and a clamp a hole), and the same for Expansion's carry before the loop, so nothing steps over a horizon however fast. The particle is put where the move met the sphere, where the ring sees it taken: back along the move's line from where the line comes nearest the centre, so a move that ends inside while still closing in meets the sphere itself (the orbiting stars' `sphereMet` is its twin, the mirror row `horizonMet`); what leaves the field is made anew only if it crossed no horizon on the way.

Checked:

- `node scripts/measure.mjs --set '{"fieldOrbit":1,"fieldViscosity":0,"fieldCollisions":0,"frameRateCap":60}' --frames 600`: with Viscosity 0 and Collisions 0 matter in orbit keeps its angular momentum about the swirl's axis (`measure().field.momentum` within 0.1% over 600 steps).
- `node scripts/lab.mjs step --collisions 0 --frames 3000 --every 1000`, and at frameScale 6: a ring 4 radii out at Viscosity 0 keeps its mean radius (0.006%, 0.27% at frameScale 6) and its angular momentum to the float's last digits.
- `node scripts/lab.mjs step --aim 3`, with `--slide`, each at frameScale 6: of 1 000 particles shot through the hole at three horizon widths a frame, the horizon takes all 1 000.
- `node scripts/lab.mjs step --set '{"orbitalStrength":100,"orbitShare":0,"inertia":0.5,"speed":1.2,"farZ":5000}' --records '<two particles>' --frames 10`, at Inertia 1, 0.5 and 0 and Orbital Force 0, 100 and -300: the card's step and the step's model in Node (`scripts/laws/step_model.mjs`) agree within 8e-6.
- `node scripts/measure.mjs --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":60}' --frames 1800 --every 600`, and at `"frameRateCap":10`: `rushed` reads 0.000%.
- `node scripts/lab.mjs step --far-clock 1 --collisions 0 --records '<seven particles>' --every 1 --frames 700 --set '{"inertia":1,"orbitShare":0,"speed":0,"captureRadius":14.5492,"gravityReach":2000}'`, and at frameScale 6: seven straight falls end in the frame (and the step of six) that holds the geodesic's far time to the sphere at 1.05 r_s, the fall at 0.3 c one frame short.
- `node scripts/lab.mjs step --collisions 0 --records '<one particle>' --set '{"spinToward":-0.998,"frameDrag":1,"dragFalloff":0,"captureRadius":7.7345}' --frames 622 --every 622`, and at frameScale 0.5: an orbit 6 r_s out round Spin 0.998, tipped 40 degrees, stands 5.8% of its distance off the Kerr geodesic after three turns and 1.1% at half the step: the leapfrog's second order.
- `node scripts/measure.mjs --set '{"numParticles":24000,"blackHoleSpin":0.9,"fieldViscosity":0,"frameRateCap":60,"fieldOrbit":1,"fieldOrbitRadius":1.6,"fieldOrbitSpread":2.8,"fieldOrbitThick":0.03,"fieldOrbitScatter":0.01,"spinTilt":90,"orbitalSpinFollowCurve":0,"baseSpeed":0,"jetLength":30}' --born --frames 600 --every 300 --from 0.5 --to 8 --json <file>`: round Spin 0.9 matter in orbit holds down to Kerr's last stable orbit (the bin of 1.09 to 1.19 r_s), its angular momentum within 0.016%; round a still hole the band holds none within 2 r_s.

Changes with it:

- A new force on the particles is a term of the kick (`force`), worked out where the particle stands.
- A new move outside the loop's pieces is tested against the horizons as Expansion's carry is, before the loop; a new loop a horizon takes from tests each move by `horizonMet` (`step_laws.ts`), as `stepSpace` and `stepSheet` do.

## One law of gravity for the field and the stars

`advance` lays one world a frame (`units.ts`): the speed of light c first, `LIGHT_SPEED` short sides a second (`layLight`), then the main hole's shadow, r_s in CSS pixels and GM = c^2 r_s / 2 (`layHole`). Everything that keeps time reads c by name (`world.light`), or before a frame is laid from `lightAcross`. The step pulls by Gravity times c^2 / (2 `SHADOW_RADII` R) at the shadow's edge (`edgePull`, falling as `pullAt` says), so Gravity 1 is the stars' gravity at any frame size and a hole's mass is its size.

- Gravity is the pull's multiple alone. At any Gravity, and with no hole, the field keeps c (`lightIn`): its clocks, its Doppler shift and the push of a change of flight are Einstein's, relativity's term multiplies whatever the pull is, and above 1 a fall from rest meets the horizon past light's speed (sqrt(Gravity) of it). The turn of space, Kerr's law and what a hole holds bound are the pull's: at Gravity 0 and below the step takes a spinning hole as a still one and holds all matter in orbit bound (`turns` in `stepSpace`, `boundTo`), and so do Sheet Marks' drag rings.
- Relativity is the term of the Schwarzschild geodesic the stars follow: by its own clock a body moves by Newton's pull times 1 + 3 L^2 / (c^2 r^2) (`wellPull`), which puts the last stable orbit at 3 r_s and turns an ellipse by 6 pi GM / (c^2 a (1 - e^2)) a pass; what keeps no speed falls by Newton's pull. Round a spinning hole the disc's last stable orbit, its heat's inner edge (`discHeat`), is the spin's own for the disc's tilt (`lastOrbit` in `kerr_orbit.ts`, `s_lastOrbit`).
- The orbiting stars move by this law, Gravity, Pull Falloff, Relativity, Frame Drag and Drag Falloff with it, round either hole and from the mass a forming hole has so far: one function, `bodyPull` in `orbiters.ts`, which the mirror row `bodyPull` holds to the step's text (docs/scene/orbiting_stars.md); where both holes of a pair pull at nature's knobs, by the pair's own metric, as the field (`pairMotion`, the mirror rows `pairPull` and `pairPace`).
- Speeds are those a body's own clock counts, without limit; the Doppler shift sees them as u / sqrt(1 + u^2). A place in r_s and a speed in c mean the same to the stars and the field.
- A hole takes a particle at its surface of no return (`noReturn` in `units.ts`, that surface's one definition, which the stars and the flows read too): Event Horizon of the horizon's radius, M (1 + sqrt(1 - a^2)) with spin, never nearer than `LEAST_CAPTURE` of it, or a planet's or a neutron star's surface, wherever along its move it reaches it. A second hole takes at its own; on the sheet matter is taken at the well's bottom ("Particles on the sheet").
- What stands at the main hole has a mass of its own, `s_holeMass` of the hole's (Planet Mass; 1 otherwise): the loops hand its laws that mass as the radius of the shadow a hole that heavy casts (`heavy`), and keep `s_holeRadius` for lengths ("A planet in the hole's stead").
- A particle's speed share says what it is: above 0 it flies with the field; 0 is matter born in orbit (`orbitBirth` at `orbitSpeed`, the speed the step's pull holds on a circle through its place; round a spin Kerr's circle or spherical orbit, by the secant method from `kerrCircle`); below 0 a torn star's debris (`burstBirth`). Both keep all their speed, feel no Orbital Force or Gravity Reach, lose angular momentum to Viscosity and are made anew past Orbit Escape; which is in orbit is its own number against Orbit Birth (`ownOrbit`).

Reads:

- A torn star is one frame's numbers (`burst`..`burstSeed`), which set a share of the field, chosen by the tearing's own number, through the star's body where it came apart (docs/scene/orbiting_stars.md, "A star is torn where its size and mass say"), and the star's table of mass (`u_starTable`), sent again when Star Index changes.
- The holes' own speeds (`holeVelX`..`companionVelZ`) come from where they stood at the last step.

## One step: 3D off is the camera at rest

- `stepSpace` (`src/lib/step_space.ts`) steps the field in space, with 3D on or off: the holes are points (`holeWorldX`..`companionWorldZ`); gravity follows the true distance and ends at Gravity Reach's sphere; the horizon is a sphere (`respawnBeyondSphere`); the spin's drag turns space about the axis as it stands; Orbital Force swirls about the axis `advance` hands (`swirlX`..`swirlZ`: the line of flight turned to the spin's axis by Swirl Follows Spin); a blast that bears the field (`blastBirth`) reveals a sphere round the hole (`fromBlast`); Inertia keeps speed along all three axes.
- With 3D off `advance` hands the step the camera at rest (`cameraPose`), so 3D at rest and 3D off draw the same bytes; `advance` branches on `threeD` only for the camera's pose and the sheet's (with 3D off, the camera at rest turned about the hole by Sheet Tilt, `tiltedPose` in `space_grid.ts`).
- A switch of 3D is a cut: the camera goes to rest or back in one frame. A film that wants no cut turns the camera to rest first (Orbit Angle and Elevation 0, Sheet Tilt 0).

Changes with it: a new law of the particles is a function of its part and a few lines of `stepSpace`; `stepSheet` and `stepShape` take it where their matter feels it.

## The camera in 3D

Each particle is seen through two poses of the camera (`cameraPose` in `src/lib/camera_pose.ts`: its circle round the hole, then its move, head and roll): the frame before's where its stroke starts, this frame's where it ends; a turn past `cameraCutTurn` in a frame, or a move past `cameraCutShift`, starts the trails afresh.

- Its brightness is judged by its own move, both ends seen through this frame's pose (`own`), so a camera that turns streaks the trails and lights nothing.
- The circle places things in the scene; only the pose sees them.
