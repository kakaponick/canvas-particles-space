# C. The registry: what an agent can ask a knob

An agent makes films from the knobs alone, and learns a knob from `describe`. Today `describe` gives a
range and prose: the unit, what the knob needs to be on, the mode it works in and nature's value are
sentences to parse, 95 000 tokens of them. C1 is the root; the rest read what it adds.

### C1. A spec says its unit, its real value, its gate and its mode

Sources: registry 1, 2, 6, 9; light 3.3.

- **Now.** `SimulationSettingSpec` (`simulation_specs.ts`) holds label, range, step, `format`, hint. The
  unit lives inside `format` (`fixed(2, '×')`), in several spellings: a length in the hole's radii is "×"
  36 times, " r" 26 times, "%" twice; "×" is also a multiple of a law; 148 sliders show no unit;
  `orbitClosest`, `orbitEscape` and `orbitTidal` are in r_s under a rule that says radii of the hole.
  "1 = real" is words in 19 hints. What a knob needs is prose: 91 descriptions say "does nothing", 62 "In
  3D", 51 "flat mode". A category's `on` (`settings_categories.ts`) is a function only the rail calls.
  `describeSettings` (`scene_api.ts`) filters by a substring: `describe('ring')` returns 172 sliders.
- **Target.** Fields of the spec, each read by the panel, `describe` and the audit:
  - `unit`: one of a closed list (the hole's radii, r_s, CSS pixels, seconds, per 60 Hz frame, degrees, a
    share of one, a multiple of a law, a count, stops, a power of ten of metres, none). `format` comes
    from the unit and the digits, so one unit has one spelling.
  - `real`: nature's value, or `'none'` for a look that has none (Orbital Force, the sheet's Depth).
  - `gate`: the keys that must be on for this one to act, and `mode`: `'3d'` or `'flat'` where one mode
    ignores it.
  - `category`: the id of its `SettingsCategory`.
  `describe` takes `{ keys, category, text, fields }` and returns only what was asked. The text of
  CLAUDE.md, "A new setting", names the new fields.
- **Do.** Write the unit from each `format` by a script, then read the result; take `real` from the 19
  hints and from the table in the plan's index; take `gate` and `mode` from the sentences that say "does
  nothing". The 676 sliders are the bulk: one pass by script, one by eye over each category.
- **Done when.** The audit fails a slider without a unit and a hint that says "real" on a spec without
  `real`. `describe({ category: 'black-hole', fields: ['key', 'unit', 'real', 'default'] })` is under 2 000
  tokens. `mcp/describe_text.mjs` prints the unit and the real value.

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

Sources: registry 10. What is left waits for A3 and G8.

- **Now.** `docs/scene.md` is cut, a heading to a law, and its head says how a law is laid out and how
  long a paragraph may be. Six sentences of its `Changes with it:` lists send a change of one text into
  another, and each ends "No check holds ... yet" with the package that brings the check:
  - a new law of the particles into both `stepFlat` and `stepSpace` (G1, which leaves one step);
  - the step's frame dragging into `dragRate`, and its magnetic field into `lineRate` and `layFieldLine`;
  - the sheet's GLSL into its twins in `space_grid.ts` (`dent` and `sheetSpace` are rows of A3);
  - the Ray Traced lens's camera into `discLight`, and `discRadii` into `disc_trace.ts` (a row of A3);
  - `softKnee` into the finish pass.
- **Do.** Whoever brings a row of `MIRRORS` that holds one of them, or makes its two texts one, names the
  row in the sentence or takes the sentence out.
- **Done when.** `grep -c "No check holds" docs/scene.md` prints 0.
