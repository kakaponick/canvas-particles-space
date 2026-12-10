# The title

It shows while `titleLeave` is below 1. Lit by the light front (the
default of `titleEntrance`) the words stand as dark dust and show only where a blast's light front has
passed, so `blast` runs with it; the other three ways need no blast.

| What it changes | Keys |
|---|---|
| The words, their face and capitals | `titleText`, `titleFont`, `titleUppercase` |
| How far it has arrived and left, and the ways it does | `title`, `titleLeave`, `titleEntrance`, `titleExit` |
| Its type: its place, size, weight and spacing, its lines | `titleOffset`, `titleSize`, `titleWeight`, `titleTracking`, `titleLineHeight`, `titleMaxWidth`, `titleMargin`, `colorTitle` |
| Its light: glow, the flash the light front leaves and its cooling, the dust it is made of, a push-in, the halo and its streak, a fringe | `titleGlow`, `titleFlash`, `titleCooling`, `titleDust`, `titleDustSize`, `titleDustClumps`, `titleDustLow`, `titleDustHigh`, `titlePush`, `titleHalo`, `titleHaloRadius`, `titleStreak`, `titleFringe` |
| Arriving: the oversize a fade settles from and its curve, the curve of gathering, when it is lit | `titleInOversize`, `titleInEase`, `titleRiseEase`, `titleRiseLitBy` |
| Leaving past the camera or by fading | `titleFlyGrowth`, `titleFlyEase`, `titleFlyFadeAt`, `titleOutGrowth`, `titleOutEase` |
| The fall into the hole: the grain it breaks into, its pace, how the hole's pull draws it | `titleGrain`, `titleFallEase`, `titleFallFadeAt`, `titleDrift`, `titleTidal`, `titleSwirl`, `titleSpiral`, `titleSpread`, `titleStream`, `titleOrder`, `titlePullLimit`, `titleSpeckSize`, `titleCurrentSize`, `titleCurrentContrast`, `titleBeyondSpeed`, `titleWink`, `titleOrderReach`, `titleCaptureEdge`, `titleReachFade`, `titleSpiralRadius`, `titleSpiralMin`, `titleSpiralMax` |
| The fall's light: trails, heat, redshift | `titleTrail`, `titleTrailCopies`, `titleTrailLag`, `titleHeat`, `titleRedshift` |
| Burning away | `titleBurnGrain`, `titleBurnFine`, `titleBurnEnds`, `titleBurnRim`, `titleBurnRimWidth`, `titleBurnMix`, `titleBurnEdge` |

- `title` is how far the title has arrived in the way `titleEntrance` sets, `titleLeave` how far it has
  left in the way `titleExit` sets. A film moves the first from 0 to 1, then the second from 0 to 1, and
  sets both back to 0 before the next title; in a script the word `title` writes all of it:
  the words, their seconds, the two ways.
- `titleEntrance`, `titleExit` and `titleFont` are choices and `titleUppercase` is 0 or 1: each is set by
  its number or by an option's name (describe lists them) and switches at a key's second along a track.
- The words are drawn when they are set: at the film's start and at each key of `titleText`. What they are
  drawn from (`titleFont`, `titleUppercase`, `titleSize`, `titleMaxWidth`, `titleLineHeight`,
  `titleWeight`, `titleTracking`, `titleHalo`, `titleHaloRadius`, `titleStreak`) is read at those seconds
  alone: give it a hold key where the words change, and the film is told when a track on one would move
  nothing. `titleMargin` is read every frame.
- `titleSize` is the longest line as a share of the frame's width, so short words stand tall. `titlePush`
  draws the title larger by a share; a track on it from 0 pushes in on the words over their life.
- The falling title follows `gravityStrength` and `orbitalStrength`, up to `titlePullLimit`: at
  `orbitalStrength` 0, the default, its dust falls straight in and `titleSwirl` does nothing. The titleBurn
  keys shape the Burns away exit alone.
- Trap: the fall needs Gravity on, and every particle no shape holds obeys that pull too, the whole field
  within Gravity Reach at Pull Falloff 0 -> a frame of lit streaks rising into the hole under the words.
  Where the field draws nothing, turn it off (`fieldEnabled` false); otherwise hold it in a shape while the
  hole pulls.
- A key that ends in Ease is the power of a curve, 1 an even pace (`starChargeEase`, and one for each way
  a title moves: `titleInEase`, `titleRiseEase`, `titleFlyEase`, `titleOutEase`, `titleFallEase`).
- The title is light behind the lens: the hole bends it like the sky.
