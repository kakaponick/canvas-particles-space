# Friction: measuring

Entries of the friction log (friction.md gives their shape and when one is due) on timing a pass, the step, a compile or the main thread, newest first.

### Timing the film mode before a change from a dev server that serves the change (2026-12-09)
- Wanted / got: a paused film's turn timed on master and on the change, by a scratch page that imports the
  film mode's modules from the worktree's dev server; the run of master's code, queued for the machine's
  turn behind other agents' checks, would have loaded the worktree as it stood when its turn came, the
  change half written in it, and Vite reloads a page whose module changes under it.
- Cause: a dev server serves its worktree's files as they are when the page loads them, and a run that
  waits for the turn loads later than it was started.
- Now: time the code before a change from a worktree of its own at that commit (`git worktree add --detach
  <path> <commit>`, `pnpm install --offline --frozen-lockfile`, `node scripts/screen.mjs dev` there), and
  touch no module of the worktree whose run is queued until that run is done; drop it after with
  `node scripts/worktree.mjs drop`.
- Where: a `films/_lab_*.htm` page on `node scripts/screen.mjs dev`; `scripts/turn.mjs`.

### Timing two builds' stamps by their own frames (2026-12-09)
- Wanted / got: where F2's stamp and fade spend their time, against master's. `bench.mjs passes --readback 8`
  had read F2's stamp 2.4 to 6 times master's at 24 000 particles; with the paused page stepped at 60 Hz from
  one seed, every build drawing the same strokes, it was 1.77 times a stamp of master's kind (8 bits, the
  brighter of two) at 24 000 and 1.46 at 100 000.
- Cause: a frame the page draws lasts as long as the frame before took, and a stroke is as long as its
  frame. Under the readback's stalls the slower build drew longer strokes, so the bench counted its
  slowness twice. Telling the stamp's parts apart (the arithmetic, the format, the second target, the
  quad) took a build per variant, and a build stands in the turn's queue each time.
- Now: `bench.mjs passes --rate 60` steps the paused page at one rate from one seed (`space.step`, which a
  build from before F2 lacks); variants of one build go into one throwaway build that reads them from a
  global set before the page's scripts (`Page.addScriptToEvaluateOnNewDocument`, the variant in the address),
  all timed in one turn.
