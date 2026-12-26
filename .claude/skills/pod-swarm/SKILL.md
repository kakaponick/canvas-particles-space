---
name: pod-swarm
description: Rented Runpod pods for this repository's work - a task cut into pieces, each a subagent that writes here and computes, builds and draws on a pod, or one computation cut over pods. Use when the operator wants work on one pod or several («рой», «раздели на 3 пода», «запусти на подах»). Narration on Runpod is `film-voice`.
argument-hint: "<number of pods> <task>"
---

# The pod swarm

A **piece** is what one subagent finishes alone: a law, an effect, a reference to hold a law against. A **pod** is a
rented Linux machine with one NVIDIA card, raised, used and ended by `scripts/pod.mjs`, whose header is the home of its
commands.

The agents, the code and every sign-in stay on this machine; a pod gets the working tree and runs a command. A pod that
ends takes with it only what was not brought back: its running jobs, and a `--detach` job nobody followed.

| The work | Where |
|---|---|
| A reference: the equations whole, a fine grid, many seeds (Python with numpy, scipy, numba; or Node) | pod |
| `node scripts/laws.mjs`, `lab.mjs shaders`, `mirrors`, `disc`, `pnpm lint`, `pnpm build` while a piece is written | pod |
| Tracers, stills, previews, a film's render, 4K too (once the pod's `stages.txt` says `the card's encoder`, two minutes after `ready`) | pod |
| What a change costs a frame (`bench.mjs`), two texts of the step compared (`step_pair.mjs`), what Direct3D's compiler makes of it (`lab.mjs hlsl`) | here |
| The checks a landing owes, the landing | here, once a piece |

## 1. Cut the task

Write the pieces down, each with the files it changes, the check that says it is done, and the pod it works on.

- Two pieces that would change the same file are one piece, or their **common part** is yours: written and committed
  first, the pieces branching from that commit.
- A piece that needs another's result waits for it, in a second round.
- One computation over a range (a grid, seeds, a sweep of a knob) needs no subagents: cut the range, start each part
  yourself with `run --pod <pod> --detach`, one a pod, then `follow <job>` each in the background.
- A pod carries up to three pieces: they compute side by side and take turns at its card. A piece that runs every law
  over and over has a pod to itself (a pod may have as few as 4 processors; `up` prints how many it got).
- The number of pods is the operator's; when they gave none, propose one in step 2. Where the task falls into fewer
  pieces, plan fewer pods and say why.

Done when every part of the task stands in exactly one piece, and each piece could be handed over without the others.

## 2. The operator's yes

`withsecret RUN_POD -- node scripts/pod.mjs up <pod> <pod> ... --hours <h> --rate <$/h, 1 at most> --budget <$ for all>
--dry` prints the balance and the cards in stock and rents nothing. Show the operator one table (piece, pod, what it
computes there) and below it the hours, the dearest $/h, the dollars all pods together may cost at most, and what they
will likely cost at the cheapest cards in stock. A pod is sure of its hours only when the dollars are pods × hours ×
the dearest $/h; with less, say how long one lasts at that rate. Ask with `AskUserQuestion`: that plan, a smaller one,
none.

The yes covers those numbers; more pods, hours or dollars are asked for anew. Done when the operator has picked a plan;
on none, the pieces are done here.

## 3. Raise the pods

The same command without `--dry`, in the background. Name a pod after its piece (lowercase, digits, dashes); a name `up`
calls up already is another agent's, so take another. It exits 3 when a pod got no card: that piece shares a pod that is
up, or works here in the card's queue.

Done when the command has ended (it may look for a card for `--wait` minutes) with `<n> of <m> up`, and every piece has
a pod that is up, whose last moment its output tells, or a place here.

## 4. Hand out the pieces

One subagent a piece, all started in one message, each in a worktree of its own (`delegate_task` with `isolation:
"worktree"`; without T3 the Agent tool with `isolation: "worktree"`, whose branch may start behind master). The brief:

```
<The piece's goal, and the check that says it is done.>
CLAUDE.md and the docs it names hold. <What is particular: the files that are yours.>
Start with `git merge --ff-only <commit>`; `git log -1` then shows it.

Your pod is <pod>, up until <hh:mm> МСК. From your worktree's root, in the background:
  node scripts/pod.mjs run --pod <pod> [--no-page | --bare] [--detach] -- <command>
Its header says what goes over and what comes back. A --detach job brings nothing back until you `follow` it: do so
before you end. Prove the piece there as you write it: laws, shaders, mirrors, tracers, references. This machine's card
is for what only it can tell, once, when the piece is done: <the table's last two rows>.
I alone raise and end pods. If `run` says no pod is up, names other pods, or cannot reach yours twice, commit, end your
turn and make that your first line: the work moves neither here nor to another pod by itself. Secrets stay on this
machine.
Commit on your branch; I land it. Report the numbers that prove the piece, the stills to look at by path, and what of
the tool failed, as it printed it.
```

Done when every piece has a running subagent, and its task, pod and worktree are written beside it.

## 5. Prove each piece while its pod stands

A subagent's end wakes you. Hold its numbers against the check of step 1 and look at its stills yourself, at once; a
piece that falls short, or whose job still runs, goes back to its subagent. `down <pod>` as soon as every piece on it is
proved and every job of it followed: `node scripts/pod.mjs status` names those nobody followed, and answers the
operator's "what is going on" with the jobs running and the dollars so far.

A pod that ends early (its dollars, half an hour without a command) is raised again with `up <pod> --hours <h> --rate
<$/h> --budget <$>`, all three given: the agreed dollars less what every pod has cost and may still cost. Its lost jobs
are run again. With no dollars left its piece finishes here.

Done when every piece is proved, or named as failed with its reason.

## 6. Bring it home

1. `withsecret RUN_POD -- node scripts/pod.mjs down <every pod you raised>` ends with `pods left: 0 of those`. Anything
   else is the first line of your answer: the pod's id, and that it is to be deleted in Runpod's console now.
2. Measure here what a piece did not bring of what only this card tells. Land the common part first, then the pieces one
   after another (`node scripts/land.mjs --drop`, from each piece's worktree), each piece rid of the common commit by
   `git rebase --onto master <common commit>`.
3. Report: the pieces, each with its result; the pods, each with card, cloud, $/h, minutes and dollars (one that got no
   card with what `up` says its dropped tries cost, one that ended by itself with an estimate, called that); the balance,
   which Runpod counts minutes late; what stayed unchecked.

Done when every piece is landed or named as not landed with its reason, none of your pods is left, and `git worktree
list` names only the worktrees of pieces not landed.
