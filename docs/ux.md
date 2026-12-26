# UX: the deck's rules

CLAUDE.md's "UX" says how a UI change is judged; here are the rules the deck keeps, by what a change touches.
`PRODUCT.md` says who it is for, `DESIGN.md` what it looks like and why.

- **Everything is opened from one bar** along the top of the scene (`deck/bar.tsx`), a Tab stop to each: the
  palette, the families of categories as a menu bar, the preset in use, and a toolbar of what is no category:
  undo, redo, Changed, the Bench, the films, the sheet of controls, full screen, the deck's menu. The arrows
  move along a run and down a menu, Home and End go to its ends, a letter to a menu's next item of that
  letter; the pointer moving along the bar with a menu open opens the next, and from inside a menu the
  arrows left and right go into the next one, on its first row. A family's menu lists its
  categories, each one arrow stop, with a mark while its card stands, its changed count and, where it can
  be off, its switch, which Space flips; a category that draws nothing is in the second ink.
- **The bar names the preset in use** (`PresetInUse`) between the families and the tools, with "· changed"
  once the setup differs from it (`changedFrom`, the test of the preset's own row in its card too); a press
  opens Presets. It leaves once the bar is folded to its marks: the Presets row of the menu says it at
  every width (`PresetWord`). The frame rate stands before it only while FPS Counter is on, no place kept
  for it. Under 768 px the bar has neither.
- **The bar folds by what it measures** (`useFold`), no width written down: first the tools lose their
  names, then the families become one list behind one button and the names come back, then they go again. Under 768 px a tool is its sign with its count
  on the corner, and undo, redo and the sheet leave the bar for the deck's menu. With a film on show and its
  panel open the bar is its right end alone.
- **A control drawn as a mark says its name** (`deck/tips.tsx`, one element for the page): the bar's tools, a
  card's head buttons and the cluster's show their name and `title` beside them while they hold the
  keyboard's focus, and for a moment after a finger's long press, which then presses nothing. A menu's item
  shows its beside the menu, never over an item, and a button whose menu stands open shows none.
- **A category is a card** (`deck/card.tsx`), and so are Changed and the Bench. A card is as wide as its
  columns of rows (`COLUMN_REM`) and as tall as what it holds, up to the window: it never stands half empty.
  Opened from the bar it is a peek under what opened it, clear of the stacks, which the next one replaces.
  Kept by its pin it joins the stack along the nearer edge (the other, where a floating card covers the
  nearer), one under another, the others rolled up where it would not stand whole; taken out by its header
  or its menu it floats where it was put. Both outlast a reload (`workspace_store.ts`), and a stored card or
  fold of a category that has gone into another opens as that one's (`STANDS_NOW`). A kept card rolls up to its
  header, which says its count then alone: open, its first line does, and the bar the Bench's. Under 768 px one
  card shows, a sheet along the bottom at one of the three heights its header sets.
- **A list has a peek of its own**, so a setting picked in Changed or the Bench is shown in its card with
  the list still there. A peek takes the focus as it opens; Escape puts away the one that holds the focus,
  else the one opened last, and the focus it held returns to what opened it, or held the focus as it
  opened, else to the scene (the sheet of controls and the scene's menu the same), never to the page's start.
- **A card is placed and sized by the pointer and by the keys.** A drag of the header draws the column at
  each edge and a line where the card would stand; Escape takes it back. The header's handle is the
  keyboard's hold: the arrows move a floating card 16 px (1 with Shift), a docked one along its stack. The
  header's menu docks and floats it, and sets a floating card's columns and height; a drag of the right
  edge sets the columns too, of the foot the height. A floating category left alone has as many columns as keep it short.
- **A card that floats keeps clear of the hole, the stacks and the kept cards.** The frame's middle is the
  hole's, 0.11 of the window's shorter side to each side (`CLEAR_SHARE`): a peek that would lie across it
  stands beside it (`besideMiddle`), and a category left alone takes no more columns than fit the side it
  stands on, between the middle and the stack there (`aside`), and scrolls. A peek stands inside what the
  stacks leave free; where a kept card floats in its place, or the peek opened before it stands there, it
  takes the free place nearest (`spot`), and with none stays under its opener.
- **The floating cards share one layer**, in the order they were last pressed, inside what the stacks leave
  free. One asked to float takes the nearest place free of the others and of the frame's middle
  (`clearOf`); one a new stack or a narrower window pushes onto another takes such a place, or joins the
  stack it is nearer (`settle`).
- **Opening a card builds nothing.** Every category is built once, with the page, into an element of its own
  (`deck/hosts.ts`) that a card takes in and gives back; the lists (Changed, the Bench) build the few rows
  they show; the sheet of controls is a chunk of its own.
- **The palette finds a setting, a category, a preset or a command by what is typed** (`/` from anywhere;
  pressed inside it, `/` picks its words to type over): the categories' names, every setting's name, group,
  category and hint, read off the rows themselves (a block of rows, `SettingsBlock`, says its own), the
  presets' names and what they show, the deck's commands (`deck/commands.ts`). A word of five letters or
  more is forgiven one slip after its first letter, in a name and in where a setting lives; of settings that
  answer alike, one already moved comes first and one of a category that draws nothing last. A setting's
  line says its value, with the sign of the way it stands off its default, and where it lives; a command's
  its key; 50 lines show, then how many more. The arrows and Enter take one: a category opens its card, a
  setting is shown in its card with its groups unfolded, its row outlined for a moment and the focus on its
  control; a preset is applied, a command done.
- **The page's parts are named** (`app.tsx`): the scene is `main` under the one h1, the bar the banner, and
  the first Tab offers the way past the scene to the palette. A card's name is an h2, a group's an h3.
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
  a switch's side ("on →"), a colour's default swatch (`RowWas`); a text's default is in its menu. A reset
  stands in the row's last cell, its group's head carries a hollow mark, its category's line Reset with the
  count, its family's name and its row of the menu the count. Reset is one press and one step, said over the
  scene with the key that takes it back (`ResetAll`). The Changed card lists every such row under its
  category's name and the marks' legend, and keeps a row it listed, back on its default or not, until it is
  closed, so a reset takes no row from under the pointer.
- **Where the camera stands is no change of the setup** (`VIEW_KEYS`: the settings Home puts back, and Auto
  Orbit). Those rows carry their marks and their own resets; every count and every Reset leaves them out (a
  category's, a family's, a card's, Changed's and its reset of every category), as "changed" beside the
  preset does. The view goes back by Home, Previous view or a row's own reset, and the Changed card says how
  many stand off in one line under its list.
- **A setting the scene is still preparing says so in its row** (`setting_pending.ts`): while the scene loads
  or compiles what a step asked for (`scene_loads_store.ts`), the rows of the step the hand made on a row at
  most 2.5 s before show a turning ring in the mark's place (`[data-pending]`), and a slider's title or
  another row's description says why. A named step (a preset, a reset, a paste) marks no row.
- **A setting that changes nothing as the scene stands is dim** (`setting_inert.ts`, by its spec's `gate` as
  `setting_gates.ts` reads it): its name, and on its default its value and its needle, in the third ink. It
  still takes a value, and off its default it keeps the colour of the way it moved. Its menu says what it waits
  for, in its rows' names (`waitsFor`, `deck/hosts.ts`), and goes to each; its control's description says the
  same to a screen reader (`WaitsFor`).
- **A category's switch is one thing in two places** (`turn` in `settings_categories.ts`, flipped by
  `category_turn.ts`): its card's first line and its row of the family's menu, for every category that can
  be off. It is a switch of the scene's own, or the strength that brings the effect in with the others that
  draw it (`also`), each flip one step: off takes them all to 0; on brings back those that stood (until
  another preset is applied), else its own at the entry's `on`, and sets what the effect cannot draw without
  (`with`: Sheet Light brings the sheet, Title clears Leaving). A category that is never off has none, nor
  have Playback and Grade, paused and neutral: their menu rows say so in a word.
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
- **The Bench is the user's own card** (`deck/bench.tsx`): the settings kept at hand, each its category's row
  under its full name, in the user's order. A row comes by a drag of its grip, which takes its mark's place
  while the pointer is on the row or the focus in it, onto the Bench or its button in the bar
  (`SETTING_DRAG_TYPE`), and moves by a drag inside it. Every drag has its twin in the row's menu: Add to the
  Bench, Move up, Move down, Show in its category, Take off the Bench.
  The deck's menu, which holds only what can be done as the deck stands, empties the Bench or closes
  every card, and puts back what either took or Load file laid over.
- **Every preset has a Bench of its own** (`startBenches`), its name after the card's title: a preset saved
  takes the one that stands, an empty one offers the last touched. Save file and Copy carry it, a link does not.
- **A rule of `index.css` that overrides an element's own utilities outweighs them** by a third attribute (two
  tie with a variant utility, which Tailwind writes later), or goes on the element as an arbitrary variant.
  It is judged by the computed style, not a screenshot.
