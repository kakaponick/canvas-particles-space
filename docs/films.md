# Films

The rules for the code that makes films. `CLAUDE.md` holds the words *gated* and *deterministic* and the
invariants of the scene a film draws, `docs/scene.md` the laws of its parts. Fractal films reuse the readers,
captions, caption text and script engine described here, and a reel plays fractal clips; their own rules are
in
`docs/fractal_films.md`. Before a change, read the rules of the code it changes:

| The code | Its rules |
|---|---|
| The film and its plan: `src/lib/film.ts`, `film_powers.ts`, `film_track.ts`, `agent_values.ts`, `opening.ts`, the title's sprite (`title_sprite.ts`, `title_draw.ts`, the scene's `useTitle`) | [film_rules/plan.md](film_rules/plan.md) |
| The film's scene and its player: `film_render.ts`, `film_live.ts`, `film_session.ts`, `film_mode.tsx`, `film_player.tsx`, `film_ui.ts`, `film_library.ts`, and what the page holds of the mode before its chunk loads: `mode_shell.tsx`, `film_page.ts` | [film_rules/player.md](film_rules/player.md) |
| Over the frame (fade, shapes, captions, subtitles): `film_graphics.ts`, `film_globe.ts`, `film_captions.ts`, `caption_text.ts`, `speech_chunks.ts`, `platform_zones.ts`, `public/fonts`, `index.css` | [film_rules/frame.md](film_rules/frame.md) |
| The films of the repository: `films/README.md`, `scripts/films.mjs` | below |
| Scripts: `film_script.ts` | below |
| Reels: `reel.ts`, `reel_render.ts` | below |
| Encoding and output: `encodeVideo`, `encodeLocally`, `frame_pack.ts`, `mcp/local_*.cjs` | below |
| The `space` MCP server: `mcp/space_mcp.mjs` | below |
| Narration: `scripts/voice.mjs`, `scripts/drama3_*` | below |
| Any of it | "Verify", below: the checks a change owes |

## The films of the repository

