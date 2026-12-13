# Friction: telling the film

Entries of the friction log (friction.md gives their shape and when one is due) on what a film shows and says: its looks, words, bodies, narration and the operator's notes, newest first.

### The lens's dark zone taken for nature's (2026-12-13)
- Wanted / got: a dolly zoom's sky as the lens gives it; a black disc half the ring wide, written into the
  film's head and a recipe as the far side's faint second picture, until a reviewer named the knob.
- Cause: a tracer stands on the page's defaults, where `lensingAbsorption` is 0.25, a look (knobs/lensing.md
  says "0 nature's"; knobs.md gives the `Nature` preset for a film that claims a law).
- Missing: a film's plan naming the knobs of the laws it draws that stand away from nature's value, as it
  names the inert ones.
- Where: `space.mjs check`, `plan.mjs`; SKILL.md, "The tracer"; `films/dolly_zoom`.

### A film that runs the universe's clock backward keeps today's web (2026-12-13)
- Wanted / got: `films/fog_lifts` runs the clock forward with Seen At (`cosmicWebAge`) beside the wall's
  radius; `films/scale/clips/02_back.js` runs it backward with the wall alone and dims the whole web by hand,
  so inside its closing wall the web stands as it is seen today.
- Missing: 02_back.js driving `cosmicWebAge` with its `plasmaRadius`, from 13.79 down to 0 as the wall closes,
  and `cosmicWeb` left still.
- Where: `films/scale/clips/02_back.js`; knobs/web.md.

### The spin's axis drawn above a ball ran into the bottom words (2026-12-13)
- Wanted / got: the axis with its turn arrow standing over a ball of orbits, the words under it; at Zoom 4.4 its
  foot ran 40 px through the two-line caption, as far below the centre as the arrow stood above.
- Cause: Axis Length is one length both ways (knobs/sheet-marks.md gives the pan meanwhile).
- Missing: a length of its own below the centre, so the axis can stand up from the hole alone.
- Where: `spinAxisLength`; films/yarn at 17.8 and 25.5 s.

### A sky chosen on a 720p tracer was another sky at 1080p (2026-12-13)
- Wanted / got: a nebula for the lens to gather round the hole, chosen on a 720p sweep; the 1080p film's near
  frame had one cloud, at its edge.
- Cause: `nebulaScale` and `starCell` count pixels, so a larger frame holds more and smaller clouds; SKILL.md,
  "The tracer", says what a 720p tracer judges of the field and nothing of the sky.
- Missing: a sky sized by the frame (a share of its short side), so a tracer shows the film's sky.
- Where: `nebulaScale`, `starCell`; knobs/nebula.md; `films/dolly_zoom`.

### A traced disc held through a zoom stood in blocks (2026-12-13)
- Wanted / got: the traced disc at one size and one grain while the zoom fell from 16 to 1; at a zoom of 3.7
  its rim stood in rectangles, with strokes of 1.3 px and of 2.1 px alike.
- Cause: the zoom magnifies the disc's finished picture, strokes and all.
- Missing: the traced disc drawn at the zoom's own resolution, as the lens's sky is.
- Where: `flowTrace`, `flowASize`, `cameraZoom`; knobs/camera.md; `films/dolly_zoom`.

### A caption's share of a star worked out by hand (2026-12-13)
- Wanted / got: the share of a neutron star the film's camera sees, for a caption and a counter; no tool gives
  it, and the film's first round read it off `surfaceEdge`, a far camera's, 75% where its camera 19
  Schwarzschild radii off saw 66% (the scene drew the face for a far camera too, until this round).
