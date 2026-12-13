# The photon ring

Its light is `ringBase` plus what falls in. A dark ring means nothing is falling in: raise `ringBase` for a
steady glow, or feed it, with `ringFeedEnabled` on and matter captured or skimming past (raise
`gravityStrength` for infall, a flow falling inside the horizon, a star the horizon takes). 3D captures fewer
particles, so its infall light is fainter there. Under the traced disc (`flowTrace`) the ring at the shadow's
edge is the disc's own later images, brighter on its approaching side; `ringBase` gives way to the disc's
share and the line keeps only what falls in: with `ringFeedEnabled` off it goes dark and the disc's
ring stands alone.

| What | Keys |
|---|---|
| On; the line, its glow, its thickness | `ringEnabled`, `ringBrightness`, `ringGlow`, `ringWidth` |
| The line's pixels, offset and softness | `ringWidthMin`, `ringOffset`, `ringSoftness` |
| The glow's core and skirt | `ringGlowCore`, `ringGlowSkirt`, `ringGlowCoreShare`, `ringGlowSkirtShare` |
| The Doppler sides; colours | `ringDoppler`, `ringSide`, `ringSpinFollow`, `ringColor`, `ringColorApproaching`, `ringColorReceding` |
| Light with nothing falling in; light from infall | `ringBase`, `ringFeedEnabled`, `ringFeed`, `ringAfterglow`, `ringFlowSpeed` |
| What each infall leaves | `ringFeedCapture`, `ringFeedSkim`, `ringFeedReach`, `ringStarFlare`, `ringStarSpread`, `ringStarSides`, `flowRingFeed`, `flowRingFlicker` |
| How far it has lit up (a forming hole) | `ringFormed` |

- With nothing falling in and the sky alone behind the hole, the shadow does not read at 1080p, even at
  `starDensity` 0.55 and `starsBrightness` 2.4: the default `ringBase` 0.8 draws it as the frame's
  brightest line, a compass circle, and `ringBase` 0.2 marks its edge in grey (`films/falling_cube`).
- `ringWidthMin` stays a hairline at any zoom, `ringWidth` grows with it.
- A wide `ringGlowSkirt` with a high `ringGlowSkirtShare` is a halo that fills the shadow and hazes the
  sky; both shares at 0 leave the bare line whatever `ringGlow` says.
- The ratio of `ringFeedCapture` to `ringFeedSkim` decides whether the ring flashes where things go in or
  glows where the stream runs past. Skimming counts within `ringFeedReach`, never beyond `gravityReach`. A
  swallowed star is three points of light the ring's flow carries round.
- The Doppler tints show from about `ringDoppler` 0.5 up. The default approaching colour is a pale blue
  near white, so the bright side reads white beside the reddened dim one: a deeper blue shows the shift on
  both sides. The three colours move along tracks.
- The second hole's ring takes `ringColor`, the line and the glow, along its own outline when it spins; its
  feed and sides are `companionRingFeed` and `companionRingSides` (companion.md).
