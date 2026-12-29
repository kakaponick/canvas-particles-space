# UX: the scene worked by hand

CLAUDE.md's "UX" says how a UI change is judged and `docs/ux.md` holds the patterns every panel shares; here
is how the mouse, a finger and the keys work the scene, and what is drawn over it. `DESIGN.md` says what it
looks like. A gesture or a key changed here changes its line in the card of controls (`controls_help.ts`), and
a key the words a screen reader hears too (`CAMERA_KEYS_HELP` and `CAMERA_KEY_SHORTCUTS`, `camera_keys.ts`).

## A press on the scene

- **A gesture on the scene is the canvas's own** (`particle_canvas.tsx`): Pointer Events on the canvas alone,
  the pointer captured from its press to its lift, so a press, a lift or a wheel on the UI never acts on the
  scene, and a drag that leaves the canvas still ends on it. One gesture runs at a time, and nothing acts
  before the scene is drawn and the opening hands it over (`sceneIsLive`), which it does no sooner than
  the scene is up, skipped or not (`skipAsked`). A press is a click or a tap until
  it has moved more than 4 CSS pixels (a finger 10); past that it is a drag, and its lift clicks nothing. Two
  clicks or taps within 400 ms and 24 px are a double.
- **What a press starts is settled at the press**, by the first of these that holds (`handlePointerDown`):
  1. the right or the middle button: a slide of the view, on the hole as off it;
  2. on a handle that is on show, the hole's or, while the start is placed, the start's: the handle dragged. Beside a
     start being placed the next that can hold is 6;
  3. on the second hole, nearer its middle than the main one's: the second hole carried;
  4. a mouse or pen on an anchored hole's rim, within 5 px of its shadow's edge, the shadow drawn 12 px or
     more in radius: the hole sized;
  5. on a hole the pointer can pick up: the hole carried;
  6. a mouse or pen with Shift: a slide of the view;
  7. else the camera circled round the hole.
- **Escape takes a gesture back**, and so do a `pointercancel` and a lost capture: a carried hole heads back
  where it was, a sized one takes its size back, a handle's settings and the second hole's go back, a camera
  turned or slid goes back with Auto Orbit as it stood, a pinch's zoom, pan and roll go back. Leaving the
  window ends a gesture as it stands.
- **Each button of the mouse has its click.** The left sets a following hole down where it stands, or picks
  up the anchored hole it is on, which then follows from the pointer; beside an anchored hole it moves
  nothing, so a stray click never sends the hole across the scene. Not dragged, the right opens the scene's
  menu at its point and the middle puts the camera back. No button opens the browser's menu or its scroll;
  the buttons past the right one stay the browser's.
- **A double click or tap zooms twice as close toward its point, and on the hole frames it** (`zoomInAt`); it
  moves no hole, and the switch its first click made is taken back. It never zooms out: on a hole drawn as
  large as its frame or larger it zooms twice as close on the hole.
- **The hole is grabbed where it is drawn** (`scene.seeHole`), at every pose of the camera: a
  mouse or pen picks up an anchored hole within 1.5 shadow radii (24 px at least), a finger a hole either way
  within 2.2 (48 px). A following hole stands under the mouse already, and shows it no rim.
- **A carried hole goes in its own plane**, the scene's plane at its depth, under the pointer and as far from
  it as it was grabbed (`scene.headHoleFor`); seen nearly edge on, the plane's horizon is as far as it goes.
  With Shift it keeps to one line, across or down, the one it has gone further along since the press. Within
  8 px of the frame's middle lines it holds on to them, each by itself, and Alt lets it pass. The mouse drops
  it anchored; a finger leaves it following or anchored as it was. A following hole follows the mouse over
  the canvas alone, never over the UI.
- **A drag of an anchored hole's rim sizes it so the rim follows the pointer** (`sizeByEdge`): its size times
  the pointer's distance from the hole's middle over the press's, on the Size slider's step and never under
  0.5 of its percent, which would take the hole from under the pointer.
