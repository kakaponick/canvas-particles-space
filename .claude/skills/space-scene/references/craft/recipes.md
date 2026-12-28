# Recipes, with their causes

Long exposure, the hole drawing with its own pull:

```json
"settings": { "trailIntensity": 0, "baseSpeed": 0, "numParticles": 60000, "gravityReach": 8, "gravityStrength": 10.5, "orbitalStrength": 260, "gravityInertia": 0 }
```

`trailIntensity` 0 lets nothing fade, and at `baseSpeed` 0 and `gravityInertia` 0 only what the pull moves
while it pulls draws a stroke, so the picture keeps every path the hole bends; the strong swirl winds them
into knots round the hole. Move the hole along a path, and bring `trailIntensity` up at the end to let the
drawing fade.

A rosette of precession:

```json
"settings": { "orbitEccentricity": 0.7, "orbitTrail": 60, "orbitSize": 5 },
"tracks": { "orbitCount": [[0, 1], [8, 3, "hold"], [16, 8, "hold"], [24, 20, "hold"]] }
```

The orbiting stars feel gravity with the Schwarzschild radius cut out of Newton's law, so an eccentric
ellipse turns a little further on every pass, as S2's does; the long trail keeps every pass. A smaller or
more eccentric orbit turns faster. Stars swallowed one by one, each lighting the ring: grow `horizonScale`
from 1 to 5 over the last seconds, past the stars' closest passes.

The lens explained: `gridSky` on, `baseBrightness` down to about 0.3, then keyframe `cameraMoveIn`: as
the camera nears, the ring, its mirrored image and the photon rings show as a still hole makes them (a film
reads the ring as `einsteinRadius`); a cut of `lensingEnabled` shows the sky unbent beside it.

A dolly zoom on the lens: the camera moves along `cameraMoveIn` while `cameraZoom` pays the move back, so
the shadow keeps its size and the Einstein ring, which goes as the root of the distance, crosses the frame.
- The camera stands half the long side over the shadow's radius away (knobs/three-d.md): 8.889 radii at
  `blackHoleSize` 10 in 16:9. At a zoom of z it stands at that distance times (1 - z) on `cameraMoveIn`, both
  keys driven by one function of the same second (`drive`), so the two never part.
- Even steps of the zoom's root close the ring at a steady pace: at a zoom of 16 the ring is 10.8 shadow radii,
  outside a 16:9 frame; at 1 it is 3.05.
- `lensingAbsorption` 0, nature's: at its default the sky inside the ring is darkened into a black disc half
  the ring wide, which passes for the lens's own work. The lens keeps a cloud's brightness, so inside the
  ring stands the sky's second picture, turned over, and a frame is dark only where that sky is.
- A thin sky with one cloud behind the hole (`nebulaSparseness` 0.7, the camera turned until one stands
  there) is drawn out into a ring: wider than the frame from far off, its inner edge two walls of
  light at the frame's sides, and whole round the hole from close by.
- A subject at the hole holds with the shadow: a traced disc as a band on Kepler's circles (`flowAFrom`
  equal to `flowATo`, `flowGravity` 1, `flowTraceHeat` 1), its stroke kept thin under the zoom
  (knobs/camera.md). Out to 6.2 radii its light ends at 7% of its peak; it covers the ring's sides, as a real
  disc seen near its plane does.
- Pulled back past where the ring meets the frame's sides, the cloud's picture is wider than the frame: a
  held lens farther back shows a field of haze round a dark spot, no ring, so a counter of the ring's width
  runs while the ring is whole in the picture.
- A glide with no speed at either end (a ramp of a fifth of the way each side of an even middle): a move
  that lands at speed stops the subject's change in one frame.
- `films/dolly_zoom/dolly_zoom.js`.

A pulsar whose beam passes over the Earth: the star and its beams are knobs/neutron-star.md's, the script's word
pulsar the guide's (its script topic).
- `pulsar({ round: 0, away: 12 })` hears the beam 12 radii off, at the frame's right: the Earth's picture stands at its
  `place(0)` (at `place(s)` of each second while the camera moves), the telescope's record is a line over `flux`, and
  each of `passes` gets a `mark` for its knock. It is written after every move of the star and the camera.
