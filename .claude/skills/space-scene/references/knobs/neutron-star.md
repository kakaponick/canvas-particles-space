# A neutron star in the hole's stead

Needs `neutronStar` above 0 and a hole under it: the star has the hole's mass, so leave `lensingEnabled` on
and switch the photon ring off (`ringEnabled` false), which a star has not.

Keys: the star `neutronStar`, `neutronSurface`; its heat `neutronHeat`, `neutronCaps`, `neutronTilt`,
`neutronSpot`, `neutronSpotSize`; its turn `neutronTurn` (about `spinTilt`, `spinAxis`); its light
`neutronBend`, `neutronShade`, `neutronDoppler`; its dipole's loops (Sheet Marks' `fieldLines`,
`fieldLineFeet`, `fieldLineCount`, `fieldLineLength`) `neutronField`, `neutronTwist`, `neutronLoopLight`,
`neutronLoopWidth`.

- Colour: from some 100 000 K up every heat is one blue white, so `neutronHeat` changes the colour only below
  that (4000 K orange, 6500 K white, 20 000 K pale blue); above it only the heat's ratios across the face
  show: `neutronCaps` 2 is a soft cap, 4 a bright one on a dim star.
- The climb changes the colour only under some 30 000 K: at a million a star squeezed from `neutronSurface`
  1.4 to the photon sphere keeps its blue white and 0.71 of its light, while a pole of 6000 K seen from there
  is a dim brown ball, since Neutron Star scales by the pole's light before the climb.
- `neutronTilt` 30 to 60 pulses as the caps sweep round; 0 is steady. `neutronSpot` five times the pole's heat
  is a white spot that saturates, twice a bright cap within the cap. It is kelvin of its own, no multiple of
  the pole's: lower it with `neutronHeat`, or a spot left at millions over a pole cooled to thousands burns
  out as a white blot wider than the star. A spot crossing the middle of a face lit to white is lost in its
  cap: Neutron Star at 1 with `neutronCaps` 4.5 and a spot of five times the pole's heat, 16 degrees in
  radius, reads all the way round.
- `neutronTurn` 0.2, the default, is once in 5 s, a magnetar's pace as it is. The turn's Doppler goes by
  `blackHoleSpin`, not `neutronTurn`: a magnetar shows none, so leave `blackHoleSpin` 0 for one; at 0.9 the
  star is near its breakup.
- `neutronBend` 1 shows more than half the star (to a far camera 75% at `neutronSurface` 1.4, 64% at 2, all of
  it below 1.03); it is the star's own, whatever `lensingEnabled` says. The camera sees it from where it stands,
  less the nearer it is: at 1.4, 72% from 62 Schwarzschild radii (`blackHoleSize` 3.7), 69% from the default
  hole's 29, 66% from 19 (`blackHoleSize` 12), whatever `cameraZoom`; a share for a caption is worked out for
  the camera's distance (231 / `blackHoleSize` on a 16:9 frame, lensing.md). Its surface lies inside the rim
  seen (at 1.41 three Schwarzschild radii out, 1.15 shadow radii), and takes what reaches it as a horizon does.
  A setting lands on the slider's step of 0.05, so 1.03 is reached by a track's key alone.
- The far side in a film (`films/far_side/far_side.js`): with `spinTilt` and `neutronTilt` equal, 52 each, the
  spot goes from the middle of the face to 104 degrees round. From 33 Schwarzschild radii a plain ball
  (`neutronBend` 0) shows 84 degrees round, so the spot sets, its core hidden 2.7 s of a ten-second turn; the
  bent star at 1.4 shows 113, so the core stays on the face by the rim. Tilts of 55 put the spot 3 degrees
  inside that rim, half of it past. Half a turn on, at 1.03, the other pole stands straight behind and is
  drawn as a ring round the rim. The back's 30 degrees take the outer twentieth of the face, so the spot
  needs its halo (Bloom, with `bloomThreshold` 1.8 so the face itself does not glow) to read there.
- The turn has no key for its phase: it adds up while `neutronTurn` runs, from a start a tracer finds (at
  equal tilts the spot is farthest round the back 0.26 of a turn in). A film puts the spot where it wants
  it at a second by the pace it gives the turn while the picture is still dark.
- The face is all of the star, as nature has it: no veins, no lit rim, no glow. A halo is Bloom's (bloom.md).
- The sheet is drawn over the finished frame, star included: set `gridClearing` to `neutronSurface` and
  `gridClearingEdge` a little above it to keep the lines off its face. Its well closes in a round bottom
  (space-grid.md).
- The loops need no gas and no `magnet`: `fieldKind` "by body", the default, gives a star its dipole. A
  magnetar seen whole: `blackHoleSize` 3.5, `neutronSurface` 1.6, `fieldLineLength` 16 (ten star radii),
  `fieldLineFeet` 3, `fieldLineCount` 6, `blackHoleSpin` 0, `neutronTurn` 0.2, `fieldEnabled` false,
  `ringEnabled` false (films/_lab_ keeps such scenes).
- The most twisted look: `neutronTwist` at the slider's top; past a star's largest the field is drawn at that
  largest. The loops wait a frame or two for the table the page fetches, and the caps keep the untwisted heat
  till it comes.
- The twist widens the caps with no lines drawn, slightly: a still shows it only with `fieldLines` 0 and
  `neutronLoopLight` 0 (Loop Light's shells cross the face and ring its rim, so a face found by its bright
  pixels reads larger and darker) and the star a quarter of the frame (`blackHoleSize` 14 at `neutronSurface`
  1.6): twist 0 against the top at `neutronCaps` 4, in linear light, brightens 84% of the face, its median
  ×1.054.
- `neutronLoopLight` is a stand-in, off by default (nature's light is X-rays); it lights a loop only out where
  `neutronField` resonates, so a short loop stays dark.
- A star the camera passes into: fade its light before it fills the frame (a lit ball grown to the frame's
  edges flashed gold, mean brightness 30 to 108 and back in half a second), bring `neutronSurface` down to 1
  as it darkens so the dark disc lands on the shadow's edge, then shrink `blackHoleSize` to 0 over a few
  tenths of a second, the shadow closing like an iris.
