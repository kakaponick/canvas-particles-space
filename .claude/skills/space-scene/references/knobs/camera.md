# Camera: zoom, pan and cuts of the picture

A pan (`cameraX`, `cameraY`, `cameraPair`) needs `cameraZoom` above 1: it moves a window inside the picture
the scene draws and stops at its edge, (1 - 1 / zoom) / 2 of the frame each way. A film that pans and never
zooms in is told so; to move the picture at a zoom of 1, move the hole (`blackHoleX`, `blackHoleY`).

Keys: `cameraZoom`, `cameraX`, `cameraY`, `cameraPair`; what counts as a cut, `cameraCutZoom`,
`cameraCutShift`, `cameraCutTurn`; the frame in metres, `frameMetres` (knobs.md, "The unit everything is
measured in").

- The zoom is a longer lens, not a nearer camera: it widens every stroke with the rest (at `cameraZoom` 4.5 a
  disc close up is one pale mass). A close 3D shot whose strokes stay thin is `cameraMoveIn`. The title and
  a blast's dust are the two things that soften when magnified.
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

`cameraFall`, `cameraFallFree`, `cameraFallLook`: the sky seen by a camera that goes straight down to the hole.
`cameraFall` is its distance to the centre in Schwarzschild radii: 1 the horizon, 0 the scene's own camera again.

- `cameraFallFree` 0 hovers, lowered as on a rope: the picture most films give of a fall. The dark is half the
  view at 1.5 and closes over it; the sky is a disc 42 degrees across at 1.02 and a point at 1, all of it bluer.
  At 1 and under the frame is black.
- 1 falls freely and goes inside, down to 0.05 and less: the dark stays under it, half the view at the centre.
- `cameraFallLook` 180 looks straight up, 0 at the hole. The dark's edge, the brightest place, stands hovering at
  45 degrees at 3, 90 at 1.5, 135 at 1.1 and 159 at 1.02, in free fall at 24 at 3, 42 at 1, 53 at 0.5 and 72 at
  0.1: a look near it puts it across the frame.
- A descent as a shot: `cameraFall` from 9 to 1.5 looking near the hole, then to 1.001 in a third of that time as
  `cameraFallLook` turns to 180. `cameraRoll` 90 puts the hole at the right of the frame, -90 at the left.
- The colour: a glowing gas has lines, which go through the rainbow and out of sight; dust (`nebulaReach` 0,
  `nebulaLit` 1) lit by a warm `nebulaStarlight` turns from gold through white to blue. Its light grows a
  thousandfold on the way: `particleBeam` 1.2 to 2 holds the frame, as an eye grown used to it.
- Orbit Angle and Elevation choose which part of the sky lies overhead; Move, Pan and the hole's place do nothing.
- Only the sky is drawn (Stars, Nebula, Cosmic Web, Plasma, Lensed Grid): particles, discs, orbiting stars, a second
  hole, the title and a blast are not, and a spin does nothing.
