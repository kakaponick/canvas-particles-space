# Black Hole: the hole, its pull, its spin and its place

## Gravity on the particles

A particle feels the pull within `gravityReach` radii of a hole, and the swirl with it: Orbital Force is a
share of the pull. Speed that lasts (rings, slingshots,
bent paths) needs `gravityInertia` above 0 and is grown: give it 5 to 10 s of warm-up.

What a particle does: in every frame it spends within reach it is pushed toward the hole by the pull and
sideways by the swirl, `orbitalStrength`, a fixed share of the pull at every distance (its sign the
direction). The ratio of the two is the angle of its path: a high ratio circles the hole, a low one falls
straight in. Without inertia the push is a displacement for that frame only, so the field is dented, bent
toward and round the hole, and runs straight again where it leaves the reach. With inertia the push
becomes speed, and the particle falls, swings and flies on as a body does. A step is a half kick, the move
and a half kick: half the pull where the particle stands changes its speed, that speed moves it, and half
the pull where it lands changes it again, so an orbit holds, and speed is lost only to `gravityInertia`
below 1 or, for matter in orbit, to `fieldViscosity`. A horizon takes whatever its move or the flight's
slide carries across it, however fast; measure() gives the share of the field whose frame ran out of pieces.

| What | Keys |
|---|---|
| Pull towards the hole, × the stars' gravity (negative pushes away) | `gravityStrength` |
| Sideways force that makes them swirl (the sign is the direction), and in 3D how far its axis follows the hole's spin and along what curve of the spin | `orbitalStrength`, `orbitalSpinFollow`, `orbitalSpinFollowCurve` |
| How much of the speed gravity gives them they keep | `gravityInertia` |
| The share of relativity's term in the pull; whose clock matter near a hole moves by, its own or a far camera's | `gravityRelativity`, `gravityFarClock` |
| How far it reaches, in radii, and the power of the distance it falls by | `gravityReach`, `gravityFalloff` |
| Where the hole sits in depth | `blackHoleDepth` |

