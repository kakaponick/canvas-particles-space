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
    seen.md            what is in the frame, scene by scene, and the devices the film stands on ("The card")
    clips/             a reel's clips, numbered in the reel's order (01_down.js)
    voices/            the reel paced by another voice (scripts/voice.mjs writes them: ru.json)
    posters/           the posters: stills made by films of their own (poster.js)
    voice.mjs          the narration's maker (the film-voice skill); its lines in another language beside it
    brief.md           the task the film was made from, word for word: what every take is given
    takes/<take>/      another attempt at the brief: a meta.json and its own file, the folder's shape
    out/               renders and every sound (below): mp4, wav, m4a, the narration's srt and vtt, posters' jpg;
                       out of git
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

## The card

`node scripts/film_card.mjs <film>` tells a film on a page without drawing it: length, frame, the language of its
words, its scenes with their seconds and files, what is in the frame, its most telling second. Read it before choosing a
second of a film, describing one, borrowing from one or changing one. What is in the frame is `seen.md`'s, the rest is
read off the film.

`seen.md` is written once the film is final, and again for each scene the card calls changed:

1. `film_card.mjs sheet <film>` draws the frames. Write from them in the form the head of `scripts/film_card.mjs` gives.
2. `film_card.mjs sheet <film> --seen` draws a frame for every line and prints which lines each frame is to show. Done
   when each shows what its lines tell; a line changed is drawn again.
3. `film_card.mjs stamp <film> <scene> ...`, for the scenes that went through step 2 and no other.

## meta.json

```json
{
  "title": "Sixty-one orders",
  "about": "From the Planck length to the edge of the observable universe in one pull back.",
  "kind": "reel",
  "film": "scale.json",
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
- `still`: the second the library's still is drawn at, for a film whose own choice says little (below): the frame that
  reads at 192 x 108, which need not be the card's best second.
- `created`: when the film was made, to the second, ISO 8601 in Moscow's zone; never rewritten. The library
  lists the newest first by it. `films.mjs created <film>` gives it to a film that has none, from when git
  first saw its file or `meta.json` (followed through renames), else now; a file's date on disk is no source,
  since a move or a fresh clone makes every file anew.
- `made`: who made the film, a line per sitting of work, the newest last; never rewritten. `model` is the
  model's id in lower case (`unknown` when not known), `at` the day (Moscow), `did` what was done in a line,
  `agent` the harness. Whoever makes or changes a film adds its line in the same commit, with `seen.md`
  written again for the scenes the card then calls changed:
  `node scripts/films.mjs made <film> --model <id> --agent "<harness>" --did "<what>"`. A line with
  `"from": "git"` was read from the `Co-Authored-By` lines of the commits made before `meta.json` existed, one
  per model, with the count of its commits and its first and last day.
- `brief`: the brief's file, the operator's request word for word with the link of a video they gave, written once `films.mjs
  new` has made the folder: it refuses one that exists.
- `scores`: kept for an eval's scores; nothing writes it yet.

A take's `meta.json` has the same keys without `title` and `about`, which are the film's.

## In the library

The page's library lists a film by its still, its title and how long it runs. The length, and the scenes of a reel,
named by its clips' `name`, are planned when the page is built (`scripts/film_lengths.mjs`). The still is `public/films/<folder>.jpg`, one frame as the
render makes it, drawn by `node scripts/film_stills.mjs --only <film>`. A reel with no `clips/` has one of each scene too,
`<folder>_<number>.jpg`, by the same command.
It picks the second (a third of the way in, 12 s in at most, and later where that frame says little) unless
`still` names one; `pnpm lint` holds that every film has its still.

## Takes

The folder is laid out for comparing attempts at one film. `brief.md` is the task, word for word; each attempt
is a take (`films.mjs new <film> --take <take> --model <id> --did "<what>"`), its own file in `takes/<take>/` with its own record of who
made it. A take is a film like any other: the library lists it under its film, the film server and
`space.mjs` take its path, and `bench.mjs films` draws it. An eval's scores for a take go into its `meta.json`
as `scores`.
