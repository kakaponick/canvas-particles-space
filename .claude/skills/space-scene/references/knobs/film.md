# The film look

Keys: `letterbox`, `vignette`, `vignetteStart`, `vignetteEnd`, `filmGrain`, `lensFringe`,
`lensFringeEase`, `filmKnee`; a telescope's photograph, `photoNoise`, `photoReadNoise`, `photoFringe`. Set them
at a film's start for the whole film, or fade one in along a track.

- Under a `letterbox` the captions placed by name (`bottom`, `top`) stand inside the picture, two hundredths
  of the short side clear of the bar. One given its own place as shares of the frame keeps it in the bar, held
  only by the frame's safe margin (0.06 of the short side): at a `letterbox` of 0.13, a place half a bar from
  the frame's edge holds one line of size 0.03, a scope film's subtitles; a second line reaches into the picture.
- A telescope's photograph (its stars: stars.md): `photoNoise` 0.01 with `photoReadNoise` 4 lays the detector's
  colored grain on the dark sky, `photoFringe` 0.3 a red edge on one side of a point and a blue on another. Both
  act on all the scene draws; captions, shapes, the fade and the `letterbox` bars stay clean. In the dark the
  grain's light goes as `photoReadNoise` × `photoNoise`²: twice the `photoNoise`, four times the grain.
  `gradeExposure` lifts it too: a frame raised two stops takes half the `photoNoise`. Judge it in a frame of the
  render at its own size (grade.md, "Bands").
