# Sheet Light: light that runs over the sheet

A flash and its photons, and two beams, drawn on the sheet (space-grid.md, "The sheet", lays it). The light the holes shed on the sheet (`gridLight`, `gridLightReach`, `gridLightColor`) goes with the throat's glow there, under "Two lights make the throat the bright part of the sheet".

| What | Keys |
|---|---|
| A flash running over the sheet's lines: its band's brightness (0 is off), where it flashed (the main well's radii, x right, y away, as a film's sheet places), how long its light has run, the band's width and its rising share, a ghost ring where the light would be with no hole, a train of flashes and the run between them, the hole's pull on light, the zone it ends at and that zone's dashed edge, and its colour | `gridFront`, `gridFrontX`, `gridFrontY`, `gridFrontRun`, `gridFrontWidth`, `gridFrontLead`, `gridFrontGhost`, `gridFrontPulses`, `gridFrontPulseGap`, `gridFrontStrength`, `gridFrontField`, `gridFrontFieldEven`, `gridFrontFieldLine`, `gridFrontColor` |
| The ghost ring's colour; the width and the colour of the dashed circle at the field's edge | `gridFrontGhostColor`, `gridFrontFieldWidth`, `gridFrontFieldColor` |
| The flash's light as photons on the paths of light past the hole: their brightness (0 is off), how many, how far their trails reach back (radii of run), the strokes' width, the run a fallen photon fades over, and their colour | `gridFrontPhotons`, `gridPhotonCount`, `gridPhotonTrail`, `gridPhotonWidth`, `gridPhotonFade`, `gridPhotonColor` |
| Two beams racing along the dented sheet, one far from the well and one down its wall: their brightness (0 is off), where they start, how near and how far from the well they pass (radii), how far each has run along the surface, the trail, the strokes' width and their colour | `gridBeams`, `gridBeamX`, `gridBeamNear`, `gridBeamFar`, `gridBeamRun`, `gridBeamTrail`, `gridBeamWidth`, `gridBeamColor` |
| The run over which a beam that has reached the throat fades | `gridBeamFade` |

