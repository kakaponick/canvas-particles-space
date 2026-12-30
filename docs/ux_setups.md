# UX: the presets, Changed, the Bench, the history and the card of controls

What the lists of the deck keep, read before a change to one of them or to a step of the history, after
`docs/ux.md`, which holds the patterns and the rows.

- **A preset says what it shows** (`preset_control.tsx`, `preset_item.tsx`). A row begins with its still: a
  built-in's `public/presets/<id>.webp` (`docs/settings.md`), a saved one's taken of the scene as it is saved
  or updated (`scene_still.ts`); over a film none is taken, which Update says before the press
  where it would lose one, and the word said after either. A saved preset's words are how many settings stand
  off default and the category that holds the most. Under the card's first line, which keeps no reset, a block
  stays as the list scrolls: the still, the name and the words of the preset under the pointer or the focus,
  else of the one in use, and under them Save as, which offers the first free name made of the preset in use,
  picked. The saved stand first, the newest over the rest. A look round offers the saved preset in use its
  Update too: the view and the picture.
- **The list of presets is one Tab stop**: up, down, Home and End go along its headings and rows, right into a
  row's buttons and left back. The name of the saved preset in use, its
  settings unmoved, is typed anew by a press on it, any saved one's by the key a file is
  renamed by or its row's menu, as one step; a name taken, built in or over 32 letters is refused under the field
  (`nameProblem`).
- **A built-in preset has an address in words** (`setup_address.ts`): `?preset=nile-delta` opens it by its id,
  or by its name however that is written, laid as a link is. The address bar names it while its settings stand,
  as it names a film while one is open: a look round leaves the name, a setting moved takes it out, Ctrl+Z puts
  it back. Default's address is the page's bare one. An id is in links people keep, so it stays as given.
- **A setup is passed on** (`setup_share.ts`). Copy link gives a built-in preset's address where the settings are
  its own, and what was changed since goes after it, behind the `#`; from a saved preset, which no other browser
  has, it carries what stands off the defaults. Save file holds the same with the saved presets and their
  stills; a saved preset's row copies it as such a file's text. Load file is one step, its presets joining the saved, the one it names in use, else
  Default; what is no setup is refused (`setup_file.ts`), and a preset left out is told with its reason. A
  link opened, or put into the standing page's address, is laid as one step in place of the viewer's settings:
  theirs are not written over until the first change (never, where the browser refuses to store them beside
  it: Save file is named then), and from the opening on they stand first in the list as Your settings, under
  Before the link you opened (`useUnderLink`), kept past a reload. A text the clipboard refuses stands picked
  in the share row's place.
- **The preset in use is one key away** (`compare`): `\` shows the setup as that preset was saved, from
  where the camera stands, and again the user's; the preset's place in the bar says so meanwhile, its width kept.
  It is no step and loses nothing: a look round goes on through it, a setting moved meanwhile is moved on
  the user's own setup, which comes back under it, and a step taken back, a preset applied or saved, a
  reset, a paste, a link and a file are the user's own setup's too (`ownSettings`).
- **The Changed card** (`changed_list.tsx`) lists every row off its default under its category's name, in the
  order of that category's card, over it the marks' legend. A row stays once listed, back on its default or
  not, until the card is closed (pinned, docked or put away by H, it keeps the list), so a reset takes none
  from under the pointer. With another preset than Default in use it has two parts: Changed from the preset,
  whose resets go to the preset's values, each written under the preset's name in the default's place, and Set
  by the preset, whose resets go to the defaults. Over a film the two are the film's, and a row that stands on
  the film's own value has no reset. The marks measure from the default in every part. A row is named by its
  spoken name without its category's (`row_name.ts`). A category's name opens its card, and carries the reset
  of its rows where two or more are listed. What is kept on this device stands last under a name and a reset
  of its own; the bar's count and the card's other resets leave it out, while its own category's count and
  Reset, and the palette's reset of every setting, take it in. A film's changes are counted in rows
  (`useTakenRows`).
- **The Bench is the preset's settings at hand** (`deck/bench.tsx`), each its category's row under that category's
  name, which opens its card. A row comes by a drag of its grip, which takes its mark's place
  while the pointer is on the row or the focus in it, onto the Bench or its button in the bar
  (`SETTING_DRAG_TYPE`), and moves by a drag inside it. A category stands once, its rows together, and is carried with a
  row taken past them (`deck_merge.ts`). Every drag has its twin in the row's menu: Add to the
  Bench, Move up, Move down, Show in its category, Take off the Bench. A row off the preset's value goes back to that.
  The deck's menu, which holds only what can be done as the deck stands, empties the Bench or closes
  every card, and puts back what either took or Load file laid over.
- **Every preset has a Bench of its own** (`startBenches`), its name after the card's title. It comes with the settings
  the preset's look is made of, read off the preset itself (`preset_bench.ts`), so a new preset needs no list; what it is
  tuned by and leaves at its default it names in `bench` (`preset_scenes.ts`). The Bench is kept from the user's first
  change of it on; Reset the Bench, under the rows while it differs, brings the preset's back.
- **A preset saved takes the Bench that stands** where that was changed or named settings, else its own; an empty one with
  nothing of its own (Default's) offers the last touched. Save file and Copy carry a changed one, a link does not. A
  changed Bench on show stays, as Default's, when the preset in use is deleted. Two tabs of a browser share the Benches
  (`deck_merge.ts`).
- **Every step on the settings is taken back and put again** (`setting_history.ts`): Ctrl+Z, and Ctrl+Shift+Z
  or Ctrl+Y; the mouse's side buttons, back and forward, wherever the pointer is; the bar's two buttons (under 48rem the
  deck's menu) name the step. The hand's own settings are steps too, all but Mouse Look's switch, which a press of its own turns. A step is one move of the
  hand, read off the store, whatever moved the setting: writes of one kind under one press, or closer than 800
  ms, are one (the camera's settings are a kind, the hole's place another, any other setting its own), and
  what sets many at once is one named step (`recordAs`: a preset applied, a reset, a paste, a setup loaded,
  with the Bench it laid). A preset saved, updated, renamed or deleted is a step too (`recordPreset`: that
  preset with its Bench and still; what another page saved stays). 200 are kept, until the page reloads. A
  film's writes are no step (a preset written meanwhile is, taken back once the scene is back), nor any before
  the opening hands the scene over; a text field keeps its own undo, and a film its own steps
  (`docs/film_rules/player.md`). Where the hand on the scene puts the camera is a step of the view's own
  history (`byHand`; `docs/ux_scene.md`), none of these.
- **The card of controls** (`deck/controls_list.tsx`; `?` opens and closes it, over a film the film's own list
  of keys) lists each act once with its gesture and key (`controls_help.ts`), as the scene stands, and marks
  the last one's (`markUsed`, called by what does the act), which comes into sight. An act one press does
  whole is done by a press on its row, through
  the function its key calls (`PRESSES`), the focus
  staying on the row; one with nothing to do is dim and says why. Its name is `CONTROLS_TITLE`: Mouse and
  keys, or Touch gestures on a touch screen, where a wheel's, a trackpad's and a keyboard's ways are left out.
  Keys held together are joined by a plus, keys any of which does it parted by a slash (`key_ways.ts`), in the
  film's list too. Under the acts stand the hand's settings (`Hand`), with a reset no step takes back,
  Single-key Shortcuts among them: off, `/`, `?`, H and `\` do nothing and are not listed.
