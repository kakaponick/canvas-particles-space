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
