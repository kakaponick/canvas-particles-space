# A shape the field gathers into

Matter told where to go, in the field itself, taken from round the shape as a hole takes what is near it. With Shape (`shape`) above 0 and a shape in Shape A or Shape B, a particle whose own number (`ownShape`) is below Shape times Shape Share, seen within Reach of the shape, leaves the flight for a fourth loop, `stepShape` in `src/lib/step_shape.ts`, picked in `main` (`field_step.ts`) behind `shape_held`, the first number of `u_shape`; the rest of the step does not run for it, so what a shape holds costs no more than the flight would.

Gated:

- At Shape 0, or with no shape's places, `shape_held` is 0 and the step does one comparison a particle; nothing is uploaded, and no census is taken.
- A shape that holds as it held at the step before takes no census either, since it claims nothing.

## Its places are handed over

A shape is text (`src/lib/shape_spec.ts`).

- `src/lib/shape_table.ts` draws it on a 2D canvas: words as the title is drawn (`renderTitleSprite` in `title_draw.ts`, in the title's look as it stands: its face, capitals, weight, tracking and line spacing), a path filled, a picture read as a film's pictures are (`readPicture` in `src/lib/picture.ts`).
- A worker (`shape_worker.ts`) spreads 65 536 places over the drawing (`shape_spread.ts`), one to a square of a grid, at a place of its own in it, as densely as the drawing is light, then lays them along a Hilbert curve (`SHAPE_CURVE` cells a side) over the square its box stands in; the grid takes at most 2 million tries, so a shape whose ink is a small share of its box holds fewer places.
- A shape it has no places for yet keeps the last its slot showed.

Reads:

- The scene reads no window: the page makes a table the first time a shape is written, and its words again when the title's look changes, and a film's render makes every shape the film writes before its first frame, in the film's title look, each handing it to `scene.setShape`; the scene keeps them by their text, a film's for its life, and sends the two a frame shows to unit 15 (`field_feedback.ts`) only when they change.

## It claims what the viewer sees near it, as it comes to hold it

How far the shape reaches a particle (`shapeSpot`) is reckoned where the particle is seen on the shape: its camera's ray carried to the shape's plane (`seenAt`, `ontoShape`), so a particle at any depth seen by the shape is near it, the field behind a shape and before it as well as beside it.

- The shape reaches it by all of it over its box, thinning with the distance from the box there to none at Reach, in the shape's height.
- A particle is claimed in the step in which Shape times Shape Share passes its own number over that reach, or a morph passes its share of the way (`shape_heldBefore` and `shape_morphBefore` of `u_shape` hold the share held and the morph of the step before). One the shape held by those at the step before with no claim was not reached then and stays the field's while the shape holds, so a flight runs on through a shape that holds and the shape is not a sink.
- The claim lives in the record's second float of `look` (`CLAIMED` plus the rank; 0 is the field's, which rebirth and a newborn write, and which a particle the shape lets go takes back), so a particle keeps its place however it moves; its pulse pace is its own number instead (`ownPulse`).

## Its rank is its spot's, counted

A claimed particle's spot along the shape's curve is where it stands, laid onto the box's rim when it stands outside the box.

- A census taken in the same frame before the step (`takeCensus` in `field_feedback.ts`, only for a step that may claim) counts two things into 64 × 64 texels (`shapeCensusVertexShaderSource`, floats added up, which takes `EXT_float_blend`):
  - each particle the shape is still to claim, in the bin of 16 × 16 curve cells its spot falls in (one it does not hold, did not pass over at the step before, and claims by the time it holds Shape Share, which its own number and the reach there tell exactly),
  - and each particle it holds and goes on holding, in the 4096th of the ranks its rank falls in.
- The rows are summed, then each texel's counts before it (`shapeTallyFragmentShaderSource`), and a claim (`claimRank`, unit 19) takes the share of what is to come that stands before its spot along the curve, its place within the bin its own number, and lays it over the ranks the held particles leave free, in their order.
- So what a shape claims takes its places evenly however the field round it lies (a narrow field, one a hole has thinned, one the shape let go of a moment ago), and each takes the free place nearest along the curve to its spot: the matter nearest the shape gathers into it a short way.
- The ranks come from the records alone, so a film's seek finds them as its play did.
- The census counts particles, not their chances: one that weighed each particle by the share the shape reaches it by held only while a particle's own number had nothing to do with where it stood, and a shape that gathered again what it had let go (whose numbers, low, stand together) crowded some places and left others empty, the "Т" of "ТЫ" gone.
- The curve's quadrants still show as a faint cross while a wide Reach gathers a hollow shape.
- Shuffle moves its rank in B along the curve, Stagger spreads the moment it starts a morph (`shapeMine`).
- An empty slot is the field: what has gone less than half way from an empty A, or more than half way to an empty B, is let go (`shapeHolds`).

## It falls in as toward a hole, and the spring settles it

A particle is drawn to its place as by a damped spring, its motion worked out in closed form over the step, so it is the same at any frame rate; its rate is 6 over Gather and its damping 1 less Bounce.

- Beyond Core of its place, the distance taken where the particle is seen on the shape's plane, the spring's rate falls so the pull, the rate squared times the distance, falls as a hole's does by Pull Falloff, and the step takes the rate as it stands at the step's start: the nearest particles fall in first and fastest, the farthest drift in slowly and dim, and one far behind its place but seen on it comes up out of the depth at the spring's pace.
- A small circle round its place (Stir) is added after the spring, which does not see it, since a particle that stands still draws nothing: the circle is a settled shape's light, by the law of every stroke. Its size, pace and way are each particle's own, spread by Stir Spread, Rate Spread and Clockwise.

## Laid on the screen at its depth

The shape's frame (`shapeFrame`) is its middle and size on the screen carried into the scene at Depth of the black hole's, which the camera at rest sees as written; Face Camera carries it through the transpose of the camera's pose, so it faces the camera as it stands.

- A frame that faces a moving camera carries its particles along: where a particle stood in the frame the camera before faced, and its speed, are carried into the frame this one faces before the spring runs, so the spring sees only its motion in the shape, and its light is its move from where it was carried to.
- Strokes are seen as `stepSpace` sees them, through one function (`seenStroke`: both poses, the near cut, its own move through this frame's camera).

## Let go where it stands

A particle keeps its speed share while held and goes back to its loop with it, and with the spring's speed under Inertia.

- A blast's reveal, the front layers and the lens act on it as on the rest of the field.
- No horizon takes what a shape holds: the holes leave it alone while it is held (a film keeps the field out of a hole's pull by holding it in a shape), and one let go inside a horizon is taken by the first round of `stepSpace`, whose first move starts there.
