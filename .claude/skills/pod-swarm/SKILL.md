---
name: pod-swarm
description: Rented pods (Vast.ai, or Runpod) for this repository's work - a task cut into pieces, each a delegate that writes here and computes, builds and draws on a pod, or one computation cut over pods. Use when a task is delegated in pieces, with pods or without, or the operator wants work on one pod or several («рой», «раздели на 3 пода», «запусти на подах»). Narration on Runpod is `film-voice`.
argument-hint: "<number of pods> <task>"
---

# The pod swarm

A **piece** and a **delegate** are CLAUDE.md's ("Delegating, and the queue's dispatcher"). A **pod** is a
rented Linux machine with one NVIDIA card, raised, used and ended by `scripts/pod.mjs`, whose `--help` is the home of
its commands. It rents on Vast.ai; `up --runpod`, under `withsecret RUN_POD`, on Runpod.

The agents, the code and every sign-in stay on this machine; a pod gets the working tree and runs a command. A pod that
ends takes with it only what was not brought back: its running jobs, and a `--detach` job nobody followed.

What earlier pods taught is [experience.md](experience.md): read it before step 1, and again when a pod's job fails or
what it draws looks wrong. What yours teach is written there (step 6).

| The work | Where |
|---|---|
| A reference: the equations whole, a fine grid, many seeds (Python with numpy, scipy, numba; or Node) | pod |
| `node scripts/laws.mjs`, `lab.mjs shaders`, `mirrors`, `disc`, `pnpm build` while a piece is written | pod |
| `pnpm lint`, the types and the audit in it | here |
| Tracers, stills, previews, a film's render | pod |
| One look tried on several scenes, by several values, before and after: `node .claude/skills/space-scene/scripts/shots.mjs <list.json> <folder> --pods <pod>,<pod>` (its header) | pod |
| A chain of steps, maps then pictures: `node scripts/kept.mjs --` put before the command of each step of its script that computes, the picture commands of `space.mjs` plain after them, since they keep their own stills (its header), so an edit reruns its step and those after it | pod |
| A long film or reel, or one in 4K: `node scripts/pod_film.mjs`, its parts side by side on one pod or several (its header: the minutes and the price of a strong card and of cheap ones). Where the places (pods × `--at-once`) are more than its cuts fill, a stretch without cuts, a reel's too, is shared as well, and then the pods must be of one model of card | pod |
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
- Rival guesses of one look need no delegates: those that differ in settings are the variants of one `shots.mjs` list,
  those that differ in code one job that edits, builds and draws each in turn (`experience.md`). First a draft, small and
  on two scenes, a chain with few rounds; the full size for the guess that is left.
- One computation over a range (a grid, seeds, a sweep of a knob) needs no delegates: cut the range, start each part
  yourself with `run --pod <pod>`, one a pod, side by side in one call.
- A pod carries up to three pieces: they compute side by side and take turns at its card. Where the number of
  pods is yours to propose, give each its three before you plan another; where the operator gave it, spread the pieces
  evenly over theirs: an agent writes between its commands, and a pod of one or two pieces stands idle over a third of
  the time paid for. A piece that runs every law over and over has a pod to itself.
- With no shared pod up, add a pod named `landing` to the plan: `land.mjs` runs a landing's checks on it, else on a
  shared pod, never on a piece's own, and raises it again by its yes.
- The number of pods is the operator's; when they gave none, propose one in step 2. Where the task falls into fewer
  pieces, plan fewer pods and say why.

Done when every part of the task stands in exactly one piece, and each piece could be handed over without the others.

## 2. The operator's yes

