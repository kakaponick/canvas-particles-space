# Films to start from

A line to each film of `films/`: what it shows, and in brackets the particle looks of craft/field.md it uses
(`node scripts/films.mjs list` names them all; `node scripts/film_card.mjs <film>` tells one scene by scene, with
what is in the frame at which second). A bare `it_wakes.json` is `films/it_wakes/it_wakes.json`. Take from the
nearest the settings of its law; a law none of them shows starts from its preset (knobs/presets.md) and its recipe. The
film's shape comes from its brief (films.md, "Start from the idea"). Bring an older film's values to today's knobs after
reading the traps of each key's section.

- `opening.json`: the page's own opening, a star that explodes and a black hole that forms and rings, as tracks on the
  scene's clocks.
- `engine_tour.json`: a reel of twenty short clips, their settings inside the file, in this order: the particle flow, the
  camera's speed, a neighbour star feeding the hole, the Sun behind the hole, the Sun in ultraviolet, an eclipse, the
  Moon's shadow on the Earth, the Sun setting behind the Earth, the Earth and the Moon, a pulsar, a magnetar, two holes
  bending the sky, a merger, a flash's echo at a pair, a supernova in a galaxy, its remnant centuries on, the second
  camera, the hole's mass, a star on the sheet, a flight near light's speed.
- `scale/scale.json`: a pull back over 61 powers of ten on `powers` (craft/recipes.md), then time run back
  to the Big Bang on its ruler alone; a black hole at every scale it can have, the collider's limit, the
  planets, Andromeda, Virgo's infall and Laniakea's motions on the flows `powers` gives back.
- `dead_stars/dead_stars.json`: a pulsar's life as a vertical reel: its beams over the Earth (craft/recipes.md), a
  supernova from its giant to the neutron star in its clear gas in four seconds (knobs/supernova.md), a core that spins up
  as it shrinks, a star fed by its neighbour through a disc (knobs/neighbour-star.md), the Voyagers' map of fourteen
  pulsars at their true places; read as subtitles, with no sound.
- `sponge/sponge.json`: a solid body made of the field: a Menger sponge whose walls are `points:` places cast from the
  film's own camera, laid as dots by tone (`places.py`); a part let go (`shape` down) falls into a small hole, and what is
  left takes the next body's places (`shape` 0 for two frames, a new `shapeShare`, `shape` 1); a dive by `frameMetres`
  in which no place in the frame moves (`dive.py`; knobs/shape.md, "A long zoom into one body").
- `tenfold/tenfold.json`: a pull back tenfold every three seconds, all but stopped once to pass Andromeda, from the Earth to
  a survey's wedges, in one real space seen by one camera: the planets where they are, the Milky Way left from the Sun's
  place in it, then Andromeda flown past (the scene's one galaxy as each in turn, knobs/galaxy.md), the field standing at
  the places of real stars, then of real galaxies, then of the thin slice of the survey that shows its filaments and
  voids (`points:` shapes, knobs/shape.md; its `places.py` makes their files), the light that left with the camera
  overtaken and shrinking behind it.
- `flat_galaxy/flat_galaxy.json`: why the Galaxy is a disc: two clouds alike, whose particles collide in one and pass through
  each other in the other, a computed motion the field plays (4, 5; knobs/shape.md, "A computed motion"); Saturn as a body of
  a star system with its rings as three flows, edge on (3); the Oort cloud at its true size (7); the planets' circles at
  their true lean before the Milky Way (9).
- `it_wakes.json`: a vertical short read as subtitles, Sagittarius A* asleep and awake: a disc of the field in orbit
  (`HOLE`; clips 1, 5, 11), a hot spot circling in it (1, 11: one narrow arm of a traced flow, `flowTrace`, turned by
  `flowArmTurn`, brightest where its gas flies toward us), a flash's front crossing the Galaxy (`galaxyFront`, 2, 10), the
  Milky Way as the Earth's sky (3, 8; knobs/galaxy.md), a globe's cities by night (`lights`, 8), its air by day and at
  sunset (`air`, 3, 8, 9), the Earth from an orbit with its sea (`orbit`, 3, 9) and its clouds (`clouds`, 9), a photograph's light over it (`photo`, 3, 9; the sands' colour alone, 8), the ozone thinning out of it (`ozone`, 9), the `Light Echo` preset
  in one colour (4), gas standing in space, a file of places a script makes (`gas.py`): the Magellanic Stream, frayed, with
  a soft cone of light laid over it as a picture (6), and two bubbles, thin shells `shapeSize` blows up (7); the Large
  Cloud riding the second hole into the disc (10).

The Fourth Dimension, published, in `fourth_dimension/` (`youtube.md` holds its release):

- `fourth_dimension.json`: the reel of its six clips paced by a narration (`voices/omnivoice.json` in
  another voice).
- `clips/01_ladder.js`: a point pulled into a line, a square, a cube and a hypercube, the fourth pull
  pointing inward.
- `clips/02_well.js`: the film to copy for particles on the sheet: the textbook's well with matter on it, a
  camera rising above it, axes and lines staying on the surface (ring of matter, then the sheet's setup
  with the drain and the fall, then a fall in space).
- `clips/03_ripple.js`: the well deepening with matter on it, then two holes rippling a bare sheet (the
  sheet's setup).
- `clips/04_experiment.js`: the Earth at the bottom of its own well, space falling in along every spoke, a
  clock on the well's wall (the sheet's fall).
- `clips/05_fall.js`: a spinning hole in its lattice, circled and then entered (a disc wound by the
  spin's drag).
- `clips/06_credits.js`: credits that fall into the hole as dust.
- `posters/poster.js`, `poster2.js`, `poster3.js`: its three poster takes (poster.md).
- `films/fourth_dimension_pop/fourth_dimension_pop.json`: the same idea as popular science, a reel of thirteen
  chapters (`clips/01_down.js` to `clips/13_fall.js`), each with its own `LINES` and the cue words its
  picture asks for, and the kit of `say`, `long`, `heard` and the claim's status at the head of every clip;
  `voice.mjs` speaks them in Fish Audio Drama 3 on a rented machine.

Narration: every film's `voice.mjs` calls `scripts/voice.mjs` (`voiceFilm`: speak, verify, mix;
`linesOfReel` for a reel whose clips hold their own lines). A clip of a voiced reel is previewed in its
voice's time with `--input films/voice/<film>_lines.json`.
