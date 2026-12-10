# Friction: checking a law or a picture

Entries of the friction log (friction.md gives their shape and when one is due) on laws in Node, the labs, stills read for numbers, the ends of sliders, newest first.

### A gate's open side that no scene of the gate check shows (2026-12-10)
- Wanted / got: every gate of the specs held by `scripts/gates.mjs` both ways (C3). The shut side holds for
  all after 22 gates the picture refuted were corrected; the open side showed nothing for over a hundred keys:
  the title's, the jets' and the field lines', matter on the sheet, the companion's slow knobs, a blast's
  remnant.
- Cause: a 3 s still of one scene per gate shows only what that scene lights by its second second.
- Missing: entries in `SCENES` of `scripts/gates.mjs` for those keys (a clock set, the camera turned, the jets'
  tables waited for), so the open side holds them too.
- Where: `scripts/gates.mjs` (`OPEN`, `OPEN_WITH`, `SCENES`).

### A tracer placed by the laws' stand-in, drawn by a film that kept the slider's steps (2026-12-10)
- Wanted / got: D6's second hole placed by `frameOf` at Position Y 0.755; the still put it 4.9 pixels lower,
  its ring as two lit lines either side of where the ray puts it, which read as an error of the change.
- Cause: a film takes its settings to the slider's step (0.755 to 0.76), and the stand-in takes a number as
  it is handed.
- Missing: `frameOf` refusing, or taking to the step, a value off a slider's grid, as a film does.
- Where: `scripts/laws/stand_in.mjs`; `blackHoleY`, `companionDistance`, `gridCell`.

### Two mirrors the model of the card held and the card did not (2026-12-10)
- Wanted / got: `lab.mjs mirrors` on the RTX 3070 failed `traceSweep` and `neutronSeen`, both of which
  `pnpm test` held, and docs/scene.md said the card gave the model's number for the second.
- Cause: the model took the card's `sin` and `cos` as good to a share of the number (fixed: to 2^-23 whatever
  the angle); near the star's rim the half-float table's rounding moved the place more on the card than in
  the model, which rounds a half float to nearest.
- Missing: what the card does to a half float (`table(.., { half })`), which the model does not reproduce.
- Where: `scripts/mirrors/glsl_run.mjs`, rows `traceSweep` and `neutronSeen`, `sendRayImage` in
  `particle_renderer.ts`.

### Stills of a change drawn from the build before it (2026-12-09)
- Wanted / got: stills of D1's lab film put the blast's light front at 11.6 radii, where the scene on the
  stand-in handed the composite 10.0; the still had been drawn from the build of an hour before.
- Cause: `space.mjs preview` and `still` draw the `dist/` the checkout last built, and nothing tells which.
- Missing: `space.mjs` printing the time of the `dist/` it draws, and saying so when `src/` is newer.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (`preview`, `still`), `dist/`.

### Every law a change of units moved, seen one a run (2026-12-09)
- Wanted / got: the laws a change of Base Speed's unit moved, to convert them in one pass; `pnpm test`
  stops at the first broken law, so each run named one.
- Cause: `scripts/laws.mjs` ends the run at the first BROKEN.
- Missing: `node scripts/laws.mjs --all`, every law run and the broken listed at the end.
- Where: `scripts/laws.mjs`.

