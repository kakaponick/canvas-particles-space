# A neutron star in the hole's stead

A body with the hole's mass and a surface. With Neutron Star (`neutronStar`) above 0 the composite pass draws it at the hole where a planet is drawn (`neutronStar`, gated by `u_neutron_light`), and Star Surface (`neutronSurface`) is where its rim is seen, in shadow radii, with or without the ball. The lens round it is its own: a ray that passes its rim is bent as round a hole.

## Its surface lies inside the rim seen, and takes what reaches it

The rim is the ray that grazes the surface, seen R / sqrt(1 - r_s / R) from the centre, so the surface lies nearer: `surfaceDepth` (`ray_image.ts`) gives r_s / R from the rim's place, the root of a cubic. Star Surface 1 is a surface on the photon sphere, sqrt(2) one 3 Schwarzschild radii out.

- `advance` takes the field and the orbiting stars at the sphere of that radius (`starAt`), and the title's dust at the circle the rim is seen at (`starSeen`, in `captureReach`). A surface counts from 1, the sheet's rule, and a star that is drawn is as wide as the shadow at least.

Changes with it:

- The cubic stands a second time in the sheet's well (`sheetSlow` in `space_grid.ts` and its GLSL); the mirror row `sheetSlow` of `scripts/mirrors/rows.mjs` holds the two together (stars of 0, 1.5 and 4 shadow radii, within 0.00002 of the well's depth).

## Its face is bent by its own gravity

A pixel b from the star's middle shows the place psi round the star where a point of a sphere of its radius is seen b from the centre, b(R, psi): the law Ray Image draws matter by, read from its table (`neutronSeen` in `composite_bodies.ts`), so matter that lands on the star is drawn on its surface.

- From the middle to the rim b only grows, so the place is found by halving: `NEUTRON_HALVINGS` reads of the table for a pixel of the star. The rim's ray leaves the surface `surfaceEdge` round the star (`u_neutronBend_edge`), past the quarter turn a flat ball ends at.
- The surface's heat and light are read at that place. The light leaves the surface at the angle whose sine is b / b_rim exactly, so its cosine is the flat ball's own `n.z`; its way along the surface toward the camera is that sine over sin(psi) (`lean`), which the turn's shift reads.
- Surface Bend (`neutronBend`) is the share of the depth drawn (`composite.neutronDepth`), which the climb's reddening goes by too; the rim stays where Star Surface puts it, and 0 is the flat ball, unreddened.
- Nearer the photon sphere than 1.76 Schwarzschild radii the rays wind round the star and show it again: that is held at the half turn the table ends at, the far point seen as a ring at the rim.

Reads:

- Unit 20, Ray Image's table, sent the first time the step or the star needs it (`sendRayImage`).

Changes with it:

- A change to `neutronSeen` meets the mirror `neutronSeen`: the pass's function read with the table as the renderer sends it, in 32-bit floats, against `rayImpact` (`pnpm test`, and `lab.mjs mirrors` on the card).

Checked:

- `pnpm test` (`scripts/laws/rays.mjs`): at Star Surface sqrt(2) the surface is 3 r_s out and is seen 119.07 degrees round (the grazing ray followed directly: 119.06), 74.3% of it, its poles at 0.9433 of the rim, both inside the picture.
- The mirror `neutronSeen` (`scripts/mirrors/rows.mjs`): the pass's own function, reading the table, finds the place `rayImpact` shows at each of 117 places of three surfaces to 0.0013 in doubles (0.07 degrees), and as a card rounds: the model of `pnpm test` and the RTX 3070 itself (`lab.mjs mirrors`) give that same number. The table is 32-bit floats: in half floats the place near the rim, where the image barely moves as the place goes round, was 0.0129 off on the card at 0.9997 of the rim, where the model gave 0.0054. `rayImpact` is held against the ray followed directly in `rays.mjs`.
- `scripts/laws/bodies.mjs`: at Star Surface 1.4 `advance` hands the step a sphere 1.1392 shadow radii out to take matter at (2.96 r_s, against the horizon's 1.05 before), with 3D on and off, with or without the ball, and the composite the depth 0.3379 and an edge 119.7 degrees round.
- Seen, the 3D camera straight on: at Surface Bend 1 the face within a fifth of the rim is the flat ball's shrunk 0.815 times (the law: sqrt(1 - r_s / R), 0.8137 at Star Surface 1.4; the two pictures correlate 0.978 there), and its far side shows at the rim. Matter born in orbit, with no ball and no lens, ends 1.772 radii from the middle, the surface's 1.77: where the ring's light is half its own, the mean of 36 sectors.
- A frame's cost: the bent face adds 11 to 35 microseconds to the composite at 1920×1080 (`docs/frame_cost.md`, "A planet's and a neutron star's mass").

Gated:

- With no star, or at Surface Bend 0, nothing of it runs: one comparison in the star's own branch.

## Its surface is as hot as its field lets heat out

Heat leaves the core through the crust along the magnetic field far more easily than across it, so a place is as hot as the field stands upright there (Greenstein and Hartke): T^4 = T_pole^4 (cos^2 Theta + chi sin^2 Theta), Theta the field's angle to the normal and chi = Cap Contrast^-4 (`neutronHeat` in `composite_bodies.ts`, `surfaceHeat` in `star_surface.ts`).

- The dipole stands Magnetic Tilt from the spin's axis, its north pole `u_neutronMagnet`. In flat space its field leans from the normal by tan Theta = tan theta / 2, theta the magnetic colatitude; the star's own gravity leans it G / F times that (Wasserman and Shapiro: `dipoleLean`, 1.10 at 3 r_s), at the surface's true depth whatever Surface Bend draws.
- Field Twist twists it as the star's magnetosphere holds it ("Its dipole's loops", below): the field at the surface is that solution's, B_r = −∂_μΨ, B_θ = α ∂_uΨ / sin θ, B_φ = I(Ψ) / (α sin θ) at u = 1, and Theta is its angle to the normal, B_φ included. The currents swell the field, so it leaves the surface nearer upright than the dipole's and the caps widen: round Star Surface 1.6's star at its largest twist, 0.96 rad, the heat is halfway (in T^4) between the pole's and the equator's 67.2 degrees from the pole instead of 61.5, and 60 degrees out it is 6% hotter.
- The pass reads Theta as the field's lean, L = (tan Theta / (tan theta / 2))^2, from a table of 128 cells of |cos theta| (`u_neutronLean`, a texel a cell: the lean at its start and the step to its end, read at the texel's middle with no filtering), one read a pixel of the star. The scene fills it when the star's depth or twist moves (`updateStarLean`, `fillSurfaceLean` in `magnetosphere.ts`): untwisted, and while a twisted star waits for its magnetosphere's table, it is (G / F)^2 everywhere, the dipole's closed form; twisted, the field filled from the table, its slope in u at the surface read through the table's last five nodes of w by Lagrange's polynomial in u (the table's own cubic in w, which bends with u(w), reads it some 0.6% off there).
- So the magnetic poles are Pole Heat and the magnetic equator Cap Contrast times cooler, the heat falling mostly within some 30 degrees of the equator.
- Hot Spot sets the heat round the magnetic north pole, whole to half of Spot Size and gone at it: where a magnetar's twisted currents come back down into the crust.

Reads:

- Unit 24, the table of the field's lean (`neutronLean` in `texture_units.ts`), 128 × 1 texels of two 32-bit floats, sent when its version moves and again after a seek (`sendNeutronLean`).

Changes with it:

- The dipole's field lines (Sheet Marks) are to stand on these caps: one axis, `starFrame` (`star_surface.ts`), for both, and one field: the loops leave the surface at the angle the heat is read by.
- `neutronHeat` and `surfaceHeat` are held together by the mirrors `neutronHeat` and `neutronLight`, each reading the star's table as the renderer sends it.

Checked:

- `pnpm test` (`scripts/laws/bodies.mjs`): the pole is Cap Contrast times the equator's heat at 2 and 3.5; at 20, 45 and 70 degrees from the pole the heat is the law's for the field Wasserman and Shapiro's two parts give at R = 3 r_s, to 1e-13; those parts are flat space's 1000 r_s out to 0.1%; a spot five times the pole's is five times at its middle and the cap's past its edge.
- `scripts/laws/field.mjs`: at Field Twist 0 the table handed is (G / F)^2 at every point with no step, and the heat is the closed form's to the last bit at nine places; between the magnetosphere's nodes (r_s / R 0.3415, twists 0.3, 0.6, 0.85 and its largest, 0.9475) the angle the heat reads, at 43 cosines between the table's points each, is the solver's within 1.4e-5 rad (the law: 1e-4), the heat within 5.0e-5 of the solved field's, where the twist moves the angle by up to 0.15 rad; a twisted star's table is the dipole's till the magnetosphere's comes, then the twisted field's, and a seek back to a copy from before it came takes the twisted field again. Over every depth of the table and between them, at half, nine tenths and all of the largest twist, the table holds the lean between its points within 5.3e-5 of itself and the heat within 2.1e-5.
- The mirrors in doubles to 8.3e-9 (`neutronHeat`, 396 places) and 3.3e-8 (`neutronLight`, 486), as `pnpm test`'s model of a card rounds to 6.4e-8 and 5.4e-6, and on the card itself (`lab.mjs mirrors`) to 8.2e-8 and 4.8e-6.

