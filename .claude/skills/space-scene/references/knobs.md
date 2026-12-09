# Every knob, by the law it belongs to

A map of the laws. Each section is one law and is built the same way:

- **Gate** first: the knobs without which the law's effect does not show. A tracer that shows nothing
  means a shut gate; open it before tuning anything else.
- A table of the law's keys.
- What goes with what: how the keys act on each other and on other laws, and the traps, each told as
  cause -> what the frame shows.

A key's range, step and default are fields of describe, and so are its unit, nature's value where a law
gives one ("real"; "none" marks a stand-in that has none), the settings that must be on for it to act
("gate") and the one mode it acts in ("mode"); its meaning at length is its description. Read them with
describe and a filter word, or a category of the panel, when you set the key. Section 1 tells how the
units and nature's values go together ("The unit everything is measured in", "Nature and its
stand-ins").

A name in backticks in this file is always a key, an option of a choice, a word of a film's script, a preset,
a font, a film size, a caption place or a file. The audit script reads the file by that rule and fails when a name is missing or no longer
exists. A number this file gives a key stands right after the key, and the audit holds it to the slider: on
its range, and its default, nature's value or its end where the words call it that (`trailIntensity` 0.15,
the default); a default told with no key beside it fails, so write the key or leave the number to describe.

## Contents

1. The unit everything is measured in
2. The flight: the particle field (and the flows, and a shape it gathers into)
3. Gravity on the particles
4. Capture: the event horizon (and spin, a neutron star and a planet in the hole's stead)
5. The lens: how light bends
6. The photon ring
7. Orbiting stars
8. A second black hole and its waves
9. Curved space made visible: the grids and the lattice
10. Background stars and the sky
11. Where the black hole is, and the camera (its bloom, and the grade of the whole frame)
12. The page only
13. A supernova at the hole: the blast on its clock
14. The ringdown: a struck horizon on its clock
15. The title
16. The film look
17. Presets, fonts, sizes, caption places

## 1. The unit everything is measured in

Gate: `blackHoleSize` above 0. At 0 there is no black hole: no shadow, lens, ring, capture or pull, and
the lattice and the flows measure their cells and radii in `gridLatticeUnit` instead.

`blackHoleSize` is the radius of the shadow, as a percent of the frame's short side. Every other length
around the hole is in **radii**, black hole radii: `gravityReach`, the Einstein ring (`einsteinRadius`),
`orbitSize`, `companionSize`, `companionDistance`, `ringWidth`, a flow's radii, the
lattice's cell, the 3D camera's moves (`horizonScale` too, but for the field in 3D and the orbiting
stars, section 4). So one key scales the whole black hole and nothing has to be kept in step. The size is
the hole's mass as well: at a fixed place on the screen the pull grows with the size, at the shadow's
edge it falls with it, and matter a given number of radii out turns as many times slower (section 3).

A real shadow is 2.6 Schwarzschild radii, so n radii are 2.6 n Schwarzschild radii: that is the one
conversion a caption or a description needs. The orbiting stars' own distances (`orbitClosest`,
`orbitEscape`) are counted in Schwarzschild radii, the unit of their physics, and still follow the size.

A length in metres is the other unit, for a film that crosses the powers of ten. `frameMetres` is the
frame's short side in metres, as a power of ten (0 a metre, 7 the Earth, 21 the Milky Way, 27 the observable
universe, -10 an atom); a flow whose `flowAMetres` is above its lowest (-36) has its radii in 10^that metres,
drawn at the size `frameMetres` says, so it keeps its true size with or without a hole, where a flow in radii
jumps when the hole comes or goes (it takes `gridLatticeUnit` then). A film's "powers" moves `frameMetres`
and draws the things of the world at their true sizes along it; places in metres ({ metres: [dx, dy] })
put words and shapes on them (films.md, "A pull back over orders of magnitude").

### Nature and its stand-ins

Most laws have a value nature gives, which describe holds for each knob as "real" (and its hint says where
it has the room: "1 = real", "2 = Newton") and the table below lists whole, and the `Nature` preset puts
every one of them there; a few laws the scene does not simulate are drawn by a stand-in, whose real value
describe gives as "none". A caption may claim what a knob at nature's value shows; what a
stand-in shows is a picture of the idea. Know which of the two a shot is made of.

| Law | Nature's value | Stand-in, and what it replaces |
|---|---|---|
| The pull | `gravityStrength` 1 (the gravity the orbiting stars move by, GM = c^2 r_s / 2), `gravityFalloff` 2 (Newton), `gravityRelativity` 1 (the Schwarzschild geodesic's term), the true distance, with 3D on or off | `gravityReach` ends gravity, which has no edge (its most, which is its real value and its default, holds the field's far end round the smallest hole; round the default hole the wake behind it stops changing from about 200) |
| Keeping speed | `gravityInertia` 1 (Newton's first law) | below 1 a share of the speed is lost every 60th of a second; 0 moves a particle only while it is pushed |
| The swirl | none: `orbitalStrength` 0 | Orbital Force, for the angular momentum infalling gas brings with it |
| The clock near a hole | `gravityFarClock` 1, a far camera's: matter slows toward the horizon and never crosses it | 0, the falling matter's own clock: it crosses the horizon in its own short time, which no far camera sees |
| Frame dragging | `frameDrag` 1, `frameDragFalloff` 0 (the turn of space as 1 / r^3); orbits' planes `orbitDrag` 1 | `frameDragFalloff` above 0, a vortex held near the shadow |
| Capture | `horizonScale` 1: the horizon's own sphere (held at 1.05 Schwarzschild radii, where matter has faded from sight) | |
| The lens | every pixel's ray followed round the hole, `lensingAbsorption` 0; matter near a hole at its primary image (`threeDImage` 1) | |
| The photon ring | its outline, and its bright side from the spin (`ringSpinFollow` 1) | its light from infall (`ringFeed`): a real ring is hot matter's light squeezed by the lens |
| A pair | `companionInspiral` 1 (the gap closed by the pair's own waves), `companionWaves` 1 (the quadrupole formula's strain), `companionSpin` 1, `companionPrecession` 1, `companionLensDepth` 1 | a gap moved by a track (`companionDistance`); waves made to be seen (`companionWaves` above 1, as Default has it); an inspiral sped up to a film's seconds (`companionInspiral` above 1) |
| Curved space | the sheet's well as the curving of space itself, Flamm's paraboloid: `gridWellShape` 1, `gridDepth` 1, `gridWellWidth` 1, its height at the sheet's edge taken off; the shape of the grid's pull | the well as the slowing of time (`gridWellShape` 0), which nature gives no depth: 2.5 radii at the shadow's edge for each `gridDepth`, the scene's unit; the grid's pull's size (`gridSkyPull`), a diagram's |
| The path of light on the sheet | `lightPath`'s ray at `lightPathStrength` 1, its delay against `lightPathStraight` | the scale it bends in (`gridWellWidth` widens the well and its field with it), a stronger field (`lightPathStrength` above 1) |
| The drag's rings | their sense, and their ratios as the field's own law of the drag gives them (`dragRings`) | their pace (`dragRingPace`) |
| A particle's light | | its speed on the screen: a drawing rule, so the eye reads motion |
| A planet's mass | `planetMass` 0: beside a hole its own size a planet weighs nothing (the Earth a billionth), so it bends no light, pulls nothing and dents no sheet | `planetMass` above 0, as Default has it: the hole's own mass under the map, a body as compact as a neutron star, for a lens, a pull or a well that shows; `gridDepth` for a dish under a light planet |
| A neutron star's face | a black body at the heat its crust has under its field (`neutronHeat`, `neutronCaps`, `neutronTilt`; a twist's, `neutronTwist`, too); `neutronBend` 1: its own gravity bends and reddens the light of its face, and more than half of it is seen; `neutronShade` 0.6, an atmosphere's limb; `neutronDoppler` 1 | `neutronBend` 0, a flat ball |

The default field stands on nature's values (as in the `Nature` preset): `threeD`, `gravityInertia`,
`gravityFalloff`, `orbitalStrength` and `gravityReach` at their real values, and a flight. It shows what gravity does to a stream of matter flying past a hole: the
streams bend toward it, the near ones swing round it, and behind it they cross into a narrow wake,
gravitational focusing (seen in a tracer at `gravityStrength` 5, 8 s of warm-up). No disc forms, as none
would in nature: a disc needs angular momentum, and a straight flight brings none. A disc in this scene is
Orbital Force (the stand-in), a flow (matter told where to go) or the orbiting stars, which keep their own
speed and angular momentum as bodies do.

## 2. The flight: the particle field

Gate: `fieldEnabled` on and `lightEnergy` above 0. A particle gives off its light whether it moves or not:
one that stands still lays it on its disc. The field is a grown look: its trails show after about a second
of warm-up, its falls, rings and long exposures after several (section 3 says which).

What a particle does: it is born at the far end of the field, `farZ` deep, in a disc of `spawnRadius`
round the point `fieldAtHole` sets, and flies straight toward the camera at `baseSpeed`, in c, each at its
own share of it (`speedVariance`; high values add a few very fast streaks). It is reborn at the far end when it
passes the camera or crosses a horizon (section 4). `flightDirection` -1 flies it away instead, born just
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
Only the holes bend its path (sections 3 and 4). The flight is the particle's own speed, which its clock
and its Doppler shift read: `baseSpeed` is in c, u by its own clock, the same flight in a frame of any
shape; past light's speed (1) it only nears light's pace, and at 3 the frame is a bright blue cone ahead in a
dark red field, the hole seen through it. Each
frame it draws a stroke, its disc swept from where it was seen last frame to where it is seen now, and lays
on it the light it gave off over the frame. Seen straight on, the flight streams outward from the point the
field flies out of, fastest near the camera and toward the frame's edges.

**A particle's light adds, whatever its speed.** Over each 60 Hz frame a particle gives off `lightEnergy`
times its own light (its colour, `baseBrightness`, the opacity its depth gives it, its share of
`particleLightSpread`, the shifts of the well and of its motion) on every pixel of its disc, and the
strokes add it in linear light: 1 lays white over a still disc in one frame. This is the gate most often
missed:

- A particle that moves spreads the same light along its stroke, so a fast streak is faint and a slow one
  bright: one that crosses its own width ten times in a frame lays about a tenth of its light on each pixel
  of its path. One that stands still lays it on its disc frame after frame, and the trails hold
  1 / -ln(1 - `trailIntensity`) frames of it, 6 at `trailIntensity` 0.15, the default: a still disc at full opacity is white
  from `lightEnergy` 0.17, so a field slowed or stopped stands in bright dots.
- Light adds: n particles in one place are n times as bright, so a crowd, the knot of a stream, the far
  field gathered toward the point ahead or a disc's dense inner edge shows how much matter it holds, and
  `filmKnee` rolls the top off toward white. `numParticles` is how much light the field gives off: twice the
  particles, twice the light, which `lightEnergy` or `baseBrightness` takes back.
- A particle's light is its disc's: a thin far one gives off less than a wide near one, as its width
  squared, down to `particleSizeMin`.
- A 3D camera that turns or moves streaks every stroke (each starts where the particle was seen last
  frame), spreading its light along the streak.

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
| What a particle looks like | `particleSize`, `particleSizeMin`, `trailIntensity`, `lightEnergy`, `baseBrightness` |
| How much the particles differ from each other: in width, in their own light | `particleSizeSpread`, `particleLightSpread` |
| The light lost climbing out of a hole's well (1 = nature) | `gravityRedshift` |
| The light shifted by the particle's own motion (1 = nature), the power of the shift its brightness goes as, how far its colour turns per doubling | `particleDoppler`, `particleBeam`, `particleDopplerTint` |
| How depth changes it | `depthFade`, `minOpacity`, `maxOpacity` |
| Twinkle | `pulseIntensity`, `pulseSpeedMultiplier` |
| Colours | `colorPalette`, `backgroundR`, `backgroundG`, `backgroundB` |
| The tint of a fast flight: its colours ahead, at the edges and behind, where one gives way to the other, how much, from what speed | `flightTintAhead`, `flightTintEdge`, `flightTintBehind`, `flightTintGradient`, `flightTintLimit`, `flightTintFrom`, `flightTintFull` |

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
- `gravityRedshift` 1 dims matter by (1 - r_s / r)^2 as it nears a hole, as redshift and time dilation do:
  infall fades toward the shadow instead of heaping into a white band at its edge. 0 lights every distance
  alike.
- `particleDoppler` 1 shifts a particle's light by nature's Doppler factor g = sqrt(1 - v^2/c^2) /
  (1 - v . n / c) for its own motion as the camera sees it: brightness times g^`particleBeam` (3, a blob
  of matter), colour turned toward the photon ring's `ringColorApproaching` above g = 1 and
  `ringColorReceding` below, wholly at `particleDopplerTint` doublings. The speed of light is the field's
  own, sqrt(`gravityStrength`) × 1.2 short sides of the frame a second (c^2 = 2 GM / r_s, the shadow 2.6
  Schwarzschild radii), and a kept speed is counted by the particle's own clock, u, seen as
  u / sqrt(1 + u^2 / c^2): on the last stable orbit 0.58 c by its own clock, 0.5 c as seen. It shows on
  speed gravity gave and the particle kept, matter in orbit (section 3), a torn star (section 7), a field
  under `gravityInertia`, on what a spinning hole's turning space carries, and on the flight, which is a
  speed of each particle's own: straight ahead it comes in bluer and brighter, and past half light's speed
  the sides go red and dark (`flightTintAhead`, a look of its own, tints a fast flight besides). Gate: a
  hole and `gravityStrength` above 0. An orbit
  seen face on crosses the sight and is only dimmed; seen from its rim (3D, `cameraPitch` near ±80), the
  approaching side is blue-white and bright, the receding side red and dim, the asymmetry of M87*.
  Strokes stop at full, so beaming mostly darkens the receding side.
- The trail is the fade of the picture, not part of the particle. `trailIntensity` 0 never fades: a long
  exposure, every stroke a particle has drawn kept. With `baseSpeed` 0 beside it the frame is the map of
  the hole's pull, drawn over seconds.
- The field is born round the centre of the frame and flies out of it. A hole placed off the centre is
  then fed from the side with more frame: what falls in gathers on one side, and a swirl winds that side
  round. `fieldAtHole` 1 centres the field on the hole: matter comes in from every side alike, and a hole
  moved along a track carries its field with it.
- `colorPalette` is an array of colours with shares; a particle takes its colour at birth, so a new palette
  arrives as particles are recycled. Set it at the start; the background channels move along tracks.
- The tint of a fast flight is the Doppler shift of light met head-on and from the
  side: `flightTintAhead` round the point the field flies out of, `flightTintEdge` toward the edges. Its
  gate is the flight speed: it begins at `flightTintFrom`, which at the defaults lies above `baseSpeed`,
  so lower `flightTintFrom` to tint a slow flight; it is whole at `flightTintFull`. `flightTintGradient`
  places the turn between the two colours (at 1 and below the whole frame is the colour ahead) and
  `flightTintLimit` how much of a particle's own colour the tint replaces (at 1 a fast flight is two flat
  colours). In 3D the point ahead is where the line of flight is seen: it leaves the frame as the camera
  turns, a column seen from the side takes the edge colour, and past a quarter turn off the flight the
  edge colour turns toward `flightTintBehind`, whole straight behind. Its default is a copy of
  `flightTintEdge`'s, so setting one means setting both: set it apart to mark what the flight leaves
  behind, or set it to the new edge colour to keep the two alike. With 3D off the camera looks ahead. The
  tint colours move along tracks.
- `numParticles` is exact on the page and in a film: the graphics card steps and draws them all.
- `fieldEnabled` false takes the field away, and the flows, the grids, the stars and the lens are the
  whole scene. Turned on again, the field is made anew at every depth.

### Flows: matter told where to go

Gate: `flowA` above 0 with `flowACount` above 0 (and the same for B and C). A flow is a said look: whole in
the first frame it is asked for, so a flow that comes in mid-film is its brightness on a track.

The field is left to its laws and its look grows; a flow is told where to go: a band of particles round
the hole that appear at one radius, leave at another and turn as they go. Three stand in a scene at once,
A, B and C, beside the field or without it.

What a flow's particle does: it appears at a radius in the band round `flowAFrom`, travels to `flowATo` in
`flowALife` seconds along the path `flowAFall` gives, turning at `flowASwirl` as `flowAFalloff` thins it
outward, then appears again elsewhere in the band. Its place is worked out from its clock, so gravity,
inertia, the spin's drag, the horizon and the second hole leave it on its path; only the lens and
`gridRide` act on it (below). Its stroke is the stretch of that
same path behind it (`flowATrail`), lit by the flow's brightness rather than by its speed.

| What | Keys |
|---|---|
| A flow's brightness (0 is off) and how many particles it holds | `flowA`, `flowACount` |
| Where its matter appears, where it leaves, how wide the band is, in radii | `flowAFrom`, `flowATo`, `flowASpread` |
| How fast it turns (the sign is the direction), and the seconds a particle takes | `flowASwirl`, `flowALife` |
| Its look: seconds of trail, stroke width, colour | `flowATrail`, `flowASize`, `flowAColor` |
| Which hole of a pair it turns round | `flowAPair` |
| How far it tips out of the hole's equator, and which side comes up | `flowATilt`, `flowANode` |
| How thick the disc is: half its height as a share of the radius | `flowAThick` |
| The path's law: the power of the radius that runs evenly, the power the turn falls with | `flowAFall`, `flowAFalloff` |
| How far its plane turns from the equator to face the camera | `flowAFace` |
| The disc's shape: how its height grows with the radius, how far its heights are a bell | `flowAFlare`, `flowABell` |
| Spiral arms its matter is born on, each arm's share of the gap to the next, and their pitch | `flowAArms`, `flowAArmWidth`, `flowAArmPitch` |
| Its radii in metres: one radius is 10^this metres at the frame's size (`frameMetres`); the lowest is the hole's radii | `flowAMetres` |
| The second flow, the same | `flowB`, `flowBCount`, `flowBFrom`, `flowBTo`, `flowBSpread`, `flowBSwirl`, `flowBLife`, `flowBTrail`, `flowBSize`, `flowBPair`, `flowBTilt`, `flowBNode`, `flowBThick`, `flowBFall`, `flowBFalloff`, `flowBFace`, `flowBFlare`, `flowBBell`, `flowBArms`, `flowBArmWidth`, `flowBArmPitch`, `flowBMetres`, `flowBColor` |
| The third | `flowC`, `flowCCount`, `flowCFrom`, `flowCTo`, `flowCSpread`, `flowCSwirl`, `flowCLife`, `flowCTrail`, `flowCSize`, `flowCPair`, `flowCTilt`, `flowCNode`, `flowCThick`, `flowCFall`, `flowCFalloff`, `flowCFace`, `flowCFlare`, `flowCBell`, `flowCArms`, `flowCArmWidth`, `flowCArmPitch`, `flowCMetres`, `flowCColor` |
| Shared by all three: round a pair, how far a flow lies in the pair's orbit | `flowPairPlane` |
| Shared: how a particle draws its share of the height and its orbit's phase, and whether anew each life | `flowLiftPower`, `flowPhaseSpread`, `flowLiftRenew` |
| Shared: the shares of a life to appear and to leave, the dimmest particle, the trail's dimming | `flowFadeIn`, `flowFadeOut`, `flowDimmest`, `flowTrailFade` |
| Shared: in 3D, the shares of the hole's distance a stroke fades from and is gone at | `flowNearFade`, `flowNearGone` |
| Shared: which set of numbers the particles start from | `flowSeed` |
| Shared: the light a flow falling in leaves in the ring, and how unevenly round | `flowRingFeed`, `flowRingFlicker` |
| Shared: how far each flow's pace is the pull of its hole instead of its own Swirl and Life | `flowGravity` |
| Shared: where every flow's first spiral arm starts | `flowArmTurn` |
| The flows in the equator as an accretion disc seen along the paths of light: how much of them, how much it hides, its Doppler shift as a multiple of nature's, the power of the shift its brightness goes as, how far a doubling of the shift turns its colour | `flowTrace`, `flowTraceHide`, `flowTraceDoppler`, `flowTraceBeam`, `flowTraceTint` |

