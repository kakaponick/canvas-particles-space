# A neutron star

A body of the list with the face `neutron` (`starSystem`: [star_system.md](star_system.md), "A body stands on its orbit or in a hole's stead, and wears a face"): on an orbit of its own, or in the main or the second hole's place with that hole's mass, spin and lens. Any number of them stand in one frame, one look for all: heat, field and beams are settings of the scene.

The star system's pass draws the face and the beams (`system_pass.ts`, [system_light.md](system_light.md)) by the shaders of `neutron_shaders.ts`; `layNeutronFace` (`star_surface.ts`) and `layPulsarBeams` (`pulsar_beam.ts`) lay their numbers, an image and a body at a time (`layStarSystem`).

## Its surface lies inside the rim seen, and takes what reaches it

A row's Radius is the surface, R. The rim is the ray grazing it, seen R / sqrt(1 - r_s / R) from the centre: 1.4 shadow radii at Radius 1.14, 3 r_s.

- In a hole's stead `layStead` (`hole_stead.ts`) hands both on: the field, the orbiting stars and the flows are taken at the surface (`starAt`, `secondAt`, `companionCapture`), and the title's dust, the sheet's light and the lines stop at the rim (`starSeen`). `steadDepth` holds the surface at the photon sphere or outside, with its three facts there.
- On an orbit it takes matter as every body of the list does ("The step counts matter beside the holes' centre").

Changes with it:

- The sheet's well finds the surface from the rim by a cubic (`sheetSlow` in `space_grid.ts` and its GLSL), held by the mirror row `sheetSlow`.

Checked:

- `node scripts/lab.mjs system`, on the card: beside a hole, and for two stars in a pair's steads, no matter stands inside a surface and the nearest lies at it.

## Its face is bent by its own gravity

A ray of impact parameter b shows the place psi where a point of a sphere of its radius is seen b from the centre by a far camera (`faceTurn`, the list's own law of a body's face). The scene's camera is no far one, and sees the ray's place nearer the middle (`neutronPlace`).

- The camera stands where the body's pose has it, in a stead where the hole's lens does. A static camera D off sees the ray of impact parameter b at the angle whose sine is b sqrt(1 - r_s / D) / D, so the rim lies at tan of the rim's angle on the picture (`u_neutronCamera_rim`, the shadow's own law, a little more than the rim's radius times the shadow up close), and a pixel's b over the rim's is its sine over the rim's.
- **A nearer camera sees less of the star**: the ray still sweeps `cameraLeg` round the star past the camera before it leaves (`CAMERA_LEG_GLSL` of `behind_glsl.ts`), so the place is the far camera's less that: at Radius 1.14, 74.8% from far off, 72% from 62 r_s, 69% from the default hole's 29, 66% from 19. A flat ball is seen the same way, asin(b / R) less asin(b / D).
- In a growing space the camera beside a star in the main stead moves with the growth (`docs/scene/comoving_camera.md`): a pixel's path is read back by the camera's g D / s (`u_neutronCamera_carry`, `u_neutronCamera_sine`), the surface's heat is seen by sqrt(`holeWell`) of its depth, and its light leaves at Kottler's angle (`u_neutronBend_growth`).
- Heat and light are read at psi. Light leaves at the angle whose sine is b / b_rim, whatever the light's bend; its way along the surface toward the camera is that sine over sin(psi) (`lean`), which the turn's shift reads.
- Surface Bend (`neutronBend`) is the share of the depth drawn (`neutronDepth`), the climb's reddening with it; the rim stays, and 0 is the flat, unreddened ball.
- Nearer the photon sphere than 1.76 r_s rays wind round and show the star again: held at half a turn, the far point a ring at the rim.
- The star is seen along the line from the camera to it: its axis and magnetic pole lie along the camera's own directions, and each pixel reads its place in the frame of that line. So a star off the middle of the picture shows the side it turns to the camera there, and its caps stand under its loops.
- **Behind a hole the list's lattice draws it out** as it does any body, both images, each with the pixel's own way to the camera (`way`), so a pole behind the hole is seen where its light passed.
- **A star that moves is seen as its own clock has it**: the place is turned by the aberration of its speed (`carriedWay`), its heat shifted by its motion.

Changes with it:

- `neutronPlace` holds the closed form `faceTurn` of `system_shaders.ts`; a change there moves every body's face.

Checked:

