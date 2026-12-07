# A. Checks: a law is a number a script tests

`pnpm test` holds the laws of the main thread (`scripts/laws.mjs`). What runs on the graphics card has
no check yet: the build does not compile a shader, and an agent reads the field's physics off pixels.
These packages change no picture. They come first because every later package names its `Done when` in
the numbers they give.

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
