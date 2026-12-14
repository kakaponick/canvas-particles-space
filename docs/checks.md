# How the checks work

What each check of CLAUDE.md's "Checking a change" answers and what it cannot tell; each script's header
says how to run it and read what it prints. `docs/frame_cost.md` holds what each pass costs now.

- **`pnpm test` holds the laws of the main thread** (`scripts/laws.mjs`, whose header says how a law is
  written): the scene's modules without the DOM, run against the numbers physics gives, with no browser or
  card. The run shares the laws and their cases among processes below normal priority, the machine's threads
  but two shared evenly among the laws' runs at the time (14 of 16 alone, 7 each for two; `--jobs <n>` a
  number of its own, which a landing gives as the threads but two), and runs every one, a broken one too; each
  law's line carries its seconds, and the run ends with its time, the ten laws that took longest, the longest
  case (below which no run ends) and every broken law by name. A law whose inputs are what they were at a run
  where it held is printed from that run, `kept` beside its seconds, and not run (`scripts/laws_kept.mjs`: its
  subject's scripts, the bundle's modules they name with all those import, the files its subject read, the
  runner's code, Node's version); `--fresh` runs every one. The whole run, 511 laws on 13.12.2026 beside other
  agents' work, in three, six and twelve processes: master's laws 2 016, 857 and 617 s by the clock (4 676,
  4 349 and 4 659 s of the processor), its longest law 712 to 968 s, five scenes of the step's model, one of
  them 348 to 500 s alone; with the long laws split into cases 1 188, 610 and 456 s (3 181, 3 528 and 4 178 s:
  two threads of a core share the processor), the longest case 104 to 183 s; two runs side by side 1 060 and
  1 068 s in three each, 730 and 732 s in six, 845 and 851 s in twelve. A run whose inputs did not move takes
  15 s, a law by its words a few seconds. A law is kept by its subject's inputs: over
  the last twenty landings of master a kept run would have spared 27% of a run's laws and 19% of its seconds,
  a change to any of the 109 of the bundle's 116 files that scene.ts imports running the 21 subjects that build
  a scene again, one to a subject's laws that subject alone (83% of the laws kept), one to docs or tools none.
  A number `advance` hands the renderer (a frame's `composite`, its `step`) is read on a stand-in for the
  graphics context, `scripts/laws/stand_in.mjs`; a law entered as `waiting` prints at every run. A law's
  points reach as far as its knob's slider does: the law of Ray Image's images sampled 15.6 r_s, Image Reach's
  default, while the slider reached 52 r_s, where a point was drawn 6.7% off.
- **A past's span is read against how long its field takes to stand**, on the step's model from the scene's own
  first births (`stepModel` and `sceneOf`, as `olderPart` of `scripts/laws/birth.mjs` starts them), by where the
  bodies stand and not by a point: a trap holds them along a line and they swing in it, and one that leaks lets
  a few out for good, so a fill is the step from which the count off its place stays at what it keeps
  (14.12.2026: Expansion below Inertia 1, 0 to 3 of 5 600 off at Expansion −3 and Inertia 0.9).
- **`pnpm test` holds the mirrors too**: a law written in GLSL and again in TypeScript, or in two shaders, is
  a row of `scripts/mirrors/rows.mjs` (its header gives a row's shape, its tolerance and `waits`), the GLSL
  function named, never a line, and worked out in Node by `scripts/mirrors/glsl_run.mjs`, a model of the card.
  A row's inputs hold the knobs' ends from its first run (the farthest camera Size gives, a slider's ends, a
  ray skimming the shadow): a ray march of 48 even steps held 0.5% round the default hole and missed by 40%
  to 5 000% from a camera 770 r_s off. The model cannot tell what a driver says of a shader, nor what the
  step does on the card, nor how the pieces a shader draws meet on the picture: a drawn shape is seen on a
  still beside its law, a line that turns near a hole among its scenes. It takes a built-in function as the
  card does only once that one was read off the card: the pair's turn through `atan(y, x)` held here for a
  day, JavaScript's `atan2` standing in for the compiler's polynomial, while the card stood 1.4 to 13
  tolerances off. A reference built on the text's own search shares its defects: `movingLegFine` starts from
  `movingLeg`'s aim and shoots in its frame, so a frame skewed round a closing pair held the row within 3e-3 while
  both stood up to 0.16 r_s / c off the first image (F37); such a row stands beside a law that shares no line with
  it (there, the first image found from launches over the whole sky).
- **`scripts/lab.mjs` runs the shaders on the card** in a headless Chrome, with no build and no page.
  `shaders` builds every program cold and prints the driver's log of one that fails: `pnpm build` passes
  with a shader that does not compile. `mirrors` runs the rows on the card itself, a line a row with its
  widest gap beside the tolerance it may be, and ends in the rows that do not stand. A row that stands in
  `pnpm test` and not here is two findings: the text's, repaired by arithmetic a card rounds as Node does
  (never by the tolerance), and the model's, whose function is read off the card on a sweep of inputs and
  written as the compiler writes it, by its bits (`glsl_run.mjs`, `atan2`). `step` runs the field's
  step on made-up records, where a law of the step gets its numbers; `disc` fails a traced disc's map that is
  empty or holds its light in its middle, a texture the composite reads and no frame does, which stood empty
  for a day while every other check passed; `seek` fails a scene whose seek from a copy draws another frame or
  gives another measure() than its play, which no other check reads.
- **`node scripts/gl_calls.mjs` and `node scripts/shader_hash.mjs` read in Node what the renderer hands the
  card**: every call over fourteen scenes that send every row of the uniforms' tables, and the hash of every
  shader source. Equal lines before and after say a change to the renderer's code hands the card the same
  commands and text; a change that renames what a shader reads is compared with the names put back (`node
  scripts/names_back.mjs <before> <after>`). Neither tells whether a shader compiles or what a pass costs.
- **Film bytes are compared only at the user's word**: `node scripts/bench.mjs films --against <commit>`,
  for a user who asks which change moved a picture.
- **Where a frame's time goes is measured**: `node scripts/bench.mjs passes` times every draw on the card
  and adds them up by pass, which a frame rate cannot tell apart; `node scripts/bench.mjs advance` times the
  main thread's part in Node on the laws' stand-in, the trees in turn, which the page's count cannot tell on
  a busy machine. The step's cost is the record read and written for each particle, not its arithmetic. A
  change that makes a pass dearer (a draw more, a wider quad) reads again the widths frame time ended in that
  pass (`docs/frame_cost.md`, "Where a width's frame time ends it"), and moves the spec's end with them: F19's
  second draw took a flow's Size from 181 to 168, and showed a rule that narrowed a line 2 400 px wide.
- **A cost and its chase** (the operator, 12.12.2026). E22, E40, F21 and F27 each spent one to three hours of
  benches, most of it waiting for the card, chasing 5 to 10% that the card's own scatter hid.
  - The scatter is the spread of one build's runs in the scene, max less min over their median, as the scene's
    row of `docs/step_cost.md` or the pass's of `docs/frame_cost.md` holds it, or the bench's own runs when
    they spread wider; it is cited, never assumed. On the RTX 3070 the step's rows read, for the build before
    a change: at the defaults 7% (E22's master, 104.8 to 113.0 µs) to 33% (F21's, 107.9 to 147.3); at 200 000
    in flight 2.4% (459.0 to 470.1) to 6.2% (396.5 to 422.6); a disc of 200 000 0.9% (452.3 to 456.4).
  - A law's own cost on the path it runs at the defaults, within that scatter, is taken without a chase: the
    report gives the bench's numbers and the scatter beside them.
  - A path whose effect is off costs nothing. `lab.mjs hlsl master <the change>` shows it first: every shader
    of the path holds master's temporaries, slots and divisions or fewer and keeps the branches master keeps
    (a gate the compiler flattens shows as a branch fewer and `movc` more). One bench at the end confirms it.
  - A cost above the scatter is chased from `lab.mjs hlsl`: each hypothesis is read off the assembly first,
    and gets at most one bench round (both builds, in turn).
  - A chase has a budget (the operator, 13.12.2026): its brief's, or two hours of the agent's work where the
    brief names none, waits for the card apart. At its end the agent stops with the numbers it has, and the
    agent the operator talks to decides once: the cost is taken and entered in `docs/frame_cost.md`, or what
    is left is a package with its size (`docs/physics_plan.md`, "A new package") and waits its turn there. A
    chase is never handed on as it stands: the moving echo's cost (F30, F37, F31) went through eight sessions
    and eleven hours by 13.12.2026, and its sheet table still stood at 2.0 to 2.3 of master's.
- **Master's runs are kept, not reused**: `bench.mjs passes <master's dist> <the change's dist> --keep-base`
  runs both in turn, keeps master's runs outside the repository (by its build's hash, the scene, the timing,
  the card, driver and browser), and prints beside its reading what the last bench's kept runs would have read.
  On the RTX 3070 a kept master could not stand in for a fresh one (F21 against `4ff42ae2`, 12.12.2026, three
  runs each in turn a bench): read against runs kept 40 minutes before, the step came to 0.950 of the reading
  in turn at the defaults, where the base's runs in turn spread 2.7%, and 1.007 at 200 000; between two benches
  40 minutes apart the base's step at 200 000 moved from 560 to 403 µs, its runs within each 0.9 to 8.3%. One
  fresh run of the base against the kept spread passed the first case and refused the second, so no check of a
  run tells a kept base that holds from one that does not. Alternated rounds stay the measure; what a bench
  costs is its wait for the turn (25 to 28 minutes that night), not its runs.
- **Where the card's clock cannot be read** (`passes` stops when every pass reads 0.0, as on an integrated
  card), `node scripts/step_pair.mjs same <the text before>` runs both texts of the step in turn on the
  page's records and gives their ratio by the page's clock; `passes --readback 8` times a pass drawn over
  what is there, and `passes --rate 60` a whole step, the card waited for, which is what a change to the
  frame's passes is judged by there. `same` runs the frame's program alone: a change to the past's text alone (`fieldStepVertexShaderSource(..., true)`) is held by `node scripts/lab.mjs step --steps <n>` beside the same run without `--steps`, their records' hashes equal, on scenes where the change runs (`--aim` for the flight, `--collisions 0` for a ring the gas leaves alone).
