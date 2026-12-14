# F. Light: the sheet table of the moving pair's echo

The packages of F's light whose ground is the sheet table (the blast's light front laid on the card, `ECHO_FRONT`,
and the search where it is dark, `movingLeg`, `blast_echo_moving.ts`) and its survey (`node scripts/lab.mjs sheet`):
F42 lays the table from the front and makes the survey's judge complete, F38 the search's time after.

### F38. The sheet table's time is its slowest texels', those a hole leaves as their light gets there

Sources: F31 (13.12.2026, `blast_echo_moving.ts`: `movingLeg`, the sheet table's `echoMovingLeg`,
`ECHO_MOVING_SHOTS`); F38's first form, a test that stops a texel no light reaches, found untrue and of little
worth (13.12.2026, its commit; F42).

- **Size.** 0 with no blast. A trace of the sheet table at Blast Clock 3 round Size 0.7 turning at Distance 8,
  7.89 ms against 4.72 at 32 shots (3.2 ms), and with spins 0.9 and 0.7, 9.80 to 9.89 against 5.5 to 5.7 (4.2
  ms): F31's bench, 32 shots 1.38 and 1.17 of `d503babf`'s 3.42 and 4.68 to 4.91.
- **Now.** The search takes 96 shots at most (F31), and the table's time follows its slowest texels (F31: the
  bound 32 -> 96 read 2.27 and 2.10 of itself where 36 of the bench's 32 768 texels ran to it). Over every texel of
  the bench's two tables, the march's stages a texel (F31's survey, 13.12.2026): round Size 0.7 the slowest lit
  texel takes 20 288 (69 shots; the median texel 112) and the slowest dark one 21 356; with spins 13 004 (96
  shots) and 18 648. A test that stopped every dark texel at its first shot would leave the table's slowest march
  at 0.95 and 0.70 of now. The rest is lit texels a hole leaves as their light gets there: round Size 0.7 (65, 32),
  0.39 of the horizon's radius from the hole when light at c would get there, lit 7.7 r_s / c late, its light
  found by 48 shots on the place's side and 21 more spent on the other side's and opposite; (69, 34), 77 shots, 41
  of them from square to the place's side, its light 5.7 late; with spins (69, 32), 96 shots, 9.8 late.
- **Law.** F26's, as the search finds it (docs/scene/echo.md, "A texel takes the first light to get there").
- **Target.** The texels a hole leaves as their light arrives found in fewer shots in a row: the table's time is
  its slowest lane's, so the searches of one texel (the place's side, the other, the squares) run side by side
  in lanes of their own and the first light is taken from them; or a texel's search starts from its found
  neighbour's light.
- **Waits for.** F42 (the decision of 13.12.2026 under the operator's standing word of 09.12.2026): F42 changes
  which texels are slow, so the 3.2 and 4.2 ms a trace above are not entered in `docs/frame_cost.md`, and F38 is
  measured again once F42 lands.
- **Done when.** The sheet table's time against master within the card's scatter of 32 shots' (1.38 and 1.17 of
  `d503babf`), and over every texel of the survey's 22 tables (`node scripts/lab.mjs sheet`) no texel lit now dark
  or later.

### F42. A texel of the sheet table by a hole takes the light that goes round it

Sources: way B (14.12.2026, its commit: the table laid from the front on the card); F38's chase (13.12.2026, its commit: `movingMarch`'s half turn, F31's survey of 22 tables); F42's first
part (13.12.2026, its commit: the size, `node scripts/lab.mjs sheet`, the searches tried); its second (13.12.2026,
its commit: the blast's light front over the sheet, `scripts/lab/sheet_front.mjs`, the survey's judge); its third
(13.12.2026, its commit: the crossings a triangle's rays make together, Newton from its corners, the search's light
found again, the bound past the depth).

- **Size.** 0 with no blast and edge on. Face on, the sheet through the blast and the holes crossing it, the
  survey's frames (1920 x 1080, focal length 960, the camera 75 r_s from the blast; every pixel's ray followed by
  the march's twin to its grain and its nearest texel, as the composite reads it, 13.12.2026): 436 to 1 187 pixels
  a frame stand on texels the search leaves dark by the holes, nine tables of nine pairs, dust nature lights once
  its light gets there drawn with none of it, a whole echo's brightness against 0; 8 to 116 of them on texels the
  sky's images light (rings of 16, no half turn), 109 round the wide pair at Light Crossing 3, whose three dark
  texels the sky lights all. 2 751 of the survey's 720 896 texels stand dark, a few hundred a table by the holes.
  Against the front since its third part the search leaves 1 354 texels dark that the front lights by light found
  again in the fine steps, lights 68 later, and lights 52 by light the fine steps do not find from its own launch
  (the card's steps', as (97, 21) round the close spinning pair edge on, 3.49 late: no light).
  Of the 943 that run to the search's bound dark the sky lights 56 with the march's half turn and 95 without it at
  rings of 8, 62 and 119 at rings of 16 (118 of them 3.0 to 20.4 r_s / c late): the finer the sky, the more of them
  it lights. `node scripts/lab.mjs sheet` (rings of 8, no half turn, each image found again in the fine steps) lights
  157 of the 2 751, 3.5 to 21.8 r_s / c late: 0 to 56 a table, 56 round the closing pair, 33 round Size 0.7 at 10, 24 round the close spinning pair, all three dark
  texels round the wide pair at Light Crossing 3.
