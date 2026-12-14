# The blast's echo round a still pair

Part of the blast's echo (`docs/scene/echo.md`: the dust's sheet, the grain a pixel shows, the fronts seen at it, the variant that draws it). A pair that moves or spins is `docs/scene/echo_moving.md`.

## Round a still pair light keeps the field of two still holes

- **Round a pair** the blast stands at the pair's centre, between the two holes, and light keeps the field of two still holes that the field's step keeps (`pair_metric.ts`, `companion.md`): its null geodesic by an affine parameter, its clock E / N². The camera's ray is followed through both holes' pull to the sheet (`echoPairGrain`).
- **The pair's march steps by a stride** (`echoStride`): at most 48 RK4 steps of 0.3 of the distance to the nearer horizon, that distance grown past 4 of them as the fourth root of how far past, up to 1.5 times, as far as the bar of `echoPairGrain, round a pair` leaves room for. The step that crosses the sheet is cut where its cubic crosses, its clock taken there as the quadratic through its stages' clocks.
- **The blast's light round a pair is a table** (`echoTable`). The blast stands on the axis through both holes, so its light-time to a place hangs on the place's distance along that axis and from it alone, and its light stays in their plane: that plane's light is shot from the blast, for 128 angles round the blast and 128 distances, r0 (exp(span w) - 1). The composite reads it at the grain and at the camera: tau is the blast's light-time to the grain, plus the grain's to the camera, less the blast's to the camera.
- **The table is traced when the pair's shape changes**, by a pass of its own (`prepareEcho`): each length rounded to a ten-thousandth of itself, and the reach, four times the camera's, the sheet's and the gap's distances, to a power of two, so a still pair traces it once and a frame's table is the same whatever frame came before.
- **A shot's launch angle is bracketed between the rays either hole takes** (`echoLeg`). Light a hole takes, or that has turned past half a turn round one, reaches no grain first: it counts with the hole it came closest to in that hole's r_s, so a ray bent round the second hole stays on that hole's side of the root. An end of the bracket kept twice has its miss weighed down as Anderson and Björck weigh it (`ECHO_LEG_SHOTS`).
- **A place within a hole's photon sphere, just behind it on the axis,** gets no light from the table: a few texels, where the fine light of `echoLeg, round a pair` finds none either. The composite reads the table round a place by its lit texels alone, weighed as a linear read weighs them, and reads none only where the nearest texel holds none (`echoTableAt`): a linear read that took a share of such a texel left a whole texel past the band dark, 0.27 r_s at the close pair's main hole.

Checked (`pnpm test`, `scripts/mirrors/rows.mjs`):

- `echoLeg, round a pair`, the table's pass, against the same light followed in steps ten times finer and shot to a millionth: within 3.3e-5 r_s at 72 places beside each hole, behind each from the blast (one close behind, where the shots stand beside rays the hole bends round), between them and far off.
- `echoPairGrain, round a pair`, the march and the table's reads against the same fine light: within 0.0073 r_s in doubles and in a card's floats (the bar 0.02) at 190 grains of Size 0.7 at Distance 8 face on and tilted 60 degrees, 0.8 at 4, 4 at 30, from the default hole's camera and one of 0.3%, sheets 5 radii behind, at the blast, 5 in front and 190 behind.
- Its domain: grains outside both photon spheres, and the blast too. A grain within 0.1 r_s of a horizon read 7.7% off on a table of this spacing; Size 4 at Distance 8 puts the blast inside the heavy hole's photon sphere, where most of its light falls in and the shots part.
- The fine light against a shooting of its own (Newton's in two angles, from nine starts): 62 grains of three pairs within 0.001%. The crossing step cut on its cubic holds a 17 r_s ray past the close pair to 0.0001 r_s, a straight cut to 0.015.

Gated: the table's pass runs while the echo is drawn round a pair and the shape it holds is not the frame's.
