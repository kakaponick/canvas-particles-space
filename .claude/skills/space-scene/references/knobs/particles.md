# Particles: the field that flies at you

## The flight: the particle field

A particle gives off its light whether it moves or not:
one that stands still lays it on its disc. The field is a grown look: its trails show after about a second
of warm-up, its falls, rings and long exposures after several (black-hole.md says which).

What a particle does: it is born at the far end of the field, `farZ` deep, in a disc of `spawnRadius`
round the point `fieldAtHole` sets, and flies straight toward the camera at `baseSpeed`, in c, each at its
own share of it (`speedVariance`; high values add a few very fast streaks). It is reborn at the far end when it
passes the camera or crosses a horizon (black-hole.md, "Capture"). `flightDirection` -1 flies it away instead, born just
in front of the camera and reborn there when it passes the far end: the streaks run in from the edges and
gather at the point ahead, a camera pulling back; between 1 and -1 the flight slows through 0, so a track
on it turns the flight round smoothly. `scaleFlight` adds the frame's pace through the powers of ten
(`frameMetres` a second, times it, in c): in while the frame shrinks, back while it grows, still where it stops.
A particle is born with the flight and, at `gravityInertia` 1 (the default), keeps it. The flight is the
motion of the camera's and the holes' frame through the matter, so a change of `baseSpeed`,
`flightDirection` or `scaleFlight` (the wheel's too) is that frame's acceleration: every particle that keeps
its speed, matter in orbit, debris and the orbiting stars as well, feels it at once as the same push, so a
track on the flight moves the whole field in the frame it moves. Matter on the sheet takes the part of the
push that lies in its plane: none while the hole does not spin (its equator faces the line of flight), nearly
all with a fast `blackHoleSpin` and a `spinTilt` near 90°, whose equator, turned by `orbitalSpinFollow`,
lies along the line of flight (0.96 of it at spin 0.9 and the default `spinTilt` 80°). A slow change is ridden out by
what a hole holds; a sudden one kicks it. A particle born at its share of the flight keeps that share less
one of the flight it was born at, so a field just slowed or stopped streams on a little, about 0.3 of the old
flight for most particles, until it is made anew; `gravityInertia` 0 brings it to the new flight within the
frame.
Only the holes bend its path (black-hole.md). The flight is the particle's own speed, which its clock
and its Doppler shift read: `baseSpeed` is in c, u by its own clock, the same flight in a frame of any
shape; past light's speed (1) it only nears light's pace, and at 3 the frame is a bright blue cone ahead in a
dark red field, the hole seen through it. Each
frame it draws a stroke, its disc swept from where it was seen last frame to where it is seen now, and lays
on it the light it gave off over the frame. Seen straight on, the flight streams outward from the point the
field flies out of, fastest near the camera and toward the frame's edges.

Its light, and how much of it a stroke lays (the gate most often missed): lighting.md, "A particle's light adds".

Predict a stroke from the knobs: its direction is the particle's move on the screen (out from the point
ahead, bent toward the hole by the pull, round it by the swirl), its length that move per frame, its tail
the trails that stay (`trailIntensity`), its brightness its light spread along that length.

