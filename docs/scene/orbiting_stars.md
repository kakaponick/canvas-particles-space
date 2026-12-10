# Orbiting stars

They leave lines, not a picture.

- `stepOrbiters` (`src/lib/orbiters.ts`) integrates at most `MAX_ORBITERS` stars in the scene's three coordinates, each born in the hole's `equator` tipped about a node of its own, then moved by its motion alone, so a spin axis that turns later precesses its orbit.
- It hands the renderer one row a frame (a new one every `STRETCH_SECONDS`, three numbers a point), which goes up in one `bufferSubData` into a ring of rows; the orbit program draws the whole layer anew each frame round the hole at the camera's zoom, turned by the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`; none with 3D off), and the composite reads it only while `u_orbits` is 1. How a trace ages (`dimmed`) is told in `orbiters.ts`.
- A star's place is in Schwarzschild radii of the main hole as it is now and its velocity the proper one, in c (GM = 0.5). Its time runs by the world's light (`world.light`), Orbit Speed times: 1 is the real thing, a negative one runs it backwards.

Its laws are the field's step's (docs/scene/step.md, "One law of gravity for the field and the stars"):

## One pull for either hole, the field's

`bodyPull` gives a body's pull on a star, the step's law for what keeps its speed (`pullAt` and `wellPull`, `spunPull` and `dragAt`), with its knobs: Gravity, Pull Falloff, Relativity, Frame Drag and Drag Falloff. Each hole pulls by it about itself, a body of its mass and its Schwarzschild radius, the star's speed taken beside the hole; the mirror row `bodyPull` holds it to the step's text.

- At nature's knobs round a hole that does not spin it is the Schwarzschild geodesic's, exact in the star's proper time: -(GM / r^3) (1 + 3 L^2 / r^2) times its place, L = |x cross v| about that hole. Gravity multiplies Newton's part, Pull Falloff is the power it falls by from the edge of the shadow of a hole that heavy, Relativity the share of the term.
- The kick is each hole's pull for half of it, the main hole's own motion's for the whole, then each hole's again in the opposite order. A pull along its radius leaves the angular momentum about its hole as it was, so each share is exact and the kick is its own mirror: the leapfrog runs backwards exactly, and a negative Orbit Speed reverses the orbits.
- While the hole forms (Black Hole Formed) the stars feel the mass it has so far and are taken at its surface so far, as the field is.
- A new orbit's energy and angular momentum come from its two turning points in the effective potential of that pull, -GM / r + L^2 / (2 r^2) - GM L^2 / r^3 at nature's knobs (`spawnOrbiter`), for the main body's mass; a pass asked for where the potential still falls inward, inside (3 + e) / (1 + e) r_s at nature's, takes Newton's angular momentum and falls in.

Checked (`pnpm test`, `scripts/laws/stars.mjs`, by the star's own clock but where a law names the far camera's): the pericentre turns 6 pi GM / (c^2 a (1 - e^2)) a pass; energy and L hold over 1000 turns with no drift; a circle of 2.5 r_s moved inward falls in while one of 4 holds; at Relativity 0 an orbit keeps its long axis, and at Gravity 4 one goes round in half the time; a thousand frames forward and back return a star to its place, by its own clock and by the far camera's. A change to a pull or the kick is run against them.

## The spin

Round a spinning hole a star moves by Kerr's law, the field's ("A step is a half kick, the move and a half kick"), from `kerr_orbit.ts` itself, in the body's own r_s and double precision: the constants where a substep starts, held through it, half a kick, the straight drift, the substep's whole turn of place and velocity about the spin's axis, half a kick. Frame Drag multiplies the turn of space and its push and Drag Falloff steepens both, Relativity takes its share of the rest of the turn and of the pull, as the field's step has them. What is per the star's own time (a hole that does not spin, the main hole's own motion) is counted in s by Relativity's share of Sigma / r^2. With Gravity at 0 or below nothing spins.

- A new orbit round a spinning hole at Gravity 1, Pull Falloff 2 and Relativity 1 is Kerr's of the same turning points and tilt (`orbitHeld`: Schwarzschild's orbit carried to the spin by Newton's method on Carter's R), its velocity that orbit's where it starts (`orbitMotion`); away from those knobs, or where the spin leaves none bound, it keeps the orbit of a hole that does not spin.
- A star's light climbs out by the lapse of a clock that does not turn against space there (`kerrLapse`), and Far Clock reads Kerr's d tau / dt (`kerrClock`).
- `measure()` reads such a star by the same law (`measureStars`): its energy (E^2 - 1) / 2 of Kerr's E, its angular momentum sqrt(L^2 + Q), its turning points the zeros of Carter's R (`scripts/laws/measure.mjs`).