- **The second hole is carried as the main one is** (`carrySecond`): picked up within the same reach of its
  shadow, by a finger either way and by a mouse or pen while the main hole is anchored (a following hole takes
  the pair's centre with it). It goes under the pointer in the plane the pair turns in, about the centre the
  two keep, which is the hole's place: the drag writes Distance and Orbit Phase, the two settings that place
  it (`scene.placeSecondFor`, `secondPlaceFor` of `camera_pose.ts`), so the main hole moves the other way by
  its share of the gap. While it is held the pair turns on, and a frame of the hand's lays it under the
  pointer again. The hand never brings the two nearer than where their shadows touch, where they would begin
  to merge: Distance's slider does.
- **A body of the list in the hole's stead is the hole** to the hand: it stands where the hole
  stands and is picked up, carried, sized and framed as the hole is, by its own rim, not the shadow's under it.
- **The interface names what stands there** (`stead_words.ts`): the planet, the star, the Earth, the hole. A hint, a
  menu, a button, a said line or a key's words take the name and the reason there is no hole from it, and write
  neither. Where nothing stands, a drag turns the view and what moves with the hole's place is the scene.
- **A drag of the left button circles the camera**, 0.3° a pixel times the user's Turn Pace: across turns
  Orbit Angle, down raises Elevation, which Invert Vertical Drag turns round. Both go all the way round: over a pole
  the camera stands upside down on the far side, and a turn aside begun there (a drag, the gizmo, its steps, an arrow, a
  film's own) goes the other way round (`uprightAt`), so the picture follows the hand.
- **A long drag of the mouse goes on past the window's edge** (`askLock`): a turn, a slide or a carried hole
  whose pointer reaches the edge takes the pointer's lock, once a gesture, and from there the pointer's moves
  alone carry it on; the lock goes back at the lift, at Escape (which the browser keeps to itself under a
  lock, so a lock it takes back is read as Escape) and when the window is left, and the pointer is back where
  it met the edge. Never before the edge: every lock shows the browser's own notice. The browser gives it
  within a few seconds of the press, or once the page has itself given one back; refused, the drag goes on
  as far as the pointer does. A finger, a pen, a handle and the rim take none.
- **The camera circles the hole wherever the hole stands.** The circle's centre is the hole's depth on the
  line of flight, which a hole that follows the pointer or is anchored aside leaves, and so does a view that
  was slid: a turn of the hand (`turnTo`) moves the camera across its own axes as `orbitShift` of
  `src/lib/camera_pose.ts` says, so the hole stays where it was on the screen, as large (its law is in
  `scripts/laws/world.mjs`, the camera's poses in `docs/scene/step.md`). A drag, its glide, the gizmo, its
  steps, an arrow key and a side's view turn so.
- **A slide of the view keeps what is under the pointer under it**: the camera moves across its own axes
  (Move Right, Move Up), a radius to as many pixels as the hole's shadow is drawn in.
- **A finger does what the left button does, and has gestures of its own**: a swipe circles the camera; a
  single tap does nothing, as a finger has no hover for the hole to follow. Two fingers zoom about the point
  between them by their spread and carry that point, and their twist, once past 8°, rolls the camera (Roll); a second
  finger ends the first one's gesture as it stands, and the pinch ends when either lifts. A finger resting
  500 ms inside its slop opens the scene's menu where it rests.

## The handles on the hole

- **An anchored hole has two handles** (`hole_handles.ts`), on show while a resting mouse is near it, within
  28 px of the farthest of them, and gone otherwise, so nothing stands over the picture: the tip of its
  spin's axis, and a knob on a rail beside it for its Depth. Its size is its rim's. A following hole has
  none (it stands under the pointer), and with the deck put away none shows or is taken. A press takes a
  handle within 10 px of its knob, the nearer of the two.
- **A hand is offered only what moves the picture.** A handle, a hint and a row of the card of controls ask whether
  their setting acts now (`actsNow`, `useActs` of `setting_inert.ts`: the gate of its spec), the hole's place
  `placeMoves` (`stead_words.ts`); a wheel or a key that moves nothing says why. The flight's speed acts on stars in
  orbit too: a change of it pushes them, which no still of a steady speed shows. So a hole that does not spin has no
  tip, one with no particles round it no rail, and the Earth no way to follow the pointer. A setting the hand is given
  gets its `gate` first (`docs/settings.md`).
- **A mapped planet's tip is its own north** (`axisKeys`), in the hole's stead and, with no hole, as the list's first body
  (`firstOnScreen`), since it does not turn by the hole's spin: Roll is its way on the
  screen, 90° less Facing Latitude its lean.
- **The tip of the spin's axis is where the camera sees the axis** (`axisSeen` of `camera_pose.ts`): a line
  from the hole's middle, 1.5 shadow radii long side-on (32 px past the rim at least, 0.4 of the frame's
  short side at most), shorter by its lean toward the line of sight; a tip that is the end away from the
  camera is hollow on a dashed line. With the camera at rest its way on the screen is Spin Axis and its
  length the sine of Spin Tilt.
- **A drag of the tip lays Spin Axis and Spin Tilt** (`dragAxis`, `axisLaid`), on their sliders' steps, the
  tip as far from the pointer as it was taken: the axis the camera sees there, on the side of the hole it
  was on at the press, so the far side is reached by turning the camera or by the slider. Past its whole
  length it is side-on, which is said; within 5 px of the hole's middle it lies along the line to the camera.
- **The depth's rail is the field from its near end to its far** (`dragDepth`): 1.1 shadow radii long (72 to
  132 px), on the tangent of a circle 30 px outside the rim at the hole's lower right, or on the side that
  has room; a wide tick at the near end and a narrow one at the far, the knob Depth's share of the way. A
  drag of the knob moves Depth by the pointer's way along the rail, on its slider's step; its ends are said,
  and so is Nearest Pivot where the knob passes below it.
- **A finger's tap on the hole shows its handles**, following or anchored; it takes one within 22 px of its
  knob, a target of 44. They go when it taps or drags elsewhere, and 5 s after it last touched them.
- **A handle's hover, cursor and words**: the one under the pointer is drawn heavier with a larger knob, the
  cursor is grab on the tip and a resize cursor along the rail, and it says what it moves as the pointer
  comes on it and as a drag moves it, as its sliders write it. A dragged handle shows alone. The keyboard's
  way to what a handle or the second hole's carry moves is its row in the deck.

## The start of the flight

- **The disc the flight begins in is placed on the scene itself** (`start_sight.ts`, `togglePlacing`): Place on scene in
  the Particles card, its row in the card of controls or the palette stands it over the picture as the camera sees it,
  its rim an ellipse and a knob at its middle. It is asked for, not shown by a resting pointer: at the
  defaults it lies under the hole.
- **While it is placed it alone answers**: the hole beneath is not picked up, sized or switched, and its handles do not
  show. A drag of the knob lays Spawn X and Spawn Y on the plane the disc stands in, as one named step; within 8 px of the
  line of flight it holds on to it, which Alt lets it pass, and Shift keeps it to one line. A drag of the rim lays Spawn
  Radius. A drag beside it turns the camera, so the disc is reached from the side too.
- **A middle outside the frame has its knob at the frame's edge**, hollow, 28 px in, and a drag brings it back in.
- **It ends** by a click or a tap beside it, Escape on the scene, or the same button.
- **Its keys, on the focused scene while it is placed**: W A S D move it by a hundredth of Field Depth, the square brackets
  widen and narrow it by a tenth, with Shift a fifth of that, each step told to a screen reader.
- **A move of its rows alone shows the disc for 1.2 s**, a preset or a link does not.
- **What a drag did is said**, since a slow flight shows its new start only as it comes: "New particles start here". Refill
  makes the field anew from the start as it stands (`sceneHand.fillField`).

## The wheel

- **Everything the wheel moves goes one way** (`scroll_motion.ts`), Lenis's: a turn of the wheel moves a goal, and each
  frame covers the same share of what is left to it by the clock, e times less every sixth of a second, so notches run
  into one motion at any frame rate. The zoom, the slide, the speed, the hole's size, the descent and its look, a film's
  zoom, a slider's value (`value_scroll.ts`: through what lies between its steps, landing on one; a count goes at once) and
  every list of the page that scrolls (`panel_scroll.ts`, one listener for all) take it from there: a new thing
  the wheel moves takes `createScroller` and never writes on the event, and lint refuses the wheel's own deltas read
  anywhere else. A frame of no time moves nothing, a press ends
  it, a finger is not eased, and reduced motion has it at once.
- **The wheel over the scene zooms the camera toward the pointer** (`aimZoom`), by e^(-pixels / 450), a
  quarter more a notch, times the user's Zoom Pace, no frame past Cut at Zoom's jump so the
  trails streak and are not cut (`zoomToward`, `camera_hand.ts`). The point of the picture under the pointer
  stays under it (Pan X and Pan Y follow), as far as the frame lets it. Out past the whole picture
  the camera backs off along Move In until the hole's shadow is 2 px in radius (`FARTHEST_SHADOW_PX`), the
  slider's end at the latest: there the scene says so with the way back, and takes the keyboard's focus where no control holds
  it, so Home and Backspace are its own.
- **A trackpad's pinch is the same zoom**, by e^(-pixels / 300): the browser sends it as the wheel with Ctrl.
  A wheel turned sideways slides the view across. With the user's Trackpad on, the wheel without Ctrl is two
  fingers that slide the view both ways, and the pinch alone zooms.
- **With Shift the wheel changes the speed, with Alt the hole's size**: the speed by Scroll Speed Step a
  notch, up faster; the size by e^(-pixels / 600). The page behind never scrolls or zooms by the wheel, and
  the canvas takes no touch of the browser's either (`touch-action: none`). Over the deck the wheel is the
  deck's.
- **What the hand writes is finer than a slider's step**, so a drag turns and slides evenly
  (`camera_hand.ts`): a tenth of a degree, a thousandth of the zoom and of a pan's radius, a hundredth of a
  move's and of the hole's size. A key moves by the slider's step.

## Down in the hole

- **While the camera goes down into the hole (`isDescending`) the hand is the descent's** (`descent_hand.ts`), and nothing
  of the scene it would take hold of answers: no click, handle, carry, slide or size. It begins at 8 r_s looking at the
  hole, from the side the camera stands on, as one step of the history, and lights the Nebula where the sky has stars
  alone; leaving brings back the view and the sky it began from.
- **No way down by hand ends in black.** Every hand goes along one scale, the logarithm of what is left to where the view
  ends (`descentDepth`), which the picture changes evenly along, and stops at the last place with a view, said with what
  goes deeper: hovering, a ten-millionth of r_s over the end, where the sky is a point, closing to it as the root of what is left. On the way the camera tips up after the sky as the dark grows (`aimOnSky`, `descent_look.ts`, which goes by the place and the hand's look, never by the look it moves), and tips back to the hand's own
  look on the way up. The law is in `scripts/laws/fall.mjs`.
- **The wheel up and a pinch open go down**, 280 pixels an e-fold; a drag, a swipe and a trackpad's two fingers look
  round with the sky under the pointer (Look, and Turn about the vertical), whatever the button; both go all the way round, and past straight up or down the
  camera is upside down. A right-click opens the
  descent's own menu and a middle one puts the view back.
- **The panel** (`descent_panel.tsx`) stands where the view's controls stand, along the foot on a narrow screen: the distance and
  what the camera is past, a gauge of the way with the photon sphere and the horizon on it, going by itself, Hover or
  Free fall (where hovering ends its button is Fall inside, the way on), and Leave. Looking at the hole, the dark's edge or the sky is the menu's and the keys'.
- **A frame with nothing but black in it says why** (`descent_dark.tsx`, `descentSight`), in its middle and with the ways
  out as buttons: too deep to hover, past the view's end, no light in the sky, the hole over the whole frame. Any
  setting, pasted view or preset can bring one about, so a new way a descent can go black gets its words there.

## The keys

- **What the pointer does to the camera, the keyboard does too.** The scene is a Tab stop with a visible
  focus edge; while it has the focus the keys are its own (`camera_keys.ts`, `handleKeyDown`), a status line
  beside the canvas tells a screen reader where the camera or the hole now is, and the hints show the keys.
  A new way to move the camera or the hole with the pointer gets its key there. A key with Ctrl, Alt or the
  system's key is not the scene's, and a letter, a bracket or a digit goes by its place on the keyboard
  whatever the layout.
- **The view's keys**: the arrows turn Orbit Angle and Elevation by 5°; plus and minus zoom by a tenth; I J K L slide the view by half a radius; F frames the
  hole; 1, 3 and 7 look from the front, the right and the top, with Shift from the back, the left and below,
  on the number pad too; Home puts the camera back; Backspace goes to the view before, and with Shift forward
  again. On the keys that step, Shift makes the step finer: 1°, a tenth of a radius, one step of Zoom.
- **The hole's and the flight's keys**: W A S D move the hole 2% of the frame's short side (0.4% with Shift)
  and anchor it; the square brackets size it by 0.5 of Size's percent (0.1); Enter or Space switches it as a
  click does, an anchored hole following from where it stands; C anchors it in the middle; Page Up and Page
  Down make the flight faster and slower, as a notch of the wheel with Shift does. The keys that ask a row
  for its menu (`docs/ux.md`) ask the focused scene for its own, which opens at the hole. Escape takes back a
  drag.
- **G goes down into the hole and leaves it.** There plus and minus go down and up, Space goes by itself and stops, the
  arrows look round by 5°, and 1, 3 and 7 look at the hole, the dark's edge and the sky; the keys of the hole and of the
  slide do nothing, and Home and Backspace leave by the view they bring back.
- **A held key repeats**, but G, F, a side's digit, Home, Enter, Space and C.

## The camera's moves

- **A hand moves the camera by its settings**: whatever it does is a write of Orbit Angle, Elevation and their like, so
  the Camera card shows where the camera stands as it moves. A turn laid over the settings, which no row shows, is
  the scene's own motion alone (Auto Orbit, Hand Float).
- **A move asked for in one go is eased** (`startEase`), over 300 ms out of an exponential: Home, a side's
  view, a step of the cluster's turn, the hole framed. The cluster's plus and minus and a double click ride
  the wheel's zoom. Under reduced motion each lands at once. The arrow keys, I J K L and the keys' plus and
  minus write at once, a step a press, and a view gone back to stands at once.
- **A turn let go while it moves glides on** (`startGlide`): from 30° a second or more, of a pointer that
  moved within 60 ms of its lift (one held still first stays put), its pace falling e times every 0.08 s;
  Elevation goes on over a pole as Orbit Angle goes round. The user's Glide turns it off, and reduced motion does.
- **A motion ends where it stands** at a press, a turn of the wheel or a key on the scene, and when another
  hand moves a setting it wrote (a slider, a preset, a film).
- **F frames the hole** (`frameHole`): the hole in the middle of the view, its shadow's radius a tenth of the
  frame's short side, room for the ring and the disc's inner edge. The camera moves across its own axes
  till it sees the hole in the middle, its pan back at none, and backs off along Move In where the shadow is
  larger than that already. By F, a double click or tap on the hole, the cluster's button, the arrow to a hole off the frame
  and the scene's menu.
- **A side is two angles** (`viewAngles`): the front is Orbit Angle and Elevation 0, along the flight; the
  right a quarter turn back, Orbit Angle -90°; the top the pole, Elevation 90°; with
  Shift the back (180°), the left (90°) and below (-90°). The camera is eased round the hole the short way
  (`lookFromSide`).
- **Home is the camera of the preset in use** (`cameraHome`, `preset_store.ts`): the preset the settings
  started from, so the view a scene of the presets was made with is what a reset comes back to, by the Home
  key, the middle button's click, the scene's menu and the cluster's Reset view. The camera stands at home
  where every setting Home writes is the preset's (`cameraAtHome`): a pan counts for nothing
  while the whole picture shows.
- **Auto Orbit gives way to the hand**: `turnTo` writes Auto Orbit 0 with its angles, so the camera's own
  turning never fights the hand; "Auto Orbit off" is said once, with the key that brings it back, and
  Escape puts it back with the drag. What it had turned on top of Orbit Angle, which the scene carries and no
  setting holds, the scene says (`scene.spun`), and it is counted in the turn and in a side's
  angle. A slide, a zoom, Home and the hole framed leave it turning.
- **Mouse Look is a game's camera** (`takeMouse`, `lookTurn`): under the pointer's lock, the cursor gone, every move of
  the mouse turns Orbit Angle and Elevation at once and with no end, 0.12° a pixel times Mouse Look Pace, and moves
  no other setting but Auto Orbit, which gives way. The camera looks the way the mouse goes, down in the hole too, where
  a drag takes the sky the other way; Invert Vertical Drag turns up and down round.
  - The switch turned on takes the mouse, and with it on so does any click on the scene, in place of what a click does
    there. Escape, the switch, a pause, the window left and the focus gone from the scene (the palette, a card) free it.
    The browser refuses it for 1.25 s after Escape: the page asks again by itself once that is over.
  - While it has the mouse a hole that follows the cursor goes to the middle of the view, the wheel zooms about the
    middle, the scene's keys work, a press does nothing and no hint stands over the picture.
  - One hold of the mouse is one step of the view's history, however long it rests.
- **Looking round is the view's own history, apart from the setup's** (`byHand`, `viewBack` and `viewAgain` of
  `setting_history.ts`). What the hand on the scene writes into the view's settings (`VIEW_KEYS`,
  `setting_changes.ts`: those Home puts back, and Auto Orbit) is a step of the view, however it came: a drag,
  the wheel, a pinch, a key, the gizmo, the cluster's buttons, the hole framed, Home. Backspace on the focused
  scene goes to the view before and with Shift forward again, and the cluster's Previous view goes back, each
  said over the scene; a new look round drops the views ahead. Ctrl+Z and its twin are the setup's alone
  (`docs/ux_setups.md`, "Every step on the settings"): what the hand does to the hole (its place, its size,
  its spin's axis, its depth), to the second hole and to the speed is theirs.
- **A gesture is one step**: what a press writes until its lift, on the scene as on the gizmo, with the glide
  that follows it (`holdStep`); an ease is a step of its own, held open till it ends. A step closes at the
  lift, or as its glide or its ease ends (`sealStep`), so the next gesture is a step of its own however soon
  it comes. Auto Orbit stopped by a turn comes back with that turn.
- **A drag that moves two settings is one named step** (`writeDrag`): the spin's axis, the second hole's
  place. The history joins a press's writes only while each moves the same settings, and such a drag moves
  now one, now both; so each move takes back the step the drag has made and writes the whole way from the
  press as one. Taken back by Escape it leaves no step and none to put again (`unwriteDrag`).

## Words, the cursor and the hand's settings

- **A value the hand moves that the picture shows as no number is said where the hints stand** (`sayValue`),
  its name and the number as its slider writes it, until 1.2 s after the hand last moved it: the zoom, a
  turn's two angles, a slide's two lengths, Move In where the wheel backs the camera off, the speed, the
  hole's size, its spin's axis and its depth, the second hole's Distance and Orbit Phase.
- **A limit is said once a gesture** and stands 1.2 s over the numbers (`sayLimit`): a move's end, the zoom's ("Closest zoom", and
  "As far back as the camera goes", which stands 2.4 s with the way back: "Home resets the view · Backspace
  goes back", and for a finger "Reset view brings it back"; with no hole to back off from, "Whole picture"),
  the size's ends, the axis side-on, the depth's ends, the two
  shadows touching. A turn of the wheel 300 ms after the last is a gesture of its own.
- **What a press did that the picture may not show is said the same way**: "View reset", "Hole framed" with
  its zoom, the side looked from, "No hole to frame"; "Previous view", "Next view", or that there is none;
  from the menu, a view copied or pasted, or a clipboard that holds none (`sayOverScene`, told to a screen
  reader too).
- **The cursor says what a press would do** (`showHover`): a handle's own on a handle, a resize cursor across
  an anchored hole's rim, grab over a hole the mouse can pick up, the main one or the second; elsewhere move
  where a drag slides the view (Shift held) and the arrow where it
  turns the camera, so the two modes of one drag are told apart before the press; grabbing while a hole or
  the camera is carried. The gizmo's is grab.
- **The hand's own settings stand under the lists of the card of controls** (`deck/controls_list.tsx`; `Hand`,
  `workspace_store.ts`), rows like a card's, kept with the deck: Turn Pace, Zoom Pace, Descent Look Pace and Descent Pace, 0.01× to 20× of the
  page's own; Invert Vertical Drag and Invert Zoom; Trackpad; Glide; Single-key Shortcuts. Mouse Look and Mouse Look
  Pace, the hand's too, stand in the Camera card under the angles they turn. Turn Pace is the
  scene's drag alone, Zoom Pace the wheel's and a trackpad's pinch, in a descent too; Descent Look Pace is the turn the
  camera makes by itself after the sky, Descent Pace the way it goes by itself.

## The controls over the scene

- **The view's controls are one cluster** (`scene_nav.tsx`), a toolbar named "The camera and the hole" at the
  foot of the scene's right side, clear of a docked stack (`--dock-right`); under 48rem a column under the
  bar at the right, clear of the sheet. Its buttons do through `sceneHand` (`scene_pointer_store.ts`) what
  the gestures do, for a single pointer, a finger and the keyboard alike. It is one Tab stop: the arrows go
  along it, Home and End to its ends, and the control last in focus keeps the stop. Nothing in it moves or
  changes size when a state changes. It comes when the opening hands the scene over, and leaves while a film
  plays in the scene and with the deck put away.
- **A card over the cluster's place sends it to the card's left** (`--nav-shift`), 12 px off, as it stands
  beside a stack docked at the right: a peek or a floating card, measured when the deck or the window
  changes, never a frame. It returns when the card goes, and stays where the card leaves no room at its left.
- **The gizmo is the scene's three axes as the camera's turn shows them** (`cameraPose` with no move),
  written straight to its elements when a turn of the camera changes, never through React: a line from the
  hole to each lettered end, the nearer end over the farther and the farther dimmer. An end drawn within
  12 px of a nearer one (`END_CLEAR`, half a target) would have its letter under that one's disc: it is
  hidden and out of the arrows' run, its side still on its key and in the scene's menu, and the Tab stop or
  the focus it held goes to the cluster's first control (`COVER_EVENT`). A finger's target reaches 10 px
  past an end's mark. Its axes are right-handed with y up: X to the right, Y up, Z toward the camera at rest.
- **An end looks from its side, as its key does**: Z the front (1), X the right (3), Y the top (7); the
  hollow ends opposite them the back, the left and below (Shift with the same key). A drag anywhere on the
  gizmo turns the camera 1° a pixel, each move at once, the drag one step; a press is a click until it moves
  4 px (a finger 10).
- **A step on each side of the gizmo turns the camera 15°**, eased: left and right round the hole, up and
  down to see more from above or below, as the arrows' ways go. Under a mouse the steps show while a part of the cluster is
  under it or holds the focus, in places they keep; a finger sees them always. Under 48rem they
  are two rows under the gizmo, left and right over up and down.
- **Under the gizmo a strip of four groups**, the last the way down into the hole (G), grey where there is none: the hole's following (a pointer while it follows,
  an anchor while it is anchored; Enter); plus and minus, which zoom by half again about the view's middle,
  the zoom's factor on a plate beside them while it is not 1, its place kept; the hole framed (F), Previous
  view (Backspace), dim while there is none, and Reset view (Home), dim while the camera is at home. The
  strip is as wide as the gizmo, a group a row whose buttons share its width; under 48rem two 44 px buttons
  to a row, a group's odd one a row whole.
- **Under 48rem the cluster stands folded**, so the picture keeps the screen: the gizmo and the
  hole's following, and at its foot a button that brings out the steps, the zoom and the views and folds
  them again (`data-more`), which is no part of a wider screen.
- **A button of the cluster says its name** to the keyboard's focus and a finger's long press, as the bar's
  tools do (`deck/tips.tsx`).

## The marks

- **What the pointer is on is marked over the scene** (`scene_marks.tsx`), in one layer that takes no pointer
  but the arrow's. The canvas says where it drew the hole once a frame (`sceneSeen.hole`), numbers alone,
  written straight to the SVG's lengths and transforms: no render of React's, nothing allocated. The second
  hole and the handles are told the same way, and only while they are on show (`sceneSeen.second`,
  `sceneSeen.handles`).
- **A ring on the hole's shadow** while a resting mouse is over a hole it can pick up or a hand carries it,
  heavier on the rim, where a drag sizes it; the second hole has the same ring.
- **The handles** in the ring's ink over carbon ("The handles on the hole"); under forced colours the
  system's text colour on its canvas, the one under the pointer its highlight.
- **Dashed guides down and across the frame's middle** while a carried hole holds on to them, each by itself.
- **An arrow to a hole off the frame**: while the hole's centre is outside the window, at the edge of the
  free frame (28 px inside the window, under the bar, between the stacks, above a phone's sheet) where the
  line from its middle to the hole meets it, turned to the hole and 8 px clear of the cluster. A press, or
  Enter or Space on it, frames the hole; it is a Tab stop while it shows.
- **With the deck put away** only what a hand holds shows: a carried hole's ring and guides.

## The scene's menu

- **The scene has a menu of its own** (`scene_menu.tsx`), in the look of a row's menu, which a click of the
  right button, the keyboard's ask on the focused scene and a finger's long press open: where the pointer
  is, or for the keyboard at the hole. The focus goes to its first item for the keyboard and to the menu
  itself for a pointer, which is on its way to an item, and back on the scene when it closes, however it
  was opened. It keeps inside the window, above its point where there is no room below.
- **Its first run is what is done to what it was asked on**, after Show the interface (H) while the deck is put away: on the hole follow or anchor (Enter), frame (F),
  centre (C), the way down into it (G), the Black Hole's card; elsewhere the hole put there, framed, the way down.
- **The runs under it are the same everywhere**, a rule between them, so a hole that follows the pointer, under
  every press that rests, hides none of them: a look from the front, the side and the top in one line (1, 3, 7),
  Reset view (Home) while the camera is away, the motion paused or resumed; the Camera Motion card; the view copied and pasted, a link to it
  with the settings (`copySetupLink`); the Camera card, the card of controls (`?`).
- **An item names the key that does the same**, and a letter, a digit or a sign does it in the open menu too. A menu
  taller than the window scrolls. The lift of the finger that opened it presses nothing (`dropLift`).
- **A view is copied as text that brings back the whole scene as it stands** (`view_clip.ts`, `camera_motion_store.ts`): one JSON
  object of the built-in preset it stands on, the name of the viewer's own preset in use, what was changed, the camera's
  settings by their own keys, every loop, the device's settings that change the picture (Render Scale, smoothing, Camera Trails,
  Settle Field First; never the frame rate's cap and counter), whether it is paused, and its moment (`scene_moment.ts`): the
  seed, each loop's share of its round, and all that runs up on the main thread and no setting holds, from Auto Orbit's turn to where two
  holes, a system's bodies and each star stand. The field's particles are born anew from that seed.
  `Copy with` makes the same copy open with less over the scene, a press each: the Bench alone, its settings with it, or no
  interface; a plain copy leaves the interface as it stands where it is laid.
  Pasted here, in another tab or into `window.space.set` it lays the whole of it as one named step, and the step taken back
  starts the scene again at the moment it left; `camera only` lays its camera and the camera's loops over the scene that
  stands. A text of the camera alone, as older pages wrote it, and one whose preset the page has not, lay the camera, said. Each number is held
  inside its slider's range, an unknown key passed over; a text that holds no view changes nothing and says so, loops that
  cannot be read leave the view standing still, with the reason, and a moment of another version leaves the scene to start anew, said.
- **The camera is made to move in the Camera Motion card** (`deck/motion_card.tsx`; its button stands over the scene, with a
  square on it while the camera moves, and in the scene's menu and the palette). Its pace comes first: one length for all
  that moves, loops of several kept in proportion. Then a flight there and back between two views the hand sets on the scene,
  begun from the second, which is on the screen, by the short way round; then each of the camera's settings with a switch, a press
  on its words opening its loop. Stop leaves the camera where it is drawn. Over a film the card says the timeline moves it.
- **A press on the scene with the menu open closes it and does nothing else**; the right button's opens it
  again where it now is. Escape, a press on the deck, a turn of the wheel, a resize and the focus leaving
  close it too. The lift of the finger whose long press opened it closes nothing (`KEEPS_FOCUS_MS`).

## The line of hints

- **One line at the scene's foot says what the hand can do** (`interaction_hints.tsx`), by what the hand is
  on: carrying the hole, how to drop it or take it back; a mouse resting on the hole or its rim, what it does
  there; a handle of the hole, what a drag of it lays; the second hole, that a drag places it (each of these
  at once, in 150 ms, where the rest fade in after half a second); the scene in the keyboard's focus, five
  of its keys; otherwise the gestures not tried yet, three at once (`HINTS_AT_ONCE`), so the line is one
  line at a desktop's widths, the deck's own first until the deck is found. Off the hole the way to the
  card of controls ends the line, a button, while a hint or the keys stand in it: once every hint has
  retired nothing stands over the picture, and the bar's … menu and the ? key open the sheet.
- **The words over the scene stand on a plate**, the ground at 75%, so they hold over the brightest picture:
  the hints, the line of a wait, the zoom's factor; what is said for a moment has its own, edged, a value in
  the numbers' face and a note of three words or more in the text's (`isNote`). Under
  forced colours the plate is the system's ground.
- **A finger's words are chosen once, as the page's script loads** (`isTouchScreen`, a coarse pointer): its
  hints name a swipe, a pinch and a press held, and the way to the sheet names no key.
- **A hint retires when its gesture is tried** (`markUsed`, `scene_pointer_store.ts`), wherever it was tried,
  on the canvas, the cluster or the menu, and stays retired: the gestures tried are kept with the browser.
  The deck's retires when a card is opened or the palette takes the focus.
- **A hint is offered where its gesture does something**: the mouse's move and click to a following hole, a
  drag of the hole and of its rim to an anchored one.
- **The viewer's own switch of the hole is confirmed for 2 s in the hints' place**, by a filled dot while the
  hole follows and a hollow one while it is anchored; a preset, saved settings, a film or a card switch it
  with no word.
- **A card over the line's place sends it clear** (`useClearPlace`). The line is centred on what the stacks
  leave free, 2rem up (5rem under 640 px). Where a peek, a floating card, a phone's sheet or the cluster
  stands there, it goes to the free side of them, the one that holds the middle or else the wider, wide
  enough for its widest phrase whole and no
  narrower than 240 px; where neither side has room, above them. What is said and the line of a wait stand
  where the line stands. The place is measured when the deck, the window or the line's words change, never a
  frame.
- **The hints leave while a film plays in the scene, while the scene waits, with the deck put away, and under
  48rem while a card stands**, whose sheet leaves no room for both over the hole. What the scene waits for
  is one line where the hints stand (`scene_waits.tsx`), in their look after the page's turning ring
  (`Spinner`), in the viewer's words and never the program's (a part, a table, a shader): "Loading the
  planet's map…", "Loading the shape “HELLO”…", and for what the card still builds the setting that asked,
  by the name its row wears, "Preparing Nebula Brightness…", or "Preparing the new effects…" where a preset
  or several settings did (`setting_pending.ts`); from 3 s on it says how long it has stood ("… 6 s"). A new
  wait joins its store (`scene_loads_store.ts`) and gets no corner, box or font of its own; the hints leave before it comes and come back after it has faded. What is said still shows in each of
  these but a film, and while the scene waits it stands a line above the wait's (`data-raised`).
- **Until its first frame the page says "Building the scene"** (`scene_loading.tsx`, in the place of what
  `index.html` shows before its script runs): a turning ring in the screen's middle, where the hole comes,
  and under it on a plate "part N of M" of the scene's programs, the time waited once it passes 3 s, and
  after 12 s "Faster next time"; the plate is no wider than what a card keeps clear of the frame's
  middle (`CLEAR_SHARE`). A screen reader hears that the scene
  loads and "The scene is ready", which it hears when the field's past is through too.
