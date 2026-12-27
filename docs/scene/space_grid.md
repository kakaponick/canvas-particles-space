# The space grid: Lensed Grid, Sheet, Lattice

## The Lensed Grid

A block of the composite gated by `u_gridSky`, read at the bent ray like the stars.

- Its decades (`u_gridDecades`, gated inside it) draw four powers of ten of the cell, each level's light and width a function of its size on the screen alone, so a cell ten times larger draws the same frame and a pull back over orders of magnitude never jumps at a decade.

## The Sheet

The Sheet (`src/lib/space_grid.ts`) is a static buffer of line pieces the grid vertex shader places, dents (`sheetDent`, "The well of space is Flamm's surface" below) and ripples, in one instanced draw over the finished frame, clearing its lines round each shadow but for a piece nearer the camera than the holes. Sheet Rings above 0 draws the same buffer as rings at equal steps of the well's depth and spokes across them (`u_rings`).

- While the sheet, the lattice or a mark on them is drawn a pair's holes are drawn where they stand, over their wells (`sheetDrawn`; [pair_sight.md](pair_sight.md)).
- `laySheet` and `placeSheet` lay out the surface and its pose a few numbers a frame, seen through the camera's own. Nothing is computed per line in JavaScript but Light Front's field and the flash's photons, below, each solved only when its inputs change, never per frame.

Gated: at Sheet 0 nothing of it is drawn.

## Light Front

Light Front's arrival-time field (`src/lib/light_front.ts`) is a fast march of the eikonal round the hole on the main thread (some 6 ms), run by `layFlash` only when the flash's distance from the hole, the sheet's reach or a star's surface changes, and uploaded as a half-float texture the grid shader reads.

- The march is factored: arrival = the straight way in the flash's own index plus a delay, and only the delay is differenced, so the cone round the flash is exact and what is left is the hole's part.
- A node takes the two-axis root only where its slopes run away from both neighbours, else the one-axis value with the arrival's cross slope taken as zero (an upper bound, so keeping a node's least never keeps one too early); the straight way's cross slope kept places up to a radius early.

Changes with it:

- State that must follow every frame of a film, such as where the flash went off, is kept in `advance`, never in the renderer, whose drawing a still or contact sheet skips on frames it does not show.

Checked:

- `pnpm test` (`scripts/laws/light_front.mjs`): the medium gives Shapiro's one-way delay, and the field's first light stands on the ray followed directly through the medium, to the thresholds the law names, from 10 radii to the corner of Front Place's reach. `node scripts/light_front_check.mjs` prints the field beside the ray for any flash and ray, and times a solve.

Gated:

- At Light Front 0 it never runs.

## The flash's photons

Photons (`src/lib/photons.ts`, `photon_program.ts`) trace every photon's ray through the same medium on the main thread into a table of places by coordinate time (some 0.05 ms a photon), uploaded once as a float texture.

