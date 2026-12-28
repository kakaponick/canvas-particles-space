# A supernova at the hole: the blast on its clock

`blast` is the Blast Clock and `star` the star before it; nothing plays by itself, so a film moves them
along tracks and the Settings panel scrubs them. Each part has a strength of its own and is not drawn at 0.
With `blastBirth` 1 there is no field at `blast` 0.

A said look: a tracer is one still with `blast` set (0.5 for the fronts in mid-frame) and a warm-up of 0.
The page's own opening, `films/opening/opening.json` (the star, the blast, a hole that forms and rings, a
title the hole takes, every part a track), is a tested start for the star's glow, the fronts and the flat sheet's
echo.

| What | Keys |
|---|---|
| The clock, the star | `blast`, `star`, `starPeakGlow`, `starRadiusStart`, `starRadiusGrowth`, `starChargeEase`, `colorFlash` |
| The glare | `glareRise`, `glarePeak`, `glareDecay`, `glareRadius`, `exposureDip` |
| The light front | `lightCrossTime`, `lightReach`, `lightPower`, `lightPowerDecay`, `lightWidth`, `lightDustContrast`, `colorLight` |
| The echo on the dust | `echoPower`, `echoPowerDecay`, `echoDecay`, `echoFloor`, `echoHoldThin`, `echoHoldThick`, `echoSwell`, `echoSwellMin`, `echoReach`, `echoTintEase`, `colorDust` |
| The exploding star drawn as it is | `supernova`, `supernovaPace`, `supernovaRush`, `supernovaSize`, `supernovaGrowth`, `supernovaLopsided`, `supernovaSeed` |
| What nature sets of it | `supernovaMass`, `supernovaEnergy`, `supernovaGas`, `supernovaNickel`, `supernovaKick` |
| Its ejecta | `supernovaKnots`, `supernovaKnotLight`, `supernovaKnotSize`, `supernovaHairs`, `supernovaLumps`, `supernovaHaze` |
| Whose colours its lines have | `supernovaFilter` (0 the eye's: the four colours; 1 Hubble's, 2 Webb's, without them), `supernovaHydrogenColor`, `supernovaOxygenColor`, `supernovaSulphurColor`, `supernovaHazeColor` |
| Its shock, the ring the star shed, a pulsar's wind | `supernovaSheets`, `supernovaFolds`, `supernovaRing`, `supernovaRingSize`, `supernovaRingTilt`, `supernovaRingTurn`, `supernovaWind`, `supernovaWindSize` |
| An old shock's threads | `supernovaRipples`, `supernovaRippleSize`, `supernovaDrawn`, `supernovaThread`, `supernovaVeil`, `supernovaCover`, `supernovaTorn`, `supernovaCooled`, `supernovaCooling`, `supernovaBare`, `supernovaStretch`; the net behind it, `supernovaNetSize`, `supernovaNetDepth`, `supernovaNetLight` |
| The dust as a shell of clouds | `dustVolume`, `dustShell`, `dustShellDepth`, `dustSeed`, `dustThreads`, `dustHollows`, `dustHaze`, `dustCore`, `dustDims`, `dustStarlight`, `dustForward` |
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
- `supernova` 1 draws the star and its blast as they are, in the stead of the star's glow and the core's ember. The
  clock's moments at the defaults of `supernovaPace`, `supernovaRush`, `supernovaMass`, `supernovaEnergy` and
  `supernovaGas`, each of which moves them: `star` 1 with `blast` 0 the giant; to 0.025
  the breakout; 0.1 to 0.8 the fireball; 2.4 the end of the plateau; 2.6 to 4 the orange nebula; 4 to 8.6 cold and
  nearly black, so run through it; 9.5 to 11.3 the lace of the ejecta in the shocks' haze, some 400 years at 10.3; from
  12.5 the old remnant's threads. At those defaults `supernovaSheets`, `supernovaFolds` and every key of "An old
  shock's threads" draw nothing before 11.3 and all their light from 12.7, and `supernovaHaze` nothing after 12.7. The breakout is a third of a day: give it a second of film of
  its own.
- The Veil, an old remnant's threads close up: start from the `Veil Nebula` preset. `supernovaSeed` and the pan
  (`cameraX`, `cameraY`, on the limb: 41 radii from the middle at the preset's `blast` 14, nearer when younger) choose the
  place: draw the seeds as stills 720 lines high, since under some 600 the net fades, and pick by eye. At `cameraZoom` 36
  the threads are broad and read as cloth. `supernovaSheets` brightens ribbons and net together, `supernovaNetLight` the
  net alone; `supernovaTorn` breaks the net into lace; `supernovaFolds`, `supernovaRipples`, `supernovaVeil`,
  `supernovaCooled` and `supernovaBare` move the ribbons; `supernovaStretch` holds the brightest down and whitens the
  ribbons' middles. Zoomed, the stars keep their size and stand apart by the zoom: `skySize` 20000 packs them again.
- A supernova alone: start from the `Supernova` preset.
- While `supernova` or `dustVolume` is drawn, the frame leaves out a traced disc (`flowTrace`) and a planet, and the
  echo round a pair that moves or spins runs on straight light. A fall into the hole (`cameraFall`) shows neither the
  supernova nor its dust.
- A blast that flies out to the last frame: hold the camera still, since drawing back shrinks the ball. Choose the gas's
  radius on the frame second by second, in short sides at `cameraZoom` 1, and `drive` `supernovaSize` = (radius - 1.13 ×
  (`starRadiusStart` + `starRadiusGrowth`)) / ((`blast` - 0.025) / 10) ^ `supernovaGrowth`. The opaque ball is 0.74 of that
  radius until `blast` 1.9 and 0.6 by 2.35, so it keeps its size only where the radius gains a quarter between the two
  (`films/dead_stars/clips/03_collapse.js`).
- The star a blast leaves, coming out in the middle of its gas: a neutron star in the hole's place (neutron-star.md), `supernovaKick` 0,
  `supernovaLopsided` 0.3 or less, `neutronHeat` 12000 (a bluer star over the orange gas reads lilac) and `lensingEnabled`
  false (the lens of a star drawn this large lays arcs round the ball). It comes out from `blast` 2.25 to 2.45: give that a
  third of a second of film or more. With the hole off the frame's middle the ball is seen shifted from its own centre: take
  a long lens, `cameraZoom` 4 with `blackHoleSize`, `starRadiusStart`, `starRadiusGrowth` and `supernovaSize` each a fourth.
- A remnant as a photograph shows it: start from the `Supernova Remnant` preset, whose lens (`supernovaSize` 0.2 at
  `cameraZoom` 2) keeps its near side from streaming at the camera, as it does at 0.4 and `cameraZoom` 1. A longer one
  (0.1 at 4) flattens it, and the stars run across it twice as fast when the camera turns. `supernovaSeed` lays its arcs
  and clouds: draw seeds as stills and pick by eye.
- The Crab: that preset with `supernovaFilter` 0, `supernovaHaze` 0, `supernovaKnotLight` 1.4, `supernovaSeed` 8,
  `blast` 9.2, `supernovaWind` 2.6, `supernovaWindSize` 0.88, `supernovaLopsided` 0.7, `cameraYaw` 80 (off the ejecta's
  pole), `supernovaHydrogenColor` #e0522c, `supernovaOxygenColor` #4fd8a0, `supernovaSulphurColor` #9ccc5c and
  `supernovaHazeColor` #6aaadc (the wind's bubble shines in it; the haze itself is off).
- The giant's radius is (`starRadiusStart` + `starRadiusGrowth` × `star`) short sides at the depth of the hole; a
  hole off the frame's middle stands nearer or farther by `cameraPitch`, and the giant looks larger or smaller by it.
- What the blast leaves (`blackHoleFormed` 1, or a neutron star) hides behind the giant and the fireball only where they
  are the larger. The default giant is 0.014 short sides within a shadow of 0.08, so the hole shows from the start and
  the fireball covers it from 0.4 s until it goes clear, at 2.3. Set `starRadiusStart` above `blackHoleSize` / 100, or hold
  `blackHoleFormed` 0 until the fireball covers it.
- The echo on clouds: start from the `Light Echo` preset, V838 Monocerotis as Hubble saw it. The light runs
  1.2 × clock / `lightCrossTime` short sides, and the ring reaches the shell's rim after 0.27 of them for the preset's
  `dustShell` 0.33 (`blast` 4 at `lightCrossTime` 18), after 0.3 to 0.37 for a `dustShell` of 0.4 to 0.8, so 5 s of film
  take `lightCrossTime` 18.
- The lit layer is as deep as `echoDecay` / `lightCrossTime`. At `lightCrossTime` 18, `echoDecay` 0.04 is a cut with
  inked outlines, `echoDecay` 0.1 to 0.2 a layer with depth, as a photograph shows the dust, and `echoDecay` 0.4 a wide
  ring; longer lights the whole face and shows no ring. Another `lightCrossTime` takes them in proportion: at its default
  1, `echoDecay` 0.006 to 0.011 for the layer. Keep `echoPower` as `echoDecay` changes: it is the flash's whole light. A
  short flash takes `echoSwellMin` 0.005: `echoSwellMin` 0.02, the default, takes some 40% of the light of one of
  `echoDecay` 0.04.
- `dustSeed` is the clouds' layout: choose it first, by eye, from a preview drawn once for each of several values (SKILL.md),
  then set the rest. A key that shapes the cloud (`dustScale`, `dustShell`, `dustWarp` and the like) on a film's track lays it anew each
  frame, 6 to 10 ms.
- The star left behind, in `colorEmber`: `dustCore` turns the near lips orange, `dustCore` × `dustHaze` is the red round
  it. Its own point and cross show with `remnantAt` 1 and `remnantDecay` 3600, and not with `supernova`; `starSpikes`
  sets the cross.
- Of the flat sheet's dust keys the shell takes only `dustScale`, `dustThreshold`, `dustEdge`, `dustWarp`,
  `dustContrast`, `dustRoughness` and `dustSweep`; of the echo's, all but `echoHoldThin` and `echoHoldThick`.
- `lightCrossTime` alone paces a flash's fronts and the echo (the matter front runs at `matterSpeed` of the light front;
  `lightReach` sets no speed). With `supernova` on the matter front is its drawn shell, `supernovaSize` and
  `supernovaGrowth`, and `matterSpeed` is not read; the star's days run by `supernovaPace` and `supernovaRush`.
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
