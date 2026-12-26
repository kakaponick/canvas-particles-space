# The finish: the bloom, the grade and a photograph's noise

The frame's last pass, gated: while Bloom (`bloom`) is above 0, the grade is off neutral (`frame.grade.on`) or a photograph's noise or filters are on (`frame.photo.on`), the composite and the sheet draw into a half-float texture (unit 9), and `finish` in the renderer lays it on the screen through one program, `finishFragmentShaderSource` or its variant with the grain or the photograph: a photograph's filters, halo, its detector's noise, grade, grain, knee, dither. With none of the three, the frame goes straight to the screen, no pass and no texture bound.

Changes with it:

- Whatever is drawn over the finished frame goes in before the finish, so it blooms and is graded too; a film's fade, shapes and captions are a 2D canvas over the scene and take neither.
- The bloom's levels are the mip levels of one texture on unit 10 (`sizeFinish`): a pass reads one level, the texture's base and top level set to it (`bloomRead`), and draws into another; each level keeps the bloom's own size, half the one above rounded up, in the corner of its mip level, so a pass reads a level through its share of the mip level, clamped to its edge texels' middles (`levelAt`, `u_fill`), as a texture of its own size would read. No frame binds a texture.
- An effect of the finish that a uniform gates and a few lines work out is a program of its own (`finishGrainFragmentShaderSource`, `#define FILM_GRAIN`), drawn while it is on: Direct3D flattens a branch that small, and the finish with it off would work it out for every pixel (`node scripts/lab.mjs hlsl` read the grain's gate so: a temporary and 15 math more).

## The finish works in light

A lens's scatter spreads light, a convolution of it, and a stop of exposure doubles it. While a frame is finished the composite takes no knee (`composite(..., kneed)` sends the knee's level at `UNKNEED`, the largest half float, and no room): the texture holds the gamma's numbers of the light, after the film's vignette and letterbox. The bright pass and the finish make them light (`SCREEN_GAMMA`), the levels hold light, and the finish adds the halo, grades, then takes the gamma and the film's knee (`softKnee`, `KNEE_GLSL` of `composite_film.ts`, the composite's own text) once. So the brightest light keeps its halo whole: no knee is undone, and nothing is cut where it would have rolled into white.

