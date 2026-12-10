# Orbiting stars

A trace needs `orbitTrail` above 0 (at 0 only the stars show); the spin's
swing needs `blackHoleSpin` and `orbitDrag` above 0.

Up to 128 stars with real velocity in space, each on a plane of its own near the hole's equator: ellipses
that precess, faster the closer they come, as around a real black hole. Their gravity is the exact one of
a hole without spin (the Schwarzschild geodesic's): the pericentre turns by 6 pi GM / (c^2 a (1 - e^2)) a
pass, no orbit holds inside 3 Schwarzschild radii and none turns back inside 2. They circle the main hole
and feel a second one's mass (companion.md).

| What | Keys |
|---|---|
| How many (0 is none) | `orbitCount` |
| Shape of the orbits | `orbitSize`, `orbitEccentricity` |
| Rate of their time; the sign is the direction | `orbitSpeed` |
| How long a trace stays lit, and its width | `orbitTrail`, `orbitStarSize` |
| The light of the stars and their traces | `orbitBrightness` |
| How much the orbits differ from the size and the stretch set | `orbitSizeSpread`, `orbitEccentricitySpread` |
| The widest an orbit's plane is tipped out of the hole's equator | `orbitInclination` |
| How the tilts are drawn up to it, and the arc of the equator the orbits are tipped about | `orbitTiltSky`, `orbitNodeSpread` |
| The share of stars born going round the other way | `orbitRetrograde` |
| The closest a new orbit comes, and how far out a star counts as gone, in Schwarzschild radii | `orbitClosest`, `orbitEscape` |
| How hard the spin swings the orbits, × what the spin itself gives | `orbitDrag` |
| Seconds a new star takes to light up | `orbitFadeIn` |

- The hold ease: `orbitSize`, `orbitEccentricity`, `orbitSizeSpread`, `orbitEccentricitySpread`,
  `orbitInclination`, `orbitTiltSky`, `orbitNodeSpread`, `orbitRetrograde` and `orbitClosest` make every
  orbit anew when they change, and `orbitCount` arrives in whole stars. Set them at the start, or step
  them along a track with the hold ease on the key each value arrives at.
- A star is born in the equator (across the line of flight while the hole does not spin; facing the
  swirl's axis, which `orbitalSpinFollow` turns toward the spin's) and tipped out of it by up to
  `orbitInclination` about a direction of its own: 0 is a flat disc of rosettes, seen edge-on from the side
  (`cameraYaw` 90 with a still hole); 90 a ball of orbits. 3D off sees them straight on, where a tipped
  orbit is only a narrower ellipse.
- `orbitTiltSky` 1 draws the tilts as stars come from every direction, so steep orbits win; it matters
  above a small `orbitInclination`. `orbitNodeSpread` low tips every orbit about nearly one line: the
  planes fan out like a book's pages and the disc warps to one side, a fan rather than a ball.
- After its birth a star is moved by its motion alone: an equator that turns later leaves the orbits where
  they are, and a spin axis that turns later precesses them about where it now stands.
- Both spreads at 0 put every star on the same ellipse, turned differently: a clean rosette.
- Round a hole that does not spin no orbit lasts inside 3 Schwarzschild radii, so an `orbitSize` below
  about 2.5 radii loses most stars. A new orbit whose pass would lie inside (3 + e) / (1 + e) Schwarzschild
  radii (3 for a circle, 2 for the longest ellipse) cannot turn back there and falls in: a low
  `orbitClosest` with a high `orbitEccentricity` feeds stars to the ring; a high one keeps them all clear.
  A spin draws the last stable orbit in for a star going round with the hole (1.16 Schwarzschild radii at
  Spin 0.9, 0.62 at 0.998, which `orbitSize`'s least, 0.25 radii, and `orbitClosest`'s, 0.55, reach) and
  pushes it out for one going against it (4.36 and 4.50). A low `orbitEscape` replaces a flung star while
  it is still in the frame.
- A star is taken at the horizon, `horizonScale` times its radius from the hole's centre by the true
  distance (never nearer than 1.05 of it): r_s round a hole that does not spin, drawn in by the spin to
  0.72 r_s at 0.9 and 0.53 at 0.998, far inside the shadow's edge at 2.6; or at a planet's surface. On its
  way there its light dims by `gravityRedshift`, (1 - r_s / r)^2 at 1, round a spinning hole the square of
  Kerr's lapse, and `gravityFarClock` slows it as a far camera sees it: at 1 a star falling in fades and
  freezes above the horizon instead of crossing it, and a circle's turn takes Kepler's time (Kerr's round
  a spinning hole); at 0 it moves by its own clock.
- A second hole pulls the stars by Newton's law from where it stands and takes the ones that reach its own
  sphere: a wide `orbitSize` beside a close pair is torn open, stars cross to the second hole or are flung
  out, and through a merger the two weigh together what they weighed apart, so far orbits hardly notice.
- `orbitDrag` is the stars' own multiple of the spin's field and leaves `frameDrag`, the particles', alone.
  The spin turns each tipped plane about its axis and the orbit within its plane, and a star moving with
  the hole's turn is pushed out, one against it pulled in. At 1 the turn is slow; raised, the planes and
  rosettes turn faster and the closest stars are thrown in or out. With `orbitRetrograde` above 0 the
  stars going against the turn feed the ring sooner.
- A long `orbitTrail` over several turns draws the rosette of the precession. The traces are lines kept
  around the hole, so they follow it, grow with `blackHoleSize` and stay sharp at any zoom.

## Tidal disruption: a star torn into the field

A star is torn only where its pericentre lies inside `orbitTidal` (`orbitClosest` below it, with
`orbitEccentricity` high enough), and the debris is particles of the field, so it needs the field on and
`gravityStrength` above 0.

| What | Keys |
|---|---|
| The distance a star is torn apart at, in Schwarzschild radii (0: never) | `orbitTidal` |
| The share of the field a torn star becomes, and the spread of its pieces' speeds round its own | `orbitTidalShare`, `orbitTidalSpread` |

- A star that comes inside `orbitTidal` is gone and a new one takes its place; on that frame
  `orbitTidalShare` of the particles leave whatever they were doing and are set where it came apart, on
  its velocity scattered by `orbitTidalSpread` of it. One star a frame.
- The debris lives in the field's gravity, and the field keeps the stars' speed of light (`particleDoppler`
  says how), so a star's place in Schwarzschild radii and its speed in the speed of light carry over: the
  debris flies on the star's orbit at the field's pace (the stars' own at `gravityStrength` 1 and `orbitSpeed`
  1). What the spread gives more energy leaves the hole, what it gives less
  comes back round, falls in and lights the photon ring, as the debris of a tidal disruption event does.
- The debris does not fly with the field and keeps all its speed whatever `gravityInertia` says, until a
  horizon takes it; then it is born again as the rest of the field is. `gravityRelativity` 1 makes its
  orbits precess and plunge as the stars' do.
- With `fieldCollisions` above 0 (particles.md, "Matter in orbit") the debris is a gas: where its stream comes
  back round and crosses itself it stops against itself and settles into a disc. One star torn once, on an
  ellipse relativity turns 65 degrees a pass: `orbitCount` 1, `orbitSize` 5, `orbitEccentricity` 0.6, both
  spreads and `orbitInclination` 0, `orbitTidalShare` 0.5, `orbitTidalSpread` 0.03, and `orbitTidal` 60 for
  a tenth of a second, then 0, so no second star is torn. At `fieldCollisions` 0 the debris draws a rosette
  of loops that pass through each other for as long as it lasts; at 2 it is one compact eccentric disc
  round the hole within 15 s.
- A Sun-like star is torn apart about 24 Schwarzschild radii from a million-solar-mass hole (its own radius
  times the cube root of the masses' ratio, a hundred Suns across: 47 of the hole's GM / c^2) and swallowed
  whole by one of a hundred million, where `orbitTidal` lies inside `orbitClosest`.
