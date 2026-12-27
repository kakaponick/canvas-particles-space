# What the composite costs

The composite fragment shader, cut from `docs/frame_cost.md` (11.12.2026) for those who change the composite,
its variants or an effect it draws (`composite_shader.ts` with its `composite_*.ts`, the blast's echo): what
it costs the card a frame by scene and to compile. The ledger's rules (a change's numbers replace **Now**, its
before and after go into its commit), the machine's turn and the cards are `docs/frame_cost.md`'s. **Now** is a
table by scene: a row a scene with its last measure, which the change that times that scene next replaces, a new
scene a new row; earlier rows are in `git log -p docs/composite_cost.md`.

## The composite

**Now.** RTX by its clock, µs a frame unless a row says ms, each build's runs in turn with the build before
(`--keep-base --runs 3`, or two runs each alternated); `--rate 60` where the row says so. The scenes of the bench:
```
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{}' --set '{"blast":3}' --set '{"companionSize":0.7}' --set '{"blast":3,"companionSize":0.7}' --set '{"blast":3,"blackHoleSpin":0.9}'
```

| The scene | The composite | Measured |
|---|---|---|
| The defaults | 300.5 and 359.4 | 12.12.2026, `--rate 60` |
| The defaults, the integrated card read back | 2 300 to 2 700 | 10.12.2026 |
| The sky on (`{"skyLight":1}`) | 430.4 (403.1 to 480.0) | 12.12.2026, three runs |
| The nebula at its defaults (`{"nebula":1}`) | 221.6 and 442.0, the defaults of the same runs 343.7 and 415.4: within the card's scatter | 23.12.2026, `--rate 60` |
| A camera seen in motion (`{"cameraSpin":18,"cameraOwnSpeed":1}`) | 287.5, the same turn seen at rest 280.5 and the defaults 271.0 | 28.12.2026, one run on an RTX A4500, `--rate 60 --readback 8` |
| The falling camera over a nebula and stars, no field: `cameraFall` 0.3 looking level, and 3 looking at the hole | 335.5 and 303.1, the scene's own camera of the same run 425.6 | one run |
| The same round a hole of spin 0.95: `cameraFall` 0.4 falling, looking level, 3 looking at the hole, and 1.1 looking at what is left of the sky | 1 677, 875 and 481, the scene's own camera round it 1 127 | one run, read back 8 times (`--readback 8`) |
| The falling camera hovering at 1.02, looking up, no field: the default stars; `starBright` 3; Hubble's sky at `starCount` 2 000 | 273, 709 and 1 740 | 26.12.2026, an RTX 3090 Ti by Vulkan, a pod, `--readback 8` |
| A struck hole ringing at Wobble Size 0.1, Ringdown Clock held at 0.3 s | 476.1 (452.2 to 493.3) | 13.12.2026, three runs |
| A struck hole's wave out (Ringdown Clock 0.5 s, Sheet 1) | 355 to 358 | 10.12.2026 |
| A merger's wave out, the merged hole's lens and oval | 833 to 854 | 10.12.2026 |
| A second hole of Size 0.7 | 381.5 and 327.6 | 11.12.2026 |
| A second hole of Size 1, Orbit Tilt 60, each hole seen through the other's rays | 525.7 and 528.1 (442.3 and 443.0 before) | 27.12.2026, a pod's RTX 3070 by Vulkan, `--rate 60 --readback 8` |
| A blast's light out round one hole (`{"blast":3}`) | 497.9 and 530.1 | 12.12.2026, `--rate 60` |
| A blast round a hole of Spin 0.9, its echo on Kerr's ray | 1 530 to 1 690 | 10.12.2026, four runs |
| A slow matter front's flare: Blast Clock 5, Matter Speed 0.03, Echo Stays Lit 0, the sheet 4 radii before the hole | 548.1 and 482.3 | 13.12.2026 |
| A blast round a still pair of Size 0.7 (Orbit Speed 0) | 1 657 to 1 922 | 10.12.2026 |
| A blast round a still pair of Size 0.7, the main hole at Spin 0.9, its sheet table traced once | 905 and 908 | 11.12.2026, `--rate 60` |
| A blast round a pair of Size 0.7 that turns, Blast Clock 3 | 3 530 and 3 612; its sheet table 7.89 ms a trace; a frame's draws 7.70 and 7.72 ms | the composite 12.12.2026, the table and the draws 13.12.2026; `--rate 60` |
| The same with spins 0.9 and 0.7 (`"blackHoleSpin":0.9,"companionOwnSpin":0.7`) | 6 100 and 5 846; the table 9.89 and 9.80 ms a trace; the draws 11.26 and 11.20 ms | the same |
| The turning pair round a main hole of Spin 0.9, the Blast Clock held | 17 023 and 16 871; the table 3 394 and 3 389; the draws 20 918 and 20 771 | 12.12.2026, `--rate 60`, before each moving hole's field was boosted and the camera's rays went on a coarse grid |
| The turning pair at Inspiral 1, the Blast Clock held | 10 831; the table 2 707; the draws 14 179 | the same |
| The Traced Disc preset at Disc Heat 1 | 619.9 and 674.4 | 12.12.2026, `--rate 60` |
| The same at Spin 0.9, the disc in the spin's equator on Kerr's ray | 2 142.2 and 2 179.4 | 11.12.2026, `--rate 60` |
| A neutron star at Black Hole Size 4, no field (`"fieldEnabled":false,"ringEnabled":false,"blackHoleSize":4,"neutronStar":1,"neutronSurface":1.6,"neutronTilt":45,"spinTilt":75,"neutronField":12`) | 558.9 and 367.8 | 25.12.2026, `--rate 60` |
| The same with its radio beams (`"neutronBeam":0.8`) at Pulsar Period 1; 0.0334, the Crab's; 0.0014 with Dipole Field 9 | 1 250 and 1 226; 1 396 and 1 360; 3 697 and 3 702 | the same |
| A telescope's sky at 1080p, no field, no hole: packed through Hubble (Star Cloud's keys) | 2 662 | 26.12.2026, an RTX 3070 by Vulkan, a pod, `--readback 8` |
| The same, sparse through Webb (Webb Field's) | 2 490 | the same |
| The same frame with the eye's sky; with none | 232; 184 | the same |
| Four and sixteen bodies of a star system (`crowd` of `scripts/lab/system.js`), the sky bent past each, over the same bodies with no mass | 1.06 and 1.45 of it | 26.12.2026, an RTX 3070 by Vulkan, a pod, `--readback 8` |

**Reading it.** The defaults' runs of one build spread from some 235 to 470 µs: the card's clock between a light
frame's draws, no build's own. A run whose step reads several times its usual 105 to 130 µs was on a busy card
and decides nothing. A pair's sheet table is traced on every frame while the Blast Clock is held or runs off the
scene's pace, which is why those rows hold it.

**What sets it.**
- **An array is paid for by every pixel, written or not**: the photographed sky's list, two of eight `vec4`, holds 0.9 ms.
- **A branch is paid by the whole block of pixels (some 32) one of them takes it in**: a loop over cells holds what is
  cheap, the dear part runs once after it.
- **Under D3D11 one pixel shader holds the whole function, gate or none.** A gated block the default scene never
  runs still costs it: a neutron star's face behind `u_neutron > 0` cost the default scene 61 µs (2.4%, the
  integrated card), and as a variant of its own nothing (**A neutron star's surface as physics gives it**). Long
  code for a rare scene goes into a variant (`VARIANT_SOURCES` in `particle_renderer.ts`), which `prepare` starts.
- **The nebula is two reads of a cube map**, near and far, whatever its clouds, its stars and their detail: they are
  marched into the maps when a setting they are laid from moves (`nebula_map.ts`), 0.29 s of the card a laying at the
  defaults and 0.39 at the worst, which the page spreads over some two hundred frames, a tile a frame. A film
  whose track moves such a setting lays them whole on every frame.
- **Constants that stay constants.** Twenty-five numbers made uniforms cost the composite 14% in a scene that draws
  none of their effects; the nineteen kept read within the control's spread. Two stay constants, each with a
  comment: the power of the planet's air toward its rim (2.5), and the square of a star's brightness, the pass's
  hottest loop; the power of the ring's Doppler factor is Beaming.
- What is the same for every pixel is worked out once a frame and sent: the hole's frame worked out a pixel cost
  15 µs (30 with a blast), sent as `u_holeAhead`, `u_holeRight` and `u_holeDown` nothing (**The lens sees
  through the scene's camera**).
- The second hole on its own plane costs 30 to 40 µs while it stands, and each hole seen through the other's rays some 85. The main lens takes a pixel's angle
  from its ray only 90 degrees and more from the hole (`holeAngle`): for every pixel it read 13 to 43 µs dearer.
- The blast's echo is its march: some 190 µs at 0.3 rad and 32 steps at most (11 a pixel); 0.1 rad and 64 steps
  cost 450. Held while a slow matter front's flare may still be seen, it costs a frame at Echo Stays Lit 0 91 and
  104 µs over the flat front. Round a spinning hole it is Kerr's ray, some 450 µs more than Schwarzschild's: 48
  RK4 steps at most of the radius in Mino time, the sphere's motion in two half steps of its own a step. Round a
  pair it is the march through both holes' pull, some 1 000 µs: 48 RK4 steps at most, 6.1 a pixel, where 8.3 a
  pixel took 1 100 to 1 180; its steps fall faster than its time, a warp waiting on its rays that pass close to a
  hole. The table of the blast's light, 128 by 128 shots, is traced only when the pair's shape changes: a still
  pair's frames hold none, and a pair its waves close (Inspiral 50) traces it on 43 to 69% of its frames, some
  730 µs a trace, 316 to 503 a frame (`echo table` among the passes).
- Round a pair that moves or spins the march's pull is light's own text of the step's (`lightPull`, `lightSpun`),
  some five times the still pair's a pull and near twice that where a hole spins, 96 RK4 steps at most; asked as
  the step's pull and its pace in turn it cost the composite a tenth more and the table an eighth to a fifth. Each
  moving hole's own field boosted, nature's law for moving holes, took the composite to 1.5 to 1.7 of itself and
  the table to 1.6 to 2.1. Its table over the sheet, 256 by 128 shots of up to 96 marches each, is traced when its
  shape moves a ten-thousandth in the sheet's own frame (`echoSheetShape`): once for a pair that stood one way at
  the blast, however the camera turns about itself, once too where a spin turns the orbit's plane or the waves
  close the gap, since the table keeps the pair's clock as it stood at the blast, and on every frame with a Blast
  Clock held or run off the scene's pace. A trace costs the main thread the blast's own shot to the camera too,
  0.45 ms (`sheetHere`), and reads 3% longer on the card where the texels behind a hole, whose shots are many, lie
  across the table's seam: its angles start a quarter turn before the main hole's side.
- The sheet table's time is its slowest texels'. Its texel takes the first light, sought in planes round a hole
  from either side, 96 shots at most: 2.0 to 2.3 times the former search of 32. At 32 shots the search read 1.2 to
  1.4 of that former one and left 313 texels of 44 881 dark or late, at 48 it left 19. The slowest lit texel takes
  as long as the slowest dark one (20 288 march stages against 21 356 round Size 0.7, 13 004 and 18 648 with
  spins), so a test that stopped every dark texel at once would leave the slowest march at 0.95 and 0.70 of now;
  the rest is lit texels a hole leaves as their light gets there, and in nature no place a hole leaves goes unlit.
- The pair's clock is read at each stage of the march from its table (`clockTable`, the texture on
  `clockTable`'s unit): 18 texels and Hermite's quintic, the gap the closed form's. Its arithmetic worked out on
  the card, the precession's five-point quadrature and the exact rates, read 0.9 to 2.5 ms dearer a frame. A
  spinning pair's composite reads some two fifths over a turning pair's, which the table's read does not explain
  (the read cut to the line's place, or without the spins' Hermite, read the same), nor the march's length: round
  a pair whose plane precesses the camera's rays take the steps they take round the same pair on its circle (12.03
  and 12.09 a ray round two equal holes 5.7 r_s apart, 5.62 and 5.61 round Size 0.7 at 20.8, 1 734 rays each in
  Node).
- **The moving march is its pull** (fxc's assembly by `lab.mjs hlsl`): the loop's round holds 1 848 slots and 18
  texture reads, its four loops over the two holes 752 slots run twice each (`pairBoosted` lays each hole again in
  its second loop, which holds the step's temporaries down), at 86 temporaries; a ray takes 20 to 45 pulls at the
  card's share, so the composite is pixels times pulls times the pull. A step sized by its own error (Dormand and
  Prince's 5(4), Bogacki and Shampine's 3(2)) took as many pulls a ray as RK4 by the stride at the same gap. Its
  step held to each hole's turn and short of the merger costs the camera's rays round Size 0.7 at Distance 8 no
  step (7.16 a ray either way, 719 rays) and round two equal holes 5.7 r_s apart 11% more; the sheet table 1.19 of
  itself; fxc counts 27 slots and 3 divisions more in each moving variant, its temporaries the same.
- **Slots cut from the pull buy a third of their share.** `lightBoosted` lays each hole once a pull, the two holes
  written out where the step loops, and takes each inverse once: the slots a round of the march runs where a hole
  spins 1 122 -> 843 for the pull (the round some 1 610 -> 1 330) and its divisions 90 -> 37, where neither spins
  715 -> 528 and 53 -> 27, at 92 temporaries against 86. The composite came to 0.89 to 0.93 of the build before
  and the sheet table to 0.82 to 0.85; the divisions' part of it was 0 to 4%, and 16 more cut from
  `pairStillMoved` (22 slots) were left to the card's scatter. A cut is read off the assembly first, in lanes, and
  judged by its bench.
- **The moving march is its lanes; the sheet's table its temporaries** (`bench.mjs passes --rate 60` with probes,
  spins 0.9 and 0.7, Blast Clock 3). The card runs one operation a component, so a slot of fxc's is as many lanes
  as its write mask is wide (a `dp3` three): a round where a hole spins runs some 2 250 lanes where fxc counts
  1 280 slots, and on the bench's frame (34.5 pulls a pixel, every pixel facing the sheet) that is 1.6e11 lanes,
  15 ms at the RTX's peak of single floats where the composite read 21; slots had put it near 8. A probe with 65%
  more lanes a round read 1.74 of the composite and 1.75 of the table; 24 vec4 carried through the march
  (temporaries 92 -> 128) 1.12; a warp of 8 by 4 pixels runs 1.02 of its lanes' pulls. A quarter of the pulls are
  rays that meet no sheet and run the loop's 384 (the loop held to 192 read 0.89 of the composite): a third of
  them head off the sheet far out, which `leavesPair` stops for 3 to 4% of the pulls, its answers the same; two
  thirds circle the main hole by its photon sphere. The table's program marches in the pair's own frame, the pair
  read from the pass's uniforms: 108 temporaries (125 when it turned the pair into each aim's frame, 0.80 to 0.96
  of the time), 4.9 ms round spins 0.9 and 0.7 and 3.2 to 3.4 round Size 0.7 turning, where its lanes at the
  composite's rate are some 1.4; 24 vec4 more took the 125-temporary program to 54. What still stands live through
  its march over the composite's, 171 components against 107, is the search's own state, and inside the spinning
  pull the most live, 354, over the 255 registers a thread of the RTX holds (whether its driver spills there is
  inferred, not measured). A cut of a long loop is read with `lab.mjs hlsl --loops` before its bench.
