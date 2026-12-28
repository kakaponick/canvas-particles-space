# A planet that wears a map

A body of `starSystem` with the `face` of `planet` (star-system.md): the Earth's map on a ball lit by the list's stars, in its
moon's shadow, before or behind its star. An Earth that must look real has the `face` of `earth` (earth.md) where it fills the shot
(earth.md); a film's globe, a shape, stands where the scene has no place for it (craft/shapes.md).

Its place, `radius`, `mass` and `light` are its row's. The look is one for every such body: `planetLatitude`,
`planetLongitude`, `planetRoll`, `planetSpin`; `planetNight`, `planetHaze`, `planetHazeColor`, `planetTwilightFrom`,
`planetTwilightFull`; and while the list has no star its own sun, `planetSunX`, `planetSunY`, with `planetParallax`
(film mode).

- **Alone**: `blackHoleSize` 0 and a list of the one body, `radius` 5: 0.4 of the short side in radius at
  `gridLatticeUnit` 0.08, the default, which `radius` is counted in with no hole. From so near the camera sees less than half of it,
  drawn wider than `radius` says: 0.45 of a 16:9 frame's height at that size. `fieldEnabled` false for an empty sky.
- **A moon of it** needs the planet's `mass` above 0 to go round it (the moon's own may be 0); with no star in the list the
  planet's own sun lights both.
- **In a hole's stead** (its `stead` of `main`) it has the whole mass of a hole `blackHoleSize` wide: the lens, the pull, the sheet's
  well with a round bottom under it. Its own bend shows it wider than `radius`: 2.7 for 2.5, where a line to its rim goes. Its
  `radius` eases along a film's track there.
- A dish of the sheet under it is a hole's: at `radius` 2.5 it is 0.2 of the throat's depth, so one that reads takes
  `gridDepth` near 4 (a stand-in) and a camera low over the sheet (`cameraPitch` -70 or so).
- Its latitude, longitude, roll and sun are told for the camera at rest (`cameraYaw`, `cameraPitch` and `cameraFloat` 0): a
  film that wants it as set keeps it there. The camera circles it with its sun fixed, so its night side comes round.
- It fades in by a track of the list with its `light` from 0; under its own sun `light` 1 is the map as bright as it was
  taken, under a star of the list it goes by the distance too (star-system.md, "Light falls").
- `planetSpin` 0.5, the default, is a stand-in, 120 times the Earth's real turn: no caption calls it true.
- `planetHaze` only tints the rim, a look the operator sent back.
- The map (`public/maps/earth.jpg`) loads when such a body is first shown, before a film's first frame; till then the ball is
  ocean blue.
