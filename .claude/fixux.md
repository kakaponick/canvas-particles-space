# fixux: the surfaces walked

## The context menus and the card of controls

The operator, hours a day at a desktop monitor with a mouse, and a visitor who meets the scene first, act on what is
under the pointer or learn which gesture does a thing; done, it has happened on the scene.

- 26.12.2026: learning a gesture and trying it, 4 actions and 2 decisions → 2 and 1; pausing or copying the view over
  a hole that follows the pointer, 4 actions → 2. An act one press does is done by a press on its row, the focus staying
  on it.
- Next: a gesture (a drag, a wheel) shown on the scene by its row, for the acts no press can do.
- Decided: nothing yet.

## Sharing a view (Copy the view, Paste, the Camera Motion card)

The operator, at a desktop monitor, hands a scene to a chat or another person, who pastes it and sees what was meant; done,
the picture stands there as it stood here, with as much interface as was meant.

- 28.12.2026: a scene handed on with the Bench alone, 5 actions and a word to the other person (copy, paste, open the Bench, close the
  rest, pin its settings) → 2, the copy and the paste. With no interface, 3 → 2.
- Next: the same choice for Copy link, which opens by a press with nothing to paste.
- Decided: «я хочу фичу copy the view расширить до полной копии окружения симуляции», «добавь в эту фичу опции отключения
  интерфейса + возможность оставить только bench» (28.12.2026).

## Every menu under a mouse, and the size of every target

The operator, hours a day at a desktop monitor with a mouse, asks a thing for its menu, takes one act or puts the menu away; done, that act alone
has happened, and the hand is where it was.

- 29.12.2026: a menu put away over a control, 1 press that worked it too -> 1 that works nothing. A family gone to by a click with a menu open, 2
  clicks -> 1. A row taken from the 10th place of the Bench to the first, 18 clicks along 200 px -> 1 to open and 9 on one spot. Targets under 24
  px: the numbers, the swatches, the volume, the timeline's keys -> the loop's handle and the gizmo's ends where two cross.
- Next: the wheel over a row just dragged turns its value in place of scrolling the card, by a written rule of `docs/ux.md`: let go as the pointer
  leaves the row.
- Decided: «a11y (и речь не про клавиатуру, а мышь) это важная часть UX» (29.12.2026): a pass measures the real hit areas, by numbers.

## A slider's loop: its row, its editor, its menu, the Camera Motion card's lines, Playback's Loops

The operator, at a desktop monitor with a mouse, makes a setting go round by itself and watches the scene while setting how; done, the
scene moves as meant, at the pace meant, and stands still again at once when they are through.

- 29.12.2026: a loop started, a right click and one line found among six, 2 actions and 1 decision -> 1 press by the number, or R. Stopped, 2
  actions by the menu or the editor -> 1 on the square in the row, always there. Two numbers in the row with no word which is which ("-75° 1°")
  -> one, what the scene has now; the start is From in the editor. The other end by the axis itself. A loop stopped and begun again lost its
  way, end and length -> goes as it went. The menu of a looping row 271 px tall -> 212.
- 29.12.2026, that row's menu: the way into the editor, 2 actions and 1 decision by the menu's "Change the loop" -> 1 press on the number, which
  now has a choice's chevron; the line is gone. Copy gave the loop's start, 90°, beside a row that said -129° -> the number seen. Reset to 20° left
  the value going on from 20° -> it stands there, one step to undo.
- 29.12.2026, the words and the round's length: a round of 0.01 s, not reachable (0.5 s at the least) -> typed or dragged. "There and back"
  read twice in the block, "There and back takes set to 0.5 s" -> "Back and forth" once, "One round" on both cards, the message names the slider.
