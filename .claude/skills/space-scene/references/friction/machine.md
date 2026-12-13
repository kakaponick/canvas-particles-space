# Friction: the machine

Entries of the friction log (friction.md gives their shape and when one is due) on git, worktrees, the shell, browsers and downloads, newest first.

### A landing's shader check given up behind another landing's (2026-12-13)
- Wanted / got: `no_hiding` landed; at its turn lint, the audit and the build passed, then `lab.mjs shaders`
  waited 2 773 s behind another landing's `lab.mjs shaders` (process 31396, gone when looked for), printed
  only its wait line and exited 1, and the landing was refused and queued again behind six others.
- Cause: 31396 was the other landing's `lab.mjs shaders`, killed 18 s before when that landing's lint
  failed; its file of the turn stayed, and Windows gave its number to a process of the waiter's own Chrome,
  so the number ran until that tree was killed by hand. A turn's files now beat and a check of a landing has
  a limit (`turn.mjs`'s header, `land.mjs`'s "A check's limit").
- Missing: `land.mjs` asking once more a check stopped as `waited past ... for the machine's turn` instead of
  refusing the landing; and a limit on a turn held by a live job whose page hangs (`evaluate` in
  `scripts/chrome.mjs` waits without one), which only the landing's 30-minute wait stops now.
- Where: `scripts/land.mjs`, `scripts/turn.mjs`, `scripts/chrome.mjs` (the habit: docs/checks.md, "Landings
  take turns across the machine too").

### A landing's laws killed at their limit beside another agent's survey of every core (2026-12-13)
- Wanted / got: a landing's `pnpm test` ran 7 to 10 times its usual seconds, the mirrors `echoMovingGrain`
  and `echoMovingLeg` the slowest, while another agent's `lab.mjs sheet` survey ran in worker threads on every
  core but two, and was stopped at its limit (`hung past ... s`); the landing went back to the queue.
- Cause: the laws run in the machine's threads but two (`LAW_JOBS` of `land.mjs`) below normal priority
  (`lowerPriority` of `laws.mjs`), and the survey in as many (`share` of `scripts/lab/sheet.mjs`) at normal
  priority, which Windows serves first; the turn of `turn.mjs` holds the card, not the processor.
- Missing: a survey of the processor's threads (`lab.mjs sheet`, any script of worker threads) that lowers its
  own priority as the laws do.
- Where: `scripts/lab/sheet.mjs` (`share`), `scripts/laws.mjs` (`lowerPriority`); the habit, docs/checks.md
  ("A check at below-normal priority"): a survey of many minutes on every core runs through
  `node scripts/low.mjs node scripts/lab.mjs sheet ...`, below normal as the laws are, so a landing's laws
  share the cores with it.

### A landing refused on a doc's line after its wait in the queue (2026-12-13)
- Wanted / got: the echo gate's fix landed; after its turn in the queue `pnpm lint` refused it, a line of
  docs/scene/lens.md at 1 254 characters (`doc_sizes.mjs`, 1 000 at most), and the second landing waited its
  turn again behind the other agents' films.
- Missing: `land.mjs` running the lint's scripts of seconds (`doc_sizes.mjs`, `films.mjs check`,
  `scene_kinds.mjs`, `step_parts.mjs`) on the diff before it takes its ticket.
- Where: `scripts/land.mjs` (the habit, in its header), `scripts/doc_sizes.mjs`.

### A film's landing refused three times on one line of a friction log (2026-12-13)
- Wanted / got: films/yarn landed while eight films did; each round of the queue (18, 50 and 14 minutes) ended
  in a conflict in friction/film.md, where every film had put its entry at the top, and the landing went to
  the queue's end again.
