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
  quadrupole moved by its own delay, and the wave's parts that no longer cancel), and spin's part in the
  curvature's factors are measured nowhere; the camera's own place in the field is `camera_wave.ts`'s (F46,
  13.12.2026), in flat space. Within 1.5 shadow radii the edge is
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

### F39. A star's spare slice is drawn as its stretch's own slice is

Sources: F39's orbits (13.12.2026, `orbitCutVertexShaderSource`, the orbit program's `u_cuts` 3 and `spareOf` in
`line_shaders.ts`, `drawOrbits` and `putRecords` in `particle_renderer.ts`); the stills and bisect in its commit.

- **Now.** The stars' traces are cut the flows' way, a trail of twelve stretches, each stretch drawn in its first
  slice and the slices past it in one draw of the spares the trails ask, each spare reading its stretch from the
  ring kept below the table. The still of 128 stars at Trail 10, Orbit Size 3, seen 10 degrees above their plane
  (1080p, second 1) leaves the four-quads drawing before it in 113 321 pixels, 24 565 of them by more than 16
  levels, up to 242, round the shadow's arch. Bisected, each build one still against the base's (whose two stills
  are the same bytes): the new cut with the old drawing, the same bytes; the stretches drawn in four quads with the
  table's counts (each ask held to four), the same bytes; the same reading each stretch from the ring below the
  table instead of its attributes, 108 pixels by 3 levels at most (a byte's colour divided by 255 in the shader);
  the spares' draw with the asks held to four, 105 269 pixels, the same with the ring laid whole each frame. So the
  counts and the ring are right, and the spares' draw (its search, `spareOf`, or its draw apart from the stretch's
  first slice) puts or lights a slice otherwise than the stretch's own quad does: unfound.
- **Size.** 105 269 pixels of the 2 073 600, 20 429 by more than 16 levels, in that still; none at the defaults,
  where no star is drawn.
- **Law.** F24's: the image of a path is the curve of its points' images (docs/scene/front.md, "The image").
- **Target.** A spare slice the same bytes as that slice drawn in its stretch's own instance, read off one still
  of a build whose spares are only those slices.
- **Done when.** The still above with each ask held to four is the same bytes as the four-quads drawing's.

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

### F41. In a growing space the camera sees the scene as one moving with the growth does

Sources: E39 (11.12.2026; deleted 13.12.2026 as untrue, its commit); F41's first part (13.12.2026: `comovingRay`,
`comovingSeen`, `comovingSweep`, `comovingShadow`, `comovingCamera` in `lens_trace.ts`, the four laws "A camera
that moves with the growth ..." and "The camera that moves with the growth keeps the growth under Nariai's" in
`scripts/laws/rays.mjs`); F43's carry (13.12.2026: `comovingPast`, `comovingBack`, `comovingImage` in
`lens_trace.ts`, the law "A camera that moves with the growth sees a place carried with the growth ..."); `cameraAt`, `shadowSeen` and `traceSweep` (`lens_trace.ts`), the composite's lens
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
  A place carried with the growth seen where its light left it (`comovingImage`), against the same place taken at
  rest where it stands now: round the shadow's camera, 6 and 20 r_s off, 30 to 150 degrees round, up to 92.6 and
  407.8 px at Expansion 1.2, 132.7 and 603.4 at 3, 164.6 and 784.0 at 10 (988.2 at 39.4 r_s), its second image 0.5
  to 50 px; past the growth's horizon a place at rest is on no ray of the camera (14 of the 33 images on the
  frame at Expansion 3), and the light it is seen by left it 2.3 to 7.8 times nearer the hole; at 128, the camera
  2 815 r_s off, a place 26 r_s off or nearer sends it no light, one 35 r_s off is seen 17.0 px from the centre, its
  light 141.8 r_s / c on its way from 1.01 r_s, where at rest it stood 723.2 px off.