- The two radii are the shape: `flowATo` equal to `flowAFrom` is a ring (a disc with a wide
  `flowASpread`), below it a fall, below 1 a fall into the shadow, above it an outflow. `flowASwirl` with
  a fall winds the matter into a spiral that tightens toward the hole; 0 is a straight fall.
- A flow is told where to go, so gravity does not move it. `flowGravity` 1 ties its pace to the pull the
  field feels: it turns at Kepler's rate for its hole (GM = `gravityStrength` × c^2 r_s / 2, a hole's
  mass its size, inverse square), as fast as the field's matter in orbit at that radius and, at
  `gravityStrength` 1, as the orbiting stars at `orbitSpeed` 1, at any frame size; it falls off as
  r^-1.5, and a fall or an outflow takes the free-fall time between its two
  radii; `flowASwirl` keeps only its sign (0 a straight fall), a ring keeps `flowALife`. A stronger pull then
  turns every flow faster, a larger hole one at the same radii slower, and inner flows overtake outer ones. It is Newton's pace: the
  precession, the plunge and matter torn between two holes are the field's (section 3, "Matter in orbit").
- The radii and the band reach 200: at the default `blackHoleSize` 8 the frame's sides are about 11 radii
  out, and round the smallest hole (0.5) its corners about 200, so a disc much wider than the hole is a
  small hole with a large `flowAFrom` and `flowASpread`.
- `flowASwirl` is the turn rate at one radius whatever `flowAFalloff` says, so a falloff below Kepler's
  speeds up a flow that lies far out: lower `flowASwirl` with it. A falloff of 0 turns the flow as a
  wheel, and a spiral's arms stop winding up. A ring has no fall, so `flowAFall` leaves it alone.
- `flowAArms` above 0 bears the matter on that many arms, each `flowAArmWidth` of the gap to the next, each
  a logarithmic spiral of `flowAArmPitch` that trails the turn (90 a straight spoke). With a fall the fall
  and the turn carry every particle born on an arm along one streamline, so the arm winds as far as a
  particle turns in its life: matter spiralling in. A galaxy's stars do not fall in: they keep circular
  orbits (From equal to To, Spread the disc's width) at a flat rotation curve, the same speed at every
  radius (Falloff 1), and its arms are density waves they run through. A spiral galaxy is three flows: an
  old disc without arms and a long Life; young stars born on 2 arms of pitch about 13, width 0.15, with a
  Life a small share of an orbit, so they light the arms and drift off them ahead inside, behind outside;
  and a bulge turning as a wheel (Falloff 0), as a galaxy's inner kiloparsec does (the Milky Way a film's
  powers draws).
