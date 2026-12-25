# The galaxy

Keys: `galaxy`; where it stands `galaxySize`, `galaxyTilt`, `galaxyNode`, `galaxyTurn`; its time `galaxyClock`,
`galaxyPace`; its arms `galaxyArms`, `galaxyPitch`, `galaxyWave`, `galaxyRagged`; its old stars `galaxyBar`,
`galaxyBarLength`, `galaxyBulge`, `galaxyThick`; its very middle `galaxyCore`; its young light `galaxyYoungLight`,
`galaxyHydrogenLight`; its gas and dust `galaxyDust`, `galaxyScatter`, `galaxyMach`, `galaxyFilaments`,
`galaxyRoughness`; its stars one by one `galaxyStars`, `galaxyStarLight`; a flash in it `galaxyFront`,
`galaxyFrontDepth`, `galaxyFrontLight`, `galaxyFrontDelay`, `galaxyFrontDim`; the picture `galaxyContrast`,
`galaxySeed`, `galaxyOld`, `galaxyYoung`, `galaxyHydrogen`. A said look. It stands at the main hole's place and is the
Milky Way at the defaults; the `Spiral Galaxy` preset is one ready.

| The shot | Set over the defaults, with `galaxy` 1, `blackHoleSize` 0, `fieldEnabled` false, `ringEnabled` false, `lensingEnabled` false |
|---|---|
| A telescope's flat view | `galaxySize` 30 to 45 with `cameraZoom` 3.2 to 3.6 |
| Standing over it, its near side sweeping past | `galaxySize` 90 to 130 at `cameraZoom` 1, `cameraPitch` 50 to 80 |
| Edge on, the dark lane | `cameraPitch` 87 to 89 |
| Into its middle | a track of `galaxySize` from 34 to 170 at `cameraZoom` 3.4 |
| Its middle flares | `galaxyCore` 1 to 9 000 on a track, with `bloom` 1.2 |
| An echo crosses the disc | `galaxyFront` 0.5 to 60 on a track, `galaxyFrontLight` 3 to 4, `colorLight` its colour |
| A grand spiral; a tattered one | `galaxyArms` 2, `galaxyRagged` 0.5; `galaxyRagged` 2.4, `galaxyYoungLight` 2.8 |

- **A hole at the defaults stands before its middle**: `blackHoleSize` 0 clears it. A flow keeps its place there, its radii
  then in `gridLatticeUnit`; for a caption, `blackHoleSize` 0.1 keeps the place and shows nothing.
- **`galaxyCore` alone lights little of the disc**, however high: the dust along the plane stops visible light, so a flare is
  the glare round the middle (`bloom` gives it), the inner disc and the gas above the plane. What is to cross the disc
  is `galaxyFront`; at `galaxyFrontDim` 1 the same dust stops it too.
- `galaxyFront` thins by the square of its way: 1 of `galaxyFrontLight` is as bright as the arms at 13 000 light years,
  and one that is to be seen at the Sun, 26 000, takes 3 to 4. It shines in the dust alone, the brighter the more
  `galaxyDust`.
- `galaxyTilt` tips the galaxy, `cameraPitch` goes round it: both give the same picture, but the stars of the sky
  and the flows move with the camera alone.
- It turns by itself: `galaxyPace` 1, the default, adds a million years a second to `galaxyClock`, one turn of the arms in
  250 seconds; 10 to 30 shows it within a shot. A track on `galaxyClock`, or a cut that must come back to the same
  galaxy, takes `galaxyPace` 0 and keeps `galaxySeed`, which moves every cloud.
- Hydrogen past `galaxyHydrogenLight` 8 reads as lamps; its red over blue arms stays red to there. Its clouds are 2 in
  every 32 of `galaxyStars`: fewer stars, fewer clouds.
- Close by, its clouds are soft: the disc's map holds some 15 parsecs a texel at the Sun's distance, which is a pixel of
  1080p at `galaxySize` 190.
