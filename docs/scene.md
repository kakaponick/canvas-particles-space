# The scene's subsystems

The laws each part of the scene keeps, beyond the invariants of `CLAUDE.md` ("Render performance"), which every change keeps. Read the section of the part a change touches; a new thing drawn round the holes, on the sheet or in 3D follows the section it joins.

A section is one part of the scene, and a heading under it one law, laid out the same way each time:

- The law in a sentence, then what it holds, an item to a subject.
- `Reads:` what the law is handed, and by whom.
- `Changes with it:` what a change to the law changes elsewhere, and where a new thing of its kind goes. A law written in two places names the check that holds the two together, or says that none does yet, with the package of `docs/physics_plan.md` that brings one.
- `Checked:` what it was measured against, with the numbers.
- `Gated:` what it costs while it is off.

A law written here takes that shape, a list only where it has something to hold, in paragraphs of 600 characters at most: `node scripts/sentences.mjs --longest docs/scene.md` prints the longest.

## The particles' laws

### The step's text lies in parts

`src/lib/field_step.ts` is the step's door: it joins the shader from a module to each thought (`src/lib/step_*.ts`) and its header maps every function named in this file to its part.

- What a body's pull, clock and turn of space follow is in `step_laws.ts`, and round a spinning hole in `step_kerr.ts` too; the loops in `step_space.ts`, `step_sheet.ts` and `step_shape.ts`, the space loop's light in `step_space_light.ts`, joined into its text where it stands; the gas in `step_gas.ts`, the jets' field in `step_jet.ts` (its table in `jet_table.ts`), a birth in `step_birth.ts`; light in `step_light.ts`; the stroke in `step_stroke.ts`.
- A loop changes the particle's record and writes the rest into the `Stepped` `main` hands it (`step_record.ts`: what became of the particle and the stroke it is to draw), which `main` hands on to `rebirth` or to `stroke`.

Reads:

- What a frame found of the gas is handed to the loop (`Gas`), and a law of light is handed the stroke's shift it adds to.

Changes with it:

- `CLAUDE.md`, "The step is its parts", holds the rule.

### A step is a half kick, the move and a half kick

The holes' pull is worked out where a particle stands and half of it changes its speed, that speed moves it, and the other half is taken with the pull where the move ended (`stepSpace`, a leapfrog); a pull taken where the old speed would carry it points behind the hole for anything going round it and drains an orbit as a friction does.

- So an orbit holds, and speed is lost only where a law takes it: Inertia below 1 for the flight (`inertiaOver`: per 60 Hz frame the kept speed, `drift`, keeps that share of what it has beside the flight's and gains the push, so two half kicks give what a whole one would; at 0 the speed is the flight's and the push alone, a step taken once and nothing kept), Viscosity for matter in orbit.
- The pull where a piece ends is the one the next begins with: each round of the loop works it out once, closes one piece and opens the next, and a round after the last piece only closes it. The pull is along the radius and leaves the angular momentum as it was, so relativity's factor, worked out with the pull, serves both kicks.
- With Viscosity 0 and Collisions 0 the pull is along the radius alone, and matter in orbit keeps its angular momentum about the swirl's axis: the field's sum of it (`measure().field.momentum`) stays within 0.1% of its first value over 600 steps, read off the built page by `node scripts/measure.mjs --set '{"fieldOrbit":1,"fieldViscosity":0,"fieldCollisions":0,"frameRateCap":60}' --frames 600` (on 08.12.2026 it moved by a hundred-millionth of itself, 24 000 particles, the integrated card).
- Round a spinning hole the law is Kerr's geodesic itself (`kerr_orbit.ts`, written again in GLSL in `step_laws.ts` and `step_kerr.ts`, the mirrors of `pnpm test` holding each function to its twin). A place is the hole's Boyer-Lindquist r, theta and phi about the spin's axis laid out flat, and a body's motion is w, in the time s, ds = (r^2 / Sigma) dtau: along the radius dr / ds, across it its momentum about the middle over r, and about the axis over its distance from the axis. In s the geodesic is exactly w moving the place straight, a pull along the radius and along the axis (`kerrPull`, the gradient of a potential), and a turn of the place and w together about the axis (`kerrTurn`), a transport that is no force and gives nothing angular momentum to keep. The pull and the turn ask the body's constants, E, L, K and Q (`kerrHeld`), which a piece holds from where it opens to where it closes: so held, the pull is a potential's and the leapfrog keeps Carter's torus, and the next piece opens with the constants of the body as the closing kick left it (one set for both kicks of a round made the step a first-order one). The turn about an axis through the hole and the straight move commute, so a piece's whole turn, half from where it opened and half from where its move ended, is taken once that move was tested against the horizons, before the half kick that closes it.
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

### One law of gravity for the field and the stars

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

### Matter in orbit is a gas when asked

With Collisions or Pressure above 0, matter born in orbit and a torn star's debris round the main hole (speed shares 0 and -1, while the hole holds them, "A disc's gas is what its hole holds": not what the jets' field holds, what lives on the sheet, what a shape holds or what is nearer a second hole, which a map laid round the main hole knows nothing of) meets the matter round it.

- That matter is read from a map made before the step from the records as they stand (`takeGas` in `field_feedback.ts`, as a shape's census is taken): the main hole's equator (`gasPlane`: the plane across the swirl's axis, where matter is born in orbit) by the angle round the hole and the logarithm of the distance, `GAS_SIDE` cells each way, so a cell is a twentieth of its distance from the hole wide and deep, a thin disc's height, from 0.3 to 160 radii.
- The census draws each particle as a point two cells across over the four cells round its place, each by how near its middle the particle stands, and adds its mass and, weighed by the share of the way to the mean its collisions take it this frame (`gasShare`: 1 - e^(-Collisions Omega t), Omega the orbit's angular speed there, by the frame's time) times its distance squared, its speed along the radius, its speed round the hole over its distance, and one; a spare column at each end of the angle takes the points at the seam.
- A second pass writes the means: for each cell the sums' ratios, the mean speed along the radius and the turn the cell's matter would make as one body with its angular momentum, then the change of its mass per e-fold and per radian, and in the map's second half the mass itself.
- The step reads them once a frame where the frame finds the particle (`gasMeet`, called in `main` before the loops) with the same four weights.
- The map is made anew each frame from the records, so a film's seek needs no copy of it.
- **Collisions**: its speed in the equator goes that share of the way to the mean. Since the census weighed it by that very share, the changes of the angular momentum add up to nothing, at any Collisions and any frame rate: so collisions belong before the loop's pieces, with the share the census used, and a law that changed the share inside the pieces would lose the sum. In a disc that turns faster inside this is viscosity, Collisions / 6 times a cell squared times the orbit's turn, and carries the angular momentum outward.
- **Pressure**: -c_s^2 grad(Sigma) / Sigma with c_s Pressure times a circular orbit's speed, which is Pressure squared times the hole's pull times the change of the logarithm of the density per e-fold; the frame's reading of that change is kept (`gasGrade`) and the loops add the push to `force` in every piece (`gasPush`), in the particle's own time.
  - The change is taken of the mass and divided by the mass, both read with the census's weights, and not of the mass's logarithm cell by cell: so a particle's own share of the cells cancels, where the logarithm pushed a ring thinner than a cell by where it stood on the map and drew its teeth round it.

Checked:

- `node scripts/lab.mjs step` runs the step with the gas on made-up records and reads them back.

Gated:

- With both knobs at 0 the step does one comparison a particle, no pass is drawn and no map is kept (a texel stands in for the sampler). Nor is a map made while the field has had no matter in orbit since it was emptied (`gasMatter`, which the scene sets the first frame a share is born in orbit or a star is torn, and a copy of the scene keeps): the census reads every record, and with nothing in orbit nothing would read it.
- With Pressure 0 the means pass makes only the map's first half and reads no cell's neighbours, and the equator the map lies in is laid out once a frame (`gasRight`, `gasUp`), not in each of a loop's pieces.

### Matter in orbit is lit as a disc's gas

With Orbit Heat above 0 the light of matter born in orbit and a torn star's debris while the nearer hole holds them ("A disc's gas is what its hole holds"), and of what lives on the sheet, takes the heat a thin disc has at its distance from the nearer hole (`discHeat`, in doublings of the disc's hottest, the same law the traced disc reads in `disc_glsl.ts`): its fourth power in brightness and the heat itself in the doublings of the stroke's shift (`heated`), beside the well's own reddening (`climbed`, which gives the light kept and adds the shift from one climb) and Doppler's.

- A stroke that lies off the picture past one of its edges (`offPicture`) is dropped before any of this is worked out.

Changes with it:

- A new thing that changes a particle's colour adds its doublings to `strokeShift`.
- A change to `discHeat` in the step goes into `discHeat` of `disc_glsl.ts`: the mirror `discHeat` holds the two texts together (`pnpm test`).

### A particle's light is shifted by its own motion

With Doppler above 0 the step works out the Doppler factor of the speed a particle has, the flight's with it, seen through this frame's pose (`dopplerShift`), lights it by its power Beaming and writes the doublings times Doppler Tint into the stroke (the fourth number of `v_style`), which the stroke shader turns toward the ring's two side colours.

- A particle that does not move (Base Speed 0 at Inertia 0) is not shifted, and costs nothing beyond the gate.

### A particle's light adds

A particle gives off its light whatever its speed, and the stamp lays it over the capsule its disc sweeps in the frame, added to what is there in linear light (`particleFragmentShaderSource`, blended `ONE, ONE`): Light Energy times its own light on each device pixel of its disc over a 60 Hz frame. A hundred particles in one place are a hundred times as bright as one, a fast one spreads its light along a longer stroke, and the frame rate changes nothing.

- Across the capsule each row of pixels takes the area of the disc's strip on it (`discArea`), and along it that strip swept over the stroke's length, a box of the frame's motion (`chordSum`): the light a stroke lays sums to its disc's area times its light at any length, and a particle that stands still lays it on its disc.
- A particle under a pixel wide is drawn a pixel wide, its light spread by its width squared, so a particle's light goes as its disc's area at any width.
- A stroke cut at the camera's near plane (`kept` in `seenStroke`), at the sheet camera's (`rideCut`) or at the picture's margin lays only the share of the light of the part of its move left, so the picture gets the light of what stands in front of the camera and in its view.
- The trails are half floats of linear light (`RGBA16F`), and both layers keep kept = e^(-rate frameScale) of their light over a frame, rate = -ln(1 - Trail Fade) (`trailRate`), Trail Fade 1 taken as 0.99. A stroke's light is weighted by the mean of that fade over its frame, (1 - kept) / rate, so a light given off steadily is held at Light Energy / rate at any frame rate.
- A frame's strokes go into layers of their own, cleared for the frame (`freshTexture`, and `freshFrontTexture` in front of the holes), and the fade's one draw over the screen adds them into the trails with the frame's fade, src + dst (1 - share) (`fadeFragmentShaderSource`), every frame. Stamped straight into the trails, a stroke had the card read back from the lit half floats every pixel it covered, in the order the particles come, and the stamp took 1.4 to 1.8 times one of master's kind (8 bits, the brighter of two); into a cleared layer, the fade's draw with it, 0.5 to 0.7 of F2's, and a whole step 1.28 times master's kind at the defaults and 1.04 at 100 000 particles, where F2's took 2.39 and 1.46 (docs/frame_cost.md, "The stamp's time, part by part"). The layers are R11F_G11F_B10F, 7 significant bits in red and green and 6 in blue: a frame's light rounded once to them keeps the trails' steady light within 0.6% in red and green and 1.3% in blue at every Trail Fade and frame rate, the most where faint strokes fall in one frame on a pixel others lit a thousand times brighter, and within 0.05% where a few strokes of like light do (a model of the card's rounding); the trails' half floats round the sum.
- The fade is owed, and taken once it comes to a halving (`OWED_MOST`, ln 2): until then the fade's draw adds the frame's light alone (share and step 0), and the layers hold their light carried at e^owed / 2 of it (`trailCarried`), the stamp is handed its light so and the composite pass takes it back (`u_trailScale`). Faded every frame by that frame's share, a light near its steady level stood still where the share fell under half a step of a half float's 10 bits, short of the steady light by 0.3% at the defaults, up to 7% at Trail Fade 0.03 and 6 to 27% at 0.01 on a 240 or 360 Hz display (a model of the card's rounding); a fade of a half moves whatever a half float holds, and the trails come within 0.35% of the steady light at every Trail Fade from 0.03 (1.6% at 0.01 at 240 Hz).
- A fade takes 2^-24 besides its share (`FADE_FLOOR`), so no light that rounds back to itself stays; what goes below 0 the composite reads as none, and what is past a half float's most (65 504, where the development machine's card clamps the blend) as that most before the share it is carried at is taken back, so the trails hold twice that at most (`TRAIL_MOST`).
- The composite adds the layer to the background in linear light and takes the gamma after (`scene` in `composite_shader.ts`), and adds the light in front of the holes the same way; Highlight Knee rolls off what passes white.
- The orbits' traces, the lattice and the flows are lines (`lineFragmentShaderSource`), drawn anew each frame and kept as the brighter of two in their layer.

Reads: Light Energy and Trail Fade, which `advance` hands the renderer (`frame.lightEnergy`, `frame.fadeRate`); the step gives each stroke its light as a share of Light Energy (`style.y`).

Changes with it:

- A new thing drawn as matter goes through the same stamp, its light a share of Light Energy; a diagram's line goes through the line shader.
- `fadeFrames` in `film_render.ts`, the frames a paused film's tail holds, reads the same rate: a light fades under half an 8-bit step (`TRAIL_DARK`) in ln(light / TRAIL_DARK) / rate frames, the light the brightest the trails hold where the tail begins, which a pass over them reads (`brightest` in the renderer), or the most they can hold (`TRAIL_MOST`) where it is not read; the front layer is let go by the most and the dark.
- What reads the trails' light reads it through `trailCarried` (the composite's `u_trailScale`, `readLight`), and a film's copy keeps what the trails owe (`save`), so a seek's frame is the render's.
- A NaN in a trail stays there for good (a fade keeps a share of it), and the composite shows it black: a ratio the stamp hands asin or acos is held within [-1, 1], since Direct3D divides by a reciprocal and r / r can come out over 1.

Checked:

- `pnpm test` (`scripts/laws/light.mjs`): `strokeLight`, cut out of the stamp's text, summed over the pixels is pi r^2 to 3e-15 in doubles and 7e-7 as a card rounds it, for discs 0.5 to 3 px in radius, still or 0.004 to 41.3 px long, wherever they stand on the pixels; two strokes of half a frame at half the light lay on each pixel what the whole frame's stroke lays, to 2e-14; and what the renderer hands the stamp and the fade holds a steady light at Light Energy / -ln(1 - Trail Fade) to 3e-16 at 30, 60, 144 and 240 frames a second.
- On the card, `node scripts/light.mjs` (AMD Radeon, ANGLE on D3D11, 1920×1080, 4 s warm, 2 s read eight times), the default flight: the light per particle from 3 000 to 30 000 lies within 3.2% of 100 000's at 60 frames a second and within 4.7% at 240, and a thousand particles' within 3.6% and 3.3% over seeds 11 to 14, each seed up to 8% off, since the few particles near the camera carry most of the light. 240 against 60 is 0.985 to 0.988 from 10 000 up, and 0.929 to 1.019 for a thousand.
- A disc in orbit (Orbit Radius 5, Spread 4, Pitch 62, Base Speed 0): the light per particle within 3.7% from 1 000 to 100 000 at both rates, 240 against 60 0.981 to 0.988.
- The frame's layer and the fade owed against F2's fade every frame (`26d837e`), `node scripts/light.mjs` on the same card, 24 000 and 100 000 particles, seed 11: at the defaults (4 s warm) 240 frames a second against 60 is 0.983 and 0.994, F2's 0.975 and 0.982, the light within 0.8% of F2's at either rate; at Trail Fade 0.02 (14 s warm) 0.990 and 0.984, where F2's was 0.938 and 0.927, its trails short of their steady light at 240 Hz by more than the 5% the light holds to.

### The flight is a particle's own speed

The flight is a speed of each particle's own, Base Speed times its speed share toward the camera, per 60 Hz frame of its own clock as every speed the step keeps is (`flow` in `stepSpace`): a particle is born with it (`rebirth`; `spawnParticle` for the field's first births), and its angular momentum, relativity's term, its clock (`ownClock`) and its Doppler shift read it. Base Speed is u in c, the same flight in a frame of any shape and at any depth; `advance` hands the step it in the field's own measure, times the world's light in scene units a 60 Hz frame at the hole's depth (`lightAtDepth`: `world.light` / 60 times the hole's depth over the focal length, half the frame's long side), 33.75 at 16:9 and the default depth. So do Scale Flight (Base Speed a power of ten a second), the wheel's step and Flight Tint's From and Full. The first field is made by the first frame, which has the frame's size, and not by `createScene`.

- At Inertia 1, the default, a particle keeps what it was born with, what the holes give it and the push of every change of the flight ("A change of the flight pushes everything at once", below), so the holes bend and take the flight as they take anything that moves.
- At the default Base Speed, 0.044 c a share of it, the flight is 0.057 c for most particles (share 1.3), under the 0.12 c that leaves the hole from the far end, 67 r_s behind it at Gravity 1. So most of what is born there is bound and falls in, some 14 s later; the third whose share is above 2.75 is not, and what of it misses the horizon streams past the hole and on to the camera. The field is born as that stream ("The field is born as the stream", below).
- Below 1 Inertia draws its speed toward the flight's: what it moves at beside the flight keeps the share Inertia a 60 Hz frame (`inertiaOver`), and at 0 it moves at the flight and the push alone. So Base Speed reaches such a field at once, and the speed a field kept goes on into Inertia 1 with no jump.
- A speed is the one the particle's clock counts, u, with no limit. Away from every hole's reach that clock is slowed by the speed alone, sqrt(1 + u^2) times (special relativity), as `ownClock` slows it within a reach, so at Far Clock 1 a far camera sees nothing outrun light, and a Base Speed past light's (1) only nears its pace. At Far Clock 0 the particle's clock is the camera's and a speed has no limit.
- What its speed carries out of the field is made anew after the loop's pieces, unless a horizon took it on the way: past the camera, past the far end going away, or out of its side ("What leaves the field is made anew", below).
- A shape catches a particle with the speed its record holds, the flight's with it (at Inertia 0 the one it was born with), and what it lets go keeps its spring's speed, so at Inertia 1 it does not fly until it is made anew.

Reads:

- `s_speed`, the flight `advance` works out ("The flight runs either way"), and the particle's speed share, `place.w`; the field's births on the main thread (`spawnParticle`) take the flight the scene last worked out, and a field made anew the flight its settings give with no pace of the frame (`restingFlight`).

Checked:

- `node scripts/lab.mjs step --frames 1 --every 1 --set '{"inertia":0,"speed":5.04283,"orbitShare":0,"doppler":1,"shiftTint":1,"beam":0,"redshift":0,"farClock":1}' --records '[[20,0,600,1,0,0,0,1]]'`, and at Inertia 0.5 and 1 with the record's speed `-5.04283`, as it is born: a particle flying straight at the camera at half light's speed (u = 1/sqrt(3) c) writes 0.79167 doublings, log2(sqrt 3) being 0.79248, and moves 0.49999 c a frame. Under the slide the flight at Inertia 0 wrote 0 (08.12.2026, the integrated card).
- The same at u = 9 c (`"speed":78.6099`, a record at `[20,0,1900,1]`, far out of Gravity Reach): it moves 0.99388 c a frame, 9 / sqrt(82), where the slide moved it 9 c.
- Eighteen particles 1.1, 1.3 and 1.6 r_s in front of the hole on the camera's side, at shares 2 to 10 of Base Speed 0.4 (0.09 to 0.46 c) and Far Clock 1, the horizon's sphere at 1.05 r_s (`--set '{"inertia":1,"orbitShare":0,"speed":0.4,"farClock":1,"captureRadius":14.5492}'`): the horizon takes all within 6 to 24 frames, and at frameScale 6 within 4 steps. Under the slide 15 of them stood there all 600 frames, 1.07 to 1.63 r_s out at 7 to 9 c, and 6 of them all 100 steps at frameScale 6.
- `node scripts/measure.mjs --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":60}' --frames 1500 --every 30 --from 2`, a measure every half second: 24 to 194 particles within 2 r_s, the fastest at 1.6 to 2.5 c by its own clock (the speed round the hole of an orbit that just plunges, L near 2 r_s c, meets the horizon at about 2 c), `rushed` 0, and at frameScale 6 the same.
- Under the slide the same measure (`--frames 1800 --every 600`) gathered 136, 771, 1 422 and 1 539 within 2 r_s at 5, 15, 25 and 31 s, the fastest at 20, 165, 284 and 343 c. Once, at 14 s, 1 490 stood there for less than half a second: the whole first field, set into Nature at once, falls in together.

Changes with it:

- Base Speed in the records here and in `docs/frame_cost.md` from before 09.12.2026 (D1), and in their commands, is in scene units a 60 Hz frame: 33.75 of them a c at 16:9 and the default depth, so the default then, 1.5, is 0.044 c. A record's `speed` in a `lab.mjs step --set` is the step's own number, which stays in scene units.

Gated:

- Not gated: the flight is a vec3 more in each kick, the clock away from the holes one inverse square root a round while Far Clock is above 0, and with Doppler above 0 the flight at Inertia 0 now works its shift out. A step by the page's clock took what master's text took on the same records, from 0.997 to 1.006 of it at 24 000 and 200 000 particles (`docs/frame_cost.md`, "The flight is a particle's own speed").

### A change of the flight pushes everything at once

The flight is the motion of the frame the camera and the holes share through the matter, so a change of it (Base Speed, Flight Direction, Scale Flight, the mouse wheel's speed, a blast's boost) is that frame speeding up or slowing, and everything that moves in it and is not held to it feels the same push at once, in the step of the frame the flight changes in (`flightKick`). The operator chose this reading on 09.12.2026.

- The speeds add as relativity adds them, at any Gravity: a speed as the body's clock counts it is boosted along the line of flight by the change of the flight's rapidity, and its speed across the line stays. Matter at rest in the flight before is at rest in the flight after. Each sinh of a difference of rapidities is worked out as a product over a sum (`sinhApart`), so a body at rest in a flight near light's that stops comes to rest, and not to the difference of two numbers each gamma^2 times its speed.
- A slow change is a run of small pushes that what a hole holds rides out; a sudden one is a kick, and what it gives matter in orbit past its escape speed leaves.
- Who feels it: the flight's matter, matter born in orbit, a torn star's debris and what the magnetic field holds on a line, in the step (each keeps its speed, so the push stays in it until a law takes it); matter on the sheet, the part of the push that lies in the sheet's plane (`flightPush`, below); and the orbiting stars, on the main thread, in their own speed of light (`kickOrbiters`). Below Inertia 1 the push is in the kept speed and Inertia draws it toward the new flight; at 0 the speed is the new flight's within the frame.
- Who does not: the holes, the pair's two among them, which are the frame (what moves them through the matter moves both alike, and a push the same for both leaves their orbit about each other as it was); what a shape holds, the show's, whose spring holds it to places in the camera's frame; and the flows, which do not fly.
- Matter on the sheet lives in the main hole's equator in two coordinates, and its push, the one a body moving so in the scene would get (`flightKick`), stands along the line of flight, the scene's z: each of the equator's two directions (`u_equator`) takes it times its own z.
- A hole with no spin, or Swirl Follows Spin 0, lays its equator facing the line of flight, which takes none of it; a fast spin whose axis lies across the line of sight lays it nearly along the line (0.96 of the push at spin 0.9 and Spin Tilt 80), and a sudden change throws the disc's orbits off their circles.
- A particle's speed share is its own: born at k times the flight, it keeps k - 1 of the flight it was born at beside the frame's, so after a change the field differs from one born at the new flight by that until it is made anew. A stop from Base Speed 1.5 leaves most of the field (share 1.3) streaming at 0.45 scene units a frame toward the camera, lit, where a field born at 0 stands dark.
- Each particle is pushed from the flight it last flew at. The field feedback keeps the flight its records last stepped at (`flown`) and the newborn made since with theirs (`newbornFrom`, `newbornFlight`), hands both to the frame's own step (`flightStepNumbers`), and keeps them in a copy for a film's seek; a change in a frame that does not step waits for the next step.
- Newborn are made at the frame's flight and carried through their past at it, which pushes nothing: those of a growth stand apart from the rest in that frame's step, and a field made anew (the page's restart, a context restored) is made at the flight its settings give with no pace of the frame (`restingFlight`), which its first step flies at.

Left out, two simplifications the operator's standing word took on 09.12.2026 (CLAUDE.md, "Working here": a decision is taken as recommended), each with what it leaves out, where in the knobs it stops holding and what nature's law would cost; the yes stands in the comment over each one's code:

- The places (`flightKick`). The step changes speeds alone, for now: the scene draws matter where it stands now and not where its light shows it, and the true picture of a fast flight, light that takes its time and aberration, is F4 of `docs/physics_plan.md`. Nature moves each place too, since the scene draws the camera's present: the new frame's present is the old one tilted, so a particle at depth z is found where it stands Δβ z / c later (sooner on a slow-down), and the field is shortened along the flight by the change's gamma.
  - Where it stops holding: the hole stands 44 light-frames from the camera at 16:9 (0.74 s at 60 Hz, at any size), the far end of the default field 148. A change of Base Speed by 1 is 0.03 c, so 1.5 to 3 moves the hole's present by 2 frames (33 ms) and the far end's by 6.6, gamma 1.001. A change toward light's speed moves it by up to 44 and 147 frames (Base Speed 1.5 to 300, gamma 8.5).
  - Its cost: on the frame of a change, each particle stepped through Δβ z / c of its own time more, up to 150 frames of the step at once at 24 000 particles (some 0.45 s of the card), and on a slow-down back in time, which a forward step cannot do without the field's history (23 floats a particle a frame: 330 MB for 150 frames at 24 000, 2.8 GB at 200 000) to undo what a horizon took. The stars, the pair and the clocks at the hole's depth would move by the hole's shift.
- The push across the sheet's plane (`flightPush`). Matter on the sheet takes the part of the push in its plane alone: nature tilts each orbit out of the plane by the part across it over the orbit's speed and warps the disc, and with no spin, where the line of flight stands across the equator, that part is the whole push.
  - Where it stops holding: a step of Base Speed from 1.5 to 3 (0.044 c) would tilt an orbit at 4 r_s (0.45 c) by 6 degrees and one at 13 r_s, Disc Reach's default, by 12; at a push past an orbit's speed the disc would come apart.
  - Its cost: a third coordinate and speed in its record and a place off the sheet's surface, which the sheet, a diagram of the equator alone, has none for: tilted matter would have to leave the sheet for the space loop.

Reads:

- `s_speed`, and `s_flightBefore`, `s_newbornFrom` and `s_newbornFlight`, which the field feedback writes into the step's numbers for the frame's own step and leaves at the step's flight for the newborn's past (`fillStepNumbers`); for the stars, the flight and the world's speed of light at the hole's depth (`world.light`), the field's too.
- For matter on the sheet, the equator as it stands in the scene, `u_equator`: its two directions and the way its well goes down, which `advance` lays from the swirl's axis (`placeSheet`) and the field feedback sends while Particles on Sheet is on.

Changes with it:

- The law is written twice, for the step (`flightKick` in `step_laws.ts`) and for the stars (`flightKick` in `base_speed.ts`): the mirror `flightKick` holds the two (`pnpm test`).
- `scripts/laws/flight.mjs` holds the twin against the boost written with rapidities and what the main thread hands the step: the flight before at the frame of a change, the newborn of a growth apart, nothing in their past, a frame with no time, a copy, a field made anew, the stars.
- The step works the push out once for both loops that keep a speed (`flightPush` in `step_sheet.ts`, which `main` calls before the loop runs), so the card's compiler writes `flightKick` out once, and nothing on the main thread moves the sheet's matter: `scripts/laws/flight.mjs` cuts it out of the step's text and holds it, in doubles and as a card rounds it, against the push the boost by rapidities gives less its part across the plane, in the numbers and the equator the scene hands the step of a change.
- A new kind of matter that keeps a speed of its own in space takes the push where its loop reads its speed; one that stands in the frame (a body the camera carries) does not.
- The field and the stars add the push in one speed of light, the world's, at any Gravity: one flight is one rapidity for both.

Checked:

- `node scripts/lab.mjs step --frames 2 --every 1 --before 1.5 --set '{"inertia":1,"orbitShare":0,"speed":3,"farClock":0}' --records '<four particles>'`, Base Speed 1.5 to 3 at Inertia 1, light 8.73 units a frame: a share 1.3 of the flight goes from -1.95 to -3.470774 and a share 16 from -24 to -28.59503 in the step of the change, the law's numbers to 1e-7 and 1e-6 of a unit (Newton's: -3.45, -25.5), and the next step adds nothing (09.12.2026, the integrated card).
- The same step: debris and a line's matter 4 radii from the hole read -1.603269 and -0.536622 (the push alone gives -1.603514 and -0.536680; the hole's pull on the depth they moved gives the rest), and with `"orbitShare":1` matter born in orbit 4 and 11 radii out reads -1.603 and -1.516. At `"inertia":0.5` the share 1.3 reads -3.685387: pushed to -3.4708, then half its gap to the new flight's -3.9 gone. Master's step left -1.95, -24 and 0 as they were.
- `node scripts/measure.mjs --set '{"frameRateCap":60}' --settle 300 --then '{"baseSpeed":3}' --frames 4 --every 1 --from 2`: the flight's mean speed toward the camera (`measure().field.flight`) went from 0.1384 c to 0.1842 c in the step of the change, then 0.1842, 0.1845, 0.1843; with `--then '{"baseSpeed":0}'` from 0.1397 c to 0.0939 c. The push is 0.0444 c; the field's fast part takes a little more by its own clock.
- The field after a change, from its 18th second on (`--set '{"baseSpeed":<v>,"frameRateCap":60}' --settle 0 --frames 1800 --every 60 --from 2`), beside one born there (`--born`), within 2 r_s: at 3, 168 to 225 against 158 to 201; at 0.5, 93 to 187 against 126 to 172; at 5, 81 to 141 against 91 to 129. The fastest: 1.8 to 4.0 c against 1.9 to 3.5 c, 1.6 to 2.1 against 1.5 to 2.1, 1.6 to 5.4 against 2.6 to 5.6 (09.12.2026, 24 000 particles).
- The first seconds after a step to 5 read up to 306 within 2 r_s: the field bound at 1.5, kicked at once, falls onto the hole together, where a field born at 5 never was bound.
- `pnpm test`: the laws of `scripts/laws/flight.mjs` hold, and the mirror `flightKick` within 4.4e-6 in Node's model of a card and 2.7e-6 on the card itself (`node scripts/lab.mjs mirrors flightKick`), against 2e-5.
- The sheet's push, `pnpm test`: in the equator a spin of 0.9 at Spin Tilt 80 lays, which holds 0.96 of the line of flight, the sheet's push of the step's text gives the law's numbers to 4.3e-16 in doubles and 2.7e-7 as a card rounds them, against 1e-9 and 2e-5, over 10 changes of the flight and 6 speeds, at rest to past light's; with no spin no speed moves (09.12.2026).
- `node scripts/lab.mjs step --sheet --frames 2 --every 1 --before 1.5 --equator '[1,0,0,0,0.6,0.8,0,-0.8,0.6]' --set '{"speed":3,"sheetReach":5000,"inertia":1,"orbitShare":0}' --records '<three on the sheet, 2 000 radii out>'`: at rest, at (0.05, 0) and at (0.03, -0.1) radii a frame (light 0.243) the step of the change leaves (0, -0.03239791), (0.05, -0.03307872) and (0.03, -0.1361555), the law's to 1e-8 (Newton's: -0.0333, -0.0333, -0.1333), and the next step adds nothing; master's step left them as they were but for 3e-9 of the pull (09.12.2026, the integrated card).

