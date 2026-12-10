# Films to start from

Every film in `films/`, one line each: what it shows, and the particle looks of craft/field.md it uses. Each lives
in its own folder, `films/<film>/`, with its `meta.json` (`node scripts/films.mjs list` shows them all, with
the models that made them). They all pass the check.

One ability each (take from the nearest one the settings of its law; the film's shape comes from your
idea, films.md, "Start from the idea", never from its skeleton). An older film's values are brought to
today's knobs only after the traps of each key's section are read (a `jetLength` past the camera's distance
throws the jets past it as streaks):

- `exposure.json`: a long exposure, the hole moved along a path drawing with its own pull (craft/recipes.md).
- `rosette.json`: orbiting stars added one by one, their precessing ellipses laying a rosette (craft/recipes.md).
- `zoom.json`: a push in on the hole and the orbits round it, the lensed grid brought in.
- `rapid.json`: a zoom into the photon ring, its Doppler sides and flowing patches.
- `curved_space.json`: the lensed grid alone, read through the lens.
- `graph_paper.json`: the lensed grid bent by the lens's keys, then by a second hole.
- `waltz.json`: two holes closing on the sheet, their wave on it; the field a whirlpool round them (an infall leaned by a strong swirl).
- `frame_drag.js`: frame dragging in the field: an infall that leans into a spiral as the hole spins up,
  then the mirrored spiral as the axis turns (straight infall, carried round a spinning hole).
