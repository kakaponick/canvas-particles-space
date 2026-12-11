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

### E33. The turn of space taken as a turn between two holes, on the sheet and for the stars

Sources: the readings of 11.12.2026 in the commit that entered this package (the step's model under each rule
tried); `scripts/laws/birth.mjs`, "Near a spinning hole of a pair" and "Near a lone spinning hole"; `pairSpun` in
`step_pair_kerr.ts`, `step_space_clock.ts`, `sheetFall` in `step_sheet.ts`, `stepOrbiters` in `orbiters.ts`.

- **Now.** Round a lone spinning hole the field's step takes the turn of space whole, at its rate where the
  piece's clock is read, and the room bounds the body's own motion alone (docs/scene/step.md, "A frame is cut in
  pieces"). Between two holes at nature's knobs the turn of space is the shift of the pair's metric, so it is part
  of the speed a body keeps: near a spinning hole's horizon that speed is 5 to 35 c by the body's own clock, nearly
  all of it the whirl round the hole, which the pieces follow round as chords, each no longer than a tenth of the
  room. On the step's model of a spinning close pair (Companion Size 1, Distance 2.2, Spin 0.9, Own Spin 0.9) 97%
  of the records take 2 rounds of the loop a frame, and a group of 32, which a card runs together, pays for its
  deepest: 6.1 rounds a record a frame and 27 a step of the past, where the records themselves take 2.15 and 3.1.
  The step there costs 1.70 of the step before the room at 24 000 particles and 4.6 at 200 000, and the past
  10.4 s (docs/frame_cost.md, docs/past_cost.md). Tried on the model at the pair's law, the farthest a step of
  the past ends from the geodesic as a share of its room (0.096, 0.031 and 0.19 by the room, the law's bound a
  quarter): the room bounding the move along the radius alone and the distance the rest, 0.82 to 8.5; with the
  move turning as the pull turns the speed, 1.5 to 12, and 0.43 to 0.86 at the room's own pieces; the clock read
  at the path's middle and not the chord's, 0.12 and 0.20 at the room's pieces; a tenth of the mean of room and
  distance, 0.15 and 0.71. Each is of the second order, and the error is the whirl's phase, across the radius.
  The sheet's fall and the orbiting stars' substeps still sum the turn from a piece's two ends beside a clock
  read at its middle and bound the turn's speed with the body's own: "At Far Clock 0 matter on the sheet near a
  fast spin is rushed" of docs/physics_plan.md is that bound.
- **Law.** The pair's metric (E18, docs/scene/companion.md, "The field of two holes"). In its 3 + 1 form a body
  moves by dx/dt = alpha v - beta: v its speed beside the space that turns, and beta each spinning hole's turn of
  space, a turn about its axis at omega(r, theta), which carries place and momentum round and is no force. v and
  the momentum beside the turning space stay finite to the horizon (E = alpha gamma + omega L), where the
  coordinate speed by the body's own clock does not.
- **Target.** Where both holes pull, the step keeps the speed beside the turning space, takes each spinning
  hole's turn of space as a turn of place and speed about its axis, omega where the piece's clock is read times
  the piece's far time, and kicks by the rest of the geodesic, the two holes' turns in halves about the move; the
  room then bounds the body's own motion as round one hole. Or, near one hole, Kerr's branch with the other
  hole's field as a force on the body's constants. The record's speed is converted where a body passes between
  the pair's law and one hole's (w). `pair_metric.ts` and the stars' `pairMotion` with it, the mirror rows, the
  step's model. The sheet's fall and the stars' substeps take the turn at the clock's middle and bound its speed
  by the distance, as `stepSpace` does. A draw of the past whose threads each take their own steps one after
  another, so a group pays the most of its threads' sums and not the sum of their mosts, is the past's part.
- **Done when.** "Near a spinning hole of a pair" holds at its thresholds and a step that ends near a hole takes
  under 30 rounds on average on the model, the lone hole's bound; `FIELD_STEPS` is what the pair then needs with
  no step rushed; the spinning close pair's step and past, by `bench.mjs passes`, replace their rows of
  docs/frame_cost.md and docs/past_cost.md; `measure().field.rushed` reads 0 for matter on the sheet 0.68 r_s
  from Spin 0.998 at Far Clock 0 and its entry of "Left as it is" goes; a law holds a star's whirl near a horizon
  to its geodesic.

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
stars' in `orbiters.ts`). Round a moving hole the metric's own surface where a body cannot move with the
hole stands outside the floor, out to 1.12 to 1.20 r_s: E36, whose boosted field reads the floor in the hole's
own frame.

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

### E32. Round a hole in a growing space the horizon is Schwarzschild and de Sitter's

Sources: E14's finding of 11.12.2026 (`expanded` and `shellPace` in `step_laws.ts`; `docs/scene/flight.md`,
"Space grows between the flight's matter").

