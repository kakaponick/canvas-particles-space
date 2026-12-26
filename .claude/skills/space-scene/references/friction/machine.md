# Friction: the machine

Entries of the friction log (friction.md gives their shape and when one is due) on git, worktrees, the shell, browsers and downloads, newest first.

### A shader's own page in a pod's headless Chrome (2026-12-26)
- Missing: `scripts/lab.mjs` running a page of the caller's own, with its wait: the first WebGL context of a headless
  Chrome on a pod is lost some 2.5 s after the start whatever it draws, which reads as a hang of the shader.
- Where: `scripts/lab.mjs` (the habit, in its header).

### What the page says while an effect compiles, photographed on a pod (2026-12-26)
- Missing: `scripts/chrome.mjs` holding the programs an effect links for some seconds. A pod's Chrome compiles in
  an instant and has no `KHR_parallel_shader_compile`, so `readout().compiling` stays 0 there. Meanwhile a check
  gives the page that extension through `Page.addScriptToEvaluateOnNewDocument` and answers "not done" for what is
  linked once the scene has been built twice (its first context is lost, the entry above).
- Where: `openBrowser` in `scripts/chrome.mjs`, `src/components/controls/scene_waits.tsx`.

### A page a script opened held ten cores of the operator's machine for minutes (2026-12-26)
- Missing: `openBrowser` refusing this machine as `takeTurn` and `getReady` do (`mayDraw`, with `lab.mjs hlsl`, which draws
  nothing, let through): a script of one's own opens Chrome here on an empty profile, and Direct3D's compiler, which runs
  on the processor, works through the whole step and the composite, 10 to 11 cores for some three and a half minutes a run.
- Where: `openBrowser` in `scripts/chrome.mjs`, `mayDraw` in `scripts/turn.mjs`. The habit is CLAUDE.md's, "Nothing is computed
  on this machine": a page a script opens is opened on a pod.

### A card of the deck worked by a script, by mouse, finger and keys (2026-12-26)
- Missing: a kept driver of the built page that a change to a panel imports: the opening skipped, a category opened
  through the palette, a press by mouse or finger, a key, a picture at 1440 and at 390 px. Each change writes its own in
  `scratch/`, and it goes with the worktree.
- Where: `scripts/chrome.mjs` (`openBrowser`, `serve`), `scripts/preset_stills.mjs` (the start of the page to copy); the
  habit, in the first one's header.

### A new control's rules in docs that had no room (2026-12-26)
- Missing: `docs/ux.md` cut by what its reader changes (the bar and the cards; the rows and their menus; the presets and
  the history), so a change to a setting reads its part: what such a change reads stands at its bound, and a line more
  fails lint.
- Where: `docs/ux.md`; `SETS` in `scripts/doc_sizes.mjs`, the habit over it.

### Where the camera stands as drawn, read by a check of the page (2026-12-24)
- Missing: `window.space` giving the pose the last frame drew: `get()` gives Orbit Angle, without what Auto Orbit
  adds to it.