- `gravityStrength` is a multiple of the gravity the orbiting stars and a pair move by: GM = c^2 r_s / 2,
  with c the scene's speed of light, 1.2 short sides of the frame a second, and r_s the shadow's radius
  over 2.6. At `gravityStrength` 1, the default, the field's clock is the stars' at `orbitSpeed` 1. It multiplies the pull
  alone: at any G, and with no hole, the field keeps their speed of light, so above 1 matter falls in faster
  than a hole of that size lets it (past light's speed by its own clock near the horizon); at 0 and below a
  spinning hole turns no space (`frameDrag`'s gate). The pull at the shadow's edge is G c^2 / (5.2 R), R the
  shadow's radius: 7.70e-5 G S / share CSS pixels a 60 Hz frame squared, S the frame's short side in CSS
  pixels and share the shadow's radius as a share of it (0.08 at the default `blackHoleSize`), which is
  0.69 G at 720p and 1.04 G at 1080p. Three things follow. A picture is the same at any frame size: a 720p
  tracer shows the orbits of the 1080p film. A hole's mass is its size: a larger hole pulls less at its
  own edge, more at a given place on the screen, and turns its matter slower (an orbit n radii out takes
  as many times longer as the hole is larger). And a second hole's mass is `companionSize` of the main
  one's.
- The law is one, with 3D on or off: the hole is a point in space, the distance is true, the reach a
  sphere of `gravityReach`, the swirl turns about the line of flight or the spin's axis
  (`orbitalSpinFollow`, `orbitalSpinFollowCurve`). 3D off is the camera at rest, looking down the line of
  flight.
- `gravityInertia` is the share of the speed the holes gave a particle that it keeps every 60th of a
  second, its speed beside the flight's: below 1 the flight draws it back toward the flight's speed, and at
  1 the flight is the speed a particle is born with and keeps, a new `baseSpeed` pushing every particle at
  once (particles.md, "The flight"), and the holes bend and swallow the flight as they do any matter. Under a steady push its speed builds to 1 / (1 - inertia) times the classic displacement: ten
  times at 0.9. So a falling particle hurries as it nears the hole, and one passing close with the swirl's
  sideways speed swings round instead of falling in: near passes close into orbits and a turning ring
  gathers round the shadow, while those that swing out leave and the field outside thins. At 1 nothing is
  lost: free fall, slingshots, straight streaks after bent paths. Raising it strengthens the hole's hold,
  so a strong pull with high inertia drains the field into the horizon. Orbital Force and the second black
  hole add to that speed too; the turning space of a spinning hole carries it round and adds nothing
  ("Spin", below). The kept speed lies along all three axes.
  Orbits that last without it are matter in orbit (below) and the orbiting stars (orbiting-stars.md).
- Where that ring stands follows from the step itself. A particle circles where the swirl's push, kept
  frame after frame, makes a speed whose turn the pull can hold: with the pull g at r, the swirl
  k = `orbitalStrength` / 50 times it and i the inertia, its speed is g k / (1 - i) and it turns by
  (1 - i) / k a frame, so at `gravityFalloff` 2
  r / R = (7.70e-5 `gravityStrength` k^2 / ((1 - i)^2 share^2))^(1/3), R the shadow's radius and share that
  radius as a share of the frame's short side: 0.23 (`gravityStrength` k^2 / (1 - i)^2)^(1/3) at the
  default size. `gravityRelativity` 1 strengthens the pull and the swirl alike by 1 / (1 - 0.58 R / r),
  which stands the ring about 7% farther out at three radii. That is the ring at the hole's own depth;
  particles off it feel the layer's weaker pull and circle a little closer in, so the ring is a band
  reaching inward from there. At `gravityStrength` 4.5 and `orbitalStrength` 90 the law gives 2.2, 3.2 and
  4.3 radii at inertia 0.85, 0.92 and 0.95, and the flat tracers' rings peaked at 2.1, 3.1 and 4.4 with
  the lens off; the default lens shows each about a radius farther out (3.1, 4.1 and 5.4). A place round the
  hole is read on a tracer with `lensingEnabled` false, off the still's pixels, not by eye (good to half a
  radius at 720p): the mean brightness of rings a quarter of a radius wide round the hole's centre, R being
  `blackHoleSize` percent of the short side. The ring widens
  as the cube root of the pull and as (1 / (1 - i))^(2/3), stands at the same radii at any frame size, and
  stands closer, in radii, round a larger hole (as share^(-2/3)). A ring inside the last stable orbit
  spirals in (`gravityStrength` 1 and `orbitalStrength` 40 put it there up to inertia 0.93), one
  inside `horizonScale` is taken, and one beyond `gravityReach` never forms.
- `gravityFalloff` is the power of the distance the pull falls by, at the same strength at one radius: 2
  is Newton's inverse square. Lower reaches farther with the same pull at the shadow, so the whole field
  within `gravityReach` bends toward the hole and the reach shows as an edge, where a still strong pull
  stops; a long exposure draws wide, open knots. Higher leaves the field straight and digs a tight funnel
  at the shadow, which feeds the ring hard. The second hole falls by the same power; relativity's term
  multiplies it, and the turn of space round a spinning hole falls by its own law (`frameDragFalloff`).
- `orbitalSpinFollow` turns the swirl's axis from the line of flight to the spin's axis as it stands
  in the scene, by its share times the spin (as a share of the fastest) raised to
  `orbitalSpinFollowCurve`: at 1 the share grows evenly with the spin, below 1 a slow spin already tips
  the disc most of the way, above 1 only a fast spin does. A tilted, fast-spinning hole then winds a
  tilted disc. The flows, the orbiting stars' birth plane and Particles on Sheet lie in the plane facing
  that axis, so they tip with it.
- `gravityRelativity` is the share of general relativity's term in the pull: by its own clock a body round
  a Schwarzschild hole moves by Newton's pull times 1 + 3 L^2 / (c^2 r^2), L its angular momentum per mass
  round the hole, and at `gravityRelativity` 1, the default, the particles move so, on the geodesics the orbiting stars
  follow. Far out nothing changes; near the hole no orbit lasts inside 1.15 radii (three Schwarzschild
  radii, the last stable orbit), none stays bound inside 0.77 (two), and an ellipse turns
  6 pi GM / (c^2 a (1 - e^2)) further round each pass. What keeps no speed (`gravityInertia` 0) has no
  angular momentum and falls by Newton's pull. Speeds are counted by the body's own clock: 0.58 c on the
  last stable orbit, which the camera sees as 0.5 c. 0 is Newton's alone. `gravityFalloff` shapes Newton's
  part, which the term multiplies. Round a spinning hole the pull is Kerr's, its terms of the spin under
  `gravityRelativity` too (the turn of space under `frameDrag`), and so are the last stable orbit and the
  horizon ("Spin", below).
- `gravityFarClock` 1, the default and the real thing for a camera far from the hole, moves matter near a
  hole by that camera's clock: each particle's step is shortened by d tau / dt = (1 - r_s / r) / E, E its
  energy per mass, so matter slows as it nears the horizon, never crosses it, and fades there as
  `gravityRedshift` takes its light: the frozen fall a far observer sees. 0 moves it by its own clock, and
  it falls through the horizon in its own short time. The flight is a speed of each particle's own and is
  slowed with it; away from the holes a clock is slowed by its speed alone, sqrt(1 + u^2) times (special
  relativity), so a far camera sees nothing outrun light, and a `baseSpeed` past light's (1) only nears
  light's pace. Matter on the sheet follows it too.

## Capture: the event horizon

A horizon takes only what reaches it: gravity pulling the field in, a flow whose `flowATo` lies inside, an
orbiting star diving in.

What a particle does: crossing the horizon, it is taken, its light goes to the photon ring (photon-ring.md),
and it is reborn at the far end of the field. The field is taken at the horizon's own sphere, by the true
distance, and matter in front of a hole is seen against its shadow down to the horizon, fading by
`gravityRedshift`.

`horizonScale` is the radius of no return: in Schwarzschild radii (a radius over 2.6) for the field and the
orbiting stars, in black hole radii for a flow's end.

- 1 is the horizon itself, the real thing; 2.6 is a sphere as wide as the shadow. The sphere is never
  smaller than 1.05 Schwarzschild radii while `horizonScale` is above 0: there a fifth of a percent of a
  particle's light is left, and `gravityFarClock` would hold it there for ever. A planet's surface
  (`planetSurface`) takes what reaches it.
- Growing it over a film swallows the orbiting stars one by one, each with a flare on the ring.
- What the hole takes comes back at the far end of the field, where gravity may not reach it and the
  default size floor draws it as a hairline. So at `baseSpeed` 0 the hole uses its surroundings up over the
  warm-up: the well and the ring dim as the field drains. A `gravityReach` that holds the whole field (2 100,
  the default) with `particleSizeMin` raised to `particleSize` keeps the whole field pulled and visible.

## Spin: a hole that turns (Kerr)

The shadow's flattened side needs `spinTilt` well away from 0° and 180°
(down the axis the shadow stays round and only the sky winds); the particles' drag needs `gravityStrength`
and `frameDrag` above 0 and particles within `gravityReach`; the sky's lean needs the lens on.

| What | Keys |
|---|---|
| How fast it turns | `blackHoleSpin` |
| Angle of its axis to the camera: 0° down the axis, 90° side-on | `spinTilt` |
| Which way the axis points on screen, from up toward the left | `spinAxis` |
| How hard the spin carries the particles round, × what the spin itself gives | `frameDrag` |

| How many powers of the distance faster than nature the turn of space fades (0 the real thing) | `frameDragFalloff` |

- Spin reshapes the shadow: the side turning toward the camera flattens and the shadow
  shifts the other way, the photon ring along the outline. `blackHoleSize` stays the mass, so a spinning hole's shadow is a little smaller. The ergosphere,
  where nothing can stand still against the spin, lies within the shadow as seen from outside, so no knob
  draws it; the horizon grid (space-grid.md) paints the horizon itself there.
- The lens follows the light itself round a Kerr hole: the sky is dragged round and the rings inside the
  Einstein ring lean to one side.
- What a particle does near a spinning hole: it moves by Kerr's law, the pull, the turn of space and the
  clock of a spinning hole together. Space there turns about the spin's axis at Kerr's rate, which is
  Lense-Thirring's spin × c r_s^2 / (2 r^3) far out and slower near the hole (by 5% one shadow radius from
  the middle, by 15% at 1.5 r_s), and carries the particle's place and the speed it keeps round together:
  a speed of 0.070 c one shadow radius from the middle at the fastest spin (c the scene's speed of light,
  1.2 short sides a second, at any `gravityStrength` above 0) that falls about as the square of the
  distance, out to `gravityReach`. At the default size and the fastest spin a turn there takes 6.0 s, and
  1.3 s at 1.5 r_s, the photon sphere of a hole that does not spin. It is a transport, not a
  force: nothing of it is kept as speed, so what leaves the
  turning space flies on as it came. What moves through turning space (a field under `gravityInertia`,
  matter in orbit, a torn star) is also pushed along the radius, out when it goes round with the turn and
  in when against it, so matter turning with the hole orbits closer in than matter turning against it: the
  last stable orbit, 3 r_s at no spin, is 1.16 r_s at Spin 0.9 and 0.62 at 0.998 going round with the hole
  and 4.36 and 4.50 against it, and the horizon, where matter is taken, is drawn in to 0.72 and 0.53 r_s.
