# Friction: a law written twice, its mirror

Entries of the friction log (friction.md gives their shape and when one is due) on the mirrors: a law's GLSL cut out of the step or the composite and run in Node beside its JavaScript (`scripts/mirrors/cut.mjs`, `glsl_run.mjs`, `rows.mjs`), and the card's model against the card, newest first.

### A parameter named as a function of the step, cut out with it (2026-12-12)
- Wanted / got: the mirror rows of `pairWhirled` with a new `bool stood`; every one stopped at "the reader does not
  read ^ word": the cutter took `stood` for the step's `stood()`, which draws by a bitwise hash. Again for F39
  (2026-12-13): `pieceTurn`'s parameter `vec4 main` took the flow program's `main` into every line law, whose
  table address by `&` and `>>` the reader does not read; the address went by division instead.
- Missing: `cutFunction` reading a function's own parameters and locals as its own.
- Where: `scripts/mirrors/cut.mjs` (the habit, in its header).

### A composite's part read alone that carried the part read before it (2026-12-12)
- Wanted / got: F32, the composite's `main` run for one pixel part by part (the sky's plasma, then the blast's
  glare at the same pixel); the glare's light read the plasma's to the digit, since the plasma's uniforms
  handed to the run before stood in this one.
- Cause: `readGlsl`'s run keeps a uniform handed to it for every run after, until handed again.
- Missing: a run's `handed` uniforms going back to what `readGlsl` was made with once it ends (or a `fresh`
  run), so a part read alone is alone.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in `readGlsl`'s comment: hand every other part's uniforms
  off), `scripts/laws/light.mjs`.

### A mirror row the card's model passed and the card broke by a fifth (2026-12-12)
- Wanted / got: E35's `ownSpan` and `farSpan`, (e^x - 1) / x and ln(1 + y) / y by Kahan's tricks; `pnpm test`'s
  model of the card held both to 1e-7, and `lab.mjs mirrors` on the RTX 3070 read 1.19 and 0.683 where both are 1,
  some two hours of the card's queue later.
- Cause: the model took a card's exp and log as JavaScript's rounded to a float; the card's are exp2 and log2, its
  log2 good to an absolute 2^-23 near 1, and its compiler took ln(e^x) for x.
- Missing: the compiler's algebra in the model (it folds ln(exp(x)), and maybe more); the model now keeps the
  log2's absolute grain (`glsl_run.mjs`), which breaks both tricks, but would pass a folding the grain hides.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in `ownSpan` of `step_kerr.ts`: a share near 0 by its series,
  as `turnOf` of `step_stream.ts`, never a trick that leans on a built-in's last digit).

### Where a row's float gap comes from (2026-12-11)
- Wanted / got: which part of E36's `pairBoosted` cost `pairPull`'s row its digits on the model of the card
  (1.2e-4 of its 1e-4); the row names its widest number and input alone. A scratch cut the function with
  `cutFunction`, put an intermediate in place of its result (`vec4(q)`, a hole's symbols, its carried and slope
  parts) and read each in doubles and as the card (`readGlsl(text, CARD)`) at that input: in two minutes it
  named n's last float digit times the 8 700 along n that a hole's carried and slope parts cancel.
- Missing: `node scripts/laws.mjs --row <name> --input '<json>' --probe '<GLSL expression>'`, a row's function
  at one input with an expression of its own scope read both ways.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in its header), `scripts/mirrors/cut.mjs`.

### A law's GLSL function whose local shared a name with the step's (2026-12-11)
- Wanted / got: F10's law, `footprint` of the step cut out by name and run in Node; the reader stopped at "does
  not read ^ word) * 277803737u", a hash no line of `footprint` calls: its local `drawn` named `drawn` of
  `step_chance.ts`, which the cut took in with its bitwise operators.
- Cause: `cutFunction` (`scripts/mirrors/cut.mjs`) follows every word of a piece, a local's name too.
- Missing: the cut leaving out a word the piece declares itself, or the reader's refusal naming the word that
  brought the piece in.
