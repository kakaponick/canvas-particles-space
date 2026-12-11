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

### E33. Round a spin: a piece's bound on the sheet, a star's whirl by its geodesic, the past's draw by thread

Sources: the readings of 11.12.2026 in the commit that landed this package's first part, the whirl between two
holes (docs/scene/companion.md, "Where a hole spins the step keeps a body's speed beside space's own"); `sheetFall`
in `step_sheet.ts` with `scripts/laws/sheet_matter.mjs`; `stepOrbiters` in `orbiters.ts`; `pieceSpan` in
`step_kerr.ts`; `scripts/laws/birth.mjs`, "Near a spinning hole of a pair".

- **Now.** Where both holes of a spinning pair pull, the step keeps a body's speed beside space's own and rides
  the whirl whole. Four things stay.
  - **The sheet's fall** sums a spinning hole's turn from a piece's two ends and bounds the turn's speed by the
    room with the body's own. Read at the clock's middle at the same pieces, the turn moves nothing its laws
    read: E and L do not read a turn about the axis, and a circle's rate moves by 4% of its gap. So the sheet's
    error is its own motion's, and the turn's speed in the room is what keeps its pieces finer near a fast spin.
    In doubles, the plunge from the last stable orbit against a spin of 0.998, then with it, then a circle
    0.68 r_s from it (the widest change of E or L, or the circle's widest gap, and the most pieces a 60 Hz frame
    took at Far Clock 1; then that circle at Far Clock 0):

    | The bound of a piece | Against 0.998 | With 0.998 | The circle | The circle, Far Clock 0 |
    |---|---|---|---|---|
    | the room over the faster of its own speed and the turn's (now) | 7.0e-4, 38 | 1.7e-6, 37 | 2.0e-4, 23 | rushed, lost |
    | its own by the room, the turn's by the distance, the lesser (`stepSpace`'s) | 1.02e-3, 15 | 1.0e-5, 15 | 1.3e-3, 10 | 1.4e-3, 65 of 96 |
    | the two shares squared and summed | 8.0e-4, 15 | 8.5e-6, 15 | 6.3e-4, 13 | 7.2e-4, 90 of 96 |
    | the two shares summed | 4.6e-4, 19 | 5.0e-6, 18 | 3.2e-4, 18 | rushed |

    The law's bound on E and L is 0.001, which the second row stands at (0.00098 and 0.00099 as a card rounds
    it). Under every row the plunge with a spin of 0.998 at Far Clock 0 still rushes inside its last stable
    orbit, 0.62 r_s (7 to 38 of its frames): "At Far Clock 0 matter on the sheet near a fast spin is rushed".
  - **The stars** between two holes move by `pairMotion`, the whirl inside the speed they keep, in substeps of
    0.12 r_s / c, 24 a frame at most: near a spinning hole's horizon a substep follows the whirl as a chord.
    Round one spinning hole their turn is summed from a substep's two ends beside a clock taken at both, one
    rule for both, which runs back as it ran forward.
  - **The past's draw** runs a group of the card's 32 threads through each step together, so a group pays the
    sum of its steps' deepest bodies: on the step's model of a spinning close pair 18 to 24 rounds a record a
    step of the past, where a step that ends near a hole takes 16 to 22 on average and 103 to 304 at most.
  - **A whirled piece's width** is the room (`pieceSpan`'s `wide` round a spin). On the step's model of the
    pair's law, the farthest a step of the past ends from the geodesic as a share of its room, E^2's change
    and the rounds a group pays, over its three pairs: the room, 0.045, 0.009 and 0.035, 0.018, 0.016 and
    0.019, 18 to 24; twice the room, 0.045, 0.025 and 0.058, 0.031, 0.025 and 0.040, 14 to 16; the geometric
    mean of room and distance, 0.045, 0.018 and 0.051, 0.022, 0.027 and 0.098, 13 to 15; the distance, 0.046,
    0.068 and 0.43, past the law's quarter.
- **Law.** Kerr's geodesic in the equator (docs/scene/sheet_matter.md); the pair's metric and the speed beside
  space's own, w = u + b T (docs/scene/companion.md).
