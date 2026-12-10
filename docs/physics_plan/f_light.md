# F. Light: where the picture leaves nature

Matter is drawn on the screen and bent afterwards as if it were sky, and every place that colours light does
it its own way.

### F1. One shift of light, one function

Sources: light 3.2, 2.16, 2.10; step 2.12.

- **Now.** A shift g becomes a colour and a brightness in several places:
  - `shiftedLight` (the Horizon Grid alone), a power of 4 written in, held within an octave;
  - a mix toward the ring's two side colours: the stroke shader, the traced disc, the ring;
  - the stars: dimmed, never coloured, and no Doppler at all;
  - a mix toward the ember colour, twice in the composite;
  - `blackBody` (`grade.ts`), which only the grade's white reads;
  - `blackBodyLight` (`black_body.ts`, the mirror `blackBodyLight`), Planck's law in the screen's primaries
    from 420 K to past 10^7 K, which a neutron star's surface reads at g T (`neutronLight`). It is the colour
    this package's target gives what has a heat; `SHIFT_GLSL` takes it, and the grade's Kim fit folds into it.

  The powers: the ring a cube written in, the particles a knob at 3, the disc a knob at 4, the well's climb
  (1 - r_s / r)², which is g^4. A particle's g is taken along the straight line to the eye.
- **Law.** I / nu³ is the same for every observer: a surface seen g times bluer is g^4 times brighter, and a
  black body at T is seen as one at g T.
- **Target.** One GLSL text, `SHIFT_GLSL`, read by every caller: the brightness g to the power of one knob, 4
  by default; the colour, for what has a heat (Orbit Heat, Disc Heat), the black body's at g T; for a particle
  of the palette, which has no heat, the tint toward two colours stays, as a look with `real: 'none'`. The
  stars and the flows drawn as strokes take the same shift. Later, a package of its own: the direction light
  leaves along, from the table Ray Image reads, in place of the straight line.
- **Done when.** A mirror: at the defaults every caller's brightness is g^4 at g = 0.5, 1 and 2; `grep` finds
  one place that turns a shift into a colour.

### F3. Matter behind a hole at any distance

Sources: light 2.3; `docs/scene/front.md`, "The image".

- **Now.** Ray Image draws a particle within Image Reach (6 radii) at both its images, by the Schwarzschild
  ray from the scene's own camera, each with the light its area holds; a spinning hole borrows that table.
  Past the reach the layer behind the holes is read along the bent ray as sky infinitely far away, and the
  band behind the holes (`behindShare`, `frontDepth`, `ownShare`) decides what goes there. The lines (the
  orbits' traces, the flows) are moved to their primary image alone, with their light unchanged. A stroke
  the rays tear is dropped by two numbers written in (`rayTorn`).
- **Target.** Image Reach as far as the field: the table goes over into the thin lens by itself (its second
  image within 0.25% out to 10 000 r_s). Matter is then never read as sky, and the band has nothing left to
  decide for the field's particles; this removes code from `stroke` (`step_stroke.ts`). The lines draw their
  second image and carry the light their area holds, as the particles do. The step's cost at 200 000 with
  every particle imaged is measured first: within the reach a particle reads the table 28 times round one
  hole (four a place, for its two images' two ends and their light).
- **Done when.** A still of the default flight with Image Reach at the field's edge: matter far behind the
  hole shows both images round the Einstein ring and nothing of it is read through the lens as sky.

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

### F5. The photon ring is the light of what shines

Sources: light 2.11.

- **Now.** The ring is a line drawn at the shadow's edge. Its light is `u_ringBase` plus what 256 bins hold of
  the captures round the hole (`ring_energy.ts`), fading over Afterglow and turned at Flow Speed; its Doppler
  is `((1 + 0.5 D side) / (1 + 0.5 D))^3` at a free angle, Ring Side. Under the traced lens the sky's own
  higher images are already drawn by the sweep.
- **Law.** The ring is the second and later images of whatever shines round the hole, each half a turn
  farther round, brighter on the side the gas comes toward the camera.
- **Target.** With Traced Disc on, the ring is the disc's later crossings, which `discRadii` already finds;
  the drawn ring's base light is then 0 and what remains of it (the captures' glow) is a look with
  `real: 'none'`. Its side follows the spin (`ringSpinFollow`, its default by Q1) and its shift goes through
  F1.
- **Done when.** Traced Disc on and Ring off: a still shows a ring at the shadow's edge from the disc's light
  alone, brighter on the approaching side.

### F7. A disc's heat is Novikov and Thorne's, with the spin's inner edge

Sources: light 2.7, 2.8; step 2.8.

- **Now.** `discHeat`: T goes as r^(-3/4) (1 - sqrt(r_in / r))^(1/4), Newton's thin disc, with r_in = 3 r_s
  at any spin and the heat held at its most inside 49/36 of r_in, where a real disc goes dark. The traced disc
  follows Schwarzschild's ray (`discRadii`) even when the sky is traced through Kerr, shifts its light as a
  circular orbit's seen from far away, and keeps the orbit a circle inside the last stable one
  (`DISC_CLOSEST_ORBIT`).
- **Law.** Page and Thorne 1974: the flux of a thin disc round a Kerr hole in closed form, zero at the last
  stable orbit, at its most near 9.5 GM / c² for no spin (check the number in the paper). Inside that orbit
  the gas falls with the energy and angular momentum it had there.
- **Target.** `discHeat(r, a)` read from a row of numbers the main thread works out when the spin changes, as
  `updateShadowShape` does its outline; one GLSL text for both callers (B6). Inside the last orbit the
  plunge's velocity for the shift. The disc's crossings by the Kerr ray in the composite's `TRACED_DISC`
  program, its pass measured. The disc's tilt takes the spin's last orbit (`lastOrbit` in `kerr_orbit.ts`,
  `s_lastOrbit`).
- **Done when.** A law: the table's flux is 0 at the last stable orbit and at its most where the paper has it,
  within 1%, at spins 0, 0.5 and 0.9; on a still at spin 0.9 the disc's inner edge is at 1.16 r_s.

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

### F10. A particle's light falls as the inverse square of its distance

Sources: F2's finding of 09.12.2026 (`step_stroke.ts`, a stroke's width and light by depth, with no yes over
them); `docs/scene/light.md`, "A particle's light adds".

