# UX: the deck's rules

CLAUDE.md's "UX" says how a UI change is judged; here are the rules the deck keeps, by what a change touches.
`PRODUCT.md` says who it is for, `DESIGN.md` what it looks like and why.

- **Everything is opened from one bar** along the top of the scene (`deck/bar.tsx`): the palette at its left,
  the families of categories as menus, and at its right what is not a category: Changed, the Bench, the
  films, full screen. A family's menu lists its categories, each with its changed count and, where it has
  one, its switch; a category that draws nothing is dim, and nothing else dims one. The pointer moving along
  the bar with a menu open opens the next, and the arrows move along the bar and down a menu. Under 1024 px
  the families are one list behind one button. With a film on show and its panel open the bar is its right
  end alone.
- **A category is a card** (`deck/card.tsx`), and so are Changed and the Bench. A card is as wide as its
  columns of rows (`COLUMN_REM`) and as tall as what it holds, up to the window: it never stands half empty.
  Opened from the bar it is a peek under the bar, clear of the stacks, which the next one opened replaces
  and Escape puts away. Kept (its pin, or a drag of its header), it floats where it was put or stands in the
  stack along the left or the right edge, one under another, and outlasts a reload (`workspace_store.ts`).
  A drag of the header draws the column at each edge and a line at the place the card would take; the
  header's menu docks, floats and sets the columns for the keyboard and a finger. A kept card rolls up to its
  header. A floating category has as many columns as keep it short, or the number its menu sets. Under
  768 px one card shows, as a sheet along the bottom.
- **Opening a card builds nothing.** Every category is built once, with the page, into an element of its own
  (`deck/hosts.ts`) that a card takes in and gives back; the lists (Changed, the Bench) build the few rows
  they show.
- **The palette finds a setting or a category by what is typed** (`/` from anywhere): the names of the
  categories, and every setting's name, group, category and hint, read off the rows themselves; a setting
  that is a block of rows (`SettingsBlock`, the particles' colours) says its own. The arrows and Enter take
  one: a category opens its card, a setting is shown in its card with its groups unfolded and the focus on
  its control, so the arrows move it at once.
- **Nothing in a card moves when a value does.** A card's width is its columns', in rem, never its content's.
  A row is one grid (`.row`, `index.css`): the mark, the control, the reset, each cell there whether or not it
  shows anything. A count has a fixed width, a category's first line always says what it is or how to bring it
  back, a text row's problem line is always reserved. What a change shows or hides gets its slot first.
- **A setting off its default says so where it stands** (`setting_changes.ts`, the defaults the Default
  preset's and the device's): its mark, its value and the bar between the default's notch and the value take
  `up` above the default (a switch turned on) and `down` below it (turned off), the scene's own tints for
  light coming and going, and ink (`moved`) where a value has no order: a colour, a shape, a text. The mark's
  form says it as its hue does: a point up, a point down, a square. A reset stands in the row's last cell,
  its group's head carries a hollow mark (something inside moved), its category's line Reset with the count
  (a second press confirms), its family's name and its row of the menu the count. The Changed card lists every
  such row under its category's name and keeps a row it listed, back on its default or not, until the card is
  closed, so a reset takes no row from under the pointer.
- **A setting that changes nothing as the scene stands is dim** (`setting_inert.ts`, by its spec's `gate` and
  `mode` as `setting_gates.ts` reads them): its name, and on its default its value and its needle, in the
  third ink, as a category that draws nothing is in its menu. It still takes a value, and off its default it
  keeps the colour of the way it moved. Its menu says what it waits for, in its rows' names, and goes to each.
- **A setting sits with the thing it changes.** A category is one thing of the scene with one state of its
  own: a body, a light or a diagram that is on or off by itself is a category in its family
  (`SETTINGS_CATEGORY_RUNS`), never a group inside another's, so a neutron star or the camera's zoom is no
  setting of the black hole. What crosses two things goes to the one whose picture it changes (the light a
  flow leaves in the ring is the Photon Ring's). A colour stands in its effect's group beside the strength it
  colours, never in a group of colours. A group holds at most nine rows, and so does the run that opens a
  category or its Fine Tuning: a longer one is split by what its rows do.
- **A category's runs of rows are `SettingsGroup`s**: a hairline over its rows and its name as a heading, no
  frame; the heading folds the group, and the fold is kept. A group whose first row already says the name is
  `quiet`: ruled without the name. In a card of several columns the groups flow down the columns, none cut
  across two; a group's rule is drawn on the first line of its box and takes no room, so the rows of two
  columns stand on one grid, and the category's own line covers the rule of a group that opens a column.
- **A category's rarely moved settings sit in its Fine Tuning group** (`SettingsFine` in
  `settings_section.tsx`), open under its dashed rule after the category's own settings, across every column;
  it folds as a group does. A Fine Tuning group carries the name of the group it continues, an h5 under Fine
  Tuning's h4. A knob for a number that was a constant goes there, in the category of its effect; the settings
  that set an effect stay in the category itself.
- **The Bench is the user's own card** (`deck/bench.tsx`): the settings pinned for the task at hand, each the
  row of its category under its full name, in the order the user gives them. A row is pinned by a drag of its
  grip, which takes its mark's place while the pointer is on the row, onto the Bench or its button in the bar
  (`SETTING_DRAG_TYPE`), and moved by a drag inside the Bench. Every drag has its twin in the row's menu: Pin
  to the Bench, Move up, Move down, Show in its category, Unpin.
- **A rule of `index.css` that overrides an element's own utilities outweighs them** by a third attribute (two
  tie with a variant utility such as `data-[group-named]:pt-3`, which Tailwind writes later), or goes on the
  element as an arbitrary variant. It is judged by the computed style, not a screenshot.
