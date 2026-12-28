# A shape the field gathers into

Matter told where to go, in the field itself, taken from round the shape as a hole takes what is near it. With Shape (`shape`) above 0 and a shape in Shape A or Shape B, a particle whose own number (`ownShape`) is below Shape times Shape Share, seen within Reach of the shape, leaves the flight for a fourth loop, `stepShape` in `src/lib/step_shape.ts`, picked in `main` (`field_step.ts`) by `shapeTakes` (`step_claim.ts`), behind `shape_held`, the first number of `u_shape`. The scene lays the shape's numbers (`layShape`, `ShapeStep` of `step_shape.ts`) beside the step's, which carry only the share it holds (`shapeHeld`), and the renderer hands the step's runner the shape's census (`shape_census.ts`) as what a step may claim (`FieldClaims`). The rest of the step does not run for it, so what a shape holds costs no more than the flight.

Gated: at Shape 0, or with no shape's places, `shape_held` is 0 and the step does one comparison a particle; nothing is uploaded and no census is taken. A shape that holds as it held the step before takes no census either: it claims nothing.

## Its places are handed over

A shape is text (`src/lib/shape_spec.ts`).

- `src/lib/shape_table.ts` draws it on a 2D canvas, by the processor (`willReadFrequently`), so its places are the same every time: words as the title is drawn (`renderTitleSprite` in `title_draw.ts`, in the title's look as it stands), a path filled, a picture read as a film's pictures are (`readPicture` in `src/lib/picture.ts`).
- A worker (`shape_worker.ts`) spreads 65 536 places over the drawing (`shape_spread.ts`), one to a grid square, as densely as the drawing is light, and lays them along a Hilbert curve (`SHAPE_CURVE` cells a side) over its box's square; the grid takes at most 2 million tries, so a shape of little ink holds fewer places.
- A file of places in space (`points:`) is not drawn: the worker takes its places as they are (`placesOf`), three floats
  each, orders them along the same curve by where they stand across and down, and gives them a cell of 0, so a particle
  stands at its place and not somewhere in a square round it. A drawn shape's places have a depth of 0.
- `#ordered` after the address of such a file keeps the file's order in place of the curve's: with as many particles as places, particle n stands at
  place n (`placeRank`), so a film's own script says where a morph carries each. At Stagger 1 a particle goes over as
  Morph passes its own number in `shapeMine`, so a morph run back takes them in reverse (`moments` in
  `films/sponge/dive.py` works the numbers out).
- A shape with no places yet keeps the last its slot showed.

Reads: the scene reads no window. The page makes a table the first time a shape is written, and its words again when the title's look changes; a film's render makes every shape the film writes before its first frame, in the film's title look; each goes to `scene.setShape`. The scene keeps them by their text (a film's for its life; `shape_library.ts`) and sends the two a frame shows to unit 15 (`shape_census.ts`) only when they change.

## It claims what the viewer sees near it, as it comes to hold it

How far the shape reaches a particle (`shapeSpot`) is reckoned where the particle is seen on the shape: its camera's ray carried to the shape's plane (`seenAt`, `ontoShape`), so a particle at any depth seen by the shape is near it.

- The shape reaches it by all of it over its box, thinning with the distance from the box to none at Reach, in the shape's height.
- A particle is claimed in the step in which Shape times Shape Share passes its own number over that reach, or a morph passes its share of the way (`shape_heldBefore` and `shape_morphBefore` of `u_shape` hold the step before's). One not reached at the step before while the shape held stays the field's while it holds, so a flight runs on through a shape and the shape is no sink.
- A step run by a variant without the shape's text, which the page takes while the driver compiles the shape's own, claims nothing and leaves the shape as holding none (`send` in `shape_census.ts`), so a shape turned on on the page gathers from the first step of its own variant.
- The claim lives in the record's second float of `look` (`CLAIMED` plus the rank; 0 is the field's, which rebirth, a newborn and a particle let go write), so a particle keeps its place however it moves; its pulse pace is its own number instead (`ownPulse`).

