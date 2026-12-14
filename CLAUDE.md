# canvas-particles-space

A WebGL particle flight through space, ending in a black hole: nature's laws as closely as a frame can run
them.

## Working here

- **A worktree of your own** for a task that changes files: several agents share this repository, the main
  checkout included.
  1. `git worktree add ../canvas-particles-space-<task> -b <branch> master`, then
     `pnpm install --offline --frozen-lockfile` there.
  2. Build into its own `dist/`; preview films with `node .claude/skills/space-scene/scripts/space.mjs` run
     from it (the `space` MCP server serves the `dist/` of the checkout the session started in). Commit work
     in progress before an experiment and undo it by its own edit, never `git checkout <file>`. Rebase as
     soon as master lands on your files (`git log <base>..master -- <files>`), while a conflict is a few hunks.
     What the task writes beside the change (bundles, logs, stills, benches) goes in the worktree's
     `scratch/`, which git and lint ignore and step 4 takes away with the worktree.
  3. Land with `node scripts/land.mjs` (`--drop` does step 4 too), the work committed, its commits folded
     onto `git merge-base HEAD master`, never onto `master`, and `git diff --stat master HEAD` listing the
     task's files alone. It waits for the machine's one landing, rebases, runs the checks the diff owes,
     writes their lines into the commit message and fast-forwards master; a conflict or a failed check comes
     back with its files or its output, to fix and ask again. `land.mjs owes` names the checks it runs and
     those it cannot judge, which are yours before you ask.
  4. Remove it with `node scripts/worktree.mjs drop <worktree>` from the main checkout: it stops the dev
     server and never walks a `node_modules` junction, which would empty the folder it points at.
- **The friction log**: before a film or a change to the scene, read the file of its kind that
  `.claude/skills/space-scene/references/friction.md` names. A detour the scene, a tool, the machine or these
  rules cost you, or a defect the operator sends back that you could have caught, leaves its habit beside the
  tool, knob or doc it is about, and what is still missing as an entry there, in the task's commit; a change
  that builds an entry's missing piece deletes it.
- **The operator's yes, in the current conversation**, before a rented machine (a Runpod pod: narration, any
  GPU work; the lines, voices and expected cost named, as the film-voice skill says) and before a download
  over a gigabyte (a model, a dataset, a library's snapshots: the internet goes through a phone; its size
  named). A plan leaves such a fetch out and lists it, with its size, among what is left.
- **Defects are fixed in the task**: a bug, a broken check, a reviewer's blocker or major found while making
  or changing something is fixed without asking (a rented machine excepted) and named in the report. A
  question, an audit or a review the operator asked for only reports.
- **A simplification** of a law is whatever does short of nature's: a term left out, a closed form that holds
  in part of a knob's range, a stand-in for an equation to be solved, a cut for frame time. It needs the
  operator's yes, asked with three facts: what it leaves out, where in the knobs' ranges it stops holding, and
  what nature's law would cost (frame time, compile time, a pass). Without the yes the change carries nature's
  law, or that part waits. The yes goes, dated, into the comment over the law's code. A simplification found
  in the code with no yes is reported with the same three facts.
- **The operator's standing word (09.12.2026): a decision is taken as recommended.** Taste, a
  simplification, the task's scope and a push of master (10.12.2026) are decided by the agent the operator
  talks to, as it recommends, nature's law first and its cost second; it acts and says in its report what it
  took and why, and an agreed simplification's dated yes names this word. An agent working for another agent
  never pushes and brings such a decision, with the options and its recommendation, to the agent that sent
  it. A rented machine still waits for the operator's own word.
- **A brief for another agent** points here and at `docs/`, and states only the goal and what is particular
  to the task; its checks are those of "Checking a change".
- **Agents at once are counted by the machine's bottleneck** (the operator, 14.12.2026): 2 to 3 running laws,
  each on the card once, at its end; a task that makes a check cheaper lands before those that wait for it.
  `turn.mjs waits` and `land.mjs log` give the queue as it stands; `docs/checks.md` how the card and the
  laws' threads are shared.
- **One package of `docs/physics_plan.md` an agent** (12.12.2026): once it lands, the agent stops and reports;
  the next package, a follow-up too, goes to a fresh agent with a brief of its own, never chained onto the
  thread that landed the last.
- **A commit message**: a subject line of what changed, then short paragraphs of why and how it was checked,
  with the numbers that decided something.

## Checking a change

