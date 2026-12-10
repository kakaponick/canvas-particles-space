# 3D's places and sky

The holes, the pair's centre, the blast and a swallowed star's flare are places of the scene: `advance` projects each (`look`), draws the holes at their apparent size (`holeScale`), and whatever is laid on the screen reads where they are seen.

- Two holes at different depths are seen through each other (`u_pairDepth`, `companionBend`): the nearer bends the light of the farther, and its shadow hides the farther one's ring.
- Spin Tilt and Spin Axis are seen straight on, so in 3D the axis stands in the scene: the shadow, the lens and the ring see it turned by the camera, the particles and the orbiting stars feel it as it stands.
- The orbiting stars and the flows are places of the scene that their vertex shaders turn with the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`).
- The sky is read where the bent ray points, through the camera's turn (`u_turnRight`, `u_turnDown`, `u_turnAhead`, no turn with 3D off): the stars and the nebula on a sphere round the camera (`sphereStar`, `nebulaSphere`), even in every direction, the Lensed Grid on the faces of a box (`skyFace`). The tint of the particles takes the line of flight from the same turn (`u_flight`).
- The sheet is a surface of the scene, the main hole's equator (`equator` in `advance`) lifted along the way it faces by the depth of the well, so the well's bottom stands at the hole, seen through the camera's own pose as the particles are (`laySheet`): from the side, from below, near and moving, with nothing held back. With 3D off it is seen through the camera at rest turned about the hole by Sheet Tilt (`tiltedPose`), so the hole stays where the field sees it.

## The cosmic web

A block of the composite shader gated by `u_web`, before the Lensed Grid, drawn flat round the sky's centre (`cosmicWeb`).

- Its voids are the cells of a Voronoi foam (`webFoam`, F1 to F3 of a 3×3 search) with a foam Supercluster Size times larger over it for the superclusters (`webDensity`, `u_webSuper`), whose shares are `u_webMix` (how many places are filled, the clusters' and the voids' density, the superclusters' contrast).
- Its galaxies are points at fixed places on two levels, each a share of the gap between places (`u_webShape_size`) drawn at least 0.7 px with its light kept, so a void set ten times smaller draws the same light per area: keep that, or a pull back through it brightens or dims.
- Places a few pixels apart give way to the light they share and voids a few pixels across to one even glow, which is what bounds its cost at large scales.
- `u_webHole` clears the middle for a map a film lays over it, gated inside the block.

## The primordial plasma

A block of the composite shader gated by `u_plasma`, after the cosmic web and round the same centre (`primordialPlasma`): nothing inside its wall, the surface of last scattering, and past it plasma that heats from `u_plasmaColor` to `u_plasmaHot` and brightens over `u_plasmaShape_depth`, out to the Big Bang's horizon, mottled by three octaves of `valueNoise3` that stir at `u_plasmaBoil` on the scene's clock.

- At a radius of 0 it fills the frame, hottest everywhere.
- It is what lies past the observable universe's galaxies, looking further being looking back, so a film that reaches that scale draws it and never a black beyond.