One `up` raises one kind of machine with one `--idle`, so a mixed plan is an `up` for each kind, and `landing` has an
`up` of its own beside the pieces', their budgets adding up to the yes:
`--disk 100` for raw data by the ten gigabytes (satellite scenes), `--encoder` for a film, with `--card <model>` where several pods share a stretch without cuts, `--cpus 14` for laws and builds or for several pieces, `--card 3070` for a bench.
`withsecret VAST -- node scripts/pod.mjs up <pod> <pod> ... --hours <h> --rate <$/h, 1 at most> --budget <$ for all>
--dry` prints the balance and the cards in stock and rents nothing. Every `withsecret` command goes through the Bash
tool: PowerShell finds no `withsecret`. Show the operator one table (piece, pod, what it computes there) and below it the hours, the dearest $/h, the dollars all pods together may cost at most, and what they
will likely cost at the cheapest cards in stock, their idle minutes (`--idle`) among them. A pod is sure of its hours only when the dollars are pods × hours × the
dearest $/h, and on Vast.ai the traffic `--dry` tells; with less, say how long one lasts at that rate. Ask with `AskUserQuestion`: this machine (CLAUDE.md, "Nothing else is computed on this
machine"), that plan, a smaller one, none.

The yes covers those numbers; more pods, hours or dollars are asked for anew. Done when the operator has picked;
on this machine, raise nothing and go to step 4, each brief taking its words for a piece proved here; on none, the
computing waits.

## 3. Raise the pods

Write the briefs of step 4 first, since a pod costs the same while nothing runs on it. Then the same commands without
`--dry`, in the background, with `--idle 20` for a piece's pod, which stands while its delegate reads and writes;
`landing` keeps the default five, by its own `up`. Name a pod after the first of its pieces (lowercase, digits, dashes); a name `up` calls up already is
another agent's, so take another. The names `shared`, `shared-2`, ... are for a pod the operator wants for every thread
(`docs/checks.md`, "The shared pods"). `up` exits 3 when a pod got no card: that piece shares a pod that is up, or waits.

Done when each command has ended (it may look for a card for `--wait` minutes) with `<n> of <m> up`, and every piece has
a pod that is up, whose last moment its output tells, or waits for one.

## 4. Hand out the pieces

A task the operator wants in a thread of its own moves there first (`t3_thread_launch`): T3 ties a delegate for good to
the thread that started it.

One delegate a piece, all started in one message once `up` has told each pod's last moment, which goes into its brief (pods
of one yes end apart: the dearer card spends its share sooner), each in a worktree of its own (`delegate_task` with `isolation:
"worktree"`; without T3 the Agent tool with `isolation: "worktree"`, whose branch may start behind master). The brief;
pieces that share a pod you raised each get its name in `Your pod is`; for a piece planned on none of them that
paragraph becomes `Your commands go to the shared pods:
docs/checks.md, "The shared pods".`, and the others stay:

```
<The piece's goal, and the check that says it is done.>
CLAUDE.md and the docs it names hold. <What is particular: the files that are yours.>
Start with `git merge --ff-only <commit>`, which `git log -1` then shows, and `pnpm install --offline --frozen-lockfile`.
Your lines in the lists of scripts/laws.mjs, docs/checks.md, knobs.md and craft/start.md are a last commit of their own;
name it in your report.

A command sent to a pod runs in the foreground to its end. Before your first one read `node scripts/pod.mjs --help`: how
several go in one call, what a call that was cut leaves at work, what the exit codes 3 and 75 ask of you, what goes over
and what comes back. Edit nothing while one says `waiting for a place`: the tree goes as the place comes.

Your pod is <pod>, up until <hh:mm> МСК. SPACE_POD=<pod> before each command, from your worktree's root, sends it there:
  SPACE_POD=<pod> node scripts/pod.mjs run [--no-page | --bare] [--detach] -- <command>
  SPACE_POD=<pod> pnpm test        so every script that sends itself: space.mjs, lab.mjs, gates.mjs, photo_match.mjs fit
Without it they go to a shared pod. A pod ends after <twenty> minutes without a command. If `run` says yours has ended, says
no pod is up or names other pods, raise it once your next command is ready, in the background, since it may look for a
card for fifteen minutes, and send the command at once, which waits for the pod:
  withsecret VAST -- node scripts/pod.mjs up <pod> --again
`up already` means another delegate has raised it or is raising it: your command waits all the same. It spends what is
left of the operator's yes and no more; I raise and end pods in every other way. If nothing is left of the yes, no card
comes, or `run` cannot reach yours twice, commit, end your turn and make that your first line: the work moves neither
here nor to another pod by itself.

What stands ready there: a browser for `space.mjs still` and `preview`, so a still costs its drawing alone; `shots.mjs` for a set
of them, before and after; `kept.mjs` for a chain. Read their headers before you write a harness of your own.
Prove the piece on a pod as you write it: laws, builds, shaders, mirrors, tracers, references. Nothing of it is
computed on this machine but `pnpm lint`, `lab.mjs hlsl` and the scores of `photo_match.mjs`. <For an interface piece,
or any piece of a task the operator sent to this machine, in place of these two sentences and of all said of pods above:
Prove it here, `SPACE_HERE=operator` before each command, on no pod (<CLAUDE.md, "An interface task is this machine's" |
the operator's pick of this machine, quoted with its time>).> Secrets stay on this machine.
Commit on your branch; I land it. Report the numbers that prove the piece, the stills to look at by path, what of the
tool failed, as it printed it, and what the pod taught, by the head of .claude/skills/pod-swarm/experience.md: read that
file before your first command; the lessons I write there.
```