- **Now** (way B, 14.12.2026, its commit). The card's table is laid from the blast's light front itself (`ECHO_FRONT`,
  `layFront`; docs/scene/echo.md, "The table is laid from the blast's light front"): 512 by 257 launches over the
  sky, marched with no cut at half a turn, a band of eight rows a pass, three crossings of each row's sphere kept;
  each row's triangles laid at the lab's thresholds, the least light-time kept by the depth test. The search runs
  after it only where the front laid no light (drawn at depth 1): light in a sliver of launches narrower than the sky's
  0.012 rad, a triangle wider than a radian round the sheet's foot direction, a triangle's part past the table's seam.
  So the search stays for part of the table, F38 with it. A fixed sky in place of the lab's halvings is a
  simplification under the standing word, its three facts over `ECHO_FRONT`. The pass's cost is unmeasured (no tests,
  13.12.2026). Before it, the march left light whose heading had turned past half a turn, and a texel a hole had left
  stayed dark where no light bent less got there.
- **Not the half turn alone** (F42's first part, the twin over master's 2 751 dark texels, 13.12.2026). Of the 119
  the sky lights at rings of 16 with no half turn, 62 it lights with it too: light under half a turn the search does
  not find. Round the close spinning pair at (97, 31) the planes' secant on the miss out of the plane swings
  between turns 3.3 and 5.3 rad and never settles, though it passes within 0.004 r_s / c of the image's time (turn
  5.34); round Size 0.7 at 10 (205, 28) the landing in the place's own plane jumps across a fold the bracket starts
  above, and the image, 0.155 rad from the hole's direction, lies under the bracket's low end, 0.222. The largest
  group, round the close spinning pair at columns 75 to 82 and rows 21 to 26, are places inside the main hole's
  horizon when the star explodes ((76, 22) 0.40 r_s from its centre) that the hole leaves as the pair turns: their
  light circles the hole as it goes (4.35 rad of turn), 8.6 to 10.7 r_s / c late.
- **Tried and left.** The half turn left out of the search's shots lights 19 of the 2 751 at no more shots (6 of the
  sky's 119, one of them later than its image); Broyden's steps on both launch angles from the best light a plane
  found in itself, 16 at most (115 shots a texel), 22 of the 119; from 17 seeds round the hole's cone, 16 steps
  each (454 shots), 55. None is a path: light that goes round a moving hole lies in a sliver of launches a seed
  does not land near, and no fixed seeding finds it.
- **The reference** (F42's second part, 13.12.2026). The sky's images missed light that goes round a hole (the finer
  the rings, the more they found); `lab.mjs sheet` now reads against the blast's light front over the sheet
  (`scripts/lab/sheet_front.mjs`, docs/scene/echo.md, "A texel is judged by the blast's light front"): launches over
  the whole sky followed past every row's sphere, every crossing kept, the triangles between them halved where they
  part, a light the search reads apart from it found again in the fine steps. At four halvings by the holes and five
  elsewhere (5.9 million rays, 33 minutes on 14 threads, the fine steps at 5 197 texels 15 more) it lights 1 338 of
  the search's 2 751 dark texels by light found again in the fine steps, 3.2 to 27.1 r_s / c late (the sky's rings of
  8: 157), all face on, 0 to 300 a table; it reads 60 of the search's lights later than its own,
  and 1 413 texels dark to both. It is not yet complete: at 1 199 texels the search's light comes before the front's
  first or where the front has none (most by the holes, all face on but two edge on round the wide pair; at four halvings the
  triangles that straddle a photon sphere are dropped, and with them light the search finds), and 3 687 of its lights
  the fine steps did not find again from its launch (743 round the closest pair edge on, 1 120 round the close spinning
  pair face on: a launch interpolated in a triangle the map folds lands off the image). Deeper halvings find more
  (row 22 round the close spinning pair face on: three leave 31 of 256 dark, four none), at twice the rays a halving
  by a photon sphere: five took 81 minutes by the projection of the first tenth. So the 1 413 are not shown dark in
  nature, and the 1 199 are the front's to find before it judges the search. In the card's steps alone the sky held
  an image no light has (round the wide pair at Light Crossing 3, (213, 34), a ray the card's steps carry 1.095 of
  the second hole's horizon off, the fine light's hole takes it), which the fine steps leave out.
