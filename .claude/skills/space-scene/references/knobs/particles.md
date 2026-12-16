# Particles: the field that flies at you

## The flight: the particle field

A grown look: trails show after about a second of warm-up, falls, rings and long exposures after several
(black-hole.md says which). Its light, and how much of it a stroke lays (the gate most often missed):
lighting.md.

| What | Keys |
|---|---|
| How many, how deep, how wide, round what point | `numParticles`, `farZ`, `spawnRadius`, `fieldAtHole` |
| How fast and which way | `baseSpeed`, `speedVariance`, `speedVarianceTail`, `flightDirection`, `scaleFlight` |
| Space growing between its matter, the far end's redshift | `expansion`, `expansionRedshift` |
| Width at the hole's depth and the least drawn, how particles differ, the trails | `particleSize`, `particleSizeMin`, `particleSizeSpread`, `trailIntensity` |
| Colours; the field itself | `colorPalette`, `fieldEnabled` (the sky behind: `backgroundR`, `backgroundG`, `backgroundB`, stars.md) |

- Predict a stroke: its direction is the particle's move on the screen (out from the point ahead, bent
  toward the hole by the pull, round it by the swirl), its length that move per frame, its tail the trails
  (`trailIntensity`), its brightness its light spread along that length.
- The flight is the frame of the camera and the holes moving through the matter, so a change of it (the
  wheel's too) pushes at once every particle that keeps its speed, matter in orbit, debris and the
  orbiting stars as well: a slow change is ridden out by what a hole holds, a sudden one kicks it. A field
  just slowed streams on at about 0.3 of the old flight until it is made anew; `gravityInertia` 0 brings it
  to the new flight within the frame. Matter on the sheet takes the push's part in its plane: none round a
  hole that does not spin, 0.96 of it at `blackHoleSpin` 0.9 and the default `spinTilt` 80°.
- Trap, the far end: what a hole takes is reborn at the far end, dim as the inverse square of its distance
  -> the field round the hole empties. `depthFade` 0 gives every particle the same light at any distance
  for a look that must last; raising `particleSizeMin` only spreads a far particle's light over a wider disc. At `baseSpeed` 0, where the far end is a speck at the
  vanishing point, a particle it cannot hold outside the horizon comes back anywhere out to the frame's
  corners, evenly: the field thickens toward the hole by itself.
- `trailIntensity` 0 with `baseSpeed` 0: the frame is the map of the hole's pull, drawn over seconds.
- `colorPalette` is taken at birth, so a new palette arrives as particles are recycled: set it at the
  start. The background channels move along tracks.

## Expansion: space that grows

A said law, a grown look: the streaks show at once, the field's even fill after a few seconds. `expansion`
0.1 to 0.2 reads; `baseSpeed` 0 shows it alone, `blackHoleSize` 0 takes the hole out of a film about the
universe.

- The far field reddens by Hubble's law from `expansion` itself: `expansionRedshift` 1, the default, is
  nature's, and multiplies the doublings. A faint growth reddens little; raise `expansionRedshift` to show it.
  Matter in orbit, the orbiting stars, the flows, the traced disc, the photon rings, the Horizon Grid, a
  white hole, a neutron star and a planet redden with it, as far as they stand.
- While space shrinks the shift is blue and whitens a dense field: lower `expansionRedshift` for a
  contraction.
- What leaves the field is made anew inside it, so the field stays full: a film that wants it to thin
  lowers `numParticles` along a track.
- The standoff: where growth and pull are even, r = (GM / H^2)^(1/3) round a mass (`gravityInertia` 1; GM,
  in short sides cubed a second squared, is 0.277 times Gravity times the shadow's radius as a share of the
  short side), the field is dark between matter falling in and matter receding. Trap: that sphere stands
  in a column 5 000 deep crossed at Hubble's pace -> seen straight on, radial streaks and no ring. It shows
  as one narrow current seen from the side (`spawnRadius` 150, `cameraYaw` 70) with marks at that radius
  (`films/standoff/standoff.js`): matter from within two thirds of it turns back and falls, from beyond it
  leaves.

## Matter in orbit: the field moved by gravity alone

A said look in where it is born, a grown one in what gravity makes of it: give it a few seconds.

Matter in orbit is the gravity-only way to a disc, which the default field never forms (why, and the other
ways: black-hole.md, "Gravity on the particles"): born on circular orbits, then moved by the holes' pull alone
(both holes, a spin's turning space, `gravityRelativity`).

| What | Keys |
|---|---|
| The share born in orbit; their band, height and speed scatter | `fieldOrbit`, `fieldOrbitRadius`, `fieldOrbitSpread`, `fieldOrbitThick`, `fieldOrbitScatter` |
| The share born round the second hole | `fieldOrbitSecond` |
| A gas of it, whose collisions are its viscosity; a drag nature has not | `fieldCollisions`, `fieldPressure`, `fieldViscosity` |
| A thin disc's heat, a black body as hot as Disc Temperature in its hottest ring | `fieldOrbitHeat`, `discKelvin` |
| The jets (below) | `magnet`, `jetLoading`, `jetShape`, `jetLength` |

- Born in the main hole's equator (in 3D across the swirl's axis; flat, the screen), turning the way
  `orbitalStrength`'s sign says.
- Where orbits end is the law's: the last stable orbit is 1.15 radii out round a hole that does not spin;
  round Spin 0.9 and 0.998 it is 0.45 and 0.24 radii for a disc going round with the hole, 1.68 and 1.73
  against it, the horizon 0.28 and 0.20. Born inside it, matter plunges at once. Round a pair
  (`companionSize`, `fieldOrbitSecond` between 0 and 1) each hole keeps a disc whose outer orbits the
  other tears: matter crosses between them and is flung out, which no flow can draw.
- Draining: a disc's own viscosity is its gas's (`fieldCollisions` 0.6, the default, alpha 0.1), which
  spreads a ring both ways and keeps its angular momentum: the inner matter falls as the outer moves out.
  `fieldViscosity` (Orbit Drag, `fieldViscosity` 0, the default and nature's) is a drag that winds an orbit
  in over about 1 / (2 pi `fieldViscosity`) turns, its angular momentum lost to nowhere. A turn far out is
  long (11 s five radii out at `gravityStrength` 1 and the default size, under a second on the last stable
  orbit), so a disc that must drain within a shot takes `fieldViscosity` 0.1 to 0.2, or a stronger
  `gravityStrength`.
- A gas, as measured on a ring 0.3 radii wide 4 radii out, `fieldViscosity` 0, `gravityStrength` 1:
  `fieldCollisions` 1 spreads it to 3.0..5.0 radii in two turns (15 s) and 2.0..6.5 after eight, when its
  first matter reaches the hole; 4 to 1.9..5.6 within 5 s, feeding the hole from then on. `fieldPressure`
  0.05 softens an edge; 0.1 widens a ring 0.4 radii wide to 3.2..4.9 within 2.5 s and holds it there;
  from 0.2 a ring bursts. A torn star's debris settles into a disc instead of a rosette of loops
  (orbiting-stars.md).
- The gas is read off a map of the main hole's equator: 128 cells round it, each a twentieth of its
  distance, from 0.3 to 160 radii. 24 000 particles in a band a few radii wide have neighbours; a wide disc
  of a few thousand hardly collides (raise `numParticles` or narrow the band). A ragged spiral edge a cell
  or two deep is the particles' grain, not an arm of the law. In 3D a column of the disc is one place, so
  matter keeps its height and tilt. Collisions run on the frame's time, not on `gravityFarClock`.
- Seen face on (the camera at rest, or `cameraPitch` 0) an orbit crosses the sight and Doppler only dims
  it; from the rim its approaching side is the bright one (lighting.md).
- The step takes a frame in pieces a tenth of the distance to the nearer hole, eight at most: the last
  stable orbit gets about 50 frames a turn at `gravityStrength` 1 and the default size. Round a hole a
  quarter of that size, or from `gravityStrength` 10 up, the innermost precession is the step's as much as
  the law's.

## Magnetic field: jets out of a disc's gas

Its jets need matter in orbit where the simulation's flow carries it away, seen best in 3D: a thick disc
(`fieldOrbit` with `fieldOrbitThick` about 1) or a torn star's gas. With 3D off the camera at rest looks
down the disc's axis, so the jets come at it head on: turn the camera (`threeD`, `cameraPitch`) to see them
rise. A second hole has no field.

- The look, from the side: two beams some 10 degrees wide each side of the axis, hollow along it, white
  near the hole and redder out, and the gas the funnel's wall lets go flying on in four sprays about 50
  degrees from the axis. A jet pointing within some tens of degrees of the camera outshines its twin ->
  lower `particleBeam` or `particleDoppler` for a side view of both.
- The funnel (σ = 1), in degrees from the axis, by r_g out (a hole radius is 5.2 r_g). MAD at spin 0.94 is
  wide: 57 at 10 r_g, 21 at 100, 7 at 900, its gas leaving at 0.38 c at 30 r_g, 0.64 c at 100, 0.90 c at
  900; at 0.5 as wide and slower (0.48 c at 100); against the spin (-0.5) as wide, 0.43 c at 100. SANE at
  0.94 is narrow: 29 at 10 r_g, 8 at 100, 0.54 c at 100, the gas on the axis unbound from some 200 r_g.
- `blackHoleSpin` picks the tables; a disc turning against the spin (`orbitalStrength` below 0) reads the
  negative ones. At spin 0 the funnel's gas falls in and no jet leaves; SANE at 0.5 throws none either.
- A long jet narrows as `jetShape` gives: MAD's is some 4 degrees wide each side at `jetLength` 600, 7 at
  190. The measure: 120 000 particles at MAD 0.94, `fieldOrbitThick` 1, `blackHoleSize` 0.5 and `jetLength`
  600 hold 46 000 to 84 000 at a time, nearly all out in the jets.
- `fieldLines` draws the field itself (sheet-marks.md).
- Trap: `jetLength` is a sphere where the jets end, and seen in perspective inside the frame its cut is a
  dark crescent across a jet: the jet's far side ends nearer the hole on the picture than its near side.
  The camera stands half the frame's long side out, some 89 / `blackHoleSize` hole radii on 16:9 (11 at
  the default size, 178 at 0.5) and 122 / `blackHoleSize` on 2.45:1, less `cameraMoveIn`: a jet across the
  frame needs `jetLength` past 1.4 times that (the far side of a 15-degree cone reaching the frame's edge).
  A jet toward the camera flies past it if `jetLength` is farther -> long streaks across the frame and
  chevrons at its edges: keep `jetLength` under the camera's distance then.
- Trap: round a small hole (`blackHoleSize` 0.5) the innermost orbits outrun the step's eight pieces: the
  measure read 5 to 19% of matter in orbit as rushed there.
