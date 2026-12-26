---
name: pod-swarm
description: Rented Runpod pods for this repository's work - a task cut into pieces, each a delegate that writes here and computes, builds and draws on a pod, or one computation cut over pods. Use when a task is delegated in pieces, with pods or without, or the operator wants work on one pod or several («рой», «раздели на 3 пода», «запусти на подах»). Narration on Runpod is `film-voice`.
argument-hint: "<number of pods> <task>"
---

# The pod swarm

A **piece** and a **delegate** are CLAUDE.md's ("Delegating, and the queue's dispatcher"). A **pod** is a
rented Linux machine with one NVIDIA card, raised, used and ended by `scripts/pod.mjs`, whose header is the home of its
commands.

The agents, the code and every sign-in stay on this machine; a pod gets the working tree and runs a command. A pod that
ends takes with it only what was not brought back: its running jobs, and a `--detach` job nobody followed.

| The work | Where |
|---|---|
| A reference: the equations whole, a fine grid, many seeds (Python with numpy, scipy, numba; or Node) | pod |
| `node scripts/laws.mjs`, `lab.mjs shaders`, `mirrors`, `disc`, `pnpm lint`, `pnpm build` while a piece is written | pod |
| Tracers, stills, previews, a film's render | pod |
| A long reel, or one in 4K, with cuts between its clips: `node scripts/pod_film.mjs`, its parts side by side on one pod or several (its header: the minutes and the price of a strong card and of cheap ones). One with no cut: `run --gl` (`docs/checks.md`, "The shared pods") | pod |
| What a change costs a frame (`bench.mjs passes --readback 8 --readback-passes <the passes changed>`, since a pod's card gives a bench no clock), two texts of the step compared (`step_pair.mjs same`): both states on one pod, an RTX 3070 (`up --card 3070`), whose numbers the ledgers hold | pod |
| What Direct3D's compiler makes of a shader (`lab.mjs hlsl`, which draws nothing) | here |
| The checks a landing owes, sent there by `land.mjs`, once a piece | pod |

## 1. Cut the task

Write the pieces down, each with the files it changes, the check that says it is done, and the pod it works on.

- Save for the lists below, two pieces that would change the same file are one piece, or their **common part** is yours:
  written and committed first, the pieces branching from that commit.
- The lists every piece adds a line to (in `scripts/laws.mjs`, `docs/checks.md` and the `space-scene` skill's `knobs.md`
  and `craft/start.md`) are shared: each delegate's lines there are a last commit of their own, which you merge as you
  land it (step 6).
- A piece that needs another's result waits for it, in a second round.
- One computation over a range (a grid, seeds, a sweep of a knob) needs no delegates: cut the range, start each part
  yourself in the background with `run --pod <pod>`, one a pod.
- A pod carries up to three pieces: they compute side by side and take turns at its card. A piece that runs every law
  over and over has a pod to itself.
- With no shared pod up, add a pod named `landing` to the plan: `land.mjs` runs a landing's checks on it, else on a
  shared pod, never on a piece's own, and raises it again by its yes.
- The number of pods is the operator's; when they gave none, propose one in step 2. Where the task falls into fewer
  pieces, plan fewer pods and say why.

Done when every part of the task stands in exactly one piece, and each piece could be handed over without the others.

## 2. The operator's yes

One `up` raises one kind of machine, so a mixed plan is an `up` for each kind, their budgets adding up to the yes:
`--encoder` for a film, `--cpus 14` for laws, lint and builds or for several pieces, `--card 3070` for a bench.
`withsecret RUN_POD -- node scripts/pod.mjs up <pod> <pod> ... --hours <h> --rate <$/h, 1 at most> --budget <$ for all>
--dry` prints the balance and the cards in stock and rents nothing. Show the operator one table (piece, pod, what it
computes there) and below it the hours, the dearest $/h, the dollars all pods together may cost at most, and what they
will likely cost at the cheapest cards in stock. A pod is sure of its hours only when the dollars are pods × hours × the
dearest $/h; with less, say how long one lasts at that rate. Ask with `AskUserQuestion`: that plan, a smaller one, none.

The yes covers those numbers; more pods, hours or dollars are asked for anew. Done when the operator has picked a plan;
on none, the computing waits.

## 3. Raise the pods

Write the briefs of step 4 first, since a pod costs the same while nothing runs on it. Then the same commands without
`--dry`, in the background. Name a pod after its piece (lowercase, digits, dashes); a name `up` calls up already is
another agent's, so take another. The names `shared`, `shared-2`, ... are for a pod the operator wants for every thread
(`docs/checks.md`, "The shared pods"). `up` exits 3 when a pod got no card: that piece shares a pod that is up, or waits.

Done when each command has ended (it may look for a card for `--wait` minutes) with `<n> of <m> up`, and every piece has
a pod that is up, whose last moment its output tells, or waits for one.

## 4. Hand out the pieces

One delegate a piece, all started in one message, each in a worktree of its own (`delegate_task` with `isolation:
"worktree"`; without T3 the Agent tool with `isolation: "worktree"`, whose branch may start behind master). The brief,
where a piece with no pod of its own has, for the two paragraphs on the pod, `Your commands go to the shared pods:
docs/checks.md, "The shared pods".`:

```
<The piece's goal, and the check that says it is done.>
CLAUDE.md and the docs it names hold. <What is particular: the files that are yours.>
Start with `git merge --ff-only <commit>`, which `git log -1` then shows, and `pnpm install --offline --frozen-lockfile`.
Your lines in the lists of scripts/laws.mjs, docs/checks.md, knobs.md and craft/start.md are a last commit of their own;
name it in your report.

A command sent to a pod is left in the background, and its notice is the only wait: `run` and `follow` end by
themselves. `ended with <code>` and `was killed` are the command's end, and of a killed one nothing comes back. Exit
code 75 is a lost connection, the job maybe still running: `follow <job>`. Exit code 3 is that nothing came of it: send
it again.

Your pod is <pod>, up until <hh:mm> МСК. From your worktree's root, in the background:
  node scripts/pod.mjs run --pod <pod> [--no-page | --bare] [--detach] -- <command>
Every command of the piece goes by that line, `pnpm test` and the scripts that draw too: called plainly, they go to a
shared pod. `pod.mjs --help` says what goes over and what comes back. --detach is for a command longer than your
background task may run; `follow` it in the background at once, to its end: what it wrote goes with the pod, ten minutes
after the job ends. Prove the piece there as you write it: laws, lint, builds, shaders, mirrors, tracers, references.
Nothing of the piece is computed on this machine but `lab.mjs hlsl`.
A pod ends after five minutes without a command. If `run` says yours has ended, says no pod is up or names other pods,
raise it once your next command is ready, in the background:
  withsecret RUN_POD -- node scripts/pod.mjs up <pod> --again
`up already` means another delegate has raised it: send your command again in two minutes. It spends what is left of the
operator's yes and no more; I raise and end pods in every other way. If nothing is left of the yes, no card comes, or
`run` cannot reach yours twice, commit, end your turn and make that your first line: the work moves neither here nor to
another pod by itself. Secrets stay on this machine.
Commit on your branch; I land it. Report the numbers that prove the piece, the stills to look at by path, and what of
the tool failed, as it printed it.
```

Done when every piece has a running delegate, and its task, pod and worktree are written beside it.

## 5. Prove each piece while its pod stands

What changes under a running delegate reaches it only from you, so every one that runs is told the moment you know:
- **a new word of the operator**, quoted whole with its time, and sent to the other threads it concerns too; a standing
  one is landed in CLAUDE.md as well;
- **a tool mended on master** (`pod.mjs`, `land.mjs`, a check), by its commit: a delegate runs its own worktree's copy
  until it commits its work and runs `git rebase master`, no command of its waiting for a place meanwhile.

A delegate's end wakes you. Hold its numbers against the check of step 1 and look at its stills yourself, at once; a
piece that falls short, or whose job still runs, goes back to its delegate. `down <pod>` as soon as every piece on it is
proved and every job of it followed; a shared pod stays up until the operator's word or its own end. `node
scripts/pod.mjs status` names the jobs nobody followed, and answers the operator's "what is going on" with the jobs
running and the dollars so far.

A pod that ended by itself is raised by `up <pod> --again` by whoever has the next command for it, its delegate or you,
and its lost jobs are run again. With nothing left of the yes its piece is named as not finished.

Done when every piece is proved, or named as failed with its reason, and every delegate still running was told of each
new word and mended tool.

## 6. Bring it home

1. `withsecret RUN_POD -- node scripts/pod.mjs down <every pod you raised but a shared one and landing>` ends with `pods
   left: 0 of those`. Anything else is the first line of your answer: the pod's id, and that it is to be deleted in
   Runpod's console now. A shared one left up is named in the report with its last moment.
2. Land the common part first, then the pieces one after another (`node scripts/land.mjs --drop`, from each piece's
   worktree), each piece rid of the common commit by `git rebase --onto master <common commit>`, whose hash `git log
   master..HEAD` shows there, before its commits are folded: in a shared list that conflicts, master's text stays and
   the piece's lines are added to it. Then `down landing`, unless `land.mjs who` names another's.
3. Report: the pieces, each with its result; the pods, each with card, cloud, $/h, minutes and dollars (one that got no
   card with what `up` says its dropped tries cost, one that ended by itself with an estimate, called that; one raised
   again with the sum `down` prints); the balance, which Runpod counts minutes late; what stayed unchecked.

Done when every piece is landed or named as not landed with its reason, none of your pods is left but a shared one, and
`git worktree list` names only the worktrees of pieces not landed.
