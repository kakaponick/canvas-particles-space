# A neutron star

A body of `starSystem` (star-system.md) whose `face` is `neutron`. Its `radius` is its true size, its `light` the
brightness of its pole, 1 the screen's white; the keys below are one look for every neutron star of the list. Where it
stands is its `stead`:

- `main`, in the hole's place. It has the hole's mass, spin and place, so it needs `blackHoleSize` above 0; leave
  `lensingEnabled` on. No photon ring is drawn round it. A `radius` of 1.14 is
  1.4 Suns in 12 km, three Schwarzschild radii. `second` is the same in the second hole's place (companion.md), its
  `radius` still in the main hole's shadow radii, so as dense a star there is 1.14 × `companionSize`: one of each are two
  neutron stars that go round each other.
- `orbit`, the default: on an orbit of its own round the hole or beside it, by its own `mass`.

`neutronBeam` 0, the default, draws no radio beams; above it every one of them has its two, but only the star in `main`
is aimed by `spinTilt`, `spinAxis` and `neutronPhase` as told below: one on an orbit turns about an axis of its own, one
in `second` about the second hole's (the main one's while that hole does not spin), and both start from a phase of their
own, so a shot that needs a beam at a given place puts its star in `main`. The dipole's loops (`fieldLines`,
`neutronLoopLight`) and a script's word pulsar are the star's in `main` alone, and no check says so.

```json
{ "duration": 8, "warmup": 0, "settings": { "fieldEnabled": false, "blackHoleSize": 14,
  "starSystem": [{ "name": "Star", "face": "neutron", "stead": "main", "radius": 1.14 }] } }
```

Keys: the star `starSystem`; its heat `neutronHeat`, `neutronCaps`, `neutronTilt`,
`neutronSpot`, `neutronSpotSize`; its turn `neutronTurn`, `neutronPhase` (about `spinTilt`, `spinAxis`); a
pulsar's radio beams `neutronBeam`, `neutronPeriod`, `neutronBeamHeight`, `neutronBeamReach`,
`neutronBeamColor`; its light
`neutronBend`, `neutronShade`, `neutronDoppler`; its dipole's loops (Sheet Marks' `fieldLines`,
`fieldLineFeet`, `fieldLineCount`, `fieldLineLength`) `neutronField`, `neutronTwist`, `neutronLoopLight`,
`neutronLoopWidth`.

- Colour: from some 100 000 K up every heat is one blue white, so `neutronHeat` changes the colour only below
  that (4000 K orange, 6500 K white, 20 000 K pale blue); above it only the heat's ratios across the face
  show: `neutronCaps` 2 is a soft cap, 4 a bright one on a dim star.
- The climb changes the colour only under some 30 000 K: at a million a star squeezed from `radius`
  1.14 to 0.58, the photon sphere, keeps its blue white and 0.71 of its light, while a pole of 6000 K seen from there
  is a dim brown ball, since `light` scales by the pole's light before the climb.
- `neutronTilt` 30 to 60 pulses as the caps sweep round; 0 is steady. `neutronSpot` five times the pole's heat
  is a white spot that saturates, twice a bright cap within the cap. It is kelvin of its own, no multiple of
  the pole's: lower it with `neutronHeat`, or a spot left at millions over a pole cooled to thousands burns
  out as a white blot wider than the star. A spot crossing the middle of a face lit to white is lost in its
  cap: `light` 1 with `neutronCaps` 4.5 and a spot of five times the pole's heat, 16 degrees in
  radius, reads all the way round.
- `neutronTurn` 0.2, the default, is once in 5 s, a magnetar's pace as it is. The turn's Doppler goes by
  `blackHoleSpin`, not `neutronTurn`: a magnetar shows none, so leave `blackHoleSpin` 0 for one; at 0.9 the
  star is near its breakup. A star on an orbit has it by `neutronPeriod`.
- `neutronBend` 1 shows more than half the star (to a far camera 75% at `radius` 1.14, 64% at 1.77, all of
  it below 0.68); it is the star's own, whatever `lensingEnabled` says. The camera sees it from where it stands,
  less the nearer it is: at 1.14, 72% from 62 Schwarzschild radii (`blackHoleSize` 3.7), 69% from the default
  hole's 29, 66% from 19 (`blackHoleSize` 12), whatever `cameraZoom`; a share for a caption is worked out for
  the camera's distance (231 / `blackHoleSize` on a 16:9 frame, lensing.md). Its surface takes what reaches it as a horizon does. Its rim is seen
  `radius` / √(1 - 0.385 / `radius`) out, 1.4 at 1.14: what is laid by the picture (a caption, a clearing) goes by that.
