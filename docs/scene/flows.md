# The flows

A flow has no state.

- The flows (`src/lib/flows.ts`) are particles told where to go, three bands round the main hole, each in the hole's equator (`equator` in `advance`), leaned toward the pair's orbit or the camera's plane (`leanPlane`), tipped by its own tilt.
- Where a particle stands, in its flow's plane and the height above it, is worked out in the flow vertex shader (`placeAt`) from its own four numbers in a static buffer (made anew only when Flow Seed changes) and the flow's clock,
  - and its trail is the stretch of the same path behind it, in pieces (a quad of four corners each, drawn by six indices, so the shader places a corner once),
  - drawn anew into the orbits' layer in one instanced draw for each flow whose brightness is above 0 (and a second into the front layer of lines while something can stand in front of the holes),
  - and only on a frame that is shown.
- `stepFlow` and `turnFlow`, which hands the shader where the camera sends the flow's three directions (`u_turnX`, `u_turnY`, `u_turnZ`), are the few numbers a frame a flow costs the main thread.
- With Particles on Sheet a flow is laid on the sheet in that shader (`RIDE_GLSL`).
- A flow's radius is the main hole's (Lattice Unit with no hole), or with its Metres above the lowest (`FLOW_METRES_OFF`) 10^Metres metres at the frame's size in metres (Frame Size), so it keeps its true size whatever the hole does;
  - such a flow keeps its unit round a second hole and is measured in it against the horizon it falls into, its unit is held between `MIN_METRE_UNIT` and `MAX_METRE_UNIT` of the short side, where the shader's floats still hold it, and Gravity Pace leaves it its own Swirl and Life, since the hole's pull is in CSS pixels and a Kepler pace in them would change with the zoom.
- A flow that ends inside the horizon feeds the ring by `feedRing`, a loop over the ring's bins, gated like the rest.
- With Particles off (`fieldEnabled`) the field is neither stepped nor drawn.

Changes with it:

- Nothing of a flow's particle is kept from one frame to the next or computed in JavaScript, so a new motion of a flow is a line of `placeAt` and a uniform, never a per-particle array.

## The traced disc

Read along the lens's rays, never drawn on the screen.

- With Traced Disc (`flowTrace`) above 0, the Ray Traced lens on and a hole in front of the camera, the flows round the main hole with no tilt and not on the sheet are drawn by the flow program into a map of the equator seen from straight above it (`drawDiscMap`, the equator's own two directions, out to the farthest of their edges, `DISC_MAP_SIZE` texels a side, mipmapped after each draw) and not into the layers of lines, by the share `flowTrace` takes.
- The composite pass's `discLight`, gated by `u_disc_share`, follows the pixel's ray to where it crosses the equator (`discRadii` in `src/lib/disc_glsl.ts`, closed form in Jacobi's functions; its double-precision reference is `src/lib/disc_trace.ts`), reads the map there nearest first, each crossing hiding what lies behind it, and shifts the light by the orbit's Doppler factor and, with Disc Heat, by the heat a thin disc has at that crossing's radius (`discHeat`).
- It reads the map in uniform control flow, every pixel and every crossing alike, so the GPU's level of detail holds; a crossing that is not there is masked after the read.
- The composite pass with the disc is a program of its own (`compositeDiscFragmentShaderSource`, the same text with `TRACED_DISC` defined), built the first time the disc is traced and used only while it is, so the pass of every other scene carries none of its code: in one program, gated or not, it cost the default scene a third of its frame rate.

Changes with it:

- The disc uses the lens's camera and pixel-to-ray rule (`u_trace`), so a change to how the Ray Traced lens places its camera or maps a pixel to a ray goes into `discLight` too, and a change to the arithmetic of `discRadii` into `disc_trace.ts`, which the mirror `discRadii` holds it to in numbers (`pnpm test`). No check holds the first yet (G8).

Checked:

- `pnpm test` holds `disc_trace.ts` itself against the ray followed directly: 1 / r within a millionth at every third of a radian round the hole, for ten rays from 30 Schwarzschild radii, one each side of the shadow's edge within 1% of it.

Gated:

- Off, the flows are drawn as strokes and the pass does none of this.
