# The title

It shows while `titleLeave` is below 1. With `titleEntrance` 'Lit by the light front' the words
stand as dark dust and show only where a blast's light front has passed, so `blast` runs with it; the other
three ways, 'Fades in' the default, need no blast.

| What | Keys |
|---|---|
| Words, face, capitals | `titleText`, `titleFont`, `titleUppercase` |
| Arriving and leaving, and the ways | `title`, `titleLeave`, `titleEntrance`, `titleExit` |
| Type: place, size, weight, spacing, lines | `titleOffset`, `titleSize`, `titleWeight`, `titleTracking`, `titleLineHeight`, `titleMaxWidth`, `titleMargin`, `colorTitle` |
| Light: glow, flash, dust, push-in, halo, streak, fringe | `titleGlow`, `titleFlash`, `titleCooling`, `titleDust`, `titleDustSize`, `titleDustClumps`, `titleDustLow`, `titleDustHigh`, `titlePush`, `titleHalo`, `titleHaloRadius`, `titleStreak`, `titleFringe` |
| Arriving's curves | `titleInOversize`, `titleInEase`, `titleRiseEase`, `titleRiseLitBy`, `titleRiseLitEase` |
| Leaving past the camera or by fading | `titleFlyGrowth`, `titleFlyEase`, `titleFlyFadeAt`, `titleOutGrowth`, `titleOutEase` |
| The fall into the hole | `titleGrain`, `titleFallEase`, `titleFallFadeAt`, `titleDrift`, `titleTidal`, `titleSwirl`, `titleSpiral`, `titleSpread`, `titleStream`, `titleOrder`, `titlePullLimit`, `titleSpeckSize`, `titleCurrentSize`, `titleCurrentContrast`, `titleBeyondSpeed`, `titleWink`, `titleOrderReach`, `titleCaptureEdge`, `titleReachFade`, `titleSpiralRadius`, `titleSpiralMin`, `titleSpiralMax` |
| The fall's light | `titleTrail`, `titleTrailCopies`, `titleTrailLag`, `titleHeat`, `titleRedshift` |
| Burning away (that exit alone) | `titleBurnGrain`, `titleBurnFine`, `titleBurnEnds`, `titleBurnRim`, `titleBurnRimWidth`, `titleBurnMix`, `titleBurnEdge` |

- A film moves `title` from 0 to 1, then `titleLeave` from 0 to 1, and sets both back to 0 before the next
  title; in a script the word `title` writes all of it: the words, their seconds, the two ways.
- `titleEntrance`, `titleExit` and `titleFont` are set by number or by an option's name, and switch at a
  key's second along a track.
- The words are drawn at the film's start and at each key of `titleText`, and what they are drawn from
  (`titleFont`, `titleUppercase`, `titleSize`, `titleMaxWidth`, `titleLineHeight`, `titleWeight`,
  `titleTracking`, `titleHalo`, `titleHaloRadius`, `titleStreak`) is read at those seconds alone: give it a
  hold key where the words change; the film is told when a track on one would move nothing. `titleMargin`
  is read every frame.
- `titleSize` is the longest line's share of the frame's width, so short words stand tall.
- Behind the hole the title is a picture the lens magnifies, its halo and fringe with it: `titleHalo` is drawn
  out along the arc into a grey band from letter to letter and `titleFringe` into wide red and blue edges, so a
  lensed title takes both at 0 and its glow from `bloom` (bloom.md), laid over the finished frame.
- Where a letter stands on the frame no tool says (friction/film.md): draw a still of the line alone, the hole
  off it (`blackHoleX` 0.95) and `bloom` 0, and sum its lit columns (space.mjs's header: ffmpeg's crop to the
  line's band, made gray, its raw bytes summed by column). The widths a face is assumed to have put the О of «ПО» 4 px
  off at `titleSize` 0.6, where a stem is 13 px wide.
- Trap: the fall needs `gravityStrength` above 0, and every particle no shape holds obeys it too, the whole
  field within `gravityReach` at `gravityFalloff` 0 -> lit streaks rising into the hole under the words. Where
  the field draws nothing, set `fieldEnabled` false; otherwise hold it in a shape meanwhile.
- A key that ends in Ease is the power of a curve, 1 an even pace (`starChargeEase`, `titleInEase`,
  `titleRiseEase`, `titleFlyEase`, `titleOutEase`, `titleFallEase`).
