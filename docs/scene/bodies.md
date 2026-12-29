# The bodies drawn by passes of their own, and what stands at the centre

A supernova and the dust its flash lights, a neighbour star and its gas, the Earth from a spacecraft, a galaxy and a star cluster: any number of them in one frame. `src/lib/bodies.ts` lists them, a row each; `src/lib/body_layer.ts` says what a pass answers (`BodyPass`) and holds the layers; `src/lib/composite_layers.ts` lays those over the scene. The **centre** is where the hole or what stands in its stead is. A star system's bodies, a pulsar's radio beams among them, are another path ([system_light.md](system_light.md)), and meet these below.

## Bodies lie in layers by their side of the centre, the farthest first

`drawBodies` (`particle_renderer.ts`) walks the rows and names no body: it asks which the frame shows, which can be drawn, how far each stands, and has the farthest lay itself first, each over what the layers hold.

- **What lies before the centre** is one layer, over the holes and the traced disc's place, under the particles in front.
- **What lies beyond it** is three, in this order from behind: the far half of a galaxy or a cluster, a neighbour's gas, a blast's. The first two are read straight, their passes having bent their own rays; the last through its share of the sky's bend (`bentShare`).
- **A neighbour that feeds a body of the list**, not the centre, goes over the list's own layer (`openSystem`; [neighbour_star.md](neighbour_star.md)).
- **How far a body stands** is a ball's or a blast's nearest place, a neighbour's own face, and of a galaxy or a cluster the middle of what lies before the centre. Bodies whose places are as near go by their rows.
- **No frame waits**: a body whose programs, maps or first picture are on their way is left out and counted (`LEFT`; `WAITS` where the page tells of it itself), and the composite's variant is started meanwhile.
- **A body alone writes the bytes it wrote with layers of its own**: the first into cleared layers is drawn with no blending.

A simplification, its three facts and its yes at the head of `src/lib/body_layer.ts`: gas is parted at one plane and laid body over body, not marched through together.

They stand beside everything else a frame draws: `compositeVariant` sums the layers with the traced disc and with an echo, a moving pair's too, and that variant reads the 16 samplers a shader may (`lab.mjs shaders` counts them). What lies before the centre is laid over the whole of a traced disc, its near half too: a simplification, its three facts and its yes at the head of `body_layer.ts`.

Reads: `BodiesInput`, each body its own part of the frame; `BodyCamera`, which `layBodyCamera` lays.

Changes with it: a new body is its file, its row of `BODIES` and its line in `scene_programs.ts`, which tells a film's programs from the settings.

Checked: `scripts/laws/centre.mjs`, the order on a stand-in of the context; `scripts/laws/film_programs.mjs`, the programs; stills by eye, from four sides.

Gated: with no body asked for nothing is made, bound or drawn, and the composite is the text without them.

## The list's bodies carry their own gas

A star system's bodies are laid into one layer of their own (`u_systemLayer`), the farthest first, each pixel its light and the share
it covers. What is gas round a body of the list (a near star's corona and loops, a giant's thin air) goes into that layer too, at
its body's turn, as light that covers nothing.

- **So the list's depth order is the gas's**: a nearer body, laid after, covers the corona behind it with its own soft edge; one
  farther off shows through it. Air that also dims what is behind it is light with the share it takes, the same way.
- **Gas takes no place in the bodies' depth**, by which the strokes, the lines and the beams are parted: the star's disc alone is
  marked there (`sunMarkFragment`), after its colours, which go over the farther bodies with no test.
- **The layer tells the two sides of the centre by the sign of the light.** Gas before the centre that goes over a body behind it joins
  that body's side (`veils`): added the other way it would darken the body.
- **Against the shared layers the list is parted at the centre**: a body behind it goes under what they hold before the centre, one
  before it goes over (`SYSTEM_FAR_MAIN`, `LAYERS_NEAR_MAIN`, `SYSTEM_NEAR_MAIN`). With no hole a body within an opaque blast's ball
  is behind it (`pastBall`).
