# The live page: window.space

`window.space` reads and changes every setting and replays or skips the page's opening. It is
loaded in development and on any build opened with `?agent`; `window.space.help()` lists its commands.

1. Open the page with a browser tool. The `chrome-devtools` MCP server of this repository opens its own headless
   Chrome with a fresh profile each start: `navigate_page` to `http://localhost:5173/` (the dev server, `pnpm dev`; it opens with the opening already
   over, and `?opening` in the address plays it)
   or to `https://space.xn--c6t.net/?agent`.
2. `evaluate_script` with `() => window.space.set({ blackHoleSize: 12 })`, and the same way for every
   command `help()` lists. `set` checks every value, moves it onto its slider's step and
   reports what it moved in `clamped` (`{ key, asked, set, why }`, `why` `'range'` or `'step'`) and what changes
   nothing as the scene stands in `inert` (`{ key, because }`: its gate or its mode is shut, `'needs ringing'`,
   `'3D off only'`); an unknown key fails with the closest names.
3. `async () => window.space.frames(60)` lets the change settle; `take_screenshot` shows it. Done when the
   screenshot shows the change the loop predicted (SKILL.md, "The loop").

What the page needs:

- `frames` runs in a visible tab with the scene playing; a paused scene draws nothing and the call says so.
- Setting `blackHoleX` or `blackHoleY` anchors the hole; `blackHoleFollowing: true` hands it back to the
  cursor.
- The page saves its settings in the browser it runs in, which in the MCP server's own Chrome touches
  nobody. To work in the user's own open Chrome, the server runs with `--autoConnect` (Chrome 144+, after
  the user turns on remote debugging at `chrome://inspect/#remote-debugging`); changes then land in their
  saved settings, so put back what you changed with `reset` unless the change was the
  task.
- The live scene has a random seed and a cursor. A picture that must come out the same twice is a film.
- A page just opened in a context of its own compiles its programs first, ten seconds and more, and its
  loop starts only then (`awaitPrograms`): wait until `window.space.readout().fps` is above 0 before
  driving it (an opening replayed before that stands at 0 s).
- GL warnings are judged on a production build (`npx vite preview --port <p> --strictPort` in the
  checkout): the dev page shows `glGetProgramiv: Program object expected` dozens of times, from the scene
  React makes and drops while its programs compile.

## Playing a film in the page

`?live=` plays that film of `films/` inside the page's own scene, looping: each frame its tracks move the
settings, and its graphics, captions and fade are drawn over the frame, so the page shows what
the film shows and the camera can still turn. A save of the code or the film reloads the page and starts it
again, so a change to the same film needs no second call. Not live: the film's own frame (captions stand in
shares of the page, so a page of another shape than the film's places them a little differently), and its
pace; the film mode (`/?film=<film>`) plays them as the render will.

In the film mode (`/?film=<film>`) the transport's Timeline button, or T, opens the film's timeline under the
player: every track as a lane of keys, which can be dragged, retime, revalue, add and delete; the
changed film is `<name>-edited.json`, saved with Save File.

Driving the film mode from a script: open the film at its second (`?film=<name>&t=<seconds>&agent`) and
pause it by the play button (`aria-keyshortcuts="Space"`); the timeline captures the pointer before it
moves, so a synthetic drag on it throws and seeks nothing, while a turn of the canvas takes synthetic
pointer events. A paused redraw is tested with a setting that shows at once (Black Hole Size by PageUp on
its slider), not one that eases in. Reload the page after any edit of the film mode's files before judging
it: a hot reload gives the player a new stage and leaves the old canvas behind. Where the mode's stage stays
empty (as in chrome-devtools' headless Chrome, 2026-11-29), `evaluate_script` drives the engine itself:
import `/src/lib/film_live.ts`, make the film with `loadFilm(name, text, [], null)`, play it with
`createLivePlayer(film, 1, report, problem, { loop })`, its canvas appended to the body.

The page drives its film by the browser's frames, so a hidden tab holds it still; it runs on as soon as the
tab is shown.

On the page, `window.space.film.live(film, { from?, loop?, input? })` plays a film, its script or a name in
`films/` the same way, `film.liveTime()` says where it is, and `film.liveStop()` stops it and puts back the
settings from before (`{ keep: true }` leaves the film's).

What a live film leaves on the page:

- **Its rounds.** It plays round and round in one scene, so from its second round a shape gathers out of
  what the round before let go, and a `space.pause` during it makes `space.play` jump its clock on: reload the
  page before each live check and count the rounds by `film.liveTime()` wrapping. A second round is judged
  in a film whose script plays its timeline twice, previewed, where every run draws the same frames.
- **Its seconds.** A wait for a second and a screenshot are two calls, the second landing a second or two
  later while the film plays on: a second is judged by `space.mjs preview` at that second, or on the page
  after `film.liveStop({ keep: true })` with that second's values set.
- **Its settings.** A tab closed without `film.liveStop` keeps the film's settings, saved: on a page a live
  film has played on, apply the Default preset (`space.preset.apply`) before judging anything.