- Next: several rows looped with one round between them, set in one place as the Camera Motion card does for the camera.
- Decided: «stop the loop в контекстном меню?!» (29.12.2026): stopping is in the row, never in the menu. «change the loop UX?» (29.12.2026), of
  the menu's line of that name, read as: so is changing it. «тебе не нужен рендер симуляции для работы с
  UI/UX» (29.12.2026): a loop's run is walked with no scene, the check stepping `createLoopRunner` itself. «тут референсы не нужны» (28.12.2026), of the
  editor: it is built by the page's own rows. «твой дизайн сливается друг с другом, разные поверхности ничем друг от друга не отличаются»
  (28.12.2026), of the editor on the card's own ground: it and its row are one raised block, by DESIGN.md's Raised Step Rule. «почему 0,5? нужен максимально возможный custom (например 0,01)» (29.12.2026), of a round's least length. Then «найди похожий
  паттерн багов в дизайне» and «делай», of the pointed at and the chosen drawn alike: the Accent Rule holds them apart. «этот вариант же лучше по
  контрастности», of the light red on a dark plate under a refused number, over red on the raised ground: it stays.

## Films: the card, the player, the timeline

The operator directs films of the scene and takes them away as video, a visitor plays them; done, the film moves as
meant and stands as a file.

- 26.12.2026: a move of the camera directed, 16 actions and 4 decisions a number → 5 actions, nothing typed: the picture
  is turned by hand at a second and Keep writes the keyframes. A film deep in the library saved as MP4, 5 actions → 3,
  the scroll gone. The first film on a cold Windows browser, 250 s → 23 s. A film changed is lost by a reload → kept in
  Recent under a name of its own, with its frame.
- 28.12.2026: a scene of a reel seen, the menu opened and a name found in it, 2 actions and 1 decision → 1 press on its frame in
  the list. An agent's panel laid over the page for the same was taken out.
- 28.12.2026: films moved into the main window. A film named and played, 2 presses and a scroll through 57 → `/`, its name,
  Enter, from anywhere. A setting changed over a film and back to the films, 4 presses by Simulation → 2, nothing to come
  back from. Another scene from a film, 3 presses → 1 with Presets open. Back to one's own scene by the keys, Tab to a
  button → Q.
- 28.12.2026, compactness: a scene of a reel seen that is not open, 3 presses, a scroll and a wait, knowing its reel → `/`,
  its name, Enter. Films in sight beside a film on show, 9 → 17; the card's foot 271 px → 112. What a film is about, a tooltip
  after a wait → the strip over the list at once. The scenes of 2 reels of 11 told → of 10, before they are opened. The dock's Undo and
  Redo, twins of the bar's, stand only under 48rem, where the bar has none.
- Next: a film's notes speak the planner's words (`clips[0]: settings.cameraMoveIn 5.933 was moved onto its slider's
  step`), 20 of them on a reel nothing is wrong with: only what changes the picture is told, as the viewer sees it.
- Decided: «продолжай улучшать компактность, читабельность и удобство у UI/UX фильмов» (28.12.2026). «прошлый рефактор UI/UX вообще не поработал с фильмами» (26.12.2026): films come first in this work. «удобный плеер
  должен быть с выбором сцен из списка», no panel of an agent's own (28.12.2026).
  «теперь это часть главного окна, я тебя просил» (28.12.2026): a film is never a page of its own.

## Presets

The operator keeps a setup and comes back to it among fifty; done, it is found by its picture and stands as it was.

- 26.12.2026: a setup kept, 4 actions and no word that it was → 5 keys from anywhere, said, with a picture; found again
  first in the list, where it stood last under 48 built-in ones. A link opened no longer writes over one's own settings.
- Next: two setups looked at side by side, the picture of each as it moves.
- Decided: nothing yet.

## Changed

The operator sees what was moved and puts it back; done, a row stands where it came from.

- 26.12.2026: the path stays 2 actions; what it said wrong is gone: one way back to a row, by its reset, Delete, a double
  click and its menu, over a preset and over a film alike.
- Next: a row's way back tried by holding its reset, before it is taken.
- Decided: nothing yet.

## The bar along the top («главное меню»)

The operator, hours a day at a desktop monitor with a mouse, takes a scene, comes back to a setting among some nine
hundred and keeps an eye on what is changed; done, the scene or the setting stands under the hand.