- **Target.** The operator's word on the sheet's bound and on the whirled piece's width, each a trade of
  pieces for what the laws read. The stars between two holes keep w and ride the whirl as the step's pieces do
  (`pairWhirled` of `pair_metric.ts` is the step's twin), their substeps bounded as a piece is. A draw of the
  past whose threads each take their own steps one after another, so a group pays the most of its threads'
  sums and not the sum of their mosts.
- **Done when.** The sheet's laws hold at the bound taken, and "At Far Clock 0 matter on the sheet near a fast
  spin is rushed" says what still rushes; a law holds a star's whirl near a spinning hole of a pair to its
  geodesic; the spinning close pair's past, by `bench.mjs passes`, replaces its row of docs/past_cost.md.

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
`pairPull` and `pairPace` in `step_pair.ts`, `pairWhirled` in `step_pair_whirl.ts` (the step's, where a hole
  spins, since E33), `pairSpun` and `pairSpunPace` in `step_pair_kerr.ts` (light's); E17's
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
  scripts/step_pair.mjs same`, as b52f2438's change read them; with E33's whirl ridden whole, 42 and 45 where the
  step before read 42 and 186); `measure()` read 3.2e14 c there with both holes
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

### E40. Near a hole in a growing space a body moves on Kottler's geodesic

Sources: E32 (11.12.2026): the law waiting for this in `scripts/laws/birth.mjs`, "In a growing space a fall into a
still hole takes the far camera's time of Kottler's geodesic"; `expand`, `shellPace` and `hubbleDrag` in
`step_expansion.ts`; the friction log's entry "A carry that dies at a horizon slower than the fall does"
(`.claude/skills/space-scene/references/friction/scene.md`).

- **Now.** Space's carry from the field's middle and Hubble's drag on a body's speed beside it are de Sitter's
  push in flat space, Newton's law of it exactly. Within a hole's turnaround radius the carry is slowed by the
  hole's well (`shellPace`) and the drag is not, while the body's clock and light are taken as those of a body at
  rest beside the hole: on the step's model a body let go with no speed of its own 2 r_s from the default hole is
  made anew in the frame Kottler's geodesic ends in at Expansion 1.2 (18 against 17.5) and 3 (19 against 18.6),
  3 frames late at 5 (31 against 27.8). Matter in orbit, on the sheet, in a shape or a jet and the orbiting stars feel
  no push at all: in nature nothing stays bound past the turnaround radius, 8.1 r_s round the default hole at
  Expansion 1.2 and 3.1 at 5, where the scene's discs and stars orbit on.
- **Law.** Within the turnaround radius the hole's static frame is Kottler's: a body's speed beside the hole w =
  dR / dtau moves by Schwarzschild's pull and the growth's push H^2 R along the radius (their terms in the angular
  momentum cancel), and its clock against one at rest at the turnaround radius is g / (E sqrt(g_0)), E^2 = w_r^2 +
  g (1 + w_t^2), g = g_tt and g_0 its top: in the well's own share F = g / g_0, F / sqrt(w_r^2 / g_0 + F (1 +
  w_t^2)). A scratch model of that law, stepped so, ends the falls above within 0.01 of a frame of the geodesic.
  Kottler's static space parts from flat space along the radius by the root of g_0 at the turnaround radius, where
  the hand-over to the carry stands.
- **Target.** Within a lone still hole's turnaround radius the step keeps a body's speed beside the hole and
  pushes it by H^2 R, by the clock above, bound matter and the stars too; across that radius its speed is handed
  over by the carry there, a mark of the record saying which frame it is kept in, so a radius that moves with
  Expansion, Size or the hole hands it over too. Estimated: a few operations a piece within the radius, and a mark.
- **Done when.** The law waiting for this holds; a circle round the default hole beyond its turnaround radius at
  Expansion 1.2 is not held, one within it is, on the step's model; "No body stands above a horizon in a space
  that grows or shrinks" still holds.

### E41. The orbit's plane precesses about a J that keeps its way, its phase carried in the plane as it turns

Sources: F27 (11.12.2026, `pair_clock.ts`, which lays the light's pair by these laws as the scene keeps them);
`scene.ts` (the plane carried by `turnOnto`), `companion.ts` (`precessPair`, `precessed`).

- **Now.** Each frame the plane is taken from where Orbit Tilt sets it by the shortest turn onto where precession
  has turned its normal, and the pair's phase counted from there; the turn is about J worked out afresh each step
  from that tilt's normal and the knobs' spins with the orbit's L as the gap now gives it. The shortest turn
  from a fixed normal is not the frame the plane is carried in as its normal circles J: the two part by the
  cone's own angle, 2 pi (1 - cos theta) of the orbit's phase a round of precession, 0.44 rad round the closest
  pair at its Orbit Floor with the main hole at Spin 0.9, 100 degrees off the orbit's axis (theta 21 degrees, a
  round 1 530 r_s / c), and the shortest turn's own twist about the normal adds to the orbit's rate as the turn
  grows. Under Inspiral L shrinks and the J laid from the tilt's normal swings in space with it, the whole
  pair turned about the new J by all the precession so far: round the default pair at that spin J stands 15
  degrees off the tilt's normal at Distance 8 and 30 at its Orbit Floor.
- **Law.** Simple precession (Apostolatos et al. 1994): J keeps its way while L and the spins circle it, the
  opening of L's cone growing as L shrinks (dJ / dt = dL / dt along L); the orbit's phase turns at Kepler's
  rate in the plane as it is carried, with no turn of its own about the normal (Boyle et al. 2011, the frame of
  least rotation).
- **Target.** The plane and the spins carried about J step by step in closed form over the step, J's way kept and
  its length what L and the spins give, the phase counted in the plane so carried; the pair's clock
  (`pair_clock.ts`) and its mirror row take the same law, so the light's pair stays the scene's.
- **Done when.** A law holds the scene's plane against simple precession integrated finely: J's way within 1e-6
  over a minute of the closest pair at Inspiral 1, the phase against Kepler's in the carried plane within 1e-6
  rad; the pair's clock's law against the scene's steps holds as now; a second in 60 and in 240 frames ends
  alike (`scripts/laws/world.mjs`).