- **Now.** In 3D a particle's width and light fall with its share of the depth d as (1 − d)³, down to the
  floors Min Size and Min Opacity. Nature's flux falls as 1/z²: between 0.1 and 0.5 of the depth nature gives
  a factor of 25, the scene 5.8. Past 0.9 of the depth the width meets its floor, and past 0.98 the light
  meets its own.
- **Law.** A body's apparent size goes as 1/z from the camera. Light adds, and a particle's light is its
  disc's area at a steady brightness, so its flux goes as 1/z². A body smaller than a pixel keeps its flux,
  spread over the least footprint the frame draws, and its brightness on the frame falls with it.
- **Target.** A stroke's width goes as 1/z from the camera, one division a particle in the step and no new
  pass. Below the least footprint, the stroke lays its flux over that footprint. What Size, Min Size, Depth
  Fade and Min Opacity mean under 1/z² is this package's to settle; none of them keeps the cubic fall.
- **Done when.** A law holds a particle's summed light on the frame: at 1, 2, 4 and 8 times a distance it
  falls as 1/z² within 1% while its footprint is above the floor, and below the floor its flux is kept. The
  step's time against master is in the commit.

### F16. A blast's light echo round a pair that moves

Sources: E17 (10.12.2026, `docs/scene/companion.md`, "The field of two holes"); F13's echo round a pair
(`blast_echo.ts`: `echoPull`, `echoTable`, `echoPairGrain`; `docs/scene/lens.md`).

- **Now.** The echo's light round a pair keeps the still pair's field while it runs: the holes stand where the
  frame places them, their motion adds nothing to the metric, and the blast's light is a table over the plane
  through the axis of the two, traced when the pair's shape changes. On live frames the pair moves, at 0.21 c a
  hole and 0.05 rad a frame at Companion Size 1 and Distance 2.2 (the step's field takes that motion since E17).
- **Law.** Light keeps the moving pair's metric (`pair_metric.ts`): its null geodesic through the shift and the
  lapse's motion terms, with the holes where they stand at the light's own time along its path.
- **Target.** The camera's ray and the blast's light through the moving pair's metric, the holes placed at the
  light's time; the blast's table, whose symmetry about the axis the motion breaks, traced for the turning pair
  or its light followed per pixel; gated on a pair that moves.
- **Done when.** A law holds a grain's place and seen light-time round a turning pair against the metric's null
  geodesic followed finely; the composite's time while a blast runs round a moving pair, against master, is in
  the commit.

### F18. Light on the sheet round a spinning hole runs in Kerr's equator

Sources: F12's measure (10.12.2026).

- **Now.** Round a hole spinning along the sheet's normal the sheet is Kerr's equator and lays light by its
  measure (`sheetRadius(rho, spin)`, `mediumRadius`), so light stands where matter as far from the hole does;
  but the light runs in Schwarzschild's medium: Light Front's eikonal (`frontIndex`, `zoneIndex`), the photons
  (`tracePhotons`), Light Path (`traceLightPath`) and the clocks of Sheet Beams and Field Ring. Light going round
  with the spin and against it bends alike, and the photons are taken at Schwarzschild's photon sphere, which
  the sheet shows at 0.781 of the round throat round a spin of 0.9 and 0.770 round 0.998, outside Kerr's throat
  (0.547 and 0.406): what the sheet draws between is no place of the medium. A simplification with no yes:
  it leaves out the spin's part of light's paths and times on the sheet; it stops holding at any spin along
  the normal, most near the hole, where light's circles with the spin and against it part (0.779 and 1.955 r_s
  round 0.9, against 1.5 at no spin), less far off, as a / b; nature's law costs no frame time, only the
  traces, which run when their inputs change.
- **Law.** Light in Kerr's equator. For a far camera's clock a stationary metric is a medium whose time along
  a path is dt = sqrt(γ_ij dx^i dx^j) + β_i dx^i (its optical geometry, a Randers metric): round the hole light
  runs faster with the spin than against it, and its rays are Kerr's null geodesics in the equator.
- **Target.** That medium for every light on the sheet, with B4's one medium: the photons and the path traced
  as Kerr's rays in the equator (the stepper of `echoKerrGrain` in `blast_echo.ts`, with its independent
  reference `echoKerrTraced`), the front's march with a speed that depends on the direction, each traced again
  when the spin changes; the photons taken at the circle light runs round with the spin, the throat's rim.
- **Done when.** A law: round spins of 0.9 and 0.998 a photon sent at each critical impact parameter, with the
  spin and against it, circles on that circle laid on the sheet (with the spin on the throat's rim), and Light
  Front's first light reaches places of the sheet when a ray followed directly in Kerr's equator does, within
  2%; a solve's and a trace's time against today's in the commit.
