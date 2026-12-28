# The scene's places and sky

The holes, the pair's centre, the blast and a swallowed star's flare are places of the scene: `advance` projects each (`look`), draws the holes at their apparent size (`holeScale`), and whatever is laid on the screen reads where they are seen.

- Two holes are seen through each other: the light is followed round both ([pair_light.md](pair_light.md)), and the nearer one's shadow hides the farther's ring (`u_pairDepth`).
- Spin Tilt and Spin Axis are as the camera straight on (Orbit Angle and Elevation 0) sees them, so the axis stands in the scene: the shadow, the lens and the ring see it turned by the camera; the particles and the orbiting stars feel it as it stands.
- The orbiting stars and the flows are places of the scene that their vertex shaders turn with the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`).
- The sky is read where the bent ray points, through the camera's turn (`u_turnRight`, `u_turnDown`, `u_turnAhead`): the stars on a sphere round the camera (`sphereStar`), even in every direction, the nebula in its maps (`nebulaLight`, "The nebula"), the Lensed Grid on a box's faces (`skyFace`). The particles' tint takes the line of flight from the same turn (`u_flight`).
- The sheet is a surface of the scene, the main hole's equator (`equator` in `advance`) lifted along the way it faces by the well's depth, so the well's bottom stands at the hole, seen through the camera's own pose as the particles are (`laySheet`), from any side and distance.
- The eye's few far brighter stars (`brightStars`), one to a cube's cell six Star Spacings wide, are a point and a glow, gone 4 Spacings from the star at Sky Size 0, the ghost 10.7 to 11.9 (`BRIGHT_RINGS`). Gated: by `u_starBright`.

## The photographed sky

Through Hubble, Webb or a telescope on the ground (Telescope, `starTelescope`) `photographedSky` stands in the stead of the eye's stars.

- **A star's light is told by its rank**: Star Count of them a megapixel burn a point white, and N brighter than a light goes as that light to the power −Steepness, so one law runs from a deep field to a star cloud, whose faintest are the grain. The first Giants a megapixel share one light, Giants' Light times the law's.
- **A program of its own**: the photographed sky's text stands only in the composite's variants with `TELESCOPE_VARIANT`, in the eye's stars' stead. In the text every scene runs it took Direct3D's compiler ten times as long. Its loops' lengths are numbers the compiler is not told, or it writes them out.
- **Five levels of cells** on the faces of a cube round the camera (`cubePlace`, `cubeCell`, `cubeWay`), each four times as wide as the last, hold the ranks a star to such a cell stands for. A pixel reads those of the nine cells round it whose star may shine there, past a cube's edge the next face's; a star's light ends inside them, so no star is cut.
- **A faint star is laid as a point where it is found, a bright one drawn whole after all the cells are read**, from a list, two arrays of eight, filled from the widest level: a ninth star at a pixel is not drawn. Why, and its cost: `docs/composite_cost.md`, "What sets it".
- **No grid shows**: a star stands anywhere in its cell, 0.45 of the cells hold one, and the cell's whole numbers are mixed before the hash (`hash33`). They are whole so that every card adds them exactly: mixed by fractions, another card's rounding draws another sky. The number across the face is whole too, by its sign (`cubeHome`): the pixel's own place times the count of cells rounds one way at a pixel and another at the next under Direct3D, and a star is drawn in stripes that crawl as the camera sways.
- **Clumps** move the light of the three finest levels by a lognormal field, which under this law is the same as moving their count: four octaves, from a slope over three Clump Sizes to knots a tenth of one. The wide levels' cells gather by threes, giants stand in twos and threes, and Haze is thicker where the crowd is.
- **A star with another beside it** (Pairs): the second's mass is any share of the first's and its light goes as the 3.5th power of it, so few pairs are near equals.
- **Far galaxies** are a share (Galaxies) of the points of the second and third levels, discs turned and tilted anyhow, brightest in their middles.
- **Heat** gives the color (`starTint`): a black body through Hubble's filters F814W, F555W and F435W against the star shown white, each ratio to the power Color Depth, with titanium oxide's bands below 3 800 K. The faint are near one heat; the bright spread both ways, giants and hot stars. The sky draws it by `photoTint`, a line in 1/T through 3 800 and 15 000 K: within 16% of `starTint`'s light from 2 600 to 40 000 K at Color Depth 1, 2.5 times off at 6; the law costs six exponents a star.
- **Even Sky** at 1 holds as many stars to a patch of sky, nature's, so a wide frame, which spreads its corners' sky over more pixels, thins there; at 0 as many to a patch of the frame.
- **Heat map** (Color Map) lays the light's logarithm through black, red, yellow and white, one infrared filter's photograph.

Changes with it: a setting it reads is a key of `SKY_SENT`. The falling camera draws it along its own rays, each star's color a black body's of its heat seen at g T (`photoTint`).

Gated: by `u_starTelescope`, inside the background stars' own gate, and by the variant; a level whose brightest star would not show is not read. While that variant compiles the frame keeps the telescope's sky with fewer parts, if such a variant is compiled, else the eye's (`TELESCOPE_FALLBACK`).

## The telescope's star

`telescopeStar(off, tint, flux)` draws one star as the telescope does, and with `telescopeReach` and `starTint` is `TELESCOPE_GLSL`, for another program to join (none does yet), which declares `TELESCOPE_READS` and `u_starLook_radiusSq` and sets `starOwn` before each star.

- **The shape is the telescope's**, so how far it shows goes by the star's light: a faint star is a point and a bright one throws rays.
- **Each star has a little of its own** (`starOwn`, three draws off its seed, set before each star): how strong its rays are and how unlike their arms, where their beads stand, how full its glow. Drawn alike, the stars of a field are told from a photograph's at a glance.
- **Scattered light spreads by the wavelength and is as much fainter**, and the point is one width in every color: a star's whole light keeps its tint. `TELESCOPE_SPREAD` is that light for a faint star, by the telescope.
- **The glow fills to a level its color still shows at**, as a photograph's stretch leaves it: a bright star is a white point in a colored disc whose edge goes by the logarithm of its light, a middling one a hard point with hardly any. Under the heat map, which stretches by itself, it does not.
- **Needles** (`starNeedles`) are the fine rays a bright star's scattered light stands in, whatever the telescope.
- **The ghost** (`starGhost`, Ghost above 0) is the light the detector throws back and a filter returns out of focus: the telescope's mouth, a disc of Ghost Size with a ring at its rim and one round the second mirror's shadow, Ghost of the star's light spread over it. It stands off the star the way the star stands off the middle of the frame, by Ghost Offset of that way, so a program that draws stars sets `frameAt`, where its pixel is from the frame's middle, before the first.
- Rays fall as the cube of the way out, read off the photographs of M24 and of Webb's alignment star. Hubble throws four; Webb six in threads and beads, two short ones off a strut and six spots round the point. The ground has the air's wide disc and a halo falling as the square; Star Spikes 0 is a telescope of lenses. The eye has a point and a glow.

Changes with it: a new shape moves `faintStar`, `laid` and `photoTail`, which draw and end the same star in the photographed sky, and `telescopeReach` and `TELESCOPE_SPREAD` for a program that joins the text. Titanium oxide's bands stand in `starTint` and `photoTint` both.

Checked, with the photographed sky: `scripts/photo_match.mjs score` against photographs of M24, 0.095, and 47 Tucanae, 0.121; Webb's alignment star by eye.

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

Changes with it: a number the maps are laid from joins `NEBULA_LAID` and a row of `NEBULA_ROWS`; one the composite lays over them a row of `SKY_ROWS`. The variant with every part reads the 16 samplers a shader may, the two cubes among them: a map more takes one of them out, and `lab.mjs shaders` fails where a program reads a seventeenth.

Checked: `scripts/laws/nebula.mjs` holds the extinction against its paper, the gas's width, a star's reach against Strömgren's sphere and behind a clump, the stars a ray meets against the loops' room, the drift at any frame rate, the dimming of what lies behind, and that no frame lays a map but one whose settings moved.

Gated: by `u_nebula`; the maps, 128 MB, are made by the first frame that shows a nebula.

## The cosmic web

A block of the composite gated by `u_web`, before the Lensed Grid, drawn flat round the sky's centre and read where the bent ray lands, as the stars are, so the holes' lenses bend it (`cosmicWeb`).

- Its voids are the cells of a Voronoi foam (`webFoam`, F1 to F3 of a 3×3 search) under a foam Supercluster Size times larger for the superclusters (`webDensity`, `u_cosmicWebSuper`), mixed by `u_webMix` (places filled, the clusters' and voids' density, the superclusters' contrast).
- Its galaxies are points at fixed places on two levels, each a share of the gap between places (`u_webShape_size`) drawn at least 0.7 px with its light kept, so a void ten times smaller draws the same light per area and a pull back through it keeps its brightness.
- Places a few pixels apart give way to the light they share and voids a few pixels across to one even glow (`webMean`, the foam's mean density by Filament Width), which bounds its cost at large scales.
- A place dense enough for several galaxies (Fill times the density over 1, as in a rich cluster) is drawn as one with the light of them all: no way of drawing it saturates alone.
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
0.01 of today's stars at every depth and age, none past the wall; and `cosmicWeb`'s light per area, the same within 4% as
galaxies, as the light they share and as one even glow, at the ends of Fill and Cluster Light and at a wide filament.

Gated: inside the web's block, by `u_plasma`; the web's sixteen numbers are sent while both are on.

## The primordial plasma

A block of the composite gated by `u_plasma`, after the cosmic web and round the same centre (`primordialPlasma`): nothing inside its wall, the surface of last scattering, and past it plasma heating from `u_plasmaColor` to `u_plasmaHot` and brightening over `u_plasmaShape_depth` out to the Big Bang's horizon, mottled by three octaves of `valueNoise3` stirring at `u_plasmaBoil` on the scene's clock.

- At a radius of 0 it fills the frame, hottest everywhere.
- Nothing is seen through it: the cosmic web is drawn inside its wall alone ("The cosmic web").
- It is what lies past the observable universe's galaxies, looking further being looking back, so a film that reaches that scale draws it, never a black beyond.
