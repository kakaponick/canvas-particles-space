# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. A package that changes the step's work a frame owes
`bench.mjs passes` before and after and its row in `docs/frame_cost.md`.

### E4. Viscosity carries angular momentum

Sources: step 2.9, 2.10.

- **Now.** Viscosity (0.01 by default) multiplies the speed round the hole by `1 - viscosity * turned`, no
  lower than 0.5 a frame: the angular momentum is deleted. Collisions, which moves it outward and keeps its
  sum (`gasMeet`), is 0 by default. The heat a disc shines by is laid down (`discHeat`), not taken from what
  the gas loses.
- **Law.** A disc's viscosity is a torque between rings: the sum of L holds, the inner gas falls, the outer
  takes the momentum away, and the heat is what the shear dissipates.
- **Target.** Collisions is the disc's viscosity and stands above 0 by default; Viscosity is named a drag
  with `real: 0`. `discHeat` stays as what a steady thin disc radiates (F7 gives it its true form), and its
  section of `docs/scene/` says it is that law and not a measure of the gas.
- **Done when.** `lab.mjs step` at the new defaults: the ring spreads both ways and its angular momentum holds
  within 0.1% over 3 000 steps.

### E6. The stars under the field's law

Sources: bodies 2.4, 2.5, 2.7; step 2.11.

- **Now.** Against `docs/scene/step.md`'s "One law of gravity for the field and the stars": the stars' GM is
  a fixed 1/2, deaf to Gravity, Pull Falloff and Relativity, with Spin Drag where the field has Frame Drag.
  The second hole pulls a star by Newton alone, with no term of relativity, no spin and no share in Far
  Clock, though it dims the star's light. Capture, tides and escape are tested once a frame, after the
  substeps; inside r_s the pull is held, so a star that steps over the sphere comes out. Far Clock sets a
  substep's length from where it starts, so the leapfrog does not run backwards exactly, as its comment
  says. While a hole forms, the field's mass grows with it and the stars' is whole.
- **Target.** One function gives a body's pull on a test mass, with the knobs, for either hole (G2 gives it
  its place). The tests run inside the substep loop. Far Clock's pace is taken at both ends of a substep, or
  the comment and the doc stop saying "backwards exactly".
- **Done when.** Laws: a star round the second hole turns its orbit at Schwarzschild's rate for that hole's
  mass; a star aimed at the hole is taken at Black Hole Size 1%; there and back over 1 000 steps at Far Clock
  1 returns within 1e-6 (waiting in `scripts/laws/stars.mjs`: 0.0026 of a radius today).

### E7. A star is torn where its size and mass say

Sources: bodies 2.6, step 2.17.

- **Now.** `torn = r < tuning.tidal`: Tidal Radius is a free distance, 0 (never) by default. A torn star
  becomes Debris Share (10%) of the whole field, scattered by `0.05` of its distance and Debris Spread of its
  speed.
- **Law.** r_t = R (M_hole / M_star)^(1/3); the debris's energy is spread by about G M_hole R / r_t² each way,
  so half of it is bound and comes back.
- **Target.** Star Radius and Star Mass, in the main hole's r_s and mass. Tidal Radius is a multiple of r_t,
  1 the real thing, and Debris Spread a multiple of that energy's spread. Debris Share stays a look: the
  particles are tracers.
- **Done when.** A law for r_t; in `measure()` the debris's energy has the half-width the law gives within
  10%, and half of it is bound within 5%.

### E8. The pair's chirp meets the ringing: the rest

Sources: bodies 2.10.

- **Now.** The chirp is held at Orbit Floor, a share of the gap at which the shadows touch (0.6 by default),
  and the ringing starts at SEOBNRv5HM's (2,2) frequency at its peak, so the jump between the two is how far
  2 Omega at the floor stands from |omega_22| at the peak: 0.99 for equal holes without spin at the default,
  but 1.22 for equal holes of spin 0.8 along the orbit, 0.86 against it, 0.89 at q = 4, 0.81 at q = 10 and
  0.75 at q = 100. Inspiral 0, the waves at 4.3 times their strain and a lone hole's ringing at 0.28 of its
  pitch for 5.1 times its length stay by Q1.
- **Law.** The chirp runs on into the ringing with no jump: the pair stops speeding up where its (2,2)
  frequency, 2 Omega, is the model's at the peak (`fitMerger`'s `frequency` of (2,2), per M of the pair).
- **Target.** Orbit Floor is a multiple of the gap a = M (2 / |omega_22|)^(2/3), 1 the real thing: 0.604 of
  the touching gap for equal holes without spin, 0.527 and 0.662 for spins of 0.8 along and against the
  orbit, 0.651 at q = 4, 0.690 at q = 10 and 0.728 at q = 100. The floor is worked out once the pair's masses
  and spins are known each frame (the fits are a few hundred operations); its default 1.