- **Now.** Space's growth carries the flight's matter from the field's middle, H times its distance a second,
  slowed near a hole as light is along the radius, (1 − r_s / R) (E14: carried at H R whole, a body the far
  camera's clock had slowed near a horizon was carried out as fast as it fell and stood there for good). So
  every fall ends at the hole's own horizon, r_s, with Schwarzschild's climb, far clock and shadow, whatever
  Expansion. The hole stands wherever the scene puts it, and off the middle space streams past it, where
  nature has no hole held against the growth.
- **Law.** A mass in a space growing at a steady rate H (Kottler 1918; McVittie's metric at a steady H):
  g_tt = 1 − r_s / R − (H R / c)². By the far camera's clock a fall ends where that is 0, outside r_s by
  (H r_s / c)² of it while that is small: 0.1%, the margin a horizon takes a body at, at Expansion 1.2 a second
  round the default hole (0.22 at Size 44), 8.4% at Expansion 10, and at H r_s / c = 2 / (3 sqrt(3)), Expansion
  times Size 120, the hole's horizon meets the growth's own at 1.5 r_s and past it nothing falls in. Light
  climbing from there arrives infinitely red.
- **Target.** The climb, the far clock and the surface of no return take the growth's term, within a hole's
  reach and gated on Expansion; the shadow a far camera sees is worked out with them. A few operations a
  particle, no pass.
- **Done when.** A law: round the default hole at Expansion 10 a body lit white is under half a level of the
  screen where it is taken, 1.084 r_s out, and a fall from rest 2 r_s out takes the far time of Schwarzschild
  and de Sitter's geodesic there, within a frame; "No body stands above a horizon in a space that grows or
  shrinks" (`scripts/laws/birth.mjs`) still holds.

### E35. By the far camera's clock the last of a fall is stepped along the tortoise radius

Sources: E14's finding of 11.12.2026 (the law waiting for this in `scripts/laws/birth.mjs`, "Near a lone
spinning hole no step of the past takes more rounds"; `pieceSpan` and `fieldRoom` in `step_laws.ts`;
`docs/frame_cost.md`, "The field's step").

- **Now.** A piece crosses a tenth of its room along the radius (`pieceSpan`), and by the far camera's clock a
  body nears a horizon by the same share of its room in equal times, so every e-fold of the room costs ten
  pieces however little of it is left: 39 from 1.05 of a still horizon to where a horizon takes a body since
  E14, 1.001. Round a lone spinning hole, where the room bounds a body's own motion whichever way it goes, a
  step of the past takes up to 157 rounds at Spin 0.9 (87 before E14) and 25 on average (20); at the defaults
  the step's pass takes 105.0 µs a frame against 103.1.
- **Law.** By a far camera's clock a body's speed along the radius is dr* / dt, r* the tortoise radius,
  dr* = dr / (1 − r_s / r), and (r² + a²) dr / Delta round a spin: near a horizon every fall runs at light's
  speed in r*, evenly.
- **Target.** Where Far Clock slows a body's clock the move along the radius is taken in r*, a closed form
  both ways round a still hole (r* = r + r_s ln(r / r_s − 1), and back by a Newton step or two), so the room
  no longer bounds a piece along the radius and the last of a fall takes a piece or two a frame. Estimated: a
  logarithm and an exponential a piece near a horizon, gated on Far Clock and on the room.
- **Done when.** The law waiting for this holds; the far-clock falls on the card end in the geodesic's frame
  as they do (`docs/scene/step.md`, "One step"); the step's time at the defaults and round Spin 0.9 against
  master's is in the commit and in `docs/frame_cost.md`.

### E36. Near a moving hole of a pair the field is the hole's own, boosted

Sources: the reading of `measure().fastest` round a moving pair (11.12.2026: the law waiting for this in
`scripts/laws/pair.mjs`, "A body can move with a moving hole"; `pointOf` and `spunMetric` in `pair_metric.ts`,
`pairPull` and `pairPace` in `step_pair.ts`, `pairSpun` and `pairSpunPace` in `step_pair_kerr.ts`; E17's
motion terms, `docs/scene/companion.md`, "The field of two holes").

- **Now.** Each hole's space, r_s / (r − r_s) n n, is laid as if the hole stood still, and its motion adds
  terms of first order in v (the lapse's −(r_s / r)(v² + (n · v)² / 2) / c², the shift −(r_s / r)(v + (n · v)
  n) / c). They part from the boosted hole's where r_s v / c nears r − r_s: there the vector the hole moves
  along, (1, v / c), turns null outside its horizon, so a body moving with the hole has to outrun light. That
  surface stands out to 1.116 r_s round a hole alone at 0.119 c (the default pair's second hole; 1.126 beside
  its main hole) and 1.202 at 0.21 c (Size 1 at Distance 2.2), past `PAIR_FLOOR` and the sphere a horizon takes
  at. (−g_00 itself falls below 0 along the motion, out to 1.021 r_s at 0.119 c and 1.066 at 0.21 c, as round a
  boosted hole; the step's clock takes the root that runs on there, and since this package was entered its twin
  in `pair_metric.ts` does too.) Bodies cling to it for good by the far camera's clock while their own clock's
  speed grows 2.4 to 2.7 times a frame. On the step's model the fastest reads 5e3 to 9e6 c after 20 steps (1 500
  and 3 000 first particles) and 1.5e16 c after 180 round the
  default pair, spinning or not, 1.3e16 round Size 1 at Distance 2.2 and 4e25 with both holes at Spin 0.9;
  pieces 4 and 16 times finer give the same to three digits, so it is the metric's, not the pieces'. The same
  pairs held still read 2 to 3 c, 18 c round spins 0.9 and 0.7. On the card `measure()` read 1.5e7 c by step 98
  and 7.0e9 c from step 238 round Size 0.7 at Spins 0.9 and 0.7, and the step left 39 floats that are no number
  round Size 1 at Distance 2.2 and 165 with both at Spin 0.9 in some 120 steps of 24 000 particles (`node
  scripts/step_pair.mjs same`, as b52f2438's change read them); `measure()` read 3.2e14 c there with both holes
  at Spin 0.9, 2 records no number at steps 94 and 333, which it read as no hole before it counted them apart. `measure()` counts such records apart (`unfinite`) and reads the rest.
- **Law.** A hole carries its field: near it the metric is the hole's own, Schwarzschild's or Kerr's
  Lorentz-boosted to its velocity, whose vector (1, v / c) is null at its horizon (round a spin at its
  ergosphere), contracted along v and nowhere farther out; what the two share stays first post-Newtonian.
- **Target.** Each hole's own field laid boosted, in a form a boost carries whole (Kerr and Schild's, η + H l
  l, regular at the horizon) `[inferred]`, its first order in v the motion terms that hold Einstein's equations
  now (`scripts/laws/pair.mjs`, R_00 as c^-6 and R_0i as c^-5 round a pair on Kepler's circle), so far from the
  holes the field stays what it is. `PAIR_FLOOR` and the capture sphere are read in the hole's own frame (E31,
  E35 read the same radius). Estimated: a boost of the place and the velocity a hole an evaluation, some
  thirty operations, behind a hole that moves.