| What | Keys |
|---|---|
| How many, how deep, how wide | `numParticles`, `farZ`, `spawnRadius` |
| What point it is born around | `fieldAtHole` |
| How fast | `baseSpeed`, `speedVariance` |
| Which way it flies, and how far it flies with the frame's pace through the powers of ten | `flightDirection`, `scaleFlight` |
| Space itself growing between its matter (Hubble's law), and the redshift of light from the far end | `expansion`, `expansionRedshift` |
| What a particle looks like: its width near and far, the trails it leaves | `particleSize`, `particleSizeMin`, `trailIntensity` |
| How much the particles differ from each other in width | `particleSizeSpread` |
| Colours | `colorPalette` (the sky behind them is `backgroundR`, `backgroundG`, `backgroundB`: stars.md) |

- A particle thins with distance from `particleSize` down to `particleSizeMin`, and `depthFade` dims it
  with distance between `minOpacity` and `maxOpacity`. Raise the size floor to the size and the field is
  strokes of one width, a flat graphic look, and the far end of the field stays visible; at 0 the far
  field thins away. This matters wherever the hole has taken particles: they are reborn at the far end,
  where at the default floor they are hairlines. One the far end cannot hold outside the horizon (the flat
  mode at `baseSpeed` 0, where the far end is a speck at the vanishing point) comes back anywhere out to
  the frame's corners, evenly, and falls in again from there: the field thickens toward the hole by itself.
- No two particles are alike: `particleSizeSpread` draws each wider or thinner than its distance gives,
  `particleLightSpread` gives each a light of its own with the mean kept, a few bright and most dim. Their
  light adds, so a crowd is as bright as how many it holds at any spread; the spread is the grain a thin
  field shows.
- The trail is the fade of the picture, not part of the particle. `trailIntensity` 0 never fades: a long
  exposure, every stroke a particle has drawn kept. With `baseSpeed` 0 beside it the frame is the map of
  the hole's pull, drawn over seconds.
- The field is born round the centre of the frame and flies out of it. A hole placed off the centre is
  then fed from the side with more frame: what falls in gathers on one side, and a swirl winds that side
  round. `fieldAtHole` 1 centres the field on the hole: matter comes in from every side alike, and a hole
  moved along a track carries its field with it.
- `colorPalette` is an array of colours with shares; a particle takes its colour at birth, so a new palette
  arrives as particles are recycled. Set it at the start; the background channels move along tracks.
- `numParticles` is exact on the page and in a film: the graphics card steps and draws them all.
- `fieldEnabled` false takes the field away, and the flows, the grids, the stars and the lens are the
  whole scene. Turned on again, the field is made anew at every depth.

## Expansion: space that grows

A said law, a grown look: the streaks show at once, the field's even fill
after a few seconds. The camera stands outside the middle the matter recedes from, so it sees the flow
across the picture; an observer inside the expansion sees nothing cross the sky, only recede and redden.

- Every particle of the flight is carried from the middle of the field (the point the camera circles, at
  the hole's depth) by the share of its distance `expansion` gives a second, so its speed goes as its
  distance: streaks that grow longer outward and a dark middle, Hubble's law drawn from one place. 0.1 to
  0.2 reads; `baseSpeed` 0 shows it alone, and `blackHoleSize` 0 takes the hole out of a film about the
  universe. Below 0 it runs backward, the field falling together.
- `expansionRedshift` is the redshift z at the far end of the field: far matter turns toward
  `ringColorReceding` (by `particleDopplerTint`) and dims (by `particleBeam`), so a deep field fades red
  with distance. While space shrinks the shift is blue and brightens, which whitens a dense field: lower
  it for a contraction.
- Trap: matter in orbit, on the sheet, in a shape and in a jet is bound and is not carried. Matter that
  leaves the field is made anew anywhere in it, so the field stays as full: a film that wants the field to
  thin lowers `numParticles` along a track.
- Where growth and a pull are even, r = (GM / H^2)^(1/3) round a mass (`gravityInertia` 1), the field is
  dark between matter falling in and matter receding; GM, in short sides cubed a second squared, is 0.277
  times Gravity times the shadow's radius as a share of the short side. Trap: that place is a sphere inside
  a column 5 000 deep, and matter before and behind it crosses the same pixels at Hubble's pace, so the
  whole field seen straight on draws radial streaks and no ring. It shows as one narrow current through the
  mass seen from the side (`spawnRadius` 150, `cameraYaw` 70), with marks at that radius either way along
  it (`films/standoff/standoff.js`): matter carried from within two thirds of the radius turns back and
  falls, from beyond it leaves.

## Matter in orbit: the field moved by gravity alone

A said look in where it is born,
a grown one in what gravity then makes of it: give it a few seconds.

The field's flight and its Orbital Force are stand-ins: the flight is the camera's travel, and the swirl
gives matter the angular momentum gravity alone does not. Matter in orbit needs neither. A share of the
particles is born moving round the hole at a circular orbit's speed, and from then on only gravity moves
it, with the pull of both holes, the turning space of a spinning one and `gravityRelativity`.

| What | Keys |
|---|---|
| The share of the particles born in orbit | `fieldOrbit` |
| The band they are born in: its middle and its width, in black hole radii | `fieldOrbitRadius`, `fieldOrbitSpread` |
| Their height off the equator, as a share of their radius; the scatter of their speeds round a circular orbit's | `fieldOrbitThick`, `fieldOrbitScatter` |
| The share of them born round the second hole, moving with it | `fieldOrbitSecond` |
| How fast they lose angular momentum and spiral in | `fieldViscosity` |
| How fast they take the motion of the matter round them, in the orbit's angular speed: streams merge, a ring spreads both ways | `fieldCollisions` |
| Their sound speed as a share of a circular orbit's speed: gas pushes from dense to thin | `fieldPressure` |
| How far they glow by a thin disc's heat at their radius: redder and dimmer outward, 1 the law | `fieldOrbitHeat` |
| The magnetic field that throws their gas into jets, a GRMHD simulation's: none, SANE or MAD; the matter on it, which caps the jets' speed; the jets' shape past the simulation's reach; where matter in orbit and in the jets is made anew | `magnet`, `jetLoading`, `jetShape`, `jetLength` |

- Born in the main hole's equator (in 3D the plane across the swirl's axis; flat, the screen), at a
  circular orbit's speed in the pull it feels, relativity's term included (a third of the speed of light
  squared on the last stable orbit; round a spinning hole Kerr's circle, or off its equator the spherical
  orbit through its place), the way `orbitalStrength` turns (its sign alone), plus the speed of
  the hole it circles. It does not fly, but a change of the flight pushes it as it pushes every particle
  ("The flight", above): a slow one the disc rides out, a sudden one kicks it, and what the kick gives more than its
  escape speed leaves. It keeps all its speed whatever `gravityInertia` says, feels no `orbitalStrength` and
  no `gravityReach`: an orbit is gravity's alone.
- An orbit holds: the step takes the pull where the particle stands, so nothing but `fieldViscosity`
  winds it in, and at 0 a ring born four radii out is the same thin ring seconds later.
- What follows is the law's, not a knob's: circles far out, ellipses that precess (`fieldOrbitScatter`
  above 0 with `gravityRelativity` 1), a plunge from inside the last stable orbit, a band inside it that
  empties: 1.15 radii round a hole that does not spin. Round a spinning hole the orbit is Kerr's: space
  carries the disc round (`frameDrag`), and a disc going round with the hole holds closer in (0.45 radii at
  Spin 0.9, 0.24 at 0.998), one going against it farther out (1.68 and 1.73); the horizon that takes the
  plunge is drawn in too (0.28 and 0.20 radii). Round a pair (`companionSize`, `fieldOrbitSecond` between 0 and 1) each hole
  keeps a disc and the other's pull tears its outer orbits: matter crosses between the two near the point
  between them and is flung out, which no flow can draw.
- `fieldViscosity` takes that share of the speed round the nearer hole for each radian turned, so a
  particle spirals in over about 1 / (2 pi `fieldViscosity`) turns (16 at 0.01), is taken at the horizon,
  feeds the ring and is born again in the band: a disc that stays fed. In a real disc the rate is
  alpha (H / R)^2, 0.001 to 0.01. 0 keeps every orbit. A turn far out is long (at `gravityStrength` 1 and
  the default size 11 s five radii out, under a second on the last stable orbit), so a disc that must
  drain within a shot takes 0.1 to 0.2, or a stronger `gravityStrength`.
- `fieldCollisions` and `fieldPressure` make matter in orbit a gas. At 0, their defaults, it is a cloud of
  test particles, each feeling the holes and nothing of its neighbours: streams that cross pass through
  each other, and a ring never spreads. It needs matter in orbit round the main hole, enough of it to have
  neighbours (below).
- `fieldCollisions`: a particle's speed in the equator goes toward the mean of the matter round it, at
  this many times the orbit's angular speed there (1: 63% of the way in the time the orbit turns a
  radian, at any frame rate). The whole keeps its angular momentum, so where `fieldViscosity` takes it away
  to nowhere, collisions carry it outward: the inner gas is held back and falls in, the outer is sped up.
  A ring 0.3 radii wide four radii out, `fieldViscosity` 0, `gravityStrength` 1: at 1 it reaches from 3.0
  to 5.0 radii after two turns (15 s) and from 2.0 to 6.5 after eight, when the first of it is at the
  hole; at 4 from 1.9 to 5.6 within 5 s, and it feeds the hole from then on. That is a disc whose
  viscosity is `fieldCollisions` / 6 times a cell squared times the orbit's turn, a cell being a twentieth
  of the distance from the hole: an alpha disc as tall as a twentieth of its radius with alpha =
  `fieldCollisions` / 6. Streams that cross stop each other within a turn at 1 and flow on as one, an
  eccentric ring where the stream was eccentric: a torn star's debris (orbiting-stars.md) settles into a disc
  instead of drawing a rosette of loops.
