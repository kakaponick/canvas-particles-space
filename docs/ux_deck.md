# UX: the bar, the cards and the palette

What the deck's bar, a card as a whole and the palette keep, read before a change to one of them, after
`docs/ux.md`, which holds the patterns and the rows.

- **Everything is opened from one bar** along the top of the scene (`deck/bar.tsx`), a Tab stop to each: the
  preset in use, the palette, the families of categories as a menu bar, and a toolbar of what is no category, a
  rule between its purposes alone: undo, redo, Changed and the Bench; the films; full screen and the main menu. The arrows
  move along a run and down a menu, Home and End go to its ends, a letter to a menu's next item of that
  letter, and no letter goes past an open menu to the page's keys. With a menu open the next opens once the pointer
  rests on its name (`REST_MS`, begun anew by a move down): the straight way to a switch crosses it. From inside a
  menu the arrows left and right go into the next one, on its first row, and a menu closes as the focus leaves it. A
  family's menu lists its categories, each one arrow stop, its changed
  count and, where it can be off, its switch, which Space flips; a category that draws nothing is in the second ink. A row with no
  switch is one button from end to end. A standing card has no sign there: a press brings it forth, as it opens one that does not stand. A long
  family's rows stand in groups, a rule over the first of each (`apart`).
- **The bar begins with the scene's name** (`PresetInUse`), its preset's, in a slot no name widens, with a small
  square after it once the setup differs from it (`changedFrom`, the test of the preset's own row in its card
  too); a press opens Presets under it, the next puts them away. While the preset is compared the slot says so, the
  same button, so the focus stays. With a film on show the slot is the film's, as wide: the arrow back to the
  scene, then the film's name, which opens and closes the films (`FilmOnShow`); Undo is the film's then. Under 48rem the arrow
  stands alone in the place of full screen, which the player has, and the Presets row of the menu says the name, in a word (`PresetWord`). The frame rate stands
  before the tools while FPS Counter is on, and not under 48rem.
- **The bar counts from the scene it names** (`changesFrom`): Changed, the families and their rows count what differs
  from the preset in use, or from the film on show, so the counts agree with the mark after the name; a
  title says what the preset itself sets. A row's mark and a category card's
  Reset with its count measure from the default.
- **An open menu's button is inverse, a standing card's is lit and underlined**: a card stands for hours beside a
  dark picture. A button that opens a card closes it by the next press, and a docked card comes back to
  its place in the stack by the one after (`toggle`); the card's own close forgets the place. A kept card asked for by
  a menu or the palette is brought into its stack's sight, with the focus.
- **The bar folds by what it measures** (`useFold`), no width written down: first the tools lose their names,
  then the families become one list behind one button and the names come back, then they go again. A tool with
  no name is its sign with its count on the corner. Under 48rem undo and redo leave the bar for the
  main menu, the families are one list, and the palette's field covers the bar while it holds the focus. Over a film the bar is whole.
- **Menus under a pointer** (`use_menu.ts`, for every menu of the page): the main button's press that puts a menu away works nothing under
  it, its click and a double click made of it too, but where it goes to another menu or along the bar; a right click on another row opens
  that row's menu at once, and one on a menu brings up no browser's. A menu stands under its point, over it, or beside it, never on it. One
  a pointer opened lights no item, one the keyboard opened its first. A list goes as its card scrolls its button away. The row a menu is open
  on is marked, and its explanation takes the room left under the menu, which stays where it is. Whatever has a menu of its own opens it by
  a right click and by a button in sight: a row by its grip, a card by its header, a preset by its row, a keyframe and a lane on the timeline.
  A target is 24 px at least each way, and what a drag does a plain click does too.
- **A family the pointer's rest opened stays at the first click on its name**, the click that was on its way to open it.
- **A control drawn as a mark says its name** (`deck/tips.tsx`, one element for the page): the bar's tools, a
  card's head buttons, a preset row's and the cluster's show their name and `title` beside them while they
  hold the keyboard's focus, and for a moment after a finger's long press, which then presses nothing, where the tip has room. A tip is
  read again as its control's words change. A
  menu's item shows its beside the menu, never over an item, and a button whose menu stands open shows none.
- **A category is a card** (`deck/card.tsx`), and so are Changed, the Bench and the controls. A card is as wide as its
  columns of rows (`COLUMN_REM`) and as tall as what it holds, up to the window: it never stands half empty.
  Opened from the bar it is a peek under what opened it, clear of the stacks, which the next one replaces.
  Kept by its pin it joins the stack along the nearer edge (the other, where a floating card covers the
  nearer), one under another, the others rolled up where it would not stand whole; taken out by its header
  or its menu it floats where it was put. Both outlast a reload (`workspace_store.ts`), and a stored card or
  fold of a category that has gone into another opens as that one's (`STANDS_NOW`). A kept card rolls up to its
  header, which a press unrolls and which says its count then alone: open, its first line does, and the bar the Bench's. Under 48rem one
  card shows, a sheet along the bottom at one of the three heights its header sets.
