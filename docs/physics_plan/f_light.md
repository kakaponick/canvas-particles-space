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
  its map of the equator at the time each crossing's light left, one map a crossing. The field's is F43's,
  worked out from each particle's motion.
- **Done when.** A film of a single bright clump in a traced flow: its second image lags its first by 16
  GM / c³ within 10%, in the scene's own light (`world.light`).

### F9. Light round a ringing horizon is bent at its own distance: near the shadow

Sources: shadow ringing to first order round a hole without spin (arXiv 2509.24479); light bent by the waves
of a source (Damour and Esposito-Farèse 1998, gr-qc/9802019); `ring_modes.ts` (`ringBend`, `ringQuadrupole`),
`scripts/ringdown/bend.mjs`, `scripts/ringdown/bend_curved.mjs`, and the yes of 13.12.2026 over the oval in
`composite_shader.ts`.

- **Now** (13.12.2026). From 1.5 shadow radii out a struck hole's light is bent by each tone's quadrupole as by
  a still one round a hole without spin at the time the ray passes (`ringBend`, below). Inside, toward the
  shadow's edge, the shadow, the photon ring and the lens are measured in the oval, its struck part let go from
  the edge to 1.5 shadow radii as the law is blended in: the shadow's edge wobbles by the oval's share, 3.0 px
  on a 1080p frame at the default Wobble Size and 8.5 px at its top (0.035 and 0.1 of the 85 px shadow). The
  merger's modes and the closing pair's oval still stretch every distance (the yes of 09.12.2026).
  **Size**: what nature does inside 1.5 shadow radii is what the Target solves, so no number says yet how far
  the stand-in is from it; the still law there is 5.4 times flat space's and grows toward the photon sphere.
- **Landed, the far law** (13.12.2026, `scripts/ringdown/bend.mjs`): a tone's mass quadrupole is kappa times
  its horizon's shape tensor, kappa = -Q / (2 c_2 omega^2) M^3 (10.15 e^{0.78 i} without spin; at spin 0.9 from
  3.33 for m = 2 to 24.9 for m = -2). In flat space a ray is bent by it as by a still quadrupole at the time it
  passes, inward 8 T_nn / b^3 and across 8 T_nt / b^3, the wave's own parts cancelling along the ray; within
  4e-6 of each tone's whole linear field integrated along the ray.
