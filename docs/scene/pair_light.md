# What the composite's two bends leave out round a pair

Round two holes the composite bends a pixel's ray by each hole alone, from the place the other's rays put it at, and adds the two (`LENS_MAIN` of `src/lib/composite_lens.ts`; the places: [pair_sight.md](pair_sight.md)). Nature's light runs once, through the field of both. Here is how far apart the two pictures stand.

## The simplification

- **What it leaves out.** Light bends 0.1 to 0.2 radians across the whole frame round a default pair, so what is second order in the bend is tens of pixels:
  - **A hole's place by the other's rays leaves out the camera's own space.** Directions at a camera at rest beside a hole crowd toward the line to it. The sky's ray counts that; `movedBy` of `pair_sight.ts` takes it off (`straight`), as matter's images do ([front.md](front.md), "The image"). So the shadows are drawn too far apart: 14 px each at Distance 8. With it counted in `movedBy` alone the still pair's edges there stand within 2 px of the light's (19 before), but then a hole parts from its matter unless `imageShift` counts it too.
  - **The bends are added as pixels of the picture**, though each is a turn of the ray, and a gnomonic picture stretches off its middle.
  - **The holes stand still for the light.** One moving away bends it more and one coming nearer less, by their speed's share of light's, and the orbit's turn twists the sky round its axis.
- **Where it stops holding.** Nowhere round a pair does it hold to a pixel: over 90% of the frame is farther off the turning pair's at every Distance and Size of the table. It holds to half a pixel beside a hole of Size 0.01.
- **What nature's law costs.** The rays followed on a grid: 3.5 ms a frame, 6 where the holes spin, against 0.3 to 0.36 (RTX 3070; `docs/engine_plan.md`, 6.2).

## Is the grid worth its frame time

Yes, at every Distance the presets and films use, first of all from touching to 8, where every preset with a pair stands and every film's pair comes but `it_wakes`' (Size 0.2, past 90).

- The sky stands 13 to 27 px off on the median round equal holes and 4 to 20 beside a small one, and a tenth of it farther than 9 to 203 px. A shadow's edge stands off by up to a third of its radius to Distance 8 and half of it at 13, a small hole's by as much as its whole radius.
- **No sum of two bends comes near a pixel.** With the three parts above mended the sky round two equal turning holes, seen edge on side by side, goes from 21 to 4 px on the median at Distance 13, from 19 to 11 at 8, from 14 to 14 at 4 and from 21 to 12 touching. What is left is the bend's own second order, which a sum does not hold.
- The cost falls on scenes with a second hole alone: a fifth to a third of a frame of 16.7 ms. What the rest of such a frame leaves it is not measured. From Distance 13 on the three, mended at no cost, leave a few pixels, so a grid that has to be spared is spared there.
- **The echo's pull of light is not the one to put on the grid** (`lightPull` of `blast_echo_moving.ts`): its near zone's field is joined to the retarded one across the rays of a close pair, and the sky read by it lies up to 30 px from the light's round equal holes at Distances 2 to 4, and up to 8 at 8. The field that holds is `turningField`'s of `scripts/laws/pair_direct.mjs`, each hole heard from its retarded moment everywhere; its cost on the card is not measured.

## The table

`node scripts/pair_light.mjs` makes it in 4 minutes on 6 processors: 1080p, the default Black Hole Size and camera, the sheet off. Pixels off light followed round the pair as it turns, in brackets round the same pair standing still. The sky's columns are how far on the picture an image stands from where its light is seen; the worst is that of the images that can be followed there, beside the shadows. `none`: a shadow drawn wholly off its own place.

What stands at each Distance: touching (1 + Size) is where every film that merges its pair passes last; 2.2 `binary`; 2.6 `waltz` and `graph_paper` at their closest; 3.2 `graphics`, 3.4 `unequal_merger` (Size 0.33); 4 `triple` and `fourth_dimension_pop`; 5 `merger`; 5.35 to 7 `last_parsec`; 6 `fourth_dimension`; 8 the default, `three_d` and `showreel`; 9 `immersion`; 12 `gw150914`; 13.5 `rivals`.

