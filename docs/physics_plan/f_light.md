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

### F29. A camera in a hole's well sees every light bluer by its own climb

Sources: F21 (11.12.2026: its law counts the shift a far clock does, "the camera's own well is no part of
it").

- **Now.** Every shift the scene draws is the one a camera far away would see: the field's step
  (`climbedBy`, `motionShift`), the lines, the traced disc (`discShift`), the rings. The 3D camera stands at
  rest D from the hole, 29 r_s by default, where its clock runs sqrt(1 - r_s / D) as fast as a far one's: all
  light reaches it 1.018 times bluer than drawn there, and 1.22 times from 3 r_s.
- **Law.** A static camera at D sees a photon of energy 1 at infinity at 1 / sqrt(1 - r_s / D), Kottler's
  well in a growing space and Kerr's lapse round a spin; its light (g^Beaming) and its colour with it.
- **Target.** One number a frame, the camera's own climb, added to the doublings of every program that
  shifts light, handed by `advance` beside the poses; a shift the composite adds in the screen's numbers takes
  it as F22 settles.
- **Done when.** A law: a particle at rest far from the hole seen from cameras 3, 12 and 29 r_s off is shifted
  by 1 / sqrt(1 - r_s / D) within 1% in the step, the lines and the traced disc.

### F30. A spinning pair's echo costs the composite what a turning pair's did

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
