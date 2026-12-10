# Settings, specs and the agents' doors

How a setting is described once and reaches the panel, the agent API and films; what a spec says of its
number; the scene's state in numbers; and the door for agents from outside the page. CLAUDE.md's "Driving
the scene as an agent" keeps the rules.

- **Each fact has one home**: ranges, units, nature's values, gates, modes and categories in the specs and
  meanings in `setting_descriptions.ts` (both read through `describe`, the whole list or the part asked for:
  `describe({ keys, category, text, fields })`, `describe_settings.ts`), the page's commands in `help()`, the
  scene's state in `measure()`, the film format in `FILM_GUIDE`, how to use the knobs in the skill, the rules
  for the code here and in `docs/`. A guide quotes a slider's value only beside its key (`` `key` N ``, ``
  `key` N, the default ``), where the audit holds it to the slider's range, and to its default, nature's value
  or its end where the words call it that; a default told with no key beside it fails.
- **A new setting** is described once: a slider in `src/lib/simulation_specs.ts` (the Settings panel builds
  from it), written in the run of its category (`within`), the pane its row stands in, and its description
  under the same key in `src/lib/setting_descriptions.ts` (`tsc` refuses a key without one); with its default
  in `particle_store.ts`, its key in `SIMULATION_SETTING_KEYS` and its row in `settings_body.tsx` (a slider
  sets its own field and needs no setter), the panel, the agent API and films pick it up. A colour is a
  `'#rrggbb'` string in the store, its key in `SIMULATION_SETTING_KEYS`, its spec in `SIMULATION_COLOR_SPECS`
  and its description in `SIMULATION_COLOR_DESCRIPTIONS`, a `SettingColor` row in the panel, and
  `readSceneColor` (`src/lib/scene_color.ts`) where the scene reads it. A text setting (a shape of the field)
  is a string in the store, its spec in `SIMULATION_SHAPE_SPECS`, its description in
  `SIMULATION_SHAPE_DESCRIPTIONS` and a `SettingShape` row, read by `asShape`; plain words (the title's) are
  the same through `SIMULATION_TEXT_SPECS`, `SIMULATION_TEXT_DESCRIPTIONS`, a `SettingText` row and `asText`.
  A setting the title's words are drawn from (its face, its size, its glow's reach) is also a field of
  `TitleStyle` (`title_sprite.ts`) read by `titleStyleOf` and a key of `TITLE_DRAWN_KEYS` (`title_life.ts`):
  the page and a film's render draw the sprite from it (`title_draw.ts`), and the scene never reads it. A
  choice is a slider over its `options` (`choice` in `simulation_specs.ts`): set by its number or an option's
  name, it switches at a key's second along a film's track. A setting that is neither a slider nor a colour
  also needs a line in `parseSettings` (`src/lib/agent_values.ts`) and, to move along a film's track, one in
  `readTracks` (`src/lib/film.ts`).
