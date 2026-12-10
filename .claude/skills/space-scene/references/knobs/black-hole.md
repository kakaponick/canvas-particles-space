# Black Hole: the hole, its pull, its spin and its place

## Gravity on the particles

Needs a particle within `gravityReach` radii of a hole. Speed that lasts (rings, slingshots, bent paths) needs
`gravityInertia` above 0 and is grown: 5 to 10 s of warm-up. A disc needs angular momentum, and a straight
flight brings none: the default field, at nature's values, bends into a wake and forms no disc. What brings
one: Orbital Force (`orbitalStrength`, the stand-in for the angular momentum infalling gas carries; the
`Accretion Ring` preset), matter in orbit (gravity alone, particles.md), a flow (flows.md), the orbiting stars
(orbiting-stars.md).

Keys: the pull `gravityStrength`, `gravityFalloff`, `gravityReach`, `gravityRelativity`; the swirl
`orbitalStrength`, `orbitalSpinFollow`, `orbitalSpinFollowCurve`; the speed kept `gravityInertia`; the clock
`gravityFarClock`; the hole's depth in the field `blackHoleDepth`.

- One law with 3D on or off: 3D off is the 3D camera at rest, looking down the line of flight.
- The picture is the same at any frame size, so a 720p tracer shows the 1080p film's orbits. The size is the
  mass: an orbit n radii out takes as many times longer as the hole is larger.
- The ring Orbital Force and Inertia close stands where gravityInertia's description puts it. At
  `gravityStrength` 4.5 and `orbitalStrength` 90 the law gives 2.2, 3.2 and 4.3 radii at inertia 0.85, 0.92
  and 0.95, and flat tracers peaked at 2.1, 3.1 and 4.4. It widens as the cube root of the pull and as
  (1/(1-i))^(2/3), and stands closer, in radii, round a larger hole. Particles off the hole's depth circle a
  little closer in, so the ring is a band reaching inward.
- Measure a ring with `lensingEnabled` false: the default lens shows each about a radius farther out (3.1,
  4.1, 5.4 above). Read it off the still's pixels, not by eye: the mean brightness of rings a quarter of a
  radius wide round the hole's centre, good to half a radius at 720p.
- Traps of the ring: inside the last stable orbit it spirals in (`gravityStrength` 1 and `orbitalStrength` 40
  put it there up to inertia 0.93); inside `horizonScale` it is taken; beyond `gravityReach` it never forms; a
  strong pull with high inertia drains the field into the horizon; `fieldViscosity` drains matter in orbit.
- `gravityFalloff` below 2 shows the reach as an edge where a still strong pull stops (a long exposure draws
  wide, open knots); above 2 digs a tight funnel that feeds the ring hard.

## Capture: the event horizon

Takes only what reaches it: gravity pulling the field in, a flow whose `flowATo` lies inside, an orbiting star
diving in. Key: `horizonScale`.

- A particle taken lights the photon ring (photon-ring.md) and is reborn at the far end of the field.
- `horizonScale` counts Schwarzschild radii (a radius over 2.6) for the field and the orbiting stars, black
  hole radii for a flow's end.
- Trap: at `baseSpeed` 0 the hole uses its surroundings up over the warm-up, and the well and the ring dim as
  the field drains; what is reborn far out, beyond the pull, is a hairline at the default size floor.
  `gravityReach` 2 100, the default, holds the whole field, and with `particleSizeMin` raised to
  `particleSize` keeps it all pulled and visible.
- measure() gives the share of the field whose frame ran out of pieces: a horizon takes whatever a move or the
  flight's slide carries across it, however fast.

## Spin: a hole that turns (Kerr)

The shadow's flat side needs `spinTilt` well away from 0° and 180° (down the axis the shadow stays round and
only the sky winds); the particles' drag needs `gravityStrength` and `frameDrag` above 0 within
`gravityReach`; the sky's lean needs the lens on.

Keys: `blackHoleSpin`, `spinTilt`, `spinAxis`; the drag `frameDrag`, `frameDragFalloff`.

- The ergosphere lies inside the shadow as seen from outside: no knob draws it; the horizon grid
  (space-grid.md) paints the horizon there.
- Only the share of spin toward the camera swirls on the screen, so the default `spinTilt` (nearly side-on)
  swirls little. The drag alone reads at `orbitalStrength` 0, `baseSpeed` 0, `gravityInertia` 0, `cameraZoom`
  3 and `spinTilt` 2, lens off: `frameDrag` 3 winds a wide spiral, 6 a tight one, 20 closes it into circles.
  Under a flight (`gravityInertia` 0, `orbitalStrength` 40, `gravityReach` 5) 1 barely shows, `frameDrag` 4
  curls the strokes round the shadow and 12 turns the field within three radii into arcs.
- The orbiting stars move by Kerr's law about the spin's axis at any `spinTilt`; a tipped orbit's plane turns
  on its own multiple, `orbitDrag` (orbiting-stars.md).
- The ring's bright side: `ringSpinFollow` 1 takes it from the spin, so the tilt, the axis, every move of the
  3D camera and a merger's spin keep it right with no track. At `ringSpinFollow` 0, the default, a film drives
  `ringSide` and `ringDoppler` along the tilt (craft/start.md, kerr_around): the approaching side at 180° plus
  `spinAxis`, its contrast growing as the sine of `spinTilt`. Under Follow Spin the contrast is still
  `ringDoppler` times that sine: `ringDoppler` 0.2, the default, leaves a fast spinner's ring nearly even,
  about 0.9 shows a bright and a dim side; raised from a film's start it lights the sides of holes that do not
  spin yet, so a merger raises it along a track.

## A white hole: the shadow lit as its surface

Needs a formed hole: one still forming (`blackHoleFormed` near 0) has no shadow to light.

Keys: `whiteHole`, `whiteHoleColor`; its grid `gridHorizon`, `gridHorizonCells`, `gridHorizonLine`; its
outflow `flowC`, `flowCFrom`, `flowCTo`, `flowCCount`, `flowCLife`, `flowCSwirl`.

- The grid's lines are dark across the light: `gridColor` and `gridHorizonShift` do not reach them, their
  darkness is `gridHorizon`, and at 0 the surface is a plain lit disc.
- The field only falls in, so the outflow is a flow: `flowC` 2, `flowCFrom` 1.1 (1.05 snaps to the step),
  `flowCTo` 14, `flowCSwirl` 0, `fieldEnabled` off, `flowGravity` 1, which times it as a fall from rest run
  backward in place of `flowCLife`. The `White Hole` preset sets all of it.

## Where the hole is

Keys: `blackHoleX`, `blackHoleY`; `blackHoleFollowing`, `followFrequency`, `followDamping`.

- A film has no cursor: the hole rests at its position and tracks move it through the same spring, so a low
  `followFrequency` makes it heavy and late.

## What stands in front of the holes

Needs something nearer the camera than a hole, with 3D on or off.

Keys: `threeDFrontDepth`, `threeDFrontCurve`, `threeDFrontReach`, `threeDFrontReachBare`, `threeDFrontLetGo`,
`threeDFrontWaves`; near a hole `threeDImage`, `threeDImageReach` (lensing.md, "Matter where the rays show
it").

- What lies between the camera and a hole is drawn over the shadow, the lens and the ring, unbent; what lies
  far beyond is seen through the lens, as sky is. A circled camera sees the column pass in front of the hole
  on its near side and behind it on its far side; a fly-by sees the particles cross the shadow. A particle
  that changes side leaves its trail where it was drawn.
- The light in front adds to what is behind, so what crosses the ring brightens it.
