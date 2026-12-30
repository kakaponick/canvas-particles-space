# How the checks work

What each check of CLAUDE.md's "Checking a change" answers and what it cannot tell; each script's header
says how to run it and read what it prints. What each pass costs now: `docs/frame_cost.md`, the step's
`docs/step_cost.md`, the composite's `docs/composite_cost.md`.

- **`pnpm test` holds the laws of the main thread**: the scene's modules without the DOM, run against the
  numbers physics gives, with no browser or card. `scripts/laws.mjs`'s header says how a law is written, how
  the run shares the machine's threads, and which laws it prints from a kept run; `scripts/laws_kept.mjs`'s, what
  keys a law (held by `scripts/laws_cases.mjs`, run by a landing that changes the runner) and which work of a law that
  does run is read from an earlier one. `--fresh` reads nothing kept. A number `advance` hands the
  renderer is read on a stand-in for the graphics context, `scripts/laws/stand_in.mjs`; a law entered as
  `waiting` prints at every run. A law's points reach as far as its knob's slider does: a law sampled at a
  knob's default missed a point drawn 6.7% off at its slider's end.
- **A past's span is read against how long its field takes to stand**, on the step's model from the scene's own
  first births (`stepModel` and `sceneOf`, as `olderPart` of `scripts/laws/birth.mjs` starts them), by where the
  bodies stand and not by a point: a trap holds them along a line and they swing in it, and one that leaks lets
  a few out for good, so a fill is the step from which the count off its place stays at what it keeps.
