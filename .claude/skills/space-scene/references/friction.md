# Friction log: where the scene, its tools and its instructions fought an agent

Each entry is time some agent already lost and nothing else yet prevents. One is due, before the report, when
the scene, a knob, a tool or the machine forced a detour; when the instructions (the `space-scene` skill and
its `references/`, `space_guide`, `describe`, the `space` server's text) cost a step: a prediction the tracer
contradicted, a missing gate or trap, two sources that disagree, a fact found only in the code; or when the
operator sends back a defect you could have caught. An entry, newest first within its section:

```
### <what you were trying to do, in a few words> (YYYY-MM-DD)
- Wanted / got: what you meant, and what the picture, the tool or the instruction gave instead.
- Cause: why, once known; for an instruction, its file and section with the words that misled.
- Now: the habit that avoids it, or what is still missing (the knob, the code, the sentence that would have
  saved the step), so the next agent can build it.
- Where: the files, knobs or commands; the film and second if the operator found it.
```

Once the missing piece exists (a knob, a fix in code, a sentence in `knobs.md`, `films.md`, the guide or
`describe`), the change that adds it deletes the entry. A recipe that works goes beside its knob, not here.

## Telling the film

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

## The scene

### A table's law held only where its check points stood (2026-12-10)
- Wanted / got: E12, the merger's phase table run again over the scene's range (q to 1100, spins to
  0.998). The first run broke the phase law at once, (2,1) missing by 0.108 rad against the 0.08
  `attachPhases` claimed, and it took two more pod runs and a turn back to the agent that sent the task.
- Cause: the claim was measured at 300 check points of q 1 to 30 alone, and E12's Target sized the run's
  grid by that claim. Past q 100 the model attaches by another rule (its t_ISCO looked for only in its last
  250 M of fine dynamics, then its attachment clipped to the dynamics' end), which puts two kinks in every
  phase on a slant in ln q and the heavier's spin, and the heavier's spin wanted steps half as long
  everywhere. Neither was in the plan, the code or the paper.
- Now: a table read by a cubic is sized by its check points where it will be read, before the run: drop
  every other node of the last run and read the dropped points back (it told which spin needs the steps in
  minutes, with no pod), and record in the run how the model found each number (v5_attach.py's `branch`),
  so a kink is told from a steep stretch. Still missing: the kinks read by the model's own rule (E19).
- Where: `scripts/ringdown/v5_attach.py`, `merger_fits.ts` (`attachModel`), `scripts/laws/merger.mjs`.

### A ray march held near the default hole, then run at the knobs' ends (2026-12-10)
- Wanted / got: F11's march of a pixel's ray to the dust's sheet, its time within 2%; 48 even steps of 0.1
  rad held 0.5% round the default hole and at sheets within 5 radii, and missed by 40% to 5 000% from a
  camera 770 r_s off (Size 0.3%) or at Dust Depth -190, where most of the ray's time lies far from the
  hole; a sheet behind the blast then stayed dark on the screen, the front's and the echo's fades running
  on the camera's clock while the grain's light came late.
- Cause: the time was integrated as dt / dphi = 1 / (b u^2 (1 - u)), which grows as r^2 where the ray is
  far and the even step is long; the mirror row's inputs stopped at the default hole's neighbourhood.
- Now: a march's row takes the knobs' ends among its inputs from the first run (the farthest camera Size
  gives, a slider's ends, a ray skimming the shadow); a time along a ray is its chords plus what the clock
  adds past them. A strength that fades on a clock is read at the moment the light that shows it left.
- Where: `src/lib/blast_echo.ts`, `scripts/mirrors/rows.mjs` ("echoGrain, round a hole"),
  `BLAST_ECHO_MAIN` in `composite_show.ts`.

### A placing on the main thread timed by its seconds, not by its longest task (2026-12-10)
- Wanted / got: E13d's placing of the sheet's matter, timed by the page's whole wait (3.31 s at 200 000, Sheet
  Orbit 0.5), landed; the agent that sent the task sent back the 2.7 s of it that was one task, in which the page
  drew 5 frames a second. E13c's placing and a kind's working out (290 ms at Pull Falloff 4) were the same.
- Cause: `measure.mjs --born` told the wait, the main thread's busy seconds and the frames a second, and no
  number read a single task; CLAUDE.md's rule ("a long task while the scene runs makes the next frame jump")
  was read for Settings, not for the past.
- Now: `measure.mjs --born` names the longest task from the call, and the placing and the kinds come a slice
  a frame (`send` in `field_feedback.ts`, `orbitKind`'s jobs in `orbit_age.ts`). A new piece of main-thread work
  the past waits for is read by that line, never by its seconds alone.
- Where: `scripts/measure.mjs`, `src/lib/field_feedback.ts`, `src/lib/orbit_age.ts`, `src/components/particle_canvas.tsx`.

### A class's share that stays, missed by a sample, and a reference past too short (2026-12-10)
- Wanted / got: the sheet's matter placed at its age (E13d), held against a long past on the step's model.
  E13c's law passed while a class some of whose orbits stay (a share below 1 / 1 024) was placed as if none
  stayed; and Pull Falloff 4 on the sheet read 3.7 standard deviations from the model's past, where the
  placing was right and the past was not.
- Cause: 1 024 sampled births cannot see a share under 1 / 1 024; the law's count of what goes out and in read
  a birth of the last step, with no radial speed, as going out; and the model's own past at 1 000 particles
  and 3 000 steps had not settled at Pull Falloff 4 (two of its seeds stood 1.56 apart, against 2.08 for the
  placing at 3 000 particles and 6 000 steps).
- Now: a class's staying share is found over a grid of what a birth is drawn from (`stayShare`); a law that
  holds a placing against the model first reads the model against itself, two seeds, at the length it uses.
- Where: `src/lib/orbit_age.ts`, `scripts/laws/birth.mjs`, `scripts/laws/step_model.mjs`.

### A past's class read as settled from births all at one step (2026-12-10)
- Wanted / got: a bound for matter in orbit's past (E13c), read as the steps after which its counts stop
  moving. Born all at the past's first step, a ring of tilted circles never stopped: it went round in step
  for good, and no bound came. Then a span from the fastest birth's orbit fell short where Scatter is wide,
  and one from the longest of a sample of births came out past 10^150 frames.
- Cause: a stream gives birth all along, and a past that births all at once at its first step is not the
  stream's at any length; the slowest orbits of a class are its near-marginal ones, not its fastest; a search
  for a turning point by steps of a third in the log of the radius stepped over relativity's barrier, and the
  time integral then crossed a forbidden band.
- Now: a class's past spreads its births over the past's steps (`orbitWaits`), its span is the longest of a
  sample of its births' own times, and the search steps a hundredth of the radius at most (`orbit_age.ts`).
- Where: `src/lib/orbit_age.ts`, `step_birth.ts`, `scripts/laws/step_model.mjs`; docs/scene.md, "Matter in
  orbit is born at its age".

### The census's sweeps hold the whole field inside the second hole (2026-12-09)
- Wanted / got: E13b's check, a second hole's past in the census's four runs (`scripts/gl_calls.mjs`, every
  slider at a half, flat, four fifths, its top) with the cases after it off. In all four the second hole
  (Companion Size 550, 880 and 1 100 main radii) takes everything within 7.7e5 to 1.4e7 scene units of it at
  Event Horizon 1, and 1e9 to 3.5e10 at the runs' own Event Horizon, where the field's farthest place is 1.6e4
  to 8.4e4 from it: every birth of the disc is taken in its first step, and the step's rebirth puts it on the
  far end's plane in the ring from that capture radius to twice it about the hole's axis (`rebirth` in
  `step_birth.ts`). The runs' field is that ring, far outside the column, at rest (a half) or grazing the hole
  at 2 800 and 11 600 c (four fifths, the top).
- Cause: the sweeps lay every slider at a share of its range for the uniforms' sake; a second hole a half of
  Companion Size's range across is a hole 550 times the main one's, and the sweeps were not read for where
  the field stands.
- Now: before taking a census run as a scene's check, read where its holes' spheres stand against the field
  (`companionCapture`, `captureRadius` times the step's scene units a pixel, against the column's farthest
  place). Still missing: a set of runs for the field's past whose field stands outside every horizon.
- Where: `scripts/gl_calls.mjs` (`scenesOf`), docs/physics_plan/e_matter.md, E13b to E13h.

### The traced disc drew nothing, on the page and in films (2026-12-09)
- Wanted / got: the ends of Disc Doppler, Disc Beaming and Disc Tint, swept on the Traced Disc preset. Every
  still was black but the ring, at every value and with the lens's reach cut, and the preset drew the same
  on the page: the flows the disc takes leave the strokes, and nothing came back through the lens.
- Cause: 80f9ed2 (G1) made the flows' `seen` always see in perspective, multiplying a point by the focal,
  and the disc's map draws its flows with no camera, focal 0: every stroke fell on the map's middle, inside
  the shadow. No check draws the disc: `lab.mjs shaders` builds its program, `gl_calls.mjs` hashes its
  calls, and neither looks at the map.
- Now: `seen` lays a point straight on again where the focal is 0, and `node scripts/lab.mjs disc` runs the
  scene on the preset and reads the map back, failing one that is empty or holds its light in its middle
  (with the bug put back: 4 texels covered, all inside the horizon; on master 71.4% of the map, 0.21%); a
  change to what the map is drawn from owes it (CLAUDE.md, "Checking a change"). Still missing: a check that
  reads back each other texture the card draws for a later pass, which, as the map did, can go dark or
  wrong while every check passes. None is read back by any check today:
  - the layer of lines, `lines` and `frontLines` (the orbits' traces, the lattice, the flows the disc does
    not take), drawn anew each frame and read by the composite: `light.mjs` reads the trails alone;
  - the light the field leaves in the photon ring, `ringLight` (`lightRing` in `field_feedback.ts`), which
    the composite reads;
  - a shape's census, its rows' sums and its tally, `shapeCensus`, `shapeRows`, `shapeTally`, which the
    step's claims read;
  - the gas's census and means, `gasSums` and `gasMeans`, which the step's collisions and pressure read:
    `lab.mjs step --collisions` sees them only through the records they move;
  - the finished frame and the bloom's levels, `frame` and `bloom` (the finish pass): `bench.mjs passes
    --readback` reads one pixel of them for its clock, not what they hold;
  - the copies a film seeks to (`save` in the renderer: the trails, the front, the lines, the disc's map),
    which `load` lays back unread.
  The tables the main thread sends up (the ring's energy, the light front's delay, Ray Image, the neutron
  star's lean, the merger's wave, the photons, Sheet Marks, the jets, the shapes' places, the shadows'
  outlines) are worked out on the main thread, where a law reads them in Node with no card, and the trails and the strokes' fresh layers are
  read by `light.mjs` (`measure({ light })`); a film's frame packer (`frame_pack.ts`) lies outside the scene.
- Where: `seen` in `src/lib/line_shaders.ts`, `drawDiscMap` in `src/lib/particle_renderer.ts`,
  `scripts/lab/disc.js`.

### Kerr's circle near a fast spin set going below its speed (2026-12-09)
- Wanted / got: matter on the sheet set going on Kerr's circles round a hole of spin 0.998, to hold the
  sheet's law to them; the circle 0.742 r_s out sank toward the hole frame after frame while its energy and
  angular momentum held, and at Far Clock 1 the horizon took it.
- Cause: `circleSpeed` (kerr_orbit.ts) and its twin `kerrCircle` (step_kerr.ts) hold the root under their
  speed at a tenth of r^1.5, "inside the photon orbit", but at 0.998 that floor reaches out to 0.78 r_s, past
  the photon orbit going with the spin (0.54 r_s) and the last stable orbit (0.62 r_s): circles between are
  given 0.5 to 0.9 of their speed (0.904 c at 0.742 r_s, where nature's is 0.995 c). The step reads it only
  as the first guess of the birth's secant (`orbitSpeed`), which the secant then solves.
- Now: a law takes nature's circle in its closed form (`circleOf` in scripts/laws/sheet_matter.mjs). Still
  missing: the floor where the comment puts it, at the photon orbit's root, in both twins together (the
  mirror row `kerrCircle` holds them to each other, not to nature).
- Where: `circleSpeed` in `src/lib/kerr_orbit.ts`, `kerrCircle` in `src/lib/step_kerr.ts`.

### A law of the trails held at the default Trail Fade alone (2026-12-09)
- Wanted / got: the fade's cost under F2's light that adds. A model of the card's rounding (each frame's
  fade and stroke rounded to a half float) found F2's trails short of the steady light its law names, by
  0.3% at the defaults and 6 to 27% at Trail Fade 0.01 on a 240 or 360 Hz display, which `pnpm test` (in
  doubles) and `light.mjs` (at Trail Fade 0.15) had passed.
- Cause: near its steady level a light's change in a frame is its share of a small fade, under half a step
  of a half float's 10 bits there, which rounds back to itself; a law read in doubles has no rounding to
  find, and the card's check ran one Trail Fade.
- Now: the fade is owed and taken once it comes to a halving (`OWED_MOST`), and `scripts/laws/light.mjs`
  holds every fade to a half or more at Trail Fade 0.01 to 1. Read a law of the trails on the card at the
  ends of the knobs it reads too (`light.mjs --set '{"trailIntensity":0.02}' --rates 60,240`), and model a
  rounding in Node before the card (a few lines that round to the format, as `glsl_run.mjs` rounds to 32
  bits). Still missing: such a model of the trails' format among the laws.
- Where: `src/lib/particle_renderer.ts` (`OWED_MOST`, `trailCarried`), `scripts/laws/light.mjs`, `scripts/light.mjs`.

### A past guessed from the code, four to sixteen orders short (2026-12-09)
- Wanted / got: `gl_calls.mjs` run to its end on master. It never ended, whatever kept or hashed its calls;
  the brief guessed the past's draws of many steps (f28adfa), and the agent before guessed some ten million
  draws. Read off the frame, the newborn's past of its sweeps is 6.1e10 steps at a half of every range,
  4.8e16 at four fifths and 3.5e20 at the top, three draws a step while the gas is mapped. The stand-in runs
  some 24 000 such steps a second even with nothing recorded, so the sweep at a half alone would take a month.
- Cause: no past is cut (00c0708), and 65a1f3e moved the ends to Pull Falloff 12 and Gravity Reach 2 100. In
  those sweeps the flight does not carry the births away (a second hole, matter in orbit), so the past is two
  falls from the field's far end. Past Pull Falloff 4 such a fall runs for days to years
  (docs/physics_plan/e_matter.md, E13).
- Now: read a span off the frame before reckoning a run's length (`scene.frame.fieldSettle`, as "A stand-in
  scene in a deep corner" below reads it). `gl_calls.mjs` carries 250 000 steps of a past at most and names
  the whole span on stderr. E13 carries a past by the fall where every newborn falls from rest toward one
  hole (`newborn_fall.ts`, 09.12.2026); the sweeps are not such a field and keep theirs, 8.6e10, 5.8e16 and
  4.2e20 steps since c842a6f. Still missing: their own pasts (e_matter.md, E13). A film at those knobs would
  never render either, and `space.mjs check` does not name a past longer than a render carries.
- Where: `PAST_MOST` in `scripts/gl_calls.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### A birth judged by its first seconds near the hole (2026-12-09)
- Wanted / got: the field born with a short past beside the field born with the long, read as the earlier
  checks of the birth read it: within 2 r_s from the first second, the fastest, the distance bins round the
  hole. They agreed, and both fields carried two defects those checks had passed. Nothing made anew what a
  hole flung aside past the column, so the field thinned as it ran: master's default page held 2 064
  particles past the column at its birth and 3 242 two minutes on, 4 746 and 6 957 at Base Speed 5. And the
  newborn went up with the flight's own speed, bound where their births were not: 280 of the default field
  (1 280 at Base Speed 5) circled the hole for good, on orbits no birth at the far end has.
- Cause: within 2 r_s over the first half minute reads neither what leaves the column nor what circles at 10
  to 60 r_s, and the model of the step had the card's rule and the page's birth, so it read the same.
- Now: the step makes anew what leaves the column's sphere going away, and a newborn goes up with its fall's
  speed (docs/scene.md, "What leaves the field is made anew", "The field is born as the stream");
  `scripts/laws/birth.mjs` counts the newborn bound whose birth was not. Hold a birth to a stream born at the
  far end alone and run three times the span, and read past the column (`--to 20000`) and over the last
  minute too. Still missing: `measure.mjs --born` printing what stands past the column unasked.
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `bornSpeed` in
  `src/lib/particle_simulation.ts`.

### Main-thread arithmetic that allocates nothing in the source and still fills the heap (2026-12-09)
- Wanted / got: a magnetar's loops laid each frame with no object, array or closure made (`traceLoop` in
  `magnetosphere.ts`); the code made none, and the run still collected its young heap every few dozen frames,
  some 15 KB a loop of 256 points, and ran three times slower than its arithmetic.
- Cause: V8 keeps a number written to a module-level `let` as a box it makes anew at each write, and a number
  handed to or returned by a function it does not fold into its caller (a long caller's calls usually) is a
  box made for the call. `process.memoryUsage().heapUsed` and the inspector's sampling heap profiler both
  missed it; a frame loop written at a module's top level boxes every number too, since it runs once, in the
  interpreter.
- Now: per-frame scratch numbers live in a module's `Float64Array` (`sums`, `place` in `magnetosphere.ts`),
  numbers go to hot helpers through it rather than as arguments, a function's result is written there, and a
  hot loop's body is written out in its function; `Math.hypot` of three takes their list too. Count the
  young heap's collections over the frames with a `PerformanceObserver` of `gc` entries (`kind`
  `NODE_PERFORMANCE_GC_MINOR`), the frames inside a function: `scripts/magnetosphere/lay_bench.mjs` does.
  A function the engine compiles and throws away again boxes every number while it waits: `node
  --trace-deopt` names it and why. An index of -0 was one (`w[-first]` with `first` 0 in `foldWeights`,
  "not unsigned int32" at every film's low twists, some 700 bytes a call of `fillTwisted`, 2026-12-09):
  an index is never a negated number. Again the same day (the past as old as the stream): `settleSteps`,
  which `advance` runs each frame, and `bornSpeed`, run for each newborn, handed numbers to helpers and made
  one collection in 60 000 frames and fourteen in 600 growths of 500, none once the numbers went through
  `birth` (`particle_simulation.ts`). Still missing: that habit in CLAUDE.md's "The per-frame path
  allocates nothing", and a check of it in `pnpm test`.
- Where: `src/lib/magnetosphere.ts`, `layDipoleLoop` in `src/lib/sheet_marks.ts`, `settleSteps` and
  `bornSpeed` in `src/lib/particle_simulation.ts`.

### A law of birth given to the card's rebirth alone (2026-12-08)
- Wanted / got: E2's flight as the speed a particle is born with, written into `rebirth` (`step_birth.ts`);
  at Nature `measure()` then read 1 187 particles within 2 r_s at 14.6 s, a wave of the whole first field
  falling from rest into the hole, though no particle made anew stood still.
- Cause: a particle is born in two places: on the card when the step makes it anew (`rebirth`), and on the
  main thread when the field grows, the scene's first 24 000 among them (`spawnParticle` in
  `particle_simulation.ts`, which wrote a kept speed of 0). Nothing in either says the other exists.
- Now: a change to what a particle is born with goes into both; `spawnParticle` takes the flight from
  `SpawnSettings.speed`. Still missing: one text of a birth both read, or a law of `pnpm test` that holds
  the two to the same record.
- Where: `spawnParticle` in `src/lib/particle_simulation.ts`, `rebirth` in `src/lib/step_birth.ts`.

### A gated effect in the composite still cost the default scene (2026-12-08)
- Wanted / got: the neutron star's new face (a black body, the heat under its dipole, the turn's shift)
  behind `u_neutron > 0`, which CLAUDE.md's "The composite shader is gated effect by effect" reads as free
  while the star is off. The default scene, which draws no star, read the composite 61 us a draw dearer
  (median of seven pairs, 2.4%) and dearer in every pair against master's build in one turn.
- Cause: under ANGLE's D3D11 the whole function is compiled into the one pixel shader, gate or none: the
  code's registers and size cost every pixel, whatever the branch does. The star's face as it was before
  (veins, plasma) had cost the same and was never measured against a control.
- Now: an effect whose code is long goes into a variant of the composite of its own, as the traced disc
  did: a `#define` its parts stand inside (`NEUTRON_STAR`, `TRACED_DISC`), a source in `VARIANT_SOURCES`
  (`particle_renderer.ts`), started by `prepare` and picked by the frame's settings. The star's variant
  gave the default scene back its cost (four pairs, two either way, medians 2519 against 2578 us). A change
  that adds to the composite reads the default scene against a control in one turn. Still missing: a
  sentence of CLAUDE.md's invariant saying a gate is not free and when a variant is due.
- Where: `src/lib/composite_shader.ts`, `composite_bodies.ts`, `particle_renderer.ts`;
  `docs/frame_cost.md`, "A neutron star's surface as physics gives it".

### A photon held at the photon sphere, to read its circle off a still (2026-12-08)
- Wanted / got: one photon circling the hole, to measure where the sheet draws the photon sphere; Front
  Place lands on tenths of a radius and Photon Count on multiples of 64, so no setting puts a photon on the
  circle, and the photons a flash sends evenly miss the critical impact parameter by a thousandth of it,
  which winds them a third of a turn before they leave or fall.
- Now: search the flash's place and the count in Node for the photon nearest the critical impact parameter
  (sin of its angle off the hole is 1 / (rho n(rho)) at the flash's place of the medium, `mediumRadius` of
  the sheet's; then `tracePhoton` for the best few): the flash 5 radii out with `gridPhotonCount` 3136
  holds photon 1668 on the rim from 9 to 15 radii of run, which knobs.md now gives with Photons. Read the
  circle off the still's pixels by sector (the red over the other channels, its mean radius every 5
  degrees), with `gridClearing` 0, or the shadow's clearing hides the rim at Well Width 1. Still missing:
  a knob that sends one photon at a chosen impact parameter.
- Where: `gridFrontX`, `gridPhotonCount`, `gridClearing`; `tracePhoton` in `src/lib/photons.ts`.

### A neutron star's surface taken for the radius Star Surface names (2026-12-08)
- Wanted / got: matter taken at a neutron star's surface "at a radius of 3 r_s", as its package says; `advance`
  holds a planet's surface in shadow radii by the true distance (`planetAt`), so the star's was first taken
  the same way, at `neutronSurface` shadow radii from the middle.
- Cause: Star Surface is where the star's rim is seen, the grazing ray's impact parameter, and the surface
  itself lies nearer by a cubic (3 r_s is Star Surface 1.41, not 1.15). That stood only in the knob's
  description ("whose surface is seen this many shadow radii from its middle") and in `sheetSlow`'s
  arithmetic; knobs.md and the package said "its surface" for both.
- Now: `docs/scene.md`, "Its surface lies inside the rim seen", and `starRim`, `starRadius` in
  `src/lib/hole_stead.ts`; knobs.md gives both radii at three surfaces. A planet's Planet Surface is its
  own radius, drawn unbent: the two bodies' surfaces are in two measures until a planet's face is bent too.
- Where: `neutronSurface`, `planetSurface`; `surfaceDepth` in `src/lib/ray_image.ts`.

### Where growth and a pull are even, in the whole field (2026-12-06)
- Wanted / got: the ring r = (GM / H^2)^(1/3) from a mass, where Expansion and the pull are even, dark
  between matter falling in and matter receding (`gravityInertia` 1); the whole field, straight on, drew
  radial streaks from the middle to the frame's edges and no ring, at any pull.
- Cause: the even place is a sphere inside a column 5000 deep, and the matter before and behind it
  crosses the same pixels at Hubble's pace. A thin slab across the sight (`farZ` 500, `blackHoleDepth`
  50, `spawnRadius` 2500, `cameraMoveIn` -59) drew no flight at all; why was not found.