- Missing: the friction logs merged as a union of entries (`merge=union` in `.gitattributes`, or `land.mjs`
  keeping both sides of a log's conflict), so a log never stops a rebase.
- Where: `.claude/skills/space-scene/references/friction/`, `scripts/land.mjs` (the habit, in friction.md:
  below the day's first entry).

### A build's stray file folded into a package's commit (2026-12-11)
- Wanted / got: E37's commit, its task's files alone; it carried `tsconfig.tsbuildinfo`, which a `tsc -b`
  left in the worktree before a work-in-progress commit staged everything (`git add -A`), and the landing's
  checks then deleted it, so the next rebase stopped on a deleted tracked file.
- Cause: nothing ignores the strays `pnpm build` and `tsc -b` leave in the root (`vite.config.js`,
  `vite.config.d.ts`, `*.tsbuildinfo`; CLAUDE.md says to delete them), so `git add -A` takes them.
- Missing: the three in `.gitignore` (the main checkout holds an uncommitted change of the operator's to it, so
  the change waits for theirs). Meanwhile: delete the strays before any commit, and read `git diff --stat
  master HEAD` before folding.
- Where: `.gitignore`, CLAUDE.md's line on the strays.

### A run of my own stopped by its command's words, and another agent's with it (2026-12-11)
- Wanted / got: F7's three stills, started before a rebuild, stopped to draw them again; the pattern
  `*low.mjs node .claude/skills/space-scene/scripts/space.mjs still*` stopped another agent's still's wrapper as
  well (its own still ran on, orphaned of the status its shell waited for).
- Cause: every agent's runs share the command's words; only a path of one's own (the worktree, a scratch
  folder) or a PID tells them apart.
- Missing: `scripts/low.mjs` writing the PID of what it starts beside a name it is given (`--tag f7-stills`)
  and `node scripts/low.mjs --stop f7-stills`, which stops that tree alone.
- Where: `scripts/low.mjs` (the habit, in its header: match a path only your run names, or its PID).

### One number changed by `sed -i`, and every line of the file with it (2026-12-11)
- Wanted / got: `CELLS` of `newborn_fall.ts` from 1024 to 1536; `git diff` showed the whole file changed.
- Cause: Git Bash's `sed -i` writes the file with LF ends, and the working copies are CRLF
  (`core.autocrlf=true`).
- Missing: nothing in the repository; the habit is the machine's: a working copy is changed through the Edit
  tool or a Node script that reads its line ends and writes them back, never `sed -i`.
- Where: any file of a working copy, Git Bash.

### What a run under WSL printed, read after the run (2026-12-11)
- Wanted / got: E34's `last_stretch.py`, five minutes, its output sent to `/tmp/e34-ls.txt` in Linux and read by
  a later `wsl.exe` call; the file was gone, and the run's numbers with it.
- Cause: the distro stops once its last session ends, and starts again with `/tmp` empty.
- Missing: the runner the WSL entry below asks for, its log kept on the Windows drive. Meanwhile a run's output
  goes to a folder of `/mnt/c`, beside the checkout.
- Where: `scripts/remnant/fetch.sh` (the habit, in its header), the WSL of this machine.

### A script of the Windows drive run under WSL from Git Bash (2026-12-11)
- Wanted / got: E15's `wsl.exe -d Ubuntu -- bash /mnt/c/<checkout>/scripts/remnant/fetch.sh` from Git Bash;
  Linux's bash was handed `C:/Program Files/Git/mnt/c/...` and found no such file.
- Cause: Git Bash turns an argument that starts with a slash into a Windows path under its own folder before a
  Windows program, `wsl.exe` among them, receives it.
- Missing: the runner the WSL entry below asks for, taking a script of the checkout by its path there. Meanwhile
  `wsl.exe` is called from PowerShell, which hands `/mnt/c/...` over as written.
- Where: `scripts/remnant/fetch.sh` (the habit, in its header), the shells of this machine.

### A long run under WSL started from a call that returns (2026-12-10)
- Wanted / got: E20's run of `v5_attach.py`, some hours, started by `nohup ... &` from `wsl -d Ubuntu -- bash
  -c '...'`; the log stayed empty and no process was left once the call returned. A variable of a loop written
  into that quoted command (`for h in ...; do E20_HMAX=$h ...`) also reached the run empty.
- Cause: WSL ends a session's processes, nohup's too, when its `wsl.exe` exits; the command's text passes
  through Git Bash and `wsl.exe` before Linux's bash reads it.
- Missing: a runner in `scripts/` that starts a job of the Linux home detached and follows its log to its end.
  Meanwhile the job is a script file in the foreground of its session, started from Windows by
  `Start-Process wsl.exe -ArgumentList '-d','Ubuntu','--','bash','<script>' -WindowStyle Hidden`, and a loop
  lives in such a file, not in the quoted command.
- Where: `scripts/ringdown/v5_attach.py` (the habit, in its header), the WSL of this machine.

### A package's number held in a worktree not yet landed (2026-12-10)
- Wanted / got: F14's new package named after master's last, F16; the e17 worktree had entered F16 for
  its own package, not yet landed, and master showed nothing of it.
- Missing: the same check as the entry below, run on every worktree's plan, or the numbers given out in
  one place.
- Where: `docs/physics_plan.md`, "A new package" (it now says to read the worktrees' plans too).

### A package's number taken by another agent the same hour (2026-12-10)
- Wanted / got: F6's new package entered as F13, the next free number in its worktree; master had given F13
  to another package an hour before, and the rebase left two rows of F13.
- Missing: a check in `pnpm lint` that no number of **Order** stands twice and each has its section.
- Where: `docs/physics_plan.md`, **Order** (its head says how a package is named meanwhile).

### Three commits' step texts written into one folder (2026-12-09)
- Wanted / got: the step's text at three commits for `step_pair.mjs compile`, each by `step_hash.mjs
  --text` in its checkout; all write one folder, and the last alone was left.
- Missing: `step_hash.mjs --text <folder>`.
- Where: `scripts/step_hash.mjs`.

### Dropping the worktree a T3 session stands in (2026-12-09)
- Wanted / got: `worktree.mjs drop` by the agent whose T3 thread was made in that worktree; git forgot the
  worktree, the folder's removal failed ("Permission denied"), and the drop threw before `git branch -d`.
- Cause: Windows removes no folder a live process stands in.
- Missing: the drop finishing on a worktree git already forgot: the merged branch deleted, the folder named
  as held.
- Where: `drop` in `scripts/worktree.mjs` (its header gives the steps meanwhile).

### A GRMHD library's snapshots, fetched through the machine's link (2026-12-09)
- Wanted / got: 200 snapshots of each of Dhruv et al.'s ten models; after some 1 450 (220 GB) the phone's
  link fell to 1.7 MB/s, and SANE 0 (56 of 200), -0.5 and -0.94 were left, some 82 GB.
- Cause: the library serves whole HDF5 files, a cell's eight primitives together, so no range holds less.
- Missing: the averages (3.1 GB of 1 456 snapshots in `C:/Users/kakaponick/grmhd_cache`) where the next
  agent can reach them, and SANE's three tables.
- Where: `scripts/jet_table/fetch.py` (its head says how to run it), `scripts/jet_table/build.py`.

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Wanted / got: `lab.mjs mirrors` printed its VERDICT, then "EPERM" on the browser's temporary profile and
  exit 1, so a run that had answered read as one that had not.
- Cause: a process of the killed browser still held a file of the profile removed at once;
  `scripts/chrome.mjs` closes the browser first and leaves a profile it cannot remove.
- Missing: `bench.mjs`, `step_pair.mjs`, `measure.mjs` and the film server opening their browsers through
  `chrome.mjs`; each keeps a `close` of its own, and `step_pair.mjs`'s threw so after its verdict until F40
  (13.12.2026) gave it bench's catch.
- Where: `openBrowser` in `scripts/chrome.mjs`, in `scripts/bench.mjs` and in `scripts/step_pair.mjs`.

### A text with a backslash written through a heredoc, again (2026-12-08)
- Wanted / got: splice scripts in Node and Python fed through quoted heredocs and inline scripts, broken
  where a `\n`, a `\'` or a path's backslash was halved; eight times over two days.
- Cause: the Bash tool halves `\\` before the shell runs, quoted heredoc and single quotes included.
- Missing: a hook that sends back a Bash command whose heredoc or inline script holds a backslash. Meanwhile
  text holding a backslash goes to disk with Write or Edit, and a splice script is a file Write made, run by
  its path.
- Where: the Bash tool of this machine.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Wanted / got: `grep -n ... a.ts b.ts | grep -v ...`; "Blocked by secret-guard: a content search rooted at
  your home directory".
- Cause: the guard reads a pipe's second `grep`, which names no file, as a search of the shell's folder, and
  every worktree stands under the home folder.
- Missing: the guard telling a filter in a pipe from a search. Meanwhile: one search a call with the Grep
  tool, or a filter that is no `grep` (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine.
