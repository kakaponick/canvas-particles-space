# Recipes, with their causes

Long exposure, the hole drawing with its own pull:

```json
"settings": { "trailIntensity": 0, "baseSpeed": 0, "numParticles": 60000, "gravityReach": 8, "gravityStrength": 10.5, "orbitalStrength": 260, "gravityInertia": 0 }
```

`trailIntensity` 0 lets nothing fade, and at `baseSpeed` 0 and `gravityInertia` 0 only what the pull moves
while it pulls draws a stroke, so the picture keeps every path the hole bends; the strong swirl winds those paths into knots round the hole.
Move the hole along a path, and bring `trailIntensity` up at the end to let the drawing fade.

A rosette of precession:

```json
"settings": { "orbitEccentricity": 0.7, "orbitTrail": 60, "orbitSize": 5 },
"tracks": { "orbitCount": [[0, 1], [8, 3, "hold"], [16, 8, "hold"], [24, 20, "hold"]] }
```

The orbiting stars feel gravity with the Schwarzschild radius cut out of Newton's law, so an eccentric
orbit's ellipse turns a little further round on every pass, as S2's does; the long trail keeps every pass,
and the turned ellipses lay a rosette. A smaller or more eccentric orbit turns faster.

Stars swallowed one by one, each lighting the ring: grow `horizonScale` from 1 to 5 over the last seconds,
past the stars' closest passes.

The lens explained: `gridSky` on, `baseBrightness` down to about 0.3, then keyframe `cameraMoveIn` in 3D:
the camera comes nearer and the ring, its mirrored image and the photon rings show as a hole that does not
spin makes them (a film reads the ring as `einsteinRadius`); a cut of `lensingEnabled` shows the sky
unbent beside it.

A merger: the keys, the ease and the wave strengths are knobs/companion.md; show it on the sheet. Look at
the frames half a second either side of the merger: that is where the hole is an oval and the wave is at
its peak.

A body over a hole (a planet, a star) keeps the hole and its well and covers the hole's shadow:
- Leave the hole formed: a hole at `blackHoleFormed` 0 takes the sheet's dent, its rings and every
  `{ hole }` place with it. `ringFormed` 0 alone keeps the ring off the picture's edge.
- Draw the body's picture from the chapter card's last second (`at(1.6, ...)`) for as long as the hole is
  there, at a radius of about 1.05, which covers the shadow from above and from the side at tilt 68; the
  shadow is wider than the picture's disc from some angles, so widen the picture or shrink
  `blackHoleSize` when a rim shows.
- Turn off what the body could not have: `gravityRedshift` 0, `gridThroatGlow` 0, `gridLight` 0 (the
  Earth's well is a billionth of a black hole's; the throat glow also washes out white marks on the wall),
  and `gridClearing` with `gridClearingEdge` 0, which otherwise cut a dark disc where the hole is seen
  when the picture stands below it in the well.
- `films/fourth_dimension_pop/clips/06_above.js` and `films/infographic_style/infographic_style.js` do it.

A galaxy on the sheet sits in a shallow dish, since the sheet's dent is a black hole's throat at any depth:
the hole small (size 3) and its well widened as many times (Well Width), depth 1.2 of the old radii; the core
a soft oval in the disc's plane wider and taller than the shadow; seen from 76 degrees, so a mass under the
sheet hangs clear below the disc; the disc's count swept at the framing (2 500). A dish with no throat is a
star's or a planet's surface (`neutronSurface` alone, or `planet` with `planetSurface`). The third picture of
`films/fourth_dimension_pop/clips/10_more.js`.

A small black hole beside words, quiet: the field at `baseSpeed` 0 lights only as noise round a small hole,
since its light is its speed. One flow falling in and winding instead (`flowA` 1.8, From 7, To 0.8, Spread
4, Swirl 0.8, the field off), its count swept at the framing: 3000 read as a spiral round the shadow, 5000
and up a disc that pulls the eye. A ring flow (From equal to To) beside it draws a solid tube.
`films/fourth_dimension_pop/clips/12_known.js`.

## A pull back over orders of magnitude

The film's `powers` is the journey (FILM_GUIDE, `space_guide`): its keys are the log of the frame's short side
in metres, `frameMetres`, which glides through them as a camera's key does, slowing at each stop and never
turning back between two that go the same way, and every body of the world is met on it at its true size,
grown out of a point and gone as it fills the frame: the Earth, the Sun and its neighbours, the Milky Way
of three flows with the hole at its middle, the galaxy maps, the cosmic web, the wall of the plasma, and
inward a man, a cell, an atom's cloud. The ruler is the lensed grid in powers of ten with a counter and a bar
one cell long; the counter stands only where the journey slows to a power in 0.45 s or more, so a stop is
where a number is read. Nothing of it is a track of yours: write the stops and the words.