- Now: the field as one narrow current through the mass, seen from the side: `spawnRadius` 150,
  `cameraYaw` 70, lit by its speed (`speedGlow` 0.35, `speedGlowKnee` 0.06), so it dims where it stands,
  with marks at that radius either way along it. GM in short sides cubed a second squared is
  `gravityStrength` × 0.277 × the shadow's radius as a share of the short side. Matter carried from within
  two thirds of the radius turns back and falls; from beyond, it leaves. Still missing: that recipe in
  knobs.md, "Expansion", and a field that can be a sheet across the sight.
- Where: `films/standoff/standoff.js`.

### A pair that spiralled in stays one hole when a live film loops (2026-12-05)
- Wanted / got: a tracer of Inspiral on the operator's screen, looping; the second round would have opened
  on the merged hole, since Distance stood still through the wrap and the gap is the pair's state.
- Cause: `?live=` wraps the film's clock inside the page's own scene and restarts nothing; the pair's
  angle carries over too. (`restart` in `scene.ts` does put the pair back, since the change that logged this.)
- Now: a film that uses `companionInspiral` holds it at 0 for its first tenth of a second, which puts the
  gap back at Distance (knobs.md, section 8). Still missing: a live film's wrap restarting the pair.
- Where: `films/_lab_inspiral.js` of the task, `stepPair` in `src/lib/companion.ts`, `film_in_scene.ts`.

### Reading where a ring stands off a tracer's still (2026-12-05)
- Wanted / got: the radius of the ring Inertia closes, to test the law of knobs.md section 3 ("Where that
  ring stands") at three inertias; the flat tracers' rings stood a whole radius outside the law's (3.1, 4.1
  and 5.4 radii for 2.2, 3.2 and 4.3), which read as a law misunderstood.
- Cause: the default lens draws the flat field as if it lay behind the hole, so a ring is seen where a
  point lens images it, farther out; with `lensingEnabled` false the rings peaked at 2.1, 3.1 and 4.4.
  And no tool reads a radius off a still: the eye is good to half a radius at 720p.
- Now: measure a place round the hole in a tracer with `lensingEnabled` false (section 3 now gives both
  sets of numbers), and from the still's pixels, not by eye: the mean brightness of rings a quarter of a
  radius wide round the hole's centre (R is `blackHoleSize` percent of the short side), with Pillow and
  numpy. Still missing: that profile from `space.mjs` itself, beside `still`.
- Where: `gravityInertia`, `orbitalStrength`, `lensingEnabled`; `space.mjs still`.

### Matter on the sheet reached the throat only by Viscosity (2026-12-05)
- Wanted / got: the guide's recipe "Matter on the sheet" and the rows of films.md, "On the sheet", drawn
  again under the step that is a kick, then a move; the default `fieldViscosity` 0.01 and 0.05 left the
  throat's wall bare, and the recipe, which did not set `threeD` false, drew the sheet standing on edge
  from the 3D camera's default place (`gridTilt` does nothing there).
- Cause: an orbit now holds, so nothing but Viscosity brings a circling disc to the last stable orbit, and
  at `gravityStrength` 1 an orbit five radii out takes 11 s, longer than a warm-up.
- Now: a shot of matter draining into the throat takes `fieldViscosity` 0.15 to 0.2 (its top) or
  `gridRideOrbit` below 1, and the flat setup names `threeD` false. Still missing: a Viscosity above 0.2
  for a disc that must drain within a few seconds at `gravityStrength` 1.
- Where: `fieldViscosity`, `gridRideOrbit`, `gridRide`; FILM_GUIDE in `src/lib/film.ts`.

### A hole opened over a title took the whole free field (2026-11-29)
- Wanted / got: a hole that takes a title's words as they crumble; got every particle of the field pulled at
  once, a frame of lit streaks rising into the hole under the words.
- Cause: a particle no shape holds obeys the pull, and at Pull Falloff 0 the pull reaches the whole field
  within Gravity Reach; the title's fall needs Gravity on (its pull is Gravity / 2.5).
- Now: in a clip where the field draws nothing, turn it off (`fieldEnabled` false); otherwise hold it in a
  shape while the hole pulls.
- Where: clip 3 of `films/meditation_4d` at commit 205477c.

### A banknote let go into a pull went dark halfway down (2026-11-29)
- Wanted / got: a shape released into a pull below the frame (Pull Falloff 0, Inertia 0.97) pouring down as
  a waterfall; got the particles browning and going out a third of the way down.
- Cause: inertia 0.97 keeps 33 times the pull's push as the top speed, near the field's speed of light
  (1.2 short sides a second at any Gravity above 0, 21.6 px a 60th at 1080), where the Doppler
  factor (`particleDoppler`) dims and reddens a stroke.
- Now: hold the top speed to about two thirds of that (Inertia 0.92 at Gravity 1.2: at Pull Falloff 0 the
  top speed is 1.04 Gravity / (1 - Inertia) px a 60th at 1080), and turn `particleDoppler` to 0 for a fall
  that is a picture, not a body near the speed of light.
- Where: `drop` in clip 3 of `films/meditation_4d` at commit 0218510.

### Timing a pass on the graphics card (2026-11-28)
- Wanted / got: what the composite pass and its effects cost a frame; got one state measuring 0.30 ms and
  0.68 ms a second apart, and a frame's `TIME_ELAPSED` round `advance` reading 4 ms for 1.5 ms of draws.
- Cause: the card's clock boosts and falls with the load, and a query round the whole frame counts the time
  the card waits for Chrome's commands as well as the time it draws.
- Now: time each draw call on its own (wrap `drawArrays`/`drawArraysInstanced` with a query, in the dev page
  through chrome-devtools), alternate the two states several times in one run, and trust only a difference
  larger than the spread between runs of one state. Still missing: a bench that pins the clock.
- Where: `EXT_disjoint_timer_query_webgl2`, `sceneHooks` in `src/lib/scene_hooks.ts`.

### Rings at equal steps along the well's surface (2026-11-27)
- Wanted / got: two cells of one well, a wide one and a thin one, the same length along the surface; the
  scene's rings are contour lines (equal steps of depth) or, with Ring Spacing, equal radii, and between two
  contour lines a cell is as long as the depth step where the wall is steep and longer everywhere else, so no
  wide and thin cell is ever equal, and no Ring Spacing between the two gives equal surface steps.
- Now: the film rules its own rings as shapes on `{ sheet }` points, one every equal step along the surface
  (a walked table of radius against surface length), leaves the scene's spokes on with Sheet Rings 1 and
  tunes the step so one ring lies on that one ring. Still missing: a Ring Spacing that lays the rings at
  equal steps along the surface, which would also clear them round the shadow as the scene's lines are.
- Where: "cells" in `films/fourth_dimension_pop/clips/06_above.js` (`RINGS`, `WALK`).

### A body that fades in or out over a hole showed the hole through it (2026-11-27)
- Wanted / got: the textbook's ball coming up with the picture and going with it; got a see-through ball with
  the hole's black shadow and the throat's crowded rings inside it at every fade (pop film clips 5 to 8), and
  at the openings the chapter's title lying over the ball.
- Cause: a shape's `opacity` dims its fill too, and shapes lie over the fade, so a half-lit ball shows what
  is under it at full strength.
- Now: a planet drawn by the scene (`planet`) never lets the hole through and fades with the picture; for a
  shape over the frame, lay an opaque black disc of the body's size under it for the body's whole life (same centre and
  values) and ramp only the body. At an opening, the chapter kit fades the picture in under the title, so
  the black disc showed alone on the lit sheet for 0.7 s, a bare black hole (review 5), whatever the ball's
  ramp: hold the whole frame black under the captions with a black rect (`size` [1.9, 1.05], its opacity
  1 until the title is gone at 2.4 s, then 0 over 0.6 s) and ramp the ball over the same 0.6 s. Still
  missing: a word of the chapter kit for "the picture comes up after the title", so no clip needs a rect.
- Where: the ball's draws at the head of `films/fourth_dimension_pop/clips/06_above.js` to `_08_ripple.js`, and at
  "mass" in `_05_sheet.js`.

### A pair's ripple not seen until the merger (2026-11-27)
- Wanted / got: crests running out over the sheet from a circling pair; got a flat-looking sheet until the
  merger, and raising `gridWaveLift` folded the throats into bright needles beside the pair (pop film 5:02).
- Cause: the spiral wave grows as 1 over the pair's distance and its crests lengthen with a slow orbit, so 6
  radii apart it is long and low; it is strongest at the pair's middle, where the steep wells fold first.
- Now: knobs.md, the pair's waves, "Crests seen while the pair still circles far apart": a faster orbit and
  coarser cells, not more lift, make the crests read. Four rounds of review went to lift and clearing alone.
- Still missing: a lift that falls off near the wells (a knob). At lift 3.5 a few pinched lines still
  converge beside the pair's middle; any lift that raises the far crests more folds them into a crease.
- Where: `PAIR`, `WAVES` in `films/fourth_dimension_pop/clips/08_ripple.js`.

## The tools and the machine

