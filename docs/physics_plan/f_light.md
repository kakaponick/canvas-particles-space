# F. Light: where the picture leaves nature

What is real already: the traced lens, a closed form for Schwarzschild and for Kerr, with its higher
images; the medium light runs through on the sheet (the isotropic index, so the Shapiro delay); a
particle's Doppler factor; the well's reddening. What is not: matter is drawn on the screen and bent
afterwards as if it were sky, and every place that colours light does it its own way.

### F1. One shift of light, one function

Sources: light 3.2, 2.16, 2.10; step 2.12.

- **Now.** A shift g becomes a colour and a brightness in five places:
  - `shiftedLight` (the Horizon Grid alone), a power of 4 written in, held within an octave;
  - a mix toward the ring's two side colours: the stroke shader, the traced disc, the ring;
  - the stars: dimmed, never coloured, and no Doppler at all;
  - a mix toward the ember colour, twice in the composite;
  - `blackBody` (`grade.ts`), which only the grade's white reads;
  - `blackBodyLight` (`black_body.ts`, the mirror `blackBodyLight`), Planck's law in the screen's
    primaries from 420 K to past 10^7 K, which a neutron star's surface reads at g T: its heat, the climb
    out of its well and its turn's Doppler factor (`neutronLight`). It is the colour this package's target
    gives what has a heat; SHIFT_GLSL takes it, and the grade's Kim fit folds into it.
  The powers: the ring a cube written in, the particles a knob at 3, the disc a knob at 4, the well's
  climb (1 - r_s / r)^2, which is g^4. A particle's g is taken along the straight line to the eye.
- **Law.** I / nu^3 is the same for every observer: a surface seen g times bluer is g^4 times brighter,
  and a black body at T is seen as one at g T.
- **Target.** One GLSL text, `SHIFT_GLSL`, read by every caller: the brightness g to the power of one
  knob, 4 by default; the colour, for what has a heat (Orbit Heat, Disc Heat), the black body's at g T;
  for a particle of the palette, which has no heat, the tint toward two colours stays, as a look with
  `real: 'none'`. The stars and the flows drawn as strokes take the same shift.
- **Later, its own package.** The direction light leaves along, from the table Ray Image reads, in place
  of the straight line.
- **Done when.** A mirror of `pnpm test`: at the defaults every caller's brightness is g^4 at g = 0.5, 1
  and 2; `grep` finds one place that turns a shift into a colour.

### F3. Matter behind a hole: its second image, at any distance

Sources: light 2.3; `docs/scene.md`, "The image".

- **Now.** The layer behind the holes is read along the bent ray as sky infinitely far away. Ray Image
  draws matter within Image Reach (6 radii) at its primary image, from a table of the Schwarzschild ray; a
  spinning hole borrows that table. There is no second image: the far side of a
  disc of particles does not show under the shadow. A stroke the rays tear is dropped by two numbers
  written in (`rayTorn`).
- **Target, in two steps.**
  1. The second image: within reach, a second stroke of the same particle on the far side, from the
     table's branch for the angle 2 pi - psi. The stamp's pass is measured, at 24 000 and at 200 000.
  2. Image Reach as far as the field: the table goes over into the thin lens by itself. Matter is then
     never read as sky, and the band behind the holes (`behindShare`, `frontDepth`, `ownShare`) has
     nothing left to decide. This step removes code, from `stroke` (`step_stroke.ts`).
- **Done when.** A still of matter in orbit at 4 radii, seen from 20 degrees above its plane, Traced Disc
  off: the far side arches over the shadow and a thin second arc lies under it.

### F4. Light takes time, where it is free

Sources: light 2.9.

- **Now.** Every image reads the scene as it stands this frame. A ray that goes half round the photon
  sphere arrives about 16 GM / c^3 later than the direct one; only the Horizon Grid and the light on the
  sheet count a delay. A change of the flight moves no place: the tilt of the camera's present that a
  change of frame gives (relativity of simultaneity) waits for light that takes its time, by the
  operator's standing word of 09.12.2026 (docs/scene.md, "A change of the flight pushes everything at
  once", which gives its three facts).
