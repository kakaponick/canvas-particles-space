# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. What is real already: the Schwarzschild geodesic's
term (`wellPull`, and the stars' pull), the far camera's clock (`ownClock`), Peters' law, the merged
hole's spin and tone. A package that changes the step's work a frame owes `bench.mjs passes` before and
after and its row in `docs/frame_cost.md`.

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
- **Target.** The merged hole's mass, and so its size, is the sum less what was radiated. Its defaults
  (Inspiral, Waves, Wobble Pitch and Length) wait for the operator's word (Q1). The ringing's speed of light
  is D1's.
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
  (`speedBoost`), which since 09.12.2026 is the camera's and the holes' frame speeding up and slowing, a
  push along the line of flight for every particle and star, matter in orbit too (docs/scene.md, "A change
  of the flight pushes everything at once"). The hole's mass appears as it forms. A flow falls as r^1.5 with no angular momentum
  while it turns at an orbit's rate; Gravity Pace, which ties its turn and its life to the hole's pull, is
  0 by default and skips a flow measured in metres.
- **Target.** The blast pushes the field outward within its front, a term of the kick (`force`), by a
  knob whose 1 is the front's own speed. A flow's path stays a closed form with no state, and its fall
  and its turn come from one L: a thin disc's drift, v_r = -alpha (H / R)^2 v_K, alpha a knob.
- **Done when.** A film of the blast: `measure()` shows the field's mean speed outward within the front
  above 0; a flow at Gravity Pace 1 turns at sqrt(GM / r^3) within 1% at three radii.

### E11. The jets' tables in full

Sources: rule B of the jets' field (09.12.2026), whose yes stands over the test in `jetHolds`
(`step_jet.ts`); the friction log, "A GRMHD library's snapshots, fetched through the machine's link".

- **Now.** Below σ 1 the jets' field holds the table's gas that is unbound by its own energy, −u_t at least
  1, and moves out. The table's energy is −u_t weighed by the mass, worked out from kharma.py's averages of
  the mass flux ρu^μ round the axis (`energy` in `build.py`). The gas's heat and its field's energy are not
  in those averages, and the snapshots were deleted once averaged, so the Bernoulli number −h u_t and the
  field's share of it cannot be worked out: hot gas of the funnel's wall and of the wind that they would
  carry out is left to the disc's laws (the field's share alone would hold four times as much below σ 1
  within 20 r_g of MAD 0.94). SANE has no tables at spins 0, −0.5 and −0.94 (56 of SANE 0's 200 snapshots
  are averaged), so it holds matter only from spin 0.5 up: no table stands in for another, which a law of
  `scripts/laws/jets.mjs` holds.
- **Law.** Gas leaves the hole for good where its whole energy at infinity, per its rest mass, is above 1:
  the energy flux over the mass flux, −T^r_t / (ρu^r) = −(h + b²/ρ) u_t + b^r b_t / (ρu^r), h the gas's
  enthalpy over its rest mass, weighed by the mass flux round the axis.
- **Target.**
  1. kharma.py averages what that needs beside what it keeps: the energy flux T^r_t, or its gas's and its
     field's terms, cell by cell before the average.
  2. All ten models, MAD and SANE at five spins each, 200 snapshots a model (some 300 GB), are fetched
     again on a fast link with no data limit and averaged as they come (`fetch.py`).
  3. The tables are rebuilt with the full test in the energy channel the step already reads (no frame
     time), and `check_energy.py` holds the new number against the snapshots cell by cell.
  4. SANE's spins 0, −0.5 and −0.94 join `public/jets`, and SANE holds matter at every spin, as MAD does.
- **Waits for.** The operator's word on the link. This machine's internet goes through a phone, which has
  carried some 220 GB already and slowed from 14 to 1.7 MB/s: nothing is fetched before that word.
- **Done when.** `public/jets/` holds ten tables; `scripts/laws/jets.mjs` holds each against its first
  snapshot, the full energy and where it holds the gas among them; the yes over `jetHolds` is gone.

### E12. The merger rings in its overtones too

Sources: numerical-relativity fits of a merger's ringdown, overtones from the strain's peak (Giesler et
al. 2019; Cheung et al. 2023; London, Shoemaker and Healy 2014: read each fit in its paper before using
it); the ringing of 09.12.2026 (`ring_modes.ts`, `mergeSpins` in `companion.ts`).

- **Now.** The hole two leave rings in its fundamental l = 2 mode alone, m = 2 or -2 about its spin, at
  the tone Leaver's method gives for the spin Hofmann, Barausse and Rezzolla give it. Near the strain's
  peak the overtones carry much of a merger's ringing: round a hole without spin n = 1 of l = m = 2 fades
  by e in 3.65 M and n = 2 in 2.09 M, against the fundamental's 11.24 M. A lone struck hole keeps its
  fundamental by a yes of 09.12.2026 (the scene has no model of a strike to weigh them; its three facts
  are over `strikeRing`); a merger has such a model, numerical relativity's.
- **Law.** Each overtone's amplitude and phase against the fundamental's at the peak, as functions of the
  mass ratio and the spins, from the fits, and its tone from Leaver's method.
- **Target.** The overtones' tones, n = 1 and 2 of l = m = 2 by spin, solved by `scripts/ringdown/leaver.mjs`
  into the table beside the fundamentals; the merger's oval and its wave rung by the fundamental and the
  overtones with the fits' amplitudes from the moment the two become one, as terms of the kind a struck hole
  rings in.
- **Done when.** A law of A2: the overtones' tones are Berti, Cardoso and Starinets' (n2l2m2.dat,
  n3l2m2.dat) to 1e-7 where their tables hold; the merger's oval at the merger and one fade time of n = 1
  later is the fits' sum within 2% for two equal holes without spin.

### E13. A bound field's newborn stand where their fall puts them

Sources: the newborn's past of 09.12.2026 (`settleSteps`, `flowSpeed` and `bornSpeed` in
`particle_simulation.ts`; docs/scene.md, "The field is born as the stream"); the operator's standing word
of the same day (physics_plan.md, "The operator's decisions").

