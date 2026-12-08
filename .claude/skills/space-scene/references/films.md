# Making a film that reads

The format is in `space_guide`, the script language in its "A film as a script", the laws in knobs.md;
this file is the craft: how a film is put together so that a viewer sees what was meant. The words
tracer, gate, said and grown, vectors and radii are SKILL.md's.

## Contents

1. Start from the idea
2. How a film starts
3. Keyframes
4. The camera
5. Captions and titles
6. Sound
7. Checking before rendering
8. High frame rates
9. Recipes, with their causes
10. Films to start from
11. The timeline: time and clocks
12. Writing a film as a script
13. Text that explains
14. Shapes over the picture
15. A reel: several films in one video
16. The particle field: a look for every shot
17. The poster: a YouTube thumbnail planned with the film
18. A long calm film: a meditation

## 1. Start from the idea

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
  size only beside one of them. A body that is not a black hole is its photograph (section 14).
- **A reveal by motion.** The camera, the zoom or the light uncovers the subject; nothing pops in. A thing
  that comes into a pull back enters from outside the frame or grows from where it is, as its law says.
- **Rhythm.** Neighbouring shots differ in length and in how much moves; the zoom or the camera slows at
  every subject (a monotone curve through stops, `films/scale/clips/01_space.js`), and the climax is set up by its
  quietest moment just before it. A film whose every stop reads "name top right, sentence at the bottom"
  is a slideshow: give the climax a shot of its own, longer, with fewer words.
- **One ruler.** Whatever measures (a grid, a counter, a scale bar) is the scene's own and moves with the
  scene, so the viewer reads the scale without being told it.

The particles, the vectors, are in every one of those pictures: each shot says what they do, and a shot
with a sheet lays them on it (section 16).

The colours come from the subject: the film's own marks (its axes, its measured gold, its W) and what is
really there (starlight is white with a little blue; a real nebula glows hydrogen red and oxygen teal over
brown dust). The sky starts as stars on black, `nebula` 0 as the scene leaves it, and a nebula or a tinted
`colorPalette` comes in only when a shot needs it, in colours the subject gives. Violet, lilac and pink, the
stock look of "space", read as generated and are sent back: `films/fourth_dimension_pop/clips/02_ladder.js` keeps
its field in white and pale blue so its coloured axes carry the picture.

A film made for YouTube starts one step earlier, with its poster: section 17.

Give every change time: a viewer needs about three seconds to take in a new picture, and a label stays as
long as it takes to read twice.

## 2. How a film starts

- A film is the page's defaults plus its `settings`: put everything it depends on there.
- A film opens on the running scene, after a `warmup` (2 s unless set): 0 for a said look, 8 to 10 for
  most grown ones (SKILL.md, "said / grown").
- A film that opens on a star exploding sets the scene before it at its start (`blastBirth` 1,
  `blackHoleFormed`, `lensingFormed` and `ringFormed` 0, a dim `skyLight`, a warm-up of 0) and runs the
  clocks along tracks: `films/opening/opening.json`, the page's own opening, is that film whole, and
  knobs.md section 13 says what each part is. Its first frames are dark with the star, so a still at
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

## 3. Keyframes

- A track holds its first value before its first key and its last value after its last, so a value that
  stays put until second 10 needs a key at 10 as well as the one at its end.
- The ease belongs to the key the value arrives at. `linear` for steady motion (a path of many short
  steps), `in` for something that accelerates (two holes closing), `hold` for a count and for the keys
  knobs.md says restart when they change (the orbits, section 7).
- A switch (`lensingEnabled`, `ringEnabled`, `ringFeedEnabled`, `threeD`) flips at its second. To fade,
  keyframe the number behind it (`lensingRadius`, `ringBrightness`, `ringFeed`). `threeD` cuts the camera
  from rest to its place in 3D, or back; key the camera to 0 round the switch to swing instead (knobs.md
  section 11).
- A curved path of the hole is many short `linear` keys on `blackHoleX` and `blackHoleY`, a few tenths of
  a second apart, generated by a script and pasted in.


## 4. The camera

The rules of zoom, pan and cut are knobs.md section 11; this is how to use them.

- The engine already shoots as a camera operator would: the keys' default ease, the hand-held sway
  (`cameraFloat`) and the lean into swings (`cameraBank`), knobs.md section 11. What is left to the film:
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
- A zoom below 1, a tunnel or kaleidoscope of mirror images, is a figure of its own (an ending that falls away, a beat
  before a push-in), with the hole in the middle.
- A camera held on one hole of a pair (`cameraPair` at 1 or -1) turns with the orbit, so the whole field
  streaks past it: a tracking shot. Keep it to a few seconds, or lower `trailIntensity` for it.
- Vertical frame: put the hole a little above the middle (`blackHoleY` near 0.42) and leave the lower third
  for captions.

## 5. Captions and titles

- Captions are in the language of the request. They are drawn over the finished frame, so they stay sharp
  at any zoom.
- `hole`, `einstein` and `companion` point a line at the thing itself and follow it; `angle` turns the line
  so two labels keep apart. Use them to name what is on screen, and plain `bottom` captions to say what
  is happening.
- One caption at a time in one place, with a gap of half a second between two in the same place.
- In a vertical frame a label pointing sideways is pushed back from the edge; point it from above or
  below (`angle` 90 or 270).
- A caption the request did not ask for is named in the reply, with how to drop it.
- A long caption is broken at its spaces to fit the frame; its letters shrink only when one word is
  wider than the frame. Write a line break yourself (`\n`) where the break carries meaning.
- Russian and other Cyrillic text in `orbitron` or `geistMono`, which lack those letters, is drawn in
  `unbounded`; the plan says so in a note. Greek, mathematics and the signs of the sky are held by faces
  that stand behind every bundled one, so they are the same letters everywhere. Letters no bundled face
  holds (Chinese, emoji) are drawn in the machine's own face, which differs between machines: the note
  names them.
- What a caption's text can say beyond plain words is section 13.
- A narrated film shows its narration as subtitles: most viewers of a vertical reel watch without sound.
  They come from the voice by themselves: `voice.mjs speak` writes every word's seconds into the clips'
  input, and each `say:<line>` mark turns into that line's subtitles (the film-voice skill). A film with no
  voice yet speaks with `speak(text, seconds)`, its words spread by their letters, which shows where the
  subtitles will stand. Their look is `subtitles` (in `film()` or the reel): the word being said in the accent
  colour by default, `"emphasis": "box"` or `"grow"` for a reel that should hold the eye, `"uppercase"` for a
  loud one; `false` draws none, when the film's own captions carry every phrase.
- A vertical film for the platforms names them: `"platforms": "all"` (or `reels`, `tiktok`, `shorts`, in the
  film or the reel). Their header, buttons and the post's caption lie over the frame; the subtitles stand
  above that caption and inside the buttons, and every other caption under them is a `Crowded:` line.
  Keep a film's own captions out of the subtitles' band (by default just above the platforms' caption, about
  0.65 to 0.72 of the height): two blocks there are a `Crowded:` line too, and the cure is to move one, or
  `subtitles.at` above the captions. A square or wide frame stands between bars on the platforms, so their
  captions fall under it or on its last edge, and its subtitles stand where its shape puts them (the bottom
  band of a wide one), clear of the buttons beside it.
- A title is the scene's own, lensed by the hole and lit like everything behind it (knobs.md section 15):
  its words are `titleText` (a new line is `\n`), its face `titleFont`. The guide's recipe "A chapter
  title" is a card; a script's `title('ACT TWO', 3)` writes one. One title is on screen at a time.
