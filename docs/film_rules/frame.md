# Films: over the frame: fade, shapes and captions

The rules of what a film lays over its frame (docs/films.md says which code they hold). The code's comments
say how each works and hold its numbers; these are what a change keeps.

Over the finished frame lie, from below: `fade`, a share of black (`filmFade`, drawn in `film_render.ts`), the
shapes, the captions. Shapes and captions share one 2D canvas, never the scene's; the page has no captions.

## Shapes

- **A kind of shape is declared once in `film.ts`** (`GRAPHIC_KINDS`, its keys in `GRAPHIC_KEYS`, read by
  `readGraphics`; drawn by `film_graphics.ts`); the audit holds that each plans with every key and that the
  guide tells it. A film without shapes never calls into that module.
- **Pictures are decoded before the first frame**; the film server hands the page a path on its machine under
  a one-off token, as it does a sound file.
- **A picture's frames dissolve as a sum** (`dissolved`): two frames weighed by their shares on a canvas of their
  own, so an edge only one of them covers is as faint as its share. A prop's picture is written by
  `scripts/prop.mjs`, which `pnpm lint` holds to its script.
- **A line whose places all lie on the sheet** (`{ sheet }`) is laid along the sheet, sunk into the wells as the
  surface is (`onSheet`); a place with a `shift` stands at its point on the frame, so a line with one is drawn
  on the frame.
- **A globe is a shape drawn in 3D** (`film_globe.ts`, its draw `globe_draw.ts`, which the scene's Earth shares: docs/scene/earth.md) on a WebGL 2 canvas of its own, which holds only the piece
  of the ball and its air on the frame (a near planet is wider than a canvas may be), laid on
  the shapes' canvas as a picture, so the scene's renderer and texture units never see it. Its canvas, programs and
  the air's maps are made with the first globe and kept for the page's life, a world's map as it is first drawn; every
  picture it names is read before the first frame as a picture is, by its line in `graphicPictures`. All sixteen of a globe's
  texture units are taken: a new picture of it shares one, as the pieces of `near` are the layers of one texture, a
  piece's own `water` that layer's alpha (`globe_near.ts`), and `photo` lies on the unit of the lights or of the sea, whichever the globe has none of.
- **One law serves both views of a globe**, from far off and from an `orbit`: the air, the clouds (`globe_clouds.ts`) and the sea
  (`globe_sea.ts`) take the ray `rayAt` gives (`src/lib/globe_view.ts`) and never ask which view it is. A change to one is looked
  at in both.
- **A globe's sea is a law of its waves** (`globe_sea.ts`, whose header gives it): the wind alone sets the road's width
  and its patches, so a road that looks wrong is held against the day's wind before the code. `scripts/laws/sea.mjs`
  holds the share of light it sends back; its picture is looked at beside iss064e002941 (a low sun) and iss064e052447
  (by day), whose shots `craft/shapes.md` gives. A globe with no `sea`, and a pixel with no water, run none of it.
- **The globe's shaders are built by its first frame alone** (`lab.mjs shaders` builds the scene's), so a change to one is proved by
  stills of the shots of `craft/shapes.md` beside their photographs, and its cost measured by `node scripts/globe_cost.mjs
  <film>` (the clouds' own passes, laid before the globe's draw, are not in it). A shader with integer code declares `precision
  highp int`: without it a card may hash in 16 bits, which the laws, run in Node (`readGlsl`), do not show.
- **A globe's edge is lit by its air alone, a `photo` over it aside** (`air`; `src/lib/air_light.ts`, whose header gives the law and what it leaves
  out). Neither the code nor a film draws a rim, a glow or a layer's band over it; how a film shows more of it: the
  skill's `craft/shapes.md`. A change of the law or of its colours is looked at beside photographs, the globe without `photo`. The space station's,
  `https://images.nasa.gov/details/<id>`: by day iss064e052447 and iss028e014970, at sunset iss023e057948, at sunrise
  iss040e008344. The whole Earth's on the day of the map, 3 April 2025, the same clouds and all:
  `https://epic.gsfc.nasa.gov/?date=2025-04-03`, whose sands, seas and woods the globe's are read against place by place.
