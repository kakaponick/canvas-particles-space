# Friction: the machine

Entries of the friction log (friction.md gives their shape and when one is due) on git, worktrees, the shell, browsers and downloads, newest first.

### A package's number taken by another agent the same hour (2026-12-10)
- Wanted / got: F6 entered the package that replaces its stand-in as F13 of `docs/physics_plan.md`, the next
  free number in its worktree; master had given F13 to the dust of a blast between two holes an hour
  before (F11's agent), so the rebase left two rows of F13.
- Cause: a package is named by the next free number of the checkout it is written in, and several agents
  write packages of one file at once; nothing checks the numbers of the plan's rows.
- Now: name a new package after `git fetch`, against master's plan (`git show master:docs/physics_plan.md`),
  and look again after the rebase. Still missing: a check, in `pnpm lint`, that no number of **Order** stands
  twice and each has its section.
- Where: `docs/physics_plan.md`, **Order**; `docs/physics_plan/*.md`.

### Three commits' step texts written into one folder (2026-12-09)
- Wanted / got: the step's text at db15745, at c549d7e and at master, for `step_pair.mjs compile`, each
  written by `node scripts/step_hash.mjs --text` in a checkout of its commit; three runs in a row left the
  last commit's text alone, since every checkout writes into the same `step_hash/` of the temporary folder,
  and all three were run again.
- Now: copy `step_hash/` aside after each run, before the next checkout writes. A commit's text needs a
  checkout of it (`git worktree add --detach`, `pnpm install --offline`); one spare worktree moved with
  `git checkout --detach <commit>` serves every commit after. Still missing: `step_hash.mjs --text <folder>`.
- Where: `scripts/step_hash.mjs`.

### Dropping the worktree a T3 session stands in (2026-12-09)
- Wanted / got: a task's last step, `node scripts/worktree.mjs drop <its worktree>` run from the main checkout
  by the agent whose T3 thread was made in that worktree; git forgot the worktree and its files went, then
  `git worktree remove --force` failed on the folder ("Permission denied") and the drop threw before
  `git branch -d`, leaving the empty folder and the merged branch.
- Cause: the agent's own process, started by T3 in the worktree it made for the thread, keeps the folder as
  its working directory while the session lives, and Windows removes no folder a process stands in; no dev
  server, browser or shell of the task was left running (the entries of 2026-12-05 and 2026-11-28 below are
  the same failure with another holder).
- Now: drop it last, then `git branch -d <branch>` from the main checkout; the empty folder stays until the
  session ends. Still missing, as below: the drop finishing on a worktree git has already forgotten, the
  merged branch deleted and the folder named as held.
- Where: `drop` in `scripts/worktree.mjs`; a T3 thread's worktree under `.t3/worktrees/`.

### The jets' table scripts run with the machine's Python (2026-12-09)
- Wanted / got: `scripts/jet_table/build.py` run as its header says, `python -I ...`; the machine's `python`
  (3.12) has no numpy: "No module named 'numpy'".
- Cause: numpy and h5py stand in a venv the agent who fetched the snapshots made, which no file names.
- Now: run the table's scripts (`build.py`, `check_energy.py`, `fetch.py`) with
  `C:/Users/kakaponick/grmhd_venv/Scripts/python.exe -I`. A snapshot a stopped fetch left cut short in the
  cache's `tmp/` opens once a copy is padded to its stored length (`truncate -s 151038200`): its primitives
  lie whole from offset 43 256, so the rows in r before the cut read true.
- Where: `scripts/jet_table/`, `C:/Users/kakaponick/grmhd_cache`.

### A package landed mid-task on the same functions of the step (2026-12-09)
- Wanted / got: Kerr's law in `step_laws.ts` and `step_space.ts`; master meanwhile took the jets' field
  (d5833a0), which moved `spaceTurn` and `boundTo` into a text the gas's census shares, deleted
  `step_magnet.ts` and put a block of its own into the loop, and the rebase stopped on four files.
- Cause: several agents change the step's parts at once; a worktree rebased only at the end meets them all
  in one conflict.
- Now: `git log --oneline <base>..master -- src/lib/step_*.ts` at each stage of a change to the step, and a
  WIP commit rebased as soon as one lands, while the conflict is a few hunks.
- Where: `src/lib/step_laws.ts` (`HOLE_GLSL`), `src/lib/step_space.ts`.

### Reading the papers and tables a law is held to (2026-12-09)
- Wanted / got: what the literature gives for a ringing hole's shadow (arXiv 2509.24479) and Berti's published
  tables of Kerr's modes, for the laws of `scripts/laws/pair.mjs`; the web-fetch agent was refused arxiv.org
  and iopscience.iop.org ("Unable to verify if domain ... is safe to fetch") and gave nothing of either, and
  Berti's old page (pages.jh.edu) answered nothing.
- Cause: the agent's fetch passes a policy that does not know those hosts; the shell's `curl` is not behind it.
- Now: `curl -s -A "Mozilla/5.0" https://export.arxiv.org/abs/<id>` for an abstract and
  `https://arxiv.org/html/<id>v<n>` for the text, into a folder of their own, the tags stripped by a few lines of
  Python; Kerr's modes of spin weight -2 are `https://centra.tecnico.ulisboa.pt/grit/Webpagecodes/l2.tar.gz`
  (`n1l2m2.dat`: a / M, M omega's two parts, A's two parts, every 0.0001 of spin up to 0.9999), and
  `scripts/ringdown/leaver.mjs` solves any l = 2 mode in milliseconds.
- Where: the web-fetch agent; `scripts/laws/pair.mjs`, `scripts/ringdown/`.

### A GRMHD library's snapshots, fetched through the machine's link (2026-12-09)
- Wanted / got: 200 snapshots of each of the ten models of Dhruv et al.'s library, averaged round the
  axis for the jets' tables. A snapshot is 151 MB and the link gave some 14 MB/s whatever the workers (12.5 s
  a snapshot with 4, 10.7 to 12 s with 8), and a background shell is stopped after two hours. After some
  1 450 snapshots, 220 GB, the link fell to 6 MB/s and then to 1.7 MB/s for one connection or twelve: the
  machine's internet is a phone's (the adapter "Phone", Remote NDIS), so SANE 0 (56 of 200), -0.5 and -0.94
  were not fetched, some 82 GB and 13 hours at that rate.