- Bars, a vignette, grain and a fringe over a whole film are four settings (knobs.md section 16).
- The look of the whole frame (how much light it holds, its contrast, how much colour it keeps, the white
  it stands under): the grade, knobs.md section 11, "The grade". One look for a film, moved where the story
  turns; the same section says what breaks the bands of a dark gradient in the video.

## 6. Sound

A film is silent; lay sound under it when the request names sound. `space_render` then takes an audio file
and lays it under the picture from the first second.

## 7. Checking before rendering

- Read the timeline under the preview (or the page's check) before the frames: it is the film as it was
  understood, a line for each thing that happens in the order it happens, so a key at the wrong second
  shows there at once. Section 11 says what goes on it.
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

## 8. High frame rates

Above 60 fps, for a fast display or slow motion: [high_frame_rates.md](high_frame_rates.md).

## 9. Recipes, with their causes

Long exposure, the hole drawing with its own pull:

```json
"settings": { "trailIntensity": 0, "baseSpeed": 0, "numParticles": 60000, "gravityReach": 8, "gravityStrength": 10.5, "orbitalStrength": 260, "gravityInertia": 0 }
```

`trailIntensity` 0 lets nothing fade, and at `baseSpeed` 0 and `gravityInertia` 0 only what the pull moves
while it pulls draws a stroke, so the picture keeps every path the hole bends; the strong swirl winds those paths into knots round the hole.
Move the hole along a path, and bring `trailIntensity` up at the end to let the drawing fade.

A rosette of precession:

```json
"settings": { "orbitEccentricity": 0.7, "orbitTrail": 60, "orbitSize": 5 },
"tracks": { "orbitCount": [[0, 1], [8, 3, "hold"], [16, 8, "hold"], [24, 20, "hold"]] }
```

The orbiting stars feel gravity with the Schwarzschild radius cut out of Newton's law, so an eccentric
orbit's ellipse turns a little further round on every pass, as S2's does; the long trail keeps every pass,
and the turned ellipses lay a rosette. A smaller or more eccentric orbit turns faster.

Stars swallowed one by one, each lighting the ring: grow `horizonScale` from 1 to 5 over the last seconds,
past the stars' closest passes.

The lens explained: `gridSky` on, `baseBrightness` down to about 0.3, `lensingTraced` false to start
on the stylized lens, then keyframe `lensingRadius`, `lensingReach` from 0 to 1 and `lensingRotation`
through zero to the other sign. To end on the real thing, flip `lensingTraced` to true: the ring, its
mirrored image and the photon rings as a hole that does not spin makes them.

A merger: the keys, the ease and the wave strengths are knobs.md section 8; show it on the sheet. Look at
the frames half a second either side of the merger: that is where the hole is an oval and the wave is at
its peak.


A body over a hole (a planet, a star) keeps the hole and its well and covers the hole's shadow:
- Leave the hole formed: a hole at `blackHoleFormed` 0 takes the sheet's dent, its rings and every
  `{ hole }` place with it. `ringFormed` 0 alone keeps the ring off the picture's edge.
- Draw the body's picture from the chapter card's last second (`at(1.6, ...)`) for as long as the hole is
  there, at a radius of about 1.05, which covers the shadow from above and from the side at tilt 68; the
  shadow is wider than the picture's disc from some angles, so widen the picture or shrink
  `blackHoleSize` when a rim shows.
- Turn off what the body could not have: `gravityRedshift` 0, `gridThroatGlow` 0, `gridLight` 0 (the
  Earth's well is a billionth of a black hole's; the throat glow also washes out white marks on the wall),
  and `gridClearing` with `gridClearingEdge` 0, which otherwise cut a dark disc where the hole is seen
  when the picture stands below it in the well.
- `films/fourth_dimension_pop/clips/06_above.js` and `films/infographic_style/infographic_style.js` do it.

A small black hole beside words, quiet: the field at `baseSpeed` 0 lights only as noise round a small hole,
since its light is its speed. One flow falling in and winding instead (`flowA` 1.8, From 7, To 0.8, Spread
4, Swirl 0.8, the field off), its count swept at the framing: 3000 read as a spiral round the shadow, 5000
and up a disc that pulls the eye. A ring flow (From equal to To) beside it draws a solid tube.
`films/fourth_dimension_pop/clips/12_known.js`.

### A pull back over orders of magnitude

The film's `powers` is the journey (FILM_GUIDE, `space_guide`): its keys are the log of the frame's short side
in metres, `frameMetres`, which glides through them as a camera's key does, slowing at each stop and never
turning back between two that go the same way, and every body of the world is met on it at its true size,
grown out of a point and gone as it fills the frame: the Earth, the Sun and its neighbours, the Milky Way
of three flows with the hole at its middle, the galaxy maps, the cosmic web, the wall of the plasma, and
inward a man, a cell, an atom's cloud. The ruler is the lensed grid in powers of ten with a counter and a bar
one cell long; the counter stands only where the journey slows to a power in 0.45 s or more, so a stop is
where a number is read. Nothing of it is a track of yours: write the stops and the words.

```js
film({ size: '1080p', warmup: 0, settings: { baseSpeed: 0, scaleFlight: 1.8, blackHoleSize: 0 } })
const scale = powers({ keys: [[0, 27.2], [4, 25.2], [7, 21.3], [9, 21], [15, 9.1], [22, 0.3], [31, -10]] })
wait(scale.when(4.73e20, 0.3))   // the Milky Way's radius is 0.3 of the short side
caption('The Milky Way', 2.2, { at: [0.5, 0.86] })
```

- A stop is two keys a little apart (21.3 at 7 s, 21.0 at 9 s): the frame slows into the subject and holds
  it, where a single key passes it at speed. Read the timeline: it names each body with the seconds it
  shows, so a body crossed in under a second is a stop to add.
- `scale.when(R, s, after)` is the first second, after `after`, that R metres is the share s of the short
  side (null if never; `after` finds the way back), `scale.share(R, t)` that share at a second, and
  `scale.L(t)` the frame's size: time captions and cues by them, never by hand.
- Words and shapes stand at a body with `{ metres: [dx, dy] }` from the `powers` middle; a shape of yours
  whose size is in metres takes `seen: [lo, hi]`, the shares of the short side its size shows between, and
  `least`, the smallest it is drawn, as the bodies do.
- `scaleFlight` flies the field with the frame's pace through the powers of ten: in while it shrinks, back
  while it grows (`flightDirection` turns the flight round on its own), dark where the frame stops.
- A flow of your own that stands for a thing of the world is measured in metres (`flowAMetres`, knobs.md,
  flows): `frameMetres` alone zooms it, with or without a hole. `powers.flows` gives which flow plays which
  role, or `null` to leave a role to you.
- A key the film sets or moves itself is the film's: a film that sets `starsBrightness` has its own stars.
  A flow `powers` borrows only while the atom or the Milky Way shows and gives back after, so the film's
  own flows can stand for other things at other stops (a disc round Cygnus X-1 before, a cluster's infall
  after, `films/scale/clips/01_space.js`); where the film lights that flow while the body shows, the role
  is left out and the notes say so (`powers.flows` gives it another).
- A black hole of your own at a stop is `blackHoleSize` keys, gone below a speck and grown from where it
  is, never popped in; leave it before its shadow is 2% of the frame, or a dot sits in the middle of the
  next subject.
- Budget the stops before writing them: a film is at most an hour (3600 s), but a dive held to a few minutes
  keeps its pace, and every order of magnitude wants a subject, so a stretch of several orders crossed in
  seconds with nothing named in it is a gap the viewer sees (the Milky Way to the universe was once five
  seconds over six orders).
- Shapes lie over `fade`: end every shape of yours before the closing card, or it stays on the black.

What `powers` draws, and why, for a body it does not have yet:

- Past the Milky Way the galaxies are real: a catalogue map (`films/pictures/galaxy_map.py` draws one from
  UNGC and 2MRS on the supergalactic plane, where the nearby universe lies flat) in levels a power of two
  apart, each strongest where its pixel is the frame's and sharing the frame with the next between, as
  mipmaps do. A galaxy is a disc of its own size on every level, a point once smaller: a dot of a fixed
  pixel size on each level grows fourfold every time the next level comes in. A flux-limited survey thins with
  distance and puts us in the middle of a ball: weight each galaxy by the light the survey misses at its
  distance, and fade the map where the survey ends. Past that the cosmic web layer goes on round it
  (`cosmicWebHole`), its voids at their real width, until they merge into an even glow.
- Everything that has a size is drawn at it and shrinks with the pull back, as it comes in too: a dot or a
  marker of a fixed radius stays while the rest shrinks a hundredfold (a Magellanic Cloud bigger than the
  Milky Way). Below two pixels a thing is a point and stays one. A glow is a value no wider than half what
  it lies round, or a shrinking body keeps a halo of fixed size.
- A flow over a real map is a hint of motion, faint: a dense one covers the galaxies it claims to move.
  Symmetric arms read as a spiral galaxy, not as filaments; a fall from all round (Arms 0) is the infall.
- The background stars are at infinity, right while the frame is the Solar System's; among the stars
  themselves they must close in, so they fade and the real neighbours stand as dots by their distance and
  galactic longitude, with longitude 0 pointing where the Galaxy's centre comes in.

A blast in slow motion: `lightCrossTime` at its top and `matterSpeed` low, so the light takes seconds to
cross the frame, with whatever forms after it (`blackHoleFormed`, `ringFormed`, the title's leaving) keyed
later to match; or the clock's own track run slower than a second a second (`films/rapid/rapid.json`).

## 10. Films to start from

Every film in `films/`, one line each: what it shows, and the particle looks of section 16 it uses. Each lives
in its own folder, `films/<film>/`, with its `meta.json` (`node scripts/films.mjs list` shows them all, with
the models that made them). They all pass the check.

One ability each (take from the nearest one the settings of its law; the film's shape comes from your
idea, section 1, never from its skeleton):

- `exposure.json`: a long exposure, the hole moved along a path drawing with its own pull (section 9).
- `rosette.json`: orbiting stars added one by one, their precessing ellipses laying a rosette (section 9).
- `zoom.json`: a push in on the hole and the orbits round it, the lensed grid brought in.
- `rapid.json`: a zoom into the photon ring, its Doppler sides and flowing patches.
- `curved_space.json`: the lensed grid alone, read through the lens.
- `graph_paper.json`: the lensed grid bent by the lens's keys, then by a second hole.
- `waltz.json`: two holes closing on the sheet, their wave on it; the field a whirlpool round them (an infall leaned by a strong swirl).
- `frame_drag.js`: frame dragging in the field: an infall that leans into a spiral as the hole spins up,
  then the mirrored spiral as the axis turns (straight infall, carried round a spinning hole).
- `scale/scale.json`: a pull back over 61 powers of ten on `powers` (section 9, "A pull back over orders of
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
- `breath.js`: a calm film of a few minutes for a meditation (section 18): a 4-7-8 breath under the whole
  film, written once with `breathe()`, `calm` on (ring of matter).
- `horizon.js`: a film carried by its text: words on black, a definition, a formula, a label, counters
  read from the film, a list that builds.
- `graphics.js`: everything drawn over the picture: rings that mark radii, an arrow with a label, a chart
  with a walking dot, a second hole's orbit and a pan to it, a framed picture.
- `infographic_style.js`: the infographic look of section 14 on one frame: a glowing star in its well, a
  warm bent path with its straight dashed twin, a title in the corner, leader lines, a legend and an inset.
- `reel.json`: a reel of `horizon.js`, a fractal clip and `graphics.js`.

One law each, told as popular science in Russian, each with a frame of its own (the grade, knobs.md section 11):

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

- `ray_closer.js`: the camera from 190 to 2 Schwarzschild radii by `lensingRadius` alone, a dolly zoom.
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

## 11. The timeline: time and clocks

A film is a timeline of settings, and each ability of the scene is a setting on it: a glide is a track,
there-or-not is a switch or a setting at 0, what happens over time is a clock (knobs.md sections 13 to 15),
and the pace of the scene's own time is `speed`. The plan comes back as a timeline (section 7).

Time:

- Speed is scene seconds in a film second. Every second written in a film stays a second of the film:
  keys, captions, a clock's track. Only the field slows.
- Slow motion is real: at 0.1 the scene takes ten times finer steps, so trails and orbits stay smooth.
  Ease into it and out of it over half a second; a cut in speed reads as a glitch.
- At 0 the scene is one still picture. The camera can still move over it, magnifying rather than
  redrawing, so a long push-in on a still frame softens; hold the still short or keep the zoom below 2.

There or not (a switch cuts; a fade is the number behind it, section 3):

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
- What a clock shows is its settings (knobs.md): a stronger wave is `gravityWaveGain` and
  `ringdownAmplitude`, a part left out is its strength at 0. A wave shows on the sheet and the lensed
  grid; the particles alone barely show it.
- A blast and a ringdown happen at the black hole, wherever tracks have moved it.
- Two things at once are two tracks; the same clock cannot run twice at once, so a second blast starts
  where the first has ended or been set back to 0.

## 12. Writing a film as a script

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

## 13. Text that explains

The guide lists what a caption takes; this is what each thing is for.

- Two voices. `unbounded` is the display face: a label on the scene, a heading, three words. `noto` is the
  text face: a sentence, a definition, a formula, anything read rather than glanced at. A caption of more
  than about eight words is `noto`.
- A formula is written in the text itself: `r_{s} = 2GM / c^{2}`, `M_{☉}`, `10^{-35} m`. Type the real
  signs (λ, Δ, ∞, ≈, √, →, ·, ×, −): they are bundled, the same on every machine. Give a formula a line of
  its own under the words that name it, and keep it on screen for as long as it takes to read twice.
- One stressed term a caption: `*{event horizon}` puts it in the accent colour. `emphasis` makes the stress
  move, which is what takes the eye: `grow` (the term swells and settles), `underline` (a line drawn under
  it), `sweep` (the colour runs across it), `box` (a box comes up behind it). It plays as the term arrives,
  or at its own second, `emphasisAt`, after the caption's start: the second the voice says it,
  `cues[line][word]` less the caption's start, so the word is stressed as it is heard.
- A number that changes is a number in the text: `#{cameraZoom:1}×` reads the scene, `#{years:1}` reads
  the caption's own `values`. A counter says what the picture cannot: years passing, a distance closing,
  how many times slower the scene's time runs. Keep the words around the number the same length as it
  grows, or set `align` to `left`, so the line holds still.
- Words that arrive. `reveal: 'words'` over the seconds a sentence takes to say keeps the eye with a
  narration; `'lines'` builds a list one point at a time, each line when the picture reaches it;
  `'letters'` is a readout being typed. Unit k of n arrives at k / n of `revealOver`, evenly; `revealAt`
  gives each word (or each line as written) its own second after the caption's start instead, so a phrase
  can arrive word by word as the voice says it: the seconds from the clip's `cues`, less the second the
  caption starts at. A caption that arrives is laid out whole first, so it holds still as it fills in.
- `spoken`, the second each word is said at, stresses the word being said, karaoke-like: what a subtitle
  does, for a phrase of the film's own that the voice says word for word.
- A label on a place: `at: 'hole'` with `radius` starts its line that many radii from the centre.
- A column of text beside the picture: `at: [0.74, 0.4]`, `width: 0.4`, `align: 'left'`, and the hole moved
  to the other side (`blackHoleX` near 0.36): set text in the column the moved hole leaves free.
- `plate` is for words over a bright picture (a sheet at full strength, a zoom into the ring). On the
  dark scene a plate reads as a card from 0.6. `"plate": "auto"` darkens as much as the picture under the
  words needs at each frame and not at all over the dark scene (the subtitles' own default); it costs the
  render about 4 ms a frame while it shows. Words that read below 3:1 over what is under them are a
  `Crowded:` line, with the worst contrast they reached: give them `"auto"`, or a darker place.
- Words on black (a caption while `fade` is 1, section 12): a quotation, a date, a question before the
  picture answers it.
- Underscores, asterisks and braces in plain text stay what they are: a mark is a sign with a brace right
  after it (`^{`, `_{`, `*{`, `#{`).
- Say the physics exactly, and check a claim's wording against it before drawing it: pieces of a ruler deep
  in a well are not equal, the space in them is, so draw unequal lengths with the same count of dots in each.
- An experiment is the instrument a lab builds today, named and drawn plainly: two mirrors on a block a few
  centimetres apart (an optical cavity), round trips of light counted in an atomic clock's second, the same
  count on Earth and on a satellite; never the longest ruler imaginable ("a wire many kilometres long").

## 14. Shapes over the picture

`graphics` in the JSON, `draw` in a script; the keys are in `space_guide`. `films/graphics/graphics.js` uses every
kind.

- A shape is for what words cannot point at: a radius (a circle), a direction or a cause (an arrow), a
  law (a plot), a thing from outside the scene (an image). One or two on the screen at a time; each one
  is something the viewer has to read.
- A shape that explains the scene rides on it: give its places as `{ hole: [dx, dy] }` in radii, and it
  follows the hole, the zoom and the pan. A shape that belongs to the film (a chart, a framed picture) is
  given in shares of the frame.
- A shape that lies on the space sheet takes `{ sheet: [x, y] }`: the main well's radii from its middle,
  x to the right and y away from the flat camera, sunk into the well as the surface is. It follows the
  sheet through `gridTilt`, the zoom and the 3D camera, so a ruler down a spoke stays on the spoke while the
  camera comes down to it. The spokes are every 360 / `gridSpokes` degrees; the rings are the well's
  contour lines (`gridRingSpacing` 0), ring k of n at `0.3849 / ((1 - c * c) * c)` radii with
  `c = 1 - k / (n + 1) / 2.3660254`. `films/fourth_dimension_pop/clips/11_test.js` lays a ruler on them. A path
  up the well and back (light climbing the wall and falling back) is a smooth run of `{ sheet }` points on
  the near wall, its radius rising and falling along it; the angle about -90 faces the camera.
- A body in the space round the hole (a solid falling in) takes `{ space: [x, y, z] }` for each corner: the
  hole's own space in the hole's radii from its middle, x and y as `{ sheet }` places, z up off its equator,
  seen by the sheet's camera (Sheet above 0, so the sheet is laid; Sheet Depth 0 draws it as the flat
  equator). It falls toward the hole's middle in three dimensions, not down the funnel, which is a diagram
  of the well and no path for a body; the camera can zoom, pan and tilt round it. A script's own copy of the
  sheet's projection in `{ hole }` places holds only while the camera stands still.
- A solid that falls into the hole is the shape `body` (the film guide's "body:"): the scene drops every point
  of it on its own radial line, lit and in depth, and shows it as the camera sees it: by the camera's clock,
  so it slows and freezes flattened against the horizon; its picture bent round the shadow's edge with a thin
  second picture beyond the hole (`lens`); dimmed and reddened as its light climbs out (`redshift`). `pace`
  runs the camera's clock, in r_s / c a second, the hole's radius 2.6 r_s: time a fall with the film's own
  copy of the sum (`seenTimes` in `film_body.ts`), not with Newton's fall, which crosses the horizon. Its
  outline as `line`s through `space` places reads as a flat drawing however its corners move.
  `films/fourth_dimension_pop/clips/10_more.js` drops Kepler's five solids this way.
- A device the eye must read (a clock, a pair of mirrors) drawn in the hole's radii shrinks with the scene:
  a light clock on the Earth came out 40 px tall once the 3D camera pulled back. Draw it, and anything too
  small to read at its place, large on the frame's empty side with a dashed lead and a dot to its place,
  lead and dot in the accent colour, width about 0.0024, since a thin pale lead vanishes over a lit field;
  the light clocks of `films/fourth_dimension_pop/clips/11_test.js` point so at the Earth and at the flat.
  Far out on the flat a `{ sheet }` point
  lands away from where a flat guess puts it: probe with a few labelled dots in a throwaway still before
  aiming a lead (`clockBody`, `clockLead`, `inset` in `films/fourth_dimension_pop/clips/11_test.js`).
- A shape leaves the scene for the frame through `{ between: [place, place], share: 'lift' }`: the place
  that share of the way from the first to the second on the frame, the share a value of the shape keyed
  from 0 to 1. Give every point the same two kinds of place and the shape lifts off whole: the ruler of
  `films/fourth_dimension_pop/clips/11_test.js` leaves the sheet and lies straight across the frame. The same
  form with `share` a number holds a shape that part of the way, and a light dot keyed back and forth
  between two mirrors bounces between them.
- `shift: [dx, dy]` on a scene place moves it by that many of the place's own units (y up) without leaving
  it, for a label held off its mark.
- Let a shape read the number it shows. `radius: 'lensingRadius'` keeps a ring on the Einstein ring while
  a track moves it; `radius: 'companionDistance'` around the main hole is the second hole's orbit seen
  from it. A plot's `marker` and a caption's `#{...}` given the same value move together, which is what
  ties a chart to the picture.
- A label for a shape is a caption with the same kind of place: `at: { hole: [dx, dy] }` centres the
  words on that point of the scene, with no pointer line. A label for something that moves or shrinks
  rides it: its place's numbers are names of its `values` (`at: ['x', 'y']`, worked out from the same
  function the shape reads), and `opacity` takes it away with its body. A label at a fixed place over
  circles that shrink under it is crossed by every one of them in turn.
- `draw` (seconds) makes a stroke draw itself, as `reveal` does for words. Use it when the shape arrives
  with the sentence that names it.
- A plot wants few points where the curve is flat and many where it bends; a script writes them in a
  loop. Its labels take a caption's marks (`r / r_{s}`); a live number goes in a caption beside it.
- Pictures the films already have, each cut out on a clear ground: `films/fourth_dimension/earth.png`, the
  Earth from Apollo 17 (NASA), its disc 0.78 of the half side; `films/pictures/sun.png`, the Sun in white
  light from SDO (NASA, 28.11.2026), its disc the whole picture; `films/infographic_style/observatory.png`, a
  generated observatory; `films/graphics/ring.png`, a framed picture of the photon ring. Look here before
  drawing a body as a shaded circle, which reads as a sticker.
- An image is read before the first frame. Through the film server its `src` may be a path, from the
  folder the server runs in (the repository); in the page it is a URL or a data URL. It is a raster file:
  png, jpeg, webp, gif or avif. Say in a caption what a picture is when it is not the scene's own: a
  diagram, an observation, a simulation.
- A body that is not a black hole (a planet, a star seen as a disc) is a picture over the hole: an image
  centred at `{ hole: [0, 0] }` with `lensingEnabled` and `ringEnabled` false, riding the hole, the zoom
  and the pan, while the hole under it still pulls the particles; its size and what else to turn off: the
  recipe "A body over a hole" (section 9). `films/fourth_dimension/clips/04_experiment.js` stands the Earth so: NASA's photograph cut
  out on a clear ground, its disc 0.78 of the half side, drawn 2.62 radii wide.
- A thing the scene cannot draw (an observatory, a spacecraft, a planet's surface) is a generated picture,
  cut out on a clear ground. What the simulation is about is drawn by its code, never a picture: a neutron
  star is `neutronStar` with `neutronSurface` (knobs.md section 4), whose well the sheet follows too; a body
  the scene has no code for yet gets its code before the film, at the operator's word. The ai-service makes one: `POST https://r.xn--c6t.net/service/v1/images`
  with `{ prompt, model: "chatgpt", aspect: "1:1" }`, then `GET /v1/jobs/<id>` until `done`,
  `GET /v1/jobs/<id>/result` and the image's `url` (the key is `AI_SERVICE_TOKEN`: run the script under
  `withsecret AI_SERVICE_TOKEN --`, which hands it over as `SECRET_AI_SERVICE_TOKEN`, sent as
  `Authorization: Bearer`; the full contract is `docs/api/ai-service.md` in the sibling repo ads.ren.net).
  Asked for "an isolated object on a fully transparent background, PNG with alpha", `chatgpt` returns an
  RGBA PNG whose ground is truly clear (about 30 s, a limit of about 25 a day); check the alpha before use.
  Light it in the prompt as the scene lights it (the star's colour, its side), scale it to about 800 px
  wide, and where the picture's border cut the object off (a rock running to its edge), fade the alpha
  over that border, or put that border off the frame. `films/infographic_style/infographic_style.js` stands its observatory
  so, its dome's slit where the light ends.
- Lay an arrow over a stream the particles already draw: the arrow names the motion, the particles show it.
- Shapes lie over `fade` and under the captions, so a chart can stand on black.

### An infographic look

The look of a scientific illustration: the scene a quiet stage, the one thing the film is about lit on it,
the words at the edges. `films/infographic_style/infographic_style.js` puts every rule below on one frame.

- **Cold stage, one warm accent.** The grids, the stars and a body stay blue (`gridColor`, a body's
  `fill`); the subject of the sentence, a path, a ring, a term, takes one warm colour, the same in the shape
  (`color`) and in the words (`accent` with `*{term}`). A second accent splits the eye: keep it one.
- **Glow ranks what matters.** The subject glows (`glow` 0.01 on a line, 0.03 to 0.05 on a body), the stage
  does not; the sheet's throat glows by itself (`gridThroatGlow`, `gridLight`, knobs.md section 9). A glow on
  everything is a glow on nothing.
- **What physics places, the scene draws.** The path of light from a source to an observer is the scene's
  traced ray (`lightPath`, its straight twin `lightPathStraight`, knobs.md section 9, "Sheet Marks"), the spin's
  axis and its turn are `spinAxisLine`, the twisting of space is `dragRings`; a film sets where the source and
  the observer stand and how each looks, never the points of a path, so a well, a tilt or a camera that
  changes moves them with the law. A shape drawn by hand is for what no law places: a plate, a leader, a
  legend's sample.
- **Solid is what happens, dashed is what would without the effect.** The bent path solid in the accent,
  the straight twin beside it dashed in thin white (`lightPathDash`, `lightPathStraight` about 0.6); the gap
  between them is the effect, and the legend says it in words. Both draw themselves in on the light's clock
  (`lightPathRun` on a track from 0 to 1), so the straight one arrives first.
- **The physics in the middle, the words in the corners.** A title top-left with a smaller grey subtitle
  (`weight` 400, a grey `color`); a legend bottom-left; labels beside what they name with
  a leader line (`at: 'hole'`, `angle`, `radius`) or at a place of the scene. A caption at `[0, y]` stands
  against the left margin, so a corner needs no measuring; any other `[x, y]` is the middle of the block
  unless `anchor` names the edge that stands there.
- **Plates are quiet.** A legend or an inset sits on a `rect` with `round` 0.012, a thin grey edge (`width`
  0.0012) and a dark `fill` at about 0.7 `fillOpacity`; never a bright frame. Small italic words
  (`italic: true`) under an inset say what it shows.
- **A direction is told once.** The traced path's head carries its arrow (`lightPathArrow`), riding it as it
  draws in; the spin's turn is the arrow round the axis (`spinAxisTurn`), the sense the spin's own, with Ω
  beside it at `{ axis: radii }`. An axis square to the sheet needs `spinTilt` 0: the default 80° lays it
  nearly along the sheet, short on the screen.
- **The engine's path goes where the law says.** From a source to an observer light comes both ways round a
  body; the side the straight way already passes gives the brighter image (`lightPathSide`), and the other
  may be taken by a star's surface, which draws no path. Move the source and the observer, not the path,
  until a still shows the light where the shot needs it, and keep a picture laid over the frame clear of the
  path's head: shapes lie over the scene's marks.
- **The body is there from the first frame.** A body drawn over a black hole is drawn before the fade lifts,
  or the hole's bare shadow shows where the star should be. A neutron star the scene draws itself
  (`neutronStar`) covers the shadow from the first frame; its sheet's clearing and bowl: knobs.md section 4.
- **Words come with what they name and ride with it.** A label for a place of the scene takes that place
  (`{ sheet: [...] }`, `{ hole: [...] }`, `at: 'hole'`, `{ light: 0 }` for the source and `{ light: 1 }` for
  the observer, `{ axis: radii }`), with `shift` for the gap to the words, so a change of tilt, lift, camera
  or source carries the words with the thing; a legend row arrives once the thing it names is drawn. A legend, a column or the words in
  a plate stand by their left edge (`anchor: 'left'`), so each row starts where it is put.
- **A body is lit.** `fillTo` with `fillAt` shades a circle into a sphere lit from one side; a flat fill
  reads as a disc.
- **Say which part is nature's.** The traced path at `lightPathStrength` 1 bends as general relativity bends
  light past that mass in the sheet's drawn scale; Well Width, a stronger Path Field and Ring Pace are a
  diagram's (knobs.md, "Nature and its stand-ins"). Words that claim a number claim it of the real part.

## 15. A reel: several films in one video

Several films, or stretches of them, cut, faded or dissolved into one video: [reels.md](reels.md).

## 16. The particle field: a look for every shot

The particles are the vectors (SKILL.md): they show what a shot says is moving, and grids, shapes and
captions name it. Every shot gets a **look**: a handful of particle settings chosen for what the shot says, in place of the default
flight. The laws are knobs.md sections 2 to 4; each row below gives the look's law as cause -> stroke, so
the stroke is known before the frame is drawn and a look can be changed by its cause.

1. Say in one sentence what the particles do in the shot: "matter falls straight in", "matter circles the
   hole", "space turns with the spinning hole", "nothing moves". "They fly past as usual" is a shot with no
   look yet.
2. Take the row whose first column is that sentence, or build a look from knobs.md by its law.
3. Tracer (SKILL.md) of the look alone, the warm-up its row names; several looks go through one
   `preview` call, one film and one jpg each. Done when the still shows
   what the row's last column says.
4. Lay the looks along the film: the first in `film()`, each next one a `to()` over 2 to 3 s where its
   shot begins, under a comment that says what the particles now show. A grown look forms over seconds:
   start its `to()` under the line before the one it belongs to.
5. Preview one frame of every shot at full size. The particles are done when each frame shows its
   sentence with the captions covered.

Field looks, each seen in a tracer at 720p from the settings in its row (everything else at its default,
3D off unless the row sets `threeD`; the rows with 3D off seen again with the camera at rest, after G1 and
E3, on 2026-12-08):

| The particles | Law: cause -> stroke | Settings | Grown, warm-up | What the viewer sees |
|---|---|---|---|---|
| fall straight in | No flight and no swirl, so only the pull moves a particle: straight at the hole, faster the nearer (inverse square) -> a radial stroke, brighter toward the hole | `baseSpeed` 0, `orbitalStrength` 0, `gravityInertia` 0, `trailIntensity` 0.03, `gravityStrength` 10, `gravityReach` 12 | 8 s | Short thin radial strokes over the whole frame, crowding and brightening toward the hole within about four radii and running to the shadow's edge: a second voice under a grid on a dark sky. The lens on or off draws them alike, with no dark band at the Einstein ring. `orbitalStrength` 70 leans them into a spiral |
| gather into a ring | Inertia keeps most of the speed the pull and the swirl give -> near passes close into orbits, strokes run round the hole, the field outside thins | `gravityInertia` 0.92, `orbitalStrength` 90, `gravityStrength` 4.5, `gravityReach` 8, `baseSpeed` 1, `trailIntensity` 0.08 | 8 s | A bright ring of swirling matter three radii from the hole's centre at any frame size, seen through the default lens about four radii out (3.7 at 720p), where knobs.md section 3 puts it ("Where that ring stands"; inertia moves it most), streaks winding into it from the whole frame: the picture of a black hole people know. At a zoom keep `baseBrightness` near 1.1; from 1.5 the ring burns out |
| swing past on bent paths | Inertia 1 keeps all of it, free fall: a fast particle swings round the hole on an open path -> long curved strokes that bend at the hole and fly on | `gravityInertia` 1, `orbitalStrength` 40, `baseSpeed` 2.5, `gravityStrength` 5, `gravityReach` 9 | 4 s | Long straight streaks from the whole frame that curl round the shadow in a loose whorl within about four radii, which the swirl of `orbitalStrength` winds. `gravityStrength` moved from 0.5 to 6 along a track is the pull arriving |
| circle in a disc | In 3D the pull follows the true distance and the swirl turns about one axis -> the kept orbits lie in the plane across it: an ellipse of strokes | `threeD`, `gravityInertia` 0.95, `baseSpeed` 0.4, `gravityStrength` 5, `gravityReach` 12, `orbitalStrength` 80, `baseBrightness` 2, `speedGlow` 0.3 | 8 s | A bright tilted ring of streaks circling the hole, seen from the 3D camera's default place, the shadow inside it. With `blackHoleSpin` the turning space carries it round (`frameDrag`) |
| fall in from every side | In 3D the pull reaches every side alike; half the speed kept and no swirl -> straight strokes that hurry inward from all round | `threeD`, `orbitalStrength` 0, `gravityInertia` 0.5, `gravityStrength` 6, `gravityReach` 18, `baseSpeed` 0.3, `baseBrightness` 1.3, `speedGlow` 0.3, `trailIntensity` 0.06 | 6 s | Streaks converging on the hole out of the column of the field; a stronger `gravityStrength` is a harder fall |
| are carried round a spinning hole | A spinning hole turns the space near it at 2GJ / (c^2 r^3) and carries what falls in round with it -> radial strokes that lean into a spiral over the whole frame | the infall's `baseSpeed` 0, `orbitalStrength` 0, `gravityInertia` 0 and `gravityStrength` 10, with `lensingEnabled` false, `cameraZoom` 3, `blackHoleSpin` 0.99, `spinTilt` 2, `gravityReach` 8, `trailIntensity` 0.05 | 8 s | Rays leaning into an open spiral over the whole frame at `frameDrag` 1, the real thing; at `gravityStrength` 1 they lean 55°, in short dim strokes. `frameDrag` 3 winds a wide spiral, 6 a tight one, 20 circles round the shadow. `frameDragFalloff` 1 with `frameDrag` 6 holds the vortex to the shadow and leaves the outer field falling straight, a stand-in: a caption over it may say that space turns near the hole, not how its turn falls off |
| are pushed out | A negative pull pushes outward and weakens with distance; with no horizon nothing is taken -> the field is driven out to where the push gives out | the infall with `gravityStrength` -10.5 and `horizonScale` 0 | 8 s | The field emptied round the hole out to about four radii, its strokes pointing outward and thickening toward the frame's edges, with no ring heaped beyond it. With a flight (`baseSpeed` 3) and the ring's glow filling the shadow (`ringGlow` 3, `ringGlowSkirt` 1, `ringGlowSkirtShare` 3, `ringBase` 3) it is a white hole in a pale ring; for the shadow itself lit as a white hole's surface, with its grid and matter leaving it, use the `White Hole` preset (knobs.md, section 4) |
| stream past one way | No hole, so the flight alone moves the field, along the line the camera is turned to -> parallel strokes | `threeD`, `blackHoleSize` 0, `cameraYaw` 90 runs it across the frame, `cameraPitch` 80 up it, both at 0 straight at the viewer | 2 s (the default) | One direction of space, shown by everything moving along it. A move of 0.7 s from one to the next is a whip that smears the trails |
| fold into a tunnel | A zoom below 1 shows the frame's mirror images round it, and a fast flight is tinted ahead and at the edges -> strokes folded into a kaleidoscope of two colours | `baseSpeed` 70, `flightTintFrom` 0, `cameraZoom` 0.5, `trailIntensity` 0.05 | 2 s (the default) | The flight folded round into a tube of two colours |
| stand still | A particle that does not move draws no stroke | `baseSpeed` 0 and `gravityStrength` 0 | none | A dark field: the stars and the nebula alone |
| ride the well | Matter in the hole's equator, moved by its gravity and drawn on the sheet's surface | the setup and the motions of "On the sheet" below | 8 s | A disc circling on the flat of the well, bright on its far half and faint on its near one, its inner edge a ring at the throat's mouth; Viscosity sends it down the throat (below) |
| leave a disc in two jets | The magnetic field takes hold of the gas above a disc's inner edge and turns it with the hole's own lines, faster than an orbit there -> strokes winding up two funnels along the disc's axis (knobs.md, "Magnetic field: jets out of a disc's gas") | `threeD`, `blackHoleSpin` 0.9, `spinTilt` 90, `orbitalSpinFollowCurve` 0, `fieldOrbit` 1, `fieldOrbitRadius` 3, `fieldOrbitSpread` 3, `fieldViscosity` 0.02, `baseSpeed` 0, `gravityReach` 30, `magnet` 30, `jetLength` 30, `blackHoleSize` 2, `lensingRadius` 0, `cameraYaw` 0, `cameraPitch` 3, `particleBeam` 1 | 12 s | An edge-on disc and, above and below it, two narrow funnels of winding streaks, reddened by their speed across the sight. From `cameraPitch` 60 at `particleBeam` 3 the near jet is white-blue and its twin dark. At `blackHoleSpin` 0.5 there are no jets. `fieldLines` 1.5 with `fieldLineLength` 30 draws the field's lines over them, turning and wound into a helix |
| gather into a word, a figure or a picture | The field near the shape falls into it as toward a hole, each particle to the place its own spot stands for, and circles its place so it stays lit -> short strokes pointing inward from round the shape, the nearest first, then the shape as an even grain | `shapeA` the words (or path: and an SVG path, or image: and a picture), `baseSpeed` 0, `shape` on a track 0 to 1 over 1 to 3 s; the hole clear of it (`blackHoleX` 0.84, `blackHoleY` 0.72, `blackHoleSize` 5, and `gravityReach` 5, which keeps its pull off the field round the shape) or none | said where it stands; it reads about 1.5 times `shapeGather` (1.5 s) after the ramp | A ring 40% of a 1080p frame high gathered within 2.5 s of a 1 s ramp; a word of five letters at the default Shape Size runs past a 16:9 frame's sides and round that hole, so shorten it or lower `shapeSize`. `shapeB` with `shapeMorph` melts it into another shape (`shapeShuffle` 1 swarms); `shape` back to 0 lets it go where it stands; knobs.md, "A shape" |

### Flows: a look that is said

A look of the field is grown and answers to a dozen settings at once; a flow (knobs.md, "Flows: matter
told where to go") is said in the terms of the shot, where the matter is, where it goes, which way it
turns, with `"warmup": 0`. Each row was seen in a tracer in 3D at `cameraYaw` 0, `cameraPitch` 62,
with the field off, as `films/flows/flows.json` films them:

| The matter | Law: cause -> stroke | Settings | Grown, warm-up | What the viewer sees |
|---|---|---|---|---|
| circles the hole | To equal to From keeps every particle on its circle, and Swirl turns it by Kepler's law -> strokes along the circle | the guide's recipe "Matter told where to go", with `flowASize` 1.3 | said, 0 | A ring of streaks round the shadow and its mirrored copy inside the lens. At 8000 particles in a band 0.8 wide it is one flat band |
| falls in and winds as it goes | To below From is a fall from rest, slow far out and hurried at the end; the swirl's rate grows inward -> strokes that lean into a spiral and tighten toward the hole | `flowB` 1.6, `flowBCount` 9000, `flowBFrom` 11, `flowBTo` 0.6, `flowBSpread` 8, `flowBSwirl` 0.8, `flowBLife` 6, `flowBTrail` 0.6, `flowBSize` 1.2 | said, 0 | Streaks over the whole frame wound into a spiral round the shadow. `flowBSwirl` 0 is the straight fall |
| is thrown out | To above From is an outflow, and a short life keeps each ray short -> radial strokes leaving the hole | `flowC` 2, `flowCCount` 1500, `flowCFrom` 1.2, `flowCTo` 16, `flowCSpread` 0.6, `flowCSwirl` 0, `flowCLife` 2.5, `flowCTrail` 0.25, `flowCSize` 1.6 | said, 0 | Short bright rays leaving the shadow's edge in every direction |
| is an accretion disc as light sees it, NASA's picture (Schnittman, 2019) | Traced Disc reads the flows of the equator where each ray of the Ray Traced lens crosses it, nearest first, and shifts their light by the orbit's speed -> the far side arched over the shadow, the near side before it, the underside's arc under it | the guide's recipe "A disc as light sees it" | said, 0 | A thin streaked disc seen 10 degrees off its plane: its far side lifted into an arch over the shadow, its near side across the lower half of the shadow, under it the smaller arc of the disc's underside, a thin ring on the shadow's edge, the side turning toward the camera (the left) bright and the other dim |

- The traced disc (`flowTrace`; its law and what it takes, knobs.md section 2) is framed by the equator,
  which faces the line of flight while the hole does not spin: the camera is 10 degrees above it at
  `cameraPitch` -80 (80 puts it below, the arch under the shadow)
  and `cameraYaw` 0 lays it level. `lensingFromCamera` 0 with `lensingRadius` 6 sees it from far, as the
  picture does; from the scene's own camera (about 29 Schwarzschild radii) the near side spreads over the
  whole lower half and hides the underside's arc. A fall to `flowATo` 1.2 (just outside the innermost stable
  orbit, 1.15 radii) gathers the matter inward. `flowTraceHide` 0 lets the near side through, which shows
  the underside's whole picture and the photon ring behind it; `flowTraceDoppler` 0 makes the two sides
  alike.
- A flow comes and goes by its brightness on a track; the field is switched (`fieldEnabled` on a track) at
  a cut.
- A flow that ends inside the horizon lights the photon ring (`ringFeedEnabled`), shared round unevenly by `flowRingFlicker` (0 shares it evenly).
- With a second hole, `flowAPair`: a fall into the main hole, a ring round the second and a wide ring
  round both were seen on one frame.
- Matter falling in from every side in 3D is flows, never the field with a drift to refill it: the drift
  moves every particle one way, and a turning camera streaks it into parallel rain. Three flows tipped 0,
  60 and 120 degrees, each `Thick` 0.5 with `Bell` 1 and `Swirl` 0, falling from 4.5 radii (`Spread` 1.5) to
  0.9 with the field off, are a ball of strokes all pointing at the hole, lines of the scene a turn does
  not smear (`FALL` in `films/fourth_dimension_pop/clips/07_creature.js`); from 5.5 wide 3 the outer strokes
  still raked the frame's sides once the camera came in 2 to 3 radii. A camera that moves in through the ball
  of falling matter rakes it into rain again: at 2 to 3 radii in, pitch 32 to 40, light 0.8, grey streaks
  filled the frame; 1 radius in at pitch 26 with the light at 0.45 and `Trail` 0.25 keeps fine strokes. The band matters as much as the
  count: from 9 or 10 radii wide 6 or 7 the near matter carpets the flat or streaks the frame like a
  starburst at any count, so narrow the band to the part of the frame the shot is about, then sweep the
  count.
- A flow's colour is `flowAColor`, orange by default: set it for every flow a film shows.

What decides whether a field look shows:

- The flight comes at the camera out of the field's vanishing point, the middle of the frame where the hole
  usually stands, so the default streaks run away from the hole. A shot that says "falls in" lets gravity carry the motion
  (the ring, bent paths, the infall) or goes to 3D.
- A particle's light is its speed and a far particle is a hairline (`particleSizeMin`), so a slow look is
  a dim one: give it a dark sky, `speedGlow` toward 0, and judge it at full size.
- With `baseSpeed` 0 the hole uses the field up (knobs.md section 4), so the look thins over a long shot;
  judge it at the shot's last second. Every particle alike (`gravityReach` 200, the default, `depthFade` 0, `particleSizeMin` raised to
  `particleSize`, all three, at `gravityInertia` 0) keeps it full, and heaps the whole depth's fall into a bright band at the
  shadow's edge, on the Einstein ring with the lens on; any two of the three leave no band. Take every particle alike for a shot seen from afar, where the band reads as matter
  gathered at the hole; keep the defaults for a shot about what happens close to the shadow (frame
  dragging, the lens, a ring at a zoom), where the band would cover it.
- Before a 3D shot that follows a long `baseSpeed` 0 look, the field is one cloud at its far end: set
  `numParticles` to 500, its least, and back in two `set()`s a frame apart, while the picture is dark or
  empty, and it is made anew at every depth.
- A lopsided fall (a veil on one wall of the well, a disc with a gap) is a hole off the frame's centre fed
  from the side with more frame: `fieldAtHole` 1 feeds it from every side (knobs.md section 2).
- A hole given more mass along the film (`blackHoleSize` on a track) carries its ring with it.
- A camera that moves, the sheet's tilt and depth included, moves every particle on the screen, and a
  long trail draws that as rain. Shorten the trails for the move (`trailIntensity` 0.5); a switch of
  `threeD` that jumps the camera past `cameraCutTurn` starts them afresh by itself.

### On the sheet: matter in the equator

A sheet shows how space lies; the matter on it (knobs.md, "Particles on the sheet") shows where it goes.
So a shot with a tilted sheet has its particles on the sheet, and its sentence says how they move: a disc
circling the throat, a stream draining down it, matter swinging in from every side. This is the one home of
the setup; the guide's recipe "Matter on the sheet" and knobs.md section 9 point here.

The setup, framed as in `films/fourth_dimension/clips/02_well.js` and `03_ripple.js`, at `gridTilt` 66 with
`gridDepth` 5 to 10 and the hole at `blackHoleY` 0.6 to 0.78, and from above at `gridTilt` 0 with the hole
at 0.5:

- The surface: `gridSheet` 0.85, `gridRings` 40 with `gridSpokes` 24 and `gridCell` 4, the textbook's
  drawing; `gridSpan` 0.6 with `gridFade` 0.3 ends the sheet before its near side runs under the hole.
- The gate: `gridRide` 1 and `lensingEnabled` false (the lens bends the sky round the hole, not the sheet).
  The flight's knobs (`baseSpeed`, `gravityInertia`, `orbitalStrength` beyond its sign,
  `fieldAtHole`) do not move matter on the sheet.
- The disc reaches `gridRideReach` radii (5 by default): 9 keeps it on a sheet of `gridSpan` 0.6 at `blackHoleSize` 8.
  `particleSize` and `particleSizeMin` both 2 and `depthFade` 0 draw every particle alike.
- **The count is the shot's, never this page's**: how many read as matter on the sheet depends on how much
  of the frame the well fills and how bright each stroke is. At 720p, `gridTilt` 66, `gridDepth` 6, 20000
  particles at `baseBrightness` 0.6 and `trailIntensity` 0.15 streak the flat part densely and hide the
  lines under it: sweep the count and `baseBrightness` at the shot's framing until the lines show through.
- The disc is born full at once; the stream into the throat needs Viscosity's seconds to form, so a
  `warmup` of 8 before a shot that opens on it. Orbits hold, so only `fieldViscosity` (or a `gridRideOrbit`
  below 1) brings matter to the throat, and the disc turns by `gravityStrength`'s clock: at 1 an orbit
  five radii out takes 11 s.
- The setup has 3D off (`threeD` false): `gridTilt` turns the camera at rest round the hole for the sheet
  and does nothing in 3D, where the 3D camera sees the sheet (below).

The motion is the sentence of the shot. Each row was seen in a tracer of the setup at `gridDepth` 6, from
the side at `gridTilt` 66 with `blackHoleY` 0.7 (rows 1 to 3 also with the sheet's lines off), and from above
at `gridTilt` 0 with the hole at 0.5:

| The matter | Law: cause -> stroke | Settings | Grown, warm-up | From the side | From above |
|---|---|---|---|---|---|
| circles, a disc on the sheet | Born on circular orbits, wound in slowly by Viscosity -> strokes round the hole, faster inward | `gridRideOrbit` 1, `fieldViscosity` 0.01 | 8 s | The flat part streaked round, bright on its far half and faint on its near one (seen again with 3D off on 2026-12-08), the disc's inner edge a ring at the throat's mouth (the last stable orbit), the wall below it nearly bare | Rings of streaks round the shadow, closest at the throat |
| drains into the throat | Viscosity takes angular momentum faster, so more matter crosses the last stable orbit and plunges -> matter crowding at the mouth and a stream over its rim | `fieldViscosity` 0.2 (0.15 a thinner one) | 8 s | The mouth lit bright, a stream pouring over its rim on the side coming toward the camera and fading down the wall | |
| swings in from every side | Born slower than circular, every particle falls in on an ellipse -> strokes crossing the disc and pouring into the throat | `gridRideOrbit` 0.4 | 5 s | Streaks cut across the disc and pour into the throat over its whole near side, fading down the wall | |
| lines the wall from mouth to hole | A flow told to fall, laid on the sheet: its path runs down the surface -> strokes down the wall, wound by its swirl | `fieldEnabled` false, `gridTilt` 66, `gridDepth` 7, `blackHoleY` 0.7, `flowA` 1.5, `flowACount` 9000, `flowAFrom` 9, `flowATo` 0.8, `flowASpread` 6, `flowASwirl` 0.7, `flowALife` 8, `flowATrail` 0.6, `flowASize` 1.2 | said, 0 | The wall lined from the mouth to the hole, all the way round, turning as it goes | |
| rings the mouth of the well | A flow told to circle at 4 radii, laid on the sheet -> strokes round the mouth | with the row above, `flowB` 1.5, `flowBCount` 3000, `flowBFrom` and `flowBTo` 4, `flowBSpread` 1, `flowBSwirl` 1, `flowBLife` 10, `flowBTrail` 0.9 | said, 0 | A bright ring lying on the sheet round the mouth | |

The stream lies on one side of the mouth because matter near the last stable orbit is seen moving at half
the speed of light: at the default Doppler and Beaming its side coming toward the camera is bright and the
other nearly dark, and it fades down the wall as Redshift takes its light and Far Clock slows it (knobs.md,
"Particles on the sheet"). A flow on the sheet needs `gridRide` 1 and `lensingEnabled` false and nothing
else of the setup: it is said, so it has no far end to come back from.

In 3D what each place of the camera shows of the sheet (the familiar view at `cameraPitch` -20 to -50,
the textbook's cut at -89, the far side at `cameraYaw` 180) is knobs.md section 11, "The sheet seen by the
3D camera":

- `cameraPitch` -66 sees the sheet as `gridTilt` 66 does with 3D off, and the field from there too.
- The matter on the sheet is the same in 3D: it stands where the sheet lies (seen at `cameraYaw` 40,
  `cameraPitch` -42, `fieldViscosity` 0.15). A flow lines the well as with 3D off: `flowA` 1.5,
  `flowAFrom` 8, `flowATo` 1, `flowASpread` 6, `flowALife` 8, `flowASwirl` 0.4, `flowATrail` 0.6,
  `flowASize` 1.2 at `cameraPitch` -40 lines it from its mouth to the hole, all the way round, from the
  first frame (seen in a tracer at `gridDepth` 6). `flowACount` is the shot's: sweep it every second (5000,
  10000, 20000, 40000) at the shot's framing and take the count at which the wall reads lined without
  turning into a white sheet. A ring (`flowBFrom` and `flowBTo` 4, `flowBSpread` 1) lies round the mouth.

What keeps the picture on the sheet right:

- Matter down the throat fades in a gradient only when each particle differs: every particle equally
  bright, stamped brighter-of-two, with long strokes where the throat is steep, is a hard white tube. Give
  each its own light and width (`particleLightSpread`, `particleSizeSpread`), dim it near the hole
  (`gravityRedshift`), and let a stroke the sheet stretches keep its own light (`gridRideStretch` 1).
- Dim the matter on the well (`flowA` 0.6) while something is read on its wall.
- For a shot about something beside the hole, the strokes in the well are few, thin and of the sheet's
  colour, so its rings show through them: fewer and thinner than in a shot about the well itself, with
  `colorPalette` near `gridColor` and `trailIntensity` 0.2. Sweep `numParticles` down from the well shot's
  own count (a half, a quarter) and `particleSize` with `particleSizeMin` (1.2 to 2) at the shot's
  framing, and take the frame where the rings read first and the strokes second.
- A drawing rides the sheet when the script lays it there by the sheet's own sums: `laySheet` in
  `films/fourth_dimension/clips/02_well.js` gives an axis, a line down the well's wall or a dot its place at every
  tilt, depth and place of the hole, so the camera can move while they stay on the surface.

## 17. The poster: a YouTube thumbnail planned with the film

A film to be published is planned from its poster, drawn with `still` before the timeline is written:
[poster.md](poster.md).

## 18. A long calm film: a meditation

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
- **Slow moves.** A move under a breath lasts minutes (`meanwhile(() => { to({ cameraYaw: 70 }, 300) })`), on
  another value than the breath's: a value that breathes takes no other move after its breath.
- **What calm forbids.** `"calm": true` in `film()` makes the plan note each startle with its second: a
  clock above 0 (`blast`, `star`, `ringing`: a star exploding, a shadow that wobbles; a title is calm), a
  step of the light or of `fade` (a hold key, or a change within a
  frame), and a camera cut. A check of a calm film prints no `calm:` line.
- **Check a long film without drawing all of it**: `space.mjs check` reads an hour in about 2 s, and a
  preview steps every frame before the last one asked, about 26 s to reach the end of an hour at 30 fps.
