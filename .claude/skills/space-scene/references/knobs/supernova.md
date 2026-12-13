# A supernova at the hole: the blast on its clock

`blast` is the Blast Clock and `star` the star before it; nothing plays by itself, so a film moves them
along tracks and the Settings panel scrubs them. Each part has a strength of its own and is not drawn at 0.
With `blastBirth` 1 there is no field at `blast` 0.

A said look: a tracer is one still with `blast` set (0.5 for the fronts in mid-frame) and a warm-up of 0.
The page's own opening, `films/opening/opening.json` (the star, the blast, a hole that forms and rings, a
title the hole takes, every part a track), is a tested start for any of them.

| What | Keys |
|---|---|
| The clock, the star | `blast`, `star`, `starPeakGlow`, `starRadiusStart`, `starRadiusGrowth`, `starChargeEase`, `colorFlash` |
| The glare | `glareRise`, `glarePeak`, `glareDecay`, `glareRadius`, `exposureDip` |
| The light front | `lightCrossTime`, `lightReach`, `lightPower`, `lightPowerDecay`, `lightWidth`, `lightDustContrast`, `colorLight` |
| The echo on the dust | `echoPower`, `echoPowerDecay`, `echoDecay`, `echoFloor`, `echoHoldThin`, `echoHoldThick`, `echoSwell`, `echoSwellMin`, `echoReach`, `echoTintEase`, `colorDust` |
| The dust and what the fronts do to it | `dustDepth`, `dustScale`, `dustThreshold`, `dustShock`, `dustShockOffset`, `dustShockSharpness`, `dustShockTint`, `dustBlow`, `dustBlowTime`, `dustDrift`, `dustDriftAngle`, `dustSweep` |
| The dust's clouds | `dustLayers`, `dustFineness`, `dustRoughness`, `dustWarp`, `dustWarpScale`, `dustEdge`, `dustContrast`, `dustGrain`, `dustGrainSize` |
| The matter front | `matterSpeed`, `matterPush`, `waveRefraction`, `waveWidth`, `burstPeak`, `burstCurve`, `blastBirth`, `revealFeather` |
| The core left behind | `remnantAt`, `remnantDecay`, `redshiftDuration`, `remnantRadius`, `remnantEmberAt`, `remnantWhiteness`, `remnantDeep`, `remnantDim`, `colorEmber` |
| The camera's jolt | `cameraKick`, `cameraKickDecay`, `shakeAmount`, `shakeDecay`, `shakeRate`, `shakeSecond`, `shakeSecondRate`, `shakeVertical` |
| What forms with it, each a share of the thing as set | `blackHoleFormed`, `lensingFormed`, `ringFormed`, `skyLight` |
| The background stars' flare as the front passes | `starFlare`, `starFlareDecay` |

- Every time here is in seconds of the clock. The film's own pace of time slows the field, never a clock: a
  slow-motion blast slows both. In a script `blast` is the word that writes the clock's track and the star
  before it.
- `lightCrossTime` alone paces the whole explosion (the matter front runs at `matterSpeed` of the light
  front); `lightReach` sets no speed.
- `matterPush` 1, the default and nature's: the matter front carries the field it overtakes out with it, so the
  field inside empties into a shell riding the front and the hole pulls back what it holds; at 0 the front passes
  through the field. With `blastBirth` on the shell is what shows first. It rides the front at the clock's pace, a
  slow-motion blast's too.
- `dustDepth` and the camera, 11 radii from the default hole: dust in the blast's plane lights as a ring
  that slows toward the frame's edge; dust in front lights at once and its ring outruns light; dust behind
  stays dark until light has gone twice its depth, then shows as a ring round the shadow. A sheet far behind
  (-40 and more) is seen late, so the clock runs long for it; a late grain is no dimmer for it. With a
  second hole the blast stands between the two, and its light and the grains' bend round both: dust behind
  either hole, seen from the blast, lights late, by light that went round that hole.
- A film moves the one sheet between depths while no grain of either is lit on the frame: a still just
  before and just after the key shows the same black. The light crosses a sheet 4 radii before the star in
  0.6 s of the clock; one 8 behind a hole first lights some 1.15 s in, later than twice its depth by the
  hole's bend. A long `echoDecay` keeps a sheet lit long after its ring has left: at 0.35 the sheet 8 behind
  a hole still showed grey wisps at 3.3 s of the clock and was black by 5 (`films/dust_echo/dust_echo.js`).
- An echo whose light is the dust's alone takes `lightPower` 0 and `lightDustContrast` 1: the front's band,
  `lightWidth` 0.008 at its default, a sixth as wide as a 0.04 s flash's rise, drew a hard bright circle round
  every ring, and below `lightDustContrast` 1 a share of it stands over bare black; the echo's swell, weighted
  by the dust, draws the ring's leading edge then.
- The blast happens where the hole stands (`blackHoleX`, `blackHoleY`); `fieldAtHole` 1 has the field fly
  out of there too, which a blast that bears the field wants.
- A hole that forms is three tracks from 0 to 1: `blackHoleFormed` (the shadow, the horizon and everything
  in its radii), `lensingFormed` and `ringFormed`. `skyLight` fades the whole sky at once (stars, nebula,
  web, plasma).
- The colours take a hex string and move along tracks, channel by channel.
- Behind the matter front `dustSweep` has cleared the dust, so a negative `dustShockOffset` shows little.
- A calm film is told of a clock above 0: a star exploding flashes and shakes the frame.
