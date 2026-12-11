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

### F7. A disc's heat is Novikov and Thorne's, with the spin's inner edge

Sources: light 2.7, 2.8; step 2.8.

- **Now.** `discHeat` (one text, `DISC_HEAT_GLSL`): T goes as r^(-3/4) (1 - sqrt(r_in / r))^(1/4), Newton's thin
  disc, with r_in the spin's last orbit in the step (`s_lastOrbit`) and 3 r_s at any spin in the traced disc
  (`LAST_ORBIT`), and the heat held at its most inside 49/36 of r_in, where a real disc goes dark; a law of
  `scripts/laws/heat.mjs` holds that form. The traced disc follows Schwarzschild's ray (`discRadii`) even when
  the sky is traced through Kerr, shifts its light as a circular orbit's seen from far away, and keeps the orbit
  a circle inside the last stable one (`DISC_CLOSEST_ORBIT`).
- **Law.** Page and Thorne 1974: the flux of a thin disc round a Kerr hole in closed form, zero at the last
  stable orbit, at its most near 9.5 GM / c² for no spin (check the number in the paper). Inside that orbit
  the gas falls with the energy and angular momentum it had there.
- **Target.** `discHeat(r, a)` read from a row of numbers the main thread works out when the spin changes, as
  `updateShadowShape` does its outline, in the one text both callers run (`DISC_HEAT_GLSL`), whose law in
  `heat.mjs` it replaces. Inside the last orbit the plunge's velocity for the shift. The disc's crossings by the
  Kerr ray in the composite's `TRACED_DISC` program, its pass measured. The disc's tilt takes the spin's last
  orbit (`lastOrbit` in `kerr_orbit.ts`, `s_lastOrbit`).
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

### F21. The shift of a particle's light along the ray that reaches the eye

Sources: light 2.16; step 2.12.

