# Films: over the frame: fade, shapes and captions

The rules of what a film lays over its frame (docs/films.md says which code they hold).

Over the finished frame lie, from below: `fade`, a share of black (`filmFade`, drawn in `film_render.ts`), the
shapes, the captions. Shapes and captions share one 2D canvas, never the scene; the page has no captions.

- **Shapes** (`graphics`, `src/lib/film_graphics.ts`): a kind is declared once in `film.ts` (`GRAPHIC_KINDS`,
  its keys in `GRAPHIC_KEYS`, read by `readGraphics`); the audit holds that each plans with every key and that
  the guide tells it. Pictures are decoded before the first frame; the film server hands the page a path on
  its machine under a one-off token, as it does a sound file. A film without shapes never calls into that
  module. A line whose places all lie on the sheet (`{ sheet }`) is laid along the sheet between them
  (`onSheet` in `film_graphics.ts`), sunk into the wells as the surface is; a place with a `shift` is a
  drawing standing at its point on the frame, so a line with one is drawn on the frame through its places (a
  coil standing on the sheet, a dashed line that stops short of what it joins).
- **A globe is a shape drawn in 3D** (`src/lib/film_globe.ts`): a ball wrapped in an equirectangular map, lit
  by a sun that stays put in its world, drawn by a WebGL 2 program on a small canvas of its own and laid on
  the shapes' canvas as a picture, so the scene's renderer and its texture units never see it. The canvas, its
  program and each map's texture are made with the first globe and kept for the page's life (a lost context is
  made anew at the next globe); the map is read before the first frame as an image's picture is
  (`PICTURE_KINDS`). Its longitude is read across the map's seam from whichever of two readings does not jump
  there, so no line of the smallest level shows at 180 degrees. A body at the hole is no shape: it is the
  scene's planet (`planet`, docs/scene.md "A planet in the hole's stead"), set by keys, lensed, hidden and
  taken as the scene's laws say; a globe is for a ball the scene cannot hold, one away from the hole or a
  second one.
- **The viewer's tilt of a phone** (`src/lib/device_tilt.ts`) reaches a frame as `SceneInput.tilt` and the
  shapes' `tilt`, -1..1 each way: where the eye has moved beside the screen, measured as one rotation from a
  rest that follows the phone over a few seconds, so an upright or sideways phone has no angle that jumps. The
  film mode hands it to the player (`setTilt`, through a reel to its clips) while a film is open, the page's
  own scene takes it too, and reduced motion keeps both still; Safari asks for it at a click on Play
  (`askDeviceTilt`). A globe's camera swings round it by its `parallax`, the scene's planet by Planet's Tilt
  Parallax (`planetParallax`, in `turnPlanet`), and the flat sky slides the other way by Tilt Parallax
  (`u_skyShift`); a render never sets it, so with it at 0 every frame is the render's, and a still or a
  preview cannot show it: it is checked on the live page with `deviceorientation` events dispatched by hand.
- **A place in metres** (`{ metres: [dx, dy] }`, from the `powers` middle or the point of the frame its `at`
  names) stands on the frame at the frame's size in metres as the tracks left it (`read('frameMetres')` in
  `placeOnFrame`), out of the camera's reach, and a length at it is in metres; a shape whose size is measured
  shows by `seenShare` of it, is drawn no smaller than `least`, and keeps its glow no wider than half of
  itself (`drawGraphics`), so a body at its true size never keeps a halo that outgrows it.
- **A place on the scene** (`{ hole: [dx, dy] }`, in a shape or as a caption's `at`) goes on the frame through
  `holeOnFrame` and `placeOnFrame` in `film_captions.ts`, the one home of that sum, which reads the camera
  from the frame's composite settings; a number given by name is read as a caption's `#{key}` is. A place
  along one of the scene's Sheet Marks (`{ light: share }`, `{ straight: share }`, `{ axis: radii }`,
  `MARK_ANCHORS` in `film.ts`) is read from the marks as the scene last laid them (`scene.frame.marks`), so
  words and shapes stand at what physics placed without a hand-placed coordinate; a new thing the scene draws
  that a film should point at gets such a name, never a coordinate a script works out. A place in the space
  round the hole (`{ space: [x, y, z] }`) is a point of the hole's own space in the hole's radii from its
  middle (Well Width divided out), x and y as a sheet place's and z up off the hole's equator, seen by the
  sheet's camera through `sheetAroundPoint` in `space_grid.ts`: it does not lie on the drawn well, so a body
  falling in three dimensions falls toward the hole's middle, not down a diagram's funnel, and the camera can
  zoom, pan and tilt round it; the script works out the body, never the camera. A solid that falls into the
  hole is the shape `body` (`film_body.ts`), not lines a script moves: the scene cuts the solid's faces into
  small triangles, drops every point of it from rest on its own radial line by the radial geodesic of a
  Schwarzschild hole, and draws it as the camera would see it, lit by each piece's own normal, farthest first.
  Seen means three things, each a knob that is 1 at the real thing: by the camera's clock (Schwarzschild time
  plus the light's way out, `seenTimes`), so the body slows and freezes flat against the horizon and never
  crosses it (`pace` runs that clock); along the bent rays that reach it from the camera, solved exactly in
  Carlson's form as the Ray Traced lens solves them, with the second picture round the far side (`lens`); and
  dimmed and reddened by its light's shift, gravity's and the fall's Doppler, as g^4 (`redshift`). The physics
  runs in r_s, the space in the hole's radii, which on the frame is the shadow's: b_c = sqrt(27) / 2 r_s
  (`R_S_PER_RADIUS`). The camera's place comes from the sheet's pose, so a body needs no script's sum of where
  the camera stands; a film sets only the solid, where it starts, its reach, its turn, the pace of its fall
  and the two knobs. Only the pieces facing the camera are drawn, and a body under a fade is drawn whole on a
  layer of its own and laid over the frame at the fade's alpha, so its pieces never show through one another;
  a stroke's keys (width, dash, glow, fill, draw, seen, least) mean nothing to it and are refused.
