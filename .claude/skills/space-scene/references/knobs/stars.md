# Background stars and the sky

Fixed stars behind everything, bent by the lens and rippled by the waves, the same size at any zoom.

Keys: brightness, count and spacing, `starsBrightness`, `starDensity`, `starCell`; one star, `starsSize`,
`starsFaintest`, `starsColorWarm`, `starsColorCool`; twinkle, `starsTwinkle`, `starsTwinkleSpeed`; how stars
fill their cells, `starsPlacement`, `starsPerCell`, `starsNeighbors`; the sky's cells, `starsCellWarp`,
`starsSkyEven`; the sky itself, `skyCenter`, `skySize`.

- `skySize` set to half the long side of the size the film renders at keeps that sky in a preview and a
  render alike.
- The stars lie on a sphere round the camera, so at a wide frame's sides they stand farther apart on the
  screen.
- `starsTwinkleSpeed` along a track shifts every swing at once, a flicker: change it at a cut, or with
  `starsTwinkle` at 0.
