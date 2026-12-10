# C. The registry: what an agent can ask a knob

An agent makes films from the knobs alone, and learns a knob from `describe`. A spec
(`simulation_specs.ts`) says its unit, nature's value, the settings and the mode it needs to act and its
category, and `describe` gives them by keys, category, text and fields: CLAUDE.md, "A spec says what its
number is", holds the law. The packages below read those fields, and inherit two things:

- A gate and a mode were written from the descriptions' sentences ("does nothing", "In 3D", "needs") and
  the categories' own switches, and `real` from the hints, the plan's tables and the descriptions. Since C3
  a gate is held to the picture by `scripts/gates.mjs` (the key at both its ends with an entry shut draws
  the same frame, and with the gate open it does not), and `set()` and a film's plan answer `inert` from
  it; `real` is still held only to its slider's grid.
- The panel prints a value by its unit and shows nothing of `real`, `gate` or `mode`: no row tells
  nature's value or what it waits for. No package asks it to yet.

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

### C6. `docs/scene.md` names the check behind each law written twice

Sources: registry 10. What is left waits for G8.

- **Now.** `docs/scene.md` is cut, a heading to a law, and its head says how a law is laid out and how
  long a paragraph may be. Five sentences of its `Changes with it:` lists send a change of one text into
  another, and each ends "No check holds ... yet" with the package that brings the check:
  - the step's frame dragging into `dragRate`, and its magnetic field into `lineRate` and `layFieldLine`;
  - the sheet's pose and Well Shape's blend into their twins in `space_grid.ts` (its wells are held: the
    mirrors `dent`, `sheetSlow` and `sheetSpace` of `pnpm test`);
  - the Ray Traced lens's camera into `discLight` (`discRadii` is held to `disc_trace.ts` by its mirror);
  - `softKnee` into the finish pass.
- **Do.** Whoever brings a mirror that holds one of them (a row of `scripts/mirrors/rows.mjs`), or makes
  its two texts one, names the mirror in the sentence or takes the sentence out.
- **Done when.** `grep -c "No check holds" docs/scene.md` prints 0.