- The camera's rays round a moving pair are marched on a coarse grid (docs/scene/echo_moving.md), a quarter of
  them and the pixels where they part: the grid's own pass is the composite's program drawn over a quarter of the
  pixels and a ring; the composite reads 70% of the pixels facing the sheet between its rays and marches some 1
  to 3% of them on their own, 3 to 5% of the pulls nature's law takes, 0.26 to 0.27 of every ray marched round
  the spinning pair. The table stays as it was.
- **A wave moves no picture**: the wave out of the composite is 61 µs cheaper with a struck hole and 32 with a
  merger.
- A neutron star, its variant: the face's law, a black body, is three `exp` and a fourth root a pixel; **The
  neutron star's show leaves the engine** took 72 µs more; the bend through Ray Image's table adds 11 to 35 µs
  (**A planet's and a neutron star's mass**); the lean of its twisted field, one texel a pixel, nothing the card
  tells (**A neutron star's caps from its twisted field**); the face seen from where the camera stands, its
  ray's leg past the camera (`cameraLeg`) a pixel, 54 slots of 7204 and no temporary, nothing the card tells: the
  pass with a star at Black Hole Size 7 and Zoom 3.25 read 1.270 and then 0.932 of the build before, three runs
  each in turn, whose own runs spread 20% and 3.6%.
- A pulsar's radio beams, in the star's variant behind `u_beam_light`: a march whose steps
  `docs/scene/neutron_star.md`, "Its two radio beams", gives. Off they cost nothing the card tells.
- Under the card's noise: the lens's sweep without the card's `asin` and from the pixel's lengths; the stylized
  lens taken out; the uniforms named by rows (**Names for the packed uniforms**: with the names put back every
  source reads as before, and `gl_calls.mjs` counts the same calls); the second hole's ring from where it stands;
  every light added in light and the gamma taken once (`screenLight`, a part's look made light by its own power of
  the gamma: 155 slots more, 21 `log` and 20 `exp`, nearly all in parts drawn only when on); what is drawn with no
  shift of its own taking the camera's climb (`climbed`, 8 slots and one `exp` on every pixel, 1.06 of the
  defaults); a struck hole's quadrupole bending the lensed light past 1.5 shadow radii (two branches the ringing
  opens, 114 slots, 9 divisions); the traced disc's gas a black body worked out in light, 1.05 to 1.07.

