# Films: the film and its plan

The rules of `film.ts` and what plans a film (docs/films.md says which code they hold).

A film is the scene as a 1-3600 s mp4, described by one JSON object: frame and length, seed, starting
settings, keyframes for any setting, captions. Its format is written once, as `FILM_GUIDE` in
`src/lib/film.ts`, and the script language as `SCRIPT_GUIDE` in `src/lib/film_script.ts`;
`window.space.film.guide()` and the `space_guide` tool return both, so the guide changes with the format or
the language.

- **`planFilm` checks a film against the same registries as `window.space`** (`src/lib/agent_values.ts`), so a
  simulation setting is settable and animatable in films once it has its spec (plus the two lines `CLAUDE.md`
  names for one that is neither a slider nor a colour). On a track a switch flips at its key's second
  (`TRACK_SWITCHES`); a colour (`COLORS`) is keyed as `'#rrggbb'`, moves channel by channel as numbers, and
  `applyTracks` writes it back as the text the store keeps; a shape of the field (`SHAPES`: `shapeA`,
  `shapeB`) is keyed as its text, kept as an index into the track's `words`, switches at its key's second as a
  switch flips, and `applyTracks` writes the text back, as it does for plain words (`TEXTS`: `titleText`); a
  choice (a slider with `options`) is keyed by its number or an option's name and switches at its key's second
  (`choice` on the track); the palette is set, never moved. Each part is read through `attempt`, which keeps
  the problem and reads on, so a film is told all its mistakes at once. What a film asks for and will not get
  is a note, not silence, each `{ code, key, message }` (`plan_notes.ts`), the sentence the text an agent
  reads: a setting it sets or moves whose gate or mode stays shut at every second of it, read off its spec
  (`inert`, `setting_gates.ts`, at every second a track of an entry can open it; `set()` tells the same of the
  scene as it stands), a setting whose own track holds another value from the film's first frame, a pan
  without a zoom, a face without the words' letters. A gate enters a spec only once `scripts/gates.mjs` holds
  it to the picture.
- **A guide's recipe is a film that plans without a note**, and the audit holds it: every recipe of
  `FILM_GUIDE` (its name at two spaces, a colon, the film's keys as JSON, what is said of them in
  parentheses), the script guide's example and every fenced `json` film of the `space-scene` skill is planned,
  and a note fails it, so a recipe that sets a knob its mode ignores, a value off its slider or a setting its
  own track never shows cannot stand. What the plan can tell of a film holds the guides too, so a new way for
  a key to do nothing is a note of `planFilm` first. The audit also holds that a description names another
  setting by the label the panel shows: a run of capitalised words in it is a label of a setting, an option, a
  group, a category or a preset.
