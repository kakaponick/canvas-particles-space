# Settings, specs and the agents' doors

A setting is described once and reaches the panel, `window.space` and films from there. CLAUDE.md's "Driving
the scene as an agent" keeps the rules.

- **Each fact has one home**: a setting's range, unit, nature's value, gate and category in its spec,
  its meaning in `setting_descriptions.ts` (both read through `describe({ keys, category, text, fields })`,
  `describe_settings.ts`); the page's commands in `help()`; the scene's state in `measure()`; the film format
  in `FILM_GUIDE`; how to use the knobs in the `space-scene` skill; the code's rules in CLAUDE.md and `docs/`.
  A guide quotes a slider's value only beside its key (`` `key` N ``, `` `key` N, the default ``), where the
  audit holds it to the slider's range, and to its default, nature's value or its end where the words call
  it that; a default told with no key beside it fails.
- **Settings stay a flat list, and the film format has no versions**: no film and no law waits for either.
- **A new setting** is a spec with its default, a description under the same key and a row in
  `settings_body.tsx`: the store's field and default and its key in `SIMULATION_SETTING_KEYS` are made from the
  spec, and the panel, the agent API and films pick it up from there. A switch is a key of `SIMULATION_SWITCHES`
  with its value, and of `CURSOR_SETTING_KEYS` where the cursor drives it. A slider the
  field's step takes unchanged is also its key in `STEP_COPIES` (`step_numbers.ts`) and its reading `s_<key>` in
  the shader, one the orbiting stars take unchanged its key in `ORBIT_COPIES` (`orbiters.ts`): `advance` copies
  each list in a loop, and the laws' stand-ins take them from the store (`createStepSettings`,
  `createOrbitTuning`). A slider the composite reads unchanged is its key in its part's list, which
  `COMPOSITE_SENT` (`composite_shader.ts`) gathers (`docs/render_adding.md` names them), and its reading in the shader, `u_<key>`: the list declares the uniform, a float in the store's unit, leads `COMPOSITE_COPIES` (`TITLE_COPIES`) of
  `particle_renderer.ts`, so `copyFrameSettings` copies it in `advance` into `CompositeSettings` under the
  store's key, and one loop of the renderer's `composite` sends it. A floor, a ceiling, a length in device
  pixels (times `u_pixelRatio`) or a half is taken where the GLSL reads it. So such a slider is written in its
  spec, its description, its row, the knobs map (`.claude/skills/space-scene/references/knobs/`), the copy list
  and its reading in the shader, and nowhere else. A copy the renderer packs into a row of its part beside
  numbers worked out (`ringLine`, `nebulaDust`) is a key of the rest of `COMPOSITE_COPIES` (`TITLE_COPIES`)
  with that row's line; a slider the frame takes unchanged is its key in `FRAME_COPIES`. A number worked out
  from several, or from one by more than a copy, keeps a name of its own, and the `frame` literal of
  `scene.ts` holds only those, at rest.

  | Kind | Spec | Description | Row | The scene reads it by |
  |---|---|---|---|---|
  | number | a slider in `simulation_specs.ts`, written in the run of its category (`within`) | `setting_descriptions.ts` | sets its own field, no setter | its field |
  | colour, `'#rrggbb'` | `SIMULATION_COLOR_SPECS` | `SIMULATION_COLOR_DESCRIPTIONS` | `SettingColor` | `readSceneColor` (`scene_color.ts`) |
  | a shape of the field | `SIMULATION_SHAPE_SPECS` | `SIMULATION_SHAPE_DESCRIPTIONS` | `SettingShape` | `asShape` |
  | plain words (the title's) | `SIMULATION_TEXT_SPECS` | `SIMULATION_TEXT_DESCRIPTIONS` | `SettingText` | `asText` |
  | a list of bodies, as one JSON text | `SIMULATION_SYSTEM_SPECS`; each field of a body, `SYSTEM_FIELDS` (`star_system.ts`) | `SIMULATION_SYSTEM_DESCRIPTIONS`; `SYSTEM_FIELD_DESCRIPTIONS` | `SettingSystem` | `readStarSystem` |

  A choice is a slider over its `options` (`choice`): set by its number or an option's name, it switches at a
  key's second along a film's track. A setting that is neither a slider nor a colour also needs a line in
  `parseSettings` (`agent_values.ts`) and, to move along a film's track, one in `readTracks` (`film.ts`). A
  setting the title's words are drawn from (its face, its size, its glow's reach) is also a field of
  `TitleStyle` (`title_sprite.ts`, read by `titleStyleOf`) and a key of `TITLE_DRAWN_KEYS` (`title_life.ts`):
  the page and a film's render draw the sprite from it (`title_draw.ts`), and the scene never reads it.
