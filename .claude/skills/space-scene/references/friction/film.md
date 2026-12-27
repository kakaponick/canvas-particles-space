# Friction: telling the film

Entries of the friction log (friction.md gives their shape and when one is due) on what a film shows and says: its looks, words, bodies, narration and the operator's notes, newest first.

### A picture panned with no hole in the scene (2026-12-27)
- Missing: a check that calls `cameraX` and `cameraY` inert at `blackHoleSize` 0, where they count in radii of nothing, and a pan
  told in shares of the frame.
- Where: `layZoom` in `src/lib/camera_pose.ts`, the gates of the two keys in `src/lib/simulation_specs.ts`; knobs/camera.md
  (the habit).

### A body of a star system with a face of its own (2026-12-27)
- Missing: bands or a map on a body of `starSystem`, whose face is one color or a ground with clouds: Saturn's bands are circles
  of latitude laid over it, and lie over the rings that pass before it too.
- Where: `starSystem` in `src/lib/star_system.ts`; clip 3 of `films/flat_galaxy/`.

### An Earth with a painted rim, sent back by the operator (2026-12-26)
- Missing: the globe's air (`src/lib/air_light.ts`) on the scene's own planet, whose Air is still a tint of its rim toward one
  colour (`composite_planet.ts`).
- Where: `u_planet_air` in `src/lib/composite_planet.ts`.

### Gas of wide dim particles turns green and dark (2026-12-26)
- Missing: a light target that keeps a disc fainter than a hundredth of what already lies under it (R11F_G11F_B10F rounds it off, blue
  first), and a particle whose disc fades to its edge. Meanwhile gas in a `points:` file is smooth by places laid evenly
  (`evenly` in `films/it_wakes/gas.py`), then by fewer, brighter particles, and only then by a wider Min Size.
- Where: the targets in `src/lib/particle_renderer.ts`; clips 6 and 7 of `films/it_wakes/`.

### Things of the world drawn where the scene's camera sees them (2026-12-26)
- Missing: `{ space: [x, y, z] }` in metres and with no hole in the scene (it counts the hole's radii and is nowhere
  without one), and a circle that lies in a plane of that space.
- Where: `{ space }` and `{ metres }` in `docs/film_rules/frame.md`, `sheetAroundPoint` in `src/lib/space_grid.ts`; the
  habit: `turned`, `seen` and `flat` of `films/tenfold/clips/01_out.js` work the camera out by hand, a circle as an
  ellipse with no perspective.

### A shape at the Galaxy's middle, seen from inside it (2026-12-26)
- Missing: a film's place at the galaxy's middle, and `measure()` telling where on the frame it stands: with `galaxyAway` set
  it is far behind the hole's place, where `{ hole }` does not reach.
- Where: `MARK_ANCHORS` in `src/lib/film.ts`, `layGalaxy` in `src/lib/galaxy.ts`; the habit: `looking` of
  `films/it_wakes/clips/08_earth.js` turns the camera so that the middle comes to a place the script names, by the camera's
  focal length read off a probe (`galaxyDust` 0, `galaxyCore` 3000).

### Gas lit by a cone of light: a cloud of places in two colours (2026-12-26)
- Missing: a color or a light of each place in a `points:` file, so that a part of the gas lights up as a front reaches it,
  and a cone of soft light in space as a body of the scene.
- Where: `src/lib/shape_spec.ts`; meanwhile `films/it_wakes/gas.py` draws the lit part and the cone as pictures from the
  same measures, laid at the hole over a camera that stands still, and one particle's light is made another's
  (`particleLightSpread`, `minOpacity`, `shapeStir` 0), or the gas is sand.

### A body of a star system put where the picture wants it (2026-12-26)
- Missing: a command that hands the Closest, Tilt, Tilt Toward and Phase of a circle through a place told in the
  camera's frame (right, down, ahead of the pivot, in shadow radii): a world right behind the hole, or before its star,
  is a place in the picture, and the list takes angles of an orbit in the scene.
