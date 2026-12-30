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

Its own file, `docs/step_cost.md`: what the step costs a frame by scene, what sets it, and its cold compile, for a
change to the step's text, its laws or its record.

## The newborn's past

Its own file, `docs/past_cost.md`: what the newborn's past costs the card and the page, the past's program and
the main thread's placing, by scene.

## A film's render and a still

Their own file, `docs/film_cost.md`: how long a pod takes over a film, a still and the wait before either, and what holds
each.

## The strokes' stamp and the trails' fade

**Now.** RTX, stepped by `--rate 60` and read back (F3 against master `fd7e4313`, 10.12.2026, two runs each), the
defaults at 24 000 particles: the stamp 34.6 to 35.0 µs (master 16.8 to 20.6), the fade 42.5 to 44.8 (37.8 to
41.8), a whole step by the page's clock 195 to 217 µs (184 to 241); at 200 000, the stamp 343 to 367 (187 to 190),
the fade 41.5 to 41.9 (41.3 to 42.6), a whole step 684 to 736 (543 to 546). With every particle imaged, by its clock
(two runs each against master `079feb98`): 33.9 to 34.2 at 24 000 (29.3 to 29.4), 330.0 to 335.7 at 200 000 in
flight (281.9 to 284.9), and the disc, all of it imaged before too, 382.5 to 383.1 (381.4 to 384.2). The integrated card the same way (`26d837e` and the change on it, 09.12.2026), at 24 000 and
100 000 particles: the stamp 918 to 979 and 4 644 to 4 697 µs, the fade 107 to 121 and 164 to 181, a whole step
2 284 to 2 510 and 8 598 to 9 277.

| RTX 3070 by Vulkan, a pod, 1080p, 26.12.2026, `ff773ef9`, `bench.mjs passes --rate 60 --readback 8`; µs a frame | stamp | fade | a whole step by the page's clock |
|---|---|---|---|
| The defaults, 24 000 particles | 139 | 82 | 1 363 |
| 200 000 | 401 and 405 | 42 and 46 | 2 568 and 2 588 |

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
  a count the card found), which costs more than the quads (`docs/step_cost.md`, **A pass of its own over the
  field**); the second draw read from a buffer of the images alone, 16 bytes a particle and its colour, cost what
  it did.

**Camera Trails off** (`steady_trails.ts`). RTX A4000 by Vulkan, a pod, 1280×720, 27.12.2026, the whole frame by the page's clock over five runs of 90 frames (40 at 200 000), the camera turning a quarter of a degree a frame:

| ms a frame | the setting on | off, the camera moving | off, the camera at rest (Hand Float) |
|---|---|---|---|
| The defaults, 24 000 particles | 0.66 to 0.70 | 2.08 to 2.19 | 0.81 to 0.90 |
| 200 000 | 2.70 to 2.87 | 10.9 to 12.5 | |

- It is the vertices' and the draws' work, not the pixels': at 320×180 the same scenes take the same time. A frame that moves finds twelve kept places and draws twelve stretches of two images, each of the whole field.
- A place is found once a frame, by a pass of points, for the four corners of the two stretches it ends: found at every corner, 200 000 particles took 15.2 to 17.4 ms.
- At rest a frame keeps the particles' places and no more, one pass of points.

## The ring's light

**Now.** RTX: 15.7 µs a frame at 24 000 particles and 67 at 200 000 (29.11.2026); 66.7 to 66.9 for a disc of
200 000 in orbit (10.12.2026).

## The composite

Its own file, `docs/composite_cost.md`: what the composite fragment shader costs the card by scene, its variants
and their cold compile, and what sets it.

## The finish: the bloom and the grade

**Now.** RTX 3070, 1080p, five runs of each in turn against the build before F35 (12.12.2026, `bench.mjs passes
--keep-base --runs 5`), medians and ranges in µs a frame. Bloom 3: the bloom's levels 86.5 (83.9 to 99.3) against
84.7 (82.6 to 85.8), the finish 64.9 (64.5 to 66.5) against 64.6 (64.1 to 64.9), the frame 1.032 of it within its
runs' spread (8.6% and 10.7%). A grade alone (`gradeSaturation` 0.5): the finish 43.5 (42.1 to 44.6) against 37.1
(36.7 to 38.6), the gamma taken both ways, the frame 1.040 within its spread (566 to 630 against 586 to 710). A
frame with no bloom, no grade and no photograph (`frame.photo.on`) takes no pass and draws the composite's text unchanged.

