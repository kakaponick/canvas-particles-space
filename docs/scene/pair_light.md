# The light round a pair

Round two holes every pixel's light is followed once, back through the field of both, and the sky, both shadows, their rings, the discs and the grids are read off that one ray. A lone hole keeps its closed form ([lens.md](lens.md)).

## The ray

- **The field** (`src/lib/pair_light_field.ts`, `pairRayFlow`) is `pairMetric`'s ([companion.md](companion.md), "The field of two holes"), each hole heard everywhere from its retarded moment, as the hole moving on evenly from where it stood then. A blast's echo is lit through the same text ([echo_moving.md](echo_moving.md)), each hole heard by the pair's clock ([echo_retarded.md](echo_retarded.md)). Joining the near zone's field to the retarded one across a close pair's rays bends them by up to 30 px: neither does.
- The ray is Hamilton's: place and momentum, the slope of the metric in closed form, with what the retarded moment, the holes' fall and the terms the two share add to it. A step is a share of the way to the nearer horizon and at most half a radian of the pair's turn (`PAIR_RAY_STEPS`), however far off: stepped over, the beat of a turning pair leaves pixels.
- **Where a ray ends**: in a hole within 1.1 of its r_s, since in the other's well a hole lets light go from nearer than its own circle of light; in the sky past 300 r_s, the rest of the bend in closed form.
- **How a ray goes past a hole** is told as a vector square to its plane, as long as its impact parameter beside that hole alone, at its nearest point. So a still hole's shadow edge is where the rays part, and a ring, a disc and a grid lie on it. A spinning hole's outline is a lone one's (`kerr_shadow.ts`), and the ray's own fate overrules it (`fallen`, `secondFell`, `pairFreed` in `composite_lens.ts`).
- **The table** (`src/lib/pair_rays_pass.ts`): every eighth pixel's ray, then each pixel between them, or by its own ray where they part. The composite reads it in its variant `PAIR_RAYS` (`PAIR_VARIANT`), and draws the second hole by straight light until the pass is built.
- **The whole pair's light comes late** by its own wells, 0.8 to 5.1 r_s / c more than straight light (`pairLateness`): the pair is seen a moment earlier on its orbit, which no viewer can tell, so it is taken off.

## A pair that closes

- **Its rays keep the pair's own clock** (`CLOSING_RUN` of `pair_rays_glsl.ts`, its twin `closingRun` of `pair_rays.ts`): the gap by Peters' closing held below its top speed, the turn by Kepler's held at the Orbit Floor, both in closed form at every moment a hole is heard; with them the gap's own fall and the change of each hole's gamma (`closes` of `lightHolesGlsl`), as the echo has them. By Peters' law alone the holes neared light's speed in the moments the camera's light hears last, 3 to 5 r_s / c past the frame's.
- **It is a program of its own** (`pairRaysOn` 3, and 4 where a hole spins): the text of a pair on its circle knows no closing. Its steps follow the turn at the last moment heard, 320 at most: held to a circle's 160 the picture went black in the last 3 to 6 r_s / c.
- **The merger's news is left out** (`pair_rays.ts`): past the moment they are one the two go on evenly. The light on its way out to the camera is overtaken by the news in the last 3 to 5 r_s / c alone; before, it moves nothing.

Pixels off light followed through the clock, median, nine tenths and worst of 28 points of the frame, and in the last column what the news moves that light by on the median:

| Pair | Before the merger, r_s / c | Median | Nine tenths | Worst | The news |
|---|---|---|---|---|---|
| `merger`, Inspiral 2 | 12 | 0.19 | 0.56 | 0.57 | 0.00 |
| | 6 | 0.23 | 0.93 | 2.1 | 0.05 |
| | 3 | 2.4 | 4.1 | 4.5 | 3.1 |
| | 1.5 | 4.1 | 6.4 | 6.5 | 4.5 |
| Two equal holes, Inspiral 1 | 12 | 0.20 | 0.33 | 1.2 | 0.00 |
| | 6 | 0.21 | 0.80 | 1.3 | 0.04 |
| | 3 | 5.8 | 7.2 | 7.9 | 7.9 |
| | 1.5 | 5.1 | 6.4 | 6.7 | 6.0 |
| Two equal holes, Inspiral 30 | 12 | 0.38 | 0.86 | 1.0 | 0.00 |
| | 6 | 0.62 | 1.8 | 2.1 | 0.00 |
| | 3 | lost | | | 185 |

As their shadows meet the picture hands the second hole's mass to the main one and spins it as what they leave (`companion.ts`), which is the picture's own and not in these numbers.

## Matter goes with its hole

