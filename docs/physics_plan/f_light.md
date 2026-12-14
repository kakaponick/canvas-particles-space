# F. Light: where the picture leaves nature

Matter is drawn on the screen and bent afterwards as if it were sky, and every place that colours light does
it its own way.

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
- **Waiting** (13.12.2026, the decision of the agent the operator talks to, by the standing word of 09.12.2026):
  the near table is days of research for a bend seen only while a struck hole rings, and the oval's stand-in
  keeps its dated yes. Three questions decide its numbers, which the Target leaves open:
  1. *The gauge at the sky end.* The composite reads the way a ray escapes against the far sky, which a gauge
     says only if its metric falls off far away. Zerilli's function gives the metric in closed form in Regge and
     Wheeler's gauge alone, where for an outgoing tone K stays of order 1 and H grows as r omega^2 Psi, so the
     bend traced in it grows with the radius the ray is stopped at; whether Chrzanowski, Cohen and Kegeles'
     ingoing or outgoing radiation gauge holds there is not shown.
  2. *The strike's front.* A ringing field grows into the past: on its way in the ray meets, r from the hole,
     the wave of e^{2 |omega_I| r} times the field it passes the hole in. In flat space that cancels exactly
     (`bend.mjs`: nothing of it hangs on b); against the hole's curvature nothing shows it does, so the near
     bend may hang on the time since the strike as well as the phase at which the ray passes.
  3. *Kerr.* The radiation gauge's operator on the Hertz potential with Kerr's spin coefficients, the radial
     function at every point of the ray (`strain.mjs` sums Leaver's series at the horizon and far away alone),
     its derivatives to the third for the geodesic's force, and Kerr's ray in time; and with spin the bend is no
     longer five functions of b but of b, the tilt of the ray's plane to the axis and the camera's inclination,
     a table that takes a texture, on a unit two tables merged free (`texture_units.ts`).
- **Ways.** A, first, some 1 to 2 days: spin 0 (the default) by nature's law. Zerilli's function, Regge and
  Wheeler's metric moved to the Lorenz gauge by a gauge vector solved for each tone (three coupled equations in
  r, outgoing far away and ingoing at the horizon), rays traced through it in time with the strike's front, the
  time since the strike an axis of the table unless shown not to matter; the bend is then five complex functions
  of b, `RING_BEND_FIT`'s A, C, S, P and R against kappa E e^{-i omega t} at the ray's passing, ten numbers a node
  that the composite holds as constants and joins to `ringBend` at RING_BEND_JOIN; a spinning hole keeps the
  oval inside it. The generator shows its metric a vacuum and flat far away before it writes the table. B, most
  of a week: the whole Target, every spin through the radiation gauge, on A's choices of the sky end and the
  front.
- **Done when.** A law: the table at 1.5 and 3 shadow radii is `ringBend`'s within its share M / b, and at the
  shadow's edge it is the bend of rays traced through the perturbed metric in time at spins 0 and 0.9 within
  1%, at spin 0 too from Zerilli's function in a gauge flat far away; a still of a struck hole at Wobble Size
  0.1 shows the shadow's edge wobbling by the table's share.

### F41. In a growing space the camera sees the scene as one moving with the growth does

