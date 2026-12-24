---
name: space-scene
description: The black-hole particle scene from outside its UI - a physical effect's knobs, the tracer still that tests a look, films through the space MCP server, window.space on the live page. Use when a task sets up, changes, screenshots or explains the scene, picks values for an effect, describes a picture or motion it wants, makes, previews or renders a film or video ("ролик", "покажи", "настрой сцену"), or adds or renames a setting or preset.
---

# The space scene, for agents

The scene runs on real laws: gravity pulls, the horizon captures, light bends round the hole, stars orbit,
two holes spiral and send out waves. Each law has its knobs in one registry, the simulation settings, and
what happens over time (a blast, a ringing horizon, a title) is a knob too, a clock a film moves. A picture
is made by **the loop**: find the law, predict what it changes in the frame, test that with one cheap still,
compare.

## Words

These carry the rest of the skill, its `references/` and the guides.

- **tracer**: one still of a 720p film with the effect alone switched on, or a sweep of one knob: the cheap
  test of a prediction (below).
- **gate**: the settings a knob needs to act (its spec's `gate`), which
  describe gives beside the key; set() and a film's check call a knob with a shut gate "inert" and say what
  it waits for. What no setting can say (a lens needs something behind it, a ring needs matter falling in)
  opens the law's section in knobs/.
- **said / grown**: a said look is drawn from the knobs at once (the lens, the shadow, the photon ring's own
  glow, the grids, the flows, the horizon grid, the camera) and takes `"warmup": 0`; a grown look needs the
  field to fill (trails, capture, rings that inertia closes, a ring fed by infall, a long exposure) and
  takes seconds of warm-up.
- **vectors**: the particles show whatever a shot says moves (matter, light, space itself): each stroke
  points where its particle goes, and is as bright as its own speed across the screen, so at `baseSpeed` 0
  only what gravity moves is lit, a particle that stands still draws nothing, and a moving camera streaks
  the trails without lighting them.
- **radii**: black hole radii, the unit of every length round the hole; knobs.md, "The unit everything is
  measured in", converts them to Schwarzschild radii.
- **the real thing** (**1×**): a knob whose 1 is nature's value. describe's `real` field is nature's value
  where a law gives one, `none` for a stand-in, absent for the picture's own measures; knobs.md, "Nature
  and its stand-ins", lists every law at nature's values beside the stand-ins.

## The loop

1. **Wish -> law.** Find the law's section in its pane's file of `references/knobs/`
   ([references/knobs.md](references/knobs.md) names the file), and a tested start for it: a film that
   already shows it ([craft/start.md](references/craft/start.md)) or a preset (`describe` with its name
   lists what it sets). Its amounts (`numParticles`, a flow's Count, `particleSize`, `baseBrightness`) held
   for its own framing only: sweep them again at the shot's framing and write down where each came from.
   Read each knob's range and meaning from `describe` with a word of the section (`space_describe`;
   `window.space.describe('lens')` on the page). Done when you can name the section, its gate and the knobs
   that take part.
2. **Prediction.** One sentence: what the particles do (fall, orbit, swirl, stream, ride the sheet, stand
   dark), what else changes, which way, and where to look (the shadow's edge, the Einstein ring, the
   strokes round the hole, the sheet's well). In a film it carries the shot's job: what the viewer learns
   or feels there, and the frame's one subject. Done when it names the particles' motion and a place in the
   frame.
3. **Tracer.** The one still (or sweep) that tests the sentence, `warmup` by the look: 0 if said, seconds
   if grown.
4. **Compare.** Read `Picture:` before the picture: each frame's light, black and change, its particles by kind settle
   a prediction that names a number (a brighter frame, matter in orbit). Then look. Done when the tracer shows the
   predicted change where it was predicted. Nothing changed:
   the gate is shut; open it and draw again. A change elsewhere or of another kind: the prediction misread
   the law; read the section's traps and predict again. A value that `set`, a check or a render moved into
   range is a value you got wrong: read the line that says so.

An effect is finished when its last tracer (or the film's preview at that second) shows every predicted
change in its place.

### The tracer

"Matter circles the hole" predicts a bright ring of streaks round the shadow, the streaks farther out
swinging into it: a grown look, the `Accretion Ring` preset's (its one home; `space_describe` with its name
lists the knobs), seen straight on:

```json
{ "duration": 2, "size": "720p", "warmup": 8, "preset": "Accretion Ring" }
```

- `warmup`: seconds for a grown look, up to 10 (8 gathers a ring); 0 for a said one, as the lens made
  visible: `"warmup": 0, "settings": { "gridSky": 0.5, "blackHoleSize": 3 }`.
- `settings` (or a preset: Default with a law's knobs over it) hold the law's knobs and its gate; the rest
  stays at the page's defaults: 3D, the camera round and above the hole (`cameraYaw` and `cameraPitch` 0
  see it straight on), every other effect off, the field on with its gravity at nature's values. A particle
  look keeps the particles moving (a flight, or gravity), since what stands still draws nothing. The hole's
  equator, where matter in orbit lies, faces that camera: a disc seen θ above its plane, its far side
  arched over the shadow, is `cameraPitch` -(90 - θ) (+(90 - θ) shows its other face, the far side under).
- Draw one still at second 1: `space_preview` with `"at": [1], "still": true`, or `space.mjs still
  tracer.json out/tracer.jpg 1`. 720p judges the shape and the orbits, which the field's gravity draws alike
  at any frame size; a dim look (a slow fall, the far field) is judged for brightness in a still at the
  film's own size, since thin strokes thin further in a contact sheet.

### The sweep

The tracer for a value left to taste (how strong, how wide, how fast): run one before choosing. A wrong
picture is diagnosed instead: read one still, name the cause, change the one knob it names, draw again;
sweep only a knob whose law gives no prediction. `variants` draws the tracer once for each of 3 to 5 values, each
field grown on its own, the first at 0 or the default: the picture without the effect. Inertia over the ring's
tracer above, `space_preview` with `"at": [1]` and `"variants": [{ "gravityInertia": 0 }, { "gravityInertia": 0.5 },
{ "gravityInertia": 0.9 }]` (`space.mjs preview tracer.json out/sweep.jpg 1 --vary gravityInertia=0,0.5,0.9`): streaks
that curl only near the hole at 0, a loose swirl at 0.5, a closed bright ring at 0.9. Done when you take the value
whose frame shows the shot's sentence.

## A film

A film is one description (frame, length, seed, starting settings, a timeline) and draws the same frames
every time on this machine: a JSON object for a few things, a script past that, a reel (`clips`) for several
films in one video.

1. **The idea, before any knob**: five lines at the head of the film's file (the one image the viewer
   keeps, the question the film opens, the turn, the climax, the ending), then each shot's job, its one
   subject and how its pace differs from its neighbours'; [references/films.md](references/films.md),
   "Start from the idea", gives the scene's devices. Done when one sentence says what the viewer leaves
   with and which shot turns it.
2. Read `space_guide`, a page, then the topics the idea needs (`script` for more than a few things on the timeline,
   `recipes` for an effect's keys).
3. Run the loop for every effect the idea asks for; its tracers' settings become the film's. A film of
   `films/` gives tested settings for a law, never the shape of yours.
4. Write the film. A project film is a folder of `films/` made by `node scripts/films.mjs new` (its header
   gives the flags; your model's id is `--model`), its file `films/<film>/<film>.js`, its renders in
   `out/` (films/README.md), and every later change to it adds its line in the same commit (`node
   scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`); a throwaway goes to a
   temp folder. Before a film of more than one shot, read
   [references/films.md](references/films.md): cut it into shots, give each shot's particles a look.
5. **Preview the storyboard.** `space_preview` with no seconds draws one frame of every shot and prints
   the timeline the film was understood as; ask also for the seconds where something changes. Done when
   every shot's frame shows its sentence with the captions covered, the frames in order show the turn and
   the climax without a word, and no `Crowded:` line is printed. `space_check` reads the timeline without
   drawing: for a script's JSON, or a film too long to draw yet.
6. **Render once, at the default quality** (`space_render`). Done when each stretch its `Picture:` calls black, still,
   a jump, a rush or a stop is one the idea asks for (films.md, "Checking before rendering").
7. **A review, on the operator's word.** The film is reported after the render; a review happens when the
   operator asks for one:
   - `node .claude/skills/space-scene/scripts/review.mjs sheets <film or reel>` draws contact sheets (a
     frame every 1.5 s and both ends of every shot) into `.claude/skills/space-scene-workspace/review/<film>/`,
     with `manifest.json` naming each frame's second and the shapes fixed to the frame (the first suspects).
   - Launch the `film-review` agent on the manifest, one per three or four clips, in parallel, given the
     manifest's path and its clips, not your view of them.
   - Fix every blocker and major, draw the changed clips' sheets again (`--clips`) and have them read again,
     then the whole film once more, and record `review.mjs verdict <film> pass "<what was found and fixed>"`.

The guide, `space_describe` and `space_check` read `src/` in Node, with no browser, build or turn: check after every
edit of a script. Without the `space_*` tools, `node .claude/skills/space-scene/scripts/space.mjs`
runs the same commands from anywhere in the repository (`guide`, `describe`, `check`, `preview`, `still`,
`render`; its header gives their arguments and how several films share one call). Both draw `dist/`, the
built page: after a change to `src/`, `pnpm build` first; an `Old build:` line says it was not. Films, scripts and docs are read as they are.

## Elsewhere

| The task | Where |
|---|---|
| A key's range, default, options, hint and meaning; its `unit`, `real` and `gate` | `describe` with a filter word, or a pane by its `category` (`space.mjs describe --category black-hole`, `window.space.describe({ category, fields })`) |
| A law's knobs, how they act on each other, its gate and traps; how units and nature's values go together | the law's section in its pane's file of `references/knobs/`, which [references/knobs.md](references/knobs.md) names |
| A film's craft: shots, the camera, checking; captions, shapes, clocks and scripts, particle looks, recipes, films to start from | [references/films.md](references/films.md), whose table names the `craft/` file of each |
| A YouTube film's poster, planned before the timeline | [references/poster.md](references/poster.md) |
| A reel: several films (or a fractal zoom) in one video, its clips, cuts and dissolves | [references/reels.md](references/reels.md) |
| A film above 60 fps | [references/high_frame_rates.md](references/high_frame_rates.md) |
| A film's narration: voices, Drama 3 on Runpod, mixing | the `film-voice` skill |
| What the scene and its tools still lack, by kind of task; logging a new friction | [references/friction.md](references/friction.md) |
| The live page: `window.space` in a browser, screenshots, the user's own Chrome | [references/live_page.md](references/live_page.md) |
| A Mandelbrot (fractal) zoom | `space_fractal_guide` (or `space.mjs fractal-guide`) |
| A new knob, or an effect no combination of knobs gives | `CLAUDE.md`, "Driving the scene as an agent"; `docs/films.md` for film code |

## What to report

What was set, and where the result is: the screenshot, the film's json and mp4 as paths, and for a YouTube
film its poster's jpg with its words; for a reviewed film, the verdict and what its reviewers found. Repeat
anything the scene adjusted, name what was not looked at and every gate that had to be opened (the next
request will need it); after a code change, the knobs it added. A picture the scene did not draw (a drawing
from coordinates) is a sketch of the geometry, named so wherever it is shown with what it leaves out; look
for a browser and a built `dist/` before drawing one.
