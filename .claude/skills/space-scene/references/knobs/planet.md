# A planet in the hole's stead

A hole still forming, `blackHoleFormed` below 1, grows the planet with it. A said look: no warm-up.

| What you want | Keys |
|---|---|
| The planet, its light, and its radius in shadow radii | `planet`, `planetSurface` |
| Its mass, as a share of the hole's: what its pull, its lens and its well go by | `planetMass` |
| The place of its map that faces the camera, and how its north is turned on the picture | `planetLatitude`, `planetLongitude`, `planetRoll` |
| How fast it turns about its axis | `planetSpin` |
| Where its sun stands, its night, its air | `planetSunX`, `planetSunY`, `planetNight`, `planetHaze`, `planetHazeColor` |
| How far the camera swings round it at a phone's tilt (film mode) | `planetParallax` |

- The scene draws it, not a shape over the frame: the composite pass paints the Earth's map (NASA's Blue Marble with
  its clouds) on a ball at the hole, after the lens, the shadow and the rings and before what stands in front in 3D.
  It covers all that lies behind it, the shadow and the photon ring included; below 1 `planet` dims it and never
  lets the hole through, and a film's fade fades it with the picture. Nothing is laid over the frame for it, so a
  reel's clips that set the same keys show the same Earth.
- `blackHoleSize` stays the unit under it: every place at the hole, a circle's radius in radii and every
  length of knobs.md, "The unit everything is measured in", keeps its meaning with the planet there; a circle of radius `planetSurface` at the hole
  lies on its rim.
- Its mass is `planetMass` of the mass of a hole that size, and outside its surface the pull, the lens and
  the sheet's well are that mass's. At `planetMass` 1, the default, it is the hole's own: at `planetSurface` 2.5 the
  Lensed Grid bends hard round it (light grazing it turns by 15 degrees), at 40 it barely bends, and the
  field falls to it as to a hole. At 0 it is a planet, which weighs nothing beside a hole its size: the
  Lensed Grid stands straight behind it, the field flies straight past and ends only where it meets the
  surface, the orbiting stars drift off, the sheet lies flat. Between them: the Einstein ring is the one
  the rays of that mass draw (the hole's narrowed by the root of the mass from far away; 0.47 of it at a
  quarter of the mass from the default camera), the pull and the clocks' slowing go by the mass, and the
  well is the one a hole that many times smaller dents, so under a light planet a dish that reads takes
  `gridDepth` raised (a stand-in, as knobs.md's table of nature says). `lensingEnabled` false is no longer the
  way to the Earth's look: `planetMass` 0 is.
- The field's light goes by it too: near a lighter planet `gravityRedshift` dims and reddens the particles
  only as much as that mass's well does (nothing at 0), and `fieldOrbitHeat` gives matter in orbit the heat
  of a disc round that mass, whose hottest ring lies at 1.36 times the mass's own last stable orbit, deep
  inside the planet: round a light planet a disc is cool and dim at its surface, and black at 0.
- Still the hole's, whatever `planetMass` says: the photon ring (under the planet; switch `ringEnabled` off),
  the spin's drag as far as `blackHoleSpin` is set, and a second hole, which keeps its own mass and lens
  (beside one, `threeDImage` moves a lighter planet's matter as a hole's would). The traced disc
  (`flowTrace`) is drawn only at `planetMass` 1; below it the flows are strokes. The light on the sheet (the
  flash, Sheet Marks) was not looked at under a lighter planet.
- What reaches its surface is taken, as at a horizon: the field's particles, the orbiting stars (`horizonScale`
  counts only above `planetSurface`). The ring they feed is hidden under it.
- The sheet (space-grid.md) takes its surface as a star's: the main well closes in a round bottom under it, a dish with
  no throat (a hole's throat goes on down where the dish ends); the lines within its surface lie inside it and are
  not drawn, those behind it clear round its rim as `gridClearing` clears round a shadow, measured in its radius,
  and the near rim of the dish passes in front of it. The dish is shallow beside a large
  planet: at `planetSurface` 2.5 it is 0.2 of the throat's depth at the surface, so a dish that reads takes
  `gridDepth` near 4 and a tipped sheet (`gridTilt` 70 or so).
- In 3D it stands in the scene as the rest camera (`cameraYaw` 0, `cameraPitch` 0) sees it: Facing Latitude and
  Longitude, Roll and the sun are told for that camera, and the default 3D camera shows
  it from there; the camera circles it, its sun staying put, so its night side comes round. A film that wants it as
  set gives `cameraYaw` 0, `cameraPitch` 0 and `cameraFloat` 0.
- `planetSpin` positive turns it as the Earth turns, west to east, so the longitude at its middle falls: 0.5 is a
  slow turn that reads as the Earth's own (the real Earth turns 0.0042 degrees a second).
- Its face is drawn as a disc seen from afar: the lens does not bend its own picture, and a sheet laid on it
  (places on the sheet) stands where the sheet is drawn, not on the ball.
- The Earth is its one map now (`public/maps/earth.jpg`); the page reads it the first time a planet is shown and a
  film before its first frame, and until then the ball is the ocean's blue.