**Its cold compile** goes as the step's (docs/step_cost.md, "The step's cold compile"): nearly the cube of the slots,
the optimizer's. **Now**, on the RTX 3070's machine: the seconds of Chrome's own link, the variants of a group linked
at once, and `lab.mjs hlsl --only composite,startVariant`'s slots.

| The variant | Seconds | Slots |
|---|---|---|
| none of the parts, the pass every scene has | 5.1 | 5 578 |
| a neutron star; the traced disc | 5.6; 6.9 | 6 058; 6 438 |
| a supernova's layers; a telescope's sky; both | 6.1; 6.9; 6.8 | 5 466; 6 146; 6 031 |
| a blast's echo; with the layers; round a pair that moves | 11.1; 11.6; 23.7 | 7 889; 7 781; 10 025 |
| the falling camera | 4.9 | 4 899 |
| Kerr's rays (`SPUN_VARIANT`); with the layers; the disc; the echo | 21.7; 21.6; 29.3; 37.8 | 11 697; the disc 13 039; the echo 14 440 |

- **Kerr's rays are half the pass** (`kerr_glsl.ts`: `kerrRayFrom` with Carlson's integrals and the arctangents, some
  5 700 slots), so they stand in a variant a scene takes by its settings (`drawsKerrRays`): a spin, a second hole or the
  Horizon Grid. What only some scenes run and holds hundreds of slots is cut so before its arithmetic is reshaped.
