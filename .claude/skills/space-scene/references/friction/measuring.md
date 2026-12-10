# Friction: measuring

Entries of the friction log (friction.md gives their shape and when one is due) on timing a pass, the step, a compile or the main thread, newest first.

### Two texts of the step told apart by their cold compile, under a dozen agents' load (2026-12-09)
- Wanted / got: what in 904c171's text lengthened the step's cold compile; `step_pair.mjs compile --rounds
  6` moved one text from 3.8 to 7.7 s and master's from 4.0 to 11.1, and no round agreed.
- Cause: the compile is a thread of the browser's GPU process, and the turn holds the card, not the cores:
  other agents' builds take them between one text's compile and the next's.
- Missing: the texts linked at the same moment and polled together, as a mode of `step_pair.mjs compile`.
- Where: `scripts/step_pair.mjs` (`compile`; its header gives the throwaway script's way meanwhile).

### A step timed against master's took the build made while it waited (2026-12-09)
- Wanted / got: the fall's build timed by `step_pair.mjs same`; the run waited 48 minutes for the turn, and
  timed the next change's build, made into `dist/` meanwhile.
- Missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`.

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Wanted / got: the jets' step at 120 000 particles by `step_pair.mjs same`; the last step held none on the
  jets' lines, where `measure.mjs` read 870 to 2 400.
- Cause: `same` times from three seconds after the settings, while the page still grows the field.
- Missing: `same` waiting for the page's past (`readout().past`, as `measure.mjs` does).
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### The composite's cold compile before and after a change (2026-12-09)
- Wanted / got: the neutron star's veins out of the composite, its variants' compile before and after; the
  composite, unchanged, read 9.0 to 21.8 s over eight runs.
- Cause: `lab.mjs shaders` compiles its own checkout's source, so a "before" is another run at another
  time.
- Missing: `lab.mjs shaders --against <commit>`, both texts compiled in turn, several rounds in one turn.
- Where: `scripts/lab.mjs shaders` (its header says how two are read meanwhile).

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Wanted / got: the step before and after `holeMass` joined `STEP_KEYS`; master's text read every later
  number one place off.
- Cause: `same` hands the other text the page's own uniforms.
- Missing: `same` handing the other text its numbers by their names (`#define s_<name>`).
- Where: `scripts/step_pair.mjs` (`same`; its header gives the controls made by hand meanwhile).

### The page bench built no commit (2026-12-06)
- Wanted / got: `bench.mjs page --against db01539` ended in "pnpm build exited with status 2", where the
  same commit builds in a sibling worktree.
- Missing: the build's own words when `--against` fails (`checkout` and `build` throw their output away).
- Where: `checkout` and `build` in `scripts/bench.mjs`.
