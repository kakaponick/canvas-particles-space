# Bloom: the camera's halo

Needs something in the frame brighter than `bloomThreshold`. A camera's look, not a law: whatever is bright in
the finished frame glows, in front of the holes and behind them alike.

Keys: `bloom`, `bloomThreshold`, `bloomReach`; `bloomKnee`, `bloomTail`, `bloomColor`.

- The frame stops at full, so a line a pixel or two wide feeds the halo thinly: the ring and the sheet's lines
  show a halo from `bloom` 3 and glow at 6 with `bloomThreshold` 0.3.
- A dense field of bright strokes blooms far sooner, and a strong bloom over it lifts the faint streaks into a
  haze: keep `bloom` low or `bloomThreshold` high on a full field.
