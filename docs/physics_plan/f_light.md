# F. Light: where the picture leaves nature

Matter is drawn on the screen and bent afterwards as if it were sky, and every place that colours light does
it its own way.

### F4. Light takes time, where it is free

Sources: light 2.9.

- **Now.** Every image reads the scene as it stands this frame. A ray that goes half round the photon sphere
  arrives about 16 GM / c³ later than the direct one; only the Horizon Grid and the light on the sheet count a
  delay. The tilt of the camera's present a change of frame gives (relativity of simultaneity) waits for
  light that takes its time (`docs/scene/flight.md`, "A change of the flight pushes everything at once", its
  three facts).
- **Target.** The flows have no state: `placeAt` gives a particle's place at any time. The traced disc draws
  its map of the equator at the time each crossing's light left, one map a crossing. For the field a delay
  needs the records of earlier frames, which is memory and a pass: not taken here.
- **Done when.** A film of a single bright clump in a traced flow: its second image lags its first by 16
  GM / c³ within 10%, in the scene's own light (`world.light`).

### F9. Light round a ringing horizon is bent at its own distance

Sources: shadow ringing to first order round a hole without spin (arXiv 2509.24479); `ring_modes.ts`, and the
yes of 09.12.2026 over the oval in `composite_shader.ts`.

- **Now.** A ringing horizon is drawn by measuring every distance of the composite in its oval
  (`u_holeOval`): the shadow, the photon ring and the lens are stretched by the oval's share at every distance
  from the hole. At the Einstein ring, some 1.7 shadow radii out at the default lens, nature's wobble is
  several times smaller than the one drawn: some 5 px at the default Wobble Size on a 1080p frame, 15 px at its
  top.
