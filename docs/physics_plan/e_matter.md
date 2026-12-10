# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. What is real already: the Schwarzschild geodesic's
term (`wellPull`, and the stars' pull), the far camera's clock (`ownClock`), Peters' law, the merged
hole's spin and its ringing. A package that changes the step's work a frame owes `bench.mjs passes`
before and after and its row in `docs/frame_cost.md`.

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
  comment says it does; the field's step takes its clock where a piece's move is halfway since 09.12.2026,
  which took away the frame its falls ended early by near a horizon (docs/scene.md, "A step is a half kick,
  the move and a half kick"). While a hole forms the field's mass grows with it and the stars' is whole.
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

### E8. The pair's chirp meets the ringing: the rest

Sources: bodies 2.2, 2.9, 2.10.

- **Landed 09.12.2026.** The hole two leave weighs the pair less what its waves carried away, by the fit the
  ringing takes (`leaveMass` in `companion.ts`, Jimenez-Forteza et al. 2017): one mass for its shadow, its lens,
  the field's and the stars' pull and its ringing, held by a law of `scripts/laws/pair.mjs`, which also holds
  it to Barausse, Morozova and Rezzolla's E / M (2012) within 0.1% at q 1 and 0.25. The ringing's speed of
  light is the world's (D1).
- **Landed 10.12.2026.** The waves kick the hole they leave as Lousto, Zlochower, Dotti and Volonteri's fit
  has it (`kickPair`, 2012, eq. 12: the masses' part, the spins' along the orbit and the superkick with its
  hangup terms), its frame turned with the line they met on; the hole flies at it from the merger on by the
  pair's clock, the pair's centre with it, so its shadow, lens, pull, sheet's well, flows and the waves'
  source go along. Laws of `scripts/laws/pair.mjs` hold it to the paper's Table VII (4 915 km/s at spin 1 and
  51 degrees), Gonzalez et al.'s 175 km/s without spin, and through `advance` to the fit's velocity. Where in
  the orbit's plane the kick's first part points, and the superkick's phase phi_1 against the line, the fit
  leaves open: both are taken from the line at the peak, by the yes of 10.12.2026 under the operator's
  standing word, over `kickPair`; E15 brings NRSur7dq4Remnant's whole vector where it holds.
- **Now.** The chirp is held at Orbit Floor, a share of the gap at which the shadows touch (0.6 by default),
  and since E12 the ringing starts at SEOBNRv5HM's (2,2) frequency at its peak, so the jump between the two is
  how far 2 Omega at the floor stands from |omega_22| at the peak: 0.99 for equal holes without spin at the
  default, but 1.22 for equal holes of spin 0.8 along the orbit, 0.86 against it, 0.89 at q = 4, 0.81 at
  q = 10 and 0.75 at q = 100. Inspiral is 0 by default while the waves are drawn at 4.3 times their strain,
  and a lone hole rings at 0.28 of its real pitch for 5.1 times its real length: those defaults stand by the
  operator's word of 08.12.2026 (Q1).
- **Law.** The chirp runs on into the ringing with no jump: the pair stops speeding up where its (2,2)
  frequency, 2 Omega, is the model's at the peak (`fitMerger`'s `frequency` of (2,2), per M of the pair).
- **Target.** Orbit Floor is a multiple of the gap a = M (2 / |omega_22|)^(2/3), 1 the real thing: 0.604 of
  the touching gap for equal holes without spin, 0.527 and 0.662 for spins of 0.8 along and against the
  orbit, 0.651 at q = 4, 0.690 at q = 10 and 0.728 at q = 100. The floor is worked out once the pair's masses
  and spins are known each frame (the fits are a few hundred operations); its default 1.
- **Done when.** A law of A2: at Orbit Floor 1 the pair's 2 Omega at the floor is |omega_22| at the peak
  within 1e-9 for the six pairs above.

### E9. Expansion's redshift follows from Expansion

Sources: step 2.14.

- **Now.** `expanded` carries the flight's matter from the middle of the field at the rate Expansion;
  `stretched` reddens it by Far Redshift times its share of Field Depth, whatever Expansion is.
- **Law.** z = H d / c for a small z: H is Expansion, d the distance from the camera, c `world.light`.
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

### E11. The jets' tables in full: left

Left on 09.12.2026 by the operator's word: volumes of that size are not needed.

