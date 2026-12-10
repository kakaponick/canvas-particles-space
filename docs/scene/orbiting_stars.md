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

The second hole pulls by `bodyPull` about itself, its own spin and all (`StarSecond`), from where it stands as it moves through the frame: from where it stood at the frame before to where `advance` places it now, at the speed that takes it there in the stars' time, beside which its laws read the star's speed. A move that would outrun light (a cut, or a pair kept by a clock of its own) stands it where it is now. The pull it gives the main hole, whose frame the stars ride, is taken away, reckoned from no nearer than Orbit Floor. Its mass is what the main hole has not taken of it yet (`pair.merged`), in the main hole's grown mass (`pair.growth`), so the two weigh the pair less what its waves carried away, all the way into one (`leaveMass`).

- It takes a star at its own surface of no return, Event Horizon of its own horizon (`noReturn`), which a planet in the main hole's stead does not move (`pnpm test`).
- The two pulls are added, each hole's term about itself: where both pull at nature's knobs the field moves on the pair's own metric (`pairPull`), which the stars do not yet (E24 of docs/physics_plan.md).

Checked (`pnpm test`, `scripts/laws/stars.mjs`): a star round a second hole of a quarter of the main one's mass turns its orbit at Schwarzschild's rate for that mass, to the geodesic's next order within 0.01%.

## Far Clock

Far Clock (`gravityFarClock`) runs a substep by the far camera's clock, at the pace 1 + Far Clock (d tau / dt - 1) of each hole, d tau / dt = (1 - r_s / r) / sqrt((1 - r_s / r) (1 + u_t^2) + u_r^2) with the star's speed beside it (Kerr's round a spin), 0 at a horizon and inside, the slowing a speed alone gives taken once where two holes pull, as the step takes it.

- The pace is taken at both ends of a substep, whose length is the frame's share times their mean: found by rounds of the substep until two lengths agree to a millionth of themselves (`PACE_AGREED`, eight rounds at most, 1.2 to 1.4 of them), the first guessed from how the pace moved over the substep before. So the way back from where a substep ended is the same length, and the leapfrog is its own mirror by the far camera's clock too: a thousand frames forward and back return a star within 5e-8 of a radius, the law 1e-6 (`pnpm test`). Round a spin the constants held from a substep's start part the two ways by the leapfrog's own order.

## Capture is at the horizon's sphere, wherever along a move

Event Horizon (`horizonScale`) of Schwarzschild radii from the centre by the true distance, never nearer than `LEAST_CAPTURE` while above 0, or a planet's surface where that is larger; the second hole's own. Each substep's straight move is tested against each hole's sphere in the hole's own frame, and the main hole's tides (Tidal Radius) outside its surface, as the field's step tests a move (`horizonMet`): what a move carries within one anywhere along it is taken, or torn, where it met it, and a new star takes its place. Escape (Orbit Escape) is tested after each substep.

- Checked (`pnpm test`): at Black Hole Size 1%, where a 60 Hz frame is 5.2 r_s / c, every star aimed at the hole from 3 to 30 r_s out is taken on its way in, by its own clock and by the far camera's; tested once a frame, 88 of 186 went through it by their own clock.
- A star's light is dimmed by its climb out of each hole's well, (1 - r_s / r)^(2 Redshift), round a spinning hole by `kerrLapse`.
