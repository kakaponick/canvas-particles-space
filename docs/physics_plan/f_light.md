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

### F16. A blast's light echo round a pair that moves or spins

Sources: E17 and E18 (10.12.2026 and 11.12.2026, `docs/scene/companion.md`, "The field of two holes"); F13's echo
round a pair (`blast_echo.ts`: `echoPull`, `echoTable`, `echoPairGrain`; `docs/scene/lens.md`).

- **Now.** The echo's light round a pair keeps the still pair's field without spin while it runs: the holes stand
  where the frame places them, their motion and their turn of space add nothing to the metric, and the blast's
  light is a table over the plane through the axis of the two, traced when the pair's shape changes. On live
  frames the pair moves, at 0.21 c a hole and 0.05 rad a frame at Companion Size 1 and Distance 2.2, and either
  hole may spin about an axis of its own (the step's field takes both since E17 and E18).
- **Law.** Light keeps the pair's metric (`pair_metric.ts`): its null geodesic through the shift (the holes'
  motion and each one's turn of space), the lapse's motion terms and each hole's Kerr space, with the holes where
  they stand at the light's own time along its path.
- **Target.** The camera's ray and the blast's light through the pair's metric, moving and spinning, the holes
  placed at the light's time; the blast's table, whose symmetry about the axis the motion and a spin off the axis
  break, traced for the turning pair or its light followed per pixel; gated on a pair that moves or spins.
- **Done when.** A law holds a grain's place and seen light-time round a turning pair against the metric's null
  geodesic followed finely; the composite's time while a blast runs round a moving pair, against master, is in
  the commit.

### F19. The lines' second image, and the light of both their images

Sources: F3 (10.12.2026); `docs/scene/front.md`, "The image".

- **Now.** The field's particles are drawn at both their images, each with the light its area holds (F3). The
  lines (the orbits' traces, the flows) are moved to their primary image alone (`sideOf`, `rayMove` in
  `line_shaders.ts`) and keep their light: a trace that passes behind the hole has no arc under the shadow,
  and its arch over the shadow is no brighter than the line.
- **Law.** Every image of a point carries the light its area holds, b / b0 times |db / db0| (`imageGain`); the
  second image stands on the far side of the centre, where the camera sees the ray that goes the other way
  round (`imageShift` of `BEHIND_GLSL`, "other").
- **Target.** Each line program that Ray Image moves (the orbits, the flows) draws its second image in a draw
  of its own, as the field's stamp does (`drawParticles`): its ends solved by `imageShift`, a piece the rays
  tear dropped (`rayTorn`), and both images' light by `imageGain`. Its cost: a solve is the step's unit, 0.6
  ns a particle at 200 000 for a particle's six (`docs/frame_cost.md`, "The camera's leg is the images'
  arithmetic"); a line's vertex solves its ends at each of its four corners, some sixteen solves a piece for
  both images and their light. The lines' passes are timed first: `docs/frame_cost.md` has no Now for them.
- **Done when.** A still of a flow round the hole: its second image under the shadow and its arch over it
  brighter, as the traced disc's map of the same flow shows them.
