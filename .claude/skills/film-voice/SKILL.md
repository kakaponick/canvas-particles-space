---
name: film-voice
description: Narration of a space-scene film or reel (VoiceStudio, or Fish Audio Drama 3 on Runpod). Read before speaking or mixing a film's lines, before renting a machine for them, and when a clip's timing changes under a narration.
---

# The narration of a film

A film's lines live in its clips: each clip's `LINES`, `say('name')` where a line starts, `status('kind')` for
the claim it makes. `scripts/voice.mjs` makes the narration outside the page, called by the film's own
`films/<film>/voice.mjs` (`voiceFilm`). The full example is `films/fourth_dimension_pop/voice.mjs`: a reel's
lines read from its clips (`linesOfReel`), four voices, the delivery by status, a built "wow" moment.

Before the lines are voiced, read the whole script once as text, not for its pictures. Each line answers
what it adds to the argument: a line any film could say ("And that is where it gets weird") goes, a known
result is never offered as support for the hypothesis, and after a chapter is rewritten, the later chapters
are searched for what it used to show.

Speak from the main checkout: the takes and the voices' recordings are in `films/voice/` of the checkout
`voice.mjs` runs from, out of git. A take is named by what made it (profile or sample, seed, engine, its
fields, the text the model was given), so only a changed line is spoken again, and a voice tried once costs
nothing to hear again. A worktree (a change to `voice.mjs`, or a re-speak that is a change) first copies the
film's takes, their `.words.json` and the sample into its own `films/voice/` (`films/voice/<prefix>*`, a few
dozen MB), copies the new takes and their words back to the main checkout's before it is dropped, and reverts
what `speak` and `mix` rewrite in the film's folder while `voice.mjs` is tried.

## The jobs

| Job | Command | Needs |
|---|---|---|
| Speak the lines not yet spoken; write each line's length, its cue seconds and every word's seconds into the reel as the clips' `input` | `node films/<film>/voice.mjs [speak] [voice]` | the voice's engine (below), and VoiceStudio's recognizer for the words |
| Write every take down and show where the words heard differ from the line | `node films/<film>/voice.mjs verify [voice]` | VoiceStudio (its recognizer) |
| Lay the takes at the seconds the clips mark: `films/<film>/out/<film>[_<voice>].wav`, its subtitles beside it (`.srt`, `.vtt`), and the page's copy, `films/<film>/audio/*.m4a` named in `meta.json` | `node films/<film>/voice.mjs mix [voice]` | nothing but the takes (and their words, kept beside them by speak) |

The first voice of `VOICES` is the film's own: its reel is `films/<film>/<film>.json`. Another voice writes its
own wav and a copy of the reel paced by its takes, `films/<film>/voices/<voice>.json`; render that reel with
that wav.

**Commit the `audio/*.m4a` a mix writes** with the reel it paces: the page plays it under the film (films/README.md, `audio`), and a stale one plays out of step.