Gated:

- A step in which the flight did not change asks two of the step's numbers, the same for every particle, and does nothing more: it writes the bytes master's text writes and took 0.972 of its time at 24 000 particles and 0.962 at 200 000 (`step_pair.mjs same`). Asked of each particle's own flight first, the test took 1.027 to 1.040 of master's. A step that pushes every particle took 1.045 and 0.997 of one that pushes none (`docs/frame_cost.md`, "A change of the flight pushes everything at once").
- Matter on the sheet is asked the same two numbers, by `main` for both loops: with half the field on the sheet a step with no change writes master's bytes in 0.986 of its time, and one that pushes every particle on the sheet took 1.000 of one that pushes none, at 24 000 and 200 000 particles (`docs/frame_cost.md`, "Matter on the sheet takes the flight's push in its plane").
- The step's cold compile: on 904c171 the sheet's push in its own loop made it 1.06 to 1.24 times the text's before it, compiled at the same moment, and worked out in `main` for both loops 1.006 to 1.021 times; since 101f718 the push in its loop costs some 1%, and worked out in `main` the same, six rounds each (`docs/frame_cost.md`, "Matter on the sheet keeps nature's speed, and the flight's push is worked out once").

### What leaves the field is made anew

The flight's matter that leaves the field is made anew at its far end (`rebirth`): past the camera, past the far end going away, and out of its side, farther from the main hole than any place of the column and going on away from it (`stepSpace`). So however long the scene runs, the stream keeps its particles in the field.

- The column is the birth disc's radius about the line of flight, from the camera to the far end. Its farthest place from the main hole lies aside of the line by the disc's radius and the hole's own offset, and along it at the farther of its two ends: 68.7 r_s at the defaults, 100.8 r_s at Black Hole Size 44 and Depth 0. The sphere through it about the hole holds the whole column, and what goes on away from the hole past it has left for good: no pull brings back what passed the hole unbound, and what is bound has left past the far end, which made it anew already.
- Before, nothing made anew what a hole flung aside. A hole flings most of what passes it close well off the line of flight, and what goes off near a right angle crosses neither end for a long time, so the field lost particles the longer it ran, a thousand more for each doubling of its age at Base Speed 5. The camera found the stream ever thinner, and every past of another length found another field.
- What stands at the main hole is the one it is measured from; a second hole and matter in orbit, whose own law makes it anew past Orbit Escape, are not tested.
- Under Expansion the side is not tested: its own law says what has left the field (`expandedOut`, "Space grows between the flight's matter" below). A space that grows holds the field within the birth disc's radius of the line of flight, which the sphere holds whole, and a space that shrinks carries back what goes away from the hole.

Reads:

- `s_holeWorldX`..`s_holeWorldZ`, `s_spawnRadius` and `s_farZ`: the column's farthest place is worked out in the step from the numbers it has, so it needs none of its own; `s_expansion`, under which it is not tested.

Changes with it:

- `settleSteps` (`particle_simulation.ts`) takes the field's sphere for its crossings ("The field is born as the stream", below).

Checked:

- `node scripts/lab.mjs step --frames 1 --every 1 --set '{"orbitShare":0,"inertia":1}' --records '[[1100,0,1000,1,1,0,0],[1100,0,1000,1,-1,0,0],[1000,0,1000,1,1,0,0],[0,0,2100,1,0,0,1]]'`, the hole at 1 000 deep and the field's sphere 1 077 units round it: what stood 1 100 out going away was made anew at the far end, what stood there coming back and what stood 1 000 out going away moved on, and the far end made anew what passed it going away, as before (09.12.2026, the integrated card).
- The same with `"expansion":-0.008`, a space that shrinks: what stood 1 100 out going away moved on and was carried in, to 1 092 (09.12.2026, the integrated card).
- `node scripts/measure.mjs --born --set '{"baseSpeed":5,"frameRateCap":60}' --settle 0 --frames 7200 --every 1200 --from 2 --to 20000`, the particles farther than 84 r_s from the hole: master's page held 4 746 at the field's birth, 5 463, 5 818, 6 276, 6 682, 6 737 and 6 957 at 22 to 127 s, and its bins round the hole thinned (1 967 particles at 10 to 13 r_s at birth, 1 677 two minutes on).
- This build's held none at any of the seven, the same bin 2 471 to 2 627 throughout, and within 2 r_s read 126 to 153 against master's 90 to 112. At the defaults master's held 2 064 and then 2 290 to 3 242, this build's none, within 2 r_s 158 to 191 against 137 to 176 (09.12.2026, 24 000 particles, the integrated card).

Gated:

- Not gated: two dot products and a test a particle of the flight. `node scripts/step_pair.mjs same <master's text>`: a step of this text took 1.000 of master's at the defaults and 1.000 at Base Speed 5, and 0.994 and 1.012 at 200 000 particles, and wrote other bytes only where what left the field was made anew (`docs/frame_cost.md`, "The past as old as the stream").

### The field is born as the stream

A particle the scene makes (`spawnParticle`) stands where a flight from the far end with no hole would have put it, and goes up moving as its fall from there would have it move (`bornSpeed`); before it is first stepped or shown the field's step carries it through its past (`settle` in `field_feedback.ts`): so the field the camera finds is the stream that has flowed past the holes all along, each particle with the speed and direction the flight and the holes gave it on its way, what a horizon took made anew at the far end.