- The table holds light as far as Front Run reaches (`LONGEST_RUN`) from any Front Place, on a clock of its own (`setClock`): 256 samples a quarter radius apart round the run at which the flash reaches the hole (`photonCore`), then each a little longer, spread so the last stands at the run's end; a chord bows from the path by under 0.002 radii.
- A photon is read between two samples by the run, alike in TypeScript (`photonAt`) and the program (`tickAt`, a row of `scripts/mirrors/rows.mjs`); read by sample index, which is no even measure of time, it stood radii off.
- Each frame the program reads every photon at the run's time and draws its trail on the surface (`PHOTON_PIECES` straight pieces) in one instanced draw after the sheet.
- Sheet Beams and Field Ring's light ride clocks of the same kind (`traceBeams`, `traceFieldRing`), so no light on the sheet runs straight on past its table.
- `advance` decides where and in what medium they are traced (`followFlash`): never before the light has run, again once the flash's place from the hole and the medium's field (Light Strength, Light Field, Light Field Even, a star's surface) stand still after moving, and in between the last trace moves with the flash; a spin is followed at once. The renderer only follows what `advance` says. Holding the trace while the medium moves is a cut for frame time under the standing word (its three facts over `followFlash`): a trace a frame would take some 100 ms at the default 2 048 photons.

Gated:

- At Photons 0 the program is not even built.

## One medium for all the light on the sheet

Light Front's field, the flash's photons and Light Path run through one medium (`LightMedium` in `light_front.ts`), which `advance` makes every frame from Light Strength, Light Field, Light Field Even, a star's surface and the spin and hands to the three (`grid.medium`): its index (`zoneIndexSlope`, the hole's own excess over 1 times Light Strength, easing out over a zone's outer tenth), the floor that takes light (`mediumFloor`) and where the sheet shows its places (`mediumIn`, `mediumOut`). So a photon stands on the front, and the path is one of its rays.

- The floor is the throat's rim, the photon sphere laid by the measure, from which no light falling in returns, or a star's surface outside it: a photon that meets it is taken there, the band stops at it, a path's ray that meets it reaches nothing, and a flash, source or observer at or within it sends and receives nothing.
- Round a spin at Light Strength 1 with no Light Field the light is Kerr's in its equator (`mediumKerr`, "Light on the sheet round a spinning hole runs in Kerr's equator"); a field drawn stronger or ending at a zone keeps the static hole's medium, laid by Kerr's measure.
- A field that ends at a zone is the textbook's glass ball in flat space, and the sheet is that flat space (`mediumFlat`): a place of the medium stands at its own radius, the throat's rim at the sheet's own radius 1. Neither index's measure works there: the hole's own ρ n(ρ) lays flat space beyond the zone as a curve, every place r_s farther out, and the zone's own folds where the field eases out (for a zone under about 4 radii at strength 1). Inside the zone light then stands nearer the hole than matter as far. Agreed by the standing word on 11.12.2026 (its comment over `LightMedium`).
- `solveSheet` solves a zone's field on that plane and hands it over on the medium's nodes, so the grid reads every field one way; the photons' rows of a zone hold places of the sheet's own plane (flag 0, as round a spin), and the path's points are laid at their own radius.

Changes with it:

- A new light on the sheet runs through `grid.medium`: its index by `zoneIndexSlope`, its ends found by `mediumIn`, its places laid by `mediumOut`, taken at `mediumFloor`, and traced again when the medium changes.

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`, "One medium for all the light on the sheet"): from a flash 10 radii out, at Light Strength 1 and 3, in a zone of 4 radii half even and round a star 2 radii out, every photon reaches each place of the sheet it is first to, from 2 to 40 radii of run, at the front's time there as the grid reads it, within 2% (0.06% at worst), and Light Path's sooner side takes the front's time to its observer within 2% (0.06%).

## Light stands on the sheet where matter does

The sheet shows a place of light's medium where it shows matter as far from the hole: at ρ n(ρ) (`sheetRadius` in `light_front.ts`), the impact parameter of light whose nearest approach is that place, which is `sheetSpot`'s b = r / sqrt(1 - r_s / r) in the medium's radius. A field that ends at a zone is laid on the sheet's own plane instead ("One medium for all the light on the sheet").

- Round a spinning hole the measure is Kerr's equator's (`sheetRadius(rho, spin)`, `kerrSheetSeen` at the place's areal radius), so light still stands where matter as far from the hole does, and the light itself is Kerr's ("Light on the sheet round a spinning hole runs in Kerr's equator"). A hole drawn stronger than life for light (Light Strength above 1) keeps Schwarzschild's medium round a spin, laid by Kerr's measure: its photon sphere, where the band stops, stands at 0.781 of the round throat round 0.9 and 0.770 round 0.998, outside Kerr's throat (0.547 and 0.406).

- The photon program lays each place by it (`MEASURE_GLSL`, rows marked `PHOTON_MEDIUM`), `traceLightPath` each point of the path, and the grid's `flashAt` finds a sheet place in the medium (`mediumRadius`) before reading the front's field.
- What a film places on the sheet is a sheet place: the flash, the path's ends and a star's surface are found in the medium (`mediumIn`) before anything is traced or solved (`traceFlash`, `traceLightPath`, `solveSheet`).
- The photon sphere is the throat's rim: a photon that crosses it is taken there (`mediumFloor`), the band stops at it, and a flash, source or observer at or within it sends and receives nothing.
- A path's straight twin and the front's ghost run straight across the sheet; light takes no less time between two places than that way is long, so the band never leads the ghost.

Changes with it:

- A change to `sheetSpot` goes into `sheetRadius` and `mediumRadius`, in TypeScript and `MEASURE_GLSL`: `pnpm test` holds the TypeScript to the law and the mirrors `sheetSpot`, `sheetRadius` and `mediumRadius` the GLSL to it.

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`): `sheetRadius` and `mediumRadius` against the law; photons, the path and beams against the ray followed directly through the medium, from near the hole to the corner of their reach; the front's field never sooner than the straight way across the sheet.

Gated:

- A few multiplications a vertex of a drawn program: with Light Front, Photons and Light Path at 0 nothing of it runs.

