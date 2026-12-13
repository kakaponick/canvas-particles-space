# The flows

A flow has no state: its particles are told where to go (`src/lib/flows.ts`), three bands round the main hole, each in the hole's equator (`equator` in `advance`), leaned toward the pair's orbit or the camera's plane (`leanPlane`), tipped by its own tilt.

- The flow vertex shader works out each particle's place (`placeAt`) from its four numbers in a static buffer (remade only when Flow Seed changes) and the flow's clock; its trail is the same path behind it, in quads of four corners drawn by six indices.
- One instanced draw per flow whose brightness is above 0, into the orbits' layer and the layer in front of the holes at once, and one more for its second images while Ray Image draws (docs/scene/front.md, "The image"), on shown frames only. The main thread pays `stepFlow` and `turnFlow` (`u_turnX`..`u_turnZ`).
- With Particles on Sheet a flow is laid on the sheet in that shader (`RIDE_GLSL`).
- A flow's radius is the main hole's (Lattice Unit with no hole), or above `FLOW_METRES_OFF` 10^Metres metres at Frame Size, so it keeps its true size whatever the hole does: round a second hole it keeps that unit and is measured against the horizon it falls into, held between `MIN_METRE_UNIT` and `MAX_METRE_UNIT` of the short side (the shader's float precision), and under Gravity Pace it keeps its own Swirl and Life, since a Kepler pace in CSS pixels would change with the zoom.
- Under Gravity Pace a flow's path is the field's matter's round the body it turns round, at every radius (`layPath` in `flows.ts`), by the law the stars and the step move by (`bodyPull`, `circularSpeed`, `ownPace`: Gravity, Pull Falloff, Relativity) and Far Clock's share of a far camera's clock, its fall and its turn from one angular momentum: a flow that turns is a thin disc on the field's circles drifting in at 3/2 alpha (H / R)^2 of the circle's speed with no torque at its inner edge (Viscosity, the flow's Thickness and Flare), held at the speed of sound there, and inside the field's last stable circle it keeps that circle's L and plunges; one with Swirl 0 falls from rest at infinity; a ring turns on its circles.
- The main thread lays Gravity Pace's path into two rows of the lines' table when a knob of it changes (a radius row of seconds and radians, a time row of radius and radians at times evenly spaced in the log of the rest), the renderer sends them then (`putPath`), and `placeAt` takes Gravity Pace's share of a particle's radius and angle from them (`pathAt`); a particle past the photon sphere is gone (`onPath`). Round a spin it is Schwarzschild's path still, with its yes over `layPath`. `scripts/laws/flows.mjs` holds it.
- A flow that ends inside the horizon feeds the ring (`feedRing`, a loop over the ring's bins), gated like the rest. With Particles off (`fieldEnabled`) nothing is stepped or drawn.

Changes with it:

- A new motion of a flow is a line of `placeAt` and a uniform: nothing of a flow's particle is kept between frames or computed in JavaScript.

## The traced disc

Read along the lens's rays, never drawn on the screen. With Traced Disc (`flowTrace`) above 0, the Ray Traced lens on and a hole in front of the camera, the untilted flows off the sheet are drawn, by the share `flowTrace` takes, into a map of the equator seen from above (`drawDiscMap`, `DISC_MAP_SIZE` texels a side, mipmapped each draw) instead of the layers of lines.

- The composite's `discLight` (gated by `u_disc_share`) follows the pixel's ray to its crossings of the disc's plane, reads the map there nearest first, each crossing hiding what lies behind it, and shifts the light by the gas's g (`discShift`); with Disc Heat the gas is a black body at Novikov and Thorne's heat at that radius (`discHeat`), seen at that heat times g (docs/scene/light.md, "One shift of light").
- Round a hole that does not spin the ray keeps its plane and crosses the equator every half turn, in closed form in Jacobi's functions (`discRadii` in `disc_glsl.ts`). Round one that spins it is the lens's own Kerr ray (`discKerr`, `disc_kerr.ts`): its radius as u = M / r and its place on the unit sphere stepped in Mino time with the drag after them, 32 steps of Runge and Kutta of a third of a radian of the ray's sweep or of the drag's turn each, a crossing where the place changes side of the plane, at the root of Hermite's cubic. The 32 steps hold each crossing within 5.3e-4 of the pixel's angle from the hole, a pixel of a shadow 1 900 pixels in radius (`scripts/laws/rays.mjs`); a disc tilted out of the spin's equator is crossed as it stands.
- The gas turns on Kerr's circular orbit outside its last stable one and plunges inside it with that orbit's energy and angular momentum, its g from the photon's angular momentum about the disc's axis and its p_r where it crosses (`discShift`, Kerr's metric to 1e-9). Its inner edge is the last stable orbit of the disc's tilt round the spin (`lastOrbit`), the equator's spin with that edge its spin (`discSpin`, `u_discOrbit`; for a tilted disc the yes of 11.12.2026 over `disc_heat.ts`). A flow drawn as strokes round a spin takes the same gas, the same text of `discShift` (`DISC_SHIFT_GLSL`), its own tilt's edge and spin (`flowLight`, `docs/scene/light.md`).
- It reads the map in uniform control flow, every pixel and crossing alike, so the level of detail holds; a missing crossing is masked after the read.
- Its photon ring is its own later crossings: the second and third images of the disc, each half a turn farther round, crowd at the shadow's edge, brighter where the gas comes toward the camera by the same shift. The drawn ring's light with nothing falling in (Base Light, `u_ringBase`) gives way to the disc's share (`ringBase` in `scene.ts`), so what the line keeps is the captures' glow, a look; the second hole's ring, which no crossing goes round, keeps its own (`u_companionRing_base`).
- The disc's composite is a program of its own (`compositeDiscFragmentShaderSource`, the same text with `TRACED_DISC`), built the first time the disc is traced: carried in the one program, gated or not, it cost the default scene a third of its frame rate.

Changes with it:

- The disc uses the lens's camera and pixel-to-ray rule (`u_trace`, `u_spin`): a change to either goes into `discLight` too, with no check holding it yet (G8). A change to `discRadii`'s, `discKerr`'s or `discShift`'s arithmetic goes into its double-precision twin (`disc_trace.ts`, `disc_kerr.ts`), held by its mirror (`pnpm test`, `node scripts/lab.mjs mirrors` on the card); the laws hold `disc_trace.ts` against the ray followed directly and `disc_kerr.ts` against `kerrRayFrom` and the closed form, and `node scripts/lab.mjs disc` checks the map holds the flow.

Gated:

- Off, the flows are drawn as strokes and the pass does none of this.