- **A hint is one line, in the control's context menu.** The spec's `hint` fits one column (at most 42
  characters) and says what it changes in plain words, with the direction when it is not obvious ("Higher:
  shorter trails"); the full explanation goes under the same key in `setting_descriptions.ts`, which only
  `describe` loads, so the page's first script carries none of it. The menu (`hint_menu.tsx`, one for the
  page) opens on a right-click, Shift+F10, the Menu key or a long press, with the control's name, its hint,
  a reset where it has a default, and the Bench's items; a row offers it through `data-hint`,
  `data-hint-label`, `data-hint-reset`, `data-inert` and `data-setting-key`, and keeps the same text as an `sr-only` line
  tied to its control by `aria-describedby`. A card's rows carry their label and value alone: no hint lines,
  help icons or HELP toggle.
- **A film's timeline is a dock under its player** (`film_timeline.tsx`), opened and closed by the transport's
  Timeline button, which shows it open, or by T: a lane to each thing the film moves, named as its setting,
  with its value at the playhead and its keys at their seconds. A picked key shows its second, its value and
  its way of arriving in the dock's header, in the control its kind takes. The keyboard does what a pointer
  does to a key: the arrows move it a frame (ten with Shift), Delete takes it out, Enter goes to its second,
  Ctrl+Z takes the last change back. What is wrong with a change is one line in the header, in the planner's
  words. The film's Simulation row hands the deck to the film: the whole bar with the film's name and the way
  back, the cards over the film, its stage under the bar and between the stacks (`--stage-left`,
  `--stage-top`, `--dock-right`). The time a film shows, the playhead and the seek bar's fill, is the one
  amber of the page.
- **A slider is an axis** (`slider_control.tsx`): a hairline with ticks at its round values, a notch at its
  default and a needle at its value, its name and value on a quiet tint that ends at the needle, never a
  strong fill, a blend mode or a knob. Every value carries its unit, the spec's `unit` (one of
  `SETTING_UNITS`, written one way on every slider by `UNIT_FORMATS`), and is spoken through `aria-valuetext`.
- **What the pointer does to the camera, the keyboard does too.** The scene is a Tab stop with a visible focus
  edge; while it has the focus, the keys move the camera through the sliders' own ranges and names
  (`camera_keys.ts`), a status line beside the canvas tells a screen reader where the camera is, and the hints
  at the bottom show the keys. A new way to move the camera or the hole with the pointer gets its key there.
- **Each gesture has its key**: the arrows circle the 3D camera or pan the camera at rest, plus and minus zoom,
  I J K L slide the view, Home puts the camera back; W A S D move the hole (both by the keys' places, whatever
  the layout), the square brackets size it, Enter or Space switches it as a click does, C centres it as a
  double click does, Page Down and Page Up change the speed, the Menu key opens the scene's menu, Escape takes
  back a drag. Shift makes a step finer.
- **A gesture on the scene is the canvas's own** (`particle_canvas.tsx`): Pointer Events on the canvas alone,
  the pointer captured from its press to its lift, so a press, a lift or a wheel on the UI never acts on the
  scene, and a drag that leaves the canvas still ends on it. Nothing acts before the scene is drawn and the
  opening hands it over. A press is a click or a tap until it moves 4 CSS pixels (a finger 10); past that it
  is a drag, and its lift clicks nothing. Two clicks or taps within 400 ms and 24 px are a double. Escape, a
  `pointercancel` or a lost capture take a drag back: the hole heads back where it was, the camera goes back.