- Where: `scripts/mirrors/cut.mjs` (the habit, in its header: a cut function's locals are named apart from the
  program's functions).

### A GLSL law for the mirrors written with a struct and a reserved word (2026-12-11)
- Wanted / got: F27, the pair's clock handed to the echo's functions as a struct; the Node reader of the mirrors
  stops at a struct and a matrix (its header says so), so the clock became ten plain vec4s, a rewrite of every
  signature. Then `float flat` passed `pnpm test`, the Node reader and `pnpm build`, and only `node scripts/lab.mjs
  shaders` refused it, ten minutes of the card later: `flat` is reserved in GLSL ES.
- Missing: `glsl_run.mjs` reading a struct (a law's state of a dozen numbers wants one), and refusing the words
  GLSL ES reserves, so a name the driver rejects stops the Node run.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit: a function a row cuts takes plain vectors, and its locals are
  named off the reserved list: flat, smooth, layout, sample, input, output, filter, ...).

### A row the card holds by a three-hundredth of its tolerance (2026-12-11)
- Wanted / got: every row standing on the RTX 3070 with room to spare; `pairSpun` stands at 0.0000997 of its
  0.0001 (Node's model of the card 0.0000718), at one number of 3 024: a.x 0.743 of an acceleration 62 long, a
  body half a radius off the second hole's floor moving at 14. The gap is 1.6e-6 of the vector, a float's
  digits through sums of terms hundreds across; a change to `pairSpun`'s order of sums may tip it over.
- Cause: a row's numbers are read each against itself or 1 (`apart`), so a vector's small part is held to
  digits the vector does not carry.
- Missing: a row's gives read as shares of their vector's length (a measure a side names), the tolerance
  what the law holds of the whole acceleration.
- Where: `apart` and `gapsOf` in `scripts/mirrors/rows.mjs`, the rows `pairSpun` and `pairPull`.

### A built-in function of the card read off it for the model (2026-12-11)
- Wanted / got: the model of the card taking `atan(y, x)` as the RTX 3070 does; no command reads a built-in off
  the card, so a throwaway page ran a one-line function through `floatProgram` on 12 544 pairs and a throwaway
  script fitted the compiler's expansion to the bits (four forms tried: 12 474 the card's bits, 11 794, 11 412,
  10 904). The one-argument `atan` read beside it showed the model's own a digit off in 304 of 1 314.
- Missing: `node scripts/lab.mjs builtins`, each built-in the model writes out (asin, acos, atan of one and two
  arguments, sin, cos, a division) read off the card on a sweep and held to the model by its bits, how many the
  same and the widest gap, so the model's claim of a function is a check and a new card's is read in a minute.
- Where: `scripts/mirrors/glsl_run.mjs` (`direct3d`, `sinCos`; the habit, in its header), `scripts/lab/glsl.js`.

### A table read by bitwise operators in a mirrored GLSL function (2026-12-10)
- Wanted / got: E7's row `debrisOffset`, a vec4 of the star's table picked by `point >> 2` and `point & 3` and the
  point by an int's `min`; the reader stopped on each, "does not read & 3]" and "a built-in function takes a float".
- Missing: the reader reading the bitwise operators and the built-ins' int overloads (its header names them
  among what it does not read, and how to write around them meanwhile).
- Where: `scripts/mirrors/glsl_run.mjs`, `starCube` and `debrisOffset` in `src/lib/step_birth.ts`.

### A mirror row's run that read a step number by its name (2026-12-10)
- Wanted / got: E6's row `bodyPull`, the step's pull with Drag Falloff's push written `(1.0 + s_frameDragFalloff /
  3.0)` in its `run`; the reader refused it, "the text names s_frameDragFalloff, which nothing it holds declares",
  though `dragAt`, which the same run calls, reads that number.
- Cause: a step number is a #define of the cut text, which glsl_run.mjs puts in only where the text stands; a
  row's run is read apart from it.
- Missing: glsl_run.mjs reading a row's run through the defines its cut holds.
- Where: `scripts/mirrors/glsl_run.mjs`, the header of `scripts/mirrors/rows.mjs` (the habit).

### A law of the step written with structs and arrays of vectors, which no mirror reads (2026-12-10)
- Wanted / got: E17's moving pair as a `Pair` struct handed to `pairPull`, with its two holes in `vec3[2]`; the
  mirror rows could not read it, and the law was written again as functions of plain values.
- Cause: the GLSL reader of `pnpm test` reads arrays of floats and no struct, as its header says.
- Missing: structs and arrays of vectors in `scripts/mirrors/glsl_run.mjs`.
- Where: `scripts/mirrors/glsl_run.mjs` (the habit, in its header); `pairPull`, `pairHoleAt` and `pairAt` of
  `src/lib/step_pair.ts`.

### Two mirrors the model of the card held and the card did not (2026-12-10)
- Wanted / got: `lab.mjs mirrors` on the RTX 3070 failed `traceSweep` and `neutronSeen`, which `pnpm test`
  held.
- Cause: near the star's rim the half-float table's rounding moves the place more on the card than in the
  model, which rounds a half float to nearest.
- Missing: what the card does to a half float (`table(.., { half })`), reproduced in the model.
- Where: `scripts/mirrors/glsl_run.mjs`, rows `traceSweep` and `neutronSeen`, `sendRayImage` in
  `particle_renderer.ts`.

### A law of a loop of the step, read in Node (2026-12-09)
- Wanted / got: a law running the sheet's loop frame after frame; the reader stops at `stepSheet`, which
  takes the `Stepped` struct.
- Missing: the reader reading a struct, so the space loop's motion can be held as the sheet's fall is.
- Where: `scripts/mirrors/glsl_run.mjs`, `scripts/laws/sheet_matter.mjs`.
