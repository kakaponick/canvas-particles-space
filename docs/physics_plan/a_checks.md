# A. Checks: a law is a number a script tests

Nothing in the repository tests a law today: `package.json` has no `test`, the build does not compile a
shader, and an agent reads the physics off pixels. These four packages change no picture. They come first
because every later package names its `Done when` in the numbers they give.

### A1. One home for nature's constants

Sources: bodies 3.1, light 3.4, step 2.12.

- **Now.** `SHADOW_RADII = 2.598` in `orbiters.ts`, a private copy in `sheet_marks.ts`,
  `CRITICAL_IMPACT = 2.5980762` in `webgl_shaders.ts`, `Math.sqrt(27) / 2` in `lens_trace.ts`, a bare `2.6`
  in `climbed` (`field_step.ts`). `LIGHT_SPEED` lives in `orbiters.ts`, `REFERENCE_FPS` in
  `particle_simulation.ts`. `HORIZON_GONE` (`scene.ts`) and `LEAST_CAPTURE` (`orbiters.ts`) are one number,
  1.05, with one meaning. The last stable orbit is a bare `3.0` and the photon sphere a bare `1.5`.
- **Target.** One module, `src/lib/units.ts`: `SHADOW_RADII = Math.sqrt(27) / 2`, `LIGHT_SPEED`,
  `REFERENCE_FPS`, `LEAST_CAPTURE`, `LAST_ORBIT = 3` and `PHOTON_SPHERE = 1.5` (Schwarzschild radii, no
  spin), each with the law it comes from. Every other file imports it; a GLSL text takes the number by
  interpolation, as `field_step.ts` already takes `SHADOW_RADII`.
- **Done when.** `grep -nE "2\.598|2\.5980|2\.6 \*|sqrt\(27\)" src/lib` finds `units.ts` alone, and
  `HORIZON_GONE` is gone.

### A2. `pnpm test`: the laws of the main thread, in Node

Sources: registry 3, bodies 3.7, the friction log's "Numbers of a scene module from a Node script".

- **Now.** The modules without the DOM (`orbiters.ts`, `companion.ts`, `ringdown.ts`, `kerr_trace.ts`,
  `disc_trace.ts`, `ray_image.ts`, `lens_trace.ts`, `light_front.ts`, `photons.ts`, `sheet_marks.ts`,
  `black_hole_motion.ts`, `random.ts`) state their laws in comments. `scripts/light_front_check.mjs` prints
  a table with no threshold and no exit code. `docs/scene.md` says the disc is "checked against it in
  numbers"; no script does.
- **Target.** `scripts/laws.mjs`, run by a `test` script of `package.json`: it bundles those modules with
  the esbuild that Vite carries, as `audit.mjs` bundles the registries (its header says how), runs each
  law against its number and exits 1 on the first that fails, naming the law and both numbers. The row
  "Changes a law" joins the table of CLAUDE.md, "Checking a change", owing `pnpm test`. The friction entry
  is deleted: its missing piece exists.
- **The first laws to hold**, in Schwarzschild radii and the speed of light (GM = 1/2):
  - A star's orbit of a = 500, e = 0.5 turns by 6 pi GM / (c^2 a (1 - e^2)) = 0.02513 rad a pass, within 1%.
  - Along a star's orbit the energy u_r^2 / 2 - GM / r + L^2 / (2 r^2) - GM L^2 / r^3 stays within 0.1% of
    itself over 1000 turns with no drift, and L to rounding. Far Clock 0.
  - A circular orbit at 2.5, moved 1% inward, crosses r = 1 within 5 turns; one at 4, moved 1% inward,
    stays outside 3.3 for 50 turns: the last stable orbit stands between them, at 3.
  - A thousand steps forward and a thousand back return a star within 1e-9 of its place, at Far Clock 0.
  - The pair closes from a gap a0 to a1 (`pair.gap` times `SHADOW_RADII`) in (a0^4 - a1^4) / (6.4 size
    (1 + size)) units of r_s / c at Inspiral 1, within 0.1%, the same at `dt` 1/30 and 1/240; its rate
    holds omega^2 a^3 = (1 + size) / 2.
  - `RINGDOWN_PHYSICAL_FREQUENCY` and `RINGDOWN_PHYSICAL_DECAY` are the l = 2 mode's, omega M = 0.3737 -
    0.0890i, with the shadow's radius sqrt(27) M.
  - `ray_image.ts` against a ray integrated directly, to the 0.03% its section of `docs/scene.md` claims;
    `disc_trace.ts` and `kerr_trace.ts` against direct integration at ten rays each, one of them within 1%
    of the shadow's edge; a Kerr shadow at spin 0 is a circle of `SHADOW_RADII`.
  - Light Front's arrival time against the closed form of the Shapiro delay.