- **Done when.** A law: at Orbit Floor 1 the pair's 2 Omega at the floor is |omega_22| at the peak within
  1e-9 for the six pairs above.

### E9. Expansion's redshift follows from Expansion

Sources: step 2.14.

- **Now.** `expanded` carries the flight's matter from the middle of the field at the rate Expansion;
  `stretched` reddens it by Far Redshift times its share of Field Depth, whatever Expansion is.
- **Law.** z = H d / c for a small z: H is Expansion, d the distance from the camera, c `world.light`.
- **Target.** Far Redshift is a multiple of that z, 1 the real thing.
- **Done when.** In `lab.mjs step`, at Far Redshift 1, a particle d away writes a shift of -log2(1 + H d / c)
  doublings within 1%.

### E10. The blast and the flows keep what gravity keeps

Sources: bodies 2.11, 2.12.

- **Now.** A blast's matter front flies at Matter Speed, 0.4 c by default (a supernova's ejecta: 0.03 to
  0.1 c), and gives the field no push: it reveals it (`revealRadius`) and speeds the flight (`speedBoost`), a
  push along the line of flight for everything (`docs/scene/flight.md`, "A change of the flight pushes
  everything at once"). The hole's mass appears as it forms. A flow falls as r^1.5 with no angular momentum
  while it turns at an orbit's rate; Gravity Pace, which ties its turn and its life to the hole's pull, is 0
  by default and skips a flow measured in metres.
- **Target.** The blast pushes the field outward within its front, a term of the kick (`force`), by a knob
  whose 1 is the front's own speed. A flow's path stays a closed form with no state, and its fall and its turn
  come from one L: a thin disc's drift, v_r = -alpha (H / R)² v_K, alpha a knob.
- **Done when.** A film of the blast: `measure()` shows the field's mean speed outward within the front above
  0; a flow at Gravity Pace 1 turns at sqrt(GM / r³) within 1% at three radii.

### E13. A bound field's newborn stand where their fall puts them

Sources: the newborn's past (`settleSteps`, `flowSpeed`, `bornSpeed` in `particle_simulation.ts`,
`fallCarries` in `newborn_fall.ts`; `docs/scene/birth.md`, "The field is born as the stream", which says which
cases keep the whole past today).

- **Law.** A field nothing carries away is what has fallen since the hole began to pull: each particle stands
  along its fall from its birth, as old as the time since. Nothing here may leave the law: no past is cut, by
  the operator's word of 09.12.2026, whatever it costs.
- **A law that may come later: births a horizon holds.** A birth the step makes inside a horizon's sphere is
  taken before it moves, and after its tries the step puts it on the far end's plane in the ring from that
  capture radius to twice it about the hole's axis (`rebirth` in `step_birth.ts`); a bound birth where the
  pull leaves no well to orbit in (Pull Falloff 3 and up round one hole) falls in within its fall from its
  turning point. That would give such a field a short past of its own. It waits (09.12.2026): round two holes
  no proof holds that a bound body finds no orbit to keep, a field born inside a horizon is no scene a film
  makes, and the census's runs at a half fall from rest toward a pair and keep their whole past under it too.

### E14. A body is taken at its horizon

Sources: F2's finding of 09.12.2026 (`LEAST_CAPTURE` in `units.ts`, with no yes over it); `noReturn` in
`units.ts`; the step's capture (`horizonMet`).

- **Now.** A horizon takes what falls to it at `LEAST_CAPTURE`, 1.05 of its own radius, however small Event
  Horizon makes it. There a body round a hole without spin keeps (1 − 1/1.05)², about 0.2%, of its light, and
  0.25% round a hole spinning at 0.998 if it does not turn with space; then it goes out at once. Since light
  adds, a body lit white goes out from 16 of the screen's 255 levels, where the eye finds it, at every Event
  Horizon from 0.05 to 1.05.
- **Law.** A body falling to a horizon dims as its light climbs out of the well, by the shift its place and
  its motion give that light. By a far camera's clock it comes ever closer and never crosses. The picture
  loses it only where its light falls below the least level the frame shows.
- **Target.** The capture moves to where a body's light, by that shift, falls below the least level the
  frame shows at the default grade (F2's estimate: near 1.001 of the horizon's radius, a fall about 3.9 r_s/c
  longer by a far clock); `LEAST_CAPTURE`'s comment names that precision as what sets it; the step near the
  horizon is measured at the new cut: its pieces, the share that runs out of them (`rushed`) and its time
  against master's.
