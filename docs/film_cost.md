# What a render and a still cost

How long an agent waits for a film, for a still and for the pod before either, and what holds each: for those who make one of
them faster. The ledger's rules (a change's numbers replace the table's, its before and after go into its commit) are
`docs/frame_cost.md`'s. Whether a film goes whole or in parts is the header of `scripts/pod_film.mjs`, which quotes the
default scene's rows: a change to them goes there too.

The numbers are of 30.12.2026, those of a render and a still of an RTX A4000 on a pod, a film at 60 frames a second and `high`.

## A film's render

| Its pace once it runs, frames a second (`e40fe27e4`, medians of three; † one run) | 1080p | 4K | What holds it |
|---|---|---|---|
| The default scene | 282 | 82 | 4K: the card's encoder; 1080p: unread |
| A circle with a glow | 272 | 80 | as the default scene |
| A reel with sound, a glow in one clip of two | 187 † | | unread |
| The film tenfold's globe, with subtitles | 105 | 48 † | the plate under its words, 3 ms of a frame's 10.5 at 1080p; the rest unread |
| dead_stars' field of glowing wires | 75 † | | unread |
| it_wakes' photographed Earth | 22 † | | the plate under its words, 16 ms of a frame's 36; the rest unread |

| The default scene from its first second to its last (`4ad57f4be`) | Frames | The render, s | The command, s |
|---|---|---|---|
| 10 s at 1080p | 600 | 4.1 | 6.1 |
| A minute at 1080p | 3 600 | 14.0 | 16.0 |
| 4 s in 4K | 240 | 5.6 | 7.6 |
| 20 s in 4K | 1 200 | 17.1 | 19.0 |

**What sets it.**
- **In 4K the card's encoder.** Preset p1 for p4 takes 480 frames from 56 a second to 76 to 83, their start included, and
  the picture is the worse for it (`PRESET` in `mcp/local_encoder.cjs`), so p4 stays. The page alone, its frames dropped in
  place of encoded, gives 90 at the least: 90 frames with their start.
- **At 1080p something four renders share**: side by side they give 257 a second in all, what one of a minute gives alone.
  The page alone gives 225 at the least, 180 frames with their start.
- **A start a render pays once**: 2.1 s at 1080p and 2.7 in 4K, by the two lengths above. ffmpeg alone takes 1.0 s to
  its first frame by the card's encoder in 4K; how much of that falls beside the page's own start is unread.
- **The command round the render, 2 s**: a render opens a browser of its own (docs/films.md, "The `space` MCP server"), which
  costs a still 1.8 s, below.
- **Words on an automatic plate wait for the card at every frame**: the plate is worked out of the light under it in that same
  frame, which is read back. The card idles meanwhile, so such a film gains by parts side by side.
- **A whole frame read back holds its thread** 3 ms at 1080p and 17 in 4K, so the workers of `src/lib/frame_pack.ts` read, and
  the page's thread reads small sheets alone (`src/lib/film_watch.ts`).
- **Tried, and slower or worse**: other browsers (`findChrome` in `mcp/studio.mjs`), `--in-process-gpu` and
  `--enable-features=Vulkan` (`encoder` in `scripts/pod_start.sh`).

**How it is timed.** `space.mjs render` prints `frames` and `renderSeconds`. Take two lengths of one film: the pace is the
frames between them over the seconds between them, and what the shorter took beyond that is the start. One short render mixes
the two: 240 frames of 4K read 43 a second where the pace is 82. The page before the change and the page with it go in turn,
three times, on one pod:

```
node scripts/pod.mjs run --base-page --with scratch/a.json -- bash -c 'for PAGE in $SPACE_DIST_BASE $SPACE_DIST; do SPACE_DIST=$PAGE SPACE_KEEP=0 node .claude/skills/space-scene/scripts/space.mjs render scratch/a.json /tmp/a.mp4 high; done'
```

## A still

| 1280×720 (`4ad57f4be`), s | By the browser that stands | By a new one |
|---|---|---|
| One, the default scene | 1.2 to 1.3 | 3.1 |
| Six of one call | 3.8 to 4.0 | |
| Twelve presets, the median (`scripts/warm_cases.mjs` prints it) | 1.1 | 3.4 |
| nile-delta, the slowest of the twelve | 7.6 to 8.0 | 10.1 |
| One drawn before, handed back | 0.5 | |

**What sets it.** The call, 0.7 s, then 0.5 s a still, 0.35 to 0.45 of it in the page: stills wanted together go in one call.

## Before the command

| `space.mjs still` and `shots.mjs` over 96 h, every pod | Commands | Before the command, median, s | Over 8 s |
|---|---|---|---|
| The browser had to start | 168 | 12.2 | 129 |
| It stood | 150 | 1.4 | 39 |

`node scripts/pod.mjs waits --hours <n>` tells each pod's minutes before its commands and how many of its browsers were warm; a
render's own always counts as cold.

**What sets it.** The page's build. A pod builds a page once for each state of its sources (`page` in `scripts/pod_run.sh`), and a
browser stands for one page (`mcp/warm_browser.mjs`), so the first still after an edit waits for both. Several edits tried in
one job pay that once (`.claude/skills/pod-swarm/experience.md`, "Variants of one shader are one job").

**Open**, by what an agent would gain:
1. The page built and its browser warmed on the pod as an edit is saved, before a command asks: some 11 s of every still that
   follows an edit.
2. The 4 s a render spends round its frames: a render by the browser that stands, and which parts make the start's 2.
3. The film's hash told with the job's end, some 2 s of every film sent home (the friction log's `measuring.md`, "Two seconds after a
   film's last frame").
4. What holds 1080p: the encoder's load while a minute renders (`nvidia-smi dmon -s u`, its `enc`) would tell it from the rest.
5. A profile of dead_stars' wires and of it_wakes' Earth without its words.
