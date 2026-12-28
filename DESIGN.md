---
name: canvas-particles-space
description: "The deck over a WebGL particle flight: one bar and carbon cards whose rows are axes."
colors:
  carbon: "#0b0b0b"
  surface: "#121212"
  raised: "#1b1b1b"
  rule: "#2c2c2c"
  rule-strong: "#4d4d4d"
  ink: "#e9e7e2"
  ink-2: "#b4b2ad"
  ink-3: "#8f8e8a"
  up: "#8fbcff"
  down: "#ff9169"
  now: "#f1c15b"
  danger: "#ff6f6f"
typography:
  title:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 600
    lineHeight: "1.25rem"
  label:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 400
    lineHeight: "1rem"
  data:
    fontFamily: "Geist Mono, ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: "1rem"
  micro:
    fontFamily: "Noto Sans, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 400
    lineHeight: "1rem"
rounded:
  sm: "0px"
  full: "9999px"
spacing:
  row: "1.625rem"
  row-touch: "2.75rem"
  mark-cell: "1.5rem"
  reset-cell: "1.5rem"
  bar: "2.5rem"
  card-header: "2rem"
  card-line: "1.75rem"
  column: "19rem"
components:
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sm}"
  bar-button:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-2}"
    height: "{spacing.bar}"
  bar-button-open:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.carbon}"
  axis-row:
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    height: "{spacing.row}"
---

# Design System: canvas-particles-space

## Overview

**Creative North Star: "The Figure and Its Axes"**

The picture is the figure, and the cards are its axes and caption. The scene is dark, its light faint and
coloured by physics, and a card stands over it while a setting is judged by eye. So the shell has no hue
of its own: three steps of carbon, bone ink, hairline rules. Every slider is drawn as an axis with its ticks,
its default and its residual, so a moved number shows itself where it stands.

The system refuses the floating dev-GUI: a glass panel, one neon accent, every group in a box, a window as
tall as the screen whatever it holds. This file says what the deck looks like and why; what it does is in
`docs/ux.md` and the files its table names, what the hand does on the scene in `docs/ux_scene.md`, and who it
is for in `PRODUCT.md`.

**Key Characteristics:**
- An achromatic shell: hue is data alone.
- State is said by form before hue.
- Selection is inverse video.
- One elevation: a raised ground with its edge.
- Fixed rem geometry: reserved cells and lines.

## Colors

An achromatic carbon shell and four hues, one to a job. The tokens are `tailwind.config.js`'s; the generated
components of `src/components/ui/` read them through the variables of `src/index.css`.

### Primary
- **Bone ink** (`ink`): names, values on their defaults, the needle and the notch, the focus ring, the
  ground of whatever is selected. Names stand at 90% of it; a hover is 10% of it, 5% on a row.

### Secondary
- **Doppler blue** (`up`): a setting above its default, or a switch turned on: its mark, value, needle and
  residual bar.
- **Doppler orange-red** (`down`): the same for a setting below its default, or a switch turned off.

Both are the scene's own tints for light that comes and light that goes. `src/store/setting_changes.ts` says
which way a setting moved; a value with no order (a colour, a shape, words) is `moved` and takes ink.

### Tertiary
- **Now amber** (`now`): time in film mode: the timeline's playhead, the seek bar's fill and handle.
- **Danger red** (`danger`): what is wrong or cannot be taken back: a problem's line, the range said to a
  typed text that is no value, an armed delete, a menu's item with no way back.

### Neutral
- **Carbon** (`carbon`): the deepest ground: the search field, the text on a selection, the plate under the
  words and the controls over the scene.
- **Surface** (`surface`): a card's ground and the bar's.
- **Raised** (`raised`): the one raised step: a card's header, a menu.
- **Hairlines** (`rule`, `rule-strong`): the rule under a row and inside a menu; the stronger, a card's
  edge, a group's rule, an axis's baseline, a control's border.