- **Target.** The flows have no state: `placeAt` gives a particle's place at any time. The traced disc
  draws its map of the equator at the time each crossing's light left, one map a crossing. For the field
  a delay needs the records of earlier frames, which is memory and a pass: not taken here.
- **Done when.** A film of a single bright clump in a traced flow: its second image lags its first by 16
  GM / c^3 within 10%, in the scene's own light (`world.light`).

### F5. The photon ring is the light of what shines

Sources: light 2.11.

- **Now.** The ring is a line drawn at the shadow's edge. Its light is `u_ringBase` plus what 256 bins
  hold of the captures round the hole (`ring_energy.ts`), fading over Afterglow and turned at Flow Speed;
  its Doppler is `((1 + 0.5 D side) / (1 + 0.5 D))^3` at a free angle, Ring Side. Under the traced lens
  the sky's own higher images are already drawn by the sweep.
- **Law.** The ring is the second and later images of whatever shines round the hole, each half a turn
  farther round, brighter on the side the gas comes toward the camera.
- **Target.** With Traced Disc on, the ring is the disc's later crossings, which `discRadii` already
  finds; the drawn ring's base light is then 0 and what remains of it (the captures' glow) is a look with
  `real: 'none'`. Its side follows the spin (`ringSpinFollow`, whose default waits for Q1) and its shift goes through F1.
- **Done when.** Traced Disc on and Ring off: a still shows a ring at the shadow's edge from the disc's
  light alone, brighter on the approaching side.

### F6. A gravitational wave moves the picture across its path

Sources: light 2.12 (the motion along the path is inferred: confirm first).

- **Now.** `docs/scene.md`: a wave "moves the picture across its path, never along it". The composite's
  block shifts the picture by `strength * across`, which the audit read as having a part along the path.
  Its near zone is `share * share`, a shape with no law. The ringing travels at the blast's light, the
  merger's wave at `LIGHT_SPEED`. The strain is 4.3 times the quadrupole's (`WAVE_SHARE` is right at 1),
  a lone hole's gain is 5.5, and the front layers are not moved (`threeDFrontWaves` 0).
- **Do.** Read the wave block of the composite and of `SHEET_GLSL` (they are one law written twice: G8)
  and settle whether the shift has a part along the path. One speed (`world.light`), the defaults (Q1). The near
  zone becomes a knob or the quadrupole's own near field.
- **Done when.** A mirror of `pnpm test`: at twenty pixels the shift's part along the line from the source
  is under 1e-4 of the shift; the composite's wave and the sheet's agree at those pixels.

### F7. A disc's heat is Novikov and Thorne's, with the spin's inner edge

Sources: light 2.7, 2.8; step 2.8.

- **Now.** `discHeat`: T goes as r^(-3/4) (1 - sqrt(r_in / r))^(1/4), Newton's thin disc, with r_in = 3
  r_s at any spin and the heat held at its most inside 49/36 of r_in, where a real disc goes dark. The
  traced disc follows Schwarzschild's ray (`discRadii`) even when the sky is traced through Kerr, shifts
  its light as a circular orbit's seen from far away, and keeps the orbit a circle inside the last
  stable one (`DISC_CLOSEST_ORBIT`).
- **Law.** Page and Thorne 1974: the flux of a thin disc round a Kerr hole in closed form, zero at the
  last stable orbit, at its most near 9.5 GM / c^2 for no spin (check the number in the paper). Inside
  that orbit the gas falls with the energy and angular momentum it had there.
- **Target.** `discHeat(r, a)` read from a row of numbers the main thread works out when the spin changes,
  as `updateShadowShape` does its outline; one GLSL text for both callers (B6). Inside the last orbit the
  plunge's velocity for the shift. The disc's crossings by the Kerr ray in the composite's `TRACED_DISC`
  program, its pass measured. Takes the spin's last orbit for the disc's tilt (`lastOrbit` in `kerr_orbit.ts`, `s_lastOrbit`).
- **Done when.** A law of A2: the table's flux is 0 at the last stable orbit and at its most where the
  paper has it, within 1%, at spins 0, 0.5 and 0.9; on a still at spin 0.9 the disc's inner edge is at
  1.16 r_s.

