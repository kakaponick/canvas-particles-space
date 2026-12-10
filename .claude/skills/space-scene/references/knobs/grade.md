# The grade: the light and colour of the whole frame

It acts while any of its settings is off its neutral value (`gradeExposure` 0, `gradeContrast` 1,
`gradeSaturation` 1, `gradeTemperature` 6500, `gradeTint` white, `gradeShadows` black). With all of them
neutral the frame is left as it is and takes no pass.

| What it sets | Keys |
|---|---|
| How much light the frame holds, how far apart its dark and its light stand | `gradeExposure`, `gradeContrast` |
| How much of its colour it keeps, the white it stands under | `gradeSaturation`, `gradeTemperature` |
| The colour its light is multiplied by, the colour its black is lifted to | `gradeTint`, `gradeShadows` |
| The level `gradeContrast` leaves in place | `gradePivot` |

- A said look, and the film's rather than a law's: the last thing done to the frame, after the sheet and
  the bloom, so it bends with nothing and treats every law's light alike. A film's captions, shapes and
  fade lie over it and are not graded: words keep the colours they were given.
- One look for a film, or one for each place it goes: the tracer's frames (a warm-up of 6 s, the default
  scene with `nebula` 0.7) read as the picture in black and white at `gradeSaturation` 0; the orange of a
  cool star's light at `gradeTemperature` 3000 and the cold of empty space at 12000 (6500 is daylight and
  changes nothing); a firmer, darker frame at `gradeContrast` 1.4; a frame lifted out of the dark at
  `gradeExposure` 1.5; the two-colour look of a feature film at `gradeShadows` #061420 under `gradeTint`
  #ffd9b0. Each moves on a track, so a shot drains of colour or warms as the camera nears a star.
- `gradeExposure` is a camera's exposure, in stops: it works on the light as it stood before the film's
  knee (`filmKnee`) and the knee is done again after it, so the bright end rolls off and nothing is cut to a
  flat white. A film's fade is still the way to black, since it covers the frame under the captions.
- `gradeContrast` turns the frame about `gradePivot`, 46% by default, a screen's middle grey. A space frame
  is mostly darker than that, so above 1 the faint stars, the thin trails and the nebula sink first: lower
  `gradePivot` toward 15% to brighten them instead, or give the light back with `gradeExposure`.
- `gradeTint` only takes light away (white leaves the frame alone), and `gradeShadows` lifts the hole's
  shadow with the sky: keep it very dark, or the shadow reads as grey. The letterbox's bars stay black.
- A calm film is told of a step of `gradeExposure` or `gradeContrast`, as of any step of the frame's light.
- Bands. A slow dark gradient (a nebula with `nebulaGrain` 0, the wide skirt of a glow, the vignette, a sky
  that `gradeShadows` lifted) lies on a few 8-bit levels and shows as contours, and the video's encoder
  draws them whatever the page does: it smooths away any noise under about two levels, a dither included.
  What breaks them in the video is grain the encoder keeps: `filmGrain` 0.04. Measured
  at 1080p and quality high on a nebula without grain under a vignette, by the share of the gradient's
  pixels that lie in runs of 12 px and more of one value in a frame of the mp4: 0.74 with no grain, 0.73
  at 0.01, 0.66 at 0.02, 0.02 at 0.04, where the still picture costs 20 Mbit/s in place of 0.2. Judge it
  in a frame of the render, never in a still, which is a JPEG and smooths the same noise.
