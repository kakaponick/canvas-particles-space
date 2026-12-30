# Films

The rules for the code that makes films: before a change, read those of the code it touches, and end on "Verify". *Gated*, *deterministic* and the scene's invariants are `CLAUDE.md`'s, the
laws of the scene a film draws `docs/scene.md`'s.

| The code | Its rules |
|---|---|
| The film and its plan: `src/lib/film.ts`, `film_events.ts`, `film_powers.ts`, `film_track.ts`, `agent_values.ts`, `opening.ts`, the title's sprite (`title_sprite.ts`, `title_draw.ts`, the scene's `useTitle`) | [film_rules/plan.md](film_rules/plan.md) |
| The film's scene and its player: `film_play.ts`, `film_render.ts`, `film_live.ts`, `film_session.ts`, `film_mode.tsx`, `films_card.tsx`, `film_player.tsx`, `film_ui.ts`, `film_library.ts`, `film_timeline.ts(x)`, `timeline_store.ts`, `film_store.ts`, `film_programs.ts`, `film_steps.ts`, `film_keep.ts`, `film_lane_edits.ts`, `film_recent.ts`, `film_seek.ts`, `film_dock.ts`, `film_key_editor.tsx`, `film_keep_button.tsx`, `film_save_stop.tsx`, and the mode's shell before its chunk loads (`mode_shell.tsx`, `film_page.ts`) | [film_rules/player.md](film_rules/player.md) |
| A render that stops goes on: `render_copy.ts` | [film_rules/resume.md](film_rules/resume.md) |
| One shot over several cards: `film_parts.ts`, `film_walk.ts` | [film_rules/parts.md](film_rules/parts.md) |
| Over the frame (fade, shapes, captions, subtitles, inset, tilt): `film_inset.ts`, `film_graphics.ts`, `film_globe.ts`, `globe_*.ts`, `air_light.ts`, the globe's map scripts (`films/pictures/`: `earth_map.py`, `earth_pieces.py`, `fine_ground.py`, `pacific_clouds.py` with `pacific/`, `photo_light.py` and `photo_place.py` with `photos/`), `film_body.ts`, `film_captions.ts`, `caption_text.ts`, `speech_chunks.ts`, `platform_zones.ts`, `device_tilt.ts`, `public/fonts`, `index.css` | [film_rules/frame.md](film_rules/frame.md) |
| The films of the repository: `films/README.md`, `scripts/films.mjs` | below |
| Scripts: `film_script.ts` | below |
| Reels: `reel.ts`, `reel_render.ts` | below |
| Encoding and output: `encodeVideo`, `encodeLocally`, `frame_pack*.ts`, `mcp/local_*.cjs` | below |
| The `space` MCP server: `mcp/space_mcp.mjs`, `mcp/film_reader.mjs`; a film told in numbers: `film_watch.ts`, `picture_numbers.ts`; variants: `film_variants.ts` | below |
| Narration: `scripts/voice.mjs`, `scripts/drama3_*` | below |

## The films of the repository

- **`scripts/films.mjs` is the one finder** of films (`findFilm` by a folder's name, `filmFiles` for every
  playable file, which the library's globs in `film_library.ts` match): a script that looks for films imports
  them. A new key of `meta.json` goes into `META_KEYS` there and into `films/README.md`.
- **The page holds only each film's title, kind and file**, as named imports, and fetches the rest of all of
  them in one chunk as the films' card or the palette opens (`loadLibraryDetails`).
- **The library tells a film's length and a reel's scenes and shows its still**, none read as the page runs:
  the length and the scenes' names and starts are planned as the page is built, by the page's own planners over every film's file and a
  reel's clips (`scripts/film_lengths.mjs`, `virtual:film-lengths` of `vite.config.ts`, `film_scenes.ts`; a film that does
  not plan has none), and the still is `public/films/<folder>.jpg`, drawn by the film server
  (`scripts/film_stills.mjs`, whose check `pnpm lint` runs). A shelf is in the order its user picks,
  kept with the film store's choices: the newest first, by title, or the shortest first.
- **The library lists the newest first by `created`**, which the build reads (`filmTimes` in
  `vite.config.ts`): a film without it goes last rather than failing the build, a scratch film (no
  `meta.json`) by its file's date on disk.

- **A film is told on a page by `scripts/film_card.mjs`**: what the planners know (`tellScenes` of `film_reading.ts`)
  is read each time, what only the eye knows stands in the film's `seen.md` with a print of each scene's clip and
  of the files it draws from. Whatever a card should say that the plan holds goes into `tellScenes`.

## Scripts