- **A path the defaults do not run keeps their bytes by leaving master's expressions whole** (E67, 13.12.2026):
  its value is laid over theirs in a block of its own, behind its gate, after the loop or the expression it
  replaces, never folded into them as a select. The compiler shares and reorders arithmetic across a whole
  expression: a select of the frame's place inside the clock's loop over the holes, never taken at the defaults,
  moved 170 000 of 86 million floats by their last digits there, and the same value laid after that loop moved
  none. `same` against a text with one part of the change taken out (`step_hash.mjs --text`, the part cut from
  the file) tells which part moves the bytes, one run each.
- **A cold compile is timed in turn**: `node scripts/step_pair.mjs compile <a> <b>`. Other agents' builds
  move one compile by a half, so a difference counts only when every round shows it; the header says how to
  read the two texts linked at the same moment. `node scripts/step_hash.mjs --text` writes a checkout's text
  of the step.
- **What a shader compiles to is read without the card**: `node scripts/lab.mjs hlsl [<before> [<after>]]`,
  each a checkout's folder or a commit, takes every program's HLSL as ANGLE writes it and compiles it with fxc
  as Direct3D does under Chrome: its temporaries, slots, math, divisions, the selects a flattened branch leaves
  and the branches and loops the assembly keeps, and between two trees every count before and after with the
  opcodes gained and lost. The counts are the same at every run and no measurement moves them, so a gate, a
  dormant branch or a reshape is read here in minutes, before any bench; it takes no turn (it draws and links
  nothing), its browser's two seconds wait out a measurement, its compiles run beside one at below-normal
  priority, which moved no bench (1.009 of the step without them, the runs' spread 6.2%), and it keeps
  master's results by their text's hash, the seconds with them: a cached side's seconds are its own run's load, so
  two trees' seconds are read off their HLSL (`--keep`) run through fxc at the same moment (the step's one call of the
  retarded solve read 881.7 against a cached 581.5, and 468 against 1 065 run together, 14.12.2026). It cannot tell time: what a count costs a frame and
  a compile's seconds are the card's; its own fxc seconds are /O3's alone (F39's flow program read 3.1 -> 305 s while
  the page's cold start held, 52.9 and 52.8 s against 49.5 and 46.7), so a compile is judged by `measure.mjs`'s
  "page: drawing" of both builds, in turn. E22's passes as landed (`1cc2020b` against `d240c395`): the step's
  temporaries 138 to 139, `udiv` +2, run on every particle with three `movc` picking the result, the branch
  flattened after `stepSpace`, which the card read as 1.04 and 1.07 of the frame's step; its repair
  (`b1e55c7b` against `dbd78f64`) took both divisions out.