- The film's grain, laid by the finish's program with the grain (F36, 12.12.2026, three runs each in turn against
  `6222ae99`): at Bloom 3 and Film Grain 0.1 the finish 65.5 (65.2 to 65.7) against 66.7 (65.8 to 67.0), the
  composite, which lays none there now, 477.0 (476.3 to 478.0) against 477.8 (425.5 to 478.2), the frame 0.988
  within its spread; at Film Grain 0 the finish draws master's program, the same assembly (`lab.mjs hlsl`), 64.4
  (64.3 to 64.8) against 64.4 (64.1 to 64.7).

| RTX 3070 under Vulkan, a pod, 1080p, 26.12.2026, `bench.mjs passes --readback 8 --readback-passes finish`; µs a frame | finish |
|---|---|
| A grade alone | 90 |
| Detector Noise alone | 116 |
| Filter Offset alone | 126 |
| Both | 173 |

- The bright pass reads four texels a pixel of its level, each made light once: the dual filter's sixteen, each made
  light four times over, read the frame at 1.095 of the build before at Bloom 3 (855 against 781, ranges apart).

## The picture put on the screen: Render Scale and Antialiasing

| RTX 3070, 1080p, a nebula over the defaults, `--rate 60`; µs a frame | edges | shares | last pass | composite | all passes |
|---|---|---|---|---|---|
| Both off | none | none | none | 339 | 875 |
| Antialiasing | 26 | 123 | 113 | 436 | 1 202 |
| Render Scale 2 | none | none | 109 | 1 546 | 2 291 |
| Render Scale 2 and Antialiasing | 93 | 415 | 164 | 1 783 | 3 264 |

## The galaxy

| RTX A4000, Vulkan, a pod (an RTX 3070 takes some four fifths of it), 1080p, 26.12.2026, `bench.mjs passes dist --rate 60 --seconds 2 --readback 8`; `galaxy` 1, `galaxyPace` 0 unless named, no field, ring, lens or hole; µs a frame | rays | map | shade | stars | join |
|---|---|---|---|---|---|
| Whole, face on (`galaxySize` 30, `cameraZoom` 3.2) | 5 137 | none | none | 120 | 39 |
| 60 degrees off its pole, wider than the frame (45, 3.6), turning (`galaxyPace` 1) | 6 430 | 2 935 | 368 | 133 | 41 |
| 77 degrees off its pole (45, 3.4), the dearest measured; the rays alone at 80, at 84 | 7 005; 6 540; 6 025 | none | none | 122 | 30 |
| Edge on (`cameraPitch` 89) | 5 384 | none | none | 106 | 31 |
| From close over it (`galaxySize` 128, `cameraZoom` 1, `cameraPitch` 62) | 6 328 | none | none | 123 | 44 |
| From the Sun's place, into the disc (`galaxySize` 100 000, `cameraPitch` 90; knobs/galaxy.md, "Out of it") | 12 206 | none | none | 109 | 26 |
| From close and low, its disc over the whole frame (128, 3.4, `cameraPitch` 84) | 16 010 | none | none | 163 | 39 |

Parted by a hole, an RTX 3070 by its clock (29.12.2026, `5045664c6`, `bench.mjs passes --rate 60 --seconds 2 --runs 2`,
`cameraPitch` 0, `galaxySize` 30, `cameraZoom` 3.2); the stars and the join scatter by some 170 and 130 between builds:

| µs a frame | rays | crowd | stars | join | composite |
|---|---|---|---|---|---|
| `blackHoleSize` 0, not parted | 4 338 | 3 392 | 426 | 200 | 134 |
| `blackHoleSize` 0.5, parted | 5 781 | 6 509 | 683 | 127 | 256 |