- **A globe's clouds are a volume** (`clouds`; `src/lib/globe_clouds.ts` and its parts, whose headers give the laws): a ray goes
  through their density, and the sun's light is followed through it. Their shape is the maps'; the noise adds only what is
  finer than the maps' pixel. A cloud that looks wrong is mended in the script that made its maps (the next rule) or in the light,
  never by a shape drawn over it. A change of the light holds `scripts/laws/clouds.mjs` (a Monte Carlo of the slab) and is looked at
  in the ISS064-E-2941 shot of `craft/shapes.md`, which wears no `photo`, beside the photograph. Then what was fitted through that light is made anew:
  the thicknesses, by `films/pictures/pacific_clouds.py` from its step `sheets` on a pod that still holds `/tmp/pacific`, whole on a new one;
  after them the photographs' light (below).
- **The clouds' maps are measured, never painted**: by `films/pictures/earth_pieces.py` from satellites, by
  `films/pictures/pacific_clouds.py` from the station's photographs; the words over each function are its rules. Before a
  photograph's light is fitted, its XMP is read: Camera Raw's Highlights slider compresses the bright clouds, and the vignetting
  is still there unless a lens profile was applied (`surfaces` in `pacific/state.py`). Toward the horizon the high layer ends
  where a ray over its top still meets the ground: past that it stands as a second horizon.
- **A photograph's light is laid over the globe's own** (`photo`; `src/lib/globe_photo.ts`, whose header gives the law; its camera is held by
  `scripts/laws/photo.mjs`): its picture holds how many times brighter the photograph is than the globe drawn from the same place, and multiplies the light
  after the print's `clear`, before the rest of the print. Any change of what the globe shows there makes it stale, and once the maps are made anew
  `films/pictures/photo_light.py` is run again for each name the change reaches: the clouds' light `pacific sunset`, the sea's these and `nile`, the
  air's or the print's own code all four, a map or a shot's print those whose `films/pictures/photos/<name>.js` names it. At its own place it matches whatever the globe does
  wrong, so it is judged from another, without `photo` and with it, beside a photograph it was not made from: `pacific` in the ISS064-E-2938
  shot of `craft/shapes.md`, `nile` in the ISS064-E-52447 one. Both stand 200 to 350 kilometres off, farther than a film wears it, and the edge of its frame shows
  there. Done when the one with it stands nearer the photograph; `sunset` and `earth` have no second photograph, which the report says.
- **A body at the hole is a planet of the list**, not a shape (`starSystem` with `face` `planet`, docs/scene/planet.md), and an Earth that fills the shot the scene's own (`earth`, docs/scene/earth.md); a globe is for a ball the scene cannot
  hold, away from the hole or a second one.

## Places