- `fieldPressure`: the push is the share squared times the hole's pull times the change of the density's
  logarithm per e-fold of the distance, down the density. 0.05, a thin disc, softens an edge and hardly
  moves a ring wider than a twentieth of its radius. 0.1 widens a ring 0.4 radii wide four radii out to
  3.2..4.9 radii within 2.5 s, at about three quarters of its sound speed, and holds it about that wide.
  From 0.2 a ring bursts: its edges fly off at near the speed that leaves the hole. With
  `fieldCollisions` the two are a disc of gas: collisions carry the angular momentum, pressure sets how
  wide a ring stands.
- The gas is read from a map of the main hole's equator, made anew each frame: 128 cells round the hole,
  each a twentieth of its distance from the hole wide and deep, from 0.3 to 160 radii. So it needs
  neighbours: a particle alone in its cell has no mean to go to, and a wide disc of a few thousand
  particles hardly collides (24 000 in a band a few radii wide do; raise `numParticles` or narrow the
  band). Pressure sees what is at least a cell wide: a hairline ring is not pushed apart. The edge of a
  spreading ring is ragged by a cell or two, steps the shear draws out into a spiral: the grain of the
  particles, not an arm of the law. Round the main hole only: what is nearer a second hole, on the sheet,
  held by the jets' field, flying off for good, or in the flight is left as it was. In 3D the map counts a column
  of the disc as one place and changes only the speed in the equator, so matter keeps its height
  (`fieldOrbitThick`) and a tilted stream its tilt. Collisions go by the frame's time, not by
  `gravityFarClock`.