**The operator's word (13.12.2026): no tests.** An agent writes the code by reading it and lands it: it runs no
law, no `lab.mjs` command, no bench, no still, no film to check, no `step_pair` or `step_hash`, and measures no
package's size before building it. `land.mjs` runs only `pnpm build`, `pnpm lint` and `lab.mjs shaders` (the code
builds, the page's programs compile). Where this file or `docs/` asks for a check, a measure, a bench or a still,
this word overrides it until the operator lifts it; the table below says what the checks were.

**The plan is closed to new packages (13.12.2026)**, taken by the agent the operator talks to on the standing word
of 09.12.2026, because the plan grew as fast as it was done: an agent enters no new package and splits none. A
finding goes into its commit message, one line, and nowhere else; what a package leaves undone is written into
its own section, never a new one.

Each check owed is run once on the finished change, and what it prints goes into the commit message.
`docs/checks.md` says how each works and how to read it.

| The change | Owes |
|---|---|
| Any | `pnpm build`, `pnpm lint` clean; `node scripts/lab.mjs shaders`, every program building |
| A setting, preset, film-format key or script word added, renamed or removed; a setting's label, hint, description, default, slider end or spec field (unit, `real`, `gate`, `mode`, category); a guide's text (`FILM_GUIDE`, `SCRIPT_GUIDE`, `REEL_GUIDE`, the `space-scene` skill but its friction log) | the audit, `node .claude/skills/space-scene/scripts/audit.mjs`, no problem; a `gate` or `mode` entered or changed, `node scripts/gates.mjs --keys <keys>`, no failure |
| A law: a module `scripts/laws.mjs` bundles, a number a law of `scripts/laws/` names, either text of a mirror (`scripts/mirrors/rows.mjs`) | `pnpm test`, every law holding |
| Either text of a mirror, GLSL its function reads, or the model of the card (`scripts/mirrors/glsl_run.mjs`) | `node scripts/lab.mjs mirrors`, every row holding on the card |
| The text of the field's step (`field_step.ts`, `step_*.ts`), no number to change | `node scripts/step_hash.mjs` before and after, the same lines if the text stays; else `node scripts/step_pair.mjs same <the text before>`, the same bytes in every scene its loops run in |
| What the traced disc's map is drawn from (`line_shaders.ts`, `flows.ts`, `disc_trace.ts`, the composite's `TRACED_DISC`, the flows and the map in `scene.ts` or `particle_renderer.ts`) | `node scripts/lab.mjs disc`, the map holding the flow |
| A claim of a cheaper per-frame path | the pass's microseconds before and after (`node scripts/bench.mjs passes`, or `advance` for the main thread), which replace its "Now" in `docs/frame_cost.md` |
| Only `films/` or docs | build and lint |

- **Build, lint, shaders, the audit, `pnpm test`, `lab.mjs mirrors` and `disc` run once, at the landing**
  (`land.mjs`), never again by hand after a rebase; while working, run a law by its words or one lab command.
- **A threshold is the law's own**: a number out is a finding, fixed in that change or entered as `waiting`
  for the package of `docs/physics_plan.md` that repairs it, never a threshold or a mirror's tolerance moved
  to pass.
- **A law a change brings** is entered in its subject's file of `scripts/laws/`, and a law written in two
  places gets its row of `scripts/mirrors/rows.mjs`.
- **A frame's cost is measured**, and checks that drive Chrome take turns across the machine
  (`scripts/turn.mjs`); `docs/frame_cost.md` holds what each pass costs now.
- **A cost is chased only above the card's scatter** (12.12.2026): a law's own cost on its path at the
  defaults, within the run-to-run scatter `docs/step_cost.md` and `docs/frame_cost.md` measure, is taken; a
  path whose effect is off costs nothing, shown by `lab.mjs hlsl` first and one bench at the end; a chase
  starts with `lab.mjs hlsl`, one bench round a hypothesis at most (`docs/checks.md`, "A cost and its chase").

## Devices

Current browsers with WebGL2 on desktop-class hardware, one code path, defaults tuned for it. A hard rule:
legacy browsers and weak devices get no fallback, polyfill, lighter mode, lowered default or feature turned
off, and no change is held back or reshaped by its cost on them.

## Earlier films

The scene is built for the film made next: the laws, defaults and look right today draw every film of
`films/` from then on. A hard rule: no flag, preset, mode or default holds an earlier look, and no change is
held back or reshaped by the films it redraws or counts them as its cost in a plan or a report.
`.claude/hooks/earlier_films.mjs` sends back an answer, a file's text or a commit message that keeps or
prices an earlier look.

