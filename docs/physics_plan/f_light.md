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

### F3. Matter behind a hole: its second image, at any distance

Sources: light 2.3; `docs/scene/front.md`, "The image".

- **Now.** The layer behind the holes is read along the bent ray as sky infinitely far away. Ray Image draws
  matter within Image Reach (6 radii) at its primary image, from a table of the Schwarzschild ray; a spinning
  hole borrows that table. There is no second image: the far side of a disc of particles does not show under
  the shadow. A stroke the rays tear is dropped by two numbers written in (`rayTorn`).
- **Target, in two steps.**
  1. The second image: within reach, a second stroke of the same particle on the far side, from the table's
     branch for the angle 2 pi - psi. The stamp's pass is measured, at 24 000 and at 200 000.
  2. Image Reach as far as the field: the table goes over into the thin lens by itself. Matter is then never
     read as sky, and the band behind the holes (`behindShare`, `frontDepth`, `ownShare`) has nothing left to
     decide. This step removes code from `stroke` (`step_stroke.ts`).
- **Done when.** A still of matter in orbit at 4 radii, seen from 20 degrees above its plane, Traced Disc off:
  the far side arches over the shadow and a thin second arc lies under it.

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

### F12. The sheet round a spinning hole is Kerr's equator

Sources: F8's floor (10.12.2026); the sheet's Kerr matter (3e65d82, af4e4334).

- **Now.** The sheet's measure is Schwarzschild light's: what lies r from the hole stands where light whose
  nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot` in `step_sheet.ts`, `sheetRadius` and
  `mediumRadius` in `light_front.ts`, `MEASURE_GLSL`), least at the photon sphere, so the sheet has no place
  for anything nearer than 1.5 r_s. Its throat is that photon sphere at b = 2.598 r_s, its surfaces are
  Schwarzschild's (`sheetSlow`, `sheetSpace`), and its bottom takes matter there at any spin (`sheetWell`, its
  yes of 09.12.2026 kept on 10.12.2026): matter going round with the spin that Kerr keeps nearer, on bound
  orbits from a spin of 0.464 along the sheet's normal and on circles from 0.782, 3.0% of the field at Spin
  0.9 and 7.7% at 0.998 over 13 s.
- **Law.** Kerr's equator. Its space at t = const (Boyer-Lindquist) is dl² = r² / Δ dr² + R² dφ², with
  R² = r² + a² + 2 M a² / r and Δ = r² - 2 M r + a², and has a surface along one more direction down to the
  horizon for a spin below 1: dz² = (r² / Δ - (dR / dr)²) dr². Light in the equator that turns at r has two
  impact parameters, with the spin and against it: b± = (r² + a² ± a sqrt Δ) / (sqrt Δ ± a), M = 1.

  | Spin | Horizon | With the spin: photon orbit, b | Against: photon orbit, b | Shadow seen from the axis |
  |---|---|---|---|---|
  | 0.9 | 0.718 r_s | 0.779, 1.422 r_s | 1.955, 3.416 r_s | 2.458 r_s |
  | 0.998 | 0.532 r_s | 0.537, 1.055 r_s | 1.999, 3.498 r_s | 2.415 r_s |

- **What it settles.** Which light measures the sheet, since the two senses of Kerr's light give two
  measures, neither the shadow the composite draws from the sheet's normal (with the spin, the throat would
  stand at 1.055 r_s inside a shadow of 2.415 at 0.998); where the throat stands against that shadow; the
  surface of Kerr's equator under Well Shape, as `sheetSpace` is Flamm's at Well Shape 1, Well Width 1 and Well
  Depth 1; the step's bottom at the least of the measure taken, which lifts the floor; and all the light laid
  on the sheet with it (`sheetRadius`, `mediumRadius`, `MEASURE_GLSL`, the photons, Light Front, the path of
  light), which runs in Schwarzschild's medium, so it overlaps B4's one medium.
- **Done when.** Each choice above taken, with the operator's yes where it simplifies; a law: the sheet at Well
  Shape 1, Well Width 1 and Well Depth 1 round a spin of 0.9 is Kerr's equator's surface within 1% at three
  radii; matter the step keeps on Kerr's circles at 0.998 is not taken by the bottom; light and matter as far
  from the hole stand at one place of the sheet, as `sheet_measure.mjs` holds today.

### F15. A blast's light echo round a spinning hole follows the Kerr ray

Sources: F11's echo (`blast_echo.ts`, `echoGrain`), a simplification found with no yes on 10.12.2026; the
lens's `kerrRay` (`kerr_glsl.ts`). Round a pair whose hole spins: E18.

- **Now.** Round one hole the echo follows Schwarzschild's ray from the camera (u'' = 3/2 u² - u in its plane)
  whatever the spin. It leaves out the spin's bend of the echo's light, and stops holding at any spin above 0.
  Nature's law costs a Kerr ray per pixel while a blast runs, as the lens's `kerrRay` is, not measured.
- **Law.** Light round a spinning hole follows Kerr's null geodesic: the grain a pixel sees and the time its
  light takes are those of the Kerr ray from the camera.
- **Target.** The echo's grain and delay from the Kerr ray, as the lens takes it, gated on a spin above 0.
- **Done when.** A law holds a grain's place and seen light-time against a finer Kerr trace at spins 0.5 and
  0.9; the composite's time while a blast runs round a spinning hole, against master, is in the commit.

### F17. A struck hole's horizon keeps its own shape beyond l = 2

Sources: F14's solver (`scripts/ringdown/strain.mjs`, 10.12.2026); the yes of 09.12.2026 over the spherical
shapes in `ring_modes.ts`.

- **Now.** A struck hole's oval on the picture is each tone's l = 2 part alone, the spherical shape a hole
  without spin has. The horizon's intrinsic curvature that each tone moves, which F14's solver works out, holds
  more beyond l = 2 as the spin grows: against its l = 2 share in amplitude, for m = 2 0.7% at Spin 0.3, 3.1% at
  0.6, 10.5% at 0.9, 18.9% at 0.99 and 21.6% at 0.998; for m = -2 0.7%, 3.8%, 15.8%, 34.4% and 41.4%.
- **Law.** The horizon's shape is what its intrinsic curvature stands for, every l of it: a tone of a spinning
  hole moves the curvature D^A D^B dq_AB of its own cross-section, and its part on each Y_lm is a share of the
  radius of (l - 1)(l + 2) / 2 per unit of R^2 dRicci.
- **Target.** Each tone's shares of l = 3 and 4 against its l = 2 one, solved ahead by `strain.mjs` into the
  table beside Q, laid into the oval's harmonics on the picture (h_3 and h_4, which the merger's shape fills
  already, `u_holeOvalTwo`, `u_holeOvalFour`); nothing more a pixel.
- **Done when.** A law: at spins 0.6, 0.9 and 0.998 the oval's harmonics hold the solver's shares of l = 3 and 4
  within 1e-6 for a strike in the equator, and the yes over the spherical shapes names only what is still left.
