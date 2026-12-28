# A neighbour star that feeds the body here

An X-ray binary: a star so swollen that its gas spills over its Roche lobe onto the hole or the neutron star, through an
accretion disc. One key draws it all, `donor`; a said look, so a tracer is one still with a warm-up of 0. Start from
`films/dead_stars/clips/09_spinup.js`: the pair whole, a push in on the disc, the gas running out.

| What | Keys |
|---|---|
| The star and the pair | `donor`, `donorApart`, `donorMass`, `donorTurn` |
| Its face | `donorHeat`, `donorHeated`, `donorSpots` |
| The gas on its way | `donorStream`, `donorFall`, `donorFlow` |
| The disc | `donorDisc`, `donorDiscSize`, `donorDiscInner`, `donorDiscHeat`, `donorDiscThick`, `donorDiscLumps` |

- **The body in the middle is another pane's**: a neutron star is a body of `starSystem` in the hole's place (neutron-star.md), a hole nothing. Set
  `donorDiscInner` by it: 1.8 to 2.7 times the `radius` of a neutron star, since the polar curtains fill the gap
  between the two; 1.15 for a hole with no spin. The curtains stand where the star's field leans: at `neutronTilt` 0 or
  180 there are none.
- **`spinTilt` frames the disc**: 0 faces it to the camera, 90 lays it edge on; 60 to 75 shows the disc whole, and `donorTurn`
  near 90 then stands the neighbour behind it. Toward 90 the disc's near half covers the far pole's curtain.
- **Framing**: the pair, from the disc's edge to the neighbour's far side, is `donorApart` × `blackHoleSize` percent of the
  short side wide times some 1.7 at `donorTurn` 0, 1.2 at 30, 1 at 52, 0.75 at 90. A vertical frame holds it at
  `blackHoleSize` 2.3, `donorApart` 33, `blackHoleX` 0.385 with `donorTurn` 47 to 61; `cameraZoom` 3 then fills it with the
  disc.
- **Two clocks**: `donorFlow` runs the gas and never the orbit; the pair stands still until `donorTurn` moves on a track or
  in a drive. From 0 to -180 the neighbour passes before the body, toward a camera some 89 / `blackHoleSize` radii off: a
  whole turn wants `donorApart` × `blackHoleSize` under 45, or the star fills the frame.
- **The neighbour runs dry**: `donorStream`, `donorDisc` and `donorFall` to 0 together over a second, each thinning out as it
  falls under 1; `donor` stays up, since it takes the star too. The spin-up is `neutronTurn` on a track of its own
  (neutron-star.md): the gas does not drive it.
- **The lens lifts the disc's far side** behind the body while `lensingEnabled` is on, as light goes. At `lensingFormed` 1 a
  second image of the neighbour stands at the body's other rim, a stain to a viewer who does not know it; 0.6 takes it off
  and keeps the far side raised.
- The field's particles are lost in its light: `fieldEnabled` false. A bright disc wants little bloom: `bloom` 1.2 with
  `bloomThreshold` 0.6; at `bloom` 2 the middle burns white.
- **A blast** (`supernova`, `dustVolume`) **or a near star** (`sun`) shows in one frame with the pair, at the body's place, and
  the nearer covers the farther: `donorTurn` sets whether the neighbour passes in front. The pair takes the place of a traced
  disc (`flowTrace`) and a `planet`; the echo round two holes that move runs on straight light beside it. A fall into the hole
  (`cameraFall`) shows no pair.
