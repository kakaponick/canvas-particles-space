# Background stars and the sky

Fixed stars behind everything, bent by the lens and rippled by the waves, the same size at any zoom.

Keys: brightness, count and spacing, `starsBrightness`, `starDensity`, `starCell`; one star, `starsSize`,
`starsFaintest`, `starsColorWarm`, `starsColorCool`; the few bright ones, `starBright`; twinkle, `starsTwinkle`, `starsTwinkleSpeed`; how stars
fill their cells, `starsPlacement`, `starsPerCell`; the sky's cells, `starsCellWarp`,
`starsSkyEven`; the sky itself, `skyCenter`, `skySize`.

- `skySize` set to half the long side of the size the film renders at keeps that sky in a preview and a
  render alike.
- The stars lie on a sphere round the camera, so at a wide frame's sides they stand farther apart on the
  screen.
- `starsTwinkleSpeed` along a track shifts every swing at once, a flicker: change it at a cut, or with
  `starsTwinkle` at 0.
- Twinkle is air's, and space has none. Under a strong glow (`bloom` 4 at `bloomThreshold` 0.5, with
  `starsBrightness` 2) its swing carries a star back and forth over the threshold, so stars blink on and off
  as blobs from frame to frame: `starsTwinkle` 0, and the stars kept under the threshold
  (`films/too_fast`).

- The eye's few bright stars: `starBright` 1.5 to 3 with `starsBrightness` 1.5 to 2: each burns white in the middle and
  keeps its color in its glow. One stands to a square of 6 × `starCell`: a smaller `starCell` brings more of them.

## A telescope's photograph

`starTelescope` (`Hubble`, `Webb`, `the ground`) draws another sky, whose stars are dealt as nature deals them. Of the keys
above, `starsBrightness`, `starsSize`, `starsSkyEven`, `skyCenter` and `skySize` still act. Start from the preset `Star Cloud` (Hubble, packed) or `Webb
Field` (sparse) and move:

- How packed: `starCount`, stars burnt white to a megapixel, 60 for a deep field, 5 000 for a star cloud. Black between a few brilliant
  stars: `starSteep` 0.6 and lower; a crowd of near equals: 1.1 and up.
- A flat crowd under some thirty giants: `starGiants` 24 with `starGiantLight` 28. A cluster to fly into: star-cluster.md.
- How evenly: `starClumps` 0.2 to 0.3 with `starClumpSize` a quarter of the frame, `starPairs` for close doubles, `starHaze` for
  the glow of the stars too faint to tell apart.
- `starsSkyEven` 0 in any frame at `cameraZoom` 1: at 1 the corners of a wide frame hold a third of the middle's stars.
- Color: `starHeat` for most of them, `starHeatSpread` for the red and blue few, `starTint` for how deep,
  `starWhite` for the heat shown white. A gold cast is `starGreen` 1.18 over a cool `starHeat`; orange faint stars under white
  ones are `starHeatRise` 0.15.
- Rays: `starSpikes`, `starSpikeTurn` 45 for Hubble's cross on its corner; `starHalo` for the colored disc, `starNeedles` for
  the fine rays in it (0 an even rim, 0.2 to 0.4 a photograph's few, 1 a burst). Exposure is `starsBrightness`, and longer
  rays come from it.
- A photograph's flaws: `photoNoise` 0.01, `photoFringe` 0.3 (film.md) and, on the ground, `starGhost` 0.02 with
  `starGhostSize` 60, standing off its star by `starGhostShift` of the star's way out. A black with none of them is told
  for a drawing first.
- A deep field: `starGalaxies` 0.35 makes a third of its middling points far galaxies.
- One infrared filter's picture, black to red to white: `starMap` `heat map`.
- A lone Webb star with rays across the frame: `starCount` 17, `starSteep` 0.55, `starGiants` 0, `starSpikes` 1.6,
  `starsBrightness` 1.6 at `cameraZoom` 4 with `skySize` four times half the frame's long side, the camera turned onto
  the star.
