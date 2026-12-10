# The finish: the bloom and the grade

The frame's last pass, and gated.

- While a frame blooms (Bloom, `bloom`, above 0) or is graded (`frame.grade.on`: a setting of the grade off its neutral value), the composite pass and the sheet draw into a half-float texture instead of the screen (unit 9), and `finish` in the renderer lays it on the screen through one program (`finishFragmentShaderSource`): the bloom's halo, the grade, a dither.
- With neither, the frame goes straight to the screen, with no pass, no texture bound and no change to the composite program.

Changes with it:

- Whatever is drawn over the finished frame goes in before the finish, so it blooms and is graded too; a film's fade, shapes and captions are a 2D canvas over the scene's and take neither.

## The bloom

`bloom` in the renderer halves the frame's light above the threshold into half-float levels (as many as Bloom Reach asks, at most `BLOOM_LEVELS`), adds them back up and leaves the first for the finish pass to lay over the frame.

## The grade works on the light before the knee

`readGrade` (`src/lib/grade.ts`) turns the settings into a few numbers a frame: one colour the light is multiplied by (2 to the power Exposure, the temperature's white, Tint), the contrast and its pivot, the saturation, the colour black is lifted to.

- The white is a black body's colour at Temperature over daylight's (`kelvinWhite`), worked out again only when Temperature moves.
- The pass undoes the composite pass's knee (`softKnee`, Highlight Knee), multiplies, bends about the pivot by a power, mixes with the luma, does the knee again and then lifts black, so nothing a grade raises is cut to a flat white and black stays black under everything but Shadows.

Changes with it:

- A change to `softKnee` goes into the finish pass too. No check holds it yet (G8).
- A new control of the grade is a number of `GradeSettings` and a term of that block, with its neutral value named in `readGrade` and `isGraded`, so a neutral grade takes no pass.

## The frame is cut to 8 bits once

It reaches the finish in half floats, so the grade works on more than the screen takes, and the pass adds half an 8-bit step of noise fixed to the pixel as it cuts it.

- That dither is the page's: a video's encoder smooths it away.

Checked:

- Measured on the development machine (RTX 3070, 1080p, the browser's encoder on the card at quality high, a nebula without grain under a vignette), the same dither in the composite pass left the decoded frame as banded as without it (0.74 of the gradient's pixels in runs of 12 px and more of one value, with and without) for a quarter more bytes, so the composite pass has none; the film look's grain breaks the bands from Film Grain 0.04 (0.02 of the pixels, against 0.73 at 0.01 and 0.66 at 0.02).