- A flow that stands for a thing of the world (an atom's cloud, a galaxy, a cluster's infall) is measured
  in metres: `flowAMetres` the log of its own length (a galaxy's disc 20.7, the Bohr radius -10.3) and its
  radii multiples of that, so `frameMetres` alone zooms it, hole or none, and Swirl, the pace at a radius
  of 1, stays the pace: nothing of the flow goes on a track. `flowGravity` leaves such a flow its own Swirl
  and Life.
- `flowAFrom`, `flowATo` and `flowASpread` on a track scale the flow about its hole, a zoom of it, only at
  `flowAFalloff` 0: above it the turn a particle has made is worked out from the first radius, so a radius
  that changes turns every particle round at once. A flow in metres zooms with `frameMetres` instead and
  keeps every particle where it is.
- An outflow with `flowAFall` below 1 races through its outer part, its pace growing with distance as
  Hubble's law has it: receding galaxies. The field's flight streaks toward the camera instead and reads
  as a ship at warp speed, not as space growing.
- `flowALife` changes how fast the particles go and never where they are; a long life on a ring is a
  steady ring, a short one twinkles. `flowACount` adds and takes particles at once, wherever they are in
  their lives. Every number of a flow moves along a track.
- The flows lie in the main hole's equator, the plane a real disc settles into, facing the spin's axis as
  far as `orbitalSpinFollow` turns the swirl there (across the flight while the hole does not spin, which
  3D off sees face on), turned by the camera (`threeD` with `cameraPitch` 60 is a disc seen from above its
  rim). The camera stands at the distance
  section 11 gives, so a flow wider than that passes it: strokes nearer than `flowNearFade` of the hole's
  distance fade and are gone at `flowNearGone`. Lower both to let a flow sweep past the camera in long
  strokes; a near gone far below 0.1 lets one stroke cross the whole frame.
- `flowATilt` tips a flow about a line through the hole, keeping its radii, and `flowANode` picks the
  side that comes up: 90 is a stream over the poles, and two flows at different tilts are two discs
  crossing at the hole. `flowAFace` turns the plane to face the camera before the tilt, so at 1 a ring
  stays a circle on the screen whatever the 3D camera does; with 3D off it does nothing to a flow whose
  equator faces the flight.
- `flowAThick` makes a disc of orbits each tipped a little, so a thick disc seen edge-on is a band and
  face on looks the same as a thin one. `flowAFlare` grows the height outward: far from 1 on a wide band
  the far edge grows tall fast, so lower `flowAThick` with it. `flowABell` softens the faces into a
  Gaussian; `flowLiftPower`, `flowPhaseSpread` (0: a fan of planes, thin along one line) and
  `flowLiftRenew` (0: each particle keeps its height through its lives) shape the same draw for all three.
- The lens bends a flow as it bends everything behind the hole: a ring shows farther out than its radius
  says and again, mirrored, inside the Einstein ring. `lensingEnabled` false draws it where it was set.
- A flow's light is its brightness alone; `lightEnergy`, `baseBrightness` and `trailIntensity` belong to
  the field. A flow is drawn in lines, which keep the brighter of two, so many particles in a narrow band
  merge into one flat band: for streaks, fewer and thinner. `flowDimmest` low gives a grain of bright and faint.
- A long `flowFadeOut` lets a fall dim before the hole; 0 cuts it off sharp at `flowATo`. `flowFadeIn` is
  the same at the start.
- A flow's trail is a line in the scene, so a moving camera leaves it sharp. `flowTrailFade` 0 keeps it as
  bright as its head; higher leaves a short bright head.
- `flowSeed` above 0 picks another set of starting places, the same each time it is named, whatever the
  film's seed; no flow's shape changes.
- `gridRide` lays the flows on the sheet from their places in the scene: a flow in the equator lies on it
  whole, a ring round the mouth of the well and a fall down its wall, from the first frame (films.md, "On
  the sheet").
- A flow round the main hole (`flowAPair` -1) whose `flowATo` lies inside `horizonScale` lights the photon
  ring while `ringFeedEnabled` is on: each particle leaves what a captured particle of the field does
  (`ringFeedCapture`), times `flowRingFeed`, shared round unevenly by `flowRingFlicker`. A dense, fast
  flow fills the ring; `flowRingFeed` 0 lets the flows fall in dark while the field still lights it.
- With a second black hole `flowAPair` says what the flow turns round: the main hole, the pair's centre (a
  ring wider than `companionDistance` there is a disc round both) or the second hole, in whose radii it is
  then measured. `flowPairPlane` leans such a flow into the pair's orbit, where a disc round both settles.
  A flow follows its own path past the second hole: matter torn from one hole to the other is two flows,
  or the field.
- Without a black hole a flow takes `gridLatticeUnit` for its radius, and with one the hole's: the radius
  jumps as the hole comes or goes, unless the flow is in metres (`flowAMetres`), which it then ends inside
  the horizon by too.
- `flowTrace` turns the flows of the equator into a traced disc: each flow round the main hole with Tilt 0
  and not on the sheet (`gridRide` 0) is drawn into a map of the equator instead of onto the screen, and
  the lens reads it where each pixel's ray crosses the equator, up to three times, nearest
  first. So the disc behind the hole is lifted into an arch over the shadow, the near side crosses in
  front of the shadow (a ray that falls in still meets it on its way), the underside shows as a smaller
  arc under the shadow, and the next picture hugs the shadow as a thin ring. Every flow key keeps its
  meaning; between 0 and 1 the strokes fade as the traced disc comes in. `flowTraceHide` is how much of
  what lies behind a stroke the disc hides, times the stroke's own coverage: 1 an opaque disc, 0 light
  added, as strokes do. `flowTraceDoppler` raises the shift g of a circular orbit at nature's speed (and
  the climb out of the well) to its power, and the side turning toward the camera is the bright one.
  `flowTraceBeam` is the power of g the brightness goes as: 4 is nature's for the whole light of a
  surface, 0 leaves both sides equally bright. `flowTraceTint` is how far each doubling of g turns the
  colour toward `ringColorApproaching` and `ringColorReceding`: 1 turns it wholly at twice or half, 0
  keeps a flow its own colour. `flowTraceHeat` is the power of a thin disc's heat at each radius the light
  takes (its fourth power in brightness, itself in the colour's frequency): 1 is the real disc, a bright
  inner ring about 4 Schwarzschild radii out with a faint red skirt, 0.25 keeps a wide disc in view, 0 is
  off. The disc turns the way its brightest flow does, and flows that turn the
  other way are shifted as if they turned with it. It needs the lens on; without
  it, and for a flow it does not take (`flowATilt` or `flowAFace` above 0, `flowAPair` above -1 with a
  second hole, on the sheet), the flows are drawn as strokes. The
  disc lies over everything the lens shows, the photon ring's line too; the 3D layer in front of the
  holes is laid over it. A second hole's lens does not bend it. A spinning hole's disc is traced as if the hole did not
  spin (its shadow's outline does not match it exactly), and with spin and `orbitalSpinFollow` the
  equator itself turns to face the spin's axis. Flat, the equator faces the camera and the disc is a
  face-on ring with the lens's mirrored copy. `flowAThick` does not reach the map: a traced disc is flat.
  Its framing, NASA's picture: films.md, "Flows: a look that is said".

### A shape: the field gathered into words, a path or a picture

Gate: `shape` above 0 with `shapeShare` above 0, a shape written in `shapeA` (or in `shapeB` with
`shapeMorph` toward 1), and the field on (`fieldEnabled`). Settled, a shape is lit by its particles' own
circling, `shapeStir` times `shapeStirRate`: at either 0 it stands dark. Where it stands is said; its
gathering takes `shapeGather` seconds.

What a particle does: the shape takes the matter the viewer sees near it, as a hole would. Its reach is
reckoned where a particle is seen on the shape's plane, so a particle at any depth seen by the shape is near
it: all of `shapeShare` over the shape's box, fewer the farther from the box, none at `shapeReach` (in the
shape's height). As `shape` passes a particle's own number over that reach, the shape claims it where it
stands. Its place is the one its own spot stands for along the shape, counted so the claimed particles
fill the shape evenly, so each flies a short way and no path crosses the frame. It falls in as toward a hole,
the pull fading with distance beyond `shapeCore` by `gravityFalloff`, and a damped spring settles it within
the core, worked out exactly over each frame. One the shape came to hold beyond its reach stays the field's
while the shape holds: the flight runs on through it. Held, it is matter told where to go: the flight,
gravity, the spin's drag and the horizon leave it alone. Let go, it goes back to the field's laws where it
stands, with its flight speed share and, under `gravityInertia`, the speed the spring gave it. The field it
does not hold is the field's: a hole pulls it out to `gravityReach`, the whole field at its default, so
at `baseSpeed` 0 the field round a shape stands dark only with no hole (`blackHoleSize` 0) or a reach that
ends short of the shape.

| What | Keys |
|---|---|
| The two shapes, as text: words; path: and an SVG path's data; image: and a picture's address; empty is the field | `shapeA`, `shapeB` |
| How much of its matter it holds (0 none; a track gathers and lets go particle by particle), the share of the field round it that is, and how far round its box that field reaches | `shape`, `shapeShare`, `shapeReach` |
| From A to B, how far the particles take turns at it, whether it melts or swarms | `shapeMorph`, `shapeStagger`, `shapeShuffle` |
| Where its middle stands in shares of the frame, its height as a share of the frame's, its turn, its depth | `shapeX`, `shapeY`, `shapeSize`, `shapeTurn`, `shapeDepth` |
| The seconds a particle takes to settle, how far it runs past its place, where the pull turns from a hole's into the spring | `shapeGather`, `shapeBounce`, `shapeCore` |
| Its grain: the scatter round each place, the circle each particle runs, that circle's turns a second | `shapeSpread`, `shapeStir`, `shapeStirRate` |
| How unlike one another the circles are: their sizes, their paces, which way they turn | `shapeStirSpread`, `shapeStirRateSpread`, `shapeStirClockwise` |
| In 3D, how far it turns to face the camera | `shapeFace` |

- Words are drawn as the title is (section 15), in its look: its face (`unbounded`, `orbitron` or
  `geistMono`), its capitals, `titleWeight`, `titleTracking` and `titleLineHeight`. A film's shapes take the
  film's title look; on the page they are drawn again when the title's look changes. `orbitron` has no
  Cyrillic, so Russian words in it fall to the machine's own face.
- An SVG written in a film script goes in as a data URL, 'image:data:image/svg+xml,' +
  encodeURIComponent(svg); a file of the film's folder by its path, which the film server and the film mode
  hand to the page, as they hand over a graphic's picture. The shape's drawn box is its height: `shapeSize`
  0.45 is 45% of the frame's height, and a long word is as wide as its letters make it, so give it a smaller
  size.
- Gathering: a track of `shape` from 0 to 1 takes each particle near the shape at its own moment of the
  ramp. The standing field (`baseSpeed` 0) falls into it from round it in short strokes pointing inward, the
  nearest first, and leaves the field round it dark; in a lab film a ring 40% of a 1080p frame high, at
  `shapeReach` 1 and `shapeShare` 1, gathered out of the cloud round it within 2.5 s of a 1 s ramp, and the
  word "ДЫШИ" 25% high out of a band round it. `shapeCore` 0.15 left the field barely moving after 3 s; 1.5
  brought every particle in together, as the spring alone; at 0.5 the last of a word's particles were still
  streaming in 4 s after the ramp, so the default is 1. A wide `shapeReach` (from about 1 on a hollow shape
  such as a ring) shows the curve's quadrants as a faint cross of four lobes for half a second of the gather.
- How many particles a shape gets is the field seen round it, at every depth: a shape at the middle of the
  frame, where the far field crowds toward the vanishing point, takes many; one off to the side, fewer. For a
  denser grain raise `shapeShare`, `shapeReach` or `numParticles`, whose free particles stand as dots at
  `baseSpeed` 0. A particle from far behind its place, seen on it, comes up out of the depth at the spring's
  pace, since the pull falls with the distance seen on the shape's plane.
- Settled: each particle lays its light round its circle, so the shape is as bright as `lightEnergy` makes
  its particles and a smaller `shapeStir` gathers it onto fewer pixels; `trailIntensity` leaves each circle
  a dot. The rest of
  the field flies on round it. A narrow gap in a letter (the opening of a bold С at 18% of the frame a line)
  closes up: give words room.
- Letting go: `shape` back to 0 lets each particle go at its own moment. In the flight it streams on toward
  the camera from the shape's depth, so the shape rushes at the viewer, its outline readable for a second; at
  `baseSpeed` 0 it stays dark until gravity moves it.
- A morph carries each particle from its place in A to its place in B. `shapeShuffle` 0 keeps its share of
  the way along both shapes' curves, so the shape melts, top left into top left; 1 sends it anywhere, and a
  morph is a swarm, a cloud brighter than either shape since it moves fast. `shapeStagger` 0 moves every
  particle at once; toward 1 they leave one after another. An empty slot is the field: a morph from an empty
  `shapeA` gathers out of the field, one to an empty `shapeB` lets go into it. For a third shape, write it
  into `shapeA` while `shapeMorph` stands at 1, then bring `shapeMorph` back to 0. Along a film a shape
  switches at a key's second, [[0, "ТЫ"], [6, "path:..."]]; `shapeMorph` is what moves.
- The lens: everything behind the hole is seen through its lens, a shape at the hole's depth (`shapeDepth`
  1) or beyond too, so a shape over the hole is bent round the Einstein ring and its middle hidden by the
  shadow. Stand it clear of the hole (`shapeX`, `shapeY`, or `blackHoleX`), bring it in front (`shapeDepth`
  below 1), shrink the hole (`blackHoleSize` 0 is none), or switch the lens off (`lensingEnabled` false).
- In 3D the shape stands at `shapeDepth` of the hole's depth: below 1 in front of the hole, above it behind.
  `shapeFace` 1 turns it to face the camera wherever the camera stands, and its particles are carried with
  it, so it holds still on the screen while the camera turns; 0 leaves it where the camera at rest (no turn)
  sees it, so the default 3D camera already sees it at an angle and a camera that circles sees it edge on.
  `shapeSpread` scatters in depth too: a slab that thick.

### Expansion: space that grows

Gate: `expansion` away from 0. A said law, a grown look: the streaks show at once, the field's even fill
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

## 3. Gravity on the particles

Gate: `gravityStrength` away from 0 (the swirl too: Orbital Force is a share of the pull, so at 0 nothing
swirls), and a particle within `gravityReach` radii of a hole. Speed that lasts (rings, slingshots,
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
  once (section 1), and the holes bend and swallow the flight as they do any matter. Under a steady push its speed builds to 1 / (1 - inertia) times the classic displacement: ten
  times at 0.9. So a falling particle hurries as it nears the hole, and one passing close with the swirl's
  sideways speed swings round instead of falling in: near passes close into orbits and a turning ring
  gathers round the shadow, while those that swing out leave and the field outside thins. At 1 nothing is
  lost: free fall, slingshots, straight streaks after bent paths. Raising it strengthens the hole's hold,
  so a strong pull with high inertia drains the field into the horizon. Orbital Force and the second black
  hole add to that speed too; the turning space of a spinning hole carries it round and adds nothing
  (section 4, "Spin"). The kept speed lies along all three axes.
  Orbits that last without it are matter in orbit (below) and the orbiting stars (section 7).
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
  the lens off; the default lens shows each about a radius farther out (3.1, 4.1 and 5.4). The ring widens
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
  horizon (section 4, Spin).
- `gravityFarClock` 1, the default and the real thing for a camera far from the hole, moves matter near a
  hole by that camera's clock: each particle's step is shortened by d tau / dt = (1 - r_s / r) / E, E its
  energy per mass, so matter slows as it nears the horizon, never crosses it, and fades there as
  `gravityRedshift` takes its light: the frozen fall a far observer sees. 0 moves it by its own clock, and
  it falls through the horizon in its own short time. The flight is a speed of each particle's own and is
  slowed with it; away from the holes a clock is slowed by its speed alone, sqrt(1 + u^2) times (special
  relativity), so a far camera sees nothing outrun light, and a `baseSpeed` past light's (1) only nears
  light's pace. Matter on the sheet follows it too.

### Matter in orbit: the field moved by gravity alone

Gate: `fieldOrbit` above 0, `gravityStrength` above 0 and a black hole. A said look in where it is born,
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
  (section 1): a slow one the disc rides out, a sudden one kicks it, and what the kick gives more than its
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
  each other, and a ring never spreads. Gate: matter in orbit round the main hole, enough of it to have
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
  eccentric ring where the stream was eccentric: a torn star's debris (section 7) settles into a disc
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
  toward the camera bluer and brighter (section 2). Seen face on (the camera at rest, or `cameraPitch` 0) an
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

### Magnetic field: jets out of a disc's gas

Gate: `magnet` SANE or MAD, 3D, `gravityStrength` above 0, `blackHoleSize` above 0, and matter in orbit
where the simulation's flow carries it away: a thick disc (`fieldOrbit` with `fieldOrbitThick` about 1) or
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
- `fieldLines` draws the field itself, from the same table (section 9, "Sheet Marks").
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

## 4. Capture: the event horizon

Gate: `horizonScale` above 0, and something reaching it: gravity pulling the field in, a flow whose
`flowATo` lies inside, an orbiting star diving in.

What a particle does: crossing the horizon, it is taken, its light goes to the photon ring (section 6),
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

### Spin: a hole that turns (Kerr)

Gate: `blackHoleSpin` above 0. The shadow's flattened side needs `spinTilt` well away from 0° and 180°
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
  draws it; the horizon grid (section 9) paints the horizon itself there.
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
  `spinTilt`: a tipped orbit's plane turns about that axis, on its own multiple `orbitDrag` (section 7).
- Two holes that merge leave one spinning about the axis of their orbit, which takes over as the shadows
  join, plus each hole's own spin (`blackHoleSpin`, `companionOwnSpin`) by the square of its share of
  the mass (section 8).
- The ring's bright side: `ringSpinFollow` 1 takes the side and the contrast from the spin as the camera
  sees it, so the tilt, the axis, every move of the 3D camera and a merger's spin keep the ring right with
  no track for it. At `ringSpinFollow` 0, the default, `ringSide` and `ringDoppler` are what is set, and a film drives them
  along the tilt (films.md, "Films to start from", kerr_around): the approaching side lies at 180° plus
  `spinAxis`, and the contrast a real hole shows grows as the sine of `spinTilt`. A hole without spin keeps the settings.
  Under Follow Spin the contrast is still `ringDoppler` times that sine: at `ringDoppler` 0.2, the default, the ring of a
  fast-spinning hole stays nearly even, and about 0.9 shows a bright and a dim side. Raised from the start
  of a film it lights the sides of holes that do not spin yet, so a merger raises it along a track.
- The `Kerr` preset is the `Nature` preset (section 17) spinning near its fastest, seen nearly side-on;
  Follow Spin, at nature's 1 there, puts the ring's bright side on the flat side.

### A neutron star in the hole's stead

| What you want | Knobs |
|---|---|
| A neutron star drawn where the hole stands, and the radius its surface is seen at (which the sheet's well and the capture of matter follow too) | `neutronStar`, `neutronSurface` |
| The heat of its crust under its field: its magnetic poles' heat in kelvin, how much hotter they are than its magnetic equator, the magnetic axis's angle from the spin's | `neutronHeat`, `neutronCaps`, `neutronTilt` |
| A magnetar's hot spot round its magnetic north pole: its heat in kelvin (0 none) and its size | `neutronSpot`, `neutronSpotSize` |
| How fast it turns about its spin's axis (`spinTilt`, `spinAxis`), turns a second | `neutronTurn` |
| How its light leaves it: its own gravity bending and reddening it (1 nature's), the limb's darkening (60% nature's), the turn's Doppler shift (1 nature's, its speed from `blackHoleSpin`) | `neutronBend`, `neutronShade`, `neutronDoppler` |
| Its dipole's loops (Sheet Marks' `fieldLines`, which a star draws by default): the field at its pole in powers of ten of gauss, a magnetar's twist of its field (its loops, and its caps' heat with or without them), their faint light where the field resonates with the surface's light, and that light's width | `neutronField`, `neutronTwist`, `neutronLoopLight`, `neutronLoopWidth` |

- `neutronStar` above 0 draws the star in the composite pass at the hole: a ball whose rim is seen
  `neutronSurface` shadow radii out (the shadow's own size below 1), its surface as physics gives it. It
  covers the shadow. It has the hole's mass, so the lens round it is its own: leave `lensingEnabled` on, and
  switch off the photon ring (`ringEnabled`), which a star has not. `neutronStar` is the light of the pole's
  own black body at the middle of the face, not its opacity: at 1 the pole there is the screen's white; as it
  falls the ball darkens toward black and still covers what is behind it; at 0 it is gone.
- Each place of the face is a black body at its heat (src/lib/black_body.ts, Planck's law in the screen's
  primaries). From some 100 000 K up the colour is one blue white and a hotter place is only brighter, as
  its heat: so `neutronHeat` changes the colour only below that (4000 K orange, 6500 K white, 20 000 K
  pale blue), and above it the heat's ratios across the face are what shows.
- The heat (`docs/scene.md`, "Its surface is as hot as its field lets heat out"): heat leaves the crust
  along the field, so the magnetic poles are hot caps and the magnetic equator `neutronCaps` times cooler
  (Greenstein and Hartke; `neutronCaps` 2 by default, a field of 10^12 to 10^13 gauss; a magnetar's more). Above 100 000 K
  the caps are that many times brighter: 2 is a soft cap, 4 a bright one on a dim star. The caps stand
  `neutronTilt` degrees from the spin's axis, so they sweep round it as the star turns and the star brightens
  and dims as a pulsar pulses: 0 keeps them on the axis, steady; 30 to 60 pulses; 90 lays them on the
  equator. A twist (`neutronTwist`, below) widens them, field lines drawn or not: the swollen field stands
  nearer upright at the surface.
- `neutronSpot` (kelvin, 0 none) heats a spot round the magnetic north pole, whole to half `neutronSpotSize`
  degrees, gone at it: the footprint of a magnetar's twisted currents (3 to 8 million K, a few kilometres:
  12 degrees, the default size, is some 2.5 km on a star of 12). Five times the pole's heat is a white spot
  that saturates; twice is a bright cap within the cap.
- `neutronTurn` turns the star about the spin's axis, `spinTilt` and `spinAxis` (and `blackHoleSpin`'s
  vector), the axis Sheet Marks draw: positive the spin's way. A magnetar turns once in 2 to 12 s (0.08 to
  0.5), which the frame shows as it is: `neutronTurn` 0.2, the default, is once in 5 s. A pulsar's hundreds a second
  would blur, so slow it to read it. The camera sees the turn about the axis it sees: `spinTilt` 80, the
  default, stands the axis up with the camera 10 degrees above the equator; 0 looks down the axis, where the
  caps circle the middle.
- `neutronDoppler` shifts the light by the surface's motion: the side turning toward the camera is seen
  hotter, so brighter. Its speed is the one `blackHoleSpin` gives a star that size through its moment of
  inertia (`src/lib/star_surface.ts`), not `neutronTurn`'s: at `blackHoleSpin` 0.5 and
  `neutronSurface` 1.41 the equator moves at 0.29 c, and its approaching limb is 1.35 times as hot and above
  100 000 K 1.8 times as bright as the receding one; at 0.9 it is near the star's breakup. A
  magnetar's spin is under 1e-4 and shows none: leave `blackHoleSpin` 0 for one.
- Its surface lies inside the rim seen, since light grazing it is bent: at `neutronSurface` 1.41 the surface
  is 3 Schwarzschild radii out (1.15 shadow radii), at 1 on the photon sphere (0.58), at 2 4.6 out (1.77).
  What reaches it is taken, as at a horizon: the particles and the orbiting stars at that sphere; a surface
  counts from `neutronSurface` 1, and a drawn star is as wide as the shadow at least. Matter no longer flies
  on through the star to the horizon.
- `neutronBend` 1 draws the face as the star's gravity acts on its light: a pixel shows the place whose ray
  reaches a far camera there, the law `threeDImage` draws matter near a hole by, so what lands on the star is
  drawn on its surface, and the light is seen as a black body sqrt(1 - r_s / R) as hot (1 + z = 1.22 at
  `neutronSurface` 1.41: above 100 000 K its light 0.82 as bright, 0.91 in the screen's numbers). At 1.41 the star shows 74% of its surface, 119
  degrees round from the middle of its face, its spin's poles 0.94 of the way to the rim when the camera is
  over its equator; at 2 it shows 64% (106 degrees), at 1.2 84% (134 degrees), and below 1.03 all of it. The
  rim stays where `neutronSurface` puts it. 0 draws the flat ball, half the star, unreddened. It needs no
  lens: it is the star's own, whatever `lensingEnabled` says.
- `neutronShade` darkens the face toward the rim by the angle its light leaves at: 60%, Eddington's grey
  atmosphere, leaves the rim 2/5 of the middle's light (in the screen's numbers 0.66 of it).
- The face is all of the star the scene draws, as nature does: its crust lies under an atmosphere
  centimetres deep, smooth, with no veins, no lit rim and no glow round it. For a halo, Bloom (section 11)
  is the camera's own, round anything bright.
- Its dipole (`docs/scene.md`, "Its dipole's loops"): `fieldLines` above 0 draws closed loops from cap to cap
  about the magnetic axis the caps stand on (`neutronTilt` from the spin's), turning with the star, with
  no gas and no `magnet`: `fieldKind` "by body", the default, gives a star its dipole and a hole the jets'
  field. `fieldLineFeet` shells of `fieldLineCount` loops each, the outermost crossing the magnetic equator
  `fieldLineLength` shadow radii out, the rest inside it at even steps of its logarithm. Each loop is a
  line of the flux in the star's gravity (Wasserman and Shapiro), so it stands a little nearer the star
  than flat space's r = L sin^2 theta and leaves the surface at the edge of its cap, at the angle the cap's
  heat is worked out by. For a magnetar seen whole: `blackHoleSize` 3.5, `neutronSurface` 1.6,
  `fieldLineLength` 16 (ten star radii), `fieldLineFeet` 3, `fieldLineCount` 6, `blackHoleSpin` 0,
  `neutronTurn` 0.2, `fieldEnabled` false and `ringEnabled` false (films/_lab_ is where such a scene
  stays).
- `neutronTwist` (radians, nature's 0 for a plain dipole) twists the loops as a magnetar's currents do, by
  nature's law in the star's gravity (Kojima's force-free field with Thompson, Lyutikov and Kulkarni's
  currents): the twist of the most twisted loop, foot to foot. The currents swell the loops and turn each
  by its own twist, most for loops reaching a few star radii out (at the largest twist round Star Surface
  1.6, 0.96 rad, a loop of reach 2 turns all of it, one of reach 10 0.61, one of reach 50 0.32; the swelling
  moves a loop of reach 10 to leave the star at 21 degrees from the pole instead of 16). A star holds
  no more than about a radian: 1.13 at Star Surface 6, 0.94 near 1.17, 1.06 at 1; past it the field is
  drawn at its largest (no static field holds more). For the most twisted look of a star, set
  `neutronTwist` to the slider's top. The loops wait for the table the page fetches (a frame or two), and
  the caps keep the untwisted dipole's heat till it comes. The twist moves the caps' heat too, with no
  lines drawn: the field leaves the surface nearer upright, so the caps widen (round Star Surface 1.6's
  star at its largest twist the heat is halfway, in T^4, between the pole's and the equator's 67 degrees
  from the pole instead of 62, 60 degrees out 6% hotter); the poles and the magnetic equator keep theirs.
  A still shows it only with `fieldLines` 0 and `neutronLoopLight` 0 (at a twist Loop Light's shells cross
  the face and ring its rim, so a face found by its bright pixels reads larger and darker) and the star a
  quarter of the frame or more (`blackHoleSize` 14 at `neutronSurface` 1.6): twist 0 against the top,
  compared pixel by pixel in linear light at `neutronCaps` 4, leaves 84% of the face brighter, its median
  ×1.054 and the edges of the band between the caps ×1.085.
- `neutronLoopLight` above 0, with a twist, draws each shell again wide (`neutronLoopWidth` pixels) and soft
  in the surface's own colour, as bright as the twist the field holds, where its field is the one whose
  electrons resonate with the surface's light there (resonant cyclotron scattering; the light loses
  energy as it climbs): whole there, a tenth where the field is 8.6 times off. `neutronField` sets where
  that is: at 10^14 gauss and a 3 million K pole round Star Surface 1.6's star, 9.1 star radii out on the
  magnetic equator untwisted and 10.6 at the largest twist, at 10^13 some 4.2, at 10^15 some 19.5,
  outside every loop shorter than that, so a short loop stays dark. Nature's brightness is no number the
  scene has: it is a stand-in, off.
- `neutronSurface` is the star's, not only its body's: above 0 the sheet's well (section 9) closes in a
  round bottom inside that radius, so a star on the sheet sits in a bowl instead of over a throat.
- The sheet is drawn over the finished frame, star included: set `gridClearing` to `neutronSurface` and
  `gridClearingEdge` a little above it to keep the lines off its face.
- A star the camera passes into fades its light before it fills the frame (a lit ball that grew to the
  frame's edges measured a gold flash, mean brightness 30 to 108 and back in half a second), brings
  `neutronSurface` down to 1 as it darkens so the dark disc lands on the shadow's edge, then shrinks Black
  Hole Size to 0 over a few tenths of a second, the shadow closing like an iris (clip 1 of the first cut of
  the film meditation_4d, since removed, before commit 11fdd5f: its YOU light, surface and size).

### A white hole: the shadow lit as its surface

Gate: `whiteHole` above 0 and a shadow (`blackHoleSize` above 0; a hole still forming, `blackHoleFormed` near 0, has
none yet). `horizonScale` does not matter: the surface is the shadow itself.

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
  slowing as it climbs) in place of `flowCLife`. The `White Hole` preset (section 17) sets all of it.
- A stand-in: a white hole's surface is the horizon run backward in time, and its light is drawn flat, not
  computed from its emission. A second hole's shadow stays black; its own grid (`gridHorizonCompanion`) lies on
  black.

### A planet in the hole's stead

Gate: `planet` above 0 and a hole under it (`blackHoleSize` above 0; a hole still forming, `blackHoleFormed` below 1,
grows the planet with it). A said look: no warm-up.

| What you want | Keys |
|---|---|
| The planet, its light, and its radius in shadow radii | `planet`, `planetSurface` |
| Its mass, as a share of the hole's: what its pull, its lens and its well go by | `planetMass` |
| The place of its map that faces the camera, and how its north is turned on the picture | `planetLatitude`, `planetLongitude`, `planetRoll` |
| How fast it turns about its axis | `planetSpin` |
| Where its sun stands, its night, its air | `planetSunX`, `planetSunY`, `planetNight`, `planetHaze`, `planetHazeColor` |
| How far the camera swings round it at a phone's tilt (film mode) | `planetParallax` |

- The scene draws it, not a shape over the frame: the composite pass paints the Earth's map (NASA's Blue Marble with
  its clouds) on a ball at the hole, after the lens, the shadow and the rings and before what stands in front in 3D.
  It covers all that lies behind it, the shadow and the photon ring included; below 1 `planet` dims it and never
  lets the hole through, and a film's fade fades it with the picture. Nothing is laid over the frame for it, so a
  reel's clips that set the same keys show the same Earth.
- `blackHoleSize` stays the unit under it: every place at the hole, a circle's radius in radii and every
  length of section 1 keeps its meaning with the planet there; a circle of radius `planetSurface` at the hole
  lies on its rim.
- Its mass is `planetMass` of the mass of a hole that size, and outside its surface the pull, the lens and
  the sheet's well are that mass's. At `planetMass` 1, the default, it is the hole's own: at `planetSurface` 2.5 the
  Lensed Grid bends hard round it (light grazing it turns by 15 degrees), at 40 it barely bends, and the
  field falls to it as to a hole. At 0 it is a planet, which weighs nothing beside a hole its size: the
  Lensed Grid stands straight behind it, the field flies straight past and ends only where it meets the
  surface, the orbiting stars drift off, the sheet lies flat. Between them: the Einstein ring is the one
  the rays of that mass draw (the hole's narrowed by the root of the mass from far away; 0.47 of it at a
  quarter of the mass from the default camera), the pull and the clocks' slowing go by the mass, and the
  well is the one a hole that many times smaller dents, so under a light planet a dish that reads takes
  `gridDepth` raised (a stand-in, as section 1's table says). `lensingEnabled` false is no longer the
  way to the Earth's look: `planetMass` 0 is.
- The field's light goes by it too: near a lighter planet `gravityRedshift` dims and reddens the particles
  only as much as that mass's well does (nothing at 0), and `fieldOrbitHeat` gives matter in orbit the heat
  of a disc round that mass, whose hottest ring lies at 1.36 times the mass's own last stable orbit, deep
  inside the planet: round a light planet a disc is cool and dim at its surface, and black at 0.
- Still the hole's, whatever `planetMass` says: the photon ring (under the planet; switch `ringEnabled` off),
  the spin's drag as far as `blackHoleSpin` is set, and a second hole, which keeps its own mass and lens
  (beside one, `threeDImage` moves a lighter planet's matter as a hole's would). The traced disc
  (`flowTrace`) is drawn only at `planetMass` 1; below it the flows are strokes. The light on the sheet (the
  flash, Sheet Marks) was not looked at under a lighter planet.
- What reaches its surface is taken, as at a horizon: the field's particles, the orbiting stars (`horizonScale`
  counts only above `planetSurface`). The ring they feed is hidden under it.
- The sheet (section 9) takes its surface as a star's: the main well closes in a round bottom under it, a dish with
  no throat (a hole's throat goes on down where the dish ends); the lines within its surface lie inside it and are
  not drawn, those behind it clear round its rim as `gridClearing` clears round a shadow, measured in its radius,
  and the near rim of the dish passes in front of it. The dish is shallow beside a large
  planet: at `planetSurface` 2.5 it is 0.2 of the throat's depth at the surface, so a dish that reads takes
  `gridDepth` near 4 and a tipped sheet (`gridTilt` 70 or so).
- In 3D it stands in the scene as the rest camera (`cameraYaw` 0, `cameraPitch` 0) sees it: Facing Latitude and
  Longitude, Roll and the sun are told for that camera, and the default 3D camera shows
  it from there; the camera circles it, its sun staying put, so its night side comes round. A film that wants it as
  set gives `cameraYaw` 0, `cameraPitch` 0 and `cameraFloat` 0.
- `planetSpin` positive turns it as the Earth turns, west to east, so the longitude at its middle falls: 0.5 is a
  slow turn that reads as the Earth's own (the real Earth turns 0.0042 degrees a second).
- Its face is drawn as a disc seen from afar: the lens does not bend its own picture, and a sheet laid on it
  (places on the sheet) stands where the sheet is drawn, not on the ball.
- The Earth is its one map now (`public/maps/earth.jpg`); the page reads it the first time a planet is shown and a
  film before its first frame, and until then the ball is the ocean's blue.

## 5. The lens: how light bends

Gate: `lensingEnabled` on and `blackHoleSize` above 0, with something behind the hole to bend: `gridSky`,
the stars, the nebula, the field.

The lens bends the finished picture (particles, stars, grids), not the particles' paths.

So the particles are seen as if they lay behind the hole. Matter that falls to the shadow is drawn where
the lens shows light from just behind it: pushed out to the Einstein ring and mirrored inside it, with a
dark band between the ring and the shadow where the rays come from far behind. A fall or a ring that
should reach the shadow's edge is drawn with `lensingEnabled` false (or under the 3D front layers, section
11, for what stands in front). With the lens on, the band is the lens's own picture and reads as one.

| What | Keys |
|---|---|
| On or off | `lensingEnabled` |
| Dark zone around the shadow | `lensingAbsorption` |

- The lens follows every pixel's ray round the hole (a Kerr one when it spins) from the scene's own camera:
  the Einstein ring, the mirrored image inside it and the thin photon rings come from the physics, and
  `lensingAbsorption` is its one knob.
- The physically faithful setup is the `Nature` preset, or `Schwarzschild`, the same with no spin (section
  17). `Default` traces the lens too and tunes the rest for the look.
- The ring is not set: it is where the camera stands, and the camera stands as far from the hole as the
  frame draws it. `blackHoleSize` sets it (28.9 Schwarzschild radii at `blackHoleSize` 8%, the default, on a 16:9 frame, a
  ring of 3.34 shadow radii; 7.7 r_s and 2.09 at 30%; 115 r_s and 6.19 at 2%), and in 3D `cameraMoveIn`
  brings it nearer (a smaller ring, a wider warp of the sky). `cameraZoom` is a longer lens and leaves the
  lens as it is. measure() reports the ring (lens.einstein) and the camera's distance (lens.camera), and a
  second hole's beside them (lens.secondEinstein, lens.secondCamera); a film reads the main ring as `einsteinRadius`, a circle's radius or a caption's number.
- A wide ring needs a small hole: a ring wider than the frame puts the whole frame inside it, where the sky
  is seen shrunk and mirrored. From some 3 000 Schwarzschild radii (`blackHoleSize` about 0.08%) the
  graphics card's precision breaks the sky's lines far from the hole into dots.
- The shadow is the one a camera there sees, a little inside `blackHoleSize` near the hole (1.4% at the
  default, 1.7% at 30%), and a hole off the frame's middle is drawn as an ellipse stretched away from it,
  as a perspective camera draws a sphere.
- `lensingEnabled` cuts the lens; `lensingFormed` fades it in.
- On a dark sky the lens shows little, and a sky of point stars alone reads as a swirled field round the
  hole. `gridSky` (section 9) shows exactly what the lens does; for the Einstein ring and its mirrored
  image in the sky itself, a nebula (`nebula` about 0.6) behind denser, larger stars (`starCell` about 14,
  `starsSize` about 2, `starsBrightness` about 2.5) draws its arcs.
- What lights the photon rings is whatever lies right round the hole in the picture behind it: each
  ring is the whole sky squeezed, and only a bright thing near the hole survives the squeeze. The lensed
  grid and the stars turn to an even speckle there; orbiting stars with long traces (`orbitCount` 40,
  `orbitSize` 2.5, `orbitTrail` 20) give every ring a copy of their loops, as a real hole's rings hold its
  disc. The drawn photon ring sits on top of the traced ones, so turn it off for a look at them.
- The flows of the equator can be traced too (`flowTrace`, section 2): the lens then reads them where
  each ray crosses the equator instead of as a picture behind the hole.
- `lensingAbsorption` takes light away around the shadow. When the particles next to the hole look dim,
  lower it first, before any brightness of the particles themselves.

## 6. The photon ring

Gate: `ringEnabled` on and `ringBrightness` above 0. Its light is `ringBase` plus what falls in, and the
second needs `ringFeedEnabled` and matter captured or skimming past (gravity, a falling flow, a star).

| What | Keys |
|---|---|
| On or off | `ringEnabled` |
| The line: brightness, soft light around it, added thickness | `ringBrightness`, `ringGlow`, `ringWidth` |
| The line's width at no thickness, in screen pixels, how far off the shadow's edge it stands, in its widths, and how soft it is | `ringWidthMin`, `ringOffset`, `ringSoftness` |
| The glow's shape: reach of its tight core and of its wide skirt, in radii, and the share of the glow in each | `ringGlowCore`, `ringGlowSkirt`, `ringGlowCoreShare`, `ringGlowSkirtShare` |
| The approaching side brighter and bluer, which side that is, and how much of that the spin sets as the camera sees it | `ringDoppler`, `ringSide`, `ringSpinFollow` |
| Its colour, and what the two sides turn toward | `ringColor`, `ringColorApproaching`, `ringColorReceding` |
| Light with nothing falling in | `ringBase` |
| Light from what falls in: on or off, how much, how long it lingers, how fast it travels round | `ringFeedEnabled`, `ringFeed`, `ringAfterglow`, `ringFlowSpeed` |
| What each thing that falls in leaves: a captured particle, one skimming past per frame and how near it must pass, a captured star, how far round its flare spreads and how bright its sides are | `ringFeedCapture`, `ringFeedSkim`, `ringFeedReach`, `ringStarFlare`, `ringStarSpread`, `ringStarSides` |

- The ring is fed by the simulation. A dark ring means nothing is falling in: raise `gravityStrength` for
  infall, or `ringBase` for a steady glow. 3D captures fewer particles, so its infall light is fainter.
- `ringWidthMin` is in screen pixels and `ringWidth` adds radii, so the first stays a hairline at any zoom
  and the second grows with it. `ringOffset` moves the line off the shadow's edge (at 0 the shadow hides
  its inner half), and `ringSoftness` turns a hard hairline into a soft band.
- `ringGlow` scales the whole glow; the four shape keys say where it lies. A wide `ringGlowSkirt` with a
  high `ringGlowSkirtShare` is a halo that fills the shadow and hazes the sky; both shares at 0 leave the
  bare line whatever `ringGlow` says.
- `ringFeed` scales all infall light; the ratio of `ringFeedCapture` to `ringFeedSkim` decides whether the
  ring flashes where things go in or glows where the stream runs past. Skimming counts within
  `ringFeedReach`, never beyond `gravityReach`. A
  swallowed star leaves `ringStarFlare`, spread by `ringStarSpread` with `ringStarSides` in each side:
  three points of light that the ring's flow then carries round.
- `ringDoppler` turns the bright side toward `ringColorApproaching` and the dim side toward
  `ringColorReceding` by the square of the contrast, so the tints show from about 0.5 up. The default
  approaching colour is a pale blue near white, so the bright side reads white beside the reddened dim one;
  a deeper blue shows the shift on both sides. The three colours move along tracks.
- The second hole's ring takes `ringColor`, the line and the glow, along its own outline when it spins.
  `companionRingFeed` lights it with what falls into it, as a multiple of the main ring's feed, and
  `companionRingSides` gives it the main ring's Doppler sides at that multiple (section 8).

## 7. Orbiting stars

Gate: `orbitCount` above 0. A trace needs `orbitTrail` above 0 (at 0 only the stars show); the spin's
swing needs `blackHoleSpin` and `orbitDrag` above 0.

Up to 128 stars with real velocity in space, each on a plane of its own near the hole's equator: ellipses
that precess, faster the closer they come, as around a real black hole. Their gravity is the exact one of
a hole without spin (the Schwarzschild geodesic's): the pericentre turns by 6 pi GM / (c^2 a (1 - e^2)) a
pass, no orbit holds inside 3 Schwarzschild radii and none turns back inside 2. They circle the main hole
and feel a second one's mass (section 8).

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

### Tidal disruption: a star torn into the field

Gate: `orbitTidal` above 0 and a star whose pericentre lies inside it (`orbitClosest` below it, with
`orbitEccentricity` high enough), `orbitTidalShare` above 0, and the field on with `gravityStrength`
above 0, since the debris is particles of the field.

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
- With `fieldCollisions` above 0 (section 3, matter in orbit) the debris is a gas: where its stream comes
  back round and crosses itself it stops against itself and settles into a disc. One star torn once, on an
  ellipse relativity turns 65 degrees a pass: `orbitCount` 1, `orbitSize` 5, `orbitEccentricity` 0.6, both
  spreads and `orbitInclination` 0, `orbitTidalShare` 0.5, `orbitTidalSpread` 0.03, and `orbitTidal` 60 for
  a tenth of a second, then 0, so no second star is torn. At `fieldCollisions` 0 the debris draws a rosette
  of loops that pass through each other for as long as it lasts; at 2 it is one compact eccentric disc
  round the hole within 15 s.
- A Sun-like star is torn apart about 24 Schwarzschild radii from a million-solar-mass hole (its own radius
  times the cube root of the masses' ratio, a hundred Suns across: 47 of the hole's GM / c^2) and swallowed
  whole by one of a hundred million, where `orbitTidal` lies inside `orbitClosest`.

## 8. A second black hole and its waves

Gate: `companionSize` above 0, with a main hole. Its waves need `companionWaves` above 0 and the sheet to
draw them (`gridSheet`, with `gridWaveLift` above 0): a wave moves no picture across its way, so the sky,
the stars, the nebula, `gridSky` and the particles do not show it. The plane's precession needs a spin on either hole and
`companionPrecession` above 0.

| What | Keys |
|---|---|
| The companion's radius, as a share of the main one (0 is none, above 1 the heavier of the two); its mass is its size | `companionSize` |
| Gap between the centres, in main hole radii | `companionDistance` |
| How fast the pair's own waves close that gap, × nature's rate (0: the gap is the knob's) | `companionInspiral` |
| Rate of the pair's time; the sign is the direction | `companionSpeed` |
| Strength of the spiral gravitational wave of the pair, × the quadrupole formula's | `companionWaves` |
| The plane the two circle in: its tilt from the plane across the line of flight, and the side of the screen it tips away from the camera | `companionTilt`, `companionNode` |
| Where the closing pair stops speeding up, as a share of touching | `companionClosest` |
| What a merger leaves: its spin × the real one, its oval × a ringdown's, the wobbles its ringing takes to take over the wave | `companionSpin`, `companionOval`, `companionHandover` |
| The second hole's own spin and its axis, as the main hole's | `companionOwnSpin`, `companionSpinTilt`, `companionSpinAxis` |
| How fast the spins and the orbit turn each other, × the real precession | `companionPrecession` |
| Its ring: lit by what falls in, × the main ring's feed; its Doppler sides, × the main ring's | `companionRingFeed`, `companionRingSides` |
| Its lens: the core it softens inside, in its shadow's radii | `companionLensCore` |
| Two at different depths: the farther seen through the nearer's lens, × a thin lens's share; the depth gap at which a shadow hides the other's ring, × their radii | `companionLensDepth`, `companionHideDepth` |

| The plane a hole alone rings in: its tilt, and the side it tips away | `loneTilt`, `loneNode` |

- The two turn round their common centre by Kepler's law, so closing `companionDistance` speeds them up by
  itself, and moving it from far to 0 over a film is a merger (the in ease on its last key). Inside
  `companionClosest` of touching they turn no faster: lower it and the last turns whip round. At
  `companionSpeed` 1 a turn takes many seconds, so a short film wants about 2 to show the pair circling.
- As the shadows overlap the main hole grows by the companion's mass less what the waves carry away; at 0
  they are one hole, 4.8% lighter than the two for equal holes without spin and up to 11% with fast spins
  along the orbit, which rings and sends a last wave, and flies off at the kick the waves give it: a pixel
  a second or less without spin, some 18 px/s at 1080p for a superkick (equal holes of spin 0.9 at 51
  degrees to the orbit, their spins in its plane opposed along the line they meet on).
- `companionInspiral` lets the pair merge by itself: above 0 the gap starts at `companionDistance` and
  closes by Peters' law while that knob stands still, slowly far apart and ever faster, the turns
  quickening into the merger (the chirp). The time left grows as the fourth power of the gap: at 1 two
  equal holes of the default size take 6 minutes from 8 radii, 23 s from 4 and 1.5 s from touching, so a
  film picks the gap for the turns it wants and the multiple for its seconds (30 merges equal holes from
  8 radii in 12.5 s, after 1.3 turns; from 4 radii nature's own rate takes 23 s and 6.8 turns). A track on
  `companionDistance` still moves the gap, by its change, and the law waits while it moves. The gap is
  the pair's state, not a setting: with Inspiral above 0 a shape drawn at `companionDistance` no longer
  marks the orbit, and a live film that loops finds the pair as its last round left it. Inspiral 0 for a
  frame (a key with the hold ease at the film's start) puts the gap back at Distance.
- The last turns, the merger and the ringing are one motion. The main hole is drawn out toward the
  companion as the shadows merge, and the oval keeps turning the way the pair did while it dies away. Its
  tones are the merged hole's own and run on the pair's clock, so `companionSpeed` scales them while
  `ringdownPitch` and `ringdownLength` leave them alone.
- A merged hole rings as SEOBNRv5HM has it: the oval, (2,2), and six modes beside it, (2,1), (3,3),
  (3,2), (4,4), (4,3) and (5,5), each fading in a tone of its own. Unequal masses bring out the modes of
  odd m, so the merged hole is no clean oval: one end stands out where the heavier hole was, and its outline
  carries three-, four- and five-fold ripples a few hundredths of its radius deep at Wobble Size 0.1 (q = 3,
  `companionSize` 0.33 or 3, shows them; equal holes with equal spins along their axis leave none of odd
  m). A spin that leans from the pair's axis spreads every mode over the turns about it: the oval wobbles off
  its turn, its mean radius breathes, and the wave on the sky and the sheet goes uneven as the modes beat.
  The lean comes of the holes' own spins laid across the orbit (`spinTilt` and `companionSpinTilt` near
  90): two equal holes spinning 0.8 the same way in the plane they circle leave a spin of 0.79 leaning 30
  degrees; spins along the orbit (`spinTilt` 180 with the pair turning the default way) leave the oval
  turning on.
- What a merger leaves: `ringdownAmplitude` (section 14; it works with the Ringdown Clock at 0) times
  `companionOval` (1 at most, the default) is how far the merged hole is drawn out, less for unequal
  masses. The merged hole keeps both holes' own spins (`blackHoleSpin`, `companionOwnSpin` and their tilts)
  and gains what the orbit leaves; `companionSpin` scales the orbit's part: higher flattens the merged
  shadow and raises and lengthens its tone; 0 leaves the holes' own spins alone. A hole left spinning
  against the way the pair turned (a heavy hole spinning against the orbit, a light one falling in) rings
  mostly in its lower m = -2 tone. `companionHandover` low leaves a seam between the spiral wave and the
  ringing, high a long blend.
- Merger strengths: `companionWaves` sets the strain, the spiral rising to its peak at the merger and
  the ringing after it at the same strength, and `gridWaveLift` how high the sheet draws it. 1 is nature's
  strain, too small to see in most frames; on the sheet `companionWaves` 4.3, the default, sways it through
  a merger of equal holes. Its top, 13.5, is a strain of 1 at the shadow's edge of two equal holes touching,
  where the formula's weak wave ends: a steeper ripple is `gridWaveLift` higher. The wave grows with the
  second hole's mass, as Size over the gap; inside the pair's orbit it is the one at the orbit. A value
  copied from a clip of `films/` (3 in `films/fourth_dimension/clips/03_ripple.js`, 6 in
  `films/fourth_dimension_pop/clips/08_ripple.js`) is of the scale whose 1 was 0.16 radii as equal
  holes touch: multiply it by 8.64 / (1 + `companionSize`), and past 13.5 raise `gridWaveLift` by what
  is left over. A lone hole's ringdown sends a strain its Wobble Size sets (section 14).
- A ripple that reads all through a merger: the wave grows as the pair closes, weak while they are far
  apart and steep at the merger, so move both strengths against the approach: `companionWaves` 13.5 and
  `gridWaveLift` 32 while `companionDistance` leaves 6, down to 7.7 and 11 as it reaches 0 (`companionSize` 0.8). Held high to
  the end, the sheet round the merger breaks into spikes. Frame it wide and plain: `blackHoleSize` 3.5,
  square cells (`gridCell` 3, `gridRings` 0), `gridTilt` 60, no particles
  (`films/fourth_dimension/clips/03_ripple.js`).
- Crests seen while the pair still circles far apart: the crest's spacing follows the orbit's pace, so a
  slow pair sends long, low crests no lift raises without folding the wells first. A pair 4 radii apart on
  wells 1.5 deep, `companionSpeed` 3 and `gridCell` 3 at `gridTilt` 66, `companionSize` 0.8, `companionWaves` 13.5 and
  `gridWaveLift` 7.5, the clearing 1.6 out to 4.2, ripples the whole sheet; on cells of 2 with the orbit at
  2 the same lift showed nothing away from the pair, a wider pair (5.5 or 6) at lift 5 folded white
  creases between the holes, and a lower camera (74 or 76) did not bring the crests out (shot "small" of
  `films/fourth_dimension_pop/clips/08_ripple.js`). Close the clearing to 1.04 while the pair closes, over the
  last 2.5 s before the merger: closed after it, a black pit stands round the merged hole.
- A wave comes from something that moved: run `ringing` (section 14) where a pair has just merged or
  a hole has just formed, and let a ripple in a film come from a pair closing in, ending in the ringing of
  their merger.
- A wave moves no picture: light that crosses it on its way past the pair is not bent by it at the order of
  its strain, and what bends that light in time is the pair's own near field, the two holes' lenses. The
  sheet draws the wave's transverse strain as height, weakening as 1 over the distance from the pair and
  the one at the pair's orbit inside it: along the sheet a two-armed spiral round wells that turn, and the
  merged hole's oval in the pair's plane on the shadow.
- The pair's plane: `companionTilt` 0 is the plane across the line of flight, which the camera at rest looks
  straight at; 90 stands it edge-on, so the two pass in front of each other at every half turn;
  `companionNode` picks the side that tips away (0 the top: at 90 the orbit is a horizontal line). With a
  spin on either hole the plane precesses; without one it stays where it is set.
- A hole alone (`ringing` above 0 with `companionSize` 0) rings in
  the plane `loneTilt` and `loneNode` set. A film that removes the second hole after a merger and keeps the
  ringing in the orbit's plane sets these two to the pair's tilt and node.
- The two holes stand at their own depths, so seen along the orbit's plane one passes in front of the
  other: the nearer one's lens bends the farther, which is seen pushed out round it, and its shadow hides
  the farther ring behind it. `companionLensDepth` is small at 1 unless the orbit stands deep; 5 to 20
  pushes the farther hole and its ring out round the nearer.
  `companionHideDepth` low covers the farther ring as soon as one hole is ahead, high lets both rings show.
- With 3D off the camera at rest sees the orbit in perspective, as 3D straight on does: the nearer hole
  larger and farther from the centre.
- `companionOwnSpin` spins the second hole about the axis `companionSpinTilt` and `companionSpinAxis` set:
  its shadow flattens, its ring follows the outline, `frameDrag` carries the particles near it round. What the merged hole keeps of each spin: section 4, Spin.
- `companionPrecession` turns the orbit's plane and both spins about their total angular momentum, widest
  at close range. The real rate turns the plane once in tens of orbits, so a short film raises it many
  times over. The plane carries the waves, the oval and the merged hole's spin with it, and the main
  hole's turned spin turns its equator, so the sheet and the flows that follow the spin turn too. 0 stops
  the turn where it stands.
- The second hole's lens is as strong as its mass, its Einstein ring the ray's from where it stands: far
  off, the main one's times the square root of `companionSize`, and less for a lighter hole near the camera
  (0.468 of the main ring at Size 0.25 and one distance round the default hole, where the root gives 0.5).
  In its own shadow's radii a small second hole has a wide ring (6.2 at Size 0.25 round the default hole,
  the main one 3.3), a heavy one a ring nearer its shadow's edge.
- `companionLensCore` lower folds the sky tighter round the second shadow.
- Two horizons take more of the flight than one, so over a long approach the field thins. Lower
  `gravityStrength`, or `horizonScale`, when the picture needs the particles.
- The companion has its own shadow, lens, ring, gravity and well in the sheet.

## 9. Curved space made visible: the grids and the lattice

Gate: each grid's brightness above 0 (`gridSheet`, `gridSky`, `gridLattice`, `gridHorizon`); each
subsection below gives what else its picture needs. All four share `gridColor`, and the sheet and the
lensed grid share `gridCell`.

| What | Keys |
|---|---|
| Cell size, shared by the sheet and the lensed grid | `gridCell` |
| The colour of all four, and how many times brighter the lattice draws it | `gridColor`, `gridLatticeGain` |

- `gridColor` is one colour for all four grids. The lattice draws it `gridLatticeGain` times brighter, each
  channel stopping at full, so a high gain turns the lattice white while the sheet keeps the colour.

### The sheet

Gate: `gridSheet` above 0. Its well shows with `gridDepth` above 0 and, with 3D off, `gridTilt` 60 or
more, or `gridRings` above 0, which read the depth from straight above too; in 3D, from a camera off
straight-on (section 11).

| What | Keys |
|---|---|
| The sheet: brightness (0 is off), the angle 3D off sees it at, depth of the well, a multiple of nature's | `gridSheet`, `gridTilt`, `gridDepth` |
| The sheet as rings and spokes: how many rings stand at equal steps of the well's depth (0 keeps the square cells), and the spokes across them | `gridRings`, `gridSpokes` |
| The sheet's lines: their width, the most they widen near its camera, and where they stop round a hole | `gridLine`, `gridLineNear`, `gridClearing`, `gridClearingEdge` |
| How far the sheet reaches and the share of that it fades over | `gridSpan`, `gridFade` |
| How high a gravitational wave lifts the sheet | `gridWaveLift` |
| What a pair's spiral wave turns with: 0 the line between the wells, 1 the orbit laid flat | `gridWaveOrbit` |
| The sheet's shape: what its depth draws (slowed time to curved space), where its rings stand (equal steps of depth to equal radii), the share of the well's depth it is lifted by, how much wider than the real one the main well is drawn, a star's round-bottomed well in place of the hole's throat, how far a second well reaches toward its own hole | `gridWellShape`, `gridRingSpacing`, `gridLift`, `gridWellWidth`, `neutronSurface`, `gridWell2Bottom` |
| The sheet in the picture: the share of it behind the holes drawn through the lens | `gridLensed` |
| The sheet's light: how many times brighter a line is at a throat and how close to it that glow keeps; the light the holes shed on it, where it falls to half, and its colour | `gridThroatGlow`, `gridThroatCurve`, `gridLight`, `gridLightReach`, `gridLightColor` |
| A flash running over the sheet's lines: its band's brightness (0 is off), where it flashed (the main well's radii, x right, y away, as a film's sheet places), how long its light has run, the band's width and its rising share, a ghost ring where the light would be with no hole, a train of flashes and the run between them, the hole's pull on light, the zone it ends at and that zone's dashed edge, and its colour | `gridFront`, `gridFrontX`, `gridFrontY`, `gridFrontRun`, `gridFrontWidth`, `gridFrontLead`, `gridFrontGhost`, `gridFrontPulses`, `gridFrontPulseGap`, `gridFrontStrength`, `gridFrontField`, `gridFrontFieldEven`, `gridFrontFieldLine`, `gridFrontColor` |
| The ghost ring's colour; the width and the colour of the dashed circle at the field's edge | `gridFrontGhostColor`, `gridFrontFieldWidth`, `gridFrontFieldColor` |
| The flash's light as photons on the paths of light past the hole: their brightness (0 is off), how many, how far their trails reach back (radii of run), the strokes' width, the run a fallen photon fades over, and their colour | `gridFrontPhotons`, `gridPhotonCount`, `gridPhotonTrail`, `gridPhotonWidth`, `gridPhotonFade`, `gridPhotonColor` |
| Two beams racing along the dented sheet, one far from the well and one down its wall: their brightness (0 is off), where they start, how near and how far from the well they pass (radii), how far each has run along the surface, the trail, the strokes' width and their colour | `gridBeams`, `gridBeamX`, `gridBeamNear`, `gridBeamFar`, `gridBeamRun`, `gridBeamTrail`, `gridBeamWidth`, `gridBeamColor` |
| The run over which a beam that has reached the throat fades | `gridBeamFade` |

- The sheet is a surface of the scene: a piece of the main hole's equator (the plane matter, the flows and
  the orbiting stars follow; across the line of flight while the hole does not spin), dented where the
  hole sits and rippled by gravitational waves. The well's bottom is the hole, as a textbook draws it: the
  plane is lifted toward a camera looking down the flight by the well's depth (`gridLift` of it), and the
  funnel runs down to the shadow, its throat the shadow's edge, where the sheet ends from any side. Its
  lines stay put while the hole moves across it. With 3D off the camera at rest sees it turned about the
  hole by `gridTilt`; in 3D the scene's camera sees it (section 11). That camera stands half the frame's
  long side from the hole (its focal length), so the flat of a deep well, the well's depth nearer it, is
  drawn larger than the hole's own radii: at `blackHoleSize` 8 and `gridDepth` 2.4 on a 16:9 frame, seen
  from above, a ring of the sheet 4 radii out stands 7.6 hole radii from the hole's middle, and one 2.5
  radii out 4.4. A drawing laid on the
  sheet by a film's sheet or space places is sized by the sheet's radii and checked in a still at the shot's
  depth.
- The dent is gravitational time dilation, and a caption can say so: a place is lowered by how much time
  is slowed where the light seen at that distance passed closest to the hole. Far away the sheet is flat;
  at the shadow's edge it is 2.5 radii deep for each `gridDepth` and ends. Nature gives this well no length,
  so that depth is the scene's unit; the well of space (`gridWellShape` 1) has nature's own.
- `gridRings` draws the sheet as a textbook does, in rings and spokes round the main hole: the rings are
  the well's contour lines, so from the side they step down the well evenly and from above they crowd
  toward the hole, where the well is steepest. 40 rings fill a 1080p frame at the default size. Half of
  them stand close round the shadow, where `gridClearing` thins them. Waves read better on square cells.
  `gridRingSpacing` 1 moves the rings to equal steps of radius: from above a target with no depth, from
  the side bunched at the bottom of the well; at 72 rings it fills the frame with fine rings. Keep the
  contour rings (0): each ring is the same step down the well, which is what a ruler on the wall reads.
- `gridLift` 1 puts the well's bottom on the hole, so a 3D camera nearer the hole than the well's depth along
  the flight stands on the hole's side of the sheet; at 0 the sheet runs through the hole and the funnel
  hangs below it, the textbook's ball resting on a sheet seen from the side.
- `neutronSurface` above 0 makes the main well a star's: outside its surface, `neutronSurface` shadow radii from the
  middle, the well is the hole's; within it the sheet follows the slowing of time inside a ball of even
  density and closes in a round bottom instead of ending at the horizon's ring: the well of a neutron star
  (section 4, which draws one there), about 1.4 for a typical star. `gridLift` then lifts by a share of the
  round bottom: below 1 the bottom shows under the star, a bowl it sits in.
- `gridWellShape` says what the depth draws. At 0 the slowing of time, the potential: flat far out, falling
  as 1 / r, vertical at the shadow's edge, so matter on the sheet sits in a tube and the slope is its pull.
  At 1 the curving of space, Flamm's paraboloid, 2 sqrt(rs (r - rs)): the hole's space in its equator laid
  out along one more direction, the textbook's W taken literally. It never flattens, so its height at the
  sheet's edge (`gridSpan`) is taken off and the sheet stands at no depth there. With `gridDepth` 1 and
  `gridWellWidth` 1 it is the real surface, as deep as nature has it: about 8 radii at the shadow's edge
  round the default hole on a 1080p frame, 3.8 with the edge 13 radii out, deeper as the sheet reaches
  farther (`gridSpan`, a smaller hole, a wider frame); `gridDepth` scales it, a diagram's away from 1. From
  the side at `gridTilt` 66 a wide funnel sloping out to the edge, its rings spread evenly over it, a short
  vertical lip at the shadow (seen with the shadow's edge 6 radii deep, `gridSpan` 0.6). 0.5 lies half way,
  a tube flaring into a cone. Changing `gridSpan` reshapes the well of space, since its edge is where its
  height is taken off. The throat glow keeps the slowing of time, the lattice is not touched.
- `gridWellWidth` 1 is the real well: its wall stands vertical at the shadow's edge and the dent falls as
  1 / r, so round a compact star it reads as a narrow tube under the star, whatever `gridDepth` is. The
  textbook's wide bowl with a star resting on its bottom is `gridWellWidth` 2.5, `gridDepth` 1.6 and
  `gridLift` 0.62 at `gridTilt` 66 (`films/infographic_style/infographic_style.js`). A deep well lifted far (`gridLift` above
  about 0.7 with `gridDepth` 3.2 or more) raises the sheet past the flat camera, which then sees its near half
  from below, so make the bowl wider rather than deeper.
- `gridWell2Bottom` 1 sinks a second hole's well exactly to where that hole stands: a hole on the sheet's
  far side digs a deep well, one on the near side none. At 0 each well is as deep as `gridDepth` draws it in its own radii, the
  two add up, and the second well's bottom misses its hole.
- `gridLensed` draws the share of the sheet behind the holes into the layer the lens reads: its lines bend
  into an Einstein ring and the shadow covers them. The dent already places each point where light passing
  the hole is seen, so at 1 the lines are bent twice: use it for a sheet that is matter in the scene
  rather than a diagram over it, with `gridDepth` lowered.
- Two lights make the throat the bright part of the sheet. `gridThroatGlow` brightens a line by the
  slowing of time where it lies, the share the dent is drawn by: whole at the shadow's edge, so it shows on
  a sheet seen from straight above and on one with no depth, and `gridThroatCurve` above 1 holds it to the
  throat's wall. `gridLight` adds `gridLightColor` from the hole as it stands at the well's bottom, falling
  to half `gridLightReach` shadow radii away and as the square of the distance beyond: the light of the
  matter round the hole, or of a body drawn over it (films.md, the recipe "A body over a hole"), on the
  surface it sits in. A second hole glows and lights the sheet by its own radii. Both add to `gridColor` and each channel stops at full, so
  high values turn the throat white; 0 for both draws the sheet in its one colour.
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
  run. The paths are traced on the main thread when the flash's place from the hole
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
- `gridSpan` is how far the sheet reaches, fading over `gridFade`; a small `gridCell` ends it sooner,
  since the sheet has 112 lines each side of the hole: below `gridCell` 3.5 the default span is cut short,
  and at the default `gridCell` 4 a span above about 2.5 adds nothing. A small span with a short fade is a
  disc of sheet round the hole.
- `gridLine` is the width where the camera looks; nearer lines widen up to `gridLineNear` times. The lines
  clear round each hole between `gridClearing` and `gridClearingEdge`; both at 0 let the sheet cross the
  shadow. In 3D a piece nearer the camera than the holes passes in front of them, uncleared.
- `gridWaveLift` scales every wave on the sheet at once, a pair's (`companionWaves`) and a struck hole's
  (`ringdownAmplitude`): the sheet stands it times h R / 2 off itself, a diagram's height. A struck hole's
  wave is small, a strain a quarter of its Wobble Size at the shadow's edge, and shows only high on it
  (`gridWaveLift` 60 and up); a pair's reads at `gridWaveLift` 4, the default, and high values raise steep
  hills of a merger (merger strengths: section 8).
- `gridWaveOrbit` matters while a pair's orbit is tilted to the sheet: at 0 the spiral follows the two
  wells as they land on the sheet and stalls where the orbit is seen edge-on; at 1 it turns at the pair's
  own even pace.

### Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

Gate: `blackHoleSize` above 0 (there is no sheet to lay them on without a hole), and the mark's own
brightness: `lightPath` or `lightPathStraight`, `spinAxisLine`, `dragRings`, `fieldLines`. The sheet's lines
need not show (`gridSheet` 0 keeps its surface and pose); the turn arrow and the rings need `blackHoleSpin`
above 0, the field's lines the field `fieldKind` picks: a star (`neutronStar`) for its dipole, `magnet`
above 0 for the jets'.

What a diagram draws round a body and physics places, worked out by the scene and drawn over the frame
after the sheet, riding its surface (the paths and the rings) or standing in its space (the axis), so each
rides the camera, the well, the tilt and the body; a line behind the body is hidden inside its outline (the
shadow, or `neutronSurface` for a star), one nearer the camera in 3D passes in front.

| What | Keys |
|---|---|
| The traced path of light, its brightness and how much of its trip is drawn | `lightPath`, `lightPathRun` |
| Where it comes from and where it ends, the main well's radii (as { sheet: [x, y] }) | `lightPathSourceX`, `lightPathSourceY`, `lightPathObserverX`, `lightPathObserverY` |
| Which side of the body it passes; the field it is traced through, × the real one | `lightPathSide`, `lightPathStrength` |
| Its stroke, its arrowhead, its colour | `lightPathWidth`, `lightPathArrow`, `lightPathColor` |
| The straight way with no body, dashed, on the same clock | `lightPathStraight`, `lightPathStraightWidth`, `lightPathDash`, `lightPathStraightColor` |
| The spin's axis through the body, how far it reaches, its dash, stroke and colour | `spinAxisLine`, `spinAxisLength`, `spinAxisDash`, `spinAxisWidth`, `spinAxisColor` |
| The arrow round the axis in the sense of the turn: its radius, height, arc and head | `spinAxisTurn`, `spinAxisTurnAt`, `spinAxisTurnArc`, `spinAxisHead` |
| Rings round the body turned by frame dragging: how many, the first's radius, the gap, the pace | `dragRings`, `dragRingCount`, `dragRingInner`, `dragRingGap`, `dragRingPace` |
| Their arrowed arcs and colour | `dragRingArcs`, `dragRingArc`, `dragRingWidth`, `dragRingHead`, `dragRingColor` |
| The magnetic field's lines: how many rings of feet they rise from (a dipole's shells), how many round the axis from each, how far they reach | `fieldLines`, `fieldLineFeet`, `fieldLineCount`, `fieldLineLength` |
| Which field they draw: by body (a star's dipole where a star is drawn, the jets' elsewhere), the jets', the dipole | `fieldKind` |
| Their turn, × the law's rate, and their winding past the lever, as a share of the law's | `fieldLinePace`, `fieldLineTwist` |
| Their stroke, dash and colour | `fieldLineWidth`, `fieldLineDash`, `fieldLineColor` |

- The path is the scene's ray through the medium the flash's photons and Light Front run through (docs/
  scene.md, "Sheet Marks"), shot from the source until it lands on the observer: at `lightPathStrength` 1
  it bends as light bends past that mass, in the sheet's drawn scale, which Well Width widens with the well.
  It lies on the sheet where the sheet shows matter as far from the hole, so it passes the hole at its
  impact parameter and never inside the throat's rim; a source or an observer at the rim or within it has
  no path. A source and an observer a few radii out give a bend of tens of degrees; it grows as the square
  root of their distance from the body (the Einstein radius).
- Two ways round, two images: the side the straight way already passes is the brighter, less bent one; the
  other side bends further, and a star's surface (`neutronSurface`, in the well's radii as the sheet's bowl
  is) takes it when the source, the body and the observer stand nearly in a line. A side no ray reaches
  draws no path, and a caption at { light: ... } shows nothing; the straight path still draws.
- `lightPathRun` is the share of the coordinate time light takes from the source: on a track from 0 to 1 the
  path draws itself in at light's own pace, slowing past the body, and the straight one on the same clock
  arrives first; what is left of the bent one then is the delay the body adds.
- `lightPathSide` is seen from above the sheet, facing the way the light goes: 1 its left, -1 its right. With
  3D off, light going right that passes the body on the side toward the camera, under it on the screen, is
  -1.
- The axis is Spin Tilt and Spin Axis (and a merger's spin) in the sheet's frame, where the scene's axis
  stands: `spinTilt` 0 stands it square to the sheet and the default `spinTilt` 80° lays it nearly along the sheet. It starts at the body's outline; the arrow
  turns the way the spin turns (anticlockwise seen from the axis's tip).
- The rings turn at the scene's frame dragging (section 4, "Spin"): the field's own law at the distance the
  sheet draws that ring for, by the share of the spin about the sheet's up, so inner rings turn faster by the
  law's power and the sense follows the spin. That rate is the turn of space a particle is carried by at the
  place the ring stands for, which lies nearer the hole than the ring is drawn: the sheet draws matter where
  its light is seen, so the ring at the shadow's edge (`dragRingInner` 1) is the photon sphere, 1.5 r_s. At
  `gravityStrength` 1, the default size and the fastest spin (`blackHoleSpin` 0.998) about the sheet's up
  (`spinTilt` 0), that ring turns once in 1.1 s, the default first ring (2 radii out, 1.77 in the equator)
  in 31 s, one 3 radii out (2.79) in 2.0 minutes and one 5 radii out (4.80) in 10.4 minutes; space one
  shadow radius from the middle, which the sheet draws 1.27 radii out, turns once in 5.7 s. A turn takes
  time in proportion to `blackHoleSize` and to `gridWellWidth`'s cube, and in inverse proportion to the
  square root of `gravityStrength` and to the spin about the sheet's up: at the default `spinTilt` 80°
  that is cos 80° of it, so each ring takes 5.8 times as long. `dragRingPace` speeds all rings alike (tens
  for a turn a few seconds long a few radii out), a stand-in that keeps their ratios.
- The field's lines are the diagram of `magnet` (section 3, "Magnetic field: jets out of a disc's gas"),
  laid from the same table at the same snapshot and spin: each the level line of the flux that carries an
  even share of its side's flux through the horizon, `fieldLineFeet` rings of them, the outermost along the
  funnel's wall. A ring of feet inside the hole's outline is drawn from where its lines leave it. Past the
  table, 1 000 r_g, a line goes on along the jet's shape (`jetShape`).
- A foot's lines turn the field's way at its own rate, Ω_F, the table's mean within 10 r_g of the hole: at
  spin 0.94 some 0.17 c / r_g, a turn in 38 light crossings of r_g. That is tens of turns a second for a
  small hole, which frames show as spokes: `fieldLinePace` 0.02, the default, is a turn the eye follows; 1
  is the law's.
- `fieldKind` picks the field: "by body", the default, draws a neutron star's dipole (section 4, "A
  neutron star in the hole's stead") where `neutronStar` is on and the jets' field elsewhere; "jets" draws
  the jets' field round a star too, "dipole" the star's alone. The dipole needs no `magnet`.
- A line winds round the axis by the table's pitch, B_φ / B_p, and past the table by the pitch a line
  turning at Ω_F gives the gas coasting out along it, so it winds tighter as it widens.
  `fieldLineTwist` 0 unwinds them into the field's poloidal shape alone. Many wound lines hide each other:
  2 rings of 4 lines read, 3 of 6 are a spring.
- A film's words stand at them: { light: share } along the bent path (0 the source, 1 the observer, in
  the light's time), { straight: share } along its twin, { axis: radii } along the axis from the centre.
- What it costs: the path is traced again only when the source, the observer, the side, the field or the
  star change, about 3 ms (6 from ends a thousand radii out); a track that moves the source traces every
  frame it moves.

### Particles on the sheet: matter that lives in the equator

Gate: `gridRide` above 0 (the share of the field that lives on the sheet) with a hole and `gravityStrength`
above 0, `lensingEnabled` false (the lens bends the sky round the hole, not the sheet), and the sheet's
setup of films.md, "On the sheet".

| What | Keys |
|---|---|
| The share of the field that lives on the sheet (0 leaves it all in flight), and its speed round the hole at birth, a share of a circular orbit's | `gridRide`, `gridRideOrbit` |
| What moves it: the pull, the last stable orbit, the spiral in, the scatter of its orbits, which way round | `gravityStrength`, `gravityRelativity`, `fieldViscosity`, `fieldOrbitScatter`, the sign of `orbitalStrength` |
| Where it is born, between the last stable orbit and this many radii | `gridRideReach` |
| Its light: what it gives off, its climb out of the well, its own motion | `lightEnergy`, `gravityRedshift`, `particleDoppler`, `particleBeam` |
| The share of the sheet's waves it goes with; the most of a stroke cut at the near plane rather than dropped | `gridRideWave`, `gridRideCut` |
| The slab round the equator whose flows are laid on the sheet: its half thickness in radii, the share it fades over, its depth on the far side | `gridRideDepth`, `gridRideSoft`, `gridRideFar` |

- A particle on the sheet is matter in the main hole's equator, with a place and a speed of its own there,
  moved by the field's gravity: the pull the orbiting stars and matter in orbit feel, with relativity's
  term (section 3), a second hole's pull, the clock `gravityFarClock` sets, and `fieldViscosity`, which
  takes its angular momentum. A spinning hole's turning space does not carry it. It is born evenly in radius
  between the last stable orbit and `gridRideReach` (5 radii by default), so the disc is denser toward the
  hole, and made anew past 1.6 times it; `gravityReach` does not reach it. Base Speed, Inertia and Orbital
  Force do not move it, but a change of the flight pushes it by the part of the push in its plane (section
  1), none with no spin; the sign of `orbitalStrength` says which way round it goes.
- A spinning hole turns its equator, and the sheet with it, toward its axis (`orbitalSpinFollow`), and the
  sheet's camera with 3D off is the camera at rest tilted by `gridTilt` one way only: at the defaults'
  `spinAxis` 0 and `spinTilt` 80 with `blackHoleSpin` 0.9, `gridTilt` 65 sees the sheet from the side its
  well hangs on. `spinAxis` 180, `spinTilt` 80 and `gridTilt` 45 see that disc 29° off face-on with its
  well going away, and 0.96 of the line of flight lies in its plane: there a jump of `baseSpeed` from 0.044
  to 0.178 throws its orbits off their circles and spills its outer edge to one side within two seconds
  (`threeD` false, `gridRide` 0.85, `gridSheet` 0.35, `lensingEnabled` false; 09.12.2026).
- It is drawn on the surface where the sheet's own measure puts it (docs/scene.md, "Particles on the
  sheet"): as deep as its own clock is slowed. So the last stable orbit, three Schwarzschild radii, is a
  ring on the throat's wall about two fifths of the way down, and inside it the plunge runs down the wall
  to the throat's bottom, where the shadow takes it and it is born again.
- `gridRideOrbit` is the sentence of the shot: 1 is a disc, circling, that `fieldViscosity` winds in (at
  `fieldViscosity` 0.01, the default, so slowly that the wall below the disc's inner edge stays nearly bare; 0.15 to 0.2
  crowds the matter bright at the throat's mouth and pours a stream over its rim); 0.8 a disc of ellipses
  whose low ends dip in; 0.4 matter swinging in from every side and pouring into the throat; 0 a fall from
  rest straight down the spokes. The disc turns by `gravityStrength`'s clock: at 1 an orbit five radii out
  takes 11 s, so a shot that must show the whole disc turning takes a stronger pull.
- Matter near the last stable orbit is seen moving at half the speed of light, so at the default Doppler
  and Beaming the side of the mouth coming toward the camera is bright and the side going away nearly
  dark, and Redshift and Far Clock dim and slow the plunge toward the shadow: from the side the stream
  shows on one side of the mouth and fades down the wall, as an image of a real disc does. Doppler 0 and
  Redshift 0 light the whole tube alike, the diagram's look.
- The steep throat is where a small step in the plane is a long fall down the wall, and seen from above
  that wall is foreshortened into a thin ring round the shadow. A stroke lays its particle's light along
  the length the sheet gives it, so the matter fades down the wall where the sheet stretches its strokes,
  and from above the foreshortened wall gathers the light of all the matter on it into a bright ring.
- The count is the shot's: the disc covers the sheet out to `gridRideReach`, and from the side the flat
  part's strokes crowd. Sweep `numParticles` and `baseBrightness` at the shot's framing until the sheet's
  lines show through the streaks.
- With 3D off `gridTilt` turns the camera that sees the sheet and the matter on it: tilting it streaks the
  trails as a camera move does (`trailIntensity` 0.5 for the move). In 3D the matter stands on the sheet
  where it lies, and every move of the camera sees the two together.
- `gridRideWave` 1, the default, lifts the matter on the sheet and the flows with the sheet's waves by
  `gridWaveLift`, and their motion on the moving surface lights them, so a ringdown sweeps a bright ring
  across the matter; 0 holds them on a still sheet while it ripples beneath them.
- `gridRideCut` 1 cuts each stroke on the sheet at the sheet camera's near plane, so the matter runs right
  up to the camera; 0 drops every stroke that crosses it, a ragged edge.
- `gridRideDepth`, `gridRideSoft` and `gridRideFar` are the flows' alone: a flow within the slab is laid on
  the surface, wholly in the plane and fading to none at the slab's edge.

### The lensed grid

Gate: `gridSky` above 0, with the lens on to see it bent; `gridSkyPull` above 0 for the pull drawn in.

| What | Keys |
|---|---|
| A flat grid on the sky read through the lens (0 is off), how far it is drawn in towards the hole (0 is flat), and the width of its lines | `gridSky`, `gridSkyPull`, `gridSkyLine` |
| The size of its cell, shared with the sheet, as a share of the short side | `gridCell` |
| Where the pulled cells turn to haze, and over what share | `gridSkyHaze`, `gridSkyHazeSpan` |
| The lensed grid on the sky's box or on its sphere, and the power of the slant its lines keep their width by | `gridSkySphere`, `gridSkySlant` |
| The grid at every power of ten of its cell, logarithmic paper, and how many powers of ten it has shrunk by | `gridSkyDecades`, `gridSkyZoom` |

- The lensed grid is a measuring tool: it shows the Einstein ring, the mirrored image, the twist and the
  waves. Lower `baseBrightness` when it should be read clearly.
- To read an Einstein ring's radius off a still, stand the hole on a line of the grid: the lens images the
  point of the line straight behind it as the whole ring, one lit circle. The grid has a line through the
  sky's middle, so a hole at `blackHoleY` 0.5 seen straight on (`cameraYaw` 0, `cameraPitch` 0) has one
  behind it, and a pair with `companionTilt` 0 and `companionSpeed` 0 has it behind both; `gridCell` 40,
  `gridSkyLine` 3, `cameraFloat` 0, `fieldEnabled` false, `starsBrightness` 0, `ringEnabled` false and
  `lensingAbsorption` 0 leave nothing else lit. A circle fitted to the lit pixels away from the line gives
  the radius to a fifth of a pixel. Stand each hole in the middle of a cell (the lines across are 40% of
  the short side apart, one through the frame's middle): a line across that passes beside a hole draws a
  second loop on its ring. The default hole's ring (285 pixels) is wider than half a cell (216), so a line
  across always passes near it: stand the hole on the line through the frame's middle (`blackHoleX` moves
  it there), where that line images as the ring itself, and read the ring by azimuth, as below.
- The lens sees the default hole from 28.9 Schwarzschild radii, the scene's own camera; a hole as large
  as the frame from as near as 2, where it magnifies the whole sky round the hole. A second hole is seen
  from where it stands, and its ring is the ray's from there: near a hole no point mass's, so a hole a
  quarter as heavy beside the default one has a ring 0.468 of the first at one distance, not 0.5. Each
  hole's lens stretches the sky across the line behind the other, so on a still the second ring stands
  wider than it is handed (1.12 times, 648 pixels from the default hole on the camera's axis), and the
  first a little: read a ring along each degree of azimuth where one lit line lies near it, and take the
  other hole's stretch out, the second hole's point mass E^2 / r^2 and the main hole's tan(beta) / tan(psi)
  from its traced rays, before comparing a ring with what the scene hands. Done so on
  10.12.2026 (B1), each ring stood within 0.2% of its number.
- `gridSkyPull` draws the grid in towards the hole, the classic picture of space pulled in by a mass:
  lines above the hole sag to it, lines beside it bow in, cells crowd into a haze round the shadow. The lens
  bends the grid outward on top of it, so with `lensingEnabled` false the pull shows alone, the picture of
  a well seen from above. This is the grid for a well's reach across the frame: the sheet's dent is
  short-ranged, and a dent deep enough to bend the frame's edges would lay lines over the shadow.
- Crowded cells merge into a haze below `gridSkyHaze` screen pixels. A value near a cell's size on the
  screen dissolves the grid round the shadow into a glow; at or above it the whole grid hazes, since far
  from the hole a cell is its full size.
- `gridSkySphere` moves the grid from the faces of the sky's box (straight lines that turn a corner where
  two faces meet, which a strongly bent ray, a zoom below 1 or a turning 3D camera shows) onto its sphere
  (no corners, a pole above and below). Between 0 and 1 both are drawn, so a track cross-fades them.
- `gridSkySlant` keeps the lines' width toward the frame's edges; 0 lets them widen with the sky, as a
  wide lens shows a real grid. `skyCenter` and `skySize` (section 10) place and scale the grid's box and
  sphere.
- `gridSkyDecades` 1 draws the box's grid at a tenth, one, ten and a hundred cells at once, each level lit
  and widened by its own cells' size on the screen: gone below 0.6% of the short side, whole from 6%, twice as
  wide at 60%. With it, `gridSkyZoom` shrinks the grid for ever: give `gridCell` 40, the top of a decade, and
  `gridSkyZoom` the log of the frame's height in metres plus a constant, a number that only rises; the scene
  folds its part after the point into the decade and draws the same picture at every whole number, so the
  grid is a ruler a viewer reads as "one cell is 10^n" (a film's powers ruler: the log of the frame plus
  log10 0.4 plus 40). Never drive `gridCell` itself from 40 down to 4 and back: a track carries the jump,
  and every frame drawn between the two keys around it (the live page draws at any time) shows the cell
  growing back, a pulse a viewer reads as a fake. Its lines cross at `skyCenter`'s point, the frame's middle
  at 0, so bodies compared against it stand there.

### The lattice

Gate: `gridLattice` above 0; `threeD` to see it from any side (3D off sees it straight on, down the line of
flight).

| What | Keys |
|---|---|
| The lattice in three dimensions: brightness (0 is off), its cell in radii, how hard it is drawn in | `gridLattice`, `gridLatticeCell`, `gridLatticeWarp` |
| Its lines and extent: their width, its reach in cells and the share of that it fades over | `gridLatticeLine`, `gridLatticeReach`, `gridLatticeFade` |
| In depth: where it fades near the camera, the share of that where a line is gone, and what it keeps far behind the hole | `gridLatticeNear`, `gridLatticeNearEdge`, `gridLatticeFar` |
| The shadow its cells are measured from while there is no black hole, as a share of the short side | `gridLatticeUnit` |

- The lattice is the sheet's law in three dimensions: lines along the scene's three axes, each node drawn
  in towards the hole by the slowing of time, never folding over. It stands still while the hole moves
  through it, and a second hole pulls it too. At the default cell the whole ball fits the default camera's
  frame; a larger cell reaches farther and passes the camera, and toward 20 of `gridLatticeCell`
  only a few lines cross the frame. To fill the frame with fine cells, raise `gridLatticeReach` (up to 12
  cells) rather than the cell: 12 at the default cell fills the default 3D frame, 12 at 0.5 is a fine ball
  as wide as the default one. Below a cell of 0.5 the ball shrinks into the photon ring.
- It is read through the lens: the lines behind the hole bend into its Einstein ring even at
  `gridLatticeWarp` 0, and the shadow covers them. Among a bright field lower `baseBrightness` or raise
  `gridLattice`.
- A camera inside the ball would have lines across its face: they fade from `gridLatticeNear` and are gone
  at `gridLatticeNearEdge` of that; behind the hole a line dims down to `gridLatticeFar`.
  `gridLatticeNear` low with `gridLatticeFar` 1 is a cage drawn alike near and far; `gridLatticeNear`
  above 1 leaves only the far side.
- Seen straight on, down the line of flight, the lattice's rows pile up into a thick blurred cross through
  the hole (the lens is not the cause): bring `gridLattice` up once the camera has turned off the line of
  flight.
- A cube of cells is its own mirror image across yaw 45, so a turn through 45 reads as no change. Turn on
  one side of 45 and carry the move in pitch and a small `cameraMoveIn` too, the near half drawn
  (`gridLatticeNear` below 1, `threeDFrontDepth` above 0) and the far half dimmed (`gridLatticeFar` 0.25):
  the near cells slide past the far ones (shots "us" and "chair" of
  `films/fourth_dimension_pop/clips/07_creature.js`).
- With `blackHoleSize` 0 the lattice is a plain cage of space, its cells multiples of `gridLatticeUnit`.

### The horizon grid

Gate: `gridHorizon` above 0 and a hole. Its twist, turn and shift need `blackHoleSpin` above 0; the turn
needs `gridHorizonPace` above 0 and the shift `gridHorizonShift` above 0.

| What | Keys |
|---|---|
| A grid of latitudes and longitudes on the event horizon, seen through the shadow (0 is off), and its cells from pole to pole | `gridHorizon`, `gridHorizonCells` |
| Its turn, its lines and where crowded lines turn to haze: its turn as a multiple of the real one (0 holds it still), the width of its lines, the most light the haze gives | `gridHorizonPace`, `gridHorizonLine`, `gridHorizonHaze` |
| The cell sizes on the screen at which its lines start to turn to haze and are wholly haze | `gridHorizonHazeFrom`, `gridHorizonHazeTo` |
| Its cells round the equator (0 keeps them square), the shift its light takes from the horizon's turn, and its brightness on the second hole | `gridHorizonCellsAround`, `gridHorizonShift`, `gridHorizonCompanion` |

- `gridHorizon` paints the event horizon and shows it as a camera would: every ray that falls into the
  shadow is followed back to where it left the horizon, so the whole horizon fills the shadow, its near
  side in the middle and its far side wrapped round toward the edge, where the cells crowd into a haze.
  Without spin it is a globe seen through its own lens; a spinning hole drags the rays and twists the grid
  into spirals round the pole that faces the camera. Its longitudes stand in the scene, so a 3D camera
  circling the hole sees it from all sides. It is seen from the scene's camera, as the lens is, with the
  lens off too. It is the nearest picture of the ergosphere the scene draws
  (section 4, Spin).
- A spinning horizon turns, the way the particles are dragged, at `gridHorizonPace` times its real pace,
  which runs by the hole's own time: the smaller the hole, the faster. At 1 a hole spinning 0.998 at the
  default size turns its horizon 35° a 60 Hz frame, faster than the eye can follow its meridians; `gridHorizonPace`
  0.2, the default, turns it 7°, a quarter of the default grid's 30° between them, and a slow spin readably too.
  Light from the far side left earlier, which twists the grid at any pace. Caption it as the horizon's own
  map, since no light leaves a real horizon.
- `gridHorizonHazeFrom` and `gridHorizonHazeTo` raised dissolve more of the crowded rim into a glow; brought
  together, the turn is abrupt.
- Trap: the haze lights the crowded cells, and in a shadow that a grid crowds (`gridHorizonCells` 12 at
  `blackHoleSize` 8) the default `gridHorizonHaze` 0.3 fills the black disc with a blue light, so it no longer
  reads black. Under a black shadow set `gridHorizonHaze` 0 (the crowded cells then stay dark between their
  lines), as `films/white_hole/white_hole.js` does; a white hole's shadow is lit anyway (section 4).
- A few meridians over many latitudes (`gridHorizonCellsAround` low, `gridHorizonCells` high) reads as a
  striped globe; many meridians as a comb that the spin twists.
- `gridHorizonShift` gives the lines the shift of the horizon's turn: blue and brighter on the side turning
  toward the camera, red and dimmer on the other. At 1 a fast spinner's approaching rim burns out to the
  colour's bluest channel and the far side goes dark; a share of it keeps the grid readable. It acts on the
  main hole's grid alone.
- `gridHorizonCompanion` paints the same grid on the second hole, about its own spin's axis
  (`companionOwnSpin`, `companionSpinTilt`, `companionSpinAxis`); each shadow covers the other's grid where
  they overlap.

## 10. Background stars and the sky

Gate: `starsBrightness`, `starDensity` and `skyLight` above 0.

| What | Keys |
|---|---|
| How bright, how many, how far apart | `starsBrightness`, `starDensity`, `starCell` |
| One star: its width, and the faintest as a share of the brightest | `starsSize`, `starsFaintest` |
| The two colours a star's tint lies between | `starsColorWarm`, `starsColorCool` |
| The twinkle: the share of a star's light that swings, and how fast | `starsTwinkle`, `starsTwinkleSpeed` |
| How stars fill their cells: the share of a cell a star stands in, the most stars a cell holds, the rings of neighbouring cells a star is drawn from | `starsPlacement`, `starsPerCell`, `starsNeighbors` |
| The sky's star cells: from equal lengths to equal angles on a face, and how far a cell's chance follows the sky it covers | `starsCellWarp`, `starsSkyEven` |
| The sky itself: its centre from the middle of the screen to the field's vanishing point, and its sphere's radius (0 the focal length) | `skyCenter`, `skySize` |

- Fixed stars behind everything, bent by the lens and rippled by the waves, the same size at any zoom.
- A star lives in a cell of the star grid. `starsPlacement` 0 sets them on a square lattice, 1 scatters
  them; `starsPerCell` above 1 stands them in pairs and clusters. A `starsSize` wider than a quarter of
  `starCell` is cut off square at its cell's edge unless `starsNeighbors` draws it from the cells round
  it. Raise those two only when the shot needs large stars or clusters: each multiplies the sky's work.
- The sky is cut into the faces of a cube: `starsCellWarp` 1 with `starsSkyEven` 1 keeps the stars
  even in every direction; lower either and stars crowd along the cube's edges.
- `skyCenter` 1 centres the sky on the field's vanishing point, which `fieldAtHole` moves toward the hole,
  so the sky and the scene turn about the same point.
- `skySize` set to half the long side of the size the film renders at keeps that size's sky at every
  frame size, a preview and a render alike; at 0 a frame of another size shows other clouds and cells.
- The stars lie on a sphere round the camera, as many to a patch of sky everywhere, so at a wide frame's
  sides they stand further apart on the screen.
- `starsTwinkleSpeed` along a track shifts every swing at once, a flicker: change it at a cut, or with
  `starsTwinkle` at 0.
- The same colour in `starsColorWarm` and `starsColorCool` gives a sky of one colour.

### The nebula

Gate: `nebula` and `skyLight` above 0.

| What | Keys |
|---|---|
| How bright (0 is off) | `nebula` |
| Its clouds: size, how much of the sky they fill, edges, curl, how much denser in the middle, grain | `nebulaScale`, `nebulaSparseness`, `nebulaEdge`, `nebulaWarp`, `nebulaContrast`, `nebulaGrain` |
| Their drift: speed and direction on the screen, and in 3D whether it follows the camera | `nebulaDrift`, `nebulaDriftAngle`, `nebulaDriftFollow` |
| The noise they are made of: how many layers, each how many times finer, with what share of the light of the one before; the curling noise's size and the grain's | `nebulaDetail`, `nebulaLacunarity`, `nebulaRoughness`, `nebulaCurlSize`, `nebulaGrainSize` |
| Its colours: main, the second in patches (size, share of the sky, softness), the core of the thickest cloud (how far, from what thickness) | `nebulaColor`, `nebulaColorDeep`, `nebulaPatch`, `nebulaPatchShare`, `nebulaPatchSoftness`, `nebulaColorCore`, `nebulaCore`, `nebulaCoreFrom` |

- Clouds of gas and dust behind the stars, bent and rippled like them. They are made as a blast's dust
  is (section 13) with numbers of their own: at the dust's values (`nebulaScale` = `dustScale`,
  `nebulaSparseness` = `dustThreshold`, the rest at its defaults) the two are the same clouds.
- `nebulaSparseness` low fills the sky with clouds and narrow dark gaps, high leaves a few wisps.
  `nebulaWarp` 0 leaves round blotches, 5 ribbons, 15 thin folded loops;
  `nebulaGrain` near 1 shows the square cells the noise is built on.
- At a low sparseness most of the sky is thick, so raise `nebulaCoreFrom` with it, or the core colour
  washes over everything.
- It adds light, so a dark background (`backgroundR`..`backgroundB`) deepens the gaps between the clouds.
- It lies on the sky's sphere and turns rigidly with the camera.
  Its drift runs through space: `nebulaDriftFollow` 1 keeps it the same way on the screen wherever the
  camera looks. A change of the drift or the follow along a track moves the clouds on from where they are.
- `nebulaDetail` 1 gives soft blobs and high values fine filaments, each layer more of the sky's work; a
  high `nebulaRoughness` makes those filaments ragged and bright. Detail fades its last layer in, so it
  moves smoothly along a track, and `nebulaSparseness` keeps its level at any count. `nebulaCurlSize`
  higher curls the clouds in tighter twists, and `nebulaWarp` sets how hard.

### The cosmic web

Gate: `cosmicWeb` and `skyLight` above 0. It is drawn flat round the sky's centre, under the
grid, in 2D only.

| What it changes | Keys |
|---|---|
| How bright (0 is off) and its colour | `cosmicWeb`, `cosmicWebColor` |
| The scale of the whole web: one void's width, % of the short side | `cosmicWebCell` |
| How thick its filaments are, as a share of a void | `cosmicWebWidth` |
| Its galaxies: how many places across a void, each one's width as a share of the gap | `cosmicWebGalaxies`, `cosmicWebSize` |
| A clear middle for a map laid over it, % of the short side | `cosmicWebHole` |
| How many of its galaxy places are filled; how dense its clusters and its voids are; the superclusters' size in voids and how far they set rich filaments apart from bare ones | `cosmicWebFill`, `cosmicWebClusters`, `cosmicWebVoids`, `cosmicWebSuper`, `cosmicWebSuperContrast` |

- A void is a cell of a Voronoi foam, its galaxies thickest on the walls and where three cells meet, a
  foam `cosmicWebSuper` times larger over it (3.1) making rich and bare superclusters, by
  `cosmicWebSuperContrast` (0 makes every filament alike). `cosmicWebFill` is the share of galaxy places
  that hold a galaxy, `cosmicWebClusters` the weight of the knots where three voids meet and
  `cosmicWebVoids` the few galaxies inside the voids. A pull back over orders of magnitude
  drives `cosmicWebCell` as a void's real width over the frame's (about 50 Mpc, times 100): the galaxies
  shrink with the web and its light per area stays the same at every scale.
- Once a galaxy's place is a few pixels apart the points merge into their shared light, and once a void is
  10 to 3 pixels across the whole web becomes an even glow: the universe the same everywhere.
- `cosmicWebHole` fades the web from its radius to 60% of it, so real galaxies (a catalogue map drawn as a
  film's image) can stand in the middle and the web go on round them; drive it at the map's reach over the
  frame, as a film's powers does.

### The primordial plasma

Gate: `plasma` and `skyLight` above 0. Drawn flat round the sky's centre, as the cosmic web is,
in 2D only.

| What it changes | Keys |
|---|---|
| How bright (0 is off) | `plasma` |
| Where its wall stands, the surface of last scattering, % of the short side (0 fills the frame) | `plasmaRadius` |
| How far past the wall it is hottest, % of the short side | `plasmaDepth` |
| Its colours at the wall and where it is hottest | `plasmaColor`, `plasmaHotColor` |
| Its mottles: size, share of its light, how fast they change | `plasmaGrain`, `plasmaMottle`, `plasmaBoil` |
| Its light at the wall, as a share of its light where it is hottest | `plasmaWall` |

- Looking further is looking further back: past the cosmic web's galaxies lies the wall where the young
  universe's light was let go (the microwave background, 45.7 billion light years today) and, past it, ever
  hotter plasma out to the Big Bang's horizon (46.5 billion), so the frame beyond the observable universe is
  never dark. A pull back drives `plasmaRadius` as 45.7 billion light years over the frame's height, times
  100, and `plasmaDepth` as the 0.8 billion between the two.
- Going back in time the wall closes in on us: at 380 000 years the whole universe is plasma (`plasmaRadius`
  0), and hotter before; warm `plasmaColor` and `plasmaHotColor` from an orange 3000 K through white to blue,
  `films/scale/clips/02_back.js` does it.

## 11. Where the black hole is, and the camera

Gate: `threeD` on for every 3D key (the circle, the head, the moves, the roll, the column's ends, the front
layers); `cameraZoom` above 1 for a pan (`cameraX`, `cameraY`, `cameraPair`), and a second hole for
`cameraPair`.

| What | Keys |
|---|---|
| Where it rests, as shares of the frame | `blackHoleX`, `blackHoleY` |
| Whether it follows the cursor, and how stiffly it moves to where it is sent | `blackHoleFollowing`, `followFrequency` |
| How it stops there: swinging past and ringing back (below 1), without overshoot (1), creeping up (above) | `followDamping` |
| Magnification around the hole | `cameraZoom` |
| Where a zoomed-in camera looks: radii right of the hole and above it | `cameraX`, `cameraY` |
| Which of two holes it looks at: -1 the main one, 0 their centre, 1 the second | `cameraPair` |
| The field as a volume, seen from around the hole | `threeD` |
| Where the 3D camera stands: around the hole, above or below it, and how fast it circles on its own | `cameraYaw`, `cameraPitch`, `cameraSpin` |
| The 3D camera off its circle: its roll, its head turned right and up from the hole, and its move right, up and in, in radii | `cameraRoll`, `cameraLookYaw`, `cameraLookPitch`, `cameraMoveRight`, `cameraMoveUp`, `cameraMoveIn` |
| A hand on the 3D camera: the degrees it sways, and how far it leans into a swing round the hole | `cameraFloat`, `cameraBank` |
| That hand's pace; how late the lean follows a swing (seconds) and the fastest swing it leans into (degrees a second) | `cameraFloatRate`, `cameraBankLag`, `cameraBankMax` |
| How much of the 3D column fades at each of its ends, as a share of `farZ` | `threeDEndFade` |
| The nearest point the 3D camera circles, as a share of `farZ` | `threeDNearest` |
| What counts as a cut of the camera, where the trails start afresh: a zoom, a move of the picture and, in 3D, a turn, each in one frame | `cameraCutZoom`, `cameraCutShift`, `cameraCutTurn` |
| What stands in front of the holes, and matter near a hole drawn where its rays show it (the subsection below) | `threeDImage`, `threeDImageReach`, `threeDFrontDepth`, `threeDFrontCurve`, `threeDFrontReach`, `threeDFrontReachBare`, `threeDFrontLetGo`, `threeDFrontWaves` |

The camera's rules (the craft of a slow push and of keeping the hole off the frame's edge: films.md, "The
camera"):

- Setting a position anchors the hole. A film has no cursor: the hole rests at its position and tracks
  move it through the same spring, so a low `followFrequency` makes it heavy and late.
- A blast punches `cameraZoom` in for an instant (`cameraKick`, section 13); the two multiply.
- The zoom redraws the scene: particles, traces, the ring and the grids stay sharp at any zoom, and while
  the zoom changes the trails streak as a moving camera's would. The title and a blast's dust are the
  two things that soften when magnified. It magnifies a stroke's width with the rest, a longer lens and
  not a nearer camera: at `cameraZoom` 4.5 every stroke is 4.5 times as wide and a disc close up is one
  pale mass. A close 3D shot whose strokes stay as thin as they are from there is `cameraMoveIn`.
- The zoom goes no lower than the whole picture: for a wider sky, use the 3D camera's moves.
- A pan works inside a zoom: the camera is a window into the picture the scene draws, the zoom its size,
  the pan where it looks, and it stops at the picture's edge. Its reach each way is (1 - 1 / zoom) / 2 of
  the frame: a quarter at 2, nothing at 1. To move the picture at a zoom of 1, move the hole (`blackHoleX`,
  `blackHoleY`). The pan is the same with 3D on and off: `cameraX` and `cameraY` move nothing there
  either while the zoom is 1.
- In 3D a position is a place in the scene: where the camera on its circle, with no roll and no move, sees
  the hole at that share of the frame. The camera's own keys then see that place as they see everything:
  `cameraMoveIn` magnifies its offset from the middle, so a hole set low leaves the frame as the camera
  closes in, and `cameraRoll` turns it with the picture (in a 16:9 frame under a roll of 90 the hole stands
  at x = 0.5 + (`blackHoleY` - 0.5) × 9 / 16 and y = 0.5 - (`blackHoleX` - 0.5) × 16 / 9; under -90 both
  signs turn). For a hole off the middle in a close shot turn the camera's head, which holds at any
  distance: the tangent of its angle is the offset in pixels over half the frame's long side, so in a 16:9
  frame `cameraLookPitch` 18 stands the hole at 0.79 of the height and 21 at 0.84.
- The point the camera looks at stands where the hole would: `cameraX` 3 puts the place 3 radii right of
  the hole there. In a pair the zoom holds the common centre still; `cameraPair` 1 holds the second hole
  still and follows it round its orbit, -1 the main one, and a track from -1 to 1 pans from one to the
  other. Labels and graphics that ride on the scene follow the camera.
- Cuts: a change bigger than `cameraCutZoom` (zoom), `cameraCutShift` (the picture's move, in pixels at the
  hole) or `cameraCutTurn` (a 3D turn, roll or head) in one frame is a cut, and the trails start afresh;
  below them the trails streak. A pan or a 3D move is a track like any other: ease it for a glide, give it
  the hold ease for a cut. Raised to their tops the thresholds never cut, and a jump smears every particle
  across the frame, a whip pan; at 0 any move starts the trails afresh and nothing streaks.
- `threeD` is another law of gravity, not only another view: section 3, "Flat and 3D are two laws", and
  section 4, the horizon a sphere, so fewer particles fall in. A blast that bears the field (`blastBirth`), too, reveals it in a
  sphere that grows from the blast.
- The camera distance: the 3D camera circles the point at `blackHoleDepth` on the line of flight, half the
  frame's long side over the shadow's radius away: about 11 radii at the default size in a wide or a
  vertical frame, about 6 in a square one, nearer for a larger hole. `cameraMoveIn` near that distance is
  at the shadow; past it the hole is behind the camera and its shadow, lens, ring and orbits are not drawn
  while the particles fly on.
- `cameraYaw` 0 looks along the flight and draws what 3D off draws; 90 sees the column flow past the
  hole from the side; 180 looks back up the stream. `cameraPitch` is degrees above (positive) or below.
  Flipping `threeD` cuts from the camera's place to rest or back; to swing instead, key the camera (and
  `gridTilt` with a sheet) to 0 before the switch, or from 0 after it. A full circle is `cameraYaw` keyed from -180 to 180, or `cameraSpin` in degrees
  a second. The point it circles is never nearer than `threeDNearest` of `farZ`: raised above
  `blackHoleDepth` it carries the hole, and the lattice with it, deeper into the column.
- From the side the field is a column with two ends, where particles are born and leave; `threeDEndFade`
  fades both (0 cuts them hard).
- What turns with the camera: the field, the orbits, the flows, the second hole and its waves, and the sky,
  which stands still in the scene round the camera (stars and nebula on a sphere, the lensed grid on a
  box) and crosses the frame as a real sky does, faster at the edges; behind the camera is another sky than
  ahead. A hole without spin looks the same from every side. A spinning hole's axis stands in the scene
  (`spinTilt` and `spinAxis` as seen straight on), so as the camera circles, the shadow's flat side and
  the leaning rings turn with the view.
- The camera is never dead still and leans into its turns: `cameraFloat` (0.3° by default) sways its roll
  and head slowly, as a hand-held camera does, on the scene's own clock, so a film draws the same frames
  each time; `cameraBank` (0.08 by default) rolls it that many degrees for each degree a second it swings
  round the hole, smoothed over `cameraBankLag` (0.4 s). Both are added to the keys' own roll and head. 0 gives the locked-off
  tripod; raise `cameraFloat` to 1 for a nervous, close shot, `cameraBank` to 0.2 for a drone's swoop.
- In a film a camera key's default ease is a camera operator's (the circle, the head, the moves, the roll,
  `cameraZoom`, `cameraX`, `cameraY`, `cameraPair` and `gridTilt`): a move starts and lands with no jolt, and
  moves of one key that follow each other the same way flow through the key between them; the camera rests
  only where it holds or turns back. A path that uses it: films.md, "The camera".
- The circle is where the camera starts; six keys take it anywhere from there, all at 0 the circle alone.
  `cameraRoll` turns the whole picture about the middle of the screen, the ring's bright side (`ringSide`)
  with it; the circle and the head move `ringSide` and `ringDoppler` only through `ringSpinFollow`.
  `cameraLookYaw` and `cameraLookPitch` turn the camera's head: the hole slides off centre, so a shot can
  open on empty space and swing onto the hole, or let the hole cross the frame. `cameraMoveRight`,
  `cameraMoveUp` and `cameraMoveIn` move the camera itself, in radii of the hole at its full size: near
  particles slide past faster than far ones (parallax, which no pan or zoom gives), and a move in is a real
  approach, which brings the lens's camera nearer too. A fly-by is `cameraMoveRight`
  held at a few radii while `cameraMoveIn` runs from below 0 to past the camera distance, with
  `cameraLookYaw` turning to keep the hole in frame; it turns up to 180, so once the camera has passed the
  hole it looks back at it, shadow, lens and all.

The sheet seen by the 3D camera. In 3D the scene's camera sees the sheet where section 9 lays it; the
circle, the head, the moves and the roll all act on it, with the parallax of its near and far parts, and
switching `threeD` on cuts from its view with 3D off, tilted by `gridTilt`, to where it lies. What
each place of the camera shows:

- Straight on (`cameraYaw` 0, `cameraPitch` 0): the sheet face on, rings round the shadow, the well going
  straight away; `gridTilt` 0 with 3D off.
- The familiar view, the well hanging down the screen into the shadow, seen into its mouth: `cameraPitch`
  -20 to -50 at `cameraYaw` 0. A positive pitch sees the same well rising up the screen to the hole, which
  a viewer reads as a mound with the hole on top; a yaw turns the well sideways the same way.
- Once the camera is less than the well's depth back along the flight (a steep pitch or yaw: past about 57° at
  `gridDepth` 2.4, 74° at 1.2, sooner with both), it has passed through the sheet to the hole's side and sees
  the well from outside. `cameraPitch` -89 is the textbook's cut: the sheet edge on, a line across the
  frame, and the funnel hanging from it down to the hole.
- From behind (`cameraYaw` 180) the far side: the funnel's outside, its tip toward the camera with the hole
  on it and the flat sheet beyond.
- Where the camera looks into the funnel, its near wall passes in front of the lower part of the shadow
  (the subsection below).
- A second hole's well stands where that hole's place falls on the plane, so a pair tilted out of the
  equator dents the sheet under each hole, and that well's bottom stays off its hole.
- A move through the sheet passes it: what lies behind the camera or nearer than its nearest is cut, as a
  stroke is.

### What stands in front of the holes, and matter where the rays show it

Gate: something nearer the camera than a hole, with 3D on or off; for the image, `lensingEnabled` on and
matter within `threeDImageReach` of a hole.

- Whatever lies between the camera and a hole (a particle, a star's trace, a flow, a line of the
  lattice or the sheet) is drawn over the shadow, the lens and the ring; what lies far beyond is seen
  through the lens, as sky is. So a camera circled to the side sees the column pass in front of the
  hole on its near side and behind it on its far side, and a fly-by sees the particles it passes cross
  the shadow. A particle that changes side leaves its trail where it was drawn.
- `threeDImage` (Ray Image, 1 the real thing) draws matter near a hole at its primary image, the place the
  hole's rays show it: the far side of a disc arched over the shadow and never inside its edge, what stands
  beside the hole half a Schwarzschild radius farther out, what stands in front left where it is. It is the
  particles', the flows' and the orbiting stars' traces' counterpart of `flowTrace`: a thin ring of matter
  in orbit 4 radii out (`fieldOrbit` 1, `fieldOrbitRadius` 4, `fieldOrbitSpread` 0), seen 10° above its
  plane, stands within 0.03 radii of the traced disc's over the shadow: the lens's camera is the 3D camera. At 0
  matter is
  drawn at its straight projection, in front unbent and behind through the lens as if it were sky: a disc's
  far side is then thrown out to the sky's Einstein ring, far too high. A track from 0 to 1 lifts the far
  side into place.
- `threeDImageReach` is how far from a hole, in its radii by the true distance, matter is drawn so: 6
  holds a disc and what falls into it. Past it the matter is let go over `threeDFrontLetGo` times the reach.
  Only the primary image is drawn: the second image, the thin arc under the shadow that the traced disc
  shows, is not, and matter beyond the reach behind the hole is the lens's, which shows it twice.
- Not moved by the rays: what a Shape holds (it is laid on the screen), what lives on the sheet and the
  lattice (diagrams).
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

### Bloom: the camera's halo

Gate: `bloom` above 0 and something in the frame brighter than `bloomThreshold`.

| What it sets | Keys |
|---|---|
| How bright the halo is, what is bright enough to glow, how far the halo spreads | `bloom`, `bloomThreshold`, `bloomReach` |
| The threshold's soft edge, the light of the wide halo against the narrow, its tint | `bloomKnee`, `bloomTail`, `bloomColor` |

- The bloom acts on the finished frame as it is shown, the sheet over it included, after the grain and
  the vignette: whatever is bright there glows, whichever law drew it (the ring, a traced disc, the
  sheet's lit throat, bright strokes, the title). It is a camera's look, not a law of the scene, so it
  bends with nothing and stands in front of the holes and behind them alike.
- The frame stops at full, so only the light between `bloomThreshold` and full feeds the halo, and a line
  a pixel or two wide spreads it thin: the ring and the sheet's lines show a halo from `bloom` 3 and glow
  at 6 with `bloomThreshold` 0.3. A dense field of bright strokes blooms far sooner, and a strong bloom over
  it lifts the faint streaks into a haze: keep `bloom` low or `bloomThreshold` high on a full field.
- `bloomReach` is a share of the frame's height, so a 720p tracer and the 1080p film bloom alike.
  `bloomTail` at 1 gives a long skirt round a bright thing, at 0.5 a tight glow; `bloom` keeps the halo's
  brightness as both move.
- `bloomColor` multiplies the halo: white keeps each thing's own colour in its glow. The letterbox's bars
  stay black.

### The grade: the light and colour of the whole frame

Gate: any of its settings off its neutral value (`gradeExposure` 0, `gradeContrast` 1, `gradeSaturation` 1,
`gradeTemperature` 6500, `gradeTint` white, `gradeShadows` black). With all of them neutral the frame is
left as it is and takes no pass.

| What it sets | Keys |
|---|---|
| How much light the frame holds, how far apart its dark and its light stand | `gradeExposure`, `gradeContrast` |
| How much of its colour it keeps, the white it stands under | `gradeSaturation`, `gradeTemperature` |
| The colour its light is multiplied by, the colour its black is lifted to | `gradeTint`, `gradeShadows` |
| The level `gradeContrast` leaves in place | `gradePivot` |

- A said look, and the film's rather than a law's: the last thing done to the frame, after the sheet and
  the bloom, so it bends with nothing and treats every law's light alike. A film's captions, shapes and
  fade lie over it and are not graded: words keep the colours they were given.
- One look for a film, or one for each place it goes: the tracer's frames (a warm-up of 6 s, the default
  scene with `nebula` 0.7) read as the picture in black and white at `gradeSaturation` 0; the orange of a
  cool star's light at `gradeTemperature` 3000 and the cold of empty space at 12000 (6500 is daylight and
  changes nothing); a firmer, darker frame at `gradeContrast` 1.4; a frame lifted out of the dark at
  `gradeExposure` 1.5; the two-colour look of a feature film at `gradeShadows` #061420 under `gradeTint`
  #ffd9b0. Each moves on a track, so a shot drains of colour or warms as the camera nears a star.
- `gradeExposure` is a camera's exposure, in stops: it works on the light as it stood before the film's
  knee (`filmKnee`) and the knee is done again after it, so the bright end rolls off and nothing is cut to a
  flat white. A film's fade is still the way to black, since it covers the frame under the captions.
- `gradeContrast` turns the frame about `gradePivot`, 46% by default, a screen's middle grey. A space frame
  is mostly darker than that, so above 1 the faint stars, the thin trails and the nebula sink first: lower
  `gradePivot` toward 15% to brighten them instead, or give the light back with `gradeExposure`.
- `gradeTint` only takes light away (white leaves the frame alone), and `gradeShadows` lifts the hole's
  shadow with the sky: keep it very dark, or the shadow reads as grey. The letterbox's bars stay black.
- A calm film is told of a step of `gradeExposure` or `gradeContrast`, as of any step of the frame's light.
- Bands. A slow dark gradient (a nebula with `nebulaGrain` 0, the wide skirt of a glow, the vignette, a sky
  that `gradeShadows` lifted) lies on a few 8-bit levels and shows as contours, and the video's encoder
  draws them whatever the page does: it smooths away any noise under about two levels, a dither included.
  What breaks them in the video is grain the encoder keeps: `filmGrain` 0.04. Measured
  at 1080p and quality high on a nebula without grain under a vignette, by the share of the gradient's
  pixels that lie in runs of 12 px and more of one value in a frame of the mp4: 0.74 with no grain, 0.73
  at 0.01, 0.66 at 0.02, 0.02 at 0.04, where the still picture costs 20 Mbit/s in place of 0.2. Judge it
  in a frame of the render, never in a still, which is a JPEG and smooths the same noise.

## 12. The page only

`frameRateCap`, `fpsCounter` and `scrollSpeedStep` belong to a device or to a hand on the wheel. They act
on the live page alone, and the first two are in no preset.

## 13. A supernova at the hole: the blast on its clock

Gate: `blast` above 0, the Blast Clock: seconds since a star exploded where the black hole stands (0 is no
explosion), or `star` above 0 for the star before it. Nothing here plays by itself: the frame is read off
the clock, so a film moves it along a track and the Settings panel scrubs it. Each part has a strength of
its own and is not drawn at 0. With `blastBirth` 1 the field is born behind the matter front: at `blast` 0
there is then no field at all.

A said look: the same clock and the same knobs give the same frame, so a tracer is one still with `blast`
set (0.5 for the fronts in mid-frame) and a warm-up of 0. The page's own opening is the film
`films/opening/opening.json`: the star, the blast, a hole that forms and rings, a title the hole takes,
every part a track, and a tested start for any of them.

| What it changes | Keys |
|---|---|
| The clock, and the star before it | `blast`, `star` |
| The star: its glow at its brightest, its size and growth, how it brightens | `starPeakGlow`, `starRadiusStart`, `starRadiusGrowth`, `starChargeEase`, `colorFlash` |
| The glare in the camera: its rise, peak and decline, its size, how far the exposure dips | `glareRise`, `glarePeak`, `glareDecay`, `glareRadius`, `exposureDip` |
| The light front: how many times as long as light it takes (1 the real thing), where the blast's push is spent, its brightness and fade, its width, how much it needs dust to show | `lightCrossTime`, `lightReach`, `lightPower`, `lightPowerDecay`, `lightWidth`, `lightDustContrast`, `colorLight` |
| The echo the light leaves on the dust | `echoPower`, `echoPowerDecay`, `echoDecay`, `echoFloor`, `echoHoldThin`, `echoHoldThick`, `echoSwell`, `echoSwellMin`, `echoReach`, `echoTintEase`, `colorDust` |
| The dust: where its sheet lies, its size and coverage, what the matter front and the blast do to it | `dustDepth`, `dustScale`, `dustThreshold`, `dustShock`, `dustShockOffset`, `dustShockSharpness`, `dustShockTint`, `dustBlow`, `dustBlowTime`, `dustDrift`, `dustDriftAngle`, `dustSweep` |
| The dust's clouds: the noise they are made of | `dustLayers`, `dustFineness`, `dustRoughness`, `dustWarp`, `dustWarpScale`, `dustEdge`, `dustContrast`, `dustGrain`, `dustGrainSize` |
| The matter front: its speed as a share of light's, how it bends what is under it, the burst of flight speed behind it, whether it bears the field | `matterSpeed`, `waveRefraction`, `waveWidth`, `burstPeak`, `burstCurve`, `blastBirth`, `revealFeather` |
| The core left behind: when it starts to dim, how it reddens, its size | `remnantAt`, `remnantDecay`, `redshiftDuration`, `remnantRadius`, `remnantEmberAt`, `remnantWhiteness`, `remnantDeep`, `remnantDim`, `colorEmber` |
| The camera's jolt: a punch of zoom and a shake | `cameraKick`, `cameraKickDecay`, `shakeAmount`, `shakeDecay`, `shakeRate`, `shakeSecond`, `shakeSecondRate`, `shakeVertical` |
| What forms with it, each a share of the thing as set: the shadow, the lens, the ring, the sky's light | `blackHoleFormed`, `lensingFormed`, `ringFormed`, `skyLight` |
| How the background stars flare as the light front passes them | `starFlare`, `starFlareDecay` |

- The clock is a track: `blast` from 0 at the film's second 2 to 30 at its second 32, linear, runs it at a
  second a second; a track that covers fewer seconds of the clock is slow motion, one that runs down plays
  the fronts back in, and a hold key back to 0 ends the blast. In a script `blast` is also the word
  that writes that track, with the star before it. The film's own pace of time slows the field, never a clock:
  a slow-motion blast slows both.
- `lightCrossTime` paces the blast alone, as a multiple of the time light takes: at 1, the real thing, the
  light front runs at the world's speed of light, the one the field, the stars and the waves keep time by
  (1.2 short sides a second, the world's light that measure() gives in pixels); at 4 it takes four times
  as long, a blast in slow motion. The matter front moves at `matterSpeed` of it, so one key sets the pace
  of the whole explosion. `lightReach` sets no speed: it is where the matter's push is spent (its bending,
  the shock on the dust, the flight's burst), a multiple of the distance to the farthest corner.
- The dust is a sheet square to the line of sight, `dustDepth` radii from the blast toward the camera (0 the
  blast's plane, below 0 behind it), and the front and the echo show it lit when the camera would see it:
  a grain is lit when the blast's light gets there and seen once its own light has come back along its
  path, bent by the lens when it is on (the light echo, docs/scene.md). The camera stands 11 radii from the
  default hole, so dust in the blast's plane lights as a ring that slows toward the frame's edge; dust in
  front of the blast lights at once and its ring outruns light; dust behind it stays dark until light has
  gone twice its depth, then shows as a ring round the shadow, the dust straight behind the hole. A sheet
  far behind (-40 and more) is seen late, so the clock runs long for it. The front's and the echo's fades
  count the front's run to the grain, so a late grain is no dimmer for being seen late. With a second hole
  the blast stands between the two and the dust is read on the lensed sky with no delay.
- The blast happens where the hole stands: `blackHoleX` and `blackHoleY` place it. `fieldAtHole` 1 has
  the field fly out of that place too, which a blast that bears the field wants.
- A hole that forms is three tracks from 0 to 1: `blackHoleFormed` (the shadow, the horizon and
  everything measured in its radii), `lensingFormed` and `ringFormed`. `skyLight` is the whole sky's light
  at once (the stars, the nebula, the web, the plasma): a track fades it whatever it is made of.
- `remnantAt` counts in seconds of the clock, as every time here does.
- The five colours (`colorFlash`, `colorLight`, `colorDust`, `colorEmber` and the title's) take a hex
  string and move along tracks, channel by channel.
- The dust's clouds keep their coverage at any count of layers, so `dustThreshold` keeps its meaning: one
  layer and no curl is soft blotches, six layers with a high roughness grit, a high curl streams.
  `dustEdge` sets how softly a cloud rises out of nothing (0.03 cuts it out hard), `dustContrast` how far
  its thick parts outshine its thin ones, `dustGrain` and `dustGrainSize` the fine grain over it. Behind
  the matter front `dustSweep` has cleared the dust, so a negative `dustShockOffset` shows little.
- `shakeSecond` 0 is a clean buzz, 2 a lurch with a buzz on it; `shakeVertical` 0 a sway.
- A calm film is told of a clock above 0: a star exploding flashes and shakes the frame.

## 14. The ringdown: a struck horizon on its clock

Gate: `ringing` above 0, the Ringdown Clock: seconds since the horizon was struck (0 is a quiet hole), and
a shadow to wobble (`blackHoleSize` and `blackHoleFormed` above 0). `ringdownAmplitude` above 0 for the
wobble and the wave it carries, which the sheet draws (`gridSheet`, `gridWaveLift`), a lit ring for
`ringFlicker`. A said look: one still with `ringing` set.

| What it changes | Keys |
|---|---|
| The clock | `ringing` |
| The wobble: how far the shadow squashes, its pitch and its length × the hole's own | `ringdownAmplitude`, `ringdownPitch`, `ringdownLength` |
| How much the photon ring flickers with it | `ringFlicker` |

- The clock is a track like the blast's (`ringing` from 0 to 12 over 12 seconds, linear); in a script the word
  `ringdown` writes it. The wave leaves the hole when the clock starts and crosses the frame at the
  world's speed of light, 10 radii of the default hole in two thirds of a second, as a blast's light front
  at `lightCrossTime` 1 does, so the clock runs for as long as the wave should be seen.
- The pitch and length are multiples of what the struck hole itself does, so a bigger hole rings lower and
  longer by itself, and a spinning one in its own tones. Without spin the oval stands still and squashes one
  way and then the other. A spinning hole rings in five tones about its axis (`blackHoleSpin`, `spinTilt`,
  `spinAxis`): struck in its equator (the axis toward the camera, `spinTilt` 0, with Lone Ring Tilt 0)
  the oval turns with the hole as it fades, its tone turning with the spin ringing higher and longer than
  the one against it, which dies sooner; struck with the axis in the ring's plane it swings and turns by
  turns. A merger rings by its own clock, turning (section 8).
- `ringdownAmplitude` ends at 0.1: the oval is drawn to first order, which holds to 1% of the radius there.
- A wave comes from something that moved: start the clock where a hole has just formed
  (`blackHoleFormed` reaching 1), and let a ripple in a film come from a pair closing in (section 8).
- A hole alone rings in the plane `loneTilt` and `loneNode` set (section 8).
- A calm film is told of the clock above 0: it wobbles the shadow and flickers the ring.

## 15. The title

Gate: `title` above 0 with `titleLeave` below 1, and words in `titleText`. Lit by the light front (the
default of `titleEntrance`) the words stand as dark dust and show only where a blast's light front has
passed, so `blast` runs with it; the other three ways need no blast.

| What it changes | Keys |
|---|---|
| The words, their face and capitals | `titleText`, `titleFont`, `titleUppercase` |
| How far it has arrived and left, and the ways it does | `title`, `titleLeave`, `titleEntrance`, `titleExit` |
| Its type: its place, size, weight and spacing, its lines | `titleOffset`, `titleSize`, `titleWeight`, `titleTracking`, `titleLineHeight`, `titleMaxWidth`, `titleMargin`, `colorTitle` |
| Its light: glow, the flash the light front leaves and its cooling, the dust it is made of, a push-in, the halo and its streak, a fringe | `titleGlow`, `titleFlash`, `titleCooling`, `titleDust`, `titleDustSize`, `titleDustClumps`, `titleDustLow`, `titleDustHigh`, `titlePush`, `titleHalo`, `titleHaloRadius`, `titleStreak`, `titleFringe` |
| Arriving: the oversize a fade settles from and its curve, the curve of gathering, when it is lit | `titleInOversize`, `titleInEase`, `titleRiseEase`, `titleRiseLitBy` |
| Leaving past the camera or by fading | `titleFlyGrowth`, `titleFlyEase`, `titleFlyFadeAt`, `titleOutGrowth`, `titleOutEase` |
| The fall into the hole: the grain it breaks into, its pace, how the hole's pull draws it | `titleGrain`, `titleFallEase`, `titleFallFadeAt`, `titleDrift`, `titleTidal`, `titleSwirl`, `titleSpiral`, `titleSpread`, `titleStream`, `titleOrder`, `titlePullLimit`, `titleSpeckSize`, `titleCurrentSize`, `titleCurrentContrast`, `titleBeyondSpeed`, `titleWink`, `titleOrderReach`, `titleCaptureEdge`, `titleReachFade`, `titleSpiralRadius`, `titleSpiralMin`, `titleSpiralMax` |
| The fall's light: trails, heat, redshift | `titleTrail`, `titleTrailCopies`, `titleTrailLag`, `titleHeat`, `titleRedshift` |
| Burning away | `titleBurnGrain`, `titleBurnFine`, `titleBurnEnds`, `titleBurnRim`, `titleBurnRimWidth`, `titleBurnMix`, `titleBurnEdge` |

- `title` is how far the title has arrived in the way `titleEntrance` sets, `titleLeave` how far it has
  left in the way `titleExit` sets. A film moves the first from 0 to 1, then the second from 0 to 1, and
  sets both back to 0 before the next title; in a script the word `title` writes all of it:
  the words, their seconds, the two ways.
- `titleEntrance`, `titleExit` and `titleFont` are choices and `titleUppercase` is 0 or 1: each is set by
  its number or by an option's name (describe lists them) and switches at a key's second along a track.
- The words are drawn when they are set: at the film's start and at each key of `titleText`. What they are
  drawn from (`titleFont`, `titleUppercase`, `titleSize`, `titleMaxWidth`, `titleLineHeight`,
  `titleWeight`, `titleTracking`, `titleHalo`, `titleHaloRadius`, `titleStreak`) is read at those seconds
  alone: give it a hold key where the words change, and the film is told when a track on one would move
  nothing. `titleMargin` is read every frame.
- `titleSize` is the longest line as a share of the frame's width, so short words stand tall. `titlePush`
  draws the title larger by a share; a track on it from 0 pushes in on the words over their life.
- The falling title follows `gravityStrength` and `orbitalStrength`, up to `titlePullLimit`: at
  `orbitalStrength` 0, the default, its dust falls straight in and `titleSwirl` does nothing. The titleBurn
  keys shape the Burns away exit alone.
- A key that ends in Ease is the power of a curve, 1 an even pace (`starChargeEase`, and one for each way
  a title moves: `titleInEase`, `titleRiseEase`, `titleFlyEase`, `titleOutEase`, `titleFallEase`).
- The title is light behind the lens: the hole bends it like the sky.

## 16. The film look

Gate: each above 0: `letterbox`, `vignette`, `filmGrain`, `lensFringe`.

| What it changes | Keys |
|---|---|
| Bars at the top and bottom, dark corners, grain, a colour fringe towards the edges | `letterbox`, `vignette`, `filmGrain`, `lensFringe` |
| Where the corners darken, how the fringe spreads, where highlights roll off | `vignetteStart`, `vignetteEnd`, `lensFringeEase`, `filmKnee` |

- They are settings like any other: set them at a film's start for the whole film, or fade one in along a
  track.
- `filmKnee` rolls off the highlights of every frame, whatever the rest are.
- `lensFringeEase` high keeps the middle clean and fringes only the edges.

## 17. Presets, fonts, sizes, caption places

- Simulation presets: the reference ones, `Default`, `Nature`, `Schwarzschild`, `Kerr`, `White Hole`, and
  the scene presets below; preset.list() on the page names them all with a line each and what each sets, and
  the reference ones are defined in `src/store/preset_store.ts`.
  `Default` is the store's defaults. `Nature` is made from the specs: every slider whose real value describe
  gives as a number stands at it, and everything else as in `Default`, so it keeps the stand-ins and the
  picture's own measures (`.claude/skills/space-scene/scripts/audit.mjs` run with --nature lists what it changes
  and the stand-ins that still draw in it). `Schwarzschild` is `Nature` with `blackHoleSpin` 0, and `Kerr` `Nature` with
  `blackHoleSpin` 0.99 seen side-on (`spinTilt` 80, `spinAxis` 0). Their lens sees the hole from the scene's
  camera, as every lens does, and Follow Spin takes the ring's
  bright side from the spin, so `ringSide` does nothing. `White Hole` is `Schwarzschild` with `whiteHole` 1 (the shadow lit
  as its surface, `whiteHoleColor` its light), `gridHorizon` 0.8 with 12 `gridHorizonCells`, `gridSky` 0.5 (the
  sky's grid, bent round it), the field off and the outflow of section 4 (`flowC`).
- Scene presets, twenty-five more, each `Default` with one thing of the engine set up over it and the hole
  held at its place (`blackHoleFollowing` off); `src/lib/preset_scenes.ts` defines them, each under a
  comment that names the recipe or the film its numbers come from, and the Presets pane sets them under
  the headings given here. A scene is a law's starting point: describe with its name lists what it sets.
  They were written with no frame drawn (the file's head says so): sweep a scene's amounts at your
  framing before a film stands on it.
  - Matter: `Accretion Ring` (the ring that Inertia and Orbital Force close, section 3), `Gas Disc` (matter
    in orbit as a gas, with its heat), `Relativistic Jets` (a MAD's jets and the field's lines),
    `Tidal Disruption` (stars torn into the field), `Star Rosette` (the orbiting stars' precession),
    `Traced Disc` (`flowTrace`, the disc as light sees it), `Spiral Galaxy` (three flows, two of them arms).
  - Light: `Einstein Ring` (the lens over a nebula, the camera circling), `Photon Ring` (the ring close up,
    fed by infall), `Light Front` (a train of flashes and their photons, stopped at the hole), `Bent Light`
    (the traced path, the spin's axis and the drag's rings round a neutron star in its well), `Warp Flight`
    (a flight near light's speed, shifted and tinted).
  - Space: `Gravity Well` (matter on the sheet), `Curved Space` (the lensed grid, drawn in), `Space Lattice`
    (the lattice, circled), `Spinning Horizon` (the horizon grid on a spinning hole), `Hubble Flow`
    (`expansion` with no hole), `Observable Universe` (the cosmic web inside the plasma's wall).
  - Bodies: `Magnetar` (a neutron star, its caps and twisted loops), `Earth` (the planet at `planetMass`
    0), `Binary` (a pair that circles, its wave on the sheet), `Merger` (`companionInspiral`: the pair
    closes, merges and rings once, and stays one hole until another preset has been applied), `Supernova`
    (the blast stopped 1.6 s in, light crossing the frame in four).
  - Show: `Title Card` (the title, the film look and the grade), `Particle Figure` (a shape of the field).
- Title fonts: `unbounded`, `orbitron`, `geistMono`. The first and the last follow `titleWeight`.
- Caption fonts: the three above, `noto` (a plain text face for sentences and formulas) and `system` (the
  machine's own, so it differs between machines). Behind every bundled one stand faces with Greek,
  mathematics and the signs of the Sun and the planets.
- Ways a caption arrives: `letters`, `words`, `lines`.
- Film sizes: `1080p`, `720p`, `4k`, `vertical`, `square`.
- Caption places: `bottom`, `top`, `center`, and three that point a line at something in the scene: `hole`
  (the shadow's edge), `einstein` (the Einstein ring), `companion` (the second black hole).