### A gate's open side that no scene of the gate check shows (2026-12-10)
- Wanted / got: every gate of the specs held by `scripts/gates.mjs` both ways (C3). The shut side, the one
  `inert` is told from, holds for all of them after 22 gates the picture refuted were corrected (Gravity
  Reach, Inertia, Far Clock, Relativity, Orbital Force and Spin Tilt act with Gravity 0 or no spin, the
  ring's side colours tint the field, Field at Hole and Sky Centre move the sky, Star Density stops no
  star, Blast Birth acts at Blast 0). The open side showed nothing for over a hundred keys, nearly all gated
  before C3: the title's (its light front and exit need the Blast Clock and the Leave clock), the shape's
  (fixed: it needed words in Shape A), the jets' and the field lines' (the jets' tables), matter on the
  sheet, the companion's slow knobs, a blast's remnant.
- Cause: a 3 s still at 640x360 of one scene per gate shows only what that scene lights by its second
  second; what needs a clock, a table or minutes does not draw there.
- Now: read `--json`'s open verdicts as "not shown", not "inert"; the shut side is what an agent is told.
  Still missing: entries in `SCENES` of `scripts/gates.mjs` for those keys (a clock set, the camera turned,
  the jets' tables waited for), so the open side holds them too.
- Where: `scripts/gates.mjs` (`OPEN`, `OPEN_WITH`, `SCENES`).

### A tracer placed by the laws' stand-in, drawn by a film that kept the slider's steps (2026-12-10)
- Wanted / got: D6's tracer, the second hole on a crossing of the Lensed Grid 36 degrees off the axis,
  placed by `frameOf` (`scripts/laws/stand_in.mjs`) at Position Y 0.755; the still put the hole 4.9 pixels
  lower, its shadow's edges read 3 to 4 pixels off on opposite sides and its ring as two lit lines either
  side of where the ray puts it, which read as an error of the change.
- Cause: a film's settings are taken to the slider's step (Position Y's 0.01, 0.755 to 0.76), and the
  stand-in takes a number as it is handed. The grid's line then passed 5 pixels off the point behind the
  hole, and a line off that point images as two arcs either side of the ring.
- Now: a tracer's settings are values on their sliders' steps (`describe` gives each step) before the
  stand-in places anything by them; on them the shadow and the ring each read within 0.72 pixels. Still
  missing: `frameOf` refusing, or taking to the step, a value off a slider's grid, as a film does.
- Where: `scripts/laws/stand_in.mjs`; `blackHoleY`, `companionDistance`, `gridCell`.

### A package's number taken by another agent the same hour (2026-12-10)
- Wanted / got: F6 entered the package that replaces its stand-in as F13 of `docs/physics_plan.md`, the next
  free number in its worktree; master had given F13 to the dust of a blast between two holes an hour
  before (F11's agent), so the rebase left two rows of F13.
- Cause: a package is named by the next free number of the checkout it is written in, and several agents
  write packages of one file at once; nothing checks the numbers of the plan's rows.
- Now: name a new package after `git fetch`, against master's plan (`git show master:docs/physics_plan.md`),
  and look again after the rebase. Still missing: a check, in `pnpm lint`, that no number of **Order** stands
  twice and each has its section.
- Where: `docs/physics_plan.md`, **Order**; `docs/physics_plan/*.md`.

### Two mirrors the model of the card held and the card did not (2026-12-10)
- Wanted / got: `lab.mjs mirrors` on the RTX 3070 failed `traceSweep` (0.0295 rad at a ray just outside
  the shadow from 100 000 r_s) and `neutronSeen` (0.0129 at 0.9997 of the star's rim), both of which
  `pnpm test` held; docs/scene.md said the card gave the model's 0.0054 for the second.
- Cause: the model took the card's `sin` and `cos` as JavaScript's rounded to a float, good to a share of
  the number; a card's are good to some 1e-7 whatever the angle (`sin(1e-7)` is 0, `sin(2.65e-5)` 0.36%
  short), which the sweep took the impact parameter from. D2's far camera brought the small angle into
  use, but the row's inputs had it before. The neutron star's place failed at 5bec84b3 too, the commit
  that wrote the card's number down: near the rim, where the place moves the image least, the half-float
  table's rounding moved it more on the card than in the model, which rounds a half float to nearest.
- Now: the model cuts `sin` and `cos` toward 0 to a whole 2^-23 (`sinCos` in `glsl_run.mjs`) and fails the
  old sweep there (0.010); the shader takes a ray's angle as its sine and cosine from lengths, and Ray
  Image's table is 32-bit floats. A number said of the card is read off `lab.mjs mirrors` in the commit that
  says it. Still missing: what the card does to a half float (`table(.., { half })`), which the model does
  not reproduce; a row whose function inverts a flat stretch of a half-float table is read on the card.
- Where: `scripts/mirrors/glsl_run.mjs`, rows `traceSweep` and `neutronSeen`, `traceSweep` in
  `composite_lens.ts`, `sendRayImage` in `particle_renderer.ts`.

### Stills of a change drawn from the build before it (2026-12-09)
- Wanted / got: stills of D1's lab film, where a blast's light front, the sheet's photons and a ringing
  hole's wave cross 10 radii of the hole together at its second 2.0; the front stood at 11.6 radii with the
  lens off, while the scene on the stand-in (`sceneOf` with the film's settings) handed the composite 10.0.
- Cause: `space.mjs preview` and `still` draw the `dist/` the checkout last built, an hour older than the
  change to the blast; that build's law, the front at the frame's far corner in Light Crossing's seconds,
  puts it at 0.25 s × 1 503 px = 376 px, the 11.6 radii seen. The live screen (`screen.mjs live`, served
  from the source) showed the new law meanwhile, and nothing tells which build a still was drawn from.
- Now: `pnpm build` before the first still of a change, and a still that disagrees with a law of
  `pnpm test` is redrawn from a fresh build before anything else is suspected. Still missing: `space.mjs`
  printing the time of the `dist/` it draws and saying so when `src/` is newer.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (`preview`, `still`), `dist/`.

### Every law a change of units moved, seen one a run (2026-12-09)
- Wanted / got: the laws a change of Base Speed's unit moved, to convert them in one pass; `pnpm test`
  stops at the first broken law and prints none after it, so each run named one.
- Cause: `scripts/laws.mjs` ends the run (`process.exit(1)`) at the first BROKEN; a waiting law's tally
  goes on, a law's does not.
- Now: a throwaway copy of the runner whose laws' tallies go on (`createTally(true)`), deleted after the
  run. Still missing: `node scripts/laws.mjs --all`, every law run and the broken listed at the end.
- Where: `scripts/laws.mjs`.

### A paused turn held against a reference player drawn in the same page (2026-12-09)
- Wanted / got: the frame a paused turn draws, byte for byte against a player of the film turned so since
  its first frame, made in the same page after the live one; after nine timed turns and a drag the
  references laid a caption's plate up to 10 levels apart on 12 801 pixels, which read as the turn's
  defect for two runs, while the live player's frames were the same bytes in every run.
- Cause: the references' 2D canvas laid the plate's half-dark fill otherwise from one run to the next (the
  page had read pixels back many times before it); not followed further.
- Now: hold the live frames of two runs against each other first, then the references; a difference that
  stays inside a caption's box is the overlay's raster, not the scene's. And a check of a turn's tail picks
  a frame whose trails hold light: `three_d` at 20 s, the check docs/films.md named, holds none, so its
  tail is two frames.
- Where: a scratch `films/_lab_*.htm` driving `createLivePlayer` and `createFilmPlayer`; `drawCaptions` in
  `src/lib/film_captions.ts`.

### Timing the film mode before a change from a dev server that serves the change (2026-12-09)
- Wanted / got: a paused film's turn timed on master and on the change, by a scratch page that imports the
  film mode's modules from the worktree's dev server; the run of master's code, queued for the machine's
  turn behind other agents' checks, would have loaded the worktree as it stood when its turn came, the
  change half written in it, and Vite reloads a page whose module changes under it.
- Cause: a dev server serves its worktree's files as they are when the page loads them, and a run that
  waits for the turn loads later than it was started.
- Now: time the code before a change from a worktree of its own at that commit (`git worktree add --detach
  <path> <commit>`, `pnpm install --offline --frozen-lockfile`, `node scripts/screen.mjs dev` there), and
  touch no module of the worktree whose run is queued until that run is done; drop it after with
  `node scripts/worktree.mjs drop`.
- Where: a `films/_lab_*.htm` page on `node scripts/screen.mjs dev`; `scripts/turn.mjs`.

### White points read where the picture was already near white (2026-12-09)
- Wanted / got: each brightness's white point, the least value at which its brightest place turns white,
  bisected on 1080p stills where they differ from one without it. On F2's light, whose stream already lies
  near white, a speck of the effect tipped those pixels: thirteen white points came out three times too low,
  Light Power's at 0.02. Five never whitened (Skim Light, Flow Light, Star Flare and its sides, whose ring
  holds its energy in a byte, and Cluster Light, which adds galaxies and not their light), and Core Deep Red
  hid in the shadow, where the supernova's centre stands.
- Cause: a mask of what moved counts the pixels under the effect that were bright before it.
- Now: read a white point only where the picture without the effect is under half white in every channel,
  its own place (the rule over the brightnesses in `simulation_specs.ts`); bisect the knob only after a
  still shows its light, at the moment a scan of its clock finds brightest; a light that cannot whiten ends
  where the picture stops. A series holds the machine's turn in blocks of minutes, or every still waits
  behind each other agent's measurement.
- Where: the `Ends:` comments of the brightnesses in `src/lib/simulation_specs.ts`, `scripts/turn.mjs`.

### A circle's rate on the card read off one line in twenty (2026-12-09)
- Wanted / got: how fast Kerr's circle on the sheet goes round on the card, at Far Clock 0 and 1, from
  `lab.mjs step --sheet --records ... --every 20` (and `--every 40`); the angles of its lines said 1.2 and 1.5
  degrees a step, eight to sixteen times short of Kerr's rates and faster by the far camera's clock than by
  the body's own, which nature has the other way round.
- Cause: the circle goes round 19.2 degrees a step by its own clock and 10.5 by a far camera's, more than a
  turn between two lines, and an angle read off a place is the angle modulo a turn.
- Now: read a line every step, or unwrap each line's angle by the rate the law expects (as the law
  `circleRun` in scripts/laws/sheet_matter.mjs does), before a rate is taken from `lab.mjs step`. Still
  missing: `lab.mjs step` printing the angle each particle has turned about the hole since its first line.
- Where: `scripts/lab.mjs` (`step`), `scripts/lab/step.js`.

### The main thread's arithmetic checked through the card's floats (2026-12-09)
- Wanted / got: each newborn E13's fall places, held against a direct quadrature of its fall; read off the
  records the scene sends the card, the time since each one's birth came within 3.4 roundings of its place
  in floats, which read as exact, and the speed within 1%. Called in doubles the same module was 3e-7 of a
  fall off with the hole aside: three nodes across a narrow piece of heights, where nine read 1e-11.
- Cause: a record is 32-bit floats, a few parts in 10^8 of a place a thousand units out, and as a time
  that is a frame for a body just made anew at the far end, whose speed is all but nothing.
- Now: a law of the main thread's arithmetic calls its function in doubles (a `Float64Array` handed where
  the scene hands the staging's floats: `placeNewborn` in `scripts/laws/birth.mjs`), and reads the card's
  floats only for what the card itself is handed.
- Where: `src/lib/newborn_fall.ts`, `send` in `src/lib/field_feedback.ts`.

### Where the step's cold compile goes, which no timing tells (2026-12-09)
- Wanted / got: which of Kerr's functions the card's compiler wrote out more than once, after E5 took the
  step's cold compile from 12.2 to 23.0 s. `step_pair.mjs compile` moved one text by 40% from round to round
  under other agents' load, and waited up to 15 minutes for the turn each time, so a variant a run could not
  be read.
- Cause: the driver (ANGLE's HLSL, then the D3D compiler FXC) writes a function out again at each of its
  calls and a loop of a count it knows out again for each pass, and what that costs shows only as seconds of
  a processor other agents share.
- Now: count it offline, the same every run, with no turn but one browser start: ANGLE's HLSL of each text
  through `WEBGL_debug_shaders` (Chrome with `--enable-privileged-webgl-extensions`), its three placeholders
  for the link (`@@ VERTEX ATTRIBUTES @@`, `@@ VERTEX OUTPUT @@`, `@@ MAIN PROLOGUE @@`) filled with the
  step's record, then `D3DCompile` of Chrome's own `d3dcompiler_47.dll`, `vs_5_0`, flags `0xC000` and
  `ANGLE_ENABLE_LOOP_FLATTEN`, as ANGLE calls it, and its disassembly's "instruction slots used": 4 865
  before E5, 5 723 after it, and each variant's own count, which named the copies the seconds could not. A
  loop the compiler unrolls is the copy to look for; two calls of one function at two kicks of a piece are
  not: the sheet's fall with its three kicks folded into one loop of passes, so that each of Kerr's functions
  stood once in its text, counted 5 695 slots against 5 702 and compiled slower than the plain fall in each
  of three rounds of FXC in turn (21.8 to 34.4 s against 18.9 to 29.5).
  Still missing: that as a command of `step_pair.mjs` or `lab.mjs`; throwaway scripts in the temp folder
  did it here.
- Where: `scripts/step_pair.mjs` (`compile`), `docs/frame_cost.md`, "Kerr's law written out once".

### Three commits' step texts written into one folder (2026-12-09)
- Wanted / got: the step's text at db15745, at c549d7e and at master, for `step_pair.mjs compile`, each
  written by `node scripts/step_hash.mjs --text` in a checkout of its commit; three runs in a row left the
  last commit's text alone, since every checkout writes into the same `step_hash/` of the temporary folder,
  and all three were run again.
- Now: copy `step_hash/` aside after each run, before the next checkout writes. A commit's text needs a
  checkout of it (`git worktree add --detach`, `pnpm install --offline`); one spare worktree moved with
  `git checkout --detach <commit>` serves every commit after. Still missing: `step_hash.mjs --text <folder>`.
- Where: `scripts/step_hash.mjs`.

### Timing two builds' stamps by their own frames (2026-12-09)
- Wanted / got: where F2's stamp and fade spend their time, against master's. `bench.mjs passes --readback 8`
  had read F2's stamp 2.4 to 6 times master's at 24 000 particles; with the paused page stepped at 60 Hz from
  one seed, every build drawing the same strokes, it was 1.77 times a stamp of master's kind (8 bits, the
  brighter of two) at 24 000 and 1.46 at 100 000.
- Cause: a frame the page draws lasts as long as the frame before took, and a stroke is as long as its
  frame. Under the readback's stalls the slower build drew longer strokes, so the bench counted its
  slowness twice. Telling the stamp's parts apart (the arithmetic, the format, the second target, the
  quad) took a build per variant, and a build stands in the turn's queue each time.
- Now: `bench.mjs passes --rate 60` steps the paused page at one rate from one seed (`space.step`, which a
  build from before F2 lacks); variants of one build go into one throwaway build that reads them from a
  global set before the page's scripts (`Page.addScriptToEvaluateOnNewDocument`, the variant in the address),
  all timed in one turn.
- Two readings there were the timer's, not the card's. An R11F_G11F_B10F layer first read negative times:
  the one-pixel read asked for the type the buffer names, a packed one that the harness's arrays did not
  take, so it failed and waited for nothing, and `pass_timer.js` read the same way; both read a float buffer
  as RGBA and FLOAT now, which any one takes. And a pass drawn over again eight times times the eighth over
  what the first seven left: strokes stamped into a layer cleared for the frame read as dear as into the
  trails until the layer was cleared before each draw, and a light pass over the screen (the fade, the
  layer's fold) read 100 to 1 300 µs by how busy the card's clock was kept. A whole step by the page's
  clock, the card waited for by a fence before and after, says what the frame costs: `bench.mjs passes
  --rate 60` adds it (docs/frame_cost.md, "The stamp's time, part by part").
- Where: `scripts/bench.mjs` (`passes`, `--rate`), `scripts/pass_timer.js`.

### A compile pair whose every round read a difference the next pair did not (2026-12-09)
- Wanted / got: whether the field's side, a test of twelve lines in `stepSpace`, costs the step's cold
  compile. `node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3` read this text slower
  in each round, 30.7, 33.1 and 45.0 s against 28.0, 29.1 and 36.7, which CLAUDE.md counts as a difference.
  The test was rewritten as one expression to save it, and a second pair of the three texts an hour on read
  them in no order: medians 22.3, 22.6 and 23.1 s, each text fastest in some round.
- Cause: the machine's load, which the turn does not hold (other agents' screens and dev servers), moved
  through the first run, and this text came last in two of its three rounds.
- Now: before counting a difference of a few seconds, run the pair again with a third text beside the two
  (a copy with one line added will do), and count it only where both runs show it.
- Where: `scripts/step_pair.mjs` (compile), CLAUDE.md "Checking a change".

### A new stamp that compiled clean and drew a black field (2026-12-09)
- Wanted / got: F2's stamp, light that adds, on the operator's screen beside master; got a black field
  there and in the stills, and `space.measure({ light: true })` read NaN, after `lab.mjs shaders` built
  every program and `pnpm test` held every law.
- Cause: the stamp's disc strip area takes `asin(u / r)` with u held within [-r, r]. Direct3D divides by a
  reciprocal, so r / r comes out a hair over 1 and asin gives NaN; a trail in half floats keeps a NaN for
  ever (NaN times what a fade keeps is NaN), and the composite reads it as black. `lab.mjs shaders` only
  compiles, and the GLSL reader of the mirrors rounds a division exactly, so neither runs into it.
- Now: hold a ratio that feeds asin or acos within [-1, 1] wherever it divides; before a new stamp, fade or
  composite goes on the screen, read the layer back on the card (`node scripts/light.mjs --counts 24000
  --rates 60 --warm 1 --over 1` prints NaN for a poisoned layer). Still missing: a `lab.mjs` command that
  draws the stamp and the fade on the card and refuses a NaN or an infinity in what they leave.
- Where: `discArea` in `src/lib/stroke_shaders.ts`; `readLight` in `src/lib/particle_renderer.ts`.

### A width's frame time read off thin widths (2026-12-09)
- Wanted / got: the width at which a line's or a particle's pass alone takes a 60 Hz frame, from `bench.mjs
  passes` at a knob's old top and four times it (12 and 48 px). A straight line through the two put Sheet
  Line's at 460 px, Photon Width's at 640 and Particle Size's at 200; the climb then read the sheet at 79.5 ms
  at 384 px, the photons at 101 ms at 512, and the stamp at 10 ms at 224, each run after most of an hour in
  the machine's queue.
- Cause: a quad's pixels grow with the square of its width once it is wider than the piece it covers, and the
  stamp's work with the few near particles a width reaches, so neither time is a straight line in the width;
  and a pass read back on the integrated card is good to about a millisecond, so a time under a few is noise.
- Now: climb in measured steps to widths where the pass reads 10 to 25 ms, and put the end between the two
  round 16.7; every knob at one width before any at the next, in one bench, so a lost context stops the climb
  at its first width. A shell command left running in the background is stopped at two hours: a probe of
  more sweeps than that goes in parts.
- Where: `node scripts/bench.mjs passes --readback 8 --readback-passes <pass>`; `docs/frame_cost.md`, "Where
  a width's frame time ends it".

### Dropping the worktree a T3 session stands in (2026-12-09)
- Wanted / got: a task's last step, `node scripts/worktree.mjs drop <its worktree>` run from the main checkout
  by the agent whose T3 thread was made in that worktree; git forgot the worktree and its files went, then
  `git worktree remove --force` failed on the folder ("Permission denied") and the drop threw before
  `git branch -d`, leaving the empty folder and the merged branch.
- Cause: the agent's own process, started by T3 in the worktree it made for the thread, keeps the folder as
  its working directory while the session lives, and Windows removes no folder a process stands in; no dev
  server, browser or shell of the task was left running (the entries of 2026-12-05 and 2026-11-28 below are
  the same failure with another holder).
- Now: drop it last, then `git branch -d <branch>` from the main checkout; the empty folder stays until the
  session ends. Still missing, as below: the drop finishing on a worktree git has already forgotten, the
  merged branch deleted and the folder named as held.
- Where: `drop` in `scripts/worktree.mjs`; a T3 thread's worktree under `.t3/worktrees/`.

### The jets' table scripts run with the machine's Python (2026-12-09)
- Wanted / got: `scripts/jet_table/build.py` run as its header says, `python -I ...`; the machine's `python`
  (3.12) has no numpy: "No module named 'numpy'".
- Cause: numpy and h5py stand in a venv the agent who fetched the snapshots made, which no file names.
- Now: run the table's scripts (`build.py`, `check_energy.py`, `fetch.py`) with
  `C:/Users/kakaponick/grmhd_venv/Scripts/python.exe -I`. A snapshot a stopped fetch left cut short in the
  cache's `tmp/` opens once a copy is padded to its stored length (`truncate -s 151038200`): its primitives
  lie whole from offset 43 256, so the rows in r before the cut read true.
- Where: `scripts/jet_table/`, `C:/Users/kakaponick/grmhd_cache`.

### A published table held as a law's truth, toward an extremal hole (2026-12-09)
- Wanted / got: the five l = 2 tones of the ringing held to Berti, Cardoso and Starinets' published tables
  at spins up to 0.998; the law failed on m = 1 at 0.998 by 3e-7, and the other modes were further off: m =
  -2 by 6e-5 at 0.99 and 3e-3 at 0.998.
- Cause: their tables, not the solver. Leaver's method in `scripts/ringdown/leaver.mjs` gives the same digits
  at 4 000, 8 000, 16 000 and 60 000 terms of the radial fraction and moves smoothly with the spin, and
  agrees with their tables to 1e-9 up to spin 0.9 for every m. Theirs part from it from 0.95 on, the more the
  lower m, and swing near 1 (m = -2: 0.2908 at 0.998, 0.2076 at 0.9999).
- Now: a law takes a published table only where it holds against the converged solver (to 0.998 for m = 2,
  0.99 for m = 1, 0.9 for the others), and the solver's own modes past that (`SOLVED` in
  `scripts/laws/ringing.mjs`). Still missing: a second converged source near extremality (Cook and Zalutskiy
  2014, the `qnm` package) to hold the solver to there.
- Where: `scripts/laws/ringing.mjs`, `scripts/ringdown/leaver.mjs`, the tables of
  centra.tecnico.ulisboa.pt/grit (`n1l2m*.dat`, `n1l2mm*.dat`).

### Two texts of the step told apart by their cold compile, under a dozen agents' load (2026-12-09)
- Wanted / got: what in 904c171's text lengthened the step's cold compile, from variants of it.
  `step_pair.mjs compile --rounds 6`, one text after the other, moved the same text from 3.8 to 7.7 s and
  master's from 4.0 to 11.1, and no variant differed from another in every round, as CLAUDE.md asks of a
  difference; the GPU process's own CPU time for each compile moved as much.
- Cause: the compile is a thread of the browser's GPU process, and the turn holds the graphics card, not the
  processor: other agents' builds and tests take the cores between one text's compile and the next's.
- Now: the two texts linked at the same moment, each in a context of its own, the one linked first taking
  turns, and polled together: the ratio of their seconds held within a few points while the seconds moved
  from 8 to 18 (master over the text before it 1.057 to 1.244 in six rounds, a variant equal to it 0.990 to
  1.013). Still missing: that as a mode of `step_pair.mjs compile`; a throwaway script did it here.
- Where: `scripts/step_pair.mjs` (`compile`); `docs/frame_cost.md`, "Matter on the sheet keeps nature's
  speed, and the flight's push is worked out once".

### A step timed against master's took the build made while it waited (2026-12-09)
- Wanted / got: the fall's build timed against master's text (`step_pair.mjs same`); the run waited 48
  minutes for the turn, the next change was built into `dist/` meanwhile, and the run timed that build.
- Cause: `same` serves `dist/` from the disk once it has the turn, and prints nothing of which build it
  loaded.
- Now: no `pnpm build` in a checkout while its `same` waits; or a copy of `dist/` handed by `--dist`. Still
  missing: `same` printing the build it timed (its script's hash, or `dist/`'s time).
- Where: `serve` in `scripts/step_pair.mjs`.

### A particle the bottom took, read as one flung out (2026-12-09)
- Wanted / got: master's fall on the card read off `lab.mjs step --sheet --records ... --every 1`; the
  record after the bottom took it stood 6 r_s out at a speed its energy did not allow, which went into a
  draft of the docs as a fling.
- Cause: a particle the step takes is made anew in its own slot, and the lab prints its record as the same
  particle's; only its alpha (`drift.w`, 1 as it was handed) and its stroke's style changed.
- Now: a fall read off the records ends at the first record whose alpha is not the one handed. Still
  missing: the lab saying that a record's particle was made anew.
- Where: `scripts/lab/step.js`, `--records`.

### The lab's step refused every draw once the jets' table joined the step (2026-12-09)
- Wanted / got: master's sheet read back on the card (`lab.mjs step --aim 3 --sheet`, `--sheet --records`),
  before its speed bound was dropped; every run ended in "WebGL said error 1282 while the field was
  stepped", on master's text and the change's alike, each after five to eight minutes in the queue.
- Cause: d5833a0 gave the step a 3D sampler (`u_jetField`), and the lab page set only the samplers it knew
  (units 4, 15, 19, 21): `u_rayImage` and `u_jetField` stayed on unit 0, and WebGL refuses a draw in which
  samplers of two kinds share a unit (INVALID_OPERATION). The page reads the error once, after the last
  step, so nothing named the call.
- Now: `scripts/lab/step.js` puts each of the step's samplers on its unit of `TEXTURE_UNITS`, with a
  stand-in texture of its kind. Still missing: the page binding every sampler the program declares by
  itself (`getActiveUniform`), so a new sampler of the step needs no line there: the jets' second table
  (`u_jetEnergy`, 101f718) landed the same day without one, and needed it.
- Where: `stepField` in `scripts/lab/step.js`, `src/lib/texture_units.ts`.

### A law of a loop of the step, read in Node (2026-12-09)
- Wanted / got: a law of `pnpm test` that runs the sheet's loop frame after frame, as `flight.mjs` runs
  the sheet's push; the reader stops at `stepSheet`, which takes the `Stepped` struct, and the reader reads
  none.
- Now: the loop's motion is a function of plain values the loop calls once (`sheetFall` in
  `step_sheet.ts`: a place, a speed, which took it), which `cutFunction` cuts out and `readGlsl` runs in
  doubles and as a card rounds it, 2 000 frames in under a second (`scripts/laws/sheet_matter.mjs`).
  Still missing: the reader reading a struct, so the space loop's own motion can be held the same way.