- **Done when.** `pnpm test` exits 0 in under 20 seconds, and exits 1 when the 3 of the geodesic's term in
  `stepOrbiters` is made a 2 (tried once, the output quoted in the commit).

### A3. The shaders compile and their mirrors agree, from the shell

Sources: registry 3 and 4, light 1.2, bodies 1.4.

- **Now.** A shader is a string: `pnpm build` passes with one that does not compile, and the page says only
  "its shaders did not build". `step_lab.js` runs the step and reads it back, but only through the
  chrome-devtools MCP server on a dev page; in the audit's session that server did not connect. Each law
  written in GLSL and again in TypeScript is held in step by a comment (G8 lists the pairs).
- **Target.** `scripts/lab.mjs`, driving Chrome as `bench.mjs` does and taking the turn
  (`scripts/turn.mjs`), with three commands:
  - `shaders`: builds every program `startRendererPrograms` and `prepare` start, the composite with
    `TRACED_DISC` too, and prints each driver's log. Exits 1 on an error.
  - `mirrors`: for each row of a table `MIRRORS` (the law, its GLSL function, its TypeScript function, the
    inputs, the tolerance), runs the GLSL in a small program that writes floats and compares.
  - `step`: what `step_lab.js` does, with its options as flags.
- **Done when.** `node scripts/lab.mjs shaders` exits 1 on a missing semicolon in `field_step.ts` and
  prints the driver's line; `mirrors` holds `kerrRay`, `discRadii`, `traceSweep`, `dent`, `sheetSpace` and
  `discHeat` within the tolerance its row states. `lab.mjs shaders` joins the row "Any" of "Checking a
  change".

### A4. `space.measure()`: the scene's state in numbers

Sources: registry 3, bodies 3.2.

- **Now.** `readout()` gives the frame rate, the Particles setting and whether the scene is paused. `Scene`
  shows `time`, `speed`, `ringdown`, `holeShiftX`, `holeShiftY`. The pair's gap, a star's orbit, how much
  matter is in orbit, its angular momentum: none can be read.
- **Target.** `scene.measure()`, called on demand and never from `renderFrame`, so it may allocate and may
  read the field's buffer back once (`getBufferSubData`); CLAUDE.md's "nothing of it is read back" then
  says "by a frame". It returns plain numbers:
  - the world: the shadow's radius and r_s in CSS pixels, the speed of light in pixels a second;
  - the pair: `gap`, `phase`, `omega`, `merged`, `growth`, `spin`;
  - each star: its distance, its speed, its energy and angular momentum per mass, its turning points;
  - the field: how many particles of each kind (the flight, in orbit, debris, on the sheet, on a line of
    the magnetic field, in a shape), their distances from the main hole in a histogram of 32 bins by the
    logarithm, the sum of the angular momentum of matter in orbit about the swirl's axis.
  `window.space.measure()` gives it; `help()` and `public/index.md` name it.
- **Done when.** On the default scene the kinds add up to Particles; with Orbit Birth 1, Viscosity 0 and
  Collisions 0 the angular momentum's sum holds within 0.1% over 600 frames.
