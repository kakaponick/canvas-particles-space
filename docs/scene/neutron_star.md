# A neutron star in the hole's stead

A body with the hole's mass and a surface. With Neutron Star (`neutronStar`) above 0 the composite draws it at the hole where a planet is drawn (`neutronStar`, gated by `u_neutron_light`), and Star Surface (`neutronSurface`) is where its rim is seen, in shadow radii, with or without the ball. Its lens is its own: a ray past its rim bends as round a hole.

## Its surface lies inside the rim seen, and takes what reaches it

The rim is the ray grazing the surface, seen R / sqrt(1 - r_s / R) from the centre, so the surface lies nearer: `surfaceDepth` (`ray_image.ts`) gives r_s / R from the rim's place, the root of a cubic. Star Surface 1 puts the surface on the photon sphere, sqrt(2) at 3 r_s.

- `advance` takes the field and the orbiting stars at that radius (`starAt`), and the title's dust at the rim seen (`starSeen`, in `captureReach`). A surface counts from 1, the sheet's rule, and a drawn star is at least as wide as the shadow.

Changes with it:

- The cubic stands again in the sheet's well (`sheetSlow` in `space_grid.ts` and its GLSL), held by the mirror row `sheetSlow`.

## Its face is bent by its own gravity

A ray of impact parameter b shows the place psi where a point of a sphere of its radius is seen b from the centre, b(R, psi), by a far camera: Ray Image's law, read from its table (`neutronSeen` in `composite_bodies.ts`), so matter landing on the star is drawn on its surface. The scene's camera is no far one, and sees the ray's place nearer the middle (`neutronPlace`).