- Where: `scripts/mirrors/glsl_run.mjs`, `scripts/laws/sheet_matter.mjs`.

### A law of a path held against the geodesic at a time the path never reached (2026-12-09)
- Wanted / got: the stars' Kerr leapfrog against the geodesic followed directly, after three turns of
  proper time, in two substep lengths, to show its second order; the gap did not shrink with the substep
  (7e-4 at 0.12, 0.06 and 0.03 r_s / c), which read as a first-order law, or a wrong one.
- Cause: the star was flown `Math.round(tauEnd / step)` substeps, a time up to half a substep off tauEnd,
  and the geodesic was read at tauEnd itself: the gap was the star's speed times that rounding.
- Now: read the path followed directly at the time the stepped body has flown (frames times step), as
  `scripts/laws/kerr_matter.mjs` does; then the gap falls fourfold a halving (2.2e-3 to 5.4e-4).
- Where: `scripts/laws/kerr_matter.mjs`, "follows the geodesic followed directly".

### A package landed mid-task on the same functions of the step (2026-12-09)
- Wanted / got: Kerr's law in `step_laws.ts` and `step_space.ts`; master meanwhile took the jets' field
  (d5833a0), which moved `spaceTurn` and `boundTo` into a text the gas's census shares, deleted
  `step_magnet.ts` and put a block of its own into the loop, and the rebase stopped on four files.
- Cause: several agents change the step's parts at once; a worktree rebased only at the end meets them all
  in one conflict.
- Now: `git log --oneline <base>..master -- src/lib/step_*.ts` at each stage of a change to the step, and a
  WIP commit rebased as soon as one lands, while the conflict is a few hunks.
- Where: `src/lib/step_laws.ts` (`HOLE_GLSL`), `src/lib/step_space.ts`.

