# The galaxy

Keys: `galaxy`; where it stands `galaxySize`, `galaxyAcross`, `galaxyDown`, `galaxyAway`, `galaxyTilt`, `galaxyNode`, `galaxyTurn`; its time `galaxyClock`,
`galaxyPace`; its arms `galaxyArms`, `galaxyPitch`, `galaxyWave`, `galaxyRagged`; its old stars `galaxyBar`,
`galaxyBarLength`, `galaxyBulge`, `galaxyThick`; its very middle `galaxyCore`; its young light `galaxyYoungLight`,
`galaxyHydrogenLight`; its gas and dust `galaxyDust`, `galaxyScatter`, `galaxyRedden`, `galaxyMach`, `galaxyFilaments`,
`galaxyRoughness`; its stars one by one `galaxyStars`, `galaxyStarLight`; a flash in it `galaxyFront`,
`galaxyFrontDepth`, `galaxyFrontLight`, `galaxyFrontDelay`, `galaxyFrontDim`; the picture `galaxyContrast`,
`galaxySeed`, `galaxyOld`, `galaxyYoung`, `galaxyHydrogen`. A said look. It stands at the main hole's place, or off it by `galaxyAcross`, `galaxyDown` and `galaxyAway`, and is the
Milky Way at the defaults; the `Spiral Galaxy` preset is one ready.

| The shot | Set over the defaults, with `galaxy` 1, `blackHoleSize` 0, `fieldEnabled` false, `ringEnabled` false, `lensingEnabled` false |
|---|---|
| A telescope's flat view | `galaxySize` 12 to 20 with `cameraZoom` 6 to 15: the longer the lens, the flatter |
| As NGC 6744 | `galaxySize` 14, `cameraZoom` 6.2, `cameraYaw` 0, `cameraPitch` 50, `cameraRoll` 12, `galaxyContrast` 260, `galaxyYoungLight` 1.4, `galaxyHydrogenLight` 1.8, `galaxyBulge` 1.2, `galaxyScatter` 0.4, `galaxyStarLight` 0.5 |
| As M74 | `galaxySize` 12.5, `cameraZoom` 11.6, `cameraYaw` 0, `cameraPitch` 12, `galaxyArms` 2, `galaxyPitch` 17, `galaxyBar` 0, `galaxyBarLength` 1.15, `galaxyBulge` 1.2, `galaxyCore` 40, `galaxyRagged` 0.6, `galaxyDust` 0.65 (more drowns its lanes), `galaxyRedden` 1, `galaxyContrast` 110, `galaxyYoungLight` 1, `galaxyHydrogenLight` 0.5, `galaxyStarLight` 1.5, `galaxyYoung` #c2d2ff |
| As NGC 891 | `galaxy` 1.33, `galaxySize` 20, `cameraZoom` 15, `cameraYaw` 0, `cameraPitch` 89.5, `cameraRoll` 48, its middle off the frame by `cameraX` 38 and `cameraY` 33 with `blackHoleSize` 0.1, `galaxyThick` 1.2, `galaxyDust` 0.75, `galaxyRedden` 0.5, `galaxyContrast` 76, `galaxyYoungLight` 0.9, `galaxyHydrogenLight` 0.25, `galaxyStarLight` 0.25, `galaxyBulge` 0.8, `galaxyScatter` 0.8, `galaxyOld` #fdf1e4, `galaxyYoung` #a6ccff |
| Standing over it, its near side sweeping past | `galaxySize` 90 to 130 at `cameraZoom` 1, `cameraPitch` 50 to 80 |
| Out of it, from the Sun's place | `galaxyTilt` 180, since the Milky Way turns clockwise as its north sees it and at 0 the scene's galaxy turns the other way, its arms mirrored; `galaxyAcross` -25.1 with `galaxyDown` 9.1 (together 26.7, the Sun's distance), `galaxyTurn` 7 (its bar 27° off the line to the Sun); `cameraPitch` turns the view, `galaxySize` by `drive` from 100 000 down, tenfold in equal times (a two-key track rushes it into its end), `galaxyHydrogenLight` 0.3 while the camera is among its clouds (`films/tenfold` from 37 s) |
| The sky the Earth has | `galaxySize` 30000, `galaxyAway` 26.7, `galaxyTilt` 90, `galaxyNode` -145, `galaxyTurn` -82, `galaxyPace` 0, `galaxyHydrogenLight` 0, `gradeContrast` 1.9; the function looking of `films/it_wakes/clips/08_earth.js` puts its middle at a place of the frame, at 9:16 and `cameraZoom` 1 alone. Beside a lit Earth in the eye's colours leave it out: no photograph shows it there |
| Another galaxy flown past, Andromeda | `galaxyAcross` 1213, `galaxyDown` 976.3, `galaxyAway` 615.5, `galaxyTilt` 120, `galaxyNode` 171, `galaxySize` by `drive`: "A pass" below (`films/tenfold` from 45 s) |
| Edge on, the dark lane | `cameraPitch` 87 to 89 |
| Into its middle | a track of `galaxySize` from 34 to 170 at `cameraZoom` 3.4 |
| Its middle flares | `galaxyCore` 1 to 9 000 on a track, with `bloom` 1.2 |
| An echo crosses the disc | `galaxyFront` 0.5 to 60 on a track, `galaxyFrontLight` 3 to 4, `colorLight` its colour |
| A grand spiral; a tattered one | `galaxyArms` 2, `galaxyRagged` 0.5; `galaxyRagged` 2.4, `galaxyYoungLight` 2.8 |

- **A hole at the defaults stands before its middle**: it takes the light of all within its horizon and dims what is
  near, and a `blackHoleSize` close to `galaxySize` leaves the frame all but black. `blackHoleSize` 0 clears it. At
  `blackHoleSize` 0 a flow keeps its place, its radii then in `gridLatticeUnit`; for a caption, `blackHoleSize` 0.1 keeps the place, its shadow a black dot on the
  middle in a long lens. To stand the galaxy higher or lower in the frame, keep `blackHoleSize` 0 and turn the head
  (camera.md, "The subject in the middle"). With `galaxyAcross`, `galaxyDown` or `galaxyAway` set, the hole, its flows
  and its caption stay at the place those three count from; where the galaxy's middle is seen the script works out (the
  function seen in `films/tenfold/clips/01_out.js`).