- **What crowds the words is measured as the frames are drawn** (`FrameCrowd` in `film_captions.ts`): each
  shape hands the crowd the strokes it drew on a frame, each caption checks its block against those, the
  blocks drawn before it and the places of each platform the film is made for, and a meeting is kept once with
  its first and last second; a caption too faint over the picture under it is kept with the worst contrast it
  read at. The preview, the render and `review.mjs sheets` print them as `Crowded:` lines and the manifest
  carries them for the reviewer, so the machine finds a label run through by a path, laid over another, under
  a platform's buttons or lost on a bright sheet before an eye must. A reel's player gathers each clip's lines
  as the clip's player goes, moved to the reel's seconds (`crowded` in `reel_render.ts`). A new thing drawn
  over the frame in strokes hands them to the crowd as the shapes do; a film without captions measures
  nothing.
- **A film made for the vertical platforms** (`platforms`, `src/lib/platform_zones.ts`) keeps its words out of
  what Instagram Reels, TikTok and YouTube Shorts lay over it: each platform is a few rectangles in shares of
  a 9:16 frame (header, buttons, the post's name and caption), the one home of those numbers, with the sources
  they were read from and why they are the organic measurements and not the ad specs. The subtitles stand in
  the middle all of the film's platforms leave free (`freeMiddle`), and every caption is checked against the
  rectangles as it is drawn. A frame of another shape (a square or wide render, a `fitScreen` film refitted to
  a desktop stage) stands whole in the platforms' 9:16 screen, as large as it fits, between bars, so each
  rectangle is carried onto the picture and cut at its edges, and one that lies on a bar alone takes nothing
  of it (`zonesOnFrame`): a wide frame's subtitles keep to its bottom, since the platforms' captions fall
  under the picture, and clear of the buttons beside it. A new platform is an entry there; the audit holds
  that the guide names it.
- **Words read against the picture under them** (`measureLight` in `film_captions.ts`): the frame, as it
  stands under the captions (the scene, the fade and the shapes), is copied on the graphics card to a grid 64
  cells wide and read from a canvas of its own, so the frame's canvas is never read back and stays on the
  card. A caption's contrast is the luminance of its dimmer colour (the accent too, when a term is stressed or
  a word said in it, but for a box) against the brightest tenth of the cells under its plate (`MIN_CONTRAST`
  3:1, WCAG's least for large text, told among the `Crowded:` lines; measured four times a second of the film
  for the note alone, by a preview and a render: the film mode tells no one, and its players measure nothing
  for it, `measure` in `createFilmPlayer`), and `"plate": "auto"` makes the plate at each frame as dark as
  `PLATE_CONTRAST` (4.5:1) needs, from that frame alone, so a seek, a preview and the render draw the same
  plate. The reading waits for the frame to be drawn: on the development machine a render of 180 frames at
  1080x1920 with automatic plates on screen took 1.8 to 1.9 s against 1.1 to 1.2 s with fixed ones, about 4 ms
  a frame while one shows; the copy's smoothing made no difference (1.7 s at its lowest). The page's own scene
  (`?live=`) draws its words on a canvas over the scene's, which holds no picture, so it measures nothing and
  draws no automatic plate (`picture` false in `drawCaptions`). A faint note names the cure that helps: an
  automatic plate, a darker place when that plate is at its darkest, lighter words when the words are dark.
