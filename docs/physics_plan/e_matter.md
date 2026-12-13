# E. Matter: where its motion leaves nature

The particles, the stars, the pair and the bodies. A package that changes the step's work a frame owes
`bench.mjs passes` before and after and its row in `docs/step_cost.md`.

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
- **Size.** Measured on the step's model and the step's light law (13.12.2026): a body let go at rest 4 r_s
  from the second hole of the default pair (Size 1, Distance 8), on the side away from the main, by eighths of
  a frame against that hole's own radial geodesic by the far camera's clock; one body lit white on a 1920 x
  1080 frame (r_s 33.3 px), its light the climb's and its motion's shift along the ray it leaves by (outward at
  Ray Image 1, square to its fall at Ray Image 0 seen side on), cut to 8 bits at a gamma of 2.2. At the
  defaults 0: the held body crosses from 1.046 of the horizon in 11 eighths, the geodesic's in 6.0 frames to
  `leastCapture`, each under half a level on every frame (0.48 and 0.32 at the floor), their places 0.63 px
  apart at most; side on at Ray Image 0, 0.51 levels (0.98 at Distance 4). Off nature's light the frames
  differ where the geodesic's body is still seen and the held one is gone: at Redshift 0 3.0 levels (5.2 at
  Distance 4, 8.0 round Black Hole Size 102, 10 to 27 side on), at Beaming 0 the body unshifted, 255 levels
  for 4.75 frames more, at Exposure +8 1.9 to 5.5 and at +21.5 83 to 255; round Size 102 (r_s 424 px) the
  two places stand 8.5 px apart while either is seen. Round a spinning second hole, which takes the body at
  the floor where its geodesic goes on to `leastCapture` 6.2 frames (spin 0.3) to 13.5 (0.998), a fall along
  its axis: 0 at the defaults (the 16 levels of Now are the climb's alone, before the motion's shift), at
  Redshift 0 5.5 levels (0.3) to 0.65 (0.998) the eighth after the floor, 255 at Beaming 0, seen up to 1.6
  px inside the floor. Not read on the card's frame: one body, the light before the bloom and the grade's
  knee, the other hole's slowing of the geodesic's clock (a twentieth) left out. So the package stands: under
  a level at nature's light, past it toward the ends of Redshift, Beaming and Exposure.
- **Law.** Near either hole alone the pair's metric is that hole's own, Schwarzschild's or Kerr's
  (`scripts/laws/birth.mjs`, "Near either hole alone"), which the step follows to the horizon by the hole's
  own law: the pull by its own clock, which knows no horizon, and round a spin the turn of space as a
  rotation.
- **Target.** Inside `PAIR_FLOOR` of a horizon the body moves by that hole's own law with the other's pull
  beside it, as round a pair off nature's knobs. Its speed is carried across the sphere both ways: the
  pair's is its place's rate by its own clock, Kerr's stands beside the turn of space and counts in s.
  Estimated: the crossing a few dozen operations once a body; inside, the single hole's cost. Its parts, read
  at `706d69d` (13.12.2026): `paired` in `stepSpace` false inside either floor and `captures` the capture
  radius again, which `step_space.ts` (379 of the step's 400 lines a part) has no room for; the speed handed
  back from w as a whirled pair's leaving does (`pairOwnTime`), the far clock the one-hole law's own at Far
  Clock 1 (`ownClock`, `kerrClock` and the tortoise's `ownSpan`); the same in `stepModel`
  (`scripts/laws/step_model.mjs`) and for the stars' floors (`surfaces` in `orbiters.ts`); and the laws of
  `birth.mjs` that count a body inside a floor as gone (the helical energy's, "Inside the sphere the metric is
  held").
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

### E64. Under Inertia below 1 the past's pieces near a horizon are as fine as the pull's change asks

Sources: E30, deleted as untrue on 13.12.2026 (the drag's own integral in the move left the field farther from the
drag's equation, its commit says by how much); the law waiting for this in `scripts/laws/birth.mjs`; `pieceSpan` in
`step_laws.ts` and its bound in `stepSpace`.

- **Now.** On the step's model a fall dragged at Inertia 0.9 meets the horizon at 0.7046 c in the past's steps of six
  frames, where the fall worked out exactly gives 0.7038 and pieces four times finer 0.7037; the move by the drag's
  own integral leaves it at 0.7046, so the speed is the pieces', not the move's. The law of the placed field tells
  since E14: a body stands by the far camera's clock down to 1.001 of the horizon, enough of them at that speed (8 of
  the whole past's faster than the placed field's fastest, where two draws of one stream give 7 once in 128). A
  piece is bounded by the body's own motion and its room (`pieceSpan`), and a dragged body is slower than a free one
  where the pull grows as steeply `[inferred: the cause]`.
- **Size.** Measured on the step's model (13.12.2026): 600 bodies of the waiting law's field (Base Speed 0, a column
  2 000 deep, the hole at its middle, a birth disc of 300, Inertia 0.9) over 3 600 frames, its pieces against
  pieces four times finer, projected on a 1920 x 1080 frame. In the past's steps of six frames a frame's offsets are
  0.020 px at the 95th percentile and 0.12 at the 99th, a body's farthest over its life 0.54 px for 90% and 0.66 for
  99%, 92 of 600 past half a pixel at some step; in 60 Hz frames 0.016 px for 99%. The main thread places this field
  by its exact fall and hands the card no past: a past the card runs under drag (round a spin, a second hole,
  Gravity below 0) shows its last step on the first frame, not measured there, nor the light of the bodies at the
  horizon, whose lapse is some 0.03 at 1.001 of it. Measured there under half a pixel and a step of an 8-bit
  channel, this goes under "Left as it is" with its law.
- **Law.** dv/dτ = a (flow − v) + b F: the step's pieces at their own fineness meet the horizon at the fall's speed,
  as pieces finer do.
- **Target.** The cause read on the model first: the pieces near the horizon under Inertia 0.9 against Inertia 1's
  at one place; then, if it is the bound, a bound that reads the pull's change along the piece beside the body's
  motion. Its rounds in the past (`took`) against master's.
- **Done when.** The law waiting for this holds and is entered as a law; the size measured where the card runs a
  past under drag; the past's rounds against master's in the commit.
