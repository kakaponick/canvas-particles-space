# Films: the film and its plan

The rules of `film.ts` and what plans a film (docs/films.md says which code they hold). The code's comments
say how each works; these are what a change keeps.

A film is the scene as a 1-3600 s mp4, described by one JSON object. Its format is written once, as
`FILM_GUIDE` in `src/lib/film.ts`, and the script language as `SCRIPT_GUIDE` in `src/lib/film_script.ts`;
a change to the format or the language changes its guide in the same edit. `film_guide.ts` hands the guides out in
parts: a first page of its own words, and topics that are stretches of the guides, cut where `FILM_TOPICS` says. The
audit holds the first page to 4 KB and the topics to the whole.

## Reading a film

- **What only reads a film needs no page** (`film_reading.ts`: check, describe, the guide): `window.space` answers with
  it, and so does the film server from Node, where a module that touches the DOM as it loads would stop it.
- **`planFilm` checks a film against the registries `window.space` uses** (`agent_values.ts`), so a setting
  with a spec is settable and animatable in films (plus the two lines `docs/settings.md` names for one that is
  neither a slider nor a colour).
- **Each kind of value keeps its own form on a track**: a switch flips at its key's second
  (`TRACK_SWITCHES`); a colour (`COLORS`) is keyed as `'#rrggbb'` and moves channel by channel; a field's shape
  (`SHAPES`) and plain words (`TEXTS`) are keyed as text and switch; a choice (a slider with `options`) is keyed
  by number or option name and switches; the palette is set, never moved. `applyTracks` writes colours and
  texts back as the store keeps them.
- **A film is told all its mistakes at once**: each part is read through `attempt`, which keeps the problem and
  reads on.
- **A key lies within its film** (`readKeyframes`): one before second 0 or past the duration is refused with its place
  and both seconds, as a script that plays longer than it says is, since a key pulled in to the end would run its move
  faster than written. A key up to half a frame past the end stands at it, where the film mode's timeline puts a key at
  the last whole frame; a repeating track's round may end past the film (`scripts/laws/film.mjs`).
- **What a film asks for and will not get is a note** (`plan_notes.ts`, its message the sentence an agent
  reads): a setting whose gate or mode stays shut at every second it is set or moved (`inert`, from its spec;
  `set()` tells the same of the live scene), the spring of the page's hole (`HOLE_SPRING`), a track that holds another
  value from the first frame, a pan without a zoom, a face without the words' letters. A new way for a key to do
  nothing is a note of `planFilm` first. A gate enters a spec only once `scripts/gates.mjs` holds it to the picture.
- **A descent into the hole is told where it jerks** (`film_descent.ts`): the picture's drift is read off the falling
  camera's law ten times a second, since two smooth tracks cancel into a stop and an even distance rushes. A stop its
  keys rest at, a swing and a cut are the author's.
- **A guide's recipe plans without a note**, and the audit holds it: every recipe of `FILM_GUIDE` (its name at
  two spaces, a colon, the film's keys as JSON, a parenthesis of what is said of them), the script guide's
  example and every fenced `json` film of the `space-scene` skill. The audit also holds that a run of
  capitalised words in a description is the panel's label of a setting, an option, a group, a category or a
  preset.

## The timeline

- **A film is a timeline of settings**: values move along keyframes (`tracks`), the scene's own time slows or
  stops (`speed`), and nothing else is on it. What happens over time is a setting on a clock the film moves
  (`blast`, `ringing`, `title`, `titleLeave`; `CLAUDE.md`, "The scene reads no store, no window and no clock"),
  so it runs at any pace or backwards and a seek needs nothing kept for it. A thing a film switches off is a
  setting at 0: `intro`, `cues` and `layers` are no keys of a film.
- **`shots` change no frame**: they name stretches, and a preview is their storyboard. `planFilm` returns the
  film as it understood it (`timeline`), which `check` and every preview show.
- **A track is the type of `film_track.ts`** (`FilmTrack`, `trackValue`), a module without the planner, so the
  page's opening reads tracks without carrying it.
