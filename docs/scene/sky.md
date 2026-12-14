# 3D's places and sky

The holes, the pair's centre, the blast and a swallowed star's flare are places of the scene: `advance` projects each (`look`), draws the holes at their apparent size (`holeScale`), and whatever is laid on the screen reads where they are seen.

- Two holes at different depths are seen through each other (`u_pairDepth`, `companionMoved`): the nearer bends the farther's light, and its shadow hides the farther's ring.
- Spin Tilt and Spin Axis are seen straight on, so in 3D the axis stands in the scene: the shadow, the lens and the ring see it turned by the camera; the particles and the orbiting stars feel it as it stands.
- The orbiting stars and the flows are places of the scene that their vertex shaders turn with the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`).
- The sky is read where the bent ray points, through the camera's turn (`u_turnRight`, `u_turnDown`, `u_turnAhead`; none with 3D off): the stars and the nebula on a sphere round the camera (`sphereStar`, `nebulaSphere`), even in every direction, the Lensed Grid on a box's faces (`skyFace`). The particles' tint takes the line of flight from the same turn (`u_flight`).
- The sheet is a surface of the scene, the main hole's equator (`equator` in `advance`) lifted along the way it faces by the well's depth, so the well's bottom stands at the hole, seen through the camera's own pose as the particles are (`laySheet`), from any side and distance. With 3D off it is seen through the camera at rest turned about the hole by Sheet Tilt (`tiltedPose`), so the hole stays where the field sees it.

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