### F9. Light round a ringing horizon is bent at its own distance

Sources: Shadow ringing to first order round a hole without spin (arXiv 2509.24479); the ringing of
09.12.2026 (`ring_modes.ts`, the yes over the oval in `composite_shader.ts`).

- **Now.** A ringing horizon is drawn by measuring every distance of the composite in its oval
  (`u_holeOval`): the shadow, the photon ring and the lens are stretched by the oval's share at every
  distance from the hole. A simplification, taken on 09.12.2026 by the operator's standing word, its three
  facts over that code: at the Einstein ring, some 1.7 shadow radii out at the default lens, nature's wobble
  is several times smaller than the one drawn, some 5 px at the default Wobble Size on a 1080p frame and
  15 px at its top.
- **Law.** Light that passes a ringing hole is bent by the ringing's own field along its path, to first
  order in the squash: at the shadow's edge by the oval's share (arXiv 2509.24479), further out by the
  perturbed metric integrated along the ray, which falls as a quadrupole's field does. No paper gives it
  past the shadow's edge: it is solved here, from the modes' own radial functions.
- **Target.** For each of the five l = 2 modes and each spin, the first-order change of a ray's bend at
  each distance and angle round the hole, solved ahead of time into a table as the magnetar's field is
  (`magnetosphere_table.ts`), read by the composite a pixel while a hole rings in place of the uniform
  stretch; the shadow's edge keeps the oval's share.
- **Done when.** A law of A2: the table's change of the bend at the shadow's edge is the oval's share
  within 1% at spins 0 and 0.9, and at 3 and 10 shadow radii it is its law's within 1%; a still of a struck
  hole at Wobble Size 0.1 shows the Einstein ring wobbling by the table's share.

### F10. A particle's light falls as the inverse square of its distance

Sources: F2's finding of 09.12.2026 (`step_stroke.ts`, a stroke's width and light by depth, with no yes
over them); docs/scene.md, "A particle's light adds".

- **Now.** In 3D a particle's width and light fall with its share of the depth d as (1 − d)³, down to the
  floors Min Size and Min Opacity. Nature's flux falls as 1/z²: between 0.1 and 0.5 of the depth nature
  gives a factor of 25, the scene 5.8. Past 0.9 of the depth the width meets its floor, and past 0.98 the
  light meets its own.
- **Law.** A body's apparent size goes as 1/z from the camera. Light adds (F2), and a particle's light is
  its disc's area at a steady brightness, so its flux goes as 1/z². A body smaller than a pixel keeps its
  flux, spread over the least footprint the frame draws, and its brightness on the frame falls with it.
- **Target.** A stroke's width goes as 1/z from the camera, one division a particle in the step and no new
  pass. Below the least footprint, the stroke lays its flux over that footprint. What Size, Min Size, Depth
  Fade and Min Opacity mean under 1/z² is this package's to settle; none of them keeps the cubic fall.
- **Done when.** A law of A2 holds a particle's summed light on the frame: at 1, 2, 4 and 8 times a
  distance it falls as 1/z² within 1% while its footprint is above the floor, and below the floor its flux
  is kept. The step's time against master is in the commit.

### F11. A blast lights the dust when its light gets there, through the lens too

Sources: D1's finding of 09.12.2026 (`composite_show.ts`, the blast's light front and its echo on the dust,
with no yes over them); `.claude/skills/space-scene/references/knobs.md`, the blast's front under the lens.

- **Now.** The composite reads the blast's dust where the bent ray comes from on the lens's sky
  (`samplePx`, the stereographic picture of the directions seen from the hole, as every layer is read) and
  lights it by its distance from the blast there, seen the moment light reaches that place. The dust has no
  depth: it lies at infinity with the sky, and nothing counts the time its light takes to the camera. Near
  the hole the sky reads short of the screen, so the front at 10 radii round a hole of Size 3% shows some
  15% beyond the distance light has gone, and D1's film draws it with the lens off.
