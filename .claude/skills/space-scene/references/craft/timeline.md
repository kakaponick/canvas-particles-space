# The timeline: time, clocks and scripts

## Time and clocks

A film is a timeline of settings: a glide is a track, there-or-not is a switch or a setting at 0, what
happens over time is a clock (knobs/supernova.md, ringdown.md, title.md), and the scene's own pace is
`speed` (FILM_GUIDE gives each).

- Slow motion is real: at 0.1 the scene takes ten times finer steps, so trails and orbits stay smooth. Ease
  into it and out over half a second; a cut in speed reads as a glitch.
- At 0 the scene is one still picture, which the camera magnifies rather than redraws: hold such a still
  short or keep the zoom below 2.
- With the pull at 0 (`gravityStrength`) the particles fly straight through the hole's place, and the dark
  gap round it fills in over a few seconds; a hole at `blackHoleFormed` 0 leaves that gap as well.
- A clock's track plays it at a second a second, slower as slow motion, backwards as it runs down, and a
  hold key back to 0 ends it. Give it the seconds its light lasts (about 25 for a blast at the defaults,
  the wave's crossing for a ringdown): stopped sooner, it stands where it stopped, a faint glow or an oval
  held still.
- What a clock shows is its settings: a stronger wave is `ringdownAmplitude`, a part left out is its
  strength at 0. A wave shows on the sheet (`gridWaveLift`) and on matter riding it (`gridRide`,
  `gridRideWave`) alone.
- A blast and a ringdown happen at the black hole, wherever tracks have moved it.
- One clock runs once at a time: a second blast starts where the first has ended or been set back to 0.

## Writing a film as a script

The language is SCRIPT_GUIDE's ("A film as a script" in `space_guide`); this is how to use it. A film is a
script once it has more than a few things on its timeline, something repeats or follows a path, or its
lengths are still changing: a shot made a second longer moves everything after it.

- Cut the film into shots in the order they play, each named by what the viewer sees. A shot is one
  picture: a shot whose storyboard frame does not say what it is for is two shots, or none.
- A part used twice is a function with what changes as its arguments; a rhythm is a loop:
  `const beat = 60 / 96; for (...) { ringdown(beat); wait(beat) }`.
- `drive` is for a path no ease draws, gone once (an arc, numbers from data). Begin it where the value
  already is (grow a radius from 0), so its first frame continues the last. It writes 60 keys a second:
  keep it to the seconds that need it and use `to` with an ease wherever a curve will do.
- `loop` is for what goes round and round: a camera's flight by formulas (knobs/three-d.md, "The camera flown by
  formulas"), for so many rounds or to the film's end. Begun after second 0 it goes to the formula's first
  value at once, a cut the check names: write one that is `from` at u = 0 (`sin(turn)`, not
  `cos(turn)`), or bring the value there first with `to` (to -3 before `path(-3, 4, 0, 6)`).
- `'spring'` runs about an eighth past its target before it settles, so a value near its range's end is
  held at the end (the check says so): move such a value with `'out'`.
- A shot, a word or a cut that answers what the bodies do hangs on it: `wait('torn')`, `at('merger', 0.5, ...)`
  (SCRIPT_GUIDE), never on a second read off a preview, which the next change of an orbit or of a law leaves behind:
  `films/flyby/flyby.js` waits so for its star's tear, which its written seconds had told 4.5 s late.
- Sound: `space_check` lists the seconds the script marked (`mark`, and every shot's start), which a
  soundtrack is laid on; a narration goes the other way, each spoken line's length given as `input` and the
  shot waiting that long.
- Text to be read is timed by the script, not by the voice. A sentence spoken over two dated notes left them
  3 s on screen once a faster voice said it: the next sentence became a line of its own, said when the notes
  had been up as long as they take to read (`films/fourth_dimension/clips/04_experiment.js`, its last
  shot). Check a caption whose seconds come from two spoken words for the short case, and drop it under
  about 1.2 s, where it is a flash.
- Work out a caption's seconds inside an `at` block after its `to`, which moves that block's clock.
- A film of a set length is counted by the script: the last shot waits for what is left, `wait(60 - 3 -
  now())` before a closing `to({ fade: 1 }, 3)`, and the film is 60 s however the shots before it change.
- `fade` opens and closes most films: `set({ fade: 1 })`, then `to({ fade: 0 }, 2)`. A line on black is a
  caption while the fade is 1; a title is part of the picture and goes dark with it.
- The `.js` is the film and is kept in `films/`; the JSON it comes to (`space.mjs check film.js out.json`)
  is for reading what a script did, key by key.

## A long calm film: a meditation

A film to breathe with runs minutes, up to an hour, and nothing in it startles. Start from
`films/breath/breath.js`: a ring of matter whose camera moves in a little on the in-breath, two rounds of
4-7-8 named in words, then the hole keeping the rhythm alone.

- **The breath under the whole film.** One `breathe()` near the top, before any shot: a value or two swing
  with it to the film's end as one repeating track, so an hour costs a few keys. Breathe what the eye reads
  as the frame swelling: `cameraZoom` 1 to 1.12 swells a ring of matter visibly, where `ringBrightness` 1 to
  1.6 alone is hardly seen. 4-7-8 is in 4, hold 7, out 8, rest 0: 19 s a round. Cut the film into whole
  rounds (`wait(n * round)`, a fade over a round), so a word always lands on its part of the breath.
- **Words only to start.** Name the parts for two rounds (вдох, задержка, выдох), low on the frame, a fade of
  a second and a light `plate` (a ring's streaks run through a bare caption); then the longest stretch is
  the one without words.
- **A voice that guides.** A practice is said as it is done: a silence of more than about 2.5 s holds
  something new in the frame (a breath of 10.5 s with only its motion read as a dead pause). A narration
  inspired by a source is a new text in the source's manner (its structure, register, kind of sentence)
  with none of its sentences, shown to the operator before any rent.
- **Slow moves.** A move under a breath lasts minutes (`meanwhile(() => { to({ cameraYaw: 70 }, 300) })`),
  on another value than the breath's, which takes no other move after its breath.
- **Calm.** `"calm": true` in `film()` has the plan note each startle with its second (FILM_GUIDE lists
  them); done when a check of the film prints no `calm:` line.
- **Check a long film without drawing all of it**: `space.mjs check` reads an hour in about 2 s, and a
  preview steps every frame before the last one asked, about 26 s to reach the end of an hour at 30 fps.