- **`pnpm test` holds the mirrors too**: a law written in GLSL and again in TypeScript, or in two shaders, is
  a row of `scripts/mirrors/rows.mjs` (its header gives a row's shape, its tolerance and `waits`), the GLSL
  function named, never a line, and worked out in Node by `scripts/mirrors/glsl_run.mjs`, a model of the card.
  - A row's inputs hold the knobs' ends from its first run (the farthest camera Size gives, a slider's ends, a
    ray skimming the shadow): a march that holds round the default hole can miss by orders far from it.
  - The model cannot tell what a driver says of a shader, nor what the step does on the card, nor how the
    pieces a shader draws meet on the picture: a drawn shape is seen on a still beside its law.
  - It takes a built-in function as the card does only once that one was read off the card (JavaScript's
    `atan2` stood in for the compiler's `atan` polynomial while the card stood 1.4 to 13 tolerances off).
  - A reference built on the text's own search shares its defects: such a row stands beside a law that shares
    no line with it.
- **`scripts/lab.mjs` runs the shaders on the card** in a headless Chrome, with no build and no page. `shaders` builds
  every program cold, those a render starts before its first frame too, and prints the driver's log of one that fails:
  `pnpm build` passes with a shader that does not compile. `--moved <commit>`, as a landing runs it, builds those
  alone that read otherwise there. `mirrors` runs the rows on the card itself, all or those named, as a landing names
  the ones whose text moved, a line a row with its widest gap beside the tolerance it may be, and ends in the rows
  that do not stand. A row that stands in `pnpm test` and not on the card is two
  findings: the text's, repaired by arithmetic a card rounds as Node does (never by
  the tolerance), and the model's, whose function is read off the card on a sweep of inputs and written as the
  compiler writes it, by its bits (`glsl_run.mjs`, `atan2`). `step` runs the field's step on made-up records, where a
  law of the step gets its numbers; `disc` fails a traced disc's map that is empty or holds its light in its middle,
  which no frame reads back; `system` steps scenes with the bodies of a star system on the card and flies the matter
  nearest the holes' centre beside it by `system_motion.ts`: it fails matter off the module by more than `SYSTEM_GAP` of
  its distance or `SYSTEM_SHARE` of what the bodies moved it by, and matter past every reach that does not rest, and says
  nothing of how the bodies are drawn (`--cost` times a frame with them instead); `seek` fails a scene whose seek from a copy draws another frame or gives another
  measure() than its play; `resume` one just made that goes on from another's file otherwise than that one did
  (docs/film_rules/resume.md, "Checks", names the checks of a render killed and sent again); `views` fails a second view that draws the first's own camera otherwise than the scene alone, or that
  moves the first or the matter (`--cost` times a frame with one).
- **`node scripts/gl_calls.mjs` and `node scripts/shader_hash.mjs` read in Node what the renderer hands the
  card**: every call over fifteen scenes that send every row of the uniforms' tables, and the hash of the sources
  `webgl_shaders.ts`, the field's step and a star system's passes export. Equal lines before and after say a change to the renderer's code hands the card the same
  commands and text; a change that renames what a shader reads is compared with the names put back (`node
  scripts/names_back.mjs <before> <after>`). Neither tells whether a shader compiles or what a pass costs.
- **`node scripts/preset_stills.mjs check` holds every built-in preset to its still**
  (`public/presets/<id>.webp`, which the Presets card shows), in `pnpm lint`, by the ids read off the
  sources. It cannot tell whether a still is the picture its preset draws: `node scripts/preset_stills.mjs`
  draws them anew (its header gives the options and when a preset is drawn).
- **`node scripts/fuzz.mjs` draws scenes nobody chose** (a minute of drawing within one variant of the
  step, which `--from` picks): settings at random over their
  sliders' whole ranges with their gates open, each scene held to what no setting may break: it plans, draws without a
  refused call, keeps every particle a number and counted, and comes out the same twice. It is worth its minute after
  a change to the step, the renderer or a slider's end, whose laws stand at chosen places. A broken case is made small and
  kept in `scripts/fuzz_cases/`, which `fuzz.mjs check` draws again. It sees no wrong picture that is wrong the same way
  twice: that takes a law.
- **Film bytes are compared only at the user's word**: `node scripts/bench.mjs films --against <commit>`,
  for a user who asks which change moved a picture.
- **Where a frame's time goes is measured**: `node scripts/bench.mjs passes` times every draw on the card
  and adds them up by pass, which a frame rate cannot tell apart; `node scripts/bench.mjs advance` times the
  main thread's part in Node on the laws' stand-in, the trees in turn, which the page's count cannot tell on
  a busy machine. The step's cost is the record read and written for each particle, not its arithmetic. A
  change that makes a pass dearer (a draw more, a wider quad) reads again the widths frame time ended in that
  pass (`docs/frame_cost.md`, "Where a width's frame time ends it"), and moves the spec's end with them.
- **A cost and its chase**, since a chase of 5 to 10% the card's own scatter hides
  spends hours of benches:
  - The scatter is the spread of one build's runs in the scene, max less min over their median, as the scene's
    row of `docs/step_cost.md` or the pass's of `docs/frame_cost.md` holds it, or the bench's own runs when
    they spread wider; it is cited, never assumed.
  - A law's own cost on the path it runs at the defaults, within that scatter, is taken without a chase: the
    report gives the bench's numbers and the scatter beside them.
  - A path whose effect is off costs nothing. `lab.mjs hlsl master <the change>` shows it first: every shader
    of the path holds master's temporaries, slots and divisions or fewer and keeps the branches master keeps
    (a gate the compiler flattens shows as a branch fewer and `movc` more). One bench at the end confirms it.
  - A cost above the scatter is chased from `lab.mjs hlsl`: each hypothesis is read off the assembly first,
    and gets at most one bench round (both builds, in turn).
  - A chase has a budget: its brief's, or two hours of the agent's work where the
    brief names none, waits for the card apart. At its end the agent stops with the numbers it has, and the
    dispatcher decides once: the cost is taken and entered in its ledger, or it is left, one
    line in the commit message. A chase is never handed on as it stands.
- **Master's runs are kept, not reused**: `bench.mjs passes <master's dist> <the change's dist> --keep-base`
  runs both in turn, keeps master's runs outside the repository, and prints beside its reading what the last
  bench's kept runs would have read. A kept master cannot stand in for a fresh one: on the RTX 3070 the base's
  step moved by a quarter between two benches 40 minutes apart, so alternated rounds stay the measure.
- **Where the card's clock cannot be read** (`passes` stops when every pass reads 0.0, as on a pod or an
  integrated card), `node scripts/step_pair.mjs same <the text before>` runs both texts of the step in turn on the
  page's records and gives their ratio by the page's clock; `passes --readback 8` times a pass drawn over
  what is there, and `passes --rate 60` a whole step, the card waited for, which is what a change to the
  frame's passes is judged by there. `same` runs the frame's two programs as one step, never the past's, against a pair of
  texts or a single one from before there were two; for the milliseconds of a step alone it takes `--rate 60 --draws 10`,
  whose median of paired differences repeats within some 10 µs.
- **A change to the past's text** (`matterStepSource(true)`: the matter's program in a loop) is held by `node scripts/lab.mjs step --steps <n> --gates <sum>`, whose last line tells how
  far apart it and the frame's first program leave the matter: the same bytes, or a float's last digits where the compiler
  rounded one text otherwise. Its scenes are those the change runs in (`--aim` for the flight, `--collisions 0` for a
  ring the gas leaves alone).
- **A path the defaults do not run keeps their bytes by leaving master's expressions whole**: its value is
  laid over theirs in a block of its own, behind its gate, after the loop or the expression it replaces, never
  folded into them as a select, since the compiler shares and reorders arithmetic across a whole expression.
  `same` against a text with one part of the change taken out (`step_hash.mjs --text`, the part cut from the
  file) tells which part moves the bytes, one run each.
