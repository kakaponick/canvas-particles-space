# Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

With no hole there is no sheet to lay them on. The sheet's lines need not show (`gridSheet` 0 keeps its surface and pose); the turn arrow and the rings need `blackHoleSpin`
above 0, the field's lines the field `fieldKind` picks: a star (`neutronStar`) for its dipole, `magnet`
above 0 for the jets'.

What a diagram draws round a body and physics places, worked out by the scene and drawn over the frame
after the sheet, riding its surface (the paths and the rings) or standing in its space (the axis), so each
rides the camera, the well, the tilt and the body; a line behind the body is hidden inside its outline (the
shadow, or `neutronSurface` for a star), one nearer the camera in 3D passes in front.

| What | Keys |
|---|---|
| The traced path of light, its brightness and how much of its trip is drawn | `lightPath`, `lightPathRun` |
| Where it comes from and where it ends, the main well's radii (as { sheet: [x, y] }) | `lightPathSourceX`, `lightPathSourceY`, `lightPathObserverX`, `lightPathObserverY` |
| Which side of the body it passes; the field it is traced through, × the real one | `lightPathSide`, `lightPathStrength` |
| Its stroke, its arrowhead, its colour | `lightPathWidth`, `lightPathArrow`, `lightPathColor` |
| The straight way with no body, dashed, on the same clock | `lightPathStraight`, `lightPathStraightWidth`, `lightPathDash`, `lightPathStraightColor` |
| The spin's axis through the body, how far it reaches, its dash, stroke and colour | `spinAxisLine`, `spinAxisLength`, `spinAxisDash`, `spinAxisWidth`, `spinAxisColor` |
| The arrow round the axis in the sense of the turn: its radius, height, arc and head | `spinAxisTurn`, `spinAxisTurnAt`, `spinAxisTurnArc`, `spinAxisHead` |
| Rings round the body turned by frame dragging: how many, the first's radius, the gap, the pace | `dragRings`, `dragRingCount`, `dragRingInner`, `dragRingGap`, `dragRingPace` |
| Their arrowed arcs and colour | `dragRingArcs`, `dragRingArc`, `dragRingWidth`, `dragRingHead`, `dragRingColor` |
| The magnetic field's lines: how many rings of feet they rise from (a dipole's shells), how many round the axis from each, how far they reach | `fieldLines`, `fieldLineFeet`, `fieldLineCount`, `fieldLineLength` |
| Which field they draw: by body (a star's dipole where a star is drawn, the jets' elsewhere), the jets', the dipole | `fieldKind` |
| Their turn, × the law's rate, and their winding past the lever, as a share of the law's | `fieldLinePace`, `fieldLineTwist` |
| Their stroke, dash and colour | `fieldLineWidth`, `fieldLineDash`, `fieldLineColor` |

- The path is the scene's ray through the medium the flash's photons and Light Front run through (docs/
  scene.md, "Sheet Marks"), shot from the source until it lands on the observer: at `lightPathStrength` 1
  it bends as light bends past that mass, in the sheet's drawn scale, which Well Width widens with the well.
  It lies on the sheet where the sheet shows matter as far from the hole, so it passes the hole at its
  impact parameter and never inside the throat's rim; a source or an observer at the rim or within it has
  no path. A source and an observer a few radii out give a bend of tens of degrees; it grows as the square
  root of their distance from the body (the Einstein radius).
- Two ways round, two images: the side the straight way already passes is the brighter, less bent one; the
  other side bends further, and a star's surface (`neutronSurface`, in the well's radii as the sheet's bowl
  is) takes it when the source, the body and the observer stand nearly in a line. A side no ray reaches
  draws no path, and a caption at { light: ... } shows nothing; the straight path still draws.
- `lightPathRun` is the share of the coordinate time light takes from the source: on a track from 0 to 1 the
  path draws itself in at light's own pace, slowing past the body, and the straight one on the same clock
  arrives first; what is left of the bent one then is the delay the body adds.
- `lightPathSide` is seen from above the sheet, facing the way the light goes: 1 its left, -1 its right. With
  3D off, light going right that passes the body on the side toward the camera, under it on the screen, is
  -1.
- The axis is Spin Tilt and Spin Axis (and a merger's spin) in the sheet's frame, where the scene's axis
  stands: `spinTilt` 0 stands it square to the sheet and the default `spinTilt` 80° lays it nearly along the sheet. It starts at the body's outline; the arrow
  turns the way the spin turns (anticlockwise seen from the axis's tip).
- The rings turn at the scene's frame dragging (black-hole.md, "Spin"): the field's own law at the distance the
  sheet draws that ring for, by the share of the spin about the sheet's up, so inner rings turn faster by the
  law's power and the sense follows the spin. That rate is the turn of space a particle is carried by at the
  place the ring stands for, which lies nearer the hole than the ring is drawn: the sheet draws matter where
  its light is seen, so the ring at the shadow's edge (`dragRingInner` 1) is the photon sphere, 1.5 r_s. At
  `gravityStrength` 1, the default size and the fastest spin (`blackHoleSpin` 0.998) about the sheet's up
  (`spinTilt` 0), that ring turns once in 1.1 s, the default first ring (2 radii out, 1.77 in the equator)
  in 31 s, one 3 radii out (2.79) in 2.0 minutes and one 5 radii out (4.80) in 10.4 minutes; space one
  shadow radius from the middle, which the sheet draws 1.27 radii out, turns once in 5.7 s. A turn takes
  time in proportion to `blackHoleSize` and to `gridWellWidth`'s cube, and in inverse proportion to the
  square root of `gravityStrength` and to the spin about the sheet's up: at the default `spinTilt` 80°
  that is cos 80° of it, so each ring takes 5.8 times as long. `dragRingPace` speeds all rings alike (tens
  for a turn a few seconds long a few radii out), a stand-in that keeps their ratios.
- The field's lines are the diagram of `magnet` (particles.md, "Magnetic field: jets out of a disc's gas"),
  laid from the same table at the same snapshot and spin: each the level line of the flux that carries an
  even share of its side's flux through the horizon, `fieldLineFeet` rings of them, the outermost along the
  funnel's wall. A ring of feet inside the hole's outline is drawn from where its lines leave it. Past the
  table, 1 000 r_g, a line goes on along the jet's shape (`jetShape`).
- A foot's lines turn the field's way at its own rate, Ω_F, the table's mean within 10 r_g of the hole: at
  spin 0.94 some 0.17 c / r_g, a turn in 38 light crossings of r_g. That is tens of turns a second for a
  small hole, which frames show as spokes: `fieldLinePace` 0.02, the default, is a turn the eye follows; 1
  is the law's.
- `fieldKind` picks the field: "by body", the default, draws a neutron star's dipole (neutron-star.md, "A
  neutron star in the hole's stead") where `neutronStar` is on and the jets' field elsewhere; "jets" draws
  the jets' field round a star too, "dipole" the star's alone. The dipole needs no `magnet`.
- A line winds round the axis by the table's pitch, B_φ / B_p, and past the table by the pitch a line
  turning at Ω_F gives the gas coasting out along it, so it winds tighter as it widens.
  `fieldLineTwist` 0 unwinds them into the field's poloidal shape alone. Many wound lines hide each other:
  2 rings of 4 lines read, 3 of 6 are a spring.
- A film's words stand at them: { light: share } along the bent path (0 the source, 1 the observer, in
  the light's time), { straight: share } along its twin, { axis: radii } along the axis from the centre.
- What it costs: the path is traced again only when the source, the observer, the side, the field or the
  star change, about 3 ms (6 from ends a thousand radii out); a track that moves the source traces every
  frame it moves.