- Where: `measure` in `src/lib/scene_api.ts`; live_page.md (the habit: a turn read off the Sheet's lines).

### A worktree's page restyled and looked at through a browser tool (2026-12-17)
- Missing: the dev server taking a changed `tailwind.config.js` without a restart (the page kept the theme the
  server began with and failed on the new tokens, `'colors.ink' does not exist`); a browser tool whose
  screenshots may be written into a worktree (chrome-devtools writes under the session's checkout alone).
- Where: `scripts/screen.mjs` (the habit, at `dev`: start it afresh after a change to the Tailwind theme,
  and save a tool's screenshots into the main checkout's `scratch/`), `tailwind.config.js`.

### A drag that moves two settings, kept as one step of the history (2026-12-17)
- Missing: the history joining every write of one press into the step in hand whatever settings each moves:
  it keys a step by the settings a write changed, so a drag that moves now one of two settings, now both (the
  spin's axis, the second hole's place) makes a step at each change. Meanwhile such a drag takes its own step
  back and writes the whole way from the press again at each move, and drops the steps ahead by hand when
  Escape takes it back.
- Where: `src/store/setting_history.ts` (`note`, `kindOf`), `src/components/particle_canvas.tsx` (the habit:
  `writeDrag`, `unwriteDrag`), `docs/ux_scene.md` ("A drag that moves two settings is one named step").

### A drag under the pointer's lock, checked in a browser that gives none (2026-12-17)
- Missing: a browser for the page's checks that gives the pointer's lock: the headless one refuses it
  (`pointerlockerror`), so what the browser itself does under a lock (the capture it lets go, the Escape it
  keeps to itself, the seconds after a press within which it gives one) is read off its documents and not
  off a run. Meanwhile a check stands in for the browser's part and sends the locked pointer's moves itself.
- Where: `scripts/chrome.mjs` (the habit, in its header), `docs/ux_scene.md` ("A long drag of the mouse goes
  on past the window's edge").

### Where a pair's holes are drawn, read by a check of the page (2026-12-17)
- Missing: `window.space` giving where the frame drew each hole of a pair and their centre: `measure().pair`
  gives the gap and the phase alone, and the marks are told the second hole's place only while the pointer
  is on it. Meanwhile a check lays the pair straight on from the hole's place (the centre) and Black Hole
  Size's share of the short side (a radius, which the shadow's radius as drawn is some percent under), and
  holds the pair still at Orbit Speed 0, since two holes that turn never rest.
- Where: `src/lib/scene_api.ts` (`measure`), `docs/ux_scene.md` (the habit's fact: "The second hole is
  carried as the main one is").

### A number read off the page that came back as nothing (2026-12-17)
- Missing: `evaluate` of `scripts/chrome.mjs` giving back `-0`, `NaN` and the infinities: DevTools sends
  them apart from a value, and it returns `undefined` for each. Meanwhile a check that reads a number adds
  `+ 0` in the page, which makes `-0` a 0, or compares there and returns the verdict.
- Where: `evaluate` in `scripts/chrome.mjs`.

### A phone's hints checked with touch emulation turned on under a loaded page (2026-12-17)
- Missing: the hints taking a finger's words when the pointer becomes one: the page chooses them once, as
  its script loads (`isTouchScreen`). Meanwhile a check of a phone turns touch emulation on and then reloads.
- Where: `src/components/controls/interaction_hints.tsx` (`isTouchScreen`), `docs/ux_scene.md` (the habit's
  fact: "A finger's words are chosen once"), `scripts/chrome.mjs`.

### A card's first opening measured in a browser opened for the run (2026-12-17)
- Missing: `openBrowser` taking a profile that has drawn the page before: it gives a new one each time, so
  the browser's first draw of a kind of content (a card, the list of a search) holds the page's frames up
  for 0.1 to 0.2 s in every run. Meanwhile the page's own cost is measured after a reload inside one browser.
- Where: `openBrowser` in `scripts/chrome.mjs`, `drawRowsOnce` in `src/components/deck/hosts.ts`.

### A store read by a page check after the dev server's hot reload (2026-12-17)
- Missing: the app's own instance of the hand's and the deck's stores handed to a check of the page, which
  `window.space` does not reach: a module imported by its plain `/src/...` address is a second instance once
  the dev server has hot-reloaded it, as the app holds the one at `?t=`, and the check reads a store nobody
  writes. Meanwhile the dev server is started afresh before the check, or the check imports the address the
  app loaded.
- Where: `scripts/screen.mjs` (`dev` starts the server afresh), `src/lib/scene_api.ts`.

### A place on the screen read as soon as the hole was sent there (2026-12-17)
- Missing: a call of `window.space` that returns once the hole rests where it was sent: it follows its
  spring (Follow Stiffness, Follow Damping), and `scene.seeHole`, the ring and the arrow over the scene give
  where it is on its way. Meanwhile a place on the screen is read a second and a half after it is set.
- Where: `src/lib/scene_api.ts` (`frames`, `measure`), `docs/ux_scene.md` (the marks).

### A value put back when what it was measured by changes, in a component (2026-12-17)
- Missing: lint refusing a ref written while a component renders (`eslint-plugin-react-hooks` 4.6 has no
  such rule): the dev page renders twice under `React.StrictMode`, and a reset made in the first render is
  lost by the second. Meanwhile such a reset stands in the layout effect.
- Where: `.eslintrc.cjs`; `useFold` in `src/components/deck/bar.tsx` (the habit: its reset of the widths it
  remembers).

### One window measure read by several components through `useSyncExternalStore` (2026-12-17)
- Missing: a kept check of the deck with two readers of one source on the page (a card and the bar on
  `useViewport`): a source that keeps the last value it told in one variable of its module tells one reader
  and is silent for the rest. Meanwhile the source tells every reader, and React compares what each reads.
- Where: `src/hooks/use_viewport.ts` (the habit, in `subscribe`).

### The focus handed back when a peek is put away (2026-12-17)
- Missing: a kept check of where the focus stands after Escape and after a peek's Close: a store's write is
  heard before React commits, so the card that goes still holds the focus when the write asks where it is,
  and "inside the card that goes" has to count as free.
- Where: `shut` in `src/store/workspace_store.ts` (the habit, in its comment), `docs/ux.md` ("A list has a
  peek of its own").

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
- Where: `scripts/screen.mjs` (the habit, at `dev`), `scripts/chrome.mjs`, `docs/ux_scene.md` (the mouse's
  buttons, the wheel).

### A camera's Home that put a preset's scene into the Default preset's view (2026-12-17)
- Missing: that kept check asking for Home under a preset with a camera of its own, and while the scene still
  waits for what the preset turned on: the first read every reset off the Default preset, the second hid
  Reset view. A defect named under a report's "left undone" is a defect of the task, fixed before it lands.
- Where: `docs/ux_scene.md` (the habit: "Home is the camera of the preset in use"), `src/store/preset_store.ts`
  (`cameraHome`), `src/components/scene_nav.tsx`.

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

### A film's landing refused on one line of a friction log (2026-12-13)
- Missing: the friction logs merged as a union of entries (`merge=union` in `.gitattributes`, or `land.mjs`
  keeping both sides of a log's conflict), so a log never stops a rebase.
- Where: `.claude/skills/space-scene/references/friction/`, `scripts/land.mjs` (the habit, in friction.md:
  below the day's first entry).

### A build's stray file folded into a commit (2026-12-11)
- Missing: `vite.config.js`, `vite.config.d.ts` and `*.tsbuildinfo` in `.gitignore`. Meanwhile: delete the
  strays before any commit, and read `git diff --stat master HEAD` before folding.
- Where: `.gitignore`.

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

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Missing: `bench.mjs`, `step_pair.mjs` and the film server opening their browsers through
  `chrome.mjs`, which leaves a profile it cannot remove instead of throwing.
- Where: `openBrowser` in `scripts/chrome.mjs`, in `scripts/bench.mjs` and
  `scripts/step_pair.mjs`.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Missing: the `secret-guard` hook telling a filter in a pipe from a search. Meanwhile: one search a call with
  the Grep tool, or a filter that is no `grep` (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine.
