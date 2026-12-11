# What a frame costs the graphics card

A ledger by pass: what each pass costs **Now**, **What sets it**, and what is **Open**. A change to a pass is
measured against its section, then:
- its numbers replace the pass's **Now**: the date, the commit, the card, the scene and the command;
- it rewrites the lines of **What sets it** that it settles or makes stale, keeping their bold titles, which the
  code's comments and other docs cite;
- its before and after go into its commit message, where earlier rows stay (`git log -p docs/frame_cost.md`).

**The turn.** A measurement runs in the machine's turn (`scripts/turn.mjs`), alone across the agents: the commands
below take it and hold it for their whole run, and a script of your own takes it with `takeTurn(name, undefined,
{ alone: true })`. How each command measures and how to read it is its header's (`scripts/bench.mjs`,
`scripts/step_pair.mjs`, `scripts/measure.mjs`).

**The cards.** "RTX" is the NVIDIA GeForce RTX 3070 under Chrome on ANGLE's D3D11, timed by its clock (`bench.mjs
passes`). "The integrated card" is the AMD Radeon 680M under the same; its clock answers no query, so its passes
are read back (`--readback 8`), its step is timed by the page's clock (`step_pair.mjs same`), and its numbers
compare builds named in one turn, never another day's. 1920×1080 at a pixel ratio of 1 unless a line says
otherwise.

## The field's step

**Now.** RTX by its clock, µs a frame (10.12.2026): the defaults at 24 000 particles 32.8 to 45.5 on a quiet card
(`e80a0e8`), 45.5 to 45.6 (E13g), 47.3 to 47.8 with Orbital Force's medium in the text (E21; 45.5 to 45.7 before,
the same bytes, a step by the page's clock 1.000 of it); the Accretion Ring, 46.6 to 47.3 (44.2 to 45.0 before
it), and at 200 000, 150.6 to 150.7 (139.1 to 141.9); Expansion 1 and −1, Hubble's drag on, 45.8 to 47.2 (44.9 to 46.4 before it), and
Expansion 1 at 200 000, 144.6 to 145.1 (143.8 to 145.2); Spin 0.9, 44.9 to 47.8 (`6d557a8`); a disc of 200 000 in orbit (Orbit Heat 1, Base Speed 0), 114 to
132 (`e80a0e8`); Companion Size 1, 45 to 82; Particles on Sheet 0.5 round Spin 0.9 at Well Shape 1, 68.1 to 69.9
(58.9 to 60.3 before F12's room near the horizon and 96 pieces a frame), the defaults beside it 62.1 to 65.5 (64.4 to
69.1). A moving close pair (Companion Size 1, Distance 2.2) with its own field (E17 on `dc41dc5f`, five runs each,
alternated): 71.6 to 111.0, master 58.3 to 75.1 (median 1.47 of it); at 200 000, 265.3 to 287.6 (225.7 to
235.9); the defaults 52.5 to 84.9 (46.9 to 76.7), each run above master's, median 1.06. A spinning close pair (Spin
0.9 and Own Spin 0.9) on its metric (E18, 11.12.2026, against master `f292879d`, two runs each, a busy card): 158.3
and 159.8 (master 109.0 and 109.5), 1.46 of it; at 200 000, 838.1 and 841.5 (516.3 and 539.2), 1.59; the defaults
and the close pair without spin within master's spread (254.0 and 274.0 against 256.2 and 356.4; 342.3 and 364.1
against 309.1 and 417.0). With one shift of light and the heat a disc's gas is seen at in the record, 29 floats (F1,
11.12.2026, against master `0911cd5c`, two runs each, alternated, on the card's full clock): the defaults 102.3 and
105.2 (master 107.9 and 101.4); 200 000 in orbit at Orbit Heat 1, 452.6 and 462.1 (504.4 and 448.1). With the whirl between two holes ridden whole (E33, 11.12.2026, against master `b52f2438`, two runs each, alternated, after the
past): the spinning close pair 150.9 and 149.0 (master 254.9 and 288.4), 0.55 of it; at 200 000, 1 099.9 and 1 121.4 (4 102.7 and
4 103.3), 0.27. At 60 Hz frames (`--rate 60`): 571.0 and 574.5 (1 641.9 and 1 324.8), 0.39; at 200 000, 3 831.5 and 3 851.1
(8 961.3 and 8 997.3), 0.43, a whole step by the page's clock 4.26 and 4.28 ms (8.86 and 8.91). STILL_ROW
With a lone spinning hole's turn bounding a piece by the distance (11.12.2026, against master `b8df2787`, two runs
each, alternated, after the past): Spin 0.9 at 200 000,
480.7 and 486.4 (master 781.1 and 808.3), 0.61 of it; at 24 000, 106.6 and
108.1 (110.7 and 111.9). Stepped at 60 Hz frames (`--rate 60`), which hold all of a body's pieces: Spin 0.9 at
200 000, 900.3 and 909.9 (master 2 950.8 and 2 987.4), 0.30 of it; Spin 0.998 at 24 000, 136.0 and 136.9 (759.6 and
761.2), 0.18.
A horizon taking at 1.001 of its radius, a piece's room round a still hole under Far Clock and the carry's
pace (E14, 11.12.2026, against master `ea602ddb`, two runs each, alternated): the defaults 105.0 and 105.0
(master 103.2 and 103.0); Spin 0.9, 108.7 and 110.0 (111.2 and 110.7); the close pair 148.5 and 150.5 (146.4
and 144.9); the spinning close pair 283.2 and 286.7 (276.0 and 276.1).
With the pair's turn an arctangent worked out by arithmetic (`angleOf`, 11.12.2026, against master `c6b6c2d8`,
two runs each, alternated): the close pair without spin 143.9 and 144.6 (master 146.1 and 145.4); the spinning
close pair 281.5 and 280.8 (278.1 and 285.3); with an image's angle through it too, the defaults 102.2 and 103.8
(master `e7d2349e` 102.8 and 102.4).
A busy card reads up to twice these. A step waited for, by the page's
clock: on RTX 2.2 to 3.6 ms at the defaults and 1.6 to 2.2 with a second hole (`07fcef4b`, `02b0f9a7`); on the
integrated card 2 to 4 ms at 24 000 and 13 to 17 at 200 000.
With both of Ray Image's images (F3, 10.12.2026, two runs each against master `fd7e4313`): the defaults at 24 000
81.5 to 83.1 (master 73.0 to 91.0); 200 000 in flight 242.4 to 247.4 (159.9 to 161.4); a disc of 200 000 in orbit
within Image Reach 251.1 to 270.1 (169.1 to 172.9).
With a horizon met back along the move's line and a torn star's debris laid through its body (E7, 10.12.2026, two
runs each against master `3dd4be20`): the defaults 66.5 and 74.2 (master 65.7 and 89.8); at 200 000 master's own
build drew no frame in 180 s, so that scene was not timed.
With a piece turning with the stream (E23, 11.12.2026, two runs each alternated against master `c9b2bc77`): the
defaults 116.7 and 111.7 (master 93.3 and 114.1); Orbital Force 40 with no flight 98.7 and 107.6 (118.6 and 92.9);
Orbital Force 40 at 200 000 in flight 398.9 and 404.8 (370.6 and 375.3), 1.07 to 1.08 of it.
With the images solved from the camera's own leg (F3, two runs each against master `fe76e113`): the defaults at
24 000 88.8 to 100.2 (68.6 to 71.3); 200 000 in flight 353.9 to 357.1 (231.8 to 233.9); the disc 363.0 to 364.0
(240.7 to 241.3). With every particle of the field imaged (F3, against master `079feb98`, two runs each): 93.7 to
112.7 (91.6 to 105.3); 200 000 in flight 368.2 to 425.1 (370.0 to 388.6); the disc 373.5 to 412.0 (384.5 to 398.5):
the imaged already lay in nearly every group of threads.
With the passes of a past round a tilted spin in the text, the frame's step running none (E22, 11.12.2026, two runs
each alternated against master `e7d2349e`): the defaults 107.4 and 108.4 (master 103.4 and 103.1), 1.04 of it; at
200 000, 470.1 and 471.5 (440.7 and 442.6), 1.07; the same bytes, by the page's clock 0.97 to 1.00.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"numParticles":200000,"fieldOrbit":1,"fieldOrbitHeat":1,"baseSpeed":0}'
node scripts/step_pair.mjs same <the text before> --set '{}' --set '{"numParticles":200000}' --steps 120
```