- The far side in a film (`films/far_side/far_side.js`): with `spinTilt` and `neutronTilt` equal, 52 each, the
  spot goes from the middle of the face to 104 degrees round. From 33 Schwarzschild radii a plain ball
  (`neutronBend` 0) shows 84 degrees round, so the spot sets, its core hidden 2.7 s of a ten-second turn; the
  bent star at `radius` 1.14 shows 113, so the core stays on the face by the rim. Tilts of 55 put the spot 3 degrees
  inside that rim, half of it past. Half a turn on, at 0.68, the other pole stands straight behind and is
  drawn as a ring round the rim. The back's 30 degrees take the outer twentieth of the face, so the spot
  needs its halo (Bloom, with `bloomThreshold` 1.8 so the face itself does not glow) to read there.
- `neutronPhase` is where the north pole stands before the star turns, in degrees round the axis: 0 the scene's right
  and, with the axis up the frame, 90 away from a camera at rest, -90 toward it. `neutronTurn` adds to it from the
  warm-up on (half a turn at 0.25 over 2 s), so a film that places the pole has no warm-up: a star needs none.
- A pulsar starts from the `Pulsar` preset. `neutronBeam` 0.8 suits a frame whose edge stands some ten star radii off
  (`blackHoleSize` 4 on a wide frame), 0.4 one whose edge is nearer, where the beam would burn white out to it.
- Its beams' width is `neutronPeriod`'s and, less, `neutronField`'s: 12 is a pulsar's, 9 a millisecond one's; the
  default is a magnetar's and opens them 1.4 times as wide. From the axis to the edge at 12, far out: 3 degrees at 10 s,
  7 at 1, 18 at 0.1, 28 at the Crab's 0.0334; ten star radii out, where a frame shows them, 1, 3, 9 and 16. The bright
  middle is a third of it. Under some 0.02 s the beams trail in a spiral, and at 0.0014 s wind into a glow round the
  star: two beams for a fast pulsar take a longer `neutronPeriod`.
- A beam's far end leaves the frame with `neutronBeamReach` past the corner, 100 / `blackHoleSize` radii off on 16:9.
  One that comes over the camera whites the star's side of the frame, the pulse itself. A camera at rest has it where
  `spinTilt` and `neutronTilt` differ by less than the beam's edge, or sum to 180 as nearly (the south beam); 75 and
  45 keep clear of it at 0.1 s.
- When a beam passes an observer, a film's script asks its word pulsar (the guide's script topic); craft/recipes.md,
  "A pulsar whose beam passes over the Earth", draws the telescope's record and the knocks by it.
- The face is all of the star, as nature has it: no veins, no lit rim, no glow. A halo is Bloom's (bloom.md).
- The sheet is drawn over the finished frame, star included: set `gridClearing` to the rim seen and
  `gridClearingEdge` a little above it to keep the lines off its face. Its well closes in a round bottom
  (space-grid.md).
- The loops need no gas. A magnetar seen whole: `blackHoleSize` 3.5, `radius` 1.35, `fieldLineLength` 16
  (ten star radii), `fieldLineFeet` 3, `fieldLineCount` 6, `blackHoleSpin` 0, `neutronTurn` 0.2,
  `fieldEnabled` false.
- The most twisted look: `neutronTwist` at the slider's top; past a star's largest the field is drawn at that
  largest. The loops wait a frame or two for the table the page fetches, and the caps keep the untwisted heat
  till it comes.
- The twist widens the caps with no lines drawn, slightly: a still shows it only with `fieldLines` 0 and
  `neutronLoopLight` 0 (Loop Light's shells cross the face and ring its rim, so a face found by its bright
  pixels reads larger and darker) and the star a quarter of the frame (`blackHoleSize` 14 at `radius`
  1.35): twist 0 against the top at `neutronCaps` 4, in linear light, brightens 84% of the face, its median
  ×1.054.
- `neutronLoopLight` is a stand-in, off by default (nature's light is X-rays); it lights a loop only out where
  `neutronField` resonates, so a short loop stays dark.
- Along a film a track of `starSystem` moves a star's `light` and, in a hole's place, its `radius` from key to key as
  numbers move (star-system.md, "Along a film").
- A star the camera passes into: fade its `light` before it fills the frame (a lit ball grown to the frame's
  edges flashed gold, mean brightness 30 to 108 and back in half a second), bring `radius` down to 0.58
  as it darkens so the dark disc lands on the shadow's edge, then shrink `blackHoleSize` to 0 over a few
  tenths of a second, the shadow closing like an iris.