- **The front's third part** (13.12.2026). A ray that crosses the place's sphere and then meets a hole parts from its
  neighbours only after the crossing that lights the place, so a triangle dropped at its depth lost that light: the
  crossings its rays make together now light the row (row 20 round the close spinning pair face on: the texels the
  search lights first 13 -> 1). Newton's steps start from the triangle's corners too, in the front's steps first; a
  crossing past the holes' rows whose three times stand farther apart than the slowest light crosses their landings
  is two wavefronts' and lights nothing (weighted together they lit row 70 there 0.00 r_s / c late, the light 6.9);
  the search's light where it comes first is found again from its own launch. The survey (`--deep 4 --far 5`, the
  search 264 s, the front 62 minutes, the fine steps 37 on a machine held at 100%): texels the search lights earlier
  than the front or where it has none 1 199 -> 613 (84 edge on; the most, 72 round equal holes 8 r_s apart face on
  and 66 round Size 0.5 at 6 face on), the front's lights not found again 3 687 -> 1 787 (578 round the closing pair
  edge on, 496 round equal holes 5.7 r_s apart edge on), 1 397 texels dark to both. Its bound past the depth (`--beyond`: the least time where a triangle's rays part and the
  distance on at the fastest light, 1.05 times the most a sample of the holes' fields gives, 0.89 to 1.06) does not
  close: it rises by some 1 r_s / c a halving along a photon sphere while the rays there double, and a texel with no
  light known keeps every triangle by it open, so at no halving more it leaves nearly every texel open (590 546 of the
  survey's), and rows 20 and 22 round the close spinning pair face on, 148 s at none, had not ended at two after 11
  minutes. The survey ran at none.
- **Step 2 tried before the front was whole** (the decision of 13.12.2026 under the operator's standing word of
  09.12.2026, its commit): the light the search misses lies in a sliver by the moving hole's shadow edge, which its
  bracket never visits. Round the close spinning pair face on, (80, 22)'s light comes on the third crossing of its
  sphere: the first grazes it (out at 0.646 rad from the main hole's direction, back in some 1 r_s / c later), the
  third lands smoothly on the place from launches 0.677 to 0.702 rad from that direction, in a plane turned 0.29 from
  the place's, beside launches the hole takes. The search spends its 96 shots on the other branch, by the hole's
  direction, where the miss out of the plane comes to -0.007 and never 0. A march that takes the crossing nearest the
  place and cuts by the light in hand's time instead of the half turn (the twin alone) lit none of (80, 22), (76, 22),
  (97, 31) or round Size 0.7 at 10 (205, 28), and raised their stages 1.9 to 2.5 times, the bench's slowest lit
  texels 1.2 and 2.0 times: left. The sheet table at HEAD (`3e86d080`, `bench.mjs passes --rate 60`, Blast Clock 3),
  a trace: 7.83 ms round Size 0.7 turning at Distance 8, 9.56 ms with spins 0.9 and 0.7. The scripts of that run
  stand outside the repository in `f42-scratch/d/` beside the checkout (`x2.mjs` the crossings over a plane's
  launches, `x4.mjs` the search's shots, `x5.mjs` the landings off a shadow edge, `x3.mjs` a search against a kept
  survey, `x6.mjs` the kept texels by crossing); `lab.mjs sheet --keep` keeps the front's seed of each texel the
  search leaves dark or lights later (`apart`). The ways on, in order:
  - **A.** A search along the shadow's edge: in a plane, the edge between launches whose light comes back across the
    sphere and those the hole takes, by bisection; along it a bracket on the landing of the crossing that comes back;
    the plane's turn by the secant. First in the twin over the 1 354 texels, its shots and what it lights read before
    the card's text: some 150 to 250 shots for the texels it serves against 96 now (estimated, about 200 stages a
    hovering ray), likely past twice master's table.
  - **B.** The card's table laid from the front itself (the Target's other way), which lights a place a hole has
    left as it lights one a hole outran: a pass and a texture of its own, its cost unmeasured.
- **Law.** F26's: a place is lit at the least of its images' times wherever light reaches it. Light reaches every
  place a hole has left: such a place lies in the blast's future, whose edge is light from the blast (its null
  geodesics), so it has a first light. Only a place inside a hole for good stays dark.
- **Target** (what way B leaves). The card's front's twin in the lab: `lab.mjs sheet` reads the search's twin
  (`movingLeg`) alone, so it judges the card's table only once a twin lays the same fixed sky, thresholds and depth
  (the front, then the search where it is dark) in doubles. The reference front made complete where it judges: a
  bound that closes by the winding (light gone round a hole by an angle is that much later than where it parted from
  its neighbours), so the halvings by a photon sphere stop where no texel's first light can still come from them;
  the 613 texels the search lit first found by it, the 1 787 lights not found again found or shown to be no light.
  Nature's law over the fixed sky: the halvings on the card, a triangle halved where its rays part.
- **Done when.** `node scripts/lab.mjs sheet` holds the card's table's twin against that front, complete: over every
  texel of the survey's 22 tables none dark but inside a hole for good, none later; the law waiting for F42 in
  `scripts/laws/echo.mjs` (the fixed sky's light at (80, 22) round the close spinning pair face on) holds; the sheet
  table's time against master in the commit. None of it run (no tests, 13.12.2026).