- **It asks no variant of the composite**, so a traced disc and a moving pair's echo stay beside a near star.

A simplification, its three facts and its yes at the head of `src/lib/sun_pass.ts`: a body's gas is laid whole before or behind another
body, by which middle is nearer.

Changes with it: a new face with gas round it lays it at its body's turn.

Checked: stills of a world before the face, behind the limb and beside it, in white light and in 171 Å; one before the hole whose
corona goes over a world behind it.

## A galaxy and a cluster are parted by what stands at the centre

- **With nothing there** the whole of it lies under the field's trails, in their stead for the composite, which dims the sky by its dust.
- **With something there** each side is gathered by itself: a ray up to the place it passes the centre nearest, and on from there, turned by the hole and as far off it as it came (`PARTED_GLSL` of `galaxy_shaders.ts`). So matter right behind a hole is hardly moved, and the far side of a disc seen edge on is drawn out into rings.
- **Nothing is seen from within the hole**, or the body in its stead (`layCentreHole` of `galaxy.ts`): a ray ends where it goes in (`untilCentre`), a star inside is not drawn, and what stands outside keeps (1 - r_s / r)^2 of its light at the real Redshift and Beaming (`climbsOut`, `climbsOver`). So a hole as large as a galaxy leaves next to nothing of it.
- **The picture's curve works on both together** (`galaxyJoinFragmentShaderSource`): each side takes its share of the light shown, so with no bend the two are the whole.
- **Dust reddens what it dims**, by the share of the green in the alpha (`pastDust`), behind either half; the exception and its yes stand at the head of `src/lib/body_layer.ts`.
- **The far half is laid after Light Absorption**, a look of the composite's lens, whose light this is not (`LAYERS_WIDE_MAIN`).
- **On the page it lies behind the hole whole** until the driver has the variant that lays the layers (`partsAtHole`).

Two simplifications, their three facts and their yeses over `PARTED_GLSL`: the whole turn is taken at one place, by a still hole's series; the matter near a hole stands at rest and its light keeps its colour.

Changes with it: a new light of either body takes `climbsOver` on a ray or `climbsOut` at a place.

Checked: `scripts/laws/centre.mjs`, the turn against light's own integral, a star's image against its ray, where a ray goes into the hole and the share of its light a step keeps.

Gated: a galaxy with nothing at the centre is marched once; parted, twice, some 0.3 ms of an RTX 3070 of it the climb (`docs/frame_cost.md`, "The galaxy").

## An opaque ball at the centre hides matter

The Earth, or a star before its blast and the fireball until it clears, is one ball for the field's step (`layBall` of `src/lib/centre.ts`, `layEarth`; `step_ball.ts`, behind the gate `STEP_BALL`).

- **A stroke ends at the ball's edge** as the camera sees it. What the Earth's shadow darkens is the Earth's alone (`STEP_EARTH`).
- **With no hole matter is parted at the ball's edge** (`sortByCentre`), at the middle of a blast that hides nothing: what is nearer goes to the layers in front ([front.md](front.md)). With a hole there the hole parts it.
- **A body of a star system goes behind it** by the plane through that edge (`pastBall`), so a moon sets behind the Earth.
- **The real Earth is a row whose picture lies in the shared layer before the centre** ([earth.md](earth.md)), wherever the row stands: a body past its edge goes under that layer whatever hole is there, and its ball is laid where the row is. It leaves out a body that stands before a hole and behind the Earth at once: it is drawn under both. That holds but where the three lie on one line of sight; nature's would be a layer of its own, some 17 MB at 1080p and a read in the composite.
- **A body of the list lays no ball**: the strokes and the lines are tested against its depth.

Changes with it: a new law of the step that draws a stroke past `seenStroke` hides it by `ballOver`.

Checked: `scripts/laws/centre.mjs`, the ball against the fireball's width, a body before and behind it; `scripts/laws/earth.mjs`, a stroke hidden and shaded; `scripts/laws/gates.mjs`.