- The film's grain is laid after the halo: a camera's lens scatters the light before its film takes it. While a frame is finished the composite lays none (its knee's `grain` is sent 0, which `FILM_MAIN` of `composite_film.ts` reads beside Film Grain), and the finish lays it on the light the halo and the grade gave, in the screen's numbers before the knee, the composite's text (`GRAIN_GLSL` and `HASH_GLSL` of `composite_film.ts`) at the composite's place of the pixel and second; the bars dim it as they dim the frame. Laid before the halo, the grain's swing G, zero on the mean of the screen's number s, added 0.11 G^2 / s^2 of itself to the mean light it stood for (2.2 x 1.2 / 2 times its variance, G^2 / 12) through the halo, 1.2% at Film Grain 0.1 on s 0.3, and Grade Exposure doubled it with the light. The sheet, drawn over the frame before the finish, takes the grain too, as a film takes all the light the lens gives it.
- A colour of the finish's settings is the screen's numbers, its light to the gamma: Bloom Color's and Tint's light multiply the light.

Checked: `pnpm test`, the laws of `scripts/laws/finish.mjs`: the bright pass's and the finish's mains run in doubles and as a card rounds them; "The film's grain is laid after the lens's halo": a pixel's halo the same at Film Grain 0 and 0.5 within 3e-8 of the screen's numbers in a card's floats (0.13 with the grain laid before it), and the grain the finish lays, graded or not, the composite's at that pixel and second within 3e-8.

## A photograph's detector and filters

`layPhoto` (`film_look.ts`) turns Detector Noise, Read Noise and Filter Offset into `frame.photo`, and while Detector Noise or Filter Offset is above 0 (Read Noise alone switches nothing) the finish is `finishPhotoFragmentShaderSource`, the film's grain in it too, over all the scene draws.

- **Filter Offset**: red and blue are read aside from green by one shift each over the whole frame (`lightAside`), red's Filter Offset long and blue's half to all of it, whose ways are the seed's. A place between texels is the mix of the light of the four round it, never of their numbers.
- **The detector** counts after the halo, which the lens spreads before it, and before the grade, which a colourist lays on what was counted: Exposure lifts the noise with the light. White frees 1 / Detector Noise² electrons; a light's count swings by its own root, and Read Noise adds the same at every light, each colour its own draws (`detected`). The count is a normal draw about its root, squared: the mean is the light's and the spread the count's from about one electron up.
- The draws are the pixel's, the seed's and the second's fraction's (`fract(u_time)`), as the film grain's are: one film draws the same bytes, each frame of a second has its own noise, and the next second repeats it.
- The letterbox's bars take neither the noise nor the filters.

Checked: the laws "A detector's noise is its count's root and its amplifier's error" and "Filters that stand aside move red and blue and keep their light" (`scripts/laws/finish.mjs`).

## The bloom

`bloom` takes the frame's light above Bloom Threshold into the first of its half-float levels (`bloomBrightFragmentShaderSource`), halves it level by level (Bloom Reach of them, at most `BLOOM_LEVELS`), adds them back up, and leaves the first for the finish to lay over the frame.

- The bright pass reads the four texels under each pixel of its level, each at its middle, and makes each light before it sums them: a tap between four texels would blend their numbers, and a bright pixel beside dark ones would give a fifth of its light. Its level so holds the light of the frame's pixels above the threshold, a quarter in each of its pixels, the light of their area; the dual filter's blur begins at the next level (its sixteen texels at the first, each made light four times over, cost the frame 9.5% more at Bloom 3).
- Bloom Threshold and Bloom Knee are levels of light, 1 the light of white before the film's knee; 0 is a lens's, which spreads all the light.

Changes with it:

- A pass that reads the frame's numbers between texels reads them as the gamma's, not as light: it reads each texel at its middle, as the bright pass does.

Checked: the laws "Bloom Threshold is a level of light" and "The halo of two sources over one another is the sum of their halos" (`scripts/laws/finish.mjs`).

## The grade works on the light before the knee

`readGrade` (`src/lib/grade.ts`) turns the settings into a few numbers a frame: one colour the light is multiplied by (2^Exposure, a doubling a stop, the temperature's white as light, Tint's light), contrast and its pivot, a level of light (0.18, a grey card's), saturation about the light's luminance, the lifted black. The white is a black body at Temperature over daylight's (`kelvinWhite`), its luminance 1, worked out only when Temperature moves.

- The finish grades the light, then takes the gamma and the knee and lifts black, so nothing a grade raises clips flat white and black stays black under all but Shadows.

Changes with it:

- A new grade control is a number of `GradeSettings` and a term of that block, its neutral value named in `readGrade` and `isGraded`, so a neutral grade takes no pass.

Checked: the law "A stop of Grade Exposure doubles a pixel's light, under the film's knee and through it" (`scripts/laws/finish.mjs`).

## The frame is cut to 8 bits once

The finish takes half floats and adds half an 8-bit step of noise fixed to the pixel as it cuts them. That dither is for the page: a video's encoder smooths it away, so the composite carries none, and a film's banding is broken by Film Grain from 0.04 (measured on the RTX 3070 at 1080p).

## The picture is put on the screen

Render Scale (`renderScale`) draws the page's picture finer than the canvas, Antialiasing (`antialiasing`) smooths its stepped edges by SMAA 1x; `screen_pass.ts` runs both after everything else is drawn, `screen_shaders.ts` says what each pass works out.

- **Averaged in light**: a pixel of the screen is the mean of the light of the texels over it, never of their numbers, and SMAA mixes a pixel with its neighbour in light too.
- **SMAA runs on the finer picture**, before it is brought down, where a step is shorter.
- **They are the viewer's, not the scene's**: kept per device, in no preset, and a film draws without them, at its own size. Render Scale goes past `PIXEL_BUDGET`, which holds the screen's own pixels.
- What the hole's own edge needs is worked out where it is drawn (falling_camera.md, "A pixel beside the dark"), whatever these two are set to: no later pass can bring back a sky that one ray missed.

`Gated:` with Render Scale 1 and Antialiasing off the last draw goes to the screen itself, and none of this pass's textures exist. While its programs compile, or SMAA's tables are fetched (`smaa_load.ts`), the card's own scaling stands in and the frame counts as one with a part left out; a scene that stands still is drawn again until it has them (`drawStill` in `particle_canvas.tsx`).

`Changes with it:` a draw that ends the frame goes into `screenPass.target()`, never into the screen's own frame buffer by name.

`Checked:` the law "A picture drawn finer than the screen is brought down with its light" (`scripts/laws/finish.mjs`).