### Ends of sliders whose stills never stop moving (2026-12-09)
- Wanted / got: ends for the knobs 65a1f3e left open because their stills still moved at 32 times the
  range. Doubling on, the measure never stopped for a knob that draws its pattern anew by chance at each
  value (Flow Arms, Nebula Curl, Wave Strength past the fold, the nebula's cells under a pixel, Sky Size):
  every doubling moved the frame as much as the default to it did, up to 1 000 times the range.
- Cause: the mean difference of two stills counts a pattern moved by chance as changed through, however
  alike the two look; a thin line moved by more than its width counts the same as one moved across the
  frame.
- Now: where stills cannot stop, find the end in the code's arithmetic (a cell under a pixel, a turn of half
  a turn a frame, a stretch of a whole length, a search that misses by half a pixel) and hold it as a law in
  `scripts/laws/ends.mjs`; time what runs on the main thread in Node (the light path's tracer). A probe
  that takes the machine's turn once a sweep, not once a still, gets through while other agents measure.
- Where: `scripts/laws/ends.mjs`, the `Ends:` comments in `src/lib/simulation_specs.ts`, `scripts/turn.mjs`.

### Stills drawn while the screen had refused the film (2026-12-09)
- Wanted / got: a prototype of the jets' field put on the operator's screen, then four stills of it; the
  screen refused it (the worktree was behind master) and the stills were drawn all the same, before the
  operator had seen it.
- Cause: the screen's call was piped (`screen.mjs live ... 2>&1 | tail -2 && space.mjs preview ...`), so
  the chain went on by the exit of `tail`, as `live_page.md`, "On the operator's screen", step 3 warns.
- Now: the screen's call stands unpiped before the `&&`. Still missing: `space.mjs preview` and `still`
  asking the screen (`screen.mjs status`) whether this worktree's film is what it shows, so no pipe lets a
  still come first.
- Again the same day (F2): `screen.mjs live ... 2>&1 | tail -2 && screen.mjs show <two builds side by
  side>` put a branch master had passed on the screen after `live` refused it; `show` asks nothing of the
  branch it shows. Still missing too: `show` refusing an address of a worktree behind master.
- Where: `scripts/screen.mjs`, `.claude/skills/space-scene/scripts/space.mjs`.

### Reading the papers and tables a law is held to (2026-12-09)
- Wanted / got: what the literature gives for a ringing hole's shadow (arXiv 2509.24479) and Berti's published
  tables of Kerr's modes, for the laws of `scripts/laws/pair.mjs`; the web-fetch agent was refused arxiv.org
  and iopscience.iop.org ("Unable to verify if domain ... is safe to fetch") and gave nothing of either, and
  Berti's old page (pages.jh.edu) answered nothing.
- Cause: the agent's fetch passes a policy that does not know those hosts; the shell's `curl` is not behind it.
- Now: `curl -s -A "Mozilla/5.0" https://export.arxiv.org/abs/<id>` for an abstract and
  `https://arxiv.org/html/<id>v<n>` for the text, into a folder of their own, the tags stripped by a few lines of
  Python; Kerr's modes of spin weight -2 are `https://centra.tecnico.ulisboa.pt/grit/Webpagecodes/l2.tar.gz`
  (`n1l2m2.dat`: a / M, M omega's two parts, A's two parts, every 0.0001 of spin up to 0.9999), and
  `scripts/ringdown/leaver.mjs` solves any l = 2 mode in milliseconds.
- Where: the web-fetch agent; `scripts/laws/pair.mjs`, `scripts/ringdown/`.

### A law of a shader's function made to fail once, on the code as it was (2026-12-09)
- Wanted / got: the dust's new law (`scripts/laws/blast.mjs`) run once with the flare's factor of the dust
  left taken out, as the code lit it before, to see the law fail on a number; the reader stopped instead:
  "the text declares no uniform u_dustSweep".
- Cause: `cutFunction` takes only what the named function reads, and without that factor the flare read no
  Matter Clears Dust; `readGlsl` refuses a uniform its text does not declare (`evaluate` in `glsl_run.mjs`),
  so a law that hands one stops, unread, on a text that has dropped it.
- Now: name in `cutFunction`'s third argument the functions that declare what the law hands (`['d',
  'dustLeft']` there): the text without the factor is then read, and its number shows out (1.2, the whole
  of Matter Lights Dust, on dust that is gone, where the law says 0).
- Where: `scripts/laws/blast.mjs`, `cutFunction` in `scripts/mirrors/cut.mjs`, `scripts/mirrors/glsl_run.mjs`.

### A step timed beside master's in a scene of more particles than the page's (2026-12-09)
- Wanted / got: the jets' step with the field on, 120 000 particles, against master's text by `step_pair.mjs
  same`; the last step held 24 000 of the flight and 72 000 in orbit and none on the jets' lines, after 600
  steps too, where `measure.mjs` on the same settings read 120 000 in orbit and 870 to 2 400 held.
- Cause: `same` sets the scene and starts timing three seconds later, while the page still grows the field
  and carries its newborn through their past; with the pair's two extra steps a frame its frames are slow,
  so each is a frame of `frameScale` up to 6 and the field never settles in the run.
- Now: time a scene at the page's own count (`numParticles` 24 000, which needs no growth): there the jets'
  scene held 106 on the lines at its last step. Still missing: `same` waiting for the page's past
  (`readout().past`, as `measure.mjs` does) before it times.
- Where: `scripts/step_pair.mjs` (`same`), `scripts/measure.mjs`.

### A GRMHD library's snapshots, fetched through the machine's link (2026-12-09)
- Wanted / got: 200 snapshots of each of the ten models of Dhruv et al.'s library, averaged round the
  axis for the jets' tables. A snapshot is 151 MB and the link gave some 14 MB/s whatever the workers (12.5 s
  a snapshot with 4, 10.7 to 12 s with 8), and a background shell is stopped after two hours. After some
  1 450 snapshots, 220 GB, the link fell to 6 MB/s and then to 1.7 MB/s for one connection or twelve: the
  machine's internet is a phone's (the adapter "Phone", Remote NDIS), so SANE 0 (56 of 200), -0.5 and -0.94
  were not fetched, some 82 GB and 13 hours at that rate.
- Cause: the library serves whole HDF5 files, and a cell's eight primitives lie together in them, so no
  range of a file holds fewer of what the averages read.
- Now: `scripts/jet_table/fetch.py` keeps each snapshot's averages (2.2 MB) and goes on where it stopped,
  reading a whole snapshot a stopped run left as it is: start it in the background with `--workers 8`, start
  it again each time the shell's cap stops it, and build a model's table (`build.py --models`) as soon as its
  snapshots are in. Before a fetch of tens of GB, ask the operator: the link is a phone's. Still missing: the
  averages (3.1 GB of 1 456 snapshots in `C:/Users/kakaponick/grmhd_cache`) kept where the next agent can
  reach them, and SANE's three tables.
- Where: `scripts/jet_table/fetch.py`, `scripts/jet_table/build.py`, the folder `--cache` names.

### Finding where a slider's picture stops, slider by slider (2026-12-09)
- Wanted / got: each of 666 sliders' ends read off stills taken at the end and past it; `space.mjs still`
  costs a browser and a page a still, and `film.preview` clamps a value to its slider, so a value past an
  end draws as the end. One probe page that took the turn for each still waited on other agents' long
  `measure.mjs` runs and once hung on a preview for twenty minutes with nothing printed. Twice a still lost
  the card's context, and every page on the card with it: Particle Size 1 590 px (24 000 quads of 2.5 M px)
  and Lattice Line 2 400 px (the lattice's lines are quads too).
- Now: build a copy of `dist` whose `spec()` widens every range 64 times (a throwaway patch, restored after
  the build), load its page once outside the turn (`getReady`), take the turn per still, race each preview
  against a timeout, stop at the first lost context, and keep out of a sweep any width or size that a quad
  per particle or per piece of a line stamps: there frame time ends the range, which `bench.mjs passes`
  measures, not a still. A still shows the title once it has come in (`title` 1 and `titleEntrance` 1, 2 s
  into the film; `titleLeave` 0.5 with an exit for its leaving) and the blast's dust and echo at Blast Clock
  0.5, while the fronts cross the frame; by 3 the matter front has swept the dust away.
- Where: `film.preview(..., { still: true })` on `window.space`, `scripts/turn.mjs`, the slider specs in
  `src/lib/simulation_specs.ts`.

### A field born in a corner, for the operator's screen (2026-12-09)
- Wanted / got: master beside a change in a corner (Black Hole Size 44, Depth 0), each page's first field
  born there; `?live=` writes a film's settings into the store only once the film is read, and the page's
  first field is born under the settings it loaded with, its port's stored `simulation-settings-v1`, so a
  live film shows a field born at the defaults moving in the corner, which is not the corner's birth.
- Now: a page of each dev server's own origin (`films/_lab_corner_go.htm`, copied into the master
  worktree's `films/` too) writes the corner into that origin's stored settings, frames `/?live=<film>`,
  and puts back what was stored every two seconds from the eighth on, since the page writes its settings
  again whenever its store changes; a third page lays the two side by side ("Two scenes side by side" below).
  Both dev servers come up with `node scripts/screen.mjs dev` from each worktree, which leaves the screen as
  it is, and the third page goes up with `show`. A `_lab_` page is out of git and goes with its worktree:
  the next task in a corner (2026-12-09, the past in draws of many steps) wrote it again
  (`_lab_past_go.htm`, `_lab_past_side.htm`), its first round a minute long so a program the page does not
  wait for compiles before the next reload. Still missing: `?live=` (or `screen.mjs live --born`) making the
  field anew under the film's settings, as `measure.mjs --born` does, which would retire these pages.
- Where: `scripts/screen.mjs`, `playInScene` in `src/lib/film_in_scene.ts`, `src/store/settings_persistence.ts`.

### A stand-in scene in a deep corner that did not come back (2026-12-09)
- Wanted / got: the span of the newborn's past at the knobs' far ends, from a scene on the laws' stand-in
  (`sceneOf`, then `advance(0, 0, ...)`); it ran for minutes: no past is cut now, and `advance` runs all of it,
  150 million steps there, each a step's calls on the stand-in.
- Now: read a span with `scene.settle(input)`, which runs one slice of it, then `scene.frame.fieldSettle`;
  `gl_calls.mjs` carries a past for 250 000 steps at most (`PAST_MOST`) and names on stderr the span it cut.
  Met again by a probe of the census's sweeps (2026-12-09, E13), ten minutes to a timeout on the sweep at a
  half: a setter put on `scene.frame.fieldSettle` before `advance` (`Object.defineProperty`, as `boundPast`
  in `gl_calls.mjs` does) keeps the span and hands the frame 0, so no step of it runs.
- Where: `scripts/laws/stand_in.mjs`, `settleSteps` in `src/lib/particle_simulation.ts`.

### Comparing ways of making the field before touching the card (2026-12-09)
- Wanted / got: which first field gives the stream (the field's even depths, a birth at the far end at
  moments drawn evenly, each particle's own age, a warm-up), at three Base Speeds and 10 Hz, each 30 s of
  24 000 particles; the card's tools take the machine's turn and a build each, and `docs/scene.md` said the
  first field was born at every depth, so a model of that birth did not read what the page read (no burst
  at 14.5 s): the page's field was a wall at the far end (`drawIdle` had marked it sent), which `measure()`
  showed only once its distances were asked from 1 r_s at the first measure.
- Now: the step written out in Node for one hole (the leapfrog, its pieces, relativity's term, `ownClock`,
  `horizonMet`, rebirth at the far end; some 140 lines, 3 s a run of 12 000 particles over 40 s) read the
  page's wall to within a tenth (1 324 at 14.5 s against 1 500), and then each birth in seconds. Read a
  first field's distances (`--from 1 --to 200 --json`) at its first measure before modelling it. Still
  missing: that model in `scripts/`, held to the card's step by a law, so the next agent runs it instead
  of writing it again (the second time: "Which particles a share of measure() counts" below wrote one too;
  the third the same day, for the past as old as the stream, with the field's side, the newborn's fall and
  the turn of space, nineteen scenes of two seeds of 24 000 over 30 s, some 40 s a scene).
- Where: `scripts/measure.mjs`, `stepSpace` in `src/lib/step_space.ts`, `rebirth` in `step_birth.ts`.

### The composite's cold compile before and after a change (2026-12-09)
- Wanted / got: what taking the neutron star's veins out of the composite gives its variants' cold compile,
  by `lab.mjs shaders` twice before the change and twice after; the composite itself, whose text did not
  change, read 14.7 s before and 21.2 and 19.1 s after, and 9.0 to 21.8 s over eight runs: the card's load
  moved every program more than the change did.
- Cause: `lab.mjs shaders` compiles the source of the checkout it runs in, so a "before" is another
  checkout's run at another time, and the machine's other agents keep the card busy between turns.
- Now: a second worktree at master (`git worktree add --detach`, `pnpm install --offline`), the two run in
  turn, and each variant read against the TRACED_DISC variant of its own run, whose text did not change and
  which compiles beside it: that ratio moved by 0.08 at most over runs whose seconds moved by half. A
  change in every variant has no such control (2026-12-09, the stylized lens: the lens is in all four), and
  the step's program, unchanged, is none either: it read 10.8 to 32.2 s over four runs, the composite's
  ratio to it 1.17 to 1.34. Still missing: `lab.mjs shaders --against <commit>` that compiles both texts in
  turn, as `step_pair.mjs compile` does the step's, several rounds in one turn.
- Where: `scripts/lab.mjs shaders`; `docs/frame_cost.md`, "The neutron star's show leaves the engine" and
  "The stylized lens leaves the engine".

### Which particles a share of measure() counts (2026-12-08)
- Wanted / got: why 9% of Nature's field ran out of the step's pieces (`measure().field.rushed`), which E3 had
  read as particles flung by a long last piece; `measure()` gives the share and the distances of each kind
  in bins, not which particles, and nothing else reads a record back.
- Cause: the field's records are read back only by `scene.measure()`, which sums them.
- Now: a few throwaway lines in `measureField` (`scene_measure.ts`) that push each record's distance, speed,
  radial speed, angular momentum and energy, in r_s and c, into the returned object, a build, and
  `node scripts/measure.mjs --json <file>`: the ones that ran out stood 1.07 to 1.5 r_s in front of the hole
  at 20 to 290 c, held by the flight's slide while Far Clock all but stopped their fall, which a step written
  out in Node (one hole, a few dozen lines) then showed in seconds, with no card. Still missing:
  `measure({ list: '<what>' })` handing the records it counts, by kind or by a test.
- Where: `src/lib/scene_measure.ts` (`measureField`), `scripts/measure.mjs`.

### A flight at frameScale 6 on the operator's screen (2026-12-08)
- Wanted / got: E3's lab film, a dense flight at Inertia 100%, shown with each step six 60 Hz frames long;
  a film cannot say so. `frameRateCap` is the device's (`DEVICE_KEYS` in `agent_values.ts`), which a film's
  settings refuse, and the film mode (`?film=`) and a render step the scene at about 60 Hz whatever the
  film's `fps` (`film_render.ts`), whose least is 12 anyway.
- Now: a page of `films/_lab_<name>.htm` on the dev server's own origin frames `/?live=<film>`, calls
  `space.set({ frameRateCap: 10 })` in the frame once `space.readout().fps` is above 0, and puts back what
  the origin had stored under `simulation-settings-v1` a few seconds later, since the page stores the cap
  and a later worktree on that port would open at 10 frames a second (`films/_lab_e3_cap.htm` of E3's
  worktree; two of them, one a worktree's, side by side in a third, "Two scenes side by side" below).
  Still missing: a key of the film that holds the scene's frame scale, live and in a render.
- Where: `scripts/screen.mjs`, `frameRateCap`, `src/lib/film_render.ts` (`steps`).

### A step whose record grew a float, timed against master's (2026-12-08)
- Wanted / got: E3's step beside master's text by `step_pair.mjs same` and `compile`; both link the other
  text with this checkout's record (`FIELD_VARYINGS`), which had grown `v_rushed`, so master's text would
  not link: it writes no such varying.
- Cause: `same` hands the other text the page's varyings and stride, and `compile` this checkout's, as it
  hands it the page's uniforms ("A step's text whose numbers moved a place", below).
- Now: the control is master's text with the new varying declared beside the one before it and written 0 at
  the end of `main` (`out float v_rushed;`, `v_rushed = 0.0;`): master's arithmetic on the new record,
  which writes the same float to every particle. Its bytes differ from the new text's wherever the change
  moves a number, so `same` ends in exit 1 with the times still read. Take master's lab lines (`lab.mjs
  step`, which bundles the source as it stands at each run) before the step's text is touched, or from a
  worktree of master.
- Where: `scripts/step_pair.mjs` (`make`, `compile`), `FIELD_VARYINGS` in `src/lib/step_record.ts`.

### Two scenes side by side on the operator's screen (2026-12-08)
- Wanted / got: the Nature preset beside Default on the operator's screen, both running at once; `screen.mjs
  live` shows one film, so a page of two frames, each `?live=` of a lab film, went into `films/` as
  `_lab_c2_side.html`, and the worktree's dev server answered 500, "index.html has no place for the page
  description".
- Cause: `describePage` in `vite.config.ts` runs on every HTML file Vite serves, and only the page's own
  `index.html` has the place it writes into.
- Now: such a page is a `.htm` file (`films/_lab_<name>.htm`, which `.gitignore` keeps out), which Vite
  serves as it is, shown with `screen.mjs show http://127.0.0.1:<the worktree's port>/films/_lab_<name>.htm`
  after a `live` call has started the dev server. Master beside a change (2026-12-09): a worktree of master
  (`git worktree add --detach`, `pnpm install --offline`) and its own `live` call give master's page a port
  of its own; the main checkout's server is no master to compare with, since every agent's lab films write
  their settings into its origin. A port another worktree used keeps that origin's stored settings, so the
  lab film sets the defaults and the page of two frames reloads both every 22 s: from the second round on
  each page starts from them. Still missing: `screen.mjs live` taking two films (or master and a worktree)
  and laying them side by side itself.
- Where: `scripts/screen.mjs`, `describePage` in `vite.config.ts`.

### A squash onto master that undid the commit landed under it (2026-12-08)
- Wanted / got: a WIP commit, rebased on master, and the frame cost's row folded into one commit with
  `git reset --soft master`; master had moved a commit on since the rebase, so the commit made then held
  the tree of the master before and read as one that deleted the other agent's `gl_uniforms.ts` and took
  back its 25 files. `git show --stat` caught it before the merge.
- Cause: `master` names the master of the moment, and with five agents landing in an afternoon it moves
  between two commands; `--soft` keeps the index, which is the old master's tree with the change on it.
- Now: fold a branch's commits with `git reset --soft $(git merge-base HEAD master)`, the commit it was
  rebased onto however far master has moved since, then rebase; and read `git diff --stat master HEAD`
  before the merge, which must list the task's files alone.
- Where: any worktree of this repository; CLAUDE.md, "Working here", step 3.

### A step's text whose numbers moved a place, timed against master's (2026-12-08)
- Wanted / got: the step of the default scene before and after a number joined `STEP_KEYS` (`holeMass`,
  which made `u_step` 33 vec4 where master has 32), on the integrated card, where `bench.mjs passes` reads
  0.0 and the step's time comes from `step_pair.mjs same <master's text>`; master's text reads every
  number after `holeMass` one place off from the page's, so it would have stepped other numbers than the
  page's and its time would have been another scene's.
- Cause: `same` hands the other text the page's own uniforms, and adapts only a uniform declared wider.
- Now: make the control from the new text: the new number written as its resting value wherever a law
  reads it (`awk` putting `1.0` for `s_holeMass` on every line but its `#define`) is master's arithmetic
  on the new layout, writes the same bytes where the number rests, and is timed beside the new text on the
  page's own records. When numbers leave the layout (G1 took six), the control is the other way round:
  master's text with its block of `u_step` and `#define s_<name>` lines given the new text's, and each
  number that left defined from what the page still hands (`#define s_threeD (s_focal > 0.0 ? 1.0 : 0.0)`),
  so no branch of it folds away. Still missing: `same` handing the other text its numbers by their names
  (its own `#define s_<name>`), so a commit's own text runs as it was.
- Where: `scripts/step_pair.mjs` (`same`), `STEP_KEYS` in `src/lib/step_numbers.ts`.

### A law's two texts held together through the browsers' queue (2026-12-08)
- Wanted / got: each law written in GLSL and again in TypeScript run on the same inputs, the shader's side
  on the card through a headless Chrome that takes the machine's turn; a run of a second stood three to
  twelve minutes in the queue behind other agents' benches, one ended with exit 1 and no line after 720 s
  of waiting, and then the operator took the browser from every subagent, with the tool written, its last
  form unrun and no mirror held by anything.
- Cause: the check was built on the card because the card is where the shader runs, and every check on the
  card stands in one queue with every bench on the machine. What a mirror asks is arithmetic, and the card
  adds to it only its rounding: 32-bit floats and, under Direct3D, short polynomials in place of `asin`,
  `acos` and `atan` (`asin(0)` is 0.0000675 there), both of which a page of JavaScript writes down.
- Now: `pnpm test` cuts the shader's function out of its program's text by name and reads it in Node
  (`scripts/mirrors/glsl_run.mjs`), in doubles and as such a card rounds, in four seconds and with no
  queue; on the rays the card had been run on, the model gave the card's numbers to between three and seven
  digits. Ask a shader's arithmetic there first: a new function is a row of `scripts/mirrors/rows.mjs`, and
  a throwaway calls `readGlsl(cutFunction(text, name).text, CARD)` on any function of any shader. A browser
  is for what the driver says of a shader and what a draw does. Still missing: the first run of `node
  scripts/lab.mjs`, which is written and waits on its branch (A3 of the physics plan), and until it a tool
  that tells a shader which does not compile from one which does.
- Where: `scripts/mirrors/`, `scripts/laws/mirrors.mjs`; `docs/physics_plan/a_checks.md`, A3.

### A check that draws nothing waited ten minutes for the turn (2026-12-08)
- Wanted / got: `space.mjs check` of a lab film before `screen.mjs live`, as "A lab film with a key its
  script does not take" below asks, and `space.mjs describe` for seven ranges; with twelve agents at work
  each stood behind a measurement that holds the turn alone (`step_pair.mjs same` for 330 s, then
  `bench.mjs passes`): ten minutes and more for a check that draws nothing, and a still of the build before
  a change stood in the same queue while the change waited to be built.
- Cause: `check` and `describe` open the page in Chrome as a preview does, and nothing is started beside a
  measurement (`getReady` in `scripts/turn.mjs`).
- Now: `node .claude/skills/space-scene/scripts/plan.mjs <film>` plans the film in Node with no browser and
  prints what a check prints but the frames; a range is read from `src/lib/simulation_specs.ts`. Copy
  `dist/` aside before building a change and draw the stills of the build before it with
  `SPACE_DIST=<the copy>`, so the queue does not hold the build. Still missing: `check` and `describe`
  answered from Node, without the turn.
- Where: `.claude/skills/space-scene/scripts/space.mjs` and `plan.mjs`, `scripts/turn.mjs`.

### A shader's reserved word put a scene that did not start on the operator's screen (2026-12-08)
- Wanted / got: a lab film of a change to the composite on the operator's screen, then its stills; the
  build, the lint, the audit and `pnpm test` were clean, `screen.mjs live` said the screen shows the film,
  and the first still, after five minutes in the queue, said "The scene could not start: its shaders did not
  build". The operator's screen had shown a scene that never started for those minutes.
