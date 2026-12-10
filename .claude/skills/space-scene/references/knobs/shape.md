# A shape: the field gathered into words, a path or a picture

Settled, a shape is lit by its particles' own
circling, `shapeStir` times `shapeStirRate`: at either 0 it stands dark. Where it stands is said; its
gathering takes `shapeGather` seconds.

What a particle does: the shape takes the matter the viewer sees near it, as a hole would. Its reach is
reckoned where a particle is seen on the shape's plane, so a particle at any depth seen by the shape is near
it: all of `shapeShare` over the shape's box, fewer the farther from the box, none at `shapeReach` (in the
shape's height). As `shape` passes a particle's own number over that reach, the shape claims it where it
stands. Its place is the one its own spot stands for along the shape, counted so the claimed particles
fill the shape evenly, so each flies a short way and no path crosses the frame. It falls in as toward a hole,
the pull fading with distance beyond `shapeCore` by `gravityFalloff`, and a damped spring settles it within
the core, worked out exactly over each frame. One the shape came to hold beyond its reach stays the field's
while the shape holds: the flight runs on through it. Held, it is matter told where to go: the flight,
gravity, the spin's drag and the horizon leave it alone. Let go, it goes back to the field's laws where it
stands, with its flight speed share and, under `gravityInertia`, the speed the spring gave it. The field it
does not hold is the field's: a hole pulls it out to `gravityReach`, the whole field at its default, so
at `baseSpeed` 0 the field round a shape stands dark only with no hole (`blackHoleSize` 0) or a reach that
ends short of the shape.

| What | Keys |
|---|---|
| The two shapes, as text: words; path: and an SVG path's data; image: and a picture's address; empty is the field | `shapeA`, `shapeB` |
| How much of its matter it holds (0 none; a track gathers and lets go particle by particle), the share of the field round it that is, and how far round its box that field reaches | `shape`, `shapeShare`, `shapeReach` |
| From A to B, how far the particles take turns at it, whether it melts or swarms | `shapeMorph`, `shapeStagger`, `shapeShuffle` |
| Where its middle stands in shares of the frame, its height as a share of the frame's, its turn, its depth | `shapeX`, `shapeY`, `shapeSize`, `shapeTurn`, `shapeDepth` |
| The seconds a particle takes to settle, how far it runs past its place, where the pull turns from a hole's into the spring | `shapeGather`, `shapeBounce`, `shapeCore` |
| Its grain: the scatter round each place, the circle each particle runs, that circle's turns a second | `shapeSpread`, `shapeStir`, `shapeStirRate` |
| How unlike one another the circles are: their sizes, their paces, which way they turn | `shapeStirSpread`, `shapeStirRateSpread`, `shapeStirClockwise` |
| In 3D, how far it turns to face the camera | `shapeFace` |

- Words are drawn as the title is (title.md), in its look: its face (`unbounded`, `orbitron` or
  `geistMono`), its capitals, `titleWeight`, `titleTracking` and `titleLineHeight`. A film's shapes take the
  film's title look; on the page they are drawn again when the title's look changes. `orbitron` has no
  Cyrillic, so Russian words in it fall to the machine's own face.
- An SVG written in a film script goes in as a data URL, 'image:data:image/svg+xml,' +
  encodeURIComponent(svg); a file of the film's folder by its path, which the film server and the film mode
  hand to the page, as they hand over a graphic's picture. The shape's drawn box is its height: `shapeSize`
  0.45 is 45% of the frame's height, and a long word is as wide as its letters make it, so give it a smaller
  size.
- Gathering: a track of `shape` from 0 to 1 takes each particle near the shape at its own moment of the
  ramp. The standing field (`baseSpeed` 0) falls into it from round it in short strokes pointing inward, the
  nearest first, and leaves the field round it dark; in a lab film a ring 40% of a 1080p frame high, at
  `shapeReach` 1 and `shapeShare` 1, gathered out of the cloud round it within 2.5 s of a 1 s ramp, and the
  word "ДЫШИ" 25% high out of a band round it. `shapeCore` 0.15 left the field barely moving after 3 s; 1.5
  brought every particle in together, as the spring alone; at 0.5 the last of a word's particles were still
  streaming in 4 s after the ramp, so the default is 1. A wide `shapeReach` (from about 1 on a hollow shape
  such as a ring) shows the curve's quadrants as a faint cross of four lobes for half a second of the gather.
- How many particles a shape gets is the field seen round it, at every depth: a shape at the middle of the
  frame, where the far field crowds toward the vanishing point, takes many; one off to the side, fewer. For a
  denser grain raise `shapeShare`, `shapeReach` or `numParticles`, whose free particles stand as dots at
  `baseSpeed` 0. A particle from far behind its place, seen on it, comes up out of the depth at the spring's
  pace, since the pull falls with the distance seen on the shape's plane.
- Settled: each particle lays its light round its circle, so the shape is as bright as `lightEnergy` makes
  its particles and a smaller `shapeStir` gathers it onto fewer pixels; `trailIntensity` leaves each circle
  a dot. The rest of
  the field flies on round it. A narrow gap in a letter (the opening of a bold С at 18% of the frame a line)
  closes up: give words room.
- Letting go: `shape` back to 0 lets each particle go at its own moment. In the flight it streams on toward
  the camera from the shape's depth, so the shape rushes at the viewer, its outline readable for a second; at
  `baseSpeed` 0 it stays dark until gravity moves it. Trap: let go into a pull, it falls toward the field's
  speed of light (1.2 short sides a second), where the Doppler factor browns and dims a stroke -> a waterfall
  going dark a third of the way down. At Pull Falloff 0 the top speed is 1.04 Gravity / (1 - Inertia) px a
  60th at 1080: hold it to about two thirds of that light speed (Inertia 0.92 at Gravity 1.2), and turn
  `particleDoppler` to 0 for a fall that is a picture, not a body near the speed of light.
- A morph carries each particle from its place in A to its place in B. `shapeShuffle` 0 keeps its share of
  the way along both shapes' curves, so the shape melts, top left into top left; 1 sends it anywhere, and a
  morph is a swarm, a cloud brighter than either shape since it moves fast. `shapeStagger` 0 moves every
  particle at once; toward 1 they leave one after another. An empty slot is the field: a morph from an empty
  `shapeA` gathers out of the field, one to an empty `shapeB` lets go into it. For a third shape, write it
  into `shapeA` while `shapeMorph` stands at 1, then bring `shapeMorph` back to 0. Along a film a shape
  switches at a key's second, [[0, "ТЫ"], [6, "path:..."]]; `shapeMorph` is what moves.
- The lens: everything behind the hole is seen through its lens, a shape at the hole's depth (`shapeDepth`
  1) or beyond too, so a shape over the hole is bent round the Einstein ring and its middle hidden by the
  shadow. Stand it clear of the hole (`shapeX`, `shapeY`, or `blackHoleX`), bring it in front (`shapeDepth`
  below 1), shrink the hole (`blackHoleSize` 0 is none), or switch the lens off (`lensingEnabled` false).
- In 3D the shape stands at `shapeDepth` of the hole's depth: below 1 in front of the hole, above it behind.
  `shapeFace` 1 turns it to face the camera wherever the camera stands, and its particles are carried with
  it, so it holds still on the screen while the camera turns; 0 leaves it where the camera at rest (no turn)
  sees it, so the default 3D camera already sees it at an angle and a camera that circles sees it edge on.
  `shapeSpread` scatters in depth too: a slab that thick.
