# The scene's places and sky

The holes, the pair's centre, the blast and a swallowed star's flare are places of the scene: `advance` projects each (`look`), draws the holes at their apparent size (`holeScale`), and whatever is laid on the screen reads where they are seen.

- Two holes at different depths are seen through each other (`u_pairDepth`, `companionMoved`): the nearer bends the farther's light, and its shadow hides the farther's ring.
- Spin Tilt and Spin Axis are as the camera straight on (Orbit Angle and Elevation 0) sees them, so the axis stands in the scene: the shadow, the lens and the ring see it turned by the camera; the particles and the orbiting stars feel it as it stands.
- The orbiting stars and the flows are places of the scene that their vertex shaders turn with the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`).
- The sky is read where the bent ray points, through the camera's turn (`u_turnRight`, `u_turnDown`, `u_turnAhead`): the stars on a sphere round the camera (`sphereStar`), even in every direction, the nebula in its maps (`nebulaLight`, "The nebula"), the Lensed Grid on a box's faces (`skyFace`). The particles' tint takes the line of flight from the same turn (`u_flight`).
- The sheet is a surface of the scene, the main hole's equator (`equator` in `advance`) lifted along the way it faces by the well's depth, so the well's bottom stands at the hole, seen through the camera's own pose as the particles are (`laySheet`), from any side and distance.

## The bright stars

A few far brighter stars among the background ones (`brightStars`, Bright Stars above 0), each as a telescope photographs it (`telescopeStar`): a point, the light the mirror scatters round it, and the cross its spider's vanes throw.

- One stands to a cell of the sky's cube six Star Spacings wide (`cubeCell`), two thirds of that at the cube's corners, and past an edge of a face a pixel reads the next face's cells. It reads the nine cells round it, so at Sky Size 0 a glow and a cross are gone 4 Spacings from their star. With Ghost above 0 it reads up to three cells each way (`BRIGHT_RINGS`), of them those a star that shines there or throws its ghost there may stand in, and a ghost fades out 10.7 to 11.9 Spacings from its star, whatever Ghost Size and Ghost Offset ask.
- Their light is spread as nature counts stars: ten times fainter, some ten times as many.
- The glow falls as the cube of the way out and the cross as its square, so the cross shows as far out as the root of the star's light and the glow as its cube root: the brighter a star, the more it is its cross.
- A bright star's ghost (`starGhost`, Ghost above 0) is the light its detector throws back and a filter returns out of focus: the telescope's mouth, a disc of Ghost Size with a ring at its rim and one round the second mirror's shadow, Ghost of the star's light spread over it. It stands off the star the way the star stands off the middle of the frame, by Ghost Offset of that way, so a program that draws stars by `telescopeStar` sets `frameAt`, where its pixel is from the frame's middle, before the first.
- None is drawn by the falling camera, where a star is a point off a ray it works out itself, nor where the lens bends a ray 90 degrees or more off the camera's axis (`lensBehind`).

Gated: by `u_starBright`, inside the background stars' own gate.

Checked: by eye, no script.

## The nebula

Clouds of turbulent gas and dust in two shells of space round the camera, lit by hot stars inside them (`nebula.ts`), each shell marched once along every direction of the sky into a cube map (`nebula_map.ts`), which the composite reads where the bent ray comes from.

- **The gas** is lognormal: the logarithm of its density a Gaussian field of width sqrt(ln(1 + 0.4² M²)) at Turbulence M, each halving of size keeping Roughness of the contrast (Kolmogorov's 2^(-1/3)), Filaments of it folded into the sheets shocks leave. It gathers round the stars, which blow hollows in it.
- **A star's light** is spent on the recombinations it meets, n² r² along each way, so it ends at Strömgren's sphere in even gas and at a clump's near side where one stands: a bright rim, and a dark shadow behind. Hydrogen glows as far as it goes, oxygen as far as its hard photons do. Where it ends each way is a map of the star's own, a layer of an array.
- **Dust** goes with the gas. It scatters the stars' light forward (Henyey and Greenstein, g 0.54) and dims what lies behind by the Milky Way's extinction curve at R_V 3.1 (`dustDims`): each of the maps' lights at its own wavelength, and the stars, the web and the plasma in the screen's three colours (`skyThrough`), so they redden before they go out.
- **A map's texel** holds hydrogen's light, oxygen's, the scattered starlight with the lighting stars in it, and the dust's depth. Colours and Brightness are laid over it by the composite, so they move no map. The card reads it along up to `STRIP_READS` places, since a bent ray's pixel takes in a strip of the sky, long and thin.
- **The far shell** holds the same gas Depth times as far: its clouds look that much smaller and turn past that much slower, behind the near shell's dust. Drift turns each shell about one axis (`nebulaDrifted`, whose comment gives the simplification's three facts).
- **Sizes are angles**: a frame's long side is 90 degrees whatever its pixels, so a small still shows the film's sky.
- A blast's light front lights the dust as it passes (Blast Flash), as it flares the stars. The stars of the scene do not: the nebula lies light-years behind them.

Reads: the settings of `NEBULA_LAID` alone lay the maps, so a frame lays none unless one of them moves: whole in a frame drawn whole, in three finenesses over some two hundred frames on the page (`STAGES`). The composite reads the two cubes, the shells' turns and the three colours.

Changes with it: a number the maps are laid from joins `NEBULA_LAID` and a row of `NEBULA_ROWS`; one the composite lays over them a row of `SKY_ROWS`. The variant with every part reads 16 samplers with the two cubes and leaves out a planet's map (`NO_PLANET`).

Checked: `scripts/laws/nebula.mjs` holds the extinction against its paper, the gas's width, a star's reach against Strömgren's sphere and behind a clump, the stars a ray meets against the loops' room, the drift at any frame rate, the dimming of what lies behind, and that no frame lays a map but one whose settings moved.

Gated: by `u_nebula`; the maps, 128 MB, are made by the first frame that shows a nebula.

## The cosmic web

A block of the composite gated by `u_web`, before the Lensed Grid, drawn flat round the sky's centre and read where the bent ray lands, as the stars are, so the holes' lenses bend it (`cosmicWeb`).

- Its voids are the cells of a Voronoi foam (`webFoam`, F1 to F3 of a 3×3 search) under a foam Supercluster Size times larger for the superclusters (`webDensity`, `u_cosmicWebSuper`), mixed by `u_webMix` (places filled, the clusters' and voids' density, the superclusters' contrast).
- Its galaxies are points at fixed places on two levels, each a share of the gap between places (`u_webShape_size`) drawn at least 0.7 px with its light kept, so a void ten times smaller draws the same light per area and a pull back through it keeps its brightness.
- Places a few pixels apart give way to the light they share and voids a few pixels across to one even glow, which bounds its cost at large scales.
- `u_webHole` clears the middle for a map a film lays over it, gated inside the block.
- While the plasma stands round it, the web is seen as it stood when its light left (`webSeen`): nothing behind
  the plasma's wall (`plasmaCover`, the plasma's own edge), and inside it its light times the share of today's
  stars made by then. A point a share of the way out to the wall is seen that share of the way light has come
  since the plasma let its light go, the map's lengths being distances as they are today; Seen At is the
  universe's age at the middle.

Reads: the plasma's wall (`u_plasmaShape_radius`) and the share of today's stars at sixteen even steps of the
way out (`u_webStarsA` to `D`), which `advance` works out with `fillWebStars` (`cosmic_clock.ts`: Friedmann's
clock with Planck's numbers in `units.ts`, Madau and Dickinson's history of star formation) when Seen At moves.

Changes with it: a law of the universe's clock goes into `cosmic_clock.ts`; a film that runs the clock moves
Seen At with Last Scattering, keeping its own sum for its words.

Checked: `scripts/laws/sky.mjs` holds the clock against a sum of its own over the log of the scale factor and
Planck's age, the stars against Madau and Dickinson's shares, and the composite's `webSeen` run in Node within
0.01 of today's stars at every depth and age, none past the wall.

Gated: inside the web's block, by `u_plasma`; the web's sixteen numbers are sent while both are on.

## The primordial plasma

A block of the composite gated by `u_plasma`, after the cosmic web and round the same centre (`primordialPlasma`): nothing inside its wall, the surface of last scattering, and past it plasma heating from `u_plasmaColor` to `u_plasmaHot` and brightening over `u_plasmaShape_depth` out to the Big Bang's horizon, mottled by three octaves of `valueNoise3` stirring at `u_plasmaBoil` on the scene's clock.

- At a radius of 0 it fills the frame, hottest everywhere.
- Nothing is seen through it: the cosmic web is drawn inside its wall alone ("The cosmic web").
- It is what lies past the observable universe's galaxies, looking further being looking back, so a film that reaches that scale draws it, never a black beyond.
