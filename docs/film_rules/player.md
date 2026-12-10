# Films: the film's scene and its player

The rules of the scene a film plays in, the film mode and its player (docs/films.md says which code they
hold).

- **A film plays in a scene of its own** (`src/lib/film_render.ts`): a second `createScene` on a canvas of the
  film's size, started from the page's defaults (never this browser's settings) and stepped by a fixed `dt`
  with no clock, so the page's scene and saved settings are never touched and a slow machine draws a fast
  one's frames. Up to 60 fps, motion steps at about 60 Hz (`frame.present` false on the steps between two
  frames); above that once a frame, up to 240 fps: the same motion at any rate, not the same frames. Tracks
  move at every step, each at its own second, so a fast one (a turning camera) streaks as it does live. A
  preview frame is the frame the render makes.
- **A looping film's last frame runs into its first** (`loop`, `createFilmPlayer`): its seconds go round
  (`loopTime`, read inside `track`, so a track needs no form of its own), its warm-up runs at its own last
  seconds, then a lead-in of the blend's frames is stepped exactly as the film's last frames are
  (`stepScene`), and its first frame is one more step, not the still frame 0 of any other film. A second
  `createScene` of the same seed plays that warm-up again, spread over the frames before the blend
  (`secondWork`), and the lead-in over the last frames, laid over them by a share rising toward 1 with
  `globalAlpha` as a reel's dissolve is; both read one `input`, so the hole, the grids and the camera coincide
  and only the fields dissolve, and the fade, shapes and captions are drawn once over the mix. The second
  scene reads the settings its own second of the film gives. It is made with the player, never mid-film in a
  render, and only when the frames asked for reach its work (`through`), so a preview of the earlier frames
  pays nothing; one that cannot be made leaves a note and no blend. In the film mode `drawFrame(0)` after the
  last frame hands the film to the second scene (`wrap`) and makes a fresh one for the next round half a
  second later, clear of the seam (`LOOP_NEXT_MS`): a scene is never restarted to serve again, since `restart`
  leaves the pair, the camera's ease, the horizon's turn, the clouds' drift and the renderer's textures as
  they were. Every round's frames are the render's: on the development machine the second round's first frames
  came out byte-equal to the first's, the last frame stood from the first by 6.17 (mean absolute difference of
  8-bit channels) where neighbours stand 6.03 to 6.12 (21 without the loop), and the render's join measured
  23.4 dB against 23.7 to 24.1 for neighbours. What turns on the scene's own clock (the camera's float and
  spin, a second hole, orbiting stars, the horizon grid, a neutron star, drifting clouds, a shape's circling
  particles) is read a film-length apart by the two scenes and ghosts through the blend; `noteSeam` in
  `planFilm` names it, with every track, speed and fade that ends where it did not start. A new thing that
  runs on the scene's clock and draws sharp geometry joins that list.
- **Its particles are stepped by the graphics card as the page's are** (`src/lib/field_step.ts`, the rule in
  `CLAUDE.md`), so a film needs no workers for them and no header of the server, and its bytes are
  *deterministic*: the bytes of two builds are compared on one machine.
