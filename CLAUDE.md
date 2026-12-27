# canvas-particles-space

A WebGL particle flight through space, ending in a black hole: nature's laws as closely as a frame can run
them.

## Working here

- **A worktree of your own** for a task that changes files: several agents share this repository, the main
  checkout included.
  1. `git worktree add ../canvas-particles-space-<task> -b <branch> master`, then
     `pnpm install --offline --frozen-lockfile` there.
  2. Commit work in progress before an experiment and undo it by its own edit, never `git checkout <file>`. Rebase as
     soon as master lands on your files.
     What the task writes beside the change goes in its `scratch/`, which git and lint ignore.
  3. A delegate commits on its branch, reports and ends here: its dispatcher proves the piece and does the rest.
     Land with `node scripts/land.mjs` (`--drop` does step 4 too), the work committed, its commits folded
     onto `git merge-base HEAD master`, never onto `master`, and `git diff --stat master HEAD` listing the
     task's files alone. It waits its turn, rebases, runs the checks the diff owes, writes their lines into the
     commit message and moves master; a conflict or a failed check comes back with its output. `land.mjs owes` names the checks it runs and those yours to run before.
     Landed, push unasked (the operator, 26.12.2026), from the main checkout: `git push origin master`, which
     deploys the site. A refused push is reported, never forced.
  4. Remove it with `node scripts/worktree.mjs drop <worktree>` from the main checkout, which never walks a
     `node_modules` junction: that would empty the folder it points at.
- **Renders live in one folder, the main checkout's `films/`** (the operator, 26.12.2026): every video and
  picture of the scene shown to others, a film's in `films/<film>/out/`, any other in
  `films/out/<task>/` (from a worktree: `films/README.md`, "Renders"). Done when all your report links,
  bar those in git, lie there.
- **The friction log**: before a film or a change to the scene, read the file of its kind that
  `.claude/skills/space-scene/references/friction.md` names. A detour the scene, a tool, the machine or these
  rules cost you, or a defect the operator sends back that you could have caught, leaves its habit beside the
  tool, knob or doc it is about, and what is still missing as an entry there, in the task's commit; a change
  that builds an entry's missing piece deletes it.
- **The operator's yes, in the current conversation**, before a rented machine (a Runpod pod, `--again` aside; what
  for, hours and dollars named, as `pod-swarm` and `film-voice` say) and before a download
  over a gigabyte (a model, a dataset, a library's snapshots: the internet goes through a phone; its size
  named). A plan leaves such a fetch out and lists it, with its size, among what is left.
- **Defects are fixed in the task**: a bug, a red check, a reviewer's blocker or major found while making
  or changing something is fixed without asking (a rented machine excepted) and named in the report. A
  question, an audit or a review the operator asked for only reports.
- **A simplification** of a law is whatever does short of nature's: a term left out, a closed form that holds
  in part of a knob's range, a stand-in for an equation to be solved, a cut for frame time. It needs the
  operator's yes, asked with three facts: what it leaves out, where in the knobs' ranges it stops holding, and
  what nature's law would cost (frame time, compile time, a pass). Without the yes the change carries nature's
  law, or that part waits. The yes goes, dated, into the comment over the law's code. A simplification found
  in the code with no yes is reported with the same three facts.
- **The operator's standing word (09.12.2026): a decision is taken as recommended.** Taste, a
  simplification and the task's scope (never a rented machine) are the dispatcher's to decide, nature's law
  first and its cost second; its report says what it took and why, and a simplification's dated yes names this word. A delegate brings it such a decision, with the options and its recommendation.
- **A commit message**: a subject line of what changed, then short paragraphs of why and how it was checked,
  with the numbers that decided it.
- **Text an agent reads** (this file, `docs/`, a skill, a brief) is written with the `writing-for-agents`
  skill loaded (the operator, 24.12.2026).