## Its light is a black body's, reddened by the climb and shifted by its turn

Each place sends the light of a black body at its heat (`blackBodyLight`, `black_body.ts`), seen from afar as one sqrt(1 - r_s / R) as hot, by Surface Bend's share of the depth, and by its turn's Doppler factor; its limb darkens as an atmosphere's, I(mu) = I(1) (1 - u (1 - mu)), Limb Darkening u (`neutronLight`, `surfaceLight`).

- The black body is Planck's law at one wavelength for each primary of the screen (638.8, 547.5, 437.2 nm), within 0.004 of the chromaticity and 2.5% of the luminance Planck's spectrum gives through the CIE 1931 observer from 3000 K up. Above some 100 000 K every visible wavelength is in Rayleigh and Jeans's tail: one blue white, the light as the heat.
- Neutron Star is the light of the pole's own black body at the face's middle (`u_neutronHeat_scale`, 1 / its luminance), made the screen's numbers after the light is summed, as the planet's is.
- The turn's speed is Black Hole Spin's: the equator moves at (a/M) (GM / R c^2) / k over sqrt(1 - r_s / R), k the moment of inertia nuclear matter gives (Lattimer and Schutz), so Star Turn, the turn the frame shows, does not set it. A place moving at beta, its light leaving at xi from its motion, is seen delta = sqrt(1 - beta^2) / (1 - beta cos xi) as hot (Turn Doppler of that), its limb darkened by the angle in its own frame, cos = delta mu. The drag of space round the star is left out.
- This is the law F1 of `docs/physics_plan.md` gives what has a heat: a black body at T is seen as one at g T. The star reads it in place of a power of g, which a hot surface's light in a camera's band does not follow.

Changes with it:

- `blackBodyLight` is written in GLSL and in TypeScript, held by the mirror `blackBodyLight`; the star's arithmetic by the mirror `neutronLight` against `surfaceLight`. The grade's white (`grade.ts`) is a black body of Kim's fit, a second text F1 is to fold in.

Checked:

- `pnpm test` (`scripts/laws/heat.mjs`): the colour within 0.0041 of Planck's through the observer at nine heats from 3000 K to 10^7 K, the luminance within 1.9%; ten million kelvin 10.12 times a million's, as Planck's law's next order gives.
- `scripts/laws/bodies.mjs`: 1 + z at R = 3 r_s 1.2247449, and `advance` hands the pole that much cooler; the limb (2 + 3 mu) / 5 at 60%, Eddington's grey atmosphere; at spin 0.5 and 3 r_s the equator at 0.2893 c, the approaching limb a black body 1.347 times as hot and the two limbs' light the shift's square apart to 0.2%.
- The mirrors in doubles to 3e-8, and as a card rounds to 5e-6 over 486 places of a flat and a bent face, untwisted and twisted.
- Seen (`_lab_magnetar_surface`, a star at 3 million kelvin, Cap Contrast 2.5, the caps 30 degrees from the axis): a pale blue white ball, the pole at (192, 223, 251) of 255, the magnetic equator a darker band, the rim 0.70 of the middle as the limb's 0.4 in the screen's numbers gives (0.66), the spot white. At spin 0.9 the approaching limb (214, 235, 252), the receding (135, 160, 227).

## It turns about its spin's axis

The ball turns about the spin's axis, the one the Horizon Grid and Sheet Marks stand about (Spin Tilt and Spin Axis, the spin's vector while there is one), at Star Turn turns a second, the spin's way; a meridian that stood toward the scene's right turns with it, and the magnetic pole stands Magnetic Tilt from the axis toward it (`starFrame`).

- So the caps sweep round the axis, and a camera that sees one go by sees the star brighten and dim as a pulsar does.
- The dipole's loops (below) stand in that frame and turn with it.

Checked:

- `scripts/laws/bodies.mjs`: with 3D off at Spin Tilt 80 the axis handed is (0, 0.985, 0.174), the pole 30 degrees from it at Magnetic Tilt 30, a quarter turn the right-handed way takes it from the right to the far side, a whole turn brings it back.

