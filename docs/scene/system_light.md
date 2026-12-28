# A star system's bodies as they are drawn

The stars, planets and moons of Star System, which `src/lib/system_motion.ts` moves. `src/lib/system_light.ts` lays a frame's numbers (`layStarSystem`), `system_shaders.ts` holds the programs, `system_pass.ts` draws them (`createSystemHand`). Lengths are the motion's: the main hole's Schwarzschild radii before it grew. What a law leaves out stands with its three facts in the header of the file that holds it.

## A body is a ball, each point of it drawn where the rays show it

The vertex shader lays a lattice of points on the ball and moves each to its image by the field's own `imageShift` ([front.md](front.md), "The image"), the primary image and the second, each a draw. Where Ray Image is off or no hole stands it is the straight projection.

- **The lattice is cut by half planes about the line from the camera through the hole's middle**, the one line a hole draws out into a ring: a body behind the hole closes into its ring, and no triangle crosses the shadow. A half plane's ends stand a hair off the line, so each lies on its own side of the ring; where nothing is drawn out (Ray Image off, no hole) they stand on it, or the face has a hole in its middle.
- **It is laid on the ball the hole's well has not shortened**, about the line the shortening takes to the camera's own (`unshrunk`): laid about the camera's own line, a body behind the hole and a little off that line would be drawn across the shadow.
- **The limb is the pixel's, not the lattice's**: a pixel's ray passes the body's middle at a distance no point along the ray changes, which the lattice hands on exactly. The normal, the terminator and the share of the pixel covered come of it, so a coarse lattice shows nowhere.
- **Its own mass bends the light of its face**: a body of the radius R is seen R / sqrt(1 − r_s / R) wide (`facedRadius`) and round its limb (`faceTurn`), one of three of its Schwarzschild radii 1.22 times its size and 29 degrees past the limb. Its `place` holds the size it is seen at and `well` its own radius, so what reads how large it looks takes the first, what stands on its ground the second. The sky beside it is bent by the same mass (`star_system.md`, "The sky is seen bent by their mass") and ends where the face begins.
- **An image thinner than a pixel** is drawn a pixel and a half wide with its share of the light.
- **A pixel is the body's from half covered** (`HOLDS`): the layers under it keep no shares, and an edge that took less than it left out showed as an outline.
- **Over another body** (`over`) a pixel less than half covered is laid too: left out, as it is where nothing stands behind, it made the
  edge of a world before a star a stair.
- **One before the holes that the camera's plane cuts** (`straight`) is drawn by straight rays, so a camera comes down to its surface with
  a hole in the scene too.
- **An edge brighter than white** is lit so that the picture the composite's knee makes of it goes as the share covered, not its light: a half covered pixel of a hot star would show as white as a whole one.

- **A body in a hole's stead covers that hole's shadow** and is seen where the hole is: its own hole neither hides it nor bends its image again (`u_bodyLattice_stead`, `sendHoles`), the other one does both.

Reads: `scene.frame.system`; the holes as the step sees them (`StepSettings`), the outlines, Ray Image's and the light time's tables.

Checked: "A body is seen as large and as far round its limb as its own mass bends the light of its face" holds the shader's text to light followed round the ball, down to 1.25 of its Schwarzschild radii; "A body's lattice leaves no gap in its face" runs the vertex shader's main and looks for a point of the face in no triangle, with a hole, beside, before and behind one, and with none, and for a triangle over the shadow with the body behind the hole and a little off its line.

## A body is drawn where its light left it

Each image shows the body where it stood when the light the camera sees now left it, counted from the light of the pivot's depth, as the field's matter is.

- The main thread guesses that light's time (`lightGuess`) and carries the body there along its orbit (`conic`); the card solves the time by the field's own text (`lightDelay`) and carries the body on by its speed over the rest.
- **An orbit is Kepler's round all that is nearer the centre** (`layRounds`): a pair of bodies that hold each other turns about its own middle (`pairUp`), and the heavy ones carry the centre the other way.
- A world sees its stars, and what stands before them, where their own light left them, turned by its motion (aberration).
- **A body that was taken is drawn until its last light has come** (`Kept`), and one that took another keeps its old size as long.

Checked: "A body is drawn where its light left it" holds each image to the system flown there by its own law; "A body that was taken is drawn until the light it gave off before has come".

## A star's face is a black body seen to an optical depth of one