- **Law.** Light that passes a ringing hole is bent by the ringing's own field along its path, to first order
  in the squash; its wave, far out, bends none of it at the order of its strain (`docs/scene/waves.md`, "Every
  gravitational wave"). At the shadow's edge the bend is the oval's share (arXiv 2509.24479); further out it is
  the perturbed metric integrated along the ray, which falls as a quadrupole's field does. No paper gives it
  past the shadow's edge: it is solved here, from the modes' own radial functions.
- **Target.** For each of the five l = 2 modes and each spin, the first-order change of a ray's bend at each
  distance and angle round the hole, solved ahead into a table as the magnetar's field is
  (`magnetosphere_table.ts`), read by the composite a pixel while a hole rings in place of the uniform
  stretch; the shadow's edge keeps the oval's share. `scripts/ringdown/strain.mjs` (F14) solves each tone's
  Teukolsky functions and its psi_0 by the Teukolsky-Starobinsky identities, but only at the horizon and far
  away: the metric along the ray is their reconstruction between, which this package adds.
- **Done when.** A law: the table's change of the bend at the shadow's edge is the oval's share within 1% at
  spins 0 and 0.9, and at 3 and 10 shadow radii it is its law's within 1%; a still of a struck hole at Wobble
  Size 0.1 shows the Einstein ring wobbling by the table's share.

### F20. The orbiting stars and the flows drawn as strokes take the shift

Sources: light 2.16; F1 (11.12.2026), `docs/scene/light.md`, "One shift of light".

- **Now.** F1 gave every shifted light one text, `SHIFT_GLSL`, and left out two that are not shifted at all.
  The orbiting stars (`orbiters.ts`, the orbit program of `line_shaders.ts`) are dimmed by the climb alone,
  (1 - r_s / r)^(2 Redshift), which is g^4 at Redshift 1 but takes no Beaming, and are never coloured and
  never Doppler shifted, though a star near the hole moves at half light's speed. The flows drawn as strokes
  (`flowVertexShaderSource`) are not shifted, where the same flows in the traced disc are (`discShift`).
- **Law.** A star or a flow's matter moving at beta toward n is seen shifted by g = sqrt(1 - beta^2) /
  (1 - beta . n), and by the climb; its light g^Beaming, its colour as F1's (the palette's turned by
  `shiftTint`, a flow's gas under Disc Heat a black body at g T).
- **Target.** Each stretch of a star carries its g at both ends (its velocity is the main thread's), and the
  orbit program lights and tints it through `SHIFT_GLSL`; the climb's power is Redshift times Beaming over 2,
  as the step's `climbedBy`. The flow program takes the circular orbit's g where it draws a piece, as
  `discShift` does, through the same text.
- **Done when.** A law: a star's light at the defaults is g^4 of its unshifted light at g = 0.5, 1 and 2, its
  climb included; a still of a flow drawn as strokes and the same flow traced shows the same bright side.

### F24. A line that sweeps round a hole's ring is drawn along its arc

Sources: F3 and F19 (stills of the Traced Disc preset at Traced Disc 0, 11.12.2026); `docs/scene/front.md`,
"The image".

- **Now.** A piece of a line (a flow's stroke, a stretch of a star's trace) is drawn straight between its two
  ends' images, and one whose ends the rays move more than a sixth of a turn apart is dropped (`rayTorn`).
  Matter nearly straight behind a hole sweeps round its ring faster than its pieces are short: the Traced Disc
  preset's flow drawn as strokes has a notch in its arch over the shadow and in its second image under it,
  where the traced disc is whole, and the pieces left beside the notch cross it as straight bars, as wide
  as their images since F19.
- **Law.** The image of a path is the curve of its points' images.
- **Target.** A piece cut where its image turns: more pieces of a trail near a hole (a flow's `FLOW_SEGMENTS`
  are even in time), or a quad bent along its image by more corners; none dropped while its image stands
  outside the shadow. The flows' and the orbits' microseconds before and after in `docs/frame_cost.md`.
- **Done when.** A still of the Traced Disc preset at Traced Disc 0: its arch and its second image whole, as
  the traced disc's are.

### F25. A blast's light through the far field of a turning pair

Sources: F16 (11.12.2026, `blast_echo_moving.ts`; `docs/scene/lens.md`, "What the moving pair's light leaves");
E17 (`pair_metric.ts`; `docs/scene/companion.md`, "The field of two holes").

- **Now.** The echo's light keeps the pair's metric at every distance, and that metric is the near zone's: its
  motion terms turn with the holes in the same instant however far off the light stands. Past c / Omega from the
  pair (13.6 r_s at Size 1 and Distance 2.2, 103 at Size 0.7 and Distance 8; the default camera stands 24 to 29)
  light crosses a field that swings in place, the lapse's (n . v)² term by 0.022 r_s / r round the closest pair,
  where nature's field left the holes a light-time before. The card's steps, which grow with the distance, do not
  resolve the swing: a shot of the sheet's table stands up to 0.016 r_s from the fine light 400 r_s from the
  closest pair, 4e-5 of its light-time, and the fine light follows a field nature does not have there.
- **Law.** A moving body bends and delays light as the body it was at the retarded moment, t_r = t - |x - x_a(t_r)|
  / c (Kopeikin and Schäfer 1999, the Liénard-Wiechert potentials of the linear field); the near zone's metric
  is its expansion in that delay, good within c / Omega.
- **Target.** Past a distance the law names, light's pull and clock take each hole where it stood at the light's
  retarded moment on its circle (a round or two of the equation a pull), joined to the near zone's metric
  without a step; the card's steps hold what swing is left. Whether the step's field for matter follows is its
  own finding: matter stays in the frame, mostly within c / Omega.
- **Done when.** A law holds the blast's light-time to places 50 to 1 000 r_s from the closest pair against the
  retarded field followed finely, within the row's bar; the composite's and the sheet table's time against
  master is in the commit.

### F26. A blast's light where a hole outruns it

Sources: F16 (11.12.2026, `blast_echo_moving.ts`: `movingMarch`, `echoMovingLeg`).

- **Now.** Light Crossing slows the blast's light against the world's and Orbit Speed speeds the pair's time.
  Where Light Crossing times Orbit Speed times a hole's Kepler speed passes 1 (0.21 c round the closest pair: a
  product of 4.8) a hole outruns the blast's light. The march holds a step to the hole's run within 8 radii of
  its circle and has 96 steps; a shot's search takes the light a hole bends to lie round the one direction the
  light meets the hole in. At a product of 10 round the closest pair the search finds no light for some 360 of
  930 places that shots over the whole sky reach, and the sheet shows them unlit; light slowed twenty times runs
  out of steps.
- **Law.** The light's path is the null geodesic of the pair's metric with the holes at the light's time, at
  whatever pace the knobs give the light; a place is lit at the least of its images' times, however often a hole
  has passed the light.
- **Target.** A search that finds the first arrival where a hole passes the light more than once: the launches
  over the whole sky kept as a table of landings and inverted, or the front followed over the sheet in time;
  and steps enough for light slowed twenty times. Its cost is the sheet table's pass, traced when its pair
  changes.
- **Done when.** A law at products of 10 and 20 round the closest pair: every place that shots over the whole
  sky reach is lit, its light-time within the row's bar of the least of theirs; the sheet table's time against
  master is in the commit.

### F28. Round a spinning hole a particle's shift takes the speed the observer who turns with space measures

Sources: F21 (11.12.2026), `heldStill` in `step_light.ts`, `docs/scene/light.md`, "One shift of light".

- **Now.** Round a hole that does not spin a particle's Doppler takes its motion as the observer at rest
  beside it counts it (`heldStill`), the one the climb is taken by. Round a hole that spins the climb is the
  clock that does not turn against space (`kerrLapse`, the observer who turns with space), but `heldStill`
  leaves the motion as the step keeps it: Kerr's w, dr / ds along the radius with ds = (r^2 / Sigma) dtau, and
  the turn of space that carries it (`carried / lived`), which near the horizon understates a fall's speed
  as the bare dr / dtau did round a still hole, where it lit a fall from rest 26 times too blue at
  `LEAST_CLIMB` [inferred: not measured round a spin]. The way the light leaves is Ray Image's table, a still
  hole's, in the measure of the spinning hole's outline.
- **Law.** g = 1 / (-p . u) for a photon of energy 1 at the camera, which with the observer who turns with
  space is alpha / (gamma (1 - v . n)): v the body's speed that observer measures (along the radius
  sqrt(Sigma / Delta) dr / dtau, along theta sqrt(Sigma) dtheta / dtau, round the axis its turn less the
  frame's, omega, times A sin(theta) / sqrt(Sigma)), n the way Kerr's ray to the camera leaves it there.
- **Target.** `heldStill`'s twin for a spinning hole from the constants a piece holds (`kerrHeld`), and the
  way the light leaves from Kerr's ray to the camera (the lens's `kerrAim`), for each image.