- **Now.** The frame is the static camera's, Kottler's paths in the hole's measure from D = F / r_s (Islam 1983),
  and E59 holds the growth at `GROWN_MOST`. The comoving camera's laws stand in `lens_trace.ts`, held against
  Kottler's null geodesic followed from McVittie's comoving observer (`scripts/laws/rays.mjs`): its sky
  (`comovingSweep`, to 4e-13 of a radian), its shadow (`comovingShadow`, within a pixel at Expansion 1.2, 3, 10
  and 128), a body at rest 6 r_s off (`comovingSeen`, 6e-12 px), r_s from the shadow (`comovingCamera`, the
  growth 0.329 at Expansion 128 and -215 round a hole of Size 102, under `GROWN_MOST`), and a place carried with
  the growth where its light left it (`comovingImage`, 7.3e-8 px at Expansion 3 against light followed finely in
  McVittie's own coordinates, `docs/scene/comoving_camera.md`).
- **Why the frame waits.** A static place is seen by the comoving camera along Kottler's ray of its path, b', and
  that camera's sky carries every ray's direction to the static camera's as s sin(theta) and g D + s cos(theta)
  do. Past the growth's horizon, where the comoving camera stands from g D = s (Expansion 1.33 round the default
  hole with Size's r_s, 1.35 with the shadow's), that map folds: the whole sky of the comoving camera lands within asin(s / (g D)) of the
  hole's direction on the static camera's (26.6 degrees at Expansion 3, 7.74 at 10, 0.60 at 128), each direction
  there twice (rays of E above and below 0, the second never passing the hole), and every backward ray leaves the
  camera inward.
