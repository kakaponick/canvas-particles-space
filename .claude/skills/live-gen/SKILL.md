---
name: live-gen
description: A live show in the browser tab the user has open - one scene of the simulation that the agent keeps evolving, stage after stage, until they say stop, their wishes cut in as they type them - or a show written whole, its scenes turned by the user from a panel on the page. Use when the user asks to drive, keep changing or endlessly generate the simulation on their screen («меняй симуляцию», «живая симуляция», «бесконечно генерируй»), or to turn a show's scenes by hand («пульт», «переключать сцены руками», «дай пощёлкать сцены»).
---

# The live show

One scene evolves on the user's page for as long as they watch: a star is born, swells, falls through its own
horizon, the hole feeds, a galaxy gathers round it. The viewer sees a single unbroken take. You write it
ahead of them; `scripts/player.js` plays it and flies the camera.

- **stage**: one event of the scene, 8 to 11 seconds, starting from exactly where the last one ended.
- **queue**: the stages told and not yet played. An empty queue is a scene that stands still.
- **tick**: one round of looking at what was shown and telling what comes next (step 3).

## 1. Open

1. **The page.** `http://localhost:5173/` in the tab the user watches (T3's `preview_open`, shown to them).
   Where nothing answers, start `node node_modules/vite/bin/vite.js --port 5173 --strictPort` in the main
   checkout as a background command with the longest timeout there is, and note when that ends.
2. **The player**, by the page's evaluate tool (`preview_evaluate` gives up after 15 s, the call still
   running in the page):

   ```js
   await import('/.claude/skills/live-gen/scripts/player.js?' + Date.now()); liveGen.status()
   ```

   The show opens from the scene the user already has. The same line goes on with a show that a reload of the
   page interrupted.
3. **The first dozen stages** (step 2), told at once, so the user waits for nothing. The first three move what the
   page already shows, its light, its size and the camera: what is new to a page has its shaders built first, up to
   half a minute after a landing changed them. The player starts on them as soon as a stage is told, and
   `unbuilt` above 0 in `shown` is a stage that played without its effect: tell its event again later.

Done when two `status()` calls name two different stages, the second one's `errors` is empty and `changed` of
the stages in `shown` is above 0.3 (healthy neighbours differ by 0.36 to 3): the first seconds look right in a show that is stuck.

## 2. Write stages

```js
const { tell, flow, cam, k, star } = liveGen
tell([
  { name: 'The star sheds its shell', T: 9,
    pre: flow('B', { kelvin: 9000, From: 1.6, To: 28, Spread: 0.5, Swirl: 0.15, Life: 8, Thick: 1 }),
    to: { flowB: [0, 0.4, 1.8], starSystem: star(1.25), neutronHeat: 40000, ...cam(14, -20, 9, -8) } },
  { name: 'The shell thins into the dark', T: 10, to: { flowB: 0, starsBrightness: 3, ...cam(5, -55, 11, 6) } }
])
```

- `to` eases a setting from where it stands to its target over the stage (`[from, till, target]` in shares of
  T times it, `{ keys: [[second, value, ease?], ...] }` draws it by hand, for a clock such as `blast` or
  `ringing`).
- `pre` sets, at the stage's start, what shows nothing yet: the whole look of an effect whose brightness is
  still 0. An effect enters by its brightness and leaves by it; its look changes while it is dark.
- `cam(see, pitch, spin, roll)`: `see` is how many hole radii reach from the middle of the page to its nearer
  edge, whatever the page's shape and the hole's size. A disc of 9 radii seen whole is 9, the shadow filling
  the frame 1.3. Pitch 0 looks at the disc's face, -60 to -80 across it, ±84 along it. Spin is 6 to 14 degrees
  a second, its way the player's; roll up to 15.
- `k(kelvin)` is the colour of matter: red at 3000, orange at 4500, white at 6500, blue white above 10 000.
  Everything that glows takes its colour from its heat.

`tell` answers a line for each stage. Rewrite a `REJECTED` one; `SEEN AT ONCE` names a `pre` key that jumps
before the viewer's eyes, `SHOWS NOTHING` a `to` key whose gate is shut.

What makes the take worth watching:

- **Cause and effect.** Each stage happens because of the one before: gas falls, so the disc heats; the disc
  heats, so it blows a wind. Name it by what happens, in the user's language.
- **Three things move in every stage**: matter, light or size, and the camera. Consecutive stages differ in
  `see` by a factor of two and in pitch by 30 degrees.