- **A script is the film's JSON, said shorter** (`src/lib/film_script.ts`): it plays the film forward on a
  cursor of time, so the film lasts as long as what was played. `writeFilm` runs it in the page and returns
  the object `planFilm` takes, and only that JSON reaches the renderer: a new ability enters the film format
  first, then gets its word in `SCRIPT_WORDS`, told in `SCRIPT_GUIDE`.
- **A value's moves become keys when the script ends** (`writeKeys`): an ease is one key, a spring or a
  function `BAKE_RATE` linear keys a second, and two moves of one value at once are refused, naming both lines.
- **A script's chance comes from the film's seed**, `Math.random` included, so the same script is the same
  film.
- **A word that reads the film it is writing** (`pulsar`, `film_pulsar.ts`) plans the moves of `PULSAR_KEYS` written so
  far; a later move of one at a second already read is refused, naming both lines. A new setting that turns or places
  the star, shapes its beams or moves the camera joins that list in its own change: a move of a key outside it is read
  as never made, and no check names it.
- **A mistake names its line**, found on the stack through the script's `sourceURL`; a grammar mistake gets
  its line in the MCP server (`vm.Script`, which reads and never runs), since the page's engine gives none.
- **The audit plans every word**: the guide tells each word and its example plans without a note, a script and
  its JSON give one plan, and a script moves everything a film moves.

## Reels

A reel is several films in one video (`src/lib/reel.ts`, `src/lib/reel_render.ts`): a description with
`clips`, taken by the same commands and tools as a film.

- **A reel draws nothing itself**: each frame is drawn by the clip's own player and copied to one canvas (two
  players in a dissolve, the second laid over by its share; black is a fill), which goes to the same
  `encodeVideo`. A clip draws in a reel the frames it draws alone, with the same seed and steps.
- **A kind of clip** is one entry in `CLIP_READERS` (read and plan) and one in `CLIP_PLAYERS` (make its
  player); the audit fails until it has a film to plan.
- **A player is made when its first frame is near and disposed after its last**, so only a dissolve holds two
  scenes (four when both clips loop); one that cannot get its second scene plays through black with a note. A
  clip given as a path is read by the film server, never by the page.
- **A looping clip plays once in a reel**: its start grown from its own last seconds, its end dissolving
  toward that start, so a reel of one looping clip is still the film's own bytes. The film mode's loop button
  takes a reel back to its first frame through a new player.
- **A reel that is one looping film shown whole from a cut** (`loops` in `planReel`, how a narrated film is
  kept, its voice's words in the clip's `input`) opens with its loop on and goes round as that film does: frame
  0 after the last goes to the clip's own player (`wraps` in `createReelPlayer`), which carries on from the
  scene the end dissolved into. A seek to frame 0 there remakes the clip's player and stalls the seam.

## Encoding and output

- **A film is encoded by WebCodecs** through `mediabunny`, imported only when a film is rendered. The card's encoder takes only a frame size and rate it offers together, so
  `hardwareRate` finds one it takes and the encoder is told that rate (the frames carry their own times).
- **The card's encoder is driven by a quantizer per quality** (`QUALITY_QUANTIZER`), since told a bitrate it
  holds one picture whatever the budget; the software encoder keeps the bitrate, counted for 60 fps at most
  (`BITRATE_FPS`). A stream above the level the browser's encoder names gets the true one in the decoder's
  description (`raiseAvcLevel`). The speeds measured, and what was tried and found of no use, are above
  `encodeVideo`.
- **The film server encodes outside the browser where the machine lets it**: Chrome cannot hand frames to
  another program, so the server's browser is then Electron (`mcp/local_host.cjs`), whose page gets
  `window.spaceEncoder` (`mcp/local_encoder.cjs`: ffmpeg on `h264_nvenc`, on Linux on `libx264` where the card gives
  no encoder). `encodeLocally` feeds it, the workers of `frame_pack.ts` turning the finished frames into NV12 on the card
  and reading them back a few frames behind. It replaces `encodeVideo`'s encoder alone, so every kind of film
  goes through it.
- **The machine is set up by hand, once**: Electron in `~/.space-film/electron/` and an ffmpeg with
  `h264_nvenc` at `~/.space-film/ffmpeg` or on the `PATH`, or the two named by `SPACE_ELECTRON` and
  `SPACE_FFMPEG`. `findLocalEncoder` tries one frame, and with none to take it leaves the film to
  Chrome; `SPACE_BROWSER_ENCODER=1` asks for Chrome on a machine with both.
- **The two give the same frames, not the same file**: ffmpeg spends the bitrate a quality names, on the
  processor, like the card's browser encoder, what the picture takes at one quality, and ffmpeg writes the video range where Chrome
  writes the full one, each saying so in the stream.
