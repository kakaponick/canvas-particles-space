# A spiral galaxy

A body of the scene at the main hole's place, or off it by Across, Down and Away, the Milky Way by its defaults: stars, gas and dust in closed form, lengths in kiloparsecs (Across, Down and Away are set in thousands of light years), times in millions of years. `src/lib/galaxy.ts` lays a frame's numbers (`layGalaxy`), `galaxy_shaders.ts` holds the programs, `galaxy_pass.ts` draws them. The header of `galaxy.ts` lists its simplifications.

## Its passes hand the composite one layer

- **The tiles** hold the gas's turbulence, two repeating patterns laid for a seed, a Roughness and a Filaments: the nebula's law (scene/sky.md, "The nebula"), but a layer finer than the disc is thick is weaker by a further root of a half, since a column holds many of its clouds and their swings cancel.
- **The map** is the disc from above in rings: the dust's depth over a place, its young light, where new stars light their gas, how high the sheet of gas stands.
- **The shade** is the dust between the middle and each place ("Its middle lights the dust").
- **The march** follows each pixel's ray: the bulge, the bar and the halo are Gaussians and the layers sech², whose light over a step is exact, so its steps follow the dust alone.
- **The stars** are quads by families of 32 (a cluster's glow, two clouds of hydrogen, the cluster's stars, the field's blue and red giants), lit by the square of the distance.
- **The join** puts the light on the screen's scale by its arc sine (Range), lets what outshines white eight times over through as it is for the bloom, and lays the field's trails over it.

The composite reads the join's layer in the trails' stead (`galaxy.point`), so the galaxy takes no sampler of its sixteen and the lens bends it; the layer's alpha is the share of the sky's light its dust lets by (`skyThrough`). The camera falling into the hole reads no alpha.

Reads: `GALAXY_COPIES`, the settings taken as they are; the camera's pose, which `layGalaxyView` turns into the galaxy's frame, its x along the bar and turning with the arms.

Changes with it: a setting the programs read joins `GALAXY_COPIES`, a row of `GALAXY_ROWS` and `send`; one the map is laid from is also written to `moved` in `layMap`, with `mapKey` and `moved` made one longer (a typed array drops a write past its end), or a frame shows the old map.

Checked: `scripts/laws/galaxy.mjs` holds the size, the middle's place and the plane on the screen, and which setting lays which texture.

Gated: at Brightness 0 `layGalaxy` returns after its clock and the pass draws nothing; its textures are made by the first frame that shows a galaxy: 171 MB of tiles and map, 2 MB of shade, two layers of half floats as large as the picture.

## Its arms are a wave the matter passes through

Matter turns at 220 km/s at every radius past the core (`galaxyTurning`), the arms as one with the matter at 8.5 kpc. The gas meets the wave's crest and is pressed into a lane; the young stars light the arm past it.

- **Clouds never wind up**: a pattern the disc carries (`carried`) is born even, sheared as it ages and gone, two generations half a life apart shown at once.
- A star's place is worked out from the clock, so a galaxy at a clock is the same whichever way it was reached.
- Dust reaches 1.4 times as far out as young stars (Xilouris and others 1999), so edge on it stands before them.

Changes with it: `turning` in the shaders and `galaxyTurning` say one law, the mirror row `galaxyTurning`.

## The heights are nature's, the steps follow them

The old stars, the thick disc, the young stars, the sheet of dust and the gas blown off it are each a layer of its own height (the constants of `FRAME_GLSL`, with their source), all times Thickness.

- A step is a share of the height it starts from, no longer along the disc than `ALONG`, and near the camera a share of the way from it: a camera inside the disc sees no stripe of its steps.
- The map is read along a strip as long as the step (anisotropic), the gas blown off as wide as it stands high: read sharp, it stands as columns.
- From some 65 degrees off the pole the blown-off gas is cut into clouds and threads over two upright planes (`raised`), each shifted along by the sheet's height: planes running straight on draw spokes round the middle.

Checked: no law holds the steps; an edge-on still enlarged round the plane shows a layer's cut, a step's stripe or a wrong dimming as a line.

## Its middle lights the dust, and dust stands between

The light of Core, and a flash's front, goes out by the inverse square and is dimmed by the dust it has met. A ray from the middle climbs evenly, so that depth is known by the way round, the slope and the radius: the shade adds the rings up for sixteen slopes, and `shaded` reads it on any step.

- **Visible light stays in**: along the plane the depth to the Sun's distance is 24 on average and 13 to 42 by the way round, where the Milky Way's own is 28 (30 magnitudes), so an active nucleus lights the inner disc and the gas above the plane.
- **The front is a hard X-ray's** by Front Dimming's default, 0.6% of that depth, and crosses the disc, as the echoes seen in the clouds round Sagittarius A* do.
- The gas a front lights shines by the square of its density, as gas that recombines does; its colour is Light Color (`colorLight`).

Checked: `scripts/laws/galaxy.mjs` holds the depth `shaded` gives against the disc's own density summed along the way, at every slope, radius and Thickness, within 0.03 of the light.
