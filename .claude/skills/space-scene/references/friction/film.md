# Friction: telling the film

Entries of the friction log (friction.md gives their shape and when one is due) on what a film shows and says: its looks, words, bodies, narration and the operator's notes, newest first.

### A guide's table kept Base Speed in the unit D1 replaced (2026-12-10)
- Wanted / got: every value the guides give beside a key held to its slider (C5 of the physics plan).
  films.md's table of field looks gave `baseSpeed` 1 for the ring the film guide's recipe gives 0.03, and
  four rows more at the same scale: the unit before D1, 33.75 times the share of light, and every value
  still on the slider. The same table gave `frameDrag` 6 and 20 over its top of 5.4, a zoom below the
  whole picture the slider no longer reaches, and the jets of a field the GRMHD tables replaced.
- Cause: D1's one conversion wrote the films, the presets and the recipes in c, and the table's rows,
  written the day before, were not among them; nothing read a value in the skill's prose against its slider.
- Now: the audit holds a value beside its key to the slider's range, and a default, nature's value or an
  end to the spec, so a moved end or default fails where a guide quotes it. A change of a knob's unit greps
  the skill's prose and the guides for the key and converts them with the rest. Still missing: anything that
  tells a value in an old unit that the slider still takes, and the jets' row seen on a tracer.
- Where: films.md, "The particle field: a look for every shot"; section 12 of
  `.claude/skills/space-scene/scripts/audit.mjs`.

### Field looks told by the light of speed, after light began to add (2026-12-09)
- Wanted / got: looks for the twenty-five scene presets from the rows of films.md, "The particle field: a
  look for every shot", with no browser to draw a tracer. The rows with `baseSpeed` 0 (fall straight in,
  carried round a spinning hole, stand still) and SKILL.md's word "vectors" say a particle's light is its
  speed and one that stands still draws nothing; knobs.md, section 2, and docs/scene.md, "A particle's
  light adds", say it lays its light on its disc and a stopped field stands in bright dots.
- Cause: light adds since acd252b (09.12.2026), and the rows were last seen the day before.
- Now: without a tracer, take a field look only where its matter moves (a flight, matter in orbit, on the
  sheet) or from a still drawn since (the disc of that commit's lab film), and elsewhere a look that is
  said (flows, grids, bodies); with one, draw the row's tracer before trusting its last column. Still
  missing: those rows seen again, and the skill's "vectors" brought to the law.
- Where: films.md, section 16, the rows with `baseSpeed` 0; SKILL.md, "Words"; `src/lib/preset_scenes.ts`.

### An old lab film brought to new knobs threw its jets past the camera (2026-12-09)
- Wanted / got: the operator's scene of a spinning hole with powerful jets, seen from the side, under the
  jets' rule B; its `_lab_kerr_jets.json` brought to master's knobs (Magnetic Field MAD, a thick disc) kept
  its Black Hole Size 0.5 and Jet Length 200, and the operator's screen showed scattered streaks across the
  frame and no jets, which a preview then showed too.
- Cause, as far as read: at size 0.5 the camera stands some 178 hole radii from the hole, inside Jet Length
  200, and from some 800 r_g (154 radii) the table's gas leaves at every angle, so what reaches there flies
  past the camera as streaks across the frame. The trap of knobs.md, "Magnetic field", says to keep
  `jetLength` under the camera's distance, and it was not read before the film was written.
- Now: read the traps of a knob's section before bringing an old film's values over; the last agent's view
  (size 1, Jet Length 80, the axis across the frame) shows the jets as two beams. Still missing: `space.mjs
  check` naming a `jetLength` beyond the camera's distance.
- Where: `films/_lab_kerr_jets_b.json` of the task's worktree, `jetLength`, `blackHoleSize`.

### Showing what an eye sees of a body falling in (2026-12-02)
- Wanted / got: the solids' fall as a camera would see it, lensing and freezing included; the operator found
  the earlier fall unreal (bodies in proper time crossing the horizon at the shadow's edge). Once the fall
  ran by the camera's clock and every point was lensed, three framings in a row still showed nothing of it:
  from behind the line the solids reach the hole in front of it, where lensing barely moves a picture, and
  their light's shift turns them black on the black shadow before they get there.
- Cause: lensing pulls a picture into arcs only for what lies beyond the hole, and the shift of light from a
  body falling away from the camera is g^4, a hundredth of its light by 2 r_s. And Camera Pan Y moved
  nothing in 3D: the hole stayed where Position Y anchors it, which is what moves it there.
- Now: frame the last of a fall from the hole's far side (the camera round past the hole, the line about 8
  degrees off its line of sight) and lower the body's `redshift` to keep it in sight; move the hole on the
  frame in 3D with `blackHoleY`, not Pan Y (knobs.md, section 11: a pan moves the point the zoom holds
  still, in either mode, and nothing at a zoom of 1).
- Where: `films/fourth_dimension_pop/clips/10_more.js` (CAMERA, SHIFT), `src/lib/film_body.ts`.

### Solids drawn as outlines read as 2D (2026-12-02)
- Wanted / got: 3D solids stretched by the tide; the operator saw thin wire outlines and called them 2D
  figures with no realism, after picking a lit 3D mesh at the start of the task.
- Cause: the bodies were `line`s between corner places, which give no faces, no light and no depth order.
- Now: the shape `body` (film_body.ts) draws a solid's faces cut into lit pieces, sorted by depth, and drops
  each point itself; check a choice the operator made at the start before building around it.
- Where: films/fourth_dimension_pop/clips/10_more.js, shot noodle.

### Solids spaghettified down the funnel instead of in space (2026-12-02)
- Wanted / got: a 3D body stretched by the tide as it falls into the hole; the operator saw 3D solids
  sliding down the sheet's 2D funnel and stretching along it: "физика не работает, 3d фигуры
  спагеттифицируются по 2d воронке".
- Cause: the clip's body rode `{ sheet }` places (and later heights over them), so it fell along the
  diagram of the well, which is a picture of curved space, not a path a body takes.
- Now: a body that falls takes `{ space: [x, y, z] }` places round the hole's middle and falls straight at
  it, each corner on its own line; the well, if drawn, is flattened (Well Depth 0) while it falls and comes
  back only where the film reads the pull as the well.
- Where: films/fourth_dimension_pop/clips/10_more.js, shots noodle and noodlew; `sheetAroundPoint`.

### A title made of the field read as grey dust (2026-11-29)
- Wanted / got: the reel's title, then its two thoughts, gathered out of the field as words (`shapeA` as
  text); the operator called the frames cringe: grey grainy letters in a wide face cut by the frame's edges,
  the same words again in the subtitle under them, and a ghost of the title still standing while the voice
  said "здесь темно".