- **Now.** `dopplerShift` (`step_light.ts`) takes g = sqrt(1 - beta^2) / (1 - beta . n) with n the straight
  line from the particle to the camera. Near a hole the light that reaches the camera leaves along the bent
  ray, and on the second image (Ray Image) along the ray that goes the other way round. And its beta is the
  speed the body's own clock counts in Schwarzschild's r, u / sqrt(1 + u^2), where the observer at rest
  there, by whose clock the climb is taken, counts the part along the radius 1 / sqrt(1 - r_s / r) times as
  large: near a horizon a fall's shift is understated, and along the straight line it lights what falls
  toward the camera, g up to 2.4 times the climb's for a fall from rest far away and 4.2 for a disc's plunge
  (E14, 11.12.2026: where a horizon takes a body lit white the climb alone leaves under half a level of the
  screen, the step's shift 2.4 and 6.4 levels).
- **Law.** n is the direction the null geodesic from the particle to the camera leaves it along, one for each
  image, and beta the speed the observer at rest at the particle measures: together
  g = (1 - r_s / r) / (E - u_r n_r - sqrt(1 - r_s / r) u_t . n_t) for a body of energy E, which near a horizon
  is (1 - r_s / r) / (2 E) for every ray that leaves, whichever way the body falls.
- **Target.** The step reads the direction a ray leaves along from the table Ray Image reads (`ray_image.ts`),
  for each image, in place of the straight line; the second image's stroke takes its own shift, a float of
  the record beside its light.
- **Done when.** A law: the shift of matter on a circular orbit at 6 r_s seen edge on, by both images, against
  the null geodesic followed directly (`scripts/laws/direct.mjs`), within 1%, and of a fall from rest far
  away seen along its radius, (1 - r_s / r) / (1 + sqrt(r_s / r)), within 1% down to where a horizon takes
  it; the step's microseconds before and after in `docs/frame_cost.md`.

### F22. What the composite draws adds in light

Sources: F1 (11.12.2026), `docs/scene/light.md`, "One shift of light".

- **Now.** The composite reads the particles' layer in light and makes it the screen's numbers at once
  (`scene` in `composite_shader.ts`, `pow(..., 1 / 2.2)`); all it draws after, the sky's stars, the rings, the
  Horizon Grid, the traced disc, the planet, the blast's show, is added to those numbers, not to light. Two
  lights of 0.5 each in the screen's numbers make 1.0 there, where in light they make 0.69. Only the front
  layer (`u_front_on`) and a neutron star are added in light. F1 keeps a shift's power right on what is added
  so (`shiftScreen`), not the sum.
- **Law.** Light adds: two sources on one pixel give the sum of their lights.
- **Target.** The composite works in light from the layer's read to the film's knee, every body's light added
  there, and the gamma taken once before the knee and the grade (`composite_film.ts`); the colours a setting
  gives in the screen's numbers made light where they are read. `shiftScreen` leaves for `shiftLight`. The
  pass's microseconds before and after in `docs/frame_cost.md`.
- **Done when.** A law reads a ring's pixel over a lit sky off the composite's text: its light the sum of the
  ring's and the sky's, within the card's rounding; a still of the defaults beside master in the commit.

### F23. An image's stretch along the line from the centre, taken about the point

Sources: F19's law (11.12.2026, `scripts/laws/rays.mjs`, waiting); `docs/scene/front.md`, "The image".

- **Now.** `imageGain` (`BEHIND_GLSL`) takes an image's stretch along the line from the hole's centre one way,
  from the point to a place a twentieth of the shadow's radius farther out (`IMAGE_NUDGE`; a smaller step falls
  within a row of Ray Image's table), and F3's law holds it against the rays' images of those two places. Where
  the stretch changes within that step, close to a hole and nearly straight behind it, the light is off the
  rays' own stretch about the point: 1.32 of the point's light against 1.10 at 1.8 r_s and 170 degrees round
  from the default camera, 2.81 against 2.72 at 4 r_s and 170 degrees from a camera 12 r_s off, over 0.01 of
  the point's light at 23 of the law's 94 images. The lines' map of a piece (`pieceImage`) takes the same
  step.
- **Law.** An image's light is its area over the point's: db / db0 at the point itself.
- **Target.** The stretch taken either side of the point (one more solve an image: a particle's six become
  eight, a line's corner's three four), or read off the table's own slopes where its rows are fine enough; the
  step's and the lines' microseconds before and after in `docs/frame_cost.md`.
- **Done when.** The waiting law holds: each image of a point within 0.01 of the point's own light of what
  the rays' stretch about it gives.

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

### F27. The pair closes and its plane turns while a blast's light runs

Sources: F16 (11.12.2026, `blast_echo_moving.ts`: `layLightPair`, `echoSheetShape`); `companion.ts` (`stepPair`,
`precessed`).

- **Now.** The echo's light lays the holes on a circle at the frame's gap and rate for the whole of its path, and
  the table's pair is the frame's turned back over the blast's age. What closes the gap (Inspiral) and what turns
  the orbit's plane (Precession) while the light runs is left out, and a pair that merges while the light is out
  keeps two holes for it. At Inspiral 1 the closest equal pair, 5.7 r_s apart, closes 6% of its gap in 20 r_s / c
  (da / dt = -3.2 / a³ in r_s) and merges some 80 r_s / c on, inside the echo's run across the frame; at
  Distance 8 the gap closes under 0.01 r_s in that time. At Inspiral 0, the default, with no spin off the
  orbit's axis, the pair is the circle the light takes. A spin off it turns the plane (Precession 1, the main
  hole at Spin 0.9, its axis 100 degrees from the orbit's): round a companion of Size 0.7 at the default
  Distance the orbit's axis turns 7.5e-5 rad per r_s / c, 0.009 rad over a blast 3 s old (117 r_s / c), which
  moves the holes up to 0.08 and 0.11 r_s, four and five of the table's bar; with a companion spin of 0.7 too,
  1.0e-4; round the closest pair 4.1e-3, 0.08 rad in 20 r_s / c. The frame's pair is turned back to the blast
  about the frame's own axis, so such a pair reads as another at the blast each frame and its sheet table is
  traced on every frame (2 264 to 2 292 µs with both spins, `docs/frame_cost.md`) where its Blast Clock runs
  with the scene and one table would hold.
- **Law.** The holes stand at the light's time on the orbit they keep: Peters' closing, a(t) = a0 (1 - t / t_c)^(1/4)
  with the phase it gives, the orbit's plane turned by the spins' precession, and one hole from the moment the
  two merge.
- **Target.** `layLightPair` and the card's `pairHoleAt` for light take the gap, the phase and the plane at the
  light's time from the closed forms the pair's clock keeps (`companion.ts`), a hole's inward speed joining the
  metric's motion terms; the table's pair is the pair at the blast, its gap then; light still out at the merger
  takes the merged hole's field from that moment.
- **Done when.** A law at Inspiral 1 round the closest pair holds a grain's seen light-time against the fine light
  through the pair on its inspiral, within the row's bar; the law that waits in `scripts/laws/echo.mjs` holds, a
  pair whose plane a spin turns traced once while its Blast Clock runs; the composite's time against master is
  in the commit.