- Cause: a local named `half` in the composite's GLSL, which GLSL ES reserves (as `fixed`, `input`,
  `output`, `sampler`, `filter`, `common`, `partition`, `active`, `inline`, `noinline`, `volatile`,
  `superp`, `hvec2`, and in ES 3.00 the names of its built-ins, `round`, `trunc`, `sign`). Nothing a
  shell runs compiles a shader, and `live` shows a page without asking whether its scene drew.
- Now: before a shader's text goes to the screen, read its new locals against that list. Still missing: the
  shaders compiled from the shell (A3 of `docs/physics_plan.md`), and a `live` that says when the page it
  showed reports no scene.
- Where: `neutronSeen` in `src/lib/composite_bodies.ts`; `scripts/screen.mjs`.

### A number added to the middle of stepOrbiters' list broke its law's call without a word (2026-12-08)
- Wanted / got: the main body's mass handed to `stepOrbiters` after `capture`; the build was clean, and after
  a rebase `pnpm test` stopped in `samplePaletteColor` with "Cannot read properties of null (reading
  'colors')", which names nothing of the change.
- Cause: `stepOrbiters` takes 28 values by their place, and `scripts/laws/stars.mjs`, which landed meanwhile,
  calls it from JavaScript, where tsc does not look: every value after the new one moved one place on.
- Now: after a change to a signature the laws call, grep `scripts/laws/` for the name and run `pnpm test`
  before the rebase is called done. Still missing: `stepOrbiters` taking its numbers by name, or the laws
  checked by tsc.
- Where: `stepOrbiters` in `src/lib/orbiters.ts`; `createStar` in `scripts/laws/stars.mjs`.

### A headless page's frame taken for a 60 Hz one (2026-12-08)
- Wanted / got: 600 frames of the built page as ten seconds of the scene, to see whether a sum of the field
  holds, from a headless Chrome started without the flags `bench.mjs` takes the frame-rate limit off with;
  its first measure read 246 steps of the field in 1.48 s of the scene, 166 a second, so 600 frames would
  have been under four seconds.
- Cause: not traced. A headless Chrome has no display to keep pace with; the pace it took may be this
  machine's display's.
- Now: count the field's own steps (`measure().field.steps`) and read the scene's seconds beside them,
  never the page's frames, and give `"frameRateCap":60` in `--set` where a step is to be a 60 Hz frame.
  `scripts/measure.mjs` waits by steps and prints both.
- Where: `scripts/measure.mjs`, `window.space.frames`.

### A check that gave its verdict and then failed on its browser's folder (2026-12-08)
- Wanted / got: the first run of `lab.mjs mirrors`; it printed every row and its VERDICT, then "EPERM,
  Permission denied" on the browser's temporary profile and exit 1, so a run that had answered read as one
  that had not.
- Cause: the browser was killed and its profile removed at once, as `bench.mjs` does it; with twelve
  agents' browsers on the machine a process of the killed one still held a file past ten tries.
- Now: `scripts/chrome.mjs` asks the browser to close (`Browser.close`), which ends its own processes,
  kills it only if it stays, and leaves a profile it cannot remove in the temporary folder without a
  word. Still missing: `bench.mjs` and the film server opening their browsers through it; `bench.mjs`
  removes the profile in a `finally` that can throw the same way after its VERDICT.
- Where: `scripts/chrome.mjs` (`openBrowser`), `openBrowser` in `scripts/bench.mjs`.

### A number `advance` hands over, waited for in Chrome's queue (2026-12-08)
- Wanted / got: the second hole's Einstein ring against the first, off a tracer still, with twelve agents
  on the machine. `space.mjs describe` printed nothing for twenty-five minutes, piped into `head`, which
  held even its `waiting for` line; the stills then waited an hour behind others' measurements, and two of
  six were drawn.
- Cause: describe reads the built page, so it opens Chrome, and a job that gets ready waits for every
  measurement that holds the turn alone (`getReady` in `scripts/turn.mjs`). And the number wanted was the
  main thread's: what `advance` hands the composite pass needs no picture.
- Now: a number of `advance` is read in Node, in a second: `frameOf` in `scripts/laws/stand_in.mjs` runs
  the scene on a stand-in for the graphics context, and `pnpm test` holds the pair's rings that way. A
  still is for what a shader does with the number. Never pipe a `space.mjs` call; a knob's range stands in
  `src/lib/simulation_specs.ts`. Still missing: a describe that reads the specs in Node, as the audit
  bundles them.
- Where: `scripts/laws/stand_in.mjs`, `mcp/space_mcp.mjs` (`getStudio`), `scripts/turn.mjs`.

### Finding every copy of a constant before it got one home (2026-12-08)
- Wanted / got: every copy of the shadow's radius in Schwarzschild radii, by the grep its package gave (the
  digits `2.598`, `2.6 *`, the root of 27); it finds five, and three more stood in other forms: the inverse as
  `0.3849002` (the sheet's rings, `grid_shaders.ts`) and as `2 / (3 * Math.sqrt(3))` (`FRONT_RS`,
  `light_front.ts`), and four times the square inside a root, `Math.sqrt(27 * (1 - 2 / rr))`
  (`kerr_trace.ts`). The photon sphere stood as `2 / 3`, one over it, in `ray_image.ts` and `film_body.ts`.
- Cause: a number is copied in the form the formula at hand wants, and a grep for its digits finds one form.
- Now: before a number gets a name, grep its inverse, its square and its small multiples to four digits, and
  read the modules whose header states the law. Still missing: a check of `pnpm lint` that refuses the
  numbers of `units.ts`, in those forms, anywhere else in `src/lib`.
- Where: `src/lib/units.ts`; `docs/physics_plan/g_structure.md`, G9.

### The page's opening stood at 0 s in a new chrome-devtools context (2026-12-07)
- Wanted / got: the built page's opening replayed and caught at 2.5 s (`window.space.opening.replay()`, then a
  wait on `opening.time()`) in an isolated context of chrome-devtools; the wait ran out after ten seconds with
  `time()` at 0 while `requestAnimationFrame` ran 178 times a second, which read as a broken opening.
- Cause: a context of its own has no compiled shaders, the scene's programs compile there for ten seconds
  and more, and the page's loop starts only once they are done (`awaitPrograms`), so nothing steps the opening.
- Now: before driving a page just opened, wait until `window.space.readout().fps` is above 0, then replay.
- Where: `src/components/particle_canvas.tsx` (`awaitPrograms`), `src/lib/scene_api.ts`.

### The composite's pass timed on a card whose clock answers nothing (2026-12-07)
- Wanted / got: the composite's microseconds for two builds whose shader differs only in names, as
  `bench.mjs passes` gives them; the bench's browser drew on the integrated card again and stopped at
  "every pass read 0.0". Chrome's `--force_high_performance_gpu`, the fix the entry below names as untried,
  left it on the same card. A mode that waited for each draw with `gl.finish` read 10 us for the composite
  of a 1920x1080 frame: in Chrome `finish` does not wait for the card.
