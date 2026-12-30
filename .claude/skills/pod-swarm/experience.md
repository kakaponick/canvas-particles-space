# What the pods have taught

A lesson is due here when a pod cost you time or money and the next agent would pay for it again: a message that names
the wrong cause, a time or a price a plan can use, an order of work that saves a run. It goes into the task's commit,
under its part below, as what is seen, what it is and what to do. A lesson that changed is rewritten where it stands,
and one a tool has taken over is deleted. For a pod's habit this file is the place "beside the tool" that the friction
log's rule names; what a tool still lacks is an entry of that log (`friction.md` of the `space-scene` skill), and how a
command is called stands in `node scripts/pod.mjs --help`.

## What to raise, and what it costs

- **A landing** is cents: an RTX 3070 at $0.13 an hour (Runpod), raised with `--hours 1 --rate 0.6 --budget 1 --cpus 14`, runs
  the build, the mirrors and every law; `node scripts/land.mjs log` tells their seconds.
- **The yes is asked by hours and dollars, after a dry run**: a yes asked for one card at its usual price (RTX 3070, $0.13)
  found none in 15 minutes and had to be asked again for the A4000 that stood free at $0.25. `up shared --hours 1 --rate 0.4
  --budget 1 --dry` rents nothing and prints the cards in stock with their prices: name in the question the dearest rate you
  would take, not a card.
- **A long film**: the minutes and the price of a strong card and of cheap ones stand in the header of
  `scripts/pod_film.mjs`. Where a globe or words on an automatic plate fill it,
  its parts go side by side on one pod, in half the time of one alone. Any other goes whole by one `space.mjs render`, a glow in it or
  not, a minute of 1080p in 14 s on an RTX A4000.
- **Pods of one card seldom have one driver**: of three RTX A4000 raised by one plan each had its own (595.91.07, 595.112.07,
  595.112.13), and all three drew 3 000 frames of four films to the byte. So for a film without cuts on several pods
  ask `up` for one model (`--card A4000`). Where their drivers differ, first send some 20 s without cuts to the same pods by
  `pod_film.mjs` with `--at-once 1`, and go on if it is joined: it joins nothing where two cards differ by a byte at a seam,
  which a long film would tell only once all is drawn. Two runs held against each other stay on one pod (`docs/checks.md`,
  "The shared pods").
- **Vast.ai bills the network**: from $0.001 to $0.04 a gigabyte either way, by the host, where the card is $0.05 to $0.20 an hour. `up` compares
  offers with 3 GB down and 1 GB up reckoned in; a job that fetches or brings back tens of gigabytes names it in the plan's dollars.
- **A pod of Vast.ai is ready in about two minutes** (108 s, 47 s more until it is warm), its image among them, at some $0.07 to $0.10 an hour; a machine
  dropped on the way costs a cent or less.
- **A Runpod volume does not fit these pods**: a network volume attaches to Secure pods alone, and a global one, which the
  API takes for a community pod too, silenced both community RTX 3070 it was tried on: the pod is `RUNNING` and billed, and
  the host's log, read for one of them, repeats `failed to mount volumes: not available on this machine`. On Secure it is
  read cold at 100 to 143 MB/s and keeps no execute bit.

## When a job fails, or what it draws looks wrong