- Where the real drag (`frameDrag` 1) reads: the fall goes as `gravityStrength` and the turn as its square
  root, so at `gravityInertia` 0 and the default size the turn is 1.5 times the fall's step at
  `gravityStrength` 1 and half of it at 10, at every distance, since both fall as the inverse square. For
  the drag alone, `orbitalStrength` 0, `baseSpeed` 0, `gravityInertia` 0 and a zoom (`cameraZoom` 3): the rays of an infall
  lean into an open spiral over the whole frame, about 55° at `gravityStrength` 1 and 25° at 10;
  `frameDrag` 3 winds a wide spiral, 6 a tight one and 20 closes it into circles round the shadow (flat
  tracers at `spinTilt` 2 with the lens off). Only the share of spin toward the camera swirls on the
  screen, so a hole seen nearly side-on (the default `spinTilt`) swirls little. Under a flight at
  `gravityInertia` 0, `orbitalStrength` 40 and `gravityReach` 5 the flight's own streaks and the swirl
  cover it: 1 barely shows,
  `frameDrag` 4 curls the strokes round the shadow and 12 turns the field within three radii into arcs
  circling the hole. `frameDrag` 0 keeps the shadow, the lens and the stars' swing and lets the particles
  fall straight.
- `frameDragFalloff` is how many powers of the distance faster than nature's the turn fades. 0, the
  default, is the real thing, a rate that falls as 1 / r^3: a spiral as wide as `gravityReach`. 1 holds
  the vortex near the shadow and leaves the field farther out falling straight, a stand-in (a caption over
  it may say that space turns near the hole, not how its turn falls off); 2 and above hold it to a skin
  round the shadow. The strength at the shadow's edge stays `frameDrag`'s. Both modes, both holes.
