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
  deviations off a field four times as old (the waiting law). With the field past Gravity Reach, `ORBIT_FALLS`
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
  Expansion times Size and is held at `GROWN_MOST` (0.375, Expansion times Size 117), short of Nariai's 0.385.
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

### E42. Two holes become one where their horizons meet, and neither passes light on the way

Sources: E36 (11.12.2026, `blast_echo_moving.ts`, the mirror row `echoMovingGrain, round a closing pair that
precesses`); `pair_clock.ts` (F27), `companion.ts` (Peters' closing), `scene.ts` (the holes' velocities the step
takes).

- **Now.** The pair's clock keeps two holes until their gap's fourth power is spent, a(t)^4 = C (t_c - t), so the
  gap closes at a' = -C / (4 a^3) and reaches 0 at the merger. Round the echo rows' closing pair (Size 1, 5.7 r_s
  apart at Inspiral 1 and Precession 1) the gap is 2.08 r_s 1.5 r_s / c before the merger, where the two
  horizons already overlap, and each hole runs at 0.19 c; at gap 1.21 at 0.90 c, at 1.03 at 1.45 c, at 0.97 at
  1.76 c with an acceleration of 19 c^2 / r_s, and on without bound. Each moving hole's own field is boosted
  (E36), its beta held below 1 at 0.999999 (gamma 1 000): every camera ray that sets out just after such a merger
  meets a pull a million times the field's round it (2.6 against 1e-6) and is thrown, 136 of the row's numbers.
  The step's hole velocities are the frame's differences of the same places, held only to half a horizon a frame,
  so a merger's last frames may hand the step speeds past light as well: not yet measured.