It would have fetched the GRMHD library's snapshots again (some 300 GB for the ten models) to add two
things. One is the gas's heat and its field's share to the jets' escape test: the Bernoulli number
−(h + b²/ρ) u_t + b^r b_t / (ρu^r) in place of −u_t. The other is SANE's tables at spins 0, −0.5 and
−0.94. What stays without them, and why, is told under "Left as it is, with the reason" in
docs/physics_plan.md. The yes over the test in `jetHolds` (`step_jet.ts`) stands.

### E13. A bound field's newborn stand where their fall puts them

Sources: the newborn's past of 09.12.2026 (`settleSteps`, `flowSpeed` and `bornSpeed` in
`particle_simulation.ts`; docs/scene.md, "The field is born as the stream"); the operator's standing word
of the same day (physics_plan.md, "The operator's decisions").

- **Done (09.12.2026).** Where every newborn falls from rest toward one hole that does not spin (Base
  Speed 0 at Inertia 1 and Gravity above 0, the flight's matter alone, no Expansion, no second hole, no
  Orbital Force), the main thread carries each newborn through its whole past by its fall and the card runs
  none of it (`newborn_fall.ts`; docs/scene.md, "The field is born as the stream"). The corner's 4 488 to
  3.9·10^11 steps at Pull Falloff 2 to 12 go up in some 0.13 s of the main thread at 24 000 particles and
  0.5 to 0.8 s at 200 000, where the card took 0.46 s, 11 s and some 0.8 years at 24 000.
  `scripts/laws/birth.mjs` holds the placed field against the whole past on a model of the step at Pull
  Falloff 2 and 4 by 90bc655's comparisons, and each fall against a direct quadrature of its time.
- **Now.** Where the flight carries every birth away, the past is four crossings of the field at the
  slowest speed in it: no particle of a stream is older. That is 1 223 steps by default and 1 738 in the
  corner (Size 44, Depth 0). Where it does not and the fall does not carry it, the past is two falls from
  rest from the farthest place within Gravity Reach, run whole by the step: a hole that spins at Base Speed
  0, a flight slower than escape at the far edge, a flight away from the camera, Inertia below 1,
  Expansion, a second hole, Gravity below 0, Orbital Force, matter in orbit, on the sheet or in a shape,
  and a birth that falls in more than 64 times over the past (a hole near the far end of a deep field). At
  Pull Falloff 2, Newton's and the default, that takes seconds; past 4 it grows to days and years. The
  census's sweeps (`scripts/gl_calls.mjs`, on master c842a6f) stand there, each with five to seven of those
  at once:

  | Every slider at | Pull Falloff | Steps of the past | What keeps it from the fall and the crossings |
  |---|---|---|---|
  | a half (and flat) | 6 | 8.6·10^10 | Inertia 0.5, Expansion −0.73, a second hole, orbit and sheet shares 0.5, spin 0.5 |
  | four fifths | 9.6 | 5.8·10^16 | Inertia 0.8, Expansion 0.99, a second hole, Orbital Force 600, orbit and sheet 0.8, spin 0.8 |
  | its top | 12 | 4.2·10^20 | Expansion 2.1, a second hole, Orbital Force 1 000, orbit and sheet 1, spin 1 |

  The page stays live and its line tells the past's progress, but the field does not show before the past
  is over.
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
  12 shows its field within seconds. Both hold for a hole that does not spin (Done, above); what is left is
  E13b to E13h, below, a case each.
- **A law that may come later: births a horizon holds.** A birth the step makes inside a horizon's sphere is
  taken before it moves, and after its tries the step puts it on the far end's plane in the ring from that
  capture radius to twice it about the hole's axis (`rebirth` in `step_birth.ts`); a bound birth where the
  pull leaves no well to orbit in (Pull Falloff 3 and up round one hole, whose effective potential has one
  maximum at most) falls in within its fall from its turning point. That would give such a field a short
  past of its own. It waits (the decision of 09.12.2026 on E13b): round two holes no proof holds that a bound
  body finds no orbit to keep, a field born inside a horizon is no scene a film makes, and the census's runs
  at a half, which hold their field so, fall from rest toward a pair and keep their whole past under it too.

### E13b to E13h. A past to each class of matter

Sources: E13's report of 09.12.2026 and the decision on it (physics_plan.md, "The operator's decisions").

Each package takes one case that keeps the newborn's past whole today (`settleSteps` and `flowSpeed` in
`particle_simulation.ts`, `fallCarries` in `newborn_fall.ts`) and gives its class of matter a past of its
own: placed on the main thread by a closed path of its law, as E13 placed the fall from rest, or carried on
the card for a bound that holds over the whole range of the knobs. A case whose bound does not hold over
that whole range keeps the whole past: nothing is simplified, nothing is cut. The field's past is then the
longest its classes still ask of the card.

