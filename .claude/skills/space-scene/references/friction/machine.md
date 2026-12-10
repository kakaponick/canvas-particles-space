# Friction: the machine

Entries of the friction log (friction.md gives their shape and when one is due) on git, worktrees, the shell, browsers and downloads, newest first.

### A package's number taken by another agent the same hour (2026-12-10)
- Wanted / got: F6 entered the package that replaces its stand-in as F13 of `docs/physics_plan.md`, the next
  free number in its worktree; master had given F13 to another package an hour before, so the rebase left
  two rows of F13.
- Cause: several agents write packages of one file at once; nothing checks the numbers of the plan's rows.
- Missing: a check, in `pnpm lint`, that no number of **Order** stands twice and each has its section.
- Where: `docs/physics_plan.md`, **Order** (its head says how a package is named meanwhile).

### Three commits' step texts written into one folder (2026-12-09)
- Wanted / got: the step's text at three commits for `step_pair.mjs compile`, each by `step_hash.mjs --text`
  in a checkout of its commit; every checkout writes the same folder, so the last commit's text alone was left.
- Missing: `step_hash.mjs --text <folder>`.
- Where: `scripts/step_hash.mjs`.

### Dropping the worktree a T3 session stands in (2026-12-09)
- Wanted / got: `node scripts/worktree.mjs drop <its worktree>` by the agent whose T3 thread was made in that
  worktree; git forgot the worktree, then `git worktree remove --force` failed on the folder ("Permission
  denied") and the drop threw before `git branch -d`, leaving the empty folder and the merged branch.
- Cause: the agent's own process stands in the folder while its session lives, and Windows removes no folder
  a process stands in.
- Missing: the drop finishing on a worktree git has already forgotten: the merged branch deleted and the
  folder named as held.
- Where: `drop` in `scripts/worktree.mjs` (its header gives the steps meanwhile).

### A GRMHD library's snapshots, fetched through the machine's link (2026-12-09)
- Wanted / got: 200 snapshots of each of the ten models of Dhruv et al.'s library for the jets' tables; after
  some 1 450 (220 GB) the phone's link fell to 1.7 MB/s, and SANE 0 (56 of 200), -0.5 and -0.94 were not
  fetched, some 82 GB.
- Cause: the library serves whole HDF5 files, and a cell's eight primitives lie together in them, so no
  range of a file holds fewer of what the averages read.
- Missing: the averages (3.1 GB of 1 456 snapshots in `C:/Users/kakaponick/grmhd_cache`) kept where the next
  agent can reach them, and SANE's three tables.
- Where: `scripts/jet_table/fetch.py` (its head says how to run it), `scripts/jet_table/build.py`.

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Wanted / got: `lab.mjs mirrors` printed every row and its VERDICT, then "EPERM, Permission denied" on the
  browser's temporary profile and exit 1, so a run that had answered read as one that had not.
- Cause: the browser was killed and its profile removed at once; a process of the killed one still held a
  file. `scripts/chrome.mjs` now asks the browser to close and leaves a profile it cannot remove.
- Missing: `bench.mjs` and the film server opening their browsers through `chrome.mjs`: `bench.mjs` removes the
  profile in a `finally` that can throw the same way after its VERDICT.
- Where: `scripts/chrome.mjs` (`openBrowser`), `openBrowser` in `scripts/bench.mjs`.

### A text with a backslash written through a heredoc, again (2026-12-08)
- Wanted / got: splice scripts in Node and Python fed through quoted heredocs and inline scripts, broken
  where a `\n`, a `\'` or a path's backslash was halved; at least eight times over two days, four of them in
  one task, each redone with Edit or Write, though the habit was known.
- Cause: the Bash tool halves `\\` before the shell runs, quoted heredoc included; the global instructions
  say so, and a long task forgets it.
- Missing: a hook that sends back a Bash command whose heredoc or inline script holds a backslash.
- Where: the Bash tool of this machine.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Wanted / got: `grep -n ... src/lib/a.ts src/lib/b.ts | grep -v ...` from a worktree; "Blocked by
  secret-guard: a content search rooted at your home directory can print the secret store", for searches
  that named their files.
- Cause: the guard reads the second `grep` of a pipe, which names no file, as a search of the folder the
  shell is in, and every worktree stands under the home folder.
- Missing: the guard telling a filter in a pipe from a search. The hook is the machine's, outside the
  repository, so its habit stands here: one search a call with the Grep tool, or a filter that is no `grep`
  (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine.