- `gridFront` is a flash of light spreading across the sheet, drawn by its own lines lighting up where the
  front is (`gridFrontColor`, added to their colour: no line, no light). Its gate is `gridFront` above 0 and
  `gridFrontRun` moved on a track: 0 to 30 over 12 s from `gridFrontX` -10 crosses the default well. The
  front is where the flash's first light has got to, as light runs near a Schwarzschild hole (1×, no knob
  for its strength): the hole is a medium for light, n = (1 + rs/4ρ)³ / (1 − rs/4ρ) in isotropic
  coordinates, its rs fixed by the shadow (the throat, `gridWellWidth` times the shadow, is the critical
  impact parameter, 3√3/2 rs), and the arrival time is the eikonal |∇T| = n, solved on the main thread by
  fast marching round the main hole (`src/lib/light_front.ts`, about 6 ms) whenever the flash's distance
  from the hole changes. The sheet shows a place of that medium where it shows matter as far from the
  hole (n times farther out, where light whose nearest approach is that place is seen), so the photon
  sphere is the throat's rim for light and for matter, the band stops at the rim, and it never leads
  `gridFrontGhost`'s ring. Far out the band is a circle of radius `gridFrontRun`; near the hole it bends
  round, lags by the Shapiro delay of the rays that pass close (about 1.5 radii behind the hole for a flash
  10 radii away, under the default band's width of 3), and its two halves close behind the hole a little
  late with a notch, the cusp on the line from the flash through the hole, which narrows as the front runs
  on. `gridDepth` draws the well and does not change the light. The front runs one way, so its delay is
  rs ln(4 rF rP / b²), half of Shapiro's radar echo 2 rs ln(…), which is the round trip, and only while rF
  and rP are far beyond b and the ray bends little (a ray at 1.5 b_c bends past the line through the hole
  within 2 radii of it): a caption or a check says "one way" and uses that. b is the nearest the straight
  line between the two places comes to the hole, not the ray's own impact parameter, which is larger. `node
  scripts/light_front_check.mjs <rF> <b>` prints the field, the traced ray and both formulas.
  The lag shows best from straight above (3D `cameraPitch` 0, or `gridTilt` 0 with 3D off) with a
  narrow band: `gridFrontWidth` 1 and `gridCell` 2, its least, framed a few radii round the hole. Its
  place, run, width and field are in the main well's radii, the shadow's times `gridWellWidth`. Read off a
  still, the band's edge lies on the photons' front at half its light, while a sixth of it runs up to a
  piece of a line ahead (some 14 px at 720p: the band is read at the ends of a line's 192 pieces), and where
  two colours cross they add (green and red to yellow): a still that measures them gives each a channel
  (`gridFrontColor` #00ff00, `gridPhotonColor` #ff0000, `gridFrontGhostColor` #0000ff, `gridColor` grey,
  `gridFrontLead` 0) and reads each by its excess over the channel it does not use. A second hole is not
  in the field: the front runs over its well as if it were not there (its lines are still cut at its
  throat). The flash's place is read from the hole while `gridFrontRun` is 0 and then stays on the sheet: a
  hole that moves across the sheet after the flash (dragged, following the cursor or on a track) leaves the
  flash where it went off, and the field is solved again for the new distance; with `fieldAtHole` 1
  `blackHoleX` moves the whole picture, sheet and flash with it. A flash at the throat or within it (1
  radius of the middle), at the well's bottom, or inside a star's surface, lights nothing; a star
  (`neutronSurface` 1 or more) takes the light that meets it. On rings and spokes the band lights short pieces of the few rings and spokes it crosses far
  out: square cells (`gridRings` 0) draw its whole shape. Added to the sheet's blue the default warm white
  turns white at any strength; a stronger warm colour reads warm: `gridFrontColor` #ffa040 at `gridFront`
  1.2 over `gridSheet` 0.35.
  `gridFrontGhost` (0 to 1) adds a thin ring, cool white unless `gridFrontGhostColor` sets it, where the light would stand with no hole: a circle of
  radius `gridFrontRun` round the flash, the band's own shape. The delay is then the gap between it and the
  warm band, which the eye reads at once, where the band alone shows only a slight dent: a little everywhere
  (the index is above 1 at any distance), about 1.5 radii behind the hole for a flash 6 to 10 radii away.
  0.5 to 0.7 under a warm band at 2 to 3 reads as a reference, not a second flash. With a train it rings the
  first flash alone.
  `gridFrontStrength` (1 to 153) makes the hole's pull on light that many times the real one (the index's
  excess over 1, same shape), and `gridFrontField` (radii, 0 = everywhere) ends it at a zone, easing out over
  its outer tenth; `gridFrontFieldLine` draws the zone's edge as a dashed circle on the sheet (white and 2 px wide unless
  `gridFrontFieldColor` and `gridFrontFieldWidth` set it). Together
  they are the textbook's drawing of a strong field: the front runs free outside the circle and lags inside
  it, bowing back toward the flash. A field that ends is drawn on the sheet's plane as it is, flat beyond
  the zone, so its front lies on `gridFrontGhost`'s ring there; the photons and `lightPath` keep the
  hole's own field and its measure, and part from that front. Strength 4 in a field of 3 radii lags the front by about the zone's radius
  on the line through the hole. Above 1 it is larger than life, not physics: a film says so on screen.
  The hole's slowing gathers near its middle, so more strength moves the front inside the zone back only
  a little; `gridFrontFieldEven` 1 spreads it evenly over the zone, light slowing as soon as it enters,
  and the front inside then follows just within the dashed edge while the front outside runs on, the
  drawings' key frame (strength about 12, zone 3.5, flash 8 radii off).
  `gridFrontPulses` (1 to 10 401) sends that many flashes from the same place, `gridFrontPulseGap` radii of run
  apart, the first leading: a train of fronts like waves, each bending round the hole and kinking behind
  it, so the delay is shown again on every front. The most legible: the flash far off (`gridFrontX` -40,
  `gridFrontRun` 26 to 60), so the fronts come in as straight walls; 5 pulses 3 apart, `gridFront` 5 with
  `bloom` 2.5, the ring on and the sheet tilted (3D `cameraPitch` -38).
- `gridFrontPhotons` draws the same flash as light itself: photons sent evenly in angle from `gridFrontX`,
  `gridFrontY`, each where light has run `gridFrontRun` along its own ray, the null geodesic of the medium
  Light Front's band is solved in (`src/lib/photons.ts` takes its index and scale from `src/lib/light_front.ts`), so
  the band's leading edge and the photons' front are one front: at runs 5 to 30 from (-10, 1.5) the field's
  arrival time at a photon is the run to 0.02 radii (median; 0.04 for 99 of 100). Its gate is
  `gridFrontPhotons` above 0 and `gridFrontRun` moved on a track; `gridFront` and `gridSheet` may be 0, the
  photons ride the sheet's surface either way. At `gridDepth` 1.6, `blackHoleSize` 3, a run 0 to 30 over 12
  s: the rays bend round the hole, the front lags over it, its two halves cross behind it (past the band's
  cusp the photons fly on through each other: the caustic where the Einstein ring begins, which the band,
  a first arrival, does not draw), a sparse ring of photons that wound round the photon sphere streams out
  from the hole in every direction behind the front, and the photons aimed inside are taken at the
  throat's rim, where the well's bottom takes matter, and fade there over `gridPhotonFade`. The photon
  sphere is the throat's rim, so the winding runs along it, where matter on the sheet (`gridRide`) ends.
  At `gridWellWidth` 1 the rim is the shadow's edge, where `gridClearing` clears what lies behind the hole
  out to 1.04 of the shadow's radius: a close look at the winding takes `gridClearing` 0 or a well wider
  than the shadow. A trail is 32 straight pieces, so one a whole turn long, 6.3 radii, follows the rim
  within half a percent of its radius (1 px of a rim of 230 px at 720p), and one twice as long cuts four
  times as deep at its pieces' middles. No setting sends a single photon at a chosen impact
  parameter: a flash 5 radii out with `gridPhotonCount` 3136 holds one on the rim from 9 to 15 radii of
  run, found in Node (the sine of a photon's angle off the hole is 1 / (rho n(rho)) at the flash's place of
  the medium, then the tracer of src/lib/photons.ts for the best few). Its circle is read off a still's pixels
  by sector, the red over the other channels and its mean radius every 5 degrees, with `gridClearing` 0. The paths are traced on the main thread when the flash's place from the hole
  or `gridPhotonCount` changes, about 0.05 ms a photon (0.1 s at `gridPhotonCount` 2048, the default), and only while the light
  has run; while the place keeps moving (a hole moved after the flash, 3D easing in) they are drawn moved
  with the flash as last traced and traced again on the first frame it stands still, so a moving place
  bends them round where the hole stood at the last trace. A second hole is not traced: its well
  neither bends nor takes them; a star (`neutronSurface`) is taken as a hole. 2048 photons close the front
  and catch the echo; `gridPhotonTrail` 1 draws the front as a line, 3 and more as rays.
- `gridBeams` is the textbook's "light has the longer way past a mass": two beams set off together from
  `gridBeamX` and run at one pace along the sheet's surface, `gridBeamNear` radii from the well on one side
  and `gridBeamFar` on the other; `gridBeamRun` is how far each has run along the surface, so on a track the
  near one, whose way dips down the well's wall and back up, falls behind its twin by what the dip added.
  Only the drawn depth lengthens it (`gridDepth`: deeper, a bigger lag), and the beams go straight across
  the plane, unbent: a picture, not the delay of general relativity, which `gridFront` draws. Legible in
  3D tilted (`cameraPitch` about -35) with `gridLift` 0, so the hole sits on the sheet and its shadow stays
  whole: `gridBeamNear` 1.2 to 1.5, `gridBeamTrail` long enough to draw the dip (6 to 10).