The check of each (the decisions of 09.12.2026 on it, physics_plan.md, the second replacing the first): its
own case in the check runs, with the cases after it off, where the first frame comes in seconds at 24 000
particles and its class goes up by its own law, or after its own bound, and where neither holds the run keeps
its whole past and says so. The check runs are the census's four (`scripts/gl_calls.mjs`: every slider at a
half, in 3D and flat, at four fifths and at its top) with every horizon held where it clears the field's
births: Event Horizon 1, no planet, no neutron star and Star Surface 0, and Companion Size 5. The census's
runs themselves hold their whole field inside a horizon (Companion Size 550, 880 and 1 100 main radii, and the
main hole's star surface at a half and above, so that every birth of the disc is taken in its first step):
there the past stays whole, and the plan reports them as such fields. In the check runs the half runs fall
from rest toward a pair at Pull Falloff 6, which no closed path carries, and keep their whole past; the four
fifths and the top fly at 2 800 and 11 600 c. A case off nature's knobs keeps its whole past (the decision of
10.12.2026: no stand-in there): the second hole's crossings hold at Relativity 0 and on the two holes' static
metric at Pull Falloff 2, Relativity 1 and Gravity 1 (docs/scene.md, "The field of two still holes"), and the
census's runs stand at Pull Falloff 6, 9.6 and 12 and Relativity 0.5, 0.8 and 1, so with a second hole they keep
their whole past whatever the later packages bring; E13b gave them that answer (done 10.12.2026), and a
spinning pair waits for E18. The step's model in Node
(`scripts/laws/step_model.mjs`) gains what each case needs, and `scripts/laws/birth.mjs` holds the class's
field against the whole past on it. The packages take turns in `particle_simulation.ts`, `newborn_fall.ts`
and `field_feedback.ts`, in this order.