- **Each button of the mouse has its drag and its click.** The left: a drag circles the 3D camera, and with
  3D off slides a picture that is zoomed in; a click sets a following hole down, or picks up the anchored
  hole it is on, and beside an anchored hole moves nothing, so a stray click never sends the hole across the
  scene. The right and the middle, and the left with Shift: a drag slides the view. Not dragged, the right
  opens the scene's menu and the middle puts the camera back. No button opens the browser's menu or its
  scroll.
- **A slide of the view keeps what is under the pointer under it**: the 3D camera moves across its own axes
  (Move Right, Move Up), a radius to as many pixels as the hole's shadow is drawn in; the camera at rest pans
  over the picture it has zoomed into (Pan X, Pan Y), as far as the frame lets it, and the whole picture has
  nowhere to slide, which the hints' place says.
- **The scene has a menu of its own** (`scene_menu.tsx`), which a right-click, the Menu key or a finger's long
  press opens, in the look of a row's menu: on the hole, what is done to the hole (follow or anchor, centre,
  its card); elsewhere, the hole put at that point, the view reset, 3D View and the motion switched, the
  camera's card. An item names the key that does the same. A press on the scene with the menu open closes it
  and does nothing else.
- **The hole is grabbed where it is drawn** (`scene.seeHole`), at every pose of the camera, in 2D and 3D: a
  mouse or pen picks up an anchored hole within 1.5 shadow radii (24 px at least), a finger a hole either way
  within 2.2 (48 px). A drag carries it in its own plane, the scene's plane at its depth, under the pointer
  (`scene.headHoleFor`); seen nearly edge on, the plane's horizon is as far as it goes. The mouse drops it
  anchored; a finger leaves it following or anchored as it was. A following hole follows the mouse over the
  canvas alone, never over the UI.
- **Cursors and words say what a gesture will do**: grab over a hole the mouse can pick up, grabbing while it
  or the camera is carried, the arrow elsewhere, since a drag does something everywhere. Resting on the hole,
  the hints say what it does; carrying it, how to drop it or take it back; otherwise the gestures not tried
  yet, five at once. The viewer's own switch of the hole (a click, Enter, a double click, C) is confirmed for
  2 s in the hints' place by a filled or a hollow dot; a preset, saved settings, a film or a card switch it
  with no word.
- **A value the hand moves that the picture shows as no number is said where the hints stand**, its name and
  the number as its slider writes it, for as long as the hand moves it: the zoom, the speed, the hole's size.
- **Home is the camera of the preset in use** (`cameraHome`, `preset_store.ts`): the preset the settings
  started from, so the view a scene of the presets was made with is what a reset comes back to, by the Home
  key, the middle button's click, the scene's menu and Reset view at the scene's foot
  (`interaction_hints.tsx`), which is there only while the camera is away and says the zoom while it is
  zoomed in.
- **The wheel over the scene zooms the camera toward the pointer**, by e^(-pixels / 450), a quarter more a
  notch, eased frame by frame under Cut at Zoom's jump so the trails streak and are not cut
  (`camera_hand.ts`). The point of the picture under the pointer stays under it (Pan X and Pan Y follow), as
  far as the frame lets it. A trackpad's pinch is the same zoom, by e^(-pixels / 300), and two fingers on the
  scene zoom about the point between them and carry it.
- **With Shift the wheel changes the speed, with Alt the hole's size**, and the page behind never scrolls or
  zooms by it; the canvas takes no touch of the browser's either (`touch-action: none`). Over the deck the
  wheel is theirs. What the hand writes is finer than a slider's step (a tenth of a degree, a thousandth of
  the zoom and of a radius), so a drag turns and slides evenly; a key moves by the slider's step.
- **What the scene waits for is one line where the hints stand** (`scene_waits.tsx`), in their look after the page's
  turning ring (`Spinner`): a new wait joins its store (`scene_loads_store.ts`) and gets no corner, box or font of
  its own; the hints leave before it comes and come back after it has faded.
- **Scrolling never changes a value**: the wheel moves a slider only while it has the focus or with Shift or
  Alt; a finger moves it only after a sideways slop or with a short tap, and a touch that lands while the
  card scrolls moves nothing.
