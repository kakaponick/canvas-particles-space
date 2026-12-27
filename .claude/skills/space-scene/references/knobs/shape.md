# A shape: the field gathered into words, a path, a picture or a catalogue of real places

A settled shape shines by itself: a particle that stands still lays its light on its disc, and `shapeStir` with
`shapeStirRate` spreads that light round a small circle. Where it stands is said; its gathering takes
`shapeGather` seconds.

| What | Keys |
|---|---|
| The two shapes (text, path:, image: or points:; empty is the field) | `shapeA`, `shapeB` |
| How much it holds, of what share of the field, from how far | `shape`, `shapeShare`, `shapeReach` |
| From A to B | `shapeMorph`, `shapeStagger`, `shapeShuffle` |
| Place, height (a share of the frame, or metres), turn, depth, facing the camera | `shapeX`, `shapeY`, `shapeSize`, `shapeMetres`, `shapeTurn`, `shapeDepth`, `shapeFace` |
| Settling | `shapeGather`, `shapeBounce`, `shapeCore` |
| Grain | `shapeSpread`, `shapeStir`, `shapeStirRate`, `shapeStirSpread`, `shapeStirRateSpread`, `shapeStirClockwise` |

- The field the shape does not hold is the field's: a hole pulls it out to `gravityReach`, the whole field at
  its default, so at `baseSpeed` 0 the field round a shape stands still only with no hole (`blackHoleSize` 0)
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
  `baseSpeed` 0 it stands where it was let go until gravity moves it.
- Trap: let go into a pull, it falls toward the field's speed of light, where Doppler browns and dims a
  stroke -> a waterfall going dark a third of the way down. At Pull Falloff 0 the top speed is 1.04 Gravity
  / (1 - Inertia) px a 60th at 1080: hold it to about two thirds of light's (Inertia 0.92 at Gravity 1.2),
  and turn `particleDoppler` to 0 for a fall that is a picture, not a body near the speed of light.
- Along a film a shape switches at a key's second, [[0, "ТЫ"], [6, "path:..."]]; `shapeMorph` is what moves.
- A catalogue of real stars or galaxies is points: and its file's address in Shape A, whose description gives the
  format. Write its places in a unit of about the catalogue's own size: `shapeCore` is counted in it, so a place
  hundreds of units off takes seconds to reach.
  1. Set `shapeMetres` to the power of ten of that unit in metres (25 for 10^25 m), so `frameMetres` zooms it;
     `shapeFace` 0, so a circling camera sees its depth; `shapeGather` 0.001; `shapeBounce`, `shapeSpread`,
     `shapeStir`, `baseSpeed`, `blackHoleSize` and `minOpacity` 0.
  2. Set `numParticles` to the count of places or the next step above it (66 000 for a full file of 65 536): the places
     are handed out by the particles' numbers, so with fewer some of the catalogue is missing.
  3. Take `shape` to 1 while `baseBrightness` is 0, then light it. Done when the preview's Picture lines count no
     particle in flight.
  4. Change to another file in `shapeA`, its `shapeMetres` by a hold key on the same second, while `baseBrightness` is
     0: every particle jumps, and lit it draws a stroke across the frame.
- A long zoom into one body: nothing in the frame may move, or the picture is seen to be swapped. Make a points: file a
  stage of the zoom, #ordered after its address, each of 65 500 places at most and the field of as many particles. At
  `shapeStagger` 1 run `shapeMorph` to 1 and back to 0 in turn, a stage each way, and change the file it has just left;
  on the way back the particles go over in the reverse order. Each file gives a new place only to a particle whose old
  one has by its moment left the frame or gone behind a wall (`films/sponge/dive.py` makes the files,
  `films/sponge/clips/05_dive.js` plays them).
- A computed motion played by the field, at any pace: a points: file a stage, #ordered after its address, particle n the same in
  each, 65 500 places at most and the field of as many particles. At `shapeStagger` 0 run `shapeMorph` to 1 and back to 0 in
  turn, a stage each way, and change the file it has just left. Between two stages a particle goes straight, so write a turning
  body in axes that turn with it and give the turn back by `shapeTurn`, stepped from 180 to -180 (`films/flat_galaxy/clouds.py`
  makes the files, the function play of its clip 4 plays them, forward only).
- Trap: zoomed out, a catalogue's places crowd together and stop streaking, each laying its light on one spot -> the
  frame burns out. Lower `baseBrightness` as the frame grows, and as the camera slows, which stops the streaks at any
  zoom (`films/tenfold` at 48 s, from 6 to 0.7), read off stills. A crowd left behind keeps its brightness as
  `baseBrightness` falls in proportion to its area on the frame (slower where it is to gather into a bright point, as
  there from 38.5 s), while `particleLightSpread` rises from 0.6 at 700 pixels wide to about 4 at 70: the frame's layer
  of light drops strokes far fainter than their sum, so tens of thousands of equally bright ones dim and turn yellow.
- A web of filaments and voids reads in a slice of the catalogue a few degrees thin, face on: in the whole volume the
  crowd in front and behind fills its voids.
- Trap: a shape at the hole's depth or beyond is seen through the lens -> bent round the Einstein ring, its
  middle hidden by the shadow. Stand it clear (`shapeX`, `shapeY`, or `blackHoleX`), bring it in front
  (`shapeDepth` below 1), shrink the hole, or switch the lens off (`lensingEnabled` false).