**What sets it.**
- **Its stars one by one** (`galaxy_crowd.ts`) take 1 170 to 1 400 µs of an RTX PRO 4000 Blackwell beside rays of 3 140 to 4 400 (29.12.2026): some 4 million dealt out, nine in ten nowhere. Their list is 2 600 to 2 720 µs of the main thread on a frame whose camera, clock or shape moved.
- **Parted, every ray is marched in two draws**, each its own side of the centre, for a third more than one march, some 0.3 ms
  of it the light's climb out of the hole (`climbsOver`). The crowd is drawn twice too, for twice its time.
- **The rays are their steps times the pixels the disc covers.** Seen from high a ray
  reads the map and the finer gas once; from low it reads the map (`STRIP_READS`) at each step, lower still the upright sheets
  too (the angles: `docs/scene/galaxy.md`, "Its gas is read at the pixel"), so the views nearest the edge cost the most for the
  pixels they cover: the table's last row is 3.1 times its first. From within the disc every ray reads both at each step. The gas blown off is read from a coarse level of the map
  at each step.
- **24 steps hold the picture** (`STEPS`): 32 move 99% of the pixels by 2 of 255 at the most and take 17 to 37% more.
- **The map and the shade are laid only on a frame whose clock or shape moved**, so `galaxyPace` 0 pays for neither and
  its default, 1, for both every frame. The shade is laid while Core or a front gives light.
- With no galaxy the pass draws nothing and the composite holds six instructions more.

## Two galaxies that meet

`galaxies_meet_pass.ts` (`docs/scene/galaxies_meet.md`): a whole step of the scene with 400 000 stars, `meetPace` 100 and `meetSpan` 500 takes 211 µs of a Tesla V100 (a pod, Vulkan,
the card waited for). A step of the stars moves every star once, 100 million years a second is a step a
frame, and a frame draws each star's spot. The past from today to a clock of 3 300 is 1 650 steps before a film's first frame.

## A star cluster

`star_cluster_pass.ts` (`docs/scene/star_cluster.md`), an RTX 3070 under Vulkan on a pod, 26.12.2026, `bench.mjs passes dist
--rate 60 --seconds 3 --readback 8 --readback-passes "cluster dust,cluster stars,cluster join"`; no field, ring, lens or hole.

| **Now**, µs a frame | The dust | The stars | The join |
|---|---|---|---|
| `cluster` 1 over the defaults, 120 000 stars down to Depth and 600 000 in all, `starTelescope` 1 (an RTX 4070 Ti, 29.12.2026) | none | 449 | 97 |
| The camera among them, `clusterSize` 2 000 | none | 188 | 108 |
| 600 000, the most, `clusterSize` 60 | none | 1 766 | 51 |
| The preset `Globular Cluster` | none | 279 | 75 |
| The preset `Pleiades`, dust over the whole frame (the RTX 4070 Ti) | 6 116 | 81 | 99 |
| The camera in that dust, `clusterSize` 1 500 at `cameraZoom` 1 (the same) | 5 353 | 72 | 58 |

Parted by a hole (`blackHoleSize` 3, an RTX A4000, 28.12.2026) the stars are drawn twice, each side its own, for 510 µs where one draw takes
475, and the join for 182 where one takes 56.

**What sets it.**
- **The stars are their quads' pixels**, as wide as `telescopeReach` says: a term there wider than `telescopeStar` draws for
  a faint star costs every star of the crowd.
- **The dust is its 28 steps**, each a read of the cloud, eight lamps' light, the glow between its ends and two looks for a sheet; the threads of a sheet
  met are three reads more, skipped where the dust there cannot show.
- With no cluster nothing is drawn; the page makes no program or texture before the first frame that shows one, a render
  starts the programs with the rest.

## The sheet, the photons and the lines

