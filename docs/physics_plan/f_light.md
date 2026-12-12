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
leg); E36 (12.12.2026, each moving hole's field boosted; its branch `e36-echo-boosted`, `19ea8cde`); F30's two
parts (12.12.2026: the march's step held to each hole's turn and short of the merger, 32 shots; light's own boosted
pull, `lightBoosted`); `docs/composite_cost.md`, "The composite" and "What sets it"; friction/checking.md, "A march's
error and cost per share".

- **Landed of it (12.12.2026).** `echoMovingGrain, round a turning pair` holds, the closing pair that precesses
  among its five pairs, at the still pair's share: a step's pair-time turns each hole's velocity by a radian at
  most and stops short of the merger, and the sheet's table shoots 32 times (`docs/scene/lens.md`). Light's pull
  where a hole moves or spins is its own text of the boosted field (`lightBoosted`): each hole laid once a pull and
  each inverse taken once, the pull's slots a round 1 122 -> 843 where a hole spins and its divisions 90 -> 37
  (`bench.mjs passes --rate 60`, Blast Clock 3, against `bdfffb89`, two runs each in turn, master's in brackets, us):
  round Size 0.7 turning the composite 12 172 and 12 147 (13 146, 13 126), a frame's draws 16 570 and 16 577 (18 306,
  18 302); with spins 0.9 and 0.7 the composite 22 408 and 21 621 (24 472, 24 661), the sheet table 5 181 and 5 160
  (6 315, 6 375), a frame's draws 27 976 and 27 156 (31 172, 31 424).
- **Now.** Round a pair at Spin 0.9 with the second hole at Spin 0.7 (Size 0.7, Distance 8) a frame's draws read
  26.4 to 28.0 ms on the RTX, the composite 20.9 to 22.4 and the sheet's table, traced every frame while the Blast
  Clock is held, 5.1 to 5.2; round the same pair turning with no spin 16.6, under a 60 Hz frame by a hair. With the
  Blast Clock running the table is traced once and the composite alone holds the frame.
- **Where the time goes** (12.12.2026, measured on `e41a68ea`). Not the march's length: round a pair whose plane
  precesses the camera's rays take the steps they take round the same pair on its circle (12.03 and 12.09 a ray
  round two equal holes 5.7 r_s apart, 5.62 and 5.61 round Size 0.7 at 20.8, 1 734 rays each in Node). Not the
  integrator: steps sized by their own error (Dormand and Prince's 5(4), Bogacki and Shampine's 3(2)) took as many
  pulls a ray as RK4 by the stride. Not the clock's texels (F27: cut to 6 of 18 it read the same).
  - **The composite is its arithmetic, counted by lanes.** The card runs one operation a component, and a round
    where a hole spins runs some 2 250 of them (a write mask's width, a `dp3`'s three; 1 605 the pull, 379 the
    clock's read, some 140 the step) where fxc counts 1 280 slots. On the bench's own frame (the page's `echoFrame`
    read back, the march's twin run on every twelfth pixel each way) every pixel faces the sheet and a ray takes
    34.5 pulls: 1.6e11 lanes a frame, 15 ms at the card's peak of single floats and 21 at the 72% it reads. The
    pull run twice a round, the second's result taken times a zero the compiler cannot see (+65% of a round's
    lanes, temporaries 92 -> 104), read 1.74 of the composite (36 347 and 36 584 us against 20 871 and 21 014) and
    1.75 of the table (8 969, 8 973 against 5 126, 5 147): time follows the lanes, at 6.7e12 a second.
  - **Not the warp's divergence**: a warp of 8 by 4 pixels runs 1.02 of its lanes' pulls, 4 by 8 1.01 (twin, the
    bench's frame). **Not much the temporaries**: 24 vec4 more carried through the march (92 -> 128, 4% more
    lanes) read 1.12 of the composite (23 386, 23 560).
  - **A quarter of the pulls meet no sheet.** 2.2% of the rays, lit past the main hole near 2 r_s, run near level
    with the sheet out to 6 000 r_s, their steps held to the pair's turn (some 97 r_s), and take the loop's 384
    pulls to hand back none: 24.9% of the frame's pulls. The loop held to 192 (a probe; it cuts legs the table
    needs) read 0.89 of the composite (18 655, 18 651) and 0.76 of the table (3 939, 3 913).
  - **The sheet's table is its temporaries.** Its program carries the aim's search and its turned frames through
    the march, 125 temporaries (the composite 92; 173 components live into or past the march's loop against 122),
    and its lanes at the composite's rate come to some 1.4 ms where it reads 5.1 (32 768 texels, 114 pulls a texel,
    3.1 marches; a warp of texels runs 1.13 of its lanes'); the same 24 vec4 more took it to 54 402 and 54 240 us,
    past the registers the card holds.
  - A third of what a pull runs is left of the cuts the assembly shows: `pairStillMoved`'s eight divisions a hole,
    16 and 22 slots a round, which the card's scatter would hide.
- **The leg's growth, placed but not explained.** At (5, 3, 1) round the closing pair the TypeScript twin
  (`movingLeg`) stands 9.1e-5 off the fine light, and the card's text in Node's model of the card 3.05e-3 (in floats
  3.06e-3; 9.8e-4 on the card, E36's run), the same on master's text and on F30's: the gap is between the GLSL text
  and its twin, not in the march's steps F30 changed. The one input the two take differently is the clock, read by
  the card from its table of floats by Hermite's quintic and worked out by the twin in doubles; that it is the gap's
  cause is [inferred], to be read by the twin run on the table's read before anything changes. Under the bar of 0.02.
- **Law.** The light's own: no term leaves the march; the frame's time is what it costs.
- **Target.** Fewer rays, the option below, the one left that reaches the frame: nature's law's lanes alone hold
  the composite at 15 ms on this card at its peak, and a pass of its own for the march would buy what its
  temporaries cost, some 8%. It is a simplification and waits for its yes. Nature's law keeps two cuts beside it,
  neither reaching the frame alone: a ray stopped once it heads off the sheet farther out than the pair's field can
  bend it back (a bound on the remaining deflection, the same answer the loop's end gives; up to the 0.89 the loop
  held to 192 read), and the table's aim carrying less through the march (its 5.1 ms against some 1.4 of lanes).
- **The option of fewer rays, with its three facts.** The camera's rays marched on a grid of a quarter of the
  pixels (half each way) by a pass of their own into a texture of the grain's place and light-time, the composite
  reading the four round a pixel, and marching the pixel's own ray where they part from a straight run by more than
  the bar or one is lost or taken. It leaves out each pixel's own ray where the grain's map is smooth; it stops
  holding where the map bends within a texel (the shadows' edges and the Einstein rings, which the fallback marches,
  and a sheet seen near edge on); nature's law costs what the composite costs now, 21.6 to 22.4 ms at spins 0.9 and
  0.7. Read in Node on the march's twin at the card's share (12.12.2026, a scratch harness, 4 000 blocks of 2 by 2
  pixels a scene, the blast 75 r_s off, fields of 60 and 20 degrees across 1 920 pixels; round Size 0.7 at 20.8 with
  spins 0.9 and 0.7, face on and edge on, and two equal holes 5.7 apart with tilted spins): 72.7 to 74.9% of the
  pixels facing the sheet stand within 0.02 (r_s and r_s / c) of their own ray when read from the grid, so 25 to 27%
  of the rays are marched and 26 to 42% of the pulls, the rays near the holes the most of them. The composite's
  march near 20.5 ms would come to some 5.3 to 8.6, a frame of the bench's pair to some 12.5 to 16 ms with the table
  held. The read is the oracle's, each pixel against its own ray; the card's test, from the grid alone, marches
  more.
- **Done when.** Round the pair at Spin 0.9 with the second hole at Spin 0.7 the frame's draws read under 16.7 ms
  (`bench.mjs passes --rate 60`, a Blast Clock held), every law and mirror holding.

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