- Cause: words of the field are lit only while their particles move, so a held word is grey grain at best
  (Stir), and at a reel's size its strokes read as dust, not type.
- Now: words a viewer must read are type: a caption, or the scene's title, crisp and able to crumble into a
  hole (`title` with `titleExit` 'Falls into the black hole'); the field draws forms. No words twice on one
  frame, and nothing on the screen that the voice says is not there.
- Where: clips 1 and 3 of `films/meditation_4d` at commit 0218510.

### Words of the field hidden by a body of the powers of ten (2026-11-29)
- Wanted / got: a thought's words, the field's own (`shapeA` as text), standing in front while the frame flies
  out to the Earth; got the Earth's globe, and on the next flight the Sun's disc, drawn over the words.
- Cause: the bodies of `powers` are shapes over the frame, and every shape lies over the scene, the field
  included (`film_powers.ts`, "Its shapes lie under the film's own").
- Now: place the words clear of each body at its stop (the Earth at a frame of 10^7.65 m, a sixth of the
  height, the words above it), and leave out of `bodies` one a flight carries across the words (the Sun).
  Still missing: a body drawn under the field. The scene's title lies under them too.
- Where: clip 3 of `films/meditation_4d` at commit 205477c, `WORDS_OFFSET`, `EARTH`, `bodies`.

### The operator sent back a silent breath and a narration that only re-voiced its source (2026-11-29)
- Wanted / got: a meditation whose voice is "inspired by" an author's video; got her transcript said again in
  her cloned voice ("ты ничего не изменил", 2/10), and a breath of 10.5 s with no voice, which the player
  named as its chapter "дыхание" and the operator read as a dead pause.
- Cause: "inspired by" read as "the same words"; the breath's light was its motion alone, too little to hold
  ten seconds of silence.
- Now: a narration inspired by a source is a new text in the source's manner (its structure, its register,
  its kind of sentence) with none of its sentences, shown to the operator before any rent; a breath or any
  practice is said as it is done, no silence longer than about 2.5 s without something new in the frame.
- Where: `meditation_4d/clips/breath.js` at commit 6a2fe57, the film since removed; the reel's text at commit 205477c.

### A subtitle cannot be handed to the hole (2026-11-29)
- Wanted / got: the operator's rule for a film, the hole as a drain that "sucks in thoughts (the subtitles)":
  a line's subtitle swallowed by the hole at its last word; got a layer that cannot move: every piece of a
  subtitle stands at the film's one `subtitles.at`, opacity 1, no values in time.
- Cause: `planSubtitles` in `src/lib/film.ts` cuts the speech into pieces and places each where the style
  says; the scene's laws (the title's fall, gravity) do not reach the caption layer.