Its own file, `docs/lines_cost.md`: what the sheet, its photons, the flows (as strokes and on the traced disc's map) and the
orbiting stars' traces cost the card, for a change to these passes or to what cuts their trails.

## A supernova and its dust

`supernova_pass.ts` (`docs/scene/supernova.md`), no field, `--rate 60`. The march, the knots, the old shock's
threads and the dust: an RTX 3070, Vulkan, a pod, 26.12.2026, read back, the fireball's row at `7b913b4c`, before the knots' present
shader, `supernovaSize` 0.4 and `starRadiusStart` 0.004 where a row names neither, a preset's row by its own settings.
The star: RTX by its clock. The composite's variants that read the layers take what the scene without them does, 157 to
203 µs on the pod; 3 260 in the Light Echo preset on an RTX A4000, by the sky its telescope photographs
(`docs/composite_cost.md`).

```
node scripts/bench.mjs passes dist --rate 60 --seconds 1 --readback 8 --readback-passes "composite,supernova march,supernova haze,supernova knots,supernova threads,supernova threads laid" --set '{"fieldEnabled":false,"supernova":1,"starRadiusStart":0.004,"supernovaSize":0.4,"blast":10.3}' --set '{"fieldEnabled":false,"supernova":1,"starRadiusStart":0.004,"supernovaSize":0.4,"blast":13.6}'
node scripts/bench.mjs passes dist --rate 60 --seconds 2 --readback 8 --readback-passes "supernova dust,composite" --set '{"fieldEnabled":false,"dustVolume":1,"echoPower":2.4,"echoPowerDecay":30,"echoDecay":0.4,"lightCrossTime":18,"dustThreshold":0.6,"dustEdge":0.16,"blast":2,"dustShell":0.8}'
```

| **Now**, µs a frame | The march, and + the haze | The knots | The old shock's threads | The dust |
|---|---|---|---|---|
| The star: `starRadiusStart` 0.24, no `blast` | 70 | | | |
| The fireball: `blast` 0.8, `starRadiusStart` 0.1, `supernovaSize` 0.7 | 1 204 | 664 | | |
| The nebula: `blast` 3, `starRadiusStart` 0.1, `supernovaSize` 0.6 | 1 191 | 704 | | |
| 400 years: `blast` 10.3 (RTX A4000) | 51 + 845 | 821 | | |
| The Supernova Remnant preset, its long lens (RTX A4000) | 62 + 804 | 845 | | |
| A pulsar's wind: `blast` 9.2, `supernovaWind` 2, `supernovaWindSize` 0.88 (RTX A4000) | 605 + 862 | 932 | | |
| The old remnant: `blast` 13.6 | 32 | 754 | 5 611 | |
| The Veil Nebula preset, its long lens | 17 | | 8 836 | |
| The flash on the dust: `dustShell` 0.4 | | | | 2 666 |
| `dustShell` 0.8, the command's: the frame full of it, the dearest read | | | | 5 233 |
| `dustShell` 1.5, its end, the camera within the shell | | | | 5 189 |
| The Light Echo preset | | | | 2 556 |

**What sets it.**
- **The pixels it covers**: every pass is dropped outside the blast's or the shell's own circle, so Remnant Size and
  Dust Shell Size set the cost by their square until the frame is full.
- **An old shock's threads** (both passes together, the second lays them over, some 60) march at `THREAD_SHARE` of the
  width and height: some 80 steps a pixel in the preset's close-up, 20 of them with light, and those make most of
  it, by the turbulence they read at scattered places. At the picture's full size they take 1.8 times as long.
- **The haze** of a young remnant: a step every 0.018 of the shock's radius, one lookup each, at `THREAD_SHARE` of the
  width and height. Its volume is laid once a seed.
- **The knots** are a million quads from the breakout on, those too faint or behind the opaque gas sent off the frame;
  the star before it draws none. What is lit costs by the pixels of its needles, no texture read and no noise: a wind,
  which lights every needle at once, is the dearest.
- **The dust's steps**, 96: 24 through the dust the flash has left, 56 through the layer it lights, 16 through the dark
  past it, each three texels (the cloud, its shade, the finest folds). A place outside
  the shell costs one, a hollow two while Dust Haze is above 0, so a shell with wide hollows is cheaper; a lit place one
  more while Core Lights Dust and Matter Clears Dust are both above 0. Its volumes are laid when a key of `CLOUD_KEYS`
  moves, 6 to 10 ms. The stirring's map under them is laid once, 252 ms: four slices a frame on the page, 8 ms.

## A neighbour star

`donor_pass.ts` and `donor_gas_pass.ts` (`docs/scene/neighbour_star.md`), a pod's RTX 5080 by Vulkan, read back, no field, the pair filling the
frame. The composite that reads its layers takes some 175 µs. Its ground, 15 000 triangles among the bodies, is not timed.

```
node scripts/bench.mjs passes --rate 60 --seconds 3 --readback 8 --readback-passes "neighbour star,composite" --set '{"fieldEnabled":false,"ringEnabled":false,"systemSpeed":0.3,"cameraYaw":0,"cameraPitch":0,"blackHoleSize":0.5,"blackHoleX":0.546,"cameraZoom":7,"starSystem":"[{\"name\":\"Neighbour\",\"face\":\"donor\",\"mass\":0.7,\"radius\":17.1,\"closest\":38,\"tilt\":60,\"phase\":-20,\"heat\":4100}]"}'
```

| **Now**, µs a frame | The march |
|---|---|
| The command's: the disc and the star across the frame | 3 054 |
| `cameraZoom` 14: the disc from near | 5 052 |
| `tilt` 86: along the disc | 2 855 |

**What sets it.**
- **The pixels the pair covers**: a ray that goes by both the gas's ball and the neighbour's returns at once.
- **The steps through the gas**, each a black body's colour and some fifteen lookups of the gas's map, four of them the light of the gas about;
  by the first point the star's face too, in short steps.
- **The step's length**: a quarter of the gas's height, or two cells of its map where it stands high.
- **The gas's own steps** (`GAS_STEP`) go with the pair's turn, 40 a frame at the most, and a few with a slow pair. Its past, 6 turns, takes some
  second before a film's first frame, most of it the last half turn on the two finer grids.

## A star seen near

`sun_pass.ts` (`docs/scene/sun.md`), a body of the list by itself, no field, ring, lens or hole. RTX A4000, Vulkan, a pod, 1080p, read back
(`--readback 8`); the composite takes 227 to 285 µs beside each. An RTX 3070 takes some 0.6 of it.

```
node scripts/bench.mjs passes dist --readback 8 --readback-passes "composite,sun face,sun beam,sun strands,sun far" --rate 60 --seconds 2 --set '{"fieldEnabled":false,"lensingEnabled":false,"ringEnabled":false,"blackHoleSize":0,"gridLatticeUnit":0.01,"cameraYaw":0,"cameraPitch":0,"cameraFloat":0,"sunPace":0,"cameraZoom":25,"starSystem":[{"name":"Sun","face":"sun","mass":0.0001,"radius":2}]}'
```

| **Now**, µs a frame | The face | The blur | The strands | The far picture |
|---|---|---|---|---|
| White light, the disc fills the frame (the line above) | 1 526 | | | |
| A spot from near: the preset `Sunspot`, on an RTX 3070, Direct3D | 3 669 | | | |
| Its field's lines over it: the preset `Sunspot Field`, the same card; without them 2 310; the lines with no waves and no sway 294, with waves alone 472 | 2 368 | | 575 | 67 |
| A giant: `sunCells` 33, `sunBands` 1.1; the blur at `sunSoft` 7 | 734 | 468 | | |
| 171 Å, `sunSeen` 1, `sunLongitude` 73, on an RTX 3070, Direct3D | | | 2 319 | 365 |
| 304 Å, `sunSeen` 3, the same | | | 398 | 359 |
| An eclipse: the preset `Eclipse` with `sunRange` 1.15 | none | | 1 671 | 251 |

**What sets it.**
- **The strands**: `sunStrands` thousand ribbons of 192 corners, and the prominences' 2 880 of 64 (some 200 µs). The ultraviolet's are thin and mostly near the star; an
  eclipse's are wide, fill the frame and are laid over one another, and each corner is eased over its neighbours.
- **The lattice**: with no hole its rays are straight, and the coarsest holds them whole. The finest, cut into 16 000 triangles whose
  edges the card shades twice, took 540 µs more of a spot from near.
- **The face** is dropped outside the disc unless `sunAir` is above 0, and whole once a nearer body covers it. A spot's fibres are two smears of 36 places, two lookups
  each, since two generations of its grains are on their way at once (450 µs over one that stands still), each smear
  reading the field over 104 charges twice more than the pixel does, from 0.45 of the penumbra's field in, the umbra
  included. Round a spot the granules are strewn twice more, on ground that moves (some 1 200 µs in `Sunspot`, where that ground
  is most of the frame).
- **What is laid on a change** is not in the table: the reach, the 80 places of the lines and the skin by `sunSeed`,
  `sunActivity`, `sunSpots`, `sunSource`; the skin alone by `sunSeen`, `sunHoles`, `sunFilaments`. A track on
  one of them pays it every frame: 67 ms for the skin on an RTX 3070, a film of it against the same film without.

## The Earth

`earth_pass.ts` and `earth_painter.ts` (`docs/scene/earth.md`). RTX A4500, Vulkan, a pod, 1080p, 28.12.2026. The pass that lays
the pictures, read back beside the composite, by the scene it is laid in; the first is the command below, the second gives the
list a moon whose shadow is on the ground and a near Sun:

| **Now** | The composite, µs | The pass, µs |
|---|---|---|
| The Earth alone | 159 | **68** |
| Its moon's shadow taken off the print and the air's edge laid over the list's bodies | 167 | **122** |

```
node scripts/bench.mjs passes --readback 8 --readback-passes "composite,earth" --rate 60 --seconds 3 --set '{"fieldEnabled":false,"lensingEnabled":false,"ringEnabled":false,"blackHoleSize":0,"starsBrightness":0,"starSystem":[{"name":"Earth","face":"earth","mass":0.00052,"radius":1}]}'
```

A whole picture, by `scripts/globe_cost.mjs` over a film's globe of the same view, and the strip of it the page paints a frame:

| **Now** | The picture, ms | A strip, ms |
|---|---|---|
| Nile Delta, its clouds in the round (`earthClouds` 2) | 21.9 | 0.7 |
| Pacific Dawn's front, a wider lens | 23.1 | 0.7 |
| Orbital Sunrise's edge of the air, a wider lens | 14.3 | 0.5 |
| Red Sea, a photograph's light and no clouds | 4.3 | 1.1 |
| Whole Earth | 6.9 | 1.7 |

**What sets it.**
- **The strip** (`PIXELS_CLOUDED`, `PIXELS_CLEAR`), not the picture: `earthClouds` 3 takes some eight times 2's and comes in half the
  pixels a frame. A row through the thick of the clouds costs several times the mean.
- **The maps**: 0.5 GB of the card's memory for the whole Earth, 1.1 over the Pacific and 1.3 over the Nile (`live` in
  `earth_places.ts`), and 21, 42 and 37 MB to fetch. The strips they are sent in come one a frame at most.

