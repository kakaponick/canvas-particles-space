---
name: film-voice
description: Narration of a space-scene film or reel. Use before speaking, re-speaking or mixing its lines, before renting a machine for Fish Audio Drama 3, when a clip's timing changes under a narration, and when a voice is cloned from someone's video.
---

# The narration of a film

A film's lines live in its clips (`LINES`, `say('name')` where a line starts, `status('kind')` for its claim).
The film's own `films/<film>/voice.mjs` calls `voiceFilm` of `scripts/voice.mjs`, whose header gives the jobs
(`speak`, `verify`, `mix`, `plan`) and whose `voiceFilm` comment gives the options. The full example is
`films/fourth_dimension_pop/voice.mjs`: a reel's lines read from its clips, four voices, delivery by status,
a built key moment.

## Steps

1. **Read the script once as text.** Each line adds to the argument: a line any film could say goes, a known
   result is never offered as support for the hypothesis, and after a chapter is rewritten the later
   chapters are searched for what it used to show. A narration that guides a practice, or one inspired by a
   source, follows the `space-scene` skill's `references/craft/timeline.md`, "A voice that guides". Done when
   every line has earned its place.
2. **Work in the main checkout.** Takes and voice recordings live in its `films/voice/`, out of git, named by
   what made them, so only a changed line is spoken again. A worktree (a change to `voice.mjs`, a re-speak
   that is a change) copies the film's takes, their `.words.json` and the sample in (`films/voice/<prefix>*`),
   copies new takes and words back before it is dropped, and reverts what `speak` and `mix` rewrite in the
   film's folder while `voice.mjs` is tried.
3. **Speak** (`node films/<film>/voice.mjs [speak] [voice]`) on the engine below; a rented machine first
   passes "Drama 3 on Runpod".
4. **Verify** (`verify [voice]`). A take with wrong words gets another seed for that line (`seeds: { line: 11
   }`), not a rewritten line. A phrase heard on a take's tail ("Продолжение следует...") is first read
   against the take's loudness (`silencedetect`, RMS every 0.1 s): words on a tail under -30 dB are the
   recognizer's. Done when every take says its line.
5. **Mix** (`mix [voice]`), then render with that wav into `films/<film>/out/<film>_voiced.mp4`. On the site the film is
   silent (`CLAUDE.md`, "Films"): its file for that is the same render with the track taken out, not encoded again
   (`ffmpeg -i <film>_voiced.mp4 -map 0:v -c copy -movflags +faststart <film>.mp4`). Commit the reel the takes pace, and
   for a film of `WITH_SOUND` (`scripts/films.mjs`) the `audio/*.m4a` that `mix` wrote with it. **Mix again after every
   change of a clip's timing** (a shot lengthened, a pause, a line moved): it takes seconds, and the old wav no longer
   lies under the picture. Done when both files lie in `out/` and show the reel as committed.

The first voice of `VOICES` is the film's own and paces `films/<film>/<film>.json`; another voice writes
`films/<film>/voices/<voice>.json` and its own wav, rendered together. `mix`'s `.srt` and `.vtt` (the
rendered voice's) are for a platform's own subtitles; on the picture, each `say:<line>` mark turns its line
into subtitles (`docs/film_rules/frame.md`, "The narration as subtitles"), styled by the film's
`subtitles`. A reel written before word times has none until `speak <voice>` runs again, which speaks
nothing already spoken.

## Cues and spoken forms

- **A cue's second is worked out at the clip's top** (`const T = start + heard(...)`) and used as a constant
  inside a `drive`: `linesOfReel` plays each clip with a drive that only passes time, for 5 s at most, so a
  sum a clip needs is a table built once.
- **A cue is a word its line says once**: `heard` gives the first place it is said ("всё" twice in a line set a
  blast off seconds early).
- **A line shown one way and said another** ("4D", said "четыре-дэ"; "716") is written as shown, and the model is
  given the other form by the voice's own `say` (`SPOKEN` in `films/dead_stars/voice.mjs`), on every engine.

## Which engine

- **VoiceStudio on this machine** (`engine` without `servers`): read the `voicestudio-api` skill first (one
  client at a time). A voice script reads profiles and leaves VoiceStudio's settings and profiles as they are.
  Before the first request read `GET /models`: a request for speech fetches a model that is not `installed` by
  itself, gigabytes through the operator's phone, and `POST /models/install/cancel` with its `repo_id` stops it.