```js
film({ size: '1080p', warmup: 0, settings: { baseSpeed: 0, scaleFlight: 0.053, blackHoleSize: 0 } })
const scale = powers({ keys: [[0, 27.2], [4, 25.2], [7, 21.3], [9, 21], [15, 9.1], [22, 0.3], [31, -10]] })
wait(scale.when(4.73e20, 0.3))   // the Milky Way's radius is 0.3 of the short side
caption('The Milky Way', 2.2, { at: [0.5, 0.86] })
```

- A stop is two keys a little apart (21.3 at 7 s, 21.0 at 9 s): the frame slows into the subject and holds
  it, where a single key passes it at speed. Read the timeline: it names each body with the seconds it
  shows, so a body crossed in under a second is a stop to add.
- `scale.when(R, s, after)` is the first second, after `after`, that R metres is the share s of the short
  side (null if never; `after` finds the way back), `scale.share(R, t)` that share at a second, and
  `scale.L(t)` the frame's size: time captions and cues by them, never by hand.
- Words and shapes stand at a body with `{ metres: [dx, dy] }` from the `powers` middle; a shape of yours
  whose size is in metres takes `seen: [lo, hi]`, the shares of the short side its size shows between, and
  `least`, the smallest it is drawn, as the bodies do.
- `scaleFlight` flies the field with the frame's pace through the powers of ten: in while it shrinks, back
  while it grows (`flightDirection` turns the flight round on its own), dark where the frame stops.
- A flow of your own that stands for a thing of the world is measured in metres (`flowAMetres`, knobs/flows.md): `frameMetres` alone zooms it, with or without a hole. `powers.flows` gives which flow plays which
  role, or `null` to leave a role to you.
- A key the film sets or moves itself is the film's: a film that sets `starsBrightness` has its own stars.
  A flow `powers` borrows only while the atom or the Milky Way shows and gives back after, so the film's
  own flows can stand for other things at other stops (a disc round Cygnus X-1 before, a cluster's infall
  after, `films/scale/clips/01_space.js`); where the film lights that flow while the body shows, the role
  is left out and the notes say so (`powers.flows` gives it another).
- A black hole of your own at a stop is `blackHoleSize` keys, gone below a speck and grown from where it
  is, never popped in; leave it before its shadow is 2% of the frame, or a dot sits in the middle of the
  next subject.
- Budget the stops before writing them: a film is at most an hour (3600 s), but a dive held to a few minutes
  keeps its pace, and every order of magnitude wants a subject, so a stretch of several orders crossed in
  seconds with nothing named in it is a gap the viewer sees (the Milky Way to the universe was once five
  seconds over six orders).
- Shapes lie over `fade`: end every shape of yours before the closing card, or it stays on the black.

What `powers` draws, and why, for a body it does not have yet:

- Past the Milky Way the galaxies are real: a catalogue map (`films/pictures/galaxy_map.py` draws one from
  UNGC and 2MRS on the supergalactic plane, where the nearby universe lies flat) in levels a power of two
  apart, each strongest where its pixel is the frame's and sharing the frame with the next between, as
  mipmaps do. A galaxy is a disc of its own size on every level, a point once smaller: a dot of a fixed
  pixel size on each level grows fourfold every time the next level comes in. A flux-limited survey thins with
  distance and puts us in the middle of a ball: weight each galaxy by the light the survey misses at its
  distance, and fade the map where the survey ends. Past that the cosmic web layer goes on round it
  (`cosmicWebHole`), its voids at their real width, until they merge into an even glow.
- Everything that has a size is drawn at it and shrinks with the pull back, as it comes in too: a dot or a
  marker of a fixed radius stays while the rest shrinks a hundredfold (a Magellanic Cloud bigger than the
  Milky Way). Below two pixels a thing is a point and stays one. A glow is a value no wider than half what
  it lies round, or a shrinking body keeps a halo of fixed size.
- A flow over a real map is a hint of motion, faint: a dense one covers the galaxies it claims to move.
  Symmetric arms read as a spiral galaxy, not as filaments; a fall from all round (Arms 0) is the infall.
- The background stars are at infinity, right while the frame is the Solar System's; among the stars
  themselves they must close in, so they fade and the real neighbours stand as dots by their distance and
  galactic longitude, with longitude 0 pointing where the Galaxy's centre comes in.

A blast in slow motion: `lightCrossTime` a few times the real one (at 4 the light takes 3.4 s from the
middle of a 16:9 frame to its corner) and `matterSpeed` low, so the light takes seconds to cross the frame,
with whatever forms after it (`blackHoleFormed`, `ringFormed`, the title's leaving) keyed later to match; or
the clock's own track run slower than a second a second (`films/rapid/rapid.json`).
