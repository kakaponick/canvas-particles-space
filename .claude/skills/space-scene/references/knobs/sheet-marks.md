# Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

Need a hole: with none there is no sheet to lay them on. The sheet's lines need not show (`gridSheet` 0 keeps
its surface and pose). The turn arrow and the rings need `blackHoleSpin` above 0; the field's lines the field
`fieldKind` picks, a star (`neutronStar`) for its dipole or `magnet` above 0 for the jets'.

They ride the camera, the well, the tilt and the body; a line behind the body hides inside its outline (the
shadow, or `neutronSurface`), one nearer the camera passes in front.

Keys: the path `lightPath`, `lightPathRun`, `lightPathSourceX`, `lightPathSourceY`, `lightPathObserverX`,
`lightPathObserverY`, `lightPathSide`, `lightPathWidth`, `lightPathArrow`,
`lightPathColor`; its straight twin `lightPathStraight`, `lightPathStraightWidth`, `lightPathDash`,
`lightPathStraightColor`; the axis `spinAxisLine`, `spinAxisLength`, `spinAxisDash`, `spinAxisWidth`,
`spinAxisColor`, its arrow `spinAxisTurn`, `spinAxisTurnAt`, `spinAxisTurnArc`, `spinAxisHead`; the drag's
rings `dragRings`, `dragRingCount`, `dragRingInner`, `dragRingGap`, `dragRingPace`, `dragRingArcs`,
`dragRingArc`, `dragRingWidth`, `dragRingHead`, `dragRingColor`; the field's lines `fieldLines`,
`fieldLineFeet`, `fieldLineCount`, `fieldLineLength`, `fieldKind`, `fieldLinePace`, `fieldLineTwist`,
`fieldLineWidth`, `fieldLineDash`, `fieldLineColor`.

- The path is a ray of the flash's own field (sheet-light.md): `gridFrontStrength` above 1, a zone
  `gridFrontField` and `gridFrontFieldEven` bend it as they bend the flash and its photons.
- The path passes the hole at its impact parameter, never inside the throat's rim: a source or an observer at
  the rim or within it has no path. Source and observer a few radii out bend it tens of degrees, growing as
  the square root of their distance from the body.
- The far side's path, bent further, is taken by a star's surface when source, body and observer stand nearly
  in a line; a side no ray reaches draws no path, and a caption at { light: ... } shows nothing.
- `lightPathSide` at `cameraYaw` 0 and a `cameraPitch` below 0: light going right that passes the body on the
  side toward the camera, under it on the screen, is -1.
- `spinAxisLength` runs both ways from the centre: under a bottom caption its foot needs to end above the words,
  which `cameraY` below 0 lifts the hole for (films/yarn: -0.5 with Axis Length 4 at Zoom 4.4). Seen down the axis
  the turn arrow is a small ring off the hole's centre, by the camera's tilt from the axis.
- The default `spinTilt` 80° lays the axis nearly along the sheet; 0 stands it square to it. The arrow turns
  anticlockwise seen from the axis's tip.
- The rings stand for where matter's light is seen, so the ring at the shadow's edge (`dragRingInner` 1) is
  the photon sphere. At `gravityStrength` 1, the default size and `blackHoleSpin` 0.998 about the sheet's up
  (`spinTilt` 0) it turns once in 1.1 s, the default first ring (2 radii out) in 31 s, one 3 radii out in 2.0
  minutes, one 5 out in 10.4 minutes. A turn takes longer as `blackHoleSize` and the cube of `gridWellWidth`,
  shorter as the square root of `gravityStrength` and the spin about the sheet's up: at the default `spinTilt`
  80° 5.8 times as long. `dragRingPace` in the tens gives a turn a few seconds long a few radii out.
- The field's lines are the diagram of `magnet` (particles.md, "Magnetic field: jets out of a disc's gas"), or
  a star's dipole (neutron-star.md). Many wound lines hide each other: 2 rings of 4 lines read, 3 of 6 are a
  spring.
- A film's words stand at them: { light: share } along the bent path (0 the source, 1 the observer, in the
  light's time), { straight: share } along its twin, { axis: radii } along the axis.
- A track that moves the path's source retraces it every frame it moves, about 3 ms.
