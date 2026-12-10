# Background stars and the sky

| What | Keys |
|---|---|
| How bright, how many, how far apart | `starsBrightness`, `starDensity`, `starCell` |
| One star: its width, and the faintest as a share of the brightest | `starsSize`, `starsFaintest` |
| The two colours a star's tint lies between | `starsColorWarm`, `starsColorCool` |
| The twinkle: the share of a star's light that swings, and how fast | `starsTwinkle`, `starsTwinkleSpeed` |
| How stars fill their cells: the share of a cell a star stands in, the most stars a cell holds, the rings of neighbouring cells a star is drawn from | `starsPlacement`, `starsPerCell`, `starsNeighbors` |
| The sky's star cells: from equal lengths to equal angles on a face, and how far a cell's chance follows the sky it covers | `starsCellWarp`, `starsSkyEven` |
| The sky itself: its centre from the middle of the screen to the field's vanishing point, and its sphere's radius (0 the focal length) | `skyCenter`, `skySize` |

- Fixed stars behind everything, bent by the lens and rippled by the waves, the same size at any zoom.
- A star lives in a cell of the star grid. `starsPlacement` 0 sets them on a square lattice, 1 scatters
  them; `starsPerCell` above 1 stands them in pairs and clusters. A `starsSize` wider than a quarter of
  `starCell` is cut off square at its cell's edge unless `starsNeighbors` draws it from the cells round
  it. Raise those two only when the shot needs large stars or clusters: each multiplies the sky's work.
- The sky is cut into the faces of a cube: `starsCellWarp` 1 with `starsSkyEven` 1 keeps the stars
  even in every direction; lower either and stars crowd along the cube's edges.
- `skyCenter` 1 centres the sky on the field's vanishing point, which `fieldAtHole` moves toward the hole,
  so the sky and the scene turn about the same point.
- `skySize` set to half the long side of the size the film renders at keeps that size's sky at every
  frame size, a preview and a render alike; at 0 a frame of another size shows other clouds and cells.
- The stars lie on a sphere round the camera, as many to a patch of sky everywhere, so at a wide frame's
  sides they stand further apart on the screen.
- `starsTwinkleSpeed` along a track shifts every swing at once, a flicker: change it at a cut, or with
  `starsTwinkle` at 0.
- The same colour in `starsColorWarm` and `starsColorCool` gives a sky of one colour.
