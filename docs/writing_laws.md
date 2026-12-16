# Writing a law

Habits for writing a law of `pnpm test` (`scripts/laws/`); `scripts/laws.mjs`'s header gives a law's shape and its
run. Read it when writing or changing a law.

- A number read off a module before its law is written (a knob's end, a share to quote) comes from the module
  bundled as the laws bundle it, with the esbuild Vite carries: `node_modules/.pnpm/esbuild@*/node_modules/
  esbuild/bin/esbuild src/lib/<module>.ts --bundle --format=esm --outfile=scratch/<a folder of its own>/m.mjs`,
  then imported by a script there. Node's own type stripping stops at the modules' imports, which name no
  extension.
- The main thread's arithmetic is called in doubles (a Float64Array handed where the scene hands the
  staging's floats, as placeNewborn in scripts/laws/birth.mjs): the card's floats are read only for what the card
  itself is handed, where a record's 32-bit place is a frame's time for a body near rest.
- A body stepped against a path followed directly is read at the time it has flown (frames times step), not
  at the time asked, or the gap is the step count's rounding (scripts/laws/kerr_matter.mjs).
- A placing held against a model reads the model against itself first, two seeds, at the length it uses.
- A step that a path followed directly will not meet, the same at every fineness of the pieces, is read against
  the step's own law followed directly before the step is blamed. A pair's geodesic is followed with its
  dt / dtau carried (pairMotionTimed of pair_metric.ts): pairMotion takes its root anew from the velocity by
  its own clock, which beside a moving hole and in an ergosphere has two.
- A law of counts on the step's model reads several seeds of its draws (stepModel's `seed`), their counts
  added bin by bin, its bar the noise of those sums: at one seed a gap about the bar holds or breaks by the
  draw, and any change of the step's arithmetic redraws it. A broken count law is read so on both texts
  before the change is blamed, and its widest bins named.
- A law ends at its first number out: a bar read off its cases before it is written is printed over all of them
  by a log run once and taken out.
- The laws call the scene's functions from JavaScript, where tsc does not look: after a change to a
  signature a law calls, grep scripts/laws/ for its name and run this before the rebase is done.
- A paper a law is held to is read with curl, the web-fetch agent being refused arxiv.org and iopscience:
  `curl -s -A "Mozilla/5.0" https://export.arxiv.org/abs/<id>`, and `https://arxiv.org/html/<id>v<n>` for
  the text, into a folder of their own.
- A law stands alone, and a case of a law over cases: it runs in any process of the run, after any other
  law or none. What a law before it worked out reaches it only through a function that works it out again
  when it is missing (a table kept in the subject's closure, made on its first read), and its random draws
  come from a stream it begins itself (drawsFrom in scripts/laws/merger.mjs).
- What takes over a tenth of a second is worked out inside a law, on its first read, never while the subject
  enters its laws: every process of a run, and every run of one law by its words, enters them all (`later` in
  scripts/mirrors/rows.mjs).
- A law's cases are read as its subject enters it, before the subject's declarations below the law: a list of
  scenes declared after it throws there (DRAGGED_FALL in scripts/laws/birth.mjs). A case of a law with a join hands
  back what Node's structured clone carries: numbers, arrays, typed arrays, plain objects, never a function.
- A law that runs many spans of a past fixes its span on the scene it was written for (fastestOver in
  scripts/laws/flight.mjs), so a change of the past leaves the law's length alone.
- A run that prints nothing is still entering its subjects, which no minute's line names: `node scripts/laws.mjs
  "no such law"` times the entering alone; one far over a few seconds hangs in a subject, before any law.
- The run's end names the laws that took longest and the longest case. One that joins them is looked at before
  it lands: a law over scenes is entered over cases, its seeds or its bodies split over cases with a join where
  it adds them (OLDER_PARTS and passedSeed in scripts/laws/birth.mjs), and a scene far slower a particle's step than the
  rest has a cost of its own to find. No case over a minute of a quiet machine: a full run ends after its
  longest case.
- A change's numbers before and after are its laws run by their words in the main checkout and in the change's
  worktree, one run a phrase, their lines compared with the seconds and the slowest list left out: a law's
  lines are the same bytes where the change moved none of its numbers.