- **Checks take turns across the machine** (`scripts/turn.mjs`): `bench.mjs`, `lab.mjs` and the film
  server's previews and renders wait for one another, since a build measured beside another agent's Chrome
  measures that agent. The turn goes in the order it was asked for, a ticket a waiter, a dead waiter's skipped
  (the header says who waits for whom); a script of a checkout older than 12.12.2026 holds no ticket. Each
  turn writes a line as it is given back (`turns.jsonl` of `~/.canvas-particles-space/`: what for, its kind,
  when asked, taken and given back), and `node scripts/turn.mjs waits [--hours 24]` sums the waits by kind: how
  long the checks wait for the card is read there. A preview holds the turn a second or two, `lab.mjs` for its compiles, a bench for its
  whole run (minutes), so start a bench once the task's previews are done. A wait prints `waiting for ...`:
  a slow call is a call in the queue, so read a preview's output unfiltered. A new script that drives Chrome
  takes the turn too, unless it draws and links nothing (`lab.mjs hlsl`): its browser starts as a job getting
  ready (`getReady`), which a measurement waits for and which waits for a measurement. A queued run reads the checkout as it stands when its turn comes, maybe most of an hour
  on: build nothing in a checkout while its run waits (or hand it a copy of `dist/`, `--dist`), and touch no
  module of a worktree whose dev server a queued run loads. The code before a change is timed from a worktree
  of its own at that commit (`git worktree add --detach <path> <commit>`, `pnpm install --offline
  --frozen-lockfile`, `node scripts/screen.mjs dev` for a page of it), dropped after with
  `node scripts/worktree.mjs drop`.
