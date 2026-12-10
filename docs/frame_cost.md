# What a frame costs the graphics card

A ledger by pass: what each pass of a frame costs now, what sets that cost, and what is still unmeasured. Before
a change to a pass, its section is the before the change is measured against.

**A change that moves a pass replaces that pass's "Now"** with its own numbers (the commit, the card, the scene,
the command), and edits the lines under "What sets it" that it settles or makes stale: a line a later measure
replaces is deleted, and the commit message names what replaced it. The rows of earlier days are git's (`git log
-p docs/frame_cost.md`), each with its commit message's numbers. How each command measures, and how to read it,
is its header's: `scripts/bench.mjs`, `scripts/step_pair.mjs`, `scripts/measure.mjs`.

**The cards.** "RTX" is the NVIDIA GeForce RTX 3070 under Chrome on ANGLE's D3D11, whose clock `bench.mjs passes`
reads. "The integrated card" is the AMD Radeon 680M under the same, whose clock answers no query: its passes are
read back (`--readback 8`) and its step by the page's clock (`step_pair.mjs same`), and its numbers compare builds
named in one turn, never a number of another day. 1920×1080 at a pixel ratio of 1 unless a line says otherwise.
Base Speed before 09.12.2026 was in scene units a frame (1.5 then is 0.044 c).

The names in bold are the titles the code's comments and the other docs cite, so a search for one lands on its
finding.

## The field's step

**Now.** RTX, by its clock, µs a frame (10.12.2026): the defaults at 24 000 particles 32.8 to 45.5 on a quiet card
(`e80a0e8`); Spin 0.9 at 24 000, 44.9 to 47.8 (`6d557a8`); a disc of 200 000 in orbit (Orbit Heat 1, Base Speed 0)
114 to 132 (`e80a0e8`); Companion Size 1, 45 to 82. A busy card reads up to twice these. By the page's clock on
RTX, a step waited for: 2.2 to 3.6 ms at the defaults, 1.6 to 2.2 with a second hole (`07fcef4b`, `02b0f9a7`). On
the integrated card, 2 to 4 ms a step at 24 000 and 13 to 17 at 200 000.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"numParticles":200000,"fieldOrbit":1,"fieldOrbitHeat":1,"baseSpeed":0}'
node scripts/step_pair.mjs same <the text before> --set '{}' --set '{"numParticles":200000}' --steps 120
```

