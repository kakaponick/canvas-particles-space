# Camera: zoom, pan and cuts of the picture

A pan (`cameraX`, `cameraY`, `cameraPair`) needs `cameraZoom` above 1: it moves a window inside the picture
the scene draws and stops at its edge, (1 - 1 / zoom) / 2 of the frame each way. A film that pans and never
zooms in is told so; to move the picture at a zoom of 1, move the hole (`blackHoleX`, `blackHoleY`).

A pan counts in the hole's radii, so at `blackHoleSize` 0 it moves nothing, and no check says so. To move a picture that
shows no hole (`films/flat_galaxy`):
- **The subject in the middle** (a galaxy): turn the head, `cameraLookPitch` below 0 to lift it, at any zoom; the angle is
  three-d.md's ("turn the head instead"). Under a `cameraRoll` that angle's tangent goes to `cameraLookPitch` times the
  roll's cosine and to `cameraLookYaw` times its sine (the function lift of clip 1).
- **A subject off the middle**, brought in by the zoom: `blackHoleSize` 0.1 with `cameraX` and `cameraY`, whose unit is then a
  thousandth of the frame's short side. From a zoom of some 6 the hole's shadow shows as a black dot, so keep its place on a
  black part of the picture (the function pan of clip 4).

Keys: `cameraZoom`, `cameraX`, `cameraY`, `cameraPair`; what counts as a cut, `cameraCutZoom`,
`cameraCutShift`, `cameraCutTurn`; the frame in metres, `frameMetres` (knobs.md, "The unit everything is
measured in").

- The zoom is a longer lens, not a nearer camera: it widens every stroke with the rest (at `cameraZoom` 4.5 a
  disc close up is one pale mass), and `cameraMoveIn` widens the ones it nears alike. Thin strokes close up are
  `particleSize` divided by the zoom, 1 / `cameraZoom` a pixel on the screen, with `lightEnergy` raised for the
  light their area lost. The title and a blast's dust are the two things that soften when magnified.
- A traced disc (`flowTrace`) is magnified as a finished picture: from a zoom of 3 strokes of a pixel or more
  stand in blocks along its rim (seen at 3.7 with strokes of 1.3 px and of 2.1 px), while `flowASize` 0.3, the
  slider's lowest, stays smooth up to a zoom of 16.
- The zoom goes no lower than the whole picture: for a wider sky, use the camera's moves (three-d.md).
- A blast's `cameraKick` (supernova.md) multiplies the zoom.
- Labels and graphics that ride on the scene follow the camera.
- A pan or a move is a track like any other: ease it for a glide, give it the hold ease for a cut.
- In a film a camera key's default ease is a camera operator's (the circle, the head, the moves, the roll,
  `cameraZoom`, `cameraX`, `cameraY` and `cameraPair`): a move starts and lands with no jolt,
  moves of one key the same way flow through the key between them, and the camera rests only where it
  holds or turns back. The craft of a push and of keeping the hole off the frame's edge: films.md, "The
  camera". Where the hole rests: black-hole.md, "Where the hole is".

## Down into the hole

`cameraFall`, `cameraFallFree`, `cameraFallLook`, `cameraFallTurn`: the sky seen by a camera that goes straight down to the hole.
`cameraFall` is its distance to the centre in Schwarzschild radii: 1 the horizon, 0 the scene's own camera again.

- `cameraFallFree` 0 hovers, lowered as on a rope: the picture most films give of a fall. The dark is half the
  view at 1.5 and closes over it; the sky is a disc 42 degrees across at 1.02 and a point at 1, all of it bluer.
  At 1 and under the frame is black.
- 1 falls freely and goes inside, down to 0.05 and less: the dark stays under it, half the view at the centre.
- `cameraFallTurn` turns the camera about the vertical, to the right: at Look 90 a pan along the dark's edge, at 0 and 180
  a spin of the picture about its middle.
- `cameraFallLook` 180 looks straight up, 0 at the hole, under 0 the other side upside down. The dark's edge, the brightest place, stands hovering at
  45 degrees at 3, 90 at 1.5, 135 at 1.1 and 159 at 1.02, in free fall at 24 at 3, 42 at 1, 53 at 0.5 and 72 at
  0.1: a look near it puts it across the frame.
- A descent as a shot goes by the dark's edge, not by the distance: from 1.1 to 1 the dark closes over 45 degrees, so
  an even distance rushes at the end, and a distance and a look keyed apart stop and jerk, which the film's check
  names with its seconds. These keys close the dark steadily with the look on its edge, slower into the point
  (hovering, 15 s; for another length scale the seconds of both tracks alike). `cameraRoll` 90 puts the hole at the right of the frame, -90 at the left.

  ```json
  { "duration": 15, "warmup": 0, "preset": "Above the Horizon", "settings": { "cameraRoll": 90 }, "tracks": {
    "cameraFall": [[0, 9], [1, 7.2568], [2, 4.5128], [3, 2.9709], [4, 2.2363], [5, 1.8411], [6, 1.5908], [7, 1.4114], [8, 1.2724], [9, 1.1601], [10, 1.0774], [11, 1.0329], [12, 1.0121], [13, 1.0021], [14.2, 1]],
    "cameraFallLook": [[0, 13.8], [1, 17.4], [2, 28.6], [3, 46.1], [4, 67.6], [5, 89.9], [6, 111.5], [7, 131.8], [8, 150.3], [9, 165.8], [10, 175.6], [11, 179.1], [12, 179.9], [14, 180]] } }
  ```

- The colour: a glowing gas shines in lines, so in free fall it stands in bands of the spectrum, and hovering all of it
  takes one colour after another; dust (`nebulaReach` 0, `nebulaLit` 1) lit by a warm `nebulaStarlight` turns from gold
  through white to blue, with no bands.
- The brightness: `cameraFallExposure` 1 holds the mean of the sky the camera sees, as an eye grown used to it, so the
  clouds keep their detail down to the point; at 0 the disc is one white from 1.03 on (starlight grows two hundredfold there,
  a hundred thousandfold by the point). In free fall the rim beside the dark stays the brightest and the sky overhead dim.
- `cosmicBackground` is the heat of the Big Bang's afterglow, 2.725 today. Hovering, it outshines the stars from
  1.000007 down, the sky under a degree across: dull red, orange, then the white of the last point. For a shot of it make the
  young universe's sky, `cosmicBackground` 20: from 1.0004, the sky 6 degrees across. Such depths are a track's: a film's starting settings stop at the slider's 0.001.
- `blackHoleSpin`: over the equator (the axis square to the way down: `spinTilt` 90 with the orbit at rest) the dark is
  flat on the side whose space comes toward the camera, an egg at 0.95 as it closes, and the sky winds round it. Hovering
  still ends at 1, above the horizon, and there the sky draws together 90 degrees off straight up, toward the side the
  turn comes from: a look plane that holds that side (`spinAxis` -90 at `cameraRoll` 0) keeps it in the frame, `cameraFallLook`
  88 at the end. Over a pole the dark is round and one hovers to the horizon.
- Free fall round a spin ends at the second horizon, (1 - sqrt(1 - a^2)) / 2: 0.28 at 0.9, 0.34 at 0.95; black under it.
  The bluest light stands on the dark's edge at the side the turn comes from, and grows without end as it nears.
- Orbit Angle and Elevation choose which part of the sky lies overhead and, round a spin, how far from its axis the
  camera goes down; Look turns the sky with the hole; Move, Pan and the hole's place do nothing.
- Only the sky is drawn (Stars, Nebula, Cosmic Web, Plasma, Lensed Grid): particles, discs, orbiting stars, a second
  hole, the title and a blast are not.
