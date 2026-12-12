# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. A package that changes the step's work a frame owes
`bench.mjs passes` before and after and its row in `docs/step_cost.md`.

### E4. Viscosity carries angular momentum

Sources: step 2.9, 2.10.

- **Now.** Viscosity (0.01 by default) multiplies the speed round the hole by `1 - viscosity * turned`, no
  lower than 0.5 a frame: the angular momentum is deleted. Collisions, which moves it outward and keeps its
  sum (`gasMeet`), is 0 by default. The heat a disc shines by is laid down (`discHeat`), not taken from what
  the gas loses.
- **Law.** A disc's viscosity is a torque between rings: the sum of L holds, the inner gas falls, the outer
  takes the momentum away, and the heat is what the shear dissipates.
- **Target.** Collisions is the disc's viscosity and stands above 0 by default; Viscosity is named a drag
  with `real: 0`. `discHeat` stays as what a steady thin disc radiates (Novikov and Thorne's), and its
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
  everything at once"). The hole's mass appears as it forms. A flow falls with no angular momentum while it
  turns at an orbit's rate. Gravity Pace, 0 by default and skipping a flow measured in metres, takes both from
  the field's law (`gravityPace` in `flows.ts`: Pull Falloff, Relativity, Far Clock), exact at the flow's two
  radii and a power between them, which leaves the law by up to 16% between 12 and 1 radii in the turn at
  Relativity 1 and Far Clock 0, 9% at Far Clock 1 alone, and in the fall at Far Clock 1 14% in speed and 7%
  in time, and round a spin it takes Schwarzschild's circle, Kerr's turning 8% slower at one radius going with
  a spin of 0.998 (B6's commit).
- **Target.** The blast pushes the field outward within its front, a term of the kick (`force`), by a knob
  whose 1 is the front's own speed. A flow's path stays a closed form with no state, and its fall and its turn
  come from one L: a thin disc's drift, v_r = -alpha (H / R)² v_K, alpha a knob; under Gravity Pace the field's
  law at every radius, a table of the path the flow vertex shader reads in place of its two powers.
- **Done when.** A film of the blast: `measure()` shows the field's mean speed outward within the front above
  0; a flow at Gravity Pace 1 turns at the field's circle's rate within 1% at three radii (sqrt(GM / r³) at
  Relativity and Far Clock both 0 or both 1), at Relativity 1 and Far Clock 0 too.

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

### E22. Orbital Force's past where a ring holds matter round a spin whose axis is not the swirl's

Sources: E22's readings of 10.12.2026 and 11.12.2026 (their commits); the waiting law of `scripts/laws/birth.mjs`
under E22; `layStream`, `carrySpace` and `ringsOf` in `newborn_swirl.ts`, `redrawStands` in `step_birth.ts`.

- **Now.** With no flight under Orbital Force the newborn go up in the stream's own state round one hole: placed on
  the main thread where the swirl's axis and a spin's lie along the line of flight, whether rings of the swirl's
  plane hold matter or not, and run in passes on the card where either axis is off that line, where every far-end
  birth's cycle ends (docs/scene/birth.md, "The stream's own state"). Where one does not, a ring holding matter that
  the spin turns off the swirl's plane (Frame Drag 3 at Far Clock 0 round a spin of 0.9 at the default tilt: a
  far-end birth still going after `SPACE_PIECES_MOST` pieces of `carrySpace`), the past is the falls, 9.9 standard
  deviations off a field four times as old (the waiting law). So too round a pair of Size 0.5 whose main hole spins
  0.5 at Relativity 0 (E51, 12.12.2026): a far-end birth settles 3.4 to 3.7 r_s from the main hole, turned by the
  spin and the second hole, and is held there 40 000 steps of the step's model and the carry's 2^18 pieces; the
  falls there read 15.5 standard deviations off a field four times as old at Relativity 1, unread at 0. With the field past Gravity Reach, `ORBIT_FALLS`
  falls where measured. With a flight, below Inertia 1, at Pull Falloff other than 2 and round a second hole, the
  past without Orbital Force (at Inertia 0.5 it reads 1.9 off a field four times as old).
- **Law.** The stream's drag (`kickOver`) round a spin, Kerr's pull with the body's constants and the hole's turn of
  its place about the spin's axis, the stream's rate, push and turn counted in s by Sigma / r^2 (stepSpace;
  `carrySpace` is its law in three dimensions, held to the step's model within 0.5% of a cycle). A ring holds matter
  where the stream's drag and the pull balance and the balance goes from out to in; a past as old as the stream
  leaves every body on such a ring, by the share of the birth disc whose births settle on each.
- **Target.** The rings found in three dimensions: a far-end birth carried until its place and speed come back to
  themselves a turn on (a closed orbit the stream holds, tilted or precessing as the hole's turn leaves it
  [inferred: which of the two, read on the step's model first]), each newborn sent up on a ring the far end's
  births settle on, at a phase drawn evenly, as `newborn_swirl.ts` sets them on a ring of the swirl's plane; where
  only some births settle, the rest made anew until one does.
- **Done when.** E22's waiting law holds and is entered as a law; the page's wait where it changes is in
  `docs/past_cost.md`.
### E48. The core a pass leaves settles to its own star before its next pass

Sources: E25 (12.12.2026: `passTear` in `orbiters.ts`, the standing word's yes over it).

- **Now.** A star that a pass leaves part of flies on as the core inside which the rest of its mass lay in the
  star, at that radius: a star of index 3 that kept 47% of itself is 0.274 of its radius, its r_t 0.35 of the
  star's, so its next pass at the same pericentre takes nothing.
- **Law.** Stripped of the layers that pressed on it, the core expands on its dynamical time, spun up and shocked,
  to the hydrostatic star its entropy makes: a core of index 1.5 that kept half the mass, standing at 0.52 of the
  radius, settles toward R (M' / M)^(-1/3) = 1.26 R as its gas keeps its entropy, so a convective star's next
  pass at the same pericentre goes deeper (Guillochon and Ramirez-Ruiz 2013 find the 5/3 remnants swell and the
  4/3 ones shrink). [inferred: the remnant's radius and its structure from the papers' runs, not measured here]
- **Target.** A remnant's radius, and its table of mass, from what the passes of the papers' runs leave (Ryu et
  al. 2020 for main-sequence stars, the remnants of GRR13), or from the core's own entropy solved for its
  hydrostatic star when a pass ends, a few milliseconds on the main thread once a pass.
- **Done when.** A law: a star of index 1.5 that kept half its mass flies on at the radius the runs give within
  10%, and its next pass at the same pericentre takes the share their passes of a remnant give.

### E30. Under Inertia below 1 a piece moves a body by the drag's own integral

Sources: E14's finding of 11.12.2026 (the law waiting for this in `scripts/laws/birth.mjs`); `kickOver` and
`inertiaOver` in `step_laws.ts`, a piece of `stepSpace`.

- **Now.** A piece is a half kick, a move, a half kick. Under Inertia below 1 each kick solves the drag's
  equation for a pull held over it, and the move is taken whole at the speed the opening kick leaves: a body
  let go at rest is carried 1 + a S / 12 of the equation's way in a piece S long, a = −ln Inertia a frame,
  0.9% more in a 60 Hz frame at Inertia 0.9 and 4.8% in a step of the past, six frames. On the step's model a
  fall dragged at Inertia 0.9 meets the horizon at 0.7046 c in the past's steps, where the fall worked out
  exactly gives 0.7038 and pieces four times finer 0.7037. The law of the placed field tells since E14: a
  body stands by the far camera's clock down to 1.001 of the horizon, enough of them at that speed (8 of the
  whole past's faster than the placed field's fastest, where two draws of one stream give 7 once in 128).
- **Law.** dv/dτ = a (flow − v) + b F (`docs/scene/step.md`, "A step is a half kick, the move and a half
  kick"): for a pull held over a piece its place has a closed form, as its speed has.
- **Target.** The move takes the drag's own integral: the speed the opening kick leaves, and
  (sinh x / x − 1) / (e^x − 1) of what that kick changed given back, x the drag's rate times half the piece;
  the stream's turn (`streamMove`) with it. A few operations a piece under Inertia below 1, no pass.
- **Done when.** The law waiting for this holds and is entered as a law; a law: a body let go at rest in a
  steady pull under Inertia 0.5 and 0.9 stands where the equation puts it after a piece of one frame and of
  six, within 1e-6.

### E31. Inside a twentieth of its horizon's radius a hole of a pair moves a body by its own law

Sources: E14 (11.12.2026: `PAIR_FLOOR` in `units.ts`, the law waiting for this in `scripts/laws/birth.mjs`);
E18's and E23's floors (`pairSizes` in `stepSpace`, `pairKerr` in `step_pair_kerr.ts`, `pair_metric.ts`, the
stars' in `orbiters.ts`). Round a moving hole the field is the hole's own boosted (E36), its floor read in
the hole's own frame.

- **Now.** Where both holes of a pair pull at nature's knobs a body moves on the pair's metric, read no nearer
  than `PAIR_FLOOR`, 1.05, of either horizon and held nearer as it stands there. A horizon takes a body where
  its light is lost (`leastCapture`, 1.001 of the horizon at no spin), so a body crosses the last twentieth
  by the field held, with the clock it had at the floor: 1.25 frames on the step's model round the default
  hole, where the hole's own geodesic takes 6.15 by the far camera's clock. Its light fades by its own
  distance all the way. A hole of the pair that spins takes a body at the floor itself, from 16 of the
  screen's levels: held nearer, Kerr's field at the floor kept bodies circling where Kerr has no circle that
  holds (5 of 1 500 first particles round a second hole spinning at 0.998).
  Precision holds the floor: the metric's terms in Schwarzschild's r and Boyer and Lindquist's grow as
  1 / Delta and its slopes as 1 / Delta², so read as near as a horizon takes the model threw a body through
  a hole with no horizon at 1e7 to 1e10 c, and near a spinning horizon its pieces must shrink with its room,
  some 1 800 a frame.
- **Law.** Near either hole alone the pair's metric is that hole's own, Schwarzschild's or Kerr's
  (`scripts/laws/birth.mjs`, "Near either hole alone"), which the step follows to the horizon by the hole's
  own law: the pull by its own clock, which knows no horizon, and round a spin the turn of space as a
  rotation.
- **Target.** Inside `PAIR_FLOOR` of a horizon the body moves by that hole's own law with the other's pull
  beside it, as round a pair off nature's knobs. Its speed is carried across the sphere both ways: the
  pair's is its place's rate by its own clock, Kerr's stands beside the turn of space and counts in s.
  Estimated: the crossing a few dozen operations once a body; inside, the single hole's cost.
- **Done when.** The law waiting for this holds: a fall into a hole of a still pair takes the far camera's
  time of the hole's own geodesic from `PAIR_FLOOR` of its horizon to where it is taken, within a frame; a
  hole of a pair that spins takes a body where one alone does (`leastCapture`), in the step and for the stars;
  the step's time round a close pair against master's is in the commit.


### E38. Round a spinning hole and a pair in a growing space the metric takes the growth

Sources: E32 (11.12.2026): `growthOf`, `noReturn` and `turnaroundLift` in `units.ts`, where `scene.ts` hands a
spinning hole no growth; `kerrLapse`, `kerrClock` and `kerrHeld` (`step_kerr.ts`, `step_laws.ts`); `pairClosed`
and `pairClock` (`step_pair.ts`); `gravityPace` in `flows.ts`; `docs/scene/flight.md`, "Round a still hole space
that grows is Kottler's".

- **Now.** A still hole lone in a growing space has Kottler's well, horizon and capture (E32). A spinning hole
  keeps Kerr's whatever Expansion, so round Spin 0.9 at Expansion 10 it takes a body at 1.0023 of Kerr's horizon
  where the growth's horizon stands some 8% farther out; the holes of a pair keep Schwarzschild's and Kerr's
  wells, horizons and clocks, on their metric (`paired`) and off it, since a carry slowed by a grown well beside
  the pair's clock, which takes none, outran a fall 1.1 r_s from a main hole 7 r_s off the field's middle at
  Expansion 3 (`scripts/laws/birth.mjs`, "No body stands above a horizon"); and a flow's Gravity Pace is
  Schwarzschild's, 0.08 where a flow ends at the default hole's grown sphere at Expansion 10, where it should be 0.
- **Law.** Kerr and de Sitter's metric (Carter 1968): Delta_r = (r^2 + a^2)(1 - (H r / c)^2) - r_s r, Delta_theta
  = 1 + (a H / c)^2 cos^2 theta, time counted by Xi = 1 + (a H / c)^2; the horizon where Delta_r is 0, and on the
  axis a clock at rest runs at the root of Delta_r / (r^2 + a^2). Two holes in a growing space have no metric in
  closed form; to the order the pair's own is taken, its lapse takes -(H R / c)^2 about the pair's centre.
- **Target.** `kerrLapse`, `kerrClock`, `kerrHeld` and the sphere a spinning hole takes at take Delta_r's term,
  gated on Expansion and normalized at the turnaround radius as a still hole's is; each hole of a pair its well,
  horizon and capture, and the pair's clock and pull the growth's; a flow's pace the hole's well (`holeWell`).
- **Done when.** A law: round Spin 0.9 at Expansion 10 the sphere the step takes at stands where the climb on
  the axis leaves `LEAST_CLIMB` by Kerr and de Sitter's metric, and a body lit white is under half a level there
  by the step's own text; round a still pair at Expansion 3 a fall into either hole ends at its grown sphere with
  its light under half a level; a flow's pace is 0 at the grown horizon.

### E39. A far camera sees a hole's shadow in a growing space as Kottler's metric draws it

Sources: E32 (11.12.2026): `SHADOW_RADII` and `layHole` in `units.ts`; the composite's shadow and lens
(`composite_shader.ts`, `kerr_trace.ts`); F4 of this plan.

- **Now.** Black Hole Size is the shadow's radius and r_s that over `SHADOW_RADII`, light's critical impact
  parameter round Schwarzschild's hole, whatever Expansion; so the growth H r_s / c grows without end with
  Expansion times Size and is held at `GROWN_MOST` (0.3843, Expansion times Size 119.8), short of Nariai's 0.3849.
- **Law.** In Kottler's metric light keeps Schwarzschild's orbit equation with 1 / b^2 + (H / c)^2 for 1 / b^2
  (Islam 1983): the photon sphere stays at 1.5 r_s and the critical impact parameter is (3 sqrt(3) / 2) r_s /
  sqrt(1 - 27 (H r_s / c)^2 / 4), endless at Nariai's growth. A camera at rest D from the hole sees the shadow's
  angular radius b_c sqrt(g_tt(D)) / D; one moving with the growth b_c (1 / D + H / c) where D is many r_s
  (Perlick, Tsupko and Bisnovatyi-Kogan 2018), which tends to (3 sqrt(3) / 2) r_s H / c far away.
- **Target.** Black Hole Size stays the shadow a far camera at rest sees; r_s is worked out from it with the
  growth, a closed form, (H r_s / c)^2 = k^2 / (1 + 27 k^2 / 4) with k = H R / (SHADOW_RADII c), R the shadow's
  radius, which keeps every growth under Nariai's however large Expansion is; the lens bends a ray by the
  impact parameter b / sqrt(1 + (H b / c)^2). The camera's own motion through the growth waits for F4.
- **Done when.** A law: at Expansion 10 round the default hole the world's r_s against the closed form, and the
  lens's bend at 3, 6 and 20 r_s against Kottler's null geodesic followed directly within 1%; at Expansion 128
  the growth under Nariai's; `GROWN_MOST` holds only the step's precision, written so over it.


### E49. Near a moving hole a body keeps its clock's root from one frame to the next

Sources: E43 (12.12.2026): the frame's end in `stepSpace` (`step_space.ts`, "What it kept beside space's own is its
own speed again"), `pairTime` (`step_pair.ts`), the record (`step_record.ts`); the stars' `pairMotion` (`orbiters.ts`);
`scripts/laws/pair.mjs`, "Beside a hole of a pair moving at 0.21 c".

- **Now.** Within a frame a whirled piece keeps w, whose clock has one root; the record keeps u, the velocity by the
  body's own clock, and the next frame makes w of it by `pairTime`'s root, the one a body come from outside is on.
  Beside a hole moving at 0.21 c -g_00 is below 0 along its motion out to 1.066 r_s, where one u has two roots, and a
  body that falls past where the two meet is on the other. On the step's model over 60 frames of 1 500 particles, of
  the frame ends where -g_00 is below 0, 68 of 626, 72 of 907 and 17 of 168 round the close pair (Size 1, Distance
  2.2), the same with both spinning at 0.9, and Size 0.7 leave a u whose root is not the body's: its dt / dtau, and
  its w with it, up to 0.66, 0.66 and 0.77 off when the next frame opens. The orbiting stars keep u and take
  `pairMotion`'s root at every call `[inferred: not measured]`.
- **Law.** A body's state is its place and momentum; its velocity by its own clock leaves its dt / dtau unsaid where
  -g_00 is below 0, and a path carries its root on.
- **Target.** What the record keeps of a body where both holes pull names its root: w in place of u where a frame
  ends whirled, or the root's word beside u. The record is full at 30 floats, and every reader of its speed (the
  stroke, the light, `measure()`) takes u: a float more, or a sign that carries the word, is weighed by the step's
  bandwidth at 200 000 (`docs/step_cost.md`). The stars carry their dt / dtau (`pairMotionTimed`).
- **Done when.** A law on the step's model: over 60 frames of the three pairs no frame opens with a w other than the
  one the frame before ended with; the stars the same through a close pass of the closest pair.

### E55. Under Orbital Force with no flight the passes round a pair on its metric leave the stream's field

Sources: E51 (12.12.2026): the waiting law of `scripts/laws/birth.mjs` under E55; `passedField`, `stationaryField` there;
`redrawStands` and `redrawWaits` of `step_birth.ts`, `layStream` of `newborn_swirl.ts`.

- **Now.** At Relativity 1, Pull Falloff 2 and Gravity 1, where the pair's metric moves a body, the field the passes
  leave on the step's model, six seeds of 300 added, reads 3.66 standard deviations off itself carried on three
  times the falls round a still pair of Size 0.5 (2.89 at seeds 7 to 12), 3.71 with Own Spin 0.5 (2.79) and 2.45
  with Spin 0.5; against the model's own stationary field 2.98 and 2.01. The widest is a band 5 to 6 twelfths of
  Field Depth from the middle: 148 bodies where carried on held 218 and the model's own field 204, and the band
  below it over (166 against 141 and 144), at both seed sets alike. At Relativity 0 the same law holds at every
  pair E47 and E51 read (2.29 to 3.37). E47 read the field at Relativity 0 alone.
- **Law.** The past is whole: the field is the renewal's stationary state, as an endless stream leaves it.
- **Target.** What the passes leave short at the pair's metric found on the step's model first `[inferred: a
  newborn's birth at the far end at its step of a pass in the metric's clock, or a pass's span against the cycles
  there; read the field after each pass against the model's own]`, then the passes or the births fixed there.
- **Done when.** The waiting law under E55 holds and is entered as a law, round a still pair and round a spinning
  one, and the page's wait where it changes is in `docs/past_cost.md`.

### E59. Past `GROWN_MOST` space's carry takes the growth the hole's well is held at

Sources: E56 (12.12.2026): `expanded`, `shellPace` and `handOver` in `step_expansion.ts`, the carry handed to
`handOver` in `step_space.ts`, their twins in `base_speed.ts` and `scripts/laws/step_model.mjs`.

- **Now.** Past `GROWN_MOST`, 0.3843 (Expansion times Size 119.8), a still hole keeps its last well, its turnaround
  radius and its lift (`units.ts`, the operator's standing word, 11.12.2026 and 12.12.2026), while space's carry and
  the carry `handOver` boosts by take the real H: at Expansion 15 round the default hole a body at rest in the carry
  is handed into the hole's frame at 1.0016 of McVittie's flow at the held growth, and the gap grows as the real
  growth over 0.3843 `[inferred]`, out to Expansion 128 and Black Hole Size's end.
- **Law.** McVittie's comoving observer moves at H R by its own clock, H the hole's growth; a hole held at one growth
  has one H within its reach.
- **Target.** Within a still hole's turnaround radius, and as a body crosses it, the carry takes the growth the
  well is held at; past the radius the field's own H.
- **Done when.** E56's two laws ("Space's carry hands a body into a still hole's static frame…", "Within a still
  hole's turnaround radius space carries a place at McVittie's flow…") hold within 0.01% at Expansion 15 and 128,
  E32's and E35's laws hold.

### E57. A knob that moves the pair, or a second hole that appears, is a cut for the holes' speeds

Sources: E53 and E54 (12.12.2026): the holes' speeds in `advance` (`scene.ts`, "How fast each hole moves", `holeMotion`),
`stepPair` (`companion.ts`, Orbit Phase and Distance moved by what the knob moved); docs/scene/companion.md, "A restart puts
the pair back".

- **Now.** The holes' speeds are the mean of their move since the last step, and a restart is a cut (E53). A jump of Orbit
  Phase or Distance, or a second hole made from Size 0 without a restart, moves the holes' places within a frame: a jump past
  half a horizon's radius reads as no motion, one past light's move in a frame as the pair's own velocities, and one below both
  as motion for that frame `[inferred: not measured]`. The field then meets two changes of the pair's field, the false speed and
  the true one after it, and keeps its momentum through one only where that frame reads the pair still (`s_pairStood`).
- **Law.** A hole's jump is no motion, and a sudden change of the field leaves a body its place and momentum.
- **Target.** A knob's jump of the pair, or a second hole appearing, a cut as a restart is (`holeMotion.stepped` false where
  `stepPair` moved the phase or the gap by a knob, or where there was no pair the step before), so its frame holds the pair still
  and the next keeps the momentum (E53, E54). Read first on the step's model: from a moving pair to the still one the cut holds,
  round a spinning pair, a body in an ergosphere whose u the still field gives no root `[inferred]`.
- **Done when.** A law beside "A restart is a cut for a pair": an Orbit Phase jump of 0.1 rad, a Distance jump of 0.5 and a
  second hole made from Size 0 move the holes at no speed in the frame after, and on the step's model the states within 1.1 r_s
  move under 1.3 c by their own clock over the 10 frames from it, spinning neither hole and at Spin 0.5.

### E58. Every law that runs a past round a pair on the step's model holds the pair still

Sources: E53 (12.12.2026): `stepModel`'s `past` (`scripts/laws/step_model.mjs`), which E47's passes and the law "keeps its
momentum as the pair sets off" pass alone; friction/checking.md, "A past round a pair on the step's model whose field met no
change as the frame began".

- **Now.** The card's past holds the pair still (`settleStepNumbers`) and its frames move it. The step's model runs a past
  round a pair with the frame's moving numbers wherever a law does not pass `past`: the falls and the crossings round a second
  hole in `scripts/laws/birth.mjs` (the field a past leaves in a growing space with a second hole, the far-end births'
  cycles round a pair), whose numbers then hold a field the card never steps `[inferred: which numbers move]`.
- **Law.** The model runs a past as the card does: the pair still through it, moving in the frames after.
- **Target.** Every law of `scripts/laws/` that runs a newborn's past round a pair on the step's model passes `past`, and steps
  the frames after with the frame's own numbers; each law's numbers before and after in the commit.
- **Done when.** No `stepModel` call that runs a past round a pair lacks `past` (the friction entry its Sources name deleted), and those
  laws hold.

### E61. Past a still hole's turnaround radius a body keeps its speed in McVittie's comoving frame

Sources: E60 (12.12.2026): `shellPace` in `step_expansion.ts` and `units.ts`, `ownClock` and `energySq` of `step_laws.ts`,
`climbed` of `step_light.ts`, `leftSpace` in `step_expansion.ts`; `docs/scene/flight.md`, "Each number is in its frame".

- **Now.** Past a lone still hole's turnaround radius R_t space carries a place at McVittie's flow by the far clock,
  the free fall that leaves R_t at rest (E60), and a body keeps its speed beside the carry, but its clock and the
  lengths it moves along are flat space's: the well 1 there (`holeWell`). The comoving observer's clock runs at the
  carry's pace against the far one, sqrt(g_0) / s at R_t, 0.964, 0.694 and 0.056 at Expansion 1.2, 10 and the most
  round the default hole, 0.994, 0.955 and 0.870 at 3 R_t: a body at rest in the carry has the comoving clock within
  R_t (E56) and the far one past it, a jump of its clock and of its light's climb across R_t as large as the carry's
  was. While space shrinks a body moving out against the carry stands where the carry outruns light, 1.0127 c / |H|
  at Expansion -3 and 1.087 at -10, where nature's horizon round the hole stands where g_tt is 0, 0.959 and 0.832 of
  c / |H| `[inferred: a body's own frame past R_t carrying it at light's speed there by the far clock]`. One moving
  out at gamma v 0.5 from 1.01 c / |H| turns at 0.807 and 0.795 of it at Expansion -3 and -1, where Kottler's geodesic
  turns at 0.758 and 0.780 (6.5% and 1.9% off; before E60 0.7985 and 0.7929, the law reading de Sitter's 0.790, the
  hole left out) `[inferred: the body's clock and lengths past R_t]`.
- **Law.** McVittie's comoving observer, at rest in the carry, keeps its own clock and lengths: its clock runs at
  the carry's pace against the far one, its radial lengths are 1 / s of the scene's (s = sqrt(1 - r_s / R), the
  areal radius against its own), and a body's clock beside it is boosted by the far clock's observer's speed against
  it, sqrt(1 - pace^2) inward.
- **Target.** Past R_t a body's clock (`ownClock`) is the carry's pace over its Lorentz factor against the far clock's
  free fall, (gamma + u_r sqrt(1 - pace^2)), u along the comoving frame's lengths; its light climbs out of that clock
  (`climbed`); nothing past R_t is bound (`boundTo`), as now; a shrinking space's horizon (`leftSpace`) stands where
  g_tt is 0 round the hole. Measured first on the step's model against McVittie's comoving frame out to a few R_t.
- **Done when.** A law: on the step's model a body at rest in the carry and one moving out and in at gamma v 0.5
  beside it, 1e-5 of R_t within and past it, at Expansion 1.2, 10 and 15, keeps its clock within 0.1% across R_t, and
  at 1.5 and 3 R_t its clock is the comoving frame's within 1%; the waiting law of `scripts/laws/birth.mjs` under
  E61 ("... comes in as deep as Kottler's geodesic does") holds; E32's, E35's, E56's and E60's laws hold, and "While
  space shrinks its horizon takes what rides out on it" with the horizon where g_tt is 0.
