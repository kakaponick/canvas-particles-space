# What the sheet, the photons and the lines cost

The sheet, its photons, the flows (as strokes and on the traced disc's map) and the orbiting stars' traces, for those who
change these passes or what cuts their trails. The ledger's rules (a change's numbers replace **Now**, its before and after
go into its commit), the machine's turn and the cards are `docs/frame_cost.md`'s. Each **Now** is a table by scene: a row a
scene with its last measure, which the change that times that scene next replaces, a new scene a new row; older rows are in
`git log -p`, those before this file in `git log -p docs/frame_cost.md`.

## The sheet, the photons and the lines

**Now**, µs a frame:

| The sheet and the photons | Card | µs | Measured |
|---|---|---|---|
| 24 rings, Well Shape 0 | RTX | 11.1 | 10.12.2026 |
| 24 rings, Well Shape 1 | RTX | 5.0 to 6.1 | 10.12.2026 |
| 24 rings round Spin 0.9 at Spin Tilt 0, Well Shape 0 | RTX | 10.8 | 10.12.2026 |
| The same, Well Shape 1 | RTX | 15.4 | 10.12.2026 |
| Sheet 1 with a wave out | RTX | 37 to 38 | 10.12.2026 |
| Sheet 0.85 with Particles on Sheet 0.5, Well Shape 1, Spin 0.9 | RTX | 42.5 | 10.12.2026 |
| Sheet 0.35 with Light Front | integrated, read back | 223 to 418 | 10.12.2026 |
| 2 048 photons on a trail of 2 radii | integrated, read back | 100 to 147 | 10.12.2026 |
| 4 096 photons on a trail of 6 radii | integrated, read back | 359 to 363 | 10.12.2026 |

A flow's trails are timed and cut by one pass of points, their asks summed by more and laid as a table by a last; `passes` names
the three by their first attribute, `a_flowSeed`, `a_sum0` and `a_turns0`. RTX, `--rate 60` but where a row says
otherwise, two runs each:

| The flows, 23.12.2026 | The draws | The cut | The table |
|---|---|---|---|
| The Traced Disc preset's 30 000 as strokes, its sums 89 | 6 509 and 6 525 | 1 086 and 1 080 | 310 and 306 |
| The same on the traced disc's map, three draws | 4 546 and 4 532 | 1 586 and 1 718 | 337 and 334 |
| 4 000 as strokes, at the free rate | 849 and 836 | 257 and 259 | 45 |