Size 1, face on:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 27 (23) | 52 (34) | 411 (421) | 98% (98%) | 11 (11) | 11 (11) |
| 2.6 | 21 (20) | 41 (32) | 255 (199) | 98% (98%) | 10 (8.6) | 10 (8.6) |
| 4 | 16 (15) | 28 (32) | 187 (737) | 98% (97%) | 11 (9.8) | 11 (9.8) |
| 8 | 16 (16) | 67 (89) | 321 (271) | 98% (97%) | 19 (18) | 19 (18) |
| 13 | 24 (24) | 116 (129) | 430 (435) | 98% (98%) | 38 (38) | 38 (38) |

Size 1, edge on, side by side:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 25 (23) | 62 (32) | 312 (235) | 98% (97%) | 12 (7.5) | 9.8 (13) |
| 2.6 | 21 (20) | 84 (29) | 227 (126) | 97% (97%) | 11 (8.0) | 5.9 (8.6) |
| 4 | 15 (15) | 55 (33) | 186 (245) | 98% (97%) | 13 (9.7) | 8.5 (9.7) |
| 8 | 18 (16) | 51 (88) | 276 (267) | 98% (97%) | 20 (18) | 18 (18) |
| 13 | 26 (25) | 106 (100) | 197 (444) | 96% (97%) | 39 (38) | 38 (37) |

Size 1, edge on, the second passing behind:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 22 (21) | 57 (26) | 319 (111) | 97% (96%) | 8.6 (6.9) | 18 (18) |
| 2.6 | 19 (18) | 64 (22) | 293 (79) | 97% (97%) | 6.1 (6.3) | 23 (14) |
| 4 | 16 (13) | 88 (19) | 487 (86) | 98% (98%) | 4.3 (5.3) | 22 (9.3) |
| 8 | 13 (8.6) | 73 (19) | 405 (69) | 97% (96%) | 5.7 (6.3) | 22 (9.1) |
| 13 | 15 (12) | 57 (79) | 153 (258) | 94% (94%) | 12 (13) | 28 (19) |

Size 0.33, face on:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 12 (10) | 18 (15) | 224 (179) | 99% (99%) | 4.8 (5.0) | 11 (4.2) |
| 2.6 | 7.4 (7.0) | 15 (14) | 101 (90) | 98% (98%) | 3.4 (2.8) | 5.6 (4.0) |
| 4 | 5.8 (4.3) | 12 (12) | 94 (100) | 98% (98%) | 3.5 (3.1) | 7.7 (7.4) |
| 8 | 5.1 (3.4) | 19 (21) | 146 (171) | 97% (95%) | 5.2 (5.0) | 18 (18) |
| 13 | 4.7 (3.3) | 29 (31) | 190 (216) | 96% (94%) | 9.0 (8.8) | none (none) |

Size 0.33, edge on, side by side:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 12 (9.9) | 24 (12) | 145 (82) | 98% (98%) | 8.0 (2.5) | 13 (5.0) |
| 2.6 | 8.3 (6.2) | 23 (9.2) | 81 (68) | 99% (99%) | 4.4 (2.7) | 3.7 (5.0) |
| 4 | 8.8 (4.3) | 29 (12) | 123 (81) | 98% (98%) | 4.5 (3.1) | 7.4 (7.4) |
| 8 | 7.8 (3.3) | 23 (19) | 191 (130) | 97% (95%) | 5.7 (5.0) | 18 (17) |
| 13 | 6.9 (3.1) | 24 (32) | 75 (103) | 99% (94%) | 8.8 (8.3) | none (none) |