- **A film is a timeline of settings**: a value moves along keyframes (`tracks`) and the scene's own time
  slows or stops (`speed`); nothing else is on it. What happens over time in the scene is a setting on a clock
  the film moves (`blast`, `ringing`, `title` and `titleLeave`; `CLAUDE.md`, "The scene reads no store, no
  window and no clock"), so an explosion, a ringdown or a title is a track like any other, runs at any pace or
  backwards, and a seek needs nothing kept for it. `intro`, `cues` and `layers` are no keys of a film: a thing
  a film must switch off is a setting at 0. `shots` name stretches that change no frame and make a preview a
  storyboard, one frame from the middle of each. `planFilm` returns the film as it understood it (`timeline`),
  which `check` and every preview show. A track is the type of `film_track.ts` (`FilmTrack`, `trackValue`), a
  module without the planner, so the page's opening reads tracks without carrying it.
- **A track may repeat, worked out as the film plays**: wherever keyframes are taken (`readKeyframes`: tracks,
  layers, speed, fade, a caption's or a shape's `values`, a fractal film's tracks) `{ "keys": [...], "every":
  seconds }` plays its last `every` seconds again after its last key, to the film's end; `trackValue` folds
  the time into that round, so an hour of a periodic motion is a handful of keys, never 216 000 baked ones.
  `every` is more than 0 and the round lies inside the keys' own seconds (a slack of `ROUND_SLACK`, for a
  script's seconds written to a ten-thousandth); a repeating track's keys are not held to the film's length. A
  camera's track whose round starts on a key and ends on its value glides through the joint (`glideSlopes`).
  The timeline's line says how often it repeats, and a round that ends on another value than it starts with is
  a note (`noteRounds`), a switch's excepted. A new reader of a track reads its value through `trackValue`,
  never by walking `times` past the last key; what reads `values` alone (the extremes, whether a value is ever
  raised) stays right, since a repeat only plays keys that are there.
- **A film may last an hour** (`MAX_DURATION`, and a reel's `MAX_REEL_SECONDS`), so nothing in planning or
  playing is quadratic in its frames or its keys: `trackValue` finds its key by bisection, and a track's
  values are never spread into `Math.min` or `Math.max` (`extent`), which overflows the engine's limit on
  arguments at a few hundred thousand. Measured on the development machine (RTX 3070): an hour's script with a
  breath, a zoom driven for the whole hour (216 001 keys) and 3600 captions is written in 57 ms and planned in
  102 ms in Node; an hour at 30 fps with a breath and that zoom is checked by `space.mjs check` in 2.2 s and
  previewed in 9 frames to its last second in 26 s, the scene stepping all 108 000 frames. Two things still
  hold a whole film in the page's memory and are not made for an hour: the browser's encoder decodes the whole
  audio file (`decodeAudio`), and a film saved by hand with `download` is put together in the page.
- **A calm film is checked from its plan** (`"calm": true`, `noteCalm`): a note with its second and name for a
  clock that flashes, blasts or shakes above 0 (`CALM_REFUSED_KEYS`), a hold key or a step within a frame of a
  value that sets the frame's light (`CALM_LIGHT_KEYS`, chosen by hand from the registries; the audit holds
  each is a slider) or of `fade`, and a camera cut: a turn or a zoom sampled at every step of the scene the
  renderer takes, against `cameraCutTurn` and `cameraCutZoom`, and a step of a move or a pan in one step,
  since `cameraCutShift` is in screen pixels the plan does not know. Notes, never errors: a calm film is the
  author's to finish. A new clock that flashes goes into `CALM_REFUSED_KEYS`, a new knob of the frame's light
  into `CALM_LIGHT_KEYS`.
- **A journey through the powers of ten is the film's `powers`** (`src/lib/film_powers.ts`), planned with the
  frame's size in metres as the film plays it: its keys are the track of Frame Size (`frameMetres`), a
  camera's key, so it glides through them and never turns back between two that go the same way, and a
  script's `powers()` hands back the same glide (`scaleOf`) to time words by. Its bodies are made of the
  film's own parts and nothing is baked from the frame's size: shapes placed in metres with the window of
  sizes they are seen in (`seen`), read by `planFilm` as the film's own shapes and laid under them; the
  ruler's counter, a caption and a bar a power of ten long, drawn only for a power the frame holds
  `RULER_HOLD` (0.45 s) or longer, so a quick flight between two stops shows the grid alone; and the settings
  it moves, written by `applyPowers` inside `applyTracks` after every track, so a seek, a loop's second scene
  and the viewer's overrides find them as they find the tracks'; `applyTracks` hands it the frame's size, the
  page's when the film plays in it, since the hole it carries to the middle of the galaxy or the atom stands
  in shares of that frame. A key the film sets or moves itself is the film's. A flow is borrowed only over the
  stretches its body shows (`SlotPlan`): outside them `applyPowers` writes back the film's own start of every
  key the section writes that the film moves on no track, and its tracks write the rest, so one flow can be
  the film's own thing before and after (a disc round a hole, a cluster's infall) and a seek finds either; a
  role is left out, with a note, where the film's own value lights the flow inside its body's stretch. The
  hole is carried from where the film has it, its track's place on an axis the film moves it along. The plan
  says what it leaves to the film in its notes. The section is planned from what `planPowers` is handed
  (`PowersFilm`), never from film.ts's state, and a script's `scaleOf` reads the frame's size as the plan
  will: `frameTrack` for the keys, `startingSetting` for the size the film starts at. The timeline names each
  body with the seconds it shows, read off the frame's size every `SCAN_STEP`. A new body is a name in
  `POWERS_BODIES` with its line in `BODY_NAMES`, the window it shows in (a shape's `seen`, or the stretch of
  sizes its settings or flows answer to) and what it draws; a body made of a flow is a role (`POWERS_ROLES`,
  `ROLE_LOOKS`) a flow plays one stretch at a time, measured in metres. A player that hands the scene only the
  settings that move hands it `plan.powers.moves` too (`film_in_scene.ts`), and a film server hands the page
  the pictures `film.check` names (`pictures`), which include those only the plan draws. The pictures the
  section draws are the engine's, in `films/pictures/`, which `scripts/films.mjs` holds as no film's folder
  and the page's library still finds; a player on a deployed page asks the library for a picture
  (`libraryPicture`), since no file of `films/` is served by its path.
- **`speed` bends the scene's step, never the film's seconds**: slow motion takes finer steps. A clock is a
  setting on the film's seconds, so `speed` slows the field and leaves a clock to its track; a script's
  `blast()` and `ringdown()` take a `pace` of their own.
- **A title's words are drawn before the first frame, by the film and not by its scene.** `createFilmPlayer`
  in `film_render.ts` draws a sprite (`makeTitleSprite` in `title_draw.ts`, which waits up to `FONT_WAIT_MS`
  for the face) for the film's start and for each key of the `titleText` track, in the look the settings have
  at that key's second (`titleStyleOf` in `title_life.ts`) and for the film's frame, its width and its pixel
  ratio. It hands the first to every scene of the film before that scene draws (`scene.useTitle`: the film's
  own, a looping film's second, the film mode's later rounds'), and `showTitle` puts the one of the current
  second in place, since a film cannot wait for a face midway. The scene only takes a sprite (`CLAUDE.md`,
  "The scene reads no store, no window and no clock"): a scene just made has no title, and whoever resizes one
  hands it words drawn for its new frame. A film's words before the first key of `titleText` are that key's,
  as any track holds its first value from the film's start, so words the film opens on are a key at second 0.
  What they are drawn from (face, capitals, size, widest line, line spacing, weight, tracking, the halo and
  its reach and streak: `TITLE_DRAWN_KEYS`) is read then only: a new setting of the title's sprite goes into
  that list, and `planFilm` tells a film with a track on one when it is read. The page draws its title again
  whenever one of them or the view's size changes (`titleChanged` and `rebuildTitle` in
  `particle_canvas.tsx`), and hands the words to the scene at the next frame, never at the moment a face
  loads.
- **The page's opening is a film** (`films/opening/opening.json`), planned when the page is built
  (`openingFilm` in `vite.config.ts`, the virtual module `virtual:opening`) and played by `src/lib/opening.ts`
  over the page's own settings, so the first script carries its tracks and not the planner. The store is never
  written while it plays: the scene is handed a copy of the settings with the film's values over them. A track
  that ends on its setting's default lands on the page's own value instead (`lands`), so a viewer's own
  setting is what the opening arrives at; the end of the film's first shot is the second the scene is the
  viewer's (`ready`: the hints show, the hole follows the cursor), and the film runs on until every clock it
  started has nothing left to show, so its end is not seen. It is skipped with reduced motion, in development
  and on a `?live=` page (`?opening` plays it there); `window.space.opening` replays and skips it. The audit
  plans it and holds that it ends on the scene as it stands.
- **A shape of the field is made before the first frame** (`filmShapes`, `makeShapeTable` in
  `createFilmPlayer`): every text the film writes at its start and along its tracks, its words in the film's
  title look (`titleStyle`), made in the order written and handed to every scene of the film, the second and
  the film mode's later rounds included (`handOver`), which keeps it for its life (`setShape`'s `kept`), since
  a film cannot wait for a shape midway. One that cannot be drawn fails the render, naming where it is
  written; words a title face lacks letters for are a note (`noteShapeFaces`). Its pictures are the film's
  (`filmPictures`: what `film.check` names, what the film server hands over by its path, what the film mode
  finds beside the film or in `films/`), and a shape the viewer writes in the film mode is made then
  (`setOverrides`). A film played in the page's scene has the page make its shapes before its first frame
  (`sceneHooks.makeShapes`), in the page's title look.
- **The jets' tables are read before the first frame** (`filmJetKinds`, `readJetField` in `createFilmPlayer`):
  every kind of Magnetic Field the film names at its start or along its tracks, all five spins of each, handed
  to every scene of the film (`handOver`) as its shapes are, so no frame draws a field that has not come. A
  film played in the page's scene has the page read a kind the first time a frame names it
  (`particle_canvas.tsx`), a second or two later.
- **The film look** (letterbox, vignette, grain, fringe) is four settings like any other (`CLAUDE.md`'s Film
  Look category): a film sets them at its start or fades one in along a track.
