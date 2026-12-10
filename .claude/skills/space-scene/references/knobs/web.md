# The cosmic web

It is drawn flat round the sky's centre, under the grid, in 3D as with 3D off: nothing at these scales
bends it.

| What it changes | Keys |
|---|---|
| How bright (0 is off) and its colour | `cosmicWeb`, `cosmicWebColor` |
| The scale of the whole web: one void's width, % of the short side | `cosmicWebCell` |
| How thick its filaments are, as a share of a void | `cosmicWebWidth` |
| Its galaxies: how many places across a void, each one's width as a share of the gap | `cosmicWebGalaxies`, `cosmicWebSize` |
| A clear middle for a map laid over it, % of the short side | `cosmicWebHole` |
| How many of its galaxy places are filled; how dense its clusters and its voids are; the superclusters' size in voids and how far they set rich filaments apart from bare ones | `cosmicWebFill`, `cosmicWebClusters`, `cosmicWebVoids`, `cosmicWebSuper`, `cosmicWebSuperContrast` |

- A void is a cell of a Voronoi foam, its galaxies thickest on the walls and where three cells meet, a
  foam `cosmicWebSuper` times larger over it (3.1) making rich and bare superclusters, by
  `cosmicWebSuperContrast` (0 makes every filament alike). `cosmicWebFill` is the share of galaxy places
  that hold a galaxy, `cosmicWebClusters` the weight of the knots where three voids meet and
  `cosmicWebVoids` the few galaxies inside the voids. A pull back over orders of magnitude
  drives `cosmicWebCell` as a void's real width over the frame's (about 50 Mpc, times 100): the galaxies
  shrink with the web and its light per area stays the same at every scale.
- Once a galaxy's place is a few pixels apart the points merge into their shared light, and once a void is
  10 to 3 pixels across the whole web becomes an even glow: the universe the same everywhere.
- `cosmicWebHole` fades the web from its radius to 60% of it, so real galaxies (a catalogue map drawn as a
  film's image) can stand in the middle and the web go on round them; drive it at the map's reach over the
  frame, as a film's powers does.
