# The space grid: Lensed Grid, Sheet, Lattice

## The Lensed Grid

The Lensed Grid is a block of the composite shader gated by `u_skyGrid`, read at the bent ray like the stars.

- Its decades (`u_gridDecades`, gated inside it) draw four powers of ten of the cell, each level's light and width a function of its own size on the screen alone, so a cell set ten times larger draws the same frame: keep that, or a pull back over orders of magnitude jumps at every decade.

## The Sheet

The Sheet (`src/lib/space_grid.ts`) is a static buffer of line pieces that the grid vertex shader places, dents (`sheetDent`: the slowing of time of `dent`, whose physics its comment gives, Well Shape of the way toward the curving of space of `sheetSpace`, Flamm's paraboloid with its height at the sheet's edge taken off) and ripples, in one instanced draw over the finished frame while Sheet is above 0, clearing its lines round each shadow except a piece nearer the camera than the holes.

- With Sheet Rings above 0 the same buffer is drawn as rings at equal steps of the well's depth and spokes across them (`u_rings`).
- `laySheet` and `placeSheet` lay out the surface and the pose it is seen through, a few numbers a frame: the 3D camera's pose, or with 3D off the camera at rest turned about the hole by Sheet Tilt (`tiltedPose`); nothing about the sheet is computed per line in JavaScript.
- The exceptions are two.

## Light Front

The first is Light Front's arrival-time field (`src/lib/light_front.ts`): a fast march of the eikonal round the hole on the main thread, about 6 ms, run by `layFlash` in the renderer only when the flash's distance from the hole, the sheet's reach or a star's surface changes, and uploaded as a half-float texture the grid vertex shader reads.

- The march is factored: the arrival is the straight way in the flash's own index plus a delay, and only the delay is differenced, so the cone round the flash, which a plain march gets wrong by a share of a node's spacing whatever the hole does, is exact, and what is left is the hole's part.
- A node takes the root of both axes only where its slopes run away from both neighbours. Otherwise it takes the one-axis value with the arrival's slope across that axis taken as zero, never the straight way's: that value is an upper bound, so keeping the least a node has had never keeps one too early. The straight way's slope across is not one, and a march that took it kept places 0.2 to 1 radius early, at any number of nodes.

Changes with it:

- State that must follow every frame of a film, such as where that flash went off, is kept in `advance`, never in the renderer, whose drawing a still or a contact sheet skips on the frames it does not show.

Checked:

- `pnpm test` holds the medium to Shapiro's delay, one way: a ray traced through `frontIndex` 20 radii from the hole lags the straight way D between its ends by r_s ln((rF + rP + D) / (rF + rP - D)) within 2%, which is r_s ln(4 rF rP / b^2) far beyond b, the straight way's nearest to the hole; the field's delay along that ray from a flash 30 radii away holds the same 2% (0.46% and 0.16%, 30 and 60 radii past the hole).
- The field's first light against the ray followed directly through the medium, the farthest apart over rays of every impact parameter on their way in and out, short of the line through the hole past which the other side's ray comes first: 0.0006 radii for a flash 10 radii away, 0.0017 at 30, 0.0024 at 60, 0.012 at 300, 0.033 at 1 000 and 0.038 at 1 556, the corner of Front Place's reach. `pnpm test` holds it to 0.05 radii at 100, 1 000 and the corner, and the delay of rays that pass 1.5 and 3 radii from the hole to 2% from 10, 100, 1 000 radii and the corner. The march it replaced was off by 0.033, 0.11, 0.18, 1.07, 3.29 and 5.04 radii there.
- `node scripts/light_front_check.mjs` times a solve: 5.9 ms, where the march it replaced took 7.8 in turn with it.

Gated:

- With Light Front at 0 it never runs.

## The flash's photons

The flash's photons (Photons, `src/lib/photons.ts`, `src/lib/photon_program.ts`) are the second: every photon's ray through the same medium, traced on the main thread into a table of places by coordinate time (about 0.05 ms a photon), which goes up as a float texture once.