**The subtitles come with the voice.** Each word of a line, as the line writes it, gets the seconds the
recognizer heard it at (`wordTimes`); `speak` writes them as `input.words`, and each clip's `say:<line>` mark
turns its line into subtitles, cut and timed as `docs/film_rules/frame.md`, "The narration as subtitles", says, the word being said stressed. A voice
whose reel was written before this has none until `speak <voice>` runs again (it speaks nothing that is
spoken, and the recognizer's answers are kept beside the takes). Their look is the film's or the reel's
`subtitles`; `"platforms"` keeps them, and every caption, clear of Reels', TikTok's and Shorts' interface.
`mix` writes the same pieces as `.srt` and `.vtt` beside the wav (two lines of 42 letters at most), for a
platform's own subtitles: upload the one of the voice that was rendered.

**Mix again after every change of a clip's timing** (a shot made longer, a pause, a line moved): the marks
move and the old wav no longer lies under the picture. It takes seconds. Then render.

**A cue's second is worked out at the top of the clip** (`const T = start + heard(...)`) and the constant used
inside a `drive`: `linesOfReel` plays each clip with a drive that only passes time, so a `heard()` inside a
driven function never asks for its word (the reel's clips do so for every word, `spokenAt`). It gives a clip's
script 5 s to play, where `space.mjs check` gives no limit: a sum a clip needs is a table built once.

**A line shown one way and said another** ("4D", said "четыре-дэ") is written as it is shown, and the model
is given the other form in the film's own `say` (`SPOKEN` in `meditation_4d/voice.mjs` at commit 205477c):
the take is named by what the model was given, so it is kept, and `speak` with no server writes the words anew.

**A phrase `verify` hears on a take's tail** ("Продолжение следует...") may be the recognizer's own, on a
breath or a silence: before the line is spoken again, the take's words are read against its loudness
(`silencedetect`, RMS every 0.1 s), and words placed on a tail under -30 dB are the recognizer's.

## Which engine

- **VoiceStudio on this machine** (`engine` without `servers`): OmniVoice and the engines VoiceStudio holds.
  Read the `voicestudio-api` skill first (one client at a time). Never change its shared settings or create
  profiles: a voice script only reads profiles.
- **Fish Audio Drama 3 on a rented machine** (`engine: 'drama3'` with `servers`): the best delivery we have,
  and it follows bracketed tags. It needs about 25 GB of a card per server, more than this machine has, so it
  runs on Runpod and the machine lives only while the lines are spoken. Its licence is non-commercial: say so
  before a film is published for money.

## Drama 3 on Runpod

Read the global `runpod-rent` skill before the first rent of a session: the key, the money, the rules.
**Every rent waits for the operator's yes in the current turn**: run `--dry`, then ask with the lines to be
spoken, the voices, a cloned sample's numbers ("A voice from someone's video") and the expected minutes and
dollars, and rent only after the answer. A yes covers that one
run, not the next re-speak.

```
RUNPOD_KEY_FILE=<the operator's key file> node scripts/drama3_pod.mjs <film> [voice] [--set <DRAMA3_SET>] [--deadline <minutes>] [--dry]
```

It rents one pod of `scripts/drama3_server.sh` (an A100 80 GB, or the next card in stock: the prebuilt server
does not run on Blackwell), waits for its servers, runs the speak job on them, deletes the pod whatever
happened, and prints the minutes and the dollars. `--dry` runs the voice script with no server: it lists what
is not spoken yet and rents nothing. The key file is read inside the process and never printed. The pod
also deletes itself `--deadline` minutes after it starts (90 by default), in case this process dies or this
machine's link fails its DELETE: a job expected to run longer than an hour names a deadline above its minutes.

- Default servers: two `Q4_K_S:cuda_perf` on one card. They spoke the 60 lines of `fourth_dimension_pop` in
  3 min 22 s of work; a whole voice of that film cost about $0.5 (November 2026). Start-up is the model's
  download, several minutes.
- The machine serves its stages, its card and its servers' logs on port 8082 (`/stages.txt`, `/gpu.txt`,
  `/smi.txt`), since an API key may not read a pod's log.
- Other servers (a smaller package, the perf mode off) are `--set`; `scripts/drama3_bench.mjs` compares them,
  and its last results are in `films/voice/bench/` with a page per voice to listen.

## Delivery: the tag before the line

Drama 3 reads bracketed directions, `[plain and matter-of-fact]`, at the start of a line or anywhere inside
it. A voice's `say(name, text)` returns what the model is given; the words heard are checked against the line
without its tags.

1. **Tag each line by the claim it makes**, as its clip labels it on the screen (`statusOf` in
   `fourth_dimension_pop/voice.mjs` reads the labels from the clips):

   | Label | Tag |
   |---|---|
   | KNOWN PHYSICS (`known`) | `[plain and matter-of-fact]` |
   | GEOMETRY (`math`) | `[clear and patient]` |
   | HYPOTHESIS (`idea`) | `[leaning in, a little excited]` |
   | OPEN QUESTION (`open`) | `[quieter, thoughtful, leaving it open]` |

   In the benchmark this was the one setting the operator singled out as working very well. A line with no
   label (a question, a thought experiment) goes untagged.
2. **Build the key moment.** The film's "wow" (in `fourth_dimension_pop`, the red lines pointing inward) is
   written line by line as a build, tags inside the lines: slowing, a pause, the reveal hushed. Write two or
   three builds (`WOW` a, b, c), speak them all, and let the operator pick by ear; every build must say the
   line's own words (the script checks it).
3. **Settings:** `options: { top_p: 0.97 }` (the operator found it far better than 0.8), seed 7, the voice's
   whole recording as the sample. A take that says the wrong words gets another seed for that line
   (`seeds: { line: 11 }`), not a rewritten line.

## A new voice or language

- A VoiceStudio profile is cloned by its recording and its words (`profile`). A recording kept in the
  repository's `films/voice/` is a `sample: { audio, text }`, its text word for word what is said: Drama 3 is
  given those words, and a profile whose words are wrong (half in another alphabet) clones badly.
- A voice taken from someone's video: the next section.
- Another language: its lines in a module beside the film (`films/fourth_dimension_pop/ru.mjs`), its cues as
  `'word|слово'` in the order the line says them, and `language` for the recognizer. The picture keeps its
  English captions unless they are translated in the clips.

## A voice from someone's video

The sample is chosen, cut, and then checked as the file it became: what was heard in the source says nothing
about the cut. A sample of `meditation_4d` was chosen clean in the source, its words taken from the source's
transcript, and cut with a fade that counted from the source's start: 12.8 s of silence went to a rented
machine, Drama 3 spoke all 66 takes in its own man's voice, and the report called them hers.

1. **Choose** about 35 s (the operator's length) where the speaker alone talks, in the film's mood, with
   nothing under the voice: no music, no room noise, no second voice. Measure the source's loudness every
   20 ms: in a clean stretch it falls below -50 dB between phrases; pauses that stay above it carry music,
   hiss or another voice, and the clone takes them along. Start and end in a pause, after a word's tail has died.
2. **Cut** with the seek before the input: `ffmpeg -ss <start> -i <source> -t <length> -af
   "afade=t=in:d=0.03,afade=t=out:st=<length - 0.04>:d=0.04" -ac 1 -c:a pcm_s16le <sample>.wav`. With `-ss`
   after `-i` the fade's `st` counts from the source's start and the whole cut fades to nothing.
3. **Check the cut file**, each of these, before any rent:
   - `node films/<film>/voice.mjs plan <voice>` opens with `The sample:`, the cut's length, loudness, the
     loudness of its pauses and its pitch. It refuses a silent sample, and warns when the pauses are above
     -50 dB: choose another stretch rather than rent with it.
   - Its pitch within two semitones of the whole video's, measured the same way: further off, the cut holds
     someone else or something else.
   - Its words as large-v3 hears them in the cut file (switched for that and back, the `voicestudio-api`
     skill), written word for word into the sample's `text`, the speaker's own forms kept.
4. **Ask for the rent with the sample's numbers** beside the lines, the voices and the dollars.
5. **After the takes**, verify ends with `The voice:`, the takes' median pitch against the sample's, and warns
   past 4 semitones: a clone that fell back on the model's own voice. Read it before mixing; a take is called
   the speaker's voice in a report only with that line beside it.

## What to report

The voice and engine; for a sample, its source, its seconds there, and the numbers `plan` printed; the lines
spoken and re-spoken, what verify found (words, and the takes' pitch against the sample's) and what was done
about it; the wav and the reel it paces; for a rented machine its minutes and dollars and that it was
deleted.
