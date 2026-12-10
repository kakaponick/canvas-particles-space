# 3D View: the field as a volume, and the camera round the hole

| What | Keys |
|---|---|
| The field as a volume, seen from around the hole | `threeD` |
| Where the 3D camera stands: around the hole, above or below it, and how fast it circles on its own | `cameraYaw`, `cameraPitch`, `cameraSpin` |
| The 3D camera off its circle: its roll, its head turned right and up from the hole, and its move right, up and in, in radii | `cameraRoll`, `cameraLookYaw`, `cameraLookPitch`, `cameraMoveRight`, `cameraMoveUp`, `cameraMoveIn` |
| A hand on the 3D camera: the degrees it sways, and how far it leans into a swing round the hole | `cameraFloat`, `cameraBank` |
| That hand's pace; how late the lean follows a swing (seconds) and the fastest swing it leans into (degrees a second) | `cameraFloatRate`, `cameraBankLag`, `cameraBankMax` |
| How much of the 3D column fades at each of its ends, as a share of `farZ` | `threeDEndFade` |
| The nearest point the 3D camera circles, as a share of `farZ` | `threeDNearest` |

- In 3D a position is a place in the scene: where the camera on its circle, with no roll and no move, sees
  the hole at that share of the frame. The camera's own keys then see that place as they see everything:
  `cameraMoveIn` magnifies its offset from the middle, so a hole set low leaves the frame as the camera
  closes in, and `cameraRoll` turns it with the picture (in a 16:9 frame under a roll of 90 the hole stands
  at x = 0.5 + (`blackHoleY` - 0.5) × 9 / 16 and y = 0.5 - (`blackHoleX` - 0.5) × 16 / 9; under -90 both
  signs turn). For a hole off the middle in a close shot turn the camera's head, which holds at any
  distance: the tangent of its angle is the offset in pixels over half the frame's long side, so in a 16:9
  frame `cameraLookPitch` 18 stands the hole at 0.79 of the height and 21 at 0.84.
- `threeD` changes the view and not the law: gravity and the horizon are one with 3D on or off, and 3D off
  is this camera at rest, looking down the line of flight (black-hole.md, "Gravity on the particles"). A
  blast that bears the field (`blastBirth`) reveals it in a sphere that grows from the blast.
- The camera distance: the 3D camera circles the point at `blackHoleDepth` on the line of flight, half the
  frame's long side over the shadow's radius away: about 11 radii at the default size in a wide or a
  vertical frame, about 6 in a square one, nearer for a larger hole. `cameraMoveIn` near that distance is
  at the shadow; past it the hole is behind the camera and its shadow, lens, ring and orbits are not drawn
  while the particles fly on.
- `cameraYaw` 0 looks along the flight and draws what 3D off draws; 90 sees the column flow past the
  hole from the side; 180 looks back up the stream. `cameraPitch` is degrees above (positive) or below.
  Flipping `threeD` cuts from the camera's place to rest or back; to swing instead, key the camera (and
  `gridTilt` with a sheet) to 0 before the switch, or from 0 after it. A full circle is `cameraYaw` keyed from -180 to 180, or `cameraSpin` in degrees
  a second. The point it circles is never nearer than `threeDNearest` of `farZ`: raised above
  `blackHoleDepth` it carries the hole, and the lattice with it, deeper into the column.
- From the side the field is a column with two ends, where particles are born and leave; `threeDEndFade`
  fades both (0 cuts them hard).
- What turns with the camera: the field, the orbits, the flows, the second hole and its waves, and the sky,
  which stands still in the scene round the camera (stars and nebula on a sphere, the lensed grid on a
  box) and crosses the frame as a real sky does, faster at the edges; behind the camera is another sky than
  ahead. A hole without spin looks the same from every side. A spinning hole's axis stands in the scene
  (`spinTilt` and `spinAxis` as seen straight on), so as the camera circles, the shadow's flat side and
  the leaning rings turn with the view.
- The camera is never dead still and leans into its turns: `cameraFloat` (0.3° by default) sways its roll
  and head slowly, as a hand-held camera does, on the scene's own clock, so a film draws the same frames
  each time; `cameraBank` (0.08 by default) rolls it that many degrees for each degree a second it swings
  round the hole, smoothed over `cameraBankLag` (0.4 s). Both are added to the keys' own roll and head. 0 gives the locked-off
  tripod; raise `cameraFloat` to 1 for a nervous, close shot, `cameraBank` to 0.2 for a drone's swoop.
- The circle is where the camera starts; six keys take it anywhere from there, all at 0 the circle alone.
  `cameraRoll` turns the whole picture about the middle of the screen, the ring's bright side (`ringSide`)
  with it; the circle and the head move `ringSide` and `ringDoppler` only through `ringSpinFollow`.
  `cameraLookYaw` and `cameraLookPitch` turn the camera's head: the hole slides off centre, so a shot can
  open on empty space and swing onto the hole, or let the hole cross the frame. `cameraMoveRight`,
  `cameraMoveUp` and `cameraMoveIn` move the camera itself, in radii of the hole at its full size: near
  particles slide past faster than far ones (parallax, which no pan or zoom gives), and a move in is a real
  approach, which brings the lens's camera nearer too. A fly-by is `cameraMoveRight`
  held at a few radii while `cameraMoveIn` runs from below 0 to past the camera distance, with
  `cameraLookYaw` turning to keep the hole in frame; it turns up to 180, so once the camera has passed the
  hole it looks back at it, shadow, lens and all.

## The sheet seen by the 3D camera

The sheet seen by the 3D camera. In 3D the scene's camera sees the sheet where space-grid.md lays it; the
circle, the head, the moves and the roll all act on it, with the parallax of its near and far parts, and
switching `threeD` on cuts from its view with 3D off, tilted by `gridTilt`, to where it lies. What
each place of the camera shows:

- Straight on (`cameraYaw` 0, `cameraPitch` 0): the sheet face on, rings round the shadow, the well going
  straight away; `gridTilt` 0 with 3D off.
- The familiar view, the well hanging down the screen into the shadow, seen into its mouth: `cameraPitch`
  -20 to -50 at `cameraYaw` 0. A positive pitch sees the same well rising up the screen to the hole, which
  a viewer reads as a mound with the hole on top; a yaw turns the well sideways the same way.
- Once the camera is less than the well's depth back along the flight (a steep pitch or yaw: past about 57° at
  `gridDepth` 2.4, 74° at 1.2, sooner with both), it has passed through the sheet to the hole's side and sees
  the well from outside. `cameraPitch` -89 is the textbook's cut: the sheet edge on, a line across the
  frame, and the funnel hanging from it down to the hole.
- From behind (`cameraYaw` 180) the far side: the funnel's outside, its tip toward the camera with the hole
  on it and the flat sheet beyond.
- Where the camera looks into the funnel, its near wall passes in front of the lower part of the shadow
  (the subsection below).
- A second hole's well stands where that hole's place falls on the plane, so a pair tilted out of the
  equator dents the sheet under each hole, and that well's bottom stays off its hole.
- A move through the sheet passes it: what lies behind the camera or nearer than its nearest is cut, as a
  stroke is.