- b only grows from middle to rim, so psi is found by halving (`NEUTRON_HALVINGS` reads). The rim's ray leaves the surface `surfaceEdge` round (`u_neutronBend_edge`), past a flat ball's quarter turn.
- The camera stands where the lens's does (`cameraU`). A static camera D off sees the ray of impact parameter b at the angle whose sine is b sqrt(1 - r_s / D) / D, so the rim lies at tan of the rim's angle on the picture (`u_neutronCamera_rim`, the shadow's own law, a little more than Star Surface times the shadow up close), and a pixel's b over the rim's is its sine over the rim's. The ray still sweeps `cameraLeg` round the star past the camera before it leaves (the step's text, `CAMERA_LEG_GLSL` of `behind_glsl.ts`), so the place is the far camera's less that, and a nearer camera sees less of the star: at Star Surface 1.4, 74.8% from far off, 72% from 62 r_s, 69% from the default hole's 29, 66% from 19. A flat ball is seen the same way, asin(b / R) less asin(b / D).
- In a growing space the camera moves with the growth (`docs/scene/comoving_camera.md`): Star Surface is the rim in the lighter hole's shadow radii, a pixel's path is read back by the camera's g D / s (`u_neutronCamera_carry`, `u_neutronCamera_sine`), the surface's heat is seen by sqrt(`holeWell`) of its depth, and its light leaves at Kottler's angle (`u_neutronBend_growth`).
- Heat and light are read at psi. Light leaves at the angle whose sine is b / b_rim, whatever the light's bend; its way along the surface toward the camera is that sine over sin(psi) (`lean`), which the turn's shift reads.
- Surface Bend (`neutronBend`) is the share of the depth drawn (`composite.neutronDepth`), the climb's reddening with it; the rim stays at Star Surface, and 0 is the flat, unreddened ball.
- Nearer the photon sphere than 1.76 r_s rays wind round and show the star again: held at the table's half turn, the far point a ring at the rim.
- The star is seen along the line from the camera to it, so its axis and its magnetic pole are handed over in that line's frame (`holeFrame`, `seenAtHole` in `camera_pose.ts`): a star off the middle of the picture shows the side it turns to the camera there, and its caps stand under its loops.

Reads:

- Unit 20, Ray Image's table, sent the first time the step or the star needs it (`sendRayImage`).

Changes with it:

- `neutronSeen` is held by the mirror `neutronSeen` against `rayImpact` (`pnpm test`, `lab.mjs mirrors` on the card), reading the table in 32-bit floats as the renderer sends it: half floats go wrong near the rim. `rayImpact` is held against the ray followed directly in `scripts/laws/rays.mjs`.

Checked:

- `pnpm test`: `scripts/laws/rays.mjs` (how much of the star is seen, its poles inside the picture; and from a camera near it, `neutronPlace` on the card against the ray followed directly from 12, 33 and 100 r_s, within 0.004 radians, the rim within 0.01 as the far camera's halving finds it, and a flat ball against the straight line) and `scripts/laws/bodies.mjs` (the capture sphere, depth, edge and camera `advance` hands). Seen straight on at Surface Bend 1, the inner face is the flat ball's shrunk by sqrt(1 - r_s / R).
- `scripts/laws/bodies.mjs` (a star off the picture's middle: its pole where a perspective camera draws it).

Gated:

- With no star nothing of it runs. At Surface Bend 0 a pixel of the face takes the flat ball's place, two arcsines.

## Its surface is as hot as its field lets heat out

Heat crosses the crust along the field far more easily than across it, so a place is as hot as the field stands upright there (Greenstein and Hartke): T^4 = T_pole^4 (cos^2 Theta + chi sin^2 Theta), Theta the field's angle to the normal, chi = Cap Contrast^-4 (`neutronHeat` in `composite_bodies.ts`, `surfaceHeat` in `star_surface.ts`).

- The dipole stands Magnetic Tilt from the spin's axis, its north pole `u_neutronMagnet`. In flat space it leans from the normal by tan Theta = tan theta / 2 (theta the magnetic colatitude); the star's gravity leans it G / F times that (Wasserman and Shapiro, `dipoleLean`), at the surface's true depth whatever Surface Bend draws.
- Field Twist takes the twisted magnetosphere's field at the surface ("Its dipole's loops"), B_φ included: its currents swell the field, so it leaves nearer upright and the caps widen.
- The pass reads Theta as the lean L = (tan Theta / (tan theta / 2))^2 from a table of 128 cells of |cos theta| (the last row of the merger's texture, `u_mergerTable`, one unfiltered read a pixel). `updateStarLean` / `fillSurfaceLean` (`magnetosphere.ts`) fill it when depth or twist moves: (G / F)^2, the closed form, untwisted or while the magnetosphere's table is on its way; twisted, from that table, the surface slope in u by Lagrange through its last five nodes of w (its own cubic in w reads it some 0.6% off).
- So the magnetic poles are Pole Heat and the magnetic equator Cap Contrast times cooler. Hot Spot heats the north cap, whole to half of Spot Size and gone at it: where a magnetar's twisted currents return into the crust.

Reads:

- Unit 24, the lean table (`neutronLean`), 128 × 1 texels of two 32-bit floats, sent when its version moves and after a seek (`sendNeutronLean`).

Changes with it:

- The dipole's loops stand on these caps: one axis, `starFrame` (`star_surface.ts`), and one field, so a loop leaves the surface at the angle the heat is read by.
- `neutronHeat` and `surfaceHeat` are held by the mirrors `neutronHeat` and `neutronLight`, each reading the table as the renderer sends it.

Checked:

- `pnpm test`: `scripts/laws/bodies.mjs` (the caps' contrast, Wasserman and Shapiro's field, the spot) and `scripts/laws/field.mjs` (untwisted, the table is the closed form; twisted, the angle and heat between the magnetosphere's nodes against its solver, and the table's change on arrival and after a seek).

## Its light is a black body's, reddened by the climb and shifted by its turn

Each place sends a black body's light at its heat (`blackBodyLight`, `black_body.ts`), seen from afar sqrt(1 - r_s / R) as hot by Surface Bend's share of the depth, and shifted by its turn's Doppler factor (`shiftedHeat`, docs/scene/light.md, "One shift of light"); its limb darkens as an atmosphere's, I(mu) = I(1) (1 - u (1 - mu)), Limb Darkening u (`neutronLight`, `surfaceLight`).

- The black body is Planck's law at one wavelength for each screen primary (638.8, 547.5, 437.2 nm), close to Planck's spectrum through the CIE 1931 observer from 3000 K up; above some 100 000 K all visible light is Rayleigh–Jeans: one blue white, as bright as the heat.
- Neutron Star is the pole's black body at the face's middle (`u_neutronHeat_scale`, 1 / its luminance), made screen numbers after the light is summed, as the planet's is.
- The turn is Black Hole Spin's: the equator moves at (a/M) (GM / R c^2) / k over sqrt(1 - r_s / R), k the moment of inertia nuclear matter gives (Lattimer and Schutz), so Star Turn, the turn shown, does not set it. A place at beta, its light leaving at xi from its motion, is seen delta = sqrt(1 - beta^2) / (1 - beta cos xi) as hot (Turn Doppler of that), its limb darkened by cos = delta mu in its own frame. The drag of space round the star is left out.
- This is the law for what has a heat: a black body at T is seen as one at g T, in place of a power of g, which a hot surface's light in a camera's band does not follow.

Changes with it:

- `blackBodyLight` is held between GLSL and TypeScript by the mirror `blackBodyLight`, the star's arithmetic by `neutronLight` against `surfaceLight`. The grade's white (`grade.ts`) is Kim's fit of a black body, a second text, still to fold in.

Checked:

- `pnpm test`: `scripts/laws/heat.mjs` (colour and luminance against Planck's through the observer from 3000 K to 10^7 K) and `scripts/laws/bodies.mjs` (the climb, Eddington's grey limb, the limbs' Doppler at spin 0.5).

## It turns about its spin's axis

The ball turns about the spin's axis, the one the Horizon Grid and Sheet Marks stand about (Spin Tilt and Spin Axis, or the spin's vector), at Star Turn turns a second, the spin's way, from where Star Phase stands it; a meridian that stood toward the scene's right turns with it, and the magnetic pole stands Magnetic Tilt from the axis toward it (`starFrame`). So the caps sweep round and a camera sees the star pulse, and the loops turn with it.

Checked:

- `scripts/laws/bodies.mjs`: the axis, the pole Magnetic Tilt from it, and a right-handed turn.

## Its dipole's loops

Field Lines draws the star's own field, needing no gas. The loops close cap to cap about the magnetic axis the face's caps stand on: Sheet Marks is handed the pole and turned meridian `starFrame` gives the face, so a loop leaves the ball where its cap is drawn and turns with it, and no row is laid again as it turns (`frame` of a draw, `u_lineX`..`u_lineZ`).

- A loop is a line of the star's field (`magnetosphere.ts`): force-free and axisymmetric about the magnetic axis in the star's curved space, the Grad–Shafranov equation in Schwarzschild's metric (Kojima 2017, eq. 9), with the surface flux and currents of Thompson, Lyutikov and Kulkarni's self-similar twisted dipole (2002, TLK), its limit as r_s / R goes to 0. The static observer's field and a line's turn dφ / dθ are Kojima's (eqs. 6, 13), written over `magnetosphere.ts`.
- Untwisted it is the dipole in the star's gravity (Wasserman and Shapiro 1983; Rezzolla, Ahmedov and Miller 2001), from its closed form (`fillDipole`; `dipoleLoop`, `dipoleFoot`, `dipoleLean` in `star_surface.ts`): it stands nearer the star than flat space's r = L sin² θ and leaves the surface at the cap heat's lean. It is laid on the star as seen, its rim the surface, its shape at the true depth.
- As many shells as Line Shells says, of Line Count loops each, the outermost crossing the magnetic equator Line Length out, the rest inside at even steps of log reach.
- Field Twist is the most twisted loop's twist, foot to foot (Kojima's measure, twice his pole-to-equator). Along TLK's family the twist rises to a largest and falls; past a star's largest no static field exists (Kojima), so a twist past it is drawn at that largest. Field Twist's top, 1.13, is the largest any Star Surface makes.
- The field is solved ahead of time (`scripts/magnetosphere/build.mjs`, Newton's method in `solve.mjs`) over a grid of depths and twists (`MAGNETO_MODES`, `MAGNETO_CELLS`), read between nodes by Catmull-Rom; `build.mjs`'s header gives the grid.
- The table (`magnetosphere_table.ts`) is a chunk of its own, fetched the first time a twisted star is shown, by a film's render before the first frame of a film whose star is ever twisted, and handed over (`setMagnetosphere`, `magnetosphere_load.ts`): the scene reads no network and its first script carries none. A twisted star's loops wait for it; the scene keeps it outside the copy a film seeks to, so a seek back still draws them.
- A frame that moves the twist, the star's depth, a shell's reach or the star's size fills the field from 4 × 4 nodes and traces each shell's loop (`traceLoop`), allocating nothing.
- Loop Light, with a twist, draws each shell again wide and soft, in the pole's black body's colour, as bright as the twist, where electrons' cyclotron energy meets the surface light's (2.82 kT, redshifted as it climbs: resonant cyclotron scattering). The field over the pole's, times the climb, rides in its own row (`MARK_ROW_FIELD_LIGHT`), and the light is a bell in its logarithm about `resonantField` (`loopLight` in `magnetosphere.ts` and `marks_program.ts`). Dipole Field sets where that is.

Changes with it:

- A change to the law, to `solve.mjs` or to the table's shape rebuilds the table: `node scripts/magnetosphere/build.mjs` (some 2.5 minutes); `MAGNETO_MODES` and `MAGNETO_CELLS` are the shape its `TABLE` writes.
- The caps' heat reads the same field at the surface: a change to the table or to how a field is filled moves both, and a table of another shape is checked at its last five nodes of w too (`scripts/laws/field.mjs`).
- A frame's cost to lay the loops and refill the caps while the twist moves: `node scripts/magnetosphere/lay_bench.mjs [<checkout>]`.

Checked:

- `pnpm test`: `scripts/laws/field.mjs` holds the static dipole, TLK's eigenvalues (Pavan et al.'s table 1), the table against its solver, the largest twist, and a laid loop against the field line followed directly through the solved field; the mirror `loopLight` holds the line program to `magnetosphere.ts`.

Gated:

- Nothing is laid or drawn while Field Lines is 0 and Loop Light or Field Twist is; the loops' light is read per vertex only in the draw that carries it.

## Its two radio beams

Radio Beams draws a pulsar's radio light on its magnetic poles: the bundle of the dipole's lines that reach the light cylinder, up to the height the radio leaves at, then the cone those lines head out in (`pulsar_beam.ts`, whose header gives the laws, their papers and the three simplifications with their yes).

- The composite follows each pixel's null geodesic past the star (`beamLight`) and sums the light on it, which thins as the beam's area; the star's surface ends the ray, so the star hides a beam behind it and its gravity shows the far beam bent round the rim. A camera inside a beam sees it as from anywhere else.
- The shape goes by Pulsar Period and Dipole Field (`layBeamShape`), the star's size in km from a pulsar's 1.4 suns (`PULSAR_RS_KM`).
- A beam trails and leads by light's time over the light cylinder's radius (`beamTurn`), counted from the surface under it, as the face is drawn with no delay of its own: the beam leaves the cap it stands on.
- The steps are a third of the beam's edge inside one and jump to it outside: 20 a pixel at a second's period, all 64 under 5 ms, where the sum stays 2% off. A beam thinner than a pixel is drawn a pixel wide with its light spread over it.
- Radio Beams 1 is Beam Color along the middle ten star radii out, seen from the side, at every width; the light is added before the knee and the bloom.

Reads:

- The star's axis and pole as the face's (`u_neutronSpin`, `u_neutronMagnet`), its drawn depth, and the camera's distance in its radii (`beamCamera`).

Changes with it:

- `beamWidth`, `beamTurn` and `beamLight` are each written twice, held by the mirror rows of their names.
- A film's script reads the same law at plan time (`film_pulsar.ts`, the word `pulsar`), adding the turn up over the film's frames as its player steps them: a change to how a frame steps the scene's clock, to `layNeutronFace` or to the camera's pose goes there. `measure().pulsar` gives the scene's own number.

Checked:

- `pnpm test`: `scripts/laws/bodies.mjs` (the height and the cone against Kijak and Gil, the edge and the summed light against the geodesic followed directly, the lead of 2 r / R_LC a far observer sees, the brightness, `pulsar()` against the scene stepped as far).

Gated:

- In the composite's variants with `NEUTRON_STAR` alone, behind `u_beam_light`. Costs: `docs/composite_cost.md`.

## Its face is all of it that is drawn

A neutron star's crust lies under an atmosphere centimetres deep, smooth, lighting nothing round it: the face above is all the composite draws of it, with no veins, lit rim or glow; Radio Beams are light far off it. A halo round it is the camera's Bloom, as round anything bright.

Gated:

- Its code stands only in the composite's variants with `NEUTRON_STAR`. A star runs heat, light and limb per pixel of its face; a pixel past its rim tests its distance alone. Costs: `docs/frame_cost.md`, "A neutron star's surface as physics gives it".
