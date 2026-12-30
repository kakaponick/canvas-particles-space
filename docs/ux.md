# UX: the patterns every panel shares, and the rows

CLAUDE.md's "UX" says how a UI change is judged; here are the patterns every panel shares and the rules of a
row. `PRODUCT.md` says who it is for, `DESIGN.md` what it looks like and why. Read with it, by what a change
touches:

| The change touches | Read |
|---|---|
| The bar and its menus, a card as a whole (its place, size, focus), the palette, the tip that names an icon button, the page's headings, H | `docs/ux_deck.md` |
| The presets, a link or a file of a setup, Changed, the Bench, undo, the card of controls | `docs/ux_setups.md` |
| The films' card, the player, the timeline | `docs/film_rules/player.md` |
| How the scene is worked by hand, what is drawn over it | `docs/ux_scene.md` |

## Patterns

A narrow screen is one under 48rem, 768 px at the usual text size, and it folds the layout alone, while heights and type grow under a finger only: large text makes a wide window narrow (`NARROW`,
`max-md`).

- **What is done is said where it is done, with its way back**: `sayOverScene(done, way)`, which says it at
  the foot of the film's picture while a film is on show (film code calls `sayOverFilm` itself), clear of the
  cards (`use_clear_place.ts`). The way is worded by `undo_words.ts` alone: what was lost is brought back,
  what was made taken back, by the keys, a Mac's, or for a finger where Undo stands; a tip or a menu names no
  key to a finger (`withKeys`). A step's label is a noun, so "Undid the save of <name>" reads.
- **An act is armed in place where nothing brings back what it takes once the page reloads** (`use_armed.ts`):
  a saved preset deleted or saved over with
  changed settings, though Ctrl+Z brings it back until then, a film taken out of Recent, a video being
  saved stopped. A reset never is. The armed button stands where the pressed one stood and repeats the verb.
  It ignores a second press within 400 ms and a key held down, and Escape, blur or the pointer leaving disarms
  it.
- **A blocked control stays in its place**, dim and focusable: `aria-disabled`, its reason in its `title` and
  in the line it is described by. A press, a key or a drop it refuses says the same reason.
- **A line that comes and goes has its slot**: one Micro line (`min-h-4`) under the control it speaks of, a
  live region that is always mounted, cut with its whole text in `title`.
- **A list one picks from by typing is the palette's** (`find_list.tsx`), a list walked by the arrows is one
  Tab stop (`use_one_stop.ts`), a name typed anew in its place `controls/name_field.tsx`, a picture in a row
  `controls/still.tsx`.
- **What stays while a list scrolls**: a panel is a flex column with one scrolling part; in a card it is `sticky` under
  `--card-head-top` (a stack's stuck header), and a focused row stops under both.

## Rows

- **Nothing in a card moves when a value does.** A card's width is its columns', in rem, never its content's.
  A row is one grid (`.row`, `index.css`): the mark, the control, the reset, each cell there shown or not.
  A count has a fixed width, a category's first line always says what it is, or the state of one with no
  switch (two balanced lines in a card of one column, `--settings-head`), a text row's problem line is always
  reserved. What a change shows or hides gets its slot first.
- **A setting off its default says so where it stands** (`setting_changes.ts`, the defaults the Default
  preset's and the device's): its mark, its value and the bar between the default's notch and the value take
  `up` above the default (a switch turned on) and `down` below it (turned off), and ink (`moved`) where a
  value has no order: a colour, a shape, a text. The mark's form says it as its hue does: a point up, a point
  down, a square. The row writes where it came from before where it stands: a slider's or a choice's default,
  a switch's side ("on →"), a colour's default swatch (`RowWas`, one element, so the default and its arrow
  come and go together); a text's default is in its menu. A reset stands in the row's last cell, its group's
  head carries a hollow mark, its category's line Reset with the count. The bar counts from the preset in use
  (`docs/ux_deck.md`). Reset is one press and one step (`ResetAll`).
- **A row has one way back** (`useRowBack`): its reset, Delete, a double click and its menu's Reset go to the
  default; in Changed from a preset and on the Bench, to the preset's value; over a film, to the film's own, there once the row
  is taken over. A setting no track moves says the film's value before its own; one the film moves says
  nothing there.
- **Where the camera stands is no change of the setup** (`VIEW_KEYS`: the settings Home puts back, and Auto
  Orbit). Those rows carry their marks and their own resets; every count and every Reset leaves them out (a
  category's, a family's, a card's, Changed's and its reset of every category), as the mark beside the preset
  does. The view goes back by Home, Previous view, a row's own reset, or the one of the line under Changed's
  list, which says how many stand off and puts exactly those back, as one step of the settings. A camera
  setting taken over from a film is counted and listed.
- **A setting the scene is still preparing says so in its row** (`setting_pending.ts`): while the scene loads
  or compiles what a step asked for (`scene_loads_store.ts`), the rows of the step the hand made on a row at
  most 2.5 s before show a turning ring in the mark's place (`[data-pending]`), and a slider's title or
  another row's description says why. A named step (a preset, a reset, a paste) marks no row.
- **A setting that changes nothing as the scene stands is dim** (`setting_inert.ts`, by its spec's `gate` as
  `setting_gates.ts` reads it): its name, and on its default its value and its needle, in the third ink. It
  still takes a value, and off its default it keeps the colour of the way it moved. Its menu says what it waits
  for, in its rows' names (`waitsFor`, `deck/hosts.ts`), and goes to each; its control's description says the
  same to a screen reader (`WaitsFor`). A category's switch that stands on and draws nothing says what it waits for in
  its card's first line and its menu row's title, the row's name dim (`useTurnInert`). A row no gate holds is handed the words (`idle`): a body's field by its
  editor, what holds the hole to the pointer while the deck stands for a film, or the hole's mass where a body has its own (`useIdle`).
- **A category's switch is one thing in two places** (`turn` in `settings_categories.ts`, flipped by
  `category_turn.ts`): its card's first line and its row of the family's menu, for every category that can
  be off. It is a switch of the scene's own, or the strength that brings the effect in with the others that
  draw it (`also`), each flip one step: off takes them all to 0; on brings back those that stood (until
  another preset is applied), else its own at the entry's `on` (a list's by the scene as it stands), and sets what
  the effect cannot draw without (`with`: Sheet Light brings the sheet, Title clears Leaving). A category that is never off has none, nor
  have Playback and Grade, paused and neutral: their menu rows say so in a word.