- **The narration as subtitles** (`speech`, `subtitles`; `planSubtitles` in `film.ts`): the film's speech is
  cut into pieces by `src/lib/speech_chunks.ts`, which `scripts/voice.mjs` imports as it is (it imports
  nothing and uses only types Node strips) to write the SRT and VTT, so the film and the platforms' players
  break by the same rules: the breaks that cost least over the whole line, a sentence's end free, a clause's
  end or a pause cheap, a word that leans on the next (a preposition, a conjunction, a negation, a word of
  degree: "так | сильно") dear unless a sign closes it ("Это так."), a piece shorter than 0.9 s or longer than
  5 s dear, at most `lines` lines of `chars` letters, the lines evened out. The SRT's lines hold 42 letters
  (`PLATFORM_ROOM`); the film's hold what its frame's width takes at the subtitles' size, and never more than
  those 42 (`SUBTITLE_MEASURE`), past which the eye runs too far along a line: a frame wide enough for them
  (16:9, 4K) shows the SRT's own pieces, an upright one shorter lines. Their size and the height they stand at
  go by the frame's shape (`uprightness` in `film.ts`: 0.05 of the short side and the top of the lowest fifth
  at 9:16 and taller, 0.042 and the bottom margin at 16:9 and wider, between them by the logarithm of the
  shape), so a square, a tablet or a stage resized through the square takes a size between and no step.
  `timeChunks` shows each piece from a tenth of a second before its first word until the next one when the
  silence between them is under 0.8 s, so the words do not blink. Each piece is a caption of its own
  (`subtitle`, named by its second in a `Crowded:` line), its block standing on its y by its last line, the
  word being said stressed through `spoken`; the timeline holds the line of speech, not its pieces. A script
  reads a voice's words without a word of its own: a `say:<line>` mark adds the line from `input.words`, which
  `voice.mjs` writes. In the film mode a subtitle's letters stand no smaller than `SUBTITLE_LEAST_PX` (14 CSS
  pixels) on the screen (`setSubtitleFloor`, which `film_session.ts` works out from the stage as it shows the
  canvas, at every resize, and hands down through a reel to its clips): the frame's own share is right for the
  frame at its size, and a wide film on a phone held upright would draw them at 9 px. A render, a preview and
  Save MP4 set none and keep the film's own size, so this is the one place where a frame of the film mode is
  not the render's while the viewer leaves it alone. In the page's own scene (`?live=`) the page's words over
  the scene, the hints and the hole's anchor notice, step aside while the film plays (`inScene` in the film
  store), since its words stand where they do.
- **Words timed and stressed** (`revealAt`, `spoken`, `emphasis`, `emphasisAt` on a caption): a unit of a
  reveal (a line as written, or a word) arrives at its own second when it has one, else unit k of n at k / n
  of `revealOver`; a word is counted as the plan counts it (`captionWords`), so a list of seconds that does
  not count them is refused. An emphasis plays over a word or a whole stressed term, drawn once for the term
  by its first piece (the line under it, the box behind it, the colour running across it), and a growing term
  swells about its own middle by no more than `GROW_ROOM` of a space, so the line around it never moves.
- **Words a viewer cannot read are a note of the plan** (`planFilm`): a caption is whole for its time less one
  fade, and that must reach `READ_FIND` plus its letters over `READ_PACE` (0.8 s and 17 a second, a quick
  reader); one whose strength is a value of its own (a counter's numbers) or that arrives a piece at a time is
  its author's. A label that rides a body through a fast zoom fails it first: the cure is a stop in the zoom,
  not a shorter label.
- **Captions** (`src/lib/film_captions.ts`): a line wider than the frame breaks at its spaces (`fitCaption`,
  worked out once per caption), except a subtitle's, whose lines are the plan's and never break again: on a
  frame narrower than it was cut for (the page's own scene in a narrow window) or in letters wider than the
  plan counted, its letters shrink, so it keeps its lines; words in a face that lacks their letters go to the
  bundled face that has them (`faceFor` in `film.ts`: of the display faces only Unbounded has Cyrillic),
  because a fallback to the machine's own face would make the same film a different video elsewhere.
- **A caption's text is written as popular science is** (`src/lib/caption_text.ts`, read once by `planFilm`):
  a mark is a sign with a brace right after it, so plain text's own underscores and asterisks are never marks
  (`_{s}` lowered, `^{2}` raised, `*{term}` in the accent colour, `#{key:1}` a number read from the film at
  that second: the caption's own `values`, the film's `seconds`, or any number of the scene after the tracks).
- **The fonts**: behind every bundled face stand Noto Sans, Noto Sans Math and Noto Sans Symbols (Greek,
  mathematics, the signs of the Sun and the planets), in `public/fonts`, each declared in `index.css` with
  only the characters the faces before it lack, so a caption loads no file it will not use and the page none
  at all. `COVERED` in `caption_text.ts` is every character those files hold, read from their character maps;
  the note about the machine's own face goes by it, so a new font file means a new `COVERED`.
- **The layout**: a caption of one line without marks is drawn as one string; a line with marks, a caption
  that arrives a letter, a word or a line at a time (`reveal`), and one with `align` are drawn piece by piece
  from one layout (`layOut`). A caption with a live number is laid out again when its words change and keeps
  the block of its widest number (`steady`), so nothing shakes as digits change.