- **Done when.** A law: the shift of matter on Kerr's prograde and retrograde circular orbits in the equator
  at spins 0.5 and 0.9, seen edge on, against Kerr's null geodesics followed directly (`kerrSky` in
  `scripts/laws/direct.mjs`), within 1%; the step's microseconds before and after in `docs/step_cost.md`.

### F30. A spinning pair's echo costs the composite what a turning pair's did, and the boosted light what the still did

Sources: F27 and its table (12.12.2026: `pair_clock.ts`, `clockTable`; `blast_echo_moving.ts`, the march and the
leg); `docs/composite_cost.md`, "The composite"; friction/measuring.md, "A composite variant's cold compile".

- **Now.** Round a pair whose main hole spins (Spin 0.9, the plane turned by precession) the composite reads 16.9
  to 17.1 ms on the RTX against 12.1 to 12.5 for the same pair before F27, and the frame 20.8 to 21.0 ms, past a
  60 Hz frame; at Inspiral 1, 10.8 against 6.6 to 6.8. Reading the clock is not it: read at the line's place only
  (6 texels of 18) or without the spins' Hermite, the composite reads the same; a stub that lays the holes amiss
  reads 4.8 to 7.0. Unexplained beside it: the leg's mirror (`echoMovingLeg, round a turning pair`) on the card
  grew from 1.6e-4 to 9.8e-4 (bar 0.02) with the table, the most at the closest pair at Inspiral 1 and Precession
  1, place (5, 3, 1).
- **Law.** The light's own: no term leaves the march; the frame's time is what it costs.
- **Target.** First from the compiled code, ANGLE's HLSL of the variant through `fxc /T ps_5_0 /O3`: the march's
  steps a pixel round a spinning pair against the turning pair's before F27 (whether the pair as it moves makes
  each ray's march longer, its stride or `swift`), the slots of a stage, the temporaries the loop holds; then one
  bench round per hypothesis. The leg's mirror read on the card against Node's model of it, place by place.
- **Done when.** Round the pair at Spin 0.9 with the second hole at Spin 0.7 the frame's draws read under 16.7 ms
  (`bench.mjs passes --rate 60`, a Blast Clock held), every law and mirror holding; the leg's growth explained or
  undone.
- **Now, the boosted light (E36, 12.12.2026, the branch `e36-echo-boosted`, `19ea8cde`).** E36 moves the echo's light by each moving hole's own field boosted, nature's law for holes that move,
  and it costs a blast between moving holes half again its frame and more. `bench.mjs passes --rate 60`, Blast
  Clock 3, against `ebf34ac1`'s still fields, two runs each, alternated, us:

  | Pass | Size 0.7 turning, master | landed | Spins 0.9 and 0.7, master | landed |
  |---|---|---|---|---|
  | composite | 7 431, 7 489 | 12 748, 12 783 (1.71) | 16 938, 17 043 | 24 574, 25 875 (1.48) |
  | echo sheet table | 1 854, 1 868 | 3 971, 3 983 (2.13) | 3 642, 3 641 | 5 709, 5 708 (1.57) |
  | a frame's draws | 10 063, 9 746 | 17 425, 17 416 (1.75) | 21 087, 21 185 | 30 659, 31 961 (1.48) |

  With the two parts `e36-echo-boosted` holds as well, 32 shots a texel (24 landed) and the camera's ray at half
  the still pair's share with twice the steps (`MOVING_RAY_CARD`), the composite read 24 489 and 24 898 (3.3 of
  master's), the table 4 802 and 4 815 (2.6), a frame 30 374 and 31 286; with both spins 48 447 and 46 850 (2.7),
  6 812 and 6 791 (1.9), 55 641 and 54 020. What each of the three parts costs is not known.