- **A card of a body's look leads to its bodies** (`faced_bodies.tsx`): the card holds one look for every body that wears
  that face, its switch adds one or takes them away, and its first lines are those bodies, each by its name and where it
  stands, a press opening its row in Star System, the one place its place, mass and size are set. The handle on such a
  body in the scene opens the same row (`askBody`).
- **A star system is edited as its bodies** (`system_editor.tsx`, whose head gives its rules); away from there
  its list reads as their names or their count (`system_words.ts`), and its JSON is what the row's menu copies
  and pastes: a film's keyframe of it is taken too, and a text refused is told why. Over a film Restart is
  blocked, since the film's second places the bodies.
- **A setting sits with the thing it changes.** A category is one thing of the scene with one state of its
  own: a body, a light or a diagram that is on or off by itself is a category in its family
  (`SETTINGS_CATEGORY_RUNS`), never a group inside another's, so a neutron star or the camera's zoom is no
  setting of the black hole. What crosses two things goes to the one whose picture it changes (the light a
  flow leaves in the ring is the Photon Ring's). A colour stands in its effect's group beside the strength it
  colours, never in a group of colours. A group holds at most nine rows, and so does the run that opens a
  category or its Fine Tuning: a longer one is split by what its rows do.
- **A category's runs of rows are `SettingsGroup`s**: a hairline over its rows and its name as a heading, no
  frame; the heading folds the group, and the fold is kept. A group whose first row already says the name is
  `quiet`: ruled without the name. In a card of several columns the rows flow down columns that end level
  (`.pane-columns`): no row is cut between two and a group's name stays with its first row; a group that
  goes on at the top of the next column is named there again (`markContinued`). A group's rule is drawn on the first line of its box and takes no
  room, so the rows of two columns stand on one grid, and the category's own line covers the rule of a group
  that opens a column.
- **A category's rarely moved settings sit in its Fine Tuning group** (`SettingsFine` in
  `settings_section.tsx`), open under its dashed rule after the category's own settings, across every column;
  it folds as a group does. A Fine Tuning group carries the name of the group it continues, an h4 under Fine
  Tuning's h3. A knob for a number that was a constant goes there, in the category of its effect; the settings
  that set an effect stay in the category itself.
- **A rule of `index.css` that overrides an element's own utilities outweighs them** by a third attribute (two
  tie with a variant utility, which Tailwind writes later), or goes on the element as an arbitrary variant.
  It is judged by the computed style, not a screenshot.