Checked (`pnpm test`, `scripts/laws/kerr_matter.mjs`): a circle in the equator goes round in Kerr's 2 pi / Omega with the spin and against it and keeps its radius; a star 1.2 r_s out, outside spin 0.9's last stable orbit, holds for 50 turns where round a still hole it falls in; the node of a tipped orbit turns at Lense-Thirring's rate less the quadrupole's; a tilted, eccentric orbit round spin 0.998 follows the geodesic followed directly in Boyer-Lindquist coordinates, to the second order.

## The second hole

The second hole pulls by `bodyPull` about itself, its own spin and all (`StarSecond`), from where it stands as it moves through the frame: from where it stood at the frame before to where `advance` places it now, at the speed that takes it there in the stars' time, beside which its laws read the star's speed. A move that would outrun light (a cut, or a pair kept by a clock of its own) stands it where it is now. Its mass is what the main hole has not taken of it yet (`pair.merged`), in the main hole's grown mass (`pair.growth`), so the two weigh the pair less what its waves carried away, all the way into one (`leaveMass`).

- The stars ride the main hole, whose own motion is taken away: the two turn about their centre of mass at the rate the line between them turned over the frame (`pairTurn`, pairTurned's), so the frame's acceleration is the second's share of the mass times rate² times that line across the turn's axis, whatever turns the pair (Kepler's rate, Pair Orbit Speed apart from the stars' Orbit Speed, a clock of its own), and none while the pair stands still.
- It takes a star at its own surface of no return, Event Horizon of its own horizon (`noReturn`), which a planet in the main hole's stead does not move (`pnpm test`).
- Off nature's knobs, or with a spin, the two pulls are added, each hole's term about itself, which keeps no energy round two: the other's pull turns the angular momentum each term is taken with.

Checked (`pnpm test`, `scripts/laws/stars.mjs`): a star round a second hole of a quarter of the main one's mass turns its orbit at Schwarzschild's rate for that mass, to the geodesic's next order within 0.01%.

## Round a pair, the pair's own metric

Where both holes pull at Gravity 1, Pull Falloff 2 and Relativity 1 and neither spins, a star moves on the geodesic of the pair's own metric, the one the field moves on there (`pairMotion` of `pair_metric.ts`, the twin of the step's `pairPull` and `pairPace`, which the mirror rows `pairPull` and `pairPace` hold to it): one law for the field and the stars.

