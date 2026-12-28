# A neighbour star that feeds what it goes round

An X-ray binary: a star so swollen that its gas spills over its Roche lobe onto the hole, the neutron star or the star it goes round, through an
accretion disc. It is a row of `starSystem` with `face` `donor` (star-system.md), so it pulls the field, the orbiting stars and its companion; a said
look, so a tracer is one still with a warm-up of 0. Start from
`films/dead_stars/clips/09_spinup.js`: the pair whole, a push in on the disc, the gas running out.

```json
{ "duration": 12, "warmup": 0, "settings": { "fieldEnabled": false, "ringEnabled": false, "cameraYaw": 0, "cameraPitch": 0, "blackHoleSize": 3, "systemSpeed": 0.1,
  "starSystem": [{ "name": "Neighbour", "face": "donor", "mass": 0.7, "radius": 6, "closest": 14, "tilt": 60, "phase": -50, "heat": 4100 }] } }
```

| What | Where |
|---|---|
| The star and the pair | its row: `mass`, `radius`, `closest`, `phase`, `tilt`, `node`, `round`, `heat` (its poles), `light` (the star and all its gas) |
| Its face | `donorHeated`, `donorSpots` |
| The gas on its way | `donorStream`, `donorFall`, `donorFlow` |
| The disc | `donorDisc`, `donorDiscSize`, `donorDiscInner`, `donorDiscHeat`, `donorDiscThick`, `donorDiscLumps` |

- **It feeds while its `radius` fills its lobe**, `closest` times 0.38 at the mass of the body fed, 0.35 at 0.7 of it, 0.25 at 0.2, 0.13 at 0.02, 0.63 at 20 times it.
  Write a fifth more: what is past the lobe is not drawn. Under it the star is a stretched ball with no stream and no disc. A track of the list that
  moves its `radius` alone swells it until it feeds; on an `eccentricity` above 0 it feeds near its closest.
- **It feeds what it goes round**: the hole, a neutron star that is a body in the hole's place (neutron-star.md), or the body its `round` names; with no
  hole the list's first, so a white dwarf goes first in the list and the neighbour second. Set
  `donorDiscInner` by it: 1.8 to 2.7 times the `radius` of a neutron star, since the polar curtains fill the gap
  between the two; 1.15 for a hole with no spin. The curtains stand where the star's field leans: at `neutronTilt` 0 or
  180 there are none.
- **The orbit frames the disc**, which lies in its plane: `tilt` 0 faces it to the camera, 90 lays it edge on; 60 to 75 shows the disc whole, and `phase`
  near -90 then stands the neighbour behind it, 90 before it (at `tilt` 60, `node` 0). Toward 90 the disc's near half covers the far pole's curtain. The spin's axis
  (`spinTilt`, `spinAxis`) is a neutron star's own: a `tilt` of 180 less `spinTilt` with `node` 180 lays the disc in its equator, turning its way (at `spinAxis` 0),
  and there `phase` 90 is behind it and -90 before it.
- **The two go round their common middle**, which rests at `blackHoleX`, `blackHoleY`: at `mass` 0.7 the hole swings 0.41 of `closest` off it, toward the
  camera when the neighbour is behind. To hold the hole in its place in the frame, drive the two keys as the clip does.
- **Framing**: the pair, from the disc's edge to the neighbour's far side, is `closest` × `blackHoleSize` percent of the
  short side wide times some 1.7 with the neighbour at the side. The camera stands some 89 / `blackHoleSize` radii off in 16:9: a
  whole turn wants `closest` × `blackHoleSize` under 45, or the star fills the frame.
- **Two clocks**: `donorFlow` runs the gas, `systemSpeed` the orbit; a turn takes the seconds star-system.md gives.
- **The neighbour runs dry**: `donorStream`, `donorDisc` and `donorFall` to 0 together over a second, each thinning out as it
  falls under 1; the row's `light` stays up, since it takes the star too. The spin-up is `neutronTurn` on a track of its own
  (neutron-star.md): the gas does not drive it.
- **The lens lifts the disc's far side** behind the body while `lensingEnabled` is on, as light goes. At `lensingFormed` 1 a
  second image of the neighbour stands at the body's other rim, a stain to a viewer who does not know it; 0.6 takes it off
  and keeps the far side raised.
- The field's particles are lost in its light: `fieldEnabled` false. A bright disc wants little bloom: `bloom` 1.2 with
  `bloomThreshold` 0.6; at `bloom` 2 the middle burns white.
- **A blast** (`supernova`, `dustVolume`) **or a near star** (`sun`) shows in one frame with the pair, at the body's place, and
  the nearer covers the farther: `phase` sets whether the neighbour passes in front. Its gas is a disc of its own: a traced
  one (`flowTrace`) beside it is a second in the same place. The echo round two holes that move runs on straight light beside
  it. A fall into the hole
  (`cameraFall`) shows no pair.
