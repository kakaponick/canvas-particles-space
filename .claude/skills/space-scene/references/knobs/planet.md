# A planet in the hole's stead

Needs `planet` above 0; a hole still forming (`blackHoleFormed` below 1) grows the planet with it. A said
look: no warm-up.

Keys: `planet`, `planetSurface`, `planetMass`; its face `planetLatitude`, `planetLongitude`, `planetRoll`,
`planetSpin`; its sun and air `planetSunX`, `planetSunY`, `planetNight`, `planetHaze`, `planetHazeColor`,
`planetTwilightFrom`, `planetTwilightFull`; `planetParallax` (film mode).

- The scene draws it, after the lens, the shadow and the rings: it hides them all, so a reel's clips that set
  the same keys show the same Earth. A circle of radius `planetSurface` at the hole lies on its rim, and every
  length of knobs.md, "The unit everything is measured in", keeps its meaning.
- The Earth's look is `planetMass` 0, not `lensingEnabled` false. At `planetMass` 1, the default, it is the
  hole's own mass: at `planetSurface` 2.5 the lensed grid bends hard round it (15 degrees at the surface), at
  40 barely. At a quarter of the mass the Einstein ring is 0.47 of the hole's from the default camera.
- Under a light planet the dish needs `gridDepth` raised (a stand-in); beside a large one it is shallow
  anyway: at `planetSurface` 2.5 it is 0.2 of the throat's depth, so a dish that reads takes `gridDepth` near
  4 and a camera low over the sheet (`cameraPitch` -70 or so).
- Its matter's light goes by its mass: round a light planet `fieldOrbitHeat` makes a cool, dim disc at its
  surface (the hottest ring lies deep inside), black at 0.
- Still the hole's whatever `planetMass` says: the photon ring (under the planet; switch `ringEnabled` off),
  the spin's drag, a second hole with its own mass and lens. The traced disc (`flowTrace`) is drawn only at
  `planetMass` 1. The light on the sheet (the flash, Sheet Marks) was not looked at under a lighter planet.
- `horizonScale` counts only above `planetSurface`: the surface takes what reaches it.
- It stands as the rest camera (`cameraYaw` 0, `cameraPitch` 0) sees it: its latitude, longitude, roll
  and sun are told for that camera, and the camera circles it with its sun fixed, so its night side comes
  round. A film that wants it as set gives `cameraYaw` 0, `cameraPitch` 0 and `cameraFloat` 0.
- `planetSpin` 0.5 reads as the Earth's own turn.
- The lens does not bend its own face, and a sheet laid on it (places on the sheet) stands where the sheet is
  drawn, not on the ball.
- The map (`public/maps/earth.jpg`) loads the first time a planet is shown, before a film's first frame; until
  then the ball is the ocean's blue.