- **Landed, near the hole** (13.12.2026, `ringBend`, `scripts/ringdown/bend_curved.mjs`): the hole's own
  curvature along the ray, measured by following rays through Schwarzschild's metric with the still l = 2
  field that falls off, makes the bend larger by 1 + 9 M / b far out and 1.8 times at the default Einstein ring
  (where the flat far law was 3.6% of the oval's stretch, 0.28 px of 7.7); five functions of M / b with the
  photon sphere's pole (`RING_BEND_FIT`) hold the traced from 1.25 shadow radii out within 1.3% from far away,
  and within 2.4% from the default camera out to the default Einstein ring. The composite reads it a pixel
  while a struck hole rings, in place of the oval's stretch, from 1.5 shadow radii out.
- **Law, the remainder.** The still law stands for the ringing one: the coupling of the ringing's time to the
  hole's curvature along the ray (a share of order M / b of the bend, the time at which the ray samples the
  quadrupole moved by its own delay, and the wave's parts that no longer cancel), spin's part in the
  curvature's factors, and the camera's own place in the field where it stands within a few b of the hole (up
  to 35% of the bend at b 0.7 of a camera 30 M out) are measured nowhere. Within 1.5 shadow radii the edge is
  no instant's: an l = m = 2 pattern turns at omega_R / 2 = 0.187 / M and light on the photon sphere at
  0.192 / M, so a ray that lingers there, an e-fold every 5.2 M, rides one phase of a wobble 17 M long. arXiv
  2509.24479's dR / R_0 = (1/6) h^munu k_mu k_nu at r = 3M is an instant's, in Regge and Wheeler's gauge, which
  a gauge moves. The merger's modes bend far light by their own quadrupoles, which the scene does not lay.
- **Target.** For each of the five l = 2 tones and each spin, the change of a ray's bend near the hole: the
  metric along the ray reconstructed from the Teukolsky functions `scripts/ringdown/strain.mjs` (F14) solves
  (the Hertz potential of each tone from psi_0 by the Teukolsky-Starobinsky constant, Chrzanowski, Cohen and
  Kegeles' radiation gauge), the linearised geodesic integrated through it along Kerr's ray from the camera to
  the sky, in time as the tone rings and decays, solved ahead into a table over b and the angle round the hole
  as the magnetar's field is (`magnetosphere_table.ts`), joined to `ringBend` where the two agree within 1%.
  The composite reads it a pixel while a hole rings in place of the oval inside RING_BEND_JOIN; the merger's
  modes take their quadrupoles beside the struck tones'.
- **Done when.** A law: the table at 1.5 and 3 shadow radii is `ringBend`'s within its share M / b, and at the
  shadow's edge it is the bend of rays traced through the perturbed metric in time at spins 0 and 0.9 within
  1%, at spin 0 too from Zerilli's function in a gauge flat far away; a still of a struck hole at Wobble Size
  0.1 shows the shadow's edge wobbling by the table's share.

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

### F40. Round a spinning hole each image's light leaves along Kerr's ray

Sources: F28 (13.12.2026: `kerrSeen` and `framed` in `step_light.ts`, the law "Round a spinning hole a particle's
light is shifted by its motion as the observer who turns with space counts it" in `scripts/laws/rays.mjs`);
F40's first part (13.12.2026: the orbiting stars, `kerrSeen` of `shift_light.ts`, `seenFramed` in
`line_shaders.ts`, the law "Round a spinning hole an orbiting star's light is shifted"); F40's second part
(13.12.2026: the flows drawn as strokes, `flowKerrLight` in `line_shaders.ts`, the law "Round a spinning hole a
flow drawn as strokes is shifted as the traced disc's gas"); `imageShift` in `behind_glsl.ts`; the lens's
`kerrAim` (`kerr_glsl.ts`).

- **Size.** At the defaults 0: Spin 0. Edge on from 29 r_s, near the last stable orbit going with the spin
  (measured against Kerr's rays followed back to the orbit, `kerrReach` of `scripts/laws/direct.mjs`, 13.12.2026):
  a field particle's shift, F28's law, handed a still hole's ray through its place in place of Kerr's (what Ray
  Image hands each image round a spin) is off by 3.8%, 18% and 80% at Spin 0.5, 0.9 and 0.998, in front of the
  shadow, and an orbiting star's and a flow's by as much, since F40's first and second parts gave them the same
  law of the body's motion.
- **Now.** The field's particles, the orbiting stars and the flows drawn as strokes take their motion as the
  observer who turns with space counts it (the flows as the traced disc's gas, Kerr's circle and plunge), but the
  way each image's light leaves is Ray Image's, a still hole's ray in the measure of the spinning hole's outline.
- **Law.** g = 1 / (-p . u) for a photon of energy 1 far away: with the observer who turns with space, (alpha +
  omega sqrt(g_phi_phi) n_phi) / (gamma (1 - v . n)), v the body's speed that observer counts and n the way
  Kerr's ray to the camera leaves the body, as that observer sees it.
- **Target.** Each image's way from Kerr's ray through the body (the lens's `kerrAim` read at the image's place,
  or Kerr's own image solve), for the field's stroke, the stars' and the flows' lines: the photon's lambda and
  eta of the image's pixel, its p_r and p_theta at the body's r and theta (their signs by which side of its
  nearest point and of the equator the body stands on the way), turned into n as that observer sees it, gated on
  the spin so Spin 0 keeps its bytes. A pixel whose Kerr ray never reaches the body's r, where Ray Image's place
  is a still hole's, is read first: how far the still hole's image stands from Kerr's at the Size's places.
- **Done when.** A law: edge on from 29 r_s at spins 0.5 and 0.9, matter on Kerr's circles by both images, the
  way each program hands its shift (the step's stroke, `starLight`, `flowLight`) against `kerrReach`, each g to
  1%; the step's and the lines' microseconds at Spin 0.9 before and after in `docs/step_cost.md`.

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

### F38. The sheet table's time is its slowest texels', those a hole leaves as their light gets there

Sources: F31 (13.12.2026, `blast_echo_moving.ts`: `movingLeg`, the sheet table's `echoMovingLeg`,
`ECHO_MOVING_SHOTS`); F38's first form, a test that stops a texel no light reaches, found untrue and of little
worth (13.12.2026, its commit; F42).

- **Size.** 0 with no blast. A trace of the sheet table at Blast Clock 3 round Size 0.7 turning at Distance 8,
  7.89 ms against 4.72 at 32 shots (3.2 ms), and with spins 0.9 and 0.7, 9.80 to 9.89 against 5.5 to 5.7 (4.2
  ms): F31's bench, 32 shots 1.38 and 1.17 of `d503babf`'s 3.42 and 4.68 to 4.91.
- **Now.** The search takes 96 shots at most (F31), and the table's time follows its slowest texels (F31: the
  bound 32 -> 96 read 2.27 and 2.10 of itself where 36 of the bench's 32 768 texels ran to it). Over every texel of
  the bench's two tables, the march's stages a texel (F31's survey, 13.12.2026): round Size 0.7 the slowest lit
  texel takes 20 288 (69 shots; the median texel 112) and the slowest dark one 21 356; with spins 13 004 (96
  shots) and 18 648. A test that stopped every dark texel at its first shot would leave the table's slowest march
  at 0.95 and 0.70 of now. The rest is lit texels a hole leaves as their light gets there: round Size 0.7 (65, 32),
  0.39 of the horizon's radius from the hole when light at c would get there, lit 7.7 r_s / c late, its light
  found by 48 shots on the place's side and 21 more spent on the other side's and opposite; (69, 34), 77 shots, 41
  of them from square to the place's side, its light 5.7 late; with spins (69, 32), 96 shots, 9.8 late.
- **Law.** F26's, as the search finds it (docs/scene/lens.md, "A texel takes the first light to get there").
- **Target.** The texels a hole leaves as their light arrives found in fewer shots in a row: the table's time is
  its slowest lane's, so the searches of one texel (the place's side, the other, the squares) run side by side
  in lanes of their own and the first light is taken from them; or a texel's search starts from its found
  neighbour's light.
- **Waits for.** F42 (the decision of 13.12.2026 under the operator's standing word of 09.12.2026): F42 changes
  which texels are slow, so the 3.2 and 4.2 ms a trace above are not entered in `docs/frame_cost.md`, and F38 is
  measured again once F42 lands.
- **Done when.** The sheet table's time against master within the card's scatter of 32 shots' (1.38 and 1.17 of
  `d503babf`), and over every texel of the survey's 22 tables (`node scripts/lab.mjs sheet`) no texel lit now dark
  or later.

### F42. A texel of the sheet table by a hole takes the light that goes round it

Sources: F38's chase (13.12.2026, its commit: `movingMarch`'s half turn, F31's survey of 22 tables); F42's first
part (13.12.2026, its commit: the size, `node scripts/lab.mjs sheet`, the searches tried); its second (13.12.2026,
its commit: the blast's light front over the sheet, `scripts/lab/sheet_front.mjs`, the survey's judge).

- **Size.** 0 with no blast and edge on. Face on, the sheet through the blast and the holes crossing it, the
  survey's frames (1920 x 1080, focal length 960, the camera 75 r_s from the blast; every pixel's ray followed by
  the march's twin to its grain and its nearest texel, as the composite reads it, 13.12.2026): 436 to 1 187 pixels
  a frame stand on texels the search leaves dark by the holes, nine tables of nine pairs, dust nature lights once
  its light gets there drawn with none of it, a whole echo's brightness against 0; 8 to 116 of them on texels the
  sky's images light (rings of 16, no half turn), 109 round the wide pair at Light Crossing 3, whose three dark
  texels the sky lights all. 2 751 of the survey's 720 896 texels stand dark, a few hundred a table by the holes.
  Of the 943 that run to the search's bound dark the sky lights 56 with the march's half turn and 95 without it at
  rings of 8, 62 and 119 at rings of 16 (118 of them 3.0 to 20.4 r_s / c late): the finer the sky, the more of them
  it lights. `node scripts/lab.mjs sheet` (rings of 8, no half turn, each image found again in the fine steps) lights
  157 of the 2 751, 3.5 to 21.8 r_s / c late: 0 to 56 a table, 56 round the closing pair, 33 round Size 0.7 at 10, 24 round the close spinning pair, all three dark
  texels round the wide pair at Light Crossing 3.
- **Now.** The march leaves light whose heading has turned past half a turn, which "gets to the sphere later than
  light bent less", and light at its first crossing of the place's sphere; where no light bent less gets there, a
  texel a hole has left stays dark. F38's first form took them for places no light reaches.
- **Not the half turn alone** (F42's first part, the twin over master's 2 751 dark texels, 13.12.2026). Of the 119
  the sky lights at rings of 16 with no half turn, 62 it lights with it too: light under half a turn the search does
  not find. Round the close spinning pair at (97, 31) the planes' secant on the miss out of the plane swings
  between turns 3.3 and 5.3 rad and never settles, though it passes within 0.004 r_s / c of the image's time (turn
  5.34); round Size 0.7 at 10 (205, 28) the landing in the place's own plane jumps across a fold the bracket starts
  above, and the image, 0.155 rad from the hole's direction, lies under the bracket's low end, 0.222. The largest
  group, round the close spinning pair at columns 75 to 82 and rows 21 to 26, are places inside the main hole's
  horizon when the star explodes ((76, 22) 0.40 r_s from its centre) that the hole leaves as the pair turns: their
  light circles the hole as it goes (4.35 rad of turn), 8.6 to 10.7 r_s / c late.
- **Tried and left.** The half turn left out of the search's shots lights 19 of the 2 751 at no more shots (6 of the
  sky's 119, one of them later than its image); Broyden's steps on both launch angles from the best light a plane
  found in itself, 16 at most (115 shots a texel), 22 of the 119; from 17 seeds round the hole's cone, 16 steps
  each (454 shots), 55. None is a path: light that goes round a moving hole lies in a sliver of launches a seed
  does not land near, and no fixed seeding finds it.
- **The reference** (F42's second part, 13.12.2026). The sky's images missed light that goes round a hole (the finer
  the rings, the more they found); `lab.mjs sheet` now reads against the blast's light front over the sheet
  (`scripts/lab/sheet_front.mjs`, docs/scene/lens.md, "A texel is judged by the blast's light front"): launches over
  the whole sky followed past every row's sphere, every crossing kept, the triangles between them halved where they
  part, a light the search reads apart from it found again in the fine steps. At four halvings by the holes and five
  elsewhere (5.9 million rays, 33 minutes on 14 threads, the fine steps at 5 197 texels 15 more) it lights 1 338 of
  the search's 2 751 dark texels by light found again in the fine steps, 3.2 to 27.1 r_s / c late (the sky's rings of
  8: 157), all face on, 0 to 300 a table; it reads 60 of the search's lights later than its own,
  and 1 413 texels dark to both. It is not yet complete: at 1 199 texels the search's light comes before the front's
  first or where the front has none (most by the holes, all face on but two edge on round the wide pair; at four halvings the
  triangles that straddle a photon sphere are dropped, and with them light the search finds), and 3 687 of its lights
  the fine steps did not find again from its launch (743 round the closest pair edge on, 1 120 round the close spinning
  pair face on: a launch interpolated in a triangle the map folds lands off the image). Deeper halvings find more
  (row 22 round the close spinning pair face on: three leave 31 of 256 dark, four none), at twice the rays a halving
  by a photon sphere: five took 81 minutes by the projection of the first tenth. So the 1 413 are not shown dark in
  nature, and the 1 199 are the front's to find before it judges the search. In the card's steps alone the sky held
  an image no light has (round the wide pair at Light Crossing 3, (213, 34), a ray the card's steps carry 1.095 of
  the second hole's horizon off, the fine light's hole takes it), which the fine steps leave out.
- **Law.** F26's: a place is lit at the least of its images' times wherever light reaches it. Light reaches every
  place a hole has left: such a place lies in the blast's future, whose edge is light from the blast (its null
  geodesics), so it has a first light. Only a place inside a hole for good stays dark.
- **Target.** First the front made complete where it judges: a triangle halved by a photon sphere only while a
  texel's first light could still come from it (a bound on its rays' times by the hole they skim: the light-time
  there and the distance on to the texel), so the halvings go as deep as the light that goes round the hole needs
  and the survey stays within an hour; and the fine steps' Newton started from each corner of the triangle as well
  as from its weighted launch. Then the search on the card held to it: the half turn left only once light is in hand
  that turned less, the light that goes round the hole the place stands by sought there, and the misses under half a
  turn above found (the planes' turn by a bracket where the secant swings, the bracket's low end below a fold); or the
  card's table laid from that front itself, which lights such a place as it lights one a hole outran.
- **Done when.** `node scripts/lab.mjs sheet` holds against that front, complete (no texel where the search's light
  comes first or the front has none): over every texel of the survey's 22 tables none dark but inside a hole for
  good, none later; the law waiting for F42 in `scripts/laws/echo.mjs` holds; the sheet table's time against master in the commit (a trace
  past twice master's is brought to the agent that sent the package before it lands: the decision of 13.12.2026).

### F39. A trail's spare slices are drawn only where a trail asks for them

Sources: F24 (13.12.2026, `pieceSlice`); F39's first part (13.12.2026, `line_shaders.ts`: `trailCuts`,
`shareSlices`; `flows.ts`: `TRAIL_SPARES`; the bench and stills in its commit).

- **Size.** 3 630 us a frame: the Traced Disc preset at Traced Disc 0 (30 000 particles, 1080p, RTX 3070), its
  flow's pass 6 396 and 6 389 us against 2 756 and 2 774 before F24 (two runs each, alternated, 13.12.2026); 128
  stars' traces at Trail 10, 1 004 to 1 032 against F24's 816 to 1 004 in the same runs (797 before F24). At the
  defaults 0: no flow and no star is drawn. The picture holds the law on the preset (its still the same bytes at
  36 spares as at 132, every ask drawn); a star's stretch is still four slices at most (the three facts over its
  call of `sliceSide`).
- **Now.** Since F39's first part a flow's trail is cut once a frame (a pass of points kept by transform feedback)
  and each particle draws its 12 pieces and 36 spares at each image, a spare no piece takes leaving at once after
  reading its trail's cuts: 118 us a spare on the preset (4 spares 3 434 and 3 463, 8 3 904 and 3 933, 36 6 396
  and 6 389). Thirty-six are what every piece's first four ask; 8 drew 877 pixels of the preset's arc over the
  shadow coarser than F24's four (by more than 16 levels of 255), 4 10 301.