- **The subject fills the frame**: half its nearer side or more. Two effects at a time read, three crowd.
- **Each event once a show.** `plan().told` lists every name since the show began. New is another event of
  nature, and a told one with other numbers is a repeat.

[references/looks.md](references/looks.md) holds tested settings for twenty looks to start from. An effect
beyond them goes through the `space-scene` skill's loop: its law's section, then its gate.

## 3. Tick

The show plays while you wait, so each tick writes more than the wait takes. Keep it going with a wakeup
(`/loop` without an interval, its prompt `live-gen tick`), and in each tick:

1. In one block: `node .claude/skills/live-gen/scripts/sheet.mjs <path>.jpg` as a background command, and
   `[await liveGen.sheet(), liveGen.status(), liveGen.plan()]` in the page.
2. Read the picture. For each stage that came out dark, burnt white, empty or like its neighbour, name the
   cause and write the next ones by it.
3. Tell stages until `left` is above 480, from the settings `plan().ends` gives.
4. Schedule the wakeup for `left` minus 120 seconds.

Done when `left` is above 480 and every line of `tell` is ok. A tick that finds `hidden` true, or `fps` under
10 with `visible` false in `preview_status` (the panel shows something else and the app slows the tab), tells
nothing: the show stands while nobody sees the tab. `idle` above 0 is the seconds the viewer watched a still scene:
tell more a tick.

A page reloaded by a landing or a save has lost the player, and its evaluate says `liveGen is not defined`:
load it again (step 1.2) before anything else.

## 4. The user speaks

Their word goes first, and the scene answers before you do.

| They write | You do |
|---|---|
| A wish («горячее», «покажи звезду») | `tell([one or two stages], 'now')`: it cuts in from this very moment, unseen as a cut, and the queue goes on behind it. `'instead'` drops the queue, where it would undo the wish. Then one line of reply |
| A taste («динамичнее», «плавнее») | The same at once on the screen, and in every stage from then on |
| Something looks wrong | Replace it on the screen first (`'now'`), then find the cause in the stage's own numbers: a value of yours is corrected and said so. A defect of the scene goes to a subagent that finds and fixes it, with the screenshot and the stage's settings, and `liveGen.bar(key, why)` keeps the effect out until its fix has landed |
| A frame of the show is to be kept (a screenshot, «это в пресеты») | Before anything else, `liveGen.was(name, second)` of the stage it shows: the settings the page had then, the user's own camera among them. How far a nebula had drifted is not in them: with `nebulaDrift` 0, a preview of `cameraYaw` over the whole turn finds its place anew. Settings in hand, tell the next stages before any work on the frame: the queue runs on |
| They turn the camera | Nothing: the camera is theirs until two minutes after the last touch, and the scene goes on |
| «стоп» | Step 5 |

A claim that something is fixed follows a `status()` that shows it.

## The show turned by hand

For a viewer who wants to turn the scenes themselves ("руками", a test of what changed): write the whole show beforehand, as parts of
two to six stages each, and give it to `scripts/remote.js`, whose head says how. It puts a panel over the page with back, again, next,
the list of all scenes and a switch that turns them by themselves, and loads the player itself.

- The parts go into a file of the main checkout's `scratch/`, which the page imports with `'?' + Date.now()` behind its path: the dev
  server does not watch `scratch/`, and without it a corrected file plays as it was. Run the same line again after a correction, and
  after a landing or a save reloaded the page: the panel comes back at the scene it stood on.
- Before the viewer gets it, open every scene out of turn (`liveGenRemote.open(i)`) in a tab of your own: done when
  `liveGenRemote.lines` holds no `REJECTED`. Then end the show in that tab, or the viewer's panel opens at your last scene (tabs share
  localStorage): `liveGenRemote.close(); liveGen.stop(); localStorage.removeItem('live-gen-remote')`.
- No queue runs dry here, so step 3 has no tick. What step 4 says holds, and after a wish the panel goes on from its own scene.
  A taste or a corrected stage goes into the parts file too, or the panel plays the old one when the viewer turns to it.
- The show ends by the panel's «Закончить показ», or on «стоп» by you: the three calls that ended your test, in the viewer's tab, in
  place of step 5. `liveGen.stop()` alone leaves the panel standing.

## 5. Stop

`liveGen.stop()` puts back the settings from before the show; cancel the wakeup in the same block. Done when
`space.film.liveTime()` is null and the loop is gone. Where the user closed the tab instead, the settings are
theirs already and only the wakeup is left to cancel.
