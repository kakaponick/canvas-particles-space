# How the blast's echo hears a pair

Part of the blast's echo round a pair that moves or spins (`docs/scene/echo_moving.md`): what the light at a place hears of each hole, which the field's flow ([pair_light.md](pair_light.md)) is handed.

## Each hole is heard from its retarded moment, near it and far off alike

- **A moving hole bends and delays light as the hole it was** at t_r = t - |x - X(t_r)| in the world's light (Kopeikin and Schäfer 1999, the Liénard-Wiechert potentials of the linear field): the hole moving on evenly from where it stood then, at its velocity then. So it is everywhere, beside the hole as at 1 000 r_s (`hear` of `blast_echo_moving.ts`, the card's `echoHeard`).
- **The moment is one step of Newton's a stage**, from the stage before (`lags`: how much longer a hole's light is on the way than the centre's), and what the step leaves is taken by the hole's own velocity, acceleration and that one's rate. A march starts from the lags the frame works out once (`echoMovingFrame`, `pairLaunch`; four rounds, `HEARD_ROUNDS`). A stage lays the pair twice, once a hole.
- **What a hole is handed on as**: the place from it, its velocity then and that one's rate, how the moment moves with the place, the line between the two then and its rate, its spin then, its r_s.
- **The slope of the moment is in the field's flow**: each hole's acceleration and the change of its gamma (`closes` of `lightHolesGlsl`), without which a closing pair's light met the sheet 0.003 r_s off at Inspiral 1 and 0.5 off 6 r_s / c before a merger at Inspiral 30. A spin's own turn is left out of it, a simplification, its three facts over `hear`.

## The merger is heard too

- **A place takes the two holes until the news of the merger has come from their centre**, t - |x| at the merger, and the one hole they leave from then on. Till then neither hole is heard from later than `MERGER_NEAR` before it: one whose own moment is past it moves on evenly, so the field has a slope there.
- **A step stops short of the news** (`mergerMeets`, the point a straight line meets it at, in closed form) until it stands within `MERGER_NEAR` of it, then crosses.
- **The news gives light a kick** (`mergerKick`): the metric jumps across the front t - |x|, and by Hamilton's equations the momentum with it, along the front's own slope, by what leaves the light null past it. Three of Newton's rounds, on the rays that cross alone. Without it such light met the sheet 3 to 5 r_s off; with it, in the card's steps, 0.01 to 0.13 r_s on the median and 0.5 at the worst, the most 6 r_s / c after a merger at Inspiral 30.

## The camera's moment is the sky's

- **The echo's rays set out at the moment the sky's do** (`sight`: the picture's rays' own clock, [pair_light.md](pair_light.md)), so the echo's holes stand on the drawn ones. The blast's own light, from the bottom of the pair's wells, comes later than the light by the holes does: 2.2 r_s / c at the closest Distance, 1.1 at 8. Timed by it the echo's holes stood 15 px ahead on their orbit.
- **Blast Clock 0 is still the blast's own light at the camera**, so its star exploded that much earlier on the pair's clock (`sheetSince`). How late that light is hangs on the pair at the blast, and the two are found together, from the sky's lateness on, a shot a round (`sheetBlast`: two rounds, 0.1 ms more than one).

Checked (`scripts/laws/echo.mjs`, `scripts/laws/echo_first.mjs`, `scripts/mirrors/rows.mjs`):

- The moment against |x - X(t - delay)| = delay at places 2 to 900 r_s from the closest pair, and a march's start against it.
- The flow against the slopes of `pairMetric` worked out in differences, each hole's moment solved to the last digit: on a circle, spinning, closing, near a merger and past its news.
- The blast's light to spheres 50 to 1 000 r_s round the closest pair at Light Crossing 1 and 3, in the card's steps against steps forty times finer: 25 of 25 launches settled alike.
- `pairRayFlow`: the card's text of the hearing and the flow against the twin at 240 lights round five pairs, 7e-7 on the card (the bar 1e-4).

Gated: in the moving pair's variant (`ECHO_MOVING`).
