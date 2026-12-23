# A shape: the field gathered into words, a path or a picture

Settled, a shape is lit by its particles' own circling, `shapeStir` times `shapeStirRate`: at either 0 it
stands dark. Where it stands is said; its gathering takes `shapeGather` seconds.

| What | Keys |
|---|---|
| The two shapes (text, path: or image:; empty is the field) | `shapeA`, `shapeB` |
| How much it holds, of what share of the field, from how far | `shape`, `shapeShare`, `shapeReach` |
| From A to B | `shapeMorph`, `shapeStagger`, `shapeShuffle` |
| Place, height, turn, depth, facing the camera | `shapeX`, `shapeY`, `shapeSize`, `shapeTurn`, `shapeDepth`, `shapeFace` |
| Settling | `shapeGather`, `shapeBounce`, `shapeCore` |
| Grain | `shapeSpread`, `shapeStir`, `shapeStirRate`, `shapeStirSpread`, `shapeStirRateSpread`, `shapeStirClockwise` |

- The field the shape does not hold is the field's: a hole pulls it out to `gravityReach`, the whole field at
  its default, so at `baseSpeed` 0 the field round a shape stands dark only with no hole (`blackHoleSize` 0)
  or a reach that ends short of the shape.
- Words take the title's look (title.md): its face (`unbounded`, `orbitron` or `geistMono`), capitals,
  `titleWeight`, `titleTracking`, `titleLineHeight`; a film's shapes take the film's title look. `orbitron`
  has no Cyrillic: Russian words in it fall to the machine's own face.
- An SVG written in a film script goes in as 'image:data:image/svg+xml,' + encodeURIComponent(svg); a file
  of the film's folder by its path. A long word is as wide as its letters make it: give it a smaller
  `shapeSize`.
- How many particles a shape gets is the field seen round it at every depth: one at the middle of the frame,
  where the far field crowds toward the vanishing point, takes many; one off to the side, fewer. For a
  denser grain raise `shapeShare`, `shapeReach` or `numParticles`.
- Gathering out of the standing field (`baseSpeed` 0): a ring 40% of a 1080p frame high, `shapeReach` 1 and
  `shapeShare` 1, gathers within 2.5 s of a 1 s ramp of `shape`, nearest first, leaving the field round it
  dark. A `shapeReach` from about 1 on a hollow shape shows the curve's quadrants as a faint cross of four
  lobes for half a second of the gather.
- A narrow gap in a letter (the opening of a bold С at 18% of the frame a line) closes up: give words room.
- Letting go into the flight, the shape rushes at the viewer, its outline readable for a second; at
  `baseSpeed` 0 it stays dark until gravity moves it.
- Trap: let go into a pull, it falls toward the field's speed of light, where Doppler browns and dims a
  stroke -> a waterfall going dark a third of the way down. At Pull Falloff 0 the top speed is 1.04 Gravity
  / (1 - Inertia) px a 60th at 1080: hold it to about two thirds of light's (Inertia 0.92 at Gravity 1.2),
  and turn `particleDoppler` to 0 for a fall that is a picture, not a body near the speed of light.
- Along a film a shape switches at a key's second, [[0, "ТЫ"], [6, "path:..."]]; `shapeMorph` is what moves.
- Trap: a shape at the hole's depth or beyond is seen through the lens -> bent round the Einstein ring, its
  middle hidden by the shadow. Stand it clear (`shapeX`, `shapeY`, or `blackHoleX`), bring it in front
  (`shapeDepth` below 1), shrink the hole, or switch the lens off (`lensingEnabled` false).
