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

### F43. Every image of a field particle is drawn where the particle stood when its light left: a long past

Sources: F43's first part (13.12.2026: `worldLine`, `retardedDelay`, `retardedEnds` in `step_retarded.ts`; the law
"Every image of a field particle is drawn where the particle stood when its light left" and the waiting one at Base
Speed 0.3 in `scripts/laws/rays.mjs`; the simplification's yes over `RETARDED_GLSL`); its carry for the comoving
camera (13.12.2026, `comovingImage`, drawn by the comoving camera, `docs/scene/comoving_camera.md`).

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
  the growth (McVittie's comoving geodesic, 14.12.2026, `docs/scene/comoving_camera.md`), not while Inertia is below 1. Its simplification's yes (14.12.2026, the standing word) is over `PAST_GLSL`: the
  holes stand where the frame ends, each hole's own term where a pair would take the exact metric, Orbital Force's
  medium left out. A body born in place (in orbit, a torn star's debris) keeps its age in its primary's b (`lightLeft`)
  while young, and nothing of it is drawn while the light the camera sees left before its birth, its stroke starting
  where it was born; the sheet's matter draws no world line. Where the past is stepped each image's Doppler takes the
  body's motion when its light left (`pastSeen`, by the observer the light block counts it by). A spin's turn, a pair's
  motion, Orbital Force, Inertia and Expansion only in the chord where the third order holds, but while the camera moves
  with the growth, where the place is carried back along McVittie's comoving line and its light's time is McVittie's
  (`docs/scene/comoving_camera.md`). Each image's delay and b kept in the record
  (`lightLeft`), so a frame solves one light's time an image; the step 200.5 µs at the defaults against master's
  139.1, 1.44 of it, and at 200 000 1 176.3 against 856.1, 1.37, taken as the law's own cost (`docs/step_cost.md`). The light time's table holds unit 16 alone
  since G18, `copyTarget`'s targets made on a unit of their own, held by the law "Each texture stays on its unit".
- **Remainder** (F43's first part landed 13.12.2026, its carry for the comoving camera the same day, its Target's code
  14.12.2026):
  - The second image of a place behind the camera is not drawn (the near plane takes it); nature's stands near
    the far edge of the ring, dim.
  - The stepped past leaves out what its yes over `PAST_GLSL` names: the holes' motion over the delay, the exact
    pair's metric, Orbital Force's medium, Inertia below 1 and Expansion where the camera does not move with the
    growth (under the comoving camera McVittie's comoving geodesic is stepped, 14.12.2026).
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
