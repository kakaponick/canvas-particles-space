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

### E20. (4,3) and the attachment's place where the model's dynamics change the stop that ends them

Sources: E20's run (10.12.2026, `scripts/ringdown/v5_attach.py`, the dynamics solved to convergence, at the 2324
check points of `v5_checks.json`); the waiting laws of `scripts/laws/merger.mjs` under E20; `v5_table.mjs --thin`.

- **Now.** (5,5) holds: its jumps between neighbouring spins were the model's integrator steps, which the tables
  no longer carry. Left at the check points:
  - (4,3)'s phase: 0.102 rad against 0.08 at q 50.3, 0.9956, -0.227. At q 46.8 for those spins the end of the
    model's dynamics jumps from the orbital frequency's peak (r 1.367) to the radial momentum's (r 1.443, its first
    dp_r/dt > 0 appears); the ISCO is never reached, so the model attaches from that end, and (4,3) jumps by 0.3
    rad, which the cubic in ln q reads across. And 0.085 at q 179.5, 0.676, 0.161, where (4,3) turns by 1.0 rad
    between the near table's heavier spins 0.625 and 0.7 as the attachment moves 11 M (`--thin near.chi1` misses
    by up to 0.27 rad there).
  - The attachment's place from q 30 to 150: 0.303 M against 0.1 at q 44.5, 0.471, 0.379, and 0.198, 0.133 and
    0.116 at three more from q 30 to 50 with spins below 0.5. There the end passes from the frequency's peak to
    the radial momentum's along the lighter's spin and q, a kink in the plunge D, which the cubic reads across the
    near table's seven lighter spins.
- **Law.** The model's: its dynamics end at the first of the frequency's peak and the radial momentum's
  (`compute_dynamics_opt`), and it attaches u = max(0, min(D, 249.9) + NR_deltaT) before that end.
- **Target.** The reading knows the end's change as it knows the rule's: at each near point within reach of one
  that ends by the other stop, the time between its two ends (runs of `v5_attach.py` with the other stop held off),
  each point moved to where it would attach from the query's end, the query's end read by the sign of that time
  where both ends exist; and the near table's heavier spins between 0.625 and 0.7 where `--thin` says. Within the
  bytes: E19 left 217 603, E20's tables take 216 712; no axis gives room whole (every one misses somewhere at
  twice its steps), so the room is found by `--thin` over parts of an axis.
- **Done when.** The waiting laws of E20 hold and are entered in the laws over the phases and the place, every
  other law of `scripts/laws/merger.mjs` still holding, and the tables take no more bytes than E19 left them.

### E22. Orbital Force's past round a second hole and a spin, and where a circle holds matter

Sources: E22's readings of 10.12.2026 (its commit); the waiting law of `scripts/laws/birth.mjs` under E22;
`swirlCarries` and `ringless` in `newborn_swirl.ts`, `orbitalSpan` in `particle_simulation.ts`.