A piece that matches a look to a photograph names in its brief the photographs, the distance that is its goal, and this
line: `Match it by scripts/photo_match.mjs, its header read first; done at the goal or at OVER, whichever comes first.`

Done when every piece has a running delegate, and its task, pod and worktree are written beside it.

## 5. Prove each piece while its pod stands

What changes under a running delegate reaches it only from you, so every one that runs is told the moment you know:
- **a new word of the operator**, quoted whole with its time, and sent to the other threads it concerns too; a standing
  one is landed in CLAUDE.md as well;
- **a tool mended on master** (`land.mjs`, a check), by its commit: a delegate runs its own worktree's copy until it
  commits its work and runs `git rebase master`, no command of its waiting for a place meanwhile. `pod.mjs` needs
  no word: it runs as master holds it.

**A task that moves to a thread of its own with delegates at work already**: they end with the old thread, since T3 shows
it at work to the operator, its clock running, for as long as one of them is, though its own work is done and it is
settled.
1. The old thread launches the new one with what step 4 wrote beside each piece (its delegate, pod and worktree, the pods
   and worktrees now the new thread's to end and drop), then gives those delegates its id and tells them to finish the
   check they are at, commit, send it (`t3_thread_send`) their last commit, what is proved, what is left and what was
   ruled out, and end their turns. Woken by their ends, the old thread proves, lands and sends back nothing of that task.
2. The new thread, the dispatcher from then on, gives what is left of each piece to a delegate it starts itself (step 4),
   the report in its brief, whose first command becomes `git reset --hard <that commit>` (its worktree is new and holds no
   work). An ended delegate gets no more messages: one would start the old thread's clock again.

The move is done when every piece with work left has a delegate of the new thread's and the new thread reads the old one
(`t3_thread_read`) as no longer `waiting`, unless delegates on its other work keep it there.

A delegate's end wakes you. Hold its numbers against the check of step 1 and look at its stills yourself, at once; a
piece that falls short, or whose job still runs, goes back to its delegate. A piece matched to a
photograph goes back once: give it passes first (in its worktree, `node scripts/photo_match.mjs more <photo> 4 "<why>"`),
then one message with all that you, and any review you ordered, found. A difference of look found after that is named in
the report; a defect is fixed all the same.

`down <pod>` as soon as every piece on it is proved and every job of it followed; a shared pod stays up until the
operator's word or its own end. `node scripts/pod.mjs status` names the jobs nobody followed, and answers the operator's
"what is going on" with the jobs running and the dollars so far.

A pod that ended by itself is raised by `up <pod> --again` by whoever has the next command for it, its delegate or you,
and its lost jobs are run again. With nothing left of the yes its piece is named as not finished.

Done when every piece is proved, or named as failed with its reason, and every delegate still running was told of each
new word and mended tool.

## 6. Bring it home

1. `withsecret VAST -- node scripts/pod.mjs down <every pod you raised but a shared one and landing>` ends with `pods
   left: 0 of those`. Anything else is the first line of your answer: the pod's id, and that it is to be deleted now
   on the page `down` names. A shared one left up is named in the report with its last moment.
2. Land the common part first, then the pieces one after another (`node scripts/land.mjs --drop`, from each piece's
   worktree, in the background, since its wait and its checks may outlast a call), each piece rid of the common commit by `git rebase --onto master <common commit>`, whose hash `git log
   master..HEAD` shows there, before its commits are folded: in a shared list that conflicts, master's text stays and
   the piece's lines are added to it. The lessons of this work's pods, those in the delegates' reports too, go into
   `experience.md` by the rule at its head and land with the last piece. Then `down
   landing`, unless `land.mjs who` names another's.
3. Report: the pieces, each with its result; the pods, each with card, provider, $/h, minutes and dollars (one that got no
   card with what `up` says its dropped tries cost, one that ended by itself with an estimate, called that; one raised
   again with the sum `down` prints); the balance, counted minutes late; what stayed unchecked.

Done when every piece is landed or named as not landed with its reason, each lesson due stands in
`experience.md` or the report says none was, none of your pods is left but a shared one, and
`git worktree list` names only the worktrees of pieces not landed.