- **A repeating track (`{ keys, every }`) is worked out as the film plays**: `trackValue` folds the time into
  its round, so an hour of a periodic motion is a handful of keys. Wherever keyframes are read
  (`readKeyframes`) they may repeat; a camera's round glides through its joint (`glideSlopes`), and a round that
  ends on another value than it starts is a note (`noteRounds`), a switch's excepted.
- **A track's value is read through `trackValue`**, never by walking `times` past the last key; what reads
  `values` alone stays right, since a repeat plays only keys that are there.
- **Nothing in planning or playing is quadratic in a film's frames or keys**, since a film may last an hour
  (`MAX_DURATION`, `MAX_REEL_SECONDS`): `trackValue` bisects, and a track's values are never spread into
  `Math.min` or `Math.max` (`extent`), which overflow the engine's argument limit at a few hundred thousand. An
  hour's script with 216 001 keys of a driven zoom and 3600 captions plans in about 0.1 s in Node. Two things
  still hold a whole film in the page's memory: the browser's encoder decodes the whole audio file
  (`decodeAudio`), and `download` puts the file together in the page.
- **`speed` bends the scene's step, never the film's seconds**: slow motion takes finer steps, and a clock
  keeps to its track; a script's `blast()` and `ringdown()` take a `pace` of their own. What answers how fast a key
  moves counts the film's seconds (player.md, "A step holds two times").

## A key hung on an event

A second of a film is a number or `{ "event": "merger", "after": 0.5 }` (`film_events.ts`, whose header says how one is
found and holds the simplifications with their yes).

- **The plan holds plain seconds**: `planFilm` settles every hung one before it reads the film, so nothing past it
  knows of events but `plan.events`, which `check` prints. A new place a film writes a second in joins `settleFilm`.
- **The scene is the one home of its motion**: `createSceneMotion` (`scene.ts`) calls the stages of `advance` that move
  the bodies and the camera, and leaves the others out. A stage that comes to write what one of those reads a step later is
  called there too; `scripts/laws/film_events.mjs` holds the two to the same numbers and goes red without it.
- **An event is told from outside**, off the pair, the stars and the system as a step leaves them, never by a line in
  their modules. A new one is a name in `FILM_EVENTS`, a `Watch`, its words in `FILM_GUIDE` and its case in the law; its
  `missed` says how near it came.
- **An event's second is just past the step that has it**, so a key at it moves the next step and one run settles all of
  them, a chain of events too. A film with hung keys on what moves is run twice, the second time to see each event come
  where it was found.
- **A script gets a number** (`at`, `wait`), read off the film it has written so far, and its JSON lists the event with that
  second under `events`, which the plan holds it to. So a variant that moves an event of a script's film is refused.
- **The film mode takes the film in plain seconds** (`plainFilm`, in `loadFilm`): its timeline moves keys by their seconds,
  and a film kept from there hangs on nothing.
- **A run costs the main thread what the bodies cost it** (`docs/advance_cost.md`), so stars fly in it only where one is
  asked for. A minute of film at 60 steps a second takes 0.3 to 0.8 s with a pair, twelve stars or three bodies, and 1.6 s
  with 128 stars; past two seconds are 128 stars round a spin (4) or a pair (17) and a list of sixteen bodies (3).

## A calm film

- **A calm film is checked from its plan** (`"calm": true`, `noteCalm`) in notes, never errors, since it is
  the author's to finish: a clock that flashes, blasts or shakes (`CALM_REFUSED_KEYS`), a step within a frame
  of the frame's light (`CALM_LIGHT_KEYS`, chosen by hand; the audit holds each is a slider) or of `fade`, a jump of
  the hole's place (`CALM_PLACE_KEYS`), and a camera cut (`cameraCutTurn`, `cameraCutZoom` at every step the renderer
  takes). A new clock that flashes joins `CALM_REFUSED_KEYS`, a new knob of the frame's light `CALM_LIGHT_KEYS`.

## The powers of ten

- **A journey through the powers of ten is the film's `powers`** (`film_powers.ts`, whose header says what it
  draws): its keys are Frame Size's track (`frameMetres`), so it glides as a camera's key does, and a script's
  `powers()` hands back that glide (`scaleOf`) to time words by.
