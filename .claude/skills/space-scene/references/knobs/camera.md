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
- The zoom goes no lower than the whole picture: for a wider sky, use the 3D camera's moves (three-d.md).
- A blast's `cameraKick` (supernova.md) multiplies the zoom.
- Labels and graphics that ride on the scene follow the camera.
- A pan or a 3D move is a track like any other: ease it for a glide, give it the hold ease for a cut.
- In a film a camera key's default ease is a camera operator's (the circle, the head, the moves, the roll,
  `cameraZoom`, `cameraX`, `cameraY`, `cameraPair` and `gridTilt`): a move starts and lands with no jolt,
  moves of one key the same way flow through the key between them, and the camera rests only where it
  holds or turns back. The craft of a push and of keeping the hole off the frame's edge: films.md, "The
  camera". Where the hole rests: black-hole.md, "Where the hole is".
