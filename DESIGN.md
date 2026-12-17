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
  ink-2: "#a9a7a2"
  ink-3: "#807f7b"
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
  mark-cell: "1rem"
  reset-cell: "1.25rem"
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
`docs/ux.md`, and who it is for in `PRODUCT.md`.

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
- **Danger red** (`danger`): what is wrong or cannot be taken back: a problem's line, an armed reset or
  delete, a menu's item with no way back.

### Neutral
- **Carbon** (`carbon`): the deepest ground: the search field, the text on a selection, the stroke round the
  words over the scene.
- **Surface** (`surface`): a card's ground and the bar's.
- **Raised** (`raised`): the one raised step: a card's header, a menu.
- **Hairlines** (`rule`, `rule-strong`): the rule under a row and inside a menu; the stronger, a card's
  edge, a group's rule, an axis's baseline, a control's border.
- **Second and third ink** (`ink-2`, `ink-3`): controls at rest, counts, a hint's text; the third, notes,
  ticks, placeholders, a category that is off.

### Named Rules
**The Data Hue Rule.** Hue is data alone, one colour to one job. A colour's swatch and a palette colour's
share slider show the value itself, which is data too. Nothing else is tinted: a coloured surround would
move what the picture's white looks like.

**The Form First Rule.** State is said by form before hue. A row's mark is a point up, a point down or a
square; the mark of a group or of a folded tab is hollow, for what is inside; a switch is filled or hollow.
Under forced colours every mark is the system's text colour.

**The Inverse Video Rule.** Selection is ink for ground and carbon for text: the button of a card on show,
the menu that is open, the palette's line under the arrows, the film on show. Its focus ring is carbon,
inside its edge.

## Typography

**Body Font:** Noto Sans (with system-ui, sans-serif)
**Label/Mono Font:** Geist Mono (with ui-monospace, monospace)

**Character:** A plain sans for names and prose, a face of one width for numbers with their units. Both
already ship with the page for the films' captions. Orbitron and Unbounded are the scene's and the films'
title faces, and no panel is set in them.

### Hierarchy
- **Title** (600, 0.9375rem/1.25rem): the films panel's name and a dialog's.
- **Label** (400, 0.8125rem/1rem): a row's name, a family's name, a menu's item, prose; 600 for a card's
  name and a group's heading.
- **Data** (Geist Mono 500, 0.75rem/1rem, tabular figures): a value with its unit, a colour's hex, a film's
  time.
- **Micro** (400, 0.6875rem/1rem): a category's state line, a note, the Reset button; in Geist Mono, a count.

These four are the only sizes of type (`text-title`, `text-label`, `text-data`, `text-micro`,
`tailwind.config.js`), in the film mode as in the deck.

### Named Rules
**The One Width Rule.** A number is Geist Mono in tabular figures and carries its unit; a name never is.
Emphasis is a weight or a step of ink, never a larger size, capitals or tracking.

## Layout

The scene is full bleed, and the deck is measured in rem.

- **The bar** is one line along the top, 2.5rem (`--bar`; 2.75rem below 768 px): the palette's field, 15rem,
  the families' names, and at the right end the buttons for what is not a category.
- **A card's width** is its columns of rows (`COLUMN_REM`, 19rem each, `src/store/workspace_store.ts`): a
  stack along an edge is one column, a floating category one to four. Its height is what it holds, up to the
  window; no card stands half empty.
- **A card's lines**: a 2rem `raised` header; under it one 1.75rem line that is always there (what the
  category is, its reset, its switch; a list's legend); rows of 1.625rem on one grid (`.row`): 1rem for the
  mark and the grip, the control, 1.25rem for the reset.
- **Rhythm**: a group starts 1rem under the last, Fine Tuning 1.5rem under, across every column. Rows flow
  down the columns (`.pane-columns`), no group cut between two.
- **Over the scene**, words centre on what the stacks leave free (`--dock-left`, `--dock-right`).
- **Below 768 px** one card shows, as a sheet along the bottom, 46dvh at most, in one column; rows are
  2.75rem.

**The Still Card Rule.** Nothing in a card moves when a value does: widths are fixed rem, a cell or a line is
there whether or not it shows anything, a count keeps its width.

## Elevation & Depth

One elevation: a raised ground with its edge. There are no shadows, no blur and no glass: frame time over a
WebGL canvas is the constraint. A `box-shadow` is only ever a drawn line (a hollow mark, the seek bar's focus
ring). The words over the scene hold on any picture by a 3 px carbon stroke round each letter
(`.scene-words`), not by a box.