- **What it asks.** A place of the field farther from the hole than the camera, or past that cone, is on no
  ray of the camera: the scene's places past the growth's horizon are no static places, and one is seen where it
  stood when its light left (`comovingImage`, F43's carry). Taking those places on the comoving camera's straight sight (space carried with the
  growth seen unbent) and the rest on Kottler's rays tears the picture where the two meet: at the turnaround
  radius square to the sight, 453.9 px against 216.5 at Expansion 1.2 (12.4 r_s), 350.8 against 98.3 at 3.
- **Law.** A camera moving with the growth D from the hole (McVittie's comoving observer, dR / dtau = H R) sees
  the ray of b = L / E at sin(theta) = b f / (D (s - (H D / c) sqrt(1 - b^2 f / D^2))), f = 1 - r_s / D - (H D /
  c)^2, s = sqrt(1 - r_s / D); its path is Schwarzschild's of b' = b / sqrt(1 + (H b / c)^2); the shadow, b' =
  SHADOW_RADII r_s, tends to sin(theta) = SHADOW_RADII H r_s / c far off. Its sky is where a ray reaches the
  growth's horizon, past the hole for E above 0, from outside for E below: with no hole that is the camera's own
  direction (a comoving camera sees the growing space unbent).
- **Target.** The frame takes the comoving camera: `advance` works r_s out from Size with the growth (`comovingCamera`), the step pulls with it and
  takes its growth, E59's hold goes (`GROWN_MOST` holding only precision, written so over it); the composite's
  lens takes each pixel's ray by `comovingRay` and its sky by `comovingSweep`, their card's text held by mirror
  rows; every image of a place drawn where its ray from where it stood reaches the camera, by `comovingImage`'s
  law: on the card one light's time an image along its ray by McVittie's clock, dt / dsigma = 1 / (u^2 b'^2 s (e s
  + g u' / u)), which the light time's table (Schwarzschild's) does not hold, its form and cost this package's; and
  the field's places taken on McVittie's slice of the camera's moment, where `comovingImage` takes them, which the
  step's carry is not (by `shellPace`'s clock, the static one within R_t and the free fall from R_t past it;
  along a comoving line McVittie's time runs pace / s times as fast). Expansion 0 costs nothing.
- **Done when.** Laws: the shadow the lens hands at Expansion 1.2, 10 and 128 round the default hole where that
  camera's ray followed directly falls in, within a pixel; a body at rest 6 r_s from the hole drawn where that
  camera's ray from it arrives, within half a pixel, and the card's image of a place carried with the growth past
  the growth's horizon within half a pixel of `comovingImage`'s (held against light followed finely); at Expansion 128 and Size 102 the growth under
  Nariai's, with `GROWN_MOST` holding only precision, written so over it.

### F43. Every image of a field particle is drawn where the particle stood when its light left: a long past

Sources: F43's first part (13.12.2026: `worldLine`, `retardedDelay`, `retardedEnds` in `step_retarded.ts`; the law
"Every image of a field particle is drawn where the particle stood when its light left" and the waiting one at Base
Speed 0.3 in `scripts/laws/rays.mjs`; the simplification's yes over `RETARDED_GLSL`); its carry for the comoving
camera (13.12.2026, `comovingImage`, F41's to draw).

- **Size** (13.12.2026, the default frame). The third-order past leaves an image 24 px off at Base Speed 0.3 for a
  particle a quarter of the hole's depth from the camera at the frame's side, up to 0.7 px at half the depth; at
  0.044 c none past 0.39 px from 4 r_s out, a newborn's frame and a kept solve's alike. Within 4 r_s, by F43's size: 4.4 px on a circle of 3
  r_s.
- **Now.** Each image at its retarded place on the world line to third order from the frame's end, its speed the
  frame's chord, Schwarzschild's pull and its rate (the yes of 13.12.2026 over `RETARDED_GLSL`); a spin's turn, a
  pair's motion, Orbital Force, Inertia and Expansion only in the chord. Each image's delay and b kept in the record
  (`lightLeft`), so a frame solves one light's time an image; the step 200.5 µs at the defaults against master's
  139.1, 1.44 of it, and at 200 000 1 176.3 against 856.1, 1.37, taken as the law's own cost (`docs/step_cost.md`). The light time's table shares unit 16 with
  `copyTarget`'s targets, held by the law "The light time's table stays on its unit for the step".
- **Remainder** (F43's first part landed 13.12.2026, its carry for the comoving camera the same day):
  - The second image of a place behind the camera is not drawn (the near plane takes it); nature's stands near
    the far edge of the ring, dim.
  - A body born in place (in orbit, on the sheet, a torn star's debris) is drawn along its line before its birth
    while its delay reaches past its age; nature draws nothing there.
  - Each image's Doppler is the body's motion at the frame's end, where nature's is its motion when the light left.
  - The geodesic stepped back over the delay within some 4 r_s and past `lineReach` (where the third order stops
    being a body's path), at its cost: the Target below.
  - The law at Base Speed 0.3 waits (24 px).
  - The carry in a shrinking space: `comovingImage` takes only a growth above 0 (as `comovingCamera` does), so a
    place carried while space shrinks has no image of the comoving camera yet.
- **Law.** x(t_e) where the body's own geodesic put it, as F43 said.
- **Target.** The geodesic stepped back in pieces over the delay wherever the third order leaves half a pixel
  (within some 4 r_s, and the near field at Base Speed 0.3 and up), in the step's own law with the knobs it is
  stepped by. Its cost at the defaults.
- **Done when.** The waiting law at Base Speed 0.3 holds; the law's falls and circles from 2 r_s; the step's cost.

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
- **Waits for.** F40 (each image's ray round a spin, Kerr's).
- **Done when.** A law: round spins 0.5, 0.9 and 0.998 the time read against Kerr's ray followed directly, within
  what moves an image half a pixel at Base Speed 0.044 c and on the fall, from the default camera in the equator
  and off it; the mirror rows of what is written twice.

### F47. Round a moving pair the light law reads a body's motion, not the coordinates' u

Sources: E67 (13.12.2026, found while it was built): `motion` and `heldStill` in `step_space_light.ts`, the
speed the step keeps outside a moving pair's floors (`kept`, u in the pair's coordinates, `pairOwnTime`).

- **Now.** Outside a moving hole's floor the light law takes the speed kept, u = dx/dtau in the pair's
  coordinates, less the hole's velocity (`heldStill`), as the body's motion beside the observer at rest by the
  hole. On a moving hole's boosted metric u holds gamma beta c (dt'/dtau - 1) along the hole's motion that is
  no motion of the body: on the default pair (beta 0.110), for a body falling from rest 4 r_s from the second
  hole, 2.0 c at the floor and 0.08 c at 2 r_s; inside the floor since E67 the light reads the body's speed in
  the hole's own frame.
- **Size.** Not measured on the picture: at 2 r_s some 37% of the brightness at Beaming 4 `[inferred: from the
  motion alone, not through the light law]`.
- **Law.** A body's light is shifted by its motion against the observer at rest beside it in the field it moves
  in: round a moving hole that observer is at rest in the hole's frame, where the body's speed is u' (E67's
  `ownSpeedOf`).
- **Target.** The size read first on the step's model and its light law, by eighths of a frame, at the defaults
  and Beaming 0 and 4; then the motion the light reads outside the floor taken in the nearer hole's frame (u',
  with E67's boost) where its well holds the shift.
- **Done when.** A law: a body falling from rest 4 r_s from either hole of the default pair is seen, outside the
  floor, shifted as its speed in the hole's frame says, within a step of an 8-bit channel at Beaming 0 and 4.