- **Law.** F24's: the image of a path is the curve of its points' images (docs/scene/front.md, "The image").
- **Target.** Spares drawn for the trails that ask for them alone: the trails' asks summed across the flow (a
  prefix of the cut pass's counts, in passes over a texture of them) and one draw of the spares the flow asks in
  all, each finding its trail and piece by that sum, so a spare is a corner only where some trail takes it; the
  orbits' stretches the same way by their rows.
- **Done when.** The Traced Disc preset at Traced Disc 0: the flows' pass within the scatter of 2 756 us before
  F24 plus what the slices drawn cost, its still the same as at 132 spares, and no piece coarser than F24's four.

### F41. In a growing space the camera sees the scene as one moving with the growth does

Sources: E39 (11.12.2026; deleted 13.12.2026 as untrue, its commit); F41's first part (13.12.2026: `comovingRay`,
`comovingSeen`, `comovingSweep`, `comovingShadow`, `comovingCamera` in `lens_trace.ts`, the four laws "A camera
that moves with the growth ..." and "The camera that moves with the growth keeps the growth under Nariai's" in
`scripts/laws/rays.mjs`); `cameraAt`, `shadowSeen` and `traceSweep` (`lens_trace.ts`), the composite's lens
(`composite_lens.ts`), the projection of the field's strokes, the stars, the flows and the sheet; `spaceRate` and
`GROWN_MOST` (E59); Perlick, Tsupko and Bisnovatyi-Kogan 2018.

