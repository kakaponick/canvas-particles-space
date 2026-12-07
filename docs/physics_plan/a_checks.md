# A. Checks: a law is a number a script tests

`pnpm test` holds the laws of the main thread (`scripts/laws.mjs`) and each law written twice, in a
shader and again beside it (`scripts/laws/mirrors.mjs`), and `window.space.measure()` reads the running
scene in numbers. What runs on the graphics card has no check yet: the build does not compile a shader,
and nothing holds the field's physics to a number.
These packages change no picture. They come first because every later package names its `Done when` in
the numbers they give.

### A3. The shaders build and the field's step is read back, on the card

Sources: registry 3 and 4, light 1.2, bodies 1.4. What is left of the package that brought the mirrors.

- **Done, in Node.** A law written twice is a row of `scripts/mirrors/rows.mjs`, and `pnpm test` holds
  each (`scripts/laws/mirrors.mjs`): the shader's function is cut out of its program's text by its name
  and read in Node (`scripts/mirrors/glsl_run.mjs`), in doubles and as a card under Direct3D works it out.
  `kerrRay`, `discRadii`, `traceSweep`, `dent`, `sheetSlow`, `sheetSpace` and `discHeat` hold, and each
  fails when a constant of one side is changed. The far camera's sweep does not hold on a card, and waits
  for B9. A package that owes a mirror adds its row there.
- **Written and unrun.** `scripts/lab.mjs` with `scripts/lab/` and `scripts/chrome.mjs`, on the branch
  `t3/a3-shaders-compile-mirrors` and not on master: a headless Chrome on the card, taking the machine's
  turn, with three commands. `shaders` builds every program `startRendererPrograms` and the renderer's
  `prepare` start and prints what the driver says, with the lines of the source its log names. `mirrors`
  runs the rows on the card itself. `step` is `step_lab.js` with its options as flags, and steps made-up
  records given as JSON. On 08.12.2026 the operator took the browser from every subagent. Before that
  word `mirrors` ran twice, on an earlier form of the rows, and the card's numbers were those the Node
  model gives now, to between three and seven digits; `shaders` was stopped while it built, and `step`
  never started. Not checked: needs a browser.
- **What its first run has still to show.**
  - `shaders` builds every program at HEAD, names each one `prepare` starts (the names are read off the
    call stack), exits 1 on a missing semicolon in `field_step.ts` and prints the driver's line.
  - `mirrors` holds every row on the card within its tolerance, `traceSweepFar` waiting. A card's number
    that leaves the model's by more than a float's last digits is a finding about the model.
  - `step` prints what `step_lab.js` prints for the same options, and with `--records` each particle's
    record as the step wrote it.
  - Its last run of `mirrors` ended with exit 1 and no line, after twelve minutes in the machine's queue
    and in the minute the browsers were stopped: whether the lab loses its browser while it waits for its
    turn is not known.
- **Then.** `lab.mjs shaders` joins the row "Any" of CLAUDE.md, "Checking a change"; `step_lab.js` goes,
  and the friction log's "A shader that did not build, with no word of why" with it (the branch holds
  those edits). Until then no tool a subagent may run checks a shader's text: `pnpm build` passes with
  one that does not compile, and `pnpm test` reads only the functions a mirror names.
- **Done when.** A run has shown the first three lines above, the branch is landed, and this section goes.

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