- **A hint is one line, in the control's context menu.** The spec's `hint` fits one column (at most 42
  characters) and says what it changes in plain words, with the direction when it is not obvious ("Higher:
  shorter trails"); the full explanation goes under the same key in `setting_descriptions.ts`, which
  `describe` and the menu's More about it load when asked, so the page's first script carries none of it. A
  card's rows carry their label and value alone: no hint lines, help icons or HELP toggle.
- **A row's menu is what is done to it** (`hint_menu.tsx`, one for the page; a click on the row's grip, a
  right-click, Shift+F10, the Menu key or a finger's long press, which leaves it open as the finger lifts):
  the control's name, its hint, its default and, off it, its value, and what its unit counts; then Reset
  while it is off its default, Copy, Paste (one step; text that is no value is refused), the Bench's items
  and More about it. A row offers it through `data-hint`, the `data-hint-*` that file's head lists,
  `data-hint-unit`, `data-inert` and `data-setting-key`, and keeps the hint as a `hidden` line tied to its
  control by `aria-describedby`.
- **Every step on the settings is taken back and put again** (`setting_history.ts`): Ctrl+Z, and
  Ctrl+Shift+Z or Ctrl+Y; the bar's two buttons (under 768 px the deck's menu) name the step. A step is one move of the
  hand, read off the store, whatever moved the setting: writes of one kind under one press, or closer than
  800 ms, are one (the camera's settings are a kind, the hole's place another, any other setting its own),
  and what sets many at once is one named step (`recordAs`: a preset, a reset, a paste, a setup loaded). 200
  are kept, until the page reloads. A film's writes are no step, nor any before the opening hands the scene
  over; a text field keeps its own undo, the films panel its timeline's. Where the hand on the scene puts
  the camera is a step of the view's own history (`byHand`; `docs/ux_scene.md`), none of these.