- Cause: the integrated card is the one Windows lists on this machine now ("The pass bench read 0.0 for
  every pass", below), and a WebGL call returns when its command is queued, not when it is drawn; only a
  read of the pixels waits.
- Now: a pass drawn over what is there is timed by reading back: `bench.mjs passes --readback 8` reads
  one pixel of the buffer bound, draws the pass once, reads, draws it eight times more, reads again, by
  `performance.now()`, takes the first wait from the second, and prints every other pass "untimed";
  `--readback-passes sheet,photons` names others than the composite (B5 timed the sheet and the photons
  so, `docs/frame_cost.md`), and `stamp,fade` the strokes' stamp and the trails' fade, into one target or
  two, in 8 bits or half floats (F2's lab, 2026-12-08: the default stamp read 191 and 325 us, its fade 80
  and 91, two rounds of one build in one turn). It tells nothing of a pass that moves state (the step:
  `step_pair.mjs`); a composite drawn into a texture (a frame that blooms or is graded) is untried. Two things made the first rounds, taken with copies of the
  bench and the timer, worth little (`docs/frame_cost.md`, "Names for the packed uniforms"):
  the "after" build was frozen two commits before the change was finished, so its four rounds were of
  another build; and each run took a turn of its own, with another agent's job on the card between a
  control and its changed build, where the two rounds of the finished change read 1.8 times the control's
  with the same calls and the same shaders once the names are put back. So freeze the build after the last
  edit, check its commit, and name the builds several times in one turn (`passes a b a b a b`). Still
  missing: a card with a clock.
- Where: `scripts/bench.mjs passes` (`--readback`), `scripts/pass_timer.js` (`readTimed`).

### A text with a backslash written through a heredoc, again (2026-12-08)
- Wanted / got: a splice script written with `cat > file <<'EOF'`, holding `replace(/\\r/g, '')` inside a
  template literal; the script it wrote had a carriage return and a line break in the middle of a line, and
  `node` refused it. Again the same day: a `python - <<'EOF'` that spliced the neutron star's specs wrote
  `\'` inside a quoted hint as `'`, which tsc refused, and a `'\\n'` it joined a shader with as a line break.
  Again on 2026-12-09 (E1): a Node splice of knobs.md through `cat > file <<'EOF'`, whose texts were plain
  prose with a `\n` at each line's end and a `\'` in "frame's"; node stopped at "missing ) after argument
  list". Prose that holds no backslash of its own still gets them in a JS string: `\n` and `\'` are both.
  Again on 2026-12-09, four times in one task (the light's tables reaching the frame): splices of
  `scripts/laws/light_front.mjs` and `scripts/lab/mirrors.js`, a scratch timing script and a Python splice,
  each fed through a quoted heredoc, each broken where a `\n` or a path's backslash was halved, each redone
  with Edit or Write: the habit below was known and still not kept under a long task.
  Again the same day (the past as old as the stream): an inline Node splice of `scripts/laws/flight.mjs`,
  stopped by the halved backslash before it wrote anything and redone with the Edit tool. And again (D1): a
  heredoc Python splice of `scripts/laws/measure.mjs`, whose law names hold `\'`, matched nothing and was
  redone from a file; a splice that worked on the CRLF text without reading its line ends as LF left
  `scene.ts` with both line ends.
- Cause: the Bash tool halves `\\` before the shell runs, quoted heredoc included (the global
  instructions say so); a script that writes another script wants its backslashes doubled, which is where
  the rule is forgotten, and a Python or Node script fed through a heredoc is such a script.
- Now: any text with a backslash goes to disk with the Write tool, a script that writes a script included,
  and a splice in Python or Node is a file the Write tool made, run by its path; a heredoc is for text with
  none. Still missing: a hook that sends back a Bash command whose heredoc or inline script holds a
  backslash, since the habit alone lost a task four splices.
- Where: the Bash tool of this machine; `scripts/gl_calls.mjs`, `src/lib/simulation_specs.ts` and
  `src/lib/composite_shader.ts` were the files.

### A piped grep refused in a worktree under the home folder (2026-12-07)
- Wanted / got: `grep -n ... src/lib/a.ts src/lib/b.ts | grep -v ...` from a T3 worktree; "Blocked by
  secret-guard: a content search rooted at your home directory can print the secret store", twice in one
  task, for searches that named their files.
- Cause: the worktree stands under the home folder (`~/.t3/worktrees/...`), and the guard reads the
  second `grep` of a pipe, which names no file, as a search of the folder the shell is in.
- Now: one search a call with the Grep tool, or a filter that is no `grep` (`awk '/a/ && !/b/'`).
- Where: the `secret-guard` hook of the machine; any worktree under the home folder.

### Reading the step's shader to audit its laws (2026-12-07)
- Wanted / got: `field_step.ts` read in two calls of 1 100 lines, sent beside three subagents; both reads
  were refused as over 25 000 tokens, and the refusal came back only with the subagents, twelve minutes on.
- Cause: the file was 2 455 lines of long lines, about 54 000 tokens. `scene.ts`, `particle_renderer.ts`
  and `film.ts` are as long or longer, and `webgl_shaders.ts` was.
- Now: the step is cut (`field_step.ts` joins `src/lib/step_*.ts`, none over 400 lines, and its header maps
  each function to its part), and so are the renderer's shaders (`webgl_shaders.ts` says where each is):
  read the part. For the other three take an outline first (`grep -n "^export
  \|^  void \|^  float \|^  vec"`), then read by function in pieces of 350 to 560 lines, and never send a
  first read of such a file beside a long call. Still missing: those files cut into parts
  (`docs/physics_plan/g_structure.md`, G6).
- Where: `src/lib/scene.ts`, `particle_renderer.ts`, `film.ts`.

### The page bench told nothing on a busy card, and built no commit (2026-12-06)
- Wanted / got: the main thread a frame of master against the commit two changes back, to see whether they
  made the per-frame path dearer. `bench.mjs page --against db01539` ended in "pnpm build exited with status
  2" from its temporary checkout; with that commit built in a worktree beside and both `dist` folders named,
  eleven runs of each gave 1 to 297 frames a second (a free card gives some 1400) and 0.37 to 19 ms a frame,
  one run 3593: "within noise", which says nothing either way.
- Cause: the build's failure is not traced (the same commit builds in a sibling worktree; `checkout` hides
  the build's output). The spread is the card, and which one was not read: that day the bench's browser drew
  on the machine's integrated card (the entry below), and other agents' dev pages and the operator's screen
  drew beside it throughout, so `TaskDuration`, which counts a frame's wait for the card, moves with them.
- Now: on a busy machine time the script alone: CDP's `ScriptDuration` over four seconds divided by the frames,
  without `--disable-gpu-vsync` and `--disable-frame-rate-limit`, the builds in turn; six runs of each gave
  medians of 473, 411 and 450 us a frame for three builds whose ranges overlap. Still missing: that measure
  as a mode of `bench.mjs`, and the build's own words when `--against` fails.
- Where: `scripts/bench.mjs` (`checkout`, `build`, `page`).

### The pass bench read 0.0 for every pass (2026-12-06)
- Wanted / got: `bench.mjs passes` on master's build and a change's, each twice in turn; every pass of every
  run read 0.0 us, at 100 to 450 frames a second where the bench's header promises two thousand. Earlier
  that day the same bench said "no EXT_disjoint_timer_query_webgl2" fourteen times of eighteen.
- Cause: the bench's browser drew on the machine's integrated card ("ANGLE (AMD, AMD Radeon(TM) Graphics
  ... Direct3D11)", which the bench now names in each run's first line), whose clock answers no query; the
  numbers of `docs/frame_cost.md` were read on the RTX 3070 beside it. Which card a headless Chrome gets is
  Windows' choice, and that day every worktree's browser got the integrated one, where the programs' cold
  compile also takes half a minute: the "no timer" was a page that had not drawn in the 9.5 s the bench
  then waited.
- Now: the bench waits for the first frame, names the card and stops when every pass reads 0.0. Read the
  card's name before any number; on the integrated card check a change by what needs no clock: a law's
  arithmetic in Node against its old text bit for bit, the draws and vertices of a pass (its "a frame" and
  "each"), previews byte for byte; and for the step, `node scripts/step_pair.mjs same <the text before>`,
  which runs the two texts on the page's own records and gives each one's time a step by the page's clock
  (CLAUDE.md, "Checking a change"). On 2026-12-07 a change to the step owed its pass before and after and
  got 0.0 again: Chrome's `--force_high_performance_gpu` (and `--force-high-performance-gpu`) left the
  bench's browser on the integrated card, and Windows listed that card alone (`Get-CimInstance
  Win32_VideoController`), so no flag could have found the RTX 3070. On 10.12.2026 the RTX 3070 was back and
  the bench's browser drew on it, its clock answering while the page's frames are light (bench.mjs's header
  says when). On a card with no clock the stamp's and the fade's times are read back as the
  composite's, the sheet's and the photons' are (`bench.mjs passes --readback 8 --readback-passes
  composite,stamp,fade`); this line, which said nothing gives the stamp's, sent F2's lab toward building a
  timer master already had. On 2026-12-08 Windows still
  listed the AMD card alone (`Get-PnpDevice -Class Display` names the RTX 3070 as not present). That
  evening a copy of the timer that read back the sheet and the photons and asked the clock for every other
  pass got answers from it (the composite 2411 to 3088 us a frame over six runs, where the readback reads
  2400 to 3400), with each frame stalled by the reads at 44 to 78 frames a second; the same card, nothing
  read back, read 0.0 for every pass at 324 frames a second. Untried: whether its clock answers whenever a
  frame waits for the card, which would time every pass beside a readback.
- Where: `scripts/bench.mjs passes` (`openBrowser`, `firstFrame`), `scripts/pass_timer.js`,
  `scripts/step_pair.mjs`.

### A script's helper named as one of the script's words (2026-12-06)
- Wanted / got: a helper `const mark = ...` in a film's script; "Identifier 'mark' has already been
  declared", learnt from a check that had stood four minutes in the queue behind another agent's bench.
- Cause: the script's words are names of its scope (`mark`, `at`, `draw`, `fire`, `title`, `slow`,
  `show`, `hide`, `pick`, `random`, `speak`, `spring`, `input`, `now` and the rest of the guide's).
- Now: `plan.mjs <film>` reads a script in Node in four seconds and stands in no queue: run it after
  every edit, before the first call that takes the machine's turn.
- Where: `.claude/skills/space-scene/scripts/plan.mjs`, `SCRIPT_WORDS` in `src/lib/film_script.ts`.

### Judging bands and fine noise from a still (2026-12-05)
- Wanted / got: whether half an 8-bit step of dither takes the contours out of a dark gradient; the still
  said "a little" (0.66 to 0.60 of the gradient's pixels in runs of 12 px and more of one value), a frame
  of the rendered mp4 said "not at all" (0.74 with and without), and neither is the canvas's own pixels.
- Cause: a still is a JPEG at 0.9 and a render is H.264 at a quantizer of 20; both smooth away noise under
  about two 8-bit levels, so what they show of a dither or of a faint grain is the encoder's doing.
- Now: judge what the viewer gets in a frame of the render (`ffmpeg -ss <second> -i film.mp4 -frames:v 1
  frame.png`) and count the runs of equal values along rows of the gradient; a look that lives under two
  levels is not judged from a still. Still missing: a lossless still from `space.mjs still`.
- Where: `toDataURL('image/jpeg', 0.9)` in `src/lib/film_render.ts`; knobs.md, "The grade", Bands.

### The ragged edge of a spreading ring taken for a fault of the gas's map (2026-12-06)
- Wanted / got: a tracer of Collisions on a thin ring; the ring spread as the numbers said, but its edges
  showed a step drawn out into a one-armed spiral, which read as a fault at the map's seam. Hours went to
  the seam, the card's points, the blend state and the hole's speed, all of which were sound.
- Cause: the edge of a ring that spreads by collisions is ragged by a cell or two of the map, the grain of
  the particles, and the shear draws each step into a spiral. The eighths of the turn the Node copy of the
  step printed hid it; by 64ths the copy has the same jumps (0.25 to 0.44 radii at 5 s).
- Now: before blaming the card, run the step itself on made-up records and read them back
  (`node scripts/lab.mjs step`), and compare the edge by 64ths with the Node copy's. Turning the map by a whole number of cells is no test
  of its seam alone: the picture comes out the same to the pixel, which only says the seam is sound.
- Where: `takeGas` in `src/lib/field_feedback.ts`, `gasMeet` in `src/lib/field_step.ts`.

### An experiment undone with git checkout took the uncommitted work with it (2026-12-06)
- Wanted / got: one line of `field_step.ts` put back after an experiment; `git checkout <file>` put back
  the whole file as it was at the last commit, and an edit made after that commit went with it, unnoticed
  until the diff was read.
- Now: commit the work in progress on the task's own branch before an experiment in a file it touches, and
  undo the experiment by its own edit; the branch is squashed into one commit at the end anyway.
- Where: any task's worktree.

### A lab film with a key its script does not take went to the operator's screen (2026-12-05)
- Wanted / got: a lab film of matter in orbit on the operator's screen, then its stills; the script's
  `film()` held `intro: false, warmup: 0`, which a JSON film took and a script does not. `screen.mjs live`
  showed it without a word, and only the preview after it said "Unknown key film(): intro". Again on
  2026-12-09 with a JSON film: E2's `films/_lab_e2_flight.json`, written after `_lab_doppler.json` of the
  main checkout, held `"intro": false`, which no film takes now ("Unknown key "intro""), and went to the
  operator's screen; a still forty minutes later was the first to say so.
- Cause: `live` checks nothing of the film it shows; a script has no opening to leave out, and the film
  format has since lost the key, while the untracked `_lab_` films of the main checkout still hold it.
- Now: `node .claude/skills/space-scene/scripts/plan.mjs <film>` before `screen.mjs live`: it plans the
  film in Node with no browser and no turn, so the operator still sees the simulation first; never copy a
  `_lab_` film as a template. Still missing: `live` refusing a film that does not plan.
- Where: `scripts/screen.mjs`, `film()` in `src/lib/film_script.ts`, `films/_lab_*` of the main checkout.

### Constants of the composite turned into uniforms cost a scene that draws none of them (2026-12-05)
- Wanted / got: knobs for numbers the composite shader held as constants (how much finer and fainter each
  layer of the neutron star's veins is, its limb's power, the power of the planet's air, the ring's beaming,
  the power of a star's brightness); got the composite pass of the default scene, with no star in the hole's
  stead and no planet, a tenth dearer: about 1990 us against 2250 us a frame, medians of alternating runs.
- Cause: not found below the driver. The star's power alone did not account for it in any form (a pow, a
  pow behind a test of the uniform, a blend of multiplies), and taking back the neutron star's, the planet's
  and the ring's together brought the pass back to the control's; ANGLE on D3D11 is free to take both sides
  of a branch on a uniform, so "gated" in the source is not a promise about the card.
- Now: a change to the composite's arithmetic, inside a gated block too, is timed against a control before
  its knob is kept: build master's code in the same worktree (`git stash`, `pnpm build`, copy `dist`), then
  `bench.mjs passes <one dist>` for each build in turn, five times, and compare the medians. Two builds named
  in one run gave 0.0 for the second half the time, and a single pair differs by more than the effect.
- Where: `neutronStar`, `planetBody` and the ring's block in `src/lib/composite_bodies.ts`, `starShade` in
  `composite_sky.ts`;
  `docs/frame_cost.md`, "Constants that stay constants".

### The pass bench timed beside the operator's screen (2026-12-05)
- Wanted / got: the composite's microseconds for two builds; got pairs that disagreed by 250 us, two readings
  of 13 000 us and several of 0.0, while the lab film I had put on the operator's screen was still playing
  from this worktree's dev server on the same card.
- Cause: the screen's page draws the scene for as long as it is open; the bench's turn (`scripts/turn.mjs`)
  keeps other benches and previews away, not a page the operator watches.
- Now: `node scripts/screen.mjs stop` before a bench, and the film shown again after it if the operator
  still needs it; read a run whose passes are several times the others' as a busy card, not as the build.
- Where: `scripts/bench.mjs passes`, `scripts/screen.mjs`.

### The operator's screen went on running from a worktree that was dropped (2026-12-05)
- Wanted / got: lab films on the operator's screen from a task's worktree, then the worktree dropped; the
  drop went through, and the screen's own server (`screen.mjs serve`, port 5199) went on running from the
  script of the folder that was gone, since the first `live` call of the day had started it from there.
- Cause: `screen.mjs` starts the screen from the checkout it is called in and leaves it running; the drop
  stops the worktree's dev server, not the screen.
- Now: after a drop, `Get-CimInstance Win32_Process` filtered by `screen.mjs` shows where the screen runs
  from; if from a folder that is gone, stop it and start `node scripts/screen.mjs serve` in the main
  checkout (it shows what it showed, its state is in the temporary folder). Still missing: `live` starting
  the screen from the main checkout whatever worktree calls it.
- Where: `scripts/screen.mjs`, `scripts/worktree.mjs`.

### A worktree's own preview server kept its folder from being dropped (2026-12-05)
- Wanted / got: `node scripts/worktree.mjs drop <worktree>` after a look at the Settings panel served by
  `pnpm exec vite preview` from that worktree, run in the background and stopped with the harness's stop;
  the drop took the worktree out of git, then failed on the folder ("Permission denied"), leaving the empty
  folder and the merged branch behind.
- Cause: stopping a background shell stops the shell, not the `node` and `esbuild` it started, which keep
  the folder open; the drop stops only the dev server `scripts/screen.mjs` knows of.
- Now: before the drop, `Get-CimInstance Win32_Process` filtered by the worktree's path in `CommandLine`
  names what still runs from it; stop those, then drop. After a failed drop: `git worktree prune`, remove
  the folder, `git branch -d`. Still missing: the drop stopping every process started from the worktree.
- Where: `scripts/worktree.mjs`; any server started from a worktree outside `scripts/screen.mjs`.

### A closing tag passed to a script came out as a Windows path (2026-12-05)
- Wanted / got: a splice script told where a block of `settings_body.tsx` ends by its closing tag, as an
  argument (`node splice.mjs ... '</PhotonRingSection>'`); it found no such line, since the script was given
  `<C:/Program Files/Git/PhotonRingSection>`.
- Cause: Git Bash turns what looks like a POSIX path inside an argument into a Windows one, quoted or not,
  and `/Name>` after a `<` looks like one.
- Now: a marker given on the command line has no `/` in it (`PhotonRingSection>` after the opening one), or
  the script reads its markers from a file; `node -e "console.log(process.argv[1])" '<arg>'` shows what
  arrives.
- Where: any script run from the Bash tool with a tag, a regex or a URL path among its arguments.

### Drawings of the geometry were shown as if they were frames (2026-12-02)
- Wanted / got: stills of clip 10 to check a change against; for a whole task the operator was shown
  pictures Python (Pillow) drew from coordinates (first from the agent's own copy of the sheet's projection,
  later from space_grid.ts, camera_pose.ts and film_body.ts compiled and run in node), called "frames" and
  "checks". They had no shader, glow, stars, lens, sheet lines or fonts of the scene, a straight stand-in for
  the lattice, and a plain disc for the shadow; the operator's own screenshots looked nothing like them, and
  he learnt how they were made only by asking.
- Cause: the sandbox had no node_modules (no package registry), so no build and no preview; the agent did
  not look for a browser (google-chrome was installed) and filled the gap with its own drawings.
- Now: a still that the scene did not draw is a sketch of the geometry, and is named so wherever it is
  shown, with what it leaves out; before drawing one, look for a browser (`which google-chrome chromium`) and
  a built `dist/` (the deployment's, through the Vercel connector, when the build cannot run).
- Where: films/fourth_dimension_pop/clips/10_more.js, shots noodle and noodlew; a cloud chat sandbox.

### A cloud sandbox with no package registry could not build or preview (2026-12-02)
- Wanted / got: a film change previewed in the engine; `pnpm install --offline --frozen-lockfile` found an
  empty store, and the online install got ENOTFOUND for registry.npmjs.org, so no `dist/`, no `space.mjs`
  preview, no `screen.mjs live`, no `pnpm build` or `pnpm lint`.
- Cause: a claude.ai cloud session clones through a git proxy but reaches no package registry.
- Now: a change to `films/` alone can still be checked: `node --check` on the clip, `node scripts/films.mjs
  check`, and the clip run under stubbed film globals with its shapes drawn at chosen seconds (the clip's own
  `side` exported for the sheet) to judge the geometry; the engine preview waits for a machine with the store.
- Where: any session without the pnpm store; first met on films/fourth_dimension_pop/clips/10_more.js.

### A rule in index.css that loses to an element's utilities (2026-11-30)
- Wanted / got: `[data-group-frame] [data-group-frame]` in `index.css` to set the spacing of a Settings
  group inside a framed one; the auditor measured it unapplied: uneven gaps above the inner groups.
- Cause: two attributes tie with a variant utility such as `data-[group-named]:pt-3` or `first:mt-2`, and
  Tailwind's utilities come later in the stylesheet, so they win; the rule's `border-width` took effect only
  because no utility set it.
- Now: a rule meant to override an element's own utilities outweighs them (a third attribute), or the
  override goes on the element as an arbitrary variant; measure the computed style, not the screenshot.
- Where: `src/index.css`, `SettingsGroup` in `src/components/controls/settings_section.tsx`.

### A film-mode fix checked along one way into the frame (2026-11-29)
- Wanted / got: the paused turn of `fourth_dimension` at 2:08 fixed and checked by opening the film at
  `?t=127`; the operator sent it back unchanged: they had moved a setting in the panel while it played, and
  that frame had no copy behind it to draw a turn from.
- Cause: the live player behaves differently by the way the frame on screen came (a seek, playing on, after
  a setting taken over, under a turn), and one check covered one of them.
- Now: check a change to the film mode's paused frame along every way into it: opened at `?t=`, played from
  the start, stepped with `.`, sought with the slider, after a setting moved while playing, after a turn while
  playing, and a setting and RESET moved while paused. W A S D turn by fixed degrees, so two ways to one
  frame (`.` steps from Home against two PageUps on the slider) compare byte for byte.
- Where: `createLivePlayer` in `src/lib/film_live.ts` (`played`, `makeTail`, `review`).

### Seeking the film mode from a script in chrome-devtools (2026-11-29)
- Wanted / got: to pause `fourth_dimension` at 2:08 for the operator's paused-turn defect, seeking by a
  synthetic pointer drag on the timeline; the drag threw on `setPointerCapture`, since a made-up `pointerId`
  is no pointer the browser has, and the film stayed where it was. A first settings test (the 3D switch)
  showed nothing for a second, since the switch eases in.
- Cause: the timeline captures the pointer before it moves (`scrubFilm`), which only a real pointer allows.
- Now: open the film at its second with `?film=<name>&t=<seconds>&agent` and pause by the play button
  (`aria-keyshortcuts="Space"`); a turn of the canvas works with synthetic pointer events, as the canvas
  catches a failed capture. Test a paused redraw with a setting that shows at once (Black Hole Size by
  PageUp on its slider), not one that eases. Still missing: a seek in `window.space` for the film mode.
- Where: `film_player.tsx`, the timeline's pointer handlers; `film_session.ts`.

### A live film's second round taken for a camera bug (2026-11-29)
- Wanted / got: to check the operator's word that a gathered shape behaves oddly with the camera; turned the
  camera on the live page (`?live=`) and saw the "Т" of "ТЫ" go, wrote a fix for the camera, and then A/B runs
  of master and the fix disagreed from one run to the next.
- Cause: the live page plays a film round and round in one scene, so from the second round a shape gathers
  out of the field the round before let go, and the shape had a defect there (its census, since fixed); the
  camera had nothing to do with it. Some runs were the first round, others the second or third (a page left
  open; a `space.pause` during the film, after which `space.play` jumps the film's clock ahead by the pause).
- Now: reload the page before each live check and count the rounds by `film.liveTime()` wrapping, and judge a
  second gather in a film whose script plays its timeline twice, through `space.mjs preview` at the display's
  rate (`fps: 180` for the operator's screen), where every run draws the same frames. Still missing: the live
  page saying which round it plays.
- Where: `src/lib/film_live.ts`, `film.liveTime`, `space.pause` and `space.play` in `src/lib/scene_api.ts`.

### A seek that shows a frame a little other than the render's (2026-11-29)
- Wanted / got: the film mode's seeks with copies (`docs/films.md`, "Every film seeks") checked pixel for
  pixel against seeks from the film's start; the scene matched on every film, but three frames moved without
  any copy: `scale` at 74.8 s (15 790 pixels of the Sun's picture, by a few levels), `grs1915` at its last
  frame (4 pixels of the plot's label, on the first player made after the page loads) and
  `fourth_dimension_pop` at 343 s (152 pixels, up to 16 levels, between two players from its start).
- Cause: `scale` and `grs1915` are pictures of the overlay drawn on a 2D canvas: drawn again some
  milliseconds after they first show they come out other than on their first frames (Chrome's downscale with
  `imageSmoothingQuality` 'high' settling, it seems); a film player alone shows it (frame 4489 of `scale`'s
  first clip differs when frame 4309 or 4440 was shown, not when 4488 was). `fourth_dimension_pop` not found.
- Now: compare a seek's frames with `keep: false` on both sides before blaming the copies. Still missing: a
  picture drawn as it will stay from its first frame (warmed on the film's canvas when it is read), and the
  cause in `fourth_dimension_pop`.
- Where: `drawGraphics` in `film_graphics.ts`; clips of `films/scale` and `films/fourth_dimension_pop`.

### A line written one way and said another (2026-11-29)
- Wanted / got: subtitles that show "4D" while Drama 3 is given "четыре-дэ", which it says right; and two
  takes in which the voice said a word of its own ("ничего" for "ничему", "Называть" for "Назвать"), heard
  so twice, the second time in the word cut out alone, to be kept without another rent; `voiceFilm` takes one
  text per line for both the take's name and the words the subtitles show.
- Cause: `scripts/voice.mjs` names a take by the text the model is given and writes `input.words` from the
  line as the clips write it; nothing between them says how a word is said.
- Now: write the line as it is to be shown and said, and give the model the other form in the film's own
  `say` (`SPOKEN` in `meditation_4d/voice.mjs` at commit 205477c): the take's name follows what the model was given, so
  the takes are kept and `speak` with no server writes the words anew. Still missing: a spoken form in
  `voiceFilm` itself, beside `cues`.
- Where: `say` and `SPOKEN` in `meditation_4d/voice.mjs` at commit 205477c; `takeFile` and `wordsOfLines` in
  `scripts/voice.mjs`.

### How far two builds' pictures are apart (2026-11-29)
- Wanted / got: to see that a stroke's narrower quad drew the same light; the preview sheets of the two
  builds came out up to 18 of 255 apart in most lit pixels, where the builds' own pixels were 1 apart.
- Cause: a preview sheet is a JPEG (`toDataURL('image/jpeg')` in `film_render.ts`), and one level of
  difference in a block moves the whole block.
- Now: draw both sheets as PNG (in the page, before `film.preview`, make `HTMLCanvasElement.prototype.toDataURL`
  answer with `'image/png'`), then count the pixels that differ and by how much. Still missing: a lossless
  sheet from the film API, and a bench that says how far apart two pictures are, not only that they are.
- Where: the sheet's encoding in `film_render.ts`; `films` in `scripts/bench.mjs`.

### Reading the page after a live film (2026-11-29)
- Wanted / got: the page of a worktree's dev server at its own settings, to see a shape face the camera; got
  the shape seen obliquely and far too large, and took it for a defect of Face Camera. The page held the last
  lab film's settings (`shapeFace` 0, `shapeDepth` 0.6, `cameraYaw` 40), saved while the film played.
- Cause: a film played in the scene (`?live=`, `film_in_scene.ts`) writes its settings into the store, which
  `settings_persistence.ts` saves; the tab closed without `film.liveStop`, so they were never put back. The
  film mode keeps the page's settings aside (`holdSettingsPersistence`); a film in the scene does not.
- Now: on a page a live film has played on, apply the Default preset (`space.preset.apply`) before judging
  anything. Still missing: a film in the scene holding the persistence as the film mode does.
- Where: `src/lib/film_in_scene.ts`, `src/lib/settings_persistence.ts`.

### WebGL warnings on the dev server's page (2026-11-29)
- Wanted / got: a clean console on the worktree's dev page; got `GL_INVALID_VALUE: glGetProgramiv: Program
  object expected` 36 to 60 times, and spent a production build of both master and the branch (`vite
  preview`) to learn that neither shows it.
- Cause: not traced; it shows only in development, where React mounts the canvas's effect twice, which makes
  and drops a scene while its programs compile (`rendererProgramsDone` asks about programs).
- Now: judge GL warnings on a production build (`npx vite preview --port <p> --strictPort` in the checkout).
  Still missing: the dropped scene's programs kept out of the poll, so the dev console is clean.
- Where: `rendererProgramsDone` and `dropRendererPrograms` in `src/lib/particle_renderer.ts`.

### Putting a change on the screen from a branch with uncommitted work (2026-11-29)
- Wanted / got: a lab film on the operator's screen from a worktree handed over as "on top of master"; master
  had moved three commits, so `screen.mjs live` refused the branch, the rebase stopped on conflicts in
  `film.ts` and `film_script.ts`, and master moved twice more within the hour. With the work stashed as
  `live_page.md` says ("stash, `git rebase master`, `git stash pop`"), a rebase that stops on a conflict
  makes the pop fail ("could not write index") and keeps the stash.
- Now: `git merge-tree --write-tree master HEAD` before the rebase names the files that will conflict; after
  a stopped rebase, resolve, `git add`, `GIT_EDITOR=true git rebase --continue`, and only then
  `git stash pop`. Still missing: that order in `live_page.md`, step 2.
- Where: `scripts/screen.mjs` (its check that master is an ancestor), `references/live_page.md`.

### Speaking a film's lines from a worktree (2026-11-29)
- Wanted / got: a re-speak of `meditation_4d` in a worktree of its own, as CLAUDE.md asks of every change; the
  `film-voice` skill says "Work from the main checkout, not a worktree", and the takes landed in the
  worktree's own `films/voice/`, out of git, gone with the worktree unless copied back by hand.
- Cause: `scripts/voice.mjs` keeps takes in `films/voice/` beside itself (`takes`), so every checkout has its
  own; the sample had to be copied in before the rent too.
- Now: copy the sample into the worktree's `films/voice/` before speaking, and the new takes and their
  `.words.json` back to the main checkout's before dropping it. Still missing: `voice.mjs` keeping takes in
  the main checkout's `films/voice/` from any worktree (git's common dir), and the skill saying so.
- Where: `takes` in `scripts/voice.mjs`; `.claude/skills/film-voice/SKILL.md`, its third paragraph.

### A reel on the operator's screen (2026-11-29)
- Wanted / got: the subtitles of a voiced reel on the operator's screen with its sound; `screen.mjs live`
  plays `?live=`, the page's own scene, which plays one film and no reel, draws captions in shares of the
  page and takes no `input`, so a clip that reads its voice from input showed no subtitles there.
- Now: `live` a scratch copy of one clip whose input is written in (`Object.assign(input, {...})` on its first
  line: the engine reads the object the script reads), then `screen.mjs show http://127.0.0.1:<port>/?film=
  <folder>` for the reel in the film mode, a scratch folder `films/_lab_<name>/` with a meta.json naming its
  sound. Still missing: `live` for a reel, playing it in the film mode with its sound.
- Where: `scripts/screen.mjs`, `film_in_scene.ts`.

### Changing voice.mjs from a worktree (2026-11-29)
- Wanted / got: a changed `scripts/voice.mjs` tried on a voiced film in its worktree; the takes live in the
  main checkout's `films/voice/`, out of git, and the script reads the takes of the checkout it runs from.
- Now: copy the film's takes and their `.words.json` (`films/voice/<prefix>*`, a few dozen MB) into the
  worktree's `films/voice/`, run there, and revert what `speak` and `mix` rewrite in the film's folder before
  the commit. Still missing: a way to name the takes' folder (an environment variable).
- Where: `takes` in `scripts/voice.mjs`.

### A screenshot of a live film lands seconds after the wait (2026-11-29)
- Wanted / got: the settled shape at 5.4 s of a `?live=` lab film in chrome-devtools; twice got a picture
  smeared with radial strokes and took it for a defect of the shape. It was the morph that began at 6 s.
- Cause: the wait for the film's second (`film.liveTime()` in `evaluate_script`) and `take_screenshot` are two
  calls, and the second lands one to two seconds later while the film plays on.
- Now: judge a second of a film by `space.mjs preview` at that second; on the live page, stop the film with
  `film.liveStop({ keep: true })` and set the second's values before the screenshot. Still missing: a way to
  hold the live page's film at a second. The same two seconds struck again in a 3D lab film turning its camera:
  a shape seen as short dashes on the live page was a clean grain in every exact frame of the preview.
- Where: `film.liveTime` and `film.liveStop` of `window.space.film` in `src/lib/scene_api.ts`.

### Three narrations of one reel on one rented pod (2026-11-29)
- Wanted / got: three texts of `films/meditation_4d` spoken on one Drama 3 pod; the pod lived 4.7 min, and after
  each voice its card sat at 0% while this machine's recognizer heard that voice's cue words, three idle spells.
  `verify` then reported "Продолжение следует..." at the end of two takes that never said it.
- Cause: `speak` asks VoiceStudio for the cues inside the same job the pod waits on, voice after voice; the
  phrase is Whisper's own on a quiet tail (a breath at -31 to -38 dB, or silence), not the model's.
- Now: before re-speaking a line `verify` flags with a trailing phrase, read the take's words against its
  loudness (`silencedetect`, RMS every 0.1 s): words placed on a tail under -30 dB are the recognizer's. Still
  missing: `drama3_pod.mjs` speaking every voice first and hearing the cues after the pod is deleted, and
  `verify` ignoring words that fall on silence.
- Where: `speak` and `verify` in `scripts/voice.mjs`, `scripts/drama3_pod.mjs`.

### A cue asked for inside drive() is never written (2026-11-29)
- Wanted / got: clip 6 of `films/meditation_4d` starts matter out of the core at the word "создать"; the voice
  script never writes that cue, so the outflow starts at half the line whatever the voice.
- Cause: `linesOfReel` plays a clip with a `drive` that only passes time, so a `heard()` called inside a
  driven function is never run and its word never asked for.
- Now: work out a cue's second at the top of the script (`const T = start + heard(...)`) and use the constant
  inside the drive, as the reel's clips now do for every word (`spokenAt`). Still missing: `linesOfReel`
  sampling driven functions once.
- Where: `linesOfReel` in `scripts/voice.mjs`.

### A reel made with the browser forbidden (2026-11-29)
- Wanted / got: the operator forbade the browser mid-task ("использование браузера запрещено"); `plan.mjs`
  planned each clip, but `space.mjs describe` turned out to go through the film server's headless Chrome
  too (one call was made before that was known), `plan.mjs films/<reel>` answers `Unknown key "clips"`, and
  `voice.mjs mix` reads a reel's marks through `space.mjs check`, a browser again.
- Now: read ranges and units from `src/lib/simulation_specs.ts` (`grep -n "  <key>:"`), plan every clip on its
  own, and add a reel's clip lengths by hand (less each dissolve). Still missing: `describe` and a reel's plan
  in Node, and `mix` reading the marks through `plan.mjs`, so a voiced reel can be mixed with no browser.
- Where: `.claude/skills/space-scene/scripts/space.mjs` (describe), `plan.mjs`, `reelMarks` in `scripts/voice.mjs`.

### A check of a clip and its reel wrote the clip over the reel (2026-11-29)
- Wanted / got: one call that checks a changed clip and the reel it belongs to, `space.mjs check
  films/blind/clips/03_light.js films/blind/blind.json`; got "Wrote ... blind.json": the reel replaced by the
  clip's own JSON, with no word that a film stood there. The same five files in one call had checked as five
  films a minute before.
- Cause: exactly two words, a script and then a `.json`, are read as `check <film> [out.json]`.
- Now: a script and a `.json` film go in two calls, or with a third film beside them. Still missing: `check`
  refusing to write over a file that reads as a film or a reel.
- Where: `check` in `.claude/skills/space-scene/scripts/space.mjs`.

### A film made without looking: what told and what did not (2026-11-29)
- Wanted / got: `films/blind`, a reel written from tested setups and never looked at. The plan's timeline
  caught the one mistake it could (labels written inside a shot ended with the shot, before the shot they
  were for); the render printed no `Crowded:` line. Whether a frame shows its subject no tool says.
- Now: after the render, ffmpeg's `signalstats` over the mp4 gives the mean brightness of every second (a
  stretch at 16 is black where a picture was meant) and the largest step between two frames (a flash), and a
  `blend=all_mode=difference` of two seconds says whether what should move moved. Still missing: the same
  numbers from `preview` and `render` themselves, and words measured against the scene's own marks (a ray, the
  rings), which `Crowded:` does not see.
- Where: `films/blind/`; the mean brightness is `-vf fps=1,signalstats,metadata=print:key=lavfi.signalstats.YAVG`.

### The screen refused a worktree three times in one task (2026-11-29)
- Wanted / got: each new tracer on the operator's screen; `screen.mjs live` stopped with "is behind master"
  three times in one afternoon as other agents landed, each time a stash, a rebase, a pop and a build.
- Now: before each `live` call commit the work as a WIP commit, `git rebase master` and `pnpm build`, and
  fold the WIP into the task's commit when it lands; an ignored `_lab_` film stays where it is. A stash
  is shared by every worktree of the machine, so another agent's pop can take it. Still missing: `live`
  naming the commands it wants.
- Where: `scripts/screen.mjs live`.

### The film mode in chrome-devtools never made its player (2026-11-29)
- Wanted / got: a looping film played round and round in the film mode of the worktree's dev server; got a
  black stage with the transport at 0:00, a click on Play doing nothing, no canvas in the stage and no
  error, on master's code as well as the change's (`?film=waltz` the same).
- Cause: not found. The store said `status: 'ready'`, `waiting: false`; importing `film_session.ts` from
  `evaluate_script` and calling `openFilm` reached the store but no stage.
- Now: drive the engine itself: `evaluate_script` imports `/src/lib/film_live.ts`, makes the film with
  `loadFilm(name, text, [], null)` and plays it with `createLivePlayer(film, 1, report, problem, { loop })`,
  its canvas appended to the body, and reads `report`'s time and the rAF gaps. Still missing: why the mode's
  stage stays empty in that browser.
- Where: `startPlayer` and `attachStage` in `src/lib/film_session.ts`, `film_player.tsx`.

### Dropping a worktree whose dev server was started by hand (2026-11-28)
- Wanted / got: `node scripts/worktree.mjs drop <worktree>` to take a UI task's worktree away; got it half
  done: git no longer listed the worktree, but its folder stayed ("Device or resource busy") with the
  merged branch, and a second run stopped at "not a git repository".
- Cause: the worktree's dev server was `npx vite --port …` run by hand, not `scripts/screen.mjs live`, and
  `drop` stops only the server screen.mjs knows; stopping the background shell on Windows leaves its
  node child (vite) and esbuild running, holding the folder. The same left-over vite holds its port, so a
  restart on that port (`--strictPort`, after a Tailwind config change, 2026-11-29) fails with the port in use
  and the page goes on showing the old CSS.
- Now: start a worktree's dev server with `screen.mjs`, or before `drop` stop the node and esbuild
  processes whose command line names the worktree. Still missing: `drop` stopping any such process, and
  finishing on a worktree git has already forgotten (folder and branch left).
- Where: `drop` in `scripts/worktree.mjs`, `scripts/screen.mjs stop`.

### Checking the film mode on the dev server (2026-11-28)
- Wanted / got: the film playing on after an edit of `film_mode.tsx`; got a black stage with the transport
  still counting, which read as a bug of the change.
- Cause: Vite's hot reload remounts the stage, `attachStage` gives the player a new host, and the canvas of
  the film that was playing is gone with the old one.
- Now: reload the page after any edit of the film mode's files before judging the picture; a brief for an
  agent that checks the player on the dev server says so.
- Where: `src/components/film_mode.tsx`, `film_player.tsx`, `attachStage` in `src/lib/film_session.ts`.

### `space.mjs guide` in a fresh worktree (2026-11-28)
- Wanted / got: the film format from `space.mjs guide` in a new worktree; it stopped with "has no index.html".
- Cause: the guide is read from the built page, and a worktree has no `dist/` until `pnpm build`.
- Now: run `guide` from the main checkout, whose `dist/` exists. Still missing: a guide that reads the source.
- Where: `.claude/skills/space-scene/scripts/space.mjs`.

### A black screen I called fixed without opening it (2026-11-27)
- Wanted / got: the operator's screen to play a show picked from its history; I fixed dead addresses of
  removed worktrees and said so, and the operator still got a black screen.
- Cause: the show they picked was mine, from a live worktree whose Vite server had missed the store file a
  stash, a rebase and a pop rewrote; the page threw in a slider and React left it black. I had checked the
  addresses the server handed out, not the page.
- Now: `screen.mjs live` restarts the worktree's dev server each call. A fix to what the operator sees is
  checked by opening the page in a browser (chrome-devtools) and reading its console, not by its server's
  answers.
- Where: `scripts/screen.mjs`, `devServer`.

### A screen call piped into tail (2026-11-27)
- Wanted / got: stills drawn after the operator's screen showed the clip; `screen.mjs live ... | tail -1 &&
  space.mjs still ...` drew them although the screen had refused ("is behind master"), since the pipe's exit
  is tail's.
- Now: never pipe `screen.mjs live`; chain it bare with `&&`, or read its line before drawing. Done again on
  2026-12-08 (B5): `live ... | tail -2 && still ...` drew two stills while the screen refused a branch master
  had passed a minute before. Still missing: `live` and `still` sharing a check, so that a still drawn
  from a branch the screen refused says so.

### A clip that computes too long to have its lines read (2026-11-27)
- Wanted / got: the reel's lines read by `linesOfReel`; got "could not be read for its lines: Script execution
  timed out after 5000ms" for a clip whose script integrated the well's surface anew inside a bisection.
- Cause: `scripts/voice.mjs` runs each clip in a sandbox with 5 s to play; `space.mjs check` has no such
  limit, so the clip checked clean.
- Now: build a table once and look values up; time a clip's script with `linesOfReel` after adding sums to it.
- Where: `films/fourth_dimension_pop/clips/06_above.js` (`WALK`), `linesOfReel` in `scripts/voice.mjs`.

### A shape's width cannot follow a value (2026-11-27)
- Wanted / got: a body that thins as it stretches; "width takes a number, got 'w'".
- Now: a thick stroke whose `opacity` follows the value over a thin one. Still missing: `width` as a value.
- Where: the falling body in `films/fourth_dimension_pop/clips/10_more.js`.

### Reading a contact sheet's tiles as one frame (2026-11-27)
- Wanted / got: compare two stills stacked side by side; read the right tile's coordinates as the whole
  picture's and "saw" the camera jump. A reviewer reported a blocker in the pop film's clips 6 to 8: "<" and
  ">" kinks belonging to no spoke or ring at x 0.22 and 0.78 of the frame. No single frame has them.
- Cause: the tiles of a preview and of `review.mjs` sheets touch with no gap, so the spokes and long lines
  of one frame meet those of the frame above, below or beside it at the shared edge and read as one zigzag.
- Now: measure inside a tile, or render single stills (`space.mjs still`) when positions matter; a line that
  bends exactly on a tile's edge is two frames. Still missing: a dark gutter between the tiles of a preview
  sheet, which would end this misreading for reviewers too.

### Delegating a task with its own worktree (2026-11-27)
- A delegated task with worktree isolation fails when the parent thread's folder is not a git checkout:
  delegate to the project with shared isolation and have the child make its own worktree.