- `pnpm test`: `scripts/laws/rays.mjs` (how much of the star is seen, its poles inside the picture; and from a camera near it, `neutronPlace` on the card against the ray followed directly from 12, 33 and 100 r_s, within 0.004 radians, the rim within 0.01, and a flat ball against the straight line) and `scripts/laws/bodies.mjs` (the capture sphere, depth and camera `advance` hands; a star off the picture's middle, its pole where a perspective camera draws it). Seen straight on at Surface Bend 1, the inner face is the flat ball's shrunk by sqrt(1 - r_s / R).

Gated:

- Its program is started by the first frame that shows a neutron star (`PROGRAM_PARTS.neutron`), and until the driver has it the star is left out. At Surface Bend 0 a pixel of the face takes the flat ball's place, two arcsines.

## Its surface is as hot as its field lets heat out

Heat crosses the crust along the field far more easily than across it, so a place is as hot as the field stands upright there (Greenstein and Hartke): T^4 = T_pole^4 (cos^2 Theta + chi sin^2 Theta), Theta the field's angle to the normal, chi = Cap Contrast^-4 (`neutronHeat` in `neutron_shaders.ts`, `surfaceHeat` in `star_surface.ts`).

- The dipole stands Magnetic Tilt from the spin's axis, its north pole `u_neutronMagnet`. In flat space it leans from the normal by tan Theta = tan theta / 2 (theta the magnetic colatitude); the star's gravity leans it G / F times that (Wasserman and Shapiro, `dipoleLean`), at the surface's true depth whatever Surface Bend draws.
- Field Twist takes the twisted magnetosphere's field at the surface ("Its dipole's loops"), B_φ included: its currents swell the field, so it leaves nearer upright and the caps widen.
- The pass reads Theta as the lean L = (tan Theta / (tan theta / 2))^2 from a table of 128 cells of |cos theta|, 64 vectors of uniforms (`u_neutronLean`), each star its own by its depth (`StarLean`), sent when the depth or the twist it was filled for differs from the last star's. `updateStarLean` / `fillSurfaceLean` (`magnetosphere.ts`) fill it when depth or twist moves: (G / F)^2, the closed form, untwisted or while the magnetosphere's table is on its way; twisted, from that table, the surface slope in u by Lagrange through its last five nodes of w (its own cubic in w reads it some 0.6% off).
- So the magnetic poles are Pole Heat and the magnetic equator Cap Contrast times cooler. Hot Spot heats the north cap, whole to half of Spot Size and gone at it: where a magnetar's twisted currents return into the crust.

Changes with it:

- The dipole's loops stand on these caps: one axis, `starFrame` (`star_surface.ts`), and one field, so a loop leaves the surface at the angle the heat is read by.
- `neutronHeat` and `surfaceHeat` are held by the mirrors `neutronHeat` and `neutronLight`, each reading the table as the pass sends it.

Checked:

- `pnpm test`: `scripts/laws/bodies.mjs` (the caps' contrast, Wasserman and Shapiro's field, the spot) and `scripts/laws/field.mjs` (untwisted, the table is the closed form; twisted, the angle and heat between the magnetosphere's nodes against its solver, and the table's change on arrival and after a seek).

## Its light is a black body's, reddened by the climb and shifted by its turn

Each place sends a black body's light at its heat (`blackBodyLight`, `black_body.ts`), seen from afar sqrt(1 - r_s / R) as hot by Surface Bend's share of the depth, and shifted by its turn's Doppler factor (`shiftedHeat`, docs/scene/light.md, "One shift of light"); its limb darkens as an atmosphere's, I(mu) = I(1) (1 - u (1 - mu)), Limb Darkening u (`neutronLight`, `surfaceLight`).

- The black body is Planck's law at one wavelength for each screen primary (638.8, 547.5, 437.2 nm), close to Planck's spectrum through the CIE 1931 observer from 3000 K up; above some 100 000 K all visible light is Rayleigh–Jeans: one blue white, as bright as the heat.
- A row's Light is the pole's black body at the face's middle, 1 the screen's white (`u_neutronHeat_scale`, 1 / its luminance).
- **What it throws on the list's worlds** goes by its surface's mean heat (`meanHeat`), its Radius and its Light, as a star's does ([system_light.md](system_light.md), "A world shows the light of the system's stars alone").
- In a stead the turn is that hole's Spin's: the equator moves at (a/M) (GM / R c^2) / k over sqrt(1 - r_s / R), k the moment of inertia nuclear matter gives (Lattimer and Schutz), so Star Turn, the turn shown, does not set it; a star on an orbit has no such spin and takes it by Pulsar Period (`periodSpeed`). A place at beta, its light leaving at xi from its motion, is seen delta = sqrt(1 - beta^2) / (1 - beta cos xi) as hot (Turn Doppler of that), its limb darkened by cos = delta mu in its own frame. The drag of space round the star is left out.
- This is the law for what has a heat: a black body at T is seen as one at g T, in place of a power of g, which a hot surface's light in a camera's band does not follow.

Changes with it:

- `blackBodyLight` is held between GLSL and TypeScript by the mirror `blackBodyLight`, the star's arithmetic by `neutronLight` against `surfaceLight`. The grade's white (`grade.ts`) is Kim's fit of a black body, a second text, still to fold in.

Checked:

- `pnpm test`: `scripts/laws/heat.mjs` (colour and luminance against Planck's through the observer from 3000 K to 10^7 K) and `scripts/laws/bodies.mjs` (the climb, Eddington's grey limb, the limbs' Doppler at spin 0.5).

## It turns about its spin's axis

The ball turns about the spin's axis, the one the Horizon Grid and Sheet Marks stand about (Spin Tilt and Spin Axis, or the spin's vector), at Star Turn turns a second, the spin's way, from where Star Phase stands it; a meridian that stood toward the scene's right turns with it, and the magnetic pole stands Magnetic Tilt from the axis toward it (`starFrame`). So the caps sweep round and a camera sees the star pulse, and the loops turn with it.

In the second stead the axis is the second hole's (the main one's while that hole does not spin); on an orbit it is the body's own (`pose`), and each star but the main stead's stands at a phase of its own beside Star Phase, by its place in the list, so two do not pulse as one.