- **Landings take turns across the machine too** (`scripts/land.mjs`, whose header says what it runs, in what
  order, and what it does when master moves by hand): a branch waits its ticket, rebases once, on the landing
  before it, and its checks are raced by no other landing; 12.12.2026's 37 landings cost 106 rebases, 114 runs
  of `pnpm test` and 180 builds. `land.mjs owes` prints what a change owes and why (a mirror by its GLSL cut
  as the card cuts it, the laws by the modules they bundle), `who` who lands and who waits, and `log` reads
  `landings.jsonl` beside the turns' log: a landing's wait, its end and each check's seconds. No check holds
  the queue past its limit, three times its longest successful run of the last twenty in that log, ten
  minutes at least (`land.mjs limits` prints each and why); its clock stands while it says it waits for the
  card's turn, and one such wait stops at 30 minutes. Past either, its process tree is stopped and the
  landing refused, `hung past <limit> s` or `waited past <limit> s for the machine's turn`, with its output's
  end. The habit: read that end in its file before asking again; a check that hung once is run alone
  (`node scripts/lab.mjs shaders`) to see whether it hangs again, and one that waited, after `turn.mjs
  waits` names who held the turn. A landing's `lab.mjs shaders` waited 46 minutes on 13.12.2026 for a turn a
  killed check had left behind, its process number since given to the waiter's own Chrome: a file of the turn
  now beats every 5 s from a thread of its own, and a waiter takes away one that stood a minute untouched,
  saying `taken away` (turn.mjs's header).
- **A check at below-normal priority**, when the machine is loaded: `node scripts/low.mjs <command>`, as
  `node scripts/low.mjs pnpm build`, runs it and all it starts below normal and exits with its status; cmd's
  `start /belownormal /wait` hands back its own status, 0 when the check failed. `pnpm test` lowers itself,
  so a survey of every core at normal priority starves a landing's laws: one `lab.mjs sheet` ran them 7 to 10
  times their seconds, past their limit (13.12.2026); such a survey runs through `low.mjs` too.
  PowerShell's `>` and `2>` hand a running check's output to the file in blocks, its stderr at its end: a run
  to be followed is redirected in Git Bash, or by `Start-Process -RedirectStandardOutput`.
