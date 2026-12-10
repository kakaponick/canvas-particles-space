# canvas-particles-space

A WebGL particle flight through space, ending in a black hole. Its goal is a copy of nature's laws as close as
a frame can run them. React drives only the UI; the scene runs in one requestAnimationFrame loop.

## Working here

- **Work in a worktree of your own**: several agents share this repository, the main checkout included. A task
  that changes files:
  1. `git worktree add ../canvas-particles-space-<task> -b <branch> master`, then
     `pnpm install --offline --frozen-lockfile` there (seconds, from pnpm's store).
  2. Build into that worktree's `dist/` and preview films with
     `node .claude/skills/space-scene/scripts/space.mjs` run from it (the `space` MCP server serves the
     `dist/` of the checkout the session started in). Commit work in progress on the branch before an
     experiment (undone by its own edit, never `git checkout <file>`), and rebase it as soon as master lands
     on its files (`git log <base>..master -- <files>`), while a conflict is a few hunks.
  3. Once its checks pass ("Checking a change"): rebase on master, `git -C <main checkout> merge --ff-only
     <branch>`, then `pnpm build` in the main checkout, whose `dist/` the `space` server and a local preview
     show. Commits are folded onto `git merge-base HEAD master`, never onto `master`, which moves between two
     commands; `git diff --stat master HEAD` lists the task's files alone before the merge.
  4. Remove it from the main checkout with `node scripts/worktree.mjs drop <worktree>`, which stops its dev
     server and never walks a `node_modules` junction (a removal that walks one empties the folder it points at).
- **The friction log**: before a film or a change to the scene, read the file of its kind that
  `.claude/skills/space-scene/references/friction.md` names. When the scene, a tool, the machine or the
  instructions cost you a detour, or the operator sends back a defect you could have caught, the habit that
  avoids it goes beside the tool, the knob or the doc it is about, and what is still missing becomes an
  entry there in the shape its head gives, in the task's commit. A change that builds an entry's missing
  piece deletes the entry.
- **A rented machine waits for the operator's yes.** A Runpod pod (narration, any GPU work) starts only after
  the operator agrees to that run in the current conversation, with the lines, voices and expected cost
  named; the film-voice skill says how.
- **A large download waits for the operator's yes.** The machine's internet goes through a phone. Data of more
  than a gigabyte (a library's snapshots, a model, a dataset) is fetched only after the operator agrees to
  that fetch in the current conversation, with its size named. A plan is written without such a fetch, and
  names what it would bring, with its size, among what is left.
- **Critical and major defects are fixed without asking** (a rented machine excepted): a bug, a broken check,
  or a reviewer agent's blocker or major, found while a task makes or changes something, is fixed within that
  task and named in the report. What is not a defect is decided under the standing word below:
  taste between working options, a simplification of a law, a push, the task's scope. A question, an audit or a review the
  operator asked for only reports.
- **A law is simplified only with the operator's yes.** A simplification is whatever a law of the scene does
  short of nature's: a term left out, a closed form that holds in part of a knob's range, a stand-in for an
  equation that has to be solved, a cut made for frame time. A change that would bring one first asks the
  operator, naming what it leaves out, where in the knobs' ranges it stops holding and what nature's law would
  cost (frame time, compile time, a pass); without the yes the change carries nature's law, or that part of
  it waits. The yes goes, with its date, into the comment over the law's code. A simplification found in the
  code with no yes there is reported with the same three facts.
- **The operator's standing word (09.12.2026): a decision is taken as recommended.** What the two rules above
  leave to the operator (taste, a simplification, the task's scope) and a push of master (10.12.2026) the
  agent the operator talks to decides as it recommends, nature's law first and then its cost, acts on it and
  says in its report which it took and why; a simplification it agrees to gets its dated yes in the code's
  comment, naming this word. An agent working for another agent never pushes, and brings such a decision,
  with the options and its recommendation, to the agent that sent it. A rented machine still waits for the
  operator's own word.
- **A brief for another agent** points here and at `docs/`, and states only the goal and what is particular to
  the task; its checks are those "Checking a change" gives for its kind.
- **A commit message** is a subject line of what changed, then a few short paragraphs: why, and how it was
  checked, with the numbers that decided something.

## Checking a change

A change owes the checks of its kind, each run once on the finished change; what each prints goes into the
commit message. How each check works and how to read it: `docs/checks.md`.

| The change | Owes |
|---|---|
| Any | `pnpm build` and `pnpm lint`, both clean, and `node scripts/lab.mjs shaders`, every program building |
| Adds, renames or removes a setting, a preset, a key of the film format or a word of a script; changes a setting's label, hint, description, default or a slider's end, what its spec says of it (unit, `real`, `gate`, `mode`, category), or a guide's text (`FILM_GUIDE`, `SCRIPT_GUIDE`, `REEL_GUIDE`, the `space-scene` skill but its friction log) | the audit, `node .claude/skills/space-scene/scripts/audit.mjs`, printing no problem; for a `gate` or a `mode` entered or changed, `node scripts/gates.mjs --keys <keys>` printing no failure |
| Changes a law: a module `scripts/laws.mjs` bundles, a number a law of `scripts/laws/` names, or either text of a law written twice (a row of `scripts/mirrors/rows.mjs`) | `pnpm test`, every law holding |
| Changes the text of the field's step (`field_step.ts`, `step_*.ts`) and is to change no number | `node scripts/step_hash.mjs` before and after, the same lines, when the shader's text is to stay; otherwise `node scripts/step_pair.mjs same <the text before>`, the same bytes in every scene its loops run in |
| Changes what the traced disc's map is drawn from (`line_shaders.ts`, `flows.ts`, `disc_trace.ts`, the composite's `TRACED_DISC`, the flows and the map in `scene.ts` or `particle_renderer.ts`) | `node scripts/lab.mjs disc`, the map holding the flow |
| Claims to make the per-frame path cheaper | the pass and its microseconds before and after (`node scripts/bench.mjs passes`, or `advance` for the main thread), which replace that pass's "Now" in `docs/frame_cost.md` |
| Touches only `films/` or docs | nothing beyond build and lint |

- **After a rebase on a master that moved**: build, lint and the shaders again, and the audit and `pnpm test`
  where the change owes them, then fast-forward at once.
- **A threshold is the law's own.** A number that is out is a finding, fixed in that change or entered as
  `waiting` for the package of `docs/physics_plan.md` that repairs it; no threshold is moved and no mirror's
  tolerance widened to pass.
- **A change that brings a law enters it** in `scripts/laws/`, in its subject's file; a law written in two
  places gets its row of `scripts/mirrors/rows.mjs`.
- **A frame's cost is measured, not guessed**, and checks that drive Chrome take turns across the machine
  (`scripts/turn.mjs`): `docs/checks.md` says how, and `docs/frame_cost.md` holds what each pass costs now.

## Devices

Current browsers with WebGL2 on desktop-class hardware: one code path, defaults tuned for that hardware.
Legacy browsers and weak devices are not supported, and that is a hard rule: no fallback, polyfill, lighter
mode, lowered default or feature turned off for them, and no change held back or reshaped by what it would
cost on them.

## Earlier films

The scene is built for the film made next: a change takes the laws, the defaults and the look that are right
today, and the films in `films/` are drawn by them from then on. The picture a film had before is not kept,
and that is a hard rule: no flag, preset, mode or default holds an earlier look, and no change is held back or
reshaped by the films it redraws, or counts them as its cost in a plan or a report. A hook holds it
(`.claude/hooks/earlier_films.mjs`): an answer, a file's text or a commit message that keeps or prices an
earlier look is sent back.

## UX

Every panel reads well at its defaults and still lets the user change layout and look. Judge a UI change by
readability, compactness and clarity first. Before a change to a panel, read its rules in `docs/ux.md`: the
rail of categories, where a setting sits, groups and Fine Tuning, one-line hints in the context menu, panels
opened from the toolbar, the film's timeline, sliders, the camera's keys, scrolling.

## Render performance

Frame time is the hard constraint. The **per-frame path** is `renderFrame` (`particle_canvas.tsx`), `advance`
(`scene.ts`), the field's step (the vertex shader `field_step.ts` joins from `step_*.ts`, which
`field_feedback.ts` runs once a frame for every particle), `render` (`particle_renderer.ts`) and the composite
fragment shader (`composite_shader.ts`, joined from the `composite_*.ts` beside it). The main thread only
gathers a frame's numbers: no loop over the particles runs in JavaScript. Per particle the step and its
stroke cost, times the particle count (24 000 by default, 200 000 at most); per pixel the composite costs.

Two words used here and in `docs/`:
- **Gated**: the code runs only while its uniform or flag is non-zero and costs nothing otherwise; in a shader,
  `if (u_<effect> > 0.0)` with the uniform 0 while the effect is off.
- **Deterministic**: one seed and one film draw the same bytes every time on one machine. The field is stepped
  by the graphics card, and another card or driver may round a sine or a square root differently.

Before a change to the per-frame path, the renderer, the step or the composite, read `docs/render.md`: the
frame's pipeline and, for each invariant below, what holds it and how a new uniform, texture, program or
per-particle value joins it. The invariants every change keeps:
- **The scene reads no store, no window and no clock**: a frame depends only on its `SceneInput`, what happens
  over time is a setting on a clock, and random numbers come from the scene's seed (`scripts/scene_kinds.mjs`
  in `pnpm lint` holds it).