- **A place on the scene** (`{ hole: [dx, dy] }`, in a shape or a caption's `at`) goes on the frame through
  `holeOnFrame` and `placeOnFrame` in `film_captions.ts`, the one home of that sum.
- **A place along a Sheet Mark** (`{ light }`, `{ straight }`, `{ axis }`, `MARK_ANCHORS` in `film.ts`) is read
  from the marks as the scene last laid them (`scene.frame.marks`), so words and shapes stand at what physics
  placed. A new thing the scene draws that a film should point at gets such a name, never a coordinate a
  script works out.
- **A place in metres** (`{ metres: [dx, dy] }`) stands at the frame's size in metres as the tracks left it,
  out of the camera's reach; a shape measured in metres shows by `seenShare`, is drawn no smaller than `least`,
  and keeps its glow no wider than half of itself.
- **A place in the space round the hole** (`{ space: [x, y, z] }`, in the hole's radii from its middle) is seen
  by the sheet's camera (`sheetAroundPoint` in `space_grid.ts`), not laid on the drawn well, so a body falls
  toward the middle and the camera can zoom, pan and tilt round it: the script works out the body, never the
  camera.

## A falling body

- **A solid that falls into the hole is the shape `body`** (`film_body.ts`, whose header gives its physics),
  not lines a script moves: each point falls by the radial geodesic of a Schwarzschild hole, seen by the
  camera's clock (`pace`), along bent rays (`lens`) and through its light's shift (`redshift`), each knob 1 at
  the real thing. A film sets only the solid, where it starts, its reach, its turn, the pace and the knobs; the
  camera's place comes from the sheet's pose.
- **Its rays are the main thread's, in every frame shown**: two a point, some 2 400 a frame at `MAX_PIECES`. Each is
  found by a secant from the point before (`rayTo`), in the one number its sweep runs nearly straight in, 3 to 5
  sweeps a ray, each in closed form: 4 to 5.5 ms a frame of a film whose cube falls into a hole in Node on the Ryzen 7 5700X3D. A sweep
  integrated in steps, or a ray found by halving, takes the frame past a 60 Hz one's 16.7 ms.
- **Only the pieces facing the camera are drawn**, face by face and `PATH_PIECES` of one colour a path, and under a fade the body is drawn whole on a layer of its
  own laid over at the fade's alpha, so its pieces never show through one another. A stroke's keys mean
  nothing to it and are refused.

## An inset: a second camera

- **An inset is a camera and a window** (`film_inset.ts`): its `settings` and `tracks` are the camera's alone (`INSET_KEYS`, read off
  the specs, so a new camera setting joins it unasked), and what it leaves out is the film's at that second. A setting
  of the matter or the look in it is refused by name: both views show one matter in one look.
- **It is laid at every step** (`layInset`, called by `film_play.ts`), warm-up included, so its camera's motion is a film's as the
  first's is, and drawn from as long before `from` as its trails take to fill.
- **Its programs are the film's** (`filmPrograms` joins both cameras'), and a change of it needs a new player (`retrack`).
- **Over it lie the film's fade, shapes and captions, not under**: the scene hands over one finished picture. The title and
  the letterbox are the first view's.
- **The page's own scene leaves it out** (`film.live`), and the timeline has no lane for it.

## The phone's tilt

- **The viewer's tilt of a phone** (`device_tilt.ts`) reaches a frame as `SceneInput.tilt` and the shapes'
  `tilt`: the film mode hands it to the player while a film is open (`setTilt`, through a reel to its clips),
  the page's own scene takes it too, reduced motion keeps both still, and Safari asks for it at a click on Play
  (`askDeviceTilt`).
- **A tilt moves the view, never the render**: a globe swings by its `parallax`, a planet of the list with its own sun by Planet's
  Tilt Parallax, the flat sky by Tilt Parallax. A render never sets it, so a still or a preview cannot show it:
  it is checked on the live page with `deviceorientation` events dispatched by hand.

## What crowds the words

- **What crowds the words is measured as the frames are drawn** (`FrameCrowd` in `film_captions.ts`): each
  shape hands the crowd the strokes it drew, each caption checks its block against those, the blocks before
  it and the film's platforms' places, and each meeting is kept once with its first and last second. The
  preview, the render and `review.mjs sheets` print them as `Crowded:` lines, and the manifest carries them
  for the reviewer.
- **A new thing drawn over the frame in strokes hands them to the crowd** as the shapes do. A reel's player
  gathers each clip's lines at the reel's seconds (`crowded` in `reel_render.ts`); a film without captions
  measures nothing.
- **A film made for the vertical platforms** (`platforms`) keeps its words out of what Instagram Reels, TikTok
  and YouTube Shorts lay over it: `platform_zones.ts` is the one home of their rectangles and sources. The
  subtitles stand in the middle all the film's platforms leave free (`freeMiddle`), and every caption is
  checked against the rectangles as it is drawn; a frame of another shape carries them onto its picture as it
  stands in the platforms' 9:16 screen (`zonesOnFrame`). A new platform is an entry there; the audit holds that
  the guide names it.

## The words' light

- **Words read against the picture under them** (`measureLight` in `film_captions.ts`): the frame under the
  captions is copied on the card to a small grid read from a canvas of its own, so the frame's canvas is never
  read back.
- **Too faint is a `Crowded:` note** below `MIN_CONTRAST`, told by a preview and a render alone (the film mode
  measures nothing for it), naming the cure that helps: an automatic plate, a darker place, lighter words.