- Missing: `measure()` reporting the share of the star the camera sees, from the scene's own law.
- Where: `measure` in `src/lib/scene_api.ts`; knobs/neutron-star.md (the habit: the grazing ray followed
  from the camera's distance); `SEEN` in `films/far_side/far_side.js`.

### A star's two pictures in slow motion, never without a tail (2026-12-13)
- Wanted / got: `no_hiding`'s star straight behind the hole 25 times slower, its two pictures alone, each some
  20° of the ring; at Trail 0 each drags a 1.25 s tail, about 30° of the ring more, so the arcs read 50° long.
- Cause: the shortest trace is 0.05 s of the scene's time (`SHORTEST_TRACE` in `src/lib/orbiters.ts`), which
  slow motion stretches; a blind script had also taken the long trace's ring for the star's own picture.
- Missing: a shortest trace counted in the film's frames, or Trail 0 drawing the star alone.
- Where: `SHORTEST_TRACE`, `orbitTrail`; the habit in knobs/orbiting-stars.md.

### A star squeezed into a hole stops at the photon sphere (2026-12-13)
- Wanted / got: a neutron star squeezed until its light goes out, reddening by the climb; Star Surface's climb
  ends at the photon sphere, at 0.58 of the heat, so the film puts the light out by a hand on Neutron Star,
  and inside 1.76 Schwarzschild radii the rays that wind round the star are held at the half turn, where the
  film shows no lit frame.
- Missing: a collapsing surface's light by its law: the redshift running on as the surface nears the horizon,
  and the star's second image inside 1.76 Schwarzschild radii.
- Where: `surfaceEdge` and `surfaceDepth` in `src/lib/ray_image.ts`, `neutronSeen` in
  `src/lib/composite_bodies.ts`; `films/far_side/far_side.js`, the shot "its light goes out".

### A star's turn cannot be told where to start (2026-12-13)
- Wanted / got: the hot spot behind the star at the second its gravity comes on; the turn's phase is the
  scene's own count from its first frame, found by a tracer and set by a pace of its own under the opening's
  black.
- Missing: a key for where the star's meridian stands, beside `neutronTurn`.
- Where: `starFrame` in `src/lib/star_surface.ts`; knobs/neutron-star.md (the habit); `FIRST` in
  `films/far_side/far_side.js`.

### A guide's value off its slider's step (2026-12-13)
- Wanted / got: the star at Star Surface 1.41, where neutron-star.md gave the share seen; the plan moved the
  setting onto the slider's step, 1.4.
- Missing: the audit holding a number beside a key to its slider's step, as it holds it to the range.
- Where: `.claude/skills/space-scene/scripts/audit.mjs`, its section 12; knobs/neutron-star.md (now on the
  step).

### A falling body's dying end, made to read (2026-12-13)
- Wanted / got: the cube's last light at the shadow's edge read as reddening, by camera, framing and
  exposure; Exposure never reaches a body, which lies over the graded frame, and a white body is already at
  the top of its colour, so at `redshift` 1 its end goes brown and out. Its key light, fixed in the space
  round the hole, lit a face-on cube from below.
- Missing: a body's own exposure (or the grade laid over the frame's bodies), and a key light the film
  sets (craft/shapes.md gives the roll and the nearer camera meanwhile).
- Where: `drawBody` and `LIGHT` in `src/lib/film_body.ts`, `gradeExposure`; `films/falling_cube`.

### A rotation curve: one curve dashed beside a solid one, the gap between them filled (2026-12-13)
- Wanted / got: `too_fast`'s chart, Kepler's curve dashed beside the measured one solid and the gap between
  them filled; a plot's `dash` dashes every series, and it fills nothing, so the dashed curve, the gap and the
  labels at the curves' ends are lines and captions laid on the plot's box by hand (`onChart` in the film).
- Missing: a series' own `dash`, and a fill between two series (or down to the axis) in a plot.
- Where: `plot` in `src/lib/film_graphics.ts`, FILM_GUIDE's "graphics"; craft/shapes.md;
  `films/too_fast/too_fast.js`, the shot `whole`.

### A hole set behind one letter of a title (2026-12-13)
- Wanted / got: the hole behind the stem of one letter in `bent_line`; written blind, the letter's place came
  from the widths the engine assumes for the face, and was then measured on a still of the line alone, its lit
  columns summed through ffmpeg.
- Missing: measure() giving each letter's box on the frame, and a film reading it as it reads `einsteinRadius`.
- Where: knobs/title.md (the habit); `measure` in `src/lib/scene_api.ts`; `films/bent_line`.

