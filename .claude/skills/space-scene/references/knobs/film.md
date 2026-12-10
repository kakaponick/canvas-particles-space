# The film look

| What it changes | Keys |
|---|---|
| Bars at the top and bottom, dark corners, grain, a colour fringe towards the edges | `letterbox`, `vignette`, `filmGrain`, `lensFringe` |
| Where the corners darken, how the fringe spreads, where highlights roll off | `vignetteStart`, `vignetteEnd`, `lensFringeEase`, `filmKnee` |

- They are settings like any other: set them at a film's start for the whole film, or fade one in along a
  track.
- `filmKnee` rolls off the highlights of every frame, whatever the rest are.
- `lensFringeEase` high keeps the middle clean and fringes only the edges.