Sources: E39 (11.12.2026; deleted 13.12.2026 as untrue, its commit); F41's first part (13.12.2026: `comovingRay`,
`comovingSeen`, `comovingSweep`, `comovingShadow`, `comovingCamera` in `lens_trace.ts`, the four laws "A camera
that moves with the growth ..." and "The camera that moves with the growth keeps the growth under Nariai's" in
`scripts/laws/rays.mjs`); F43's carry (13.12.2026: `comovingPast`, `comovingBack`, `comovingImage` in
`lens_trace.ts`, the law "A camera that moves with the growth sees a place carried with the growth ..."); F41's echo
(14.12.2026: the comoving ray and McVittie's clocks of `echoGrain`, `echoCarried` and `echoLine` in `blast_echo.ts`,
`MCVITTIE_LEG_GLSL` of `light_time.ts`, the law "A camera that moves with the growth sees a grain of the blast's dust
lit ..." in `scripts/laws/rays.mjs`); `cameraAt`, `shadowSeen` and `traceSweep` (`lens_trace.ts`), the composite's lens
(`composite_lens.ts`), the projection of the field's strokes, the stars, the flows and the sheet; `spaceRate` and
`GROWN_MOST` (E59); Perlick, Tsupko and Bisnovatyi-Kogan 2018.

- **Size.** 0 at the defaults (Expansion 0). Before F41's wiring the frame drew the default hole's shadow (Size
  8%, 1920 x 1080, F 960 px) as the static camera of Size's r_s, 1 / k too heavy for the comoving camera that sees
  that shadow: k 0.523, 0.306, 0.117 and 0.0103 at Expansion 1.2, 3, 10 and 128, the step pulling with 1.9, 3.3,
  8.6 and 97 times that hole's mass and taking the growth 0.0308, 0.0770, 0.257 and the held 0.3843 where that
  camera's r_s gives 0.0161, 0.0235, 0.0300 and 0.0337. Near the hole the static camera of Size's r_s drew within
  3 px of the comoving camera of the shadow's (a place 3 r_s off square to the sight 117.1 px against 115.7 to
  114.1, 6 r_s 220.3 against 218.6 to 217.1) and left it farther out: 20 r_s, 709.9 px against 780.6, 829.4, 887.2
  and 929.9 px at Expansion 1.2, 3, 10 and 128.
  A place carried with the growth seen where its light left it (`comovingImage`), against the same place taken at
  rest where it stands now: round the shadow's camera, 6 and 20 r_s off, 30 to 150 degrees round, up to 92.6 and
  407.8 px at Expansion 1.2, 132.7 and 603.4 at 3, 164.6 and 784.0 at 10 (988.2 at 39.4 r_s), its second image 0.5
  to 50 px; past the growth's horizon a place at rest is on no ray of the camera (14 of the 33 images on the
  frame at Expansion 3), and the light it is seen by left it 2.3 to 7.8 times nearer the hole; at 128, the camera
  2 815 r_s off, a place 26 r_s off or nearer sends it no light, one 35 r_s off is seen 17.0 px from the centre, its
  light 141.8 r_s / c on its way from 1.01 r_s, where at rest it stood 723.2 px off.
