# A spiral galaxy

A body of the scene at the main hole's place, or off it by Across, Down and Away, the Milky Way by its defaults: stars, gas and dust in closed form, lengths in kiloparsecs (Across, Down and Away are set in thousands of light years), times in millions of years. `src/lib/galaxy.ts` lays a frame's numbers (`layGalaxy`), `galaxy_shaders.ts` holds the programs, `galaxy_pass.ts` draws them. The header of `galaxy.ts` lists its simplifications.

## Its passes hand the composite one layer

- **The tiles** hold the gas's turbulence, three repeating patterns laid for a seed, a Roughness and a Filaments: the nebula's law (scene/sky.md, "The nebula"), but a layer finer than the disc is thick is weaker by a further root of a half, since a column holds many of its clouds and their swings cancel. The first two are that law's. The third, the gas finer than the map holds ("Its gas is read at the pixel"), is drawn to photographs: Roughness moves its web alone, Turbulence and Filaments nothing of it.
- **The map** is the disc from above in rings: the dust's depth over a place, its young light, where new stars light their gas, how high the sheet of gas stands.
- **The shade** is the dust between the middle and each place ("Its middle lights the dust").
- **The march** follows each pixel's ray and leaves where its dust lies: the bulge, the bar and the halo are Gaussians and the layers sech², whose light over a step is exact, so its steps follow the dust alone.
- **The stars** are quads by families of `GALAXY_FAMILY` (a cluster's glow, two clouds of hydrogen, the cluster's stars, the field's blue giants), lit by the square of the distance. Two clusters of three stand by fours in a complex.
- **The crowd** is every other star that shows ("Every star has a place in space").
- **The join** puts the light on the screen's scale by its arc sine (Range), whitens what comes near the scale's top as a full plate does, lets what outshines white eight times over through as it is for the bloom, and lays the field's trails over it.

Where it lies: [bodies.md](bodies.md), "A galaxy and a cluster are parted by what stands at the centre".

Reads: `GALAXY_COPIES`, the settings taken as they are; the camera's pose, which `layGalaxyView` turns into the galaxy's frame, its x along the bar and turning with the arms.

Changes with it: a setting the programs read joins `GALAXY_COPIES`, a row of `GALAXY_ROWS` and `send`; one the map is laid from is also written to `moved` in `layMap`, with `mapKey` and `moved` made one longer (a typed array drops a write past its end), or a frame shows the old map.

Checked: `scripts/laws/galaxy.mjs` holds the size, the middle's place and the plane on the screen, and which setting lays which texture.

Gated: at Brightness 0 `layGalaxy` returns after its clock and the pass draws nothing; its textures are made by the first frame that shows a galaxy: 213 MB of tiles and map, 2 MB of shade, three layers of half floats as large as the picture.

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

## Every star has a place in space

No grain is painted on a plane: what is seen of a galaxy's stars is the stars themselves, each at a place of its own in the disc, the bar, the bulge and the halo (`galaxy_crowd.ts`; its header gives the simplifications). So they part by their depth as the camera moves, and a zoom finds fainter ones between them.

- **How many shine how bright is counted**: old stars by the giants' branch up to 1 000 Suns (`GIANT`), young ones by the upper main sequence, under those of the families. Star Light makes each brighter and as many fewer; the grain of a galaxy seen whole is then nature's, a few hundredths, and stands out as a pixel comes down to some 10 parsecs.
- **Light is kept.** A star of light x gives 1 - least / x of itself, where `least` is what one must have to show there, and the rays leave out just that (`drawnShare`). `least` is a function of the place alone (distance, and `crowdGlow` of how far off the middle its line passes), so the rays and the stars agree and none comes or goes at once.
- **A frame's list is made of cells**, pieces of rings about an axis. A cell holds `CELL_STARS`, the next in brightness after those of the cell it is half of; `lay` finds the widest even ones in view (`seed`), takes from them the `least` that deals out some `DEALT_MOST` stars, and writes these and the halves of those cells where fainter ones show (`deal`): one walk, so nothing is laid twice. A star's name is its cell and its rank there. What a cell is hangs on the galaxy's shape alone, so the cells are kept from frame to frame.
- **The card does the choosing**: dealing a star out costs it next to nothing, a cell costs the main thread, so cells are wide and nine stars in ten of a list show nowhere.
- **A star stands where light is**: dealt evenly in its cell, it is kept as often as the density there against the cell's most (`crowdDensity`; the young ones by the map).
- **They move**: a ring of the disc by the disc's speed; the bulge and the halo as three crowds round axes square to each other, which spreads their speeds by 110 km/s along any line and leaves the bulge its slow turn.

Changes with it: a light of the march's old stars is a row of `MIDDLE_LIGHTS` or `DISC_LAYERS`, which both read; what a cell is worked out from joins `layRoots`, and what the list hangs on `moved`.

Checked: `scripts/laws/galaxy.mjs` holds the stars' light on the picture against what the rays leave to them, from afar, near and within; the mirror rows `crowdDensity` and `crowdGlow` the two texts.

Gated: with Star Count or Star Light 0 nothing is listed and the rays keep all the light.

## Dust hides what stands behind it

A star is dimmed by the dust the ray to it met before it, and by none past it: the march writes where along each ray its dust comes to a depth of 0.25, 1 and 3 or ends, and how deep all of it is (`dusts`), and the programs of the stars read it at the star's pixel (`dustTo`). So along the plane, where the depth is some tens, only the stars before the lane are seen, and no star shines through the disc. A new light drawn over the march reads it too.

## Its gas is read at the pixel

The map holds 15 parsecs a texel at the Sun's distance, a photograph's threads are finer. So a ray reads the third tile where it goes through the plane (`fineOver`, up to 88.7 degrees off the pole) and, from 65, on upright sheets at each step (`standing`). It reads the map at that one place up to 72 degrees, lower at each step. Each of the tile's channels is told against its mean, its top mip: the dust, the young light and the hydrogen keep the map's amounts, and a far galaxy its look.

- **Nothing is like its neighbour**, which is what tells a photograph from a drawing: a stretch of dust is thin threads or soft billows, deep or a haze, and a thread thins and breaks along its way; a knot of hydrogen, a cluster and a star each draw a size, a light, a shape and a colour of their own, few great and many small.
- **The dust** stands at three sizes, each on the one before.
  - Lanes: ridges along the arms' own spirals, bent by noise as wide against the radius everywhere, a quarter of a turn long.
  - Feathers: ridges across the arm, along a spiral far more open, `FEATHERS` to a turn, where the wave has gathered gas (`held`: the map's dust against the disc's own).
  - A web (ridged noise, each finer fold let in where the wider one stood high, so a thread grows branches), carried and sheared as the map's gas is; between the arms it is all but even.
  - Within a kiloparsec or two of the middle two or three soft bands wind in and nothing finer: the disc's turn has smeared it.
  - A column hides no more than its clouds cover (`CLOUDS`), so the thickest lane is brown, not black; where that cap is reached everywhere (thick dust all over a disc) its lanes sink into it.
- **The hydrogen** is knots: a heart, white with its stars, and a broken shell about it, whose light goes by the square of the density, in heaps with gaps between them, half at the crest, half all along the arm. Those the rays draw stand still in the wave's frame for their 14 million years and blow away the dust round them; the clusters and clouds drawn as quads go round with the matter.
- **One gas at every angle**: the arms and the lanes seen low are the plane's own, pressed together, until the upright sheets take their place at the edge. Three weights lead there, each none at its first angle off the pole and whole from its second to 90.
  - `apart`, 72 to 81 degrees off the pole: the finer gas is evened along the ray over the layer's height, or eight pixels of it where a near camera sees more, and a lane or a feather is no narrower than that; read sharp, they lie as straight hairs.
  - `combed`, 65 to 84: the web and the knots, which the slant would comb into fibres, go most of the way to their mean, the gas is evened over the whole height at any distance, and the tile's clouds on upright sheets three kiloparsecs apart (`standing`), as tall as they are wide, break the lanes up instead. A sheet is read where the ray goes through it: at each step a thread repeats as a ripple, summed along the ray it is lost.
  - `upright`, 86.5 to 88.7: the sheets take the place of the plane's gas, where no arm can be told from another. The higher over the plane the fewer and the wider their threads.
  - `apart` goes by the ray's own slant, the other two by `slant`: the ray's within 20 kiloparsecs of the middle, the whole galaxy's past 50, mixed between. Ray by ray a far galaxy's back half would go over before its front one, a seam across it.
- **What is blown off the plane has clouds of its own** (`lofts`), read where the ray passes `LOFT` over the plane and under it, so they slide against the plane's lanes as the camera turns, and the disc shows its depth.
- **From within the disc** every ray meets the plane at the camera, at one thread of the tile and one place of the map. So a ray that meets it nearer than the sheet is high takes the finer gas at its mean (`seen`) and reads the map at each step (`stepped`), and the upright sheets are the gas to look at, out to some twenty degrees off the plane (`inside`).
- **The plane from the side** is no ruled line. The sheet itself, with the wave and Raggedness, bends past 6 kiloparsecs, up on one side and down on the other.
- **Dust turns brown** as in a telescope's picture (Dust Reddening): Hubble's F814W, F555W and F435W stand farther apart than the eye's three, and 0 is the eye's.

Changes with it: the third tile's web (r) and patches (b) are read by `fineOver`, `standing` and the stars' cloud quads, its knots (g) by the first two.

Checked: no law holds it. **A change of these shaders is looked at over the whole turn at three distances, and from within**; stills at the photographs' angles miss every hand-over between them.
- The turn: a still a degree of `cameraPitch` from 0 to 90 and a film of 60 to 90, at `galaxySize` 16, 80 and 140. They stand 166, 33 and 19 kiloparsecs off, past `slant`'s hand-over, in it and within it; `cameraZoom` moves no camera.
- From within: from the Sun's place (knobs/galaxy.md, "Out of it") ahead, to both sides, back and straight up, and with `galaxyAway` 0.3, 1.6 and 6.5, which is 0.1, 0.5 and 2 kiloparsecs over the plane.
- The film's change from frame to frame, the picture's own shift taken off, is to have no peak between 72 degrees and 88. From within 20 kiloparsecs the near ground outruns a search of 6 pixels at 7.5 degrees a second and reads as a peak: there the turn is taken at one. No script measures it yet (friction/checking.md, "A body looked at over its whole turn").

`scripts/photo_match.mjs score` against photographs (not in the repository) of NGC 6744, M74 and NGC 891, framed as `.claude/skills/space-scene/references/knobs/galaxy.md` says ("A telescope's photograph"), reads 0.11 to 0.18, and says nothing of the angles between 50 and 89.5, where none of the three stands; 0 is the same picture, and M101 stands 0.25 from M74.

## Its middle lights the dust, and dust stands between

The light of Core, and a flash's front, goes out by the inverse square and is dimmed by the dust it has met. A ray from the middle climbs evenly, so that depth is known by the way round, the slope and the radius: the shade adds the rings up for sixteen slopes, and `shaded` reads it on any step.

- **Visible light stays in**: along the plane the depth to the Sun's distance is 29 on average and 16 to 50 by the way round, where the Milky Way's own is 28 (30 magnitudes), so an active nucleus lights the inner disc and the gas above the plane.
- **The front is a hard X-ray's** by Front Dimming's default, 0.6% of that depth, and crosses the disc, as the echoes seen in the clouds round Sagittarius A* do.
- The gas a front lights shines by the square of its density, as gas that recombines does; its colour is Light Color (`colorLight`).

Checked: `scripts/laws/galaxy.mjs` holds the depth `shaded` gives against the disc's own density summed along the way, at every slope, radius and Thickness, within 0.03 of the light.