- The table holds light as far as Front Run reaches (`LONGEST_RUN`, 2 600 radii) from any place Front Place sets, on a clock of its own (`setClock`): 256 samples a quarter radius apart round the run at which the flash's light reaches the hole (`photonCore`), and past that each a little longer than the one before, as far as light then is from the hole, the spread solved for each table so that its last sample stands at the end of the run. Light there bends little, so a straight chord between two samples bows from its path by under 0.002 radii.
- A photon is read between two samples by the run, the same in TypeScript (`photonAt`) and in the photon program (`tickAt`, a row of `scripts/mirrors/rows.mjs`): read by the sample's index, which is no even measure of time where the ticks grow, it stood 5.7 radii from its place.
- Each frame the photon program reads every photon at the run's time and draws its trail on the sheet's surface in one instanced draw over the frame, after the sheet.
- The beams of Sheet Beams and Field Ring's light ride clocks of the same kind (`traceBeams` from Beam Start to the end of Front Run, `traceFieldRing` over its own run), so no light on the sheet flies on straight past its table.
- `advance` decides where they are traced from (`followFlash`): never while the light has not run, again only once the flash's place from the hole stands still after it moved, and in between the last trace is drawn moved with the flash, so a hole dragged or 3D easing in does not trace every frame. The renderer only follows what `advance` says.

Gated:

- With Photons at 0 the program is not even built.

## Light stands on the sheet where matter does

The sheet shows a place of the medium light runs in where it shows matter as far from the hole: ρ n(ρ) from it (`sheetRadius` in `src/lib/light_front.ts`), the impact parameter of light whose nearest approach is that place, which is `sheetSpot`'s b = r / sqrt(1 - r_s / r) written in the medium's radius.

- The photon program lays each traced place by it (`MEASURE_GLSL`, on a row marked `PHOTON_MEDIUM`), `traceLightPath` lays each point of the path, and the grid's `flashAt` finds a place of the sheet in the medium (`mediumRadius`) before it reads the front's field.
- What a film places on the sheet is a place of the sheet: the flash, the path's source and observer and a star's surface are found in the medium by `mediumRadius` before anything is traced or solved (`traceFlash`, `traceLightPath`, `solveSheet`).
- The photon sphere is the throat's rim. A photon that crosses it is taken there, as the well's bottom takes matter (`TAKEN_AT` in `photons.ts`), the band stops at it, and a flash, a source or an observer at the rim or within it sends and receives nothing.
- A path's straight twin and the front's ghost are straight across the sheet. Light crosses the sheet's plane as fast as light far away round the hole and more slowly toward it, so it takes no less time between two places than that way is long, and the band never leads the ghost.
- A field that ends at a zone (Front Field above 0) is the textbook's, with flat space beyond the zone, and flat space is the sheet's own plane. `solveSheet` solves it on that plane as it is and hands it over on the medium's nodes, each holding the arrival at its place of the sheet, so the grid's shader reads every field one way.

Changes with it:

- A new light drawn on the sheet is traced in the medium and laid by `sheetRadius`. A change to `sheetSpot` goes into `sheetRadius` and `mediumRadius`, in TypeScript and in `MEASURE_GLSL`: `pnpm test` holds the TypeScript to the law and to `sheetDistance`, and no check holds the GLSL texts yet (G8).
- The photons know neither a star's surface nor Light Front's Strength and Field, and the measure of a medium that ends at a zone is not settled: the front draws it on the sheet's plane, the photons and the path in the hole's own (B4).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`): `sheetRadius` is r / sqrt(1 - r_s / r) to 1e-12 and `mediumRadius` its inverse to 1e-9; a photon sent at the critical impact parameter stays within 0.03% of the rim over 6 radii of run; the path's time is the directly followed ray's to 0.0005%, its nearest to the hole on the sheet its impact parameter to 0.021%, and its place at half its time the ray's to 0.0005 radii, between ends 8 and 10 radii out, 100 and 1 000, and both at the corner of their reach, 1 556.
- The same laws follow a photon directly from flashes 100, 1 000 and 1 556 radii out, on rays that pass the hole at 1.2, 3, 30 and 300 radii, to the end of Front Run: read from its table as the photon program reads it, it stands on the sheet within 0.0016 radii of the ray's place, which they hold to 0.004; every table's last sample stands at the end of Front Run, from a flash 1 to 1 556 radii out. A beam of Sheet Beams has run the surface's own length to within 0.0018 radii, from Beam Start -12 and -1 100 to the end of Beam Run, on both shapes of the well.
- The same laws read the front's field as the shader reads it: over 3355 places from the rim to 40 radii its light is never sooner than the straight way across the sheet (0.003 radii later at the least), and a field in a zone is the plane's own within 0.009 radii.
- On a still of the flat sheet from above (Well Width 4, the throat 172.8 px at 720p) matter falling to 1.5 r_s ends at 172.0 px. The circle of a photon held at the photon sphere stood at 61.0 px, 0.35 of the throat, before the measure, and stands at 170.1 px with it.
- A trail is 32 straight pieces (`PHOTON_PIECES`). On the same sheet at Black Hole Size 8 (the throat 230.4 px), a photon wound round the rim with a trail of 6.5 radii, a whole turn: the middle of its stroke, read every 5 degrees, stands at 229.5 px with 32 pieces, between 229.0 and 230.1, and matter ends at 230.9 px; with 16 it stood at 227.1 px, between 225.7 and 228.9, its corners plain.
- Light Front's band on the flat sheet from above (Well Width 1, the throat 57.6 px), the flash at (-10, 1.5), the band 1 radius wide with a hard edge, the photons on, at runs 10.5 and 14: at half its light the band's leading edge lies on the photons' front, a median 0.3 and 1.4 px behind it over every 2 degrees round the flash and never more than 2.0 px ahead; a sixth of its light runs up to 8.7 px ahead, within one piece of a line (the band is read at a piece's ends, 192 pieces a line, some 14 px each there). Crossing the hole it lights the lines to within 1 to 3 px of their ends at the rim where the photons stand there, and nothing within the rim. With Front Field 3 and Front Strength 4 the band lies on Front Ghost's ring beyond the zone, a median 1.1 px from it and never more than 3.2 px, and lags it by up to 40 px behind the zone.
- What it costs (`docs/frame_cost.md`, "Light and matter at one radius on the sheet"): the measure, nothing the integrated card tells apart in the sheet's pass or the photons'; the trail's 32 pieces, about 50 µs a frame of the photons' pass at 2048 photons there, while Photons is on.

Gated:

- The measure is a few multiplications a vertex of a program that is drawn: with Light Front, Photons and Light Path at 0 nothing of it runs.

## The well of space is Flamm's surface, as deep as nature has it

At Well Shape 1, Well Width 1 and Well Depth 1 the sheet is the hole's space in its equator laid out along one more direction: Flamm's paraboloid, z = 2 sqrt(r_s (r - r_s)), over the sheet's own measure, which light and matter share (what lies r from the hole stands at b = r / sqrt(1 - r_s / r), "Light stands on the sheet where matter does"), its height at the sheet's edge taken off, so the sheet stands at no depth there. Well Depth is a multiple of nature's depth.

- The paraboloid has no bottom far away: the farther the sheet reaches (Sheet Span, a smaller hole, a wider frame), the deeper its throat lies under the edge, 8.08 shadow radii round the default hole on a 1080p frame.
- Well Width W draws the Flamm surface of a hole W times larger, as many times wider and deeper.
- The well of slowed time (Well Shape 0) has no length in nature: Well Depth draws it `TIME_WELL` (`space_grid.ts`), 2.5 of the hole's radii, deep at the shadow's edge for each unit, at any Well Width, the scene's unit. Between the shapes each place lies Well Shape of the way from one depth to the other (`sheetDent`, u_sheetShape_scale the well of space's throat radius in that depth).
- The rings at equal steps of depth stand at shares of the well's depth at its throat (`contour` in `grid_shaders.ts`).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`), on the sheet the scene lays (`stand_in.mjs`) and read as the shader reads it (`sheetDepthAt`): at 1.5, 2, 5 and 10 r_s the depth is Flamm's less its height at the edge to 1e-9, twice that at Well Depth 2, the larger hole's at Well Width 2.5, and the well of time is 2.5 radii deep at the throat at Well Width 1 and 2.5. The mirror `sheetDepth` holds the shader's text to it: 1.4e-5 apart on the RTX 3070 (10.12.2026).

Round a spinning hole the sheet stays Schwarzschild's, and its floor at 1.5 r_s (Particles on the sheet): F12.

## The Lattice

The Lattice (`src/lib/space_lattice.ts`) is the same law in three dimensions: a static buffer of line pieces, made when it is first shown, that its vertex shader draws in towards the holes (the same `dent`, one GLSL text for both) and sets before the camera, in one instanced draw into the orbits' layer, which the composite pass reads while `u_orbits` is 1, and a second into the front layer of lines while something can stand in front of the holes; only while Lattice is above 0.
