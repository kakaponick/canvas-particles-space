# Making a film that reads

How a film is put together so a viewer sees what was meant; the format is `space_guide`'s, the laws are
knobs.md's, the words (tracer, gate, said, grown, vectors, radii) SKILL.md's. What only some films need is a
file of `craft/`:

| The film has | Its file |
|---|---|
| Captions, a title, words that explain (a formula, a number, a label that rides with a body) | [craft/words.md](craft/words.md) |
| A look built from a recipe: a long exposure, a rosette, a pull back over orders of magnitude, a body over a hole, a slowed blast | [craft/recipes.md](craft/recipes.md) |
| A law some film of `films/` already shows: that film's tested settings | [craft/start.md](craft/start.md) |
| Clocks, a timeline, a script that plays it forward, a long calm film | [craft/timeline.md](craft/timeline.md) |
| Shapes over the picture, a body's photograph, the Earth as a globe (its air, from an orbit with clouds and sea), the infographic look | [craft/shapes.md](craft/shapes.md) |
| A man-made thing in the frame (a probe, a clock, a telescope), still or turning: modelled and lit by Bob | [craft/props.md](craft/props.md) |
| The particle field in a shot: a look for each, flows, matter on the sheet | [craft/field.md](craft/field.md) |
| Several films in one video | [reels.md](reels.md) |
| Above 60 fps, for a fast display or slow motion | [high_frame_rates.md](high_frame_rates.md) |

## Start from the idea

The idea's five lines and each shot's job come before any knob (SKILL.md, "A film", step 1; the turn is
where what the viewer expects breaks). Only then write down, second by second, what the viewer should see,
each moment made by one or two knobs and given one thing that moves. A film that takes a single ability of
the scene to its end is the one people watch twice.

The devices this scene has, each a law it keeps rather than a trick laid over it:

- **Contrast.** Size against size in one frame (the Sun a dot in the middle of Sgr A*'s shadow), slow
  against fast, lit against dark: a comparison stands in one frame, round one point.
- **Things the viewer already knows.** A city, the Earth, the Moon's orbit, a spacecraft: a number becomes
  a size beside one of them. A body that is not a black hole is its photograph (craft/shapes.md).
- **A reveal by motion.** The camera, the zoom or the light uncovers the subject; a thing that comes into a
  pull back enters from outside the frame or grows from where it is, as its law says.
- **Rhythm.** Neighbouring shots differ in length and in how much moves; the zoom or the camera slows at
  every subject (a monotone curve through stops, `films/scale/clips/01_space.js`), and the climax follows
  its quietest moment. Give the climax a shot of its own, longer, with fewer words: a film whose every stop
  reads "name top right, sentence at the bottom" is a slideshow.
- **One ruler.** Whatever measures (a grid, a counter, a scale bar) is the scene's own and moves with it,
  so the viewer reads the scale untold.

The particles, the vectors, are in every one of those pictures: each shot says what they do, and a shot with
a sheet lays them on it (craft/field.md).

The colours come from the subject: the film's own marks (its axes, its measured gold) and what is really
there (starlight white with a little blue; a real nebula hydrogen red and oxygen teal over brown dust). The
sky starts as stars on black (`nebula` 0), and a nebula or a tinted `colorPalette` comes in when a shot
needs it, in the subject's colours. Violet, lilac and pink, the stock look of "space", read as generated and
are sent back: `films/fourth_dimension_pop/clips/02_ladder.js` keeps its field white and pale blue so its
coloured axes carry the picture.

Give every change time: a viewer needs about three seconds to take in a new picture, and a label stays as
long as it takes to read twice.

## How a film starts

- A film is the page's defaults plus its `settings`: put everything it depends on there.
- A film that opens on a star exploding sets the scene before it at its start (`blastBirth` 1,
  `blackHoleFormed`, `lensingFormed` and `ringFormed` 0, a dim `skyLight`, a warm-up of 0) and runs the
  clocks along tracks: `films/opening/opening.json`, the page's own opening, is that film whole, and
  knobs/supernova.md says what each part is. Its first frames are dark, so a still at second 0 is black.
- The blast happens where the hole stands, so a hole placed off-centre takes it along; `fieldAtHole` 1 has
  the field fly out of that place too.
- Change `seed` when one frame has an unlucky clump.
- A looping film (`"loop": true`, a meditation's) shows a steady field, said or grown (a ring of matter, a
  flow, the sheet's disc), seen by a still or a slowly breathing camera whose every track ends where it
  began: key a move out and back (`cameraZoom` 1, 1.25, 1 over the film). The blend dissolves only the
  particles, so it hides in a busy field and shows in a sparse one: give a few slow particles a longer
  blend. Each `loop:` note of the check names a seam that will show: key a track, speed or fade back to
  where it started, end every clock (`blast`, `ringing`) before the seam, set still what turns on the
  scene's own clock (`cameraFloat`, which sways unless set to 0, `cameraSpin`, a second hole, orbiting
  stars, a star system, the horizon grid, a neutron star, drifting clouds) or give `cameraSpin` the value the note names.
  Captions and shapes are drawn by the film's seconds: one still up at the end and not at 0 pops at the
  seam.

## Keyframes

- A track holds its first key's value before that key and its last after, so a value that stays put until
  second 10 needs a key at 10 as well as the one where it ends.
- The ease belongs to the key the value arrives at: `linear` for steady motion (a path of many short
  steps), `in` for something that accelerates (two holes closing), `hold` for a count and for the keys
  knobs/orbiting-stars.md says restart when they change. A star system's list switches at its key, whatever the ease:
  which changes cut and which repaint is knobs/star-system.md, "Along a film".
- A switch (`lensingEnabled`, `ringEnabled`, `ringFeedEnabled`) flips at its second; to fade, keyframe the
  number behind it (`lensingFormed`, `ringBrightness`, `ringFeed`).
- A curved path of the hole is many short `linear` keys on `blackHoleX` and `blackHoleY`, a frame apart, as a
  script's `drive` writes them: the hole stands at its keys, so keys further apart turn a corner at each, and a
  path that sets off or ends at speed jolts.

## The camera

The rules of zoom, pan and cut are knobs/camera.md, of its place and its moves knobs/three-d.md; this is how to use
them. The engine already shoots as an operator would (the keys' default ease, the hand-held sway
`cameraFloat`, the lean into swings `cameraBank`). What is left to the film:

- Move several axes together and overlap them: start the next move before the last lands (a `meanwhile`
  for one axis while another moves), the turn leading the travel by a beat.
- Write a long move as one path of back-to-back `to()` calls through poses; a wait between moves is a held
  shot, kept only where meant. `films/grs1915_free/grs1915_free.js` is a camera that never stops.
- Keep the subject a little off centre while the camera travels and let it settle as the move lands; a
  slight overshoot (`spring`) sells a whip.
- Approach by moving the camera (`cameraMoveIn`); `cameraZoom` is a longer lens. Into a well from
  `cameraPitch` -62, fly with `cameraMoveIn`, `cameraPitch` and `cameraLookPitch`: 15 radii in at pitch -42
  with the head up 12 framed its far wall.
- Push in on the particles, the ring, the orbits and the grids (at 4x the ring is still a hairline); frame a
  title and a blast's dust at zoom 1, since those two soften when magnified.
- Push slowly, a factor of two over five seconds or more: while the zoom changes the trails streak, and a
  fast push smears the field.
- At a high zoom keep the hole well inside the frame: where the lens reads from outside it a thin mirrored
  band can appear.
- A camera held on one hole of a pair (`cameraPair` at 1 or -1) turns with the orbit and streaks the whole
  field past: a tracking shot of a few seconds, or with a lower `trailIntensity`.
- Vertical frame: the hole a little above the middle (`blackHoleY` near 0.42), the lower third for
  captions.

## Sound

A film is silent unless the request names sound; then the audio file named last on `space.mjs
render`'s line lies under the picture from the first second, and that render stays in the film's `out/`: on
the site the film is silent all the same (`CLAUDE.md`, "Films").

## Checking before rendering

- Read the timeline a preview prints before its frames: the film as understood, a line for each thing in the
  order it happens, so a key at the wrong second shows at once. A film about to be previewed needs no
  `space_check` of its own.
- Preview at the seconds where something changes and one frame shortly after each. The film is ready to
  render when each frame shows what its timeline line says, where the shot's sentence puts it. A frame's
  label shows tenths of a second, so two frames either side of a cut can carry the same label; judge a
  caption in the top-left corner, under that label, with a still.
- Every `Crowded:` line is a defect a viewer sees (words on words, a stroke through words, words under a
  platform's interface or too faint over the picture), with its seconds: move the words (`anchor`, another
  place, one line instead of two) until a preview of those seconds prints none. A preview measures the
  frames it draws, so ask for the seconds where words and shapes arrive and move; the render measures every
  frame.
- A still shows no pace. The render's `Picture:` lines read it off every frame, shot by shot: `rushes at` and
  `stops at` name the seconds, `light jumps` a flash, `black` and `stands still` a stretch that says nothing. Each is a
  defect until the film's idea asks for it: key the move again and render again. "The descent jerks" (a camera on its
  way into the hole) is told by a check already. The pace is the whole picture's (its slide, zoom and turn): a crowd of
  particles that goes every way at once has next to none.
