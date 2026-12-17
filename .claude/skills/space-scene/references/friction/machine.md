# Friction: the machine

Entries of the friction log (friction.md gives their shape and when one is due) on git, worktrees, the shell, browsers and downloads, newest first.

### A worktree's page restyled and looked at through a browser tool (2026-12-17)
- Missing: the dev server taking a changed `tailwind.config.js` without a restart (the page kept the theme the
  server began with and failed on the new tokens, `'colors.ink' does not exist`); a browser tool whose
  screenshots may be written into a worktree (chrome-devtools writes under the session's checkout alone).
- Where: `scripts/screen.mjs` (the habit, at `dev`: start it afresh after a change to the Tailwind theme,
  and save a tool's screenshots into the main checkout's `scratch/`), `tailwind.config.js`.

### A drag of the deck made with the browser's own mouse (2026-12-17)
- Missing: `openBrowser` handing over the events its socket hears (what a draggable started comes in
  `Input.dragIntercepted`), and a kept check of the deck's drags: a card by its header, a row by its grip
  onto the Bench. A browser tool that drags takes elements of the accessibility tree alone, and a grip is
  hidden from it.
- Where: `scripts/chrome.mjs` (the habit, in its header), `docs/ux.md` (the card's and the Bench's drags).

### The scene's gestures driven through a dev server whose sources were being edited (2026-12-17)
- Missing: a kept check of the scene's hand (the wheel, each button's drag and click, two fingers, read off
  `space.get`) on a page that does not load anew under it: a build served, or a driver that refuses while a
  source changes.
- Where: `scripts/screen.mjs` (the habit, at `dev`), `scripts/chrome.mjs`, `docs/ux.md` (the mouse's buttons,
  the wheel).

### A camera's Home that put a preset's scene into the Default preset's view (2026-12-17)
- Missing: that kept check asking for Home under a preset with a camera of its own, and while the scene still
  waits for what the preset turned on: the first read every reset off the Default preset, the second hid
  Reset view. A defect named under a report's "left undone" is a defect of the task, fixed before it lands.
- Where: `docs/ux.md` (the habit: "Home is the camera of the preset in use"), `src/store/preset_store.ts`
  (`cameraHome`), `src/components/controls/interaction_hints.tsx`.

### A full redesign of the UI, sent back twice by the operator (2026-12-17)
- Missing: a measure of how much of a card stands empty, taken in the browser (its rows' height over its
  own), so compactness is a number before the operator sees a panel half empty; a thread with no old panel
  in its context for a redesign asked "from nothing", since the one that had read the old panels rebuilt
  their skeleton.
- Where: `docs/ux.md` ("A category is a card": as tall as what it holds), CLAUDE.md's "UX".

### A build's page driven over CDP from `vite preview` (2026-12-16)
- Missing: `preview.host` in `vite.config.ts`, or a script that serves a worktree's `dist/` for a CDP run:
  `vite preview` listens on `localhost` alone, which resolves to IPv6 here, so `http://127.0.0.1:<port>/`
  is refused. Meanwhile the page is opened as `http://localhost:<port>/`.
- Where: `vite.config.ts`, `scripts/chrome.mjs`.

### A landing's shader check given up behind another landing's (2026-12-13)
- Missing: `land.mjs` asking once more a check stopped as `waited past ... for the machine's turn` instead of
  refusing the landing; a limit on a turn held by a live job whose page hangs (`evaluate` in
  `scripts/chrome.mjs` waits without one).
- Where: `scripts/land.mjs`, `scripts/turn.mjs`, `scripts/chrome.mjs` (the habit: docs/checks.md, "Landings
  take turns across the machine too").

### A landing's laws killed at their limit beside another agent's survey of every core (2026-12-13)
- Missing: a survey of the processor's threads (`lab.mjs sheet`, any script of worker threads) that lowers its
  own priority as the laws do.
- Where: `scripts/lab/sheet.mjs` (`share`), `scripts/laws.mjs` (`lowerPriority`); the habit, docs/checks.md
  ("A check at below-normal priority"): a survey of many minutes on every core runs through
  `node scripts/low.mjs node scripts/lab.mjs sheet ...`.

### A film's landing refused on one line of a friction log (2026-12-13)
- Missing: the friction logs merged as a union of entries (`merge=union` in `.gitattributes`, or `land.mjs`
  keeping both sides of a log's conflict), so a log never stops a rebase.
- Where: `.claude/skills/space-scene/references/friction/`, `scripts/land.mjs` (the habit, in friction.md:
  below the day's first entry).

### A build's stray file folded into a commit (2026-12-11)
- Missing: `vite.config.js`, `vite.config.d.ts` and `*.tsbuildinfo` in `.gitignore`. Meanwhile: delete the
  strays before any commit, and read `git diff --stat master HEAD` before folding.
- Where: `.gitignore`, CLAUDE.md's line on the strays.

### What a run under WSL printed, read after the run (2026-12-11)
- Missing: the WSL runner of the entry below, its log kept on the Windows drive. Meanwhile a run's output goes
  to the worktree's `scratch/` under `/mnt/c`: the distro stops with its last session and starts with `/tmp`
  empty.
- Where: `scripts/remnant/fetch.sh` (the habit, in its header), the WSL of this machine.

### A script of the Windows drive run under WSL from Git Bash (2026-12-11)
- Missing: the WSL runner of the entry below, taking a script of the checkout by its path there. Meanwhile
  `wsl.exe` is called from PowerShell: Git Bash turns `/mnt/c/...` into `C:/Program Files/Git/mnt/c/...`.
- Where: `scripts/remnant/fetch.sh` (the habit, in its header), the shells of this machine.

### A long run under WSL started from a call that returns (2026-12-10)
- Missing: a runner in `scripts/` that starts a job of the Linux home detached and follows its log to its end.
  Meanwhile the job is a script file in the foreground of its session, started from Windows by
  `Start-Process wsl.exe -ArgumentList '-d','Ubuntu','--','bash','<script>' -WindowStyle Hidden`, and a loop
  lives in such a file, not in the quoted command.
- Where: `scripts/ringdown/v5_attach.py` (the habit, in its header), the WSL of this machine.

### Three commits' step texts written into one folder (2026-12-09)
- Missing: `step_hash.mjs --text <folder>`.
- Where: `scripts/step_hash.mjs`.

### Dropping the worktree a T3 session stands in (2026-12-09)
- Missing: the drop finishing on a worktree git already forgot: the merged branch deleted, the folder named
  as held.
- Where: `drop` in `scripts/worktree.mjs` (its header gives the steps meanwhile).

### A GRMHD library's snapshots, fetched through the machine's link (2026-12-09)
- Missing: the averages (3.1 GB of 1 456 snapshots in `C:/Users/kakaponick/grmhd_cache`) where the next
  agent can reach them, and SANE 0, -0.5 and -0.94's tables (some 82 GB left to fetch).
- Where: `scripts/jet_table/fetch.py` (its head says how to run it), `scripts/jet_table/build.py`.

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Missing: `bench.mjs`, `step_pair.mjs`, `measure.mjs` and the film server opening their browsers through
  `chrome.mjs`, which leaves a profile it cannot remove instead of throwing.
- Where: `openBrowser` in `scripts/chrome.mjs`, in `scripts/bench.mjs`, `scripts/step_pair.mjs` and
  `scripts/measure.mjs`.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Missing: the `secret-guard` hook telling a filter in a pipe from a search. Meanwhile: one search a call with
  the Grep tool, or a filter that is no `grep` (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine.
