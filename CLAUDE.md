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
     onto `git merge-base HEAD master`, never onto `master`, and `git diff --stat master...HEAD` listing the
     task's files alone. It waits its turn, rebases, runs the checks the diff owes, writes their lines into the
     commit message and moves master. `land.mjs owes` names the checks it runs and those yours to run before, all
     but a built-in preset's still, which only the table below names.
     Landed, push unasked, from the main checkout: `git push origin master`, which
     deploys the site. A refused push is reported, never forced.
  4. Remove it with `node scripts/worktree.mjs drop <worktree>` from the main checkout: a removal that walks a
     `node_modules` junction empties the folder it points at.
- **Renders live in one folder, the main checkout's `films/`**: every video and
  picture of the scene shown to others, a film's in `films/<film>/out/`, any other in
  `films/out/<task>/` (from a worktree: `films/README.md`, "Renders"). Done when all your report links,
  bar those in git, lie there.
- **The Artifacts gallery**, `docs/artifacts/README.md`, holds each **artifact**: what a picture shows and no
  law puts there (a line, a seam, flicker). Look there first when a picture looks wrong; one it lacks enters, with
  its picture, in the task's commit, cured or not.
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
  operator's yes, the dispatcher's to give by the standing word below, on three facts: what it leaves out, where
  in the knobs' ranges it stops holding, and what nature's law would cost (frame time, compile time, a pass).
  Without the yes the change carries nature's law, or that part waits. The yes goes into the comment
  over the law's code. A simplification found in the code with no yes is reported with the same three facts.
- **The standing word: a decision is taken as recommended.** Taste, a simplification and the task's scope (never a
  rented machine) are the dispatcher's to decide, nature's law first and its cost second; its report says what it took and why, and a simplification's yes names this
  word. A delegate brings it such a decision, with the options and its recommendation.
- **A commit message**: a subject line of what changed, then why and how it was checked, in short paragraphs with
  the numbers that decided it.