Size 0.33, edge on, the second passing behind:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 8.9 (9.6) | 18 (11) | 98 (44) | 99% (98%) | 4.4 (3.3) | none (7.0) |
| 2.6 | 6.4 (5.8) | 20 (6.8) | 500 (58) | 95% (98%) | 1.0 (1.6) | 31 (3.5) |
| 4 | 5.3 (4.3) | 23 (5.2) | 208 (37) | 98% (97%) | 0.8 (1.2) | 29 (2.7) |
| 8 | 3.7 (2.6) | 17 (3.5) | 87 (29) | 98% (96%) | 1.0 (1.0) | 25 (5.6) |
| 13 | 3.8 (1.9) | 10.0 (4.5) | 64 (26) | 97% (96%) | 1.1 (1.1) | none (8.6) |

Size 0.33, edge on, the second passing before:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 7.7 (10) | 21 (12) | 169 (16) | 99% (99%) | 7.8 (2.0) | 10.0 (3.0) |
| 2.6 | 7.9 (6.6) | 17 (7.9) | 191 (8.5) | 98% (96%) | 11 (1.0) | 4.4 (1.5) |
| 4 | 8.3 (5.3) | 16 (6.6) | 163 (20) | 97% (94%) | 27 (1.2) | 4.4 (1.6) |
| 8 | 12 (4.6) | 23 (7.4) | 184 (28) | 99% (98%) | 6.5 (4.0) | 7.6 (3.7) |
| 13 | 20 (15) | 203 (145) | 798 (841) | 96% (85%) | 24 (28) | 21 (11) |

The presets in their own frames, Size 0.8:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2.2, `binary` | 7.8 (6.2) | 8.8 (6.7) | 104 (54) | 100% (100%) | 7.5 (2.3) | 10 (4.1) |
| 5, `merger` | 8.7 (7.3) | 13 (13) | 85 (94) | 99% (99%) | 5.9 (4.9) | 7.5 (5.8) |
| 4, `triple` | 7.3 (7.5) | 20 (41) | 141 (301) | 99% (99%) | 3.0 (2.9) | 2.5 (2.7) |

Edge on, side by side is Orbit Phase 0, behind -75 and before 75; equal holes look alike from both.

## How the light is known

- **The followed ray** (`scripts/laws/pair_direct.mjs`) is the null geodesic of `pairMetric` by Hamilton's equations, its slopes taken in differences, its steps halved until its end stands within 3e-5 radians, 0.03 px. `node scripts/pair_light.mjs --prove`: round one hole it lies within 6e-6 radians of the closed form down to 1.001 of the shadow, and round one that moves evenly within 5e-5 of the same light in the hole's frame.
- **`pairMetric` is itself good to the first post-Newtonian order**, so the same rays are followed through a second metric that shares no term with it, Brill and Lindquist's of two holes at rest (`punctureField`). The two read the sky 0.2 to 2.8 px apart on the median, nine tenths of it within 0.6 to 15, the most round close pairs, and the shadows' edges within 4 px. A picture held to a pixel of `pairMetric` is nature's to that.
- **The whole pair's light comes late** by its own wells, 0.8 to 5.1 r_s / c more than straight light (`latenessOf`): the pair is seen a moment earlier on its orbit, which no viewer can tell, so it is taken off before the two are compared. Without it the shadows of a close pair part by some 30 px along the orbit.
- **The turning pair's motion is known to a few pixels**: its field heard from retarded moments and the near zone's own form, each good to the first post-Newtonian order, read ten places of the sky at Distance 8 4 px apart on the median, 7 at most.
- Past 400 r_s a turning pair pulls as one still hole of their mass: within 0.3 px.

Not measured: holes that spin, a pair whose gap closes, a Black Hole Size other than the default but the presets', Distances past 13.

Checked: `scripts/laws/pair_sight.mjs`, "What the composite's two added bends leave out", the still pair's row at Distance 8 and the two metrics; what the grid is to hold waits there as 6.2.