| The stars' traces, RTX, the sums and the table in it | µs | Measured |
|---|---|---|
| 128 stars, Trail 10 | 802 and 787 | 23.12.2026 |
| 48 at Star Size 8, three degrees from edge on | 132 and 136 | 23.12.2026 |
| 128 seen 10 degrees above their plane, Orbit Size 3 (before a ring's slices were sectors) | 1 053 and 1 095 | 13.12.2026 |

A flow of 30 000 draws 360 000 spares an image. The preset's trails ask 97 280 at the primary image and 186 315 at the
second; at Size 10, 326 465 and 567 285.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --readback 8 --readback-passes sheet,photons --set '{"gridSheet":0.35,"gridFront":1,"gridFrontX":-10,"gridFrontY":1.5,"gridFrontRun":14,"gridFrontPhotons":1}'
node scripts/bench.mjs passes <before> <after> <before> <after> --set '<Traced Disc's framing and flow>' --set '{"orbitCount":128,"orbitTrail":10}'
```

**What sets it.**
- These passes are the pixels their quads cover: their widths, `docs/frame_cost.md`, "Where a width's frame time ends it".
- **Kerr's equator at each vertex** (F12): round a spin along the sheet's normal a place of the sheet costs a cubic's
  root and, toward curved space, eight points of a quadrature (`kerrSheetRise`).
- **A ring's radius is laid once** (`layRings`, `space_grid.ts`): 30 halvings of its contour on the main thread
  when the count, Well Shape, the sheet's edge, Well Width or the spin changes, read by the vertex from `u_ringAt`.
  Found at each vertex, 18 halvings of Kerr's depth cost the rings 131 µs a frame at 24.
- **Light and matter at one radius on the sheet** (B5): the sheet's measure at each vertex costs nothing the card
  tells; a photon's 32 pieces (`PHOTON_PIECES`) cost some 50 µs over 16 at 2 048 photons, only while Photons is
  on. The photons' table read by its clock (`tickAt`) costs nothing the card tells.
- The draws a frame makes: Field Lines a draw a shell, each line's half drawing its own part of the row, at the
  most 12 shells of 72 lines some 790 µs a frame on the RTX 2000 Ada (4 of 12 lines 30); Drag Rings 6 draws; a flow's particle a quad of four corners by six indices. Field Lines' rows are laid
  once while the hole grows on the screen.
- A whole step leaves the flows out (a frame not shown skips them): a flow is timed by its draws.
- **A corner of a slice a piece does not need costs by its run and its triangles** (F24, some 0.23 ns a corner on
  the RTX 3070), not its arithmetic, so a piece is drawn in the slices its trail asks while Ray Image moves the
  lines (`cutsDrawn`). **A star's stretch is its first slice and the spares its trail asks** (F39): a pass of a
  point a trail of twelve stretches, read from the ring of traces below the table, cuts them; the sums and the
  table are a flow's; one draw an image of ORBIT_SPARES (12) a trail, a spare past the sum leaving after one
  texel's read. **A flow's spares are those its trails ask** (F39): a pass of a
  point a particle cuts its trails, five passes of points sum their asks across a flow of 30 000 (eight numbers a
  pass) and a pass of points draws the table; one draw an image of FLOW_SPARES (12) a particle draws them, a spare
  past the sum leaving after one texel's read, each drawn spare finding its trail by sixteen halvings, some 3.4 ns a
  spare drawn against a piece's 3.8. With Ray Image off a piece is one quad and nothing is cut, as before.
- **A shift's light is packed** (F20): each end's light, two half floats a slot in one attribute, takes a star's stretch from
  9.5 ns to 13.6; as two vec4 of floats it took 18, and the same stride left unread 9.3: what costs is a corner reading
  them, and the shift's own math. Under Disc Heat a flow as strokes takes 1.05 of its time unshifted.
- **A line's second image is a draw more** (F19) while Ray Image is on; a thin line costs by its pieces. A corner
  solves its piece's two ends and reads its own end's stretch off that solve (F23): the third solve, a step away,
  was 0.04 of a flow's pass.
- **A flow's light times** (F4): where each point of a trail stood when each image's light left it takes three light
  times a point. Solved at every corner drawn, for both its piece's ends, they took the preset's strokes from 4 027 us
  to 11 665; solved once a point they are the cut above, and the strokes read them from the table. The program they
  stand in counts beside the solves: left in the strokes' program and run by its pass alone, they held the strokes and the
  pass at 8 421 and 8 510 (72 registers of fxc's against 43).
- **A vector handed from every corner to the pixels** costs a line whether its pixels read it or not: the three a sector
  is drawn by (`LINE_ROUND_INS` in `stroke_shaders.ts`) and `roundCover` take 1 890 us of the preset's strokes, 3 190 of
  its map's, where none is drawn; the vectors alone 1 390 and 4 150, the code alone 590 and 680, and handed on flat, by
  the first vertex, 6 350 and 7 719 against 6 516 and 7 742. So the lines no sector is drawn of, the map's strokes and
  the lattice, take the fragment shader without them (`plainLineFragmentShaderSource`).
- **The traced disc's map is a flow drawn three times** (F4), once a crossing: one draw of it took 1 547 us before.

**Open.** The strokes still carry the sectors' vectors for every piece, 1 890 us of 6 516, though only the slices beside a
hole's ring are sectors; drawn in the spares' draw alone, in a program of its own, they would leave the pieces' draw,
at one more spare asked for each piece whose first slice is one. The grid program's compile went from 0.9 to 2.0 s with
Kerr's equator in its text (`lab.mjs shaders` on RTX; 3.8 s while each vertex halved its ring).
