# Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

What a diagram draws round a body is placed by physics, never shaped by a film (`src/lib/sheet_marks.ts`, drawn by `marks_program.ts`): a film sets where and how, the scene works the rest out from its laws and draws it in the sheet's frame, riding the camera, the well and the body. A film's words stand at it by name (`{ light }`, `{ straight }`, `{ axis }` in `film_captions.ts`).

- A line behind the main hole is hidden inside the body's outline (shadow or star surface); one nearer the camera than the holes in 3D passes in front (`sheetFront`).

Gated:

- With Light Path, Straight Path, Spin Axis Line, Drag Rings and Field Lines at 0, and a star's Loop Light or Field Twist, nothing is traced, laid, uploaded or drawn; `prepare` only starts the program for the driver. The sheet is laid out for them as for the photons, drawn or not.

## One medium for light

The path of light from a source to an observer is a ray of the medium the flash's photons and Light Front run through (`grid.medium`, space_grid.md, "One medium for all the light on the sheet": Light Strength, Light Field and Light Field Even bend all three; isotropic coordinates, lengths in throat radii), aimed by halving between straight at the hole and straight away until it reaches the observer's angle at the observer's distance (`traceLightPath`).

- Its ends are the places of the medium the sheet shows (`mediumIn`), and each point is laid back by `mediumOut` (space_grid.md, "Light stands on the sheet where matter does"). The medium's floor, the throat's rim or a star's surface, takes a ray that meets it.
- Its straight twin is the way across the sheet with no body. Both are drawn on light's coordinate time, so the delay is the law's, not the film's pace.
- Its 256 points stand on a clock of their own (`lightClock`), even in w where time = near + scale sinh(w) about the nearest approach, so points crowd where the path bends. `lightPoint` reads a share of the light's time, for Path Drawn and a caption at `{ light }`.

Changes with it:

- A new kind of light drawn on the sheet is traced through the same medium.

## Traced when its inputs change, never per frame

The path is traced again only when source, observer, side or the medium (its field, star or spin) change (some 3 to 6 ms, `keyChanged`); the axis, its turn and the rings are laid again only when the spin, the sheet's frame or their knobs change.

- A frame moves the rings' turn by the scene's clock and hands the renderer one draw per line, and one for all copies of a line turned round the hole (`copies` and `turns` of a `MarkDraw`); the table (`MARK_ROWS` × `MARK_POINTS`) goes up to unit 14 only when its version moves.

## In the sheet's frame

A point is the plane's two directions and a depth: on the surface (`sheetDepth` and its waves, as the photons ride it) or in the sheet's own space below the hole (`sheetSpacePoint`), which is how the axis stands through the body.

- The axis is the spin's vector, or Spin Tilt and Spin Axis while there is none, carried into that frame by `grid.equator`, so at Spin Tilt 0 it stands square to the sheet; the turn arrow turns right-handed about it, the way the field is dragged.

## The drag's rate is the field's law

`dragRate` is the step's turn of space round a spinning hole, Kerr's omega in its equator (`spaceTurn` in `kerr_orbit.ts`, Drag Falloff's powers), times Frame Drag, in radians a second, at the equatorial distance the sheet draws a ring for (`sheetDistance`, the inverse of `sheetSpot`). The sheet draws matter where its light is seen, so the ring at the shadow's edge turns at the photon sphere's rate, 1.5 r_s.

Changes with it:

- A change to that law in the step (`spaceTurn`, `dragAt` in `step_kerr.ts`) goes into `spaceTurn` of `kerr_orbit.ts`, which `dragRate` reads, or into `dragRate`'s falloff: the mirror rows `spaceTurn` and `dragRate` hold the two (`pnpm test`, `node scripts/lab.mjs mirrors` on the card). The rings' places are `sheetDistance`, `sheetSpot` turned round, held by the row `sheetDistance`.

## The field's lines are the step's law

Field Lines draws the field Field Kind picks: round a neutron star its dipole (neutron_star.md, "Its dipole's loops"), elsewhere the jets' field the step moves gas by, from the same table, snapshot and spins (`layJetLines`), never a shape of its own.

- A line is a level line of the table's flux ψ on one side of the equator, carrying an even share of that side's horizon flux (`jetLevel`, Line Feet shares), from the horizon to Line Length, even in ln r; it ends where ψ never reaches its level, and past the table goes on along z ∝ R^Jet Shape.
- It winds by B_φ / B_p over the distance from the axis, times Line Twist, the rate taken at both ends of a solved piece (the trapezoid's): the table's pitch inside its reach, past it the edge's pitch grown with distance, as a line turning at Ω_F winds outflowing gas (B_φ / B_p = −Ω_F R / v_p). A foot's lines turn at the table's Ω_F (its mean within 10 r_g) times Line Pace.
- It is solved at `MARK_POINTS / 2` points a side and drawn through `FIELD_POINTS / 2`, a foot's line taking `FIELD_ROWS` rows of the table read on as one (the marks' shader reads a point past a row's end in the next row). Between solved points it runs even in ln r, theta and turn; its length along it, which dashes count, is the helix's own.
- The drawn points are shared evenly in the line's turn round the axis and its e-folds of distance, so the helix, some 15 turns a side over 500 r_g and 30 at Line Length's end, is drawn round: a piece turns under a fortieth of a turn to 500 r_g, under a quarter of a radian at the end.
- Every line of one foot is one row of the table drawn at another turn (`u_turns`), one draw a foot, skipping the piece through the body (`skip`). A row is laid again when the snapshot has moved a quarter of the way, or the field, its spins or a knob of the lines changes.

Changes with it:

- The lines read the table through `jetLines` (`jet_table.ts`) as the step's texture is read, linear between cells and snapshots, the two spins mixed: a change to how the step reads it goes there too. `scripts/laws/field.mjs` holds the lines to the table (level, the turn summed along the drawn line, turn rate) and how round they are drawn.
- A star's loops take rows among the jets' first foot's (`MARK_ROW_FIELD` on); the two are never drawn together, and laying one makes the other lay again when it is next drawn.

Gated:

- Nothing is laid or drawn while Field Lines is 0 or Magnetic Field is none.