- Two previews of one film on one pod are the same bytes (cards differ); a code change that breaks that gave
  the scene a clock or `Math.random`.
- Read the storyboard as a comic strip, as a viewer would.
- Look often: a preview plays the film up to the last second asked and encodes nothing.
- Send a set of films through each step in one call (`check a.js b.js c.js`, `preview a.js a.jpg - b.js
  b.jpg -`, `render a.js a.mp4 high b.js b.mp4 high`): one browser for the line. Each `-` there is a seconds
  list left to the film, no mark between jobs (`preview a.js a.jpg 1,2 b.js b.jpg 3,4`). Read a drawing
  call's output whole. After a fix, preview again only the films and seconds that changed.
- A look matched to a reference is judged with a still beside the reference, fixing what differs; to a photograph,
  by `scripts/photo_match.mjs`, its header read first; a
  reviewer's note on looks is taken when it moves the still toward the reference.
- In a cloud session with no package registry (elsewhere a pod builds the page, `dist/` or none), a change
  to `films/` alone is checked by `node --check` on the clip, `node scripts/films.mjs check`, and the clip
  run under stubbed film globals, its shapes drawn at chosen seconds; the engine's preview waits for a
  machine with the store.
- Once the previews are right, commit the film and render in the foreground (CLAUDE.md, "Wait by the
  tool"), the checkout left as it is while it says `waiting for a place`. A render longer than a call goes
  by `node scripts/pod.mjs run --detach`: finish the rest once it has its place, and hear it out by
  `pod.mjs wait`. Report the one render with its size; another quality, a lighter copy or another version is
  made on the user's word. Stop a render made stale by a new request at once, before thinking the new work
  through, by `pod.mjs stop <job>`: a killed call leaves it running there. On Windows a render fails to
  replace an mp4 a player still has open.

## The poster

A film to be published is planned from its poster, drawn with `still` before the timeline is written:
[poster.md](poster.md).
