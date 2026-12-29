# The live page: window.space

`window.space` reads and changes every setting and replays or skips the page's opening; it loads in
development and on any build opened with `?agent`, and `window.space.help()` lists its commands.

1. Open the page with the `chrome-devtools` MCP server, which starts its own headless Chrome with a fresh
   profile: `navigate_page` to `http://localhost:5173/` (`pnpm dev`; in a worktree open what `node
   scripts/screen.mjs dev` prints, since 5173 may be another checkout's; the opening is over, `?opening`
   plays it) or to `https://space.xn--c6t.net/?agent`. A page just opened compiles its programs first, ten
   seconds and more: done when `window.space.readout().fps` is above 0 (an opening replayed before that
   stands at 0 s).
2. `evaluate_script` with `() => window.space.set({ blackHoleSize: 12 })`, and the same way for every
   command of `help()`. `set` reports what it moved onto a slider in `clamped` (`{ key, asked, set, why }`)
   and what changes nothing as the scene stands in `inert` (`{ key, because }`); an unknown key fails with
   the closest names.
3. `async () => window.space.frames(60)` lets the change settle and `take_screenshot` shows it. Done when the
   screenshot shows the change the loop predicted (SKILL.md, "The loop").

- `frames` runs in a visible tab with the scene playing; a paused scene draws nothing, and the call says
  so.
- Setting `blackHoleX` or `blackHoleY` anchors the hole; `blackHoleFollowing: true` hands it back to the
  cursor.
- With `cameraSpin` turning, `get()` gives `cameraYaw` as it was set. How far the camera has turned is read off
  screenshots with `gridSheet` up, whose lines go round with it.
- The page saves its settings in its browser, which in the MCP server's own Chrome touches nobody. To work
  in the user's own Chrome, the server runs with `--autoConnect` (Chrome 144+, remote debugging turned on at
  `chrome://inspect/#remote-debugging`); changes then land in their saved settings, so `reset` what you
  changed unless the change was the task.
- A setting taken at birth (`spawnX`, `spawnY`, `colorPalette`) shows as particles are made anew: `() =>
  window.space.step(1, { seed: 1 })` starts the whole scene over with it (the field, the pair, the orbiting
  stars, the trails) and pauses; `window.space.play()`, then `window.space.frames(60)`, grows the trails before a
  screenshot. `() => window.space.measure().field.start` gives where the camera shows the disc particles start in: its
  middle and its radius, CSS pixels.
- The live scene has a random seed and a cursor: a picture that must come out the same twice is a film.
- GL warnings are judged on a production build (`npx vite preview --port <p> --strictPort` in the
  checkout, its `dist/` first brought from a pod by `node scripts/pod.mjs run --pod shared --no-page --back
  dist -- pnpm build`): the dev page logs false `glGetProgramiv: Program object expected` errors.

## Playing a film in the page

`?live=<film>` plays that film of `films/` inside the page's own scene, looping: its tracks move the
settings and its graphics, captions and fade are drawn over the frame, and the camera can still turn. A
save of the code or the film reloads it. Its frame and pace are the page's: captions stand in shares of the
page, so a page of another shape places them a little differently. The film mode (`/?film=<film>`) plays
them as the render will; its Timeline button (T) shows every track as a lane of keys to drag, retime,
revalue, add and delete, saved as `<name>-edited.json` with Save File.

Driving the film mode from a script: open the film at its second (`?film=<name>&t=<seconds>&agent`) and
pause it by the play button (`aria-keyshortcuts="Space"`). The timeline captures the pointer before it
moves, so a synthetic drag on it seeks nothing, while a turn of the canvas takes synthetic pointer events.
Test a paused redraw with a setting that shows at once (Black Hole Size by PageUp on its slider). Reload the
page after any edit of the film mode's files. Where the mode's stage stays empty (chrome-devtools' headless
Chrome, 2026-11-29), `evaluate_script` drives the engine: import `/src/lib/film_live.ts`, make the film with
`loadFilm(name, text, [], null)`, play it with `createLivePlayer(film, 1, report, problem, { loop })`, its
canvas appended to the body.

A hidden tab holds the page's film still until shown.

`window.space.film.live(film, { from?, loop?, input? })` plays a film, a script or a name in `films/` the
same way, `film.liveTime()` says where it is, and `film.liveStop()` stops it and puts back the settings
from before (`{ keep: true }` keeps the film's).

What a live film leaves on the page:

- **Its rounds.** From its second round a shape gathers out of what the round before let go, and a
  `space.pause` makes `space.play` jump its clock on: reload the page before each live check and count the
  rounds by `film.liveTime()` wrapping. Judge a second round in a film whose script plays its timeline
  twice, previewed.
- **Its seconds.** A wait for a second and a screenshot are two calls, the second landing a second or two
  later: judge a second by `space.mjs preview` at it, or on the page after `film.liveStop({ keep: true })`
  with that second's values set.
- **Its settings**, until `film.liveStop`; a page closed or reloaded under it opens with the page's own.

An endless show on the user's page, told as it plays, is the `live-gen` skill.