- **A cold compile is timed in turn**: `node scripts/step_pair.mjs compile <a> <b>`. Other agents' builds
  move one compile by a half, so a difference counts only when every round shows it; the header says how to
  read the two texts linked at the same moment. `node scripts/step_hash.mjs --text` writes a checkout's text
  of the step.
- **What a shader compiles to is read without the card**: `node scripts/lab.mjs hlsl [<before> [<after>]]`,
  each a checkout's folder or a commit, takes every program's HLSL as ANGLE writes it and compiles it with fxc
  as Direct3D does under Chrome: its temporaries, slots, math, divisions, the selects a flattened branch leaves
  and the branches and loops the assembly keeps, and between two trees every count before and after with the
  opcodes gained and lost. The counts are the same at every run, so a gate, a dormant branch or a reshape is
  read here in minutes, before any bench; it takes no turn (it draws and links nothing). It keeps master's
  results by their text's hash: a cached side's seconds are its own run's load, so two trees' seconds are read
  off their HLSL (`--keep`) run through fxc at the same moment. It shows nothing of a `flat` varying, which
  Chrome on Direct3D 11 draws every triangle of a program slower for (1.6 to 1.9 times a line's pass): numbers the
  corners agree on are handed on unflat. It cannot tell time: what a count costs a frame
  and a compile's seconds are the card's, so a compile is judged by the "page: drawing" of
  `measure.mjs`, from a checkout of each state, in turn on one pod.
- **Checks take turns across the machine** (`scripts/turn.mjs`): `bench.mjs`, `lab.mjs` and the film
  server's previews and renders wait for one another, since a build measured beside another agent's Chrome
  measures that agent. The turn goes in the order it was asked for (the header says who waits for whom), and
  `node scripts/turn.mjs waits [--hours 24]` sums the waits by kind. A preview holds the turn a second or two,
  `lab.mjs disc` or `step` for its run, a bench for its whole run (minutes), so start a bench once the task's previews
  are done. A wait prints `waiting for ...`: a slow call is a call in the queue, so read a preview's output
  unfiltered. A new script that drives Chrome begins with `podFirst` (`scripts/pod_first.mjs`)
  and takes the turn too, unless it draws and links nothing (`lab.mjs hlsl`); a check of the page of your own, in
  `scratch/`, is sent by hand, since `openBrowser` refuses this machine. A check of the panels alone draws nothing and
  runs here plainly, by `openUi` of `scripts/ui_page.mjs`; an interface task's that needs the scene, under
  `SPACE_HERE=operator` (CLAUDE.md), the one value of it the hook lets through.
- **A queued run reads the checkout as it stands when its turn comes**, maybe most of an hour on: build nothing in a
  checkout while its run waits (or hand it a copy of `dist/`, `--dist`), edit nothing in one whose command is `waiting
  for a place` on a pod, which is sent the working tree when the place comes, and touch no module of a worktree whose
  dev server a queued run loads. The code before a change is timed from a worktree of its own at that commit (`git
  worktree add --detach <path> <commit>`, `pnpm install --offline --frozen-lockfile`, `node scripts/screen.mjs dev`
  for a page of it), dropped after with `node scripts/worktree.mjs drop`.
- **What stands ready on a pod** outlives the command that made it, in the pod's `POD_KEPT`: a browser for `space.mjs
  still` and `preview` (`mcp/warm_browser.mjs`), the stills it drew, a chain's steps (`scripts/kept.mjs`). A change to one
  owes its cases on a pod: `scripts/warm_cases.mjs` (with the page), `scripts/kept_cases.mjs` (`--bare`).
- **How a pod is raised and ended** (`scripts/pod*.mjs`, `pod_*.sh`) owes `node scripts/pod_cases.mjs`, here and by hand:
  pod.mjs against a made-up Vast.ai, no card, no key, half a minute. Who rents a pod out is a module behind the
  interface of `scripts/pod_providers.mjs`.
- **The laws' kept runs outlive their pod**: a landing brings master's home (`pod.mjs kept`), and `up` hands them to a new
  pod. A landing prints a law that waits from its last run, by its day, until its own subject's code is edited.
- **Agents at once are counted by the bottleneck**, the pods: 2 to 3 running laws on each; a
  task that makes a check cheaper lands before those that wait for it. `queue.mjs print` says who draws now and who
  waits (`queue.mjs up`: the live page the operator is shown); `turn.mjs waits` and `land.mjs log` sum the waits. A
  piece comes to this machine only for `lab.mjs hlsl`, as an interface task, or where the operator, asked for a pod,
  picked this machine (CLAUDE.md).
- **The shared pods**: the rented pods named `shared`, `shared-2`, ... draw for every thread of this project through one
  queue (`scripts/pod_queue.mjs`), and count for it: this machine computes nothing but lint (`scripts/lint.mjs`: the types,
  ESLint, the audit and each guard, side by side), `lab.mjs hlsl`, whose compiler is Windows' own, the scores of
  `photo_match.mjs`, whose budget is kept here, an interface task's checks, and a task the operator sent here when asked
  for a pod (CLAUDE.md).
  - A script that draws, and `pnpm test`, sends itself there, called plainly from the checkout's root. The header of
    `scripts/pod_first.mjs` says what its line may name, how a file it reads goes along, and which exit codes are no
    check's answer. A piece with a pod of its own (`pod-swarm`) names it: `SPACE_POD=<pod>` before the command.
  - Every other check (`bench.mjs`, `step_pair.mjs`, `step_hash.mjs`, a build) and a script of your own are sent by
    hand: `node scripts/pod.mjs run --pod shared --no-page -- <command>`, without `--no-page` for one that draws the page.
    Its `--help` says what comes back: a build there proves that it builds and leaves no `dist/` here.
  - Two states of the page are timed in one command, which builds both there: `-- bash -c 'pnpm exec vite build --outDir
    dist_after && git checkout "$SPACE_BASE" -- src && pnpm exec vite build --outDir dist_before && node scripts/bench.mjs
    passes dist_before dist_after --readback 8'`, `$SPACE_BASE` being the commit the branch left master at.
  - A film of some length goes by hand too, to a pod of its own where the operator gave one: by `node
    scripts/pod_film.mjs <film> <out.mp4> --pods <pod>,<pod>`, its parts side by side, with cuts or without
    (`docs/film_rules/parts.md`).
  - Two runs held against each other, by bytes or by seconds, are drawn on one pod, one after the other.
  - A batch is sent whole, side by side in one call: the next free place goes to the checkout that holds the fewest
    (`scripts/pod_queue.mjs`), so another's first command goes before the rest of yours. A place once taken is held to its
    end, so laws and other runs of minutes go no more at once than "Agents at once" says. Stills go several to a
    `space.mjs` line (its header), a line for each shared pod that is up.
  - With no shared pod up a script that draws ends with 3: whoever needs it, a delegate too, raises it (`withsecret
    VAST -- node scripts/pod.mjs up shared --again`), and with no yes left the dispatcher asks for one (CLAUDE.md,
    "Delegating, and the queue's dispatcher"); the work waits for it. `down shared` and `down --all`
    end every thread's work there, so they wait for the operator's word.
- **A check runs where what it reads moved** (`scripts/land_owes.mjs`): a landing compares the programs the
  renderer hands the driver, and the code each long check reaches without its comments, with master's. A word
  of the interface, a comment or a skill owes lint and at most the build. A new long check is owed
  by such a comparison, never by a file's name alone, and `scripts/land_cases.mjs`, run by a landing that
  changes the rules, fails one owed by a change that moves nothing it reads.
- **Once, at the landing**: lint (before a commit too: CLAUDE.md), here and before a pod is sought, then build, shaders,
  `pnpm test`, `lab.mjs mirrors`, `disc` and `system` run
  once, those that are owed, in `land.mjs`, never again by hand after a rebase; while working, run a law by its words or one lab
  command.
- **Landings take turns across the machine too** (`scripts/land.mjs`, whose header says what it runs, in what
  order, how long a check may hold the queue, and what it does when master moves by hand): a branch waits its
  ticket, rebases once, on the landing before it, and its checks are raced by no other landing. `land.mjs owes`
  prints what a change owes and why, `who` who lands and who waits, and `log` each landing's wait, its end and
  each check's seconds. A landing refused `hung past <limit> s` or `waited past <limit> s for the machine's
  turn`: read its output's end in its file before asking again; a check that hung once is run alone (`node
  scripts/lab.mjs shaders`) to see whether it hangs again, and one that waited, after `turn.mjs waits` names
  who held the turn.
- **A silent revert is refused before the queue** (`scripts/land_reverts.mjs`, whose header gives the rule):
  a branch whose text of a file it changes holds again, hunk by hunk, what a landing of master's recent
  first-parent history replaced, outside the branch's own commits, as a `git reset --soft master` over an old
  tree does. The refusal names each file and the landings it undoes, and how to carry the branch's own diff
  onto master (`git diff <the commit before the oldest> HEAD -- <own files>`, applied with `git apply -3` on
  a new branch from master). An undo that is meant names the landing's hash in a commit message of the
  branch. `land.mjs judge` runs what refuses before the queue, landing nothing.
- **A run to be followed is redirected in Git Bash**, or by `Start-Process -RedirectStandardOutput`: PowerShell's
  `>` and `2>` hand a running command's output to the file in blocks, its stderr at its end.