- A particle of matter in orbit or in a jet that passes `jetLength` from the main hole is born again.
  Raising `fieldOrbit` moves particles into orbit at once; lowering it sends them back to the flight.
- Trap: `jetLength` is the one boundary, so the band (`fieldOrbitRadius` plus half `fieldOrbitSpread`) and
  a second hole's disc (`companionDistance` and its band) stand inside it: matter born past it is born again
  at once, every frame, and draws nothing.
- Its light is still its own speed on the screen, and `particleDoppler` turns the side of the disc coming
  toward the camera bluer and brighter (lighting.md). Seen face on (the camera at rest, or `cameraPitch` 0) an
  orbit crosses the sight and is only dimmed.
- The step takes a frame of it in pieces a tenth of its distance from the nearer hole long, eight at most:
  the last stable orbit takes about 50 frames a turn at `gravityStrength` 1 and the default size, fewer as
  the square root of `gravityStrength` and more with the hole's size, and is stepped finely there. Round a
  hole a quarter of the default size, or from `gravityStrength` 10 up, the innermost orbits outrun the eight
  pieces and their precession is the step's as much as the law's.
- `fieldOrbitHeat` lights it as a thin disc's gas is lit: hottest in a ring 1.36 times its last stable orbit
  out, about 4 Schwarzschild radii (1.6 radii) round a hole that does not spin and 1.6 round one of Spin 0.9
  for a disc going round with it, the gas farther out redder (toward `ringColorReceding`, by
  `particleDopplerTint`) and dimmer as the fourth power of its heat, 0.65 of the light at 6 Schwarzschild
  radii and 0.08 at 15 round a hole that does not spin. 1 is the law,
  a bright inner ring with a faint skirt; about 0.25 keeps a wide disc in view; `fieldOrbitHeat` 0, the default, leaves it lit
  by its speed alone. It lights a torn star's debris and matter on the sheet the same way, and only what
  its hole holds: matter that flies off for good, a jet's or a torn star's, shines by its speed alone.

## Magnetic field: jets out of a disc's gas

Its jets need matter in orbit where the simulation's flow carries it away, seen best in 3D: a thick disc (`fieldOrbit` with `fieldOrbitThick` about 1) or
a torn star's gas. The page fetches the kind's tables (MAD's five, 19.4 MB; SANE's two, 7.3 MB) the first
time `magnet` names it, and the field holds nothing till they come, a second or two on a fresh page; a
film's render waits for them.

- No jet is told. The field is the one a general-relativistic MHD simulation of a hot, thick disc left round
  a hole of that spin (Dhruv et al. 2025, CC BY 4.0), averaged round the axis and played as its snapshots
  run. It moves matter at the simulation's own speed where the gas's magnetisation σ is above 1 (the
  funnel), and below it where the gas leaves for good, unbound (its energy −u_t at least 1) and moving out
  (the jet's sheath and the disc's wind); the rest, bound or falling in, lives as a disc's (`fieldViscosity`,
  `fieldCollisions`, `fieldPressure`). The jets rise in a funnel about the disc's axis from both poles,
  hollow along the axis itself.
- What a jet looks like: the disc's gas reaches the field at the funnel's wall, and the sheath carries what
  is unbound there out along the funnel as it narrows: gas from MAD 0.94's wall reaches 1 000 r_g 5 to 11
  degrees from the axis. Seen from the side the jets are two beams some 10 degrees wide each side of the
  axis, bright and white near the hole and redder farther out, and the gas the wall lets go, bound or
  falling in, flies on at the speed it had in four sprays about 50 degrees from the axis. Of 120 000
  particles at MAD 0.94, thickness 1, `blackHoleSize` 0.5 and `jetLength` 600 the field holds 46 000 to
  84 000 at a time, nearly all out in the jets beyond 100 r_s, and 8 000 to 24 000 fly loose between 100
  and 3 000 r_s, where σ alone held under 1 100 and flung 52 000 to 63 000 there.
