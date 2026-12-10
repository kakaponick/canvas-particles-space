# Camera: zoom, pan and cuts of the picture

`cameraZoom` above 1 for a pan (`cameraX`, `cameraY`, `cameraPair`): a film that pans and never zooms in
is told so.

| What | Keys |
|---|---|
| Magnification around the hole | `cameraZoom` |
| Where a zoomed-in camera looks: radii right of the hole and above it | `cameraX`, `cameraY` |
| Which of two holes it looks at: -1 the main one, 0 their centre, 1 the second | `cameraPair` |
| What counts as a cut of the camera, where the trails start afresh: a zoom, a move of the picture and, in 3D, a turn, each in one frame | `cameraCutZoom`, `cameraCutShift`, `cameraCutTurn` |
| The frame's short side in metres, a power of ten (knobs.md, "The unit everything is measured in") | `frameMetres` |

The camera's rules (the craft of a slow push and of keeping the hole off the frame's edge: films.md, "The
camera"):

- A blast punches `cameraZoom` in for an instant (`cameraKick`, supernova.md); the two multiply.
- The zoom redraws the scene: particles, traces, the ring and the grids stay sharp at any zoom, and while
  the zoom changes the trails streak as a moving camera's would. The title and a blast's dust are the
  two things that soften when magnified. It magnifies a stroke's width with the rest, a longer lens and
  not a nearer camera: at `cameraZoom` 4.5 every stroke is 4.5 times as wide and a disc close up is one
  pale mass. A close 3D shot whose strokes stay as thin as they are from there is `cameraMoveIn`.
- The zoom goes no lower than the whole picture: for a wider sky, use the 3D camera's moves.
- A pan works inside a zoom: the camera is a window into the picture the scene draws, the zoom its size,
  the pan where it looks, and it stops at the picture's edge. Its reach each way is (1 - 1 / zoom) / 2 of
  the frame: a quarter at 2, nothing at 1. To move the picture at a zoom of 1, move the hole (`blackHoleX`,
  `blackHoleY`). The pan is the same with 3D on and off: `cameraX` and `cameraY` move nothing there
  either while the zoom is 1.
- The point the camera looks at stands where the hole would: `cameraX` 3 puts the place 3 radii right of
  the hole there. In a pair the zoom holds the common centre still; `cameraPair` 1 holds the second hole
  still and follows it round its orbit, -1 the main one, and a track from -1 to 1 pans from one to the
  other. Labels and graphics that ride on the scene follow the camera.
- Cuts: a change bigger than `cameraCutZoom` (zoom), `cameraCutShift` (the picture's move, in pixels at the
  hole) or `cameraCutTurn` (a 3D turn, roll or head) in one frame is a cut, and the trails start afresh;
  below them the trails streak. A pan or a 3D move is a track like any other: ease it for a glide, give it
  the hold ease for a cut. Raised to their tops the thresholds never cut, and a jump smears every particle
  across the frame, a whip pan; at 0 any move starts the trails afresh and nothing streaks.
- In a film a camera key's default ease is a camera operator's (the circle, the head, the moves, the roll,
  `cameraZoom`, `cameraX`, `cameraY`, `cameraPair` and `gridTilt`): a move starts and lands with no jolt, and
  moves of one key that follow each other the same way flow through the key between them; the camera rests
  only where it holds or turns back. A path that uses it: films.md, "The camera".

Where the hole rests in the frame and how it is moved there: black-hole.md, "Where the hole is". The 3D camera's circle, head and moves: three-d.md.