- **What E36 left on `e36-echo-boosted` bought.** At 24 shots 2 106 of the close spinning pair's 32 768 texels are dark by a shadow
  (F31), 369 of them lit at 32. At the still pair's share the camera's ray round two equal holes seen edge on lands
  2% to 7% off its grain at 10 of 106 grains, and one ray a hole turns round 106%; at half of it every grain
  within 0.009 (the bar 0.02), and the spinning pair's within 0.0032. The mirror row `echoMovingGrain, round a
  turning pair` waits for this package, in doubles too: 34 of the turning pairs' 560 numbers out, and since E42
  (12.12.2026) the closing pair that precesses with them, 36 of its 136, a ray the march loses by a shadow or a grain
  2% to 8% off.
- **Target, the boosted light.** The same way: each part read off the composite's and the table's assembly first,
  `node scripts/lab.mjs hlsl <before> <after>` (fxc, no turn of the card; temporaries, slots, branches flattened)
  against master's text and `e36-echo-boosted`'s, then one bench a part: `pairBoosted` for
  light against the still pull, the shots, the camera ray's share. Then a march whose step follows how fast the
  boosted field turns a ray, and a table whose search lands by a shadow (F31), at master's frame or as near it
  as the law allows.
- **Done when, the boosted light.** `echoMovingGrain, round a turning pair` holds and leaves its wait; the bench above at master's
  frame or the cost each part keeps named, in `docs/composite_cost.md`.

### F31. A blast's light reaches a place by a shadow's edge

Sources: E36 (11.12.2026, `blast_echo_moving.ts`: `movingLeg` and the sheet table's `echoMovingLeg`,
`ECHO_MOVING_SHOTS`).

- **Now.** A texel of the moving echo's sheet table is aimed with 24 shots at most. Where its light grazes a hole,
  by the edge of the shadow the hole casts from the blast, the search runs out of them before it lands: round a
  close pair of spins 0.9 and 0.7 (Size 1, 5.7 r_s apart) 2 106 of 32 768 texels were dark at 24 shots, 369 of
  them lit at 32, 698 at 48 and 975 at 96, each within 6.4e-4 of the fine light, so a band of the sheet beside
  each shadow stays unlit where light reaches it. The search re-aims round the hole's direction once a bracket
  shot lands near the place, and its first guess there falls on the hole's capture side; started instead from
  the bracket's own shot, in either frame, it lit some 950 texels more but one in six by a later image, up to
  37% late. The mirror row `echoMovingLeg, round a close spinning pair` waits for this package: its place (5, 3,
  1) r_s is dark at 24 shots and 32 and lit at 48.
- **Law.** A place is lit at the least of its images' times wherever light reaches it, as F26's law.
- **Target.** A search whose step near the critical ray is bounded by how fast the landing turns with the launch
  (the landing's angle goes as the log of the launch's distance from the critical one), or a bracket kept on the
  hole's side through the re-aim, so a texel by the edge lands in shots of the order of one in open sky.
- **Done when.** A law over the sheet table of the close spinning pair: every texel the fine light reaches is
  lit, at its first image's time within the row's bar; `echoMovingLeg, round a close spinning pair` holds and
  joins the turning pairs' row; the sheet table's time against master is in the commit.

### F32. What the composite draws with no shift of its own comes in bluer by the camera's climb

Sources: F29 (12.12.2026: `u_cameraClimb`, which the composite's shifts add); F22 (`screenLight`: the composite adds in light).

- **Now.** F29 adds the camera's own climb out of the holes' wells (`climbSeen` in `shift_light.ts`; 1.018 at
  Redshift 1 from the default 28.9 r_s, 1.22 from 3 r_s) to every shift the scene draws: the step's, the
  lines', the traced disc's, the Horizon Grid's, the rings' light and a neutron star's heat. What the composite
  draws with no shift comes in as a far camera sees it: the sky's stars, nebula, cosmic web and plasma, the
  blast's flash, light and echo, the title, a planet, a white hole; so do the sheet's own programs (its glow,
  the flash's photons, Sheet Marks), and the rings' colour, whose turn is the contrast's look with no rate a
  doubling.
- **Law.** All light reaches a camera at rest D from a hole 1 / sqrt(1 - r_s / D) bluer: its light g^Beaming,
  its colour with it (a black body's at g T, a palette's by its tint).
- **Target.** Each takes `u_cameraClimb` (the sheet's programs a uniform of their own), its light by
  `shiftLight` on the light the composite adds; the rings' tint a rate a doubling, as the Horizon Grid's.
- **Done when.** A law: the sky's light and a planet's seen from cameras 3, 12 and 29 r_s off are g^Beaming of
  a far camera's within 1%, g = 1 / sqrt(1 - r_s / D).

### F33. Round a spinning hole the lens's camera stands at rest, as the scene's does

Sources: F29 (12.12.2026); `kerr_trace.ts`'s header ("The camera is a locally non-rotating observer").

- **Now.** The scene's camera stands at rest, and F29 shifts all it sees by a clock at rest's -g_tt
  (`restWell` in `shift_light.ts`), one number whichever way the light comes. The lens round a spinning hole
  (`kerr_trace.ts`, and what reads its rays: the shadow's outline, the traced disc round a spin, the echo's
  Kerr ray) takes its camera as a ZAMO, which moves round the axis at omega varpi / alpha against the camera at
  rest: 5.5e-4 of light's speed 28.9 r_s off in the equator of spin 0.9, 0.060 at 3 r_s. Its sky is
  aberrated by that motion against the camera at rest's.
- **Law.** One camera, the one at rest the scene places (u along d/dt), whose sky the lens draws and whose
  shift F29 takes.
- **Target.** The lens's ray taken in the static observer's frame at the camera (a boost of the ZAMO's by
  -omega varpi / alpha along phi), and what reads its rays with it.
- **Done when.** A law: round spin 0.9, from cameras 3 and 29 r_s off in the equator, a ray's direction at the
  camera against Kerr's null geodesics followed directly in the static observer's frame (`kerrSky` in
  `scripts/laws/direct.mjs`), within 1e-4 rad.

### F34. Round a pair a particle's climb and the camera's are the pair's lapse

Sources: F29 (12.12.2026, the yes over `cameraClimb` in `scene.ts`); `pair_metric.ts` (`pairMetric`).

- **Now.** Round two holes the step adds the doublings of each hole's well to a particle's climb
  (`climbedBy` in `step_space_light.ts` and `step_sheet.ts`), the product of the two lapses, and F29 the
  camera's the same way. The pair's own -g_00 (`pairMetric`) holds the interaction and the holes' motion
  besides: from 12 r_s off, two equal still holes 4 r_s apart give the camera a g 0.8% off it, 10 r_s apart
  0.11%; a quarter as heavy 30 r_s off, 0.002%.
- **Law.** Light climbs out of the pair's metric: g = sqrt(-g_00 at the source / -g_00 at the camera).
- **Target.** The step's climb through the lapse of the pair's field it already lays (`pairAt`), and the
  camera's through `pairMetric` once a frame, so a body at rest beside the camera is still seen unshifted.
- **Done when.** A law: a body at rest 10 r_s from each of two equal holes 10 r_s apart, seen from a camera 29
  r_s off, shifted as the pair's metric says within 0.1%, by the step and the camera together.

### F35. The bloom spreads light, and the grade's exposure multiplies it

Sources: F22 (12.12.2026: the composite adds in light and takes the gamma once, before the film); `finish_shaders.ts`.

- **Now.** The finish reads the composite's screen's numbers: the bloom takes what passes Bloom Threshold of
  them, blurs it over its levels and adds the halo to the numbers (`bloomDownFragmentShaderSource`,
  `finishFragmentShaderSource`), and the grade undoes the knee and multiplies the numbers by its gain
  (`readGrade`: 2^Exposure, the temperature's white, Tint), so Grade Exposure 1 multiplies the light by 2^2.2,
  4.6, and a halo adds to the numbers, not to the light: as the composite's ring did before F22, whose 0.5
  over a light of 0.25 made 2.3 times the sum of the two lights.
- **Law.** A lens's scatter spreads light, a convolution of it, and a stop of exposure doubles it.
- **Target.** The finish makes the frame light (the knee undone, then the gamma), blooms and grades it in
  light, and takes the gamma and the knee again; Bloom Threshold a level of light.
- **Done when.** A law reads the finish's text: Grade Exposure 1 doubles a pixel's light within the card's
  rounding, and the halo of two sources over one another is the sum of their halos.