## A star system's bodies

`system_pass.ts` (`docs/scene/system_light.md`). RTX A4000, Vulkan, a pod, 1080p, 26.12.2026: the default hole and field
with the bodies about it, the star 130 px wide, a world behind the hole drawn out into its ring. The card clocks down as a
scene's reads stall it more, so a pass is told as a share of the composite read in the same run, and the whole by the
page's clock.

```
node scripts/bench.mjs passes dist --rate 60 --readback 8 --readback-passes "composite,system bodies,system wipe" --seconds 3 --set '{}' --set '{"systemSpeed":0.05,"starSystem":[{"name":"Star","mass":0.001,"radius":0.75,"closest":5.991,"tilt":62.047,"node":-174.984,"phase":-84.41,"heat":5800},{"name":"Behind","mass":0.001,"radius":0.55,"closest":6.002,"tilt":75.887,"node":167.372,"phase":60.05,"color":"#c98a55"},{"name":"Before","mass":0.001,"radius":0.42,"closest":4.478,"tilt":84.106,"node":172.096,"phase":-135.604,"color":"#4f7fb0"},{"name":"Moon","mass":0,"radius":0.08,"round":"Before","closest":0.7,"color":"#9a9a9a"}]}'
```

The star alone is the first of them; sixteen are that star and fifteen planets of `mass` 0.0001 and `radius` 0.2 at `tilt` 70,
from `closest` 4 out by 0.5 and from `phase` -170 on by 24 degrees.