- **The modules the scene reaches are laws or show**, each entered in `scripts/scene_kinds.mjs`; a law imports
  no show and no joint.
- **The per-frame path allocates nothing**, and **React never renders per frame**.
- **The first script carries the scene and Settings only**; the modes and docks are chunks of their own.
- **Opening Settings builds nothing**.
- **The field is the graphics card's**: nothing of it is read back by a frame.
- **The step is its parts**, none over 400 lines (`scripts/step_parts.mjs`); each loop is called in one place,
  `main`, and is handed its `Stepped`.
- **Motion is frame-rate independent**, and a particle's light adds whatever its speed; gravity is never
  scaled by the flight speed.
- **The composite shader is gated effect by effect.**
- **Uniforms go through the dirty-checked setters**, a vector of separate numbers as a row of its table, and
  every texture on its unit of `TEXTURE_UNITS`.
- **Every GL resource is created inside `createParticleRenderer`**, so a restored context rebuilds it all.
- **The page never waits for a shader.**
- **The loop runs only while it is visible.**
- **The renderer calls WebGL2 directly.**

**The parts of the scene.** Before a change to one, read its file of `docs/scene/`, which `docs/scene.md`
names: the laws its code keeps. A law a change settles is written in its part's file, replacing the text it
replaces; a new thing drawn round the holes, on the sheet or in 3D goes into the file of the part it joins.