- **Fish Audio Drama 3 on a rented machine** (`engine: 'drama3'` with `servers`): the best delivery, and it
  follows bracketed tags. It needs about 25 GB of a card per server, so it runs on Runpod. Its licence is
  non-commercial: say so before a film is published for money.

## Drama 3 on Runpod

Read the global `runpod-rent` skill before the first rent of a session. **Every rent waits for the
operator's yes in the current conversation, for that one run**: run `--dry`, then ask with the lines, the
voices, a cloned sample's numbers and the expected minutes and dollars.

```
RUNPOD_KEY_FILE=<the operator's key file> node scripts/drama3_pod.mjs <film> [voice] [--set <DRAMA3_SET>] [--deadline <minutes>] [--dry]
```

Its header says what it rents and deletes. A job expected past an hour names a `--deadline` above its
minutes. Two `Q4_K_S:cuda_perf` servers spoke the 60 lines of `fourth_dimension_pop` in 3 min 22 s; a whole
voice cost about $0.5 (November 2026), start-up being several minutes of download. The pod serves its stages,
card and logs on port 8082 (`/stages.txt`, `/gpu.txt`, `/smi.txt`). `scripts/drama3_bench.mjs` compares
server sets; its last results are in `films/voice/bench/`.

## Delivery

A voice's `say(name, text)` returns what the model is given; the words heard are checked without the tags.

1. **Tag each line by its claim**, as its clip labels it (`statusOf` reads the labels); the operator singled
   this out as working very well. A line with no label goes untagged.

   | Label | Tag |
   |---|---|
   | KNOWN PHYSICS (`known`) | `[plain and matter-of-fact]` |
   | GEOMETRY (`math`) | `[clear and patient]` |
   | HYPOTHESIS (`idea`) | `[leaning in, a little excited]` |
   | OPEN QUESTION (`open`) | `[quieter, thoughtful, leaving it open]` |
2. **Build the key moment** line by line, tags inside the lines (slowing, a pause, the reveal hushed): two or
   three builds (`WOW` a, b, c), all spoken, the operator picking by ear; each says the line's own words.
3. **Settings:** `options: { top_p: 0.97 }` (far better than 0.8 to the operator), seed 7, the voice's whole
   recording as the sample.

## A new voice or language

- A VoiceStudio profile is cloned by its recording and its words. A recording in `films/voice/` is a
  `sample: { audio, text }`, its text word for word what is said.
- Another language: its lines in a module beside the film (`fourth_dimension_pop/ru.mjs`), cues as
  `'word|слово'` in the line's order, and `language` for the recognizer.

- A narrator for publishing is nobody: OmniVoice draws a voice from a description (`instruct`: 'male,
  middle-aged, low pitch'), says a text of the film's own once, and that recording is the `sample` every line
  clones (`films/it_wakes/voice.mjs`, its `sample` job). `speed` 1.12 speaks Russian at about 175 words a minute.
  Its weights are non-commercial, as Drama 3's are.

## A voice from someone's video

The cut file is checked, never the source: a sample of `meditation_4d` chosen clean in the source but cut
with a fade counted from the source's start sent 12.8 s of silence to a rented machine, and Drama 3 spoke
all 66 takes in its own voice.

1. **Choose** about 35 s where the speaker alone talks, in the film's mood, nothing under the voice. Measured
   every 20 ms, a clean stretch falls below -50 dB between phrases. Start and end in a pause.
2. **Cut** with the seek before the input: `ffmpeg -ss <start> -i <source> -t <length> -af
   "afade=t=in:d=0.03,afade=t=out:st=<length - 0.04>:d=0.04" -ac 1 -c:a pcm_s16le <sample>.wav`.
3. **Check the cut**, before any rent: `plan <voice>` opens with `The sample:` and warns on pauses above
   -50 dB (choose another stretch); its pitch within two semitones of the whole video's; its words as
   large-v3 hears them in the cut (the `voicestudio-api` skill), written word for word into `text`.
4. **Ask for the rent** with the sample's numbers.
5. **After the takes**, `verify` ends with `The voice:` and warns past 4 semitones from the sample: a clone
   that fell back on the model's voice. A report calls a take the speaker's voice only with that line.

## The report

The voice and engine; a sample's source, its seconds there and `plan`'s numbers; the lines spoken and
re-spoken, what `verify` found and what was done; the wav and the reel it paces; a rented machine's minutes,
dollars and its deletion.
