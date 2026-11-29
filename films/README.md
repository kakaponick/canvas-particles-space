# Films

One folder per film. The folder's name is the film's name: it names the film's file, its renders, its
narration and its address on the page (`?film=<name>`). `node scripts/films.mjs list` shows them all;
`node scripts/films.mjs check`, part of `pnpm lint`, holds the layout below.

```
films/
  <film>/
    meta.json          what the film is and who made it (below)
    <film>.js|.json    the film itself: a script or its JSON, a reel, or a fractal film
    clips/             a reel's clips, numbered in the reel's order (01_down.js)
    voices/            the reel paced by another voice (scripts/voice.mjs writes them: ru.json)
    posters/           the posters: stills made by films of their own (poster.js)
    voice.mjs          the narration's maker (the film-voice skill); its lines in another language beside it
    audio/             the sound the page plays under a film or a voice's reel: AAC in .m4a, in git
    brief.md           the task the film was made from, word for word: what every take is given
    takes/<take>/      another attempt at the brief: a meta.json and its own file, the folder's shape
    out/               renders: mp4, wav and the narration's srt and vtt, posters' jpg; out of git
    ...                pictures and data the film reads (earth.png, letters/)
  pictures/            pictures the engine draws (a film's "powers": the galaxy maps, the Sun, the Earth's
                       map) and any film may name; galaxy_map.py draws the maps
  voice/               the narration's takes, shared by every film; out of git
  out/                 renders no film claims; out of git
  _lab_<name>.js       a scratch film (the live page's), out of git
```

A film's file names its parts by their path from the repository's root, as the film server reads them:
`"film": "films/fourth_dimension_pop/clips/01_down.js"`, `"src": "films/fourth_dimension/earth.png"`.

## meta.json

```json
{
  "title": "Around a spinning hole",
  "about": "Over a spinning hole from pole to pole, the ring's bright side following the spin.",
  "kind": "film",
  "film": "kerr_around.js",
  "created": "2026-11-25T20:31:30+03:00",
  "made": [
    { "model": "claude-opus-5-5", "agent": "Claude Code", "at": "2026-11-25", "did": "wrote the film" }
  ]
}
```

- `title`, `about`: a name and one line, which the page's library shows.
- `kind`: `film`, `reel` (a film with `clips`) or `fractal` (a zoom into the Mandelbrot set); the check reads
  the film's file and holds that the two agree.
- `film`: the film's own file in the folder.
- `created`: when the film was made, to the second, in ISO 8601 with Moscow's zone; never rewritten. The page's
  library lists the newest first by it. `films.mjs new` writes it; `node scripts/films.mjs created <film>`
  gives it to a film that has none, from when git first saw the film's file (followed through renames) or
  its `meta.json`, else now. A file's date on disk is not it: a move or a fresh clone creates every file anew.
- `made`: who made the film, one line per sitting of work, the newest last; never rewritten. `model` is the
  model's id in lower case (`claude-opus-5-5`, `unknown` when it is not known), `at` the day (Moscow), `did`
  what was done in a line, `agent` the harness. An agent that makes or changes a film adds its line in the
  same commit: `node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`. The
  lines with `"from": "git"` were read from the `Co-Authored-By` lines of the commits that made the film
  before there was a `meta.json`, one per model, with the count of its commits and its first and last day.
- `brief`: the brief's file, when the film has one.
- `scores`: kept for the scores of an eval; nothing writes it yet.
- `audio`: the sound under each film of the folder that has one, by the film's file:
  `{ "fourth_dimension_pop.json": "audio/fourth_dimension_pop.m4a", "voices/ru.json": "audio/ru.m4a" }`. The page
  plays it with the film, and Save MP4 lays it under the video. `node films/<film>/voice.mjs mix` writes it for
  the voice it mixes; any other sound is given by `node scripts/films.mjs audio <film> <file> [--for <file>]
  [--mono]` (AAC at 64 kbit/s for a voice alone, `--mono`, at 128 for two channels; the same sound gives the
  same bytes). It is committed with the film it plays under: a clip's timing moved and not mixed again plays out
  of step.

A take's `meta.json` has the same keys without `title` and `about`, which are the film's.

## Takes, evals and benchmarks

The folder is laid out for comparing attempts at one film. The film's `brief.md` is the task, word for word;
each attempt is a take (`node scripts/films.mjs new <film> --take <take> --model <id> --did "<what>"`), its
own file in `takes/<take>/` and its own record of who made it. A take is a film like any other: the page's
library lists it under its film, the film server and `space.mjs` take its path, and `bench.mjs films` draws
it. The scores an eval gives a take go into that take's `meta.json` as `scores`, in a shape the eval will
set.