T^4 = T_eff^4 (3/4 mu + 1/2) at the cosine mu from the zenith (Eddington's grey atmosphere), so the limb is darker and redder whatever Detail says. Its light is a black body's to the eye over one of 5800 K (`starShine`, on `starLight` of `black_body.ts`).

- **Light is a star's exposure.** At 3700 K a face is 0.08 of one at 5800 K, at 15 000 K 19 times it, so a picture that holds both sets each one's Light (6 and 0.07): at 1 the hot one burns out to white and the cool one is brown.
- **Temperature is what a far eye sees of the star at rest**: the climb out of its own well is in it, the hole's is not.
- **Grain and spots are Detail's**: cells as fine as the picture holds and never finer than nature's 700 to the radius, one fineness giving way to the next as the star comes nearer; their depth goes as the heat's fourth power, and they fade from 6200 K to none at 8200. A body's seed is its place in the list.

A neutron star's face is another program on the same lattice ([neutron_star.md](neutron_star.md)).

## A world shows the light of the system's stars alone

Each star throws R^2 light Y(T) / d^2 on it, Y the black body's brightness, over the ground's horizon as much of the star's disc as stands there (`starOver` of `world_light.ts`), less what another body covers (`discsOver`): the terminator, the phases, the penumbra and the eclipses are one sum (`litBy`).

- **Its level is an exposure of its own** (`shineLevel`): 1 for the list's brightest star at the least Closest of the dark bodies that go round it, or of those round the centre where it has none. The brightest star's Light is in that level, so it moves the star's face and leaves its worlds as bright; a dimmer star's moves what it throws too; a world is brightened beside its star by its own Light. Brightness raises every face alike.
- **Which bodies may shade a world** the main thread says (`shadesOf`), those that reach into the cone that touches the star and the world, so a pixel asks no other.
- **Its ground is its Colour's**: the bluer than red, the more of it is sea under clouds, with the colour the sea's; any other is dry plains and heights. Fill Light is light from every side.

Checked: "The light on a world is counted from the nearest world of the brightest star", "A star rises over a world's horizon as its disc does" (the shader's text in Node against the discs summed, as a card rounds it too), "A world is told of every body that may stand before its star".

## One shift, by the body's own clock

`layBodySeen` counts a body's motion as who stands still beside it does, with that observer's turn round a spinning hole and the climb out of the holes' wells; the shader turns it onto each point's own ray. Particle Doppler, Gravitational Redshift and Beaming are the field's knobs ([light.md](light.md), "One shift of light").

- **A world's light is shifted as its star's black body**, twice: from the star to the world on the main thread, from the world to the eye in the shader. Doppler Tint, a look for what has no heat, colours neither.

Checked: "A body's light is shifted by its own clock and its motion" holds a circle round a still hole and Kerr's to the metric's u^t.

## The field and the lines are laid under the bodies' depth

The bodies are drawn before the frame's strokes, with a depth beside their layer. While they are, the strokes and the lines are tested against it, so what stands behind a body is not laid and what stands before it is.

- **Depth is a place among what one ray meets**, not a distance (`ORDER_GLSL`): first what it shows the short way round a hole, by its distance, then what it shows the long way round, by the angle left to turn.
- **A stroke takes the place its light left** (`particleOrderedVertexShaderSource`), carried back from the record by the delay the step solved, along the speed it keeps, which the flight is in, and the carry of a growing space (`STOOD_GLSL`). With no hole a ray has no `b`, and its delay stands all the same.
- **The trails keep no depth**: where a body comes to stand they are taken, and from then on hold there only what passed before it; the stencil marks the pixels that were a body's a frame ago.
- **Every stroke goes to the layers in front while there is no hole**, which the composite lays over the bodies.
- **The composite lays the layer twice** (`SYSTEM_FAR_MAIN`, `SYSTEM_NEAR_MAIN`): a body behind what is drawn at the centre (its light below 0; the traced disc's plane parts them, the hole's middle, or with no hole the edge of the ball there: [bodies.md](bodies.md)) over the shadows and their rings and under the traced disc, any other over all that and under the layers in front.

Changes with it: another program that lays strokes or lines into the field's layers takes its order from `ORDER_GLSL`, and its framebuffer from the hand (`strokes`, `lines`); a new body of the composite says on which side of the bodies it stands.

Gated: with no list `layStarSystem` returns at once, no program is started and no texture given a size; the composite's two blocks stand under `u_system`. What it costs while on: `docs/frame_cost.md`, "A star system's bodies".