- Now: a clip whose one line is the thought turns its subtitles off (`film({ subtitles: false })`) and
  draws the line as the scene's own title in its place (`titleOffset` 0.3 at 9:16), solid letters
  (`titleDust` 0, `titleGlow` 1.5, `titleSize` 0.7), falling into the hole on its word (`titleExit`
  'Falls into the black hole'; the pull is Gravity's own multiple, so the hole needs Gravity). Still missing: a
  piece of the subtitles handed to the title's fall at its last word, which a clip of several lines needs.
  A thought of a few words can instead be the field's own words (`shapeA` as text), let go into the hole.
- Where: the thoughts and `drop` in clip 3 of `films/meditation_4d` at commit 0218510.

### A gold point stayed lit while the picture faded to black (2026-11-29)
- Wanted / got: "you" as a small gold point drawn with `draw` at the clip's middle, gone with the picture at
  a fade; got it standing on the black card and on the black at the clip's end.
- Cause: shapes and captions lie over the fade (`docs/films.md`, "Over the frame": from below the fade,
  the shapes, the captions), so `fade` darkens the scene alone.
- Now: give a shape that belongs to the picture an opacity that follows the fade (`1 - dark(s)`, the same
  curve the fade's track is driven by). It does not move with the 3D camera either: keep the form round it
  at the camera's pivot, or turn the camera only about the vertical through it (pitch 0, no float, no
  bank). Still missing: a shape that lies under the fade and in the scene.
- Where: the gold point in `meditation_4d/clips/breath.js` at commit 6a2fe57, the film since removed.

### Two forms of the field side by side read as a word (2026-11-29)
- Wanted / got: the reel's two states as a ring and a doorway arch gathered side by side; got "оп", the arch
  an п and the ring an о, level as letters.
- Cause: a ring and an arch of one height at one level are letter shapes to a Russian reader.
- Now: set two forms apart down the frame's diagonal, or give the arch a step under it, before the first
  preview.
- Where: `TWO` in clip 2 of the reel's first cut (`films/meditation_4d`, commit 11fdd5f).

### A picture over the frame hid the scene's arrowhead (2026-11-29)
- Wanted / got: the infographic's traced light ending in its arrowhead at the observatory's slit; got the
  path stopping at the dome's edge with no head, the picture laid over it.
- Cause: shapes and pictures lie over the finished frame, the scene's Sheet Marks included, so a picture
  centred on `{ light: 1 }` covers the last stretch of the path and its head.
- Now: stand a picture at a mark with `shift` so the mark's head stays in the clear (the observatory's slit a
  third of a radius past the observer). Still missing: a way for a picture to lie under the scene's marks.
- Where: `films/infographic_style/infographic_style.js`, the observatory's `draw`.

### One clip of a reel given a new Earth, the others left with the old one (2026-11-28)
- Wanted / got: the operator, at 9:20 of `fourth_dimension_pop`: "the Earth here is the outdated one".
  Clip 1 had become a 3D globe; clips 11 and 13 still drew the flat Apollo 17 photograph.
- Cause: each clip carries its own copy of the Earth's shape, and the change that made the globe touched
  the clip it was asked for alone.
- Now: before changing how a thing looks in one clip, grep the reel's clips (and its sibling films) for the
  same thing (`grep -n "earth" films/<reel>/clips/*.js`) and carry the change to each. The Earth is now the
  scene's own planet (`planet`, knobs.md "A planet in the hole's stead"), set by keys, so clips that set the same
  keys draw the same Earth. Still missing: the pop clips 1, 11 and 13 moved from their `globe` shapes onto it.
- Where: `fourth_dimension_pop` clips 1, 11, 13.

### A galaxy laid on a black hole's well (2026-11-27)
- Wanted / got: a spinning galaxy on the sheet; got the operator's "what are these crooked settings?": the
  disc a solid record at 9000 particles, its core a lit ball at the bottom of a narrow throat, hanging under
  the galaxy, and the size-8 hole's black shadow sticking out above and below the core like a saucer.
- Cause: the sheet's dent is a black hole's throat at any depth, and the core was laid on the hole, which
  sits at the throat's bottom; a shadow of 1 radius is taller than a flattened core.
- Now: a galaxy sits in a shallow dish: the hole small (size 3) and its well widened as many times (Well
  Width), depth 1.2 of the old radii; the core a soft oval in the disc's plane wider and taller than the
  shadow; seen from 76 degrees, so a mass under the sheet hangs clear below the disc instead of projecting
  onto its near edge; the disc's count swept at the framing (2500). A dish with no throat is now a star's or a
  planet's surface (`neutronSurface` alone, which from 1 up also takes the matter that reaches it, or `planet`
  with `planetSurface`, which also draws a ball).
- Where: the third picture of `films/fourth_dimension_pop/clips/10_more.js`.

### Matching a reference by the reviewer's notes, not by the reference (2026-11-27)
- Wanted / got: the infographic's funnel as the reference draws it; the film-review agent called the well
  too flat, then too narrow, then sagging, and each fix followed the last note. The operator sent the well
  back as hanging far below the star.
- Cause: a reviewer judging tiles of 768 px drifts from round to round, and the brief left the look to its
  notes; nothing compared a still with the reference side by side.
- Now: put a still and the reference side by side and fix what differs; take a reviewer's note on looks
  only when it moves the still toward the reference. What is missing is a review step that shows the
  reviewer the reference beside each tile.
- Where: `films/infographic_style/infographic_style.js`, the well (`gridDepth`, `gridLift`).
