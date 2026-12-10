# Orbiting stars

A trace needs `orbitTrail` above 0; the spin's swing needs `blackHoleSpin` and `frameDrag` above 0. They move by the
field's gravity, its knobs and all (`gravityStrength`, `gravityFalloff`, `gravityRelativity`, `frameDrag`,
`frameDragFalloff`): at the defaults exact Schwarzschild geodesics round the main hole, and round a second hole
by the same law about it (companion.md). A `frameDrag` that swings their planes visibly swirls the field as hard.

| What | Keys |
|---|---|
| How many; the orbits' size, stretch and pace | `orbitCount`, `orbitSize`, `orbitEccentricity`, `orbitSpeed` |
| Look | `orbitTrail`, `orbitStarSize`, `orbitBrightness`, `orbitFadeIn` |
| How the orbits differ, tilt and turn | `orbitSizeSpread`, `orbitEccentricitySpread`, `orbitInclination`, `orbitTiltSky`, `orbitNodeSpread`, `orbitRetrograde` |
| Closest pass, escape | `orbitClosest`, `orbitEscape` |

- The orbit keys and `orbitCount` make every orbit anew when they change: set them at the start, or step
  them along a track with the hold ease on each key.
- After its birth a star is moved by its motion alone: an equator that turns later leaves the orbits where
  they are. 3D off sees them straight on, where a tipped orbit is only a narrower ellipse; `orbitInclination`
  0 is seen edge-on from the side (`cameraYaw` 90 with a still hole).
- Both spreads at 0 put every star on the same ellipse, turned differently: a clean rosette, drawn by a
  long `orbitTrail` over several turns.
- A low `orbitClosest` with a high `orbitEccentricity` feeds stars to the ring; a high one keeps them all
  clear. A low `orbitEscape` replaces a flung star while it is still in the frame.
- A star falling in, at `gravityFarClock` 1, fades and freezes above the horizon instead of crossing it.
- Beside a close pair a wide `orbitSize` is torn open: stars cross to the second hole or are flung out.
- With `orbitRetrograde` above 0 the stars going against a spin feed the ring sooner.

## Tidal disruption: a star torn into the field

A star is torn only where its pericentre lies inside `orbitTidal` (`orbitClosest` below it, with
`orbitEccentricity` high enough); the debris is particles of the field, so it needs the field on and
`gravityStrength` above 0. Keys: `orbitTidal`, `orbitTidalShare`, `orbitTidalSpread`.

- One star a frame is torn. The debris keeps the star's place and speed and flies on its orbit at the
  field's pace (the stars' own at `gravityStrength` 1 and `orbitSpeed` 1), keeping all its speed whatever
  `gravityInertia` says, until a horizon takes it; `gravityRelativity` 1 makes its orbits precess.
- One star torn once, settling into a disc: `orbitCount` 1, `orbitSize` 5, `orbitEccentricity` 0.6, both
  spreads and `orbitInclination` 0, `orbitTidalShare` 0.5, `orbitTidalSpread` 0.03, and `orbitTidal` 60 for
  a tenth of a second, then 0, so no second star is torn. At `fieldCollisions` 0 the debris draws a rosette
  of loops that pass through each other; at 2 it is one compact eccentric disc within 15 s (particles.md,
  "Matter in orbit").