- **Done when.** A law holds the capture radius against the shift's closed form at spins 0, 0.9 and 0.998: a
  body lit white is below one level of the frame when it is taken. The step's time and its `rushed` share
  near the horizon, against master, are in the commit.

### E15. The kick's whole vector where numerical relativity holds it

Sources: E8's kick (`kickPair` in `companion.ts`) and its yes of 10.12.2026.

- **Now.** The kick is Lousto, Zlochower, Dotti and Volonteri's fit (2012), which gives its size and the
  angles of its parts against one another but not where in the orbit's plane its first part points, nor the
  superkick's phase phi_1 against the line the holes fall along: both are taken from the line at the peak.
  Every merger with spin in the orbit's plane can be kicked along its axis by any share of its largest,
  either way, and every kick's part in the plane can point any way.
- **Law.** NRSur7dq4Remnant (Varma et al. 2019, arXiv:1905.09300, surfinBH): the remnant's mass, spin and kick
  as vectors, each a Gaussian process regression over 1 528 precessing runs of numerical relativity, trained
  to q = 4 and spins of 0.8 (extrapolating to q = 6 and spins of 1), the spins taken in the coorbital frame
  100 M before the peak.
- **Target.** Within its range the kick is that surrogate's vector, turned from its coorbital frame at
  -100 M into the scene's, the spins at the merger standing for those at -100 M (precession stops at the
  merger, `precessPair`); beyond it the fit stays, blended over q 4 to 6, so no knob's move makes the kick
  jump. The fits' numbers are read out of `remnant_fits/fit_7dq4.h5` (131.6 MB, zenodo.org/records/3455886,
  under the gigabyte that needs the operator's yes) by a script of `scripts/`, into a table the page hands the
  scene as it hands a planet's map: for each of the seven scalar fits (the mass, the spin's three parts, the
  kick's three) the training inputs and the regression's weights, some 1 528 x 8 numbers, 0.7 MB as doubles,
  a third of that as a chunk of floats fetched in idle time. Estimated: a kernel over 1 528 points in 7
  dimensions for each fit, some 270 000 operations, 0.3 to 1 ms of the main thread once a merger, beside the
  2.8 ms the ringing takes then; nothing a frame. The mass and spin fits could then replace `finalMass` and
  `mergeSpins` in that range, which E12's ringing reads: its own question.
- **Done when.** A law holds the scene's kick to surfinBH's own evaluation at a dozen points of the range
  (written once into a file of checks, as `v5_checks.json` holds pyseobnr's), within the fit's error
  estimate, and the blend past q 4 moves the kick by no more than the two disagree at q 4.

### E17. A moving pair's own field

Sources: E16 (10.12.2026, `docs/scene/companion.md`, "The field of two still holes"), and the decision on its
measurements: off nature's knobs no stand-in.

- **Now.** On live frames the pair moves (Orbit Speed, 1 by default, and Inspiral), and the field's step pulls
  from where each frame places the holes, each still within the frame: the static metric of two holes where
  the pair is exact, each hole's own term elsewhere. The holes' velocities enter no pull.
- **Law.** A body in the field of two moving masses feels at first post-Newtonian order the terms Einstein,
  Infeld and Hoffmann give with the holes' velocities, and the gravitomagnetic part of the metric, g_0i =
  −4 Σ G M_b v_b / (c³ r_b). Nature keeps no energy of a body there: round a circular pair it keeps E − ΩJ in
  the frame that turns with the pair (the helical symmetry), and under Inspiral nothing.
- **Target.** The step's pull of an exact moving pair from the metric with its holes' velocities, gated on two
  holes that move; a law that E − ΩJ is kept round a circular pair on the step's model, and that a still
  pair's field is the static metric's.
- **Done when.** Both laws hold; the step's pass and cold compile with a moving pair are in
  `docs/frame_cost.md` against master's.

### E18. A spinning hole in a pair

Sources: as E17.

- **Now.** Where either hole of a pair spins, each hole pulls by its own law (Kerr's geodesic round a spin,
  Schwarzschild's term round none), each taken with the body's constants or angular momentum about that hole,
  which the other's pull turns: the step keeps no energy there, and a second hole keeps the newborn's falls.
- **Law.** Two holes that stand still and spin make a stationary field, whose geodesic keeps the body's
  energy, E = −p_t.
- **Target.** A stationary metric of a pair in which a hole spins: each hole's Kerr space and turn of space
  laid together as the static metric lays Schwarzschild's (`step_pair.ts`), exact near either hole alone,
  where it is the step's Kerr law, and first post-Newtonian in what the two share; the step's pull from it,
  gated on a pair with a spin; `flowSpeed` lifts its gate on the spins.
- **Done when.** A law holds that a spinning pair keeps the energy on the step's model as the square of the
  pieces, and its close pairs' first particles are made anew within the crossings' span; the step's pass and
  cold compile against master's are in `docs/frame_cost.md`.

### E20. The merger's phases and attachment where E19's tables still miss the model

Sources: the runs of E19 (10.12.2026, `scripts/ringdown/v5_attach.py`, its 2324 check points in
`v5_checks.json`); the waiting laws of `scripts/laws/merger.mjs` under E20.

- **Now.** `attachModel` reads the phases by the cubic in ln q and the two spins, through the model's rule of
  attachment where it changes within the cubic's reach. Three misses remain at the run's check points:
  - (5,5)'s strain: at q 15.65, 0.968, -0.479 the model's own (5,5) moves by up to 0.39 rad for 0.001 of the
    heavier's spin, while (4,3)'s phase and (5,5)'s amplitude stay smooth, and (5,5) holds 8% of (2,2). The
    cubic through the main table's points, 0.01 apart in that spin, misses it by 0.329 rad, within the 0.45
    `attachModel` claims, but leaves 0.026 of (2,2)'s strain at the peak against 0.022 (E12's tables left
    0.037). Denser points in that spin do not help: the jumps stand 0.001 apart.
  - (4,3)'s phase: 0.100 rad against 0.08 at q 50.3, 0.9956, -0.227, the same read with the rule or without
    it, so not a kink: between the near table's points in q (0.164 in ln q) and its seven lighter spins.
  - The attachment's place from q 30 to 150, where the near table's points move to the query's branch:
    `attachPlace` misses the model's by up to 0.305 M at q 44.5, 0.471, 0.379, against 0.1 (from q 150 it
    holds, 0.045).
