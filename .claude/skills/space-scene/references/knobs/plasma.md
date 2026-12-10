# The primordial plasma

Drawn flat round the sky's centre, as the cosmic web is.

| What it changes | Keys |
|---|---|
| How bright (0 is off) | `plasma` |
| Where its wall stands, the surface of last scattering, % of the short side (0 fills the frame) | `plasmaRadius` |
| How far past the wall it is hottest, % of the short side | `plasmaDepth` |
| Its colours at the wall and where it is hottest | `plasmaColor`, `plasmaHotColor` |
| Its mottles: size, share of its light, how fast they change | `plasmaGrain`, `plasmaMottle`, `plasmaBoil` |
| Its light at the wall, as a share of its light where it is hottest | `plasmaWall` |

- Looking further is looking further back: past the cosmic web's galaxies lies the wall where the young
  universe's light was let go (the microwave background, 45.7 billion light years today) and, past it, ever
  hotter plasma out to the Big Bang's horizon (46.5 billion), so the frame beyond the observable universe is
  never dark. A pull back drives `plasmaRadius` as 45.7 billion light years over the frame's height, times
  100, and `plasmaDepth` as the 0.8 billion between the two.
- Going back in time the wall closes in on us: at 380 000 years the whole universe is plasma (`plasmaRadius`
  0), and hotter before; warm `plasmaColor` and `plasmaHotColor` from an orange 3000 K through white to blue,
  `films/scale/clips/02_back.js` does it.