- **Size.** 0 at the defaults (Expansion 0). The frame draws the default hole's shadow (Size 8%, 1920 x 1080, F
  960 px) 85.2 px in radius at any Expansion, as the comoving camera sees it once r_s is worked out from it, but
  with Size's r_s, 1 / k too heavy: k 0.523, 0.306, 0.117 and 0.0103 at Expansion 1.2, 3, 10 and 128, so the step
  pulls with 1.9, 3.3, 8.6 and 97 times the hole's mass and takes the growth 0.0308, 0.0770, 0.257 and the held
  0.3843 where that camera's r_s gives 0.0161, 0.0235, 0.0300 and 0.0337. Near the hole the frame's static camera
  of Size's r_s draws within 3 px of the comoving camera of the shadow's (a place 3 r_s off square to the sight
  117.1 px against 115.7 to 114.1, 6 r_s 220.3 against 218.6 to 217.1) and leaves it farther out: 20 r_s, 709.9 px
  against 780.6, 829.4, 887.2 and 929.9 px at Expansion 1.2, 3, 10 and 128.
- **Now.** The frame is the static camera's, Kottler's paths in the hole's measure from D = F / r_s (Islam 1983),
  and E59 holds the growth at `GROWN_MOST`. The comoving camera's laws stand in `lens_trace.ts`, held against
  Kottler's null geodesic followed from McVittie's comoving observer (`scripts/laws/rays.mjs`): its sky
  (`comovingSweep`, to 4e-13 of a radian), its shadow (`comovingShadow`, within a pixel at Expansion 1.2, 3, 10
  and 128), a body at rest 6 r_s off (`comovingSeen`, 6e-12 px), and r_s from the shadow (`comovingCamera`, the
  growth 0.329 at Expansion 128 and -215 round a hole of Size 102, under `GROWN_MOST`).
