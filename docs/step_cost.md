# What the field's step costs

The field's step and its cold compile, for those who change the step's text, its laws or its record. The
ledger's rules (a change's numbers replace **Now**, its before and after go into its commit), the machine's turn
and the cards are `docs/frame_cost.md`'s. Each **Now** is a table by scene: a row a scene with its last measure,
which the change that times that scene next replaces, a new scene a new row; older rows are in `git log -p`.

## The field's step

**Now.** RTX 3070 by its clock (`bench.mjs passes`), µs a frame; at 60 Hz is `--rate 60`, all of a body's pieces in one.

| The scene | µs a frame | Measured |
|---|---|---|
| The defaults, 24 000 particles, at 60 Hz | 313 | 27.12.2026 |
| The defaults at 200 000, at 60 Hz | 1 809 | 27.12.2026 |
| The step's two programs by the page's clock on an RTX A4000 (`step_pair.mjs same --rate 60 --draws 10`): the defaults at 24 000 and at 200 000; 200 000 in orbit | 1 040; 1 340; 1 210 | 28.12.2026 |
| A whole frame of the defaults at 200 000 there (`bench.mjs passes --rate 60 --readback 8`) | 1 905 to 1 946 | 28.12.2026 |
| All matter in orbit (Orbit Birth 1, Base Speed 0), at 60 Hz: 24 000; 200 000 | 249; 1 547 | 27.12.2026 |
| A disc of 24 000 in orbit (Orbit Birth 1, Base Speed 0), Collisions 0.6 | 146.1 with the census, two draws a frame; the means 3.1 | 13.12.2026 |
| The same at 200 000 | 859.8 | 13.12.2026 |
| The Accretion Ring | 46.6 to 47.3; at 200 000, 150.6 to 150.7 | 10.12.2026 |
| Expansion 1 and −1, 24 000, at 60 Hz, the camera moving with the growth | 2 461; 7 400 | 27.12.2026 |
| Orbital Force 40 with no flight, 24 000, at 60 Hz | 400 | 27.12.2026 |
| Spin 0.9, 24 000, at 60 Hz | 991 | 27.12.2026 |
| Spin 0.9 at 200 000, at 60 Hz | 8 947 | 27.12.2026 |
| The same without the images' light time by Kerr (`kerrImageTime` and `kerrTilt` of `light_time.ts` cut from the text) | 494 and 503; beside them 1 010 and 994 | 27.12.2026 |
| Spin 0.9, `step_pair.mjs same` by the page's clock | 3.7 ms a step; the defaults 3.5 | 13.12.2026 |
| Spin 0.9 with 128 orbiting stars at Trail 10: the step; the stars' lines (`orbits`, 2 targets), ns a stretch a target | 119.7; 10.05 to 10.46 | 13.12.2026, `91e49277` |
| The same at Spin 0, where that program does not draw | the step 113.0; the lines 8.25 to 8.59 ns | 13.12.2026 |
| Spin 0.9 with a flow of 6 000 drawn as strokes, edge on from 80 degrees: the step; the flows (2 targets) | 117.4 to 119.6; 1 125.9 to 1 130.0 | 13.12.2026, `46328aec` |
| The same at Spin 0, the Kerr path off | the step 115.6 to 122.4; the flows 1 070.1 to 1 082.7 | 13.12.2026 |
| Spin 0.98 at 24 000, stepped at 60 Hz frames; Frame Drag 5.2; Gravity 4 | 2 213; 3 044; 2 667 | 27.12.2026, `3dfc8953` |
| Spin 0.998 at Far Clock 0, 24 000, at 60 Hz | 990 | 27.12.2026 |
| Particles on Sheet 0.5, 24 000, at 60 Hz: one hole at rest; round Spin 0.9 | 387; 939 | 27.12.2026 |
| Companion Size 1, 24 000, at 60 Hz | 1 095 | 27.12.2026 |
| The same, a still pair (Orbit Speed 0) | 1 036 | 27.12.2026 |
| A moving close pair (Companion Size 1, Distance 2.2), 24 000, at 60 Hz | 2 879 | 27.12.2026 |
| A spinning close pair (Spin 0.9 and Own Spin 0.9), 24 000, at 60 Hz | 3 347 | 27.12.2026 |
| The moving close pair at 200 000 | 804.5 and 729.0 | 12.12.2026 |
| The spinning close pair at 200 000 | 1 688.3 and 1 547.3 | 12.12.2026 |
| A star system of 2, 5 and 16 bodies over the same scene with none, a whole frame waited for on an RTX A4000 (`node scripts/lab.mjs system --cost`), a fifth to a half of it the main thread's at 24 000 | the defaults +300, +500 and +1 700; at 200 000, +1 300, +2 100 and +5 600; 200 000 in orbit, +600, +1 400 and +5 000 | 26.12.2026 |