- The steps are the step itself, each `SETTLE_SCALE` 60 Hz frames, the scene's longest (10 Hz), with the frame's own numbers but no star torn (`settleStepNumbers`), numbered before the frame's own so their chance is their own.
- A newborn goes up toward the main hole at the speed its fall from its birth at the far end gave it, by the step's own pull, relativity's term and the turn of space's push (`pullPotential`), and round the hole at the flight's, so it keeps the flight's angular momentum about it (`bornSpeed`, in `send`).
- With the flight's own speed it was slower than anything the stream holds where it stood, bound where its birth was not, and what no horizon took orbited the hole for good: on a model of the step written out in Node, 280 particles of the default field within 60 r_s and 1 280 at Base Speed 5, each on an orbit no birth at the far end has (L of 1.75 to 3.5 r_s c, bound, where the bound births carry less than 0.8 r_s c and the horizon takes them).
- Toward the hole and never out from it: matter going out from near a hole came out of a periapsis, which matter with so little angular momentum never leaves; given the fall's speed outward it flew out of the horizon's reach as nothing of the stream does.
- Where the step does not keep a body's speed whole (Inertia below 1, Expansion) and with no pull, a newborn goes up with the flight's own speed, as before.
- With a second hole the pull points at neither hole: a newborn goes up moving along the two holes' pull where it stands, at the speed that leaves it its birth's energy in the pull of both (`pairEnergy`, `pairBorn`), and across that pull at the flight's. The energy is a quadratic in the change of its speed along the pull (its speed's square and the squares of its angular momenta about the holes each are one), so three energies give it whole; of the two roots it takes the one that moves it the more along the pull, and past the turning point of its birth's energy it goes up at that point. Round one hole that is the radius, and the two are one law.
- Round two holes the step keeps that energy by Newton's pull at Relativity 0, and on the two holes' static metric at Pull Falloff 2, Relativity 1 and Gravity 1 ("The field of two still holes"), neither spinning. There the crossings stand under both holes' potential: each hole's least over the births, nearest it and with the most angular momentum about it, and inside the field's sphere each one's most, where the sphere lies farthest from it. Off those knobs, or with a spin, a second hole keeps the falls.
- Nothing they are given is older than the span: where the flight carries every birth away it is `SETTLE_CROSSINGS` crossings of the field's sphere ("What leaves the field is made anew") at the slowest speed anything of the flight moves inside it, as a far camera sees it, and never more than the falls (`settleSteps`).
- Every birth is unbound when the slowest share is, born where the far end comes nearest the hole with the angular momentum of the birth disc's edge, which relativity's term draws in the most. A speed squared over two and the potential then add to no less than at birth wherever it goes, and the potential grows outward, so nothing inside the sphere is slower than at its edge.
- Nothing is older than the way in from the sphere's far side past the hole and out across it, two of its radii; the other two cover what a close pass adds round the photon sphere, which Far Clock slows.
- Elsewhere the span is `SETTLE_FALLS` falls into the main hole from rest from the field's farthest place within Gravity Reach, by the pull the step gives there: 459 steps, 46 s of their past, at the defaults, whose slowest share (0.058 c) is bound at the far end, where 0.121 c leaves the hole. So it is with Base Speed 0, a flight too slow for the far end, a flight away from the camera, Inertia below 1, Expansion, a second hole at Relativity above 0 or spinning, Gravity below 0, matter in a shape, and none with no pull, where the flight alone moves them and where they were made is the stream. Matter in orbit and matter on the sheet each ask a past of their own, and the field's is the longest of them ("Matter in orbit is born at its age").
- No past is cut, however long (the operator, 09.12.2026: the whole of it, whatever it costs). The crossings take 1 223 to 1 225 steps at the defaults at Base Speed 1.5 from Pull Falloff 3 on, 373 to 375 at 5 from 2 on and 3 662 to 3 664 at 0.5 from 4 on (the falls, 2 360, at 3); and 1 738 or 1 739 steps in the corner of Black Hole Size 44 and Depth 0 at 1.5, 753 at 5, both from Pull Falloff 2 on, and 4 958 at 0.5 from 3 on (the falls, 4 488, at 2).
- The falls, where the field's births are bound, grow with Pull Falloff: 4 488, 27 950 and 174 094 steps in that corner at 2, 3 and 4 with no flight, 6.75 million at 6 and 3.9 × 10^11 at 12, past 10^26 at the knobs' far ends (Size 10, Depth 0, Field Depth 50 000, Spawn Radius 10 000, Pull Falloff 12, Gravity 0.5, a planet of Planet Mass 0.01), each the engine's own `settleSteps`.
- Where every newborn falls from rest toward one hole, the main thread carries it through those falls itself as it goes up, by the fall, and the card runs none of them (`newborn_fall.ts`; `fallCarries` says where, `frame.fieldPlaced` the steps it carries, `frame.fieldSettle` then 0): Base Speed 0 at Inertia 1 and Gravity above 0, none in a shape (matter in orbit and on the sheet has a past of its own, which the card carries after the fall's where it asks one), no Expansion, no second hole, no Orbital Force, a hole that does not spin, a capture outside the radius whose lapse is 0, and the field's births at least 2.5 capture radii from it.
- Along the line from the hole a body falls from rest at r0 as v² = 2 (ψ(r0) − ψ(r)) by its own clock, ψ the potential of the pull falling by Pull Falloff's power (`pullAt`), with no term of relativity for a body with no angular momentum (`wellPull`); its clock runs at Far Clock's pace against the far camera's (`ownClock`), so the far camera's time from r0 to r is the one-dimensional integral of dr / (v pace). The step takes that law in pieces, the fall takes it whole: tables of the integral laid once a past over the heights its falls begin from, 1 024 cells to each half of a fall (the far half in σ = sqrt(1 − r / r0), the near half on the log of the way from the lapse's radius to the capture), a cubic of Hermite's between cells, and across heights nine nodes of Chebyshev's to a piece of heights at most 1.25 apart, narrower past Pull Falloff 3, where the speed's share of light's that Far Clock reads changes faster. A fall's time is read within some 1e-11 of itself; with three nodes to a sliver of heights, as the corner has, it was 1e-9, and 3e-7 with the hole aside.
- Its events are the step's: a horizon takes what reaches the capture radius during a step, and the step makes it anew at the far end at that step's end, outside the horizon's sphere, at rest, with a look of its own (`rebirth`); what crosses the camera's plane, or the far end going away, toward a hole beyond them, leaves at the end of the step it crossed in; beyond Gravity Reach a body at rest stays at rest. Each newborn goes up where its fall stands as the past ends, at its fall's speed toward the hole. Its chances are drawn from its number and the scene's seed as the card draws its own (`chance`): the same laws, other draws.
- A birth near the hole of a long field falls in many times over a fall from the field's far end, (farthest / nearest)^((n + 1) / 2) times: past `FALL_EVENTS_MOST` (64) events a newborn the past stays the card's (the hole near the far end of a deep field).
- The fall placed the corner's 4 488 to 3.9 × 10^11 steps at Pull Falloff 2 to 12 in 0.13 to 0.25 s at 24 000 particles and 0.5 to 0.8 s at 200 000 (Node, the stand-in's scene, the field's making with it), placed a slice a frame of the past as matter in orbit is ("Matter in orbit is born at its age"), where the card took 0.46 s, 11.2 s and some 0.8 years at 24 000.
- On the step's own pieces (`FIELD_PIECE` 0.1) the whole past is the fall's, the step's clock taken where its pieces are halfway ("A step is a half kick, the move and a half kick"): in a short column at Pull Falloff 2 and Far Clock 1 it reads 357 and 369 particles between 5 and 10 r_s (two seeds) where the fall reads 350. Taken where a piece starts, the clock ended falls near the hole a frame early, which put the wave of the falls' ends out of step: 486 and 488 there.
- Past 2^53 steps (9 × 10^15, some 20 000 years of 24 000 particles on the integrated card) the count of what is left, a double, no longer falls by a draw's steps: the line's share stands still, and the draws take one step number.
- Only the newborn are carried: the first field, a field that grows or is turned on, a field sent again to a restored context. What the field held stands in both buffers through them, so the censuses of a shape and of the gas read it.
- A past is carried whole in the frame that finds the newborn (`advance`), or a slice a frame (`scene.settle`): the same steps with the same numbers and step numbers, so the field it ends in is the same. A slice holds what the card does in a frame or two, and the card holds two at most, so it has the next while it does one and the page's own frames come (`paceReady` in `field_feedback.ts`, by fences; no clock). A past begun goes on in the numbers of the frame that began it, which no frame moves meanwhile.
- A past goes to the card in draws of many steps each, by a program of its own: the step's text round a loop (`steps` in `field_step.ts`), which takes the steps a draw is told (`u_steps`) one after another, each the step a draw of its own would take, numbered from `u_tick` on. So a particle's record is read and written once a draw, where a draw a step read and wrote it once a step, which was what a step of the past cost the card (`docs/frame_cost.md`, "The past in draws of many steps"). A draw holds `PAST_DRAW_MOST` particle-steps at most (166 steps at 24 000 particles, 20 at 200 000), and one step where the step counts the field before it moves it: the gas's map (`gasMapped`) and a shape's census in a step that may claim (`sendShape`). The frame's own step stays the text it was: in it the loop cost a frame's step 7 to 23% more. The past's program is not among the programs a first frame waits for: a past of more than `PAST_PROGRAM_FROM` particle-steps starts it (some 0.6 s of the frame's step on the integrated card; the defaults' first field at 24 000 particles has 11 million), and so does the page's `prepare`, and nothing waits for it. Until the driver has it (32 to 38 s cold on the integrated card, against 8 to 15 for the frame's step, so a past under some 40 s of a visitor's first load runs as before; at once from the browser's cache of compiled programs, which keeps it for the next load) the past takes the frame's step a step a draw, which writes the same bytes (`startPast`, `pastProgramReady`).
- The page carries it a slice a frame, in frames with no time in them that show nothing (`renderFrame` in `particle_canvas.tsx`, while `scene.past` is above 0), so it stays live through a past of minutes: the scene and the opening wait, the panels answer, and one line where the hints stand says what it is doing (`field_past.tsx`, the hints giving way to it): "Settling the field: 62% left, about 8 s", the share of its steps still to run and how long they take at the pace read so far (`past_pace.ts`), from half a second in and four times a second, a narrow screen breaking it between the two phrases. It fades out when the past is through; a screen reader hears it at each quarter and "The field has settled" at the end. A setting changed meanwhile reaches the field once it moves on; the field turned off ends the wait at once, and turned on again is born anew. Its first field is born into its own scene before the opening is laid over it (`settleField`), since the opening has no hole for its first 1.3 s.
- A film carries its first field's past the same way before its first step (`carryPast` in `film_render.ts`), so the page that plays or renders it stays live, and its progress tells it (`film.progress()`: `past`, `pastSteps` and the line's words, `pastWords`), which the `space` server reports to a client that follows progress and prints every 10 s on the terminal of one that does not (`space.mjs`), and the film mode's stage says it in the line's words in place of "Preparing the film…" while it waits (`filmPast`, `film_player.tsx`); a field that grows in a film is carried whole in that frame, which keeps every render the same. A render waits for its programs, the past's excepted: a cold browser carries the past a step a draw until the driver has it, to the same bytes.
- A frame that moves the field finds it through its past: what is left of one runs whole first (`step`), and so before a copy (`save`).
- The photon ring's light is not fed by those steps: the field's part of it fills from the first frame, within a few Afterglows.
- Where two holes pull a body, its clock is slowed by its speed once: each hole's clock (`ownClock`, `kerrClock`) counts that slowing too, and the step divides one of them out (`stepSpace`). Taken once for each hole, a body at 15 c between two holes moved a fifteenth of light's way a frame, and on the step's model 31 of 2 000 first particles were still in the field after three crossings' spans at Companion Size 0.3 and Distance 40, Base Speed 1, Pull Falloff 4; taken once, the last was made anew at 0.35 of the span.

Reads:

- `frame.fieldSettle`, which `advance` works out each frame from the step's numbers it gathered and the birth's (`spawn`: the disc's radius, Speed Variance), handing its helpers their numbers through a module's array (`birth` in `particle_simulation.ts`), so it makes nothing.
- The newborn's records, whose speeds `send` takes from `bornSpeed` under the frame's step numbers, or which it takes whole from `placeNewborn` where the fall carries their past (`frame.fieldPlaced`), the fall's tables laid first over the newborn's heights (`prepareFall`).
- `readout().past` and `measure().field.past`: the steps still to run, which `node scripts/measure.mjs` waits for and times; `scene.pastSpan()`, the steps of the past under way in all, which the line's share is of.

Changes with it:

- A new thing a particle is born with goes into `spawnParticle` and `rebirth` both (friction.md, "A law of birth given to the card's rebirth alone").
- `scripts/laws/birth.mjs` holds what the main thread hands the card: the newborn sent through a frame of no particles; carried on for the crossings where the flight carries every birth away (nine scenes, Pull Falloff 2 to 12, the defaults and the corner) and for the falls elsewhere, at Pull Falloff 2, 3 and 4 in the corner with no flight by their fall and none of it on the card, every step of them on the card there at Inertia 99%, and with Inertia 0.5, Expansion, a second hole, Gravity −1, a flight away, matter in orbit and the sheet; each newborn at its birth's energy and the flight's angular momentum, going toward the hole.
- It holds the field the fall places against a direct quadrature of each fall, in doubles, a 97th of the field in six scenes (the corner at Pull Falloff 2, 4 and 12, the defaults at 3 and 0.5, the hole aside): born at the end of a step of the past within 1e-10 of the whole fall's time, at its fall's speed within 1e-9, toward the hole. And against the whole past on a model of the step in Node (`scripts/laws/step_model.mjs`, at the step's own pieces), 6 000 particles in a short column at Pull Falloff 2 and 4: within 2 r_s, by the bands out to 100 r_s and at the far end, each within three standard deviations of the two counts' noise, and the fastest, fewer than 7 of either field faster than the other's fastest.
- It holds too a growth's newborn alone, a past in slices the steps of one call in their order, a field turned off under a past born anew, and a past in draws of `PAST_DRAW_MOST` particle-steps at most, one a step where the gas is mapped. That a draw of many steps writes what as many draws of one do is the card's: `node scripts/lab.mjs step --steps <n>` runs the past's program and ends each reading in the records' bytes as one number, which a run without `--steps` gives when the two agree.
- `scripts/laws/flight.mjs` reads the flight newborn were made at off their angular momentum about the hole, which `bornSpeed` keeps the flight's.
- With a second hole it holds the crossings under both holes' potential at Relativity 0 and on the static metric against a reckoning of its own, in five pairs at 0 and three on the metric, the falls off nature's knobs and with either hole spinning, each newborn at its birth's energy in both holes' pull and across the pull at the flight's speed, and on the step's model (`step_model.mjs`, which takes a second hole and the metric) every first particle of those pairs made anew within the span.

Checked:

- Before, a frame of no particles (`drawIdle`, the page's first) marked the newborn sent without sending them, and the first step made the card's empty records anew at the far end at once: a wall that fell in together. `node scripts/measure.mjs --set '{"frameRateCap":60}' --frames 1800 --every 30 --from 2` read 0 within 2 r_s until 2.6 s, 1 500 at 14.6 s, 33 at 16 s and 491 at 29 s.
- The same now: 141 to 192 from the first measure at 1.3 s to 31 s, 138 to 189 from 18 s on; at `"frameRateCap":10` over 300 steps, 130 to 188.
- With `--born`, the field made anew under the settings set: at Base Speed 1.5, 0.5 and 5, 141 to 195, 113 to 174 and 78 to 124 within 2 r_s over the first 34 to 70 s, and 142 to 178, 113 to 161 and 78 to 124 from 18 s on. Made where a flight with no hole puts it and not carried on, the field read 335, 322 and 191 at 1.6 to 9 s, and 252 and 263 again at 17 and 21 s (09.12.2026, 24 000 particles, the integrated card).
- A model of the step written out in Node (one hole, the defaults) read the wall as the page did (1 324 at 14.5 s, 462 at 28.5 s) and set the span: carried on for 1.3 falls or more the field read as the stream at Base Speed 0.5, 1.5 and 5 and at 10 Hz; 0.9 falls read 256 at Base Speed 0.5 against some 150.
- No past cut, in the corner of 4 488 steps (`node scripts/measure.mjs --born --set '{"blackHoleSize":44,"blackHoleDepth":0,"frameRateCap":60}' --settle 60 --frames 28800 --every 600 --from 2`, and with `"numParticles":200000`): 59 within 2 r_s at 0.7 s, and means of 62, 60, 64, 63 and 68 over 0–20, 20–60, 60–180, 180–360 and 360–481 s; at 200 000 particles 529 at 0.8 s, and 551, 555 and 533 over 0–20, 20–60 and 60–153 s. Master, which cut that past, read 11 at 0.8 s, a mean of 48 over the first 20 s and 71 over the next 40 before 65 to 67; at 200 000, 120 at 1 s, 406 at 2.7 s, up to 722 within the first minute and 571 after (09.12.2026, the integrated card).
- The past in draws of many steps writes the bytes a draw a step writes, on the card (`node scripts/lab.mjs step` with `--steps <n>` and without, the records' number after each reading): the ring at `frameScale` 6 over 300 steps, 16 a draw; 1 000 particles shot through the horizon at half its width a frame and made anew, by the speed they keep (7 a draw) and by the flight (`--slide`, 9 a draw); the page's numbers with the step's own birth (`--engine --shader-birth`, 33 a draw); and the gas held off for 20 steps (`--delay 20`, 16 a draw and then one). The corner's film at Pull Falloff 4 (Size 44, Depth 0, `space.mjs still` half a second in, where the field is drawn) drew master's bytes (`fafb4b74`): master's past a step a draw in some 47 s, this build's by the past's own program in some 10 s. The frame's own step is master's text (`node scripts/step_hash.mjs`: the same lines) (09.12.2026).
- The crossings' field reads what the falls' reads, on the page: `node scripts/measure.mjs <dist> --born --set '<the scene, "numParticles", "frameRateCap":60>' --settle 60 --frames 1800 --every 60 --from 2 --to 20000`, a build of each span in turn, both with the side's rule and the newborn's fall; the defaults and the corner at Pull Falloff 2, 3 and 4 and Base Speed 0.5, 1.5 and 5 wherever the two spans differ, fourteen scenes at 24 000 and 200 000 particles (09.12.2026, the integrated card).
- Within 2 r_s the means of the first 30 s lay 0.1 to 3.3 particles apart at 24 000 and 0.2 to 8.7 at 200 000, 2% at most there, each inside the other's range, and so did the fastest. The bins out to 112 r_s lay 46 to 274 particles of 24 000 apart and 143 to 715 of 200 000, where the counts' own noise sums to some 700 and 2 000; past the column none on either.
- On the model of the step (two seeds of 24 000 particles over 30 s) the crossings' field read as the falls' where the model affords them, and as a stream born at the far end alone and carried on three times as long, within 2 r_s, by the fastest and by the bins out to 84 r_s: twenty-three scenes, Pull Falloff 2 to 12, Base Speed 0.5 to 5, the defaults, the corner, Depth 80, the hole aside, a planet of Planet Mass 0.01 and spin 0.9.
- On the same model the last of the first particles was made anew within 0.6 of the span in each of seventeen scenes where the flight carries the field (`SETTLE_CROSSINGS`).
- The field the fall places read as the whole past's on the step's model at Far Clock 0 and 1, Pull Falloff 2 and 4, in a short column and at the defaults, within the counts' noise wherever the model's pieces were fine enough to stop moving it (`scripts/laws/birth.mjs`); at the step's own pieces the band of 5 to 10 r_s was the step's precision's, above. A floor the step kept let go of a speed under a hundredth of a scene unit a second: a body at rest where the pull gives less than that a frame stood still for good, and by the frame's length. The corner's far end at Depth 0, 100 r_s out, where the pull gives 3.3e-5 units a 60 Hz frame at Pull Falloff 2, stood still at 60 Hz and fell in the past's steps of six frames; at 3 and 4 (8.7e-7, 2.3e-8) it stood still at both, so what the far end made anew there stayed for good. The step keeps every speed now (`stepSpace`, 09.12.2026).

Gated:

- Nothing a frame: the steps run only when newborn go up. The main thread works the span out each frame in 0.15 to 0.33 us and makes nothing, and gives each newborn its speed in 0.2 us where it goes up: 109 us in a frame that grows the field by 500, 43 to 48 ms for a field of 200 000 (`docs/frame_cost.md`, "The past as old as the stream").
- A whole settle at the defaults took 150 ms at 24 000 particles and 1.3 s at 200 000, and a frame that grows the field by 500 particles 21 to 27 ms against 5 for one that does not (`docs/frame_cost.md`, "The field is born as the stream").
- A past is the card's work, in draws of many steps a quarter of what a frame's step costs a step: 64 us a step of 24 000 particles and 0.54 ms of 200 000, against 0.27 to 0.40 ms and 2.4 ms a draw a step. 4 488 steps kept the page waiting 0.46 s at 24 000 particles and 2.6 s at 200 000, 174 094 steps 11.2 and 94 s, its frames drawn throughout (`docs/frame_cost.md`, "The past in draws of many steps").
- A visitor's first load has the past's program only some 40 s on, and a past before then runs a step a draw: 4 488 steps took 1.21 s, 174 094 steps 53.0 s.
- Where the fall carries the past the card runs none of it, and the main thread places each newborn once as it goes up: some 4 us a newborn with the tables laid (2 to 4 events a newborn in the corner, up to 30 with the hole at Depth 60), the field's making and its send 0.1 to 0.25 s at 24 000 particles, 0.7 s where births fall in thirty times, and 0.5 to 0.8 s at 200 000 in Node, a task the page's frames wait for once; nothing a frame.
- Where the flight carries the field the past is short at any Pull Falloff: at 6 and 12, at the defaults and in the corner, the page waited 0.71 to 1.02 s at 24 000 particles and 5.0 to 7.2 s at 200 000, a step a draw on a busy card, where the falls take some 21 s to 0.8 years and 2.9 minutes to 6.8 years (`docs/frame_cost.md`, "The past as old as the stream").

### Matter in orbit is born at its age

A share of the field is born in orbit (Orbit Birth, `orbitBirth` in `step_birth.ts`): in its band round the main hole, at the speed of the circle through its place (`circularSpeed`) scattered by Orbit Scatter, lifted off the swirl's equator by Orbit Thickness. A stream gives birth all along, so what the camera finds of it has lived every age; born all at once it is not the stream, and its past is its own (`orbit_age.ts`, the decision of 10.12.2026 in docs/physics_plan.md: no past cut anywhere).

- Born all at once at the first step of the past, every particle at a turning point of its orbit, it went round in step for good: at Viscosity 0, Orbit Spread 0 and Thickness 0.5 a ring of tilted circles that flattened and tilted again each turn, its counts by height 8 to 18 standard deviations apart between any two times on the step's model; at Orbit Scatter 0.5 and Thickness 0.5 the falls (the defaults' 459 steps, some 6.5 turns of the band's outer circle) left it 14 to 18 apart from where it was going, and at Viscosity 0.001 it took 2.5 to 5 times the falls to settle (10.12.2026, `scripts/laws/step_model.mjs`, which carries matter in orbit round one hole).
- Where gravity alone moves it, round one hole that neither spins nor moves, with no gas, no jets' field and Viscosity 0 (`orbitKind` gives `ORBIT_PLACED`), the main thread places each newborn of it at its age as it goes up (`placeOrbit`, in `send`), and the card carries none of its past. Its orbit, by the step's own law (the pull falling by Pull Falloff, relativity's term, Far Clock's pace), lies in a plane between two turning points it was born at one of; the far camera's time and the angle swept between them are a one-dimensional integral (64 cells on the angle the radius runs by, under which the integrand is smooth at a turning point), and it stands at an age even over its turn, the turn of its long axis even too where its orbit does not close (all but Newton's at Pull Falloff 2). What a horizon takes or Jet Length makes anew is born again in its band, so a slot of a class that has orbits that stay ends on one; where none stays (Pull Falloff 3 and up, where no circle is stable) a slot holds each orbit for as long as it lasts, at an age even over that span. It holds every orbit within the field (its plane leans off the swirl's equator by no more than its lift, and reaches no nearer the camera or the far end than that leaves it), and at Orbit Scatter 0 every circle of the band stays, since one that does not the card leaves only by its rounding. A class some of whose orbits stay, but less than `STAY_LEAST` (0.05) of its births, is carried by the card instead (below): a slot reaches one that stays only after a long run of those that do not, which the past then has to hold (`orbitTime` adds it).
- Its chances are its own, drawn from its number and the scene's seed; its colour, alpha and phase are those the scene made it with. Some 10 us a newborn once warm (45 us where an orbit's lifetime weighs its draw), placed a slice a frame of the past within a budget of the law's evaluations that the page sizes to some 8 ms by its clock, and the class's kind worked out the same way, an orbit traced at a time (`ORBIT_PENDING` until it is): the newborn go up in one send after the last slice, as one call places them, and no frame waits on the placing (docs/frame_cost.md, "The newborn's past"). A field grown at the same numbers finds the class's numbers kept.
- Elsewhere the card carries it (`ORBIT_CARRIED`): in the past, a slot of orbit holding a newborn of the flight stands until its own step among the past's (`ownBirth`, `orbitWaits` in `step_birth.ts`, told `u_orbitFrom` and `u_orbitSpan`), so the births are spread over the past as the stream spreads them, and the past is `ORBIT_SPANS` (1) of the class's longest time (`orbitSpan`): the longest of 1 024 births' own, each its turn between its turning points or the time it lasts until a horizon takes it or Jet Length makes it anew (a circle that does not stay, ln 2^24 e-folds of its going off), the turn of the circle at the band's outer edge, and 1 / (2 pi Viscosity) of those turns, the time Viscosity takes to wind it in. It is taken where it passes the falls. A frame's own step spreads none: what Orbit Birth hands to orbit there is born at once, the bytes the step wrote before.
- With a spin, a second hole, the gas (Collisions, Pressure) or the jets' field it keeps the falls (`ORBIT_WHOLE`).
- The field's past is the longest of the flight's, matter in orbit's and matter on the sheet's (`advance`, `frame.fieldOrbitPlaced`, `frame.fieldSheetPlaced`); where the fall places the flight, the card carries its span after it.

Matter on the sheet (Particles on Sheet, `sheetBorn` in `step_birth.ts`) is the same law in the main hole's equator, in the hole's radii (the decision of 10.12.2026, E13d): born evenly in radius over its band at Sheet Orbit of the circle's speed scattered by Orbit Scatter, moved by the pull, relativity's term and Far Clock's pace in the plane, taken at the well's bottom (the photon sphere at Well Width's share of the radius, `sheetBottom`) and made anew past `SHEET_ESCAPE` Disc Reaches. Born all at once it was not the stream either: before E13d a sheet share kept the falls.

- Where nothing but that pull moves it, Viscosity 0 round one hole that neither spins nor moves, the hole's own and not a star's surface in its stead (`sheetKind` gives `ORBIT_PLACED`), the main thread places each newborn of it at its age as it goes up (`placeSheet`, in `send`, before a slot of orbit), by matter in orbit's integrals in the plane, with no lift: an orbit that leaves the field leaves it only past the escape, which a turning point gives. A class whose staying share is above 0 and below `STAY_LEAST` (0.05) is carried instead, as matter in orbit is.
- Elsewhere the card carries it with its births spread over the past (`ORBIT_CARRIED`, `sheetSpan`, a slot of the sheet waiting by `orbitWaits` as a slot of orbit does), for `ORBIT_SPANS` of its longest time, Viscosity's turn included, which acts on it a far frame: 1 699 steps at the defaults (Viscosity 0.01), 16 990 at Viscosity 0.001, 8 829 at Pull Falloff 4 and 132 at Viscosity 1.
- With a spin or a second hole it keeps the falls (`ORBIT_WHOLE`): round a spin the step moves it by Kerr's law in the equator (`sheetFall`), whose orbit is E13e's, the Q = 0 case of Kerr's integrals, with the model's spin; a second hole's pull moves it too, and no orbit round two holes is an integral of one dimension, so the card carries it through the whole past, which E13b's crossings do not bound for matter that is bound.

Reads:

- `orbitKind(step)`, asked only as newborn go up, never by a frame that has none: it lays the numbers `placeOrbit` reads, and draws its 1 024 births where it places them or works out its span; `orbitSpan()`. The sheet's are `sheetKind(step)` and `sheetSpan()`, and the share that stays is found over a grid of what a birth is drawn from (`stayShare`), where a sample of births missed a share below 1 / 1 024.

Checked (10.12.2026, `scripts/laws/birth.mjs`, the step's model at its own pieces, 1 000 particles):

- Placed, against the model's past of 8 to 32 turns of the class's longest orbit with its births spread over it, by distance (six bins to a decade of r_s), by height and by how many go out and in (at more than 0.005 of their speed, which a circle of the model's pieces stays under): within 1.58, 1.45, 1.73 and 2.84 standard deviations of the two counts' noise at the defaults, the ring of tilted circles, a band across the last stable orbit at Scatter 0.1, and Pull Falloff 4 with Jet Length 4, where no orbit stays (the law: 3.5).
- Carried for `ORBIT_SPANS` of its longest time, against four times that: within 2.5 standard deviations in twelve scenes (Viscosity 0.001, 0.1 and 1, the defaults, Scatter 0.5 and 1, Thickness 1, the ring, Relativity and Far Clock 0, Orbit Radius 20, Pull Falloff 4, an unstable band at Scatter 0), where half that span left Pull Falloff 4 5.9 apart. Pull Falloff 12's span, 1.3 million steps, is past what the model runs.
- Its circle's speed is one law in the step and on the main thread (`circularSpeed`, a row of `scripts/mirrors/rows.mjs`).
- Matter on the sheet, placed against the model's past with its births spread over it (`stepSheet` in the model, the step's 24 pieces), by distance (eight bins to a decade of its radii) and by how many go out and in: within 1.64 standard deviations at the defaults' circles (1 000 particles, 3 000 steps), 1.83 on ellipses at Sheet Orbit 0.5, whose births the well takes until one stays, and 1.67 at Pull Falloff 4 with Orbit Scatter 0.1, where none stays (2 000 particles, 6 000 steps; at 1 000 particles and 3 000 steps the model's own past had not settled and two of its seeds stood 1.56 apart). Carried for `ORBIT_SPANS` against four times it, 1.49 at Viscosity 1 and 0.96 at Sheet Orbit 0.5; over six scenes the widest was 2.16.

### The flight runs either way

The flight's speed is Base Speed times Flight Direction less Scale Flight times the frame's pace through the powers of ten (Frame Size's change since the last step, a second), held within Base Speed's range, all worked out in `advance`.

- A step with no time in it, or one in which Frame Size moves by `METRES_CUT` powers or more (a film starting on the page, looping, seeking), is a cut and flies nothing, and the next is measured from where it left, so a jump never flings the field: Scale Flight's share of the flight drops out for that step alone, a push and its return.
- Below 0 a particle flies away from the camera: it is reborn once it passes the far end of the field (`s_farZ`), just in front of the camera, at a depth drawn within one step of its flight (`NEAREST_BIRTH` the least), so the field is the flight toward the camera run backward. A flight toward the camera draws no number for that depth, so its field is the one it always was.
- Gravity is not scaled by the flight, and the flows and matter in orbit do not fly, though a change of the flight pushes matter in orbit ("A change of the flight pushes everything at once").

### Space grows between the flight's matter

With Expansion away from 0 every particle of the flight is carried from the middle of the field, the point the camera circles, by the share space grew in the step (`expanded`), so its speed goes as its distance and from any particle the rest recede alike; what leaves the field (`expandedOut`) is made anew at every depth alike (`rebirth`), which keeps a space that grows evenly as full everywhere, and its light is stretched by its share of Far Redshift (`stretched`).

- Matter in orbit, on the sheet, in a shape or in a jet is bound and is not carried.
- Gated: at 0 the step does one comparison and draws no number.

### The jets' field is a GRMHD simulation's

With Magnetic Field SANE or MAD the step in space moves matter in orbit round the main hole by the flow that a general-relativistic MHD simulation of a hot, thick disc left round a hole of that spin (Dhruv et al. 2025, the KHARMA library; `public/jets/`, `jetHolds` in `step_jet.ts`). Nothing is made anew for a jet: it is the disc's own matter, where the simulation's flow carries it away.

- The table: for each kind (SANE, MAD) and spin (−0.94, −0.5, 0, +0.5, +0.94), 200 snapshots 25 r_g/c apart, each averaged round the axis onto 96 cells of ln r by 96 of θ, one grid for every model from 1.18 r_g, inside every horizon of the library, out to 1000 r_g (`scripts/jet_table/build.py`). `public/jets/` holds MAD's five and SANE's +0.5 and +0.94. SANE's other three are not fetched: by the operator's word of 09.12.2026, volumes of that size are not needed (docs/physics_plan.md, "Left as it is, with the reason").
- A cell holds σ = b²/ρ, the gas's speed (its mass flux over its density, as u = γv along r, θ and φ), the gas's energy at infinity over its rest mass, −u_t weighed by its mass, and for the lines the flux ψ, Ω_F and the field's pitch. The energy is −g_tν⟨ρu^ν⟩/⟨ρ⟩ in Kerr's metric, from the averages of the mass flux: the metric is the same all round the axis, so this is the mass's own mean of −u_t to the last digit (`check_energy.py` holds it against each cell's four-velocity). A number is a byte (the energy's step is 8·10⁻⁵ of the rest mass about −u_t = 1, where unbound starts), and a model's file 2.6 to 4.9 MB gzipped.
- `advance` runs the field's clock in r_g/c by the far camera's time (`fieldTime`) and picks the snapshot, and the two tables about the hole's spin along the disc's axis (`jetSpinPair`): between the library's spins it mixes them, and from 0.94 to 0.998 it carries the last two on (the operator's yes of 09.12.2026). No table stands in for another: a spin whose own table or its neighbour's the kind lacks is not covered, and there the field is off (`jet.on` 0). The snapshots run in a loop of 5 000 r_g/c.
- The field holds what the simulation's flow carries away, the operator's rule B of 09.12.2026: where σ > 1, the funnel, where the gas is frozen into the field and goes up it or into the hole; and below σ 1 the gas that leaves for good, unbound (−u_t ≥ 1) and moving out, the jet's sheath and the disc's wind. In a GRMHD flow that gas moves with the flow whatever its σ. What it holds it moves at the table's speed by the far camera's clock, in the hole's frame, about the disc's axis, with no pull, no turn of space and no Far Clock of its own: the simulation's speed has them in it. Its speed share is lowered by 3 (`LINE_PLACE`), so matter in orbit and a torn star's gas each stay what they were when it lets go.
- What is bound or falls in below σ 1 it holds nothing of: the gas lives by the disc's laws (Viscosity, Collisions, Pressure), and what the field let go keeps the speed it had.
- Unbound is the gas's own energy, −u_t, without its heat and its field's share (the Bernoulli number −h u_t and the field's energy flux), which the averages do not keep: the operator's yes of 09.12.2026, under the standing word of that day. It leaves out the hot gas of the funnel's wall and of the wind that its heat or field would carry out, most of it nearest the hole: in MAD 0.94's averages the field's share alone, taken as σ times the gas's energy, would hold 17% of the volume within 20 r_g below σ 1 where −u_t holds 4%, and 6% more from 20 to 200 r_g where −u_t holds 15%. Nature's law would need the snapshots fetched again with those sums, some 300 GB, and no frame time. By the operator's word of 09.12.2026 they are not fetched (docs/physics_plan.md, "Left as it is, with the reason").
- What it makes of a jet: the disc's gas reaches the field at the funnel's wall, and what is unbound there the sheath carries on, narrowing as the funnel does: gas followed through MAD 0.94's snapshots from 12 r_g and 50° from the axis reaches the table's edge, 1000 r_g, in 9 starts of 20, 5° to 11° from the axis, at 0.7 to 0.85 c over the way, and from 20 r_g and 30° in all 20, 1° to 13° from it (where σ alone let all of the first go at once, and the second 300 r_g out at the median, 5 of 20 reaching the edge). Seen from the side the jets are two beams some 10° wide each side of the axis; the gas the wall lets go, bound or falling in, flies on at the speed it had in four sprays about 50° from it.
- Past the table, 1000 r_g, what the field held goes on along a line of the jet's shape, z ∝ R^Jet Shape (1.7, the shape M87's jet keeps far out), with its speed along the line and round the axis (the operator's yes of 09.12.2026).
- Jet Loading is the matter on the field over its energy at the jet's base: a jet's Lorentz factor reaches 1 + 1 / Jet Loading at most, and the field holds none faster.
- Jet Length is where every kind of matter in orbit is made anew, the jets' and the disc's. Its end, 60 000 radii (`JET_LENGTH_MOST`), is where a float of the scene's place stops telling a move at light's speed in one 60 Hz frame at the default size to a hundredth.
- The simulation's disc is hot and thick (the operator's yes of 09.12.2026): a thin one, Orbit Thickness well under 1, stands where σ is below 1 and the gas is bound or falls in, and feeds no jets. The jet's core stays empty, as the simulation's floors leave it (the operator's yes of 09.12.2026).

Reads:

- `advance` hands the step `u_jet` (`fillJet`: on, the two spins' tables, their mix, the snapshot's layer, the table's reach in ln r, the most Lorentz factor, the jet's shape) and two textures on their units, each 96 × 96 × the tables × 201 snapshots, the first again after the last, so the loop is read across its seam: `u_jetField` (`jetField`), RGBA8, σ in red and the three speeds in green, blue and alpha; and `u_jetEnergy` (`jetEnergy`), R8, the gas's energy, which the step reads only below σ 1 where the gas moves out.
- The page reads a kind's five files in a worker the first time a frame names it (`readJetField` in `jet_load.ts`) and hands them to the scene (`setJetField`), and asks again for a kind it could not read when Magnetic Field next comes to it; a film's render reads them before its first frame (`film_render.ts`). The scene reads no network and the page's first script carries none of it.

Changes with it:

- The step's law is written twice, `jetHolds` in `step_jet.ts` and its twin in `jet_table.ts`, held together by the mirror row `jetHolds` (`pnpm test`; `lab.mjs mirrors jetHolds` on the card), whose made-up table puts inputs below σ 1 where the gas falls in, leaves bound and leaves unbound.
- A table built anew is held against its snapshot by `scripts/laws/jets.mjs`, at the points `build.py --points` writes into `jet_points.json`: its numbers, and where it holds the gas. Its energy's closed form is held against kharma.py's four-velocity by `scripts/jet_table/check_energy.py`. Sheet Marks lays its lines from the same table ("The field's lines are the step's law").

Checked:

- The table against its first snapshot at 54 points between cells (MAD +0.94): |log10 σ| off by 0.0072 decades at the median and 0.19 at most, the speed's parts by 0.032 c at most, −u_t by 0.0015 at the median and 6.5% of itself at most (where it is 1.38, 460 r_g out by the axis), ψ by 0.0058 of its scale. Over the seven tables' 378 points, rule B read off the table decides as on the snapshots' own numbers at the 377 a byte's step does not turn; the last stands 4·10⁻⁷ from −u_t = 1.
- The energy's closed form against kharma.py's own four-velocity, lowered cell by cell and weighed by the density round the axis (`check_energy.py`): 9.7·10⁻¹⁶ of it on a made-up snapshot round a hole of spin 0.9375, 2.0·10⁻¹⁵ on SANE 0's dump 5295.
- The mean of the first 40 snapshots (MAD, spin 0.9375): σ = 1 lies 57° from the axis at 10 r_g, 34° at 30, 21° at 100, 10° at 300 and 7° at 900, the gas there leaving at 0.38 c at 30 r_g, 0.64 c at 100, 0.81 c at 300 and 0.90 c at 900; the lines turn at Ω_F ≈ 0.17 c/r_g near the hole (`field.mjs`), half the horizon's 0.348. Below σ 1 the gas is unbound and leaves in a sheath round the funnel, some 45° from the axis at 20 r_g, 35° at 30 to 50, 25° at 80 to 120 and 15° to 25° at 200 to 300; between the sheath and the disc's body it leaves bound, and the disc's body falls in; at 800 r_g it leaves unbound at every angle (the commonest of 10 snapshots, in 10° bins, 2 to 800 r_g).
- `node scripts/measure.mjs` on 120 000 particles (MAD, spin 0.94, Orbit Thickness 1, Black Hole Size 0.5, Jet Length 600; two runs, 4 to 28 s after the field is born): the field holds 46 000 to 84 000 at a time, nearly all beyond 100 r_s, in the jets, and 8 300 to 24 000 of matter in orbit fly between 100 and 3 162 r_s, fewer as the jets fill. Master's law, σ alone, run in turn on the same scene, held 0 to 1 060, all within 100 r_s, while 52 000 to 63 000 flew there.

Gated:

- With Magnetic Field none, or before the kind's tables have come, the step makes one comparison and reads no texture, and nothing is sent. The textures are one texel each until a kind's tables first come, and keep them after (some 46 MB on the card for a kind's five spins, 37 of σ and the speed and 9 of the energy).

### A disc's gas is what its hole holds

Matter in orbit and a torn star's debris count as a disc's gas only while the nearer hole holds them (`boundTo` in `step_laws.ts`): while their energy per mass is under 1, what they would have at rest infinitely far. What flies off for good, a jet's matter the field let go or a torn star's that escapes, takes no heat of a disc (Orbit Heat) and is no part of the gas's census or its push.

- The energy is αγ, the lapse times the Lorentz factor beside space as it turns (`energySq`, which Far Clock's rate is worked out from: (αγ)² = (1 − r_s/r)(1 + u_t²) + u_r²), and round a spinning hole Kerr's E (`kerrHeld`), which is that and the turn of space times the angular momentum about the spin, ωL.

Checked:

- `scripts/laws/jets.mjs` reads `boundTo` out of the step's text: (αγ)² is 8/9 on the last stable orbit, every circular orbit is bound, and straight out the energy is 1 at the escape speed, bound at 0.99 of it and not at 1.01.
- At 2 r_s, going round at 0.85 c by its own clock, a body is bound round a hole of no spin, bound going against a spin of 0.9 (0.836) and not going with it (1.014); a jet's matter at 0.5 c at 100 r_g is not.

### One step: 3D off is the camera at rest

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

### The camera in 3D

Each particle is seen through two poses of the camera (`cameraPose` in `src/lib/camera_pose.ts`: its circle round the hole, then its move, its head and its roll): the frame before's where its stroke starts, this frame's where it ends, and a turn of more than `cameraCutTurn` in a frame, or a move past `cameraCutShift`, starts the trails afresh.

- Its brightness is judged by its own move, both ends seen through this frame's pose (`own`), so a camera that turns streaks the trails and lights nothing.
- The circle places things in the scene; only the pose sees them.

## 3D's places and sky

The holes, the pair's centre, the blast and a swallowed star's flare are places of the scene: `advance` projects each (`look`), draws the holes at their apparent size (`holeScale`), and whatever is laid on the screen reads where they are seen.

- Two holes at different depths are seen through each other (`u_pairDepth`, `companionBend`): the nearer bends the light of the farther, and its shadow hides the farther one's ring.
- Spin Tilt and Spin Axis are seen straight on, so in 3D the axis stands in the scene: the shadow, the lens and the ring see it turned by the camera, the particles and the orbiting stars feel it as it stands.
- The orbiting stars and the flows are places of the scene that their vertex shaders turn with the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`).
- The sky is read where the bent ray points, through the camera's turn (`u_turnRight`, `u_turnDown`, `u_turnAhead`, no turn with 3D off): the stars and the nebula on a sphere round the camera (`sphereStar`, `nebulaSphere`), even in every direction, the Lensed Grid on the faces of a box (`skyFace`). The tint of the particles takes the line of flight from the same turn (`u_flight`).
- The sheet is a surface of the scene, the main hole's equator (`equator` in `advance`) lifted along the way it faces by the depth of the well, so the well's bottom stands at the hole, seen through the camera's own pose as the particles are (`laySheet`): from the side, from below, near and moving, with nothing held back. With 3D off it is seen through the camera at rest turned about the hole by Sheet Tilt (`tiltedPose`), so the hole stays where the field sees it.

## What stands in front of the holes

### Sides

`advance` hands the step the nearer hole's distance from the camera (`frontAway`, 0 with no hole and with a hole behind the camera), and each end of a stroke takes its side by its own depth: a stroke whose start is nearer than that writes its opacity below 0, and one whose ends are on two sides names where along it it crosses, which the stroke fragment shader cuts it at (`stroke` in `step_stroke.ts`, `v_cut`).

- Something between two holes is behind the nearer alone, and is the lens's only where that hole's lens reaches it on the picture (`frontReach`, `frontLetGo`, each hole's own distance in `holeFront`, `companionFront`), since the layer behind is read through both lenses and would bend the farther hole's own matter by its own lens.

### The band

The boundary is a band, not a plane: over Front Depth (`frontDepth`) behind the hole the share seen through the lens grows as a thin lens's bend does, raised to Front Curve, and what is seen within a shadow there, a spinning hole's outline read from its texture, is the lens's (`BEHIND_GLSL`, one text for the step and the line shaders).

- A particle of the field or a flow goes wholly to one side past a share of its own (`ownShare`), a trace or a lattice line into both layers at their shares, each end at its own.

### The image

The layer behind is read as sky infinitely far away, which is nowhere near where light from matter near a hole arrives from. With Ray Image (`rayImage`, 1 the real thing) what stands within Image Reach of a hole by the true distance (`rayReach`, let go over Front Let Go times it) is drawn in front whole, whatever its depth, at its primary image.

- A point r from a Schwarzschild hole, at the angle psi from the direction hole to camera, is seen by the null geodesic through it, u'' + u = 1.5 u^2 with u = r_s / r, which reaches a far camera with an impact parameter b(r, psi): the point stands b from the hole's centre on the picture, on its own side, and the shadow's edge is b = sqrt(27) / 2 r_s.
- `src/lib/ray_image.ts` finds b in closed form (Carlson's R_F above the photon sphere's impact parameter, a sum for the rays that fall) and tabulates what the lens adds to the straight projection r sin(psi) as a multiple of the weak field's closed form, K / (2 (b0 + sqrt(b0^2 + K))) with K = 2 r r_s (1 - cos psi)^2, over sqrt(r_s / r) and psi: 1 far away, 1.58 at most, so the table has no far edge and goes over into the thin lens by itself.
- `rayShift` in `BEHIND_GLSL` reads it (unit 20, 32-bit floats, sent before the step the first time it is needed) and moves an end outward along the line on the picture from the hole's centre through its straight projection, the place and the angle taken from the end's place on the picture and its depth (`fromHole`), so the step and every line shader read one text.
- The camera is the 3D camera's own: the bent ray leaves a camera D away having already turned by what the lens adds over D, so the sum is read a second time that much farther round, from a first guess by the weak lens of a camera at D, and a secant's step gives the place (within 0.01 of a shadow's radius of the ray found directly for a ring 4 radii out seen from 23 radii, 0.08 from 9).
- A spinning hole takes the same table in the measure of its own outline (`shadowToward`); an end within reach of either of two holes is moved by both.
- What passes straight behind a hole sweeps round its ring, and a stroke whose two ends the rays move more than a sixth of a turn apart is not drawn (`rayTorn`), since a straight stroke between them would cross the shadow.
- The rays do not move what a shape holds (its places are laid on the screen), what lives on the sheet or the lattice (diagrams, the lattice bent by its own law).
- It is light bent by the hole: `advance` gates it by the lens and scales it by Lens Formed (`lensingFormed`).

Checked:

- `pnpm test` holds `rayImpact` against rays integrated directly, u'' + u = 1.5 u^2 stepped from the camera, to 0.03% of b at sixteen points from 1.05 to 50 Schwarzschild radii, and the table as the card reads it to 0.05% of b over 20 000 points.

### One draw for both layers

The renderer binds the scene texture and the front scene texture side by side (`sceneBoth`) and fades and stamps both in one draw each: the stroke fragment shader writes two targets, a stroke into the one its vertex shader names (`v_front`) and nothing into the other, which the light added leaves as it was.

- The orbit, lattice and flow vertex shaders take their side from their own depth (`SIDE_GLSL`, `u_side`) and are drawn once into the two layers of lines (`linesBoth`).

Changes with it:

- A new thing drawn in strokes goes through the same fragment shaders (matter's or a line's), names its side and, when it is matter of the scene, takes its ends' places from `sideOf`; drawing a buffer once for each side costs the vertex work twice, which was 13% to 28% of the frame rate with the orbiting stars, 200 000 particles or the flows on.

### The composite

The pass reads the front layers where the pixel is (`layerPoint(frag)`), not along the bent ray, after the shadows, the lenses and the rings, behind `u_front`.

- The camera's zoom, jolt, lens fringe, exposure and the film act on them, the holes' absorption and bends do not, and the matter front slides them by Front Waves (`u_front_waves`, what it slid the bent ray by, `waveMoved`); a gravitational wave slides nothing ("Every gravitational wave"); the light in front is added to the rest in linear light, and the lines in front are kept as the brighter of two with it.
- When the front ends the front scene texture stays bound and fades with the scene's until it is dark (`frontLeft`), and is read until then.
- The sheet keeps a piece nearer than the holes uncleared (`v_front`).

## The lens

The Ray Traced lens (`u_trace_camera`) is the one effect that works every pixel (`traceSweep`). It is the scene's one lens, and it sees through the scene's one camera (D2, 09.12.2026).

- **The camera is the scene's.** The hole stands as far from it as the frame draws it: the field's r_s is the shadow's flat radius over `SHADOW_RADII`, so the hole is that many focal lengths of r_s away along the camera's axis, farther by the slant of its direction off the axis (`cameraAt` in `src/lib/lens_trace.ts`, in `advance`): 28.9 r_s round the default hole (Size 8%, a 1920 × 1080 frame, the focal length half the long side), 7.7 at Size 30%, nearer as the 3D camera moves in, never nearer than 2 (`CLOSEST_CAMERA`). Zoom is a longer lens of the frame and moves nothing.
- **Its picture is the camera's perspective, the sky's** (`skyRay`, its centre and focal length `u_skyLens`). The composite measures a pixel from the hole on the plane square to the hole's direction (`seenFromHole`, the frame `u_holeAhead`, `u_holeRight`, `u_holeDown` the renderer works out once a frame): a direction theta from the hole lies F tan(theta) from it there, the picture itself for a hole in the frame's middle, and an ellipse stretched away from the middle for one off it, as a perspective camera draws a sphere. The shadow, its oval, the ring, the Horizon Grid, the traced disc and a planet or a neutron star in the hole's stead are all measured there. The plane holds no direction 90 degrees or more from the hole, so there the sweep takes a pixel's angle from the hole from its ray itself, 0 to pi, as a sine and a cosine of lengths (`holeAngle`): taken from the plane, a pixel past 90 degrees was bent as if its ray stood at 90, which drew a kink across the sky wherever the frame reached that far from a hole off its axis (D6 found it, 10.12.2026).
- **The bent ray is read back through the same camera** (`cameraPoint`): its direction, at Lens Formed's share of the bend, is where the layers and the sky are read. A ray that comes from 90 degrees or more off the camera's axis has no place on the picture: the layers read nothing there, and the stars, the nebula and the Lensed Grid are read along the ray itself (`lensBehind`, `bentRay` in `composite_sky.ts`). Round the default hole that is the band within some 1.2 shadow radii of the shadow, where the higher images lie.
- **The shadow is where a static camera there sees it**: F tan(asin(`SHADOW_RADII` u sqrt(1 - u))) at u = r_s over the camera's distance (`shadowSeen`), smaller than the projection of `SHADOW_RADII` r_s by 1.4% round the default hole (85.2 pixels for 86.4), 1.7% at Size 30%, 0.06% at Size 0.3%. `composite.horizon` is that shadow, and `holeProjected` the projection, the hole's mass over its distance, which the Einstein rings go by.
- **The ring is worked out, not set**: the inward ray that comes out straight behind the hole (`ringRatio`, in the seen shadow's radii), 3.34 round the default hole, 2.09 at Size 30%, 6.19 at Size 2%. `measure()` reports it (`lens.einstein`) with the camera's distance (`lens.camera`) and the seen shadow (`lens.shadow`), and a film reads it as `einsteinRadius`. Lens on/off (`lensingEnabled`) is the lens's switch.

- A spinning hole (`u_spin_a` above 0) takes the Kerr ray (`kerrRay`, or `kerrRayFrom` where the sines and cosines are at hand, in `src/lib/kerr_glsl.ts`; its reference is `src/lib/kerr_trace.ts`), and its shadow and ring follow the outline `updateShadowShape` works out when spin, tilt or the camera change.
- The Horizon Grid (`u_horizonGrid_light`) follows the rays of the shadow back to the horizon (`kerrHorizonFrom`, three rays a pixel there, for the width of its lines).
- The horizon turns at Omega_H = a / (2 r+) a unit of the hole's own time M, which runs by the world's light: c / (r_s / 2) of it a second (`holeTime` in `units.ts`), 77.9 round the default hole, the second hole's by its own r_s. Horizon Pace is its multiple, 1 the real thing; its default, 0.2, keeps the default grid's turn to a quarter of its meridians' spacing a 60 Hz frame at any spin (the spec's comment).
- The GPU's `asin`, `acos` and `atan` are short polynomials under Direct3D, good to 0.00007 and no better near 0 (`asin(0)` comes back 0.0000675). The lens takes none of them, nor the GPU's `sin` and `cos`, for what a ray's path is built on: the sweep's roots (`traceRoots`, which the traced disc's `discRadii` takes too) and the Kerr ray are built on `kerrAtan`, `kerrSin` and `kerrCos` (`kerr_glsl.ts`), series good to a float's last digits. A near-equal difference (the ray's remaining fall) comes from an identity, never by subtracting.

Changes with it:

- A change to `traceSweep` in the shader goes into `traceSweep` of `lens_trace.ts`, and one to `kerrRayFrom` into `kerr_trace.ts`: the mirrors `traceSweep` and `kerrRay` hold each pair together (`pnpm test`). How the shader takes the roots (`traceRoots`) and the ray's angle (as its sine and cosine, from the pixel's lengths) is the card's alone: `lens_trace.ts` takes the same roots from the angle `2 asin(b_c / b)` in doubles. A card's `sin` and `cos` are good to some 1e-7 whatever the angle, which is 0.36% of the 2.65e-5 rad a ray just outside the shadow leaves at from 100 000 r_s, and near the photon sphere's b moved the sweep 0.03 rad there: no angle of the lens goes through them.

Checked:

- `pnpm test` (`scripts/laws/rays.mjs`, the scene run on a stand-in for the graphics context) holds the camera `advance` hands the lens to the frame's distance to 1e-12, and the shadow it hands to the edge the ray followed directly from there draws, within a pixel, at Size 30%, 8%, 8% with the 3D camera 6 radii nearer, 2% and 0.3%, where it is the projection of `SHADOW_RADII` r_s to 0.06%.
- `pnpm test` holds the lens's sweep (`traceSweep`) against the ray followed directly to a millionth of it, and the Kerr ray of `kerr_trace.ts` against Kerr's own, stepped in Mino time, to a millionth of a radian: ten rays of a hole of spin 0.9, two of them within 1% of the shadow's edge, and two that the code steps. At spin 0 the outline is a circle of sqrt(27) / 2 Schwarzschild radii.
- A ray aimed through the spin's axis has lambda 0, which the code holds a millionth off it (`ELL_FLOOR`): within 1% of the shadow's edge its direction then stands up to 1e-4 radians from the true one.
- The shader's own texts, read in Node (`scripts/mirrors/glsl_run.mjs`), say what their twins say to a millionth. Worked out as a card under Direct3D does, in 32-bit floats, the Kerr ray stays within 0.0000013 of its reference's direction, and the sweep within 0.0000012 rad of its own for a camera from 2 to 100 000 Schwarzschild radii away (a hole as large as the frame to a speck); on the machine's card itself (`node scripts/lab.mjs mirrors`) the sweep stays within 0.0000013 and the traced disc's crossings within 0.0000011 / r_s, a four-thousandth of a radius at the disc's edge. The mirror `traceSweep` holds the sweep to 0.0001 rad and `discRadii` the crossings to 0.00001 / r_s.
- While the roots took `2 asin(b_c / b)` from the card (before B9, 08.12.2026), its arcsine's 0.0000675 was the whole of a far ray's angle: ten shadow radii from the hole the sweep was 0.0009 rad off whatever the camera's distance, which moved the sky seen there by 0.1 shadow radii from a camera some 400 r_s away and by a whole one from 3000, warped in rings, and a ray facing away from a camera 100 000 radii out swept 1.06 rad where the law gives 0.54.

### The White Hole

The White Hole (`u_whiteHole`, its colour `u_whiteColor`) lights the shadow instead of blacking it.

- The composite's shadow block multiplies the colour by `besideHole` (0 inside the shadow), and adds the surface's light where `besideHole` is 0, weighted by the second hole's shadow (`besideCompanion`) and darkened by the horizon grid's lines (`gridShade`, the same `horizonLines` that paint a black hole's grid, so the lines are lensed the same way).
- At 0 the shadow stays black and the grid light is added as it was; the shadow's edge, the lens and the photon ring do not change.
- The surface is the shadow itself, so it needs one (`horizon` above 0), and the field's laws are untouched: a white hole's matter is a flow told to leave (knobs.md, section 4).

### A blast lights its dust when its light gets there

A blast's dust is a sheet square to the line of sight, Dust Depth radii from the blast toward the camera (F11, 10.12.2026): where the dust lies is the scene's choice, and the light on it is nature's.

- **The grain a pixel shows** is where the pixel's ray meets the sheet (`echoGrain` in `src/lib/blast_echo.ts`): its place, its distance r from the blast and tau, how much later than the blast's own light its light reaches the camera. With straight light (no hole, or the lens off) tau = |P| + |C - P| - |C|: the grains seen lit at one moment lie on an ellipsoid round the blast and the camera, the paraboloid R² = (ct)² + 2ctz of a far camera. The camera is the lens's (`cameraAt`), 28.9 r_s from the default hole, so the echo there is the ellipsoid: dust in the blast's plane at the frame's edge is seen lit some 40% later than the flat front says.
- **Round the hole the blast stands at** the ray is followed from the camera in its own plane, at most 32 RK4 steps round the hole of at most 0.3 rad, some 11 a pixel (no more than the angle it has turned from the blast's direction near the camera, and never more than halfway out to infinity as it leaves the hole), its time the chords of its steps plus what light's clock adds past a chord, 1 / (b u (1 - u)) - b u / (1 + sqrt(1 + b² u³)), which stays small where u does. tau is that time less the radial light's from r to the camera, (D - r) + ln((D - 1) / (r - 1)) in r_s: the blast's own radial legs share their start, so how deep in the well its light sets out cancels. A planet lighter than the hole bends the light by its own mass: the same ray in its own r_s (`traceU`).
- **Both fronts reach the grain's distance plus their share of the delay**: the light front is seen at the grain while its radius is r + tau, the matter front, which clears and lights the dust, while its radius is r + (Matter Speed) tau; both grow at one pace from the blast.
- **The light a grain gets is the blast's as far out as the grain stands.** The front fades by Front Fade and the echo by Echo Fade over the front's run to r, and the matter's flare by the share of its reach spent at r, however late the camera sees the grain: dust behind the blast lights only once its light has come back past it, first as an Einstein ring of the dust straight behind the hole, as bright as the light that reached it.
- **It is a variant of the composite** (`BLAST_ECHO`, bit 4 of the variants beside the traced disc's and the neutron star's), drawn while `advance` says a grain on the frame may still be seen lit (`composite.echo`): the light the nearest grain got shows in 8 bits, and the front's seen run is short of the frame corner's grain (three times its distance, and round a hole what the bend may add) plus what the echo holds after the front. Without it, as round a pair, whose blast stands between the two holes (F13), the dust is read on the lensed sky by its distance from the blast, with no delay.
- **A cloud of some thickness** would light at each grain's own depth: its depth varied by the dust's own noise, a march along the ray to where it meets that surface, or a volume whose echo is summed along each ray. Neither is built.

Checked:

- `pnpm test` holds `echoGrain` against its twins (`scripts/mirrors/rows.mjs`): with straight light against the closed form, within 0.0000008 in a card's floats; round a hole against the ray followed in 63 000 even steps of the plain clock, the grain's place and seen light-time within 0.76% in doubles and in a card's floats, for cameras 29, 77 and 770 r_s off and a planet of a thousandth of the hole's mass, sheets 190 and 5 radii behind the blast, at it and 5 in front, pixels from 1.05 of the shadow's angle to the frame's corner. At most 0.1 rad and 64 steps held 0.17%, and cost the composite twice what 0.3 and 32 do (`docs/frame_cost.md`).

## A planet in the hole's stead

A body of the scene, not a shape over the frame. With Planet (`planet`) above 0 the composite pass draws a ball at the hole (`planetBody`, gated by `u_planet_light`), after the lens, the shadows and the rings and before the front layers, so it hides what is behind it and what stands in front in 3D is laid over it.

Checked:

- It costs the default scene nothing measurable: one gated call in the pass (bench: within noise of master).

Its laws:

### Its own mass, the hole's unit

The shadow is still there under it, so Black Hole Size stays the unit of every place and radius; the planet is Planet Surface of those radii (`planetAt` in `advance`) and Planet Mass of the hole's mass (`bodyMass` in `src/lib/hole_stead.ts`, which holds this arithmetic: 1 for a hole and for a neutron star), which its pull, its lens and its well go by. At 0 it bends nothing and pulls nothing, which is what a planet beside a hole its size does.

- **The pull.** The step is handed the share (`s_holeMass`, held above `LEAST_MASS`, a floor against a division), and the main body's laws take the radius of the shadow a hole that heavy casts (`heavy` in `stepSpace` and `orbitBirth`; the sheet's pull, the gas's turn and the magnetic field's the same way): Newton's pull with relativity's term, the far camera's clock, the turn of space. The speed of light stays the world's (`lightIn`) and a second hole keeps its own pull.
- **The light.** The climb out of the well (`climbed`) and a disc's heat (`discHeat`) take `heavy` too (`s_holeMass` in `stepSheet`, whose unit is the hole's radius): near a lighter planet the field keeps more of its light and reddens less, nothing at 0, and matter in orbit has the heat of a disc round that mass, in doublings of that disc's own hottest ring, which lies at 49/36 of its last stable orbit, deep inside a planet. So round a light planet a disc is cool and dim at the surface, and with no mass it is black: gas that falls into no well turns nothing into heat.
- **The stars and the flows.** `stepOrbiters` takes the share (`mass`): the pull, the clock, the light a star keeps, the spin's field as its square, and a star is made at the speed its orbit has round that mass, slower by the share's root. A flow under Gravity Pace turns by it.
- **The lens.** The Ray Traced lens follows the rays of that mass through the same camera: `u_trace_camera` is the camera's distance in the body's own Schwarzschild radii (`lensU`) and the scale stays the hole's. The Einstein radius, which the absorption and the front's reach go by, is the ring those rays draw (`massEinstein`), narrower by the share's root from far away; at 0 there is no lens. The hole's own ring goes on giving the lens its length, so a second hole keeps its lens.
- **The image and the grid.** Ray Image moves matter by the share of what the hole's would (the weak field's law, exact at 0 and at 1), and the Lensed Grid's own pull goes by the share.
- **The well.** The sheet is laid with Well Width times the share (`wellWidth`, held above `LEAST_WELL`): the well of a hole that many times smaller, which is the well of that mass in slowed time and in curved space alike, its depth at its own throat kept; the planet's surface and its body are told in that throat's radii.
- Its surface takes what reaches it, as a horizon does (`captureReach`: the field's capture and the orbiting stars'), and the sheet takes it as a star's surface (`wellStar`), cuts what lies inside it (`u_body` in the grid vertex shader, `outsideThroats`) and clears round its rim (`drawnAtHole` in the renderer); the sheet nearer its camera than the planet's middle passes in front of it (`sheetFront`).

Changes with it:

- A new thing that clears round the main shadow clears round `drawnAtHole`.
- A new law of the main body that goes by its mass takes `heavy` in the step and `bodyMass` in `advance`; `s_holeRadius` and `horizon` are the unit of length.
- Still the hole's under a lighter planet: the photon ring (hidden under it), the traced disc (drawn only at the whole mass, since its radii and its map are the hole's), the planet's own face, drawn unbent, and the light on the sheet and Sheet Marks, which were not looked at.
- Ray Image's share is one number for both holes: beside a second hole it stays whole, and a lighter planet's matter is then moved as a hole's would be. The list of bodies (G2 of `docs/physics_plan.md`) gives each its own.

Checked:

- `pnpm test` (`scripts/laws/bodies.mjs`, the scene run in Node by `stand_in.mjs`): at Planet Mass 0 `advance` hands the composite an Einstein radius of 0, which gates its lens, no camera for the rays, no pull of the Lensed Grid and no Ray Image; at 1 the same numbers as for a hole.
- At Planet Mass 0.5, 0.25 and 0.04 the camera handed is that share of the hole's, and the ray aimed at the ring handed comes out straight behind the planet to 6e-8 radians; from 1000 r_s the ring is the hole's by the share's root to 1.3%. A ray 50 r_s from a quarter of the mass is bent 0.244 as far as by the hole.
- The well's depth is the slowing of time by that mass to 2e-9 at five places, and under no mass 5e-5 of a hole's depth at its edge. Round a quarter of the mass a star keeps its orbit and takes 2.016 times as long over it; at no mass it flies straight to 1e-11 r_s.
- On the card (`lab.mjs step --records`): two particles in orbit 3 and 6 radii from a planet of a quarter of the mass write the shift a quarter of the mass's climb and disc heat give, -1.655155 and -2.348653 doublings, the law's to 3e-7 (the hole's would be -0.446 and -1.004). `step_pair.mjs same` against the step with the mass written as 1: the same bytes with no planet, at the defaults, at 200 000 particles and with all of them in orbit at Orbit Heat 1.
- Seen, the 3D camera straight on, the planet 1.5 radii across: at Planet Mass 1 the Lensed Grid bends round it and the field (Inertia 1) swirls into it; at 0 the grid stands straight behind it and the field flies straight past.

### It stands in the scene

`turnPlanet` (`src/lib/planet_turn.ts`) is a few numbers a frame: the planet's own turn (its map's place at the middle for the rest camera, its roll, Spin run up on the scene's clock), taken through the pose's turn (`composite.turn`) and the viewer's tilt into one turn from the camera to the map, the sun the other way, and the map's u at the place facing the camera.

### Its map is handed over

The scene reads no network: `public/maps/earth.jpg` is read by the page the first time a planet shows (`readPlanetMap` in `particle_canvas.tsx`) and by a film's render before its first frame, and given to `scene.setPlanetMap`, which keeps it for a rebuilt renderer.

- The pass reads it in uniform control flow, twice, the longitude cut once on the far meridian and once on the near and each read blended out at its cut, since GLSL ES 1.00 under WebGL2 has neither derivatives nor `textureGrad` and a read across a cut takes the smallest level (a dark line from a pole to the rim).

Reads:

- Unit 13, mipmapped, wrapping in longitude.

## A neutron star in the hole's stead

A body with the hole's mass and a surface. With Neutron Star (`neutronStar`) above 0 the composite pass draws it at the hole where a planet is drawn (`neutronStar`, gated by `u_neutron_light`), and Star Surface (`neutronSurface`) is where its rim is seen, in shadow radii, with or without the ball. The lens round it is its own: a ray that passes its rim is bent as round a hole.

### Its surface lies inside the rim seen, and takes what reaches it

The rim is the ray that grazes the surface, seen R / sqrt(1 - r_s / R) from the centre, so the surface lies nearer: `surfaceDepth` (`ray_image.ts`) gives r_s / R from the rim's place, the root of a cubic. Star Surface 1 is a surface on the photon sphere, sqrt(2) one 3 Schwarzschild radii out.

- `advance` takes the field and the orbiting stars at the sphere of that radius (`starAt`), and the title's dust at the circle the rim is seen at (`starSeen`, in `captureReach`). A surface counts from 1, the sheet's rule, and a star that is drawn is as wide as the shadow at least.

Changes with it:

- The cubic stands a second time in the sheet's well (`sheetSlow` in `space_grid.ts` and its GLSL); no check holds the two together yet (G8 of `docs/physics_plan.md`).

### Its face is bent by its own gravity

A pixel b from the star's middle shows the place psi round the star where a point of a sphere of its radius is seen b from the centre, b(R, psi): the law Ray Image draws matter by, read from its table (`neutronSeen` in `composite_bodies.ts`), so matter that lands on the star is drawn on its surface.

- From the middle to the rim b only grows, so the place is found by halving: `NEUTRON_HALVINGS` reads of the table for a pixel of the star. The rim's ray leaves the surface `surfaceEdge` round the star (`u_neutronBend_edge`), past the quarter turn a flat ball ends at.
- The surface's heat and light are read at that place. The light leaves the surface at the angle whose sine is b / b_rim exactly, so its cosine is the flat ball's own `n.z`; its way along the surface toward the camera is that sine over sin(psi) (`lean`), which the turn's shift reads.
- Surface Bend (`neutronBend`) is the share of the depth drawn (`composite.neutronDepth`), which the climb's reddening goes by too; the rim stays where Star Surface puts it, and 0 is the flat ball, unreddened.
- Nearer the photon sphere than 1.76 Schwarzschild radii the rays wind round the star and show it again: that is held at the half turn the table ends at, the far point seen as a ring at the rim.

Reads:

- Unit 20, Ray Image's table, sent the first time the step or the star needs it (`sendRayImage`).

Changes with it:

- A change to `neutronSeen` meets the mirror `neutronSeen`: the pass's function read with the table as the renderer sends it, in 32-bit floats, against `rayImpact` (`pnpm test`, and `lab.mjs mirrors` on the card).

Checked:

- `pnpm test` (`scripts/laws/rays.mjs`): at Star Surface sqrt(2) the surface is 3 r_s out and is seen 119.07 degrees round (the grazing ray followed directly: 119.06), 74.3% of it, its poles at 0.9433 of the rim, both inside the picture.
- The mirror `neutronSeen` (`scripts/mirrors/rows.mjs`): the pass's own function, reading the table, finds the place `rayImpact` shows at each of 117 places of three surfaces to 0.0013 in doubles (0.07 degrees), and as a card rounds: the model of `pnpm test` and the RTX 3070 itself (`lab.mjs mirrors`) give that same number. The table is 32-bit floats: in half floats the place near the rim, where the image barely moves as the place goes round, was 0.0129 off on the card at 0.9997 of the rim, where the model gave 0.0054. `rayImpact` is held against the ray followed directly in `rays.mjs`.
- `scripts/laws/bodies.mjs`: at Star Surface 1.4 `advance` hands the step a sphere 1.1392 shadow radii out to take matter at (2.96 r_s, against the horizon's 1.05 before), with 3D on and off, with or without the ball, and the composite the depth 0.3379 and an edge 119.7 degrees round.
- Seen, the 3D camera straight on: at Surface Bend 1 the face within a fifth of the rim is the flat ball's shrunk 0.815 times (the law: sqrt(1 - r_s / R), 0.8137 at Star Surface 1.4; the two pictures correlate 0.978 there), and its far side shows at the rim. Matter born in orbit, with no ball and no lens, ends 1.772 radii from the middle, the surface's 1.77: where the ring's light is half its own, the mean of 36 sectors.
- A frame's cost: the bent face adds 11 to 35 microseconds to the composite at 1920×1080 (`docs/frame_cost.md`, "A planet's and a neutron star's mass").

Gated:

- With no star, or at Surface Bend 0, nothing of it runs: one comparison in the star's own branch.

### Its surface is as hot as its field lets heat out

Heat leaves the core through the crust along the magnetic field far more easily than across it, so a place is as hot as the field stands upright there (Greenstein and Hartke): T^4 = T_pole^4 (cos^2 Theta + chi sin^2 Theta), Theta the field's angle to the normal and chi = Cap Contrast^-4 (`neutronHeat` in `composite_bodies.ts`, `surfaceHeat` in `star_surface.ts`).

- The dipole stands Magnetic Tilt from the spin's axis, its north pole `u_neutronMagnet`. In flat space its field leans from the normal by tan Theta = tan theta / 2, theta the magnetic colatitude; the star's own gravity leans it G / F times that (Wasserman and Shapiro: `dipoleLean`, 1.10 at 3 r_s), at the surface's true depth whatever Surface Bend draws.
- Field Twist twists it as the star's magnetosphere holds it ("Its dipole's loops", below): the field at the surface is that solution's, B_r = −∂_μΨ, B_θ = α ∂_uΨ / sin θ, B_φ = I(Ψ) / (α sin θ) at u = 1, and Theta is its angle to the normal, B_φ included. The currents swell the field, so it leaves the surface nearer upright than the dipole's and the caps widen: round Star Surface 1.6's star at its largest twist, 0.96 rad, the heat is halfway (in T^4) between the pole's and the equator's 67.2 degrees from the pole instead of 61.5, and 60 degrees out it is 6% hotter.
- The pass reads Theta as the field's lean, L = (tan Theta / (tan theta / 2))^2, from a table of 128 cells of |cos theta| (`u_neutronLean`, a texel a cell: the lean at its start and the step to its end, read at the texel's middle with no filtering), one read a pixel of the star. The scene fills it when the star's depth or twist moves (`updateStarLean`, `fillSurfaceLean` in `magnetosphere.ts`): untwisted, and while a twisted star waits for its magnetosphere's table, it is (G / F)^2 everywhere, the dipole's closed form; twisted, the field filled from the table, its slope in u at the surface read through the table's last five nodes of w by Lagrange's polynomial in u (the table's own cubic in w, which bends with u(w), reads it some 0.6% off there).
- So the magnetic poles are Pole Heat and the magnetic equator Cap Contrast times cooler, the heat falling mostly within some 30 degrees of the equator.
- Hot Spot sets the heat round the magnetic north pole, whole to half of Spot Size and gone at it: where a magnetar's twisted currents come back down into the crust.

Reads:

- Unit 24, the table of the field's lean (`neutronLean` in `texture_units.ts`), 128 × 1 texels of two 32-bit floats, sent when its version moves and again after a seek (`sendNeutronLean`).

Changes with it:

- The dipole's field lines (Sheet Marks) are to stand on these caps: one axis, `starFrame` (`star_surface.ts`), for both, and one field: the loops leave the surface at the angle the heat is read by.
- `neutronHeat` and `surfaceHeat` are held together by the mirrors `neutronHeat` and `neutronLight`, each reading the star's table as the renderer sends it.

Checked:

- `pnpm test` (`scripts/laws/bodies.mjs`): the pole is Cap Contrast times the equator's heat at 2 and 3.5; at 20, 45 and 70 degrees from the pole the heat is the law's for the field Wasserman and Shapiro's two parts give at R = 3 r_s, to 1e-13; those parts are flat space's 1000 r_s out to 0.1%; a spot five times the pole's is five times at its middle and the cap's past its edge.
- `scripts/laws/field.mjs`: at Field Twist 0 the table handed is (G / F)^2 at every point with no step, and the heat is the closed form's to the last bit at nine places; between the magnetosphere's nodes (r_s / R 0.3415, twists 0.3, 0.6, 0.85 and its largest, 0.9475) the angle the heat reads, at 43 cosines between the table's points each, is the solver's within 1.4e-5 rad (the law: 1e-4), the heat within 5.0e-5 of the solved field's, where the twist moves the angle by up to 0.15 rad; a twisted star's table is the dipole's till the magnetosphere's comes, then the twisted field's, and a seek back to a copy from before it came takes the twisted field again. Over every depth of the table and between them, at half, nine tenths and all of the largest twist, the table holds the lean between its points within 5.3e-5 of itself and the heat within 2.1e-5.
- The mirrors in doubles to 8.3e-9 (`neutronHeat`, 396 places) and 3.3e-8 (`neutronLight`, 486), as `pnpm test`'s model of a card rounds to 6.4e-8 and 5.4e-6, and on the card itself (`lab.mjs mirrors`) to 8.2e-8 and 4.8e-6.

### Its light is a black body's, reddened by the climb and shifted by its turn

Each place sends the light of a black body at its heat (`blackBodyLight`, `black_body.ts`), seen from afar as one sqrt(1 - r_s / R) as hot, by Surface Bend's share of the depth, and by its turn's Doppler factor; its limb darkens as an atmosphere's, I(mu) = I(1) (1 - u (1 - mu)), Limb Darkening u (`neutronLight`, `surfaceLight`).

- The black body is Planck's law at one wavelength for each primary of the screen (638.8, 547.5, 437.2 nm), within 0.004 of the chromaticity and 2.5% of the luminance Planck's spectrum gives through the CIE 1931 observer from 3000 K up. Above some 100 000 K every visible wavelength is in Rayleigh and Jeans's tail: one blue white, the light as the heat.
- Neutron Star is the light of the pole's own black body at the face's middle (`u_neutronHeat_scale`, 1 / its luminance), made the screen's numbers after the light is summed, as the planet's is.
- The turn's speed is Black Hole Spin's: the equator moves at (a/M) (GM / R c^2) / k over sqrt(1 - r_s / R), k the moment of inertia nuclear matter gives (Lattimer and Schutz), so Star Turn, the turn the frame shows, does not set it. A place moving at beta, its light leaving at xi from its motion, is seen delta = sqrt(1 - beta^2) / (1 - beta cos xi) as hot (Turn Doppler of that), its limb darkened by the angle in its own frame, cos = delta mu. The drag of space round the star is left out.
- This is the law F1 of `docs/physics_plan.md` gives what has a heat: a black body at T is seen as one at g T. The star reads it in place of a power of g, which a hot surface's light in a camera's band does not follow.

Changes with it:

- `blackBodyLight` is written in GLSL and in TypeScript, held by the mirror `blackBodyLight`; the star's arithmetic by the mirror `neutronLight` against `surfaceLight`. The grade's white (`grade.ts`) is a black body of Kim's fit, a second text F1 is to fold in.

Checked:

- `pnpm test` (`scripts/laws/heat.mjs`): the colour within 0.0041 of Planck's through the observer at nine heats from 3000 K to 10^7 K, the luminance within 1.9%; ten million kelvin 10.12 times a million's, as Planck's law's next order gives.
- `scripts/laws/bodies.mjs`: 1 + z at R = 3 r_s 1.2247449, and `advance` hands the pole that much cooler; the limb (2 + 3 mu) / 5 at 60%, Eddington's grey atmosphere; at spin 0.5 and 3 r_s the equator at 0.2893 c, the approaching limb a black body 1.347 times as hot and the two limbs' light the shift's square apart to 0.2%.
- The mirrors in doubles to 3e-8, and as a card rounds to 5e-6 over 486 places of a flat and a bent face, untwisted and twisted.
- Seen (`_lab_magnetar_surface`, a star at 3 million kelvin, Cap Contrast 2.5, the caps 30 degrees from the axis): a pale blue white ball, the pole at (192, 223, 251) of 255, the magnetic equator a darker band, the rim 0.70 of the middle as the limb's 0.4 in the screen's numbers gives (0.66), the spot white. At spin 0.9 the approaching limb (214, 235, 252), the receding (135, 160, 227).

### It turns about its spin's axis

The ball turns about the spin's axis, the one the Horizon Grid and Sheet Marks stand about (Spin Tilt and Spin Axis, the spin's vector while there is one), at Star Turn turns a second, the spin's way; a meridian that stood toward the scene's right turns with it, and the magnetic pole stands Magnetic Tilt from the axis toward it (`starFrame`).

- So the caps sweep round the axis, and a camera that sees one go by sees the star brighten and dim as a pulsar does.
- The dipole's loops (below) stand in that frame and turn with it.

Checked:

- `scripts/laws/bodies.mjs`: with 3D off at Spin Tilt 80 the axis handed is (0, 0.985, 0.174), the pole 30 degrees from it at Magnetic Tilt 30, a quarter turn the right-handed way takes it from the right to the far side, a whole turn brings it back.

### Its dipole's loops

Field Lines draws a star's own field, which needs no gas and no Magnetic Field: Field Kind "by body", the default, takes a star's dipole where a star is drawn and the jets' field elsewhere (`marksField` in `sheet_marks.ts`). The loops close from cap to cap about the magnetic axis the face's caps stand on: the scene hands Sheet Marks the pole and the turned meridian that `starFrame` gives the face, from the same axis and the same turn, so a loop leaves the ball where its cap is drawn and turns with it, and no row is laid again as it turns; the frame it is drawn in is (`frame` of a draw, `u_lineX` to `u_lineZ`).

- A loop is a line of the star's field (`magnetosphere.ts`). Outside the star the field is force-free and axisymmetric about the magnetic axis, in the star's curved space: the Grad–Shafranov equation in Schwarzschild's metric (Kojima 2017, his eq. 9), with the surface flux and the currents of the self-similar twisted dipole of Thompson, Lyutikov and Kulkarni (2002, TLK), which the field is where r_s / R goes to 0. A static observer measures B_r = −u² ∂_μΨ, B_θ = α u³ ∂_uΨ / sin θ, B_φ = u I(Ψ) / (α sin θ), u = R / r, and a line of flux ψ turns round the axis by dφ / dθ = I(ψ) / (α² sin θ u² ∂_uΨ) (his eq. 13).
- Untwisted it is the dipole in the star's gravity (Wasserman and Shapiro 1983; Rezzolla, Ahmedov and Miller 2001), read from its closed form (`fillDipole`): sin² θ F(r_s / r) / r is one number along a loop, so it stands nearer the star than flat space's r = L sin² θ and leaves the surface at the angle to the normal whose tangent is (G / F) tan θ / 2, the lean the cap's heat is worked out by (`dipoleLoop`, `dipoleFoot`, `dipoleLean` in `star_surface.ts` are that closed form). It is laid on the star as it is seen, its rim the surface, with the true depth for its shape.
- Line Feet shells of Line Count loops each, the outermost crossing the magnetic equator Line Length out, the rest inside it at even steps of the logarithm of their reach.
- Field Twist is the twist of the field's most twisted loop, foot to foot (Kojima's measure, twice his pole to equator; TLK's, whose most twisted loops are those nearest the poles, where the star's gravity goes to nothing). The currents swell the loops and turn each by its own twist: most the loops that reach a few star radii out, little those near the poles, whose far reaches the star's gravity leaves a dipole (the flat field's far reaches are no attractor: any depth takes them off TLK's r^−p to a dipole's r^−1, so a star of r_s / R 0.066 holds 1.13 rad where TLK's flat field reaches pi).
- Along TLK's family, from the dipole (p = 1) down, the twist rises to a largest and falls: 1.127 rad round Star Surface 6's star (r_s / R 0.066), 0.937 at the least (r_s / R near 0.44, Star Surface near 1.17), 1.058 at the photon sphere (Star Surface 1). Past a star's largest no static field exists (Kojima: "Beyond this, we could not find any static solutions"); a magnetosphere twisted past it opens and sheds the excess, and the field is drawn at that largest. Field Twist's top, 1.13, is the largest of any star Star Surface makes.
- The field is solved ahead of time (`scripts/magnetosphere/build.mjs`; Newton's method in `solve.mjs`, its Jacobian a block tridiagonal of the modes, the family followed along p) at 13 depths from Star Surface 6's to the photon sphere's 2/3 and 13 twists to each depth's largest, even in σ = 1 − sqrt(1 − twist / largest); a node holds p, C and 8 odd modes of the flux over 25 nodes of w, u = w³ (3 − 2w), as the field over a dipole's. Between nodes it is Catmull-Rom's cubic, in the depth and σ, then in w, a node past an end standing for the parabola through the last three.
- The table (`magnetosphere_table.ts`, 34 172 floats, 182 KB as base64) is a chunk of its own: the page fetches it the first time a twisted star is shown, a film's render before its first frame of a film whose star is ever twisted, and each hands it over (`setMagnetosphere`, `magnetosphere_load.ts`). The scene reads no network and its first script carries none of it; a twisted star's loops are not drawn till it comes, an untwisted star's need none. The scene keeps it by itself and hands it to Sheet Marks each frame, so no copy a film seeks to holds it, and a seek back to a frame from before it came still draws the loops.
- A frame that moves the twist, the star's depth, a shell's reach or the star's size fills the field from 4 × 4 nodes and traces each shell's loop through it (`traceLoop`: each point by Newton's method in w from the last two, its turn by the trapezoid in θ, its field), allocating nothing.
- Loop Light, with a twist, draws each shell once more, wide and soft, in the colour of the pole's black body, as bright as the twist the field holds, where the field is the one whose electrons' cyclotron energy is the energy of the surface's light there, 2.82 kT at the surface, which loses frequency as it climbs (resonant cyclotron scattering): the field a static observer measures, over the pole's, times sqrt(1 − r_s / r) / sqrt(1 − r_s / R), is laid with the loop in a row of its own (`MARK_ROW_FIELD_LIGHT`), and the light is a bell in its logarithm, whole where it is 1 / (the pole's field over the resonant field, `resonantField`), a tenth where it is 8.6 times off (`loopLight` in `magnetosphere.ts`, written in `marks_program.ts` too). Dipole Field sets where that is: at 10^14 gauss and 3 million K round a star 3.5 r_s in radius, 9.1 star radii out on the magnetic equator untwisted, 10.6 at the largest twist.

Gated:

- Nothing of it is laid or drawn while Field Lines is 0 and Loop Light or Field Twist is; the loops' light is read per vertex only in the draw that carries it.

Changes with it:

- A change to the law, to `solve.mjs` or to the table's shape builds the table again: `node scripts/magnetosphere/build.mjs`, some 2.5 minutes on five processes; `MAGNETO_MODES` and `MAGNETO_CELLS` in `magnetosphere.ts` are the shape `build.mjs`'s `TABLE` writes.
- The caps' heat goes by the same field at the surface ("Its surface is as hot as its field lets heat out", above): a change to the table or to how a field is filled from it moves both, and `fillSurfaceLean`'s slope at the surface reads the table's last five nodes of w, so a table of another shape at its surface is checked there too (`scripts/laws/field.mjs`).
- What a frame costs to lay the loops, and to refill the caps' lean, while the twist moves: `node scripts/magnetosphere/lay_bench.mjs [<checkout>]` (`docs/frame_cost.md`, "A magnetar's loops laid from its magnetosphere" and "A neutron star's caps from its twisted field").

Checked:

- `scripts/laws/field.mjs`: untwisted, the flux of Rezzolla's static dipole is one number along a loop of reach 6 round a star 3 r_s deep within 1.1e-7 of itself and the loop is the closed form's within 9.3e-8, a flat loop is r = L sin² θ within 1.5e-7, and the field along it is Wasserman and Shapiro's times the climb within 3.5e-7 in its logarithm; a closed-form loop's foot leaves at tan Θ = (G / F) tan θ / 2 within 1.3e-6 of it. TLK's eigenvalue holds Pavan et al.'s table 1 to its printed digits, its row printed p 0.38 read at 0.37, where its C 0.43 is TLK's (0.4322); round a star 1e-4 deep the solved loops of reach 1.5, 3 and 6 twist as TLK's within 4.1e-5 rad at p 0.9. Between the table's nodes (r_s / R 0.3415, twist 0.6) the table's flux is the solver's within 2.8e-5 of itself at 28 places, the solved field at the p it gives twists by 0.60005, and the largest, 0.9475, is the solved family's within 1.2e-5 rad and its maximum; a loop laid from the table is the field line followed directly through the solved field (RK4 in θ, Kojima's eq. 12) within 1.4e-5 of its place, 1.8e-5 rad of its turn and 6.7e-4 of its field's logarithm. A twist past the largest draws the largest; a twisted star's loops wait for the table, and a seek back to a copy made before it came still draws them. `scripts/mirrors/rows.mjs`, `loopLight`: the line program's text and `magnetosphere.ts` within 1e-5 in the card's floats.

### Its face is all of it that is drawn

A neutron star's crust lies under an atmosphere centimetres deep, smooth, and shines on nothing round it: the face above is all the composite draws of the star, with no veins over it, no lit rim and no glow round it. The show that drew those left the engine on 09.12.2026 at the operator's word (Q4 of `docs/physics_plan.md`), and no knob keeps it. A halo round the star is the camera's (Bloom), as round anything bright.

Gated:

- With no star nothing of it runs: its code stands only in the composite's variants with `NEUTRON_STAR`. A star runs its heat, its light and its limb for each pixel of its face; a pixel past its rim runs the test of its distance alone.
- A frame's cost: `docs/frame_cost.md`, "A neutron star's surface as physics gives it" and "The neutron star's show leaves the engine".

## The zoom

The camera's zoom redraws, it does not magnify.

- A zoom above 1 (the Zoom setting, times a blast's punch, `cameraKick`) is applied to the geometry: the particle and orbit vertex shaders draw at `u_zoom`, and the composite pass reads the layers through `u_layerZoom`, the zoom they were drawn at.
- Every edge and hairline in that pass is measured in `px`, the scene pixels under one screen pixel, so nothing softens or thickens with the zoom; a new shape there follows the same rule.
- A zoom below 1 is left to the composite pass.
- The camera pans by moving the point its zoom leaves in place (`zoomX`, `zoomY` in `advance`), kept inside the frame, with nothing new in any shader; whatever places things on the screen (captions, the sheet, `scene.holeShiftX`) reads that point.
- A stroke starts where the particle stood in the last frame's picture (`u_zoomFrom`), so a moving camera streaks the trails and a camera cut (a jump past `cameraCutZoom` or `cameraCutShift` in one frame) starts them afresh.
- The title sprite and a blast's dust still soften when magnified.

## The space grid: Lensed Grid, Sheet, Lattice

### The Lensed Grid

The Lensed Grid is a block of the composite shader gated by `u_skyGrid`, read at the bent ray like the stars.

- Its decades (`u_gridDecades`, gated inside it) draw four powers of ten of the cell, each level's light and width a function of its own size on the screen alone, so a cell set ten times larger draws the same frame: keep that, or a pull back over orders of magnitude jumps at every decade.

### The Sheet

The Sheet (`src/lib/space_grid.ts`) is a static buffer of line pieces that the grid vertex shader places, dents (`sheetDent`: the slowing of time of `dent`, whose physics its comment gives, Well Shape of the way toward the curving of space of `sheetSpace`, Flamm's paraboloid with its height at the sheet's edge taken off) and ripples, in one instanced draw over the finished frame while Sheet is above 0, clearing its lines round each shadow except a piece nearer the camera than the holes.

- With Sheet Rings above 0 the same buffer is drawn as rings at equal steps of the well's depth and spokes across them (`u_rings`).
- `laySheet` and `placeSheet` lay out the surface and the pose it is seen through, a few numbers a frame: the 3D camera's pose, or with 3D off the camera at rest turned about the hole by Sheet Tilt (`tiltedPose`); nothing about the sheet is computed per line in JavaScript.
- The exceptions are two.

### Light Front

The first is Light Front's arrival-time field (`src/lib/light_front.ts`): a fast march of the eikonal round the hole on the main thread, about 6 ms, run by `layFlash` in the renderer only when the flash's distance from the hole, the sheet's reach or a star's surface changes, and uploaded as a half-float texture the grid vertex shader reads.

- The march is factored: the arrival is the straight way in the flash's own index plus a delay, and only the delay is differenced, so the cone round the flash, which a plain march gets wrong by a share of a node's spacing whatever the hole does, is exact, and what is left is the hole's part.
- A node takes the root of both axes only where its slopes run away from both neighbours. Otherwise it takes the one-axis value with the arrival's slope across that axis taken as zero, never the straight way's: that value is an upper bound, so keeping the least a node has had never keeps one too early. The straight way's slope across is not one, and a march that took it kept places 0.2 to 1 radius early, at any number of nodes.

Changes with it:

- State that must follow every frame of a film, such as where that flash went off, is kept in `advance`, never in the renderer, whose drawing a still or a contact sheet skips on the frames it does not show.

Checked:

- `pnpm test` holds the medium to Shapiro's delay, one way: a ray traced through `frontIndex` 20 radii from the hole lags the straight way D between its ends by r_s ln((rF + rP + D) / (rF + rP - D)) within 2%, which is r_s ln(4 rF rP / b^2) far beyond b, the straight way's nearest to the hole; the field's delay along that ray from a flash 30 radii away holds the same 2% (0.46% and 0.16%, 30 and 60 radii past the hole).
- The field's first light against the ray followed directly through the medium, the farthest apart over rays of every impact parameter on their way in and out, short of the line through the hole past which the other side's ray comes first: 0.0006 radii for a flash 10 radii away, 0.0017 at 30, 0.0024 at 60, 0.012 at 300, 0.033 at 1 000 and 0.038 at 1 556, the corner of Front Place's reach. `pnpm test` holds it to 0.05 radii at 100, 1 000 and the corner, and the delay of rays that pass 1.5 and 3 radii from the hole to 2% from 10, 100, 1 000 radii and the corner. The march it replaced was off by 0.033, 0.11, 0.18, 1.07, 3.29 and 5.04 radii there.
- `node scripts/light_front_check.mjs` times a solve: 5.9 ms, where the march it replaced took 7.8 in turn with it.

Gated:

- With Light Front at 0 it never runs.

### The flash's photons

The flash's photons (Photons, `src/lib/photons.ts`, `src/lib/photon_program.ts`) are the second: every photon's ray through the same medium, traced on the main thread into a table of places by coordinate time (about 0.05 ms a photon), which goes up as a float texture once.

- The table holds light as far as Front Run reaches (`LONGEST_RUN`, 2 600 radii) from any place Front Place sets, on a clock of its own (`setClock`): 256 samples a quarter radius apart round the run at which the flash's light reaches the hole (`photonCore`), and past that each a little longer than the one before, as far as light then is from the hole, the spread solved for each table so that its last sample stands at the end of the run. Light there bends little, so a straight chord between two samples bows from its path by under 0.002 radii.
- A photon is read between two samples by the run, the same in TypeScript (`photonAt`) and in the photon program (`tickAt`, a row of `scripts/mirrors/rows.mjs`): read by the sample's index, which is no even measure of time where the ticks grow, it stood 5.7 radii from its place.
- Each frame the photon program reads every photon at the run's time and draws its trail on the sheet's surface in one instanced draw over the frame, after the sheet.
- The beams of Sheet Beams and Field Ring's light ride clocks of the same kind (`traceBeams` from Beam Start to the end of Front Run, `traceFieldRing` over its own run), so no light on the sheet flies on straight past its table.
- `advance` decides where they are traced from (`followFlash`): never while the light has not run, again only once the flash's place from the hole stands still after it moved, and in between the last trace is drawn moved with the flash, so a hole dragged or 3D easing in does not trace every frame. The renderer only follows what `advance` says.

Gated:

- With Photons at 0 the program is not even built.

### Light stands on the sheet where matter does

The sheet shows a place of the medium light runs in where it shows matter as far from the hole: ρ n(ρ) from it (`sheetRadius` in `src/lib/light_front.ts`), the impact parameter of light whose nearest approach is that place, which is `sheetSpot`'s b = r / sqrt(1 - r_s / r) written in the medium's radius.

- The photon program lays each traced place by it (`MEASURE_GLSL`, on a row marked `PHOTON_MEDIUM`), `traceLightPath` lays each point of the path, and the grid's `flashAt` finds a place of the sheet in the medium (`mediumRadius`) before it reads the front's field.
- What a film places on the sheet is a place of the sheet: the flash, the path's source and observer and a star's surface are found in the medium by `mediumRadius` before anything is traced or solved (`traceFlash`, `traceLightPath`, `solveSheet`).
- The photon sphere is the throat's rim. A photon that crosses it is taken there, as the well's bottom takes matter (`TAKEN_AT` in `photons.ts`), the band stops at it, and a flash, a source or an observer at the rim or within it sends and receives nothing.
- A path's straight twin and the front's ghost are straight across the sheet. Light crosses the sheet's plane as fast as light far away round the hole and more slowly toward it, so it takes no less time between two places than that way is long, and the band never leads the ghost.
- A field that ends at a zone (Front Field above 0) is the textbook's, with flat space beyond the zone, and flat space is the sheet's own plane. `solveSheet` solves it on that plane as it is and hands it over on the medium's nodes, each holding the arrival at its place of the sheet, so the grid's shader reads every field one way.

Changes with it:

- A new light drawn on the sheet is traced in the medium and laid by `sheetRadius`. A change to `sheetSpot` goes into `sheetRadius` and `mediumRadius`, in TypeScript and in `MEASURE_GLSL`: `pnpm test` holds the TypeScript to the law and to `sheetDistance`, and no check holds the GLSL texts yet (G8).
- The photons know neither a star's surface nor Light Front's Strength and Field, and the measure of a medium that ends at a zone is not settled: the front draws it on the sheet's plane, the photons and the path in the hole's own (B4).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`): `sheetRadius` is r / sqrt(1 - r_s / r) to 1e-12 and `mediumRadius` its inverse to 1e-9; a photon sent at the critical impact parameter stays within 0.03% of the rim over 6 radii of run; the path's time is the directly followed ray's to 0.0005%, its nearest to the hole on the sheet its impact parameter to 0.021%, and its place at half its time the ray's to 0.0005 radii, between ends 8 and 10 radii out, 100 and 1 000, and both at the corner of their reach, 1 556.
- The same laws follow a photon directly from flashes 100, 1 000 and 1 556 radii out, on rays that pass the hole at 1.2, 3, 30 and 300 radii, to the end of Front Run: read from its table as the photon program reads it, it stands on the sheet within 0.0016 radii of the ray's place, which they hold to 0.004; every table's last sample stands at the end of Front Run, from a flash 1 to 1 556 radii out. A beam of Sheet Beams has run the surface's own length to within 0.0018 radii, from Beam Start -12 and -1 100 to the end of Beam Run, on both shapes of the well.
- The same laws read the front's field as the shader reads it: over 3355 places from the rim to 40 radii its light is never sooner than the straight way across the sheet (0.003 radii later at the least), and a field in a zone is the plane's own within 0.009 radii.
- On a still of the flat sheet from above (Well Width 4, the throat 172.8 px at 720p) matter falling to 1.5 r_s ends at 172.0 px. The circle of a photon held at the photon sphere stood at 61.0 px, 0.35 of the throat, before the measure, and stands at 170.1 px with it.
- A trail is 32 straight pieces (`PHOTON_PIECES`). On the same sheet at Black Hole Size 8 (the throat 230.4 px), a photon wound round the rim with a trail of 6.5 radii, a whole turn: the middle of its stroke, read every 5 degrees, stands at 229.5 px with 32 pieces, between 229.0 and 230.1, and matter ends at 230.9 px; with 16 it stood at 227.1 px, between 225.7 and 228.9, its corners plain.
- Light Front's band on the flat sheet from above (Well Width 1, the throat 57.6 px), the flash at (-10, 1.5), the band 1 radius wide with a hard edge, the photons on, at runs 10.5 and 14: at half its light the band's leading edge lies on the photons' front, a median 0.3 and 1.4 px behind it over every 2 degrees round the flash and never more than 2.0 px ahead; a sixth of its light runs up to 8.7 px ahead, within one piece of a line (the band is read at a piece's ends, 192 pieces a line, some 14 px each there). Crossing the hole it lights the lines to within 1 to 3 px of their ends at the rim where the photons stand there, and nothing within the rim. With Front Field 3 and Front Strength 4 the band lies on Front Ghost's ring beyond the zone, a median 1.1 px from it and never more than 3.2 px, and lags it by up to 40 px behind the zone.
- What it costs (`docs/frame_cost.md`, "Light and matter at one radius on the sheet"): the measure, nothing the integrated card tells apart in the sheet's pass or the photons'; the trail's 32 pieces, about 50 µs a frame of the photons' pass at 2048 photons there, while Photons is on.

Gated:

- The measure is a few multiplications a vertex of a program that is drawn: with Light Front, Photons and Light Path at 0 nothing of it runs.

### The well of space is Flamm's surface, as deep as nature has it

At Well Shape 1, Well Width 1 and Well Depth 1 the sheet is the hole's space in its equator laid out along one more direction: Flamm's paraboloid, z = 2 sqrt(r_s (r - r_s)), over the sheet's own measure, which light and matter share (what lies r from the hole stands at b = r / sqrt(1 - r_s / r), "Light stands on the sheet where matter does"), its height at the sheet's edge taken off, so the sheet stands at no depth there. Well Depth is a multiple of nature's depth.

- The paraboloid has no bottom far away: the farther the sheet reaches (Sheet Span, a smaller hole, a wider frame), the deeper its throat lies under the edge, 8.08 shadow radii round the default hole on a 1080p frame.
- Well Width W draws the Flamm surface of a hole W times larger, as many times wider and deeper.
- The well of slowed time (Well Shape 0) has no length in nature: Well Depth draws it `TIME_WELL` (`space_grid.ts`), 2.5 of the hole's radii, deep at the shadow's edge for each unit, at any Well Width, the scene's unit. Between the shapes each place lies Well Shape of the way from one depth to the other (`sheetDent`, u_sheetShape_scale the well of space's throat radius in that depth).
- The rings at equal steps of depth stand at shares of the well's depth at its throat (`contour` in `grid_shaders.ts`).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`), on the sheet the scene lays (`stand_in.mjs`) and read as the shader reads it (`sheetDepthAt`): at 1.5, 2, 5 and 10 r_s the depth is Flamm's less its height at the edge to 1e-9, twice that at Well Depth 2, the larger hole's at Well Width 2.5, and the well of time is 2.5 radii deep at the throat at Well Width 1 and 2.5. The mirror `sheetDepth` holds the shader's text to it: 1.4e-5 apart on the RTX 3070 (10.12.2026).

Round a spinning hole the sheet stays Schwarzschild's, and its floor at 1.5 r_s (Particles on the sheet): F12.

### The Lattice

The Lattice (`src/lib/space_lattice.ts`) is the same law in three dimensions: a static buffer of line pieces, made when it is first shown, that its vertex shader draws in towards the holes (the same `dent`, one GLSL text for both) and sets before the camera, in one instanced draw into the orbits' layer, which the composite pass reads while `u_orbits` is 1, and a second into the front layer of lines while something can stand in front of the holes; only while Lattice is above 0.

## Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

What a diagram draws round a body and physics places is the scene's, never a film's shape (`src/lib/sheet_marks.ts`, drawn by `src/lib/marks_program.ts`): a film sets where and how, the scene works out the rest from its laws and draws it in the sheet's frame, so it rides the camera, the well and the body, and a film's words stand at it by name (`{ light }`, `{ straight }`, `{ axis }` in `film_captions.ts`).

- A line behind the main hole is hidden inside the body's outline (the shadow, or a neutron star's surface), one nearer the camera than the holes in 3D passes in front (`sheetFront`).

Gated:

- With Light Path, Straight Path, Spin Axis Line, Drag Rings and Field Lines at 0, and a star's Loop Light or Field Twist, nothing of it is traced, laid, uploaded or drawn, and its program is only started for the driver by `prepare`; the sheet is laid out for them as for the photons, drawn or not.

### One medium for light

The path of light from a source to an observer is a ray of the medium the flash's photons and Light Front run through (`frontIndex`, in isotropic coordinates, lengths in throat radii), shot from the source by halving its aim between straight at the hole (taken) and straight away (flies off) until it sweeps round to the observer's angle at the observer's distance (`traceLightPath`).

- It runs between the places of the medium the sheet shows at the source and at the observer, and each of its points is laid back on the sheet by `sheetRadius` (The space grid, "Light stands on the sheet where matter does").
- The well's bottom, the throat's rim or a star's surface, takes a ray that meets it.
- Its straight twin is the way across the sheet with no body. Both are drawn in on light's coordinate time, so the delay is the law's, not a pace of the film's.
- Its 256 points stand on a clock of their own (`lightClock`): even in w where the time is near + scale sinh(w), near the time of the path's nearest approach and scale its distance there on the sheet, so the points crowd where the path bends and thin out far from the hole, and a path between ends a thousand radii out keeps the bend within 0.001 radii. A share of the light's time is a point read by that clock, between two points by the time (`lightPoint`), which Path Drawn and a caption at `{ light }` both take.

Changes with it:

- A new kind of light drawn on the sheet is traced through the same medium.

### Traced when its inputs change, never per frame

The path is traced again only when the source, the observer, the side, the field or the star change (about 3 ms, 6 from ends a thousand radii out, `keyChanged` on what it was made from); the axis, its turn and the rings' circles are laid again only when the spin, the sheet's frame or their knobs change.

- A frame moves the rings' turn on by the scene's clock and hands the renderer one draw per line, and one for all the copies of a line turned round the hole (a ring's arcs, the lines of one foot of the field: `copies` and `turns` of a `MarkDraw`, the instances the copies' pieces): the table (`MARK_ROWS` rows of `MARK_POINTS` points) goes up to unit 14 only when its version moves.

### In the sheet's frame

A point is the plane's two directions and a depth: on the surface (`sheetDepth` and its waves, as the photons ride it) or in the sheet's own space below the hole's depth (`sheetSpacePoint`), which is how the axis stands through the body.

- The axis is the spin's own vector, or Spin Tilt and Spin Axis while there is none, carried into that frame by `grid.equator`, so it stands where the scene's axis does, at Spin Tilt 0 square to the sheet as to the hole's equator; the turn arrow's sense is the right-handed turn about it, which is the way the field is dragged.

### The drag's rate is the field's law

`dragRate` is the field step's turn of space round a spinning hole, Kerr's omega in its equator (`spaceTurn` in `kerr_orbit.ts`, the GLSL twin of the step's: c r_s^2 spin / (2 r^3) far out and slower near the hole, and Drag Falloff's powers), times Frame Drag, in radians a second, at the distance in the equator the sheet draws a ring for (`sheetDistance`, the inverse of `sheetSpot`). The sheet draws matter where its light is seen, farther out than it stands, so a ring turns at the rate of a place nearer the hole than its radius on the sheet: the ring at the shadow's edge stands for the photon sphere, 1.5 r_s.

Changes with it:

- A change to that law in the step (`step_laws.ts`) goes into `dragRate`. No check holds it yet (G8).

### The field's lines are the step's law

Field Lines draws the field Field Kind picks: round a neutron star its dipole ("Its dipole's loops", above), elsewhere the jets' field the step moves gas by, laid from the same table at the same snapshot between the same two spins (`layJetLines` in `sheet_marks.ts`), never a shape of its own.

- A line is a level line of the table's flux ψ on one side of the equator: the one that carries a share of that side's flux through the horizon (`jetLevel`, the middle of each of Line Feet even shares), from the horizon out to Line Length, at points even in ln r. At each radius it stands where ψ first reaches its level from that side's axis, and where ψ never does the line ends. Past the table it goes on from its last point along z ∝ R^Jet Shape.
- It winds round the axis by B_φ / B_p a unit of its length over the distance from the axis, times Line Twist: the table's pitch inside its reach, and past it the edge's pitch grown with the distance from the axis, as a line turning at Ω_F winds the gas coasting out along it (B_φ / B_p = −Ω_F R / v_p).
- A foot's lines turn the field's way at the table's Ω_F, its mean within 10 r_g of the hole, times Line Pace.
- The lines stand about the sheet's up, which is the disc's axis, so every line of one foot is one row of the table drawn at another turn (`u_turns`, a turn a copy), and all of a foot's lines are one draw, without the piece that would join the row's two halves through the body (`skip`).
- A row is laid again when the snapshot has moved a quarter of the way to the next, or when the field, its spins or a knob of the lines changes.

Changes with it:

- The lines read the table through `jetLines` of `jet_table.ts`, as the step's texture is read: linear between cells and snapshots, the two spins mixed. A change to how the step reads the table goes there too; `scripts/laws/field.mjs` holds the lines to the table.

Checked:

- `scripts/laws/field.mjs`, on MAD +0.94: a line stays on its level of ψ to 1.9e-7 of its scale, winds by the table's pitch to 5.3e-6 radians a point, and the first foot's line turns at 0.166 c/r_g.

Gated:

- Nothing of it is laid or drawn while Field Lines is 0 or Magnetic Field is none.

## The cosmic web

A block of the composite shader gated by `u_web`, before the Lensed Grid, drawn flat round the sky's centre (`cosmicWeb`).

- Its voids are the cells of a Voronoi foam (`webFoam`, F1 to F3 of a 3×3 search) with a foam Supercluster Size times larger over it for the superclusters (`webDensity`, `u_webSuper`), whose shares are `u_webMix` (how many places are filled, the clusters' and the voids' density, the superclusters' contrast).
- Its galaxies are points at fixed places on two levels, each a share of the gap between places (`u_webShape_size`) drawn at least 0.7 px with its light kept, so a void set ten times smaller draws the same light per area: keep that, or a pull back through it brightens or dims.
- Places a few pixels apart give way to the light they share and voids a few pixels across to one even glow, which is what bounds its cost at large scales.
- `u_webHole` clears the middle for a map a film lays over it, gated inside the block.

## The primordial plasma

A block of the composite shader gated by `u_plasma`, after the cosmic web and round the same centre (`primordialPlasma`): nothing inside its wall, the surface of last scattering, and past it plasma that heats from `u_plasmaColor` to `u_plasmaHot` and brightens over `u_plasmaShape_depth`, out to the Big Bang's horizon, mottled by three octaves of `valueNoise3` that stir at `u_plasmaBoil` on the scene's clock.

- At a radius of 0 it fills the frame, hottest everywhere.
- It is what lies past the observable universe's galaxies, looking further being looking back, so a film that reaches that scale draws it and never a black beyond.

## Particles on the sheet

Moved there, by the laws of the rest. With Particles on Sheet (`gridRide`) above 0 that share of the field, chosen by each particle's own number (`ownSheet`), lives in the main hole's equator: `stepSheet` in `src/lib/step_sheet.ts`, a loop beside `stepSpace` and `stepShape`, picked in `main` (`field_step.ts`) behind `u_ride_share`, the first number of `u_ride`.

- Its record keeps its place in the equator and its speed there, in the hole's radii, with the speed share `SHEET_PLACE` marking it; a particle that changes sides is made anew where it now belongs, as Orbit Birth does.
- It is born evenly in radius between its last stable orbit (`s_sheetLastOrbit`, or just outside the well's bottom) and Disc Reach (`gridRideReach`, `sheetBorn`), at the speed of the circle through its place (`orbitBirth`, which solves it as it does in space), and made anew once it flies past 1.6 times that: where a shot puts its matter, a look. The pull on the sheet has no edge, and Gravity Reach does not touch it.
- It is taken at the well's bottom, the photon sphere, and not at Event Horizon's sphere: that bottom is the limit of the sheet's drawing, `sheetSpot` having no place for what lies inside the photon sphere, so the sheet cannot show matter nearer the hole than that. Round a hole that spins the bottom stays at 1.5 r_s, a simplification the operator's standing word took on 09.12.2026 (its comment over `sheetWell`): Kerr keeps matter going round with the spin nearer than that, on bound orbits from a spin of 0.464 along the normal and on circles from 0.782, which the bottom takes, 3.0% of the field at Spin 0.9 and 7.7% at 0.998 over 13 s with all of it on the sheet at Spin Tilt 0; kept on 10.12.2026 under the same word. F12 (`docs/physics_plan/f_light.md`), the sheet round a spinning hole as Kerr's equator with its own measure for light and matter, lifts the floor with it.
- Round a hole that spins it moves by Kerr's law in the equator of the spin's part along the sheet's normal (`sheetSpin`): Kerr's pull, the turn of space and its clock, and its last stable orbit is that spin's in its equator, 1.16 r_s going with a spin of 0.9 and 0.62 with 0.998, 4.36 and 4.50 against them (`lastOrbit`, handed to the step as `s_sheetLastOrbit`). The spin's part in the sheet's plane is left out, a simplification the operator's standing word took on 09.12.2026 (its comment over `sheetFall` says what it leaves out, where it stops holding and what nature's law would cost): it holds whole where the sheet is the spin's equator (Spin Tilt 0, or Swirl Follows Spin turning the swirl onto the spin), and at Spin 0.9, Spin Tilt 80 and Swirl Follows Spin 1 leaves out 0.106 of the spin, at Swirl Follows Spin 0 0.985 of it.

### One law with matter in orbit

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

### Drawn in the sheet's own measure

The sheet stands where light passing the hole is seen and lies as deep as time is slowed at that light's nearest approach (`dent`), so a body at r is drawn where light whose nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot`), as deep as its own clock is slowed; Well Width scales that measure as it scales the well.

- The well's bottom, the photon sphere of the hole the well is drawn for or a star's surface (`sheetWell`), takes it wherever a move reaches it, and the second hole's throat the same (`horizonMet`, as a horizon in space), and it is put where the move met the circle. `node scripts/lab.mjs step --aim 3 --sheet`, and at frameScale 6: of 1 000 particles on the sheet shot across the bottom at three of its widths a frame, 0.9 of light's speed, it takes all 1 000; tested where a piece ended, 29 came out on its far side at frameScale 1 (08.12.2026).

Changes with it:

- Light on the sheet is laid by the same measure (`sheetRadius` in `src/lib/light_front.ts`; The space grid, "Light stands on the sheet where matter does"): a change to `sheetSpot` goes there too.

### Its stroke lies on the surface whole

Its stroke lies on the surface whole: `stroke` lays both ends where the surface is over them (`underneath`, `laidOn`), cut at the sheet camera's near plane, and its light is its move across the screen, its climb out of the well and its Doppler shift seen from the sheet's camera.

### The flows on the sheet

The flows are laid on the sheet from their places in the scene: one within Ride Depth (`gridRideDepth`) of the equator is dropped onto that plane along the way it faces, the ride share, falling to 0 at the slab's edge, blending the two places in the scene before they are seen (`laidOn` in the flow vertex shader); their paths know nothing of it.

### One GLSL text for the sheet

The sheet's surface and its projection are one GLSL text, `SHEET_GLSL` in `src/lib/sheet_glsl.ts` (`sheetDepth`, `sheetSeen`, `sheetScreen`), which the grid program, the step (`RIDE_GLSL`) and the flows all read, with the numbers `sendSheet` hands each.

- Both ends of a stroke are seen through the sheet as it lies now: seen through the sheet of the frame before, a camera that moves would draw every slow particle as a long line.

Reads:

- The step reads the sheet through `StepSettings.sheet`, so `advance` lays it out (`placeSheet`) before the particles are stepped, drawn or not.

Changes with it:

- A change to how the sheet is placed, dented or seen goes there once. Its wells have twins in `space_grid.ts` (`dent`, `sheetSlow`, `sheetSpace`, and `sheetDepthAt` for `sheetDepth`, Well Shape's blend and both wells), and the mirrors of those names hold each to its twin (`pnpm test`). No check holds the twin of its pose yet (G8).

## The flows

A flow has no state.

- The flows (`src/lib/flows.ts`) are particles told where to go, three bands round the main hole, each in the hole's equator (`equator` in `advance`), leaned toward the pair's orbit or the camera's plane (`leanPlane`), tipped by its own tilt.
- Where a particle stands, in its flow's plane and the height above it, is worked out in the flow vertex shader (`placeAt`) from its own four numbers in a static buffer (made anew only when Flow Seed changes) and the flow's clock,
  - and its trail is the stretch of the same path behind it, in pieces (a quad of four corners each, drawn by six indices, so the shader places a corner once),
  - drawn anew into the orbits' layer in one instanced draw for each flow whose brightness is above 0 (and a second into the front layer of lines while something can stand in front of the holes),
  - and only on a frame that is shown.
- `stepFlow` and `turnFlow`, which hands the shader where the camera sends the flow's three directions (`u_turnX`, `u_turnY`, `u_turnZ`), are the few numbers a frame a flow costs the main thread.
- With Particles on Sheet a flow is laid on the sheet in that shader (`RIDE_GLSL`).
- A flow's radius is the main hole's (Lattice Unit with no hole), or with its Metres above the lowest (`FLOW_METRES_OFF`) 10^Metres metres at the frame's size in metres (Frame Size), so it keeps its true size whatever the hole does;
  - such a flow keeps its unit round a second hole and is measured in it against the horizon it falls into, its unit is held between `MIN_METRE_UNIT` and `MAX_METRE_UNIT` of the short side, where the shader's floats still hold it, and Gravity Pace leaves it its own Swirl and Life, since the hole's pull is in CSS pixels and a Kepler pace in them would change with the zoom.
- A flow that ends inside the horizon feeds the ring by `feedRing`, a loop over the ring's bins, gated like the rest.
- With Particles off (`fieldEnabled`) the field is neither stepped nor drawn.

Changes with it:

- Nothing of a flow's particle is kept from one frame to the next or computed in JavaScript, so a new motion of a flow is a line of `placeAt` and a uniform, never a per-particle array.

## A shape the field gathers into

Matter told where to go, in the field itself, taken from round the shape as a hole takes what is near it. With Shape (`shape`) above 0 and a shape in Shape A or Shape B, a particle whose own number (`ownShape`) is below Shape times Shape Share, seen within Reach of the shape, leaves the flight for a fourth loop, `stepShape` in `src/lib/step_shape.ts`, picked in `main` (`field_step.ts`) behind `shape_held`, the first number of `u_shape`; the rest of the step does not run for it, so what a shape holds costs no more than the flight would.

Gated:

- At Shape 0, or with no shape's places, `shape_held` is 0 and the step does one comparison a particle; nothing is uploaded, and no census is taken.
- A shape that holds as it held at the step before takes no census either, since it claims nothing.

### Its places are handed over

A shape is text (`src/lib/shape_spec.ts`).

- `src/lib/shape_table.ts` draws it on a 2D canvas: words as the title is drawn (`renderTitleSprite` in `title_draw.ts`, in the title's look as it stands: its face, capitals, weight, tracking and line spacing), a path filled, a picture read as a film's pictures are (`readPicture` in `src/lib/picture.ts`).
- A worker (`shape_worker.ts`) spreads 65 536 places over the drawing (`shape_spread.ts`), one to a square of a grid, at a place of its own in it, as densely as the drawing is light, then lays them along a Hilbert curve (`SHAPE_CURVE` cells a side) over the square its box stands in; the grid takes at most 2 million tries, so a shape whose ink is a small share of its box holds fewer places.
- A shape it has no places for yet keeps the last its slot showed.

Reads:

- The scene reads no window: the page makes a table the first time a shape is written, and its words again when the title's look changes, and a film's render makes every shape the film writes before its first frame, in the film's title look, each handing it to `scene.setShape`; the scene keeps them by their text, a film's for its life, and sends the two a frame shows to unit 15 (`field_feedback.ts`) only when they change.

### It claims what the viewer sees near it, as it comes to hold it

How far the shape reaches a particle (`shapeSpot`) is reckoned where the particle is seen on the shape: its camera's ray carried to the shape's plane (`seenAt`, `ontoShape`), so a particle at any depth seen by the shape is near it, the field behind a shape and before it as well as beside it.

- The shape reaches it by all of it over its box, thinning with the distance from the box there to none at Reach, in the shape's height.
- A particle is claimed in the step in which Shape times Shape Share passes its own number over that reach, or a morph passes its share of the way (`shape_heldBefore` and `shape_morphBefore` of `u_shape` hold the share held and the morph of the step before). One the shape held by those at the step before with no claim was not reached then and stays the field's while the shape holds, so a flight runs on through a shape that holds and the shape is not a sink.
- The claim lives in the record's second float of `look` (`CLAIMED` plus the rank; 0 is the field's, which rebirth and a newborn write, and which a particle the shape lets go takes back), so a particle keeps its place however it moves; its pulse pace is its own number instead (`ownPulse`).

### Its rank is its spot's, counted

A claimed particle's spot along the shape's curve is where it stands, laid onto the box's rim when it stands outside the box.

- A census taken in the same frame before the step (`takeCensus` in `field_feedback.ts`, only for a step that may claim) counts two things into 64 × 64 texels (`shapeCensusVertexShaderSource`, floats added up, which takes `EXT_float_blend`):
  - each particle the shape is still to claim, in the bin of 16 × 16 curve cells its spot falls in (one it does not hold, did not pass over at the step before, and claims by the time it holds Shape Share, which its own number and the reach there tell exactly),
  - and each particle it holds and goes on holding, in the 4096th of the ranks its rank falls in.
- The rows are summed, then each texel's counts before it (`shapeTallyFragmentShaderSource`), and a claim (`claimRank`, unit 19) takes the share of what is to come that stands before its spot along the curve, its place within the bin its own number, and lays it over the ranks the held particles leave free, in their order.
- So what a shape claims takes its places evenly however the field round it lies (a narrow field, one a hole has thinned, one the shape let go of a moment ago), and each takes the free place nearest along the curve to its spot: the matter nearest the shape gathers into it a short way.
- The ranks come from the records alone, so a film's seek finds them as its play did.
- The census counts particles, not their chances: one that weighed each particle by the share the shape reaches it by held only while a particle's own number had nothing to do with where it stood, and a shape that gathered again what it had let go (whose numbers, low, stand together) crowded some places and left others empty, the "Т" of "ТЫ" gone.
- The curve's quadrants still show as a faint cross while a wide Reach gathers a hollow shape.
- Shuffle moves its rank in B along the curve, Stagger spreads the moment it starts a morph (`shapeMine`).
- An empty slot is the field: what has gone less than half way from an empty A, or more than half way to an empty B, is let go (`shapeHolds`).

### It falls in as toward a hole, and the spring settles it

A particle is drawn to its place as by a damped spring, its motion worked out in closed form over the step, so it is the same at any frame rate; its rate is 6 over Gather and its damping 1 less Bounce.

- Beyond Core of its place, the distance taken where the particle is seen on the shape's plane, the spring's rate falls so the pull, the rate squared times the distance, falls as a hole's does by Pull Falloff, and the step takes the rate as it stands at the step's start: the nearest particles fall in first and fastest, the farthest drift in slowly and dim, and one far behind its place but seen on it comes up out of the depth at the spring's pace.
- A small circle round its place (Stir) is added after the spring, which does not see it, since a particle that stands still draws nothing: the circle is a settled shape's light, by the law of every stroke. Its size, pace and way are each particle's own, spread by Stir Spread, Rate Spread and Clockwise.

### Laid on the screen at its depth

The shape's frame (`shapeFrame`) is its middle and size on the screen carried into the scene at Depth of the black hole's, which the camera at rest sees as written; Face Camera carries it through the transpose of the camera's pose, so it faces the camera as it stands.

- A frame that faces a moving camera carries its particles along: where a particle stood in the frame the camera before faced, and its speed, are carried into the frame this one faces before the spring runs, so the spring sees only its motion in the shape, and its light is its move from where it was carried to.
- Strokes are seen as `stepSpace` sees them, through one function (`seenStroke`: both poses, the near cut, its own move through this frame's camera).

### Let go where it stands

A particle keeps its speed share while held and goes back to its loop with it, and with the spring's speed under Inertia.

- A blast's reveal, the front layers and the lens act on it as on the rest of the field.
- No horizon takes what a shape holds: the holes leave it alone while it is held (a film keeps the field out of a hole's pull by holding it in a shape), and one let go inside a horizon is taken by the first round of `stepSpace`, whose first move starts there.

## The traced disc

Read along the lens's rays, never drawn on the screen.

- With Traced Disc (`flowTrace`) above 0, the Ray Traced lens on and a hole in front of the camera, the flows round the main hole with no tilt and not on the sheet are drawn by the flow program into a map of the equator seen from straight above it (`drawDiscMap`, the equator's own two directions, out to the farthest of their edges, `DISC_MAP_SIZE` texels a side, mipmapped after each draw) and not into the layers of lines, by the share `flowTrace` takes.
- The composite pass's `discLight`, gated by `u_disc_share`, follows the pixel's ray to where it crosses the equator (`discRadii` in `src/lib/disc_glsl.ts`, closed form in Jacobi's functions; its double-precision reference is `src/lib/disc_trace.ts`), reads the map there nearest first, each crossing hiding what lies behind it, and shifts the light by the orbit's Doppler factor and, with Disc Heat, by the heat a thin disc has at that crossing's radius (`discHeat`).
- It reads the map in uniform control flow, every pixel and every crossing alike, so the GPU's level of detail holds; a crossing that is not there is masked after the read.
- The composite pass with the disc is a program of its own (`compositeDiscFragmentShaderSource`, the same text with `TRACED_DISC` defined), built the first time the disc is traced and used only while it is, so the pass of every other scene carries none of its code: in one program, gated or not, it cost the default scene a third of its frame rate.

Changes with it:

- The disc uses the lens's camera and pixel-to-ray rule (`u_trace`), so a change to how the Ray Traced lens places its camera or maps a pixel to a ray goes into `discLight` too, and a change to the arithmetic of `discRadii` into `disc_trace.ts`, which the mirror `discRadii` holds it to in numbers (`pnpm test`). No check holds the first yet (G8).

Checked:

- `pnpm test` holds `disc_trace.ts` itself against the ray followed directly: 1 / r within a millionth at every third of a radian round the hole, for ten rays from 30 Schwarzschild radii, one each side of the shadow's edge within 1% of it.

Gated:

- Off, the flows are drawn as strokes and the pass does none of this.

## A second black hole

`stepPair` (`src/lib/companion.ts`) is a few numbers per frame, the pair's motion in its own plane on the pair's clock, the main hole's r_s / c before it grew that pass in a second of the world's light (`holeTime`, halved), Orbit Speed times, and the gap between the two is its state (`pair.gap`): Distance itself at Inspiral 0, else the pair's own, which follows every change of the knob by that change and, while the knob stands still, closes by Peters' law on the pair's clock (the fourth power of the gap falls evenly, so a step of any length closes it alike).

- `advance` sets the two in the scene with that plane's directions (`pairPlane` in `scene.ts`, from Orbit Tilt and Tilt Toward), and the camera at rest sees them as they stand.

Changes with it:

- Whatever places or measures the pair reads `pair.gap`, never the knob; it is copied with the pair for a film's seek.

Checked:

- `pnpm test` holds the pair's clock (`scripts/laws/pair.mjs`): at Inspiral 1 the gap closes from a0 to a1 in (a0^4 - a1^4) / (6.4 Size (1 + Size)) Schwarzschild radii of light's run, the same in frames of 1/30 and of 1/240 s, and the pair turns at omega^2 a^3 = (1 + Size) / 2.

Gated:

- The field's step takes the companion's capture and pull in one block behind `s_companionRadius`; its lens, shadow and ring sit behind `u_companion_radius`, and the sheet takes its second well and its spiral wave from uniforms (`u_sheetPairWave_height`).

### The field of two still holes

Where both holes pull a body, at Pull Falloff 2, Relativity 1 and Gravity 1 with neither spinning, the field's step moves it on the geodesic of a static metric of the two (`pairPull`, `pairPace` and `pairClosed` in `step_pair.ts`, written again in `pair_metric.ts`): its space is each hole's Schwarzschild space laid together, δ + Σ r_s / (r − r_s) n nᵀ, and its lapse squared is the product of the holes' own, (1 − r_s1 / r1)(1 − r_s2 / r2), with Einstein, Infeld and Hoffmann's static interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2). No static solution of two holes exists without a strut between them: this is exact near either hole alone, where it is the step's own law (Schwarzschild's geodesic by the body's own clock, `wellPull`), and first post-Newtonian in what the two share. Each hole's size is 2 G M / c^2 as its pull gives it, and a distance from a hole is taken no nearer than its capture radius. Its far camera's clock is the metric's, lapse / sqrt(1 + v h v / c^2).

- A static metric keeps a body's energy, E^2 = lapse^2 (1 + v h v / c^2). Each hole's own term summed did not: it takes the angular momentum about that hole, which the other hole's pull turns, and on the step's model a close pair (Companion Size 1, Distance 2.2, Base Speed 0.148) held bodies that came in unbound for 2.67 crossings' spans; the sum with Einstein, Infeld and Hoffmann's interaction added, 1.49. On the metric the last was made anew at 0.40 of the span, as at Relativity 0 (0.39).
- The pull asks the speed the closing kick leaves, so it is taken at that speed, found by one round from the speed before the kick (`pairClosed`): taken at the speed before it, E^2 moved as the pieces did (4 times less at pieces 4 times finer), and with the round as their square (13 to 15 times less), by up to 0.04 over 40 steps of the close pair at the step's own pieces, as one hole's moves (0.05).
- During the newborn's past the pair stands where the frame that began it puts it, and there this energy is what nature keeps. On live frames the pair moves (Orbit Speed, Inspiral), and the step pulls from where each frame places the holes: nature keeps no energy there, a circular pair E − ΩJ in the frame that turns with it and an inspiral nothing; the moving pair's own field (its holes' velocities, the gravitomagnetic part) is E17 of docs/physics_plan/e_matter.md.
- Elsewhere (Pull Falloff other than 2, Relativity between 0 and 1, Gravity other than 1, either hole spinning) each hole keeps its own term, which round two keeps no energy: those knobs leave nature, and no stand-in is put there (the decision of 10.12.2026); a spinning hole in a pair waits for a stationary metric of the two, E18.

Checked: `pnpm test` holds the metric against the step's one-hole law near either hole alone (5.9e-16 of it), the step's text against `pair_metric.ts` (the mirrors `pairPull` and `pairPace`, 2.6e-15 in doubles), its energy as the square of the pieces on the step's model (14.9 times less at pieces 4 times finer), and the close pairs' first particles made anew within the crossings' span (`scripts/laws/birth.mjs`).

Gated: behind both holes pulling a body of an exact pair (`exactPair`, `paired` in `stepSpace`); elsewhere the step's text runs as before.

### Its ring is the ray's from where it stands

The second hole is seen from where it stands, as the main one is (B1, 10.12.2026): the frame draws its r_s at its own depth, so the camera stands that many focal lengths of its r_s away, farther by the slant of its direction off the camera's axis (`companionU` in `advance`), and its Einstein ring is the ray's from there, the inward ray that comes out straight behind it (`ringRatio` in `src/lib/lens_trace.ts`, the main hole's own law), worked out again only when that distance moves (`createRingRatio`, some 17 microseconds). Its shadow's outline (`updateShadowShape`) and its horizon grid are seen from the same distance. `measure()` reports it beside the first: the camera's distance in its own r_s (`lens.secondCamera`), its shadow as drawn (`lens.secondShadow`) and its ring in that shadow's radii (`lens.secondEinstein`).

- Far off, a ring's angle is sqrt(2 r_s / D), the point mass's, and a hole a quarter as heavy at the same distance has a ring half the first's. Near a hole it is no point mass's: from the scene's 28.9 r_s round the default hole such a hole's ring is 0.468 of the first, from 5.2 r_s 0.375, and from the nearest camera, 2 r_s, 0.097, where the first ring stands 82 degrees off its hole.
- The composite measures the second hole as it measures the first (D6, 10.12.2026): on the plane square to its direction (`seenFromCompanion`, the frame `u_companionAhead`, `u_companionRight`, `u_companionDown` the renderer works out once a frame while there is one), where its shadow is where a static camera there sees it, F tan(asin(`CRITICAL_IMPACT` u sqrt(1 - u))), and its ring the ray's, F tan(angle); its outline, its grid and its ring's light are read there too. Off the camera's axis it is drawn as a perspective camera draws a sphere: 36 degrees off, the shadow and the ring stand 1.24 times as long along the way from the frame's middle as across it. Drawn round as the frame projects it, the shadow was 0.4% wider round a hole a quarter as heavy beside the default one, and short along that way by the slant.
- The composite bends the light round it as a point mass does (`companionBend`): a ray seen r from it on its plane is moved in by E^2 / r, E its ring there, and carried back to the picture through the camera (`companionMoved`), on top of the main hole's lens. That puts the ring where the ray's is; near the shadow, and beyond the ring where the bend's next term counts, it is the point mass's, with no yes: G2 traces each body's lens as the main one's. From 89.4 degrees from it on, where the plane holds no point, it bends nothing.

Changes with it:

- Front Reach counts the nearer hole's own rings: `advance` hands the step the reach in that hole's shadow's radii (`frontReach`), each hole's ring over the shadow its camera sees.

Checked:

- `pnpm test` holds the rings `advance` hands the composite pass against the ray followed directly from where each hole stands (`scripts/laws/pair.mjs`, the scene run on a stand-in for the graphics context), to a hundred-thousandth, and the second shadow against the edge that ray draws to 1e-12 of a pixel, at Size 0.25, 0.5, 1 and 2 at one depth, with 3D off, with the camera nearer, with the lens half formed, round a hole of Size 2 and at two depths; two equal holes either side of the axis have one ring. Front Reach is twice the nearer hole's ring there. `scripts/laws/rays.mjs` holds `ringRatio` against the ray followed directly from 2 r_s to 100 000.
- On tracer stills at 1080p (knobs.md, "The lensed grid"), the main hole on the camera's axis and the second 648 pixels off it, each ring measured along each degree where no other line crosses it, with the other hole's stretch across the line taken out (the second hole's point mass, and the main hole's tan(beta) / tan(psi) from its traced rays): the second ring is 0.5114 of the first at Size 0.25, where the law hands 0.5118 (-0.08%), 0.7430 at Size 0.5 for 0.7420, and 1.0921 at Size 1 round a hole of Size 4% for 1.0901; each ring within 0.2% of what it is handed. Raw, the second ring stands 1.12 times as wide, the main hole's lens stretching the sky across the line there.
- On tracer stills of a square 1080 frame (D6, 10.12.2026), the second hole 36.3 degrees off the camera's axis on the frame's diagonal, a grid line of the Lensed Grid through it each way and the main hole 67 degrees off on the other side, the light read along and across the way from the frame's middle: its shadow, on an evenly lit sky, stands within 0.72 pixels of the edge the ray followed directly from its camera draws, 103.68 pixels along for 103.71 and 83.38 across for 83.38; its ring, the point behind it imaged as one lit line, within 0.57, 416.39 along for 416.06 and 324.70 across for 324.56. Drawn round as before, both were as long along as across, the shadow 19.5 pixels short along and the ring 91.5.

### The merger

The merger is the pair's own motion: `stepPair` gives the pair's last angle and `mergeSpins` the merged hole's spin. Once the two are one, `advance` builds the hole they leave (`fitMerger`, `buildMergerRing`), again only when what it is built from moves (the masses, the spins along the orbit's axis, the spin it leaves, the axis and the line they met on), and hands the composite its horizon's shape (`u_holeOval`, `u_holeOvalTwo` and `u_holeOvalFour`: the mean and h_1 to h_5 round the picture, a struck hole's oval and the pair's folded in) and its wave as a table (`u_mergerTable`, on the texture unit `mergerTable`), which the composite's wave block and the sheet read (`mergerWave`, with `u_mergerWave` and `u_sheetMerger`); a lone hole's ringdown (the Ringdown Clock, `ringing`) stands still.

- The hole a merger leaves has the spin Hofmann, Barausse and Rezzolla (2016) give (`mergeSpins` in `src/lib/companion.ts`, their fit with n_M = 1 and n_J = 2): it keeps both holes' own spins, each by the square of its share of the mass, read at their effective angles to the orbit, and gains what the orbit leaves along its axis, which Merger Spin multiplies. It points the way the two add, and is held to Thorne's 0.998 (`THORNE_SPIN` in `src/lib/units.ts`).
- It rings as SEOBNRv5HM's merger-ringdown (Pompili et al. 2023, `src/lib/merger_ring.ts`) in the model's seven modes about the orbit's axis, (2,2), (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5), and their mirrors. Each starts from its amplitude, rate and frequency at the peak of (2,2), the model's fits transcribed from pyseobnr 0.3.7 (`src/lib/merger_fits.ts`), and from the phase its inspiral leaves it there, read from the tables of the model's own runs over the scene's whole range, q 1 to 1100 and both spins from -0.998 to 0.998 (`merger_phases.ts`, `attachModel`, by the cubic in ln q and the two spins along the orbit's axis: a main table below q 30 and a finer one from it on); (5,5) starts 10 M early, as the model has it, and from its inspiral's amplitude and slope there, which the tables give too where the model attaches at the end of its dynamics and they leave the fits. Each mode's part that turns as m' about the remnant's spin starts as that part (Wigner's D^l_{m'm}) and ends in the fundamental tone of l and m' about the spin, Leaver's (`kerrTone`, l = 2 to 5); (3,2) and (4,3) are built from the spheroidal tones in their parts that turn as m or -m, with Berti and Klein's mixing. A part's mirror is its conjugate in -m', the model's h_{l,-m} = (-1)^l conj h_{lm}.
- One tensor a mode makes its shape and its wave: the electric modes, even l + m, are shapes of the horizon, H_lm / c_l; the magnetic ones twist it without a shape and sound in the wave alone. (2,2) at the peak is the unit oval, long along the line they met on, from the lighter hole to the heavier; Merger Oval times Wobble Size times the pair's strain at the peak against two equal holes' without spin (`peakStrain`) is how far it is drawn out. Its time is the pair's: an M is the two holes' whole mass, the unit the fits are in, at the pair's speed of light and Orbit Speed (`mergerUnit` in `scene.ts`), and its tones are those of the remnant's mass, the hole drawn after the merger.
- The wave is sampled once a merger, 512 samples of the strain's modes about the spin from 12 M before the peak to where its longest tone has faded, and laid as eleven harmonics of the angle round the hole of the strain it makes across the sheet's equator (`planeRows`, three texels a sample, some 0.96 µs of the main thread a sample, `layMergerRows`): whole and once a merger, and again only when the equator moves, its directions standing while the hole rings. The sky has no rows: a wave moves no picture ("Every gravitational wave"), so a camera that sways lays nothing a frame. The shaders join four samples by Catmull-Rom's cubic (`mergerSum`). The merger's wave takes over from the pair's over a quarter of a wobble either side of the moment they met, and is out until its front has passed the far corner and its table has ended (`mergerEnd`).
- The hole a merger leaves weighs the pair less what its waves carried away: (1 + Size) (1 - E_rad / M) of the main hole, E_rad by Jimenez-Forteza et al.'s fit (2017, UIB2016, `finalMass` in `merger_fits.ts`), the one SEOBNRv5HM's merger-ringdown takes, for the mass ratio and the two spins along the orbit's axis as the ringing reads them (`leaveMass` in `companion.ts`): 4.8% of the pair for two equal holes without spin, 11.4% for two of spin 0.998 along the orbit, 0.6% at q = 100. As the shadows overlap the main hole grows from its own mass toward that one while the second's goes from whole to none (`pair.growth`, `pair.merged`), so the shadow, the lens, the field's and the stars' pull and the ringing have one mass. An M of the merger's clock stays the pair's whole mass, the fits' unit.
- The waves kick the hole they leave as Lousto, Zlochower, Dotti and Volonteri's fit has it (2012, PRD 85 084015, eq. 12; `kickPair` in `companion.ts`): the masses' part (Gonzalez et al. 2007), the part of the spins along the orbit, in its plane at 145 degrees from the first, and the superkick along the orbit's axis from the spins in its plane, with the hangup terms in the spins along the axis: 175 km/s at most without spin, near q = 1:3, and 4 915 km/s at most, two holes of spin 1 at 51 degrees to the orbit with their parts in its plane opposed. Its frame is turned with the line they met on, from the lighter hole to the heavier (e1 along it, the superkick's angle phi_Delta measured from it). From the merger on the hole flies at it by the pair's clock, the world's light Orbit Speed times, and the pair's centre with it (`kicked` in `scene.ts`), so the second hole it took in, its shadow, lens, the field's and the stars' pull, the sheet's well, the flows and the waves' source go along; a superkick of 4 100 km/s carries it some 18 pixels a second of a 1080p frame.
- Once the two are one, nothing precesses: the plane and the spins stand where the merger left them (`precessPair`).
- The kerrTone table (`src/lib/ringdown_table.ts`, written by `node scripts/ringdown/build.mjs`) holds the modes of l = 2 to 5 at 40 Chebyshev nodes in sqrt(1 - spin) up to 0.999, read by barycentric interpolation, which holds every mode the solver gives to 3e-9 of itself.

Reads:

- The composite reads the horizon's harmonics in its oval (`u_holeOval_on` gates it), the sheet the table at the time each point's wave left (`u_sheetMerger_on`), the flows, Sheet Marks and the photons the sheet's text; the ring's light flickers with the shape along the line they met on (`mergerShapeAlong`).

Simplifications:

- The modes outside the seven are left out, by a yes of 09.12.2026 over `merger_ring.ts` with its three facts; at q = 10 the strongest of them, (6,6), is some 5% of (2,2), and the memory's (2,0) some 15% at any q.
- A mode's part that turns as an m' other than its own about a leaning spin keeps its spherical shape (the yes over `ring_modes.ts`).
- The kick's direction in the orbit's plane and the superkick's phase against the line they fell along, which the fit leaves open (the paper fits phi_1 family by family, 58 to 342 degrees, and takes it as random), are both taken from the line at the peak, by the yes of 10.12.2026 under the operator's standing word, with its three facts over `kickPair`: the kick's size over all phases is the fit's, its direction in the plane and the superkick's share of its largest can be wrong by any angle in every merger with spin in the plane. E15 of `docs/physics_plan.md` brings NRSur7dq4Remnant's whole vector (Varma et al. 2019) where it holds, q to 4 and spins to 0.8.
- Past q 100 the model runs where its authors' checks do not, and there (with the heavier spinning against the orbit) and in corners below it its attachment changes its rule along q: its t_ISCO is looked for only in its last 250 M of fine dynamics, and where its fit of the delay overshoots the dynamics' end it attaches at the end. The phases keep the model's, with a kink at each change, which the cubic rounds: (4,3) misses the model's phase by up to 0.103 rad and (5,5) by up to 0.461 rad and 0.030 of (2,2)'s strain at the peak, against 0.08, 0.45 and 0.022: a finding, held by a waiting law, whose repair is E19 of `docs/physics_plan.md`, the kinks read by the model's own rule. Every other mode holds within 0.047 rad and 0.019 of the strain.

Changes with it:

- The tables are made by `scripts/ringdown/v5_attach.py` on a rented machine, in three runs (`v5_job.sh`, the main grid; `v5_near_job.sh`, the near one, `--near`; `v5_fill_job.sh`, check points for the main table's steps, `--fill`), and turned by `v5_table.mjs` into `merger_phases.ts` and the laws' checks (`v5_checks.json`); each row of a run records how the model attached there (`branch`), and the main run halves the steps of q where its way of attaching changes. The fits' own checks are `v5_fits.py`'s (`v5_fits.json`). A run waits for the operator's yes.
- `mergerSum` is written twice, in `MERGER_GLSL` and in TypeScript: the mirror row `mergerSum` holds the two together.
- What a frame works out of the hole is kept while what it comes of stands (`merger_ring.ts`): a plane's weights, the shape's and the wave's apart, each with its plane and the ring's `version`, which `buildMergerRing` moves, and the shape's modes at a moment, which a frame asks for three times; whatever else comes to read the ring reads it through them or moves the version. A law of `scripts/laws/merger.mjs` holds what is kept to the same worked out afresh, to 0.

Checked:

- `pnpm test` holds the merged spin to Healy, Lousto and Zlochower's 37 runs with spins along the orbit (2014), among those the fit was made from: none further than 0.0040 from its run, the mean 0.00048 and the rms 0.00158 against the fit's 0.00198; two equal holes without spin leave 0.68646, Scheel et al.'s; a second hole of 1e-4 of the mass leaves what a test body's last stable orbit holds within 0.06% at spins -0.9 to 0.9; spins at a slant add as the paper's magnitude has them (`scripts/laws/pair.mjs`).
- It holds the merger to pyseobnr (`scripts/laws/merger.mjs`): the fits at ten points from equal holes to q = 99 and spins of 0.95, to 1e-13; at 300 points between the table's, of q 1 to 30, the phases leave at most 0.022 of (2,2)'s strain at the peak (0.08 rad where a mode holds a tenth of its largest, 0.45 for (5,5)); the ringing from the peak to 50 M after at 40 of them, about a spin along the orbit's axis mode by mode within 0.006 of (2,2)'s peak ((2,2) 1.3e-5, (5,5) 5.1e-3, the model's own edge 10 M before the peak) and about a spin against it as the stretch along any direction within 0.003 of the unit oval's. Wigner's rotation leaves the stretch along any direction the same in either frame at each mode's start, to 1e-12 of it; equal holes with equal spins along their axis ring in no mode of odd m; at the peak the hole is drawn out along the line they met on and in across it, by more than 2/3 of its radius, and as tall as it was along the axis; the table's cubic gives the slide to 1e-4 of the unit oval's. The tones of l = 3 to 5 are Berti, Cardoso and Starinets' to 1e-7 (`scripts/laws/ringing.mjs`).
- `pnpm test` holds the kick to the paper (`scripts/laws/pair.mjs`): the most two equal holes of spin a are kicked, and the angle to the orbit it comes at in whole degrees, are its Table VII's to the printed digit at a = 0.1, 0.5, 0.707, 0.91 and 1 (369 to 4 915 km/s); holes without spin reach 175.2 km/s at q = 0.362; a hole of 1/1100 of the main one's mass is kicked under 1 km/s; the kick is the paper's formula, transcribed again in the law, to 1e-9 for four pairs of masses and spins, and turns with the line and the spins about the axis. Through `advance` the hole flies 2 s at the fit's velocity to 1e-13, a superkick of 4 120 km/s and q = 0.4 without spin, the second hole, the pair's centre and the waves' source with it.
- Through `advance` (the scene on a stand-in, `scripts/laws/pair.mjs`), the hole two leave has one mass: its shadow, the radius the field's step pulls by and its Einstein ring are (1 + q) times the mass its ringing is worked out for, to 1e-9, for equal holes without spin and of spin 0.8 and for a second hole of Size 0.25; without spin that is (1 + q) (1 - E / M) by Barausse, Morozova and Rezzolla's fit (2012) to 0.015% and 0.098% of the 0.1% allowed. An M of the pair is 0.02566 s at the defaults; the composite's eleven harmonics are the model's shape to 4e-8 of Merger Oval's as they meet and 0.5 s on; equal holes leave no harmonic of odd order however their spin leans, and spins along their axis no mean, while spins in their plane leave a spin leaning 30.1 degrees whose outline gains a mean of 2.4% of Merger Oval's in 0.5 s; and `scripts/laws/merger.mjs` follows every frame of a whole merger, the camera still at Orbit Speed 1 and swaying in 3D at 0.05, 0.15, 1 and 4 (3 803 frames of its wave at 0.05): the table the card was last sent is the whole table's rows to 1e-15 of each sample's largest texel over every sample the frame's sky can read, the sheet's whole to 1.2e-7, and the law fails a window one sample short at either end, a far corner taken a tenth nearer, rows not laid again when the camera turns and a widening not sent. The mirror row `mergerSum` holds the GLSL's sum to the TypeScript's to 3e-16 in doubles and 5e-7 on the card.
- A waiting law holds the table's reach against the scene's (q 1100, spins of 0.998) and asks for a check point in every step of its grid: today it stops at q 99 and spins of 0.99, and two steps of q, 30 to 50 and 50 to 99, hold none.

### A struck hole rings in its tones

A hole struck by the Ringdown Clock rings in the five l = 2 modes about its spin's axis (`src/lib/ring_modes.ts`): the strike pushes the horizon toward an oval in the ring's plane (the pair's while there is one, Lone Ring Tilt's otherwise), and the part of it that turns as m = 0, 1 and 2 about the axis rings with that m's prograde and retrograde tones, started so that the horizon starts round and moves along the strike alone. Without spin the five tones are one and the oval swings along the strike as a bell does. `advance` reads the terms two ways: the oval now, on the picture (the mean and h_2 of the horizon's harmonics, `u_holeOval` and `u_holeOvalTwo`, with the merger's); and along the sheet's two directions (`ringForms`, rows `u_sheetRing0` to `u_sheetRingForm4`), which the sheet sums by `ringTone` at the time each point's wave left. Its wave's size is the one tensor of the horizon and the wave (`RING_STRAIN` in `ring_modes.ts`): h D / 2 = c_2 S r_s / 4 for Wobble Size S, a strain a quarter of S at the shadow's edge, a stand-in for each tone's own ratio of its shape to its strain far away, with its yes of 10.12.2026 over the constant and its package, F14 of docs/physics_plan.md.

- Wobble Pitch and Wobble Length are multiples of the hole's own tones: 1 is nature's for its spin, by the world's light (`world.light`), the one the pair, the blast's light front at Light Crossing 1 and a photon on the sheet keep: each crosses 10 radii of the hole in the same time, which `pnpm test` holds to 0.4% (`scripts/laws/world.mjs`; the photon's is Shapiro's delay). The wave a struck hole sends runs at it too, and is off once its last ripples are past the far corner at it (`waveLife` in `advance`).
- Simplifications with a yes of 09.12.2026, by the operator's standing word, each with its three facts over its code: each mode keeps the shape of a hole without spin (spherical, not spheroidal: `ring_modes.ts`), a struck hole rings in its fundamentals alone (`ring_modes.ts`), and the lens and the photon ring take the oval's stretch at every distance (`composite_shader.ts`) until F9 of `docs/physics_plan.md`.
- The oval is first order in the squash, which holds to within 1% of the radius up to Wobble Size's top, 0.1, and Merger Oval's, 1.

Changes with it:

- A new thing that rings joins its terms, or reads them as `ringShape` with `shapeForm` and `ringForms` do. The hole two leave rings otherwise, in modes of l up to 5 that no quadratic form holds ("The merger" above): its shape goes out as the horizon's harmonics and its wave as its table.
- The oval's stretch is a share of the radius in each direction, whatever rings it: a struck hole's oval is the mean and h_2 of the harmonics the composite reads, (xx + yy) / 2 and (xx - yy - i xy) / 2.
- `ringTone` is written twice, in `RING_GLSL` and in TypeScript: the mirror row `ringTone` holds the two together.

Checked:

- `pnpm test` holds `kerrTone` to the five l = 2 modes Berti, Cardoso and Starinets publish, within 1e-7, at eleven spins from 0 to 0.998 for m = 2, to 0.99 for m = 1 and to 0.9 for the others; past that their tables part from Leaver's method run to convergence (3e-3 at 0.998 for m = -2, where their rows swing near 1), and the modes are held to the solver's own there (`scripts/laws/ringing.mjs`).
- It holds a lone horizon's ringing at Wobble Pitch 1 and Wobble Length 1 to the l = 2 mode of a hole without spin, omega M = 0.37367 - 0.08896i, its shadow sqrt(27) M wide.
- It holds the strike: without spin the shape is e^{-g t} sin(w t) times the strike's oval about any axis to 1e-12; at spins 0.3 to 0.998 about four axes it starts round and moves along the strike at a still hole's pace; struck in its equator a hole rings in m = 2 and -2 alone, along its axis in m = 0, 2 and -2; without spin the sheet's wave is the bell's; the composite is handed Wobble Size times the shape on the picture.

### The spiral wave

The spiral wave's size is the quadrupole formula's at Waves 1: a pair a apart sends the strain h to the distance D, a stretch h D / 2 there, (2 / 27) Size over the gap in main hole radii (`WAVE_SHARE`), 1 / 27 of a radius as two equal holes touch. Waves' top, 13.5, is a strain of 1 at the shadow's edge of two equal holes touching, where the formula's weak field ends.

- It trails the pair on the sheet: a crest at a distance stands where the line between the two stood when it left. The sheet counts its angles along the equator's two directions, so where the equator faces the other side from the pair's plane the pair runs the other way round on it (`pairTurn` in `space_grid.ts`), and its arms with it. `pnpm test` holds it straight on, turning either way, and in 3D with the orbit tilted 30 and 150 degrees from the sheet (`scripts/laws/pair.mjs`).

### Every gravitational wave

A gravitational wave moves no picture. Light that crosses a wave on its way past the wave's source is not bent by it at the order of the strain there: the wave zone's parts, which fall as 1 over the distance, cancel along the ray, and what bends the light in time is the source's near field, its changing quadrupole, which falls off faster (Damour and Esposito-Farèse 1998, PRD 58 044003, gr-qc/9802019; Kopeikin and Schäfer 1999, gr-qc/9811003, the same in a second gauge). The scene draws that near field already: the two holes' lenses, moving as the pair moves, and a ringing horizon's oval (its bend at its own distance is F9 of docs/physics_plan.md). So the composite has no wave and slides no pixel by one, the light in front of the holes included, and the sky, the Lensed Grid, the stars and the particles do not ripple. Until F6 (10.12.2026) the sky was slid across the wave's way by the source's shape turned an eighth of a turn, its n-t part, a shear a wave going along n has none of, 45 degrees from the strain the sheet drew.

The sheet draws the wave as a diagram of space (`sheetWave` in `sheet_glsl.ts`, its twin `sheetWaveAt` in `space_grid.ts`):

- Its height is Wave Lift times h R / 2 where the wave's strain is h, R the shadow's radius: the stretch the wave gives one shadow radius of space across its way, a diagram's height with no value of nature's (`real: 'none'`).
- It draws the transverse strain, -2 h_tt for t across the way the wave goes along the sheet: the pair's quadrupole, long along the line the two stood on when it left; a struck hole's tones, its shape as it left read along the direction from the hole; the merger's table, the strain of its modes along the equator.
- The strain falls as 1 over the distance from its source, the leading term of the field the source's stress sends, 2 G d2I/dt2 / (c^4 r) at the time it left (Lorenz's gauge), which holds down to the source's own size: the orbit of the farther of the two (`pairSource`), or the horizon of the hole that rings (`gravityWaveRadius`, r_s).
- Within the source it is the one at the source's edge, in size and in the time it left: the source's stress lies on its orbit or its horizon, and the leading term of the field a slow shell sends is the same everywhere inside it. So the sheet is whole across the edge, where the shape that stood inside before (the square of the distance, with no law) had none.
- Every wave runs at the world's light (`world.light`).

Changes with it:

- A new wave is drawn on the sheet alone, its strain transverse, 1 over the distance from its source and the one at the edge inside it, and joins `sheetWave`, its twin and the mirror row `sheetWave` of `scripts/mirrors/rows.mjs`.
- `pnpm test` holds it (`scripts/laws/waves.mjs`): the lift times the distance is the same wave met farther out, to 1e-9, for the pair, a struck hole's tones and the merger's table; within the source it is the edge's to 1e-12, and across the edge it steps by under a millionth of itself a billionth of the source either side; the pair's lift is -2 h_tt of its quadrupole worked out by the transverse traceless projector, to 1e-9; through `advance` a struck hole's reach is c_2 S r_s / 4 times R and its source r_s, to 1e-12, and a pair's the quadrupole formula's from the orbit of the farther of the two. The mirror row `sheetWave` holds the GLSL to its twin to 8e-14 in doubles, 6e-5 in the model of a card and 2.4e-5 on the RTX 3070 (`lab.mjs mirrors`).

## Orbiting stars

They leave lines, not a picture.

- `stepOrbiters` (`src/lib/orbiters.ts`) integrates at most `MAX_ORBITERS` stars in the scene's three coordinates, each born in the hole's `equator` tipped about a node of its own and then moved by its motion alone, so a spin axis that turns later precesses its orbit.
- It hands the renderer one row a frame (a new one every `STRETCH_SECONDS`, three numbers a point), which goes up in one `bufferSubData` into a ring of rows on the GPU; the orbit program draws the whole layer anew each frame around the hole at the camera's zoom, turned by the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`), no turn with 3D off, and the composite pass reads it only while `u_orbits` is 1.
- How a trace ages (`dimmed`) is told in `orbiters.ts`.
- A star's place is in Schwarzschild radii of the main hole as it is now and its velocity the proper one, in the speed of light (GM = 0.5). Its time runs by the world's light (`world.light` in CSS pixels a second, over r_s), Orbit Speed times: 1 is the real thing, and a negative one runs it backwards.

Its laws, the same the field's step keeps:

### Gravity is the Schwarzschild geodesic's

Gravity is the Schwarzschild geodesic's, exact in the star's proper time: -(GM / r^3) (1 + 3 L^2 / r^2) times its place, L = |x cross v| (the pulls of `stepOrbiters`' loop, which holds a star's place and velocity in its own names and works its distances out once for both halves of a kick).

- The pull is along the radius, so it leaves L as it was and the leapfrog runs backwards exactly, which is how a negative Orbit Speed reverses the orbits.
- A new orbit's energy and angular momentum come from its two turning points in the effective potential -GM / r + L^2 / (2 r^2) - GM L^2 / r^3 (`spawnOrbiter`); a pass asked for inside (3 + e) / (1 + e) Schwarzschild radii, where no orbit turns back, is given Newton's angular momentum and falls in.

Checked:

- `pnpm test` holds it by the star's own clock (`scripts/laws/stars.mjs`): an orbit of a = 500 Schwarzschild radii and e = 0.5 turns its pericentre by 6 pi GM / (c^2 a (1 - e^2)) a pass within 1%; the energy stays within 0.1% of itself over 1000 turns with no drift, and L to rounding; a circle of 2.5 radii moved 1% inward falls in within 5 turns while one of 4 holds outside 3.3; a thousand frames forward and back return a star to its place.
- A change to a pull or to the kick is run against them.

### The spin

Round a spinning hole a star moves by Kerr's law, the one the field's matter moves by ("A step is a half kick, the move and a half kick"), from `kerr_orbit.ts` itself, in the body's own Schwarzschild radii and double precision: the constants where a substep starts, held through it, half a kick, the straight drift, the substep's whole turn of the place and the velocity about the spin's axis, half a kick. Spin Drag multiplies the turn of space and its push, as Frame Drag does the field's. The second hole's Newton's pull, per a star's own time, is counted in s by Sigma / r^2.

- A new orbit round a spinning hole is Kerr's of the same turning points and the same tilt from the spin's axis (`orbitHeld`: Schwarzschild's orbit carried to the spin by Newton's method on Carter's R), its velocity that orbit's where it starts (`orbitMotion`); where the spin leaves none bound it keeps Schwarzschild's, and falls in.
- A star's light climbs out by the lapse of a clock that does not turn against space there (`kerrLapse`), and Far Clock reads Kerr's d tau / dt (`kerrClock`).
- `measure()` reads such a star by the same law (`measureStars`): its energy (E^2 - 1) / 2 of Kerr's E, its angular momentum sqrt(L^2 + Q), and its turning points the zeros of Carter's R, looked for in steps of a hundredth of its distance and closed on by halvings (`pnpm test`, `scripts/laws/measure.mjs`: an orbit laid between 6 and 12 r_s round a spin of 0.9 reads both to 1e-14 of them, a spherical one at 8 r_s to 9e-8, and a star at rest 2 r_s out falls in with no nearest).

Checked, by `pnpm test` (`scripts/laws/kerr_matter.mjs`):

- A circle in the equator goes round in Kerr's 2 pi / Omega by the far clock, with the spin and against it, to 1e-5 of a turn's angle in 20 turns, and keeps its radius to 6e-5.
- A star 1.2 r_s out, outside the last stable orbit of a spin of 0.9 (1.16 r_s), holds for 50 turns, within 0.7% of its radius in substeps of 0.03 r_s / c and 6.5% in the stars' finest of 0.12, where the weak pull back to the circle so near that orbit lets the leapfrog's own error swing it; round a hole that does not spin the same star falls in within a turn.
- The node of an orbit of a = 100 r_s, e = 0.3, tipped 30 degrees round a spin of 0.9 turns at Lense-Thirring's 2 G J / (c^2 a^3 (1 - e^2)^(3/2)) less the quadrupole's turn, within 0.9%, the law's next order being 1.5%.
- A tilted, eccentric orbit round a spin of 0.998 follows the geodesic followed directly in Boyer-Lindquist coordinates: 2.2e-3 of its distance apart after three turns in substeps of 0.12 r_s / c, 4.04 times less in half as long (the second order).

### The second hole

The second hole pulls by Newton's law from where `advance` places it off the main one, less the pull it gives the main hole, whose frame the stars ride, reckoned from no nearer than the gap inside which the pair turns no faster (Orbit Floor), as the main hole moves in the scene; its mass is what the main hole has not taken of it yet (`pair.merged`), in the main hole's mass as it has grown (`pair.growth`), so the two weigh together what the pair weighs less what its waves have carried away, all the way into one (`leaveMass`).

- It takes a star at its own surface of no return, Event Horizon of its own horizon (`noReturn`), which a planet in the main hole's stead does not move: with Planet Surface 1.5 a star 2 of its Schwarzschild radii from it flies on, and one 1 from it is taken (`pnpm test`).

### Far Clock

Far Clock (`gravityFarClock`) lengthens each substep by 1 + Far Clock (d tau / dt - 1), d tau / dt = (1 - 1 / r) / sqrt((1 - 1 / r) (1 + u_t^2) + u_r^2) where the substep begins and 0 at the horizon and inside it.

Checked:

- The geodesic's laws are those of the star's own clock. At Far Clock 1 a substep's length follows where it begins, and the leapfrog is no longer its own mirror: the same way back misses its place by 0.003 of a radius, and the energy drifts by 8e-6 of itself in 1000 turns. `pnpm test` prints the way back as a law that waits (E6).

### Capture is at the horizon's sphere

Capture is at the horizon's sphere: Event Horizon (`horizonScale`) of Schwarzschild radii from the centre by the true distance, never nearer than `LEAST_CAPTURE` while it is above 0, or a planet's surface where that is larger.

- A star's light is dimmed by its climb out of the well, (1 - 1 / r)^(2 Redshift), and by the second hole's the same way.

## The finish: the bloom and the grade

The frame's last pass, and gated.

- While a frame blooms (Bloom, `bloom`, above 0) or is graded (`frame.grade.on`: a setting of the grade off its neutral value), the composite pass and the sheet draw into a half-float texture instead of the screen (unit 9), and `finish` in the renderer lays it on the screen through one program (`finishFragmentShaderSource`): the bloom's halo, the grade, a dither.
- With neither, the frame goes straight to the screen, with no pass, no texture bound and no change to the composite program.

Changes with it:

- Whatever is drawn over the finished frame goes in before the finish, so it blooms and is graded too; a film's fade, shapes and captions are a 2D canvas over the scene's and take neither.

### The bloom

`bloom` in the renderer halves the frame's light above the threshold into half-float levels (as many as Bloom Reach asks, at most `BLOOM_LEVELS`), adds them back up and leaves the first for the finish pass to lay over the frame.

### The grade works on the light before the knee

`readGrade` (`src/lib/grade.ts`) turns the settings into a few numbers a frame: one colour the light is multiplied by (2 to the power Exposure, the temperature's white, Tint), the contrast and its pivot, the saturation, the colour black is lifted to.

- The white is a black body's colour at Temperature over daylight's (`kelvinWhite`), worked out again only when Temperature moves.
- The pass undoes the composite pass's knee (`softKnee`, Highlight Knee), multiplies, bends about the pivot by a power, mixes with the luma, does the knee again and then lifts black, so nothing a grade raises is cut to a flat white and black stays black under everything but Shadows.

Changes with it:

- A change to `softKnee` goes into the finish pass too. No check holds it yet (G8).
- A new control of the grade is a number of `GradeSettings` and a term of that block, with its neutral value named in `readGrade` and `isGraded`, so a neutral grade takes no pass.

### The frame is cut to 8 bits once

It reaches the finish in half floats, so the grade works on more than the screen takes, and the pass adds half an 8-bit step of noise fixed to the pixel as it cuts it.

- That dither is the page's: a video's encoder smooths it away.

Checked:

- Measured on the development machine (RTX 3070, 1080p, the browser's encoder on the card at quality high, a nebula without grain under a vignette), the same dither in the composite pass left the decoded frame as banded as without it (0.74 of the gradient's pixels in runs of 12 px and more of one value, with and without) for a quarter more bytes, so the composite pass has none; the film look's grain breaks the bands from Film Grain 0.04 (0.02 of the pixels, against 0.73 at 0.01 and 0.66 at 0.02).