## Its rank is its spot's, counted

A claimed particle's spot along the shape's curve is where it stands, laid onto the box's rim when outside it.

- A census in the same frame before the step (`count` in `shape_census.ts`, which the step's runner asks only for a step that may claim) counts into 64 × 64 texels (`shapeCensusVertexShaderSource`, float blending, `EXT_float_blend`) each particle the shape is still to claim, in the bin of 16 × 16 curve cells its spot falls in (its own number and the reach tell exactly whether it is claimed by the time the shape holds Shape Share), and each it goes on holding, in the 4096th of the ranks its rank falls in.
- The rows are summed, then each texel's counts before it (`shapeTallyFragmentShaderSource`), and a claim (`claimRank`, unit 19) takes the share of what is to come before its spot along the curve, its place in the bin by its own number, laid over the ranks the held particles leave free, in order.
- So what a shape claims fills its places evenly however the field round it lies, each taking the free place nearest its spot along the curve: the matter nearest the shape gathers in a short way. The ranks come from the records alone, so a film's seek finds them as its play did.
- The census counts particles, not their chances: a weight by the share the shape reaches crowded some places and emptied others once a shape gathered again what it had let go (the "Т" of "ТЫ" went missing).
- The curve's quadrants still show as a faint cross while a wide Reach gathers a hollow shape.
- Shuffle moves its rank in B along the curve, Stagger spreads the moment it starts a morph (`shapeMine`).
- Places in space are not claimed so: one place is one star, which a camera need not see. Every particle is reached
  wherever it stands (`shapeInSpace` in `shapeSpot`) and its rank is its number's (`placeRank`), so as many particles as
  places fill every one, fewer have one each, evenly along the curve, and more share them out evenly.
- An empty slot is the field: what has gone less than half way from an empty A, or more than half way to an empty B, is let go (`shapeHolds`).

## It falls in as toward a hole, and the spring settles it

A particle is drawn to its place as by a damped spring, its motion worked out in closed form over the step, the same at any frame rate; its rate is 6 over Gather and its damping 1 less Bounce.

- Beyond Core of its place (the distance taken where it is seen on the shape's plane), the spring's rate falls so the pull falls as a hole's does by Pull Falloff, taken at the step's start: the nearest fall in first and fastest, the farthest drift in slowly and dim, and one far behind its place but seen on it comes up out of the depth at the spring's pace.
- Places in space (a cell of 0) lie off the shape's plane, so there the distance is the way to the place itself: on the
  plane, a place seen near the plane's horizon lies endlessly far and its pull would die.
- A small circle round its place (Stir) is added after the spring, which does not see it: it spreads a settled particle's light round its place, which at Stir 0 lies on the particle's disc. Its size, pace and way are each particle's own, spread by Stir Spread, Rate Spread and Clockwise.

## Laid on the screen at its depth

The shape's frame (`shapeFrame`) is its middle and size on the screen carried into the scene at Depth of the black hole's, which the camera at rest sees as written; Face Camera carries it through the transpose of the camera's pose, so it faces the camera as it stands.

- With Metres (`shapeMetres`) above its lowest, the shape's height is so many metres of a frame whose short side is Frame
  Size (`metresOnScreen` in `flows.ts`, the flows' own measure) in place of Size, so a journey through the powers of ten
  zooms a map of real places.
- A frame that faces a moving camera carries its particles along: their places and speeds in the frame the camera faced before are carried into this one before the spring runs, so the spring sees only motion in the shape, and the light is the move from where it was carried to.
- Strokes are seen as `stepSpace` sees them, through one function (`seenStroke`: both poses, the near cut, its own move through this frame's camera).

## Let go where it stands

A particle keeps its speed share while held and goes back to its loop with it, and with the spring's speed under Inertia.

- A blast's reveal, the front layers and the lens act on it as on the rest of the field.
- No horizon takes what a shape holds: the holes leave it alone while it is held (a film keeps the field from a hole's pull by holding it in a shape), and one let go inside a horizon is taken by the first round of `stepSpace`.