The step, the lines and the bodies move a place by the closed-form rays of a hole that stands still ([pair_sight.md](pair_sight.md)). Two things bring them onto the followed ray:

- **The camera's own space** (`imagePaired`, `movedBy`): a camera at rest beside a hole sees every way a little nearer the hole's than straight lines have it. Counted in one of the two alone it parts a hole from its matter by 14 px at Distance 8.
- **The holes' motion** (`src/lib/pair_late.ts`): light that passes the other hole is held in its well and carried along with it, so a farther hole is seen where it stood 3 to 4 r_s / c before straight light has it. Each hole is drawn where still rays then show it; without it the farther one's matter stands 17 to 39 px off its shadow.

## The simplifications

Each has the operator's yes, dated over its code with the three facts.

- The orbit's plane keeps still while light crosses the pair (`pair_rays.ts`): with spins of 0.9 the sky's median goes from 0.35 px at Distance 8 to 3 touching. The merger's news is left out beside it ("A pair that closes").
- Another metric (a charged hole, a wormhole) joins here: a pair's ray is one question, where it comes out, what it met, when and how shifted.
- A pixel between coarse rays that agree follows none of its own (`pair_rays_pass.ts`): five times as many own rays move no number of the table.
- The holes' motion in matter's images is first order in their speed (`pair_late.ts`): a hole's matter stands within 3 px of its shadow on the mean at Distance 8, 6 at 4 and 13, and 18 touching, one behind the other at 0.44 c. Of a pair that closes, 7 to 9 px in the `merger` preset down to 3 r_s / c before its merger; two equal holes 16 px 12 r_s / c before it and 53 from 6 on at Inspiral 1, 9, 23 and 60 at 12, 6 and 3 at Inspiral 30.

Changes with it:

- **What is seen along a bent ray round a pair is read off the table** (`pairLook`, `offset`, `fromCompanion`), and the variant stays within 16 samplers: what the fullest one cannot bind goes into the table's spare row, as the ring's bins do (`ringByte`).
- The camera at rest is the pass's own (`pairRays`' last rows); its zoom, shake, wave and motion are `SEEN_MAIN`'s (`composite_seen.ts`), one text with the composite's.
- A term added to `pairMetric`'s light belongs in `pairRayFlow` and its twin `lightFlow` with its slope; `scripts/pair_light.mjs` and the mirror row `pairRayFlow` tell whether they still agree. One a pair on its circle has no use for is a part of the text its reader asks for (`closes`).

Gated: with no second hole there is no program, texture or uniform of the pass, and the picture keeps its bytes. What a frame costs: [composite_cost.md](../composite_cost.md).

## The table

`node scripts/pair_light.mjs` makes it in a minute and a half on 7 processors: 1080p, the default Black Hole Size and camera, the sheet off. Pixels off light followed ray by ray round the pair as it turns. The sky's columns are how far on the picture an image stands from where its light is seen; the worst lies beside a shadow. An edge's is the farthest of twelve ways round it; past a pixel stands only a small hole's, touching or right before the camera, a way or two of the twelve.

What stands at each Distance: touching (1 + Size) is where every film that merges its pair passes last; 2.2 `binary`; 2.6 `waltz` and `graph_paper` at their closest; 3.2 `graphics`, 3.4 `unequal_merger` (Size 0.33); 4 `triple` and `fourth_dimension_pop`; 5 `merger`; 5.35 to 7 `last_parsec`; 6 `fourth_dimension`; 8 the default, `three_d` and `showreel`; 9 `immersion`; 12 `gw150914`; 13.5 `rivals`.

Size 1, face on:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 0.13 | 0.33 | 12 | 2% | 0.14 | 0.14 |
| 2.6 | 0.10 | 0.22 | 3.7 | 1% | 0.11 | 0.11 |
| 4 | 0.11 | 0.50 | 6.5 | 5% | 0.20 | 0.20 |
| 8 | 0.11 | 0.25 | 5.3 | 2% | 0.08 | 0.08 |
| 13 | 0.25 | 1.0 | 18 | 10% | 0.33 | 0.33 |

Size 1, edge on, side by side:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 0.15 | 0.34 | 2.9 | 3% | 0.17 | 0.95 |
| 2.6 | 0.09 | 0.21 | 2.6 | 0% | 0.14 | 0.20 |
| 4 | 0.06 | 0.12 | 4.5 | 1% | 0.05 | 0.08 |
| 8 | 0.07 | 0.22 | 1.3 | 1% | 0.05 | 0.05 |
| 13 | 0.17 | 0.96 | 19 | 8% | 0.14 | 0.23 |