- **E13c. Matter in orbit** (done 10.12.2026, docs/scene.md, "Matter in orbit is born at its age"). Born
  on the orbit the step's own pull holds through its place (`orbitBirth`), it was not the stream by being
  born there: born all at once it went round in step for good (Viscosity 0, Orbit Spread 0, Thickness 0.5:
  its counts by height 8 to 18 standard deviations apart between any two times on the step's model), and
  the falls left it short of its stream wherever its own time passed theirs (at Scatter 0.5 and Thickness
  0.5 still 14 to 18 apart after the defaults' 459 steps; at Viscosity 0.001, 2.5 to 5 times the falls to
  settle). Where gravity alone moves it round one hole that neither spins nor moves, with no gas and no jets'
  field and every orbit within the field (Viscosity 0), the main thread places it at its age from the step's
  own law (`orbit_age.ts`), held on the model within 1.5 to 2.8 standard deviations of a long past in four
  classes, orbits that stay and orbits that each last their while. Elsewhere the card carries it with its
  births spread over the past (`orbitWaits`) for its longest time (`ORBIT_SPANS` 1, the least on the model
  that held in each of twelve scenes, within 2.5), taken where it passes the falls; with a spin, a second
  hole, the gas or the jets' field it keeps the falls, as it does in the four check runs, each of which holds
  the gas (Collisions and Pressure above 0) besides the second hole. The past grows where its time is long: at 24 000
  particles the defaults with Orbit Birth wait 1 217 steps where the falls were 459, Viscosity 0.001 12 172,
  Orbit Scatter 0.5 7 240, Orbit Radius 20 19 019, Pull Falloff 4 5 110 and Pull Falloff 12 1.3 million
  (minutes of the card, which the model could not run to check); the page's wait on the RTX 3070 is in
  docs/frame_cost.md, "Matter in orbit is born at its age".
- **E13d. The sheet** (done 10.12.2026, docs/scene.md, "Matter in orbit is born at its age"). Matter on the
  sheet is born in orbit in the main hole's equator (`sheetBorn`), so born all at once it was not the stream,
  as matter in orbit was not; it kept the falls. It now asks a past of its own by E13c's law in the plane, in
  the hole's radii (`orbit_age.ts`, a second class of it): where nothing but the pull moves it, Viscosity 0
  round one hole that neither spins nor moves and no star's surface in its stead, the main thread places it at
  its age, held on the model within 1.64, 1.83 and 1.67 standard deviations of a long past on circles, on
  ellipses at Sheet Orbit 0.5 and at Pull Falloff 4, where none stays; elsewhere the card carries it with its
  births spread over `ORBIT_SPANS` of its longest time (1 699 steps at the defaults, 16 990 at Viscosity
  0.001, 8 829 at Pull Falloff 4), held within 1.49 and 0.96 of four times that span. With a spin it keeps
  the falls until E13e, whose Kerr integrals take its equatorial orbit as their Q = 0 case; a second hole's pull
  moves it too, its orbit is no integral of one dimension and E13b's crossings do not bound what is bound, so
  there it keeps the falls, the whole past. No past is cut either way (the decision of
  10.12.2026). Two defects of E13c were found and repaired with it: a class some of whose orbits stay, in a
  share below what 1 024 sampled births find, was placed as if none stayed (the share is now found over a grid
  of what a birth is drawn from, and a class below `STAY_LEAST` 0.05 is carried); and the law's count of what
  goes out and in read a birth of the last step, with no radial speed, as going out. The page's wait on the RTX
  3070 is in docs/frame_cost.md, "Matter on the sheet is born at its age".
- **E13e. A spinning hole** (done 10.12.2026, docs/scene/orbit.md, "Matter in orbit is born at its age"). Kerr's
  geodesic separates in r and θ by Carter's constant in Mino's time, and the step follows it itself at nature's
  knobs (Pull Falloff 2, Relativity 1, Gravity 1, Frame Drag 1, Drag Falloff 0, `kerrExact`); off them it mixes
  Kerr's terms in by shares, which keep no such constant. Built once in `orbit_age.ts`: in the step's time s the
  radius keeps (dr/ds)^2 = R / r^4 off the equator too, the polar swing is a closed form in χ, and the far clock
  is the step's. Matter in orbit round a spin is placed on its torus at an even far time where every birth of its
  class stays (Viscosity 0), within 2.14 and 1.41 standard deviations of the model's long past in the spin's
  equator and 80 degrees off it, and carried for its longest time elsewhere, the turn of its plane about the
  spin's axis among it (1.44 at Viscosity 1); matter on the sheet in the equator of the spin's part along its
  normal, the Q = 0 case, placed within 1.09 and 1.73 going with the spin and against it and carried within 0.97.
  The step's model gained the spinning branches of `stepSpace` and `sheetFall` from the twins in
  `kerr_orbit.ts`. The fall from rest round a spin keeps its falls, by the decision of 10.12.2026: Kerr's
  integrals hold only at Pull Falloff 2, where the falls are short, the page's wait round Spin 0.9 at Base Speed 0
  on the RTX 3070 0.23 s at 24 000 particles and 0.55 s at 200 000, and 0.23 s and 1.67 s at Black Hole Size 44
  and Depth 0 (4 488 steps); off nature's knobs no integral places it. Two defects of its own were found on the
  way: a scan of a class's births read a stale birth's place for its orbit's plane, which made the sheet's share
  that stays wrong against the spin (16.6 standard deviations), and the span came out NaN before any birth
  was drawn.
- **E13f. Inertia below 1** (done 10.12.2026, docs/scene/birth.md, "The field is born as the stream"). The step
  draws a body's speed toward the flight's by Inertia a frame, so what it was born with fades as Inertia^t and it
  moves at flow + F / (1 − I), the slope of a potential: one place stands still, on the line through the hole to
  the camera. Where one hole pulls a flight toward the camera the past is the fade, 4 crossings at the slowest
  share as the far camera sees it and the way along that line at the speed Inertia leaves, its still place left
  by a float's rounding: the last first particle was made anew at 0.10 to 0.39 of it on the step's model in eleven
  scenes over Inertia 0 to 0.99. Elsewhere the falls Inertia drags, the fade and (1 − I) ∫ dr / F, which Inertia
  1's free fall had cut up to a hundredfold (42 369 steps at Inertia 0.5 against 459): where every newborn falls
  from rest toward one hole the main thread places each by its damped fall, from tables laid a slice at a time
  (0.56 s of the page's wait at Inertia 0 and 0.90 s for the 1.47 × 10^8 steps of Inertia 0.99 at Pull Falloff 4
  in the corner, where the card had carried 174 094 of them in 7.16 s); with a spin, a second hole, Gravity
  below 0, Expansion or a shape the card carries them, however long. A defect found on the way: the newborn went
  up in one send of 18 MiB at 200 000 particles, which held the main thread 56 to 102 ms while the driver compiled
  the past's program; they go up a MiB a frame now.
- **E13g. Expansion.** Now: Expansion keeps the falls. Law: space carries the flight's matter from the
  field's middle at Expansion's rate (`expanded`), and what leaves the field is made anew (`expandedOut`):
  a birth leaves within the time that carry takes it out, with the holes' pull against it. Target: that
  time as a bound, both signs of Expansion, measured over its range; the whole past where it does not hold.
- **E13h. Orbital Force, by measurement.** Now: Orbital Force keeps the falls. Law: it is a turn round the
  swirl's axis the step adds, with no law of nature to hand it a path. Target: the steps after which the
  field's counts by distance and its fastest stop moving, measured over Orbital Force's range in each of the
  check runs, as a bound; the whole past where they do not stop. Its check is the check runs with every case
  on: those whose classes each have a past of their own reach a first frame in seconds, and those with a
  class that keeps its whole past say which: the half runs' fall from rest toward a pair, and every run's
  second hole at knobs off nature (Pull Falloff 6 to 12, Relativity 0.5 and 0.8), whose past stays whole.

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

### E15. The kick's whole vector where numerical relativity holds it

Sources: E8's kick (`kickPair` in `companion.ts`) and the yes of 10.12.2026 over it.

- **Now.** The kick is Lousto, Zlochower, Dotti and Volonteri's fit (2012), which gives its size and the
  angles of its parts against one another but not where in the orbit's plane its first part points, nor the
  superkick's phase phi_1 against the line the holes fall along: both are taken from the line at the peak, by
  the operator's standing word (10.12.2026). Every merger with spin in the orbit's plane can be kicked along
  its axis by any share of its largest, either way, and every kick's part in the plane can point any way.
- **Law.** NRSur7dq4Remnant (Varma et al. 2019, arXiv:1905.09300, surfinBH): the remnant's mass, spin and
  kick as vectors, each a Gaussian process regression fit over 1 528 precessing runs of numerical relativity,
  trained to q = 4 and spins of 0.8 (it extrapolates to q = 6 and spins of 1), the spins taken in the
  coorbital frame 100 M before the peak.
- **Target.** Within its range the kick is that surrogate's vector, turned from its coorbital frame at
  -100 M into the scene's, the spins at the merger standing for those at -100 M (precession stops at the
  merger, `precessPair`); beyond it the fit stays, blended over the extrapolated band, q 4 to 6, so no
  knob's move makes the kick jump. The fits' numbers are read out of `remnant_fits/fit_7dq4.h5` (131.6 MB,
  zenodo.org/records/3455886, under the gigabyte a fetch needs the operator's yes for) by a script of
  `scripts/`, into a table the page hands the scene as it hands a planet's map (the scene reads no network):
  for each of the seven scalar fits (the mass, the spin's three parts, the kick's three) the training inputs
  and the regression's weights, some 1 528 x 8 numbers, 0.7 MB as doubles, a third of that as a chunk of
  floats fetched in idle time. Estimated, not measured: a kernel over 1 528 points in 7 dimensions for each of
  the seven fits, some 270 000 operations, 0.3 to 1 ms of the main thread once a merger, beside the 2.8 ms
  building the ringing already takes then; nothing a frame. The mass and spin fits could then replace
  `finalMass` and `mergeSpins` in the same range, which E12's ringing reads: that is its own question.
- **Done when.** A law of A2 holds the scene's kick to surfinBH's own evaluation at a dozen points of the
  range (written once into a file of checks, as `v5_checks.json` holds pyseobnr's), within the fit's error
  estimate, and the blend with the fit past q 4 moves the kick by no more than the two disagree at q 4.

### E17. A moving pair's own field

Sources: E16's report of 10.12.2026 and the decision on it (physics_plan.md, "The operator's decisions").

- **Now.** On live frames the pair moves (Orbit Speed, 1 by default, and Inspiral), and the field's step pulls
  from where each frame places the holes, each still within the frame: the static metric of two holes
  (docs/scene.md, "The field of two still holes") where the pair is exact, each hole's own term elsewhere. The
  holes' velocities enter no pull.
- **Law.** A body in the field of two moving masses feels at first post-Newtonian order the terms Einstein,
  Infeld and Hoffmann give with the holes' velocities, and the gravitomagnetic part of the metric, g_0i =
  −4 Σ G M_b v_b / (c^3 r_b). Nature keeps no energy of a body there: round a circular pair it keeps E − ΩJ
  in the frame that turns with the pair (the helical symmetry), and under Inspiral nothing.
- **Target.** The step's pull of an exact moving pair from the metric with its holes' velocities, gated on two
  holes that move; a law of `pnpm test` that E − ΩJ is kept round a circular pair on the step's model, and
  that a still pair's field is the static metric's.
- **Done when.** Both laws hold; the step's pass and cold compile with a moving pair are in
  docs/frame_cost.md against master's.

### E18. A spinning hole in a pair

Sources: E16's report of 10.12.2026 and the decision on it (physics_plan.md, "The operator's decisions").

- **Now.** Where either hole of a pair spins, each hole pulls by its own law (Kerr's geodesic round a spin,
  Schwarzschild's term round none), each taken with the body's constants or angular momentum about that hole,
  which the other's pull turns: the step keeps no energy there, and a second hole keeps the newborn's falls.
- **Law.** Two holes that stand still and spin make a stationary field, whose geodesic keeps the body's
  energy, E = −p_t.
- **Target.** A stationary metric of a pair in which a hole spins: each hole's Kerr space and turn of space
  laid together as the static metric lays Schwarzschild's (step_pair.ts), exact near either hole alone, where
  it is the step's Kerr law, and first post-Newtonian in what the two share; the step's pull from it, gated on
  a pair with a spin; `flowSpeed` lifts its gate on the spins.
- **Done when.** A law holds that a spinning pair keeps the energy on the step's model as the square of the
  pieces, and its close pairs' first particles are made anew within the crossings' span; the step's pass and
  cold compile against master's are in docs/frame_cost.md.

### E19. A merger's phases read through the model's own attachment

Sources: the runs of E12 (09.12 and 10.12.2026, `scripts/ringdown/v5_attach.py`, whose rows record how the
model attached at each point: `branch`); pyseobnr 0.3.7, `SEOBNRv5HM._evaluate_model` and
`compute_dynamics_opt` (the fine dynamics' last `step_back` = 250 M); the waiting law of
`scripts/laws/merger.mjs` over (4,3)'s phase.

- **Now.** The tables of `merger_phases.ts` read the model's phases by the cubic in ln q and the two spins,
  the near one from q 30 in steps of 0.2 in ln q and of 0.045 to 0.075 in the heavier's spin from -0.9 to
  0.55. Past q some 100 with the heavier spinning against the orbit, and in corners at small q, the model's
  phases have two kinks along q, where its attachment changes its rule (below), on a slant of some 2.15 in
  ln q to a unit of the heavier's spin, and (5,5)'s, matched 10 M before the end where the model attaches
  at it, rises and falls by up to 0.75 rad within 0.15 to 0.4 in ln q past where it starts to. The cubic
  rounds them: (4,3) misses the model's phase by up to 0.103 rad where it holds a tenth of its largest,
  against the 0.08 `attachModel` claims, and (5,5) by up to 0.461 rad against 0.45, leaving 0.030 of (2,2)'s
  strain at the peak against 0.022 (E12's runs of 10.12.2026; the waiting law of `scripts/laws/merger.mjs`
  prints them at every run). Every other mode holds within 0.047 rad and 0.019 of the strain.
- **Law.** The model's: it attaches u = max(0, min(d, W) + NR_deltaT) before the end of its dynamics, where d
  is the plunge from the remnant's ISCO to that end, W the stretch of fine dynamics it looks for the ISCO in
  (some 250 M, `step_back`), and NR_deltaT its fit of the delay (pyseobnr's `NR_deltaT_NS` + `NR_deltaT`,
  which grows as nu^(-1/5)): past W its t_ISCO is held at W's start, and where the delay overshoots the end
  it attaches at the end.
- **Target.** u at a point from that rule (NR_deltaT transcribed from pyseobnr by its syntax tree as the
  fits are, d and W read by the cubic, both smooth), and the phases read as functions of u along with q and
  the spins, so that no step of the cubic crosses a kink: by each point's phases and their rate in u, which
  a run gives by attaching each point again a little earlier (pyseobnr's `dTpeak`), or by a coordinate along
  q that keeps the kinks at fixed places. The same reading lets the tables be coarser: a run on a pod, with
  the operator's yes.
- **Done when.** The waiting law over (4,3) and (5,5) holds and is entered as a law, every other law of
  `scripts/laws/merger.mjs` still holding, and the tables take no more bytes than E12 left them.