- **Now** (F41's wiring and its remainder's parts, to 13.12.2026). Round a lone still hole in a growing
  space the frame takes the comoving camera: `advance` works r_s out from the shadow Size draws from the pivot's
  distance (`comovingCamera`, `lighter`), the step pulls with that mass and takes its growth (`holeMass`,
  `s_lensMass`), the orbiting stars circle the same hole (their mass, well, lift and push that hole's), the field
  grows at Expansion, and `GROWN_MOST` holds precision alone there (written so over `spaceRate`); the composite
  sweeps each pixel's ray to its sky by `comovingSweep`'s card text (Carlson's integrals to the growth's horizon,
  `u_traceGrowth`), its shadow and Einstein ring that camera's (`comovingShadow`, `comovingRing`). Each image of the
  field and of the lines (the orbiting stars' traces, the flows: `sideCamera`, `u_sideLens`) is the static ray of its
  b' in the lighter hole's r_s, seen where the comoving camera sees that path (`comovingTan`); a path of g b' at or
  past 1 carries none of its light. Each field image stands where its place stood when its light left by McVittie's
  clock: the light's time `mcVittieTime` (`LIGHT_TIME_GLSL`; `comovingLightTime` its law), (T - K+ + K-) / e over
  Schwarzschild's T off the table, each leg's K at eight points; the place, which the step keeps on its far clock's
  slice, `sliceLead` later by McVittie's clock than the camera's moment there (the integral of g R / (s f) within R_t
  and (s^2 - e^2) / (e s (e g R + s sqrt(e^2 - f))) past it, e = sqrt(1 - 3 / (2 R_t)), from the place to the camera,
  eight points each side of R_t), taken back along McVittie's comoving line by its light's time and that lead
  (`pastPlace`, `comovingPast`, `sliceFrames`), its own move beside the carry to third order (a simplification, its
  three facts over `pastPlace`). A place past the cone, past the growth's horizon, is taken back along its line to
  where its light leaves within it (`MCVITTIE_LOST`). The camera's own climb is its own clock's against the step's far
  clock, `shellPace` of its distance (`cameraClimb`), whichever way the light comes: the Doppler of its carry against
  the static frame is the light's stretch over its way (E9), so a term of the direction, s / E(theta), would count
  it twice; a body carried with the growth climbs by its comoving frame's pace as well (`step_space_light.ts`), so
  one carried beside the camera is seen unshifted. That is the coordinator's decision of 13.12.2026 on the operator's
  standing word of 09.12.2026: `shellPace` stays and s / E(theta) is dropped, as e29d3cb2's finding argues. The
  traced disc, the Horizon Grid and a ringing hole's bend follow each pixel's path as the static camera's of the
  direction `comovingStill` gives, the grid seen from the comoving camera (`u_horizonGrowth`).
  A neutron star in the hole's stead takes the same camera (13.12.2026): Size is the shadow its mass would cast and
  Star Surface its rim in that lighter hole's shadow radii, so it lies as deep in its well whatever the growth; the
  step takes matter at that surface, the lens is the comoving camera's, and the face (`neutronPlace`) reads each
  pixel's path back by the camera's g D / s (`u_neutronCamera_carry`) over the static sine of the rim's path
  (`u_neutronCamera_sine`), the rim where `comovingSeen` carries that sine. The surface stands at rest in Kottler's
  well: its heat is seen from the far clock by sqrt(`holeWell`) of its depth, and its light leaves at the sine x
  sqrt((w - (H R / c)^2) / (w - (H R / c)^2 x^2)), w = 1 - r_s / R, x the path's b' over the rim's
  (`u_neutronBend_growth`).
  The blast's echo round the lone hole takes the same camera (14.12.2026, `docs/scene/echo.md`): a pixel's ray to the
  dust is the path of the static direction it carries to, its time and the blast's radial light's McVittie's (the
  legs of `MCVITTIE_LEG_GLSL`, which `mcVittieTime` reads too), a ray past its nearest point that leaves the growth's
  horizon lighting no grain; the camera saw the blast's own light where its comoving line stood then, so the delay
  adds the blast's light's time from there to the camera (`echoLine`, each frame from the front's run), and it is
  handed as the step's far clock's run along that line over it (`echoCarried`), the clock the fronts are drawn by.
  The blast's light outruns a comoving line, so the lighting holds whether the dust rests or is carried. A pair keeps
  the static camera, so its echoes, still or moving, keep theirs. Written and not run (the operator's word of
  13.12.2026, no tests): the laws "A camera that moves with the growth sees a grain of the blast's dust lit when the
  blast's light gets there" (`scripts/laws/rays.mjs`), "The light
  of an image takes by McVittie's clock ...", "The step draws a place carried with the growth where comovingImage
  sees it" (from the step's slice, at Expansion 3 and 10), "The camera that moves with the growth climbs by its own
  clock against the far one" (`scripts/laws/light.mjs`), "In a growing space the orbiting stars circle the comoving
  camera's lighter hole" (`scripts/laws/stars.mjs`), "A camera that moves with the growth sees a neutron star's face
  where its rays followed directly meet the surface" (`scripts/laws/rays.mjs`) and "In a growing space a neutron star
  in the hole's stead is seen from the camera that moves with the growth" (`scripts/laws/bodies.mjs`), and the mirror
  rows `comovingSweep`, `comovingTan`, `comovingPast`, `mcVittieTime` and `sliceLead`; nor any still. Expansion 0, a
  spin, a pair and a planet take the static camera, gated.
  F41's remainder (14.12.2026, `docs/scene/comoving_camera.md`): where F43's stepped past runs the body's geodesic in
  McVittie's comoving frame is stepped back as the step steps it (`step_past.ts`: the static frame within the
  turnaround radius, past it the comoving pull, clock, move, Hubble's drag and the carry along the comoving line, the
  hand-over between them), its pieces on the far clock and the delay on McVittie's, e (s + `sliceFrames`) of the one
  for s of the other; the camera's own clock enters the stroke's span (`cameraSpan`, span pace / s); a place past the
  cone enters no secant and its solve goes on over the frames that follow within the line's reach (`pastCone`); the
  echo's fades take the grain's distance where the blast's light lit it (`echoLit`). A shrinking space takes the
  comoving camera: within the growth's horizon a heavier hole (`comovingCamera`'s k above 1), the sweep, shadow, ring
  and images at g below 0, the light time with each K of its sign and the slice with time turned; past it the sky
  alone (`skyOnly`), E59's hold staying there. Written and not run (no tests, 13.12.2026): the law "A camera that
  moves in with a shrinking space sees a still hole's shadow where its rays followed directly fall in"
  (`scripts/laws/rays.mjs`).
