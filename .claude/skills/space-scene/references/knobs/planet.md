# A planet in the hole's stead

Needs `planet` above 0; a hole still forming (`blackHoleFormed` below 1) grows the planet with it. A said
look. Its air, `planetHaze`, only tints the rim, a look the operator sent back: an Earth that must look
real is the scene's `earth` where it fills the shot (earth.md), and a film's globe, a shape, where it stands
among others or beside the hole (craft/shapes.md).

Keys: `planet`, `planetSurface`, `planetMass`; its face `planetLatitude`, `planetLongitude`, `planetRoll`,
`planetSpin`; its sun and air `planetSunX`, `planetSunY`, `planetNight`, `planetHaze`, `planetHazeColor`,
`planetTwilightFrom`, `planetTwilightFull`; `planetParallax` (film mode).

- The scene draws it after the lens, the shadow and the rings, which it hides, so a reel's clips that set the
  same keys show the same Earth. A circle of radius `planetSurface` at the hole lies on its rim; lengths keep
  their unit (knobs.md).
- The Earth's look is `planetMass` 0, not `lensingEnabled` false. At `planetMass` 1, the default, it is the
  hole's own mass: at `planetSurface` 2.5 the lensed grid bends hard round it (15 degrees at the surface), at
  40 barely. At a quarter of the mass the Einstein ring is 0.47 of the hole's from the default camera.
- Under a light planet or a large one the dish is shallow: at `planetSurface` 2.5 it is 0.2 of the throat's
  depth, so a dish that reads takes `gridDepth` near 4 (a stand-in) and a camera low over the sheet
  (`cameraPitch` -70 or so).
- Its matter's light goes by its mass: round a light planet `fieldOrbitHeat` makes a cool, dim disc at its
  surface (the hottest ring lies deep inside), black at 0.
- Still the hole's whatever `planetMass` says: the photon ring (under the planet; switch `ringEnabled` off),
  the spin's drag, a second hole with its own mass and lens. The traced disc (`flowTrace`) is drawn only at
  `planetMass` 1. The light on the sheet (the flash, Sheet Marks) was not looked at under a lighter planet.
- `horizonScale` counts only above `planetSurface`: the surface takes what reaches it.
- Its latitude, longitude, roll and sun are told for the rest camera (`cameraYaw`, `cameraPitch` and
  `cameraFloat` 0): a film that wants it as set keeps it there. The camera circles it with its sun fixed, so
  its night side comes round.
- `planetSpin` 0.5 is a stand-in, 120 times the Earth's real turn: no caption calls it true.
- The lens does not bend its own face, and places on a sheet laid on it stand where the sheet is drawn, not on
  the ball.
- The map (`public/maps/earth.jpg`) loads when a planet is first shown, before a film's first frame; till then
  the ball is ocean blue.