- **Done when.** The law waiting for this holds; on the step's model over 120 steps of the first particles of
  Size 0.7, of Size 1 at Distance 2.2, and of both at Spin 0.9, every step that ends within 3 r_s of a hole ends
  within a quarter of its room of where the boosted holes' geodesic, followed by RK4, puts it (the bar of the
  spinning pair's law in `scripts/laws/birth.mjs`); `node scripts/step_pair.mjs same` counts no float that is
  no number in those scenes, and `node scripts/measure.mjs` reads `unfinite` 0 over 600 steps; the step's time
  round a close moving pair against master's is in the commit.

### E37. From q = 4 to 6 the surrogate's share stands for what the spins in the plane add

Sources: E28's change (`kickPair` in `companion.ts`, `waveKick` in `remnant_fit.ts`; `docs/scene/waves.md`, "The
merger"); the law waiting for this in `scripts/laws/pair.mjs`, "From q = 4 to 6 a pair with its spins along the
orbit".

- **Now.** From q = 4 to 6 the kick is NRSur7dq4Remnant's by its share and the wave's kick with the fit's
  superkick by the rest (`remnantShare`). The surrogate extrapolates there, the kick of the pair with the same
  spins along the orbit too, which NRHybSur3dq8's wave holds to q = 8: with spins of 0.7 and -0.5 along the orbit
  it parts from the wave by 13 km/s at q = 4, 38 at 5 and 67 at 6, 28 of them along the axis, where symmetry
  leaves no kick; with spins of 0.8 it kicks at 59 km/s at q = 5 where the wave has 13. So the scene's kick stands
  up to 30 km/s from the wave's (spins of 0.8, q = 4.55: 39 km/s against 13; 21 at spins of 0.7 and -0.5), 7
  without spin.
- **Law.** The kick of a pair with its spins along the orbit is the momentum its wave carries off wherever a
  model trained there holds the wave; what the surrogate alone holds is what spins in the plane add to it.
- **Target.** Past q = 4 the kick is the wave's, and the surrogate's share stands for three readings of it: its
  kick for the pair, less its kick for the pair with the same spins along the orbit, and what it stands off the
  wave's by at q = 4, where it is trained, so the kick passes q = 4 without a step; the fit's superkick takes
  the rest of the axis as now. [inferred: that what the surrogate's kick for a pair stands off its kick for the
  aligned pair by extrapolates past q = 4 better than its kick whole; no number here says so yet] Two more
  readings of the surrogate a merger from q = 4 to 6: 3 ms where it takes 1, on each frame a knob of the merged
  pair moves.
- **Done when.** The law waiting for this holds: from q = 4 to 6 the scene's kick for spins along the orbit never
  stands farther from the wave's than the two models stand apart at q = 4; the kick steps at neither end;
  `docs/advance_cost.md` holds the kick's new cost.