- **`"plate": "auto"` darkens each frame's plate to `PLATE_CONTRAST`** from that frame alone, so a seek, a
  preview and the render draw the same plate. The page's own scene (`?live=`) draws its words over a canvas
  that holds no picture, so it measures nothing and draws no automatic plate (`picture` false in
  `drawCaptions`).
- **A rounded block is drawn by `fillRounded`** (`film_captions.ts`), under a caption, a word or a plot alike, its
  `fillStyle` a plain colour: its path (`roundRect` or arcs) filled on the film's own canvas leaves a dark line a pixel wide
  round everything drawn since the picture, not round the block, in a browser that smooths a canvas by four samples over
  Vulkan. A viewer's may; a pod's is told not to (`SMOOTHED_BY_SHARE` in `mcp/studio.mjs`), so its stills show no such
  line whatever is drawn.

## The narration as subtitles

- **The film's speech is cut into pieces by `speech_chunks.ts`** (`speech`, `subtitles`; `planSubtitles` in
  `film.ts`), which `scripts/voice.mjs` imports as it is to write the SRT and VTT, so the film and the
  platforms' players break a line at the same words. It imports nothing and uses only types Node strips.
- **The film's lines hold what its frame's width takes, never more than the SRT's** (`SUBTITLE_MEASURE`,
  `PLATFORM_ROOM`): a wide frame shows the SRT's own pieces, an upright one shorter lines. Their size and height
  follow the frame's shape by degrees (`uprightness`), so a stage resized through the square moves them by
  little, never by a step.
- **Each piece is a caption of its own** (`subtitle`, timed by `timeChunks` so the words do not blink), the word
  being said stressed through `spoken`; the timeline holds the line of speech, not its pieces.
- **A script reads a voice's words without writing one**: a `say:<line>` mark adds the line from
  `input.words`, which `voice.mjs` writes.
- **In the film mode a subtitle's letters stand no smaller than `SUBTITLE_LEAST_PX`** on the screen
  (`setSubtitleFloor`, from the stage at every resize, through a reel to its clips), since a wide film on an
  upright phone would draw them at 9 px. This is the one place a frame of the film mode is not the render's
  while the viewer leaves it alone.
- **In the page's own scene (`?live=`) the page's words step aside while a film plays** (`inScene` in the film
  store), since its words stand where they do.

## Captions

- **A reveal's unit arrives at its own second** when it has one, else unit k of n at k / n of `revealOver`
  (`revealAt`); a word is counted as the plan counts it (`captionWords`), so a list of seconds that miscounts
  is refused.
- **An emphasis is drawn once for its term** by its first piece, and a growing term swells about its own
  middle within `GROW_ROOM`, so the line around it never moves.
- **Words a viewer cannot read are a note of the plan**: a caption whole for less than `READ_FIND` plus its
  letters at `READ_PACE`, after one fade; one whose strength is a value of its own or that arrives a piece at a
  time is its author's. A label riding a body through a fast zoom fails it first: the cure is a stop in the
  zoom, not a shorter label.
- **A line wider than the frame breaks at its spaces** (`fitCaption`), except a subtitle's, whose lines are the
  plan's: its letters shrink instead.
- **Words go to the bundled face that has their letters** (`faceFor` in `film.ts`), since a fallback to the
  machine's own face would make the same film a different video elsewhere.
- **A caption's text is written as popular science is** (`caption_text.ts`): a mark is a sign with a brace
  right after it, so plain text's underscores and asterisks are never marks (`_{s}`, `^{2}`, `*{term}`,
  `#{key:1}` a number read from the film at that second, `#{key:life}` what it is in life, in English with its unit).
- **The fonts**: behind every bundled face stand Noto Sans, Noto Sans Math and Noto Sans Symbols in
  `public/fonts`, each declared in `index.css` with only the characters the faces before it lack, so a caption
  loads no file it will not use and the page none. `COVERED` in `caption_text.ts` is every character they
  hold: a new font file means a new `COVERED`.
- **A caption with a live number keeps the block of its widest number** (`steady`), so nothing shakes as
  digits change.