- 28.12.2026: another scene, 3 actions and 2 decisions by the View menu → 2 and 1 from the scene's name, first in the
  bar. Back to a setting moved a moment ago, 2 clicks and 2 decisions → `/` and Enter, 1 decision. A standing card
  no longer lights a white block in the bar.
- 28.12.2026, five reviews and all their findings: a switch reached straight from its family's name (10 of 18 ways lost →
  none), the bar's counts from the scene it names (27 on an untouched Whole Earth → 0), a docked card back in its place,
  settings found by common words (fov, resolution, slow motion).
- 29.12.2026, a family's menu: a row with no switch pressed at its right end did nothing over 57 of its 246 px, and its light under the
  pointer stopped there too -> the whole row. The underline of a standing card, which everywhere else says "press me" -> no sign. The row
  reached by the arrows has the ground the pointer's has.
- Next: Presets stands in the bar twice at 48rem and over, by the scene's name and first in View.
- Decided: «текущая оценка - 5/10» (28.12.2026), of the bar as it stood before. «фикси все находки» (28.12.2026), the counts
  from the preset among them.

## A setting's row under a mouse (a switch, a list, a slider's default)

The operator, at a desktop monitor with a mouse, turns a setting on, tries its number and goes back to where it stood; done, the row
says what the scene now does.

- 29.12.2026, from Mouse Look and its pace: a switch turned by its name, no answer over 213 of the line's 245 px -> the whole line, in
  every card, a list's too. The default passed by under a drag (0.99, 1.02) -> held by the notch, Shift lets go. A pace that does nothing
  while Mouse Look is off, drawn as if it did -> dim, its menu says why.
- 29.12.2026, Mouse Look itself: left by Esc alone, a key, though a click enters it -> by a click too, on either button. Its pace tried, 3
  actions a try (Esc, a drag, a click) -> 1, the wheel with the left button held, the camera turning meanwhile.
- 29.12.2026, undo by the mouse: a trip to the bar's arrow or a key -> the side button under the thumb, forward for redo; the browser's own
  Back left the page there. The hand's paces are steps of the undo, by keys and by the mouse.
- 29.12.2026, a drag taken back: on the scene, a card and a timeline's key by Esc alone, on a slider and the gizmo by nothing, where Esc closed
  a card not kept -> by Esc or the right button in all of them. Picked keyframes let go by a click on a lane's empty time.
- Next: a seek of a film dragged by its bar goes back by neither: Esc or the right button to the second it began from.
- Decided: «a11y with mouse 4 + 5 keys» (29.12.2026), of Ctrl+Z: the side buttons undo and redo.

## The camera sent by one press (Home, the view before and after, a side, the hole framed)

The operator, at a desktop monitor with a mouse, has lost the view and asks for a known one; done, the camera stands there and it was seen
which way it went.

- 29.12.2026: the view before and after was a jump, Home and a side 0.3 s however far, 58° in the first frame of a half turn -> all eased by the
  root of the way, 0.2 to 1.2 s, 9° a frame at the most.
- 29.12.2026: that ease went by nearly three times its mean pace at first, so a zoom over ×2.4 cut the trails midway, and its length was a
  number in the code -> even in the middle, no frame past Cut at Zoom; Move Pace in the card of controls, the user's and no preset's.
- Next: the plus, the minus and the arrow keys' steps by the same ease.
- Decided: «тут нужна формула длительности, при далеких значениях это будет ломать UX» (29.12.2026).

## The page of the pods, the card and the work on them

It is a part of the machine's own queue, one page for all that computes («тебе не кажется что вы должны быть одним UI/UX?»,
28.12.2026): `q page`, whose screens, colours and decisions stand in `~/.claude/skills/queue/upkeep.md`, "The page". What is
this repository's there are the words for its scripts and for the subjects of `scripts/laws/`: a new one gets its own in
`page/src/names.ts` of that skill.
