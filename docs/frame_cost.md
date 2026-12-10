# What a frame costs the graphics card

The numbers a change to the per-frame path is measured against: what each pass of a frame takes on the card,
by `node scripts/bench.mjs passes` (its header says how to read it). A change that makes a pass cheaper or
dearer puts its own row here, with the commit, the card and the command, so the next one has a before. Base
Speed in a row from before 09.12.2026 is in scene units a frame (docs/scene.md, "The flight is a particle's
own speed": 1.5 then is 0.044 c).

## The particles in 3D (2026-11-29)

The audit of the field's path in 3D, commit `0471677` against `9a04521`: a stroke's quad narrowed to its
light's reach (`STROKE_REACH`), a stroke drawn as a strip of four vertices instead of six, the step's numbers
sent four to a vec4. NVIDIA GeForce RTX 3070, Chrome on ANGLE's D3D11, the default scene (3D on); microseconds
a frame, before → after, the range of two runs of each build.

| Scene | The strokes' stamp | The field's step | Frames a second |
|---|---|---|---|
| The defaults, 24 000 particles, 1920×1080 | 23.9–24.1 → 19.8–20.3 (−17%) | 31.7–31.8 → 28.1–28.2 (−11%) | within noise |
| 200 000 particles, 1920×1080 | 188.8–189.9 → 143.6–145.0 (−24%) | 111.1–111.5 → 106.9 (−4%) | 1381 → 1505 (+9%) |
| 200 000 particles, strokes as long as a 60 Hz frame's, 2828×1591 | 270.3–274.0 → 233.8–234.0 (−14%) | 117.6–118.9 → 113.9–115.6 (−3%) | not counted |

The commands, with `<before>` and `<after>` the two builds' `dist` folders, each named twice so that what
repeats shows:

```
node scripts/bench.mjs passes <before> <after> <before> <after>
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{"numParticles":200000}'
node scripts/bench.mjs passes <before> <after> <before> <after> --ratio 2 --set '{"numParticles":200000,"baseSpeed":1.32}'
```

`node scripts/bench.mjs page <before> <after> --runs 3 --set '{"numParticles":200000}'` gave "VERDICT apart:
dist is 9% faster over 6 runs of each (0.70-0.74, 0.65-0.68 ms/frame main thread)", 1336–1401 against
1459–1518 frames a second.

The passes that change left as they were, at 1920×1080: the ring's light 15.7 us with 24 000 particles and
67 us with 200 000, the composite about 370 us. 3D costs what the flat mode does (200 000 particles: the
step 112 against 138 us, the stamp 193 against 191), and under a 60 Hz cap at 2828×1591 the front layers cost
the stamp's second target (244 against 206 us) and the fade's (about 12 us more).

## Constants that stay constants (2026-12-05)

Nineteen numbers became knobs at master `39f6124`; six more were tried and taken back, since as uniforms
they made the composite pass dearer in a scene that draws none of their effects. NVIDIA GeForce RTX 3070,
Chrome on ANGLE's D3D11, the default scene at 1920×1080; microseconds a frame of the composite pass, single
runs of `node scripts/bench.mjs passes <dist>` for each build in turn, the control being master's code built
in the same worktree.

| The build | The composite, each run | Median |
|---|---|---|
| The control | 2010.5, 1976.7, 1946.4 (a first, cold run 2451.4) | 1977 |
| All 25 as uniforms | 2274.2, 2202.0, 2236.9, 2312.0, 2245.7 | 2246 (+14%) |
| The same without the neutron star's, the planet's and the ring's | 2108.7, 2175.2, 2035.8, 2238.2 | 2142 |
| The control beside that run | 2297.2, 1957.1, 2049.7, 2746.1 | 2173 |
| The nineteen kept, as committed | 2220.7, 2104.7, 2213.7, 2072.1 (one run read 0.0) | 2159 |
| The control beside that run | 2222.3, 2180.2, 2155.3, 2021.8, 2136.4 | 2155 |

What stays a constant in `src/lib/composite_bodies.ts` and `composite_sky.ts`, each with a comment that says
so: the power of the planet's air toward its rim (2.5), the power of the ring's Doppler factor (3), and the square of a
star's brightness, the hottest loop of the pass. The star's power did not account for the cost by itself in
any of three forms (a pow, a pow behind a test of the uniform, a blend of multiplies); the cause below the
driver was not found. The nineteen kept (the cosmic web's and the plasma's shares, the blast's dust, the
sheet's ghost and field circle, the camera's sway and lean, the cursor's spring, the orbiting stars' light,
the beams' fade) are numbers of gated blocks and of the main thread.

The readings of that day stand several times above this file's earlier ones (the composite about 370 us on
2026-11-29), on the control as on the new build, and single runs of one build differed by a tenth and more.
Whether other work shared the card that day or a pass has grown since was not looked into: they compare
builds of one series, not days.

## The finish pass (2026-12-06)

The bloom's last pass became the finish pass, which grades too, and the frame it reads became a half-float
texture (`docs/scene.md`, "The finish"). A frame that neither blooms nor is graded draws what it drew: the
composite program's text is the same. NVIDIA GeForce RTX 3070, Chrome on ANGLE's D3D11, the default scene
with Bloom 3 at 1920×1080, `node scripts/bench.mjs passes <dist> --set '{"bloom":3}'`, the control being
master `379a8af`; microseconds a frame.

| The build | The composite | The bloom's levels | The last pass |
|---|---|---|---|
| The control, one run | 1885.8 | 1014.6 | 456.4 |
| The finish pass, one run | 1719.0 | 684.5 | 457.7 |
| The finish pass, a run the card was busy in | 2083.8 | 2550.0 | 541.2 |

Single runs, which tell no build from the other: the series of five was not taken, since after these the
bench's browser no longer started on the card (friction.md, "The pass bench lost the card's clock"). The
next change to the finish pass takes the series first, and a run with a grade alone
(`--set '{"gradeSaturation":0.5}'`), which was not timed.

## The gas of matter in orbit (2026-12-06)

Collisions and Pressure (`fieldCollisions`, `fieldPressure`), on master `d95dc0d`: with either above 0 a
frame draws the particles once more, as points into the gas's map (the census), a pass over the map (the
means), and the step reads four cells of it for each particle in orbit, eight with Pressure. With both at 0
the step does one comparison a particle and no pass is drawn.

The card's own clock could not be read for it: of `node scripts/bench.mjs passes <dist>` on each build in
turn one run read (master's step 397.8 us at 666 frames a second, a card other worktrees were drawing on)
and every other gave no timer or 0.0 for every pass (friction.md, "The pass bench lost the card's clock").
So the step of the two builds was timed side by side in one context of the worktree's dev page instead, by
the page's clock: each build's step shader as its tree writes it, the same 200 000 records and numbers, flat,
batches of 60 steps taken in turn and each waited for (`gl.finish` and a read of the buffer). NVIDIA GeForce
RTX 3070, Chrome on ANGLE's D3D11, beside the other worktrees' browsers, so the microseconds are a busy
card's and only the two columns of a row compare.

| 200 000 particles, a step | Master's step | This change's |
|---|---|---|
| The flight (the default scene's matter), gas off | 5350 (4860–5932) | 5125 (4803–5485) |
| The same, taken again after the rows below | 6612 (5235–9145) | 6403 (5275–9202) |
| All of it in orbit, gas off | 6527 (4988–8628) | 5777 (5033–10 367) |
| All of it in orbit, Collisions 2: the census, the means and the step | | 12 980 (12 063–17 947) |
| All of it in orbit, Collisions 2 and Pressure 0.1 | | 16 133 (11 252–18 885) |

Medians of ten batches, their least and most in brackets. With the gas off the two builds' steps lie within
each other's ranges. With all the field a gas the census, the means and the step together take 2.2 times
the step alone, 2.8 times with Pressure. Not taken: `bench.mjs passes` on a quiet card, for the census and
the means as passes of their own and the step's microseconds at 24 000 particles; the next change to the
gas takes it first.

## The review of the magnetic field, Field Lines, Ray Image and the gas (2026-12-06)

A review of that code for what it costs a frame, on master `ed71ada`. No pass's time on the card was read
for it: the bench's browser drew on the machine's integrated card, whose clock answers no query (every pass
0.0; friction.md, "The pass bench read 0.0 for every pass"). What is below was counted or timed without that
clock. The step's arithmetic that changed was timed on 10.12.2026 on the RTX 3070, back in the machine
(`node scripts/bench.mjs passes <ed71ada> <c5acb01b> <ed71ada> <c5acb01b> --set
'{"numParticles":200000,"fieldOrbit":1,"fieldOrbitHeat":1,"baseSpeed":0}'`, a disc in orbit, 1920x1080, other
agents at work beside it): the step's pass read 177.0 and 129.2 µs a frame before the review and 131.8 and
170.5 after, each build one quiet run and one in which the card was busy; the ring's deposit 66.7 to 66.9 in
all four. So the review cost the step nothing the card's clock tells.

What a frame draws, counted:

| The thing | Before | After |
|---|---|---|
| Field Lines, 4 feet of 12 lines | 96 draws, 24 672 instances (each half of a line drew the whole row and threw half away) | 4 draws, 12 336 instances |
| Drag Rings, 6 rings of 6 arcs | 36 draws | 6 draws |
| A flow's particle | 72 vertices through the flow's path and the holes' rays | 48 (a quad's four corners by six indices) |
| The gas with Collisions above 0 and nothing in orbit | the census: every record read once more | no pass |
| The gas's means at Pressure 0 | 256 x 128 texels, nine cells read for each | 128 x 128, one cell each |
| Field Lines' rows while the hole grows on the screen | laid again every frame (the winding was in pixels) | laid once |

The orbiting stars' step on the main thread, microseconds a frame for 128 stars (Node 24, the best of seven
turns of 2000 frames each, the two texts in turn; the stars' places and rows the same bits after 600 frames):

| The stars | Before | After |
|---|---|---|
| No spin | 55.9 | 41.8 |
| A spinning hole | 81.2 | 59.7 |
| A spinning hole, Far Clock 1 | 191.1 | 132.2 |
| A second hole, a spin, Far Clock 0.5 | 222.4 | 120.7 |
| 64 stars run backwards, no horizon, a second hole | 63.6 | 32.1 |

Ray Image's table, 20.6 ms of sums once a page, left the task that makes the renderer for the wait in which
the driver compiles. Its solver at a ten-thousandth of its precision took 18.5 ms and moved 24 of the
table's 4096 half floats, and stayed as it was.

In the step's shader, with no number: matter in the disc's body leaves `magnetise` before any root (the
field holds only what stands above Field Height); Orbit Heat is two logarithms and a power of two where it
was three powers and a logarithm, worked out for the nearer hole alone; the well's light and its shift come
of one climb, with no power at Redshift 1, nor for Speed Glow at 1; a stroke off the picture is dropped
before its light is worked out; the gas's plane is laid out once a frame, not in each of a loop's eight
pieces. Previews of eight lab films on both builds: five the same bytes (field lines, jets of a gas, the ray
image, the stars' orbits, the sheet's marks), and the three whose arithmetic changed apart by 1 level of 255
at most (Orbit Heat), 4 (the traced disc's heat) and a mean of 0.09 (Pressure, whose particles a rounding
moves).

### The step's cold compile

The step's program took 7.2 to 8.5 s to compile cold before the magnetic field, the ray image and the gas
(`e68b81d`) and 18.4 to 21.8 s after them (`6986c75`), on the integrated card; the composite, 20 to 27 s
there, still decides when the first frame comes. Parts of the text cut out, the least of three compiles
each, on a machine busy enough that one text read 22 to 49 s:

| The step's text | Seconds |
|---|---|
| Whole | 36.6 |
| A loop of one piece (`FIELD_STEPS` 1) | 16.2 |
| No `stroke` | 11.5 |
| No ray image | 20.4 |
| No gas | 22.3 |
| No `magnetise` | 31.9 |
| One piece, no magnetic field, gas or ray image | 4.3 |

So the time goes on the loops' eight pieces and on `stroke`, each with what the three laws put into it.
Loops the compiler cannot unroll (a bound that reads a uniform) did not shorten it: 36.6 to 40.0 s of the
processor against 38.1 to 46.5 s whole, inside one text's spread, so the text was left as it is. What would
shorten it was not found.

## The step in parts (2026-12-08)

The step's text cut into parts (`src/lib/step_*.ts`), then what a loop found taken out of the shader's
globals: `main` hands a loop a `Stepped` to fill and hands it on to `rebirth` or to `stroke`, the gas a
frame found goes to the loop as a `Gas`, and a law of light is handed the shift it adds to. The step is to
write what it wrote, and does (`node scripts/step_pair.mjs same <master's text>`, a scene to every loop
and both modes): the same bytes as master's text in twelve scenes, 615 648 000 floats over 1 166 steps,
before nature's constants took their names in the step (`48b927d`), and with them in all twelve: ten
before the browser was closed to agents, 507 936 000 floats over 962 steps, and the two left on 08.12.2026
at 19:52 MSK, a flat blast in shrinking space and a torn star's debris, 63 888 000 floats over 121 steps
and 66 000 000 over 125 (`node scripts/step_pair.mjs same <the text of 7b8d564> --dist <the build of
e80a0e8>`, the two scenes of G4; the landed step's text is master's still, but for `RIDE_GLSL`'s row).
There a step of the landed text took 0.962 and 1.000 of the other's, 2.1 to 2.6 ms at 24 000 particles.

The numbers below were taken on 2026-12-07 and 2026-12-08, before the operator's word that no subagent
drives a browser, but for the last session of the compile, taken once that word was lifted. The card was
the machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), beside up to ten other agents' builds.
`node scripts/bench.mjs passes` read 0.0 for every pass there (friction.md, "The pass bench read 0.0 for
every pass"), so the step's time there is the page's clock's; the card's clock read the step's pass once
the RTX 3070 was back, at the end of this section.

The step by the page's clock instead, both texts run in turn on the page's own records and each step
waited for; milliseconds a step, the median of 200 steps and their least and most:

| 200 000 particles | The cut's text | The loops handed a `Stepped` | The second of the first |
|---|---|---|---|
| The flight in 3D (the defaults) | 21.3 (15.6–70.9) | 21.5 (16.2–93.8) | 1.009 |
| All of it in orbit, Orbit Heat 1 | 24.3 (17.5–86.8) | 25.4 (16.7–98.3) | 1.045 |
| The flight, flat | 16.0 (12.3–79.5) | 16.25 (12.3–74.0) | 1.016 |
| The same three with the cut's build as the page | 21.8, 17.05, 16.9 | 22.4, 16.75, 17.5 | 1.028, 0.982, 1.036 |

At 24 000 particles the twelve scenes gave 0.918 to 1.080 of the cut's text, their median 0.984, at 2.2 to
4.3 ms a step. One text's steps spread far wider than the two texts stand apart (16 to 94 ms round a
median of 21), so the step's pass is told no dearer and no cheaper. These runs were of the texts before
`48b927d`, which changed no struct.

The step's cold compile, seconds, each text compiled in a context of its own with a line no cache had
seen, the texts in turn and each round starting with another (`node scripts/step_pair.mjs compile`); the
least and the most of a session's rounds and their median:

| The session | The cut's text | The loops return a `Stepped` | The loops are handed one | Handed took longer in |
|---|---|---|---|---|
| 4 rounds | 9.2–10.7 (9.9) | 21.8–24.1 (23.0) | | |
| 2 rounds, six texts in turn | 11.5–11.6 (11.5) | 22.6–29.7 (26.1) | 11.6–16.3 (13.9) | 2 of 2 |
| 4 rounds, five texts | 7.6–14.5 (8.2) | | 9.7–25.8 (16.0) | 4 of 4 |
| 6 rounds, four texts | 7.2–10.9 (8.5) | 16.4–22.8 (20.6) | 8.3–11.0 (9.0) | 4 of 6 |
| 6 rounds, two texts | 7.2–19.4 (14.3) | | 14.5–17.8 (16.4) | 4 of 6 |
| 6 rounds, three texts, the busiest machine | 9.7–27.5 (15.3) | 18.7–32.7 (23.1) | 12.0–19.7 (15.6) | 3 of 6 |
| 10 rounds, two texts, the landed one (`e80a0e8`), 08.12 at 19:52 MSK | 6.4–12.5 (7.0) | | 6.7–24.9 (7.6) | 8 of 10 |

- **A struct a loop returns doubles the compile.** That text took longer than the cut's in 17 of the 18
  rounds they shared and longer than the handed one in all 14. Why was not looked for. It was dropped.
- **A struct a loop is handed costs the compile half a second at most.** Its range overlaps the cut's in
  every session and its median is the larger in each, by 0.3 to 7.8 s. The last session, ten rounds of the
  landed text (`node scripts/step_pair.mjs compile <the text of c62055e> <the text of e80a0e8> --rounds
  10`) on the quietest machine yet, read 7.6 against 7.0 s and longer in 8 rounds of 10; its eight quiet
  rounds (from the third) stood -0.9 to +1.4 s apart, the median +0.4. No session shows it in every
  round, which is when CLAUDE.md counts a difference of the compile; yet the handed text took longer in
  25 rounds of 34, which chance gives about one time in a hundred. So read it as a cost of some 0.5 s, 7%
  of the step's compile, held under 1.5 s by the quiet rounds. It was kept: the composite, 20 to 27 s
  cold on this card, still decides when the first frame comes.
- **What moved nothing**: the stroke's shift as a global again beside the handed struct (8.0–11.9 s, median
  10.3, where the handed text read 9.0), and `stroke` taking plain values instead of the struct (12.0–17.2
  s, median 14.0, where it read 16.0).