- **Where the slots stand is read in one compile**: fxc's `/Zi /Fc` writes each instruction under the `#line` of the HLSL
  it came from (`lab.mjs hlsl --keep` writes that HLSL), and the lines add up by function. The largest left in the pass
  every scene has are `main`, the sky's hashes and stars, and `cameraWaveSeen` (364), which a ringing hole alone runs.
- A branch inside the moving march's loop holds a compile: the line's rates turned from the gap's to the moment's under
  `if` compiled the sheet table's program in 25.7 s, written with no branch 3.5 s, and the pair's clock worked out in the
  march took the `ECHO_MOVING` variants to 114 to 173 s.
- **A reshape of the traced disc's variant**, whose own part is Schwarzschild's closed form, the gas's shift and its heat:
  slots point at the part, FXC's seconds over five rounds in turn decide, and the lab's ratio to the star's variant of
  its own run says what the page gains.
- **One call of `discJacobi` a crossing** (`discRadii`): 214 slots fewer, FXC 0.3 to 0.6 s faster in each of five
  rounds, the composite with the Traced Disc preset at Disc Heat 1 within the card's noise.
- Not cuts: the 32-step loop of Kerr's ray stays a loop (1, 8 and 32 steps compile alike); its four rates written
  once, in a loop over the stages, 21 slots; the crossing's refinement is 118 slots; the crossings of
  `discRadii` kept rolled by a mask (their components are written by index, which FXC can only write out) 158
  slots and no second; the crossings kept in a struct a step 10.9 s against 8.7.