- `scale/scale.json`: a pull back over 61 powers of ten on `powers` (craft/recipes.md, "A pull back over orders of
  magnitude"), then time run back to the Big Bang on its ruler alone: the bodies, the ruler and the Milky
  Way are the engine's; a black hole at every scale it can have, the collider's limit, the planets, Andromeda,
  Virgo's infall and Laniakea's motions on the flows `powers` gives back, and labels that ride what they name,
  the film's own.
- `flows.json`: matter told where to go: a ring from its first frame, a fall that a swirl winds, a camera
  that rises over the plane, an outflow, with the field off (the three flows).

Tours and language:

- `showreel.json`: a 50-second tour with labels (the opening as tracks, a zoom, the lens by keyframes, orbits, the
  sheet, a merger); `showreel/sound.mjs` and `showreel/voice.mjs` make its soundtrack and narration.
- `language.js`: a film written as a script: shots, a path drawn by a function, a part used as a function,
  a loop of waves, slow motion, a title card, fades.
- `three_d.js`: the scene in three dimensions: a disc in the hole's equator passing before the shadow, an
  equator that leans with the spin, a pair on a tilted orbit, a sheet whose well runs down to the hole
  (flows for the disc, particles on the sheet).
- `immersion.js`: a 3D showcase in one descent with a camera that never stops: out of a Doppler-tinted
  jump, round the column, over a disc of three flows, a fly-by through the disc's plane, tilted orbits, a
  merger, a dive into the traced disc; about 7 800 keys, most of them driven paths (circle in a disc, flows,
  the traced disc). Written without a preview: check it before the first render.
- `rivals.js`: two rival holes that pass matter back and forth in twelve transfers, each gift dropping their
  distance (Kepler turns them faster), a third flow hopping between them, flow colours sliding toward each
  other, a merger, one hole wearing both colours; a cable-like camera between them; about 8 300 keys, most of
  them the physics (the distance drive, the hops, the swirl). Written without a preview or a check, at the
  operator's word: check it before the first render.
- `lanes.js`: a ride in the traffic of a disc: three flows as lanes at Kepler rates, a rider low over the plane
  weaving, leaning and changing lanes inward while the hole spins up and the inner lane falls in, then thrown out
  over the pole on an outflow to look down at the lanes; about 8 200 keys, 64 % of them the simulation's own.
  Written without a preview, at the operator's word: check it before the first render.
- `breath.js`: a calm film of a few minutes for a meditation (craft/timeline.md): a 4-7-8 breath under the whole
  film, written once with `breathe()`, `calm` on (ring of matter).
- `horizon.js`: a film carried by its text: words on black, a definition, a formula, a label, counters
  read from the film, a list that builds.
- `graphics.js`: everything drawn over the picture: rings that mark radii, an arrow with a label, a chart
  with a walking dot, a second hole's orbit and a pan to it, a framed picture.
- `infographic_style.js`: the infographic look of craft/shapes.md on one frame: a glowing star in its well, a
  warm bent path with its straight dashed twin, a title in the corner, leader lines, a legend and an inset.
- `reel.json`: a reel of `horizon.js`, a fractal clip and `graphics.js`.

One law each, told as popular science in Russian, each with a frame of its own (the grade, knobs/grade.md):

- `flyby.js`: a star torn at its tidal radius seen from straight above, in false colour, an instrument's
  margin down the left edge with its words set vertically (tidal disruption: a star's debris in the field's
  gravity; the star's fall from far out run four times faster under the title).
- `tiles.js`: a guessing game at the shadow's edge, the horizon grid laid as tiles on a hole that stands and
  on one that spins, then gas dropped straight that the turning space winds (straight infall, carried round
  a spinning hole; signs with dark letters on a plate).
- `late_echo.js`: Light Front's train of flashes passing a hole and the same flash as photons, black and
  white, the frame turned a quarter (the hole's place turns with it), words in stacks on black strips.
- `standoff.js`: Expansion against the pull along one narrow current of the field seen from the side, marks
  where the two are even, the frame's black lifted to a pale sea green (stream past one way, a ring of
  matter in orbit).
- `spin_cycle.js`: Magnetic Field's jets with Field Lines drawn over them, the hole held low by the
  camera's head, a sentence that climbs the funnel's wall, the jet seen down its barrel, the spin slowed
  until the jets die (leave a disc in two jets).

The Ray Traced lens and spin:

- `ray_closer.js`: the camera from 190 to 2.5 Schwarzschild radii by `blackHoleSize` alone, the hole growing
  as it nears.
- `ray_deeper.js`: a dive to the photon rings at the shadow's edge, in a tall frame, lit by orbiting stars.
- `kerr_around.js`: over a spinning hole from pole to pole, `ringSide` and `ringDoppler` following the spin.

Real black holes:

- `sgr_a.js`: Sagittarius A* and S2's precessing orbit, then the S cluster (orbiting stars).
- `m87.js`: M87* as the Event Horizon Telescope saw it, axis 17° off the line of sight (orbiting stars).
- `grs1915.js`: GRS 1915+105's 50-second heartbeat in real time: the inner ring fills, falls in and flares,
  with a light curve drawn in step (ring of matter in 3D, carried round a spinning hole).
- `grs1915_free.js`: the same hole seen by a camera that leaves its circle, flies past the shadow and under
  it (the same looks).
- `gw150914.js`: the first gravitational wave heard: 36 and 29 solar masses closing by the real inspiral law
  over the sheet, the camera riding the smaller hole.
- `ogle_0462.js`: the first lone black hole, drifting across the bulge's star field, found by its lens.

The Fourth Dimension, a published film, in `fourth_dimension/` (`youtube.md` holds its release):

- `fourth_dimension.json`: the reel of its six clips paced by a narration (`voices/omnivoice.json` the
  same reel in another voice, `voice.mjs` the narration's maker).
- `clips/01_ladder.js`: a point pulled into a line, a square, a cube and a hypercube, the fourth
  pull pointing inward.
- `clips/02_well.js`: the film to copy for particles on the sheet: the textbook's well with matter
  on it, a camera that rises above it, axes and lines that stay on the surface (ring of matter, then the
  sheet's setup with the drain and the fall, then a fall in space).
- `clips/03_ripple.js`: the well deepening, two holes rippling the sheet, the matter on it riding the
  waves (the sheet's setup).
- `clips/04_experiment.js`: the Earth at the bottom of its own well, space falling in along every
  spoke, a clock on the well's wall (the sheet's fall).
- `clips/05_fall.js`: a spinning hole in its lattice, circled and then entered (a disc in 3D wound by
  the spin's drag).
- `clips/06_credits.js`: credits that fall into the hole as dust.
- `posters/poster.js`, `poster2.js`, `poster3.js`: its three poster takes (poster.md).
- `fourth_dimension_pop/fourth_dimension_pop.json`: the same idea told as popular science, a reel of thirteen
  chapters (`clips/01_down.js` to `clips/13_fall.js`), each with its own `LINES` and the cue words its
  picture asks for, and the kit of `say`, `long`, `heard` and the claim's status in the same text at the
  head of every clip; `voice.mjs` reads the lines and cues from the clips and speaks
  them in Fish Audio Drama 3 on a rented machine.

Narration: `scripts/voice.mjs` is what every film's `voice.mjs` calls (`voiceFilm`: speak, verify, mix;
`linesOfReel` for a reel whose clips hold their own lines). A clip of a voiced reel is previewed in its
voice's time with `--input films/voice/<film>_lines.json`.

Mandelbrot zooms (`docs/fractal_films.md`): `mandelbrot.json`, `mandelbrot_loop.json`, `mandelbrot_story.js`.