- The orbiting stars move by Kerr's law too, about the spin's axis as it stands in the scene, at any
  `spinTilt`: a tipped orbit's plane turns about that axis, on its own multiple `orbitDrag` (orbiting-stars.md).
- Two holes that merge leave one spinning about the axis of their orbit, which takes over as the shadows
  join, plus each hole's own spin (`blackHoleSpin`, `companionOwnSpin`) by the square of its share of
  the mass (companion.md).
- The ring's bright side: `ringSpinFollow` 1 takes the side and the contrast from the spin as the camera
  sees it, so the tilt, the axis, every move of the 3D camera and a merger's spin keep the ring right with
  no track for it. At `ringSpinFollow` 0, the default, `ringSide` and `ringDoppler` are what is set, and a film drives them
  along the tilt (craft/start.md, kerr_around): the approaching side lies at 180° plus
  `spinAxis`, and the contrast a real hole shows grows as the sine of `spinTilt`. A hole without spin keeps the settings.
  Under Follow Spin the contrast is still `ringDoppler` times that sine: at `ringDoppler` 0.2, the default, the ring of a
  fast-spinning hole stays nearly even, and about 0.9 shows a bright and a dim side. Raised from the start
  of a film it lights the sides of holes that do not spin yet, so a merger raises it along a track.
- The `Kerr` preset is the `Nature` preset (presets.md) spinning near its fastest, seen nearly side-on;
  Follow Spin, at nature's 1 there, puts the ring's bright side on the flat side.

## A white hole: the shadow lit as its surface

