# The galaxy

Keys: `galaxy`; where it stands `galaxySize`, `galaxyAcross`, `galaxyDown`, `galaxyAway`, `galaxyTilt`, `galaxyNode`, `galaxyTurn`; its time `galaxyClock`,
`galaxyPace`; its arms `galaxyArms`, `galaxyPitch`, `galaxyWave`, `galaxyRagged`; its old stars `galaxyBar`,
`galaxyBarLength`, `galaxyBulge`, `galaxyThick`; its very middle `galaxyCore`; its young light `galaxyYoungLight`,
`galaxyHydrogenLight`; its gas and dust `galaxyDust`, `galaxyScatter`, `galaxyMach`, `galaxyFilaments`,
`galaxyRoughness`; its stars one by one `galaxyStars`, `galaxyStarLight`; a flash in it `galaxyFront`,
`galaxyFrontDepth`, `galaxyFrontLight`, `galaxyFrontDelay`, `galaxyFrontDim`; the picture `galaxyContrast`,
`galaxySeed`, `galaxyOld`, `galaxyYoung`, `galaxyHydrogen`. A said look. It stands at the main hole's place, or off it by `galaxyAcross`, `galaxyDown` and `galaxyAway`, and is the
Milky Way at the defaults; the `Spiral Galaxy` preset is one ready.

| The shot | Set over the defaults, with `galaxy` 1, `blackHoleSize` 0, `fieldEnabled` false, `ringEnabled` false, `lensingEnabled` false |
|---|---|
| A telescope's flat view | `galaxySize` 30 to 45 with `cameraZoom` 3.2 to 3.6 |
| Standing over it, its near side sweeping past | `galaxySize` 90 to 130 at `cameraZoom` 1, `cameraPitch` 50 to 80 |
| Out of it, from the Sun's place | `galaxyTilt` 0 (`cameraPitch` turns the view), `galaxyAcross` -25.1 with `galaxyDown` 9.1 (together 26.7, the Sun's distance), `galaxySize` by `drive` from 100 000 down, tenfold in equal times (a two-key track rushes it into its end), `galaxyHydrogenLight` 0.3 while the camera is among its clouds (`films/tenfold` from 37 s) |
| Another galaxy flown past, Andromeda | `galaxyAcross` 1213, `galaxyDown` 976.3, `galaxyAway` 615.5, `galaxyTilt` 120, `galaxyNode` 171, `galaxySize` by `drive`: "A pass" below (`films/tenfold` from 45 s) |
| Edge on, the dark lane | `cameraPitch` 87 to 89 |
| Into its middle | a track of `galaxySize` from 34 to 170 at `cameraZoom` 3.4 |
| Its middle flares | `galaxyCore` 1 to 9 000 on a track, with `bloom` 1.2 |
| An echo crosses the disc | `galaxyFront` 0.5 to 60 on a track, `galaxyFrontLight` 3 to 4, `colorLight` its colour |
| A grand spiral; a tattered one | `galaxyArms` 2, `galaxyRagged` 0.5; `galaxyRagged` 2.4, `galaxyYoungLight` 2.8 |

- **A hole at the defaults stands before its middle**: `blackHoleSize` 0 clears it. A flow keeps its place there, its radii
  then in `gridLatticeUnit`; for a caption, `blackHoleSize` 0.1 keeps the place and shows nothing. With `galaxyAcross`,
  `galaxyDown` or `galaxyAway` set, the hole, its flows and its caption stay at the place those three count from; where
  the galaxy's middle is seen the script works out (the function seen in `films/tenfold/clips/01_out.js`).
- **A pass**: the hole's place stands for the Sun, and the camera backs away from it along the line through the other galaxy.
  1. The disc is always 98 of the galaxy's own thousands of light years across. One W times as wide as the Milky Way takes
     its true place divided by W, and W times the Milky Way's `galaxySize` (Andromeda: W 1.5, 2 511 becomes 1 674).
     `films/tenfold/places.py` works out its place and its plane.
  2. Aim by that place: `cameraPitch` is -asin(down / distance), `cameraYaw` atan2(-across, -away), in degrees. Then turn
     `cameraPitch` 1 to 3 degrees off, so that the disc goes by beside the camera.
  3. It passes where `galaxySize` falls to 8 700 over the distance of step 1 (16:9 and 9:16; Andromeda 5.2). At tenfold in
     three seconds that takes a tenth of a second: brake over 3 seconds to a hundredth of a power of ten a second,
     reached as it passes, hold for 3, then pick up again.
- **There is one galaxy**: a second in the same shot is a still of the first, drawn as an image once that one is small
  (`films/tenfold/milky_way.png`). Draw it square on black from the shot's `cameraYaw` and `cameraPitch`, with `galaxySize`
  25, `cameraZoom` 3 and `bloom`, `nebula` and `starsBrightness` 0; give each pixel its largest channel as its alpha and
  divide its colour by that. The image is then the disc's width over 0.75 wide. It lies over the body whatever its
  distance, so keep the two apart on the frame. With the still up and `galaxy` at 0, `set` the other galaxy's settings.
- **`galaxyCore` alone lights little of the disc**, however high: the dust along the plane stops visible light, so a flare is
  the glare round the middle (`bloom` gives it), the inner disc and the gas above the plane. What is to cross the disc
  is `galaxyFront`; at `galaxyFrontDim` 1 the same dust stops it too.
- `galaxyFront` thins by the square of its way: 1 of `galaxyFrontLight` is as bright as the arms at 13 000 light years,
  and one that is to be seen at the Sun, 26 700, takes 3 to 4. It shines in the dust alone, the brighter the more
  `galaxyDust`.
- `galaxyTilt` tips the galaxy about its own middle, `cameraPitch` takes the camera round the hole's place: with the galaxy
  standing there both give the same picture, but the stars of the sky and the flows move with the camera alone. With
  `galaxyAcross`, `galaxyDown` or `galaxyAway` set, `cameraPitch` also carries the galaxy across the frame.
- It turns by itself: `galaxyPace` 1, the default, adds a million years a second to `galaxyClock`, one turn of the arms in
  250 seconds; 10 to 30 shows it within a shot. A track on `galaxyClock`, or a cut that must come back to the same
  galaxy, takes `galaxyPace` 0 and keeps `galaxySeed`, which moves every cloud.
- Hydrogen past `galaxyHydrogenLight` 8 reads as lamps; its red over blue arms stays red to there. Its clouds are 2 in
  every 32 of `galaxyStars`: fewer stars, fewer clouds.
- Close by, its clouds are soft: the disc's map holds some 15 parsecs a texel at the Sun's distance, which is a pixel of
  1080p at `galaxySize` 190.
