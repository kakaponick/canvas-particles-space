# UX: the panels' rules

CLAUDE.md's "UX" says how a UI change is judged; here are the rules a panel keeps, by what a change touches.

- **Settings shows one category at a time**: a rail of tabs (`settings_rail.tsx`), each the category's icon
  and name, beside a pane; a click on the rail's right edge folds it to its icons and back. A category is a
  `SettingsSection` whose id, name, icon, hint and `on` state (the tab's dot, dim while off) are its entry of
  `SETTINGS_CATEGORIES` (`settings_categories.ts`), in its run; its `off` there is what the pane says while
  it is off, one line of at most 35 characters naming what brings it back. The header's search (`/`) finds a row by its
  name, its hint and the names of its category and group, across every category and Fine Tuning: a row
  answers it through `useRowSearch` (`settings_scope.ts`), a block that means nothing row by row as one
  `SettingsSearchable`. The panel is as wide as its widest row and its rail (`settings_width.ts`, in rem from
  the specs and the names), so a name stays short. Below 768 px (md) the panel is a sheet along the bottom and
  a category's name opens the list of categories in place of the rail.
- **A setting sits with the thing it changes.** A category is one thing of the scene with one state of its
  own, which its tab's dot shows: a body, a light or a diagram that is on or off by itself is a category in its
  run of the rail (`SETTINGS_CATEGORY_RUNS`), never a group inside another's, so a neutron star or the
  camera's zoom is no setting of the black hole. What crosses two things goes to the one whose picture it
  changes (the light a flow leaves in the ring is the Photon Ring's). A colour stands in its effect's group
  beside the strength it colours, never in a group of colours. A group holds at most nine rows, and so does the
  run that opens a category or its Fine Tuning: a longer one is split by what its rows do.
- **A category's runs of rows are `SettingsGroup`s**: a frame round its rows, reaching into the pane's gutter
  so rows keep their width, its name set into the frame's top edge, which the search finds its rows by. A group
  whose first row already says the name is `quiet`: framed without the name in the category, named among the
  search's results.
- **A category's rarely moved settings sit in its Fine Tuning group** (`SettingsFine` in
  `settings_section.tsx`), always open under its dashed divider after the category's own settings. A Fine
  Tuning group carries the name of the group it continues, an h5 under Fine Tuning's h4. A knob for a number
  that was a constant goes there, in the category of its effect; the settings that set an effect stay in the
  category itself.
- **A rule of `index.css` that overrides an element's own utilities outweighs them** by a third attribute (two
  tie with a variant utility such as `data-[group-named]:pt-3`, which Tailwind writes later), or goes on the
  element as an arbitrary variant. It is judged by the computed style, not a screenshot.
- **A hint is one line, in the control's context menu.** The spec's `hint` fits the 340 px panel (at most 42
  characters) and says what it changes in plain words, with the direction when it is not obvious ("Higher:
  shorter trails"); the full explanation goes under the same key in `setting_descriptions.ts`, which only
  `describe` loads, so the page's first script carries none of it. The menu (`hint_menu.tsx`, one for the
  page) opens on a right-click, Shift+F10, the Menu key or a long press, with the control's name, its hint
  and, where it has a default, a reset; a row offers it through `data-hint`, `data-hint-label` and
  `data-hint-reset`, and keeps the same text as an `sr-only` line tied to its control by `aria-describedby`.
  A panel's rows carry their label and value alone: no hint lines, help icons or HELP toggle.
- **A panel opens and closes from its button** in the scene toolbar at the top right (`control_panel.tsx`),
  which stays in place and shows the panel open with `aria-expanded` and a solid fill; a panel has no close
  button. Opening moves the focus into the panel; Escape closes the panel the focus is in; closing with the
  focus inside returns it to the button.