## The well of space is Flamm's surface, as deep as nature has it

At Well Shape 1, Well Width 1 and Well Depth 1 the sheet is the hole's equatorial space laid out along one more direction: Flamm's paraboloid, z = 2 sqrt(r_s (r - r_s)), over the sheet's measure light and matter share ("Light stands on the sheet where matter does"), its height at the sheet's edge taken off. Well Depth is a multiple of nature's depth.

- The paraboloid has no bottom far away: the farther the sheet reaches (Sheet Span, a smaller hole, a wider frame), the deeper its throat lies under the edge.
- Well Width W draws the Flamm surface of a hole W times larger.
- The well of slowed time (Well Shape 0) has no length in nature: a stand-in of the scene's own, `TIME_WELL` (`space_grid.ts`) hole radii deep at the shadow's edge per unit of Well Depth, at any Well Width. Between the shapes a place lies Well Shape of the way from one depth to the other (`sheetDent`).
- Sheet Rings stand at shares of the well's depth at its throat, laid once on the main thread whenever what they
  stand on changes (`layRings` in `space_grid.ts`) and read by the grid's vertices (`contour` in `grid_shaders.ts`).
- Round a spinning hole it is Kerr's equator's surface instead (below).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`, read as the shader reads it, `sheetDepthAt`): Flamm's depth less its edge height, scaled by Well Depth and Well Width, and the time well's depth; the mirror `sheetDepth` holds the shader's text to it.

## The sheet round a spinning hole is Kerr's equator

Round a hole spinning along the sheet's normal the sheet is Kerr's equator for that part of the spin, the one
matter on the sheet moves by (`GridSettings.spin`, laid in `laySheet`; a star or a planet in the hole's stead
keeps none): `src/lib/sheet_kerr.ts`, its GLSL in `SHEET_GLSL`, its spin the fourth number of `u_sheetShape`.

- Its measure is light going round with the spin: what lies r from the hole stands at that light's impact
  parameter, b = (r² + a² + a√Δ) / (√Δ + a) with M = 1 (`kerrSheetSeen`), found again from a place of the
  sheet as the largest root of r³ - (b² - a²) r + 2 (b - a)² = 0 (`kerrSheetNearest`); at no spin both are
  Schwarzschild's. Of Kerr's light this alone has its least below every circle Kerr keeps matter on: light
  against the spin has its least at 1.999 r_s round 0.998 and light seen from the axis at 1.209 r_s, both
  outside the last stable orbit going with the spin, 0.618 r_s.
- So the throat, that light's circle, stands inside the shadow the composite draws from the sheet's normal:
  1.422 r_s across round 0.9 and 1.055 round 0.998 (0.547 and 0.406 of the round throat, `kerrSheetThroat`),
  the shadow 2.458 and 2.415. Seen from the axis, matter in the equator that near the hole is seen inside the
  shadow too. The grid's lines run down to that rim (`sheetRim`), and its rings stand at the well's contours.
- The well of slowed time lies as deep as a clock that does not turn against space is slowed there, 1 - α with
  α² = r² Δ / ((r² + a²)² - a² Δ) (`kerrSheetSlowed`), on the same scale as Schwarzschild's.
- The well of curved space at Well Shape 1, Well Width 1 and Well Depth 1 is the equator laid out along one
  more direction, dz² = (r² / Δ - (dR / dr)²) dr² with R² = r² + a² + 2 a² / r, its height at the sheet's edge
  taken off (`kerrSheetRise`: a closed part with the slope's singularity at the horizon and its fall far off,
  and eight points of Gauss and Legendre for the rest, a few dozen multiplications a vertex while a spin is on).
- The bottom takes matter at the circle light runs round with the spin, 0.779 r_s round 0.9, or at the nearest
  a horizon takes where that lies farther out (`leastCapture`), from a spin of 0.9971: 0.5392 r_s round 0.998,
  whose circle is 0.5370 (`kerrSheetTaken`, "Particles on the sheet").
- Light on the sheet is laid by the same measure ("Light stands on the sheet where matter does"), and runs in
  the equator itself (below).

Checked:

- `pnpm test` (`scripts/laws/sheet_measure.mjs`): round 0.9 the sheet the scene lays at Well Shape 1, Well Width
  1 and Well Depth 1 stands within 3e-10 of the equator's surface integrated from the metric, at 0.9, 1.5 and
  6 r_s, the law allowing 1%; its throat is Bardeen's circle; light and matter as far from the hole stand at
  one place round 0.9 and 0.998. The mirrors `sheetSlow round a spin`, `sheetSpace round a spin`,
  `sheetDepth`, `sheetSpot`, `sheetRadius` and `mediumRadius` hold the GLSL to the TypeScript.

Gated:

- At no spin, and for a star, none of it runs: the wells and the measure keep Schwarzschild's closed forms.

## Light on the sheet round a spinning hole runs in Kerr's equator

Round a hole spinning along the sheet's normal the light on the sheet is Kerr's light in its equator
(`src/lib/sheet_light.ts`): the photons, Light Path and Light Front's field at the real strength. For a far
camera's clock the hole is no medium of one index (dt = sqrt(γ_ij dx^i dx^j) + β_i dx^i, a Randers metric): light
runs round it faster with the spin than against it, and inside the ergosphere not against it at all. Its rays are
followed by their constants, energy 1 and impact parameter b: in Mino time dr = p, dp = 2 r P - (r - 1) (b - a)²,
dφ = a P / Δ + b - a and dt = (r² + a²) P / Δ + a (b - a), P = r² + a² - a b, each over dt, so a step is the far
camera's time and the nearest approach, where p passes 0, is smooth (`kerrRayStep`).

- A ray sets out in the frame of a clock that does not turn against space at its place (`kerrRayStart`), so a
  flash shines evenly in its own frame. The sheet's angle is the equator's φ, turning the plane's first direction
  toward its second where the spin along the normal does (`GridSettings.spinSense`, the way matter on the sheet
  goes round), and a place stands where the measure lays it.
- The circle light runs round with the spin, the throat's rim, takes light, as the bottom takes matter. Light
  against the spin circles at 1.955 r_s round 0.9 and 1.999 round 0.998: 0.952 and 0.962 of the round throat on
  the sheet.
- The photons (`traceKerrPhotons`) hold places of the sheet's own plane in their rows, on a clock centred where
  the flash's light reaches the rim straight down the radius (the tortoise radius's difference).
- Light Path (`shootKerr` in `sheet_marks.ts`) shoots Kerr's rays by halving the aim, as in the medium.
- Light Front's field (`solveKerrField`) is laid from the flash's rays themselves: a fan whose neighbours are
  split where the places between them would go uncovered and, round by round, where the delays they lay a first
  light between part, some 600 to 1 000 rays; between two neighbours' crossings of a radius the light is read by
  its delay over the straight way across the sheet. It covers the whole circle, twice the medium's rows
  (`FRONT_FIELD_ROWS`), the sheet's own radii even in the logarithm of the distance from 0.99 of the rim
  (`KERR_FIELD_FROM`), where the light's time climbs as it winds ever longer before it gets near; the grid's
  `flashAt` reads it by `u_flashField`'s turn, 0 for the medium's half circle.
- A ray stops once it has wound three turns: deep in the ergosphere of a fast spin light reaches the radii next to
  the rim only after a turn and a half. Within 0.001 of the rim's radius past it (0.0005 radii round 0.9) the
  field draws no light, which no frame shows.
- The field is held while the flash's distance from the hole moves, read about the flash where it now is, and
  solved again the first frame it stands still, as the photons are traced (`fieldTrace` in `scene.ts`, a cut for
  frame time under the standing word: some 90 ms a frame a solve would take).

Changes with it:

- A new light on the sheet round a spin runs along `kerrRayStart` and `kerrRayStep`, takes the signed spin
  (`GridSettings.spin` times `spinSense`) and is traced again when it changes.

Checked:

- `pnpm test` (`scripts/laws/sheet_light.mjs`, against Hamilton's equations of the metric written there): round
  0.9 and 0.998 a photon sent at each critical impact parameter circles on its circle laid on the sheet, the one
  going with the spin on the rim, turning the way it was sent; Light Front's first light stands within 2% of
  rays followed directly from flashes 3, 10 and 100 radii out, and no ray comes sooner; Light Path's time is the
  ray's, and the way round with the spin is the sooner.

Gated:

- At no spin, for a star, at Light Strength above 1 and with a zone (Light Field) the light keeps the medium
  (`mediumKerr`).

## The Lattice

The Lattice (`src/lib/space_lattice.ts`) is the same law in three dimensions: a static buffer of line pieces, made when first shown, that its vertex shader draws in toward the holes (the same `dent`, one GLSL text) and sets before the camera, in one instanced draw into the orbits' layer (read while `u_orbits` is 1) and a second into the front layer while something can stand in front of the holes; only while Lattice is above 0.