A step waited for, by the page's clock: on RTX 2.2 to 3.6 ms at the defaults and 1.6 to 2.2 with a second hole;
on the integrated card 2 to 4 ms at 24 000 and 13 to 17 at 200 000.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"numParticles":200000,"fieldOrbit":1,"fieldOrbitHeat":1,"baseSpeed":0}'
node scripts/step_pair.mjs same <the text before> --set '{}' --set '{"numParticles":200000}' --steps 120
```

A change that grows the record is timed against a control: the text before, with the new varying declared and
written 0 at the end of `main`, since `step_pair.mjs same` links both texts with this checkout's record (its
header gives the controls for numbers that join or leave `STEP_KEYS`). Its page's clock waits for each step, 14
to 36 ms at 200 000 particles, and reads a step's tens of microseconds within its spread: on RTX the control is
a build of it, timed by `bench.mjs passes`.

**What sets it.**
- **Round a spin the images' light time is half the step**: each image of each particle sums Kerr's camera leg and its
  tilt once a frame (`lightDelay`), 0.5 of 1.0 ms at Spin 0.9.
- **A row picked by a number the compiler is not told costs every particle.** The bodies' table read by a loop's own
  number (`b_row(k, ...)`) keeps the compiler from holding one hole's numbers in registers: with the second hole's text
  out of a lone hole's variant the step round Spin 0.9 takes half the time; at the defaults it reads within the scatter.
- **The record read and written, not the arithmetic.** The card's work is each particle's records (`FIELD_FLOATS`,
  `PICTURE_FLOATS`) read and written, so what a change adds to a record is what it costs the step; a law's arithmetic alone
  reads within the scatter (**The flight is a particle's own speed**, **A change of the flight pushes everything
  at once**, **Matter on the sheet takes the flight's push in its plane**). A test the whole field shares (the flight's push) asks the step's numbers before any
  particle's own.
- **Two programs cost what one did** (docs/render.md, "The step is two programs"): on an RTX A4000 they take 110 to 160 µs
  less than the one program that moved a particle and drew it at 200 000, and some 50 µs more at 24 000. The RTX 3070's rows
  dated before 28.12.2026 are that one program's.
- **The images' pull is worked out anew, not kept.** The picture's program needs the body's pull at the frame's end and its
  rate for the images' world line. Kept in the matter's record, with the line's speed, they are nine floats more a
  particle: 10 µs dearer at the defaults at 200 000 on an RTX A4000 (the middle half of the differences -20 to 10, the
  same text against itself -10 to 20) and 30 in orbit, the same bytes drawn. Worked out anew they also leave the
  matter's record with nothing a view alone reads.
- **A body plunging into a spin takes its pieces**: each a tenth (`FIELD_PIECE`) of its room, round a spin its
  distance from the horizon (`fieldRoom`), up to `FIELD_STEPS`, 128, a 60 Hz frame (docs/scene/step_motion.md). A group of
  the card's 32 threads waits for its deepest body. A piece's bound is a time, so its pieces go as the frame's
  length: the page's free frames hold a tenth of them and less, `--rate 60` all. Between two holes the step rides
  the whirl round a spinning hole whole (docs/scene/companion.md, "Where a hole spins the step keeps a body's speed
  beside space's own"). Without a spin and at the defaults nothing moves.
- **A lone spinning hole's turn bounds a piece by the distance** (docs/scene/step_motion.md, "A frame is cut in
  pieces"): a group pays 3.5 rounds a record a 60 Hz frame round Spin 0.9 and 4.3 round 0.998 on the model.
- **Matter held near a hole takes more pieces**: up to `FIELD_STEPS` a 60 Hz frame, each a tenth of its room
  (`FIELD_PIECE`). A disc born 0.2 to 3.0 radii out round Spin 0.9 takes 1.18 of the step at 24 000 and 1.66 at
  200 000.
- **A fall's last far time stepped along the tortoise radius**: a piece's own time bounded by the geometric mean
  of the distance and the room, its far time read off its pace's slope (`ownSpan`, `farSpan`). At Far Clock 0
  its path is a branch the compiler keeps.
- The step's clock at a piece's middle costs 1.08 of the step without it round Spin 0.9: Kerr's clock, a piece's
  longest arithmetic, taken twice more.
- **A piece turning with the stream**: where Orbital Force draws, each kick solves the drag and the turn together
  (`streamKick`) and the move is a helix (`streamMove`); 1.07 to 1.08 of the step under the stream at 200 000,
  nothing where it does not draw.
- **A moving pair's field**: the exact geodesic of the pair's metric with its shift, worked out twice where a
  piece closes (`pairClosed`), the pair placed where it stands at each round (`pairAt`). The default scene runs
  none of it.
- **A spinning pair's field**: each hole's Kerr space, lapse and turn of space, the space a 3 x 3 solved by cross
  products, worked twice where a piece closes and again for the clock. A pair without spin and one hole alone run
  none of it.
- **The gas** (Collisions or Pressure above 0) draws the field again as points into its map (the census), makes a
  pass over the map (the means), and reads four cells for each particle in orbit, eight with Pressure. The census
  draws points two pixels wide (a geometry shader of ANGLE's). With both at 0, or no matter in orbit (the
  defaults), the step makes one comparison a particle and no pass is drawn.
- **Ray Image's code holds every particle's registers**: both images, their light and the near camera's secant
  cost every particle some 0.4 ns at 200 000 whether it is imaged or not. The images' code is one call of
  `imageShift` in one loop of a count the compiler is not told.
- **The camera's leg is the images' arithmetic**: every particle the images take solves its images, each a secant
  from its neighbour's b, each step the sweep past the camera (`cameraLeg`, Gauss-Legendre's four points); the
  imaged lie all through the buffer, so nearly every group of the card's threads runs it.
- **A pass of its own over the field costs what the registers did**: points into a texture go through a geometry
  shader of ANGLE's, instanced lines cost more, and a transform feedback of every particle costs a second read of
  the records and the write, not the arithmetic. The images stay in the step.

## The step's cold compile

The step is among the programs the first frame waits for; the past's program (`docs/past_cost.md`), started beside it and
smaller, is waited for by a film alone. A program still compiling when its page is
closed, reloaded or left holds every tab of the browser till its compile ends (docs/render.md, "The page never
waits for a shader"), so the step's compile is the browser's wait whenever the page goes before it ends.

**Now.** Seconds of a cold compile, and `lab.mjs hlsl`'s counts.

| What is compiled | Seconds | Slots, temporaries | Measured |
|---|---|---|---|
| The step with every gate on, which no scene runs, `lab.mjs shaders` on the RTX 3070, its processor busy | 894.9 | | 27.12.2026 |
| Each variant's two programs (`docs/render.md`, "The step is two programs"), the matter's and the picture's, fxc's seconds alone (`lab.mjs hlsl`, those of one text moving fivefold with the machine's load): the defaults (0) | 1.5; 27.4 | 1 553, 33; 3 208, 74 | 28.12.2026 |
| the stream (64) | 3.7; 5.3 | 2 068, 49; 3 223, 74 | 28.12.2026 |
| a shape (16) | 2.6; 7.0 | 2 285, 33; 3 221, 75 | 28.12.2026 |
| a star system (32) | 4.9; 27.8 | 1 834, 47; 4 237, 101 | 28.12.2026 |
| the sheet (8) | 3.7; 58.6 | 2 009, 34; 4 490, 79 | 28.12.2026 |
| a spin (4) | 15.3; 27.3 | 2 220, 42; 4 267, 97 | 28.12.2026 |
| a growing space (2) | 2.4; 84.7 | 2 445, 40; 5 504, 105 | 28.12.2026 |
| a pair (1) | 22.4; 10.1 | 4 603, 114; 4 394, 83 | 28.12.2026 |
| a pair with a spin (5) | 32.9; 25.6 | 6 325, 127; 5 985, 111 | 28.12.2026 |
| The step among every program at once, `lab.mjs shaders` | 11 to 32, by its load | | the integrated card |
| A page to its first moving frame, headless, by a fresh profile; by the browser started again on it | 14.2 to 16.4; 1.8 to 2.6 | | the RTX 3070, 27.12.2026 |
| A film round a hole of Spin 0.98, the same | 26.5 to 34.1; 3.9 to 4.6 | | the RTX 3070, 27.12.2026 |

```
node scripts/step_pair.mjs compile <the text before> <this text> --rounds 3 [--together]
```

**Reading it.** The command is the measure: each round it times every text's cold compile in turn, which gives
the seconds. The machine's load moves one text's compile by half from round to round, so a difference counts only
where every round shows it; before counting one of a few seconds, run the pair again with a third text beside the
two (a copy with one line added) and count it only where both runs show it. Under other agents' load,
`--together` links the texts at the same moment, each in a context of its own, and reads the second's ratio to the
first, which holds while the seconds swing: the texts are apart when every round's ratio lies on one side of 1 by
more than the ratios' spread.

**What sets it.** The card's compiler (ANGLE's HLSL, then FXC) writes a function out again at each of its calls,
and a loop of a count it knows out again for each pass. Slots are counted offline, the same at every run, by
`node scripts/lab.mjs hlsl` (ANGLE's HLSL of the text, compiled by fxc with Chrome's own `d3dcompiler_47.dll`).
- **The compile goes as the cube of the slots.** fxc's seconds go as the slots to the power 2.85: the step of
  5 464 slots compiles in 4 s and the step of 21 830 in 214. No construct of the text sets them: a function cut
  out takes the seconds its slots' share of the cube says, wherever it stands (a nesting of loops one deeper, the
  `[loop]` ANGLE leaves off 43 of the 50 loops, the context it is called in: within a ninth). The optimizer is the
  cost: `/Od` compiles the step in a seventh of `/O1` to `/O3`, which take as long as each other.
- **Dead code is compiled too.** ANGLE writes a branch whose condition is a constant (a gate's number written as
  0.0 in the text) as a branch, and fxc folds it only after working through it: the step with the gates the
  defaults leave at 0 written as literals compiles to 7 403 slots in 37 s, where a text of 7 403 slots compiles in
  some 9. What a scene leaves off is taken out of the text before ANGLE reads it, or it is compiled.
- **The step is built per variant of its gates.** A gate's lines (`#if STEP_<GATE>` in the step's parts,
  `src/lib/step_gates.ts`) are taken out of the text before ANGLE reads it in the variant a scene's settings
  leave the gate off in, and the frame steps with the variant its settings want, or a compiled one holding it,
  while that one compiles (`docs/render.md`). Without a law's text fxc writes the live code otherwise (a `mad` for
  a multiply and an add), so a variant writes what the whole text writes to the card compiler's rounding:
  `step_pair.mjs same --within 1e-5 --nudge` holds it in every scene, with as few floats beyond 1e-5 of their scale
  as the whole text writes with each place and speed it is handed moved one unit in their last place, and fewer
  records (a quarter to a sixtieth of theirs, the same share over 1 200 steps as over 120).