- **Second and third ink** (`ink-2`, `ink-3`): the second, controls at rest, counts, a hint's text, the
  palette's placeholder, a category that draws nothing; the third, ticks, a note, a card field's
  placeholder, a menu item's icon, a switch that is off, what cannot be pressed, a row that changes nothing.
  The third stands where it still reads as text, 4.5 to 1 and over, on every ground of the shell, a row
  under the pointer included (`tailwind.config.js`).

### Named Rules
**The Data Hue Rule.** Hue is data alone, one colour to one job. A colour's swatch and a palette colour's
share slider show the value itself, which is data too. Nothing else is tinted: a coloured surround would
move what the picture's white looks like.

**The Form First Rule.** State is said by form before hue. A row's mark is a point up, a point down or a
square; the mark of a group is hollow, for what is inside; a switch is filled or hollow. Under forced colours
every mark is the system's text colour, and an axis keeps its baseline, ticks, notch, needle and residual,
which are drawn as grounds, in the system's inks (`src/index.css`).

**The Inverse Video Rule.** Selection is ink for ground and carbon for text: the menu that is open, the
palette's line under the arrows, the film on show. Its focus ring is carbon, inside its edge. What stands for
long is no selection: the button of a card on show is ink on 10% ink over a 2 px ink line, so nothing white
burns beside the picture.

## Typography

**Body Font:** Noto Sans (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, monospace)

**Character:** A plain sans for names and prose, a face of one width for numbers with their units. Both
already ship with the page for the films' captions. Orbitron and Unbounded are the scene's and the films'
title faces, and no panel is set in them.

### Hierarchy
- **Title** (600, `--type-title`, 0.9375rem/1.25rem): a dialog's name and the timeline's.
- **Label** (400, `--type-label`, 0.8125rem/1rem): a row's name, a family's name, a menu's item, prose; 600
  for a card's name and a group's heading.
- **Data** (Geist Mono 500, `--type-data`, 0.75rem/1rem, tabular figures): a value with its unit, a colour's
  hex, a film's time.
- **Micro** (400, `--type-micro`, 0.6875rem/1rem): a category's state line, a note, the Reset button; in
  Geist Mono, a count.

These four are the only sizes of type (`text-title`, `text-label`, `text-data`, `text-micro`,
`tailwind.config.js`), in the film mode as in the deck. Each is a variable of `src/index.css`, and a step
larger under 48rem, where the screen is a phone's, held at arm's length: 1.0625rem, 0.9375rem, 0.875rem and
0.75rem, Label and Data on a line of 1.25rem (`--type-line`). A figure that is part of a sign is no size of
the type: the count on the corner of a tool's sign in a narrow bar, the seconds inside the player's skip,
the letter on an end of the gizmo.

### Named Rules
**The One Width Rule.** A number is Geist Mono in tabular figures and carries its unit; a name never is.
Emphasis is a weight or a step of ink, never a larger size, capitals or tracking.

## Layout

The scene is full bleed, and the deck is measured in rem.

- **The bar** is one line along the top, 2.5rem (`--bar`; below 48rem 2.75rem over its hairline, a tool
  44 px tall): the scene's name, 13rem and no narrower than 10rem, 8rem at the last fold, the palette's field, 15rem
  and no narrower than 10rem, the families' names, and at the right end the toolbar of what is not a
  category, each tool 40 px wide or as wide as its sign, name and count. It folds by what fits, the tools'
  names first, then the families into one button, where the names have their room again, then the names.
- **A card's width** is its columns of rows (`COLUMN_REM`, 19rem each, `src/store/workspace_store.ts`): a
  stack along an edge is one column, a floating category one to four, and left alone no more than stand to
  one side of the frame's middle. Its height is what it holds, up to the window, or the height its user gave
  it; no card stands half empty.
- **The frame's middle is the hole's**: 0.11 of the window's shorter side to each side of it, its shadow and
  ring at their defaults. A card opened from the bar stands beside it, not across it, and clear of a kept
  card that floats there.
- **A card's lines**: a 2rem `raised` header; under it one line that is always there (what the category is,
  its reset, its switch; a list's legend), 1.75rem, or 2.5rem for two lines of text where the card is one
  column wide (`--settings-head`); rows of 1.625rem on one grid (`.row`): 1.5rem for the mark and the grip,
  the control, 1.5rem for the reset. A group's head keeps the same two cells, for its mark and its fold, so
  names stand on one edge down a card.
