# A. Checks: a law is a number a script tests

`pnpm test` holds the laws of the main thread (`scripts/laws.mjs`), and `window.space.measure()` reads
the running scene in numbers. What runs on the graphics card has no check yet: the build does not compile
a shader, and nothing holds the field's physics to a number.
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

### A4. The angular momentum's sum, read off the running page

Sources: registry 3, bodies 3.2.

- **Landed.** `scene.measure()` (`src/lib/scene_measure.ts`) and `window.space.measure()`: the world,
  the pair, each star, and the field's kinds, distances and angular momentum, as CLAUDE.md, "Driving the
  scene as an agent", says. Its arithmetic is five laws of `scripts/laws/measure.mjs`, on records written
  by hand. On the default scene the kinds added up to Particles, 24 000 of 24 000, read off the built
  page on 08.12.2026 at 00:43 MSK. Nothing waits for this package any more.
- **Left.** Whether the step keeps what the measure sums: with Orbit Birth 1, Viscosity 0 and Collisions 0
  matter in orbit is pulled along the radius alone, and its angular momentum about the swirl's axis is to
  hold.
- **Not checked: needs a browser.** The sum is the card's arithmetic over 600 steps, and no law of Node
  holds the step. `node scripts/measure.mjs --set
  '{"fieldOrbit":1,"fieldViscosity":0,"fieldCollisions":0,"frameRateCap":60}' --frames 600` reads it off
  the built page and prints how far the sum left its first value. That script's one measure has been run;
  its wait from a measure to the next, written after it, has not.
- **Done when.** That command prints a sum within 0.1% of its first value over 600 steps. A sum that
  does not hold is a finding about the step: its number goes into E3 and E4, which hold the repair, and
  this section goes.
