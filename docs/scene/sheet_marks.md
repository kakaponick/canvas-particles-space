# Sheet Marks: the path of light, the spin's axis, the drag's rings, the field's lines

What a diagram draws round a body and physics places is the scene's, never a film's shape (`src/lib/sheet_marks.ts`, drawn by `src/lib/marks_program.ts`): a film sets where and how, the scene works out the rest from its laws and draws it in the sheet's frame, so it rides the camera, the well and the body, and a film's words stand at it by name (`{ light }`, `{ straight }`, `{ axis }` in `film_captions.ts`).

- A line behind the main hole is hidden inside the body's outline (the shadow, or a neutron star's surface), one nearer the camera than the holes in 3D passes in front (`sheetFront`).

Gated:

- With Light Path, Straight Path, Spin Axis Line, Drag Rings and Field Lines at 0, and a star's Loop Light or Field Twist, nothing of it is traced, laid, uploaded or drawn, and its program is only started for the driver by `prepare`; the sheet is laid out for them as for the photons, drawn or not.

## One medium for light

The path of light from a source to an observer is a ray of the medium the flash's photons and Light Front run through (`frontIndex`, in isotropic coordinates, lengths in throat radii), shot from the source by halving its aim between straight at the hole (taken) and straight away (flies off) until it sweeps round to the observer's angle at the observer's distance (`traceLightPath`).

- It runs between the places of the medium the sheet shows at the source and at the observer, and each of its points is laid back on the sheet by `sheetRadius` (The space grid, "Light stands on the sheet where matter does").
- The well's bottom, the throat's rim or a star's surface, takes a ray that meets it.
- Its straight twin is the way across the sheet with no body. Both are drawn in on light's coordinate time, so the delay is the law's, not a pace of the film's.
- Its 256 points stand on a clock of their own (`lightClock`): even in w where the time is near + scale sinh(w), near the time of the path's nearest approach and scale its distance there on the sheet, so the points crowd where the path bends and thin out far from the hole, and a path between ends a thousand radii out keeps the bend within 0.001 radii. A share of the light's time is a point read by that clock, between two points by the time (`lightPoint`), which Path Drawn and a caption at `{ light }` both take.

Changes with it:

- A new kind of light drawn on the sheet is traced through the same medium.

## Traced when its inputs change, never per frame

The path is traced again only when the source, the observer, the side, the field or the star change (about 3 ms, 6 from ends a thousand radii out, `keyChanged` on what it was made from); the axis, its turn and the rings' circles are laid again only when the spin, the sheet's frame or their knobs change.

- A frame moves the rings' turn on by the scene's clock and hands the renderer one draw per line, and one for all the copies of a line turned round the hole (a ring's arcs, the lines of one foot of the field: `copies` and `turns` of a `MarkDraw`, the instances the copies' pieces): the table (`MARK_ROWS` rows of `MARK_POINTS` points) goes up to unit 14 only when its version moves.

## In the sheet's frame

A point is the plane's two directions and a depth: on the surface (`sheetDepth` and its waves, as the photons ride it) or in the sheet's own space below the hole's depth (`sheetSpacePoint`), which is how the axis stands through the body.

- The axis is the spin's own vector, or Spin Tilt and Spin Axis while there is none, carried into that frame by `grid.equator`, so it stands where the scene's axis does, at Spin Tilt 0 square to the sheet as to the hole's equator; the turn arrow's sense is the right-handed turn about it, which is the way the field is dragged.

## The drag's rate is the field's law

`dragRate` is the field step's turn of space round a spinning hole, Kerr's omega in its equator (`spaceTurn` in `kerr_orbit.ts`, the GLSL twin of the step's: c r_s^2 spin / (2 r^3) far out and slower near the hole, and Drag Falloff's powers), times Frame Drag, in radians a second, at the distance in the equator the sheet draws a ring for (`sheetDistance`, the inverse of `sheetSpot`). The sheet draws matter where its light is seen, farther out than it stands, so a ring turns at the rate of a place nearer the hole than its radius on the sheet: the ring at the shadow's edge stands for the photon sphere, 1.5 r_s.

Changes with it:

- A change to that law in the step (`step_laws.ts`) goes into `dragRate`. No check holds it yet (G8).

## The field's lines are the step's law

Field Lines draws the field Field Kind picks: round a neutron star its dipole (neutron_star.md, "Its dipole's loops"), elsewhere the jets' field the step moves gas by, laid from the same table at the same snapshot between the same two spins (`layJetLines` in `sheet_marks.ts`), never a shape of its own.

- A line is a level line of the table's flux ψ on one side of the equator: the one that carries a share of that side's flux through the horizon (`jetLevel`, the middle of each of Line Feet even shares), from the horizon out to Line Length, at points even in ln r. At each radius it stands where ψ first reaches its level from that side's axis, and where ψ never does the line ends. Past the table it goes on from its last point along z ∝ R^Jet Shape.
- It winds round the axis by B_φ / B_p a unit of its length over the distance from the axis, times Line Twist: the table's pitch inside its reach, and past it the edge's pitch grown with the distance from the axis, as a line turning at Ω_F winds the gas coasting out along it (B_φ / B_p = −Ω_F R / v_p).
- A foot's lines turn the field's way at the table's Ω_F, its mean within 10 r_g of the hole, times Line Pace.
- The lines stand about the sheet's up, which is the disc's axis, so every line of one foot is one row of the table drawn at another turn (`u_turns`, a turn a copy), and all of a foot's lines are one draw, without the piece that would join the row's two halves through the body (`skip`).
- A row is laid again when the snapshot has moved a quarter of the way to the next, or when the field, its spins or a knob of the lines changes.

Changes with it:

- The lines read the table through `jetLines` of `jet_table.ts`, as the step's texture is read: linear between cells and snapshots, the two spins mixed. A change to how the step reads the table goes there too; `scripts/laws/field.mjs` holds the lines to the table.

Checked:

- `scripts/laws/field.mjs`, on MAD +0.94: a line stays on its level of ψ to 1.9e-7 of its scale, winds by the table's pitch to 5.3e-6 radians a point, and the first foot's line turns at 0.166 c/r_g.

Gated:

- Nothing of it is laid or drawn while Field Lines is 0 or Magnetic Field is none.
