# How the checks work

What each check of CLAUDE.md's "Checking a change" runs, how to read what it prints, and the measures a
change to the frame's cost is judged by. Which checks a change owes is CLAUDE.md's table.

- **A law of the main thread is a number `pnpm test` holds**: `scripts/laws.mjs` bundles the scene's modules
  that need no DOM and runs each law of `scripts/laws/` against the number physics gives it, in a few seconds,
  with no browser and no graphics card; its header says how a law is written. A number `advance` hands the
  renderer (a frame's `composite`, its `step`) is read the same way: `scripts/laws/stand_in.mjs` runs the
  scene itself on a stand-in for the graphics context. A change that brings a law, or a closed form held
  against a path followed directly, enters it there, in its subject's file. A threshold is the law's own or
  what the module claims: a number that is out is a finding, fixed in that change or entered as `waiting` for
  the package of `docs/physics_plan.md` that holds its repair, which every run then prints; it is never a
  threshold to move.
- **A law written twice is a mirror `pnpm test` holds**: a law in GLSL for the card and again in TypeScript,
  or in two shaders, is a row of `scripts/mirrors/rows.mjs` (its header gives a row's shape): the GLSL
  function by its name, never by a line, its twin, the inputs both are run on and how far apart they may come
  out. The inputs hold the knobs' ends from a row's first run (the farthest camera Size gives, a slider's
  ends, a ray skimming the shadow): a ray march of 48 even steps held 0.5% round the default hole and missed
  by 40% to 5 000% from a camera 770 r_s off. `scripts/laws/mirrors.mjs` cuts the function out of the program's text with all it reads and works it
  out in Node (`scripts/mirrors/glsl_run.mjs`, a reader of the GLSL the laws are written in), with no browser:
  in doubles, where the two texts say one thing to a millionth, and as a card under Direct3D does, in 32-bit
  floats with that compiler's short polynomials for `asin`, `acos` and `atan`, within the row's tolerance. A
  new law written in two places gets its row. A row a card does not hold `waits` for the package that repairs
  it: no tolerance is widened to pass it and no input left out. The reader is a model of the card: what a
  driver says of a shader, and what the step does on the card, it cannot tell.
- **A shader is checked from the shell** (`scripts/lab.mjs`, whose header says how to read each command): it
  runs the source as it stands in a headless Chrome on the graphics card, with no build and no page of the
  scene. `shaders` builds every program `startRendererPrograms` and the renderer's `prepare` start, cold, and
  for one that fails prints the driver's log and the line of the source it names; `pnpm build` passes with a
  shader that does not compile. `mirrors` runs the rows of `scripts/mirrors/rows.mjs` on the card itself,
  where `pnpm test` reads them by its model of one. `step` runs the field's step on made-up records and reads
  them back, which is where a law of the step gets its numbers. `disc` runs the scene on the Traced Disc
  preset and reads the traced disc's map back, failing one that is empty or holds its light in its middle: a
  texture the composite reads and no frame does, which stood empty for a day while every other check passed.
- **What the renderer hands the card is read in Node**: `node scripts/gl_calls.mjs` runs the scene on a
  stand-in for the context that writes down every call (a uniform sent, a texture on its unit, a draw) over
  fourteen scenes that between them send every row of the uniforms' tables, and prints a hash to a scene;
  `node scripts/shader_hash.mjs` prints the hash of every shader source. Equal lines before and after
  (`--tree`, `--against`) say a change to the renderer's code hands the card the same commands and the same
  text; where it renames what a shader reads, its sources are compared with the names put back (`node
  scripts/names_back.mjs <before> <after>`, over two folders of `--dump`, `--sources` or `step_hash.mjs
  --text`, the censuses' passes that `step_pair.mjs same` does not run among them), and `--seen` counts the
  lines of a merged text that stand in a text already compiled. Neither says whether a shader compiles or what
  a pass costs.
- **Film bytes are compared only at the user's word**: `node scripts/bench.mjs films --against <commit>`
  tells whether the previews of `films/` moved between two builds, for a user who asks which change moved a
  picture.
- **Where a frame's time goes is measured, not guessed**: `node scripts/bench.mjs passes [<dist> ...] [--set
  '<json>']` times every draw of a frame on the graphics card and adds them up by pass (the field's step, the
  strokes' stamp, the fade, the ring's light, the composite), which a frame rate cannot tell apart; its header
  says how to read it. The main thread's part, `advance`, is timed in Node on the laws' stand-in for the
  context by `node scripts/bench.mjs advance [<tree or commit> ...] [--set '<json>' ...] [--frames from-to]`,
  the trees in turn, which the page's count cannot tell on a busy machine. A change that claims to make the
  per-frame path cheaper names the pass and its microseconds before and after, and adds its row to
  `docs/frame_cost.md`, which holds the numbers measured so far. The step's arithmetic is not what the step
  costs (a step with none of it takes as long): the card's work there is a record read and written for each
  particle. The stamp's is a stroke's vertices while strokes are short, and at a display's frame rate the
  pixels of its quad, which reaches no farther than the stroke's light (`STROKE_REACH` in `stroke_shaders.ts`,
  one number for every stroke shader), each blended into what is there: into lit half floats a pixel is read
  back first, so a frame's strokes go into a layer cleared for the frame.
- **The step is timed beside its text before where the card's clock cannot be read.** `passes` names the card
  it drew on and stops when every pass reads 0.0: an integrated card's clock answers no query. There `node
  scripts/step_pair.mjs same <the text before> [--set '<json>']` runs both texts of the step's shader on the
  page's own records in turn and gives each one's milliseconds a step by the page's clock: the ratio reads, on
  a busy card too, where no microsecond does. A pass drawn over what is there, which does the same work when
  drawn twice, is timed there by reading back: `passes --readback 8`, the composite, or the passes
  `--readback-passes` names (`sheet,photons`), the builds named in one turn. A pass over the screen reads
  cheaper drawn again than it costs in a frame, and what a pass leaves moves the next one's time: `passes
  --rate 60` adds a whole step by the page's clock, the card waited for by a fence, which is what a change to
  the frame's passes is judged by there. `node scripts/step_pair.mjs compile <a> <b>` times the two texts'
  cold compile in turn; other agents' builds move one compile by a half, so a difference counts only when
  every round shows it. `node scripts/step_hash.mjs --text` writes a checkout's text of the step.
- **Checks take turns across the machine** (`scripts/turn.mjs`): `bench.mjs`, `lab.mjs` and the film server's
  previews and renders wait for one another, since a build measured beside another agent's Chrome measures
  that agent. A preview holds the turn for its drawing alone, a second or two; `lab.mjs` for its compiles; a
  bench holds it for its whole run, minutes, so start it once the task's previews are done. A wait prints
  `waiting for ...` and `the turn came after ...`: a slow call is a call in the queue, so read a preview's
  output unfiltered. A new script that drives Chrome takes the turn too. A queued run reads the checkout as it
  stands when its turn comes, which may be most of an hour on: no build in a checkout while its run waits
  (or the run is handed a copy of `dist/`, `--dist`), and no module touched of a worktree whose dev server a
  queued run loads. The code before a change is timed from a worktree of its own at that commit (`git worktree
  add --detach <path> <commit>`, `pnpm install --offline --frozen-lockfile`, `node scripts/screen.mjs dev`
  there for a page of it), dropped after with `node scripts/worktree.mjs drop`.