- **One folder per film** (`films/README.md` holds the layout): `meta.json`, the film's own file, its clips,
  voices, posters and takes, its renders in `out/`, out of git. A film's file names its parts by their path
  from the repository's root, which the film server, the page's library and `bench.mjs films` all read.
  `scripts/films.mjs` finds a film by its folder's name (`findFilm`) and lists every playable file
  (`filmFiles`, which the library's globs in `film_library.ts` match); a script that looks for films imports
  them.
- **`meta.json` records who made the film** (`made`: model, harness, day, what), read by the library (the line
  under a film's title), by `films.mjs list`, and by the evals to come; `brief` and `takes/` are the place of
  attempts at one brief. The page holds only the title, kind and file of each, as named imports, and fetches
  the rest of all of them in one chunk as the film mode opens (`loadLibraryDetails`). The library lists the
  newest first by `created`, which the build reads (`filmTimes` in `vite.config.ts`, so a film without it goes
  last instead of failing the build, and `films.mjs check` asks for it); a scratch film, with no `meta.json`,
  by its file's date on disk. The card of the film in the mode keeps one height for every film, loading or
  not, so switching films moves nothing in the panel; the transport stays, idle, while the next film loads.
- **`films.mjs check`, part of `pnpm lint`, holds the layout**: no film file loose in git at the top of
  `films/`, every `meta.json` with its keys, its kind the kind its file reads as, and every `films/` path
  written in the films, the docs and the scripts present. A new key of `meta.json` goes into `META_KEYS` there
  and into `films/README.md`.

## Scripts

- **A script is the film's JSON, said shorter** (`src/lib/film_script.ts`): JavaScript that plays the film
  forward on a cursor of time (`wait`, `to`, `drive`, `shot`, `caption`, `blast`, `meanwhile`), so no second
  is written by hand, a part of a film is a function, and the film lasts as long as what was played.
  `writeFilm` runs it in the page and returns the object `planFilm` takes; `check`, `preview` and `render`
  take a string as a script. Only that JSON reaches the renderer, so a new ability enters the film format
  first, then gets its word in `SCRIPT_WORDS`, each word told in `SCRIPT_GUIDE`.
- **A value's moves become keys when the script ends** (`writeKeys`): a film's own ease is one key, a spring
  or a function 60 linear keys a second (`BAKE_RATE`); two moves of one value at once are refused, naming both
  lines. A breath (`breathe`) is one repeating track from its second to the film's end: it takes no time,
  returns the seconds of a round, leads in from where the value stands for one round when that is not its
  first end (so the round that repeats starts and ends there), and is a value's last move, so a later move of
  it is refused with both lines; a fractal script takes it too. A script's chance, `Math.random` included,
  comes from the film's seed, so the same script is the same film.
- **A mistake names its line**, found on the stack through the script's `sourceURL`; a grammar mistake gets
  its line in the MCP server (`vm.Script`, which reads and never runs), since the page's engine does not give
  it.
- **The audit holds** that the guide tells every word and its example runs and plans without a note, that a
  script and its JSON give the same plan, that a script moves everything a film moves, and that the lines are
  named.

## Reels

A reel is several films in one video (`src/lib/reel.ts`, `src/lib/reel_render.ts`): a description with
`clips`, taken by the same commands and tools as a film.

- **A reel draws nothing itself.** A third player beside the film's and the fractal's, it has the clip's own
  player draw each frame and copies it to one canvas (two players in a dissolve, the second laid over by its
  share; black is a fill), which goes to the same `encodeVideo`. A clip draws in a reel the frames it draws
  alone, with the same seed and steps.
- **A kind of clip** is one entry in `CLIP_READERS` (read and plan) and one in `CLIP_PLAYERS` (make its
  player); the audit fails until it has a film to plan.
- **A player is made when its first frame is near and disposed after its last**, so only a dissolve holds two
  scenes (four, when the clips on both sides loop); one that cannot get its second scene plays through black
  with a note. A clip given as a path is read by the film server, never by the page.
- **A reel does not loop, and a looping clip plays once in it**: it draws the frames it draws alone, its start
  grown from its own last seconds and its end dissolving toward that start, so a reel of one looping clip is
  still the film's own bytes; the film mode's loop button takes a reel back to its first frame, a new player
  stepping it there. The one exception is a reel that is one looping film shown whole from a cut (`loops` in
  `planReel`), the way a film with a narration is kept, its voice's words in the clip's `input`: the film mode
  opens it with its loop on and it goes round as that film does, its reel player handing frame 0 after the
  last to the clip's own player (`wraps` in `createReelPlayer`), whose wrap carries on from the scene the end
  dissolved into. Seeking back to frame 0 instead made the clip's player anew, its scene, its programs and its
  warm-up, and the seam stalled (`meditation_4d`, the operator).

## Encoding and output

- **A film is encoded by WebCodecs** through `mediabunny`, imported only when a film is rendered, so visitors
  never download it: the encoder of every page, and of the film server on a machine without the one below. The
  browser uses the graphics card only for a frame size and rate it offers the card's encoder at together (here
  1080p up to 60 a second, 4K up to 30), and software past that, a third as fast. A film is not encoded in
  real time, so `hardwareRate` finds a rate the card's encoder takes the frame at and the encoder is told that
  one; the frames carry their own times, so 4K at 60 fps or 1080p at 240 is encoded on the card (88 frames a
  second at 4K against 35; RTX 3070). The card's encoder is driven by a quantizer per quality
  (`QUALITY_QUANTIZER`), since told a bitrate it holds one picture whatever the budget; the software encoder
  keeps the bitrate, counted for 60 fps at most (`BITRATE_FPS`). A stream above the level the browser's
  encoder names gets the true one written into the decoder's description (`raiseAvcLevel`). What was measured
  and found of no use for speed is above `encodeVideo`.
- **The film server encodes outside the browser where the machine lets it**, faster at 1080p: 285 frames a
  second against the 205 of the browser's encoder on the card, and 77 against 88 at 4K (RTX 3070). A page in
  Chrome cannot hand frames to another program, so the server's browser is then Electron
  (`mcp/local_host.cjs`), which gives its page `window.spaceEncoder` (`mcp/local_encoder.cjs`): ffmpeg on
  `h264_nvenc`, taking NV12 frames over a socket of the machine. `encodeLocally` in `film_render.ts` feeds it:
  `src/lib/frame_pack.ts` turns the finished frame into NV12 on the card and reads it back a few frames behind
  the drawing. It replaces `encodeVideo`'s own encoder and nothing else, so every kind of film goes through
  it.
- **The machine is set up by hand, once**: Electron's program in `~/.space-film/electron/` and an ffmpeg with
  `h264_nvenc` at `~/.space-film/ffmpeg` (or on the `PATH`), or the two named by `SPACE_ELECTRON` and
  `SPACE_FFMPEG`. `findLocalEncoder` in the server looks, tries one frame through the card's encoder, and
  without either leaves the film to Chrome; `SPACE_BROWSER_ENCODER=1` asks for Chrome on a machine that has
  both. A render's answer names the encoder that made the file (`encoder`).
- **The two give the same frames, not the same file**: ffmpeg is given the bitrate a quality names and spends
  it, the browser's encoder on the card is given a quantizer and spends what the picture takes (at high, 1080p
  at 60 fps: 31 Mbit/s and 45), and ffmpeg writes the video range where Chrome writes the full one; both say
  so in the stream. In Electron the browser's own encoder is the slower at 4K as well, so there ffmpeg takes
  every frame; in Chrome the browser's encoder takes 4K a seventh faster than ffmpeg (88 frames a second
  against 77), which is what `SPACE_BROWSER_ENCODER=1` gets.