- Where: `SYSTEM_FIELDS` in `src/lib/star_system.ts`, `tiltPlane` in `src/lib/companion.ts`, `cameraTurn` in
  `src/lib/camera_pose.ts`; meanwhile by hand: the place turned back by the camera's turn is p, any n square to p is the
  orbit's axis, Tilt = acos(n.z), Tilt Toward = atan2(n.x, n.y), Phase the angle of p between the plane's two directions,
  and `systemSpeed` 0 holds it there.

### Two galaxies in one shot (2026-12-26)
- Missing: a second galaxy as a body, or a still written with its light as its alpha.
- Where: knobs/galaxy.md, "There is one galaxy" (the habit); `layGalaxy` in `src/lib/galaxy.ts`, `src/lib/galaxy_pass.ts`,
  `space.mjs still`; `HANDS` of `films/tenfold/clips/01_out.js`, 47.3 s.

### A field of real places zoomed from a few points to all of them (2026-12-26)
- Missing: an exposure that holds the frame's light as the places crowd into it and stop streaking.
- Where: knobs/shape.md (the habit); `baseBrightness`, `trailIntensity`; `EXPOSURE` of `films/tenfold/clips/01_out.js`,
  from 31 to 66 s.

### A short's script taken from its video (2026-12-25)
- Missing: one call that takes a reference video apart: its original sound track written down with the seconds,
  the author's subtitles beside it, a sheet of its frames. Meanwhile the track is the one `yt-dlp -J` marks
  `original (default)`, since a channel with automatic dubbing lists others first (Spanish came under the same
  format number), and VoiceStudio writes it down.
- Where: the film-voice skill, "A voice from someone's video"; `films/it_wakes`.

### The lens's dark zone taken for nature's (2026-12-13)
- Missing: a film's plan naming the knobs of the laws it draws that stand away from nature's value (a tracer's
  `lensingAbsorption` 0.25 draws a black disc half the ring wide), as it names the inert ones.
- Where: `planFilm`, which `space.mjs check` prints; SKILL.md, "The tracer"; knobs/lensing.md, knobs.md's `Nature` preset;
  `films/dolly_zoom`.

### A film that runs the universe's clock backward keeps today's web (2026-12-13)
- Missing: `films/scale/clips/02_back.js` driving `cosmicWebAge` with its `plasmaRadius`, from 13.79 down to 0 as
  the wall closes, and `cosmicWeb` left still, as `films/fog_lifts` does forward.
- Where: `films/scale/clips/02_back.js`; knobs/web.md.

### The spin's axis drawn above a ball ran into the bottom words (2026-12-13)
- Missing: a length of the axis of its own below the centre, so the axis can stand up from the hole alone.
- Where: `spinAxisLength` (knobs/sheet-marks.md gives the pan meanwhile); films/yarn at 17.8 and 25.5 s.

### A sky chosen on a 720p tracer was another sky at 1080p (2026-12-13)
- Missing: a star grid sized by the frame, as the nebula's clouds are, so a tracer shows the film's stars;
  `starCell` counts pixels.
- Where: `starCell`; SKILL.md, "The tracer"; `films/dolly_zoom`.

### A traced disc held through a zoom stood in blocks (2026-12-13)
- Missing: the traced disc drawn at the zoom's own resolution, as the lens's sky is; the zoom magnifies the
  disc's finished picture, strokes and all.
- Where: `flowTrace`, `flowASize`, `cameraZoom`; knobs/camera.md; `films/dolly_zoom`.

