# Orbiting stars

They leave lines, not a picture.

- `stepOrbiters` (`src/lib/orbiters.ts`) integrates at most `MAX_ORBITERS` stars in the scene's three coordinates, each born in the hole's `equator` tipped about a node of its own and then moved by its motion alone, so a spin axis that turns later precesses its orbit.
- It hands the renderer one row a frame (a new one every `STRETCH_SECONDS`, three numbers a point), which goes up in one `bufferSubData` into a ring of rows on the GPU; the orbit program draws the whole layer anew each frame around the hole at the camera's zoom, turned by the camera's three columns (`u_turnX`, `u_turnY`, `u_turnZ`), no turn with 3D off, and the composite pass reads it only while `u_orbits` is 1.
- How a trace ages (`dimmed`) is told in `orbiters.ts`.
- A star's place is in Schwarzschild radii of the main hole as it is now and its velocity the proper one, in the speed of light (GM = 0.5). Its time runs by the world's light (`world.light` in CSS pixels a second, over r_s), Orbit Speed times: 1 is the real thing, and a negative one runs it backwards.

Its laws, the same the field's step keeps:

## Gravity is the Schwarzschild geodesic's

Gravity is the Schwarzschild geodesic's, exact in the star's proper time: -(GM / r^3) (1 + 3 L^2 / r^2) times its place, L = |x cross v| (the pulls of `stepOrbiters`' loop, which holds a star's place and velocity in its own names and works its distances out once for both halves of a kick).

- The pull is along the radius, so it leaves L as it was and the leapfrog runs backwards exactly, which is how a negative Orbit Speed reverses the orbits.
- A new orbit's energy and angular momentum come from its two turning points in the effective potential -GM / r + L^2 / (2 r^2) - GM L^2 / r^3 (`spawnOrbiter`); a pass asked for inside (3 + e) / (1 + e) Schwarzschild radii, where no orbit turns back, is given Newton's angular momentum and falls in.

Checked:

- `pnpm test` holds it by the star's own clock (`scripts/laws/stars.mjs`): an orbit of a = 500 Schwarzschild radii and e = 0.5 turns its pericentre by 6 pi GM / (c^2 a (1 - e^2)) a pass within 1%; the energy stays within 0.1% of itself over 1000 turns with no drift, and L to rounding; a circle of 2.5 radii moved 1% inward falls in within 5 turns while one of 4 holds outside 3.3; a thousand frames forward and back return a star to its place.
- A change to a pull or to the kick is run against them.

## The spin

Round a spinning hole a star moves by Kerr's law, the one the field's matter moves by ("A step is a half kick, the move and a half kick"), from `kerr_orbit.ts` itself, in the body's own Schwarzschild radii and double precision: the constants where a substep starts, held through it, half a kick, the straight drift, the substep's whole turn of the place and the velocity about the spin's axis, half a kick. Spin Drag multiplies the turn of space and its push, as Frame Drag does the field's. The second hole's Newton's pull, per a star's own time, is counted in s by Sigma / r^2.

- A new orbit round a spinning hole is Kerr's of the same turning points and the same tilt from the spin's axis (`orbitHeld`: Schwarzschild's orbit carried to the spin by Newton's method on Carter's R), its velocity that orbit's where it starts (`orbitMotion`); where the spin leaves none bound it keeps Schwarzschild's, and falls in.
- A star's light climbs out by the lapse of a clock that does not turn against space there (`kerrLapse`), and Far Clock reads Kerr's d tau / dt (`kerrClock`).
- `measure()` reads such a star by the same law (`measureStars`): its energy (E^2 - 1) / 2 of Kerr's E, its angular momentum sqrt(L^2 + Q), and its turning points the zeros of Carter's R, looked for in steps of a hundredth of its distance and closed on by halvings (`pnpm test`, `scripts/laws/measure.mjs`: an orbit laid between 6 and 12 r_s round a spin of 0.9 reads both to 1e-14 of them, a spherical one at 8 r_s to 9e-8, and a star at rest 2 r_s out falls in with no nearest).

Checked, by `pnpm test` (`scripts/laws/kerr_matter.mjs`):

- A circle in the equator goes round in Kerr's 2 pi / Omega by the far clock, with the spin and against it, to 1e-5 of a turn's angle in 20 turns, and keeps its radius to 6e-5.
- A star 1.2 r_s out, outside the last stable orbit of a spin of 0.9 (1.16 r_s), holds for 50 turns, within 0.7% of its radius in substeps of 0.03 r_s / c and 6.5% in the stars' finest of 0.12, where the weak pull back to the circle so near that orbit lets the leapfrog's own error swing it; round a hole that does not spin the same star falls in within a turn.
- The node of an orbit of a = 100 r_s, e = 0.3, tipped 30 degrees round a spin of 0.9 turns at Lense-Thirring's 2 G J / (c^2 a^3 (1 - e^2)^(3/2)) less the quadrupole's turn, within 0.9%, the law's next order being 1.5%.
- A tilted, eccentric orbit round a spin of 0.998 follows the geodesic followed directly in Boyer-Lindquist coordinates: 2.2e-3 of its distance apart after three turns in substeps of 0.12 r_s / c, 4.04 times less in half as long (the second order).

## The second hole

The second hole pulls by Newton's law from where `advance` places it off the main one, less the pull it gives the main hole, whose frame the stars ride, reckoned from no nearer than the gap inside which the pair turns no faster (Orbit Floor), as the main hole moves in the scene; its mass is what the main hole has not taken of it yet (`pair.merged`), in the main hole's mass as it has grown (`pair.growth`), so the two weigh together what the pair weighs less what its waves have carried away, all the way into one (`leaveMass`).

- It takes a star at its own surface of no return, Event Horizon of its own horizon (`noReturn`), which a planet in the main hole's stead does not move: with Planet Surface 1.5 a star 2 of its Schwarzschild radii from it flies on, and one 1 from it is taken (`pnpm test`).

## Far Clock

Far Clock (`gravityFarClock`) lengthens each substep by 1 + Far Clock (d tau / dt - 1), d tau / dt = (1 - 1 / r) / sqrt((1 - 1 / r) (1 + u_t^2) + u_r^2) where the substep begins and 0 at the horizon and inside it.

Checked:

- The geodesic's laws are those of the star's own clock. At Far Clock 1 a substep's length follows where it begins, and the leapfrog is no longer its own mirror: the same way back misses its place by 0.003 of a radius, and the energy drifts by 8e-6 of itself in 1000 turns. `pnpm test` prints the way back as a law that waits (E6).

## Capture is at the horizon's sphere

Capture is at the horizon's sphere: Event Horizon (`horizonScale`) of Schwarzschild radii from the centre by the true distance, never nearer than `LEAST_CAPTURE` while it is above 0, or a planet's surface where that is larger.

- A star's light is dimmed by its climb out of the well, (1 - 1 / r)^(2 Redshift), and by the second hole's the same way.