- **Text an agent reads** (this file, `docs/`, a skill, a brief) is written with the `writing-for-agents` skill.
- **A doc says what holds now**: a change replaces the text it makes stale, and how it got there (its date, its
  package, its runs' numbers) goes into the commit message.
- **A rule of this file stands here alone**, and other text names it by its bold words; the change that lifts
  one deletes its line here, enters those words in `LIFTED` of `scripts/doc_rot.mjs` and takes out every trace lint
  then names.
- **A figure of the machine or a tool is its command** (`land.mjs log`, `turn.mjs waits`), and a bound a doc
  states names the script that holds it.

## Delegating, and the queue's dispatcher

The **dispatcher** is the agent the operator talks to; a **delegate** is one it sends, in a thread of its own or
not. A **piece** is what one delegate finishes alone: files no other changes, and a check that says it is done.
Cutting, briefing, proving and landing pieces is `pod-swarm`'s.

- **Delegate a piece** that can run beside your work, as many as "Agents at once" (`docs/checks.md`) says.
- **The operator's interrupt stops your delegates** and their commands in line, not a pod's jobs. Tell each
  delegate to go on: it hears out its pod jobs by `pod.mjs wait` and resends the rest.
- **Lint is this machine's**: `pnpm lint`, types and audit in it, runs here for any
  task, before each commit but one of work in progress.
- **Nothing else is computed on this machine**, an interface task (below) and one
  sent here (2) aside: `space.mjs`,
  `pnpm test` and the scripts that draw send themselves to the rented pods' queue; `bench.mjs`, every other check, a
  build and your own scripts go by `pod.mjs run` (`docs/checks.md`, "The shared pods", which names what else runs
  here). The dispatcher
  1. before its thread's first job, a delegate's too, runs `node scripts/queue.mjs up` and gives `preview_open`
     the address, `reuseExistingTab: false`;
  2. raises a shared pod a job needs (`withsecret RUN_POD -- node scripts/pod.mjs up shared --again`; a delegate
     for its own job); no yes left, asks for one, and for the next (`shared-2`) when `pod.mjs status` shows
     a job that outlasts the pod, two waiting, or two at every shared card (`pod-swarm`, step 2). Any ask
     offers this machine first: picked, the task's commands, `land.mjs` too, run here
     under `SPACE_HERE=operator`;
  3. asks for a pod of its own for hundreds of stills or a long film;
  4. ends its thread's needless jobs: on a pod by `pod.mjs stop <job>`, in line by killing them.
- **An interface task is this machine's**: one that changes the panels, their words, an
  address or how the page is worked, and no law, shader or per-frame path. It runs here as in (2).
- **In any task the panels are seen and pressed by `node scripts/ui_page.mjs`** (its head says how), with no scene.
- **Wait by the tool** (a hook holds it): a pod's command runs in the foreground, `pod.mjs
  wait` hears out one still at work, a notice tells a delegate's end. A delegate's jobs end before its turn does.
- **What pods taught is `.claude/skills/pod-swarm/experience.md`**: read it before your
  first job on a pod and when one fails or draws wrong. What yours teaches goes in by its head's rule, with any task's
  commit; a delegate's, into its report.
- **A photograph is matched by `photo_match.mjs`, on a budget**: at OVER its best is put
  back and reported.

## Checking a change

Every check the table owes runs once on the finished change, `land.mjs`'s at the landing alone but lint, every output in
the commit message; `docs/checks.md` says how each works.
Code marked `not run` owes its checks when next changed.

**`docs/physics_plan.md` is closed to new packages**: a finding goes into its commit message, one line.

| The change | Owes |
|---|---|
| Any | `pnpm lint` clean; `pnpm build`, where the page is built from it |
| A shader's text | `node scripts/lab.mjs shaders` |
| A setting, preset, film-format key or script word added, renamed or removed; a setting's label, hint, description, default, slider end or spec field (unit, `real`, `gate`, category); a guide's text (`FILM_GUIDE`, `SCRIPT_GUIDE`, `REEL_GUIDE`, the `space-scene` skill but its friction log) | the audit, `node .claude/skills/space-scene/scripts/audit.mjs`, no problem; a `gate` entered or changed, `node scripts/gates.mjs --keys <keys>`, no failure; a built-in preset added or what it sets changed, its still, `node scripts/preset_stills.mjs` |
| A law: a module `scripts/laws.mjs` bundles, a number a law of `scripts/laws/` names, either text of a mirror (`scripts/mirrors/rows.mjs`) | `pnpm test`, every law holding |
| Either text of a mirror, GLSL its function reads, or the model of the card (`scripts/mirrors/glsl_run.mjs`) | `node scripts/lab.mjs mirrors`, every row holding on the card |
| The text of the field's step (`field_step.ts`, `step_*.ts`), no number to change | `node scripts/step_hash.mjs` before and after, the same lines if the text stays; else `node scripts/step_pair.mjs same <the text before>`, the same bytes in every scene its loops run in |
| The traced disc's map (`line_shaders.ts`, `flows.ts`, `disc_trace.ts`, the composite's `TRACED_DISC`, the flows and the map in `scene.ts` or `particle_renderer.ts`) | `node scripts/lab.mjs disc` |
| What moves matter among a star system's bodies (`step_system*.ts`, `system_motion.ts`, `field_laws.ts`, `stepSpace`'s loop) | `node scripts/lab.mjs system` |
| A neighbour star's gas (`donor.ts`, `donor_gas*.ts`) | `node scripts/lab.mjs gas` |
| A claim of a cheaper per-frame path | the pass's microseconds before and after (`node scripts/bench.mjs passes`, on a pod `--readback 8 --readback-passes <pass>`: `docs/checks.md`, "Where the card's clock cannot be read"; or `advance` for the main thread), which replace its "Now" in `docs/frame_cost.md` or the file it names |

- **A threshold is the law's own**: a number out is a finding, fixed in that change or entered as
  `waiting('<id>', ...)`, with its id's line in `docs/physics_plan.md`'s "Laws waiting" (what is to hold, what
  waits on it), never a threshold or a mirror's tolerance moved to
  pass.
- **A law earns its run** (`docs/writing_laws.md`, before one is added or changed, or what it holds is): it
  stands in its subject's file of `scripts/laws/`, one written twice with its row of `scripts/mirrors/rows.mjs`.
- **A frame's cost** is chased only above the card's scatter (`docs/checks.md`, "A cost and its chase").

## Devices

Current browsers with WebGL2 on desktop-class hardware, one code path, defaults tuned for it. A hard rule:
legacy browsers and weak devices get no fallback, polyfill, lighter mode, lowered default or feature turned
off, and no change is held back or reshaped by its cost on them.

## Earlier films

The scene is built for the film made next: the laws, defaults and look right today draw every film of
`films/` from then on. A hard rule: no flag, preset, mode or default holds an earlier look, and no change is
held back or reshaped by the films it redraws or counts them as its cost in a plan or a report.
`.claude/hooks/earlier_films.mjs` sends back a text that does.

## UX

Every panel reads well at its defaults and still lets the user change layout and look; a UI change is judged
by readability, compactness and clarity first. Before a change to a panel (the bar, a card, a row, a hint,
the palette, the Bench, undo, the films panel), read `docs/ux.md` and the file its table names for the part;
before one to how the scene is worked by hand or to what is drawn over it, `docs/ux_scene.md`.

## Render performance

Frame time is the hard constraint. The **per-frame path**: `renderFrame` (`particle_canvas.tsx`), `advance`
(`scene.ts`), the field's step (two vertex shaders `field_step.ts` joins from `step_*.ts`, run by
`field_feedback.ts` for every particle), `render` (`particle_renderer.ts`) and the composite fragment shader
(`composite_shader.ts` with its `composite_*.ts`). The step and its stroke cost per particle (24 000 by
default, 200 000 at most), the composite per pixel.

- **Gated**: code that runs only while its uniform or flag is non-zero and costs nothing otherwise; in a
  shader `if (u_<effect> > 0.0)`, the uniform 0 while the effect is off.
- **Deterministic**: one seed and one film draw the same bytes every time on one machine (another card or
  driver may round a sine differently).

Before a change to that path or the renderer, read `docs/render.md`, what holds each invariant; one that adds a
uniform, texture, program or per-particle value, `docs/render_adding.md` too. Every change keeps them:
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
  `Fate`.
- **Motion is frame-rate independent**, a particle's light adds whatever its speed, and gravity is never
  scaled by the flight speed.
- **The composite shader is gated effect by effect.**
- **Uniforms go through the dirty-checked setters**, a vector of separate numbers as a row of its table, and
  every texture on its unit of `TEXTURE_UNITS`.
- **Every GL resource is created inside `createParticleRenderer`**, so a restored context rebuilds it all.
- **No render shift**: between frames the look changes only as nature or the viewer asks; a finer map or law
  takes over unseen (`docs/render.md`).
- **The page never waits for a shader.**

**The parts of the scene**: before a change to one, read the one file of `docs/scene/` that its row of
`docs/scene.md`'s table names. A law a change settles is written there.

## Driving the scene as an agent

`window.space` (`src/lib/scene_api.ts`) drives the page in development, and on a deployed build with `?agent`; the
`space-scene` skill says how, and makes films. Before adding or changing a setting, a spec, `measure()` or
`public/index.md`, read `docs/settings.md`.

- **Each fact has one home**, which `docs/settings.md` names; a guide quotes a slider's value only beside its
  key.
- **A number that shapes the picture is a knob**, its spec's default the value the code would have held;
  where physics gives the value, a multiple of it, 1 the real thing. Only what frame time, memory or precision
  holds stays in the code.
- **Every control opens as far as it goes**, a loop's round too: its end
  moves out until past it no still or motion changes, its law has no answer, or frame time, memory or
  precision, measured, stops it. Its range's comment names the stop.
- **Every length around the hole is in its radii**, so Black Hole Size alone scales it.
- **Nature's constants and the scene's units have one home**, `src/lib/units.ts`: imported, or interpolated
  into GLSL, never written again as a literal, in another form or under a new name.

## Films

A film is a folder of `films/` (its `README.md`), made by `films.mjs new`; a change to one adds its line (`films.mjs
made`) in its commit, a new one its still. **A film goes to production silent**: no sound in
git or on the site, its lines as subtitles. Before changing film code, read the file `docs/films.md` names for it; a new
rule goes there.