- **A doc says what holds now**: a change replaces the text it makes stale, and how it got there (its date, its
  package, its runs' numbers) goes into the commit message.
- **A word of the operator has one home, here**, and other text names it by its date; the change that lifts
  one deletes its line here, enters it in `LIFTED` of `scripts/doc_rot.mjs` and takes out every trace lint
  then names.
- **A figure of the machine or a tool is its command** (`land.mjs log`, `turn.mjs waits`), and a bound a doc
  states names the script that holds it.

## Delegating, and the queue's dispatcher

The **dispatcher** is the agent the operator talks to; a **delegate** is one it sends, in a thread of its own or
not. A **piece** is what one delegate finishes alone: files no other changes, and a check that says it is done.
Cutting, briefing, proving and landing pieces is `pod-swarm`'s.

- **Delegate a piece** that can run beside your work, as many as "Agents at once" (`docs/checks.md`) says.
- **The operator's interrupt stops your delegates** and their commands in line, not a pod's jobs: send each on, to
  `pod.mjs wait` and resend the rest.
- **Nothing is computed on this machine** (the operator, 26.12.2026): `space.mjs`, `pnpm test` and the scripts
  that draw send themselves to the rented pods' queue; every other check, a build and your own scripts are sent ("The
  shared pods" there). The dispatcher
  1. before its thread's first job, a delegate's too, runs `node scripts/queue.mjs up` and gives `preview_open`
     the address, `reuseExistingTab: false`;
  2. raises a shared pod a job needs (`pod.mjs up shared --again`); no yes left, asks the operator for one, and for
     the next (`shared-2`) when `pod.mjs status` shows a job that would outlast the pod, two waiting for a
     place, or two at every shared card (`pod-swarm`, step 2);
  3. asks for a pod of its own for hundreds of stills or a long film;
  4. ends its thread's needless jobs: on a pod by `pod.mjs stop <job>`, in line by killing them.
- **Wait by the tool** (the operator, 26.12.2026; a hook holds it): a pod's command runs in the foreground, `pod.mjs
  wait` hears out one still at work, a notice tells a delegate's end; its jobs end first.
- **What pods taught is `.claude/skills/pod-swarm/experience.md`** (the operator, 27.12.2026): read it before your
  first job on a pod and when one fails or draws wrong. What yours teaches goes in by its head's rule, with any task's
  commit; a delegate's, into its report.
- **A photograph is matched by `photo_match.mjs`, on a budget** (the operator, 26.12.2026): at OVER its best is put
  back and reported.

## Checking a change

Every check the table owes is run once on the finished change, and what it prints goes into the commit
message; `land.mjs` runs those a script can judge and writes their lines there, and `docs/checks.md` says how
each works and how to read it. Code marked `not run` owes its checks when a change next touches it.

**`docs/physics_plan.md` is closed to new packages**: a finding goes into its commit message, one line.

| The change | Owes |
|---|---|
| Any | `pnpm lint` clean; `pnpm build`, where the page is built from it |
| A shader's text | `node scripts/lab.mjs shaders`, every program building |
| A setting, preset, film-format key or script word added, renamed or removed; a setting's label, hint, description, default, slider end or spec field (unit, `real`, `gate`, category); a guide's text (`FILM_GUIDE`, `SCRIPT_GUIDE`, `REEL_GUIDE`, the `space-scene` skill but its friction log) | the audit, `node .claude/skills/space-scene/scripts/audit.mjs`, no problem; a `gate` entered or changed, `node scripts/gates.mjs --keys <keys>`, no failure; a built-in preset added or what it sets changed, its still, `node scripts/preset_stills.mjs` |
| A law: a module `scripts/laws.mjs` bundles, a number a law of `scripts/laws/` names, either text of a mirror (`scripts/mirrors/rows.mjs`) | `pnpm test`, every law holding |
| Either text of a mirror, GLSL its function reads, or the model of the card (`scripts/mirrors/glsl_run.mjs`) | `node scripts/lab.mjs mirrors`, every row holding on the card |
| The text of the field's step (`field_step.ts`, `step_*.ts`), no number to change | `node scripts/step_hash.mjs` before and after, the same lines if the text stays; else `node scripts/step_pair.mjs same <the text before>`, the same bytes in every scene its loops run in |
| What the traced disc's map is drawn from (`line_shaders.ts`, `flows.ts`, `disc_trace.ts`, the composite's `TRACED_DISC`, the flows and the map in `scene.ts` or `particle_renderer.ts`) | `node scripts/lab.mjs disc`, the map holding the flow |
| What moves matter among a star system's bodies (`step_system*.ts`, `system_motion.ts`, `field_laws.ts`, `stepSpace`'s loop) | `node scripts/lab.mjs system`, the card as the module |
| A claim of a cheaper per-frame path | the pass's microseconds before and after (`node scripts/bench.mjs passes`, or `advance` for the main thread), which replace its "Now" in its ledger: `docs/frame_cost.md`, the step's `docs/step_cost.md`, the composite's `docs/composite_cost.md` |

- **A threshold is the law's own**: a number out is a finding, fixed in that change or entered as
  `waiting('<id>', ...)`, with its id's line in `docs/physics_plan.md`'s "Laws waiting" (what is to hold, what
  waits on it; a new id is a line there, never a package), never a threshold or a mirror's tolerance moved to
  pass.
- **A law earns its run** (`docs/writing_laws.md`, before one is added or changed, or what it holds is): it
  stands in its subject's file of `scripts/laws/`, one written twice with its row of `scripts/mirrors/rows.mjs`.
- **A frame's cost is measured**, and chased only above the card's scatter (`docs/checks.md`, "A cost and its
  chase").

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
by readability, compactness and clarity first. Before a change to a panel (the bar, a card, a menu, a control,
a slider, a hint, the palette, the presets, Changed, the Bench, the history of steps, the films panel and its
timeline), read `docs/ux.md` and the file its table names for the part; before one to how the scene is worked
by hand or to what is drawn over it, `docs/ux_scene.md`.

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

Before a change to the per-frame path, the renderer, the step or the composite, read `docs/render.md`, what
holds each invariant; one that adds a uniform, texture, program or per-particle value, `docs/render_adding.md`
too. Every change keeps them:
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

**The parts of the scene**: before a change to one, read the one file of `docs/scene/` that its row of
`docs/scene.md`'s table names. A law a change settles is written there, replacing the text it replaces.

## Driving the scene as an agent

`window.space` (`src/lib/scene_api.ts`) drives the page in development, and on a deployed build with `?agent`; the
`space-scene` skill says how, and makes films. Before adding or changing a setting, a spec, `measure()` or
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

A film is a folder of `films/` (its `README.md`), made by `films.mjs new`; a change to one adds its line (`films.mjs
made`) in its commit, a new one its still. **A film goes to production silent** (the operator, 26.12.2026): no sound in
git or on the site, its lines as subtitles. Before changing film code, read the file `docs/films.md` names for it; a new
rule goes there.
