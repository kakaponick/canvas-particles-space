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
- Next: a card's head in large text, which still leaves a narrow window.
- Decided: «текущая оценка - 5/10» (28.12.2026), of the bar as it stood before. «фикси все находки» (28.12.2026), the counts
  from the preset among them.

## The queue's page: a monitor of the pods, of this machine's card and of the work on them (`src/queue`, built by `scripts/queue_build.mjs`)

The operator looks at it from beside a chat, a panel some 700 px wide, many times a day and once after a night's work, to
see whether the tasks move, what the pods cost and whether one stands for nothing; done, it is read and left.

- 28.12.2026: which pod stands idle and until when, 1 press → none; what an hour costs now and the day's idle share, a day
  opened → read at the top; a day against the others, each opened in turn → columns side by side.
  A request answered: a paragraph read, two copies and a chat looked for → a line read, 1 press.
- Its layout, chosen by the operator from three (28.12.2026: the dashboard with the day's timeline): the figures over all
  (`now.tsx`: who computes, the price of an hour, spent, idle), what is asked of the operator, the places of work as a table,
  then the days as columns and the one chosen under them (`days.tsx`: its figures, its pods on a timeline, its tasks as a list
  that is the timeline's key). With the pods off, one cell says so in place of two zeros and the table goes. In the
  morning the figures and the day are the night's.
- Its colours, each of one meaning (`queue.css`): teal a pod's work, yellow a pod's waiting that is paid for, blue this
  computer, red what needs the operator or failed; on a day's timeline the three greatest tasks have hues of their own,
  none near red. A new hue is checked against all of them by the validator of the `dataviz` skill. A dot of a state has its
  word beside it.
- Its system: a figure that can be compared stands with its meter, and the meters of a column are of one length. A sum over
  several pods says so («Работа всех подов»). A state is said in the same words of a task, a pod and a command; its
  second line says when it ends. Of now, what needs the operator comes first, then an order that holds. A figure of a period
  names it, a time of another day its day. A count is of the lines it opens, or the line says how many times. An opened row
  sticks while none within it is open. What is cut short is whole in the opened row or under the pointer.
- Its money is Runpod's bill, which the machine's queue (`q`) holds and `scripts/queue_bill.mjs` asks it for: a pod that is over
  costs what was billed, one that stands its price by the hour, and what was billed with no pod known for it is a row of its own, «Без записей». The
  account's balance stands under the day's sum; it is asked to be filled up once it ends within 3 hours and before the pods do, in
  red within one.
- The machine's queue (`q page`, 4788) shows the same pods, so colours, words and the money's threshold are one for both (28.12.2026,
  «скоординируй свою работу»): teal a pod's work, blue this computer's, yellow a pod's waiting, grey what nothing tells of; that
  page is of the whole machine and all projects, this one of this project's agents and days. Nothing here moves for ever.
- Its address holds the day chosen (`day`, Back returns to the one before), the order of its tasks (`order`) and what is looked for
  (`find`), by `useAddress` in `live.ts`; what is opened stays with the tab. A figure that is not known is «—». A row of a table is one
  button, so each figure carries its column's name for who hears the page (`Figure`, `head`).
- Its words: a pod is named by what it is for (`placeOf`, `podIs`, `podAt` in `facts.ts`), the agents' own `landing` and
  `shared` told in a message to an agent alone; a command by what it checks or draws (`NAMES`, `SUBJECTS` in
  `scripts/queue.mjs`: a new subject of `scripts/laws/` gets its words there).
- What is asked of the operator (`Needs` in `now.tsx`): what is wrong in one line, whose chat and one fact more under it, and one
  button that says what the agent will be asked («Попросить перенести»), which opens that chat in T3 with the message written in its
  field and not sent (`chatOf`: `t3code://threads/…?prompt=`).
  The message itself stands under the pointer. A red sign is for money or work being lost alone; a question and a warning have signs
  of their own in white. A chat T3 does not know has the one button that copies.
- Decided (28.12.2026): «это монитор подов и локальной видеокарты и работ вокруг них», of the edits in master, «зачем они
  мне»: nothing of commits stands here, and a task with no work on a pod or on the card has no row; «я не понимаю что
  такое landing»; «сделай с нуля новый UI/UX»; «СИСТЕМАТИЗИРУЙ UI, ЭТО НЕЧИТАБЕЛЬНО, DISTILL»: what is added goes into a
  row or under it; of the opened row, «вот это ты прям хорошо сделал»; «микрокопия заголовка выглядит как ии слоп»: a
  heading tells a fact; «я хочу чтобы ты взял mira стили», «примени все стили пресета» (preset b1D0dv72): its components
  as its command writes them, none of them written over (`src/queue/ui`), not the shell's of DESIGN.md; its text sizes a
  step up and the page's colours are tokens in `queue.css`; «нечитабельно и не понятно, отсутствие систематизации», 2 of
  10, of rows of text of one weight: time and money are drawn, not only written; «уведомления кто тебя так учил делать?»,
  of a paragraph with two buttons on a red ground; «я хочу по ховеру понимать что делал отрезок на timeline»;
  «использование badge статуса это антипаттерн, используй для индикации цветную точку»: one dot (`dot.tsx`) beside plain
  words, the heading's too.