- **A shrinking space** (read 13.12.2026, drawn 14.12.2026). McVittie's comoving observer stands there: McVittie's metric at a steady H
  below 0 is Kottler's sliced the other way in time, its observer moving in at dR / dtau = H R. Turning time keeps a
  ray's E, L and path, so within the growth's horizon (u^2 (1 - u) = g^2, as in a growing space) it sees the ray of b'
  where `comovingRay` carries the static camera's direction with g below 0, a boost toward the hole that shows the
  shadow smaller, and its sky lies again at the growth's horizon past the hole. Size's shadow then asks a heavier hole
  (`comovingCamera`'s k above 1, which its halving in (0, 1] does not seek), whose own growth moves the camera nearer
  the horizon. Past the growth's horizon a shrinking space is the past region: everything there, light too, moves in,
  so no light that has passed the hole reaches the camera, which sees no shadow, only sky from the past's infinity.
  The static camera stands only within the horizon (Expansion above -1.33 round the default hole): past it it is no
  observer nature has. Drawn so (Now), past the horizon the sky alone.
- **Remainder** (13.12.2026, the rest of it 14.12.2026):
  - Where `seeLine` does not open the stepped past, the body's own move beside the carry is the line's third order
    carried back whole (the three facts over `pastPlace`).
  - The camera past the growth's horizon of a shrinking space sees the field's images straight, with no bend of the
    light that comes in from farther out and no loss of the light of places nearer the hole (the three facts over
    `comovingAt` in `scene.ts`); the blast's echo keeps the static camera's in a shrinking space.
  - A neutron star's surface past the growth's horizon, where nothing stands at rest, is drawn dark at a flat leaving
    angle (`holeWell` 0); the comoving camera keeps g at 0.0337 or under, so its horizon stays past 29 r_s.
  - The echo's fades read the pixel's ray as it is now for the moment the front passed (the three facts over
    `echoLit`).
  - Not run (no tests, 13.12.2026): the laws of Done when, `lab.mjs mirrors` and `hlsl`, a bench of the step's cost
    under the growth (the stepped past's pieces, two `sliceLead`s a call) and a still. No law's text is written for the
    stepped past under the growth (as F43's stepped text has none: no stand-in hands the step's laws), the camera's
    span, the solve past the cone, the echo's fades and the shrinking space's images.
- **Law.** A camera moving with the growth D from the hole (McVittie's comoving observer, dR / dtau = H R) sees
  the ray of b = L / E at sin(theta) = b f / (D (s - (H D / c) sqrt(1 - b^2 f / D^2))), f = 1 - r_s / D - (H D /
  c)^2, s = sqrt(1 - r_s / D); its path is Schwarzschild's of b' = b / sqrt(1 + (H b / c)^2); the shadow, b' =
  SHADOW_RADII r_s, tends to sin(theta) = SHADOW_RADII H r_s / c far off. Its sky is where a ray reaches the
  growth's horizon, past the hole for E above 0, from outside for E below: with no hole that is the camera's own
  direction (a comoving camera sees the growing space unbent).
- **Target.** The body's own move beside the carry by its geodesic in McVittie's comoving frame wherever the third
  order leaves half a pixel; past a shrinking space's horizon the comoving camera's rays from the past's infinity.
  Expansion 0 costs nothing.
- **Done when.** Laws: the shadow the lens hands at Expansion 1.2, 10 and 128 round the default hole where that
  camera's ray followed directly falls in, within a pixel; a body at rest 6 r_s from the hole drawn where that
  camera's ray from it arrives, within half a pixel, and the card's image of a place carried with the growth past
  the growth's horizon within half a pixel of `comovingImage`'s (held against light followed finely); at Expansion
  128 and Size 102 the growth under Nariai's; "The light of an image takes by McVittie's clock ..." (0.05 r_s / c of
  `comovingBack`'s), "The step draws a place carried with the growth where comovingImage sees it" (half a pixel, from
  the step's slice), "The camera that moves with the growth climbs by its own clock against the far one" (1e-5
  doublings) and "In a growing space the orbiting stars circle the comoving camera's lighter hole" (2^-10) holding;
  "A camera that moves with the growth sees a neutron star's face where its rays followed directly meet the surface"
  (0.004 radians, its light's leaving sine within 0.002, at Expansion 1.2, 10 and 128) and "In a growing space a
  neutron star in the hole's stead is seen from the camera that moves with the growth" holding; the mirror rows
  `comovingSweep`, `comovingTan`, `comovingPast`, `mcVittieTime` and `sliceLead` holding on the card; "A camera that
  moves with the growth sees a grain of the blast's dust lit when the blast's light gets there" (its direction round
  the blast within 0.002, its distance and seen time within 2% of the comoving ray followed back and the clocks summed
  finely, at Expansion 1.2, 3 and 10; `echoLine` within 1e-4) holding; "A camera that moves in with a shrinking space
  sees a still hole's shadow where its rays followed directly fall in" (within a pixel at Expansion -0.6 and -1.2, each
  ray's sky within 1e-6 radian, no shadow at -3) holding.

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
  frame's chord, Schwarzschild's pull and its rate (the yes of 13.12.2026 over `RETARDED_GLSL`), wherever that leaves
  the image within half a pixel; elsewhere (14.12.2026, F43's Target) the body's own geodesic stepped back over the
  delay in pieces (`step_past.ts`: `pastStep`, a cursor the two images share, in the step's own law by the body's own
  time and its time s, `pullAt` and `wellPull`, Kerr's `kerrOpen` constants, `kerrClose` and `kerrRate`, its clock at
  Far Clock's share, each piece bounded by `pieceSpan`), opened by `seeLine` within 6 r_s of a hole, past half the
  line's reach, and where the line's next term would be half a pixel; under Expansion only while the camera moves with
  the growth (McVittie's comoving geodesic, F41's remainder, 14.12.2026), not while Inertia is below 1. Its simplification's yes (14.12.2026, the standing word) is over `PAST_GLSL`: the
  holes stand where the frame ends, each hole's own term where a pair would take the exact metric, Orbital Force's
  medium left out. A body born in place (in orbit, a torn star's debris) keeps its age in its primary's b (`lightLeft`)
  while young, and nothing of it is drawn while the light the camera sees left before its birth, its stroke starting
  where it was born; the sheet's matter draws no world line. Where the past is stepped each image's Doppler takes the
  body's motion when its light left (`pastSeen`, by the observer the light block counts it by). A spin's turn, a pair's
  motion, Orbital Force, Inertia and Expansion only in the chord where the third order holds, but while the camera moves
  with the growth, where the place is carried back along McVittie's comoving line and its light's time is McVittie's
  (F41's Now). Each image's delay and b kept in the record
  (`lightLeft`), so a frame solves one light's time an image; the step 200.5 µs at the defaults against master's
  139.1, 1.44 of it, and at 200 000 1 176.3 against 856.1, 1.37, taken as the law's own cost (`docs/step_cost.md`). The light time's table holds unit 16 alone
  since G18, `copyTarget`'s targets made on a unit of their own, held by the law "Each texture stays on its unit".
- **Remainder** (F43's first part landed 13.12.2026, its carry for the comoving camera the same day, its Target's code
  14.12.2026):
  - The second image of a place behind the camera is not drawn (the near plane takes it); nature's stands near
    the far edge of the ring, dim.
  - The stepped past leaves out what its yes over `PAST_GLSL` names: the holes' motion over the delay, the exact
    pair's metric, Orbital Force's medium, Inertia below 1 and Expansion where the camera does not move with the
    growth (under the comoving camera McVittie's comoving geodesic is stepped, F41's remainder, 14.12.2026).
  - The laws' text for the stepped past is not written: the stand-in of `retardedDelay` in `scripts/laws/rays.mjs`
    cuts `RETARDED_GLSL`, the third order alone, and the stepped text reads the step's numbers and laws
    (`LAWS_GLSL`, `u_step`), which no stand-in hands; the law at Base Speed 0.3 (24 px) waits for it, with the
    falls and circles from 2 r_s and a newborn in orbit drawn nothing before its birth.
  - Not run (no tests, 13.12.2026): those laws, `lab.mjs hlsl` and a bench of the step's cost at the defaults
    (the cursor's pieces within 6 r_s, two pulls a piece, `kerrSeen` written out twice more), and a still.
- **Law.** x(t_e) where the body's own geodesic put it, as F43 said.
- **Target.** The geodesic stepped back in pieces over the delay wherever the third order leaves half a pixel
  (within some 4 r_s, and the near field at Base Speed 0.3 and up), in the step's own law with the knobs it is
  stepped by. Its cost at the defaults.
- **Done when.** The waiting law at Base Speed 0.3 holds; the law's falls and circles from 2 r_s; the step's cost.