- **Why it waited for D2.** A depth along the ray needs the camera to stand where the frame's picture
  stands. Before D2 the lens's camera stood where Einstein Radius put it, 5.24 r_s from the hole at the
  default 1.7: a pixel 10 radii out looked 134° away from the hole there, and its ray never crossed the hole's
  plane. Since D2 it is the scene's camera, as far off as the frame draws the hole.
  A camera at the frame's own distance (77 r_s for a hole of 3% on a 1920 × 1080 frame) sees
  that pixel 19° off, and its ray crosses the hole's plane 9.93 radii out, where the sky reads 7.50.
- **Law.** Light leaves the blast in every direction and lights a grain of dust when it gets there; the
  camera sees that grain lit once the grain's own light has come to it along its bent path. The grains a
  camera sees lit at one moment lie on the surface |P − B| + T(P → C) = const round the blast B and the
  camera C, a paraboloid opening away from a far camera (the light echo), bent by the lens as the sky is.
- **Target.** On D2's camera, while a blast runs, the composite gives the dust under each pixel its depth
  along the bent ray and lights it by the time from the blast to that grain and from the grain to the camera.
  - The grain's leg to the camera is the bent ray's own time, dt/dφ = 1 / (b u² (1 − u)) in r_s, u = r_s / r,
    from the grain to the camera: past a straight line, light from the hole's plane comes 2.2 r_s late at 5
    radii and 1.5 r_s late at 10 (the 77 r_s camera above), a difference of 2.5% of 10 radii, over the bar.
  - The blast's leg runs straight out of the well from the hole the blast stands at, late by
    r_s ln((r − r_s) / (r₀ − r_s)) against flat c·t from where its light sets out, r₀, a delay that grows
    without bound as r₀ nears the horizon. The camera's clock counts from the flash as seen from r₀, so the
    front drawn is D1's flat c·t far out and slower near the hole, and never reaches the horizon. Where r₀
    stands (the progenitor's surface, the photon sphere) is a decision F11 brings.
  - That depth and those times for each pixel, gated on the Blast Clock as the blast is, are the cost,
    measured in the commit.
- **Done when.** A law holds the lit edge against the echo's closed form with the lens off, the dust at
  three depths, and with the lens on at 10 radii round a hole of Size 3%: the edge stands where light has
  gone, its delays to the camera included, within 2%. The composite's time while a blast runs and without
  one, against master, is in the commit.

### F12. The sheet round a spinning hole is Kerr's equator

Sources: F8's floor (10.12.2026); the sheet's Kerr matter (3e65d82, af4e4334).

- **Now.** The sheet's measure is Schwarzschild light's: what lies r from the hole stands where light whose
  nearest approach is r is seen, b = r / sqrt(1 - r_s / r) (`sheetSpot` in `step_sheet.ts`, `sheetRadius`
  and `mediumRadius` in `light_front.ts`, `MEASURE_GLSL`), least at the photon sphere, so the sheet has no
  place for anything nearer than 1.5 r_s. Its throat is that photon sphere at b = 2.598 r_s, its surfaces
  are Schwarzschild's (`sheetSlow`, `sheetSpace`), and its bottom takes matter there at any spin
  (`sheetWell`, its yes of 09.12.2026 kept on 10.12.2026): matter going round with the spin that Kerr keeps
  nearer, on bound orbits from a spin of 0.464 along the sheet's normal and on circles from 0.782, 3.0% of
  the field at Spin 0.9 and 7.7% at 0.998 over 13 s.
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
  surface of Kerr's equator under Well Shape, as `sheetSpace` is Flamm's at Well Shape 1, Well Width 1 and
  Well Depth 1; the step's bottom at the least of the measure taken, which lifts the floor; and all the light
  laid on the sheet with it (`sheetRadius`, `mediumRadius`, `MEASURE_GLSL`, the photons, Light Front, the
  path of light), which runs in Schwarzschild's medium, so it overlaps B4's one medium.
- **Done when.** Each choice above taken, with the operator's yes where it simplifies; a law of A2: the
  sheet at Well Shape 1, Well Width 1 and Well Depth 1 round a spin of 0.9 is Kerr's equator's surface
  within 1% at three radii; matter the step keeps on Kerr's circles at 0.998 is not taken by the bottom;
  light and matter as far from the hole stand at one place of the sheet, as `sheet_measure.mjs` holds today.
