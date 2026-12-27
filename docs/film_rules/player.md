# Films: the film's scene and its player

The rules of the scene a film plays in, the film mode and its player (docs/films.md says which code they
hold). The code's comments say how each works; these are what a change keeps.

## The film's scene

- **A film plays in a scene of its own** (`src/lib/film_render.ts`): a second `createScene` on a canvas of the
  film's size, started from the page's defaults (never this browser's settings) and stepped by a fixed `dt`
  with no clock, so the page's scene and saved settings are never touched and a slow machine draws a fast
  one's frames. A preview frame is the frame the render makes.
- **Motion steps at about 60 Hz up to 60 fps** (`frame.present` false between two frames), and once a frame
  above, up to 240 fps: the same motion at any rate, not the same frames. Tracks move at every step, each at
  its own second, so a fast one streaks as it does live. The steps are `film_play.ts`'s, with no canvas, so a law plays
  a film in Node as every player does (`scripts/laws/film.mjs`).
- **A step holds two times**: the scene's seconds, which `speed` bends, and the film's (`filmSeconds` of `advance`), by
  which its keys move. What answers how fast a key moves counts the film's, or slow motion exaggerates it: Camera
  Bank's lean, with its lag.
- **The hole stands at its key in every frame** (`SceneInput.filmed`), in the warm-up and for a film in the page's scene
  too; the spring is the page's and the pointer's. A hold key is a cut (docs/scene/companion.md, "A hole moved at or
  past light is a cut").
- **Its particles are stepped by the graphics card as the page's are**, and its bytes are *deterministic*: two builds
  are compared on one machine.
- **Every program a film's frames take is made before its first frame** (`filmPrograms` of `film_programs.ts`,
  handed to `scene.expect`): the step's variants (`src/lib/step_gates.ts`), the composite's and each effect's
  own. The player waits for those alone, so no frame of a render steps on another's text or waits for the
  driver.
- **A film's context is never restored**: one the browser takes back stops the film with words that say so,
  while its shaders compile (`sceneBuilt`) or at the next frame (`drawFrame`), since a lost context reads
  every program unfinished and draws nothing. A context the browser refuses names its reason
  (`webgl2Context` in `gl_program.ts`, the words of its `webglcontextcreationerror`): Chrome refuses a site
  whose context it lost until it is started again, which no card or setting of the page lifts.

## A looping film

- **A looping film's last frame runs into its first** (`loop`, `createFilmPlayer`): its seconds go round
  (`loopTime`, inside `track`, so a track needs no form of its own), and its first frame is one more step after
  a lead-in stepped exactly as the film's last frames, not a still frame 0.
- **A second scene of the same seed makes the blend** (`secondWork`), laid over the last frames by a rising
  share as a reel's dissolve is. Both read one `input`, so the hole, the grids and the camera coincide and only
  the fields dissolve; the fade, shapes and captions are drawn once over the mix.
- **The second scene is made with the player**, once the first has its programs, never mid-film in a render,
  and only once the frames asked for reach its work (`through`), so a preview of the earlier frames pays
  nothing; one that cannot be made leaves a note and no blend.
- **A scene is never restarted to serve again**, since `restart` leaves the pair, the camera's ease, the
  horizon's turn, the clouds' drift and the renderer's textures as they were: in the film mode `drawFrame(0)`
  after the last frame hands the film to the second scene (`wrap`) and makes a fresh one `LOOP_NEXT_MS` later.
- **Every round's frames are the render's**: the second round's first frames are byte-equal to the first's,
  and the join stands from its neighbour as neighbours do.
- **What turns on the scene's own clock ghosts through the blend**, the two scenes reading it a film-length
  apart: `noteSeam` in `planFilm` names it, with every track, speed and fade that ends where it did not start.
  A new thing on the scene's clock that draws sharp geometry joins that list.

## The film mode

- **The film mode plays a film live** (`film_live.ts`, driven by `film_session.ts` and `film_mode.tsx`) with
  the players a render draws with (`createFilmPlayer`, `createReelPlayer`), paced by the
  clock, so every frame shown is the render's while the viewer leaves the camera alone. A frame there is no
  time for is stepped unshown; a film further behind slows down rather than skip ahead.
- **Settle Field First off, a film is watched as if it said `"settle": false`** (`unsettled` of `createLivePlayer`),
  its frames then not the render's. The switch is this device's: Save MP4 and the film's file keep what the film says.
  Moved while a film is open, it makes the player anew behind the picture, at the same second.
- **A film loaded there goes through the same planners and renderers**, and finds the files it names among
  those given beside it, then in `films/`, which `film_library.ts` bundles as lazy chunks by their path from
  `films/` on (a file's last name alone when unique). A new kind of film plays live once `loadFilm` and
  `makePlayer` know it.
- **The film's card keeps one height for every film**, loading or not, so switching films moves nothing in the
  panel; the transport stays, idle, while the next film loads. The card stands at the panel's foot and only
  the library's rows scroll, between the search and it; under 768 px it stands over the library in one scroll.
  What opens as a film plays stays open as another is picked, so no row pressed moves.
- **A film left while it is made ready hands the driver nothing more** (`awaited` of `createFilmPlayer`), and
  its context goes once the driver is done with what it has: a program thrown away under the compiler holds
  the process every tab is drawn by.
- **A video being made holds its film**: every way another would open or this one play is refused in one place
  (`savingHolds`) in one text (`SAVING_HOLDS`), which what is dim for it says too. Closing the films asks
  first (`closeAsks`), and so does the browser before a reload.
- **How a save goes is said in one place at a time** (`use_save_stop.ts`, `film_save_stop.tsx`): on the line
  held under Save MP4 in the film's card, or on a plate at the top of the picture where the card is out of
  sight. Its end (`saveEnd`) stays on that line until the next save or film.
- **A pasted text that does not read as a film leaves the film in hand** (`readsAsFilm`), as files of no kind
  a film takes do; a `.json` or `.js` file is opened whatever it holds; a library film whose text does not
  come is named over the stage with Try again (`unopened`).
- **A film changed here is written down in Recent** (`keepFilm`): 0.6 s after its last change, and as the film
  or the page is left. Every write reads what the browser holds first and changes its own part alone (`store`
  in `film_store.ts`, `film_recent.ts`), so two tabs share one Recent. It holds the films changed here while
  they fit `RECENT_ROOM` together (room for twelve of the longest), and six only opened; one that goes is
  named, and a still is left out where it would cost a film its place (`recentPictured`). A row has its film's
  frame (`takePicture`), length and source (`sourceWords`).
- **A film from outside the library, or changed here, is named in place**, in the card and in Recent, by a
  press on its name or the key a file is renamed by (`renameFilm`), a step of its history (`namesOver`); the
  name is its file's and its video's. A copy of another film is called by that film's title with `edited`
  after it (`editedName`), and one that comes under a name kept here takes the first number free
  (`nameAsItComes`). The film in hand is named by `titleInHand` everywhere; Changed names the film its
  settings are counted from.
- **The library is one Tab stop** (`use_one_stop.ts`), Recent with it. Its search takes the words in any order
  (`holdsWords`); the search, the folds and the scroll are kept in the store (`library`) for the way back.
- **The stage is given and taken back by its own element** (`attachStage`, from the stage's ref in
  `film_player.tsx`), never by an effect's cleanup: StrictMode runs that twice in development and left a stage
  without a player.
- **A film with `fitScreen` takes the stage's shape** (`fitFrame`): the mode plans it at the stage's
  proportions, its long side the film's own, and a stage that settles into another shape makes its player
  anew at the second it had reached (`refit`, after `REFIT_WAIT_MS`); a render, a preview and Save MP4 keep its
  width and height. Only a film that places its things in shares of the frame and sizes them by its short side
  stands in every shape, so it is the film's choice.

## The film's sound

- **A film opened with a sound file beside it plays it** (the library's own are silent) in an `<audio>` element
  (`createLivePlayer`), fetched a piece at a time and decoded off the main thread; the page holds only its address
  until the film is played, and `renderLoaded` hands it to the render, so Save MP4 has the sound.
- **While the sound plays it is the clock**: a picture more than `SOUND_DRIFT_S` (40 ms) from it is set by it, and
  each holds the other while it catches up. Pause, a seek, a render and the end stop it; the frame a seek shows
  starts it again.
- **A browser that blocks sound before a touch plays it muted**, still the clock, and the transport's sound
  button asks to turn it on; the mute outlasts a reload.

## The video player

The film mode is a video player first (`film_player.tsx` the stage and its transport, `film_mode.tsx` the
panel): what a viewer of any video player reaches for is there and works as it does there.

- **The picture answers the pointer**: a click plays and pauses, a double click and F go full screen (the
  toolbar's button too, `fullscreenTarget`); on a touch screen a tap plays and pauses and a double tap at a side
  seeks ten seconds. A key or a click answers in the middle of the picture (`flash`).
- **The picture has the whole of its frame**, kept 60 px from the top only where, fitted, it would come under
  the bar's end (`use_picture_room.ts`).
- **Full screen gives the picture the screen**: the transport and the cursor step aside while the pointer rests
  and the film plays, and the film's title and chapter stand at the top while they show.
- **The transport holds** the seek bar (a reel's chapters named under the pointer; a drag scrubs, held still
  until let go, `scrubFilm`; it leaves while a film's timeline is open, whose ruler seeks in its place,
  `film_seek.ts`), play, five seconds back and on, the next film, the sound and its loudness, the time (played
  or left), a reel's chapter menu, the pace, the loop, the keys' sheet and full screen. Under 768 px the pace
  and the loop leave it to an open timeline and to the way back from a turned view.
- **The end offers the film again** and starts the next one after `UP_NEXT_S` unless the person touches
  anything. A film with settings moved in it waits, and nothing lies over the picture while the timeline is
  open.
- **A film of two minutes or more opens where it was left** (`positions` in the store, forgotten at its end),
  and says so with a way back to its start.
- **Escape closes the panel only with the focus in it**, so a press on the stage never ends the film.
- **Every control has its key** (`SHORTCUTS`, the one list the sheet draws), and the system's media keys drive
  it (`useMediaSession`).
- **The pace and the loop live in the engine** (`setRate`, `setLoop`), so a film at twice its pace still
  shows the render's frames, stepping the ones between unshown.
- **The player is made for the larger of the stage and the screen**, never above the film's own size, so full
  screen stays sharp without a new player.

## Every film seeks

- **A seek goes from a copy**: the seek bar, the timeline's ruler, the buttons and the keys go to any frame,
  the render's. A scene only goes forward, so `createLivePlayer` keeps copies along the film, and a seek puts
  back the nearest before its frame and steps the rest unshown.
- **A copy is the player as one frame left it** (`save` in `scene.ts`, `film_render.ts`, `reel_render.ts`):
  what the main thread carries from step to step, copied whole by `state_copy.ts`; what the card keeps between
  frames, copied on the card; the film's settings and the title sprite in place.
- **Anything new the scene or the renderer carries from one frame to the next joins the copy**, or a seek
  shows another frame than the render: on the main thread a field of `own` in `scene.ts` (`docs/render.md`,
  "The scene's state is in one place"). `node scripts/lab.mjs seek` holds the scene's: a play and a seek from
  a copy to one frame, its measure() and its bytes, in scenes where a memo, the merger and the sheet's marks
  run. A film's player is checked with two live players, one with `keep: false`, compared pixel for pixel
  after the same seeks (an overlay's picture differs on its first frames: Chrome's, not the scene's).
- **Copies are kept every `KEEP_SECONDS`**, thinned past `KEEP_BYTES`, and taken further from the newest in
  what a tick leaves of the main thread (`FILL_PAUSED_MS`, `FILL_PLAYING_MS`) and of the card, whose fence
  (`mark`) sizes each fill: a playing film's has until its next frame is due (`weighFill`).
- **Only a frame the film alone put there is kept**: none while the viewer turns the camera or tilts a phone,
  and settings taken over drop every copy but the start, so the film is the same film with them from its first
  frame.
- **A looping film keeps none while its second scene works.** A reel keeps them while one film clip alone is
  open, and keeps the frames it steps unshown into a clip (`stepped` in `reel_render.ts`).
- **A copy fits only its own renderer**: a lost context or a resize lets them go. A new kind of player gives
  its `keeper`.

## The viewer's camera

- **A drag on a film or W A S D turn its camera round the hole** as the page's camera turns (`setLook` adds
  the turn to Orbit and Elevation after the tracks). Playing, it eases back to the film's own a moment after
  the last turn (at once with reduced motion, or with R); paused, it stays until play or R. With the timeline
  open the first turn, zoom or setting moved pauses the film, and the turn stays until play, R or a seek,
  which says that it was not kept.
- **The turn only sees the scene**: the particles go on as they would, so a seek, a save or a turn back finds
  the film's own frames, and with no turn a render's arithmetic is unchanged.
- **A globe turns the same way** (`setLook` hands the turn to `drawGraphics`). A reel gives the turn to its
  clips.
- **Every film zooms** by a pinch, the wheel (eased as every scroll, `scroll_motion.ts`) or + and - (`zoomFilm`), multiplying the camera's Zoom
  after the tracks and growing a globe on the frame.
- **The zoom goes in to 8 times and out no wider than the frame at Zoom 1**, since the composite reads the
  scene beyond the frame's edge mirrored and a wider frame shows the picture folded; its floor is the film's
  Zoom where the wheel turns, so it never turns where nothing moves.
- **The zoom and a globe's turn stay where the viewer left them** (`holds`) until R or `ResetViewButton`; the
  camera's turn still eases back.
- **A drag ends only when its own element lost the finger** (`event.target === event.currentTarget` on
  `lostpointercapture`, which bubbles), or every finger's drag ends after its first move while the mouse's
  works.

## The paused frame's tail

- **A paused frame is drawn again through the viewer's turn and zoom** (`review`, `makeTail` in
  `createLivePlayer`): the frames whose light its trails still hold are stepped again through the viewer's
  camera from a copy where that light begins (`fadeFrames`, read off the trails' `brightest`). It is the frame
  a film turned from its first frame draws, but for a level on a few pixels near the holes, and turning back draws
  the film's own. Its cost is docs/frame_cost.md's, "A paused film's turn".
- **A copy put back under another turn moves the camera's memory of its step by the difference**
  (`turnBefore`), or the first step takes the difference for a swing and the bank leans.
- **The tail starts from the frames last played or sought through** (`played`) where the film's own copies
  stop (a setting taken over, a turn); with no copy behind the frame there is no tail until one is kept.
- **The tail's steps take at most `FILL_PAUSED_MS` of a tick** and go on at the next (`tailWay`), so a tail of
  minutes never freezes the page.
- **A change to the paused frame is checked along every way into it**: opened at `?t=`, played from the start,
  stepped with `.`, sought with the slider, after a setting or a turn moved while playing, and a setting and
  RESET moved while paused. W A S D turn by fixed degrees, so two ways to one frame (`.` from Home against two
  PageUps) compare byte for byte. Two runs' live frames are compared before a reference player is made in the
  page, whose 2D canvas lays a caption's plate otherwise from run to run. A turn's tail is checked on a frame
  whose trails hold light.

## The film's settings

- **A film's settings open in its Simulation** (the row of that name in the film's card, `startFilmSettings`
  in `film_session.ts`): the deck stands for the film while it plays on, the whole bar with the film's name
  and the way back, the cards over the film, its stage under the bar and between the stacks (`--stage-left`,
  `--stage-top`, `--dock-right`). The page's own settings are kept aside and not written down
  (`holdSettingsPersistence`), and the cards show the film's values as its tracks move them (`filmValues`).
- **A setting the viewer moves there is taken over** (`setOverrides`): it wins over the film and its tracks at
  every step, a seek included, so the film is the same film with it from its first frame; paused, the frame is
  drawn again with it from its tail.
- **The player tells a change by comparing the settings it is handed with the ones it holds**, so
  `startFilmSettings` hands it a new object each time, never the one it wrote into; `kept` holds the film's own
  values for RESET.
- **The changes belong to the film they were made in**: leaving the mode puts the page's settings back, and
  the settings moved in the film stay with it, its steps back too, for when the mode opens again.
- **What is on the screen is what is saved**: Save MP4, the film file and its text write each changed setting
  in as the film's starting value and drop its track (`bakedSource`, a reel's film clips too), under the name
  the changed film is kept by (`ownNameOf`).

## The timeline dock

- **A film's timeline is a dock under its player** (`film_timeline.tsx`), opened and closed by the transport's
  Timeline button, which shows it open, or by T: a lane to each thing the film moves, named as its setting,
  with its value at the playhead and its keys at their seconds.
- **One picked key is edited in the dock's header**: its second, its value and its way of arriving, in the
  control its kind takes and its setting's unit; a number past an end is taken as the end. A star system opens
  its card over the film at the key's second, where Keep writes the change, and its list is copied and pasted.
- **Several keys are picked** with Ctrl or Shift and a press (Ctrl+Space), and moved, copied, pasted at the
  playhead on their lanes and taken out together, each act one step.
- **The keyboard does what a pointer does to a key**: the arrows move it a frame (ten with Shift), Delete
  takes it out, Enter goes to its second, Escape puts back one being moved, then lets the picked go. A lane is
  one Tab stop: Ctrl with left and right goes along it, up and down to the lanes beside.
- **A lane's name opens its menu**, which takes the lane out whole; a double click on the lane's time adds a
  key at that second.
- **Ctrl+Z takes the last change back**, and Ctrl+Shift+Z or Ctrl+Y puts it again, wherever the focus is but
  in a field with typing not entered (`use_film_history.ts`).
- **The dock's header keeps its height**: one line in it says what is wrong with a change, in the planner's
  words, what the field in hand takes, or what Keep would write; on a phone it has two. A finger pastes by the
  button in it (`film_paste_button.tsx`).
- **Keep writes what the hand did at the second on screen** (`film_keep.ts`, `keepAt`; the key I): the
  camera's turn and the settings moved in Simulation become keys there, from the film's own value at 0 where
  no lane stood; at 0 they are the film's start. It stands in the dock's header, dim with its reason while
  there is nothing to keep, and, while no timeline stands under the player, in the transport, there only while
  it can keep. An angle past ±180 is two keys at the crossing's second, which the dock does not draw.
- **The lanes' time zooms about the playhead** (Ctrl with the wheel, a pinch, + and -; `closestZoom`,
  `zoomScroll`, `playheadScroll`): one wide stretch in a native scroller with `--zoom` its only number, so no
  lane is drawn again. It stands still while a key is held.
- **The dock is as tall as its lanes**, from two to its cap (`film_dock.ts`), and keeps its height while
  another would carry the lane under the pointer away (`useStillHeight`). Under 768 px it takes the place of
  the panel's strip and yields to a picture of 12rem; a reel, and the deck standing for the film, have none,
  and T says why (`timelineUnfit`).
- **The timeline shows the film as the planner read it and changes it through the planner**
  (`film_timeline.tsx`, `film_timeline.ts`, `timeline_store.ts`): a change is made to a copy of the film's
  JSON and handed to `editFilm` in `film_session.ts`, which reads it as any film is read; what the planner
  refuses is shown in its own words and the film stays as it was, so the dock keeps no film of its own. A
  script's film is changed as the JSON it comes to, kept under a name of its own (`ownNameOf`): the one it has
  where it was made here or changed before, else a free one, new to each opening.
- **Everything done to a film takes its turn in one line** (`filmEdits` in `film_steps.ts`): a change, a step
  back or on, Keep, a reset, a save's start, another film's coming; each is an act on the film as it stands
  then, so none made while another is read is lost. A step is a change or a setting moved (`FilmStep`), and
  moves of a run are one (`gatherEdit`). A setting moved while a step is read stands over the film gone to, a
  step of its own (`stepRead`); a turn let go by a seek is the last step while nothing is done since
  (`turnLost`). A page that goes writes down what was asked for and not read yet (`leavePage`).
- **A lane the plan made itself** (a journey's) is shown and not changed; a reel has no
  lanes. A new kind of thing on the timeline gets its lane in `readTimeline` and, to be changed, its keys in
  `sourceKeys`.
- **The dock plans nothing itself**: it reads the plan the film was loaded with (`LoadedFilm.plan`), and the
  player takes that plan's tracks, so a change plans the film once. A lane of more than `MOST_KEYS` keys is
  drawn as one stretch with their count, and the settings a lane can be added for are listed only while that
  field has the focus.
- **A change of tracks, `speed` or `fade` keeps the player** (`retrack`): copies before the second the tracks
  part at (`tracksPart`) stay, so a change ahead of the playhead costs nothing.
- **A new player is made, at the same second, behind the picture of the one that stands (`startPlayer`'s
  `behind`), where something made before the first frame came from what changed**: a change from the film's
  first second on, a track of words, of `TITLE_DRAWN_KEYS` or of `PREPARED_KEYS`, a lane added or taken out,
  another frame (`FRAME_KEYS`), any other key (`sameBut`), a looping film, a journey, a change between two
  steps of a seek. Something new a player makes before its first frame from a track joins `PREPARED_KEYS`.
