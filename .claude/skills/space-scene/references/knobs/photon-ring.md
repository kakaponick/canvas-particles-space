# The photon ring

Its light is `ringBase` plus what falls in, and the
second needs `ringFeedEnabled` and matter captured or skimming past (gravity, a falling flow, a star).

| What | Keys |
|---|---|
| On or off | `ringEnabled` |
| The line: brightness, soft light around it, added thickness | `ringBrightness`, `ringGlow`, `ringWidth` |
| The line's width at no thickness, in screen pixels, how far off the shadow's edge it stands, in its widths, and how soft it is | `ringWidthMin`, `ringOffset`, `ringSoftness` |
| The glow's shape: reach of its tight core and of its wide skirt, in radii, and the share of the glow in each | `ringGlowCore`, `ringGlowSkirt`, `ringGlowCoreShare`, `ringGlowSkirtShare` |
| The approaching side brighter and bluer, which side that is, and how much of that the spin sets as the camera sees it | `ringDoppler`, `ringSide`, `ringSpinFollow` |
| Its colour, and what the two sides turn toward | `ringColor`, `ringColorApproaching`, `ringColorReceding` |
| Light with nothing falling in | `ringBase` |
| Light from what falls in: on or off, how much, how long it lingers, how fast it travels round | `ringFeedEnabled`, `ringFeed`, `ringAfterglow`, `ringFlowSpeed` |
| What each thing that falls in leaves: a captured particle, one skimming past per frame and how near it must pass, a captured star, how far round its flare spreads and how bright its sides are | `ringFeedCapture`, `ringFeedSkim`, `ringFeedReach`, `ringStarFlare`, `ringStarSpread`, `ringStarSides` |

- The ring is fed by the simulation. A dark ring means nothing is falling in: raise `gravityStrength` for
  infall, or `ringBase` for a steady glow. 3D captures fewer particles, so its infall light is fainter.
- `ringWidthMin` is in screen pixels and `ringWidth` adds radii, so the first stays a hairline at any zoom
  and the second grows with it. `ringOffset` moves the line off the shadow's edge (at 0 the shadow hides
  its inner half), and `ringSoftness` turns a hard hairline into a soft band.
- `ringGlow` scales the whole glow; the four shape keys say where it lies. A wide `ringGlowSkirt` with a
  high `ringGlowSkirtShare` is a halo that fills the shadow and hazes the sky; both shares at 0 leave the
  bare line whatever `ringGlow` says.
- `ringFeed` scales all infall light; the ratio of `ringFeedCapture` to `ringFeedSkim` decides whether the
  ring flashes where things go in or glows where the stream runs past. Skimming counts within
  `ringFeedReach`, never beyond `gravityReach`. A
  swallowed star leaves `ringStarFlare`, spread by `ringStarSpread` with `ringStarSides` in each side:
  three points of light that the ring's flow then carries round.
- `ringDoppler` turns the bright side toward `ringColorApproaching` and the dim side toward
  `ringColorReceding` by the square of the contrast, so the tints show from about 0.5 up. The default
  approaching colour is a pale blue near white, so the bright side reads white beside the reddened dim one;
  a deeper blue shows the shift on both sides. The three colours move along tracks.
- The second hole's ring takes `ringColor`, the line and the glow, along its own outline when it spins.
  `companionRingFeed` lights it with what falls into it, as a multiple of the main ring's feed, and
  `companionRingSides` gives it the main ring's Doppler sides at that multiple (companion.md).