**What sets it.**
- **The record read and written, not the arithmetic.** Every law of the step timed since 06.12 came within a few
  percent of the text before it, either way: E1's three at nature's values; **The flight is a particle's own
  speed** (E2, 0.997 to 1.006); E3's half kicks and horizon tests and E3b's 48 pieces a frame (1.000); **A change of
  the flight pushes everything at once** (a push on every particle 1.045 and 0.997 of none); **Matter on the sheet
  takes the flight's push in its plane** (1.000); the side's test of **The past as old as the stream** (0.994 to
  1.012); the jets' GRMHD table and its rule B (0.969 to 1.041); the pair's static metric and E13b's clock (1.000);
  E13c's birth test (0.944 to 0.973); E13d's for the sheet (1.000 to 1.026, the same bytes, `2d341fb6`); the structs of **The step in parts** (122 µs on RTX, inside the cut's 114 to
  132). A test the whole field shares (the flight's push) asks the step's numbers before any particle's own: asked
  of each particle first it took 1.03 to 1.04 of master's.
- **Matter held near a hole takes more pieces**: up to `FIELD_STEPS` a 60 Hz frame, each a tenth of its distance
  (`FIELD_PIECE`). A disc born 0.2 to 3.0 radii out round Spin 0.9, which Kerr's law keeps where Schwarzschild's
  dropped it, took 1.18 of the step at 24 000 and 1.66 at 200 000 (**Kerr's law for matter**, the integrated card).
  The defaults hold few there (0 to 202 within 2 r_s at 24 000), and their pieces cost nothing the clock tells.
- **The step's clock at a piece's middle** costs 1.08 of the step before it round a spinning hole on RTX (46.1
  against 42.65 µs at Spin 0.9 and 24 000): Kerr's clock, the longest arithmetic of a piece, is taken twice more.
- **The gas** (Collisions or Pressure above 0) draws the field once more as points into its map (the census), a
  pass over the map (the means), and the step reads four cells for each particle in orbit, eight with Pressure.
  With all of 200 000 in orbit the three took 2.2 times the step alone, 2.8 with Pressure (the integrated card,
  06.12). With both at 0 the step makes one comparison a particle and no pass is drawn.

**Open.** The gas on RTX at 24 000 particles, with the census and the means as passes of their own: the next change
to the gas takes it first.

## The step's cold compile

The frame's step is among the programs the first frame waits for; the past's program (below) is waited for by
nothing.

**Now.** `step_pair.mjs compile` on RTX (E13c, 10.12.2026): the step 8.2 to 11.0 s (median 9.8), the past's
program 27.3 to 28.9 s (median 27.6). `lab.mjs shaders`, every program at once: the step 11 to 32 s on the
integrated card by its load. FXC counts 5 563 instruction slots in the step (the sheet's Kerr law, 09.12).

```
node scripts/step_pair.mjs compile <the text before> <this text> --rounds 3
```

**What sets it.** The card's compiler (ANGLE's HLSL, then FXC) writes a function out again at each of its calls,
and a loop of a count it knows out again for each pass.
- **Kerr's law written out once.** E5's four loops over the holes ran to `k < 2` and were written out twice, three
  of them with a copy of Kerr's law; run to `holes`, a count the compiler is not told, they stay loops: 301 slots
  fewer, and the birth's secant asking its miss once, 53 fewer; the step then compiled in 0.38 to 0.98 of E5's.
  Kerr's remainder is 504 slots, 10.4% of the text: the closing turn 53, the closing pull 73, the opening 195, the
  two tests of a bound orbit 178, the secant 125. Slots are counted offline, the same at every run: ANGLE's HLSL of
  the text (`WEBGL_debug_shaders`), its link's placeholders filled with the record, compiled by `D3DCompile` of
  Chrome's own `d3dcompiler_47.dll` (`vs_5_0`, flags `0xC000`).
- **The step in parts.** A struct a loop returns doubled the compile (longer in 17 rounds of 18) and was dropped; a
  struct a loop is handed costs some 0.5 s, 7%.
- **Matter on the sheet keeps nature's speed, and the flight's push is worked out once.** The flight's push written
  in each loop lengthened the compile by 6 to 24% (`904c171`); worked out once in `main` for both, 0.6 to 2.1%.
  What the compiler pays for is not a call at two kicks: the sheet's fall folded into one loop of passes counted
  more slots and compiled slower, so it keeps its three loops.
- On 06.12 the time went on the loops' eight pieces and on `stroke` (one piece: 16.2 s of 36.6; no `stroke`:
  11.5), and a loop bounded by a uniform did not shorten it.
- The machine's load moves one text's compile by a half from round to round, so a difference counts only when
  every round shows it: before counting a difference of a few seconds, run the pair again with a third text
  beside the two (a copy with one line added will do), and count it only where both runs show it. Two texts linked at the same moment, each in a context of its own, tell 1 to 2% apart, which one after
  the other cannot.

## The newborn's past

Nothing a frame: the past runs only when the field's newborn go up (the page's first field, a restart, a field that
grows or is turned on), and the page draws throughout (docs/scene.md, "The field is born as the stream").

**Now.** RTX, master `696304c` (10.12.2026), the page's whole wait from the call: the defaults 0.13 s at 24 000 and
0.39 s at 200 000; Size 44 and Depth 0, about 4 000 steps, 0.23 s and 0.84 s; a step of the past 0.053 ms at 24 000
and 0.18 ms at 200 000, the page drawing 150 frames a second. **Matter in orbit is born at its age** (E13c, RTX,
Orbit Birth 0.3, every program cold):

| Scene | Steps of the past | 24 000 | 200 000 |
|---|---|---|---|
| The defaults (Viscosity 0.01) | 1 217 | 0.15 s | |
| Viscosity 0, placed on the main thread | 459 | 0.23 s | 1.04 s, 0.68 of it the placing |
| Viscosity 0.001 | 12 172 | 0.91 s | 4.87 s |
| Orbit Scatter 0.5 | 7 240 | 0.59 s | 2.90 s |

