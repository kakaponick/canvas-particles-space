# Particles: the field that flies at you

## The flight: the particle field

A grown look: trails show after about a second of warm-up, falls, rings and long exposures after several
(black-hole.md says which). Its light, and how much of it a stroke lays (the gate most often missed):
lighting.md.

| What | Keys |
|---|---|
| How many, how deep, its ends' fade (a share of `farZ`) | `numParticles`, `farZ`, `threeDEndFade` |
| Where they start: right and up of the line of flight, how wide, how far off; the line through the hole instead of the frame's middle | `spawnX`, `spawnY`, `spawnRadius`, `farZ`, `fieldAtHole` |
| How fast and which way | `baseSpeed`, `speedVariance`, `speedVarianceTail`, `flightDirection`, `scaleFlight` |
| Space growing between its matter, the far end's redshift | `expansion`, `expansionRedshift` |
| Width at the hole's depth and the least drawn, how particles differ, the trails | `particleSize`, `particleSizeMin`, `particleSizeSpread`, `trailIntensity` |
| Colours; the field itself | `colorPalette`, `fieldEnabled` (the sky behind: `backgroundR`, `backgroundG`, `backgroundB`, stars.md) |

- Place the start: the particles are born in a disc of radius `spawnRadius`, `spawnX` right and `spawnY` up of the line of
  flight, `farZ` away, and fly straight toward the camera's plane from there.
  - On the frame: with `cameraYaw` 0 and `cameraPitch` 0 the disc's middle stands (`spawnX` / `farZ`) half long sides right of the
    middle and (`spawnY` / `farZ`) up, so at `farZ` 5000, the default, `spawnX` 2500 is halfway to the edge of a wide
    frame. Backwards: `spawnX` = share of the half long side wanted times `farZ`. Past the edge the stream never enters
    the frame. The page's default camera is turned (`cameraYaw` 40, `cameraPitch` 20), so there the start is off the
    middle at 0 already: read where it stands off the live page (live_page.md, "A setting
    taken at birth").
  - Beside the hole: the stream's middle misses the hole by `spawnX` less the hole's own offset (0 for a hole in the
    frame's middle; `fieldAtHole` 1 for a hole anywhere). In hole radii that is `spawnX` / (`blackHoleSize` / 100 times
    the frame's short side times `farZ` times `blackHoleDepth` / 100 / half the long side).
  - A narrow jet that misses the hole and is bent by it: `spawnRadius` 150, `spawnX` two to six hole radii, a
    `baseSpeed` high enough that it is not all captured. A slow stream falls in from that side, lopsided.
  - Trap: what already flies goes on, so on the live page a new start shows as the field is made anew, `farZ` over the
    flight's speed later. To see it at once, start the scene over as live_page.md says ("A setting
    taken at birth"); a film begins there by itself. A key on a film's track sweeps the start as a hose is swept.
  - The far end is the start only of a flight toward the camera: with `flightDirection` below 0 the particles are born
    just in front of the camera, and under `expansion` at every depth, so the shares above do not place them.
  - The disc is the flight's alone: matter in orbit (`fieldOrbit`), on the sheet and torn from a star is born elsewhere.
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
| How far out it goes before it is made anew | `orbitReach` |

- Born in the main hole's equator (across the swirl's axis), turning the way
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
  or two deep is the particles' grain, not an arm of the law. A column of the disc is one place, so
  matter keeps its height and tilt. Collisions run on the frame's time, not on `gravityFarClock`.
- Seen face on (`cameraYaw` and `cameraPitch` both 0) an orbit crosses the sight and Doppler only dims
  it; from the rim its approaching side is the bright one (lighting.md).
- The step takes a frame in pieces a tenth of the distance to the nearer hole, eight at most: the last
  stable orbit gets about 50 frames a turn at `gravityStrength` 1 and the default size. Round a hole a
  quarter of that size, or from `gravityStrength` 10 up, the innermost precession is the step's as much as
  the law's.
- Trap: round a small hole (`blackHoleSize` 0.5) the innermost orbits outrun the step's eight pieces: the
  measure read 5 to 19% of matter in orbit as rushed there.
