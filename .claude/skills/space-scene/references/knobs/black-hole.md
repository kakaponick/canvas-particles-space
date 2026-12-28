# Black Hole: the hole, its pull, its spin and its place

## The mass in suns

`blackHoleMass` says what the scene is in life and changes no pixel. Its default is Sagittarius A*'s, 4.3 million; M87*
has 6.5 billion, a hole a star left 5 to 100 (GW150914: `blackHoleMass` 36 and `companionSize` 0.81).

- A radius of the shadow is 7.67 km for each sun. measure() gives it under "life" with the seconds of life in one of the
  scene's, which go by `blackHoleSize` too; describe() says each length, mass and speed in words, as "life",
  by the page's mass and not a film's: set({ blackHoleMass }) on the page before asking for a film's numbers.
- In a caption #{orbitSize:life} is "132 million km"; for another language or a shape, the numbers `shadowKm` and
  `lifePace` are read by name.
- A real object's film sets it in "settings"; on a track it rescales the words and nothing else.
- After a merger every one of these numbers is still the main hole's from before it: the merged hole's own radius in a
  caption is written by hand, `shadowKm` times the growth measure() gives under "pair".
- It is not read under a neutron star in the hole's place, 1.4 suns by itself, or with a body of the
  `face` of `earth` that the camera flies round (`earthFlight` 1) or that has no hole beside it (`blackHoleSize` 0): its row then
  measures the whole list, its `radius` being 6371 km. Any other list, with a hole or without, is measured by it: the Sun's true size wants 90 670 suns over the body's
  `radius`, the Earth's 830. That mass is then a ruler for lengths alone: no caption says it, nor a second it gives.
  In the hole's stead the body is told as heavy as the hole, so a true Sun or Earth stands alone, `blackHoleSize` 0 and
  its own `mass` 0, as in the `Sun` and `Earth` presets.
- What a pulsar, a galaxy, a cluster, a blast or a near star tells in seconds, days and years is its own, not the mass's.

## Gravity on the particles

Needs a particle within `gravityReach` radii of a hole. Speed that lasts (rings, slingshots, bent paths) needs
`gravityInertia` above 0 and is grown: 5 to 10 s of warm-up. A disc needs angular momentum, and a straight
flight brings none: the default field, at nature's values, bends into a wake and forms no disc. What brings
one: Orbital Force (`orbitalStrength`, the stand-in for the angular momentum infalling gas carries; the
`Accretion Ring` preset), matter in orbit (gravity alone, particles.md), a flow (flows.md), the orbiting stars
(orbiting-stars.md).

Keys: the pull `gravityStrength`, `gravityFalloff`, `gravityReach`, `gravityRelativity`; the swirl
`orbitalStrength`, `orbitalSwirlSpeed`, `orbitalSpinFollow`, `orbitalSpinFollowCurve`; the speed kept `gravityInertia`; the clock
`gravityFarClock`; the hole's depth in the field `blackHoleDepth`.

- The picture is the same at any frame size, so a 720p tracer shows the 1080p film's orbits. The size is the
  mass: an orbit n radii out takes as many times longer as the hole is larger.
- Orbital Force is the infalling stream's drag: it draws a particle toward the stream's speed, turning at
  `orbitalSwirlSpeed` of the circular speed, so near the hole matter comes to turn with it and a disc gathers
  out to where gravityInertia's description puts its edge. At `gravityStrength` 4.5, `orbitalStrength` 90 and
  `gravityReach` 8 (the `Accretion Ring`), seen straight on with `lensingEnabled` false, the band reaches 3.1
  to 3.2 radii at inertia 0.85 to 0.95, where the law's edge moves from 2.0 to 4.1: the band's edge there is
  not Inertia's (10.12.2026, the mean brightness of rings of the still falling to half of the band's).
- Measure a band with `lensingEnabled` false: the default lens shows it about a radius farther out. Read it
  off the still's pixels, not by eye: the mean brightness of rings a quarter of a radius wide round the
  hole's centre, good to half a radius at 720p.
- Traps of the disc: inside the last stable orbit it spirals in; inside `horizonScale` it is taken; beyond
  `gravityReach` it never forms; a strong pull with high inertia drains the field into the horizon;
  `fieldViscosity` above 0 drains matter in orbit; `orbitalSwirlSpeed` below 1 lets what turns with the stream
  spiral in.