## UX

Every panel reads well at its defaults and still lets the user change layout and look; a UI change is judged
by readability, compactness and clarity first. Before a change to a panel, read `docs/ux.md`: the rail of
categories, where a setting sits, groups and Fine Tuning, hints, toolbar panels, the film's timeline,
sliders, the camera's keys, scrolling.

## Render performance

Frame time is the hard constraint. The **per-frame path**: `renderFrame` (`particle_canvas.tsx`), `advance`
(`scene.ts`), the field's step (the vertex shader `field_step.ts` joins from `step_*.ts`, run by
`field_feedback.ts` for every particle), `render` (`particle_renderer.ts`) and the composite fragment shader
(`composite_shader.ts` with its `composite_*.ts`). The step and its stroke cost per particle (24 000 by
default, 200 000 at most), the composite per pixel.

- **Gated**: code that runs only while its uniform or flag is non-zero and costs nothing otherwise; in a
  shader `if (u_<effect> > 0.0)`, the uniform 0 while the effect is off.
- **Deterministic**: one seed and one film draw the same bytes every time on one machine (another card or
  driver may round a sine differently).

Before a change to the per-frame path, the renderer, the step or the composite, read `docs/render.md`: what
holds each invariant and how a new uniform, texture, program or per-particle value joins it. Every change
keeps them:
- **The scene reads no store, no window and no clock**: a frame depends only on its `SceneInput`, what
  happens over time is a setting on a clock, random numbers come from the scene's seed.
- **The modules the scene reaches are laws or show**, each entered in `scripts/scene_kinds.mjs`; a law
  imports no show and no joint.
- **The per-frame path allocates nothing**, and **React never renders per frame**; no loop over the
  particles runs in JavaScript.
- **The first script carries the scene and Settings only**; the modes and docks are chunks of their own.
- **Opening Settings builds nothing**.
- **The field is the graphics card's**: nothing of it is read back by a frame.
- **The step is its parts**, none over 400 lines; each loop is called in one place, `main`, handed its
  `Stepped`.
- **Motion is frame-rate independent**, a particle's light adds whatever its speed, and gravity is never
  scaled by the flight speed.
- **The composite shader is gated effect by effect.**
- **Uniforms go through the dirty-checked setters**, a vector of separate numbers as a row of its table, and
  every texture on its unit of `TEXTURE_UNITS`.
- **Every GL resource is created inside `createParticleRenderer`**, so a restored context rebuilds it all.
- **The page never waits for a shader.**
- **The loop runs only while it is visible.**
- **The renderer calls WebGL2 directly.**

**The parts of the scene**: before a change to one, read its file of `docs/scene/`, which `docs/scene.md`
names. A law a change settles is written there, replacing the text it replaces.

`pnpm build` (`tsc -b`) leaves stray `vite.config.js`, `vite.config.d.ts` and `*.tsbuildinfo` in the root:
delete them.

## Driving the scene as an agent

`window.space` (`src/lib/scene_api.ts`) reads and changes every setting, plays and skips the opening and
measures the scene; it loads in development, and on a deployed build with `?agent`. The `space-scene` skill
drives the page and makes films. Before adding or changing a setting, a spec, `measure()` or
`public/index.md`, read `docs/settings.md`.

- **Each fact has one home**, which `docs/settings.md` names; a guide quotes a slider's value only beside its
  key.
- **A number that shapes the picture is a knob** (a strength, falloff, reach, rate, share or colour), its
  spec's default the value you would have written into the code; where physics gives the value, the knob is
  a multiple of it, 1 the real thing. Only what frame time, memory or precision holds stays in the code, with
  a comment saying so. Each slider's end lies where nature puts its range, where the picture stops changing,
  or where frame time, memory or precision stops it, and the spec's comment says which.
- **Every length around the black hole is in black hole radii**, so Black Hole Size alone scales the hole.
- **Nature's constants and the scene's units have one home**, `src/lib/units.ts`: imported, or interpolated
  into GLSL, never written again as a literal, in another form or under a new name.

## Films

A film is a folder of `films/` (`films/README.md`), made by `node scripts/films.mjs new`; whoever makes or
changes one adds its line in the same commit:
`node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`. Before changing film
code, read the file `docs/films.md` names for it and add a new rule there; `docs/fractal_films.md` for the
Mandelbrot zoom (any `fractal*` file).