- **A render through the MCP server is never held in the page.** The file is sent as it is encoded, a piece at
  a time with the place it belongs at (`upload`, `at`), and the server writes each piece in place; room for
  the index is kept at the file's start (`fastStart: 'reserve'`, which needs the count of packets of every
  track), so the file plays before it is all there and its size is not bound by the tab's memory. The encoder
  outside the browser writes the file itself, at the path the server names (`local`). Only a film saved by
  hand with `download` is put together in the page.

## The `space` MCP server

`mcp/space_mcp.mjs` (in `.mcp.json`) is how an agent makes a film: `space_guide`, `space_describe`,
`space_check` (the film read back as a timeline, without drawing), `space_preview` (a contact sheet of frames,
the storyboard of a film cut into shots; with `still`, one frame at the film's own size with no label, a
poster to publish, `stillSecond` in `film_render.ts`) and `space_render` (the mp4, with an optional audio file
under it). Each takes a film as JSON (`film`) or as a script (`script`, with `input`). The page does the work
through `window.space.film` (`check`, `preview`, `render`, `progress`, `cancel`), which also works from the
console of any page with `?agent`.

- **It serves this machine's `dist/` and keeps one browser on it** (headless Chrome, or Electron where it
  encodes outside the browser), so run `pnpm build` after changing the page. It has no dependencies: JSON-RPC
  lines on stdio, the browser over its DevTools socket.
- **A preview and a render take the machine's turn** with the checks of `scripts/bench.mjs` (`takeTurn` in
  `scripts/turn.mjs`, the rule in `CLAUDE.md`); the tools that only read the page answer at once, and a new
  tool that draws takes the turn too (`DRAWS` in the server). The server starts its browser and loads the page
  before it takes the turn (`getReady`); a measurement takes its turn `alone` and waits for the browsers
  starting then. A wait is told when it begins and when it ends, as the call's progress to a client that
  follows it and on stderr to one that does not (`space.mjs`). So is the newborn's past a film's field is
  carried through before its first frame, minutes in a corner of the knobs (`film.progress()`: `past`,
  `pastSteps`, `pastWords`; docs/scene.md, "The field is born as the stream"): as the progress, or every
  `PAST_TOLD_EVERY_MS` on stderr, so a still that waits for it never looks like one that hangs.
