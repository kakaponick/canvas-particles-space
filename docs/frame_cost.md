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

**Now.** RTX by its clock, µs a frame, two runs each (10.12.2026, F13 on `0c32ab38`): the default scene 404 to 471;
a second hole of Size 0.7, 454 to 501; a blast's light out round one hole (the `BLAST_ECHO` variant), 612 to 629;
round that pair, 1 439 to 1 495, where master read the pair's dust on the lensed sky for 489 to 491. Round that
pair with the gauge's term in the light's field and the table read by its lit texels (E17 on `dc41dc5f`, two runs
each, alternated), 1 657 to 1 922, master 1 344 to 1 683 the same hour. Earlier the
same day (`cbd333dc` and D6): a struck hole's wave out (Ringdown Clock 0.5 s, Sheet 1), 355 to 358; a merger's
wave out, the merged hole's lens and oval, 833 to 854. A busy card reads up to 400 at the defaults. The integrated
card, read back: 2 300 to 2 700 at the defaults.
On 10.12.2026 (F15 on `dc41dc5f`), RTX, four runs each against master: a blast's light out round a hole of
spin 0.9, its echo on the Kerr ray, 1 530 to 1 690, where master's Schwarzschild ray there read 1 060 to 1 350;
the default scene 391 to 401 (master 386 to 454) and a blast round a hole that does not spin 510 to 634 (master
526 to 563), each within the card's noise.
On 10.12.2026 (F3 on `fd7e4313`, a comment of its text alone), RTX: the default scene by its clock 339 to 453 against
master's 343 to 470 over two runs, and read back with 60 Hz strokes 416 to 453 against 446 to 470, within the noise.
On 11.12.2026 (F1 on `0911cd5c`, two runs each, alternated): the default scene 356.4 and 297.6 (master 340.5 and
294.3); the Traced Disc preset at Disc Heat 1, its gas a black body worked out in light, 585.2 and 595.7 (559.4 and
541.6), 1.05 to 1.07 of it. F5 on `8248b81e` (the ring's base light a row's fourth number, two runs each,
alternated): the default scene 370.2 and 332.1 (master 337.4 and 342.4), the Traced Disc preset 539.7 and 604.6
(559.4 and 560.0), a second hole of Size 0.7, 381.5 and 327.6 (342.1 and 338.2), each within the card's noise.
On 11.12.2026 (B6 on `8248b81e`, the traced disc's heat in the step's text), two runs each, alternated: the default
scene 318 to 329 (master 318 to 336), the Traced Disc preset at Disc Heat 1 575 to 583 (571 to 575), within the noise.
On 11.12.2026 (F7 on `d240c395`, `--rate 60`, two runs each, alternated): the Traced Disc preset at Disc Heat 1,
Novikov and Thorne's heat, 596.2 and 603.6 (master 576.0; its first, cold run 1 395.2); the same at Spin 0.9 with
the disc in the spin's equator, the disc on Kerr's ray (`discKerr`, 32 steps of four rates a pixel of the disc),
2 142.2 and 2 179.4 where master's Schwarzschild ray there read 1 231.5 and 1 256.9: **0.92 ms of a frame for the
disc's own rays round a spin**; the step with Orbit Heat 1 129.6 and 129.7 (132.5 and 129.9). The variant with
the traced disc compiles cold in 25.0 s, the composite in 8.7 s (`lab.mjs shaders`), built the first time the disc
is traced.
On 11.12.2026 (F16 on `b8df2787`, `--rate 60`, two runs each, alternated): a blast's light out round a pair of Size
0.7 that turns (`ECHO_MOVING`) 6 976 and 7 597, where master's still pair read 1 470 and 1 683; with spins 0.9 and
0.7 (`"blackHoleSpin":0.9,"companionOwnSpin":0.7`) 13 580 and 13 590 (2 142 and 2 165); held still, the main hole at
spin 0.9 (`"companionSpeed":0`) 11 145 and 15 136 (2 350 and 2 429); the default scene 423, and 1 002 on a card busy
with its compiles (408 and 440). Its sheet table, traced on each of those frames (`echo sheet table`): 1 705 to
1 709, with both spins 2 802 to 2 806, held still 1 110 to 1 120.
With light's own pull (11.12.2026, on `e7d2349e`, `--rate 60`, two runs each, alternated, master's in brackets): the
pair that turns 6 733 and 6 771 (7 560, 7 617), its sheet table 1 496 and 1 501 (1 698, 1 702), a frame's draws
8 537 and 8 565 (9 552, 9 622); with both spins 12 194 and 12 377 (13 595, 13 608), the table 2 264 and 2 292
(2 798, 2 806), a frame's draws 15 642 and 15 788 (17 546, 17 569). The pair held still at Orbit Speed 0 does not
repeat from run to run in either build (master 7 548 to 15 136 over four runs, the step's time the same) and
decides nothing. The default scene against master before F16 (`424e9dea`), three runs each in turn: 359 and 367
where the step read its usual 105 to 116 (390), and 3 661 (839, 2 648) where a busy card read the step at 2 to 11
times that, as in the run that read 1 002; of the plain composite the compiler keeps five uniforms more, which it
never reads.
With the sheet's table held in its own frame (11.12.2026, on `0500e9b4`, `--rate 60`, master's in brackets): a pair
held still at Orbit Speed 0 round a hole of Spin 0.9 traces its table once under Hand Float, and the pass leaves
the frame (905 and 908 a frame); a turning pair whose Blast Clock is held traces it on each frame as before, 1 561
a trace (1 501 to 1 520), with both spins 2 320 (2 265 to 2 315), a frame's draws 8 559 (7 827 to 8 605) and
15 894 (15 633 to 15 810), the composite 6 648 (5 992 to 6 749) and 12 401 (12 154 to 12 372). With the table's
angles counted from the main hole's side, the texels behind a hole across its seam, a trace read 1 614 and 2 385
to 2 401. The default scene, seven runs with the step at 125 to 130: 235 to 322 (308 to 454), the card's clock
between a light frame's draws and no build's own.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"blast":3}' --set '{"companionSize":0.7}' --set '{"blast":3,"companionSize":0.7}' --set '{"blast":3,"blackHoleSpin":0.9}'
```

**What sets it.**
- **Under D3D11 one pixel shader holds the whole function, gate or none.** A gated block the default scene never
  runs still costs it: a neutron star's face behind `u_neutron > 0` cost the default scene 61 µs (2.4%, the
  integrated card), and as a variant of its own nothing (**A neutron star's surface as physics gives it**). Long
  code for a rare scene goes into a variant (`VARIANT_SOURCES` in `particle_renderer.ts`), which `prepare` starts.
- **Constants that stay constants.** Twenty-five numbers made uniforms cost the composite 14% in a scene that draws
  none of their effects (05.12, a day that read five times high); the nineteen kept read within the control's
  spread. Two stay constants, each with a comment: the power of the planet's air toward its rim (2.5), and the
  square of a star's brightness, the pass's hottest loop; the power of the ring's Doppler factor is Beaming since F1.
- What is the same for every pixel is worked out once a frame and sent: the hole's frame worked out a pixel cost
  15 µs (30 with a blast), sent as `u_holeAhead`, `u_holeRight` and `u_holeDown` nothing (D2, **The lens sees
  through the scene's camera**).
- The second hole on its own plane costs 30 to 40 µs while it stands (D6). The main lens takes a pixel's angle
  from its ray only 90 degrees and more from the hole (`holeAngle`): for every pixel it read 13 to 43 µs dearer.
- The blast's echo is its march: some 190 µs at 0.3 rad and 32 steps at most (11 a pixel); 0.1 rad and 64 steps
  cost 450 (F11). Round a spinning hole it is Kerr's ray (F15), some 450 µs more than Schwarzschild's: 48 RK4 steps
  at most of the radius in Mino time, the sphere's motion in two half steps of its own a step. Round a pair it is
  the march through both holes' pull (F13), some 1 000 µs: 48 RK4 steps at most, 6.1 a pixel, where 8.3 a pixel took 1 100 to 1 180; its steps fall faster than its time, a warp waiting on
  its rays that pass close to a hole. The table of the blast's light, 128 by 128 shots, is traced only when the
  pair's shape changes: a still pair's frames hold none, and a pair its waves close (Inspiral 50) traces it on
  43 to 69% of its frames, some 730 µs a trace, 316 to 503 a frame (`echo table` among the passes).
- Round a pair that moves or spins the march's pull is light's own text of the step's (`lightPull`, `lightSpun`,
  F16), some five times the still pair's a pull and near twice that where a hole spins, 96 RK4 steps at most;
  asked as the step's pull and its pace in turn it cost the composite a tenth more and the table an eighth to a
  fifth. Its table over the sheet, 256
  by 128 shots of up to 24 marches each, is traced when its shape moves a ten-thousandth in the sheet's own frame
  (`echoSheetShape`): once for a pair that stood one way at the blast, however the camera turns about itself (Hand
  Float turned the sheet 2 to 3e-5 rad a frame, and a trace with it), and on every frame with a Blast Clock held
  or run off the scene's pace, or where a spin turns the orbit's plane (F27). A trace costs the main thread the
  blast's own shot to the camera too, 0.45 ms (`sheetHere`), and reads 3% longer on the card where the texels
  behind a hole, whose shots are many, lie across the table's seam: its angles start a quarter turn before the
  main hole's side.
- **A wave moves no picture** (F6): the wave out of the composite is 61 µs cheaper with a struck hole and 32 with a
  merger.
- A neutron star, its variant: the face's law, a black body, is three `exp` and a fourth root a pixel; **The
  neutron star's show leaves the engine** took 72 µs more; the bend through Ray Image's table adds 11 to 35 µs
  (**A planet's and a neutron star's mass**); the lean of its twisted field, one texel a pixel, nothing the card
  tells (**A neutron star's caps from its twisted field**).
- Under the card's noise: the lens's sweep without the card's `asin` (B9) and from the pixel's lengths; the
  stylized lens taken out; the uniforms named by rows (**Names for the packed uniforms**: with the names put back
  every source reads as before, and `gl_calls.mjs` counts the same calls); the second hole's ring from where it
  stands (B1).
- With 3D off the front layers draw as in 3D (G1, **One engine**): 42 µs, 1.7%, on the integrated card.

**Its cold compile** (`lab.mjs shaders`): the composite 9 to 38 s on the integrated card by its load; the star's
variant 0.80 to 0.83 of the traced disc's, both together 1.00 of it. Every variant holds the lens, so none stands
unchanged to read a change to the lens against.
On the RTX a variant with the echo compiles 1.12 to 1.33 times as long with `ECHO_MOVING` (24.2 s against 20.3;
with the traced disc 30.8 against 27.4, the star 25.6 against 19.3, both 32.3 against 26.0), four programs more
for `prepare`; the sheet table's program 3.6 s, the still table's 1.0.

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