## Its dipole's loops

Field Lines draws a star's own field, which needs no gas and no Magnetic Field: Field Kind "by body", the default, takes a star's dipole where a star is drawn and the jets' field elsewhere (`marksField` in `sheet_marks.ts`). The loops close from cap to cap about the magnetic axis the face's caps stand on: the scene hands Sheet Marks the pole and the turned meridian that `starFrame` gives the face, from the same axis and the same turn, so a loop leaves the ball where its cap is drawn and turns with it, and no row is laid again as it turns; the frame it is drawn in is (`frame` of a draw, `u_lineX` to `u_lineZ`).

- A loop is a line of the star's field (`magnetosphere.ts`). Outside the star the field is force-free and axisymmetric about the magnetic axis, in the star's curved space: the Grad–Shafranov equation in Schwarzschild's metric (Kojima 2017, his eq. 9), with the surface flux and the currents of the self-similar twisted dipole of Thompson, Lyutikov and Kulkarni (2002, TLK), which the field is where r_s / R goes to 0. A static observer measures B_r = −u² ∂_μΨ, B_θ = α u³ ∂_uΨ / sin θ, B_φ = u I(Ψ) / (α sin θ), u = R / r, and a line of flux ψ turns round the axis by dφ / dθ = I(ψ) / (α² sin θ u² ∂_uΨ) (his eq. 13).
- Untwisted it is the dipole in the star's gravity (Wasserman and Shapiro 1983; Rezzolla, Ahmedov and Miller 2001), read from its closed form (`fillDipole`): sin² θ F(r_s / r) / r is one number along a loop, so it stands nearer the star than flat space's r = L sin² θ and leaves the surface at the angle to the normal whose tangent is (G / F) tan θ / 2, the lean the cap's heat is worked out by (`dipoleLoop`, `dipoleFoot`, `dipoleLean` in `star_surface.ts` are that closed form). It is laid on the star as it is seen, its rim the surface, with the true depth for its shape.
- Line Feet shells of Line Count loops each, the outermost crossing the magnetic equator Line Length out, the rest inside it at even steps of the logarithm of their reach.
- Field Twist is the twist of the field's most twisted loop, foot to foot (Kojima's measure, twice his pole to equator; TLK's, whose most twisted loops are those nearest the poles, where the star's gravity goes to nothing). The currents swell the loops and turn each by its own twist: most the loops that reach a few star radii out, little those near the poles, whose far reaches the star's gravity leaves a dipole (the flat field's far reaches are no attractor: any depth takes them off TLK's r^−p to a dipole's r^−1, so a star of r_s / R 0.066 holds 1.13 rad where TLK's flat field reaches pi).
- Along TLK's family, from the dipole (p = 1) down, the twist rises to a largest and falls: 1.127 rad round Star Surface 6's star (r_s / R 0.066), 0.937 at the least (r_s / R near 0.44, Star Surface near 1.17), 1.058 at the photon sphere (Star Surface 1). Past a star's largest no static field exists (Kojima: "Beyond this, we could not find any static solutions"); a magnetosphere twisted past it opens and sheds the excess, and the field is drawn at that largest. Field Twist's top, 1.13, is the largest of any star Star Surface makes.
- The field is solved ahead of time (`scripts/magnetosphere/build.mjs`; Newton's method in `solve.mjs`, its Jacobian a block tridiagonal of the modes, the family followed along p) at 13 depths from Star Surface 6's to the photon sphere's 2/3 and 13 twists to each depth's largest, even in σ = 1 − sqrt(1 − twist / largest); a node holds p, C and 8 odd modes of the flux over 25 nodes of w, u = w³ (3 − 2w), as the field over a dipole's. Between nodes it is Catmull-Rom's cubic, in the depth and σ, then in w, a node past an end standing for the parabola through the last three.
- The table (`magnetosphere_table.ts`, 34 172 floats, 182 KB as base64) is a chunk of its own: the page fetches it the first time a twisted star is shown, a film's render before its first frame of a film whose star is ever twisted, and each hands it over (`setMagnetosphere`, `magnetosphere_load.ts`). The scene reads no network and its first script carries none of it; a twisted star's loops are not drawn till it comes, an untwisted star's need none. The scene keeps it by itself and hands it to Sheet Marks each frame, so no copy a film seeks to holds it, and a seek back to a frame from before it came still draws the loops.
- A frame that moves the twist, the star's depth, a shell's reach or the star's size fills the field from 4 × 4 nodes and traces each shell's loop through it (`traceLoop`: each point by Newton's method in w from the last two, its turn by the trapezoid in θ, its field), allocating nothing.
- Loop Light, with a twist, draws each shell once more, wide and soft, in the colour of the pole's black body, as bright as the twist the field holds, where the field is the one whose electrons' cyclotron energy is the energy of the surface's light there, 2.82 kT at the surface, which loses frequency as it climbs (resonant cyclotron scattering): the field a static observer measures, over the pole's, times sqrt(1 − r_s / r) / sqrt(1 − r_s / R), is laid with the loop in a row of its own (`MARK_ROW_FIELD_LIGHT`), and the light is a bell in its logarithm, whole where it is 1 / (the pole's field over the resonant field, `resonantField`), a tenth where it is 8.6 times off (`loopLight` in `magnetosphere.ts`, written in `marks_program.ts` too). Dipole Field sets where that is: at 10^14 gauss and 3 million K round a star 3.5 r_s in radius, 9.1 star radii out on the magnetic equator untwisted, 10.6 at the largest twist.

Gated:

- Nothing of it is laid or drawn while Field Lines is 0 and Loop Light or Field Twist is; the loops' light is read per vertex only in the draw that carries it.

Changes with it:

- A change to the law, to `solve.mjs` or to the table's shape builds the table again: `node scripts/magnetosphere/build.mjs`, some 2.5 minutes on five processes; `MAGNETO_MODES` and `MAGNETO_CELLS` in `magnetosphere.ts` are the shape `build.mjs`'s `TABLE` writes.
- The caps' heat goes by the same field at the surface ("Its surface is as hot as its field lets heat out", above): a change to the table or to how a field is filled from it moves both, and `fillSurfaceLean`'s slope at the surface reads the table's last five nodes of w, so a table of another shape at its surface is checked there too (`scripts/laws/field.mjs`).
- What a frame costs to lay the loops, and to refill the caps' lean, while the twist moves: `node scripts/magnetosphere/lay_bench.mjs [<checkout>]` (`docs/frame_cost.md`, "A magnetar's loops laid from its magnetosphere" and "A neutron star's caps from its twisted field").

Checked:

- `scripts/laws/field.mjs`: untwisted, the flux of Rezzolla's static dipole is one number along a loop of
  reach 6 round a star 3 r_s deep within 1.1e-7 of itself and the loop is the closed form's within 9.3e-8, a
  flat loop is r = L sin² θ within 1.5e-7, and the field along it is Wasserman and Shapiro's times the climb
  within 3.5e-7 in its logarithm; a closed-form loop's foot leaves at tan Θ = (G / F) tan θ / 2 within 1.3e-6
  of it. TLK's eigenvalue holds Pavan et al.'s table 1 to its printed digits, its row printed p 0.38 read at
  0.37, where its C 0.43 is TLK's (0.4322); round a star 1e-4 deep the solved loops of reach 1.5, 3 and 6
  twist as TLK's within 4.1e-5 rad at p 0.9. Between the table's nodes (r_s / R 0.3415, twist 0.6) the table's
  flux is the solver's within 2.8e-5 of itself at 28 places, the solved field at the p it gives twists by
  0.60005, and the largest, 0.9475, is the solved family's within 1.2e-5 rad and its maximum; a loop laid from
  the table is the field line followed directly through the solved field (RK4 in θ, Kojima's eq. 12) within
  1.4e-5 of its place, 1.8e-5 rad of its turn and 6.7e-4 of its field's logarithm. A twist past the largest
  draws the largest; a twisted star's loops wait for the table, and a seek back to a copy made before it came
  still draws them. `scripts/mirrors/rows.mjs`, `loopLight`: the line program's text and `magnetosphere.ts`
  within 1e-5 in the card's floats.

## Its face is all of it that is drawn

A neutron star's crust lies under an atmosphere centimetres deep, smooth, and shines on nothing round it: the face above is all the composite draws of the star, with no veins over it, no lit rim and no glow round it. The show that drew those left the engine on 09.12.2026 at the operator's word (Q4 of `docs/physics_plan.md`), and no knob keeps it. A halo round the star is the camera's (Bloom), as round anything bright.

Gated:

- With no star nothing of it runs: its code stands only in the composite's variants with `NEUTRON_STAR`. A star runs its heat, its light and its limb for each pixel of its face; a pixel past its rim runs the test of its distance alone.
- A frame's cost: `docs/frame_cost.md`, "A neutron star's surface as physics gives it" and "The neutron star's show leaves the engine".