- **It is planned from what `planPowers` is handed** (`PowersFilm`), never from film.ts's state, and `scaleOf`
  reads the frame's size as the plan will (`frameTrack`, `startingSetting`).
- **Its bodies are the film's own parts, nothing baked from the frame's size**: shapes placed in metres with
  the window of sizes they are seen in (`seen`), laid under the film's own. The ruler counts only a power the
  frame holds `RULER_HOLD` or longer.
- **What it moves is written by `applyPowers` inside `applyTracks`, after every track**, so a seek, a loop's
  second scene and the viewer's overrides find it as they find the tracks'. `applyTracks` hands it the frame's
  size (the page's, when the film plays there), since the hole it carries stands in shares of that frame.
- **A key the film sets or moves itself is the film's**, each by itself: `applyPowers` writes a key only where
  `drives` holds that key, never a key beside it (`scripts/laws/film.mjs`). A flow is borrowed only over the stretches
  its body shows (`SlotPlan`), and outside them the film's own start of each key it writes is written back. A role
  is left out, with a note, where the film's own value lights that flow.
- **A new body** is a name in `POWERS_BODIES` with its line in `BODY_NAMES`, the window it shows in and what it
  draws; a body made of a flow is a role (`POWERS_ROLES`, `ROLE_LOOKS`) a flow plays one stretch at a time.
- **What only the plan draws reaches every player**: a player that hands the scene only the settings that move
  hands it `plan.powers.moves` too (`film_in_scene.ts`), and the film server hands the page the pictures
  `film.check` names (`pictures`). The engine's pictures live in `films/pictures/`; a player on a deployed page
  asks the library for one (`libraryPicture`), since no file of `films/` is served by its path.

## Made before the first frame

A film cannot wait for a face, a shape or a table midway, so whatever it draws from one is made before its
first frame and handed to every scene of the film (`handOver`): the film's own, a looping film's second, the
film mode's later rounds'.

- **A title's words are drawn by the film, not by its scene**: `createFilmPlayer` draws a sprite
  (`makeTitleSprite`, waiting up to `FONT_WAIT_MS` for the face) for the start and each key of `titleText`, in
  the look the settings have at that key (`titleStyleOf`) and for the film's frame. Each scene takes the first
  before it draws (`scene.useTitle`) and `showTitle` puts the current one in place; a scene just made has none,
  and whoever resizes one hands it words drawn for its new frame.
- **The words before the first key of `titleText` are that key's**, as any track holds its first value from
  the start, so words a film opens on are a key at second 0.
- **What the sprite is drawn from is read at its keys alone** (`TITLE_DRAWN_KEYS`): a new setting of the
  title's sprite joins that list, and `planFilm` tells a film with a track on one when it is read. The page
  draws its title again when one of them or the view's size changes (`rebuildTitle` in
  `particle_canvas.tsx`) and hands it to the scene at the next frame, never at the moment a face loads.
- **A shape of the field is made before the first frame** (`filmShapes`, `makeShapeTable`): every text the film
  writes, in the film's title look, kept by each scene for its life. One that cannot be drawn fails the render,
  naming where it is written; words a face lacks letters for are a note (`noteShapeFaces`). A shape the viewer
  writes in the film mode is made then (`setOverrides`), and a film in the page's scene has the page make its
  shapes (`sceneHooks.makeShapes`).

## The opening and the look

- **The page's opening is a film** (`films/opening/opening.json`), planned when the page is built
  (`openingFilm` in `vite.config.ts`, `virtual:opening`) and played by `opening.ts` over the page's settings, so
  the first script carries its tracks and not the planner. It hands the scene a copy of the settings with the
  film's values over them and never writes the store.
- **The opening lands on the viewer's scene**: a track that ends on its setting's default lands on the page's
  own value (`lands`), the end of the first shot is the second the scene becomes the viewer's (`ready`), and
  the film runs on until every clock it started has nothing left to show. It is skipped with reduced motion,
  in development and on a `?live=` page (`?opening` plays it there); `window.space.opening` replays and skips
  it. The audit plans it and holds that it ends on the scene as it stands.
- **The film look** (letterbox, vignette, grain, fringe) is four settings of the Film Look category, set at the
  start or faded in along a track.
