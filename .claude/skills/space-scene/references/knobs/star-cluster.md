# A star cluster

Keys: `cluster`; where it stands `clusterSize`; its stars `clusterStars`, `clusterDepth`, `clusterAge`, `clusterMetals`,
`clusterGiants`, `clusterStragglers`, `clusterSeed`; how they stand `clusterConcentration`, `clusterClumps`,
`clusterSegregation`; its dust `clusterDust`, `clusterDustLight`, `clusterStreaks`, `clusterDustSize`,
`clusterDustColor`, its time `clusterClock`, `clusterPace`; the picture `clusterFollows`, `clusterRange`, `clusterColor`, `clusterWhite`, `clusterPoint`. Its stars
are drawn through the sky's telescope: `starTelescope`, `starHalo`, `starNeedles`, `starSpikes`, `starSpikeTurn`, `starsSize`,
`starGhost`, `starGhostSize`, `starGhostShift` (stars.md).
A said look. It stands at the main hole's place and is a globular cluster at the defaults; the presets `Globular Cluster`,
`Open Cluster` and `Pleiades` are three ready, each matched to one photograph.

| The shot | Set over the defaults, with `cluster` 1, `blackHoleSize` 0, `fieldEnabled` false, `ringEnabled` false, `lensingEnabled` false, `starTelescope` `Hubble` |
|---|---|
| A telescope's flat view of a globular one | the preset: `clusterSize` 7.5 at `cameraZoom` 4 |
| Into its heart | `clusterSize` by `drive` from 30 to 2 000 at `cameraZoom` 1, tenfold in equal times (a two-key track rushes it into its end) |
| Its core at full frame, star by star (NGC 6397) | `clusterSize` 84 at `cameraZoom` 4, `cluster` 4.7, `clusterStars` 30 000, `clusterDepth` 5, `clusterMetals` -2, `clusterConcentration` 2.5, `clusterGiants` 2.2, `clusterStragglers` 1.5, `clusterRange` 28, `clusterWhite` 6 500, `starSpikes` 0, `starHalo` 1.6, `starNeedles` 0.2 |
| A young one, blue with one red supergiant (the Jewel Box) | `cluster` 15, `clusterSize` 27 at `cameraZoom` 4, `clusterAge` 12, `clusterStars` 620, `clusterDepth` 7.5, `clusterMetals` 0, `clusterConcentration` 0.7, `clusterClumps` 0.25, `clusterSeed` 164, `starTelescope` `the ground`, `starNeedles` 0.35, `starGhost` 0.012, `starGhostSize` 62 |
| The Pleiades | the preset |

- **`clusterStars` and `clusterDepth` go together**: the count is of the brightest, `clusterDepth` says how faint the last
  of them is. The fainter ones born with them are there too, and show where the camera is near or `cluster` high. More depth at the same count is a crowd of dwarfs with few giants; more stars at the same depth, a richer
  cluster.
- **Bright and faint apart**: `clusterRange` low leaves the giants alone on black, high lifts the dwarfs to them. Move it
  before `cluster`, which is the exposure.
- **The colors are the filters'** at `clusterColor` 1. `clusterWhite` near the heat of most stars keeps those white: 6 000
  for an old cluster, 9 000 for a young one, whose giants then stand out orange.
- **`clusterSeed` moves every star.** A cluster of thousands looks alike at any; one of hundreds, and its dust, is chosen:
  run the text that deals the stars in Node over some hundred seeds on a shared pod (a script sent by hand:
  `docs/checks.md`, "The shared pods"), as `scripts/laws/star_cluster.mjs` does, for where the brightest fall, and draw
  the ten that serve.
- **Round it are the sky's stars**: `starCount` and `starHeat` make the field a photograph has; `starsBrightness` 0 leaves
  the cluster alone on black. The same few stars of the sky stand behind every cluster seen from one side: a few degrees of
  `cameraYaw` bring others and hardly turn the cluster.
- **The eight brightest stars alone light the dust**, so it is for a cluster of hundreds: in one of thousands it stays dark.
  `clusterDust` 0.3 to 0.6 with `clusterDustLight` 30 to 50 is a long exposure of the Pleiades; past 1 the law no longer
  holds (light is not dimmed on its way from star to dust), past 2 the cloud hides the stars behind it.
- **The dust drifts by itself**: `clusterPace` 2, the default, moves it by a radius of the cluster in some two minutes; 20 to 60
  shows it within a shot, its threads (`clusterStreaks` above 0) bending round the eight brightest stars alone.
  `clusterClock`, in thousands of years, chooses which part of the cloud the cluster stands in, some 270 to a radius; a
  track on it, or a cut that must come back to the same dust, takes `clusterPace` 0.
- `clusterClumps` past 0.3 in a cluster of thousands stands beside it as a second one; in one of hundreds it is the
  groups of a young cluster.
- Needles, noise and fringe: stars.md, "A telescope's photograph".
- It costs by the stars that show, and dust over the whole frame costs thirteen times the default's stars. A camera that
  flies in among them keeps the default `clusterStars`: with the fainter ones, which come out there by themselves, they are
  600 000 already, the most drawn. More `clusterStars` is for a richer cluster.