### A caption's share of a star worked out by hand (2026-12-13)
- Missing: `measure()` reporting the share of the star the camera sees, from the scene's own law.
- Where: `measure` in `src/lib/scene_api.ts`; knobs/neutron-star.md (the habit: the grazing ray followed
  from the camera's distance); `SEEN` in `films/far_side/far_side.js`.

### A star's two pictures in slow motion, never without a tail (2026-12-13)
- Missing: a shortest trace counted in the film's frames, or Trail 0 drawing the star alone; `SHORTEST_TRACE`
  is 0.05 s of the scene's time, which slow motion stretches.
- Where: `SHORTEST_TRACE` in `src/lib/orbiters.ts`, `orbitTrail`; the habit in knobs/orbiting-stars.md.

### A star squeezed into a hole stops at the photon sphere (2026-12-13)
- Missing: a collapsing surface's light by its law: the redshift running on as the surface nears the horizon
  (Star Surface's climb ends at the photon sphere, at 0.58 of the heat), and the star's second image inside
  1.76 Schwarzschild radii.
- Where: `surfaceEdge` and `surfaceDepth` in `src/lib/ray_image.ts`, `neutronSeen` in
  `src/lib/composite_bodies.ts`; `films/far_side/far_side.js`, the shot "its light goes out".

### A guide's value off its slider's step (2026-12-13)
- Missing: the audit holding a number beside a key to its slider's step, as it holds it to the range.
- Where: `.claude/skills/space-scene/scripts/audit.mjs`, its section 12.

### A falling body's dying end, made to read (2026-12-13)
- Missing: a body's own exposure (or the grade laid over the frame's bodies): Exposure never reaches a body,
  which lies over the graded frame; and a key light the film sets, where it stands fixed in the space round
  the hole (craft/shapes.md gives the roll and the nearer camera meanwhile).
- Where: `drawBody` and `LIGHT` in `src/lib/film_body.ts`, `gradeExposure`; `films/falling_cube`.

### A rotation curve: one curve dashed beside a solid one, the gap between them filled (2026-12-13)
- Missing: a series' own `dash` (a plot's `dash` dashes every series), and a fill between two series (or down
  to the axis) in a plot.
- Where: `plot` in `src/lib/film_graphics.ts`, FILM_GUIDE's "graphics"; craft/shapes.md;
  `films/too_fast/too_fast.js`, the shot `whole` (`onChart` lays them by hand).

### A hole set behind one letter of a title (2026-12-13)
- Missing: measure() giving each letter's box on the frame, and a film reading it as it reads `einsteinRadius`.
- Where: knobs/title.md (the habit); `measure` in `src/lib/scene_api.ts`; `films/bent_line`.

### A guide's table kept Base Speed in the unit D1 replaced (2026-12-10)
- Missing: a check that tells a value in an old unit the slider still takes.
- Where: craft/field.md; `.claude/skills/space-scene/scripts/audit.mjs` (section 12); docs/settings.md.

### Field looks told by the light of speed, after light began to add (2026-12-09)
- Missing: the rows of craft/field.md with `baseSpeed` 0 seen again on their tracers, and SKILL.md's "vectors"
  ("as bright as its own speed", "a particle that stands still draws nothing") brought to the law: light adds,
  and a stopped field stands in bright dots.
- Where: craft/field.md; SKILL.md, "Words"; `src/lib/preset_scenes.ts`.

### Words of the field hidden by a body of the powers of ten (2026-11-29)
- Missing: a body drawn under the field (craft/words.md places words meanwhile); the bodies of `powers` are
  shapes, and every shape lies over the scene.
- Where: `film_powers.ts`; clip 3 of `films/meditation_4d`.

### A subtitle cannot be handed to the hole (2026-11-29)
- Missing: a piece of the subtitles handed to the title's fall at its last word (craft/words.md gives the
  one-line clip's way meanwhile).
- Where: `planSubtitles` in `src/lib/film.ts`.

### A gold point stayed lit while the picture faded to black (2026-11-29)
- Missing: a shape under the fade, which darkens the scene alone (craft/shapes.md says how one follows the fade
  meanwhile).
- Where: the head of `docs/film_rules/frame.md`, `filmFade` in `film_render.ts`.

### A picture over the frame hid the scene's arrowhead (2026-11-29)
- Missing: a picture under the scene's marks (craft/shapes.md, `shift`, meanwhile).
- Where: the observatory's `draw` in `films/infographic_style/infographic_style.js`.

### One clip of a reel given a new Earth, the others left with the old one (2026-11-28)
- Missing: clips 1, 11 and 13 moved from their `globe` shapes onto the scene's own `planet`.
- Where: `fourth_dimension_pop` clips 1, 11, 13 (references/reels.md says what to grep); the operator, at 9:20.

### Matching a reference by the reviewer's notes, not by the reference (2026-11-27)
- Missing: a review step that shows the reviewer the reference beside each tile.
- Where: `review.mjs`, the film-review agent; `films/infographic_style/infographic_style.js`.