A change that grows the record is timed against a control: the text before, with the new varying declared and
written 0 at the end of `main`, since `step_pair.mjs same` links both texts with this checkout's record (its
header gives the controls for numbers that join or leave `STEP_KEYS`). Its page's clock waits for each step, 14
to 36 ms at 200 000 particles, and reads a step's tens of microseconds within its spread: on RTX the control is
a build of it, timed by `bench.mjs passes` (F3's record read 1.01 to 1.08 so, and its code 1.5).

**What sets it.**
- **The record read and written, not the arithmetic.** The card's work is each particle's record (`FIELD_FLOATS`)
  read and written, so what a change adds to the record is what it costs the step. Every law timed since 06.12,
  E1 to E13d, took 0.94 to 1.05 of the text before it (**The flight is a particle's own speed**, **A change of the
  flight pushes everything at once**, **Matter on the sheet takes the flight's push in its plane**, the side's test
  of **The past as old as the stream**, the jets' GRMHD table, the structs of **The step in parts**). A test the
  whole field shares (the flight's push) asks the step's numbers before any particle's own: asked of each particle
  first, it took 1.03 to 1.04.
- **A body plunging into a spin takes its pieces**: each a tenth (`FIELD_PIECE`) of its room, round a spin its
  distance from the horizon (`fieldRoom`), up to `FIELD_STEPS`, 128, a 60 Hz frame (timed at 96); at 8 a body that
  needed more was rushed and thrown (docs/scene/step.md). A group of the card's 32 threads waits for its deepest
  body. A piece's bound is a time, so its pieces go as the frame's length: the page's free frames hold a tenth of
  them and less, `--rate 60` all. Between two holes the step rides the whirl round a spinning hole whole
  (docs/scene/companion.md, "Where a hole spins the step keeps a body's speed beside space's own"): the spinning
  close pair's step takes 0.55 of the chords' at 24 000 and 0.27 at 200 000, 0.39 and 0.43 at 60 Hz frames, where a
  group still waits for its deepest body (E33 of docs/physics_plan.md, the past's draw and a piece's width).
  Without a spin and at the defaults nothing moves.
- **A lone spinning hole's turn bounds a piece by the distance** (docs/scene/step.md, "A frame is cut in pieces"): a
  group then pays 3.5 rounds a record a 60 Hz frame round Spin 0.9 and 4.3 round 0.998 on the model, where it paid
  6.9 and 21: 0.30 and 0.18 of the step's time at 60 Hz frames.
- **Matter held near a hole takes more pieces**: up to `FIELD_STEPS` a 60 Hz frame, each a tenth of its room
  (`FIELD_PIECE`), then 8 of them. A disc born 0.2 to 3.0 radii out round Spin 0.9, which **Kerr's law for matter** keeps where
  Schwarzschild's dropped it, took 1.18 of the step at 24 000 and 1.66 at 200 000 (the integrated card). The
  defaults hold 0 to 202 particles within 2 r_s at 24 000, whose pieces the clock does not tell.
- The step's clock at a piece's middle costs 1.08 of the step without it round Spin 0.9 (RTX, 24 000): Kerr's
  clock, a piece's longest arithmetic, taken twice more.
- **A piece turning with the stream** (E23): where Orbital Force draws, each kick solves the drag and the turn
  together (`streamKick`) and the move is a helix (`streamMove`), a share of the turn worked out at each hole;
  1.07 to 1.08 of the step under the stream at 200 000, and no step the clock tells apart where it does not draw.
- **A moving pair's field** (E17): the exact geodesic of the pair's metric with its shift, worked out twice where
  a piece closes (`pairClosed`), and the pair placed where it stands at each round (`pairAt`), took 1.47 of the
  step round a moving close pair at 24 000 and 1.12 to 1.27 at 200 000. The default scene runs none of it and
  read 1.06: the longer text.
- **A spinning pair's field** (E18): each hole's Kerr space, lapse and turn of space, the space a 3 x 3 solved by
  cross products, worked twice where a piece closes and again for the clock, took 1.46 of the step round a spinning
  close pair at 24 000 and 1.59 at 200 000, where the Kerr split it stands in for took less. A pair without spin
  and one hole alone run none of it.
- **The gas** (Collisions or Pressure above 0) draws the field again as points into its map (the census), makes a
  pass over the map (the means), and reads four cells for each particle in orbit, eight with Pressure: with all of
  200 000 in orbit the three took 2.2 times the step alone, 2.8 with Pressure (the integrated card, 06.12). With
  both at 0 the step makes one comparison a particle and no pass is drawn.
- **Ray Image's code holds every particle's registers.** Both images, their light and the near camera's secant
  (F3) cost every particle some 0.4 ns at 200 000 whether it is imaged or not: the flight, where few are, as much
  as a disc all of which is (above). The same build with the images' loop compiled out read 146 to 173 against
  master's 166 to 193, and master with the record's five new floats written 0, 1.01 to 1.08 of master; the
  images' arithmetic itself, on the new record, 0.98 to 1.03 of master's text (`step_pair.mjs same`, a control
  of master with the two varyings written 0). The images' code is one call of `imageShift` in one loop of a
  count the compiler is not told, and a place beside one solved starts from its b: neither moved the step.
- **The camera's leg is the images' arithmetic** (F3): every particle the images take solves six images, each a
  secant of seven steps, each step the sweep past the camera (`cameraLeg`, Gauss-Legendre's four points); the
  imaged lie all through the buffer, so nearly every group of the card's threads runs it, and the flight costs
  what the disc does. At 200 000 the step read 276 with the line's sweep, asin(b / D), 307 with a term of
  arithmetic added to it, and 383 to 403 with four or six points, vectors or a loop: 0.6 ns a particle for the
  law where the line's put a point beside the camera 13% off.
- **A pass of its own over the field costs what the registers did** (F3, RTX, 200 000, against master
  `bd295b4c`'s step of 232 to 276 µs in flight and 237 to 256 for a disc). The step took 141 to 190 without the
  images' code, and the pass: points into a texture, a particle the images take its texel, 214 to 282, since
  ANGLE on Direct3D draws a point whose shader writes `gl_PointSize` through a geometry shader of its own, and
  one that does not write it is not drawn; instanced lines one pixel long, 323 to 332; a transform feedback of
  every particle 107 to 110, and the same with the images' arithmetic compiled out 107.5: the cost is a second
  read of the records (108 bytes a particle) and the write, not the arithmetic. The images stay in the step.

**Open.** The gas on RTX at 24 000, the census and the means timed as passes of their own: the next change to the
gas takes it first. Both censuses draw points two pixels wide (above: a geometry shader of ANGLE's for each).

## The step's cold compile

The step is among the programs the first frame waits for; the past's program (`docs/past_cost.md`) is waited for by nothing.

**Now.** `step_pair.mjs compile` on RTX (E13c, 10.12.2026): the step 8.2 to 11.0 s (median 9.8), the past's
program 27.3 to 28.9 s (median 27.6). With both of Ray Image's images (F3, `--together`, three rounds): 11.9 to 12.2
s against master's text on the new record, 10.7 to 11.5, 1.06 to 1.11 of it. With the moving pair's field (E17,
on `dc41dc5f`, three rounds under load): the step 15.7 to 16.4 s (median 15.8) against master's 13.1 to 14.9
(median 13.2), 1.20 of it; earlier rounds under heavier load read 30.7 to 33.8 against 20.8 to 24.5. With a piece
turning with the stream (E23, 11.12.2026, `--together`, three rounds against master `c9b2bc77`): 20.0 to 21.5 s
against 17.8 to 18.2, 1.12 to 1.19 of it (median 1.15): `streamKick` is written out at its three calls. With a spinning pair's
field (E18, against master `f292879d`, three rounds `--together`): 24.9 to 27.1 s against 19.8 to 21.4, 1.24 to
1.28 of it. `lab.mjs
shaders`, every program at once, on the integrated card: the step
11 to 32 s by its load. FXC counts 5 563 instruction slots in the step (09.12).

```
node scripts/step_pair.mjs compile <the text before> <this text> --rounds 3 [--together]
```

**Reading it.** The command is the measure: each round it times every text's cold compile in turn, which gives
the seconds. The machine's load moves one text's compile by half from round to round, so a difference counts only
where every round shows it; before counting one of a few seconds, run the pair again with a third text beside the
two (a copy with one line added) and count it only where both runs show it. Under other agents' load, `--together` links the texts at the same moment, each in a
context of its own, and reads the second's ratio to the first, which holds while the seconds swing: the texts are
apart when every round's ratio lies on one side of 1 by more than the ratios' spread.

**What sets it.** The card's compiler (ANGLE's HLSL, then FXC) writes a function out again at each of its calls,
and a loop of a count it knows out again for each pass.
- **Kerr's law written out once.** A loop over the holes runs to `holes`, a count the compiler is not told, so it
  stays one loop: run to `k < 2`, E5's four were written out twice, three with a copy of Kerr's law, 301 slots
  more and up to 2.6 times the compile. Kerr's law is 504 slots, 10.4% of the text: the opening 195, the two tests
  of a bound orbit 178, the secant 125, the closing pull 73, the closing turn 53. Slots are counted offline, the
  same at every run: ANGLE's HLSL of the text (`WEBGL_debug_shaders`), its link's placeholders filled with the
  record, compiled by `D3DCompile` of Chrome's own `d3dcompiler_47.dll` (`vs_5_0`, flags `0xC000`).
- **The moving pair's pull written once.** `pairClosed` runs its two rounds to `holes`, a count the compiler is
  not told: run to `turn < 2`, the step compiled slower in every round (median 16.2 s against 15.8). The rest of
  E17's 1.20 is `pairPull`'s own arithmetic, the shift and the motion's terms.
- **A spinning pair's terms written once.** `pairSpun` and `pairSpunPace` work each hole out in loops to `two`, a
  count the compiler is not told: written out for each hole the step compiled at 1.41 to 1.43 of master's, in the
  loops at 1.24 to 1.28. Left as written: `pairSpunHeld` carries the space twice (its own Gamma and its rate), and
  the clock works each hole's Kerr terms out again.
- **The step in parts.** A struct a loop returns doubled the compile (17 rounds of 18) and was dropped; a struct a
  loop is handed costs some 0.5 s, 7%.
- **Matter on the sheet keeps nature's speed, and the flight's push is worked out once.** The push written in each
  loop lengthened the compile by 6 to 24% (`904c171`); worked out once in `main` for both, 0.6 to 2.1%. The
  sheet's fall folded into one loop of passes counted more slots and compiled slower, so it keeps its three loops.

## The newborn's past

Its own file, `docs/past_cost.md`: what the newborn's past costs the card and the page, the past's program and
the main thread's placing, by scene.

## The strokes' stamp and the trails' fade

**Now.** RTX, stepped by `--rate 60` and read back (F3 against master `fd7e4313`, 10.12.2026, two runs each), the
defaults in 3D at 24 000 particles: the stamp 34.6 to 35.0 µs (master 16.8 to 20.6), the fade 42.5 to 44.8 (37.8 to
41.8), a whole step by the page's clock 195 to 217 µs (184 to 241); at 200 000, the stamp 343 to 367 (187 to 190),
the fade 41.5 to 41.9 (41.3 to 42.6), a whole step 684 to 736 (543 to 546). With every particle imaged, by its clock
(two runs each against master `079feb98`): 33.9 to 34.2 at 24 000 (29.3 to 29.4), 330.0 to 335.7 at 200 000 in
flight (281.9 to 284.9), and the disc, all of it imaged before too, 382.5 to 383.1 (381.4 to 384.2). The integrated card the same way (`26d837e` and the change on it, 09.12.2026), at 24 000 and
100 000 particles: the stamp 918 to 979 and 4 644 to 4 697 µs, the fade 107 to 121 and 164 to 181, a whole step
2 284 to 2 510 and 8 598 to 9 277.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --rate 60 --readback 8 --readback-passes composite,stamp,fade --set '{}' --set '{"numParticles":200000}'
```

**What sets it.**
- **The stamp's time, part by part.** The cost is blending into lit targets: a stroke blended into half floats has
  the card read back every pixel it covers, in the particles' order. The stroke's light is not the cost: its
  `asin` by a table, a cheaper closed form or a flat disc left the stamp where it was, and its fragments with
  nothing written took 83 to 234 µs of 1 300. So a frame's strokes go into a layer cleared for the frame, in
  R11F_G11F_B10F, which the fade's one draw adds into the trails: 0.52 to 0.62 of F2's stamp at 24 000.
- The fade over the screen is owed and taken once it comes to a halving (`trailCarried`), a fifth as often as a
  frame at the defaults: a whole step 0.56 of fading every frame at 24 000 and 0.77 at 100 000 (**Light that
  adds**, F2).
- The second target, the layer in front of the holes, costs nothing measurable; two draws of a target each cost
  more than one draw of two.
- The quad reaches as far as the stroke's light (`STROKE_REACH`); cut at the disc's edge it took 0.85 of the stamp
  and lost 14% of a 1 px disc's light. A stroke is a strip of four vertices: the stamp 17% cheaper at the defaults
  and 24% at 200 000 than six.
- Trails in R11F_G11F_B10F would be the cheapest and leave the law: 7 bits hold a slow trail's light within 15 to
  78% at a 240 Hz display. The trails stay half floats; a frame's light alone rounds within 1.3%.
- Past these, the stamp's time is its quads' pixels: "Where a width's frame time ends it", below.
- **The second images are a stamp of the whole field.** While Ray Image draws, a second instanced draw stamps every
  particle's second image (`drawParticles`), a quad each but where the rays tear it: it doubles the stamp, the
  vertices' work, since the second images' pixels are few, and the field imaged whole added a sixth at 200 000.
  A list of the imaged alone would need a pass to make it (the step writes every record, and WebGL2 has no draw of
  a count the card found), which costs more than the quads (**A pass of its own over the field**, above); the second
  draw read from a buffer of the images alone, 16 bytes a particle and its colour, cost what it did.

## The ring's light

**Now.** RTX: 15.7 µs a frame at 24 000 particles and 67 at 200 000 (29.11.2026); 66.7 to 66.9 for a disc of
200 000 in orbit (10.12.2026).

## The composite

Its own file, `docs/composite_cost.md`: what the composite fragment shader costs the card by scene, its variants
and their cold compile, and what sets it.

## The finish: the bloom and the grade

**Now.** RTX, Bloom 3, single runs (06.12.2026, a day whose composite read five times its usual): the bloom's levels
685 µs, the finish pass 458. A frame that neither blooms nor is graded draws the composite's text unchanged.

**Open.** A series of five, and a grade alone (`--set '{"gradeSaturation":0.5}'`): the next change to the finish
takes them first.

## The sheet, the photons and the lines

**Now.** RTX (10.12.2026), µs a frame: the sheet at 24 rings, Well Shape 0, 10.0 to 10.6, and Well Shape 1, 5.0 to
6.1 (`e5cc97b7`); Sheet 1 with a wave out, 37 to 38. Round Spin 0.9 at Spin Tilt 0, where the sheet is Kerr's
equator (F12), the rings' radii laid on the main thread: 24 rings at Well Shape 0, 10.8 (57.1 with each vertex
halving its ring), and at Well Shape 1, 15.4 (146.2); Spin 0, Well Shape 0, 11.1 (15.9 by the closed form at each
vertex); Sheet 0.85 with Particles on Sheet 0.5 at Well Shape 1, 42.5 (36.2 to 36.9 before F12). The integrated card, read back: the sheet at 0.35 with Light
Front, 223 to 418; the photons, 2 048 on a trail of 2 radii, 100 to 147, and 4 096 on a trail of 6, 359 to 363.
The lines' two images (F19, 11.12.2026), before to after: the Traced Disc preset's flow as strokes, 1 634
and 1 649 to 2 746 and 2 720 (Ray Image 0: 1 545, 1 567 to 1 560 twice); 128 stars' traces, Trail 10, 289 and
280 to 580 and 555.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --readback 8 --readback-passes sheet,photons --set '{"gridSheet":0.35,"gridFront":1,"gridFrontX":-10,"gridFrontY":1.5,"gridFrontRun":14,"gridFrontPhotons":1}'
node scripts/bench.mjs passes <before> <after> <before> <after> --set '<Traced Disc's framing and flow>' --set '{"orbitCount":128,"orbitTrail":10}'
```

**What sets it.**
- These passes are the pixels their quads cover: their widths, below.
- **Kerr's equator at each vertex** (F12): round a spin along the sheet's normal a place of the sheet costs a cubic's
  root and, toward curved space, eight points of a quadrature (`kerrSheetRise`).
- **A ring's radius is laid once** (`layRings`, `space_grid.ts`): 30 halvings of its contour on the main thread
  when the count, Well Shape, the sheet's edge, Well Width or the spin changes, read by the vertex from `u_ringAt`.
  Found at each vertex, 18 halvings of Kerr's depth cost the rings 131 µs a frame at 24.
- **Light and matter at one radius on the sheet** (B5): the sheet's measure at each vertex costs nothing the card
  tells; a photon's 32 pieces (`PHOTON_PIECES`) cost some 50 µs over 16 at 2 048 photons, only while Photons is
  on. The photons' table read by its clock (`tickAt`) costs nothing the card tells.
- The draws a frame makes: Field Lines 4 draws of 12 336 instances, each line's half drawing its own part of the
  row; Drag Rings 6 draws; a flow's particle a quad of four corners by six indices. Field Lines' rows are laid
  once while the hole grows on the screen.
- A whole step leaves the flows out (a frame not shown skips them): a flow is timed by its draws.
- **A line's second image is a draw more** (F19) while Ray Image is on; a thin line costs by its pieces.

**Open.** The grid program's compile went from 0.9 to 2.0 s with Kerr's equator in its text (`lab.mjs shaders` on
RTX; 3.8 s while each vertex halved its ring), the step's 11.7 to 13.6 s within that run's noise.

## Where a width's frame time ends it

A width a quad is stamped at, for every particle or piece of a line, ends where its pass takes a 60 Hz frame
(16.7 ms) by itself: at the width, rounded down, where a straight line between the two widths measured round it
reaches 16.7 ms; earlier where its picture or its own range stops it (the earlier end holds); at the frame's
reach, 2 400 CSS px, where the card draws that in less. **Where a width's frame time ends it, on the RTX 3070**
(`696304c` with the sliders' ranges widened, 10.12.2026, flows and orbits rows after F19, each knob's scene with its effect on, the pass read back;
the stamp and the flows stepped by `--rate 60`), µs a frame at a width in CSS px:

| Knob | Its scene | Pass | Width: µs | The end |
|---|---|---|---|---|
| Sheet Line | Sheet 0.85 | sheet | 448: 15 849 and 16 362; 480: 20 123 | 454 |
| Photon Width | Front Photons 1, Front Run 12 | photons | 448: 15 805; 480: 18 054 | 460 |
| Field Line Width | Sheet 0.85, Light Field 6 and its line | photons | 1 600: 15 357; 2 400: 23 376 | 1 733 |
| Axis Width | Spin Axis, spin 0.9 | marks | 2 400: 13 100 | the reach |
| Ring Width | Drag Rings, spin 0.9 | marks | 2 400: 9 681 | the reach |
| Path Width | Light Path | marks | 2 400: 3 528 | the reach |
| Straight Width | Straight Path | marks | 2 400: 2 746 | the reach |
| a flow's Size | Flow A 1.8, 6 000 particles | flows | 160: 15 012; 176: 17 981 | 168 |
| Particle Size | 3D, the defaults | stamp | 76: 851; 256: 7 796 | 76, the picture's |
| Particle Size | flat | stamp | 128: 1 529; 256: 5 516 | 3D's |
| Min Size | 3D | stamp | 59: 2 467; 96: 5 984 | 59, the picture's |
| Min Size | flat | stamp | 59: 2 370; 96: 5 864 | 3D's |
| Size Spread | 3D, the defaults | stamp | 7: 864; 7.99: 2 776 | 7.99, its own range |
| Beam Width | Beams, Beam Run 6 | photons | 2 400: 298 | the reach |
| Path Arrow, Turn Arrow Head, Ring Head | their lines | marks | 2 400: under the clock | the reach |
| Orbiting Star Size | 8 stars | orbits | 2 400: 13 503 | the reach |

```
node scripts/bench.mjs passes <a build, ranges widened> --seconds 2 --readback 8 --readback-passes sheet,photons,marks,orbits --set '{"gridSheet":0.85,"gridLine":384}' --set '{"gridSheet":0.85,"gridLine":448}' ...
node scripts/bench.mjs passes <a build, ranges widened> --rate 60 --seconds 2 --readback 8 --readback-passes stamp,flows --set '{"particleSize":76}' ...
```

- **The two widths are climbed to in measured steps** until the pass reads 10 to 25 ms: a quad's pixels grow with
  the square of its width, so a line through thin widths misses the end by half. Every knob is read at one width
  before any at the next, in one bench, so a lost context stops the climb at its first width; a background shell
  stops at two hours, so a longer probe goes in parts.
- **The picture's end holds where it comes first**, its reason in the spec's comment (Particle Size, Min Size, Size
  Spread; Light Strength at 153, Light Path's tracer 2 to 4 ms at any value). A line's width was not looked at for its picture.
- The ends are RTX's, and every other pass of a frame comes on top of them. On the integrated card the lines took
  five to eight times RTX's time and the stamp ten.

**Open.** Why Orbiting Star Size 2 400 reads dearer on RTX than the integrated card's 7.5 ms, read when the orbits
drew one target.

## The main thread's part, `advance`

Its own file, `docs/advance_cost.md`: what `advance` costs the main thread by scene (`bench.mjs advance`), and what
sets it.

## A paused film's turn

**A paused film's turn, its tail from the trails' brightest** (09.12.2026, the integrated card at 1080p): a turn
steps the frames whose light the trails still hold, from a copy through the viewer's camera
(docs/film_rules/player.md, "The paused frame's tail").

| Film, second, turn | Tail, frames | A turn, ms, median (least) | A drag, pictures a second |
|---|---|---|---|
| `three_d` 20 s, (35°, 12°) | 2 | 36 (27) | 21.4 |
| `three_d` 20 s, (5°, 2°) | 2 | 35 (26) | 36.7 |
| `three_d` 5 s, (5°, 2°) | 129 | 581 (547) | 1.7 |
| `immersion` 20 s, (35°, 12°) | 245 | 1 564 (1 552) | 0.6 |

- The tail follows the light: it begins where the trails' own brightest light (`brightest` in the renderer) is dark,
  where the most light a half float can hold took 159 and 308 frames.
- The pass that reads the brightest takes 16 to 38 ms a time, the readback's wait included, twice a tail and never a
  frame; it keeps 120 × 68 half floats (64 KB) and a row of floats (130 KB).
- Making the tail took 0.4 to 5.9 s after the frame settled, in slices of `FILL_PAUSED_MS`.

## Memory and data

- The jets' tables: `public/jets/`, seven files of 26.7 MB, fetched once Magnetic Field names their kind; on the card
  a kind is two textures, 5 bytes a texel of 96 × 96 × 201 a spin: MAD's 46.3 MB, SANE's 18.5; one texel while none
  has come.
- The frame's layer of strokes: 4 bytes a pixel at the scene's size twice, 16.6 MB at 1080p and 36 MB at the pixel
  budget; no copy of the scene carries it.
- A film's copies to seek to: 420 MB at `three_d`'s 20 s.