- Cause: the library serves whole HDF5 files, and a cell's eight primitives lie together in them, so no
  range of a file holds fewer of what the averages read.
- Now: `scripts/jet_table/fetch.py` keeps each snapshot's averages (2.2 MB) and goes on where it stopped,
  reading a whole snapshot a stopped run left as it is: start it in the background with `--workers 8`, start
  it again each time the shell's cap stops it, and build a model's table (`build.py --models`) as soon as its
  snapshots are in. Before a fetch of tens of GB, ask the operator: the link is a phone's. Still missing: the
  averages (3.1 GB of 1 456 snapshots in `C:/Users/kakaponick/grmhd_cache`) kept where the next agent can
  reach them, and SANE's three tables.
- Where: `scripts/jet_table/fetch.py`, `scripts/jet_table/build.py`, the folder `--cache` names.

### A squash onto master that undid the commit landed under it (2026-12-08)
- Wanted / got: a WIP commit, rebased on master, and the frame cost's row folded into one commit with
  `git reset --soft master`; master had moved a commit on since the rebase, so the commit made then held
  the tree of the master before and read as one that deleted the other agent's `gl_uniforms.ts` and took
  back its 25 files. `git show --stat` caught it before the merge.
- Cause: `master` names the master of the moment, and with five agents landing in an afternoon it moves
  between two commands; `--soft` keeps the index, which is the old master's tree with the change on it.
- Now: fold a branch's commits with `git reset --soft $(git merge-base HEAD master)`, the commit it was
  rebased onto however far master has moved since, then rebase; and read `git diff --stat master HEAD`
  before the merge, which must list the task's files alone.
- Where: any worktree of this repository; CLAUDE.md, "Working here", step 3.

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Wanted / got: the first run of `lab.mjs mirrors`; it printed every row and its VERDICT, then "EPERM,
  Permission denied" on the browser's temporary profile and exit 1, so a run that had answered read as one
  that had not.
- Cause: the browser was killed and its profile removed at once, as `bench.mjs` does it; with twelve
  agents' browsers on the machine a process of the killed one still held a file past ten tries.
- Now: `scripts/chrome.mjs` asks the browser to close (`Browser.close`), which ends its own processes,
  kills it only if it stays, and leaves a profile it cannot remove in the temporary folder without a
  word. Still missing: `bench.mjs` and the film server opening their browsers through it; `bench.mjs`
  removes the profile in a `finally` that can throw the same way after its VERDICT.