The step's pass by the card's clock, on 10.12.2026, the RTX 3070 back in the machine (Chrome on ANGLE's
D3D11, 1920x1080, a fresh profile each run, other agents at work beside it): the cut's build (`c62055e`),
the last before the structs (`5f6d5c2`, nature's constants named in the step) and the landed one
(`e80a0e8`), in turn twice, then the landed one and the cut's twice more in the other order. Microseconds a
frame of the step's pass, in the order run:

| Scene | The cut's | Before the structs | The structs |
|---|---|---|---|
| A disc in orbit: 200 000 particles, Orbit Heat 1, Base Speed 0 | 131.6, 206.2†, 114.3, 130.9 | 129.3, 206.1† | 231.0†, 203.6†, 123.2, 122.3 |
| The defaults, 24 000 particles | 44.2, 105.0†, 34.5, 45.5 | 39.9, 90.8† | 101.7†, 102.7†, 32.8, 77.4† |

† A run the machine was busy in: from the landed build's first run of the first turn every build read
about twice its time, as `bench.mjs`'s header warns, and a run of the second turn at the defaults again.

- **The structs cost the step's pass nothing the card's clock tells.** In orbit the landed text read 122.3
  and 123.2 µs on a quiet card, inside the cut's 114.3 to 131.6, and 203.6 against the cut's 206.2 and
  its parent's 206.1 in the busy turn; at the defaults 32.8 against 34.5 to 45.5. So the step is its
  record read and written here too, and G4 is closed.

```
node scripts/bench.mjs passes <c62055e> <5f6d5c2> <e80a0e8> <c62055e> <5f6d5c2> <e80a0e8> --seconds 5 --set '{"numParticles":200000,"fieldOrbit":1,"fieldOrbitHeat":1,"baseSpeed":0}' --set '{}'
node scripts/bench.mjs passes <e80a0e8> <c62055e> <e80a0e8> <c62055e> --seconds 5 --set '<the same two>'
```

## Names for the packed uniforms (2026-12-08)

The renderer's packed uniforms became rows of a table (`src/lib/uniform_rows.ts`): a row gives each
component a name, a `#define` the driver's preprocessor puts back before it compiles. Two checks that need
no browser say the card is handed what it was. With the names put back to letters every shader source reads
line for line as master's, but for ten lines of five sources where a vector put together from several
uniforms is written out part by part (`node scripts/shader_hash.mjs --dump` of both). And a scene makes the
same calls in the same order on both: `node scripts/gl_calls.mjs`, 16 scenes, 44 442 calls, 15 600 uniforms
sent, 2 237 draws.

The bench's browser draws on the integrated card (AMD Radeon(TM) Graphics, ANGLE on D3D11), whose clock
answers no query: `bench.mjs passes` read 0.0 for every pass. The composite's pass was timed by reading
back instead (the friction log, "The composite's pass timed on a card whose clock answers nothing"): the
default scene at 1920×1080, microseconds a draw of the composite. The first two days' rounds took a run of
one build to a turn of the machine, the builds in turn, other agents' jobs on the card between the turns.

| The day and the builds | The control, each run | The names, each run |
|---|---|---|
| 07.12: the cut on `a0d9314` against it with the rows of the composite, the sheet and the sides, two commits short of the change | 2761.1, 3649.5, 3506.9, 3002.9, 3483.9 | 2868.6, 2950.8, 2852.0, 2970.2 |
| 08.12: master `910dc62` against the finished change on it | 2906.5, 2538.8 | 5291.3, 4634.2 |
| 08.12, 19:43 MSK: `e80a0e8` against `31ca65b`, the commit before the names and the names, in one turn | 2848.2, 2551.8, 2647.5, 3148.8 | 2631.4, 2596.3, 2523.6, 2571.6 |

The first day's four rounds read the names inside the control's spread (2852 to 2970 against 2761 to 3650).
The second day's two read them 1.82 times the control's, both times, each build in a turn of its own. The
composite's text was the same on both days, and what the second build added is the other programs' rows,
which send what they sent.

The third row settles it: both builds named four times in one turn, `node scripts/bench.mjs passes <e80a0e8>
<31ca65b> <e80a0e8> <31ca65b> <e80a0e8> <31ca65b> <e80a0e8> <31ca65b> --readback 8`, so no other agent's
job stood between a control and its changed build. The names read 2524 to 2631, median 2584, inside the
control's 2552 to 3149, median 2748, and below the run before them in three rounds of four: the composite's
pass is no slower with its uniforms named. The 1.82 of the second day was a job that shared the card in
its turns. The card was the same integrated one (`--readback`: one pixel read back, the composite drawn
eight times, read again, by the page's clock), 34 to 44 frames a second while it read back.

## A planet's and a neutron star's mass (2026-12-08)

E11 of the physics plan: the field pulled, and its light shifted, by a planet's own mass (`s_holeMass`, a
number more of the step's, so `u_step` holds 33 vec4 where it held 32), and a neutron star's face bent by its
own gravity through Ray Image's table (`neutronSeen`, ten reads of the table for each pixel of the star,
behind the star's gate). Taken on 08.12.2026 on the machine's integrated card (AMD Radeon(TM) Graphics,
ANGLE on D3D11), whose clock answers no query, with other agents' jobs on the card between the turns and
the operator's screen playing another agent's film on it throughout.

The step, by the page's clock (`node scripts/step_pair.mjs same <control> --dist <this build>`). Master's
own text reads every number after `holeMass` one place off from the page's, so the control is this
step's text with `s_holeMass` written as `1.0` wherever a law reads it: master's arithmetic on the new
layout. Milliseconds a step, the median of some 120 steps and their least and most:

| The scene | This text | The control | Of the control's | What the two wrote |
|---|---|---|---|---|
| The defaults, 24 000 particles | 2.80 (2.0–22.0) | 2.90 (2.0–1074.5) | 0.966 | the same 66 000 000 floats over 125 steps |
| 200 000 particles | 13.3 (12.0–89.8) | 13.1 (11.5–30.9) | 1.015 | the same 532 400 000 over 121 |
| 200 000 in orbit, Orbit Heat 1 | 12.1 (11.5–17.0) | 12.3 (11.4–18.4) | 0.984 | the same 536 800 000 over 122 |
| 200 000, a planet of half the mass, Inertia 1 | 12.6 (11.2–22.0) | 12.7 (11.7–23.4) | 0.992 | other bytes, as the mass gives: 68 016 909 floats of 541 200 000 |

The composite, by reading back: microseconds a draw at 1920×1080, the composite drawn eight times between
two reads of a pixel, each draw carrying an eighth of the second read's wait, the builds in turn within
one turn of the machine (`node scripts/bench.mjs passes --readback 8`, its scenes as two `--set`; the runs
were taken with this package's own form of that mode, which landed beside master's and gave way to it).

| The scene, the control against this build | The control, each run | This build, each run |
|---|---|---|
| The defaults: `7688f0d`, before the package's first commit (`4c78236`) | 2466.6, 2419.6, 2488.7, 3384.4, 2690.3 (median 2488.7) | 2565.3, 2486.7, 3309.5, 3457.0, 2504.9 (median 2565.3) |
| Neutron Star 1, Star Surface 1.4: Surface Bend 0 against 1, this build both | 2569.8, 2558.9, 2565.8, 2561.4, 2819.6 (median 2565.8) | 2913.9, 2574.8, 2601.0, 2572.8, 2587.3 (median 2587.3) |

- **The step of the default scene stays within the control's spread**: 0.966 to 1.015 of the control's time
  in the four scenes, each text's steps spread far wider than the two stand apart.
- **The composite of the default scene stays within the control's spread** (2487 to 3457 against 2420 to
  3384), its median 1.03 times the control's: in two of the three pairs where neither run was busy this
  build read 3 and 4% more, in the third 7% less. Five rounds do not tell a cost of the star's code, which
  the default scene never runs, from the card's noise.
- **The star's bent face adds 11 to 35 microseconds** to the composite in the three pairs where neither run
  was busy (16, 35 and 11; the medians 21.5 apart, 0.8%): a star 121 pixels in radius at the default Black
  Hole Size, some 46 000 pixels, half a nanosecond a pixel for its ten reads of the table.

## The lens's sweep with no arcsine of the card (2026-12-08)

B9 took the card's `asin` and `sin` out of the Ray Traced lens's roots (`traceRoots` in
`composite_lens.ts`): `kerrAtan` of one half angle's tangent and three series, `kerrSin` and `kerrCos`, in
place of one `asin` and four `sin`. The sweep runs for every pixel outside the shadow under the default lens
(Ray Traced, no spin), so the composite's pass was timed before and after in one turn: master `466b9de`
against the change on it, the default scene at 1920×1080, microseconds a draw of the composite by reading
back over 8 draws, on the integrated card (AMD Radeon(TM) Graphics, ANGLE on D3D11), 36 to 43 frames a
second while it read back; 08.12, 20:05 to 20:11 MSK, the lab film of the change playing on the operator's
screen on the same card throughout.

| The builds | Before, each run | After, each run |
|---|---|---|
| `466b9de` against B9 on it, named in turn three times | 2473.4, 2554.5, 2682.6 (median 2554.5) | 2564.3, 2599.9, 2611.8 (median 2599.9) |

The change reads inside the control's spread (2564 to 2612 against 2473 to 2683), its median 1.8% above
the control's, where the control's own rounds lie 8% apart: three rounds of each tell no cost of the
change from the card's other work. The command, run with this branch's copy of the readback before
master's `--readback 8` landed, which times the same draw the same way:

```
node scripts/bench.mjs passes <before> <after> <before> <after> <before> <after> --readback 8
```

## Light and matter at one radius on the sheet (2026-12-08)

B5: the sheet's measure (`5f6d5c2`) finds the place of the sheet in the medium (`mediumRadius`,
`sheetRadius`) at each vertex of the sheet while Light Front is on and at each vertex of the photons, and a
photon's trail went from 16 pieces to 32 (`PHOTON_PIECES`), twice the photons' quads. The default scene in
3D at 1920×1080 with the sheet, Light Front and 2048 photons on their default trail of 2 radii. The card
was the integrated one (AMD Radeon, ANGLE on D3D11), whose clock read 0.0 for every pass in a run with
nothing read back, so both passes were timed by reading back: a draw alone between two reads of a pixel,
then eight more before a third, the first wait taken from the second. Microseconds a frame, the builds in
turn, two turns of the machine:

| The builds | The sheet | The photons (quads) |
|---|---|---|
| `e765635`, before the measure | 417.6, 310.6 | 112.7, 69.0 (32 768) |
| `466b9de`, the measure, 16 pieces | 260.3, 329.8; 293.7, 384.7 | 47.3, 76.0; 56.0, 89.8 (32 768) |
| 32 pieces: on `466b9de`; this commit | 259.9, 223.1; 272.4, 325.4 | 124.6, 99.9; 125.9, 147.2 (65 536) |

- **The measure costs nothing the card tells.** One build's runs spread over 100 µs, wider than the builds
  stand apart: the sheet 311 to 418 before it, 260 to 385 after, and 223 to 325 in builds whose sheet is
  the same text as the one after.
- **32 pieces cost the photons about 50 µs a frame here**, and only while Photons is on: 100 to 147
  against 47 to 113 with 16, medians 125.3 and 72.5, the 32 dearer in all four pairs taken in one turn
  (1.3 to 2.6 times).

The commands, with `<set>` the scene below; the first turn was read by this commit's procedure before its
`--readback-passes` joined master's `--readback`:

```
node scripts/bench.mjs passes <e765635> <466b9de> <32 on 466b9de> <e765635> <466b9de> <32 on 466b9de> --readback 8 --readback-passes sheet,photons --set <set>
node scripts/bench.mjs passes <466b9de> <this> <466b9de> <this> --readback 8 --readback-passes sheet,photons --set <set>
<set>: '{"gridSheet":0.35,"gridFront":1,"gridFrontX":-10,"gridFrontY":1.5,"gridFrontRun":14,"gridFrontPhotons":1}'
```

## One engine (2026-12-08)

G1 took the flat step away: with 3D off the field is stepped by `stepSpace` and seen by the camera at rest,
and the composite reads the sky on its sphere in both. The card was the machine's integrated one (AMD
Radeon, Chrome on ANGLE's D3D11), where `bench.mjs passes` reads 0.0 for the step, beside other agents'
builds. Master's text was run on the new layout of `u_step`: its block given the new text's, and the six
numbers that left defined from what the page still hands (friction.md, "A step's text whose numbers moved a
place").

| What | Master's text | One engine |
|---|---|---|
| The step, the defaults (3D), ms a step by the page's clock, median of 120 (least–most) | 2.5 (1.9–766) | 2.5 (1.8–6.7), the same bytes |
| The step, 3D off with matter in orbit | 2.5 (2.0–908) | 2.5 (1.8–5.5), other bytes, as the law is |
| The step's cold compile, five rounds of each in turn | 7.5–8.9 s, median 8.0 | 4.2–5.2 s, median 4.4: faster in every round |
| The composite, the defaults, µs a frame by reading back, five runs over two turns | 2383–2710, median 2552 | 2417–2698, median 2553 |
| The composite, 3D off with matter in orbit | 2364–2510, median 2491 | 2441–2691, median 2533 |

With 3D off the front layers now draw, as they do in 3D (the stamp and the fade write their second target),
and the sky is the sphere's: the composite's median there is 42 µs (1.7%) dearer, inside one build's spread
of 150 to 250 µs.

```
node scripts/step_pair.mjs same <master's text on the new layout> --dist <this build> --steps 120
node scripts/step_pair.mjs same <the same, for 3D off> --dist <this build> --steps 120 --set '{"threeD":false,"fieldOrbit":0.5}'
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 5
node scripts/bench.mjs passes <master> <this> <master> <this> --readback 8 --set '{}' --set '{"threeD":false,"fieldOrbit":0.5}'
```

## The step's integrator (2026-12-08)

E3 made a piece of the step a half kick, the move and a half kick, with the pull where a move ended serving
the next piece too (each round of the loop works it out once, and a round after the last piece only closes
it: a frame of one piece now works the pull out twice), tests every move and the flight's slide against the
horizons along its length, and writes one float more a particle, the time a step's last piece took past its
bound (`rushed`, 23 floats a record where there were 22). The card was the machine's integrated one (AMD
Radeon, Chrome on ANGLE's D3D11), where `bench.mjs passes` reads 0.0 for the step. Master's text was run on
the new record: `v_rushed` declared and written 0 (friction.md, "A step whose record grew a float").

| The step, ms a step by the page's clock, median of about 125 (least–most) | Master's text | E3 | E3 of master |
|---|---|---|---|
| The defaults, 24 000 particles | 2.6 (2.0–556) | 2.6 (2.0–207) | 1.000 |
| Nature's three (Inertia 1, Orbital Force 0, Gravity Reach 200), 24 000 | 2.4 (1.8–10.3) | 2.2 (1.8–5.5) | 0.917 |
| All of it in orbit, 24 000 | 2.55 (1.9–4.6) | 2.6 (1.9–4.6) | 1.020 |
| The defaults, 200 000 particles | 16.6 (13.5–23.2) | 16.3 (12.9–22.2) | 0.982 |
| Nature's three, 200 000 | 17.0 (13.0–29.0) | 16.4 (12.7–112) | 0.965 |
| All of it in orbit, 200 000 | 14.2 (12.7–22.7) | 14.0 (12.5–110) | 0.986 |
| The step's cold compile, four rounds of each in turn | 5.0–5.4 s, median 5.1 | 4.8–5.7 s, median 5.3 | within each other's ranges |

So the second pull a piece, the horizons' test and the float more cost the pass nothing the page's clock
can tell, as the step's arithmetic has not before: the record read and written is its work.

```
node scripts/step_pair.mjs same <master's text with v_rushed> --dist <this build> --set '{}' --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --set '{"fieldOrbit":1}'
node scripts/step_pair.mjs same <the same> --dist <this build> --set '{"numParticles":200000}' --set '{"numParticles":200000,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --set '{"numParticles":200000,"fieldOrbit":1}'
node scripts/step_pair.mjs compile <master's text with v_rushed> <this text> --rounds 4
```

## The step's pieces in its own time (2026-12-08)

E3b bounds a piece of `stepSpace` in the particle's own time (the far camera's piece times the pace of its
clock, Far Clock) and lets a frame take `FIELD_STEPS` pieces for each 60 Hz frame it is long, 48 at
frameScale 6, by a loop whose bound the shader works out from `s_frameScale` where it was the constant 8;
`stepSheet` tests each move against the well's bottom (`horizonMet`). The card was the machine's integrated
one (AMD Radeon, Chrome on ANGLE's D3D11), where `bench.mjs passes` reads 0.0 for the step, with the
operator's screen drawing four scenes of the lab film on it throughout. Master's text (`d9c474b`) has the
same record and numbers and ran as it is.

| The step, ms a step by the page's clock, median (least–most) | Master's text | E3b | E3b of master |
|---|---|---|---|
| The defaults, 24 000 particles, 134 steps | 2.3 (1.9–10.9) | 2.3 (1.9–15.1), the same bytes | 1.000 |
| Nature's three, 24 000, at the page's pace, 126 steps | 2.3 (1.9–4.5) | 2.3 (1.9–4.5) | 1.000 |
| Nature's three, 24 000, frameScale 6 (a cap of 10), 404 steps | 2.4 (1.8–11.6) | 2.4 (1.6–30.5) | 1.000 |
| The defaults, 200 000 particles, 120 steps | 13.2 (12.4–21.7) | 13.2 (12.2–25.7), the same bytes | 1.000 |
| Nature's three, 200 000, at the page's pace, 121 steps | 15.3 (12.5–35.9) | 15.0 (12.8–38.6) | 0.980 |
| Nature's three, 200 000, frameScale 6, 403 steps | 17.9 (12.6–44.1) | 17.8 (13.0–45.3) | 0.994 |
| The step's cold compile, five rounds of each in turn | 5.5–9.9 s, median 7.7 | 8.8–9.6 s, median 9.0 | within each other's ranges; E3b slower in 4 rounds of 5 |

So a frame of up to 48 pieces, which every wavefront that holds one particle near the hole runs to its
end, costs the pass nothing the page's clock tells, at 24 000 particles or 200 000: the record read and
written is still its work. The compile's rounds spread by 4.4 s for master's text and 0.8 s for this one,
whose median stands 1.3 s higher; a loop bound the compiler cannot read did not shorten the compile
before either ("The step's cold compile" above).

```
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{}' --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --steps 120
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":10}' --steps 400
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{"numParticles":200000}' --set '{"numParticles":200000,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --steps 120
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{"numParticles":200000,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":10}' --steps 400
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 5
```

## A neutron star's surface as physics gives it (2026-12-08)

The star's face is a black body at the heat its dipole lets out (Greenstein and Hartke), climbed out of its
gravity, shifted by its turn and darkened toward its limb: one `blackBodyLight` (three `exp`) and the heat's
fourth root a pixel, where it ran the veins' and the plasma's noise, which stayed as knobs off by default
until they left the engine (below, "The neutron star's show leaves the engine").
Behind its gate in the composite (`u_neutron > 0`) that code cost the default scene, which draws no star, so
the star went into a variant of the composite of its own, as the traced disc had (`#define NEUTRON_STAR`,
`VARIANT_SOURCES` in `particle_renderer.ts`), started by `prepare`. Taken on 08.12.2026 on the machine's
integrated card (AMD Radeon(TM) Graphics, ANGLE on D3D11), whose clock answers no query, with other agents'
jobs on the card between the turns: the composite by reading back, microseconds a draw at 1920×1080, the
control (`e3c54a6`, master) and the build named in turn within one turn of the machine.

| The scene | The control, each run | This build, each run |
|---|---|---|
| The defaults, the star in the composite behind its gate (`4a8ac13`), seven pairs | 2455.1, 2555.7, 2590.2, 2749.4, 2524.6, 2575.8, 2510.4 (median 2555.7) | 2461.7, 2576.3, 2742.3, 2844.5, 2812.6, 2617.1, 2580.8 (median 2617.1) |
| The defaults, the star a variant of its own, four pairs | 2577.1, 2631.1, 2486.1, 2579.3 (median 2578.2) | 2580.7, 2316.8, 2536.4, 2501.3 (median 2518.9) |
| A star as large as the frame, the star in the composite, three pairs | 3250.9, 3321.6, 3297.7 (median 3297.7) | 2776.2, 2705.2, 2767.0 (median 2767.0) |
| A star as large as the frame, the star a variant, four pairs | 3338.7, 3244.3, 3262.1, 3407.5 (median 3300.4) | 2397.2, 2507.1, 2526.9, 2493.7 (median 2500.4) |

- **Behind its gate the star's face cost the default scene 61 microseconds a draw** (the medians, 2.4%),
  dearer in all seven pairs: under D3D11 the one pixel shader holds the whole function, gate or none.
- **As a variant it costs the default scene nothing the card tells**: two pairs either way, the median 59
  under the control's, within its spread (2486 to 2631).
- **The star itself is 800 microseconds a draw cheaper** (the medians, 24%), with Black Hole Size 31 and
  Star Surface 1.6, the ring off: the veins' and the plasma's noise is gone from every pixel of the
  face, and the face's own law costs less than the noise did.
- **The variant's cold compile**: 22.1 and 22.5 s for the composite with the star, 27.5 and 27.1 s with
  the traced disc beside it, against 15.7 s for the composite and 25.9 s for the traced disc's
  (`node scripts/lab.mjs shaders`, twice). `prepare` starts all three a few seconds after the page is up;
  a film's render waits for the ones its frames need.

```
node scripts/bench.mjs passes <control> <this build> <control> <this build> <control> <this build> <control> <this build> --readback 8 --set '{"neutronStar":0}' --set '{"neutronStar":1,"neutronSurface":1.6,"blackHoleSize":31,"ringEnabled":false}'
```

## The flight is a particle's own speed (2026-12-09)

E2 took the flight's slide out of `stepSpace` and made the flight a speed of each particle's own: a vec3
more in each kick (`flow`), the clock away from every hole's reach (one inverse square root a round while
Far Clock is above 0), and with Doppler above 0 the shift of the flight at Inertia 0, which the slide never
had. The card was the machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), where `bench.mjs
passes` reads 0.0 for the step, with the operator's screen drawing two scenes of the lab film on it
throughout. Master's text (`6ac56f2`) has the same record and numbers and ran as it is, on the records
this build's step wrote.

| The step, ms a step by the page's clock, median (least–most) | Master's text | E2 | E2 of master |
|---|---|---|---|
| The defaults, 24 000 particles, 127 steps | 3.0 (2.0–23.0) | 3.0 (2.3–7.6) | 1.000 |
| Nature's three (Inertia 1, Orbital Force 0, Gravity Reach 200), 24 000, 123 steps | 2.9 (2.2–9.3) | 2.9 (2.1–7.1) | 1.000 |
| Nature's three, 24 000, frameScale 6 (a cap of 10), 404 steps | 4.9 (1.7–27.1) | 4.9 (1.9–251) | 1.000 |
| The defaults, 200 000 particles, 120 steps | 15.15 (12.9–20.7) | 15.1 (13.0–21.6) | 0.997 |
| Nature's three, 200 000, 122 steps | 23.3 (16.6–57.1) | 23.45 (15.2–47.5) | 1.006 |
| The step's cold compile, five rounds of each in turn | 9.0–10.2 s, median 10.1 | 6.8–9.3 s, median 7.6 | within each other's ranges; E2 faster in all 5 rounds |

So the flight in every kick, the clock and the flight's Doppler shift cost the pass nothing the page's
clock tells: the record read and written is still its work.

```
node scripts/step_pair.mjs same <master's text> --set '{"numParticles":24000}' --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --set '{"numParticles":200000}'
node scripts/step_pair.mjs same <master's text> --set '{"numParticles":200000,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --steps 120
node scripts/step_pair.mjs same <master's text> --set '{"gravityInertia":1,"orbitalStrength":0,"gravityReach":200,"frameRateCap":10}' --steps 400
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 5
```

## The neutron star's show leaves the engine (2026-12-09)

Q4 of `docs/physics_plan.md`, answered for the star on 09.12.2026: its veins and their noise, the plasma's
flow, the lit rim and the glow left the composite's `NEUTRON_STAR` variants. `neutronStar` lost the loop of
six layers of value noise (`neutronVeins`), the glow's and the rim's arithmetic, three packed uniforms
(`u_neutronVeins`, `u_neutronPlasma`, `u_neutronFlow`), three plain ones, two components of `u_neutron`
and one of `u_neutronFace`: a pixel of the star runs the face's law alone, and one past its rim returns after its distance. The noise of
three numbers the nebula reads (`valueNoise33`) moved to the sky's noise as it was, so a scene with no star
runs the same text in another order. Taken on 09.12.2026 on the machine's integrated card (AMD Radeon(TM)
Graphics, ANGLE on D3D11), whose clock answers no query, with other agents' jobs on the card between the
turns: the composite by reading back, microseconds a draw at 1920×1080, master (`8e464de`) and this build
named in turn within one turn of the machine.

| The scene | Master, each run | This build, each run |
|---|---|---|
| The defaults, no star, four pairs | 2433.8, 2306.4, 2247.8, 2312.6 (median 2309.5) | 2420.7, 2284.9, 2304.1, 2369.5 (median 2336.8) |
| A star as large as the frame, four pairs | 2273.4, 2314.9, 2332.3, 2309.7 (median 2312.3) | 2241.5, 2201.0, 2238.8, 2352.0 (median 2240.2) |

- **The star's pass is 72 microseconds a draw cheaper** (the medians, 3.1%), cheaper in three pairs of four,
  with Black Hole Size 31 and Star Surface 1.6, the ring off. Master's star drew none of the show either,
  its lights being 0: what is gone is the code the one pixel shader held behind their gates.
- **The default scene did not move**: two pairs either way, the medians 27 apart within either build's
  spread (2248 to 2434).
- **The cold compile** moved with the card's load more than with the change: the composite, whose text is
  the same, took 9.0 to 21.8 s over these runs. Read against the TRACED_DISC variant of the same run, whose
  text did not change and which the driver compiles beside the star's, the star's variant went from a
  median 0.856 of it to 0.796 and the variant with both from 1.055 to 1.004, every run of this build below
  every run of master but the star's in run 6: some 1.5 s of a 25 s compile.