- **A list has a peek of its own**, so a setting picked in Changed or the Bench is shown in its card with the
  list still there. A peek takes the focus as it opens, but the card of controls asked for by `?` or on the
  scene, which leaves it there, so the key just read works; Escape puts away the one that holds the focus,
  else the one opened last, and the focus it held returns to what opened it, or held the focus as it opened,
  else to the scene (the scene's menu the same), never to the page's start.
- **A card is placed and sized by the pointer and by the keys.** A drag of the header draws the column at
  each edge and a line where the card would stand; Escape or the right button takes it back, as they do any
  drag of the panels (`drag_cancel.ts`). The header's handle is the
  keyboard's hold: the arrows move a floating card 16 px (1 with Shift), a docked one along its stack. The
  header's menu (its button, or a right click on the header) docks and floats it, moves a docked one up and down, and sets a floating
  card's columns and height; in a stack the header stays in sight as its rows scroll, a carried card leaves its room, a rolled one keeps its header under the pointer, and a docked card or a peek leaves its place past
  24 px alone; a drag of the right
  edge sets the columns too, of the foot the height. A floating category left alone has as many columns as keep it short.
- **A card that floats keeps clear of the hole, the stacks and the kept cards.** The frame's middle is the
  hole's, 0.11 of the window's shorter side to each side (`CLEAR_SHARE`): a peek that would lie across it
  stands beside it (`besideMiddle`), and a category left alone takes no more columns than fit the side it
  stands on, between the middle and the stack there (`aside`), and scrolls. A peek stands inside what the
  stacks leave free; where a kept card floats in its place, or the peek opened before it stands there, it
  takes the free place nearest (`spot`), and with none stays under its opener. Over a film a card ends above
  the transport, and so above the timeline (`--dock-foot`).
- **The floating cards share one layer**, in the order they were last pressed, inside what the stacks leave
  free. One asked to float takes the nearest place free of the others and of the frame's middle
  (`clearOf`); one a new stack or a narrower window pushes onto another takes such a place, or joins the
  stack it is nearer (`settle`).
- **Opening a card builds nothing.** Every category is built once, with the page, into an element of its own
  (`deck/hosts.ts`) that a card takes in and gives back; the lists (Changed, the Bench) build the few rows
  they show; the list of controls is a chunk of its own.
- **The palette finds a setting, a category, a preset or a command by what is typed** (`/` from anywhere;
  pressed inside it, `/` picks its words to type over): the categories' names, every setting's name, group,
  category and hint and the other words people ask for it by (`OTHER_WORDS`), read off the rows themselves (a block of rows, `SettingsBlock`, says its own), the
  presets' names and what they show, the deck's commands (`deck/commands.ts`). A word of five letters or more
  is forgiven one slip after its first letter, in a name and in where a setting lives; of settings that answer
  alike, one already moved comes first and one of a category that draws nothing last. Before a word is typed the
  field lists the settings the hand moved last (`movedLast`), asked for by a press, `/` or the arrow down: never by
  the focus alone, which comes back to the field as a card closes. Left by Escape or by a line that moves the focus
  nowhere, the field gives it back to what held it. A setting's line says
  its value, with the sign of the way it stands off its default, and where it lives; a command's its key; 50
  lines show, then how many more: 16 with the letter, the rest once the hand pauses. The arrows and Enter take one, and every word typed is underlined where it
  first stands in its name: a category opens its card, a setting is shown in its card with its groups
  unfolded, its row outlined for a moment and the focus on its control; a preset is applied, a command done.
- **The page's parts are named** (`app.tsx`): the scene is `main` under the one h1, the bar the banner, and
  the first Tab offers the way past the scene to the palette. A card's name is an h2, a group's an h3.
- **Escape leads to the main menu** (`main_menu.tsx`, `main_menu_store.ts`): it closes what is open first (a menu, a drag, a peek, a deck put
  away comes back), and with nothing to close opens the menu, in the middle over the dimmed scene, which goes on under it. The
  bar's last button opens the same one. Over a film Escape is the player's. The menu holds what is done to the whole scene and to the page itself, and
  nothing the bar has a button for; an item keeps its place, dim with its reason while it has nothing to do, and the keys it shows
  work in it. **An act has one name everywhere**, the menu, a card's button, the palette (`commands.ts`), the scene's menu and
  the list of keys (`controls_help.ts`): a verb and its object with no article (Save file, Clear Bench, Hide interface). Escape, Tab or a press beside it closes it, and the focus goes back.
- **H puts the deck away**, the picture judged with nothing over it: the way back shows for a moment, then
  under the pointer or the focus alone, and H or Escape brings the deck back. Over a film it does nothing.
  Shift+H leaves the Bench alone (`benchAlone`), where it stood, the focus on the scene; its own close puts it away too, and an
  empty one is refused, said. A card asked for from the scene's menu brings the deck back.