Size 1, edge on, the second passing behind:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2 | 0.12 | 0.24 | 3.4 | 2% | 0.08 | 0.48 |
| 2.6 | 0.09 | 0.15 | 2.0 | 1% | 0.05 | 0.36 |
| 4 | 0.10 | 0.26 | 2.1 | 2% | 0.20 | 0.11 |
| 8 | 0.06 | 0.26 | 4.1 | 2% | 0.05 | 0.02 |
| 13 | 0.44 | 2.8 | 28 | 21% | 0.48 | 0.08 |

Size 0.33, face on:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 0.15 | 0.54 | 3.5 | 0% | 0.20 | 7.1 |
| 2.6 | 0.06 | 0.46 | 13 | 5% | 0.17 | 0.48 |
| 4 | 0.07 | 0.37 | 6.4 | 2% | 0.17 | 0.36 |
| 8 | 0.07 | 0.31 | 3.3 | 2% | 0.11 | 0.23 |
| 13 | 0.07 | 0.28 | 313 | 2% | 0.11 | 0.23 |

Size 0.33, edge on, side by side:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 0.16 | 0.45 | 8.0 | 2% | 0.17 | 1.1 |
| 2.6 | 0.03 | 0.08 | 4.8 | 1% | 0.05 | 0.08 |
| 4 | 0.02 | 0.05 | 5.6 | 0% | 0.02 | 0.08 |
| 8 | 0.04 | 0.11 | 1.2 | 0% | 0.05 | 0.08 |
| 13 | 0.06 | 0.19 | 1.4 | 0% | 0.05 | 0.20 |

Size 0.33, edge on, the second passing behind:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 0.17 | 0.55 | 9.2 | 3% | 0.08 | 4.5 |
| 2.6 | 0.04 | 0.10 | 2.7 | 1% | 0.14 | 0.39 |
| 4 | 0.04 | 0.15 | 2.6 | 1% | 0.14 | 0.48 |
| 8 | 0.05 | 0.27 | 0.90 | 0% | 0.08 | 0.08 |
| 13 | 0.08 | 0.44 | 3.9 | 4% | 0.11 | 0.08 |

Size 0.33, edge on, the second passing before:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 1.33 | 0.15 | 0.47 | 18 | 4% | 0.52 | 3.8 |
| 2.6 | 0.05 | 0.08 | 1.4 | 0% | 0.42 | 0.45 |
| 4 | 0.04 | 0.13 | 4.4 | 1% | 0.36 | 0.45 |
| 8 | 0.11 | 0.48 | 7.3 | 4% | 0.20 | 0.45 |
| 13 | 0.36 | 2.4 | 52 | 24% | 0.20 | 1.3 |

The presets in their own frames, Size 0.8:

| Distance | Median | Nine tenths | Worst | Past 1 px | Main edge | Second edge |
|---|---|---|---|---|---|---|
| 2.2, `binary` | 0.13 | 0.20 | 5.3 | 1% | 0.05 | 0.11 |
| 5, `merger` | 0.05 | 0.12 | 3.2 | 1% | 0.08 | 0.11 |
| 4, `triple` | 0.49 | 0.96 | 22 | 10% | 0.11 | 0.08 |

Edge on, side by side is Orbit Phase 0, behind -75 and before 75; equal holes look alike from both. Before at Distance 13 the second hole stands near the camera, where a ray of the coarse table covers most.

## How the light is known

- **The reference** (`scripts/laws/pair_direct.mjs`) is the null geodesic of `pairMetric` by Hamilton's equations, its slopes taken in differences, its steps halved until its end stands within 3e-5 radians, 0.03 px. `node scripts/pair_light.mjs --prove`: round one hole it lies within 6e-6 radians of the closed form down to 1.001 of the shadow, and round one that moves evenly within 5e-5 of the same light in the hole's frame.
- **`pairMetric` is itself good to the first post-Newtonian order**, so the same rays are followed through a second metric that shares no term with it, Brill and Lindquist's of two holes at rest (`punctureField`). The two read the sky 0.2 to 2.8 px apart on the median, nine tenths of it within 0.6 to 15, the most round close pairs, and the shadows' edges within 4 px. A picture held to a pixel of `pairMetric` is nature's to that.
- Past 400 r_s a turning pair pulls as one still hole of their mass: within 0.3 px.

Not measured: a Black Hole Size other than the default but the presets', Distances past 13.

Checked: `scripts/laws/pair_sight.mjs`, the sky and both edges at Distance 8, touching and in the `binary` preset, the two metrics against each other, the matter at each horizon against its shadow; of a pair that closes, the sky down to 1.5 r_s / c before the merger, within a pixel and what the news moves it by, and each hole's place, velocity and its rate as heard, against the clock's, within 1e-4.