- `gravityFalloff` below 2 shows the reach as an edge where a still strong pull stops (a long exposure draws
  wide, open knots); above 2 digs a tight funnel that feeds the ring hard.

## Capture: the event horizon

Takes only what reaches it: gravity pulling the field in, a flow whose `flowATo` lies inside, an orbiting star
diving in. Key: `horizonScale`.

- A particle taken lights the photon ring (photon-ring.md) and is reborn at the far end of the field.
- `horizonScale` counts Schwarzschild radii (a radius over 2.6) for the field and the orbiting stars, black
  hole radii for a flow's end.
- Trap: at `baseSpeed` 0 the hole uses its surroundings up over the warm-up, and the well and the ring dim as
  the field drains; what is reborn far out, beyond the pull, is dim as the inverse square of its distance.
  `gravityReach` 2 100, the default, holds the whole field, and with `depthFade` 0 keeps it all pulled and
  visible.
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
  3 and `spinTilt` 2, lens off: `frameDrag` 3 winds a wide spiral, `frameDrag` 5.2, its most, a tight one.
  Under a flight (`gravityInertia` 0, `orbitalStrength` 40, `gravityReach` 5) 1 barely shows and `frameDrag` 4
  curls the strokes round the shadow.
- The orbiting stars move by Kerr's law about the spin's axis at any `spinTilt`; `frameDrag` turns a tipped orbit's
  plane with the field's swirl (orbiting-stars.md).
- The ring's bright side: `ringSpinFollow` 1 takes it from the spin, so the tilt, the axis, every move of the
  camera and a merger's spin keep it right with no track. At `ringSpinFollow` 0, the default, a film drives
  `ringSide` and `ringDoppler` along the tilt (craft/start.md, kerr_around): the approaching side at pi plus
  `spinAxis` in radians (0 to 6.28), its contrast growing as the sine of `spinTilt`. Under Follow Spin the
  contrast is still `ringDoppler` times that sine: `ringDoppler` 0.2, the default, leaves a fast spinner's
  ring nearly even, about 0.9 shows a bright and a dim side; raised from a film's start it lights the sides
  of holes that do not spin yet, so a merger raises it along a track.

## A white hole: the shadow lit as its surface

Needs a formed hole: one still forming (`blackHoleFormed` near 0) has no shadow to light.

Keys: `whiteHole`, `whiteHoleColor`; its grid `gridHorizon`, `gridHorizonCells`, `gridHorizonLine`; its
outflow `flowC`, `flowCFrom`, `flowCTo`, `flowCCount`, `flowCLife`, `flowCSwirl`.

- The grid's lines are dark across the light: `gridColor` and `gridHorizonShift` do not reach them, their
  darkness is `gridHorizon`, and at 0 the surface is a plain lit disc.
- The field only falls in, so the outflow is a flow: `flowC` 2, `flowCFrom` 1.1,
  `flowCTo` 14, `flowCSwirl` 0, `fieldEnabled` off, `flowGravity` 1, which times it as a fall from rest run
  backward in place of `flowCLife`. The `White Hole` preset sets all of it.

## Where the hole is

Keys: `blackHoleX`, `blackHoleY`; `blackHoleFollowing`, `followFrequency`, `followDamping`.

- In a film the hole stands at `blackHoleX` and `blackHoleY` in every frame: an eased key glides it, a hold key
  is a cut. The other three are the page's, whose hole a spring carries to the cursor.

## What stands in front of the holes

Needs something nearer the camera than a hole.

Keys: `threeDFrontDepth`, `threeDFrontCurve`, `threeDFrontReach`, `threeDFrontReachBare`, `threeDFrontLetGo`,
`threeDFrontWaves`; near a hole `threeDImage` (lensing.md, "Matter where the rays show it").

- What lies between the camera and a hole is drawn over the shadow, the lens and the ring, unbent; what lies
  far beyond is seen through the lens, as sky is. A circled camera sees the column pass in front of the hole
  on its near side and behind it on its far side; a fly-by sees the particles cross the shadow. A particle
  that changes side leaves its trail where it was drawn.
- The light in front adds to what is behind, so what crosses the ring brightens it.