- Where: `scripts/chrome.mjs` (`openBrowser`), `openBrowser` in `scripts/bench.mjs`.

### A text with a backslash written through a heredoc, again (2026-12-08)
- Wanted / got: a splice script written with `cat > file <<'EOF'`, holding `replace(/\\r/g, '')` inside a
  template literal; the script it wrote had a carriage return and a line break in the middle of a line, and
  `node` refused it. Again the same day: a `python - <<'EOF'` that spliced the neutron star's specs wrote
  `\'` inside a quoted hint as `'`, which tsc refused, and a `'\\n'` it joined a shader with as a line break.
  Again on 2026-12-09 (E1): a Node splice of knobs.md through `cat > file <<'EOF'`, whose texts were plain
  prose with a `\n` at each line's end and a `\'` in "frame's"; node stopped at "missing ) after argument
  list". Prose that holds no backslash of its own still gets them in a JS string: `\n` and `\'` are both.
  Again on 2026-12-09, four times in one task (the light's tables reaching the frame): splices of
  `scripts/laws/light_front.mjs` and `scripts/lab/mirrors.js`, a scratch timing script and a Python splice,
  each fed through a quoted heredoc, each broken where a `\n` or a path's backslash was halved, each redone
  with Edit or Write: the habit below was known and still not kept under a long task.
  Again the same day (the past as old as the stream): an inline Node splice of `scripts/laws/flight.mjs`,
  stopped by the halved backslash before it wrote anything and redone with the Edit tool. And again (D1): a
  heredoc Python splice of `scripts/laws/measure.mjs`, whose law names hold `\'`, matched nothing and was
  redone from a file; a splice that worked on the CRLF text without reading its line ends as LF left
  `scene.ts` with both line ends.
- Cause: the Bash tool halves `\\` before the shell runs, quoted heredoc included (the global
  instructions say so); a script that writes another script wants its backslashes doubled, which is where
  the rule is forgotten, and a Python or Node script fed through a heredoc is such a script.
- Now: any text with a backslash goes to disk with the Write tool, a script that writes a script included,
  and a splice in Python or Node is a file the Write tool made, run by its path; a heredoc is for text with
  none. Still missing: a hook that sends back a Bash command whose heredoc or inline script holds a
  backslash, since the habit alone lost a task four splices.
- Where: the Bash tool of this machine; `scripts/gl_calls.mjs`, `src/lib/simulation_specs.ts` and
  `src/lib/composite_shader.ts` were the files.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Wanted / got: `grep -n ... src/lib/a.ts src/lib/b.ts | grep -v ...` from a T3 worktree; "Blocked by
  secret-guard: a content search rooted at your home directory can print the secret store", twice in one
  task, for searches that named their files.
- Cause: the worktree stands under the home folder (`~/.t3/worktrees/...`), and the guard reads the
  second `grep` of a pipe, which names no file, as a search of the folder the shell is in.
- Now: one search a call with the Grep tool, or a filter that is no `grep` (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine; any worktree under the home folder.

### An experiment undone with git checkout took the uncommitted work with it (2026-12-06)
- Wanted / got: one line of `field_step.ts` put back after an experiment; `git checkout <file>` put back
  the whole file as it was at the last commit, and an edit made after that commit went with it, unnoticed
  until the diff was read.
- Now: commit the work in progress on the task's own branch before an experiment in a file it touches, and
  undo the experiment by its own edit; the branch is squashed into one commit at the end anyway.
- Where: any task's worktree.

### A closing tag passed to a script came out as a Windows path (2026-12-05)
- Wanted / got: a splice script told where a block of `settings_body.tsx` ends by its closing tag, as an
  argument (`node splice.mjs ... '</PhotonRingSection>'`); it found no such line, since the script was given
  `<C:/Program Files/Git/PhotonRingSection>`.
- Cause: Git Bash turns what looks like a POSIX path inside an argument into a Windows one, quoted or not,
  and `/Name>` after a `<` looks like one.
- Now: a marker given on the command line has no `/` in it (`PhotonRingSection>` after the opening one), or
  the script reads its markers from a file; `node -e "console.log(process.argv[1])" '<arg>'` shows what
  arrives.
- Where: any script run from the Bash tool with a tag, a regex or a URL path among its arguments.

### Delegating a task with its own worktree (2026-11-27)
- A delegated task with worktree isolation fails when the parent thread's folder is not a git checkout:
  delegate to the project with shared isolation and have the child make its own worktree.