- **Now.** Where the flight carries every birth away, the past is four crossings of the field at the
  slowest speed in it: no particle of a stream is older. That is 1 223 steps by default and 1 738 in the
  corner (Size 44, Depth 0). Where it does not, the past is two falls from rest from the farthest place
  within Gravity Reach, run whole by the step. That holds at Base Speed 0, under a flight slower than
  escape at the far edge, a flight away from the camera, Inertia below 1, Expansion, a second hole,
  Gravity below 0, and for matter in orbit, on the sheet or in a shape. At Pull Falloff 2, Newton's and the
  default, that takes seconds. It grows with the power:

  | The corner at Pull Falloff | Steps | 24 000 particles | 200 000 particles |
  |---|---|---|---|
  | 4 | 174 094 | 11 s | 94 s |
  | 6 | 6.75 million | 7.3 min | ~1 h |
  | 12 | 3.9·10^11 | ~0.8 years | ~6.8 years |

  The default scene at 12 takes 5.9·10^9 steps (~4.5 days, ~37 days), and the knobs' far ends more than
  10^26. The page stays live and its line tells the past's progress, but the field does not show before the
  past is over.
- **Law.** A field nothing carries away is what has fallen since the hole began to pull. Each particle
  stands along its fall from its birth, as old as the time since, so the field piles up near the births at
  the far edge and thins toward the hole. Far from the hole, the fall is the pull's alone, by Pull
  Falloff's power. Near it, the spin, Far Clock and the relativistic term the step carries act as well.
- **Target.** Where each newborn falls from rest toward one hole, it is placed at its age where its fall
  puts it, with its fall's speed. The fall under the pull alone is a one-dimensional integral, worked out
  ahead in the main thread or a table. It is placed up to the last stretch of the fall that the spin, Far
  Clock or the relativistic term would move by more than a law's precision, and that stretch runs in the
  step as the past does now. The other cases keep the whole past unless the package finds their own
  closed path. Nothing here may leave the law: a cut of the past stays out.
- **Done when.** `scripts/laws/birth.mjs` holds the placed field against the whole past's in the step's
  model at Pull Falloff 2 and 4, by the comparisons of 90bc655: the counts within 2 r_s, the fastest
  particle and the bands of distance, within the counts' own noise. On the page the corner at Pull Falloff
  12 shows its field within seconds.

### E14. A body is taken at its horizon

Sources: F2's finding of 09.12.2026 (`LEAST_CAPTURE` in `units.ts`, with no yes over it); `noReturn` in
`units.ts` (E5); the step's capture (`horizonMet`).

- **Now.** A horizon takes what falls to it at `LEAST_CAPTURE`, 1.05 of its own radius, however small
  Event Horizon makes it. There a body round a hole without spin keeps (1 − 1/1.05)², about 0.2%, of its
  light, and 0.25% round a hole spinning at 0.998 if it does not turn with space; then it goes out at once.
  Since light adds (F2), a body lit white goes out from 16 of the screen's 255 levels, where the eye finds
  it. This holds at every Event Horizon from 0.05 to 1.05, nature's 1 among them.
- **Law.** A body falling to a horizon dims as its light climbs out of the well, by the shift its place
  and its motion give that light. By a far camera's clock it comes ever closer and never crosses. The
  picture loses it only where its light falls below the least level the frame shows.
- **Target.**
  - The capture moves to where a body's light, by that shift, falls below the least level the frame shows
    at the default grade. F2's estimate puts that near 1.001 of the horizon's radius, a fall about 3.9 r_s/c
    longer by a far clock.
  - `LEAST_CAPTURE`'s comment names that precision as what sets it.
  - The step near the horizon is measured at the new cut: its pieces, the share that runs out of them
    (`rushed`) and its time against master's.
- **Done when.** A law holds the capture radius against the shift's closed form at spins 0, 0.9 and
  0.998: a body lit white is below one level of the frame when it is taken. The step's time and its
  `rushed` share near the horizon, against master, are in the commit.