- Two readings there were the timer's, not the card's. An R11F_G11F_B10F layer first read negative times:
  the one-pixel read asked for the type the buffer names, a packed one that the harness's arrays did not
  take, so it failed and waited for nothing, and `pass_timer.js` read the same way; both read a float buffer
  as RGBA and FLOAT now, which any one takes. And a pass drawn over again eight times times the eighth over
  what the first seven left: strokes stamped into a layer cleared for the frame read as dear as into the
  trails until the layer was cleared before each draw, and a light pass over the screen (the fade, the
  layer's fold) read 100 to 1 300 µs by how busy the card's clock was kept. A whole step by the page's
  clock, the card waited for by a fence before and after, says what the frame costs: `bench.mjs passes
  --rate 60` adds it (docs/frame_cost.md, "The stamp's time, part by part").
- Where: `scripts/bench.mjs` (`passes`, `--rate`), `scripts/pass_timer.js`.

### A width's frame time read off thin widths (2026-12-09)
- Wanted / got: the width at which a line's or a particle's pass alone takes a 60 Hz frame, from `bench.mjs
  passes` at a knob's old top and four times it (12 and 48 px). A straight line through the two put Sheet
  Line's at 460 px, Photon Width's at 640 and Particle Size's at 200; the climb then read the sheet at 79.5 ms
  at 384 px, the photons at 101 ms at 512, and the stamp at 10 ms at 224, each run after most of an hour in
  the machine's queue.
- Cause: a quad's pixels grow with the square of its width once it is wider than the piece it covers, and the
  stamp's work with the few near particles a width reaches, so neither time is a straight line in the width;
  and a pass read back on the integrated card is good to about a millisecond, so a time under a few is noise.
- Now: climb in measured steps to widths where the pass reads 10 to 25 ms, and put the end between the two
  round 16.7; every knob at one width before any at the next, in one bench, so a lost context stops the climb
  at its first width. A shell command left running in the background is stopped at two hours: a probe of
  more sweeps than that goes in parts.
- Where: `node scripts/bench.mjs passes --readback 8 --readback-passes <pass>`; `docs/frame_cost.md`, "Where
  a width's frame time ends it".

### Two texts of the step told apart by their cold compile, under a dozen agents' load (2026-12-09)
- Wanted / got: what in 904c171's text lengthened the step's cold compile, from variants of it.
  `step_pair.mjs compile --rounds 6`, one text after the other, moved the same text from 3.8 to 7.7 s and
  master's from 4.0 to 11.1, and no variant differed from another in every round, as CLAUDE.md asks of a
  difference; the GPU process's own CPU time for each compile moved as much.
- Cause: the compile is a thread of the browser's GPU process, and the turn holds the graphics card, not the
  processor: other agents' builds and tests take the cores between one text's compile and the next's.
- Now: the two texts linked at the same moment, each in a context of its own, the one linked first taking
  turns, and polled together: the ratio of their seconds held within a few points while the seconds moved
  from 8 to 18 (master over the text before it 1.057 to 1.244 in six rounds, a variant equal to it 0.990 to
  1.013). Still missing: that as a mode of `step_pair.mjs compile`; a throwaway script did it here.
- Where: `scripts/step_pair.mjs` (`compile`); `docs/frame_cost.md`, "Matter on the sheet keeps nature's
  speed, and the flight's push is worked out once".

### A step timed against master's took the build made while it waited (2026-12-09)
- Wanted / got: the fall's build timed against master's text (`step_pair.mjs same`); the run waited 48
  minutes for the turn, the next change was built into `dist/` meanwhile, and the run timed that build.
- Cause: `same` serves `dist/` from the disk once it has the turn, and prints nothing of which build it
  loaded.
- Now: no `pnpm build` in a checkout while its `same` waits; or a copy of `dist/` handed by `--dist`. Still
  missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`.

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Wanted / got: the jets' step with the field on, 120 000 particles, against master's text by `step_pair.mjs
  same`; the last step held 24 000 of the flight and 72 000 in orbit and none on the jets' lines, after 600
  steps too, where `measure.mjs` on the same settings read 120 000 in orbit and 870 to 2 400 held.
- Cause: `same` sets the scene and starts timing three seconds later, while the page still grows the field
  and carries its newborn through their past; with the pair's two extra steps a frame its frames are slow,
  so each is a frame of `frameScale` up to 6 and the field never settles in the run.
- Now: time a scene at the page's own count (`numParticles` 24 000, which needs no growth): there the jets'
  scene held 106 on the lines at its last step. Still missing: `same` waiting for the page's past
  (`readout().past`, as `measure.mjs` does) before it times.
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### The composite's cold compile before and after a change (2026-12-09)
- Wanted / got: what taking the neutron star's veins out of the composite gives its variants' cold compile,
  by `lab.mjs shaders` twice before the change and twice after; the composite itself, whose text did not
  change, read 14.7 s before and 21.2 and 19.1 s after, and 9.0 to 21.8 s over eight runs: the card's load
  moved every program more than the change did.
- Cause: `lab.mjs shaders` compiles the source of the checkout it runs in, so a "before" is another
  checkout's run at another time, and the machine's other agents keep the card busy between turns.
- Now: a second worktree at master (`git worktree add --detach`, `pnpm install --offline`), the two run in
  turn, and each variant read against the TRACED_DISC variant of its own run, whose text did not change and
  which compiles beside it: that ratio moved by 0.08 at most over runs whose seconds moved by half. A
  change in every variant has no such control (2026-12-09, the stylized lens: the lens is in all four), and
  the step's program, unchanged, is none either: it read 10.8 to 32.2 s over four runs, the composite's
  ratio to it 1.17 to 1.34. Still missing: `lab.mjs shaders --against <commit>` that compiles both texts in
  turn, as `step_pair.mjs compile` does the step's, several rounds in one turn.
- Where: `scripts/lab.mjs shaders`; `docs/frame_cost.md`, "The neutron star's show leaves the engine" and
  "The stylized lens leaves the engine".

### A step whose record grew a float, timed against master's (2026-12-08)
- Wanted / got: E3's step beside master's text by `step_pair.mjs same` and `compile`; both link the other
  text with this checkout's record (`FIELD_VARYINGS`), which had grown `v_rushed`, so master's text would
  not link: it writes no such varying.
- Cause: `same` hands the other text the page's varyings and stride, and `compile` this checkout's, as it
  hands it the page's uniforms ("A step's text whose numbers moved a place", below).
- Now: the control is master's text with the new varying declared beside the one before it and written 0 at
  the end of `main` (`out float v_rushed;`, `v_rushed = 0.0;`): master's arithmetic on the new record,
  which writes the same float to every particle. Its bytes differ from the new text's wherever the change
  moves a number, so `same` ends in exit 1 with the times still read. Take master's lab lines (`lab.mjs
  step`, which bundles the source as it stands at each run) before the step's text is touched, or from a
  worktree of master.
- Where: `scripts/step_pair.mjs` (`make`, `compile`), `FIELD_VARYINGS` in `src/lib/step_record.ts`.

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Wanted / got: the step of the default scene before and after a number joined `STEP_KEYS` (`holeMass`,
  which made `u_step` 33 vec4 where master has 32), on the integrated card, where `bench.mjs passes` reads
  0.0 and the step's time comes from `step_pair.mjs same <master's text>`; master's text reads every
  number after `holeMass` one place off from the page's, so it would have stepped other numbers than the
  page's and its time would have been another scene's.
- Cause: `same` hands the other text the page's own uniforms, and adapts only a uniform declared wider.
- Now: make the control from the new text: the new number written as its resting value wherever a law
  reads it (`awk` putting `1.0` for `s_holeMass` on every line but its `#define`) is master's arithmetic
  on the new layout, writes the same bytes where the number rests, and is timed beside the new text on the
  page's own records. When numbers leave the layout (G1 took six), the control is the other way round:
  master's text with its block of `u_step` and `#define s_<name>` lines given the new text's, and each
  number that left defined from what the page still hands (`#define s_threeD (s_focal > 0.0 ? 1.0 : 0.0)`),
  so no branch of it folds away. Still missing: `same` handing the other text its numbers by their names
  (its own `#define s_<name>`), so a commit's own text runs as it was.
- Where: `scripts/step_pair.mjs` (`same`), `STEP_KEYS` in `src/lib/step_numbers.ts`.

### The page bench told nothing on a busy card, and built no commit (2026-12-06)
- Wanted / got: the main thread a frame of master against the commit two changes back, to see whether they
  made the per-frame path dearer. `bench.mjs page --against db01539` ended in "pnpm build exited with status
  2" from its temporary checkout; with that commit built in a worktree beside and both `dist` folders named,
  eleven runs of each gave 1 to 297 frames a second (a free card gives some 1400) and 0.37 to 19 ms a frame,
  one run 3593: "within noise", which says nothing either way.
- Cause: the build's failure is not traced (the same commit builds in a sibling worktree; `checkout` hides
  the build's output). The spread is the card, and which one was not read: that day the bench's browser drew
  on the machine's integrated card (the entry below), and other agents' dev pages and the operator's screen
  drew beside it throughout, so `TaskDuration`, which counts a frame's wait for the card, moves with them.
- Now: on a busy machine time the script alone: CDP's `ScriptDuration` over four seconds divided by the frames,
  without `--disable-gpu-vsync` and `--disable-frame-rate-limit`, the builds in turn; six runs of each gave
  medians of 473, 411 and 450 us a frame for three builds whose ranges overlap. Still missing: that measure
  as a mode of `bench.mjs`, and the build's own words when `--against` fails.
- Where: `scripts/bench.mjs` (`checkout`, `build`, `page`).

### Constants of the composite turned into uniforms cost a scene that draws none of them (2026-12-05)
- Wanted / got: knobs for numbers the composite shader held as constants (how much finer and fainter each
  layer of the neutron star's veins is, its limb's power, the power of the planet's air, the ring's beaming,
  the power of a star's brightness); got the composite pass of the default scene, with no star in the hole's
  stead and no planet, a tenth dearer: about 1990 us against 2250 us a frame, medians of alternating runs.
- Cause: not found below the driver. The star's power alone did not account for it in any form (a pow, a
  pow behind a test of the uniform, a blend of multiplies), and taking back the neutron star's, the planet's
  and the ring's together brought the pass back to the control's; ANGLE on D3D11 is free to take both sides
  of a branch on a uniform, so "gated" in the source is not a promise about the card.
- Now: a change to the composite's arithmetic, inside a gated block too, is timed against a control before
  its knob is kept: build master's code in the same worktree (`git stash`, `pnpm build`, copy `dist`), then
  `bench.mjs passes <one dist>` for each build in turn, five times, and compare the medians. Two builds named
  in one run gave 0.0 for the second half the time, and a single pair differs by more than the effect.
- Where: `neutronStar`, `planetBody` and the ring's block in `src/lib/composite_bodies.ts`, `starShade` in
  `composite_sky.ts`;
  `docs/frame_cost.md`, "Constants that stay constants".