### A guide's table kept Base Speed in the unit D1 replaced (2026-12-10)
- Wanted / got: every value beside a key held to its slider (C5); the table of field looks gave `baseSpeed`
  in the unit before D1, each value still on the slider, and jets of a field the GRMHD tables replaced.
- Cause: nothing read the skill's prose against the sliders; the audit's section 12 now holds a value beside
  its key to its slider and its default, nature's value or its end.
- Missing: a check that tells a value in an old unit the slider still takes, and the jets' row seen on a
  tracer.
- Where: craft/field.md; `.claude/skills/space-scene/scripts/audit.mjs`; docs/settings.md.

### Field looks told by the light of speed, after light began to add (2026-12-09)
- Wanted / got: looks for the scene presets from the rows of craft/field.md; the rows with `baseSpeed` 0 and
  SKILL.md's word "vectors" say a particle's light is its speed, where light adds since acd252b and a
  stopped field stands in bright dots.
- Missing: those rows seen again on their tracers, and the skill's "vectors" brought to the law.
- Where: craft/field.md; SKILL.md, "Words"; `src/lib/preset_scenes.ts`.

### An old lab film brought to new knobs threw its jets past the camera (2026-12-09)
- Wanted / got: a spinning hole's powerful jets seen from the side; scattered streaks, no jets.
- Cause: at size 0.5 the camera stands inside Jet Length 200 (knobs/particles.md, "Magnetic field").
- Missing: `space.mjs check` naming a `jetLength` beyond the camera's distance.
- Where: `jetLength`, `blackHoleSize`.

### Words of the field hidden by a body of the powers of ten (2026-11-29)
- Wanted / got: a thought's words in front while the frame flies out to the Earth; the Earth's globe, then
  the Sun's disc, drew over them.
- Cause: the bodies of `powers` are shapes over the frame, and every shape lies over the scene.
- Missing: a body drawn under the field (craft/words.md places words meanwhile).
- Where: clip 3 of `films/meditation_4d` at 205477c, `film_powers.ts`.

### A subtitle cannot be handed to the hole (2026-11-29)
- Wanted / got: the hole sucking in the subtitles; every piece stands at the film's one `subtitles.at`.
- Cause: the scene's laws do not reach the caption layer.
- Missing: a piece of the subtitles handed to the title's fall at its last word (craft/words.md gives the
  one-line clip's way meanwhile).
- Where: `planSubtitles` in `src/lib/film.ts`.

### A gold point stayed lit while the picture faded to black (2026-11-29)
- Wanted / got: a gold point drawn with `draw`, gone with the picture at a fade; it stood on the black.
- Cause: shapes and captions lie over the fade, which darkens the scene alone.
- Missing: a shape under the fade (craft/shapes.md says how one follows the fade meanwhile).
- Where: the head of `docs/film_rules/frame.md`, `filmFade` in `film_render.ts`.

### A picture over the frame hid the scene's arrowhead (2026-11-29)
- Wanted / got: the traced light's arrowhead at the observatory's slit; the picture over it hid the head.
- Cause: pictures lie over the finished frame, Sheet Marks included.
- Missing: a picture under the scene's marks (craft/shapes.md, `shift`, meanwhile).
- Where: the observatory's `draw` in `films/infographic_style/infographic_style.js`.

### One clip of a reel given a new Earth, the others left with the old one (2026-11-28)
- Wanted / got: the operator, at 9:20 of `fourth_dimension_pop`: "the Earth here is the outdated one".
- Cause: each clip carries its own copy of the Earth (references/reels.md says what to grep).
- Missing: clips 1, 11 and 13 moved from their `globe` shapes onto the scene's own `planet`.
- Where: `fourth_dimension_pop` clips 1, 11, 13.

### Matching a reference by the reviewer's notes, not by the reference (2026-11-27)
- Wanted / got: the infographic's funnel as the reference draws it; the reviewer's notes drifted round by
  round, and the operator sent the well back, hanging far below the star.
- Missing: a review step that shows the reviewer the reference beside each tile.
- Where: `review.mjs`, the film-review agent; `films/infographic_style/infographic_style.js`.
