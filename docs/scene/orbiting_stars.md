# Orbiting stars

They leave lines, not a picture.

- `stepOrbiters` (`src/lib/orbiters.ts`) integrates at most `MAX_ORBITERS` stars in the scene's three coordinates, each born in the hole's `equator` tipped about a node of its own, then moved by its motion alone, so a spin axis that turns later precesses its orbit.
- It hands the renderer one row a frame (a new one every `STRETCH_SECONDS`, three numbers a point), which goes up in one `bufferSubData` into a ring of rows; the orbit program draws the whole layer anew each frame round the hole at the camera's zoom, turned by the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`; none with 3D off), and the composite reads it only while `u_orbits` is 1. How a trace ages (`dimmed`) is told in `orbiters.ts`.
- A star's place is in Schwarzschild radii of the main hole as it is now and its velocity the proper one, in c (GM = 0.5). Its time runs by the world's light (`world.light`), Orbit Speed times: 1 is the real thing, a negative one runs it backwards.

Its laws are those the field's step keeps:

## Gravity is the Schwarzschild geodesic's

Exact in the star's proper time: -(GM / r^3) (1 + 3 L^2 / r^2) times its place, L = |x cross v| (`stepOrbiters`' loop, which works its distances out once for both halves of a kick).

- The pull is along the radius, so it leaves L as it was and the leapfrog runs backwards exactly: a negative Orbit Speed reverses the orbits.
- A new orbit's energy and angular momentum come from its two turning points in the effective potential -GM / r + L^2 / (2 r^2) - GM L^2 / r^3 (`spawnOrbiter`); a pass asked for inside (3 + e) / (1 + e) r_s, where no orbit turns back, takes Newton's angular momentum and falls in.

Checked (`pnpm test`, `scripts/laws/stars.mjs`, by the star's own clock): the pericentre turns 6 pi GM / (c^2 a (1 - e^2)) a pass; energy and L hold over 1000 turns with no drift; a circle of 2.5 r_s moved inward falls in while one of 4 holds; a thousand frames forward and back return a star to its place. A change to a pull or the kick is run against them.

## The spin

Round a spinning hole a star moves by Kerr's law, the field's ("A step is a half kick, the move and a half kick"), from `kerr_orbit.ts` itself, in the body's own r_s and double precision: the constants where a substep starts, held through it, half a kick, the straight drift, the substep's whole turn of place and velocity about the spin's axis, half a kick. Spin Drag multiplies the turn of space and its push, as Frame Drag does the field's. The second hole's Newton's pull is counted in s by Sigma / r^2.

- A new orbit round a spinning hole is Kerr's of the same turning points and tilt (`orbitHeld`: Schwarzschild's orbit carried to the spin by Newton's method on Carter's R), its velocity that orbit's where it starts (`orbitMotion`); where the spin leaves none bound it keeps Schwarzschild's and falls in.
- A star's light climbs out by the lapse of a clock that does not turn against space there (`kerrLapse`), and Far Clock reads Kerr's d tau / dt (`kerrClock`).
- `measure()` reads such a star by the same law (`measureStars`): its energy (E^2 - 1) / 2 of Kerr's E, its angular momentum sqrt(L^2 + Q), its turning points the zeros of Carter's R (`scripts/laws/measure.mjs`).

Checked (`pnpm test`, `scripts/laws/kerr_matter.mjs`): a circle in the equator goes round in Kerr's 2 pi / Omega with the spin and against it and keeps its radius; a star 1.2 r_s out, outside spin 0.9's last stable orbit, holds for 50 turns where round a still hole it falls in; the node of a tipped orbit turns at Lense-Thirring's rate less the quadrupole's; a tilted, eccentric orbit round spin 0.998 follows the geodesic followed directly in Boyer-Lindquist coordinates, to the second order.

## The second hole

The second hole pulls by Newton's law from where `advance` places it, less the pull it gives the main hole, whose frame the stars ride, reckoned from no nearer than Orbit Floor. Its mass is what the main hole has not taken of it yet (`pair.merged`), in the main hole's grown mass (`pair.growth`), so the two weigh the pair less what its waves carried away, all the way into one (`leaveMass`).

- It takes a star at its own surface of no return, Event Horizon of its own horizon (`noReturn`), which a planet in the main hole's stead does not move (`pnpm test`).

## Far Clock

Far Clock (`gravityFarClock`) lengthens each substep by 1 + Far Clock (d tau / dt - 1), d tau / dt = (1 - 1 / r) / sqrt((1 - 1 / r) (1 + u_t^2) + u_r^2) where the substep begins, 0 at the horizon and inside.

- At Far Clock 1 a substep's length follows where it begins, so the leapfrog is no longer its own mirror: the way back misses its place by 0.003 of a radius, a law of `pnpm test` that waits for E6.

## Capture is at the horizon's sphere

Event Horizon (`horizonScale`) of Schwarzschild radii from the centre by the true distance, never nearer than `LEAST_CAPTURE` while above 0, or a planet's surface where that is larger.

- A star's light is dimmed by its climb out of the well, (1 - 1 / r)^(2 Redshift), and by the second hole's the same way.
