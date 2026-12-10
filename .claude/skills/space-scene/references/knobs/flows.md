# Flows: matter told where to go

A flow is a said look: whole in the first frame it is asked for, so a flow that comes in mid-film is its
brightness on a track.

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
  precession, the plunge and matter torn between two holes are the field's (particles.md, "Matter in orbit").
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
  three-d.md gives, so a flow wider than that passes it: strokes nearer than `flowNearFade` of the hole's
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
  whole, a ring round the mouth of the well and a fall down its wall, from the first frame (craft/field.md, "On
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
  Its framing, NASA's picture: craft/field.md, "Flows: a look that is said".