- **The film mode plays a film live** (`src/lib/film_live.ts`, driven by `film_session.ts` and
  `film_mode.tsx`) with the players a render draws with (`createFilmPlayer`, `createFractalPlayer`,
  `createReelPlayer`), at the screen's size, paced by the clock, so every frame shown is the render's while
  the viewer leaves the camera alone. A frame there is no time for is stepped unshown; a film further behind
  slows down rather than skip ahead. A film loaded there goes through the same planners and `renderFilm`,
  `renderFractal`, `renderReel`, and finds the files it names (a reel's clips, a shape's picture) among those
  given beside it, then in `films/`, which `film_library.ts` bundles as lazy chunks, by their path from
  `films/` on (a file's last name alone when only one file has it). A new kind of film plays live once
  `loadFilm` and `makePlayer` know it.
- **A film plays its sound** (`meta.json`'s `audio`, `films/README.md`): `loadFilm` takes its address (the
  library's `libraryAudio`, or a sound file dropped beside a film), `createLivePlayer` plays it in an
  `<audio>` element, which the browser fetches a piece at a time (the files keep their index first) and
  decodes off the main thread, and the page holds only its address, fetching nothing until the film is played.
  While the sound plays it is the clock: a picture more than `SOUND_DRIFT_S` (40 ms) from it is set by it, a
  sound still fetching holds the picture, and a picture that falls behind holds the sound until it is back.
  Pause, a seek, a render and the end stop it; the frame a seek shows starts it again there. A browser that
  lets no sound play before the person has touched the page plays it muted as the clock, and the transport's
  sound button asks to turn it on; the mute outlasts a reload. Measured on the development machine against
  `fourth_dimension_pop`: the picture stood 12 to 23 ms from the sound (median), 33 ms at the 95th percentile.
  `renderLoaded` hands the same address to the render, so Save MP4 has the sound.
- **The stage is given and taken back by its own element** (`attachStage`, from the ref of the stage in
  `film_player.tsx`), which is on the page only while the mode is open; never by an effect's cleanup, which
  React's StrictMode runs twice in development and which left a stage that was still there without a player.
- **A film with `fitScreen` takes the stage's shape** (`fitFrame` in `film_live.ts`): the film mode plans it
  at the stage's proportions, its long side the film's own and the short one cut to the stage, so a phone held
  upright plays it upright and a wide one fills its width; a render, a preview and Save MP4 keep its width and
  height. It is drawn for the stage alone, not the larger of the stage and the screen, and a stage that
  settles into another shape or size (a phone turned, full screen) makes the player anew at the second it had
  reached, playing as it was (`refit` in `film_session.ts`, after `REFIT_WAIT_MS`). Its subtitles are cut
  again for the new frame, so the piece on screen may break at other words after a turn; their size and height
  follow the frame's shape by degrees (`uprightness`), so a stage resized through the square moves them by
  little, never by a step. Only a film that places its things in shares of the frame and sizes them by its
  short side stands in every shape, so it is the film's choice, not the mode's.
- **Every film seeks**: the timeline, the buttons and the keys of the film mode go to any frame, and the frame
  shown is the render's. A scene only goes forward, so `createLivePlayer` keeps copies of the film along it
  and a seek puts back the nearest copy before its frame and steps the frames after it unshown (a fractal film
  draws any frame). A copy (`save` in `scene.ts`, `film_render.ts`, `reel_render.ts`) is the player as one
  frame left it: every object the scene carries from step to step on the main thread, copied whole by
  `state_copy.ts` (what it is handed, a palette, a shape's places, a title, by reference), and what the card
  keeps between frames, copied on the card (the trails, the layers a frame that moves nothing shows again, the
  field's records and the rings' light, the orbits' traces), with the film's settings as its tracks left them,
  and which of the film's title sprites was in place. One is kept every `KEEP_SECONDS` of the film, and past
  `KEEP_BYTES` every other one goes and the spacing doubles; they are taken as the film plays and seeks, and
  further, in what a tick leaves (`FILL_PAUSED_MS`, `FILL_PLAYING_MS`), from the newest, the frame on screen
  put aside and put back. Only a frame the film alone puts there is kept: none while the viewer turns the
  camera or tilts a phone, and settings taken over in the panel drop every copy but the film's start, the next
  seek going from a copy so the film is the same film with them from its first frame. A looping film keeps
  none while its second scene works, and its new round's start is the round's first copy; a reel keeps them
  while one film clip alone is open, and a copy of a clip that has been closed goes. A reel draws a frame by
  stepping its clip to it itself, so it tells the frames it steps unshown on the way (`stepped` in
  `reel_render.ts`) and they are kept as a film's seek keeps its steps: without them the frames behind a seek
  into a clip had no copy, and a paused turn there drew nothing. A copy fits only its own renderer: a lost
  context or a resize lets them go, and the steps fall back to a new player. Anything new the scene or the
  renderer carries from one frame to the next joins the copy, or a seek shows another frame than the render:
  check it with two live players, one with `keep: false`, compared pixel for pixel after the same seeks (a
  picture of the overlay drawn soon after it first shows comes out a little different on its first frames,
  which is Chrome's and not the scene's). Measured on the development machine (RTX 3070) with `immersion`, 145
  s at 1080p: the copies cover it 2 s after it opens, 19 of 21 MB each at 8 s apart; a seek takes 12 to 158 ms
  (36 the median), to its 116th second 80 ms against 1.85 s from its start, and back to its 43rd 14 ms against
  0.6 s; a copy takes 0.2 to 0.3 ms of the main thread and is put back in 0.2; playing while they are taken
  holds the film's pace (0.999 to 1 of the clock) and its frames (none later than 25 ms on a 180 Hz screen). A
  new kind of player says whether it draws an earlier frame itself (`goesBack`) and gives its `keeper`.
- **The film mode is a video player first** (`film_player.tsx` the stage and its transport, `film_mode.tsx`
  the panel): what a viewer of any video player reaches for is there and works as it does there. A click on
  the picture plays and pauses, a double click and F go full screen (the toolbar's button too, while the mode
  is open: `fullscreenTarget`), where the transport and the cursor step aside while the pointer rests and the
  film plays and the film's title and chapter stand at the top while they show; on a touch screen a tap plays
  and pauses and a double tap at a side seeks ten seconds. The transport holds the timeline (a reel's clips
  cut it into chapters, named under the pointer; a drag along it scrubs, the film following the pointer and
  held still until it is let go, `scrubFilm`), play, five seconds back and on, the next film of the library,
  the sound and its loudness, the time (played or left), a reel's chapter with its menu, the pace, the loop,
  the keys' sheet and full screen; the end offers the film again and starts the next one after `UP_NEXT_S`
  seconds unless the person touches anything. A film of two minutes or more opens where it was left
  (`positions` in the store, written every few seconds and forgotten at its end), and says so with a way back
  to its start. Escape closes the panel only with the focus in it, so a press on the stage never ends the
  film. A drag on a 3D film (any button, a finger too) or W A S D turn its camera round the hole as the page's
  3D camera turns; while it plays, a moment after the last of them it eases back to the film's own (at once
  with reduced motion, or with R), and while it is paused the turn stays until it plays on or R: `setLook` in
  `createFilmPlayer` adds the viewer's turn to the film's Orbit and Elevation at every step, after the tracks.
  The pose only sees the scene, so the particles go on as they would and a seek, a save or a turn back finds
  the film's own frames; with no turn `track` leaves the camera to the tracks alone, so a render's arithmetic
  is unchanged. A paused frame is drawn again through the turn and the zoom (`review` in `createLivePlayer`):
  its trails were laid on the screen as the film's camera saw them, so the frames that still hold light in it
  are stepped again through the viewer's camera from a copy taken where they begin (`makeTail`), made ready
  `TAIL_SETTLE_MS` after the frame comes, and at most once a tick. They begin where the light the trails held
  there has gone under half an 8-bit step at the frame (`fadeFrames` in `createFilmPlayer`: ln(light /
  TRAIL_DARK) / rate 60 Hz fades, the film's speed bending how many a frame holds, and the whole film at Trail
  Fade 0), and a pass over the trails reads their brightest light (`brightest` in the renderer, read back from
  the card): the frame on screen's, doubled for how the brightest wanders from frame to frame, says where the
  tail begins, and the brightest where it begins, read as its copy is taken, says whether what the trails held
  there is dark at the frame. Where it is not, or the pass cannot be read yet (its program starts with the
  player and nothing waits for it), the tail begins where the most light the trails can hold would be dark,
  ln(TRAIL_MOST / TRAIL_DARK) / rate, 159 frames at Trail Fade 0.15. A copy put back under another turn of the
  viewer's than it was taken under moves the camera's memory of its step by the difference (`turnBefore` in
  the scene, from the player's `load`): the next step's strokes start where the particles were seen through
  the camera as it now turns, and the bank leans into none of it, as a camera turned so since the first frame
  does. Without it the first step took the difference for a swing, and the lean it left (0.3° for a turn of 5°
  at the defaults, fading over a second) showed in a tail shorter than that. The copy comes first from the
  frames last played or sought through (`played`, at most `PLAYED_MOST`), copied whatever the viewer did to
  them and spaced so that one stands a whole tail behind any frame after them: the film's own copies are kept
  only while the scene is the film's, so a frame played after a setting was taken over in the panel, or under
  a turn, has none behind it, and a paused turn there drew nothing. They are the way the frame on screen came,
  never sought to, and a seek that goes from a copy lets them go; the film's own copies serve where they are
  nearer and the frame is the film's. With no copy where they begin, the newest before the frame gives a
  shorter tail; with none before the frame there is no tail, and the frame is not asked for again until
  another copy is kept, so the paused tick takes the copies further instead of asking every tick. The steps
  from that copy take at most `FILL_PAUSED_MS` of a tick, and a tail they do not reach goes on at the next
  from where they stopped (`tailWay`), so a tail of minutes behind its copy never freezes the page. It is the
  frame a film turned from its first frame draws there, but for a level on a few pixels near the holes
  (`three_d` at 5 s turned (5°, 2°): the same bytes; at 20 s 9 pixels, and 13 turned (35°, 12°), as before
  this tail; `immersion` at 20 s 60), and turning back draws the film's own. A turn steps the whole tail, 129
  frames on `three_d` at 5 s and 245 on `immersion` at 20 s (159 and 308 by the most light a half float
  holds), in 0.58 and 1.56 s at 1080p on an integrated Radeon 680M, and a drag with a new turn every 5 ms
  redraws 1.7 and 0.6 times a second there, and 37 at `three_d`'s 20 s, whose trails hold no light
  (docs/frame_cost.md, "A paused film's turn"). A reel gives the turn to its film clips; a fractal film and a
  flat camera have none to turn, and the stage offers none (`looks`). The trails, laid in the screen as they
  are, still streak while the camera turns. A finger is held first by what it lands on (the film's canvas, a
  part of the timeline), and a drag that takes it for its own element makes that child lose it:
  `lostpointercapture` bubbles, so an element that ends its gesture there ends it only when it lost the finger
  itself (`event.target === event.currentTarget`), or every finger's drag ends after its first move while the
  mouse's works. A film with a globe is turned the same way, its surface following the drag (`setLook` hands
  the turn to `drawGraphics`). Every particle film zooms by a pinch of two fingers, the wheel or + and -
  (`zoomFilm`, in to 8 times the film's own, out no wider than the frame at Zoom 1, where Zoom itself stops,
  since the composite reads the scene beyond the frame's edge mirrored, `scene` in `webgl_shaders.ts`, and a
  wider frame would show the picture folded at its sides; the floor is the film's Zoom where the wheel turns,
  so it never turns where nothing moves, and `track` holds the camera at it as the film's Zoom moves on): the
  zoom multiplies the camera's Zoom after the tracks, within the slider's range, and grows a globe that stands
  on the frame, which the camera does not carry; a fractal film has its own zoom and takes none. The zoom
  stays where the viewer left it, and so does a globe's turn (`holds`), until R or the transport's button that
  shows while either is changed (`ResetViewButton`) puts them back; a 3D camera's turn still eases back.
- **A change to the paused frame is checked along every way into it**: opened at `?t=`, played from the
  start, stepped with `.`, sought with the slider, after a setting moved while playing, after a turn while
  playing, and a setting and RESET moved while paused. W A S D turn by fixed degrees, so two ways to one frame
  (`.` from Home against two PageUps on the slider) compare byte for byte. The live frames of two runs are
  held against each other before a reference player made in the same page, whose 2D canvas lays a caption's
  plate otherwise from run to run: a difference inside a caption's box is the overlay's raster, not the
  scene's. A turn's tail is checked on a frame whose trails hold light.
- **A film's settings open in the Settings panel** (`startFilmSettings` and the rest in `film_session.ts`):
  with a film open, Settings takes the films panel's place and the film plays on. While the mode is open the
  page's own settings are kept aside and not written down (`holdSettingsPersistence`); the panel is shown the
  film's values as its tracks move them (`filmValues`, a few times a second, only while it is open), and a
  setting the viewer moves there is taken over (`setOverrides` in `createFilmPlayer`): it wins over the film
  and its tracks at every step, a seek included, so the film is the same film with it from its first frame;
  paused, the frame on screen is drawn again with it at once from its tail, as a turn is (RESET too), and with
  no copy to begin a tail from it shows from the next frame. The player tells a change by comparing the
  settings it is handed with the ones it holds, so `startFilmSettings` hands it a new object each time, never
  the one it wrote into. `kept` holds the film's own values under it for the moment it is given back (RESET).
  The changes belong to the film they were made in; leaving the mode puts the page's settings back as they
  were. What is on the screen is what is saved: Save MP4, the film file and its text write each changed
  setting into the film as its starting value and drop its track (`bakedSource`, a reel's film clips too),
  under the film's name with `-edited`. A fractal film has no simulation and offers none. Every control has
  its key (`SHORTCUTS`, the one list the sheet draws), a key or a click on the picture answers in the middle
  of the picture (`flash`), and the system's media keys drive it (`useMediaSession`). The pace and the loop
  live in the engine (`setRate`, `setLoop` in `createLivePlayer`: the clock runs at the pace, the sound plays
  at it, the end seeks to the first frame), so a film at twice its pace still shows the render's frames,
  stepping the ones between unshown. The player is made for the larger of the stage and the screen, never
  above the film's own size, so full screen stays sharp without a new player: measured on the development
  machine, `immersion` kept its pace, 1.000 at 1× and 1.999 at 2×, drawn at 1920×1080.
- **The film mode's timeline shows the film as the planner read it and changes it through the planner**
  (`film_timeline.tsx` the dock, `film_timeline.ts` what it reads and writes, `timeline_store.ts`): a lane to
  each track of the plan with its keys at their seconds, the shots, captions and speech as stretches, the
  playhead on the film's time. A change (a key moved to another second, its value or its way of arriving, a
  key added at the playhead or taken out, a lane for a setting the film does not move yet) is made to a copy
  of the film's JSON and handed to `editFilm` in `film_session.ts`, which reads it as any film is read and
  hands it to the player it has (`retrack` in `createLivePlayer` and `createFilmPlayer`); what the planner
  refuses is shown in its own words and the film stays as it was, so the dock keeps no film of its own and can
  make none the planner would not take. A script's film is changed as the JSON it comes to
  (`LoadedFilm.source`), and the changed film is kept in the mode as `<name>-edited.json`, which Save File and
  Copy Text give. The JSON before each change is kept to go back to (`history`, Ctrl+Z). A lane the plan made
  itself (a journey's) is shown and not changed; a reel and a fractal film have no lanes here. A new kind of
  thing on a film's timeline gets its lane in `readTimeline` and, to be changed, its keys in `sourceKeys`.
- **A change of the timeline keeps the player**: a film whose tracks, `speed` or `fade` alone changed is taken
  by the player that plays it. `tracksPart` (`film_track.ts`) gives the second two tracks of one key part ways
  at (the key before the first that differs, since a key changes the way to it); the player's plan takes the
  new tracks, the copies up to that second's frame stay and the later ones go, and a frame on screen after it
  is drawn again from the newest copy before it, so a change behind the playhead costs the steps from that
  copy and one ahead of it costs nothing. A new player is made, at the second the last one stood at, only
  where something made before the first frame came from what changed: a change from the film's first second on
  (the warm-up and the first copy hold it), a track of words or of a setting a title is drawn from
  (`TITLE_DRAWN_KEYS`) or of `planet` (`PREPARED_KEYS`), a lane added or taken out, another frame
  (`FRAME_KEYS`), any key of the film besides the three (`sameBut`), a looping film, a journey (`powers`), and
  a change that lands between two steps of a seek. Something new a player makes before its first frame from a
  track joins `PREPARED_KEYS`. The dock reads the plan the film was loaded with (`LoadedFilm.plan`, never
  played, so its settings stay the film's first) and plans nothing itself, and the player takes that plan's
  tracks, which are only read, so a change plans the film once (a film fitted to the stage, `fitFrame`, is
  planned once more for its frame); a lane of more than `MOST_KEYS` keys (a script's `drive()` writes sixty a
  second) is drawn as one stretch with their count, and the settings a lane can be added for are listed only
  while that field has the focus. Measured on the development machine (RTX 3070) with `rapid`, 26 s at 1080p
  and 60 fps, paused at its 12th second: a key ahead of the playhead is taken in 37 ms and draws nothing, the
  16th second's key of the camera's zoom (the way from 3.9 s) in 295 ms, and the same film in a new player
  stands at that second after 1557 ms; the frame is the same in both, pixel for pixel, paused and after a
  change made while it played.