- **A picture that "cannot be read (Failed to fetch)"**, though it is there: the pod's disk is full (`pod.mjs
  status` tells what is free, and under 5 GB a command's output says so, before it or after it). Remove your raw downloads
  and old frames there. `up --again` brings the same disk back: a larger one is a new `up` with `--disk 100`, the
  dispatcher's to raise, so a delegate asks for it in its report. What a job writes for itself alone goes to
  `/dev/shm`, the pod's memory, where that is over 24 GB, and is removed as the job ends.
- **`WebGL 2 is not available` or `context loss` from one still of a call to its last**: the still before the first of
  them held the card too long (a globe in 4K at `fine` 6), and the browser closed the page's drawing. The heavy one goes
  in a call of its own, smaller or less fine. A page of your own that loses its first context some 2.5 s after the start
  is not too heavy: the header of `scripts/lab.mjs` says how it waits.
- **A bench beside other threads' jobs on a shared pod tells nothing**: one build's composite read 105 to 455 us on an A40 whose
  card three jobs shared. Read the change by `lab.mjs hlsl` first, and bench on a pod with nobody else on it.
- **Variants that all come out the same** were perhaps never drawn: put beside them one that must change the picture, a
  whole layer taken out. Where that one looks the same too, another build was drawn: drop the results, and draw again
  with `SPACE_DIST=dist` after the build.
- **`OpenEncodeSessionEx failed: unsupported device`** on a card that has an encoder: the host withholds it. Keep the pod:
  ffmpeg encodes on its processors, 98 % of the finest contrast kept and no time lost, since a render waits for the
  drawing. Raise the next one with `--encoder`.
- **A command with a path of the pod's own (`/tmp/...`, `/w/...`) that did nothing**: Git Bash made it a Windows path on
  its way, as the line `ended with` shows. Such a path goes inside quotes, `-- bash -c 'rm -f /tmp/x'`, or in a script.
- **"Permission denied" on a git object as several commands go at once**: two uploads wrote it in the same instant, and that
  job never ran. Start them 2 to 3 s apart (`sleep 3;` before the second), or send the one again.
- **A comparison with "before" shows changes that are not yours**: `$SPACE_BASE` and `--base-page` are the commit where the branch left
  master, older than the commit a delegate was told to start from. Take that text by `git archive <commit>`, its
  `public/` and `films/` left out (150 MB).
- **Stills of a flight over clouds that take minutes each**: a still at second 6 paints the globe of every frame before it. Give the place by
  `earthTime` and take the still at second 0.05: five series that ran 8 to 12 minutes came in under one.
- **A still that comes back in a second, the same as before**: the pod handed over the kept one. `SPACE_FRESH=1` before a command here
  does not reach the pod; send it inside, `pod.mjs run -- env SPACE_FRESH=1 node ...`.

- **A part of `pod_film.mjs` that failed with no word of its own**: a `pod.mjs wait` with no job named ran beside it from the same
  checkout and took the part's files. The part is drawn again, a minute or two lost: beside a running `pod_film.mjs` name the jobs
  `wait` is to hear.

- **Pages that never load as several jobs start browsers at once**: too many for the pod's processors. Seven at once on
  7 processors failed, four ran; send no more than about half the processors' number, the rest after them.
- **A sweep of reference cases that dies on one of them** loses the rest: give each case a time limit of its own inside the
  script, and write its line as it ends.

- **`no card is free` minute after minute though `--dry` lists cards**: on Runpod the list leaves `--cpus` out, and a host with that many
  processors to a card may not be there. Ask for fewer (`--cpus 6` found one in a minute where 14 had found none in 20), and
  leave `--card` out unless a bench needs it.
- **`no shared pod is up and answers` from `land.mjs` though your pod is up**: it takes a pod named `landing` or `shared` alone,
  whatever `SPACE_POD` says. Raise your own under the name `landing` where it is to land too.

## How to spend fewer minutes
- **Jobs that draw take turns at a pod's one card**: a check cut in parts gains nothing on one pod. Laws and builds do go side by side.

- **A tree behind master draws slower**: `git rebase master` before its drawings go to a pod. One without `PAST_SEEN` in
  `src/lib/field_feedback.ts` carries the field of a film round a spin through its past six times as long (18 s before
  the first frame at Spin 0.98, now 3), in every still, preview and part of a render. Timed on the RTX 3070 here, by
  Vulkan as a pod draws; the shaders were ready there in under a second, so a pod's wait is the past's, not a compile.
- **Variants of one shader are one job**, a script that edits, builds and draws them in turn, with `SPACE_DIST=dist` set
  inside it: 40 seconds each for a still in 4K, their crops pasted into one picture. A call for each lays out the tree
  and starts a browser anew.
- **A build of another tree goes to the pod's `/tmp`**, its `node_modules` a link to yours: `git archive "$SPACE_BASE" | tar x -C
  /tmp/base` lays out the tree the branch left. What a job writes in `scratch/` comes back whole, a `dist` of some 700 files.
- **The whole `pnpm test` takes 12 minutes** on 14 processors with nothing kept, two laws that wait 7 to 8 of them: it goes
  first, the rest beside it. `up` prints `<n> kept runs of the laws` as a new pod is
  handed them: with no such line, that is its price.
- **A pod left idle past its minutes may be gone for good**: `up <pod> --again` found no card in its quarter of an hour, and
  the commands that waited for it ended with `no pod <name>`, nothing run. Short checks go to `SPACE_POD=shared` meanwhile.