- **A pass**: the hole's place stands for the Sun, and the camera backs away from it along the line through the other galaxy.
  1. The disc is always 98 of the galaxy's own thousands of light years across. One W times as wide as the Milky Way takes
     its true place divided by W, and W times the Milky Way's `galaxySize` (Andromeda: W 1.5, 2 511 becomes 1 674).
     `films/tenfold/places.py` works out its place and its plane.
  2. Aim by that place: `cameraPitch` is -asin(down / distance), `cameraYaw` atan2(-across, -away), in degrees. Then turn
     `cameraPitch` 1 to 3 degrees off, so that the disc goes by beside the camera.
  3. It passes where `galaxySize` falls to 8 700 over the distance of step 1 (16:9 and 9:16; Andromeda 5.2). At tenfold in
     three seconds that takes a tenth of a second: brake over 3 seconds to a hundredth of a power of ten a second,
     reached as it passes, hold for 3, then pick up again.
- **There is one galaxy** of this detail. The Milky Way and Andromeda together, falling in or merging, are `meet`
  (galaxies-meet.md). Any other second in the same shot is a still of the first, drawn as an image once that one is small
  (`films/tenfold/milky_way.png`). Draw it square on black from the shot's `cameraYaw` and `cameraPitch`, with `galaxySize`
  25, `cameraZoom` 3 and `bloom`, `nebula` and `starsBrightness` 0; give each pixel its largest channel as its alpha and
  divide its colour by that. The image is then the disc's width over 0.75 wide. It lies over the body whatever its
  distance, so keep the two apart on the frame. With the still up and `galaxy` at 0, `set` the other galaxy's settings.
- **`galaxyCore` alone lights little of the disc**, however high: the dust along the plane stops visible light, so a flare is
  the glare round the middle (`bloom` gives it), the inner disc and the gas above the plane. What is to cross the disc
  is `galaxyFront`; at `galaxyFrontDim` 1 the same dust stops it too.
- `galaxyFront` thins by the square of its way: right behind it 1 of `galaxyFrontLight` is as bright as the arms at
  the Sun, 26 700 light years, and three times as bright at 13 000; to stand out at the Sun it takes 3 to 4. It shines
  in the dust alone, the brighter the more `galaxyDust`.
- `galaxyTilt` tips the galaxy about its own middle, `cameraPitch` takes the camera round the hole's place: with the galaxy
  standing there both give the same picture, but the stars of the sky and the flows move with the camera alone. With
  `galaxyAcross`, `galaxyDown` or `galaxyAway` set, `cameraPitch` also carries the galaxy across the frame.
- It turns by itself: `galaxyPace` 1, the default, adds a million years a second to `galaxyClock`, one turn of the arms in
  250 seconds; 10 to 30 shows it within a shot. A track on `galaxyClock`, or a cut that must come back to the same
  galaxy, takes `galaxyPace` 0 and keeps `galaxySeed`, which moves every cloud.
- Hydrogen past `galaxyHydrogenLight` 8 reads as lamps; its red over blue arms stays red to there.
- **Its stars stand in space**, old ones all through the disc, the bulge and the halo. Seen whole the galaxy is smooth, as a real
  one is; they show from some 10 parsecs a pixel of 1080p (`galaxySize` 280 with `cameraZoom` 1, or 28 with 10), part by depth
  as the camera moves, and drift by themselves with `galaxyPace`. `galaxyStarLight` past 1 shows them from
  farther off, each brighter and as many times fewer. `galaxyStars` counts only the bright young ones in clusters along the
  arms: more of it adds none of these, but 0 takes these away too.
- Its finest threads and knots are some 3 parsecs, a pixel of 1080p at `galaxySize` 950 with `cameraZoom` 1, or 95 with 10:
  past it they are soft.
- **A telescope's photograph**: the "As" rows came nearest theirs by `scripts/photo_match.mjs`. Add its stars and
  noise (stars.md, film.md) with `backgroundR`, `backgroundG`, `backgroundB` 6 to 9: before NGC 6744 and NGC 891 a
  crowd of faint stars, `starCell` 3, `starsFaintest` 0.04, `starsBrightness` 3.3 to 4.4, `starBright` 0.4 to 0.6,
  `starDensity` 0.7 and 0.19; before M74 a few, `starCell` 6, `starDensity` 0.02, `starsBrightness` 1.8, `starBright`
  2.5. Crosses take `starTelescope`, which shuts all these but `starsBrightness`. Leave `galaxyStarLight` and
  `galaxyRedden` out of the search: it raises the first to a disc of sand, lowers the second to black dust.