Checked:

- `scripts/laws/bodies.mjs`: the axis, the pole Magnetic Tilt from it, and a right-handed turn.

## Its dipole's loops

Field Lines draws the field of the neutron star **in the main stead**, needing no gas (`marksFieldShown`); one elsewhere has its caps and its beams and no loops, since Sheet Marks lays its rows about one hole. The loops close cap to cap about the magnetic axis the face's caps stand on: Sheet Marks is handed the pole and turned meridian `starFrame` gives the face, so a loop leaves the ball where its cap is drawn and turns with it, and no row is laid again as it turns (`frame` of a draw, `u_lineX`..`u_lineZ`).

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

Radio Beams draws a pulsar's radio light on the magnetic poles of every neutron star of the list: the bundle of the dipole's lines that reach the light cylinder, up to the height the radio leaves at, then the cone those lines head out in (`pulsar_beam.ts`, whose header gives the laws, their papers and the three simplifications with their yes).

- **A draw a star over the whole picture**, once every body is drawn (`drawBeams`), follows each pixel's null geodesic past the star (`beamLight`) and sums the light on it, which thins as the beam's area; the star's gravity shows the far beam bent round the rim. A camera inside a beam sees it as from anywhere else.
- **The nearest body or shadow in the ray's way ends it**: the star's own surface, any body by the bodies' depth (`beamEnds`), each hole by its shadow's edge (`beamHoles`, `beamShades`), so a beam runs before a hole and behind it at once.
- **It lies in the star system's layer, not in the shared ones** ([bodies.md](bodies.md)): a star on an orbit stands now before the centre and now behind it, and two layers over and under the centre cannot part one beam at the star.
- **Which side of the centre it joins** goes by the sign of the layer: that of the body in its pixel, kept beside the light in the texture `side`; where there is none, the side most of the pixel's light comes from. Several stars' beams all join the near side there, since light of both signs would cancel.
- The shape goes by Pulsar Period and Dipole Field (`layBeamShape`), the star's size in km from a pulsar's 1.4 suns (`PULSAR_RS_KM`), whatever Black Hole Mass says ([life_size.md](life_size.md)).
- A beam trails and leads by light's time over the light cylinder's radius (`beamTurn`), counted from the surface under it, as the face is drawn with no delay of its own: the beam leaves the cap it stands on.
- The steps are a third of the beam's edge inside one and jump to it outside: 20 a pixel at a second's period, all 64 under 5 ms, where the sum stays 2% off. A beam thinner than a pixel is drawn a pixel wide with its light spread over it.
- Radio Beams 1 is Beam Color along the middle ten star radii out, seen from the side, at every width; the light is added before the knee and the bloom.

Reads:

- The star's axis and pole as the face's (`u_neutronSpin`, `u_neutronMagnet`), its drawn depth, the camera's distance in its radii (`beamCamera`), and the bodies' depth, an array of one layer so that it shares its unit (`ARRAY_UNITS`).

Changes with it:

- `beamWidth`, `beamTurn` and `beamLight` are each written twice, held by the mirror rows of their names.
- A film's script reads the same law at plan time (`film_pulsar.ts`, the word `pulsar`) for the star in the main stead, adding the turn up over the film's frames as its player steps them: a change to how a frame steps the scene's clock, to `layNeutronFace` or to the camera's pose goes there. `measure().pulsar` gives the scene's own number, of that star or else of the nearest with a beam.

Checked:

- `pnpm test`: `scripts/laws/bodies.mjs` (the height and the cone against Kijak and Gil, the edge and the summed light against the geodesic followed directly, a beam up to a body and beside a shadow, the lead of 2 r / R_LC a far observer sees, the brightness, `pulsar()` against the scene stepped as far).

Gated:

- With Radio Beams 0 no program is started (`PROGRAM_PARTS.pulsar`), no `side` made and none drawn. Costs: `docs/frame_cost.md`, "A star system's bodies".

## Its face is all of it that is drawn

A neutron star's crust lies under an atmosphere centimetres deep, smooth, lighting nothing round it: the face above is all that is drawn of it, with no veins, lit rim or glow; Radio Beams are light far off it. A halo round it is the camera's Bloom, as round anything bright.
