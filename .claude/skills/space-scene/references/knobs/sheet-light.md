# Sheet Light: light that runs over the sheet

A flash, its photons and two beams, drawn on the sheet (space-grid.md, "The sheet", lays it). Each runs on a
track of its run from 0: `gridFrontRun` 0 to 30 over 12 s from `gridFrontX` -10 crosses the default well. The
light the holes shed on the sheet (`gridLight`) is the throat's (space-grid.md).

Keys: the flash `gridFront`, `gridFrontX`, `gridFrontY`, `gridFrontRun`, `gridFrontWidth`, `gridFrontLead`,
`gridFrontColor`; its ghost `gridFrontGhost`, `gridFrontGhostColor`; a train `gridFrontPulses`,
`gridFrontPulseGap`; a field larger than life for all the light on the sheet (the flash, the photons and
sheet-marks.md's `lightPath`) `gridFrontStrength`, `gridFrontField`, `gridFrontFieldEven`,
`gridFrontFieldLine`, `gridFrontFieldWidth`, `gridFrontFieldDashes`, `gridFrontFieldDash`, `gridFrontFieldColor`; photons `gridFrontPhotons`,
`gridPhotonCount`, `gridPhotonTrail`, `gridPhotonWidth`, `gridPhotonFade`, `gridPhotonColor`; beams
`gridBeams`, `gridBeamX`, `gridBeamNear`, `gridBeamFar`, `gridBeamRun`, `gridBeamTrail`, `gridBeamWidth`,
`gridBeamFade`, `gridBeamColor`.

## The flash

- It lights the sheet's own lines: no line, no light. On rings and spokes it lights a few short pieces far
  out; square cells (`gridRings` 0) draw its whole shape. Over the sheet's blue the default warm white turns
  white at any strength; `gridFrontColor` #ffa040 at `gridFront` 1.2 over `gridSheet` 0.35 reads warm.
- The lag behind the hole, about 1.5 radii for a flash 10 radii away, is under the default band's width of 3:
  it shows from straight above (3D `cameraPitch` 0, or `gridTilt` 0 with 3D off) with `gridFrontWidth` 1 and
  `gridCell` 2, framed a few radii round the hole, or against `gridFrontGhost` 0.5 to 0.7 under a band at 2 to
  3, which reads as a reference, not a second flash (it rings the first flash of a train alone).
- The delay is one way: rs ln(4 rF rP / b^2), half of Shapiro's radar echo, while rF and rP lie far beyond b
  (b the straight line's nearest approach to the hole, not the ray's impact parameter). A caption or a check
  says "one way" and uses that; `scripts/light_front_check.mjs`, run with rF and b, prints the field, the
  traced ray and both formulas.
- Read off a still, the band's edge lies on the photons' front at half its light (a sixth of it runs up to a
  line's piece ahead, some 14 px at 720p). Colours that cross add, so a still that measures gives each a
  channel (`gridFrontColor` #00ff00, `gridPhotonColor` #ff0000, `gridFrontGhostColor` #0000ff, `gridColor`
  grey, `gridFrontLead` 0) and reads each by its excess over the channels it does not use.
- A hole moved after the flash leaves the flash where it went off; with `fieldAtHole` 1 `blackHoleX` moves the
  whole picture, sheet and flash with it. A star (`neutronSurface` 1 or more) takes the light that meets it.
- The textbook's strong field: `gridFrontStrength` 4 in a `gridFrontField` of 3 radii lags the front by about
  the zone's radius; more strength moves it back only a little, since the slowing gathers near the middle. The
  drawings' key frame: `gridFrontFieldEven` 1, strength about 12, zone 3.5, flash 8 radii off. Above 1 it is
  larger than life: a film says so on screen. The photons and `lightPath` run in the same field and stay on
  that front; with a zone the sheet is the zone's flat plane, so inside it light stands nearer the hole than
  matter as far.
- The most legible train: the flash far off (`gridFrontX` -40, `gridFrontRun` 26 to 60), so the fronts come in
  as straight walls; 5 pulses 3 apart, `gridFront` 5 with `bloom` 2.5, the ring on, the sheet tilted (3D
  `cameraPitch` -38).

## The photons

- They and the band are one front, and need neither `gridFront` nor `gridSheet`. At `gridDepth` 1.6,
  `blackHoleSize` 3 and a run 0 to 30 over 12 s: the rays bend round the hole, the front's halves cross behind
  it (the caustic, which the band, a first arrival, does not draw), and a sparse ring of photons that wound
  round the photon sphere streams out behind the front.
- The photon sphere is the throat's rim. At `gridWellWidth` 1 that is the shadow's edge, where `gridClearing`
  hides it: a close look at the winding takes `gridClearing` 0 or a wider well.
- A trail is 32 straight pieces: one a turn long (6.3 radii) follows the rim within half a percent; one twice
  as long cuts four times as deep.
- No setting sends one photon at a chosen impact parameter: a flash 5 radii out with `gridPhotonCount` 3136
  holds one on the rim from 9 to 15 radii of run (found in Node: the sine of a photon's angle off the hole is
  1 / (rho n(rho)) at the flash, then the tracer of src/lib/photons.ts). Read its circle off a still by
  sector, red over the other channels, with `gridClearing` 0.
- 2048 photons close the front and catch the echo; `gridPhotonTrail` 1 draws the front as a line, 3 and more
  as rays. A count on a track retraces every frame it moves.

## The beams

- "Light has the longer way past a mass" as a picture, not relativity's delay (`gridFront` draws that).
  Legible in 3D tilted (`cameraPitch` about -35) with `gridLift` 0, so the hole sits on the sheet and its
  shadow stays whole: `gridBeamNear` 1.2 to 1.5, `gridBeamTrail` 6 to 10 to draw the dip.
