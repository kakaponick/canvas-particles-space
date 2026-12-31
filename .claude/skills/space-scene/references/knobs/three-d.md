# Camera: its place round the hole, and the field as the volume it sees

The camera changes the view, not the law. Straight on is `cameraYaw` 0 and `cameraPitch` 0, looking down the
line of flight; `cameraFloat` 0 with it holds the frame still.

Keys: the circle `cameraYaw`, `cameraPitch`, `cameraSpin`; off the circle `cameraRoll`,
`cameraLookYaw`, `cameraLookPitch`, `cameraMoveRight`, `cameraMoveUp`, `cameraMoveIn`; a hand `cameraFloat`,
`cameraFloatRate`, `cameraFloatAside`, `cameraFloatUp`, `cameraFloatTremor`, `cameraBank`, `cameraBankLag`,
`cameraBankMax`; what its own speed makes of the picture `cameraOwnSpeed`; the nearest its pivot may lie `threeDNearest` (a share of `farZ`).

- The camera circles the hole half the frame's long side over the shadow's radius away: about 11 radii at the
  default size in a wide or a vertical frame, about 6 in a square one. `cameraMoveIn` near that distance is at
  the shadow; past it the hole is behind the camera and its shadow, lens, ring and orbits are gone while the
  particles fly on. A move in is a real approach: the lens's camera comes nearer too.
- A position is a place in the scene, where the camera straight on sees the hole at that share of the
  frame; the camera's keys then move it as everything else: `cameraMoveIn` magnifies its offset from the
  middle, so a hole set low leaves the frame as the camera closes in, and `cameraRoll` turns it (in 16:9 under
  a roll of 90 the hole stands at x = 0.5 + (`blackHoleY` - 0.5) × 9 / 16 and y = 0.5 - (`blackHoleX` - 0.5) ×
  16 / 9; under -90 both signs turn). For a hole off the middle in a close shot turn the head instead, which
  holds at any distance: the tangent of its angle is the offset in pixels over half the long side, so in 16:9
  `cameraLookPitch` 18 stands the hole at 0.79 of the height and 21 at 0.84.
- A full circle is `cameraYaw` keyed from -180 to 180, or `cameraSpin`.
- The sky stands still in the scene (stars and nebula on a sphere, the lensed grid on a box) and crosses the
  frame as a real sky does, faster at the edges; behind the camera is another sky. A spinning hole's flat side
  and leaning rings turn with the view.
- `cameraRoll` turns the ring's bright side (`ringSide`) with the picture; the circle and the head move it
  only through `ringSpinFollow`.
- A camera in motion sees the sky crowd ahead of it, brighter and bluer, by `cameraOwnSpeed`, the share of its speed
  that shows: none at 0, all of it at 1, as in `Nature`. What carries it counts, `cameraSpin` and a film's keys of
  `cameraYaw`, `cameraPitch` and the three moves; the head, the roll and the hand do not. It is taken over the scene's light, which
  crosses 1.2 of the frame's short side a second at the hole's distance; round the Earth over true light, too small to
  see. At the default size a move of a shadow's radius a second is about 0.07 of light's speed, and a turn round the
  hole of 18° a second about 0.23 in a wide or a vertical frame. The seconds are the scene's: keys under slow motion at
  0.1 count ten times as fast. Past light's speed it is seen at 0.99 of it, and a fast swing round the hole or move
  aside darkens the frame. Matter stands in a flat picture, so ahead of a fast
  flight in (past half of it) the frame's corners hold sky and no field.
- A hand: `cameraFloat` 1 for a nervous close shot, `cameraBank` 0.2 for a drone's swoop, both 0 for a
  locked-off tripod.
- A fly-by: `cameraMoveRight` held at a few radii while `cameraMoveIn` runs from below 0 to past the camera's
  distance D, the head on the bearing to the hole, so once past it looks back at it. The bearing turns fastest as
  the camera passes, so a linear turn loses the hole for seconds; with the camera moved right the head turns
  left, below 0. With the field off (next point), at `blackHoleSize` 8 in 16:9:

  ```js
  const D = 11.1, aside = 3, inAt = u => -6 + 24 * u, bearing = u => -Math.atan2(aside, D - inAt(u)) * 180 / Math.PI
  set({ fieldEnabled: false, cameraMoveRight: aside, cameraMoveIn: inAt(0), cameraLookYaw: bearing(0) })
  drive({ cameraMoveIn: (s, u) => inAt(u), cameraLookYaw: (s, u) => bearing(u) }, 8)
  ```