- **The preset in use is one key away** (`compare`): `\` shows the setup as that preset was saved, from
  where the camera stands, and again the user's; a chip in the preset's place in the bar says so meanwhile.
  It is no step and loses nothing: a look round goes on through it, a setting moved meanwhile is moved on
  the user's own setup, which comes back under it, and a step taken back, a preset applied or saved, a
  reset, a paste, a link and a file are the user's own setup's too (`ownSettings`).
- **H puts the deck away**, the picture judged with nothing over it: the way back shows for a moment, then
  under the pointer or the focus alone, and H or Escape brings the deck back.
- **The sheet of controls** (`controls_sheet.tsx`; `?`, the bar, the deck's menu) lists what the mouse, a
  finger and the keys do (`controls_help.ts`) over the hand's own settings, kept with the deck (`Hand`,
  `workspace_store.ts`), Single-key Shortcuts among them: off, `/`, `?`, H and `\` do nothing.
- **A preset says what it shows, and a setup is passed on** (`preset_control.tsx`, `setup_share.ts`). Under
  the card's first line, which keeps no reset, a strip that stays as the list scrolls shows the preset under
  the pointer or the focus, else the one in use: its still (`public/presets/<id>.webp`, `docs/settings.md`;
  a saved one has none) beside its name and what it shows. Then, over the list: Save as; Copy link, which
  carries what stands off the defaults after the address's `#` and, opened or put into the standing page's
  address, lays it over the page's own settings as one step; Save file, the same with the saved presets;
  Load file, one step, its presets joining the saved. A saved preset's row copies it as such a file's text.
- **A film's timeline is a dock under its player** (`film_timeline.tsx`), opened and closed by the transport's
  Timeline button, which shows it open, or by T: a lane to each thing the film moves, named as its setting,
  with its value at the playhead and its keys at their seconds. A picked key shows its second, its value and
  its way of arriving in the dock's header, in the control its kind takes. The keyboard does what a pointer
  does to a key: the arrows move it a frame (ten with Shift), Delete takes it out, Enter goes to its second,
  Ctrl+Z takes the last change back. What is wrong with a change is one line in the header, in the planner's
  words. The film's Simulation row hands the deck to the film: the whole bar with the film's name and the way
  back, the cards over the film, its stage under the bar and between the stacks (`--stage-left`,
  `--stage-top`, `--dock-right`).
- **A slider is an axis** (`slider_control.tsx`; `DESIGN.md` draws it), never a strong fill, a blend mode or
  a knob. Every value carries its unit, the spec's `unit` (one of `SETTING_UNITS`, written one way on every
  slider by `UNIT_FORMATS`: thousands set apart from 10,000 on, in scene units from 1,000; a power of ten
  with no zero past its last digit, `10^0 m`), and is spoken through `aria-valuetext`. A unit whose sign
  does not say itself (r, rs, u, /f, ×, EV, c, em, a caret's power) is said in words in the row's tip and
  its menu (`unitNote`).
- **A drag carries the value from where it stands**, anywhere on its axis, never to where the press landed,
  a tenth as far with Shift; a range that crosses zero holds on to zero until Shift. On the focused slider
  an arrow moves a hundredth of the range and Page Up or Page Down a tenth, a step at least (`keyed`), with
  Shift one step and ten; Home and End go to the ends; Delete or Backspace puts the default back, as a
  double click on the axis beside its number does, said over the scene with the key that takes it back.
- **A click on the number types it**, as Enter or a digit on the focused slider does. The field reads a
  value as its row writes it (`setting_entry.ts`: its unit or none, a word the row shows, `2e14` for a power
  of ten); a number past an end is taken as the end, and the scene says so. Enter or leaving takes it,
  Escape drops it, the arrows step it; on Enter, text that is no value keeps the field open, edged in
  `danger`, and the row says its range where its name stands ("Type {min} to {max}", `role="alert"`).
- **A choice is a list and a two-state number a switch** (`setting_slider.tsx`): a spec with `options` names
  the option chosen and opens them all; one of the unit `switch` is the row's switch.
- **How the scene is worked by hand, and what is drawn over it, is `docs/ux_scene.md`.**
- **The wheel turns the slider in focus** under the pointer, any with Shift or Alt; a scroll under way goes on
  past it. A finger moves one only after a sideways slop, and a touch that lands on a scroll does nothing.