- **Now.** With no flight round one hole that does not spin the newborn go up in the stream's own state
  (docs/scene/birth.md, "The stream's own state"). Elsewhere under Orbital Force with no flight the past is the
  one without it, short of the stream: round a second hole (Orbital Force 40, Relativity 0, Size 0.5: 476 steps,
  3.9 standard deviations off a field four times as old, 300 particles), round a spin (the step's model refuses a
  spin for the flight's matter), and where a circle of the swirl's plane holds matter for good (Swirl Speed above 1
  with relativity's term; below Inertia 1 under a strong draw, `ringless`), and with the field past Gravity
  Reach, `ORBIT_FALLS` falls where measured. With a flight, below Inertia 1, at Pull Falloff other than 2 and
  round a second hole, the past without Orbital Force (at Inertia 0.5 it reads 1.9 off a field four times as old).
- **Law.** The stream's drag (`kickOver`), round two holes each hole's stream adding its rate and its draw;
  round a spin both counted in s by Sigma / r^2.
- **Target.** Round a second hole and a spin the renewal's state is no longer of the meridian plane: the cycles
  of the far end's births in two dimensions of the disc (a second hole's place and a spin's axis turn the
  problem), carried on the card by draws spread over the longest cycle (`orbitWaits`), or on the main thread by a
  model of Kerr's step and the pair's, which `step_model.mjs` first carries for the flight's matter. Where a
  circle holds matter, its basin: which births settle on it, which a placing reads as `HELD` does.
- **Done when.** E22's waiting law holds and is entered as a law, with a spin's beside it; the page's wait where
  it changes is in `docs/frame_cost.md`.

### E23. The step holds the stream's law under a strong draw and near the hole

Sources: E22's readings of 10.12.2026 on the step's model at its own pieces and finer (`fine`); the waiting law
of `scripts/laws/birth.mjs` under E23; `stepSpace` (`step_space.ts`), `kickOver` and `FIELD_PIECE`
(`step_laws.ts`).

- **Now.** At its own pieces (`FIELD_PIECE` 0.1 of the distance) the step moves a circle the stream holds
  outward, by the square of the piece: at Relativity 0, Size 5, a circle 1.5 r_s out stands at 2.34 r_s after 300
  steps (1.70 at twice as fine, 1.55 at four times, 1.5 by the law); 1.2 r_s goes to 1.98, 10 to 10.47. Under a
  strong draw it holds on circles what the law lets fall in: at Orbital Force −1 000 with no flight a far-end
  birth four fifths of the disc out goes on past three times the law's 3 719 steps (at four times as fine it ends
  with the law's); at 200, 723 steps against the law's 719. The stream's own state placed on the main thread is
  the law's, so on the card such a field drifts toward the step's.
- **Law.** The stream's drag on the step's own pieces (`kickOver`): a circle of the swirl's plane the stream
  holds stays, and a body the drag holds goes in as relativity's term draws it.
- **Target.** A move that keeps a circle the stream holds: the piece's chord turned onto the arc it spans about
  the swirl's axis, or the exponential midpoint the placing takes (`newborn_swirl.ts`), or pieces held by the
  draw's rate where it is strong; its cost on the step measured (`node scripts/bench.mjs passes`).
- **Done when.** E23's waiting law holds and is entered as a law, every law of the step and `node scripts/lab.mjs
  step` against the model still holding, and the step's microseconds in `docs/frame_cost.md`.

### E24. The stars round a pair on the pair's own metric

Sources: E6's change (`bodyPull` in `orbiters.ts`).

- **Now.** Round two holes a star adds each hole's pull about itself (`bodyPull`), the step's law off nature's
  knobs. Where both pull at Gravity 1, Pull Falloff 2 and Relativity 1 and neither spins, the field moves on the
  pair's own metric (`pairPull`, `pairClosed`, `pairPace` in `step_pair.ts`; E17 moves its holes), which keeps a
  body's energy round a still pair where the sum turns the angular momentum each term is taken with and keeps
  none. The stars leave out what the two holes share at first post-Newtonian order, with no yes: it holds far
  from a pair and parts from it where a star passes near both, a close pair (Distance under some 10 of its
  sizes) most.
- **Law.** A test body round two holes moves on the geodesic of their metric: round a still pair it keeps E^2 =
  lapse^2 (1 + v h v / c^2), round a circular one E - Omega J.
- **Target.** At those knobs a star's kick and pace are the pair's (`pairMotion` of `pair_metric.ts`, written
  so the main thread allocates nothing), in the main hole's frame less its own motion, the second hole moving
  through the frame as `stepOrbiters` moves it; the main thread's cost with 128 stars round a pair measured
  (`bench.mjs advance`).
- **Done when.** A law: a star round a still close pair keeps E^2 to the leapfrog's own order over 1 000 frames,
  where the sum of the two pulls moves it by more, and its pace is `pairPace`.

### E25. A star passing near r_t loses part of itself, and is torn whole only as deep as its structure says

Sources: E7's change (`tear` in `orbiters.ts`, `tidal_debris.ts`).

- **Now.** A star is torn whole where a move meets the sphere of Tidal Radius times r_t, whatever its pericentre
  and its Star Index: every star whose orbit dips inside r_t becomes debris at r_t, and one that passes just
  outside keeps all its mass.
- **Law.** Hydrodynamic passes of polytropes (Guillochon and Ramirez-Ruiz 2013) give the mass a star loses as a
  function of the penetration beta = r_t / r_p and its index: a star of index 1.5 begins to lose mass near beta
  0.5 and is torn whole from beta 0.9, one of index 3 begins near 0.6 and is torn whole only from beta 1.85, so
  a Sun-like star passing at r_t / 1.5 keeps a core and flies on. What a star loses is still spread by
  G M R / r_t^2, set at r_t whatever beta (Stone, Sari and Loeb 2013). [inferred: the thresholds are the
  papers' fits, not measured here]
- **Target.** A star's fate is decided by its pericentre, read where its orbit turns or found from its constants
  as it crosses r_t: the share of its mass it loses from the fits' Delta M(beta, n), Debris Share times that
  share becoming debris laid by E7's law from its outer layers (the table's outer mass), and the star flying on,
  lighter and smaller by its mass-radius law, or torn whole past beta_d(n). The fits stand in for the star's
  own hydrodynamics: the operator's yes is asked with what they leave out (the star's spin, its shocks, a
  relativistic pass), where they stop holding (indices outside 4/3 to 5/3, beta past 4, a pericentre within a
  few r_s) and what nature's would cost (a smoothed-particle run per star, far past a frame).
- **Done when.** Laws: a star of index 3 passing at r_p = r_t / 1.5 loses the fits' share of its mass within 5%
  and flies on, at r_t / 2 is torn whole; one of index 1.5 is torn whole at r_t / 0.95 and keeps all its mass at
  r_t / 0.45; and in `measure()` the debris of a partial pass has the half-width E7's law gives within 10%.
