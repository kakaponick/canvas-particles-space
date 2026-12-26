# A spiral galaxy

A body of the scene at the main hole's place, or off it by Across, Down and Away, the Milky Way by its defaults: stars, gas and dust in closed form, lengths in kiloparsecs (Across, Down and Away are set in thousands of light years), times in millions of years. `src/lib/galaxy.ts` lays a frame's numbers (`layGalaxy`), `galaxy_shaders.ts` holds the programs, `galaxy_pass.ts` draws them. The header of `galaxy.ts` lists its simplifications.

## Its passes hand the composite one layer

- **The tiles** hold the gas's turbulence, three repeating patterns laid for a seed, a Roughness and a Filaments: the nebula's law (scene/sky.md, "The nebula"), but a layer finer than the disc is thick is weaker by a further root of a half, since a column holds many of its clouds and their swings cancel. The first two are that law's. The third, the gas finer than the map holds ("Its gas is read at the pixel"), is drawn to photographs: Roughness moves its web alone, Turbulence and Filaments nothing of it.
- **The map** is the disc from above in rings: the dust's depth over a place, its young light, where new stars light their gas, how high the sheet of gas stands.
- **The shade** is the dust between the middle and each place ("Its middle lights the dust").
- **The march** follows each pixel's ray: the bulge, the bar and the halo are Gaussians and the layers sech², whose light over a step is exact, so its steps follow the dust alone.
- **The stars** are quads by families of 32 (a cluster's glow, two clouds of hydrogen, the cluster's stars, the field's blue and red giants), lit by the square of the distance. Two clusters of three stand by fours in a complex.
- **The join** puts the light on the screen's scale by its arc sine (Range), whitens what comes near the scale's top as a full plate does, lets what outshines white eight times over through as it is for the bloom, and lays the field's trails over it.

The composite reads the join's layer as any body's: scene/star_cluster.md, "Its layer is the bodies'".

Reads: `GALAXY_COPIES`, the settings taken as they are; the camera's pose, which `layGalaxyView` turns into the galaxy's frame, its x along the bar and turning with the arms.

Changes with it: a setting the programs read joins `GALAXY_COPIES`, a row of `GALAXY_ROWS` and `send`; one the map is laid from is also written to `moved` in `layMap`, with `mapKey` and `moved` made one longer (a typed array drops a write past its end), or a frame shows the old map.

Checked: `scripts/laws/galaxy.mjs` holds the size, the middle's place and the plane on the screen, and which setting lays which texture.

Gated: at Brightness 0 `layGalaxy` returns after its clock and the pass draws nothing; its textures are made by the first frame that shows a galaxy: 213 MB of tiles and map, 2 MB of shade, two layers of half floats as large as the picture.

## Its arms are a wave the matter passes through

Matter turns at 220 km/s at every radius past the core (`galaxyTurning`), the arms as one with the matter at 8.5 kpc. The gas meets the wave's crest and is pressed into a lane; the young stars light the arm past it.

- **Clouds never wind up**: a pattern the disc carries (`carried`) is born even, sheared as it ages and gone, two generations half a life apart shown at once.
- A star's place is worked out from the clock, so a galaxy at a clock is the same whichever way it was reached.
- Dust reaches 1.4 times as far out as young stars (Xilouris and others 1999), so edge on it stands before them.

Changes with it: `turning` in the shaders and `galaxyTurning` say one law, the mirror row `galaxyTurning`.

## The heights are nature's, the steps follow them

The old stars, those of the last thousand million years, the thick disc, the young stars, the sheet of dust and the gas blown off it are each a layer of its own height (the constants of `FRAME_GLSL`, with their source), all times Thickness.

- Half the disc's light is that of stars born within a thousand million years, only twice as high as the sheet of dust (`THIN`, `THIN_HEIGHT`): with the old stars alone, half of them before the dust, no thread would dim the disc by more than half.
- A step is a share of the height it starts from, no longer along the disc than `ALONG`, and near the camera a share of the way from it: a camera inside the disc sees no stripe of its steps.
- The gas blown off is read from the map as wide as it stands high: read sharp, it stands as columns.

Checked: no law holds the steps; an edge-on still enlarged round the plane shows a layer's cut, a step's stripe or a wrong dimming as a line.

## Its gas is read at the pixel

The map holds 15 parsecs a texel at the Sun's distance, a photograph's threads are finer. So each ray reads the third tile once, where it goes through the plane (`fineOver`), and up to 72 degrees off the pole the map there too; a lower ray reads the map at each step. The gas blown off is read from a coarse level of the map at each step. Each of the tile's channels is told against its mean, its top mip: the dust, the young light and the hydrogen keep the map's amounts, and a far galaxy its look.

- **Nothing is like its neighbour**, which is what tells a photograph from a drawing: a stretch of dust is thin threads or soft billows, deep or a haze, and a thread thins and breaks along its way; a knot of hydrogen, a cluster and a star each draw a size, a light, a shape and a colour of their own, few great and many small.
- **The dust** stands at three sizes, each on the one before.
  - Lanes: ridges along the arms' own spirals, bent by noise as wide against the radius everywhere, a quarter of a turn long.
  - Feathers: ridges across the arm, along a spiral far more open, `FEATHERS` to a turn, where the wave has gathered gas (`held`: the map's dust against the disc's own).
  - A web (ridged noise, each finer fold let in where the wider one stood high, so a thread grows branches), carried and sheared as the map's gas is; between the arms it is all but even.
  - Within a kiloparsec or two of the middle two or three soft bands wind in and nothing finer: the disc's turn has smeared it.
  - A column hides no more than its clouds cover (`CLOUDS`), so the thickest lane is brown, not black; where that cap is reached everywhere (thick dust all over a disc) its lanes sink into it.
- **The hydrogen** is knots: a heart, white with its stars, and a broken shell about it, whose light goes by the square of the density, in heaps with gaps between them, half at the crest, half all along the arm. Those the rays draw stand still in the wave's frame for their 14 million years and blow away the dust round them; the clusters and clouds drawn as quads go round with the matter.
- **One gas at every angle**: the arms and the lanes seen low are the plane's own, pressed together, up to the last two degrees. Three weights lead there, each a function of the slant alone.
  - `apart`, 72 to 81 degrees off the pole: the finer gas is evened along the ray over the layer's height, no more than eight pixels of it, and a lane or a feather is no narrower than that; read sharp, they lie as straight hairs.
  - `combed`, 78 to 85: the web and the knots, which the slant would comb into fibres, go over to their mean, and the tile's clouds on upright sheets three kiloparsecs apart (`standing`), as tall as they are wide, break the lanes up instead. A sheet is read where the ray goes through it: at each step a thread repeats as a ripple, summed along the ray it is lost.
  - `upright`, 86.5 to 88.7: the sheets alone, where no arm can be told from another. The higher over the plane the fewer and the wider their threads.
  - Seen from afar the last two take the slant of the whole galaxy (`slant`), from close by the ray's own: ray by ray a far galaxy's back half would go over before its front one, a seam across it.
- **From within the disc** every ray meets the plane at the camera, at one thread of the tile and one place of the map. So a ray that meets it nearer than the sheet is high takes the finer gas at its mean (`seen`) and reads the map at each step (`stepped`), a low one shows no grain there, or one point is drawn out into a stripe down the sky, and the upright sheets are the gas to look at, out to some twenty degrees off the plane (`inside`).
- **The plane from the side** is no ruled line. A cluster stands before the dust or behind it by its own draw, so no even row of them runs along the plane, and the sheet itself, with the wave and Raggedness, bends past 6 kiloparsecs, up on one side and down on the other.
- **The grain** is the young stars too many to draw one by one, read at the scale a texel is a pixel at, two scales at once, so it does not grow as the camera nears; the disc's old stars show little of theirs, least round the middle. From low the tile is pressed by powers of two along the ray, or its points lie as dashes.
- **The halo's grain** is a share of the halo's own light (`olds`) in its own colour at every angle, on the plane through the middle that faces the camera: `HALO_GRAIN` of it, less as a pixel grows wider than `STAR_APART`, none from within 12 kiloparsecs, where its stars stand on no plane. It is read off another place of the tile than the disc's, or each star stands twice.
- **Dust turns brown** as in a telescope's picture (Dust Reddening): Hubble's F814W, F555W and F435W stand farther apart than the eye's three, and 0 is the eye's.

Changes with it: the third tile's web (r) and patches (b) are read by `fineOver`, `standing` and the stars' cloud quads, its knots (g) by the first two, its grain (a) by `grain`.

Checked: no law holds it. **A change of these shaders is looked at over the whole turn**, a still a degree of `cameraPitch` from 0 to 90 at two distances, and in a film of the turn: stills at the photographs' angles alone let by a galaxy that became another between 83 and 85. The change from frame to frame, with the picture's own shift taken off, has no peak between 72 degrees and 88.

`scripts/photo_match.mjs score` against photographs (not in the repository) of NGC 6744, M74 and NGC 891, framed as `.claude/skills/space-scene/references/knobs/galaxy.md` says ("A telescope's photograph"), reads 0.11 to 0.15; 0 is the same picture, and M101 stands 0.25 from M74.

## Its middle lights the dust, and dust stands between

The light of Core, and a flash's front, goes out by the inverse square and is dimmed by the dust it has met. A ray from the middle climbs evenly, so that depth is known by the way round, the slope and the radius: the shade adds the rings up for sixteen slopes, and `shaded` reads it on any step.

- **Visible light stays in**: along the plane the depth to the Sun's distance is 29 on average and 16 to 50 by the way round, where the Milky Way's own is 28 (30 magnitudes), so an active nucleus lights the inner disc and the gas above the plane.
- **The front is a hard X-ray's** by Front Dimming's default, 0.6% of that depth, and crosses the disc, as the echoes seen in the clouds round Sagittarius A* do.
- The gas a front lights shines by the square of its density, as gas that recombines does; its colour is Light Color (`colorLight`).

Checked: `scripts/laws/galaxy.mjs` holds the depth `shaded` gives against the disc's own density summed along the way, at every slope, radius and Thickness, within 0.03 of the light.