- **The loops of the sliders are one setting, `loops`** (`knob_loops.ts`), a JSON text with no spec. The page lays the led values
  over a copy of the settings it hands the scene (`createLoopRunner` in `readInput`), and the store is not written; a film's plan
  makes them tracks that repeat (`loopTracks`). Both take a value from `loopValue`.
- **A key that is gone is passed over** in what was kept or shared (`readSimulationSettings`); a film names
  it as a mistake.
- **A built-in preset owes its still** (`preset_store.ts`, `preset_scenes.ts`): `public/presets/<id>.webp`,
  192 by 108, shown in the Presets card. `node scripts/preset_stills.mjs` draws them
  (`--only <ids>` for some) when one is added or what it sets changes; lint fails a preset that has none.
- **A spec says what its number is** (`SimulationSettingSpec`), in fields `describe` gives an agent; the
  audit holds each.
  - `unit`, with the digits shown: `radii(1)`, `share(0)`, `times(2)`. A unit no entry of `SETTING_UNITS`
    fits is added there, with its one spelling in `UNIT_FORMATS`. A change of a setting's unit converts every
    value given in the old one in the same change (films, presets, the skill's prose and guides: grep them
    for the key), since an old value the slider still takes passes the audit.
  - `real`: nature's value, on the slider's grid, where a law gives one, or the slider's end where nature lies
    past it and the picture stops changing first (Gravity Reach's); `'none'` for a knob that stands in for
    something nature gives no value to (a diagram's depth). Left out for the picture's own measures and what
    is not settled: an unset value costs less than a wrong one. One the hole's mass fixes is written as `realBy`, by suns:
    `real` is it at the default mass, and `describe` gives it at the mass that stands (`docs/scene/life_size.md`). The `Nature` preset is every `real` over the
    defaults, and `Schwarzschild` and `Kerr` are Nature with a spin (`preset_store.ts`), so a `real` moves all
    three.
  - `gate`: the settings that must be on for it to act (`'a|b'` either, `'!a'` off, `'a<1'` below 1). A colour, a
    shape and words carry one too, and a switch has its own in `PLAIN_SETTING_GATES`. It names what the
    setting itself needs: what those settings wait for holds it back as well (`partOpen` in `setting_gates.ts`), so
    a ring's width names the ring, and the ring the hole. `set()` and a film's plan tell
    an agent `inert` from it (`setting_gates.ts`), and a card's row is dim by it (`setting_inert.ts`), so it
    is read off the code and enters a spec once `node scripts/gates.mjs --keys <key>` holds it to the
    picture, a setting whose change acts by itself among its `TURNED`. What no setting can say (something behind the hole, matter that reaches a horizon) goes into the
    law's section of `knobs.md`.
  - `category`: the pane its row stands in, given by the run it is written in. A colour, a shape and words
    carry it too; a switch and the settings with no spec have theirs in `PLAIN_SETTING_CATEGORIES`.
- **`space.measure()` is the scene's state in numbers** (`scene_measure.ts`, whose header says what it
  gives). It is asked for on demand, never from `renderFrame`, so it may allocate and read the field back
  once. `scripts/laws/measure.mjs` holds its arithmetic; `node scripts/measure.mjs [--set '<json>'] [--frames
  600]` reads it off the built page from a shell, for a law whose check is a number of the running scene. A
  piece of the scene's state a law's check would read (a clock, a gap, a count) joins it. Outside the shader,
  a particle's kind is read off its record in `fieldKind` (`step_record.ts`) alone.
- **`public/index.md` is the door for agents from outside the page.** It names commands and leaves every range
  to `describe()`: it changes when a command it names changes, and the canvas's label (`SCENE_LABEL` in
  `particle_canvas.tsx`, which names `?agent` and `help()`) with it. It reaches an agent four ways: as markup
  inside `#root` of the page's HTML (`describePage` in `vite.config.ts` says why not a `<noscript>`); for
  `Accept: text/markdown` through a route in `vercel.json` (a rewrite would give way to the `index.html` at
  that address); as the `service-doc` of the page's `Link` header; and in one sentence of `index.html`'s `<meta
  name="description">`. Preview deployments sit behind Vercel's sign-in: check a change to the routes with the
  project's bypass secret in an `x-vercel-protection-bypass` header.
- **A number that shapes the picture is a knob** (CLAUDE.md), since agents make films from the knobs alone:
  what a film cannot set, it cannot show. A knob that is a multiple of nature: `frameDrag`. What frame time,
  memory or precision holds and stays in the code: a step count, a buffer's size, a floor against a division
  by zero. A slider's end that none of CLAUDE.md's three reasons sets is a defect, fixed when found.
- **`units.ts`** holds each of nature's constants and the scene's units with the law it comes from; GLSL takes
  them by interpolation (the step's in `step_laws.ts`, the composite's in `composite_shader.ts`). Light's law
  calls `SHADOW_RADII` `CRITICAL_IMPACT`, an alias there; a constant's inverse or square written elsewhere is
  a second writing.