**Matter on the sheet is born at its age** (E13d, RTX, Particles on Sheet at a share of 0.3, every program cold;
master's, where the sheet kept the falls, 0.12 to 0.23 s at 24 000 and 0.35 to 0.59 s at 200 000):

| Scene | Steps of the past | 24 000 | 200 000 |
|---|---|---|---|
| The defaults (Viscosity 0.01) | 1 699 | 0.26 s | |
| Viscosity 0, circles placed on the main thread | the flight's | 0.26 s | 1.56 s, the main thread 1.13 s of it |
| Viscosity 0.001 | 16 990 | 1.66 s | 8.79 s |
| Viscosity 0, Sheet Orbit 0.5, placed, each orbit held for as long as it lasts | the flight's | 0.57 s | 2.59 s, 2.19 s of it the placing |

**Round a spin** (E13e, RTX, Spin 0.9, Orbit Birth or a sheet share of 0.3, every program cold; master's, where a
spin kept the falls, in brackets): matter in orbit at Viscosity 0, placed, 0.23 s (0.13) at 24 000 and 1.57 s (0.46)
at 200 000, 1.03 s of it the placing in slices; carried at the defaults 0.26 s (0.13) and 1.05 s (0.49); the sheet
placed 0.22 s (0.13) and 1.35 s (1.12), carried at the defaults 1.66 s (0.55) at 24 000. No task of 50 ms or more,
the page drawing 121 to 138 frames a second over the long ones. Placing round a spin takes some 16 µs a newborn
(Node), and a class's kind 19 to 62 ms of the law's work, both in slices.

**Placed a slice a frame** (RTX, `measure.mjs --born`, which now names the page's longest task from the call): the
placing on the main thread and the working out of its classes' kinds come in slices of about 8 ms, and no task
of 50 ms or more is left, the page drawing 114 to 146 frames a second meanwhile. Before, at Sheet Orbit 0.5 its
longest task was 296 ms at 24 000 and 2 104 ms at 200 000 (6 frames a second); matter in orbit at Pull Falloff 4
and Jet Length 4, 848 ms and 4 823 ms (3 frames a second), its wait 0.96 s and 5.48 s, now 1.11 s and 5.98 s;
the defaults at 200 000, 65 ms; the fall at Base Speed 0 and 200 000 goes up in 0.60 s.

```
node scripts/measure.mjs <dist> --born --set '<the scene, "frameRateCap":60>' --settle 1 --frames 0 --from 2 --wait 60
```

**What sets it.**
- **The past in draws of many steps.** A step of the past costs the card what a frame's step does, a record read
  and written for each particle, so the past goes up in draws of many steps, by a program of its own: a quarter of
  a step a draw (the integrated card: 0.064 ms a step of 24 000 and 0.54 of 200 000, against 0.27 to 0.40 and 2.4).
  A draw holds `PAST_DRAW_MOST`, 4 000 000 particle-steps, about a frame of the integrated card (at 200 000 a draw
  of 1 000 000 kept the page 3.45 s, 4 000 000 2.56 s, 16 000 000 2.50 s), and a draw of a growth's 500 newborn
  costs some 35 µs, mostly the draw's own. The same loop in the frame's own step
  cost every frame 7 to 23%, so that step stays one step a draw.
- **The past's program is waited for by nothing.** Started beside the programs the first frame waits for, it shared
  the driver's threads and the first frame came at 21 s against 12 to 19; so only a past of more than
  `PAST_PROGRAM_FROM` particle-steps starts it, and so does `prepare`. Until the driver has it (some 40 s into a
  visitor's first load on the integrated card, at once from the browser's cache) the past runs a step a draw.
- **The past as old as the stream.** Where the flight carries every birth away the past is `SETTLE_CROSSINGS`
  crossings of the field's sphere, 1 223 to 1 738 steps at any Pull Falloff, where the falls ran 320 822 steps at
  Pull Falloff 6 and 5.9 × 10^9 at 12: the page waited 0.7 to 1.0 s at 24 000 and 5 to 7 s at 200 000 on a busy
  integrated card, where the falls took minutes to years.
- **The main thread's share** is a draw handed over: 0.46 µs of scripts a step of the past; the span worked out in
  0.15 to 0.33 µs a frame; a newborn's speed 0.2 µs (109 µs for a growth of 500, 43 to 48 ms for a field of 200
  000); a newborn of orbit placed in some 10 µs, and of the sheet some 45 µs where an orbit's lifetime weighs its draw (`drawHeld`); no collection of the young heap over 60 000 frames.
- **Placing comes in slices.** A frame of the past places newborn and works out its classes' kinds (`orbitKind`,
  `sheetKind`, an orbit traced at a time) for a budget counted in the law's evaluations (`orbitSpent`, some 50 to
  130 ns each on the RTX machine's CPU, `SEND_WORK` and `FALL_WORK` a newborn besides), which the page sizes to
  `PLACE_SLICE_MS` (8 ms) by its own clock from what the last slice took (`particle_canvas.tsx`), growing it at
  most twice a frame; a film's render places `PLACE_WORK` a slice. The newborn go up in one send after the last
  slice, as the records one call places (`scripts/laws/birth.mjs`). A kind's working out was one task: 22 to 44 ms
  at Viscosity 0 and 290 ms at Pull Falloff 4 with Jet Length 4, whose 5 120 cells each trace an orbit.
