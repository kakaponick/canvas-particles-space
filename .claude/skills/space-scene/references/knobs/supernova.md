# A supernova at the hole: the blast on its clock

`blast` is the Blast Clock: seconds since a star exploded where the black hole stands (0 is no explosion);
`star` is the star before it. Nothing here plays by itself: the frame is read off
the clock, so a film moves it along a track and the Settings panel scrubs it. Each part has a strength of
its own and is not drawn at 0. With `blastBirth` 1 the field is born behind the matter front: at `blast` 0
there is then no field at all.

A said look: the same clock and the same knobs give the same frame, so a tracer is one still with `blast`
set (0.5 for the fronts in mid-frame) and a warm-up of 0. The page's own opening is the film
`films/opening/opening.json`: the star, the blast, a hole that forms and rings, a title the hole takes,
every part a track, and a tested start for any of them.

| What it changes | Keys |
|---|---|
| The clock, and the star before it | `blast`, `star` |
| The star: its glow at its brightest, its size and growth, how it brightens | `starPeakGlow`, `starRadiusStart`, `starRadiusGrowth`, `starChargeEase`, `colorFlash` |
| The glare in the camera: its rise, peak and decline, its size, how far the exposure dips | `glareRise`, `glarePeak`, `glareDecay`, `glareRadius`, `exposureDip` |
| The light front: how many times as long as light it takes (1 the real thing), where the blast's push is spent, its brightness and fade, its width, how much it needs dust to show | `lightCrossTime`, `lightReach`, `lightPower`, `lightPowerDecay`, `lightWidth`, `lightDustContrast`, `colorLight` |
| The echo the light leaves on the dust | `echoPower`, `echoPowerDecay`, `echoDecay`, `echoFloor`, `echoHoldThin`, `echoHoldThick`, `echoSwell`, `echoSwellMin`, `echoReach`, `echoTintEase`, `colorDust` |
| The dust: where its sheet lies, its size and coverage, what the matter front and the blast do to it | `dustDepth`, `dustScale`, `dustThreshold`, `dustShock`, `dustShockOffset`, `dustShockSharpness`, `dustShockTint`, `dustBlow`, `dustBlowTime`, `dustDrift`, `dustDriftAngle`, `dustSweep` |
| The dust's clouds: the noise they are made of | `dustLayers`, `dustFineness`, `dustRoughness`, `dustWarp`, `dustWarpScale`, `dustEdge`, `dustContrast`, `dustGrain`, `dustGrainSize` |
| The matter front: its speed as a share of light's, how it bends what is under it, the burst of flight speed behind it, whether it bears the field | `matterSpeed`, `waveRefraction`, `waveWidth`, `burstPeak`, `burstCurve`, `blastBirth`, `revealFeather` |
| The core left behind: when it starts to dim, how it reddens, its size | `remnantAt`, `remnantDecay`, `redshiftDuration`, `remnantRadius`, `remnantEmberAt`, `remnantWhiteness`, `remnantDeep`, `remnantDim`, `colorEmber` |
| The camera's jolt: a punch of zoom and a shake | `cameraKick`, `cameraKickDecay`, `shakeAmount`, `shakeDecay`, `shakeRate`, `shakeSecond`, `shakeSecondRate`, `shakeVertical` |
| What forms with it, each a share of the thing as set: the shadow, the lens, the ring, the sky's light | `blackHoleFormed`, `lensingFormed`, `ringFormed`, `skyLight` |
| How the background stars flare as the light front passes them | `starFlare`, `starFlareDecay` |

- The clock is a track: `blast` from 0 at the film's second 2 to 30 at its second 32, linear, runs it at a
  second a second; a track that covers fewer seconds of the clock is slow motion, one that runs down plays
  the fronts back in, and a hold key back to 0 ends the blast. In a script `blast` is also the word
  that writes that track, with the star before it. The film's own pace of time slows the field, never a clock:
  a slow-motion blast slows both.
- `lightCrossTime` paces the blast alone, as a multiple of the time light takes: at 1, the real thing, the
  light front runs at the world's speed of light, the one the field, the stars and the waves keep time by
  (1.2 short sides a second, the world's light that measure() gives in pixels); at 4 it takes four times
  as long, a blast in slow motion. The matter front moves at `matterSpeed` of it, so one key sets the pace
  of the whole explosion. `lightReach` sets no speed: it is where the matter's push is spent (its bending,
  the shock on the dust, the flight's burst), a multiple of the distance to the farthest corner.
- The dust is a sheet square to the line of sight, `dustDepth` radii from the blast toward the camera (0 the
  blast's plane, below 0 behind it), and the front and the echo show it lit when the camera would see it:
  a grain is lit when the blast's light gets there and seen once its own light has come back along its
  path, bent by the lens when it is on (the light echo, docs/scene.md). The camera stands 11 radii from the
  default hole, so dust in the blast's plane lights as a ring that slows toward the frame's edge; dust in
  front of the blast lights at once and its ring outruns light; dust behind it stays dark until light has
  gone twice its depth, then shows as a ring round the shadow, the dust straight behind the hole. A sheet
  far behind (-40 and more) is seen late, so the clock runs long for it. The front's and the echo's fades
  count the front's run to the grain, so a late grain is no dimmer for being seen late. With a second hole
  the blast stands between the two and the dust is read on the lensed sky with no delay.
- The blast happens where the hole stands: `blackHoleX` and `blackHoleY` place it. `fieldAtHole` 1 has
  the field fly out of that place too, which a blast that bears the field wants.
- A hole that forms is three tracks from 0 to 1: `blackHoleFormed` (the shadow, the horizon and
  everything measured in its radii), `lensingFormed` and `ringFormed`. `skyLight` is the whole sky's light
  at once (the stars, the nebula, the web, the plasma): a track fades it whatever it is made of.
- `remnantAt` counts in seconds of the clock, as every time here does.
- The five colours (`colorFlash`, `colorLight`, `colorDust`, `colorEmber` and the title's) take a hex
  string and move along tracks, channel by channel.
- The dust's clouds keep their coverage at any count of layers, so `dustThreshold` keeps its meaning: one
  layer and no curl is soft blotches, six layers with a high roughness grit, a high curl streams.
  `dustEdge` sets how softly a cloud rises out of nothing (0.03 cuts it out hard), `dustContrast` how far
  its thick parts outshine its thin ones, `dustGrain` and `dustGrainSize` the fine grain over it. Behind
  the matter front `dustSweep` has cleared the dust, so a negative `dustShockOffset` shows little.
- `shakeSecond` 0 is a clean buzz, 2 a lurch with a buzz on it; `shakeVertical` 0 a sway.
- A calm film is told of a clock above 0: a star exploding flashes and shakes the frame.