| `lab.mjs shaders`, s | Build | Composite | TRACED_DISC | NEUTRON_STAR | Both | Star / disc | Both / disc |
|---|---|---|---|---|---|---|---|
| Run 1 | master | not read | 25.1 | 21.6 | 26.6 | 0.861 | 1.060 |
| Run 2 | master | 14.7 | 25.7 | 22.1 | 27.0 | 0.860 | 1.051 |
| Run 3 | this build | 21.2 | 29.9 | 23.2 | 30.9 | 0.776 | 1.033 |
| Run 4 | this build | 19.1 | 25.6 | 20.4 | 25.6 | 0.797 | 1.000 |
| Run 5 | master | 16.9 | 28.3 | 24.1 | 29.5 | 0.852 | 1.042 |
| Run 6 | this build | 21.8 | 24.1 | 20.5 | 24.3 | 0.851 | 1.008 |
| Run 7 | master | 14.6 | 22.0 | 18.4 | 23.7 | 0.836 | 1.077 |
| Run 8 | this build | 9.0 | 18.5 | 14.7 | 18.0 | 0.795 | 0.973 |

```
node scripts/bench.mjs passes <master> <this build> <master> <this build> <master> <this build> <master> <this build> --readback 8 --set '{"neutronStar":0}' --set '{"neutronStar":1,"neutronSurface":1.6,"blackHoleSize":31,"ringEnabled":false}'
node scripts/lab.mjs shaders   # in a worktree of master and in this one, runs 5 to 8 in turn

## The field's three at nature's values (2026-12-09)

E1 moved the defaults of Inertia, Orbital Force and Gravity Reach from 0, 40 and 5 to 1, 0 and 200. At
Inertia 1 a frame of the flight is taken in up to `FIELD_STEPS` pieces for each 60 Hz frame, where at 0 it
was one, and the pull reaches the whole field. One text of the step (this build's) ran both scenes, each
from a fresh page, on the machine's integrated card (AMD Radeon, Chrome on ANGLE's D3D11), where `bench.mjs
passes` reads 0.0 for the step; the operator's screen drew two scenes of the lab film on it throughout. A
step is the page's own, by the page's clock, the median over the run (least–most).

| The step, ms a step | Inertia 0, Orbital Force 40, Gravity Reach 5 | The new defaults (1, 0, 200) |
|---|---|---|
| 24 000 particles, 60 Hz, 1 503 and 1 509 steps (25 s of the scene) | 2.1 (1.6–9.3) | 2.0 (1.6–5.0) |
| 200 000 particles, 60 Hz, 1 500 steps each | 12.9 (11.6–24.1) | 12.6 (11.6–50.4) |
| 24 000 particles, frameScale 6 (a cap of 10), 402 and 403 steps (40 s) | 2.1 (1.7–3.7) | 1.9 (1.5–3.6) |
| 24 000 and 200 000, the first 125 to 131 steps (2 s) | 2.4 and 12.4 | 2.3 and 12.4 |

So the new defaults cost the step nothing the page's clock tells: few particles stand near enough the hole
for their frame to be cut into many pieces (0 to 202 within 2 r_s at 24 000, `measure()`), and the record
read and written is still the pass's work. E2's row above read 23.3 ms at 200 000 for these three over 122 steps,
beside 15.15 at the old ones; what made that run dearer was not found.

```
node scripts/step_hash.mjs --text
node scripts/step_pair.mjs same <this text> --steps 1500 --set '{"frameRateCap":60,"gravityInertia":0,"orbitalStrength":40,"gravityReach":5}' --set '{"frameRateCap":60,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}' --set '{"frameRateCap":60,"numParticles":200000,"gravityInertia":0,"orbitalStrength":40,"gravityReach":5}' --set '{"frameRateCap":60,"numParticles":200000,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}'
node scripts/step_pair.mjs same <this text> --steps 400 --set '{"frameRateCap":10,"gravityInertia":0,"orbitalStrength":40,"gravityReach":5}' --set '{"frameRateCap":10,"gravityInertia":1,"orbitalStrength":0,"gravityReach":200}'
```

## The field is born as the stream (2026-12-09)

Nothing a frame: the field's newborn are carried through their past (`settle` in `field_feedback.ts`, docs/
scene.md "The field is born as the stream") only when they go up, the page's first field, a restart, a
field that grows or is turned on. What it costs then, on the integrated card (AMD Radeon Graphics, Chrome on
ANGLE's D3D11), the built page at 1920x1080, each time from the call to a read of the field's records, which
waits for the card; the read alone took 3 to 6 ms at 24 000 particles and 24 to 42 at 200 000:

| What goes up | Steps of its past | Milliseconds |
|---|---|---|
| The whole field at the defaults, 24 000 particles (the opening replayed: the field made anew and settled), five times | 459 | 146 to 164 |
| The same at 200 000 particles | 459 | 1 208 to 1 448 |
| 500 newborn, a frame that grows the field from 24 000, six times | 459 | 21 to 27 in four, 6 in the last two (not traced), against 5 to 6 for a frame that grows nothing |

So a step of the past costs the card 0.32 ms at 24 000 particles and 2.7 at 200 000, frameScale 6, and a
growth's step of 500 newborn some 35 us, mostly the draw's own: 459 draws with transform feedback a frame
while a slider adds particles. The span grows with the field's longest fall: 750 steps at Black Hole Size 3,
1 194 at 1, 1 688 at 1 and Gravity 0.5 (the stand-in's `frame.fieldSettle`), and past `SETTLE_MOST`, 2 000
steps, nothing is settled.

On the RTX 3070, on 10.12.2026, master (`696304c`) then carried its past in draws of many steps ("The past
in draws of many steps" below), so these are a later past's numbers: `node scripts/measure.mjs <dist> --born
--set '<the scene, "frameRateCap":60>' --settle 1 --frames 0 --wait 60`, the page's whole wait from the call:

| What goes up | Steps still to run when first asked | The page waits | Main thread busy |
|---|---|---|---|
| The defaults, 24 000 particles | 210 | 0.13 s | 0.03 s |
| The defaults, 200 000 | 341 | 0.39 s | 0.19 s |
| Size 44, Depth 0, 24 000 | 3 989 | 0.23 s | 0.03 s |
| Size 44, Depth 0, 200 000 | 4 250 | 0.84 s | 0.12 s |

In the corner a step of the past took the card 0.053 ms at 24 000 particles and 0.18 ms at 200 000, where
the integrated card took 0.11 and 0.58 on the same command (the later table below), and the page drew 150
frames a second meanwhile.

The times came from throwaway lines run in the page through `window.space` (a read of `measure()`, then
`opening.replay()`, `opening.skip()` and `measure()` again; `set({ numParticles })` and one frame), not a
script of the repository.

## The stylized lens leaves the engine (2026-12-09)

Q4 of `docs/physics_plan.md`: the traced lens is the one lens. The composite lost `stylizedLens` and its
branch in the lens, which every pixel of a lensed frame passed only with Ray Traced off, and eight plain
uniforms (`u_falloff`, `u_falloffPivot`, `u_lensCore`, `u_maxBend`, `u_lensReach`, `u_lensBubble`,
`u_twistLimit`, `u_swirl`) with their sends: `node scripts/gl_calls.mjs` gives each of its 14 scenes 8 calls
fewer than master's tree, the same draws and sources. Taken on 09.12.2026 on the machine's integrated card
(AMD Radeon(TM) Graphics, ANGLE on D3D11), whose clock answers no query, the operator's screen stopped: the
composite by reading back, microseconds a draw at 1920×1080, master (`272f480`) and this build named in
turn within one turn of the machine.

| The scene | Master, each run | This build, each run |
|---|---|---|
| The defaults, four pairs | 2565.9, 2603.0, 2668.3, 2503.1 (median 2584.5) | 2684.4, 2582.2, 2554.3, 2500.1 (median 2568.3) |

- **The default scene did not move by what the card tells**: this build cheaper in three pairs of four and
  dearer in the first by 118, the medians 16 apart within either build's spread (2500 to 2684). Under
  D3D11 the one pixel shader held the stylized branch beside the traced one, gate or none; what it cost
  is under this card's noise.
- **The cold compile** is not read: every variant of the composite holds the lens, so none stands
  unchanged to read the others against, and the step's program, whose text did not change, compiled in
  10.8 to 32.2 s over the four runs. Two runs of each text in turn, `lab.mjs shaders` in a worktree of
  master and in this one:

| `lab.mjs shaders`, s | Build | Composite | TRACED_DISC | NEUTRON_STAR | Both | field.step |
|---|---|---|---|---|---|---|
| Run 1 | master | 27.9 | 38.7 | 30.1 | 38.9 | 22.1 |
| Run 2 | this build | 32.6 | 37.7 | 32.3 | 38.7 | 24.3 |
| Run 3 | master | 37.5 | 45.9 | 41.4 | 46.2 | 32.2 |
| Run 4 | this build | 13.1 | 25.0 | 22.4 | 25.6 | 10.8 |

```
node scripts/bench.mjs passes <master> <this build> <master> <this build> <master> <this build> <master> <this build> --readback 8
node scripts/lab.mjs shaders   # in a worktree of master and in this one, in turn
```

## No past is cut (2026-12-09)

Nothing a frame, as before: the newborn's past runs only when they go up. It now runs whole however long
(docs/scene.md, "The field is born as the stream"), the page carrying it a slice a frame in frames with no
time in them that show nothing (`scene.settle`), and a film before its first frame. What it costs, on the
integrated card (AMD Radeon Graphics, Chrome on ANGLE's D3D11, headless), the built page at 1920x1080, from
the field made anew to `readout().past` at 0 (`node scripts/measure.mjs --born`, which asks ten times a
second and prints the line). The main thread's busy time is Chrome's own count over that stretch
(`Performance.getMetrics`: every task of the page's, its own frames, which headless Chrome draws at no
display's pace, and the script's asks among them), scripts its share in JavaScript:

| Scene | Particles | Steps of the past | The page waits | Main thread busy, of it scripts | The page's frames a second meanwhile | The card a step |
|---|---|---|---|---|---|---|
| The defaults | 24 000 | 459 | 0.14 s (1.25 in another run) | 0.08 s, 0.02 s | too short to count | 0.3 ms |
| The defaults | 200 000 | 459 | 3.2 s (11.2) | 1.77 s, 0.41 s | 152 to 158 | 7.1 ms |
| Size 44, Depth 0 | 24 000 | 4 488 | 1.71 s (1.82) | 0.67 s, 0.13 s | 168 to 178 | 0.38 to 0.41 ms |
| Size 44, Depth 0 | 200 000 | 4 488 | 12.1, 13.3 and 29.3 s | 3.3 to 12.1 s, 0.8 to 2.7 s | 58 to 180 | 2.7 to 6.5 ms |
| The same at Pull Falloff 3 | 24 000 | 27 950 | 10.2 s | 3.36 s, 0.79 s | 164 to 180 | 0.37 ms |
| The same at Pull Falloff 3 | 200 000 | 27 950 | 219 s | 107 s, 24.3 s | 110 to 176 | 7.8 ms |
| The same at Pull Falloff 4 | 24 000 | 174 094 | 81.9 s | 32.4 s, 7.31 s | 130 to 180 | 0.47 ms |

The past is the card's work: a step of it costs what a frame's step does, 0.32 ms at 24 000 and 2.7 at
200 000 when one call handed all of them ("The field is born as the stream" above). The slices, two at
most on the card, keep it busy: the fastest runs took what one call took at 200 000, and a fifth to a half
more at 24 000, where a slice waits a frame for the card. What else draws on the card moves these numbers,
at 200 000 most: the operator's screen showed a live scene all along (this task's corner, then another
agent's), which the machine's turn does not hold, and the same past at 200 000 took 2.7 to 7.8 ms a step
over the afternoon. The main thread hands over a step's draws and waits for nothing; its busy time is
mostly the page's own frames, drawn throughout, scripts at most 42 us a step of the past. At Pull Falloff 4
and 200 000 the corner's 174 094 steps come to 8 to 23 minutes by those 2.7 to 7.8 ms (not run), and the
farthest corner of the knobs' ranges (Size 60, Depth 0, Field Depth 50 000, Pull Falloff 4, Gravity 0.5, a
planet of Planet Mass 0.01) to 150 557 805 steps: some 20 hours at 24 000 and 5 days at 200 000 on this
card, the page live through all of it.

A film's first frame waits for the same past, in slices too (`carryPast` in `film_render.ts`), so the page
that plays or renders it stays live, and its share there is the page's above, the same steps. A still by
`space.mjs still <film> <out> 0`, the turn's wait taken out, took 6.9 s at the defaults, 9.4 s at 24 000 in
the corner and 42 to 101 s at 200 000, and a still half a second in 22 and 37 s at 24 000: each call starts a
browser of its own whose cold compile moves by tens of seconds with the machine's load, so these say little
of the past's own cost. The same frame half a second in, where the settled field is drawn, rendered twice:
the same bytes at 24 000 (`ce4b54c5`) and at 200 000 (`be271d4c`), its past having come in as many slices as
each render's card took.

```
node scripts/measure.mjs --born --set '{"blackHoleSize":44,"blackHoleDepth":0,"frameRateCap":60}' --settle 60 --frames 120 --every 60 --from 2
node scripts/measure.mjs --born --set '{"blackHoleSize":44,"blackHoleDepth":0,"numParticles":200000,"frameRateCap":60}' --settle 60 --frames 120 --every 60 --from 2
node scripts/measure.mjs --born --set '{"blackHoleSize":44,"blackHoleDepth":0,"gravityFalloff":4,"frameRateCap":60}' --settle 60 --frames 600 --every 120 --from 2
node .claude/skills/space-scene/scripts/space.mjs still <a film of {"settings":{"blackHoleSize":44,"blackHoleDepth":0}}> <out.jpg> 0.5   # twice
```

## A magnetar's loops laid from its magnetosphere (2026-12-09)

A neutron star's loops are laid on the main thread (`layMarks`, inside `advance`) whenever what a shell is
made from changes, so a film that moves Field Twist lays every shell each frame. Before, each point of a loop
was found by forty halvings of the flat dipole's flux, a closure made each call (`dipoleLoop`), and the loop
only turned; now the field is filled from the table at the star's depth and twist (`fillTwisted`, 4 × 4
nodes) and each loop traced through it (`traceLoop`: each point by Newton's method from the last two, its
turn and its field), its numbers kept in typed arrays so the engine makes no box for them. The scene of
`films/_lab_` magnetars: four shells, the outermost ten star radii out, round a star 0.284 deep (Star Surface
1.6), the twist moving from 0 to 0.96 rad over 600 frames; Node 24 on the development machine, its other
agents running, two runs of each build in turn, master `bb973aa` and this build.

| Build | Microseconds a frame, the median of five rounds, each run | The young heap's collections over 3000 frames |
|---|---|---|
| Master, the dipole turned | 1727.3, 1677.4 | 538, 538 |
| This build, the twisted field | 288.4, 200.2 (138 to 155 in quieter minutes) | 0, 0 |

On the card the loop's light reads one more pair of texels a vertex, the loop's field from its row, in place
of the flat dipole's field worked out from its place; the line program is not timed by `bench.mjs passes`.

```
node scripts/magnetosphere/lay_bench.mjs <master checkout>
node scripts/magnetosphere/lay_bench.mjs
```

## A change of the flight pushes everything at once (2026-12-09)

The flight became the motion of the camera's and the holes' frame through the matter: a change of it
pushes every particle that keeps its speed in the step of the frame it happens in (`flightKick` in
`stepSpace`), from the flight the field last flew at, which the step is handed as three numbers more of
`u_step` (a vec4 more). The card was the machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), whose
clock answers no query: `step_pair.mjs same` timed each text by the page's clock on the records this
build's step wrote, against master's text (`bb973aa`) and against this build's text with the push forced on
every particle at every step.

| The step, ms a step by the page's clock, median (least–most) | The other text | This build | This build of the other |
|---|---|---|---|
| Master's text, the defaults, 24 000 particles, 129 steps | 3.6 (2.4–16.8) | 3.5 (2.4–12.6) | 0.972 |
| Master's text, 200 000 particles, 126 steps | 17.05 (12.4–22.7) | 16.4 (12.5–21.6) | 0.962 |
| Master's text, 24 000, Base Speed 1.5 then 3, 123 steps | 3.0 (2.2–5.1) | 2.8 (1.8–18.3) | 0.933 |
| The push forced on, 24 000, 120 steps | 3.5 (2.4–10.9) | 3.35 (2.3–5.3) | 0.957 |
| The push forced on, 200 000, 120 steps | 15.85 (12.5–27.3) | 15.9 (12.4–30.3) | 1.003 |

- **A step with no change costs what master's did**: the test asks two of the step's numbers first, the same
  for every particle, and the step writes master's bytes (71 M and 580 M floats). Asked of each particle's
  own flight first (`gl_VertexID` against the newborn's first record), the same three scenes took 1.040,
  1.027 and 1.040 of master's: that text did not land.
- **The step of a change** wrote other bytes in that step alone (1 of 123). The push on every particle, a
  few square roots each, took 1.045 and 0.997 of the step without it: the record read and written is still
  the step's work.
- **The cold compile**, three rounds of each text in turn (`step_pair.mjs compile`): master's 10.5 to 14.9 s
  (median 11.6), this one 5.9 to 10.0 s (median 8.7), the quicker in each round by 0.5 to 6.2 s; the text
  that asked each particle first, 7.1 to 9.6 s against master's 7.2 to 8.8 s an hour before. So the push
  makes the compile no longer.

```
node scripts/step_pair.mjs same <master's text> --set '{"numParticles":24000}' --set '{"numParticles":200000}' --set '{"numParticles":24000,"then":{"baseSpeed":3}}'
node scripts/step_pair.mjs same <this text, the push forced on> --set '{"numParticles":24000}' --set '{"numParticles":200000}'
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
```

## The past in draws of many steps (2026-12-09)

A step of the newborn's past cost the card what a frame's step does, a record read and written for each
particle, not its arithmetic ("No past is cut" above). The past now goes to the card in draws of many steps
each, by a program of its own (docs/scene.md, "The field is born as the stream"): the step's text round a
loop that takes the steps a draw is told, each the step a draw of its own would take, so a record is read and
written once a draw. Nothing a frame, as before, and the same bytes: the corner's film at Pull Falloff 4, its
frame half a second in, `fafb4b74` from master's draw a step and from this build's draws.

The frame's own step stays master's text (`node scripts/step_hash.mjs`: the same lines). The same loop in it,
one program for both, wrote the same bytes in `step_pair.mjs same`'s five scenes, and a frame's step took
1.222, 1.233, 1.103, 1.071 and 1.154 of master's there: a cost on every frame, for a past that runs at birth.
So the past has a program of its own, which compiles 3 to 4 times as long as the frame's step (`lab.mjs
shaders`: 32.0 and 34.2 s started beside every program, 37.7 and 44.6 s started by `prepare`, against 8.3 to
15.0 s for the frame's step). Started with the programs a first frame waits for, it shares the driver's
threads with them for half a minute, and that frame read 21.0, 21.1 and 21.9 s on cold loads against master's
12.0, 18.4 and 19.1: so a past of more than `PAST_PROGRAM_FROM` particle-steps starts it, and the page's `prepare`, and nothing
waits for it. Out of that queue the first frames read 11.3 to 24.8 s over fourteen cold loads against
master's 10.8 to 23.3 (medians 17.7 and 15.0), and master against a copy of itself 12.3 to 20.8: the load's
noise (`node scripts/measure.mjs <dist> --settle 0 --frames 0`, which now says when the page first drew).

A draw's size, `PAST_DRAW_MOST` particle-steps, in the corner of 4 488 steps (Size 44, Depth 0), the loop
then in the one program; the 00c0708 build took 1.75 s at 24 000 with the main thread busy 0.55 s:

| A draw holds | 24 000: the page waits | 200 000: the page waits | 200 000: main thread busy | 200 000: frames a second |
|---|---|---|---|---|
| 1 000 000 particle-steps | 0.34 s | 3.45 s | 0.52 s | 37 to 58 |
| 4 000 000 | 0.34 s | 2.56 s | 0.18 s | 51 to 57 |
| 16 000 000 | 0.35 s | 2.50 s | 0.21 s | |

4 000 000 is what the integrated card does in about a frame (166 steps of 24 000 particles, 20 of 200 000),
and a paced past's first slice holds as much now (`PAST_BUDGET_FIRST`, 1 000 000 before).

The table of "No past is cut" again, master (65a1f3e) and this build on it in turn, each row of both before the
next, the page given a minute to have the past's program (`--wait 60`); the integrated card, the built page at
1920x1080, 09.12.2026 06:10 to 06:37, another agent's live scene on the operator's screen throughout. The
page's frames ran at 49 to 59 a second on both, at a cap of 60:

| Scene | Particles | Steps of the past | master: the page waits | This build | Main thread busy, master and this | The card a step, master and this |
|---|---|---|---|---|---|---|
| The defaults | 24 000 | 459 | through before the first ask | the same | | |
| The defaults | 200 000 | 459 | 1.04 s | 0.52 s | 0.15 s, 0.10 s | 4.3 ms, 1.3 ms |
| Size 44, Depth 0 | 24 000 | 4 488 | 1.09 s | 0.46 s | 0.07 s, 0.04 s | 0.40 ms, 0.11 ms |
| Size 44, Depth 0 | 200 000 | 4 488 | 10.2 s | 2.61 s | 1.33 s, 0.22 s | 2.36 ms, 0.58 ms |
| The same at Pull Falloff 3 | 24 000 | 27 950 | 7.02 s | 1.75 s | 0.39 s, 0.08 s | 0.27 ms, 0.064 ms |
| The same at Pull Falloff 3 | 200 000 | 27 950 | 65.8 s | 15.1 s | 7.55 s, 0.66 s | 2.37 ms, 0.54 ms |
| The same at Pull Falloff 4 | 24 000 | 174 094 | 50.5 s | 11.2 s | 6.09 s, 0.33 s | 0.29 ms, 0.065 ms |
| The same at Pull Falloff 4 | 200 000 | 174 094 | some 6.9 min by its 2.37 ms (not run) | 93.6 s | 3.40 s on this build | 0.54 ms on this build |

A step of the past costs a quarter of what it did, 0.064 ms of 24 000 particles and 0.54 ms of 200 000 once
the past is long enough for the slices to grow; the main thread hands the card a draw for 166 steps of 24 000
particles and for 20 of 200 000, its scripts 0.46 us a step of the past against 9.5 at Pull Falloff 4. On a visitor's first load the program
comes some 40 s on, and a past before then is master's: the corner at 24 000 took 1.21 s on both (`--wait
0`), the same at Pull Falloff 4 53.0 s against 50.5. A film's render does the same, its programs kept for the
next render by the `space` server, so a render after the first has it at once.

What this leaves of the knobs' far corners, now that Pull Falloff reaches 12 (65a1f3e), by those 0.065 and
0.54 ms a step: the corner at Pull Falloff 6, 6.75 million steps, 7.3 minutes at 24 000 and an hour at
200 000; the defaults at 12, 5.9 thousand million steps, 4.4 and 37 days; the corner at 12, 3.9 × 10^11
steps, 0.8 and 6.8 years. The page and a render stay live through them, the line telling how far the past has come.

```
node scripts/measure.mjs <dist> --born --set '{"blackHoleSize":44,"blackHoleDepth":0,"gravityFalloff":3,"frameRateCap":60}' --settle 1 --frames 0 --from 2 --wait 60   # each row, master and this build in turn
node scripts/measure.mjs <dist> --settle 0 --frames 0   # the first frames on a cold load, the builds in turn
node scripts/lab.mjs shaders   # twice
node .claude/skills/space-scene/scripts/space.mjs still <the corner's film at Pull Falloff 4> <out.jpg> 0.5   # on each build
node scripts/step_pair.mjs same <master's text>   # the loop in the frame's own program