- **A render through the MCP server is never held in the page**: the file is sent as it is encoded, a piece at
  a time with its place (`upload`, `at`), the server writing each in place, and room for the index is kept at
  the start (`fastStart: 'reserve'`, which needs every track's packet count), so the file plays before it is
  whole and its size is not bound by the tab's memory. The encoder outside the browser writes the file itself,
  at the path the server names (`local`). Only a film saved by hand with `download` is put together in the
  page.

## The `space` MCP server

`mcp/space_mcp.mjs` (in `.mcp.json`) holds the film tools. An agent draws by `space.mjs`, on a shared pod
(`docs/checks.md`, "The shared pods"), and calls the first three here: `space_guide`, `space_describe`,
`space_check` (the film read back as a timeline, without drawing), `space_preview` (a contact sheet, one frame
a shot; with `still`, one frame at the film's size, a poster; with `variants`, the film once for each patch of
settings) and `space_render` (the mp4, with an optional
audio file under it). Each takes a film as JSON (`film`) or a script (`script`, with `input`); a reel's clips
given as paths are read by the server. The page draws through `window.space.film`, which also answers in the
console of any page opened with `?agent`.

- **It serves the `dist/` beside it**, on a pod the page built from the tree sent there. It keeps one browser
  (`studio.mjs`: headless Chrome, or Electron where it encodes outside the browser), driven over its DevTools socket; the
  client speaks JSON-RPC lines on stdio.
- **On a pod a still or a preview of `space.mjs` comes from a browser that stands between calls** (`warm_browser.mjs`), or as
  it was drawn before; a render and every other client open their own.
- **What only reads a film is answered from Node** (`mcp/film_reader.mjs`: guide, describe, check): the sources bundled
  as they stand, no browser, no turn. A film's script is somebody's program, so it runs in a process that may read its
  bundle and nothing else, and is killed when it does not end.
- **A drawing is told in numbers beside the picture** (`Picture:`; `film_watch.ts` reads the frames,
  `picture_numbers.ts` works them out, held by `scripts/laws/picture.mjs`): a preview's frame by frame with the
  scene's particles, a render's over every frame. The frames are read back 64 to a sheet, since a read a frame holds
  the drawing; a new number is worked out of the same cells.
- **A tool that draws takes the machine's turn** (`DRAWS`, `takeTurn` in `scripts/turn.mjs`): preview and
  render do. The server starts its browser and loads the page before
  taking the turn (`getReady`).
- **Every wait is told** when it begins and ends, as the call's progress or on stderr (`space.mjs`); so is the newborn's past a film's field is carried through
  before its first frame (`film.progress()`: `past`, `pastSteps`, `pastWords`; docs/scene/birth.md, "The
  field is born as the stream"), on stderr every `PAST_TOLD_EVERY_MS`.
- **The shaders a browser compiled are kept for the next one** (`layShaders`, `keepShaders`): its profile's
  `GPUCache` is kept in the temporary folder (`space-film-shaders`; Electron and Chrome, each by Vulkan, which draws
  the previews, and by Direct3D 11, which draws the renders, `WAYS`, have a folder apiece) and
  laid into each new profile, and nothing else of a profile reaches the next browser. A browser is asked to
  leave before it is killed, so it writes down what it compiled. Kept programs draw byte for byte what new ones draw.

## Narration

A narration is made outside the page by `scripts/voice.mjs`, whose header gives its jobs; the `film-voice`
skill is the how-to.

- **A take is named by what made it** (profile, seed, engine, its fields, the line) and kept in `films/voice/`,
  out of git, so only a changed line is spoken again. A one-script film's takes are named by its `delivery`, so
  a film whose engine fields are its delivery passes them as the delivery.
- **A line is written once, in the clip that says it**: a reel's lines are read from its clips (`linesOfReel`),
  a one-script film's from its `LINES` (`readReel`).
- **A word's seconds are the line's own words matched to what the recognizer heard** (`wordTimes`), so
  subtitles show the line as written at the seconds the voice says it; a take the recognizer cannot write down
  is spread by its letters, and said so.
- **A rented machine lives for the speaking alone** (`servers`, `scripts/drama3_*`, for a model this card
  cannot hold): a spoken take needs no machine, and the pod deletes itself at its `--deadline` should the
  process that rented it die first.

## Verify

A change is done when each check that applies passes:

- Two previews with one seed are the same bytes, and a rendered mp4 plays (`<video>` in Chrome, or
  mediabunny's `Input` in Node for its tracks).
- A change to the encoders or what feeds them: a film renders with `SPACE_BROWSER_ENCODER=1` and without,
  every frame there, and a frame taken from each file is the still of its second, not its neighbour's (38 dB
  and more against the still at 1080p, about 31 for a neighbour).
- A change to reels: a reel of one clip previews to the film's own bytes.
