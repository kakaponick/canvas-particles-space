# The grade: the light and colour of the whole frame

A said look, the film's rather than a law's: the last thing done to the frame, after the sheet and the bloom;
captions, shapes and the fade lie over it ungraded. All neutral, it takes no pass.

Keys: `gradeExposure`, `gradeContrast`, `gradePivot`; `gradeSaturation`, `gradeTemperature`; `gradeTint`,
`gradeShadows`.

- Looks, read on the tracer's frames (a warm-up of 6 s, the default scene with `nebula` 0.7): black and white
  at `gradeSaturation` 0; a cool star's orange at `gradeTemperature` 3000, empty space's cold at 12000; a
  firmer, darker frame at `gradeContrast` 1.4; a frame lifted out of the dark at `gradeExposure` 3.3 (a stop doubles the light); a
  feature film's two colours at `gradeShadows` #061420 under `gradeTint` #ffd9b0. Each moves on a track.
- A fade is still the way to black, since it covers the frame under the captions.
- Raised contrast sinks a space frame's faint stars, trails and nebula first (it is mostly darker than the
  pivot): lower `gradePivot` toward 1.5% (a level of light) to brighten them instead, or give the light back with `gradeExposure`.
- `gradeShadows` lifts the hole's shadow with the sky: keep it very dark, or the shadow reads grey.
- A calm film is told of a step of `gradeExposure` or `gradeContrast`.
- Bands: a slow dark gradient (a nebula at a low `nebulaMach`, a glow's wide skirt, the vignette, a sky
  `gradeShadows` lifted) shows as contours in the video whatever the page does, since the encoder smooths away
  any noise under about two levels, a dither included. `filmGrain` 0.04 breaks them (at 1080p, quality high, a
  nebula under a vignette: the share of its pixels in runs of 12 px and more of one value fell from 0.74 with
  no grain to 0.02, a still frame costing 20 Mbit/s in place of 0.2). Judge it in a frame of the render, never
  in a still: its JPEG smooths the same noise, and a .png keeps noise the video loses.