- **Why the frame waits.** A static place is seen by the comoving camera along Kottler's ray of its path, b', and
  that camera's sky carries every ray's direction to the static camera's as s sin(theta) and g D + s cos(theta)
  do. Past the growth's horizon, where the comoving camera stands from g D = s (Expansion 1.33 round the default
  hole with Size's r_s, 1.35 with the shadow's), that map folds: the whole sky of the comoving camera lands within asin(s / (g D)) of the
  hole's direction on the static camera's (26.6 degrees at Expansion 3, 7.74 at 10, 0.60 at 128), each direction
  there twice (rays of E above and below 0, the second never passing the hole), and every backward ray leaves the
  camera inward.
- **What it asks.** A place of the field farther from the hole than the camera, or past that cone, is on no
  ray of the camera: the scene's places past the growth's horizon are no static places, and where one is seen asks
  where it stood when its light left, which neither the static camera nor this package knows (F43 brings
  it). Taking those places on the comoving camera's straight sight (space carried with the
  growth seen unbent) and the rest on Kottler's rays tears the picture where the two meet: at the turnaround
  radius square to the sight, 453.9 px against 216.5 at Expansion 1.2 (12.4 r_s), 350.8 against 98.3 at 3.
- **Law.** A camera moving with the growth D from the hole (McVittie's comoving observer, dR / dtau = H R) sees
  the ray of b = L / E at sin(theta) = b f / (D (s - (H D / c) sqrt(1 - b^2 f / D^2))), f = 1 - r_s / D - (H D /
  c)^2, s = sqrt(1 - r_s / D); its path is Schwarzschild's of b' = b / sqrt(1 + (H b / c)^2); the shadow, b' =
  SHADOW_RADII r_s, tends to sin(theta) = SHADOW_RADII H r_s / c far off. Its sky is where a ray reaches the
  growth's horizon, past the hole for E above 0, from outside for E below: with no hole that is the camera's own
  direction (a comoving camera sees the growing space unbent).
- **Target.** The frame takes the comoving camera once the field's places are seen where they stood when their
  light left: `advance` works r_s out from Size with the growth (`comovingCamera`), the step pulls with it and
  takes its growth, E59's hold goes (`GROWN_MOST` holding only precision, written so over it); the composite's
  lens takes each pixel's ray by `comovingRay` and its sky by `comovingSweep`, their card's text held by mirror
  rows; every image of a place drawn where its ray from where it stood reaches the camera. Expansion 0 costs
  nothing.
- **Waits for.** F43: where the field's places are seen as their light left.
- **Done when.** Laws: the shadow the lens hands at Expansion 1.2, 10 and 128 round the default hole where that
  camera's ray followed directly falls in, within a pixel; a body at rest 6 r_s from the hole drawn where that
  camera's ray from it arrives, within half a pixel, and a place carried with the growth past the growth's
  horizon where its light, sent from where it stood, arrives; at Expansion 128 and Size 102 the growth under
  Nariai's, with `GROWN_MOST` holding only precision, written so over it.

### F43. Every image of a field particle is drawn where the particle stood when its light left

Sources: F41's "What it asks" (13.12.2026); the decision of 13.12.2026 by the agent the operator talks to, on the
standing word of 09.12.2026 (F41's option (a)): each image at the crossing of the particle's world line with the
camera's past light cone, worked out from its motion, with no records of earlier frames; its scope, decided by
that agent on 13.12.2026 on the same word (option (a), nature's law in two packages): the light's time along each
image's ray went to F44, landed (`light_time.ts`: `lightTimeTable`, `imageTime` of `LIGHT_TIME_GLSL`, the law
"Each image's light takes its time along its own bent ray" in `scripts/laws/rays.mjs`), and this package keeps the
rest; F4 (`placeAt`); the web seen as it stood when its light left (69cc482f, `fillWebStars`); `seenStroke` and
`stroke` (`step_stroke.ts`), `imageShift` (`behind_glsl.ts`) and `rayImageTable` (`ray_image.ts`); `comovingRay`,
`comovingSeen` (`lens_trace.ts`).

- **Size** (13.12.2026, the default frame: 1920 x 1080, F 960 px, Size 8%, the camera 28.9 r_s off, a 60 Hz frame
  0.65 r_s / c). A delay every body shares only moves the scene's clock, so it is counted from the light that
  leaves the hole's depth now; the numbers are pixels between the image drawn now and the one at the place where
  the light that arrives now left. The flight at Base Speed 0.044 c (its past straight, exact): at the frame's
  side 26 px at half the hole's depth, 127 px at a quarter, 18 px at its depth, 38 px at twice it, 4 px at the far
  end; at Base Speed 0.3, 126 to 252 px; from Base Speed 1 up, hundreds to thousands. A fall from rest far away,
  at 3, 6 and 12 r_s, 45, 90 and 135 degrees round from the camera (its path and its light's time along its ray
  followed finely): 4.5 to 62 px. A circle in the plane of the sight: up to 90, 83, 100 and 321 px at 3, 6, 10 and
  20 r_s. In a growing space the frame's static camera receives flat light from a place carried with the growth
  only inside the growth's own horizon: 40 to 205 px at the hole's depth at Expansion 1.2, 14 to 80 at 3, 36 to 158
  at 10; past that horizon none reaches it (F41). For the comoving camera de Sitter's space alone moves no image
  (a comoving camera sees a carried place along the line it stands on, only nearer); the hole's share there is
  unmeasured.
- **What the past and the light's time each leave** (the same cases). Shapiro's delay along the straight line
  stands in for the light's time along its ray: on the circle it leaves the image 38, 19, 19 and 7.6 px off at 3,
  6, 10 and 20 r_s (the ray of a place behind the hole goes round it); 0.5 to 11 px on the fall. A past straight
  from the speed now: 38, 5.1, 1.8 and 1.4 px on the circle beside the true light; held to second order (the pull
  now) no better at 3 r_s; to third order (the pull's rate along the motion too) 4.4, 0.14, 0.02 and 0.02 px.
- **Now.** Every image of a field particle is drawn where the particle stands this frame (`seenStroke`), its light
  arriving at once; only the Horizon Grid and the light on the sheet count a delay (F4).
- **Law.** The light the camera sees now left a body at the crossing of its world line with the camera's past
  light cone: t_e = t - T(x(t_e)), T the light's time along each image's own ray, Schwarzschild's coordinate time
  along the null geodesic (Kottler's to the comoving camera in a growing space), and x(t_e) where the body's own
  geodesic put it then.
- **Target.** In the stroke each end of each image at its own retarded place, solved by a few rounds of t_e: the
  light's time along each image's ray from F44's table (`imageTime` of `LIGHT_TIME_GLSL`, joined after
  `BEHIND_GLSL`, its table on a texture unit of its own, sent the first time the step needs it), handed the
  image's b and sweep as `imageImpact` solves them, so Ray Image 0 solves b for the time too; the past to third
  order from the step's state where the frame ends (its speed, the pull and the pull's rate along its motion), and
  within some 4 r_s of a hole, where the third order leaves 4.4 px, the geodesic stepped back in pieces; a place
  carried with the growth along McVittie's flow, exactly, for the comoving camera, which F41's remainder takes
  into the frame. Its cost measured at the defaults, where it is on.
- **Done when.** Laws in `scripts/laws/`: a particle moving at Base Speed and one falling toward the hole drawn
  where its retarded place's light arrives, within half a pixel; a place carried with the growth past the
  growth's horizon at Expansion 3 likewise, against light followed finely; a law written in two places with its
  mirror row; the step's cost at the defaults (`lab.mjs hlsl`, one bench, `docs/step_cost.md`).

### F45. Round a spinning hole each image's light takes its time along Kerr's ray

Sources: F44 (13.12.2026: `light_time.ts`, Schwarzschild's time along each image's ray); `shadowToward`
(`behind_glsl.ts`: a spinning hole takes Ray Image's table in the measure of its own outline); F40; `kerrReach`
(`scripts/laws/direct.mjs`).

- **Size** (13.12.2026: Spin 0.9, the camera 28.9 r_s off in the equator, rays in the equator followed directly in
  Mino time, Kerr's and Schwarzschild's, to the same place). Kerr's time less Schwarzschild's, counted from a place
  20 r_s off beside the hole, spans -0.15 to +0.26 r_s / c from 3 to 20 r_s, later where the light leaves against
  the spin: at the paces F44's law reads for a falling particle's image there (9 to 12 px a r_s / c) up to some
  3 px once F43 draws each image at its retarded place. Nothing at Spin 0, and nothing on the frame before F43.
- **Now.** F44's table holds Schwarzschild's time; round a spin F43 reads it as Ray Image reads its own table, in
  the measure of the hole's outline, with neither Kerr's dragging of the ray nor its shape.
- **Law.** Along Kerr's null geodesic of the image, in Mino time with E = 1, dt / dgamma = (r^2 + a^2)(r^2 + a^2 -
  a lambda) / Delta + a (lambda - a sin^2 theta), from the place to the camera at rest.
- **Target.** The time of each image's Kerr ray (F40's) over a closed form, tabulated by the spin as the light
  of a spin's disc is, read beside F44's.
- **Waits for.** F40 (each image's ray round a spin, Kerr's) and F43 (the images drawn by the time).
- **Done when.** A law: round spins 0.5, 0.9 and 0.998 the time read against Kerr's ray followed directly, within
  what moves an image half a pixel at Base Speed 0.044 c and on the fall, from the default camera in the equator
  and off it; the mirror rows of what is written twice.

### F46. A camera in a ringing hole's field sees by the field's turn of its light and its frame

Sources: F9's agent (13.12.2026: the default camera, 57.7 M from the hole, stands in the struck hole's own wave,
some h / 2 of a turn, unmeasured); the agent that sent it decided on 13.12.2026, under the operator's standing word
of 09.12.2026, that it is entered and repaired by nature's law; Damour and Esposito-Farese 1998 (gr-qc/9802019),
whose ray's ends keep the field at the observer; `scripts/ringdown/camera_wave.mjs`.