- In the main hole's frame (`layPair`): the holes about their centre of mass, each moving and accelerated at its share of a circle's motion at the frame's rate, as the field's `pairHoleAt` moves them, the second placed where the frame moves it; the star's velocity in the coordinates is its own plus the main hole's times dt / dτ, and its acceleration the geodesic's less the main hole's times (dt / dτ)² and its velocity times d²t / dτ².
- Each hole is 2 G M / c² across by its pull (its mass in the stars' unit) and taken no nearer than its surface, or `LEAST_CAPTURE` of that size where Event Horizon takes nothing, inside which the metric's space has no meaning.
- The kick that closes a substep is taken at the speed it leaves, found by one round from the speed the opening kick's acceleration would leave; the opening acceleration is the one the pace there was worked out with. Far Clock's pace is the metric's, 1 / (dt / dτ).
- `pairMotion` allocates nothing: a pair is a row of numbers (`PAIR_ROW`), a body another, what a point of the field is lives in the module's arrays.

Checked (`pnpm test`, `scripts/laws/stars.mjs`): a star round a still pair 10 r_s apart, passing 4.1 r_s from a hole, keeps E² over 1 000 frames to 1.1e-6, 4.00 times closer at substeps half as long, where the two pulls added move it 6 900 times as far, and its clock's pace is `pairPace` to 1e-5; round the pair on its circle, by the far camera's clock, a star in the main hole's frame lies within 2e-5 r_s of the geodesic followed directly about the centre over 1 000 frames (1.3e-5), where the two pulls added part from it by more than 1 r_s.

Gated: the pair's metric behind both holes pulling at nature's knobs (`onPair`); a still pair's motion terms are zeros.

## Far Clock

Far Clock (`gravityFarClock`) runs a substep by the far camera's clock, at the pace 1 + Far Clock (d tau / dt - 1) of each hole, d tau / dt = (1 - r_s / r) / sqrt((1 - r_s / r) (1 + u_t^2) + u_r^2) with the star's speed beside it (Kerr's round a spin), 0 at a horizon and inside, the slowing a speed alone gives taken once where two holes pull, as the step takes it.

- The pace is taken at both ends of a substep, whose length is the frame's share times their mean: found by rounds of the substep until two lengths agree to a millionth of themselves (`PACE_AGREED`, eight rounds at most, 1.2 to 1.4 of them), the first guessed from how the pace moved over the substep before. So the way back from where a substep ended is the same length, and the leapfrog is its own mirror by the far camera's clock too: a thousand frames forward and back return a star within 5e-8 of a radius, the law 1e-6 (`pnpm test`). Round a spin the constants held from a substep's start part the two ways by the leapfrog's own order.

## Capture is at the horizon's sphere, wherever along a move

Event Horizon (`horizonScale`) of Schwarzschild radii from the centre by the true distance, never nearer than `LEAST_CAPTURE` while above 0, or a planet's surface where that is larger; the second hole's own. Each substep's straight move is tested against each hole's sphere in the hole's own frame, and each hole's tides (Tidal Radius) outside its surface, as the field's step tests a move (`sphereMet`, the twin of `horizonMet`): what a move carries within one anywhere along it is taken, or torn, where it met it, moving at its substep's two ends' velocity in the share of the move it met it at, and a new star takes its place. Escape (Orbit Escape) is tested after each substep.

- Checked (`pnpm test`): at Black Hole Size 1%, where a 60 Hz frame is 5.2 r_s / c, every star aimed at the hole from 3 to 30 r_s out is taken on its way in, by its own clock and by the far camera's; tested once a frame, 88 of 186 went through it by their own clock.
- A star's light is dimmed by its climb out of each hole's well, (1 - r_s / r)^(2 Redshift), round a spinning hole by `kerrLapse`.

## A star is torn where its size and mass say

A star of radius R and mass M_star (Star Radius and Star Mass, powers of ten of the main hole's r_s and mass as the settings give it, carried into the stars' unit as the hole grows) is torn where the hole's tide across it outgrows its own pull, Tidal Radius times r_t = R (M_hole / M_star)^(1/3) (`tidalRadius` in `tidal_debris.ts`): round the main hole by the mass it has so far (a planet's own in its stead), round the second by its own. A star whose r_t lies inside the surface that takes it is swallowed whole. A new star whose orbit reaches past the main hole's r_t is born outside it (`spawnOrbiter`): one inside would have been torn coming in. One star a frame is torn; the stars move as points the holes do not feel.

- Its debris is Debris Share of the field, tracers of the star's mass (`burstBirth` in `step_birth.ts`): each stands at a place of the star drawn by its mass (`debrisOffset`), the star a polytrope of Star Index whose table of radii along its mass (`starTable`, Lane and Emden's equation solved by RK4 when the index changes, 3 ms at 4.9) is the step's `u_starTable`, and moves at the star's velocity there: the frozen-in spread, the hole's potential across the star giving its pieces energies G M R / r_t^2 each way of the star's. Debris Spread multiplies that spread, each piece sped or slowed along its motion beside the hole that tore it by Debris Spread less 1 of the tide's energy across its place, the field's pull of that hole the other way (`tear` in `orbiters.ts`, `debrisSpeed`).
- `measure().field.debris` reads the debris's energy about the main hole as a star's: its mean, deviation, half-width and the share bound.

Checked (`pnpm test`, `scripts/laws/stars.mjs`): a star falling straight in is torn at r_t to 1e-9, in frames of 0.3 to 100 r_s / c, at Tidal Radius 2 at twice it, round a planet of a quarter of the hole's mass and round a second hole of a quarter of the main one's at 0.5 (250)^(1/3) r_s, and swallowed whole where r_t lies inside the horizon; 128 stars on orbits from 5.2 to 99 r_s round an r_t of 20 are all born outside it; the table places a piece within 0.2% of the star's radius of where Lane and Emden's solution has its mass at indices 0 and 1, and gives their <r^2> / R^2 (3/5, 1 - 6 / pi^2) within 1e-5; a star torn on a parabola at r_t = 100 r_s leaves debris whose half-width is G M R / r_t^2 within 0.004% at index 0, whose deviation is that times (<r^2> / 3 R^2)^(1/2) within 0.4% at 1.5 and 3, half of it bound within 0.004, twice the half-width at Debris Spread 2 and 1.6% of it at 0. The mirror rows `debrisOffset` and `debrisSpeed` hold the card's birth to them.

On the page (`node scripts/measure.mjs`, E7, 10.12.2026): 128 stars on the widest orbit Eccentricity 0.99 gives (a = 2 860 r_s, energy -8.7e-5 c^2), R 10^-0.22 r_s and a millionth of the hole's mass (r_t 60 r_s, G M R / r_t^2 8.30e-5 c^2), the debris read 800 steps: at even density and nature's spread a half-width of 8.31e-5, a deviation of 3.73e-5 (the law 3.71e-5) and a mean of the star's own energy; at Debris Spread 50, 4.19e-3 (the law 4.15e-3) and 51.6 to 52.0% bound (the law, for that orbit, 51.6%); at index 3, a deviation of 8.18e-4 (8.06e-4). A star of R 0.46 r_t (Star Mass 10^-1) reads the frozen-in sum itself, not G M R / r_t^2: a half-width of 9.8e-3 c^2, where -G M / (r_t +- R) gives 9.7e-3.