- **Law.** Two black holes are one once their horizons meet; no hole moves at or past light. Peters' closing
  holds while the two are apart and slow (the quadrupole's order); the plunge after it is shorter than a
  frame of the closest pair.
- **Target.** The pair's clock and the scene's pair merge where the horizons meet (the gap the sum of the two
  horizon radii), the closing refitted so that gap falls at the moment the scene's merger puts, every hole speed
  below light; the step's hole speeds measured over a merger's last frames, and held to the clock's own if they
  pass light.
- **Done when.** `echoMovingGrain, round a closing pair that precesses` holds and joins the turning pairs' row; a law
  holds every hole speed the clock and the step hand below light over the last second before a merger of the
  closest pair at Inspiral 1 and 300; the clock's laws (`clockHoles`, `scripts/laws/world.mjs`) hold as now.

### E43. A piece near a moving hole of a pair rides the turn of its boosted space

Sources: E36 (11.12.2026, `step_space_whirl.ts`, `step_pair_whirl.ts`; the waiting law of
`scripts/laws/birth.mjs`, "Near a hole of a pair that moves the step's pieces end where the metric's geodesic
does").

- **Now.** Where a hole of a pair moves, the step keeps a body's speed beside space's own, w = u + b T, and the
  piece rides space's velocity -b where it opens as a rigid motion turning at the turn of space there, each
  spinning hole's Kerr omega about its axis (`pairWhirled`'s `turn`). Round a moving hole the boosted shift has a
  curl of its own, the frame-dragging of a moving mass (of the order of r_s v / r^2 beside the hole), and its
  rate as the boost turns with the orbit, which a still hole has not: the ride takes none of it, so the rest of
  the piece carries that turn by T, which grows without bound near the horizon. On the step's model over 60
  frames the farthest a step ending within 3 horizon radii of a hole ends from the moving holes' geodesic is 0.57
  of its room round the close pair (Size 1, Distance 2.2), 0.27 with both spinning at 0.9 and 0.24 round Size
  0.7 (0.71, 0.49 and 0.36 over 120 frames), against a quarter, which the still spinning pair's law holds.
- **Law.** The geodesic of the pair's metric with each moving hole's own field boosted (E36).
- **Target.** The ride's turn the local turn of space's own velocity, half the curl of b in the space h with
  the boost's rate term, each moving hole's own in closed form beside Kerr's omega; or the piece bounded by the
  ride's error where it is not taken. [inferred: that the turn is what the pieces miss; to be measured first.]
- **Done when.** The waiting law holds: every such step within a quarter of its room, the three pairs.

### E44. A still hole's well holds up to Nariai's growth

Sources: E35 (12.12.2026): `GROWN_MOST` in `units.ts`, its comment; `docs/scene/flight.md`, "Growth is held to
`GROWN_MOST`".

- **Now.** A hole's growth H r_s / c is held at `GROWN_MOST`, 0.375 (Expansion times Size 117); past it a hole
  keeps the well, horizon and capture it has there. Its reason was the step's precision while its pieces were a
  tenth of the room between the horizon and the sphere a horizon takes at, which closes as the square of what is
  left toward Nariai's 2 / (3 sqrt(3)), 0.3849: 9.2e-5 r_s at 0.375. Since E35 a still hole's far clock is taken
  in the tortoise radius and no piece asks that room; what holds the number now is a float's precision of a place
  at the hole's depth, that room some 40 of its steps round the default hole.
- **Law.** Kottler's metric holds a still hole up to Nariai's growth, where its horizon meets the growth's own at
  the photon sphere.
- **Target.** `GROWN_MOST` raised toward 0.3849 as far as the card's float of a place keeps the room between the
  horizon and the capture sphere to a share of itself, the bound written over it with the share; or a place
  counted from the hole where that room is smaller than a float's step `[inferred]`.
- **Done when.** E32's laws ("In a growing space a still hole takes a body where its climb out of the well has left
  its light under half a level", "No body stands above a horizon in a space that grows or shrinks") and E35's
  falls hold at the new most; the mirror row `holeWell` holds there on the card.

### E47. Under Orbital Force with no flight the past round a second hole leaves the stream's field

Sources: E45 (12.12.2026): `scripts/laws/birth.mjs`, "Under Orbital Force with no flight round a second hole, the
past leaves a field that reads as one four times as old", waiting for this package; `orbitalSpan` and
`settleSteps` in `particle_simulation.ts`; `streamKind` in `newborn_swirl.ts`.

- **Now.** With no flight under Orbital Force round a second hole the past is the one without Orbital Force,
  `SETTLE_FALLS` (2) falls, and the field it leaves is still in step with its first births. Those at rest across
  the column are taken within the first fall (280 of 300 on the step's model) and made anew at the far end, every
  birth falls nearly as the last did, and the field breathes with that cycle until the spread the second hole
  gives the cycles mixes it. At Orbital Force 40, Relativity 0 and a second hole of Size 0.5 (20.8 r_s off), the
  bodies passing the second hole, 15 to 21 r_s from the main one at a tenth to a fifth of light's speed, stood at
  20 to 26 of 300 after two falls against 33 to 69 from four falls to 128, at every seed; the law, six seeds of
  300 added bin by bin, reads 7.82 standard deviations against 3.5. No body is held: each was made anew within
  two falls, at every age to 128. The age at which a field reads as the oldest one within the noise of 300 bodies
  (one seed, 2.5 or under) moves with the pair: 4 falls at Size 0.5, 8 at Size 0.1 and at Size 2, past 16 with the
  pair half as far apart (Distance 4, 10.4 r_s: 6.02 at 8 falls against 32, 3.21 at 16). As the second hole
  shrinks or closes on the main one the cycles' spread goes to one hole's, where the field stays in step for
  hundreds of falls (`ORBIT_FALLS`: 512 at Orbital Force 5 and 40, Relativity 1), so no count of falls short of
  that holds across the knobs.
- **Law.** The past is whole: the field is the renewal's stationary state, a body in a cycle drawn with weight its
  length at an age drawn evenly over it, as an endless stream leaves it.
- **Target.** The stream's own state round a second hole: the card runs the past in passes as it does round a
  spin whose axis is not the swirl's (`STREAM_REDRAWN`, each newborn born at its own step of a pass as long as
  the longest cycle), which leaves the renewal's state however slowly the cycles mix, its span from the far end's
  births stepped round both holes `[inferred]`; or, where that span cannot be bounded, `ORBIT_FALLS` falls as
  round one hole, measured at Relativity 0 and round the pair first (15.9 s of the page's past at the defaults,
  `docs/past_cost.md`).
- **Done when.** The law waiting for E47 holds, six seeds added; and the same reading holds at Size 0.1, Size 2
  and Distance 4.

### E46. Each hole's spin precesses at its own rate, and the spins turn each other

Sources: E41 (12.12.2026), `precessPair` and `precessionTurn` in `companion.ts`, `pair_clock.ts`.

- **Now.** Both spins and the orbit turn as one about J at (2 + 1.5 m2 / m1) |J| / r³, simple precession, whose
  law holds where one hole spins or the two weigh alike: the second's spin, counted (m2 / m1)² of its chi, turns
  with the main one's. Where both spin and Size is not 1 nature turns each at its own rate: the second's at
  (2 + 1.5 m1 / m2) L / r³, 1.8 times the scene's at Size 0.5, 4.1 times at 0.2. No yes stands over it (found by E41).
- **Law.** The precession equations to second post-Newtonian order, orbit-averaged (Kidder 1995, PRD 52 821, eq.
  2.4; Racine 2008): dS_i / dt = Omega_i x S_i, Omega_1 = ((2 + 1.5 m2 / m1) L + 0.5 (S2 - 3 (S2 . L^) L^)) / r³
  and the second's likewise, L turned so J moves only as the waves take L down along itself.
- **Target.** The plane and the two spins stepped as three vectors by that law over the step (a closed-form turn
  no longer holds: an integrator of a few pieces a step, on the main thread), and the pair's clock carrying the
  same state from checkpoints as it carries the turn now. Estimated: microseconds a frame, no pass of the card.
- **Done when.** A law holds the scene's plane and both spins against those equations integrated finely within
  1e-6 over a minute of Size 0.5 with both holes spinning at Inspiral 300; the laws of E41 hold.
