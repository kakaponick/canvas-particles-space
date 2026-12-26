# Films

One folder per film. The folder's name is the film's name: it names the film's file, its renders, its
narration and its address on the page (`?film=<name>`). `node scripts/films.mjs list` shows them all, `new
<film> --kind film|reel --title "<title>" --about "<line>" --model <id> --did "<what>"` makes one, and
`check`, part of `pnpm lint`, holds the layout below.

```
films/
  <film>/
    meta.json          what the film is and who made it (below)
    <film>.js|.json    the film itself: a script or its JSON, or a reel
    clips/             a reel's clips, numbered in the reel's order (01_down.js)
    voices/            the reel paced by another voice (scripts/voice.mjs writes them: ru.json)
    posters/           the posters: stills made by films of their own (poster.js)
    voice.mjs          the narration's maker (the film-voice skill); its lines in another language beside it
    audio/             the sound the page plays, for the films of WITH_SOUND (`audio` below): AAC in .m4a, in git
    brief.md           the task the film was made from, word for word: what every take is given
    takes/<take>/      another attempt at the brief: a meta.json and its own file, the folder's shape
    out/               renders (below): mp4, wav and the narration's srt and vtt, posters' jpg; out of git
    props/             things modelled for the film: each script (.pipe) beside the picture scripts/prop.mjs made
    ...                pictures and data the film reads (earth.png, letters/)
  pictures/            pictures the engine draws (a film's "powers") and any film may name; galaxy_map.py
                       draws the galaxy maps
  voice/               the narration's takes, shared by every film; out of git
  out/<task>/          renders that are no film's (below); out of git
  _lab_<name>.js       a scratch film (the live page's), out of git
```

A film's file names its parts by their path from the repository's root, which the film server, the page's
library and `bench.mjs films` read: `"film": "films/fourth_dimension_pop/clips/01_down.js"`.

## Renders

They lie in the main checkout, the first line of `git worktree list`, since a worktree's own go with it.

- `<task>` of `out/<task>/` is two or three words for what was asked (`light_echo`), a file's name what it
  shows (`echo_tilt_40.mp4`); a throwaway film's file is copied beside its render.
- A render through `space.mjs` or `pod.mjs run` takes a path in `scratch/`, since only a relative one comes
  back from the pod, and is copied there. `pod_film.mjs` joins a film here and takes the absolute path there
  as its output.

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

`films.mjs new` writes `title`, `about`, `kind`, `film`, `created` and the first line of `made`.

- `title`, `about`: a name and one line, which the page's library shows.
- `kind`: `film` or `reel` (a film with `clips`); the check holds
  that it is the kind the film's file reads as.
- `film`: the film's own file in the folder.
- `still`: the second the film's still is drawn at, for a film whose own choice says little (below).
- `created`: when the film was made, to the second, ISO 8601 in Moscow's zone; never rewritten. The library
  lists the newest first by it. `films.mjs created <film>` gives it to a film that has none, from when git
  first saw its file or `meta.json` (followed through renames), else now; a file's date on disk is no source,
  since a move or a fresh clone makes every file anew.
- `made`: who made the film, a line per sitting of work, the newest last; never rewritten. `model` is the
  model's id in lower case (`unknown` when not known), `at` the day (Moscow), `did` what was done in a line,
  `agent` the harness. Whoever makes or changes a film adds its line in the same commit:
  `node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`. A line with
  `"from": "git"` was read from the `Co-Authored-By` lines of the commits made before `meta.json` existed, one
  per model, with the count of its commits and its first and last day.
- `brief`: the brief's file, when the film has one.
- `scores`: kept for an eval's scores; nothing writes it yet.
- `audio`: the sound the page plays under a film of `WITH_SOUND` (`scripts/films.mjs`), by the film's file:
  `{ "fourth_dimension_pop.json": "audio/fourth_dimension_pop.m4a", "voices/en2.json": "audio/en2.m4a" }`. Every other
  film goes to production silent (`CLAUDE.md`, "Films"), and `films.mjs check` refuses the key and an `audio/` folder.
  The page plays it with the film, and Save MP4 lays it under the video. `node films/<film>/voice.mjs mix` writes it for
  the voice it mixes, `films.mjs audio <film> <file> [--for <file>] [--mono]` any other sound (the same sound gives the
  same bytes). It is committed with the film it plays under and mixed again whenever a clip's timing moves: a stale one
  plays out of step with the picture.

A take's `meta.json` has the same keys without `title` and `about`, which are the film's.

## In the library

The page's library lists a film by its still, its title and how long it runs. The length is planned when the
page is built (`scripts/film_lengths.mjs`). The still is `public/films/<folder>.jpg`, one frame as the
render makes it, drawn by `node scripts/film_stills.mjs --only <film>`.
It picks the second (a third of the way in, 12 s in at most, and later where that frame says little) unless
`still` names one; `pnpm lint` holds that every film has its still.

## Takes

The folder is laid out for comparing attempts at one film. `brief.md` is the task, word for word; each attempt
is a take (`films.mjs new <film> --take <take> --model <id> --did "<what>"`), its own file in `takes/<take>/` with its own record of who
made it. A take is a film like any other: the library lists it under its film, the film server and
`space.mjs` take its path, and `bench.mjs films` draws it. An eval's scores for a take go into its `meta.json`
as `scores`.
