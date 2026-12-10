# Making a film that reads

The craft of a film: how it is put together so that a viewer sees what was meant. Read this file before a film
longer than one shot; the format is `space_guide`'s, the laws are knobs.md's, and the words tracer, gate, said
and grown, vectors and radii are SKILL.md's. What only some films need is a file of `craft/` beside it:

| The film has | Its file |
|---|---|
| Captions, a title, words that explain (a formula, a number, a label that rides with a body) | [craft/words.md](craft/words.md) |
| A look built from a recipe: a ring, a rosette, a pull back over orders of magnitude, a body over a hole | [craft/recipes.md](craft/recipes.md) |
| A law some film of `films/` already shows: that film's tested settings | [craft/start.md](craft/start.md) |
| Clocks, a timeline, a script that plays it forward, a long calm film | [craft/timeline.md](craft/timeline.md) |
| Shapes over the picture, a body's photograph, the infographic look | [craft/shapes.md](craft/shapes.md) |
| The particle field in a shot: a look for each, flows, matter on the sheet | [craft/field.md](craft/field.md) |

## Start from the idea

Before a knob, write the film's idea in five lines at the head of its file: the one image the viewer
keeps; the question the film opens; the turn, where what the viewer expects breaks; the climax; the
ending. Then give each shot its job: what the viewer learns or feels there, its one subject, and how its
pace differs from the shots beside it. Only then write down, second by second, what the viewer should see,
and give each moment the one or two knobs that make it, from knobs.md. A film built on a single ability of
the scene, taken to its end, is the one people watch twice; give each moment one thing that moves.

The devices this scene has, each a law it keeps rather than a trick laid over it:

- **Contrast.** Size against size in one frame (the Sun a dot in the middle of Sgr A*'s shadow), slow
  against fast, a lit thing against the dark. A comparison stands in one frame and round one point, never
  in two shots the viewer has to hold in mind.
- **Things the viewer already knows.** A city, the Earth, the Moon's orbit, a spacecraft: a number becomes a
  size only beside one of them. A body that is not a black hole is its photograph (craft/shapes.md).
- **A reveal by motion.** The camera, the zoom or the light uncovers the subject; nothing pops in. A thing
  that comes into a pull back enters from outside the frame or grows from where it is, as its law says.
- **Rhythm.** Neighbouring shots differ in length and in how much moves; the zoom or the camera slows at
  every subject (a monotone curve through stops, `films/scale/clips/01_space.js`), and the climax is set up by its
  quietest moment just before it. A film whose every stop reads "name top right, sentence at the bottom"
  is a slideshow: give the climax a shot of its own, longer, with fewer words.
- **One ruler.** Whatever measures (a grid, a counter, a scale bar) is the scene's own and moves with the
  scene, so the viewer reads the scale without being told it.

The particles, the vectors, are in every one of those pictures: each shot says what they do, and a shot
with a sheet lays them on it (craft/field.md).

The colours come from the subject: the film's own marks (its axes, its measured gold, its W) and what is
really there (starlight is white with a little blue; a real nebula glows hydrogen red and oxygen teal over
brown dust). The sky starts as stars on black, `nebula` 0 as the scene leaves it, and a nebula or a tinted
`colorPalette` comes in only when a shot needs it, in colours the subject gives. Violet, lilac and pink, the
stock look of "space", read as generated and are sent back: `films/fourth_dimension_pop/clips/02_ladder.js` keeps
its field in white and pale blue so its coloured axes carry the picture.

A film made for YouTube starts one step earlier, with its poster: "The poster", below.

Give every change time: a viewer needs about three seconds to take in a new picture, and a label stays as
long as it takes to read twice.

## How a film starts

- A film is the page's defaults plus its `settings`: put everything it depends on there.
- A film opens on the running scene, after a `warmup` (2 s unless set): 0 for a said look, 8 to 10 for
  most grown ones (SKILL.md, "said / grown").
- A film that opens on a star exploding sets the scene before it at its start (`blastBirth` 1,
  `blackHoleFormed`, `lensingFormed` and `ringFormed` 0, a dim `skyLight`, a warm-up of 0) and runs the
  clocks along tracks: `films/opening/opening.json`, the page's own opening, is that film whole, and
  knobs/supernova.md says what each part is. Its first frames are dark with the star, so a still at
  second 0 is black.
- The blast happens where the hole stands: a black hole placed off-centre takes the explosion with it, and
  `fieldAtHole` 1 has the field fly out of that place too.
- `seed` picks the field of stars and particles. Change it when one frame has an unlucky clump.
- `"loop": true` makes a film to play round and round, a meditation's: its last
  frame runs into its first. What loops well is a steady field, said or grown (a ring of matter, a flow, the
  sheet's disc), seen by a still or a slowly breathing camera whose every track ends where it began: key a
  move out and back (`cameraZoom` 1, 1.25, 1 over the film), never a one-way drift. The blend (2 s, or the
  number given) dissolves only the particles, so it hides in a busy field and shows in a sparse one: a
  longer blend for a few slow particles. Each `loop:` note of the check names a seam that will show: a track,
  speed or fade that ends elsewhere is a jump, so key it back; what turns on the scene's own clock
  (`cameraFloat`, which is 0.3 unless set and sways only in 3D, `cameraSpin`, a second hole, orbiting stars,
  the horizon grid, a neutron star, drifting clouds) shows twice through the blend, so set it still, or give
  `cameraSpin` the value the note names, which comes round in one film; a clock (`blast`, `ringing`) is a track like any other, so one
  still running at the end jumps back at the seam.
  Captions and shapes are drawn by the film's seconds: one still up at the end and not at 0 pops at the seam.
  The film mode starts a looping film with its loop on; in a reel it plays once, except in a reel of that one
  clip shown whole (a narrated loop, its voice in the clip's `input`), which goes round as the film does.

## Keyframes

- A track holds its first value before its first key and its last value after its last, so a value that
  stays put until second 10 needs a key at 10 as well as the one at its end.
- The ease belongs to the key the value arrives at. `linear` for steady motion (a path of many short
  steps), `in` for something that accelerates (two holes closing), `hold` for a count and for the keys
  knobs/orbiting-stars.md says restart when they change.
- A switch (`lensingEnabled`, `ringEnabled`, `ringFeedEnabled`, `threeD`) flips at its second. To fade,
  keyframe the number behind it (`lensingFormed`, `ringBrightness`, `ringFeed`). `threeD` cuts the camera
  from rest to its place in 3D, or back; key the camera to 0 round the switch to swing instead (knobs/three-d.md).
- A curved path of the hole is many short `linear` keys on `blackHoleX` and `blackHoleY`, a few tenths of
  a second apart, generated by a script and pasted in.

## The camera

The rules of zoom, pan and cut are knobs/camera.md, and of the 3D camera knobs/three-d.md; this is how to use them.

- The engine already shoots as a camera operator would: the keys' default ease, the hand-held sway
  (`cameraFloat`) and the lean into swings (`cameraBank`), knobs/three-d.md. What is left to the film:
  - Move several axes together and overlap them: start the next move before the last has landed (a
    `meanwhile` for one axis while another moves), and let the turn lead the travel by a beat.
  - Write a long move as one path of back-to-back `to()` calls through poses, not as moves with waits
    between them; a wait is a held shot, and it is meant.
  - Keep the subject a little off centre while the camera travels and let it settle in the frame as the
    move lands; a slight overshoot and settle (`spring`) sells a whip.
  - Approach by moving the camera (`cameraMoveIn`, in 3D), not by `cameraZoom`: a zoom is a longer lens.
    A clip with 3D off that flies goes to 3D first (`threeD`, `cameraYaw` 0, `cameraPitch` -62 sees the
    sheet as `gridTilt` 62 does with 3D off), then flies with `cameraMoveIn`, `cameraPitch` and
    `cameraLookPitch`: 15 radii in at pitch -42 with the head up 12 framed a well's far wall.
    `films/grs1915_free/grs1915_free.js` is a camera that never stops.

- Push in on the particles, the ring, the orbits and the grids (at 4x the ring is still a hairline); frame
  a title and a blast's dust at zoom 1, since those two soften when magnified.
- A slow push, a factor of two over five seconds or more, looks deliberate: while the zoom changes, the
  trails streak like a moving camera's, and a fast push smears the field.
- At a high zoom keep the hole well inside the frame: where the lens reads from outside the frame a thin
  mirrored band can appear.
- A camera held on one hole of a pair (`cameraPair` at 1 or -1) turns with the orbit, so the whole field
  streaks past it: a tracking shot. Keep it to a few seconds, or lower `trailIntensity` for it.
- Vertical frame: put the hole a little above the middle (`blackHoleY` near 0.42) and leave the lower third
  for captions.

## Sound

A film is silent; lay sound under it when the request names sound. `space_render` then takes an audio file
and lays it under the picture from the first second.

## Checking before rendering

- Read the timeline under the preview (or the page's check) before the frames: it is the film as it was
  understood, a line for each thing that happens in the order it happens, so a key at the wrong second
  shows there at once. craft/timeline.md says what goes on it.
- Preview at the seconds where something changes, and one frame shortly after each; an even spread misses
  the moment that went wrong. The film is ready to render when each of those frames shows what its line
  of the timeline says, where the shot's sentence puts it. The label on a frame shows tenths of a second,
  so two frames on either side of a cut can carry the same label.
- A preview writes each frame's second, and in a storyboard the shot's name, in a strip along its top
  edge; that label is the preview's only, and a still (`still`) and the render carry none. Judge a caption
  in the top-left corner with a still.
- Read the `Crowded:` lines under a preview or a render: the drawing measured them on the frames it drew,
  two captions on one another, a shape's stroke through a caption, a caption under a platform's interface
  (`platforms`) or one too faint over the picture under it, each with the seconds it was seen; a reel
  names the clip and gives the reel's seconds.
  Every one is a defect a viewer sees; move the words (`anchor`, another place, one line instead of two)
  until a preview of those seconds prints none. A preview measures only the frames it draws, so ask for the
  seconds where words and shapes arrive and move; the render measures every frame.
- Two previews of one film are the same picture byte for byte. If a change to the code breaks that, the
  scene has picked up a clock or `Math.random`.
- `space_check` (or `window.space.film.check(film)` on a page with `?agent`) is the plan alone, with no
  drawing: the timeline it understood, every value it moved into range and every mistake at once. A preview
  prints the same timeline, so a film about to be previewed goes straight to the preview.
- The storyboard (a preview with no seconds) takes each shot's frame from its middle: read it as a viewer
  would read a comic strip.
- A preview plays the film from its start to the last second asked for and encodes nothing, about a
  second and a half for 40 seconds of film, so look often. The answer of a render names the encoder that
  made the file.
- The script starts a browser of its own, about a second a call, and several jobs on one line share
  it: five checks one call each took 6 s, the same five on one line 1.2 s. A call that draws stands in a
  queue with the other agents' drawings and measurements, and says so when the wait begins (`waiting for
  ...`) and when it ends (`the turn came after ...`): read a call's output whole. So a set of films goes through
  each step in one call: `check a.js b.js c.js`, `preview a.js a.jpg - b.js b.jpg -`, `render a.js a.mp4
  high b.js b.mp4 high`. One line holds one command word and its groups of arguments repeated: two
  commands, or two stills, are two calls. After a fix, preview again only the films that changed, at the seconds that
  changed.
- A look matched to a reference is judged with a still and the reference side by side, fixing what differs;
  a reviewer's note on looks is taken only when it moves the still toward the reference (reviewers judging
  tiles drift from round to round).
- With no `dist/` (a cloud session with no package registry), a change to `films/` alone is still checked:
  `node --check` on the clip, `node scripts/films.mjs check`, and the clip run under stubbed film globals,
  its shapes drawn at chosen seconds; the engine's preview waits for a machine with the store.
- A render needs nothing after it but the mp4. Once the previews are right, start it in the background and
  commit the films and finish the rest while it runs.
- The one render is reported with its size. Another quality, a lighter copy or another version is made on
  the user's word. A render made stale by a new request is stopped at once,
  before the new work is thought through.
- A project film is a folder of `films/` (`films/README.md` holds the layout): `node scripts/films.mjs new
  <film> --kind film --title "<title>" --about "<one line>" --model <your model id> --agent "<harness>" --did
  "<what>"` makes it and its `meta.json`, the film goes in as `films/<film>/<film>.js`, and the mp4, the
  audio and the posters' jpg go to `films/<film>/out/`, out of git. Whoever changes a film later adds a line
  to its record in the same commit: `node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did
  "<what>"`. On Windows a render fails to replace an mp4 that a player still has open.

## High frame rates

Above 60 fps, for a fast display or slow motion: [high_frame_rates.md](high_frame_rates.md).

## A reel: several films in one video

Several films, or stretches of them, cut, faded or dissolved into one video: [reels.md](reels.md).

## The poster: a YouTube thumbnail planned with the film

A film to be published is planned from its poster, drawn with `still` before the timeline is written:
[poster.md](poster.md).