| **Now** | No list | A star | Four bodies | Sixteen |
|---|---|---|---|---|
| A whole step by the page's clock, µs | 525 | 709 | 1 048 | 2 193 |
| The bodies' draws, of the composite | | 0.05 | 0.22 to 0.28 | 0.29 |
| The two draws that mark and take the trails, of the composite | | | 0.06 | |

A neutron star at `blackHoleSize` 4 with no field, the same card, 28.12.2026: its face is under 10 µs, and its radio beams
(`neutronBeam` 0.8) are a march at every pixel, a draw a star:

```
node scripts/bench.mjs passes --rate 60 --seconds 3 --readback 8 --readback-passes "composite,system neutron,system beams" --set '{"fieldEnabled":false,"blackHoleSize":4,"spinTilt":75,"neutronTilt":45,"neutronField":12,"neutronBeam":0.8,"neutronPeriod":1,"starSystem":[{"name":"Star","face":"neutron","stead":"main","radius":1.35}]}'
```

| **Now**, µs a frame | The beams | A whole step by the page's clock |
|---|---|---|
| No beams | none | 823 |
| `neutronPeriod` 1 | 822 | 1 076 |
| 0.0334, the Crab's | 935 | 1 190 |
| 0.0014 with `neutronField` 9, every step of the march taken | 3 298 | 3 789 |