**Gotcha**: `tsc -b`, inside `pnpm build`, writes stray `vite.config.js`, `vite.config.d.ts` and
`*.tsbuildinfo` files into the repo root. Delete them if they appear.

## Driving the scene as an agent

`window.space` (`src/lib/scene_api.ts`) reads and changes every simulation setting, plays, skips and replays
the page's opening and measures the scene's state. It loads in development, and on a deployed build only with
`?agent`. To drive the page or make a film, use the `space-scene` skill. Before adding or changing a setting,
a spec, `measure()` or `public/index.md`, read `docs/settings.md`.

- **Each fact has one home**: a setting's range, unit, nature's value, gate, mode and category in its spec and
  its meaning in `setting_descriptions.ts` (both read through `describe`), the page's commands in `help()`,
  the scene's state in `measure()`, the film format in `FILM_GUIDE`, how to use the knobs in the skill, the
  rules for the code here and in `docs/`. A guide quotes a slider's value only beside its key, where the audit
  holds it.
- **A number that shapes the picture is a knob.** Agents make films from the knobs alone. A change that brings
  a strength, a falloff, a reach, a rate, a share or a colour gives each a spec whose default is the value you
  would have written into the code; where physics gives the value, the knob is a multiple of it and 1 is the
  real thing. What stays in the code is what frame time, memory or precision holds, with a comment that says
  so. Each end of a slider lies where nature puts its range, where the picture stops changing, or where frame
  time, memory or precision stops it, and the spec's comment says which.
- **Every length around the black hole is in black hole radii**, so Black Hole Size alone scales the hole.
- **Nature's constants and the scene's units have one home**, `src/lib/units.ts`: a module imports the number
  and a GLSL text takes it by interpolation; none is written a second time, as a literal, in another form or
  under a new name.

## Films

A film is a folder of `films/`, `films/README.md` its layout: `node scripts/films.mjs new` makes one with its
`meta.json`, and whoever makes or changes a film adds its line to that record, its model's id included, in
the same commit (`node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`).

Before changing film code, read its rules in the file `docs/films.md` names for that code, and add a new rule
there; `docs/fractal_films.md` for the Mandelbrot zoom, its films and the page's Mandelbrot mode (any
`fractal*` file).
