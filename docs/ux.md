# UX: the panels' rules

Every panel reads well at its defaults and still lets the user change layout and look. Judge a UI change by
readability, compactness and clarity first; before a change to a panel, read the rules of what it changes.

- **Settings shows one category at a time**: a rail of tabs (`settings_rail.tsx`), each an icon and the
  category's name, beside a pane; a click on the rail's right edge folds it to its icons and back, and a
  search in the header (`/`) that finds a row by its name, its hint and the names of its category and group,
  across every category and Fine Tuning. A category is a `SettingsSection` whose id, name, icon, hint and `on`
  state (the tab's dot, dim while off) live in `SETTINGS_CATEGORIES` (`settings_categories.ts`); a new one
  joins it in its run. A row of the panel answers the search through `useRowSearch` (`settings_scope.ts`); a
  block that means nothing row by row is one `SettingsSearchable`. The panel is as wide as its widest row and
  its rail, worked out in rem from the specs and the categories' names (`settings_width.ts`): a long name or
  value widens it, so a name stays short.
- **A setting sits with the thing it changes.** A category is one thing of the scene with one state of its
  own, which its tab's dot shows: a body, a light or a diagram that is on or off by itself is a category in
  its run of the rail (`SETTINGS_CATEGORY_RUNS`), never a group inside another's, so a neutron star or the
  camera's zoom is not a setting of the black hole. What crosses two things goes to the one whose picture it
  changes (the light a flow leaves in the ring is the Photon Ring's). A colour stands in its effect's group
  beside the strength it colours, and no group gathers the colours of several effects. A group holds at most
  nine rows, and so does the run that opens a category or its Fine Tuning: a longer one is split by what its
  rows do. A Fine Tuning group carries the name of the group it continues.
- **A category's runs of rows are `SettingsGroup`s**: each is a frame round its rows, reaching into the
  pane's gutter so rows keep their width, with its name set into the frame's top edge, which the search finds
  its rows by; a group whose first row already says the name is `quiet`, framed without the name in the
  category and with it among the search's results. Groups inside Fine Tuning take h5 headings under its h4.
  A rule of `index.css` meant to override an element's own utilities outweighs them (a third attribute:
  two tie with a variant utility such as `data-[group-named]:pt-3`, which Tailwind writes later), or the
  override goes on the element as an arbitrary variant; it is judged by the computed style, not a screenshot.
  Below 768 px (md) the panel is a sheet along the bottom and a category's name opens the list of categories
  in place of the rail.
- **A category's rarely moved settings sit in its Fine Tuning group** (`SettingsFine` in
  `settings_section.tsx`), always open under its dashed divider after the category's own settings: nothing of
  a category hides behind a closed group. A knob for a number that was a constant goes there, in the category
  of its effect; the settings that set an effect stay in the category itself.
- **Microcopy is one line**: a control's hint (the spec's `hint`) fits the 340px panel (at most 42
  characters) and says what it changes in plain words, with the direction when it is not obvious ("Higher:
  shorter trails"). The full explanation goes in `src/lib/setting_descriptions.ts`, under the same key, which
  only the agent API loads (`describe`), so the page's first script carries none of it. What a category says
  while it is off (`off` in `SETTINGS_CATEGORIES`) is one line of the pane, at most 35 characters, and names
  what brings it back.
- **A hint lives only in the control's context menu** (`hint_menu.tsx`, one menu for the page): a
  right-click, Shift+F10, the Menu key or a long press opens it with the control's name, its hint and, where
  it has a default, a reset. A row offers it through `data-hint`, `data-hint-label` and `data-hint-reset`, and
  keeps the same text as an `sr-only` line tied to its control with `aria-describedby`. Panels draw no hint
  lines, help icons or HELP toggle.
- **A panel opens and closes from its button** in the scene toolbar at the top right (`control_panel.tsx`),
  which never moves or hides and shows the panel open with `aria-expanded` and a solid fill; panels have no
  close buttons. Opening moves the focus into the panel; Escape closes the panel the focus is in; closing with
  the focus inside returns it to the button.
- **A film's timeline is a dock under its player** (`film_timeline.tsx`), opened and closed by the
  transport's Timeline button, which shows it open, or by T: a lane to each thing the film moves, named as its
  setting is, with its value at the playhead and its keys at their seconds. A picked key shows its second, its
  value and its way of arriving in the dock's header, in the control its kind takes. What a pointer does to a
  key the keyboard does: the arrows move it a frame (ten with Shift), Delete takes it out, Enter goes to its
  second, Ctrl+Z takes the last change back. What is wrong with a change is one line in the header, in the
  planner's words.
- **A slider's label and value sit on a quiet tint** with a solid edge at the value, never on a strong fill
  or a blend mode. Every value carries its unit: the spec names it (`unit` in `simulation_specs.ts`, one of
  the closed list `SETTING_UNITS`), a unit is written one way on every slider (`UNIT_FORMATS`), and the value
  is spoken through `aria-valuetext`.
- **What the pointer does to the camera, the keyboard does too.** The scene is a Tab stop with a visible
  focus edge; while it has the focus, the arrows, plus, minus and Home move the camera through the sliders'
  own ranges, steps and names (`src/lib/camera_keys.ts`), the status line beside the canvas tells a screen
  reader where the camera is, and the hints at the bottom show the keys. A new way to move the camera with the
  pointer gets its key there.
- **Scrolling never changes a value**: the wheel moves a slider only while it has the focus or with Shift or
  Alt; a finger moves it only after a sideways slop or with a short tap, never one that lands while the panel
  scrolls.
