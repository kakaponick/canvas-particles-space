# What the composite costs

The composite fragment shader, cut from `docs/frame_cost.md` (11.12.2026) for those who change the composite,
its variants or an effect it draws (`composite_shader.ts` with its `composite_*.ts`, the blast's echo): what
it costs the card a frame by scene and to compile. The ledger's rules (a change's numbers replace **Now**, its
before and after go into its commit), the machine's turn and the cards are `docs/frame_cost.md`'s.

## The composite

**Now.** A struck hole ringing at Wobble Size 0.1 (Ringdown Clock held at 0.3 s), its quadrupole bending the
lensed light past 1.5 shadow radii (F9 on `806d8df9`, 13.12.2026, three runs each in turn): 476.1 (452.2 to 493.3)
against master's oval alone, 478.4 (359.0 to 492.7), 0.995 of it, within the card's scatter; the bend stands in two
branches the hole's ringing opens (`lab.mjs hlsl`: temps 28 as before, slots +114, div +9). RTX by its clock, µs a frame, two runs each (10.12.2026, F13 on `0c32ab38`): the default scene 404 to 471;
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
With the pair's clock that the light keeps (F27, 11.12.2026, on `d240c395`, `--rate 60`, a Blast Clock held, so a
trace on every frame; two runs each, alternated, master's in brackets): the pair of Size 0.7 that turns, the
composite 7 433 and 7 504 (6 718, 6 741), its sheet table 1 861 (1 539, 1 549), a frame's draws 10 115 and 9 974
(8 919, 8 883); round a main hole of Spin 0.9, whose spin turns the plane, the composite 17 470 and 18 370 (12 375,
12 533), the table 3 660 and 3 699 (2 401, 2 412), the draws 22 249 and 23 210 (15 297, 15 443); with the second
hole at Spin 0.7 too, 18 106 and 18 155 (12 130, 12 410), the table 3 640 (2 322, 2 328); at Inspiral 1, 11 840 and
13 322 (6 597, 6 781), the table 3 361 and 3 365 (1 534, 1 558). The page's whole step, where a spin turns the
plane, 1 377 to 1 386 µs (576 to 726): the blast's own shot to the camera keeps the clock at each of its steps. The
step's text and inputs are master's; it read 1 024 to 1 087 (406 to 424) only where a frame's draws ran past
16.7 ms. With the Blast Clock running, the table is traced once in 60 frames for each of those pairs.
With the clock read from its table (F27's table, 12.12.2026, taken on `4385cf82` against master `ebf34ac1`, the
clock worked out on the card, in brackets; `--rate 60`, a Blast Clock held, two runs each, alternated): the pair
of Size 0.7 that turns, the composite 7 531 and 7 582 (7 449, 7 490), its sheet table 1 816 and 1 818 (1 867,
1 863), a frame's draws 10 000 and 10 004 (9 955, 9 946); round a main hole of Spin 0.9, 17 023 and 16 871
(17 893, 18 348), the table 3 394 and 3 389 (3 701, 3 709), the draws 20 918 and 20 771 (22 095, 22 563); with the
second hole at Spin 0.7 too, 17 115 and 16 991 (18 132, 17 814), the table 3 374 and 3 399 (3 665, 3 643), the
draws 21 001 and 20 909 (22 312, 21 969); at Inspiral 1, 10 831 (13 204, 13 331), the table 2 707 (3 364, 3 359),
the draws 14 179 (17 144, 17 586). Round a spinning pair the composite still reads some 4.5 ms over the turning
pair before F27 (12.1 to 12.5 ms), and the frame 21 ms: F30. Reading the table is not it: the clock's read cut to
the line's place (6 texels of 18), or without the spins' Hermite, read the same, 15.9 to 17.4 ms against 15.9 to
16.6; a read of two texels that lays the holes amiss read 4.8 to 7.0, its rays meeting another pair.