- **A film's timeline is a dock under its player** (`film_timeline.tsx`), opened and closed by the transport's
  Timeline button, which shows it open, or by T: a lane to each thing the film moves, named as its setting,
  with its value at the playhead and its keys at their seconds. A picked key shows its second, its value and
  its way of arriving in the dock's header, in the control its kind takes. The keyboard does what a pointer
  does to a key: the arrows move it a frame (ten with Shift), Delete takes it out, Enter goes to its second,
  Ctrl+Z takes the last change back. What is wrong with a change is one line in the header, in the planner's
  words.
- **A slider's label and value sit on a quiet tint** with a solid edge at the value, never a strong fill or
  a blend mode. Every value carries its
  unit, the spec's `unit` (one of `SETTING_UNITS`, written one way on every slider by `UNIT_FORMATS`), and is
  spoken through `aria-valuetext`.
- **What the pointer does to the camera, the keyboard does too.** The scene is a Tab stop with a visible focus
  edge; while it has the focus, the arrows, plus, minus and Home move the camera through the sliders' own
  ranges, steps and names (`camera_keys.ts`), a status line beside the canvas tells a screen reader where the
  camera is, and the hints at the bottom show the keys. So do the hole's gestures: W A S D move the hole (by the
  keys' places, whatever the layout), Enter or Space switches it as a click does, C centres it as a double
  click does, Page Down and Page Up change the speed as the wheel down and up do, Escape takes back a drag. A
  new way to move the camera or the hole with the pointer gets its key there.
- **A gesture on the scene is the canvas's own** (`particle_canvas.tsx`): Pointer Events on the canvas alone,
  the pointer captured from its press to its lift, so a press, a lift or a wheel on the UI never acts on the
  scene, and a drag that leaves the canvas still ends on it. Nothing acts before the scene is drawn and the
  opening hands it over. A press is a click or a tap until it moves 4 CSS pixels (a finger 10); past that it
  is a drag, and its lift clicks nothing. Two clicks or taps within 400 ms and 24 px are a double. Escape, a
  `pointercancel` or a lost capture take a drag back: the hole heads back where it was, the camera turns back.
- **The hole is grabbed where it is drawn** (`scene.seeHole`), at every pose of the camera, in 2D and 3D: a
  mouse or pen picks up an anchored hole within 1.5 shadow radii (24 px at least), a finger a hole either way
  within 2.2 (48 px). A drag carries it in its own plane, the scene's plane at its depth, under the pointer
  (`scene.headHoleFor`); seen nearly edge on, the plane's horizon is as far as it goes. The mouse drops it
  anchored; a finger leaves it following or anchored as it was. A following hole follows the mouse over the
  canvas alone, never over the UI.
- **Cursors and words say what a gesture will do**: grab over a hole the mouse can pick up, grabbing while it
  or the camera is carried, move where a drag circles the 3D camera, the arrow elsewhere. Resting on the hole,
  the hints say what it does (drag, click, double click); carrying it, how to drop it or take it back. The
  viewer's own switch of the hole (a click, Enter, a double click, C) is confirmed for 2 s in the hints' place
  in its state's colour; a preset, saved settings, a film or the Settings panel switch it with no word.
- **The wheel over the scene changes the speed; with Ctrl, or a trackpad's pinch, it zooms the camera**, by
  e^(-pixels / 300) and so smoothly; two fingers on the scene pinch the zoom; the canvas takes no touch of the
  browser's (`touch-action: none`), so a page scroll or zoom never fights a gesture. Over the panels the wheel
  is theirs.
- **What the scene waits for is one line where the hints stand** (`scene_waits.tsx`), in their look after the page's
  turning ring (`Spinner`): a new wait joins its store (`scene_loads_store.ts`) and gets no corner, box or font of
  its own; the hints leave before it comes and come back after it has faded.
- **Scrolling never changes a value**: the wheel moves a slider only while it has the focus or with Shift or
  Alt; a finger moves it only after a sideways slop or with a short tap, and a touch that lands while the
  panel scrolls moves nothing.