Motion is as flat: a colour changes in 100 ms; a card comes in once, 0.375rem from under the bar in 140 ms
(`card-in`), and the seek bar thickens by a scale in 150 ms, neither of them under reduced motion.

## Shapes

Corners are square: the shell's radius (`rounded-sm`, `--radius` less 4 px) comes to nothing. Round forms
belong to the switch, the seek bar and a dot mark. Lines are 1 px, a needle and a residual 2 px. Marks are
small solids: a point or a square 7 by 6 px for a row, a hollow 5 px square for a group, a 12 px diamond for
a timeline's key. A dashed line is a place to put something (a stack's column while a card is carried, the
empty Bench) or a lesser rule (Fine Tuning). Icons are Lucide outlines, 1rem at a 1.75 stroke. The focus
ring is 2 px of ink, 1 px out, or
inside a row's edge.

## Components

Files are under `src/components/`.

### Bar (`deck/bar.tsx`)
A `surface` line over the scene with a strong hairline under it. A family's name and a button are `ink-2`
at rest, ink on a 10% ink ground under the pointer, inverse while its menu or its card is open; a count
beside a name is Micro in Geist Mono in a slot that is there while empty. A menu is a 16rem `surface` list
under its name: icon, name, count, and the category's switch in a cell of its own; a category that draws
nothing is `ink-3`. The palette's list is the same ground; the line under the arrows is inverse, and what was
typed is underlined in the name.

### Card (`deck/card.tsx`)
A `surface` block as large as what it holds: a `raised` header (icon, the name in 600 Label, its count, and
`ink-3` icon buttons: keep or roll up, its menu, close), then its rows. A peek and a floating card are edged
all round with a strong hairline; a stack is one column on an edge, its cards parted by a strong hairline. A
carried card's places are dashed outlines of the two columns, the one reached filled with 15% ink, and a 2 px
ink line where the card would stand.

### Axis row (`controls/slider_control.tsx`), the signature
The name at the left and the value at the right, over a 6% ink tint from the low end to the value. At the
row's foot: a strong-hairline baseline, `ink-3` ticks at round values, an ink notch at the default, a needle
at the value, and between the two the residual bar in the colour of the way the value moved, which the
leading mark and the value take too.

### Other rows (`controls/settings_section.tsx`, `controls/row_parts.tsx`)
A switch (a pill 1.75 by 1rem), a colour (a square swatch, its hex in Data) and a text stand on the row's
grid over a hairline; a text keeps a Micro line under it for its problem, in `danger`. The grip takes the
mark's place and colour under the pointer; the reset is an `ink-3` icon in the last cell. A row whose setting
changes nothing as the scene stands has its name in `ink-3`, and on its default its value, its needle and
its notch too.

### A category's rows (`controls/settings_section.tsx`, `deck/changed_list.tsx`)
Over the rows one Micro line, `ink-3`, or ink while it says how to bring the category back, with a Reset
button and the switch at its right, and a strong hairline under it, on which every column's first row
starts. A group is a strong hairline and a 600 Label heading, never a frame; a
group of Fine Tuning is 500 in `ink-2`. In the Changed card a category's name is a Micro heading over its
rows.

### Buttons and menus (`controls/pop_menu.tsx`, `controls/hint_menu.tsx`)
A button is an outline: a strong hairline and `ink-2`, ink under the pointer. Armed, a reset or a delete
turns `danger` on a 10% `danger` ground. A menu is `raised` with a strong-hairline edge; a button whose menu
is open holds a 15% ink ground.

### Over the scene (`controls/interaction_hints.tsx`, `scene_menu.tsx`)
The hints are Label words with the carbon stroke, no ground. What is said for a moment in their place (the
hole's switch, a value the hand moves) is one line on an 85% carbon ground with a strong hairline, its number
in Data. Reset view is the same ground as an outline button at the scene's foot, right of the middle. The
scene's menu is a row's menu: `raised`, a Micro line that names what it is for, items with an `ink-3` icon
and, at the right, the key that does the same in Micro Geist Mono.

### Film mode (`film_mode.tsx`, `film_player.tsx`, `film_timeline.tsx`)
The same world. The Films panel is a 340 px `surface` column, the film on show inverse. A transport button
has no edge at rest and holds a 15% ink ground while on. The seek bar is a 4 px line that thickens to 6 px,
its fill and handle `now`; the timeline's playhead is a 1 px `now` line, its keys hollow diamonds, filled
when picked.

## Do's and Don'ts

### Do:
- **Do** draw a new number as an axis row, its value in Geist Mono with its unit.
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