- A head turned square to the flight burns the whole frame white while the field is on: `cameraLookYaw` or
  `cameraLookPitch` from 84 to 89 degrees either way at `cameraYaw` and `cameraPitch` 0 (83 and 90 draw), from
  about 70 in the fly-by above at `cameraPitch` -72 (docs/artifacts, "The whole frame white at a head turn").
  Keep the head short of it, or draw the shot with `fieldEnabled` false; the render's picture lines call such a frame
  all burnt to white.
- A blast that bears the field (`blastBirth`) reveals it in a sphere growing from the blast.

## The camera flown by formulas

`loops` leads any slider by a line of arithmetic, on the page, in a preset and in a film alike; its description is the
language. In a film script the word is loop(), which starts at any second, goes so many rounds or to the film's end, and takes
a function of your own too. The `Barrel Roll` preset is this flight:

```json
{ "duration": 18, "warmup": 0, "preset": "Traced Disc", "settings": { "cameraFloat": 0, "starsBrightness": 1.5, "loops": [
  { "key": "cameraYaw", "formula": "from + 360 * u - 25 * sin(2 * turn)", "seconds": 18 },
  { "key": "cameraPitch", "formula": "from + 60 * sin(turn)", "seconds": 18 },
  { "key": "cameraRoll", "formula": "from + 360 * ease(2.5 * u - 1) + 35 * sin(2 * turn)", "seconds": 18 },
  { "key": "cameraMoveIn", "formula": "path(-3, 4, 0, 6)", "seconds": 18 },
  { "key": "cameraLookYaw", "formula": "from + 12 * sin(3 * turn)", "seconds": 18 }
] } }
```

The parts of a flight, each a formula of its key:

```
a circle that hurries and lingers       cameraYaw        from + 360 * u - 25 * sin(2 * turn)
climbing over and diving under          cameraPitch      from + 60 * sin(turn)    (the setting itself near -80: the traced
                                        disc or the sheet is edge on near -90, and from 0 the camera stays on one side)
a lean into each swing                  cameraRoll       from + 40 * sin(2 * turn)
one barrel roll, level before and after cameraRoll       from + 360 * ease(2.5 * u - 1)
a ring drawn by the camera's place      cameraMoveRight  from + 3 * cos(turn)
                                        cameraMoveUp     from + 3 * sin(turn)    (2 * turn: a figure of eight)
a plunge and a climb                    cameraMoveIn     path(-3, 4, 0, 6)
a trembling hand, on any of them        + 3 * noise(24) on an angle, tenths on a move, which is in radii;
                                        another seed for each key: noise(24, 2)
cuts between two stands                 u < 0.5 ? -40 : 70, the same shares on every key
```

- Give every key of a flight one length, or lengths in a whole proportion, and the flight closes. A formula that leaps once a
  round or runs off its slider is named by the `loops` of what set answers and by a film's check; the leap of a cut
  between two stands is named too, and is meant: leave it.
- A sway laid over a circle turns it back for a moment once its size times its waves passes 57: 25 * sin(2 * turn) lingers,
  40 * sin(2 * turn) goes backwards twice a round. Its sign picks where it hurries: above, where
  the climb rests at its top and foot, so the flight never stands still.
- What makes one dizzy is the roll against something level: a disc or the sheet reads at every angle, where a
  lattice nine cells deep seen from inside is a frame full of lines.

## The sheet seen by the camera

The camera sees the sheet where space-grid.md lays it, with the parallax of its near and far parts.

- Straight on (`cameraYaw` 0, `cameraPitch` 0): face on, rings round the shadow.
- The familiar view, the well hanging down the screen into the shadow: at `cameraYaw` 0, `cameraPitch` -20 to
  -66. A positive pitch reads as a mound with the hole on top, and a turn off 0 leans the sheet's horizon.
- Past about -55 with a well 2 deep or more, raise the camera too: `cameraMoveUp` 1.5 to 3.5 lowers the hole in
  the frame and looks over the sheet into the mouth. `cameraLookPitch` lowers the hole as much and leaves the
  camera under the flat, which shows its underside.
- A camera less than the well's depth back along the flight (past about 57° at `gridDepth` 2.4, 74° at 1.2)
  has passed through the sheet and sees the well from outside. `cameraPitch` -89 is the textbook's cut: the
  sheet edge on, the funnel hanging from it down to the hole.
- From behind (`cameraYaw` 180): the funnel's outside, its tip toward the camera.
- Looking into the funnel, its near wall passes in front of the lower part of the shadow.
- A second hole's well stands where that hole falls on the plane; a pair tilted out of the equator dents the
  sheet under each hole, and that well's bottom stays off its hole.
- A move through the sheet cuts what lies behind the camera or nearer than its nearest.