- **The second hole goes out of a lone hole's variants** (`STEP_PAIR` off): its row of the bodies' table reads 0 there
  and the loops over the holes run once, a count the compiler is told, so all that asks for it is folded away: a
  seventh of the slots, a third of fxc's seconds.
- **The stream has a gate** (`STEP_STREAM`: Orbital Force, and the passes of a past that run under it alone), a tenth of
  the defaults' slots.
- **Matter that keeps no speed has a gate** (`STEP_DRIFT`, on at Inertia 0): its pieces and its past run backward, left in
  the text of every scene, took the step at 200 000 particles from 1.27 to 2.17 ms on the RTX 3070.
- **Matter in orbit has no gate**: its gas, its births and a torn star's take 466 slots, and a gate of theirs would have the first Accretion Ring, Gas Disc or Tidal Disruption of a browser wait for a
  variant's compile of 15 s and more where they open at once.
- **Kerr's law written out once.** A loop over the holes runs to `holes`, a count the compiler is not told, so it
  stays one loop: run to `k < 2`, it is written out twice, up to 2.6 times the compile.
- **Both images' retarded solve written out once**: one loop of `seenStroke` to a count the compiler is not told
  solves both images' ends, the second's handed to the stroke in `Stepped`; two calls of `retardedEnds` took the
  compile some 2.2 times as long.
