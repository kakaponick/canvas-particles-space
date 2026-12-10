# Friction: measuring

Entries of the friction log (friction.md gives their shape and when one is due) on timing a pass, the step, a compile or the main thread, newest first.

### Two texts of the step told apart by their cold compile, under a dozen agents' load (2026-12-09)
- Wanted / got: what in 904c171's text lengthened the step's cold compile. `step_pair.mjs compile --rounds 6`,
  one text after the other, moved one text from 3.8 to 7.7 s and master's from 4.0 to 11.1, and no variant
  differed from another in every round.
- Cause: the compile is a thread of the browser's GPU process, and the turn holds the graphics card, not the
  processor: other agents' builds take the cores between one text's compile and the next's.
- Missing: the two texts linked at the same moment and polled together, as a mode of `step_pair.mjs
  compile`; its header says how a throwaway script did it.
- Where: `scripts/step_pair.mjs` (`compile`).

### A step timed against master's took the build made while it waited (2026-12-09)
- Wanted / got: the fall's build timed against master's text (`step_pair.mjs same`); the run waited 48
  minutes for the turn, the next change was built into `dist/` meanwhile, and the run timed that build.
- Cause: `same` serves `dist/` from the disk once it has the turn, and prints nothing of which build it
  loaded.
- Missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`; docs/checks.md, "Checks take turns".

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Wanted / got: the jets' step with the field on, 120 000 particles, against master's text by `step_pair.mjs
  same`; the last step held none on the jets' lines, where `measure.mjs` on the same settings read 870 to
  2 400.
- Cause: `same` starts timing three seconds after the settings, while the page still grows the field and
  carries its newborn through their past.
- Missing: `same` waiting for the page's past (`readout().past`, as `measure.mjs` does) before it times.
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### The composite's cold compile before and after a change (2026-12-09)
- Wanted / got: what taking the neutron star's veins out of the composite gives its variants' cold compile;
  the composite, its text unchanged, read 9.0 to 21.8 s over eight runs: the card's load moved every program
  more than the change did.
- Cause: `lab.mjs shaders` compiles the source of the checkout it runs in, so a "before" is another
  checkout's run at another time.
- Missing: `lab.mjs shaders --against <commit>`, both texts compiled in turn, several rounds in one turn;
  its header says how the two are read against each other meanwhile.
- Where: `scripts/lab.mjs shaders`; docs/frame_cost.md, "The neutron star's show leaves the engine".

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Wanted / got: the step before and after a number joined `STEP_KEYS` (`holeMass`); master's text reads
  every number after it one place off from the page's, so it would have stepped other numbers than the page's.
- Cause: `same` hands the other text the page's own uniforms, and adapts only a uniform declared wider.
- Missing: `same` handing the other text its numbers by their names (its own `#define s_<name>`), so a
  commit's own text runs as it was; `step_pair.mjs`'s header gives the controls made by hand meanwhile.
- Where: `scripts/step_pair.mjs` (`same`), `STEP_KEYS` in `src/lib/step_numbers.ts`.

### The page bench built no commit (2026-12-06)
- Wanted / got: `bench.mjs page --against db01539` ended in "pnpm build exited with status 2" from its
  temporary checkout, where the same commit builds in a sibling worktree.
- Cause: not traced: `checkout` and `build` run with their output thrown away.
- Missing: the build's own words when `--against` fails.
- Where: `checkout` and `build` in `scripts/bench.mjs`.