- **A hint is one line, in the control's context menu.** The spec's `hint` fits one column (at most 42
  characters) and says what it changes in plain words, with the direction when it is not obvious ("Higher:
  shorter trails"); the full explanation goes under the same key in `setting_descriptions.ts`, which
  `describe` and the menu's Learn more load when asked, so the page's first script carries none of it. A
  card's rows carry their label and value alone: no hint lines, help icons or HELP toggle.
- **A row's menu is what is done to it** (`hint_menu.tsx`, one for the page; a click on the row's grip, a
  right-click, Shift+F10, the Menu key or a finger's long press, which leaves it open as the finger lifts):
  the control's name, its hint, what its unit counts, what its value is in kilometers or suns at the hole's mass
  (`docs/scene/life_size.md`), Learn more at the end of the name's line, off the way to the items; then, in runs, what a dim row waits for;
  Reset (while the row has a way back), Copy (the number the row shows), Paste (one step; text that is no value is
  refused), Loop (while none leads the row); the Bench's.
  A value stands there once. A row offers it through `data-hint`, the `data-hint-*` that file's head lists,
  `data-hint-unit`, `data-inert` and `data-setting-key`, and keeps the hint as a `hidden` line tied to its
  control by `aria-describedby`.
- **A slider is led round by a loop** (`knob_loops.ts`, `loop_store.ts`; not a choice, a switch or a row over a film), started and stopped
  by one press in its row (`loop_parts.tsx`). The sign beside the number under the pointer, R on the slider or Loop in its menu starts one
  from where the row stands, as its last one went, and opens the editor. While it loops the row has one number, the value now, with a choice's
  chevron, a press on which opens and closes the editor (the menu has no line for it), and before it, always in sight, the square that stops the
  loop (the axis: the head of `loop_parts.tsx`). The editor is more lines of the row
  (the head of `loop_editor.tsx`). While a hand sets either end the loop stands at that end (`holdLoop`). Stop leaves the camera where it is drawn, and
  any other setting at the loop's start. A hand that moves the camera takes what it moves from its loops (`takeFromLoops`), said, and
  Backspace brings them back. Playback's Loops row names them all, goes to each and stops them. A reset of a row, a category
  or all ends the loops of what it puts back, in one step.
- **What plays as the page opens is the viewer's** (`opening_store.ts`, the Intro card `deck/intro_card.tsx`, opened from the main menu
  and the palette): whether it plays at a load, its star, hole, ringing and words each by a switch, the words' text and
  its pace, and Play or Skip now; Play is dim, with the reason, while all it shows is off or a film is on show. Each choice off `OPENING_FIRST` has the
  mark, the reset and the undo step of any setting. `opening.ts` reads the choice every frame, so a switch acts on an opening that plays; a part left out
  stands as the page's settings have it. Kept with the browser (`opening-v1`), in no preset, link or film; the opening every visitor
  first gets is `films/opening` with `OPENING_FIRST`, its words off.
- **The title is played by one press** (`title_run_store.ts`, `title_player.tsx`): Play in its card, or Play title in the palette,
  runs the words in, lets them stand and takes them out in the ways In and Out set, over and over with Repeat on. As a loop does, a
  run lays its values over the settings and writes none; Play alone turns a title that is off on, a step of its own. With In at Lit
  by the light front the run brings its own blast. Its three lengths are the browser's own (`title-run-v1`), in no preset, link or
  film. A row that shapes one way alone is dim while neither In nor Out is set to it (`TITLE_WAYS` of `setting_inert.ts`).
- **A slider is an axis** (`slider_control.tsx`; `DESIGN.md` draws it), never a strong fill, a blend mode or
  a knob. Every value carries its unit, the spec's `unit` (one of `SETTING_UNITS`, written one way on every
  slider by `UNIT_FORMATS`: thousands set apart from 10,000 on, in scene units from 1,000; a power of ten
  with no zero past its last digit, `10^0 m`), and is spoken through `aria-valuetext`. A unit whose sign
  does not say itself (r, rs, u, /f, EV, c, em, a caret's power) is said in words in the row's tip and
  its menu (`unitNote`).
- **Life's measure has a line of its own where it is what the rows are for**: under Black Hole Mass the scene's (the shadow's
  radius, what a second here is), under a body's own rows that body's. One Micro line always there (a body's two), its whole
  text in `title`; every other row says its value's in its menu alone.
- **A range of many powers of ten gives each the same room** (`curve: 'log'`, a mass in suns), and the hand sets three figures.
- **A drag carries the value from where it stands**, anywhere on its axis, a
  tenth as far with Shift; the default and zero hold it until Shift. On the focused slider an
  arrow moves a hundredth of the range and Page Up or Page Down a tenth, a step at least (`keyed`), with Shift
  one step and ten; Home and End go to the ends; Delete or Backspace puts the row back, as a double click on the axis
  does beside its number and its loop's parts.
- **A click on the number types it**, as Enter or a digit on the focused slider does. The field reads a
  value as its row writes it (`setting_entry.ts`: its unit or none, a word the row shows, `2e14` for a power
  of ten); a number past an end is taken as the end, and the scene says so. Enter or leaving takes it,
  Escape drops it, the arrows step it; on Enter, text that is no value keeps the field open, edged in
  `destructive`, and the row says its range where its name stands ("Type {min} to {max}", `role="alert"`).
- **A choice is a list and a two-state number a switch** (`setting_slider.tsx`): a spec with `options` names
  the option chosen and opens them all; one of the unit `switch` is the row's switch. The whole row presses it.
- **The wheel turns the slider in focus** under the pointer, any with Shift or Alt; a scroll under way goes on
  past it. A finger moves one only after a sideways slop, and a touch that lands on a scroll does nothing.