### A circle's rate on the card read off one line in twenty (2026-12-09)
- Wanted / got: how fast Kerr's circle on the sheet goes round on the card, from `lab.mjs step --sheet
  --records ... --every 20`; the angles said eight to sixteen times short of Kerr's rates.
- Cause: the circle goes round more than a turn between two lines, and an angle read off a place is the
  angle modulo a turn.
- Missing: `lab.mjs step` printing the angle each particle has turned about the hole since its first line.
- Where: `scripts/lab.mjs` (`step`), `scripts/lab/step.js`.

### A new stamp that compiled clean and drew a black field (2026-12-09)
- Wanted / got: F2's stamp drew a black field on the screen and in the stills, `space.measure({ light: true })`
  read NaN, after `lab.mjs shaders` built every program and `pnpm test` held every law.
- Cause: `asin(u / r)` with r / r a hair over 1 under Direct3D; a half-float trail keeps a NaN for ever.
  `lab.mjs shaders` only compiles, and the GLSL reader of the mirrors divides exactly.
- Missing: a `lab.mjs` command that draws the stamp and the fade on the card and refuses a NaN or an
  infinity in what they leave (`light.mjs`'s header says how it is read meanwhile).
- Where: `discArea` in `src/lib/stroke_shaders.ts`; `readLight` in `src/lib/particle_renderer.ts`.

### A published table held as a law's truth, toward an extremal hole (2026-12-09)
- Wanted / got: the five l = 2 tones of the ringing held to Berti, Cardoso and Starinets' tables at spins up to
  0.998; the law failed, and the tables turned out to part from the converged solver past 0.95.
- Missing: a second converged source near extremality (Cook and Zalutskiy 2014, the `qnm` package) to hold
  the solver to there.
- Where: `scripts/laws/ringing.mjs` (`SOLVED`), `scripts/ringdown/leaver.mjs`.

### A particle the bottom took, read as one flung out (2026-12-09)
- Wanted / got: master's fall read off `lab.mjs step --sheet --records ... --every 1`; the record after the
  bottom took it stood 6 r_s out at a speed its energy did not allow, which went into a draft as a fling.
- Cause: a particle the step takes is made anew in its own slot, and the lab prints its record as the same
  particle's.
- Missing: the lab saying that a record's particle was made anew.
- Where: `scripts/lab/step.js`, `--records`.

### The lab's step refused every draw once the jets' table joined the step (2026-12-09)
- Wanted / got: every `lab.mjs step` run ended in "WebGL said error 1282 while the field was stepped", each
  after minutes in the queue: a 3D sampler of the step stood on unit 0 beside a 2D one. The lab now binds
  each of the step's samplers it knows.
- Missing: the page binding every sampler the program declares by itself (`getActiveUniform`), so a new
  sampler of the step needs no line there (`u_jetEnergy` landed the same day without one, and needed it).
- Where: `stepField` in `scripts/lab/step.js`, `src/lib/texture_units.ts`.

### A law of a loop of the step, read in Node (2026-12-09)
- Wanted / got: a law of `pnpm test` that runs the sheet's loop frame after frame; the reader stops at
  `stepSheet`, which takes the `Stepped` struct.
- Missing: the reader reading a struct, so the space loop's own motion can be held as the sheet's fall is.
- Where: `scripts/mirrors/glsl_run.mjs`, `scripts/laws/sheet_matter.mjs`.

### Comparing ways of making the field before touching the card (2026-12-09)
- Wanted / got: which first field gives the stream, at three Base Speeds and 10 Hz; the card's tools take
  the machine's turn and a build each, so the step was written out in Node for one hole (some 140 lines,
  3 s a run), which read the page's field to within a tenth. It was written three times that day.
- Missing: that model in `scripts/`, held to the card's step by a law, so the next agent runs it instead of
  writing it again.
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `rebirth` in `step_birth.ts`.

### Which particles a share of measure() counts (2026-12-08)
- Wanted / got: why 9% of Nature's field ran out of the step's pieces (`measure().field.rushed`);
  `measure()` gives the share and the distances of each kind in bins, not which particles.
- Missing: `measure({ list: '<what>' })` handing the records it counts, by kind or by a test.
- Where: `src/lib/scene_measure.ts` (`measureField`), `scripts/measure.mjs`.

### A number added to the middle of stepOrbiters' list broke its law's call without a word (2026-12-08)
- Wanted / got: the main body's mass handed to `stepOrbiters`; the build was clean, and `pnpm test` stopped
  in `samplePaletteColor` with an error that names nothing of the change.
- Cause: `stepOrbiters` takes 28 values by their place, and a law calls it from JavaScript, where tsc does
  not look.
- Missing: `stepOrbiters` taking its numbers by name, or the laws checked by tsc.
- Where: `stepOrbiters` in `src/lib/orbiters.ts`; `createStar` in `scripts/laws/stars.mjs`.

### Finding every copy of a constant before it got one home (2026-12-08)
- Wanted / got: every copy of the shadow's radius by the digits its package gave; three more stood in other
  forms (its inverse, a fraction of roots, a square inside a root).
- Missing: a check of `pnpm lint` that refuses the numbers of `units.ts`, in those forms, anywhere else in
  `src/lib`.
- Where: `src/lib/units.ts` (its header gives the grep meanwhile).