- **The shaders a browser compiled are kept for the next one** (`layShaders` and `keepShaders` in the server).
  On a new profile the scene's shaders compile for 6.3 s of an 8 s call whose drawing takes 0.8 s (RTX 3070,
  D3D11), so the profile's `GPUCache` is kept in the temporary folder (`space-film-shaders`, one for Electron
  and one for Chrome) and laid into each new profile; a preview is then a call of 2.2 s and a check one of 1.4
  s. Nothing else of a profile reaches the next browser. A browser is asked to leave before it is killed, so
  it writes down what it compiled, and one that compiled a program the kept folder lacks (a changed shader,
  the traced disc's pass) leaves its folder in the kept one's place. Kept programs draw the picture new ones
  draw, byte for byte. Twelve previews started at once ended in 18 s; with each compiling its own and holding
  the turn through its browser's start they took 102 s.

## Narration

A narration is made outside the page, by `scripts/voice.mjs`; the `film-voice` skill is the how-to, the tags
before each line included.

- **A film's `films/<film>/voice.mjs`** names what is said and the voices that say it, and calls `voiceFilm`,
  whose jobs are `speak`, `verify` and `mix`. A take is named by what made it (profile, seed, engine, its
  fields, the line) and kept in `films/voice/`, out of git, so only a changed line is spoken again. The clips
  read each line's length, the second of each cue word and every word's seconds (`words`) as their `input` and
  mark where a line starts (`say:`); `mix` lays the takes at those marks and writes the narration's SRT and
  VTT beside the wav. A reel's lines and cues can be read from its clips themselves (`linesOfReel`), so a line
  is written once, in the clip that says it.
- **A word's seconds are the line's own words matched to what the recognizer heard** (`wordTimes`): the
  longest run of the same words in the same order, the rest placed by their letters between the matched words
  around them, so the subtitles show the line as written, its punctuation and spelling, at the seconds the
  voice says it. The recognizer's answer is kept beside the take with each word's start and end (takes written
  down before kept the start alone, and a word then ends where the next begins); a take it cannot write down
  at the time is spread by its letters, and said so.
- **A film that is one script** (`films/<film>/<film>.js`, no reel) is voiced as a reel of that one clip
  (`readReel`): its `LINES` and `say:` marks are read from the script, its lengths go only to `films/voice/`,
  and since the film keeps its own time instead of waiting for the voice, `mix` refuses a line that runs into
  the next one. The takes of a film's own voice are named by its `delivery`, not its fields, so a film whose
  engine fields are its delivery passes them as the delivery.
- **A voice is spoken by VoiceStudio on this machine** (one client at a time: the `voicestudio-api` skill) or,
  with `servers`, by audio.cpp servers on a rented machine, for a model this card cannot hold; a take needs no
  machine once spoken, so the machine lives for the speaking alone and is deleted after it.
  `scripts/drama3_server.sh` starts such a machine for Fish Audio Drama 3: on one A100 80 GB at Runpod it held
  two servers and spoke the 60 lines of `fourth_dimension_pop` in 3 min 22 s, 0.42 s of work for a second of
  speech; the prebuilt Linux CUDA server of audio.cpp is built for compute capability 7.5 to 9.0, so not for
  Blackwell cards. `scripts/drama3_pod.mjs` rents such a machine, speaks a voice's missing lines on it and
  deletes it in one command; the machine deletes itself at its deadline (`--deadline`, 90 min) should the
  process that rented it die first, since a pod left running bills until the balance runs out. Drama 3's
  licence is non-commercial.

## Verify

A film change is done when each check that applies passes:

- Two previews with one seed are the same bytes, and a rendered mp4 plays (`<video>` in Chrome, or
  mediabunny's `Input` in Node for its tracks).
- A change to the encoders or to what feeds them (`encodeVideo`, `encodeLocally`, `frame_pack.ts`,
  `mcp/local_*.cjs`): a film renders through both, with `SPACE_BROWSER_ENCODER=1` and without, every frame is
  there, and a frame taken from each file is the still of its second and not the frame beside it (38 dB and
  more against the still at 1080p, about 31 for a neighbour).
- A change to reels: a reel of one clip previews to the film's own bytes.
- A change to what fractal films share (`film_render.ts`, `readPace`, `readCaptions`, `readShots`, the
  captions, the caption text, `playScript`): a particle film and a fractal film still render.