- MAD, a magnetically arrested disc, throws wide, strong jets: at spin 0.94 the funnel's edge (σ = 1)
  stands 57 degrees from the axis 10 r_g out, 34 at 30, 21 at 100, 10 at 300 and 7 at 900 (a hole radius
  is 5.2 r_g), and the gas there leaves at 0.38 c at 30 r_g, 0.64 c at 100, 0.81 c at 300 and 0.90 c at
  900; the unbound sheath round it stands some 45 degrees from the axis at 20 r_g, 35 at 30 to 50 and 15
  to 25 at 200 to 300. At spin 0.5 the funnel is as wide and the gas slower, 0.48 c at 100 r_g. Round a
  disc that turns against the spin (-0.5) the funnel is as wide too (53 degrees at 10 r_g, 16 at 100), and
  its gas still falls in at 10 r_g and leaves at 0.16 c at 30, 0.43 c at 100 and 0.66 c at 300, as fast by
  900.
- SANE, a weak and tangled field, throws narrow jets: at spin 0.94 the funnel's edge stands 29 degrees from
  the axis 10 r_g out, 15 at 30 and 8 at 100, the gas there leaving at 0.34 c at 30 r_g and 0.54 c at 100;
  its unbound sheath stands some 20 degrees from the axis at 20 to 50 r_g, and from some 200 r_g out the
  gas on the axis is unbound, so the field carries the jet on where σ falls below 1. At spin 0.5 the
  funnel's gas falls in within some 30 r_g, and the gas on the axis leaves for good only from some 80 r_g
  out, which the disc's gas reaches only by flying there: no jet leaves the hole.
- `blackHoleSpin` picks the tables, the library's 0, ±0.5 and ±0.94, mixed between and carried on from
  0.94 to 0.998; a disc that turns against the spin (`orbitalStrength` below 0) reads the negative ones. At
  spin 0 no jet leaves: the funnel's gas falls into the hole. A spin whose table, or its neighbour's, is not
  in `public/jets` holds nothing, and no other table stands in: SANE's tables at 0, -0.5 and -0.94 are not
  there yet, so SANE holds matter only from spin 0.5 up, the disc turning with the hole.
- `jetLoading` is the matter on the field over its energy at the jet's base: no jet's Lorentz factor passes
  1 + 1 / `jetLoading` (11 at `jetLoading` 0.1, the default, 2 at 1). Inside the table's reach the speed is the
  simulation's, which stays under that at the default.
- Past the table's reach, 1 000 r_g (193 hole radii), what the field held goes on along a line of the jet's
  shape at the speed it had there: `jetShape` 1.7 is the shape M87's jet keeps far out (its length as its
  width to the power 1.7), 1 a cone, 2 a paraboloid.
- `jetLength` (hole radii, 2 to 60 000) is where every kind of matter in orbit is made anew, the disc's and
  the jets'. A long jet narrows as its shape gives: MAD's at 600 radii is some 4 degrees wide each side of
  its axis, where at 190 it is 7.
- Their light is their own speed, beamed by `particleDoppler`: seen from the side both jets are dimmed and
  reddened by the transverse shift, and one that points within some tens of degrees of the camera
  outshines its twin, which goes dark. For a side view that shows both, lower `particleBeam` or
  `particleDoppler`. `fieldOrbitHeat` lights only what its hole holds: the jets, and what they let go,
  shine by their own motion.
- `fieldLines` draws the field itself, from the same table (sheet-marks.md).
- Trap: a thin disc, `fieldOrbitThick` well under 1, lies where the gas outweighs the field and is bound
  or falls in, and feeds the jets little: the scene's disc lifts no gas into its own wind, so matter
  reaches the field only where its orbit takes it, inside some 15 r_g.
- Trap: what the jets throw flies on to `jetLength`, and past the camera if that is farther: the camera
  stands some 89 / `blackHoleSize` hole radii from the hole (11 at the default size, 178 at 0.5), less
  `cameraMoveIn`, and matter that passes it draws long streaks across the frame and chevrons at its edges.
  Keep `jetLength` under that distance.
- Trap: round a small hole (`blackHoleSize` 0.5) the innermost orbits outrun the step's eight pieces a
  frame: the scene's measure read 5 to 19% of matter in orbit as rushed there.
- With 3D off the camera at rest looks down the axis of a disc round the flight, so its jets come at it
  head on: turn the camera (`threeD`, `cameraPitch`) to see them rise. A second hole has no field.