- A film's first frame waits for the same past in slices (`carryPast` in `film_render.ts`); the `space` server keeps
  the programs, so a render after the first has the past's program at once.

**Open.** Pull Falloff 12 at the defaults with matter in orbit, 1.3 million steps, was not timed (some 100 s at 24
000 by the rates above).

## The strokes' stamp and the trails' fade

**Now.** RTX, stepped by `--rate 60` and read back (`696304c`, 10.12.2026), the default scene in 3D: the stamp 864
µs at Size Spread 7 and 851 at Particle Size 76, the slider's end; a whole step 0.30 ms. The integrated card, the
same way (`26d837e` and the change on it, 09.12.2026), at 24 000 and at 100 000 particles: the stamp 918 to 979 and
4 644 to 4 697 µs, the fade 107 to 121 and 164 to 181, a whole step 2 284 to 2 510 and 8 598 to 9 277, which is 1.28
and 1.04 times a step of the 8-bit stamp before F2.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --rate 60 --readback 8 --readback-passes composite,stamp,fade --set '{}' --set '{"numParticles":100000}'
```

**What sets it.**
- **The stamp's time, part by part.** The cost is blending into lit targets: a stroke blended into half floats has
  the card read back every pixel it covers, in the order the particles come. The stroke's light is not the cost:
  its `asin` by a table, a cheaper closed form or a flat disc left the stamp where it was, and its fragments with
  nothing written took 83 to 234 µs of 1 300. So a frame's strokes go into a layer cleared for the frame, in
  R11F_G11F_B10F, which the fade's one draw adds into the trails: 0.52 to 0.62 of F2's stamp at 24 000.
- **Light that adds** (F2) made a whole step 2.39 times the 8-bit kind's at 24 000 and 1.46 at 100 000, most of it
  the fade over the screen every frame. Owed and taken once it comes to a halving (`trailCarried`), a fifth as often
  at the defaults, the whole step took 0.56 and 0.77 of F2's.
- The second target, the layer in front of the holes, costs nothing measurable; two draws of a target each cost
  more than one draw of two.
- The quad reaches as far as the stroke's light (`STROKE_REACH`); cut at the disc's edge it took 0.85 of the stamp
  and lost 14% of a 1 px disc's light. A stroke is a strip of four vertices (29.11: the stamp 17% cheaper at the
  defaults and 24% at 200 000 than six).
- Trails in R11F_G11F_B10F would be the cheapest and leave the law: 7 bits hold a slow trail's light within 15 to
  78% at a 240 Hz display. The trails stay half floats; a frame's light alone rounds within 1.3%.
- Past these, the stamp's time is its quads' pixels: "Where a width's frame time ends it", below.

**Open.** The stamp, the fade and a whole step on RTX at the defaults, at 24 000 and 200 000 particles.

## The ring's light

**Now.** RTX: 15.7 µs a frame at 24 000 particles and 67 at 200 000 (29.11.2026); 66.7 to 66.9 for a disc of 200
000 in orbit (10.12.2026).

## The composite

**Now.** RTX, by its clock, µs a frame (10.12.2026): the default scene 344 to 358 (`cbd333dc` and D6 on it); a
second hole of Size 0.25, 345 to 385; a struck hole's wave out (Ringdown Clock 0.5 s, Sheet 1), 355 to 358; a
merger's wave out, 833 to 854, the merged hole's lens and oval; a blast's light out (the `BLAST_ECHO` variant), 536
to 575. A busy card reads up to 400 at the defaults. The integrated card, read back: 2 300 to 2 700 at the defaults.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"companionSize":0.25}'
```

