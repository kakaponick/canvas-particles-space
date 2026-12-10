# Friction: telling the film

Entries of the friction log (friction.md gives their shape and when one is due) on what a film shows and says: its looks, words, bodies, narration and the operator's notes, newest first.

### A guide's table kept Base Speed in the unit D1 replaced (2026-12-10)
- Wanted / got: every value the guides give beside a key held to its slider (C5); the table of field looks
  gave `baseSpeed` in the unit before D1, every value still on the slider, and jets of a field the GRMHD
  tables replaced.
- Cause: D1's conversion missed the table, and nothing read a value in the skill's prose against its slider.
  The audit now holds a value beside its key to the slider and its default, nature's value or its end.
- Missing: anything that tells a value in an old unit that the slider still takes, and the jets' row seen on
  a tracer.
- Where: craft/field.md; section 12 of `.claude/skills/space-scene/scripts/audit.mjs`; docs/settings.md.

### Field looks told by the light of speed, after light began to add (2026-12-09)
- Wanted / got: looks for the scene presets from the rows of craft/field.md with no browser; the rows with
  `baseSpeed` 0 and SKILL.md's word "vectors" say a particle's light is its speed, where light adds since
  acd252b (09.12.2026) and a stopped field stands in bright dots.
- Missing: those rows seen again on their tracers, and the skill's "vectors" brought to the law.
- Where: craft/field.md, the rows with `baseSpeed` 0; SKILL.md, "Words"; `src/lib/preset_scenes.ts`.

### An old lab film brought to new knobs threw its jets past the camera (2026-12-09)
- Wanted / got: the operator's spinning hole with powerful jets, seen from the side; the screen showed
  scattered streaks and no jets.
- Cause: at size 0.5 the camera stands inside Jet Length 200, and the gas that reaches there flies past it;
  the trap of knobs/particles.md, "Magnetic field", was not read before the film was written.
- Missing: `space.mjs check` naming a `jetLength` beyond the camera's distance.
- Where: `jetLength`, `blackHoleSize`.

### Words of the field hidden by a body of the powers of ten (2026-11-29)
- Wanted / got: a thought's words, the field's own, standing in front while the frame flies out to the Earth;
  the Earth's globe, then the Sun's disc, drew over them.
- Cause: the bodies of `powers` are shapes over the frame, and every shape lies over the scene.
- Missing: a body drawn under the field; the scene's title lies under them too (craft/words.md says how
  words are placed meanwhile).
- Where: clip 3 of `films/meditation_4d` at commit 205477c, `film_powers.ts`.

### A subtitle cannot be handed to the hole (2026-11-29)
- Wanted / got: the operator's rule for a film, the hole sucking in the thoughts, the subtitles; every piece
  of a subtitle stands at the film's one `subtitles.at`, with no values in time.
- Cause: `planSubtitles` places each piece where the style says; the scene's laws do not reach the caption
  layer.
- Missing: a piece of the subtitles handed to the title's fall at its last word, which a clip of several
  lines needs (craft/words.md gives the one-line clip's way meanwhile).
- Where: `planSubtitles` in `src/lib/film.ts`.

### A gold point stayed lit while the picture faded to black (2026-11-29)
- Wanted / got: "you" as a small gold point drawn with `draw`, gone with the picture at a fade; it stood on
  the black.
- Cause: shapes and captions lie over the fade, so `fade` darkens the scene alone.
- Missing: a shape that lies under the fade and in the scene (craft/shapes.md says how one follows the fade
  meanwhile).
- Where: `docs/film_rules/frame.md`, "Over the frame".

### A picture over the frame hid the scene's arrowhead (2026-11-29)
- Wanted / got: the infographic's traced light ending in its arrowhead at the observatory's slit; the picture
  laid over it hid the head.
- Cause: pictures lie over the finished frame, the scene's Sheet Marks included.
- Missing: a way for a picture to lie under the scene's marks (craft/shapes.md, `shift`, meanwhile).
- Where: `films/infographic_style/infographic_style.js`, the observatory's `draw`.

### One clip of a reel given a new Earth, the others left with the old one (2026-11-28)
- Wanted / got: the operator, at 9:20 of `fourth_dimension_pop`: "the Earth here is the outdated one". Clip 1
  had become a 3D globe; clips 11 and 13 still drew the flat photograph.
- Cause: each clip carries its own copy of the Earth's shape (references/reels.md says what to grep).
- Missing: the pop clips 1, 11 and 13 moved from their `globe` shapes onto the scene's own `planet`.
- Where: `fourth_dimension_pop` clips 1, 11, 13.

### Matching a reference by the reviewer's notes, not by the reference (2026-11-27)
- Wanted / got: the infographic's funnel as the reference draws it; the film-review agent's notes drifted
  round by round, and the operator sent the well back as hanging far below the star.
- Cause: nothing compared a still with the reference side by side.
- Missing: a review step that shows the reviewer the reference beside each tile.
- Where: `review.mjs`, the film-review agent; `films/infographic_style/infographic_style.js`.
