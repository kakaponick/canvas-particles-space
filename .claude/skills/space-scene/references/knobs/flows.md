# Flows: matter told where to go

A flow is a said look: whole in the first frame it is asked for, so a flow that comes in mid-film is its
brightness on a track. At `flowGravity` 0, the default, its clock alone sets its place (above 0 that share
of its path is gravity's), so gravity, inertia, the spin's drag, the horizon and the second hole leave it on
its path; only the lens and `gridRide` act on it. Its light is its brightness, shifted by `flowTraceDoppler`,
`flowTraceTint` and `flowTraceHeat` even at `flowTrace` 0: `lightEnergy`, `baseBrightness` and
`trailIntensity` are the field's.

| What | Keys |
|---|---|
| Brightness (0 off), count | `flowA`, `flowACount` |
| The band: where matter appears and leaves, its width | `flowAFrom`, `flowATo`, `flowASpread` |
| Pace: turn, seconds of a life, the path's law, the turn's falloff | `flowASwirl`, `flowALife`, `flowAFall`, `flowAFalloff` |
| Look | `flowATrail`, `flowASize`, `flowAColor` |
| Plane and height | `flowATilt`, `flowANode`, `flowAFace`, `flowAThick`, `flowAFlare`, `flowABell` |
| Arms | `flowAArms`, `flowAArmWidth`, `flowAArmPitch` |
| Round which hole of a pair; radii in metres | `flowAPair`, `flowAMetres` |
| Flow B, the same | `flowB`, `flowBCount`, `flowBFrom`, `flowBTo`, `flowBSpread`, `flowBSwirl`, `flowBLife`, `flowBTrail`, `flowBSize`, `flowBPair`, `flowBTilt`, `flowBNode`, `flowBThick`, `flowBFall`, `flowBFalloff`, `flowBFace`, `flowBFlare`, `flowBBell`, `flowBArms`, `flowBArmWidth`, `flowBArmPitch`, `flowBMetres`, `flowBColor` |
| Flow C | `flowC`, `flowCCount`, `flowCFrom`, `flowCTo`, `flowCSpread`, `flowCSwirl`, `flowCLife`, `flowCTrail`, `flowCSize`, `flowCPair`, `flowCTilt`, `flowCNode`, `flowCThick`, `flowCFall`, `flowCFalloff`, `flowCFace`, `flowCFlare`, `flowCBell`, `flowCArms`, `flowCArmWidth`, `flowCArmPitch`, `flowCMetres`, `flowCColor` |
| Shared: the pair's plane, the heights' draw, fades, the near camera, the seed | `flowPairPlane`, `flowLiftPower`, `flowPhaseSpread`, `flowLiftRenew`, `flowFadeIn`, `flowFadeOut`, `flowDimmest`, `flowTrailFade`, `flowNearFade`, `flowNearGone`, `flowSeed` |
| Shared: the ring it feeds, gravity's path and the disc's viscosity, the first arm | `flowRingFeed`, `flowRingFlicker`, `flowGravity`, `flowViscosity`, `flowArmTurn` |
| Shared: the traced disc | `flowTrace`, `flowTraceHide`, `flowTraceDoppler`, `flowTraceTint`, `flowTraceHeat`; its heat `discKelvin`, its brightness by the shift `particleBeam` |

- The two radii are the shape: `flowATo` equal to `flowAFrom` is a ring placed where it is asked (a
  disc with a wide `flowASpread`); below it a fall, below 1 into the shadow; above it an outflow.
  A fall with `flowASwirl` is a spiral tightening toward the hole.
- The lens shows a ring farther out than its radius and again, mirrored, inside the Einstein ring:
  `lensingEnabled` false draws it where it was set.
- A disc much wider than the hole is a small hole with a large `flowAFrom` and `flowASpread`: at the default
  `blackHoleSize` 8 the frame's sides are about 11 radii out, round the smallest hole (0.1) its corners
  about 1 020.
- `flowASwirl` is the turn at one radius whatever `flowAFalloff` says, so a falloff below Kepler's speeds up
  a flow lying far out: lower `flowASwirl` with it.
- `flowAFrom`, `flowATo` and `flowASpread` on a track zoom the flow only at `flowAFalloff` 0; above it the
  turn is counted from the first radius, so a changing radius swings every particle round at once. A flow
  in metres zooms with `frameMetres` and keeps every particle where it is.
- An outflow with `flowAFall` below 1 races through its outer part, its pace growing with distance:
  receding galaxies, Hubble's law. The field's flight reads as a ship at warp speed instead.
- `flowGravity` 1 is the field's own path: a flow that turns drifts in as a thin disc for hundreds of turns
  (fewer at a higher `flowViscosity` or a thicker `flowAThick`), its life that whole drift, so it reads as a
  steady disc whose matter creeps in and plunges inside the last stable circle; with `flowASwirl` 0 it is a
  straight fall from rest at infinity, timed by the pull. Round a spinning hole the circles, the last stable
  one and the plunge are Kerr's in the spin's equator: with `blackHoleSpin` high the disc reaches in to 0.62
  Schwarzschild radii going with the spin (4.5 against it), and a Swirl 0 fall is turned the way the hole spins.
- `flowALife` long on a ring is a steady ring, short a twinkle; `flowACount` adds and takes particles at once.
- A spiral galaxy is three flows where its stars are to be torn away (a small galaxy falling in); any other, its
  stars seen moving included, is `galaxy` (galaxy.md). The three: an old disc without arms and a long Life; young stars on 2 arms of pitch
  about 13, width 0.15, From equal to To, Falloff 1 (a flat rotation curve), a Life a small share of an
  orbit, so they light the arms and drift off them; a bulge turning as a wheel (Falloff 0).
- Seen from low over its plane a bulge of Flare 1 stands a box (a thick disc's heights grow with the radius
  and are added to each circle, not tipped with it), and a Flare below 0 throws a spike up its axis: Flare 0
  at Thickness 0.5 draws a flattened round body. A few hundred bulge stars let its light climb to its middle
  where a thousand or more lay one flat plate (600 at Trail 1.4, `films/too_fast`). A stroke's length reads as
  its star's speed only at one Trail for every flow the eye compares.
- A flow is drawn in lines that keep the brighter of two, so many particles in a narrow band merge into one
  flat band: for streaks, fewer and thinner. `flowDimmest` low gives a grain of bright and faint.
- `cameraPitch` -60 sees a disc from above its rim, the far side over the shadow; 60 its other face, the far
  side under. A flow wider than the camera's distance passes it: `flowNearFade` and `flowNearGone` lower let
  it sweep past in long strokes, a near gone far below 0.1 one stroke across the frame.
- Two flows at different tilts are two discs crossing at the hole. `flowAFlare` far from 1 on a wide band
  grows the far edge tall fast: lower `flowAThick` with it.
- `gridRide` lays the flows on the sheet, a ring round the well's mouth, a fall down its wall
  (craft/field.md, "On the sheet").
- A flow falling inside the horizon lights the photon ring (photon-ring.md): a dense, fast one fills it.
- Matter torn from one hole of a pair to the other is two flows, or the field (particles.md).
- `flowTrace`, the traced disc: the far side lifted into an arch over the shadow, the near side across its
  front, the underside an arc under it, the next picture a thin ring hugging it. It turns the way its
  brightest flow does, and flows turning the other way are shifted as if they turned with it. It lies over
  everything the lens shows, the ring's line too, under the 3D layer in front of the holes; a second hole's
  lens does not bend it, and `flowAThick` does not reach it. With spin and `orbitalSpinFollow` its equator
  turns to face the spin's axis. Round a spin it is seen along Kerr's rays, its gas on Kerr's circles,
  plunging inside the last stable orbit (radii: particles.md); under `flowTraceHeat` the gas there is black,
  Novikov and Thorne's disc being 0 at that orbit and hottest at 1.6 times its radius round no spin. Its
  framing: craft/field.md, "Flows: a look that is said".