**What sets it.**
- **Under D3D11 one pixel shader holds the whole function, gate or none.** A gated block the default scene never
  runs still costs it: a neutron star's face behind `u_neutron > 0` cost the default scene 61 µs (2.4%, the
  integrated card), and as a variant of its own nothing (**A neutron star's surface as physics gives it**). Long code
  for a rare scene goes into a variant (`VARIANT_SOURCES` in `particle_renderer.ts`: `NEUTRON_STAR`, `TRACED_DISC`,
  `BLAST_ECHO`), which `prepare` starts.
- **Constants that stay constants.** Twenty-five numbers made uniforms cost the composite 14% in a scene that draws
  none of their effects (05.12, a day whose readings stand five times above the others'); the nineteen kept read
  within the control's spread. Three stay constants, each with a comment: the power of the planet's air toward its
  rim (2.5), the power of the ring's Doppler factor (3), and the square of a star's brightness, the pass's hottest
  loop.
- What is the same for every pixel is worked out once a frame and sent: the hole's frame worked out a pixel cost 15
  µs (30 with a blast), and sent as `u_holeAhead`, `u_holeRight` and `u_holeDown` nothing (D2, **The lens sees
  through the scene's camera**).
- The second hole on its own plane costs 30 to 40 µs while it stands (D6). The main lens takes a pixel's angle from
  its ray only 90 degrees and more from the hole (`holeAngle`): for every pixel it read 13 to 43 µs dearer.
- The blast's echo is its march: some 190 µs at 0.3 rad and 32 steps at most (11 a pixel); 0.1 rad and 64 steps
  cost 450 (F11).
- **A wave moves no picture** (F6): the wave block left the composite, 61 µs cheaper with a struck hole's wave out
  and 32 with a merger's.
- A neutron star, its variant: the face's law (a black body, three `exp` and a fourth root a pixel) is 800 µs a draw
  cheaper than the noise it replaced, on a star as large as the frame (the integrated card), and **The neutron
  star's show leaves the engine** took 72 µs more; the bend through Ray Image's table adds 11 to 35 µs (**A planet's
  and a neutron star's mass**); the lean of its twisted field, one texel a pixel, nothing the card tells (**A neutron
  star's caps from its twisted field**).
- Under the card's noise: the lens's sweep without the card's `asin` (B9) and from the pixel's lengths, the
  stylized lens taken out, the uniforms named by rows (**Names for the packed uniforms**: with the names put back
  every source reads as before, and `gl_calls.mjs` counts the same calls), the second hole's ring from where it
  stands (B1).
- With 3D off the front layers draw as in 3D (G1, **One engine**): 42 µs, 1.7%, on the integrated card.

**Its cold compile** (`lab.mjs shaders`): the composite 9 to 38 s on the integrated card by its load; the star's
variant 0.80 to 0.83 of the traced disc's, both together 1.00 of it. Every variant holds the lens, so none stands
unchanged to read a change to the lens against.

## The finish: the bloom and the grade

**Now.** RTX, Bloom 3, single runs (06.12.2026, a day whose composite read five times its usual): the bloom's levels
685 µs, the finish pass 458. A frame that neither blooms nor is graded draws the composite's text unchanged.

**Open.** A series of five, and a grade alone (`--set '{"gradeSaturation":0.5}'`): the next change to the finish
takes them first.

## The sheet, the photons and the lines

**Now.** RTX (10.12.2026), µs a frame: the sheet at 24 rings, Well Shape 0, 10.0 to 10.6, and Well Shape 1, 5.0 to
6.1 (`e5cc97b7`); Sheet 1 with a wave out, 37 to 38. The integrated card, read back: the sheet at 0.35 with Light
Front, 223 to 418; the photons, 2 048 on a trail of 2 radii, 100 to 147, and 4 096 on a trail of 6, 359 to 363.

```
node scripts/bench.mjs passes <before> <after> <before> <after> --readback 8 --readback-passes sheet,photons --set '{"gridSheet":0.35,"gridFront":1,"gridFrontX":-10,"gridFrontY":1.5,"gridFrontRun":14,"gridFrontPhotons":1}'
```

**What sets it.**
- These passes are the pixels their quads cover: their widths, below.
- **Light and matter at one radius on the sheet** (B5): the sheet's measure at each vertex costs nothing the card
  tells; a photon's 32 pieces (`PHOTON_PIECES`) cost some 50 µs over 16 at 2 048 photons, only while Photons is on.
  The photons' table read by its clock (`tickAt`) costs nothing the card tells.
- The draws a frame makes (the review of 06.12): Field Lines 4 draws of 12 336 instances, each line's half no longer
  drawing the whole row; Drag Rings 6 draws; a flow's particle a quad of four corners by six indices. Field Lines'
  rows are laid once while the hole grows on the screen.
- A whole step leaves the flows out (a frame not shown skips them): a flow is timed by its draws.

## Where a width's frame time ends it

A width a quad is stamped at, for every particle or piece of a line, ends where the pass that draws it takes a 60 Hz
frame (16.7 ms) by itself: at the width between the two measured round it where a straight line between them reaches
16.7 ms, rounded down; earlier where its picture or its own range stops it (the earlier end holds); at the frame's
reach, 2 400 CSS px, where the card draws that in less. **Where a width's frame time ends it, on the RTX 3070**
(`696304c` with the sliders' ranges widened, 10.12.2026, each knob's scene with its effect on, the pass read back;
the stamp and the flows stepped by `--rate 60`), µs a frame at a width in CSS px:

| Knob | Its scene | Pass | Width: µs | The end |
|---|---|---|---|---|
| Sheet Line | Sheet 0.85 | sheet | 140: 2 002; 256: 6 084; 384: 11 992; 448: 15 849 and 16 362; 480: 20 123; 512: 21 852 and 22 826 | 454 |
| Photon Width | Front Photons 1, Front Run 12 | photons | 192: 3 081; 384: 11 650; 448: 15 805; 480: 18 054; 512: 20 579; 768: 45 323 | 460 |
| Field Line Width | Sheet 0.85, Front Field 6 and its line | photons | 630: 3 473; 1 200: 10 328; 1 600: 15 357; 2 400: 23 376 | 1 733 |
| Axis Width | Spin Axis, spin 0.9 | marks | 710: 2 964; 1 200: 7 190; 1 600: 10 785; 2 400: 13 100 | 2 400, the frame's reach |
| Ring Width | Drag Rings, spin 0.9 | marks | 770: 2 609; 1 200: 5 510; 1 600: 7 729; 2 400: 9 681 | 2 400, the frame's reach |
| Path Width | Light Path | marks | 2 140: 3 356; 2 400: 3 528 | 2 400, the frame's reach |
| Straight Width | Straight Path | marks | 2 070: 2 491; 2 400: 2 746 | 2 400, the frame's reach |
| a flow's Size | Flow A 1.8, 6 000 particles | flows | 87: 4 204; 160: 13 110; 176: 15 780; 192: 18 685; 384: 72 019; 768: 266 804 by the card's clock | 181 |
| Particle Size | 3D, the defaults | stamp | 76: 851; 105: 1 473; 160: 3 223; 256: 7 796 | 76, the picture's |
| Particle Size | flat | stamp | 128: 1 529; 256: 5 516 | 3D's |
| Min Size | 3D | stamp | 45: 1 515; 59: 2 467; 96: 5 984 | 59, the picture's |
| Min Size | flat | stamp | 59: 2 370; 96: 5 864 | 3D's |
| Size Spread | 3D, the defaults | stamp | 7: 864; 7.51: 1 608; 7.99: 2 776 | 7.99, its own range |
| Beam Width | Beams, Beam Run 6 | photons | 2 400: 298 | 2 400, the frame's reach |
| Path Arrow, Turn Arrow Head, Ring Head | their lines | marks | 2 400: under the clock | 2 400, the frame's reach |
| Orbiting Star Size | 8 stars | orbits | 2 400: 13 308 | 2 400, the frame's reach |

```
node scripts/bench.mjs passes <a build, ranges widened> --seconds 2 --readback 8 --readback-passes sheet,photons,marks,orbits --set '{"gridSheet":0.85,"gridLine":384}' --set '{"gridSheet":0.85,"gridLine":448}' ...
node scripts/bench.mjs passes <a build, ranges widened> --rate 60 --seconds 2 --readback 8 --readback-passes stamp,flows --set '{"particleSize":76}' ...
```

- **The two widths are climbed to in measured steps**, until the pass reads 10 to 25 ms: a line through thin
  widths misses the end by half, since a quad's pixels grow with the square of its width and a pass under a few ms
  reads noise on the integrated card. Every knob is read at one width before any at the next, in one bench, so a
  lost context stops the climb at its first width; a background shell stops at two hours, so a longer probe goes
  in parts.

- **The picture's end holds where it comes first.** Particle Size stops at 76, where a disc lays light as its area
  and half the frame is white (152 moves the frame 24% as much as the default to 76 does); Min Size at 59 (118 moves
  it 22% as much); Size Spread at 7.99, where its widths, 2 to the power of itself each way, reach Size's whole range
  from any Size (log2(76 / 0.3)). Path Field's end is its picture's, 50: the light path's tracer takes 2 to 4 ms at
  any Path Field since B8. A line's width was not looked at for its picture.
- **A discrete card holds wider**: on the integrated card the lines took five to eight times RTX's time and the
  stamp ten, so frame time ended Sheet Line at 140 and Photon Width at 192 there. The ends are RTX's; every other
  pass of a frame comes on top of these.
- Orbiting Star Size 2 400 read 13.3 ms here and 7.5 on the integrated card on an earlier build whose orbits drew one
  target, where they draw two now; why it reads dearer on the faster card was not looked for. It stays under a
  frame.

## The main thread's part, `advance`

**Now.** `bench.mjs advance` on the laws' stand-in, Node 24 on the AMD Ryzen 7 5700X3D (F6, 10.12.2026, a busy
machine), µs a frame: the defaults 46 to 84; a merger's wave out in 3D as the camera sways (Orbit Speed 0.15, Sheet
1) 260 to 288; a struck hole's wave out 47 to 66.

```
node scripts/bench.mjs advance <before> <after> --set '{}' --set '<the scene>' --frames 2-600
```

**What sets it.**
- **What a merger's ringing keeps from one frame to the next**: a plane's weights (Wigner's matrix, with the
  harmonics at a right angle) kept while the plane stands, the shape's modes once a frame, Wigner's small d from
  coefficients laid once (`smallDAt`): 0.38 of the frame before them with the camera still and 0.74 swaying. F6 then
  took the sky's rows of the merger's table away (0.72 of the frame before, swaying). Building the merged hole takes
  2.8 ms once a merger (`fitMerger`, `buildMergerRing`).
- **A magnetar's loops laid from its magnetosphere**: the loops are laid again whenever what a shell is made from
  changes, so a film that moves Field Twist lays every shell each frame: four shells 130 to 140 µs a frame
  (`node scripts/magnetosphere/lay_bench.mjs [<checkout>]`), where forty halvings of the flat dipole took 1 700. The
  star's lean table is refilled while the twist moves, 17 to 22 µs a frame, and not while it holds (**A neutron
  star's caps from its twisted field**).
- An index written `w[-first]` where `first` is 0 is -0, which V8 takes for no integer: it threw `foldWeights`'s
  compiled code away and boxed every number at a film's low twists (the heap grew 644 bytes a frame against 138).
  Such an index is written as a number.
- The orbiting stars, 128 of them: 42 to 132 µs a frame by the scene (06.12), 32 run backwards with no horizon.
- The second hole's ring (`ringRatio`) is worked out again on each frame its distance moves: 16.6 µs.
- Ray Image's table, 20.6 ms of sums once a page, is summed while the driver compiles.

## A paused film's turn

**A paused film's turn, its tail from the trails' brightest** (09.12.2026, the integrated card at 1080p): a turn
steps the frames whose light the trails still hold, from a copy through the viewer's camera (docs/film_rules/player.md,
"The film mode is a video player first").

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