## The jets' field from a GRMHD table (2026-12-09)

The magnetic field that throws the jets became a table of a GRMHD simulation's snapshots (`jetHolds` in
`step_jet.ts`): where the snapshot's σ is above 1 the step reads two texels of a 3D texture (`u_jetField`,
the two spins about the hole's) and moves the particle at the table's speed; it left `magnetise`, its six
step numbers and the orbits' escape, and gained `u_jet` (two vec4). The card was the machine's integrated
one (AMD Radeon, Chrome on ANGLE's D3D11), whose clock answers no query: `step_pair.mjs same` timed each text
by the page's clock on the records this build's step wrote, against master's text (`9a1b853`) given this
build's block of `u_step`, with the numbers that left defined from what the page still hands (master's field
on at 30 wherever the page's jets are on).

| The step, ms a step by the page's clock, median (least–most) | Master's text | This build | This build of master's |
|---|---|---|---|
| The defaults, 24 000 particles, 121 steps | 3.2 (2.2–615.5) | 3.1 (2.2–8.6) | 0.969 |
| 200 000 asked, 176 000 in the field, 137 steps | 15.3 (12.4–24.8) | 15.5 (12.3–22.7) | 1.013 |
| The jets on: MAD, spin 0.94, a thick disc, 24 000, 300 steps (master's field at 30) | 4.6 (2.4–9.0) | 4.6 (2.5–6.4) | 1.000 |

- **With the field off the step is master's**: the same bytes, 66.8 M floats in 121 steps; at 200 000 the
  card did not repeat its own step, so no bytes are compared there.
- **With it on, the table costs what the old law did**: two reads of a texture and a few square roots for
  matter in orbit in each piece, against `magnetise`'s flux and turn; the step's work is still the record
  read and written. The bytes differ there, as the laws do (106 particles held at the last step).
- **The cold compile**, three rounds of each text in turn (`step_pair.mjs compile`): master's 4.2 to 7.2 s
  (median 4.9), this one 3.9 to 11.4 s (median 5.4), within each other's ranges; `lab.mjs shaders` built the
  step in 23.0 s beside the other 22 programs. The step of the newborn's past (`f28adfa`, the same text round
  a loop), which nothing waits for: master's 22.3 to 32.4 s (median 26.3), this one 20.7 to 43.7 s (median
  37.6), the longer in two rounds of three, so within each other's ranges.
- **The data**: `public/jets/`, seven files of 23.7 MB (MAD's five 17.1 MB, SANE's two 6.6 MB; SANE's
  other three wait for their snapshots), which the page fetches only once Magnetic Field names that kind, and
  a film's render before its first frame; on the card a kind is a texture of 4 bytes a texel, 96 × 96 × 201
  a spin: MAD's 37 MB, SANE's 15 MB, one texel while no kind has come.

```
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '{}' --set '{"numParticles":200000}'
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '<films/_lab_kerr_jets.json's settings, numParticles 24000>' --steps 300
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
node scripts/step_pair.mjs compile <master's text of the past> <this text of the past> --rounds 3
```

## Matter on the sheet takes the flight's push in its plane (2026-12-09)

