# The timeline: time, clocks and scripts

## The timeline: time and clocks

A film is a timeline of settings, and each ability of the scene is a setting on it: a glide is a track,
there-or-not is a switch or a setting at 0, what happens over time is a clock (knobs/supernova.md, ringdown.md, title.md),
and the pace of the scene's own time is `speed`. The plan comes back as a timeline (films.md, "Checking before rendering").

Time:

- Speed is scene seconds in a film second. Every second written in a film stays a second of the film:
  keys, captions, a clock's track. Only the field slows.
- Slow motion is real: at 0.1 the scene takes ten times finer steps, so trails and orbits stay smooth.
  Ease into it and out of it over half a second; a cut in speed reads as a glitch.
- At 0 the scene is one still picture. The camera can still move over it, magnifying rather than
  redrawing, so a long push-in on a still frame softens; hold the still short or keep the zoom below 2.

There or not (a switch cuts; a fade is the number behind it, films.md, "Keyframes"):

- With the pull at 0 (`gravityStrength`) the particles fly straight through the black hole's place; the
  dark gap around it fills in over a few seconds. A hole at `blackHoleFormed` 0 leaves that gap as well.
- Like any track, a switch holds its first key's value before that key.

Clocks:

- A clock is a number of seconds a track moves: `blast` (a star exploding at the hole), `ringing` (the
  horizon struck), and beside them `title` and `titleLeave`, the shares a title has arrived and left by.
  At a second a second it plays as it happens; slower is slow motion, a track that runs down plays it
  backwards, a hold key back to 0 ends it. A preview's still at any second shows that second's frame.
- Give a clock the seconds its light lasts (about 25 for a blast at the defaults, the wave's crossing for
  a ringdown): stopped sooner it stands where it stopped, a faint glow or an oval held still.
- What a clock shows is its settings (knobs.md): a stronger wave is `ringdownAmplitude`, a part left out
  is its strength at 0. A wave shows on the sheet alone (`gridWaveLift`): it moves no picture across its
  way, so the sky, the lensed grid and the particles do not show it.
- A blast and a ringdown happen at the black hole, wherever tracks have moved it.
- Two things at once are two tracks; the same clock cannot run twice at once, so a second blast starts
  where the first has ended or been set back to 0.

## Writing a film as a script

The language is the guide's "A film as a script"; this is how to use it.

A film is a script once it has more than a few things on its timeline, something in it repeats, something
follows a path, or its lengths are still changing: a shot made a second longer moves everything after it
by itself.

- Cut the film into shots, in the order they play, and name each by what the viewer sees. A shot is one
  picture: if its one frame on the storyboard does not say what the shot is for, the shot is two shots or
  none.
- A part used twice is a function with what changes as its arguments; a rhythm is a loop:
  `const beat = 60 / 96; for (...) { ringdown(beat); wait(beat) }`.
- `drive` is for a path no ease draws: a circle, a pulse, numbers from data. Begin it where the value
  already is (grow the radius from 0), so its first frame continues the last. It writes 60 keys a second,
  so keep it to the seconds that need it and use `to` with an ease wherever a curve will do.
- `'spring'` runs about an eighth past its target before it settles. A value near the end of its range is
  held at the end, and the check says so; move such a value with `'out'`.
- `blast`, `ringdown` and `title` take no time: they lay their tracks at the current second and the script
  goes on beside them. With no seconds a clock runs to the film's end; with seconds the film is at least
  that long.
- One script, several films: the runner takes `input` as `--input words.json`, the tools as `input`.
- Sound: `space_check` lists the seconds the script marked (`mark`, and the start of every shot). A
  soundtrack is laid on those seconds; a narration goes the other way, the length of each spoken line
  given as `input` and the shot waiting that long.
- Text to be read is held by the script, not by the voice. A sentence spoken over two dated notes left
  them 3 s on screen once a faster voice said it: the sentence that follows became a line of its own, said
  when the notes had been up for as long as they take to read (`films/fourth_dimension/clips/04_experiment.js`, its
  last shot). A caption whose seconds come out of two spoken words is checked for the short case, and
  dropped under about 1.2 s, where it is a flash.
- Inside an `at` block `to` moves that block's clock: work out a caption's seconds after the `to`.
- A film of a set length is counted by the script: `to` and `drive` move time as `wait` does,
  `meanwhile` does not. The last shot waits for what is left, `wait(60 - 3 - now())` before a closing
  `to({ fade: 1 }, 3)`, and the film is 60 s however the shots before it change.
- `fade` is the first and the last second of most films: `set({ fade: 1 })`, then `to({ fade: 0 }, 2)`.
  Captions stay above it, so a line on black is a caption while the fade is 1. A title is part of the
  picture and goes dark with it.
- The script is the film: keep the `.js` in `films/`. The JSON it comes to (`space.mjs check film.js
  out.json`) is for reading what a script did, key by key.

## A long calm film: a meditation

A film to breathe with runs minutes, up to an hour, and nothing in it may startle. `films/breath/breath.js`
is the one to start from: a ring of matter whose camera moves in a little on the in-breath, two rounds of
4-7-8 named in words, then the hole keeping the rhythm alone.

- **The breath under the whole film.** One `breathe()` near the top, before any shot: a value or two swing
  with it to the film's end as one repeating track, so an hour costs a few keys. Breathe what the eye reads
  as the frame swelling: `cameraZoom` 1 to 1.12 swells a ring of matter and its streaks visibly, while
  `ringBrightness` 1 to 1.6 alone is hardly seen behind it. 4-7-8 is in 4, hold 7, out 8, rest 0: 19 s a
  round. Cut the film into whole rounds (`wait(n * round)`, a fade over a round), so a word always lands on
  its part of the breath.
- **Words only to start.** Name the parts for two rounds (вдох, задержка, выдох), low on the frame, with a
  fade of a second and a light `plate`: a ring's streaks run through a bare caption. Then leave the words
  out; the longest stretch is the one without any.
- **A voice that guides.** A practice is said as it is done: a silence of more than about 2.5 s holds
  something new in the frame (a breath of 10.5 s with no voice and only its motion read as a dead pause). A
  narration inspired by a source is a new text in the source's manner (its structure, its register, its kind
  of sentence) with none of its sentences, shown to the operator before any rent.
- **Slow moves.** A move under a breath lasts minutes (`meanwhile(() => { to({ cameraYaw: 70 }, 300) })`), on
  another value than the breath's: a value that breathes takes no other move after its breath.
- **What calm forbids.** `"calm": true` in `film()` makes the plan note each startle with its second: a
  clock above 0 (`blast`, `star`, `ringing`: a star exploding, a shadow that wobbles; a title is calm), a
  step of the light or of `fade` (a hold key, or a change within a
  frame), and a camera cut. A check of a calm film prints no `calm:` line.
- **Check a long film without drawing all of it**: `space.mjs check` reads an hour in about 2 s, and a
  preview steps every frame before the last one asked, about 26 s to reach the end of an hour at 30 fps.