- **A spec says what its number is** (`SimulationSettingSpec`), in fields an agent asks `describe` for
  instead of reading them out of prose:
  -  `unit`, with the digits shown, in place of a format: `radii(1)`, `share(0)`, `times(2)`. A unit that no
    entry of `SETTING_UNITS` fits is added there, with its one spelling in `UNIT_FORMATS`.
  -  `real`: nature's value, on the slider's grid, where a law gives one, or the slider's end where nature
    lies past it and the picture stops changing first (Gravity Reach's 200); `'none'` for a knob that stands
    in for something nature gives no value to (a diagram's depth). Left out for the picture's own measures and
    for what is not settled: an unset value costs less than a wrong one. The `Nature` preset is made from it
    (`preset_store.ts`): every real number over the defaults, and `Schwarzschild` and `Kerr` are Nature with a
    spin, so a `real` given to a knob moves all three. `audit.mjs --nature` lists what Nature changes and the
    stand-ins whose default still draws in it.
  -  `gate`: the settings that must be on for it to act (`'a|b'` either, `'!a'` off), and `mode`: `'3d'` or
    `'flat'` where the other mode ignores it; a colour, a shape and words carry a `gate` too, and a switch its
    own in `PLAIN_SETTING_GATES`. `set()` and a film's plan tell an agent `inert` from them
    (`setting_gates.ts`), so each is read in the code and enters a spec only once `node scripts/gates.mjs
    --keys <key>` holds it to the picture: the key at both its ends with an entry shut draws the same frame,
    in the default scene and in a busy one, and with the gate open it does not. What no setting can say
    (something behind the hole, matter that reaches a horizon) is the law's section of `knobs.md`.
  -  `category`: the pane its row stands in, given by the run it is written in. A colour, a shape and words
    carry it too; a switch and the settings with no spec have theirs in `PLAIN_SETTING_CATEGORIES`.
  -  The audit holds them: it fails a slider without a unit, a hint that says "real" over a spec without
    `real`, a real value off the slider's grid, a gate that names no setting, a category that is not its row's
    pane, a preset's value off its slider's grid, Nature off a real value, and Schwarzschild or Kerr leaving
    Nature outside the spin's keys.
  -  A change of a setting's unit converts every value given in the old one in the same change: the films,
    the presets, and the skill's prose and the guides, found by grepping them for the key. The audit holds a
    value beside its key to the slider, but a value in the old unit that the slider still takes passes it.
- **`space.measure()` is the scene's state in numbers**: `scene.measure()` (`src/lib/scene_measure.ts`) gives
  the shadow's radius, r_s and the speed of light in CSS pixels, the pair, each star's orbit, and the field
  (how many particles of each kind, their distances from the main hole, the angular momentum of matter in
  orbit, the share whose step ran out of pieces), in Schwarzschild radii and the speed of light. It is asked
  for on demand and never from `renderFrame`, so it may allocate and reads the field's records back from the
  card once. Its arithmetic is held by the laws of `scripts/laws/measure.mjs`, on records written by hand;
  `node scripts/measure.mjs [--set '<json>'] [--frames 600]` reads it off the built page from a shell, for a
  law whose check is a number of the running scene. A new piece of the scene's state that a law's check would
  read (a clock, a gap, a count) joins it there. A particle's kind is read off its record in one place outside
  the shader, `fieldKind` in `step_record.ts`.
- **`public/index.md` is the door for agents from outside the page.** The build puts it into the page's HTML
  as markup inside `#root`, never as a `<noscript>` (`describePage` in `vite.config.ts` says why); a route in
  `vercel.json`, not a rewrite (which would give way to the `index.html` at that address), serves it for
  `Accept: text/markdown`; the page's `Link` header names it as its `service-doc`; the `<meta
  name="description">` in `index.html` says the same in one sentence. It names commands and leaves every range
  to `describe()`: change it only when a command it names changes, and the canvas's label (`SCENE_LABEL` in
  `particle_canvas.tsx`, which names `?agent` and `help()`) with it. Preview deployments are behind Vercel's
  sign-in: check a change to the routes with the project's bypass secret in an `x-vercel-protection-bypass`
  header.
- **A number that shapes the picture is a knob.** Agents make films from the knobs alone: what a film cannot
  set, it cannot show. A change that brings a strength, a falloff, a reach, a rate, a share or a colour gives
  each a spec whose default is the value you would have written into the code; where physics gives the value,
  the knob is a multiple of it and 1 is the real thing (`frameDrag`). What stays in the code is what frame
  time, memory or the precision of the arithmetic holds (a step count, the size of a buffer, a floor against a
  division by zero), with a comment that says so. A slider's ends are held the same way: each lies where
  nature puts its range, where the picture stops changing, or where frame time, memory or precision stops it,
  and the spec's comment says which. An end that none of these sets is a defect, fixed when found (Jet
  Length's 200 radii, where real jets run for millions).
- **Every length around the black hole is in black hole radii**, so Black Hole Size alone scales the hole.
- **Nature's constants and the scene's units have one home**, `src/lib/units.ts`: Schwarzschild radii in the
  shadow's radius (`SHADOW_RADII`, which light's law calls `CRITICAL_IMPACT`), the photon sphere
  (`PHOTON_SPHERE`), the last stable orbit (`LAST_ORBIT`), the nearest a horizon takes (`LEAST_CAPTURE`), the
  speed of light on the screen (`LIGHT_SPEED`) and the frame rate motion is counted in (`REFERENCE_FPS`), each
  with the law it comes from. A module imports the number and a GLSL text takes it by interpolation (the
  step's in `step_laws.ts`, the composite's in `composite_shader.ts`); none is written a second time, as a
  literal, in another form (its inverse, its square) or under a new name.
