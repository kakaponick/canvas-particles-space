# Bloom: the camera's halo

Needs something in the frame brighter than `bloomThreshold`. A camera's look, not a law: whatever is bright in
the finished frame glows, in front of the holes and behind them alike.

Keys: `bloom`, `bloomThreshold`, `bloomReach`; `bloomKnee`, `bloomTail`, `bloomColor`.

- The halo is light added to the frame's light (`bloomThreshold` a level of light, 1 white's), so even a thin
  one shows over the dark: bright strokes and the ring glow softly at `bloom` 1 and strongly at 3 with
  `bloomThreshold` 0.07; at 3 a bright ring's halo fogs the shadow's edge, which 1.5 keeps crisp.
- A dense field of bright strokes blooms far sooner, and a strong bloom over it lifts the faint streaks into a
  haze: keep `bloom` low or `bloomThreshold` high on a full field.