A change of the flight now pushes matter on the sheet too, by the part of the push in the sheet's plane
(`sheetKick` in `stepSheet`), asked of the step's numbers first as `stepSpace` asks it, so a step with no
change takes one uniform branch more for each particle on the sheet. The card was the machine's integrated
one (AMD Radeon, Chrome on ANGLE's D3D11), whose clock answers no query: `step_pair.mjs same` timed each
text by the page's clock on the records this build's step wrote, against master's text (`dbefeee`) and
against this build's text with the sheet's push forced on every particle on the sheet at every step.

| The step, ms a step by the page's clock, median (least–most) | The other text | This build | This build of the other |
|---|---|---|---|
| Master's text, the defaults, 24 000 particles, 120 steps | 2.6 (2.0–10.2) | 2.6 (2.2–4.8) | 1.000 |
| Master's text, half the field on the sheet, spin 0.9, 24 000, 124 steps | 3.6 (2.6–8.0) | 3.55 (2.5–11.1) | 0.986 |
| Master's text, the same at 200 000, 122 steps | 15.4 (13.5–23.0) | 15.7 (14.4–44.5) | 1.019 |
| Master's text, the same at 24 000, Base Speed 1.5 then 3, 121 steps | 2.5 (2.0–4.2) | 2.5 (1.8–13.4) | 1.000 |
| The sheet's push forced on, 24 000, 122 steps | 2.7 (2.0–413.9) | 2.7 (2.0–4.2) | 1.000 |
| The sheet's push forced on, 200 000, 123 steps | 15.5 (14.7–23.5) | 15.5 (14.6–30.8) | 1.000 |

- **A step with no change costs what master's did**: with no particle on the sheet and with half the field on
  it, the step writes master's bytes (66 M and 68 M floats) in 1.000 and 0.986 of master's time. At 200 000
  the page's own program, run again, wrote other bytes in 21 of 122 steps, those the growth's past fell in, so
  that scene's bytes say nothing; its time read 1.019.
- **The step of a change** wrote other bytes in that step alone (44 of 121), on the sheet's records: the first,
  a place on the sheet, moved by 0.0008 radii.
- **The push on every particle on the sheet**, a few square roots each, took 1.000 of the step without it at
  24 000 and at 200 000: the record read and written is still the step's work.
- **The cold compile**, three rounds of each text in turn (`step_pair.mjs compile`): master's 9.1, 5.6 and
  4.6 s (median 5.6), this one 10.3, 7.8 and 7.8 s (median 7.8), longer in every round, by 1.2 to 3.2 s. What
  in the text makes it longer was not looked for. The step is among the programs a first frame waits for
  (`lab.mjs shaders`: 11.4 s for this build's, beside the composite's 14.9 s).

```
node scripts/step_pair.mjs same <master's text> --set '{"numParticles":24000}' --set '{"numParticles":24000,"gridRide":0.5,"blackHoleSpin":0.9}' --set '{"numParticles":200000,"gridRide":0.5,"blackHoleSpin":0.9}' --set '{"numParticles":24000,"gridRide":0.5,"blackHoleSpin":0.9,"then":{"baseSpeed":3}}'
node scripts/step_pair.mjs same <this text, the sheet's push forced on> --set '{"numParticles":24000,"gridRide":0.5,"blackHoleSpin":0.9}' --set '{"numParticles":200000,"gridRide":0.5,"blackHoleSpin":0.9}'
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
```

## A neutron star's caps from its twisted field (2026-12-09)

The heat of a star's face leans its field as the twisted field stands at the surface (`docs/scene.md`, "Its
surface is as hot as its field lets heat out"): the star's variant of the composite (`NEUTRON_STAR`) reads the
lean off a table of 128 cells (`u_neutronLean`, unit 24, 128 × 1 texels of two 32-bit floats, read with no
filter at a texel's middle and interpolated by hand), where it worked the untwisted dipole's out of one number
a star: one texel and a few operations a pixel of the face. The card was the machine's integrated one (AMD
Radeon(TM) Graphics, Chrome on ANGLE's D3D11), whose clock answers no query: the composite by reading back,
microseconds a draw at 1920×1080, master (`904c171`) and this build in turn within one turn of the machine,
Black Hole Size 31 and Star Surface 1.6, the ring off, Field Twist 0.5.

| The scene | Master, each run | This build, each run |
|---|---|---|
| A star as large as the frame, Field Twist 0.5, four pairs | 2487.6, 2729.2, 2299.3, 2388.7 (median 2438.2) | 3044.0, 2405.3, 2299.6, 2331.5 (median 2368.4) |

- **The table costs the face's pixels nothing the card tells**: this build's median 70 microseconds under
  master's, the pairs +556, −324, +0.3 and −57; the one pair that reads dearer holds this build's first run,
  the slowest of the eight at 27 frames a second.
- **The main thread** refills the table when the star's depth or twist moves (`updateStarLean`: the star's own
  field from the magnetosphere's table, `fillTwisted`, then the lean at 129 cosines, `fillSurfaceLean`), so a
  film that moves Field Twist refills it each frame: 16.6, 21.6 and 16.8 microseconds a frame (the median of
  five rounds of 600 frames from 0 to 0.96 rad round a star 0.284 deep, Node 24 on the development machine,
  its other agents running), nothing while the twist holds. The heap grew 49 bytes a frame there, a few
  numbers the engine boxes at the calls, and the young heap was collected no time in 3000 frames.
- **The table's interpolation was compiled and thrown away again**: `foldWeights` added the weight of a node
  before the first at `w[-first]`, an index of -0 wherever the first node is 0, which the engine takes for no
  integer; at every film's low twists it threw the function's compiled code away and boxed every number till
  it compiled it again. With the index written as a number (and `fillTwisted` reading the star's largest twist
  from the depth's weights it already has), laying a magnetar's four shells grew the heap 138 bytes a frame
  where master's grew 644 and 642 (its first run collected once), in the same time within the runs' spread
  (master's 130.9, 140.3 and 138.4 microseconds a frame, this build's 130.0, 137.3 and 135.0, in turn). The
  numbers are the same: the same element of the weights, and `pnpm test` prints every number of its laws as
  before.
- **The cold compile**: `lab.mjs shaders` built the star's variant in 36.1 s and with the traced disc beside it
  in 44.4 s, against 43.4 s for the traced disc's and 29.8 s for the composite, all 24 programs building.
  Master's was not built beside it: other agents' measurements held the machine, and this run's turn came
  after 18 minutes. As a share of the traced disc's, which this change does not touch, the star's variant took
  0.83 (0.79 in an earlier run of this build), where the row of 08.12 above read 0.85.

```
node scripts/bench.mjs passes <master> <this build> <master> <this build> <master> <this build> <master> <this build> --readback 8 --set '{"neutronStar":1,"neutronSurface":1.6,"blackHoleSize":31,"ringEnabled":false,"neutronTwist":0.5}'
node scripts/magnetosphere/lay_bench.mjs <master checkout>
node scripts/magnetosphere/lay_bench.mjs
node scripts/lab.mjs shaders
```

## Rule B of the jets' field (2026-12-09)

Below σ 1 the jets' field also holds the table's gas that leaves for good (`jetHolds` in `step_jet.ts`): for
matter in orbit below σ 1 whose table's gas moves out, the step reads two texels more, of a second 3D
texture (`u_jetEnergy`, one byte a cell, the two spins about the hole's), and one sinh. The card was the
machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), whose clock answers no query:
`step_pair.mjs same` timed each text by the page's clock on the records this build's step wrote, against
master's text (`904c171`'s, which `step_hash.mjs` finds the same on `9b5e89d`, the master this landed on).

| The step, ms a step by the page's clock, median (least–most) | Master's text | This build | This build of master's |
|---|---|---|---|
| The defaults, 24 000 particles, 303 steps | 3.6 (2.6–21.2) | 3.5 (2.6–11.4) | 0.972 |
| The jets on: MAD, spin 0.998, a thick disc (`_lab_kerr_jets_b`), 24 000, 304 steps | 6.1 (2.8–13.6) | 6.35 (2.8–34.4) | 1.041 |

- **With the field off the step is master's**: the same bytes, 167 M floats in 303 steps.
- **With it on** the bytes differ, as the laws do (480 held at the last step, of a field born a few seconds
  before), and this build's step took 1.041 of master's text's time on the same records, where the step
  with no field took 0.972: the two texts part by a few percent either way on this card, and the step's work
  is still the record read and written.
- **The cold compile**, three rounds of each text in turn (`step_pair.mjs compile`): master's 13.4, 18.5 and
  13.2 s (median 13.4), this one 14.3, 17.6 and 15.6 s (median 15.6), within each other's ranges, the longer
  in two rounds of three.
- **The data**: `public/jets/`, seven files of 26.7 MB against 23.7 (MAD's five 19.4 MB against 17.1,
  SANE's two 7.3 against 6.6), each an eighth channel, the energy, beside seven whose bytes stayed as they
  were; on the card a kind is two textures, 5 bytes a texel where it was 4: MAD's 46.3 MB against 37.0, SANE's
  18.5 against 14.8.

```
node scripts/step_pair.mjs same <master's text> --set '{}' --set '<films/_lab_kerr_jets_b.json's settings, numParticles 24000>' --steps 300
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
```

## The photons' table on a clock (2026-12-09)

The photon program reads a photon by its table's clock (`tickAt` in `photon_program.ts`: an arcsine of the
hyperbola for the sample, a sine of it for each of the two samples' runs) where it read the run's index
straight, so every read of a trail's 32 pieces takes three of them more. The card was the integrated one (AMD
Radeon, ANGLE on D3D11), whose clock answers no query, so the photons' pass alone was timed by reading back,
eight draws after one, at 1920×1080 with 4 096 photons on a trail of 6 radii, the flash at (-10, 1.5) and
run 20. Microseconds a frame, the builds in turn:

| The builds | The photons (quads) |
|---|---|
| `904c171`, before | 372.0, 333.2 (131 072) |
| this commit | 359.3, 362.7 (131 072) |

- **The clock costs nothing the card tells**: the two builds' runs lie within one build's own spread of
  39 µs.

```
node scripts/bench.mjs passes <904c171> <this> <904c171> <this> --readback 8 --readback-passes photons --set '{"gridFrontPhotons":2,"gridFrontX":-10,"gridFrontY":1.5,"gridFrontRun":20,"gridPhotonCount":4096,"gridPhotonTrail":6}'
```

## The past as old as the stream (2026-12-09)

Nothing a frame, as before: the newborn's past runs only when they go up. Where the flight carries every birth
away it is now `SETTLE_CROSSINGS` crossings of the field's sphere at the slowest speed inside it, as old as
anything the stream holds can be, and the falls elsewhere; the step makes anew what leaves the field's side,
and each newborn goes up with its fall's speed (docs/scene.md, "What leaves the field is made anew" and "The
field is born as the stream").

The side's test is two dot products and a comparison for a particle of the flight. `node scripts/step_pair.mjs
same <master's text>`: a step took 1.000 of master's by the page's clock at the defaults (2.9 ms against 2.9)
and 1.000 at Base Speed 5 (2.6 against 2.6), writing other bytes only where what left the field was made anew.
At 200 000 particles it took 0.994 of master's while a growth's newborn went through their past (15.3 ms against
15.4) and 1.012 at Gravity 0 (16.6 against 16.4); the card, busy with other agents' work, did not repeat its own
bytes there, so the ratio reads and the bytes do not.

The step's cold compile, `node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3`: 19.1 to
29.1 s for master's (median 22.3) and 19.6 to 24.7 for this one (22.6), in no order from round to round. A first
pair an hour before read this text slower in each of its three rounds (30.7, 33.1 and 45.0 s against 28.0, 29.1
and 36.7), which the second, with a third text beside them, did not repeat (friction.md, "A compile pair whose
every round read a difference the next pair did not"). `node scripts/lab.mjs shaders` built every program, the
frame's step in 31.7 s and the past's program in 234.5 s on the busy card, the past's not paired with master's.

The main thread works the span out each frame in 0.15 us at the defaults and 0.33 in the corner at Pull Falloff
12, and makes nothing; each newborn's speed costs it 0.2 us where it goes up: 109 us in a frame that grows the
field by 500, 43 to 48 ms for a field of 200 000.

`settleSteps` and `bornSpeed` were run in a loop in Node, the young heap's collections counted as
`scripts/magnetosphere/lay_bench.mjs` counts them: none over 60 000 frames and 600 growths, where one and
fourteen came while they handed their helpers numbers (friction.md, "Main-thread arithmetic that allocates
nothing in the source and still fills the heap").

What the page waits for its first field at Pull Falloff 6 and 12, on the integrated card (AMD Radeon Graphics,
Chrome on ANGLE's D3D11, headless), the built page at 1920x1080, 09.12.2026 10:17 to 11:07, the page given a
minute before the field was made anew (`--wait 60`), the machine busy with other agents' checks and screens
throughout; master's one row 12:19 to 12:22. Master's falls were not run but for that row: their spans by its
0.065 and 0.54 ms a step of the past's own program ("The past in draws of many steps" above):

| Scene | Particles | Steps of the past: master's falls, this build's crossings | master: the page waits | This build |
|---|---|---|---|---|
| The defaults at Pull Falloff 6 | 24 000 | 320 822, 1 223 | 92.0 s, a step a draw (some 21 s by the past's program) | 0.81 s |
| The defaults at Pull Falloff 6 | 200 000 | 320 822, 1 223 | some 2.9 minutes | 5.01 s |
| The defaults at Pull Falloff 12 | 24 000 | 5.93 × 10^9, 1 223 | some 4.5 days | 0.73 s |
| The defaults at Pull Falloff 12 | 200 000 | 5.93 × 10^9, 1 223 | some 37 days | 5.14 s |
| Size 44, Depth 0, Pull Falloff 6 | 24 000 | 6 754 537, 1 738 | some 7.3 minutes | 1.02 s |
| Size 44, Depth 0, Pull Falloff 6 | 200 000 | 6 754 537, 1 738 | some an hour | 7.06 s |
| Size 44, Depth 0, Pull Falloff 12 | 24 000 | 3.95 × 10^11, 1 738 | some 0.8 years | 0.71 s |
| Size 44, Depth 0, Pull Falloff 12 | 200 000 | 3.95 × 10^11, 1 738 | some 6.8 years | 7.22 s |

At 200 000 this build's pasts ran a step a draw, some 4.1 ms a step on the busy card: the past's own program,
which a past of more than `PAST_PROGRAM_FROM` particle-steps asks for, had not come in the minute given, by their pace, and
by its 0.54 ms a step they would take 0.66 and 0.94 s. At 24 000 none of them asks for it (29 and 42 million
particle-steps), and a step a draw took 0.4 to 0.7 ms. The main thread was busy 0.21 to 0.25 s of a wait at
24 000 and 0.55 to 0.85 s at 200 000, 0.04 to 0.27 s of it in scripts, and the page drew 97 to 154 frames a
second meanwhile.

The grid where the two spans differ (docs/scene.md, "The field is born as the stream", Checked: the defaults and
the corner at Pull Falloff 2, 3 and 4, Base Speed 0.5, 1.5 and 5), a build of each span in turn with `--wait 40`,
the model of the step running beside some of it: the falls kept the page waiting 0.16 to 51.7 s at 24 000 and
2.0 to 181 s at 200 000, the crossings 0 to 1.6 s and 0.9 to 20.5 s.

The corner at Pull Falloff 4 went from 17.6
to 51.7 s to 0.40 to 1.44 at 24 000, and from 120 to 181 s to 2.9 to 14.9 at 200 000. Within 40 s the past's
program came for some runs and not for others, so a row mixes both paces.

```
node scripts/step_pair.mjs same <master's text> --set '{"numParticles":24000}' --set '{"numParticles":200000}' --set '{"numParticles":24000,"baseSpeed":5}'
node scripts/measure.mjs <dist> --born --set '{"gravityFalloff":12,"numParticles":200000,"frameRateCap":60}' --settle 1 --frames 0 --from 2 --wait 60   # each row
node scripts/measure.mjs <dist> --born --set '<a scene of the grid, "numParticles", "frameRateCap":60>' --settle 60 --frames 1800 --every 60 --from 2 --to 20000 --wait 40   # the grid, a build of each span in turn
```

## Matter on the sheet keeps nature's speed, and the flight's push is worked out once (2026-12-09)

Two changes to the step. The sheet's fall is a function of its own (`sheetFall`), a leapfrog with no hold on
its speed, in pieces bounded in the particle's own time, `SHEET_STEPS` of them for each 60 Hz frame its step
is long (144 at frameScale 6). And the flight's push is worked out once, in `main`, for both loops that keep
a speed (`flightPush`), where 904c171 wrote `flightKick` in `stepSpace` and, through `sheetKick`, again in
`stepSheet`. The card was the machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), whose clock
answers no query, beside a dozen other agents' builds and browsers: `step_pair.mjs same` timed each text by
the page's clock on the records this build's step wrote, this build being the two changes together on the
master each run was timed against.

| The step, ms a step by the page's clock, median (least–most) | The other text | This build | This build of the other |
|---|---|---|---|
| 904c171's text, the defaults, 24 000 particles, 123 steps | 4.2 (2.9–133.7) | 4.2 (2.7–130.8) | 1.000 |
| 904c171's text, Particles on Sheet 0.5, 24 000, 121 steps | 15.0 (4.2–49.7) | 15.4 (4.1–36.2) | 1.027 |
| 904c171's text, Particles on Sheet 1, 24 000, 122 steps | 7.05 (2.9–29.7) | 7.3 (2.8–27.9) | 1.035 |
| ba27e28's text, the defaults, 24 000, 123 steps | 5.1 (4.1–17.8) | 5.2 (4.2–23.6) | 1.020 |
| ba27e28's text, Particles on Sheet 0.5, 24 000, 123 steps | 3.7 (2.5–24.9) | 3.5 (2.5–22.0) | 0.946 |
| ba27e28's text, Particles on Sheet 1, 24 000, 122 steps | 22.3 (3.1–54.2) | 21.85 (3.1–273.7) | 0.980 |
| The fall's text with the push in each loop, the defaults, 24 000, 126 steps | 4.5 (3.4–1463.6) | 4.25 (3.2–21.0) | 0.944 |
| The same, Particles on Sheet 0.5, spin 0.9, Base Speed 3 from a third of the way, 120 steps | 5.7 (2.7–114.4) | 5.5 (2.8–76.4) | 0.965 |
| The same, all born in orbit, Collisions 4, Base Speed 3 from a third of the way, 122 steps | 12.8 (2.3–38.8) | 12.15 (2.5–39.9) | 0.949 |
| The same, Inertia 0.5, Base Speed 0 from a third of the way, 125 steps | 4.9 (2.1–70.9) | 5.0 (2.1–84.8) | 1.020 |
| The same, Inertia 0, Base Speed 3 from a third of the way, 121 steps | 5.0 (2.5–12.7) | 4.3 (2.3–12.0) | 0.860 |

- **The fall** writes master's bytes where no matter is on the sheet (67.9 M floats in 123 steps) and other
  bytes where it is, as its law changed. With half and all of the field on the sheet its step took 1.027 and
  1.035 of 904c171's, and 0.946 and 0.980 of ba27e28's: no cost one run tells from the next. A piece of the
  fall does what master's did, a pull, the clocks at Far Clock above 0 and the horizon's tests, with one pull
  more a frame for the closing half kick, and near the hole at Far Clock 1 it takes fewer pieces than
  master's, whose bound was in the far camera's time.
- **The push worked out in `main`** wrote the bytes of the push in each loop in all five scenes (69.6 M,
  66.2 M, 67.3 M, 69.0 M and 66.8 M floats), four of which change the flight a third of the way through: the
  sheet's push, matter in orbit's, and the field's at Inertia 0.5 and 0. It does at run time what the push in
  each loop did, and read 0.860 to 1.020 of it: what one run moves a ratio by on this machine.
- **The cold compile**, each text linked at the same moment as the text before 904c171 (d5833a0's), each in a
  context of its own, so the GPU process compiled both under the same load, the one linked first taking turns
  (a throwaway script; `step_pair.mjs compile` links one text after the other): the seconds of the text beside
  the text before's, and their ratio, six rounds.

| Round | Master (904c171) | Master, no push on the sheet | Master, `sheetKick` without `flightKick` | The fall, the push in each loop | This build |
|---|---|---|---|---|---|
| 1 | 14.93 / 13.29: 1.124 | 11.21 / 11.10: 1.010 | 14.00 / 12.97: 1.080 | 15.65 / 15.13: 1.035 | 18.28 / 18.04: 1.013 |
| 2 | 15.70 / 14.85: 1.057 | 12.27 / 12.39: 0.990 | 14.59 / 14.08: 1.036 | 14.28 / 14.01: 1.019 | 12.52 / 12.45: 1.006 |
| 3 | 11.66 / 10.58: 1.102 | 10.05 / 9.97: 1.007 | 11.67 / 10.72: 1.089 | 10.35 / 9.79: 1.057 | 11.65 / 11.43: 1.019 |
| 4 | 12.75 / 11.61: 1.098 | 10.74 / 10.74: 1.000 | 11.09 / 9.74: 1.139 | 10.75 / 10.29: 1.045 | 9.33 / 9.14: 1.021 |
| 5 | 9.73 / 8.67: 1.123 | 9.92 / 9.79: 1.013 | 9.68 / 8.85: 1.094 | 9.30 / 9.10: 1.023 | 9.08 / 9.03: 1.006 |
| 6 | 9.69 / 7.79: 1.244 | 9.22 / 9.24: 0.998 | 10.33 / 9.10: 1.135 | 9.30 / 9.42: 0.988 | 8.88 / 8.73: 1.017 |
| Median | 1.112 | 1.004 | 1.092 | 1.029 | 1.015 |

- **What lengthened 904c171's compile** was the sheet's push in `stepSheet`, its test of the flight and
  `sheetKick`: master's text with the call taken out compiles as the text before it, 0.990 to 1.013, and with
  `flightKick` taken out of `sheetKick` alone still 1.036 to 1.139, so the second copy of `flightKick` was
  some 2 points of master's 11. With the push worked out in `main` the step compiles in 1.006 to 1.021 of the
  text before 904c171, 0.05 to 0.24 s longer in every round, against master's 1.057 to 1.244.
- **On ba27e28**, after 101f718 changed the step's part of the jets, the sheet's push in its loop costs the
  compile some 1%: six rounds each beside master's text with that push taken out, master's own took 1.004,
  1.009, 1.013, 1.015, 1.022 and 1.023 of its time (median 1.014), this build's 0.991, 1.002, 1.005, 1.020,
  1.021 and 1.022 (1.012); beside master's own, this build's took 1.001 to 1.017 (1.007). The push worked out
  in `main` costs there what the push in its loop does.
- **One text after the other** told them apart in no round. `step_pair.mjs compile --rounds 6`: the text
  before 6.1, 7.7, 4.5, 7.0, 5.5 and 3.8 s (median 5.8), master's 8.9, 9.3, 7.9, 11.1, 4.0 and 4.0 (8.4),
  without the sheet's push 7.5, 8.1, 10.4, 4.5, 4.0 and 4.0 (6.0), `sheetKick` without `flightKick` 8.1, 9.0,
  9.9, 6.9, 5.1 and 4.6 (7.5). By the GPU process's own CPU time, five rounds in turn: the text before 6.67,
  5.39, 9.05, 10.16 and 11.73 s, master's 9.27, 6.86, 11.06, 10.14 and 9.08, without the push 6.58, 5.84,
  8.13, 10.42 and 11.78, without `flightKick` 7.47, 5.97, 8.92, 10.13 and 13.53. The machine's load moved
  one text by a half between rounds, more than the texts differ.

```
node scripts/step_pair.mjs same <master's text, 904c171 and ba27e28> --set '{}' --set '{"gridRide":0.5}' --set '{"gridRide":1}'
node scripts/step_pair.mjs same <the fall's text, the push in each loop> --set '{"numParticles":24000}' --set '{"numParticles":24000,"gridRide":0.5,"blackHoleSpin":0.9,"then":{"baseSpeed":3}}' --set '{"numParticles":24000,"fieldOrbit":1,"fieldCollisions":4,"then":{"baseSpeed":3}}' --set '{"numParticles":24000,"gravityInertia":0.5,"then":{"baseSpeed":0}}' --set '{"numParticles":24000,"gravityInertia":0,"then":{"baseSpeed":3}}'
node scripts/step_pair.mjs compile <d5833a0's text> <904c171's> <904c171's, no push on the sheet> <904c171's, sheetKick without flightKick> --rounds 6

## Light that adds (2026-12-09)

F2: a particle's stroke adds its light into half floats (the scene's layer and the layer in front of the
holes, RGBA16F, two targets in one draw), the stamp working out on each pixel the area of the disc's strip
on its row swept along the stroke (`strokeLight`: two areas with a square root and an arcsine each, four
sums of the chord), and the fade runs on the half floats every frame; master stamped the brighter of two in 8
bits. The card was the integrated one (AMD Radeon, ANGLE on D3D11), whose clock answers no query, so the
stamp, the fade and the composite alone were timed by reading back, eight draws after one, at 1920×1080,
master (`db15745`) and this build named three times each in one turn, the operator's screen showing stills.
Microseconds a frame, master's three runs → this build's:

| Scene | The stamp | The fade | The composite |
|---|---|---|---|
| The defaults, 24 000 particles | 461, 778, 965 → 2 318, 2 708, 2 917 | 255, 171, 261 → 260, 312, 292 | 4 454, 3 094, 3 563 → 3 463, 3 408, 3 532 |
| 100 000 particles | 7 321, 6 980, 7 343 → 13 026, 12 959, 14 796 | 128, 154, 158 → 455, 524, 444 | 3 177, 3 308, 3 310 → 3 332, 3 266, 2 929 |

- **The stamp costs 2.4 to 6 times master's at 24 000 and 1.8 to 2.1 times at 100 000**: each fragment
  works its light out and lays half floats where master's compared bytes.
- **The fade** on half floats: master's within its spread at 24 000, three to four times it at 100 000.
- **The composite** reads the layer as it read the bytes, and takes the gamma: the two builds' runs lie
  within each other's spread.
- **The three passes summed** (bench's verdict): master 4 043 to 5 170 µs, this build 6 041
  to 6 741 at 24 000; master 10 442 to 10 811, this build 16 749 to 18 169 at 100 000.
- Not timed: the step, which on an integrated card only `step_pair.mjs` times; its text lost the speed's
  glow and gained a share of the light kept at a cut, a few multiplications a particle.

```
node scripts/bench.mjs passes <db15745> <this> <db15745> <this> <db15745> <this> --readback 8 --readback-passes composite,stamp,fade
node scripts/bench.mjs passes <db15745> <this> <db15745> <this> <db15745> <this> --readback 8 --readback-passes composite,stamp,fade --set '{"numParticles":100000}'

## Kerr's law for matter (2026-12-09)

Matter round a spinning hole moves by Kerr's geodesic (E5). A piece of the step that a spinning hole opens
hands the particle its constants (`kerrHeld`), Kerr's pull at both of its kicks, the one that closes it with
the constants it opened with and the one that opens the next with the new ones (`kerrPull` through
`spunPull`), the turn of its place at both ends (`kerrTurn`) and its clock (`kerrClock`), where master's
took Schwarzschild's term once a piece, Lense-Thirring's turn to first order and `ownClock`; the piece is
bounded by the speed the turn of space carries it at too. Matter born in orbit solves Kerr's circle through
its place in four rounds of the secant (`orbitSpeed`), and its heat and its bound read Kerr's last stable
orbit and energy (`s_lastOrbit`, `boundTo`). The text grew from 2 502 lines to 2 749 (140 154 characters to
156 180) and `u_step` from 30 vec4 to 31. The card was the machine's integrated one (AMD Radeon, Chrome on
ANGLE's D3D11), whose clock answers no query: `step_pair.mjs same` timed each text by the page's clock on the
records this build's step wrote, against master's text (`9b5e89d`, whose step is `904c171`'s) given this
build's block of `u_step`, while the operator's screen ran the lab film's two scenes of 60 000 particles on the
same card and other agents' checks took their turns between the runs.

| The step, ms a step by the page's clock, median (least–most) | Master's text | This build | This build of master's |
|---|---|---|---|
| The defaults (no spin), 24 000 particles, 123 steps | 7.3 (2.8–804.0) | 7.7 (2.6–67.8) | 1.055 |
| The same, 308 steps | 3.8 (2.6–399.3) | 3.9 (2.5–416.7) | 1.026 |
| The flight round Spin 0.99, 24 000, 120 steps | 3.7 (2.4–13.7) | 5.4 (2.7–9.8) | 1.459 |
| The same, 301 steps | 9.3 (3.8–163.4) | 9.8 (3.9–189.0) | 1.054 |
| A disc born 2 to 4 radii out round Spin 0.9, no Viscosity, 24 000, 125 steps | 2.6 (2.3–10.4) | 2.6 (2.2–4.2) | 1.000 |
| The same at 200 000, 120 steps | 16.1 (13.9–24.3) | 16.3 (15.2–63.9) | 1.012 |
| A disc born 0.2 to 3.0 radii out round Spin 0.9, 24 000, 123 steps | 3.9 (2.3–7.5) | 4.6 (2.8–8.1) | 1.179 |
| The same at 200 000, 120 steps | 25.15 (14.8–56.7) | 41.7 (17.3–156.5) | 1.658 |

- **With no spin the step is master's**: the same bytes, 170.0 M floats in 308 steps, in 1.026 of its time.
- **Round a spinning hole a piece's arithmetic costs nothing the card tells**: a disc both laws hold alike,
  born outside every last stable orbit, in 1.000 of master's step at 24 000 and 1.012 at 200 000, and the
  flight round Spin 0.99, which the Kerr preset flies, in 1.054 over 301 steps. Its first run, 1.459 over 120
  steps, stood beside other agents' checks (their least steps 2.7 and 2.4 ms). A piece takes a set of
  constants, two pulls, two turns and a clock where master's took one pull, and the step's work is still the
  record read and written.
- **A disc Kerr's law holds closer in costs what its matter does there**: born 0.2 to 3.0 radii out round
  Spin 0.9, the band between Kerr's last stable orbit (1.16 r_s) and 3 r_s keeps its matter where master's
  pull drops it into the hole, and a particle there takes up to FIELD_STEPS pieces a frame, each a tenth of
  its distance (FIELD_PIECE): 1.179 of master's step at 24 000 and 1.658 at 200 000, where the card is full.
- **The cold compile** is longer in every round, three of each text in turn (`step_pair.mjs compile`):
  master's 6.9 to 12.2 s (median 12.2), this one 16.8 to 26.5 s (median 23.0). The card's compiler writes
  Kerr's functions out again at each of their calls, in both holes' loops, at both kicks and in the four
  rounds of the birth's secant. `lab.mjs shaders` built this step in 23.6 s beside the composite's 18.7 s,
  where master's, in a run of its own on a busier card, took 31.6 s beside 38.0 s: 0.83 of the composite's
  then and 1.26 now, so the step is now the longest of the programs a first frame waits for, by some 5 s
  here. The step of the newborn's past, which nothing waits for: master's 52.4 to 81.6 s (median 53.2), this
  one 84.2 to 95.9 s (median 84.2). Its driver warns of a division by zero and an imaginary square root on
  master as here, in code its constants fold.

```
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '{}' --set '{"blackHoleSpin":0.99}' --set '{"numParticles":24000,"blackHoleSpin":0.9,"fieldOrbit":1,"fieldOrbitRadius":1.6,"fieldOrbitSpread":2.8,"fieldOrbitThick":0.03,"fieldOrbitScatter":0.01,"spinTilt":90,"orbitalSpinFollowCurve":0,"baseSpeed":0,"jetLength":30}' --set '<the same at 200 000>'
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '<the disc at fieldOrbitRadius 3, fieldOrbitSpread 2, fieldViscosity 0, 24 000>' --set '<the same at 200 000>'
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '{}' --steps 300
node scripts/step_pair.mjs same <master's text, this block of u_step> --set '{"blackHoleSpin":0.99}' --steps 300
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
node scripts/step_pair.mjs compile <master's text of the past> <this text of the past> --rounds 3
node scripts/lab.mjs shaders   (here and in a worktree of master)
```

## The merger rings in five modes (2026-12-09)

The hole two leave rings in its five l = 2 modes about its spin (`turnRing`), and the composite's wave block
and the sheet read it as they read a struck hole's: five terms of `ringTone` a pixel, each an exponential, a
cosine and a sine of the time the wave left, where master's merger read one turning oval (one exponential, a
cosine and a sine of one phase). A struck hole's five terms are as they were, and nothing of it runs while
no hole rings. The card was the integrated one (AMD Radeon, ANGLE on D3D11), whose clock answers no query,
so the composite and the sheet alone were timed by reading back, eight draws after one, at 1920×1080,
master (`acd252b`) and this build named three times each in one turn. The merger: two equal holes one from
the start (Distance 0), Orbit Speed 0.05, Waves 13, Wobble Size 0.1, Sheet 0.6, both spinning 0.8 in the
plane they circle, no field, timed 6 to 11 s after it, its wave out over the whole frame (fading by e in
6.7 s). Microseconds a frame, master's three runs → this build's:

| Scene | The composite | The sheet |
|---|---|---|
| A merger ringing, 6 to 11 s after it | 6 514, 6 444, 6 526 → 7 128, 6 502, 6 815 | 356, 370, 372 → 496, 400, 409 |
| The defaults | 2 498, 2 579, 2 541 → 2 523, 2 537, 2 666 | (off) |

- **The composite while a merger rings**: a median of 6 815 µs against 6 514, 1.046 of master's, some
  300 µs a frame at 1080p for the four tones more a pixel; the runs lie 0.996 to 1.106 of master's.
- **The sheet**: a median of 409 µs against 370, 1.106 of master's, 39 µs.
- **The defaults**, where no hole rings: 0.999 of master's by the medians, within each other's spread.
- **The step's cold compile**: its text loses the sheet's merger branch, 696 characters, and gains a
  `max` in `ringTone`. Against master's text in two runs of four rounds each (`step_pair.mjs compile`), it
  was the slower in five rounds and the faster in three, medians 13.0 s against 11.6 and 26.4 s against
  26.2, where master's text, named twice in the second run, lay 0.4 to 6.0 s from itself in a round. The
  ring modes of c549d7e had made the step slower than db15745's in two rounds of seven.
- The runs drew 11 to 14 frames a second while the merger rang and 27 to 30 at the defaults, the reads'
  waits stalling the frames.

```
node scripts/bench.mjs passes <acd252b> <this> <acd252b> <this> <acd252b> <this> --readback 8 --readback-passes composite,sheet --set '{"companionSize":1,"companionDistance":0,"companionSpeed":0.05,"companionWaves":13,"ringdownAmplitude":0.1,"gridSheet":0.6,"blackHoleSpin":0.8,"spinTilt":90,"companionOwnSpin":0.8,"companionSpinTilt":90,"companionPrecession":0,"fieldEnabled":false}' --set '{}'
node scripts/step_pair.mjs compile <db15745's text> <c549d7e's> <90bc655's> --rounds 3
node scripts/step_pair.mjs compile <db15745's text> <c549d7e's> <90bc655's> <this on 90bc655> --rounds 4
node scripts/step_pair.mjs compile <acd252b's text> <this on acd252b> <acd252b's text again> --rounds 4

## Where a width's frame time ends it (2026-12-09)

The widths `65a1f3e` left open for frame time, a quad the card stamps for every particle or piece of a line,
end where the pass that draws them takes a 60 Hz frame (16.7 ms) by itself: the width between the two measured
round it at which a straight line between them reaches 16.7 ms, rounded down. The card was the machine's
integrated one (AMD Radeon(TM) Graphics, 0x1681, Chrome on ANGLE's D3D11), whose clock answers no query, so the
pass that draws each width was timed alone by reading back, eight draws after one, at 1920×1080 and a pixel
ratio of 1, each knob's scene with its effect on and the rest at the defaults; the build had the sliders'
ranges widened, since a value past a top is held at it: `dbefeee` for the lines, the marks, the flows and the
orbits, which F2 left as they were, and this change on `acd252b` (F2) for the strokes' stamp, which F2 made a
particle's light laid over the capsule it sweeps, measured again once a frame's strokes went into a layer
cleared for the frame ("The stamp's time, part by part"). Microseconds a frame, width: time:

| Knob | Its scene | Pass | Widths in CSS px: µs | The top |
|---|---|---|---|---|
| Sheet Line | Sheet 0.85 | sheet | 1.25: 672; 12: 820; 48: 2 084; 128: 15 190; 160: 18 331; 192: 21 034; 384: 79 524; 512: 196 407 | 140 |
| Photon Width | Front Photons, Front Run 12 | photons | 8: 181; 32: 807; 160: 12 699; 192: 15 616; 224: 23 789; 512: 101 164; 768: 351 143 | 192 |
| Field Line Width | Front Field 6 and its line | photons | 12: 1.4; 48: 109; 576: 13 491; 704: 20 309; 1 200: 54 725; 2 400: 276 100 | 630 |
| Axis Width | Spin Axis, spin 0.9 | marks | 48: 68; 576: 11 391; 704: 16 148; 1 200: 39 545; 2 400: 96 438 | 710 |
| Ring Width | Drag Rings, spin 0.9 | marks | 48: 48; 640: 15 170; 768: 16 492; 1 200: 45 643; 2 400: 86 100 | 770 |
| Path Width | Light Path | marks | 48: 30; 1 200: 8 621; 1 792: 13 089; 2 048: 14 341; 2 400: 22 979 | 2 140 |
| Straight Width | Straight Path | marks | 48: 26; 1 200: 9 493; 1 664: 11 589; 1 920: 12 785; 2 400: 25 095 | 2 070 |
| a flow's Size | Flow A 1.8, 6 000 particles | flows | 20: 1 894; 80: 12 961; 88: 16 762; 96: 18 391 | 87 |
| Particle Size | 3D, the default; Base Speed 0.25 | stamp | 64: 9 157; 96: 14 120; 128: 22 886; 160: 33 471 | 76, the picture's; frame time's at 105 |
| Particle Size | flat; Base Speed 0.25 | stamp | 96: 9 002; 128: 14 125; 192: 28 936 | 3D's |
| Min Size | 3D; Base Speed 0.25 | stamp | 32: 10 947; 48: 17 508; 64: 26 522; 80: 36 120 | 45 |
| Min Size | flat; Base Speed 0.25 | stamp | 48: 11 941; 64: 18 994; 96: 33 180 | 3D's |
| Size Spread | 3D, the default; Base Speed 0.25 | stamp | 0.5: 976; 4: 1 691; 6: 3 218; 7: 7 186; 7.99: 25 516 | 7.51 |
| Beam Width | Beams, Beam Run 6 | photons | 12 and 48: under the clock; 1 200: 196; 2 400: 1 963 | 2 400, the frame's reach |
| Path Arrow, Turn Arrow Head, Ring Head | their lines | marks | 40 to 2 400: under the clock | 2 400, the frame's reach |
| Orbiting Star Size | 8 stars | orbits | 80: 88; 1 200: 402; 2 400: 7 495 | 2 400, the frame's reach |

- **A discrete card holds wider**: the passes are the pixels the quads cover, so a card with more of them
  draws the same widths in a fraction of the time, and every other pass of a frame comes on top of these.
  On the RTX 3070 the lines take a fifth to an eighth of this card's time and the stamp a tenth, and the
  ends were measured again there ("Where a width's frame time ends it, on the RTX 3070").
- **A read back is good to about a millisecond**: the sheet at its default lines read 216 to 1 412 µs across
  the runs that timed another pass beside it (once −1 519), so a time of 10 ms and more, where the tops were
  read, carries a few percent of it.
- **Reading back stretches the strokes**: the page draws a handful of frames a second, so its frames are long
  (Frame Pacing's frameScale, held at 6) and so are its strokes, six times a 60 Hz frame's. F2's stamp covers
  the whole capsule a stroke sweeps, so it was timed at Base Speed 0.25, a sixth of the default, where a frame
  read back draws a stroke as long as a 60 Hz frame draws at the default speed: at the default speed it read a
  fifth more (16 032 µs at 64 px in 3D against 12 631); `baseSpeed` 45 made the strokes 180 times a 60 Hz
  frame's (bench.mjs's header).
- **F2's stamp takes five times the brighter-of-two's** at the same widths: at the default speed Particle Size
  64 in 3D took 2 952 µs on `dbefeee` and 16 032 on `acd252b`, Min Size 32 3 371 and 16 152, so the tops moved
  from 199 and 118, read on `dbefeee`, to 76 and 35. Particle Size's picture stops at 76: a disc lays light
  as its area, half the frame is white there, and 152 moves the frame 24% as much as the default to 76 does.
- **Strokes laid into a layer cleared for the frame take 0.58 to 0.70 of F2's** at these widths: in the same
  turn's queue F2's stamp (`c842a6f`, ranges widened) read 15 901 µs at Particle Size 64 and 23 668 at 96 in
  3D, Min Size 15 740 at 32 and 25 623 at 48, and this one 9 157, 14 120, 10 947 and 17 508, so frame time
  ends them at 105 and 45: Min Size's top is 45, and Particle Size's stays at 76, where its picture stops
  first (the earlier of two ends holds, as Path Field's below). A width read back draws the stamp eight
  times more into the frame's layer it lit first, which a frame's one draw into a cleared layer does not, so
  the ends are on the safe side; and the fade's draw that adds the layer into the trails comes on top, the
  same at any width.
- **Size Spread spreads the widths 2 to the power of itself each way**, so the pixels it stamps grow as
  4^s / s and frame time ends it first, at 7.51 (this change's build, the stamp read as above): its own
  range, where its widths reach Size's whole range, 0.3 to 76 px, from any Size, comes later, at log2(76 /
  0.3) = 7.99. The straight line between 7 and 7.99 lies above the curve, so 7.51 is on the safe side.
- **No context was lost** climbing to 2 400 px a line and 640 px a particle, where `65a1f3e`'s stills lost it
  twice (1 590 px particles, 2 400 px lines), each width drawn for every knob before the next.
- **The light path's tracer is no frame cost since B8**: it takes 2 to 4 ms at any Path Field up to 2 560,
  where it took 15 ms at 160 and 39 at 240 before, so Path Field's top is where its picture stops (50).

```
node scripts/bench.mjs passes <dbefeee, ranges widened> --readback 8 --readback-passes sheet,photons,marks,orbits,flows --seconds 2 --set '{"gridSheet":0.85,"gridLine":128}' --set '{"gridSheet":0.85,"gridLine":160}' ...
node scripts/bench.mjs passes <this change on acd252b, ranges widened> --readback 8 --readback-passes stamp --seconds 2 --set '{"baseSpeed":0.25,"particleSize":64}' --set '{"baseSpeed":0.25,"particleSize":96}' ...
node scripts/bench.mjs passes <the stamp into a cleared layer, ranges widened> --readback 8 --readback-passes stamp --seconds 2 --set '{"baseSpeed":0.25,"particleSize":64}' ... --set '{"threeD":false,"baseSpeed":0.25,"particleSizeMin":96}'
node scripts/bench.mjs passes dist --readback 8 --readback-passes stamp --seconds 2 --set '{"baseSpeed":0.25,"particleSizeSpread":0.5}' --set '{"baseSpeed":0.25,"particleSizeSpread":4}' ... --set '{"baseSpeed":0.25,"particleSizeSpread":7.99}'
node scripts/bench.mjs passes <c842a6f, ranges widened> --readback 8 --readback-passes stamp --seconds 2 --set '{"baseSpeed":0.25,"particleSize":64}' --set '{"baseSpeed":0.25,"particleSize":96}' --set '{"baseSpeed":0.25,"particleSizeMin":32}' --set '{"baseSpeed":0.25,"particleSizeMin":48}'
```

## The stamp's time, part by part (2026-12-09)

F2's stamp and fade ("Light that adds" above) read 1.8 to 6 times master's. Where that time goes, measured
with variants of one build: the paused page stepped at 60 Hz from one seed (`space.step`), so every variant
draws the same strokes, each variant read from a global the harness sets before the page's scripts, all of a
table in one turn, two or three rounds each. The card was the integrated one (AMD Radeon 680M, ANGLE on
D3D11, 1920×1080), whose clock answers no query. A draw was timed by reading back (eight draws after one),
and a whole step by the page's clock: 300 steps in one call, no draw read, the card waited for by a fence
before and after. A stamp's draw lays 23 200 strokes over 237 000 pixels of their quads at the defaults
(24 000 particles) and 96 700 over 985 000 at 100 000.

The stamp's draw, µs a step, each round:

| The stamp | 24 000 | 100 000 |
|---|---|---|
| F2 as it stands | 1 279, 1 353, 1 368, 1 383 | 5 938, 5 945, 5 953, 5 981 |
| Its disc's area by a table in place of `asin` | 1 333, 1 342 | 5 927, 5 967 |
| By a cheaper closed form | 1 426, 1 428 | 6 051, 6 071 |
| A flat disc, no arithmetic | 1 499, 1 540 | 6 503, 6 527 |
| Its fragments run and write nothing | 83, 234 | 895, 896 |
| Into 8 bits, light added (out by the law) | 871, 894 | 4 353, 4 354 |
| Master's kind: 8 bits, the brighter of two | 717 to 804, six rounds | 4 077 to 4 198, six rounds |
| Two draws, a target each | 1 297, 1 411 | 6 585, 6 645 |
| The quad cut at the disc's edge, `STROKE_REACH` 0.0625 (out by the law) | 1 139, 1 173 | 5 092, 5 107 |
| The quad's margin a 32nd | 1 242, 1 277 | 5 878, 7 224 |
| A disc under a pixel drawn its own size | 1 299, 1 367 | 5 726, 6 633 |
| Pixels of no light discarded (17% of them), against the same build | 1 140 to 1 353 against 1 148 to 1 333 | 5 832 to 5 934 against 5 880 to 5 945 |
| Trails in R11F_G11F_B10F (out by the law) | 1 049, 1 078, 1 151 | 4 661, 4 686, 5 075 |
| Into a layer cleared for the frame, half floats, with its fold | 797 + 109, 808 + 130 | 4 668 + 185, 4 674 + 199 |
| The same in R11F_G11F_B10F (this change) | 602 + 110, 712 + 132 | 3 946 + 179, 4 177 + 231 |

- **The arithmetic is not the cost**: a table, a cheaper form or none at all leave the stamp where it was,
  and its fragments with nothing written take 83 to 234 µs of 1 300 and 895 of 5 950.
- **The cost is blending into the lit trails**: a stroke blended into the half floats has the card read back
  every pixel it covers, in the order the particles come, from a layer whose pixels other strokes lit. Eight
  bytes a pixel against master's four: 8 bits with the same light took 0.65 and 0.73 of F2's stamp.
- **The second target costs nothing measurable**: the layer in front of the holes stays black where nothing
  stands there, and two draws of a target each cost more than one of two.
- **The quad**: only a cut that drops light pays. Cut at the disc's edge it took 0.85 of the stamp, and lost
  the light of a disc's outer rows, 14% of a 1 px disc's.
- **A layer cleared for the frame**: a stroke's pixels come for nothing until a stroke has been there. The
  frame's strokes there and the layer added into the trails in one draw over the screen took 0.67 to 0.69 of
  F2's stamp at the defaults and 0.82 at 100 000 in half floats, 0.52 to 0.62 and 0.69 to 0.74 in
  R11F_G11F_B10F, half the bytes.
- **The draws' own reads mislead for a pass over the screen**: a pass drawn again eight times is timed over
  what its first draw left. F2's fade read 160 to 400 µs a draw and the fold 100 to 1 300, by how busy the
  card's clock was kept, where a whole step without four of F2's fades in five was 2 ms shorter. A whole
  step tells what the frame costs.

A whole step by the page's clock, µs, each round:

| The build | 24 000 | 100 000 |
|---|---|---|
| F2 as it stands (master `26d837e`) | 4 057, 4 518, 4 645 | 11 909, 12 099, 12 459 |
| The fade owed, taken once it comes to a halving | 2 325, 2 510, 3 145 | 9 276, 9 313, 9 441 |
| And the strokes into a layer of half floats cleared for the frame | 2 186, 2 655, 2 688 | 9 272, 9 408, 9 649 |
| And that layer in R11F_G11F_B10F (this change) | 2 232, 2 428, 2 437 | 8 455, 8 613, 12 955 |
| Trails in R11F_G11F_B10F (out by the law) | 1 972, 2 028, 2 036 | 7 739, 7 746, 7 868 |
| Master's kind: 8 bits, the brighter of two | 1 869, 1 894, 2 343 | 8 205, 8 291, 8 523 |

- **The fade over the screen every frame was most of what F2 added**: it reads and writes the half floats of
  both layers at every pixel. Owed and taken once it comes to a halving, a fifth as often at the defaults,
  the whole step takes 0.56 of F2's at 24 000 and 0.77 at 100 000, by the medians.
- **The strokes into a cleared layer** gain nothing more in half floats, where its fold over the screen every
  frame costs what the stamp saves, and in R11F_G11F_B10F take 0.97 of the owed fade's step at 24 000 and
  0.92 at 100 000. Against master's kind the whole step is then 1.28 and 1.04 times its median, where F2's
  was 2.39 and 1.46.
- **Trails in R11F_G11F_B10F** would be the cheapest, and leave the law: 7 bits (6 in blue) hold a slow
  trail's light against the light each frame adds no better than the steady light within 15 to 39% at
  Trail Fade 0.03 and 37 to 78% at 0.01 on a 240 Hz display, the fade owed (a model of the card's rounding).
  A frame's light alone rounded to them keeps it within 1.3% at every Trail Fade.
- A layer of a frame's light is cleared, 4 bytes a pixel at the scene's size twice: 16.6 MB at 1080p and 36
  MB at the pixel budget, which no copy of the scene carries.

`bench.mjs passes --rate 60`, master (`26d837e`, F2) and this change on it named three times each in one turn,
the stamp, the fade and the composite read back, eight draws after one, and a whole step by the page's clock;
the operator's screen played the lab film meanwhile, master beside this change at 100 000 particles each.
Microseconds a frame, master's three runs → this build's:

| Scene | The stamp | The fade | The composite | A whole step |
|---|---|---|---|---|
| The defaults, 24 000 particles | 1 487, 1 170, 1 299 → 918, 953, 979 | 214, 161, 161 → 121, 116, 107 | 3 108, 2 597, 2 590 → 2 619, 2 581, 2 577 | 5 273, 4 185, 4 658 → 2 284, 2 497, 2 510 |
| 100 000 particles | 5 980, 5 911, 5 900 → 4 697, 4 658, 4 644 | 297, 290, 294 → 181, 164, 167 | 2 613, 2 559, 2 566 → 2 578, 2 577, 2 564 | 12 317, 12 231, 12 234 → 9 277, 9 122, 8 598 |

- **A whole step takes 0.54 of F2's at 24 000 and 0.75 at 100 000**, by the medians, as in the lab.
- **The stamp** read back takes 0.75 and 0.79 of F2's: its seven draws after the first go into the frame's
  layer the first lit, where a frame's one draw finds it cleared.
- **The fade** draws every frame in both: F2's takes its share, this one adds the frame's layer and takes
  its share a fifth as often at the defaults.
- **The composite** is the same pass in both, within each other's spread.
- The three passes' reads add up to more than a whole step at 24 000 (3 648 to 3 663 µs against 2 284 to
  2 510): under the reads' stalls the card clocks lower.

```
node stamp_lab.mjs (throwaway: variants of one build, a stamp's and a fade's draw read back, a whole step
  by a fence) --rounds 3 --set '{}' --set '{"numParticles":100000}' <variants>
node stamp_lab.mjs --rounds 3 --steps 0 --wall 300 --set '{}' --set '{"numParticles":100000}' <variants>
node scripts/bench.mjs passes <26d837e> <this> <26d837e> <this> <26d837e> <this> --rate 60 --readback 8 --readback-passes composite,stamp,fade --set '{}' --set '{"numParticles":100000}'
```

## Kerr's law written out once (2026-12-09)

E5 (`cf64860`) took the step's cold compile from 12.2 to 23.0 s (medians) and its past's from 53.2 to 84.2 s.
The card's compiler (ANGLE's HLSL, then the D3D compiler, FXC) writes a function out again at each of its
calls and a loop of a count it knows out again for each of its passes. Counted offline, the same at every
run: ANGLE's HLSL of each text (`WEBGL_debug_shaders`), its three placeholders for the link filled with the
step's record, compiled by `D3DCompile` of Chrome's own `d3dcompiler_47.dll` as ANGLE calls it (`vs_5_0`,
flags `0xC000`, `ANGLE_ENABLE_LOOP_FLATTEN`), and the instruction slots its disassembly counts.

| The step's text | Instruction slots | Loops the compiler kept |
|---|---|---|
| Before E5 (`a951333`) | 4 865 | 10 |
| E5 (`cf64860`) | 5 723 | 11 |
| E5, its four loops over the holes to a count the compiler is not told | 5 422 | 15 |
| The same, the secant's miss asked at one call: this change on `cf64860` | 5 369 | 15 |
| Master (`35ebc31`) | 5 588 | 11 |
| This change on it | 5 231 | 15 |

- **Where Kerr's law was written out twice.** `stepSpace` runs four loops over the holes, `for (int k = 0; k <
  2; k++)` with the second pass skipped where there is no second hole: the compiler wrote each out twice, and
  three of them (the turn that closes a piece, the pull that closes it, and the constants, clock, pull and turn
  that open the next) each hold a copy of Kerr's law. They now run to `holes`, 1 or 2 as the scene has a second
  hole, a number the compiler is not told, so it keeps them as loops: 301 slots fewer. The birth's secant
  (`orbitSpeed`) asked `orbitMiss` once for its guess before its loop and once in it; the guess's is asked in
  the loop's first pass: 53 fewer.
- **Every number stays**: `step_pair.mjs same` against master's text writes the same bytes in six scenes of the
  step, 69.0 M floats in 125 steps at the defaults, 70.1 M round Spin 0.99, 67.9 M of matter born in orbit
  round Spin 0.9, 71.8 M of a disc 0.2 to 3.0 radii out, 67.9 M round two spinning holes and 70.1 M with matter
  on the sheet, in orbit and as a gas, in 1.000, 1.080, 1.000, 1.038, 1.040 and 1.087 of master's step; and of
  the past's text in three, 69.6 M, 68.4 M and 66.8 M floats.
- **The cold compile**, `step_pair.mjs compile` of the four texts in turn, three rounds, the order turning, on
  the integrated card while other agents' checks took their turns between the runs, seconds:

| Round | Before E5 (`a951333`) | Master (`35ebc31`) | This change |
|---|---|---|---|
| The step, 1 | 14.7 | 25.0 | 9.6 |
| 2 | 6.6 | 13.0 | 12.7 |
| 3 | 6.6 | 20.9 | 11.5 |
| Median | 6.6 | 20.9 | 11.5 |
| The past, 1 | 42.5 | 50.6 | 42.5 |
| 2 | 71.4 | 60.1 | 63.4 |
| 3 | 75.2 | 142.6 | 84.9 |
| Median | 71.4 | 60.1 | 63.4 |

  The step compiles shorter than master's in every round, 0.38, 0.98 and 0.55 of it. The past shows no
  difference from master's that every round does; the machine's load doubled one text's seconds from round to
  round.
- **The remainder** is Kerr's arithmetic at the places the law asks it, once each: the turn that closes a piece
  and the one that opens the next (`kerrTurn`), the pull of each kick and of the secant's miss (`kerrPull`,
  through `spunPull`), the body's constants of the opening kick, of the miss and of the two tests of a bound
  orbit (`kerrHeld`; the gas's before the loop and the heat's after it, each of a state of its own), the clock
  (`kerrClock`) and the light's climb (`kerrLapse`): 504 slots over the text before E5 on `cf64860`, 10.4% of
  it. Taken out of the text one place at a time, the closing turn is 53 slots, the closing pull 73, the
  opening 195, the two tests of a bound orbit 178 and the secant 125, where the text before E5 had
  Schwarzschild's term and Lense-Thirring's turn in their stead.

```
node scripts/step_pair.mjs same <master's text, 35ebc31> --dist <this build> --set '{}' --set '{"blackHoleSpin":0.99}' --set '{"blackHoleSpin":0.9,"fieldOrbit":0.5,"then":{"fieldOrbit":1}}' --set '<the disc 0.2 to 3.0 radii out round Spin 0.9>' --set '{"companionSize":4,"companionOwnSpin":0.9,"blackHoleSpin":0.9,"fieldOrbit":0.5,"then":{"fieldOrbit":1}}' --set '{"gridRide":0.5,"blackHoleSpin":0.9,"fieldCollisions":4,"fieldOrbit":0.5}'
node scripts/step_pair.mjs same <master's text of the past> --dist <this build> --set '{"blackHoleSpin":0.99}' --set '{"blackHoleSpin":0.9,"fieldOrbit":0.5,"then":{"fieldOrbit":1}}' --set '<the two spinning holes>'
node scripts/step_pair.mjs compile <a951333's text> <master's> <this> <the next change's, the sheet's Kerr> --rounds 3
node scripts/step_pair.mjs compile <the same four texts of the past> --rounds 3
```

## Matter on the sheet by Kerr's equatorial law (2026-12-09)

Matter on the sheet round a spinning hole moves by Kerr's geodesic in the equator of the spin's part along the
sheet's normal: `sheetFall` takes at each piece the turn that closes it (`kerrTurn`), the pull that closes it
(`spunPull`) and the constants, clock, pull and turn that open the next, as the space loop does, over loops of
the holes to a count the compiler is not told ("Kerr's law written out once"). Its birth finds the circle's
speed through `orbitSpeed`, at the one call both births share (`orbitBirth`), and its heat and its light's
climb read the last stable orbit and the lapse of that equator (`s_sheetLastOrbit`, `kerrLapse`). The text
grew from 163 292 characters to 173 266 and `u_step` from 30 vec4 to 31.

| The step, ms a step by the page's clock, median (least–most) | Master's text (`945f757`) | This build | This build of master's |
|---|---|---|---|
| The defaults, 24 000 particles, 122 steps | 3.70 (2.6–553.9) | 3.55 (2.4–5.8) | 0.959 |
| Particles on Sheet 1, no spin, 123 steps | 2.6 (1.8–13.2) | 2.7 (1.9–7.3) | 1.038 |
| Particles on Sheet 0.5, a second hole, no spin, 127 steps | 2.7 (1.8–4.6) | 3.0 (2.0–9.7) | 1.111 |
| Particles on Sheet 1, Spin 0.9, Spin Tilt 0, 120 steps | 2.7 (2.0–17.5) | 2.5 (1.8–44.7) | 0.926 |
| Particles on Sheet 1, Spin 0.998, Spin Tilt 0, 125 steps | 2.8 (2.2–11.4) | 2.8 (2.2–7.5) | 1.000 |
| The flight round Spin 0.99, 126 steps | 3.0 (2.2–8.6) | 2.8 (2.1–5.3) | 0.933 |
| A disc 0.2 to 3.0 radii out round Spin 0.9, 123 steps | 2.9 (2.1–11.4) | 2.8 (2.0–6.9) | 0.966 |

- **With no spin the law is master's**: the same bytes where nothing lives on the sheet (67.3 M floats at the
  defaults, 69.6 M round Spin 0.99, and the past's text 67.9 M round Spin 0.99), and on the sheet with no spin
  the bytes of the last digit alone, at most 4.8e-7 apart (9 821 of 67.9 M floats, 27 774 of 70.1 M with a
  second hole, and the past's 13 671 of 67.3 M): its birth's inner edge is now the last stable orbit it is
  handed, divided at run time, where master's divided a constant the compiler folded. A disc in space round
  Spin 0.9 differs in 2 158 of 67.9 M floats, 1.4e-4 at most of a speed of 36: the one call of the births'
  secant is rounded otherwise. Master's text ran on this build's numbers (its `u_step` block put in,
  `s_sheetLastOrbit` and `s_companionSheetLastOrbit` read by none of it).
- **Round a spinning hole** a piece of the sheet's fall takes Kerr's constants, two pulls, two turns and a clock
  where master's took Schwarzschild's pull, and matter Kerr's law keeps nearer the hole takes more pieces; the
  step's time showed no difference that holds: 0.926 of master's at Spin 0.9 and 1.000 at 0.998 here, 1.037
  and 1.091 in a run against `35ebc31`'s text before it, all of the field on the sheet.
- **Its text** is a second copy of Kerr's leapfrog beside the space loop's: 5 563 instruction slots against
  5 231 for the text before it (FXC, counted as in "Kerr's law written out once"; 5 588 before that, on
  `35ebc31`). FXC alone compiled it slower than the text before it in each of three rounds in turn (18.9 to
  29.5 s against 10.1 to 23.4). Chrome's cold compile of the step, which the page waits for, shows no
  difference that every round does, in two runs of the texts in turn: 15.6, 11.5 and 11.1 s against 9.6, 12.7
  and 11.5 for the text before it; then 16.4, 12.7, 13.4 and 9.8 against 13.2, 18.1, 11.6 and 8.5 for it and
  11.4, 11.4, 15.7 and 8.4 for the same text again (medians 13.0, 12.4 and 11.4). The step of the newborn's
  past, which nothing waits for, compiles longer in every round of both runs: 54.8, 148.1 and 96.7 s against
  42.5, 63.4 and 84.9; then 88.7, 60.4, 74.4 and 46.1 against 62.1, 49.2, 61.4 and 44.4, and 53.2, 42.8, 53.8
  and 38.0 for the same text again (medians 67.4, 55.3 and 48.0), a fifth to two fifths longer.
- **Folded into one loop of passes**, so that each of Kerr's functions stood once in its text, the fall counted
  5 695 slots against 5 702 (on `cf64860`) and compiled slower than the plain fall in each of three rounds of
  FXC (21.8 to 34.4 s against 18.9 to 29.5): a call written twice at two kicks is not what the compiler pays
  for, and the fall keeps its plain three loops.

```
node scripts/step_pair.mjs same <master's text, 945f757, this block of u_step> --dist <this build> --set '{}' --set '{"gridRide":1}' --set '{"gridRide":0.5,"companionSize":4}' --set '{"gridRide":1,"blackHoleSpin":0.9,"spinTilt":0}' --set '{"gridRide":1,"blackHoleSpin":0.998,"spinTilt":0}' --set '{"blackHoleSpin":0.99}' --set '<the disc 0.2 to 3.0 radii out round Spin 0.9>'
node scripts/step_pair.mjs same <master's text of the past, the same block> --dist <this build> --set '{"blackHoleSpin":0.99}' --set '{"gridRide":1}'
node scripts/step_pair.mjs compile <a951333's text> <master's> <the change before> <this> --rounds 3
node scripts/step_pair.mjs compile <the change before> <this> <the change before again> --rounds 4
node scripts/step_pair.mjs compile <the same three texts of the past> --rounds 4
```

## The step's clock at a piece's middle (2026-12-09)

The field's step takes Far Clock's pace, and round a spinning hole the rate of s, where a piece's move is
halfway: while a clock changes, three rounds of it a piece (where the piece starts, which bounds the piece,
then twice at its middle) where it took one (docs/scene.md, "A step is a half kick, the move and a half
kick"); the sheet's loop the same. Each clock stands once in the text, in a loop of a count the compiler is
not told. The card was the machine's integrated one (AMD Radeon, Chrome on ANGLE's D3D11), with other
agents' work on it; master's text was af4e4334's.

| The step, ms a step by the page's clock, median (least–most) | Master's text | The middle clock | Of master's |
|---|---|---|---|
| The defaults (Far Clock 1), 24 000 particles, 124 steps | 3.3 (2.6–14.8) | 3.0 (2.3–14.7) | 0.909 |
| Spin 0.9, 24 000, 129 steps | 2.6 (1.9–4.7) | 3.0 (1.7–5.2) | 1.154 |
| Particles on Sheet 0.5, 24 000, 125 steps | 2.7 (1.8–4.7) | 2.6 (1.8–5.5) | 0.963 |
| The defaults at frameScale 6 (a cap of 10), 401 steps | 2.9 (2.0–9.5) | 2.9 (2.2–7.5) | 1.000 |
| 200 000 particles (176 000 on the page), 166 steps | 14.8 (13.3–37.3) | 15.25 (13.6–30.2) | 1.030 |
| The step's cold compile, three rounds of each in turn | 10.3–12.2 s, median 11.0 | 10.6–16.8 s, median 10.6 | within each other's ranges |

At the defaults, at frameScale 6 and on the sheet the two clocks a piece more cost nothing the page's clock
tells: the record read and written is still the step's work. Round a spinning hole, where Kerr's clock is
the longer arithmetic, a step read 1.154 of master's, and 1.048 in a run on the base before (92282f2): up
to a sixth more there, on a busy card.

On the card's clock, on 10.12.2026 on the RTX 3070, back in the machine: `bench.mjs passes` with the build
before (`e5c9f3a`, whose step is af4e4334's text cut into one more part) and this one (`6d557a8`), in turn
twice, then twice more in the other order, other agents at work beside them. Microseconds a frame of the
step's pass, in the order run:

| Scene | Before | The middle clock |
|---|---|---|
| Spin 0.9, 24 000 particles | 42.6, 42.7, 41.3, 44.8 | 46.7, 47.8, 44.9, 45.5 |
| The defaults, 24 000 | 34.6, 186.1, 177.4, 191.7 | 138.1, 233.1, 179.8, 204.6 |
| Particles on Sheet 0.5, 24 000 | 135.0, 149.7, 275.3, 189.7 | 119.9, 251.1, 151.4, 165.9 |
| 200 000 particles | 134.7, 297.8, 268.5, 364.8 | 273.7, 279.1, 257.8, 268.9 |

- **Round a spinning hole the middle clock costs the step's pass 1.08 of what it cost**, by the medians,
  46.1 µs against 42.65: some 3.5 µs a frame at 24 000 particles, and the runs of the two builds never
  overlap but once (44.8 against 44.9). Those runs, at some 780 frames a second, read within 4 µs of each
  other throughout.
- **The other three scenes tell nothing**: the card was busy beside them, the defaults reading 35 to 233 µs
  in one build, so the two builds stand inside each other's spread there.

```
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{}' --set '{"blackHoleSpin":0.9}' --set '{"gridRide":0.5}' --steps 120
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{"frameRateCap":10}' --steps 400
node scripts/step_pair.mjs same <master's text> --dist <this build> --set '{"numParticles":200000}' --steps 120
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
```

## A paused film's turn, its tail from the trails' brightest (2026-12-09)

A paused film's turn draws its frame again: the frames whose light the trails still hold are stepped from a
copy through the viewer's camera (docs/films.md, "The film mode is a video player first"). F2's half floats
made that tail 159 frames at Trail Fade 0.15, from where the most light a half float can hold would be dark
(25 with the 8-bit trails before them); it begins now where the trails' own brightest light is dark, which a
pass reads (`brightest` in the renderer, `makeTail` in `createLivePlayer`). Timed by a scratch page of the dev
server that plays a film in the film mode's live player at its own size, seeks, lets the tail be made and
turns the camera: `945f757` from a worktree of its own and this change, run by run in one turn of the
machine, at 1080p on the integrated Radeon 680M (Chrome on ANGLE's D3D11), the operator's screen playing a
lab film beside them. A turn is the time from the turn to the picture on the stage, a pixel of it read back
(nine turns; five on `immersion`); a drag turns the camera every 5 ms for 3 s and counts the pictures.

| Film, second, turn | Tail, frames: `945f757`, this | A turn, ms, median (least): `945f757`, this | A drag, pictures a second |
|---|---|---|---|
| `three_d` 20 s, (35°, 12°) | 159, 2 | 63 (63), 36 (27) | 15.3, 21.4 |
| `three_d` 20 s, (5°, 2°) | 159, 2 | 199 (185), 35 (26) | 4.8, 36.7 |
| `three_d` 5 s, (5°, 2°) | 159, 129 | 824 (819), 581 (547) | 1.0, 1.7 |
| `immersion` 20 s, (35°, 12°) | 308, 245 | 1 961 (1 881), 1 564 (1 552) | 0.5, 0.6 |

- **The tail follows the light**: `three_d` at 20 s holds none in its trails (both layers read 0: what it
  shows there is drawn anew each frame), so its tail is the margin's two frames; at 5 s the
  trails' brightest is 469 and the tail 129 frames, from the frame on screen's brightest doubled; on
  `immersion` at 20 s (60 000 particles, Trail Fade 0.08) 80, and 245 frames where the most light a half
  float holds took 308.
- **The pass** reads 16 to 38 ms a time on this card, the readback's wait for the card included: twice
  for a tail, once on the frame on screen and once where the tail begins, and never for a frame. It keeps a
  target of 120 x 68 half floats (64 KB) and a row of floats to read it into (130 KB); the copies hold what
  they held, 420 MB at `three_d`'s 20 s.
- **Making the tail** took 0.4 to 0.6 s after the frame settled on `three_d` at 20 s, 3.4 to 4.1 s at 5 s
  and 4.2 to 5.9 s on `immersion`, stepped in slices of `FILL_PAUSED_MS` beside the copies taken further
  (`945f757` has no word of when its tail is ready, so it is not timed there).
- **Every picture is the film's turned from its first frame**: turned (5°, 2°) and back, `three_d` at 5 s
  is 0 pixels from a player turned so since frame 0, and its own frame; `immersion` at 20 s 60 pixels a
  level apart, and back 0; `three_d` at 20 s 9 pixels a level apart near the holes, turned (35°, 12°) 13 as
  on `945f757`; zoomed 1.05 and 1.5 at 5 s, 12 and 30 pixels a level apart. On `945f757` the turn of (5°,
  2°) at 20 s stood 286 337 pixels up to 3 levels from it: the first step from the copy took the turn for a
  swing and the bank leaned into it, a lean a tail of 159 frames of that film's slow time did not outlast;
  the copy's camera is moved by the turn now (`turnBefore` in the scene).
- **What the bench cannot tell apart**: the reference players, drawn whole in the page after the live one,
  laid a caption's plate up to 10 levels apart on 12 801 pixels from one run to the next, where the live
  player's pictures were the same bytes in every run; those runs are left out of the pixels above.

```
node tail_lab.mjs <worktree> '[{"port":5200,"film":"three_d","second":20,"look":[5,2,1],"turns":9,"dragSeconds":3,"check":true}, {"port":5203, ...}]'
```
(a scratch driver of `films/_lab_tail.htm` on two dev servers, `node scripts/screen.mjs dev` in each worktree; not kept)

## A merger rings as SEOBNRv5HM rings (2026-12-09)

The hole two leave rings in SEOBNRv5HM's seven modes about its spin (`merger_ring.ts`). The composite's wave
block and the sheet read its wave from a table of 512 samples on a texture unit of its own (`mergerWave`:
four samples of three texels each, joined by a cubic, and eleven harmonics of the angle summed along the
direction), where master's merger summed five `ringTone` terms a pixel; the horizon's outline is its mean and
five harmonics, where master's was one quadratic form. A struck hole's terms are as they were, and nothing of
the table is read while no merger's wave is out. The card was the integrated one (AMD Radeon, ANGLE on
D3D11), whose clock answers no query, so the composite and the sheet alone were timed by reading back, eight
draws after one, at 1920×1080, master (`9e65cf1`) and this change on it named three times each in one turn
(master's commits since, to `0b1954f5`, touch the field's step alone, which these scenes run without), in
the last row's merger: two equal holes one from the start (Distance 0), Orbit Speed 0.05, Waves 13, Wobble
Size 0.1, Sheet 0.6, both spinning 0.8 in the plane they circle, no field, in 3D, timed 6 to 11 s after it
with its wave out over the whole frame. Microseconds a frame, master's three runs → this build's:

| Scene | The composite | The sheet |
|---|---|---|
| A merger ringing, 6 to 11 s after it | 6 598, 6 501, 6 557 → 6 642, 6 572, 6 663 | 689, 749, 693 → 689, 784, 706 |
| The defaults | 2 657, 2 654, 2 657 → 2 233, 2 667, 2 647 | (off) |

- **The composite while a merger rings**: a median of 6 642 µs against 6 557, 1.013 of master's, 85 µs a
  frame at 1080p for the table's twelve reads and the cubic a pixel in place of five tones; this build's
  runs lie 1.002 to 1.016 of master's median, master's own 0.991 to 1.006.
- **The sheet**: a median of 706 µs against 693, 1.018 of master's, within its runs' spread (master's own
  0.994 to 1.081 of its median).
- **The defaults**, where nothing rings: 0.996 of master's by the medians (the one run of 2 233 µs the
  fastest of all six).

The main thread is not the card's, and `bench.mjs page` read it as noise on this machine (0.42 to 7.71 ms a
frame for master in three runs of the same scene), so `advance` itself was timed in Node 24 on the laws'
stand-in for the context (`sceneOf` of `scripts/laws/stand_in.mjs`), master (`0b1954f5`) and this change on
it in turn, three runs each, in the same merger at four Orbit Speeds. A run is the median of nine mergers,
each a scene of its own timed over the frames both builds' waves are out (master's fades sooner: frames 300
to 2 400 of its 2 473 at Orbit Speed 0.05, 100 to 800 of 859 at 0.15, 20 to 160 of 174 at 1, 8 to 78 of 83
at 4; this build's are out 3 199, 1 101, 210 and 92), after 1 000 frames that warm the JIT. The last column
is this build with the sky's rows laid whole every frame the camera moves, as they were before the window.
Microseconds a frame, the three runs of each:

| The merger | master | This build | Laid whole every frame |
|---|---|---|---|
| 3D, the camera swaying as by default (Hand Float 0.3), Orbit Speed 0.05 | 187, 183, 200 | 329, 326, 293 | 828, 829, 795 |
| The same, Orbit Speed 0.15 | 189, 210, 242 | 342, 322, 399 | 836, 838, 801 |
| The same, Orbit Speed 1 | 233, 230, 255 | 485, 506, 489 | 796, 806, 969 |
| The same, Orbit Speed 4 | 243, 241, 258 | 721, 690, 669 | 824, 917, 1 062 |
| 3D off, the camera still, Orbit Speed 0.05 | 39, 45, 46 | 137, 130, 165 | (laid once) |

- **What this build adds a frame**, by the medians: 0.14 ms at Orbit Speed 0.05, 0.13 at 0.15, 0.26 at 1
  and 0.45 at 4 with the camera swaying, 0.09 with it still; laid whole every frame the table would add 0.64,
  0.63, 0.57 and 0.67 ms. The sky's rows follow the camera, whose sway in 3D moves them every frame, so they
  are laid over the samples the frame's sky can read alone (`layMergerRows`, held every frame of a whole
  merger by `scripts/laws/merger.mjs`): on the mean 11 samples a frame at 0.05, 26 at 0.15, 126 at 1 and 288
  at 4, where the window reaches the whole table in 7 of the wave's 91 frames. With the camera still they are
  laid as the window widens, a sample every nine frames at 0.05. The sheet's rows are laid once a merger,
  and building the hole takes 2.8 ms once (`fitMerger`, `buildMergerRing`).
- **Where the still camera's 0.09 ms go** (V8's sampling profile of this build's frame): a third of the
  frame is Wigner's matrix of the horizon's plane, worked out again every frame from directions that stand
  (`fillWigner` and `smallD` under `layPlane`: 276 elements, and the 32 harmonics at a right angle, which are
  constants), and an eighth the modes at the frame's moment (`termAt`), worked out three times (the
  horizon's shape once, the ring's light twice). Keeping the matrix while its plane stands, the harmonics at
  a right angle as a table and the modes once a frame would take some 50 µs of it; with the camera swaying
  the plane moves every frame, and the last two alone hold, some 20 µs.
- **The repair if a fast pair ever costs a frame** (Orbit Speed 4 and up, where a swaying camera's window
  reaches the whole table, 0.49 ms of laying): fold on the card. The strain's modes about the spin go up once
  a merger as a table of their own (512 samples of 32 complex modes), and a pass of 512 × 3 texels writes the
  sky's rows from them and the plane's 276 weights, handed as uniforms whenever the camera turns: the main
  thread then lays the weights alone, some 20 µs, and the card's pass is microseconds. It costs a program, a
  32-bit float target and a draw in a frame the camera moved.

```
node scripts/bench.mjs passes <9e65cf1> <this> <9e65cf1> <this> <9e65cf1> <this> --readback 8 --readback-passes composite,sheet --set '{"companionSize":1,"companionDistance":0,"companionSpeed":0.05,"companionWaves":13,"ringdownAmplitude":0.1,"gridSheet":0.6,"blackHoleSpin":0.8,"spinTilt":90,"companionOwnSpin":0.8,"companionSpinTilt":90,"companionPrecession":0,"fieldEnabled":false}' --set '{}'
node scripts/bench.mjs page <9e65cf1> <this> --runs 3 --set '<the same merger, "threeD":true>'
```

The main thread's timing is `bench.mjs advance` since 2026-12-09 ("What a merger's ringing keeps from one
frame to the next", below).

## What a merger's ringing keeps from one frame to the next (2026-12-09)

The hole two leave worked out again every frame what stands from one frame to the next ("A merger rings as
SEOBNRv5HM rings", above). Now `merger_ring.ts` keeps a plane's weights (Wigner's matrix of the plane against
the spin, with the harmonics at a right angle) apart for the shape and the wave, each with the plane and the
ring's `version` it was laid for, and the shape's modes with the ring and the moment they were worked out for,
so a frame works them out once where it asked three times; the harmonics at a right angle are a table laid
when the module loads, and Wigner's small d is the same sum of the same numbers, its coefficients laid once
and the powers of cos(beta / 2) and sin(beta / 2) once a matrix (`smallDAt`), where `smallD` worked out the
factorials and both powers for each of the 276 elements. What `advance` hands the composite is the same to
the bit: the hash of every number of the composite a frame, and of the table every fiftieth, over 1 200 frames
of three mergers (3D off, 3D swaying at Orbit Speed 0.15, and q 2.5 at Orbit Speed 1), is the same on both
trees; a law of `scripts/laws/merger.mjs` holds what is kept to what is worked out afresh, to 0, after another
hole, plane, direction or moment and the same hole built again, and fails once the version stops moving.

`advance` timed in Node 24 on the laws' stand-in for the context (`node scripts/bench.mjs advance`), E8's
commit (`ba91981f`) and this change in turn, three runs each, a run the median of nine mergers timed over frames
300 to 2 400 after 1 000 that warm the JIT; the merger is E12's (two equal holes one from the start, both
spinning 0.8 in the plane they circle, Waves 13, Wobble Size 0.1, Sheet 0.6, no field). The machine: AMD Ryzen
7 5700X3D, the card an RTX 3070, which `advance` on the stand-in does not touch. Microseconds a frame:

| The merger | Before | This change | Median |
|---|---|---|---|
| 3D, the camera swaying as by default, Orbit Speed 0.05 | 360.8, 334.8, 328.7 | 253.8, 247.7, 240.3 | 0.740, 87 µs less |
| 3D off, the camera still, Orbit Speed 0.05 | 120.2, 118.5, 117.0 | 46.8, 44.9, 44.7 | 0.379, 74 µs less |
| 3D, swaying, Orbit Speed 1 | 265.0, 292.9, 263.6 | 212.2, 211.3, 197.5 | 0.797, 54 µs less |

- **With the camera still** the shape's plane and the sky's stand, so their weights are laid once a merger,
  and the modes once a frame: 74 µs of 118, where E12 guessed 50 of its 90.
- **With the camera swaying** both planes move every frame and are laid again, but each matrix is the table's
  few products: 87 µs at Orbit Speed 0.05, where E12 guessed 20 from the modes and the harmonics alone. At
  Orbit Speed 1 the window reaches more of the table a frame, whose folding is as it was.
- The runs of a tree lie within 0.93 to 1.11 of their median.

```
node scripts/bench.mjs advance ba91981f . --set '{"companionSize":1,"companionDistance":0,"companionWaves":13,"ringdownAmplitude":0.1,"gridSheet":0.6,"blackHoleSpin":0.8,"spinTilt":90,"companionOwnSpin":0.8,"companionSpinTilt":90,"companionPrecession":0,"fieldEnabled":false,"companionSpeed":0.05,"threeD":true}' --set '<the same, "threeD":false>' --set '<the same, "companionSpeed":1,"threeD":true>' --frames 300-2400

## The lens sees through the scene's camera (D2, 2026-12-10)

The composite measures each pixel from the hole on the plane square to the hole's direction (`seenFromHole`)
and reads the bent ray back through the sky's camera (`cameraPoint`), the stars, the nebula and the grid
along the ray where the picture cannot hold it (`bentRay`). The card was the RTX 3070 (ANGLE on D3D11), its
clock read by `bench.mjs passes` at 1920×1080, master (`8795512e`) and this change named twice each in one
turn, in the default scene (a) and with a blast running (b, Blast Clock 3 s). Microseconds a frame of the
composite:

| Build | (a) default | (b) a blast |
|---|---|---|
| master | 347.4, 356.6 | 366.6, 364.5 |
| the hole's frame worked out a pixel (`normalize`, `cross` in `main`) | 377.6, 393.0, 351.6, 378.4 | 381.6, 384.3, 391.6, 397.2 |
| its master in those turns | 378.5, 369.6, 323.5, 356.1 | 340.1, 364.8, 353.1, 363.3 |
| this build: the frame sent once a frame (`u_holeAhead`, `u_holeRight`, `u_holeDown`) | 334.8, 376.7 | 357.1, 375.1 |

- The frame worked out a pixel cost +15 µs a frame by the medians in the default scene and +30 with a blast,
  dearer in every pair. Sent as three uniforms the renderer works out once a frame, the composite reads as
  master's: the pairs go either way, the means 4 and 0.5 µs apart.
- The rest of the change is the same arithmetic in another measure (atan in place of 2 atan, a sine and a
  cosine where a tangent was), which reads nothing new.

```
node scripts/bench.mjs passes <8795512e> <this> <8795512e> <this> --set '{}' --set '{"blast":3}'
```

## Where a width's frame time ends it, on the RTX 3070 (2026-12-10)

The ends "Where a width's frame time ends it" set on the integrated card, measured again by the same rule once
the RTX 3070 was back in the machine: a width ends where the pass that draws it takes a 60 Hz frame (16.7 ms)
by itself, at the width between the two measured round it where a straight line between them reaches 16.7
ms, rounded down; or earlier, where its picture or its own range stops it, or at the frame's reach (2 400 CSS
px) where the card draws it that wide in less. NVIDIA GeForce RTX 3070, Chrome on ANGLE's D3D11, 1920x1080 at
a pixel ratio of 1, each knob's scene with its effect on and the rest at the defaults, a build of master
(`696304c`) with the sliders' ranges widened, other agents at work beside it. The pass was read back, eight
draws after one, as there: the card's clock reads 0.0 for every pass once the page's free frames are heavy
(Sheet Line 200 px at 246 frames a second; 140 px read 1 766 and 1 991 µs by the clock and 2 002 read back).
The strokes (the stamp, the flows) were stepped by `--rate 60` from one seed, so a stroke is a 60 Hz frame
long at the scene's own speed, where the integrated card's were timed at Base Speed 0.25 under frameScale 6.
Microseconds a frame, width: time:

| Knob | Its scene | Pass | Widths in CSS px: µs | The end (before) |
|---|---|---|---|---|
| Sheet Line | Sheet 0.85 | sheet | 140: 2 002; 256: 6 084; 384: 11 992; 448: 15 849 and 16 362; 480: 20 123; 512: 21 852 and 22 826 | 454 (140) |
| Photon Width | Front Photons 1, Front Run 12 | photons | 192: 3 081; 384: 11 650; 448: 15 805; 480: 18 054; 512: 20 579; 768: 45 323; 1 024: 78 295 | 460 (192) |
| Field Line Width | Sheet 0.85, Front Field 6 and its line | photons | 630: 3 473; 1 200: 10 328; 1 600: 15 357; 2 400: 23 376 | 1 733 (630) |
| Axis Width | Spin Axis, spin 0.9 | marks | 710: 2 964; 1 200: 7 190; 1 600: 10 785; 2 400: 13 100 | 2 400, the frame's reach (710) |
| Ring Width | Drag Rings, spin 0.9 | marks | 770: 2 609; 1 200: 5 510; 1 600: 7 729; 2 400: 9 681 | 2 400, the frame's reach (770) |
| Path Width | Light Path | marks | 2 140: 3 356; 2 400: 3 528 | 2 400, the frame's reach (2 140) |
| Straight Width | Straight Path | marks | 2 070: 2 491; 2 400: 2 746 | 2 400, the frame's reach (2 070) |
| a flow's Size | Flow A 1.8, 6 000 particles | flows | 87: 4 204 (by its clock 4 154); 160: 13 110; 176: 15 780; 192: 18 685 and 18 691; 384: 72 019 (by its clock 71 987); 768: 266 804 by its clock | 181 (87) |
| Particle Size | 3D, the default | stamp | 76: 851; 105: 1 473; 160: 3 223; 256: 7 796 | 76, the picture's; frame time's past 256 |
| Particle Size | flat | stamp | 128: 1 529; 256: 5 516 | 3D's |
| Min Size | 3D | stamp | 45: 1 515; 59: 2 467; 96: 5 984 | 59, the picture's; frame time's past 96 (45) |
| Min Size | flat | stamp | 59: 2 370; 96: 5 864 | 3D's |
| Size Spread | 3D, the default | stamp | 7: 864; 7.51: 1 608; 7.99: 2 776 | 7.99, its own range (7.51) |
| Beam Width | Beams, Beam Run 6 | photons | 2 400: 298 | 2 400, the frame's reach |
| Path Arrow, Ring Head | their lines | marks | 2 400: under the clock (-4) | 2 400, the frame's reach |
| Orbiting Star Size | 8 stars | orbits | 2 400: 13 308 | 2 400, the frame's reach |

- **The lines take a fifth to an eighth of the integrated card's time, the stamp a tenth**: Photon Width 192
  read 15.6 ms there and 3.1 here, Ring Width 1 200 45.6 and 5.5, Particle Size 96 to 105 in 3D 14.1 and 1.5.
  So four ends that frame time set there reach the frame's reach here, and four move out by 2.1 to 3.2 times.
- **Where the picture stops first, it holds**: Particle Size at 76, where a disc lays light as its area and
  half the frame is white (152 moves the frame 24% as much as the default to 76 does), and Min Size at 59,
  where 118 moves the frame 22% as much as the default to 59 does (`c842a6f`'s 1080p stills): the stamp
  takes 0.85 and 2.5 ms there. Size Spread reaches its own range, 7.99, where its widths reach Size's whole
  range from any Size (log2(76 / 0.3) = 7.985), at 2.8 ms.
- **A width of a line was not looked at for its picture**, as on the integrated card: where the card draws
  it in less than a frame at 2 400 px, the frame's reach ends it.
- **Orbiting Star Size 2 400 read 13.3 ms here and 7.5 on the integrated card**, which timed `dbefeee`'s
  orbits; its pass now draws two targets, the traces in front of the holes too. Why it reads dearer on the
  faster card was not looked for; it stays under a frame.
- **A whole step leaves the flows out**: `space.step` shows only its last frame, and a frame not shown skips
  what is drawn only to be seen, so `--rate 60` read a whole step of 0.30 ms beside a flow's draw of 4.2 ms
  at Size 87, and 0.83 ms beside 72 ms at 384, read back and by the card's clock alike (bench.mjs's header
  now says so).

```
node scripts/bench.mjs passes <696304c, ranges widened> --seconds 2 --readback 8 --readback-passes sheet,photons,marks,orbits --set '{"gridSheet":0.85,"gridLine":384}' --set '{"gridSheet":0.85,"gridLine":448}' ... --set '{"dragRings":1,"blackHoleSpin":0.9,"dragRingHead":2400}'
node scripts/bench.mjs passes <696304c, ranges widened> --rate 60 --seconds 2 --readback 8 --readback-passes stamp,flows --set '{"particleSize":76}' ... --set '{"flowA":1.8,"flowACount":6000,"flowASize":384}'
node scripts/bench.mjs passes <696304c, ranges widened> --rate 60 --seconds 2 --set '{"flowA":1.8,"flowACount":6000,"flowASize":87}' --set '<at 384>' --set '<at 768>'   # the card's clock
```

## A body's clock slowed by its speed once where two holes pull (2026-12-10)

Where both holes pull a body, the step divides out the slowing its speed gives, which each hole's clock counts
(E13b; docs/scene.md, "The field is born as the stream"): one branch of the clock's round, gated on two holes
within reach and Far Clock above 0. The card was the RTX 3070 (Chrome on ANGLE's D3D11), master's text
696304cd's; other agents' work came and went between runs.

| The step | Master's text | This text | Of master's |
|---|---|---|---|
| The defaults, 24 000 particles, ms a step by the page's clock, median (least–most) | 2.20 (1.7–4.1) | 2.25 (1.6–4.4) | 1.023, the same bytes |
| Companion Size 1 | 1.60 (1.3–2.9) | 1.60 (1.3–2.8) | 1.000 |
| Companion Size 1, Base Speed 1, Pull Falloff 4 | 1.80 (1.3–3.5) | 1.80 (1.3–3.2) | 1.000 |
| `passes`, Companion Size 1, the step's µs a frame, two runs of each | 80.6, 45.3 | 81.3, 59.9 | within master's own spread |
| The step's cold compile | 7.8–8.6 s, median 8.0 | 7.6–8.8 s, median 8.2 | within each other's ranges |

```
node scripts/step_pair.mjs same <master's text> --set '{}' --set '{"companionSize":1}' --set '{"companionSize":1,"baseSpeed":1,"gravityFalloff":4}' --steps 120
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
node scripts/bench.mjs passes <master> <this> <master> <this> --set '{"companionSize":1}'
```

## The well of space as deep as nature has it (2026-12-10)

F8: Well Depth a multiple of nature's depth, the well of space Flamm's surface at the three settings 1, the
rings' contour one `sheetDent` more a vertex while Well Shape is above 0 (docs/scene.md, "The well of space is
Flamm's surface, as deep as nature has it"). The card was the RTX 3070 (Chrome on ANGLE's D3D11), master's
build e5cc97b7's, the sheet with 24 rings at the defaults otherwise; at Well Shape 1 the well is 8.1 radii deep
where master drew it 2.5, so the two builds draw different pictures there.

| The sheet's pass, µs a frame, two runs of each | Master | This change |
|---|---|---|
| Well Shape 0 | 10.6, 10.1 | 10.1, 10.0 |
| Well Shape 1 | 6.0, 6.1 | 5.3, 5.0 |

```
node scripts/bench.mjs passes <master> <this> <master> <this> --set '{"gridSheet":1,"gridRings":24,"gridWellShape":0}' --set '{"gridSheet":1,"gridRings":24,"gridWellShape":1}'
```

## The second hole's ring from where it stands (B1, 2026-12-10)

B1: the second hole's Einstein ring is the ray's from its own distance (`ringRatio`, the main hole's law), worked
out again only when that distance moves; the composite's text is not changed, only the ring it is handed. The
card was the RTX 3070 (ANGLE on D3D11), master (`1efffc5f`) and this change named twice each in one turn, at
1920×1080, in the default scene (a) and with a second hole of Size 0.25 orbiting at the defaults (b).
Microseconds a frame of the composite:

| Build | (a) no second hole | (b) a second hole |
|---|---|---|
| master | 379.1, 382.6 | 375.6, 399.8 |
| this change | 368.1, 374.9 | 400.4, 408.8 |

- The same shader, handed a ring of another size: the pairs go either way, and master's own two runs with a
  second hole lie 24 µs apart.
- The main thread works the ring out again on each frame the second hole's distance moves, which it does on every
  frame the pair turns: one `ringRatio`, 16.6 µs in Node (2000 calls timed). `bench.mjs advance` could
  not read it on the busy machine: one build read 50 to 100 µs a frame by its place in the turn.

```
node scripts/bench.mjs passes <1efffc5f> <this> <1efffc5f> <this> --set '{}' --set '{"companionSize":0.25}'
```

## Two still holes on their static metric (2026-12-10)

Where both holes pull a body at Pull Falloff 2, Relativity 1 and Gravity 1, neither spinning, the step moves it
by the metric's geodesic (`pairClosed`, `pairPull` and `pairPace` in `step_pair.ts`: two radii's worth of
arithmetic and a 2 x 2 solve, twice a closing kick, in place of the two holes' pulls), gated on that pair.
The card was the RTX 3070 (Chrome on ANGLE's D3D11), master's text 07fcef4b's.

| The step | Master's text | This text | Of master's |
|---|---|---|---|
| The defaults, 24 000 particles, ms a step by the page's clock, median (least–most) | 3.0 (2.1–6.3) | 3.0 (2.1–7.2) | 1.000, the same bytes |
| Companion Size 1, Distance 3 | 2.2 (1.4–3.8) | 2.2 (1.4–4.0) | 1.000 |
| The same, Base Speed 0.5 | 2.3 (1.5–5.2) | 2.2 (1.5–7.2) | 0.957 |
| `passes`, Companion Size 1, Distance 3, the step's µs a frame, two runs of each | 80.0, 59.1 | 82.2, 64.3 | within a run's spread |
| The step's cold compile, three rounds of each in turn | 7.4–7.6 s, median 7.5 | 7.8–8.1 s, median 7.9 | 0.4 s more in every round |

```
node scripts/step_pair.mjs same <master's text> --set '{}' --set '{"companionSize":1,"companionDistance":3}' --set '{"companionSize":1,"companionDistance":3,"baseSpeed":0.5}' --steps 120
node scripts/step_pair.mjs compile <master's text> <this text> --rounds 3
node scripts/bench.mjs passes <master> <this> <master> <this> --set '{"companionSize":1,"companionDistance":3}'

## A blast lights its dust when its light gets there (F11, 2026-12-10)

While a blast's light can still be seen on its dust, the composite is its variant with `BLAST_ECHO`: each
pixel follows its ray to the sheet of dust (`echoGrain`, `blast_echo.ts`), round the hole a march of RK4
steps with the ray's time. Without a blast the variant is not drawn and the composite is master's text but
for three locals. The card was the RTX 3070 (ANGLE on D3D11), its clock read by `bench.mjs passes` at
1920×1080, master (`07fcef4b`) and this change named twice each in one turn, in the default scene (a) and with
a blast running (b, Blast Clock 3 s, Dust Depth 0, the lens on). Microseconds a frame of the composite:

| Build | (a) default | (b) a blast |
|---|---|---|
| master | 368.5, 387.5 | 352.2, 377.5 |
| the march at most 0.1 rad a step, 64 steps (24 a pixel on average) | 367.0, 380.7 | 818.6, 803.7 |
| master, in the turn below | 328.9, 367.2 | 359.7, 374.2 |
| this build: at most 0.3 rad a step, 32 steps (11 a pixel) | 336.9, 387.1 | 536.4, 574.9 |

- The echo costs some 190 µs a frame at 1920×1080 while a blast's light is out, the march's steps the whole
  of it: the finer march, at 0.17% of the fine ray where this one holds 0.76% against F11's 2%, cost 450.
- Without a blast the composite reads as master's: the pairs go either way, 8 and 20 µs in one turn, 1.5
  and 7 under master's in the other.

```
node scripts/bench.mjs passes <07fcef4b> <this> <07fcef4b> <this> --set '{}' --set '{"blast":3}'
```

## The lens's sweep from lengths, Ray Image's table in 32-bit floats (2026-12-10)

The sweep takes the ray's angle as its sine and cosine from the pixel's lengths (`traceSweep(vec2 psi, u)`)
instead of the card's sin and cos of it, and Ray Image's table is R32F. The card was the RTX 3070 (ANGLE on
D3D11), master (`b1bb62e8`) and this change named twice each in one turn, at 1920×1080, in the default scene
(a) and with a second hole of Size 0.25 (b). Microseconds a frame of the composite:

| Build | (a) no second hole | (b) a second hole |
|---|---|---|
| master | 367.5, 375.8 | 371.5, 394.4 |
| this change | 340.4, 369.1 | 384.5, 367.4 |

- The pairs go either way: a sine and a cosine traded for a square root and a division, which the composite
  reads as master's.

```
node scripts/bench.mjs passes <b1bb62e8> <this> <b1bb62e8> <this> --set '{}' --set '{"companionSize":0.25}'
```

## A wave moves no picture (F6, 2026-12-10)

The composite has no wave block: a gravitational wave slides no pixel, so the five tones a struck hole's
wave summed a pixel and the merger table's twelve reads and cubic are gone from it, and the main thread lays
no sky rows of the merger's table (the eighth-turned rows that followed a swaying camera every frame). The
sheet's wave is 1 / r beyond its source's size and the one at its edge inside it, where it was the square of
the distance: one `max` in place of a branch. The card was the RTX 3070 (ANGLE on D3D11), its clock read by
`bench.mjs passes` at 1920×1080, master (`4653ea9c`) and this change named twice each in one turn, in the
default scene (a), a merger's wave out (b: Size 0.8 one from the start, Orbit Speed 0.05, Sheet 1, Wave Lift
12, timed 6 to 11 s after it) and a struck hole's (c: Ringdown Clock held at 0.5 s, Sheet 1, Wave Lift 12).
Microseconds a frame:

| Scene | The composite, master → this | The sheet, master → this |
|---|---|---|
| (a) the defaults | 394.5, 362.1 → 370.7, 352.2 | (off) |
| (b) a merger's wave out | 868.1, 883.4 → 853.6, 833.1 | 37.9, 38.1 → 38.1, 38.0 |
| (c) a struck hole's wave out | 428.7, 406.2 → 358.4, 354.7 | 37.3, 37.3 → 38.3, 38.4 |

- **A struck hole's wave out**: the composite 61 µs a frame cheaper by the means (417.5 → 356.6), its five
  tones a pixel gone; it now reads as the defaults do.
- **A merger's wave out**: 32 µs cheaper (875.8 → 843.4), the table's reads a pixel; the rest of that scene's
  composite is the merged hole's lens and oval, which stay.
- **Without a wave** nothing is to move: master's runs read 362 and 395, this build's 352 and 371, within
  master's own spread.
- **The sheet** draws in the same time, 38 µs a frame either way; with a struck hole's wave 1 µs over master's
  in both runs.

The main thread's `advance` on the laws' stand-in, `bench.mjs advance` with the two trees in turn (frames 2 to
600, 9 rounds a run, beside another agent's shader builds), microseconds a frame, master's runs → this
build's:

| Scene | `advance` |
|---|---|
| (a) the defaults | 83.9, 81.2, 49.4 → 80.6, 45.6, 53.0 |
| a merger's wave out in 3D as the camera sways, Orbit Speed 0.15, Sheet 1 | 324.6, 403.2, 382.0 → 287.7, 260.3, 273.7 |
| (c) a struck hole's wave out | 86.1, 63.6, 60.8 → 47.3, 66.3, 52.6 |

- **A merger's wave as the camera sways**: 0.716 of master's by the medians, 108 µs a frame, the ranges
  apart: the sky's rows no longer laid over the samples a frame can read.
- The defaults and a struck hole's wave overlap: within the busy machine's noise.

```
node scripts/bench.mjs passes <4653ea9c> <this> <4653ea9c> <this> --set '{}' --set '{"companionSize":0.8,"companionDistance":0,"companionSpeed":0.05,"gridSheet":1,"gridWaveLift":12}' --set '{"ringing":0.5,"gridSheet":1,"gridWaveLift":12}'
node scripts/bench.mjs advance <4653ea9c> <this> --set '{}' --set '{"threeD":true,"companionSize":0.8,"companionDistance":0,"companionSpeed":0.15,"gridSheet":1,"gridWaveLift":12}' --set '{"ringing":0.5,"gridSheet":1,"gridWaveLift":12}' --frames 2-600
```

## Matter in orbit is born at its age (E13c, 2026-12-10)

The step gains one test, made only for a record of the flight in a slot of orbit (`orbitWaits`, in a past), and
two uniforms a past sends (`u_orbitFrom`, `u_orbitSpan`); a frame's own step spreads no births and writes the
bytes it wrote. Where Viscosity is 0 the main thread places matter in orbit at its age as it goes up
(`placeOrbit`); elsewhere its past is the card's for its own span, longer than the falls where its time is.
The card was the RTX 3070 (Chrome on ANGLE's D3D11), master's text 02b0f9a7's (step_pair) and master's build
(the page's wait).

| The step | Master's text | This text | Of master's |
|---|---|---|---|
| The defaults, 24 000 particles, ms a step by the page's clock, median (least–most) | 3.6 (2.3–8.0) | 3.4 (2.3–7.5) | 0.944, the same bytes |
| Orbit Birth 0.5 | 3.7 (2.1–8.1) | 3.6 (2.2–9.0) | 0.973, the same bytes |
| The step's cold compile, three rounds of each in turn | 8.9–11.9 s, median 9.5 | 8.2–11.0 s, median 9.8 | within each other's ranges |
| The past's program, the same | 27.5–30.4 s, median 29.1 | 27.3–28.9 s, median 27.6 | within each other's ranges |

The page's wait for a field born under the settings (`node scripts/measure.mjs <dist> --born --set '<the
scene, "frameRateCap":60>' --frames 0`, every program cold), Orbit Birth 0.3, its steps and the seconds the
past took:

| Scene | Master: steps, 24 000, 200 000 | This build: steps, 24 000, 200 000 |
|---|---|---|
| The defaults (Viscosity 0.01) | 459 (the falls), 0.55 s, — | 1 217, 0.15 s, — |
| Viscosity 0: placed on the main thread | 459, 0.23 s, 0.32 s | 459 (the flight's), 0.23 s, 1.04 s, 0.68 s of it in scripts (the placing) |
| Viscosity 0.001 | 459, 0.13 s, 0.33 s | 12 172, 0.91 s, 4.87 s |
| Orbit Scatter 0.5 | 459, —, 0.36 s | 7 240, 0.59 s, 2.90 s |

The page draws throughout (83 to 131 frames a second over the long ones at 200 000). Placing takes some 10 us
a newborn of orbit once warm, one task of the main thread as the field goes up. Pull Falloff 12's span at the
defaults, 1.3 million steps, was not timed: some 100 s at 24 000 particles by the rates above.

## The second hole on its own plane, and the lens past 90 degrees (D6, 2026-12-10)

D6 measures the second hole on the plane square to its direction: where it stands there is worked out once a
pixel (`seenFromCompanion`, a ray of the camera and three dot products), and its bend is carried back to the
picture through the camera (`companionMoved`). The main lens takes a pixel's angle from its ray only where the
plane holds none, 90 degrees or more from the hole (`holeAngle`), and master's arithmetic elsewhere. The card was
the RTX 3070 (ANGLE on D3D11), at 1920×1080, in the default scene (a) and with a second hole of Size 0.25 (b).
Microseconds a frame of the composite:

| Build | (a) no second hole | (b) a second hole |
|---|---|---|
| master (`cbd333dc`), the turn below | 351.1, 344.1 | 344.8, 337.7 |
| this change | 348.7, 358.0 | 379.1, 385.4 |
| master, a turn of (b) alone | | 336.3, 332.7 |
| this change, the same turn | | 383.2, 345.5 |
| the bend not carried back, the same turn (a picture that is wrong, timed alone) | | 397.3, 387.2 |

- Without a second hole the composite reads as master's. The main lens's angle from the ray, taken for every
  pixel, read 13 to 43 µs over master's (374.6 and 356.9 against 343.2 and 331.7); taken only past 90 degrees,
  the pairs go either way.
- A second hole costs some 30 to 40 µs a frame more than master's flat measure, 0.04 ms of a 60 Hz frame, and
  the build that skips the carry back is no faster: the time is in where the hole stands on its plane, a pixel
  at a time, or in the text it adds to the pass, which no timing here tells apart.

```
node scripts/bench.mjs passes <cbd333dc> <this> <cbd333dc> <this> --set '{}' --set '{"companionSize":0.25}'
node scripts/bench.mjs passes <cbd333dc> <this> <no carry back> <cbd333dc> <this> <no carry back> --set '{"companionSize":0.25}'
```
