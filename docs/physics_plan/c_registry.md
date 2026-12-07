# C. The registry: what an agent can ask a knob

An agent makes films from the knobs alone, and learns a knob from `describe`. A spec
(`simulation_specs.ts`) says its unit, nature's value, the settings and the mode it needs to act and its
category, and `describe` gives them by keys, category, text and fields: CLAUDE.md, "A spec says what its
number is", holds the law. The packages below read those fields, and inherit two things:

- A gate and a mode were written from the descriptions' sentences ("does nothing", "In 3D", "needs") and
  the categories' own switches, and `real` from the hints, the plan's tables and the descriptions. They were
  held to the code only where the scene reads a gated key in two places, which corrected ten of them (the
  swirl's axis also stands the magnetic field; a merger leaves a spin). The audit holds that a gate names
  settings, not that it is true (the friction log, "What a spec says a knob needs was read off its
  description").
- The panel prints a value by its unit and shows nothing of `real`, `gate` or `mode`: no row tells
  nature's value or what it waits for. No package asks it to yet.

### C2. The Nature preset, made from the specs

Sources: registry 9. Waits for C1.

- **Now.** The Schwarzschild preset (`src/store/preset_store.ts`) is described as "A real non-rotating
  black hole: no tuning". It differs from Default in seven keys, four of them the stylized lens's, which
  do nothing under the traced lens; it leaves Inertia 0, Gravity Reach 5 and Ring Follow Spin 0.
- **Target.** A preset built from every spec's `real` over the defaults; Schwarzschild and Kerr are that
  preset with a spin. The audit holds it on each slider's grid.
- **Done when.** After `preset.apply('Nature')`, `describe` shows `value === real` for every spec that has
  one, and `audit.mjs --nature` lists the specs whose `real` is `'none'` and whose default still draws:
  the looks the Nature scene keeps.

### C3. A knob that does nothing says so

Sources: registry 2, 11. Waits for C1.

- **Now.** `set()` returns `{ applied, clamped }`, and `clamped` holds a key whether it left its range or
  only met its step (`parseSettings` in `agent_values.ts`). A film's planner knows a few couplings, each
  written by hand (the stylized lens, a pan without a zoom, the two cameras' knobs from `FLAT_ONLY_KEYS` and
  `SPACE_ONLY_KEYS` in `film.ts`, a setting its own track overrides), and returns its notes as one string.
  `set()` takes a knob set in the wrong mode in silence, and the planner any knob outside those two lists.
- **Target.** `set()` and `film.check()` return `inert: [{ key, because }]` from `gate` and `mode`, and
  `clamped: [{ key, asked, set, why }]` with `why` `'range'` or `'step'`. A note is `{ code, key,
  message }`; the string an agent reads is made from it. The `space` MCP server passes them whole.
- **Done when.** `set({ gridTilt: 60 })` in 3D answers `inert` with `because: 'flat mode only'`, the
  audit's check of the guides' recipes (its section 11) reads `inert` instead of notes, and the two lists
  of `film.ts` are gone, the specs' `mode` in their place.

### C4. One declaration for a setting

Sources: registry 5, 7; bodies 3.4, 3.5. Waits for C1.

- **Now.** A new slider is written in about twelve places: the store's type, its default, the list of
  keys, the spec, the description, the panel's row, `knobs.md`, a line of `advance`, `StepSettings`,
  `STEP_KEYS`, `createStepSettings`, the shader. CLAUDE.md says "described once". Of the 95 numbers the
  store hands the step, 39 change their name on the way (`gravityInertia` to `inertia`, `threeDImage` to
  `rayImage`, `lensingRotation` to `swirl`); `orbitEscape` means one thing in the store and another in the
  step. Defaults are written again, dead, in `frame` (`scene.ts`), `createStepSettings` and
  `createOrbitTuning`. `audit.mjs` is no part of `pnpm lint`.
- **Target.** The default is a field of the spec; the store's defaults, `SIMULATION_SETTING_KEYS` and the
  sliders' part of `ParticleState` are made from the specs. A number the step takes unchanged keeps the
  store's key, and one list copies them all in `advance`, in a loop that allocates nothing; a number worked
  out from several keeps a name of its own. The audit runs in `pnpm lint`.
- **Done when.** A slider is added and taken away in three places (its spec, its description, its row),
  shown once in the commit; the dead defaults are gone; `pnpm lint` fails where the audit does.

### C5. Each fact has one home, and the audit holds it

Sources: registry 8.

- **Now.** `knobs.md` repeats 67 defaults and `SKILL.md` two more; the ring's recipe stands word for word
  in `SKILL.md` and in `FILM_GUIDE`; the eight switches are described in `agent_values.ts` and three more
  settings in `scene_api.ts`, outside `setting_descriptions.ts`; a gate is told in three places (a
  category's `on`, `Gate:` in `knobs.md`, the planner's notes); the list `filmless` is written twice
  (`mcp/describe_text.mjs`, `audit.mjs`).
- **Do.** A number beside a key in `knobs.md`, `SKILL.md` or a guide is checked by the audit against the
  spec; a recipe has one home and the other place points at it; the switches' descriptions move to
  `setting_descriptions.ts`; `Gate:` lines give way to the specs' `gate` (C1).
- **Done when.** The audit fails on a default in `knobs.md` that differs from its spec, and `grep -c
  "Gate:" knobs.md` is 0.

### C6. `docs/scene.md` names the check behind each law written twice

Sources: registry 10. What is left waits for G8 and G1.

- **Now.** `docs/scene.md` is cut, a heading to a law, and its head says how a law is laid out and how
  long a paragraph may be. Six sentences of its `Changes with it:` lists send a change of one text into
  another, and each ends "No check holds ... yet" with the package that brings the check:
  - a new law of the particles into both `stepFlat` and `stepSpace` (G1, which leaves one step);
  - the step's frame dragging into `dragRate`, and its magnetic field into `lineRate` and `layFieldLine`;
  - the sheet's pose and Well Shape's blend into their twins in `space_grid.ts` (its wells are held: the
    mirrors `dent`, `sheetSlow` and `sheetSpace` of `pnpm test`);
  - the Ray Traced lens's camera into `discLight` (`discRadii` is held to `disc_trace.ts` by its mirror);
  - `softKnee` into the finish pass.
- **Do.** Whoever brings a mirror that holds one of them (a row of `scripts/mirrors/rows.mjs`), or makes
  its two texts one, names the mirror in the sentence or takes the sentence out.
- **Done when.** `grep -c "No check holds" docs/scene.md` prints 0.