A hole still forming, `blackHoleFormed` near 0, has no shadow yet to light. `horizonScale` does not matter: the
surface is the shadow itself.

| What you want | Keys |
|---|---|
| The share of the shadow lit as the surface: 0 a black hole, 1 a white one | `whiteHole` |
| The light of that surface | `whiteHoleColor` |
| Its grid, dark across the light: brightness, cells, line width | `gridHorizon`, `gridHorizonCells`, `gridHorizonLine` |
| Matter leaving the surface: a flow whose radii run out from the shadow's edge | `flowC`, `flowCFrom`, `flowCTo`, `flowCCount`, `flowCLife`, `flowCSwirl` |

- The surface is painted in the composite pass's shadow block: the lens still bends the sky behind it, the
  photon ring still stands on the edge, and the grid is the horizon grid (the previous section) bent by the
  same lens, so its lines crowd toward the rim. With `gridHorizon` 0 the surface is a plain lit disc.
- Its lines are dark, not Grid Color: `gridColor` and `gridHorizonShift` do not reach them, and their darkness
  is `gridHorizon`.
- Matter does not come out of the hole by the field's laws (the field falls in). The outflow is a flow: `flowC`
  2, `flowCFrom` 1.1 (the slider's step: 1.05 is set to 1.1), `flowCTo` 14, `flowCSwirl` 0, with `fieldEnabled`
  off, at `flowGravity` 1, which times it as a fall from rest far away run backward (fast off the surface,
  slowing as it climbs) in place of `flowCLife`. The `White Hole` preset (presets.md) sets all of it.
- A stand-in: a white hole's surface is the horizon run backward in time, and its light is drawn flat, not
  computed from its emission. A second hole's shadow stays black; its own grid (`gridHorizonCompanion`) lies on
  black.

## Where the hole is

| What | Keys |
|---|---|
| Where it rests, as shares of the frame | `blackHoleX`, `blackHoleY` |
| Whether it follows the cursor, and how stiffly it moves to where it is sent | `blackHoleFollowing`, `followFrequency` |
| How it stops there: swinging past and ringing back (below 1), without overshoot (1), creeping up (above) | `followDamping` |
| What stands in front of the holes: the band behind a hole the lens takes, how its share grows, how far round a hole it reaches (Einstein rings, shadow radii), the width it lets go over, how far the waves slide it | `threeDFrontDepth`, `threeDFrontCurve`, `threeDFrontReach`, `threeDFrontReachBare`, `threeDFrontLetGo`, `threeDFrontWaves` |

- Setting a position anchors the hole. A film has no cursor: the hole rests at its position and tracks
  move it through the same spring, so a low `followFrequency` makes it heavy and late.

## What stands in front of the holes

It needs something nearer the camera than a hole, with 3D on or off; the image, matter within
`threeDImageReach` of a hole.

- Whatever lies between the camera and a hole (a particle, a star's trace, a flow, a line of the
  lattice or the sheet) is drawn over the shadow, the lens and the ring; what lies far beyond is seen
  through the lens, as sky is. So a camera circled to the side sees the column pass in front of the
  hole on its near side and behind it on its far side, and a fly-by sees the particles it passes cross
  the shadow. A particle that changes side leaves its trail where it was drawn.
- Matter near a hole drawn where its rays show it (`threeDImage`, `threeDImageReach`): lensing.md, "Matter where the rays show it".
- Beyond the image's reach the boundary is a band, `threeDFrontDepth` radii deep behind the hole, over
  which the share seen through the lens grows as a thin lens's bend does (`threeDFrontCurve` bends that
  growth). At 0 the lens takes everything behind the hole's plane there.
- The light in front adds to what is behind, in linear light, so what crosses the ring brightens it.
  `threeDFrontWaves` is how much the waves and a blast's matter front slide what is in front: 1 for a wave
  that passes between the holes and the camera.
- With two holes an end within the image's reach of either is moved by both holes' rays. Beyond it, what
  lies between them is behind the nearer one alone, which bends and covers it within `threeDFrontReach` of
  its Einstein rings or `threeDFrontReachBare` of its shadow's radii, whichever is wider, letting go over
  `threeDFrontLetGo` times that; elsewhere it is drawn where it is, so the matter round the farther hole
  keeps its shape while the other circles.