- **Law.** The model's: its phases at t_match from its inspiral with the NQC corrections solved there, and its
  attachment u = max(0, min(D, 249.9) + NR_deltaT) before the end of its dynamics.
- **Target.** Where (5,5)'s jumps come from first: its NQC solve, the spline its modes are read with, or the
  dynamics' fine grid, by runs of pyseobnr on this machine across 0.001 of the spin; then (5,5) read by what
  moves smoothly beside them, if the model itself is smooth in it. (4,3) and the place by where the near
  table's steps are too long: drop every other node and read the dropped points back (v5_table.mjs's header),
  then the steps or the lighter spins that point gives.
- **Done when.** The waiting laws of E20 hold and are entered in the laws over the phases and the place, every
  other law of `scripts/laws/merger.mjs` still holding, and the tables take no more bytes than E19 left them.

### E22. Orbital Force's past where E13h has not measured it, and a settle of the stream's own

Sources: E13h's readings of 10.12.2026 on the step's model under the stream's drag (`scripts/laws/step_model.mjs`,
E21); the waiting law of `scripts/laws/birth.mjs` under E22; `ORBIT_FALLS` and `orbitalSpan` in
`particle_simulation.ts`.

- **Now.** With no flight the stream holds matter on circles round the hole for good, and the field settles
  only as the stream draws it round and what falls along the line of flight sinks to the swirl's plane: slow
  where the draw is weak and where it is strong. At Inertia 1, Pull Falloff 2 and Relativity 1 the past is
  `ORBIT_FALLS`, 1 024 falls (25 s of the page at the defaults' hole with 24 000 particles), where the counts
  stopped by 512 at Orbital Force 5 and 40 and by 16 to 64 from 100 to 1 000. Elsewhere it is the past without
  Orbital Force, and the field after it reads off one four times as old: Orbital Force 10, 20.2 standard
  deviations (3.6 still at 512 falls against 1 024); 20, 3.9 at 512; Relativity 0 at 40, 12.4 (10.9 at 512);
  Pull Falloff 4 at 40, 11.1; below Inertia 1 with no flight, not measured (under the swirl as a push, more
  than 4 damped falls of 85 374 steps at Inertia 0.5). A flight below Inertia 1 reads 2.0 already.
- **Law.** The stream's drag (`kickOver`): no closed path, and a body it holds settles by its rates, Orbital
  Force / 50 of the circular orbit's rate round the hole and the vertical damping that rate gives.
- **Target.** First a settle of the law's own, cheaper than carrying the field: the stationary field the stream
  leaves, if its law gives it in closed form (matter on circles in the swirl's plane, its density by the
  rates the stream draws at), or a coupling the law itself allows to be taken at once; else the steps after
  which the counts stop moving, measured at Orbital Force 10 to 35, Relativity 0 to 1, Pull Falloff 0 to 12
  and Inertia 0 to 1, as a bound, never a shorter past.
- **Done when.** E22's waiting law holds and is entered as a law, over those knobs; the page's wait where it
  changes is in `docs/frame_cost.md`.