- The Earth stands there to show the round; its distance is not to scale.
- `neutronPeriod` 0.1 makes both beams wide enough to read in a vertical frame.
- `films/dead_stars/clips/07_earth.js`; clip 6 names the two axes over the beams, clip 9 lights the beams when the
  gas that spun the star up runs out.

A merger: its keys, ease and wave strengths are knobs/companion.md; show it on the sheet, and look at the
frames half a second either side of the merger, where the hole is an oval and the wave peaks.

A body over a hole (a planet, a star) keeps the hole and its well and covers the hole's shadow:
- Leave the hole formed: `blackHoleFormed` 0 takes the sheet's dent, its rings and every `{ hole }` place
  with it. `ringFormed` 0 alone keeps the ring off the picture's edge.
- Draw the body's picture from the chapter card's last second (`at(1.6, ...)`) while the hole is there, at
  a radius of about 1.05, which covers the shadow from above and from the side at tilt 68; where a rim of
  shadow shows from some angle, widen the picture or shrink `blackHoleSize`.
- Turn off what the body could not have: `gravityRedshift` 0, `gridThroatGlow` 0, `gridLight` 0 (the Earth's
  well is a billionth of a black hole's; the throat glow also washes out white marks on the wall), and
  `gridClearing` with `gridClearingEdge` 0, which otherwise cut a dark disc where the hole is seen when the
  picture stands below it in the well.
- `films/fourth_dimension_pop/clips/11_test.js` and `13_fall.js` do it with the Earth.

A galaxy on the sheet sits in a shallow dish, since the sheet's dent is a black hole's throat at any depth:
the hole small (size 3) and its well widened as many times (Well Width), depth 1.2 of the old radii; the core
a soft oval in the disc's plane wider and taller than the shadow; seen from 76 degrees, so a mass under the
sheet hangs clear below the disc; the disc's count swept at the framing (2 500). A dish with no throat is a
star's or a planet's surface (a body of `light` 0 in the hole's `stead`, knobs/star-system.md, or `planet` with `planetSurface`). The third picture of
`films/fourth_dimension_pop/clips/10_more.js`.

A small black hole beside words, quiet: the field at `baseSpeed` 0 lights only as noise round a small hole.
One flow falling in and winding instead (`flowA` 1.8, From 7, To 0.8, Spread 4, Swirl 0.8, the field off),
its count swept at the framing: 3000 read as a spiral round the shadow, 5000 and up a disc that pulls the
eye. A ring flow (From equal to To) beside it draws a solid tube. `films/fourth_dimension_pop/clips/12_known.js`.

A blast in slow motion: `lightCrossTime` a few times the real one (at 4 the light takes 3.4 s from the middle
of a 16:9 frame to its corner) and `matterSpeed` low, with what forms after it (`blackHoleFormed`,
`ringFormed`, the title's leaving) keyed later to match (`films/rapid/rapid.json`); or the clock's own track
run slower (`films/dust_echo/dust_echo.js`).

## A pull back over orders of magnitude

The film's `powers` is the journey (FILM_GUIDE): the frame's size glides through its keys, slowing at each
stop, and every body is met at its true size. The engine draws the bodies, the ruler, the counter and the
flows it borrows; you write the stops and the words.

```js
film({ size: '1080p', warmup: 0, settings: { baseSpeed: 0, scaleFlight: 0.053, blackHoleSize: 0 } })
const scale = powers({ keys: [[0, 27.2], [4, 25.2], [7, 21.3], [9, 21], [15, 9.1], [22, 0.3], [31, -10]] })
wait(scale.when(4.73e20, 0.3))   // the Milky Way's radius is 0.3 of the short side
caption('The Milky Way', 2.2, { at: [0.5, 0.86] })
```

- A stop is two keys a little apart (21.3 at 7 s, 21.0 at 9 s): the frame slows into the subject and holds
  it, where a single key passes it at speed. The timeline names each body with the seconds it shows: a body
  crossed in under a second wants a stop. The counter stands only where the journey slows to a power in
  0.45 s or more, so a stop is where a number is read.
- A subject a few pixels wide at its true size is flown to: brake, and lead the camera close by it (knobs/galaxy.md, "A
  pass"). Its enlarged photograph beside it, ringed and tied to it by a line, reads as a sticker on the scene.
- Time captions and cues by `scale.when`, `scale.share` and `scale.L` (SCRIPT_GUIDE), never by hand.
- A shape of yours whose size is in metres stands at `{ metres: [dx, dy] }` and takes `seen: [lo, hi]` and
  `least`, as the bodies do.
- A flow of your own that stands for a thing of the world is measured in metres (`flowAMetres`,
  knobs/flows.md): `frameMetres` alone zooms it, with or without a hole. `powers.flows` gives which flow
  plays which role, or `null` to leave a role to you.
- The film's own flows can stand for other things at other stops (a disc round Cygnus X-1 before, a
  cluster's infall after, `films/scale/clips/01_space.js`), since `powers` borrows a flow only while its
  body shows; where the film lights that flow while the body shows, the role is left out and the notes say
  so.
- A black hole of your own at a stop is `blackHoleSize` keys, grown from a speck where it is and gone below
  one; leave it before its shadow is 2% of the frame, or a dot sits in the middle of the next subject.
- Budget the stops before writing them: a dive held to a few minutes keeps its pace, and every order of
  magnitude wants a subject; several orders crossed in seconds with nothing named is a gap the viewer sees
  (the Milky Way to the universe was once five seconds over six orders).
- Shapes lie over `fade`: end every shape of yours before the closing card, or it stays on the black.

What `powers` draws, and why, for a body it does not have yet:

- Past the Milky Way the galaxies are real: a catalogue map (`films/pictures/galaxy_map.py` draws one from
  UNGC and 2MRS on the supergalactic plane, where the nearby universe lies flat) in levels a power of two
  apart, each strongest where its pixel is the frame's and sharing the frame with the next between, as
  mipmaps do. A galaxy is a disc of its own size on every level, a point once smaller: a dot of a fixed
  pixel size grows fourfold every time the next level comes in. A flux-limited survey thins with distance
  and puts us in the middle of a ball: weight each galaxy by the light the survey misses at its distance,
  and fade the map where the survey ends. Past that the cosmic web goes on round it (`cosmicWebHole`), its
  voids at their real width, until they merge into an even glow.
- Everything with a size is drawn at it and shrinks with the pull back, as it comes in too: a marker of a
  fixed radius stays while the rest shrinks a hundredfold (a Magellanic Cloud bigger than the Milky Way).
  Below two pixels a thing that stays in sight is a point (`least`). A glow is no wider than half what it lies round, or a
  shrinking body keeps a halo of fixed size.
- What the camera backs away from shrinks out of sight by its size alone, as bright as it was until it is under a pixel; a
  fade on the way reads as a trick. A shape takes `fade: 0`, no `least`, and `seen: [0, hi]` or none (a `lo` above 0
  fades it over its last octave). `films/tenfold/clips/01_out.js` does it for a crowd of `points:` particles
  (knobs/shape.md, the "zoomed out" trap) and for the galaxy, which stops shrinking at `galaxySize` 1, a hundredth of
  the short side: just before, at 1.3, its still takes over in 0.4 s (knobs/galaxy.md, "There is one galaxy").
- A flow over a real map is a faint hint of motion: a dense one covers the galaxies it claims to move.
  Symmetric arms read as a spiral galaxy, not as filaments; a fall from all round (Arms 0) is the infall.
- The background stars are at infinity, right while the frame is the Solar System's; among the stars they
  must close in, so they fade and the real neighbours stand as dots by their distance and galactic
  longitude, longitude 0 pointing where the Galaxy's centre comes in.