- **Rhythm**: a group starts 1rem under the last, Fine Tuning 1.5rem under, across every column. Rows flow
  down the columns (`.pane-columns`), which end level: no row is cut between two and a group's name stays
  with its first row; a group that goes on at the top of the next column is named there again ("Gravity,
  continued"), a row tall, in the micro size and the second ink, level with the second row beside it.
- **Over the scene**, words centre on what the stacks leave free (`--dock-left`, `--dock-right`) and move
  clear of a card that stands in their place; the view's controls stand at the foot of the right side, clear
  of a stack docked there and to the left of a card that floats over their place (`--nav-shift`), and below
  48rem under the bar at the right.
- **Below 48rem** one card shows, as a sheet along the bottom, in one column, at one of three heights: its
  header alone, 46dvh at most, or all but 0.5rem under the bar. Rows are 2.75rem, and so are a card's header
  and a line of the bar's menus and of the palette.

**The Still Card Rule.** Nothing in a card moves when a value does: widths are fixed rem, a cell or a line is
there whether or not it shows anything, a count keeps its width.

## Elevation & Depth

One elevation: a raised ground with its edge. There are no shadows, no blur and no glass: frame time over a
WebGL canvas is the constraint. A `box-shadow` is only ever a drawn line (a hollow mark, the seek bar's focus
ring). The words over the scene hold on the brightest picture on a flat plate of 75% carbon, as the controls
over it stand on 85%.

Motion is as flat: a colour changes in 100 ms; a card comes in once, 0.375rem from under the bar in 140 ms
(`card-in`), and the seek bar thickens by a scale in 150 ms, neither of them under reduced motion. The sheet
of controls dims the page behind it with 70% black, flat.

## Shapes

Corners are square: the shell's radius (`rounded-sm`, `--radius` less 4 px) comes to nothing. Round forms
belong to the switch, the seek bar, a dot mark, a count on a sign's corner, the gizmo's ends, the ring on
the hole, a star system's bodies and the ring that turns while something is waited for. Lines are 1 px, a needle and a residual
2 px. Marks are small solids: a point or a square 7 by 6 px for a row, a hollow 5 px square for a group, a
12 px diamond for a timeline's key. A dashed line is a place
to put something (a stack's column while a card is carried, the empty Bench, the Bench's button while a
setting is carried, the frame's middle while the hole is) or a lesser rule (Fine Tuning). Icons are Lucide
outlines, 1rem at a 1.75 stroke; the Bench's is a bookmark, in the bar, on its card and in a row's menu. The
focus ring is 2 px of ink, 1 px out, or inside a row's edge.

## Components

Files are under `src/components/`.

### Bar (`deck/bar.tsx`)
A `surface` line over the scene with a strong hairline under it. A family's name and a tool are `ink-2` at
rest, ink on a 10% ink ground under the pointer, inverse while its menu is open, lit and underlined while its card
stands; a tool with nothing to do (undo with no step) is `ink-3`. A count is Micro in Geist Mono: a family's in the
room every name has at its right, so the names stand evenly, a named tool's in a slot of its own, a nought in
`ink-3` while it counts nothing, a tool's without its name a small inverse pill on the sign's corner. Hairlines
part the tools by purpose, never one from the next. A menu is a 16rem `surface` list under its name: icon, name, underlined while
its card stands, the count, and in a 3.5rem cell of its own the category's switch, the row's own pill, or the word
of a category that has none and draws nothing; the name of a category that draws nothing is `ink-2`, and under 48rem the
Presets row says the preset in use after its name in Micro `ink-2`. The palette's list is the same ground,
32rem wide: the line under the arrows is inverse, what was typed is underlined in the name, a setting's value
is Data in the colour of the way it moved, led by its sign, and where it lives is Micro. The bar begins with
the scene: the preset's name in 500 ink Label, a row's square mark once it was changed, a
chevron at the slot's end; a comparison puts its words and its key there, edged in ink. The frame rate is Data in
`ink-2` before the tools while FPS Counter is on.

### Card (`deck/card.tsx`)
A `surface` block as large as what it holds: a `raised` header (its icon, which is the keyboard's handle,
the name in 600 Label (after the Bench's, its preset's in 400 `ink-2`), its count while it is rolled up (the
Bench's always), in a slot that is there while empty, and `ink-2` icon buttons: roll up, keep, its menu, close), then its rows. A
peek and a floating card are edged all round with a strong hairline; a stack is one column on an edge, its
cards parted by a strong hairline. A carried card's places are dashed outlines of the two columns, each
named, the one reached filled with 15% ink, and a 2 px ink line where the card would stand.

### Axis row (`controls/slider_control.tsx`), the signature
The name at the left and the value at the right, over a 6% ink tint from the low end to the value. At the
row's foot: a strong-hairline baseline, `ink-3` ticks at round values, an ink notch at the default, a needle
at the value, and between the two the residual bar in the colour of the way the value moved, which the
leading mark and the value take too. Off its default the value is led by the default and an arrow, in Micro
`ink-3`. The number's field is `carbon` with a 1 px ink edge over the value's place, 7.5rem wide; while its
text is no value its edge is `danger`, and the range it takes is said in Micro `danger` where the name
stands.

### Other rows (`controls/settings_section.tsx`, `controls/setting_slider.tsx`, `controls/row_parts.tsx`)
A switch (a pill 1.75 by 1rem), a choice (the option's name in Data with a chevron, which opens the list), a
colour (a square swatch, its hex in Data) and a text stand on the row's grid over a hairline; a text keeps a
Micro line under it for its problem, in `danger`. Off its default a switch or a choice is led by the default's
side or name and an arrow, in Micro Geist Mono `ink-3`, a colour by its default's swatch and the arrow; in a
list measured from a preset, by the preset's name in Micro and its value, with no arrow. The grip takes the
mark's place and colour under the pointer or the focus; the reset is an `ink-3` icon in the last cell. A row
whose setting changes nothing as the scene stands has its name in `ink-3`, and on its default its value, its
needle and its notch too. A row whose change the scene is still building has a ring in the mark's place,
0.5rem, 1.5 px of `ink-3` with an ink top, turning once in 0.9 s and still under reduced motion.

### A star system's bodies (`system_editor.tsx`)
A tree on the rows' grid under the hole's own line, an empty disc and its name in `ink-2`. A body is a disc in its
colour, a star's in its heat's at the screen's brightest (12 px, a planet 9, a moon 6, edged in 40% ink), its name in
Label 0.875rem farther in for each body over it, and how near it comes in Data `ink-2`. The one opened is inverse, its
disc on a round `carbon` plate 3 px wider all round; one that fell into another is hollow, its name in `ink-3`. Two
lines of outline buttons follow, 1.75rem tall (2.75rem under a finger), then a strong hairline over the fields.

### A category's rows (`controls/settings_section.tsx`, `deck/changed_list.tsx`)
Over the rows one Micro line, `ink-2`, that says what the category is (in ink the state of one with no switch
while it draws nothing: paused, neutral), with a Reset button and the switch at its right, and a strong
hairline under it, on which every column's first row starts. In a card of one column its words take two lines
of a like length, cut after that. A group is a strong hairline and a 600 Label heading, never a frame; a group
of Fine Tuning is 500 in `ink-2`. In the Changed card the first line says what the marks measure from over the
legend of the three (above, below, other), with the Reset at its right while the list is one, and at the right
of each part's name where it has parts; a part's name is a 600 Label heading, on two lines where the preset's
name is long, and a category's an underlined Micro one, its reset the rows' own icon in the last cell. The
palette is one line there: its name underlined, its colours as 14 px swatches. A part of a card that is still
loading, or did not load, is one Micro line with its button (`deck/late_part.tsx`).

### Presets (`controls/preset_control.tsx`, `controls/preset_item.tsx`)
Under the card's line, which holds no Reset here, a block that keeps its place while the list scrolls, a
strong hairline at its foot: a strip 4.125rem tall with the preset's still, 6 by 3.375rem on `carbon` inside a
hairline (a plate with no picture says "no picture" in Micro `ink-3`), beside four Micro lines at most,
`ink-2` with the preset's name in ink; then the save button and its Micro line, a problem in `danger`. Under
the block three outline buttons in Micro, words alone, and the list in the cards' folding groups. A preset is
a row on the cards' grid, 2rem tall (2.75rem under a finger), with its still, 3 by 1.6875rem in a strong
hairline: the one in use has a 5 px dot in the leading cell, a 7% ink ground and its name in 500. A name typed
anew stands in a `carbon` field in the name's place, edged in ink, in `danger` while it is refused, the reason
in Micro `danger` on `raised` under the row.

### Buttons, menus and tips (`controls/pop_menu.tsx`, `controls/hint_menu.tsx`, `deck/tips.tsx`)
A button is an outline: a strong hairline and `ink-2`, ink under the pointer. Armed, a delete, a recent film's
removal and a save's stop turn `danger` on a 10% `danger` ground; a reset, which a step takes back, has no
armed state. A menu is `raised` with a strong-hairline edge; a button whose menu is open holds a 15% ink
ground. An item in the keyboard's focus is ringed in ink over its 10% ink ground, and is 2.75rem tall under a
finger. An item that is one of a set carries a check while it holds; a row's menu names the control in 600
Label over its hint in `ink-2`, what its unit counts in `ink-2`, and its items lead with an `ink-3` icon and
end with their key in `ink-3`, a hairline between runs of them. The name of a control drawn as a mark is a
tip: Micro ink on `raised` with a strong-hairline edge, 18rem at most, 6 px under its control, or over it
where the window ends.

### The card of controls (`deck/controls_list.tsx`, `controls/shortcut_list.tsx`)
A card like a category's: its groups under a strong hairline and a 600 Label name, a row 1.625rem tall with
the act in Label at the left and its ways at the right, a gesture in Micro `ink-2`, a key a cap, Micro on a 6%
ink ground with a 30% ink edge, 1.25rem wide at least, a plus or a slash in Micro `ink-2` between two. An act
a press does has its name underlined in `ink-3`; one with nothing to do is `ink-3`. Such a row is 2.75rem tall
under a finger. The row of the last act is a 10% ink ground with a square in the mark's cell.

### Over the scene (`scene_nav.tsx`, `scene_marks.tsx`, `controls/interaction_hints.tsx`, `scene_menu.tsx`)
**The view's controls** are one cluster at the foot of the scene's right side: the gizmo, a 6rem square of
85% carbon with a strong hairline round it, a 1.5rem step of the turn on each of its sides, and under it a
strip as wide as the gizmo on the same ground: three rows of icon buttons 2rem tall that share their row's
width, parted by a strong hairline (the hole's following; plus and minus; the hole framed,
Previous view and Reset view). A button is `ink-2`, ink on 10% ink under the pointer, on 15% ink while it
is on, `ink-3` while it has nothing to do. The zoom's factor stands left of plus and minus in Data on a
plate of 75% carbon, in a place it keeps. Under a mouse the steps show while the cluster is under it or
holds the focus. Under 48rem, and under a finger, a button and a step are 2.75rem tall. Under 48rem the
strip is two buttons wide, as the gizmo's block over it, a group's third button takes a row, and the
cluster is folded to the gizmo and the first row until a 2.75rem button of two chevrons under them brings
out the steps and the other rows.

**The gizmo** draws the scene's three axes as the camera sees them: a 1.5 px `ink-2` line from the hole, a
dot, to each of three ends that carry the axis's letter (X, Y, Z: 1rem `ink-2` discs, the letter in
carbon, 0.625rem at 700), and the three ends opposite as hollow 0.75rem rings; the nearer end stands over the farther, and the
farther is dimmer. An end a nearer one would cover is not drawn. Its axes carry no hue: the red, green and
blue of a 3D tool would be three more hues with no data behind them (the Data Hue Rule), and a tinted mark
beside the picture moves what its colours look like. An end is told by its letter and its form, lettered or
hollow (the Form First Rule).

**The marks** are an ink line over a wider carbon one, which holds on any picture. A ring lies on the hole's
shadow while a resting mouse is on the hole or a hand carries it: 1 px, and 2.5 px on its rim, where a drag
sizes it. Dashed guides run down and across the frame's middle while a carried hole holds on to them. A hole
off the frame has an arrow at the frame's edge, turned to it: an `ink-2` head, ink under the pointer, in a
32 px box of 85% carbon with a strong hairline (44 px under a finger).

**The hints** are Label words on a plate of 75% carbon, one line at a desktop's widths, the way to the sheet
of controls underlined at the line's end; the line of what the scene waits for stands on the same plate, after the turning ring. What is
said for a moment in their place, or a line above a wait (the hole's switch, by a filled or a hollow dot; a
value the hand moves; a limit it met; a step taken back), is one line on 85% carbon with a strong hairline,
its number in Data, a note that follows it (the way back) in Label `ink-2`.

**The scene's menu** is a row's menu: `raised`, a Micro line that names what it is for, items with an `ink-3`
icon and, at the right, the key that does the same in Micro Geist Mono.

### Films (`films_card.tsx`, `film_player.tsx`, `film_timeline.tsx`)
The same world, in the shell's own inks, rules and plates: no ink or black at an opacity stands for text, an
edge or a plate (the scrims over the film itself are the one black). The Films card is a card of one
column, in a stack as tall as the others leave it and no less than 30rem, its library alone scrolling; the film on show
is inverse at once, with no fade its name would be lost in; the one in hand while the scene is back is marked by a hollow play sign. Over the list
stands the Presets card's strip: the 96 × 54 still of the row under the pointer or the focus, else of the film on show,
and four Micro lines, its name and what it is. The library stands on shelves, each under a Micro `ink-2` name with its
count; a row is 2rem, its still 48 × 27, its name in Label on two lines at most, its length in Micro Geist Mono, and in
Recent a Micro line of where the film came from; a reel's scenes stand under it on a hairline. The film on show stands at the card's foot under a strong
hairline, four rows: its title in 600 Label with Details at the end; Save MP4 with its quality beside it; a Micro line, the frame and
the settings changed, or the save's word; its files.
What was done to the film is said at the picture's foot on 85% carbon with a strong hairline, a note after it
in `ink-2`; a save out of the card's sight on such a plate at the picture's top, 38rem wide, so its button
stays where it was pressed. A transport button has no edge at rest and holds a 15% ink ground while on. The
seek bar is a 4 px line that thickens to 6 px, its fill and handle `now`; the timeline's playhead is a 1 px
`now` line, its keys hollow diamonds, filled when picked; a key's press reaches 4 px past its mark, 12 under a
finger. The dock has no title in sight; its header is two rows of controls 1.5rem tall, side by side where they fit, and a Micro line;
a lane's name has 17rem with its value from 1280 px, 13 under it;
a stretch of the film is a `raised` plate, a lane's line `rule-strong`. A lane whose setting waits for another
has its name in `ink-3`; a value the hand set for the whole film is `ink`, a keyframe's own `ink-2`. Under
forced colours the playhead is Highlight, a picked key filled in CanvasText. The keys' list is in two columns
from 1280 px.

## Do's and Don'ts

### Do:
- **Do** draw a new number as an axis row, its value in Geist Mono with its unit; a choice between named
  options as a list, a number of two states as a switch.
- **Do** give new state its slot first: a cell, a line or a fixed width that is there while empty.
- **Do** keep the forced-colours and the reduced-motion twin of whatever is added.

### Don't:
- **Don't** put a drop shadow, a blur, a backdrop filter, a graded ground or a glow over the scene.
- **Don't** use `up`, `down`, `now` or `danger` for decoration or emphasis, or bring in a fifth hue.
- **Don't** frame a group of rows or put a card in a card: a border is a card's, a control's or a drop
  place's.
- **Don't** give a card a height of its own: it is as tall as what it holds.
- **Don't** let content set a width, or a value's change move a row.
- **Don't** set the deck in Orbitron or Unbounded.
