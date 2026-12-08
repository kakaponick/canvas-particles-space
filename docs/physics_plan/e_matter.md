# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. What is real already: the Schwarzschild geodesic's
term (`wellPull`, and the stars' pull), the far camera's clock (`ownClock`), Peters' law, the merged
hole's spin and tone. A package that changes the step's work a frame owes `bench.mjs passes` before and
after and its row in `docs/frame_cost.md`.

### E1. The defaults at nature's values

Sources: step 2.1 to 2.3, registry's table, light 3.3. The operator's answer to Q1 (08.12.2026): the
field's three, Inertia, Orbital Force and Gravity Reach, move together once the operator has seen the
Nature preset (`preset.apply('Nature')`). The rest of the table keeps its defaults: it is here for a later
answer.

| Key | Default | Nature |
|---|---|---|
| `gravityInertia` | 0 | 1 |
| `orbitalStrength` | 40 | 0 |
| `gravityReach` | 5 radii | no edge (200 is the slider's top) |
| `lensingAbsorption` | 0.25 | 0 |
| `lensingFromCamera` | 0 | 1 |
| `ringSpinFollow` | 0 | 1 |
| `fieldOrbitHeat`, `flowTraceHeat` | 0 | 1 |
| `flowGravity` | 0 | 1 |
| `companionInspiral` | 0 | 1 |
| `companionWaves` | 4.3 | 1 |
| `ringdownPitch`, `ringdownLength` | 0.28, 5.1 | 1, 1 |
| `particleBeam` | 3 | 4 (F1) |
| `fieldLinePace` | 0.02 | 1 |
| `threeDFrontWaves` | 0 | 1 |
| `planetMass` | 1, the hole's mass | 0, a planet's (E11 made the knob) |

- **Why it is more than a table.** At Inertia 0 the flight's matter takes a frame whole; at 1 it keeps its
  speed and takes up to `FIELD_STEPS` pieces for each 60 Hz frame, so the step's pass is measured. Inertia 1 with Orbital Force
  40 and Gravity Reach 5 is no scene: the three move together. Light Absorption subtracts light the lens
  only moves (`color - 0.5 * bend * u_absorption` in the composite).
- **What E3 and E3b measured there.** At the three's nature, matter born at rest is bound to the hole and
  falls through it on near-radial orbits, and the step's pieces now reach the end of every frame: a piece
  is bounded in the particle's own time and a frame takes 8 for each 60 Hz frame it is long, so
  `measure().field.rushed` reads 0 at 60 Hz and at frameScale 6 where it read 9.1% (docs/scene.md, "A step
  is a half kick, the move and a half kick"). Some 6% of the field stands dark 1.07 to 1.5 r_s in front of
  the hole, held there by the flight's slide: E2's.
- **Do.** The operator sees the scene at the new values first (`screen.mjs live`). Then the defaults, the
  hints that name them, `knobs.md`, the audit.
- **Done when.** `gravityInertia`, `orbitalStrength` and `gravityReach` stand at their `real` (C1), and
  the Default preset differs from Nature only in keys whose `real` is `'none'` or that the operator
  left.

### E2. The flight is part of a particle's velocity

Sources: step 2.4, bodies 2.14.

- **Now.** `stepSpace` slides a particle along z by `s_speed * s_frameScale * place.w` before the loop.
  The slide is no part of `momentum` (so of relativity's term), of `ownClock` or of the Doppler's `moving`.
  Base Speed reaches 300, about nine times the speed of light at 1080p (the audit's arithmetic), and one
  particle in a hundred flies up to a hundred times faster.
- **What it does at Nature (E3b, 08.12.2026).** With Far Clock 1 a particle near a horizon moves at the pace
  its clock allows, a tenth of light's speed at 1.1 r_s, and the slide moves it at the far camera's pace.
  On the camera's side of the hole the slide carries it out as fast as it falls, so it stands 1.07 to 1.5
  r_s from the hole while the pull adds to the speed it keeps: 1 529 of 24 000 particles within 2 r_s after
  30 s of Nature's field at 60 Hz, a fiftieth of the field at 100 c and more, dark by their shift. Gone
  once the slide is the speed a particle is born with.
- **Law.** Matter that passes a hole at v has that v in its angular momentum, its clock and its shift.
- **Target.** With Inertia 1 (E1) the flight is the speed a particle is born with, `drift.z`, and the
  slide is gone. While Inertia stays below 1 the slide stays and its velocity is added where the loop
  reads one. Base Speed's spec shows the speed as a share of `world.light` (D1).
- **Done when.** In `lab.mjs step` a particle flying straight at the camera at half the speed of
  light writes a shift of log2(sqrt(3)) = 0.79 doublings at Doppler 1 and Doppler Tint 1, within 2%.

### E4. Viscosity carries angular momentum

Sources: step 2.9, 2.10.

- **Now.** Viscosity (0.01 by default) multiplies the speed round the hole by `1 - viscosity * turned`,
  no lower than 0.5 a frame: the angular momentum is deleted. Collisions, which moves it outward and keeps
  its sum (`gasMeet`), is 0 by default. The heat a disc shines by is laid down (`discHeat`), not taken
  from what the gas loses.
- **Law.** A disc's viscosity is a torque between rings: the sum of L holds, the inner gas falls, the
  outer takes the momentum away, and the heat is what the shear dissipates.
- **Target.** Collisions is the disc's viscosity and stands above 0 by default; Viscosity is named a drag
  with `real: 0`. `discHeat` stays as what a steady thin disc radiates (F7 gives it its true form), and
  its section of `docs/scene.md` says it is that law and not a measure of the gas.
- **Done when.** `lab.mjs step` at the new defaults: the ring spreads both ways and its angular momentum
  holds within 0.1% over 3 000 steps.

### E5. The spin, for matter

Sources: step 2.8, bodies 2.3, light 2.7.

- **Now.** Light is traced through Kerr. Matter feels Schwarzschild's pull and a first-order turn
  (`spaceTurn`, held at r_s; the stars' gravitomagnetic term). The surface of no return, the last stable
  orbit (a bare 3 r_s in `magnetise`, `discHeat`, `lineRate`, `sheetBirth`) and the disc's inner edge do
  not know the spin.
- **Law.** With M = r_s / 2 and spin a: the horizon is M (1 + sqrt(1 - a^2)); the last stable orbit is
  M (3 + Z2 -/+ sqrt((3 - Z1)(3 + Z1 + 2 Z2))), Z1 = 1 + (1 - a^2)^(1/3) ((1 + a)^(1/3) + (1 - a)^(1/3)),
  Z2 = sqrt(3 a^2 + Z1^2) (Bardeen 1972): 1.16 r_s going with a spin of 0.9, 4.36 r_s going against.
- **Two steps, in this order.**
  1. The horizon of a spinning hole, M (1 + sqrt(1 - a^2)), in the surface of no return (B3), for the
     field, the stars and the flows.
  2. The pull and the last stable orbit together. Moving the bare 3 alone would make the heat reach where
     the matter cannot orbit. The stars first: 128 bodies in double precision on the main thread, checked
     by A2 (the orbit of 1.16 r_s holds at spin 0.9 and plunges at 0; the node of a tilted orbit turns at
     2 G J / (c^2 a^3 (1 - e^2)^(3/2))). Then the same law in the step, its pass measured. Whoever takes
     it chooses between the Kerr geodesic and a potential that keeps its orbits, and writes the choice
     into `docs/scene.md`.
- **Done when.** Step 1: a law of A2 for the horizon. Step 2: `measure()` shows matter in orbit living
  down to the spin's own last orbit, and `magnetise`, `discHeat`, `lineRate` and `sheetBirth` read one
  number for it.

### E6. The stars under the field's law

Sources: bodies 2.4, 2.5, 2.7; step 2.11.

- **Now.** `docs/scene.md`: "One law of gravity for the field and the stars". The stars' GM is a fixed 1/2:
  they do not feel Gravity, Pull Falloff or Relativity, and have Spin Drag where the field has Frame Drag.
  The second hole pulls a star by Newton alone, with no term of relativity, no spin and no share in Far
  Clock, though it dims the star's light. Capture, tides and escape are tested once a frame, after the
  substeps; inside r_s the pull is held, so a star that steps over the sphere comes out. Far Clock sets a
  substep's length from where it starts, so the leapfrog no longer runs backwards exactly, which its
  comment says it does. While a hole forms the field's mass grows with it and the stars' is whole.
- **Target.** One function gives a body's pull on a test mass, with the knobs, for either hole (G2 gives
  it its place). The tests run inside the substep loop. Far Clock's pace is taken at both ends of a
  substep, or the comment and the doc stop saying "backwards exactly".
- **Done when.** Laws of A2: a star round the second hole turns its orbit at Schwarzschild's rate for that
  hole's mass; a star aimed at the hole is taken at Black Hole Size 1%; there and back over 1 000 steps
  at Far Clock 1 returns within 1e-6 (it stands in `scripts/laws/stars.mjs`, waiting for E6: 0.0026 of
  a radius today).

### E7. A star is torn where its size and mass say

Sources: bodies 2.6, step 2.17.

- **Now.** `torn = r < tuning.tidal`: Tidal Radius is a free distance, 0 (never) by default. A torn star
  becomes Debris Share (10%) of the whole field, scattered by `0.05` of its distance and Debris Spread of
  its speed.
- **Law.** r_t = R (M_hole / M_star)^(1/3); the debris's energy is spread by about G M_hole R / r_t^2 each
  way, so half of it is bound and comes back.
- **Target.** Star Radius and Star Mass, in the main hole's r_s and mass. Tidal Radius is a multiple of
  r_t, 1 the real thing, and Debris Spread a multiple of that energy's spread. Debris Share stays a look:
  the particles are tracers.
- **Done when.** A law of A2 for r_t; in `measure()` the debris's energy has the half-width the law gives
  within 10%, and half of it is bound within 5%.

### E8. The pair loses what it radiates

Sources: bodies 2.2, 2.9, 2.10.

- **Now.** Inspiral is 0 by default while the waves are drawn at 4.3 times their strain. As the shadows
  overlap, `growth = 1 + size * merged`: the masses add whole. A lone hole rings at 0.28 of its real pitch
  for 5.1 times its real length. The chirp is held at Orbit Floor and meets the ringing with a jump of
  about 1.5 in pitch (the audit's arithmetic).
- **Law.** Two holes without spin radiate E / M = (1 - sqrt(8) / 3) v + 0.5436 v^2, v = m1 m2 / M^2: 4.8%
  for equal masses (Barausse, Morozova and Rezzolla 2012; read the fit in the paper before using it).
  Their kick is 175 km/s at most, under a pixel a second: left out, and said so in `companion.ts`.
- **Target.** The merged hole's mass, and so its size, is the sum less what was radiated. The defaults are
  E1's. The ringing's speed of light is D1's.
- **Done when.** A law of A2: the merged mass is (1 + q) (1 - E / M) within 0.1% for q of 1 and 0.25.

### E9. Expansion's redshift follows from Expansion

Sources: step 2.14.

- **Now.** `expanded` carries the flight's matter from the middle of the field at the rate Expansion;
  `stretched` reddens it by Far Redshift times its share of Field Depth, whatever Expansion is.
- **Law.** z = H d / c for a small z: H is Expansion, d the distance from the camera, c `world.light` (D1).
- **Target.** Far Redshift is a multiple of that z, 1 the real thing.
- **Done when.** In `lab.mjs step`, at Far Redshift 1, a particle d away writes a shift of -log2(1 + H d /
  c) doublings within 1%.

### E10. The blast and the flows keep what gravity keeps

Sources: bodies 2.11, 2.12.

- **Now.** A blast's matter front flies at Matter Speed, 0.4 c by default (a supernova's ejecta: 0.03 to
  0.1 c), and gives the field no push: it reveals it (`revealRadius`) and speeds the flight
  (`speedBoost`). The hole's mass appears as it forms. A flow falls as r^1.5 with no angular momentum
  while it turns at an orbit's rate; Gravity Pace, which ties its turn and its life to the hole's pull, is
  0 by default and skips a flow measured in metres.
- **Target.** The blast pushes the field outward within its front, a term of the kick (`force`), by a
  knob whose 1 is the front's own speed. A flow's path stays a closed form with no state, and its fall
  and its turn come from one L: a thin disc's drift, v_r = -alpha (H / R)^2 v_K, alpha a knob.
- **Done when.** A film of the blast: `measure()` shows the field's mean speed outward within the front
  above 0; a flow at Gravity Pace 1 turns at sqrt(GM / r^3) within 1% at three radii.
