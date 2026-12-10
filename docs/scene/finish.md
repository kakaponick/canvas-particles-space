# The finish: the bloom and the grade

The frame's last pass, gated: while Bloom (`bloom`) is above 0 or the grade is off neutral (`frame.grade.on`), the composite and the sheet draw into a half-float texture (unit 9), and `finish` in the renderer lays it on the screen through one program (`finishFragmentShaderSource`): halo, grade, dither. With neither, the frame goes straight to the screen, no pass and no texture bound.

Changes with it:

- Whatever is drawn over the finished frame goes in before the finish, so it blooms and is graded too; a film's fade, shapes and captions are a 2D canvas over the scene and take neither.

## The bloom

`bloom` halves the frame's light above the threshold into half-float levels (Bloom Reach of them, at most `BLOOM_LEVELS`), adds them back up, and leaves the first for the finish to lay over the frame.

## The grade works on the light before the knee

`readGrade` (`src/lib/grade.ts`) turns the settings into a few numbers a frame: one colour multiplier (2^Exposure, the temperature's white, Tint), contrast and its pivot, saturation, the lifted black. The white is a black body at Temperature over daylight's (`kelvinWhite`), worked out only when Temperature moves.

- The pass undoes the composite's knee (`softKnee`, Highlight Knee), grades, then knees again and lifts black, so nothing a grade raises clips flat white and black stays black under all but Shadows.

Changes with it:

- A change to `softKnee` goes into the finish pass too; no check holds the two yet (G8).
- A new grade control is a number of `GradeSettings` and a term of that block, its neutral value named in `readGrade` and `isGraded`, so a neutral grade takes no pass.

## The frame is cut to 8 bits once

The finish takes half floats and adds half an 8-bit step of noise fixed to the pixel as it cuts them. That dither is for the page: a video's encoder smooths it away, so the composite carries none, and a film's banding is broken by Film Grain from 0.04 (measured on the RTX 3070 at 1080p).