- **The moving pair's pull written once.** `pairClosed` runs its two rounds to `holes`, a count the compiler is
  not told; run to `turn < 2`, the step compiled slower in every round.
- **A spinning pair's terms written once.** `pairSpun` and `pairSpunPace` work each hole out in loops to `two`, a
  count the compiler is not told: written out for each hole the step compiled some 1.15 times slower. Left as
  written: `pairSpunHeld` carries the space twice (its own Gamma and its rate), and the clock works each hole's
  Kerr terms out again.
- **A loop's values kept for a second loop stay live**: vectors kept from a first loop over the holes for a second
  hold registers through both, and the defaults, which run no pair, pay for them; each hole is worked out again in
  the second loop.
- **What the step works out of the frame's numbers alone is a step number.** fxc keeps a value of uniforms alone
  (a product, a compare, a shellPace's `PHOTON_SPHERE + lift`) in a register through the loop, and a value worked
  out both before the loop and after it from the same numbers through the loop too. Such a value is a step number
  worked out in `fillStepNumbers` (`s_holeScale`, `s_holeHalf`, `s_holeHorizon`), and a flag rides in a value the
  loop holds already (the sign of `pushed`); `lab.mjs hlsl --loops` reads the components live into the loop.
- **`streamKick` is written out at its three calls**: a piece turning with the stream takes some 1.15 of the
  compile.
- **The step in parts.** A struct a loop returns doubled the compile and was dropped; a struct a loop is handed
  costs some 0.5 s, 7%.
- **The flight's push is worked out once**, in `main` for every loop; written in each loop it lengthened the
  compile by 6 to 24%. The sheet's fall keeps its three loops: folded into one loop of passes it counted more
  slots and compiled slower.