- **Size** (13.12.2026, `scripts/ringdown/camera_wave.mjs`: light followed through a tone's whole linear field,
  near zone and wave, to a camera the field moves as a free body and that keeps its gyroscopes' frame, less F9's
  far law). On a 1920 x 1080 frame the picture moves by up to 0.71 px at the default Wobble Size and 2.0 px at its
  top from the default camera, 1.9 px from a camera 20 M out, the most at the frame's edge 5 M after the wave
  reaches the camera; the gyroscopes' frame, the camera's drift and the light's own turn on its way are each of
  that size and cancel in part. No whole turn of the picture: the field shears it.
- **Now.** The camera stands in no field: every direction is seen as with no ring, but for F9's far law of the
  light that passes the hole.
- **Law.** The whole turn in flat space is the quadrupole and its two derivatives at the camera's retarded time
  t - D, with its time integral in the camera's drift: the parts of the light's integral along the ray are whole
  derivatives, which leave their value at the camera, and the rest is the third derivative across the ray of
  int I(t_p - tau) dtau / tau from the camera's tau_c, where only tau_c moves.
- **Target.** The composite reads each pixel from the direction a camera with no ring would see its light at,
  gated while the camera stands in the field.
- **Done when.** A law: the closed form against light followed through the field within 5% of the largest turn;
  the mirror row of what is written in GLSL and TypeScript; stills of a struck hole at the default Wobble Size and
  its top.