What the composite pays to bend the sky past their masses is in `docs/composite_cost.md`, what `advance` pays in
`docs/advance_cost.md`.

**What sets it.**
- **The count of draws, not their pixels**: a body is a draw an image, each with its own uniforms, some 50 µs of a whole
  step on the pod, several times what the card spends on it; the four layers the bodies, the trails and the strokes are
  laid into by turns are some 80 more.
- **A star's face** asks 27 strewn points a pixel for its cells, 54 where one fineness gives way to the next; a world's
  asks its ground and clouds, and a star's disc for each star over its horizon.
- **The main thread** carries each body to its light's time twice an image, and for each world every other body once
  more, so it grows as the square of the bodies.

**Open.** One draw for all bodies, their numbers read off a small table, would save most of what a system adds to the whole step.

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
| a flow's Size | Flow A 1.8, 6 000 particles | flows | 160: 15 012; 176: 17 981; in slices (F24) 160: 15 295, 168: 16 595 | 168 |
| Particle Size | 3D, the defaults | stamp | 4: 52 | 4, the picture's |
| Min Size | 3D | stamp | 48: 2 904; 64: 5 146; 80: 7 882 | 64, a third of the frame (below) |
| Size Spread | 3D, the defaults | stamp | not read at 3.74 | 3.74, the picture's |
| Beam Width | Beams, Beam Run 6 | photons | 2 400: 298 | the reach |
| Path Arrow, Turn Arrow Head, Ring Head | their lines | marks | 2 400: under the clock | the reach |
| Orbiting Star Size | 8 stars | orbits | 2 400: 13 503; in slices (F24) 13 895 | the reach |

```
node scripts/bench.mjs passes <a build, ranges widened> --seconds 2 --readback 8 --readback-passes sheet,photons,marks,orbits --set '{"gridSheet":0.85,"gridLine":384}' --set '{"gridSheet":0.85,"gridLine":448}' ...
node scripts/bench.mjs passes <a build, ranges widened> --rate 60 --seconds 2 --readback 8 --readback-passes stamp,flows --set '{"particleSize":76}' ...
```

- **The two widths are climbed to in measured steps** until the pass reads 10 to 25 ms: a quad's pixels grow with
  the square of its width, so a line through thin widths misses the end by half. Every knob is read at one width
  before any at the next, in one bench, so a lost context stops the climb at its first width; a background shell
  stops at two hours, so a longer probe goes in parts.