With every light it draws added in light and the gamma taken once (F22, 12.12.2026, on `749856a9`, `--rate 60`, two
runs each, alternated, master's in brackets): the default scene 382.2 and 461.0 (281.6, 433.5); a blast's light
out round a hole (`{"blast":3}`) 497.9 and 530.1 (541.1, 459.3); the Traced Disc preset at Disc Heat 1 619.9 and
674.4 (595.6, 621.7), each within the card's noise. FXC counts the plain composite's slots 6 903 -> 7 058, 21
`log` and 20 `exp` more, nearly all in the parts a scene draws only when they are on: a part's look is made
light by its own power of the gamma (`screenLight`), and the gamma the particles' layer and the front's took is
taken once for the whole.

With each moving hole's own field boosted for the echo's light (E36, 12.12.2026, against `ebf34ac1`, `--rate 60`,
Blast Clock 3, two runs each, alternated, master's in brackets): the pair of Size 0.7 that turns, the composite
12 748 and 12 783 (7 431, 7 489), 1.71 of it, the sheet table 3 971 and 3 983 (1 854, 1 868), a frame's draws
17 425 and 17 416 (10 063, 9 746); with spins 0.9 and 0.7, the composite 24 574 and 25 875 (16 938, 17 043), 1.48,
the table 5 709 and 5 708 (3 642, 3 641), a frame 30 659 and 31 961 (21 087, 21 185). Taken as nature's law for
moving holes, which runs only in a blast between them; F30 of docs/physics_plan.md reads each part's share and
holds the shots and the ray's share that would light the rest (`e36-echo-boosted`, three times the frame).
With what is drawn with no shift of its own taking the camera's climb (F32, 12.12.2026, `bench.mjs passes --keep-base
--runs 3`, in turn, master's in brackets): the default scene against `28d871f7`, the composite 421.8 (330.4 to
449.0) against 398.2 (380.5 to 469.4), 1.059 of it, the frame 1.001; with the sky on (`{"skyLight":1}`) against
`5f2b83c0`, 430.4 (403.1 to 480.0) against 452.2 (425.9 to 462.3), 0.952. `lab.mjs hlsl`: the plain composite
+8 slots and +4 of math (one `exp`, `climbed`, on every pixel), its branches master's.
With the moving march's step held to each hole's turn and short of the merger and the sheet's table shot 32 times (F30,
12.12.2026, against `e3408438`, `--rate 60`, Blast Clock 3, two runs each, alternated, master's in brackets): the
composite the same, round Size 0.7 turning 13 174 and 12 349 (12 722), with spins 0.9 and 0.7 24 339 and 24 560
(24 649, 24 394); the sheet table 1.19 of it, 4 771 and 4 775 (4 025), 6 247 and 6 360 (5 289, 5 251); a frame's
draws 18 359 and 17 530 (17 169, 17 157), 30 967 and 31 302 (30 316, 30 023). The grains of the turning pairs' mirror
row hold by it, at the still pair's share, where E36's branch took half the share for them at three times the frame.
With light's own boosted pull, each hole laid once a pull (F30, 12.12.2026, `lightBoosted` against `bdfffb89`, `--rate 60`, Blast
Clock 3, two runs each, in turn, master's in brackets): round Size 0.7 turning, the composite 12 172 and 12 147 (13 146,
13 126), the sheet table 4 001 and 4 029 (4 744, 4 767), a frame's draws 16 570 and 16 577 (18 306, 18 302); with
spins 0.9 and 0.7, the composite 22 408 and 21 621 (24 472, 24 661), 0.89 of it, the table 5 181 and 5 160 (6 315,
6 375), 0.82, a frame's draws 27 976 and 27 156 (31 172, 31 424). The hole laid once alone, its divisions as before,
read 11 760 and 12 084, 4 011 and 4 032, 16 173 and 16 519; and 22 821 and 22 843, 5 354 and 5 377, 28 551 and 28 597.
With the camera's rays on a coarse grid and light lost off the sheet stopped (F30, 12.12.2026, against `713da5b0`, `--rate 60`,
Blast Clock 3, two runs each, in turn, master's in brackets, us): round Size 0.7 turning the composite 3 530 and 3 612 (11 910,
12 188), the sheet table 4 002 and 4 037 a trace (4 025, 4 038); with spins 0.9 and 0.7 the composite 6 100 and 5 846 (22 272,
22 510), 0.26 to 0.27 of it, the table 5 119 and 5 138 a trace (5 163, 5 212), a frame with its trace some 11.4 to 11.6 ms of
draws (27 825, 28 118). So light a frame, the page drew two frames a step there, the table and the step on every other one.
The default scene 300.5 and 359.4 (367.1, 411.8), its path off and its assembly master's. The grid's own pass is the
composite's program drawn over a quarter of the pixels and a ring; the composite reads 70% of the pixels facing the sheet
between its rays and marches some 1 to 3% of them on their own, 3 to 5% of the pulls nature's law takes.
With the sheet table's shots marched in the pair's own frame (F37, 12.12.2026, against `13e8c34a`, `--rate 60`, Blast Clock 3,
two runs each, in turn, master's in brackets, us a trace): round Size 0.7 turning 3 215 and 3 440 (3 987, 4 029), 0.80 to 0.86;
with spins 0.9 and 0.7 4 930 and 4 904 (5 120, 5 119), 0.96; a frame's draws 5 366 and 5 518 (5 762, 5 838), 8 776 and 8 764
(8 820, 8 874); the composite's program master's. `lab.mjs hlsl --loops`: temps 125 -> 108, the components live into the
march's loop 204 -> 171 and at the most inside it 387 -> 354, where the composite's moving march holds 107 and 289.
With the sheet table's texel taking the first light, sought in planes round a hole from either side, 96 shots at most (F31,
13.12.2026, against `d503babf`, `--rate 60`, Blast Clock 3, two runs each, in turn, master's in brackets, ms a trace): round
Size 0.7 turning 7.89 and 7.89 (3.42, 3.42), 2.31 of it; with spins 0.9 and 0.7 9.89 and 9.80 (4.68, 4.91), 2.01 to 2.11; a
frame's draws 7.70 and 7.72 ms (5.56, 5.46), 11.26 and 11.20 (8.48, 8.73); the composite master's. The bound sets it: master's
own search with 32 -> 96 shots read 2.27 and 2.10 of itself, and 943 texels of 720 896 over the survey's 22 tables run to it
dark, a few dozen a table by a hole; 32 shots read 1.38 and 1.17 of master's and leave 313 texels of the survey's 44 881 dark or
late, 48 leave 19. Not the dark texels alone: over every texel of the bench's two tables (F38, 13.12.2026, the march's stages a
texel) the slowest lit texel takes 20 288 round Size 0.7 and the slowest dark one 21 356, with spins 13 004 and 18 648, so a
test that stopped every dark texel at once would leave the slowest march at 0.95 and 0.70 of now; the rest is lit texels a hole
leaves as their light gets there, found at 48 to 96 shots (F38). No place a hole leaves goes unlit in nature (F42).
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
  cost 450 (F11). Held while a slow matter front's flare may still be seen (13.12.2026), it costs a frame at Echo
  Stays Lit 0 that the flat front drew before 91 and 104 µs more (457.2 and 378.7 to 548.1 and 482.3, two runs in
  turn, Blast Clock 5, Matter Speed 0.03, the sheet 4 radii before the default hole); at the defaults it was held
  already. Round a spinning hole it is Kerr's ray (F15), some 450 µs more than Schwarzschild's: 48 RK4 steps
  at most of the radius in Mino time, the sphere's motion in two half steps of its own a step. Round a pair it is
  the march through both holes' pull (F13), some 1 000 µs: 48 RK4 steps at most, 6.1 a pixel, where 8.3 a pixel took 1 100 to 1 180; its steps fall faster than its time, a warp waiting on
  its rays that pass close to a hole. The table of the blast's light, 128 by 128 shots, is traced only when the
  pair's shape changes: a still pair's frames hold none, and a pair its waves close (Inspiral 50) traces it on
  43 to 69% of its frames, some 730 µs a trace, 316 to 503 a frame (`echo table` among the passes).
- Round a pair that moves or spins the march's pull is light's own text of the step's (`lightPull`, `lightSpun`,
  F16), some five times the still pair's a pull and near twice that where a hole spins, 96 RK4 steps at most;
  asked as the step's pull and its pace in turn it cost the composite a tenth more and the table an eighth to a
  fifth. Its table over the sheet, 256
  by 128 shots of up to 96 marches each (F31: a warp waits on its texels that never land, a few dozen a table by a
  hole, which run to that bound), is traced when its shape moves a ten-thousandth in the sheet's own frame
  (`echoSheetShape`): once for a pair that stood one way at the blast, however the camera turns about itself (Hand
  Float turned the sheet 2 to 3e-5 rad a frame, and a trace with it), once too where a spin turns the orbit's
  plane or the waves close the gap, since the table keeps the pair's clock as it stood at the blast (F27), and on
  every frame with a Blast Clock held or run off the scene's pace. A trace costs the main thread the
  blast's own shot to the camera too, 0.45 ms (`sheetHere`), and reads 3% longer on the card where the texels
  behind a hole, whose shots are many, lie across the table's seam: its angles start a quarter turn before the
  main hole's side.
- The pair's clock (F27) is read at each stage of the march from its table (`clockTable`, the texture on
  `clockTable`'s unit): 18 texels and Hermite's quintic, the gap the closed form's. Its arithmetic worked out on
  the card, the precession's five-point quadrature and the exact rates, read 0.9 to 2.5 ms dearer a frame. A
  spinning pair's composite still reads some two fifths over a turning pair's before F27, which the table's read
  does not explain, nor the march's length: round a pair whose plane precesses the camera's rays take the steps
  they take round the same pair on its circle (12.03 and 12.09 a ray round two equal holes 5.7 r_s apart, 5.62 and
  5.61 round Size 0.7 at 20.8, 1 734 rays each in Node; F30).
- **The moving march is its pull** (F30, 12.12.2026, fxc's assembly by `lab.mjs hlsl`): the loop's round holds 1 848
  slots and 18 texture reads, its four loops over the two holes 752 slots run twice each (`pairBoosted` lays each
  hole again in its second loop, which holds the step's temporaries down), at 86 temporaries; a ray takes 20 to 45
  pulls at the card's share, so the composite is pixels times pulls times the pull. A step sized by its own error
  (Dormand and Prince's 5(4), Bogacki and Shampine's 3(2)) took as many pulls a ray as RK4 by the stride at the same
  gap. Its step held to each hole's turn and short of the merger costs the camera's rays round Size 0.7 at Distance 8
  no step (7.16 a ray either way, 719 rays) and round two equal holes 5.7 r_s apart 11% more; fxc counts 27 slots
  and 3 divisions more in each moving variant, its temporaries the same.
- **Slots cut from the pull buy a third of their share** (F30, 12.12.2026). `lightBoosted` lays each hole once a pull,
  the two holes written out where the step loops, and takes each inverse once: the slots a round of the march runs
  where a hole spins 1 122 -> 843 for the pull (the round some 1 610 -> 1 330) and its divisions 90 -> 37, where
  neither spins 715 -> 528 and 53 -> 27, at 92 temporaries against 86. The composite came to 0.89 to 0.93 of
  master's and the sheet table to 0.82 to 0.85; the divisions' part of it was 0 to 4%, and 16 more cut from
  `pairStillMoved` (22 slots) were left to the card's scatter. A cut is read off the assembly first, in lanes, and
  judged by its bench.
- **The moving march is its lanes; the sheet's table its temporaries** (F30, 12.12.2026, `bench.mjs passes --rate
  60` on `e41a68ea` with probes, spins 0.9 and 0.7, Blast Clock 3). The card runs one operation a component, so a
  slot of fxc's is as many lanes as its write mask is wide (a `dp3` three): a round where a hole spins runs some
  2 250 lanes where fxc counts 1 280 slots, and on the bench's frame (34.5 pulls a pixel, every pixel facing the
  sheet) that is 1.6e11 lanes, 15 ms at the RTX's peak of single floats where the composite reads 21; slots had put
  it near 8. A probe with 65% more lanes a round read 1.74 of the composite and 1.75 of the table; 24 vec4 carried
  through the march (temporaries 92 -> 128) 1.12; a warp of 8 by 4 pixels runs 1.02 of its lanes' pulls. A quarter
  of the pulls are rays that meet no sheet and run the loop's 384 (the loop held to 192 read 0.89 of the composite): a third of them head off the sheet far out, which `leavesPair` stops
  for 3 to 4% of the pulls, its answers the same; two thirds circle the main hole by its photon sphere.
  The table's program, 125 temporaries with the aim's search carried through the march, reads 5.1 ms where its lanes
  at the composite's rate are some 1.4, and 24 vec4 more took it to 54 (the runs in the commit 46a6c2c8). Marched in
  the pair's own frame (F37), the pair read from the pass's uniforms and no longer turned into each aim's frame, 108
  temporaries, 4.9 ms round spins 0.9 and 0.7 and 3.2 to 3.4 round Size 0.7 turning: what still stands live through
  its march over the composite's, 171 components against 107, is the search's own state, and inside the spinning
  pull the most live, 354, over the 255 registers a thread of the RTX holds (whether its driver spills there is inferred, not measured). A cut of a long loop is read with
  `lab.mjs hlsl --loops` before its bench.
  Since then the camera's rays are marched on a coarse grid (F30, docs/scene/echo_moving.md), a quarter of them and the
  pixels where they part: the composite round the spinning pair 0.26 to 0.27 of nature's every ray; the table stays.
- **A wave moves no picture** (F6): the wave out of the composite is 61 µs cheaper with a struck hole and 32 with a
  merger.
- A neutron star, its variant: the face's law, a black body, is three `exp` and a fourth root a pixel; **The
  neutron star's show leaves the engine** took 72 µs more; the bend through Ray Image's table adds 11 to 35 µs
  (**A planet's and a neutron star's mass**); the lean of its twisted field, one texel a pixel, nothing the card
  tells (**A neutron star's caps from its twisted field**); the face seen from where the camera stands, its
  ray's leg past the camera (`cameraLeg`) a pixel, 54 slots of 7204 and no temporary, nothing the card tells: the
  pass with a star at Black Hole Size 7 and Zoom 3.25 read 1.270 and then 0.932 of master's, three runs each in
  turn, master's runs spread 20% and 3.6% (13.12.2026).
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
for `prepare`; the sheet table's program 3.6 s, the still table's 1.0. With the pair's clock in the march (F27,
11.12.2026, on `5b9e821f`) the `ECHO_MOVING` variants compile in 132.5 s, with the star 133.0, the traced disc
157.9, both 173.3, where the same without it read 20.1, 22.5, 33.2 and 38.1 in that run (on `d240c395`, 114 to
160 against master's 24 to 32), and the sheet table's program in some 35 s against 3.6: `prepare` starts them in
its second stage, so on a cold cache a blast round a moving pair shows its echo's light straight until the
driver has them (docs/render.md, "The page never waits for a shader").
Read from its table (12.12.2026, on `ebf34ac1`), they compile in 26.5 s, with the star 24.4, the traced disc 33.0,
both 34.7, the same without it 18.1, 17.9, 27.3 and 27.9 in that run, and the sheet table's program in 4.5 s. What
had held them was one branch: the line's rates turned from the gap's to the moment's under `if`, inside the march's
loop, compiled the sheet table's program in 25.7 s, written with no branch 3.5 s (a probe of that program alone in
a Chrome, five texts in turn: without the turns of frame 23.0 s, the spins' Hermite 25.3, the merged hole 23.4).

**The traced disc's variant** (11.12.2026, on `cd2c9748`): `lab.mjs shaders` read it 23.0 s, the star's 13.3 (0.58
of it, 0.80 to 0.83 before F7's Kerr ray), with every program `prepare` starts at once; with only the three
one-part variants started, 14.0, 8.7 and the echo's 13.1. Alone in a Chrome of its own it takes 8.7 s, the plain
composite 5.4, the disc's text before F7 7.9: the 23 s is the queue, the disc's part of it some 3 s. FXC on
ANGLE's HLSL of the variant (`lab.mjs hlsl --only composite,TRACED_DISC`; `/O2` and `/O3` count alike) counts 8 518 slots, 6 898 without the disc:
Schwarzschild's closed form 818, Kerr's ray 491, the gas's shift 157, its heat 140. Skipping FXC's optimizer
compiles it in 1.7 s against 8.5 to 9.8 at any level, so the seconds are the optimizer's; they follow the text's
size, not its slots, and no one part holds them: each part taken out saved 0.5 to 1 s. A reshape is read so:
slots point at the part, FXC's seconds over five rounds in turn decide, and the lab's ratio to the star's variant
of its own run says what the page gains.
- **One call of `discJacobi` a crossing** (`discRadii`): 214 slots fewer, FXC 0.3 to 0.6 s faster in each of five
  rounds, the composite with the Traced Disc preset at Disc Heat 1 568 to 623 µs against master's 470 to 648
  (`bench.mjs passes --rate 60`, four runs each in two orders), within the card's noise. With it, on `b921949a`,
  `lab.mjs shaders` read the variant 18.0 s and the star's 13.0 (0.72), while F27's four `ECHO_MOVING`
  variants, started beside them, took 119 to 154 s.
- Not cuts: the 32-step loop of Kerr's ray stays a loop (1, 8 and 32 steps compile alike); its four rates written
  once, in a loop over the stages, 21 slots; the crossing's refinement is 118 slots; the crossings of
  `discRadii` kept rolled by a mask (their components are written by index, which FXC can only write out) 158
  slots and no second; the crossings kept in a struct a step (V1) 10.9 s against 8.7.