- **The particles' rows are F10's** (12.12.2026, the stamp read back at `--rate 60` on the build with the inverse
  square): Size's picture ends at 4, where the nearest bodies hold the camera within their radius in some frames.
  Min Size's picture still moves at 59 (118 moves it 36% as much as the default to 59), and its end was taken at
  64, where the stamp alone takes 5.1 ms, a third of a 60 Hz frame, by the decision of 12.12.2026 under the
  standing word; this table's 16.7 ms would put it near 116, unmeasured.
- **The picture's end holds where it comes first**, its reason in the spec's comment (Particle Size, Min Size, Size
  Spread; Light Strength at 153, Light Path's tracer 2 to 4 ms at any value). A line's width was not looked at for its picture.
- The ends are RTX's, and every other pass of a frame comes on top of them. On the integrated card the lines took
  five to eight times RTX's time and the stamp ten.

**Open.** Why Orbiting Star Size 2 400 reads dearer on RTX than the integrated card's 7.5 ms, read when the orbits
drew one target.

## The main thread's part, `advance`

Its own file, `docs/advance_cost.md`: what `advance` costs the main thread by scene (`bench.mjs advance`), and what
sets it.

## A second view

**One view and two** (28.12.2026, an RTX A4000, Vulkan, a pod, 1920×1080, `node scripts/lab.mjs views --cost`), ms a whole frame, the main
thread's part of it in brackets:

| Scene | One view | An inset of 0.34 | Of 0.5 by 1 |
|---|---|---|---|
| The defaults | 1.01 (0.35) | 1.43 (1.03) | 1.75 (0.88) |
| At 200 000 particles | 2.38 (0.29) | 4.05 (0.76) | 4.42 (0.56) |
| A turning pair | 4.02 (0.71) | 6.83 (1.41) | 9.81 (1.45) |

**What sets it.** The picture's step and the strokes, once more for every particle whatever the window's size, and the composite
and the layers by the pixels of a whole frame at the longer side of the window; round a pair the table of its rays with them, each camera's
own (`pair_rays_pass.ts`). The matter's step is not run again.

## A paused film's turn

**A paused film's turn, its tail from the trails' brightest** (09.12.2026, the integrated card at 1080p): a turn
steps the frames whose light the trails still hold, from a copy through the viewer's camera
(docs/film_rules/player.md, "The paused frame's tail").

| Film, second, turn | Tail, frames | A turn, ms, median (least) | A drag, pictures a second |
|---|---|---|---|
| A disc of flows, 20 s, (35°, 12°) | 2 | 36 (27) | 21.4 |
| A disc of flows, 20 s, (5°, 2°) | 2 | 35 (26) | 36.7 |
| A disc of flows, 5 s, (5°, 2°) | 129 | 581 (547) | 1.7 |
| A jump at light's pace, 20 s, (35°, 12°) | 245 | 1 564 (1 552) | 0.6 |

- The tail follows the light: it begins where the trails' own brightest light (`brightest` in the renderer) is dark,
  where the most light a half float can hold took 159 and 308 frames.
- The pass that reads the brightest takes 16 to 38 ms a time, the readback's wait included, twice a tail and never a
  frame; it keeps 120 × 68 half floats (64 KB) and a row of floats (130 KB).
- Making the tail took 0.4 to 5.9 s after the frame settled, in slices of `FILL_PAUSED_MS`.

## Memory and data

- The frame's layer of strokes: 4 bytes a pixel at the scene's size twice, 16.6 MB at 1080p and 36 MB at the pixel
  budget; no copy of the scene carries it.
- Camera Trails off keeps 792 bytes a particle: 19 MB at 24 000, 158 MB at 200 000, given back when it is turned on.
- A film's copies to seek to: 420 MB at 20 s of a disc of flows.
- Ray Image's table: 96 KB on the card, 64 by 128 points of three 32-bit floats, each image's multiple and its two
  slopes (32 KB before the slopes, F23).
